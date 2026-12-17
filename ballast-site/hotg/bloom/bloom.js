// The 3D bloom. Built from the locked mark (bloom-mesh.json is cut from brand/current/mark-solid.svg).
// Press a petal: it pops and opens a section. Drag: it spins in 45° clicks. Tap the ball: it dribbles.
// Its finish follows your level: outline, filled, dual tone, Legend.
import * as THREE from 'three';
import { RoomEnvironment } from '/hero/vendor/jsm/environments/RoomEnvironment.js';
import { S, save, SECTIONS, sfx, H, audio, award, openSheet, progress, on, emit } from './core.js';

const LOOKS = [ // outer edge, inner, ball, gloss, puff
  { out: '#8F8676', inn: '#F4EDE0', ball: '#EFE6D6', gloss: 0.25, puff: 0.55 },
  { out: '#A51C2A', inn: '#C4263A', ball: '#B04B1C', gloss: 1, puff: 1 },
  { out: '#6E0C18', inn: '#C7283C', ball: '#B04B1C', gloss: 1, puff: 1.05 },
  { out: '#6E0C18', inn: '#F4EDE0', ball: '#7E3216', gloss: 1, puff: 1.1 },
];

export async function makeBloom(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.9;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-1.6, 2.2, 4.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 12 });
  scene.add(key, new THREE.HemisphereLight(0xfff6ea, 0xe7d6bd, 0.5));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ color: 0x5a3a10, opacity: 0.16 }));
  ground.receiveShadow = true; scene.add(ground);
  const hop = new THREE.Group(), spin = new THREE.Group(), ballG = new THREE.Group(); scene.add(hop); hop.add(spin); spin.add(ballG);

  const petalMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07, sheen: 0.18, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd9d0'), vertexColors: true, envMapIntensity: 0.55 });
  const pebble = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 140 + Math.random() * 90 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1.2 + Math.random() * 2.2, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const ballMat = new THREE.MeshPhysicalMaterial({ color: '#B04B1C', roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35, bumpMap: pebble, bumpScale: 0.6, envMapIntensity: 0.8 });

  // Laplacian smoothing of the height field removes the creases a raw distance field leaves along each petal's spine.
  function smooth(pc, f, n, iters, keep) {
    const nb = Array.from({ length: n }, () => new Set()), t = pc.t;
    for (let k = 0; k < t.length; k += 3) { const a = t[k], b = t[k + 1], c = t[k + 2]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    const L = nb.map((s) => [...s]), tmp = new Float32Array(n);
    for (let it = 0; it < iters; it++) {
      for (let i = 0; i < n; i++) { if (i < pc.nb || !L[i].length) { tmp[i] = f[i]; continue; } let s = 0; for (const j of L[i]) s += f[j]; tmp[i] = f[i] * 0.4 + 0.6 * s / L[i].length; }
      f.set(tmp);
    }
    if (!keep) { let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, f[i]); if (m > 0) for (let i = 0; i < n; i++) f[i] /= m; }
  }
  function buildPiece(pc, isBall) {
    const n = pc.d.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), e = new Float32Array(n), b = new Float32Array(n);
    const E = isBall ? 0.03 : 0.065;
    for (let i = 0; i < n; i++) {
      const x = pc.p[2 * i], y = pc.p[2 * i + 1], d = pc.d[i]; pos[3 * i] = x; pos[3 * i + 1] = y;
      const s = Math.min(d / E, 1); e[i] = Math.sqrt(1 - (1 - s) * (1 - s));
      if (isBall) { const r = Math.hypot(x, y) / 0.5; b[i] = Math.sqrt(Math.max(0, 1 - r * r)); } else { const u = Math.min(d / pc.dmax, 1); b[i] = 1 - (1 - u) * (1 - u); }
      uv[2 * i] = x * 3; uv[2 * i + 1] = y * 3;
    }
    smooth(pc, b, n, isBall ? 4 : 14, isBall);
    const idx = pc.t.slice();
    for (let k = 0; k < idx.length; k += 3) { const a = idx[k], c2 = idx[k + 1], d = idx[k + 2];
      if ((pos[3 * c2] - pos[3 * a]) * (pos[3 * d + 1] - pos[3 * a + 1]) - (pos[3 * c2 + 1] - pos[3 * a + 1]) * (pos[3 * d] - pos[3 * a]) < 0) { idx[k + 1] = d; idx[k + 2] = c2; } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    return { g, e, b, n, d: pc.d };
  }
  // the current finish, blended while levelling up
  const cur = { out: new THREE.Color(), inn: new THREE.Color(), puff: 1, gloss: 1 };
  function setLook(L) { cur.out.set(L.out); cur.inn.set(L.inn); cur.puff = L.puff; cur.gloss = L.gloss; ballMat.color.set(L.ball); }
  function paint(P) {
    const c = P.geo.g.attributes.color.array, { b, d, n } = P.geo, tmp = new THREE.Color();
    for (let i = 0; i < n; i++) { const k = Math.min(1, Math.max(0, (b[i] - 0.12) / 0.5)), edge = Math.min(1, d[i] / 0.03); tmp.copy(cur.out).lerp(cur.inn, k * k * (3 - 2 * k) * edge);
      const sh = 0.86 + 0.18 * b[i]; c[3 * i] = tmp.r * sh; c[3 * i + 1] = tmp.g * sh; c[3 * i + 2] = tmp.b * sh; }
    P.geo.g.attributes.color.needsUpdate = true;
  }
  function shapePetal(P) {
    const pos = P.geo.g.attributes.position.array, { e, b, n } = P.geo, H0 = 0.06 * cur.puff, H1 = 0.078 * cur.puff;
    for (let i = 0; i < n; i++) pos[3 * i + 2] = Math.max(0.004, e[i] * (H0 + P.s * H1 * b[i]));
    P.geo.g.attributes.position.needsUpdate = true; P.geo.g.computeVertexNormals();
  }
  function shapeBall(B, sq) {
    const pos = B.geo.g.attributes.position.array, { e, b, n } = B.geo;
    for (let i = 0; i < n; i++) pos[3 * i + 2] = e[i] * (0.05 + 0.2 * b[i] * sq);
    B.geo.g.attributes.position.needsUpdate = true; B.geo.g.computeVertexNormals();
  }

  const data = await (await fetch('bloom-mesh.json')).json();
  setLook(LOOKS[progress().l]);
  petalMat.clearcoat = cur.gloss; petalMat.roughness = 0.3 + (1 - cur.gloss) * 0.35;
  const petals = data.petals.map((pc, i) => {
    const geo = buildPiece(pc, false), m = new THREE.Mesh(geo.g, petalMat); m.castShadow = m.receiveShadow = true; m.userData = { kind: 'petal', i }; spin.add(m);
    const P = { m, geo, i, s: S.popped[i] ? -1 : 1, v: 0, tgt: S.popped[i] ? -1 : 1 }; paint(P); shapePetal(P); return P;
  });
  const balls = data.ball.map((pc) => { const geo = buildPiece(pc, true), m = new THREE.Mesh(geo.g, ballMat); m.castShadow = m.receiveShadow = true; m.userData = { kind: 'ball' }; ballG.add(m); const B = { m, geo }; shapeBall(B, 1); return B; });
  const pickables = [...petals.map((p) => p.m), ...balls.map((b) => b.m)];

  // ---------- interaction ----------
  const STEP = Math.PI / 4, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let angle = 0, vel = 0, dragging = false, down = null, lastStep = 0, samples = [], hopZ = 0, hopV = 0, ballSq = 1, ballSqV = 0, pressed = null, active = true;
  const peek = document.getElementById('peek'); let peekT = 0;
  const showPeek = (t) => { peek.textContent = t; peek.classList.add('on'); clearTimeout(peekT); peekT = setTimeout(() => peek.classList.remove('on'), 1100); };
  function hit(ev) { const r = canvas.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData : null; }
  function angAt(ev) { const v = new THREE.Vector3(0, 0, 0.08).project(camera), r = canvas.getBoundingClientRect(); return Math.atan2(-(ev.clientY - (r.top + (1 - v.y) / 2 * r.height)), ev.clientX - (r.left + (v.x + 1) / 2 * r.width)); }
  function checkStep() { const k = Math.round(angle / STEP); if (k !== lastStep) { lastStep = k; sfx.tick(); H.tick(); } }
  canvas.addEventListener('pointerdown', (ev) => {
    audio(); canvas.setPointerCapture(ev.pointerId); const h = hit(ev);
    down = { x: ev.clientX, y: ev.clientY, hit: h, prev: angAt(ev) }; samples = [{ t: performance.now(), a: angle }]; vel = 0;
    if (h && h.kind === 'petal') { pressed = petals[h.i]; if (!S.popped[h.i]) { pressed.tgt = 0.45; sfx.squish(); } H.press(); showPeek(SECTIONS[h.i].name); }
    if (h && h.kind === 'ball') { ballSq = 0.8; H.press(); }
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!down) return;
    if (!dragging && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 9) { dragging = true; if (pressed) { pressed.tgt = S.popped[pressed.i] ? -1 : 1; pressed = null; } }
    if (dragging) { const a = angAt(ev); let d = a - down.prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; down.prev = a; angle += d; checkStep();
      const t = performance.now(); samples.push({ t, a: angle }); while (samples.length > 2 && t - samples[0].t > 90) samples.shift(); }
  });
  function release() {
    if (!down) return;
    if (dragging) { const a = samples[0], b = samples[samples.length - 1], dt = (b.t - a.t) / 1000; vel = Math.max(-28, Math.min(28, dt > 0.005 ? (b.a - a.a) / dt : 0)); if (Math.abs(vel) > 14) award(10, 'Big spin', 'spin'); }
    else if (down.hit) { if (down.hit.kind === 'petal') tapPetal(down.hit.i); else dribble(); }
    pressed = null; dragging = false; down = null;
  }
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') vel = -9; else if (e.key === 'ArrowLeft') vel = 9; else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dribble(); } });

  function tapPetal(i) {
    const P = petals[i], s = SECTIONS[i];
    if (!S.popped[i]) { S.popped[i] = true; P.tgt = -1; P.v -= 9; save(); sfx.pop(i); H.pop(); award(25, `Opened ${s.name}`, 'sec' + i); emit('popped'); }
    else { P.v += 6; sfx.squish(); H.press(); }
    openSheet({ title: s.name, line: s.line, img: s.img, cover: s.cover, href: s.href });
  }
  function dribble() { if (hopZ > 0.02) return; hopV = 2.3; ballSq = 0.7; sfx.thump(0.8); H.thump(); award(5, 'Dribble', 'dribble'); }
  // a full bloom refills and pays a bonus
  on('sheetclose', () => {
    if (!S.popped.every(Boolean)) return;
    setTimeout(() => { S.popped = Array(8).fill(false); save(); vel = 2 * Math.PI * 1.6; hopV = 2.2; sfx.level(); H.level();
      petals.forEach((P, j) => setTimeout(() => { P.tgt = 1; P.v += 14; sfx.pop(j, 0.5); }, 260 + j * 85)); award(100, 'Full bloom', 'fullbloom'); emit('popped'); }, 350);
  });
  // levelling up changes the finish
  on('level', ({ to }) => {
    const from = { out: cur.out.clone(), inn: cur.inn.clone(), puff: cur.puff, gloss: cur.gloss, ball: ballMat.color.clone() }, L = LOOKS[to], t0 = performance.now();
    vel = 2 * Math.PI * 2.2; hopV = 2.6; sfx.level(); H.level();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / 1100), s = k * k * (3 - 2 * k);
      cur.out.copy(from.out).lerp(new THREE.Color(L.out), s); cur.inn.copy(from.inn).lerp(new THREE.Color(L.inn), s); cur.puff = from.puff + (L.puff - from.puff) * s; cur.gloss = from.gloss + (L.gloss - from.gloss) * s;
      ballMat.color.copy(from.ball).lerp(new THREE.Color(L.ball), s); petalMat.clearcoat = cur.gloss; petalMat.roughness = 0.3 + (1 - cur.gloss) * 0.35;
      petals.forEach((P) => { paint(P); shapePetal(P); }); if (k < 1) requestAnimationFrame(step); };
    step(); petals.forEach((P, j) => setTimeout(() => { P.v += 16; }, 200 + j * 80));
  });

  // ---------- loop ----------
  function resize() {
    const r = canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), D = Math.max(1.2 / t, 1.2 / (t * camera.aspect)) * 1.04;
    camera.position.set(0, -Math.sin(0.2) * D, Math.cos(0.2) * D); camera.lookAt(0, 0.03, 0); camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  let last = performance.now(), idle = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (!active) return;
    if (!dragging) {
      if (Math.abs(vel) > 1.6) { angle += vel * dt; vel *= Math.exp(-2.4 * dt); }
      else { const tgt = Math.round(angle / STEP) * STEP; vel += (90 * (tgt - angle) - 13 * vel) * dt; angle += vel * dt; }
      checkStep();
    }
    spin.rotation.z = angle;
    if (hopZ > 0 || hopV !== 0) { hopV -= 9.8 * dt; hopZ += hopV * dt; if (hopZ <= 0) { hopZ = 0; if (hopV < -0.9) { hopV = -hopV * 0.42; sfx.thump(Math.min(1, -hopV)); ballSq = 0.75; } else hopV = 0; } }
    hop.position.z = hopZ; hop.rotation.x = -hopV * 0.035;
    ballSqV += (180 * (1 - ballSq) - 11 * ballSqV) * dt; ballSq += ballSqV * dt;
    if (Math.abs(ballSq - 1) > 0.002 || Math.abs(ballSqV) > 0.01) balls.forEach((B) => shapeBall(B, ballSq));
    for (const P of petals) { P.v += (300 * (P.tgt - P.s) - 10 * P.v) * dt; P.s += P.v * dt; if (Math.abs(P.v) > 0.002 || Math.abs(P.tgt - P.s) > 0.002) shapePetal(P); }
    idle += dt; if (!down && Math.abs(vel) < 0.05 && hopZ === 0) spin.position.z = Math.sin(idle * 1.6) * 0.004;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { setActive(a) { active = a; if (a) resize(); }, tapPetal, dribble, petals };
}
