"""Guard compressed page and chunk size plus on-disk ML and WASM size."""
import gzip
from pathlib import Path
import sys
import re

KIB = 1024
MIB = 1024 * KIB
# Individual files, then aggregate bytes across the static build.
LIMITS = {
    ".html": (64 * KIB, 16 * MIB),
    ".css": (36 * KIB, 192 * KIB),
    ".js": (96 * KIB, 2 * MIB),
    ".wasm": (30 * MIB, 60 * MIB),
    ".onnx": (16 * MIB, 50 * MIB),
}


def audit(root, verbose=False):
    if not (root / "index.html").is_file():
        return ["Run pnpm build first."]
    failures = []
    sizes = {ext: [] for ext in LIMITS}
    for path in root.rglob("*"):
        ext = path.suffix
        if ext not in LIMITS or not path.is_file():
            continue
        size = (len(gzip.compress(path.read_bytes(), compresslevel=6))
                if ext in {".js", ".css", ".html"} else path.stat().st_size)
        sizes[ext].append(size)
        if size > LIMITS[ext][0]:
            failures.append(f"{path.relative_to(root)}: {size} > {LIMITS[ext][0]} bytes")
    for ext, values in sizes.items():
        total = sum(values)
        if total > LIMITS[ext][1]:
            failures.append(f"{ext} total: {total} > {LIMITS[ext][1]} bytes")
        if verbose:
            print(f"{ext} largest {max(values, default=0) / KIB:.1f} KiB, total {total / KIB:.1f} KiB")
    return failures


def home_budget(root):
    html = (root / "index.html").read_text()
    failures = []
    for file, limit in [("grain.webp", 6), ("summit-sm.webp", 137)]:
        path = root / "peak" / file
        if not path.is_file() or path.stat().st_size > limit * KIB:
            failures.append(f"{file} missing or over {limit} KiB")
    if html.count('rel="stylesheet"') > 1:
        failures.append("Unexpected blocking homepage stylesheets")
    if 'rel="modulepreload"' not in html or "inter-latin-wght-normal" not in html:
        failures.append("Missing homepage module or font preloads")
    for field in re.findall(r"<(?:input|textarea|select)\b[^>]*>", html):
        if not re.search(r'\s(?:id|name)="[^"]+"', field):
            failures.append(f"Unnamed homepage control: {field}")
    return failures


if __name__ == "__main__":
    problems = audit(Path("dist"), verbose=True)
    if not problems:
        problems.extend(home_budget(Path("dist")))
    for message in problems:
        print(message, file=sys.stderr)
    sys.exit(bool(problems))
