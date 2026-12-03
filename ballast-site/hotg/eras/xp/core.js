// Shared by the desktop (desk.js) and the flip phone (phone.js): today's game, the matchup, the archive, the locker, the drop, the paths.
// Storage keys match hotg/era.js ('hotg:bk:<n>', 'hotg:mu:<n>') so progress is shared with the other pages.
window.XP = (() => {
  const D = window.HOTG, ROSTER = window.HOTG_ROSTER || {}, ASK = window.HOTG_ASK;
  const who = ROSTER['2000s'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('hotg:' + k); return v ? JSON.parse(v) : d } catch { return d } },
    set(k, v) { try { localStorage.setItem('hotg:' + k, typeof v === 'string' ? v : JSON.stringify(v)) } catch {} },
  };

  /* ---------- the day (same rule as era.js; ?day=N overrides for testing) ---------- */
  const now = new Date(), [sy, sm, sd] = D.start.split('-').map(Number);
  let day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(sy, sm - 1, sd)) / 864e5);
  const qd = new URLSearchParams(location.search).get('day'); if (qd !== null && !isNaN(+qd)) day = +qd - 1;
  day = Math.max(0, day);
  const pz = D.puzzles[day % D.puzzles.length], no = 'No. ' + String(day + 1).padStart(3, '0');
  const mu = D.matchups[day % D.matchups.length];
  const dateLong = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  /* ---------- Ball Knowledge ---------- */
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  const MAX = pz.clues.length, bkKey = 'bk:' + (day + 1);
  const bk = {
    st: store.get(bkKey, { g: [], done: false, won: false }),
    open() { return this.st.done ? MAX : Math.min(this.st.g.length + 1, MAX) },
    left() { return MAX - this.st.g.length },
    misses() { return this.st.g.filter(g => norm(g) !== norm(pz.name)) },
    guess(name) {
      const st = this.st;
      if (st.done || !name || st.g.some(g => norm(g) === norm(name))) return false;
      st.g.push(name);
      if (norm(name) === norm(pz.name)) { st.done = true; st.won = true } else if (st.g.length >= MAX) st.done = true;
      store.set(bkKey, st); return true;
    },
    suggest(q, n = 8) {
      q = norm(q); if (!q) return [];
      const tried = new Set(this.st.g.map(norm)), a = [], b = [];
      for (const p of D.pool) { const m = norm(p); if (tried.has(m)) continue; if (m.startsWith(q) || m.split(' ').some(w => w.startsWith(q))) a.push(p); else if (m.includes(q)) b.push(p) }
      return a.concat(b).slice(0, n);
    },
    squares() { return this.st.g.map(g => norm(g) === norm(pz.name) ? '🏀' : '⬛').join('') },
    share() {
      const url = new URL('../?era=2000s', location.href).href;
      return `History of the Game · Ball Knowledge ${no}\n${this.squares()} ${this.st.won ? this.st.g.length : 'X'}/${MAX}\n${url}`;
    },
  };
  const copy = async txt => {
    try { await navigator.clipboard.writeText(txt); return true } catch {}
    try { const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok } catch { return false }
  };

  /* ---------- Matchup (vote kept on this device only; no totals are shown because there are none) ---------- */
  const muKey = 'mu:' + (day + 1);
  const vote = { get: () => store.get(muKey, null), set: i => store.set(muKey, i) };
  const STATS = [['ppg', 'Points'], ['apg', 'Assists'], ['rpg', 'Rebounds'], ['spg', 'Steals']];

  /* ---------- Archive ---------- */
  const tapes = [
    { k: 'moments', t: 'Moments', items: D.moments.map(m => ({ yt: m.yt, title: m.title, sub: m.when, note: m.note, channel: m.channel, src: m.src, yt_title: m.yt_title })) },
    { k: 'talk', t: 'Baron on podcasts', items: D.talk.map(m => ({ yt: m.yt, title: m.what, sub: m.channel, channel: m.channel, yt_title: m.yt_title })) },
    { k: 'edits', t: 'Fan edits', items: D.edits.map(m => ({ yt: m.yt, title: m.what, sub: m.channel, channel: m.channel, yt_title: m.yt_title })) },
  ];
  const allTapes = tapes.flatMap(g => g.items.map(it => Object.assign({ group: g.t }, it)));
  const embed = (id, auto = true) => `https://www.youtube-nocookie.com/embed/${id}?${auto ? 'autoplay=1&' : ''}rel=0&playsinline=1&modestbranding=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  /* ---------- Locker (Baron) ---------- */
  const B = D.baron;
  const pad = (s, n) => (s + ' '.repeat(n)).slice(0, Math.max(n, s.length + 1));
  const files = {
    'About Baron.txt': [
      'Baron Davis', '',
      pad('Born:', 14) + B.born, pad('Height:', 14) + B.height, pad('High school:', 14) + B.high_school,
      pad('College:', 14) + B.college, pad('Draft:', 14) + B.draft, pad('Numbers:', 14) + B.numbers, '',
      'Career, per game', ...Object.entries(B.line).filter(([k]) => k !== 'Games').map(([k, v]) => pad(k, 14) + v),
      pad('Games', 14) + B.line.Games, '',
      'Source: ' + D.snapshot, B.src].join('\r\n'),
    'The road.txt': ['The road', '', ...B.road.map(r => pad(r.team, 24) + pad(r.years, 16) + (r.note || '')), '', 'Source: ' + D.snapshot, B.src].join('\r\n'),
    'Honours.txt': ['Honours', '', ...(B.honours || []).map(h => '- ' + h), '', 'Source: ' + D.snapshot, B.src].join('\r\n'),
  };
  const photos = [
    { name: 'Warriors 5.jpg', src: '../../img/baron-warriors.webp', w: 1400, h: 922 },
    { name: 'Warriors 5 (cutout).png', src: '../../img/baron-cut.webp', w: 717, h: 837 },
  ];

  /* ---------- Drops ---------- */
  const INKS = [['black', 'Black'], ['gold', 'Gold'], ['red', 'Red'], ['royal', 'Royal'], ['white', 'White']].map(([k, t]) => ({ k, t, src: `../../img/ball-${k}.webp` }));

  /* ---------- Paths (copy from era.js PATHS) + Join ---------- */
  const PATHS = {
    fan: { t: 'Fan', role: 'Fan', s: 'Play, vote, collect.', d: 'For everybody who loves the game. A new game every day, a vote on who gets invited next, and first look at every drop.' },
    hooper: { t: 'Hooper', role: 'Player', s: 'For retired players.', d: 'For retired players. Claim your locker, put bounties on your moments, react to the best edits, and build a channel that belongs to you.' },
    editor: { t: 'Editor', role: 'Editor', s: 'Cut the moments.', d: 'For the cutters. Pick up bounties, cut the moments, and get your name on the work when the player posts it.' },
  };
  const contactOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || (v.replace(/\D/g, '').length >= 10 && /^[\d\s()+.-]+$/.test(v));

  /* ---------- Ask ---------- */
  const askSent = () => ASK.sent(who.first);
  const askNote = () => who.pick ? ASK.pickNote : '';

  // inside the eras frame, [ and ] still step through the eras (the frame listens on its own document)
  document.addEventListener('keydown', e => {
    if ((e.key !== '[' && e.key !== ']') || (e.target.closest && e.target.closest('input, textarea, [contenteditable="true"]')) || window.parent === window) return;
    try { window.parent.document.body.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, bubbles: true })) } catch {}
  });

  return { D, who, ASK, esc, store, day, no, pz, mu, dateLong, now, MAX, bk, copy, vote, STATS, tapes, allTapes, embed, thumb, B, files, photos, INKS, PATHS, contactOk, askSent, askNote, norm };
})();
