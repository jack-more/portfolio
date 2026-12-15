/* The table, in 3D. The room is one generated picture (brandkit-hotg-site/gen/locker3d/plate-d.png: the podcast set with
   the figurines, chairs and mics taken out) and the camera is fitted to it (the table's edge, 12 points, 5 px rms), so the
   table, cups, floor and the fans' numbered seats are the picture, and the players are real 3D bobbleheads standing in it.
   Bodies: generated figurines -> Hunyuan3D v3, blank egg heads cut off at the neck (gen/locker3d/cuthead.py).
   Heads: the real headshots, full head with the chin, pushed out by a depth map (Depth Anything v2) so a head can turn,
   nod and bobble on its spring (gen: scratchpad h25/heads25.py). An invisible copy of the table hides whoever is behind it.
   World units: the table's half-length is 1, its top is y = 0, the fans sit on the +z side. */
import * as THREE from 'three';
import { GLTFLoader } from '/hero/vendor/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/hero/vendor/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from '/hero/vendor/jsm/environments/RoomEnvironment.js';

const DIR = new URL('./', import.meta.url).href;
// the plate, and the camera fitted to it (fov is vertical, el = degrees above the table, d = distance to the target)
// phone: the high plate (gen/locker3d/plate-d.png), fitted to the table's edge, 12 points, 5 px rms
const HIGH = { w: 1376, h: 768, src: 'img/table/plate-sm.webp', you: [688, 700], cam: { fov: 30, el: 49.18, d: 3.488, tx: -.0297, tz: .0581 } };
// desktop: the low plate (gen/locker3d/plate-h.png), a fan's eye from the front row, 21:9; fitted by gen/locker3d/fitcam2.py
// (the table top's back edge, 32 points, and its two ends; under 1 px rms)
const LOW = { w: 2816, h: 1195, src: 'img/table/plate-low.webp', you: [1408, 960], cam: { fov: 38.95, el: 13.96, d: 2.855, tx: -.0118, tz: -.1042 } };
const TABLE = { a: .78, b: .78, h: .22 };
// bodies (gen/locker3d/bodies.jsonl): height, neck height as a fraction, neck and base offsets, all in model units
const BODY0 = {"baron":{"H":1.1024,"neck":0.6859,"nx":0.0068,"nz":-0.0325},"blake":{"H":1.1037,"neck":0.7141,"nx":-0.0028,"nz":-0.0041},"barnes":{"H":1.0986,"neck":0.7353,"nx":-0.0018,"nz":-0.0057},"jackson":{"H":1.104,"neck":0.7212,"nx":0.0055,"nz":-0.0032},"kg":{"H":1.0942,"neck":0.6482,"nx":-0.0014,"nz":-0.0239},"pierce":{"H":1.1146,"neck":0.6929,"nx":0.0111,"nz":-0.0219},"gil":{"H":1.1029,"neck":0.6318,"nx":0.0013,"nz":0.0185},"nick":{"H":1.0727,"neck":0.7094,"nx":0.0042,"nz":-0.0293},"jrich":{"H":1.107,"neck":0.6906,"nx":-0.0004,"nz":-0.0047},"tallen":{"H":1.0896,"neck":0.6859,"nx":0.0018,"nz":-0.0246}};
// heads (img/h25/heads.json): aspect w/h, neck point (fraction of the crop, from the top), face width as a fraction of the crop
const HEAD0 = {"baron":{"a":0.7598,"n":[0.501,0.978],"fw":0.769},"blake":{"a":0.6543,"n":[0.541,0.98],"fw":0.766},"barnes":{"a":0.6797,"n":[0.529,0.979],"fw":0.712},"jackson":{"a":0.6992,"n":[0.506,0.978],"fw":0.75},"kg":{"a":0.7109,"n":[0.534,0.977],"fw":0.744},"pierce":{"a":0.7285,"n":[0.496,0.978],"fw":0.757},"gil":{"a":0.6934,"n":[0.538,0.976],"fw":0.782},"nick":{"a":0.6914,"n":[0.448,0.982],"fw":0.663},"jrich":{"a":0.7793,"n":[0.483,0.978],"fw":0.753},"tallen":{"a":0.6719,"n":[0.539,0.978],"fw":0.807}};

// every body model we have (m/bodies.json, from cuthead.py)
const BODY = { ...BODY0 };
const bodiesReady = fetch(new URL('m/bodies.json', import.meta.url)).then(r => r.json()).then(j => {
  for (const [k, b] of Object.entries(j)) BODY[k] ||= { H: b.height, neck: b.neck, nx: b.neck_x, nz: b.neck_z } }).catch(() => {});
