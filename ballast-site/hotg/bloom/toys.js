// The shelf toys. Each one is made from a locked HOTG asset and each one leads somewhere on the site.
import { S, save, sfx, H, audio, award, openSheet, toast, emit, esc } from './core.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function loop(fn) { let last = performance.now(), on = true, id = 0; const f = (t) => { const dt = Math.min(0.033, (t - last) / 1000); last = t; if (on) fn(dt); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return { set: (v) => { on = v; last = performance.now(); } }; }

// ---------------- Baron bobblehead: flick him, he tells you today's stories ----------------
export function baron(box, reels) {
  const root = el('div', 'toy-baron');
  root.innerHTML = `<div class="bb-bubble" id="bbBubble"><div class="bb-k">Today on HOTG</div><div class="bb-t"></div><div class="bb-p"></div><button class="bb-go">Watch the Reel</button></div>
    <div class="bb-rig"><div class="bb-head"><img src="img/head-baron.webp" alt="Baron Davis bobblehead" draggable="false"></div><div class="bb-neck"></div><div class="bb-base"><img src="img/mark-cream.webp" alt=""><span>BARON DAVIS</span></div></div>
    <p class="toy-hint">Flick Baron. Tap him for today's stories.</p>`;
  box.appendChild(root);
  const head = root.querySelector('.bb-head'), bub = root.querySelector('.bb-bubble');
  let th = 0, thv = 0, sq = 1, sqv = 0, drag = null, line = -1, lastSign = 0;
  head.addEventListener('pointerdown', (e) => { audio(); head.setPointerCapture(e.pointerId); const r = head.getBoundingClientRect(); drag = { x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, by: r.bottom, moved: false, t: performance.now(), th0: th }; sq = 0.92; H.press(); });
  head.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; if (drag.moved) { th = clamp(drag.th0 + dx * 0.006, -0.7, 0.7); thv = 0; } });
  const up = () => {
    if (!drag) return;
    if (!drag.moved) { thv += (Math.random() < 0.5 ? -1 : 1) * 7; sq = 0.8; sfx.boing(); H.thump(); say(); }
    else { sfx.boing(0.8); H.pop(); award(5, 'Flicked Baron', 'flick'); }
    drag = null;
  };
  head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  function say() {
    if (!reels.length) return;
    line = (line + 1) % reels.length; const r = reels[line];
    bub.querySelector('.bb-t').textContent = r.title;
    bub.querySelector('.bb-p').textContent = `${r.player} · ${r.show}`;
    bub.classList.remove('on'); void bub.offsetWidth; bub.classList.add('on');
    award(20, `Story from ${r.player.split(' ').pop()}`, 'line-' + r.id);
  }
  bub.querySelector('.bb-go').addEventListener('click', () => { if (line >= 0) emit('playReel', reels[line].id); });
  const L = loop((dt) => {
    if (!drag) { thv += (-140 * th - 2.6 * thv) * dt; th += thv * dt; }
    const sg = Math.sign(th); if (sg !== lastSign && Math.abs(thv) > 1.2) { sfx.tick(); H.tick(); } lastSign = sg;
    sqv += (220 * (1 - sq) - 12 * sqv) * dt; sq += sqv * dt;
    head.style.transform = `rotate(${th}rad) scale(${2 - sq}, ${sq})`;
  });
  return { show() { root.style.display = ''; L.set(true); }, hide() { root.style.display = 'none'; L.set(false); } };
}

