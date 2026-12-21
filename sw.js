/* ভোট প্রচার — works without internet. Pages and tools are kept on the phone after the first visit.
   Voter lists are never sent anywhere: they stay in the phone's own storage (IndexedDB), not in this cache. */
const V = "vp-2026-12-22b";
const PRE = ["./", "index.html", "hisab.html", "votedin.html", "slip.html", "tools.html", "niyom.html", "protik.html", "poster.html", "khujun.html", "koushol.html", "monoyon.html", "assets/bd.svg", "assets/bdmap.js", "assets/bdpath.js", "assets/bgremove.js", "assets/dho.js", "assets/fonts.css", "assets/posterkit.js", "assets/qrcode.js", "assets/site.css", "assets/site.js", "assets/symbols.js", "assets/voterlist.js", "assets/demolist.js", "assets/pay.js", "assets/voterrel.js", "assets/vpqr.js", "assets/fonts/anek-bangla-bengali-500-normal.woff2", "assets/fonts/anek-bangla-bengali-600-normal.woff2", "assets/fonts/anek-bangla-bengali-700-normal.woff2", "assets/fonts/anek-bangla-bengali-800-normal.woff2", "assets/fonts/atma-bengali-700-normal.woff2", "assets/fonts/baloo-da-2-bengali-600-normal.woff2", "assets/fonts/baloo-da-2-bengali-800-normal.woff2", "assets/fonts/galada-bengali-400-normal.woff2", "assets/fonts/hind-siliguri-bengali-400-normal.woff2", "assets/fonts/hind-siliguri-bengali-500-normal.woff2", "assets/fonts/hind-siliguri-bengali-600-normal.woff2", "assets/fonts/hind-siliguri-bengali-700-normal.woff2", "assets/fonts/noto-sans-bengali-bengali-400-normal.woff2", "assets/fonts/noto-sans-bengali-bengali-500-normal.woff2", "assets/fonts/noto-sans-bengali-bengali-600-normal.woff2", "assets/fonts/noto-sans-bengali-bengali-700-normal.woff2", "assets/fonts/noto-sans-bengali-bengali-800-normal.woff2", "assets/fonts/noto-sans-bengali-bengali-900-normal.woff2", "assets/fonts/noto-sans-bengali-latin-400-normal.woff2", "assets/fonts/noto-sans-bengali-latin-500-normal.woff2", "assets/fonts/noto-sans-bengali-latin-600-normal.woff2", "assets/fonts/noto-sans-bengali-latin-700-normal.woff2", "assets/fonts/noto-sans-bengali-latin-800-normal.woff2", "assets/fonts/noto-sans-bengali-latin-900-normal.woff2", "assets/fonts/noto-serif-bengali-bengali-700-normal.woff2", "assets/fonts/noto-serif-bengali-bengali-900-normal.woff2", "assets/fonts/noto-serif-bengali-latin-700-normal.woff2", "assets/fonts/noto-serif-bengali-latin-900-normal.woff2", "assets/fonts/tiro-bangla-bengali-400-normal.woff2", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/apple-180.png", "manifest.webmanifest", "privacy.html", "assets/icons/maskable-512.png"];
// libraries the tools load from public CDNs (PDF reader, Excel, picture-to-text, slip image): kept after first use
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(PRE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (r.mode === "navigate" || r.destination === "document") {
      // pages: newest from the internet when there is a connection (3 s), otherwise the copy on the phone
      e.respondWith(new Promise(res => {
        let done = false;
        const fromCache = () => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("index.html"));
        const t = setTimeout(() => { fromCache().then(m => { if (m && !done) { done = true; res(m); } }); }, 3000);
        fetch(r).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(r, c)); if (!done) { done = true; clearTimeout(t); res(n); } })
          .catch(() => fromCache().then(m => { if (!done) { done = true; clearTimeout(t); res(m || new Response("ইন্টারনেট নেই", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })); } }));
      }));
      return;
    }
    // files: the phone's copy at once, refreshed in the background
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => {
      const net = fetch(r).then(n => { if (n.ok) { const c = n.clone(); caches.open(V).then(x => x.put(r, c)); } return n; }).catch(() => m);
      return m || net;
    }));
    return;
  }
  if (CDN.test(r.url)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(n => { if (n.ok || n.type === "opaque") { const c = n.clone(); caches.open(V).then(x => x.put(r, c)); } return n; })));
  }
});
