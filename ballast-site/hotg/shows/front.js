/* HOTG Front Row. The network (every NBA podcast) -> a show -> its players -> their moments.
   The game: everyone starts in Row E; points move you up; only Row A can ask the hosts.
   Seats and questions are real (Netlify function /api/frontrow); points live in this browser. */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let SHOWS = [], ALL = [], MOM = {}, PLAYERS = {}, filter = 'players', query = '';
const API = '/api/frontrow';

/* ---------- your game state (this browser) ---------- */
const KEY = 'hotg:frontrow:v1';
const ST = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } })();
ST.uid ||= Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
ST.xp ||= 0; ST.watched ||= {}; ST.seats ||= {}; ST.best ||= {}; ST.who ||= {}; ST.days ||= []; ST.pulled ||= {}; ST.draft ||= {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)) } catch {} };
const LV = [['E', 0], ['D', 60], ['C', 160], ['B', 300], ['A', 480]];
const rowOf = xp => LV.filter(l => xp >= l[1]).pop()[0];
const nextLv = xp => LV.find(l => xp < l[1]);
const rowRank = r => 'EDCBA'.indexOf(r);           // E=0 ... A=4
function hud() {
  const r = rowOf(ST.xp), n = nextLv(ST.xp), cur = LV.find(l => l[0] === r)[1];
  $('#hud-row').textContent = r; $('#hud-row').classList.toggle('a', r === 'A');
  $('#hud-b').textContent = `Row ${r} · ${ST.xp} XP`;
  $('#hud-bar').style.width = n ? `${Math.round((ST.xp - cur) / (n[1] - cur) * 100)}%` : '100%';
  $('#hud-s').textContent = n ? `${n[1] - ST.xp} XP to Row ${n[0]}${n[0] === 'A' ? ', the Locker Room front row' : ''}` : 'Front row at The Locker Room. You can call in.';
  $('#ladder').innerHTML = LV.map(([l, x]) => `<span class="${l === 'A' ? 'a ' : ''}${rowRank(l) <= rowRank(r) ? 'on' : ''}">${l}<small>${x} XP</small></span>`).join('');
}
function addXP(n, el) {
  const before = rowOf(ST.xp); ST.xp += n; save(); hud();
  const r = (el && el.getBoundingClientRect) ? el.getBoundingClientRect() : $('#hud').getBoundingClientRect();
  const p = document.createElement('div'); p.className = 'plus'; p.textContent = `+${n}`;
  p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + Math.min(r.height / 2, 40)) + 'px';
  document.body.appendChild(p); setTimeout(() => p.remove(), 1200);
  const after = rowOf(ST.xp);
  if (after !== before) setTimeout(() => {
    $('#lvl-big').innerHTML = `<em>${after}</em>`;
    $('#lvl-p').textContent = after === 'A' ? "You made the front row of The Locker Room. You can call in to the show." : `Row ${after}. Better seats unlocked. ${nextLv(ST.xp) ? `${nextLv(ST.xp)[1] - ST.xp} XP to Row ${nextLv(ST.xp)[0]}.` : ''}`;
    $('#lvlup').classList.add('on'); clearTimeout(addXP.lv); addXP.lv = setTimeout(() => $('#lvlup').classList.remove('on'), 4200);
    if (cur && $('#v2').classList.contains('on')) drawSeats(cur);
  }, 500);
}
$('#lvl-ok').addEventListener('click', () => $('#lvlup').classList.remove('on'));
$('#hud').addEventListener('click', () => $('#how').classList.add('on'));
$('#how-x').addEventListener('click', () => $('#how').classList.remove('on'));
$('#how').addEventListener('click', e => { if (e.target.id === 'how') $('#how').classList.remove('on') });

/* ---------- helpers ---------- */
const ROWS = [['A', 8], ['B', 10], ['C', 12], ['D', 14], ['E', 16]];
const seatLabel = s => s ? `Row ${s[0]}, Seat ${s.slice(1)}` : '';
const hostNames = sh => sh.hosts.map(h => h.name);
const short = n => n.split(' ').filter(w => !/^(jr|sr|ii|iii|iv)\.?$/i.test(w)).slice(-1)[0];
const slug = n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pic = sh => sh.art || sh.yt_avatar;
const art = (sh, cls = '') => pic(sh) ? `<img class="${cls}" src="${esc(pic(sh))}" alt="${esc(sh.name)} artwork" loading="lazy">` : `<div class="ph disp">${esc(sh.name)}</div>`;
const fmtV = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n);
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2200) };
const ICON = {
  yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#ff0033"/><path d="M10 9v6l5.2-3z" fill="#fff"/></svg>',
  ap: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#9933cc"/><circle cx="12" cy="10" r="3" fill="#fff"/><path d="M10.6 14.6h2.8l-.5 5.4h-1.8z" fill="#fff"/></svg>',
  sp: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1db954"/><path d="M6.5 9.4c3.8-1.1 7.6-.8 11 1M7.2 12.5c3-.8 6.1-.5 8.8.9M7.9 15.4c2.4-.6 4.6-.4 6.6.7" stroke="#000" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
};
const links = sh => [sh.youtube && `<a class="lnk" href="${esc(sh.youtube)}" target="_blank" rel="noopener">${ICON.yt}YouTube</a>`,
  sh.apple && `<a class="lnk" href="${esc(sh.apple)}" target="_blank" rel="noopener">${ICON.ap}Apple</a>`,
  sh.spotify && `<a class="lnk" href="${esc(sh.spotify)}" target="_blank" rel="noopener">${ICON.sp}Spotify</a>`].filter(Boolean).join('');
