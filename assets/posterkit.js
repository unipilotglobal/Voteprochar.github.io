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
    if (d.symImg) {
      c.save(); c.beginPath(); c.arc(cx, cy, r * 0.84, 0, 7); c.clip();
      if (o.gray) c.filter = "grayscale(1)";
      var im = d.symImg, s = Math.min(r * 1.45 / im.width, r * 1.45 / im.height);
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

  /* ---------- derived text ---------- */
  function D(d) {
    var u = (d.union || "").trim(), un = u ? (/ইউনিয়ন/.test(u) ? u : u + " ইউনিয়ন") : "আপনার ইউনিয়ন";
    var place = (d.ward ? d.ward + " নং ওয়ার্ড, " : "") + un;
    var ph = window.PH && PH[d.phase || 0], dt = "";
    if (ph) { var p = ph.vote.split("-").map(Number), wd = ["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"][new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()]; dt = bdate(ph.vote) + " " + bn(p[0]) + ", " + wd; }
    var post = d.post || "চেয়ারম্যান";
    return {
      name: d.name || "আপনার নাম", post: post, postLine: post + " পদপ্রার্থী", un: un, place: place,
      area: [d.upazila ? d.upazila + " উপজেলা" : "", d.district ? d.district + " জেলা" : ""].filter(Boolean).join(", "),
      title: d.title || "জনগণের সেবক", sym: d.sym || "প্রতীক", symLine: (d.sym || "প্রতীক") + " মার্কায় ভোট দিন",
      slogan: d.slogan || "উন্নয়নের পথে, সবার সাথে", date: dt, dateShort: ph ? "ভোট " + bdate(ph.vote) : "",
      elec: "ইউনিয়ন পরিষদ নির্বাচন ২০২৭", phone: d.phone ? bn(d.phone) : "",
      commits: (d.commits && d.commits.length ? d.commits : ["রাস্তাঘাট ও ড্রেনের উন্নয়ন", "ঘুষ ও দালালমুক্ত ইউনিয়ন পরিষদ", "সরকারি ভাতা সঠিক মানুষের হাতে", "যুবকদের কাজের সুযোগ", "নারী ও শিশুর নিরাপত্তা"]).slice(0, 6),
      bio: d.bio || "এলাকার সন্তান হিসেবে দীর্ঘদিন মানুষের পাশে আছি। আপনাদের দোয়া ও সমর্থন পেলে সৎ ও স্বচ্ছভাবে ইউনিয়নের উন্নয়নে কাজ করব।",
      printer: d.printer || "ছাপাখানার নাম, ঠিকানা ও তারিখ এখানে লিখুন"
    };
  }

  /* =========================================================
     DIGITAL POSTERS 1080 x 1350 (for Facebook / WhatsApp)
     ========================================================= */
  var POSTERS = [
  { n: "সবুজ-লাল ক্লাসিক", f: function (c, W, H, d, x) {
      bg(c, W, H, lin(c, 0, 0, W, H, ["#0c7a58", "#06402f"]));
      map(c, -120, 120, 760, "#fff", .06); stripes(c, W, H, "#fff", 46, .03);
      rings(c, 790, 470, 300, 60, 5, "#fff", .06, 3);
      c.fillStyle = "#e8243a"; c.fillRect(0, 0, W, 14); c.fillStyle = "#f6c445"; c.fillRect(0, H - 14, W, 14);
      T(c, x.elec, 60, 100, { size: 40, w: 600, c: "#f6d77a", f: F.b, maxW: 600 });
      photo(c, d, "arch", 560, 150, 450, 620, { ring: 12, ringC: "#f6c445" });
      ribbon(c, 0, 640, 700, 96, "#e8243a");
      T(c, x.postLine, 60, 705, { size: 52, w: 700, c: "#fff", maxW: 590 });
      T(c, x.name, 60, 860, { size: 104, w: 800, c: "#fff", maxW: 960, shadow: "rgba(0,0,0,.35)" });
      c.fillStyle = "#e8243a"; c.fillRect(64, 890, 220, 10);
      T(c, x.place, 60, 960, { size: 46, w: 600, c: "#f6d77a", f: F.b, maxW: 960 });
      T(c, x.area, 60, 1012, { size: 34, w: 500, c: "rgba(255,255,255,.8)", f: F.b, maxW: 960 });
      symbol(c, d, 170, 1150, 110, {});
      T(c, x.sym, 310, 1135, { size: 78, w: 800, c: "#f6c445", maxW: 700 });
      T(c, "মার্কায় ভোট দিন", 310, 1205, { size: 48, w: 700, c: "#fff", maxW: 700 });
      if (x.dateShort) { rr(c, 640, 1240, 380, 70, 35); c.fillStyle = "#fff"; c.fill(); T(c, x.dateShort, 830, 1290, { size: 36, w: 700, c: "#0a3d2e", a: "center", maxW: 350 }); }
  } },
  { n: "সাদা পরিচ্ছন্ন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fbfaf6"); dots(c, W, H, "#0b6b4f", 36, 2, .08);
      c.fillStyle = "#0b6b4f"; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 330); c.quadraticCurveTo(W / 2, 430, 0, 330); c.fill();
      map(c, 700, -40, 420, "#fff", .08);
      T(c, x.elec, W / 2, 90, { size: 44, w: 600, c: "#f6d77a", a: "center", f: F.b, maxW: 900 });
      T(c, x.title, W / 2, 160, { size: 40, w: 500, c: "#fff", a: "center", f: F.b, maxW: 900 });
      photo(c, d, "circle", W / 2 - 230, 210, 460, 460, { ring: 14, ringC: "#fff" });
      c.beginPath(); c.arc(W / 2, 440, 252, 0, 7); c.strokeStyle = "#e8243a"; c.lineWidth = 6; c.stroke();
      T(c, x.name, W / 2, 790, { size: 96, w: 800, c: "#0a3d2e", a: "center", maxW: 980 });
      rr(c, W / 2 - 250, 818, 500, 70, 35); c.fillStyle = "#e8243a"; c.fill();
      T(c, x.postLine, W / 2, 866, { size: 40, w: 700, c: "#fff", a: "center", maxW: 460 });
      T(c, x.place, W / 2, 950, { size: 44, w: 600, c: "#14231c", a: "center", f: F.b, maxW: 980 });
      T(c, x.area, W / 2, 1000, { size: 32, w: 500, c: "#5b6b63", a: "center", f: F.b, maxW: 980 });
      rr(c, 80, 1050, W - 160, 230, 30); c.fillStyle = "#0b6b4f"; c.fill();
      symbol(c, d, 230, 1165, 92, {});
      T(c, x.sym, 360, 1150, { size: 70, w: 800, c: "#f6c445", maxW: 600 });
      T(c, "মার্কায় ভোট দিন" + (x.dateShort ? " · " + x.dateShort : ""), 360, 1215, { size: 38, w: 600, c: "#fff", maxW: 600 });
  } },
  { n: "রাজকীয় নীল-সোনালি", f: function (c, W, H, d, x) {
      bg(c, W, H, rad(c, W / 2, 500, 900, "#16407a", "#0a1f3f"));
      map(c, 280, 220, 520, "#f2c14e", .07);
      c.strokeStyle = "#e3b64a"; c.lineWidth = 4; c.strokeRect(30, 30, W - 60, H - 60); c.lineWidth = 1.5; c.strokeRect(44, 44, W - 88, H - 88);
      frame4(c, W, H, 56, 70, "#e3b64a");
      T(c, "সকলের দোয়া ও সমর্থন প্রার্থী", W / 2, 140, { size: 44, w: 600, c: "#f2d27a", a: "center", f: F.s, maxW: 880 });
      photo(c, d, "arch", W / 2 - 200, 180, 400, 480, { ring: 10, ringC: "#e3b64a" });
      T(c, x.name, W / 2, 790, { size: 100, w: 700, c: "#fff", a: "center", f: F.s, maxW: 940 });
      T(c, x.postLine, W / 2, 860, { size: 52, w: 700, c: "#f2c14e", a: "center", maxW: 900 });
      T(c, x.place, W / 2, 930, { size: 42, w: 500, c: "#fff", a: "center", f: F.b, maxW: 900 });
      c.fillStyle = "#e3b64a"; c.fillRect(W / 2 - 160, 965, 320, 3);
      symbol(c, d, W / 2, 1100, 105, { ring: "#e3b64a" });
      T(c, x.symLine, W / 2, 1265, { size: 54, w: 800, c: "#f2c14e", a: "center", maxW: 900 });
  } },
  { n: "পতাকার রঙে", f: function (c, W, H, d, x) {
      bg(c, W, H, "#006a4e"); map(c, 560, 600, 560, "#000", .08);
      c.beginPath(); c.arc(W / 2 - 40, 470, 360, 0, 7); c.fillStyle = "#e8243a"; c.fill();
      rings(c, W / 2 - 40, 470, 380, 34, 4, "#fff", .08, 2);
      photo(c, d, "circle", W / 2 - 340, 170, 600, 600, { ring: 0 });
      c.fillStyle = "#fff"; rr(c, 0, 850, W, 500, 0); c.fill();
      c.fillStyle = "#f6c445"; c.fillRect(0, 850, W, 12);
      T(c, x.elec, 60, 80, { size: 36, w: 600, c: "#fff", f: F.b, maxW: 700 });
      T(c, x.name, 60, 960, { size: 92, w: 800, c: "#006a4e", maxW: 690 });
      T(c, x.postLine, 60, 1030, { size: 46, w: 700, c: "#e8243a", maxW: 690 });
      T(c, x.place, 60, 1090, { size: 38, w: 600, c: "#14231c", f: F.b, maxW: 690 });
      T(c, x.area, 60, 1135, { size: 30, w: 500, c: "#5b6b63", f: F.b, maxW: 690 });
      T(c, x.slogan, 60, 1230, { size: 40, w: 400, c: "#006a4e", f: F.g, maxW: 690 });
      symbol(c, d, 900, 1060, 120, { ring: "#006a4e" });
      T(c, "মার্কায় ভোট দিন", 900, 1235, { size: 40, w: 800, c: "#e8243a", a: "center", maxW: 300 });
      if (x.dateShort) T(c, x.dateShort, 900, 1290, { size: 30, w: 600, c: "#14231c", a: "center", f: F.b, maxW: 300 });
  } },
  { n: "মেরুন-হলুদ", f: function (c, W, H, d, x) {
      bg(c, W, H, lin(c, 0, 0, 0, H, ["#7a0f22", "#4a0714"])); stripes(c, W, H, "#ffd34d", 70, .06);
      c.fillStyle = "#ffd34d"; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 150); c.lineTo(0, 230); c.fill();
      T(c, x.elec, 60, 100, { size: 46, w: 800, c: "#4a0714", maxW: 960 });
      T(c, x.place, 60, 160, { size: 34, w: 600, c: "#4a0714", f: F.b, maxW: 800 });
      photo(c, d, "rounded", 60, 280, 500, 620, { ring: 10, ringC: "#ffd34d" });
      T(c, x.postLine, 600, 340, { size: 42, w: 700, c: "#ffd34d", maxW: 440 });
      var y = 420; d.name && d.name.split(" ").length > 2 ? 0 : 0;
      T(c, x.name, 600, y, { size: 74, w: 800, c: "#fff", maxW: 440, min: 34 });
      wrap(c, x.slogan, 600, 500, 430, 52, { size: 40, w: 400, c: "#ffe7a3", f: F.g, maxLines: 3 });
      symbol(c, d, 790, 760, 130, { ring: "#ffd34d" });
      rr(c, 60, 950, W - 120, 150, 24); c.fillStyle = "#ffd34d"; c.fill();
      T(c, x.symLine, W / 2, 1050, { size: 76, w: 800, c: "#4a0714", a: "center", maxW: W - 180 });
      T(c, x.date || x.area, W / 2, 1200, { size: 42, w: 600, c: "#fff", a: "center", f: F.b, maxW: 960 });
      T(c, x.title, W / 2, 1270, { size: 34, w: 500, c: "#ffd34d", a: "center", f: F.b, maxW: 960 });
  } },
  { n: "ভোটের দিন মনে রাখুন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#0a3d2e"); map(c, 200, 120, 700, "#fff", .05);
      c.fillStyle = "#f6c445"; c.fillRect(0, 0, W, 520);
      ballot(c, 70, 70, 150, "#0a3d2e");
      T(c, "ভোটের তারিখ মনে রাখুন", 250, 150, { size: 54, w: 800, c: "#0a3d2e", maxW: 770 });
      var dd = x.dateShort ? x.dateShort.replace("ভোট ", "") : "ভোটের দিন";
      T(c, dd, W / 2, 360, { size: 170, w: 800, c: "#0a3d2e", a: "center", maxW: 960 });
      T(c, x.date ? x.date.split(", ")[1] || "" : "", W / 2, 450, { size: 50, w: 700, c: "#7a5600", a: "center", maxW: 900 });
      photo(c, d, "circle", 60, 570, 300, 300, { ring: 8, ringC: "#f6c445" });
      T(c, x.name, 400, 680, { size: 72, w: 800, c: "#fff", maxW: 620 });
      T(c, x.postLine, 400, 750, { size: 42, w: 700, c: "#f6c445", maxW: 620 });
      T(c, x.place, 400, 810, { size: 36, w: 500, c: "rgba(255,255,255,.85)", f: F.b, maxW: 620 });
      symbol(c, d, W / 2, 1050, 125, {});
      T(c, x.symLine, W / 2, 1250, { size: 66, w: 800, c: "#fff", a: "center", maxW: 960 });
  } },
  { n: "প্রতিশ্রুতির তালিকা", f: function (c, W, H, d, x) {
      bg(c, W, H, "#f4f7f5"); c.fillStyle = "#0b6b4f"; c.fillRect(0, 0, W, 360); map(c, 760, 20, 320, "#fff", .1);
      photo(c, d, "circle", 60, 60, 250, 250, { ring: 8 });
      T(c, x.name, 350, 160, { size: 70, w: 800, c: "#fff", maxW: 680 });
      T(c, x.postLine, 350, 225, { size: 40, w: 700, c: "#f6c445", maxW: 680 });
      T(c, x.place, 350, 285, { size: 34, w: 500, c: "#e9f5ef", f: F.b, maxW: 680 });
      T(c, "নির্বাচিত হলে যা করব", 60, 460, { size: 58, w: 800, c: "#0a3d2e", maxW: 960 });
      c.fillStyle = "#e8243a"; c.fillRect(62, 485, 160, 8);
      var y = 560;
      x.commits.slice(0, 5).forEach(function (t, i) {
        rr(c, 60, y - 50, W - 120, 92, 18); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#e1e8e4"; c.lineWidth = 2; c.stroke();
        c.beginPath(); c.arc(116, y - 4, 28, 0, 7); c.fillStyle = "#0b6b4f"; c.fill(); check(c, 102, y - 4, 26, "#fff");
        T(c, t, 166, y + 10, { size: 40, w: 600, c: "#14231c", f: F.b, maxW: W - 260 });
        y += 110;
      });
      rr(c, 60, 1140, W - 120, 160, 24); c.fillStyle = "#e8243a"; c.fill();
      symbol(c, d, 170, 1220, 66, {});
      T(c, x.symLine, 260, 1240, { size: 56, w: 800, c: "#fff", maxW: 740 });
      if (x.dateShort) T(c, x.dateShort, 260, 1285, { size: 28, w: 600, c: "#ffe1e5", f: F.b, maxW: 740 });
  } },
  { n: "বড় প্রতীক", f: function (c, W, H, d, x) {
      bg(c, W, H, rad(c, W / 2, 560, 800, "#ffffff", "#e6efe9"));
      rings(c, W / 2, 560, 250, 48, 7, "#0b6b4f", .07, 3);
      T(c, x.elec, W / 2, 100, { size: 40, w: 600, c: "#0b6b4f", a: "center", f: F.b, maxW: 960 });
      T(c, x.place, W / 2, 160, { size: 38, w: 600, c: "#5b6b63", a: "center", f: F.b, maxW: 960 });
      symbol(c, d, W / 2, 520, 270, { ring: "#0b6b4f" });
      rr(c, W / 2 - 380, 820, 760, 130, 65); c.fillStyle = "#e8243a"; c.fill();
      T(c, x.symLine, W / 2, 908, { size: 66, w: 800, c: "#fff", a: "center", maxW: 700 });
      photo(c, d, "circle", 80, 1010, 260, 260, { ring: 8, ringC: "#0b6b4f" });
      T(c, x.name, 380, 1120, { size: 70, w: 800, c: "#0a3d2e", maxW: 640 });
      T(c, x.postLine, 380, 1185, { size: 40, w: 700, c: "#e8243a", maxW: 640 });
      if (x.dateShort) T(c, x.dateShort, 380, 1240, { size: 34, w: 600, c: "#14231c", f: F.b, maxW: 640 });
  } },
  { n: "দোয়া ও সমর্থন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fbf5e6");
      c.save(); c.strokeStyle = "#0b6b4f"; c.lineWidth = 3;
      for (var i = 0; i < 2; i++) { var m = 34 + i * 16; rr(c, m, m, W - m * 2, H - m * 2, 30 - i * 8); c.stroke(); }
      c.restore();
      dots(c, W, H, "#b8892a", 40, 2.2, .18);
      frame4(c, W, H, 70, 60, "#b8892a");
      T(c, x.elec, W / 2, 130, { size: 34, w: 500, c: "#0b6b4f", a: "center", f: F.s, maxW: 800 });
      T(c, "সকলের দোয়া ও সমর্থন প্রার্থী", W / 2, 205, { size: 56, w: 700, c: "#7a3b00", a: "center", f: F.s, maxW: 900 });
      photo(c, d, "arch", W / 2 - 190, 250, 380, 470, { ring: 10, ringC: "#0b6b4f" });
      T(c, x.name, W / 2, 830, { size: 96, w: 700, c: "#0b6b4f", a: "center", f: F.s, maxW: 920 });
      T(c, x.postLine, W / 2, 900, { size: 48, w: 700, c: "#b3261e", a: "center", maxW: 900 });
      T(c, x.place, W / 2, 960, { size: 40, w: 600, c: "#3d2a10", a: "center", f: F.b, maxW: 900 });
      symbol(c, d, W / 2, 1110, 100, { ring: "#0b6b4f" });
      T(c, x.symLine, W / 2, 1265, { size: 52, w: 800, c: "#0b6b4f", a: "center", maxW: 880 });
  } },
  { n: "আধুনিক স্প্লিট", f: function (c, W, H, d, x) {
      bg(c, W, H, "#101814");
      var o = Object.assign({}, d, { cut: false });
      photo(c, o, "rect", 0, 0, W, 860, { forceCrop: true, ph: "#24332c", phFg: "#3d5248" });
      c.fillStyle = lin(c, 0, 420, 0, 880, ["rgba(16,24,20,0)", "rgba(16,24,20,1)"]); c.fillRect(0, 420, W, 460);
      rr(c, 60, 60, 420, 64, 32); c.fillStyle = "#e8243a"; c.fill();
      T(c, x.postLine, 270, 104, { size: 34, w: 700, c: "#fff", a: "center", maxW: 380 });
      T(c, x.name, 60, 800, { size: 110, w: 800, c: "#fff", maxW: 960 });
      T(c, x.place, 60, 870, { size: 44, w: 600, c: "#9be3c4", f: F.b, maxW: 960 });
      c.fillStyle = "#1c2a23"; c.fillRect(0, 920, W, 430);
      symbol(c, d, 200, 1120, 130, { ring: "#f6c445", bg: "#fff" });
      T(c, x.sym, 380, 1090, { size: 90, w: 800, c: "#f6c445", maxW: 640 });
      T(c, "মার্কায় ভোট দিন", 380, 1160, { size: 52, w: 700, c: "#fff", maxW: 640 });
      if (x.dateShort) T(c, x.dateShort, 380, 1225, { size: 36, w: 500, c: "#9fb3a9", f: F.b, maxW: 640 });
      c.fillStyle = "#e8243a"; c.fillRect(0, H - 16, W / 2, 16); c.fillStyle = "#0b6b4f"; c.fillRect(W / 2, H - 16, W / 2, 16);
  } }
  ];

  /* =========================================================
     LEAFLETS — A4 black & white, 2480 x 3508 (300 dpi)
     ========================================================= */
  var K = "#111", G = "#555", L = "#e6e6e6";
  function printer(c, W, H, x) {
    c.fillStyle = K; c.fillRect(150, H - 190, W - 300, 3);
    T(c, "মুদ্রণে: " + x.printer, W / 2, H - 110, { size: 46, w: 500, c: G, a: "center", f: F.b, maxW: W - 300 });
  }
  function commitsList(c, x, X, Y, w, size, gap, box) {
    x.commits.forEach(function (t, i) {
      if (box) { rr(c, X, Y - size * 1.05, w, size * 1.7, 18); c.strokeStyle = "#999"; c.lineWidth = 4; c.stroke(); }
      c.beginPath(); c.arc(X + size * 0.9, Y - size * 0.25, size * 0.55, 0, 7); c.fillStyle = K; c.fill();
      T(c, bn(i + 1), X + size * 0.9, Y - size * 0.25 + size * 0.22, { size: size * 0.62, w: 700, c: "#fff", a: "center" });
      T(c, t, X + size * 1.9, Y, { size: size, w: 600, c: K, f: F.b, maxW: w - size * 2.2 });
      Y += gap;
    });
    return Y;
  }
  var LEAFLETS = [
  { n: "ক্লাসিক আবেদন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.fillStyle = K; c.fillRect(0, 0, W, 520);
      T(c, x.elec, W / 2, 200, { size: 110, w: 800, c: "#fff", a: "center", maxW: W - 300 });
      T(c, x.place + (x.area ? ", " + x.area : ""), W / 2, 330, { size: 70, w: 500, c: "#ddd", a: "center", f: F.b, maxW: W - 300 });
      T(c, "সকলের দোয়া ও সমর্থন প্রার্থী", W / 2, 450, { size: 64, w: 600, c: "#fff", a: "center", f: F.s, maxW: W - 300 });
      photo(c, d, "rounded", 160, 640, 820, 1000, { gray: true, ring: 10, ringC: K, ph: L, phFg: "#bbb" });
      T(c, x.name, 1060, 790, { size: 150, w: 800, c: K, maxW: 1260 });
      T(c, x.postLine, 1060, 920, { size: 90, w: 700, c: K, maxW: 1260 });
      wrap(c, x.slogan, 1060, 1040, 1250, 100, { size: 72, w: 400, c: G, f: F.g, maxLines: 2 });
      symbol(c, d, 1690, 1390, 230, { ring: K, gray: true, fg: K, fg2: G });
      T(c, x.symLine, 1690, 1700, { size: 80, w: 800, c: K, a: "center", maxW: 1200 });
      T(c, "সম্মানিত ভোটারবৃন্দ,", 160, 1880, { size: 70, w: 700, c: K, f: F.b });
      var y = wrap(c, "আসসালামু আলাইকুম ও আদাব। " + x.bio + " আসন্ন নির্বাচনে " + x.symLine.replace(" দিন", "") + " দিয়ে আমাকে আপনাদের সেবা করার সুযোগ দিন।", 160, 1990, W - 320, 92, { size: 60, w: 500, c: K, maxLines: 6 });
      T(c, "আমার অঙ্গীকার", 160, y + 70, { size: 76, w: 800, c: K });
      commitsList(c, x, 160, y + 200, W - 320, 58, 112);
      if (x.date) { rr(c, 160, H - 400, W - 320, 150, 75); c.fillStyle = K; c.fill(); T(c, "ভোটগ্রহণ: " + x.date, W / 2, H - 300, { size: 64, w: 700, c: "#fff", a: "center", maxW: W - 420 }); }
      printer(c, W, H, x);
  } },
  { n: "দুই কলাম", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.strokeStyle = K; c.lineWidth = 10; c.strokeRect(70, 70, W - 140, H - 140); c.lineWidth = 3; c.strokeRect(100, 100, W - 200, H - 200);
      T(c, x.elec, W / 2, 280, { size: 100, w: 800, c: K, a: "center", maxW: W - 400 });
      c.fillStyle = K; c.fillRect(W / 2 - 400, 320, 800, 8);
      photo(c, d, "circle", 230, 430, 820, 820, { gray: true, ring: 14, ringC: K, ph: L, phFg: "#bbb" });
      T(c, x.name, 640, 1420, { size: 110, w: 800, c: K, a: "center", maxW: 1000 });
      T(c, x.postLine, 640, 1530, { size: 74, w: 700, c: G, a: "center", maxW: 1000 });
      T(c, x.place, 640, 1630, { size: 60, w: 500, c: K, a: "center", f: F.b, maxW: 1000 });
      c.fillStyle = "#ccc"; c.fillRect(1230, 430, 4, 1300);
      T(c, "আমার পরিচয়", 1320, 520, { size: 80, w: 800, c: K });
      wrap(c, x.bio, 1320, 640, 920, 86, { size: 56, w: 500, c: K, maxLines: 7 });
      symbol(c, d, 1780, 1420, 220, { ring: K, gray: true, fg: K, fg2: G });
      T(c, x.symLine, 1780, 1730, { size: 70, w: 800, c: K, a: "center", maxW: 900 });
      rr(c, 230, 1850, W - 460, 1150, 30); c.fillStyle = "#f2f2f2"; c.fill();
      T(c, "নির্বাচিত হলে যা করব", W / 2, 1990, { size: 86, w: 800, c: K, a: "center" });
      commitsList(c, x, 320, 2150, W - 640, 62, 135);
      if (x.date) T(c, "ভোটগ্রহণ: " + x.date, W / 2, H - 300, { size: 66, w: 800, c: K, a: "center", maxW: W - 400 });
      printer(c, W, H, x);
  } },
  { n: "বড় প্রতীক ও তালিকা", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      T(c, x.elec, W / 2, 230, { size: 96, w: 700, c: K, a: "center", maxW: W - 300 });
      T(c, x.place, W / 2, 340, { size: 64, w: 500, c: G, a: "center", f: F.b, maxW: W - 300 });
      symbol(c, d, W / 2, 900, 460, { ring: K, gray: true, fg: K, fg2: G });
      rr(c, 300, 1420, W - 600, 220, 110); c.fillStyle = K; c.fill();
      T(c, x.symLine, W / 2, 1565, { size: 110, w: 800, c: "#fff", a: "center", maxW: W - 700 });
      photo(c, d, "circle", 200, 1780, 600, 600, { gray: true, ring: 10, ringC: K, ph: L, phFg: "#bbb" });
      T(c, x.name, 900, 1990, { size: 120, w: 800, c: K, maxW: 1400 });
      T(c, x.postLine, 900, 2110, { size: 80, w: 700, c: G, maxW: 1400 });
      wrap(c, x.slogan, 900, 2240, 1400, 90, { size: 66, w: 400, c: K, f: F.g, maxLines: 2 });
      commitsList(c, x, 200, 2560, W - 400, 56, 116);
      printer(c, W, H, x);
  } },
  { n: "আমার পরিচয়", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); c.fillStyle = "#f0f0f0"; c.fillRect(0, 0, 900, H);
      photo(c, d, "rect", 120, 160, 660, 820, { gray: true, ph: L, phFg: "#bbb" });
      symbol(c, d, 450, 1300, 230, { ring: K, gray: true, fg: K, fg2: G });
      T(c, x.symLine, 450, 1620, { size: 66, w: 800, c: K, a: "center", maxW: 700 });
      if (x.date) { T(c, "ভোটগ্রহণ", 450, 1820, { size: 56, w: 600, c: G, a: "center", f: F.b }); wrap(c, x.date, 450, 1910, 680, 80, { size: 64, w: 800, c: K, a: "center", f: F.d }); }
      T(c, x.elec, 1000, 260, { size: 70, w: 600, c: G, maxW: 1350 });
      T(c, x.name, 1000, 420, { size: 130, w: 800, c: K, maxW: 1350 });
      T(c, x.postLine, 1000, 540, { size: 80, w: 700, c: K, maxW: 1350 });
      T(c, x.place, 1000, 640, { size: 60, w: 500, c: G, f: F.b, maxW: 1350 });
      c.fillStyle = K; c.fillRect(1000, 700, 260, 10);
      T(c, "পরিচয়", 1000, 850, { size: 78, w: 800, c: K });
      var y = wrap(c, x.bio, 1000, 960, 1340, 88, { size: 58, w: 500, c: K, maxLines: 8 });
      T(c, "অঙ্গীকার", 1000, y + 90, { size: 78, w: 800, c: K });
      y += 210;
      x.commits.forEach(function (t) { check(c, 1010, y - 22, 46, K); y = wrap(c, t, 1090, y, 1250, 78, { size: 56, w: 600, c: K, maxLines: 2 }) + 34; });
      if (x.phone) T(c, "যোগাযোগ: " + x.phone, 1000, H - 300, { size: 60, w: 700, c: K, maxW: 1350 });
      printer(c, W, H, x);
  } },
  { n: "চিঠির মতো আবেদন", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff");
      c.strokeStyle = K; c.lineWidth = 4; rr(c, 110, 110, W - 220, H - 220, 40); c.stroke();
      frame4(c, W, H, 150, 120, K);
      T(c, "বিনীত নিবেদন", W / 2, 360, { size: 120, w: 700, c: K, a: "center", f: F.s });
      T(c, x.elec, W / 2, 480, { size: 70, w: 500, c: G, a: "center", f: F.b, maxW: W - 500 });
      photo(c, d, "circle", W / 2 - 330, 580, 660, 660, { gray: true, ring: 10, ringC: K, ph: L, phFg: "#bbb" });
      T(c, "প্রিয় " + x.un + "বাসী,", 300, 1420, { size: 70, w: 700, c: K, f: F.s, maxW: W - 600 });
      var y = wrap(c, x.bio + " আপনাদের পাশে থেকে নিচের কাজগুলো করতে চাই:", 300, 1540, W - 600, 96, { size: 60, w: 500, c: K, maxLines: 6 });
      y = commitsList(c, x, 300, y + 90, W - 600, 56, 108);
      T(c, "আপনাদের দোয়া ও মূল্যবান ভোট প্রার্থনা করছি।", 300, y + 60, { size: 62, w: 600, c: K, f: F.s, maxW: W - 600 });
      symbol(c, d, W - 520, H - 680, 170, { ring: K, gray: true, fg: K, fg2: G });
      T(c, x.symLine, W - 520, H - 450, { size: 58, w: 800, c: K, a: "center", maxW: 700 });
      T(c, "নিবেদক", 300, H - 640, { size: 56, w: 500, c: G, f: F.b });
      T(c, x.name, 300, H - 540, { size: 92, w: 800, c: K, maxW: 1100 });
      T(c, x.postLine + ", " + x.place, 300, H - 450, { size: 50, w: 500, c: K, f: F.b, maxW: 1100 });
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
  { n: "ফেস্টুন — ক্লাসিক", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); c.strokeStyle = K; c.lineWidth = 14; c.strokeRect(60, 60, W - 120, H - 120);
      T(c, x.elec, W / 2, 260, { size: 120, w: 800, c: K, a: "center", maxW: W - 300 });
      photo(c, d, "arch", W / 2 - 600, 380, 1200, 1400, { gray: true, ring: 14, ringC: K, ph: L, phFg: "#bbb" });
      T(c, x.name, W / 2, 1990, { size: 200, w: 800, c: K, a: "center", maxW: W - 300 });
      T(c, x.postLine, W / 2, 2160, { size: 120, w: 700, c: G, a: "center", maxW: W - 300 });
      T(c, x.place, W / 2, 2300, { size: 96, w: 500, c: K, a: "center", f: F.b, maxW: W - 300 });
      symbol(c, d, W / 2, 2750, 360, { ring: K, gray: true, fg: K, fg2: G });
      T(c, x.symLine, W / 2, 3260, { size: 140, w: 800, c: K, a: "center", maxW: W - 300 });
      T(c, "মুদ্রণে: " + x.printer, W / 2, H - 120, { size: 56, w: 500, c: G, a: "center", f: F.b, maxW: W - 300 });
  } },
  { n: "ফেস্টুন — বড় প্রতীক", f: function (c, W, H, d, x) {
      bg(c, W, H, "#fff"); c.fillStyle = K; c.fillRect(0, 0, W, 520);
      T(c, x.symLine, W / 2, 330, { size: 190, w: 800, c: "#fff", a: "center", maxW: W - 260 });
      symbol(c, d, W / 2, 1320, 700, { ring: K, gray: true, fg: K, fg2: G });
      photo(c, d, "circle", 200, 2200, 900, 900, { gray: true, ring: 12, ringC: K, ph: L, phFg: "#bbb" });
      T(c, x.name, 1200, 2560, { size: 150, w: 800, c: K, maxW: 1400 });
      T(c, x.postLine, 1200, 2720, { size: 100, w: 700, c: G, maxW: 1400 });
      T(c, x.place, 1200, 2860, { size: 80, w: 500, c: K, f: F.b, maxW: 1400 });
      T(c, "মুদ্রণে: " + x.printer, W / 2, H - 120, { size: 56, w: 500, c: G, a: "center", f: F.b, maxW: W - 300 });
  } }
  ];

  var KINDS = {
    poster:  { W: 1080, H: 1350, list: POSTERS },
    leaflet: { W: 2480, H: 3508, list: LEAFLETS },
    cover:   { W: 1640, H: 624,  list: COVERS },
    frame:   { W: 1080, H: 1080, list: FRAMES },
    festoon: { W: 2700, H: 3600, list: FESTOONS }
  };
  function draw(cv, kind, i, d, scale) {
    var k = KINDS[kind], t = k.list[i], s = scale || 1;
    cv.width = Math.round(k.W * s); cv.height = Math.round(k.H * s);
    var c = cv.getContext("2d"); c.setTransform(s, 0, 0, s, 0, 0);
    c.clearRect(0, 0, k.W, k.H); t.f(c, k.W, k.H, d, D(d));
  }
  window.PK = { KINDS: KINDS, draw: draw, fonts: ['800 40px "Anek Bangla"', '600 40px "Anek Bangla"', '700 40px "Tiro Bangla"', '400 40px "Galada"', '500 40px "Noto Sans Bengali"', '700 40px "Noto Sans Bengali"'] };
})();
