// Wires the page: status, shelf, toys, Today's Reels, Lockers, Levels, Drops, Join.
import { S, save, LEVELS, SOURCES, progress, on, emit, award, sfx, H, audio, toast, openSheet, closeSheet, wireSheet, checkIn, $, esc, LOCKS } from './core.js';
import { makeBloom } from './bloom.js';
import * as T from './toys.js';

wireSheet();
const reels = await (await fetch('reels.json')).json();
S.seen = S.seen || {};

// ---------- sound / feel toggles ----------
function toggle(btn, k) { btn.setAttribute('aria-pressed', String(S[k])); btn.addEventListener('click', () => { audio(); S[k] = !S[k]; btn.setAttribute('aria-pressed', String(S[k])); save(); if (S[k]) { k === 'feel' ? H.pop() : sfx.pop(4); } }); }
toggle($('snd'), 'sound'); toggle($('feel'), 'feel');

// ---------- status ----------
function renderStatus() {
  const p = progress(), L = LEVELS[p.l], N = LEVELS[p.l + 1];
  document.documentElement.style.setProperty('--lvl', L.badge);
  $('lvl').textContent = L.name;
  $('nx').textContent = N ? `${S.xp.toLocaleString()} / ${N.xp.toLocaleString()} XP` : `${S.xp.toLocaleString()} XP · Top level`;
  [...$('pips').children].forEach((e, i) => e.classList.toggle('on', i < p.petals));
  $('next').style.visibility = N ? 'visible' : 'hidden'; if (N) $('nextimg').src = N.img;
  // levels section
  $('xpfill').style.width = `${Math.min(100, (S.xp / LEVELS[3].xp) * 100)}%`;
  $('xpnow').textContent = `${L.name} · ${S.xp.toLocaleString()} XP`;
  $('xpnext').textContent = N ? `${(N.xp - S.xp).toLocaleString()} XP to ${N.name}` : 'Legend';
  [...$('levelGrid').children].forEach((c, i) => { c.classList.toggle('cur', i === p.l); c.classList.toggle('locked', i > p.l); c.querySelector('.lk2').textContent = i <= p.l ? 'Unlocked' : `${(LEVELS[i].xp - S.xp).toLocaleString()} XP to go`; });
  $('codes').innerHTML = (S.barCodes || []).map((c) => `<span>${c}</span>`).join('');
  renderShelf();
}
$('next').addEventListener('click', () => document.getElementById('levels').scrollIntoView({ behavior: 'smooth' }));

// ---------- levels + sources ----------
$('levelGrid').innerHTML = LEVELS.map((L) => `<div class="lv-c"><div class="im"><img src="${L.img}" alt="" loading="lazy"></div><div class="k"><span class="dot" style="background:${L.badge}"></span><b>${L.name}</b><span class="xp">${L.xp.toLocaleString()} XP</span></div><p>${esc(L.reward)}</p><div class="lk2"></div></div>`).join('');
$('sources').innerHTML = SOURCES.map(([t, d, n]) => `<div class="src"><b>+${n}</b><div>${esc(t)}</div><small>${esc(d)}</small></div>`).join('');

