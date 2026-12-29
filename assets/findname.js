/* ভোট প্রচার — finds a voter although the name is spelled another way (ছবিনা / সবিনা / সাবিনা, মুজিবর / মজিবুর).
   Works on the device only. VF.near(query, rows, r => [name, father, mother]) -> [{ r, s, all }], best first.
   all: every important word of the query was found somewhere (name, father or mother) */
(function () {
  "use strict";
  var TITLE = /^(?:মোঃ|মো|মোছাঃ|মোছা|মোসাঃ|মোসা|মোছাম্মৎ|মোসাম্মৎ|মোসাম্মাৎ|মোসাম্মত|মোহাম্মদ|মুহাম্মদ|মোহাম্মাদ|মৃত|মরহুম|মরহুমা|আলহাজ্ব|আলহাজ|জনাব|শ্রী|শ্রীমতী|শ্রীমতি|md|mst|mrs|mr|late|পিতা|স্বামী|মাতা|নাম)$/i;
  // one key for letters that sound the same
  function key(w) {
    return String(w || "").normalize("NFC").replace(/্য/g, "").replace(/[্ঁংঙঃ:'’.]/g, "")
      .replace(/ী/g, "ি").replace(/ূ/g, "ু").replace(/ঈ/g, "ই").replace(/ঊ/g, "উ").replace(/ৈ/g, "ই").replace(/ৌ/g, "উ")
      .replace(/[শষছ]/g, "স").replace(/ণ/g, "ন").replace(/\u09AF\u09BC|\u09DF|ঞ/g, "\u0001").replace(/\u09A1\u09BC|\u09DC|\u09A2\u09BC|\u09DD/g, "র").replace(/\u09BC/g, "")
      .replace(/য/g, "জ").replace(/ৎ/g, "ত").replace(/ঋ|ৃ/g, "রি").replace(/\u0001/g, "য").replace(/(.)\1+/g, "$1");
  }
  var LB = { "ক":"k","খ":"k","গ":"g","ঘ":"g","চ":"c","ছ":"s","জ":"j","ঝ":"j","য":"j","ট":"t","ঠ":"t","ত":"t","থ":"t","ৎ":"t","ড":"d","ঢ":"d","দ":"d","ধ":"d","ণ":"n","ন":"n","ঞ":"n","ঙ":"n","ং":"n","প":"p","ফ":"f","ব":"b","ভ":"b","ম":"m","র":"r","ল":"l","শ":"s","ষ":"s","স":"s","ি":"i","ী":"i","ই":"i","ঈ":"i","ঋ":"ri","ৃ":"ri","ু":"u","ূ":"u","উ":"u","ঊ":"u" };
  var once = function (x) { return x.replace(/(.)\1+/g, "$1"); };
  function latB(w) { return once(Array.from(String(w).normalize("NFC").replace(/\u09AF\u09BC|\u09DF/g, "").replace(/\u09A1\u09BC|\u09DC|\u09A2\u09BC|\u09DD/g, "র")).map(function (c) { return LB[c] || ""; }).join("")); }
  function latE(w) { return once(w.toLowerCase().replace(/ch/g, "s").replace(/x/g, "ks").replace(/ph/g, "f").replace(/ee|y/g, "i").replace(/oo/g, "u").replace(/c|q/g, "k").replace(/z/g, "j").replace(/v/g, "b").replace(/[aeohw]/g, "").replace(/[^a-z]/g, "")); }
  // surnames and endings so common that they do not say who it is
  var COMMON = {}; "বেগম খাতুন আক্তার আকতার বিবি নেছা নেসা নাহার খানম সুলতানা বানু রানী পারভীন মিয়া মিঞা মিয়াজী আলী হোসেন হোসাইন উদ্দিন উদ্দীন রহমান ইসলাম আহমেদ আহমদ আহাম্মদ খান চৌধুরী শেখ মোল্লা মন্ডল সরকার ভূঁইয়া হাওলাদার আব্দুল আবদুল আবুল হক উল্লাহ উল্যা আঃ দাস".split(" ").forEach(function (w) { COMMON[key(w)] = COMMON[latB(w)] = 1; });
  var PAIR = {}; ["বভ","দধ","তথ","টঠ","টত","ডদ","ডর","কখ","গঘ","চস","জঝ","পফ","যই","যও","লন"].forEach(function (p) { PAIR[p] = PAIR[p[1] + p[0]] = 1; });
  var V = /[\u09BE-\u09CCঅ-ঔiu]/, cost = function (c) { return V.test(c) ? .4 : 1; };
  function swap(a, b) { return a === b ? 0 : V.test(a) && V.test(b) ? .3 : PAIR[a + b] ? .4 : Math.max(cost(a), cost(b)); }
  // 1 = the same name, 0 = nothing alike; a wrong vowel sign counts much less than a wrong letter
  function like(a, b) {
    if (a === b) return 1; if (!a || !b) return 0;
    if (a.length > 2 && b.indexOf(a) === 0) return .96; if (a.length > 3 && b.indexOf(a) > 0) return .93;
    var la = 0, lb = 0, i, j, p = [0], c; for (i = 0; i < a.length; i++) la += cost(a[i]); for (j = 0; j < b.length; j++) { lb += cost(b[j]); p[j + 1] = lb; }
    var m = Math.max(la, lb); if (Math.abs(la - lb) > m * .4) return 0;
    for (i = 0; i < a.length; i++) { c = [p[0] + cost(a[i])]; for (j = 0; j < b.length; j++) c[j + 1] = Math.min(p[j] + swap(a[i], b[j]), p[j + 1] + cost(a[i]), c[j] + cost(b[j])); p = c; }
    var s = 1 - p[b.length] / m; return a[0] !== b[0] && swap(a[0], b[0]) > .4 ? s - .12 : s;
  }
  var RW = new WeakMap();
  function words(r, get) {
    var w = RW.get(r); if (w) return w; w = { b: [], l: null, t: [] };
    get(r).forEach(function (f, i) { String(f || "").normalize("NFC").split(/[\s,()\-]+/).forEach(function (x) { if (!x || TITLE.test(x.replace(/[.:]/g, ""))) return; var k = key(x); if (k) { w.b.push([k, i]); w.t.push([x, i]); } }); });
    RW.set(r, w); return w;
  }
  function near(q, rows, get, max) {
    var en = /[a-z]/i.test(q), ws = String(q || "").normalize("NFC").split(/[\s,()\-]+/).filter(function (x) { return x && !TITLE.test(x.replace(/[.:]/g, "")); })
      .map(function (x) { return en ? latE(x) : key(x); }).filter(function (x) { return x.length > 1; }).slice(0, 8);
    if (!ws.length) return [];
    var main = ws.map(function (w) { return !COMMON[w]; }); if (main.indexOf(true) < 0) main = main.map(function () { return true; });
    var memo = ws.map(function () { return new Map(); }), LIM = .74, full = [], part = [];
    rows.forEach(function (r) {
      var w = words(r, get), L = w.b; if (en) L = w.l = w.l || w.t.map(function (x) { return [latB(x[0]), x[1]]; });
      var sum = 0, tot = 0, ok = 0, need = 0, first = 0;
      ws.forEach(function (x, n) {
        var best = 0, m = memo[n];
        for (var i = 0; i < L.length; i++) { var k = L[i][0], s = m.get(k); if (s === undefined) m.set(k, s = like(x, k)); if (L[i][1]) s *= .97; if (s > best) best = s; }
        var t = main[n] ? 1 : .25; tot += t; sum += best >= LIM - .04 ? best * t : 0;
        if (main[n]) { need++; if (best >= LIM - .03) { ok++; if (!n) first = 1; } }
      });
      if (!ok) return; (ok === need ? full : part).push({ r: r, s: sum / tot + (first ? .01 : 0), all: ok === need });
    });
    var by = function (a, b) { return b.s - a.s; };
    return (full.length ? full : part).sort(by).slice(0, max || 60);
  }
  window.VF = { key: key, like: like, near: near };
})();
