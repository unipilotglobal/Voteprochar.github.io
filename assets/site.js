/* ভোট প্রচার — shared settings and page chrome. Change the numbers here once; every page updates. */
window.VP = {
  WHATSAPP: "8801577335800",   // WhatsApp number with country code, no + or spaces
  PHONE: "01577335800",        // number to show and call
  FB_PAGE: ""                  // Facebook page username for Messenger (optional)
, CLIENTS: ["ভোলা","কুমিল্লা","ঢাকা","বাগেরহাট","মেহেরপুর","চট্টগ্রাম","শরীয়তপুর","কিশোরগঞ্জ","চাঁদপুর","নরসিংদী","ঝালকাঠি","ফেনী","কক্সবাজার","নারায়ণগঞ্জ","হবিগঞ্জ","নোয়াখালী","মৌলভীবাজার","পটুয়াখালী","ফরিদপুর","পঞ্চগড়","কুড়িগ্রাম","নওগাঁ","টাঙ্গাইল","নেত্রকোণা","সুনামগঞ্জ","গাজীপুর","নীলফামারী","পাবনা","রাজশাহী","খাগড়াছড়ি","রাঙ্গামাটি","সিলেট"]};
var bn = function (n) { return String(n).replace(/\d/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); };
var en = function (s) { return String(s).replace(/[০-৯]/g, function (d) { return "০১২৩৪৫৬৭৮৯".indexOf(d); }); };
var $ = function (id) { return document.getElementById(id); };
var pick = function (n) { var x = document.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ""; };
var picks = function (n) { return Array.prototype.map.call(document.querySelectorAll('input[name="' + n + '"]:checked'), function (x) { return x.value; }).join(", "); };
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); };
function copyText(t, btn) {
  var done = function () { if (!btn) return; var o = btn.textContent; btn.textContent = "✓ কপি হয়েছে"; setTimeout(function () { btn.textContent = o; }, 1800); };
  var fb = function () { var a = document.createElement("textarea"); a.value = t; document.body.append(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) {} a.remove(); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fb); else fb();
}
function waLink(text, to) { return "https://wa.me/" + (to ? en(to) : "") + "?text=" + encodeURIComponent(text); }
VP.wa = waLink;


/* ---- line icons (24px, stroke) ---- */
var ICONS = {
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M8 7h8M8 11h6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  receipt: '<path d="M5 3v18l2.5-1.5L10 21l2-1.5 2 1.5 2.5-1.5L19 21V3l-2.5 1.5L14 3l-2 1.5L10 3 7.5 4.5z"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/>',
  vote: '<path d="M4 12h16v8H4z"/><path d="M8 12V5h8v7"/><path d="M10 8.5l1.5 1.5L14 7"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M16 15h2"/><path d="M6 6V4h12v2"/>',
  notebook: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 20a6.5 6.5 0 0 0-2.5-5.1"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  megaphone: '<path d="M3 11v2a2 2 0 0 0 2 2h2l9 5V4L7 9H5a2 2 0 0 0-2 2z"/><path d="M19 9a3 3 0 0 1 0 6"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  ruler: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  hand: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.5 14.5a1.6 1.6 0 0 1 2.6-1.8L7 14"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.9 2.2z"/>',
  alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6M9 14l3-3 3 3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  door: '<path d="M14 21V4l-8 2v15M3 21h18M18 21V7h-4"/><path d="M11 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  handshake: '<path d="M11 17l2 2a1.4 1.4 0 0 0 2-2"/><path d="M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2L15 11"/><path d="M3 11l4-4 5 1 4-2 5 5-3 3-6-6-3 3a1.4 1.4 0 0 1-2-2"/><path d="M3 11l6 6a1.4 1.4 0 0 0 2-2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>'
};
function icon(n, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.star) + '</svg>'; }
function hydrateIcons(root) { (root || document).querySelectorAll("i[data-i]").forEach(function (el) { el.outerHTML = icon(el.dataset.i, el.className); }); }

