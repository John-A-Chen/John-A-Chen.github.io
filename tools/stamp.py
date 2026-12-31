"""Mark every style and script link with today's version before publishing.

GitHub Pages lets browsers keep files for ten minutes, so a visitor could get a new
page with old styling. A new version in the address makes them fetch the matching file.

Run from the repository root, just before committing:
    python tools/stamp.py
"""
import re
import time
from pathlib import Path

VERSION = time.strftime("%Y%m%d%H%M")
LINK = re.compile(r'((?:href|src)="(?!https?:)[^"?]+\.(?:css|js))(?:\?v=[a-zA-Z0-9_-]+)?"')
IMPORT = re.compile(r'(from "\.[^"?]+\.js)(?:\?v=[a-zA-Z0-9_-]+)?"')
VIDEO = re.compile(r'(src="(?!https?:)[^"?]+\.mp4)(?:\?v=[a-zA-Z0-9_-]+)?"')

pages = [p for p in Path(".").rglob("*.html") if ".git" not in p.parts]
scripts = [*Path("assets/js").glob("*.js"), *Path("data").glob("*.js"), *Path("projects").glob("*/*.js")]
for path in pages + scripts:
    text = path.read_bytes().decode("utf-8")
    stamped = text
    for pattern in ((LINK, VIDEO) if path.suffix == ".html" else (IMPORT,)):
        stamped = pattern.sub(rf'\1?v={VERSION}"', stamped)
    if stamped != text:
        path.write_bytes(stamped.encode("utf-8"))
print(f"Stamped {len(pages)} pages and {len(scripts)} scripts with {VERSION}")
