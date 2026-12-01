#!/usr/bin/env python3
"""Local observer launcher. Accept only source options; no provider dispatch."""
import argparse
import sys
from office_live import main
if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    sources=parser.add_mutually_exclusive_group()
    sources.add_argument("--connect",action="store_true",help="Find and choose an installed console log, or paste a snapshot")
    sources.add_argument("--log",help="Follow an explicitly selected existing regular log file")
    sources.add_argument("--stream",action="store_true",help="Observe stdin text supplied by an operator")
    sources.add_argument("--paste",action="store_true",help="Import copied console snapshot")
    sources.add_argument("--sample",action="store_true",help="Labeled synthetic preview")
    parser.add_argument("--from-start",action="store_true")
    parser.add_argument("--root",action="append")
    parser.add_argument("--port",type=int,default=8765)
    a=parser.parse_args()
    if a.root and not a.connect:parser.error("--root requires --connect")
    if a.from_start and not (a.log or a.connect):parser.error("--from-start requires --log or --connect")
    argv=[sys.argv[0],"--quality","--port",str(a.port)]
    if a.connect:argv.append("--discover")
    if a.log:argv.extend(["--log",a.log])
    for flag in ("stream","paste","sample","from_start"):
        if getattr(a,flag):argv.append("--"+flag.replace("_","-"))
    for path in a.root or []:argv.extend(["--root",path])
    sys.argv=argv
    main()
