/* ভোট প্রচার — works without internet, and opens at once on a weak connection.
   Voter lists are never sent anywhere: they stay in the phone's own storage (IndexedDB), not in this cache.
   Pages: the phone's copy is shown at once; the newest one is fetched behind it for the next visit.
   Scripts and styles carry a version (?v=), so a kept copy is always the right one. V and PRE are written by build-sw.py. */
const V = "vp-e3e8affdaa";
const PRE = ["./", "hisab.html", "index.html", "khujun.html", "koushol.html", "monoyon.html", "niyom.html", "p.html", "poster.html", "privacy.html", "protik.html", "slip.html", "tools.html", "votedin.html", "assets/fonts.css?v=14", "assets/site.css?v=19", "assets/site.js?v=24", "assets/voterlist.js?v=8", "assets/voterrel.js?v=9", "assets/bdmap.js?v=5", "assets/dho.js?v=1", "assets/vpqr.js?v=3", "assets/bdpath.js?v=5", "assets/symbols.js?v=9", "assets/posterkit.js?v=13", "assets/qrcode.js", "assets/pay.js?v=4", "assets/demolist.js?v=1", "assets/fonts/kalpurush.woff2", "assets/fonts/hind-siliguri-bengali-400-normal.woff2", "assets/fonts/hind-siliguri-bengali-600-normal.woff2", "assets/fonts/vp-digits-400.woff2", "assets/fonts/vp-digits-500.woff2", "assets/fonts/vp-digits-600.woff2", "assets/fonts/vp-digits-700.woff2", "assets/icons/icon-192.png", "manifest.webmanifest"];
// libraries the tools load from public CDNs (PDF reader, Excel, picture-to-text, slip image): kept after first use
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;
const LIB = "vp-lib";
const keep = (r, n) => { if (n.ok && n.status === 200 && !n.redirected) { const c = n.clone(); caches.open(V).then(x => x.put(r, c)).catch(() => {}); } return n; };
self.addEventListener("install", e => {
  // no-cache = ask the server only whether the file changed; three at a time, so the page being read is not slowed down
  e.waitUntil(caches.open(V).then(async c => {
    const q = PRE.slice(), work = async () => { while (q.length) { const u = q.shift(); try { const n = await fetch(new Request(u, { cache: "no-cache" })); if (n.ok) await c.put(u, n); } catch (x) {} } };
    await Promise.all([work(), work(), work()]);
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const ks = await caches.keys(), now = await caches.open(V);
    // if the connection broke during the update, keep the old copies of what is missing
    for (const k of ks) if (k !== V && k !== LIB) {
      const o = await caches.open(k);
      for (const r of await o.keys()) { if (CDN.test(r.url)) { const l = await caches.open(LIB); await l.put(r, await o.match(r)); } else if (PRE.some(u => new URL(u, location).href === r.url) && !(await now.match(r))) await now.put(r, await o.match(r)); }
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
      const page = u.origin + u.pathname;
      e.respondWith(caches.open(V).then(c => c.match(page)).then(m => {
        const net = fetch(r).then(n => keep(page, n));
        if (m) { e.waitUntil(net.catch(() => {})); return m; }
        return net.catch(() => caches.match("index.html").then(x => x || new Response("ইন্টারনেট নেই", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })));
      }));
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