const TODAY = new Date();
const days = s => s.last_episode ? Math.round((TODAY - new Date(s.last_episode + 'T12:00')) / 864e5) : 999;
const md = s => s.last_episode ? new Date(s.last_episode + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

/* ---------- when the next episode drops: from the show's own release history (Eastern time) ---------- */
const etOff = d => { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' }).formatToParts(d).find(x => x.type === 'timeZoneName').value; const m = p.match(/GMT([+-]\d+)/); return m ? +m[1] : -5 };
const etParts = d => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' }).formatToParts(d); const g = t => f.find(x => x.type === t).value; return { y: +g('year'), m: +g('month'), d: +g('day'), wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')) } };
const etAt = (y, m, d, h, mi) => { const guess = new Date(Date.UTC(y, m - 1, d, h, mi)); return new Date(guess - etOff(guess) * 36e5) };
const PYDAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function nextDrop(s, now = new Date()) {
  const c = s.sched; if (!c || s.status !== 'active') return null;
  if (c.days) {
    const js = c.days.map(w => (w + 1) % 7);
    for (let i = 0; i < 9; i++) { const p = etParts(new Date(+now + i * 864e5)); if (!js.includes(p.wd)) continue;
      const t = etAt(p.y, p.m, p.d, c.h, c.m); if (t > now) return t }
  } else if (c.every) { let t = new Date(c.last); const step = c.every * 864e5; while (t <= now) t = new Date(+t + step); return t }
  return null;
}
// the episode a seat is for: the next drop's date, the premiere for the Original, or just "next" for shows without a pattern
const epKey = sh => { if (sh.kind === 'original') return 'premiere'; const t = nextDrop(sh); if (!t) return 'next'; const p = etParts(t); return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}` };
const hm = c => { const h = c.h % 12 || 12; return `${h}${c.m ? ':' + String(c.m).padStart(2, '0') : ''} ${c.h < 12 ? 'AM' : 'PM'} ET` };
function ruleText(s) {
  const c = s.sched; if (!c) return '';
  if (c.days) return c.days.length >= 6 ? `New episodes almost every day, usually around ${hm(c)}` : `Usually drops ${and(c.days.map(w => PYDAY[w]))}, around ${hm(c)}`;
  return `About every ${Math.round(c.every)} days, usually around ${hm(c)}`;
}
const dayName = t => t.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'America/New_York' });
function tickClocks() {
  document.querySelectorAll('[data-to]').forEach(el => {
    let ms = Math.max(0, +el.dataset.to - Date.now()); const d = Math.floor(ms / 864e5); ms -= d * 864e5; const h = Math.floor(ms / 36e5); ms -= h * 36e5; const m = Math.floor(ms / 6e4); const s = Math.floor((ms - m * 6e4) / 1e3);
    const v = [d, h, m, s].map(x => String(x).padStart(2, '0'));
    el.querySelectorAll('b').forEach((b, i) => { if (b.textContent !== v[i]) b.textContent = v[i] });
  });
}
setInterval(tickClocks, 1000);
const digits = t => `<div class="digits" data-to="${+t}" aria-label="Countdown to ${esc(dayName(t))}">${['Days', 'Hrs', 'Min', 'Sec'].map((u, i) => `${i ? '<i>:</i>' : ''}<div><b>00</b><small>${u}</small></div>`).join('')}</div>`;
const when = s => { const t = nextDrop(s); if (s.status === 'hiatus') return 'On a break';
  if (t) return 'Next ep ' + t.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).replace(':00', '') + ' ET';
  return days(s) <= 1 ? 'New this week' : `Last ep ${md(s)}` };

/* ---------- seats: real, shared ---------- */
const api = {
  async get(sh) { try { const r = await fetch(`${API}?show=${sh.id}&ep=${epKey(sh)}&uid=${ST.uid}`); return r.ok ? r.json() : null } catch { return null } },
  async post(body) { try { const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: ST.uid, ...body }) }); return { status: r.status, ...(await r.json()) } } catch { return { status: 0, error: 'offline' } } },
};
let ROOM = { taken: [], mine: null, questions: 0, fans: 0 };

/* ---------- the player overlay ---------- */
function play(m, cap, tall) {
  $('#modal-f').classList.toggle('v916', !!tall);
  const t = m.start != null ? `&start=${m.start}${m.end ? '&end=' + m.end : ''}` : '';
  $('#modal-v').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(m.id)}?autoplay=1&rel=0&modestbranding=1${t}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>`;
  $('#modal-cap').innerHTML = cap || '';
  $('#modal').classList.add('on');
  const k = m.id + (m.start || '');
  if (!ST.watched[k]) { ST.watched[k] = 1; save(); setTimeout(() => addXP(10, $('#modal-x')), 400) }
}
const closeModal = () => { $('#modal').classList.remove('on'); $('#modal-v').innerHTML = '' };
$('#modal-x').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal() });
addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $('#how').classList.remove('on'); $('#lvlup').classList.remove('on') } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]'); if (!b) return;
  const sh = ALL.find(s => s.id === b.dataset.show), st = b.dataset.start;
  const url = `https://www.youtube.com/watch?v=${b.dataset.play}${st ? '&t=' + st + 's' : ''}`;
  play({ id: b.dataset.play, start: st ? +st : null, end: b.dataset.end ? +b.dataset.end : null },
    `<span>${esc(b.dataset.cap || '')}</span><a href="${esc(url)}" target="_blank" rel="noopener">Watch on YouTube ↗</a>`, b.dataset.tall === '1');
});
const momentCard = (m, showId, withShow) => {
  const sh = ALL.find(s => s.id === showId), line = m.quote ? '“' + m.quote + '”' : m.title;
  if (m.clip) return `<button class="clipc" type="button" data-play="${esc(m.id)}" data-start="${m.start}" data-end="${m.end}" data-show="${esc(showId)}" data-cap="${esc(line)}">
    <span class="mo__v"><img src="https://i.ytimg.com/vi/${esc(m.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="mo__play"></span><span class="mo__q">${esc(line)}</span></span>
    <span class="mo__who">${m.by ? '<b>' + esc(m.by) + '</b> · ' : ''}${esc(m.title)}</span></button>`;
  return `<button class="mo" type="button" data-play="${esc(m.id)}" data-tall="1" data-show="${esc(showId)}" data-cap="${esc(line)}">
    <span class="mo__v"><img src="https://i.ytimg.com/vi/${esc(m.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="mo__views">${fmtV(m.views)} views</span><span class="mo__play"></span>
      <span class="mo__q${m.quote ? '' : ' t'}">${esc(line)}</span></span>
    <span class="mo__who">${m.quote ? (m.by ? '<b>' + esc(m.by) + '</b> · ' : '') + esc(m.title) : ''}${withShow && sh ? (m.quote ? ' · ' : '') + esc(sh.name) : ''}</span></button>` };


