// HOTG home: sound, haptics and progress, shared by every section.
// Progress is the bloom: two petals per section. One fills when you open the section, one when you use its piece.
export const SEC = {
  'front-row': { n: 'Front Row', c: '#B3202E', d: '#6E141D', l: '#FBE3E1' },
  'reels': { n: 'Reels', c: '#17963F', d: '#0B5A25', l: '#DDF3E3' },
  'archive': { n: 'Archive', c: '#2E3FB0', d: '#1A2670', l: '#E3E7FA' },
  'on-court': { n: 'On Court', c: '#F2A51A', d: '#8F5A00', l: '#FDF0D2' },
};
export const ORDER = Object.keys(SEC);
export const ROOT = new URL('../../', import.meta.url).href; // the site root, in the artifact and on ballast.la
export const url = (p) => new URL(p, ROOT).href;

const KEY = 'hotg-home-1';
export const S = { xp: 0, got: {}, sound: true, feel: true, pet: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (new URLSearchParams(location.search).has('reset')) Object.assign(S, { xp: 0, got: {}, pet: {} });
ORDER.forEach((k) => { if (!S.pet[k]) S.pet[k] = [0, 0]; });
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const subs = {};
export const on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
export const emit = (ev, d) => (subs[ev] || []).forEach((f) => f(d));

// ---------- sound ----------
let AC = null, master = null;
export function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.6; master.connect(AC.destination); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
addEventListener('pointerdown', audio, { once: true, capture: true });
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const noise = (len) => { const b = AC.createBuffer(1, Math.max(1, AC.sampleRate * len | 0), AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
function tone(type, f0, f1, dur, peak, at = 0) {
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  env(g, t, 0.005, peak, dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(dur, peak, type, freq, q = 1, at = 0) {
  const t = AC.currentTime + at, n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  n.buffer = noise(dur); f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, 0.002, peak, dur); n.connect(f).connect(g).connect(master); n.start(t);
}
const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
const ok = () => S.sound && AC && AC.state === 'running';
export const sfx = {
  pop(i = 0, v = 1) { if (!ok()) return; const f = NOTES[i % 8]; tone('sine', f * 0.55, f, 0.26, 0.42 * v); tone('triangle', f * 2, 0, 0.12, 0.07 * v); hiss(0.03, 0.22 * v, 'bandpass', 2400, 1.2); },
  squish() { if (!ok()) return; tone('sine', 240, 150, 0.09, 0.12); },
  tick(v = 1) { if (!ok()) return; hiss(0.018, 0.28 * v, 'bandpass', 3800, 4); },
  clack() { if (!ok()) return; hiss(0.012, 0.16, 'bandpass', 2600, 6); tone('square', 1800, 0, 0.012, 0.015); },
  key() { if (!ok()) return; tone('sine', 190, 90, 0.07, 0.35); hiss(0.02, 0.2, 'bandpass', 1800, 2); },
  thump(v = 1) { if (!ok()) return; tone('sine', 130, 48, 0.2, 0.85 * v); hiss(0.06, 0.45 * v, 'lowpass', 900); },
  boing(v = 1) { if (!ok()) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.08); o.frequency.exponentialRampToValueAtTime(220, t + 0.5);
    l.frequency.value = 14; lg.gain.value = 40; l.connect(lg).connect(o.frequency); env(g, t, 0.01, 0.28 * v, 0.5); o.connect(g).connect(master); o.start(t); l.start(t); o.stop(t + 0.6); l.stop(t + 0.6); },
  paper(open = true) { if (!ok()) return; const n = open ? 7 : 4; for (let i = 0; i < n; i++) hiss(0.05 + Math.random() * 0.05, 0.1 + Math.random() * 0.12, 'bandpass', 1400 + Math.random() * 2600, 1.4, i * (open ? 0.055 : 0.04)); hiss(0.03, 0.3, 'highpass', 3000, 0.8, n * (open ? 0.055 : 0.04)); },
  beep() { if (!ok()) return; tone('square', 1568, 0, 0.09, 0.05); tone('square', 2093, 0, 0.16, 0.05, 0.1); },
  coin() { if (!ok()) return; tone('square', 988, 0, 0.08, 0.05); tone('square', 1319, 0, 0.25, 0.05, 0.08); },
  swoosh() { if (!ok()) return; hiss(0.22, 0.12, 'bandpass', 900, 0.8); },
  level() { if (!ok()) return; [0, 2, 4, 5, 7].forEach((k, j) => setTimeout(() => sfx.pop(k, 0.85), j * 95)); },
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
  else if (sw) { sw.click(); if (Array.isArray(p)) { let t = 0; for (let k = 1; k < p.length; k += 2) { t += p[k - 1] + p[k]; setTimeout(() => sw.click(), t); } } }
}
export const H = {
  tick: () => buzz(5), press: () => buzz(9), pop: () => buzz(16), thump: () => buzz([24, 40, 12]),
  paper: () => buzz([6, 40, 6, 40, 6, 60, 14]), beep: () => buzz([10, 50, 22]), level: () => buzz([18, 60, 18, 60, 30]),
};

// ---------- XP and petals ----------
export const LEVELS = [['Rookie', 0], ['Starter', 500], ['All-Star', 2000], ['Legend', 6000]];
export const levelOf = (xp) => { let l = 0; LEVELS.forEach(([, x], i) => { if (xp >= x) l = i; }); return l; };
export function award(n, label, once) {
  if (once) { if (S.got[once]) return false; S.got[once] = 1; }
  const before = levelOf(S.xp); S.xp += n; save(); pill(`+${n} XP · ${label}`); emit('xp');
  if (levelOf(S.xp) > before) setTimeout(() => emit('level', levelOf(S.xp)), 500);
  return true;
}
export const filled = () => ORDER.reduce((a, k) => a + S.pet[k][0] + S.pet[k][1], 0);
// k 0: opened the section. k 1: used its piece.
export function petal(sec, k, label) {
  if (!SEC[sec] || S.pet[sec][k]) return false;
  S.pet[sec][k] = 1; save(); emit('petal', { sec, k });
  award(k ? 60 : 25, label || `Opened ${SEC[sec].n}`);
  if (filled() === 8) setTimeout(() => { emit('fullbloom'); award(100, 'Full bloom', 'fullbloom'); }, 900);
  return true;
}
function pill(t) {
  const el = document.createElement('div'); el.className = 'xp'; el.textContent = t;
  el.style.marginTop = document.querySelectorAll('.xp').length * 40 + 'px';
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 400); }, 1700);
}

