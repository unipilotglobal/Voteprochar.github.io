/* Vote Prochar — poster, leaflet, cover, frame and festoon templates drawn on canvas.
   PK.draw(canvas, kind, index, data, scale) */
(function () {
  var F = {
    d: '"Anek Bangla","Noto Sans Bengali",sans-serif',      // display
    s: '"Tiro Bangla","Noto Serif Bengali",serif',          // classic serif
    b: '"Noto Sans Bengali","Anek Bangla",sans-serif',      // body
    g: '"Galada","Anek Bangla",cursive'                     // decorative
  };
  var BD = null;
  function bdPath() { if (!BD && window.BDPATH) BD = new Path2D(window.BDPATH); return BD; }

  /* ---------- helpers ---------- */
  function font(w, size, fam) { return w + " " + Math.round(size) + "px " + fam; }
  function fit(c, t, w, size, fam, maxW, min) {
    size = size; min = min || size * 0.45;
    c.font = font(w, size, fam);
    while (c.measureText(t).width > maxW && size > min) { size -= 2; c.font = font(w, size, fam); }
    return size;
  }
  function T(c, t, x, y, o) {
    o = o || {};
    var size = o.maxW ? fit(c, t, o.w || 700, o.size, o.f || F.d, o.maxW, o.min) : o.size;
    c.font = font(o.w || 700, size, o.f || F.d);
    c.textAlign = o.a || "left"; c.textBaseline = o.bl || "alphabetic";
    if (o.shadow) { c.save(); c.shadowColor = o.shadow; c.shadowBlur = o.sb || size * 0.25; c.shadowOffsetY = size * 0.06; }
    if (o.stroke) { c.lineJoin = "round"; c.lineWidth = o.sw || size * 0.14; c.strokeStyle = o.stroke; c.strokeText(t, x, y); }
    c.fillStyle = o.c || "#fff"; c.fillText(t, x, y);
    if ((o.w || 700) >= 900 && /Kalpurush|SolaimanLipi/.test(o.f || F.d)) { c.lineJoin = "round"; c.lineWidth = size * 0.045; c.strokeStyle = o.c || "#fff"; c.strokeText(t, x, y); }
    if (o.shadow) c.restore();
    return size;
  }
  function wrap(c, t, x, y, maxW, lh, o) {
    o = o || {}; c.font = font(o.w || 500, o.size, o.f || F.b); c.fillStyle = o.c || "#222"; c.textAlign = o.a || "left"; c.textBaseline = "alphabetic";
    var words = String(t).split(/\s+/), line = "", n = 0, maxL = o.maxLines || 99;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (c.measureText(test).width > maxW && line) {
        n++; if (n >= maxL) { c.fillText(line + "…", x, y); return y + lh; }
        c.fillText(line, x, y); y += lh; line = words[i];
      } else line = test;
    }
    if (line) { c.fillText(line, x, y); y += lh; }
    return y;
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function lin(c, x0, y0, x1, y1, stops) { var g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); }); return g; }
  function rad(c, x, y, r, a, b) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function bg(c, W, H, fill) { c.fillStyle = fill; c.fillRect(0, 0, W, H); }
  function map(c, x, y, w, color, alpha) {
    var p = bdPath(); if (!p) return; var s = w / 600;
    c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(s, s); c.fillStyle = color; c.fill(p); c.restore();
  }
  function stripes(c, W, H, color, gap, alpha) {
    c.save(); c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = gap * 0.18;
    for (var i = -H; i < W; i += gap) { c.beginPath(); c.moveTo(i, H); c.lineTo(i + H, 0); c.stroke(); }
    c.restore();
  }
  function rings(c, x, y, r0, step, n, color, alpha, lw) {
    c.save(); c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = lw;
    for (var i = 0; i < n; i++) { c.beginPath(); c.arc(x, y, r0 + i * step, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }
  function dots(c, W, H, color, gap, r, alpha) {
    c.save(); c.globalAlpha = alpha; c.fillStyle = color;
    for (var y = gap / 2; y < H; y += gap) for (var x = gap / 2; x < W; x += gap) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    c.restore();
  }
  function shapePath(c, sh, x, y, w, h) {
    if (sh === "circle") { c.beginPath(); c.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2); }
    else if (sh === "arch") { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
    else if (sh === "rounded") rr(c, x, y, w, h, Math.min(w, h) * 0.08);
    else { c.beginPath(); c.rect(x, y, w, h); }
  }
  /* candidate photo: cover-crop into a shape; a cut-out PNG is drawn whole (no crop) */
  function photo(c, d, sh, x, y, w, h, o) {
    o = o || {};
    c.save();
    if (o.ring) { shapePath(c, sh, x - o.ring, y - o.ring, w + o.ring * 2, h + o.ring * 2); c.fillStyle = o.ringC || "#fff"; c.fill(); }
    var im = d.photo;
    if (!im) {
      shapePath(c, sh, x, y, w, h); c.fillStyle = o.ph || "#d9e3de"; c.fill(); c.clip();
      c.fillStyle = o.phFg || "#9fb3a9";
      c.beginPath(); c.arc(x + w / 2, y + h * 0.4, w * 0.2, 0, 7); c.fill();
      c.beginPath(); c.ellipse(x + w / 2, y + h * 0.98, w * 0.38, h * 0.36, 0, Math.PI, 0); c.fill();
      c.restore(); return;
    }
    if (o.gray) c.filter = "grayscale(1) contrast(1.08)";
    if (d.cut && !o.forceCrop) {
      var s0 = Math.min(w / im.width, h / im.height) * (d.zoom || 1);
      var iw = im.width * s0, ih = im.height * s0;
      if (o.clipCut) { shapePath(c, sh, x, y, w, h); c.clip(); }
      c.drawImage(im, x + (w - iw) / 2 + (d.px || 0) * w, y + h - ih + (d.py || 0) * h, iw, ih);
    } else {
      shapePath(c, sh, x, y, w, h); c.clip();
      var s = Math.max(w / im.width, h / im.height) * (d.zoom || 1);
      var iw2 = im.width * s, ih2 = im.height * s;
      c.drawImage(im, x + (w - iw2) / 2 + (d.px || 0) * w, y + (h - ih2) * 0.25 + (d.py || 0) * h, iw2, ih2);
    }
    c.restore();
  }
  /* symbol badge: uploaded official picture, or the symbol's name in a bold disc */
  function symbol(c, d, cx, cy, r, o) {
    o = o || {};
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = o.ring || "#f6c445"; c.fill();
    c.beginPath(); c.arc(cx, cy, r * 0.88, 0, 7); c.fillStyle = o.bg || "#fff"; c.fill();
    var sim = simg(d, o.fg || "#0a3d2e");
    if (sim) {
      c.save(); c.beginPath(); c.arc(cx, cy, r * 0.84, 0, 7); c.clip();
      if (o.gray) c.filter = "grayscale(1)";
      var im = sim, s = Math.min(r * (d.symImg ? 1.45 : 1.2) / im.width, r * (d.symImg ? 1.45 : 1.2) / im.height);
      c.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s); c.restore();
    } else {
      T(c, "প্রতীক", cx, cy - r * 0.28, { size: r * 0.22, w: 600, c: o.fg2 || "#5b6b63", a: "center", f: F.b });
      T(c, d.sym || "প্রতীক", cx, cy + r * 0.2, { size: r * 0.44, w: 800, c: o.fg || "#0a3d2e", a: "center", maxW: r * 1.55, min: r * 0.2 });
    }
    c.restore();
  }
  function ballot(c, x, y, s, col) { // simple ballot box mark
    c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 7; c.lineJoin = "round";
    rr(c, 10, 45, 80, 50, 6); c.fill();
    c.fillStyle = "#fff"; c.fillRect(30, 52, 40, 6);
    c.fillStyle = col; c.beginPath(); c.moveTo(30, 40); c.lineTo(36, 6); c.lineTo(72, 12); c.lineTo(66, 40); c.closePath(); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.moveTo(42, 22); c.lineTo(50, 30); c.lineTo(62, 16); c.stroke();
    c.restore();
  }
  function check(c, x, y, s, col) { c.save(); c.strokeStyle = col; c.lineWidth = s * 0.18; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.35, y + s * 0.35); c.lineTo(x + s, y - s * 0.4); c.stroke(); c.restore(); }
  function ribbon(c, x, y, w, h, fill, tip) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w - (tip || h * 0.35), y + h / 2); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fillStyle = fill; c.fill();
  }
  function corner(c, x, y, s, col, rot) { // simple ornamental corner
    c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = col; c.lineWidth = s * 0.05; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, s); c.lineTo(0, 0); c.lineTo(s, 0); c.stroke();
    c.beginPath(); c.moveTo(s * 0.18, s * 0.7); c.lineTo(s * 0.18, s * 0.18); c.lineTo(s * 0.7, s * 0.18); c.stroke();
    c.beginPath(); c.arc(s * 0.18, s * 0.18, s * 0.07, 0, 7); c.fillStyle = col; c.fill();
    c.restore();
  }
  function frame4(c, W, H, m, s, col) { corner(c, m, m, s, col, 0); corner(c, W - m, m, s, col, Math.PI / 2); corner(c, W - m, H - m, s, col, Math.PI); corner(c, m, H - m, s, col, -Math.PI / 2); }

  var tintCache = {};
  function simg(d, col) {
    if (d.symImg) return d.symImg;
    var im = d.symDraw; if (!im) return null;
    col = col || "#111"; var k = (d.sym || "") + col;
    if (tintCache[k] && tintCache[k].src === im) return tintCache[k].c;
    var c = document.createElement("canvas"); c.width = 400; c.height = 400; var x = c.getContext("2d");
    x.drawImage(im, 0, 0, 400, 400);
    var px = x.getImageData(0, 0, 400, 400), q = px.data, h = col.replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    var R = parseInt(h.slice(0, 2), 16), Gc = parseInt(h.slice(2, 4), 16), B = parseInt(h.slice(4, 6), 16);
    for (var i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; var t = q[i] / 255; q[i] = R + (255 - R) * t; q[i + 1] = Gc + (255 - Gc) * t; q[i + 2] = B + (255 - B) * t; }
    x.putImageData(px, 0, 0);
    tintCache[k] = { src: im, c: c }; return c;
  }
  /* ---------- derived text ---------- */
  var BN = function (s) { return window.bn ? bn(s) : s; };
  function D(d) {
    var u = (d.union || "").trim(), un = u ? (/ইউনিয়ন/.test(u) ? u : u + " ইউনিয়ন") : "আপনার ইউনিয়ন";
    var post = d.post || "চেয়ারম্যান", ward = (d.ward || "").trim();
    var ph = window.PH && PH[d.phase || 0], dt = "";
    if (ph) { var p = ph.vote.split("-").map(Number), wd = ["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"][new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()]; dt = bdate(ph.vote) + " " + bn(p[0]) + ", " + wd; }
    var isM = post === "সাধারণ সদস্য", isW = post === "সংরক্ষিত নারী সদস্য";
    var wardNo = ward ? BN(ward) : (isM ? "০" : isW ? "০" : "");
    var wardLbl = isW ? "নং সংরক্ষিত ওয়ার্ডের" : "নং ওয়ার্ডের";
    var postPade = isM ? "মেম্বার পদে" : isW ? "সংরক্ষিত মহিলা সদস্য পদে" : "চেয়ারম্যান পদে";
    var unr = /ইউনিয়ন$/.test(un) ? un + "ের" : un + "-এর";
    var where = (isM || isW) && ward ? wardNo + " " + (isW ? "নং সংরক্ষিত ওয়ার্ডের" : "নং ওয়ার্ডের") : unr;
    var sym = d.sym || "প্রতীক";
    return {
      name: d.name || "আপনার নাম", nick: (d.nick || "").trim(), lineage: (d.lineage || "").trim(), toplabel: (d.toplabel || "").trim(), post: post, isM: isM, isW: isW, isC: !isM && !isW,
      postLine: (isM ? "মেম্বার" : isW ? "মহিলা সদস্য" : "চেয়ারম্যান") + " পদপ্রার্থী", postPade: postPade,
      wardNo: wardNo, wardLbl: wardLbl, hasWard: (isM || isW) && !!ward,
      un: un, place: ((isM || isW) && ward ? wardNo + " " + wardLbl.replace("ওয়ার্ডের", "ওয়ার্ড") + ", " : "") + un,
      top1: "আসন্ন " + un.replace(/ইউনিয়ন$/, "ইউনিয়ন") + " পরিষদ নির্বাচনে",
      area: [d.upazila ? d.upazila + " উপজেলা" : "", d.district ? d.district + " জেলা" : ""].filter(Boolean).join(", "),
      title: d.title || "সৎ, যোগ্য ও জনদরদি সমাজসেবক",
      sym: sym, markay: sym + " মার্কায়", symLine: sym + " মার্কায় ভোট দিন",
      appeal: "আপনার মূল্যবান ভোট দিয়ে " + where + " জনগণের সেবা করার সুযোগ দিন।",
      jayi: sym + " মার্কায় ভোট দিয়ে জয়যুক্ত করুন",
      slogan: d.slogan || "উন্নয়নের পথে, সবার সাথে", date: dt, dateShort: ph ? "ভোট " + bdate(ph.vote) : "",
      elec: "ইউনিয়ন পরিষদ নির্বাচন ২০২৭", phone: d.phone ? BN(d.phone) : "",
      prochare: d.prochare || ((isM || isW) && ward ? wardNo + " নং ওয়ার্ডের সর্বস্তরের জনগণ" : unr + " সর্বস্তরের জনগণ"),
      commits: (d.commits && d.commits.length ? d.commits : ["রাস্তাঘাট ও ড্রেনের উন্নয়ন", "ঘুষ ও দালালমুক্ত ইউনিয়ন পরিষদ", "সরকারি ভাতা সঠিক মানুষের হাতে", "যুবকদের কাজের সুযোগ", "নারী ও শিশুর নিরাপত্তা"]).slice(0, 6),
      bio: d.bio || "এলাকার সন্তান হিসেবে দীর্ঘদিন মানুষের পাশে আছি। আপনাদের দোয়া ও সমর্থন পেলে সৎ ও স্বচ্ছভাবে এলাকার উন্নয়নে কাজ করব।",
      printer: d.printer || "ছাপাখানার নাম, ঠিকানা ও তারিখ এখানে লিখুন"
    };
  }
  var H1 = '"Noto Serif Bengali","Anek Bangla",serif', H2 = '"Baloo Da 2","Anek Bangla",sans-serif';
  var FSTY = {
    poster: ['"SolaimanLipi","Noto Sans Bengali",sans-serif', '"SolaimanLipi","Noto Sans Bengali",sans-serif', '"SolaimanLipi","Noto Sans Bengali",sans-serif'],
    heavy: ['"Noto Sans Bengali","Hind Siliguri",sans-serif', '"Hind Siliguri","Noto Sans Bengali",sans-serif'],
    classic: ['"Noto Serif Bengali","Anek Bangla",serif', '"Baloo Da 2","Anek Bangla",sans-serif'],
    round: ['"Baloo Da 2","Anek Bangla",sans-serif', '"Baloo Da 2","Anek Bangla",sans-serif'],
    hand: ['"Galada","Baloo Da 2",cursive', '"Baloo Da 2","Anek Bangla",sans-serif'],
    modern: ['"Anek Bangla","Noto Sans Bengali",sans-serif', '"Anek Bangla","Noto Sans Bengali",sans-serif'],
    fun: ['"Atma","Baloo Da 2",sans-serif', '"Atma","Baloo Da 2",sans-serif']
  };

  /* big cut-out photo anchored at the bottom of a box (no frame), like printed election posters */
  function cutout(c, d, x, y, w, h, o) {
    o = o || {};
    if (!d.photo || !d.cut) return photo(c, d, o.fallback || "rounded", x + w * 0.06, y + h * 0.04, w * 0.88, h * 0.92, { gray: o.gray, ring: o.ring == null ? 8 : o.ring, ringC: o.ringC || "#fff", ph: o.ph, phFg: o.phFg });
    var im = d.photo, s = Math.min(w / im.width, h / im.height) * (d.zoom || 1);
    var iw = im.width * s, ih = im.height * s, ix = x + (w - iw) / 2 + (d.px || 0) * w, iy = y + h - ih + (d.py || 0) * h;
    c.save();
    if (o.clip) { c.beginPath(); c.rect(o.clip[0], o.clip[1], o.clip[2], o.clip[3]); c.clip(); }
    if (o.gray) c.filter = "grayscale(1) contrast(1.1)";
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = w * 0.03; }
    else { c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = w * 0.04; c.shadowOffsetY = w * 0.01; }
    c.drawImage(im, ix, iy, iw, ih);
    c.restore();
  }
  /* official-style symbol circle: picture (if uploaded) + "<name> মার্কায়" */
  function sym2(c, d, x, cx, cy, r, o) {
    o = o || {};
    var ink = o.ink || "#111", bg = o.bg || "#fff";
    c.save();
    if (o.ring !== false) { c.beginPath(); c.arc(cx, cy, r + (o.rw || r * 0.06), 0, Math.PI * 2); c.fillStyle = o.ring || ink; c.fill(); }
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = bg; c.fill();
    var sim = simg(d, ink);
    if (sim) {
      c.save(); c.beginPath(); c.arc(cx, cy, r * 0.96, 0, Math.PI * 2); c.clip();
      if (o.gray) c.filter = "grayscale(1)";
      var im = sim, s = Math.min(r * 1.3 / im.width, r * 0.95 / im.height);
      c.drawImage(im, cx - im.width * s / 2, cy - r * 0.72, im.width * s, im.height * s); c.restore();
      T(c, x.sym, cx, cy + r * 0.48, { size: r * 0.3, w: 800, f: H2, c: ink, a: "center", maxW: r * 1.6, min: r * 0.14 });
      T(c, "মার্কায়", cx, cy + r * 0.74, { size: r * 0.2, w: 700, f: H2, c: ink, a: "center" });
    } else {
      T(c, x.sym, cx, cy + r * 0.08, { size: r * 0.5, w: 800, f: H2, c: ink, a: "center", maxW: r * 1.6, min: r * 0.2 });
      T(c, "মার্কায়", cx, cy + r * 0.5, { size: r * 0.26, w: 700, f: H2, c: o.sub || ink, a: "center" });
    }
    c.restore();
  }
  /* "০৮ নং ওয়ার্ডের / মেম্বার পদে" block, or "চেয়ারম্যান পদে" */
  function postBlock(c, x, X, Y, o) {
    var col = o.c || "#fff", box = o.box || "#fff", boxT = o.boxT || "#111", size = o.size || 70, maxW = o.maxW || 500, a = o.a || "left";
    if (x.hasWard) {
      c.font = font(800, size * 1.25, H2); var nw = Math.max(c.measureText(x.wardNo).width + size * 0.4, size * 1.2);
      var bx = a === "right" ? X - maxW : X;
      rr(c, bx, Y - size * 1.12, nw, size * 1.36, 6); c.fillStyle = box; c.fill();
      T(c, x.wardNo, bx + nw / 2, Y + size * 0.04, { size: size * 1.2, w: 800, f: H2, c: boxT, a: "center" });
      T(c, x.wardLbl, bx + nw + size * 0.25, Y - size * 0.05, { size: size * 0.72, w: 700, f: H1, c: col, maxW: maxW - nw - size * 0.3 });
      T(c, x.postPade, a === "right" ? X : X, Y + size * 1.15, { size: size * 1.05, w: 900, f: H1, c: col, a: a, maxW: maxW });
      return Y + size * 1.4;
    }
    T(c, x.postPade, X, Y, { size: size * 1.15, w: 900, f: H1, c: col, a: a, maxW: maxW });
    return Y + size * 0.4;
  }
  function brush(c, x0, y0, x1, y1, w, col, seed) { // rough brush stroke
    c.save(); c.strokeStyle = col; c.lineCap = "round";
    for (var k = 0; k < 9; k++) {
      var off = (k - 4) * w / 9, j = Math.sin(seed + k * 1.7) * w * 0.12;
      c.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(seed + k));
      c.lineWidth = w / 7 + Math.abs(Math.cos(k + seed)) * w / 9;
      c.beginPath(); c.moveTo(x0 + j, y0 + off); c.bezierCurveTo(x0 + (x1 - x0) * 0.35, y0 + off - w * 0.3 + j, x0 + (x1 - x0) * 0.7, y1 + off + w * 0.25, x1 - j * 2, y1 + off); c.stroke();
    }
    c.restore();
  }
  function poly(c, pts, fill) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); }
  function footer(c, W, H, x, o) {
    o = o || {}; var col = o.c || "#333", size = o.size || 24;
    T(c, "প্রচারে: " + x.prochare, o.left || 40, H - (o.bottom || 28), { size: size, w: 600, f: F.b, c: col, maxW: W * 0.5 - 50 });
    if (o.printer) T(c, "মুদ্রণে: " + x.printer, W - (o.left || 40), H - (o.bottom || 28), { size: size * 0.85, w: 500, f: F.b, c: col, a: "right", maxW: W * 0.48 });
  }

  /* =========================================================
     DIGITAL POSTERS 1080 x 1350 — in the style of Bangladeshi election posters
     ========================================================= */
  var POSTERS = [
  { n: "সাদা-কালো ডায়াগোনাল", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      poly(c, [0, 300, 560, 300, 820, 870, 0, 870], "#3a3a3a");
      poly(c, [620, 0, 760, 0, 1080, 560, 1080, 820], "#d9d9d9");
      poly(c, [860, 0, 1080, 0, 1080, 320], "#efefef");
      poly(c, [0, 1060, 220, 1060, 380, 1350, 0, 1350], "#4a4a4a");
      poly(c, [0, 1010, 120, 1010, 300, 1350, 160, 1350], "#e6e6e6");
      rr(c, 440, 70, 560, 50, 4); c.fillStyle = "#e9e9e9"; c.fill();
      T(c, x.title, 720, 106, { size: 28, w: 700, f: F.b, c: "#111", a: "center", maxW: 520 });
      T(c, "আসন্ন " + x.un, 60, 190, { size: 40, w: 500, f: F.b, c: "#111", maxW: 520 });
      T(c, "পরিষদ নির্বাচনে", 60, 250, { size: 54, w: 800, f: H2, c: "#111", maxW: 520 });
      cutout(c, d, 470, 250, 610, 640, { gray: true, clip: [0, 0, W, 870], fallback: "rect" });
      postBlock(c, x, 60, 470, { size: 64, maxW: 480, box: "#fff", boxT: "#111" });
      sym2(c, d, x, 200, 720, 125, { ring: "#111", gray: true });
      poly(c, [230, 870, 1080, 870, 1080, 1060, 330, 1060], "#111");
      T(c, x.name, 1030, 960, { size: 80, w: 800, f: H2, c: "#fff", a: "right", maxW: 700 });
      T(c, "-কে " + x.markay + " ভোট দিন", 1030, 1030, { size: 44, w: 700, f: F.b, c: "#fff", a: "right", maxW: 700 });
      wrap(c, x.appeal, 1030, 1130, 600, 48, { size: 36, w: 700, c: "#111", a: "right", maxLines: 3 });
      if (x.dateShort) T(c, x.dateShort, 1030, 1290, { size: 34, w: 800, f: H2, c: "#111", a: "right" });
      T(c, "প্রচারে: " + x.prochare, 1030, H - 22, { size: 22, w: 600, f: F.b, c: "#444", a: "right", maxW: 600 });
  } },
  { n: "সবুজ-লাল ডায়াগোনাল", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); dots(c, W, H, "#0b6b4f", 34, 1.6, .08);
      poly(c, [0, 280, 600, 280, 840, 900, 0, 900], "#0b6b4f");
      map(c, -60, 300, 520, "#fff", .07);
      poly(c, [640, 0, 800, 0, 1080, 520, 1080, 800], "#e9f5ef");
      poly(c, [0, 1080, 240, 1080, 400, 1350, 0, 1350], "#0b6b4f");
      poly(c, [0, 1030, 130, 1030, 320, 1350, 180, 1350], "#f6c445");
      T(c, x.top1, 60, 200, { size: 42, w: 700, f: F.b, c: "#0a3d2e", maxW: 560 });
      T(c, x.elec, 60, 250, { size: 28, w: 600, f: F.b, c: "#5b6b63", maxW: 560 });
      cutout(c, d, 460, 230, 620, 670, { clip: [0, 0, W, 900], fallback: "arch" });
      postBlock(c, x, 60, 480, { size: 64, maxW: 480, c: "#fff", box: "#f6c445", boxT: "#0a3d2e" });
      sym2(c, d, x, 200, 740, 125, { ring: "#f6c445", ink: "#0a3d2e" });
      poly(c, [250, 900, 1080, 900, 1080, 1090, 350, 1090], "#e8243a");
      T(c, x.name, 1030, 990, { size: 80, w: 800, f: H2, c: "#fff", a: "right", maxW: 680 });
      T(c, x.title, 1030, 1056, { size: 36, w: 600, f: F.b, c: "#ffe1e5", a: "right", maxW: 680 });
      wrap(c, x.appeal, 1030, 1150, 620, 42, { size: 31, w: 700, c: "#0a3d2e", a: "right", maxLines: 3 });
      if (x.dateShort) { rr(c, 700, 1260, 330, 60, 30); c.fillStyle = "#0b6b4f"; c.fill(); T(c, x.dateShort, 865, 1302, { size: 30, w: 700, f: F.b, c: "#fff", a: "center" }); }
  } },
  { n: "হলুদ-কালো পোস্টার", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.fillStyle = "#111"; c.fillRect(0, 0, W, 16);
      T(c, x.top1, W - 50, 90, { size: 36, w: 700, f: F.b, c: "#111", a: "right", maxW: 640 });
      T(c, x.area || x.elec, W - 50, 140, { size: 28, w: 500, f: F.b, c: "#444", a: "right", maxW: 640 });
      cutout(c, d, 0, 160, 600, 760, { fallback: "rounded" });
      var y = 300;
      if (x.hasWard) { rr(c, 640, y - 100, 160, 130, 8); c.fillStyle = "#111"; c.fill(); T(c, x.wardNo, 720, y + 4, { size: 110, w: 800, f: H2, c: "#ffd400", a: "center", maxW: 150 }); T(c, x.wardLbl.replace("নং ", ""), 820, y - 10, { size: 52, w: 800, f: H1, c: "#111", maxW: 220 }); y += 110; }
      rr(c, 640, y - 60, 390, 84, 10); c.fillStyle = "#ffd400"; c.fill();
      T(c, x.postLine, 835, y, { size: 44, w: 800, f: H2, c: "#111", a: "center", maxW: 360 });
      wrap(c, x.title, 640, y + 80, 400, 46, { size: 34, w: 600, c: "#333", maxLines: 3 });
      sym2(c, d, x, 860, 720, 150, { ring: "#111" });
      c.fillStyle = "#111"; c.fillRect(0, 920, W, 230);
      T(c, x.markay, 540, 990, { size: 50, w: 800, f: H2, c: "#ffd400", a: "center", maxW: 900 });
      T(c, x.name + " -কে", 540, 1100, { size: 100, w: 900, f: H1, c: "#fff", a: "center", maxW: 1000 });
      wrap(c, x.appeal, 540, 1215, 960, 48, { size: 36, w: 700, c: "#111", a: "center", maxLines: 2 });
      c.fillStyle = "#ffd400"; c.fillRect(0, H - 60, W, 60);
      T(c, x.dateShort ? x.dateShort + " · " + x.elec : x.elec, 540, H - 20, { size: 30, w: 700, f: F.b, c: "#111", a: "center", maxW: 1000 });
  } },
  { n: "লাল সূর্য", f: function (c, W, H, d, x) {
      bg(c, W, H, lin(c, 0, 0, 0, H, ["#0b7a57", "#04432f"]));
      map(c, 540, 300, 560, "#000", .1); stripes(c, W, H, "#fff", 40, .03);
      T(c, x.top1, 540, 90, { size: 40, w: 700, f: F.b, c: "#fff", a: "center", maxW: 980 });
      c.beginPath(); c.arc(540, 520, 330, 0, Math.PI * 2); c.fillStyle = "#e8243a"; c.fill();
      rings(c, 540, 520, 350, 30, 4, "#fff", .1, 2);
      cutout(c, d, 190, 160, 700, 760, { clip: [0, 0, W, 900], fallback: "circle" });
      c.fillStyle = "#fff"; c.fillRect(0, 900, W, 450);
      poly(c, [0, 900, W, 900, W, 920, 0, 940], "#f6c445");
      T(c, x.name, 60, 1025, { size: 86, w: 900, f: H1, c: "#0a3d2e", maxW: 680 });
      T(c, x.postLine + " · " + x.place, 60, 1090, { size: 36, w: 700, f: F.b, c: "#e8243a", maxW: 680 });
      wrap(c, x.appeal, 60, 1160, 660, 46, { size: 34, w: 600, c: "#14231c", maxLines: 2 });
      T(c, x.slogan, 60, 1290, { size: 38, w: 400, f: F.g, c: "#0b6b4f", maxW: 660 });
      sym2(c, d, x, 900, 1110, 135, { ring: "#0b6b4f", ink: "#0a3d2e" });
      if (x.dateShort) T(c, x.dateShort, 900, 1300, { size: 30, w: 700, f: F.b, c: "#e8243a", a: "center" });
  } },
  { n: "ব্রাশ স্ট্রোক", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fbfaf4");
      brush(c, -40, 250, 1120, 170, 200, "#0b6b4f", 1);
      brush(c, -40, 980, 1120, 900, 170, "#e8243a", 3);
      cutout(c, d, 470, 150, 610, 760, { fallback: "arch" });
      T(c, x.top1, 50, 80, { size: 34, w: 700, f: F.b, c: "#0a3d2e", maxW: 980 });
      T(c, x.postLine, 50, 250, { size: 70, w: 400, f: F.g, c: "#fff", maxW: 520 });
      T(c, x.title, 50, 380, { size: 34, w: 600, f: F.b, c: "#333", maxW: 460 });
      T(c, x.name, 50, 470, { size: 84, w: 900, f: H1, c: "#0a3d2e", maxW: 460, min: 40 });
      T(c, x.place, 50, 540, { size: 34, w: 600, f: F.b, c: "#e8243a", maxW: 460 });
      sym2(c, d, x, 220, 730, 140, { ring: "#0a3d2e", ink: "#0a3d2e" });
      T(c, x.jayi, 540, 960, { size: 54, w: 800, f: H2, c: "#fff", a: "center", maxW: 980 });
      wrap(c, x.appeal, 540, 1110, 940, 50, { size: 38, w: 700, c: "#14231c", a: "center", maxLines: 2 });
      if (x.dateShort) T(c, x.dateShort, 540, 1240, { size: 44, w: 800, f: H2, c: "#0b6b4f", a: "center" });
      footer(c, W, H, x, { c: "#555", size: 24 });
  } },
  { n: "রাজকীয় নীল-সোনালি", f: function (c, W, H, d, x) {
      bg(c, W, H, rad(c, 540, 500, 900, "#17478a", "#0a1f3f"));
      map(c, 520, 120, 540, "#f2c14e", .07);
      c.strokeStyle = "#e3b64a"; c.lineWidth = 4; c.strokeRect(26, 26, W - 52, H - 52); frame4(c, W, H, 44, 60, "#e3b64a");
      T(c, "সকলের দোয়া ও সমর্থন প্রার্থী", 540, 120, { size: 42, w: 700, f: H1, c: "#f2d27a", a: "center", maxW: 900 });
      T(c, x.top1, 540, 175, { size: 32, w: 500, f: F.b, c: "#dbe6f5", a: "center", maxW: 900 });
      c.beginPath(); c.arc(540, 520, 300, 0, Math.PI * 2); c.fillStyle = "rgba(242,193,78,.12)"; c.fill();
      cutout(c, d, 230, 210, 620, 640, { glow: "rgba(242,193,78,.55)", fallback: "arch", ringC: "#e3b64a" });
      rr(c, 60, 850, 960, 120, 14); c.fillStyle = lin(c, 0, 850, 0, 970, ["#f6d77a", "#c9962e"]); c.fill();
      T(c, x.name, 540, 935, { size: 80, w: 900, f: H1, c: "#0a1f3f", a: "center", maxW: 920 });
      T(c, x.postLine + " · " + x.place, 540, 1030, { size: 38, w: 700, f: F.b, c: "#fff", a: "center", maxW: 960 });
      sym2(c, d, x, 220, 1170, 105, { ring: "#e3b64a", ink: "#0a1f3f" });
      wrap(c, x.appeal, 350, 1135, 680, 42, { size: 32, w: 600, c: "#f2d27a", maxLines: 3 });
      if (x.dateShort) T(c, x.dateShort, 350, 1280, { size: 36, w: 800, f: H2, c: "#fff" });
  } },
  { n: "মেরুন-সোনালি", f: function (c, W, H, d, x) {
      bg(c, W, H, lin(c, 0, 0, W, H, ["#8a1328", "#3d0611"])); stripes(c, W, H, "#ffd34d", 60, .05);
      poly(c, [0, 0, 1080, 0, 1080, 130, 0, 210], "#ffd34d");
      T(c, x.top1, 50, 90, { size: 40, w: 800, f: H2, c: "#3d0611", maxW: 980 });
      T(c, x.area || x.elec, 50, 145, { size: 28, w: 600, f: F.b, c: "#3d0611", maxW: 700 });
      cutout(c, d, 0, 230, 620, 720, { glow: "rgba(255,211,77,.45)", fallback: "rounded", ringC: "#ffd34d" });
      postBlock(c, x, 1030, 380, { size: 58, maxW: 440, a: "right", c: "#ffd34d", box: "#ffd34d", boxT: "#3d0611" });
      T(c, x.title, 1030, 560, { size: 30, w: 600, f: F.b, c: "#ffe7a3", a: "right", maxW: 440 });
      sym2(c, d, x, 830, 760, 145, { ring: "#ffd34d", ink: "#3d0611" });
      c.fillStyle = "#ffd34d"; c.fillRect(0, 950, W, 170);
      T(c, x.name + " -কে", 540, 1065, { size: 92, w: 900, f: H1, c: "#3d0611", a: "center", maxW: 1000 });
      T(c, x.jayi, 540, 1200, { size: 46, w: 800, f: H2, c: "#fff", a: "center", maxW: 1000 });
      T(c, x.date || x.slogan, 540, 1280, { size: 32, w: 600, f: F.b, c: "#ffe7a3", a: "center", maxW: 1000 });
  } },
  { n: "প্রতিশ্রুতির তালিকা", f: function (c, W, H, d, x) {
      bg(c, W, H, "#f4f7f5");
      poly(c, [0, 0, 1080, 0, 1080, 380, 0, 470], "#0b6b4f"); map(c, 780, 20, 300, "#fff", .1);
      cutout(c, d, 650, 60, 430, 420, { clip: [0, 0, W, 470], fallback: "circle" });
      T(c, x.postLine, 50, 110, { size: 40, w: 700, f: F.b, c: "#f6c445", maxW: 600 });
      T(c, x.name, 50, 210, { size: 76, w: 900, f: H1, c: "#fff", maxW: 600 });
      T(c, x.place, 50, 280, { size: 34, w: 600, f: F.b, c: "#e9f5ef", maxW: 600 });
      T(c, "নির্বাচিত হলে যা করব", 50, 560, { size: 58, w: 800, f: H2, c: "#0a3d2e", maxW: 980 });
      c.fillStyle = "#e8243a"; c.fillRect(52, 585, 160, 8);
      var y = 670;
      x.commits.slice(0, 5).forEach(function (t, i) {
        rr(c, 50, y - 52, W - 100, 90, 16); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#dbe5df"; c.lineWidth = 2; c.stroke();
        rr(c, 50, y - 52, 90, 90, 16); c.fillStyle = "#0b6b4f"; c.fill();
        T(c, bn(i + 1), 95, y + 14, { size: 46, w: 800, f: H2, c: "#fff", a: "center" });
        T(c, t, 165, y + 10, { size: 38, w: 600, f: F.b, c: "#14231c", maxW: W - 260 });
        y += 104;
      });
      poly(c, [0, 1190, 1080, 1150, 1080, 1350, 0, 1350], "#e8243a");
      sym2(c, d, x, 150, 1255, 80, {});
      T(c, x.symLine, 260, 1270, { size: 56, w: 800, f: H2, c: "#fff", maxW: 760 });
      if (x.dateShort) T(c, x.dateShort, 260, 1318, { size: 28, w: 600, f: F.b, c: "#ffe1e5" });
  } },
  { n: "বড় প্রতীক", f: function (c, W, H, d, x) {
      bg(c, W, H, rad(c, 540, 520, 820, "#ffffff", "#e3ece7"));
      rings(c, 540, 470, 280, 46, 7, "#0b6b4f", .08, 3);
      T(c, x.top1, 540, 90, { size: 38, w: 700, f: F.b, c: "#0b6b4f", a: "center", maxW: 980 });
      T(c, x.postLine, 540, 150, { size: 46, w: 800, f: H2, c: "#e8243a", a: "center", maxW: 980 });
      sym2(c, d, x, 540, 470, 260, { ring: "#0b6b4f", ink: "#0a3d2e" });
      poly(c, [0, 780, 1080, 740, 1080, 1350, 0, 1350], "#0a3d2e");
      cutout(c, d, 600, 780, 480, 570, { clip: [0, 740, W, 610], fallback: "rounded" });
      T(c, x.jayi, 50, 870, { size: 46, w: 800, f: H2, c: "#f6c445", maxW: 560 });
      T(c, x.name, 50, 990, { size: 80, w: 900, f: H1, c: "#fff", maxW: 560 });
      T(c, x.place, 50, 1055, { size: 34, w: 600, f: F.b, c: "#cfe6d8", maxW: 560 });
      wrap(c, x.appeal, 50, 1130, 540, 44, { size: 32, w: 500, c: "#fff", maxLines: 3 });
      if (x.dateShort) { rr(c, 50, 1250, 330, 60, 30); c.fillStyle = "#f6c445"; c.fill(); T(c, x.dateShort, 215, 1292, { size: 30, w: 800, f: F.b, c: "#0a3d2e", a: "center" }); }
  } },
  { n: "ভোটের দিন মনে রাখুন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#0a3d2e"); map(c, 300, 380, 600, "#fff", .05);
      poly(c, [0, 0, 1080, 0, 1080, 440, 0, 520], "#f6c445");
      ballot(c, 60, 60, 130, "#0a3d2e");
      T(c, "ভোটের তারিখ মনে রাখুন", 220, 140, { size: 52, w: 800, f: H2, c: "#0a3d2e", maxW: 800 });
      var dd = x.dateShort ? x.dateShort.replace("ভোট ", "") : "ভোটের দিন";
      T(c, dd, 540, 345, { size: 160, w: 900, f: H1, c: "#0a3d2e", a: "center", maxW: 980 });
      T(c, x.date ? (x.date.split(", ")[1] || "") + " · সকাল ৮টা থেকে বিকেল ৪টা" : "", 540, 425, { size: 38, w: 700, f: F.b, c: "#5c4400", a: "center", maxW: 960 });
      cutout(c, d, 560, 500, 520, 850, { clip: [0, 470, W, 880], fallback: "rounded" });
      T(c, x.postLine, 50, 640, { size: 42, w: 700, f: F.b, c: "#f6c445", maxW: 520 });
      T(c, x.name, 50, 740, { size: 78, w: 900, f: H1, c: "#fff", maxW: 520 });
      T(c, x.place, 50, 805, { size: 32, w: 600, f: F.b, c: "#cfe6d8", maxW: 520 });
      sym2(c, d, x, 230, 1030, 140, { ring: "#f6c445", ink: "#0a3d2e" });
      T(c, x.symLine, 230, 1250, { size: 50, w: 800, f: H2, c: "#fff", a: "center", maxW: 440 });
  } }
  ];

  /* =========================================================
     LEAFLETS — A4 black & white, 2480 x 3508 (300 dpi). Printed: must be B&W with printer line.
     Same poster language, scaled to A4.
     ========================================================= */
  var K = "#111", G = "#555", L = "#e6e6e6";
  var GRY = { gray: true, ph: L, phFg: "#bbb", ringC: K };
  function printer(c, W, H, x) {
    c.fillStyle = K; c.fillRect(150, H - 200, W - 300, 4);
    T(c, "প্রচারে: " + x.prochare, 150, H - 110, { size: 50, w: 600, c: K, f: F.b, maxW: W * 0.45 });
    T(c, "মুদ্রণে: " + x.printer, W - 150, H - 110, { size: 44, w: 500, c: G, a: "right", f: F.b, maxW: W * 0.48 });
  }
  function commitsList(c, x, X, Y, w, size, gap) {
    x.commits.forEach(function (t, i) {
      rr(c, X, Y - size * 1.05, size * 1.5, size * 1.5, 12); c.fillStyle = K; c.fill();
      T(c, bn(i + 1), X + size * 0.75, Y + size * 0.05, { size: size * 0.9, w: 800, f: H2, c: "#fff", a: "center" });
      T(c, t, X + size * 2.1, Y, { size: size, w: 600, c: K, f: F.b, maxW: w - size * 2.3 });
      Y += gap;
    });
    return Y;
  }
  var LEAFLETS = [
  { n: "ডায়াগোনাল (ছবির মতো)", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      poly(c, [0, 700, 1300, 700, 1900, 2000, 0, 2000], "#3a3a3a");
      poly(c, [1450, 0, 1780, 0, 2480, 1300, 2480, 1900], "#d6d6d6");
      poly(c, [2000, 0, 2480, 0, 2480, 760], "#eeeeee");
      poly(c, [0, 2420, 520, 2420, 900, 3508, 0, 3508], "#4a4a4a");
      poly(c, [0, 2300, 280, 2300, 700, 3508, 380, 3508], "#e4e4e4");
      rr(c, 1000, 160, 1300, 120, 8); c.fillStyle = "#e9e9e9"; c.fill();
      T(c, x.title, 1650, 245, { size: 64, w: 700, f: F.b, c: K, a: "center", maxW: 1220 });
      T(c, "আসন্ন " + x.un, 140, 460, { size: 96, w: 500, f: F.b, c: K, maxW: 1200 });
      T(c, "পরিষদ নির্বাচনে", 140, 600, { size: 130, w: 800, f: H2, c: K, maxW: 1200 });
      cutout(c, d, 1080, 600, 1400, 1400, Object.assign({ clip: [0, 0, W, 2000], fallback: "rect" }, GRY));
      postBlock(c, x, 140, 1090, { size: 150, maxW: 1100, box: "#fff", boxT: K });
      sym2(c, d, x, 470, 1650, 290, { ring: K, gray: true });
      poly(c, [520, 2000, 2480, 2000, 2480, 2420, 760, 2420], K);
      T(c, x.name, 2360, 2200, { size: 190, w: 800, f: H2, c: "#fff", a: "right", maxW: 1650 });
      T(c, "-কে " + x.markay + " ভোট দিন", 2360, 2350, { size: 100, w: 700, f: F.b, c: "#fff", a: "right", maxW: 1650 });
      wrap(c, x.appeal, 2360, 2620, 1500, 110, { size: 82, w: 700, c: K, a: "right", maxLines: 3 });
      if (x.date) T(c, "ভোটগ্রহণ: " + x.date, 2360, 3020, { size: 80, w: 800, f: H2, c: K, a: "right", maxW: 1450 });
      printer(c, W, H, x);
  } },
  { n: "ক্লাসিক লিফলেট", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.strokeStyle = K; c.lineWidth = 12; c.strokeRect(70, 70, W - 140, H - 140);
      T(c, x.elec, W / 2, 230, { size: 70, w: 700, f: F.b, c: K, a: "center", maxW: W - 300 });
      wrap(c, x.top1 + " " + x.area + "-এর সকল ভোটারের দোয়া ও সমর্থন প্রার্থী", W / 2, 360, W - 400, 90, { size: 66, w: 500, c: K, a: "center", maxLines: 2 });
      cutout(c, d, 1100, 560, 1300, 1550, Object.assign({ fallback: "rounded" }, GRY));
      T(c, x.post === "চেয়ারম্যান" ? "চেয়ারম্যান" : x.isM ? "মেম্বার" : "মহিলা সদস্য", 180, 820, { size: 200, w: 900, f: H1, c: K, maxW: 1050 });
      T(c, "পদপ্রার্থী", 180, 1040, { size: 200, w: 900, f: H1, c: K, maxW: 1050 });
      if (x.hasWard) T(c, x.wardNo + " " + x.wardLbl.replace("ওয়ার্ডের", "ওয়ার্ড"), 180, 1180, { size: 90, w: 700, f: F.b, c: G, maxW: 1000 });
      sym2(c, d, x, 560, 1650, 330, { ring: K, gray: true });
      c.fillStyle = K; c.fillRect(140, 2110, W - 280, 6);
      T(c, x.title, W / 2, 2240, { size: 80, w: 600, f: F.b, c: G, a: "center", maxW: W - 400 });
      T(c, x.name + " -কে", W / 2, 2520, { size: 230, w: 900, f: H1, c: K, a: "center", maxW: W - 360 });
      T(c, x.jayi, W / 2, 2720, { size: 110, w: 800, f: H2, c: K, a: "center", maxW: W - 360 });
      if (x.date) T(c, "ভোটগ্রহণ: " + x.date, W / 2, 2930, { size: 76, w: 700, f: F.b, c: K, a: "center", maxW: W - 400 });
      printer(c, W, H, x);
  } },
  { n: "প্রতিশ্রুতিসহ", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      poly(c, [0, 0, W, 0, W, 1450, 0, 1650], "#2c2c2c");
      cutout(c, d, 1250, 120, 1230, 1500, Object.assign({ clip: [0, 0, W, 1650], fallback: "rounded", ringC: "#fff" }, { gray: true, ph: "#555", phFg: "#777" }));
      T(c, x.top1, 140, 260, { size: 70, w: 600, f: F.b, c: "#ddd", maxW: 1150 });
      postBlock(c, x, 140, 520, { size: 120, maxW: 1080, c: "#fff", box: "#fff", boxT: K });
      T(c, x.name, 140, 960, { size: 170, w: 900, f: H1, c: "#fff", maxW: 1100 });
      T(c, x.title, 140, 1090, { size: 70, w: 600, f: F.b, c: "#ccc", maxW: 1100 });
      sym2(c, d, x, 440, 1350, 190, { ring: "#fff", gray: true, ink: K });
      T(c, x.markay + " ভোট দিন", 700, 1390, { size: 90, w: 800, f: H2, c: "#fff", maxW: 600 });
      T(c, "নির্বাচিত হলে আমার অঙ্গীকার", 140, 1900, { size: 110, w: 800, f: H2, c: K });
      c.fillStyle = K; c.fillRect(142, 1950, 400, 14);
      commitsList(c, x, 140, 2140, W - 280, 76, 165);
      if (x.date) { rr(c, 140, H - 480, W - 280, 170, 85); c.fillStyle = K; c.fill(); T(c, "ভোটগ্রহণ: " + x.date, W / 2, H - 370, { size: 76, w: 800, f: H2, c: "#fff", a: "center", maxW: W - 420 }); }
      printer(c, W, H, x);
  } },
  { n: "বিনীত নিবেদন (চিঠি)", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.strokeStyle = K; c.lineWidth = 6; rr(c, 110, 110, W - 220, H - 370, 30); c.stroke();
      frame4(c, W, H - 260, 150, 130, K);
      T(c, "বিনীত নিবেদন", W / 2, 380, { size: 150, w: 900, f: H1, c: K, a: "center" });
      T(c, x.top1, W / 2, 500, { size: 70, w: 500, f: F.b, c: G, a: "center", maxW: W - 500 });
      cutout(c, d, 1500, 560, 800, 900, Object.assign({ fallback: "circle" }, GRY));
      T(c, "সম্মানিত ভোটারবৃন্দ,", 300, 720, { size: 80, w: 700, f: H1, c: K });
      T(c, "আসসালামু আলাইকুম ও আদাব।", 300, 840, { size: 64, w: 500, f: F.b, c: K });
      wrap(c, x.bio, 300, 980, 1150, 95, { size: 62, w: 500, c: K, maxLines: 5 });
      T(c, "আপনাদের পাশে থেকে যা করতে চাই:", 300, 1600, { size: 80, w: 800, f: H2, c: K });
      var y = commitsList(c, x, 300, 1780, W - 600, 66, 140);
      wrap(c, x.appeal, 300, y + 60, W - 600, 96, { size: 66, w: 700, c: K, maxLines: 2 });
      T(c, "নিবেদক", 300, H - 760, { size: 56, w: 500, f: F.b, c: G });
      T(c, x.name, 300, H - 650, { size: 120, w: 900, f: H1, c: K, maxW: 1250 });
      T(c, x.postLine + ", " + x.place, 300, H - 560, { size: 54, w: 600, f: F.b, c: K, maxW: 1250 });
      sym2(c, d, x, W - 560, H - 700, 220, { ring: K, gray: true });
      printer(c, W, H, x);
  } },
  { n: "বড় প্রতীক", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.fillStyle = K; c.fillRect(0, 0, W, 420);
      T(c, x.top1, W / 2, 190, { size: 90, w: 700, f: F.b, c: "#fff", a: "center", maxW: W - 300 });
      T(c, x.postLine, W / 2, 330, { size: 100, w: 800, f: H2, c: "#fff", a: "center", maxW: W - 300 });
      sym2(c, d, x, W / 2, 1180, 600, { ring: K, rw: 30, gray: true });
      poly(c, [0, 1880, W, 1780, W, 3508, 0, 3508], "#ececec");
      cutout(c, d, 1300, 1830, 1180, 1480, Object.assign({ clip: [0, 1780, W, 1530], fallback: "rounded" }, GRY));
      T(c, x.name, 140, 2150, { size: 170, w: 900, f: H1, c: K, maxW: 1150 });
      T(c, x.title, 140, 2290, { size: 70, w: 600, f: F.b, c: G, maxW: 1150 });
      wrap(c, x.appeal, 140, 2470, 1120, 100, { size: 76, w: 700, c: K, maxLines: 3 });
      if (x.date) wrap(c, "ভোটগ্রহণ: " + x.date, 140, 2850, 1120, 100, { size: 80, w: 800, f: H2, c: K, maxLines: 2 });
      printer(c, W, H, x);
  } }
  ];

  /* =========================================================
     FACEBOOK COVER 1640 x 624, PROFILE FRAME 1080, FESTOON 18x24in
     ========================================================= */
  var COVERS = [
  { n: "সবুজ কভার", f: function (c, W, H, d, x) {
      bg(c, W, H, lin(c, 0, 0, W, H, ["#0c7a58", "#06402f"])); map(c, 120, -40, 460, "#fff", .07); stripes(c, W, H, "#fff", 44, .03);
      rings(c, 1400, 220, 200, 60, 6, "#fff", .06, 3);
      c.fillStyle = "#e8243a"; c.fillRect(0, 0, W, 10); c.fillStyle = "#f6c445"; c.fillRect(0, H - 10, W, 10);
      // safe zone: keep text right of ~420px (profile picture covers bottom-left on desktop)
      T(c, x.elec, 470, 130, { size: 40, w: 600, c: "#f6d77a", f: F.b, maxW: 760 });
      T(c, x.name, 470, 250, { size: 92, w: 800, c: "#fff", maxW: 760 });
      T(c, x.postLine + " · " + x.place, 470, 320, { size: 40, w: 600, c: "#fff", f: F.b, maxW: 760 });
      rr(c, 470, 370, 700, 90, 45); c.fillStyle = "#fff"; c.fill();
      T(c, x.symLine, 820, 430, { size: 46, w: 800, c: "#0a3d2e", a: "center", maxW: 640 });
      if (x.dateShort) T(c, x.dateShort, 470, 530, { size: 38, w: 600, c: "#f6c445", maxW: 700 });
      symbol(c, d, 1420, 300, 150, {});
  } },
  { n: "ছবিসহ কভার", f: function (c, W, H, d, x) {
      bg(c, W, H, "#0a1f3f"); map(c, 1080, -30, 420, "#f2c14e", .08);
      var o = Object.assign({}, d, { cut: false });
      photo(c, o, "rect", 980, 0, 660, H, { forceCrop: true, ph: "#16305a", phFg: "#294a7d" });
      c.fillStyle = lin(c, 980, 0, 1300, 0, ["rgba(10,31,63,1)", "rgba(10,31,63,0)"]); c.fillRect(980, 0, 320, H);
      T(c, "সকলের দোয়া ও সমর্থন প্রার্থী", 470, 130, { size: 40, w: 600, c: "#f2d27a", f: F.s, maxW: 560 });
      T(c, x.name, 470, 240, { size: 84, w: 700, c: "#fff", f: F.s, maxW: 560 });
      T(c, x.postLine, 470, 310, { size: 44, w: 700, c: "#f2c14e", maxW: 560 });
      T(c, x.place, 470, 370, { size: 36, w: 500, c: "#dbe6f5", f: F.b, maxW: 560 });
      symbol(c, d, 560, 500, 80, { ring: "#e3b64a" });
      T(c, x.symLine, 660, 515, { size: 44, w: 800, c: "#f2c14e", maxW: 360 });
  } },
  { n: "সাদা কভার", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fbfaf6"); dots(c, W, H, "#0b6b4f", 30, 2, .08);
      c.fillStyle = "#0b6b4f"; c.beginPath(); c.moveTo(1150, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(980, H); c.closePath(); c.fill();
      map(c, 1250, 40, 300, "#fff", .1);
      symbol(c, d, 1340, 312, 170, {});
      T(c, x.elec, 470, 140, { size: 38, w: 600, c: "#0b6b4f", f: F.b, maxW: 560 });
      T(c, x.name, 470, 250, { size: 86, w: 800, c: "#0a3d2e", maxW: 560 });
      rr(c, 470, 285, 440, 62, 31); c.fillStyle = "#e8243a"; c.fill();
      T(c, x.postLine, 690, 328, { size: 34, w: 700, c: "#fff", a: "center", maxW: 410 });
      T(c, x.place, 470, 410, { size: 38, w: 600, c: "#14231c", f: F.b, maxW: 500 });
      T(c, x.symLine + (x.dateShort ? " · " + x.dateShort : ""), 470, 490, { size: 40, w: 800, c: "#0b6b4f", maxW: 500 });
  } }
  ];
  var FRAMES = [
  { n: "সমর্থক ফ্রেম", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      photo(c, Object.assign({}, d, { cut: false }), "circle", 0, 0, W, H, { forceCrop: true });
      var TAU = Math.PI * 2;
      c.save(); c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, TAU); c.arc(W / 2, H / 2, W / 2 - 120, 0, TAU, true); c.fillStyle = "#0b6b4f"; c.fill(); c.restore();
      c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 120, 0, TAU); c.strokeStyle = "#f6c445"; c.lineWidth = 10; c.stroke();
      arcText(c, "আমি ভোট দেব " + x.sym + " মার্কায়", W / 2, H / 2, W / 2 - 60, -Math.PI / 2, "#fff", 62, Math.PI * 0.95);
      rr(c, W / 2 - 300, H - 250, 600, 104, 52); c.fillStyle = "#e8243a"; c.fill();
      T(c, x.name, W / 2, H - 182, { size: 50, w: 800, c: "#fff", a: "center", maxW: 560 });
      symbol(c, d, W - 210, H - 330, 100, {});
  } },
  { n: "প্রার্থীর ফ্রেম", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      photo(c, Object.assign({}, d, { cut: false }), "rect", 0, 0, W, H, { forceCrop: true });
      c.fillStyle = lin(c, 0, 640, 0, H, ["rgba(10,61,46,0)", "rgba(10,61,46,.95)"]); c.fillRect(0, 600, W, H - 600);
      c.strokeStyle = "#f6c445"; c.lineWidth = 16; c.strokeRect(8, 8, W - 16, H - 16);
      ribbon(c, 0, 50, 560, 84, "#e8243a");
      T(c, x.postLine, 40, 108, { size: 42, w: 700, c: "#fff", maxW: 470 });
      T(c, x.name, 50, 930, { size: 72, w: 800, c: "#fff", maxW: 760 });
      T(c, x.symLine, 50, 1010, { size: 46, w: 700, c: "#f6c445", maxW: 760 });
      symbol(c, d, W - 160, H - 170, 110, {});
  } }
  ];
  function arcText(c, t, cx, cy, r, start, col, size, maxAng) {
    c.save(); c.font = font(700, size, F.d);
    if (maxAng) while (c.measureText(t).width / r > maxAng && size > 24) { size -= 2; c.font = font(700, size, F.d); } c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle";
    var chars = Array.from(t), segs = [];
    if (window.Intl && Intl.Segmenter) { segs = Array.from(new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(t), function (s) { return s.segment; }); } else segs = chars;
    var widths = segs.map(function (s) { return c.measureText(s).width; }), total = widths.reduce(function (a, b) { return a + b; }, 0);
    var ang = total / r, a = start - ang / 2;
    segs.forEach(function (s, i) { var w = widths[i]; a += w / r / 2; c.save(); c.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); c.rotate(a + Math.PI / 2); c.fillText(s, 0, 0); c.restore(); a += w / r / 2; });
    c.restore();
  }
  var FESTOONS = [
  { n: "ফেস্টুন — ডায়াগোনাল", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      poly(c, [0, 760, 1450, 760, 2050, 2250, 0, 2250], "#3a3a3a");
      poly(c, [1600, 0, 1950, 0, 2700, 1400, 2700, 2050], "#d6d6d6");
      T(c, "আসন্ন " + x.un, 150, 420, { size: 110, w: 500, f: F.b, c: K, maxW: 1400 });
      T(c, "পরিষদ নির্বাচনে", 150, 600, { size: 150, w: 800, f: H2, c: K, maxW: 1400 });
      cutout(c, d, 1150, 600, 1550, 1650, Object.assign({ clip: [0, 0, W, 2250], fallback: "rect" }, GRY));
      postBlock(c, x, 150, 1180, { size: 170, maxW: 1200, box: "#fff", boxT: K });
      sym2(c, d, x, 520, 1820, 330, { ring: K, gray: true });
      poly(c, [500, 2250, 2700, 2250, 2700, 2750, 760, 2750], K);
      T(c, x.name, 2580, 2490, { size: 220, w: 800, f: H2, c: "#fff", a: "right", maxW: 1850 });
      T(c, "-কে " + x.markay + " ভোট দিন", 2580, 2660, { size: 110, w: 700, f: F.b, c: "#fff", a: "right", maxW: 1850 });
      wrap(c, x.appeal, 2580, 3000, 2200, 140, { size: 100, w: 700, c: K, a: "right", maxLines: 2 });
      T(c, "প্রচারে: " + x.prochare, 150, H - 130, { size: 60, w: 600, f: F.b, c: K, maxW: 1200 });
      T(c, "মুদ্রণে: " + x.printer, W - 150, H - 130, { size: 54, w: 500, f: F.b, c: G, a: "right", maxW: 1250 });
  } },
  { n: "ফেস্টুন — বড় প্রতীক", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); c.fillStyle = K; c.fillRect(0, 0, W, 480);
      T(c, x.top1, W / 2, 220, { size: 110, w: 700, f: F.b, c: "#fff", a: "center", maxW: W - 260 });
      T(c, x.postLine, W / 2, 390, { size: 120, w: 800, f: H2, c: "#fff", a: "center", maxW: W - 260 });
      sym2(c, d, x, W / 2, 1270, 660, { ring: K, rw: 34, gray: true });
      poly(c, [0, 2080, W, 1980, W, H, 0, H], "#ececec");
      cutout(c, d, 1450, 2020, 1250, 1580, Object.assign({ clip: [0, 1980, W, 1620], fallback: "rounded" }, GRY));
      T(c, x.name, 150, 2380, { size: 200, w: 900, f: H1, c: K, maxW: 1300 });
      wrap(c, x.appeal, 150, 2600, 1250, 120, { size: 90, w: 700, c: K, maxLines: 3 });
      T(c, "প্রচারে: " + x.prochare, 150, H - 130, { size: 60, w: 600, f: F.b, c: K, maxW: 1200 });
      T(c, "মুদ্রণে: " + x.printer, W - 150, H - 130, { size: 54, w: 500, f: F.b, c: G, a: "right", maxW: 1250 });
  } }
  ];

  /* ---------- more posters ---------- */
  POSTERS.push(
  { n: "নীল-সাদা ডায়াগোনাল", f: function (c, W, H, d, x) {
      bg(c, W, H, "#f3f7fc");
      poly(c, [0, 0, 1080, 0, 1080, 210, 0, 300], "#0d3b78"); map(c, 820, -20, 260, "#fff", .1);
      T(c, x.top1, 50, 100, { size: 40, w: 700, f: F.b, c: "#fff", maxW: 980 });
      T(c, x.title, 50, 165, { size: 32, w: 500, f: F.b, c: "#cfe0f7", maxW: 760 });
      poly(c, [520, 300, 1080, 210, 1080, 980, 640, 980], "#dce8f7");
      cutout(c, d, 470, 250, 610, 730, { fallback: "arch", ringC: "#0d3b78" });
      postBlock(c, x, 50, 420, { size: 62, maxW: 470, c: "#0d3b78", box: "#0d3b78", boxT: "#fff" });
      sym2(c, d, x, 220, 700, 140, { ring: "#0d3b78", ink: "#0d3b78" });
      poly(c, [0, 980, 1080, 980, 1080, 1160, 0, 1160], "#e8243a");
      T(c, x.name, 540, 1075, { size: 84, w: 900, f: H1, c: "#fff", a: "center", maxW: 1000 });
      T(c, x.jayi, 540, 1140, { size: 36, w: 700, f: F.b, c: "#ffe1e5", a: "center", maxW: 1000 });
      wrap(c, x.appeal, 540, 1220, 980, 44, { size: 32, w: 700, c: "#0d3b78", a: "center", maxLines: 2 });
      if (x.dateShort) T(c, x.dateShort, 540, 1320, { size: 32, w: 800, f: H2, c: "#e8243a", a: "center" });
  } },
  { n: "সবুজ ঢেউ", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.fillStyle = "#0b6b4f"; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 760); c.bezierCurveTo(800, 900, 300, 640, 0, 820); c.fill();
      c.fillStyle = "#f6c445"; c.beginPath(); c.moveTo(0, 820); c.bezierCurveTo(300, 640, 800, 900, W, 760); c.lineTo(W, 790); c.bezierCurveTo(800, 930, 300, 670, 0, 850); c.fill();
      map(c, 40, 160, 400, "#fff", .08);
      T(c, x.top1, 540, 80, { size: 38, w: 700, f: F.b, c: "#fff", a: "center", maxW: 980 });
      cutout(c, d, 380, 110, 700, 730, { clip: [0, 0, W, 860], fallback: "circle", ringC: "#f6c445" });
      T(c, x.postLine, 50, 260, { size: 52, w: 800, f: H2, c: "#f6c445", maxW: 420 });
      T(c, x.title, 50, 320, { size: 30, w: 500, f: F.b, c: "#e9f5ef", maxW: 400 });
      sym2(c, d, x, 210, 540, 140, { ring: "#f6c445", ink: "#0a3d2e" });
      T(c, x.name, 540, 990, { size: 92, w: 900, f: H1, c: "#0a3d2e", a: "center", maxW: 1000 });
      T(c, x.place, 540, 1055, { size: 36, w: 600, f: F.b, c: "#e8243a", a: "center", maxW: 1000 });
      wrap(c, x.appeal, 540, 1130, 960, 46, { size: 34, w: 600, c: "#14231c", a: "center", maxLines: 2 });
      rr(c, 190, 1220, 700, 90, 45); c.fillStyle = "#0b6b4f"; c.fill();
      T(c, x.symLine, 540, 1280, { size: 42, w: 800, f: H2, c: "#fff", a: "center", maxW: 660 });
  } },
  { n: "কালো-সোনালি", f: function (c, W, H, d, x) {
      bg(c, W, H, rad(c, 700, 400, 900, "#2a2a2a", "#0b0b0b"));
      stripes(c, W, H, "#d4a537", 70, .05);
      c.strokeStyle = "#d4a537"; c.lineWidth = 3; c.strokeRect(24, 24, W - 48, H - 48);
      cutout(c, d, 440, 120, 640, 860, { glow: "rgba(212,165,55,.5)", fallback: "rounded", ringC: "#d4a537" });
      T(c, x.top1, 60, 110, { size: 34, w: 600, f: F.b, c: "#d4a537", maxW: 620 });
      postBlock(c, x, 60, 260, { size: 60, maxW: 440, c: "#fff", box: "#d4a537", boxT: "#111" });
      T(c, x.title, 60, 420, { size: 30, w: 500, f: F.b, c: "#bbb", maxW: 420 });
      sym2(c, d, x, 220, 640, 140, { ring: "#d4a537", ink: "#111" });
      c.fillStyle = lin(c, 0, 960, W, 960, ["#b8862b", "#f3d27a", "#b8862b"]); c.fillRect(0, 960, W, 140);
      T(c, x.name, 540, 1055, { size: 86, w: 900, f: H1, c: "#111", a: "center", maxW: 1000 });
      T(c, x.jayi, 540, 1170, { size: 44, w: 800, f: H2, c: "#d4a537", a: "center", maxW: 1000 });
      T(c, x.date || x.place, 540, 1250, { size: 32, w: 600, f: F.b, c: "#ddd", a: "center", maxW: 1000 });
  } },
  { n: "সমর্থকের পোস্টার", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); dots(c, W, H, "#e8243a", 36, 1.8, .1);
      poly(c, [0, 0, 1080, 0, 1080, 110, 0, 170], "#e8243a");
      T(c, "আমি ভোট দেব", 540, 100, { size: 64, w: 800, f: H2, c: "#fff", a: "center" });
      sym2(c, d, x, 540, 420, 220, { ring: "#0b6b4f", ink: "#0a3d2e" });
      T(c, "মার্কায়", 540, 720, { size: 80, w: 900, f: H1, c: "#0a3d2e", a: "center" });
      poly(c, [0, 800, 1080, 760, 1080, 1350, 0, 1350], "#0b6b4f");
      cutout(c, d, 620, 790, 460, 560, { clip: [0, 760, W, 590], fallback: "rounded" });
      T(c, x.postLine, 50, 900, { size: 40, w: 700, f: F.b, c: "#f6c445", maxW: 560 });
      T(c, x.name, 50, 1000, { size: 76, w: 900, f: H1, c: "#fff", maxW: 560 });
      T(c, x.place, 50, 1065, { size: 32, w: 600, f: F.b, c: "#cfe6d8", maxW: 560 });
      if (x.dateShort) { rr(c, 50, 1130, 360, 70, 35); c.fillStyle = "#f6c445"; c.fill(); T(c, x.dateShort, 230, 1178, { size: 34, w: 800, f: H2, c: "#0a3d2e", a: "center" }); }
      T(c, "আপনিও শেয়ার করুন", 50, 1290, { size: 30, w: 600, f: F.b, c: "#fff" });
  } });

  /* ---------- Facebook / WhatsApp story 1080 x 1920 ---------- */
  var STORIES = [
  { n: "স্টোরি — সবুজ", f: function (c, W, H, d, x) {
      bg(c, W, H, lin(c, 0, 0, 0, H, ["#0c7a58", "#04432f"])); map(c, 100, 300, 880, "#fff", .06);
      T(c, x.top1, 540, 200, { size: 44, w: 700, f: F.b, c: "#f6d77a", a: "center", maxW: 960 });
      postBlock(c, x, 90, 340, { size: 70, maxW: 900, c: "#fff", box: "#f6c445", boxT: "#0a3d2e" });
      cutout(c, d, 90, 420, 900, 900, { fallback: "arch", ringC: "#f6c445" });
      c.fillStyle = "#e8243a"; c.fillRect(0, 1320, W, 200);
      T(c, x.name, 540, 1440, { size: 96, w: 900, f: H1, c: "#fff", a: "center", maxW: 1000 });
      T(c, x.title, 540, 1500, { size: 36, w: 600, f: F.b, c: "#ffe1e5", a: "center", maxW: 1000 });
      sym2(c, d, x, 260, 1700, 140, { ring: "#f6c445", ink: "#0a3d2e" });
      T(c, x.symLine, 450, 1690, { size: 58, w: 800, f: H2, c: "#fff", maxW: 600 });
      if (x.dateShort) T(c, x.dateShort, 450, 1760, { size: 40, w: 700, f: F.b, c: "#f6c445", maxW: 600 });
  } },
  { n: "স্টোরি — ভোটের দিন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#f6c445"); ballot(c, 440, 120, 200, "#0a3d2e");
      T(c, "ভোট দিতে ভুলবেন না", 540, 420, { size: 76, w: 900, f: H1, c: "#0a3d2e", a: "center", maxW: 1000 });
      T(c, x.dateShort ? x.dateShort.replace("ভোট ", "") : "ভোটের দিন", 540, 600, { size: 150, w: 900, f: H1, c: "#e8243a", a: "center", maxW: 1000 });
      T(c, x.date ? (x.date.split(", ")[1] || "") + " · সকাল ৮টা–বিকেল ৪টা" : "", 540, 690, { size: 42, w: 700, f: F.b, c: "#5c4400", a: "center", maxW: 1000 });
      poly(c, [0, 820, 1080, 760, 1080, 1920, 0, 1920], "#0a3d2e");
      cutout(c, d, 480, 800, 600, 760, { clip: [0, 760, W, 1160], fallback: "rounded" });
      T(c, x.postLine, 60, 960, { size: 44, w: 700, f: F.b, c: "#f6c445", maxW: 520 });
      T(c, x.name, 60, 1070, { size: 80, w: 900, f: H1, c: "#fff", maxW: 520 });
      T(c, x.place, 60, 1140, { size: 34, w: 600, f: F.b, c: "#cfe6d8", maxW: 520 });
      rr(c, 60, 1580, 960, 260, 30); c.fillStyle = "#fff"; c.fill();
      sym2(c, d, x, 210, 1710, 105, { ring: "#0b6b4f", ink: "#0a3d2e" });
      T(c, x.symLine, 360, 1730, { size: 56, w: 800, f: H2, c: "#0a3d2e", maxW: 640 });
  } },
  { n: "স্টোরি — প্রতিশ্রুতি", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); poly(c, [0, 0, W, 0, W, 560, 0, 680], "#0b6b4f");
      cutout(c, d, 560, 100, 520, 580, { clip: [0, 0, W, 680], fallback: "circle" });
      T(c, x.postLine, 60, 220, { size: 46, w: 700, f: F.b, c: "#f6c445", maxW: 520 });
      T(c, x.name, 60, 330, { size: 80, w: 900, f: H1, c: "#fff", maxW: 520 });
      T(c, x.place, 60, 400, { size: 34, w: 600, f: F.b, c: "#cfe6d8", maxW: 520 });
      T(c, "আমার অঙ্গীকার", 60, 820, { size: 76, w: 900, f: H1, c: "#0a3d2e" });
      var y = 960;
      x.commits.forEach(function (t, i) { rr(c, 60, y - 62, 100, 100, 20); c.fillStyle = "#e8243a"; c.fill(); T(c, bn(i + 1), 110, y + 14, { size: 56, w: 800, f: H2, c: "#fff", a: "center" }); wrap(c, t, 190, y + 6, 830, 54, { size: 46, w: 600, c: "#14231c", maxLines: 2 }); y += 140; });
      rr(c, 60, 1740, 960, 130, 65); c.fillStyle = "#0b6b4f"; c.fill();
      T(c, x.symLine, 540, 1825, { size: 56, w: 800, f: H2, c: "#fff", a: "center", maxW: 900 });
  } }
  ];

  /* ---------- square posts 1080 x 1080 ---------- */
  var SQUARES = [
  { n: "দোয়া ও সমর্থন চাই", f: function (c, W, H, d, x) {
      bg(c, W, H, "#0b6b4f"); map(c, 40, 80, 600, "#fff", .06);
      poly(c, [0, 760, W, 700, W, H, 0, H], "#fff");
      cutout(c, d, 500, 90, 580, 690, { clip: [0, 0, W, 760], fallback: "arch", ringC: "#f6c445" });
      T(c, "সকলের দোয়া ও", 50, 170, { size: 60, w: 800, f: H2, c: "#fff", maxW: 480 });
      T(c, "সমর্থন চাই", 50, 250, { size: 76, w: 900, f: H1, c: "#f6c445", maxW: 480 });
      sym2(c, d, x, 200, 500, 125, { ring: "#f6c445", ink: "#0a3d2e" });
      T(c, x.name, 50, 860, { size: 76, w: 900, f: H1, c: "#0a3d2e", maxW: 980 });
      T(c, x.postLine + " · " + x.place, 50, 925, { size: 34, w: 700, f: F.b, c: "#e8243a", maxW: 980 });
      T(c, x.symLine + (x.dateShort ? " · " + x.dateShort : ""), 50, 1000, { size: 38, w: 800, f: H2, c: "#0b6b4f", maxW: 980 });
  } },
  { n: "শুভেচ্ছা / ধন্যবাদ", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fbf5e6"); dots(c, W, H, "#b8892a", 36, 2, .18); frame4(c, W, H, 40, 70, "#b8892a");
      T(c, "আন্তরিক কৃতজ্ঞতা", 540, 150, { size: 72, w: 900, f: H1, c: "#0b6b4f", a: "center", maxW: 960 });
      wrap(c, "যাঁরা পাশে আছেন, দোয়া করছেন — সবাইকে ধন্যবাদ। একসাথে গড়ব আমাদের " + x.un + "।", 540, 230, 900, 52, { size: 38, w: 600, c: "#3d2a10", a: "center", maxLines: 2 });
      cutout(c, d, 280, 320, 520, 560, { fallback: "circle", ringC: "#0b6b4f" });
      rr(c, 120, 880, 840, 120, 60); c.fillStyle = "#0b6b4f"; c.fill();
      T(c, x.name, 540, 958, { size: 60, w: 900, f: H1, c: "#fff", a: "center", maxW: 780 });
      T(c, x.postLine + " · " + x.markay, 540, 1050, { size: 34, w: 700, f: F.b, c: "#b3261e", a: "center", maxW: 960 });
  } },
  { n: "এলাকার কাজ", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); c.fillStyle = "#e8243a"; c.fillRect(0, 0, W, 150);
      T(c, "আমাদের এলাকার জন্য যা করব", 540, 100, { size: 56, w: 900, f: H1, c: "#fff", a: "center", maxW: 1000 });
      var y = 250; x.commits.slice(0, 5).forEach(function (t) { check(c, 70, y - 14, 40, "#0b6b4f"); T(c, t, 140, y, { size: 42, w: 600, f: F.b, c: "#14231c", maxW: 520 }); y += 100; });
      cutout(c, d, 640, 170, 440, 600, { fallback: "rounded" });
      poly(c, [0, 800, W, 770, W, H, 0, H], "#0b6b4f");
      sym2(c, d, x, 160, 930, 100, { ring: "#f6c445", ink: "#0a3d2e" });
      T(c, x.name, 300, 920, { size: 64, w: 900, f: H1, c: "#fff", maxW: 740 });
      T(c, x.symLine + (x.dateShort ? " · " + x.dateShort : ""), 300, 990, { size: 36, w: 700, f: H2, c: "#f6c445", maxW: 740 });
  } }
  ];

  /* ---------- banner 10 x 4 ft, black & white (3000 x 1200) ---------- */
  var BANNERS = [
  { n: "ব্যানার — ক্লাসিক", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); c.strokeStyle = K; c.lineWidth = 16; c.strokeRect(30, 30, W - 60, H - 60);
      cutout(c, d, 60, 120, 900, 1050, Object.assign({ fallback: "rounded" }, GRY));
      T(c, x.top1, 1950, 200, { size: 80, w: 600, f: F.b, c: K, a: "center", maxW: 1800 });
      T(c, x.postLine, 1950, 360, { size: 120, w: 800, f: H2, c: G, a: "center", maxW: 1800 });
      T(c, x.name, 1950, 580, { size: 220, w: 900, f: H1, c: K, a: "center", maxW: 1850 });
      T(c, x.title, 1950, 700, { size: 70, w: 600, f: F.b, c: G, a: "center", maxW: 1800 });
      sym2(c, d, x, 1250, 930, 200, { ring: K, gray: true });
      T(c, x.symLine, 2250, 960, { size: 130, w: 800, f: H2, c: K, a: "center", maxW: 1300 });
      T(c, "মুদ্রণে: " + x.printer, W - 80, H - 60, { size: 44, w: 500, f: F.b, c: G, a: "right", maxW: 1400 });
      T(c, "প্রচারে: " + x.prochare, 1000, H - 120, { size: 44, w: 600, f: F.b, c: K, maxW: 900 });
  } },
  { n: "ব্যানার — ডায়াগোনাল", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      poly(c, [0, 0, 1220, 0, 960, H, 0, H], "#2c2c2c");
      cutout(c, d, 2180, 80, 820, 1120, Object.assign({ fallback: "rect" }, { gray: true, ph: L, phFg: "#bbb" }));
      T(c, x.top1, 80, 200, { size: 70, w: 600, f: F.b, c: "#ddd", maxW: 1150 });
      postBlock(c, x, 80, 400, { size: 110, maxW: 1100, c: "#fff", box: "#fff", boxT: K });
      sym2(c, d, x, 400, 850, 230, { ring: "#fff", gray: true, ink: K });
      T(c, x.name, 1300, 520, { size: 150, w: 900, f: H1, c: K, maxW: 860 });
      T(c, "-কে " + x.markay + " ভোট দিন", 1300, 680, { size: 80, w: 800, f: H2, c: K, maxW: 860 });
      wrap(c, x.appeal, 1300, 840, 860, 84, { size: 60, w: 700, c: G, maxLines: 3 });
      T(c, "মুদ্রণে: " + x.printer, W - 80, H - 50, { size: 40, w: 500, f: F.b, c: G, a: "right", maxW: 1300 });
  } }
  ];

  /* =========================================================
     PRINT-POSTER STYLES copied from real Bangladeshi election posters
     (designed in a 1000-unit-wide space; height follows the sheet)
     ========================================================= */
  var H3 = '"Galada","Baloo Da 2",cursive';
  var PAL = {
    bw: { bw: true, ink: "#111", paper: "#fff", band: "#111", bandT: "#fff", acc: "#111", mid: "#3a3a3a", light: "#e4e4e4", line: "#d6d6d6", gray: true },
    green: { ink: "#0a3d2e", paper: "#fff", band: "#0b6b4f", bandT: "#fff", acc: "#e8243a", mid: "#0b6b4f", light: "#e3efe8", line: "#cfe3d8", gray: false },
    red: { ink: "#3d0611", paper: "#fff", band: "#b3122b", bandT: "#fff", acc: "#0b6b4f", mid: "#8a1328", light: "#f6e3e6", line: "#ecd0d5", gray: false },
    blue: { ink: "#0d2b55", paper: "#fff", band: "#0d3b78", bandT: "#fff", acc: "#e8243a", mid: "#0d3b78", light: "#e1eaf6", line: "#cfdcef", gray: false }
  };
  function R(fn, pal) { return function (c, W, H, d, x) { var s = W / 1000; c.save(); c.scale(s, s); fn(c, 1000, H / s, d, x, PAL[pal || "bw"]); c.restore(); }; }
  function lined(c, W, H, col, gap) { c.save(); c.strokeStyle = col; c.lineWidth = 1.4; for (var y = gap; y < H; y += gap) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.restore(); }
  function halo(c, cx, cy, r, col) { c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.restore(); }
  function hpad(t) { return t; }
  function dateLong(x) { return x.date ? x.date.replace(", ", " ") + " অনুষ্ঠিতব্য" : ""; }
  function topLabel(c, x, cx, y, p, w) { if (!x.toplabel) return; c.font = font(700, 22, H2); var tw = Math.max(c.measureText(x.toplabel).width + 40, w || 0); rr(c, cx - tw / 2, y - 26, tw, 36, 3); c.fillStyle = p.light; c.fill(); T(c, x.toplabel, cx, y, { size: 22, w: 700, f: H2, c: p.ink, a: "center" }); }
  function postLogo(c, t, x0, y, size, p, a, maxW) { // stylised post word like "চেয়ারম্যান"
    T(c, t, x0, y, { size: size, w: 400, f: H3, c: p.ink, a: a || "left", maxW: maxW || 600, stroke: p.paper, sw: size * 0.08 });
  }
  function symRef(c, d, x, cx, cy, r, p, o) {
    o = o || {};
    c.save();
    c.beginPath(); c.arc(cx, cy, r + 10, 0, Math.PI * 2); c.fillStyle = p.band; c.fill();
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill();
    var im = simg(d, p.bw ? "#111" : p.ink);
    if (im) { c.save(); c.beginPath(); c.arc(cx, cy, r - 4, 0, Math.PI * 2); c.clip(); if (p.gray) c.filter = "grayscale(1)"; var k = Math.min(r * 1.45 / im.width, r * 1.45 / im.height); c.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2 - (o.textIn ? r * 0.18 : 0), im.width * k, im.height * k); c.restore(); }
    else T(c, x.sym, cx, cy + r * 0.15, { size: r * 0.42, w: 800, f: H2, c: p.ink, a: "center", maxW: r * 1.6 });
    if (o.textIn && im) { T(c, x.sym, cx, cy + r * 0.62, { size: r * 0.24, w: 800, f: H2, c: p.ink, a: "center", maxW: r * 1.5 }); T(c, "মার্কায়", cx, cy + r * 0.85, { size: r * 0.16, w: 700, f: H2, c: p.ink, a: "center" }); }
    c.restore();
  }
  function tag(c, t, cx, y, size, p, inv) { c.font = font(800, size, H2); var w = c.measureText(t).width + size * 1.1; rr(c, cx - w / 2, y - size * 1.05, w, size * 1.45, 4); c.fillStyle = inv ? p.paper : p.band; c.fill(); if (inv) { c.strokeStyle = p.band; c.lineWidth = 3; c.stroke(); } T(c, t, cx, y, { size: size, w: 800, f: H2, c: inv ? p.ink : p.bandT, a: "center" }); return w; }
  function nameBand(c, x, y, h, W, p, o) { // black band: name (+nick) + "কে"
    o = o || {};
    c.fillStyle = p.band; c.fillRect(o.x0 || 0, y, W - (o.x0 || 0), h);
    var nm = x.name + (x.nick ? " (" + x.nick + ")" : "");
    var size = fit(c, nm, 900, h * 0.62, H1, (W - (o.x0 || 0)) - 160, h * 0.3);
    c.font = font(900, size, H1); var tw = c.measureText(nm).width, cx = (o.x0 || 0) + (W - (o.x0 || 0)) / 2, sx = cx - (tw + size * 0.9) / 2;
    T(c, nm, sx, y + h * 0.7, { size: size, w: 900, f: H1, c: p.bandT });
    c.beginPath(); c.arc(sx + tw + size * 0.5, y + h * 0.5, size * 0.38, 0, Math.PI * 2); c.strokeStyle = p.bandT; c.lineWidth = 3; c.stroke();
    T(c, "কে", sx + tw + size * 0.5, y + h * 0.5 + size * 0.14, { size: size * 0.4, w: 800, f: H2, c: p.bandT, a: "center" });
  }
  function appealLine(c, x, y, W, p, size) { wrap(c, x.appeal, W / 2, y, W - 60, size * 1.3, { size: size, w: 700, f: H2, c: p.ink, a: "center", maxLines: 2 }); }
  function bottomLine(c, x, H, W, p) {
    c.fillStyle = p.band; c.fillRect(0, H - 6, W, 6);
    T(c, "মুদ্রণে: " + x.printer, 20, H - 18, { size: 15, w: 500, f: F.b, c: p.ink, maxW: W * 0.5 - 30 });
    T(c, "প্রচারে: " + x.prochare, W - 20, H - 18, { size: 15, w: 600, f: F.b, c: p.ink, a: "right", maxW: W * 0.48 });
  }
  function postTitle(x) { return x.isM ? "মেম্বার" : x.isW ? "মহিলা মেম্বার" : "চেয়ারম্যান"; }

  /* ref A — diagonal (MH Yousuf style) */
  function refA(c, W, H, d, x, p) {
    bg(c, W, H, p.paper);
    var mid = H * 0.46;
    poly(c, [0, 230, 470, 230, 720, mid + 220, 0, mid + 220], p.mid);
    poly(c, [580, 0, 700, 0, 1000, 520, 1000, 760], p.light);
    poly(c, [820, 0, 1000, 0, 1000, 300], "#f0f0f0");
    poly(c, [0, H - 230, 170, H - 230, 300, H, 0, H], p.mid);
    poly(c, [0, H - 280, 90, H - 280, 240, H, 120, H], p.light);
    topLabel(c, x, 640, 70, p, 300);
    T(c, "আসন্ন " + x.un, 50, 140, { size: 32, w: 500, f: H2, c: p.ink, maxW: 460 });
    T(c, "পরিষদ নির্বাচনে", 50, 192, { size: 44, w: 900, f: H1, c: p.ink, maxW: 460 });
    cutout(c, d, 430, 190, 570, mid + 30, { gray: p.gray, clip: [0, 0, W, mid + 220], fallback: "rect", ring: 0 });
    var y = 340;
    if (x.hasWard) { rr(c, 50, y - 54, 66, 70, 3); c.fillStyle = p.paper; c.fill(); T(c, x.wardNo, 83, y + 4, { size: 58, w: 900, f: H1, c: p.ink, a: "center", maxW: 60 }); T(c, x.wardLbl, 130, y - 4, { size: 38, w: 700, f: H2, c: "#fff", maxW: 320 }); y += 70; }
    T(c, (x.isC ? "চেয়ারম্যান" : x.isW ? "সংরক্ষিত মহিলা সদস্য" : "মেম্বার") + " পদে", 50, y + 10, { size: 58, w: 900, f: H1, c: "#fff", maxW: 400 });
    symRef(c, d, x, 165, mid + 90, 100, p, { textIn: true });
    T(c, x.title + "-", 960, mid + 200, { size: 26, w: 600, f: H2, c: "#fff", a: "right", maxW: 420 });
    poly(c, [180, mid + 220, 1000, mid + 220, 1000, mid + 380, 260, mid + 380], p.band);
    T(c, x.name, 960, mid + 290, { size: 58, w: 900, f: H1, c: p.bandT, a: "right", maxW: 680 });
    T(c, (x.nick ? x.nick + "কে" : "-কে " + x.markay), 960, mid + 350, { size: 42, w: 800, f: H1, c: p.bandT, a: "right", maxW: 680 });
    T(c, "প্রচারে:", 50, mid + 450, { size: 22, w: 700, f: H2, c: p.ink }); T(c, x.prochare, 50, mid + 480, { size: 20, w: 500, f: F.b, c: p.ink, maxW: 260 });
    wrap(c, x.appeal, 960, H - 150, 640, 42, { size: 32, w: 700, f: H2, c: p.ink, a: "right", maxLines: 3 });
    T(c, "মুদ্রণে: " + x.printer, 960, H - 24, { size: 15, w: 500, f: F.b, c: p.ink, a: "right", maxW: 560 });
    if (x.dateShort) T(c, x.dateShort, 960, H - 55, { size: 22, w: 800, f: H2, c: p.ink, a: "right" });
  }
  /* ref B — shapla style: text top, photo right, big symbol left, two bands */
  function refB(c, W, H, d, x, p) {
    bg(c, W, H, p.paper);
    topLabel(c, x, 500, 48, p);
    T(c, "আসন্ন " + x.un + " পরিষদ", 330, 110, { size: 28, w: 600, f: H2, c: p.ink, a: "center", maxW: 600 });
    T(c, "নির্বাচনে", 330, 205, { size: 96, w: 900, f: H1, c: p.ink, a: "center", maxW: 600, stroke: p.paper });
    if (x.area) T(c, x.area, 330, 255, { size: 30, w: 700, f: H2, c: p.ink, a: "center", maxW: 560 });
    var y = 330; c.font = font(900, 54, H1); var tw = Math.max(260, c.measureText(postTitle(x)).width + 60);
    rr(c, 330 - tw / 2, y - 60, tw, 80, 6); c.strokeStyle = p.band; c.lineWidth = 5; c.stroke();
    T(c, postTitle(x), 330, y, { size: 54, w: 900, f: H1, c: p.ink, a: "center", maxW: tw - 20 });
    T(c, x.hasWard ? x.wardNo + " " + x.wardLbl.replace("ওয়ার্ডের", "ওয়ার্ড") + " · পদপ্রার্থী" : "পদপ্রার্থী", 330, y + 55, { size: 30, w: 700, f: H2, c: p.ink, a: "center", maxW: 560 });
    var bandY = H - 330;
    cutout(c, d, 560, 60, 440, bandY - 60, { gray: p.gray, clip: [0, 0, W, bandY], fallback: "rounded", ring: 0 });
    var im = simg(d, p.bw ? "#111" : p.ink);
    if (im) { var k = Math.min(380 / im.width, (bandY - 430) / im.height); if (p.gray) c.filter = "grayscale(1)"; c.drawImage(im, 330 - im.width * k / 2, 420, im.width * k, im.height * k); c.filter = "none"; }
    else T(c, x.sym, 330, bandY - 60, { size: 110, w: 900, f: H1, c: p.ink, a: "center", maxW: 520 });
    c.fillStyle = p.band; c.fillRect(0, bandY, W, 90);
    T(c, x.name + (x.nick ? " (" + x.nick + ")" : "") + " কে", W / 2, bandY + 66, { size: 54, w: 900, f: H1, c: p.bandT, a: "center", maxW: 950 });
    c.fillStyle = p.light; c.fillRect(0, bandY + 96, W, 96);
    T(c, x.sym, W / 2 - 20, bandY + 170, { size: 76, w: 900, f: H1, c: p.ink, a: "right", maxW: 520 });
    T(c, "মার্কায় ভোট দিয়ে", W / 2, bandY + 160, { size: 44, w: 800, f: H2, c: p.ink, maxW: 460 });
    wrap(c, "জয়যুক্ত করে " + x.appeal.replace("আপনার মূল্যবান ভোট দিয়ে ", ""), W / 2, bandY + 250, 900, 40, { size: 32, w: 800, f: H2, c: p.ink, a: "center", maxLines: 2 });
    bottomLine(c, x, H, W, p);
  }
  /* ref C — lined paper, halo, stylised post word, date box (Kasem bhai / Runa style) */
  function refC(c, W, H, d, x, p) {
    bg(c, W, H, p.paper); lined(c, W, H, p.line, 9);
    var bandY = H - 230;
    halo(c, 300, 420, 250, p.light);
    cutout(c, d, 0, 120, 620, bandY - 120, { gray: p.gray, clip: [0, 0, W, bandY], fallback: "rounded", ring: 0 });
    topLabel(c, x, 300, 50, p, 260);
    if (x.date) { rr(c, 640, 40, 300, 92, 4); c.fillStyle = p.paper; c.fill(); c.strokeStyle = p.band; c.lineWidth = 3; c.stroke(); T(c, x.dateShort.replace("ভোট ", ""), 790, 82, { size: 34, w: 900, f: H1, c: p.ink, a: "center", maxW: 280 }); T(c, (x.date.split(", ")[1] || "") + " অনুষ্ঠিতব্য", 790, 118, { size: 22, w: 600, f: H2, c: p.ink, a: "center", maxW: 280 }); }
    T(c, x.un.replace(/ইউনিয়ন$/, ""), 790, 200, { size: 48, w: 900, f: H1, c: p.ink, a: "center", maxW: 380 });
    T(c, "ইউনিয়ন পরিষদ", 790, 250, { size: 36, w: 800, f: H2, c: p.ink, a: "center", maxW: 380 });
    T(c, "নির্বাচনে", 790, 300, { size: 40, w: 900, f: H1, c: p.ink, a: "center", maxW: 380 });
    if (x.hasWard) T(c, x.wardNo + " " + x.wardLbl, 790, 350, { size: 30, w: 700, f: H2, c: p.acc, a: "center", maxW: 380 });
    postLogo(c, postTitle(x), 790, 440, 96, p, "center", 380);
    T(c, "পদে", 790, 495, { size: 38, w: 800, f: H2, c: p.ink, a: "center" });
    var sy = Math.min(bandY - 200, 720);
    tag(c, x.sym, 790, sy - 150, 34, p);
    symRef(c, d, x, 790, sy, 125, p);
    T(c, "মার্কায়", 790, sy + 175, { size: 44, w: 900, f: H1, c: p.ink, a: "center" });
    c.font = font(700, 26, H2); var ttw = Math.min(520, c.measureText(x.title).width) + 24; c.fillStyle = p.paper; c.fillRect(48, bandY - 52, ttw, 40);
    T(c, x.title, 60, bandY - 22, { size: 26, w: 700, f: H2, c: p.ink, maxW: 520 });
    nameBand(c, x, bandY, 100, W, p);
    rr(c, 20, bandY + 112, W - 40, 62, 3); c.strokeStyle = p.band; c.lineWidth = 3; c.stroke();
    T(c, x.appeal, W / 2, bandY + 155, { size: 28, w: 800, f: H2, c: p.ink, a: "center", maxW: W - 70 });
    bottomLine(c, x, H, W, p);
  }
  /* ref D — wave bottom, big name, ward box + post pill (Sylhet style) */
  function refD(c, W, H, d, x, p) {
    bg(c, W, H, p.paper); lined(c, W, H, p.line, 8);
    var wy = H * 0.52;
    cutout(c, d, 440, 60, 560, wy + 40, { gray: p.gray, clip: [0, 0, W, wy + 90], fallback: "rounded", ring: 0 });
    c.fillStyle = p.band; c.beginPath(); c.moveTo(0, wy + 30); c.bezierCurveTo(300, wy - 40, 600, wy + 140, 1000, wy + 30); c.lineTo(1000, H); c.lineTo(0, H); c.fill();
    c.strokeStyle = p.paper; c.lineWidth = 10; c.beginPath(); c.moveTo(0, wy + 52); c.bezierCurveTo(300, wy - 18, 600, wy + 162, 1000, wy + 52); c.stroke();
    topLabel(c, x, 500, 46, p);
    if (x.title) T(c, x.title, 960, 110, { size: 22, w: 600, f: H2, c: p.ink, a: "right", maxW: 300 });
    T(c, "আসন্ন", 190, 120, { size: 40, w: 900, f: H1, c: p.ink, a: "center" });
    T(c, x.un, 190, 170, { size: 34, w: 800, f: H2, c: p.ink, a: "center", maxW: 360 });
    T(c, "পরিষদ নির্বাচনে", 190, 225, { size: 46, w: 900, f: H1, c: p.ink, a: "center", maxW: 360 });
    var y = 290;
    if (x.hasWard) { rr(c, 70, y - 44, 56, 58, 4); c.fillStyle = p.band; c.fill(); T(c, x.wardNo, 98, y + 4, { size: 44, w: 900, f: H1, c: p.bandT, a: "center", maxW: 52 }); T(c, x.wardLbl, 140, y, { size: 32, w: 800, f: H2, c: p.ink, maxW: 230 }); y += 70; }
    c.font = font(900, 54, H1); var tw = Math.min(380, c.measureText(postTitle(x)).width + 70);
    rr(c, 190 - tw / 2, y - 50, tw, 74, 37); c.fillStyle = p.band; c.fill(); c.strokeStyle = p.light; c.lineWidth = 6; c.stroke();
    T(c, postTitle(x), 190, y + 6, { size: 50, w: 900, f: H1, c: p.bandT, a: "center", maxW: tw - 30 });
    rr(c, 190 - 90, y + 32, 180, 40, 20); c.fillStyle = p.band; c.fill(); T(c, "পদপ্রার্থী", 190, y + 61, { size: 26, w: 800, f: H2, c: p.bandT, a: "center" });
    var im = simg(d, p.bw ? "#111" : p.ink), sy = y + 110;
    if (im) { var k = Math.min(380 / im.width, (wy - sy + 40) / im.height); if (p.gray) c.filter = "grayscale(1)"; c.drawImage(im, 40, sy, im.width * k, im.height * k); c.filter = "none"; }
    else symRef(c, d, x, 210, sy + 120, 120, p);
    var nm = x.name;
    T(c, nm, W / 2, H - 230, { size: 110, w: 900, f: H1, c: p.bandT, a: "center", maxW: 880 });
    T(c, "কে", 960, H - 300, { size: 30, w: 800, f: H2, c: p.bandT, a: "right" });
    T(c, x.markay, W / 2, H - 150, { size: 64, w: 900, f: H1, c: p.bandT, a: "center", maxW: 900 });
    c.fillStyle = p.paper; c.fillRect(30, H - 120, W - 60, 56);
    T(c, x.appeal, W / 2, H - 82, { size: 28, w: 800, f: H2, c: p.ink, a: "center", maxW: W - 90 });
    T(c, "প্রচারে: " + x.prochare, W / 2, H - 30, { size: 20, w: 600, f: F.b, c: p.bandT, a: "center", maxW: 900 });
  }
  /* ref E — halo circle, symbol overlapping photo, black bottom bar (Runa Akter style) */
  function refE(c, W, H, d, x, p) {
    bg(c, W, H, p.paper); lined(c, W, H, p.line, 8);
    var bandY = H - 210;
    c.beginPath(); c.arc(360, 360, 300, 0, Math.PI * 2); c.strokeStyle = p.light; c.lineWidth = 30; c.stroke();
    halo(c, 360, 360, 270, "#f3f3f3");
    cutout(c, d, 40, 70, 640, bandY - 70, { gray: p.gray, clip: [0, 0, W, bandY], fallback: "rounded", ring: 0 });
    topLabel(c, x, 360, 46, p, 240);
    if (x.date) { tag(c, x.dateShort.replace("ভোট ", "") + " · " + (x.date.split(", ")[1] || ""), 830, 70, 24, p, true); }
    T(c, "আসন্ন", 830, 130, { size: 30, w: 700, f: H2, c: p.ink, a: "center" });
    tag(c, x.un.replace(/ইউনিয়ন$/, "").trim(), 830, 200, 40, p);
    T(c, "ইউনিয়ন পরিষদ", 830, 260, { size: 36, w: 800, f: H2, c: p.ink, a: "center", maxW: 320 });
    T(c, "নির্বাচনে", 830, 305, { size: 36, w: 900, f: H1, c: p.ink, a: "center" });
    if (x.hasWard) T(c, x.wardNo + " " + x.wardLbl, 830, 350, { size: 26, w: 700, f: H2, c: p.acc, a: "center", maxW: 320 });
    postLogo(c, postTitle(x), 830, 430, 86, p, "center", 320);
    T(c, "পদে", 830, 480, { size: 34, w: 800, f: H2, c: p.ink, a: "center" });
    var sy = Math.min(bandY - 190, 700);
    symRef(c, d, x, 780, sy, 160, p);
    tag(c, x.sym + " প্রতীকে", 820, sy + 190, 32, p);
    nameBand(c, x, bandY, 96, W, p);
    T(c, x.appeal, W / 2, bandY + 140, { size: 28, w: 800, f: H2, c: p.ink, a: "center", maxW: W - 60 });
    c.fillStyle = p.band; c.fillRect(0, H - 46, W, 46);
    T(c, (x.phone ? "যোগাযোগ: " + x.phone + "   " : "") + "মুদ্রণে: " + x.printer, 20, H - 16, { size: 16, w: 500, f: F.b, c: p.bandT, maxW: 560 });
    T(c, "প্রচারে: " + x.prochare, W - 20, H - 16, { size: 16, w: 600, f: F.b, c: p.bandT, a: "right", maxW: 400 });
  }
  /* ref F — colourful campaign collage (ribbons, slogan) */
  function refF(c, W, H, d, x, p) {
    bg(c, W, H, lin(c, 0, 0, 0, H, ["#f3ede4", "#e9dcc8"]));
    c.save(); c.globalAlpha = .08; for (var i = 0; i < 9; i++) T(c, x.slogan, -40 + (i % 2) * 120, 120 + i * 130, { size: 90, w: 400, f: H3, c: "#7a0f22" }); c.restore();
    function rib(y0, col, k) { c.save(); c.strokeStyle = col; c.lineWidth = 46; c.lineCap = "round"; c.beginPath(); c.moveTo(-60, y0); c.bezierCurveTo(300, y0 - 260 * k, 600, y0 + 220 * k, 1060, y0 - 120 * k); c.stroke(); c.restore(); }
    rib(H * 0.42, "#0b6b4f", 1); rib(H * 0.48, "#e8243a", 1);
    cutout(c, d, 120, 80, 760, H * 0.62, { fallback: "arch", ringC: "#fff" });
    rib(H * 0.66, "#e8243a", -0.6); rib(H * 0.71, "#0b6b4f", -0.6);
    topLabel(c, x, 500, 46, p);
    T(c, x.slogan, W / 2, H * 0.80, { size: 110, w: 400, f: H3, c: "#b3122b", a: "center", maxW: 940, stroke: "#fff", sw: 16 });
    T(c, x.name + (x.nick ? " (" + x.nick + ")" : ""), W / 2, H * 0.80 + 90, { size: 58, w: 900, f: H1, c: "#0a3d2e", a: "center", maxW: 900 });
    T(c, x.postLine + " · " + x.place, W / 2, H * 0.80 + 140, { size: 30, w: 700, f: H2, c: "#3d0611", a: "center", maxW: 900 });
    symRef(c, d, x, 870, 150, 90, PAL.green);
    rr(c, 60, H - 90, W - 120, 64, 32); c.fillStyle = "#0b6b4f"; c.fill();
    T(c, x.symLine + (x.dateShort ? " · " + x.dateShort : ""), W / 2, H - 46, { size: 32, w: 800, f: H2, c: "#fff", a: "center", maxW: W - 180 });
  }

  POSTERS.unshift(
    { n: "প্রতীকসহ ক্লাসিক (সাদা-কালো)", f: R(refC, "bw") },
    { n: "গোল আলো (সাদা-কালো)", f: R(refE, "bw") },
    { n: "ঢেউ (সাদা-কালো)", f: R(refD, "bw") },
    { n: "নির্বাচনে (সাদা-কালো)", f: R(refB, "bw") },
    { n: "ডায়াগোনাল ক্লাসিক (সাদা-কালো)", f: R(refA, "bw") },
    { n: "রঙিন ফিতা", f: R(refF, "green") },
    { n: "প্রতীকসহ ক্লাসিক (সবুজ)", f: R(refC, "green") },
    { n: "গোল আলো (নীল)", f: R(refE, "blue") },
    { n: "ঢেউ (লাল)", f: R(refD, "red") },
    { n: "নির্বাচনে (সবুজ)", f: R(refB, "green") }
  );
  POSTERS.forEach(function (p, i) { if (p.n === "সাদা-কালো ডায়াগোনাল") POSTERS.splice(i, 1); });
  LEAFLETS.unshift(
    { n: "প্রতীকসহ ক্লাসিক", f: R(refC, "bw") },
    { n: "গোল আলো", f: R(refE, "bw") },
    { n: "ঢেউ", f: R(refD, "bw") },
    { n: "নির্বাচনে", f: R(refB, "bw") }
  );
  FESTOONS.unshift(
    { n: "ফেস্টুন — প্রতীকসহ ক্লাসিক", f: R(refC, "bw") },
    { n: "ফেস্টুন — গোল আলো", f: R(refE, "bw") }
  );

  /* =========================================================
     Famous Bangladeshi election-poster styles (2026-12)
     All drawn in a 1080-wide space; v = H/1350 squeezes them into a square.
     Extra: up to 3 small photos on top (d.tops), a family line (d.lineage),
     and the line under the name (d.doa).
     ========================================================= */
  function NV(H) { var v = H / 1350; return { v: v, Y: function (y) { return y * v; }, S: function (s) { return s * (0.55 + 0.45 * v); } }; }
  function coverIn(c, im, x, y, w, h, gray) {
    var s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
    if (gray) c.filter = "grayscale(1)";
    c.drawImage(im, x + (w - iw) / 2, y + (h - ih) * 0.2, iw, ih); c.filter = "none";
  }
  /* small round photos (leaders / family) in a row; a = "left" | "right" | "center" */
  function topsRow(c, d, x, y, r, a, ring) {
    var L = (d.tops || []).filter(Boolean); if (!L.length) return 0;
    var gap = r * 0.35, tw = L.length * r * 2 + (L.length - 1) * gap;
    var x0 = a === "right" ? x - tw : a === "center" ? x - tw / 2 : x;
    L.forEach(function (im, i) {
      var cx = x0 + r + i * (2 * r + gap);
      c.save(); c.beginPath(); c.arc(cx, y, r + r * 0.09, 0, 7); c.fillStyle = ring || "#fff"; c.fill();
      c.beginPath(); c.arc(cx, y, r, 0, 7); c.clip(); c.fillStyle = "#ddd"; c.fillRect(cx - r, y - r, 2 * r, 2 * r);
      coverIn(c, im, cx - r, y - r, 2 * r, 2 * r); c.restore();
    });
    return tw;
  }
  function oneTop(c, im, cx, cy, r, ring, bgc) {
    c.save(); c.beginPath(); c.arc(cx, cy, r * 1.06, 0, 7); c.fillStyle = ring || "#fff"; c.fill();
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
    c.fillStyle = bgc ? rad(c, cx, cy, r, "#ffffff", bgc) : "#e9eee9"; c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    coverIn(c, im, cx - r, cy - r, 2 * r, 2 * r); c.restore();
  }
  /* text in several colours (vertical slices), like printed posters */
  function multi(c, t, x, y, o, cols) {
    var size = o.maxW ? fit(c, t, o.w || 900, o.size, o.f, o.maxW, o.min) : o.size;
    c.font = font(o.w || 900, size, o.f); var w = c.measureText(t).width;
    var left = o.a === "center" ? x - w / 2 : o.a === "right" ? x - w : x, n = cols.length;
    for (var i = 0; i < n; i++) {
      c.save(); c.beginPath(); c.rect(left + i * w / n - (i ? 0 : size), y - size * 1.6, w / n + (i === n - 1 ? size * 2 : 0) + (i ? 0 : size), size * 2.4); c.clip();
      T(c, t, x, y, { size: size, w: o.w || 900, f: o.f, c: cols[i], a: o.a, stroke: o.stroke, sw: o.sw }); c.restore();
    }
    return size;
  }
  /* festive election badge with balloons: "আসন্ন নির্বাচনে / <প্রতীক> মার্কায় / ভোট দিয়ে জয়যুক্ত করুন" */
  function greetB(c, txt, cx, cy, r, top, bot) {
    var cols = ["#e8243a", "#1e88e5", "#43a047", "#fdd835", "#8e24aa", "#fb8c00", "#00acc1"];
    c.save();
    for (var i = 0; i < 9; i++) { // confetti
      var a = Math.PI * (1.05 + i * 0.11), rr0 = r * (1.05 + (i % 3) * 0.08);
      c.save(); c.translate(cx + Math.cos(a) * rr0, cy - r * 0.35 + Math.sin(a) * rr0 * 0.75); c.rotate(i); c.fillStyle = cols[i % 7]; c.fillRect(-r * 0.03, -r * 0.012, r * 0.06, r * 0.024); c.restore();
    }
    for (var j = 0; j < 7; j++) { // balloons
      var bx = cx - r * 0.75 + j * r * 0.25, by = cy - r * 0.62 - Math.sin(j * 1.3) * r * 0.14, br = r * 0.13;
      c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by + br); c.lineTo(bx + 4, cy - r * 0.35); c.stroke();
      c.beginPath(); c.ellipse(bx, by, br * 0.85, br, 0, 0, 7); c.fillStyle = cols[j]; c.fill();
      c.beginPath(); c.ellipse(bx - br * 0.3, by - br * 0.35, br * 0.18, br * 0.28, -0.5, 0, 7); c.fillStyle = "rgba(255,255,255,.6)"; c.fill();
    }
    rr(c, cx - r * 0.7, cy - r * 0.47, r * 1.4, r * 0.3, r * 0.06); c.fillStyle = "#0b6b4f"; c.fill(); c.strokeStyle = "#ffd21f"; c.lineWidth = r * 0.025; c.stroke();
    T(c, top || "আসন্ন নির্বাচনে", cx, cy - r * 0.26, { size: r * 0.17, w: 700, f: H2, c: "#fff", a: "center", maxW: r * 1.3 });
    rr(c, cx - r, cy - r * 0.17, r * 2, r * 0.5, r * 0.12); c.fillStyle = "#e8243a"; c.fill(); c.strokeStyle = "#ffd21f"; c.lineWidth = r * 0.035; c.stroke();
    T(c, txt, cx, cy + r * 0.2, { size: r * 0.32, w: 900, f: H1, c: "#ffd21f", a: "center", maxW: r * 1.85, min: r * 0.14, stroke: "#7a0010", sw: r * 0.05 });
    rr(c, cx - r * 0.85, cy + r * 0.36, r * 1.7, r * 0.4, r * 0.2); c.fillStyle = "#0b6b4f"; c.fill(); c.strokeStyle = "#ffd21f"; c.lineWidth = r * 0.025; c.stroke();
    T(c, bot || "ভোট দিয়ে জয়যুক্ত করুন", cx, cy + r * 0.65, { size: r * 0.21, w: 800, f: H2, c: "#fff", a: "center", maxW: r * 1.55 });
    c.restore();
  }
  function nm(x) { return x.name + (x.nick ? " (" + x.nick + ")" : ""); }
  function doa(d) { return d.doa || "আপনাদের সকলের দোয়া ও সমর্থন প্রত্যাশী।"; }
  function postWord(x) { return x.isM ? "মেম্বার" : x.isW ? "মহিলা মেম্বার" : "চেয়ারম্যান"; }
  function wardTxt(x) { return x.hasWard ? x.wardNo + " " + x.wardLbl : ""; }

  /* N1 — sky poster: big pink post word, green wave with yellow name (most common UP poster) */
  function N1(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S;
    bg(c, W, H, lin(c, 0, 0, 0, H, ["#dceffa", "#f6fbff", "#fffbe6"]));
    if (x.toplabel) { T(c, x.toplabel, W / 2, Y(36), { size: S(24), w: 600, f: H2, c: "#222", a: "center", maxW: 700 }); }
    var tops = (d.tops || []).filter(Boolean), circR = Y(150);
    // top-left circle: first extra photo, otherwise the symbol
    if (tops[0]) oneTop(c, tops[0], 200, Y(225), circR, "#fff", "#0b8a4a");
    else { c.save(); c.shadowColor = "rgba(0,0,0,.18)"; c.shadowBlur = 20; c.beginPath(); c.arc(200, Y(225), circR + 10, 0, 7); c.fillStyle = "#fff"; c.fill(); c.restore(); sym2(c, d, x, 200, Y(225), circR, { ink: "#0b5d3b", ring: "#0b8a4a" }); }
    if (tops.length > 1) topsRow(c, { tops: tops.slice(1) }, 1040, Y(250), Y(52), "right");
    var ly = Y(100);
    if (x.lineage) ly = wrap(c, x.lineage, 720, Y(100), 640, S(50), { size: S(34), w: 700, f: H2, c: "#1d2f8f", a: "center", maxLines: 2 });
    // festive badge with the symbol
    var gy = Math.max(ly + Y(130), Y(tops.length > 1 ? 400 : 330));
    greetB(c, x.markay, 860, gy, Y(170));
    if (tops[0]) { c.save(); c.beginPath(); c.arc(330, Y(330), Y(78), 0, 7); c.fillStyle = "#fff"; c.fill(); c.restore(); sym2(c, d, x, 330, Y(330), Y(72), { ink: "#0b5d3b", ring: "#0b8a4a" }); }
    // candidate
    cutout(c, d, 470, Y(500), 610, Y(1200) - Y(500), { fallback: "rounded", ringC: "#fff" });
    // left column
    var py = Y(445);
    c.font = font(700, S(30), H2); var pt = "আসন্ন " + x.un, pw = Math.min(c.measureText(pt).width + 50, 470);
    rr(c, 230 - pw / 2, py - Y(42), pw, Y(58), Y(14)); c.fillStyle = lin(c, 0, 0, 470, 0, ["#e8186d", "#ff2d2d"]); c.fill();
    T(c, pt, 230, py, { size: S(30), w: 700, f: H2, c: "#fff", a: "center", maxW: pw - 30 });
    var yy = py + Y(22) + S(50);
    T(c, "পরিষদ", 230, yy, { size: S(52), w: 900, f: H1, c: "#111", a: "center" });
    multi(c, "নির্বাচনে", 230, yy + S(108), { size: S(112), f: H1, a: "center", maxW: 440, stroke: "#fff", sw: S(10) }, ["#0b8a4a", "#e8243a", "#1d2f8f", "#e8186d"]);
    var y = yy + S(108) + S(68);
    if (x.hasWard) { T(c, x.wardNo, 165, y, { size: S(54), w: 900, f: H1, c: "#e8243a", a: "right" }); T(c, x.wardLbl, 180, y, { size: S(40), w: 700, f: H2, c: "#111", maxW: 280 }); y += Y(60); }
    y = wrap(c, x.title, 230, y + Y(10), 430, S(46), { size: S(36), w: 700, f: H2, c: "#1565c0", a: "center", maxLines: k.v < 0.9 ? 1 : 2 });
    T(c, postWord(x), 240, Y(1150) - S(150) * 0.98, { size: S(x.isW ? 120 : 170), w: 900, f: H1, c: "#e8186d", a: "center", maxW: 470, stroke: "#fff", sw: S(14) });
    T(c, "পদপ্রার্থী", 255, Y(1150), { size: S(150), w: 900, f: H1, c: "#0b5d3b", a: "center", maxW: 500, stroke: "#fff", sw: S(14) });
    // green wave
    c.beginPath(); c.moveTo(0, Y(1190)); c.bezierCurveTo(300, Y(1150), 700, Y(1230), W, Y(1160)); c.lineTo(W, H); c.lineTo(0, H); c.closePath();
    c.fillStyle = "#ffe600"; c.fill();
    c.beginPath(); c.moveTo(0, Y(1205)); c.bezierCurveTo(300, Y(1165), 700, Y(1245), W, Y(1176)); c.lineTo(W, H); c.lineTo(0, H); c.closePath();
    c.fillStyle = "#0b5d2e"; c.fill();
    T(c, "জনাব", 40, Y(1238), { size: S(30), w: 700, f: H2, c: "#ffe600" });
    T(c, nm(x), W / 2, Y(1290), { size: S(78), w: 900, f: H1, c: "#ffe600", a: "center", maxW: 1000 });
    T(c, doa(d), W / 2, Y(1325), { size: S(26), w: 600, f: H2, c: "#fff", a: "center", maxW: 900 });
    T(c, "প্রচারে: " + x.prochare + (x.dateShort ? "  ·  " + x.dateShort : ""), W / 2, H - Y(6), { size: S(17), w: 600, f: H2, c: "#ffe600", a: "center", maxW: 1000 });
  }

  /* N2 — cream poster with red swoosh, commitments note, "… হিসেবে দেখতে চাই" */
  function N2(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S, red = "#c4161c";
    bg(c, W, H, "#fbf3d9");
    c.fillStyle = rad(c, 780, Y(500), 700, "rgba(255,255,255,.75)", "rgba(255,255,255,0)"); c.fillRect(0, 0, W, H);
    if (x.toplabel) T(c, x.toplabel, W / 2, Y(34), { size: S(22), w: 600, f: H2, c: "#5a2a00", a: "center", maxW: 600 });
    var tw = topsRow(c, d, 50, Y(125), Y(62), "left", "#fff");
    sym2(c, d, x, 940, Y(150), Y(95), { ink: "#0b5d3b", ring: "#0b8a4a" });
    T(c, x.markay + " ভোট দিন", 940, Y(285), { size: S(24), w: 800, f: H2, c: "#0b5d3b", a: "center", maxW: 240 });
    var y = Y(tw ? 250 : 120);
    if (x.lineage) y = wrap(c, x.lineage, 50, y, 640, S(36), { size: S(26), w: 600, f: H2, c: "#5a2a00", maxLines: 2 }) + Y(6);
    y = wrap(c, x.top1, 50, y + Y(20), 640, S(44), { size: S(34), w: 700, f: H2, c: "#222", maxLines: 2 });
    y = wrap(c, x.title, 50, y + Y(6), 640, S(40), { size: S(30), w: 600, f: H2, c: "#0b5d3b", maxLines: 2 });
    y = wrap(c, nm(x), 50, y + Y(80), 660, S(96), { size: S(86), w: 900, f: H1, c: red, maxLines: 2 });
    c.font = font(900, S(70), H1); var pw = c.measureText(postWord(x)).width + 40;
    rr(c, 50, y - Y(30), pw, Y(100), 8); c.fillStyle = red; c.fill();
    T(c, postWord(x), 50 + pw / 2, y + Y(46), { size: S(70), w: 900, f: H1, c: "#fff", a: "center" });
    T(c, "হিসেবে দেখতে চাই", 50 + pw + 18, y + Y(42), { size: S(42), w: 800, f: H2, c: "#222", maxW: 640 - pw });
    // commitments note
    var nx = 700, ny = Y(330), nw = 340, nh = Y(320);
    c.save(); c.translate(nx + nw / 2, ny + nh / 2); c.rotate(0.03); c.shadowColor = "rgba(0,0,0,.2)"; c.shadowBlur = 14; c.shadowOffsetY = 6;
    c.fillStyle = "#fff6a8"; c.fillRect(-nw / 2, -nh / 2, nw, nh); c.shadowColor = "transparent";
    c.beginPath(); c.arc(0, -nh / 2 + 10, 12, 0, 7); c.fillStyle = red; c.fill();
    x.commits.slice(0, 5).forEach(function (t, i) { check(c, -nw / 2 + 22, -nh / 2 + Y(58) + i * Y(56), 18, "#0b8a4a"); T(c, t, -nw / 2 + 52, -nh / 2 + Y(64) + i * Y(56), { size: S(22), w: 600, f: H2, c: "#222", maxW: nw - 66 }); });
    c.restore();
    // red swoosh
    c.beginPath(); c.moveTo(0, Y(1030)); c.bezierCurveTo(300, Y(960), 600, Y(1150), W, Y(1080)); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = "#8f0d12"; c.fill();
    c.beginPath(); c.moveTo(0, Y(1060)); c.bezierCurveTo(300, Y(990), 600, Y(1180), W, Y(1110)); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = red; c.fill();
    cutout(c, d, 440, Y(560), 640, H - Y(560), { fallback: "rounded", ringC: "#fff" });
    wrap(c, doa(d), 50, Y(1190), 440, S(42), { size: S(32), w: 800, f: H2, c: "#fff", maxLines: 2 });
    T(c, "প্রচারে: " + x.prochare, 50, Y(1310), { size: S(20), w: 600, f: H2, c: "#ffe9e9", maxW: 420 });
  }

  /* N3 — newspaper style, plain black & white */
  function N3(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S, p = PAL.bw;
    bg(c, W, H, "#fff");
    c.strokeStyle = "#111"; c.lineWidth = 6; c.strokeRect(14, 14, W - 28, H - 28); c.lineWidth = 2; c.strokeRect(26, 26, W - 52, H - 52);
    if (x.toplabel) T(c, x.toplabel, W / 2, Y(68), { size: S(24), w: 600, f: H2, c: "#111", a: "center", maxW: 700 });
    T(c, x.postLine, W / 2, Y(175), { size: S(100), w: 900, f: H1, c: "#111", a: "center", maxW: 960 });
    var y = Y(225);
    if (x.lineage) y = wrap(c, x.lineage, W / 2, y + Y(10), 900, S(36), { size: S(28), w: 600, f: H2, c: "#111", a: "center", maxLines: 2 });
    T(c, x.top1, W / 2, y + Y(22), { size: S(30), w: 700, f: H2, c: "#111", a: "center", maxW: 960 });
    var top = y + Y(50);
    topsRow(c, d, 60, top + Y(50), Y(45), "left", "#111");
    sym2(c, d, x, 265, top + Y(310), Y(170), { ink: "#111", ring: "#111", gray: true });
    tag(c, x.markay + " ভোট দিন", 265, top + Y(560), S(30), p);
    c.save(); c.fillStyle = "#111"; c.fillRect(540, top, 490, Y(640)); c.restore();
    c.fillStyle = "#fff"; c.fillRect(548, top + 8, 474, Y(640) - 16);
    photo(c, d, "rect", 548, top + 8, 474, Y(640) - 16, { gray: true, forceCrop: true, ph: "#ddd", phFg: "#999" });
    nameBand(c, x, top + Y(670), Y(120), W, p);
    var by = wrap(c, x.title, W / 2, top + Y(850), 940, S(40), { size: S(32), w: 700, f: H2, c: "#111", a: "center", maxLines: 2 });
    wrap(c, doa(d), W / 2, by + Y(14), 940, S(40), { size: S(32), w: 800, f: H2, c: "#111", a: "center", maxLines: 2 });
    T(c, "প্রচারে: " + x.prochare, W / 2, H - Y(46), { size: S(22), w: 600, f: H2, c: "#111", a: "center", maxW: 960 });
  }

  /* N4 — green & red flag style, "নির্বাচনে" in white */
  function N4(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S;
    bg(c, W, H, lin(c, 0, 0, W, H, ["#0f7a55", "#06553a"]));
    stripes(c, W, H, "#fff", 60, 0.04);
    c.beginPath(); c.arc(720, Y(640), Y(380), 0, 7); c.fillStyle = "#e8243a"; c.fill();
    c.beginPath(); c.arc(720, Y(640), Y(400), 0, 7); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 4; c.stroke();
    if (x.toplabel) T(c, x.toplabel, W / 2, Y(40), { size: S(24), w: 600, f: H2, c: "#fff", a: "center", maxW: 700 });
    var tw = topsRow(c, d, 50, Y(120), Y(55), "left", "#ffd21f");
    cutout(c, d, 420, Y(240), 600, Y(1040) - Y(240), { fallback: "circle", ringC: "#fff", clip: [0, 0, W, Y(1040)] });
    var y = Y(tw ? 250 : 170);
    y += S(40); T(c, "আসন্ন " + x.un, 50, y, { size: S(34), w: 700, f: H2, c: "#fff", maxW: 420 });
    y += S(56); T(c, "পরিষদ", 50, y, { size: S(46), w: 800, f: H1, c: "#ffd21f" });
    y += S(118); T(c, "নির্বাচনে", 40, y, { size: S(120), w: 900, f: H1, c: "#fff", maxW: 440, stroke: "#b3122b", sw: S(12) });
    y += S(76);
    if (x.hasWard) { T(c, wardTxt(x), 50, y, { size: S(38), w: 700, f: H2, c: "#fff", maxW: 400 }); y += Y(60); }
    T(c, x.postPade, 50, y, { size: S(56), w: 900, f: H1, c: "#ffd21f", maxW: 420 });
    y = wrap(c, x.title, 50, y + Y(56), 380, S(38), { size: S(30), w: 600, f: H2, c: "#fff", maxLines: 2 });
    if (x.lineage) y = wrap(c, x.lineage, 50, y + Y(4), 380, S(32), { size: S(24), w: 500, f: H2, c: "#d8f3e6", maxLines: k.v < 0.9 ? 2 : 3 });
    sym2(c, d, x, 190, Math.min(Math.max(Y(930), y + Y(110)), Y(1060) - Y(130)), Y(115), { ink: "#0b5d3b", ring: "#ffd21f", rw: 10 });
    c.fillStyle = "#b3122b"; c.fillRect(0, Y(1060), W, Y(150));
    c.fillStyle = "#ffd21f"; c.fillRect(0, Y(1060), W, Y(8)); c.fillRect(0, Y(1202), W, Y(8));
    T(c, nm(x) + "-কে", W / 2, Y(1160), { size: S(78), w: 900, f: H1, c: "#fff", a: "center", maxW: 1000 });
    T(c, x.markay + " ভোট দিন", W / 2, Y(1270), { size: S(54), w: 900, f: H1, c: "#ffd21f", a: "center", maxW: 1000 });
    T(c, doa(d) + "   প্রচারে: " + x.prochare, W / 2, H - Y(24), { size: S(20), w: 600, f: H2, c: "#e6fff3", a: "center", maxW: 1040 });
  }

  /* N5 — royal navy & gold, salam to voters */
  function N5(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S, gold = "#f4c542";
    bg(c, W, H, lin(c, 0, 0, W, H, ["#0b1f4d", "#123a80", "#0b1f4d"]));
    c.fillStyle = rad(c, 760, Y(560), 620, "rgba(120,170,255,.35)", "rgba(0,0,0,0)"); c.fillRect(0, 0, W, H);
    rings(c, 760, Y(600), 200, 70, 6, "#fff", 0.06, 3);
    if (x.toplabel) T(c, x.toplabel, W / 2, Y(40), { size: S(24), w: 600, f: H2, c: gold, a: "center", maxW: 700 });
    var tw = topsRow(c, d, 50, Y(125), Y(55), "left", gold);
    cutout(c, d, 400, Y(260), 680, Y(1150) - Y(260), { fallback: "rounded", ringC: gold, glow: "rgba(255,220,120,.6)", clip: [0, 0, W, Y(1150)] });
    var y = Y(tw ? 270 : 170);
    T(c, "সুপ্রিয় ভোটারবৃন্দ", 50, y, { size: S(36), w: 700, f: H2, c: "#fff", maxW: 420 });
    y += S(50); T(c, "আসসালামু আলাইকুম", 50, y, { size: S(34), w: 700, f: H2, c: gold, maxW: 420 });
    y += S(72); T(c, "আসন্ন " + x.un + " পরিষদ", 50, y, { size: S(32), w: 700, f: H2, c: "#fff", maxW: 430 });
    y += S(106); T(c, "নির্বাচনে", 46, y, { size: S(104), w: 900, f: H1, c: gold, maxW: 440 });
    y += S(72);
    if (x.hasWard) { T(c, wardTxt(x), 50, y, { size: S(36), w: 700, f: H2, c: "#fff", maxW: 420 }); y += Y(56); }
    T(c, x.postPade, 50, y, { size: S(58), w: 900, f: H1, c: "#fff", maxW: 420 });
    y = wrap(c, doa(d), 50, y + Y(60), 380, S(40), { size: S(30), w: 600, f: H2, c: "#dfe8ff", maxLines: 3 });
    sym2(c, d, x, 175, Math.max(y + Y(130), Y(960)), Y(110), { ink: "#0b1f4d", ring: gold, rw: 8 });
    poly(c, [0, Y(1150), W, Y(1110), W, H, 0, H], gold);
    poly(c, [0, Y(1170), W, Y(1130), W, H, 0, H], "#0b1f4d");
    if (x.lineage) T(c, x.lineage, W / 2, Y(1185), { size: S(24), w: 600, f: H2, c: gold, a: "center", maxW: 1000 });
    T(c, nm(x), W / 2, Y(1265), { size: S(80), w: 900, f: H1, c: gold, a: "center", maxW: 1000 });
    T(c, x.title + "  ·  " + x.markay + " ভোট দিন", W / 2, Y(1320), { size: S(24), w: 600, f: H2, c: "#fff", a: "center", maxW: 1020 });
  }

  /* N6 — colourful banner style with framed border */
  function N6(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S;
    bg(c, W, H, "#fff");
    c.fillStyle = "#0b8a4a"; c.fillRect(0, 0, W, 22); c.fillRect(0, H - 22, W, 22); c.fillRect(0, 0, 22, H); c.fillRect(W - 22, 0, 22, H);
    c.strokeStyle = "#e8243a"; c.lineWidth = 5; c.strokeRect(32, 32, W - 64, H - 64);
    c.fillStyle = rad(c, 300, Y(830), 420, "rgba(11,138,74,.16)", "rgba(11,138,74,0)"); c.fillRect(0, 0, W, H);
    var tops = (d.tops || []).filter(Boolean);
    if (tops[0]) oneTop(c, tops[0], 120, Y(140), Y(70), "#0b8a4a");
    if (tops[1]) oneTop(c, tops[1], W - 120, Y(140), Y(70), "#0b8a4a");
    if (tops[2]) oneTop(c, tops[2], 120, Y(300), Y(55), "#0b8a4a");
    T(c, x.toplabel || "বিসমিল্লাহির রাহমানির রাহিম", W / 2, Y(80), { size: S(26), w: 700, f: H2, c: "#e8243a", a: "center", maxW: 640 });
    T(c, "আসন্ন " + x.un + " পরিষদ", W / 2, Y(150), { size: S(42), w: 800, f: H2, c: "#0b5d3b", a: "center", maxW: 700 });
    var yN = Y(160) + S(150);
    multi(c, "নির্বাচনে", W / 2, yN, { size: S(150), f: H1, a: "center", maxW: 700, stroke: "#fff", sw: S(8) }, ["#e8243a", "#0b8a4a", "#1d2f8f"]);
    var bt = yN + Y(40), bh = S(92);
    // post in two coloured boxes
    var pw1 = postWord(x), pw2 = "পদপ্রার্থী"; c.font = font(900, S(64), H1);
    var w1 = c.measureText(pw1).width + 40, w2 = c.measureText(pw2).width + 40, sx = W / 2 - (w1 + w2 + 12) / 2;
    rr(c, sx, bt, w1, bh, 10); c.fillStyle = "#e8243a"; c.fill(); T(c, pw1, sx + w1 / 2, bt + bh * 0.72, { size: S(64), w: 900, f: H1, c: "#fff", a: "center" });
    rr(c, sx + w1 + 12, bt, w2, bh, 10); c.fillStyle = "#0b8a4a"; c.fill(); T(c, pw2, sx + w1 + 12 + w2 / 2, bt + bh * 0.72, { size: S(64), w: 900, f: H1, c: "#fff", a: "center" });
    var y = bt + bh + S(44);
    if (x.hasWard) { T(c, wardTxt(x) + " জনগণের প্রিয়", W / 2, y, { size: S(32), w: 700, f: H2, c: "#1d2f8f", a: "center", maxW: 800 }); y += Y(46); }
    if (x.lineage) wrap(c, x.lineage, W / 2, y, 860, S(34), { size: S(26), w: 600, f: H2, c: "#444", a: "center", maxLines: 2 });
    cutout(c, d, 50, Y(560), 540, Y(1140) - Y(560), { fallback: "rounded", ringC: "#0b8a4a" });
    sym2(c, d, x, 820, Y(760), Y(150), { ink: "#0b5d3b", ring: "#e8243a", rw: 10 });
    T(c, x.markay + " ভোট দিন", 820, Y(975), { size: S(44), w: 900, f: H1, c: "#e8243a", a: "center", maxW: 420 });
    wrap(c, x.title, 820, Y(1035), 400, S(38), { size: S(30), w: 700, f: H2, c: "#0b5d3b", a: "center", maxLines: 2 });
    rr(c, 60, Y(1150), W - 120, Y(110), Y(55)); c.fillStyle = "#e8243a"; c.fill();
    T(c, nm(x), W / 2, Y(1228), { size: S(70), w: 900, f: H1, c: "#fff", a: "center", maxW: W - 200 });
    T(c, doa(d) + "  প্রচারে: " + x.prochare, W / 2, Y(1296), { size: S(22), w: 600, f: H2, c: "#222", a: "center", maxW: W - 120 });
  }

  /* N7 — festive poster: balloons badge with the symbol */
  function N7(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S;
    bg(c, W, H, lin(c, 0, 0, 0, H, ["#fff4f8", "#fffdf2", "#eef9ff"]));
    var cols = ["#e8243a", "#1e88e5", "#43a047", "#fdd835", "#8e24aa", "#fb8c00"];
    for (var i = 0; i < 70; i++) { var px = (i * 157) % W, py = ((i * 263) % 1350) * k.v; c.save(); c.translate(px, py); c.rotate(i); c.globalAlpha = .5; c.fillStyle = cols[i % 6]; c.fillRect(-6, -2.5, 12, 5); c.restore(); }
    if (x.toplabel) T(c, x.toplabel, W / 2, Y(40), { size: S(24), w: 600, f: H2, c: "#333", a: "center", maxW: 700 });
    topsRow(c, d, W - 40, Y(105), Y(48), "right", "#e8243a");
    greetB(c, x.markay, 330, Y(330), Y(230));
    cutout(c, d, 500, Y(380), 580, Y(1170) - Y(380), { fallback: "rounded", ringC: "#e8243a", clip: [0, 0, W, Y(1170)] });
    var y = Y(660);
    if (x.lineage) y = wrap(c, x.lineage, 50, y, 450, S(36), { size: S(26), w: 600, f: H2, c: "#1d2f8f", maxLines: 3 }) + Y(10);
    T(c, x.postLine, 50, y + Y(40), { size: S(46), w: 900, f: H1, c: "#e8243a", maxW: 440 });
    y = wrap(c, x.place, 50, y + Y(90), 440, S(38), { size: S(30), w: 700, f: H2, c: "#333", maxLines: 2 });
    sym2(c, d, x, 180, Math.max(y + Y(120), Y(960)), Y(110), { ink: "#0b5d3b", ring: "#0b8a4a" });
    c.fillStyle = "#0b5d3b"; c.fillRect(0, Y(1170), W, H - Y(1170)); c.fillStyle = "#ffd21f"; c.fillRect(0, Y(1170), W, Y(8));
    T(c, nm(x), W / 2, Y(1255), { size: S(76), w: 900, f: H1, c: "#ffd21f", a: "center", maxW: 1000 });
    T(c, doa(d) + "  ·  " + x.markay + " ভোট দিন", W / 2, Y(1315), { size: S(26), w: 600, f: H2, c: "#fff", a: "center", maxW: 1020 });
  }

  /* N8 — green arch with gold frame */
  function N8(c, W, H, d, x) {
    var k = NV(H), Y = k.Y, S = k.S, gold = "#e9c46a";
    bg(c, W, H, lin(c, 0, 0, 0, H, ["#0a4d34", "#0f6b47", "#073826"]));
    dots(c, W, H, "#fff", 46, 2, 0.08);
    if (x.toplabel) T(c, x.toplabel, W / 2, Y(48), { size: S(28), w: 700, f: H2, c: gold, a: "center", maxW: 700 });
    if (x.lineage) wrap(c, x.lineage, W / 2, Y(96), 900, S(34), { size: S(26), w: 600, f: H2, c: "#e6f5ec", a: "center", maxLines: 2 });
    var tops = (d.tops || []).filter(Boolean);
    if (tops[0]) oneTop(c, tops[0], 120, Y(300), Y(72), gold);
    if (tops[1]) oneTop(c, tops[1], W - 120, Y(300), Y(72), gold);
    if (tops[2]) oneTop(c, tops[2], 120, Y(480), Y(60), gold);
    var ax = 250, aw = 580, ay = Y(170), ah = Y(760);
    c.save(); shapePath(c, "arch", ax - 14, ay - 14, aw + 28, ah + 28); c.fillStyle = gold; c.fill(); c.restore();
    c.save(); shapePath(c, "arch", ax, ay, aw, ah); c.fillStyle = rad(c, ax + aw / 2, ay + ah * 0.45, aw * 0.8, "#e9fff3", "#8fd1ae"); c.fill(); c.clip();
    if (d.photo && d.cut) { var im = d.photo, s = Math.min(aw / im.width, ah / im.height) * 1.05 * (d.zoom || 1); c.drawImage(im, ax + (aw - im.width * s) / 2 + (d.px || 0) * aw, ay + ah - im.height * s + (d.py || 0) * ah, im.width * s, im.height * s); }
    else if (d.photo) coverIn(c, d.photo, ax, ay, aw, ah);
    else photo(c, d, "rect", ax, ay, aw, ah, {});
    c.restore();
    sym2(c, d, x, 860, Y(830), Y(105), { ink: "#0a4d34", ring: gold, rw: 8 });
    T(c, nm(x), W / 2, Y(1020), { size: S(80), w: 900, f: H1, c: gold, a: "center", maxW: 1000 });
    T(c, x.top1, W / 2, Y(1075), { size: S(30), w: 700, f: H2, c: "#fff", a: "center", maxW: 1000 });
    T(c, (x.hasWard ? wardTxt(x) + " " : "") + x.postPade + " " + x.markay + " ভোট দিন", W / 2, Y(1140), { size: S(42), w: 900, f: H1, c: "#fff", a: "center", maxW: 1000 });
    c.fillStyle = gold; c.fillRect(0, Y(1200), W, H - Y(1200));
    T(c, doa(d), W / 2, Y(1262), { size: S(34), w: 800, f: H2, c: "#0a4d34", a: "center", maxW: 1000 });
    T(c, "প্রচারে: " + x.prochare, W / 2, Y(1318), { size: S(22), w: 600, f: H2, c: "#0a4d34", a: "center", maxW: 1000 });
  }

  var NEWP = [
    ["আকাশি — বড় পদ লেখা", N1], ["ক্রিম-লাল (প্রতিশ্রুতিসহ)", N2], ["খবরের কাগজ (সাদা-কালো)", N3], ["সবুজ-লাল পতাকা", N4],
    ["নীল-সোনালি (সালাম)", N5], ["রঙিন ব্যানার ধাঁচ", N6], ["উৎসবের রঙে ভোট চাই", N7], ["সবুজ খিলান", N8]
  ];
  POSTERS.unshift.apply(POSTERS, NEWP.map(function (p) { return { n: p[0], f: p[1], nw: true }; }));
  SQUARES.unshift.apply(SQUARES, NEWP.map(function (p) { return { n: "ফেসবুক — " + p[0], f: p[1], nw: true }; }));

  var KINDS = {
    poster:  { W: 1080, H: 1350, list: POSTERS },
    leaflet: { W: 2480, H: 3508, list: LEAFLETS },
    cover:   { W: 1640, H: 624,  list: COVERS },
    frame:   { W: 1080, H: 1080, list: FRAMES },
    festoon: { W: 2700, H: 3600, list: FESTOONS },
    story:   { W: 1080, H: 1920, list: STORIES },
    square:  { W: 1080, H: 1080, list: SQUARES },
    banner:  { W: 3000, H: 1200, list: BANNERS }
  };
  function draw(cv, kind, i, d, scale) {
    var k = KINDS[kind], t = k.list[i], s = scale || 1;
    cv.width = Math.round(k.W * s); cv.height = Math.round(k.H * s);
    var c = cv.getContext("2d"); c.setTransform(s, 0, 0, s, 0, 0);
    var fs = FSTY[d.font] || FSTY.poster; H1 = fs[0]; H2 = fs[1]; F.b = fs[2] || '"Noto Sans Bengali","Anek Bangla",sans-serif';
    c.clearRect(0, 0, k.W, k.H); t.f(c, k.W, k.H, d, D(d));
    if (d.bw) { // black & white copy of any design
      c.setTransform(1, 0, 0, 1, 0, 0);
      var px = c.getImageData(0, 0, cv.width, cv.height), q = px.data;
      for (var j = 0; j < q.length; j += 4) { var g = q[j] * 0.3 + q[j + 1] * 0.59 + q[j + 2] * 0.11; g = g < 128 ? g * 0.92 : Math.min(255, g * 1.04); q[j] = q[j + 1] = q[j + 2] = g; }
      c.putImageData(px, 0, 0);
    }
  }
  window.PK = { KINDS: KINDS, draw: draw, fonts: ['400 40px "Kalpurush"', '700 40px "Kalpurush"', '400 40px "SolaimanLipi"', '700 40px "SolaimanLipi"', '900 40px "Noto Sans Bengali"', '700 40px "Hind Siliguri"', '700 40px "Atma"', '800 40px "Baloo Da 2"', '600 40px "Baloo Da 2"', '900 40px "Noto Serif Bengali"', '700 40px "Noto Serif Bengali"', '800 40px "Anek Bangla"', '600 40px "Anek Bangla"', '700 40px "Tiro Bangla"', '400 40px "Galada"', '500 40px "Noto Sans Bengali"', '700 40px "Noto Sans Bengali"'] };
})();
