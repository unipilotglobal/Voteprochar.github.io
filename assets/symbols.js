/* Vote Prochar — ink-style pictures of the 42 UP election symbols (assets/marka/01.webp … 42.webp, 512 x 512, clear background).
   01-20 chairman, 21-30 reserved women's seats, 31-42 general member; names as in the gazette (SRO 343, 17 Sep 2026).
   Horse, deer, duck, prawn, table, jug and sunflower: Pearson Scott Foresman line art on Wikimedia Commons, public domain.
   31-42 were made for us with Canva. The others are our own drawings.
   They are pictures for campaign use; the returning officer's allotment letter is the official reference. */
(function () {
  var VER = 1, S = {}, cache = {};
  ["কম্পিউটার", "কলার ছড়ি", "ঘণ্টা", "ঘোড়া", "চিংড়ি", "জগ", "টেবিল", "টেবিল ঘড়ি", "টেলিফোন", "দালান", "দোতলা বাস", "পাগড়ি", "বেবী টেক্সি", "ময়ূর", "মোবাইল ফোন", "মোটর সাইকেল", "মোড়া", "রেল ইঞ্জিন", "সোফা", "হাঁস", "আলমিরা", "কলস", "ড্রেসিং টেবিল", "পালকি", "ফলের ঝুড়ি", "মাইক", "সেলাই মেশিন", "সূর্যমুখী ফুল", "হরিণ", "হেলিকপ্টার", "উট", "কাপ-পিরিচ", "ঘুড়ি", "জাহাজ", "টর্চ লাইট", "টিউবওয়েল", "ট্রাক্টর", "তালা", "ফুটবল", "বৈদ্যুতিক পাখা", "বৈদ্যুতিক বাল্ব", "মোরগ"].forEach(function (n, i) { S[n] = "assets/marka/" + (i < 9 ? "0" : "") + (i + 1) + ".webp?v=" + VER; });
  function url(name) { return S[name] || null; }
  function img(name) { // Promise<Image> for canvas use; the poster maker colours it itself
    if (cache[name]) return cache[name];
    var u = url(name); if (!u) return Promise.resolve(null);
    return (cache[name] = new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { delete cache[name]; res(null); }; i.src = u; }));
  }
  window.VPSYM = { list: S, url: url, img: img, has: function (n) { return !!S[n]; } };
})();