/* ---------- the bobbleheads (../room/table3d.js): the lobby table, each show's hosts, your front row ---------- */
const BOB0 = { 'Baron Davis': 'baron', 'Stephen Jackson': 'jackson', 'Matt Barnes': 'barnes', 'Jason Richardson': 'jrich', 'Paul Pierce': 'pierce', 'Tony Allen': 'tallen', 'Blake Griffin': 'blake', 'Kevin Garnett': 'kg', 'Gilbert Arenas': 'gil', 'Nick Young': 'nick' };
// everyone with a head gets a bobblehead; bodies.json says which body each new head stands on
let BODYOF = {}, BOB = { ...BOB0 }, KNAME = {}, K2SHOW = { baron: 'locker-room', jrich: 'locker-room' };
function initBobs() {
  for (const [n, k] of Object.entries(BOB0)) KNAME[k] = n;
  for (const s of ALL) for (const h of s.hosts) { if (!h.nba) continue; const k = BOB0[h.name] || (BODYOF[slug(h.name)] && slug(h.name)); if (!k) continue;
    BOB[h.name] = k; KNAME[k] = h.name; if (!K2SHOW[k] || (s.kind === 'players' && ALL.find(x => x.id === K2SHOW[k])?.kind !== 'players')) K2SHOW[k] = s.id }
  K2SHOW.baron = 'locker-room';
}
const ORIG_TABLE = ['jrich', 'jackson', 'baron', 'gil', 'barnes', 'tallen'];
const bobsOf = sh => sh.kind === 'original' ? ORIG_TABLE : sh.hosts.map(h => BOB[h.name]).filter(Boolean).slice(0, 6);
const SEATIDX = { 1: [3], 2: [2, 4], 3: [2, 3, 4], 4: [1, 2, 3, 4], 5: [1, 2, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const headImg = k => `../room/img/h25/${k}.webp`;
let T3mod = null;
const isPhone = () => matchMedia('(max-width:899px)').matches;
async function mountTable(el, lineup, { bench = [], extra = [], seats, onPick, label }) {
  T3mod ||= import('../room/table3d.js?v=1210f');
  const { createTable } = await T3mod;
  let hov = null;
  const T = await createTable(el, { players: [...new Set([...lineup, ...bench, ...extra])].map(k => ({ k, body: BODYOF[k] || k, head: k })), lineup, bench, seats, phone: isPhone(),
    onPick: k => onPick && onPick(k), onHover: k => { hov = k } });
  // name tags over every head on the table, kept on the heads while they bobble and hop
  const layer = el.querySelector('.blabs'), tags = new Map();
  const step = () => {
    if (T.dead) return;
    if (el.offsetParent) {
      const on = new Set(T.seated());
      for (const k of on) { let t = tags.get(k); if (!t) { t = document.createElement('span'); t.className = 'blab'; t.innerHTML = label(k); layer.append(t); tags.set(k, t) }
        const p = T.headTop(k); t.style.left = p.x + 'px'; t.style.top = Math.max(t.offsetHeight + 6, p.y - 6) + 'px'; t.classList.toggle('on', hov === k) }
      for (const [k, t] of tags) if (!on.has(k)) { t.remove(); tags.delete(k) }
      const y2 = el.querySelector('.you2'); if (y2) { const p = T.youScreen(), bar = el.querySelector('.askbar');
        const lim = bar ? el.clientHeight - bar.offsetHeight - 30 - y2.offsetHeight / 2 : el.clientHeight - y2.offsetHeight / 2 - 8;
        y2.style.left = p.x + 'px'; y2.style.top = Math.min(p.y, lim) + 'px' }
      el.onAfterFrame && el.onAfterFrame(T);
    }
    requestAnimationFrame(step);
  };
  step();
  const kill = T.dispose; T.dispose = () => { T.dead = true; layer.innerHTML = ''; kill() };
  return T;
}
// the lobby: six at the table, the rest take turns, until you pick your own panel and ask it something
let LOBBY = null, PANEL = {}, PANELK = null, ASKING = false;
const lobbyLabel = k => { const sh = ALL.find(s => s.id === K2SHOW[k]); return `${esc(short(KNAME[k]))}${sh ? `<small>${esc(sh.name)}</small>` : ''}` };
function lobbyTable(keys) {
  if (LOBBY && !keys) return;
  if (LOBBY && LOBBY !== 'loading') { LOBBY.dispose(); clearInterval(LOBBY.iv) }
  LOBBY = 'loading';
  let seat, bench = [], extra = [];
  if (keys) seat = keys;
  else { const ok = k => k !== 'baron' && K2SHOW[k] && ((FUN[k] || []).length || (PANEL[k] || []).length), pool = [...shuffle(Object.keys(KNAME).filter(k => ok(k) && (FUN[k] || []).length)), ...shuffle(Object.keys(KNAME).filter(k => ok(k) && !(FUN[k] || []).length))];
    seat = pool.slice(0, 5); seat.splice(2, 0, 'baron'); bench = pool.slice(5, 9); extra = pool.slice(9, 18) }
  PANELK = keys || null; drawPanelBar(seat);
  mountTable($('#tbl1'), seat, { bench, extra, seats: keys ? SEATIDX[keys.length] : null, label: lobbyLabel,
    onPick: k => { if (!ASKING) location.hash = '#/' + K2SHOW[k] } }).then(T => {
    LOBBY = T; let busy = false; const wait = [...bench, ...extra];
    $('#tbl1').onAfterFrame = placeBubbles;
    if (!keys) T.iv = setInterval(async () => {
      if (busy || ASKING || CHAT || PANELK || document.hidden || !$('#tbl1').offsetParent || document.activeElement === $('#pq')) return;
      const sat = T.seated().filter(k => k !== 'baron'); if (!wait.length) return;
      const outK = sat[Math.floor(Math.random() * sat.length)], inK = wait.shift(); wait.push(outK);
      busy = true; const s1 = T.spotOf(outK), b1 = T.spotOf(inK); T.at.delete(s1); T.at.delete(b1);
      await Promise.all([T.moveTo(outK, b1 && b1 !== 'off' ? b1 : 'off', .35), new Promise(r => setTimeout(r, 450)).then(() => T.moveTo(inK, s1, 0))]);
      busy = false; drawPanelBar(T.seated());
    }, 4200);
  }).catch(e => { console.warn('table', e); LOBBY = null });
}

/* the panel: their real words (panel.json: lines cut from their own shows, each with the clip it came from) */
const STOPW = new Set('the a an and or but is are was were be been to of in on at for with you your yours i me my we us our it its this that these those what who whats how why when where do does did can could would should will about from have has had he him his she her they them their so just like than then there here if not no yes get got any all some one more most much very really ever never think thought guys guy man know say said tell let'.split(' '));
const qwords = s => (s.toLowerCase().match(/[a-z0-9']+/g) || []).map(w => w.replace(/'s$|'/g, '')).filter(w => w.length > 2 && !STOPW.has(w));
const USED = new Set();
function pickLine(k, q) {
  const L = PANEL[k] || []; if (!L.length) return null;
  const qw = qwords(q); let best = null, bs = -1e9;
  L.forEach((l, i) => {
    const key = k + ':' + i, lw = new Set(qwords(l.line)), tg = l.tags || [];
    let sc = Math.random() * .8 - (USED.has(key) ? 6 : 0);
    for (const w of qw) {
      if (tg.includes(w)) sc += 3; else if (tg.some(t => t.length > 3 && w.length > 3 && (t.startsWith(w.slice(0, 4)) || w.startsWith(t.slice(0, 4))))) sc += 1.5;
      if (lw.has(w)) sc += 1.2; else if ([...lw].some(x => x.length > 4 && w.length > 4 && x.slice(0, 5) === w.slice(0, 5))) sc += .6 }
    if (sc > bs) { bs = sc; best = { ...l, i, key, sc } } });
  return best;
}
let SOUND = (() => { try { return localStorage.getItem('hotg:sound') !== '0' } catch { return true } })(), ACTX = null, AN = null, ABUF = null, AUD = null;
const BUB = { k: null, el: null, q: null };
function placeBubbles(T) {
  const el = $('#tbl1'), b = $('#pbub'), q = $('#pqb');
  if (BUB.k && T.headTop(BUB.k)) { const p = T.headTop(BUB.k), w = b.offsetWidth, x = Math.min(Math.max(p.x, w / 2 + 12), el.clientWidth - w / 2 - 12);
    b.style.left = x + 'px'; b.style.top = Math.max(b.offsetHeight + 10, p.y - 4) + 'px'; b.style.setProperty('--tx', Math.max(-w / 2 + 22, Math.min(w / 2 - 22, p.x - x)) + 'px') }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function sayLine(k, l) {
  const T = LOBBY, b = $('#pbub'), sh = ALL.find(s => s.id === l.show), shn = sh ? sh.name : l.show || '';
  BUB.k = k; T.talk(k, true); T.follow && T.follow(k);
  b.innerHTML = `<b>${esc(short(KNAME[k]))}</b><q>${esc(l.line)}</q>${l.id ? `<a href="https://www.youtube.com/watch?v=${esc(l.id)}${l.start != null ? '&t=' + Math.floor(l.start) + 's' : ''}" target="_blank" rel="noopener">${shn ? esc(shn) : 'Watch'} ↗</a>` : l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${shn ? esc(shn) : 'The episode'} ↗</a>` : shn ? `<a>${esc(shn)}</a>` : ''}`;
  b.classList.add('on'); USED.add(l.key);
  const read = Math.min(9000, Math.max(2600, l.line.split(' ').length * 330));
  if (SOUND && l.v) {
    try {
      ACTX ||= new AudioContext(); if (!AN) { AN = ACTX.createAnalyser(); AN.fftSize = 512; ABUF = new Uint8Array(AN.fftSize); AN.connect(ACTX.destination) }
      await ACTX.resume();
      AUD = new Audio(l.v); const src = ACTX.createMediaElementSource(AUD); src.connect(AN);
      let raf; const meter = () => { AN.getByteTimeDomainData(ABUF); let m = 0; for (const v of ABUF) m = Math.max(m, Math.abs(v - 128)); T.level(k, Math.min(1, m / 70)); raf = requestAnimationFrame(meter) };
      await new Promise(res => { AUD.addEventListener('ended', res, { once: true }); AUD.addEventListener('error', res, { once: true }); AUD.play().then(meter).catch(() => setTimeout(res, read)); setTimeout(res, 20000) });
      cancelAnimationFrame(raf); await sleep(600);
    } catch { await sleep(read) }
  } else await sleep(read);
  T.talk(k, false); b.classList.remove('on'); BUB.k = null; await sleep(350);
}
async function askPanel(q) {
  // the intake: a question sent in for the next episode. Nobody answers it here.
  if (ASKING) return; ASKING = true; $('#pask').disabled = true;
  const qb = $('#pqb'); qb.innerHTML = `<span class="mono">Sending to the show…</span>${esc(q)}`; qb.classList.add('on');
  const r = await api.post({ action: 'submit', show: 'panel', ep: 'next', q, players: LOBBY && LOBBY.seated ? LOBBY.seated() : [] });
  const n = r && r.questions;
  qb.innerHTML = `<span class="mono">${r && r.ok ? 'Submitted for the next episode' : r && r.error === 'limit' ? 'That is your limit for this episode' : 'Could not send, try again'}</span>${esc(q)}${r && r.ok && n ? `<small>#${n} in the pile. If they pick it, you'll hear it on the show.</small>` : ''}`;
  if (r && r.ok) { $('#pq').value = ''; if (!ST.asked) ST.asked = 0; if (ST.asked++ < 10) { save(); setTimeout(() => addXP(5, $('#pask')), 300) } }
  await sleep(4200); qb.classList.remove('on');
  ASKING = false; $('#pask').disabled = false;
}
/* the table between questions: someone says one of his wildest real lines (the Who Said It pool first, then his panel lines) */
let FUN = {}, CHAT = false, AMBIENT = false;   // the table doesn't talk on its own (5 Nov: Baron, brand)
const funLine = k => { const f = FUN[k] || [], pool = f.length ? f : PANEL[k] || []; if (!pool.length) return null;
  const fresh = pool.filter(l => !USED.has(l.key || l.line)), from = fresh.length ? fresh : pool, l = from[Math.floor(Math.random() * from.length)];
  return { ...l, key: l.key || l.line } };
setInterval(async () => {
  const T = LOBBY, el = $('#tbl1'); if (!AMBIENT || CHAT || !T || T === 'loading' || document.hidden || !el || !el.offsetParent || $('#pqb').classList.contains('on')) return;
  const ks = T.seated().filter(k => (FUN[k] || []).length || (PANEL[k] || []).length); if (!ks.length) return;
  CHAT = true; try { const k = ks[Math.floor(Math.random() * ks.length)], l = funLine(k); if (l) await sayLine(k, l) } finally { CHAT = false }
}, 3500);
function drawPanelBar(keys) {
  const box = $('#pheads'); if (!box) return;
  box.innerHTML = keys.map(k => `<img src="${headImg(k)}" alt="${esc(KNAME[k])}" title="${esc(KNAME[k])}">`).join('');
  $('#pwho').textContent = PANELK ? 'Your panel' : 'At the table';
}
function openPicker() {
  const dlg = $('#ppick'), cur = new Set(PANELK || (LOBBY && LOBBY.seated ? LOBBY.seated() : []));
  const ks = Object.keys(KNAME).filter(k => K2SHOW[k] && (PANEL[k] || []).length).sort((a, b) => KNAME[a].split(' ').pop().localeCompare(KNAME[b].split(' ').pop()));
  const draw = () => {
    $('#ppick-n').textContent = `${cur.size} of 6`;
    $('#ppick-go').disabled = !cur.size;
    $('#ppick-g').innerHTML = ks.map(k => { const sh = ALL.find(s => s.id === K2SHOW[k]);
      return `<button type="button" class="pp${cur.has(k) ? ' on' : ''}" data-k="${k}" ${!cur.has(k) && cur.size >= 6 ? 'disabled' : ''}><img src="${headImg(k)}" alt="" loading="lazy"><b>${esc(KNAME[k])}</b><small>${sh ? esc(sh.name) : ''}</small></button>` }).join('') };
  $('#ppick-g').onclick = e => { const b = e.target.closest('.pp'); if (!b) return; const k = b.dataset.k; cur.has(k) ? cur.delete(k) : cur.size < 6 && cur.add(k); draw() };
  $('#ppick-clear').onclick = () => { cur.clear(); draw() };
  $('#ppick-go').onclick = () => { dlg.close(); const keys = [...cur]; try { localStorage.setItem('hotg:panel', JSON.stringify(keys)) } catch {} lobbyTable(keys); $('#pq').focus() };
  draw(); dlg.showModal();
}
function initPanelUI() {
  $('#pchange').onclick = openPicker;
  $('#ppick-x').onclick = () => $('#ppick').close();
  const m = $('#pmute'); const sm = () => { m.setAttribute('aria-pressed', SOUND); m.textContent = SOUND ? 'Sound on' : 'Sound off' }; sm();
  m.onclick = () => { SOUND = !SOUND; try { localStorage.setItem('hotg:sound', SOUND ? '1' : '0') } catch {} if (!SOUND && AUD) AUD.pause(); sm() };
  $('#pbar').onsubmit = e => { e.preventDefault(); const q = $('#pq').value.trim(); if (q) askPanel(q) };
  document.querySelectorAll('.pq-ex').forEach(b => b.onclick = () => { $('#pq').value = b.textContent; $('#pq').focus() });
}
// a show's own table, and the same table seen from your seat
const SHOWT = { tbl2: null, tbl3: null };
async function showTable(id, sh, you) {
  const el = $('#' + id), ks = bobsOf(sh);
  el.hidden = !ks.length;
  const cur = SHOWT[id];
  if (cur && cur.sh === sh.id) { cur.you = you; return }
  if (cur && cur.T) cur.T.dispose();
  SHOWT[id] = null; if (!ks.length) return;
  const rec = SHOWT[id] = { sh: sh.id, T: null, you };
  const T = await mountTable(el, ks, { seats: SEATIDX[ks.length],
    label: k => esc(KNAME[k]), onPick: k => { location.hash = '#/p/' + slug(KNAME[k]) } });
  if (SHOWT[id] !== rec) { T.dispose(); return }
  rec.T = T;
  if (id === 'tbl3') { const pin = $('#youpin'); el.onAfterFrame = T => { if (!rec.you) { pin.hidden = true; return } pin.hidden = false; pin.textContent = 'YOU · ' + rec.you; const p = T.youScreen(); pin.style.left = p.x + 'px'; pin.style.top = Math.min(p.y, el.clientHeight - 24) + 'px' } }
}

function drawAskbar(sh) {
  const orig = sh.kind === 'original';
  $('#askbar').hidden = !orig; $('#tbl2 .you2').hidden = !orig; if (!orig) { $('#askhow').innerHTML = ''; return }
  const hs = bobsOf(sh).map(k => short(KNAME[k])), names = hs.length ? and(sh.kind === 'original' ? ['Baron'] : hs) : and(hostNames(sh).map(short));
  $('#askq').placeholder = `Ask ${names} anything…`; $('#askq').value = ST.draft[sh.id] || '';
  $('#askbar-l').textContent = `Call in · the front row asks ${names} on the show`;
  drawAskHow(sh);
}
function drawAskHow(sh) {
  const d = ST.draft[sh.id], need = LV[4][1] - ST.xp, mine = ST.seats[sh.id] && ST.seats[sh.id].ep === epKey(sh) ? ST.seats[sh.id].seat : null;
  $('#askhow').innerHTML = d ? `<div class="draft">Your question is saved: <b>“${esc(d)}”</b><br>${need > 0 ? `It goes to the table when you make the front row: ${need} XP to go. Play the games below to get there, then take a Row A seat.` : mine && mine[0] === 'A' ? `You're in the front row. <a href="#/${sh.id}/${mine}">Send it from your seat →</a>` : 'You have the points. Take a Row A seat below and send it.'}</div>`
    : `Only the front row gets to ask. Everyone starts in the back (Row E) and plays up: watch moments, win the games, check in daily. You're at ${ST.xp} of ${LV[4][1]} XP.`;
}
$('#askbar').addEventListener('submit', e => {
  e.preventDefault(); const sh = cur, q = $('#askq').value.trim(); if (!sh || q.length < 3) { $('#askq').focus(); return }
  ST.draft[sh.id] = q; save(); drawAskHow(sh);
  const mine = ST.seats[sh.id] && ST.seats[sh.id].ep === epKey(sh) ? ST.seats[sh.id].seat : null;
  if (mine && mine[0] === 'A' && rowOf(ST.xp) === 'A') { location.hash = `#/${sh.id}/${mine}`; return }
  toast(rowOf(ST.xp) === 'A' ? 'Saved. Take a Row A seat to send it.' : `Saved. Make the front row to send it: ${LV[4][1] - ST.xp} XP to go.`);
  $(rowOf(ST.xp) === 'A' ? '#seats' : '#games').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------- up next: the ticket rail ---------- */
const dayWord = t => { const a = etParts(new Date()), b = etParts(t), dd = Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5);
  return dd <= 0 ? 'Today' : dd === 1 ? 'Tomorrow' : t.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }) };
const hmET = t => t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).replace(':00', '');
function drawTix() {
  const up = SHOWS.map(s => [s, nextDrop(s)]).filter(([s, t]) => t && s.status !== 'hiatus').sort((a, b) => a[1] - b[1]).slice(0, 14);
  $('#tix').innerHTML = up.map(([s, t], i) => {
    const mine = ST.seats[s.id] && ST.seats[s.id].ep === epKey(s) ? ST.seats[s.id].seat : null, ks = bobsOf(s);
    const heads = ks.length ? ks.map(k => `<img src="${headImg(k)}" alt="">`).join('') : '';
    return `<a class="tix c${i % 4}${mine ? ' mine' : ''}" href="#/${s.id}">
      <div class="tix__main">${pic(s) ? `<img class="tix__art" src="${esc(pic(s))}" alt="" loading="lazy">` : '<span class="tix__art"></span>'}
        <span class="tix__day">${esc(dayWord(t))} · ${esc(hmET(t))} ET</span>
        <span class="tix__name disp">${esc(s.name)}</span>
        <span class="tix__heads">${heads}<span>${esc(hostNames(s).slice(0, 3).map(short).join(', '))}</span></span>
        <span class="tix__cd" data-cd="${+t}">--:--:--</span></div>
      <div class="tix__stub"><span class="mono">NEXT EP</span><b class="disp">${esc(t.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/New_York' }).toUpperCase())}</b></div></a>` }).join('');
  tickTix();
}
function tickTix() {
  document.querySelectorAll('[data-cd]').forEach(el => { let ms = +el.dataset.cd - Date.now();
    if (ms <= 0) { el.textContent = 'Dropping now'; return }
    const d = Math.floor(ms / 864e5); ms -= d * 864e5; const h = Math.floor(ms / 36e5); ms -= h * 36e5; const m = Math.floor(ms / 6e4), s = Math.floor((ms - m * 6e4) / 1e3);
    el.textContent = (d ? d + 'd ' : '') + [h, m, s].map(x => String(x).padStart(2, '0')).join(':') });
}
setInterval(tickTix, 1000);

/* ---------- 1: the network ---------- */
function drawGrid() {
  const q = query.toLowerCase();
  const list = SHOWS.filter(s => (filter === 'all' || s.kind === filter) && (!q || (s.name + ' ' + hostNames(s).join(' ')).toLowerCase().includes(q)));
  const card = s => { const t = nextDrop(s), hrs = t ? (t - Date.now()) / 36e5 : 99, mine = ST.seats[s.id] && ST.seats[s.id].ep === epKey(s);
    return `<a class="tk" href="#/${s.id}" style="--cut:calc(100% - 58px)">
      <div class="tk__art">${art(s)}${bobsOf(s).length ? `<span class="tk__bob">${bobsOf(s).map(k => `<img src="${headImg(k)}" alt="">`).join('')}</span>` : ''}${mine ? `<span class="tk__live" style="background:var(--ink)">YOUR SEAT ${esc(ST.seats[s.id].seat)}</span>` : hrs < 24 ? `<span class="tk__live">NEXT EP IN ${hrs < 1 ? Math.max(1, Math.round(hrs * 60)) + 'M' : Math.round(hrs) + 'H'}</span>` : ''}</div>
      <div class="tk__body"><span class="tk__name disp">${esc(s.name)}</span><span class="tk__hosts">${esc(hostNames(s).join(', '))}</span></div>
      <div class="tk__stub"><span class="mono">${esc(when(s))}</span><span class="go">See the show</span></div></a>` };
  $('#grid').innerHTML = list.length ? list.map(card).join('') : `<p class="empty">No show matches “${esc(query)}”.</p>`;
}
document.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
  filter = b.dataset.f; document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b)); drawGrid() }));
