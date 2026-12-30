/* ভোট প্রচার — works without internet, and opens at once on a weak connection.
   Voter lists are never sent anywhere: they stay in the phone's own storage (IndexedDB), not in this cache.
   Pages: the newest one is shown when the internet answers within 3 seconds; otherwise the phone's own copy.
   Scripts and styles carry a version (?v=), so a kept copy is always the right one. V and PRE are written by build-sw.py. */
<<<<<<< HEAD
const V = "vp-ea66731c88";
=======
const V = "vp-2707fdc085";
>>>>>>> 255d021 (Small voter slip: number highlight without touching the next line)
const PRE = ["./", "app.html", "hisab.html", "index.html", "khujun.html", "koushol.html", "monoyon.html", "niyom.html", "p.html", "poster.html", "privacy.html", "protik.html", "slip.html", "tools.html", "votedin.html", "assets/fonts.css?v=14", "assets/site.css?v=20", "assets/site.js?v=27", "assets/voterlist.js?v=12", "assets/voterrel.js?v=9", "assets/findname.js?v=1", "assets/pay.js?v=8", "assets/bdmap.js?v=5", "assets/dho.js?v=1", "assets/vpqr.js?v=3", "assets/bdpath.js?v=5", "assets/symbols.js?v=12", "assets/cutout.js?v=1", "assets/posterkit.js?v=13", "assets/slipx.css?v=4", "assets/qrcode.js", "assets/slipx.js?v=3", "assets/houselist.js?v=1", "assets/pdfout.js?v=7", "assets/demolist.js?v=2", "assets/fonts/kalpurush.woff2", "assets/fonts/hind-siliguri-bengali-400-normal.woff2", "assets/fonts/hind-siliguri-bengali-600-normal.woff2", "assets/fonts/vp-digits-400.woff2", "assets/fonts/vp-digits-500.woff2", "assets/fonts/vp-digits-600.woff2", "assets/fonts/vp-digits-700.woff2", "assets/icons/icon-192.png", "manifest.webmanifest"];
// libraries the tools load from public CDNs (PDF reader, Excel, picture-to-text, slip image): kept after first use
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;
const LIB = "vp-lib";
const keep = (r, n) => { if (n.ok && n.status === 200) { const c = n.clone(); plain(c).then(p => caches.open(V).then(x => x.put(r, p))).catch(() => {}); } return n; };
// The host forwards hisab.html to /hisab. A browser refuses to open a page from a forwarded ("redirected") copy
// and shows ERR_FAILED, so every copy is rebuilt as a plain one, both when it is kept and when it is shown.
async function plain(n) { return n.redirected ? new Response(await n.blob(), { status: n.status, statusText: n.statusText, headers: n.headers }) : n; }
// one page has two addresses: /hisab and /hisab.html
const names = u => { const a = u.origin + u.pathname; return u.pathname.endsWith("/") ? [a, a + "index.html"] : a.endsWith(".html") ? [a, a.slice(0, -5)] : [a + ".html", a]; };
const saved = async u => { const c = await caches.open(V); for (const k of names(u)) { const m = await c.match(k); if (m) return plain(m); } };
self.addEventListener("install", e => {
  // no-cache = ask the server only whether the file changed; three at a time, so the page being read is not slowed down
  e.waitUntil(caches.open(V).then(async c => {
    const q = PRE.slice(), work = async () => { while (q.length) { const u = q.shift(); try { const n = await fetch(new Request(u, { cache: "no-cache" })); if (n.ok) await c.put(u, await plain(n)); } catch (x) {} } };
    await Promise.all([work(), work(), work()]);
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const ks = await caches.keys(), now = await caches.open(V);
    // if the connection broke during the update, keep the old copies of what is missing
    for (const k of ks) if (k !== V && k !== LIB) {
      const o = await caches.open(k);
      for (const r of await o.keys()) { if (CDN.test(r.url)) { const l = await caches.open(LIB); await l.put(r, await o.match(r)); } else if (PRE.some(u => new URL(u, location).href === r.url) && !(await now.match(r))) await now.put(r, await plain(await o.match(r))); }
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (/\.mp4$/.test(u.pathname) || r.headers.has("range")) return;   // videos play straight from the internet
    if (r.mode === "navigate") {
      // the newest page first; the kept copy only when the internet is off or takes more than 3 seconds
      const net = fetch(names(u)[0], { cache: "no-cache" }).then(async n => { if (!n.ok) throw n; n = await plain(n); keep(names(u)[0], n); return n; });
      e.waitUntil(net.catch(() => {}));
      e.respondWith((async () => {
        const m = await saved(u).catch(() => undefined);
        if (!m) return net.catch(() => fetch(r)).catch(() => saved(new URL("index.html", location)).then(x => x || new Response("ইন্টারনেট নেই", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })));
        return Promise.race([net.catch(() => m), new Promise(ok => setTimeout(() => ok(m), 3000))]);
      })());
      return;
    }
    const fresh = /\.json$/.test(u.pathname);   // union dates can change: show the copy, fetch the new one
    e.respondWith(caches.match(r).then(m => {
      if (m && !fresh) return m;
      const net = fetch(r).then(n => keep(r, n));
      if (m) { e.waitUntil(net.catch(() => {})); return m; }
      return net.catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || Response.error()));
    }));
    return;
  }
  if (CDN.test(r.url)) e.respondWith(caches.match(r).then(m => m || fetch(r).then(n => { if (n.ok || n.type === "opaque") { const c = n.clone(); caches.open(LIB).then(x => x.put(r, c)); } return n; })));
});
