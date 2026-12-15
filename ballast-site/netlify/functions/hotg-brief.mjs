// ballast.la/hotg/brief: Baron's answers on the HOTG brief (3-on-3 contacts, Reels, player invites, Lockers awards).
// Store "hotg-brief" in Netlify Blobs: a/<time>-<rnd> one saved answer { part, data, at }.
// Reading the answers (GET ?list=1) needs the same admin key as ballast.la/admin.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";

const KEY_SHA256 = "8cdd6b0f4e2e3fc21514cfc5d4e9d264167e57e08a99a90714c4acabac204f88";
const same = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const isAdmin = req => { const k = req.headers.get("x-admin-key") || "", pw = process.env.ADMIN_PASSWORD || "";
  return createHash("sha256").update(k).digest("hex") === KEY_SHA256 || (pw && same(k, pw)); };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const PARTS = new Set(["voice", "court", "reels", "players", "brands", "lockers"]);

export default async (req) => {
  const st = getStore({ name: "hotg-brief", consistency: "strong" });
  if (req.method === "GET") {
    if (!isAdmin(req)) return json({ error: "unauthorized" }, 401);
    const { blobs } = await st.list({ prefix: "a/" });
    const all = (await Promise.all(blobs.map(b => st.get(b.key, { type: "json" })))).filter(Boolean);
    all.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return json({ answers: all });
  }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const part = String(b.part || "");
  const data = b.data && typeof b.data === "object" ? b.data : null;
  const raw = JSON.stringify(data || {});
  if (!PARTS.has(part) || !data || raw.length > 20000) return json({ error: "bad answer" }, 400);
  await st.setJSON(`a/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, { part, data, at: new Date().toISOString() });
  return json({ ok: true });
};

export const config = { path: "/api/hotg-brief" };
