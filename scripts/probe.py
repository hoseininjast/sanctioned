#!/usr/bin/env python3
"""
Sanctioned? network probe: test, from your own connection, whether services in
data/services.json are reachable from Iran.

Run it on a normal Iranian connection with VPN, proxy and anti-sanction DNS
(Shecan, Begzar, 403, Electro...) all turned OFF, then send the JSON file it
writes to the maintainers (or attach it to a GitHub issue).

    python3 scripts/probe.py                # every entry that is not "verified"
    python3 scripts/probe.py --all          # every entry
    python3 scripts/probe.py --domains my.txt   # one domain per line
    python3 scripts/probe.py --isp "MCI mobile" # optional label for your network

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
import socket
import ssl
import struct
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

VERSION = 1
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36")
# Iran's national filter answers DNS with these, or redirects HTTP to them.
FILTER_NETS = [ipaddress.ip_network("10.10.34.0/24")]
FILTER_HOSTS = ("peyvandha.ir", "10.10.34.34", "10.10.34.35", "10.10.34.36")
PUBLIC_DNS = ["1.1.1.1", "8.8.8.8"]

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


# ---------------------------------------------------------------- DNS ------

def system_dns(host: str, timeout: float) -> dict:
    socket.setdefaulttimeout(timeout)
    try:
        infos = socket.getaddrinfo(host, 443, proto=socket.IPPROTO_TCP)
        ips = sorted({i[4][0] for i in infos})
        return {"ok": True, "ips": ips}
    except socket.gaierror as e:
        return {"ok": False, "error": f"gaierror:{e.errno}"}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": type(e).__name__}


def raw_dns_a(host: str, server: str, timeout: float) -> dict:
    """Minimal DNS A query over UDP, to compare with the system resolver."""
    qid = random.randint(0, 0xFFFF)
    q = struct.pack(">HHHHHH", qid, 0x0100, 1, 0, 0, 0)
    for label in host.split("."):
        q += bytes([len(label)]) + label.encode("idna")
    q += b"\x00" + struct.pack(">HH", 1, 1)
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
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


def is_filter_ip(ip: str) -> bool:
    try:
        a = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return any(a in n for n in FILTER_NETS)


# --------------------------------------------------------------- HTTP ------

NO_PROXY = urllib.request.build_opener(
    urllib.request.ProxyHandler({}),
    urllib.request.HTTPSHandler(context=ssl.create_default_context()),
)


def classify_error(e: BaseException) -> str:
    s = f"{type(e).__name__}: {e}".lower()
    if "timed out" in s or isinstance(e, socket.timeout):
        return "timeout"
    if "reset" in s:
        return "reset"
    if "refused" in s:
        return "refused"
    if "certificate" in s or "ssl" in s or "tls" in s:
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


def https_get(host: str, timeout: float) -> dict:
    url = f"https://{host}/"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*", "Accept-Language": "en-US,en;q=0.8"})
    t0 = time.monotonic()
    try:
        with NO_PROXY.open(req, timeout=timeout) as r:
            body = r.read(131072)
            out = {"ok": True, "status": r.status, "final_host": urllib.parse.urlsplit(r.geturl()).hostname, "server": r.headers.get("Server", "")[:40]}
    except urllib.error.HTTPError as e:
        try:
            body = e.read(131072)
        except Exception:  # noqa: BLE001
            body = b""
        out = {"ok": True, "status": e.code, "final_host": urllib.parse.urlsplit(e.geturl() or url).hostname, "server": (e.headers.get("Server", "") if e.headers else "")[:40]}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": classify_error(e), "ms": int((time.monotonic() - t0) * 1000)}
    out.update(page_info(body))
    out["ms"] = int((time.monotonic() - t0) * 1000)
    return out


def http_plain(host: str, timeout: float) -> dict:
    """Plain HTTP without following redirects: Iran's filter redirects/iframes to 10.10.34.x."""
    try:
        c = http.client.HTTPConnection(host, 80, timeout=timeout)
        c.request("GET", "/", headers={"User-Agent": UA, "Host": host})
        r = c.getresponse()
        body = r.read(8192).decode("utf-8", "replace")
        loc = r.getheader("Location", "") or ""
        c.close()
        filtered = any(f in loc for f in FILTER_HOSTS) or any(f in body for f in FILTER_HOSTS)
        return {"ok": True, "status": r.status, "location_host": urllib.parse.urlsplit(loc).hostname if loc else None, "filter_page": filtered}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": classify_error(e)}


