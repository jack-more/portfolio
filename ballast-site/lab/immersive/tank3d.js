/* Fishtank hero. A glass tank a third full of clear tropical freshwater, standing in front of palms, bushes and a hot sky.
   Click or tap and one of Ballast's things (a 4Runner, Jordans, a Starbucks cup, a basketball...) drops in from above:
   it splashes, sends a wave across the surface, trails bubbles, then sinks to the sand or bobs on top.
   Layers: the world outside (painted, out of focus, swaying), the tank's sand, rocks and plants (painted, under water),
   the items (three.js, rendered on their own), then one pass that lays water over the bottom third: waterline, surface,
   refraction, tint, caustics, light shafts, and a lens flare off the sun.
   No WebGL2 or reduced motion: the still image stays. World: camera looks down -z, y up, the still water surface is y = 0. */
import * as THREE from 'three';
import { GLTFLoader } from '/hero/vendor/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from '/hero/vendor/jsm/environments/RoomEnvironment.js';

const BASE = '/hero/koi/';
const FOV = 34, CAMZ = 7, Z0 = 1;                       // tank runs from z = -Z0 (back glass) to z = Z0 (front glass)
const WL = .655;                                         // the front waterline, as a fraction down the pane
const S = 2 * Math.tan(FOV / 2 * Math.PI / 180);
const CAMH = (WL - .5) * (CAMZ - Z0) * S;                // camera height above the water
const DEPTH = (1.03 - .5) * (CAMZ - Z0) * S - CAMH;      // floor at y = -DEPTH (the front of the sand sits just below the pane)
const rowOf = (y, z) => .5 - (y - CAMH) / ((CAMZ - z) * S);   // pane row (0 top, 1 bottom) of a world point
const SANDV = rowOf(-DEPTH, -Z0);                        // where the sand meets the back glass
const G = 7, NW = 96, STILL = /[?&]still\b/.test(location.search);

const ITEMS = [
  { glb: 'item-4runner.glb', size: .9 },
  { img: 'obj-basketball-eq', size: .3, sphere: true, equirect: true, rough: .75, float: .45 },
  { glb: 'item-jordan.glb', size: .45, sink: .6 },
  { glb: 'item-cup.glb', size: .3, float: .4, lie: true },
  { img: 'obj-bill', size: .4, depth: .004, curl: .1, rough: .9, shower: 6, float: .5 },
  { glb: 'item-lgg2.glb', size: .3, env: .2 },
  { glb: 'item-coffee.glb', size: .32 },
  { img: 'obj-btc', size: .3, depth: .02, rough: .45, shower: 4 },
  { img: 'obj-eth', size: .3, depth: .02, rough: .45, shower: 4 },
  { glb: 'item-m3.glb', size: .95 },
  { glb: 'item-hint.glb', size: .32, float: .5, lie: true },
  { glb: 'item-samba.glb', size: .45, sink: .6 },
  { glb: 'item-vial.glb', size: .22, shower: 3 },
  { img: 'obj-dalgona', size: .28, depth: .022, rough: .5 },
  { img: 'obj-baseball', size: .2, sphere: true, rough: .65, float: .55 },
];

const scene0 = document.getElementById('scene');
const still = scene0 && scene0.querySelector('.scene__bg');
const idle = (fn, t = 1500) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: t }) : setTimeout(fn, 200));
if (scene0 && still && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const go = () => idle(boot, 2000);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}

// ---------------- painting: seeded, so every visit (and every resize) paints the same garden
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return c; };
const CANBLUR = (() => { const x = mk(2, 2).getContext('2d'); x.filter = 'blur(2px)'; return x.filter === 'blur(2px)'; })();
const PAD = 40;
// paint(x) draws into a canvas with PAD spare pixels on every side, so blurring never fades the edges
function layer(w, h, r, paint) {
  const c = mk(w + PAD * 2, h + PAD * 2), x = c.getContext('2d'); x.translate(PAD, PAD); paint(x);
  const out = mk(w, h), o = out.getContext('2d');
  if (r > 0 && CANBLUR) { o.filter = `blur(${r}px)`; o.drawImage(c, -PAD, -PAD); return out; }
  if (r > 0) { const k = Math.max(1, r / 1.3), s = mk(c.width / k, c.height / k); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    o.imageSmoothingQuality = 'high'; o.drawImage(s, -PAD, -PAD, c.width, c.height); return out; }
  o.drawImage(c, -PAD, -PAD); return out;
}
const mixHex = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

function paintSky(w, h) {
  const R = rng(7);
  return layer(w, h, Math.max(2, w / 200), x => {
    const g = x.createLinearGradient(0, -PAD, 0, h);
    g.addColorStop(0, '#0f55d4'); g.addColorStop(.3, '#2c8bf0'); g.addColorStop(.5, '#7cc3fb'); g.addColorStop(.62, '#cdeaff'); g.addColorStop(1, '#e8f5ff');
    x.fillStyle = g; x.fillRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
    x.fillStyle = 'rgba(255,255,255,.35)';                                       // a few high wisps
    for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(R() * w, h * (.2 + R() * .22), w * (.08 + R() * .12), h * (.008 + R() * .012), -.05, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(110,160,150,.55)';                                       // a hazy far ridge
    x.beginPath(); x.moveTo(-PAD, h);
    for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(-PAD + u * (w + PAD * 2), h * (.47 - .05 * Math.sin(u * 5.2 + 1) - .03 * Math.sin(u * 13))); }
    x.lineTo(w + PAD, h); x.closePath(); x.fill();
  });
}

function palm(x, R, bx, by, tx, ty, len, dark, light) {
  // trunk: a curve from the bushes to the crown, thick at the foot
  for (let i = 0; i < 24; i++) {
    const t0 = i / 24, t1 = (i + 1) / 24, P = t => [bx + (tx - bx) * t + Math.sin(t * Math.PI) * (tx - bx) * .35, by + (ty - by) * t];
    const [a, b] = [P(t0), P(t1)]; x.strokeStyle = i % 3 ? '#6e5c45' : '#56473a'; x.lineWidth = len * (.09 - .045 * t0); x.lineCap = 'round';
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
  }
  const n = 11;
  for (let k = 0; k < n; k++) {
    const ang = -Math.PI * (k / (n - 1)) * 1.15 + .08 + (R() - .5) * .2, L = len * (.75 + R() * .35), droop = .55 + R() * .5;
    const ex = tx + Math.cos(ang) * L, ey = ty + Math.sin(ang) * L * .55 + L * droop * .6;
    const cx = tx + Math.cos(ang) * L * .55, cy = ty + Math.sin(ang) * L * .7;
    const at = t => [(1 - t) * (1 - t) * tx + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * cy + t * t * ey];
    x.strokeStyle = dark; x.lineWidth = len * .025; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke();
    for (let t = .08; t < 1; t += .045) {                                       // leaflets either side, hanging
      const [px, py] = at(t), [qx, qy] = at(Math.min(1, t + .02)), dx = qx - px, dy = qy - py, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d, ll = len * .28 * (1 - t * .7);
      for (const s of [-1, 1]) {
        x.strokeStyle = R() < .3 ? light : dark; x.lineWidth = len * .022;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + nx * s * ll * .6 + dx / d * ll * .3, py + ny * s * ll * .6 + ll * .2, px + nx * s * ll * .8 + dx / d * ll * .5, py + ny * s * ll * .5 + ll * .55); x.stroke();
      }
    }
  }
}

