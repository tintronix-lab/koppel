#!/usr/bin/env python3
"""Checks koppel.nu's HTML pages: every internal link, image and anchor resolves, every JSON-LD block parses, the
two privacy pages have as many sections and table rows as each other, and no page but the terms has a placeholder."""
import json, os, re, sys
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote

PRIVACY = ("integritet.html", "privacy.html")  # the same text in Swedish and English
MAY_HAVE_PLACEHOLDERS = {"villkor.html"}

REPO = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs, self.ids, self.ld, self._in_ld, self._buf = [], set(), [], False, []
        self.h = []
        self.rows = 0
        self.placeholders = []  # line numbers of class="ph"

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        for k in ("href", "src"):
            if k in a and tag != "link" or (tag == "link" and k == "href" and a.get("rel") in ("icon", "stylesheet", "preload")):
                if a.get(k):
                    self.refs.append(a[k])
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in_ld, self._buf = True, []
        if tag == "tr":
            self.rows += 1
        if "ph" in (a.get("class") or "").split():
            self.placeholders.append(self.getpos()[0])
        if re.fullmatch(r"h[1-6]", tag):
            self.h.append(int(tag[1]))

    def handle_endtag(self, tag):
        if tag == "script" and self._in_ld:
            self.ld.append("".join(self._buf))
            self._in_ld = False

    def handle_data(self, d):
        if self._in_ld:
            self._buf.append(d)


pages = {}
for root, dirs, files in os.walk(REPO):
    dirs[:] = [d for d in dirs if d not in (".git", "docs")]
    for f in files:
        if f.endswith(".html") and not f.startswith("google"):  # Google's own verification file is not a page
            path = os.path.join(root, f)
            p = P()
            p.feed(open(path, encoding="utf-8").read())
            pages[os.path.realpath(path)] = p

errors = 0
for path, p in sorted(pages.items()):
    rel = os.path.relpath(path, REPO)
    for i, block in enumerate(p.ld):
        try:
            data = json.loads(block)
            types = [n.get("@type") for n in data.get("@graph", [data])]
            print(f"  {rel}: JSON-LD {i + 1} ok {types}")
        except json.JSONDecodeError as e:
            print(f"ERROR {rel}: JSON-LD {i + 1} does not parse: {e}"); errors += 1
    if p.h.count(1) != 1:
        print(f"ERROR {rel}: {p.h.count(1)} h1"); errors += 1
    if rel not in MAY_HAVE_PLACEHOLDERS:
        for line in p.placeholders:
            print(f"ERROR {rel}: placeholder (class=\"ph\") on line {line}"); errors += 1
    prev = 0
    for lvl in p.h:
        if lvl > prev + 1:
            print(f"WARN {rel}: heading jumps h{prev} -> h{lvl}")
        prev = lvl
    for ref in p.refs:
        u = urlparse(ref)
        if u.scheme in ("http", "https", "mailto", "tel", "data") or ref.startswith("//"):
            continue
        target_path = unquote(u.path)
        if target_path == "":
            target = path
        elif target_path.startswith("/"):
            target = os.path.join(REPO, target_path.lstrip("/"))
        else:
            target = os.path.normpath(os.path.join(os.path.dirname(path), target_path))
        if os.path.isdir(target):
            target = os.path.join(target, "index.html")
        target = os.path.realpath(target)
        if not os.path.exists(target):
            print(f"ERROR {rel}: broken link {ref}"); errors += 1
            continue
        if u.fragment and target.endswith(".html"):
            tp = pages.get(target)
            if tp and u.fragment not in tp.ids:
                print(f"ERROR {rel}: missing anchor {ref}"); errors += 1

sv, en = (pages.get(os.path.realpath(os.path.join(REPO, name))) for name in PRIVACY)
if not sv or not en:
    print(f"ERROR {' and '.join(PRIVACY)}: both must exist"); errors += 1
else:
    for what, a, b in (
        ("sections (h2)", sv.h.count(2), en.h.count(2)),
        ("subsections (h3)", sv.h.count(3), en.h.count(3)),
        ("table rows", sv.rows, en.rows),
    ):
        if a != b:
            print(f"ERROR {PRIVACY[0]} has {a} {what}, {PRIVACY[1]} has {b}"); errors += 1

print(f"{len(pages)} pages checked, {errors} errors")
sys.exit(1 if errors else 0)
