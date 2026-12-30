// Vote Prochar — team sync for the voter hisab. Stores only text that was encrypted on the candidate's or worker's phone:
// the key travels in the invite link after "#", which browsers never send to a server. Needs a D1 database bound as DB.
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const DAY = 864e5, KEEP = 60 * DAY, MAXMEM = 80, MAXD = 9e5, PAGE = 400;
const ID = /^[\w-]{8,40}$/;
const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t))))].map(x => x.toString(16).padStart(2, "0")).join("");
let made = false;
async function tables(db) {
  if (made) return;
  await db.batch([
    "CREATE TABLE IF NOT EXISTS team(id TEXT PRIMARY KEY, adm TEXT NOT NULL, lv INTEGER DEFAULT 0, sv INTEGER DEFAULT 0, base INTEGER DEFAULT 0, exp INTEGER)",
    "CREATE TABLE IF NOT EXISTS mem(team TEXT, mid TEXT, th TEXT, enc TEXT, scope TEXT DEFAULT '', devs TEXT DEFAULT '', seen INTEGER DEFAULT 0, PRIMARY KEY(team, mid))",
    "CREATE TABLE IF NOT EXISTS ops(seq INTEGER PRIMARY KEY AUTOINCREMENT, team TEXT, dev TEXT, a INTEGER, d TEXT)",
    "CREATE INDEX IF NOT EXISTS ops_t ON ops(team, seq)",
    "CREATE TABLE IF NOT EXISTS blob(team TEXT, kind TEXT, ver INTEGER, a INTEGER, i INTEGER, d TEXT, PRIMARY KEY(team, kind, ver, a, i))",
    "CREATE TABLE IF NOT EXISTS lim(k TEXT PRIMARY KEY, n INTEGER, at INTEGER)"
  ].map(s => db.prepare(s)));
  made = true;
}
const wipe = (db, id) => db.batch(["ops", "blob", "mem"].map(t => db.prepare("DELETE FROM " + t + " WHERE team=?").bind(id)).concat(db.prepare("DELETE FROM team WHERE id=?").bind(id)));

