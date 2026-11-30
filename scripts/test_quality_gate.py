import unittest
from quality_gate import archive_report, evaluate, parse_harness, CHECKS

class TestQualityGate(unittest.TestCase):
    def test_reject_regression_even_if_total_improves(self):
        r=evaluate({"a":"pass","b":"fail","c":"fail"},{"a":"fail","b":"pass","c":"pass"})
        self.assertEqual(r["decision"],"REJECT")
        self.assertEqual(r["regressions"],["a"])
        self.assertEqual(r["recovered"],["b","c"])

    def test_unknown_blocks(self):
        r=evaluate({"a":"pass"},{"a":"unknown"})
        self.assertEqual(r["decision"],"HOLD")
        self.assertEqual(r["unverified_previous_passes"],["a"])
        self.assertEqual(r["regressions"],[])
        self.assertEqual(evaluate({"a":"fail"},{"a":"pass"})["decision"],"PASS")

    def test_contract(self):
        self.assertRaises(ValueError,evaluate,{"a":"pass"},{"b":"pass"})
        self.assertRaises(ValueError,evaluate,{"a":"pass"},{"a":"maybe"})
        output="\n".join("PASS "+k for k in CHECKS)+"\n11/11 checks passed; 0 failed. Diagnostic VM stubs, not browser E2E."
        self.assertEqual(len(parse_harness(output,0)),11)
        self.assertRaises(ValueError,parse_harness,output,1)
        self.assertRaises(ValueError,parse_harness,output+"\nPASS "+CHECKS[0],0)
        self.assertRaises(ValueError,parse_harness,"PASS "+CHECKS[0],0)

    def test_pinned_archive_report(self):
        r=archive_report()
        self.assertEqual(r["status"],"evaluated")
        self.assertEqual((r["baseline_passed"],r["candidate_passed"],r["diagnostic_total"]),(5,7,11))
        self.assertEqual(r["decision"],"REJECT")
        self.assertEqual(len(r["recovered"]),2)
        self.assertEqual(len(r["failed"]),4)
        self.assertEqual(r["regressions"],[])
        self.assertEqual(r["unknown"],["independent browser acceptance"])

if __name__=="__main__":
    unittest.main()
