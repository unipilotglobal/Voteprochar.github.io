/* ভোটার হিসাব — builds houses and families for a long list beside the page, so the phone does not freeze (assets/voterrel.js does the work). */
self.window = self;
importScripts("voterrel.js" + self.location.search);
onmessage = function (e) {
  var d = e.data, i = 0, A = d.ages;
  try { postMessage({ id: d.id, g: VR.build(d.rows, function () { return A[i++]; }, null, d.hx) }); } catch (x) { postMessage({ id: d.id, err: String(x) }); }
};
