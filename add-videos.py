#!/usr/bin/env python3
"""Add new sample videos to the home page (newest section, group 7).
   python3 add-videos.py list.tsv      each line:  file path <TAB> title <TAB> post · district <TAB> thumbnail second (optional)
Makes the small mp4, jpg and webp in v/, adds the lines at the END of the V list (old sample numbers never change) and the lengths.
No candidate names in the title or in the file name. Then run build-sw.py, check, commit and push."""
import sys, re, os, json, subprocess as sp, glob
def run(*a): sp.run(a, check=True, stdin=sp.DEVNULL)
rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
s = open("index.html", encoding="utf-8").read()
last = max([int(re.search(r"q(\d+)\.mp4", f).group(1)) for f in glob.glob("v/q*.mp4")] or [0]); add = []; dur = {}
for r in rows:
    src, title, tag = r[0], r[1], r[2]
    if not os.path.exists(src): sys.exit("missing: " + src)
    if any(c in title + tag for c in '"\\<'): sys.exit("bad character: " + title)
for r in rows:
    src, title, tag = r[0], r[1], r[2]; last += 1; k = "q%02d" % last
    d = float(sp.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]))
    t = float(r[3]) if len(r) > 3 and r[3] else max(1, d - 3)      # the end card (portrait + name) unless told otherwise
    run("ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src, "-vf", "scale=540:960:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-maxrate", "480k", "-bufsize", "960k", "-c:a", "aac", "-b:a", "80k", "-ac", "2", "-movflags", "+faststart", "v/%s.mp4" % k)
    run("ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", str(t), "-i", src, "-frames:v", "1", "-vf", "scale=540:960", "-q:v", "4", "v/%s.jpg" % k)
    run("ffmpeg", "-nostdin", "-v", "error", "-y", "-i", "v/%s.jpg" % k, "-vf", "scale=400:-2", "-c:v", "libwebp", "-quality", "72", "v/%s.webp" % k)
    add.append(' ["%s","%s","%s",7]' % (k, title, tag)); dur[k] = round(d); print(k, round(d), "s", os.path.getsize("v/%s.mp4" % k) // 1024, "KB", title, flush=True)
a = s.index("const V = ["); b = s.index("\n];", a)
s = s[:b].rstrip() + ",\n" + ",\n".join(add) + s[b:]
m = re.search(r"/\*DUR\*/(\{.*?\})", s); D = json.loads(m.group(1)); D.update(dur)
s = s[:m.start(1)] + json.dumps(D, separators=(",", ":")) + s[m.end(1):]
open("index.html", "w", encoding="utf-8").write(s); print("added", len(add))
