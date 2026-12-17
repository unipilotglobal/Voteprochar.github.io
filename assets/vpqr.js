/* ভোট প্রচার — QR codes and shareable commitment links. Everything runs in the browser; nothing is sent to a server. */
(function () {
  if (window.qrcode) qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];

  // Build a QR for text. Returns {n: modules per side, svg: string, canvas(px)}.
  function make(text, ecc) {
    var q = qrcode(0, ecc || "L");
    q.addData(text, "Byte");
    q.make();
    var n = q.getModuleCount();
    var path = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) path += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 4) + " " + (n + 4) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + path + '" fill="#000"/></svg>';
    return {
      n: n,
      svg: svg,
      url: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
      canvas: function (px) {
        var s = Math.max(2, Math.floor(px / (n + 4))), cv = document.createElement("canvas");
        cv.width = cv.height = s * (n + 4);
        var x = cv.getContext("2d");
        x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = "#000";
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + 2) * s, (r + 2) * s, s, s);
        return cv;
      }
    };
  }
  function download(text, name) {
    var a = document.createElement("a");
    a.href = make(text).canvas(1000).toDataURL("image/png");
    a.download = name || "qr-code.png";
    a.click();
  }
  // How easy the QR is to scan when printed this small
  function density(n, inches) {
    var mm = inches * 25.4 / (n + 4);
    return mm >= 0.4 ? "ok" : mm >= 0.3 ? "warn" : "bad";
  }

  // ---- compact data in a link (#z=deflated or #p=plain), base64url ----
  function b64u(bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  async function pipe(bytes, Stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream("deflate-raw"))).arrayBuffer()); }
  // Pack text: ASCII stays 1 byte, Bangla (U+0980–U+09FF) becomes 1 byte, anything else is escaped — about a third of UTF-8 size.
  function pack(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80 && c !== 0x1b) out.push(c);
      else if (c >= 0x0980 && c <= 0x09ff) out.push(0x80 + c - 0x0980);
      else out.push(0x1b, c >> 8, c & 255);
    }
    return new Uint8Array(out);
  }
  function unpack(b) {
    var s = "";
    for (var i = 0; i < b.length; i++) {
      var c = b[i];
      if (c === 0x1b) { s += String.fromCharCode((b[i + 1] << 8) | b[i + 2]); i += 2; }
      else if (c >= 0x80) s += String.fromCharCode(0x0980 + c - 0x80);
      else s += String.fromCharCode(c);
    }
    return s;
  }
  // Commitment fields in a fixed order, joined by \u001f; commitments joined by \u001e
  var KEYS = ["n", "p", "u", "s", "c", "sl", "f", "m"];
  function flat(o) { return KEYS.map(function (k) { return k === "c" ? (o.c || []).join("\u001e") : (o[k] || ""); }).join("\u001f").replace(/\u001f+$/, ""); }
  function unflat(t) { var a = t.split("\u001f"), o = {}; KEYS.forEach(function (k, i) { if (a[i]) o[k] = k === "c" ? a[i].split("\u001e") : a[i]; }); return o; }
  async function encode(obj) {
    var raw = pack(flat(obj)), best = "k=" + b64u(raw);
    if (window.CompressionStream) { try { var z = await pipe(raw, CompressionStream); var t = "y=" + b64u(z); if (t.length < best.length) best = t; } catch (e) {} }
    return best;
  }
  async function decode(hash) {
    var m = String(hash || "").replace(/^#/, "").match(/^([zpky])=(.+)$/);
    if (!m) return null;
    var b = unb64u(m[2]);
    if (m[1] === "z" || m[1] === "y") { if (!window.DecompressionStream) throw new Error("old-browser"); b = await pipe(b, DecompressionStream); }
    if (m[1] === "k" || m[1] === "y") return unflat(unpack(b));
    return JSON.parse(new TextDecoder().decode(b));
  }
  window.VPQR = { make: make, download: download, density: density, encode: encode, decode: decode };
})();
