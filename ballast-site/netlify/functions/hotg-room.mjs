// ballast.la/hotg-game online rooms: two players, one game. Each value lives under its own key so the two phones never overwrite each other.
// Store "hotg-rooms": <CODE>/meta {seed, created, names}, <CODE>/l0 and /l1 (lineups: role -> legend id), <CODE>/c<quarter>-<player> (that coach's call).
import { getStore } from "@netlify/blobs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ";
const ROLES = ["PS", "SS", "PP", "PD", "GG"];
const cleanName = n => String(n || "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 16) || "Coach";
const okCode = c => typeof c === "string" && /^[A-Z]{4}$/.test(c);

export default async (req) => {
  const store = getStore({ name: "hotg-rooms", consistency: "strong" });
  const url = new URL(req.url);
  if (req.method === "GET") {
    const code = (url.searchParams.get("code") || "").toUpperCase();
    if (!okCode(code)) return json({ error: "bad code" }, 400);
    const meta = await store.get(`${code}/meta`, { type: "json" });
    if (!meta) return json({ error: "no such game" }, 404);
    const { blobs } = await store.list({ prefix: `${code}/` });
    const out = { meta, l0: null, l1: null, calls: {} };
    await Promise.all(blobs.map(async ({ key }) => {
      const k = key.slice(5);
      if (k === "l0" || k === "l1") out[k] = await store.get(key, { type: "json" });
      else if (/^c\d+-[01]$/.test(k)) out.calls[k.slice(1)] = Number(await store.get(key));
    }));
    return json(out);
  }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  if (b.op === "create") {
    let code = "";
    for (let tries = 0; tries < 8; tries++) {
      code = Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join("");
      if (!(await store.get(`${code}/meta`))) break;
    }
    const meta = { seed: Math.floor(Math.random() * 2 ** 31), created: Date.now(), names: [cleanName(b.name), null] };
    await store.setJSON(`${code}/meta`, meta);
    return json({ code, meta });
  }
  const code = String(b.code || "").toUpperCase();
  if (!okCode(code)) return json({ error: "bad code" }, 400);
  const meta = await store.get(`${code}/meta`, { type: "json" });
  if (!meta) return json({ error: "no such game" }, 404);

  if (b.op === "join") {
    if (meta.names[1]) return json({ error: "full", meta }, 409);
    meta.names[1] = cleanName(b.name);
    await store.setJSON(`${code}/meta`, meta);
    return json({ code, meta });
  }
  const p = b.p === 1 ? 1 : b.p === 0 ? 0 : -1;
  if (p < 0) return json({ error: "bad player" }, 400);
  if (b.op === "lineup") {
    const L = b.lineup;
    if (!L || typeof L !== "object" || !ROLES.every(r => typeof L[r] === "string" && /^[A-Za-z0-9]{2,40}$/.test(L[r]))) return json({ error: "bad lineup" }, 400);
    await store.setJSON(`${code}/l${p}`, Object.fromEntries(ROLES.map(r => [r, L[r]])));
    return json({ ok: true });
  }
  if (b.op === "call") {
    const q = Number(b.q), k = Number(b.k);
    if (!Number.isInteger(q) || q < 1 || q > 12 || ![0, 1, 2].includes(k)) return json({ error: "bad call" }, 400);
    await store.set(`${code}/c${q}-${p}`, String(k));
    return json({ ok: true });
  }
  return json({ error: "bad op" }, 400);
};

export const config = { path: "/api/hotg-room" };
