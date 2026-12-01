#!/usr/bin/env python3
import json
import io
import tempfile
import threading
import unittest
import urllib.request
import urllib.error
from pathlib import Path
from http.server import ThreadingHTTPServer
from office_live import Observer, FileFollower, SAMPLE, make_handler, discover, import_console, stream_console, MAX_LINE

class TestObserver(unittest.TestCase):
    def test_sample(self):
        o=Observer("sample")
        for line in SAMPLE:o.ingest(line)
        s=o.snapshot()
        self.assertEqual(s["counts"],{"request_started":3,"request_succeeded":2,"rate_limited":1,"fallback_notice":1})
        self.assertEqual(s["latest"]["particle"]["cached_tokens"],256)
        self.assertEqual(s["latest"]["nemotron"]["correlation"],"tentative_marker")
        self.assertTrue(all(e["evidence_kind"]=="simulated" for e in s["events"]))

    def test_ambiguous_and_privacy(self):
        o=Observer()
        o.ingest(SAMPLE[0])
        o.ingest(SAMPLE[0])
        e=o.ingest(SAMPLE[1])
        self.assertEqual(e["station"],"unknown")
        self.assertEqual(e["correlation"],"unattributed")
        e=o.ingest("[10:00:02] 🟢 X ERROR 400 · nvidia/private-account-id · token=SECRET_TEST")
        self.assertEqual(e["route"],"Unmapped route")
        e2=o.ingest("[10:00:03] 🟢 ❌ ERROR 400 · nvidia/private-account-id")
        self.assertEqual(e2["event_type"],"request_failed")
        text=json.dumps(o.snapshot())
        self.assertNotIn("SECRET_TEST",text)
        self.assertNotIn("private-account-id",text)
        self.assertIsNone(e["trace_id"])
        self.assertIsNone(e["timestamp_utc"])

    def test_file_follow_partial(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"console.log"
            p.write_text(SAMPLE[0]+"\n")
            o=Observer()
            follower=FileFollower(p,o,True)
            follower.poll()
            with p.open("a") as f:f.write(SAMPLE[1])
            follower.poll()
            self.assertEqual(o.seq,1)
            with p.open("a") as f:f.write("\n")
            follower.poll()
            self.assertEqual(o.seq,2)
            follower.poll()
            self.assertEqual(o.seq,2)
            p.write_text("[10:00:00] ignored\n")
            follower.poll()
            self.assertEqual(o.seq,2)

    def test_tail_skips_old(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"console.log"
            p.write_text(SAMPLE[0]+"\n")
            o=Observer()
            follower=FileFollower(p,o)
            follower.poll()
            self.assertEqual(o.seq,0)
            with p.open("a") as f:f.write(SAMPLE[1]+"\n")
            follower.poll()
            self.assertEqual(o.seq,1)
            self.assertEqual(o.events[-1]["correlation"],"unattributed")

    def test_missing_metrics_and_bounded_history(self):
        o=Observer()
        e=o.ingest("[10:01:01] 🟠 📊 DONE 123ms · IN 42 · OUT")
        self.assertIsNone(e["output_tokens"])
        for i in range(320):o.ingest(SAMPLE[1])
        self.assertEqual(len(o.events),300)
        self.assertEqual(o.counts["request_succeeded"],321)

    def test_discovery(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)/"9router"
            root.mkdir()
            logs=root/"logs"
            logs.mkdir()
            good=logs/"console.log"
            good.write_text("\n".join(SAMPLE)+"\n",encoding="utf-8")
            (logs/"irrelevant.log").write_text("not console data")
            (logs/"auth.log").write_text(SAMPLE[0])
            (logs/"secrets.json").write_text(SAMPLE[0])
            (root/"db").mkdir()
            (root/"db"/"console.log").write_text(SAMPLE[0])
            outside=Path(d)/"outside.log"
            outside.write_text(SAMPLE[0])
            (logs/"linked.log").symlink_to(outside)
            self.assertEqual([(p,n) for p,n,_ in discover([root,root])],[(good,7)])
            self.assertEqual(discover([root/"absent"]),[])

    def test_paste_snapshot(self):
        o=Observer("imported")
        count=import_console(io.StringIO(SAMPLE[0]+"\n"+SAMPLE[1]+"\nEND_LOG\n"+SAMPLE[2]),o)
        self.assertEqual(count,2)
        self.assertEqual(o.snapshot()["mode"],"imported")
        self.assertTrue(all(e["evidence_kind"]=="operator_reported" for e in o.events))
        self.assertIn("not a live file",o.source_status)
        self.assertRaises(ValueError,import_console,io.StringIO("x"*(MAX_LINE+1)),Observer("imported"))

    def test_source_health_and_recovery(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"console.log"
            p.write_text(SAMPLE[0]+"\n")
            o=Observer()
            f=FileFollower(p,o,True)
            f.poll()
            self.assertEqual(o.snapshot()["health"]["state"],"file_readable")
            self.assertIsNone(o.snapshot()["health"]["last_growth_age_seconds"])
            with p.open("a") as w:w.write(SAMPLE[1]+"\n")
            f.poll()
            self.assertEqual(o.snapshot()["health"]["state"],"file_growth_observed")
            self.assertEqual(o.snapshot()["health"]["recognized_lines"],2)
            p.unlink()
            f.poll()
            self.assertEqual(o.snapshot()["health"]["state"],"file_unavailable")
            p.write_text(SAMPLE[0]+"\n")
            f.poll()
            self.assertEqual(o.snapshot()["health"]["state"],"file_readable")
            self.assertEqual(o.seq,3)
            link=Path(d)/"linked.log"
            link.symlink_to(p)
            bad=Observer()
            FileFollower(link,bad,True).poll()
            self.assertEqual(bad.snapshot()["health"]["state"],"file_unavailable")

    def test_stream_bounded_and_eof(self):
        o=Observer("stream")
        data=SAMPLE[0]+"\n"+"x"*(MAX_LINE+20)+SAMPLE[0]+"\n"+SAMPLE[1]+"\n"+SAMPLE[0]
        stream_console(io.StringIO(data),o,threading.Event())
        snap=o.snapshot()
        self.assertEqual(snap["health"]["state"],"stream_ended")
        self.assertEqual(o.seq,2)
        self.assertTrue(all(e["evidence_kind"]=="operator_streamed" for e in snap["events"]))
        self.assertIsNone(snap["events"][-1]["timestamp_utc"])

    def test_http_boundary(self):
        o=Observer("sample")
        o.ingest(SAMPLE[0])
        server=ThreadingHTTPServer(("127.0.0.1",0),make_handler(o))
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        base=f"http://127.0.0.1:{server.server_port}"
        try:
            with urllib.request.urlopen(base+"/api/events",timeout=3) as r:
                self.assertEqual(json.load(r)["mode"],"sample")
                self.assertEqual(r.headers["Cache-Control"],"no-store")
            for path in ["/","/operations","/hq.js","/hq.css","/local.js","/office.css","/logo.svg","/director","/director.js","/quality","/quality.js","/meeting","/meeting.js","/runner","/runner.js","/dispatch","/dispatch.js","/mission","/mission.js"]:
                with urllib.request.urlopen(base+path,timeout=3) as r:self.assertEqual(r.status,200)
            with urllib.request.urlopen(base+"/",timeout=3) as r:
                self.assertIn(b"Intelligent Agent Office",r.read())
            with urllib.request.urlopen(base+"/operations",timeout=3) as r:
                self.assertIn(b"Read-only console event monitor",r.read())
            with urllib.request.urlopen(base+"/api/quality",timeout=3) as r:
                self.assertEqual(json.load(r)["status"],"unavailable")
            with urllib.request.urlopen(base+"/api/runner",timeout=3) as r:
                self.assertEqual(json.load(r)["status"],"unavailable")
            with urllib.request.urlopen(base+"/api/dispatch",timeout=3) as r:
                self.assertEqual(json.load(r)["status"],"unavailable")
            for path in ["/README.md","/../README.md","/api/raw"]:
                with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(base+path,timeout=3)
                try:
                    self.assertEqual(e.exception.code,404)
                finally:
                    e.exception.close()
            request=urllib.request.Request(base+"/api/events",headers={"Host":"untrusted.example"})
            with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(request,timeout=3)
            try:
                self.assertEqual(e.exception.code,403)
            finally:
                e.exception.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)

if __name__=="__main__":
    unittest.main()
