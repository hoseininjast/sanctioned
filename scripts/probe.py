#!/usr/bin/env python3
"""
Sanctioned? network probe: test, from your own connection, whether services in
data/services.json are reachable from Iran.

Turn OFF anti-sanction DNS (Shecan, Begzar, 403, Electro...). A VPN/proxy
client may stay on:

  * "system proxy" mode (v2rayN, Nekoray, Hiddify, V2Box...): nothing to do,
    the probe never uses proxies.
  * TUN / "enhanced" / VPN mode (Clash, sing-box, v2rayN TUN...): the probe
    binds its sockets to your real network card (Wi-Fi/Ethernet) so traffic
    skips the tunnel. It finds the card itself on macOS and Linux; otherwise
    pass --interface (macOS/Linux) or --source-ip (Windows, Linux).

Before testing, it checks a few sites that are filtered in Iran (YouTube, X,
Instagram). If they all load, your traffic is still going through a VPN and
the probe stops, so no wrong results get recorded.

    python3 scripts/probe.py                    # every entry that is not "verified"
    python3 scripts/probe.py --all              # every entry
    python3 scripts/probe.py --domains my.txt   # one domain per line
    python3 scripts/probe.py --isp "MCI mobile" # optional label for your network
    python3 scripts/probe.py --interface en0    # force a network card
    python3 scripts/probe.py --source-ip 192.168.1.20   # force a local address

Only the Python standard library is used (Python 3.8+). Nothing is sent
anywhere except the test requests to each site itself. The output contains no
information about you: no IP address, no location; only the optional --isp
label you type yourself.
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import datetime as dt
import http.client
import ipaddress
import json
import os
import platform
import random
import re
import shutil
import socket
import ssl
import struct
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

VERSION = 3
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36")
# Iran's national filter answers DNS with these, or redirects HTTP to them.
FILTER_NETS = [ipaddress.ip_network("10.10.34.0/24")]
FILTER_HOSTS = ("peyvandha.ir", "10.10.34.34", "10.10.34.35", "10.10.34.36")
# Clash/sing-box "fake-ip" DNS answers live here: a sure sign of a TUN client.
FAKE_IP_NET = ipaddress.ip_network("198.18.0.0/15")
PUBLIC_DNS = ["1.1.1.1", "8.8.8.8"]
# A blocked core check means the service is blocked, not just partially limited.
CORE_KINDS = {"signin", "api", "registry", "download"}
BOT_TITLES = ("just a moment", "checking your browser")
# Filtered inside Iran: if all of these load, traffic is not direct.
CANARIES = ["youtube.com", "x.com", "instagram.com"]
TUN_PREFIXES = ("utun", "tun", "tap", "wg", "ppp", "ipsec", "wintun", "clash", "sing", "meta", "nekoray", "tailscale", "zt")

# Same idea as src/content/detector.ts: phrases of geo/sanctions block pages.
PATTERNS = [
    ("not-available-in-country", r"\b(?:is |are |isn[’']t |is not |not )(?:currently |yet )?(?:available|supported|offered) (?:in|from|for) your (?:country|region|location|territory)\b"),
    ("unavailable-in-country", r"\bunavailable (?:in|from|for) your (?:country|region|location)\b"),
    ("country-not-supported", r"\b(?:your|this) (?:country|region|location) (?:is not|isn[’']t) (?:currently )?(?:supported|available|allowed)\b"),
    ("unsupported-country", r"\b(?:unsupported|restricted|sanctioned|embargoed|prohibited) (?:country|countries|region|regions|location|jurisdiction|jurisdictions)\b"),
    ("due-to-sanctions", r"\b(?:due to|because of|in compliance with|comply with)(?: applicable)? (?:u\.?s\.? |us |international )?(?:trade |economic )?(?:sanctions|export control(?:s| laws| regulations)?|embargo(?:es)?)\b"),
    ("ofac", r"\bOFAC\b"),
    ("access-restricted-location", r"\baccess (?:from|in) your (?:country|region|location) (?:is|has been) (?:denied|restricted|blocked|not allowed)\b"),
    ("google-403", r"that[’']s an error[\s\S]{0,200}(?:does not have permission|do not have access)"),
    ("cloudflare-country-block", r"has banned the country or region your IP address is in|owner of this website \([^)]*\) has banned your access based on your browser's signature"),
    ("akamai-access-denied", r"Access Denied[\s\S]{0,300}You don't have permission to access"),
    ("fa-not-available", r"در\s*(?:کشور|منطقه)\s*شما\s*(?:در\s*دسترس\s*نیست|پشتیبانی\s*نمی[‌\s]?شود|ارائه\s*نمی[‌\s]?شود)"),
    ("fa-sanctions", r"به\s*دلیل\s*تحریم"),
]
PATTERNS = [(pid, re.compile(rx, re.I)) for pid, rx in PATTERNS]


# ------------------------------------------------------- network path ------

class Path_:
    """How sockets leave the machine: default route, or pinned to a card/address."""
    ifname: str | None = None
    source_ip: str | None = None
    use_raw_dns: bool = False   # system resolver is a TUN fake-ip resolver
    dns_server: str = "1.1.1.1"

    @classmethod
    def pinned(cls) -> bool:
        return bool(cls.ifname or cls.source_ip)


def new_socket(kind: int = socket.SOCK_STREAM) -> socket.socket:
    s = socket.socket(socket.AF_INET, kind)
    if Path_.ifname:
        if sys.platform == "darwin":
            s.setsockopt(socket.IPPROTO_IP, 25, socket.if_nametoindex(Path_.ifname))  # IP_BOUND_IF
        elif sys.platform.startswith("linux"):
            s.setsockopt(socket.SOL_SOCKET, 25, Path_.ifname.encode() + b"\0")  # SO_BINDTODEVICE
    if Path_.source_ip:
        s.bind((Path_.source_ip, 0))
    return s


def run(cmd: list[str]) -> str:
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=5).stdout
    except Exception:  # noqa: BLE001
        return ""


def default_interface() -> str | None:
    if sys.platform == "darwin":
        m = re.search(r"interface:\s*(\S+)", run(["route", "-n", "get", "default"]))
        return m.group(1) if m else None
    if sys.platform.startswith("linux") and shutil.which("ip"):
        m = re.search(r"\bdev\s+(\S+)", run(["ip", "-4", "route", "get", "1.1.1.1"]))
        return m.group(1) if m else None
    return None


def physical_interface() -> tuple[str, str] | None:
    """A non-tunnel card with an IPv4 address and a default gateway."""
    if sys.platform == "darwin":
        for line in run(["networksetup", "-listnetworkserviceorder"]).splitlines():
            m = re.search(r"Device:\s*(en\d+)\)", line)
            if m:
                ip = run(["ipconfig", "getifaddr", m.group(1)]).strip()
                if ip:
                    return m.group(1), ip
        for n in range(0, 9):
            ip = run(["ipconfig", "getifaddr", f"en{n}"]).strip()
            if ip:
                return f"en{n}", ip
    elif sys.platform.startswith("linux") and shutil.which("ip"):
        for line in run(["ip", "-4", "route", "show", "default"]).splitlines():
            m = re.search(r"\bdev\s+(\S+)", line)
            if m and not m.group(1).startswith(TUN_PREFIXES):
                a = re.search(r"inet\s+([\d.]+)", run(["ip", "-4", "addr", "show", "dev", m.group(1)]))
                if a:
                    return m.group(1), a.group(1)
    return None


def system_resolver_is_fake() -> bool:
    try:
        ips = {i[4][0] for i in socket.getaddrinfo("example.com", 443, socket.AF_INET)}
    except Exception:  # noqa: BLE001
        return False
    return any(ipaddress.ip_address(ip) in FAKE_IP_NET for ip in ips)


def setup_path(args) -> dict:
    info: dict = {"mode": "direct"}
    if args.interface or args.source_ip:
        Path_.ifname, Path_.source_ip = args.interface, args.source_ip
        info.update(mode="pinned-by-user")
    else:
        dev = default_interface()
        tun = bool(dev and dev.startswith(TUN_PREFIXES))
        fake = system_resolver_is_fake()
        info.update(default_interface_is_tunnel=tun, fake_ip_dns=fake)
        if tun or fake:
            phys = physical_interface()
            if phys:
                Path_.ifname = phys[0] if sys.platform != "win32" else None
                info.update(mode="pinned-auto")
                print(f"TUN/VPN detected: sending probe traffic through {phys[0]} instead of the tunnel.")
            else:
                print("TUN/VPN detected but no physical network card was found.\n"
                      "Pass --interface NAME (macOS/Linux) or --source-ip YOUR_LAN_IP (Windows).")
    if Path_.pinned():
        Path_.use_raw_dns = True
        Path_.dns_server = args.dns
        try:  # SO_BINDTODEVICE needs root on Linux; fall back to the card's address
            new_socket().close()
        except PermissionError:
            phys = physical_interface()
            if Path_.ifname and phys and phys[0] == Path_.ifname:
                print(f"Binding to {Path_.ifname} needs root; using its address instead (or run with sudo).")
                Path_.ifname, Path_.source_ip = None, phys[1]
            else:
                raise
    elif system_resolver_is_fake():
        Path_.use_raw_dns = True
        Path_.dns_server = args.dns
    info["dns"] = "raw:" + Path_.dns_server if Path_.use_raw_dns else "system"
    return info


# ---------------------------------------------------------------- DNS ------

def system_dns(host: str, timeout: float) -> dict:
    try:
        infos = socket.getaddrinfo(host, 443, socket.AF_INET, proto=socket.IPPROTO_TCP)
        ips = sorted({i[4][0] for i in infos})
        out = {"ok": True, "ips": ips}
        if any(ipaddress.ip_address(ip) in FAKE_IP_NET for ip in ips):
            out["fake_ip"] = True
        return out
    except socket.gaierror as e:
        return {"ok": False, "error": f"gaierror:{e.errno}"}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": type(e).__name__}


def raw_dns_a(host: str, server: str, timeout: float) -> dict:
    """Minimal DNS A query over UDP, on the same network path as everything else."""
    qid = random.randint(0, 0xFFFF)
    q = struct.pack(">HHHHHH", qid, 0x0100, 1, 0, 0, 0)
    for label in host.split("."):
        q += bytes([len(label)]) + label.encode("idna")
    q += b"\x00" + struct.pack(">HH", 1, 1)
    s = new_socket(socket.SOCK_DGRAM)
    s.settimeout(timeout)
    try:
        s.sendto(q, (server, 53))
        data, _ = s.recvfrom(4096)
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": type(e).__name__}
    finally:
        s.close()
    try:
        _, flags, qd, an, _, _ = struct.unpack(">HHHHHH", data[:12])
        rcode = flags & 0xF
        pos = 12
        for _ in range(qd):
            while data[pos] != 0:
                if data[pos] & 0xC0 == 0xC0:
                    pos += 1
                    break
                pos += data[pos] + 1
            pos += 5
        ips = []
        for _ in range(an):
            if data[pos] & 0xC0 == 0xC0:
                pos += 2
            else:
                while data[pos] != 0:
                    pos += data[pos] + 1
                pos += 1
            rtype, _, _, rdlen = struct.unpack(">HHIH", data[pos:pos + 10])
            pos += 10
            if rtype == 1 and rdlen == 4:
                ips.append(socket.inet_ntoa(data[pos:pos + 4]))
            pos += rdlen
        return {"ok": rcode == 0, "rcode": rcode, "ips": ips}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": f"parse:{type(e).__name__}"}


def resolve(host: str, timeout: float) -> str:
    """The IPv4 address to connect to, through the configured path."""
    try:
        ipaddress.ip_address(host)
        return host
    except ValueError:
        pass
    if Path_.use_raw_dns:
        r = raw_dns_a(host, Path_.dns_server, min(timeout, 5))
        if r.get("ok") and r.get("ips"):
            return r["ips"][0]
        raise OSError(f"dns_error: {r.get('error') or 'rcode ' + str(r.get('rcode'))}")
    try:
        return socket.getaddrinfo(host, 443, socket.AF_INET, proto=socket.IPPROTO_TCP)[0][4][0]
    except socket.gaierror as e:
        raise OSError(f"dns_error: getaddrinfo {e.errno}") from e


def is_filter_ip(ip: str) -> bool:
    try:
        a = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return any(a in n for n in FILTER_NETS)


# --------------------------------------------------------------- HTTP ------
# Hand-rolled on http.client so every socket goes direct (never via a proxy,
# whatever the OS proxy settings say) and through the pinned card if any.

TLS = ssl.create_default_context()


class _Conn(http.client.HTTPConnection):
    def __init__(self, host: str, port: int, timeout: float, tls: bool):
        super().__init__(host, port, timeout=timeout)
        self._tls = tls

    def connect(self):
        ip = resolve(self.host, self.timeout)
        s = new_socket()
        s.settimeout(self.timeout)
        try:
            s.connect((ip, self.port))
            if self._tls:
                s = TLS.wrap_socket(s, server_hostname=self.host)
        except Exception:
            s.close()
            raise
        self.sock = s


def get(url: str, timeout: float, follow: int = 5, max_body: int = 131072) -> dict:
    """GET url, following up to `follow` redirects. Returns status, headers, body, final url."""
    for _ in range(follow + 1):
        u = urllib.parse.urlsplit(url)
        tls = u.scheme == "https"
        c = _Conn(u.hostname, u.port or (443 if tls else 80), timeout, tls)
        try:
            c.request("GET", (u.path or "/") + (f"?{u.query}" if u.query else ""),
                      headers={"User-Agent": UA, "Accept": "text/html,*/*", "Accept-Language": "en-US,en;q=0.8"})
            r = c.getresponse()
            body = r.read(max_body)
            loc = r.getheader("Location")
            res = {"status": r.status, "server": (r.getheader("Server") or "")[:40], "location": loc, "body": body, "url": url}
        finally:
            c.close()
        if follow and r.status in (301, 302, 303, 307, 308) and loc:
            nxt = urllib.parse.urljoin(url, loc)
            if any(f in nxt for f in FILTER_HOSTS):
                return res
            url = nxt
            continue
        return res
    return res


def classify_error(e: BaseException) -> str:
    s = f"{type(e).__name__}: {e}".lower()
    if s.startswith("oserror: dns_error") or "dns_error" in s:
        return "dns_error"
    if "timed out" in s or isinstance(e, socket.timeout):
        return "timeout"
    if "reset" in s:
        return "reset"
    if "refused" in s:
        return "refused"
    if "certificate" in s or "ssl" in s or "tls" in s or "eof occurred" in s:
        return "tls_error"
    if "name or service" in s or "nodename" in s or "getaddrinfo" in s or "no address" in s:
        return "dns_error"
    if "unreachable" in s:
        return "unreachable"
    return type(e).__name__


def page_info(body: bytes) -> dict:
    text = body.decode("utf-8", "replace")
    m = re.search(r"<title[^>]*>(.*?)</title>", text, re.I | re.S)
    title = re.sub(r"\s+", " ", m.group(1)).strip()[:160] if m else ""
    plain = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>|<[^>]+>", " ", text)
    plain = re.sub(r"\s+", " ", plain)
    pattern = None
    for pid, rx in PATTERNS:
        if rx.search(title) or (len(plain) < 6000 and rx.search(plain)):
            pattern = pid
            break
    return {"title": title, "pattern": pattern, "text_len": len(plain)}


def is_bot_check(title: str) -> bool:
    t = (title or "").lower()
    return any(b in t for b in BOT_TITLES)


def check_verdict(c: dict) -> str:
    """reachable | blocked | inconclusive, for one deep check (task rules)."""
    if c.get("filter_page"):
        return "blocked"
    if c.get("error") == "reset":
        return "blocked"
    if c.get("error"):
        return "inconclusive"
    if c.get("pattern"):
        return "blocked"
    status = c.get("status")
    if status in (403, 451):
        return "inconclusive" if is_bot_check(c.get("title", "")) else "blocked"
    if status is not None and (200 <= status < 400 or status in (400, 401, 404, 405, 429)):
        return "reachable"
    return "inconclusive"


def probe_check(url: str, kind: str, timeout: float) -> dict:
    """GET a deep-check endpoint (sign-in page, API, registry, download…)."""
    t0 = time.monotonic()
    out: dict = {"url": url, "kind": kind}
    try:
        r = get(url, timeout)
    except Exception as e:  # noqa: BLE001
        out.update(ok=False, error=classify_error(e))
        out["verdict"] = check_verdict(out)
        out["ms"] = int((time.monotonic() - t0) * 1000)
        return out
    loc = (r.get("location") or "")
    out.update(
        ok=True,
        status=r["status"],
        final_host=urllib.parse.urlsplit(r["url"]).hostname,
        server=r["server"],
        filter_page=any(f in loc for f in FILTER_HOSTS),
    )
    out.update(page_info(r["body"]))
    out["verdict"] = check_verdict(out)
    out["ms"] = int((time.monotonic() - t0) * 1000)
    return out


def suggest(checks: list[dict]) -> dict:
    """Service-level suggestion from the deep checks."""
    if not checks:
        return {}
    verdicts = [c.get("verdict", "inconclusive") for c in checks]
    core_blocked = [c["kind"] for c in checks
                    if c.get("kind") in CORE_KINDS and c.get("verdict") == "blocked"]
    any_blocked = [c["kind"] for c in checks if c.get("verdict") == "blocked"]
    reachable = sum(v == "reachable" for v in verdicts)
    if core_blocked:
        status = "blocked"
    elif reachable == len(checks):
        status = "works"
    elif any_blocked or reachable:
        status = "partial"
    else:
        status = None
    return {
        "status": status,
        "reachable": reachable,
        "total": len(checks),
        "core_blocked": core_blocked,
        "blocked": any_blocked,
    }


def https_get(host: str, timeout: float) -> dict:
    t0 = time.monotonic()
    try:
        r = get(f"https://{host}/", timeout)
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": classify_error(e), "ms": int((time.monotonic() - t0) * 1000)}
    out = {"ok": True, "status": r["status"], "final_host": urllib.parse.urlsplit(r["url"]).hostname, "server": r["server"]}
    out.update(page_info(r["body"]))
    out["ms"] = int((time.monotonic() - t0) * 1000)
    return out


def http_plain(host: str, timeout: float) -> dict:
    """Plain HTTP without following redirects: Iran's filter redirects/iframes to 10.10.34.x."""
    try:
        r = get(f"http://{host}/", timeout, follow=0, max_body=8192)
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": classify_error(e)}
    loc = r["location"] or ""
    body = r["body"].decode("utf-8", "replace")
    filtered = any(f in loc for f in FILTER_HOSTS) or any(f in body for f in FILTER_HOSTS)
    return {"ok": True, "status": r["status"], "location_host": urllib.parse.urlsplit(loc).hostname if loc else None, "filter_page": filtered}


