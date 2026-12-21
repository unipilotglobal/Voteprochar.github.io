/* ভোট প্রচার — links between voters: house (বাড়ি), parents, children, husband/wife, brothers/sisters.
   Built only from the EC list fields (name, father/husband, mother, address, age, gender), on the device.
   VR.build(rows, ageFn, keyFn) -> { houses, houseOf, rel, fams, score, linked }
   Everything here is an estimate from names: two people with the same name can be confused. */
(function () {
  "use strict";
  // name without titles, spaces and dots: "মোঃ আব্দুল হক" = "আব্দুল হক"
  function nn(s) {
    return String(s || "").normalize("NFC")
      .replace(/^(?:\s*(?:মোঃ|মো\.|মোছাঃ|মোছা\.|মোসাম্মৎ|মোসাঃ|মোসাম্মাৎ|মোহাম্মদ|মুহাম্মদ|মোহাম্মাদ|মৃত|মরহুম|মরহুমা|আলহাজ্ব|হাজী|md\.?)\s*)+/i, "")
      .replace(/[\s.ঃ:'-]+/g, "");
  }
  // Bangla is spelled many ways in the lists: ী/ি, ূ/ু, শ/ষ/স, ণ/ন, য/জ, ড়/র, আব্দুল/আবদুল/আঃ …
  // phon() turns a name into a "sounds the same" key, so spelling differences stop splitting people and houses.
  var ABBR = [[/(^|\s)আঃ\s*/g, "$1আবদুল "], [/(^|\s)মোঃ\s*/g, "$1"], [/(^|\s)মোছাঃ\s*/g, "$1"], [/(^|\s)ডাঃ\s*/g, "$1ডাক্তার "], [/(^|\s)হাঃ\s*/g, "$1হাজী "]];
  var TITLE = /(^|\s)(?:মোহাম্মদ|মুহাম্মদ|মোহাম্মাদ|মুহম্মদ|মোহম্মদ|মোঃ|মো\.|মোছাঃ|মোছা\.?|মোসাঃ|মোসাম্মৎ|মোসাম্মাৎ|মোসাম্মত|মৃত|মরহুম|মরহুমা|আলহাজ্ব|আলহাজ|শ্রী|শ্রীমতী|শ্রীমতি|md\.?)(?=\s|$)/gi;
  function phon(x) {
    var t = " " + String(x || "").normalize("NFC") + " ";
    ABBR.forEach(function (a) { t = t.replace(a[0], a[1]); });
    t = t.replace(TITLE, " ").replace(TITLE, " ");
    return t.replace(/[\s.ঃ:'’,\-()]+/g, "")
      .replace(/্য/g, "").replace(/্/g, "").replace(/[ঁং]/g, "ঙ").replace(/ঙ/g, "")
      .replace(/ী/g, "ি").replace(/ূ/g, "ু").replace(/ঈ/g, "ই").replace(/ঊ/g, "উ").replace(/ৈ/g, "ই").replace(/ৌ/g, "উ")
      .replace(/[শষ]/g, "স").replace(/ণ/g, "ন")
      .replace(/\u09AF\u09BC|\u09DF/g, "\u0001").replace(/\u09A1\u09BC|\u09DC|\u09A2\u09BC|\u09DD/g, "র").replace(/\u09BC/g, "")
      .replace(/য/g, "জ").replace(/\u0001/g, "য")
      .replace(/ৎ/g, "ত").replace(/ক্ষ|কস/g, "খ").replace(/ঋ/g, "রি").replace(/[ঐ]/g, "অই")
      .replace(/(.)\1+/g, "$1");
  }
  var HOUSE = /(বাড়ি|বাড়ী|বাড়|বাডি|বাসা|ভবন|মঞ্জিল|কুটির|হাউস|দরজা|ঘর)/;
  // first part of the address, when it names a house: "জাবের মাষ্টারের বাড়ী, দক্ষিন চরচেংগা, …"
  function houseOf(r) {
    var parts = String(r.a || "").normalize("NFC").split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length || !HOUSE.test(parts[0])) return null;
    var name = parts[0].replace(/বাড়ী|বাডি/g, "বাড়ি").replace(/বাড়(?!ি)/g, "বাড়ি").replace(/\s+/g, " ");
    var key = name.replace(/\s+/g, "").replace(/(?:গো|দের|এর|ের)(বাড়ি|বাসা)$/, "$1").replace(/র(বাড়ি|বাসা)$/, "$1").replace(/[ঃ:.]/g, "");
    var para = parts[1] && parts[1] !== r.ar ? parts[1].replace(/^(?:দঃ|দক্ষিণ|দক্ষিন)\s*/, "দক্ষিণ ").replace(/^(?:পঃ)\s*/, "পশ্চিম ").replace(/^(?:উঃ)\s*/, "উত্তর ").replace(/^(?:পূঃ)\s*/, "পূর্ব ") : "";
    return { key: (r.ar || "") + "|" + key, name: name, para: para };
  }
  // the house name alone, as a sound key: "জাবের মাষ্টারের বাড়ী" and "জাবের মাস্টার বাড়ি" give the same key
  var QUAL = /(উত্তর|দক্ষিণ|দক্ষিন|পূর্ব|পুর্ব|পশ্চিম|বড়|বড|ছোট|মেজ|সেজ|নতুন|নুতন|পুরান|পুরাতন|পুরানো|উপর|নিচ|[০-৯0-9]+)/g;
  function hkey(name) {
    var t = String(name || "").normalize("NFC").replace(/(বাড়ি|বাড়ী|বাড়|বাডি|বাসা|ভবন|মঞ্জিল|কুটির|হাউস|দরজা|ঘর)/g, " ")
      // short forms written in the lists: সওঃ = সওদাগর, হাঃ = হাজী, মাঃ = মাস্টার, চৌঃ = চৌধুরী …
      .replace(/(^|\s)সওঃ/g, "$1সওদাগর").replace(/(^|\s)সঃ(?=\s|$)/g, "$1সওদাগর").replace(/(^|\s)হাঃ/g, "$1হাজি").replace(/(^|\s)মাঃ/g, "$1মাস্টার").replace(/(^|\s)চৌঃ/g, "$1চৌধুরি")
      .replace(/(^|\s)মুঃ/g, "$1মুন্সি").replace(/(^|\s)মৌঃ/g, "$1মৌলভি").replace(/(^|\s)মিঃ/g, "$1মিয়া").replace(/(^|\s)ডাঃ/g, "$1ডাক্তার").replace(/(^|\s)মোঃ/g, "$1")
      .replace(/(সওদাগার|সওদাগর|সওদাগড়|সদাগর|সওদাগরের|সওদাগারের)/g, "সওদাগর").replace(/(মৌলভী|মৌলবী|মৌলভি)/g, "মৌলভি")
      .replace(/(মাষ্টার|মাস্টার|মাস্তার)/g, "মাস্টার").replace(/(হাজী|হাজি|আলহাজ্ব|আলহাজ)/g, "হাজি").replace(/(মুন্সী|মুন্সি|মুনসী|মুনসি)/g, "মুন্সি")
      .replace(/(মিয়া|মিঞা|মিয়াঁ|মিঁয়া|মিয়)/g, "মিয়া").replace(/(চৌধুরী|চৌধুরি)/g, "চৌধুরি").replace(/(মোল্লা|মোল্যা|মোল্লাহ)/g, "মোল্লা")
      .replace(/(সরকার|ছরকার)/g, "সরকার").replace(/(ডাক্তার|ডাঃ)/g, "ডাক্তার");
    // possessive endings: জাবেরের / জাবের / জাবেরদের
    t = t.split(/\s+/).filter(Boolean).map(function (w) { var o; do { o = w; w = w.replace(/(?:দের|গো|এর|ের)$/, ""); } while (w !== o && w.length > 1); return w.replace(/(.{3,})র$/, "$1"); }).filter(Boolean).join(" ");
    var w = t.split(/\s+/).map(phon).filter(function (x) { return x.length >= 3 && !NAMEPART.test(x); });
    return { k: phon(t), q: (t.match(QUAL) || []).map(phon).sort().join(","), w: w };
  }
  // parts of personal names: two houses sharing only these are not evidence of anything
  var NAMEPART = /^(আবদুল|আবদুর|আবদুস|আলি|উদিন|উলাহ|উলা|রহমান|হোসেন|হোসাইন|ইসলাম|আহমেদ|আহমদ|আহমাদ|মিয়া|মিযা|খাতুন|বেগম|আকতার|চনদ|কুমার|রানি|উতর|দখিন|পুরব|পসচিম|পাড়া|পারা|নতুন|পুরান|বর|ছোট)$/;
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p = [], c, i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c = [i]; var lo = i; for (j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (c[j] < lo) lo = c[j]; } if (lo > max) return max + 1; p = c; }
    return p[b.length];
  }

  // gender: the list's own column first, then the father/husband label, then the name
  var FNAME = /^(?:মোছাঃ|মোছা\.|মোছা|মোসাঃ|মোসাম্মৎ|মোসাম্মাৎ|মোসাম্মত|মিসেস|শ্রীমতী|শ্রীমতি)|(?:বেগম|খাতুন|খানম|আক্তার|আকতার|আখতার|নেছা|নেসা|বিবি|রানী|রাণী|বালা|দাসী|সুলতানা|পারভীন|ইয়াসমিন|জাহান)$/;
  function isWoman(r) { return r.g ? r.g === "নারী" : (r.fl === "স্বামী" || FNAME.test(String(r.n || "").normalize("NFC").trim())); }
  function clean(n) { return String(n || "").replace(/^\s*(?:মৃত|মরহুম|মৃতঃ|মৃত্যু)\s*/, "").trim(); }
  // the family's (or house's) head is always a man: the oldest man on the list,
  // or, when only women are on it, the husband (or father) written on the oldest woman's entry
  function head(idx, rows, A) {
    var by = idx.slice().sort(function (a, b) { return (A[b] || 0) - (A[a] || 0); });
    var men = by.filter(function (i) { return !isWoman(rows[i]); });
    var adult = men.filter(function (i) { return A[i] == null || A[i] >= 25; });
    if (adult.length || men.length) { var i = (adult.length ? adult : men)[0]; return { i: i, name: rows[i].n }; }
    var w = by.filter(function (i) { return rows[i].fl === "স্বামী"; })[0]; if (w == null) w = by[0];
    var r = rows[w]; return { i: -1, name: clean(r.f) || r.n, of: w, how: r.fl === "স্বামী" ? "স্বামী" : r.fl === "পিতা" ? "পিতা" : "" };
  }

  // Join house names that are the same house written differently. opts.merge: [[a,b]] joined by the user,
  // opts.apart: [[a,b]] the user said are different houses (never joined automatically).
  function joinHouses(raw, opts) {
    var keys = Object.keys(raw), P = {}, apart = {};
    keys.forEach(function (k) { P[k] = k; });
    var f = function (x) { while (P[x] !== x) { P[x] = P[P[x]]; x = P[x]; } return x; };
    var u = function (a, b) { if (P[a] == null || P[b] == null) return; a = f(a); b = f(b); if (a !== b) P[a] = b; };
    ((opts && opts.apart) || []).forEach(function (p) { apart[p[0] + "\n" + p[1]] = apart[p[1] + "\n" + p[0]] = 1; });
    var by = {}; keys.forEach(function (k) { var h = raw[k]; h.hk = hkey(h.name); h.pp = phon(h.para); (by[h.ar] = by[h.ar] || []).push(k); });
    Object.keys(by).forEach(function (ar) {
      var l = by[ar];
      for (var x = 0; x < l.length; x++) for (var y = x + 1; y < l.length; y++) {
        var a = raw[l[x]], b = raw[l[y]];
        if (apart[l[x] + "\n" + l[y]]) continue;
        if (a.hk.q !== b.hk.q) continue;                       // উত্তর / দক্ষিণ, বড় / ছোট … are different houses
        if (a.pp && b.pp && a.pp !== b.pp) continue;           // different para
        var m = Math.min(a.hk.k.length, b.hk.k.length), lim = m >= 10 ? 2 : m >= 6 ? 1 : 0;
        if (!a.hk.k || !b.hk.k) continue;
        if (a.hk.k === b.hk.k || lev(a.hk.k, b.hk.k, lim) <= lim) u(l[x], l[y]);
      }
    });
    ((opts && opts.merge) || []).forEach(function (p) { u(p[0], p[1]); });
    var groups = {}; keys.forEach(function (k) { (groups[f(k)] = groups[f(k)] || []).push(k); });
    var out = {}, map = {};
    Object.keys(groups).forEach(function (g) {
      var ks = groups[g].sort(function (a, b) { return raw[b].list.length - raw[a].list.length || (a < b ? -1 : 1); });
      var main = raw[ks[0]], names = {};
      ks.forEach(function (k) { names[raw[k].name] = (names[raw[k].name] || 0) + raw[k].list.length; });
      var nm = Object.keys(names).sort(function (a, b) { return names[b] - names[a]; });
      var h = { key: ks[0], name: nm[0], other: nm.slice(1), raw: ks, para: "", ar: main.ar, list: [], manual: false };
      ks.forEach(function (k) { h.list = h.list.concat(raw[k].list); if (!h.para && raw[k].para) h.para = raw[k].para; map[k] = ks[0]; });
      h.list.sort(function (a, b) { return a - b; });
      out[ks[0]] = h;
    });
    ((opts && opts.merge) || []).forEach(function (p) { if (map[p[0]] && out[map[p[0]]]) out[map[p[0]]].manual = true; });
    return { houses: out, map: map };
  }

  function build(rows, age, K, opts) {
    var n = rows.length, A = rows.map(function (r) { return age(r); });
    var rel = rows.map(function () { return { par: [], kids: [], sp: [], sib: [] }; });
    var houses = {}, hOf = new Array(n), byName = {};
    rows.forEach(function (r, i) {
      var h = houseOf(r);
      if (h) { (houses[h.key] = houses[h.key] || { key: h.key, name: h.name, para: h.para, ar: r.ar || "", list: [] }).list.push(i); hOf[i] = h.key; if (!houses[h.key].para && h.para) houses[h.key].para = h.para; }
      var k = (r.ar || "") + "|" + phon(r.n); if (phon(r.n)) (byName[k] = byName[k] || []).push(i);
    });
    var rawHouses = houses, jh = joinHouses(rawHouses, opts);
    houses = jh.houses; for (var hi = 0; hi < n; hi++) if (hOf[hi]) hOf[hi] = jh.map[hOf[hi]];
    var add = function (a, list, b) { if (a !== b && rel[a][list].indexOf(b) < 0) rel[a][list].push(b); };
    // pick the one voter a name points to: same house first, never ambiguous
    function pick(name, i, want) {
      var c = byName[(rows[i].ar || "") + "|" + phon(name)]; if (!c) return -1;
      c = c.filter(function (j) { return j !== i && want(j); });
      if (c.length > 1) { var sh = c.filter(function (j) { return hOf[j] && hOf[j] === hOf[i]; }); c = sh.length ? sh : c; }
      return c.length === 1 ? c[0] : -1;
    }
    var older = function (j, i) { return A[j] == null || A[i] == null || (A[j] - A[i] >= 15 && A[j] - A[i] <= 60); };
    rows.forEach(function (r, i) {
      if (r.f) {
        // father/husband named on the list: a man about the same age is the husband, an older man the father
        var j = pick(r.f, i, function (j) { return rows[j].g !== "নারী"; });
        if (j >= 0) {
          var spouse = r.fl === "স্বামী" || (r.fl !== "পিতা" && r.g === "নারী" && A[i] != null && A[j] != null && Math.abs(A[j] - A[i]) < 14);
          if (spouse && !(A[i] != null && A[j] != null && Math.abs(A[j] - A[i]) > 30)) { add(i, "sp", j); add(j, "sp", i); }
          else if (older(j, i)) { add(i, "par", j); add(j, "kids", i); }
        }
      }
      if (r.m) {
        var mo = pick(r.m, i, function (j) { return rows[j].g !== "পুরুষ" && older(j, i); });
        if (mo >= 0) { add(i, "par", mo); add(mo, "kids", i); }
      }
    });
    // brothers and sisters: same father and same mother
    var sibs = {};
    rows.forEach(function (r, i) { var f = phon(r.f), m = phon(r.m); if (f && m) (sibs[(r.ar || "") + "|" + f + "|" + m] = sibs[(r.ar || "") + "|" + f + "|" + m] || []).push(i); });
    // same father and mother names, and not living in two different named houses far apart, and a believable age gap
    Object.keys(sibs).forEach(function (k) { var g = sibs[k]; if (g.length > 1 && g.length < 15) g.forEach(function (a) { g.forEach(function (b) {
      if (a === b) return;
      var ha = hOf[a] && houses[hOf[a]], hb = hOf[b] && houses[hOf[b]];
      if (ha && hb && ha !== hb && ha.para && hb.para && phon(ha.para) !== phon(hb.para) && rows[a].g !== "নারী" && rows[b].g !== "নারী") return;
      if (A[a] != null && A[b] != null && Math.abs(A[a] - A[b]) > 30) return;
      add(a, "sib", b); }); }); });
    // a parent's spouse is the other parent
    rows.forEach(function (r, i) {
      if (rel[i].par.length === 1) rel[rel[i].par[0]].sp.forEach(function (s) { if (A[s] == null || A[i] == null || A[s] - A[i] >= 14) { add(i, "par", s); add(s, "kids", i); } });
    });
    // families: everyone linked by parent, child, spouse or sibling
    var P = rows.map(function (_, i) { return i; });
    var find = function (x) { while (P[x] !== x) { P[x] = P[P[x]]; x = P[x]; } return x; };
    rel.forEach(function (l, i) { ["par", "kids", "sp", "sib"].forEach(function (t) { l[t].forEach(function (j) { var a = find(i), b = find(j); if (a !== b) P[a] = b; }); }); });
    var famMap = {}; rows.forEach(function (_, i) { (famMap[find(i)] = famMap[find(i)] || []).push(i); });
    var famOf = new Array(n), fams = Object.keys(famMap).map(function (k) { return famMap[k]; }).filter(function (m) { return m.length > 1; });
    fams.forEach(function (m, fi) { m.forEach(function (i) { famOf[i] = fi; }); });
    // influence: whose word reaches the most other votes — the family size, plus the house if they are its elder
    var hl = Object.keys(houses).map(function (k) { return houses[k]; });
    hl.forEach(function (h) {
      var el = h.list.slice().sort(function (a, b) { return (A[b] || 0) - (A[a] || 0); });
      var men = el.filter(function (i) { return !isWoman(rows[i]); });
      h.elder = men.length ? men[0] : el[0];       // মুরুব্বি: the oldest man, if any man is on the list
      var hd = head(h.list, rows, A); h.head = hd.i >= 0 ? hd.i : h.elder; h.headName = hd.name; h.headMan = hd.i >= 0;
    });
    var score = rows.map(function (_, i) {
      var l = rel[i], fam = famOf[i] != null ? fams[famOf[i]].length - 1 : 0;
      var h = hOf[i] && houses[hOf[i]], house = h && (h.head === i || h.elder === i) ? h.list.length - 1 : 0;
      return { fam: fam, house: house, kids: l.kids.length, v: fam + house * 0.6 + l.kids.length + ((A[i] || 0) >= 55 ? 1 : 0) };
    });
    hl.sort(function (a, b) { return b.list.length - a.list.length; });
    var famHead = fams.map(function (m) { return head(m, rows, A); });
    // Two different house names that are probably one house: a husband and wife (or a grown son and his parents)
    // are listed under different house names in the same area. Only suggested — the user decides.
    var apart = {}; ((opts && opts.apart) || []).forEach(function (p) { apart[p[0] + "\n" + p[1]] = apart[p[1] + "\n" + p[0]] = 1; });
    var isApart = function (a, b) { var x = houses[a].raw, y = houses[b].raw; for (var p = 0; p < x.length; p++) for (var q = 0; q < y.length; q++) if (apart[x[p] + "\n" + y[q]]) return true; return false; };
    var sug = {};
    var note = function (i, j, w, why) {
      var a = hOf[i], b = hOf[j]; if (!a || !b || a === b || houses[a].ar !== houses[b].ar) return;
      if (houses[a].para && houses[b].para && phon(houses[a].para) !== phon(houses[b].para)) return;
      var k = a < b ? a + "\n" + b : b + "\n" + a, o = sug[k] = sug[k] || { a: a < b ? a : b, b: a < b ? b : a, n: 0, why: [] };
      o.n += w; if (o.why.length < 3) o.why.push(why);
    };
    rows.forEach(function (r, i) {
      rel[i].sp.forEach(function (j) { if (i < j) note(i, j, 2, rows[i].n + " ও " + rows[j].n + " (স্বামী-স্ত্রী)"); });
      // a grown son still listed with his parents; a married daughter living elsewhere is normal, so she does not count
      if (!isWoman(r) && (A[i] == null || A[i] < 40)) rel[i].par.forEach(function (j) { note(i, j, 1, rows[j].n + " ও ছেলে " + r.n); });
    });
    // the same family title in two house names (দুই নামেই “সওদাগর”), when few houses in the area carry it
    var wcount = {};
    Object.keys(houses).forEach(function (k) { var h = houses[k], ws = {}; hkey(h.name).w.forEach(function (x) { ws[x] = 1; }); h._w = Object.keys(ws); h._w.forEach(function (x) { var c = h.ar + "|" + x; wcount[c] = (wcount[c] || 0) + 1; }); });
    var hk = Object.keys(houses);
    for (var x1 = 0; x1 < hk.length; x1++) for (var y1 = x1 + 1; y1 < hk.length; y1++) {
      var A1 = houses[hk[x1]], B1 = houses[hk[y1]]; if (A1.ar !== B1.ar) continue;
      if (A1.para && B1.para && phon(A1.para) !== phon(B1.para)) continue;
      if (hkey(A1.name).q !== hkey(B1.name).q) continue;             // উত্তর / দক্ষিণ, পূর্ব / পশ্চিম … stay apart
      if (A1._w.length < 2 || B1._w.length < 2) continue;            // "মাস্টার বাড়ি" alone says too little
      var share = A1._w.filter(function (x) { return B1._w.indexOf(x) >= 0 && wcount[A1.ar + "|" + x] <= 3; });
      if (!share.length) continue;
      var a1 = hk[x1] < hk[y1] ? hk[x1] : hk[y1], b1 = a1 === hk[x1] ? hk[y1] : hk[x1], kk = a1 + "\n" + b1;
      var o1 = sug[kk] = sug[kk] || { a: a1, b: b1, n: 0, why: [] };
      o1.n += 2; o1.why.unshift("দুই নামেই একই পদবি/উপাধি আছে");
    }
    var suggest = Object.keys(sug).map(function (k) { return sug[k]; }).filter(function (o) { return o.n >= 2 && !isApart(o.a, o.b); }).sort(function (x, y) { return y.n - x.n; });
    return { houses: hl, houseMap: houses, houseOf: hOf, rel: rel, fams: fams, famOf: famOf, famHead: famHead, score: score, age: A, suggest: suggest };
  }
  window.VR = { nn: nn, phon: phon, hkey: hkey, houseOf: houseOf, build: build, head: head, isWoman: isWoman };
})();