// ---------------- Bloom Bar: crack the chocolate shell, get a truck drop code ----------------
const FLAVOURS = [['Cherry', 'img/bar-red.webp'], ['Lime', 'img/bar-green.webp'], ['Blue razz', 'img/bar-blue.webp'], ['Lemon', 'img/bar-gold.webp']];
export function bloomBar(box) {
  const root = el('div', 'toy-bar');
  root.innerHTML = `<canvas></canvas><div class="bar-ui"><span class="bar-fl"></span><button class="bar-next">Another bar</button></div><p class="toy-hint">Tap the shell to crack it. Two taps a piece.</p>`;
  box.appendChild(root);
  const cv = root.querySelector('canvas'), cx = cv.getContext('2d'), flEl = root.querySelector('.bar-fl');
  let fi = (S.barFl || 0) % 4, img = null, shards = [], falling = [], W = 0, Hh = 0, scale = 1, ox = 0, oy = 0, done = false, bitesLeft = 0;
  async function setup() {
    done = false; falling = [];
    img = await loadImg(FLAVOURS[fi][1]); flEl.textContent = `Bloom Bar · ${FLAVOURS[fi][0]}`;
    const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const a = g.getImageData(0, 0, w, h).data;
    // the shell covers the bloom, not the stick
    const rowW = new Array(h).fill(0); let maxW = 0;
    for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 140) n++; rowW[y] = n; maxW = Math.max(maxW, n); }
    let stickTop = h; for (let y = h - 1; y > 0; y--) { if (rowW[y] > maxW * 0.3) { stickTop = y + 1; break; } }
    const inMask = (x, y) => y < stickTop && a[(y * w + x) * 4 + 3] > 140;
    const seeds = []; let tries = 0;
    while (seeds.length < 20 && tries++ < 5000) { const x = Math.random() * w | 0, y = Math.random() * stickTop | 0; if (inMask(x, y) && seeds.every((s) => Math.hypot(s.x - x, s.y - y) > 42)) seeds.push({ x, y }); }
    const cell = new Int16Array(w * h).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inMask(x, y)) { let b = 0, bd = 1e9; for (let i = 0; i < seeds.length; i++) { const d = (seeds[i].x - x) ** 2 + (seeds[i].y - y) ** 2; if (d < bd) { bd = d; b = i; } } cell[y * w + x] = b; }
    // shading: a dome from the distance to the bloom's edge
    let top = 0, bot = stickTop;
    shards = seeds.map((sd, i) => {
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let y = top; y < bot; y++) for (let x = 0; x < w; x++) if (cell[y * w + x] === i) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
      const sw = x1 - x0 + 1, shh = y1 - y0 + 1, mk = (cracked) => {
        const s = document.createElement('canvas'); s.width = sw; s.height = shh; const sg = s.getContext('2d'), id = sg.createImageData(sw, shh), d = id.data;
        for (let y = 0; y < shh; y++) for (let x = 0; x < sw; x++) {
          const X = x + x0, Y = y + y0; if (cell[Y * w + X] !== i) continue;
          const nb = [cell[Y * w + X - 1], cell[Y * w + X + 1], cell[(Y - 1) * w + X], cell[(Y + 1) * w + X]];
          const edge = nb.some((v) => v !== i && v !== -1), rim = nb.some((v) => v === -1);
          const u = X / w, v = Y / stickTop, hl = Math.max(0, 1 - Math.hypot(u - 0.34, v - 0.26) / 0.22), n = (Math.random() - 0.5) * 10;
          let r = 70 + 30 * (1 - v) + 150 * hl * hl + n, gg = 40 + 18 * (1 - v) + 120 * hl * hl + n * 0.7, b = 26 + 10 * (1 - v) + 100 * hl * hl + n * 0.5;
          if (rim) { r *= 0.6; gg *= 0.6; b *= 0.6; }
          if (cracked && edge) { r = 24; gg = 12; b = 8; }
          const o = (y * sw + x) * 4; d[o] = clamp(r, 0, 255); d[o + 1] = clamp(gg, 0, 255); d[o + 2] = clamp(b, 0, 255); d[o + 3] = 255;
        }
        sg.putImageData(id, 0, 0);
        if (cracked) { sg.strokeStyle = 'rgba(15,6,3,.9)'; sg.lineWidth = 1.4; sg.beginPath(); let px = sd.x - x0, py = sd.y - y0; sg.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (Math.random() - 0.5) * sw * 0.5; py += (Math.random() - 0.5) * shh * 0.5; sg.lineTo(px, py); } sg.stroke(); }
        return s;
      };
      return { i, x0, y0, sw, shh, intact: mk(false), cracked: mk(true), hp: 2 };
    }).filter((s) => s.sw > 2);
    bitesLeft = shards.length; cellMap = { cell, w, h };
    resize();
  }
  let cellMap = null;
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = r.width; Hh = r.height; cv.width = W * dpr; cv.height = Hh * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!img) return; scale = Math.min((Hh * 0.86) / img.height, (W * 0.8) / img.width); ox = (W - img.width * scale) / 2; oy = (Hh - img.height * scale) / 2 - 10;
  }
  new ResizeObserver(resize).observe(cv);
  cv.addEventListener('pointerdown', (e) => {
    audio(); if (!cellMap || done) return; const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) - ox) / scale | 0, y = ((e.clientY - r.top) - oy) / scale | 0;
    if (x < 0 || y < 0 || x >= cellMap.w || y >= cellMap.h) return; const id = cellMap.cell[y * cellMap.w + x]; if (id < 0) return;
    const s = shards.find((q) => q.i === id); if (!s || s.hp <= 0) return; hitShard(s, e.clientX - r.left);
  });
  function hitShard(s, px) {
    s.hp--; if (s.hp === 1) { sfx.crack(0.8); H.crack(); s.jig = 1; return; }
    sfx.crunch(); H.pop(); bitesLeft--;
    falling.push({ s, x: ox + s.x0 * scale, y: oy + s.y0 * scale, vx: (px > W / 2 ? 1 : -1) * (60 + Math.random() * 120), vy: -120 - Math.random() * 120, r: 0, vr: (Math.random() - 0.5) * 8 });
    if (bitesLeft <= 0) finish();
  }
  function finish() {
    done = true; sfx.level(); H.level();
    const code = 'HOTG-' + (1000 + Math.floor(Math.random() * 9000));
    S.barCodes = (S.barCodes || []).concat(code).slice(-5); save();
    award(100, 'Cracked a Bloom Bar', 'bar-' + fi);
    setTimeout(() => openSheet({ title: `Bloom Bar · ${FLAVOURS[fi][0]}`, line: 'Show this code at the truck.', img: FLAVOURS[fi][1], extra: `<div class="code">${code}</div>`, href: '#drops', go: 'See the truck' }), 600);
  }
  root.querySelector('.bar-next').addEventListener('click', () => { fi = (fi + 1) % 4; S.barFl = fi; save(); sfx.pop(fi * 2); H.press(); setup(); });
  const L = loop((dt) => {
    if (!img) return; cx.clearRect(0, 0, W, Hh);
    cx.save(); cx.fillStyle = 'rgba(90,58,16,.13)'; cx.beginPath(); cx.ellipse(W / 2, oy + img.height * scale + 4, img.width * scale * 0.32, 9, 0, 0, 7); cx.fill(); cx.restore();
    cx.drawImage(img, ox, oy, img.width * scale, img.height * scale);
    for (const s of shards) { if (s.hp <= 0) continue; let jx = 0; if (s.jig) { s.jig *= Math.exp(-10 * dt); jx = Math.sin(performance.now() / 20) * 2 * s.jig; }
      cx.drawImage(s.hp === 1 ? s.cracked : s.intact, ox + s.x0 * scale + jx, oy + s.y0 * scale, s.sw * scale, s.shh * scale); }
    for (const f of falling) { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; cx.save(); cx.translate(f.x + f.s.sw * scale / 2, f.y + f.s.shh * scale / 2); cx.rotate(f.r); cx.drawImage(f.s.cracked, -f.s.sw * scale / 2, -f.s.shh * scale / 2, f.s.sw * scale, f.s.shh * scale); cx.restore(); }
    falling = falling.filter((f) => f.y < Hh + 200);
  });
  setup();
  return { show() { root.style.display = ''; L.set(true); resize(); }, hide() { root.style.display = 'none'; L.set(false); } };
}

