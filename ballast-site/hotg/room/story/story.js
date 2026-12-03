/* Locker stories: a player's own telling of a story, acted out by the bobbleheads on a toy set.
   The set is one generated picture (brandkit-hotg-site/gen/story-wx/plate.png: an empty diorama of the 2012 Knicks locker
   room) and the camera is fitted to its floor (gen/story-wx/fitcam.py: square tiles, 2 wide x .93 deep, 18 px rms), so the
   lockers, doors and stall are the picture and everyone on the floor is real 3D.
   Players: Hunyuan3D bodies with the real headshot on a spring (same as the table). Press: the same toy figurines with their
   blank egg heads left on. The audio is the player's real recording; everything is timed to its words (a/wx-words.json).
   World units: the floor is x -1..1, z -.93 (lockers) .. 0 (front edge), y = 0. */
import * as THREE from 'three';
import { GLTFLoader } from '/hero/vendor/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/hero/vendor/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from '/hero/vendor/jsm/environments/RoomEnvironment.js';

const DIR = new URL('./', import.meta.url).href;
const PLATE = { w: 2688, h: 1520, src: 'img/wx-plate.webp', sm: 'img/wx-plate-sm.webp' };
const CAM = { fov: 25.2813, pitch: .63336, yaw: .01233, H: 2.13326, cz: 1.92118, cx: .04825 };   // gen/story-wx/cam.json

// bodies (cuthead.py) and heads (heads25.py), as on the table
const BODY = { baron: { H: 1.1024, neck: .6859, nx: .0068, nz: -.0325, src: '../m/baron.glb' }, lin: { H: 1.1092, neck: .6694, nx: -.0009, nz: -.0172, src: 'm/lin.glb' } };
const HEAD = { baron: { a: .7598, n: [.501, .978], fw: .769, src: '../img/h25/baron' }, lin: { a: .6895, n: [.499, .978], fw: .688, src: 'img/lin' } };
const NECK_H = .3, FACE_W = .118;
// props: whole models, scaled to a height; yaw turns the model's front to +z
const PROPS = { rep1: { h: .42, yaw: 0 }, rep2: { h: .41, yaw: 0 }, rep3: { h: .45, yaw: 0 }, cam: { h: .5, yaw: 0 }, chair: { h: .21, yaw: 0 } };

const V = (x, z) => new THREE.Vector3(x, 0, z);
const SPOT = { lin: V(-.24, -.79), baron: V(.36, -.79), chair: V(.5, -.82), stall: V(1.02, -.73), stall2: V(1.07, -.74), door: V(-.97, -.43), out: V(-1.25, -.43) };
// the TV cameras, in the order Baron names them, and where each one plants itself (all pointed at Lin)
const TV = [
  { k: 'cnn', t: 33.9, at: V(-.5, -.5) }, { k: 'msnbc', t: 35.1, at: V(-.06, -.47) },
  { k: 'mtv', t: 39.7, at: V(-.7, -.66) }, { k: 'bet', t: 40.2, at: V(.17, -.6) },
  { k: 'twc', t: 42.6, at: V(-.28, -.36) }, { k: 'vh1', t: 44.35, at: V(-.78, -.4) },
];

