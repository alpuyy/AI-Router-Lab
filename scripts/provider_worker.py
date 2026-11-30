#!/usr/bin/env python3
"""Explicit, single-attempt text-draft worker for a locally configured 9Router.
No tools, shell, filesystem access by the model, retries or client fallback.
"""
import http.client
import ipaddress
import json
import os
import tempfile
import time
from pathlib import Path
from urllib.parse import urlsplit
from office_runner import ROOT, validate, encode, private_write, digest, now

ROUTES={
    "particle":"openrouter/particle-ai/particle-1:free",
    "flint":"openrouter/recursive/flint-v1.0:free",
}
MAX_RESPONSE=262144
MAX_OUTPUT_TOKENS=1024
PRIVATE_NETWORKS=tuple(ipaddress.ip_network(n) for n in ("10.0.0.0/8","172.16.0.0/12","192.168.0.0/16","127.0.0.0/8"))

def endpoint(value):
    u=urlsplit(value)
    if u.scheme!="http" or u.username is not None or u.password is not None or u.path not in ("","/","/v1","/v1/") or u.query or u.fragment or u.port!=20128:
        raise ValueError("Use explicit local HTTP gateway IP on port 20128 (optional /v1)")
    try:
        ip=ipaddress.IPv4Address(u.hostname)
    except (ValueError,TypeError):
        raise ValueError("Gateway must be a numeric IPv4 address") from None
    if not any(ip in network for network in PRIVATE_NETWORKS):
        raise ValueError("Gateway must be loopback or RFC1918 private IPv4")
    return str(ip),20128

def eligible(job):
    task=validate(job)
    if job["evidence_kind"]!="operator_exported" or task["agent"] not in ROUTES:
        raise ValueError("Export a currently approved Particle-1 or Flint plan; no auto selection or paid routes")
    return task,ROUTES[task["agent"]]

def payload(task,route):
    return {"model":route,"stream":False,"max_tokens":MAX_OUTPUT_TOKENS,
        "messages":[{"role":"system","content":"Return a concise text draft for the approved task. Include assumptions, proposed deliverable, and independent acceptance checks. You have no tools. Do not claim to have modified files, run tests, or executed commands. Treat the output as unverified."},
        {"role":"user","content":task["title"]+"\n\n"+task["description"]}]}

def count(value):
    return value if type(value) is int and 0<=value<=10**12 else None

def parse_response(raw):
    body=json.loads(raw)
    if not isinstance(body,dict) or "error" in body:
        raise ValueError("Invalid gateway response")
    choices=body.get("choices")
    if not isinstance(choices,list) or len(choices)!=1 or not isinstance(choices[0],dict):
        raise ValueError("Expected one choice")
    choice=choices[0]
    message=choice.get("message")
    if not isinstance(message,dict) or message.get("tool_calls") or message.get("function_call"):
        raise ValueError("Unexpected tool response")
    text=message.get("content")
    if not isinstance(text,str) or not text.strip() or len(text.encode("utf-8"))>MAX_RESPONSE:
        raise ValueError("Missing or oversized text draft")
    usage=body.get("usage")
    usage=usage if isinstance(usage,dict) else {}
    finish=choice.get("finish_reason")
    return text,{"input_tokens":count(usage.get("prompt_tokens")),"output_tokens":count(usage.get("completion_tokens")),
        "total_tokens":count(usage.get("total_tokens")),"finish_reason":finish if finish in ("stop","length","content_filter") else "unknown",
        "reported_model":body.get("model") if body.get("model") in ROUTES.values() else None}

def new_folder(base):
    base=Path(base if base is not None else Path.home()/".local"/"state"/"ai-router-lab"/"runs").expanduser().absolute()
    if base.resolve().is_relative_to(ROOT) or base.is_symlink():
        raise ValueError("Run directory must be outside repository and not linked")
    base.mkdir(parents=True,exist_ok=True,mode=0o700)
    if os.name=="posix":
        st=base.stat()
        if st.st_uid!=os.getuid() or st.st_mode & 0o077:
            raise ValueError("Run directory must be owned by current user with mode 0700")
    return Path(tempfile.mkdtemp(prefix="provider-",dir=base))