// ---------------- Baron's awards: rub the dust off each plaque ----------------
const AWARDS = [['award-pick.webp', 'No. 3 pick'], ['award-aa.webp', 'All-American'], ['award-allstar.webp', 'All-Star'], ['award-allnba.webp', 'All-NBA'], ['award-steals.webp', 'Steals leader'], ['award-potm.webp', 'Player of the Month']];
export function awards(box) {
  const root = el('div', 'toy-aw');
  root.innerHTML = `<div class="aw-frame"><img class="aw-img" alt=""><canvas class="aw-dust"></canvas><div class="aw-shine"></div></div>
    <div class="aw-nav"><button class="aw-prev" aria-label="Previous">‹</button><div class="aw-cap"></div><button class="aw-next" aria-label="Next">›</button></div>
    <div class="aw-dots"></div><p class="toy-hint">Rub a plaque to polish it.</p>`;
  box.appendChild(root);
  const im = root.querySelector('.aw-img'), dust = root.querySelector('.aw-dust'), dc = dust.getContext('2d'), frame = root.querySelector('.aw-frame'), shine = root.querySelector('.aw-shine'), cap = root.querySelector('.aw-cap'), dots = root.querySelector('.aw-dots');
  let k = 0, rubbing = false, lastRub = 0, checkN = 0;
  S.polished = S.polished || {};
  dots.innerHTML = AWARDS.map(() => '<i></i>').join('');
  function draw(force) {
    const [f, name] = AWARDS[k]; im.src = 'img/' + f; const done = S.polished[f];
    cap.textContent = done ? `${name} · polished` : name;
    [...dots.children].forEach((d, i) => { d.classList.toggle('on', i === k); d.classList.toggle('ok', !!S.polished[AWARDS[i][0]]); });
    const r = { width: frame.clientWidth, height: frame.clientHeight }; if (dust.width === r.width && dust.height === r.height && draw.k === k && !force) return; draw.k = k; dust.width = r.width; dust.height = r.height;
    dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dust.width, dust.height);
    if (!done) { dc.fillStyle = 'rgba(150,132,104,.78)'; dc.fillRect(0, 0, dust.width, dust.height);
      for (let i = 0; i < 900; i++) { dc.fillStyle = `rgba(${90 + Math.random() * 60},${80 + Math.random() * 50},${60 + Math.random() * 40},${Math.random() * 0.35})`; dc.fillRect(Math.random() * dust.width, Math.random() * dust.height, 2 + Math.random() * 6, 1 + Math.random() * 3); } }
    frame.style.transform = '';
  }
  function rub(e) {
    const r = { width: dust.width, height: dust.height }, x = e.offsetX * dust.width / (dust.clientWidth || 1), y = e.offsetY * dust.height / (dust.clientHeight || 1);
    dc.globalCompositeOperation = 'destination-out'; dc.fillStyle = '#000'; dc.beginPath(); dc.arc(x, y, 30, 0, 7); dc.fill();
    frame.style.transform = `perspective(700px) rotateY(${(x / r.width - 0.5) * 16}deg) rotateX(${-(y / r.height - 0.5) * 12}deg)`;
    const t = performance.now(); if (t - lastRub > 70) { lastRub = t; sfx.rub(); H.tick(); }
    if (++checkN % 8 === 0) { const d = dc.getImageData(0, 0, dust.width, dust.height).data; let n = 0, c = 0; for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] < 40) c++; } if (c / n > 0.5) polish(); }
  }
  function polish() {
    const [f, name] = AWARDS[k]; if (S.polished[f]) return; S.polished[f] = 1; save(); rubbing = false; frame.style.transform = '';
    dc.clearRect(0, 0, dust.width, dust.height); shine.classList.remove('go'); void shine.offsetWidth; shine.classList.add('go'); sfx.shine(); H.pop();
    award(40, `Polished ${name}`, 'aw-' + f); draw(true);
    if (AWARDS.every(([g]) => S.polished[g])) setTimeout(() => openSheet({ title: "Baron's awards", line: 'All six polished. His career, year by year, is in Your Career.', img: 'img/award-allstar.webp', href: '/hotg/career/', go: 'Open Your Career' }), 900);
  }
  dust.addEventListener('pointerdown', (e) => { audio(); dust.setPointerCapture(e.pointerId); rubbing = true; rub(e); });
  dust.addEventListener('pointermove', (e) => { if (rubbing) rub(e); });
  const stop = () => { rubbing = false; frame.style.transform = ''; };
  dust.addEventListener('pointerup', stop); dust.addEventListener('pointercancel', stop);
  root.querySelector('.aw-prev').addEventListener('click', () => { k = (k + AWARDS.length - 1) % AWARDS.length; sfx.tick(); H.tick(); draw(true); });
  root.querySelector('.aw-next').addEventListener('click', () => { k = (k + 1) % AWARDS.length; sfx.tick(); H.tick(); draw(true); });
  new ResizeObserver(() => draw()).observe(frame);
  return { show() { root.style.display = ''; draw(true); }, hide() { root.style.display = 'none'; } };
}