function paintFoliage(w, h) {
  const R = rng(11), u = Math.min(w, h * 1.4) / 400;                           // 1 at a ~400 px wide half-res pane
  const far = layer(w, h, 3.2 * u, x => {
    palm(x, R, w * .12, h * .62, w * .16, h * .36, 46 * u, 'rgba(60,110,95,.9)', 'rgba(90,140,110,.9)');
    palm(x, R, w * .52, h * .62, w * .47, h * .4, 40 * u, 'rgba(60,110,95,.9)', 'rgba(90,140,110,.9)');
    palm(x, R, w * .95, h * .6, w * .9, h * .34, 50 * u, 'rgba(60,110,95,.9)', 'rgba(90,140,110,.9)');
  });
  const near = layer(w, h, 2.4 * u, x => {
    palm(x, R, w * .02, h * .7, w * .2, h * .12, 95 * u, '#1d4a22', '#3f7d33');
    palm(x, R, w * .8, h * .75, w * .66, h * .2, 82 * u, '#1f4f24', '#4a8a38');
  });
  const top = X => h * (.5 + .035 * Math.sin(X / w * 9 + 1) + .02 * Math.sin(X / w * 23));
  const bush = layer(w, h, 2.3 * u, x => {
    x.fillStyle = '#163c1b'; x.beginPath(); x.moveTo(-PAD, h + PAD);
    for (let X = -PAD; X <= w + PAD; X += 4) x.lineTo(X, top(X) + h * .03); x.lineTo(w + PAD, h + PAD); x.closePath(); x.fill();
    const pal = ['#173f1c', '#215427', '#2d6c2e', '#3f8634', '#5aa23d', '#7fbf4b', '#a6d35c'];
    for (let i = 0; i < 1400; i++) {                                         // leaf clusters, lighter toward the sun and the top
      const X = -PAD + R() * (w + PAD * 2), t0 = top(X), Y = t0 - h * .02 + Math.pow(R(), 1.3) * (h + PAD - t0);
      const lift = 1 - Math.min(1, (Y - t0) / (h * .5)), sunny = X / w * .35;
      const k = Math.max(0, Math.min(pal.length - 1, Math.round(lift * 4.2 + sunny * 3 + (R() - .5) * 2.4)));
      const r = (4 + R() * 12) * u;
      x.fillStyle = pal[k]; x.beginPath(); x.ellipse(X, Y, r * (1 + R() * .6), r * (.6 + R() * .4), R() * 3, 0, 7); x.fill();
    }
    for (let i = 0; i < 26; i++) {                                           // big banana / elephant-ear leaves on top
      const X = -PAD + R() * (w + PAD * 2), Y = top(X) + R() * h * .12, a = -Math.PI / 2 + (R() - .5) * 2.2, L = (26 + R() * 30) * u;
      x.save(); x.translate(X, Y); x.rotate(a);
      const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#2a6a2c'); g.addColorStop(1, R() < .5 ? '#6db544' : '#4c9638');
      x.fillStyle = g; x.beginPath(); x.ellipse(L / 2, 0, L / 2, L * .2, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(200,240,150,.45)'; x.lineWidth = 1.2 * u; x.beginPath(); x.moveTo(0, 0); x.lineTo(L, 0); x.stroke(); x.restore();
    }
    const fl = ['#e8283a', '#ff5d8f', '#ff8a24', '#ffd23a', '#e8283a', '#ff3d6e'];
    for (let i = 0; i < 70; i++) {                                           // hibiscus and bougainvillea
      const X = R() * w, Y = top(X) + h * .02 + R() * h * .2, r = (2.5 + R() * 4) * u, c = fl[Math.floor(R() * fl.length)];
      x.fillStyle = c; for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283 + R(); x.beginPath(); x.arc(X + Math.cos(a) * r * .7, Y + Math.sin(a) * r * .7, r * .6, 0, 7); x.fill(); }
      x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(X, Y, r * .25, 0, 7); x.fill();
    }
  });
  const glow = layer(w, h, 2.2 * u, x => {                                    // out-of-focus highlights where the sun hits leaves
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const X = Math.pow(R(), .7) * w, Y = (R() < .3 ? h * (.1 + R() * .25) : top(X) + R() * h * .25), r = (3 + R() * 10) * u;
      const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(240,255,190,.32)'); g.addColorStop(.7, 'rgba(220,255,170,.18)'); g.addColorStop(1, 'rgba(220,255,170,0)');
      x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill();
    }
  });
  const out = mk(w, h), o = out.getContext('2d');
  o.globalAlpha = .85; o.drawImage(far, 0, 0); o.globalAlpha = 1; o.drawImage(near, 0, 0); o.drawImage(bush, 0, 0);
  o.globalCompositeOperation = 'source-atop'; o.drawImage(glow, 0, 0);
  return out;
}