/* Election phases (EC schedule; vote dates of later phases announced, their full schedules not yet) */
var PH = [
  { n: "১ম ধাপ", sym: "2027-01-04", vote: "2027-01-21" },
  { n: "২য় ধাপ", sym: "", vote: "2027-02-04" },
  { n: "৩য় ধাপ", sym: "", vote: "2027-04-29" },
  { n: "৪র্থ ধাপ", sym: "", vote: "2027-05-13" },
  { n: "৫ম ধাপ", sym: "", vote: "2027-05-27" }
];
/* phase 1 deadlines (EC circular, 10 Dec 2026): [last day, what, where to go, button] */
VP.DUE = [
  ["2026-12-24", "মনোনয়নপত্র জমার শেষ দিন", "niyom.html", "কাগজপত্র মিলিয়ে নিন"],
  ["2026-12-27", "মনোনয়নপত্র বাছাই শেষ", "niyom.html", "বাছাইয়ের আগে মিলিয়ে নিন"],
  ["2026-12-30", "বাতিল হলে আপিলের শেষ দিন", "tools.html#appeal", "আপিলের আবেদন লিখুন"],
  ["2027-01-03", "প্রার্থিতা প্রত্যাহারের শেষ দিন", "koushol.html", "প্রচারের পরিকল্পনা করুন"],
  ["2027-01-04", "প্রতীক বরাদ্দ — এর পর প্রচার শুরু", "poster.html", "লিফলেট তৈরি রাখুন"],
  ["2027-01-21", "ভোটের দিন", "votedin.html", "এজেন্ট ঠিক করুন"]
];
var BM = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
function bdToday() { var d = new Date(Date.now() + 6 * 3600e3); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
function dayOf(s) { var p = s.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function daysTo(s) { return Math.round((dayOf(s) - bdToday()) / 864e5); }
function bdate(s) { var p = s.split("-").map(Number); return bn(p[2]) + " " + BM[p[1] - 1]; }

(function () {
  var PAGES = [
    ["index.html", "home", "home", "হোম"],
    ["index.html#video", "video", "video", "প্রচার ভিডিও"],
    ["profile.html", "profile", "user", "আমার প্রোফাইল"],
    ["package.html", "package", "wallet", "প্যাকেজ ও দাম"],
    ["slip.html", "slip", "receipt", "ভোটার স্লিপ"],
    ["hisab.html", "hisab", "users", "ভোটার হিসাব"],
    ["votedin.html", "votedin", "vote", "এজেন্ট ও ফল"],
    ["poster.html", "poster", "image", "পোস্টার ও লিফলেট"],
    ["tools.html", "tools", "grid", "সব ফ্রি টুল"],
    ["khujun.html", "khujun", "calendar", "ভোট কবে"],
    ["niyom.html", "niyom", "pen", "মনোনয়ন ও নিয়ম"],
    ["protik.html", "protik", "tag", "প্রতীক"],
    ["koushol.html", "koushol", "target", "জয়ের কৌশল"]
  ];
  var cur = document.body.dataset.page || "home";
  var LOGO = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" fill="#f42a41"/><rect x="13" y="22" width="26" height="18" rx="3" fill="#fff"/><rect x="21" y="23" width="10" height="3" fill="#006a4e"/><rect x="20" y="10" width="12" height="15" rx="1.5" fill="#fff" stroke="#006a4e" stroke-width="2" transform="rotate(-8 26 17)"/></svg>';
  var top = document.createElement("div");
  top.className = "vp-bar";
  top.innerHTML = '<div class="wrap"><a class="vp-brand" href="index.html">' + LOGO + 'ভোট প্রচার</a>' +
    (VP.WHATSAPP ? '<a class="vp-wa" href="https://wa.me/' + VP.WHATSAPP + '">' + icon('chat') + '<span>হোয়াটসঅ্যাপ</span></a>' : '') +
    '<button type="button" class="vp-menu" aria-haspopup="dialog" aria-controls="vp-sheet"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span>সব কাজ</span></button></div>';
  var nav = document.createElement("nav");
  nav.className = "vp-nav"; nav.setAttribute("aria-label", "পাতাগুলো");
  var MAIN = ["home", "video", "slip", "hisab", "poster", "khujun"];
  nav.innerHTML = "<ul>" + PAGES.filter(function (p) { return MAIN.indexOf(p[1]) >= 0 || p[1] === cur; }).map(function (p) {
    return '<li><a href="' + p[0] + '"' + (p[1] === cur ? ' aria-current="page"' : '') + '>' + icon(p[2]) + '<span>' + p[3] + '</span></a></li>';
  }).join("") + '<li><a href="#vp-sheet" class="allw" role="button">' + icon("grid") + "<span>সব কাজ</span></a></li></ul>";
  // the strip: who you are (your profile), and how many days to your own voting day
  var strip = document.createElement("div"); strip.className = "vp-strip";
  VP.voteISO = function (d) { var f = function (t) { return bn(en(String(t || ""))).normalize("NFC").replace(/\s+/g, " ").trim(); }, v = f(d), p = v && PH.filter(function (x) { return f(bdate(x.vote) + " " + bn(x.vote.slice(0, 4))) === v; })[0]; return p ? p.vote : ""; };
  VP.strip = function () {
    var c = {}, ava = ""; try { c = JSON.parse(localStorage.getItem("vp-cand") || "{}"); ava = localStorage.getItem("vp-ava") || ""; } catch (e) {}
    var iso = VP.voteISO(c.d), n = daysTo(iso || PH[0].vote), s = iso === PH[0].vote || !iso ? daysTo(PH[0].sym) : 0, nm = String(c.n || "").trim();
    var day = iso || !nm ? (n > 0 ? (iso ? "ভোট" : '<span class="sy">১ম ধাপের </span>ভোট') + " আর <b>" + bn(n) + " দিন</b>" + (s > 0 ? '<span class="sy"> · প্রতীক ' + bn(s) + " দিন পর</span>" : "") : n === 0 ? "<b>আজ ভোট</b>" : "ভোট কবে?") : "ভোট কবে?";
    strip.innerHTML = '<a class="me" href="profile.html"' + (cur === "profile" ? ' aria-current="page"' : "") + ">" + (ava && nm ? '<img alt="" src="' + esc(ava) + '">' : icon("user")) + "<span>" + (nm ? esc(nm) + (c.s ? "<i> · " + esc(c.s) + "</i>" : "") : "প্রোফাইল বানান") + '</span></a><a class="dy" href="khujun.html">' + "<span>" + day + "</span>" + icon("arrow") + "</a>";
  };
  VP.strip();
  document.body.prepend(top, nav, strip);
  var ai = nav.querySelector('[aria-current="page"]'), ul = nav.querySelector("ul"); if (ai) requestAnimationFrame(function () { ul.scrollLeft = ai.offsetLeft - (ul.clientWidth - ai.offsetWidth) / 2; });

  var foot = document.createElement("footer");
  foot.innerHTML = '<div class="brand">' + LOGO.replace('<svg', '<svg width="40" height="40"') + 'ভোট প্রচার</div>' +
    '<p>প্রার্থীদের জন্য ফেসবুক প্রচার ভিডিও ও ফ্রি নির্বাচনী তথ্য</p>' +
    (VP.PHONE ? '<p>মোবাইল / হোয়াটসঅ্যাপ: <a href="tel:' + VP.PHONE + '">' + bn(VP.PHONE) + '</a></p>' : '') +
    '<p style="font-size:15px;opacity:.85">এই সাইটের নির্বাচনী তথ্য সংবাদমাধ্যমে প্রকাশিত নির্বাচন কমিশনের সিদ্ধান্ত থেকে নেওয়া। চূড়ান্ত তথ্যের জন্য রিটার্নিং অফিসার বা <a href="https://www.ecs.gov.bd/" target="_blank" rel="noopener">নির্বাচন কমিশন</a> দেখুন।</p>' +
    '<p style="font-size:15px;opacity:.85"><b>ভোট প্রচার একটি বেসরকারি সেবা — নির্বাচন কমিশন বা কোনো সরকারি প্রতিষ্ঠানের সাথে যুক্ত নয়।</b> সরকারি তথ্যের উৎস: <a href="https://www.ecs.gov.bd/" target="_blank" rel="noopener">ecs.gov.bd</a> · <a href="privacy.html">গোপনীয়তা নীতি / Privacy policy</a> · <a href="app.html">📲 অ্যাপ হিসেবে মোবাইলে নিন</a></p>';
  var home = cur === "home" ? "" : "index.html";
  var dock = document.createElement("nav");
  dock.className = "tabbar"; dock.setAttribute("aria-label", "প্রধান কাজ");
  var TABS = [["index.html", "home", "home", "হোম"], ["slip.html", "slip", "receipt", "স্লিপ"], ["hisab.html", "hisab", "users", "ভোটার হিসাব"], [home + "#video", "order", "video", "ভিডিও"], ["#vp-sheet", "all", "grid", "সব কাজ"]];
  dock.innerHTML = TABS.map(function (t) { return '<a href="' + t[0] + '" class="t-' + t[1] + '"' + (t[1] === cur ? ' aria-current="page"' : '') + '>' + icon(t[2]) + '<span>' + t[3] + '</span></a>'; }).join("");
  // one menu with every page, grouped the way a candidate thinks
  var G = [
    ["আমার", [["profile.html", "user", "আমার প্রোফাইল", "নাম, মার্কা, ছবি একবার লিখুন, সব জায়গায় বসবে"]]],
    ["প্রচারের ভিডিও", [[home + "#demo", "play", "নমুনা ভিডিও", "আগে দেখে নিন"], ["package.html", "wallet", "প্যাকেজ ও দাম", "ভিডিও, স্লিপ ও হিসাব একসাথে"], [home + "#order", "video", "ভিডিও অর্ডার করুন", "ছবি ও মার্কা পাঠান"]]],
    ["প্রচারের কাজ", [["slip.html", "receipt", "ভোটার স্লিপ", "তালিকা দিন, স্লিপ প্রিন্ট বা শেয়ার"], ["slip.html#bari", "home", "বাড়ি অনুযায়ী ভোটার তালিকা", "পুরো তালিকা বাড়ির নাম ধরে সাজানো"], ["hisab.html", "users", "ভোটার হিসাব", "বাড়ি ধরে ভোটার, জয়ের হিসাব"], ["votedin.html", "vote", "এজেন্ট ও ফল গণনা", "পোলিং এজেন্ট, ভোটের রাতের হিসাব"], ["poster.html", "image", "পোস্টার ও লিফলেট", "ডিজিটাল পোস্টার, সাদা-কালো লিফলেট"], ["tools.html", "grid", "সব ফ্রি টুল", "খরচ, মাইক, ব্যানার, লেখা, QR"]]],
    ["তথ্য ও নিয়ম", [["khujun.html", "calendar", "ভোট কবে", "আপনার ইউনিয়নের ধাপ ও তারিখ"], ["niyom.html", "pen", "মনোনয়ন ও নিয়ম", "ফরম, কাগজপত্র, আচরণবিধি"], ["protik.html", "tag", "প্রতীক", "৪২টি প্রতীক"], ["koushol.html", "target", "জয়ের কৌশল", "দিনভিত্তিক প্রচার পরিকল্পনা"]]]
  ];
  var sheet = document.createElement("div");
  sheet.id = "vp-sheet"; sheet.className = "vp-sheet"; sheet.hidden = true; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", "সব পাতা");
  sheet.innerHTML = '<div class="sh-in"><div class="sh-h"><b>ভোট প্রচার — সব পাতা</b><button type="button" class="sh-x" aria-label="বন্ধ করুন">✕</button></div>' +
    (window.matchMedia && matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "" : '<a class="sh-app" href="app.html"><img src="assets/icons/icon-192.png" alt="" width="40" height="40"><span><b>অ্যাপ হিসেবে মোবাইলে রাখুন</b><small>কীভাবে নেবেন, ছবি দেখে শিখুন</small></span></a>') +
    G.map(function (g) { return '<h4>' + g[0] + '</h4><div class="sh-g">' + g[1].map(function (p) { var on = p[0].split("#")[0] === location.pathname.split("/").pop() && !p[0].includes("#"); return '<a href="' + p[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(p[1]) + '<span><b>' + p[2] + '</b>' + (p[3] ? '<small>' + p[3] + '</small>' : '') + '</span></a>'; }).join("") + '</div>'; }).join("") +
    '<div class="sh-f">' + (VP.WHATSAPP ? '<a href="https://wa.me/' + VP.WHATSAPP + '">' + icon("chat") + ' হোয়াটসঅ্যাপে কথা বলুন</a>' : '') + '<a href="privacy.html">গোপনীয়তা নীতি</a></div></div>';
  var openSheet = function () { sheet.hidden = false; document.documentElement.classList.add("sh-open"); setTimeout(function () { sheet.querySelector(".sh-x").focus(); }, 30); };
  var closeSheet = function () { sheet.hidden = true; document.documentElement.classList.remove("sh-open"); };
  top.querySelector(".vp-menu").addEventListener("click", openSheet);
  [nav, dock].forEach(function (n) { n.addEventListener("click", function (e) { if (e.target.closest('a[href="#vp-sheet"]')) { e.preventDefault(); openSheet(); } }); });
  sheet.addEventListener("click", function (e) { if (e.target === sheet || e.target.closest(".sh-x") || e.target.closest("a")) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });
  document.body.append(sheet);
  var anchor = document.getElementById("vp-end");
  if (anchor) anchor.before(foot, dock); else document.body.append(foot, dock);
  hydrateIcons();
  document.addEventListener('DOMContentLoaded', function () { hydrateIcons(); });
})();

/* ---------- free-download ad: our video service, shown before any download, print or share ---------- */
(function () {
  var last = 0, open = false, GAP = 30 * 60 * 1000;
  try { last = +localStorage.getItem("vp-ad-last") || 0; } catch (e) {}
  var VIDS = ["n01", "n03", "n05", "n08", "n11"];
  function show(go) {
    if (open) return; open = true;
    var v = VIDS[Math.floor(Math.random() * VIDS.length)];
    var m = document.createElement("div"); m.className = "vpad"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "ভোট প্রচার — প্রচার ভিডিও");
    m.innerHTML = '<div class="vpad-box">' +
      '<div class="vpad-media"><video src="v/' + v + '.mp4" poster="v/' + v + '.jpg" autoplay muted playsinline loop></video><span class="vpad-tag">আমাদের বানানো নমুনা</span></div>' +
      '<div class="vpad-txt"><p class="vpad-eye">এই সাইট ফ্রি — চলে আমাদের ভিডিও সেবায়</p>' +
      '<h3>প্রার্থীদের জন্য <b>প্রচার ভিডিও</b></h3>' +
      '<div class="vpad-chips"><span>পরিচিতি</span><span>প্রতিশ্রুতি</span><span>এলাকার সমস্যা ও সমাধান</span></div>' +
      '<p class="vpad-pill">ডেলিভারি একদিনে <i>|</i> টাকা ভিডিও তৈরি হওয়ার পর</p>' +
      '<div class="vpad-btns"><a class="vpad-wa" href="' + waLink("আসসালামু আলাইকুম, প্রচার ভিডিও বানাতে চাই।", VP.WHATSAPP) + '" target="_blank" rel="noopener">' + icon("chat") + ' হোয়াটসঅ্যাপে অর্ডার</a><a class="vpad-see" href="index.html#demo">নমুনা দেখুন</a></div>' +
      '<button type="button" class="vpad-go" disabled>৩ সেকেন্ড পর ডাউনলোড…</button></div>' +
      '<button type="button" class="vpad-x" aria-label="বন্ধ করুন" hidden>' + icon("x") + '</button></div>';
    document.body.append(m);
    var b = m.querySelector(".vpad-go"), x = m.querySelector(".vpad-x"), day = new Date().toDateString(), seenToday = false;
    try { seenToday = localStorage.getItem("vp-ad-day") === day; localStorage.setItem("vp-ad-day", day); } catch (e) {}
    var n = seenToday ? 1 : 3;
    var t = setInterval(function () {
      n--; if (n > 0) { b.textContent = bn(n) + " সেকেন্ড পর ডাউনলোড…"; return; }
      clearInterval(t); b.disabled = false; b.textContent = "ধন্যবাদ, ডাউনলোড চালিয়ে যান"; x.hidden = false; b.focus();
    }, 1000);
    if (seenToday) { clearInterval(t); b.disabled = false; b.textContent = "ডাউনলোড চালিয়ে যান"; x.hidden = false; }
    function close() { clearInterval(t); m.remove(); open = false; }
    b.addEventListener("click", function () { close(); last = Date.now(); try { localStorage.setItem("vp-ad-last", String(last)); } catch (e) {} go(); });
    x.addEventListener("click", close);
    m.addEventListener("click", function (e) { if (e.target === m && !b.disabled) close(); });
  }
  VP.adGate = function (go) { if (Date.now() - last < GAP) return go(); show(go); };
  // 1) buttons marked data-ad: the ad first, then the button's own action
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-ad]");
    if (!el || el.__vpPass) return;
    if (Date.now() - last < GAP) return;
    e.preventDefault(); e.stopImmediatePropagation();
    show(function () { el.__vpPass = true; try { el.click(); } finally { el.__vpPass = false; } });
  }, true);
  // 2) any print
  var origPrint = window.print.bind(window);
  window.print = function () { VP.adGate(origPrint); };
  // 3) any file download made by the page
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var a = this;
    if (!a.hasAttribute("download") || Date.now() - last < GAP) return origClick.call(a);
    var href = a.href, keep = href.indexOf("blob:") === 0 ? fetch(href).then(function (r) { return r.blob(); }).catch(function () { return null; }) : Promise.resolve(null);
    show(function () {
      keep.then(function (bl) {
        if (bl) { a.href = URL.createObjectURL(bl); if (!a.isConnected) document.body.append(a); }
        origClick.call(a);
      });
    });
  };
})();

