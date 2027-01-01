/* ভোট প্রচার — one voter hisab shared by a candidate and the workers.
   Every change is kept on the phone first, then sent when there is internet. What is sent is locked (AES-GCM) on the phone;
   the key is only in the invite link after "#", so the server keeps text it cannot read (functions/api/team.js).
   Merging: each small piece (colour, phone, note ... of one voter) carries its own time; the newest piece wins, so two
   workers who write different things about one voter both keep their work. S = { key: { field: [time, device, value] } }. */
(function () {
  var API = "/api/team", HX = ["merge", "apart", "clanJoin", "clanApart"], te = new TextEncoder(), td = new TextDecoder();
  var b64 = function (u) { var s = "", i; for (i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  var ub64 = function (s) { s = atob(s.replace(/-/g, "+").replace(/_/g, "/")); var u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  var rnd = function (n) { return b64(crypto.getRandomValues(new Uint8Array(n))); };
  function keyOf(k) { return crypto.subtle.importKey("raw", ub64(k), "AES-GCM", false, ["encrypt", "decrypt"]); }
  async function lock(key, id, o) { var iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: te.encode(id) }, key, fflate.deflateSync(te.encode(JSON.stringify(o))))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return b64(u); }
  async function open(key, id, d) { var u = ub64(d); return JSON.parse(td.decode(fflate.inflateSync(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12), additionalData: te.encode(id) }, key, u.subarray(12)))))); }
  async function call(q, alive) {
    var c = window.AbortController && new AbortController(), t = c && setTimeout(function () { c.abort(); }, 40000), r, j;
    try { r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q), keepalive: !!alive, signal: c ? c.signal : undefined }); j = await r.json(); }
    catch (e) { throw { net: 1 }; } finally { clearTimeout(t); }
    if (j && j.ok) return j; if (!j || !j.e || r.status >= 500) throw { net: 1 }; throw { code: j.e };
  }
  // one mark as a flat set of small pieces; the joined-houses record becomes one piece per pair
  function flat(k, m) {
    var o = {}, f; if (k === "hx") { HX.forEach(function (l) { (m[l] || []).forEach(function (p) { o[l + "|" + JSON.stringify(p)] = 1; }); }); return o; }
    for (f in m) if (f !== "t" && m[f] != null && m[f] !== "" && m[f] !== 0 && !(Array.isArray(m[f]) && !m[f].length)) o[f] = m[f]; return o;
  }

  window.VPTeam = function (h) {   // h: marks(), rows(), setRows(rows), key(r), cand(), setCand(c), clean(r), save(), saveList(), changed(keys, rowsChanged), state(), gone(why)
    var T = null, S = {}, Q = [], key = null, timer = 0, busy = null, again = false, idle = 0, last = 0, err = "", saveT = 0, areas = [], self = {}, held = false, wired = false;
    var now = function () { return Date.now() + (T.off || 0); };
    var areaNo = function (ar) { var i = areas.indexOf(ar || ""); return i < 0 ? 0 : i + 1; };
    var arOf = null, areaOf = function (k) { if (!arOf) { arOf = {}; h.rows().forEach(function (r) { arOf[h.key(r)] = areaNo(r.ar); }); } return arOf[k] || 0; };
    var who = function () { return T.role === "boss" ? { id: T.id, adm: T.adm, dev: T.dev } : { id: T.id, mid: T.mid, tok: T.tok, dev: T.dev }; };
    var ask = function (o, alive) { return call(Object.assign(who(), o), alive); };
    function take(r) { if (r.max) { if (T.until !== r.until || T.max !== r.max) keepSoon(); T.max = r.max; T.until = r.until; T.paid = r.paid || 0; } }   // how many workers, until when
    async function keep() { clearTimeout(saveT); saveT = 0; if (!T) return; await h.store.sets({ marks: h.marks(), team: { T: T, S: S, Q: Q, areas: areas } }); }   // marks and what is known to be sent, always together: a page closed in between must not leave them different
    function keepSoon() { if (!saveT) saveT = setTimeout(function () { keep().catch(h.nospace || function () {}); }, 400); }
    function put(k, f, ts, v) { var o = [k, f, ts, v === undefined ? null : v]; (S[k] = S[k] || {})[f] = [ts, T.dev, o[3]]; Q.push(o); }

    // ---- what changed on this phone since last time ----
    function collect() {
      var M = h.marks(), n = Q.length, k;
      for (k in M) {
        var m = M[k], s = S[k] || {}, o, f, ch = [], base; if (!m || typeof m !== "object") continue;
        if (s._t === m.t && k !== "hx") continue;
        o = flat(k, m);
        for (f in o) if (!s[f] || JSON.stringify(s[f][2]) !== JSON.stringify(o[f])) ch.push(f);
        for (f in s) if (f !== "_t" && s[f][2] !== null && !(f in o)) ch.push(f);
        if (ch.length) {
          base = Math.min(now(), (m.t || Date.now()) + (T.off || 0));
          if (T.name && k !== "hx" && k.slice(0, 2) !== "h|" && ch.some(function (x) { return x === "c" || x === "st" || x === "vt" || x === "seen"; }) && m.by !== T.name) { m.by = T.name; o.by = T.name; if (ch.indexOf("by") < 0) ch.push("by"); }
          ch.forEach(function (x) { var c = s[x]; put(k, x, c && c[0] >= base ? c[0] + 1 : base, o[x]); });
        }
        if (S[k]) S[k]._t = m.t;
      }
      var R = h.rows(), have = {}; if (R.length) {   // voters written by hand travel as pieces too
        R.forEach(function (r) { if (!r.hid) return; var rk = "R|" + r.hid, v = h.clean(r); have[rk] = 1; if (!S[rk] || JSON.stringify(S[rk].row[2]) !== JSON.stringify(v)) put(rk, "row", now(), v); });
        for (k in S) if (k.slice(0, 2) === "R|" && !have[k] && S[k].row[2]) put(k, "row", now(), null);
      }
      if (Q.length !== n) { keepSoon(); idle = 0; }
      return Q.length - n;
    }
    // ---- what came from the others ----
    function apply(list, dev, into) {
      list.forEach(function (o) {
        var k = o[0], f = o[1], ts = o[2], d = o[4] || dev, s = S[k] = S[k] || {}, c = s[f], M, m; if (c && (c[0] > ts || (c[0] === ts && c[1] >= d))) return;
        var same = c && JSON.stringify(c[2]) === JSON.stringify(o[3]); s[f] = [ts, d, o[3]]; if (same) return;
        into.k[k] = 1;
        if (k.slice(0, 2) === "R|") { into.r = 1; return; }
        M = h.marks();
        if (k === "hx") { m = M.hx = M.hx || {}; HX.forEach(function (l) { m[l] = []; }); for (var x in s) if (x !== "_t" && s[x][2]) { var i = x.indexOf("|"); m[x.slice(0, i)].push(JSON.parse(x.slice(i + 1))); } m.t = Math.max(m.t || 0, ts - (T.off || 0)); into.hx = 1; return; }
        m = M[k] = Object.assign({}, M[k]); if (o[3] === null) delete m[f]; else m[f] = o[3];
        m.t = Math.max(m.t || 0, ts - (T.off || 0)); s._t = m.t;
      });
    }
    function handRows() { var R = h.rows().filter(function (r) { return !r.hid; }); for (var k in S) if (k.slice(0, 2) === "R|" && S[k].row[2]) R.push(Object.assign({}, S[k].row[2])); arOf = null; h.setRows(R); }

    // ---- the list and the packed copy, in parts per area ----
    async function parts(kind, by) { var v = Date.now(), n = 0, a, i; for (a in by) { var d = await lock(key, T.id, by[a]); for (i = 0; i * 8e5 < d.length; i++) { await ask({ op: "put", kind: kind, ver: v, a: +a, i: i, d: d.slice(i * 8e5, (i + 1) * 8e5) }); n++; } } return { ver: v, n: n }; }
    async function fetchParts(kind) { var x = await ask({ op: "idx", kind: kind }), by = {}, i; for (i = 0; i < x.c.length; i++) { var c = x.c[i], g = await ask({ op: "get", kind: kind, ver: x.ver, a: c.a, i: c.i }); by[c.a] = (by[c.a] || "") + g.d; if (h.progress) h.progress(Math.round((i + 1) * 100 / x.c.length)); } var out = []; for (i in by) out.push(await open(key, T.id, by[i])); return { ver: x.ver, base: x.base, p: out }; }
    var sig = function () { var x = 0, n = 0; h.rows().forEach(function (r) { if (r.hid) return; n++; var s = h.key(r) + "|" + r.n + "|" + (r.a || "") + "|" + (r.ar || ""); for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; }); return n + ":" + x; };
    async function sendList() {
      var by = {}, g = sig(); h.rows().forEach(function (r) { if (r.ar && areas.indexOf(r.ar) < 0) areas.push(r.ar); }); arOf = null;
      by[0] = { cand: h.cand(), areas: areas, rows: [], x: h.extra() };
      h.rows().forEach(function (r) { if (r.hid) return; var a = areaNo(r.ar); (by[a] = by[a] || { rows: [] }).rows.push(h.clean(r)); });
      var p = await parts("list", by); await ask({ op: "commit", kind: "list", ver: p.ver, n: p.n }); T.lv = p.ver; T.sig = g; await keep();
    }
    async function sendSnap(upto) {
      var by = { 0: [] }, k, f; for (k in S) for (f in S[k]) if (f !== "_t") { var c = S[k][f], a = k.slice(0, 2) === "R|" ? areaNo(c[2] && c[2].ar) : areaOf(k); (by[a] = by[a] || []).push([k, f, c[0], c[2], c[1]]); }
      var p = await parts("snap", by); await ask({ op: "commit", kind: "snap", ver: p.ver, n: p.n, upto: upto });
    }
    async function getList(into) {
      var x = await fetchParts("list"), rows = []; x.p.forEach(function (b) { if (b.areas) { areas = b.areas; h.setCand(b.cand || {}, b.x || {}); } rows = rows.concat(b.rows || []); });
      if (!x.p.length) return false; h.setRows(rows); handRows(); T.lv = x.ver; T.sig = sig(); into.r = 1; return true;   // rows can be empty here: a list written only by hand comes with the marks
    }

    // ---- one round: send what waits, take what is new ----
    async function round(alive) {
      collect();
      var into = { k: {}, r: 0 }, send = [], by = {}, na = 0, ops = [], a, r;
      for (var qi = 0; qi < Q.length && qi < 1500; qi++) { var o = Q[qi], x = o[0].slice(0, 2) === "R|" ? areaNo(o[3] && o[3].ar) : areaOf(o[0]); if (!by[x]) { if (na === 20) break; na++; by[x] = []; } by[x].push(o); send.push(o); }   // the rest goes in the next round
      for (a in by) ops.push({ a: +a, d: await lock(key, T.id, { v: T.dev, o: by[a] }) });
      var t0 = Date.now(); r = await ask({ op: "sync", cur: T.cur || 0, ops: ops, own: T.own }, alive);
      take(r); T.off = Math.abs(r.now - (t0 + Date.now()) / 2) > 5000 ? Math.round(r.now - (t0 + Date.now()) / 2) : 0;
      Q.splice(0, send.length); collect();
      if (r.snap) { var sn = await fetchParts("snap"); collect(); sn.p.forEach(function (l) { apply(l, "", into); }); T.cur = sn.base; again = true; }
      else { var got = []; for (var i = 0; i < (r.r || []).length; i++) { try { got.push(await open(key, T.id, r.r[i])); } catch (e) {} } collect(); got.forEach(function (b) { apply(b.o, b.v, into); }); T.cur = r.cur; if (!r.more) delete T.own; if (r.more || Q.length) again = true; T.cnt = (T.cnt || 0) + (r.r || []).length + ops.length; }
      if (T.role !== "boss" && (r.lv !== T.lv || T.sig !== sig())) await getList(into);
      // the candidate on a second device: a file added on the other one comes here too; files added on both are put together
      else if (T.role === "boss" && r.lv && r.lv !== T.lv) { var mine = T.sig !== sig() ? h.rows().filter(function (x) { return !x.hid; }) : null; if (await getList(into) && mine) { var there = {}; h.rows().forEach(function (x) { there[h.key(x)] = 1; }); mine = mine.filter(function (x) { return !there[h.key(x)]; }); if (mine.length) h.setRows(h.rows().concat(mine)); } }
      if (into.r) handRows();
      last = Date.now(); err = "";
      if (send.length || Object.keys(into.k).length || into.r || r.snap) { if (into.r) await h.saveList(); await keep(); idle = 0; h.changed(into.k, !!into.r, !!into.hx); } else { idle++; if (T.cur !== T.kc) { T.kc = T.cur; keepSoon(); } }
      if (T.role === "boss" && !again && !Q.length) { if (T.sig !== sig()) await sendList(); else if (T.cnt > 600) { await sendSnap(T.cur); T.cnt = 0; await keep(); } }
    }
    function sync(alive) {
      if (!T || !key) return Promise.resolve(); if (busy) { again = true; return busy; }
      clearTimeout(timer); again = false; h.state();
      busy = round(alive).catch(function (e) {
        if (e && e.net) err = "net"; else if (e && (e.code === "off" || e.code === "gone" || e.code === "dev" || e.code === "end") && T.role !== "boss") { var why = e.code; busy = null; self.leave(true).then(function () { h.gone(why); }); }
        else if (e && (e.code === "gone" || e.code === "end")) { var over = e.code === "end" || (T.until && T.until < now()); T = null; Q = []; S = {}; h.store.del("team"); h.gone(over ? "bossend" : "bossgone"); }
        else { err = "x"; if (window.console) console.warn("team", e); }
        again = false;
      }).then(function () { busy = null; if (!T) return; if (again) return sync(); plan(); h.state(); });
      return busy;
    }
    function plan() { clearTimeout(timer); if (!T || document.hidden) return; var b = T.role === "boss" ? 20 : 75; timer = setTimeout(sync, 1000 * (err ? 20 : Math.min(240, b * Math.pow(1.35, Math.max(0, idle - 3))))); }
    var soonT = 0;
    self.touch = function () { if (!T) return; setTimeout(function () { if (T && collect()) h.state(); }, 0); clearTimeout(soonT); soonT = setTimeout(sync, 3500); };   // called after every change on this phone
    self.sync = function () { idle = 0; return sync(); };
    self.on = function () { return !!T; }; self.boss = function () { return !!T && T.role === "boss"; }; self.name = function () { return T ? T.name || "" : ""; };
    self.info = function () { return T && { wait: Q.length, voters: Object.keys(Q.reduce(function (o, x) { o[x[0]] = 1; return o; }, {})).length, last: last, err: err, busy: !!busy, role: T.role, name: T.name, scope: T.scope, max: T.max, until: T.until, paid: T.paid }; };
    self.save = keepSoon;
    self.areas = function () { return areas; }; self.collect = collect;
    self.peek = function () { return { T: T, S: S, Q: Q }; };

    self.start = async function () {
      var s = await h.store.get("team"); if (!s || !s.T) return false;
      if (navigator.locks && !held) { var got = await new Promise(function (ok) { navigator.locks.request("vp-team", { ifAvailable: true }, function (l) { ok(!!l); return l ? new Promise(function () {}) : null; }).catch(function () { ok(true); }); }); if (!got) { h.twice(); return false; } held = true; }
      T = s.T; S = s.S || {}; Q = s.Q || []; areas = s.areas || []; key = await keyOf(T.key);
      // The page may have been closed after a mark was sent but before this phone saved it: ask for this phone's own pieces too.
      // Once a day everything is read again from the start, so a phone that missed something puts itself right.
      T.own = 1; if (T.full !== new Date().toDateString()) { T.cur = 0; T.full = new Date().toDateString(); }
      if (!wired) { wired = true;
      ["online", "focus"].forEach(function (e) { window.addEventListener(e, function () { idle = 0; sync(); }); });
      document.addEventListener("visibilitychange", function () { if (!T) return; if (document.hidden) { collect(); keep().catch(function () {}); if (Q.length) sync(Q.length < 150); } else { idle = 0; sync(); } }); }
      try { navigator.storage.persist(); } catch (e) {}
      sync(); return true;
    };
    var bossLink = function () { return location.origin + "/hisab#dol=a." + T.id + "." + T.key + "." + T.adm; };
    self.create = async function (terms) {
      T = { role: "boss", id: rnd(9), key: rnd(16), adm: rnd(16), dev: rnd(6), name: "প্রার্থী", cur: 0, off: 0 }; S = {}; Q = []; areas = []; key = await keyOf(T.key);
      try { var r = await call({ op: "create", id: T.id, adm: T.adm, terms: terms }); T.max = r.max; T.until = r.until; T.paid = 0; T.off = Math.abs(r.now - Date.now()) > 5000 ? r.now - Date.now() : 0; h.rows().forEach(function (x) { if (x.ar && areas.indexOf(x.ar) < 0) areas.push(x.ar); }); await sendList(); var nm = T.name; T.name = ""; collect(); T.name = nm; Q = []; await sendSnap(0); await keep(); }
      catch (e) { T = null; h.store.del("team"); throw e; }
      T = null; await self.start();
    };
    self.addWorker = async function (name, scope) { var m = rnd(8), t = rnd(16); await ask({ op: "add", m: m, t: t, enc: await lock(key, T.id, { n: name, t: t }), scope: scope || "" }); return { mid: m, n: name, t: t }; };
    self.code = async function (c) { var r = await ask({ op: "code", code: c }); take(r); await keep(); return r; };
    self.workers = async function () { var r = await ask({ op: "mems" }), o = []; for (var i = 0; i < r.m.length; i++) { var m = r.m[i], d = {}; try { d = await open(key, T.id, m.enc); } catch (e) {} o.push({ mid: m.mid, n: d.n || "?", t: d.t, scope: m.scope, devs: m.devs, ago: m.seen ? r.now - m.seen : null }); } return o; };
    self.link = function (w) { return location.origin + "/hisab#dol=w." + T.id + "." + T.key + "." + w.mid + "." + w.t; };
    self.bossLink = bossLink;
    self.free = function (w) { return ask({ op: "free", m: w.mid }); }; self.remove = function (w) { return ask({ op: "del", m: w.mid }); };
    self.close = async function () { await sync(); await ask({ op: "close" }); clearTimeout(timer); T = null; Q = []; S = {}; await h.store.del("team"); };
    self.leave = async function (forced) { clearTimeout(timer); clearTimeout(saveT); if (!forced) await sync(); T = null; Q = []; S = {}; await h.store.del("team"); await h.wipe(); };
    // an invite link was opened
    self.read = function (hash) { var m = /^#dol=([aw])\.([\w-]+)\.([\w-]+)\.([\w-]+)(?:\.([\w-]+))?$/.exec(hash || ""); if (!m) return null; return m[1] === "a" ? { role: "boss", id: m[2], key: m[3], adm: m[4] } : m[5] ? { role: "worker", id: m[2], key: m[3], mid: m[4], tok: m[5] } : null; };
    self.look = async function (inv) { if (!inv.dev) { inv.dev = await h.store.get("team-dev"); if (!inv.dev) { inv.dev = rnd(6); await h.store.set("team-dev", inv.dev); } }   // one number per phone, so opening the link again does not use up another place
      var r = await call(Object.assign({ op: "join" }, inv.role === "boss" ? { id: inv.id, adm: inv.adm, dev: inv.dev } : { id: inv.id, mid: inv.mid, tok: inv.tok, dev: inv.dev })), k = await keyOf(inv.key); inv.name = inv.role === "boss" ? "প্রার্থী" : ((await open(k, inv.id, r.enc)).n || ""); inv.scope = r.scope; return inv; };
    self.join = async function (inv) {   // marks already on this phone for the same voters are kept if they are newer
      var mine = JSON.parse(JSON.stringify(h.marks())), oldRows = h.rows().slice(); 
      await h.store.set("before-team", { rows: oldRows.map(h.clean), marks: mine, at: Date.now() });
      h.reset(); T = Object.assign({ cur: 0, off: 0, own: 1 }, inv); S = {}; Q = []; areas = []; key = await keyOf(T.key);
      var into = { k: {}, r: 0 };
      try { if (!await getList(into)) throw { code: "gone" }; var sn = await fetchParts("snap"); sn.p.forEach(function (l) { apply(l, "", into); }); T.cur = sn.base; }
      catch (e) { T = null; h.reset(mine, oldRows); throw e; }
      handRows(); var M = h.marks(), ok = {}; h.rows().forEach(function (r) { ok[h.key(r)] = 1; });
      if (inv.role !== "boss") { for (var k in mine) if (ok[k]) { var o = flat(k, mine[k]), f, m = Object.assign({}, M[k]), ch = 0; for (f in o) { var c = S[k] && S[k][f], ts = mine[k].t || 0; if (!c || ts > c[0]) { put(k, f, ts, o[f]); m[f] = o[f]; ch = 1; } } if (ch) { m.t = Math.max(m.t || 0, mine[k].t || 0); M[k] = m; S[k]._t = m.t; } } }
      await h.saveList(); await keep(); T = null; await self.start();
    };
    return self;
  };
})();
