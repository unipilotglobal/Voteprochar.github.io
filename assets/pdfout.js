/* ভোট প্রচার — makes a real PDF file on the phone itself (nothing is sent anywhere).
   The browser draws each A4 page exactly as it would print it (so Bangla joins correctly in every design);
   each page is then kept as a small sharp grey picture inside a PDF. */
(function () {
  "use strict";
  var W = 794, H = 1123, DPI = 220, S = DPI / 96, GROUP = 5;   // A4 at 96 px per inch; five pages are drawn from one picture, so the font is read once for them
  var pause = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  function dataUrl(u) { return fetch(u).then(function (r) { return r.blob(); }).then(function (b) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }); }

  // only the style rules these pages use
  function rules(root) {
    var out = "", fonts = [];
    function walk(list, base) {
      [].forEach.call(list, function (r) {
        if (r.type === 5) { fonts.push({ r: r, base: base }); return; }
        if (r.type === 4) { if (!/print/.test(r.conditionText || r.media.mediaText) && matchMedia(r.conditionText || r.media.mediaText).matches) walk(r.cssRules, base); return; }
        if (r.type !== 1) return;
        var s = r.selectorText;
        if (/^(:root|\*)/.test(s)) { out += r.cssText; return; }
        if (/^(#sheet|#printarea|html|body)\b/.test(s)) return;
        try { if (root.querySelector(s.replace(/::?(before|after)/g, ""))) out += r.cssText; } catch (e) {}
      });
    }
    [].forEach.call(document.styleSheets, function (s) { try { walk(s.cssRules, s.href || location.href); } catch (e) {} });
    return { css: out, fonts: fonts };
  }
  async function fontCss(all, names) {
    var out = "";
    for (var i = 0; i < all.length; i++) {
      var r = all[i].r, fam = r.style.getPropertyValue("font-family").replace(/['"]/g, ""), src = (r.style.getPropertyValue("src").match(/url\(["']?([^"')]+)/) || [])[1];
      if (!src || !names[fam] || names[fam].indexOf(+(r.style.getPropertyValue("font-weight") || 400)) < 0) continue;
      var ur = r.style.getPropertyValue("unicode-range"), url = await dataUrl(new URL(src, all[i].base).href);
      out += "@font-face{font-family:'" + fam + "';font-weight:" + (r.style.getPropertyValue("font-weight") || 400) + ";src:url(" + url + ") format('woff2')" + (ur ? ";unicode-range:" + ur : "") + "}";
    }
    return out;
  }
  function draw(svg) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () { ok(im); }); }; im.onerror = function () { no(new Error("draw")); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  }
  // 16 greys are enough for black print: two pixels in one byte, then zipped
  async function pack(cv, cx) {
    var w = cv.width, h = cv.height;
    if (!window.CompressionStream) {
      var b = await new Promise(function (r) { cv.toBlob(r, "image/jpeg", .82); });
      return { f: "/DCTDecode", cs: "/DeviceRGB", bpc: 8, b: b };
    }
    var d = new Uint32Array(cx.getImageData(0, 0, w, h).data.buffer), row = (w + 1) >> 1, o = new Uint8Array(row * h), i = 0, lut = new Uint8Array(256);
    for (var g = 0; g < 256; g++) lut[g] = Math.min(15, Math.round(g / 17));
    for (var y = 0; y < h; y++) { var k = y * row; for (var x = 0; x < w; x += 2) {
      var p = d[i], q = x + 1 < w ? d[i + 1] : 0xffffffff; i += x + 1 < w ? 2 : 1;
      if (p === 0xffffffff && q === 0xffffffff) { o[k++] = 255; continue; }
      o[k++] = lut[((p & 255) * 77 + (p >> 8 & 255) * 150 + (p >> 16 & 255) * 29) >> 8] << 4 | lut[((q & 255) * 77 + (q >> 8 & 255) * 150 + (q >> 16 & 255) * 29) >> 8];
    } }
    var z = await new Response(new Blob([o]).stream().pipeThrough(new CompressionStream("deflate"))).blob();
    return { f: "/FlateDecode", cs: "/DeviceGray", bpc: 4, b: z };
  }
  /* pages: elements, one for each A4 page. opt: { land (sideways A4), css, fonts:{family:[weights]}, say(done, total), thumb(canvas) } → Blob */
  async function make(pages, opt) {
    var W = opt.land ? 1123 : 794, H = opt.land ? 794 : 1123, PT = opt.land ? ["841.89", "595.28"] : ["595.28", "841.89"];
    var root = document.createElement("div"); pages.forEach(function (p) { root.append(p.cloneNode(true)); });
    var R = rules(root), fc = await fontCss(R.fonts, opt.fonts), pics = {}, els = root.querySelectorAll("img");
    for (var i = 0; i < els.length; i++) { var u = els[i].src; if (!pics[u]) pics[u] = u.indexOf("data:") === 0 ? u : await dataUrl(u); }
    var bs = getComputedStyle(document.body), css = fc + R.css + ".vpg{width:" + W + "px;height:" + H + "px;overflow:hidden;box-sizing:border-box;padding:19px;background:#fff;color:#000;font-family:" + bs.fontFamily.replace(/"/g, "'") + ";font-size:" + bs.fontSize + ";line-height:" + ((parseFloat(bs.lineHeight) / parseFloat(bs.fontSize)) || 1.5).toFixed(3) + "}" + (opt.css || "");
    var ser = new XMLSerializer(), cv = document.createElement("canvas"); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    var cx = cv.getContext("2d", { willReadFrequently: true }), n = pages.length;
    // the PDF is written piece by piece; the finished pieces leave the working memory
    var enc = new TextEncoder(), parts = [], at = 0, off = [];
    var put = function (x) { var b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); at += b.size != null ? b.size : b.length; };
    var obj = function (k, s) { off[k] = at; put(k + " 0 obj\n" + s + "\nendobj\n"); };
    put("%PDF-1.4\n%\u00e2\u00e3\n");
    var kids = [];
    for (var a = 0; a < n; a += GROUP) {
      var m = Math.min(GROUP, n - a), html = "";
      for (var j = 0; j < m; j++) { var c = root.children[a + j]; [].forEach.call(c.querySelectorAll("img"), function (im) { im.setAttribute("src", pics[im.src]); }); var w = document.createElement("div"); w.className = "vpg"; w.append(c.cloneNode(true)); w.setAttribute("xmlns", "http://www.w3.org/1999/xhtml"); html += ser.serializeToString(w); }
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H * m + '"><style>' + css.replace(/&/g, "&amp;").replace(/</g, "&lt;") + '</style><foreignObject x="0" y="0" width="' + W + '" height="' + H * m + '"><div xmlns="http://www.w3.org/1999/xhtml">' + html + "</div></foreignObject></svg>";
      var im = await draw(svg);
      if (!a) { cx.drawImage(im, 0, 0); await new Promise(function (r) { setTimeout(r, 350); }); }   // Safari shows the font and pictures only from the second drawing on
      for (j = 0; j < m; j++) {
        cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(im, 0, H * j, W, H, 0, 0, cv.width, cv.height);
        if (!(a + j) && opt.thumb) opt.thumb(cv);
        var z = await pack(cv, cx), id = 3 + (a + j) * 3, cm = "q " + PT[0] + " 0 0 " + PT[1] + " 0 0 cm /I Do Q";
        off[id] = at; put(id + " 0 obj\n<</Type/XObject/Subtype/Image/Width " + cv.width + "/Height " + cv.height + "/ColorSpace" + z.cs + "/BitsPerComponent " + z.bpc + "/Filter" + z.f + "/Length " + z.b.size + ">>\nstream\n"); put(z.b); put("\nendstream\nendobj\n");
        obj(id + 1, "<</Length " + cm.length + ">>\nstream\n" + cm + "\nendstream");
        obj(id + 2, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 " + PT.join(" ") + "]/Resources<</XObject<</I " + id + " 0 R>>>>/Contents " + (id + 1) + " 0 R>>"); kids.push(id + 2 + " 0 R");
        if (opt.say) opt.say(a + j + 1, n); await pause();
      }
      im.src = "";
    }
    obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, "<</Type/Pages/Count " + n + "/Kids[" + kids.join(" ") + "]>>");
    var N = 3 + n * 3, xr = at, t = "xref\n0 " + N + "\n0000000000 65535 f \n"; for (i = 1; i < N; i++) t += String(off[i]).padStart(10, "0") + " 00000 n \n";
    put(t + "trailer\n<</Size " + N + "/Root 1 0 R>>\nstartxref\n" + xr + "\n%%EOF");
    cv.width = cv.height = 1;
    return new Blob(parts, { type: "application/pdf" });
  }

  /* ---------- the files made on this phone: shown on the page with "send" and "save" buttons, and still there next time ---------- */
  var ua = navigator.userAgent || "", IOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), PHONE = IOS || /Android|Mobile/i.test(ua);
  var INAPP = /Android/i.test(ua) && /FBAN|FBAV|FB_IAB|Instagram/i.test(ua), KEEP = 14;
  var bn = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); };
  var esc = function (t) { return String(t || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var batch = Date.now(), dbp = null, files = [], box = null, fresh = {};
  function db() {
    return dbp = dbp || new Promise(function (ok, no) { var q = indexedDB.open("voteprochar-files", 1); q.onupgradeneeded = function () { q.result.createObjectStore("f", { keyPath: "id" }); }; q.onsuccess = function () { ok(q.result); }; q.onerror = no; });
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("f", mode), q = fn(t.objectStore("f")); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = no; }); }); }
  var asFile = function (f) { return new File([f.blob], f.name, { type: "application/pdf" }); };
  var canSend = function (l) { try { return !!(navigator.canShare && navigator.canShare({ files: l.map(asFile) })); } catch (e) { return false; } };
  var when = function (t) { var d = new Date(t), n = new Date(), same = d.toDateString() === n.toDateString(); return (same ? "আজ " : bn(d.getDate()) + "/" + bn(d.getMonth() + 1) + " ") + bn(d.getHours() % 12 || 12) + ":" + bn(String(d.getMinutes()).padStart(2, "0")) + (d.getHours() < 12 ? " AM" : " PM"); };
  var CSS = '.vpf{border:2px solid #006a4e;border-radius:10px;background:#fff;padding:14px;margin:14px 0;display:grid;gap:12px;scroll-margin-top:90px}.vpf[hidden]{display:none}.vpf h3{margin:0;font-size:21px;line-height:1.3}' +
    '.vpf p{margin:0;font-size:16px;line-height:1.5}.vpf .one{border:1px solid #cfd8d3;border-radius:8px;padding:10px;display:grid;grid-template-columns:62px minmax(0,1fr);gap:10px 12px;align-items:center}.vpf .one.new{border:2px solid #006a4e;background:#eef7f2}' +
    '.vpf .one img{width:62px;border:1px solid #999;display:block;background:#fff}.vpf .one b{display:block;font-size:18px;line-height:1.35}.vpf .one small{display:block;font-size:14px;line-height:1.45;color:#46534d;overflow-wrap:anywhere}' +
    '.vpf .bt{grid-column:1/-1;display:grid;gap:8px}.vpf button{font:inherit;font-size:18px;font-weight:700;min-height:52px;border-radius:8px;border:2px solid #006a4e;background:#fff;color:#00513c;cursor:pointer;padding:6px 10px}' +
    '.vpf button i{display:block;font-style:normal;font-weight:400;font-size:14px;line-height:1.3;opacity:.92}.vpf button.go{background:#0b7d3e;border-color:#0b7d3e;color:#fff}.vpf .one .ok b{display:inline;font-size:inherit;line-height:inherit}.vpf .oldf{border-top:1px solid #cfd8d3;padding-top:8px}.vpf .oldf summary{font-size:17px;font-weight:700;min-height:44px;display:flex;align-items:center;cursor:pointer;color:#46534d}.vpf .oldf .one{margin-top:10px}.vpf button.rm{grid-column:1/-1;background:none;border:0;min-height:40px;font-weight:400;font-size:15px;color:#8a1c22;text-decoration:underline;justify-self:start;padding:0 4px}.vpf .ok{grid-column:1/-1;background:#fff7dd;border-radius:6px;padding:8px 10px;font-size:16px;line-height:1.5}.vpf .ok:empty{display:none}';
  var free = function (f) { return /^Voter-Slip-No-/.test(f.name); };   // one voter's slip is always free
  var pay = function () { return !!(window.VPPAY && VPPAY.on()); };
  var cost = function (f, n) { return !pay() ? "" : free(f) ? "<i>ফ্রি</i>" : VPPAY.unl() ? "" : "<i>" + bn(n || 1) + "টি ডাউনলোড কমবে</i>"; };
  // files made just now, in sets a phone can send in one go (Chrome: at most 10 files and 50 MB)
  function groups() {
    var out = [], g = [], mb = 0;
    files.filter(function (f) { return fresh[f.id] && !free(f); }).reverse().forEach(function (f) { if (g.length && (g.length === 10 || mb + f.blob.size > 47e6)) { out.push(g); g = []; mb = 0; } g.push(f); mb += f.blob.size; });
    if (g.length) out.push(g); return out.filter(function (x) { return x.length > 1 && canSend(x); });
  }
  function show(note) {
    window.dispatchEvent(new CustomEvent("vp-files", { detail: files.length }));
    if (!box) return;
    if (!document.getElementById("vpf-css")) { var st = document.createElement("style"); st.id = "vpf-css"; st.textContent = CSS; document.head.append(st); }
    box.className = "vpf"; box.hidden = !files.length; if (!files.length) { box.innerHTML = ""; return; }
    var send = canSend([files[0]]), nw = files.filter(function (f) { return fresh[f.id]; });
    var sorted = files.slice().sort(function (a, b) { return (b.batch || b.id) - (a.batch || a.id) || a.id - b.id; });
    var card = function (f) {
        return '<div class="one' + (fresh[f.id] ? " new" : "") + '" data-id="' + f.id + '"><img alt="" src="' + f.pic + '"><div><b>' + esc(f.label) + "</b><small>" + bn(f.n) + " পাতা · " + bn(Math.max(.1, f.blob.size / 1048576).toFixed(1)) + " MB · " + when(f.id) + "</small>" + (f.sub ? "<small>" + esc(f.sub) + "</small>" : "") + "<small>" + esc(f.name) + '</small></div><div class="bt">' +
          (send ? '<button type="button" class="go" data-send="1">WhatsApp-এ পাঠান' + cost(f) + "</button>" : "") + '<button type="button"' + (send ? "" : ' class="go"') + ' data-save="1">ফোনে সেভ করুন' + cost(f) + '</button></div><div class="ok" aria-live="polite">' + (note && note.id === f.id ? note.t : "") + '</div><button type="button" class="rm" data-rm="1">তালিকা থেকে মুছুন</button></div>';
      };
    box.innerHTML = "<h3>" + (nw.length ? "✓ ফাইল তৈরি হয়েছে" : "নতুন ফাইল এখনো তৈরি হয়নি") + "</h3><p>" + (nw.length ? "ফাইল এই পেজেই থাকবে।" : "ছবি, মার্কা বা কোনো তথ্য বদলালে ওপরের লাল বোতামে নতুন করে ফাইল তৈরি করুন।") + (pay() && nw.length ? " <b>১টি ফাইল সেভ করলে বা পাঠালে ১টি ডাউনলোড কমবে।</b> " + (VPPAY.left() ? "বাকি আছে " + bn(VPPAY.left()) + "টি।" : "৳" + bn(VPPAY.cfg.price) + "-এ " + bn(VPPAY.cfg.uses) + "টি ডাউনলোড।") : "") + "</p>" +
      groups().map(function (g, i, all) { return '<button type="button" class="go" data-all="' + i + '">' + (all.length > 1 ? esc(bn(g.length)) + "টি ফাইল একসাথে পাঠান (" + bn(i + 1) + "/" + bn(all.length) + ")" : "সব " + bn(g.length) + "টি ফাইল একসাথে পাঠান") + cost(g[0], g.length) + "</button>"; }).join("") +
      sorted.filter(function (f) { return fresh[f.id]; }).map(card).join("") +
      (nw.length < files.length ? '<details class="oldf"' + (note && !fresh[note.id] ? " open" : "") + "><summary>📁 আগের " + bn(files.length - nw.length) + "টি পুরোনো ফাইল</summary><p><b>সাবধান:</b> এগুলোতে আগের ছবি ও তথ্য আছে। এখন যা বদলেছেন তা এখানে নেই।</p>" + sorted.filter(function (f) { return !fresh[f.id]; }).map(card).join("") + "</details>" : "") +
      "<p><b>দোকানে ছাপাতে:</b> দোকানের WhatsApp নম্বরে ফাইলটি পাঠান। A4 কাগজে, ১০০% মাপে (Actual size) ছাপাতে বলুন।</p>";
  }
  var wait = false;
  function got(l, k) { l.forEach(function (f) { f[k] = (f[k] || 0) + 1; tx("readwrite", function (o) { return o.put(f); }).catch(function () {}); }); }
  // Counted before the share menu opens: once WhatsApp is in front, the phone may stop or close this page and the count would be lost.
  // Closing the menu, or a send that fails, gives the download back.
  function send(l) {
    if (wait) return;
    var go = function () {
      var paid = !free(l[0]) && pay(), n = l.length, over = false, rest = function () { return paid && !VPPAY.unl() ? " " + bn(n) + "টি ডাউনলোড কমেছে, বাকি " + bn(VPPAY.left()) + "টি।" : ""; };
      if (paid && !VPPAY.spend(n, "WhatsApp: " + l[0].label + (n > 1 ? " ও আরও " + bn(n - 1) + "টি" : ""))) return;
      wait = true; var end = function () { over = true; wait = false; document.removeEventListener("visibilitychange", seen); };
      var seen = function () { if (!document.hidden) setTimeout(function () { if (!over) { end(); show({ id: l[0].id, t: "✓ WhatsApp-এ গেছে।" + rest() }); } }, 4000); };   // some phones never say that the sending is over: the buttons must not stay dead
      document.addEventListener("visibilitychange", seen);
      navigator.share({ files: l.map(asFile) }).then(function () { if (over) return; end(); got(l, "sent"); show({ id: l[0].id, t: "✓ পাঠানো হয়েছে।" + rest() }); })
        .catch(function (e) { if (over) return; end(); if (paid) VPPAY.refund(n); show({ id: l[0].id, t: e && e.name === "AbortError" ? "পাঠানো হয়নি, ডাউনলোড কমেনি।" : "পাঠানো যায়নি, ডাউনলোড কমেনি। আবার চাপুন, অথবা “ফোনে সেভ করুন” চাপুন।" }); });
    };
    if (free(l[0]) || !pay()) go(); else VPPAY.need(go, l.length);
  }
  function save(f) {
    if (wait) return;
    var paid = !free(f) && pay(), go = function () {
      if (paid && f.saved && !VPPAY.unl() && !confirm("এই ফাইল আগেও সেভ করেছেন। ফোনের Downloads ফোল্ডারে " + f.name + " খুঁজে দেখুন।\n\nআবার সেভ করলে আরও ১টি ডাউনলোড কমবে। আবার সেভ করবেন?")) return;
      VP.adGate(function () {
        if (paid && !VPPAY.spend(1, "সেভ: " + f.label)) return;
        wait = true; setTimeout(function () { wait = false; }, 2500);   // a double tap is one save
        var a = document.createElement("a"); a.href = URL.createObjectURL(f.blob); a.download = f.name; document.body.append(a); a.click(); setTimeout(function () { a.remove(); }, 60000);
        got([f], "saved");
        show({ id: f.id, t: (paid && !VPPAY.unl() ? "✓ ১টি ডাউনলোড কমেছে, বাকি " + bn(VPPAY.left()) + "টি।<br>" : "") + "সেভ হচ্ছে। পরে পাবেন: " + (IOS ? "<b>Files</b> অ্যাপ" : "ফোনের <b>Files / My Files</b> (ফাইল) অ্যাপ") + " → <b>Downloads</b> → " + esc(f.name) });
      });
    };
    if (paid) VPPAY.need(go); else go();
  }
  function onTap(e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.all) { var g = groups()[+b.dataset.all]; return g && send(g); }
    var id = +b.closest(".one").dataset.id, f = files.filter(function (x) { return x.id === id; })[0]; if (!f) return;
    if (b.dataset.send) send([f]);
    else if (b.dataset.save) save(f);
    else if (b.dataset.rm && confirm("“" + f.label + "” ফাইলটি এই পেজ থেকে মুছবেন?")) { files = files.filter(function (x) { return x !== f; }); delete fresh[id]; tx("readwrite", function (o) { return o.delete(id); }).catch(function () {}); show(); }
  }
  function mount(el) {
    box = el; el.addEventListener("click", onTap); window.addEventListener("vp-left", function () { show(); });
    if (PHONE) tx("readonly", function (o) { return o.getAll(); }).then(function (l) { files = files.concat((l || []).filter(function (x) { return x.blob && !files.some(function (y) { return y.id === x.id; }); })).sort(function (a, b) { return b.id - a.id; }); show(); }).catch(function () {});
  }
  // every file gets its own name (day, month and time), so the right one is found in Downloads
  function stamp(n) { var d = new Date(), z = function (x) { return String(x).padStart(2, "0"); }; return n.replace(/\.pdf$/, "_" + z(d.getDate()) + "-" + z(d.getMonth() + 1) + "_" + z(d.getHours()) + z(d.getMinutes()) + ".pdf"); }
  /* o: { name, label, fonts, css, say } */
  async function file(pages, o) {
    var lock = null; try { lock = await navigator.wakeLock.request("screen"); } catch (e) {}
    try {
      var pic = "", blob = await make(pages, { land: o.land, css: o.css, fonts: o.fonts, say: o.say, thumb: function (cv) { var t = document.createElement("canvas"); t.width = 124; t.height = Math.round(124 * cv.height / cv.width); var x = t.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, t.width, t.height); pic = t.toDataURL("image/jpeg", .8); } });
      var f = { id: Date.now(), batch: batch, name: stamp(o.name), base: o.name, label: o.label, key: o.key || "", sub: o.sub || "", n: pages.length, blob: blob, pic: pic };
      files = files.filter(function (x) { return (x.base || x.name) !== f.base || x.label !== f.label || (x.key || "") !== f.key ? true : (tx("readwrite", function (s) { return s.delete(x.id); }).catch(function () {}), delete fresh[x.id], false); });
      files.unshift(f); fresh[f.id] = 1;
      files.filter(function (x, i) { return i >= KEEP && !fresh[x.id]; }).forEach(function (x) { files.splice(files.indexOf(x), 1); tx("readwrite", function (s) { return s.delete(x.id); }).catch(function () {}); });
      tx("readwrite", function (s) { return s.put(f); }).catch(function () {});   // storage full: the file still works until the page is closed
      show(); return f;
    } finally { try { if (lock) lock.release(); } catch (e) {} }
  }
  // Facebook's own browser on Android cannot save or send a file at all
  function blocked() {
    if (!INAPP) return false;
    if (confirm("আপনি ফেসবুকের ভেতর থেকে পেজটি দেখছেন। এখান থেকে ফাইল সেভ হয় না।\n\nChrome-এ খুলবেন?")) location.href = "intent://" + location.host + location.pathname + location.search + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(location.href.split("#")[0]) + ";end";
    return true;
  }
  window.VPPDF = { phone: PHONE, make: make, file: file, mount: mount, blocked: blocked, stamp: stamp, clear: function () { files = []; fresh = {}; return tx("readwrite", function (o) { return o.clear(); }).then(function () { show(); }); }, old: function () { fresh = {}; batch = Date.now(); show(); }, view: function () { if (box) box.scrollIntoView({ behavior: "smooth", block: "start" }); } };
})();