/* ---------- works without internet: install as an app, offline notice ---------- */
(function () {
  var h = document.head, add = function (tag, attrs) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); h.append(e); };
  if (!document.querySelector('link[rel="manifest"]')) add("link", { rel: "manifest", href: "manifest.webmanifest" });
  if (!document.querySelector('meta[name="theme-color"]')) add("meta", { name: "theme-color", content: "#006a4e" });
  add("link", { rel: "apple-touch-icon", href: "assets/icons/apple-180.png" });
  add("link", { rel: "icon", type: "image/png", href: "assets/icons/icon-192.png" });
  if ("serviceWorker" in navigator && location.protocol !== "file:") window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  // The site as an app: one button that is always there (not only when Chrome offers it), and a page with pictures: app.html.
  var ua = navigator.userAgent || "", mm = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var A = VP.app = {
    in: mm("(display-mode: standalone)") || navigator.standalone === true,
    ios: /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android: /Android/i.test(ua),
    inapp: /FBAN|FBAV|FB_IAB|Instagram|Messenger|musical_ly|TikTok/i.test(ua) || (/Android/i.test(ua) && /; wv\)/.test(ua)),   // Facebook's own browser cannot install anything
    prompt: null, done: false,
    // Chrome on the phone opens this address outside Facebook
    chrome: function (path) { return "intent://" + location.host + "/" + path + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(location.origin + "/" + path) + ";end"; },
    get: function () {
      if (!A.prompt) { if (cur !== "app") location.href = "app.html"; return; }
      var p = A.prompt; A.prompt = null; p.prompt(); p.userChoice.then(function (r) { if (r && r.outcome !== "accepted") window.dispatchEvent(new Event("vp-app")); });
    }
  };
  var cur = document.body.dataset.page || "home", has = false; try { has = !!localStorage.getItem("vp-app-in"); } catch (e) {}
  if (!A.in) {
    var bar = document.querySelector(".vp-bar .wrap"), btn = document.createElement("button"); btn.type = "button"; btn.className = "vp-inst"; btn.hidden = has;
    btn.innerHTML = "<b aria-hidden='true'>📲</b> <span>অ্যাপ নিন</span>"; btn.setAttribute("aria-label", "ভোট প্রচার অ্যাপ মোবাইলে নিন"); btn.onclick = A.get;
    if (bar) { var wa = bar.querySelector(".vp-wa"); if (wa) wa.before(btn); else bar.append(btn); }
    // a wide strip on phones; closing it hides it for three days
    var off = 0; try { off = +localStorage.getItem("vp-app-x") || 0; } catch (e) {}
    var band = document.createElement("div"); band.className = "vp-app"; band.hidden = has || cur === "app" || (A.inapp && A.android) || Date.now() - off < 3 * 864e5;
    band.innerHTML = '<img src="assets/icons/icon-192.png" alt="" width="44" height="44"><div><b>ভোট প্রচার অ্যাপ মোবাইলে রাখুন</b><small>ফ্রি · ইন্টারনেট ছাড়াও চলে</small></div><button type="button" class="g">অ্যাপ নিন</button><button type="button" class="x" aria-label="বন্ধ করুন">✕</button>';
    band.querySelector(".g").onclick = A.get;
    band.querySelector(".x").onclick = function () { band.hidden = true; try { localStorage.setItem("vp-app-x", Date.now()); } catch (e) {} };
    var st = document.querySelector(".vp-strip"); if (st) st.after(band);
    window.addEventListener("beforeinstallprompt", function (e) {   // Chrome offers it: so it is not (or no longer) on this phone
      e.preventDefault(); A.prompt = e; btn.hidden = false; try { localStorage.removeItem("vp-app-in"); } catch (x) {} window.dispatchEvent(new Event("vp-app"));
    });
    window.addEventListener("appinstalled", function () { A.done = true; A.prompt = null; btn.hidden = band.hidden = true; try { localStorage.setItem("vp-app-in", "1"); } catch (e) {} window.dispatchEvent(new Event("vp-app")); });
  }
  var note = function () {
    var n = document.getElementById("vp-off");
    if (navigator.onLine) { if (n) n.remove(); return; }
    if (n) return; n = document.createElement("div"); n.id = "vp-off"; n.setAttribute("role", "status");
    n.textContent = "ইন্টারনেট নেই — চিন্তা নেই, আপনার তালিকা আর চিহ্ন মোবাইলেই থাকে, কাজ চালিয়ে যান।";
    document.body.append(n);
  };
  window.addEventListener("online", note); window.addEventListener("offline", note); window.addEventListener("load", note);
})();

