// The site: page files, recordings from KV, spoken surnames (/say) and a written line about the game (/desk).
import { saves } from "./saves.js";
import { F, X } from "./files.js"; // written by deploy.sh: every page file as text, and the player data as bytes (second value: 1 if gzipped)
var T = { html: "text/html;charset=utf-8", css: "text/css;charset=utf-8", js: "text/javascript;charset=utf-8", json: "application/json", webp: "image/webp", bin: "application/octet-stream" };
var TEAMS = ["Gulls", "Blaze", "Yetis", "Scorpions", "Herons", "Vipers", "Surge", "Comets", "Anchors", "Narwhals", "Lumberjacks", "Owls", "Matadors", "Monarchs", "Prospectors", "Pilots"];
var day = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var hits = /* @__PURE__ */ new Map();
var busy = (q, n) => {
  const k = (q.headers.get("cf-connecting-ip") || "") + Math.floor(Date.now() / 6e4);
  if (hits.size > 5e3) hits.clear();
  const c = (hits.get(k) || 0) + 1;
  hits.set(k, c);
  return c > n;
};
var spend = async (env, k, cap) => {
  const id = `_n/${k}/${day()}`, n = +(await env.AUDIO.get(id) || 0);
  if (n >= cap) return false;
  await env.AUDIO.put(id, String(n + 1), { expirationTtl: 172800 });
  return true;
};
var aura = async (env, text) => {
  const r = await env.AI.run("@cf/deepgram/aura-1", { text, speaker: "perseus" }, { returnRawResponse: true });
  const x = r instanceof Response ? r : new Response(r);
  if (!x.ok) throw 0;
  const b = await x.arrayBuffer();
  if (b.byteLength < 800) throw 0;
  return b;
};
var VO = { M: "0m1WGWVzxS7KbWobXtnw", E: "WTSLwvHBMU91BVDo2QhJ", W: "SOs9l9f66jWuKsXJkMBX" };
async function sayName(q, env, u, h) {
  const v = u.searchParams.get("v") || "R", n = (u.searchParams.get("n") || "").normalize("NFC").toLowerCase();
  if (!/^[\p{L}'\-]{1,24}$/u.test(n) || v !== "R" && !(VO[v] && env.ELEVENLABS_API_KEY)) return new Response("No voice", { status: 404 });
  const k = `say/${v}/${n}`, o = { headers: { ...h, "content-type": "audio/mpeg", "cache-control": "public, max-age=604800" } }, old = await env.AUDIO.get(k, "arrayBuffer");
  if (old) return new Response(old, o);
  if (busy(q, 30) || !await spend(env, v === "R" ? "name" : "el", v === "R" ? 150 : 60)) return new Response("Try later", { status: 503 });
  const t = n[0].toUpperCase() + n.slice(1);
  let b;
  try {
    if (v === "R") b = await aura(env, t + ".");
    else {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VO[v]}?output_format=mp3_44100_64`, { method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json" }, body: JSON.stringify({ text: t + "!", model_id: "eleven_multilingual_v2" }) });
      if (!r.ok) throw 0;
      b = await r.arrayBuffer();
    }
  } catch {
    return new Response("Try later", { status: 503 });
  }
  await env.AUDIO.put(k, b);
  return new Response(b, o);
}
async function desk(q, env, h) {
  const s = (c) => new Response("Nothing to say", { status: c });
  if (+(q.headers.get("content-length") || 0) > 1500) return s(413);
  let d;
  try {
    d = JSON.parse((await q.text()).slice(0, 1500));
  } catch {
    return s(400);
  }
  const n = (x) => Number.isInteger(x) && x >= 0 && x < 250;
  if (!Array.isArray(d?.t) || d.t.length !== 2 || !d.t.every((i) => n(i) && TEAMS[i]) || !Array.isArray(d.s) || d.s.length !== 2 || !d.s.every(n) || !Array.isArray(d.p) || !d.p.length || d.p.length > 2 || !d.p.every((p) => p && /^[\p{L}'\-]{1,24}$/u.test(p.n) && (p.tm === 0 || p.tm === 1) && [p.pts, p.reb, p.ast].every(n))) return s(400);
  if (busy(q, 4) || !await spend(env, "desk", 40)) return s(503);
  const [a, b] = d.t.map((i) => TEAMS[i]), lead = d.s[0] === d.s[1] ? `The game is tied at ${d.s[0]}.` : `The ${d.s[0] > d.s[1] ? a : b} lead the ${d.s[0] > d.s[1] ? b : a} ${Math.max(...d.s)} to ${Math.min(...d.s)}.`, facts = [lead, ...d.p.map((p) => `${p.n} of the ${[a, b][p.tm]} has ${p.pts} points, ${p.reb} rebounds and ${p.ast} assists.`), d.last ? "It is the final period." : ""].join(" ");
  try {
    const r = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", { max_tokens: 60, temperature: 0.8, messages: [{ role: "system", content: "You are a basketball television commentator. Reply with exactly one lively spoken sentence of 10 to 20 words about the game, using only the facts given. Never add numbers, names, records, history or events that are not in the facts. No quotation marks, no emoji." }, { role: "user", content: facts }] });
    const t = String(r.response || "").replace(/["*\n]/g, " ").replace(/\s+/g, " ").trim(), ok = new Set(facts.match(/\d+/g));
    if (t.length < 15 || t.length > 170 || !/[.!?]$/.test(t) || (t.match(/\d+/g) || []).some((x) => !ok.has(x))) return s(503);
    return new Response(await aura(env, t), { headers: { ...h, "content-type": "audio/mpeg", "cache-control": "no-store", "x-line": encodeURIComponent(t) } });
  } catch {
    return s(503);
  }
}
var worker_default = { async fetch(q, env, ctx) {
  const at = new URL(q.url).pathname, sf = { "x-content-type-options": "nosniff" }, same = (q.headers.get("sec-fetch-site") || "") === "same-origin";
  if (at === "/say" && q.method === "GET") return same ? sayName(q, env, new URL(q.url), sf) : new Response("Not allowed", { status: 403 });
  if (at === "/desk" && q.method === "POST") return same ? desk(q, env, sf) : new Response("Not allowed", { status: 403 });
  if (at === "/saves" || at.startsWith("/saves/")) { if (!same) return new Response("Not allowed", { status: 403 }); try { return await saves(q, env, at, busy); } catch (e) { console.error("saves", e?.message); return new Response('{"e":"down"}', { status: 503 }); } }
  if (q.method !== "GET" && q.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  const u = new URL(q.url), p = u.pathname === "/" ? "/index.html" : u.pathname, h = { "x-content-type-options": "nosniff" };
  const bin = Object.hasOwn(X, p) && X[p];
  if (bin || Object.hasOwn(F, p)) {
    const tag = '"' + env.V.id + '"';
    h["content-type"] = T[p.split(".").pop()];
    h["cache-control"] = "no-cache";
    h.etag = tag;
    if ((q.headers.get("if-none-match") || "").includes(env.V.id)) return new Response(null, { status: 304, headers: h });
    if (bin?.[1] && /\bgzip\b/.test(q.headers.get("accept-encoding") || "")) { h["content-encoding"] = "gzip"; h.vary = "accept-encoding"; return new Response(q.method === "HEAD" ? null : bin[0], { headers: h, encodeBody: "manual" }); }
    if (bin?.[1]) return new Response(q.method === "HEAD" ? null : new Response(bin[0]).body.pipeThrough(new DecompressionStream("gzip")), { headers: h });
    return new Response(q.method === "HEAD" ? null : bin ? bin[0] : F[p], { headers: h });
  }
  const m = p.match(/^\/audio\/([a-z][a-z0-9]{0,11}\.mp3)$/);
  if (m) {
    const v = /^\?(\d{1,3})$/.exec(u.search)?.[1], get = (k) => env.AUDIO.get(k, { type: "stream", cacheTtl: 86400 }), b = v && await get(`${m[1]}@${v}`) || await get(m[1]); // "vm.mp3?5" is stored as "vm.mp3@5": a new number is never an old copy
    if (b) return new Response(q.method === "HEAD" ? null : b, { headers: { ...h, "content-type": "audio/mpeg", "cache-control": "public, max-age=86400" } });
  }
  return new Response("Not found", { status: 404 });
} };
export {
  worker_default as default
};