// the inside of the tank: sand, rocks and the plants behind them (still), then the plants that sway
function paintTank(w, h) {
  const R = rng(23), u = Math.min(w, h * 1.4) / 800;
  const sandTop = X => h * (SANDV - .004 + .006 * Math.sin(X / w * 7) + .004 * Math.sin(X / w * 19 + 2));
  const blade = (x, X, Y, H, lean, wd, c0, c1) => {
    const g = x.createLinearGradient(0, Y, 0, Y - H); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g;
    x.beginPath(); x.moveTo(X - wd / 2, Y); x.quadraticCurveTo(X - wd / 2 + lean * .25, Y - H * .6, X + lean, Y - H);
    x.quadraticCurveTo(X + wd / 2 + lean * .25, Y - H * .6, X + wd / 2, Y); x.closePath(); x.fill();
  };
  const greens = [['#245c25', '#5fae3e'], ['#2e6e2a', '#8acb52'], ['#1f5022', '#4f9a36'], ['#3a7f2e', '#a6d867']];
  const vals = (x, x0, x1, n, short) => {
    for (let i = 0; i < n; i++) {
      const X = w * (x0 + R() * (x1 - x0)), Y = sandTop(X) + h * (.005 + R() * .02), top = h * (WL + .02);
      const H = (Y - top) * (short ? .35 + R() * .35 : .55 + R() * .45), [c0, c1] = greens[Math.floor(R() * greens.length)];
      blade(x, X, Y, H, (R() - .5) * H * .5, (3 + R() * 5) * u, c0, c1);
    }
  };
  const stem = (x, X, Y, H) => {
    const bend = (R() - .5) * .5, at = t => X + Math.sin(t * 2.2) * bend * H * .35;
    x.strokeStyle = 'rgba(120,70,50,.8)'; x.lineWidth = 1.2 * u; x.beginPath(); x.moveTo(X, Y);
    for (let t = 0; t <= 1.001; t += .1) x.lineTo(at(t), Y - H * t); x.stroke();
    for (let t = .1; t < 1; t += .04 + R() * .05) {
      const px = at(t), py = Y - H * t, sz = (3 + R() * 3.5) * u * (1.1 - t * .4);
      x.fillStyle = mixHex(t < .45 ? '#4f8f37' : '#c25a3c', t < .45 ? '#8a7a3a' : '#e8708a', R());
      const s = R() < .5 ? -1 : 1, a = -s * (.5 + R() * .7);
      x.save(); x.translate(px + s * sz * .7, py); x.rotate(a); x.beginPath(); x.ellipse(0, 0, sz, sz * .32, 0, 0, 7); x.fill(); x.restore();
    }
  };
  const back = layer(w, h, .6 * u, x => {
    vals(x, .0, .34, 40, true); vals(x, .62, 1, 40, true); vals(x, .3, .7, 18, true);
    // sand: lighter where it catches the light, grains and pebbles, bigger toward the front glass
    const g = x.createLinearGradient(0, h * SANDV, 0, h); g.addColorStop(0, '#e3cf9f'); g.addColorStop(1, '#c09f6c');
    x.fillStyle = g; x.beginPath(); x.moveTo(-PAD, h + PAD); for (let X = -PAD; X <= w + PAD; X += 4) x.lineTo(X, sandTop(X)); x.lineTo(w + PAD, h + PAD); x.closePath(); x.fill();
    for (let i = 0; i < 5000; i++) { const X = R() * w, t0 = sandTop(X), Y = t0 + R() * (h - t0 + 10);
      x.fillStyle = R() < .5 ? 'rgba(255,248,225,.35)' : 'rgba(110,85,50,.25)'; x.fillRect(X, Y, u * 1.4, u * 1.4); }
    const peb = ['#8a8178', '#c9bfae', '#5f5750', '#ede6d6', '#a28466'];
    for (let i = 0; i < 140; i++) { const X = R() * w, t0 = sandTop(X), f = R(), Y = t0 + f * (h - t0 + 6), r = (1.5 + f * 6 * R() + 1) * u;
      x.fillStyle = peb[Math.floor(R() * peb.length)]; x.beginPath(); x.ellipse(X, Y, r * 1.3, r * .8, R(), 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(X - r * .3, Y - r * .3, r * .5, r * .3, 0, 0, 7); x.fill(); }
    // rocks: dark stone, lit from the top
    for (const [cx, rw, rh] of [[.6, .13, .11], [.87, .17, .15], [.27, .14, .12], [.72, .06, .05]]) {
      const X = w * cx, Y = sandTop(X) + h * .018, W2 = Math.min(w * rw, h * rw * 2.4) / 2, H2 = h * rh, pts = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI, rr = .78 + R() * .3; pts.push([X + Math.cos(a) * W2 * rr, Y + Math.sin(a) * H2 * rr * (i > 2 && i < 8 ? 1 : .8)]); }
      const gr = x.createLinearGradient(0, Y - H2, 0, Y); gr.addColorStop(0, '#b3ab9c'); gr.addColorStop(.5, '#7b746a'); gr.addColorStop(1, '#45413c');
      x.fillStyle = gr; x.beginPath(); x.moveTo(pts[0][0], Y);
      for (let i = 0; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; x.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
      x.lineTo(pts[pts.length - 1][0], Y); x.closePath(); x.fill();
      x.save(); x.clip();
      for (let k = 0; k < 220; k++) { x.fillStyle = R() < .5 ? 'rgba(255,250,235,.16)' : 'rgba(40,36,32,.2)'; x.beginPath(); x.arc(X + (R() - .5) * W2 * 2, Y - R() * H2, (1 + R() * 4) * u, 0, 7); x.fill(); }
      x.restore();
      x.strokeStyle = 'rgba(30,28,26,.35)'; x.lineWidth = 1.2 * u;
      for (let k = 0; k < 6; k++) { const yy = Y - H2 * (.15 + R() * .6); x.beginPath(); x.moveTo(X - W2 * .6 * R(), yy); x.lineTo(X + W2 * .6 * R(), yy + (R() - .5) * 6 * u); x.stroke(); }
      const sg = x.createRadialGradient(X, Y, 0, X, Y, W2 * 1.25);                 // sand drifted up against its foot
      sg.addColorStop(0, 'rgba(214,190,145,1)'); sg.addColorStop(.75, 'rgba(214,190,145,.9)'); sg.addColorStop(1, 'rgba(214,190,145,0)');
      x.fillStyle = sg; x.beginPath(); x.ellipse(X, Y + H2 * .02, W2 * 1.25, H2 * .3, 0, 0, 7); x.fill();
      x.fillStyle = '#4f8f3a';                                                  // moss
      for (let k = 0; k < 40; k++) { const a = Math.PI * (1.15 + R() * .7); x.beginPath(); x.arc(X + Math.cos(a) * W2 * .8, Y + Math.sin(a) * H2 * .85 + R() * 4 * u, (2 + R() * 3) * u, 0, 7); x.fill(); }
    }
  });
  const front = layer(w, h, .4 * u, x => {
    x.beginPath(); x.moveTo(-PAD, -PAD); x.lineTo(-PAD, sandTop(-PAD) + 2 * u);    // nothing in front of the sand: plants grow out of it
    for (let X = -PAD; X <= w + PAD; X += 4) x.lineTo(X, sandTop(X) + 2 * u); x.lineTo(w + PAD, -PAD); x.closePath(); x.clip();
    vals(x, .0, .26, 46); vals(x, .74, 1, 46); vals(x, .38, .46, 8, true);
    for (const cx of [.31, .33, .54, .56, .67, .69, .93]) { const X = w * (cx + (R() - .5) * .02), Y = sandTop(X) + h * .02; stem(x, X, Y, (Y - h * (WL + .05)) * (.45 + R() * .4)); }
    for (let i = 0; i < 14; i++) {                                           // broad fern leaves at the rocks' feet
      const cx = R() < .5 ? .6 : .87, X = w * (cx + (R() - .5) * .2), Y = sandTop(X) + h * .03, a = -Math.PI / 2 + (R() - .5) * 1.6, L = (30 + R() * 30) * u;
      x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = R() < .5 ? '#2c5e26' : '#3d7a30';
      x.beginPath(); x.ellipse(L / 2, 0, L / 2, L * .13, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(160,210,120,.5)'; x.lineWidth = u;
      x.beginPath(); x.moveTo(0, 0); x.lineTo(L, 0); x.stroke(); x.restore();
    }
  });
  return { back, front };
}

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FRAG = `
uniform sampler2D tSky, tFol, tBack, tFront, tItems; uniform float uT, uAsp, uXW, uW[${NW}]; uniform vec2 uRes, uM, uSun;
varying vec2 vUv;
#define CAMZ ${CAMZ.toFixed(4)}
#define Z0 ${Z0.toFixed(4)}
#define SS ${S.toFixed(6)}
#define CAMH ${CAMH.toFixed(6)}
#define WL ${WL.toFixed(4)}
#define SANDV ${SANDV.toFixed(5)}
float waveAt(float x) { float f = clamp((x + uXW) / (2. * uXW), 0., 1.) * ${NW - 1}.; int i = int(floor(f)); int j = min(i + 1, ${NW - 1}); return mix(uW[i], uW[j], fract(f)); }
float rowOf(float y, float z) { return .5 - (y - CAMH) / ((CAMZ - z) * SS); }
float xOf(float u, float z) { return (u - .5) * (CAMZ - z) * SS * uAsp; }
vec4 tx(sampler2D s, vec2 p) { return texture2D(s, vec2(p.x, 1. - p.y)); }
vec4 txl(sampler2D s, vec2 p, float l) { return textureLod(s, vec2(p.x, 1. - p.y), l); }
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
float edge(vec2 p, float t) {   // distance between the two nearest moving cell points: small along cell borders
  vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = h2(i + g); o = .5 + .42 * sin(t + 6.2831 * o);
    float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return d2 - d1; }
float caust(vec2 p, float t) { return pow(1. - smoothstep(0., .22, edge(p, t)), 2.2) * .75 + pow(1. - smoothstep(0., .16, edge(p * 1.8 + 3.1, t * 1.3)), 2.) * .45; }

vec3 outside(vec2 p, float lod) {        // the world beyond the glass: sky, sun, palms and bushes moving in the breeze
  vec2 q = .5 + (p - .5) * .97;
  vec3 c = txl(tSky, q + uM * .004, lod).rgb;
  vec2 d = (p - uSun) * vec2(uAsp, 1.); float r = length(d);
  c += vec3(1., .93, .78) * (exp(-r * 7.) * .9 + exp(-r * 2.2) * .22) + vec3(2.5) * smoothstep(.028, .018, r);
  vec2 f = q + uM * .013;
  float n = vn(f * vec2(4., 2.6) + vec2(uT * .45, uT * .1)) - .5, n2 = vn(f * vec2(10., 7.) - vec2(uT * .9, uT * .3)) - .5;
  f += vec2(n * .014 + n2 * .006, n2 * .006 + n * .004) * (1.25 - p.y);
  vec4 fo = txl(tFol, f, lod);
  return mix(c, fo.rgb, fo.a);
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y);
  float px = 1. / uRes.y, t = uT;
  float vb = rowOf(waveAt(xOf(p.x, -Z0)), -Z0), vf = rowOf(waveAt(xOf(p.x, Z0)), Z0);
  vec3 col;
  if (p.y < vb - 1.5 * px) {
    vec4 it = tx(tItems, p);
    col = outside(p, 0.) * (1. - it.a) + it.rgb;
    float g = p.x + p.y * .45;                                              // the glass catching the light
    col += vec3(1.) * (smoothstep(0., .03, g - .66) * smoothstep(.09, .04, g - .66) * .05 + smoothstep(0., .008, g - .79) * smoothstep(.025, .01, g - .79) * .05);
  } else {
    float depth = clamp((p.y - vf) / (1. - vf), 0., 1.);
    vec2 wob = vec2(vn(p * vec2(14., 9.) + vec2(0., t * .8)) - .5, vn(p * vec2(9., 13.) - vec2(t * .7, 0.)) - .5) * .009;
    vec2 q = p + wob;
    vec3 W0 = vec3(.035, .40, .33), W1 = vec3(.006, .10, .10);
    vec3 c = mix(outside(q + vec2(0., -.04), 2.5) * vec3(.5, .85, .78), W0, .5);   // the garden through the back glass
    vec4 bk = tx(tBack, q);
    float hg = clamp((SANDV - p.y) / (SANDV - WL), 0., 1.); hg *= hg;
    vec4 fr = tx(tFront, q + vec2(sin(t * 1.1 + p.x * 11.) * .007 + sin(t * .63 + p.x * 4.3) * .005, 0.) * hg);
    vec3 tint = vec3(.82, 1., .94);
    c = mix(c, bk.rgb * tint, bk.a); c = mix(c, fr.rgb * tint, fr.a);
    vec4 it = tx(tItems, p + wob * .6);
    c = c * (1. - it.a) + it.rgb * mix(vec3(1.), tint, .6);
    float lit = max(max(bk.a, fr.a), it.a);
    float cs = caust(vec2(p.x * uAsp, p.y) * 6.5 + wob * 30., t * .9);
    c += vec3(.8, 1., .9) * cs * (.05 + .3 * lit) * (1. - depth * .45);
    float sh = vn(vec2((p.x - (p.y - vf) * .45) * 26., t * .22));                 // light shafts slanting from the sun
    c += vec3(.6, 1., .9) * pow(sh, 3.) * .2 * (1. - depth) * smoothstep(vf, vf + .05, p.y);
    c = mix(c, W1, depth * .38);
    if (p.y < vf + .5 * px) {                                                // the surface, seen from just above it
      float k = clamp((p.y - vb) / max(vf - vb, px), 0., 1.);
      vec3 refl = outside(vec2(p.x + wob.x * 3., vb - (p.y - vb) * 3. - .01), 2.);
      c = mix(c, refl * vec3(.92, 1., 1.), .62 - .22 * k);
      float sp = vn(vec2(p.x * uRes.x * .07, p.y * uRes.y * .35 + t * 5.)) * vn(vec2(p.x * uRes.x * .023 - t * 1.3, k * 3.));   // glints, mostly under the sun
      c += vec3(1., .97, .9) * smoothstep(.55, .85, sp) * 1.6 * exp(-abs(p.x - uSun.x) * uAsp * 2.5);
    }
    float dF = (p.y - vf) / px, dB = (p.y - vb) / px;
    c += vec3(1.) * exp(-dF * dF / 2.5) * .6 + vec3(.85, 1., 1.) * exp(-dB * dB / 3.) * .3;     // the waterline on the glass
    c = mix(c, c * 1.3 + vec3(.05, .09, .08), step(0., dF) * smoothstep(8., 0., dF) * .55);    // its bright underside
    col = c;
  }
  // lens flare off the sun
  vec2 a = vec2(uAsp, 1.), sd = (vec2(.5) - uSun);
  float rs = length((p - uSun) * a), ang = atan(p.y - uSun.y, (p.x - uSun.x) * uAsp);
  vec3 fl = vec3(1., .88, .7) * exp(-abs(p.y - uSun.y) * 150.) * exp(-abs(p.x - uSun.x) * uAsp * 2.6) * .45;
  fl += vec3(1., .95, .85) * pow(vn(vec2(ang * 7., t * .15)), 5.) * exp(-rs * 3.5) * .6;
  for (int i = 0; i < 5; i++) {
    float k = float(i), at = .5 + k * .42, rad = .03 + .025 * mod(k * 1.7, 3.);
    vec3 gc = i == 0 ? vec3(.3, 1., .5) : i == 1 ? vec3(1., .55, .2) : i == 2 ? vec3(.6, .5, 1.) : i == 3 ? vec3(.3, .9, 1.) : vec3(1., .8, .3);
    float d = length((p - (uSun + sd * at * 2.)) * a);
    fl += gc * (smoothstep(rad, rad * .6, d) * .07 + exp(-pow((d - rad) / (rad * .08), 2.)) * .05);
  }
  col += fl;
  gl_FragColor = vec4(max(col, 0.), 1.);
  #include <colorspace_fragment>
}`;

function boot() {
  const canvas = document.createElement('canvas');
  canvas.className = 'scene__koi'; canvas.setAttribute('aria-hidden', 'true');
  (still.closest('picture') || still).after(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch (e) { canvas.remove(); return; }
  if (!renderer.capabilities.isWebGL2) { renderer.dispose(); canvas.remove(); return; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); scene0.classList.remove('koi-live'); });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const small = () => innerWidth < 900, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------------- the items' world
  const world = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 60);
  cam.position.set(0, CAMH, CAMZ); cam.lookAt(0, CAMH, 0);
  world.add(new THREE.HemisphereLight(0xd2ebff, 0xc9b48a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(1.4, 2, .9); world.add(sun);
  const pmrem = new THREE.PMREMGenerator(renderer);
  world.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  let rt = null;

  // ---------------- the water's surface: a row of heights across the tank, rippling under every splash
  const hS = new Float32Array(NW), vS = new Float32Array(NW), hW = new Float32Array(NW);
  let XW = 3, ASP = 1, W = 1, H = 1, K = 1;
  const waveAt = x => { const f = clamp((x + XW) / (2 * XW), 0, 1) * (NW - 1), i = Math.floor(f), j = Math.min(i + 1, NW - 1); return hW[i] + (hW[j] - hW[i]) * (f - i); };
  function stepWaves(dt, t) {
    const dx = 2 * XW / (NW - 1), C = 2.4 * 2.4 / (dx * dx), n = 4, h = dt / n;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < NW; i++) { const l = hS[Math.max(0, i - 1)], r = hS[Math.min(NW - 1, i + 1)]; vS[i] += ((l + r - 2 * hS[i]) * C - hS[i] * 2) * h; vS[i] *= 1 - 1.6 * h; }
      for (let i = 0; i < NW; i++) hS[i] += vS[i] * h;
    }
    for (let i = 0; i < NW; i++) {                                     // plus a slow slosh that never stops
      const x = -XW + i * dx;
      hW[i] = hS[i] + .012 * Math.sin(x * 1.3 + t * 1.15) + .007 * Math.sin(x * 2.9 - t * 1.8) + .009 * Math.sin(x * .6 + t * .55);
    }
  }
  const poke = (x, amp, wd) => { for (let i = 0; i < NW; i++) { const d = (-XW + i * 2 * XW / (NW - 1) - x) / wd; vS[i] -= amp * Math.exp(-d * d); } };

  // ---------------- items (loaded one at a time while the page is idle)
  const loader = new GLTFLoader();
  const TEX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
  function shrink(mat, max) {
    TEX.forEach(k => {
      const t = mat[k], im = t && t.image; if (!im || !im.width || im.width <= max || t.userData.shrunk) return;
      const s = max / Math.max(im.width, im.height), cv = document.createElement('canvas');
      cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      im.close && im.close(); t.image = cv; t.userData.shrunk = true; t.needsUpdate = true;
    });
  }
  const loadTex = src => new Promise((ok, no) => new THREE.TextureLoader().load(BASE + src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
  const toFloat = g => {
    for (const k in g.attributes) { const at = g.attributes[k]; if (at.array instanceof Float32Array) continue;
      const f = new Float32Array(at.count * at.itemSize); for (let i = 0; i < at.count; i++) for (let c = 0; c < at.itemSize; c++) f[i * at.itemSize + c] = at.getComponent(i, c);
      g.setAttribute(k, new THREE.BufferAttribute(f, at.itemSize)); }
    return g;
  };
  function inflate(img, depth, w, h, curl) {   // a height map lifted into a closed shell
    const gw = img.width, gh = img.height, cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
    const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(img, 0, 0); const px = c2.getImageData(0, 0, gw, gh).data;
    const n = gw * gh, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const k = j * gw + i, x = (i / (gw - 1) - .5) * w, z = (j / (gh - 1) - .5) * h, y = px[k * 4] / 255 * depth, c = curl * x * x;
      pos.set([x, c + y, z], k * 3); pos.set([x, c - y, z], (n + k) * 3);
      uv.set([i / (gw - 1), 1 - j / (gh - 1)], k * 2); uv.set([i / (gw - 1), 1 - j / (gh - 1)], (n + k) * 2);
    }
    const inside = (i, j) => i >= 0 && j >= 0 && i < gw - 1 && j < gh - 1 && (px[(j * gw + i) * 4] || px[(j * gw + i + 1) * 4] || px[((j + 1) * gw + i) * 4] || px[((j + 1) * gw + i + 1) * 4]);
    const wall = (p, q) => idx.push(p, q, n + p, q, n + q, n + p);
    for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
      if (!inside(i, j)) continue;
      const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
      idx.push(a, c, b, b, c, d, n + a, n + b, n + c, n + b, n + d, n + c);
      if (!inside(i, j - 1)) wall(b, a); if (!inside(i, j + 1)) wall(c, d);
      if (!inside(i - 1, j)) wall(a, c); if (!inside(i + 1, j)) wall(d, b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  function loadRaw(s) {   // fills s.parts ([geometry, material], longest side 1, centred) and s.ext (half extents)
    if (s.glb) return loader.loadAsync(BASE + s.glb).then(gl => {
      const grp = new THREE.Group(); gl.scene.updateMatrixWorld(true);
      gl.scene.traverse(o => { if (o.isMesh) { const geo = toFloat(o.geometry.clone()); geo.applyMatrix4(o.matrixWorld); grp.add(new THREE.Mesh(geo, o.material)); } });
      const box = new THREE.Box3().setFromObject(grp), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = 1 / Math.max(sz.x, sz.y, sz.z);
      s.parts = grp.children.map(m => { shrink(m.material, small() ? 256 : 512); m.geometry.translate(-c.x, -c.y, -c.z); m.geometry.scale(k, k, k); m.geometry.computeBoundingSphere(); return [m.geometry, m.material]; });
      s.ext = sz.multiplyScalar(k / 2);
    });
    if (s.sphere) return loadTex(s.img + '.webp').then(tex => {
      const geo = new THREE.SphereGeometry(.5, 48, 32), P = geo.attributes.position, uv = geo.attributes.uv;
      if (!s.equirect) for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) + .5, .5 - P.getZ(i));
      s.parts = [[geo, new THREE.MeshStandardMaterial({ map: tex, roughness: s.rough || .6, metalness: 0 })]]; s.ext = new THREE.Vector3(.5, .5, .5); s.ball = true;
    });
    return Promise.all([loadTex(s.img + '.webp'), new THREE.ImageLoader().loadAsync(BASE + s.img + '-h.png')]).then(([tex, hm]) => {
      const ar = tex.image.width / tex.image.height, w = Math.min(1, ar), h = Math.min(1, 1 / ar);
      s.parts = [[inflate(hm, s.depth, w, h, s.curl || 0),
        new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, roughness: s.rough || .6, metalness: 0 })]];
      s.ext = new THREE.Vector3(w / 2, Math.max(s.depth, .01) + (s.curl || 0) * w * w / 4, h / 2); s.card = true;
    });
  }
  const upload = s => (s.parts || []).forEach(([, m]) => TEX.forEach(k => m[k] && renderer.initTexture(m[k])));
  const load = s => loadRaw(s).then(() => upload(s));
  const M3 = new THREE.Matrix4();
  const halfY = (s, q) => { M3.makeRotationFromQuaternion(q); const e = M3.elements; return Math.abs(e[1]) * s.ext.x + Math.abs(e[5]) * s.ext.y + Math.abs(e[9]) * s.ext.z; };

  let bag = [];
  function nextItem() {
    if (!bag.length) { bag = ITEMS.map((_, i) => i).sort(() => Math.random() - .5); }
    const i = bag.findIndex(k => ITEMS[k].parts);
    if (i >= 0) return ITEMS[bag.splice(i, 1)[0]];
    const ready = ITEMS.filter(x => x.parts); return ready.length ? ready[Math.floor(Math.random() * ready.length)] : null;
  }

  // soft shadows on the sand
  const blob = document.createElement('canvas'); blob.width = blob.height = 64;
  { const c = blob.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const blobTex = new THREE.CanvasTexture(blob), blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  // ---------------- drops
  const objs = [];
  function drop(px, py) {
    const s = nextItem(); if (!s) return;
    const n = s.shower || 1;
    for (let i = 0; i < n; i++) spawn(s, i ? px + rnd(-.08, .08) * W : px, py, i * rnd(.1, .22));
  }
  function spawn(s, px, py, delay) {
    const f = clamp(1 - py / H + rnd(-.15, .15), 0, 1);                       // higher on the pane lands farther back
    const z = Z0 * (.5 - 1.25 * f);
    const size = s.size * K * rnd(.92, 1.08), hw = (CAMZ - z) * S * ASP / 2 - size * .45;
    const x = clamp((px / W - .5) * (CAMZ - z) * S * ASP, -hw, hw);
    const mesh = new THREE.Group(), mats = [];
    for (const [geo, m0] of s.parts) { const m = m0.clone(); if (s.env != null) m.envMapIntensity = s.env; mats.push(m); mesh.add(new THREE.Mesh(geo, m)); }
    const rest = new THREE.Quaternion().setFromEuler(s.ball ? new THREE.Euler(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3))
      : s.card ? new THREE.Euler(rnd(.35, .65), rnd(-.7, .7), rnd(-.15, .15), 'YXZ')
      : s.lie ? new THREE.Euler(rnd(-.2, .2), rnd(-1.2, 1.2), Math.PI / 2 * (Math.random() < .5 ? 1 : -1), 'YXZ')
      : new THREE.Euler(rnd(.05, .2), rnd(-1, 1), rnd(-.08, .08), 'YXZ'));
    const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)));
    const shadow = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
    shadow.renderOrder = -1; shadow.scale.set(size * 1.1, 1, size * .8); shadow.position.set(x, -DEPTH + .003, z);
    const top = CAMH + (CAMZ - z) * S / 2;
    const o = { s, mesh, mats, shadow, x, z, size, rest, spin, w: new THREE.Vector3(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)),
      y: top + size * .7, vy: 0, vx: rnd(-.1, .1), born: performance.now() + delay * 1000, wet: 0, landed: 0, trail: 0, ph: rnd(0, 6) };
    o.hy = halfY(s, rest) * size;
    mesh.visible = false; mesh.scale.setScalar(size); world.add(mesh, shadow); objs.push(o);
    while (objs.length > (small() ? 10 : 16)) kill(objs.find(x => x.landed || x.s.float) || objs[0]);
  }
  function kill(o) { world.remove(o.mesh, o.shadow); o.mats.forEach(m => m.dispose()); o.shadow.material.dispose(); objs.splice(objs.indexOf(o), 1); }

  // ---------------- particles: splash drops, sand puffs, bubbles
  function points(n, color, size, tex, opacity) {
    const pos = new Float32Array(n * 3).fill(-99), vel = new Float32Array(n * 3), life = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color, map: tex, size, sizeAttenuation: true, transparent: true, opacity, depthWrite: false });
    const P = new THREE.Points(g, m); P.frustumCulled = false; world.add(P);
    return { n, pos, vel, life, g, m, next: 0, add(x, y, z, vx, vy, vz, l) { const j = this.next = (this.next + 1) % n; pos.set([x, y, z], j * 3); vel.set([vx, vy, vz], j * 3); life[j] = l; } };
  }
  const spr = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 32; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
  const dotTex = spr(c => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); });
  const ringTex = spr(c => { const g = c.createRadialGradient(13, 12, 1, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.25, 'rgba(255,255,255,.15)'); g.addColorStop(.75, 'rgba(255,255,255,.25)');
    g.addColorStop(.92, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(16, 16, 16, 0, 7); c.fill(); });
  const spray = points(500, 0xeefcff, .05, dotTex, .9), sand = points(300, 0xd8c39a, .045, dotTex, .8), bubbles = points(600, 0xeefffc, .075, ringTex, 1);
  function splash(o, speed) {
    const k = Math.min(1, speed / 6), n = Math.round(10 + 40 * k * Math.min(1.5, o.size)), hx = waveAt(o.x);
    poke(o.x, Math.min(3.2, speed) * Math.min(1, o.size) * .55, Math.max(.12, o.size * .45));
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = o.size * rnd(.2, .55), up = rnd(1.2, 3.6) * (.5 + k);
      spray.add(o.x + Math.cos(a) * r, hx + .01, o.z + Math.sin(a) * r * .5, Math.cos(a) * rnd(.4, 1.4), up, Math.sin(a) * rnd(.2, .7), 2); }
    for (let i = 0; i < 24 * Math.min(1.5, o.size + .4); i++) bubbles.add(o.x + rnd(-.5, .5) * o.size, hx - rnd(.02, .3) * o.size, o.z + rnd(-.3, .3) * o.size, 0, rnd(.3, .9), 0, rnd(1, 3));
    o.trail = 1.4;
  }
  function stepParticles(dt, t) {
    for (let j = 0; j < spray.n; j++) { if (spray.life[j] <= 0) continue; const i = j * 3;
      spray.vel[i + 1] -= G * dt; for (let c = 0; c < 3; c++) spray.pos[i + c] += spray.vel[i + c] * dt;
      if (spray.vel[i + 1] < 0 && spray.pos[i + 1] < waveAt(spray.pos[i])) { spray.life[j] = 0; spray.pos[i + 1] = -99; } }
    for (let j = 0; j < sand.n; j++) { if (sand.life[j] <= 0) continue; const i = j * 3; sand.life[j] -= dt;
      const d = Math.exp(-3 * dt); sand.vel[i] *= d; sand.vel[i + 1] = sand.vel[i + 1] * d - .4 * dt; sand.vel[i + 2] *= d;
      for (let c = 0; c < 3; c++) sand.pos[i + c] += sand.vel[i + c] * dt;
      if (sand.life[j] <= 0 || sand.pos[i + 1] < -DEPTH) { sand.life[j] = 0; sand.pos[i + 1] = -99; } }
    for (let j = 0; j < bubbles.n; j++) { if (bubbles.life[j] <= 0) continue; const i = j * 3; bubbles.life[j] -= dt;
      bubbles.vel[i + 1] = Math.min(.9, bubbles.vel[i + 1] + .8 * dt);
      bubbles.pos[i] += Math.sin(t * 7 + j) * .12 * dt; bubbles.pos[i + 1] += bubbles.vel[i + 1] * dt;
      const sx = waveAt(bubbles.pos[i]);
      if (bubbles.pos[i + 1] > sx - .01 || bubbles.life[j] <= 0) { if (bubbles.life[j] > 0 && Math.random() < .3) poke(bubbles.pos[i], .02, .06); bubbles.life[j] = 0; bubbles.pos[i + 1] = -99; } }
    spray.g.attributes.position.needsUpdate = sand.g.attributes.position.needsUpdate = bubbles.g.attributes.position.needsUpdate = true;
  }
  let stone = 0, stone0 = -1;
  function airstone(dt) {                                              // a steady thread of bubbles behind the plants, left of centre
    stone += dt * 7; if (!(stone0 >= 0) || Math.random() < dt * .2) stone0 = clear();
    while (stone > 1) { stone--; const z = -Z0 * .85, x = (stone0 + (1 - stone0) * .32 - .5) * (CAMZ - z) * S * ASP;
      bubbles.add(x + rnd(-.03, .03), -DEPTH + .1, z, 0, rnd(.35, .6), 0, 6); }
  }

  const q = new THREE.Quaternion(), tmp = new THREE.Quaternion(), axis = new THREE.Vector3(), tilt = new THREE.Quaternion(), Zax = new THREE.Vector3(0, 0, 1);
  function step(dt, now) {
    const t = now / 1000;
    for (const o of objs.slice()) {
      if (now < o.born) continue;
      o.mesh.visible = true;
      const s = o.s, hx = waveAt(o.x);
      if (!o.wet) {
        o.vy -= G * dt; o.y += o.vy * dt;
        axis.copy(o.w).normalize(); o.spin.multiply(tmp.setFromAxisAngle(axis, o.w.length() * dt));
        o.mesh.quaternion.copy(o.spin);
        if (o.y < hx + o.hy * .3) { o.wet = now; splash(o, -o.vy); o.vy *= s.float ? .25 : .4; }
      } else {
        const age = (now - o.wet) / 1000;
        o.w.multiplyScalar(Math.exp(-2.5 * dt));
        if (s.float) {                                                       // bob on the surface, rocking with the waves
          const yEq = hx + o.hy * (1 - 2 * s.float);
          o.vy += (40 * (yEq - o.y) - 6 * o.vy) * dt; o.y += o.vy * dt;
          const slope = (waveAt(o.x + .1) - waveAt(o.x - .1)) / .2;
          tilt.setFromAxisAngle(Zax, Math.atan(slope) * .8 + Math.sin(t * 1.3 + o.ph) * .06);
          const k = Math.min(1, age / 1.2);
          axis.copy(o.w).normalize(); o.spin.multiply(tmp.setFromAxisAngle(axis, o.w.length() * dt));
          o.mesh.quaternion.copy(q.copy(o.spin).slerp(tmp.copy(tilt).multiply(o.rest), k * k * (3 - 2 * k)));
          o.x += o.vx * dt + Math.sin(t * .4 + o.ph) * .02 * dt;
        } else if (!o.landed) {                                              // sink, slowly, turning to how it will lie
          o.vy += (-G * .3 * (s.sink || 1) - 3.2 * o.vy) * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.vx *= Math.exp(-1.5 * dt);
          const floor = -DEPTH + o.hy, k = clamp(1 - (o.y - floor) / (DEPTH * .9), 0, 1);
          axis.copy(o.w).normalize(); o.spin.multiply(tmp.setFromAxisAngle(axis, o.w.length() * dt));
          o.mesh.quaternion.copy(q.copy(o.spin).slerp(o.rest, k * k * (3 - 2 * k)));
          if (o.trail > 0) { o.trail -= dt; if (Math.random() < dt * 14) bubbles.add(o.x + rnd(-.3, .3) * o.size, o.y + o.hy * .5, o.z, 0, rnd(.2, .5), 0, 3); }
          if (o.y <= floor) {
            o.y = floor; o.vy = 0; o.landed = now; o.mesh.quaternion.copy(o.rest);
            for (let i = 0; i < 18; i++) { const a = rnd(0, 6.283), sp = rnd(.2, .6) * Math.min(1.2, o.size + .3);
              sand.add(o.x + Math.cos(a) * o.size * .4, -DEPTH + .02, o.z + Math.sin(a) * o.size * .25, Math.cos(a) * sp, rnd(.1, .35), Math.sin(a) * sp * .5, rnd(.6, 1.2)); }
            for (let i = 0; i < 6; i++) bubbles.add(o.x + rnd(-.3, .3) * o.size, o.y, o.z, 0, rnd(.2, .5), 0, 3);
          }
        }
      }
      o.mesh.position.set(o.x, o.y, o.z);
      const near = s.float ? 0 : clamp(1 - (o.y - o.hy + DEPTH) / (DEPTH * .8), 0, 1);
      o.shadow.position.x = o.x; o.shadow.material.opacity = .45 * near * near;
      const life = o.landed ? (now - o.landed) / 1000 : o.wet && s.float ? (now - o.wet) / 1000 : 0;
      if (life > 50) { const f = Math.min(1, (life - 50) / 2); o.mats.forEach(m => { m.transparent = true; m.opacity = 1 - f; }); o.shadow.material.opacity *= 1 - f; if (f >= 1) kill(o); }
    }
  }

  // ---------------- the water pass
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; };
  const uni = { tSky: { value: null }, tFol: { value: null }, tBack: { value: null }, tFront: { value: null }, tItems: { value: null },
    uT: { value: 0 }, uAsp: { value: 1 }, uXW: { value: 3 }, uW: { value: hW }, uRes: { value: new THREE.Vector2(1, 1) }, uM: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector2(.8, .1) } };
  const pass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false }));
  pass.frustumCulled = false;
  const passScene = new THREE.Scene(); passScene.add(pass);
  const passCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let painted = '';
  function paint() {
    const key = Math.round(W / 8) + 'x' + Math.round(H / 8); if (key === painted) return; painted = key;
    const sc = Math.min(1, 1400 / W), hw = W * .5, hh = H * .5;
    const sky = paintSky(hw, hh), fol = paintFoliage(hw, hh), { back, front } = paintTank(W * sc, H * sc);
    for (const [k, c] of [['tSky', sky], ['tFol', fol], ['tBack', back], ['tFront', front]]) { if (uni[k].value) uni[k].value.dispose(); uni[k].value = tex(c); }
  }
  function layout() {
    const r = scene0.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); ASP = W / H;
    cam.aspect = ASP; cam.updateProjectionMatrix();
    XW = (CAMZ + Z0) * S * ASP / 2 * 1.06; K = 1.85 * clamp(ASP / 1.3, .55, 1);
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(Math.round(W * dpr), Math.round(H * dpr), { type: THREE.HalfFloatType, samples: 4 });
    Object.assign(uni.tItems, { value: rt.texture }); uni.uAsp.value = ASP; uni.uXW.value = XW; uni.uRes.value.set(W, H);
    clearTimeout(layout.t); if (painted) layout.t = setTimeout(paint, 250); else paint();
  }

  // ---------------- pointer: the outside world shifts a little against the glass
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  scene0.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = scene0.getBoundingClientRect();
    look.tx = (e.clientX - r.left) / r.width * 2 - 1; look.ty = (e.clientY - r.top) / r.height * 2 - 1; });
  scene0.addEventListener('pointerleave', () => { look.tx = look.ty = 0; });

  // ---------------- loop
  let raf = 0, last = 0, onScreen = true, live = false;
  function frame(now) {
    raf = 0; if (!onScreen || document.hidden) { last = 0; return; }
    const dt = Math.min(.04, (now - (last || now)) / 1000), t = now / 1000; last = now;
    look.x += (look.tx - look.x) * Math.min(1, dt * 2.5); look.y += (look.ty - look.y) * Math.min(1, dt * 2.5);
    uni.uM.value.set(-look.x, -look.y); uni.uSun.value.set(.8 - look.x * .012, .1 - look.y * .01); uni.uT.value = t;
    stepWaves(dt, t); airstone(dt); step(dt, now); stepParticles(dt, t);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(world, cam);
    renderer.setRenderTarget(null); renderer.render(passScene, passCam);
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && live && onScreen && !document.hidden) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(es => { onScreen = es[0].isIntersecting; wake(); }).observe(scene0);
  document.addEventListener('visibilitychange', wake);

  const clear = () => {                                                // where the frosted pane stops, as a fraction across
    const f = document.querySelector('.pm.frostw'), r = scene0.getBoundingClientRect(); if (!f) return 0;
    const b = f.getBoundingClientRect(); return b.right < r.right - 40 ? clamp((b.right - r.left) / r.width, 0, .9) : 0;
  };
  // ---------------- input
  const blocked = e => e.target.closest('a,button,input,nav,.nav,.plate,[data-no-drop]');
  let touched = false;
  function press(e) { if (!live || blocked(e)) return; touched = true; const r = canvas.getBoundingClientRect(); drop(e.clientX - r.left, e.clientY - r.top); }
  scene0.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') press(e); });
  scene0.addEventListener('click', e => { if (e.pointerType && e.pointerType !== 'mouse') press(e); });

  // ---------------- start
  try {
    layout();
    new ResizeObserver(() => layout()).observe(scene0);
    for (let i = 0; i < 90; i++) stepWaves(1 / 60, i / 60);
  } catch (e) { console.warn('tank:', e); renderer.dispose(); canvas.remove(); return; }
  renderer.compileAsync(passScene, passCam).catch(() => {}).then(() => {
    live = true; scene0.classList.add('koi-live'); wake();
    const order = ITEMS.slice();
    load(order.shift()).then(() => {
      const auto = [[.45, .3, 900], [.15, .15, 4600], [.8, .45, 8800]];
      if (!STILL) auto.forEach(([fx, fy, ms]) => setTimeout(() => { if (!touched) { const v0 = clear(); drop(W * (v0 + (1 - v0) * fx), H * fy); } }, ms));
    }).catch(() => {});
    const pump = () => { const s = order.shift(); if (!s) return;
      load(s).catch(e => console.warn('tank item:', s.glb || s.img, e)).then(() => idle(pump, 3000)); };
    idle(pump, 3000);
  });
  if (/[?&]debug\b/.test(location.search)) window.__tank = { objs, items: ITEMS, drop, waveAt, get W() { return W; }, get H() { return H; },
    pick: n => { bag = [ITEMS.findIndex(x => (x.glb || x.img).includes(n))]; }, load };
}