/* ---------- speak to search: a 🎤 button beside a search box (Chrome on Android understands Bangla) ---------- */
VP.voice = function (input) {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || !input || input.dataset.voice) return;
  input.dataset.voice = 1;
  var b = document.createElement("button"); b.type = "button"; b.className = "vp-mic"; b.innerHTML = "🎤"; b.title = "বলে খুঁজুন"; b.setAttribute("aria-label", "নাম বলে খুঁজুন");
  var w = document.createElement("span"); w.className = "vp-micw"; input.parentNode.insertBefore(w, input); w.append(input, b);
  var rec = null;
  b.onclick = function () {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = "bn-BD"; rec.interimResults = false; rec.maxAlternatives = 1;
    b.classList.add("on"); b.innerHTML = "⏺"; var old = input.placeholder; input.placeholder = "বলুন… (যেমন: করিম মিয়া)";
    rec.onresult = function (e) { var t = e.results[0][0].transcript.replace(/[।.]+$/, "").trim(); input.value = t; input.dispatchEvent(new Event("input", { bubbles: true })); };
    rec.onend = rec.onerror = function () { b.classList.remove("on"); b.innerHTML = "🎤"; input.placeholder = old; rec = null; };
    try { rec.start(); } catch (e) { rec.onend(); }
  };
};

