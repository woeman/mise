/* Mise: the 3D camera room for the Cameras tab, made from the lab test room (lab/3d-room.html, which stays as it was).
   A tilt-shift 3D trattoria with ChatGPT's photographic materials (art/3d/web) and a brick pizza oven, seen through fixed cameras.
   js/game.js mounts its canvas into the camera box (ROOM3D.mount), picks the camera by the game's camera id (ROOM3D.setCam)
   and says whether the venue is serving and how full it is (ROOM3D.setService). The game draws its own CCTV overlay on top.
   If WebGL is off it sets window.ROOM3D_FAILED and the game shows a photo instead. */
/* Mise lab: a tilt-shift 3D dining room seen through fixed security cameras.
   A test of the look only. Version 2: blur kept to thin bands at the edges, textured surfaces, softer shadows, muted colour with grain, candles and steam, people in natural proportions. Version 4 adds ChatGPT's photographic materials (oak floor, plaster, sooty oven brick, terracotta, marble, walnut, linen, velvet, brass) and real dishes on the plates, from art/3d/web. Version 3: the oven has an open mouth with fire inside, the pizza chef works in front of it and no table sits against it, pendant lamps hang on cords over the tables, and diners wear varied outfits (dresses, jackets, knits, patterns, scarves, hats, glasses, hair styles). Nothing here touches the game or its save.
   Units are metres. x runs left (bar) to right (windows), z runs back (kitchen) to front (door). */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- renderer, scene, post ---------- */
const stage = document.createElement("div"); stage.className = "r3d-stage";
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }); }
catch (e) { window.ROOM3D_FAILED = true; dispatchEvent(new Event("room3d-failed")); throw e; }
const PR = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCF honours shadow.radius, which softens the edges
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x140d08);
const camera = new THREE.PerspectiveCamera(20, 1, 1, 120);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
// tilt-shift kept to a thin band: sharp across the middle ~70% of the height, a soft blur only at the very top and bottom
const tiltShader = dir => ({
  uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() }, band: { value: 0.34 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; uniform float band; varying vec2 vUv;
    void main(){
      float k = smoothstep(band, 0.5, abs(vUv.y - 0.5));
      vec2 d = dir * k;
      vec4 s = texture2D(tDiffuse, vUv) * 0.2270270270;
      s += (texture2D(tDiffuse, vUv + d * 1.3846153846) + texture2D(tDiffuse, vUv - d * 1.3846153846)) * 0.3162162162;
      s += (texture2D(tDiffuse, vUv + d * 3.2307692308) + texture2D(tDiffuse, vUv - d * 3.2307692308)) * 0.0702702703;
      gl_FragColor = s;
    }`
});
const tiltH = new ShaderPass(tiltShader()), tiltV = new ShaderPass(tiltShader());
composer.addPass(tiltH); composer.addPass(tiltV);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, sat: { value: 0.88 }, warm: { value: new THREE.Vector3(1.05, 1.0, 0.9) }, t: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat; uniform vec3 warm; uniform float t; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, sat) * warm;
      vec3 cc = clamp(c.rgb, 0.0, 1.0); c.rgb = mix(c.rgb, cc * cc * (3.0 - 2.0 * cc), 0.25); // a gentle film curve
      vec2 q = vUv - 0.5; c.rgb *= 1.0 - dot(q, q) * 0.45;
      float g = fract(sin(dot(vUv * 913.7 + t, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      c.rgb += g * 0.05 * (0.35 + l);
      gl_FragColor = c;
    }`
});
composer.addPass(grade);
composer.addPass(new OutputPass());

/* ---------- materials ---------- */
const matCache = new Map();
function mat(color, o = {}) {
  const key = color + Object.entries(o).map(([k, v]) => k + ":" + (v && v.isTexture ? v.uuid : v)).join(",");
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }));
  return matCache.get(key);
}
// small canvas textures, near-white so each material keeps its colour; one tile is one metre
function canvasTex(size, draw, repeat = 1) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
  return t;
}
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
const TEX = {
  wood: canvasTex(256, (x, n) => { // long grain with a few knots
    x.fillStyle = grey(214); x.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) { const y = Math.random() * n, w = rand(0.6, 2.4); x.strokeStyle = grey(Math.round(rand(150, 250)), rand(0.25, 0.6)); x.lineWidth = w;
      x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= n; px += 16) x.lineTo(px, y + Math.sin(px / rand(30, 60) + i) * rand(1, 4)); x.stroke(); }
    for (let k = 0; k < 2; k++) { const kx = rand(30, n - 30), ky = rand(30, n - 30); for (let r = 9; r > 1; r -= 2) { x.strokeStyle = grey(120 + r * 10, 0.5); x.lineWidth = 1.2; x.beginPath(); x.ellipse(kx, ky, r * 2.2, r, 0, 0, 7); x.stroke(); } }
  }, 2),
  linen: canvasTex(128, (x, n) => { // a soft weave
    x.fillStyle = grey(240); x.fillRect(0, 0, n, n);
    for (let i = 0; i < n; i += 2) { x.fillStyle = grey(Math.round(rand(222, 250)), 0.7); x.fillRect(0, i, n, 1); x.fillStyle = grey(Math.round(rand(222, 250)), 0.5); x.fillRect(i, 0, 1, n); }
  }, 3),
  plaster: canvasTex(256, (x, n) => { // mottled lime plaster
    x.fillStyle = grey(232); x.fillRect(0, 0, n, n);
    for (let i = 0; i < 700; i++) { x.fillStyle = grey(Math.round(rand(195, 255)), rand(0.05, 0.18)); const r = rand(3, 26); x.beginPath(); x.arc(Math.random() * n, Math.random() * n, r, 0, 7); x.fill(); }
  }, 0.5),
  brick: canvasTex(256, (x, n) => { // running bond with pale mortar
    x.fillStyle = grey(250); x.fillRect(0, 0, n, n);
    const bh = 32, bw = 64;
    for (let r = 0; r < n / bh; r++) for (let c = -1; c < n / bw + 1; c++) {
      x.fillStyle = grey(Math.round(rand(170, 225))); x.fillRect(c * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }, 1.5),
  steel: canvasTex(128, (x, n) => { // brushed
    x.fillStyle = grey(225); x.fillRect(0, 0, n, n);
    for (let i = 0; i < 160; i++) { x.fillStyle = grey(Math.round(rand(200, 255)), 0.35); x.fillRect(0, Math.random() * n, n, 1); }
  }, 1)
};
function glow(color) {
  const key = "glow" + color;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshBasicMaterial({ color }));
  return matCache.get(key);
}
function herringbone() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d"), tones = ["#8a5530", "#7b4a29", "#94603a", "#6f4223", "#86522f"];
  x.fillStyle = "#5e381e"; x.fillRect(0, 0, 256, 256);
  for (let i = -8; i < 16; i++) for (let j = -8; j < 16; j++) {
    x.save(); x.translate(i * 32 + j * 16, j * 16 + i * 0); x.rotate(Math.PI / 4 * ((i + j) % 2 ? 1 : -1));
    x.fillStyle = pick(tones); x.fillRect(0, 0, 44, 14); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 5); t.anisotropy = 4;
  return t;
}
// a box's UVs are scaled by its size, so a texture keeps its scale on a long bar and on a small chair
function sizeUVs(g, sx, sy, sz) {
  const uv = g.attributes.uv, f = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = f[Math.floor(i / 4)] || [1, 1]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }
}

