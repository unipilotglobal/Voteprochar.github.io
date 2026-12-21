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

  function build(rows, age, K) {
    var n = rows.length, A = rows.map(function (r) { return age(r); });
    var rel = rows.map(function () { return { par: [], kids: [], sp: [], sib: [] }; });
    var houses = {}, hOf = new Array(n), byName = {};
    rows.forEach(function (r, i) {
      var h = houseOf(r);
      if (h) { (houses[h.key] = houses[h.key] || { key: h.key, name: h.name, para: h.para, ar: r.ar || "", list: [] }).list.push(i); hOf[i] = h.key; if (!houses[h.key].para && h.para) houses[h.key].para = h.para; }
      var k = (r.ar || "") + "|" + nn(r.n); if (nn(r.n)) (byName[k] = byName[k] || []).push(i);
    });
    var add = function (a, list, b) { if (a !== b && rel[a][list].indexOf(b) < 0) rel[a][list].push(b); };
    // pick the one voter a name points to: same house first, never ambiguous
    function pick(name, i, want) {
      var c = byName[(rows[i].ar || "") + "|" + nn(name)]; if (!c) return -1;
      c = c.filter(function (j) { return j !== i && want(j); });
      if (c.length > 1) { var sh = c.filter(function (j) { return hOf[j] && hOf[j] === hOf[i]; }); c = sh.length ? sh : c; }
      return c.length === 1 ? c[0] : -1;
    }
    var older = function (j, i) { return A[j] == null || A[i] == null || A[j] - A[i] >= 14; };
    rows.forEach(function (r, i) {
      if (r.f) {
        // father/husband named on the list: a man about the same age is the husband, an older man the father
        var j = pick(r.f, i, function (j) { return rows[j].g !== "নারী"; });
        if (j >= 0) {
          var spouse = r.fl === "স্বামী" || (r.fl !== "পিতা" && r.g === "নারী" && A[i] != null && A[j] != null && Math.abs(A[j] - A[i]) < 14);
          if (spouse) { add(i, "sp", j); add(j, "sp", i); }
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
    rows.forEach(function (r, i) { var f = nn(r.f), m = nn(r.m); if (f && m) (sibs[(r.ar || "") + "|" + f + "|" + m] = sibs[(r.ar || "") + "|" + f + "|" + m] || []).push(i); });
    Object.keys(sibs).forEach(function (k) { var g = sibs[k]; if (g.length > 1 && g.length < 15) g.forEach(function (a) { g.forEach(function (b) { if (a !== b) add(a, "sib", b); }); }); });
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
    return { houses: hl, houseMap: houses, houseOf: hOf, rel: rel, fams: fams, famOf: famOf, famHead: famHead, score: score, age: A };
  }
  window.VR = { nn: nn, houseOf: houseOf, build: build, head: head, isWoman: isWoman };
})();