/* ---------- one candidate profile for the whole site: write it once, every page fills itself ---------- */
VP.POSTS = {
  c: { name: "চেয়ারম্যান", label: "চেয়ারম্যান পদপ্রার্থী", syms: ["কম্পিউটার","কলার ছড়ি","ঘণ্টা","ঘোড়া","চিংড়ি","জগ","টেবিল","টেবিল ঘড়ি","টেলিফোন","দালান","দোতলা বাস","পাগড়ি","বেবী টেক্সি","ময়ূর","মোবাইল ফোন","মোটর সাইকেল","মোড়া","রেল ইঞ্জিন","সোফা","হাঁস"] },
  m: { name: "সাধারণ সদস্য", label: "মেম্বার পদপ্রার্থী", syms: ["উট","কাপ-পিরিচ","ঘুড়ি","জাহাজ","টর্চ লাইট","টিউবওয়েল","ট্রাক্টর","তালা","ফুটবল","বৈদ্যুতিক পাখা","বৈদ্যুতিক বাল্ব","মোরগ"] },
  w: { name: "সংরক্ষিত নারী সদস্য", label: "সংরক্ষিত নারী সদস্য পদপ্রার্থী", syms: ["আলমিরা","কলস","ড্রেসিং টেবিল","পালকি","ফলের ঝুড়ি","মাইক","সেলাই মেশিন","সূর্যমুখী ফুল","হরিণ","হেলিকপ্টার"] }
};
// which post a written post or a symbol belongs to
VP.postKey = function (txt, sym) {
  var t = String(txt || "");
  if (/চেয়ারম্যান|চেয়ারম্যান|chair/i.test(t)) return "c";
  if (/নারী|মহিলা|সংরক্ষিত/.test(t)) return "w";
  if (/মেম্বার|সদস্য|member/i.test(t)) return "m";
  if (sym) for (var k in VP.POSTS) if (VP.POSTS[k].syms.indexOf(sym) >= 0) return k;
  return "";
};
VP.cand = {
  get: function () { try { return JSON.parse(localStorage.getItem("vp-cand") || "{}"); } catch (e) { return {}; } },
  set: function (patch) { try { var o = VP.cand.get(); for (var k in patch) if (patch[k] != null) o[k] = patch[k]; o.t = Date.now(); localStorage.setItem("vp-cand", JSON.stringify(o)); } catch (e) {} if (VP.strip) VP.strip(); }
};
/* what a profile holds: n name, p post, s symbol, u union, w ward, z upazila, j district, d voting day (as written on the slip), h phone, l slogan, k nickname */
VP.uni = function (u) { return String(u || "").normalize("NFC").replace(new RegExp("\\s*" + "ইউনিয়ন".normalize("NFC") + "(\\s*পরিষদ)?\\s*$"), "").trim(); };   // "৫ নং পাঁচথুবী ইউনিয়ন" → "৫ নং পাঁচথুবী"
// a thumb-size copy of the photo for the top of every page
VP.ava = function (url) {
  return new Promise(function (ok) {
    if (!url) { try { localStorage.removeItem("vp-ava"); } catch (e) {} VP.strip(); return ok(); }
    var im = new Image(); im.onerror = ok; im.onload = function () {
      var c = document.createElement("canvas"), w = im.naturalWidth || 1, h = im.naturalHeight || 1, k = Math.min(w, h); c.width = c.height = 96; var x = c.getContext("2d"); x.fillStyle = "#dfeee6"; x.fillRect(0, 0, 96, 96); x.drawImage(im, (w - k) / 2, h > w ? Math.min(h - k, h * .04) : 0, k, k, 0, 0, 96, 96);
      try { localStorage.setItem("vp-ava", c.toDataURL("image/jpeg", .82)); } catch (e) {} VP.strip(); ok(); }; im.src = url;
  });
};
// unions whose 21 January vote the EC postponed on 18 and 20 December 2026
VP.HOLD = { "শাজাহানপুর": [["মাঝিড়া","খরনা","আড়িয়া","খোট্টাপাড়া"], "পৌরসভা গঠনের কাজ চলছে"], "ফুলগাজী": [["ফুলগাজী"], "পৌরসভা গঠনের কাজ চলছে"], "থানচি": [["রেমাক্রী","তিন্দু","থানচি সদর","বলিপাড়া"], "নিরাপত্তা পরিস্থিতি"], "বিলাইছড়ি": [["বড়থলি"], "নিরাপত্তা পরিস্থিতি"] };
VP.held = function (u, z) { var f = function (t) { return String(t).normalize("NFC").trim(); }; for (var k in VP.HOLD) if (f(k) === f(z) && VP.HOLD[k][0].some(function (x) { return f(x) === f(u); })) return VP.HOLD[k][1]; return ""; };

