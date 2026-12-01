// ballast.la/hotg-game "Ask a legend": stores fan questions for the HOTG team to pick from. Nothing is shown back to other fans.
// Store "hotg-asks": one key per question, q/<legend>/<time>-<random>.
import { getStore } from "@netlify/blobs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const to = String(b.to || "");
  const q = String(b.q || "").replace(/\s+/g, " ").trim();
  const name = String(b.name || "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 16);
  if (!/^[A-Za-z]{2,40}$/.test(to) || q.length < 8 || q.length > 280) return json({ error: "bad question" }, 400);
  const store = getStore({ name: "hotg-asks", consistency: "strong" });
  const key = `q/${to}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await store.setJSON(key, { to, q, name, at: new Date().toISOString() });
  return json({ ok: true });
};

export const config = { path: "/api/hotg-ask" };
