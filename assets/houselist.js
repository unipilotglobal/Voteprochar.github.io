/* ভোট প্রচার — voters of one list put together house by house (used by slip.html, "বাড়ি অনুযায়ী ভোটার তালিকা").
   VPHOUSE.build(rows, joins) -> { houses:[{no, name, place, ar, m:[rows], also:[other spellings], none:''|'num'|'none', nos}], n, pairs:[{x, y, key}] }
   A house (বাড়ি) has a name, not a number, and one list spells the same name in dozens of ways
   (ইউসুফ আলী ব্যাপারী / ইউছুপ আলী বেপারী / ইউছুফ আলি ব্যাঃ). Names that sound the same are joined here;
   names that are only nearly the same (আমির / আমিন) are never joined without asking: they come back as pairs. */
(function () {
  "use strict";
  var BN = "০১২৩৪৫৬৭৮৯", HAS = "\u09CD", NUK = "\u09BC";
  var en = function (s) { return String(s == null ? "" : s).replace(/[০-৯]/g, function (d) { return BN.indexOf(d); }); };
  var num = function (s) { return parseInt(en(s), 10) || 0; };
  var uni = function (s) { return String(s || "").normalize("NFC").replace(/\s+/g, " ").trim(); };
  var B = "(^|[\\s,(])";
  var ABBR = [["ব্য?া?পঃ?[ঃ:.]", "ব্যাপারী "], ["ব্যা?[ঃ:.]", "ব্যাপারী "], ["চৌ[ঃ:.]", "চৌধুরী "], ["মৌ[ঃ:.]", "মৌলভী "], ["মাও[ঃ:.]", "মাওলানা "], ["ডা[ঃ:.]", "ডাক্তার "], ["আবঃ|আঃ|আ:", "আব্দুল "],
    ["মোছা[ঃ:.]", " "], ["মো[ঃ:.]", " "], ["দ[ঃ:.]", "দক্ষিণ "], ["প[ঃ:.]", "পশ্চিম "], ["উ[ঃ:.]", "উত্তর "], ["পূ[ঃ:.]", "পূর্ব "]].map(function (x) { return [new RegExp(B + "(?:" + x[0] + ")", "g"), "$1" + x[1]]; });
  // letters that sound alike in names become one letter
  function sound(x) {
    return x.replace(/ড\u09BC|\u09DC|ঢ\u09BC|\u09DD/g, "র").replace(/ঞ(?=\u09CD[চছজঝ])/g, "ন").replace(/য\u09BC|\u09DF|ঞ/g, "y").replace(/\u09BC/g, "").replace(/\u09CD[যব](?=.)/g, "").replace(/\u09CDয/g, "")
      .replace(/[ীঈ]/g, "ি").replace(/ই/g, "ি").replace(/[ূঊউ]/g, "ু").replace(/[ঁঃ\u09CD]/g, "").replace(/[ৃঋ]/g, "রি")
      .replace(/[ণঙং]/g, "ন").replace(/[ষশছচ]/g, "স").replace(/[যঝ]/g, "জ").replace(/[ৎথ]/g, "ত").replace(/ভ/g, "ব").replace(/ফ/g, "প").replace(/ধ/g, "দ").replace(/ঠ/g, "ট").replace(/[ঢ]/g, "ড").replace(/ঘ/g, "গ").replace(/খ/g, "ক")
      .replace(/ৈ/g, "ি").replace(/[ৌঔ]/g, "ু").replace(/[োও]y?/g, "ো").replace(/([^0-9])\1+/g, "$1");
  }
  var bones = function (x) { return x.replace(/[\u09BE-\u09CC\u0985-\u0994y]/g, "").replace(/হ$/, "").replace(/([^0-9])\1+/g, "$1"); };
  // words that do not tell which house it is (already in sound form)
  var NOISE = /^(বা(ড|র|ট)(ি|ির|িন|ি[^\u0980-\u09FF].*)?|বাড|বড[ি]|বারির|বাডগি|সা?হে?বে?র?|সাব|সাবের|সাহবর|এর|ের|র|এ|ও|গ্রাম|গ্রামের|ন|নম্বর|নমবর|সান|মুজা|টিকানা|জনাব|বাসা|হোলডিন|রাসতা|মো|মোহামদ|মুহামদ|মৃত|মরহুম|আলহাজ|মুলবি|মুলোবি|মোলবি|মু|মাোলানা|মাোলনা|মোলানা|লেট|md|mohammad|late)$/;
  var SAME = { "পুরাতন": "পুরান", "পুরনো": "পুরান", "পুরানো": "পুরান", "মিনা": "মিা", "মিয়া": "মিা" };
  function words(x) {
    var t = " " + uni(x).replace(/য\u09BC/g, "\u09DF") + " ";
    ABBR.forEach(function (a) { t = t.replace(a[0], a[1]); });
    t = en(t).toLowerCase().replace(/বাসা\s*\/\s*হোল্ডিং\s*[:ঃ]?|গ্রাম\s*\/\s*রাস্তা\s*[:ঃ]?/g, " ").replace(/([^\s])(বাড়ি|বাড়ী|বাড\u09BC[িী])(?=[\s\/,(-]|$)/g, "$1 $2");
    var w = t.replace(/([0-9])(?=[\u0980-\u09FF])/g, "$1 ").split(/[^\u0980-\u09FFa-z0-9]+/).filter(Boolean).map(sound).filter(function (k) { return k && !NOISE.test(k); });
    // "হাজীর বাড়ী" = "হাজী বাড়ী": only the last word before "বাড়ী" can carry that ending (আমির, মনির keep their র)
    w = w.map(function (k, i) { k = k.length > 3 ? k.replace(/ের$/, "") : k; if (i === w.length - 1 && k.length > 3) k = k.replace(/([\u09BE-\u09CC])র$/, "$1"); return SAME[k] || k; }).filter(function (k) { return k && !NOISE.test(k); });
    var let_ = w.filter(function (k) { return !/^[0-9]+$/.test(k); });
    return let_.join("").length >= 2 ? let_ : w;   // "মিঝি বাড়ী/২৬১": the number is left out when there is a name
  }
  var CB = new Map();
  function key(x) {   // the same key = the same house name
    var k = CB.get(x); if (k !== undefined) return k;
    var w = words(x), v = /^[\u0985-\u0994\u09BE-\u09CC]/.test(w[0] || "") ? "^" : "", s, b; var j = w.join("");
    w = w.map(function (q) { return [bones(q), q]; }).sort(function (p, q) { return p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : 1; });   // "হাজী মহসীন" = "মহসীন হাজী"
    s = w.map(function (q) { return q[1]; }).join(""); b = v + w.map(function (q) { return q[0]; }).join("");
    if (s && /^[0-9]+$/.test(s)) { s = en(x).replace(/[^0-9\/-]+/g, " ").trim(); k = { s: s, b: s, k: "n:" + s, n: 1 }; CB.set(x, k); return k; }
    k = { s: s, b: b, j: j, k: !s ? "" : b.replace("^", "").length >= 5 ? "b:" + b : "s:" + s };
    CB.set(x, k); return k;
  }
  function lev(a, b, max) {
    if (a === b) return 0; if (Math.abs(a.length - b.length) > max) return max + 1;
    var p = [], c = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c[0] = i; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); var t = p; p = c; c = t; }
    return p[b.length];
  }
  var NAMED = /বা(ড|ড়|ড\u09BC|ঢ়|ঢ\u09BC)[িী]?|বাসভবন|ভিলা|ম(ঞ্জি|নজি|ঞ্জী)ল|নিবাস|কুটির|কুঠির|হাউ[জস]|ভবন|ভিটা|কটেজ/;
  var split = function (a) { return uni(a).split(/[,;।]+/).map(function (x) { return x.trim(); }); };
  var most = function (list) { var c = {}, best = "", n = 0; list.forEach(function (x) { if (!x) return; c[x] = (c[x] || 0) + 1; if (c[x] > n || (c[x] === n && x < best)) { n = c[x]; best = x; } }); return best; };

  // which place names say nothing inside this voter area: the area's own name, its union, upazila and district
  function places(rows) {
    var up = {}, first = {}, raw = {}, n = rows.length, dull = {};
    rows.forEach(function (r) { r.p.forEach(function (x, i) { var q = key(x), k = q.s; if (!k || !i) return; raw[k] = q.j || k; if (i === 1) first[k] = (first[k] || 0) + 1; else up[k] = (up[k] || 0) + 1; }); });
    var ar = key(uni(rows[0].r.ar).replace(/\(.*$/, "")).s; if (ar) dull[ar] = 1;
    Object.keys(up).forEach(function (k) { if (up[k] >= Math.max(3, n * .02)) dull[k] = 1; });
    var D = Object.keys(dull).filter(function (k) { return bones(k).length >= 3; });
    Object.keys(raw).forEach(function (k) { if (!dull[k] && (first[k] || 0) + (up[k] || 0) < Math.max(6, n * .01) && D.some(function (d) { return raw[d] && (bones(raw[d]) === bones(raw[k]) || lev(raw[d], raw[k], 2) <= (d.length > 6 ? 2 : 1)); })) dull[k] = 1; });
    return dull;
  }
  function build(rows, joins) {
    joins = joins || {}; var areas = new Map(), out = [], pairs = [];
    rows.forEach(function (r) { var k = r.ar || ""; if (!areas.has(k)) areas.set(k, []); areas.get(k).push({ r: r, p: split(r.a) }); });
    areas.forEach(function (list, ar) {
      var dull = places(list), G = new Map(), UP = {};
      list.forEach(function (x) {
        // "১৭৩, ইয়াছিন হাজী বাড়ি, হামছাদী": the house name comes after the number
        if (x.p.length > 1 && !/[\u0985-\u09B9a-z]{2}/i.test(x.p[0].replace(/নং|হোল্ডিং|বাসা|[ািীুূেৈোৌ্ঃংঁ]/g, "")) && NAMED.test(x.p[1])) x.p = x.p.slice(1);
        var h = key(x.p[0]), none = h.n ? "num" : !h.s || (!NAMED.test(x.p[0]) && dull[h.s]) ? "none" : "";
        var pl = x.p.slice(1).filter(function (q) { var k = key(q); return k.s && !k.n && !dull[k.s] && !/^হো\S*\s*[-:ঃ]?\s*(নং)?\s*[-:ঃ]?\s*[০-৯0-9]/.test(q); })[0] || "";
        x.pl = pl; var pk = key(pl), pk1 = pk.b.length >= 3 ? pk.b : pk.s, k = none ? none : h.k + "|" + pk1;
        if (!G.has(k)) G.set(k, { k: k, h: h, pk: pk1, m: [], none: none }); G.get(k).m.push(x);
      });
      var gs = Array.from(G.values()).filter(function (g) { return !g.none; });
      // short names: one vowel sign may differ when the word is long enough (পাটওয়ারী / পাটয়ারী)
      var root = function (k) { while (UP[k]) k = UP[k]; return k; };
      var join = function (a, b) { a = root(a.k); b = root(b.k); if (a !== b) UP[b] = a; };
      gs.sort(function (a, b) { return b.m.length - a.m.length; });
      for (var i = 0; i < gs.length; i++) for (var j = i + 1; j < gs.length; j++) {
        var a = gs[i], b = gs[j]; if (a.pk !== b.pk) continue;
        if (a.h.b === b.h.b && a.h.s.length >= 6 && lev(a.h.s, b.h.s, 1) <= 1) { join(a, b); continue; }
        var L = Math.min(a.h.b.length, b.h.b.length);
        if (L >= 6 && lev(a.h.b, b.h.b, 1) <= 1 && !/[0-9]/.test(a.h.s + b.h.s)) { var pk = ar + "#" + [a.k, b.k].sort().join("#"); pairs.push({ x: a, y: b, key: pk }); if (joins[pk]) join(a, b); }
      }
      var H = new Map();
      G.forEach(function (g) { var k = g.none ? g.none : root(g.k); if (!H.has(k)) H.set(k, { ar: ar, none: g.none, m: [], k: k }); var h = H.get(k); h.m = h.m.concat(g.m); });
      var hs = Array.from(H.values());
      var tidy = function (x) { return x.replace(/^[০-৯0-9]+\s*[\/,.-]?\s*(?=[\u0985-\u09B9])(?!নং)/, "").replace(/\s*[\/-]?\s*(বাসা\s*-?)?\s*[০-৯0-9]+\s*$/, "").trim(); };
      hs.forEach(function (h) {
        var nm = h.m.map(function (x) { return tidy(x.p[0]); }), good = nm.filter(function (x) { return NAMED.test(x); });
        h.name = h.none ? "" : most(good.length ? good : nm); h.place = h.none ? "" : most(h.m.map(function (x) { return x.pl; }));
        h.also = h.none ? [] : Array.from(new Set(nm)).filter(function (x) { return x && x !== h.name; });
        h.sort = h.name.replace(/^(মোঃ|মৌঃ|মৌ:|মাওঃ)\s*/, "");
        if (h.none === "num") { h.nos = new Map(); h.m.forEach(function (x) { h.nos.set(x.r, x.p[0].trim()); }); }
        h.m = h.m.map(function (x) { return x.r; }).sort(function (x, y) { return h.nos && num(h.nos.get(x)) - num(h.nos.get(y)) || (x.g || "").localeCompare(y.g || "") * -1 || num(x.s) - num(y.s); });
      });
      var RANK = { "": 0, num: 1, none: 2 };
      hs.sort(function (a, b) { return RANK[a.none] - RANK[b.none] || a.sort.localeCompare(b.sort, "bn") || a.place.localeCompare(b.place, "bn"); });
      hs.forEach(function (h, i) { h.no = i + 1; });
      out = out.concat(hs);
    });
    pairs.forEach(function (p) { [p.x, p.y].forEach(function (g) { if (!g.label) { g.label = most(g.m.map(function (x) { return x.p[0]; })) + (g.m[0].pl ? ", " + g.m[0].pl : ""); g.n = g.m.length; } }); });
    pairs.sort(function (a, b) { return Math.min(b.x.n, b.y.n) - Math.min(a.x.n, a.y.n) || b.x.n - a.x.n; });
    return { houses: out, n: rows.length, pairs: pairs };
  }
  /* The order of the slips. VPHOUSE.order(v) turns the houses of build() into groups that can be printed one after another:
     { t:"h" house | "n" house known by its number | "f" family | "1" one voter alone, no, name, place, ar, m:[rows] }
     Named houses keep the number they have in the house-wise list. An address without a house name ("বেড়িবাঁধ", only the village)
     is shared by many families, so those voters are put together by family: husband and wife, father and children, brothers and sisters. */
  var TITLE = /^(মৃত|মরহুম|মরহুমা|মোহামদ|মুহামদ|মোহামমদ|মোসামত|মোসামমত|মোসা|মো|মোস|আলহাজ|হাজি|মুসামত|md|mohammad|mst|late|সরি|সরিমতি)$/, NM = new Map();
  function man(x) {
    x = uni(x); var k = NM.get(x); if (k !== undefined) return k;
    k = x.replace(/মো(ছা|সা)?[ঃ:.]/g, " ").replace(/(^|\s)(আবঃ|আঃ|আ:)/g, "$1আব্দুল ").split(/[^\u0980-\u09FFa-zA-Z]+/).filter(Boolean).map(function (w) { return sound(w.toLowerCase()); }).filter(function (w) { return w && !TITLE.test(w); }).join("");
    if (k.length < 3) k = ""; NM.set(x, k); return k;
  }
  function year(r) { var m = en(r.d).match(/(?:19|20)\d\d/); return m ? +m[0] : 0; }
  function families(L) {
    var P = L.map(function (_, i) { return i; }), f = function (x) { while (P[x] !== x) x = P[x] = P[P[x]]; return x; }, u = function (a, b) { a = f(a); b = f(b); if (a !== b) P[Math.max(a, b)] = Math.min(a, b); };
    var A = L.map(function (r) { return key(split(r.a)[0]).k + "|" + (split(r.a)[1] ? key(split(r.a)[1]).k : ""); }), men = {}, wife = {}, sib = {};
    L.forEach(function (r, i) {
      var n = man(r.n), h = man(r.f); if (!n) return;
      if (r.g !== "নারী") (men[A[i] + "|" + n] = men[A[i] + "|" + n] || []).push(i);
      if (r.g !== "পুরুষ" && r.fl !== "পিতা" && h) (wife[A[i] + "|" + h + "|" + n] = wife[A[i] + "|" + h + "|" + n] || []).push(i);
    });
    L.forEach(function (r, i) {
      var h = man(r.f), m = man(r.m), y = year(r); if (!h) return;
      // the husband or father, when exactly one man of that name (and of a possible age) lives at this address
      var c = (men[A[i] + "|" + h] || []).filter(function (j) { var z = year(L[j]); if (j === i) return false; if (!y || !z) return true; return r.fl === "পিতা" || r.g === "পুরুষ" ? y - z >= 14 && y - z <= 65 : Math.abs(y - z) <= 65; });
      if (c.length === 1) u(i, c[0]);
      if (r.fl === "স্বামী" || !m) return;
      var w = (wife[A[i] + "|" + h + "|" + m] || []).filter(function (j) { var z = year(L[j]); return j !== i && (!y || !z || y - z >= 12); });   // the mother, a widow too
      if (w.length === 1) u(i, w[0]);
      var k = A[i] + "|" + h + "|" + m; if (sib[k] == null) sib[k] = i; else u(sib[k], i);
    });
    var G = new Map(); L.forEach(function (r, i) { var k = f(i); if (!G.has(k)) G.set(k, []); G.get(k).push(r); });
    return Array.from(G.values());
  }
  function order(v) {
    var size = {}, out = [], areas = []; v.houses.forEach(function (h) { if (size[h.ar] == null) { size[h.ar] = 0; areas.push(h.ar); } size[h.ar] += h.m.length; });
    var bySex = function (x, y) { return (x.g || "").localeCompare(y.g || "") * -1 || num(x.s) - num(y.s); };
    areas.forEach(function (ar) {
      var no = 0, rest = [], put = function (t, name, place, m) { out.push({ t: t, no: ++no, name: name, place: place, ar: ar, m: m }); };
      v.houses.forEach(function (h) {
        if (h.ar !== ar) return;
        var crowd = !h.none && (h.m.length > 25 && !NAMED.test(h.name) || h.m.length > 60 && h.m.length > size[ar] * .25);   // a road, an embankment or the village itself
        if (h.none === "num") {
          var N = new Map(); h.m.forEach(function (r) { var k = en(h.nos.get(r)).replace(/[^0-9\/-]+/g, " ").trim() + "|" + key(split(r.a)[1]).k; if (!N.has(k)) N.set(k, []); N.get(k).push(r); });
          N.forEach(function (m) { if (m.length > 25) rest = rest.concat(m); else put("n", h.nos.get(m[0]), split(m[0].a)[1] || "", m); });
        } else if (h.none || crowd) rest = rest.concat(h.m);
        else { no = h.no - 1; put("h", h.name, h.place, h.m); }
      });
      var F = families(rest); F.forEach(function (m) { m.sort(bySex); });
      F.sort(function (a, b) { return (b.length > 1) - (a.length > 1) || bySex(a[0], b[0]); });
      F.forEach(function (m) { put(m.length > 1 ? "f" : "1", "", split(m[0].a)[0], m); });
    });
    return out;
  }
  window.VPHOUSE = { build: build, order: order, _key: key };
})();