# ------------------------------------------------------------ verdict ------

def verdict(r: dict) -> str:
    sysdns, https, http = r["dns"]["system"], r["https"], r["http"]
    dns_ips = sysdns.get("ips", []) if sysdns.get("ok") and not sysdns.get("fake_ip") else []
    if any(is_filter_ip(ip) for ip in dns_ips) or any(is_filter_ip(ip) for v in r["dns"]["public"].values() for ip in v.get("ips", [])):
        return "filtered"
    if http.get("filter_page"):
        return "filtered"
    if https.get("ok"):
        if https.get("pattern"):
            return "geo_blocked"
        if https["status"] in (403, 451):
            return "http_403"
        if https["status"] >= 500:
            return "server_error"
        return "ok"
    if https.get("error") == "dns_error" or not sysdns.get("ok"):
        public_ok = any(v.get("ok") and v.get("ips") for v in r["dns"]["public"].values())
        return "dns_blocked" if public_ok else "dns_fail"
    if https.get("error") in ("reset", "timeout", "tls_error") and http.get("ok") and not http.get("filter_page"):
        return "https_interference"
    return "unreachable"


def probe(host: str, timeout: float, checks: list[dict] | None = None) -> dict:
    r = {"domain": host, "dns": {"system": system_dns(host, timeout), "public": {}}}
    for s in PUBLIC_DNS:
        r["dns"]["public"][s] = raw_dns_a(host, s, min(timeout, 5))
    r["https"] = https_get(host, timeout)
    r["http"] = http_plain(host, min(timeout, 8))
    r["verdict"] = verdict(r)
    if checks:
        r["checks"] = [probe_check(c["url"], c.get("kind", "app"), timeout) for c in checks]
        r["suggestion"] = suggest(r["checks"])
    else:
        r["checks"] = []
        r["suggestion"] = {}
    return r


