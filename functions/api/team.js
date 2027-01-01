// Vote Prochar — team sync for the voter hisab. Stores only text that was encrypted on the candidate's or worker's phone:
// the key travels in the invite link after "#", which browsers never send to a server. Needs a D1 database bound as DB.
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
// Free: the candidate and 1 worker. More workers need a one-time code (made on dol-kode.html). Nothing stays online longer than LIFE after the last start or payment.
const PLANS = { 5: 999, 10: 1499, 20: 1999 }, FREE = 1;
const ADMIN = "6ef6dfed4a79b8f54b0321540d88c93bee18bdd45f93a2d1d49de8491f39939b";   // SHA-256 of the owner's 192-bit key; the key itself is not in this file
const DAY = 864e5, KEEP = 60 * DAY, LIFE = 90 * DAY, MAXD = 9e5, PAGE = 400;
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
    "CREATE TABLE IF NOT EXISTS lim(k TEXT PRIMARY KEY, n INTEGER, at INTEGER)",
    "CREATE TABLE IF NOT EXISTS plan(team TEXT PRIMARY KEY, max INTEGER, until INTEGER, paid INTEGER DEFAULT 0, terms TEXT, at INTEGER)",
    "CREATE TABLE IF NOT EXISTS code(c TEXT PRIMARY KEY, max INTEGER, note TEXT, made INTEGER, team TEXT, used INTEGER)",
    // a package sold with the ৳200 slip option carries an unlimited slip code (the same tables as functions/api/credit.js)
    "CREATE TABLE IF NOT EXISTS codeslip(c TEXT PRIMARY KEY, s TEXT)",
    "CREATE TABLE IF NOT EXISTS slipcode(c TEXT PRIMARY KEY, uses INTEGER, note TEXT, made INTEGER, old INTEGER DEFAULT 0, first INTEGER, off INTEGER DEFAULT 0)"
  ].map(s => db.prepare(s)));
  made = true;
}
const wipe = (db, id) => db.batch(["ops", "blob", "mem", "plan"].map(t => db.prepare("DELETE FROM " + t + " WHERE team=?").bind(id)).concat(db.prepare("DELETE FROM team WHERE id=?").bind(id)));

async function sweep(db) {   // teams whose time is over, also when nobody opens them again
  const now = Date.now(); await tables(db);
  const old = (await db.prepare("SELECT id FROM team WHERE exp<?1 OR id IN (SELECT team FROM plan WHERE until<?1) LIMIT 20").bind(now).all()).results;
  for (const t of old) await wipe(db, t.id);
  await db.prepare("DELETE FROM lim WHERE at<?").bind(now - 2 * DAY).run();
}
const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const newCode = () => { let s = ""; while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && s.length < 12) s += ABC[b % 31]; return s; };
const tidy = c => String(c || "").toUpperCase().replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[^A-Z0-9]/g, "").replace(/^VPD/, "");

