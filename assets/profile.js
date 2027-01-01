/* ভোট প্রচার — candidate profiles, kept only on this phone or computer.
   The profile in use lives in the same places every page already reads (VP.cand, vp-photo, vp-sym …); the others wait in the browser's database.
   So "use this one" changes the name, photo and symbol on every page at once. Voter lists are not part of a profile. */
(function () {
  "use strict";
  var KEYS = ["vp-photo", "vp-photo-cut", "vp-ava", "vp-sym", "vp-symimg", "vp-commit-link", "vp-poster", "vp-tops"], ALL = ["n", "p", "s", "u", "w", "z", "j", "d", "h", "l", "k"];
  var G = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, P = function (k, v) { try { v == null || v === "" ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var dbp = null;
  function db() { return dbp = dbp || new Promise(function (ok, no) { var r = indexedDB.open("voteprochar", 1); r.onupgradeneeded = function () { r.result.createObjectStore("kv"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); }
  function kv(mode, f) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction("kv", mode), q = f(t.objectStore("kv")); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = no; }); }); }
  var list = function () { return kv("readonly", function (s) { return s.get("prof-list"); }).then(function (l) { return Array.isArray(l) ? l : []; }); };
  var keep = function (l) { return kv("readwrite", function (s) { return s.put(l, "prof-list"); }); };
  function id() { var c = VP.cand.get(); if (!c.id) { c = Object.assign({}, c, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }); P("vp-cand", JSON.stringify(c)); } return c.id; }
  // a photo given on the slip page before profiles existed was kept only there
  function lift() { var p = G("vp-slip-photo"); if (!G("vp-photo") && p && p !== "none") { P("vp-photo", p); P("vp-photo-cut", "0"); } }
  function full() { var c = VP.cand.get(); return !!(c.n || c.s || G("vp-photo")); }
  // the profile in use goes into the list
  function park() {
    lift(); if (!full()) return list(); var me = { id: id(), t: Date.now(), c: VP.cand.get(), k: {} }; KEYS.forEach(function (k) { var v = G(k); if (v != null) me.k[k] = v; });
    return list().then(function (l) { l = [me].concat(l.filter(function (x) { return x.id !== me.id; })).slice(0, 300); return keep(l).then(function () { return l; }); });
  }
  function empty(c) {
    KEYS.concat(["vp-slip-photo", "vp-slip-photo-t", "vp-slip-cut"]).forEach(function (k) { P(k, null); });
    var o = { id: c && c.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now() }; ALL.forEach(function (k) { o[k] = c && c[k] || ""; }); P("vp-cand", JSON.stringify(o));
    return kv("readwrite", function (s) { s.delete("slip-ph"); return s.delete("slip-sym"); }).catch(function () {});
  }
  function use(i) { return park().then(function (l) { var x = l.filter(function (y) { return y.id === i; })[0]; if (!x) return false; return empty(Object.assign({}, x.c, { id: x.id })).then(function () { Object.keys(x.k).forEach(function (k) { if (KEYS.indexOf(k) >= 0) P(k, x.k[k]); }); return true; }); }); }
  window.VPROF = {
    ALL: ALL, list: list, park: park, use: use, id: id, lift: lift, full: full,
    fresh: function () { return park().then(function () { return empty(); }); },
    drop: function (i) { return list().then(function (l) { return keep(l.filter(function (x) { return x.id !== i; })); }); },
    wipe: function () { return empty().then(function () { P("vp-cand", null); }); },
    photo: function (url, cut) { var ok = P("vp-photo", url || null); P("vp-photo-cut", url ? (cut ? "1" : "0") : null); return VP.ava(url || "").then(function () { return ok; }); }
  };
})();
