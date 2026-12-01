#!/usr/bin/env python3
"""Start Agent Office foundation with historical QA, no model dispatch."""
import sys
from office_live import main
if __name__=="__main__":
    if len(sys.argv)!=1:
        raise SystemExit("Usage: python3 scripts/start_office.py (advanced options: office_live.py)")
    sys.argv.append("--quality")
    main()