// ---------- buttons: every key, tile and tab gets a press you can feel ----------
export function wireButtons(root = document) {
  root.querySelectorAll('.hk,.ul,.oc2__tabs button,.srch button,.ask button,.fl').forEach((b) => {
    if (b.dataset.felt) return; b.dataset.felt = 1;
    const tile = b.classList.contains('fl');
    b.addEventListener('pointerdown', () => { H.press(); tile ? sfx.clack() : sfx.key(); });
    if (tile) b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') sfx.clack(); });
  });
}

// ---------- the 2D bloom, drawn from the locked mark's outlines, for the nav and the fan card ----------
let OUT = null;
export async function outline() { if (!OUT) OUT = await (await fetch(url('hotg/bloom/bloom3d.json'))).json(); return OUT; }
export function petalSec(pts) { // which section a petal belongs to, by where it points (SVG y is down)
  let x = 0, y = 0; pts.forEach(([a, b]) => { x += a; y += b; });
  const a = Math.atan2(y, x) * 180 / Math.PI;
  return a < -45 && a >= -135 ? 'front-row' : a >= -45 && a < 45 ? 'reels' : a >= 45 && a < 135 ? 'archive' : 'on-court';
}
export async function bloomSVG(el) {
  const d = await outline(), per = {};
  const paths = d.petals.map((p) => { const pts = p.parts[0].outer, sec = petalSec(pts), k = per[sec] = (per[sec] ?? -1) + 1;
    return `<path data-s="${sec}" data-k="${k}" d="M${pts.map(([a, b]) => `${a.toFixed(3)} ${b.toFixed(3)}`).join('L')}Z"/>`; }).join('');
  el.innerHTML = `<svg viewBox="-1 -1 2 2" aria-hidden="true"><g class="bs__p">${paths}</g><circle class="bs__b" r="${d.ball_r.toFixed(3)}"/></svg>`;
  const paint = () => el.querySelectorAll('path').forEach((p) => { const s = p.dataset.s, f = S.pet[s][+p.dataset.k]; p.style.fill = f ? SEC[s].c : '#fff'; p.style.stroke = f ? SEC[s].d : SEC[s].c; });
  paint(); on('petal', ({ sec }) => { paint(); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
  return paint;
}
