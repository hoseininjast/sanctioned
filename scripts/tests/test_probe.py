"""Unit tests for scripts/probe.py (verdict + deep-check aggregation).

Run: python3 -m unittest discover -s scripts/tests
"""
import importlib.util
import unittest
from pathlib import Path

PROBE = Path(__file__).resolve().parents[1] / "probe.py"


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


probe = load_module("sanctioned_probe", PROBE)


def result(**kw):
    r = {
        "domain": "example.com",
        "dns": {"system": {"ok": True, "ips": ["93.184.216.34"]},
                "public": {"1.1.1.1": {"ok": True, "rcode": 0, "ips": ["93.184.216.34"]},
                           "8.8.8.8": {"ok": True, "rcode": 0, "ips": ["93.184.216.34"]}}},
        "https": {"ok": True, "status": 200, "pattern": None, "title": ""},
        "http": {"ok": True, "status": 200, "filter_page": False},
    }
    for k, v in kw.items():
        if isinstance(v, dict) and isinstance(r.get(k), dict):
            r[k] = {**r[k], **v}
        else:
            r[k] = v
    return r


class VerdictTests(unittest.TestCase):
    def test_ok(self):
        self.assertEqual(probe.verdict(result()), "ok")

    def test_filter_dns(self):
        r = result(dns={"system": {"ok": True, "ips": ["10.10.34.35"]}})
        self.assertEqual(probe.verdict(r), "filtered")

    def test_filter_page_http(self):
        self.assertEqual(probe.verdict(result(http={"filter_page": True})), "filtered")

    def test_geo_block_pattern(self):
        r = result(https={"ok": True, "status": 200, "pattern": "due-to-sanctions"})
        self.assertEqual(probe.verdict(r), "geo_blocked")

    def test_http_403(self):
        r = result(https={"ok": True, "status": 403, "pattern": None})
        self.assertEqual(probe.verdict(r), "http_403")

    def test_451(self):
        r = result(https={"ok": True, "status": 451, "pattern": None})
        self.assertEqual(probe.verdict(r), "http_403")

    def test_server_error(self):
        r = result(https={"ok": True, "status": 503, "pattern": None})
        self.assertEqual(probe.verdict(r), "server_error")

    def test_dns_blocked(self):
        r = result(dns={"system": {"ok": False, "error": "gaierror:8"}},
                   https={"ok": False, "error": "dns_error"})
        self.assertEqual(probe.verdict(r), "dns_blocked")

    def test_dns_fail_when_public_also_fails(self):
        r = result(dns={"system": {"ok": False, "error": "gaierror:8"},
                        "public": {"1.1.1.1": {"ok": False, "rcode": 3, "ips": []},
                                   "8.8.8.8": {"ok": False, "rcode": 3, "ips": []}}},
                   https={"ok": False, "error": "dns_error"})
        self.assertEqual(probe.verdict(r), "dns_fail")

    def test_https_interference(self):
        r = result(https={"ok": False, "error": "reset"}, http={"ok": True, "filter_page": False})
        self.assertEqual(probe.verdict(r), "https_interference")

    def test_unreachable(self):
        r = result(https={"ok": False, "error": "timeout"}, http={"ok": False})
        self.assertEqual(probe.verdict(r), "unreachable")


class CheckVerdictTests(unittest.TestCase):
    def test_reachable_statuses(self):
        for status in (200, 204, 301, 302, 400, 401, 404, 405, 429):
            with self.subTest(status=status):
                self.assertEqual(probe.check_verdict({"status": status}), "reachable")

    def test_blocked_statuses(self):
        for status in (403, 451):
            with self.subTest(status=status):
                self.assertEqual(probe.check_verdict({"status": status}), "blocked")

    def test_bot_check_is_inconclusive(self):
        self.assertEqual(
            probe.check_verdict({"status": 403, "title": "Just a moment..."}), "inconclusive")
        self.assertEqual(
            probe.check_verdict({"status": 403, "title": "Checking your browser before accessing"}),
            "inconclusive")

    def test_geo_pattern_blocks_even_with_200(self):
        self.assertEqual(probe.check_verdict({"status": 200, "pattern": "due-to-sanctions"}), "blocked")

    def test_reset_blocks_timeout_does_not(self):
        self.assertEqual(probe.check_verdict({"error": "reset"}), "blocked")
        self.assertEqual(probe.check_verdict({"error": "timeout"}), "inconclusive")

    def test_server_error_is_inconclusive(self):
        self.assertEqual(probe.check_verdict({"status": 500}), "inconclusive")


class SuggestTests(unittest.TestCase):
    def checks(self, *verdicts, kinds=None):
        kinds = kinds or ["app"] * len(verdicts)
        return [{"kind": k, "verdict": v} for k, v in zip(kinds, verdicts)]

    def test_all_reachable_works(self):
        s = probe.suggest(self.checks("reachable", "reachable", "reachable"))
        self.assertEqual(s["status"], "works")
        self.assertEqual(s["reachable"], 3)

    def test_blocked_core_is_blocked(self):
        s = probe.suggest(self.checks("reachable", "blocked", kinds=["app", "api"]))
        self.assertEqual(s["status"], "blocked")
        self.assertEqual(s["core_blocked"], ["api"])

    def test_blocked_non_core_is_partial(self):
        s = probe.suggest(self.checks("reachable", "blocked", kinds=["app", "docs"]))
        self.assertEqual(s["status"], "partial")

    def test_mixed_reachable_inconclusive_is_partial(self):
        s = probe.suggest(self.checks("reachable", "inconclusive"))
        self.assertEqual(s["status"], "partial")

    def test_all_inconclusive_gives_no_suggestion(self):
        s = probe.suggest(self.checks("inconclusive", "inconclusive"))
        self.assertIsNone(s["status"])

    def test_no_checks(self):
        self.assertEqual(probe.suggest([]), {})


if __name__ == "__main__":
    unittest.main()