/* Links tapped inside Facebook / Messenger / Instagram open in that app's own small browser: a list saved there is not
   found again in Chrome, and the site can't be kept on the home screen. Offer to open the page in Chrome. */
(function () {
  var ua = navigator.userAgent || ""; if (!/FBAN|FBAV|FB_IAB|Instagram/i.test(ua)) return;
  var and = /Android/i.test(ua);
  try { if (sessionStorage.getItem("vp-iab")) return; } catch (e) {}
  var url = location.host + location.pathname + location.search + location.hash, d = document.createElement("div");
  d.id = "vp-iab"; d.setAttribute("role", "note");
  d.style.cssText = "background:#10201a;color:#fff;padding:12px 14px;font-size:16px;line-height:1.45;display:grid;gap:8px";
  d.innerHTML = "<span><b>আপনি এখন ফেসবুকের ভেতরে আছেন।</b> তালিকা সেভ রাখতে " + (and ? "Chrome-এ খুলুন।" : "Safari-তে খুলুন।") + " <small style='display:block;opacity:.85'>" + (and ? "বোতাম কাজ না করলে ওপরের ⋮ চেপে “Open in external browser” দিন।" : "নিচের বা ওপরের ••• চেপে “Open in browser” দিন।") + "</small></span><span style='display:flex;gap:8px'>" +
    (and ? "<a style='flex:1;text-align:center;background:#f2b632;color:#111;font-weight:700;border-radius:12px;padding:12px;text-decoration:none'>Chrome-এ খুলুন</a>" : "") + "<button type='button' style='border:1px solid #fff8;background:none;color:#fff;border-radius:12px;padding:10px 14px;font:inherit'>থাক</button></span>";
  if (and) d.querySelector("a").href = "intent://" + url + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent("https://" + url) + ";end";
  d.querySelector("button").onclick = function () { d.remove(); try { sessionStorage.setItem("vp-iab", "1"); } catch (e) {} };
  var put = function () { document.body.prepend(d); }; if (document.body) put(); else document.addEventListener("DOMContentLoaded", put);
})();

