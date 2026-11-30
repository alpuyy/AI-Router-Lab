import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch,Mock
from office_runner import sample_job
from provider_worker import run,endpoint,eligible,parse_response,payload,ROUTES

def job():
    value=sample_job()
    value["evidence_kind"]="operator_exported"
    return value

class TestProviderWorker(unittest.TestCase):
    def test_endpoint_and_eligibility(self):
        self.assertEqual(endpoint("http://172.24.160.1:20128/v1"),("172.24.160.1",20128))
        for invalid in ["https://127.0.0.1:20128","http://8.8.8.8:20128","http://localhost:20128","http://127.0.0.1:1234","http://user@127.0.0.1:20128","http://127.0.0.1:20128/?x=y"]:
            with self.assertRaises(ValueError):endpoint(invalid)
        for agent in ["auto","gemini","nemotron","pickle"]:
            j=job();j["task"]["agent"]=agent
            with self.assertRaises(ValueError):eligible(j)
        with self.assertRaises(ValueError):eligible(sample_job())
        p=payload(job()["task"],ROUTES["particle"])
        self.assertFalse(p["stream"]);self.assertNotIn("tools",p)
        self.assertEqual(p["max_tokens"],1024)

    @patch("provider_worker.http.client.HTTPConnection")
    def test_one_request_and_local_draft(self,connection):
        client=connection.return_value
        response=client.getresponse.return_value
        response.status=200
        response.read.return_value=json.dumps({"model":ROUTES["particle"],"choices":[{"message":{"content":"A draft, not executed."},"finish_reason":"stop"}],"usage":{"prompt_tokens":50,"completion_tokens":20,"total_tokens":70}}).encode()
        with tempfile.TemporaryDirectory() as d:
            report,folder=run(job(),"http://127.0.0.1:20128","test-gateway-secret",Path(d))
            client.request.assert_called_once()
            self.assertEqual(client.request.call_args.args,("POST","/v1/chat/completions"))
            self.assertEqual(report["decision"],"DRAFT_RECEIVED")
            self.assertEqual(report["gateway_attempts"],1)
            self.assertIsNone(report["provider_requests"])
            self.assertIsNone(report["actual_billing_usd"])
            self.assertEqual(report["usage"]["input_tokens"],50)
            self.assertEqual(report["task_acceptance"],"unknown")
            self.assertEqual((folder/"draft.txt").read_text(),"A draft, not executed.")
            self.assertTrue(all(b"test-gateway-secret" not in x.read_bytes() for x in folder.iterdir()))
            self.assertNotIn("draft, not executed",json.dumps(report))
            self.assertNotIn(str(folder),json.dumps(report))

    @patch("provider_worker.http.client.HTTPConnection")
    def test_rate_limit_and_redirect_no_retry(self,connection):
        client=connection.return_value
        for code in (429,302,400,503):
            client.reset_mock()
            client.getresponse.return_value.status=code
            with tempfile.TemporaryDirectory() as d:
                report,folder=run(job(),"http://127.0.0.1:20128","test-key",Path(d))
                client.request.assert_called_once()
                client.getresponse.return_value.read.assert_not_called()
                self.assertEqual(report["http_status"],code)
                self.assertEqual(report["decision"],"REJECT" if code==429 else "HOLD")
                self.assertFalse((folder/"draft.txt").exists())

    @patch("provider_worker.http.client.HTTPConnection")
    def test_ambiguous_network_failure(self,connection):
        connection.return_value.request.side_effect=TimeoutError()
        with tempfile.TemporaryDirectory() as d:
            report,_=run(job(),"http://127.0.0.1:20128","test-key",Path(d))
            self.assertEqual(report["gateway_attempts"],1)
            self.assertIsNone(report["provider_requests"])
            self.assertEqual(report["decision"],"HOLD")
            connection.return_value.request.assert_called_once()

    def test_response_contract(self):
        with self.assertRaises(ValueError):parse_response(b'{"choices":[{"message":{"tool_calls":[{}],"content":"x"}}]}')
        _,usage=parse_response(b'{"choices":[{"message":{"content":"x"}}],"usage":{"prompt_tokens":true,"completion_tokens":-2},"model":"private-account-id"}')
        self.assertIsNone(usage["input_tokens"]);self.assertIsNone(usage["output_tokens"]);self.assertIsNone(usage["reported_model"])

if __name__=="__main__":
    unittest.main()
