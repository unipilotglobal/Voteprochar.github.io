/* ভোট প্রচার — one payment unlocks 10 full-list downloads for one candidate.
   A code works only for one union + post + symbol, so sharing it with a rival is useless.
   Codes are made on kode.html. Payment stays OFF until CFG.bkash is filled in. */
(function () {
  "use strict";
  var CFG = {
    bkash: "01632982960",     // bKash number that customers pay to, e.g. "01XXXXXXXXX" — empty = payment off
    wa: "",          // WhatsApp number for sending the TrxID (8801XXXXXXXXX); empty = use VP.WHATSAPP
    price: 100,      // taka
    uses: 10         // downloads per code
  };
  var SECRET = "vp·slip·2026·k7q";
  var ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";   // no 0/O, 1/I/L
  var BN = "০১২৩৪৫৬৭৮৯";
  function en(s) { return String(s || "").replace(/[০-৯]/g, function (d) { return BN.indexOf(d); }); }
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }

  // the same candidate however the union is typed: "৫ নং পাঁচথুবী ইউনিয়ন" = "5 no pachthubi" (digits + name)
  function norm(s) {
    return en(s).normalize("NFC").replace(/\u09DF/g, "\u09AF\u09BC").toLowerCase()
      .replace(/ইউনি\u09AF\u09BCন|ইউনিয়ন|ইউপি|পরিষদ|union|parishad|নম্বর|নং|\bno\b\.?/g, " ")
      .replace(/[^\u0980-\u09ffa-z0-9]/g, "");
  }
  function key(c) { return norm(c.union) + "|" + norm(c.post) + "|" + norm(c.sym); }
  function ready(c) { return !!(norm(c.union) && norm(c.post) && norm(c.sym)); }

  function hash(str) {  // cyrb53
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  // code = VP + 2-digit batch + "-" + 6 letters. Batch lets the same candidate buy again.
  function make(c, batch) {
    var b = ("0" + Math.max(1, Math.min(99, batch | 0))).slice(-2), h = hash(SECRET + "|" + key(c) + "|" + b), s = "";
    for (var i = 0; i < 6; i++) { s += ABC[h % ABC.length]; h = Math.floor(h / ABC.length); }
    return "VP" + b + "-" + s;
  }
  function clean(code) { return en(code).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0"); }
  function check(c, code) {
    var x = clean(code), m = /^VP(\d\d)([A-Z0-9]{6})$/.exec(x);
    return !!m && clean(make(c, +m[1])) === x;
  }

  // storage: { codes: { "VP01-XXXXXX": {k: key, left: 10} } }
  function load() { try { return JSON.parse(localStorage.getItem("vp-pay") || "{}"); } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem("vp-pay", JSON.stringify(d)); } catch (e) {} }
  function left(c) {
    var d = load(), k = key(c), n = 0;
    Object.keys(d.codes || {}).forEach(function (x) { if (d.codes[x].k === k) n += d.codes[x].left; });
    return n;
  }
  function add(c, code) {
    var d = load(); d.codes = d.codes || {};
    var x = clean(code); x = x.slice(0, 4) + "-" + x.slice(4);
    if (d.codes[x]) return false;                // already used on this device
    d.codes[x] = { k: key(c), left: CFG.uses }; save(d); return true;
  }
  function spend(c) {
    var d = load(), k = key(c), codes = d.codes || {};
    var x = Object.keys(codes).filter(function (y) { return codes[y].k === k && codes[y].left > 0; })[0];
    if (!x) return false;
    codes[x].left--; save(d); return true;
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
  function popup(c, go) {
    if (!document.getElementById("vppay-css")) { var st = document.createElement("style"); st.id = "vppay-css"; st.textContent = css; document.head.append(st); }
    var wa = CFG.wa || (window.VP && VP.WHATSAPP) || "";
    var text = "আসসালামু আলাইকুম, ভোটার স্লিপ ডাউনলোড চালু করতে চাই।\nপ্রার্থী: " + (c.name || "") + "\nপদ: " + c.post + "\nইউনিয়ন: " + c.union + "\nপ্রতীক: " + c.sym + "\nবিকাশ TrxID: ";
    var m = document.createElement("div"); m.className = "vppay"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="vppay-box"><button type="button" class="x" aria-label="বন্ধ করুন">×</button>' +
      '<h3>পুরো তালিকার স্লিপ ডাউনলোড</h3>' +
      '<div>একবার <b>৳' + bn(CFG.price) + '</b> দিলে <b>' + bn(CFG.uses) + ' বার</b> পুরো তালিকা প্রিন্ট / PDF করতে পারবেন।</div>' +
      '<div class="who">এই প্রার্থীর জন্য: <b>' + esc(c.post) + '</b> · ' + esc(c.union) + ' · প্রতীক <b>' + esc(c.sym) + '</b></div>' +
      '<ol><li>বিকাশ অ্যাপে <b>Send Money</b> করুন এই নম্বরে:<br><span class="bkn">' + bn(CFG.bkash) + '</span></li>' +
      '<li>নিচের সবুজ বোতাম চেপে হোয়াটসঅ্যাপে TrxID পাঠান।</li>' +
      '<li>আমরা একটি কোড পাঠাব — সেটি এখানে লিখুন।</li></ol>' +
      (wa ? '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/' + wa.replace(/\D/g, "") + '?text=' + encodeURIComponent(text) + '">হোয়াটসঅ্যাপে TrxID পাঠান</a>' : "") +
      '<input type="text" class="code" placeholder="কোড, যেমন VP01-ABC234" autocomplete="off" autocapitalize="characters">' +
      '<button type="button" class="go">কোড দিয়ে চালু করুন</button><div class="msg" aria-live="polite"></div>' +
      '<small>শুধু একটি স্লিপ প্রিন্ট বা ছবি হিসেবে শেয়ার সবসময় ফ্রি।</small></div>';
    document.body.append(m);
    var inp = m.querySelector(".code"), msg = m.querySelector(".msg");
    function close() { m.remove(); }
    m.querySelector(".x").onclick = close;
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    m.querySelector(".go").onclick = function () {
      if (!check(c, inp.value)) { msg.className = "msg bad"; msg.textContent = "কোডটি মিলছে না। প্রার্থীর পদ, ইউনিয়ন ও প্রতীক ঠিক আছে কিনা দেখুন — কোড শুধু এই প্রার্থীর জন্য কাজ করে।"; return; }
      if (!add(c, inp.value)) { msg.className = "msg bad"; msg.textContent = "এই কোড এই ফোনে আগেই ব্যবহার হয়েছে। নতুন ডাউনলোডের জন্য নতুন কোড নিন।"; return; }
      msg.className = "msg ok"; msg.textContent = "✓ চালু হয়েছে — " + bn(CFG.uses) + " বার ডাউনলোড করতে পারবেন।";
      setTimeout(function () { close(); go(); }, 900);
    };
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") m.querySelector(".go").click(); });
    setTimeout(function () { inp.focus(); }, 50);
  }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }

  window.VPPAY = {
    on: function () { return !!CFG.bkash; },
    cfg: CFG, key: key, make: make, check: check, left: left, ready: ready, bn: bn,
    // run go() if a download is allowed (and count it); otherwise show the payment box
    gate: function (c, go) {
      if (!CFG.bkash) return go();
      if (spend(c)) return go();
      popup(c, function () { if (spend(c)) go(); });
    }
  };
})();
