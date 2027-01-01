/* ভোট প্রচার — ৳100 unlocks 10 slip files; ৳500 (৳200 with the voter hisab package) unlocks any number of files on 3 phones or computers.
   Codes are made on kode.html and kept by the server (functions/api/credit.js): 10 downloads per code in all, on every phone and computer together. Payment is OFF while CFG.bkash is empty. */
(function () {
  "use strict";
  var CFG = {
    bkash: "01632982960",     // bKash number that customers pay to, e.g. "01XXXXXXXXX" — empty = payment off
    wa: "",          // WhatsApp number for sending the TrxID (8801XXXXXXXXX); empty = use VP.WHATSAPP
    price: 100,      // taka
    uses: 10,        // downloads per code
    price2: 500,     // unlimited
    price3: 200,     // unlimited, for who bought the voter hisab package
    devs: 3          // phones and computers of one unlimited code
  };
  var BN = "০১২৩৪৫৬৭৮৯";
  function en(s) { return String(s || "").replace(/[০-৯]/g, function (d) { return BN.indexOf(d); }); }
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }

  function clean(code) { return en(code).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/^VP/, ""); }
  function check(code) { return clean(code).length === 8; }   // the form only; the server knows which codes are real

  // storage: { codes: { "VP-XXXX-YYYY": {left: 10} } }
  function load() { try { return JSON.parse(localStorage.getItem("vp-pay2") || "{}"); } catch (e) { return {}; } }
  // true only when the new balance is really stored; a full phone must not give files for nothing
  function save(d) {
    var t = JSON.stringify(d), put = function () { try { localStorage.setItem("vp-pay2", t); return localStorage.getItem("vp-pay2") === t; } catch (e) { return false; } };
    if (put()) return true; ["vp-slip-photo", "vp-symimg", "vp-pay-log"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); return put();   // those pictures are also kept in the page's own database
  }
  // the last uses, so a customer sees where the downloads went
  function log(n, what) { try { var l = JSON.parse(localStorage.getItem("vp-pay-log") || "[]"); l.unshift({ t: Date.now(), n: n, w: what || "", l: unl() ? -1 : left() }); localStorage.setItem("vp-pay-log", JSON.stringify(l.slice(0, 30))); } catch (e) {} }
  function past() { try { return JSON.parse(localStorage.getItem("vp-pay-log") || "[]"); } catch (e) { return []; } }
  var MANY = 1000000;
  function unl() { var c = load().codes || {}; return Object.keys(c).filter(function (x) { return c[x].u; })[0] || ""; }   // the unlimited code of this device
  function left() { if (unl()) return MANY; var d = load(), n = 0; Object.keys(d.codes || {}).forEach(function (x) { n += d.codes[x].left; }); return n; }
  // ---- the server side. A code marked s:1 is counted on the server; codes entered before 2 Jan 2027 stay as they were on this device.
  function rid() { var a = new Uint8Array(12), r = ""; crypto.getRandomValues(a); for (var i = 0; i < 12; i++) r += (a[i] + 256).toString(16).slice(1); return r; }
  function dev() { var d = ""; try { d = localStorage.getItem("vp-pay-dev") || ""; if (!d) { d = rid(); localStorage.setItem("vp-pay-dev", d); } } catch (e) {} return d || rid(); }
  function ask(q) { q.dev = dev(); return fetch("/api/credit", { method: "POST", body: JSON.stringify(q), keepalive: true }).then(function (r) { return r.json(); }); }
  var busy = null;
  function sync() {   // sends what was used here, brings back what is left in all
    var d = load(), cs = Object.keys(d.codes || {}).filter(function (x) { return d.codes[x].s; }), u = (d.q || []).slice(0, 50);
    if (!cs.length || busy) return busy || Promise.resolve(); var was = left();
    busy = ask({ op: "sync", u: u, codes: cs }).then(function (r) {
      if (!r || !r.ok) return; var n = load(), sent = {}; u.forEach(function (o) { sent[o.i] = 1; }); n.q = (n.q || []).filter(function (o) { return !sent[o.i]; });
      cs.forEach(function (x) { var l = r.l[x.replace(/^VP/, "").replace(/-/g, "")]; if (l == null || !n.codes[x]) return; if (l < 0) { n.codes[x].left = 0; n.codes[x].u = 1; return; } delete n.codes[x].u; n.q.forEach(function (o) { if (o.c === x) l -= o.n; }); n.codes[x].left = Math.max(0, Math.min(CFG.uses, l)); });
      save(n); var now = left(); if (now < was && was < MANY) log(now - was, "অন্য মোবাইল বা কম্পিউটারে খরচ"); if (now !== was) window.dispatchEvent(new Event("vp-left"));
      if (n.q.length) setTimeout(sync, 50);
    }).catch(function () {}).then(function () { busy = null; }); return busy;
  }
  function soon() { clearTimeout(soon.t); soon.t = setTimeout(sync, 300); }
  // answers: number of downloads the code brings here, or an error word
  function add(code) {
    var x = clean(code); x = "VP-" + x.slice(0, 4) + "-" + x.slice(4); var d = load(), c = (d.codes || {})[x];
    if (c && !c.s) return Promise.resolve("here");
    if (c) return sync().then(function () { return "here"; });
    return ask({ op: "add", code: x }).then(function (r) {
      if (!r.ok) return r.e || "net"; if (!r.left) return "empty";
      var d = load(); d.codes = d.codes || {}; d.codes[x] = r.left < 0 ? { left: 0, s: 1, u: 1 } : { left: r.left, s: 1 }; if (!save(d)) return "full"; log(r.left < 0 ? 0 : r.left, (r.left < 0 ? "আনলিমিটেড কোড " : "কোড ") + x); return r.left;
    }).catch(function () { return "net"; });
  }
  function spend() {
    var d = load(), codes = d.codes || {}, U = unl(); if (U) { (d.q = d.q || []).push({ i: rid(), c: U, n: 1 }); soon(); return save(d); }   // nothing to count down; the use is only noted
    var x = Object.keys(codes).filter(function (y) { return codes[y].left > 0; })[0];
    if (!x) return false;
    codes[x].left--; if (codes[x].s) { (d.q = d.q || []).push({ i: rid(), c: x, n: 1 }); soon(); } return save(d);
  }

  function back(n) {   // a send that was cancelled: the downloads come back
    var d = load(), c = d.codes || {}, U = unl(); if (U) { while (n-- > 0) (d.q = d.q || []).push({ i: rid(), c: U, n: -1 }); soon(); save(d); return; } Object.keys(c).forEach(function (x) { while (n > 0 && c[x].left < CFG.uses) { c[x].left++; n--; if (c[x].s) { (d.q = d.q || []).push({ i: rid(), c: x, n: -1 }); soon(); } } }); save(d);
  }


  // ---- the popup ----
  var css = '.vppay{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:14px;overflow:auto}' +
    '.vppay-box{background:#fff;border-radius:18px;max-width:440px;width:100%;padding:20px 18px;display:grid;gap:12px;position:relative;font-size:16px;line-height:1.5}' +
    '.vppay h3{margin:0;font-size:21px}.vppay .who{background:#f1f7f3;border-radius:10px;padding:8px 10px;font-size:14px}' +
    '.vppay ol{margin:0;padding-left:22px;display:grid;gap:6px}.vppay .bkn{font-size:22px;font-weight:700;letter-spacing:.5px;color:#e2136e}' +
    '.vppay .pks{display:grid;gap:8px}.vppay .pks button{display:flex;align-items:center;gap:12px;text-align:left;font:inherit;border:2px solid #cfd8d3;border-radius:12px;background:#fff;color:#111;padding:8px 12px;cursor:pointer;min-height:58px}.vppay .pks button[aria-pressed=true]{border-color:#006a4e;background:#eef7f2;box-shadow:0 0 0 1px #006a4e}.vppay .pks b{font-size:23px;min-width:64px;color:#00513b}.vppay .pks strong{display:block;font-size:18px;line-height:1.3}.vppay .pks small{display:block;font-size:14px;line-height:1.35;color:#46534d}' +
    '.vppay input{font:inherit;font-size:20px;padding:10px 12px;border:2px solid #bbb;border-radius:10px;width:100%;box-sizing:border-box;text-transform:uppercase;letter-spacing:1px}' +
    '.vppay .go{font:inherit;font-weight:700;font-size:18px;border:0;border-radius:12px;padding:12px;background:#0a7c3e;color:#fff;cursor:pointer}' +
    '.vppay .wa{display:block;text-align:center;font-weight:700;border-radius:12px;padding:11px;background:#25d366;color:#fff;text-decoration:none}' +
    '.vppay .msg{min-height:1.3em;font-size:15px}.vppay .msg.bad{color:#c0262d}.vppay .msg.ok{color:#0a7c3e}' +
    '.vppay .x{position:absolute;top:8px;right:10px;border:0;background:none;font-size:28px;line-height:1;cursor:pointer;color:#555}';
  function popup(go, n) {
    if (!document.getElementById("vppay-css")) { var st = document.createElement("style"); st.id = "vppay-css"; st.textContent = css; document.head.append(st); }
    var wa = CFG.wa || (window.VP && VP.WHATSAPP) || "";
    var PK = [{ p: CFG.price, t: bn(CFG.uses) + "টি ফাইল", s: "নিজের জন্য। ১টি ফাইলে ৫০০ স্লিপ" }, { p: CFG.price2, t: "আনলিমিটেড", s: "যত খুশি ফাইল, যত খুশি প্রার্থী। " + bn(CFG.devs) + "টি মোবাইল বা কম্পিউটারে" }, { p: CFG.price3, t: "আনলিমিটেড", s: "শুধু যাঁরা ভোটার হিসাবের প্যাকেজ কিনেছেন। পুরো ইউনিয়নের স্লিপ" }], cur = 0;
    var m = document.createElement("div"); m.className = "vppay"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="vppay-box"><button type="button" class="x" aria-label="বন্ধ করুন">×</button>' +
      '<h3>' + (n === 0 ? 'ডাউনলোড কিনুন বা কোড দিন' : 'ফাইল নিতে কোড লাগবে') + '</h3>' +
      (n === 0 ? '<div class="who">এখন বাকি আছে <b>' + word() + '</b> ডাউনলোড।</div>' : left() ? '<div class="who">এই কাজে ' + bn(n || 1) + 'টি ডাউনলোড লাগবে। আপনার আছে ' + word() + '।</div>' : '') +
      '<div class="pks" role="group" aria-label="প্যাকেজ">' + PK.map(function (k, i) { return '<button type="button" data-k="' + i + '" aria-pressed="' + !i + '"><b>৳' + bn(k.p) + '</b><span><strong>' + k.t + '</strong><small>' + k.s + '</small></span></button>'; }).join("") + '</div>' +
      '<ol><li>বিকাশ অ্যাপে <b class="amt"></b> <b>Send Money</b> করুন:<br><span class="bkn">' + bn(CFG.bkash) + '</span></li>' +
      '<li>নিচের সবুজ বোতাম চেপে হোয়াটসঅ্যাপে TrxID পাঠান।</li>' +
      '<li>আমরা একটি কোড পাঠাব — সেটি এখানে লিখুন।</li></ol>' +
      (wa ? '<a class="wa" target="_blank" rel="noopener">হোয়াটসঅ্যাপে TrxID পাঠান</a>' : "") +
      '<input type="text" class="code" placeholder="কোড, যেমন VP-AB23-CD45" autocomplete="off" autocapitalize="characters">' +
      '<button type="button" class="go">কোড দিয়ে চালু করুন</button><div class="msg" aria-live="polite"></div>' +
      '<small class="nt"></small></div>';
    var c0 = window.VP && VP.cand ? VP.cand.get() : {};
    var choose = function (i) {
      cur = i; var k = PK[i]; [].forEach.call(m.querySelectorAll(".pks button"), function (b, j) { b.setAttribute("aria-pressed", String(j === i)); });
      m.querySelector(".amt").textContent = "৳" + bn(k.p);
      if (wa) m.querySelector(".wa").href = "https://wa.me/" + wa.replace(/\D/g, "") + "?text=" + encodeURIComponent("আসসালামু আলাইকুম, ভোটার স্লিপ ডাউনলোড চালু করতে চাই।\nপ্যাকেজ: ৳" + bn(k.p) + " — " + k.t + (i === 2 ? " (ভোটার হিসাবের প্যাকেজ আছে)" : "") + "\nনাম: " + (c0.n || "") + "\nউপজেলা: " + (c0.z || "") + "\nবিকাশ TrxID: ");
      m.querySelector(".nt").textContent = (i ? "একই কোড সর্বোচ্চ " + bn(CFG.devs) + "টি মোবাইল বা কম্পিউটারে দেওয়া যায়। ফাইলের কোনো সীমা নেই।" : "একই কোড আপনার মোবাইল ও কম্পিউটার দুটোতেই দেওয়া যায়, মোট " + bn(CFG.uses) + "টি ডাউনলোড।") + " একজন ভোটারের স্লিপ সবসময় ফ্রি।";
    };
    m.querySelector(".pks").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) choose(+b.dataset.k); }); choose(window.VPPAY.pre || 0);
    document.body.append(m);
    var inp = m.querySelector(".code"), msg = m.querySelector(".msg");
    function close() { m.remove(); }
    m.querySelector(".x").onclick = close;
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    m.querySelector(".go").onclick = function () {
      var b = m.querySelector(".go"), bad = function (t) { msg.className = "msg bad"; msg.textContent = t; b.disabled = false; };
      if (b.disabled) return; if (!check(inp.value)) return bad("কোডটি মিলছে না। আবার দেখে লিখুন।");
      b.disabled = true; msg.className = "msg"; msg.textContent = "কোড দেখা হচ্ছে…";
      add(inp.value).then(function (r) {
        if (typeof r !== "number") return bad({ here: "এই কোড এখানে আগেই চালু আছে। বাকি আছে " + word() + " ডাউনলোড।", empty: "এই কোডের সব ডাউনলোড শেষ। নতুন ডাউনলোডের জন্য নতুন কোড নিন।", nocode: "কোডটি মিলছে না। হোয়াটসঅ্যাপ থেকে আবার দেখে লিখুন।", off: "এই কোড বন্ধ করা হয়েছে। হোয়াটসঅ্যাপে আমাদের জানান।", old: "এটি পুরোনো ধরনের কোড। হোয়াটসঅ্যাপে জানান, আমরা নতুন কোড দেব।", many: "অনেকবার ভুল কোড দেওয়া হয়েছে। কাল আবার চেষ্টা করুন, বা হোয়াটসঅ্যাপে জানান।", devs: "এই কোড আগেই " + bn(CFG.devs) + "টি মোবাইল বা কম্পিউটারে চালু আছে। নতুন ফোন নিলে হোয়াটসঅ্যাপে জানান, আমরা জায়গা খালি করে দেব।", full: "ফোনের জায়গা ভরা, তাই কোড সেভ হলো না। কিছু ছবি বা ভিডিও মুছে আবার দিন। কোডটি নষ্ট হয়নি।" }[r] || "ইন্টারনেট পাওয়া যাচ্ছে না। একটু পরে আবার চাপুন। কোডটি নষ্ট হয়নি।");
        msg.className = "msg ok"; msg.textContent = r < 0 ? "✓ চালু হয়েছে — এখন যত খুশি ফাইল নিন।" : "✓ চালু হয়েছে — " + bn(r) + "টি ডাউনলোড আছে।"; window.dispatchEvent(new Event("vp-left"));
        setTimeout(function () { close(); go(); }, 900);
      });
    };
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") m.querySelector(".go").click(); });
    setTimeout(function () { inp.focus(); }, 50);
  }
  function word() { return unl() ? "আনলিমিটেড" : bn(left()) + "টি"; }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }

  window.VPPAY = {
    on: function () { return !!CFG.bkash; },
    // phones: a file is made first; each save and each send takes one download
    need: function (go, n) { n = n || 1; if (!CFG.bkash || left() >= n) return go(); if (!document.querySelector(".vppay")) popup(function () { VPPAY.need(go, n); }, n); },
    spend: function (n, what) { n = n || 1; var ok = !CFG.bkash || left() >= n, k = 0; if (ok && CFG.bkash) { while (k < n && spend()) k++; if (k < n) { if (k) back(k); ok = false; alert("ফোনের জায়গা ভরা, তাই হিসাব রাখা যাচ্ছে না। কিছু ছবি বা ভিডিও মুছে আবার চেষ্টা করুন।"); } else log(-n, what); } window.dispatchEvent(new Event("vp-left")); return ok; },
    refund: function (n, what) { if (!CFG.bkash) return; back(n); log(n, what || "পাঠানো হয়নি, ফেরত"); window.dispatchEvent(new Event("vp-left")); },
    pre: 0,   // the package shown first
    buy: function (k) { if (k != null) VPPAY.pre = k; if (CFG.bkash && !document.querySelector(".vppay")) popup(function () {}, 0); }, log: past,
    cfg: CFG, add: add, unl: function () { return !!unl(); }, word: word, sync: sync, check: check, left: left, bn: bn,
    // the same job was paid for in the last 30 minutes
    had: function (job) { try { var l = JSON.parse(localStorage.getItem("vp-pay-last") || "null"); return !!(l && l.k === job && Date.now() - l.t < 30 * 60000); } catch (e) { return false; } },
    // run go() if a download is allowed (and count it); otherwise show the payment box
    // job: what is being downloaded. The same job again within 30 minutes (a second tap, a cancelled
    // print dialog, a retry) is not counted again.
    gate: function (go, job, what) {
      if (!CFG.bkash) return go();
      var last = null; try { last = JSON.parse(localStorage.getItem("vp-pay-last") || "null"); } catch (e) {}
      if (job && last && last.k === job && Date.now() - last.t < 30 * 60000) { window.dispatchEvent(new CustomEvent("vp-again")); return go(); }
      function ok() { try { localStorage.setItem("vp-pay-last", JSON.stringify({ k: job || "", t: Date.now() })); } catch (e) {} log(-1, what); window.dispatchEvent(new Event("vp-left")); go(); }
      if (spend()) return ok();
      if (document.querySelector(".vppay")) return;   // payment box already open
      popup(function () { if (spend()) ok(); });
    }
  };
  setTimeout(sync, 1500); addEventListener("online", sync);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") sync(); });
})();