$('#q').addEventListener('input', e => { query = e.target.value.trim(); if (query && filter !== 'all') { filter = 'all'; document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.f === 'all')) } drawGrid() });

/* ---------- 2: the show ---------- */
let cur = null, picked = null, buddy = null;
function drawShow(sh) {
  document.querySelectorAll('.friend').forEach(x => x.remove());
  const t = nextDrop(sh), orig = sh.kind === 'original';
  const hostChip = h => h.nba && PLAYERS[slug(h.name)] ? `<a class="pchip" href="#/p/${slug(h.name)}">${esc(h.name)}</a>` : `<span class="pchip plain">${esc(h.name)}</span>`;
  $('#showhead').innerHTML = `${pic(sh) ? `<img class="cover" src="${esc(pic(sh))}" alt="${esc(sh.name)} artwork">` : ''}
    <div><a class="back" href="#/">← All shows</a>${orig ? `<span class="mono" style="color:var(--air);display:block;margin-top:8px">HOTG Original · Executive producer Baron Davis</span>` : ''}<h1 class="disp">${esc(sh.name)}</h1>
      <div class="pchips">${sh.hosts.map(hostChip).join('')}</div>
      <div class="links">${links(sh)}</div></div>
    ${t ? `<div class="clock"><span class="mono">Next episode · ${esc(dayName(t))}</span>${digits(t)}<span class="rule">${esc(ruleText(sh))}</span>${sh.youtube ? `<a class="cta" href="${esc(sh.youtube)}" target="_blank" rel="noopener">Watch on YouTube</a>` : ''}</div>`
      : orig ? `<div class="clock"><span class="mono">Premiere · in development</span><span class="rule">No date yet. Reserve a seat for the first episode and you're on the list.</span><a class="cta" href="#seats">Get on the list</a></div>`
      : `<div class="clock"><span class="mono">${sh.status === 'hiatus' ? 'On a break' : 'Next episode'}</span><span class="rule">${sh.status === 'hiatus' ? `No new episode since ${md(sh)}. Check back for the next one.` : `They don't post on a set schedule. Last episode ${md(sh)}.`}</span>${sh.youtube ? `<a class="cta" href="${esc(sh.youtube)}" target="_blank" rel="noopener">Watch on YouTube</a>` : ''}</div>`}`;
  tickClocks();
  const mo = (MOM[sh.id] || []).slice().sort((a, b) => orig ? 0 : (!!b.quote - !!a.quote) || b.views - a.views);
  $('#moments').innerHTML = mo.length ? `<div class="sec__h"><h2 class="disp">${orig ? 'Stories he already told' : 'Best moments'}</h2><p>${orig ? 'Baron and friends on other shows, each cut to the moment. +10 XP for every one you watch.' : `The clips fans watch most on ${esc(sh.name)}'s own channel, with the line that made them. +10 XP each.`}</p></div>
    ${orig ? `<div class="wide">${mo.slice(0, 12).map(m => momentCard(m, sh.id)).join('')}</div>` : `<div class="strip">${mo.slice(0, 15).map(m => momentCard(m, sh.id)).join('')}</div>`}` : '';
  $('#moments').hidden = !mo.length;
  drawGames(sh);
  $('#seats').hidden = !orig; $('#games .callin')?.remove();
  $('#house-h').textContent = orig ? 'Reserve a seat for the premiere' : t ? `Reserve a seat for ${t.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' })}` : 'Reserve a seat';
  $('#house-p').textContent = `You're in Row ${rowOf(ST.xp)}. Earn XP above to unlock the rows closer to the hosts. Only Row A can ask them.`;
  drawSeats(sh); drawPrint(sh);
  if (orig) api.get(sh).then(r => { if (!r || cur !== sh) return; ROOM = r; if (r.mine) { picked = r.mine; ST.seats[sh.id] = { ep: epKey(sh), seat: r.mine }; save() } drawSeats(sh); drawPrint(sh) });
  const hs = sh.hosts.filter(h => h.nba && PLAYERS[slug(h.name)]);
  $('#hosts').innerHTML = hs.length ? `<div class="sec__h"><h2 class="disp">The hosts</h2><p>Their funniest moments on every show, and the highlights from when they played.</p></div>
    <div class="hostgrid">${hs.map(h => { const P = PLAYERS[slug(h.name)], hl = P.highlights[0], n = P.moments.filter(m => m.rel === 'his').length;
      return `<a class="hc" href="#/p/${slug(h.name)}">${hl ? `<img src="https://i.ytimg.com/vi/${esc(hl.id)}/hqdefault.jpg" alt="" loading="lazy">` : '<span></span>'}
        <div><h3 class="disp">${esc(h.name)}</h3><p>${[n ? `${n} moment${n === 1 ? '' : 's'}` : '', P.highlights.length ? `${P.highlights.length} highlight reels` : ''].filter(Boolean).join(' · ')}</p><span class="mono">See his page →</span></div></a>` }).join('')}</div>` : '';
  $('#hosts').hidden = !hs.length;
}
function drawSeats(sh) {
  const cx = 500, cy = -640, R0 = 790, dR = 76, step = 64, svg = [], my = rowRank(rowOf(ST.xp));
  const hs = sh.hosts.slice(0, 6), dw = Math.min(820, 170 + hs.length * 130);
  svg.push(`<rect class="desk" x="${cx - dw / 2}" y="14" width="${dw}" height="78" rx="39"/>`);
  hs.forEach((h, i) => { const x = cx - dw / 2 + dw * (i + .5) / hs.length;
    svg.push(`<circle class="mic" cx="${x}" cy="40" r="8"/><text class="hn" x="${x}" y="76">${esc(short(h.name))}</text>`) });
  ROWS.forEach(([r, n], ri) => {
    const R = R0 + ri * dR, span = n * step / R, locked = rowRank(r) > my;
    if (r === 'A') svg.push(`<text class="tag" x="${cx}" y="${cy + R - 40}">FRONT ROW · ASK THE HOSTS${locked ? ` · ${LV[4][1]} XP` : ''}</text>`);
    for (let i = 0; i < n; i++) {
      const t = -span / 2 + span * (i + .5) / n, x = cx + R * Math.sin(t), y = cy + R * Math.cos(t), id = r + (i + 1), rot = -t * 180 / Math.PI;
      const mine = ROOM.mine === id, taken = !mine && ROOM.taken.includes(id);
      const cls = ['seat', r === 'A' ? 'a' : '', locked && !mine ? 'lock' : '', taken ? 'taken' : '', mine ? 'mine' : '', id === picked && !mine ? 'pick' : '', buddy && near(buddy, id) && !taken ? 'buddy' : ''].filter(Boolean).join(' ');
      svg.push(`<g class="${cls}" tabindex="${locked || taken ? -1 : 0}" role="button" data-seat="${id}" aria-label="${seatLabel(id)}${taken ? ', taken' : locked ? ', locked' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})">
        <rect x="-26" y="-21" width="52" height="42" rx="11"/><text y="5">${mine ? 'YOU' : taken ? '●' : locked ? '🔒' : id}</text></g>`);
    }
    const lt = -span / 2 - 46 / R, lx = cx + R * Math.sin(lt), ly = cy + R * Math.cos(lt);
    svg.push(`<text class="rowl${r === 'A' ? ' a' : ''}" x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}">${r}</text>`);
  });
  $('#chart').innerHTML = svg.join('');
}
const near = (a, b) => a[0] === b[0] ? Math.abs(+a.slice(1) - +b.slice(1)) === 1 : false;
function drawPrint(sh) {
  const p = $('#print');
  if (ROOM.mine && ROOM.mine === picked) {
    p.className = 'print'; p.innerHTML = `<div><span class="mono">Reserved · ${ROOM.fans} in the room</span><div class="row disp">${ROOM.mine[0] === 'A' ? '<em>' + ROOM.mine + '</em>' : ROOM.mine}</div></div><a class="cta" href="#/${sh.id}/${ROOM.mine}">Go to your seat →</a>`; return }
  if (!picked) { p.className = 'print idle'; p.innerHTML = `<span class="mono" style="margin:0">${ROOM.fans ? ROOM.fans + ' in the room · ' : ''}Tap an open seat</span>`; return }
  const front = picked[0] === 'A', t = nextDrop(sh);
  p.className = 'print'; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
  p.innerHTML = `<div><span class="mono">${front ? 'Front row · you can ask' : 'Row ' + picked[0]}${t ? ' · ' + esc(t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/New_York' })) : ''}</span><div class="row disp">${front ? '<em>' + picked + '</em>' : picked}</div></div>
    <button class="cta" type="button" id="reserve">Reserve ${picked} · +40</button>`;
  $('#reserve').addEventListener('click', () => reserve(sh, picked));
}
async function reserve(sh, seat) {
  const btn = $('#reserve'); if (btn) { btn.disabled = true; btn.textContent = 'Reserving…' }
  const r = await api.post({ action: 'reserve', show: sh.id, ep: epKey(sh), seat });
  if (r.ok) {
    ROOM = r; const first = !(ST.seats[sh.id] && ST.seats[sh.id].ep === epKey(sh));
    ST.seats[sh.id] = { ep: epKey(sh), seat }; save();
    if (first) addXP(40, $('#print'));
    location.hash = `#/${sh.id}/${seat}`;
  } else {
    if (r.taken) ROOM = { ...ROOM, ...r };
    toast(r.error === 'taken' ? 'Someone just took that seat. Pick another.' : r.status === 0 ? "Couldn't reach the room. Try again." : 'Something went wrong. Try again.');
    picked = null; drawSeats(sh); drawPrint(sh);
  }
}
$('#chart').addEventListener('click', e => {
  const g = e.target.closest('.seat'); if (!g) return;
  if (g.classList.contains('taken')) return toast('That seat is taken.');
  if (g.classList.contains('lock')) { const r = g.dataset.seat[0], need = LV.find(l => l[0] === r)[1]; return toast(`Row ${r} unlocks at ${need} XP. You have ${ST.xp}. Play the games above to move up.`) }
  if (g.classList.contains('mine')) { location.hash = `#/${cur.id}/${g.dataset.seat}`; return }
  picked = g.dataset.seat; drawSeats(cur); drawPrint(cur);
});
$('#chart').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.seat')) { e.preventDefault(); e.target.closest('.seat').dispatchEvent(new MouseEvent('click', { bubbles: true })) } });

/* ---------- the games: earn your way to the front ---------- */
function drawGames(sh) {
  const wsiOwn = (MOM[sh.id] || []).filter(m => m.quote && m.by);
  const wsiAll = Object.entries(MOM).flatMap(([k, v]) => v.filter(m => m.quote && m.by).map(m => ({ ...m, _show: k })));
  const wsiPool = wsiOwn.length >= 4 && new Set(wsiOwn.map(m => m.by)).size >= 3 ? wsiOwn.map(m => ({ ...m, _show: sh.id })) : wsiAll;
  const host = sh.hosts && sh.hosts[0] ? short(sh.hosts[0].name) : 'them';
  $('#games').innerHTML = `<div class="sec__h"><h2 class="disp">Get on the show</h2><p>Send ${esc(sh.name)} a highlight to react to. Yours, or one from ${esc(host)}'s career.</p></div>
    <div class="games"><div class="gm" id="hlt"></div>${wsiPool.length >= 4 ? `<div class="gm" id="wsi"></div>` : ''}</div>`;
  highlightBox($('#hlt'), sh, host);
  if (wsiPool.length >= 4) whoSaid($('#wsi'), sh, wsiPool, wsiAll);
  $('#games').hidden = false;
}
// Send a highlight: a link to a play (yours, or from the host's career) for the hosts to react to on the next episode.
function highlightBox(box, sh, host) {
  let kind = 'mine';
  const draw = () => {
    box.innerHTML = `<div class="gm__h"><div><span class="mono">For the next episode</span><h3 class="disp">Send a highlight</h3></div></div>
      <form class="hlt" autocomplete="off">
        <div class="hlt__k"><button type="button" data-k="mine" class="${kind === 'mine' ? 'on' : ''}">My own play</button><button type="button" data-k="career" class="${kind === 'career' ? 'on' : ''}">A play from ${esc(host)}'s career</button></div>
        <input name="link" type="url" required placeholder="Paste the clip link (YouTube, TikTok, Instagram, X)" aria-label="Clip link">
        <input name="note" maxlength="140" placeholder="${kind === 'mine' ? 'What should they know? (rec league, 2019, I was 40)' : 'What do you want to ask about it?'}" aria-label="Your note">
        <button class="cta" type="submit">Send it in</button>
        <p class="gm__msg" id="hlt-msg">${kind === 'mine' ? 'Best ones get a reaction on the show.' : `Ask ${esc(host)} what really happened on that play.`}</p>
      </form>`;
    box.querySelectorAll('.hlt__k button').forEach(b => b.onclick = () => { kind = b.dataset.k; draw() });
    box.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const f = e.target, btn = f.querySelector('.cta'), msg = $('#hlt-msg');
      const link = f.link.value.trim(); if (!/^https:\/\//.test(link)) { msg.textContent = 'That needs to be a full https:// link.'; return }
      btn.disabled = true; msg.textContent = 'Sending…';
      const r = await api.post({ action: 'submit', show: sh.id, ep: 'next', kind, link, q: f.note.value.trim() });
      if (r && r.ok) { msg.innerHTML = `<b>Sent.</b> #${r.questions} in the pile for ${esc(sh.name)}. If they react to it, it'll be on the next episode.`; f.reset(); if (!ST.hl) ST.hl = 0; if (ST.hl++ < 5) { save(); addXP(15, btn) } }
      else msg.textContent = r && r.error === 'limit' ? "That's your limit for this episode." : 'Could not send, try again.';
      btn.disabled = false;
    };
  };
  draw();
}
// Who Said It: the line, four names. Then watch him say it.
function whoSaid(box, sh, pool, all) {
  let score = 0, q = null;
  const names = [...new Set(all.map(m => m.by).concat(sh.hosts.map(h => h.name)))];
  const next = () => {
    const fresh = pool.filter(m => !ST.who[m.id]); q = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    const opts = shuffle([q.by, ...shuffle(names.filter(n => n !== q.by)).slice(0, 3)]);
    box.innerHTML = `<div class="gm__h"><div><span class="mono">Game · +25 XP a right answer</span><h3 class="disp">Who said it?</h3></div><span class="gm__score">Score <b>${score}</b></span></div>
      <p class="wq">${esc(q.quote)}</p><div class="opts">${opts.map(o => `<button class="opt" type="button">${esc(o)}</button>`).join('')}</div><div class="gm__msg"></div><div class="gm__act" id="wsi-act"></div>`;
    box.querySelectorAll('.opt').forEach(el => el.addEventListener('click', () => answer(el)));
  };
  const answer = el => {
    const ok = el.textContent === q.by;
    box.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.textContent === q.by) o.classList.add('ok') }); if (!ok) el.classList.add('no');
    if (ok) { score++; if (!ST.who[q.id]) { ST.who[q.id] = 1; save(); addXP(25, el) } else toast('Already counted that one') }
    const showName = (ALL.find(s => s.id === q._show) || sh).name;
    box.querySelector('.gm__msg').innerHTML = ok ? `<b>Right.</b> ${esc(q.by)}, on ${esc(showName)}.` : `It was <b>${esc(q.by)}</b>, on ${esc(showName)}.`;
    $('#wsi-act').innerHTML = `<button class="cta cta--ink" type="button" data-play="${esc(q.id)}" ${q.start != null ? `data-start="${q.start}" data-end="${q.end}"` : 'data-tall="1"'} data-show="${esc(q._show || sh.id)}" data-cap="${esc('“' + q.quote + '”')}">Watch him say it</button><button class="cta" type="button" id="wsi-next">Next quote</button>`;
    $('#wsi-next').addEventListener('click', next);
  };
  next();
}
async function share(text, url) {
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied. Send it to the group chat.') } } catch {}
}

