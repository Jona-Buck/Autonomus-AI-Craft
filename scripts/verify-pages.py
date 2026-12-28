#!/usr/bin/env python3
"""Check that the five project entry points and local assets exist."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
ENTRYPOINTS = [
    "index.html",
    "miniature-world/index.html",
    "tidal-garden/index.html",
    "room-lab/index.html",
    "strata/index.html",
    "spatial-audio/index.html",
]
ASSET_ATTRS = {"href", "src", "poster", "data-src"}
SKIP_SCHEMES = {"http", "https", "mailto", "tel", "data", "blob", "javascript"}

class Refs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = []
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ASSET_ATTRS and value:
                self.values.append(value.strip())

def local_path(source: Path, ref: str):
    parts = urlsplit(ref)
    if parts.scheme.lower() in SKIP_SCHEMES or ref.startswith("//") or not parts.path:
        return None
    raw = unquote(parts.path)
    target = (source.parent / raw).resolve()
    try:
        target.relative_to(ROOT)
    except ValueError:
        raise ValueError(f"{source.relative_to(ROOT)} references path outside site: {ref}")
    if raw.endswith("/") or target.is_dir():
        target = target / "index.html"
    return target

visited = set()
errors = []
checked = 0

def check_file(path: Path):
    global checked
    path = path.resolve()
    try:
        path.relative_to(ROOT)
    except ValueError:
        errors.append(f"Path escaped site root: {path}")
        return
    if not path.is_file():
        errors.append(f"Missing file: {path.relative_to(ROOT)}")
        return
    if path in visited:
        return
    visited.add(path)
    checked += 1
    suffix = path.suffix.lower()
    try:
        content = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return
    refs = []
    if suffix == ".html":
        parser = Refs()
        parser.feed(content)
        refs.extend(parser.values)
    elif suffix == ".css":
        refs.extend(re.findall(r"url\(\s*['\"]?((?:\.{1,2}/|/)[^'\"\)]+)", content, re.I))
        refs.extend(re.findall(r"(?m)^\s*@import\s+(?:url\()?['\"]((?:\.{1,2}/|/)[^'\"]+)['\"]", content, re.I))
    elif suffix in {".js", ".mjs"}:
        # Only parse real import declarations at line starts; do not treat
        # object properties or prose containing the word "import"/"from" as modules.
        refs.extend(re.findall(r"(?m)^\s*import\s+['\"]((?:\.{1,2}/)[^'\"]+)['\"]", content))
        refs.extend(re.findall(r"(?m)^\s*import\s+[^\n]*?\sfrom\s+['\"]((?:\.{1,2}/)[^'\"]+)['\"]", content))
        refs.extend(re.findall(r"(?<![\w$])import\s*\(\s*['\"]((?:\.{1,2}/)[^'\"]+)['\"]\s*\)", content))
    for ref in refs:
        try:
            target = local_path(path, ref)
            if target is not None:
                check_file(target)
        except ValueError as exc:
            errors.append(str(exc))

for entry in ENTRYPOINTS:
    check_file(ROOT / entry)

if errors:
    print("Pages asset verification failed:")
    for error in sorted(set(errors)):
        print(f" - {error}")
    sys.exit(1)

print(f"Pages asset verification passed: {len(ENTRYPOINTS)} entry points, {checked} local files inspected.")
