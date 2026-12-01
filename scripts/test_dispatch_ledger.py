import tempfile
import unittest
import time
from pathlib import Path
from datetime import datetime,timezone
from office_runner import sample_job,encode,digest
from dispatch_ledger import Ledger
from provider_worker import ROUTES

def job(id="task-1",budget=1):
    j=sample_job();j["evidence_kind"]="operator_exported";j["task"]["id"]=id;j["task"]["requests"]=budget
    return j

def receipt(id="provider-test",status=503):
    return {"executor":"single_gateway_text_worker","requested_route":ROUTES["particle"],"gateway_attempts":1,
        "status":"evaluated","decision":"HOLD","run_id":id,"http_status":status,
        "finished_at":datetime.now(timezone.utc).isoformat()}

class TestLedger(unittest.TestCase):
    def test_persistent_budget_and_cooldown(self):
        with tempfile.TemporaryDirectory() as d:
            l=Ledger(d);a=l.reserve(job());l.finish(a,receipt())
            l=Ledger(d)
            self.assertRaisesRegex(ValueError,"budget exhausted",l.reserve,job())
            self.assertRaisesRegex(ValueError,"cooling down",l.reserve,job("task-2"))
            s=l.snapshot();self.assertEqual(s["routes"][0]["state"],"cooldown")
            self.assertEqual(s["jobs"][0]["state"],"budget_exhausted")
            self.assertEqual((s["total_attempts"],s["total_budget"]),(1,1))
            self.assertEqual(s["timeline"][0]["http_status"],503)
            self.assertEqual(s["timeline"][0]["outcome"],"HOLD")
            self.assertNotIn("brief",s["timeline"][0])
            future=time.time()+400
            self.assertEqual(l.snapshot(future)["routes"][0]["state"],"review_required")
            self.assertRaisesRegex(ValueError,"budget exhausted",l.reserve,job(),future)
            self.assertTrue(l.reserve(job("task-2"),future))
    def test_crash_reservation_and_changed_export(self):
        with tempfile.TemporaryDirectory() as d:
            l=Ledger(d);l.reserve(job(budget=2))
            l=Ledger(d)
            self.assertRaisesRegex(ValueError,"Unresolved",l.reserve,job("task-2"))
            self.assertRaisesRegex(ValueError,"different approved export",l.reserve,job(budget=3))
            self.assertEqual(l.snapshot()["routes"][0]["state"],"unresolved")
    def test_recover_idempotent(self):
        with tempfile.TemporaryDirectory() as d:
            l=Ledger(d);p=Path(d)/"runs"/"provider-test";p.mkdir(parents=True)
            artifacts={"brief.json":encode(job()),"request-intent.json":encode({"route":ROUTES["particle"],"max_gateway_attempts":1})}
            for n,v in artifacts.items():(p/n).write_bytes(v)
            (p/"SHA256SUMS.txt").write_text("".join(f"{digest(v)}  {n}\n" for n,v in artifacts.items()))
            (p/"report.json").write_bytes(encode(receipt()))
            self.assertTrue(l.recover("provider-test",256))
            self.assertFalse(l.recover("provider-test",256))
            self.assertEqual(l.snapshot()["jobs"][0]["used"],1)
            self.assertEqual(l.snapshot()["routes"][0]["reason"],"operator_reported_upstream_429")
            self.assertRaisesRegex(ValueError,"budget exhausted",l.reserve,job())
            self.assertRaises(ValueError,l.recover,"../provider-test")
            (p/"brief.json").write_bytes(encode(job("changed")))
            self.assertRaisesRegex(ValueError,"integrity mismatch",l.recover,"provider-test")
if __name__=="__main__":
    unittest.main()
