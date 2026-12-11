#!/usr/bin/env python3
"""
Apply one or more probe-results JSON files (from scripts/probe.py) to
data/services.json.

    python3 scripts/apply-probe.py probe-results-20261211-1200.json
    python3 scripts/apply-probe.py --dry-run probe-results-*.json
    python3 scripts/apply-probe.py --data data/services.json --out /tmp/new.json results.json

Rules (homepage):

  geo_blocked                    -> blocked
  http_403 / 451                 -> blocked, unless the page is a bot check
                                    ("Just a moment", "Checking your browser")
  filtered                       -> vpn (filtered inside Iran)
  homepage ok, listed blocked    -> partial
  timeout / tls / reset / 5xx    -> note only
  NXDOMAIN on both public DNS    -> remove the entry (do not guess a status)

When the probe also tested deep checks (`checks` in data/services.json) and
wrote a service-level `suggestion`, that suggestion wins over the homepage:
all checks reachable -> works, a blocked core check (signin/api/registry/
download) -> blocked, a mix -> partial.

What it writes:

* the status and `lastChecked` of entries it actually tested (never for
  `verified` entries, which need a primary source, not a probe);
* a compact "Iran test (ISP, ...; date): ..." segment in `notes`. An older
  probe segment is replaced instead of appended, so the script is idempotent
  and notes stay under the 280-character limit;
* `updated` becomes the newest probe date.

Multiple files are merged. Observations are grouped per ISP label, so a note
can read "Iran test (Mokhaberat, MCI; 2026-12-11): Mokhaberat: HTTP 403;
MCI: homepage loads." The strictest observation wins: any geo block makes the
entry blocked, any filtering makes it vpn.

Only the Python standard library is used. Nothing is fetched.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

MAX_NOTE = 280
PROBE_MARK = "Iran test ("
CORE_KINDS = {"signin", "api", "registry", "download"}
BOT_TITLES = ("just a moment", "checking your browser")


# ------------------------------------------------------------- helpers -----

def is_bot_check(title: str) -> bool:
    t = (title or "").lower()
    return any(b in t for b in BOT_TITLES)


def short(text: str, limit: int) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    if len(text) <= limit:
        return text
    cut = text[: max(0, limit - 1)].rsplit(" ", 1)[0]
    return (cut or text[: max(0, limit - 1)]) + "…"


def split_note(note: str) -> tuple[str, str]:
    """Return (text before the probe segment, old probe segment)."""
    idx = note.find(PROBE_MARK)
    if idx == -1:
        return note.strip(), ""
    return note[:idx].rstrip(), note[idx:].strip()


def fit_note(prefix: str, segment: str) -> str:
    """Keep prefix and segment, shortening the prefix (not the probe result)."""
    prefix, segment = prefix.strip(), segment.strip()
    if not prefix:
        return short(segment, MAX_NOTE)
    if len(prefix) + 1 + len(segment) <= MAX_NOTE:
        return f"{prefix} {segment}"
    room = MAX_NOTE - len(segment) - 1
    if room >= 24:
        return f"{short(prefix, room)} {segment}"
    # Very long probe text: shorten both, never silently drop the result.
    keep = max(40, MAX_NOTE - 60)
    return f"{short(prefix, 60)} {short(segment, keep)}"


def parse_date(value: str | None) -> str | None:
    if not value:
        return None
    m = re.match(r"(\d{4}-\d{2}-\d{2})", value)
    return m.group(1) if m else None


def nxdomain(dns: dict) -> bool:
    """True only when both public resolvers explicitly answered NXDOMAIN."""
    public = dns.get("public") or {}
    answers = [public.get("1.1.1.1"), public.get("8.8.8.8")]
    answers = [a for a in answers if a]
    return len(answers) == 2 and all(a.get("rcode") == 3 for a in answers)


# --------------------------------------------------------- one result ------

def check_verdict(c: dict) -> str:
    """reachable | blocked | inconclusive, per deep check."""
    if c.get("verdict"):
        return c["verdict"]  # written by probe.py v3
    if c.get("error"):
        err = c["error"]
        return "blocked" if err in ("reset", "filtered") else "inconclusive"
    if c.get("filter_page"):
        return "blocked"
    if c.get("pattern"):
        return "blocked"
    status = c.get("status")
    if status in (403, 451):
        return "inconclusive" if is_bot_check(c.get("title", "")) else "blocked"
    if status is not None and (200 <= status < 400 or status in (400, 401, 404, 405, 429)):
        return "reachable"
    return "inconclusive"


def summarise_check(c: dict) -> str:
    v = check_verdict(c)
    if v == "reachable":
        return f"{c.get('kind', 'check')} ok"
    if v == "blocked":
        status = c.get("status")
        if c.get("pattern"):
            return f"{c.get('kind', 'check')} block page"
        if c.get("filter_page"):
            return f"{c.get('kind', 'check')} filtered"
        if c.get("error") in ("reset", "timeout", "tls_error"):
            return f"{c.get('kind', 'check')} {c.get('error')}"
        return f"{c.get('kind', 'check')} HTTP {status}" if status else f"{c.get('kind', 'check')} blocked"
    return f"{c.get('kind', 'check')} inconclusive"


def observation_status(obs: dict, listed_status: str) -> str:
    """The status this single observation implies (or listed_status)."""
    verdict = obs.get("verdict")
    if verdict == "filtered":
        return "vpn"
    if verdict == "geo_blocked":
        return "blocked"
    if verdict in ("http_403", "http_451"):
        https = obs.get("https") or {}
        if is_bot_check(https.get("title", "")):
            return listed_status  # inconclusive
        return "blocked"
    if verdict == "ok":
        suggestion = (obs.get("suggestion") or {}).get("status")
        if suggestion in ("works", "partial", "blocked"):
            return suggestion
        if listed_status == "blocked":
            return "partial"
    return listed_status


def observation_summary(obs: dict) -> str:
    verdict = obs.get("verdict")
    https = obs.get("https") or {}
    checks = obs.get("checks") or []
    suggestion = obs.get("suggestion") or {}

    if verdict == "filtered":
        return "filtered inside Iran"
    if verdict == "geo_blocked":
        status = https.get("status")
        pattern = https.get("pattern")
        bits = [f"HTTP {status}"] if status else []
        if pattern:
            bits.append(pattern)
        return "block page" + (f" ({', '.join(bits)})" if bits else "")
    if verdict in ("http_403", "http_451"):
        status = https.get("status") or 403
        if is_bot_check(https.get("title", "")):
            return f"bot check (HTTP {status}, inconclusive)"
        title = short(https.get("title", ""), 50)
        return f"HTTP {status}" + (f" ({title})" if title else "")
    if verdict == "ok":
        if suggestion.get("status") == "works":
            total = len(checks)
            return f"homepage and {total}/{total} checks reachable"
        if suggestion.get("status") == "blocked":
            blocked = [c.get("kind") for c in checks if check_verdict(c) == "blocked"]
            core = [k for k in blocked if k in CORE_KINDS]
            return "homepage loads; core checks blocked" + (f" ({', '.join(core[:3])})" if core else "")
        if suggestion.get("status") == "partial":
            blocked = [c.get("kind") for c in checks if check_verdict(c) == "blocked"]
            reach = [c for c in checks if check_verdict(c) == "reachable"]
            if blocked:
                return (f"homepage loads; {len(reach)}/{len(checks)} checks reachable, "
                        f"{', '.join(blocked[:3])} blocked")
            return f"homepage loads; {len(reach)}/{len(checks)} checks reachable"
        return "homepage loads; sign-in, downloads and APIs untested"
    if verdict == "server_error":
        return f"HTTP {https.get('status', '5xx')} (server error)"
    if verdict == "dns_blocked":
        return "DNS blocked inside Iran"
    if verdict == "https_interference":
        return "HTTPS interference (plain HTTP answered)"
    if verdict in ("timeout", "tls_error", "reset", "refused"):
        return f"no HTTPS response ({verdict})"
    if verdict in ("unreachable", "dns_fail", "dns_error"):
        return "no HTTPS response (dns)"
    err = https.get("error")
    return f"no HTTPS response ({err})" if err else "inconclusive"


def merge_suggestions(observations: list[dict], listed_status: str) -> str:
    """Aggregate one status over several ISP observations."""
    implied = [observation_status(o, listed_status) for o in observations]
    if "blocked" in implied:
        return "blocked"
    if "vpn" in implied:
        return "vpn"
    if all(s == "works" for s in implied) and any(s != listed_status for s in implied):
        return "works"
    if any(s == "works" for s in implied) and any(s == "partial" for s in implied):
        return "partial"
    # No checks and homepage ok: keep the previous status unless listed blocked.
    if all(o.get("verdict") == "ok" for o in observations) and listed_status == "blocked":
        return "partial"
    return listed_status


def build_segment(observations: list[dict]) -> str:
    """The note text inside 'Iran test (...)': compact, one line."""
    isps: list[str] = []
    dates: list[str] = []
    for o in observations:
        label = (o.get("_isp") or "unknown").strip() or "unknown"
        if label not in isps:
            isps.append(label)
        d = parse_date(o.get("_date"))
        if d and d not in dates:
            dates.append(d)
    label = ", ".join(isps)
    date = max(dates) if dates else dt.date.today().isoformat()

    summaries = [observation_summary(o) for o in observations]
    if len(set(summaries)) == 1:
        body = summaries[0]
    else:
        pairs = [f"{o.get('_isp', 'unknown')}: {s}" for o, s in zip(observations, summaries)]
        body = "; ".join(pairs)
    return f"Iran test ({label}; {date}): {short(body, 220)}."


# --------------------------------------------------------------- apply -----

def load_probe(paths: list[str]) -> tuple[list[dict], set[str]]:
    observations: list[dict] = []
    bad: set[str] = set()
    for p in paths:
        doc = json.loads(Path(p).read_text(encoding="utf-8"))
        if doc.get("tool") != "sanctioned-probe":
            raise SystemExit(f"{p}: not a sanctioned-probe file")
        direct = (doc.get("path_check") or {}).get("direct")
        if direct is not True:
            raise SystemExit(f"{p}: path_check.direct is not true; the probe did not go direct (VPN?)")
        date = parse_date(doc.get("finished") or doc.get("started"))
        label = (doc.get("isp_label") or "").strip()
        for r in doc.get("results") or []:
            if not r.get("domain"):
                continue
            r = dict(r)
            r["_isp"] = label or "unknown"
            r["_date"] = date
            if r.get("verdict") == "probe_error":
                bad.add(r["domain"])
                continue
            observations.append(r)
    return observations, bad


def apply(data: dict, observations: list[dict]) -> tuple[dict, list[dict]]:
    by_domain: dict[str, list[dict]] = {}
    for o in observations:
        by_domain.setdefault(o["domain"], []).append(o)

    services = data["services"]
    changes: list[dict] = []
    removed: set[str] = set()

    for svc in services:
        dom = svc["domain"]
        obs = by_domain.get(dom)
        if not obs:
            continue
        if svc.get("confidence") == "verified":
            continue  # a probe never overrides a primary source
        if all(nxdomain(o.get("dns") or {}) for o in obs):
            removed.add(dom)
            changes.append({"kind": "remove", "domain": dom, "old": svc["status"], "new": None,
                            "note": "NXDOMAIN on 1.1.1.1 and 8.8.8.8"})
            continue

        old_status = svc["status"]
        new_status = merge_suggestions(obs, old_status)
        segment = build_segment(obs)
        prefix, _ = split_note(svc.get("notes") or "")
        note = fit_note(prefix, segment)
        if note != (svc.get("notes") or "").strip():
            svc["notes"] = note

        date = max((parse_date(o.get("_date")) or "0000-00-00") for o in obs)
        if date and date >= (svc.get("lastChecked") or "0000-00-00"):
            svc["lastChecked"] = date

        if new_status != old_status:
            svc["status"] = new_status
            changes.append({"kind": "status", "domain": dom, "old": old_status, "new": new_status,
                            "note": observation_summary(obs[0])})
        else:
            changes.append({"kind": "note", "domain": dom, "old": old_status, "new": new_status,
                            "note": observation_summary(obs[0])})

    if removed:
        data["services"] = [s for s in services if s["domain"] not in removed]

    dates = [parse_date(o.get("_date")) for o in observations]
    dates = [d for d in dates if d]
    newest = max([data.get("updated") or "0000-00-00", *dates])
    data["updated"] = newest
    return data, changes


def print_diff(changes: list[dict]) -> None:
    counts: dict[str, int] = {}
    for c in changes:
        key = c["kind"] if c["kind"] != "status" else f"{c['old']} → {c['new']}"
        counts[key] = counts.get(key, 0) + 1
    print("Changes:")
    for k, v in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {v:5}  {k}")
    for c in changes:
        if c["kind"] == "status":
            print(f"  {c['domain']}: {c['old']} → {c['new']} ({c['note']})")
    for c in changes:
        if c["kind"] == "remove":
            print(f"  {c['domain']}: removed ({c['note']})")


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("probes", nargs="+", help="probe-results-*.json files")
    p.add_argument("--data", default=str(root / "data" / "services.json"))
    p.add_argument("--out", help="write here instead of editing --data in place")
    p.add_argument("--dry-run", action="store_true", help="print the diff and write nothing")
    args = p.parse_args()

    observations, bad = load_probe(args.probes)
    if bad:
        print(f"warning: {len(bad)} domains had probe errors and were skipped", file=sys.stderr)

    path = Path(args.data)
    data = json.loads(path.read_text(encoding="utf-8"))
    before = len(data["services"])
    data, changes = apply(data, observations)

    print_diff(changes)
    print(f"\nServices: {before} → {len(data['services'])} · tested: {len(observations)} · "
          f"changed: {sum(c['kind'] != 'note' for c in changes)}")

    if args.dry_run:
        print("Dry run: nothing written.")
        return 0
    out = Path(args.out) if args.out else path
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