// ---------- toys ----------
const SHELF = [
  { id: 'bloom', label: 'Bloom', img: 'img/mark.webp', lvl: 0 },
  { id: 'baron', label: 'Baron', img: 'img/head-baron.webp', lvl: 0 },
  { id: 'bar', label: 'Bloom Bar', img: 'img/bar-green.webp', lvl: 1 },
  { id: 'awards', label: "Baron's awards", img: 'img/award-allstar.webp', lvl: 2 },
  { id: 'sign', label: 'Street sign', img: 'img/blade-baron.webp', lvl: 2 },
  { id: 'truck', label: 'The truck', img: 'img/truck.webp', lvl: 3 },
];
const box = $('toybox'), canvas = $('c');
const bloom = await makeBloom(canvas);
const made = {};
let current = 'bloom';
function useToy(id) {
  if (id === current) return;
  if (current !== 'bloom') made[current].hide(); else { bloom.setActive(false); canvas.style.display = 'none'; }
  current = id;
  if (id === 'bloom') { canvas.style.display = ''; bloom.setActive(true); }
  else {
    if (!made[id]) made[id] = ({ baron: () => T.baron(box, reels), bar: () => T.bloomBar(box), awards: () => T.awards(box), sign: () => T.sign(box), truck: () => T.truck(box) })[id]();
    made[id].show();
  }
  renderShelf();
}
function renderShelf(fresh) {
  const sh = $('shelf'), lvl = progress().l; sh.innerHTML = '';
  SHELF.forEach((t) => {
    const locked = LOCKS && t.lvl > lvl;
    const b = document.createElement('button'); b.className = 'toy' + (locked ? ' lock' : '') + (t.id === current ? ' cur' : '') + (fresh === t.lvl && t.lvl ? ' new' : '');
    b.setAttribute('aria-label', locked ? `${t.label}. ${LEVELS[t.lvl].name} unlocks this.` : t.label);
    b.innerHTML = `<img src="${t.img}" alt="">${t.lvl ? `<span class="lv">${LEVELS[t.lvl].name}</span>` : ''}`;
    b.addEventListener('click', () => {
      audio();
      if (locked) { b.classList.remove('wob'); void b.offsetWidth; b.classList.add('wob'); H.press(); sfx.squish(); toast(`${LEVELS[t.lvl].name} unlocks ${t.label}.`); return; }
      sfx.pop(SHELF.indexOf(t) + 1, 0.6); H.press(); useToy(t.id);
      document.querySelector('.stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    sh.appendChild(b);
  });
}

// ---------- Today ----------
$('reels').innerHTML = reels.map((r) => `<button class="reel${S.seen[r.id] ? ' seen' : ''}" data-id="${r.id}"><div class="pv"><img src="${r.poster}" alt="" loading="lazy"><span class="pl"><svg viewBox="0 0 16 16"><path d="M3 1.5v13L14 8z"/></svg></span><span class="ok">Watched</span></div><div class="rt">${esc(r.title)}</div><div class="rp">${esc(r.player)} · ${esc(r.show)}</div></button>`).join('');
$('reels').addEventListener('click', (e) => { const b = e.target.closest('.reel'); if (b) play(b.dataset.id); });

// ---------- Reel player ----------
const pv = $('pv'); let playing = -1;
function play(id) {
  audio(); const i = reels.findIndex((r) => r.id === id); if (i < 0) return; playing = i; const r = reels[i];
  closeSheet(); pv.src = r.video; pv.poster = r.poster; $('pt').textContent = r.title;
  $('pm').textContent = `${r.player} · ${r.show} · "${r.ep}" · ${r.date}`;
  $('player').classList.add('on'); pv.play().catch(() => {});
}
on('playReel', play);
pv.addEventListener('timeupdate', () => {
  if (playing < 0 || !pv.duration) return; const r = reels[playing];
  if (pv.currentTime / pv.duration > 0.6 && !S.seen[r.id]) { S.seen[r.id] = 1; save(); award(50, `Watched ${r.player.split(' ').pop()}`, 'reel-' + r.id); document.querySelector(`.reel[data-id="${r.id}"]`)?.classList.add('seen'); }
});
pv.addEventListener('ended', () => next());
function next() { play(reels[(playing + 1) % reels.length].id); }
function stopPlayer() { pv.pause(); $('player').classList.remove('on'); playing = -1; }
$('pclose').addEventListener('click', stopPlayer); $('pnext').addEventListener('click', next);
$('player').addEventListener('click', (e) => { if (e.target === $('player')) stopPlayer(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { stopPlayer(); closeSheet(); } });

// ---------- Lockers ----------
const PLAYERS = [
  { name: 'Baron Davis', head: 'baron', open: true },
  { name: 'Vince Carter', head: 'vince-carter' }, { name: "Shaquille O'Neal", head: 'shaquille-o-neal' },
  { name: 'Isaiah Thomas', head: 'isaiah-thomas' }, { name: 'Iman Shumpert', head: 'iman-shumpert' },
  { name: 'Vernon Maxwell' }, { name: 'Marques Johnson' }, { name: 'Markieff Morris' }, { name: 'Byron Scott' }, { name: 'Lionel Hollins' },
  { name: 'Stephen Jackson', head: 'jackson' }, { name: 'Matt Barnes', head: 'barnes' }, { name: 'Jalen Brunson', head: 'jalen-brunson' }, { name: 'Blake Griffin', head: 'blake' },
];
const storiesOf = (n) => reels.filter((r) => r.player === n);
const headSrc = (p) => (p.name === 'Baron Davis' ? 'img/head-baron.webp' : `/hotg/room/img/h25/${p.head}.webp`);
const initials = (n) => n.split(' ').map((w) => w[0]).join('').slice(0, 2);
$('lockerGrid').innerHTML = PLAYERS.map((p, i) => { const n = storiesOf(p.name).length;
  return `<button class="lk" data-i="${i}"><span class="st2${p.open ? ' open' : ''}">${p.open ? 'Open' : 'Not open yet'}</span><div class="ph">${p.head ? `<img src="${headSrc(p)}" alt="" loading="lazy">` : `<span>${initials(p.name)}</span>`}</div><b>${esc(p.name)}</b><small>${n ? `${n} ${n === 1 ? 'story' : 'stories'} on HOTG` : 'No stories yet'}</small></button>`; }).join('');
$('lockerGrid').addEventListener('click', (e) => {
  const b = e.target.closest('.lk'); if (!b) return; audio(); sfx.pop(+b.dataset.i % 8, 0.6); H.press();
  const p = PLAYERS[+b.dataset.i], st = storiesOf(p.name);
  award(15, `Visited ${p.name.split(' ').pop()}'s locker`, 'lk-' + p.name);
  const list = st.length ? `<div class="rl">${st.map((r) => `<button data-reel="${r.id}"><img src="${r.poster}" alt="">${esc(r.title)}</button>`).join('')}</div>` : '';
  openSheet({ title: p.open ? `${p.name}'s locker` : p.name, line: p.open ? 'Locker open. His moments, his story, his drops. Rewards he gives fans land in their lockers.' : 'Locker not open yet. His stories show here as they are made.', img: p.head ? headSrc(p) : '', extra: list,
    href: p.open ? '/hotg/room/' : '', go: "Open Baron's table" });
});
$('sheet').addEventListener('click', (e) => { const b = e.target.closest('[data-reel]'); if (b) play(b.dataset.reel); });

// ---------- Join ----------
$('roles').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; [...$('roles').children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); sfx.tick(); H.tick(); });
$('jf').addEventListener('submit', (e) => { e.preventDefault(); audio(); const v = $('jf').querySelector('input').value.trim(); if (!v) return; sfx.coin(); H.pop(); award(50, 'Joined', 'join'); toast('Preview only. Nothing was sent.'); });

// ---------- XP + levels ----------
on('xp', () => renderStatus());
on('level', ({ to }) => { renderShelf(to); toast(`${LEVELS[to].name}. ${LEVELS[to].reward}.`); });
renderStatus();
checkIn();
window.__hotg = { S, award, useToy, play, bloom, emit };
