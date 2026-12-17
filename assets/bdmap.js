/* Vote Prochar — Bangladesh district map (SVG, no library)
   VPMap.mount(el, {mode:"home"|"search", onPick:fn(district)}) */
(function () {
  var PHC = ["#d9263a", "#e9ad1f", "#1f8a70", "#2f6fb0", "#7a4fb5"]; // phase 1..5
  var PHN = ["১ম", "২য়", "৩য়", "৪র্থ", "৫ম"];
  var cache = {};
  function getJSON(u) { return cache[u] || (cache[u] = fetch(u).then(function (r) { return r.json(); })); }
  function el(t, a) { var e = document.createElementNS("http://www.w3.org/2000/svg", t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function first(st) { if (!st) return -1; for (var i = 0; i < 5; i++) if (st[i]) return i; return -1; }

  function mount(box, o) {
    o = o || {};
    var clients = (window.VP && VP.CLIENTS) || [];
    box.classList.add("bdmap");
    box.innerHTML =
      '<div class="bm-wrap"><div class="bm-svg"></div>' +
      '<div class="bm-side"><div class="bm-info" aria-live="polite"><b>একটি জেলায় চাপ দিন</b><span>কোন ধাপে কতটি ইউনিয়নে ভোট — সঙ্গে সঙ্গে দেখুন।</span></div>' +
      '<div class="bm-leg"></div></div></div>';
    Promise.all([getJSON("data/bdmap.json"), getJSON("data/dstats.json")]).then(function (res) {
      var M = res[0], S = res[1].d, TOT = res[1].tot, svg = el("svg", { viewBox: "-10 -10 620 850", role: "img", "aria-label": "বাংলাদেশের জেলা মানচিত্র" });
      var gD = el("g", {}), gP = el("g", {}), cur = null, byName = {};
      M.forEach(function (d) {
        var st = S[d[0]], f = first(st);
        var p = el("path", { d: d[1], fill: "#0b6b4f", "fill-opacity": ".14", stroke: "#fff", "stroke-width": "1.2", tabindex: "0", role: "button", "aria-label": d[0] + " জেলা" });
        p.addEventListener("click", function () { pick(d[0]); });
        p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(d[0]); } });
        gD.append(p); byName[d[0]] = { p: p, d: d };
        var isC = clients.indexOf(d[0]) >= 0;
        if (isC) {
          var g = el("g", { transform: "translate(" + d[2] + "," + d[3] + ")", class: "bm-pin" });
          g.append(el("path", { d: "M0 0c-7-9-11-14-11-19a11 11 0 0 1 22 0c0 5-4 10-11 19z", fill: "#0a3d2e", stroke: "#fff", "stroke-width": "1.6" }));
          g.append(el("circle", { cx: 0, cy: -19, r: 4.2, fill: "#f6c445" }));
          g.addEventListener("click", function () { pick(d[0]); });
          gP.append(g);
        }
      });
      svg.append(gD, gP);
      box.querySelector(".bm-svg").append(svg);

      var lg = '<p class="bm-h">কোন ধাপ কোন জেলায়? একটি ধাপে চাপ দিন</p>';
      for (var i = 0; i < 5; i++) lg += '<button type="button" data-p="' + i + '"><i style="background:' + PHC[i] + '"></i>' + PHN[i] + ' ধাপ · ' + bdate(PH[i].vote) + ' · ' + bn(TOT[i]) + 'টি ইউপি</button>';
      lg += '<span class="pin"><svg viewBox="-12 -32 24 34" width="16" height="22"><path d="M0 0c-7-9-11-14-11-19a11 11 0 0 1 22 0c0 5-4 10-11 19z" fill="#0a3d2e"/><circle cx="0" cy="-19" r="4.2" fill="#f6c445"/></svg>আমাদের ভিডিও নিয়েছেন এমন প্রার্থীর জেলা · ' + bn(clients.length) + 'টি</span>';
      box.querySelector(".bm-leg").innerHTML = lg;
      var curP = -1;
      box.querySelectorAll(".bm-leg button").forEach(function (b) {
        b.addEventListener("click", function () {
          var k = +b.dataset.p; curP = curP === k ? -1 : k;
          box.querySelectorAll(".bm-leg button").forEach(function (x) { x.setAttribute("aria-pressed", +x.dataset.p === curP ? "true" : "false"); });
          M.forEach(function (d) {
            var st = S[d[0]] || [], v = curP < 0 ? 0 : (st[curP] || 0), p = byName[d[0]].p;
            p.setAttribute("fill", curP < 0 ? "#0b6b4f" : v ? PHC[curP] : "#dfe5e2");
            p.setAttribute("fill-opacity", curP < 0 ? ".14" : v ? String(Math.min(.9, .3 + v / 60)) : "1");
          });
        });
      });

      function pick(name) {
        var x = byName[name]; if (!x) return;
        if (cur) cur.p.classList.remove("on");
        cur = x; x.p.classList.add("on"); x.p.parentNode.append(x.p);
        var st = S[name] || [0, 0, 0, 0, 0, 0], h = '<b>' + esc(name) + ' জেলা</b>';
        if (clients.indexOf(name) >= 0) h += '<em>' + icon("star") + ' এই জেলার প্রার্থীরা আমাদের ভিডিও নিয়েছেন</em>';
        h += '<ul>';
        for (var i = 0; i < 5; i++) if (st[i]) h += '<li><i style="background:' + PHC[i] + '"></i><span>' + PHN[i] + ' ধাপ — ' + bn(st[i]) + 'টি ইউনিয়ন</span><b>' + bdate(PH[i].vote) + '</b></li>';
        if (st[5]) h += '<li><i style="background:#c9d3ce"></i><span>তারিখ এখনো ঘোষণা হয়নি — ' + bn(st[5]) + 'টি</span><b>—</b></li>';
        h += '</ul><a class="btn" href="khujun.html?district=' + encodeURIComponent(name) + '">' + icon("search") + ' এই জেলার সব ইউনিয়ন দেখুন</a>';
        box.querySelector(".bm-info").innerHTML = h;
        if (o.onPick) o.onPick(name);
      }
      box.pick = pick;
      if (o.start) pick(o.start);
    });
  }
  window.VPMap = { mount: mount, PHC: PHC, PHN: PHN };
})();
