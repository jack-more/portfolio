// The hero bloom: the HOTG mark as a solid 3D toy (bloom-mesh.json is cut from brand/current/mark-solid.svg).
// The outline of the mark is never changed. Each petal is a puffy dome with a back, the ball is a real ball.
// Press a petal and it pops in like a pop-it; press it again and it pops back out. Pop all eight and they reset.
// Drag to turn the bloom around, pinch or use the buttons to zoom, tap the ball to bounce it.
// Two petals per section, in the section's colour; a petal goes from pale to full colour when you open or use its section.
import * as THREE from 'three';
import { RoomEnvironment } from '../../hero/vendor/jsm/environments/RoomEnvironment.js';
import { S, SEC, ORDER, sfx, H, audio, award, on, url } from './feel.js';

const secOf = (ang) => (ang > 45 && ang <= 135 ? 'front-row' : ang > 225 && ang <= 315 ? 'archive' : ang > 135 && ang <= 225 ? 'on-court' : 'reels');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const REST = { yaw: -0.34, pitch: -0.16 };

// one pass of midpoint subdivision; old vertices keep their index, so 0..nb-1 is still the outline loop
function subdivide(pc) {
  const p = pc.p.slice(), d = pc.d.slice(), t = [], mid = new Map();
  const m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; let i = mid.get(k);
    if (i === undefined) { i = d.length; p.push((p[2 * a] + p[2 * b]) / 2, (p[2 * a + 1] + p[2 * b + 1]) / 2); d.push((d[a] + d[b]) / 2); mid.set(k, i); }
    return i; };
  for (let k = 0; k < pc.t.length; k += 3) { const a = pc.t[k], b = pc.t[k + 1], c = pc.t[k + 2], ab = m(a, b), bc = m(b, c), ca = m(c, a);
    t.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
  return { ...pc, p, d, t };
}

