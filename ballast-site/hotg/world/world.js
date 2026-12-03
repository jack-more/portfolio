/* HOTG world. The block as a tiny planet you can spin and fly around (after messenger.abeto.co). The arena, the court,
   the gym, the video store, the corner store, the barbershop and the mailbox are the site's places. Each era is a lighting
   mod (Jack's reference: the NBA 2K "80s lighting mod" clip): sky, fog, sun, window glow, street lamps, bloom and the film
   grade. It also dresses the block for its decade: the arena and court as they were then, that decade's cars, and the
   street things of the time (phone booths and telephone poles, payphones and dishes, food trucks and palms, EV chargers).
   Same places in every era.
   Models: generated concept shots -> Hunyuan3D v3 (brandkit-hotg-site/gen/world/kit, era kit in gen/world/era). Ground: the
   street plan from layout.json (brandkit-hotg-site/world/ground.py) repainted. No people anywhere.
   Map units are metres: x east, z south. The map wraps onto the planet as an azimuthal projection around the north pole. */
import * as THREE from 'three';
import { GLTFLoader } from '/hero/vendor/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from '/hero/vendor/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from '/hero/vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/hero/vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/hero/vendor/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '/hero/vendor/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '/hero/vendor/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from '/hero/vendor/jsm/postprocessing/GTAOPass.js';

const DIR = new URL('./', import.meta.url).href;
let R = 52; const UP = new THREE.Vector3(0, 1, 0);

/* ---------- the eras: one lighting mod each ---------- */
// sky: top/bottom of the backdrop · fog: colour, density · hemi: sky, ground, intensity · sun: colour, intensity, direction
// win: colour of lit windows, strength · lamp: street lamp strength · wet: how glossy the streets are · ground: tint on the ground at night
// bloom: strength, radius, threshold · grade: tint (rgb), saturation, contrast, lift (haze toward the fog colour), grain, vignette
export const ERAS = {
  '70s':   { glow: '#FFF0C8', clouds: .95, sky: ['#F2D7A2', '#E6B47A'], fog: ['#EBCB98', 0.002], hemi: ['#FFE6BC', '#5C4A2E', 1.15], sun: ['#FFD49A', 3.1, [-.75, .5, .3]], env: .35,
             win: ['#FFC46A', .25], lamp: 0, wet: 0, stars: 0, bloom: [.22, .5, .9], grade: { tint: [1.07, .99, .86], sat: .9, con: 1.04, lift: .04, grain: .03, vig: .34 } },
  '80s':   { glow: '#C08250', clouds: .55, sky: ['#3A2B21', '#1E1611'], fog: ['#7A6048', 0.0042], hemi: ['#E0AE78', '#2A2018', 1.0], sun: ['#FFB067', 1.35, [.6, .3, -.55]], env: .25,
             win: ['#FFB25A', 3.2], lamp: 1.2, wet: .2, stars: 0, bloom: [.7, .6, .62], ground: '#C7AE92', grade: { tint: [1.1, .98, .84], sat: .86, con: 1.02, lift: .07, grain: .035, vig: .44 } },
  '90s':   { glow: '#C04FD8', clouds: .6, sky: ['#2B0E57', '#0D2C49'], fog: ['#3A1C68', 0.0027], hemi: ['#8A63FF', '#0E2633', .62], sun: ['#FF86D8', .75, [-.4, .35, .7]], env: .3,
             win: ['#3CF0E2', 2.9], lamp: .9, wet: .75, stars: .6, bloom: [.9, .55, .55], ground: '#BDB2DC', grade: { tint: [1.02, .96, 1.08], sat: 1.22, con: 1.08, lift: .02, grain: .02, vig: .4 } },
  '2000s': { glow: '#7E9CCB', clouds: .65, sky: ['#3B5B88', '#122039'], fog: ['#3A5377', 0.0035], hemi: ['#A3BCE6', '#121A26', .72], sun: ['#C4D8FF', 1.0, [.4, .45, .55]], env: .55,
             win: ['#DCEBFF', 1.05], lamp: .75, wet: .65, stars: 0, bloom: [.62, .45, .7], ground: '#A6B4C6', grade: { tint: [.92, .99, 1.1], sat: .84, con: 1.05, lift: .05, grain: .02, vig: .4 } },
  '2010s': { glow: '#FFE39A', clouds: 1, sky: ['#FFB24A', '#FF7A3C'], fog: ['#F2A266', 0.0019], hemi: ['#FFE0AE', '#5E3A28', 1.05], sun: ['#FFAE66', 3.4, [-.85, .22, .2]], env: .45,
             win: ['#FFD69C', .5], lamp: .35, wet: .1, stars: 0, bloom: [.6, .5, .78], grade: { tint: [1.06, .99, .9], sat: 1.16, con: 1.08, lift: .02, grain: .02, vig: .34 } },
  '2020s': { glow: '#1E3054', clouds: .22, sky: ['#0B1323', '#04060C'], fog: ['#0D1525', 0.0038], hemi: ['#7EA4FF', '#04060B', .42], sun: ['#9DB6FF', .55, [.3, .55, -.5]], env: .35,
             win: ['#EAF5FF', 1.6], lamp: 1.1, wet: .45, stars: 1, bloom: [.48, .4, .8], ground: '#8E9AAA', grade: { tint: [.95, 1, 1.06], sat: .95, con: 1.14, lift: 0, grain: .02, vig: .48 } },
};

