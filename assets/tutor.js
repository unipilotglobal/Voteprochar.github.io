/* ভোট প্রচার — the "how to" film on a page: a closed card with a picture; a tap opens the film, and every chapter can be opened by itself. */
(function () {
  var bn = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; }); }, tm = function (s) { return bn(Math.floor(s / 60)) + ":" + bn(String(Math.floor(s % 60)).padStart(2, "0")); };
  var CSS = ".tut{border:2px solid #c81e32;border-radius:14px;background:#fff;overflow:hidden;margin-top:12px;scroll-margin-top:80px}.tut .o{display:flex;align-items:center;gap:14px;width:100%;border:0;background:#fff5f6;padding:10px 12px;font:inherit;color:#111;text-align:left;cursor:pointer;min-height:76px}" +
    ".tut .o span.p{position:relative;flex:none;width:58px;height:74px;border-radius:8px;overflow:hidden;background:#006a4e}.tut .o img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}.tut .o i{position:absolute;inset:0;display:grid;place-items:center}.tut .o i::before{content:'';width:34px;height:34px;border-radius:50%;background:#c81e32;box-shadow:0 0 0 3px #fff}.tut .o i::after{content:'';position:absolute;border:8px solid transparent;border-left:13px solid #fff;margin-left:13px}" +
    ".tut .o b{display:block;font-size:19px;line-height:1.3}.tut .o small{display:block;font-size:15px;line-height:1.4;color:#46534d}.tut .w{padding:10px 12px 14px;display:grid;gap:10px}.tut .w[hidden]{display:none}.tut video{width:100%;max-width:380px;max-height:72vh;margin:0 auto;display:block;border-radius:10px;background:#000}" +
    ".tut .c{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.tut .c button,.tutb{font:inherit;font-size:16px;font-weight:700;min-height:44px;border:2px solid #c81e32;border-radius:22px;background:#fff;color:#a5152a;padding:4px 14px;cursor:pointer}.tut .c button.on{background:#c81e32;color:#fff}.tutb{justify-self:start}.tutr{display:flex;flex-wrap:wrap;gap:10px;align-items:center}";
  VP.tutor = function (el, o) {
    if (!el) return null; if (!document.getElementById("tut-css")) { var st = document.createElement("style"); st.id = "tut-css"; st.textContent = CSS; document.head.append(st); }
    el.className = "tut"; el.hidden = false;
    el.innerHTML = '<button type="button" class="o" aria-expanded="false"><span class="p"><img alt="" src="' + o.p + '" loading="lazy"><i></i></span><span><b>' + o.t + "</b><small>" + o.s + " · " + tm(o.d) + ' মিনিট</small></span></button><div class="w" hidden></div>';
    var w = el.querySelector(".w"), b = el.querySelector(".o"), v = null;
    function open(i) {
      el.hidden = false;
      if (!v) {
        w.innerHTML = '<video controls playsinline preload="metadata" poster="' + o.p + '" src="' + o.v + '"></video><div class="c" role="group" aria-label="কোন অংশ দেখবেন">' + o.ch.map(function (c, k) { return '<button type="button" data-k="' + k + '">' + c[1] + "</button>"; }).join("") + "</div>";
        v = w.querySelector("video"); var B = w.querySelectorAll(".c button");
        v.addEventListener("timeupdate", function () { var k = 0; o.ch.forEach(function (c, j) { if (v.currentTime >= c[0] - .1) k = j; }); B.forEach(function (x, j) { x.classList.toggle("on", j === k); }); });
        w.querySelector(".c").addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) go(+x.dataset.k); });
      }
      w.hidden = false; b.setAttribute("aria-expanded", "true"); go(i || 0);
    }
    function go(i) { var t = o.ch[i][0], f = function () { v.currentTime = t; v.play().catch(function () {}); }; if (v.readyState) f(); else { v.addEventListener("loadedmetadata", f, { once: true }); v.load(); } el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    b.addEventListener("click", function () { if (w.hidden) open(0); else { w.hidden = true; b.setAttribute("aria-expanded", "false"); if (v) v.pause(); } });
    return { open: open, tuck: function (x) { if (w.hidden) el.hidden = x; }, button: function (i, t) { var x = document.createElement("button"); x.type = "button"; x.className = "tutb"; x.textContent = t || "▶ ভিডিওতে দেখুন"; x.addEventListener("click", function () { open(i); }); return x; } };
  };
})();
