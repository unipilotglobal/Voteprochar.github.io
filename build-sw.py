#!/usr/bin/env python3
"""Run before every publish: writes the file list and a new version into sw.js.
Only what the pages need is kept on the phone at first; everything else is kept when it is first used."""
import re, glob, hashlib, os
pages = sorted(p for p in glob.glob("*.html") if not p.startswith("_") and p not in ("kode.html", "dol-kode.html", "404.html"))
files = ["./"] + pages
for p in pages:
    for u in re.findall(r'(?:src|href)="(assets/[^"]+\.(?:js|css)(?:\?v=\w+)?)"', open(p, encoding="utf-8").read()):
        if u not in files: files.append(u)
hs = re.search(r'assets/demolist\.js\?v=\w+', open("hisab.html", encoding="utf-8").read())
if hs: files.append(hs.group(0))
files += ["assets/fonts/kalpurush.woff2", "assets/fonts/hind-siliguri-bengali-400-normal.woff2", "assets/fonts/hind-siliguri-bengali-600-normal.woff2"]
files += ["assets/fonts/vp-digits-%d.woff2" % w for w in (400, 500, 600, 700)] + ["assets/icons/icon-192.png", "manifest.webmanifest"]
h = hashlib.sha1(); kb = 0
for f in files:
    b = open("index.html" if f == "./" else f.split("?")[0], "rb").read(); h.update(b); kb += len(b)
s = open("sw.js", encoding="utf-8").read()
s = re.sub(r'const V = "[^"]*";', 'const V = "vp-%s";' % h.hexdigest()[:10], s, 1)
s = re.sub(r'const PRE = \[.*?\];', lambda m: "const PRE = [" + ", ".join('"%s"' % f for f in files) + "];", s, 1, re.S)
open("sw.js", "w", encoding="utf-8").write(s); print(len(files), "files", kb // 1024, "KB before compression")