// ---------------- Street sign: spin the blades on the pole ----------------
export function sign(box) {
  const root = el('div', 'toy-sign');
  const blade = (a, b) => `<div class="sg-blade"><img class="sg-f" src="${a}" alt=""><img class="sg-b" src="${b}" alt=""></div>`;
  root.innerHTML = `<div class="sg-scene"><div class="sg-spin">${blade('img/blade-baron.webp', 'img/blade-baron.webp')}<div class="sg-low">${blade('img/blade-hotg.webp', 'img/blade-hotg.webp')}</div></div><div class="sg-pole"></div><div class="sg-foot"></div></div><p class="toy-hint">Spin the sign. Tap it to walk the street.</p>`;
  box.appendChild(root);
  const spinEl = root.querySelector('.sg-spin'), scene = root.querySelector('.sg-scene');
  let a = 0, v = 0, drag = null, lastQ = 0, total = 0;
  scene.addEventListener('pointerdown', (e) => { audio(); scene.setPointerCapture(e.pointerId); drag = { x: e.clientX, a0: a, t: performance.now(), moved: false, hist: [{ t: performance.now(), x: e.clientX }] }; v = 0; H.press(); });
  scene.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; a = drag.a0 + dx * 0.9; drag.hist.push({ t: performance.now(), x: e.clientX }); if (drag.hist.length > 6) drag.hist.shift(); });
  const up = () => {
    if (!drag) return;
    if (drag.moved) { const h = drag.hist, dt = (h[h.length - 1].t - h[0].t) / 1000; v = dt > 0 ? ((h[h.length - 1].x - h[0].x) / dt) * 0.9 : 0; }
    else { v += 900; sfx.thump(0.5); setTimeout(() => openSheet({ title: 'Baron Davis Blvd', line: 'Walk the HOTG world as Baron.', img: 'img/world.webp', cover: true, href: '/hotg/world/', go: 'Open HOTG World' }), 700); }
    drag = null;
  };
  scene.addEventListener('pointerup', up); scene.addEventListener('pointercancel', up);
  const L = loop((dt) => {
    if (!drag) { a += v * dt; v *= Math.exp(-1.4 * dt); if (Math.abs(v) < 20) { const tgt = Math.round(a / 90) * 90; v += (40 * (tgt - a) - 9 * v) * dt; } }
    const q = Math.round(a / 90); if (q !== lastQ) { total += Math.abs(q - lastQ); lastQ = q; sfx.tick(); H.tick(); if (total >= 20) award(20, 'Spun the sign', 'sign'); }
    spinEl.style.transform = `rotateY(${a}deg)`;
  });
  return { show() { root.style.display = ''; L.set(true); }, hide() { root.style.display = 'none'; L.set(false); } };
}

