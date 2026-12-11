"""Unit tests for scripts/apply-probe.py.

Run: python3 -m unittest discover -s scripts/tests
"""
import copy
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "apply-probe.py"


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


apply_probe = load_module("sanctioned_apply_probe", SCRIPT)


def service(domain, status="blocked", confidence="community-reported", notes=None):
    return {
        "domain": domain,
        "name": domain,
        "category": "other",
        "status": status,
        "confidence": confidence,
        "lastChecked": "2026-12-01",
        "source": "https://example.org/list",
        "alternatives": [],
        **({"notes": notes} if notes else {}),
    }


def data(*services):
    return {"version": 1, "updated": "2026-12-01", "services": list(services)}


def observation(domain, verdict="ok", https=None, http=None, dns=None, isp="Mokhaberat",
                date="2026-12-11", checks=None, suggestion=None):
    o = {
        "domain": domain,
        "verdict": verdict,
        "https": {"ok": True, "status": 200, "title": "", "pattern": None, **(https or {})},
        "http": {"ok": True, "filter_page": False, **(http or {})},
        "dns": dns or {
            "system": {"ok": True, "ips": ["93.184.216.34"]},
            "public": {"1.1.1.1": {"ok": True, "rcode": 0, "ips": ["93.184.216.34"]},
                       "8.8.8.8": {"ok": True, "rcode": 0, "ips": ["93.184.216.34"]}},
        },
        "checks": checks or [],
        "suggestion": suggestion or {},
        "_isp": isp,
        "_date": date,
    }
    return o


NX = {
    "system": {"ok": False, "error": "gaierror:8"},
    "public": {"1.1.1.1": {"ok": False, "rcode": 3, "ips": []},
               "8.8.8.8": {"ok": False, "rcode": 3, "ips": []}},
}


class ApplyStatusTests(unittest.TestCase):
    def apply_one(self, svc, obs):
        d, changes = apply_probe.apply(data(svc), [obs])
        return d["services"][0] if d["services"] else None, changes

    def test_geo_blocked_becomes_blocked(self):
        svc, _ = self.apply_one(service("a.com", "partial"), observation("a.com", "geo_blocked"))
        self.assertEqual(svc["status"], "blocked")

    def test_http_403_becomes_blocked(self):
        svc, _ = self.apply_one(service("a.com", "unknown"), observation("a.com", "http_403"))
        self.assertEqual(svc["status"], "blocked")

    def test_bot_check_keeps_status(self):
        svc, _ = self.apply_one(
            service("a.com", "partial"),
            observation("a.com", "http_403", https={"status": 403, "title": "Just a moment..."}))
        self.assertEqual(svc["status"], "partial")
        self.assertIn("bot check", svc["notes"])

    def test_filtered_becomes_vpn(self):
        svc, _ = self.apply_one(service("a.com", "partial"), observation("a.com", "filtered"))
        self.assertEqual(svc["status"], "vpn")

    def test_ok_on_blocked_becomes_partial(self):
        svc, _ = self.apply_one(service("a.com", "blocked"), observation("a.com", "ok"))
        self.assertEqual(svc["status"], "partial")

    def test_ok_on_works_stays_works(self):
        svc, _ = self.apply_one(service("a.com", "works"), observation("a.com", "ok"))
        self.assertEqual(svc["status"], "works")

    def test_ok_on_unknown_stays_unknown(self):
        svc, _ = self.apply_one(service("a.com", "unknown"), observation("a.com", "ok"))
        self.assertEqual(svc["status"], "unknown")

    def test_requested_works_suggestion(self):
        svc, _ = self.apply_one(
            service("a.com", "blocked"),
            observation("a.com", "ok", suggestion={"status": "works"}))
        self.assertEqual(svc["status"], "works")

    def test_core_blocked_suggestion(self):
        svc, _ = self.apply_one(
            service("a.com", "partial"),
            observation("a.com", "ok", suggestion={"status": "blocked"}))
        self.assertEqual(svc["status"], "blocked")

    def test_timeout_is_note_only(self):
        svc, _ = self.apply_one(service("a.com", "blocked"), observation("a.com", "unreachable"))
        self.assertEqual(svc["status"], "blocked")
        self.assertIn("no HTTPS response", svc["notes"])


