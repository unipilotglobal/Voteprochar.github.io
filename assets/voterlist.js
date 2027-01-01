/* ভোট প্রচার — voter list reader, shared by slip.html and hisab.html.
   Everything runs in the browser; nothing is uploaded.
   VL.FIELDS     field keys and Bangla labels
   VL.bijoy(t)   convert Bijoy / SutonnyMJ (ANSI) Bangla text to Unicode
   VL.readFile(file, onStatus) -> Promise<{rows, note}>  (Excel, CSV, text, PDF, photos)
   VL.parseText(text, meta)    -> rows from EC-style text ("০০১. নাম: … ভোটার নং: …")
   VL.check(rows)              -> problems found (missing serials, duplicates, bad voter numbers)
   A row is an object: {s,n,f,m,v,d,o,a,ar,w,g,c} (see FIELDS). */
(function () {
  "use strict";
  var FIELDS = [
    ["s", "ক্রমিক নং"], ["n", "ভোটারের নাম"], ["f", "পিতা / স্বামী"], ["m", "মাতা"],
    ["v", "ভোটার নং"], ["d", "জন্ম তারিখ"], ["o", "পেশা"], ["a", "ঠিকানা"],
    ["ar", "ভোটার এলাকা"], ["w", "ওয়ার্ড"], ["g", "নারী / পুরুষ"], ["c", "ভোটকেন্দ্র"]
  ];
  var GUESS = {
    s: /ক্রম|সিরিয়াল|serial|sl\b|^no\.?$|^#$/i, n: /^(ভোটারের )?নাম$|^name|voter.?name/i,
    f: /পিতা|স্বামী|father|husband/i, m: /মাতা|mother/i, v: /ভোটার ?নং|ভোটার নম্বর|voter.?(no|id|num)/i,
    d: /জন্ম|birth|dob/i, o: /পেশা|occupation|profession/i, a: /ঠিকানা|address/i,
    ar: /এলাকা|গ্রাম|area|village/i, w: /ওয়ার্ড|ward/i, g: /লিঙ্গ|নারী|পুরুষ|gender|sex/i, c: /কেন্দ্র|centre|center/i
  };
  var BN = "০১২৩৪৫৬৭৮৯";
  var toEn = function (s) { return String(s).replace(/[০-৯]/g, function (d) { return BN.indexOf(d); }); };
  var toBn = function (s) { return String(s).replace(/\d/g, function (d) { return BN[d]; }); };
  // NFC: one form for ড় ঢ় য় (PDFs and phone keyboards use both)
  var clean = function (s) { return String(s == null ? "" : s).normalize("NFC").replace(/\s+/g, " ").trim(); };

  /* ---------- Bijoy (SutonnyMJ) to Unicode ---------- */
  var BJ = [
    ["i¨","র‌্য"],["ª¨","্র্য"],["°","ক্ক"],["±","ক্ট"],["³","ক্ত"],["K¡","ক্ব"],["¯Œ","স্ক্র"],["µ","ক্র"],["K¬","ক্ল"],["¶","ক্ষ"],["ÿ","ক্ষ"],["·","ক্স"],
    ["¸","গু"],["»","গ্ধ"],["Mœ","গ্ন"],["M¥","গ্ম"],["Mø","গ্ল"],["¼","ঙ্ক"],["•¶","ঙ্ক্ষ"],["•L","ঙ্খ"],["½","ঙ্গ"],["•N","ঙ্ঘ"],
    ["”Q¡","চ্ছ্ব"],["”P","চ্চ"],["”Q","চ্ছ"],["”T","চ্ঞ"],["¾¡","জ্জ্ব"],["¾","জ্জ"],["À","জ্ঝ"],["Á","জ্ঞ"],["R¡","জ্ব"],
    ["Â","ঞ্চ"],["Ã","ঞ্ছ"],["Ä","ঞ্জ"],["Å","ঞ্ঝ"],["Æ","ট্ট"],["U¡","ট্ব"],["U¥","ট্ম"],["Ç","ড্ড"],["È","ণ্ট"],["É","ণ্ঠ"],["Ý","ন্স"],["Ê","ণ্ড"],
    ["š‘","ন্তু"],["Y^","ণ্ব"],["Ë¡","ত্ত্ব"],["Ë","ত্ত"],["Ì","ত্থ"],["Zœ","ত্ন"],["Z¥","ত্ম"],["Í","ত্ম্য"],["Z¡","ত্ব"],["_¡","থ্ব"],
    ["˜M","দ্গ"],["˜N","দ্ঘ"],["Ï","দ্দ"],["×","দ্ধ"],["Ø","দ্ব"],["™¢","দ্ভ"],["Ù","দ্ম"],["aŸ","ধ্ব"],["a¥","ধ্ম"],
    ["›U","ন্ট"],["Ú","ন্ঠ"],["Û","ন্ড"],["šÍ","ন্ত"],["š—","ন্ত"],["¯¿","স্ত্র"],["Î","ত্র"],["š¿","ন্ত্র"],["š’","ন্থ"],["›Ø","ন্দ্ব"],["›`","ন্দ"],
    ["Ü","ন্ধ"],["bœ","ন্ন"],["š^","ন্ব"],["b¥","ন্ম"],["Þ","প্ট"],["ß","প্ত"],["cœ","প্ন"],["à","প্প"],["c¬","প্ল"],["á","প্স"],["d¬","ফ্ল"],
    ["â","ব্জ"],["ã","ব্দ"],["ä","ব্ধ"],["eŸ","ব্ব"],["e¬","ব্ল"],["å","ভ্র"],["gœ","ম্ন"],["¤ú","ম্প"],["ç","ম্ফ"],["¤^","ম্ব"],["¤¢ª","ম্ভ্র"],
    ["¤¢","ম্ভ"],["¤§","ম্ম"],["¤¬","ম্ল"],["é","ল্ক"],["ê","ল্গ"],["ë","ল্ট"],["ì","ল্ড"],["í","ল্প"],["î","ল্ফ"],["j¦","ল্ব"],["j¥","ল্ম"],["jø","ল্ল"],
    ["ï","শু"],["ð","শ্চ"],["kœ","শ্ন"],["k¦","শ্ব"],["k¥","শ্ম"],["kø","শ্ল"],["®‹","ষ্ক"],["®Œ","ষ্ক্র"],["ó","ষ্ট"],["ô","ষ্ঠ"],["ò","ষ্ণ"],
    ["®ú","ষ্প"],["õ","ষ্ফ"],["®§","ষ্ম"],["¯‹","স্ক"],["÷","স্ট"],["ö","স্খ"],["¯Í","স্ত"],["¯‘","স্তু"],["¯’","স্থ"],["mœ","স্ন"],["¯ú","স্প"],
    ["ù","স্ফ"],["¯^","স্ব"],["¯§","স্ম"],["¯ø","স্ল"],["û","হু"],["nè","হ্ণ"],["nŸ","হ্ব"],["ý","হ্ন"],["þ","হ্ম"],["n¬","হ্ল"],["ü","হৃ"],
    ["Av","আ"],["A","অ"],["B","ই"],["C","ঈ"],["D","উ"],["E","ঊ"],["F","ঋ"],["G","এ"],["H","ঐ"],["I","ও"],["J","ঔ"],
    ["K","ক"],["L","খ"],["M","গ"],["N","ঘ"],["O","ঙ"],["P","চ"],["Q","ছ"],["R","জ"],["S","ঝ"],["T","ঞ"],["U","ট"],["V","ঠ"],["W","ড"],["X","ঢ"],
    ["Y","ণ"],["Z","ত"],["_","থ"],["`","দ"],["a","ধ"],["b","ন"],["c","প"],["d","ফ"],["e","ব"],["f","ভ"],["g","ম"],["h","য"],["i","র"],["j","ল"],
    ["k","শ"],["l","ষ"],["m","স"],["n","হ"],["o","ড়"],["p","ঢ়"],["q","য়"],["r","ৎ"],["s","ং"],["t","ঃ"],["u","ঁ"],
    ["v","া"],["w","ি"],["x","ী"],["y","ু"],["z","ু"],["æ","ু"],["~","ূ"],["ƒ","ূ"],["„","ৃ"],["…","ৃ"],["‡","ে"],["†","ে"],["ˆ","ৈ"],["‰","ৈ"],["Š","ৗ"],
    ["|","।"],["&","্"],["^","্ব"],["‘","্তু"],["’","্থ"],["Œ","্ক্র"],["—","্ত"],["¨","্য"],["ª","্র"],["«","্র"],["¬","্ল"],
    ["®","ষ্"],["¯","স্"],["¤","ম্"],["›","ন্"],["š","ন্"],["˜","দ্"],["™","দ্"],["•","ঙ্"],["”","চ্"],["¢","্ভ"],["£","্ভ্র"],["¥","্ম"],["¦","্ব"],
    ["§","্ম"],["Ÿ","্ব"],["œ","্ন"],["ø","্ল"],["©","\uE000"],
    ["0","০"],["1","১"],["2","২"],["3","৩"],["4","৪"],["5","৫"],["6","৬"],["7","৭"],["8","৮"],["9","৯"]
  ].sort(function (x, y) { return y[0].length - x[0].length; });
  var BJ1 = {}; BJ.forEach(function (p) { (BJ1[p[0][0]] = BJ1[p[0][0]] || []).push(p); });
  var CONS = "[\u0995-\u09B9\u09DC\u09DD\u09DF]\u09BC?", CLUSTER = CONS + "(?:্" + CONS + ")*";
  function bijoy(t) {
    t = String(t || "");
    var out = "", i = 0;
    while (i < t.length) {
      var list = BJ1[t[i]], hit = null;
      if (list) for (var k = 0; k < list.length; k++) if (t.substr(i, list[k][0].length) === list[k][0]) { hit = list[k]; break; }
      if (hit) { out += hit[1]; i += hit[0].length; } else { out += t[i]; i++; }
    }
    // kars typed before the letter (ি ে ৈ) go after the whole cluster
    out = out.replace(new RegExp("([িেৈ])(" + CLUSTER + ")", "g"), "$2$1");
    out = out.replace(/ে([া])/g, "ো").replace(/ৌ/g, "ৌ");
    // reph (র্) is typed after the cluster and its kar: move it in front
    out = out.replace(new RegExp("(" + CLUSTER + "[ািীুূৃেৈোৌ]*)\uE000", "g"), "র্$1").replace(/\uE000/g, "র্");
    return out;
  }
  function looksBijoy(t) {
    var lat = (t.match(/[A-Za-z]/g) || []).length, bnc = (t.match(/[\u0980-\u09FF]/g) || []).length;
    return lat > 40 && lat > bnc * 2 && /bvg|wcZv|gvZv|wVKvbv|fvUvi/.test(t);
  }

  /* ---------- EC PDFs in "visual order" ----------
     Many EC PDFs store ি ে ৈ before the letter (as they are drawn), so the text reads "িপতা", "েভাটার".
     Some joined letters have no Unicode in the font and come out as other symbols. */
  // EC "Bangla" font: symbols for joined letters, read off the printed pages of a real EC list
  var GLYPH = {
    "\u00CE": "\uE000",                         // Î reph (র্), comes after its letter
    "\u00CF": "\uE001", "\u00D0": "\uE002",     // Ï = ে, Ð = ৈ (drawn before the letter)
    "\u00CB": "্য", "\u00EA": "ঙ্গ", "\u0125": "ন্ম", "\u0154": "শ্চ", "\u0117": "দ্দ", "\u00D7": "ক্ত",
    "\u0183": "দু", "\u017F": "নু", "\u0114": "ত্র", "\u0181": "রু", "\u0180": "সু", "\u0147": "ম্ম",
    "\u0122": "ন্ত", "\u01A3": "কু", "\u0128": "ন্ন", "\u0144": "ম্ব", "\u0169": "স্ত", "\u0186": "হু",
    "\u00F5": "জ্জ", "\u0127": "ন্দ্র", "\u013A": "ব্দ", "\u00D9": "ক্ষ", "\u014C": "ল্ল", "\u015B": "শ্ব",
    "\u008C": "ন্", "\u016E": "স্ব", "\u015E": "ষ্ট", "\u012F": "ন্য", "\u0158": "শ্র", "\u013D": "ব্র",
    "\u0133": "প্ন", "\u018E": "স্ত্র", "\u0134": "প্র", "\u013C": "ব্ব", "\u0129": "ন্স", "\u00FD": "ঞ্জ",
    "\u0142": "ম্প", "\u016B": "স্ন", "\u0168": "স্ট", "\u00E5": "গ্র", "\u0171": "স্ত্র", "\u015D": "ষ্ণ",
    "\u0150": "ল্প", "\u0110": "ত্ন", "\u0124": "ন্দ", "\u011C": "দ্ধ", "\u011B": "দ্ধ", "\u0184": "শু",
    "\u0161": "ষ্প", "\u00D4": "ক্স", "\u00D8": "ক্র", "\u008E": "ফ্", "\u0113": "ত্ত", "\u00D1": "ক্ক",
    "\u00FB": "ঞ্চ", "\u0119": "দ্র", "\u00EF": "চ্ছ", "\u0091": "শ্", "\u0096": "শ্", "\u0137": "ফ্র",
    "\u00A2": "ন্", "\u0173": "স্য", "\u018F": "ন্দু", "\u0126": "ন্ধ", "\u0166": "স্ক", "\u016F": "স্ম",
    "\u00EE": "চ্চ", "\u0130": "প্ত", "\u0185": "হৃ", "\u014F": "ল্ড", "\u0132": "প্প", "\u03BC": "ড়", "\u00C2": "য়", "\u00CC": "্ল",
    "\u007F": "ছ্", "\u008F": "ব্", "\u017D": "গু", "\u017E": "ন্তু", "\u0182": "রূ", "\u017C": "হ্য",
    "\u018C": "শ্রু", "\u0140": "ভ্র", "\u0131": "প্ল", "\u0103": "ড্র", "\u012E": "ন্ত্র", "\u016C": "স্প",
    "\u0159": "শ্য", "\u0162": "স্ট্র", "\u00FF": "ট্ট", "\u25CC": "", "\u0000": ""
  };
  var GLYPH_RE = new RegExp("[" + Object.keys(GLYPH).map(function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); }).join("") + "]", "g");
  var REAL_VISUAL = /(?:^|[\s:,.।()ঃ\u0985-\u0994\u09BE-\u09CC])[িেৈ]\s?[\u0995-\u09B9\u09DC-\u09DF]/g;
  function looksVisual(t) {
    t = String(t);
    var m = t.match(REAL_VISUAL), p = t.match(/[\u00CE\u00CF\u00D0]/g);
    return (!!m && m.length >= 3) || (!!p && p.length >= 3);
  }
  // onlyPrivate: the real ি ে ৈ are already in typed order (list read by an earlier version of this file)
  function fixVisual(t, onlyPrivate) {
    t = String(t).replace(/\u25CC\u09CD?/g, "").replace(GLYPH_RE, function (c) { return GLYPH[c]; });
    t = t.replace(/([\u0980-\u09FF])\}|\}(?=[\u0980-\u09FF])/g, function (x, pre) { return (pre || "") + "ঙ্গ"; });
    var C = "[\u0995-\u09B9\u09DC\u09DD\u09DF]\u09BC?(?:\u09CD[\u0995-\u09B9\u09DC\u09DD\u09DF]\u09BC?)*";
    var PRE = onlyPrivate ? "[\uE001\uE002]" : "[িেৈ\uE001\uE002]";
    t = t.replace(new RegExp("(" + PRE + ")\\s?(" + C + ")(\uE000?)", "g"), "$2$3$1");
    if (onlyPrivate === "half") {
      // list read by the version before this one: only vowel signs left in front of ড় ঢ় য় are still out of place
      t = t.replace(/(^|[\s:,.।()ঃ\u0985-\u0994\u09BE-\u09CC\uE001\uE002])([িেৈ])([\u09DC\u09DD\u09DF]|[ডঢয]\u09BC)/g, "$1$3$2");
    }
    t = t.replace(/ঁ([াীূৗ])/g, "$1ঁ");   // ঁ is drawn before া but typed after it
    t = t.replace(/\uE001/g, "ে").replace(/\uE002/g, "ৈ");
    t = t.replace(/ে([া])/g, "ো").replace(/ৌ/g, "ৌ");
    t = t.replace(new RegExp("(" + C + ")\uE000", "g"), "র্$1").replace(/\uE000/g, "র্");
    return t;
  }
  // Bangla words that still hold stray symbols: joined letters the font did not map
  var ODD = /[\u0980-\u09FF][^\s\u0980-\u09FF\d.,:;।()\/'"-]|[^\s\u0980-\u09FF\d.,:;।()\/'"-][\u0980-\u09FF]/;
  function normText(t, mode) {
    t = String(t || ""); if (looksBijoy(t)) t = bijoy(t); if (mode === "half" || looksVisual(t)) t = fixVisual(t, mode);
    return known(lakshmi(joinSplit(t.normalize("NFC"))));
  }
  // লক্ষ্মীপুর: many EC fonts have no Unicode for the joined letter ক্ষ্ম, so it comes out as "লÙীপুর", "লÚীপুর", "লক্ষীপুর"
  function lakshmi(t) {
    return String(t || "").replace(/ল[^\s\u0980-\u09FF0-9A-Za-z.,:;()\/'"-]{1,3}[\s\u25CC]*ী/g, "লক্ষ্মী").replace(/লক্ষী(?=\s?পুর)/g, "লক্ষ্মী");
  }
  // A symbol left inside a Bangla word is a joined letter the PDF's font did not name ("চÿগ্রাম"). Known ones are put back at once.
  // For an unknown one, every joined letter is tried in all the words that hold it, and the one that gives real words wins.
  var SYM = "[^\\s\\u0980-\\u09FF\\u200C\\u200D0-9A-Za-z.,:;।()\\/'\"“”‘’\\-–—_&+*#%\\[\\]]";
  var INW = new RegExp("(?:[\\u0980-\\u09FF]" + SYM + "|" + SYM + "[\\u0980-\\u09FF])"), ONE = new RegExp(SYM, "g");
  function known(t) {
    t = String(t || ""); if (!INW.test(t)) return t;
    return lakshmi(t.replace(/\S+/g, function (w) { return INW.test(w) ? w.replace(GLYPH_RE, function (c) { return /[\uE000-\uE002]/.test(GLYPH[c]) || !GLYPH[c] ? c : GLYPH[c]; }) : w; })).normalize("NFC");
  }
  var JOIN = "ক্ক ক্ট ক্ত ক্র ক্ল ক্ষ ক্স গ্ধ গ্ন গ্ম গ্র গ্ল ঙ্ক ঙ্খ ঙ্গ ঙ্ঘ চ্চ চ্ছ জ্জ জ্ঞ জ্ব ঞ্চ ঞ্ছ ঞ্জ ট্ট ট্র ড্ড ড্র ণ্ট ণ্ঠ ণ্ড ত্ত ত্থ ত্ন ত্ম ত্ব ত্র দ্দ দ্ধ দ্ব দ্ম দ্র ধ্ব ধ্র ন্ট ন্ঠ ন্ড ন্ত ন্ত্র ন্থ ন্দ ন্দ্র ন্ধ ন্ন ন্ব ন্ম ন্স প্ট প্ত প্ন প্প প্র প্ল ফ্র ব্জ ব্দ ব্ধ ব্ব ব্র ব্ল ভ্র ম্প ম্ব ম্ভ ম্ম ম্ল ল্ক ল্ট ল্ড ল্প ল্ল শ্চ শ্ন শ্ব শ্ম শ্র শ্ল ষ্ক ষ্ট ষ্ঠ ষ্ণ ষ্প ষ্ম স্ক স্ট স্ত স্ত্র স্থ স্ন স্প স্ফ স্ব স্ম হ্ন হ্ম হ্ব ক্ষ্ম গু রু রূ শু হু হৃ সু নু দু কু".split(" ");
  var WORDS = ("চট্টগ্রাম ব্রাহ্মণবাড়িয়া কুমিল্লা কক্সবাজার লক্ষ্মীপুর কিশোরগঞ্জ নারায়ণগঞ্জ মুন্সীগঞ্জ মুন্সিগঞ্জ মানিকগঞ্জ গোপালগঞ্জ সুনামগঞ্জ হবিগঞ্জ সিরাজগঞ্জ চাঁপাইনবাবগঞ্জ নবাবগঞ্জ পঞ্চগড় বান্দরবান সাতক্ষীরা ঝালকাঠি পার্বত্য রাঙ্গামাটি টাঙ্গাইল চুয়াডাঙ্গা ভাঙ্গা আলমডাঙ্গা নেত্রকোনা ময়মনসিংহ কুষ্টিয়া রংপুর নরসিংদী ফরিদপুর " +
    "রহমান আব্দুল আব্দুর আব্দুস আব্দুছ আবদুল্লাহ আব্দুল্লাহ উল্লাহ উল্যা মোহাম্মদ মুহাম্মদ মোহাম্মাদ আহম্মদ আহাম্মদ উদ্দিন উদ্দীন মোস্তফা মুস্তফা মোস্তাফিজুর আক্তার আকতার আখতার রাজ্জাক জব্বার ছত্তার সাত্তার খালেক মান্নান হান্নান গফ্ফার গাফফার কুদ্দুস কুদ্দুছ রশিদ রশীদ সিদ্দিক সিদ্দিকী ইব্রাহিম ইব্রাহীম ইস্রাফিল ইদ্রিস ইদ্রিছ ইসমাইল মোজাম্মেল মোয়াজ্জেম মোশাররফ মোফাজ্জল তোফাজ্জল সাজ্জাদ জিন্নাত জান্নাত জান্নাতুল ফেরদৌস শামসুন্নাহার শামসুন্নাহার নুরুন্নাহার নূরুন্নাহার নাহার মুন্নি মুন্না মুন্নী পান্না ঝর্ণা স্বপ্না স্বপন সুরুজ্জামান মনিরুজ্জামান আসাদুজ্জামান কামরুজ্জামান জামান মাষ্টার মাস্টার মিস্ত্রী মিস্ত্রি চন্দ্র চন্দ্ কৃষ্ণ লক্ষ্মী লক্ষী রঞ্জন বিশ্বাস চক্রবর্তী ভট্টাচার্য দত্ত ব্যাপারী ব্যাপারি শ্রমিক শ্রী গৃহিনী গৃহিণী ছাত্র ছাত্রী ব্যবসা প্রবাসী শিক্ষক শিক্ষিকা ডাক্তার মিস্ত্রী দক্ষিণ উত্তর পশ্চিম পূর্ব মধ্য প্রামানিক ফুল্লরা উম্মে কুলসুম হোসেন হোসাইন বক্স বকস সৈয়দ দপ্তরী ক্ষেত্র বিক্রম প্রদীপ পুষ্প পুষ্পা দুলাল নুরুল নূরুল নুর নুরজাহান রুহুল রুবেল রুমা রুমানা রুনা রুপা সুফিয়া সুমন সুলতান সুলতানা শুক্কুর শুকুর হুমায়ুন হুদা কুলছুম মুক্তা মুক্তার শান্তি শান্ত বাসন্তী জয়ন্তী অন্তর নন্দ আনন্দ গোবিন্দ বৃন্দা সন্ধ্যা সম্রাট জম্মু ইঞ্জিনিয়ার মঞ্জু মঞ্জুর মঞ্জুরুল রেঞ্জু কাঞ্চন পঞ্চানন বাচ্চু বাচ্চা সাচ্চু ইচ্ছা উচ্চ মোল্লা মোল্যা মাল্লা বেল্লাল হিল্লোল পল্লী কল্যাণ জিল্লুর ইন্তাজ মন্টু ঝন্টু পিন্টু মিন্টু সেন্টু রেন্টু লিটন ঠান্ডু পন্ডিত মন্ডল মণ্ডল আন্ডার খন্দকার ইন্দ্রজিত শুভ্র ব্রজেন্দ্র মহেন্দ্র নরেন্দ্র সুরেন্দ্র দ্বীন দ্বীপ বিদ্যা বিদ্যালয় প্রাথমিক সম্পদ চম্পা শম্ভু সম্ভু বিল্ডিং আলহাজ্ব হাজ্বী হজ্জ").split(" ");
  function healRows(rows) {
    var K = ["n", "f", "m", "o", "a", "ar", "c"], left = {}, own = {}, n = 0;
    rows.forEach(function (r) { K.forEach(function (k) {
      if (!r[k]) return; var t = known(r[k]); if (t !== r[k]) { r[k] = t; n++; }
      if (INW.test(t)) t.split(/[\s,;:()।.]+/).forEach(function (w) { if (!INW.test(w)) return; (w.match(ONE) || []).forEach(function (c) { (left[c] = left[c] || {})[w] = 1; }); });
      else if (/্|ু|ৃ/.test(t)) t.split(/[\s,;:()।.]+/).forEach(function (w) { if (w.length > 4) own[w] = (own[w] || 0) + 1; });
    }); });
    var syms = Object.keys(left), fix = {}; if (!syms.length) return { n: n, left: [] };
    var dic = {}; WORDS.forEach(function (w) { dic[w.normalize("NFC")] = 3; }); Object.keys(own).forEach(function (w) { if (!dic[w] && own[w] > 1) dic[w] = 1; });
    syms.forEach(function (c) {
      var ws = Object.keys(left[c]).filter(function (w) { return (w.match(ONE) || []).every(function (x) { return x === c; }); }).slice(0, 400), best = null, second = 0;
      JOIN.forEach(function (j) { var sc = 0; ws.forEach(function (w) { sc += dic[w.split(c).join(j).normalize("NFC")] || 0; }); if (!best || sc > best.s) { second = best ? best.s : 0; best = { j: j, s: sc }; } else if (sc > second) second = sc; });
      if (best && best.s >= 3 && best.s >= second * 2) fix[c] = best.j;
    });
    if (Object.keys(fix).length) n += swap(rows, fix);
    return { n: n, fixed: fix, left: syms.filter(function (c) { return !fix[c]; }).map(function (c) { return { c: c, w: Object.keys(left[c]).slice(0, 4) }; }) };
  }
  // put one or more letters in the place of a symbol, in the whole list
  function swap(rows, fix) {
    var n = 0; rows.forEach(function (r) { ["n", "f", "m", "o", "a", "ar", "c"].forEach(function (k) { if (!r[k] || !INW.test(r[k])) return; var t = r[k]; Object.keys(fix).forEach(function (c) { t = t.split(c).join(fix[c]); }); t = lakshmi(t.normalize("NFC")); if (t !== r[k]) { r[k] = t; n++; } }); });
    return n;
  }
  // PDFs cut words into pieces: "আব্দু ল", "মো হা ম্মদ". A vowel sign, hasanta or nukta never starts a word,
  // so a space in front of one is a cut; stray zero-width marks and odd colons are tidied too.
  function joinSplit(t) {
    return t.replace(/[\uFF1A\uFE55\uA789\u02D0]/g, ":")
      .replace(/[\u200B\uFEFF]/g, "").replace(/\u200C/g, "").replace(/\u200D(?!\u09CD\u09AF)/g, "")
      .replace(/[ \t]+([\u09BE\u09C0-\u09C4\u09CB\u09CC\u09CD\u09D7\u0981\u0982\u09BC])/g, "$1")
      .replace(/\u09CD[ \t]+(?=[\u0995-\u09B9\u09DC-\u09DF])/g, "\u09CD");
  }

  /* ---------- EC voter list text ---------- */
  var LABELS = { n: "নাম", v: "ভোটার (?:নং|নম্বর|নাম্বার)", f: "(?:পিতা|স্বামী)", m: "মাতা", o: "পেশা", d: "জ\\S{0,4} ?তারিখ", a: "ঠিকানা" };
  var NEXT = "নাম|ভোটার (?:নং|নম্বর|নাম্বার)|পিতা|স্বামী|মাতা|পেশা|জ\\S{0,4} ?তারিখ|ঠিকানা";
  var START = /(?:^|\s)([০-৯0-9]{1,5})\s*[.।)]?\s*নাম\s*[:ঃ]/g;
  function field(chunk, name) {
    var r = new RegExp("(?:^|[\\s,.।])" + name + "\\s*[:ঃ]\\s*(.*?)\\s*(?=[,]?\\s*(?:" + NEXT + ")\\s*[:ঃ]|$)");
    var x = chunk.match(r); return x ? x[1].replace(/[,;।]+$/, "").trim() : "";
  }
  function headerInfo(h) {
    h = clean(normText(h)); var o = {};
    var ar = h.match(/ভোটার এলাকার নাম\s*[:ঃ]\s*(.+?)(?=\s+(?:ভোটার এলাকার নম্বর|এলাকার নম্বর|পুরুষ|মহিলা|নারী|হিজড়া|ইউনিয়ন|ওয়ার্ড|উপজেলা|জেলা|পোস্ট|ডাকঘর|উপজেলা|সিটি|পৌরসভা|ছবি)|$)/);
    // "গশ্চি (১নং ওয়ার্ড)": what is inside the brackets belongs to the name
    var br = ar && ar[1].split("(").length > ar[1].split(")").length && h.slice(ar.index).match(/ভোটার এলাকার নাম\s*[:ঃ]\s*([^()]*\([^()]{0,40}\))/); if (br) ar = br;
    if (ar) o.ar = ar[1].replace(/[,;]+$/, "").trim();
    var w = h.match(/ওয়ার্ড\s*(?:নং|নম্বর)?\s*(?:\([^)]*\))?\s*[:ঃ]?\s*([০-৯0-9]{1,2})(?![০-৯0-9])/); if (w) o.w = toBn(w[1]);
    if (/মহিলা|নারী/.test(h)) o.g = "নারী"; else if (/পুরুষ/.test(h)) o.g = "পুরুষ"; else if (/হিজড়া|তৃতীয়/.test(h)) o.g = "হিজড়া";
    return o;
  }
  function parseText(text, meta) {
    var t = clean(normText(String(text || "").replace(/\r/g, " ")));
    var idx = [], m;
    START.lastIndex = 0;
    while ((m = START.exec(t))) idx.push({ at: m.index, s: m[1] });
    var mig = [], mm, MIG = /(?:^|\s)([০-৯0-9]{1,5})\s*[.।)]?\s*মাইগ্রেট/g, why = {};
    while ((mm = MIG.exec(t))) { mig.push(toBn(mm[1])); why[toBn(mm[1])] = "মাইগ্রেট হয়েছে"; }
    // EC lists number every entry "০০৯৬." — any such serial that is not a voter is either a note
    // (migrated, died, moved: wording and letters differ between lists) or a voter whose "নাম:" was not read
    var ser = [], sm, SER = /(?:^|\s)([০-৯0-9]{4})\s*[.।]\s/g;
    while ((sm = SER.exec(t))) ser.push({ at: sm.index, s: toBn(sm[1]), end: sm.index + sm[0].length });
    var known = {}; idx.forEach(function (o) { known[toBn(o.s)] = 1; }); mig.forEach(function (x) { known[x] = 1; });
    ser.forEach(function (o, i) {
      if (known[o.s]) return;
      var stop = t.length; [ser[i + 1] && ser[i + 1].at, (idx.find(function (q) { return q.at > o.at; }) || {}).at].forEach(function (v) { if (v != null && v < stop) stop = v; });
      var ch = t.slice(o.end, stop);
      if (new RegExp("(?:^|\\s)(?:" + LABELS.v + ")\\s*[:ঃ]").test(ch) && /(?:পিতা|স্বামী|মাতা)\s*[:ঃ]/.test(ch)) { idx.push({ at: o.at, s: o.s, rescue: 1 }); known[o.s] = 1; return; }
      var note = ch.replace(FOOT, "").trim();
      if (note && note.length <= 60 && !/[:ঃ]/.test(note)) { mig.push(o.s); why[o.s] = /^মাই\S*ট/.test(note) ? "মাইগ্রেট হয়েছে" : note; known[o.s] = 1; }
    });
    idx.sort(function (p, q) { return p.at - q.at; });
    if (!idx.length) return mig.map(function (x) { return { s: x, mig: 1, why: why[x] || "" }; });
    var head = headerInfo(t.slice(0, idx[0].at));
    var base = {}; [head, meta || {}].forEach(function (o) { for (var k in o) if (o[k]) base[k] = o[k]; });
    return idx.map(function (o, i) {
      var ch = t.slice(o.at, i + 1 < idx.length ? idx[i + 1].at : t.length);
      var r = { s: toBn(o.s) };
      for (var k in LABELS) r[k] = field(ch, LABELS[k]);
      if (o.rescue && !r.n) { // the name sits between the serial and the first label we can read
        var nm = ch.replace(/^\s*[০-৯0-9]{1,5}\s*[.।)]?\s*/, "").split(new RegExp("\\s*(?:" + NEXT + ")\\s*[:ঃ]"))[0];
        r.n = nm.replace(/^\S{0,4}\s*[:ঃ]\s*/, "").replace(/[,;।]+$/, "").trim(); r.chk = 1;
      }
      r.fl = /(?:^|[\s,.।])স্বামী\s*[:ঃ]/.test(ch) ? "স্বামী" : /(?:^|[\s,.।])পিতা\s*[:ঃ]/.test(ch) ? "পিতা" : "";
      r.v = toBn(r.v.replace(/\s/g, "")); r.d = toBn(r.d);
      // footer text (page numbers, printing dates) leaks into the last address on a page
      tidy(r);
      for (var b in base) if (!r[b]) r[b] = base[b];
      return r;
    }).filter(function (r) { return r.n; }).concat(mig.map(function (x) { var r = { s: x, mig: 1, why: why[x] || "" }; for (var b in base) r[b] = base[b]; return r; }));
  }

  // page headers and footers of the EC PDF can leak into the last field read on a page
  var FOOT = /\s*(?:পৃষ্ঠা|পাতা|Page|মুদ্রণের তারিখ|প্রকাশের তারিখ|চূড়ান্ত ভোটার তালিকা|খসড়া ভোটার তালিকা|হালনাগাদ|ছবি ছাড়া|ছবিসহ|[০-৯0-9]{1,5}\s*[.।]\s*মাইগ্রে).*$/i;
  function tidy(r) {
    var ch = 0;
    ["n", "f", "m", "o", "a", "d"].forEach(function (k) { if (r[k]) { var v = known(lakshmi(String(r[k]).replace(FOOT, "").trim())); if (v !== r[k]) { r[k] = v; ch = 1; } } });
    if (r.d) { var dm = toBn(r.d).match(/[০-৯]{1,2}\s*[\/.-]\s*[০-৯]{1,2}\s*[\/.-]\s*[০-৯]{4}/); if (dm && dm[0].replace(/\s/g, "") !== r.d) { r.d = dm[0].replace(/\s/g, ""); ch = 1; } }
    return ch;
  }

  /* ---------- repair a list read before the visual-order fix ---------- */
  var LTXT = { n: "নাম", v: "ভোটার নং", f: "পিতা", m: "মাতা", o: "পেশা", d: "জন্ম তারিখ", a: "ঠিকানা" };
  function repair(rows) {
    var joined = rows.slice(0, 50).map(function (r) { return [r.n, r.f, r.m, r.a].join(" "); }).join(" ");
    if (!looksVisual(joined) && !rows.some(function (r) { return /ভোটার নং|পিতা\s*[:ঃ]|ঠিকানা\s*[:ঃ]/.test(r.n || ""); })) {
      var t = 0; rows.forEach(function (r) { t += tidy(r); }); return { rows: rows, changed: t };
    }
    // raw: vowel signs never moved (first version); otherwise "half": moved everywhere except before ড় ঢ় য়
    var raw = (joined.match(/(?:^|[\s:,.।()ঃ\u0985-\u0994\u09BE-\u09CC])[িেৈ]\s?(?![\u09DC\u09DD\u09DF]|[ডঢয]\u09BC)[\u0995-\u09B9]/g) || []).length >= 3;
    var mode = raw ? false : "half", changed = 0;
    var out = rows.map(function (r) {
      var chunk = clean(normText(["n", "v", "f", "m", "o", "d", "a"].filter(function (k) { return r[k]; }).map(function (k) { return LTXT[k] + ": " + r[k]; }).join(" "), mode));
      var x = { s: r.s };
      for (var k in LABELS) x[k] = field(chunk, LABELS[k]);
      if (!x.n || r.hid) return r;
      x.v = toBn(x.v.replace(/\s/g, "")); x.d = toBn(x.d);
      x.a = x.a.replace(/\s*(?:পৃষ্ঠা|পাতা|Page|মুদ্রণের তারিখ|প্রকাশের তারিখ|চূড়ান্ত ভোটার তালিকা|[০-৯0-9]{1,5}\s*[.।]\s*মাইগ্র).*$/i, "").trim();
      ["ar", "w", "g", "c"].forEach(function (k) { if (r[k]) x[k] = clean(fixVisual(r[k], mode)); });
      if (JSON.stringify(x) !== JSON.stringify(r)) changed++;
      return x;
    });
    out.forEach(function (r) { changed += tidy(r); });
    return { rows: out, changed: changed };
  }

  /* ---------- PDF pages: put the 3 columns back in reading order ---------- */
  // items: [{s, x, y}] with y growing downward
  function lines(items) {
    items = items.slice().sort(function (p, q) { return p.y - q.y || p.x - q.x; });
    var out = [], cur = null;
    items.forEach(function (it) {
      if (!cur || Math.abs(it.y - cur.y) > 3) { cur = { y: it.y, a: [] }; out.push(cur); }
      cur.a.push(it);
    });
    // pieces of one word sit right next to each other: join them without a space ("আব্দু"+"ল" = "আব্দুল")
    return out.map(function (l) {
      var a = l.a.sort(function (p, q) { return p.x - q.x; }), t = "";
      a.forEach(function (it, j) {
        if (!j) { t = it.s; return; }
        var pv = a[j - 1], gap = pv.w ? it.x - (pv.x + pv.w) : 99, h = it.h || pv.h || 10;
        t += (gap < h * 0.12 && !/\s$/.test(pv.s) && !/^\s/.test(it.s) ? "" : " ") + it.s;
      });
      return t;
    }).join("\n");
  }
  function pageText(items) {
    var anchors = items.filter(function (it) { return /(?:^|[\s.।)০-৯0-9])নাম\s*[:ঃ]?/.test(it.s) && !/এলাকার|পিতার|মাতার|স্বামীর|কেন্দ্রের/.test(it.s); });
    if (anchors.length < 2) return { head: "", body: lines(items) };
    var xs = anchors.map(function (a) { return a.x; }).sort(function (p, q) { return p - q; });
    var cols = [[xs[0]]];
    for (var i = 1; i < xs.length; i++) { if (xs[i] - cols[cols.length - 1][0] > 60) cols.push([xs[i]]); else cols[cols.length - 1].push(xs[i]); }
    var starts = cols.map(function (c) { return Math.min.apply(null, c); });
    var bounds = starts.map(function (s, j) { return j ? s - 0.12 * (s - starts[j - 1]) : -Infinity; });
    var ys = anchors.map(function (a) { return a.y; }).sort(function (p, q) { return p - q; });
    var top = ys[0] - 6, gaps = [];
    for (var g = 1; g < ys.length; g++) if (ys[g] - ys[g - 1] > 8) gaps.push(ys[g] - ys[g - 1]);
    gaps.sort(function (p, q) { return p - q; });
    var blockH = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 120, bottom = ys[ys.length - 1] + blockH * 1.02;
    var head = [], foot = [], parts = starts.map(function () { return []; });
    items.forEach(function (it) {
      if (it.y < top) return head.push(it);
      if (it.y > bottom || /^\s*(?:পৃষ্ঠা|পাতা|Page)\b/i.test(it.s)) return foot.push(it);
      var c = 0; for (var j = bounds.length - 1; j >= 0; j--) if (it.x >= bounds[j]) { c = j; break; }
      parts[c].push(it);
    });
    return { head: lines(head), body: parts.map(lines).join("\n") };
  }

  /* ---------- tables (Excel / CSV) ---------- */
  function splitLine(line, sep) {
    if (sep === "\t") return line.split("\t");
    var out = [], cur = "", q = false;
    for (var i = 0; i < line.length; i++) { var c = line[i];
      if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === sep) { out.push(cur); cur = ""; } else cur += c; }
    out.push(cur); return out;
  }
  function guessMap(head) {
    var map = {}, used = {};
    FIELDS.forEach(function (f) {
      var i = head.findIndex(function (h, j) { return !used[j] && GUESS[f[0]].test(String(h).trim()); });
      map[f[0]] = i; if (i >= 0) used[i] = 1;
    });
    if (map.n < 0 && head.length) map.n = Math.min(1, head.length - 1);
    return map;
  }
  function fromTable(head, body) {
    var map = guessMap(head);
    return { head: head, body: body, map: map };
  }
  function tableRows(tab) {
    return tab.body.filter(function (r) { return r.some(function (c) { return clean(c); }); }).map(function (r) {
      var o = {}; FIELDS.forEach(function (f) { var i = tab.map[f[0]]; o[f[0]] = i >= 0 ? clean(r[i]) : ""; });
      if (tab.src) o.src = tab.src;
      return o;
    }).filter(function (o) { return o.n; });
  }
  function readDelimited(text) {
    var ls = text.replace(/\r/g, "").split("\n").filter(function (l) { return l.trim(); });
    if (!ls.length) return null;
    var sep = ls[0].indexOf("\t") >= 0 ? "\t" : ls[0].indexOf(",") >= 0 ? "," : ls[0].indexOf(";") >= 0 ? ";" : null;
    if (!sep) return null;
    var all = ls.map(function (l) { return splitLine(l, sep); });
    var hasHead = all[0].some(function (c) { return FIELDS.some(function (f) { return GUESS[f[0]].test(String(c).trim()); }); });
    if (hasHead) return fromTable(all[0], all.slice(1));
    var tab = fromTable(all[0].map(function (_, i) { return "কলাম " + toBn(i + 1); }), all);
    tab.map = { s: 0, n: 1, f: 2, m: -1, v: -1, d: -1, o: -1, a: 3, ar: -1, w: -1, g: -1, c: -1 };
    return tab;
  }

  /* ---------- checks ---------- */
  function check(rows, migrated) {
    var groups = {}, dupV = {}, seenV = {}, badV = [], gaps = [], dups = [], migKey = {};
    (migrated || []).forEach(function (r) { migKey[(r.ar || "") + "|" + (r.g || "") + (r.g ? "" : "|" + (r.src || "")) + "|" + parseInt(toEn(r.s), 10)] = 1; });
    rows.forEach(function (r) {
      var key = (r.ar || "") + "|" + (r.g || "") + (r.g ? "" : "|" + (r.src || ""));
      (groups[key] = groups[key] || []).push(r);
      var v = toEn(r.v || "");
      if (v) { if (!/^\d{10,17}$/.test(v)) badV.push(r.s); if (seenV[v]) dupV[v] = 1; seenV[v] = 1; }
    });
    Object.keys(groups).forEach(function (k) {
      var nums = groups[k].map(function (r) { return parseInt(toEn(r.s), 10); }).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return a - b; });
      var seen = {};
      nums.forEach(function (n) { if (seen[n]) dups.push(toBn(n)); seen[n] = 1; });
      if (nums.length) for (var n = nums[0]; n <= nums[nums.length - 1] && gaps.length < 400; n++) if (!seen[n] && !migKey[k + "|" + n]) gaps.push({ area: k.split("|")[0], s: toBn(n) });
    });
    return { gaps: gaps, dups: dups, badV: badV, dupV: Object.keys(dupV).map(toBn), noFather: rows.filter(function (r) { return !r.f; }).length,
      odd: rows.filter(function (r) { return ODD.test([r.n, r.f, r.m].join(" ")); }),
      susp: rows.filter(function (r) { return !!why(r); }).map(function (r) { return { s: r.s, why: why(r) }; }) };
  }
  // a value that cannot be right on a slip
  function why(r) {
    var nm = [r.n, r.f, r.m].join(" ");
    if (/[0-9০-৯]/.test(nm)) return "নামে সংখ্যা";
    if (/[A-Za-z]/.test(nm) && /[\u0980-\u09FF]/.test(nm)) return "নামে ইংরেজি অক্ষর";
    if (/(?:^|\s)(?:নাম|পিতা|মাতা|স্বামী|ভোটার|পেশা|ঠিকানা|তারিখ)\s*[:ঃ]/.test(nm)) return "নামের সাথে অন্য ঘরের লেখা";
    if (r.d) { var m = toEn(r.d).match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/), y = new Date().getFullYear();
      if (!m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12 || +m[3] < 1900 || +m[3] > y - 17) return "জন্ম তারিখ ঠিক নয়"; }
    if (r.n && r.n.length < 2) return "নাম খুব ছোট";
  }

  /* ---------- files ---------- */
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; if (/tesseract/.test(src)) { s.crossOrigin = "anonymous"; s.integrity = "sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F"; } s.onload = ok; s.onerror = no; document.head.append(s); }); }
  var ocrW = null;
  function prep(src) {
    return new Promise(function (res) {
      var done = function (im) { var W = Math.min(2400, Math.max(1600, im.width)), s = W / im.width, c = document.createElement("canvas");
        c.width = W; c.height = Math.round(im.height * s); var x = c.getContext("2d");
        x.filter = "grayscale(1) contrast(1.35) brightness(1.05)"; x.drawImage(im, 0, 0, c.width, c.height); res(c); };
      if (src instanceof HTMLCanvasElement) return done(src);
      var im = new Image(); im.onload = function () { done(im); }; im.onerror = function () { res(null); }; im.src = URL.createObjectURL(src);
    });
  }
  async function ocr(list, say) {
    say("ছবি থেকে লেখা পড়ার ব্যবস্থা লোড হচ্ছে… (প্রথমবার কিছুটা সময় লাগে)");
    if (!window.Tesseract) await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js?i=1");
    var cur = 0;
    if (!ocrW) ocrW = await Tesseract.createWorker("ben+eng", 1, { logger: function (m) { if (m.status === "recognizing text") say("ছবি পড়া হচ্ছে… " + toBn(Math.round(m.progress * 100)) + "%" + (list.length > 1 ? " (পাতা " + toBn(cur + 1) + "/" + toBn(list.length) + ")" : "")); } });
    var rows = [], text = "";
    for (cur = 0; cur < list.length; cur++) {
      var c = await prep(list[cur]); if (!c) continue;
      var r = await ocrW.recognize(c), t = r.data.text;
      text += "\n" + t;
      rows = rows.concat(parseText(t));
    }
    return { rows: rows.filter(function (r) { return !r.mig; }), text: text.replace(/[ \t]+/g, " ").trim(), ocr: true };
  }
  // the PDF reader is about 1.4 MB: warm() fetches it while the person is still choosing the file
  var libP = null;
  function pdfLib() {
    if (window.pdfjsLib) return Promise.resolve();
    return libP = libP || loadScript("assets/lib/pdf.min.js").then(function () {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/lib/pdf.worker.min.js";
    }).catch(function (e) { libP = null; throw e; });
  }
  function warm() { pdfLib().then(function () { fetch(pdfjsLib.GlobalWorkerOptions.workerSrc).catch(function () {}); }).catch(function () {}); }
  async function readPdf(file, say) {
    await pdfLib();
    var pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    var rows = [], all = "", bij = null, meta = {};
    // a few pages are asked for ahead of time, so the reader never waits; used pages are dropped from the phone's memory
    var ahead = [], AHEAD = 4, said = 0;
    var ask = function (n) { var j = pdf.getPage(n).then(function (g) { return g.getTextContent().then(function (c) { try { g.cleanup(); } catch (e) {} return c; }); }); j.catch(function () {}); return j; };
    for (var p = 1; p <= pdf.numPages; p++) {
      if (p === 1 || p === pdf.numPages || Date.now() - said > 250) { said = Date.now(); say("PDF পড়া হচ্ছে… পাতা " + toBn(p) + "/" + toBn(pdf.numPages)); }
      for (var w = p; w < p + AHEAD && w <= pdf.numPages; w++) if (!ahead[w]) ahead[w] = ask(w);
      var c = await ahead[p]; ahead[p] = 1;
      var items = c.items.filter(function (i) { return i.str && i.str.trim(); }).map(function (i) { return { s: i.str, x: i.transform[4], y: -i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || i.height }; });
      if (bij === null) bij = looksBijoy(items.map(function (i) { return i.s; }).join(" "));
      if (bij) items.forEach(function (i) { i.s = bijoy(i.s); });
      var pt = pageText(items), h = headerInfo(pt.head);
      for (var k in h) meta[k] = h[k];               // a page without a header keeps the last page's area
      rows = rows.concat(parseText(pt.head + "\n" + pt.body, meta));
      all += "\n" + pt.head + "\n" + pt.body;
    }
    if (rows.length) { try { pdf.destroy(); } catch (e) {} return { rows: rows, text: all, bijoy: bij }; }   // gives the memory back before the next file
    // scanned PDF: read the pages as pictures
    var cans = [];
    for (var q = 1; q <= Math.min(pdf.numPages, 30); q++) {
      var pg = await pdf.getPage(q), vp = pg.getViewport({ scale: 2.2 }), cv = document.createElement("canvas");
      cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise; cans.push(cv);
    }
    return ocr(cans, say);
  }
  async function readFiles(files, say) {
    say = say || function () {};
    files = Array.prototype.slice.call(files);
    var imgs = files.filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name); });
    if (imgs.length) { var oc = await ocr(imgs, say), nm = imgs.length > 1 ? "ছবি: " + imgs[0].name + " +" + toBn(imgs.length - 1) : imgs[0].name;
      oc.rows.forEach(function (r) { r.src = nm; }); return oc; }
    var rows = [], tab = null, out = {};
    for (var i = 0; i < files.length; i++) {
      var file = files[i], ext = (file.name.split(".").pop() || "").toLowerCase();
      say("ফাইল পড়া হচ্ছে… " + (files.length > 1 ? toBn(i + 1) + "/" + toBn(files.length) : ""));
      if (ext === "xlsx" || ext === "xls") {
        if (!window.XLSX) await loadScript("assets/lib/xlsx.full.min.js");
        var wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
        var a = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" });
        var hi = Math.max(0, a.findIndex(function (r) { return r.some(function (c) { return FIELDS.some(function (f) { return GUESS[f[0]].test(String(c).trim()); }); }); }));
        tab = fromTable(a[hi] || [], a.slice(hi + 1)); tab.src = file.name;
      } else if (ext === "pdf") {
        var r = await readPdf(file, say); r.rows.forEach(function (x) { x.src = file.name; }); rows = rows.concat(r.rows); out.bijoy = out.bijoy || r.bijoy; out.ocr = out.ocr || r.ocr; out.text = (out.text || "") + r.text;
      } else {
        var text = await file.text();
        var pr = parseText(text);
        pr.forEach(function (x) { x.src = file.name; });
        if (pr.length) rows = rows.concat(pr); else { tab = readDelimited(text); if (tab) tab.src = file.name; }
      }
    }
    out.migrated = rows.filter(function (r) { return r.mig; });
    rows = rows.filter(function (r) { return !r.mig; });
    if (tab) { out.table = tab; out.rows = rows.concat(tableRows(tab)); } else out.rows = rows;
    return out;
  }
  function readText(text) {
    var r = parseText(text).filter(function (x) { return !x.mig; }); if (r.length) return { rows: r };
    var tab = readDelimited(text); return tab ? { table: tab, rows: tableRows(tab) } : { rows: [] };
  }

  /* ---------- on-device storage (IndexedDB) so the list moves between pages ---------- */
  var dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (ok, no) {
      var r = indexedDB.open("voteprochar", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("kv"); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
    return dbp;
  }
  var store = {
    get: function (k) { return db().then(function (d) { return new Promise(function (ok) { var q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(undefined); }; }); }).catch(function () { return undefined; }); },
    set: function (k, v) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = function () { no(t.error); }; }); }); },
    // several things in one go: all of them are saved, or none
    sets: function (o) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("kv", "readwrite"), s = t.objectStore("kv"), k; for (k in o) s.put(o[k], k); t.oncomplete = ok; t.onerror = t.onabort = function () { no(t.error); }; }); }); },
    del: function (k) { return db().then(function (d) { return new Promise(function (ok) { var t = d.transaction("kv", "readwrite"); t.objectStore("kv").delete(k); t.oncomplete = ok; t.onerror = ok; }); }); }
  };
  // a stable key for a voter across devices: voter number, else area + gender + serial
  /* ---------- several files ---------- */
  // Join newly read rows to the list already loaded. A file loaded again (same name) replaces its old rows;
  // a voter already in the list (same voter number) is not added twice.
  function merge(old, add) {
    var names = {}; add.forEach(function (r) { if (r.src) names[r.src] = 1; });
    var keep = (old || []).filter(function (r) { return !(r.src && names[r.src]); }), replaced = (old || []).length - keep.length;
    var seen = {}; keep.forEach(function (r) { var v = toEn(r.v || ""); if (v) seen[v] = 1; });
    var dup = 0, out = keep.slice();
    add.forEach(function (r) { var v = toEn(r.v || ""); if (v && seen[v]) { dup++; return; } if (v) seen[v] = 1; out.push(r); });
    return { rows: out, added: out.length - keep.length, dup: dup, replaced: replaced };
  }
  function files(rows) {
    var m = {}, order = [];
    rows.forEach(function (r) { var k = r.src || ""; if (!m[k]) { m[k] = { src: k, n: 0, g: {}, ar: {} }; order.push(k); } var f = m[k]; f.n++; if (r.g) f.g[r.g] = (f.g[r.g] || 0) + 1; if (r.ar) f.ar[r.ar] = 1; });
    return order.map(function (k) { var f = m[k]; f.ar = Object.keys(f.ar); return f; });
  }
  // The list of loaded files, each with a remove button. onRemove(src) is called with the file's name.
  function fileBox(el, rows, onRemove, onClear) {
    var fs = files(rows);
    if (!fs.length || (fs.length === 1 && !fs[0].src)) { el.hidden = !fs.length; el.innerHTML = fs.length ? '<div class="vf-h">লোড করা তালিকা: <b>' + toBn(rows.length) + ' জন ভোটার</b> <button type="button" class="vf-clear">সব মুছুন</button></div>' : ""; }
    else {
      el.hidden = false;
      el.innerHTML = '<div class="vf-h">লোড করা ফাইল: <b>' + toBn(fs.length) + 'টি</b> · মোট <b>' + toBn(rows.length) + ' জন ভোটার</b> <button type="button" class="vf-clear">সব মুছুন</button></div>' +
        fs.map(function (f, i) {
          var g = Object.keys(f.g).map(function (k) { return k + " " + toBn(f.g[k]); }).join(" · ");
          return '<div class="vf"><span class="vf-n">' + toBn(i + 1) + '</span><span class="vf-t"><b></b><small>' + toBn(f.n) + ' জন' + (g ? ' · ' + g : '') + (f.ar.length ? ' · ' : '') + '<i></i></small></span><button type="button" class="vf-x" data-i="' + i + '" title="এই ফাইল বাদ দিন" aria-label="এই ফাইল বাদ দিন">✕</button></div>';
        }).join("") + '<p class="vf-tip">আরও ফাইল (যেমন পুরুষ / মহিলা, অন্য এলাকা) যোগ করতে ওপরের বাক্সে আবার চাপ দিন — আগেরগুলো থেকে যাবে।</p>';
      var items = el.querySelectorAll(".vf");
      fs.forEach(function (f, i) { items[i].querySelector("b").textContent = f.src || "হাতে লেখা / পেস্ট করা"; items[i].querySelector("i").textContent = f.ar.slice(0, 2).join(", ") + (f.ar.length > 2 ? " …" : ""); });
      el.querySelectorAll(".vf-x").forEach(function (b) { b.onclick = function () { var f = fs[+b.dataset.i]; if (confirm("“" + (f.src || "হাতে লেখা") + "” ফাইলের " + toBn(f.n) + " জন ভোটার তালিকা থেকে বাদ দেবেন?")) onRemove(f.src); }; });
    }
    var c = el.querySelector(".vf-clear"); if (c) c.onclick = function () { if (confirm("পুরো তালিকা মুছে নতুন করে শুরু করবেন?")) onClear(); };
  }
  if (!document.getElementById("vf-css")) { var st = document.createElement("style"); st.id = "vf-css";
    st.textContent = ".vfiles{margin:12px 0 4px;border:1px solid #e3e6ea;border-radius:12px;padding:10px 12px;background:#fafbfc}.vf-h{font-size:14px;margin-bottom:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.vf-clear{margin-left:auto;border:1px solid #d9534f;color:#c0392b;background:#fff;border-radius:8px;padding:3px 10px;cursor:pointer;font:inherit;font-size:13px}.vf{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px dashed #e3e6ea}.vf-n{width:24px;height:24px;border-radius:50%;background:#0a7a3d;color:#fff;font-size:13px;display:grid;place-items:center;flex:none}.vf-t{flex:1;min-width:0;display:flex;flex-direction:column}.vf-t b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vf-t small{color:#5b6570;font-size:12.5px}.vf-t small i{font-style:normal}.vf-x{border:0;background:#fdecea;color:#c0392b;width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:15px;flex:none}.vf-tip{font-size:12.5px;color:#5b6570;margin:6px 0 0}";
    document.head.append(st); }

  function key(r) { if (r.hid) return "h" + r.hid; var v = toEn(r.v || ""); return v ? "v" + v : "s" + (r.ar || "") + "|" + (r.g || "") + "|" + toEn(r.s || ""); }

  window.VL = { repair: repair, heal: healRows, swap: swap, isOdd: function (t) { return INW.test(String(t || "")); }, lakshmi: lakshmi, fixVisual: fixVisual, looksVisual: looksVisual, normText: normText, store: store, key: key, FIELDS: FIELDS, GUESS: GUESS, bijoy: bijoy, looksBijoy: looksBijoy, parseText: parseText, pageText: pageText,
    headerInfo: headerInfo, readFiles: readFiles, warm: warm, merge: merge, files: files, fileBox: fileBox, readText: readText, tableRows: tableRows, check: check, tidy: tidy, toBn: toBn, toEn: toEn };
})();
