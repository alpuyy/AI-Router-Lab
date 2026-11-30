import json
import tempfile
import unittest
from pathlib import Path
from office_runner import sample_job,validate,run,verify_package,load_job

class TestRunner(unittest.TestCase):
    def test_actual_package_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            base=Path(tmp)
            job=sample_job()
            report,folder=run(job,base)
            self.assertEqual(report["decision"],"PACKAGE_VERIFIED")
            self.assertEqual(report["provider_requests"],0)
            self.assertEqual(report["task_acceptance"],"unknown")
            self.assertEqual(len(report["checks"]),5)
            self.assertEqual(json.loads((folder/"report.json").read_text()),report)
            _,second=run(job,base)
            self.assertNotEqual(folder,second)
            self.assertTrue((folder/"brief.json").exists())
            (folder/"implementation-plan.md").write_text("modified")
            self.assertIn({"name":"Artifact checksum verification","status":"fail"},verify_package(folder,job))
    def test_invalid_jobs(self):
        for key,value in [("status","queued"),("requests",True),("minutes",31),("agent","unknown"),("id","../escape")]:
            job=sample_job();job["task"][key]=value
            with self.assertRaises(ValueError):validate(job)
    def test_load_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"job.json"
            j=sample_job();p.write_text(json.dumps(j))
            with self.assertRaises(ValueError):load_job(p)
            j["evidence_kind"]="operator_exported";p.write_text(json.dumps(j))
            self.assertEqual(load_job(p),j)
    def test_no_execution_of_text(self):
        with tempfile.TemporaryDirectory() as tmp:
            j=sample_job();target=Path(tmp)/"should-not-exist"
            j["task"]["description"]="touch "+str(target)
            report,_=run(j,Path(tmp))
            self.assertEqual(report["decision"],"PACKAGE_VERIFIED")
            self.assertFalse(target.exists())
if __name__=="__main__":
    unittest.main()