export async function onRequestGet({ env }) { return J({ ok: !!env.DB }); }
export async function onRequestPost({ request, env }) {
  const db = env.DB; if (!db) return J({ e: "nodb" }, 503);
  if (+request.headers.get("content-length") > 12e5) return J({ e: "big" }, 413);
  let q; try { q = await request.json(); } catch (e) { return J({ e: "bad" }, 400); }
  if (!q || !ID.test(q.id || "")) return J({ e: "bad" }, 400);
  await tables(db);
  const now = Date.now(), one = (s, ...a) => db.prepare(s).bind(...a).first(), run = (s, ...a) => db.prepare(s).bind(...a).run(), all = async (s, ...a) => (await db.prepare(s).bind(...a).all()).results;

  if (q.op === "create") {
    if (!ID.test(q.adm || "")) return J({ e: "bad" }, 400);
    const k = await sha((request.headers.get("cf-connecting-ip") || "") + Math.floor(now / DAY));   // many phones share one address in Bangladesh, so the limit is wide
    await run("INSERT INTO lim(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1", k, now);
    if ((await one("SELECT n FROM lim WHERE k=?", k)).n > 60) return J({ e: "many" }, 429);
    const old = await all("SELECT id FROM team WHERE exp<? LIMIT 5", now); for (const t of old) await wipe(db, t.id);
    await run("DELETE FROM lim WHERE at<?", now - 2 * DAY);
    try { await run("INSERT INTO team(id,adm,exp) VALUES(?,?,?)", q.id, await sha(q.adm), now + KEEP); } catch (e) { return J({ e: "taken" }, 409); }
    return J({ ok: 1, now });
  }

  const T = await one("SELECT * FROM team WHERE id=?", q.id); if (!T) return J({ e: "gone" }, 410);
  let me = null; const boss = !!q.adm && T.adm === await sha(q.adm);
  if (!boss) {
    me = q.mid && await one("SELECT * FROM mem WHERE team=? AND mid=?", q.id, String(q.mid));
    if (!me || me.th !== await sha(q.tok || "")) return J({ e: "off" }, 403);
    const devs = me.devs ? me.devs.split(",") : [];
    if (!ID.test(q.dev || "")) return J({ e: "bad" }, 400);
    if (!devs.includes(q.dev)) {
      if (q.op !== "join") return J({ e: "dev" }, 403);
      if (devs.length >= 2) return J({ e: "used" }, 403);   // one link: the worker's own phone and one more (for example the installed app)
      await run("UPDATE mem SET devs=?, seen=? WHERE team=? AND mid=?", devs.concat(q.dev).join(","), now, q.id, me.mid);
    }
  }
  const sc = boss || !me.scope ? null : me.scope.split(",").map(Number).filter(Number.isInteger), okA = a => !sc || a === 0 || sc.includes(a), inA = sc ? " AND a IN (0" + sc.map(x => "," + x).join("") + ")" : "";
  const info = { ok: 1, now, lv: T.lv, sv: T.sv, base: T.base, scope: me ? me.scope : "" };

  if (q.op === "join") return J(Object.assign(info, { enc: me ? me.enc : "" }));
  if (q.op === "idx") { const k = q.kind === "snap" ? "snap" : "list", v = k === "snap" ? T.sv : T.lv; return J({ ok: 1, ver: v, base: T.base, c: await all("SELECT a,i FROM blob WHERE team=? AND kind=? AND ver=?" + inA + " ORDER BY a,i", q.id, k, v) }); }
  if (q.op === "get") { const a = +q.a; if (!okA(a)) return J({ e: "off" }, 403); const b = await one("SELECT d FROM blob WHERE team=? AND kind=? AND ver=? AND a=? AND i=?", q.id, String(q.kind), +q.ver, a, +q.i); return b ? J({ ok: 1, d: b.d }) : J({ e: "old" }, 404); }

  if (q.op === "sync") {
    const dev = String(q.dev || ""), cur = Math.max(0, +q.cur || 0), ops = Array.isArray(q.ops) ? q.ops : []; if (ops.length > 20 || ops.some(o => !o || typeof o.d !== "string" || o.d.length > MAXD || !Number.isInteger(o.a))) return J({ e: "big" }, 413); if (!ID.test(dev)) return J({ e: "bad" }, 400);
    const w = ops.filter(o => okA(o.a)).map(o => db.prepare("INSERT INTO ops(team,dev,a,d) VALUES(?,?,?,?)").bind(q.id, dev, o.a, o.d));
    if (me && now - me.seen > 6e4) w.push(db.prepare("UPDATE mem SET seen=? WHERE team=? AND mid=?").bind(now, q.id, me.mid));
    if (T.exp - now < KEEP - DAY) w.push(db.prepare("UPDATE team SET exp=? WHERE id=?").bind(now + KEEP, q.id));
    if (w.length) await db.batch(w);
    if (cur < T.base) return J(Object.assign(info, { snap: 1 }));   // too far behind: take the packed copy first
    const r = await all("SELECT seq,dev,d FROM ops WHERE team=? AND seq>?" + inA + " ORDER BY seq LIMIT " + PAGE, q.id, cur);
    const more = r.length === PAGE;
    return J(Object.assign(info, { cur: r.length ? r[r.length - 1].seq : cur, more, r: r.filter(x => x.dev !== dev || q.own).map(x => x.d) }));
  }

  if (!boss) return J({ e: "off" }, 403);
  if (q.op === "put") {
    if (!["list", "snap"].includes(q.kind) || typeof q.d !== "string" || q.d.length > MAXD || +q.a > 300 || +q.i > 12) return J({ e: "big" }, 413);
    await run("INSERT OR REPLACE INTO blob(team,kind,ver,a,i,d) VALUES(?,?,?,?,?,?)", q.id, q.kind, +q.ver, +q.a, +q.i, q.d); return J({ ok: 1 });
  }
  if (q.op === "commit") {   // the new copy counts only when every part has arrived
    const v = +q.ver, n = await one("SELECT COUNT(*) n FROM blob WHERE team=? AND kind=? AND ver=?", q.id, q.kind, v); if (!n.n || n.n !== +q.n) return J({ e: "part" }, 409);
    if (q.kind === "list") await db.batch([db.prepare("UPDATE team SET lv=? WHERE id=?").bind(v, q.id), db.prepare("DELETE FROM blob WHERE team=? AND kind='list' AND ver<>?").bind(q.id, v)]);
    else { const up = +q.upto || 0; if (up < T.base) return J({ e: "old" }, 409);
      await db.batch([db.prepare("UPDATE team SET sv=?, base=? WHERE id=?").bind(v, up, q.id), db.prepare("DELETE FROM blob WHERE team=? AND kind='snap' AND ver<>?").bind(q.id, v), db.prepare("DELETE FROM ops WHERE team=? AND seq<=?").bind(q.id, up)]); }
    return J({ ok: 1 });
  }
  if (q.op === "add") {
    if (!ID.test(q.m || "") || !ID.test(q.t || "") || String(q.enc).length > 2000) return J({ e: "bad" }, 400);
    if ((await one("SELECT COUNT(*) n FROM mem WHERE team=?", q.id)).n >= MAXMEM) return J({ e: "full" }, 409);
    await run("INSERT INTO mem(team,mid,th,enc,scope) VALUES(?,?,?,?,?)", q.id, q.m, await sha(q.t), String(q.enc), String(q.scope || "").replace(/[^\d,]/g, "").slice(0, 600)); return J({ ok: 1 });
  }
  if (q.op === "mems") return J({ ok: 1, now, m: (await all("SELECT mid,enc,scope,devs,seen FROM mem WHERE team=? ORDER BY rowid", q.id)).map(m => ({ mid: m.mid, enc: m.enc, scope: m.scope, devs: m.devs ? m.devs.split(",").length : 0, seen: m.seen })) });
  if (q.op === "free") { await run("UPDATE mem SET devs='' WHERE team=? AND mid=?", q.id, String(q.m)); return J({ ok: 1 }); }
  if (q.op === "del") { await run("DELETE FROM mem WHERE team=? AND mid=?", q.id, String(q.m)); return J({ ok: 1 }); }
  if (q.op === "close") { await wipe(db, q.id); return J({ ok: 1 }); }
  return J({ e: "bad" }, 400);
}