/* ---------- our own service: campaign videos. One card in the flow of each page, and a small player ---------- */
(function () {
  var home = document.body.dataset.page === "home", waLink = VP.wa;   // our own copy: a page may have a function of the same name
  VP.play = function (id, msg) {
    var m = document.createElement("div"); m.className = "vplay"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "নমুনা ভিডিও");
    m.innerHTML = '<video src="v/' + id + '.mp4" poster="v/' + id + '.webp" controls autoplay playsinline></video><div><a class="btn wa" target="_blank" rel="noopener" href="' + waLink(msg, VP.WHATSAPP) + '">' + icon("chat") + ' এমন ভিডিও চাই</a><button type="button" class="btn light">বন্ধ করুন</button></div>';
    var close = function () { m.remove(); removeEventListener("keydown", key); }, key = function (e) { if (e.key === "Escape") close(); };
    m.querySelector("button").onclick = close; m.onclick = function (e) { if (e.target === m) close(); }; addEventListener("keydown", key);
    document.body.append(m); m.querySelector("button").focus();
  };
  var S = ["n01", "n05", "n08"], si = new Date().getDate() % S.length;
  VP.videoCard = function (el, o) {
    var id = o.id || S[si], e = function (x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    el.className = "vcard";
    el.innerHTML = '<button type="button" class="vc-p" aria-label="নমুনা ভিডিও চালান" style="background-image:url(v/' + id + '.webp)"><i>▶</i></button><div class="vc-t"><small>🎬 আমাদের ভিডিও সেবা</small><b>' + e(o.t) + '</b><p>' + e(o.b) + '</p><p class="vc-k">ছবি আর নাম পাঠান, বাকিটা আমরা করি · এক দিনে ডেলিভারি · টাকা ভিডিও তৈরির পর</p></div>' +
      '<div class="vc-b"><a class="btn red" target="_blank" rel="noopener" href="' + waLink(o.m, VP.WHATSAPP) + '">ভিডিও বানাতে চাই</a><a class="btn light" href="' + (home ? "" : "index.html") + '#video">আরও নমুনা</a></div>';
    el.querySelector(".vc-p").onclick = function () { VP.play(id, o.m); };
  };
  var T = {
    slip: ["স্লিপে নম্বর চেনে। ভিডিওতে মানুষ আপনাকে চেনে।", "স্লিপের সাথে ভিডিওর লিংকটাও পাঠান।"],
    poster: ["পোস্টার চুপ থাকে। ভিডিও কথা বলে।", "একই ছবি দিয়েই আপনার কথা, কণ্ঠ আর এলাকার ম্যাপসহ ভিডিও।"],
    khujun: ["ভোটের তারিখ জানলেন। এবার মানুষ আপনাকে জানুক।", "তারিখের আগেই পরিচিতি ভিডিওটা তৈরি রাখুন।"],
    niyom: ["কাগজ তৈরি? প্রচারের ভিডিওটাও তৈরি রাখুন।", "প্রতীক পাওয়ার দিনই ছাড়তে পারবেন।"],
    protik: ["মার্কা চিনলে ভোট সহজ হয়।", "আপনার মার্কা আর মুখ একসাথে মনে রাখার মতো ভিডিও।"],
    koushol: ["কৌশল ঠিক হলো। এবার আপনার কথাটা সবার কাছে যাক।", "একটি ভিডিওতে একটি বিষয় — মানুষ সেটাই মনে রাখে।"],
    votedin: ["ভোটের দিনের আগে শেষ কথাটা ভিডিওতে বলুন।", "কেন আপনাকে ভোট দেবেন — এক মিনিটে।"],
    tools: ["লেখা পড়েন অল্প মানুষ। ভিডিও দেখেন অনেকে।", "আপনার প্রতিশ্রুতি নিয়ে এক মিনিটের ভিডিও।"]
  }[document.body.dataset.page];
  var foot = document.querySelector("footer");
  if (T && foot) { document.querySelectorAll(".big-cta").forEach(function (x) { x.remove(); });   // one video card is enough
    var w = document.createElement("section"), c = document.createElement("div"); w.className = "wrap"; w.append(c); foot.before(w); VP.videoCard(c, { t: T[0], b: T[1], m: "আসসালামু আলাইকুম। একটি প্রচার ভিডিও বানাতে চাই।" }); }
})();