def path_check(timeout: float) -> dict:
    """Filtered-in-Iran sites must NOT load on a direct Iranian connection."""
    with cf.ThreadPoolExecutor(max_workers=len(CANARIES)) as ex:
        res = dict(zip(CANARIES, ex.map(lambda h: probe(h, timeout)["verdict"], CANARIES)))
    return {"canaries": res, "direct": not all(v == "ok" for v in res.values())}


# --------------------------------------------------------------- main ------

def load_domains(args) -> list[dict]:
    if args.domains:
        lines = Path(args.domains).read_text(encoding="utf-8").splitlines()
        return [{"domain": l.strip().lower(), "status": None, "confidence": None} for l in lines if l.strip() and not l.startswith("#")]
    src = args.data
    if src.startswith("http"):
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(src, timeout=30) as r:
            data = json.loads(r.read())
    else:
        data = json.loads(Path(src).read_text(encoding="utf-8"))
    out = []
    for s in data["services"]:
        if not args.all and s.get("confidence") == "verified":
            continue
        out.append({"domain": s["domain"], "status": s.get("status"),
                    "confidence": s.get("confidence"), "checks": s.get("checks") or []})
    return out


def main() -> int:
    here = Path(__file__).resolve().parent.parent
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data", default=str(here / "data" / "services.json"), help="path or URL of services.json")
    p.add_argument("--domains", help="text file with one domain per line (overrides --data)")
    p.add_argument("--all", action="store_true", help="also test entries that are already verified")
    p.add_argument("--isp", default="", help="optional label for your network, e.g. 'Irancell 4G'")
    p.add_argument("--interface", help="send traffic through this network card (e.g. en0, wlan0), skipping a TUN/VPN")
    p.add_argument("--source-ip", help="bind to this local IPv4 address (your Wi-Fi/Ethernet address), skipping a TUN/VPN")
    p.add_argument("--dns", default="1.1.1.1", help="DNS server used when the system resolver can't be trusted (TUN). Default 1.1.1.1")
    p.add_argument("--force", action="store_true", help="run even if the path check says traffic goes through a VPN")
    p.add_argument("--workers", type=int, default=16)
    p.add_argument("--timeout", type=float, default=12.0)
    p.add_argument("--out", help="output file (default: probe-results-<date>.json)")
    args = p.parse_args()
    socket.setdefaulttimeout(args.timeout)

    print("Proxies are never used. Turn OFF anti-sanction DNS (Shecan, Begzar, 403...).")
    path = setup_path(args)
    print(f"Network path: {path['mode']}, DNS: {path['dns']}")

    print("Checking that traffic really goes direct (YouTube, X, Instagram should be filtered)...")
    pc = path_check(args.timeout)
    print("  " + ", ".join(f"{k}: {v}" for k, v in pc["canaries"].items()))
    if not pc["direct"]:
        print("\nAll filtered sites loaded: your traffic is still going through a VPN/tunnel.\n"
              "Results would be wrong. Try --interface en0 (macOS), --interface wlan0 with sudo (Linux)\n"
              "or --source-ip <your Wi-Fi IP> (Windows), or turn the VPN off. Use --force to run anyway.")
        if not args.force:
            return 2

    items = load_domains(args)
    known = {i["domain"]: i for i in items}
    print(f"\nTesting {len(items)} domains with {args.workers} workers (timeout {args.timeout}s)...")

    started = dt.datetime.now(dt.timezone.utc)
    results = []
    with cf.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(probe, i["domain"], args.timeout, i.get("checks")): i["domain"] for i in items}
        for n, f in enumerate(cf.as_completed(futs), 1):
            d = futs[f]
            try:
                res = f.result()
            except Exception as e:  # noqa: BLE001
                res = {"domain": d, "verdict": "probe_error", "error": repr(e)[:200]}
            res["listed_status"] = known[d]["status"]
            res["listed_confidence"] = known[d]["confidence"]
            results.append(res)
            if n % 25 == 0 or n == len(items):
                print(f"  {n}/{len(items)}")

    results.sort(key=lambda r: r["domain"])
    counts: dict[str, int] = {}
    for r in results:
        counts[r["verdict"]] = counts.get(r["verdict"], 0) + 1

    report = {
        "tool": "sanctioned-probe",
        "version": VERSION,
        "started": started.isoformat(timespec="seconds"),
        "finished": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "isp_label": args.isp,
        "python": platform.python_version(),
        "os": platform.system(),
        "path": {k: v for k, v in path.items()},
        "path_check": pc,
        "summary": counts,
        "results": results,
    }
    out = Path(args.out or f"probe-results-{started.strftime('%Y%m%d-%H%M')}.json")
    out.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")

    print("\nSummary:")
    for k, v in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {k:20} {v}")
    print(f"\nWrote {out.resolve()}")
    print("Send this file back (or attach it to a GitHub issue). It contains no personal data.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
