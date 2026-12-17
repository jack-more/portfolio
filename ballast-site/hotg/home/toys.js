// The piece you play with in each section of the HOTG home.
// Front Row: Gilbert Arenas in 3D, talking in his own podcast voice.
// Reels: a phone player with the transcript read along.
// Archive: newspaper clippings that unfold.
// On Court: map pins, the fan card at the truck, the shorts rack.
import { S, save, sfx, H, audio, award, petal, url } from './feel.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ======================= FRONT ROW =======================
const MOUTHS = ['grin', 'laugh', 'O', 'open', 'shout', 'talk'];
const shapeFor = (w) => { const v = (w.toLowerCase().match(/[aeiouy]/) || [''])[0]; return v === 'o' || v === 'u' ? 'O' : v === 'a' ? 'open' : 'talk'; };

export async function frontRow(box) {
  const voice = await (await fetch(url('hotg/bloom/cast/voice/gilbert.json'))).json();
  const lines = Object.entries(voice);
  box.innerHTML = `
    <div class="tbl__stage">
      <canvas class="tbl__cv" tabindex="0" aria-label="Gilbert Arenas. Press to hear him."></canvas>
      <div class="tbl__cap"><b>Gilbert Arenas</b><span>Gil's Arena</span><p class="tbl__line"></p></div>
      <p class="tbl__hint">Tap him to hear him. Drag to turn him.</p>
      <p class="tbl__load mono">Loading Gilbert…</p>
    </div>
    <div class="tbl__side">
      <h3>At the table</h3>
      <p class="tbl__n">Lines from Gil's Arena, in his own voice.</p>
      <ul class="tbl__tapes">${lines.map(([id, L], i) => `<li><button type="button" class="tape tbl__tape" data-i="${i}"><img src="${url('hotg/room/img/h25/gil.webp')}" alt=""><span>“${esc(L.words.slice(0, 9).map((w) => w[0]).join(' '))}…”<small>${mmss(L.dur)}</small></span><i class="pl"></i></button></li>`).join('')}</ul>
      <h3>Next at the table</h3>
      <ul class="tbl__seats">${[['nick', 'Nick Young'], ['barnes', 'Matt Barnes'], ['jackson', 'Stephen Jackson'], ['blake', 'Blake Griffin']].map(([h, n]) => `<li><img src="${url(`hotg/room/img/h25/${h}.webp`)}" alt="" loading="lazy"><span>${n}</span></li>`).join('')}</ul>
    </div>`;
  const cv = box.querySelector('canvas'), stage = box.querySelector('.tbl__stage'), cap = box.querySelector('.tbl__cap'), lineEl = box.querySelector('.tbl__line');
  const tapes = [...box.querySelectorAll('.tbl__tape')];
  const au = new Audio(); au.preload = 'auto';
  let speaking = null, li = 0;
  function say(i = li) {
    audio(); i = i % lines.length; li = i + 1;
    const [id, L] = lines[i];
    au.src = url(L.src.replace(/^cast\//, 'hotg/bloom/cast/')); au.currentTime = 0; au.play().catch(() => {});
    speaking = L; cap.classList.add('on'); tapes.forEach((t, k) => t.classList.toggle('on', k === i));
    lineEl.innerHTML = L.words.map(([w], k) => `<span data-i="${k}">${esc(w)}</span>`).join(' ');
    if (T) T.hop(); H.pop(); sfx.pop(5, 0.35);
    S.heard = S.heard || {}; if (!S.heard[id]) { S.heard[id] = 1; save(); }
    petal('front-row', 1, 'Heard Gilbert Arenas');
  }
  au.addEventListener('ended', () => { speaking = null; tapes.forEach((t) => t.classList.remove('on')); if (T) T.mouth('grin'); setTimeout(() => { if (!speaking) cap.classList.remove('on'); }, 1600); });
  tapes.forEach((t) => t.addEventListener('click', () => say(+t.dataset.i)));
  let T = null;
  const start = async () => { T = await figure(cv, stage, { glb: url('hotg/bloom/cast/gilbert_arenas.podcast.gltf.json'), key: 'gilbert_arenas', onTap: () => say(), getSpeech: () => speaking && !au.paused ? { L: speaking, t: au.currentTime } : null, lineEl });
    box.querySelector('.tbl__load').remove(); };
  new IntersectionObserver((en, ob) => { if (en[0].isIntersecting) { ob.disconnect(); start(); } }, { rootMargin: '300px' }).observe(stage);
}

async function figure(cv, stage, { glb, key, onTap, getSpeech, lineEl }) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('../../hero/vendor/jsm/loaders/GLTFLoader.js');
  const { RoomEnvironment } = await import('../../hero/vendor/jsm/environments/RoomEnvironment.js');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.NeutralToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.8;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.01, 50);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(1.2, 3, 2.2); sun.castShadow = true; sun.shadow.radius = 5;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 8 }); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9cc8fb, 0.5));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.ShadowMaterial({ color: 0x123a7a, opacity: 0.22 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const turn = new THREE.Group(); scene.add(turn);
  const J = {}; let height = 1;
  const g = await new GLTFLoader().loadAsync(glb);
  const m = g.scene; turn.add(m);
  const pre = THREE.PropertyBinding.sanitizeNodeName(key + '.');
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (o.name.startsWith(pre)) J[o.name.slice(pre.length)] = o; });
  const b = new THREE.Box3().setFromObject(m), c = new THREE.Vector3(); b.getCenter(c); height = b.max.y - b.min.y;
  m.position.set(-c.x, -b.min.y, -c.z);
  for (const k of ['head', 'neck', 'chest', 'waist']) if (J[k]) J[k].userData.q0 = J[k].quaternion.clone();
  const mouth = (s) => MOUTHS.forEach((k) => { if (J['m' + k]) J['m' + k].visible = k === s; }); mouth('grin');
  function resize() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h;
    const fit = Math.max(1, 0.75 / cam.aspect);
    cam.position.set(0, height * 0.62, height * 3.3 * fit); cam.lookAt(0, height * 0.48, 0); cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(cv); resize();

  let yaw = -0.35, yawV = 0, drag = null, wob = 0, wobV = 0, hop = 0, hopV = 0, sq = 0, sqV = 0;
  const look = new THREE.Vector2(), lookT = new THREE.Vector2(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitPart = (e) => { const bb = cv.getBoundingClientRect(); ndc.set(((e.clientX - bb.left) / bb.width) * 2 - 1, -((e.clientY - bb.top) / bb.height) * 2 + 1); ray.setFromCamera(ndc, cam); const h = ray.intersectObject(turn, true)[0]; return h ? (h.point.y > height * 0.72 ? 'head' : 'body') : null; };
  cv.addEventListener('pointerdown', (e) => { audio(); cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y0: yaw, moved: false, part: hitPart(e), k: Math.round(yaw / (Math.PI / 4)) }; yawV = 0; sqV -= 3; H.press(); sfx.squish(); });
  cv.addEventListener('pointermove', (e) => {
    const bb = cv.getBoundingClientRect(); lookT.set(((e.clientX - bb.left) / bb.width - 0.5) * 2, ((e.clientY - bb.top) / bb.height - 0.35) * 2);
    if (!drag) { cv.style.cursor = hitPart(e) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - drag.x; if (Math.abs(dx) > 8) drag.moved = true;
    if (drag.moved) { const ny = drag.y0 + dx * 0.012; yawV = (ny - yaw) / 0.016; yaw = ny; const k = Math.round(yaw / (Math.PI / 4)); if (k !== drag.k) { drag.k = k; sfx.tick(); H.tick(); } }
  });
  const up = () => { if (!drag) return; if (!drag.moved) { if (drag.part === 'head') { wobV = 10; sfx.boing(); H.thump(); if (!getSpeech()) onTap(); } else onTap(); } drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('pointerleave', () => lookT.set(0, 0));
  cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } });

  let vis = false, last = performance.now(), tt = 0;
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) { last = performance.now(); requestAnimationFrame(frame); } }).observe(stage);
  const qa = new THREE.Quaternion(), e3 = new THREE.Euler();
  function frame(t) {
    if (!vis) return; requestAnimationFrame(frame);
    const dt = Math.min(0.033, (t - last) / 1000); last = t; tt += dt;
    if (!drag) { yawV *= Math.exp(-3 * dt); yaw += yawV * dt; if (Math.abs(yawV) < 0.4) yaw += (-0.35 + Math.round((yaw + 0.35) / (2 * Math.PI)) * 2 * Math.PI - yaw) * (1 - Math.exp(-1.4 * dt)); }
    wobV += (-90 * wob - 5 * wobV) * dt; wob += wobV * dt;
    hopV += (-260 * hop - 14 * hopV) * dt; hop += hopV * dt;
    sqV += (-220 * sq - 12 * sqV) * dt; sq += sqV * dt;
    turn.rotation.y = yaw; turn.position.y = Math.max(0, hop) * height; turn.scale.set(1 - sq * 0.04, 1 + sq * 0.06, 1 - sq * 0.04);
    look.lerp(lookT, 1 - Math.exp(-6 * dt));
    let talk = 0; const sp = getSpeech();
    if (sp) { const w = sp.L.words.find(([, a, bb]) => sp.t >= a && sp.t <= bb);
      if (w) { const ph = (sp.t - w[1]) / Math.max(0.08, w[2] - w[1]); mouth(ph < 0.75 ? shapeFor(w[0]) : 'talk'); talk = 1; } else mouth('grin');
      lineEl.querySelectorAll('span').forEach((s, i) => s.classList.toggle('on', sp.L.words[i][1] <= sp.t)); }
    if (J.head) { e3.set(look.y * 0.18 + Math.sin(tt * 9) * 0.035 * talk + wob * 0.5, look.x * 0.35, Math.sin(tt * 1.3) * 0.03 + wob * 0.35); J.head.quaternion.copy(J.head.userData.q0).multiply(qa.setFromEuler(e3)); }
    if (J.chest) { e3.set(Math.sin(tt * 2.1) * 0.015, look.x * 0.08, Math.sin(tt * 4.5) * 0.01 * talk); J.chest.quaternion.copy(J.chest.userData.q0).multiply(qa.setFromEuler(e3)); }
    r.render(scene, cam);
  }
  return { hop() { hopV = 1.2; }, mouth };
}