# ------------------------------------------------------------ verdict ------

def verdict(r: dict) -> str:
    sysdns, https, http = r["dns"]["system"], r["https"], r["http"]
    if sysdns.get("ok") and any(is_filter_ip(ip) for ip in sysdns.get("ips", [])):
        return "filtered"
    if http.get("filter_page"):
        return "filtered"
    if not sysdns.get("ok"):
        public_ok = any(v.get("ok") and v.get("ips") for v in r["dns"]["public"].values())
        return "dns_blocked" if public_ok else "dns_fail"
    if https.get("ok"):
        if https.get("pattern"):
            return "geo_blocked"
        if https["status"] in (403, 451):
            return "http_403"
        if https["status"] >= 500:
            return "server_error"
        return "ok"
    if https.get("error") in ("reset", "timeout", "tls_error") and http.get("ok") and not http.get("filter_page"):
        return "https_interference"
    return "unreachable"


def probe(host: str, timeout: float) -> dict:
    r = {"domain": host, "dns": {"system": system_dns(host, timeout), "public": {}}}
    for s in PUBLIC_DNS:
        r["dns"]["public"][s] = raw_dns_a(host, s, min(timeout, 5))
    r["https"] = https_get(host, timeout)
    r["http"] = http_plain(host, min(timeout, 8))
    r["verdict"] = verdict(r)
    return r


# --------------------------------------------------------------- main ------

def load_domains(args) -> list[dict]:
    if args.domains:
        lines = Path(args.domains).read_text(encoding="utf-8").splitlines()
        return [{"domain": l.strip().lower(), "status": None, "confidence": None} for l in lines if l.strip() and not l.startswith("#")]
    src = args.data
    if src.startswith("http"):
        with NO_PROXY.open(src, timeout=30) as r:
            data = json.loads(r.read())
    else:
        data = json.loads(Path(src).read_text(encoding="utf-8"))
    out = []
    for s in data["services"]:
        if not args.all and s.get("confidence") == "verified":
            continue
        out.append({"domain": s["domain"], "status": s.get("status"), "confidence": s.get("confidence")})
    return out


def main() -> int:
    here = Path(__file__).resolve().parent.parent
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data", default=str(here / "data" / "services.json"), help="path or URL of services.json")
    p.add_argument("--domains", help="text file with one domain per line (overrides --data)")
    p.add_argument("--all", action="store_true", help="also test entries that are already verified")
    p.add_argument("--isp", default="", help="optional label for your network, e.g. 'Irancell 4G'")
    p.add_argument("--workers", type=int, default=16)
    p.add_argument("--timeout", type=float, default=12.0)
    p.add_argument("--out", help="output file (default: probe-results-<date>.json)")
    args = p.parse_args()

    proxy_vars = [k for k in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy") if os.environ.get(k)]
    if proxy_vars:
        print(f"note: proxy variables set ({', '.join(proxy_vars)}); they are ignored, requests go direct.")
    print("Make sure VPN and anti-sanction DNS (Shecan, Begzar, 403...) are OFF, or the results are useless.\n")

    items = load_domains(args)
    known = {i["domain"]: i for i in items}
    print(f"Testing {len(items)} domains with {args.workers} workers (timeout {args.timeout}s)...")

    started = dt.datetime.now(dt.timezone.utc)
    results = []
    with cf.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(probe, i["domain"], args.timeout): i["domain"] for i in items}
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
        "proxy_env_ignored": bool(proxy_vars),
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
