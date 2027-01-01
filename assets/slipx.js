/* ভোট প্রচার — markup of the twenty newer voter slip designs (styles: assets/slipx.css). slip.html hands over the ready pieces. */
(function () {
  "use strict";
  var LIST = [
    ["right", "ডানে মার্কা"], ["port", "বড় ছবি"], ["arrow", "তীর"], ["bold", "বড় লেখা"], ["water", "জলছাপ"], ["tall", "লম্বা পোস্টার"], ["tower", "লম্বা কার্ড"], ["cells", "ছক"],
    ["wave", "ঢেউ"], ["arch", "গম্বুজ"], ["slash", "কোনাকুনি"], ["mark", "বড় মার্কা"], ["vno", "বড় ভোটার নম্বর"], ["ribbon", "ফিতা"],
    ["night", "কালো-সাদা"], ["side", "পাশের পট্টি"], ["frame", "সনদ"], ["nakshi", "নকশি"], ["sun", "রশ্মি"], ["list", "খাতা (কম কালি)"]
  ];
  var bg = function (x) { return '<svg class="bg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + x + "</svg>"; };
  var W1 = bg('<path d="M0 0H100V72C74 106 42 62 0 98Z" fill="#8c8c8c"/><path d="M0 0H100V60C74 92 42 54 0 84Z"/><path d="M0 77C42 47 74 85 100 53" fill="none" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>'),
    W2 = bg('<path d="M0 100H100V2C62 40 34 -6 0 22Z" fill="#8c8c8c"/><path d="M0 100H100V20C62 52 34 10 0 38Z"/>'),
    AR = bg('<path d="M0 0H100V52Q50 148 0 52Z" fill="#8c8c8c"/><path d="M0 0H100V42Q50 136 0 42Z"/>'),
    SL = bg('<path d="M0 0H74L63 100H0Z"/><path d="M76 0h1.800L66.800 100H65z"/>'.replace("1.800", "1.8").replace("66.800", "66.8")),
    RB = bg('<path d="M0 12H9V100H0L4 56Z" fill="#666"/><path d="M100 12H91V100H100L96 56Z" fill="#666"/><path d="M5 0H95V88H5Z"/>'),
    SUN = (function () { var d = ""; for (var i = 0; i < 24; i++) { var a = i * Math.PI / 12, b = a + Math.PI / 30, p = function (t) { return (50 + 90 * Math.cos(t)).toFixed(1) + " " + (50 + 150 * Math.sin(t)).toFixed(1); }; d += "M50 50L" + p(a) + "L" + p(b) + "Z"; } return bg('<path d="' + d + '" fill="#bdbdbd"/>'); })();
  var vis = function (v) { return String(v).replace(/[\u0981-\u0983\u09BC-\u09CD\u09D7]/g, "").length; };
  /* p: { cls, elec, name, nameK, post, sym, sy, pb, np, qq, slogan, pp, sn, vno, L, R, esc, pr } — L and R are [label, value] lines */
  function html(ds, p) {
    // the ward number is short: it stands beside the serial number
    var wd = ds !== "vno" && p.R.filter(function (x) { return x[0] === "ওয়ার্ড"; })[0], R = wd ? p.R.filter(function (x) { return x !== wd; }) : p.R;
    var line = function (x) {
      if (wd && x[0] === "ক্রমিক নং") return '<div class="xl nw wd"><span><b>' + x[0] + ':</b> <strong class="hl">' + p.esc(x[1]) + "</strong></span><span" + p.pr(wd[0]) + "><b>" + wd[0] + ":</b> " + p.esc(wd[1]) + "</span></div>";
      var k = x[0], c = k === "ভোটার নং" ? " vn nw" : k === "নাম" ? " nm" : k === "ক্রমিক নং" || k === "ভোটের তারিখ" ? " nw" : vis(k) + vis(x[1]) < 11 ? " s" : "";
      return '<div class="xl' + c + '"' + p.pr(k) + "><b>" + k + ":</b> " + (k === "ভোটার নং" || k === "ক্রমিক নং" ? '<strong class="hl">' + p.esc(x[1]) + "</strong>" : "<span>" + p.esc(x[1]) + "</span>") + "</div>";
    };
    var box = function (l, c) { return '<div class="bx' + (c || "") + '">' + l.map(line).join("") + "</div>"; };
    // two columns for the short lines; a long address or centre gets the whole width under them, so it stays on one line
    var two = function (c, skip) {
      var f = function (l) { return skip ? l.filter(function (x) { return skip.indexOf(x[0]) < 0; }) : l; }, far = function (x) { return ["ক্রমিক নং", "ভোটার নং", "ভোটের তারিখ"].indexOf(x[0]) < 0 && vis(x[0]) + vis(x[1]) > (p.qq ? 19 : 23); };
      var A = f(p.L), B = f(R), F = A.concat(B).filter(far), no = function (x) { return !far(x); }, rows = function (l) { return l.reduce(function (n, x) { return n + (vis(x[0]) + vis(x[1]) < 11 && x[0] !== "নাম" ? .5 : 1); }, 0); }; A = A.filter(no); B = B.filter(no);
      while (A.length > 2 && rows(A) > rows(B) + 1 && ["ক্রমিক নং", "ভোটার নং", "নাম"].indexOf(A[A.length - 1][0]) < 0) B.unshift(A.pop());
      return '<div class="bb' + (p.qq ? " hq" : "") + '">' + box(A, c) + box(B, c) + p.qq + (F.length ? box(F, (c || "") + " fw") : "") + "</div>";
    };
    var one = function (skip) { return '<div class="bb' + (p.qq ? " hq" : "") + '">' + box(p.L.concat(R)) + p.qq + "</div>"; };
    var tp = '<small>' + p.elec + "</small><b>ভোটার স্লিপ</b>", mk = p.sym + " মার্কা", vote = p.sym + " মার্কায় ভোট দিন";
    var foot = '<span class="one">' + (p.slogan || vote) + "</span>", pp = '<div class="pp">' + p.pp + "</div>";
    var cd = function (pill) { return '<div class="xcd' + p.np + '">' + p.pb + '<div class="cn"><b>' + p.name + "</b><i>" + p.post + '</i><span class="pl">' + (pill || mk) + "</span></div>" + p.sy + "</div>"; };
    var strip = '<div class="xcd' + p.np + '">' + p.sy + '<div class="cn"><b>' + vote + "</b><i>" + p.name + ", " + p.post + "</i></div>" + p.pb + "</div>";
    var o = "", ph = p.ph ? '<div class="big">' + p.ph + "</div>" : "", band = '<div class="vt"><b>' + vote + "</b></div>", all = p.L.concat(R);
    if (ds === "right") o = '<div class="lft"><div class="tp"><small>' + p.elec + '</small></div><div class="hd4"><span class="sk">' + p.post + "</span><b>" + p.name + "</b></div>" + box(all) + pp + '</div><div class="cl">' + (p.pb || '<b class="t0">ভোটার<br>স্লিপ</b>') + p.sy + "<b>" + p.sym + "<br>মার্কায় ভোট দিন</b>" + p.qq + "</div>";
    else if (ds === "port") o = '<div class="cl">' + (ph || '<div class="big s">' + p.sy + "</div>") + '<div class="cp2"><b>' + p.name + "</b><i>" + p.post + '</i></div></div><div class="rt"><div class="tp"><small>' + p.elec + '</small></div><div class="mr">' + (ph ? p.sy : "") + "<b>" + p.sym + " মার্কায়<br>ভোট দিন</b>" + p.qq + "</div>" + box(all) + pp + "</div>";
    else if (ds === "arrow") o = '<div class="tp"><small>' + p.elec + '</small></div><div class="xcd' + p.np + '">' + p.pb + '<div class="ar">' + bg('<path d="M0 12H74V0L100 50L74 100V88H0Z"/>') + "<span>" + p.sym + "<br>মার্কায় ভোট দিন</span></div>" + p.sy + '</div><div class="vt"><b>' + p.name + "</b> <i>" + p.post + "</i></div>" + two() + (p.slogan ? '<div class="fo xt">' + foot + "</div>" : "") + pp;
    else if (ds === "bold") o = '<div class="tp"><small>ভোটার স্লিপ · ' + p.elec + '</small></div><div class="xcd' + p.np + '">' + p.sy + '<div class="cn"><b>' + p.sym + "</b><i>মার্কায় ভোট দিন</i></div>" + p.pb + '</div><div class="vt"><b>' + p.name + "</b> <i>" + p.post + "</i></div>" + two() + pp;
    else if (ds === "water") o = '<div class="wm">' + p.sy + '</div><div class="xcd' + p.np + '"><div class="cn"><small>' + p.elec + "</small><b>" + p.name + "</b><i>" + p.post + "</i></div>" + p.pb + "</div>" + two() + band + pp;
    else if (ds === "cells") o = '<div class="xcd' + p.np + '">' + p.sy + '<div class="cn"><small>ভোটার স্লিপ · ' + p.elec + "</small><b>" + p.name + "</b><i>" + p.post + " · <strong>" + vote + "</strong></i></div>" + p.pb + '</div><div class="gr' + (p.qq ? " hq" : "") + '"><div class="gi">' + p.L.concat(p.R).map(function (x) { var k = x[0], n = k === "ক্রমিক নং" ? 3 : k === "ভোটার নং" ? 5 : k === "ওয়ার্ড" || k === "এলাকা" || k === "ভোটের তারিখ" ? 4 : k === "ঠিকানা" || k === "কেন্দ্র" ? 8 : 6; return '<div class="ce c' + n + '"' + p.pr(k) + "><b>" + k + "</b><span" + (k === "ক্রমিক নং" || k === "ভোটার নং" ? ' class="hl"' : "") + ">" + p.esc(x[1]) + "</span></div>"; }).join("") + "</div>" + p.qq + "</div>" + pp;
    else if (ds === "tall") o = '<div class="tp"><span class="pl">ভোটার স্লিপ</span><small>' + p.elec + '</small></div><div class="nmt"><b>' + p.name + "</b><i>" + p.post + '</i></div><div class="duo">' + ph + p.sy + "</div>" + band + one() + pp;
    else if (ds === "tower") o = '<div class="dk"><small>' + p.elec + '</small><div class="rg1">' + p.sy + "</div><b>" + p.sym + '</b><i>মার্কায় ভোট দিন</i></div><div class="who">' + p.pb + "<div><b>" + p.name + "</b><i>" + p.post + "</i></div></div>" + one() + pp;
    else if (ds === "wave") o = '<div class="tp">' + W1 + tp + "</div>" + cd() + two(" bul") + '<div class="fo xt">' + W2 + foot + "</div>" + pp;
    else if (ds === "arch") o = '<div class="tp">' + AR + tp + "</div>" + cd(vote) + two() + '<div class="fo xt">' + foot + "</div>" + pp;
    else if (ds === "slash") o = '<div class="pn">' + SL + '<div class="tx"><small>' + p.elec + "</small><b>" + p.name + "</b><i>" + p.post + "</i></div>" + p.sy + "</div>" + '<div class="mv"><b>' + vote + "</b><span>ভোটার স্লিপ</span></div>" + two() + pp;
    else if (ds === "mark") o = '<div class="rw"><div class="mk1">' + p.sy + '<div class="cp1"><b>' + p.sym + "</b>মার্কায় ভোট দিন</div></div>" + '<div class="rt"><div class="hd3"><div><b>' + p.name + "</b><i>" + p.post + "</i></div>" + p.pb + "</div>" + one() + "</div></div>" + pp;
    else if (ds === "vno") {
      var dg = String(p.vno || "").replace(/\s/g, "");
      o = '<div class="tb1"><b>ভোটার স্লিপ</b><span>ক্রমিক নং: ' + p.esc(p.sn) + "</span></div>" + (dg ? '<div class="dg"><b>ভোটার নং</b><p>' + dg.split("").map(function (d) { return "<i>" + p.esc(d) + "</i>"; }).join("") + "</p></div>" : "") + two("", ["ক্রমিক নং", dg ? "ভোটার নং" : ""]) + strip + pp;
    }
    else if (ds === "ribbon") o = '<div class="xcd' + p.np + '">' + p.pb + '<div class="cn"><i>' + p.elec + "</i><b>ভোটার স্লিপ</b><i>" + p.post + "</i></div>" + p.sy + '</div><div class="rb">' + RB + "<span>" + p.name + " — " + mk + "</span></div>" + two() + '<div class="fo xt">' + foot + "</div>" + pp;
    else if (ds === "night") o = '<div class="dk"><div class="tp"><b>ভোটার স্লিপ</b> <small>· ' + p.elec + "</small></div>" + cd(vote) + "</div>" + two() + '<div class="fo xt">' + foot + "</div>" + pp;
    else if (ds === "side") o = '<div class="cl">' + p.sy + "<b>" + p.sym + "<br>মার্কায়<br>ভোট দিন</b>" + p.pb + '</div><div class="rt"><div class="hd2"><small>ভোটার স্লিপ · ' + p.elec + "</small><b>" + p.name + "</b><i>" + p.post + "</i></div>" + one() + pp + "</div>";
    else if (ds === "frame") o = '<span class="k k1"></span><span class="k k2"></span><span class="k k3"></span><span class="k k4"></span><div class="in"><div class="tp"><small>' + p.elec + "</small><u></u><b>ভোটার স্লিপ</b><u></u></div>" + cd(vote) + two() + '<div class="fo xt">' + foot + "</div>" + pp + "</div>";
    else if (ds === "nakshi") o = '<div class="nk"></div><div class="tp"><b>ভোটার স্লিপ</b></div>' + cd(vote) + two() + '<div class="fo xt">' + foot + "</div>" + pp + '<div class="nk"></div>';
    else if (ds === "sun") o = '<div class="xcd">' + SUN + '<div class="lf"><b>' + p.name + "</b><span>" + p.post + "</span></div>" + p.sy + '<div class="rg"><b>ভোটার স্লিপ</b>' + (p.pb || "<small>" + p.elec + "</small>") + '</div></div><div class="vt">' + vote + "</div>" + two() + pp;
    else o = '<div class="tp"><b>ভোটার স্লিপ</b><small>' + p.elec + "</small></div>" + two() + strip + pp;
    return '<div class="' + p.cls + '">' + o + "</div>";
  }
  window.SLIPX = { tall: ["tall", "tower"], list: LIST, html: html };
})();