/* ---------- static scene: merged by material so a phone draws few batches ---------- */
const buckets = new Map();
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
function part(material, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  tmpQ.setFromEuler(tmpE.set(rx, ry, rz));
  tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz));
  const g = geo.clone(); if (geo === BOX) sizeUVs(g, sx, sy, sz); g.applyMatrix4(tmpM);
  if (!buckets.has(material)) buckets.set(material, []);
  buckets.get(material).push(g);
}
function flush(shadow = true) {
  for (const [m, list] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false), m);
    mesh.castShadow = shadow && !(m instanceof THREE.MeshBasicMaterial); mesh.receiveShadow = true;
    scene.add(mesh); list.forEach(g => g.dispose());
  }
  buckets.clear();
}
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14), SPH = new THREE.SphereGeometry(0.5, 14, 10);
const DOME = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const ROUND = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);

const C = {
  plaster: mat(0xdcb489, { map: TEX.plaster, roughness: 0.92 }), plasterDark: mat(0xb98a5e, { map: TEX.plaster, roughness: 0.9 }),
  brick: mat(0xae5234, { map: TEX.brick, bumpMap: TEX.brick, bumpScale: 1.2, roughness: 0.95 }),
  wood: mat(0x6a3d24, { map: TEX.wood, bumpMap: TEX.wood, bumpScale: 0.4, roughness: 0.6 }), woodDark: mat(0x48291a, { map: TEX.wood, roughness: 0.55 }),
  cloth: mat(0xf3eadb, { map: TEX.linen, bumpMap: TEX.linen, bumpScale: 0.3, roughness: 0.97 }), leather: mat(0x7a2a22, { roughness: 0.5 }),
  steel: mat(0xc2bdb4, { map: TEX.steel, roughness: 0.32, metalness: 0.7 }),
  marble: mat(0xe8ddcc, { map: TEX.plaster, roughness: 0.25 }), green: mat(0x4a6332, { roughness: 0.85 }), pot: mat(0xb8743f, { roughness: 0.9 }),
  brass: mat(0xc9a24f, { roughness: 0.28, metalness: 0.9 }),
  copper: mat(0xb86a3c, { roughness: 0.3, metalness: 0.85 }), tile: mat(0xcfc6b5, { map: TEX.brick }), window: mat(0x1b2a3a, { emissive: 0x0b1622, roughness: 0.15 })
};

// floor: the room on herringbone, the dark beyond it
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), (() => { const t = herringbone(); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.6, roughness: 0.55 }); })());
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const outside = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: 0x120b07 }));
outside.rotation.x = -Math.PI / 2; outside.position.y = -0.02; scene.add(outside);
part(C.tile, BOX, 2, 0.005, -6.4, 0, 11, 0.01, 1.2); // kitchen tiles behind the pass

/* ---------- photographic materials from art/3d/web (small copies of the art in art/3d/textures and art/3d/props) ----------
   Each surface starts with the drawn texture above and swaps to the photo once it loads, so a slow or missing file never leaves a hole. */
const ART = new URL("../art/3d/web/", import.meta.url).href;
const loader = new THREE.TextureLoader();
// swap a material onto a photo: rx, ry are tiles per metre on boxes (or per face on other shapes); tint multiplies the photo
function photo(m, name, rx, ry = rx, tint = 0xffffff, bump = 0) {
  loader.load(ART + name, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
    m.map = t; m.bumpMap = bump ? t : null; if (bump) m.bumpScale = bump; m.color.setHex(tint); m.needsUpdate = true;
  }, undefined, () => {});
}
photo(floor.material, "oak-floor.jpg", 9, 6.3, 0xfff2e2, 0.5);
photo(C.plaster, "cream-plaster.jpg", 0.5, 0.5, 0xf2d6b0); photo(C.plasterDark, "cream-plaster.jpg", 0.5, 0.5, 0xc89a6c);
photo(C.brick, "oven-brick-soot.jpg", 0.8, 0.8, 0xffffff, 1);
photo(C.tile, "terracotta-tile.jpg", 1);
photo(C.marble, "marble-bar.jpg", 0.6);
photo(C.wood, "walnut-tabletop.jpg", 1, 1, 0xe8d0b8); photo(C.woodDark, "walnut-tabletop.jpg", 1, 1, 0x9a7a62);
photo(C.cloth, "white-linen.jpg", 1.2, 1.2, 0xffffff, 0.3);
photo(C.leather, "burgundy-velvet.jpg", 2);
photo(C.brass, "aged-brass.jpg", 1);
// dishes seen from above, laid on the plates once loaded; the crumbs plate shows a table near the end of its meal
const DISHES = ["margherita", "diavola", "funghi", "carbonara", "prawn-linguine", "agnolotti", "garlic-bread", "fried-olives", "market-fish", "steak", "tiramisu"];
const dishMats = [], DISH_GEO = new THREE.PlaneGeometry(0.33, 0.33).rotateX(-Math.PI / 2);
let crumbsMat = null;
const dishMat = (name, done) => loader.load(ART + "plate-" + name + ".webp", t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; done(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, roughness: 0.55 })); }, undefined, () => {});
DISHES.forEach(n => dishMat(n, m => dishMats.push(m)));
dishMat("crumbs", m => { crumbsMat = m; });

// walls: back and left full height, right side is a low sill with window posts (a dolls' house, so cameras see in)
part(C.plaster, BOX, 0, 1.6, -7.1, 0, 20.4, 3.2, 0.2);
part(C.plaster, BOX, -10.1, 1.6, 0, 0, 0.2, 3.2, 14.4);
part(C.plasterDark, BOX, -10, 0.45, 0, 0, 0.1, 0.9, 14); // wainscot
part(C.plasterDark, BOX, 0, 0.45, -7, 0, 20, 0.9, 0.1);
part(C.woodDark, BOX, 10.1, 0.45, 0, 0, 0.25, 0.9, 14.4);
for (let z = -6.5; z <= 6.6; z += 2.6) {
  part(C.woodDark, BOX, 10.1, 1.9, z, 0, 0.2, 2.2, 0.2);
  if (z < 6) part(C.window, BOX, 10.15, 1.9, z + 1.3, 0, 0.06, 2.0, 2.3);
}
part(C.woodDark, BOX, 10.1, 3.05, 0, 0, 0.3, 0.12, 14.4);

