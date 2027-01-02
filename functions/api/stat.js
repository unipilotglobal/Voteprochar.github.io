// Vote Prochar — counts only: how many visitors, which pages, which WhatsApp buttons. One number per day and thing.
// No names, no internet addresses, no device numbers are kept. The phone itself remembers whether it was here today (localStorage "vp-seen").
// Free plan: a page view costs one request and at most 5 written rows.
const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ADMIN = "6ef6dfed4a79b8f54b0321540d88c93bee18bdd45f93a2d1d49de8491f39939b";   // SHA-256 of the owner's key (the same key as kode and dol-kode)
const PAGES = ["home", "slip", "hisab", "poster", "package", "profile", "khujun", "niyom", "protik", "koushol", "votedin", "tools", "app", "shorto", "privacy"];
const TAP = /^(v[0-2]|s[01]|h[0-2]|sh[0-2]|vid[0-3]|all[0-2]|pay|payh|order|ad|msg)$/;   // the package rows in the order of package.html, then the other buttons
const BOT = /bot|crawl|spider|slurp|externalhit|preview|headless|lighthouse|python|curl|wget/i;
const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t))))].map(x => x.toString(16).padStart(2, "0")).join("");
const bd = t => new Date(t + 216e5).toISOString().slice(0, 10);   // the day in Bangladesh
const sat = t => bd(t - (new Date(t + 216e5).getUTCDay() + 1) % 7 * 864e5);   // the week starts on Saturday
let made = false;
async function table(db) { if (!made) { await db.prepare("CREATE TABLE IF NOT EXISTS stat(d TEXT, k TEXT, n INTEGER, PRIMARY KEY(d, k)) WITHOUT ROWID").run(); made = true; } }
export async function onRequestPost({ request, env }) {
  const db = env.DB; if (!db) return J({ e: "nodb" }, 503);
  if (+request.headers.get("content-length") > 2000) return J({ e: "big" }, 413);
  let q; try { q = await request.json(); } catch (e) { return J({ e: "bad" }, 400); } if (!q) return J({ e: "bad" }, 400);
  const now = Date.now();
  if (q.op === "get") {
    if (await sha(q.key || "") !== ADMIN) return J({ e: "off" }, 403); await table(db);
    const all = async (s, ...a) => (await db.prepare(s).bind(...a).all()).results;
    return J({ ok: 1, today: bd(now), week: sat(now), rows: await all("SELECT d, k, n FROM stat WHERE d >= ? ORDER BY d", bd(now - 29 * 864e5)), sum: await all("SELECT k, SUM(n) n, MIN(d) d FROM stat GROUP BY k") });
  }
  let o = ""; try { o = new URL(request.headers.get("origin")).host; } catch (e) {}
  if (o !== new URL(request.url).host || BOT.test(request.headers.get("user-agent") || "")) return J({ ok: 0 });
  const K = [];
  if (PAGES.includes(q.p)) { K.push("o", "p:" + q.p); if (q.v === 1) K.push("v"); if (q.f === 1) K.push("f"); if (q.w === 1) K.push("w"); }
  if (TAP.test(q.t || "")) K.push("t:" + q.t);
  if (!K.length) return J({ e: "bad" }, 400);
  await table(db); const d = bd(now), wk = sat(now);
  await db.batch(K.map(k => db.prepare("INSERT INTO stat(d, k, n) VALUES(?, ?, 1) ON CONFLICT(d, k) DO UPDATE SET n = n + 1").bind(k === "w" ? wk : d, k)));
  return J({ ok: 1 });
}
