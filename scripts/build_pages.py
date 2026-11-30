"""Build a minimal GitHub Pages artifact from an explicit allowlist."""
from pathlib import Path
import shutil
import hashlib
import tempfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "_site"
FILES = (
    "index.html", "site/style.css", "site/dashboard.js",
    "office/index.html", "office/office.css", "office/checkpoints.js", "office/replay.js",
    "assets/logo.svg", "assets/banner.svg",
    "datasets/token_benchmarks.csv", "datasets/calculator_benchmarks.csv",
    "datasets/model_health.csv", "datasets/agent_readiness.csv", "datasets/multifile_benchmarks.csv", "datasets/remediation_benchmarks.csv",
    "screenshots/evidence/calculator-gemini-flash-lite.png",
    "screenshots/evidence/calculator-nvidia-nemotron.png",
    "screenshots/evidence/calculator-openrouter-nemotron.png",
    "screenshots/evidence/calculator-opencode-nemotron.png",
    "screenshots/evidence/calculator-opencode-big-pickle.png",
    "screenshots/evidence/primary-routing.png",
    "screenshots/evidence/automatic-fallback.png",
    "screenshots/evidence/model-health.png",
    "screenshots/evidence/bp03-taskflow-dark.png",
    "screenshots/evidence/or01-taskflow-dark.png",
    "screenshots/evidence/or01-usage-today.png",
    "screenshots/evidence/or02-taskflow-filter-empty.png",
    "screenshots/evidence/or02-taskflow-light.png",
    "screenshots/evidence/or02-usage-before.png",
    "screenshots/evidence/or02-usage-after.png",
    "screenshots/evidence/nv01-build-duration.png",
    "screenshots/evidence/nv01-taskflow-dark.png",
    "screenshots/evidence/nv01-taskflow-light.png",
    "screenshots/evidence/nv01-usage-today.png",
    "screenshots/evidence/nv02-remediation-duration.png",
    "screenshots/evidence/nv02-taskflow-dark.png",
    "screenshots/evidence/nv02-usage-today.png",
    "screenshots/evidence/nv03-remediation-duration.png",
    "screenshots/evidence/nv03-usage-before.png",
    "screenshots/evidence/nv03-usage-after.png",
)

def verify_manifest(relative):
    for line in (ROOT / relative).read_text(encoding="utf-8").splitlines():
        digest, name = line.split(maxsplit=1)
        path = ROOT / name
        if not path.resolve().is_relative_to(ROOT) or not path.is_file():
            raise ValueError(f"Invalid manifest path: {name}")
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch: {name}")

def main():
    verify_manifest("benchmarks/SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/SHA256SUMS.txt")
    verify_manifest("benchmarks/multi-file/SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/BP03-SHA256SUMS.txt")
    verify_manifest("benchmarks/multi-file/OR01-SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/OR01-SHA256SUMS.txt")
    verify_manifest("benchmarks/multi-file/OR02-SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/OR02-SHA256SUMS.txt")
    verify_manifest("benchmarks/multi-file/NV01-SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/NV01-SHA256SUMS.txt")
    verify_manifest("benchmarks/remediation/NV02-SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/NV02-SHA256SUMS.txt")
    verify_manifest("benchmarks/remediation/NV03-SHA256SUMS.txt")
    verify_manifest("screenshots/evidence/NV03-SHA256SUMS.txt")
    with tempfile.TemporaryDirectory(prefix="pages-", dir=ROOT) as temp:
        stage = Path(temp)
        for name in FILES:
            source = ROOT / name
            if not source.is_file() or source.resolve() != source:
                raise ValueError(f"Missing or linked source: {name}")
            destination = stage / name
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, destination)
        (stage / ".nojekyll").touch()
        if OUTPUT.is_symlink() or (OUTPUT.exists() and not OUTPUT.is_dir()):
            raise ValueError("Unsafe output directory")
        if OUTPUT.exists():
            shutil.rmtree(OUTPUT)
        shutil.copytree(stage, OUTPUT)
    actual = {p.relative_to(OUTPUT).as_posix() for p in OUTPUT.rglob("*") if p.is_file()}
    assert actual == set(FILES) | {".nojekyll"}
    print(f"PASS: {len(FILES)} allowlisted assets + .nojekyll; fourteen manifests verified")
    print("Excluded: benchmark executables, configs, logs, credentials and repository metadata.")

if __name__ == "__main__":
    main()