// pizza oven: brick dome on a base, an arched entrance with the fire showing through its mouth, a flue
const OX = -5.2, OZ = -6.2, MOUTH_Z = OZ + 1.19;
part(C.brick, BOX, OX, 0.5, OZ + 0.2, 0, 2.6, 1.0, 2.0);
part(C.brick, DOME, OX, 1.0, OZ, 0, 1.15, 1.05, 1.05);
part(C.brick, CYL, OX, 2.6, OZ - 0.3, 0, 0.35, 1.4, 0.35);
part(C.brick, BOX, OX, 1.32, OZ + 0.98, 0, 0.95, 0.64, 0.42); // entrance block in front of the dome
part(C.marble, BOX, OX, 1.02, MOUTH_Z + 0.06, 0, 1.25, 0.05, 0.3); // stone landing for the peel
// arch shapes: straight sides, round top, standing on y = 0
function arch(w, h) {
  const r = w / 2, sh = new THREE.Shape();
  sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, h - r); sh.absarc(0, h - r, r, 0, Math.PI, false); sh.lineTo(-r, 0);
  const g = new THREE.ShapeGeometry(sh, 12), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + r) / w, pos.getY(i) / h);
  return g;
}
part(mat(0x5e2618, { roughness: 0.95 }), arch(0.74, 0.52), OX, 1.04, MOUTH_Z + 0.002); // darker brick ring round the mouth
const fireTex = canvasTex(128, (x, n) => { // dark chamber, embers along the floor, flames licking up the back
  x.fillStyle = "#150502"; x.fillRect(0, 0, n, n);
  let g = x.createRadialGradient(n * 0.5, n * 1.05, 4, n * 0.5, n * 1.05, n * 0.75);
  g.addColorStop(0, "rgba(255,200,110,1)"); g.addColorStop(0.35, "rgba(255,120,40,.85)"); g.addColorStop(1, "rgba(80,20,5,0)");
  x.fillStyle = g; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 9; i++) {
    const cx = n * (0.15 + Math.random() * 0.7), h = n * (0.25 + Math.random() * 0.35), w = n * (0.05 + Math.random() * 0.06);
    g = x.createLinearGradient(0, n, 0, n - h); g.addColorStop(0, "rgba(255,230,150,.9)"); g.addColorStop(1, "rgba(255,90,20,0)");
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - w, n); x.quadraticCurveTo(cx - w * 0.3, n - h * 0.6, cx, n - h); x.quadraticCurveTo(cx + w * 0.3, n - h * 0.6, cx + w, n); x.fill();
  }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,${150 + Math.random() * 90 | 0},60,${0.5 + Math.random() * 0.5})`; x.fillRect(Math.random() * n, n - 3 - Math.random() * 10, 3, 2); }
}, 1);
fireTex.wrapS = fireTex.wrapT = THREE.ClampToEdgeWrapping;
const fireMat = new THREE.MeshBasicMaterial({ map: fireTex });
const mouth = new THREE.Mesh(arch(0.58, 0.42), fireMat); mouth.position.set(OX, 1.05, MOUTH_Z + 0.004); scene.add(mouth);
part(C.wood, BOX, OX + 1.6, 0.55, OZ + 0.2, 0, 0.6, 1.1, 1.2); // wood store
for (let i = 0; i < 6; i++) part(C.woodDark, CYL, OX + 1.6, 0.25 + i * 0.13, OZ + 0.2, 0, 0.12, 1.0, 0.12, Math.PI / 2);

// kitchen pass: steel counter, heat lamps, shelves and copper pans behind
part(C.wood, BOX, 2, 0.5, -5.6, 0, 9, 1.0, 0.7);
part(C.steel, BOX, 2, 1.04, -5.6, 0, 9.1, 0.08, 0.8);
const HOOD = new THREE.CylinderGeometry(0.05, 0.17, 0.16, 16, 1, true), cord = mat(0x1a1410, { roughness: 0.6 });
for (let x = -2; x <= 6; x += 2) {
  part(cord, CYL, x, 2.45, -5.6, 0, 0.02, 1.3, 0.02);
  part(mat(0x9a958c, { map: TEX.steel, roughness: 0.35, metalness: 0.75, side: THREE.DoubleSide }), HOOD, x, 1.8, -5.6);
  part(glow(0xffb060), ROUND, x, 1.73, -5.6, 0, 0.26, 0.01, 0.26);
}
part(C.steel, BOX, 2, 0.45, -6.75, 0, 9, 0.9, 0.6);
part(C.woodDark, BOX, 2, 2.1, -6.95, 0, 9, 0.06, 0.4);
for (let x = -2.3; x <= 6.3; x += 0.7) part(C.copper, CYL, x, 1.85, -6.95, 0, 0.32, 0.18, 0.32);

// bar: counter along the left wall, stools, bottle shelves (one instanced mesh)
const BX = -8.4;
part(C.woodDark, BOX, BX, 0.55, -0.6, 0, 0.7, 1.1, 9);
part(C.marble, BOX, BX + 0.05, 1.13, -0.6, 0, 0.9, 0.06, 9.1);
part(C.brass, BOX, BX + 0.42, 0.15, -0.6, 0, 0.05, 0.05, 9);
part(C.wood, BOX, -9.85, 0.5, -0.6, 0, 0.5, 1.0, 9);
for (let s = 0; s < 3; s++) part(C.woodDark, BOX, -9.85, 1.5 + s * 0.55, -0.6, 0, 0.4, 0.04, 9);
for (let z = -4.6; z <= 3.4; z += 1.0) {
  part(C.brass, CYL, BX + 0.9, 0.35, z, 0, 0.06, 0.7, 0.06);
  part(C.leather, ROUND, BX + 0.9, 0.74, z, 0, 0.42, 0.1, 0.42);
}
{
  const bottleGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.3, 6);
  const glass = [0x24502f, 0x5a2e14, 0x8a5a1c, 0x2f3a22, 0x6b1c22, 0xd7c08a];
  const spots = [];
  for (let s = 0; s < 3; s++) for (let z = -4.9; z <= 3.7; z += 0.14) if (Math.random() < 0.85) spots.push([-9.85, 1.68 + s * 0.55, z]);
  const inst = new THREE.InstancedMesh(bottleGeo, new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.1 }), spots.length);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  spots.forEach((p, i) => { m.makeTranslation(p[0] + rand(-0.12, 0.12), p[1], p[2]); inst.setMatrixAt(i, m); inst.setColorAt(i, col.setHex(pick(glass))); });
  scene.add(inst);
}

// plants in pots, and a few hanging pendants
function plant(x, z, s = 1) {
  part(C.pot, CYL, x, 0.3 * s, z, 0, 0.5 * s, 0.6 * s, 0.5 * s);
  for (let i = 0; i < 4; i++) part(C.green, SPH, x + rand(-0.25, 0.25) * s, (0.9 + i * 0.3) * s, z + rand(-0.25, 0.25) * s, rand(0, 3), 0.75 * s, 0.6 * s, 0.75 * s);
}
plant(9.3, -6.3, 1.2); plant(9.3, 6.4, 1.1); plant(-9.4, 5.9, 1.0); plant(-2.9, -6.6, 0.8);

/* ---------- tables and seats ---------- */
const tables = [];
const COLS = [-5.2, -2.2, 0.8, 3.8], ROWS = [-3.4, -0.6, 2.2, 5.0];
function seatAt(x, z, faceX, faceZ) { return { x, z, ry: Math.atan2(faceX - x, faceZ - z), taken: null }; }
function chair(x, z, ry) {
  part(C.wood, BOX, x, 0.45, z, ry, 0.44, 0.06, 0.44);
  part(C.wood, BOX, x - Math.sin(ry) * 0.2, 0.75, z - Math.cos(ry) * 0.2, ry, 0.44, 0.55, 0.05);
  for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) part(C.woodDark, BOX, x + a, 0.22, z + b, 0, 0.04, 0.44, 0.04);
}
const candleSpots = [];
function candle(x, z) { part(C.brass, CYL, x, 0.8, z, 0, 0.08, 0.1, 0.08); part(C.cloth, CYL, x, 0.87, z, 0, 0.045, 0.06, 0.045); candleSpots.push([x, z]); }
ROWS.forEach((tz, ri) => COLS.forEach((tx, ci) => {
  if (ri === 0 && ci === 0) return; // in front of the oven mouth: that floor is the pizza chef's
  const round = (ri + ci) % 2 === 0;
  const t = { x: tx, z: tz, seats: [], party: [], state: "empty", timer: rand(0, 10), plates: new THREE.Group() };
  if (round) {
    part(C.cloth, ROUND, tx, 0.76, tz, 0, 1.0, 0.04, 1.0);
    part(C.cloth, CYL, tx, 0.5, tz, 0, 0.98, 0.5, 0.98);
    t.seats = [seatAt(tx, tz - 0.72, tx, tz), seatAt(tx, tz + 0.72, tx, tz)];
  } else {
    part(C.cloth, BOX, tx, 0.76, tz, 0, 1.15, 0.04, 1.15);
    part(C.cloth, BOX, tx, 0.5, tz, 0, 1.12, 0.5, 1.12);
    t.seats = [seatAt(tx - 0.8, tz, tx, tz), seatAt(tx + 0.8, tz, tx, tz), seatAt(tx, tz - 0.8, tx, tz), seatAt(tx, tz + 0.8, tx, tz)];
  }
  t.seats.forEach(s => chair(s.x, s.z, s.ry));
  candle(tx, tz);
  scene.add(t.plates); tables.push(t);
}));
// the long function table along the windows: 20 seats on a set menu
const LX = 8.1, longT = { x: LX, z: -0.6, seats: [], party: [], state: "empty", timer: 0, plates: new THREE.Group(), long: true };
part(C.cloth, BOX, LX, 0.76, -0.6, 0, 1.2, 0.04, 10.6);
part(C.cloth, BOX, LX, 0.5, -0.6, 0, 1.16, 0.5, 10.5);
for (let i = 0; i < 10; i++) {
  const z = -5.4 + i * 1.07;
  longT.seats.push(seatAt(LX - 0.85, z, LX, z), seatAt(LX + 0.85, z, LX, z));
  if (i % 2 === 0) candle(LX, z + 0.5);
}
longT.seats.forEach(s => chair(s.x, s.z, s.ry));
scene.add(longT.plates); tables.push(longT);
flush();

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight(0xffe0b0, 0x3a2412, 1.1));
const sun = new THREE.DirectionalLight(0xffd7a0, 1.6);
sun.position.set(6, 14, 8); sun.target.position.set(0, 0, 0);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 2, far: 40 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const ovenLight = new THREE.PointLight(0xff7a2a, 22, 9, 1.6); ovenLight.position.set(OX, 1.4, OZ + 1.4); scene.add(ovenLight);
for (const [x, z] of [[-3.7, -2], [2.3, -2], [-3.7, 3.6], [2.3, 3.6], [-8, -0.6]]) {
  const p = new THREE.PointLight(0xffb866, 7, 7, 1.8); p.position.set(x, 2.6, z); scene.add(p);
}
{
  const bell = new THREE.LatheGeometry([[0.2, 0], [0.185, 0.03], [0.14, 0.09], [0.09, 0.16], [0.055, 0.22], [0.03, 0.25]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
  const shadeMat = mat(0xc9a24f, { roughness: 0.3, metalness: 0.85, side: THREE.DoubleSide }); photo(shadeMat, "aged-brass.jpg", 1);
  const cordMat = mat(0x1a1410, { roughness: 0.6 });
  const hang = (x, z, y) => {
    part(cordMat, CYL, x, (y + 0.25 + 3.4) / 2, z, 0, 0.018, 3.4 - y - 0.25, 0.018);
    part(shadeMat, bell, x, y, z);
    part(glow(0xffe2a8), SPH, x, y + 0.03, z, 0, 0.11, 0.09, 0.11);
  };
  for (const t of tables) if (!t.long) hang(t.x, t.z, 2.25);
  for (let i = 0; i < 5; i++) hang(LX, -5.0 + i * 2.2, 2.35);
  for (const z of [-3.6, -0.6, 2.4]) hang(-8.3, z, 2.3);
  flush();
}

/* ---------- people ---------- */
const SKIN = [0xf1c9a5, 0xe0ac7e, 0xc68c5e, 0x9a6440, 0x6e4529, 0xf6d6bd, 0x4f3220];
const HAIR = [0x2a1a10, 0x2a1a10, 0x4a2c16, 0x4a2c16, 0x8a5a2b, 0xc9a35a, 0xe6d3a0, 0x1a1a1a, 0x1a1a1a, 0x9a9590, 0xd8d6d2, 0x9c4320];
const HAIR_DYED = [0xb04a86, 0x4a62b0, 0x7a2a5a];
const TOPS = [0x2b3a5a, 0x7a2430, 0x3c5a3a, 0xc98a2c, 0x1f1f24, 0x8a6a9a, 0xd9c7a8, 0x355f6e, 0xa84a2c, 0x5a4636, 0xf2eee6, 0xe8d8b8, 0x9bb8d4, 0xd88a8a, 0x6a8a5a, 0x2a2a30];
const JACKETS = [0x1f2638, 0x3a3a40, 0xa8865a, 0x4a4a2e, 0x5a1e26, 0x18181c, 0x7a5236, 0x3f5470];
const DRESSES = [0x9e1e2a, 0x18181c, 0x1e5a44, 0x2a48a0, 0xc99a2a, 0xe2b0a8, 0x1f2840, 0xefe6d2, 0x6a3a7a, 0xc4552e];
const TROUSERS = [0x23232a, 0x2e3440, 0x4a3a2c, 0x3a3a3a, 0x3b4f6e, 0x2c3a52, 0xb8a07a, 0x5a5a3a, 0xd9cfbf, 0x5a2a2a];
const SHOES = [0x1a120c, 0x1a120c, 0x3a2416, 0x6a3a1e, 0x8a1e22, 0xe8e2d8, 0x1d1d22];
const HATS = [0x1f1f24, 0x6a4a2e, 0x8a2a2a, 0x2e3a52, 0xc9b48a, 0x3c5a3a];
const SCARVES = [0xb23a2a, 0xd9a03a, 0x2e4a7a, 0xe8e0d0, 0x5a6a3a, 0x8a5a9a];

// clothing patterns live in one small atlas, drawn light on white so each wearer's colour tints them
// cells: 0 plain, 1 breton stripes, 2 pinstripe, 3 gingham, 4 polka dot, 5 floral, 6 knit rib, 7 tweed
const ATLAS = (() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const x = c.getContext("2d"), N = 128, cell = (i, draw) => { x.save(); x.translate((i % 4) * N, Math.floor(i / 4) * N); x.beginPath(); x.rect(0, 0, N, N); x.clip(); x.fillStyle = "#fff"; x.fillRect(0, 0, N, N); draw(); x.restore(); };
  cell(0, () => {});
  cell(1, () => { x.fillStyle = "#3a3a46"; for (let i = 0; i < 8; i++) x.fillRect(0, i * 16 + 4, N, 8); });
  cell(2, () => { x.fillStyle = "#b8b8c0"; for (let i = 0; i < 16; i++) x.fillRect(i * 8 + 3, 0, 2, N); });
  cell(3, () => { x.fillStyle = "rgba(60,60,70,.45)"; for (let i = 0; i < 8; i++) { x.fillRect(i * 16, 0, 8, N); x.fillRect(0, i * 16, N, 8); } });
  cell(4, () => { x.fillStyle = "#8e8e96"; x.fillRect(0, 0, N, N); x.fillStyle = "#ffffff"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 16 + (j % 2) * 8 + 4, j * 16 + 8, 3.4, 0, 7); x.fill(); } });
  cell(5, () => { for (let i = 0; i < 90; i++) { x.fillStyle = pick(["#ffffff", "#d8d0c8", "#8a8a96", "#f2e6c8"]); x.beginPath(); x.arc(Math.random() * N, Math.random() * N, rand(2, 5), 0, 7); x.fill(); } });
  cell(6, () => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? "#e4e4e4" : "#ffffff"; x.fillRect(i * 8, 0, 8, N); } for (let i = 0; i < 300; i++) { x.fillStyle = "rgba(0,0,0,.06)"; x.fillRect(Math.random() * N, Math.random() * N, 2, 3); } });
  cell(7, () => { for (let i = 0; i < 900; i++) { x.fillStyle = pick(["rgba(0,0,0,.14)", "rgba(255,255,255,.5)", "rgba(120,80,40,.15)"]); x.fillRect(Math.random() * N, Math.random() * N, 2, 2); } x.fillStyle = "rgba(0,0,0,.12)"; for (let i = 0; i < 4; i++) { x.fillRect(i * 32 + 14, 0, 2, N); x.fillRect(0, i * 32 + 14, N, 2); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
})();
function cellUV(g, i) { // squeeze a geometry's 0..1 UVs into one atlas cell, with a margin so cells don't bleed
  const uv = g.attributes.uv; if (!uv) return;
  const u0 = (i % 4) * 0.25 + 0.012, v0 = 1 - (Math.floor(i / 4) + 1) * 0.5 + 0.024, du = 0.25 - 0.024, dv = 0.5 - 0.048;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + (uv.getX(k) % 1.0001) * du, v0 + uv.getY(k) * dv);
}

// a person about 1.75 m tall, roughly seven and a half heads
const torsoShape = [[0, 0], [0.15, 0], [0.165, 0.12], [0.155, 0.3], [0.185, 0.5], [0.2, 0.56], [0.16, 0.62], [0.06, 0.66], [0, 0.66]].map(([r, y]) => new THREE.Vector2(r, y));
const G = {
  leg: new THREE.CylinderGeometry(0.068, 0.048, 0.76, 10).translate(0, -0.38, 0),
  shoe: new THREE.BoxGeometry(0.1, 0.07, 0.22).translate(0, -0.79, 0.04),
  torso: new THREE.LatheGeometry(torsoShape, 12).translate(0, -0.33, 0),
  neck: new THREE.CylinderGeometry(0.045, 0.05, 0.08, 8),
  head: new THREE.SphereGeometry(0.105, 14, 10).scale(0.92, 1.12, 1),
  hair: new THREE.SphereGeometry(0.112, 14, 8, 0, Math.PI * 2, 0, Math.PI / 1.85).scale(0.94, 1.1, 1.04),
  hairLong: new THREE.SphereGeometry(0.11, 12, 8).scale(1.0, 1.55, 0.55),
  hairBig: new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI / 1.7).scale(1.05, 1.05, 1.05),
  bun: new THREE.SphereGeometry(0.052, 10, 6),
  ponytail: new THREE.CylinderGeometry(0.035, 0.015, 0.2, 8).rotateX(0.35),
  arm: new THREE.CylinderGeometry(0.048, 0.036, 0.6, 8).translate(0, -0.3, 0),
  sleeve: new THREE.CylinderGeometry(0.054, 0.05, 0.2, 8).translate(0, -0.1, 0),
  hand: new THREE.SphereGeometry(0.042, 8, 6).scale(0.8, 1.2, 0.6).translate(0, -0.63, 0),
  apron: new THREE.BoxGeometry(0.33, 0.58, 0.02),
  lapel: new THREE.BoxGeometry(0.11, 0.24, 0.03),
  tie: new THREE.BoxGeometry(0.035, 0.2, 0.02),
  scarf: new THREE.TorusGeometry(0.07, 0.03, 6, 14).rotateX(Math.PI / 2),
  scarfEnd: new THREE.BoxGeometry(0.07, 0.24, 0.025),
  beanie: new THREE.SphereGeometry(0.118, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.1).scale(0.95, 1.05, 1.0),
  capTop: new THREE.CylinderGeometry(0.105, 0.112, 0.05, 14),
  capBrim: new THREE.BoxGeometry(0.17, 0.012, 0.09),
  hatCrown: new THREE.CylinderGeometry(0.085, 0.1, 0.11, 14),
  hatBrim: new THREE.CylinderGeometry(0.17, 0.17, 0.012, 18),
  glasses: new THREE.BoxGeometry(0.15, 0.03, 0.012),
  skirt: new THREE.LatheGeometry([[0.165, 0.06], [0.19, -0.08], [0.25, -0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 14),
  plate: new THREE.CylinderGeometry(0.15, 0.11, 0.03, 12),
  food: new THREE.SphereGeometry(0.08, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2),
  glass: new THREE.CylinderGeometry(0.035, 0.025, 0.14, 6)
};
const FOOD = [0xd8532a, 0xe8c26a, 0x7a9a3a, 0xc23a2a, 0xe0d2b0];
const plateMat = mat(0xfaf6ee, { roughness: 0.3 }), wineMat = mat(0x6a0f1e, { roughness: 0.2 });

const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, map: ATLAS });
const skirtMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, map: ATLAS, side: THREE.DoubleSide });
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _sv = new THREE.Vector3();
// a copy of a shape, coloured, patterned from the atlas cell, and placed
function tinted(geo, hex, x, y, z, sy = 1, cell = 0, rx = 0, sxz = 1) {
  const g = geo.clone(); cellUV(g, cell);
  g.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, 0, 0)), _sv.set(sxz, sy, sxz)));
  _c.setHex(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
}
const chance = p => Math.random() < p;
// what a diner wears tonight: a top (shirt, knit, jacket over a shirt, or a dress), trousers or bare legs, hair, and now and then a scarf, hat or glasses
function outfit() {
  const r = Math.random(), o = { style: r < 0.26 ? "dress" : r < 0.5 ? "jacket" : r < 0.7 ? "knit" : "shirt" };
  o.top = o.style === "dress" ? pick(DRESSES) : o.style === "jacket" ? pick(JACKETS) : pick(TOPS);
  o.cell = o.style === "dress" ? (chance(0.4) ? pick([4, 5, 5, 1]) : 0)
    : o.style === "knit" ? (chance(0.3) ? 1 : 6)
    : o.style === "jacket" ? (chance(0.35) ? pick([7, 7, 3]) : 0)
    : (chance(0.45) ? pick([1, 2, 3, 3, 4, 5]) : 0);
  o.under = pick([0xf2eee6, 0xf2eee6, 0x9bb8d4, 0x1f1f24, 0xe8d8b8]);
  o.tie = o.style === "jacket" && chance(0.3) ? pick([0x7a2430, 0x1f2638, 0x3c5a3a, 0x8a6a2a]) : 0;
  o.shortSleeves = (o.style === "dress" && chance(0.55)) || (o.style === "shirt" && chance(0.35));
  o.legs = o.style === "dress" ? (chance(0.35) ? 0x1d1d22 : null) : pick(TROUSERS);
  o.shoes = pick(SHOES);
  const grey = chance(0.18);
  o.hairC = grey ? pick([0x9a9590, 0xd8d6d2]) : chance(0.05) ? pick(HAIR_DYED) : pick(HAIR);
  o.hair = grey && chance(0.35) ? "bald" : pick(o.style === "dress" ? ["long", "long", "bun", "pony", "short", "big"] : ["short", "short", "short", "long", "bun", "big", "pony"]);
  o.scarf = chance(o.style === "jacket" ? 0.3 : 0.12) ? pick(SCARVES) : 0;
  o.hat = chance(0.14) ? pick(["beanie", "cap", "fedora"]) : null; o.hatC = pick(HATS);
  o.glasses = chance(0.22);
  o.scale = rand(0.94, 1.05);
  return o;
}
// one person is five draws: a merged body (torso, head, hair, clothes), two arms, two legs; a dress adds a skirt
function person(kind = "guest") {
  const g = new THREE.Group(), skin = pick(SKIN);
  const o = kind === "guest" ? outfit() : { style: "uniform", top: kind === "waiter" ? 0xf4efe6 : 0xf6f3ee, cell: 0, legs: 0x1d1d22, shoes: 0x1a120c, hair: kind === "chef" ? "chef" : "short", hairC: pick(HAIR), scale: 1 };
  const parts = [tinted(G.torso, o.top, 0, 1.15, 0, 1, o.cell), tinted(G.neck, skin, 0, 1.5, 0), tinted(G.head, skin, 0, 1.635, 0)];
  if (o.hair === "chef") parts.push(tinted(G.hair, 0xffffff, 0, 1.655, -0.006, 1.5));
  else if (o.hair !== "bald") {
    parts.push(tinted(o.hair === "big" ? G.hairBig : G.hair, o.hairC, 0, 1.655, -0.006));
    if (o.hair === "long") parts.push(tinted(G.hairLong, o.hairC, 0, 1.56, -0.055));
    if (o.hair === "bun") parts.push(tinted(G.bun, o.hairC, 0, 1.75, -0.07));
    if (o.hair === "pony") parts.push(tinted(G.ponytail, o.hairC, 0, 1.6, -0.12));
  } else parts.push(tinted(G.hair, o.hairC, 0, 1.61, -0.01, 0.45));
  if (kind !== "guest") parts.push(tinted(G.apron, kind === "waiter" ? 0x1d1d22 : 0xf6f3ee, 0, 0.88, 0.165));
  if (o.style === "jacket") { // open jacket: the shirt shows down the front, sometimes a tie
    parts.push(tinted(G.lapel, o.under, 0, 1.3, 0.182, 1, 0, 0.12));
    if (o.tie) parts.push(tinted(G.tie, o.tie, 0, 1.28, 0.2, 1, 0, 0.12));
  }
  if (o.scarf) parts.push(tinted(G.scarf, o.scarf, 0, 1.47, 0.005), tinted(G.scarfEnd, o.scarf, 0.04, 1.33, 0.2, 1, 0, 0.12));
  if (o.glasses) parts.push(tinted(G.glasses, 0x1a1410, 0, 1.655, 0.106));
  if (o.hat === "beanie") parts.push(tinted(G.beanie, o.hatC, 0, 1.672, -0.006, 1, 6));
  if (o.hat === "cap") parts.push(tinted(G.capTop, o.hatC, 0, 1.745, -0.005, 1, 7), tinted(G.capBrim, o.hatC, 0, 1.73, 0.1, 1, 7, -0.15));
  if (o.hat === "fedora") parts.push(tinted(G.hatCrown, o.hatC, 0, 1.79, -0.005), tinted(G.hatBrim, o.hatC, 0, 1.735, -0.005), tinted(G.hatCrown, 0x1a1410, 0, 1.75, -0.005, 0.2, 0, 0, 1.02));
  const body = new THREE.Mesh(mergeGeometries(parts, false), bodyMat); parts.forEach(x => x.dispose());
  body.castShadow = true; g.add(body);
  const hip = new THREE.Group(); hip.position.y = 0.82; g.add(hip);
  const limb = list => { const m = mergeGeometries(list, false); list.forEach(x => x.dispose()); return m; };
  const legGeo = limb([tinted(G.leg, o.legs ?? skin, 0, 0, 0), tinted(G.shoe, o.shoes, 0, 0, 0)]);
  const sleeveC = o.top;
  const armGeo = o.shortSleeves
    ? limb([tinted(G.arm, skin, 0, 0, 0), tinted(G.sleeve, sleeveC, 0, 0, 0, 1, o.cell), tinted(G.hand, skin, 0, 0, 0)])
    : limb([tinted(G.arm, sleeveC, 0, 0, 0, 1, o.cell), tinted(G.hand, skin, 0, 0, 0)]);
  const legL = new THREE.Mesh(legGeo, bodyMat), legR = new THREE.Mesh(legGeo, bodyMat);
  legL.position.x = -0.085; legR.position.x = 0.085; hip.add(legL, legR);
  let skirt = null;
  if (o.style === "dress") { skirt = new THREE.Mesh(tinted(G.skirt, o.top, 0, 0, 0, 1, o.cell), skirtMat); skirt.castShadow = true; hip.add(skirt); }
  const armL = new THREE.Mesh(armGeo, bodyMat), armR = new THREE.Mesh(armGeo, bodyMat);
  armL.position.set(-0.215, 1.43, 0); armR.position.set(0.215, 1.43, 0); armL.rotation.z = -0.06; armR.rotation.z = 0.06; g.add(armL, armR);
  [legL, legR, armL, armR].forEach(m => m.castShadow = true);
  g.scale.setScalar(o.scale);
  let tray = null;
  if (kind === "waiter") {
    tray = new THREE.Group();
    for (const dx of [-0.12, 0.16]) { const p = new THREE.Mesh(G.plate, plateMat); p.position.x = dx; const f = new THREE.Mesh(G.food, mat(pick(FOOD))); f.position.set(dx, 0.02, 0); tray.add(p, f); }
    tray.position.set(0.1, 1.2, 0.36); tray.visible = false; g.add(tray);
  }
  const p = { g, body, hip, legL, legR, armL, armR, skirt, tray, kind, scale: o.scale, path: [], speed: kind === "guest" ? rand(1.0, 1.3) : rand(1.5, 1.8), phase: rand(0, 6), seated: false, seatY: -0.36, wait: 0 };
  scene.add(g);
  return p;
}
function removePerson(p) { scene.remove(p.g); p.body.geometry.dispose(); p.legL.geometry.dispose(); p.armL.geometry.dispose(); if (p.skirt) p.skirt.geometry.dispose(); }
function sit(p, s) {
  p.seated = true; p.path = []; p.seatY = (s.y ?? -0.36) + 0.82 * (1 - p.scale); // a taller person sits a touch lower so the hips meet the chair
  p.g.position.set(s.x - Math.sin(s.ry) * 0.05, p.seatY, s.z - Math.cos(s.ry) * 0.05); p.g.rotation.y = s.ry;
  p.legL.rotation.x = p.legR.rotation.x = -Math.PI / 2;
  if (p.skirt) p.skirt.rotation.x = -Math.PI / 2 + 0.25; // the skirt lies over the lap
  p.armL.rotation.x = p.armR.rotation.x = -1.05;
}
function stand(p) { p.seated = false; p.g.position.y = 0; p.legL.rotation.x = p.legR.rotation.x = 0; if (p.skirt) p.skirt.rotation.x = 0; p.armL.rotation.x = p.armR.rotation.x = 0; }

// walking stays on the aisles: across to the nearest aisle, along it, then in
const AX = [-6.8, -3.7, -0.7, 2.3, 5.5], AZ = [-4.8, -2.0, 0.8, 3.6, 6.4];
const near = (list, v) => list.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
function route(from, to) {
  const ax = near(AX, from.x), az = near(AZ, to.z);
  return [{ x: ax, z: from.z }, { x: ax, z: az }, { x: to.x, z: az }, { x: to.x, z: to.z }];
}
const DOOR = { x: 5.5, z: 7.8 }, PASS = { x: 1.2, z: -4.9 };

function step(p, dt) {
  if (!p.path.length) return true;
  const tgt = p.path[0], dx = tgt.x - p.g.position.x, dz = tgt.z - p.g.position.z, d = Math.hypot(dx, dz);
  const mv = p.speed * dt;
  if (d <= mv) { p.g.position.x = tgt.x; p.g.position.z = tgt.z; p.path.shift(); }
  else { p.g.position.x += dx / d * mv; p.g.position.z += dz / d * mv; }
  if (d > 0.01) { const want = Math.atan2(dx, dz); let diff = want - p.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); p.g.rotation.y += diff * Math.min(1, dt * 10); }
  p.phase += dt * p.speed * 6.5;
  const s = Math.sin(p.phase);
  p.legL.rotation.x = s * 0.5; p.legR.rotation.x = -s * 0.5;
  if (!(p.tray && p.tray.visible)) { p.armL.rotation.x = -s * 0.4; p.armR.rotation.x = s * 0.4; } else { p.armR.rotation.x = -1.2; p.armL.rotation.x = -s * 0.3; }
  p.g.position.y = Math.abs(s) * 0.035;
  return !p.path.length;
}
function idle(p, t) {
  p.legL.rotation.x = p.legR.rotation.x = p.seated ? -Math.PI / 2 : 0;
  p.g.position.y = p.seated ? p.seatY : 0;
  if (p.seated) {
    const eat = p.eating ? Math.max(0, Math.sin(t * 2.2 + p.phase)) : 0;
    p.armR.rotation.x = -1.05 - eat * 0.6; p.armL.rotation.x = -1.05;
    p.body.rotation.x = eat * 0.05; p.body.rotation.y = Math.sin(t * 0.5 + p.phase) * 0.12;
  } else { p.armL.rotation.x = p.armR.rotation.x = 0; }
}

/* ---------- the service: parties arrive, sit, order, eat, leave ---------- */
const guests = [], waiters = [], orders = [];
function setPlates(t, on) {
  t.plates.clear(); t.servedAt = on ? performance.now() / 1000 : 0; t.crumbed = false;
  if (!on) return;
  for (const p of t.party) {
    const s = p.seat, k = 0.42;
    const px = s.x + (t.x - s.x) * k + (t.long ? 0 : 0), pz = s.z + (t.z - s.z) * k;
    const pl = new THREE.Mesh(G.plate, plateMat); pl.position.set(t.long ? (s.x + LX) / 2 : px, 0.8, t.long ? s.z : pz);
    const f = dishMats.length ? new THREE.Mesh(DISH_GEO, pick(dishMats)) : new THREE.Mesh(G.food, mat(pick(FOOD)));
    f.userData.food = true; f.position.copy(pl.position); f.position.y += dishMats.length ? 0.017 : 0.02; if (dishMats.length) f.rotation.y = rand(0, 6.3);
    const gl = new THREE.Mesh(G.glass, wineMat); gl.position.set(pl.position.x + 0.18, 0.88, pl.position.z + 0.12);
    [pl, f, gl].forEach(m => { m.castShadow = true; t.plates.add(m); });
  }
}
function seatParty(t, n, instant) {
  const free = t.seats.slice(0, n);
  t.party = free.map(s => { const p = person("guest"); p.seat = s; s.taken = p; return p; });
  t.party.forEach((p, i) => {
    if (instant) sit(p, p.seat);
    else { p.g.position.set(DOOR.x + rand(-0.3, 0.3), 0, DOOR.z + i * 0.6); p.wait = i * 0.7; p.path = route(DOOR, p.seat); }
    guests.push(p);
  });
}
function clearParty(t) {
  t.party.forEach(p => { stand(p); p.eating = false; p.path = route(p.g.position, DOOR); p.leaving = true; p.seat.taken = null; });
  t.party = []; setPlates(t, false);
}
// the game sets the service: open or closed, and how full the room should be (0 to 1)
let svcOpen = false, svcLevel = 0;
function dropParty(t) {
  t.party.forEach(p => { p.seat.taken = null; const k = guests.indexOf(p); if (k >= 0) guests.splice(k, 1); removePerson(p); });
  t.party = []; setPlates(t, false); const o = orders.indexOf(t); if (o >= 0) orders.splice(o, 1); t.state = "empty"; t.timer = rand(2, 12);
}
const busyFrac = () => { const ts = tables.filter(t => !t.long); return ts.filter(t => t.state !== "empty").length / Math.max(1, ts.length); };
function fillNow() {
  for (const t of tables) {
    if (t.long) { if (svcLevel >= 0.55 && !t.party.length) { seatParty(t, 20, true); t.state = "eating"; t.timer = 9999; setPlates(t, true); t.party.forEach(p => p.eating = true); } continue; }
    if (t.state !== "empty" || Math.random() > svcLevel) continue;
    const r = Math.random(), n = t.seats.length === 2 ? 2 : pick([2, 3, 4]);
    if (r < 0.7) { seatParty(t, n, true); t.state = "eating"; t.timer = rand(10, 45); setPlates(t, true); t.party.forEach(p => p.eating = true); }
    else { seatParty(t, n, true); t.state = "ordered"; t.timer = rand(2, 12); orders.push(t); }
  }
}
function setService(o) {
  const open = !!o.open, level = Math.max(0, Math.min(1, +o.level || 0));
  const was = svcOpen; svcOpen = open; svcLevel = open ? level : 0;
  if (!open) { tables.forEach(dropParty); for (let k = guests.length - 1; k >= 0; k--) if (!guests[k].bar) { removePerson(guests[k]); guests.splice(k, 1); } }
  else if (!was) fillNow();
  bar.forEach(b => b.g.visible = open && level > 0.2);
  if (open && level < 0.55) { const lt = tables.find(t => t.long); if (lt && lt.party.length) dropParty(lt); }
}

for (let i = 0; i < 3; i++) { const w = person("waiter"); w.g.position.set(PASS.x + i * 1.2, 0, PASS.z); w.home = { x: PASS.x + i * 1.2, z: PASS.z }; w.job = null; waiters.push(w); }
const chefs = [];
// the pizza chef works in front of the oven mouth, facing it; the other two behind the pass, facing the room
for (const [x, z, ry, sway] of [[OX, MOUTH_Z + 0.7, Math.PI, 0.3], [0.2, -6.15, 0, 0.9], [3.4, -6.15, 0, 0.9]]) {
  const c = person("chef"); c.g.position.set(x, 0, z); c.g.rotation.y = ry; c.base = x; c.sway = sway; chefs.push(c);
}
const bartender = person("waiter"); bartender.g.position.set(-9.3, 0, -1); bartender.g.rotation.y = Math.PI / 2;
const bar = [];
for (const z of [-3.6, -1.6, 1.4]) { const b = person("guest"); b.seat = { x: BX + 0.9, z, ry: -Math.PI / 2, y: -0.05 }; sit(b, b.seat); b.eating = false; b.bar = true; guests.push(b); bar.push(b); b.g.visible = false; }

function serviceTick(dt) {
  for (const t of tables) {
    if (t.long) continue;
    t.timer -= dt;
    if (t.state === "empty" && t.timer <= 0 && svcOpen && busyFrac() < svcLevel) { seatParty(t, t.seats.length === 2 ? 2 : pick([2, 2, 3, 4]), false); t.state = "arriving"; }
    else if (t.state === "arriving" && t.party.every(p => p.seated)) { t.state = "ordered"; t.timer = rand(4, 10); orders.push(t); }
    else if (t.state === "eating" && t.timer < 7 && !t.crumbed && crumbsMat) { t.crumbed = true; t.plates.children.forEach(m => { if (m.userData.food && m.geometry === DISH_GEO) m.material = crumbsMat; }); }
    if (t.state === "eating" && t.timer <= 0) { clearParty(t); t.state = "empty"; t.timer = rand(6, 20); }
  }
  for (const w of waiters) {
    if (!w.job) {
      const i = orders.findIndex(t => t.timer <= 0);
      if (i >= 0) { const t = orders.splice(i, 1)[0]; w.job = t; w.tray.visible = true; const stop = { x: t.x + (t.seats.length === 2 ? 0.55 : 0.55), z: t.z + 1.25 }; w.path = route(w.g.position, PASS).concat(route(PASS, stop)); w.stage = "out"; }
    }
  }
}

/* ---------- cameras: the game's camera ids. A zoomed view keeps the direction of a tested wide view and moves closer ---------- */
const WIDE = { dining: { pos: [15, 18, 21], look: [0.5, 0, 0.2], width: 22 }, bar: { pos: [4, 11, 9], look: [-7.2, 0.6, -0.8], width: 13 }, pass: { pos: [5, 10.5, 8.5], look: [-0.6, 0.8, -5.4], width: 14 } };
const closer = (from, look, k, width) => { const w = WIDE[from], d = w.pos.map((v, i) => v - w.look[i]); return { pos: look.map((v, i) => v + d[i] * k), look, width }; };
const CAMS = {
  dining: WIDE.dining, bar: WIDE.bar, kitchen: WIDE.pass,
  long: closer("dining", [LX, 0.6, -0.6], 0.55, 10),
  private: closer("dining", [LX, 0.6, -0.6], 0.55, 10),
  oven: closer("pass", [OX, 0.9, OZ + 0.6], 0.62, 8),
  cellar: closer("bar", [-8.6, 1.2, -1], 0.7, 8)
};
let camKey = "dining";
function frame() {
  const c = CAMS[camKey] || CAMS.dining, w = stage.clientWidth || 360, h = stage.clientHeight || 240, aspect = w / h;
  camera.aspect = aspect;
  const look = new THREE.Vector3(...c.look), dir = new THREE.Vector3(...c.pos).sub(look), base = dir.length();
  const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * aspect);
  const need = (c.width * (aspect < 1 ? 0.6 : 1)) / (2 * Math.tan(hfov / 2));
  camera.position.copy(look).add(dir.normalize().multiplyScalar(Math.max(base, need)));
  camera.lookAt(look); camera.far = Math.max(base, need) + 60; camera.updateProjectionMatrix();
}
function setCam(id) { camKey = CAMS[id] ? id : "dining"; frame(); }
let lastW = 0, lastH = 0;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (w === lastW && h === lastH)) return; lastW = w; lastH = h;
  renderer.setSize(w, h, false); composer.setPixelRatio(PR); composer.setSize(w, h);
  const blurPx = Math.max(1.2, h * 0.0016);
  tiltH.uniforms.dir.value.set(blurPx / w, 0);
  tiltV.uniforms.dir.value.set(0, blurPx / h);
  frame();
}
new ResizeObserver(resize).observe(stage);

/* ---------- small life: candle flames and steam off fresh plates ---------- */
const flameGeo = new THREE.ConeGeometry(0.022, 0.07, 6).translate(0, 0.035, 0);
const flames = new THREE.InstancedMesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a }), candleSpots.length);
flames.frustumCulled = false; scene.add(flames);
const softDot = canvasTex(64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, n, n); });
softDot.wrapS = softDot.wrapT = THREE.ClampToEdgeWrapping;
// halos round each flame: one draw, additive
const haloGeo = new THREE.BufferGeometry();
haloGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(candleSpots.flatMap(([x, z]) => [x, 0.95, z])), 3));
haloGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(candleSpots.length * 3), 3));
const halos = new THREE.Points(haloGeo, new THREE.PointsMaterial({ size: 0.55, map: softDot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
halos.frustumCulled = false; scene.add(halos);
const flick = candleSpots.map(() => rand(0, 100)), _fm = new THREE.Matrix4();
function tickCandles(t) {
  const col = haloGeo.attributes.color;
  candleSpots.forEach(([x, z], i) => {
    const f = 0.82 + Math.sin(t * 13 + flick[i]) * 0.08 + Math.sin(t * 31.7 + flick[i] * 2) * 0.06 + (Math.random() - 0.5) * 0.06;
    _fm.makeScale(1, f, 1).setPosition(x + Math.sin(t * 7 + flick[i]) * 0.004, 0.9, z); flames.setMatrixAt(i, _fm);
    col.setXYZ(i, 0.5 * f, 0.3 * f, 0.1 * f);
  });
  flames.instanceMatrix.needsUpdate = true; col.needsUpdate = true;
}
// steam: a pool of wisps, one draw, rising from plates served in the last 14 seconds
const STEAM = 48;
const steamGeo = new THREE.BufferGeometry();
steamGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STEAM * 3), 3));
steamGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(STEAM * 3), 3));
const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ size: 0.32, map: softDot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
steam.frustumCulled = false; scene.add(steam);
const wisps = Array.from({ length: STEAM }, () => ({ life: 0, x: 0, y: 0, z: 0, dx: 0 }));
function tickSteam(dt, now) {
  const fresh = [];
  for (const t of tables) if (t.servedAt && now - t.servedAt < 14) t.plates.children.forEach(m => { if (m.userData.food) fresh.push(m.position); });
  const pos = steamGeo.attributes.position, col = steamGeo.attributes.color;
  wisps.forEach((w, i) => {
    if (w.life <= 0 && fresh.length && Math.random() < dt * 3) { const p = pick(fresh); Object.assign(w, { life: rand(1.6, 2.6), max: 0, x: p.x + rand(-0.04, 0.04), y: p.y + 0.05, z: p.z + rand(-0.04, 0.04), dx: rand(-0.05, 0.05) }); w.max = w.life; }
    if (w.life > 0) {
      w.life -= dt; w.y += dt * 0.28; w.x += w.dx * dt + Math.sin(now * 2 + i) * dt * 0.03;
      const a = Math.sin(Math.PI * Math.max(0, w.life) / w.max) * 0.16;
      pos.setXYZ(i, w.x, w.y, w.z); col.setXYZ(i, a, a * 0.97, a * 0.92);
    } else col.setXYZ(i, 0, 0, 0);
  });
  pos.needsUpdate = true; col.needsUpdate = true;
}

/* ---------- loop ---------- */
const clock = new THREE.Clock();
let running = false;
function start() { if (running || document.hidden || !stage.isConnected) return; running = true; clock.getDelta(); loop(); }
document.addEventListener("visibilitychange", () => { if (document.hidden) running = false; else start(); });
function loop() {
  if (!running) return;
  if (!stage.isConnected) { running = false; return; }
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  serviceTick(dt);
  for (let i = guests.length - 1; i >= 0; i--) {
    const p = guests[i];
    if (p.wait > 0) { p.wait -= dt; continue; }
    if (p.seated) { idle(p, t); continue; }
    if (step(p, dt)) {
      if (p.leaving) { removePerson(p); guests.splice(i, 1); continue; }
      if (p.seat) sit(p, p.seat);
    }
  }
  for (const w of waiters) {
    if (!w.path.length) {
      if (w.stage === "out" && w.job) {
        const tb = w.job; w.tray.visible = false; setPlates(tb, true); tb.party.forEach(p => p.eating = true);
        tb.state = "eating"; tb.timer = rand(25, 50); w.job = null; w.stage = "back"; w.path = route(w.g.position, w.home);
      } else { idle(w, t); w.g.rotation.y += (Math.PI - w.g.rotation.y) * Math.min(1, dt * 4); }
    } else step(w, dt);
  }
  chefs.forEach((c, i) => { c.g.position.x = c.base + Math.sin(t * 0.7 + i * 2) * c.sway; c.armR.rotation.x = -0.9 + Math.sin(t * 4 + i) * 0.4; c.armL.rotation.x = -0.6; });
  bartender.g.position.z = -1 + Math.sin(t * 0.35) * 2.5; bartender.armR.rotation.x = -0.8 + Math.sin(t * 5) * 0.5;
  ovenLight.intensity = 20 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23.3) * 1.5;
  fireMat.color.setScalar(0.85 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23.3) * 0.05);
  tickCandles(t); tickSteam(dt, performance.now() / 1000);
  grade.uniforms.t.value = t % 100;
  composer.render();
}
/* ---------- the game's handle: mount the one canvas into a camera box, pick a camera, set the service ---------- */
window.ROOM3D = {
  mount(el) { if (stage.parentNode !== el) el.appendChild(stage); lastW = lastH = 0; resize(); start(); },
  setCam, setService
};
dispatchEvent(new Event("room3d-ready"));