// question slips: the text folds into a slip and drops into the pile
export function askSlip(form, ta) {
  const pile = document.createElement('div'); pile.className = 'pile'; pile.innerHTML = '<i></i><i></i><i></i>';
  form.querySelector('.ask__f').appendChild(pile);
  form.addEventListener('submit', () => {
    const t = ta.value.trim(); if (!t) return;
    const a = ta.getBoundingClientRect(), p = pile.getBoundingClientRect();
    const s = document.createElement('div'); s.className = 'slip'; s.textContent = t;
    Object.assign(s.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.appendChild(s); sfx.paper(false); H.paper();
    requestAnimationFrame(() => { s.classList.add('fold'); s.style.transform = `translate(${p.left + p.width / 2 - a.left - a.width / 2}px,${p.top - a.top - a.height / 2 + 10}px) scale(.18) rotate(-8deg)`; });
    setTimeout(() => { s.remove(); pile.classList.remove('bump'); void pile.offsetWidth; pile.classList.add('bump'); sfx.thump(0.5); H.thump(); petal('front-row', 1, 'Asked the panel'); }, 720);
  }, true);
}

// ======================= REELS =======================
export async function reels(grid, heroPhones) {
  const list = await (await fetch(url('hotg/bloom/reels.json'))).json();
  const show = list.slice(0, 8);
  grid.innerHTML = show.map((r, i) => `<button type="button" class="rc" data-i="${i}" aria-label="Play ${esc(r.title)}"><img src="${url('hotg/bloom/' + r.poster)}" alt="" loading="lazy"><span class="rc__g"></span><div><b>${esc(r.title)}</b><small>${esc(r.player)} · ${esc(r.show)}</small></div><i class="rc__pl"></i></button>`).join('');
  if (heroPhones) heroPhones.insertAdjacentHTML('beforeend', list.slice(0, 2).map((r) => `<span class="ph9"><video muted loop playsinline preload="none" poster="${url('hotg/bloom/' + r.poster)}" data-src="${url('hotg/bloom/' + r.video)}" aria-label="${esc(r.title)}"></video></span>`).join(''));
  const cards = [...grid.querySelectorAll('.rc')];
  cards.forEach((c) => {
    const r = show[+c.dataset.i]; let v = null;
    if (FINE) {
      c.addEventListener('pointermove', (e) => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        c.style.transform = `perspective(700px) rotateY(${(x * 14).toFixed(2)}deg) rotateX(${(-y * 14).toFixed(2)}deg) translateZ(10px)`; c.style.setProperty('--gx', (x + 0.5) * 100 + '%'); c.style.setProperty('--gy', (y + 0.5) * 100 + '%'); });
      c.addEventListener('pointerenter', () => { sfx.tick(0.5); if (!v) { v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.src = url('hotg/bloom/' + r.video); c.insertBefore(v, c.querySelector('.rc__g')); } v.currentTime = 4; v.play().catch(() => {}); c.classList.add('hov'); });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; c.classList.remove('hov'); if (v) v.pause(); });
    }
    c.addEventListener('pointerdown', () => { c.classList.add('down'); H.press(); sfx.squish(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => c.addEventListener(ev, () => c.classList.remove('down')));
    c.addEventListener('click', () => player.open(+c.dataset.i, c));
  });

  // the player
  const pl = document.createElement('div'); pl.className = 'rp'; pl.setAttribute('role', 'dialog'); pl.setAttribute('aria-label', 'Reel player'); pl.hidden = true;
  pl.innerHTML = `<div class="rp__scrim"></div>
    <div class="rp__in">
      <div class="rp__ph"><video playsinline preload="auto"></video><span class="rp__bar"><b></b></span><span class="rp__paused">Paused</span>
        <span class="rp__nav"><button type="button" class="hk hk--l" data-d="-1" aria-label="Previous Reel">↑</button><button type="button" class="hk hk--l" data-d="1" aria-label="Next Reel">↓</button></span></div>
      <div class="rp__tx">
        <div class="win__bar"><img src="${url('hotg/img/marks/reels-col.png')}" alt=""><span class="rp__n"></span><span class="ln"></span><button type="button" class="rp__x" aria-label="Close">×</button></div>
        <div class="rp__b"><h3 class="rp__t"></h3><p class="rp__m mono"></p><p class="rp__s"></p><h4>Transcript</h4><div class="rp__lines"></div></div>
      </div>
    </div>`;
  document.body.appendChild(pl);
  const vid = pl.querySelector('video'), linesEl = pl.querySelector('.rp__lines'), bar = pl.querySelector('.rp__bar b'), ph = pl.querySelector('.rp__ph');
  const packs = {};
  let cur = -1, words = [], lastW = -1;
  async function load(i, dir = 0) {
    cur = (i + show.length) % show.length; const r = show[cur];
    pl.querySelector('.rp__n').textContent = `Reel ${cur + 1} of ${show.length}`;
    pl.querySelector('.rp__t').textContent = r.title;
    pl.querySelector('.rp__m').textContent = `${r.player} · ${r.show} · ${r.date}`;
    pl.querySelector('.rp__s').textContent = r.summary;
    if (dir) { ph.classList.remove('up', 'dn'); void ph.offsetWidth; ph.classList.add(dir > 0 ? 'up' : 'dn'); }
    vid.poster = url('hotg/bloom/' + r.poster); vid.src = url('hotg/bloom/' + r.video); vid.currentTime = 0; vid.play().catch(() => {});
    linesEl.innerHTML = '<p class="mono">Loading transcript…</p>'; words = []; lastW = -1;
    if (!packs[r.id]) packs[r.id] = fetch(url(`hotg/bloom/stories/${r.id}.json`)).then((x) => x.json()).catch(() => null);
    const pk = await packs[r.id]; if (cur !== (i + show.length) % show.length) return;
    if (!pk || !pk.lines) { linesEl.innerHTML = ''; return; }
    linesEl.innerHTML = pk.lines.map((L, li) => `<p data-s="${L.s}">${L.w.map((w, k) => { words.push({ s: w[1], e: w[2], li, k }); return `<span>${esc(w[0].trim())}</span>`; }).join(' ')}</p>`).join('');
    linesEl.querySelectorAll('p').forEach((p) => p.addEventListener('click', () => { vid.currentTime = +p.dataset.s; vid.play(); H.tick(); sfx.tick(); }));
  }
  vid.addEventListener('timeupdate', () => {
    if (vid.duration) bar.style.width = (vid.currentTime / vid.duration * 100) + '%';
    if (vid.duration && vid.currentTime / vid.duration > 0.5) petal('reels', 1, 'Watched a Reel');
  });
  (function follow() { requestAnimationFrame(follow); if (pl.hidden || !words.length) return; const t = vid.currentTime;
    let w = -1; for (let k = 0; k < words.length; k++) { if (words[k].s <= t) w = k; else break; }
    if (w === lastW) return; lastW = w; const spans = linesEl.querySelectorAll('span');
    spans.forEach((s, k) => s.classList.toggle('on', k <= w)); const p = w >= 0 ? spans[w].parentElement : null;
    linesEl.querySelectorAll('p').forEach((x) => x.classList.toggle('now', x === p));
    if (p) { const top = p.offsetTop - linesEl.clientHeight * 0.35; linesEl.scrollTo({ top, behavior: RM ? 'auto' : 'smooth' }); } })();
  vid.addEventListener('ended', () => { H.tick(); go(1); });
  vid.addEventListener('click', () => { if (vid.paused) { vid.play(); } else { vid.pause(); } ph.classList.toggle('paused', vid.paused); H.press(); sfx.key(); });
  vid.addEventListener('play', () => ph.classList.remove('paused'));
  function go(d) { sfx.swoosh(); H.tick(); load(cur + d, d); }
  pl.querySelectorAll('.rp__nav button').forEach((b) => b.addEventListener('click', () => go(+b.dataset.d)));
  let wheelAt = 0;
  ph.addEventListener('wheel', (e) => { e.preventDefault(); const n = performance.now(); if (n - wheelAt < 650 || Math.abs(e.deltaY) < 18) return; wheelAt = n; go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  let ty = null;
  ph.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  ph.addEventListener('touchmove', (e) => { if (ty === null) return; const d = e.touches[0].clientY - ty; ph.style.transform = `translateY(${d * 0.35}px)`; }, { passive: true });
  ph.addEventListener('touchend', (e) => { if (ty === null) return; const d = e.changedTouches[0].clientY - ty; ty = null; ph.style.transform = ''; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); });
  const close = () => { vid.pause(); pl.classList.remove('on'); document.documentElement.classList.remove('rp-open'); sfx.swoosh(); setTimeout(() => { pl.hidden = true; }, 320); };
  pl.querySelector('.rp__x').addEventListener('click', close); pl.querySelector('.rp__scrim').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (pl.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowDown') { e.preventDefault(); go(1); } if (e.key === 'ArrowUp') { e.preventDefault(); go(-1); } if (e.key === ' ') { e.preventDefault(); vid.click(); } });
  const player = {
    open(i, from) {
      pl.hidden = false; document.documentElement.classList.add('rp-open'); load(i);
      requestAnimationFrame(() => {
        if (from && !RM) { const a = from.getBoundingClientRect(), b = ph.getBoundingClientRect();
          ph.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, borderRadius: '16px' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.15)' }); }
        pl.classList.add('on');
      });
      sfx.pop(3); H.pop();
    },
  };
  return { list, player };
}

// ======================= ARCHIVE =======================
const ARC = 'hotg/img/marks/archive-col.png';
export async function archive(box) {
  const news = await (await fetch(url('hotg/archive/news.json'))).json();
  box.innerHTML = news.map((n, i) => `<article class="clip" style="--r:${[-1.2, 0.8, -0.4][i % 3]}deg">
    <button type="button" class="clip__top" aria-expanded="false"><span class="cut__o"><span>${esc(n.outlet)}</span><span>${esc(n.date_label)}</span></span><span class="clip__h">${esc(n.headline)}</span><span class="clip__tab">Unfold</span></button>
    <div class="clip__fold"><div class="clip__bot"><div class="clip__in">
      <p>${esc(n.fact)}</p><a class="cut__a" href="${esc(n.url)}" target="_blank" rel="noopener">Read the article</a>
      <a class="tape" href="${n.clip_id ? `https://www.youtube.com/watch?v=${esc(n.clip_id)}` : '#archive'}" target="_blank" rel="noopener"><img src="${url(ARC)}" alt=""><span>Told on ${esc(n.show)}<small>${esc(n.clip_title)}</small></span><i class="pl"></i></a>
    </div></div></div></article>`).join('');
  box.querySelectorAll('.clip').forEach((c) => {
    const b = c.querySelector('.clip__top');
    b.addEventListener('pointerdown', () => { H.press(); c.classList.add('down'); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => c.classList.remove('down')));
    b.addEventListener('click', () => {
      const open = !c.classList.contains('open'); c.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
      b.querySelector('.clip__tab').textContent = open ? 'Fold' : 'Unfold';
      sfx.paper(open); H.paper();
      if (open) { setTimeout(() => { sfx.tick(); H.tick(); }, 420); petal('archive', 1, 'Unfolded a clipping'); }
    });
  });
}

// ======================= ON COURT =======================
const PIN = { 1: 'Main court', 2: 'Second court', 3: 'The Bloom Bar truck', 4: 'Live podcast stage', 5: 'Signing tent', 6: 'Creator corner', 7: 'MC booth', 8: 'Food and drink', 9: 'Sponsor wall', 10: 'Entry' };
export function onCourt() {
  // pins: tap one to pop it and read what is there
  const pins = $('oc-pins'), tip = document.createElement('span'); tip.className = 'pin-tip'; pins.appendChild(tip);
  pins.querySelectorAll('i').forEach((p, k) => {
    p.setAttribute('role', 'button'); p.tabIndex = 0; p.setAttribute('aria-label', PIN[p.textContent]);
    const hitPin = () => { p.classList.remove('popd'); void p.offsetWidth; p.classList.add('popd'); sfx.pop(k % 8, 0.8); H.pop();
      tip.textContent = PIN[p.textContent]; tip.style.left = p.style.left; tip.style.top = p.style.top; tip.classList.remove('on'); void tip.offsetWidth; tip.classList.add('on'); };
    p.addEventListener('click', hitPin); p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hitPin(); } });
  });

  // the fan card: drag it onto the truck's window to tap in
  const panel = document.querySelector('.oc2__p[data-t="b"]'), truck = panel.querySelector('.truck');
  const wrap = document.createElement('div'); wrap.className = 'tap-in';
  truck.replaceWith(wrap); wrap.appendChild(truck);
  wrap.insertAdjacentHTML('beforeend', `<span class="tap-in__rd" aria-hidden="true"><i></i></span><span class="tap-in__drop" aria-hidden="true"></span>`);
  const card = document.createElement('button'); card.type = 'button'; card.className = 'fan';
  const num = S.fan || (S.fan = String(1000 + Math.floor(Math.random() * 9000))); save();
  card.innerHTML = `<span class="fan__bs bs"></span><span class="fan__t">HOTG fan card</span><span class="fan__n mono">No. ${num}</span><span class="fan__chip"></span>`;
  card.setAttribute('aria-label', 'Fan card. Drag it onto the truck window, or press to tap in.');
  panel.insertBefore(card, wrap.nextSibling);
  const rd = wrap.querySelector('.tap-in__rd');
  let d = null;
  const overReader = (x, y) => { const b = rd.getBoundingClientRect(); return x > b.left - 40 && x < b.right + 40 && y > b.top - 40 && y < b.bottom + 40; };
  card.addEventListener('pointerdown', (e) => { audio(); card.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, moved: false }; card.classList.add('held'); H.press(); sfx.squish(); });
  card.addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > 6) d.moved = true;
    card.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * 0.04}deg) scale(1.04)`;
    const near = overReader(e.clientX, e.clientY); if (near !== d.near) { d.near = near; rd.classList.toggle('near', near); if (near) { sfx.tick(); H.tick(); } } });
  const drop = (e) => { if (!d) return; const near = d.moved ? overReader(e.clientX, e.clientY) : true; d = null; card.classList.remove('held'); rd.classList.remove('near');
    card.style.transform = ''; if (near) tapIn(); };
  card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', () => { d = null; card.classList.remove('held'); card.style.transform = ''; });
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapIn(); } });
  card.addEventListener('click', (e) => e.preventDefault());
  const cs = ['red', 'orange', 'gold', 'green', 'teal', 'blue', 'purple', 'rose', 'cream', 'black'];
  function tapIn() {
    rd.classList.remove('ok'); void rd.offsetWidth; rd.classList.add('ok'); sfx.beep(); H.beep();
    const dr = wrap.querySelector('.tap-in__drop'), c = cs[Math.floor(Math.random() * cs.length)];
    dr.innerHTML = `<img src="${url(`hotg/img/home/shorts-${c}.webp`)}" alt="">`; dr.classList.remove('on'); void dr.offsetWidth; dr.classList.add('on');
    setTimeout(() => { sfx.thump(0.6); H.thump(); }, 520);
    petal('on-court', 1, 'Tapped in at the truck');
  }

  // the shorts rack: it drifts on its own; grab it and fling it
  const rack = $('mq'); rack.style.animation = 'none'; rack.parentElement.classList.add('rack');
  const row = rack.innerHTML; rack.innerHTML = row + row;
  let x = 0, v = -30, grab = null, lastSlot = 0, half = 0;
  const measure = () => { half = rack.scrollWidth / 2; }; measure(); addEventListener('resize', measure);
  rack.querySelectorAll('img').forEach((im) => im.addEventListener('load', measure, { once: true }));
  const slot = () => (rack.querySelector('img')?.getBoundingClientRect().width || 200) + 18;
  rack.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); rack.setPointerCapture(e.pointerId); grab = { x: e.clientX, x0: x, t: performance.now(), s: [] }; v = 0; H.press(); });
  rack.addEventListener('pointermove', (e) => { if (!grab) return; x = grab.x0 + (e.clientX - grab.x); const t = performance.now(); grab.s.push([t, x]); while (grab.s.length > 2 && t - grab.s[0][0] > 90) grab.s.shift(); });
  const let_go = () => { if (!grab) return; const s = grab.s; if (s.length > 1) { const [t0, x0] = s[0], [t1, x1] = s[s.length - 1]; v = (x1 - x0) / Math.max(0.016, (t1 - t0) / 1000); } grab = null; };
  rack.addEventListener('pointerup', let_go); rack.addEventListener('pointercancel', let_go);
  rack.addEventListener('dragstart', (e) => e.preventDefault());
  let last = performance.now(), vis = false;
  new IntersectionObserver(([en]) => { vis = en.isIntersecting; }).observe(rack);
  (function tick(t) { requestAnimationFrame(tick); const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!vis || !half) return;
    if (!grab) { v += (-30 - v) * (1 - Math.exp(-0.9 * dt)); x += v * dt; }
    if (x < -half) { x += half; if (grab) grab.x0 += half; } if (x > 0) { x -= half; if (grab) grab.x0 -= half; }
    rack.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    const k = Math.floor(-x / slot()); if (k !== lastSlot) { lastSlot = k; if (grab || Math.abs(v) > 120) { sfx.tick(0.5); H.tick(); } } })(last);
}