/* ---- counting: how many visitors, which page, which WhatsApp button. Numbers only, see functions/api/stat.js and privacy.html ---- */
(function () {
  var send = function (o) { try { return navigator.sendBeacon("/api/stat", JSON.stringify(o)); } catch (e) { return false; } };
  var own = false; try { own = !!localStorage.getItem("vp-dolk"); } catch (e) {}   // the owner's own phone is not a visitor
  VP.tap = function (t) { if (!own) send({ t: t }); };
  if (own || !/^https?:$/.test(location.protocol)) return;
  var done = false, view = function () {
    if (done || navigator.onLine === false) return; done = true;
    var o = { p: document.body.dataset.page }, t = Date.now() + 216e5, d = new Date(t).toISOString().slice(0, 10), w = new Date(t - (new Date(t).getUTCDay() + 1) % 7 * 864e5).toISOString().slice(0, 10), s = null, can = false;
    try { s = JSON.parse(localStorage.getItem("vp-seen") || "null"); localStorage.setItem("vp-seen", JSON.stringify({ d: d, w: w })); can = true; } catch (e) {}
    if (can) { if (!s) o.f = 1; if (!s || s.d !== d) o.v = 1; if (!s || s.w !== w) o.w = 1; }
    if (!send(o) && can) try { s ? localStorage.setItem("vp-seen", JSON.stringify(s)) : localStorage.removeItem("vp-seen"); } catch (e) {}
  };
  setTimeout(view, 400); addEventListener("pagehide", view); document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") view(); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/' + VP.WHATSAPP + '"]'); if (!a) return;
    VP.tap(a.dataset.w || (a.closest(".vppay") ? "pay" : a.closest(".tbuy") ? "payh" : a.closest(".vcard,.vplay") ? "ad" : "msg"));
  }, true);
})();