/* ---------- the eras' things: what stands on the block in each decade ---------- */
// arena, court: the model for that place · cars: the two going round the ring road · park: parked on the main street [model, x, z, face]
// props: [model, x, z, face, height, onRoofOf] (map metres; the street runs east-west at z -3..3, sidewalks to ±6) · palms: odd trees become palms
const DRESS = {
  '70s':   { arena: 'arena', court: 'court', cars: ['wagon70', 'coupe70'], park: [['coupe70', -18, 1.9, 90], ['wagon70', 9, -1.9, -90]],
             props: [['booth70', -9, 4.9, 180, 2.5], ['newsbox70', 2.4, 4.8, 180, 1.25], ['pole70', -20, 5.2, 0, 6.5], ['pole70', -4.5, 5.2, 0, 6.5], ['pole70', 8.5, 5.2, 0, 6.5], ['pole70', 21, 5.2, 0, 6.5]] },
  '80s':   { arena: 'arena', court: 'court', cars: ['sedan80', 'sedan80'], park: [['sedan80', -18, 1.9, 90]], props: [] },
  '90s':   { arena: 'arena90', court: 'court90', cars: ['suv90', 'coupe90'], park: [['suv90', -18, 1.9, 90], ['coupe90', 9, -1.9, -90]],
             props: [['payphone90', -9, 4.9, 180, 2.2], ['dish90', 2.6, 2.6, 135, 1.3, 'video'], ['dish90', 1.8, -2, 200, 1.3, 'barber']] },
  '2000s': { arena: 'arena00', court: 'court00', cars: ['compact00', 'suv00'], park: [['suv00', -18, 1.9, 90], ['compact00', 9, -1.9, -90]],
             props: [['payphone90', -9, 4.9, 180, 2.2], ['dish90', 2.6, 2.6, 135, 1.3, 'video']] },
  '2010s': { arena: 'arena10', court: 'court10', cars: ['hatch10', 'compact00'], park: [['foodtruck10', 7, -1.7, -90], ['hatch10', -18, 1.9, 90]], palms: true,
             props: [] },
  '2020s': { arena: 'arena20', court: 'court20', cars: ['ev20', 'hatch10'], park: [['ev20', -19, 1.9, 90], ['foodtruck10', 7, -1.7, -90]],
             props: [['charger20', -19, 4.5, 180, 1.5], ['charger20', -13.5, 4.5, 180, 1.5], ['scooter20', 4, 4.9, 30, 1.15], ['scooter20', 5.1, 5.1, 40, 1.15]] },
};
// how big each thing is (metres) when fitted: len = longest side on the ground, h = height
const SIZE = { car: 4.6, wagon70: 5.4, coupe70: 5.4, suv90: 4.4, suv00: 5.2, foodtruck10: 6.2, palm10: { h: 8.5 } };

/* ---------- map -> planet ---------- */
const surf = (x, z, lift = 0) => {
  const d = Math.hypot(x, z), th = d / R, ph = Math.atan2(z, x);
  const n = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
  return { n, p: n.clone().multiplyScalar(R + lift) };
};
// stand an object on the map point (x, z), its +z (front) turned by `face` degrees
const stand = (obj, x, z, face = 0, lift = 0) => {
  const { n, p } = surf(x, z, lift);
  obj.position.copy(p);
  obj.quaternion.setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, THREE.MathUtils.degToRad(face)));
  return n;
};

