/* ভোট প্রচার — one payment unlocks 10 full-list slip downloads.
   Codes are made on kode.html; each code works once per phone. Payment is OFF while CFG.bkash is empty. */
(function () {
  "use strict";
  var CFG = {
    bkash: "01731473100",     // bKash number that customers pay to, e.g. "01XXXXXXXXX" — empty = payment off
    wa: "",          // WhatsApp number for sending the TrxID (8801XXXXXXXXX); empty = use VP.WHATSAPP
    price: 100,      // taka
    uses: 10         // downloads per code
  };
  var SECRET = "vp·slip·2026·k7q";
  var ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";   // no 0/O, 1/I/L
  var BN = "০১২৩৪৫৬৭৮৯";
  function en(s) { return String(s || "").replace(/[০-৯]/g, function (d) { return BN.indexOf(d); }); }
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }

  function hash(str) {  // cyrb53
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  function sig(serial) { var h = hash(SECRET + "|" + serial), s = ""; for (var i = 0; i < 4; i++) { s += ABC[h % ABC.length]; h = Math.floor(h / ABC.length); } return s; }
  // code = VP-<4 random letters>-<4 check letters>; every new code is different
  function make() {
    var r = ""; for (var i = 0; i < 4; i++) r += ABC[Math.floor(Math.random() * ABC.length)];
    return "VP-" + r + "-" + sig(r);
  }
  function clean(code) { return en(code).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/^VP/, ""); }
  function check(code) { var x = clean(code); return x.length === 8 && sig(x.slice(0, 4)) === x.slice(4); }

  // storage: { codes: { "VP-XXXX-YYYY": {left: 10} } }
  function load() { try { return JSON.parse(localStorage.getItem("vp-pay2") || "{}"); } catch (e) { return {}; } }
  // true only when the new balance is really stored; a full phone must not give files for nothing
  function save(d) {
    var t = JSON.stringify(d), put = function () { try { localStorage.setItem("vp-pay2", t); return localStorage.getItem("vp-pay2") === t; } catch (e) { return false; } };
    if (put()) return true; ["vp-slip-photo", "vp-symimg", "vp-pay-log"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); return put();   // those pictures are also kept in the page's own database
  }
  // the last uses, so a customer sees where the downloads went
  function log(n, what) { try { var l = JSON.parse(localStorage.getItem("vp-pay-log") || "[]"); l.unshift({ t: Date.now(), n: n, w: what || "", l: left() }); localStorage.setItem("vp-pay-log", JSON.stringify(l.slice(0, 30))); } catch (e) {} }
  function past() { try { return JSON.parse(localStorage.getItem("vp-pay-log") || "[]"); } catch (e) { return []; } }
  function left() { var d = load(), n = 0; Object.keys(d.codes || {}).forEach(function (x) { n += d.codes[x].left; }); return n; }
  function add(code) {
    var d = load(); d.codes = d.codes || {};
    var x = clean(code); x = "VP-" + x.slice(0, 4) + "-" + x.slice(4);
    if (d.codes[x]) return false;                // already used on this device
    d.codes[x] = { left: CFG.uses }; if (!save(d)) return null; log(CFG.uses, "কোড " + x); return true;
  }
  function spend() {
    var d = load(), codes = d.codes || {};
    var x = Object.keys(codes).filter(function (y) { return codes[y].left > 0; })[0];
    if (!x) return false;
    codes[x].left--; return save(d);
  }

  function back(n) {   // a send that was cancelled: the downloads come back
    var d = load(), c = d.codes || {}; Object.keys(c).forEach(function (x) { while (n > 0 && c[x].left < CFG.uses) { c[x].left++; n--; } }); save(d);
  }

  // ---- the popup ----
  var css = '.vppay{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:14px;overflow:auto}' +
    '.vppay-box{background:#fff;border-radius:18px;max-width:440px;width:100%;padding:20px 18px;display:grid;gap:12px;position:relative;font-size:16px;line-height:1.5}' +
    '.vppay h3{margin:0;font-size:21px}.vppay .who{background:#f1f7f3;border-radius:10px;padding:8px 10px;font-size:14px}' +
    '.vppay ol{margin:0;padding-left:22px;display:grid;gap:6px}.vppay .bkn{font-size:22px;font-weight:700;letter-spacing:.5px;color:#e2136e}' +
    '.vppay input{font:inherit;font-size:20px;padding:10px 12px;border:2px solid #bbb;border-radius:10px;width:100%;box-sizing:border-box;text-transform:uppercase;letter-spacing:1px}' +
    '.vppay .go{font:inherit;font-weight:700;font-size:18px;border:0;border-radius:12px;padding:12px;background:#0a7c3e;color:#fff;cursor:pointer}' +
    '.vppay .wa{display:block;text-align:center;font-weight:700;border-radius:12px;padding:11px;background:#25d366;color:#fff;text-decoration:none}' +
    '.vppay .msg{min-height:1.3em;font-size:15px}.vppay .msg.bad{color:#c0262d}.vppay .msg.ok{color:#0a7c3e}' +
    '.vppay .x{position:absolute;top:8px;right:10px;border:0;background:none;font-size:28px;line-height:1;cursor:pointer;color:#555}';
  function popup(go, n) {
    if (!document.getElementById("vppay-css")) { var st = document.createElement("style"); st.id = "vppay-css"; st.textContent = css; document.head.append(st); }
    var wa = CFG.wa || (window.VP && VP.WHATSAPP) || "";
    var text = "আসসালামু আলাইকুম, ভোটার স্লিপ / তালিকা ডাউনলোড চালু করতে চাই।\nনাম: \nউপজেলা: \nবিকাশ TrxID: ";
    var m = document.createElement("div"); m.className = "vppay"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="vppay-box"><button type="button" class="x" aria-label="বন্ধ করুন">×</button>' +
      '<h3>' + (n === 0 ? 'ডাউনলোড কিনুন বা কোড দিন' : 'ফাইল নিতে কোড লাগবে') + '</h3>' +
      (n === 0 ? '<div class="who">এখন বাকি আছে <b>' + bn(left()) + 'টি</b> ডাউনলোড।</div>' : left() ? '<div class="who">এই কাজে ' + bn(n || 1) + 'টি ডাউনলোড লাগবে। আপনার আছে ' + bn(left()) + 'টি।</div>' : '') +
      '<div><b>৳' + bn(CFG.price) + '</b> দিলে <b>' + bn(CFG.uses) + 'টি ডাউনলোড</b> পাবেন। ১টি ডাউনলোডে ১টি ফাইল: ৫০০টি স্লিপ, অথবা বাড়ি অনুযায়ী পুরো একটি ভোটার তালিকা।</div>' +
      '<ol><li>বিকাশ অ্যাপে <b>Send Money</b> করুন এই নম্বরে:<br><span class="bkn">' + bn(CFG.bkash) + '</span></li>' +
      '<li>নিচের সবুজ বোতাম চেপে হোয়াটসঅ্যাপে TrxID পাঠান।</li>' +
      '<li>আমরা একটি কোড পাঠাব — সেটি এখানে লিখুন।</li></ol>' +
      (wa ? '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/' + wa.replace(/\D/g, "") + '?text=' + encodeURIComponent(text) + '">হোয়াটসঅ্যাপে TrxID পাঠান</a>' : "") +
      '<input type="text" class="code" placeholder="কোড, যেমন VP-AB23-CD45" autocomplete="off" autocapitalize="characters">' +
      '<button type="button" class="go">কোড দিয়ে চালু করুন</button><div class="msg" aria-live="polite"></div>' +
      '<small>একজন ভোটারের স্লিপ সবসময় ফ্রি।</small></div>';
    document.body.append(m);
    var inp = m.querySelector(".code"), msg = m.querySelector(".msg");
    function close() { m.remove(); }
    m.querySelector(".x").onclick = close;
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    m.querySelector(".go").onclick = function () {
      if (!check(inp.value)) { msg.className = "msg bad"; msg.textContent = "কোডটি মিলছে না — আবার দেখে লিখুন।"; return; }
      var ad = add(inp.value); if (ad === null) { msg.className = "msg bad"; msg.textContent = "ফোনের জায়গা ভরা, তাই কোড সেভ হলো না। কিছু ছবি বা ভিডিও মুছে আবার দিন। কোডটি নষ্ট হয়নি।"; return; }
      if (!ad) { msg.className = "msg bad"; msg.textContent = "এই কোড এই ফোনে আগেই ব্যবহার হয়েছে। নতুন ডাউনলোডের জন্য নতুন কোড নিন।"; return; }
      msg.className = "msg ok"; msg.textContent = "✓ চালু হয়েছে — " + bn(CFG.uses) + "টি ডাউনলোড পেয়েছেন।"; window.dispatchEvent(new Event("vp-left"));
      setTimeout(function () { close(); window.dispatchEvent(new Event("vp-left")); go(); }, 900);
    };
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") m.querySelector(".go").click(); });
    setTimeout(function () { inp.focus(); }, 50);
  }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }

  window.VPPAY = {
    on: function () { return !!CFG.bkash; },
    // phones: a file is made first; each save and each send takes one download
    need: function (go, n) { n = n || 1; if (!CFG.bkash || left() >= n) return go(); if (!document.querySelector(".vppay")) popup(function () { VPPAY.need(go, n); }, n); },
    spend: function (n, what) { n = n || 1; var ok = !CFG.bkash || left() >= n, k = 0; if (ok && CFG.bkash) { while (k < n && spend()) k++; if (k < n) { if (k) back(k); ok = false; alert("ফোনের জায়গা ভরা, তাই হিসাব রাখা যাচ্ছে না। কিছু ছবি বা ভিডিও মুছে আবার চেষ্টা করুন।"); } else log(-n, what); } window.dispatchEvent(new Event("vp-left")); return ok; },
    refund: function (n, what) { if (!CFG.bkash) return; back(n); log(n, what || "পাঠানো হয়নি, ফেরত"); window.dispatchEvent(new Event("vp-left")); },
    buy: function () { if (CFG.bkash && !document.querySelector(".vppay")) popup(function () {}, 0); }, log: past,
    cfg: CFG, make: make, check: check, left: left, bn: bn,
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
})();