export async function createStory(stage, { phone, onEnd }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  stage.prepend(renderer.domElement);
  const canvas = renderer.domElement; canvas.className = 'gl';

  /* the plate, drawn first, cropped the same way as the camera */
  const tl = new THREE.TextureLoader(), gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const plateTex = await tl.loadAsync(DIR + (phone ? PLATE.sm : PLATE.src));
  plateTex.colorSpace = THREE.SRGBColorSpace; plateTex.minFilter = THREE.LinearMipmapLinearFilter; plateTex.anisotropy = 4;
  const bgMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: plateTex }, crop: { value: new THREE.Vector4(0, 0, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec4 crop; varying vec2 vUv;
      void main(){ gl_FragColor = texture2D(map, crop.xy + vUv * crop.zw);
      #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const bgScene = new THREE.Scene(); bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));
  const bgCam = new THREE.Camera();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAM.fov, PLATE.w / PLATE.h, .05, 40);
  camera.position.set(CAM.cx, CAM.H, CAM.cz); camera.rotation.set(-CAM.pitch, CAM.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
  const plateCam = camera.clone();   // the uncropped view, for turning world points into plate pixels

  /* light: warm ceiling cans along the lockers, a cool fill from the open front */
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .25;
  scene.add(new THREE.HemisphereLight(0x8d93a8, 0x1a1712, .7));
  const key = new THREE.SpotLight(0xffd2a0, 18, 8, .75, .7, 1.4);
  key.position.set(.1, 2.3, .9); key.target.position.set(0, 0, -.5);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .01; key.shadow.radius = 5;
  scene.add(key, key.target);
  const back = new THREE.DirectionalLight(0xffc890, .6); back.position.set(0, 2, -2); scene.add(back);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), new THREE.ShadowMaterial({ opacity: .42 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, .001, -.45); floor.receiveShadow = true; scene.add(floor);
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.7)'); r.addColorStop(.55, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })();
  const blob = r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r, r), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = 1; return m };

  /* load everything */
  const headMat = (map, dmap) => new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, dmap: { value: dmap }, amp: { value: 0 }, size: { value: new THREE.Vector2(1, 1) },
      lightDir: { value: new THREE.Vector3(.1, .85, .5).normalize() }, warm: { value: new THREE.Color(1.0, .92, .82) } },
    vertexShader: `uniform sampler2D dmap; uniform float amp; uniform vec2 size; varying vec2 vUv; varying vec3 vN;
      float D(vec2 u){ return texture2D(dmap, u).r; }
      void main(){
        vUv = uv; float d = D(uv); vec3 p = position + vec3(0., 0., d * amp);
        vec2 e = vec2(1. / 96., 1. / 128.);
        float dx = (D(uv + vec2(e.x, 0.)) - D(uv - vec2(e.x, 0.))) * amp / (2. * e.x * size.x);
        float dy = (D(uv + vec2(0., e.y)) - D(uv - vec2(0., e.y))) * amp / (2. * e.y * size.y);
        vN = normalize(normalMatrix * normalize(vec3(-dx, -dy, 1.)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 lightDir, warm; varying vec2 vUv; varying vec3 vN;
      void main(){
        vec4 c = texture2D(map, vUv); if (c.a < .5) discard;
        float l = max(dot(normalize(vN), lightDir), 0.);
        gl_FragColor = vec4(c.rgb * warm * (.52 + .6 * l), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const tex = async (u, srgb = true) => { const t = await tl.loadAsync(DIR + u); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t };
  const [gB, gL, hB, dB, hL, dL, ...propG] = await Promise.all([
    gl.loadAsync(DIR + BODY.baron.src), gl.loadAsync(DIR + BODY.lin.src),
    tex(HEAD.baron.src + '.webp'), tex(HEAD.baron.src + '-d.png', false), tex(HEAD.lin.src + '.webp'), tex(HEAD.lin.src + '-d.png', false),
    ...Object.keys(PROPS).map(k => gl.loadAsync(DIR + `m/${k}.glb`)),
  ]);
  const logos = Object.fromEntries(await Promise.all(TV.map(async c => [c.k, await tex(`img/logo-${c.k}.png`)])));

  // every thing on the floor is an actor: a group on the floor, hopping along a path, tipping on a spring when it lands
  const actors = [];
  const actor = (obj, o = {}) => {
    const fig = new THREE.Group(); fig.add(obj); if (o.blob !== false) fig.add(blob(o.blob || .2));
    scene.add(fig);
    const a = { fig, obj, path: [], hopT: 0, hop: o.hop || .32, from: new THREE.Vector3(), yaw: 0, yawTo: null, face: o.face || null,
      tx: 0, tz: 0, vx: 0, vz: 0, sq: 0, ph: Math.random() * 10, s: 1, sTo: 1, in: o.in ?? true, ...o.extra };
    fig.visible = a.in; actors.push(a); return a;
  };
  const prop = (k, i) => { const g = propG[Object.keys(PROPS).indexOf(k)].scene.clone(true), P = PROPS[k];
    const box = new THREE.Box3().setFromObject(g), s = P.h / (box.max.y - box.min.y);
    g.scale.setScalar(s); g.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = .5 } });
    const w = new THREE.Group(); w.add(g); w.rotation.y = P.yaw; return w };
  const player = (k, gltf, map, dmap) => {
    const B = BODY[k], Hd = HEAD[k], s = NECK_H / (B.H * B.neck), body = gltf.scene;
    body.scale.setScalar(s); body.position.set(-B.nx * s, 0, -B.nz * s);
    body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = .5 } });
    const W = FACE_W / Hd.fw, Ht = W / Hd.a, amp = W * .42, hm = headMat(map, dmap);
    hm.uniforms.amp.value = amp; hm.uniforms.size.value.set(W, Ht);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(W, Ht, 96, 128), hm);
    head.position.set((.5 - Hd.n[0]) * W, (Hd.n[1] - .5) * Ht, -amp * .55); head.castShadow = true;
    head.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5 });
    const pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'; pivot.add(head); scene.add(pivot);
    const a = actor(body, { blob: .24, hop: .36 }); Object.assign(a, { pivot, head, Ht, W, hs: s, ax: 0, az: 0, hvx: 0, hvz: 0, gaze: 0, lookAt: null, lv: 0 });
    return a;
  };
  const baron = player('baron', gB, hB, dB), lin = player('lin', gL, hL, dL);
  baron.fig.position.copy(SPOT.baron); lin.fig.position.copy(SPOT.lin);
  const chair = actor(prop('chair'), { blob: .18, hop: .3 }); chair.fig.position.copy(SPOT.chair); chair.face = 'cam';
  // TV cameras, each with its station's card on top
  const cams = TV.map(c => { const g = prop('cam');
    const card = new THREE.Mesh(new THREE.PlaneGeometry(.15, .094), new THREE.MeshBasicMaterial({ map: logos[c.k], transparent: true, toneMapped: false }));
    card.position.set(0, PROPS.cam.h + .08, 0); card.renderOrder = 2;
    const a = actor(g, { blob: .2, hop: .26, in: false }); a.card = card; a.fig.add(card); a.tv = c; a.fig.position.copy(SPOT.door); return a });
  // the press: the three figurines, cloned
  const press = [];
  for (let i = 0; i < 44; i++) { const a = actor(prop(['rep1', 'rep2', 'rep3'][i % 3]), { blob: .17, hop: .22 + Math.random() * .08, in: false });
    a.fig.position.copy(SPOT.door); a.fig.scale.setScalar(.92 + Math.random() * .14); a.base = a.fig.scale.x; press.push(a) }

  /* where the press stands: a jittered grid over the floor, nearest Lin first; the cameras' spots and the lockers' fronts kept clear */
  const spots = [];
  for (let x = -.9; x <= .92; x += .13) for (let z = -.7; z <= -.06; z += .12) spots.push(V(x + (Math.random() - .5) * .05, z + (Math.random() - .5) * .04));
  const clear = [...TV.map(c => c.at), SPOT.lin, SPOT.baron, SPOT.chair, SPOT.stall];
  const free = spots.filter(s => clear.every(c => c.distanceTo(s) > .13) && s.distanceTo(SPOT.stall) > .25)
    .sort((a, b) => a.distanceTo(SPOT.lin) - b.distanceTo(SPOT.lin));
  const nearBaron = free.filter(s => s.distanceTo(SPOT.baron) < .3).sort((a, b) => a.distanceTo(SPOT.baron) - b.distanceTo(SPOT.baron));
  let nextPress = 0; const taken = new Set();
  const sendPress = (n, from, pool = free, gap = .12) => { const out = [];
    for (let i = 0; i < n && nextPress < press.length; i++) {
      const s = pool.find(p => !taken.has(p)) || free.find(p => !taken.has(p)); if (!s) break; taken.add(s);
      const a = press[nextPress++]; out.push(a);
      later(from + i * gap, () => { a.in = true; a.fig.visible = true; a.s = 0; a.sTo = a.base; a.face = 'lin'; hopTo(a, s) });
    } return out };

  /* moving: hop to a point, a hop every a.hop seconds, steps of at most .14 */
  const hopTo = (a, to, done) => { const p = a.fig.position.clone(), pts = [], n = Math.max(1, Math.ceil(p.distanceTo(to) / .14));
    for (let i = 1; i <= n; i++) pts.push(p.clone().lerp(to, i / n)); a.path = pts; a.from.copy(p); a.hopT = 0; a.done = done };
  const leave = a => { hopTo(a, SPOT.door, () => { a.sTo = 0; hopTo(a, SPOT.out) }) };

  /* the timeline: [seconds into the recording, what happens] */
  let T = [];
  // events added while it plays go in order among the ones still to come
  const later = (t, fn) => { T.push([t, fn]); if (fired) T = T.slice(0, fired).concat(T.slice(fired).sort((a, b) => a[0] - b[0])) };
  // pcx: where a phone held upright looks, since it only sees a slice of the set; it follows whoever the line is about
  const shot = (t, cx, cy, z, ease = .9, pcx = cx) => later(t, () => { view.to = { cx, cy, z, pcx }; view.ease = ease });
  const pan = (t, pcx, ease = .8) => later(t, () => { view.to = { ...view.to, pcx }; view.ease = ease });
  const glow = (t, x, d) => later(t, () => spotlight(x, d));
  function script() {
    T = [];
    shot(0, 1390, 700, 1.25, .9, 1150); pan(1.9, 1560); pan(5.4, 1200);
    later(.2, () => { baron.lookAt = null });
    // "From the first game he balled ... to the next game he balled"
    later(6.9, () => bounce(lin, 3)); sendPress(2, 7.0);
    later(9.9, () => bounce(lin, 3)); sendPress(3, 10.0);
    // "we got his locker here, we had an empty locker here, and this is my locker"
    shot(12.2, 1390, 560, 1.7, .7, 1110); pan(14.7, 1380, .5); pan(16.2, 1660, .5);
    glow(12.45, -.24, 1.6); glow(14.85, .045, 1.3); glow(16.35, .35, 1.4);
    // "to where like I was getting dressed ... in the bathroom": the press takes his spot, he hops off with his chair behind him
    sendPress(5, 17.4, nearBaron, .25);
    shot(17.6, 1900, 700, 1.4, 1.1, 1900); pan(20.2, 2280, 1);
    later(17.9, () => { baron.face = 'cam'; hopTo(baron, V(.64, -.76)); });
    later(18.5, () => hopTo(chair, V(.78, -.8)));
    later(20.2, () => hopTo(baron, SPOT.stall, () => { baron.face = 'room' }));
    later(21.0, () => hopTo(chair, V(.93, -.62)));
    // "In the handicapped stall, I had to hang my shit up"
    later(25.6, () => bounce(baron, 2));
    // "Bro, it was like a thousand people in the locker room"
    shot(29.9, 1344, 760, 1.0, 1.2, 1150);
    sendPress(20, 30.0, free, .09);
    // "but he was on CNN, MSNBC ... MTV, BET, the Weather Channel, VH1"
    shot(33.6, 1240, 720, 1.15, 1, 1050);
    for (const c of cams) later(c.tv.t, () => { c.in = true; c.fig.visible = true; c.s = 0; c.sTo = 1; c.face = 'lin'; hopTo(c, c.tv.at) });
    // "Because I kept having to move my seat out": a reporter shoves in, the chair goes, Baron goes deeper in
    sendPress(1, 46.6, [V(.72, -.5)]);
    later(47.0, () => hopTo(chair, V(.84, -.22)));
    later(47.5, () => bounce(baron, 2));
    shot(46.6, 2050, 760, 1.6, .8, 2230);
    // "I'm like, damn, what's the Weather Channel doing in here?": the Weather Channel camera swings round onto him
    later(48.3, () => { const c = cams[4]; c.face = 'baron'; hopTo(c, V(.84, -.58)) });
    later(48.9, () => { baron.lookAt = cams[4] });
    shot(48.7, 2180, 780, 1.9, .55, 2230);
    // "It's like, Jeremy Lin, make it rain"
    shot(51.9, 1180, 600, 1.5, .7, 1150);
    later(52.4, () => rain(3.6)); later(52.6, () => bounce(lin, 4));
    later(53.4, () => { cams[4].face = 'lin'; hopTo(cams[4], cams[4].tv.at); baron.lookAt = null });
    // "Chinese, bro, so many China media"
    shot(55.8, 1344, 760, 1.0, 1, 1200);
    sendPress(14, 56.0, free, .08);
    // "They had to move him to a press conference": Lin leaves, the whole room follows him out
    later(60.4, () => { lin.face = 'door'; leave(lin) });
    later(60.9, () => { const all = [...cams, ...press].filter(a => a.in).sort((a, b) => a.fig.position.distanceTo(SPOT.door) - b.fig.position.distanceTo(SPOT.door));
      all.forEach((a, i) => later(60.9 + i * .07, () => { a.face = 'door'; leave(a) })) });
    shot(60.6, 1000, 760, 1.1, 1.2, 800);
    // and Baron gets his locker back
    later(65.6, () => { baron.face = 'room'; hopTo(chair, SPOT.chair); hopTo(baron, SPOT.baron, () => { baron.face = 'cam'; bounce(baron, 2) }) });
    shot(65.4, 1500, 700, 1.25, 1.4, 1700);
    later(69.5, () => onEnd && onEnd());
    T.sort((a, b) => a[0] - b[0]);
  }

  /* little moves */
  const bounce = (a, n) => { a.bounces = n; a.bT = 0 };
  const glowEl = document.createElement('div'); glowEl.className = 'glow'; stage.append(glowEl);
  let glowT = 0, glowX = 0, glowOn = 0;
  function spotlight(x, d) { glowX = x; glowT = d; glowOn = 1 }
  // rain over Lin and the press: streak sprites
  const N = 700, rg = new THREE.BufferGeometry(), rp = new Float32Array(N * 3);
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const streak = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d');
    const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(200,225,255,0)'); l.addColorStop(1, 'rgba(220,235,255,1)');
    g.fillStyle = l; g.fillRect(5, 0, 6, 64); return new THREE.CanvasTexture(c) })();
  const rainM = new THREE.Points(rg, new THREE.PointsMaterial({ map: streak, size: .15, transparent: true, opacity: 0, depthWrite: false })); rainM.frustumCulled = false; scene.add(rainM);
  const drops = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, v: 0 }));
  let rainT = 0;
  const rain = d => { rainT = d; drops.forEach(r => { r.x = -.24 + (Math.random() - .5) * 1.1; r.z = -.58 + (Math.random() - .5) * .55; r.y = Math.random() * 1.1; r.v = 1.8 + Math.random() * .6 }) };

  /* the view: the plate fills the stage like background-size: cover, at a zoom, around a point on the plate */
  let vw = 1, vh = 1;
  const view = { cur: { cx: 1390, cy: 700, z: 1.25, pcx: 1150 }, to: { cx: 1390, cy: 700, z: 1.25, pcx: 1150 }, ease: .9 };
  function crop() {
    const pa = PLATE.w / PLATE.h, sa = vw / vh, v = view.cur;
    let cw = PLATE.w, ch = PLATE.h; if (sa > pa) ch = PLATE.w / sa; else cw = PLATE.h * sa;
    const up = sa < 1, z = up ? 1 + (v.z - 1) * .35 : v.z; cw /= z; ch /= z;
    const cx = THREE.MathUtils.clamp((up ? v.pcx : v.cx) - cw / 2, 0, PLATE.w - cw), cy = THREE.MathUtils.clamp(v.cy - ch / 2, 0, PLATE.h - ch);
    camera.setViewOffset(PLATE.w, PLATE.h, cx, cy, cw, ch); camera.aspect = pa; camera.updateProjectionMatrix();
    bgMat.uniforms.crop.value.set(cx / PLATE.w, 1 - (cy + ch) / PLATE.h, cw / PLATE.w, ch / PLATE.h);
  }
  function resize() { const r = stage.getBoundingClientRect(); vw = Math.max(1, r.width); vh = Math.max(1, r.height);
    renderer.setSize(vw, vh, false); canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px'; crop() }
  new ResizeObserver(resize).observe(stage); resize();
  const screenOf = v => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * vw, y: (1 - p.y) / 2 * vh } };

  /* the loop, driven by the audio clock */
  let clock = () => 0, last = 0, fired = 0;
  const tmp = new THREE.Vector3();
  const yawTo = (a, p) => Math.atan2(p.x - a.fig.position.x, p.z - a.fig.position.z);
  let draw = true;
  function tick(now) {
    const t = clock(), dt = Math.min(Math.max(t - last, 0), 1 / 20) || 1 / 60; last = t;
    while (fired < T.length && T[fired][0] <= t) { const f = T[fired++][1]; f(); }
    // the view eases toward its shot
    const k = 1 - Math.exp(-dt * 3.2 / view.ease);
    for (const p of ['cx', 'cy', 'z', 'pcx']) view.cur[p] += (view.to[p] - view.cur[p]) * k;
    crop();
    for (const a of actors) {
      if (!a.fig.visible && !a.path.length) continue;
      if (a.path.length) {
        a.hopT += dt / a.hop; const u = Math.min(a.hopT, 1);
        a.fig.position.lerpVectors(a.from, a.path[0], u); a.fig.position.y = Math.sin(Math.PI * u) * .05;
        const d = tmp.subVectors(a.path[0], a.from); if (d.lengthSq() > 1e-6) a.yawTo = Math.atan2(d.x, d.z);
        a.sq = u < .15 ? -(1 - u / .15) * .5 : u > .85 ? -((u - .85) / .15) * .6 : Math.sin(Math.PI * u) * .35;
        if (u >= 1) { a.from.copy(a.path.shift()); a.hopT = 0; a.vx += .7; a.vz += (Math.random() - .5) * .9; if (a.pivot) a.hvx += 2.2;
          if (!a.path.length) { a.yawTo = null; a.sq = -.4; const f = a.done; a.done = null; f && f() } }
      } else if (a.bounces) {
        a.bT += dt / .3; const u = a.bT % 1; a.fig.position.y = Math.sin(Math.PI * u) * .06; a.sq = Math.sin(Math.PI * u) * .3;
        if (a.bT >= a.bounces) { a.bounces = 0; a.fig.position.y = 0; a.vx += .8; if (a.pivot) a.hvx += 3 }
      } else a.sq *= Math.exp(-dt * 10);
      // scale in and out (through the doors)
      a.s += (a.sTo - a.s) * Math.min(1, dt * 9); if (a.sTo === 0 && a.s < .02) { a.fig.visible = false; a.in = false; a.path = [] }
      // facing
      let want = a.yaw;
      if (a.yawTo != null) want = a.yawTo;
      else if (a.face === 'lin') want = yawTo(a, lin.fig.position);
      else if (a.face === 'baron') want = yawTo(a, baron.fig.position);
      else if (a.face === 'door') want = yawTo(a, SPOT.door);
      else if (a.face === 'room') want = yawTo(a, V(-.3, -.4));
      else want = Math.atan2(camera.position.x - a.fig.position.x, camera.position.z - a.fig.position.z) * .6 + Math.sin(t * .6 + a.ph) * .06;
      a.yaw += Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)) * Math.min(1, dt * 8);
      // tip on a spring around the base
      a.vx += (-90 * a.tx - 7 * a.vx) * dt; a.vz += (-90 * a.tz - 7 * a.vz) * dt; a.tx += a.vx * dt; a.tz += a.vz * dt;
      const sq = a.sq * .12, sc = a.s * (a.base || 1);
      a.fig.rotation.set(a.tx, a.yaw, a.tz, 'YXZ');
      a.fig.scale.set(sc * (1 - sq * .5), sc * (1 + sq), sc * (1 - sq * .5));
      if (a.card) a.card.quaternion.copy(camera.quaternion).premultiply(a.fig.quaternion.clone().invert());
      // players: the head on its spring, turned to the fans or to whoever he's looking at
      if (a.pivot) {
        const talk = a === baron ? a.lv : 0;
        const nod = talk * .22 - .03;
        a.hvx += (-70 * (a.ax - nod) - 3.2 * a.hvx) * dt; a.hvz += (-70 * a.az - 3.2 * a.hvz) * dt; a.ax += a.hvx * dt; a.az += a.hvz * dt;
        tmp.set(0, NECK_H * (1 + sq) + .004, 0).multiplyScalar(a.s).applyEuler(a.fig.rotation).add(a.fig.position);
        a.pivot.position.copy(tmp); a.pivot.scale.setScalar(Math.max(a.s, .001)); a.pivot.visible = a.fig.visible;
        const camYaw = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z);
        let g = 0; if (a.lookAt) g = THREE.MathUtils.clamp(Math.atan2(Math.sin(yawTo(a, a.lookAt.fig.position) - camYaw), Math.cos(yawTo(a, a.lookAt.fig.position) - camYaw)), -.8, .8);
        else if (a.yawTo != null) g = THREE.MathUtils.clamp(Math.atan2(Math.sin(a.yawTo - camYaw), Math.cos(a.yawTo - camYaw)), -.6, .6);
        a.gaze += (g - a.gaze) * Math.min(1, dt * 5);
        const camEl = Math.atan2(camera.position.y - tmp.y, Math.hypot(camera.position.x - tmp.x, camera.position.z - tmp.z));
        a.pivot.rotation.set(-camEl * .42 + a.ax + Math.sin(t * 1.7 + a.ph) * .02, camYaw + a.gaze + Math.sin(t * 1.1 + a.ph) * .03, a.az);
      }
    }
    // rain
    if (rainT > 0) { rainT -= dt; rainM.material.opacity = Math.min(.8, rainT * 2, (3.6 - rainT) * 4);
      drops.forEach((r, i) => { r.y -= r.v * dt; if (r.y < 0) r.y += 1.1; rp.set([r.x, r.y, r.z], i * 3) }); rg.attributes.position.needsUpdate = true }
    else rainM.material.opacity = 0;
    // the locker spotlight
    if (glowT > 0) glowT -= dt; else glowOn = 0;
    if (glowOn) { const p = screenOf(new THREE.Vector3(glowX, .3, -.92)), l = screenOf(new THREE.Vector3(glowX - .15, .3, -.92)), u = screenOf(new THREE.Vector3(glowX, .62, -.92));
      const rx = Math.abs(p.x - l.x) * 1.9, ry = Math.abs(p.y - u.y) * 2.2;
      glowEl.style.background = `radial-gradient(${rx}px ${ry}px at ${p.x}px ${p.y}px, transparent 62%, rgba(6,6,10,.66) 100%)` }
    glowEl.style.opacity = glowOn ? 1 : 0;
    if (draw) { renderer.clear(); renderer.render(bgScene, bgCam); renderer.render(scene, camera) }
  }
  function reset() {
    for (const a of [...press, ...cams]) { a.fig.visible = false; a.in = false; a.path = []; a.fig.position.copy(SPOT.door); a.s = 0; a.sTo = 0 }
    Object.assign(baron, { path: [], face: null, lookAt: null }); baron.fig.position.copy(SPOT.baron);
    Object.assign(lin, { path: [], face: null, s: 1, sTo: 1, in: true }); lin.fig.position.copy(SPOT.lin); lin.fig.visible = true;
    Object.assign(chair, { path: [], face: 'cam' }); chair.fig.position.copy(SPOT.chair);
    nextPress = 0; taken.clear(); fired = 0; last = 0; rainT = 0; glowT = 0; glowOn = 0; baron.bounces = lin.bounces = 0; view.cur = { cx: 1390, cy: 700, z: 1.25, pcx: 1150 };
    script();
  }
  function loop(now) { tick(now); requestAnimationFrame(loop) }
  script(); requestAnimationFrame(loop);

  return {
    // run the story on an audio element; level() gives Baron's voice 0..1 for his head
    play(audio, level) {
      reset();
      clock = () => audio.ended ? audio.duration + (performance.now() - endAt) / 1000 : audio.currentTime;
      let endAt = 0; audio.addEventListener('ended', () => { endAt = performance.now() }, { once: true });
      const lv = () => { baron.lv = level ? level() : 0; requestAnimationFrame(lv) }; lv();
    },
    // for checking frames: run the story silently up to t seconds, then hold there
    jump(t) { reset(); let c = 0; clock = () => c; draw = false; for (; c < t; c += 1 / 30) tick(); c = t; draw = true; tick(); clock = () => t },
    canvas,
  };
}