// the grade: tint, saturation, contrast, haze lift, vignette, film grain (display-space, after tone mapping)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uCon: { value: 1 }, uLift: { value: 0 },
    uLiftCol: { value: new THREE.Color() }, uGrain: { value: 0 }, uVig: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint; uniform float uSat, uCon, uLift, uGrain, uVig, uTime; uniform vec3 uLiftCol; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * uTint;
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSat);
      c = (c - .5) * uCon + .5;
      c = mix(c, uLiftCol, uLift * (1.0 - l * .6));
      vec2 q = vUv - .5; c *= 1.0 - uVig * smoothstep(.25, .85, length(q * vec2(1.25, 1.0)));
      c += (h(vUv * 1000.0 + fract(uTime) * 61.0) - .5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

const glowTexFn = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) };

export async function createWorld(host, { era = '80s', models = DIR + 'm/', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const L = await (await fetch(DIR + 'layout.json')).json(); R = L.R || R;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement); renderer.domElement.className = 'world__gl';
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .5, 900);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

  /* sky backdrop: a vertical gradient on a canvas */
  const skyCv = document.createElement('canvas'); skyCv.width = 512; skyCv.height = 512;
  const skyTex = new THREE.CanvasTexture(skyCv); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  const paintSky = ([a, b], glow) => {
    const g = skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const rg = g.createRadialGradient(256, 300, 20, 256, 300, 330); rg.addColorStop(0, glow); rg.addColorStop(.45, glow + '88'); rg.addColorStop(1, glow + '00');
    g.globalCompositeOperation = 'screen'; g.fillStyle = rg; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'source-over'; skyTex.needsUpdate = true;
  };
  scene.fog = new THREE.FogExp2(0x000000, .01);

  /* lights */
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1); scene.add(hemi);
  // desktop gets the full quality: sharper shadows and ambient occlusion (the contact darkness that makes the models read as solid)
  const hq = innerWidth >= 820;
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.setScalar(hq ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target);

  /* the planet: the painted block on top, grass running round, darker underneath */
  const groundTex = await new THREE.TextureLoader().loadAsync(DIR + 'ground.webp');
  groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); groundTex.wrapS = groundTex.wrapT = THREE.ClampToEdgeWrapping;
  // the cap carries the painted block (the map, projected around the pole); the rest of the planet is tiled grass, darker underneath
  const thMax = L.half / R * .985;
  const geo = new THREE.SphereGeometry(R, 360, 140, 0, Math.PI * 2, 0, thMax), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize(), th = Math.acos(THREE.MathUtils.clamp(v.y, -1, 1)), ph = Math.atan2(v.z, v.x), d = th * R;
    uv.setXY(i, .5 + d * Math.cos(ph) / (2 * L.half), 1 - (.5 + d * Math.sin(ph) / (2 * L.half)));
  }
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: .95, metalness: 0 });
  const planet = new THREE.Mesh(geo, groundMat); planet.receiveShadow = true; scene.add(planet);
  const grassTex = await new THREE.TextureLoader().loadAsync(DIR + 'grass.webp');
  grassTex.colorSpace = THREE.SRGBColorSpace; grassTex.wrapS = grassTex.wrapT = THREE.MirroredRepeatWrapping; grassTex.repeat.set(48, 22);
  const geo2 = new THREE.SphereGeometry(R - .01, 240, 120, 0, Math.PI * 2, thMax, Math.PI - thMax), p2 = geo2.attributes.position, col = new Float32Array(p2.count * 3);
  for (let i = 0; i < p2.count; i++) { const th = Math.acos(THREE.MathUtils.clamp(p2.getY(i) / R, -1, 1)), k = THREE.MathUtils.smoothstep(th, thMax + .15, 2.3), c = 1 - .75 * k; col.set([c, c * .97, c * .92], i * 3) }
  geo2.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const rest = new THREE.Mesh(geo2, new THREE.MeshStandardMaterial({ map: grassTex, vertexColors: true, roughness: 1, metalness: 0 })); rest.receiveShadow = true; scene.add(rest);

  /* clouds: a sea of them around the planet's waist, a few higher up (sprites from one generated 2x2 sheet) */
  const cloudTex = await new THREE.TextureLoader().loadAsync(DIR + 'clouds.webp'); cloudTex.colorSpace = THREE.SRGBColorSpace;
  const clouds = [], rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 46; i++) {
    const t = cloudTex.clone(); t.repeat.set(.5, .5); t.offset.set((i % 2) * .5, (Math.floor(i / 2) % 2) * .5); t.needsUpdate = true;
    const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: 1 });
    const c = new THREE.Sprite(m), az = rnd(0, Math.PI * 2), hi = i < 12;   // hi: the far backdrop, never between the camera and the block
    const r = hi ? rnd(R * 3.6, R * 5) : rnd(R * 1.12, R * 1.75), y = hi ? rnd(-R * .4, R * .7) : rnd(-R * .6, R * .12);
    c.position.set(Math.cos(az) * r, y, Math.sin(az) * r); const sc = hi ? rnd(R * 1.4, R * 2.4) : rnd(R * .55, R * 1.05); c.scale.set(sc * 1.6, sc * .8, 1);
    c.userData.o = hi ? rnd(.35, .6) : rnd(.6, 1); clouds.push(c); scene.add(c);
  }
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexFn(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sunDisc.scale.setScalar(90); scene.add(sunDisc);

  /* stars for the night eras */
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(420 + Math.random() * 60); if (v.y < -80) v.y *= -1; sp.set([v.x, v.y, v.z], i * 3) }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);

  /* lit windows: the bright warm pixels the models were painted with glow at night, in the era's colour */
  const winU = { uWin: { value: new THREE.Color() }, uWinK: { value: 0 } };
  const glowWindows = m => {
    if (!m.map) return;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, winU);
      sh.fragmentShader = 'uniform vec3 uWin; uniform float uWinK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 t = texture2D(map, vMapUv).rgb; float lum = dot(t, vec3(.299, .587, .114));
          totalEmissiveRadiance += uWin * uWinK * smoothstep(.5, .78, lum) * smoothstep(.1, .32, t.r - t.b); }`);
    };
    m.customProgramCacheKey = () => 'hotg-win';
  };

  /* models */
  const loader = new GLTFLoader(), cache = {};
  // the first kit sits in m/, the era kit (names ending in their decade, e.g. wagon70, arena20) in m/era/
  const file = src => src === 'sedan80' || !/\d\d$/.test(src) ? src : 'era/' + src;
  const load = src => cache[src] || (cache[src] = loader.loadAsync(models + file(src) + '.glb').then(g => g.scene).catch(() => null));
  // fit a model into a footprint (w × d metres, longest side), sitting on the ground, front along +z
  const fit = (root, { w, d, h, yaw = 0 }) => {
    root.rotation.y = yaw; root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
    const k = h ? h / s.y : Math.min(w / s.x, d / s.z); root.scale.multiplyScalar(k); root.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(root), c = b2.getCenter(new THREE.Vector3());
    root.position.sub(new THREE.Vector3(c.x, b2.min.y, c.z));
    const g = new THREE.Group(); g.add(root); return g;
  };
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const dress = obj => obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach(m => { m.envMapIntensity = 1; glowWindows(m); for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) if (t) t.anisotropy = aniso }) } });
  // per-model fixes: Hunyuan3D keeps the 3/4 camera turn of the source shot, so each model gets its yaw back
  const FIX = { arena: { yaw: 0 }, barber: { yaw: 0 }, court: { yaw: Math.PI / 2 }, gym: { yaw: 0 }, store: { yaw: 0 }, video: { yaw: 0 }, mailbox: { yaw: 0, h: 1.3 }, lamp: { h: 4.6 }, tree: { h: 6.5 }, sedan80: { yaw: 0 },
    court90: { yaw: Math.PI / 2 }, court00: { yaw: Math.PI / 2 }, court10: { yaw: Math.PI / 2 }, court20: { yaw: Math.PI / 2 } };
  // a place's model for one era, fitted to its lot and stood on the planet (cached, so switching back is instant)
  const placed = {};
  const placeModel = async (k, src) => {
    const id = k + ':' + src; if (placed[id]) return placed[id];
    return placed[id] = (async () => {
      const raw = await load(src); if (!raw) return null; const p = L.places[k];
      const g = fit(raw.clone(), { w: p.w, d: p.d, ...(FIX[src] || {}) }); dress(g);
      g.userData.h = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y;   // measured upright, before it is stood on the planet
      stand(g, p.x, p.z, p.face); g.visible = false; scene.add(g);
      g.traverse(o => { if (o.isMesh) o.userData.place = k }); return g;
    })();
  };
  const places = {}, pickables = [];
  await Promise.all(Object.entries(L.places).map(async ([k, p]) => {
    const src = (DRESS[era] || DRESS['80s'])[k] || k, g = await placeModel(k, src) || await placeModel(k, k); if (!g) return;
    g.visible = true; const box = new THREE.Box3().setFromObject(g);
    places[k] = { ...p, key: k, obj: g, n: surf(p.x, p.z).n, top: surf(p.x, p.z, Math.min(box.getSize(new THREE.Vector3()).length() * .45, 14)).p, size: Math.max(p.w, p.d) };
  }));
  const repick = () => { pickables.length = 0; for (const k in places) places[k].obj.traverse(o => { if (o.isMesh) pickables.push(o) }) };
  repick();
  // street lamps (a glow + a light each), trees
  const lampRaw = await load('lamp'), treeRaw = await load('tree'), lamps = [];
  const glowTex = glowTexFn();
  for (const [x, z] of L.lamps) {
    const g = new THREE.Group(); if (lampRaw) { const m = fit(lampRaw.clone(), { h: 4.6 }); dress(m); g.add(m) }
    const n = stand(g, x, z, 0); scene.add(g);
    const head = surf(x, z, 4.4).p, light = new THREE.PointLight(0xffc27a, 0, 13, 1.6); light.position.copy(head); scene.add(light);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); glow.position.copy(head); glow.scale.setScalar(2.6); scene.add(glow);
    lamps.push({ light, glow });
  }
  const trees = [];
  if (treeRaw) L.trees.forEach(([x, z], i) => { const t = fit(treeRaw.clone(), { h: 5.5 + Math.random() * 2 }); dress(t); stand(t, x, z, Math.random() * 360); scene.add(t); trees.push({ obj: t, x, z, odd: i % 2 === 1 }) });

  // the era's things. A thing is fitted once per model and cloned; each era's set lives in its own group, shown with its era
  const proto = {};
  const thing = async (src, size) => {
    if (!proto[src]) proto[src] = load(src).then(raw => {
      if (!raw) return null; const s = SIZE[src] || size;
      const g = fit(raw.clone(), typeof s === 'object' ? { ...s, ...(FIX[src] || {}) } : { w: s, d: s, ...(FIX[src] || {}) }); dress(g); return g;
    });
    const g = await proto[src]; return g && g.clone();
  };
  const carLen = src => SIZE[src] || SIZE.car;
  const sets = {}, cars = [[0, .05], [2.4, .043]].map(([a, sp]) => { const holder = new THREE.Group(); scene.add(holder); return { obj: holder, a, sp } });
  const buildSet = e => sets[e] || (sets[e] = (async () => {
    const D = DRESS[e], grp = new THREE.Group(); grp.visible = false; scene.add(grp);
    const jobs = [];
    for (const [src, x, z, face] of D.park || []) jobs.push(thing(src, carLen(src)).then(c => { if (c) { stand(c, x, z, face, .02); grp.add(c) } }));
    for (const [src, x, z, face, h, roof] of D.props || []) jobs.push(thing(src, { h }).then(async c => {
      if (!c) return; let px = x, pz = z, lift = 0;
      if (roof) { const p = L.places[roof], g = await placeModel(roof, roof); px += p.x; pz += p.z; lift = g ? g.userData.h - .15 : 0 }
      stand(c, px, pz, face, lift); grp.add(c);
    }));
    if (D.palms) for (const t of trees) if (t.odd) jobs.push(thing('palm10', { h: 8.5 }).then(c => { if (c) { stand(c, t.x, t.z, Math.random() * 360); grp.add(c) } }));
    const carSrc = await Promise.all(D.cars.map(src => thing(src, carLen(src))));
    await Promise.all(jobs);
    return { grp, cars: carSrc };
  })());
  let dressed = 0;
  const dressEra = async e => {
    const D = DRESS[e]; if (!D) return; const token = ++dressed;
    const [set, ...models] = await Promise.all([buildSet(e), ...Object.keys(L.places).map(k => D[k] ? placeModel(k, D[k]) : null)]);
    if (token !== dressed) return;   // the era changed again while this one was loading
    for (const k in sets) sets[k].then(s => { s.grp.visible = sets[k] === sets[e] });
    Object.keys(L.places).forEach((k, i) => {
      const g = models[i]; if (!g || !places[k] || places[k].obj === g) return;
      places[k].obj.visible = false; g.visible = true; places[k].obj = g;
    });
    repick();
    trees.forEach(t => { t.obj.visible = !(D.palms && t.odd) });
    cars.forEach((c, i) => { c.obj.clear(); const m = set.cars[i] || set.cars[0]; if (m) c.obj.add(m) });
  };

  /* post: bloom, then tone mapping, then the era grade */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  if (hq) {
    const ao = new GTAOPass(scene, camera, 256, 256); ao.blendIntensity = .85;
    ao.updateGtaoMaterial({ radius: 1.2, distanceExponent: 1.4, thickness: 1, scale: 1, samples: 16 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    // the AO pass draws the scene again with its own material, which would turn the clouds, glows and stars into solid
    // squares; they are hidden for that draw (the image it darkens was already rendered with them)
    const flat = [...clouds, sunDisc, stars, ...lamps.map(l => l.glow)], aoRender = ao.render.bind(ao);
    ao.render = (...a) => { const v = flat.map(o => o.visible); flat.forEach(o => { o.visible = false }); aoRender(...a); flat.forEach((o, i) => { o.visible = v[i] }) };
    composer.addPass(ao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .5, .6); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader); composer.addPass(grade);

  /* camera: an orbit around a point on the planet. Overview looks down on the block from the south, like the look-dev. */
  const OV = () => ({ el: .66, dist: (innerWidth < 820 ? 3.2 : 1.62) * R, target: new THREE.Vector3(0, R * .9, 0) });
  const cam = { n: UP.clone(), f: new THREE.Vector3(0, 0, 1), ...OV() };
  const goal = { n: cam.n.clone(), f: cam.f.clone(), el: cam.el, dist: cam.dist, target: cam.target.clone() };
  let focused = null, spin = reduce ? 0 : .035, drag = null, hover = null;
  const overview = () => { focused = null; Object.assign(goal, { n: UP.clone(), ...OV() }); goal.f.set(cam.f.x, 0, cam.f.z).normalize() };
  const focus = k => {
    const p = places[k]; if (!p) return overview();
    focused = k; const { n } = surf(p.x, p.z);
    // look at the place from its front (its face direction on the map), a little above
    const face = THREE.MathUtils.degToRad(p.face), fm = new THREE.Vector3(Math.sin(face), 0, Math.cos(face));
    const f = fm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n)).normalize();
    Object.assign(goal, { n, f, el: .42, dist: Math.max(18, p.size * 2.3) * (innerWidth < 820 ? 1.35 : 1), target: surf(p.x, p.z, Math.max(1, p.size * .2)).p });
  };
  overview();
  const placeCam = () => {
    const back = cam.f.clone().multiplyScalar(Math.cos(cam.el)).add(cam.n.clone().multiplyScalar(Math.sin(cam.el)));
    camera.position.copy(cam.target).addScaledVector(back, cam.dist); camera.up.copy(cam.n); camera.lookAt(cam.target);
  };

  /* era */
  let cur = null;
  const setEra = (e, instant) => {
    const E = ERAS[e] || ERAS['80s']; cur = E; paintSky(E.sky, E.glow);
    clouds.forEach(c => { c.material.opacity = E.clouds * c.userData.o; c.material.color.set(E.glow).lerp(new THREE.Color('#ffffff'), .55) });
    sunDisc.material.opacity = E.sun[1] > 2 ? 1 : 0; sunDisc.material.color.set(E.sun[0]); sunDisc.position.copy(new THREE.Vector3(...E.sun[2]).normalize().multiplyScalar(380));
    scene.fog.color.set(E.fog[0]); scene.fog.density = E.fog[1];
    hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]); hemi.intensity = E.hemi[2];
    sun.color.set(E.sun[0]); sun.intensity = E.sun[1]; sun.target.position.set(0, R, 0); sun.position.copy(new THREE.Vector3(...E.sun[2]).normalize().multiplyScalar(130)).add(new THREE.Vector3(0, R, 0));
    sun.castShadow = E.sun[1] > 1.2;
    scene.environmentIntensity = E.env;
    winU.uWin.value.set(E.win[0]); winU.uWinK.value = E.win[1];
    groundMat.roughness = .95 - E.wet * .55;
    groundMat.color.set(E.ground || '#ffffff'); rest.material.color.set(E.ground || '#ffffff');   // the ground takes the night's colour; grass shouldn't glow green in the dark
    const lc = new THREE.Color(e === '2020s' || e === '2000s' ? '#DDEBFF' : e === '90s' ? '#FFD0F0' : '#FFC27A');
    lamps.forEach(l => { l.light.intensity = 26 * E.lamp; l.light.color.copy(lc); l.glow.material.opacity = .85 * E.lamp; l.glow.material.color.copy(lc) });
    stars.material.opacity = E.stars;
    bloom.strength = E.bloom[0]; bloom.radius = E.bloom[1]; bloom.threshold = E.bloom[2];
    const G = E.grade; grade.uniforms.uTint.value.set(...G.tint); grade.uniforms.uSat.value = G.sat; grade.uniforms.uCon.value = G.con;
    grade.uniforms.uLift.value = G.lift; grade.uniforms.uLiftCol.value.set(E.fog[0]); grade.uniforms.uGrain.value = G.grain; grade.uniforms.uVig.value = G.vig;
    dressEra(e);
  };
  setEra(era);

  /* input: drag to spin, click a place to fly to it, empty space to fly back out */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), el = renderer.domElement;
  const pick = e => { const b = el.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(pickables, false)[0]; return h ? h.object.userData.place : null };
  const listeners = { place: [], hover: [] }, emit = (t, v) => listeners[t].forEach(f => f(v));
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId) });
  el.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
      if (!focused) { goal.f.applyAxisAngle(goal.n, -dx * .006); goal.el = THREE.MathUtils.clamp(goal.el + dy * .004, .25, 1.35); spin = 0 }
      else { goal.f.applyAxisAngle(goal.n, -dx * .005); goal.el = THREE.MathUtils.clamp(goal.el + dy * .004, .15, 1.2) }
      return;
    }
    if (e.pointerType === 'mouse') { const k = pick(e); if (k !== hover) { hover = k; el.style.cursor = k ? 'pointer' : 'grab'; emit('hover', k) } }
  });
  el.addEventListener('pointerup', e => { const d = drag; drag = null; if (!d || d.moved > 8) return; const k = pick(e); if (k) { focus(k); emit('place', k) } else if (focused) { overview(); emit('place', null) } });
  el.addEventListener('wheel', e => { e.preventDefault(); goal.dist = THREE.MathUtils.clamp(goal.dist * (1 + Math.sign(e.deltaY) * .08), 14, R * 6) }, { passive: false });

  /* labels: the screen position of each place, for the page to draw its own (era-styled) tags */
  const screenOf = k => { const p = places[k]; if (!p) return null; const v = p.top.clone().project(camera); const b = el.getBoundingClientRect(); return { x: (v.x * .5 + .5) * b.width, y: (-v.y * .5 + .5) * b.height, behind: v.z > 1 || p.top.clone().sub(camera.position).dot(p.n) > 0 } };

  /* loop */
  const size = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  let raf = 0, last = performance.now(), visible = true, alive = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick) }); io.observe(host);
  const tick = now => {
    raf = 0; if (!alive) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!focused && !drag && spin) goal.f.applyAxisAngle(goal.n, spin * dt);
    const k = 1 - Math.pow(.0018, dt);
    cam.target.lerp(goal.target, k); cam.n.lerp(goal.n, k).normalize(); cam.f.lerp(goal.f, k);
    cam.f.sub(cam.n.clone().multiplyScalar(cam.f.dot(cam.n))).normalize(); cam.el += (goal.el - cam.el) * k; cam.dist += (goal.dist - cam.dist) * k;
    placeCam();
    for (const c of cars) { c.a += c.sp * dt * (reduce ? 0 : 1); const r = (L.ring[0] + L.ring[1]) / 2 + 1.3, x = Math.cos(c.a) * r, z = Math.sin(c.a) * r; stand(c.obj, x, z, -THREE.MathUtils.radToDeg(c.a), .02) }
    grade.uniforms.uTime.value = now / 1000;
    composer.render(dt);
    if (onFrame) onFrame();
    if (visible) raf = requestAnimationFrame(tick);
  };
  let onFrame = null;
  raf = requestAnimationFrame(tick);

  return {
    setEra, focus: k => { k ? focus(k) : overview() }, places: () => Object.keys(places), screenOf,
    on: (t, f) => listeners[t].push(f), frame: f => { onFrame = f },
    dispose: () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); el.remove() },
  };
}