// ---------------- The truck: scroll the menu board, ring the window bell ----------------
export function truck(box) {
  const root = el('div', 'toy-truck');
  root.innerHTML = `<div class="tk-win"><div class="tk-board"><img src="img/truck.webp" alt="HOTG truck menu" draggable="false"></div></div>
    <button class="tk-bell" aria-label="Ring the bell"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm0 19a2.5 2.5 0 0 0 2.4-2h-4.8A2.5 2.5 0 0 0 12 22z"/></svg>Ring the window</button>
    <p class="toy-hint">Drag the menu. Merch is sold only at the truck.</p>`;
  box.appendChild(root);
  const win = root.querySelector('.tk-win'), board = root.querySelector('.tk-board');
  let y = 0, v = 0, drag = null, maxY = 0, lastTick = 0;
  const measure = () => { maxY = Math.max(0, board.offsetHeight - win.clientHeight); };
  board.querySelector('img').addEventListener('load', measure); new ResizeObserver(measure).observe(win);
  win.addEventListener('pointerdown', (e) => { audio(); win.setPointerCapture(e.pointerId); drag = { y: e.clientY, y0: y, hist: [{ t: performance.now(), y: e.clientY }] }; v = 0; });
  win.addEventListener('pointermove', (e) => { if (!drag) return; y = drag.y0 - (e.clientY - drag.y); drag.hist.push({ t: performance.now(), y: e.clientY }); if (drag.hist.length > 6) drag.hist.shift(); });
  const up = () => { if (!drag) return; const h = drag.hist, dt = (h[h.length - 1].t - h[0].t) / 1000; v = dt > 0 ? -(h[h.length - 1].y - h[0].y) / dt : 0; drag = null; award(10, 'Read the menu', 'menu'); };
  win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up);
  root.querySelector('.tk-bell').addEventListener('click', () => {
    audio(); sfx.honk(); H.thump(); win.classList.remove('bump'); void win.offsetWidth; win.classList.add('bump'); award(10, 'Rang the window', 'bell');
    setTimeout(() => openSheet({ title: 'The truck', line: 'Merch drops are sold only at the truck. Numbered. Never restocked.', img: 'img/truck.webp', cover: true, href: '#drops', go: 'See the drops' }), 500);
  });
  const L = loop((dt) => {
    if (!drag) { y += v * dt; v *= Math.exp(-3 * dt); if (y < 0) { v += (-y * 80 - v * 12) * dt; } if (y > maxY) { v += ((maxY - y) * 80 - v * 12) * dt; } }
    if (Math.abs(y - lastTick) > 90) { lastTick = y; sfx.tick(); H.tick(); }
    board.style.transform = `translateY(${-y}px)`;
  });
  return { show() { root.style.display = ''; L.set(true); measure(); }, hide() { root.style.display = 'none'; L.set(false); } };
}
