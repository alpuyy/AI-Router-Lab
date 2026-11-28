"""Summarize reported token experiments without API calls."""
import csv
from pathlib import Path

path = Path(__file__).resolve().parents[1] / "datasets" / "token_benchmarks.csv"
with path.open(newline="", encoding="utf-8") as handle:
    rows = list(csv.DictReader(handle))
baseline = int(rows[0]["total_tokens"])
for row in rows:
    total = int(row["input_tokens"]) + int(row["output_tokens"])
    assert total == int(row["total_tokens"]), row["experiment"]
    savings = (1 - total / baseline) * 100
    print(f'{row["experiment"]}: {total:,} tokens; savings vs A: {savings:.2f}%')
