// Cloud saves (/saves). One save code opens one locker, and a locker holds many saves. Only a hash of the code is stored, so the database alone opens nothing.
// GET /saves lists, POST /saves makes a locker, GET|PUT|DELETE /saves/<id> is one save. The code travels in the x-code header, never in the address.
const ABC = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ", MAXB = 1e6, MAXN = 40, NEWDAY = 400;
export const SCHEMA = ["CREATE TABLE IF NOT EXISTS lockers (h TEXT PRIMARY KEY, at INTEGER NOT NULL)", "CREATE TABLE IF NOT EXISTS saves (h TEXT NOT NULL, id TEXT NOT NULL, rev INTEGER NOT NULL, at INTEGER NOT NULL, meta TEXT NOT NULL, data BLOB, del INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (h, id))"];
const hashOf = async (c) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("blacktop:" + c)))].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function saves(q, env, path, busy) {
  const H = { "x-content-type-options": "nosniff", "cache-control": "no-store" }, out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...H, "content-type": "application/json" } }), db = env.DB, now = Date.now();
  if (!db) return out({ e: "off" }, 503);
  if (busy(q, 90)) return out({ e: "slow" }, 429);
  if (path === "/saves" && q.method === "POST") {
    const n = await db.prepare("SELECT COUNT(*) AS n FROM lockers WHERE at > ?").bind(now - 864e5).first();
    if (n.n >= NEWDAY) return out({ e: "full" }, 503);
    const c = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => ABC[x & 31]).join("");
    await db.prepare("INSERT INTO lockers (h, at) VALUES (?, ?)").bind(await hashOf(c), now).run();
    return out({ code: c });
  }
  const c = q.headers.get("x-code") || "";
  if (!/^[2-9A-HJ-NP-Z]{12}$/.test(c)) return out({ e: "code" }, 404);
  const h = await hashOf(c);
  if (!await db.prepare("SELECT h FROM lockers WHERE h = ?").bind(h).first()) return out({ e: "code" }, 404);
  if (path === "/saves" && q.method === "GET") return out((await db.prepare("SELECT id, rev, at, meta, del FROM saves WHERE h = ? ORDER BY at DESC").bind(h).all()).results);
  const id = /^\/saves\/([a-z0-9]{8,24})$/.exec(path)?.[1];
  if (!id) return out({ e: "path" }, 404);
  if (q.method === "GET") {
    const r = await db.prepare("SELECT rev, data FROM saves WHERE h = ? AND id = ? AND del = 0").bind(h, id).first();
    return r ? new Response(new Uint8Array(r.data), { headers: { ...H, "content-type": "application/octet-stream", "x-rev": String(r.rev) } }) : out({ e: "gone" }, 404);
  }
  if (q.method === "DELETE") { // an empty row stays behind, so other devices learn that it was deleted
    const r = await db.prepare("UPDATE saves SET del = 1, data = NULL, meta = '', rev = rev + 1, at = ? WHERE h = ? AND id = ? RETURNING rev").bind(now, h, id).first();
    return out({ rev: r?.rev || 0 });
  }
  if (q.method === "PUT") {
    if (+(q.headers.get("content-length") || 0) > MAXB) return out({ e: "big" }, 413);
    const b = await q.arrayBuffer(), u = new Uint8Array(b), base = Math.max(0, parseInt(q.headers.get("x-base")) || 0), meta = q.headers.get("x-meta") || "";
    if (b.byteLength > MAXB || meta.length > 900) return out({ e: "big" }, 413);
    if (b.byteLength < 20 || u[0] !== 31 || u[1] !== 139) return out({ e: "data" }, 400);
    const n = await db.prepare("SELECT COUNT(*) AS n FROM saves WHERE h = ? AND del = 0 AND id <> ?").bind(h, id).first();
    if (n.n >= MAXN) return out({ e: "many" }, 409);
    // One statement, so two devices can never both win: the write only lands on the version this device last saw
    const r = await db.prepare("INSERT INTO saves (h, id, rev, at, meta, data, del) VALUES (?, ?, 1, ?, ?, ?, 0) ON CONFLICT (h, id) DO UPDATE SET rev = saves.rev + 1, at = excluded.at, meta = excluded.meta, data = excluded.data, del = 0 WHERE saves.rev = ? RETURNING rev").bind(h, id, now, meta, b, base).first();
    return r ? out({ rev: r.rev }) : out({ e: "newer" }, 409);
  }
  return out({ e: "method" }, 405);
}
