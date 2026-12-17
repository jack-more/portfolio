// Shared state for the HOTG page: XP, levels, sound, haptics, toasts.
export const LEVELS = [
  { name: 'Rookie', xp: 0, look: 'Outline. Your bloom starts as the drawing.', reward: 'Your bloom and the die-cut patch', img: 'img/rw-rookie.webp', badge: '#9C9384' },
  { name: 'Starter', xp: 500, look: 'Filled. One colour, the house mark.', reward: 'Silicone keychain and enamel pins', img: 'img/rw-starter.webp', badge: '#B3202E' },
  { name: 'All-Star', xp: 2000, look: 'Dual tone. Lighter inside, darker out.', reward: 'The wool cap and the fan pass', img: 'img/rw-allstar.webp', badge: '#7A0E1B' },
  { name: 'Legend', xp: 6000, look: 'Dark ball, light bloom, dark edge.', reward: 'A relic ball and a seat at a live taping', img: 'img/rw-legend.webp', badge: '#121111' },
];
export const SOURCES = [
  ['Check in', 'Every day you open HOTG.', 10], ['Watch live', 'Stay for a full show.', 50],
  ['Ask a legend', 'Send a question to a panel.', 40], ['Question picked', 'Your question asked on air.', 250],
  ['Play trivia', 'Play a live round.', 30], ['Win trivia', 'Top of the weekly board.', 400],
  ['7-day streak', 'A full week of check-ins.', 150], ['Scan a patch', 'Tap the NFC patch on a HOTG piece.', 300],
];
export const SECTIONS = [
  { name: 'Front Row', line: 'Every NBA podcast in one place.', href: '/hotg/shows/', img: '/hotg/img/rooms/2000s.webp', cover: true },
  { name: 'Ball Knowledge', line: "Name today's player in six clues.", href: '/hotg/daily/', img: '/hotg/img/court-letter-blue.webp', cover: true },
  { name: 'Who Said It?', line: "Five real quotes from players' own podcasts. Guess who said it.", href: '/hotg/said/', img: '/hotg/room/img/heads/jackson.webp' },
  { name: "Baron's table", line: 'Baron Davis and his circle at one table, as bobbleheads.', href: '/hotg/room/', img: 'img/head-baron.webp' },
  { name: 'Your Career', line: "Pick an era. Get drafted. Play a whole career against that era's real numbers.", href: '/hotg/career/', img: '/hotg/img/rooms/90s.webp', cover: true },
  { name: 'The eras', line: 'The game the way you followed it: the paper, the magazine, the computer, the phone.', href: '/hotg/eras/', img: '/hotg/img/stage-2000s-desk.webp', cover: true },
  { name: 'Drops', line: 'Numbered. Never restocked. Sold only at the truck.', href: '#drops', img: 'img/truck.webp', cover: true },
  { name: 'HOTG World', line: 'Walk the HOTG world as Baron.', href: '/hotg/world/', img: 'img/world.webp', cover: true },
];