// every head we have (img/h25/heads.json), so any player can sit at the table
const HEAD = { ...HEAD0 };
const headsReady = fetch(new URL('img/h25/heads.json?v=6', import.meta.url)).then(r => r.json()).then(j => {
  for (const [k, m] of Object.entries(j)) HEAD[k] = { a: m.w / m.h, n: m.neck, fw: m.fw, f: m.face } }).catch(() => {});
/* proportions: the mini-figure look (big head, small stubby body, about two and a half heads tall, standing on a base) */
const NECK_H = .34;      // base to neck, world units
const FACE_W = .22;      // width of a face, world units: the head comes out about as tall as the body below the neck
const CHUNK = 1.28;      // bodies are widened this much against their height, so they read as toys
const SEAT_R = .2;     // how far behind the table edge a player stands
const SEATS = 6;
const HOP = .36;        // seconds per hop
const BASE_H = .05;     // the round lacquered base every figure stands on
const NECK_R = .03;     // the neck the head bobbles on

/* the bodies were generated standing on a round base: cut it off so the players stand on the floor.
   Returns the height of the base top in model units (the model's feet). */
function cutBase(scene, wide = .9) {
  scene.updateMatrixWorld(true);
  const v = new THREE.Vector3(), meshes = [];
  let y1 = -Infinity;
  scene.traverse(o => { if (o.isMesh) meshes.push(o) });
  const Y = meshes.map(o => { const p = o.geometry.attributes.position, y = new Float32Array(p.count), r = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); y[i] = v.y; r[i] = Math.hypot(v.x, v.z); if (v.y > y1) y1 = v.y }
    return [y, r] });
  // the base is the widest thing near the floor: its top is the highest slice in the bottom quarter that is still that wide
  const N = 75, step = y1 * .25 / N, rad = new Float32Array(N), cnt = new Uint32Array(N);
  for (const [y, r] of Y) for (let i = 0; i < y.length; i++) { const b = Math.floor(y[i] / step); if (b >= 0 && b < N) { cnt[b]++; rad[b] = Math.max(rad[b], r[i]) } }
  let top = 0;
  for (let b = 1; b < N; b++) if (cnt[b] > 3 && rad[b] >= rad[0] * wide) top = (b + 1) * step + y1 * .004;
  if (!top) return 0;
  meshes.forEach((o, m) => {
    const y = Y[m][0], g = o.geometry, idx = g.index ? g.index.array : Uint32Array.from({ length: y.length }, (_, i) => i), keep = [];
    for (let i = 0; i < idx.length; i += 3) if (Math.max(y[idx[i]], y[idx[i + 1]], y[idx[i + 2]]) >= top) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    g.setIndex(keep);
  });
  return top;
}

