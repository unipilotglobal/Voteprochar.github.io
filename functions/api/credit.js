// Vote Prochar — download credits for voter slips. An ordinary code (৳100) holds 10 downloads in all, on whichever phones and computers it is entered.
// An unlimited code (৳500, or ৳200 for who bought the voter hisab package) has no count; it works on DEVS phones or computers, so one sale is not used by everybody.
// New codes are random and made here (kode.html, owner's key). Codes sold before 2 Jan 2027 could be worked out from the public page,
// so each of those is accepted once in all, and new ones of that kind not after OLD_END.
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ADMIN = "6ef6dfed4a79b8f54b0321540d88c93bee18bdd45f93a2d1d49de8491f39939b";   // SHA-256 of the owner's key (the same key as dol-kode)
const USES = 10, UNL = 1000000, DEVS = 3, DAY = 864e5, OLD_END = Date.UTC(2027, 0, 15, 18), ID = /^[\w-]{8,40}$/, ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ", OLD = "vp·slip·2026·k7q";
const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t))))].map(x => x.toString(16).padStart(2, "0")).join("");
const tidy = c => String(c || "").toUpperCase().replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[^A-Z0-9]/g, "").replace(/^VP/, "");
function oldSig(s) {
  const t = OLD + "|" + s; let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  let h = 4294967296 * (2097151 & b) + (a >>> 0), r = ""; for (let i = 0; i < 4; i++) { r += ABC[h % 31]; h = Math.floor(h / 31); } return r;
}
const isOld = c => c.length === 8 && oldSig(c.slice(0, 4)) === c.slice(4);
const fresh = () => { for (;;) { let s = ""; while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 8) s += ABC[b % 31]; if (!isOld(s) && !s.startsWith("VP")) return s; } };
let made = false;
async function tables(db) {
  if (made) return;
  await db.batch(["CREATE TABLE IF NOT EXISTS slipcode(c TEXT PRIMARY KEY, uses INTEGER, note TEXT, made INTEGER, old INTEGER DEFAULT 0, first INTEGER, off INTEGER DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS slipuse(id TEXT PRIMARY KEY, c TEXT, dev TEXT, n INTEGER, at INTEGER)", "CREATE INDEX IF NOT EXISTS slipuse_c ON slipuse(c)",
    "CREATE TABLE IF NOT EXISTS slipdev(c TEXT, dev TEXT, at INTEGER, PRIMARY KEY(c, dev))",
    "CREATE TABLE IF NOT EXISTS lim(k TEXT PRIMARY KEY, n INTEGER, at INTEGER)"].map(s => db.prepare(s)));
  made = true;
}
export async function onRequestGet({ env }) { return J({ ok: !!env.DB }); }
export async function onRequestPost({ request, env }) {
  const db = env.DB; if (!db) return J({ e: "nodb" }, 503);
  if (+request.headers.get("content-length") > 4e4) return J({ e: "big" }, 413);
  let q; try { q = await request.json(); } catch (e) { return J({ e: "bad" }, 400); } if (!q) return J({ e: "bad" }, 400);
  const now = Date.now(), one = (s, ...a) => db.prepare(s).bind(...a).first(), run = (s, ...a) => db.prepare(s).bind(...a).run();
  const LEFT = "MAX(0, MIN(s.uses, s.uses - COALESCE((SELECT SUM(n) FROM slipuse u WHERE u.c=s.c),0)))";
  const left = c => one("SELECT s.c, s.off, s.uses, " + LEFT + " l FROM slipcode s WHERE s.c=?", c);
  if (q.op === "mk" || q.op === "codes" || q.op === "rm" || q.op === "free") {
    if (await sha(q.key || "") !== ADMIN) return J({ e: "off" }, 403); await tables(db);
    if (q.op === "mk") { const c = fresh(), n = q.unl ? UNL : USES; await run("INSERT INTO slipcode(c,uses,note,made) VALUES(?,?,?,?)", c, n, String(q.note || "").slice(0, 120), now); return J({ ok: 1, c, uses: n, unl: q.unl ? 1 : 0, devs: DEVS }); }
    if (q.op === "free") { await run("DELETE FROM slipdev WHERE c=?", tidy(q.c)); return J({ ok: 1 }); }   // the customer has a new phone: the places are empty again
    if (q.op === "rm") { await run("UPDATE slipcode SET off=? WHERE c=?", q.on ? 0 : 1, tidy(q.c)); return J({ ok: 1 }); }
    return J({ ok: 1, l: (await db.prepare("SELECT s.c, s.note, s.made, s.old, s.first, s.off, s.uses >= " + UNL + " u, " + LEFT + " l, s.uses - " + LEFT + " used, CASE WHEN s.uses >= " + UNL + " THEN (SELECT COUNT(*) FROM slipdev v WHERE v.c=s.c) ELSE (SELECT COUNT(DISTINCT dev) FROM slipuse u WHERE u.c=s.c) END d FROM slipcode s ORDER BY s.made DESC LIMIT 200").all()).results });
  }
  if (!ID.test(q.dev || "")) return J({ e: "bad" }, 400); await tables(db);
  if (q.op === "add") {   // a code typed on a phone or computer
    const k = "s" + await sha((request.headers.get("cf-connecting-ip") || "") + Math.floor(now / DAY)), bad = await one("SELECT n FROM lim WHERE k=?", k); if (bad && bad.n > 100) return J({ e: "many" }, 429);
    const c = tidy(q.code); let x = await left(c);
    if (!x && isOld(c)) { if (now > OLD_END) return J({ e: "old" }, 410); await run("INSERT OR IGNORE INTO slipcode(c,uses,note,made,old) VALUES(?,?,?,?,1)", c, USES, "আগের ধরনের কোড", now); x = await left(c); }
    if (!x || x.off) { await run("INSERT INTO lim(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1", k, now); return J({ e: x ? "off" : "nocode" }, 404); }
    if (x.uses >= UNL) {   // unlimited: this phone or computer takes one of the places (counted in the same statement, so two at once cannot both take the last one)
      await run("INSERT OR IGNORE INTO slipdev(c,dev,at) SELECT ?1,?2,?3 WHERE (SELECT COUNT(*) FROM slipdev WHERE c=?1) < ?4", c, q.dev, now, DEVS);
      if (!await one("SELECT 1 y FROM slipdev WHERE c=? AND dev=?", c, q.dev)) return J({ e: "devs" }, 409);
    }
    await run("UPDATE slipcode SET first=? WHERE c=? AND first IS NULL", now, c); return J({ ok: 1, c, left: x.uses >= UNL ? -1 : x.l });
  }
  if (q.op === "sync") {   // what this device used; every use has its own number, so sending twice counts once
    const u = Array.isArray(q.u) ? q.u.slice(0, 50) : [], cs = [...new Set((Array.isArray(q.codes) ? q.codes : []).slice(0, 30).map(tidy))];
    const w = u.filter(o => o && ID.test(o.i || "") && (o.n === 1 || o.n === -1)).map(o => db.prepare("INSERT OR IGNORE INTO slipuse(id,c,dev,n,at) SELECT ?,c,?,?,? FROM slipcode WHERE c=?").bind(o.i, q.dev, o.n, now, tidy(o.c)));
    if (w.length) await db.batch(w);
    const l = {}; for (const c of cs) { const x = await left(c); l[c] = !x || x.off ? 0 : x.uses < UNL ? x.l : await one("SELECT 1 y FROM slipdev WHERE c=? AND dev=?", c, q.dev) ? -1 : 0; } return J({ ok: 1, l });
  }
  return J({ e: "bad" }, 400);
}