const KEY = 'hotg-page-1';
const q = new URLSearchParams(location.search);
export const S = { xp: 0, popped: Array(8).fill(false), got: {}, sound: true, feel: true, day: '' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (q.has('reset')) Object.assign(S, { xp: 0, popped: Array(8).fill(false), got: {}, day: '' });
if (q.has('xp')) S.xp = +q.get('xp') || 0;
export const LOCKS = q.has('locks');           // preview shows every toy; ?locks turns the level gates on
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

export const levelOf = (xp) => { let l = 0; LEVELS.forEach((L, i) => { if (xp >= L.xp) l = i; }); return l; };
export function progress() {
  const l = levelOf(S.xp), a = LEVELS[l].xp, b = LEVELS[l + 1] ? LEVELS[l + 1].xp : a;
  return { l, a, b, frac: b > a ? (S.xp - a) / (b - a) : 1, petals: b > a ? Math.floor(((S.xp - a) / (b - a)) * 8) : 8 };
}

// ---------- events ----------
const subs = {};
export const on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
export const emit = (ev, d) => (subs[ev] || []).forEach((f) => f(d));

// ---------- XP ----------
// once: a key so the same action only pays once
export function award(n, label, once) {
  if (once) { if (S.got[once]) return false; S.got[once] = 1; }
  const before = levelOf(S.xp); S.xp += n; save();
  xpPill(`+${n} XP · ${label}`);
  emit('xp', { n, label });
  const after = levelOf(S.xp);
  if (after > before) setTimeout(() => emit('level', { from: before, to: after }), 500);
  return true;
}

// ---------- sound ----------
let AC = null, master = null;
export function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const noiseBuf = (len) => { const b = AC.createBuffer(1, Math.max(1, AC.sampleRate * len | 0), AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
function tone(type, f0, f1, dur, peak, at = 0) {
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  env(g, t, 0.005, peak, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(dur, peak, type, freq, q = 1, at = 0) {
  const t = AC.currentTime + at, n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  n.buffer = noiseBuf(dur); f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, 0.002, peak, dur); n.connect(f).connect(g).connect(master); n.start(t);
}
export const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
const ok = () => S.sound && audio();
export const sfx = {
  pop(i, v = 1) { if (!ok()) return; const f = NOTES[i % 8]; tone('sine', f * 0.55, f, 0.26, 0.45 * v); tone('triangle', f * 2, 0, 0.12, 0.08 * v); hiss(0.03, 0.25 * v, 'bandpass', 2400, 1.2); },
  squish() { if (!ok()) return; tone('sine', 240, 150, 0.09, 0.12); },
  tick() { if (!ok()) return; hiss(0.02, 0.32, 'bandpass', 3800, 4); },
  thump(v = 1) { if (!ok()) return; tone('sine', 130, 48, 0.2, 0.9 * v); hiss(0.06, 0.5 * v, 'lowpass', 900); },
  crack(v = 1) { if (!ok()) return; hiss(0.05, 0.7 * v, 'highpass', 2500, 0.7); hiss(0.09, 0.4 * v, 'bandpass', 900, 2, 0.01); tone('sine', 300, 120, 0.06, 0.2 * v); },
  crunch() { if (!ok()) return; for (let i = 0; i < 4; i++) hiss(0.04, 0.35, 'bandpass', 1500 + Math.random() * 2500, 2, i * 0.035); },
  boing(v = 1) { if (!ok()) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.08); o.frequency.exponentialRampToValueAtTime(220, t + 0.5);
    l.frequency.value = 14; lg.gain.value = 40; l.connect(lg).connect(o.frequency); env(g, t, 0.01, 0.3 * v, 0.5); o.connect(g).connect(master); o.start(t); l.start(t); o.stop(t + 0.6); l.stop(t + 0.6); },
  honk() { if (!ok()) return; [[349, 0], [440, 0]].forEach(([f]) => { tone('sawtooth', f, f * 0.98, 0.32, 0.12); tone('square', f * 1.01, 0, 0.3, 0.05); }); [[349], [440]].forEach(([f]) => { tone('sawtooth', f, f * 0.98, 0.42, 0.12, 0.4); }); },
  shine() { if (!ok()) return; [0, 1, 2, 3].forEach((k) => tone('sine', 1568 * Math.pow(1.26, k), 0, 0.25, 0.08, k * 0.06)); },
  rub() { if (!ok()) return; hiss(0.05, 0.06, 'bandpass', 5000, 3); },
  level() { if (!ok()) return; [0, 2, 4, 5, 7].forEach((k, j) => setTimeout(() => sfx.pop(k, 0.9), j * 95)); },
  coin() { if (!ok()) return; tone('square', 988, 0, 0.08, 0.06); tone('square', 1319, 0, 0.25, 0.06, 0.08); },
};

// ---------- haptics: vibrate on Android, the switch-input tick on iOS Safari 18+ ----------
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let sw = null;
if (!('vibrate' in navigator) && isIOS) {
  sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true');
  sw.style.cssText = 'position:fixed;left:-200px;top:0;opacity:0;pointer-events:none';
  const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.appendChild(i); document.body.appendChild(sw);
}
function buzz(p) {
  if (!S.feel) return;
  if ('vibrate' in navigator) { try { navigator.vibrate(p); } catch (e) {} }
  else if (sw) { sw.click(); if (Array.isArray(p) && p.length > 2) setTimeout(() => sw.click(), p[0] + p[1]); }
}
export const H = { tick: () => buzz(5), press: () => buzz(8), pop: () => buzz(16), crack: () => buzz(22), thump: () => buzz([24, 40, 12]), level: () => buzz([18, 60, 18, 60, 30]) };

// ---------- UI bits ----------
let tT = 0;
export function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('on'), 2300); }
function xpPill(t) {
  const el = document.createElement('div'); el.className = 'xp-pill'; el.textContent = t; el.style.marginTop = document.querySelectorAll('.xp-pill').length * 42 + 'px';
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }, 1500);
}
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- card sheet ----------
let sheetAt = 0;
export function openSheet({ title, line, img, cover, href, go, extra }) {
  const im = $('sim'); [...im.querySelectorAll('img')].forEach((x) => x.remove());
  im.style.display = img ? '' : 'none';
  im.style.backgroundImage = img && cover ? `url("${img}")` : '';
  if (img && !cover) { const x = new Image(); x.src = img; x.alt = ''; im.appendChild(x); }
  $('sh').textContent = title; $('sp').textContent = line || '';
  $('sx2').innerHTML = extra || '';
  const g = $('sgo'); g.style.display = href ? '' : 'none'; if (href) { g.href = href; g.textContent = go || `Open ${title}`; }
  $('sheet').classList.add('on'); $('scrim').classList.add('on'); sheetAt = performance.now();
}
export function closeSheet() { $('sheet').classList.remove('on'); $('scrim').classList.remove('on'); emit('sheetclose'); }
export function wireSheet() {
  $('sx').addEventListener('click', closeSheet);
  $('scrim').addEventListener('click', () => { if (performance.now() - sheetAt > 450) closeSheet(); }); // ignore the tap's own follow-up click
  $('sgo').addEventListener('click', (e) => { const h = $('sgo').getAttribute('href'); if (h && h.startsWith('#')) { e.preventDefault(); closeSheet(); document.querySelector(h)?.scrollIntoView({ behavior: 'smooth' }); } });
  let y0 = null; $('sheet').addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
  $('sheet').addEventListener('touchmove', (e) => { if (y0 !== null && e.touches[0].clientY - y0 > 70) { y0 = null; closeSheet(); } }, { passive: true });
}

// daily check-in
export function checkIn() {
  const d = new Date().toISOString().slice(0, 10);
  if (S.day !== d) { S.day = d; save(); setTimeout(() => award(10, 'Check in'), 900); }
}