export async function createTable(stage, { players, lineup, bench = [], seats, onPick, onHover, phone }) {
  const PLATE = phone ? HIGH : LOW, CAM = PLATE.cam;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  stage.prepend(renderer.domElement);
  const canvas = renderer.domElement; canvas.className = 'gl';

  /* the plate, drawn first as the background, cropped the same way as the camera */
  const tl = new THREE.TextureLoader();
  const plateTex = await tl.loadAsync(DIR + PLATE.src);
  plateTex.colorSpace = THREE.SRGBColorSpace; plateTex.minFilter = THREE.LinearMipmapLinearFilter; plateTex.anisotropy = 4;
  const bgMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: plateTex }, crop: { value: new THREE.Vector4(0, 0, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec4 crop; varying vec2 vUv;
      void main(){ vec2 uv = crop.xy + vUv * crop.zw;
        gl_FragColor = mix(texture2D(map, clamp(uv, 0., 1.)), vec4(.043, .035, .027, 1.), smoothstep(.975, 1.09, uv.y));
      #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const bgScene = new THREE.Scene(); bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));
  const bgCam = new THREE.Camera();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAM.fov, PLATE.w / PLATE.h, .05, 40);
  const target = new THREE.Vector3(CAM.tx, 0, CAM.tz);
  const el = THREE.MathUtils.degToRad(CAM.el);
  camera.position.copy(target).add(new THREE.Vector3(0, Math.sin(el), Math.cos(el)).multiplyScalar(CAM.d));
  camera.lookAt(target);

  /* light: the plate's warm spot over the table, a dim cool fill, a little room reflection for the resin */
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .22;
  scene.add(new THREE.HemisphereLight(0xfff4e2, 0xb9ab95, .95));
  const key = new THREE.SpotLight(0xfff0dc, 13, 9, .9, .8, 1.6);
  key.position.set(-.15, 2.6, .55); key.target.position.set(0, -.2, -.25);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .01; key.shadow.radius = 6;
  key.shadow.camera.near = .5; key.shadow.camera.far = 6;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffb070, .7); rim.position.set(.4, 1.2, -2.5); scene.add(rim);

  /* the HOTG set: a cream room, the four blooms on the wall, and the table is the bloom */
  renderer.setClearColor(0xF2EBDD, 1);
  const cream = new THREE.MeshStandardMaterial({ color: 0xF2EBDD, roughness: .92 });
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 6, 96, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xEFE6D5, roughness: .95, side: THREE.BackSide }));
  cyc.position.set(0, 3 - TABLE.h, .4); cyc.receiveShadow = true; scene.add(cyc);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), cream); ground.rotation.x = -Math.PI / 2; ground.position.y = -TABLE.h - .001; ground.receiveShadow = true; scene.add(ground);
  ['red', 'green', 'blue', 'yellow'].forEach((c, i) => tl.loadAsync(DIR + `../shows/img/bloom-${c}.png`).then(t => { t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
    const a = Math.PI + [.84, .58, -.58, -.84][i]; m.position.set(Math.sin(a) * 4.5, .3, .4 + Math.cos(a) * 4.5); m.lookAt(0, .3, .4); scene.add(m) }));
  const BLOOM = [0.8422, 0.8652, 0.923, 0.9701, 0.9919, 0.9893, 0.9785, 0.9701, 0.9705, 0.9798, 0.9903, 0.9963, 0.9844, 0.9602, 0.9641, 0.9795, 0.9842, 0.9761, 0.9545, 0.9048, 0.7866, 0.7643, 0.7622, 0.7677, 0.7866, 0.8338, 0.8872, 0.9161, 0.9369, 0.9539, 0.9658, 0.9751, 0.9818, 0.9858, 0.9872, 0.9855, 0.9808, 0.9728, 0.9619, 0.9513, 0.9445, 0.9454, 0.9554, 0.9702, 0.984, 0.9912, 0.984, 0.9702, 0.9554, 0.9454, 0.9445, 0.9513, 0.9619, 0.9728, 0.9808, 0.9855, 0.9872, 0.9858, 0.9818, 0.9751, 0.9658, 0.9539, 0.9369, 0.9161, 0.8872, 0.8338, 0.7866, 0.7677, 0.7622, 0.7643, 0.7866, 0.9048, 0.9545, 0.9761, 0.9842, 0.9795, 0.9641, 0.9602, 0.9844, 0.9963, 0.9903, 0.9798, 0.9705, 0.9701, 0.9785, 0.9893, 0.9919, 0.9701, 0.923, 0.8652, 0.8422, 0.8652, 0.923, 0.9701, 0.9919, 0.9893, 0.9785, 0.9701, 0.9705, 0.9798, 0.9903, 0.9963, 0.9844, 0.9602, 0.9641, 0.9795, 0.9842, 0.9761, 0.9545, 0.9048, 0.7866, 0.7643, 0.7622, 0.7677, 0.7866, 0.8338, 0.8872, 0.9161, 0.9369, 0.9539, 0.9658, 0.9751, 0.9818, 0.9858, 0.9872, 0.9855, 0.9808, 0.9728, 0.9619, 0.9513, 0.9445, 0.9454, 0.9554, 0.9702, 0.984, 0.9912, 0.984, 0.9702, 0.9554, 0.9454, 0.9445, 0.9513, 0.9619, 0.9728, 0.9808, 0.9855, 0.9872, 0.9858, 0.9818, 0.9751, 0.9658, 0.9539, 0.9369, 0.9161, 0.8872, 0.8338, 0.7866, 0.7677, 0.7622, 0.7643, 0.7866, 0.9048, 0.9545, 0.9761, 0.9842, 0.9795, 0.9641, 0.9602, 0.9844, 0.9963, 0.9903, 0.9798, 0.9705, 0.9701, 0.9785, 0.9893, 0.9919, 0.9701, 0.923, 0.8652];
  const rOf = a => { const d = ((a * 180 / Math.PI) % 360 + 360) % 360 / 2, i = Math.floor(d), f = d - i; return BLOOM[i % 180] * (1 - f) + BLOOM[(i + 1) % 180] * f };
  const shape = new THREE.Shape(); for (let k = 0; k <= 360; k++) { const a = k / 360 * Math.PI * 2, r = rOf(a); k ? shape.lineTo(r * Math.cos(a), r * Math.sin(a)) : shape.moveTo(r, 0) }
  /* the table top is the brand bloom, rendered from the brand page's mark */
  const topTex = tl.load(DIR + '../shows/img/table-top.jpg'); topTex.colorSpace = THREE.SRGBColorSpace; topTex.anisotropy = 8; topTex.repeat.set(.5, .5); topTex.offset.set(.5, .5);
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: .07, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 1 });
  slabGeo.rotateX(-Math.PI / 2); slabGeo.translate(0, -.082, 0);
  const slab = new THREE.Mesh(slabGeo, [new THREE.MeshStandardMaterial({ map: topTex, roughness: .7, color: 0xd9d2c8 }), new THREE.MeshStandardMaterial({ color: 0x1A1716, roughness: .5 })]);
  slab.scale.set(TABLE.a, 1, TABLE.b); slab.castShadow = slab.receiveShadow = true; scene.add(slab);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(.34, .44, TABLE.h - .08, 48), new THREE.MeshStandardMaterial({ color: 0x1A1716, roughness: .5 }));
  ped.scale.set(1, 1, TABLE.b / TABLE.a * 1.6); ped.position.y = -TABLE.h / 2 - .04; ped.castShadow = true; scene.add(ped);
  /* the table: invisible, writes depth only, so players behind it are cut by its edge; its top and the floor catch shadows */
  const tableGeo = new THREE.CylinderGeometry(1, 1, TABLE.h, 96, 1); tableGeo.translate(0, -TABLE.h / 2 - .002, 0);
  const occ = new THREE.Mesh(tableGeo, new THREE.MeshBasicMaterial({ colorWrite: false }));
  occ.scale.set(TABLE.a, 1, TABLE.b); occ.renderOrder = -1;
  const top = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShadowMaterial({ opacity: .42 }));
  top.rotation.x = -Math.PI / 2; top.scale.set(TABLE.a * .985, TABLE.b * .985, 1); top.position.y = .001; top.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: .5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -TABLE.h; floor.receiveShadow = true;
  // a soft contact shadow under each base, so nobody floats while the shadow map is soft
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(.55, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })();

  /* seats: on the far side of the table, all facing the fans; the bench is on the floor to the right */
  const seatPos = i => { const t = THREE.MathUtils.degToRad(-162 + i * (124 / (SEATS - 1)));
    return new THREE.Vector3((TABLE.a + SEAT_R) * Math.cos(t), -TABLE.h, (TABLE.b + SEAT_R) * Math.sin(t)) };
  const benchPos = i => new THREE.Vector3((phone ? 2.3 : 3.5) + i * .25, -TABLE.h, -.55 - i * .1);   // off the right edge, out of shot
  const offPos = new THREE.Vector3(phone ? 2.4 : 3.6, -TABLE.h, -.6);   // off the edge of the picture, where players come and go
  // path along the back of the table between two angles, then out to the bench
  const angOf = p => Math.atan2(p.z / (TABLE.b + SEAT_R), p.x / (TABLE.a + SEAT_R));
  const arc = (a0, a1, lane = 0) => { const n = Math.max(1, Math.round(Math.abs(a1 - a0) / .32)), out = [];
    for (let i = 1; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, r = 1 + lane;
      out.push(new THREE.Vector3((TABLE.a + SEAT_R) * r * Math.cos(t), -TABLE.h, (TABLE.b + SEAT_R) * r * Math.sin(t))) }
    return out };

  /* mics: one 3D desk mic per seat on the table top, pointed at the seat */
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const micG = await gl.loadAsync(DIR + 'm/mic.glb?v=2');
  const mics = [];
  for (let i = 0; i < SEATS; i++) {
    const s = seatPos(i), t = angOf(s), m = micG.scene.clone(true);
    m.scale.setScalar(.13 / 1.0281);
    m.position.set(TABLE.a * .8 * Math.cos(t), 0, TABLE.b * .62 * Math.sin(t));
    m.rotation.y = Math.atan2(s.x - m.position.x, s.z - m.position.z);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material.envMapIntensity = .6 } });
    scene.add(m); mics.push(m);
  }

  /* every figure gets the same lacquered base, and a neck in his own skin tone (sampled from under his chin) so the cut never shows */
  const baseGeo = new THREE.CylinderGeometry(.15, .16, BASE_H, 48); baseGeo.translate(0, BASE_H / 2, 0);
  const baseMat = new THREE.MeshPhysicalMaterial({ color: 0x0d0b0a, roughness: .28, clearcoat: 1, clearcoatRoughness: .18, envMapIntensity: .9 });
  const rimGeo = new THREE.TorusGeometry(.155, .004, 8, 64); rimGeo.rotateX(Math.PI / 2); rimGeo.translate(0, BASE_H * .82, 0);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb08a4e, metalness: 1, roughness: .32, envMapIntensity: 1.2 });
  const neckGeo = new THREE.CylinderGeometry(NECK_R * .9, NECK_R, .045, 24); neckGeo.translate(0, .0225, 0);
  const skinOf = (img, nx, ny, f) => { try {
      const c = document.createElement('canvas'), w = c.width = 64, h = c.height = Math.round(64 * img.height / img.width), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h); let r = 0, gg = 0, b = 0, n = 0;
      // the cheeks, under the eyes (a beard or a shadow under the chin would make the neck too dark)
      const y0 = f ? f[1] + .03 : ny - .16, y1 = f ? f[1] + .08 : ny - .1, xs = f ? [[f[0] - .24, f[0] - .14], [f[0] + .14, f[0] + .24]] : [[nx - .08, nx + .08]];
      for (const [x0, x1] of xs) for (let y = Math.round(h * y0); y < Math.round(h * y1); y++) for (let x = Math.round(w * x0); x < Math.round(w * x1); x++) {
        const d = g.getImageData(x, y, 1, 1).data; if (d[3] > 200) { r += d[0]; gg += d[1]; b += d[2]; n++ } }
      return n ? new THREE.Color(`rgb(${r / n | 0},${gg / n | 0},${b / n | 0})`) : new THREE.Color(0x6b4a36);
    } catch { return new THREE.Color(0x6b4a36) } };

  /* the players */
  const headMat = (k, map, dmap) => new THREE.ShaderMaterial({
    alphaToCoverage: true,   // soft, antialiased head outline instead of a hard pixel cut
    uniforms: { map: { value: map }, dmap: { value: dmap }, amp: { value: 0 }, size: { value: new THREE.Vector2(1, 1) },
      nx: { value: .5 }, lightDir: { value: new THREE.Vector3(-.15, .85, .5).normalize() }, warm: { value: new THREE.Color(1.0, .87, .72) }, lift: { value: .22 } },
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
    fragmentShader: `uniform sampler2D map, dmap; uniform vec3 lightDir, warm; uniform float lift, nx; varying vec2 vUv; varying vec3 vN;
      void main(){
        vec4 c = texture2D(map, vUv); float al = clamp((c.a - .5) / max(fwidth(c.a), 1e-4) + .5, 0., 1.);
        // round off the bottom of the cut-out (square neck and shoulder corners) into a jaw, so the big head reads as one sculpted piece
        if (vUv.y < .56) { float e = length(vec2((vUv.x - nx) / .43, (vUv.y - .56) / .5)); al *= 1. - smoothstep(.96, 1.0, e); }
        if (al <= .01) discard;
        vec3 N = normalize(vN);
        // the face is a studio photo; pull it into the room: warmer, a touch darker, more contrast, lit from the lamp above the table
        vec3 base = pow(c.rgb, vec3(1.12)) * warm;
        float l = max(dot(N, lightDir), 0.);
        float d = texture2D(dmap, vUv).r;                       // depth: low at the edges of the head, high at the nose
        float ao = mix(.62, 1., smoothstep(.04, .42, d));        // the sides of the head turn away from the light
        float under = mix(.72, 1., smoothstep(.02, .2, vUv.y));  // the jaw sits in its own shadow
        vec3 col = base * (.44 + .7 * l + lift) * ao * under;
        // a painted-resin gloss, like a real bobblehead
        vec3 H = normalize(lightDir + vec3(0., 0., 1.));
        float sp = pow(max(dot(N, H), 0.), 36.) * .22 * smoothstep(.15, .5, d);
        col += vec3(1., .86, .7) * sp;
        gl_FragColor = vec4(col, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const F = new Map();
  await Promise.all([headsReady, bodiesReady]);
  // one load per body model; players who share a body get their own copy of it
  const glbs = {}, glb = b => glbs[b] ||= gl.loadAsync(DIR + `m/${b}.glb?v=2`).then(g => (g.baseTop = cutBase(g.scene, b === 'quentin-richardson' ? .75 : .9), g));
  const ldr = await Promise.all(players.map(async p => {
    const [g0, map, dmap] = await Promise.all([glb(p.body), tl.loadAsync(DIR + `img/h25/${p.head}.webp?v=6`), tl.loadAsync(DIR + `img/h25/${p.head}-d.png?v=6`)]);
    const g = { scene: g0.scene.clone(true), top: g0.baseTop };
    g.scene.traverse(o => { if (o.isMesh) o.material = o.material.clone() });
    return [p, g, map, dmap];
  }));
  for (const [p, g, map, dmap] of ldr) {
    const B = BODY[p.body], Hd = HEAD[p.head];
    const s = NECK_H / (B.H * B.neck - g.top);
    const fig = new THREE.Group(), body = g.scene;
    body.scale.set(s * CHUNK, s, s * CHUNK); body.position.set(-B.nx * s * CHUNK, BASE_H - g.top * s, -B.nz * s * CHUNK);
    body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = .5; o.material.roughness = Math.max(.42, o.material.roughness ?? .5) } });
    fig.add(body);
    const base = new THREE.Mesh(baseGeo, baseMat), rimg = new THREE.Mesh(rimGeo, rimMat);
    base.castShadow = base.receiveShadow = true; fig.add(base, rimg);
    const skin = skinOf(map.image, Hd.n[0], Hd.n[1], Hd.f);
    skin.convertSRGBToLinear();
    const neck = new THREE.Mesh(neckGeo, new THREE.MeshStandardMaterial({ color: skin.multiplyScalar(.82), roughness: .45, envMapIntensity: .4 }));
    neck.position.y = BASE_H + NECK_H - .042; neck.castShadow = true; fig.add(neck);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(.44, .44), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .9 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .003; blob.renderOrder = 1; fig.add(blob);
    // the head: a displaced sheet, its neck point at the pivot
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; dmap.colorSpace = THREE.NoColorSpace;
    const W = FACE_W / Hd.fw, Ht = W / Hd.a, amp = W * .42;
    const hm = headMat(p.k, map, dmap); hm.uniforms.amp.value = amp; hm.uniforms.size.value.set(W, Ht); hm.uniforms.nx.value = Hd.n[0];
    const head = new THREE.Mesh(new THREE.PlaneGeometry(W, Ht, 96, 128), hm);
    head.position.set((.5 - Hd.n[0]) * W, (Hd.n[1] - .5) * Ht, -amp * .55);
    head.castShadow = true;
    head.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5 });
    const pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'; pivot.add(head); scene.add(pivot);
    // hit area for hover and click
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, NECK_H + Ht * .95, 8), new THREE.MeshBasicMaterial());
    hit.position.y = BASE_H + (NECK_H + Ht * .95) / 2; hit.visible = false; hit.userData.k = p.k; fig.add(hit);
    scene.add(fig);
    F.set(p.k, { p, fig, body, neck, pivot, head, hit, s, Ht, W,
      spot: null, path: [], hopT: 0, from: new THREE.Vector3(), to: new THREE.Vector3(),
      ax: 0, az: 0, vx: 0, vz: 0, yaw: 0, gaze: 0, nod: 0, talk: 0, squash: 0, ph: Math.random() * 10 });
  }

  /* where everyone starts */
  const at = new Map();     // spot -> key  ('s0'..'s5', 'b0'..'b3')
  const put = (k, spot) => { const f = F.get(k); f.spot = spot; at.set(spot, k); f.fig.position.copy(spotPos(spot)); f.path = [] };
  const spotPos = spot => spot[0] === 's' ? seatPos(+spot.slice(1)) : spot[0] === 'b' ? benchPos(+spot.slice(1)) : offPos.clone();
  lineup.forEach((k, i) => put(k, 's' + (seats ? seats[i] : i)));
  bench.forEach((k, i) => put(k, 'b' + i));
  for (const [k, f] of F) if (!f.spot) put(k, 'off');

  /* moving: hop along a path; a player hopping to a seat that's taken waits for it */
  const pathTo = (f, spot) => {
    const a = f.fig.position.clone(), b = spotPos(spot), out = [];
    const onTable = v => v.x < TABLE.a + SEAT_R + .2;   // anything further right is the bench / off
    const lane = f.lane || 0;
    if (onTable(a) && onTable(b)) out.push(...arc(angOf(a), angOf(b), lane));
    else if (onTable(a)) { out.push(...arc(angOf(a), -.3, lane)); out.push(new THREE.Vector3(1.6, -TABLE.h, -.45)); out.push(b) }
    else if (onTable(b)) { out.push(new THREE.Vector3(1.6, -TABLE.h, -.45)); out.push(...arc(-.3, angOf(b), lane)); }
    else out.push(b);
    // split long straight hops
    const pts = []; let prev = a;
    for (const p of out) { const n = Math.max(1, Math.round(prev.distanceTo(p) / .3)); for (let i = 1; i <= n; i++) pts.push(prev.clone().lerp(p, i / n)); prev = p }
    return pts;
  };
  const moveTo = (k, spot, lane = 0) => new Promise(res => {
    const f = F.get(k); if (at.get(f.spot) === k) at.delete(f.spot);
    f.spot = spot; at.set(spot, k); f.lane = lane; f.path = pathTo(f, spot); f.done = res; f.hopT = 0; f.from.copy(f.fig.position);
    if (!f.path.length) res();
  });

  /* camera crop: the plate fills the stage like background-size: cover, focused on the table.
     On a phone the stage is tall, so only part of the table fits: it pans to whoever is talking, and a swipe pans it by hand. */
  let vw = 1, vh = 1, cw = PLATE.w, ch = PLATE.h;
  const FOCUS = { x: .5, y: phone ? .2 : .25 }; let panTo = .5, handUntil = 0;
  const TOP = phone ? PLATE.h * .16 : 0;   // headroom above the picture on a phone, so the back row's heads aren't cut
  const cyOf = () => -TOP + (PLATE.h + TOP - ch) * FOCUS.y;
  const camFull = camera.clone();
  function crop() {
    const cx = (PLATE.w - cw) * FOCUS.x, cy = cyOf();
    camera.setViewOffset(PLATE.w, PLATE.h, cx, cy, cw, ch); camera.aspect = PLATE.w / PLATE.h; camera.updateProjectionMatrix();
    bgMat.uniforms.crop.value.set(cx / PLATE.w, 1 - (cy + ch) / PLATE.h, cw / PLATE.w, ch / PLATE.h);
  }
  function resize() {
    const r = stage.getBoundingClientRect(); vw = Math.max(1, r.width); vh = Math.max(1, r.height);
    renderer.setSize(vw, vh, false); canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
    const H = PLATE.h + TOP, sa = vw / vh;
    cw = PLATE.w; ch = H;
    if (sa > PLATE.w / H) ch = PLATE.w / sa; else cw = H * sa;
    crop();
  }
  const panRange = () => PLATE.w - cw;
  const followK = k => { const f = F.get(k); if (!f || panRange() < 2 || performance.now() < handUntil) return;
    const p = f.fig.position.clone(); p.y += NECK_H; p.project(camFull);
    const px = (p.x + 1) / 2 * PLATE.w; panTo = THREE.MathUtils.clamp((px - cw / 2) / panRange(), 0, 1) };
  // swipe to pan (phone); vertical drags still scroll the page
  let drag = null;
  canvas.addEventListener('pointerdown', e => { if (panRange() > 2 && e.pointerType !== 'mouse') drag = { x: e.clientX, f: FOCUS.x, moved: false } });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true;
    panTo = FOCUS.x = THREE.MathUtils.clamp(drag.f - dx * (cw / vw) / panRange(), 0, 1); handUntil = performance.now() + 7000; crop() });
  const endDrag = () => { if (drag && drag.moved) { canvas.dataset.dragged = '1'; setTimeout(() => delete canvas.dataset.dragged, 50) } drag = null };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  new ResizeObserver(resize).observe(stage); resize();

  /* pointer */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hover = null;
  const hits = () => [...F.values()].filter(f => f.spot !== 'off').map(f => f.hit);
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(hits(), false)[0]; return h ? h.object.userData.k : null };
  canvas.addEventListener('pointermove', e => { const k = pick(e); if (k !== hover) { hover = k; canvas.style.cursor = k ? 'pointer' : ''; if (k) bump(k, 1.2); onHover && onHover(k) } });
  canvas.addEventListener('pointerleave', () => { hover = null; onHover && onHover(null) });
  canvas.addEventListener('click', e => { if (canvas.dataset.dragged) return; const k = pick(e); if (k) { bump(k, 2); onPick && onPick(k) } });
  const bump = (k, s = 1) => { const f = F.get(k); if (!f) return; f.vz += (Math.random() < .5 ? -1 : 1) * 4.5 * s; f.vx += 2.2 * s };

  /* gaze: who everyone looks at; null = the fans (the camera) */
  let lookAt = null;

  /* the loop */
  const clock = new THREE.Clock(); let t = 0, running = true, visible = true;
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function tick() {
    const dt = Math.min(clock.getDelta(), 1 / 20); t += dt;
    for (const [k, f] of F) {
      // hopping
      if (f.path.length) {
        f.hopT += dt / HOP; const u = Math.min(f.hopT, 1);
        f.fig.position.lerpVectors(f.from, f.path[0], u); f.fig.position.y += Math.sin(Math.PI * u) * .085;
        const dir = tmp.subVectors(f.path[0], f.from); if (dir.lengthSq() > 1e-6) f.yawTo = Math.atan2(dir.x, dir.z);
        f.squash = u < .15 ? -(1 - u / .15) * .5 : u > .85 ? -((u - .85) / .15) * .6 : Math.sin(Math.PI * u) * .35;
        if (u >= 1) { f.from.copy(f.path.shift()); f.hopT = 0; f.vx += 2.6; f.vz += (Math.random() - .5) * 2;
          if (!f.path.length) { f.yawTo = null; f.squash = -.4; f.done && f.done(); f.done = null } }
      } else f.squash *= Math.exp(-dt * 10);
      // body: face the way he hops, otherwise face the fans; a little sway
      const toCam = Math.atan2(camera.position.x - f.fig.position.x, camera.position.z - f.fig.position.z);
      const want = f.yawTo != null ? f.yawTo : toCam * .55 + Math.sin(t * .6 + f.ph) * .06;
      f.yaw += (Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw))) * Math.min(1, dt * 7);
      f.fig.rotation.y = f.yaw;
      const sq = f.squash * .09, talkB = f.talk ? (f.lv != null ? f.lv * .01 : Math.max(0, Math.sin(t * 9)) * .006) : 0;
      f.body.scale.set(f.s * CHUNK * (1 - sq * .5), f.s * (1 + sq + talkB), f.s * CHUNK * (1 - sq * .5));
      f.neck.position.y = BASE_H + NECK_H * (1 + sq + talkB) - .042;
      // the spring: pitch (ax) and roll (az) around the neck
      const K = 95, C = 5;
      const nod = f.talk ? (f.lv != null ? f.lv * .12 - .02 : Math.max(0, Math.sin(t * 7.5 + f.ph)) * .05 - .02) : 0;
      f.vx += (-K * (f.ax - nod) - C * f.vx) * dt; f.vz += (-K * f.az - C * f.vz) * dt;
      f.ax += f.vx * dt; f.az += f.vz * dt;
      // a slow idle wobble so the room is never still
      const idle = Math.sin(t * 1.7 + f.ph) * .018, idle2 = Math.sin(t * 1.1 + f.ph * 1.7) * .03;
      // the head sits on the neck, faces the fans, and turns toward whoever is talking
      tmp.set(0, BASE_H + NECK_H * (1 + sq + talkB) - .03, 0).applyEuler(f.fig.rotation).add(f.fig.position);
      f.pivot.position.copy(tmp);
      const camYaw = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z);
      let g = 0;
      const L = lookAt && lookAt !== k && F.get(lookAt);
      if (L && L.spot !== 'off') { const ly = Math.atan2(L.fig.position.x - tmp.x, L.fig.position.z - tmp.z); g = THREE.MathUtils.clamp(Math.atan2(Math.sin(ly - camYaw), Math.cos(ly - camYaw)), -.75, .75) }
      if (f.path.length && f.yawTo != null) g = THREE.MathUtils.clamp(Math.atan2(Math.sin(f.yawTo - camYaw), Math.cos(f.yawTo - camYaw)), -.6, .6);
      f.gaze += (g - f.gaze) * Math.min(1, dt * 5);
      const camEl = Math.atan2(camera.position.y - tmp.y, Math.hypot(camera.position.x - tmp.x, camera.position.z - tmp.z));
      f.pivot.rotation.set(-camEl * .42 + f.ax + idle, camYaw + f.gaze + idle2, f.az);
    }
    if (panRange() > 2 && Math.abs(panTo - FOCUS.x) > 1e-4 && !drag) { FOCUS.x += (panTo - FOCUS.x) * Math.min(1, dt * 2.6); crop() }
    renderer.clear(); renderer.render(scene, camera);
  }
  function loop() { if (renderer.getContext().isContextLost()) return; if (running && visible) tick(); requestAnimationFrame(loop) }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; clock.getDelta() }).observe(stage);
  document.addEventListener('visibilitychange', () => clock.getDelta());
  tick(); loop();

  /* screen position of a player's head top / of a world point, in stage pixels */
  const screenOf = v => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * vw, y: (1 - p.y) / 2 * vh } };
  return {
    F, at, moveTo, bump,
    spotOf: k => F.get(k)?.spot,
    seated: () => Array.from({ length: SEATS }, (_, i) => at.get('s' + i)).filter(Boolean),
    benched: () => [0, 1, 2, 3].map(i => at.get('b' + i)).filter(Boolean),
    talk(k, on) { const f = F.get(k); if (f) { f.talk = on; if (!on) f.lv = null } lookAt = on ? k : null },
    level(k, v) { const f = F.get(k); if (f) f.lv = v },   // 0..1 from his voice, so the head moves with what he says
    lookAtFans() { lookAt = null; for (const f of F.values()) { f.vx += 1.6; } },
    headBox(k) { const f = F.get(k); if (!f) return null; const c = f.pivot.position.clone(); c.y += f.Ht * .55;
      const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(f.W * .45);
      const a = screenOf(c.clone().sub(r)), b = screenOf(c.clone().add(r)), m = screenOf(c); return { x: m.x, y: m.y, w: Math.abs(b.x - a.x) } },
    headTop(k) { const f = F.get(k); if (!f) return null; const v = f.pivot.position.clone(); v.y += f.Ht * .98; return screenOf(v) },
    youScreen() { return this.seatScreen(...PLATE.you) },   // the fan's own seat (front row, centre)
    seatScreen(px, py) { // a point in plate pixels -> stage pixels
      const cx = (PLATE.w - cw) * FOCUS.x, cy = cyOf(); return { x: (px - cx) / cw * vw, y: (py - cy) / ch * vh } },
    follow: followK,
    pause(on) { running = !on; clock.getDelta() },
    dispose() { running = false; renderer.dispose(); renderer.forceContextLoss(); canvas.remove() },
    canvas,
  };
}