export async function heroBloom(canvas, { onPick, onGo, frame: framer } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(-2.2, 3.2, 4.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.01; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 14 });
  const rim = new THREE.DirectionalLight(0xcfe6ff, 1.3); rim.position.set(3, 1.5, -3.5);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x8fbcf5, 0.7));

  // rig bobs and hops, turn is where you have turned it, wob is the jelly wobble, toy holds the pieces
  const rig = new THREE.Group(), turn = new THREE.Group(), wob = new THREE.Group(), toy = new THREE.Group();
  scene.add(rig); rig.add(turn); turn.add(wob); wob.add(toy);
  const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(14,52,128,.55)'); g.addColorStop(0.5, 'rgba(14,52,128,.22)'); g.addColorStop(1, 'rgba(14,52,128,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = -1.18; m.renderOrder = -1; scene.add(m); return m; })();

  const petalMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.1, sheenRoughness: 0.45, sheenColor: new THREE.Color('#e3eeff'), vertexColors: true, envMapIntensity: 0.6 });
  const pebble = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 140 + Math.random() * 90 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1.2 + Math.random() * 2.2, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const ballMat = new THREE.MeshPhysicalMaterial({ color: '#C8581E', roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.28, bumpMap: pebble, bumpScale: 0.55, vertexColors: true, envMapIntensity: 0.95 });

  // a piece is a closed solid: top face, back face and a wall round the outline
  function buildPiece(src, isBall) {
    const pc = subdivide(src), n = pc.d.length, nb = pc.nb, N = 2 * n + 2 * nb;
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3).fill(1), uv = new Float32Array(N * 2), e = new Float32Array(n), b = new Float32Array(n);
    const E = isBall ? 0.028 : 0.06;
    let dmax = 0; for (let i = 0; i < n; i++) dmax = Math.max(dmax, pc.d[i]);
    for (let i = 0; i < n; i++) {
      const x = pc.p[2 * i], y = pc.p[2 * i + 1], d = pc.d[i];
      for (const o of [i, i + n]) { pos[3 * o] = x; pos[3 * o + 1] = y; uv[2 * o] = x * 3; uv[2 * o + 1] = y * 3; }
      const s = Math.min(d / E, 1); e[i] = Math.sqrt(1 - (1 - s) * (1 - s));
      const u = Math.min(d / dmax, 1); b[i] = 1 - (1 - u) * (1 - u);
    }
    // the distance field has a crease down the middle of each petal; relax it so the dome is round
    if (!isBall) {
      const nbr = Array.from({ length: n }, () => new Set());
      for (let k = 0; k < pc.t.length; k += 3) { const a = pc.t[k], c = pc.t[k + 1], d = pc.t[k + 2]; nbr[a].add(c).add(d); nbr[c].add(a).add(d); nbr[d].add(a).add(c); }
      const L = nbr.map((s) => [...s]), tb = new Float32Array(n);
      for (let it = 0; it < 36; it++) { for (let i = 0; i < n; i++) { if (i < nb) { tb[i] = 0; continue; } let s = 0; for (const j of L[i]) s += b[j]; tb[i] = b[i] * 0.3 + 0.7 * s / L[i].length; } b.set(tb); }
      let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, b[i]); for (let i = 0; i < n; i++) b[i] = Math.pow(b[i] / m, 0.8);
    }
    for (let k = 0; k < nb; k++) for (const o of [2 * n + k, 2 * n + nb + k]) { pos[3 * o] = pc.p[2 * k]; pos[3 * o + 1] = pc.p[2 * k + 1]; uv[2 * o] = pc.p[2 * k] * 3; uv[2 * o + 1] = pc.p[2 * k + 1] * 3; }
    const idx = [];
    for (let k = 0; k < pc.t.length; k += 3) { const a = pc.t[k]; let c2 = pc.t[k + 1], d = pc.t[k + 2];
      if ((pc.p[2 * c2] - pc.p[2 * a]) * (pc.p[2 * d + 1] - pc.p[2 * a + 1]) - (pc.p[2 * c2 + 1] - pc.p[2 * a + 1]) * (pc.p[2 * d] - pc.p[2 * a]) < 0) [c2, d] = [d, c2];
      idx.push(a, c2, d, a + n, d + n, c2 + n); }
    // the outline loop runs one way; work out which so the wall faces out
    let area = 0; for (let k = 0; k < nb; k++) { const j = (k + 1) % nb; area += pc.p[2 * k] * pc.p[2 * j + 1] - pc.p[2 * j] * pc.p[2 * k + 1]; }
    for (let k = 0; k < nb; k++) { const j = (k + 1) % nb, t0 = 2 * n + k, t1 = 2 * n + j, b0 = 2 * n + nb + k, b1 = 2 * n + nb + j;
      if (area > 0) idx.push(t0, b0, b1, t0, b1, t1); else idx.push(t0, b1, b0, t0, t1, b1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    return { g, e, b, n, nb, d: pc.d };
  }

  const WHITE = new THREE.Color('#ffffff'), cin = new THREE.Color(), cout = new THREE.Color(), tmp = new THREE.Color();
  function paint(P) {
    const c = P.geo.g.attributes.color.array, { b, n, nb } = P.geo, f = P.f;
    cin.copy(WHITE).lerp(P.col.c, 0.86 + 0.14 * f); cout.copy(P.col.c).lerp(P.col.d, 0.1 + 0.6 * f);
    const base = P.base || (P.base = new Float32Array(n * 3));
    for (let i = 0; i < n; i++) { const k = clamp((b[i] - 0.05) / 0.6, 0, 1); tmp.copy(cout).lerp(cin, k * k * (3 - 2 * k)); const sh = 0.9 + 0.12 * b[i];
      base[3 * i] = tmp.r * sh; base[3 * i + 1] = tmp.g * sh; base[3 * i + 2] = tmp.b * sh;
      const o = i + n; c[3 * o] = base[3 * i] * 0.82; c[3 * o + 1] = base[3 * i + 1] * 0.82; c[3 * o + 2] = base[3 * i + 2] * 0.82; }
    shade(P);
    for (let k = 2 * n; k < 2 * n + 2 * nb; k++) { c[3 * k] = cout.r * 0.72; c[3 * k + 1] = cout.g * 0.72; c[3 * k + 2] = cout.b * 0.72; }
    P.geo.g.attributes.color.needsUpdate = true;
  }
  // a popped petal is a cup, so its hollow sits in its own shadow
  function shade(P) {
    const c = P.geo.g.attributes.color.array, { b, n } = P.geo, base = P.base, cup = Math.max(0, -P.s);
    for (let i = 0; i < n; i++) { const m = 1 - 0.42 * cup * b[i]; c[3 * i] = base[3 * i] * m; c[3 * i + 1] = base[3 * i + 1] * m; c[3 * i + 2] = base[3 * i + 2] * m; }
    P.geo.g.attributes.color.needsUpdate = true;
  }
  // petal height: a rim all round, a dome on top that flips into a cup when popped (s from 1 down to IN)
  const T0 = 0.016, H0 = 0.08, H1 = 0.16, B0 = 0.06, B1 = 0.08, IN = -1;
  function shapePetal(P) {
    const pos = P.geo.g.attributes.position.array, { e, b, n, nb } = P.geo;
    for (let i = 0; i < n; i++) { pos[3 * i + 2] = T0 + e[i] * (H0 + P.s * H1 * b[i]); pos[3 * (i + n) + 2] = -(T0 + e[i] * (B0 + B1 * b[i])); }
    for (let k = 0; k < nb; k++) { pos[3 * (2 * n + k) + 2] = T0; pos[3 * (2 * n + nb + k) + 2] = -T0; }
    P.geo.g.attributes.position.needsUpdate = true; P.geo.g.computeVertexNormals(); if (P.base) shade(P);
  }
  let R = 0.466; const KZ = 0.8;
  function shapeBall(B, sq) {
    const pos = B.geo.g.attributes.position.array, { e, n, nb } = B.geo;
    const zt = (i) => { const x = pos[3 * i], y = pos[3 * i + 1]; return KZ * Math.sqrt(Math.max(0, R * R - x * x - y * y)) * (0.84 + 0.16 * e[i]); };
    for (let i = 0; i < n; i++) { const z = zt(i); pos[3 * i + 2] = z * sq; pos[3 * (i + n) + 2] = -z; }
    for (let k = 0; k < nb; k++) { const z = zt(k); pos[3 * (2 * n + k) + 2] = z * sq; pos[3 * (2 * n + nb + k) + 2] = -z; }
    B.geo.g.attributes.position.needsUpdate = true; B.geo.g.computeVertexNormals();
  }

  const data = await (await fetch(url('hotg/bloom/bloom-mesh.json'))).json();
  R = data.ball_r || R;
  const per = {};
  const petals = data.petals.map((pc, i) => {
    const sec = secOf(pc.ang), k = per[sec] = (per[sec] ?? -1) + 1;
    const geo = buildPiece(pc, false), m = new THREE.Mesh(geo.g, petalMat); m.castShadow = m.receiveShadow = true; m.userData = { kind: 'petal', i }; toy.add(m);
    const P = { m, geo, i, sec, k, s: 1, v: 0, tgt: 1, out: true, f: S.pet[sec][k] ? 1 : 0, col: { c: new THREE.Color(SEC[sec].c), d: new THREE.Color(SEC[sec].d) } };
    let x = 0, y = 0; for (let j = 0; j < pc.p.length; j += 2) { x += pc.p[j]; y += pc.p[j + 1]; } P.c = new THREE.Vector2(x * 2 / pc.p.length, y * 2 / pc.p.length);
    paint(P); shapePetal(P); return P;
  });
  const balls = data.ball.map((pc) => { const geo = buildPiece(pc, true), m = new THREE.Mesh(geo.g, ballMat); m.castShadow = m.receiveShadow = true; m.userData = { kind: 'ball' }; toy.add(m);
    const c = geo.g.attributes.color.array; for (let k = 2 * geo.n; k < 2 * geo.n + 2 * geo.nb; k++) { c[3 * k] = 0.16; c[3 * k + 1] = 0.08; c[3 * k + 2] = 0.05; }
    const B = { m, geo }; shapeBall(B, 1); return B; });
  // the dark core shows through the gaps between the ball's panels as its seams
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.96, 48, 32), new THREE.MeshStandardMaterial({ color: '#2a140b', roughness: 0.85 }));
  core.scale.z = KZ * 0.8; toy.add(core);
  const pickables = [...petals.map((p) => p.m), ...balls.map((b) => b.m)];

  // one label per section, by its two petals; it fades when that side faces away
  const box = canvas.parentElement, labels = {};
  ORDER.forEach((sec) => { const two = petals.filter((P) => P.sec === sec), c = two[0].c.clone().add(two[1].c).multiplyScalar(0.5 * 1.08);
    const l = document.createElement('button'); l.type = 'button'; l.className = 'bl3__lb'; l.style.setProperty('--c', SEC[sec].c); l.innerHTML = `<i></i>${SEC[sec].n}`;
    l.addEventListener('click', () => { H.press(); sfx.key(); onGo && onGo(sec); }); box.appendChild(l); labels[sec] = { el: l, c: new THREE.Vector3(c.x, c.y, 0.2) }; });
  const lv = new THREE.Vector3(), fz = new THREE.Vector3();
  function placeLabels() {
    const w = canvas.clientWidth, h = canvas.clientHeight; fz.set(0, 0, 1).applyQuaternion(turn.quaternion);
    const a = clamp((fz.z - 0.15) * 2.6, 0, 1) * clamp((1.75 - zoom) * 2, 0, 1);
    ORDER.forEach((s) => { const L = labels[s]; lv.copy(L.c); toy.localToWorld(lv); lv.project(camera);
      L.el.style.transform = `translate(${((lv.x + 1) / 2 * w).toFixed(1)}px,${((1 - lv.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`;
      L.el.style.opacity = a.toFixed(2); L.el.style.pointerEvents = a > 0.5 ? '' : 'none'; });
  }

  // ---------- state ----------
  let yaw = REST.yaw, pitch = REST.pitch, vy = 0, vp = 0, zoom = 1, zoomT = 1, idleT = 9, lastDet = 0;
  let tiltX = 0, tiltY = 0, tX = 0, tY = 0, wx = 0, wy = 0, wvx = 0, wvy = 0, hopY = 0, hopV = 0, sq = 1, sqV = 0, sqT = 1;
  let down = null, dragging = false, hover = null, busy = false;
  const ptrs = new Map();

  // ---------- picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(ev) { const r = canvas.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData : null; }
  function setHover(P) {
    if (P === hover) return;
    if (hover && hover.out && !busy) hover.tgt = 1;
    hover = P;
    if (P && P.out) { P.tgt = 1.14; sfx.tick(0.5); }
  }
  // a press nudges the whole bloom toward your finger, like pressing a real toy
  function nudge(P, k = 1) { wvx -= P.c.y * 3.2 * k; wvy += P.c.x * 3.2 * k; }

  function popPetal(P) {
    P.out = !P.out; P.tgt = P.out ? 1 : IN; P.v += P.out ? 9 : -10; nudge(P, P.out ? 0.6 : 1);
    if (P.out) { sfx.squish(); H.press(); } else { sfx.pop(P.i); H.pop(); }
    onPick && onPick(P.sec);
    if (!P.out && petals.every((q) => !q.out)) allPopped();
  }
  function allPopped() {
    busy = true; award(40, 'Popped all eight', 'popall');
    setTimeout(() => { sfx.level(); H.level(); vy += 9; hopV = 2.4; sqT = 0.8; setTimeout(() => (sqT = 1), 140);
      petals.forEach((P, j) => setTimeout(() => { P.out = true; P.tgt = 1; P.v += 11; sfx.pop(7 - j, 0.35); H.tick(); if (j === 7) busy = false; }, 300 + j * 80)); }, 380);
  }
  function bounce() { if (hopY > 0.02) return; hopV = 2.2; sqT = 0.72; setTimeout(() => (sqT = 1), 120); sfx.thump(0.8); H.thump(); award(5, 'Bounce', 'bounce'); }
  function setZoom(z) { zoomT = clamp(z, 0.75, 2.3); }

  // ---------- input ----------
  canvas.addEventListener('pointermove', (ev) => {
    if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (ptrs.size === 2 && down && down.pinch) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); setZoom(down.z0 * d / down.d0); zoom = zoomT; return; }
    const r = canvas.getBoundingClientRect();
    if (!down) {
      if (ev.pointerType === 'mouse') { const h = hit(ev); setHover(h && h.kind === 'petal' ? petals[h.i] : null); canvas.style.cursor = h ? 'pointer' : 'grab';
        tX = ((ev.clientX - r.left) / r.width - 0.5) * 0.3; tY = ((ev.clientY - r.top) / r.height - 0.5) * 0.22; }
      return;
    }
    const dx = ev.clientX - down.px, dy = ev.clientY - down.py;
    if (!dragging && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 8) { dragging = true; canvas.style.cursor = 'grabbing'; if (down.P) down.P.tgt = down.P.out ? 1 : IN; sqT = 1; }
    if (dragging) { const k = 5.2 / Math.max(260, r.width);
      yaw += dx * k; pitch = clamp(pitch + (ev.pointerType === 'touch' ? 0 : dy * k), -1.2, 1.05);
      const t = performance.now(), dt = Math.max(8, t - down.t) / 1000; vy = dx * k / dt; vp = ev.pointerType === 'touch' ? 0 : dy * k / dt; down.t = t; idleT = 0; detent(); }
    down.px = ev.clientX; down.py = ev.clientY;
  });
  canvas.addEventListener('pointerleave', () => { if (!down) { setHover(null); tX = tY = 0; } });
  canvas.addEventListener('pointerdown', (ev) => {
    audio(); ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; if (down && down.P) down.P.tgt = down.P.out ? 1 : IN; down = { pinch: true, d0: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z0: zoomT }; dragging = false; return; }
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    const h = hit(ev), P = h && h.kind === 'petal' ? petals[h.i] : null;
    down = { x: ev.clientX, y: ev.clientY, px: ev.clientX, py: ev.clientY, t: performance.now(), hit: h, P }; vy = vp = 0; idleT = 0;
    if (P) { P.tgt = P.out ? 0.5 : IN - 0.15; sfx.squish(); H.press(); nudge(P, 0.35); }
    if (h && h.kind === 'ball') { sqT = 0.82; H.press(); }
  });
  function release(ev) {
    ptrs.delete(ev.pointerId);
    if (!down) return;
    if (down.pinch) { if (ptrs.size === 0) down = null; return; }
    if (!dragging) { if (down.P && !busy) popPetal(down.P); else if (down.P) down.P.tgt = down.P.out ? 1 : IN; else if (down.hit && down.hit.kind === 'ball') bounce(); }
    else if (Math.abs(vy) > 12) award(10, 'Big spin', 'spin');
    if (down.hit && down.hit.kind === 'ball' && dragging) sqT = 1;
    dragging = false; down = null; canvas.style.cursor = '';
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', (ev) => { ptrs.delete(ev.pointerId); if (down && down.P) down.P.tgt = down.P.out ? 1 : IN; sqT = 1; dragging = false; down = null; });
  canvas.addEventListener('dblclick', (ev) => { const h = hit(ev); if (!h) setZoom(zoomT > 1.3 ? 1 : 1.7); });
  // a trackpad pinch arrives as a wheel event with ctrlKey; a plain wheel still scrolls the page
  canvas.addEventListener('wheel', (ev) => { if (!ev.ctrlKey) return; ev.preventDefault(); setZoom(zoomT * Math.exp(-ev.deltaY * 0.01)); zoom = zoomT; }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const k = e.key; if (!(k >= '1' && k <= '8')) idleT = 0;
    if (k >= '1' && k <= '8') { audio(); popPetal(petals[+k - 1]); e.preventDefault(); return; }
    if (k === 'ArrowRight') vy = 4; else if (k === 'ArrowLeft') vy = -4; else if (k === 'ArrowUp') vp = -3; else if (k === 'ArrowDown') vp = 3;
    else if (k === '+' || k === '=') setZoom(zoomT * 1.2); else if (k === '-') setZoom(zoomT / 1.2); else if (k === '0') reset();
    else if (k >= '1' && k <= '8') { audio(); popPetal(petals[+k - 1]); } else if (k === ' ' || k === 'Enter') { audio(); bounce(); } else return;
    e.preventDefault();
  });
  function detent() { const k = Math.round(yaw / (Math.PI / 4)); if (k !== lastDet) { lastDet = k; sfx.tick(0.7); H.tick(); } }
  function reset() { idleT = 9; setZoom(1); vy = vp = 0; }

  function fill(P) { const t0 = performance.now(), f0 = P.f; P.v += 12; const st = () => { const k = Math.min(1, (performance.now() - t0) / 800); P.f = f0 + (1 - f0) * k * k * (3 - 2 * k); paint(P); if (k < 1) requestAnimationFrame(st); }; st(); }
  on('petal', ({ sec, k }) => { const P = petals.find((p) => p.sec === sec && p.k === k); if (P) fill(P); });
  on('fullbloom', () => { vy += 14; hopV = 2.2; sfx.level(); H.level(); petals.forEach((P, j) => setTimeout(() => { P.v += 14; sfx.pop(j, 0.4); }, 260 + j * 85)); });

  // ---------- loop ----------
  let D0 = 6;
  function resize() {
    const W = Math.max(1, canvas.clientWidth), Ht = Math.max(1, canvas.clientHeight);
    renderer.setSize(W, Ht, false); camera.aspect = W / Ht;
    const f = framer ? framer(W, Ht) : { cx: W / 2, cy: Ht / 2, r: Math.min(W, Ht) * 0.4 };
    D0 = (Ht / 2) / (f.r * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.02;
    camera.setViewOffset(W, Ht, W / 2 - f.cx, Ht / 2 - f.cy, W, Ht);
  }
  new ResizeObserver(resize).observe(canvas); resize();
  let last = performance.now(), clock = 0, visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (!visible) return;
    clock += dt; idleT += dt;
    // turning: coast after a fling, then drift home to the resting three-quarter view
    if (!dragging) {
      yaw += vy * dt; pitch = clamp(pitch + vp * dt, -1.2, 1.05); vy *= Math.exp(-2.2 * dt); vp *= Math.exp(-3 * dt);
      if (idleT > 2.2 && Math.abs(vy) < 0.6) {
        const home = REST.yaw + Math.round((yaw - REST.yaw) / (2 * Math.PI)) * 2 * Math.PI + Math.sin(clock * 0.4) * 0.14;
        yaw += (home - yaw) * (1 - Math.exp(-1.6 * dt)); pitch += (REST.pitch + Math.cos(clock * 0.33) * 0.05 - pitch) * (1 - Math.exp(-1.6 * dt));
      }
      detent();
    }
    tiltX += (tX - tiltX) * (1 - Math.exp(-6 * dt)); tiltY += (tY - tiltY) * (1 - Math.exp(-6 * dt));
    turn.rotation.set(pitch + tiltY, yaw + tiltX, 0, 'XYZ');
    wvx += (-160 * wx - 9 * wvx) * dt; wvy += (-160 * wy - 9 * wvy) * dt; wx += wvx * dt; wy += wvy * dt;
    wob.rotation.set(wx * 0.12, wy * 0.12, 0);
    // hop and squash
    if (hopY > 0 || hopV !== 0) { hopV -= 9.8 * dt; hopY += hopV * dt; if (hopY <= 0) { hopY = 0; if (hopV < -0.9) { hopV = -hopV * 0.4; sfx.thump(Math.min(1, -hopV * 0.6)); H.tick(); sqT = 0.78; setTimeout(() => (sqT = 1), 90); } else hopV = 0; } }
    rig.position.y = hopY * 0.55 + Math.sin(clock * 1.2) * 0.025;
    blob.scale.setScalar(1 - Math.min(0.45, rig.position.y * 0.5)); blob.material.opacity = 1 - Math.min(0.6, rig.position.y * 0.7);
    sqV += (220 * (sqT - sq) - 12 * sqV) * dt; sq += sqV * dt;
    if (Math.abs(sq - 1) > 0.002 || Math.abs(sqV) > 0.01) balls.forEach((B) => shapeBall(B, sq));
    for (const P of petals) { P.v += (320 * (P.tgt - P.s) - 11 * P.v) * dt; P.s += P.v * dt; if (Math.abs(P.v) > 0.002 || Math.abs(P.tgt - P.s) > 0.002) shapePetal(P); }
    // zoom eases; the camera sits a little above, looking slightly down
    zoom += (zoomT - zoom) * (1 - Math.exp(-9 * dt));
    const D = D0 / zoom; camera.position.set(0, D * Math.sin(0.12), D * Math.cos(0.12)); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    renderer.render(scene, camera); placeLabels();
  }
  requestAnimationFrame(frame);
  return {
    select(sec) { ORDER.forEach((s) => labels[s].el.classList.toggle('on', s === sec)); },
    zoomIn: () => setZoom(zoomT * 1.25), zoomOut: () => setZoom(zoomT / 1.25), reset, bounce,
  };
}