/* ---------- 3: the front row ---------- */
async function drawFront(sh, seat, from) {
  const front = seat[0] === 'A', row = ROWS.find(r => r[0] === seat[0]) || ROWS[0], n = row[1], k = +seat.slice(1), t = nextDrop(sh), orig = sh.kind === 'original';
  const r = await api.get(sh); if (r) ROOM = r;
  // a friend's link: you land next to them
  if (ROOM.mine !== seat) {
    buddy = seat; picked = null;
    if (from && !ST.pulled[from + sh.id]) { ST.pulled[from + sh.id] = 1; save(); setTimeout(() => addXP(25), 600) }
    location.replace(`#/${sh.id}`); setTimeout(() => {
      $('#seats').insertAdjacentHTML('afterbegin', `<div class="friend">Your friend is in ${esc(seatLabel(seat))}. The open seats next to them are outlined in green.</div>`);
      $('#seats').scrollIntoView({ behavior: 'smooth' });
    }, 80);
    return;
  }
  buddy = null;
  const vid = orig ? (MOM['locker-room'] || [])[0] : null;
  $('#screen').innerHTML = sh.uploads
    ? `<iframe class="screen" src="https://www.youtube-nocookie.com/embed/videoseries?list=${esc('UULF' + sh.uploads.slice(2))}&rel=0&modestbranding=1" title="${esc(sh.name)}, latest episodes" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : vid ? `<iframe class="screen" src="https://www.youtube-nocookie.com/embed/${esc(vid.id)}?start=${vid.start}&end=${vid.end}&rel=0&modestbranding=1" title="${esc(vid.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : `<div class="screen-ph" style="${pic(sh) ? `background-image:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.75)),url('${esc(pic(sh))}')` : ''}"><div><div class="disp" style="font-size:44px">${esc(sh.name)}</div><div class="links" style="justify-content:center;margin-top:14px">${links(sh)}</div></div></div>`;
  $('#onair').textContent = orig ? 'While you wait · a story he already told' : t ? 'While you wait · latest episodes' : 'Latest episodes';
  $('#crowd-l').textContent = `Row ${seat[0]}${front ? ' · the front row' : ''} · ${ROOM.fans} in the room`;
  $('#rowA').innerHTML = Array.from({ length: Math.min(n, 10) }, (_, i) => { const s = Math.max(0, Math.min(n - 10, k - 5)) + i + 1, id = seat[0] + s; return `<b class="${s === k ? 'you' : ''}" style="${s !== k && ROOM.taken.includes(id) ? 'background:#6c655a;color:#2b2621' : ''}">${id}</b>` }).join('');
  const day = orig ? 'the premiere' : t ? t.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }) : 'the next episode';
  const link = `${location.origin}${location.pathname}#/${sh.id}/${seat}/f/${ST.uid}`;
  const canAsk = front && rowOf(ST.xp) === 'A';
  $('#side3').innerHTML = `
    <div class="mini">${art(sh)}<div><span class="mono">${esc(sh.name)} · reserved</span><div class="row disp">${front ? '<em>Front row</em> ' : ''}${seat}</div></div></div>
    ${t ? `<div class="clock"><span class="mono">Doors open · ${esc(dayName(t))}</span>${digits(t)}<span class="rule">${esc(ruleText(sh))}</span></div>` : ''}
    ${canAsk ? `<form class="box" id="ask"><h3>Ask ${esc(and(hostNames(sh).map(short)))}</h3>
      <p>Your question goes in the front-row stack for ${esc(day)}. ${ROOM.questions ? `${ROOM.questions} in the stack so far.` : 'Be the first in the stack.'}</p>
      <textarea id="aq" required maxlength="280" placeholder="What do you want to ask them?"></textarea>
      <button class="cta" type="submit">Ask the hosts</button><span class="sent" id="sent" hidden></span></form>`
    : `<div class="box"><h3>${front ? 'Front row, almost.' : `You're in Row ${seat[0]}.`}</h3><p>${front ? `Asking unlocks at Row A: ${LV[4][1]} XP. You have ${ST.xp}.` : `Only the front row can ask the hosts. You're at ${ST.xp} XP; Row A is ${LV[4][1]}.`} Play the games on the show page to move up.</p><a class="cta" href="#/${sh.id}">Earn XP</a></div>`}
    <div class="box"><h3>Pull up with your friends</h3><p>Send your seat. They land next to you and get +25 XP for pulling up.</p>
      <button class="cta cta--ink" type="button" id="share">Send your seat</button></div>`;
  tickClocks();
  if ($('#aq') && ST.draft[sh.id]) $('#aq').value = ST.draft[sh.id];
  const ask = $('#ask'); if (ask) ask.addEventListener('submit', async e => {
    e.preventDefault(); const q = $('#aq').value.trim(); if (!q) return; const s = $('#sent');
    const res = await api.post({ action: 'ask', show: sh.id, ep: epKey(sh), q });
    s.hidden = false;
    if (res.ok) { delete ST.draft[sh.id]; save() }
    s.textContent = res.ok ? `In the stack for ${day}. You're #${res.questions}.` : res.error === 'limit' ? 'Three questions per episode. Save one for next time.' : res.error === 'front row only' ? 'Reserve a front-row seat first.' : "Couldn't send it. Try again.";
    if (res.ok) $('#aq').value = '';
  });
  $('#share').addEventListener('click', () => share(`I got ${front ? 'front row' : 'seat ' + seat} for ${sh.name}${orig ? '' : t ? ' ' + day : ''}. Pull up next to me:`, link));
}