class RemovalTests(unittest.TestCase):
    def test_nxdomain_on_both_resolvers_removes(self):
        d, changes = apply_probe.apply(data(service("dead.com")), [observation("dead.com", "dns_fail", dns=NX)])
        self.assertEqual(d["services"], [])
        self.assertEqual(changes[0]["kind"], "remove")

    def test_nxdomain_on_one_resolver_does_not_remove(self):
        dns = copy.deepcopy(NX)
        dns["public"]["8.8.8.8"] = {"ok": True, "rcode": 0, "ips": ["1.2.3.4"]}
        d, _ = apply_probe.apply(data(service("alive.com")), [observation("alive.com", "dns_fail", dns=dns)])
        self.assertEqual(len(d["services"]), 1)

    def test_verified_entry_is_never_touched(self):
        svc = service("verified.com", "blocked", confidence="verified")
        d, _ = apply_probe.apply(data(svc), [observation("verified.com", "filtered")])
        self.assertEqual(d["services"][0]["status"], "blocked")


class NoteTests(unittest.TestCase):
    def test_replaces_old_probe_segment_instead_of_appending(self):
        old = ("Listed as restricting Iranian users in: source. "
               "Iran test (Mokhaberat, 2026-12-10): HTTP 403 (Cloudflare).")
        d, _ = apply_probe.apply(data(service("a.com", notes=old)), [observation("a.com", "ok")])
        svc = d["services"][0]
        self.assertEqual(svc["notes"].count("Iran test"), 1)
        self.assertIn("2026-12-11", svc["notes"])
        self.assertNotIn("2026-12-10", svc["notes"])

    def test_note_stays_under_limit(self):
        long_prefix = "Listed as restricting Iranian users in: " + ("a long source name, " * 10)
        d, _ = apply_probe.apply(data(service("a.com", notes=long_prefix)),
                                 [observation("a.com", "geo_blocked")])
        svc = d["services"][0]
        self.assertLessEqual(len(svc["notes"]), 280)
        self.assertIn("Iran test", svc["notes"])

    def test_idempotent(self):
        d = data(service("a.com", "blocked"))
        d, _ = apply_probe.apply(d, [observation("a.com", "http_403")])
        first = d["services"][0]["notes"]
        d, _ = apply_probe.apply(d, [observation("a.com", "http_403")])
        self.assertEqual(d["services"][0]["notes"], first)

    def test_multiple_isps_are_listed(self):
        d, _ = apply_probe.apply(data(service("a.com", "blocked")), [
            observation("a.com", "http_403", https={"status": 403}, isp="Mokhaberat"),
            observation("a.com", "ok", isp="MCI"),
        ])
        note = d["services"][0]["notes"]
        self.assertIn("Mokhaberat, MCI", note)
        self.assertIn("Mokhaberat: HTTP 403", note)
        self.assertIn("MCI: homepage loads", note)

    def test_lastchecked_moves_forward_only(self):
        d, _ = apply_probe.apply(data(service("a.com")), [observation("a.com", "ok", date="2026-11-01")])
        self.assertEqual(d["services"][0]["lastChecked"], "2026-12-01")


class FileTests(unittest.TestCase):
    def test_load_probe_rejects_vpn_path(self):
        doc = {"tool": "sanctioned-probe", "path_check": {"direct": False}, "results": []}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(doc, f)
            path = f.name
        with self.assertRaises(SystemExit):
            apply_probe.load_probe([path])
        Path(path).unlink()

    def test_load_probe_reads_results(self):
        doc = {"tool": "sanctioned-probe", "path_check": {"direct": True},
               "finished": "2026-12-11T10:00:00+00:00", "isp_label": "Mokhaberat",
               "results": [{"domain": "a.com", "verdict": "ok"}]}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(doc, f)
            path = f.name
        obs, bad = apply_probe.load_probe([path])
        Path(path).unlink()
        self.assertEqual(len(obs), 1)
        self.assertEqual(obs[0]["_isp"], "Mokhaberat")
        self.assertEqual(obs[0]["_date"], "2026-12-11")
        self.assertEqual(bad, set())


if __name__ == "__main__":
    unittest.main()
