from unittest import TestCase

from app import REPORT, subdivisions
from backtest import score, split


class EvaluationTests(TestCase):
    def test_boundary_and_missing_target(self):
        rows = {2000: [1, None], 2001: [2], 2005: [3], 2006: [4]}
        train, test = split(rows, 2001)
        self.assertEqual(train, [(2000, 1, 1)])
        self.assertEqual(test, [(2001, 1, 2), (2005, 1, 3)])

    def test_metrics(self):
        self.assertEqual(score([1, 3], [2, 2]), dict(n=2, mae=1, rmse=1, r2=0))

    def test_coverage(self):
        self.assertEqual(set(REPORT["regions"]), set(subdivisions))
        total = sum(v["monthly"]["n"] for v in REPORT["regions"].values())
        self.assertEqual(total, REPORT["overall"]["forest"]["n"])