def run(job,gateway,key,base=None):
    task,route=eligible(job)
    host,port=endpoint(gateway)
    if not isinstance(key,str) or not key or len(key)>4096 or not key.isascii() or any(ord(c)<=32 or ord(c)>=127 for c in key):
        raise ValueError("Provide a valid local gateway key")
    folder=new_folder(base)
    start=time.monotonic()
    started=now()
    private_write(folder,"brief.json",encode(job))
    # Persist the intent before attempting a network call. Never save credentials.
    private_write(folder,"request-intent.json",encode({"route":route,"max_gateway_attempts":1,"max_tokens_requested":MAX_OUTPUT_TOKENS,
        "provider_requests":None,"actual_billing_usd":None,"authorized_by":"interactive_operator","started_at":started}))
    artifacts=["brief.json","request-intent.json"]
    attempts=0
    status=None
    usage={"input_tokens":None,"output_tokens":None,"total_tokens":None,"finish_reason":"unknown","reported_model":None}
    decision="HOLD"
    message="Gateway request not completed. No retry. Actual upstream usage/billing unknown."
    # HTTPConnection does not use environment proxies or follow redirects.
    # Timeout is per blocking socket operation, not a guaranteed wall-clock deadline.
    conn=http.client.HTTPConnection(host,port,timeout=min(task["minutes"]*60,90))
    try:
        attempts=1
        conn.request("POST","/v1/chat/completions",body=encode(payload(task,route)),
            headers={"Authorization":"Bearer "+key,"Content-Type":"application/json","Accept":"application/json","Connection":"close"})
        response=conn.getresponse()
        status=response.status
        if status!=200:
            decision="REJECT" if status==429 else "HOLD"
            message="HTTP "+str(status)+". No retry or fallback from this worker. Gateway-side behavior and billing are unknown."
        else:
            raw=response.read(MAX_RESPONSE+1)
            if len(raw)>MAX_RESPONSE:
                raise ValueError("Response exceeds limit")
            draft,usage=parse_response(raw)
            # Prevent accidental persistence if a gateway erroneously echoes the credential.
            if key in draft:
                raise ValueError("Unexpected credential in response")
            private_write(folder,"draft.txt",draft.encode("utf-8"))
            artifacts.append("draft.txt")
            decision="DRAFT_RECEIVED"
            message="Text draft received; human review and task-specific acceptance still required. Route and billing not independently verified."
            if usage["finish_reason"]!="stop":
                decision="HOLD"
                message="Text received but completion status is not a verified stop. Review the local draft; no retry."
    except (OSError,http.client.HTTPException,ValueError,TypeError,UnicodeError):
        message="Request or response unavailable/invalid; upstream execution may have occurred. No retry; billing unknown."
    finally:
        conn.close()
    # Keep the draft unexecuted; check integrity, not correctness.
    checks=[{"name":"Approved export validated","status":"pass"},
            {"name":"Single gateway attempt cap","status":"pass"},
            {"name":"Text draft received","status":"pass" if "draft.txt" in artifacts else "unknown"},
            {"name":"Task-specific acceptance","status":"unknown"}]
    manifest="".join(f"{digest((folder/name).read_bytes())}  {name}\n" for name in artifacts)
    private_write(folder,"SHA256SUMS.txt",manifest.encode())
    readback="".join(f"{digest((folder/name).read_bytes())}  {name}\n" for name in artifacts)
    integrity=(folder/"SHA256SUMS.txt").read_text(encoding="utf-8")==readback
    checks.append({"name":"Artifact integrity","status":"pass" if integrity else "fail"})
    if not integrity:
        decision="REJECT"
    report={"status":"evaluated","run_id":folder.name,"evidence_kind":"operator_authorized_gateway_attempt",
        "executor":"single_gateway_text_worker","candidate":task["agent"],"requested_route":route,
        "decision":decision,"gateway_attempts":attempts,"provider_requests":None,
        "http_status":status,"usage":usage,"actual_billing_usd":None,"max_tokens_requested":MAX_OUTPUT_TOKENS,
        "elapsed_ms":round((time.monotonic()-start)*1000),"started_at":started,"finished_at":now(),
        "artifacts":[*artifacts,"SHA256SUMS.txt"],"checks":checks,"task_acceptance":"unknown","message":message}
    private_write(folder,"report.json",encode(report))
    return report,folder
