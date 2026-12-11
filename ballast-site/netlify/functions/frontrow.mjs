// ballast.la/hotg/shows (Front Row) backend: seats, and the questions fans send in for the shows.
// Store "hotg-frontrow" in Netlify Blobs:
//   seats/<show>/<ep>          { seat: uid }
//   q/<show>/<ep>/<time>-<rnd> one question { show, ep, kind, q, link, players, seat, uid, at }
//   n/<show>/<ep>/<uid>        how many questions that fan has sent for that episode
// Reading every question (GET ?list=1) needs the same admin key as ballast.la/admin.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, createHash } from "node:crypto";

const KEY_SHA256 = "8cdd6b0f4e2e3fc21514cfc5d4e9d264167e57e08a99a90714c4acabac204f88";
const same = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const isAdmin = req => { const k = req.headers.get("x-admin-key") || "", pw = process.env.ADMIN_PASSWORD || "";
  return createHash("sha256").update(k).digest("hex") === KEY_SHA256 || (pw && same(k, pw)); };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });

const ID = /^[A-Za-z0-9._-]{1,48}$/, SEAT = /^[A-Z][0-9]{1,3}$/;
const LIMIT = 3;   // questions per fan per episode
const clean = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
const store = () => getStore({ name: "hotg-frontrow", consistency: "strong" });

async function room(st, show, ep, uid) {
  const seats = (await st.get(`seats/${show}/${ep}`, { type: "json" })) || {};
  const { blobs } = await st.list({ prefix: `q/${show}/${ep}/` });
  const mine = Object.keys(seats).find(s => seats[s] === uid) || null;
  return { taken: Object.keys(seats), mine, questions: blobs.length, fans: new Set(Object.values(seats)).size, seats };
}

export default async (req) => {
  const st = store(), url = new URL(req.url);

  if (req.method === "GET") {
    if (url.searchParams.get("list")) {
      if (!isAdmin(req)) return json({ error: "unauthorized" }, 401);
      const { blobs } = await st.list({ prefix: "q/" });
      const qs = (await Promise.all(blobs.map(b => st.get(b.key, { type: "json" }).then(v => v && { id: b.key, ...v })))).filter(Boolean);
      qs.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      return json({ questions: qs });
    }
    const show = url.searchParams.get("show") || "", ep = url.searchParams.get("ep") || "", uid = url.searchParams.get("uid") || "";
    if (!ID.test(show) || !ID.test(ep)) return json({ error: "bad show" }, 400);
    const r = await room(st, show, ep, uid); delete r.seats;
    return json(r);
  }

  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const show = String(b.show || ""), ep = String(b.ep || ""), uid = String(b.uid || "");
  if (!ID.test(show) || !ID.test(ep) || !ID.test(uid)) return json({ error: "bad request" }, 400);

  if (b.action === "reserve") {
    const seat = String(b.seat || "");
    if (!SEAT.test(seat)) return json({ error: "bad seat" }, 400);
    const key = `seats/${show}/${ep}`, seats = (await st.get(key, { type: "json" })) || {};
    if (seats[seat] && seats[seat] !== uid) return json({ error: "taken", taken: Object.keys(seats) }, 409);
    for (const s of Object.keys(seats)) if (seats[s] === uid) delete seats[s];   // one seat per fan
    seats[seat] = uid;
    await st.setJSON(key, seats);
    const r = await room(st, show, ep, uid); delete r.seats;
    return json({ ok: true, ...r });
  }

  if (b.action === "submit" || b.action === "ask") {
    const q = clean(b.q, 280), link = clean(b.link, 400), kind = ["mine", "career"].includes(b.kind) ? b.kind : (b.action === "ask" ? "ask" : "question");
    if (link && !/^https:\/\/\S+$/.test(link)) return json({ error: "bad link" }, 400);
    if (!link && q.length < 4) return json({ error: "bad question" }, 400);
    let seat = null;
    if (b.action === "ask") {   // asking the hosts is for the front row (row A) only
      const r = await room(st, show, ep, uid);
      if (!r.mine || r.mine[0] !== "A") return json({ error: "front row only" }, 403);
      seat = r.mine;
    }
    const nk = `n/${show}/${ep}/${uid}`, n = (await st.get(nk, { type: "json" })) || 0;
    if (n >= LIMIT) return json({ error: "limit" }, 429);
    const players = Array.isArray(b.players) ? b.players.slice(0, 12).map(p => clean(p, 48)).filter(Boolean) : [];
    await st.setJSON(`q/${show}/${ep}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      { show, ep, kind, q, link, players, seat, uid, at: new Date().toISOString() });
    await st.setJSON(nk, n + 1);
    const { blobs } = await st.list({ prefix: `q/${show}/${ep}/` });
    return json({ ok: true, questions: blobs.length });
  }

  return json({ error: "bad action" }, 400);
};

export const config = { path: "/api/frontrow" };