export async function onRequestGet({ env, waitUntil }) {
  if (env.DB && Math.random() < 0.05) waitUntil(sweep(env.DB).catch(() => {}));
  return J({ ok: !!env.DB });
}
export async function onRequestPost({ request, env }) {
  const db = env.DB; if (!db) return J({ e: "nodb" }, 503);
  if (+request.headers.get("content-length") > 12e5) return J({ e: "big" }, 413);
  let q; try { q = await request.json(); } catch (e) { return J({ e: "bad" }, 400); }
  if (!q) return J({ e: "bad" }, 400);
  if (q.op === "mk" || q.op === "codes" || q.op === "rm") {   // the owner's page
    if (await sha(q.key || "") !== ADMIN) return J({ e: "off" }, 403);
    await tables(db);
    if (q.op === "mk") {
      if (!PLANS[q.max]) return J({ e: "bad" }, 400);
      const c = newCode(); await db.prepare("INSERT INTO code(c,max,note,made) VALUES(?,?,?,?)").bind(c, +q.max, String(q.note || "").slice(0, 120), Date.now()).run();
      let slip = ""; if (q.slip) { slip = "U" + newCode().slice(0, 7); await db.batch([db.prepare("INSERT INTO slipcode(c,uses,note,made) VALUES(?,1000000,?,?)").bind(slip, ("হিসাব প্যাকেজের সাথে · " + String(q.note || "")).slice(0, 120), Date.now()), db.prepare("INSERT INTO codeslip(c,s) VALUES(?,?)").bind(c, slip)]); }
      return J({ ok: 1, c, max: +q.max, slip });
    }
    if (q.op === "rm") { await db.prepare("UPDATE slipcode SET off=1 WHERE c IN (SELECT s FROM codeslip WHERE c IN (SELECT c FROM code WHERE c=? AND team IS NULL))").bind(tidy(q.c)).run(); const x = await db.prepare("DELETE FROM code WHERE c=? AND team IS NULL").bind(tidy(q.c)).run(); return J({ ok: 1, n: x.meta.changes }); }
    return J({ ok: 1, now: Date.now(), l: (await db.prepare("SELECT c.c,c.max,c.note,c.made,c.used,(SELECT s FROM codeslip x WHERE x.c=c.c) slip,p.until,(SELECT COUNT(*) FROM mem WHERE mem.team=c.team) n FROM code c LEFT JOIN plan p ON p.team=c.team ORDER BY c.made DESC LIMIT 300").all()).results });
  }
  if (!ID.test(q.id || "")) return J({ e: "bad" }, 400);
  await tables(db);
  const now = Date.now(), one = (s, ...a) => db.prepare(s).bind(...a).first(), run = (s, ...a) => db.prepare(s).bind(...a).run(), all = async (s, ...a) => (await db.prepare(s).bind(...a).all()).results;

  if (q.op === "create") {
    if (!ID.test(q.adm || "")) return J({ e: "bad" }, 400);
    if (!/^\d{4}-\d\d-\d\d$/.test(q.terms || "")) return J({ e: "terms" }, 400);   // the candidate ticked the terms of this date
    const k = await sha((request.headers.get("cf-connecting-ip") || "") + Math.floor(now / DAY));   // many phones share one address in Bangladesh, so the limit is wide
    await run("INSERT INTO lim(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1", k, now);
    if ((await one("SELECT n FROM lim WHERE k=?", k)).n > 60) return J({ e: "many" }, 429);
    await sweep(db);
    try { await run("INSERT INTO team(id,adm,exp) VALUES(?,?,?)", q.id, await sha(q.adm), now + KEEP); } catch (e) { return J({ e: "taken" }, 409); }
    await run("INSERT INTO plan(team,max,until,terms,at) VALUES(?,?,?,?,?)", q.id, FREE, now + LIFE, q.terms, now);
    return J({ ok: 1, now, max: FREE, until: now + LIFE });
  }

  const T = await one("SELECT * FROM team WHERE id=?", q.id); if (!T) return J({ e: "gone" }, 410);
  let P = await one("SELECT max,until,paid FROM plan WHERE team=?", q.id);
  if (!P) { P = { max: FREE, until: now + LIFE, paid: 0 }; await run("INSERT OR IGNORE INTO plan(team,max,until,at) VALUES(?,?,?,?)", q.id, P.max, P.until, now); }
  if (P.until < now) { await wipe(db, q.id); return J({ e: "end" }, 410); }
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
  const info = { ok: 1, now, lv: T.lv, sv: T.sv, base: T.base, scope: me ? me.scope : "", max: P.max, until: P.until, paid: P.paid };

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
    if ((await one("SELECT COUNT(*) n FROM mem WHERE team=?", q.id)).n >= P.max) return J({ e: "full" }, 409);
    await run("INSERT INTO mem(team,mid,th,enc,scope) VALUES(?,?,?,?,?)", q.id, q.m, await sha(q.t), String(q.enc), String(q.scope || "").replace(/[^\d,]/g, "").slice(0, 600)); return J({ ok: 1 });
  }
  if (q.op === "code") {   // a paid code: more workers, and 90 days from today (the same size again adds 90 days)
    const k = "c" + await sha((request.headers.get("cf-connecting-ip") || "") + Math.floor(now / DAY)), bad = await one("SELECT n FROM lim WHERE k=?", k); if (bad && bad.n > 60) return J({ e: "many" }, 429);
    const c = tidy(q.code), x = await one("SELECT max,team FROM code WHERE c=?", c);
    if (!x) { await run("INSERT INTO lim(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1", k, now); return J({ e: "nocode" }, 404); }
    if (x.team) return J({ e: x.team === q.id ? "done" : "used" }, 409);
    if (P.paid && x.max < P.max) return J({ e: "small" }, 409);
    if (!(await run("UPDATE code SET team=?, used=? WHERE c=? AND team IS NULL", q.id, now, c)).meta.changes) return J({ e: "used" }, 409);
    const until = (P.paid && x.max === P.max ? P.until : now) + LIFE;
    await run("UPDATE plan SET max=?, until=?, paid=1 WHERE team=?", x.max, until, q.id); const sl = await one("SELECT s FROM codeslip WHERE c=?", c); return J({ ok: 1, now, max: x.max, until, paid: 1, slip: sl ? sl.s : "" });
  }
  if (q.op === "mems") return J({ ok: 1, now, m: (await all("SELECT mid,enc,scope,devs,seen FROM mem WHERE team=? ORDER BY rowid", q.id)).map(m => ({ mid: m.mid, enc: m.enc, scope: m.scope, devs: m.devs ? m.devs.split(",").length : 0, seen: m.seen })) });
  if (q.op === "free") { await run("UPDATE mem SET devs='' WHERE team=? AND mid=?", q.id, String(q.m)); return J({ ok: 1 }); }
  if (q.op === "del") { await run("DELETE FROM mem WHERE team=? AND mid=?", q.id, String(q.m)); return J({ ok: 1 }); }
  if (q.op === "close") { await wipe(db, q.id); return J({ ok: 1 }); }
  return J({ e: "bad" }, 400);
}