/* ---------- the player page: his moments, what they say about him, his highlights ---------- */
function drawPlayer(k) {
  const P = PLAYERS[k];
  const shows = P.shows.map(id => ALL.find(s => s.id === id)).filter(Boolean);
  const sorted = P.moments.slice().sort((a, b) => (b.views || 0) - (a.views || 0) || (b.strength || 0) - (a.strength || 0));
  const his = sorted.filter(m => m.rel === 'his'), about = sorted.filter(m => m.rel === 'about');
  const qs = sorted.filter(m => m.quote && m.by === P.name).slice(0, 6);
  const nx = shows.map(s => [s, nextDrop(s)]).filter(x => x[1]).sort((a, b) => a[1] - b[1])[0];
  const row = (title, sub, list) => list.length ? `<div class="sec"><div class="sec__h"><h2 class="disp">${title}</h2><p>${sub}</p></div>
      <div class="strip">${list.slice(0, 16).map(m => momentCard(m, m.show, true)).join('')}</div></div>` : '';
  $('#player').innerHTML = `<div class="showhead"><div style="grid-column:span 2"><a class="back" href="javascript:history.back()">← Back</a><h1 class="disp">${esc(P.name)}</h1>
      <div class="pchips">${shows.map(s => `<a class="pchip" href="#/${s.id}">${esc(s.name)}</a>`).join('')}</div></div>
    ${nx ? `<div class="clock"><span class="mono">Catch him next · ${esc(nx[0].name)} · ${esc(dayName(nx[1]))}</span>${digits(nx[1])}<a class="cta" href="#/${nx[0].id}">See the show</a></div>` : ''}</div>
    ${qs.length ? `<div class="sec"><div class="sec__h"><h2 class="disp">Quotes</h2><p>His words, word for word from the clips. Tap to watch him say it. +10 XP each.</p></div>
      <div class="quotes">${qs.map(m => `<button class="qt" type="button" data-play="${esc(m.id)}" ${m.clip ? `data-start="${m.start}" data-end="${m.end}"` : 'data-tall="1"'} data-show="${esc(m.show)}" data-cap="${esc('“' + m.quote + '”')}"><q>${esc(m.quote)}</q><span>${esc((ALL.find(s => s.id === m.show) || {}).name || '')}${m.views ? ' · ' + fmtV(m.views) + ' views' : ''}</span></button>`).join('')}</div></div>` : ''}
    ${row('His moments', 'Clips from his own shows and clips where he does the talking. Most watched first.', his)}
    ${row('Talked about', 'Clips on other shows where he comes up.', about)}
    ${P.highlights.length ? `<div class="sec"><div class="sec__h"><h2 class="disp">Highlights</h2><p>From when he played.</p></div>
      <div class="hl">${P.highlights.map(v => `<button class="hlv" type="button" data-play="${esc(v.id)}" data-cap="${esc(v.title)}"><span><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy"><span class="mo__play"></span></span><b>${esc(v.title)}</b><small>${esc(v.channel || '')} · ${fmtV(v.views)} views</small></button>`).join('')}</div></div>` : ''}`;
  tickClocks();
}

