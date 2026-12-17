/* ভোট প্রচার — shared settings and page chrome. Change the numbers here once; every page updates. */
window.VP = {
  WHATSAPP: "8801577335800",   // WhatsApp number with country code, no + or spaces
  PHONE: "01577335800",        // number to show and call
  FB_PAGE: ""                  // Facebook page username for Messenger (optional)
};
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

/* Election phases (EC schedule; vote dates of later phases announced, their full schedules not yet) */
var PH = [
  { n: "১ম ধাপ", sym: "2027-01-04", vote: "2027-01-21" },
  { n: "২য় ধাপ", sym: "", vote: "2027-02-04" },
  { n: "৩য় ধাপ", sym: "", vote: "2027-04-29" },
  { n: "৪র্থ ধাপ", sym: "", vote: "2027-05-13" },
  { n: "৫ম ধাপ", sym: "", vote: "2027-05-27" }
];
var BM = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
function bdToday() { var d = new Date(Date.now() + 6 * 3600e3); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
function dayOf(s) { var p = s.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function daysTo(s) { return Math.round((dayOf(s) - bdToday()) / 864e5); }
function bdate(s) { var p = s.split("-").map(Number); return bn(p[2]) + " " + BM[p[1] - 1]; }

(function () {
  var PAGES = [
    ["index.html", "home", "🎬", "নমুনা ও অর্ডার"],
    ["khujun.html", "khujun", "🔍", "ইউনিয়ন খুঁজুন"],
    ["protik.html", "protik", "🏷️", "প্রতীক"],
    ["niyom.html", "niyom", "📜", "নিয়ম ও মনোনয়ন"],
    ["koushol.html", "koushol", "🎯", "জয়ের কৌশল"],
    ["slip.html", "slip", "🧾", "ভোটার স্লিপ"],
    ["tools.html", "tools", "🎁", "ফ্রি টুলস"]
  ];
  var cur = document.body.dataset.page || "home";
  var LOGO = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" fill="#f42a41"/><rect x="13" y="22" width="26" height="18" rx="3" fill="#fff"/><rect x="21" y="23" width="10" height="3" fill="#006a4e"/><rect x="20" y="10" width="12" height="15" rx="1.5" fill="#fff" stroke="#006a4e" stroke-width="2" transform="rotate(-8 26 17)"/></svg>';
  var top = document.createElement("div");
  top.className = "vp-bar";
  top.innerHTML = '<div class="wrap"><a class="vp-brand" href="index.html">' + LOGO + 'ভোট প্রচার</a>' +
    (VP.WHATSAPP ? '<a class="vp-wa" href="https://wa.me/' + VP.WHATSAPP + '">💬 হোয়াটসঅ্যাপ</a>' : '') + '</div>';
  var nav = document.createElement("nav");
  nav.className = "vp-nav"; nav.setAttribute("aria-label", "পাতাগুলো");
  nav.innerHTML = "<ul>" + PAGES.map(function (p) {
    return '<li><a href="' + p[0] + '"' + (p[1] === cur ? ' aria-current="page"' : '') + '><b>' + p[2] + '</b>' + p[3] + '</a></li>';
  }).join("") + "</ul>";
  var n = daysTo(PH[0].vote), s = daysTo(PH[0].sym);
  var strip = document.createElement("a");
  strip.className = "vp-strip"; strip.href = "khujun.html";
  strip.textContent = n > 0 ? ("🗳️ ১ম ধাপের ভোট " + bdate(PH[0].vote) + " — আর " + bn(n) + " দিন" + (s > 0 ? " · প্রতীক বরাদ্দ " + bn(s) + " দিন পর" : "") + " ›") : "🗳️ আপনার ইউনিয়নের ভোট কবে? এখানে খুঁজুন ›";
  document.body.prepend(top, nav, strip);
  var ai = nav.querySelector('[aria-current="page"]'), ul = nav.querySelector("ul"); if (ai) requestAnimationFrame(function () { ul.scrollLeft = ai.offsetLeft - (ul.clientWidth - ai.offsetWidth) / 2; });

  var foot = document.createElement("footer");
  foot.innerHTML = '<div class="brand">' + LOGO.replace('<svg', '<svg width="40" height="40"') + 'ভোট প্রচার</div>' +
    '<p>প্রার্থীদের জন্য ফেসবুক প্রচার ভিডিও ও ফ্রি নির্বাচনী তথ্য</p>' +
    (VP.PHONE ? '<p>মোবাইল / হোয়াটসঅ্যাপ: <a href="tel:' + VP.PHONE + '">' + bn(VP.PHONE) + '</a></p>' : '') +
    '<p style="font-size:15px;opacity:.85">এই সাইটের নির্বাচনী তথ্য সংবাদমাধ্যমে প্রকাশিত নির্বাচন কমিশনের সিদ্ধান্ত থেকে নেওয়া। চূড়ান্ত তথ্যের জন্য রিটার্নিং অফিসার বা <a href="https://www.ecs.gov.bd/" target="_blank" rel="noopener">নির্বাচন কমিশন</a> দেখুন।</p>';
  var dock = document.createElement("nav");
  dock.className = "dock"; dock.setAttribute("aria-label", "দ্রুত লিংক");
  var home = cur === "home" ? "" : "index.html";
  dock.innerHTML = '<a class="d1" href="' + home + '#demo">নমুনা দেখুন</a><a class="d2" href="' + home + '#order">অর্ডার করুন</a>';
  var anchor = document.getElementById("vp-end");
  if (anchor) anchor.before(foot, dock); else document.body.append(foot, dock);
})();