/* ---------- routing: #/ · #/show · #/show/A3 · #/show/A3/f/<friend> · #/p/player ---------- */
function setStep(step) {
  document.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === 'v' + step));
  document.querySelectorAll('#steps li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('done', step !== 4 && s < step); li.classList.toggle('now', s === (step === 4 ? 1 : step)) });
}
function route() {
  const [, id, a, b, c] = location.hash.replace(/^#/, '').split('/');
  if (location.hash === '#seats') return;
  closeModal();
  if (id === 'p' && PLAYERS[a]) { setStep(4); document.title = `${PLAYERS[a].name} · HOTG Front Row`; drawPlayer(a); scrollTo(0, 0); return }
  const sh = ALL.find(s => s.id === id);
  $('#s2').href = sh ? `#/${sh.id}` : '#/';
  if (!sh) { setStep(1); document.title = 'Front Row · every NBA podcast · HOTG'; drawGrid(); drawTix(); lobbyTable(LOBBY ? null : (() => { try { const k = JSON.parse(localStorage.getItem('hotg:panel')); return Array.isArray(k) && k.length && k.every(x => (PANEL[x] || []).length || (FUN[x] || []).length) ? k : null } catch { return null } })()); scrollTo(0, 0); return }
  if (cur !== sh) { picked = null; ROOM = { taken: [], mine: null, questions: 0, fans: 0 } }
  cur = sh;
  if (/^[A-E]\d{1,2}$/.test(a || '') && sh.kind !== 'original') { location.replace('#/' + sh.id); return }
  if (/^[A-E]\d{1,2}$/.test(a || '')) { setStep(3); document.title = `${a[0] === 'A' ? 'Front row' : a} · ${sh.name} · HOTG`; scrollTo(0, 0); showTable('tbl3', sh, a); drawFront(sh, a, b === 'f' ? c : null); return }
  setStep(2); document.title = `${sh.name} · HOTG`; drawShow(sh); showTable('tbl2', sh); drawAskbar(sh);
  const cw = $('#chartwrap'); if (cw.scrollWidth > cw.clientWidth) cw.scrollLeft = (cw.scrollWidth - cw.clientWidth) / 2;
  if (!buddy) scrollTo(0, 0);
}
addEventListener('hashchange', route);
document.addEventListener('click', e => { const a = e.target.closest('a[href="#seats"]'); if (!a) return; e.preventDefault(); $('#seats').scrollIntoView({ behavior: 'smooth', block: 'start' }) });

Promise.all(['shows.json', 'moments.json', 'players.json', '../room/img/h25/bodies.json', 'panel.json?v=1104k', '../said/said.json?v=1105q'].map(f => fetch(f).then(r => r.ok ? r.json() : {}).catch(() => ({})))).then(([d, m, p, bo, pa, sd]) => {
  BODYOF = bo || {}; PANEL = pa || {}; FUN = {};
  // Front Row stays on brand: no roast-pool lines at the table, and nothing about women, sex, drugs, money flexing or fights
  const OFF = /\b(baddie|baddies|female|females|girl|girls|chick|chicks|shorty|wife|ex|strip|stripper|sex|smoke|weed|high|drunk|hennessy|henny|liquor|beer|booze|ass|shit|fuck|damn|hell|bitch|punch|slap|fight|gun|kill|money|bread|rich|broke|naked)\b/i;
  for (const k in PANEL) PANEL[k] = PANEL[k].filter(l => !OFF.test(l.line));
  MOM = m || {}; PLAYERS = p || {};
  ALL = d.filter(s => s.kind === 'original' || (s.status !== 'ended' && (s.youtube || s.apple || s.spotify)));
  // the wall: the next episode to drop comes first, shows on a break last; the Original has its own banner
  SHOWS = ALL.filter(s => s.kind !== 'original');
  initBobs(); initPanelUI();
  const key = s => { const t = nextDrop(s); return s.status === 'hiatus' ? 9e15 : t ? +t : 8e15 + days(s) };
  SHOWS.sort((a, b) => key(a) - key(b));
  const np = SHOWS.filter(s => s.kind === 'players').length, nm = SHOWS.filter(s => s.kind === 'media').length;
  $('#n-players').textContent = np; $('#n-media').textContent = nm;
  if ($('#count')) $('#count').textContent = `${np} shows hosted by NBA players, plus ${nm} from NBA media. When every one drops, who's on it, and the best of each.`;
  // daily check-in
  const today = new Date().toISOString().slice(0, 10);
  hud();
  if (!ST.days.includes(today)) { ST.days.push(today); ST.days = ST.days.slice(-60); save(); setTimeout(() => { addXP(30); toast(ST.days.length > 1 ? `Daily check-in. Day ${ST.days.length}.` : 'Welcome in. Here are your first points.') }, 900) }
  route();
});
