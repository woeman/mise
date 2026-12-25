/* Mise: the 3D camera room for the Cameras tab, made from the lab test room (lab/3d-room.html, which stays as it was).
   A tilt-shift 3D trattoria with ChatGPT's photographic materials (art/3d/web) and a brick pizza oven, seen through fixed cameras.
   js/game.js loads this file the first time a camera is opened, mounts its canvas into the camera box (ROOM3D.mount), picks the camera by the game's camera id (ROOM3D.setCam)
   and says whether the venue is serving and how full it is (ROOM3D.setService). The game draws its own CCTV overlay on top.
   If WebGL is off it sets window.ROOM3D_FAILED and the game shows a photo instead. */
/* Mise lab: a tilt-shift 3D dining room seen through fixed security cameras.
   A test of the look only. Version 2: blur kept to thin bands at the edges, textured surfaces, softer shadows, muted colour with grain, candles and steam, people in natural proportions. Version 4 adds ChatGPT's photographic materials (oak floor, plaster, sooty oven brick, terracotta, marble, walnut, linen, velvet, brass) and real dishes on the plates, from art/3d/web. Version 3: the oven has an open mouth with fire inside, the pizza chef works in front of it and no table sits against it, pendant lamps hang on cords over the tables, and diners wear varied outfits (dresses, jackets, knits, patterns, scarves, hats, glasses, hair styles). Nothing here touches the game or its save.
   Units are metres. x runs left (bar) to right (windows), z runs back (kitchen) to front (door). */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as PROPS from "./props3d.js"; // the food, tableware, bottles and kitchen props
import * as LIFE from "./people3d.js"; // the real people, what they wear and everything they do
import * as DETAIL from "./detail3d.js"; // the kit for mouldings, draped cloths, boards, rugs and the other small things, then one file an area
import { pronto } from "./detail-pronto.js";
import { margine } from "./detail-margine.js";
import { prontoKitchen, margineKitchen } from "./detail-kitchens.js";
import { street, terrace } from "./detail-outside.js";

const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- renderer, scene, post ---------- */
const stage = document.createElement("div"); stage.className = "r3d-stage";
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }); }
catch (e) { window.ROOM3D_FAILED = true; dispatchEvent(new Event("room3d-failed")); throw e; }
let PR = Math.min(window.devicePixelRatio || 1, 1.5); // the loop lowers this on a phone that can't keep up
// a pause between the big pieces of the build, so a tap or a scroll gets through while the room goes up
const breathe = () => new Promise(r => setTimeout(r));
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false; // the loop redraws shadows every third frame: they are soft, and nobody moves fast
renderer.shadowMap.type = THREE.PCFShadowMap; // PCF honours shadow.radius, which softens the edges
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x140d08);
const camera = new THREE.PerspectiveCamera(20, 1, 1, 120);
/* each venue is built into its own group, and only the one on screen is visible. Walls are groups of their own,
   so a camera outside a wall sees through it (a dolls' house cut away on the camera's side). */
const P_GROUP = new THREE.Group(); scene.add(P_GROUP);
let target = P_GROUP;
function wallGroup(walls, name, build) { flush(); const g = new THREE.Group(), keep = target; target.add(g); target = g; build(); flush(); target = keep; walls[name] = g; }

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
    target.add(mesh); list.forEach(g => g.dispose());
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

/* ---------- trees and plants: clusters of drawn leaves on crossed cards, on real trunks and branches ----------
   Each kind of leaf is one small canvas (olive: narrow and silvery; ficus: broad and glossy; lemon: mid green with fruit),
   so a tree is a few hundred triangles and the leaves cut out cleanly, shadows included. */
function leafTex(kind) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), n = 256;
  const L = { olive: { cols: ["#6f7d58", "#8a9670", "#a3ad8a", "#56623f", "#7b8662"], w: 3.2, l: 17, count: 230 },
    ficus: { cols: ["#2c4a1f", "#3a5e27", "#4f7632", "#1f3616", "#5f8a3a"], w: 7.5, l: 15, count: 150 },
    lemon: { cols: ["#3f6a2a", "#4e7e33", "#2f5421", "#638f3e", "#3a6127"], w: 6, l: 14, count: 170 } }[kind];
  for (let i = 0; i < L.count; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * n * 0.42, px = n / 2 + Math.cos(a) * r, py = n / 2 + Math.sin(a) * r * 0.9;
    const k = r / (n * 0.42); // leaves at the heart of a cluster are in shade
    x.save(); x.translate(px, py); x.rotate(a + rand(-0.9, 0.9));
    x.fillStyle = L.cols[Math.floor(Math.random() * L.cols.length)]; x.globalAlpha = 1;
    x.beginPath(); x.ellipse(0, 0, L.l * rand(0.8, 1.2), L.w * rand(0.8, 1.2), 0, 0, 7); x.fill();
    x.fillStyle = `rgba(0,0,0,${(0.45 * (1 - k)).toFixed(2)})`; x.fill(); // shade
    x.fillStyle = "rgba(255,255,240,0.18)"; x.beginPath(); x.ellipse(-L.l * 0.2, -L.w * 0.3, L.l * 0.5, L.w * 0.3, 0, 0, 7); x.fill(); // a sheen on the upper side
    x.restore();
  }
  if (kind === "lemon") for (let i = 0; i < 6; i++) { const a = Math.random() * 7, r = rand(0.1, 0.36) * n, px = n / 2 + Math.cos(a) * r, py = n / 2 + Math.sin(a) * r;
    const g = x.createRadialGradient(px - 3, py - 3, 1, px, py, 9); g.addColorStop(0, "#fff27a"); g.addColorStop(1, "#d9a812"); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, 9, 7, a, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const LEAF = {}; // materials, made when first needed
const leafMat = kind => LEAF[kind] || (LEAF[kind] = new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: 0.5, side: THREE.DoubleSide, roughness: kind === "ficus" ? 0.45 : 0.75 }));
// a cluster: three cards crossed upright and one lying flat, so it reads as a clump from any camera
const CLUMP = mergeGeometries([0, 1, 2].map(i => new THREE.PlaneGeometry(1, 1).rotateY(i * Math.PI / 3)).concat([new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)]));
const barkM = mat(0x5a4632, { map: TEX.wood, roughness: 0.95 }), oliveBarkM = mat(0x7a7062, { map: TEX.wood, roughness: 1 });
// a branch from a to b as a tapered cylinder
const BRANCH = new THREE.CylinderGeometry(0.7, 1, 1, 7);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _bq = new THREE.Quaternion(), _be = new THREE.Euler();
function branch(m, ax, ay, az, bx, by, bz, r) {
  _a.set(ax, ay, az); _b.set(bx, by, bz); const len = _a.distanceTo(_b);
  _bq.setFromUnitVectors(_up, _b.clone().sub(_a).normalize()); _be.setFromQuaternion(_bq);
  part(m, BRANCH, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, _be.y, r, len, r, _be.x, _be.z);
}
// leaf clumps scattered over an ellipsoid crown
function crown(kind, cx, cy, cz, rx, ry, n, size) {
  const m = leafMat(kind);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(rand(-0.6, 1)), k = Math.cbrt(rand(0.35, 1));
    part(m, CLUMP, cx + Math.sin(v) * Math.cos(u) * rx * k, cy + Math.cos(v) * ry * k, cz + Math.sin(v) * Math.sin(u) * rx * k, rand(0, 6.3), size * rand(0.8, 1.2), size * rand(0.8, 1.2), size * rand(0.8, 1.2), rand(-0.3, 0.3), rand(-0.3, 0.3));
  }
}
// a small tree in a pot: a few stems from the soil that fork into a leafy crown (ficus indoors, lemon at the trattoria)
function pottedTree(x, z, s = 1, kind = "ficus", potMat = C.pot) {
  part(potMat, new THREE.CylinderGeometry(0.5, 0.38, 1, 18), x, 0.3 * s, z, 0, 0.62 * s, 0.6 * s, 0.62 * s);
  part(potMat, CYL, x, 0.61 * s, z, 0, 0.66 * s, 0.05 * s, 0.66 * s);
  part(mat(0x2e2016, { roughness: 1 }), CYL, x, 0.6 * s, z, 0, 0.56 * s, 0.03 * s, 0.56 * s);
  const top = (kind === "ficus" ? 1.45 : 1.25) * s;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + rand(-0.3, 0.3), mx = x + Math.cos(a) * 0.1 * s, mz = z + Math.sin(a) * 0.1 * s;
    branch(barkM, x + Math.cos(a) * 0.04 * s, 0.6 * s, z + Math.sin(a) * 0.04 * s, mx, top * 0.85, mz, 0.035 * s);
    for (let j = 0; j < 2; j++) { const b = a + rand(-1, 1); branch(barkM, mx, top * 0.85, mz, mx + Math.cos(b) * 0.25 * s, top + rand(0, 0.25) * s, mz + Math.sin(b) * 0.25 * s, 0.018 * s); }
  }
  crown(kind, x, top + 0.12 * s, z, 0.42 * s, 0.38 * s, kind === "ficus" ? 26 : 22, 0.42 * s);
}
// an old olive: a split, leaning trunk and a wide, loose, silvery crown
function oliveTree(x, z, s = 1, y0 = 0) {
  const lean = rand(-0.25, 0.25);
  branch(oliveBarkM, x, y0, z, x + lean, y0 + 0.75 * s, z + 0.05, 0.12 * s);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + rand(-0.4, 0.4), ex = x + lean + Math.cos(a) * 0.55 * s, ez = z + Math.sin(a) * 0.45 * s, ey = y0 + rand(1.3, 1.6) * s;
    branch(oliveBarkM, x + lean, y0 + 0.7 * s, z + 0.05, ex, ey, ez, 0.06 * s);
    crown("olive", ex, ey + 0.15 * s, ez, 0.45 * s, 0.3 * s, 9, 0.5 * s);
  }
  crown("olive", x + lean, y0 + 1.75 * s, z, 0.6 * s, 0.3 * s, 10, 0.55 * s);
}
// floor: the room on herringbone, the dark beyond it
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), (() => { const t = herringbone(); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.6, roughness: 0.55 }); })());
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; target.add(floor);
const outside = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: 0x120b07 }));
outside.rotation.x = -Math.PI / 2; outside.position.y = -0.02; target.add(outside);
part(C.tile, BOX, 2, 0.005, -6.4, 0, 11, 0.01, 1.2); // kitchen tiles behind the pass

/* ---------- photographic materials from art/3d/web (small copies of the art in art/3d/textures and art/3d/props) ----------
   Each surface starts with the drawn texture above and swaps to the photo once it loads, so a slow or missing file never leaves a hole. */
const ART = new URL("../art/3d/web/", import.meta.url).href;
const loader = new THREE.TextureLoader();
// swap a material onto a photo: rx, ry are tiles per metre on boxes (or per face on other shapes); tint multiplies the photo
function photo(m, name, rx, ry = rx, tint = 0xffffff, bump = 0) {
  loader.load(/^https?:/.test(name) ? name : ART + name, t => {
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
// ChatGPT's kitchen textures (art/textures/kitchen/web)
const KART = new URL("../art/textures/kitchen/web/", import.meta.url).href;
photo(C.steel, KART + "steel-brushed.jpg", 1, 1, 0xffffff); photo(C.copper, KART + "copper-pot.jpg", 1.5, 1.5, 0xffffff);

// walls: four sides, each its own group so the cameras can see in from any side (a dolls' house)
const P_WALLS = {};
wallGroup(P_WALLS, "back", () => { part(C.plaster, BOX, 0, 1.6, -7.1, 0, 20.4, 3.2, 0.2); part(C.plasterDark, BOX, 0, 0.45, -7, 0, 20, 0.9, 0.1); });
wallGroup(P_WALLS, "left", () => { part(C.plaster, BOX, -10.1, 1.6, 0, 0, 0.2, 3.2, 14.4); part(C.plasterDark, BOX, -10, 0.45, 0, 0, 0.1, 0.9, 14); });
wallGroup(P_WALLS, "right", () => {
  part(C.woodDark, BOX, 10.1, 0.45, 0, 0, 0.25, 0.9, 14.4);
  for (let z = -6.5; z <= 6.6; z += 2.6) {
    part(C.woodDark, BOX, 10.1, 1.9, z, 0, 0.2, 2.2, 0.2);
    if (z < 6) part(C.window, BOX, 10.15, 1.9, z + 1.3, 0, 0.06, 2.0, 2.3);
  }
  part(C.woodDark, BOX, 10.1, 3.05, 0, 0, 0.3, 0.12, 14.4);
});
// the street front: two windows and the door (seen from the cameras at the back of the room)
wallGroup(P_WALLS, "front", () => {
  for (const [x0, x1] of [[-10.2, -7.2], [-4.2, -1.2], [1.8, 4.6], [6.4, 10.2]]) part(C.plaster, BOX, (x0 + x1) / 2, 1.6, 7.1, 0, x1 - x0, 3.2, 0.2);
  for (const xc of [-5.7, 0.3]) { part(C.plaster, BOX, xc, 0.45, 7.1, 0, 3, 0.9, 0.2); part(C.plaster, BOX, xc, 3.0, 7.1, 0, 3, 0.4, 0.2); part(C.window, BOX, xc, 1.85, 7.12, 0, 3, 1.9, 0.06); part(C.woodDark, BOX, xc, 1.85, 7.1, 0, 0.12, 1.9, 0.24); }
  part(C.plaster, BOX, 5.5, 2.85, 7.1, 0, 1.8, 0.7, 0.2); part(C.woodDark, BOX, 5.5, 1.25, 7.16, 0, 1.6, 2.5, 0.06);
  part(C.brass, BOX, 5.9, 1.2, 7.22, 0, 0.05, 0.4, 0.05); part(C.plasterDark, BOX, 0, 0.45, 7.0, 0, 20, 0.9, 0.1);
});

// out the front: the pavement with two café tables under a striped awning, the street, parked cars, lamps, and a painted row of
// shopfronts across the road (repainted for day, dusk and night). The far side hides when a camera sits beyond it.
const SC = { pave: mat(0xb9ad98, { roughness: 0.95 }), road: mat(0x2b2a2c, { roughness: 0.9 }), kerb: mat(0xd6ccba, { roughness: 0.9 }), line: mat(0xe8e2cf, { roughness: 0.8 }),
  awnR: mat(0xb2432b, { roughness: 0.85 }), awnC: mat(0xf1e4cc, { roughness: 0.85 }), iron: mat(0x1c1b1a, { roughness: 0.5, metalness: 0.5 }), glass: mat(0x1d2730, { roughness: 0.1 }),
  car: [mat(0x8a2a22, { roughness: 0.35, metalness: 0.4 }), mat(0x2e4a5a, { roughness: 0.35, metalness: 0.4 }), mat(0xd8cfb8, { roughness: 0.35, metalness: 0.4 })], tyre: mat(0x111111, { roughness: 0.8 }), head: glow(0xfff0cc), tail: glow(0xa81c14) };
photo(SC.pave, "terracotta-tile.jpg", 0.6, 0.6, 0xcfc4b2);
// everything outside is one group, shown only while the front wall is: a camera that looks in over a cut-away front wall never sees the street floating there
flush(); const outKeep = target; P_WALLS.out = new THREE.Group(); target.add(P_WALLS.out); target = P_WALLS.out;
part(SC.pave, BOX, 0, 0.03, 8.7, 0, 30, 0.06, 3.0); part(SC.kerb, BOX, 0, 0.07, 10.25, 0, 30, 0.14, 0.18);
part(SC.road, BOX, 0, 0.0, 13.3, 0, 60, 0.02, 6.0);
for (let x = -28; x <= 28; x += 4) part(SC.line, BOX, x, 0.012, 13.3, 0, 2, 0.01, 0.12);
part(SC.kerb, BOX, 0, 0.07, 16.35, 0, 60, 0.14, 0.18); part(SC.pave, BOX, 0, 0.03, 17.5, 0, 60, 0.06, 2.2);
// the awning over the two windows, in stripes, on iron arms
for (const xc of [-5.7, 0.3]) {
  for (let i = 0; i < 8; i++) part(i % 2 ? SC.awnC : SC.awnR, BOX, xc - 1.5 + 0.1875 + i * 0.375, 2.7, 7.75, 0, 0.375, 0.04, 1.4, 0.42);
  for (let i = 0; i < 8; i++) part(i % 2 ? SC.awnC : SC.awnR, BOX, xc - 1.5 + 0.1875 + i * 0.375, 2.32, 8.4, 0, 0.375, 0.28, 0.03);
  for (const dx of [-1.45, 1.45]) part(SC.iron, CYL, xc + dx, 2.75, 7.75, 0, 0.03, 1.4, 0.03, Math.PI / 2 - 0.42);
  for (const dx of [-0.8, 0.8]) { // a café table for two under each window
    part(SC.iron, CYL, xc + dx, 0.37, 8.6, 0, 0.05, 0.72, 0.05); part(C.marble, ROUND, xc + dx, 0.74, 8.6, 0, 0.6, 0.03, 0.6);
    for (const dz of [-0.45, 0.45]) { part(SC.iron, BOX, xc + dx, 0.45, 8.6 + dz, 0, 0.4, 0.04, 0.4); part(SC.iron, BOX, xc + dx, 0.7, 8.6 + dz * 1.45, 0, 0.4, 0.5, 0.03); }
  }
}
part(C.woodDark, BOX, 3.2, 0.55, 7.6, 0, 0.06, 1.0, 0.6); part(C.woodDark, BOX, 3.2, 0.55, 7.6, 0.3, 0.6, 1.0, 0.04); // the menu board by the door
plant(-9.2, 7.7, 0.7); plant(7.2, 7.7, 0.7);
// street lamps along the kerb, lit after dark
const lampHeads = [];
for (const x of [-13, -4, 10.5]) { part(SC.iron, CYL, x, 2.0, 9.95, 0, 0.08, 4.0, 0.08); part(SC.iron, BOX, x, 4.05, 9.95, 0, 0.3, 0.1, 0.3); lampHeads.push([x, 3.9, 9.95]); }
// parked cars and a scooter
function car(x, z, m) {
  part(m, DETAIL.CAR, x, 0, z); part(SC.glass, DETAIL.CAR_GLASS, x, 0, z);
  for (const dx of [-1.68, 1.68]) { part(C.steel, BOX, x + dx, 0.42, z, 0, 0.1, 0.09, 1.4); for (const dz of [-0.52, 0.52]) part(dx > 0 ? SC.head : SC.tail, SPH, x + dx * 0.965, 0.66, z + dz, 0, 0.1, 0.2, 0.2); } // bumpers, lamps
  for (const [dx, dz] of [[-1.02, -0.7], [1.02, -0.7], [-1.02, 0.7], [1.02, 0.7]]) { part(SC.tyre, CYL, x + dx, 0.3, z + dz, 0, 0.6, 0.2, 0.6, Math.PI / 2); part(C.steel, CYL, x + dx, 0.3, z + dz * 1.15, 0, 0.32, 0.02, 0.32, Math.PI / 2); }
}
car(-8.5, 11.2, SC.car[0]); car(10.5, 11.2, SC.car[2]); car(1.5, 15.4, SC.car[1]);
part(SC.car[1], BOX, -1.4, 0.45, 10.9, 0.2, 1.2, 0.35, 0.35); part(SC.tyre, CYL, -1.95, 0.22, 10.8, 0.2, 0.4, 0.1, 0.4, Math.PI / 2); part(SC.tyre, CYL, -0.85, 0.22, 11.0, 0.2, 0.4, 0.1, 0.4, Math.PI / 2);
part(SC.iron, CYL, -1.05, 0.85, 10.95, 0, 0.03, 0.6, 0.03);
flush();
const lampGlow = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(lampHeads.flat()), 3)),
  new THREE.PointsMaterial({ size: 1.6, map: null, color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
lampGlow.frustumCulled = false; target.add(lampGlow);
target = outKeep;
// the row of shopfronts across the road, painted on a canvas
const ST_W = 2048, ST_H = 640, ST_X0 = -40, ST_X1 = 40, ST_Y1 = 25;
const streetEnds = [];
const streetCanvas = document.createElement("canvas"); streetCanvas.width = ST_W; streetCanvas.height = ST_H;
const streetTex = new THREE.CanvasTexture(streetCanvas); streetTex.colorSpace = THREE.SRGBColorSpace; streetTex.anisotropy = 4;
// the storeys above Pronto, seen only from the street camera (they'd block the CCTV boxes, which look down from above)
wallGroup(P_WALLS, "upper", () => {
  part(C.plaster, BOX, 0, 6.6, 7.1, 0, 20.4, 6.8, 0.2); part(C.woodDark, BOX, 0, 3.25, 7.25, 0, 20.4, 0.14, 0.3);
  for (let f = 0; f < 2; f++) for (let x = -8.6; x <= 8.7; x += 2.15) {
    part(C.window, BOX, x, 4.9 + f * 3, 7.22, 0, 0.9, 1.6, 0.05); part(mat(0x3f6a48, { roughness: 0.8 }), BOX, x - 0.68, 4.9 + f * 3, 7.24, 0, 0.42, 1.6, 0.04);
    part(mat(0x3f6a48, { roughness: 0.8 }), BOX, x + 0.68, 4.9 + f * 3, 7.24, 0, 0.42, 1.6, 0.04); part(SC.iron, BOX, x, 4.1 + f * 3, 7.35, 0, 1.2, 0.05, 0.3);
  }
  part(C.plasterDark, BOX, 0, 10.1, 7.15, 0, 20.6, 0.3, 0.35);
});
// our side of the street beyond Pronto, and the far end of the street (a piazza and a bell tower against the sky)
const endCanvas = document.createElement("canvas"); endCanvas.width = 512; endCanvas.height = 640;
const endTex = new THREE.CanvasTexture(endCanvas); endTex.colorSpace = THREE.SRGBColorSpace;
{
  const near = new THREE.PlaneGeometry(30, 25), uv = near.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.375);
  const nm = new THREE.Mesh(near, new THREE.MeshBasicMaterial({ map: streetTex, toneMapped: false })); nm.position.set(-25.2, 12.5, 7.15); P_WALLS.upper.add(nm);
  const em = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), new THREE.MeshBasicMaterial({ map: endTex, toneMapped: false })); em.position.set(-40, 10, 12.9); em.rotation.y = Math.PI / 2; P_WALLS.upper.add(em);
  streetEnds.push(nm, em);
}
P_WALLS.upper.visible = false;
let streetMesh = null;
const streetShade = mood => { const k = mood === "night" ? 0.62 : mood === "dusk" ? 0.85 : 1; [streetMesh, ...streetEnds].forEach(m => m && m.material.color.setScalar(k)); };
wallGroup(P_WALLS, "street", () => {
  const m = streetMesh = new THREE.Mesh(new THREE.PlaneGeometry(ST_X1 - ST_X0, ST_Y1), new THREE.MeshBasicMaterial({ map: streetTex, side: THREE.DoubleSide, toneMapped: false }));
  m.position.set((ST_X0 + ST_X1) / 2, ST_Y1 / 2, 18.65); m.rotation.y = Math.PI; target.add(m);
});
const STREET = {
  day: { sky: ["#7fb0d8", "#cfe2ec"], walls: ["#d9a066", "#e6c48f", "#c9795a", "#efe0c4", "#b8654a", "#e2b07a"], lit: 0, glow: 0 },
  dusk: { sky: ["#2b3266", "#e39a7a"], walls: ["#a86a4a", "#b8936a", "#93503e", "#c4ad8e", "#8a4a38", "#b07c56"], lit: 0.55, glow: 0.7 },
  night: { sky: ["#05081a", "#1a2346"], walls: ["#4a3328", "#584634", "#40281f", "#5e5244", "#3a2219", "#54402c"], lit: 1, glow: 1 }
};
let streetMood = "";
function paintStreet(mood) {
  if (mood === streetMood) return; streetMood = mood;
  const S = STREET[mood], x = streetCanvas.getContext("2d"), sx = ST_W / (ST_X1 - ST_X0), sy = ST_H / ST_Y1;
  const X = v => (v - ST_X0) * sx, Y = v => ST_H - v * sy;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = x.createLinearGradient(0, 0, 0, ST_H); g.addColorStop(0, S.sky[0]); g.addColorStop(1, S.sky[1]); x.fillStyle = g; x.fillRect(0, 0, ST_W, ST_H);
  if (mood === "night") for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; x.fillRect(rnd() * ST_W, rnd() * ST_H * 0.4, 1.5, 1.5); }
  if (mood !== "day") { x.fillStyle = mood === "night" ? "#f4efe0" : "#ffe2b0"; x.beginPath(); x.arc(X(14), Y(21.5), 14, 0, 7); x.fill(); }
  const shops = ["FORNO", "FIORI", "LIBRERIA", "GELATI", "CAFFÈ", "SARTORIA", "MERCATO", "VINI"];
  let k = 0;
  for (let bx = ST_X0; bx < ST_X1;) {
    const w = 5 + rnd() * 4, h = 8 + rnd() * 8, col = pick(S.walls), floors = Math.floor((h - 3.6) / 2.8);
    x.fillStyle = col; x.fillRect(X(bx), Y(h), w * sx + 1, h * sy);
    x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(X(bx), Y(h), w * sx, 0.35 * sy); x.fillRect(X(bx + w) - 2, Y(h), 2, h * sy);
    // upper windows with green shutters, some lit after dark
    const nw = Math.max(2, Math.floor(w / 1.8));
    for (let f = 0; f < floors; f++) for (let i = 0; i < nw; i++) {
      const wx = bx + (i + 0.5) * w / nw - 0.4, wy = 4.3 + f * 2.8;
      const lit = rnd() < 0.5 * S.lit;
      x.fillStyle = lit ? (rnd() < 0.7 ? "#ffcf7a" : "#ffe9b8") : mood === "day" ? "#2a3440" : "#141a22"; x.fillRect(X(wx), Y(wy + 1.5), 0.8 * sx, 1.5 * sy);
      x.fillStyle = mood === "day" ? "#3f6a48" : "#243a2a"; if (rnd() < 0.7) { x.fillRect(X(wx - 0.4), Y(wy + 1.5), 0.36 * sx, 1.5 * sy); x.fillRect(X(wx + 0.84), Y(wy + 1.5), 0.36 * sx, 1.5 * sy); }
      if (rnd() < 0.25) { x.fillStyle = "#1c1b1a"; x.fillRect(X(wx - 0.3), Y(wy + 0.1), 1.4 * sx, 2); }
    }
    // the shopfront: a lit window, a striped awning and a painted sign
    const lit = mood === "day" ? 0.25 : 0.5;
    x.fillStyle = `rgba(255,${190 + Math.round(rnd() * 40)},120,${lit})`; x.fillRect(X(bx + 0.6), Y(2.9), (w - 1.2) * sx, 2.5 * sy);
    x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(X(bx + w / 2 - 0.5), Y(2.7), 1.0 * sx, 2.7 * sy);
    const awn = pick([["#b2432b", "#f1e4cc"], ["#2f6a4a", "#f1e4cc"], ["#2e4a7a", "#efe6d2"], ["#8a2a3a", "#f3e3c8"]]);
    for (let i = 0; i < (w - 0.6) / 0.4; i++) { x.fillStyle = awn[i % 2]; x.fillRect(X(bx + 0.3 + i * 0.4), Y(3.6), 0.4 * sx + 1, 0.6 * sy); }
    x.fillStyle = mood === "day" ? "#f6efe0" : "#ffe6b0"; x.font = `600 ${Math.round(0.5 * sy)}px Georgia, serif`; x.textAlign = "center";
    x.fillText(shops[k++ % shops.length], X(bx + w / 2), Y(3.75));
    bx += w;
  }
  streetTex.needsUpdate = true;
  { // the end of the street: sky, low hills, a bell tower, the piazza's lamps
    const e = endCanvas.getContext("2d"), W2 = 512, H2 = 640, g2 = e.createLinearGradient(0, 0, 0, H2); g2.addColorStop(0, S.sky[0]); g2.addColorStop(1, S.sky[1]);
    e.fillStyle = g2; e.fillRect(0, 0, W2, H2);
    e.fillStyle = mood === "day" ? "#8fa48a" : mood === "dusk" ? "#4a3c58" : "#10162a"; e.beginPath(); e.moveTo(0, H2); for (let i = 0; i <= 16; i++) e.lineTo(i * 32, H2 - 150 - Math.sin(i * 0.9) * 30 - (i % 3) * 12); e.lineTo(W2, H2); e.fill();
    e.fillStyle = mood === "day" ? "#c98e5e" : mood === "dusk" ? "#6e4a3c" : "#2a1d18"; e.fillRect(220, H2 - 420, 70, 420); e.beginPath(); e.moveTo(212, H2 - 420); e.lineTo(255, H2 - 490); e.lineTo(298, H2 - 420); e.fill();
    e.fillStyle = S.lit ? "#ffd98a" : "#2a2420"; e.fillRect(240, H2 - 395, 30, 40);
    e.fillStyle = mood === "day" ? "#d9b48a" : mood === "dusk" ? "#7a5a48" : "#30241c"; e.fillRect(0, H2 - 120, W2, 120);
    if (S.lit) for (let i = 0; i < 18; i++) { e.fillStyle = "#ffd58a"; e.fillRect(10 + i * 28, H2 - 100 + (i % 2) * 30, 6, 10); }
    endTex.needsUpdate = true;
  }
  streetShade(mood);
  lampGlow.material.opacity = S.glow; lampGlow.visible = S.glow > 0;
}
paintStreet("dusk");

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
let fireMat = new THREE.MeshBasicMaterial({ map: fireTex });
const mouth = new THREE.Mesh(arch(0.58, 0.42), fireMat); mouth.position.set(OX, 1.05, MOUTH_Z + 0.004); target.add(mouth);
// the wood store: an open-fronted box stacked with split logs, their pale ends to the room
for (const dx of [-0.33, 0.33]) part(C.wood, BOX, OX + 1.6 + dx, 0.55, OZ + 0.2, 0, 0.05, 1.1, 1.2);
part(C.wood, BOX, OX + 1.6, 1.1, OZ + 0.2, 0, 0.71, 0.05, 1.24); part(C.wood, BOX, OX + 1.6, 0.06, OZ + 0.2, 0, 0.62, 0.08, 1.2); part(C.woodDark, BOX, OX + 1.6, 0.55, OZ - 0.38, 0, 0.62, 1.1, 0.04);
{
  const bark = mat(0x4a3424, { map: TEX.wood, roughness: 1 }), cut = mat(0xc99f68, { map: TEX.wood, roughness: 0.9 }), LOG = new THREE.CylinderGeometry(0.5, 0.5, 1, 9);
  for (let r = 0; r < 7; r++) for (let i = 0; i < 5 - r % 2; i++) {
    const d = rand(0.105, 0.128), x = OX + 1.6 - 0.24 + i * 0.12 + (r % 2) * 0.06, y = 0.165 + r * 0.112, z = OZ + 0.24 + rand(-0.04, 0.04);
    part(bark, LOG, x, y, z, 0, d, 1.0, d, Math.PI / 2); part(cut, LOG, x, y, z + 0.502, 0, d * 0.86, 0.006, d * 0.86, Math.PI / 2);
  }
}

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
  const spots = [];
  for (let s = 0; s < 3; s++) for (let z = -4.9; z <= 3.7; z += 0.125) if (Math.random() < 0.88) spots.push([-9.85 + rand(-0.1, 0.1), 1.52 + s * 0.55, z, pick([[0, 0, 1, 2], [0, 1, 2, 4], [3, 3, 2, 4]][s])]);
  for (let z = -4.7; z <= 3.6; z += 0.9) if (Math.abs(z + 0.45) > 0.8) spots.push([-9.8, 1.0, z, pick([3, 3, 4])]);
  target.add(PROPS.bottles(spots));
  const row = []; for (let z = -4.4; z <= 3.4; z += 0.115) if (Math.abs((z + 4.7) % 0.9 - 0.45) < 0.3 && Math.abs(z + 0.45) > 0.75) row.push([-9.72, 1.0, z]);
  target.add(PROPS.glassRow(row));
}

function plant(x, z, s = 1) { pottedTree(x, z, s, "lemon"); }
plant(9.4, -6.5, 1.1); plant(9.4, 6.6, 1.0); plant(-9.4, 5.9, 1.0); plant(-2.9, -6.6, 0.8);

/* ---------- tables and seats ---------- */
let tables = [];
function seatAt(x, z, faceX, faceZ) { return { x, z, ry: Math.atan2(faceX - x, faceZ - z), taken: null }; }
const rushM = mat(0xc9a36a, { map: TEX.linen, roughness: 0.95 }); // rush seats
function chair(x, z, ry) {
  part(C.wood, BOX, x, 0.45, z, ry, 0.44, 0.06, 0.44);
  const bx = x - Math.sin(ry) * 0.2, bz = z - Math.cos(ry) * 0.2, c = Math.cos(ry), s = -Math.sin(ry); // a ladder back: two posts, three slats
  for (const d of [-0.2, 0.2]) part(C.woodDark, BOX, bx + c * d, 0.74, bz + s * d, ry, 0.04, 0.6, 0.045);
  for (const y of [0.63, 0.79, 0.96]) part(C.wood, BOX, bx, y, bz, ry, 0.37, 0.085, 0.022);
  part(rushM, BOX, x, 0.487, z, ry, 0.37, 0.02, 0.37);
  for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) part(C.woodDark, BOX, x + a, 0.22, z + b, 0, 0.04, 0.44, 0.04);
}
let candleSpots = [];
// a pillar candle on a brass saucer, its top glowing a little from the flame
const waxM = mat(0xf6e7c8, { roughness: 0.6, emissive: 0x6a3a10 });
function candle(x, z) { part(C.brass, ROUND, x, 0.787, z, 0, 0.12, 0.01, 0.12); part(waxM, CYL, x, 0.84, z, 0, 0.055, 0.1, 0.055); candleSpots.push([x, z]); }
// the tables come from the game's plan (MISE.layout in js/mise.js), so the floor plan and the cameras show the same tables and seats
const PLAN_OF = id => (typeof MISE !== "undefined" && MISE.layout ? MISE.layout(id) : []); // MISE is a classic script's const: a global binding, not a window property
function newTable(tb, x, z, extra) { return Object.assign({ id: tb.id, room: tb.room, x, z, seats: [], party: [], state: "empty", timer: rand(0, 10), plates: new THREE.Group(), key: "" }, extra); }
const LX = 8.1, longSeats = [];
for (const tb of PLAN_OF("pizza")) {
  const tx = tb.X, tz = tb.Z;
  if (tb.room === "bar") { // a pair of stools at the counter; plates and glasses go on the counter top
    const t = newTable(tb, BX, tz, { top: 1.165, reach: 0.585 }); t.seats = [-0.5, 0.5].map(dz => ({ x: BX + 0.9, z: tz + dz, ry: -Math.PI / 2, y: -0.05, taken: null }));
    target.add(t.plates); tables.push(t); continue;
  }
  if (tb.room === "long") { // one of three ten-seat lengths of the long function table
    const t = newTable(tb, LX, tz, { long: true, reach: 0.435 });
    for (let i = 0; i < 5; i++) { const z = tz - 1.56 + i * 0.78; t.seats.push(seatAt(LX - 0.85, z, LX, z), seatAt(LX + 0.85, z, LX, z)); if (i % 2 === 0) candle(LX, z + 0.39); }
    t.seats.forEach(s => { chair(s.x, s.z, s.ry); longSeats.push(s); });
    target.add(t.plates); tables.push(t); continue;
  }
  const t = newTable(tb, tx, tz);
  if (tb.shape === "c") {
    part(C.cloth, ROUND, tx, 0.76, tz, 0, 1.0, 0.04, 1.0);
    part(C.cloth, DETAIL.drape(0.5, 0.5, true, 0.77, 0.38), tx, 0, tz);
    t.seats = [seatAt(tx, tz - 0.72, tx, tz), seatAt(tx, tz + 0.72, tx, tz)];
    t.reach = 0.405;
  } else if (tb.seats === 6) {
    part(C.cloth, BOX, tx, 0.76, tz, 0, 1.9, 0.04, 1.0);
    part(C.cloth, DETAIL.drape(0.95, 0.5, false, 0.77, 0.38), tx, 0, tz);
    for (const dx of [-0.48, 0.48]) t.seats.push(seatAt(tx + dx, tz - 0.75, tx + dx, tz), seatAt(tx + dx, tz + 0.75, tx + dx, tz));
    t.seats.push(seatAt(tx - 1.3, tz, tx, tz), seatAt(tx + 1.3, tz, tx, tz)); t.reach = 0.435; t.seats.slice(4).forEach(s => s.reach = 0.535);
  } else {
    part(C.cloth, BOX, tx, 0.76, tz, 0, 1.15, 0.04, 1.15);
    part(C.cloth, DETAIL.drape(0.575, 0.575, false, 0.77, 0.38), tx, 0, tz);
    t.seats = [seatAt(tx - 0.8, tz, tx, tz), seatAt(tx + 0.8, tz, tx, tz), seatAt(tx, tz - 0.8, tx, tz), seatAt(tx, tz + 0.8, tx, tz)];
  }
  t.seats.forEach(s => chair(s.x, s.z, s.ry));
  candle(tx, tz);
  target.add(t.plates); tables.push(t);
}
// the long table's cloth runs the length of all three
part(C.cloth, BOX, LX, 0.76, 0.1, 0, 1.2, 0.04, 12.1);
part(C.cloth, DETAIL.drape(0.6, 6.05, false, 0.77, 0.3), LX, 0, 0.1);
for (let z = -5.4; z <= 5.7; z += 2.2) for (const dx of [-0.42, 0.42]) part(C.woodDark, BOX, LX + dx, 0.36, z, 0, 0.09, 0.72, 0.09);
const longT = { x: LX, z: 0.1, seats: longSeats, long: true, reach: 0.435 }; // for the staff meal
// a bottle on some tables, a bowl of bread on others (the bowls come with the props)
const breads = [];
{
  const spots = [];
  tables.forEach((t, i) => {
    if (t.room === "bar") return;
    const [dx, dz] = t.long ? [0, 0.78] : t.seats.length === 2 ? [0.27, 0] : t.seats.length === 6 ? [0.2, 0] : [0.27, 0.27];
    if (i % 3 !== 1) spots.push([t.x + dx, 0.785, t.z + dz, pick([0, 0, 1, 2])]);
    if (i % 2 === 0) breads.push([t.x - dx, 0.785, t.z - dz, i * 0.7]);
  });
  target.add(PROPS.bottles(spots));
}
flush();
pronto(P_GROUP, P_WALLS, tables, { BX }); prontoKitchen(P_GROUP, { OX, OZ }); street(P_WALLS); DETAIL.finishKits();
// plates waiting under the heat lamps, and a pizza on the oven's stone
const prontoPass = new THREE.Group(); target.add(prontoPass);
[["margherita", -2.05], ["carbonara", -0.2], ["diavola", 1.85], ["garlic-bread", 3.8], ["funghi", 4.2], ["fried-olives", 5.95]].forEach(([d, x], i) => { const m = PROPS.dish(d); m.position.set(x, 1.082, -5.5 - (i % 2) * 0.12); prontoPass.add(m); });
{ const m = PROPS.dish("margherita"); m.position.set(OX + 0.36, 1.046, MOUTH_Z + 0.08); prontoPass.add(m); }

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight(0xffe0b0, 0x3a2412, 0.85); scene.add(hemi);
// soft reflections for brass, glass, marble, steel and skin: a small studio room baked once into an environment map
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); scene.environmentIntensity = 0.35; }
const sun = new THREE.DirectionalLight(0xffd7a0, 1.6);
sun.position.set(6, 14, 8); sun.target.position.set(0, 0, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); // sharp enough for a person's shadow at a table
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 2, far: 40 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
scene.add(sun, sun.target);
// a cool rim from behind the room, so people and chairs stand off the warm floor as they do under real downlights
const rim = new THREE.DirectionalLight(0xa8b8e0, 0.55); rim.position.set(-8, 9, -12); scene.add(rim);
let ovenLight = new THREE.PointLight(0xff7a2a, 22, 9, 1.6); ovenLight.position.set(OX, 1.4, OZ + 1.4); target.add(ovenLight);
for (const [x, z] of [[-3.7, -2], [2.3, -2], [-3.7, 3.6], [2.3, 3.6], [-8, -0.6]]) {
  const p = new THREE.PointLight(0xffb866, 7, 7, 1.8); p.position.set(x, 2.6, z); target.add(p);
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
  for (const t of tables) if (!t.long && t.room !== "bar") hang(t.x, t.z, 2.25);
  for (let i = 0; i < 6; i++) hang(LX, -5.4 + i * 2.2, 2.35);
  for (const z of [-3.6, -0.6, 2.4]) hang(-8.3, z, 2.3);
  flush();
}

/* ---------- people ---------- */
await breathe();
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
// clothes in the muted colours people actually wear in the evening: each palette is pulled a third of the way to grey
const muted = (list, k = 0.35) => list.map(h => { const r = h >> 16 & 255, g = h >> 8 & 255, b = h & 255, l = 0.3 * r + 0.59 * g + 0.11 * b, m = v => Math.round(v + (l - v) * k); return m(r) << 16 | m(g) << 8 | m(b); });
TOPS.splice(0, TOPS.length, ...muted(TOPS)); JACKETS.splice(0, JACKETS.length, ...muted(JACKETS, 0.25)); DRESSES.splice(0, DRESSES.length, ...muted(DRESSES, 0.3));
TROUSERS.splice(0, TROUSERS.length, ...muted(TROUSERS, 0.25)); HATS.splice(0, HATS.length, ...muted(HATS)); SCARVES.splice(0, SCARVES.length, ...muted(SCARVES, 0.3));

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
  leg: new THREE.CylinderGeometry(0.068, 0.046, 0.76, 10).translate(0, -0.38, 0).scale(1, 1, 0.86),
  shoe: new THREE.BoxGeometry(0.1, 0.07, 0.22).translate(0, -0.79, 0.04),
  torso: new THREE.LatheGeometry(torsoShape, 14).translate(0, -0.33, 0).scale(1, 1, 0.62), // flatter front to back, as people are
  neck: new THREE.CylinderGeometry(0.045, 0.05, 0.08, 8),
  head: new THREE.SphereGeometry(0.098, 16, 12).scale(0.82, 1.15, 0.98),
  hair: new THREE.SphereGeometry(0.104, 16, 8, 0, Math.PI * 2, 0, Math.PI / 1.85).scale(0.86, 1.12, 1.02),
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
  beanie: new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.1).scale(0.88, 1.05, 1.0),
  capTop: new THREE.CylinderGeometry(0.105, 0.112, 0.05, 14),
  capBrim: new THREE.BoxGeometry(0.17, 0.012, 0.09),
  hatCrown: new THREE.CylinderGeometry(0.085, 0.1, 0.11, 14),
  hatBrim: new THREE.CylinderGeometry(0.17, 0.17, 0.012, 18),
  glasses: new THREE.BoxGeometry(0.15, 0.03, 0.012),
  skirt: new THREE.LatheGeometry([[0.165, 0.06], [0.19, -0.08], [0.25, -0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 14)
};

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
// one drawn person is five draws: a merged body (torso, head, hair, clothes), two arms, two legs; a dress adds a skirt.
// These stand in until the real people (below) have loaded, and stay if they can't load.
function drawnPerson(kind = "guest") {
  const g = new THREE.Group(), skin = pick(SKIN);
  const o = kind === "guest" ? outfit() : { style: "uniform", top: kind === "waiter" ? 0xf4efe6 : kind === "butler" ? 0x17171b : 0xf6f3ee, cell: 0, legs: 0x1d1d22, shoes: 0x1a120c, hair: kind === "chef" ? "chef" : "short", hairC: pick(HAIR), scale: 1 };
  const parts = [tinted(G.torso, o.top, 0, 1.15, 0, 1, o.cell), tinted(G.neck, skin, 0, 1.5, 0), tinted(G.head, skin, 0, 1.635, 0)];
  if (o.hair === "chef") parts.push(tinted(G.hair, 0xffffff, 0, 1.655, -0.006, 1.5));
  else if (o.hair !== "bald") {
    parts.push(tinted(o.hair === "big" ? G.hairBig : G.hair, o.hairC, 0, 1.655, -0.006));
    if (o.hair === "long") parts.push(tinted(G.hairLong, o.hairC, 0, 1.56, -0.055));
    if (o.hair === "bun") parts.push(tinted(G.bun, o.hairC, 0, 1.75, -0.07));
    if (o.hair === "pony") parts.push(tinted(G.ponytail, o.hairC, 0, 1.6, -0.12));
  } else parts.push(tinted(G.hair, o.hairC, 0, 1.61, -0.01, 0.45));
  if (kind === "waiter" || kind === "chef") parts.push(tinted(G.apron, kind === "waiter" ? 0x1d1d22 : 0xf6f3ee, 0, 0.88, 0.12));
  if (kind === "butler") parts.push(tinted(G.lapel, 0xf4f1ea, 0, 1.3, 0.125, 1, 0, 0.12), tinted(G.tie, 0x101012, 0, 1.4, 0.14, 0.35, 0, 0.12));
  if (o.style === "jacket") { // open jacket: the shirt shows down the front, sometimes a tie
    parts.push(tinted(G.lapel, o.under, 0, 1.3, 0.125, 1, 0, 0.12));
    if (o.tie) parts.push(tinted(G.tie, o.tie, 0, 1.28, 0.14, 1, 0, 0.12));
  }
  if (o.scarf) parts.push(tinted(G.scarf, o.scarf, 0, 1.47, 0.005), tinted(G.scarfEnd, o.scarf, 0.04, 1.33, 0.14, 1, 0, 0.12));
  if (o.glasses) parts.push(tinted(G.glasses, 0x1a1410, 0, 1.655, 0.098));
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
  if (kind === "waiter" || kind === "butler") {
    tray = new THREE.Group();
    for (const dx of [-0.16, 0.18]) { const p = PROPS.dish(pick(kind === "butler" ? PROPS.FINE : PROPS.MAINS)); p.position.x = dx; tray.add(p); }
    tray.position.set(0.1, 1.2, 0.36); tray.visible = false; g.add(tray);
  }
  const p = { g, body, hip, legL, legR, armL, armR, skirt, tray, kind, scale: o.scale, path: [], speed: kind === "guest" ? rand(1.0, 1.3) : rand(1.5, 1.8), phase: rand(0, 6), seated: false, seatY: -0.36, wait: 0 };
  p.drawn = [body, hip, armL, armR];
  target.add(g);
  return p;
}

/* ---------- real people: MakeHuman's CC0 figures in art/people, dressed and moved by js/people3d.js. Each cast (a job in one restaurant,
   or its guests) loads the first time the room needs it: staff from prep on, diners only for a service. Once a cast has loaded, its drawn
   people are dressed as real ones a few each frame, and new ones come in real from then on. ---------- */
const everyone = new Set(), readyCasts = new Set(), askedCasts = new Set(), toDress = [];
const house = () => target === M_ROOM ? "fine" : "pizza"; // whose guests and chefs these are
let M_ROOM = null; // Il Margine's group, once it's being built
function person(kind = "guest", cast) {
  const p = drawnPerson(kind); p.cast = cast || (kind === "guest" || kind === "chef" ? kind + "-" + house() : kind);
  everyone.add(p); if (readyCasts.has(p.cast)) dress(p); return p;
}
function dress(p) { if (p.real || !LIFE.dress(p)) return; if (p.seated && p.chair) sit(p, p.chair); else stand(p); }
function needPeople(...casts) {
  for (const cast of casts) {
    if (askedCasts.has(cast)) continue; askedCasts.add(cast);
    LIFE.load(cast).then(ok => {
      if (!ok) { askedCasts.delete(cast); return; } // none came: keep the drawn people, and try again at the next change
      readyCasts.add(cast); [...everyone].reverse().forEach(p => { if (p.cast === cast && !p.real) toDress.push(p); }); // popped from the end, so staff are dressed in order
    });
  }
}
function removePerson(p) {
  p.g.removeFromParent(); everyone.delete(p);
  if (p.real) LIFE.undress(p);
  else { p.body.geometry.dispose(); p.legL.geometry.dispose(); p.armL.geometry.dispose(); if (p.skirt) p.skirt.geometry.dispose(); }
}
function sit(p, s, table = p.table) {
  p.seated = true; p.path = []; p.chair = s;
  p.seatY = p.real ? (s.y ?? -0.36) + 0.88 - p.hipH : (s.y ?? -0.36) + 0.82 * (1 - p.scale); // the hips meet the chair whatever the height
  p.g.position.set(s.x - Math.sin(s.ry) * 0.05, p.seatY, s.z - Math.cos(s.ry) * 0.05); p.g.rotation.y = s.ry;
  if (p.real) return LIFE.sat(p, table);
  p.table = table;
  p.legL.rotation.x = p.legR.rotation.x = -Math.PI / 2;
  if (p.skirt) p.skirt.rotation.x = -Math.PI / 2 + 0.25; // the skirt lies over the lap
  p.armL.rotation.x = p.armR.rotation.x = -1.05;
}
function stand(p) {
  p.seated = false; p.g.position.y = 0; if (p.real) return; p.legL.rotation.x = p.legR.rotation.x = 0; if (p.skirt) p.skirt.rotation.x = 0; p.armL.rotation.x = p.armR.rotation.x = 0;
}

// walking stays on the aisles: across to the nearest aisle, along it, then in
let AX = [-6.8, -3.7, -0.7, 2.3, 5.5], AZ = [-4.6, -2.44, 0, 2.42, 4.76]; // the gaps between the rows of chairs
const near = (list, v) => list.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
function route(from, to) {
  const ax = near(AX, from.x), az = near(AZ, to.z);
  return [{ x: ax, z: from.z }, { x: ax, z: az }, { x: to.x, z: az }, { x: to.x, z: to.z }];
}
let DOOR = { x: 5.5, z: 7.8 }, PASS = { x: 1.2, z: -4.9 };

function step(p, dt) {
  if (!p.path.length) return true;
  const tgt = p.path[0], dx = tgt.x - p.g.position.x, dz = tgt.z - p.g.position.z, d = Math.hypot(dx, dz);
  const mv = p.speed * dt;
  if (d <= mv) { p.g.position.x = tgt.x; p.g.position.z = tgt.z; p.path.shift(); }
  else { p.g.position.x += dx / d * mv; p.g.position.z += dz / d * mv; }
  if (d > 0.01) { const want = Math.atan2(dx, dz); let diff = want - p.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); p.g.rotation.y += diff * Math.min(1, dt * 10); }
  p.phase += dt * p.speed * (p.real ? 4.7 : 6.5);
  if (p.real) { LIFE.walk(p, dt, clock.elapsedTime); return !p.path.length; }
  const s = Math.sin(p.phase);
  p.legL.rotation.x = s * 0.5; p.legR.rotation.x = -s * 0.5;
  if (!(p.tray && p.tray.visible)) { p.armL.rotation.x = -s * 0.4; p.armR.rotation.x = s * 0.4; } else { p.armR.rotation.x = -1.2; p.armL.rotation.x = -s * 0.3; }
  p.g.position.y = Math.abs(s) * 0.035;
  return !p.path.length;
}
function idle(p, t, dt = 0.033) {
  if (p.real) return p.seated ? LIFE.seated(p, t, dt) : LIFE.stand(p, t, dt);
  p.legL.rotation.x = p.legR.rotation.x = p.seated ? -Math.PI / 2 : 0;
  p.g.position.y = p.seated ? p.seatY : 0;
  if (p.seated) {
    const eat = p.eating ? Math.max(0, Math.sin(t * 2.2 + p.phase)) : 0;
    p.armR.rotation.x = -1.05 - eat * 0.6; p.armL.rotation.x = -1.05;
    p.body.rotation.x = eat * 0.05; p.body.rotation.y = Math.sin(t * 0.5 + p.phase) * 0.12;
  } else { p.armL.rotation.x = p.armR.rotation.x = 0; }
}

/* ---------- the service: parties arrive, sit, order, eat, leave ---------- */
let guests = [], waiters = [], orders = [];
function setPlates(t, on) {
  t.party.forEach(p => { p.wine = null; }); t.plates.clear(); t.servedAt = on ? performance.now() / 1000 : 0; t.crumbed = false;
  if (!on) return;
  const menu = V && V.id === "fine" ? PROPS.FINE : PROPS.MAINS;
  for (const p of t.party) {
    const w = PROPS.place(t, p.seat), d = PROPS.dish(t.course === 3 ? "tiramisu" : t.course === 1 ? pick(PROPS.STARTERS) : pick(menu)), g = PROPS.wine();
    d.userData.food = true; d.position.set(w.x, w.y, w.z); g.position.set(...PROPS.glassSpot(w)); t.plates.add(d, g); p.wine = g; p.wineAt = null;
  }
}
function seatParty(t, n, instant) {
  const free = t.seats.slice(0, n);
  t.party = free.map(s => { const p = person("guest"); p.seat = s; p.table = t; s.taken = p; return p; }); t.ordered = false; t.speaker = null; t.toastAt = 0;
  t.party.forEach((p, i) => {
    if (instant) sit(p, p.seat);
    else { p.g.position.set(DOOR.x + rand(-0.3, 0.3), 0, DOOR.z + i * 0.6); p.wait = i * 0.7; p.path = route(DOOR, p.seat); }
    guests.push(p);
  });
}
function clearParty(t) {
  t.party.forEach(p => { if (p.real) LIFE.leave(p); stand(p); p.eating = false; p.path = route(p.g.position, DOOR); p.leaving = true; p.seat.taken = null; }); if (t.plates.children.length) ask(t, "wipe", rand(2, 6));
  t.party = []; setPlates(t, false);
}
// the game sets the service: open or closed, and how full the room should be (0 to 1)
let svcOpen = false, svcLevel = 0;
/* The game's floor (MISE.floor: each table's party and course) drives the room once the cameras send it: the same tables are
   taken as on the floor plan, a party walks in when it is seated there, a waiter brings each course, and it leaves when the bill is paid.
   Without it (the title page) the room fills itself by chance. */
let fed = false;
const COURSE = { ent: 1, main: 2, des: 3, bill: 4 };
function setFloor(tabs, live) {
  fed = true; const first = !V.synced; V.synced = true;
  const byId = new Map(tables.map(t => [t.id, t]));
  for (const x of tabs) {
    const t = byId.get(x.id); if (!t) continue;
    const n = x.p && x.stage !== "empty" && x.stage !== "reset" ? Math.max(1, Math.min(t.seats.length, x.p.n)) : 0, key = n ? x.p.s + ":" + n : "";
    if (t.key !== key) {
      if (t.party.length) { if (live && !first) { const o = orders.indexOf(t); if (o >= 0) orders.splice(o, 1); clearParty(t); } else dropParty(t); }
      t.key = key; t.course = 0; t.want = false;
      if (n) { const walk = live && !first; seatParty(t, n, !walk); t.state = walk ? "arriving" : "seated"; if (!walk) ask(t, "order", rand(2, 25)); }
      else t.state = "empty";
    }
    if (!n) continue;
    const c = COURSE[x.stage] || 0;
    if (c !== t.course) {
      const was = t.course; t.course = c;
      if (c === 4 && live && !first) { ask(t, "clear", rand(1, 6)); ask(t, "bill", rand(10, 20)); }
      if (c === 0 || c === 4) { if (c === 0) setPlates(t, false); t.party.forEach(p => p.eating = false); continue; }
      if (live && !first && c > was) { if (t.state === "arriving") t.want = true; else if (!orders.includes(t) && !waiters.some(w => w.job === t)) { t.timer = rand(0.5, 2); orders.push(t); } }
      else { setPlates(t, true); t.party.forEach(p => p.eating = true); t.state = "eating"; }
    }
  }
}
function dropParty(t) {
  t.key = ""; t.course = 0; t.want = false;
  t.party.forEach(p => { p.seat.taken = null; const k = guests.indexOf(p); if (k >= 0) guests.splice(k, 1); removePerson(p); });
  t.party = []; setPlates(t, false); const o = orders.indexOf(t); if (o >= 0) orders.splice(o, 1); t.state = "empty"; t.timer = rand(2, 12);
}
/* what brings a waiter to a table besides a course: taking the order, topping up a glass, clearing, the bill, wiping down for the next party.
   Asked for here, done by whoever is free (plates come first), and forgotten if the moment has passed. */
let visits = [];
function ask(t, kind, wait) { if (visits.length < 9 && !visits.some(v => v.t === t && v.kind === kind)) visits.push({ t, kind, at: clock.elapsedTime + wait }); }
// where to stand at a table: in the widest gap between its chairs, on the side nearest the door
function standAt(t) {
  if (t.stop) return t.stop;
  if (t.room === "bar") return t.stop = { x: t.x + 1.5, z: t.z };
  if (t.long && t.room === "long") return t.stop = { x: t.x - 1.42, z: t.z };
  const A = t.seats.map(s => Math.atan2(s.x - t.x, s.z - t.z)).sort((a, b) => a - b), r = t.seats.reduce((k, s) => k + Math.hypot(s.x - t.x, s.z - t.z), 0) / t.seats.length + 0.2;
  let best = null; A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + Math.PI * 2, m = (a + b) / 2, score = Math.min(b - a, 1.6) + Math.cos(m) * 0.12; if (!best || score > best.score) best = { m, score }; });
  return t.stop = { x: t.x + Math.sin(best.m) * r, z: t.z + Math.cos(best.m) * r };
}
function visitTick(w, t, dt) { // true while a waiter is busy with one
  const v = w.visit; if (!v) return false;
  if (w.path.length) { step(w, dt); return true; }
  if (v.stage === "back") { w.visit = null; w.carry = null; return true; }
  const tb = v.table; if (v.stage === "go") { v.stage = "at"; v.t0 = t; v.dur = LIFE.STAY[v.kind] * rand(0.9, 1.15); if (v.kind !== "wipe" && tb.party.length) tb.visitor = w; }
  turnTo(w, Math.atan2(tb.x - w.g.position.x, tb.z - w.g.position.z), dt);
  if (v.kind === "clear" && t - v.t0 > v.dur * 0.45 && !v.did) { v.did = true; tb.plates.children.filter(m => m.userData.food).forEach(m => m.removeFromParent()); }
  const over = w.real ? LIFE.visit(w, v, t, dt) : (idle(w, t, dt), t - v.t0 > v.dur);
  if (over || (v.kind !== "wipe" && !tb.party.length)) {
    if (tb.visitor === w) tb.visitor = null; if (v.kind === "order") tb.ordered = true;
    v.stage = "back"; w.carry = v.kind === "clear" ? "stack" : w.carry; w.path = v.kind === "clear" ? route(w.g.position, PASS).concat(route(PASS, w.home)) : route(w.g.position, w.home);
  }
  return true;
}
const partySize = t => t.seats.length === 2 ? 2 : t.seats.length > 4 ? pick([5, 6, 6, 8]) : pick([2, 2, 3, 4]);
const busyFrac = () => { const ts = tables.filter(t => !t.long); return ts.filter(t => t.state !== "empty").length / Math.max(1, ts.length); };
function fillNow() {
  if (fed) return; // the game says who is in
  for (const t of tables) {
    if (t.long) { if (svcLevel >= 0.55 && !t.party.length) { seatParty(t, 20, true); t.state = "eating"; t.timer = 9999; setPlates(t, true); t.party.forEach(p => p.eating = true); } continue; }
    if (t.state !== "empty" || Math.random() > svcLevel) continue;
    const r = Math.random(), n = partySize(t);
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
  if (!fed && open && level < 0.55) { const lt = tables.find(t => t.long); if (lt && lt.party.length) dropParty(lt); }
}

for (let i = 0; i < 3; i++) { const w = person("waiter"); w.g.position.set(PASS.x + i * 1.2, 0, PASS.z); w.home = { x: PASS.x + i * 1.2, z: PASS.z, ry: Math.PI }; w.job = null; waiters.push(w); }
let chefs = [];
// the pizza chef works in front of the oven mouth, facing it; the other two behind the pass, facing the room
for (const [x, z, ry, sway] of [[OX, MOUTH_Z + 0.7, Math.PI, 0.3], [0.2, -6.15, 0, 0.9], [3.4, -6.15, 0, 0.9]]) {
  const c = person("chef"); c.g.position.set(x, 0, z); c.g.rotation.y = ry; c.home = { x, z, ry }; c.axis = "x"; c.sway = sway; chefs.push(c);
  if (x === OX) c.style = "peel"; // the pizza chef tends the oven
}
let bartender = person("waiter", "barman"); bartender.g.position.set(-9.3, 0, -1); bartender.g.rotation.y = Math.PI / 2; bartender.home = { x: -9.3, z: -1, ry: Math.PI / 2 }; bartender.axis = "z"; bartender.sway = 2.5;
let bar = [];

const near2 = (p, t) => { const s = standAt(t); return Math.hypot(p.g.position.x - s.x, p.g.position.z - s.z); };
function serviceTick(dt) {
  for (const t of tables) {
    if (fed) { // the game's floor decides who sits where and when they go; here a party sits down, then waits for its next course
      if (t.state === "arriving" && t.party.every(p => p.seated)) { t.state = "seated"; ask(t, "order", rand(4, 9)); if (t.want) { t.want = false; t.timer = rand(1, 3); orders.push(t); } }
      continue;
    }
    if (t.long) continue;
    t.timer -= dt;
    if (t.state === "empty" && t.timer <= 0 && svcOpen && busyFrac() < svcLevel) { seatParty(t, partySize(t), false); t.state = "arriving"; }
    else if (t.state === "arriving" && t.party.every(p => p.seated)) { t.state = "ordered"; t.timer = rand(4, 10); orders.push(t); }
    else if (t.state === "eating" && t.timer < 7 && !t.crumbed) { t.crumbed = true; t.plates.children.forEach(m => { if (m.userData.food) PROPS.setDish(m, "crumbs"); }); }
    if (t.state === "eating" && t.timer <= 0) { clearParty(t); t.state = "empty"; t.timer = rand(6, 20); }
  }
  const now = clock.elapsedTime; visits = visits.filter(v => now - v.at < 45 && tables.includes(v.t) && (v.kind === "wipe" ? !v.t.party.length : v.t.party.length));
  for (const w of waiters) {
    if (!w.job && !w.visit) {
      const i = orders.findIndex(t => t.timer <= 0);
      if (i >= 0) { const t = orders.splice(i, 1)[0]; w.job = t; w.tray.visible = true; const stop = standAt(t); w.path = route(w.g.position, PASS).concat(route(PASS, stop)); w.stage = "out"; }
      else if (!w.path.length && phase === "service") {
        const j = visits.findIndex(v => v.at < now && !waiters.some(o => o.visit && o.visit.table === v.t) && (v.kind === "wipe" || v.t.party.every(p => p.seated)));
        if (j >= 0) {
          const v = visits.splice(j, 1)[0], fine = V && V.id === "fine"; w.carry = { order: "pad", pour: Math.random() < 0.7 || fine ? "red" : "jug", wipe: "cloth", bill: "card" }[v.kind] || null;
          w.visit = { kind: v.kind, table: v.t, stage: "go", guest: v.kind === "pour" ? v.t.party.slice().sort((a, b) => near2(a, v.t) - near2(b, v.t))[0] : null }; w.path = route(w.g.position, standAt(v.t));
        }
      }
    }
  }
}


/* ---------- small life: candle flames and soft halos (one set per venue), steam off fresh plates ---------- */
const flameGeo = new THREE.ConeGeometry(0.022, 0.07, 6).translate(0, 0.035, 0);
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
const softDot = canvasTex(64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, n, n); });
softDot.wrapS = softDot.wrapT = THREE.ClampToEdgeWrapping;
lampGlow.material.map = softDot; lampGlow.material.needsUpdate = true;
function makeCandles(spots, group, y = 0.9) {
  const flames = new THREE.InstancedMesh(flameGeo, flameMat, Math.max(1, spots.length));
  flames.frustumCulled = false; group.add(flames);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(spots.flatMap(([x, z]) => [x, y + 0.05, z])), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(spots.length * 3), 3));
  const halos = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, map: softDot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halos.frustumCulled = false; group.add(halos);
  return { spots, flames, halos, geo, y, flick: spots.map(() => rand(0, 100)) };
}
const _fm = new THREE.Matrix4();
function tickCandles(t) {
  const c = V.candles; if (!c.flames.visible) return;
  const col = c.geo.attributes.color;
  c.spots.forEach(([x, z], i) => {
    const f = 0.82 + Math.sin(t * 13 + c.flick[i]) * 0.08 + Math.sin(t * 31.7 + c.flick[i] * 2) * 0.06 + (Math.random() - 0.5) * 0.06;
    _fm.makeScale(1, f, 1).setPosition(x + Math.sin(t * 7 + c.flick[i]) * 0.004, c.y, z); c.flames.setMatrixAt(i, _fm);
    col.setXYZ(i, 0.5 * f, 0.3 * f, 0.1 * f);
  });
  c.flames.instanceMatrix.needsUpdate = true; col.needsUpdate = true;
}
const STEAM = 64;
const steamGeo = new THREE.BufferGeometry();
steamGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STEAM * 3), 3));
steamGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(STEAM * 3), 3));
const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ size: 0.32, map: softDot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
steam.frustumCulled = false; scene.add(steam);
const wisps = Array.from({ length: STEAM }, () => ({ life: 0, x: 0, y: 0, z: 0, dx: 0 }));
function tickSteam(dt, now) {
  const fresh = [];
  for (const t of tables) if (t.servedAt && now - t.servedAt < 14) t.plates.children.forEach(m => { if (m.userData.food) fresh.push(m.position); });
  if (V.stove && phase !== "closed") fresh.push(...V.stove, ...V.stove); // the range steams steadily, more than a plate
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

/* ---------- the staff meal: before service the team eats together at one table, plates and a game of cards ---------- */
const cardMats = [mat(0xfbf8f0, { roughness: 0.5 }), mat(0xa8262c, { roughness: 0.5 })], CARD = new THREE.BoxGeometry(0.1, 0.008, 0.14);
function makeMeal(table, n, group) {
  const g = new THREE.Group(), seats = table.seats.slice(0, n);
  let cx = 0, cz = 0;
  seats.forEach(s => {
    const w = PROPS.place(table, s), d = PROPS.dish(pick(PROPS.MAINS)); d.position.set(w.x, w.y, w.z); g.add(d);
    cx += s.x; cz += s.z;
  });
  cx = table.long ? table.x : cx / n; cz /= n;
  for (let i = 0; i < 14; i++) { // the pile in the middle and a few hands laid face down
    const c = new THREE.Mesh(CARD, cardMats[i % 3 === 0 ? 0 : 1]);
    const k = i < 6 ? 0.12 : 0.32;
    c.position.set(cx + rand(-k, k) * (table.long ? 0.6 : 1), 0.795 + i * 0.002, cz + rand(-k, k) * (table.long ? 4 : 1)); c.rotation.y = rand(0, 3.14); g.add(c);
  }
  g.visible = false; group.add(g);
  return { seats, group: g, table: { x: cx, z: cz, seats, party: [], reach: table.reach, top: table.top, ordered: true } };
}

/* ---------- venues: each one's state lives in its own record; the globals above point at the venue on screen ---------- */
const VENUES = {};
let V = null;
function pack(id, group, walls, extra) {
  const laid = PROPS.lay(tables, id === "fine"); group.add(laid);
  const lights = []; group.traverse(o => { if (o.isPointLight || o.isSpotLight) { o.userData.base = o.intensity; lights.push(o); } });
  VENUES[id] = Object.assign({ id, group, walls, tables, candles: makeCandles(candleSpots, group), AX, AZ, DOOR, PASS, guests, waiters, orders, chefs, bartender, bar, lights, laid }, extra);
}
pack("pizza", P_GROUP, P_WALLS, { meal: makeMeal(longT, 7, P_GROUP), oven: ovenLight, fire: fireMat, passFood: prontoPass, bg: 0x140d08 });

/* ---------- Il Margine: marble, velvet and glass on a cliff over the harbour ---------- */
await breathe();
const M_GROUP = M_ROOM = new THREE.Group(); M_GROUP.visible = false; scene.add(M_GROUP);
target = M_GROUP; tables = []; candleSpots = []; guests = []; waiters = []; orders = []; chefs = []; bar = [];
const MW = {};
const MC = {
  panel: mat(0x243d33, { roughness: 0.55 }), panelDark: mat(0x16261f, { roughness: 0.5 }), panelTrim: mat(0x3a5a4c, { roughness: 0.5 }),
  velvet: mat(0x6a1428, { roughness: 0.9 }), black: mat(0x0c0c0e, { roughness: 0.12, metalness: 0.3 }),
  stone: mat(0xd9d0c0, { roughness: 0.85 }), rock: mat(0x2a2622, { roughness: 1 }), olive: mat(0x6b7a52, { roughness: 0.9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xbcd6de, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.3, depthWrite: false }),
  onyx: glow(0xf0b878), wine: glow(0xc8955a)
};
photo(MC.velvet, "burgundy-velvet.jpg", 2, 2, 0xb04a5a);
photo(MC.stone, "marble-bar.jpg", 0.4, 0.4, 0xe8e0d2);
const marbleFloor = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.05, map: canvasTex(512, (x, n) => {
  const q = n / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#ddd4c4" : "#33403a"; x.fillRect(i * q, j * q, q, q); }
  x.globalAlpha = 0.18; x.strokeStyle = "#8a8074"; x.lineWidth = 1.2;
  for (let k = 0; k < 26; k++) { x.beginPath(); let px = Math.random() * n, py = Math.random() * n; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += rand(-40, 40); py += rand(-40, 40); x.lineTo(px, py); } x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = "#c9a24f"; for (let i = 0; i <= 4; i++) { x.fillRect(i * q - 1, 0, 2, n); x.fillRect(0, i * q - 1, n, 2); }
}, 1) }));
marbleFloor.material.map.repeat.set(20 / 2.2, 14 / 2.2);
marbleFloor.rotation.x = -Math.PI / 2; marbleFloor.receiveShadow = true; M_GROUP.add(marbleFloor);

// the view: a painted harbour on a curved backdrop far beyond the glass, repainted for day, dusk and night
const VIEW_R = 120, VIEW_TH = 0.8 * Math.PI, VIEW_LO = -40, VIEW_HI = 30, VIEW_W = 3072, VIEW_H = 1024, SHORE = -12.5;
const viewCanvas = document.createElement("canvas"); viewCanvas.width = VIEW_W; viewCanvas.height = VIEW_H;
const viewTex = new THREE.CanvasTexture(viewCanvas); viewTex.colorSpace = THREE.SRGBColorSpace; viewTex.anisotropy = 4;
viewTex.wrapS = THREE.RepeatWrapping; viewTex.repeat.x = -1; viewTex.offset.x = 1; // seen from inside, so flip it to read left to right
const viewMesh = new THREE.Mesh(new THREE.CylinderGeometry(VIEW_R, VIEW_R, VIEW_HI - VIEW_LO, 64, 1, true, Math.PI - VIEW_TH / 2, VIEW_TH), new THREE.MeshBasicMaterial({ map: viewTex, side: THREE.BackSide, toneMapped: false }));
viewMesh.position.y = (VIEW_HI + VIEW_LO) / 2; M_GROUP.add(viewMesh);
const sea = new THREE.Mesh(new THREE.CircleGeometry(VIEW_R + 5, 48), new THREE.MeshBasicMaterial({ color: 0x0d1a33, toneMapped: false }));
sea.rotation.x = -Math.PI / 2; sea.position.y = VIEW_LO; M_GROUP.add(sea);
{ const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 38), new THREE.MeshBasicMaterial({ color: 0x0e0b09 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.03, 11.9); M_GROUP.add(ground); }
const MOODS = {
  day: { sky: ["#4f86c0", "#9cc2e0", "#e4ecee"], far: "#8ea4b2", near: "#5d7a5c", sea: ["#5a93b4", "#2c5f80"], town: ["#efe4d0", "#d8c6a8", "#c9b9a0", "#b8846a"], lights: 0, bg: 0x4f86c0, seaHex: 0x2c5f80 },
  dusk: { sky: ["#232a5e", "#b0607a", "#f6ad6c"], far: "#6c5679", near: "#392f4c", sea: ["#c98c80", "#2a2c50"], town: ["#3a3048", "#2e2840"], lights: 0.5, bg: 0x232a5e, seaHex: 0x2a2c50 },
  night: { sky: ["#03060f", "#0b1531", "#1d2a50"], far: "#141c33", near: "#0a0f1e", sea: ["#122142", "#04091a"], town: ["#121828", "#0e1322"], lights: 1, bg: 0x03060f, seaHex: 0x04091a }
};
let viewMood = "";
function paintView(mood) {
  if (mood === viewMood) return; viewMood = mood;
  const m = MOODS[mood], x = viewCanvas.getContext("2d"), W = VIEW_W, H = VIEW_H, L = VIEW_R * VIEW_TH;
  const X = u => (u / L + 0.5) * W, Y = y => (VIEW_HI - y) / (VIEW_HI - VIEW_LO) * H, sx = W / L, sy = H / (VIEW_HI - VIEW_LO);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sh = Y(SHORE);
  let g = x.createLinearGradient(0, 0, 0, sh); g.addColorStop(0, m.sky[0]); g.addColorStop(0.62, m.sky[1]); g.addColorStop(1, m.sky[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, sh);
  if (mood === "night") { for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.7})`; x.fillRect(rnd() * W, rnd() * sh * 0.85, rnd() < 0.1 ? 2.5 : 1.5, rnd() < 0.1 ? 2.5 : 1.5); } }
  const orb = (u, y, r, col, haloA) => { const gx = X(u), gy = Y(y); const hg = x.createRadialGradient(gx, gy, 0, gx, gy, r * sx * 6); hg.addColorStop(0, `rgba(${col},${haloA})`); hg.addColorStop(1, `rgba(${col},0)`); x.fillStyle = hg; x.fillRect(gx - r * sx * 6, gy - r * sx * 6, r * sx * 12, r * sx * 12); x.fillStyle = `rgb(${col})`; x.beginPath(); x.ellipse(gx, gy, r * sx, r * sy, 0, 0, Math.PI * 2); x.fill(); };
  if (mood === "night") orb(18, 12, 1.4, "246,240,220", 0.35);
  if (mood === "dusk") orb(-14, SHORE + 3.2, 2.6, "255,196,120", 0.6);
  if (mood === "day") orb(-40, 24, 2, "255,252,235", 0.5);
  const ridge = (col, base, amp, f, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, sh + 2); for (let px = 0; px <= W; px += 6) { const u = px / sx; const h = base + amp * (0.55 + 0.25 * Math.sin(u * f + ph) + 0.15 * Math.sin(u * f * 2.7 + ph * 3) + 0.05 * Math.sin(u * f * 7.3)); x.lineTo(px, Y(SHORE + h)); } x.lineTo(W, sh + 2); x.fill(); };
  ridge(m.far, 3, 7, 0.035, 1.2); ridge(m.near, 0.6, 3.2, 0.06, 4.1);
  // the far shore: a town of white houses and towers, lit windows after dark
  for (let u = -110; u < 120; u += rnd() * 1.2 + 0.35) {
    const dense = Math.exp(-(((u - 8) / 55) ** 2)), hgt = (0.6 + rnd() * 2.2) * (0.4 + dense * 1.6), w = 0.5 + rnd() * 1.1;
    if (rnd() > 0.25 + dense) continue;
    x.fillStyle = pick(m.town); x.fillRect(X(u), Y(SHORE + hgt), w * sx, hgt * sy + 2);
    if (m.lights) for (let k = 0; k < hgt * 2; k++) if (rnd() < 0.55 * m.lights) { x.fillStyle = rnd() < 0.8 ? "#ffd58a" : "#fff2cf"; x.fillRect(X(u + rnd() * w), Y(SHORE + rnd() * hgt), 2, 2); }
  }
  // a lighthouse on the headland
  x.fillStyle = mood === "day" ? "#f2efe8" : "#2a2a38"; x.fillRect(X(-70), Y(SHORE + 6.5), 0.5 * sx, 4 * sy); x.fillStyle = mood === "day" ? "#b23a2a" : "#ffe8a0"; x.fillRect(X(-70) - 2, Y(SHORE + 7), 0.5 * sx + 4, 0.6 * sy);
  // the water, with the town and the moon or sun laid across it
  g = x.createLinearGradient(0, sh, 0, H); g.addColorStop(0, m.sea[0]); g.addColorStop(1, m.sea[1]); x.fillStyle = g; x.fillRect(0, sh, W, H - sh);
  x.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 500; i++) x.fillRect(rnd() * W, sh + Math.pow(rnd(), 1.6) * (H - sh), rnd() * 20 + 4, 1);
  if (m.lights) for (let i = 0; i < 260; i++) { const u = rnd() * 220 - 105; if (rnd() > Math.exp(-(((u - 8) / 55) ** 2))) continue; x.fillStyle = `rgba(255,210,140,${0.12 + rnd() * 0.25 * m.lights})`; x.fillRect(X(u), sh + 2 + rnd() * 30, 2, 3 + rnd() * 40); }
  const glint = mood === "night" ? [18, "246,240,220"] : mood === "dusk" ? [-14, "255,190,120"] : [-40, "255,255,240"];
  for (let i = 0; i < 160; i++) { const d = rnd(); x.fillStyle = `rgba(${glint[1]},${0.35 * (1 - d)})`; x.fillRect(X(glint[0]) + (rnd() - 0.5) * (20 + d * 160), sh + d * (H - sh) * 0.8, 6 + rnd() * 18, 2); }
  // boats: white sails by day, riding lights at night
  for (let i = 0; i < 9; i++) {
    const u = -60 + rnd() * 130, y = SHORE - 1.5 - rnd() * 9, s = 0.6 + (SHORE - y) * 0.12;
    if (mood === "day") { x.fillStyle = "#f8f6f0"; x.beginPath(); x.moveTo(X(u), Y(y)); x.lineTo(X(u), Y(y + 2.2 * s)); x.lineTo(X(u + 1.2 * s), Y(y)); x.fill(); x.fillStyle = "#3a3a44"; x.fillRect(X(u - 0.6 * s), Y(y), 2 * s * sx, 0.3 * s * sy); }
    else { x.fillStyle = "#ffe2a0"; x.fillRect(X(u), Y(y + 0.6 * s), 3, 3); x.fillStyle = "rgba(255,226,160,.25)"; x.fillRect(X(u), Y(y), 2, 18); x.fillStyle = mood === "dusk" ? "#2a2436" : "#0c1020"; x.fillRect(X(u - 0.6 * s), Y(y + 0.2 * s), 1.6 * s * sx, 0.35 * s * sy); }
  }
  viewTex.needsUpdate = true;
  sea.material.color.setHex(m.seaHex);
  VENUES.fine && (VENUES.fine.bg = m.bg);
  if (V && V.id === "fine") scene.background.setHex(m.bg);
  showView();
}

// Gemini's photographs of the view (art/views/web), laid over the painted harbour once they load.
// "harbour" follows the hour (golden hour by day and dusk, lights on the water at night); the others are one photo each.
// hz is where the horizon sits in the photo (0 top, 1 bottom). It is set a little below the painted shore (PH_SHORE),
// so the high CCTV cameras see the town and the waterline through the glass, not only the water under the cliff.
const VIEWS_ART = new URL("../art/views/web/", import.meta.url).href;
const VIEW_SETS = {
  harbour: { day: "harbour-golden-hour", dusk: "harbour-golden-hour", night: "harbour-night", hz: 0.45 },
  cliffs: { all: "cliffs-sunset", hz: 0.4 },
  vineyard: { all: "vineyard-dusk", hz: 0.36 },
  street: { all: "old-town-rain", hz: 0.55 },
  terrace: { all: "city-terrace-winter", hz: 0.4 }
};
// the photo spans 90 degrees of a curved backdrop at its own 16:9 shape; past its edges it is mirrored and softened,
// so a camera swinging wide sees no hard edge
const PH_SHORE = SHORE - 8.5, PH_TH = 0.5 * Math.PI, PH_L = VIEW_R * PH_TH, PH_H = PH_L * 9 / 16, PH_PX = 1600, PH_PY = 900;
const PH_CW = Math.round(PH_PX * VIEW_TH / PH_TH), PH_SIDE = (PH_CW - PH_PX) / 2;
const photoCanvas = document.createElement("canvas"); photoCanvas.width = PH_CW; photoCanvas.height = PH_PY;
const photoTex = new THREE.CanvasTexture(photoCanvas); photoTex.colorSpace = THREE.SRGBColorSpace; photoTex.anisotropy = 4;
photoTex.wrapS = THREE.RepeatWrapping; photoTex.repeat.x = -1; photoTex.offset.x = 1;
const photoMesh = new THREE.Mesh(new THREE.CylinderGeometry(VIEW_R - 1, VIEW_R - 1, PH_H, 64, 1, true, Math.PI - VIEW_TH / 2, VIEW_TH), new THREE.MeshBasicMaterial({ map: photoTex, side: THREE.BackSide, toneMapped: false }));
photoMesh.visible = false; M_GROUP.add(photoMesh);
const viewImgs = {};
let viewChoice = "harbour", viewShown = "", viewCols = null;
function photoCols() { const [seaHex, bg] = viewCols; sea.material.color.setHex(seaHex); VENUES.fine && (VENUES.fine.bg = bg); if (V && V.id === "fine") scene.background.setHex(bg); }
function viewImg(name, then) {
  let im = viewImgs[name];
  if (!im) { im = viewImgs[name] = new Image(); im.decoding = "async"; im.src = VIEWS_ART + name + ".jpg"; im.onerror = () => { im.bad = true; }; }
  if (im.complete && im.naturalWidth) return then(im);
  if (!im.bad) im.addEventListener("load", () => then(im), { once: true });
}
const avg = (x, y0, h) => { const d = x.getImageData(PH_SIDE, y0, PH_PX, h).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n); };
function showView() {
  const set = VIEW_SETS[viewChoice] || VIEW_SETS.harbour, name = set[viewMood] || set.all;
  if (name === viewShown) { if (viewCols) photoCols(); return; } // paintView reset the colours for its own sky
  viewImg(name, im => {
    const now = VIEW_SETS[viewChoice] || VIEW_SETS.harbour; if ((now[viewMood] || now.all) !== name) return; // a newer choice won
    viewShown = name;
    const x = photoCanvas.getContext("2d");
    x.filter = "none"; x.drawImage(im, PH_SIDE, 0, PH_PX, PH_PY);
    // mirrored, softened and dimmed copies of the outer strips fill the backdrop on each side
    x.save(); x.filter = "blur(5px) brightness(0.82)";
    x.translate(PH_SIDE, 0); x.scale(-1, 1); x.drawImage(im, 0, 0, im.naturalWidth * PH_SIDE / PH_PX, im.naturalHeight, 0, 0, PH_SIDE, PH_PY); x.restore();
    x.save(); x.filter = "blur(5px) brightness(0.82)";
    x.translate(PH_CW, 0); x.scale(-1, 1); x.drawImage(im, im.naturalWidth * (1 - PH_SIDE / PH_PX), 0, im.naturalWidth * PH_SIDE / PH_PX, im.naturalHeight, 0, 0, PH_SIDE, PH_PY); x.restore();
    photoTex.needsUpdate = true;
    const top = PH_SHORE + set.hz * PH_H; photoMesh.position.y = top - PH_H / 2;
    sea.position.y = top - PH_H; viewCols = [avg(x, PH_PY - 6, 6), avg(x, 0, 6)]; photoCols();
    photoMesh.visible = true; viewMesh.visible = false;
  });
}
function setView(id) { if (!VIEW_SETS[id]) id = "harbour"; if (id === viewChoice) return; viewChoice = id; showView(); }
paintView("dusk");

// a ceiling seen only from below (the title's low camera); the CCTV cameras look down through it
{ const ceil = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 14.4), mat(0x2a221c, { roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.6; M_GROUP.add(ceil); }
// the terrace beyond the glass: stone, a balustrade, olive trees, lamps; the cliff falls away under it
part(MC.stone, BOX, 0, -0.1, -9.6, 0, 26, 0.2, 5);
part(MC.rock, BOX, 0, -20.2, -9.8, 0, 26, 40, 5);
part(MC.stone, BOX, 0, 1.0, -12, 0, 26, 0.12, 0.34); part(MC.stone, BOX, 0, 0.06, -12, 0, 26, 0.12, 0.34);
for (let x = -12.8; x <= 12.8; x += 0.4) part(MC.stone, DETAIL.BALUSTER, x, 0.12, -12);
for (const x of [-8.5, -3, 3, 8.5]) {
  part(MC.stone, BOX, x, 0.35, -10.3, 0, 0.9, 0.7, 0.9);
  oliveTree(x, -10.3, 1.05, 0.7);
}
for (const x of [-12, -6, 0, 6, 12]) { part(MC.black, CYL, x, 0.7, -11.6, 0, 0.06, 1.4, 0.06); part(glow(0xffe4b0), SPH, x, 1.45, -11.6, 0, 0.16, 0.2, 0.16); }

// walls: floor-to-ceiling glass on the harbour side; green panelling, brass and paintings elsewhere
const MH = 3.6;
wallGroup(MW, "back", () => {
  part(MC.stone, BOX, -1.5, 0.12, -7.1, 0, 17.2, 0.24, 0.3); part(MC.panelDark, BOX, -1.5, MH - 0.12, -7.1, 0, 17.2, 0.24, 0.3);
  for (let x = -10; x <= 7.01; x += 2.125) part(C.brass, BOX, x, MH / 2, -7.1, 0, 0.08, MH, 0.12);
  for (const x of [-9.6, -5.35, -1.1, 3.15, 6.6]) { part(MC.velvet, DETAIL.curtain(0.72, MH - 0.35, 5, 0.36), x, 0.02, -6.84); part(MC.velvet, DETAIL.curtain(0.72, MH - 0.35, 5, 0.36), x, 0.02, -6.92, Math.PI); part(C.brass, BOX, x, 1.2, -6.88, 0, 0.44, 0.05, 0.12); }
  part(C.brass, CYL, -1.5, MH - 0.32, -6.86, 0, 0.05, 17.2, 0.05, 0, Math.PI / 2);
  part(MC.panel, BOX, 8.6, MH / 2, -7.1, 0, 3.2, MH, 0.2); // the kitchen corner is solid
  for (const x of [-2.15, -1.05]) part(C.brass, BOX, x, 1.25, -7.08, 0, 0.09, 2.5, 0.14); part(C.brass, BOX, -1.6, 2.5, -7.08, 0, 1.2, 0.09, 0.14); // the doors out to the terrace
  for (const x of [-1.75, -1.45]) part(C.brass, BOX, x, 1.1, -7.0, 0, 0.03, 0.4, 0.03);
  flush(); part(MC.glass, BOX, -1.5, MH / 2, -7.1, 0, 17.2, MH - 0.48, 0.04); flush(false);
});
const panelWall = (x, z, len, alongZ) => {
  const sx = alongZ ? 0.2 : len, sz = alongZ ? len : 0.2;
  part(MC.panel, BOX, x, MH / 2, z, 0, sx, MH, sz);
  const ix = alongZ ? (x < 0 ? 0.12 : -0.12) : 0, iz = alongZ ? 0 : (z < 0 ? 0.12 : -0.12);
  part(MC.panelDark, BOX, x + ix, 0.5, z + iz, 0, alongZ ? 0.04 : len, 1.0, alongZ ? len : 0.04);
  // raised frames on the panelling above and below the rail
  const n = Math.max(1, Math.round(len / 1.55)), w = len / n - 0.24, bar = (c, y, l, h) => part(MC.panelTrim, BOX, alongZ ? x + ix * 1.02 : c, y, alongZ ? c : z + iz * 1.02, 0, alongZ ? 0.05 : l, h, alongZ ? l : 0.05);
  for (let i = 0; i < n; i++) { const c = (alongZ ? z : x) - len / 2 + (i + 0.5) * len / n; if (alongZ && c < (x > 0 ? -1.3 : 0.3)) continue; /* the kitchen's tiles and the wine wall */ for (const [y0, y1] of [[0.2, 0.86], [1.25, MH - 0.42]]) { bar(c, y0, w, 0.035); bar(c, y1, w, 0.035); for (const d of [-w / 2, w / 2]) bar(c + d, (y0 + y1) / 2, 0.035, y1 - y0); } }
  part(C.brass, BOX, x + ix * 1.2, 1.02, z + iz * 1.2, 0, alongZ ? 0.04 : len, 0.04, alongZ ? len : 0.04);
  part(C.brass, BOX, x + ix * 1.2, MH - 0.2, z + iz * 1.2, 0, alongZ ? 0.04 : len, 0.06, alongZ ? len : 0.04);
};
// the paintings: small copies of the game's own view photographs, darkened like old varnish
const canvasOf = name => { const m = mat(0x5b4a32 + canvasOf.n++, { roughness: 0.7 }); photo(m, new URL("../art/views/web/thumb-" + name + ".jpg", import.meta.url).href, 1, 1, 0xb89a78); return m; }; canvasOf.n = 0;
const paintingAt = (x, z, ry, w, h, name) => {
  part(C.brass, BOX, x, 2.45, z, ry, w + 0.16, h + 0.16, 0.06);
  part(canvasOf(name), new THREE.PlaneGeometry(1, 1), x + Math.sin(ry) * 0.052, 2.45, z + Math.cos(ry) * 0.052, ry, w, h, 1);
  part(glow(0xffe8c0), BOX, x + Math.sin(ry) * 0.12, 2.45 + h / 2 + 0.16, z + Math.cos(ry) * 0.12, ry, w * 0.6, 0.04, 0.04);
};
wallGroup(MW, "left", () => { panelWall(-10.1, 0, 14.4, true); paintingAt(-9.98, 3.7, Math.PI / 2, 1.6, 0.6, "cliffs-sunset"); });
wallGroup(MW, "right", () => { panelWall(10.1, 0, 14.4, true); paintingAt(9.98, 0.8, -Math.PI / 2, 1.4, 1.0, "vineyard-dusk"); });
wallGroup(MW, "front", () => {
  for (const [x0, x1] of [[-10.2, -2.8], [-0.4, 10.2]]) panelWall((x0 + x1) / 2, 7.1, x1 - x0, false);
  part(MC.panel, BOX, -1.6, 3.35, 7.1, 0, 2.4, 0.5, 0.2);
  for (const dx of [-0.58, 0.58]) { part(C.woodDark, BOX, -1.6 + dx, 1.55, 7.14, 0, 1.12, 3.1, 0.1); part(C.brass, BOX, -1.6 + dx * 0.15, 1.35, 7.06, 0, 0.04, 0.6, 0.04); }
  part(glow(0xffd9a0), BOX, -1.6, 3.2, 7.0, 0, 2.0, 0.12, 0.04);
  paintingAt(-6.4, 6.98, Math.PI, 2.0, 1.2, "old-town-rain"); paintingAt(3.2, 6.98, Math.PI, 1.6, 1.0, "vineyard-dusk");
});

// the cellar wall: back-lit glass case of bottles on the left wall
part(MC.wine, BOX, -10.0, 1.6, -3.5, 0, 0.04, 2.9, 5.6);
part(C.brass, BOX, -9.95, 0.12, -3.5, 0, 0.3, 0.24, 5.9); part(C.brass, BOX, -9.95, 3.1, -3.5, 0, 0.3, 0.1, 5.9);
for (let z = -6.3; z <= -0.6; z += 0.95) part(C.brass, BOX, -9.88, 1.6, z, 0, 0.12, 2.9, 0.05);
for (let y = 0.55; y <= 2.8; y += 0.45) part(MC.panelDark, BOX, -9.92, y - 0.17, -3.5, 0, 0.2, 0.03, 5.6);
{
  const spots = [];
  for (let y = 0.55; y <= 2.8; y += 0.45) for (let z = -6.2; z <= -0.8; z += 0.105) if (Math.random() < 0.92) spots.push([-10.0, y - 0.115, z, pick([0, 0, 0, 1, 1, 2, 4]), true]); // lying down, necks to the room
  M_GROUP.add(PROPS.bottles(spots));
}
// the bar: onyx lit from inside, marble top, velvet stools, a mirrored back bar
const MBX = -8.2;
part(MC.onyx, BOX, MBX, 0.55, 3.7, 0, 0.6, 1.0, 5);
part(MC.stone, BOX, MBX + 0.05, 1.1, 3.7, 0, 0.85, 0.08, 5.2);
part(C.brass, BOX, MBX + 0.36, 0.12, 3.7, 0, 0.05, 0.05, 5);
part(MC.panelDark, BOX, -9.85, 0.55, 3.7, 0, 0.45, 1.1, 5);
part(MC.wine, BOX, -9.97, 1.85, 3.7, 0, 0.04, 1.3, 4.6);
for (let k = 0; k < 2; k++) part(C.brass, BOX, -9.85, 1.4 + k * 0.6, 3.7, 0, 0.36, 0.03, 4.8);
{
  const spots = []; for (let k = 0; k < 2; k++) for (let z = 1.5; z <= 5.9; z += 0.13) if (Math.random() < 0.85) spots.push([-9.85 + rand(-0.05, 0.05), 1.417 + k * 0.6, z, k ? pick([0, 1, 2, 4]) : pick([3, 3, 2, 4])]);
  M_GROUP.add(PROPS.bottles(spots));
  const row = []; for (let z = 1.5; z <= 5.9; z += 0.12) row.push([-9.8, 1.1, z]); for (const z of [2.45, 2.57, 2.69, 5.05, 5.17]) row.push([MBX - 0.12, 1.142, z]);
  M_GROUP.add(PROPS.glassRow(row));
}
for (const z of [1.8, 3.1, 4.4, 5.7]) { part(C.brass, CYL, MBX + 0.8, 0.35, z, 0, 0.05, 0.7, 0.05); part(MC.velvet, ROUND, MBX + 0.8, 0.74, z, 0, 0.44, 0.12, 0.44); }

// the open kitchen in the back right corner: a steel pass under four heat lamps with plates waiting, the range with pans on the go,
// copper pans hung on a rail, a hood with a light strip under it. The range stops short of the side counter, so no worktops overlap.
const KX = 7.2;
part(MC.panelDark, BOX, KX, 0.5, -4.1, 0, 0.6, 1.0, 5.2);
part(C.steel, BOX, KX, 1.04, -4.1, 0, 0.75, 0.08, 5.3);
const kFloor = mat(0x2a2a2a, { roughness: 0.9 }); photo(kFloor, KART + "rubber-mat.jpg", 1.5, 1.5, 0xffffff);
part(kFloor, BOX, 8.65, 0.006, -4.1, 0, 2.9, 0.01, 6.0);
part(C.steel, BOX, 9.55, 0.45, -4.4, 0, 0.9, 0.9, 4.8);
part(MC.black, BOX, 9.55, 0.92, -4.4, 0, 0.92, 0.04, 4.8);
const hoodM = mat(0x8a8a88, { roughness: 0.35, metalness: 0.7 }); photo(hoodM, KART + "steel-hood.jpg", 1, 1, 0xffffff);
part(hoodM, BOX, 9.6, 2.8, -4.1, 0, 1.1, 0.5, 5.4);
part(glow(0xfff0d6), BOX, 9.5, 2.546, -4.4, 0, 0.36, 0.01, 4.4); // the light strip under the hood
part(C.steel, BOX, 8.79, 0.45, -1.6, 0, 2.36, 0.9, 0.6); part(C.steel, BOX, 8.79, 0.92, -1.6, 0, 2.36, 0.04, 0.62);
const tileWall = mat(0xf2efe8, { roughness: 0.3 }); photo(tileWall, KART + "kitchen-tile-white.jpg", 1, 1, 0xf3e9da);
part(tileWall, BOX, 10.0, 1.8, -4.1, 0, 0.04, 2.0, 6.0);
// pans: lathed with a real rim and an inside, so they read as pans and not discs; the handles point at the cook
const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const PAN = lathe([[0.001, 0], [0.118, 0], [0.132, 0.01], [0.14, 0.058], [0.133, 0.058], [0.125, 0.014], [0.112, 0.006], [0.001, 0.006]]);
const POT = lathe([[0.001, 0], [0.138, 0], [0.145, 0.012], [0.145, 0.25], [0.152, 0.258], [0.137, 0.258], [0.137, 0.012], [0.001, 0.012]]);
const panSteel = mat(0xc9c6c0, { roughness: 0.28, metalness: 0.85, side: THREE.DoubleSide }), panCopper = mat(0xc0703f, { roughness: 0.3, metalness: 0.85, side: THREE.DoubleSide });
const iron = mat(0x141414, { roughness: 0.6, metalness: 0.4 }), flame = glow(0x3f7dff);
const RING = new THREE.TorusGeometry(0.11, 0.007, 5, 24).rotateX(Math.PI / 2);
const food = {
  sugo: mat(0x9a2414, { roughness: 0.32 }), prawn: mat(0xe57a48, { roughness: 0.45 }), herb: mat(0x3d6a26, { roughness: 0.7 }),
  risotto: mat(0xe2cf98, { roughness: 0.6 }), grain: mat(0xf0e2bc, { roughness: 0.6 }), broth: mat(0xa8721e, { roughness: 0.15 }),
  fish: mat(0xc98a46, { roughness: 0.5 }), sear: mat(0x7a4420, { roughness: 0.55 }), lemon: mat(0xf0cf4a, { roughness: 0.5 }),
  shell: mat(0xd8c9ae, { roughness: 0.55 }), oil: mat(0xb9962e, { roughness: 0.12 })
};
const PRAWN = new THREE.TorusGeometry(0.026, 0.011, 6, 10, Math.PI * 1.35).rotateX(Math.PI / 2), SHELL = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const RANGE_X = 9.45, PAN_Y = 0.956, stove = [];
for (const z of [-6.2, -5.4, -4.6, -3.8, -3.0, -2.2]) {
  part(iron, BOX, RANGE_X, 0.947, z, 0, 0.34, 0.014, 0.018); part(iron, BOX, RANGE_X, 0.947, z, 0, 0.018, 0.014, 0.34);
  part(flame, RING, RANGE_X, 0.944, z, 0, 1.12, 1, 1.12);
}
const pan = (z, m, handle = C.steel) => { part(m, PAN, RANGE_X, PAN_Y, z); part(handle, BOX, RANGE_X - 0.27, PAN_Y + 0.05, z, 0, 0.27, 0.016, 0.024, 0, -0.16); stove.push(new THREE.Vector3(RANGE_X, PAN_Y + 0.03, z)); };
const sauce = (z, m, y = PAN_Y + 0.013) => part(m, ROUND, RANGE_X, y, z, 0, 0.245, 0.012, 0.245);
const bits = (z, m, geo, n, s, y, r = 0.08) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rand(-0.3, 0.3), d = rand(0.02, r); part(m, geo, RANGE_X + Math.cos(a) * d, y, z + Math.sin(a) * d, rand(0, 6.3), s[0], s[1], s[2]); } };
// tomato sugo with prawns in copper
pan(-6.2, panCopper, C.brass); sauce(-6.2, food.sugo); bits(-6.2, food.prawn, PRAWN, 6, [1, 1, 1], PAN_Y + 0.024); bits(-6.2, food.herb, SPH, 7, [0.012, 0.006, 0.012], PAN_Y + 0.022);
// a stockpot of broth with a ladle in it
part(panSteel, POT, RANGE_X, PAN_Y, -5.4); part(food.broth, ROUND, RANGE_X, PAN_Y + 0.2, -5.4, 0, 0.27, 0.01, 0.27);
part(C.steel, CYL, RANGE_X - 0.06, PAN_Y + 0.33, -5.4, 0, 0.012, 0.3, 0.012, 0, 0.35); stove.push(new THREE.Vector3(RANGE_X, PAN_Y + 0.22, -5.4));
// risotto, with rice and parsley through it
pan(-4.6, panSteel); sauce(-4.6, food.risotto, PAN_Y + 0.016); bits(-4.6, food.grain, SPH, 26, [0.012, 0.008, 0.012], PAN_Y + 0.024, 0.1); bits(-4.6, food.herb, SPH, 8, [0.01, 0.005, 0.01], PAN_Y + 0.026);
// -3.8 is left free, its flame showing
// fish fillets searing in butter, a lemon cheek
pan(-3.0, panSteel); sauce(-3.0, food.oil, PAN_Y + 0.009);
for (const [dz, ry] of [[-0.045, 0.3], [0.05, -0.2]]) { part(food.fish, BOX, RANGE_X, PAN_Y + 0.022, -3.0 + dz, ry, 0.15, 0.024, 0.065); part(food.sear, BOX, RANGE_X, PAN_Y + 0.0345, -3.0 + dz, ry, 0.13, 0.002, 0.05); }
part(food.lemon, SHELL, RANGE_X + 0.07, PAN_Y + 0.012, -2.93, 0, 0.03, 0.022, 0.024);
// clams opening in white wine
pan(-2.2, panCopper, C.brass); sauce(-2.2, food.oil, PAN_Y + 0.009); bits(-2.2, food.shell, SHELL, 14, [0.022, 0.012, 0.018], PAN_Y + 0.016, 0.095); bits(-2.2, food.herb, SPH, 6, [0.01, 0.005, 0.01], PAN_Y + 0.03);
// the rail on the tiles that the copper pans hang from (js/props3d.js)
part(C.steel, CYL, 9.93, 2.36, -4.3, 0, 0.02, 4.4, 0.02, Math.PI / 2);
// heat lamps over the pass: an enamel dome lit inside, a bright bulb, a soft cone of light and a real spotlight on the plates
const domeIn = new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.BackSide }), domeOut = mat(0x1e2b24, { roughness: 0.4, metalness: 0.35 });
const shaftTex = canvasTex(64, (x, n) => { const g = x.createLinearGradient(0, 0, 0, n); g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.3, "rgba(255,255,255,.14)"); g.addColorStop(0.75, "rgba(255,255,255,.03)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, n, n); });
shaftTex.wrapS = shaftTex.wrapT = THREE.ClampToEdgeWrapping;
const shaft = new THREE.MeshBasicMaterial({ color: 0xffc27a, map: shaftTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const SHAFT = new THREE.ConeGeometry(0.36, 0.8, 24, 1, true);
for (const z of [-6.1, -4.8, -3.5, -2.2]) {
  part(cord, CYL, KX, 2.78, z, 0, 0.016, 1.64, 0.016);
  part(domeOut, DOME, KX, 1.93, z, 0, 0.17, 0.13, 0.17); part(domeIn, DOME, KX, 1.93, z, 0, 0.165, 0.125, 0.165);
  part(C.brass, CYL, KX, 2.065, z, 0, 0.05, 0.03, 0.05);
  part(glow(0xfff3d8), SPH, KX, 1.95, z, 0, 0.07, 0.06, 0.07);
  part(shaft, SHAFT, KX, 1.52, z);
  const s = new THREE.SpotLight(0xffc887, 5, 4.5, 0.62, 0.8, 1.5); s.position.set(KX, 1.9, z); s.target.position.set(KX + 0.15, 1.0, z);
  if (z === -4.8 || z === -3.5) { s.castShadow = true; s.shadow.mapSize.set(512, 512); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; s.shadow.radius = 4; }
  M_GROUP.add(s, s.target);
}
{ const s = new THREE.SpotLight(0xfff0dc, 4, 4, 1.05, 0.9, 1.4); s.position.set(9.5, 2.5, -4.4); s.target.position.set(9.5, 0.9, -4.4); M_GROUP.add(s, s.target); } // under the hood, on the pans
// plates waiting at the pass, from Il Margine's menu: no pizza
const passFood = new THREE.Group(); M_GROUP.add(passFood);
[["agnolotti", -6.0], ["prawn-linguine", -5.3], ["market-fish", -4.55], ["steak", -3.8], ["carbonara", -3.05], ["tiramisu", -2.35]].forEach(([d, z], i) => {
  const m = PROPS.dish(d); m.position.set(KX + (i % 2 ? 0.08 : -0.08), 1.082, z); passFood.add(m);
});

// the private room: a finished wall to the dining room (panelled below, glazed above in brass, a doorway with an architrave),
// a solid panelled wall to the kitchen side with a painting, one round table for eight and its own chandelier.
// The cameras that look into it cut the dining-room side away, as they do the outer walls.
flush();
wallGroup(MW, "privL", () => {
  const X = 5.2, segs = [[2.6, 3.0], [4.15, 7.1]], dz0 = 3.0, dz1 = 4.15;
  for (const [z0, z1] of segs) {
    const L = z1 - z0, zc = (z0 + z1) / 2;
    part(MC.panelDark, BOX, X, 0.5, zc, 0, 0.16, 1.0, L); part(C.brass, BOX, X, 1.02, zc, 0, 0.2, 0.04, L);
    part(MC.panel, BOX, X, (2.7 + MH) / 2, zc, 0, 0.16, MH - 2.7, L); part(C.brass, BOX, X, 2.7, zc, 0, 0.2, 0.05, L);
    for (let z = z0; z <= z1 + 0.01; z += L / Math.max(1, Math.round(L / 0.75))) part(C.brass, BOX, X, 1.86, z, 0, 0.07, 1.68, 0.07);
  }
  for (const z of [dz0, dz1]) part(MC.panelDark, BOX, X, 1.25, z, 0, 0.22, 2.5, 0.12); // the architrave round the doorway
  part(MC.panel, BOX, X, (2.5 + MH) / 2, (dz0 + dz1) / 2, 0, 0.16, MH - 2.5, dz1 - dz0); part(MC.panelDark, BOX, X, 2.52, (dz0 + dz1) / 2, 0, 0.24, 0.1, dz1 - dz0 + 0.24);
  part(C.brass, BOX, X, MH - 0.08, 4.85, 0, 0.22, 0.08, 4.5); part(MC.panelDark, BOX, X, 0.06, 4.85, 0, 0.2, 0.12, 4.5);
  flush(); for (const [z0, z1] of segs) part(MC.glass, BOX, X, 1.86, (z0 + z1) / 2, 0, 0.03, 1.66, z1 - z0); flush(false);
});
wallGroup(MW, "privB", () => {
  panelWall(7.65, 2.6, 4.9, false);
  paintingAt(7.65, 2.72, 0, 1.5, 0.8, "harbour-golden-hour");
});

// the piano, played through service: a concert grand in gloss black, lid up on its prop, the bench before the keys.
// The pianist faces +z, so the bass (and the straight spine) is on +x and the curved bentside sweeps round to the treble at -x.
const PIX = -5.4, PIZ = 5.3;
{
  const gloss = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.25, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.45 });
  const shape = new THREE.Shape(); // the case in plan: x across, y along the piano (becomes z)
  shape.moveTo(-0.74, -0.85); shape.lineTo(0.74, -0.85); shape.lineTo(0.74, 0.86);
  shape.quadraticCurveTo(0.74, 1.08, 0.5, 1.08); shape.bezierCurveTo(0.12, 1.08, -0.02, 0.3, -0.74, -0.28); shape.lineTo(-0.74, -0.85);
  const flat = (geo, y) => geo.rotateX(Math.PI / 2).translate(0, y, 0); // shape's y runs along z; extrusion runs down from y
  const ext = (sh, d, bevel) => mergeVertices(new THREE.ExtrudeGeometry(sh, { depth: d, curveSegments: 28, bevelEnabled: bevel, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 })); // indexed, to merge with the boxes
  part(gloss, flat(ext(shape, 0.27, true), 1.0), PIX, 0, PIZ); // the rim, 0.72 to 1.0 m
  // inside, seen with the lid up: a spruce soundboard and the gilt iron frame strung across it
  const strings = canvasTex(256, (x, n) => { x.fillStyle = grey(235); x.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 3) { x.fillStyle = grey(150, 0.8); x.fillRect(i, 0, 1, n); } for (let i = 0; i < 6; i++) { x.fillStyle = grey(70); x.beginPath(); x.arc(rand(20, n - 20), rand(20, n - 20), rand(6, 14), 0, 7); x.fill(); } });
  const inner = new THREE.Shape(shape.getPoints(40).map(v => new THREE.Vector2(v.x * 0.94, v.y * 0.95 + 0.02)));
  part(mat(0xc9a066, { map: TEX.wood, roughness: 0.5 }), flat(new THREE.ShapeGeometry(inner), 0.94), PIX, 0, PIZ);
  const harp = new THREE.Shape(shape.getPoints(40).map(v => new THREE.Vector2(v.x * 0.8 + 0.05, v.y * 0.82 + 0.06)));
  part(mat(0xb8913c, { map: strings, roughness: 0.35, metalness: 0.75 }), flat(new THREE.ShapeGeometry(harp), 0.955), PIX, 0, PIZ);
  // the lid, hinged along the spine and propped about 35 degrees, with its stick
  part(gloss, flat(ext(shape, 0.022, false), 0.022).translate(-0.74, 0, 0), PIX + 0.74, 1.0, PIZ, 0, 1, 1, 1, 0, -0.6);
  part(C.brass, CYL, PIX - 0.34, 1.33, PIZ + 0.15, 0, 0.022, 0.7, 0.022, 0, -0.3);
  // the keyboard: key bed, 52 ivories marked off, 36 sharps, the cheek blocks, the fallboard and a music desk with a score
  const ivories = canvasTex(512, (x, n) => { x.fillStyle = grey(248); x.fillRect(0, 0, n, n); for (let i = 0; i <= 52; i++) { x.fillStyle = grey(120); x.fillRect(Math.round(i * n / 52), 0, 2, n); } });
  ivories.repeat.set(1, 1);
  part(gloss, BOX, PIX, 0.68, PIZ - 0.94, 0, 1.48, 0.07, 0.2);
  part(mat(0xf4efe4, { map: ivories, roughness: 0.3 }), BOX, PIX, 0.725, PIZ - 0.95, 0, 1.3, 0.022, 0.15);
  const kw = 1.3 / 52, sharpM = mat(0x0f0f11, { roughness: 0.25 });
  for (let i = 0; i < 51; i++) { const n = (i + 5) % 7; if (n === 2 || n === 6) continue; part(sharpM, BOX, PIX - 0.65 + (i + 1) * kw, 0.743, PIZ - 0.92, 0, kw * 0.55, 0.016, 0.09); }
  for (const dx of [-0.71, 0.71]) part(gloss, BOX, PIX + dx, 0.75, PIZ - 0.94, 0, 0.06, 0.08, 0.2);
  part(gloss, BOX, PIX, 0.8, PIZ - 0.86, 0, 1.36, 0.1, 0.05);
  part(gloss, BOX, PIX, 1.1, PIZ - 0.62, 0, 0.72, 0.24, 0.015, 0.28);
  part(mat(0xf2ede0, { roughness: 0.9 }), BOX, PIX, 1.11, PIZ - 0.635, 0, 0.42, 0.2, 0.004, 0.28);
  // three turned legs on brass castors, and the pedal lyre
  for (const [dx, dz] of [[-0.6, -0.68], [0.6, -0.68], [0.42, 0.9]]) {
    part(gloss, BOX, PIX + dx, 0.69, PIZ + dz, 0, 0.16, 0.06, 0.16);
    part(gloss, new THREE.CylinderGeometry(0.06, 0.042, 1, 16), PIX + dx, 0.38, PIZ + dz, 0, 1, 0.6, 1);
    part(C.brass, SPH, PIX + dx, 0.045, PIZ + dz, 0, 0.08, 0.07, 0.08);
  }
  for (const dx of [-0.06, 0.06]) part(gloss, BOX, PIX + dx, 0.38, PIZ - 0.66, 0, 0.025, 0.62, 0.04);
  part(gloss, BOX, PIX, 0.07, PIZ - 0.68, 0, 0.3, 0.06, 0.12);
  for (const dx of [-0.07, 0, 0.07]) part(C.brass, BOX, PIX + dx, 0.08, PIZ - 0.77, 0, 0.03, 0.012, 0.09);
  // the bench: gloss frame, buttoned black leather top, four tapered legs
  part(gloss, BOX, PIX, 0.47, PIZ - 1.42, 0, 0.82, 0.06, 0.36);
  part(mat(0x141416, { roughness: 0.55 }), BOX, PIX, 0.515, PIZ - 1.42, 0, 0.78, 0.04, 0.33);
  for (const [dx, dz] of [[-0.36, -0.14], [0.36, -0.14], [-0.36, 0.14], [0.36, 0.14]]) part(gloss, new THREE.CylinderGeometry(0.025, 0.018, 1, 10), PIX + dx, 0.22, PIZ - 1.42 + dz, 0, 1, 0.44, 1);
}

// host stand, plants
part(C.woodDark, BOX, 0.4, 0.55, 6.3, 0, 0.6, 1.1, 0.45); part(C.brass, BOX, 0.4, 1.12, 6.3, 0, 0.66, 0.04, 0.5);
part(glow(0xffe0a8), SPH, 0.55, 1.25, 6.3, 0, 0.12, 0.16, 0.12);
const potM = mat(0x1a1a1c, { roughness: 0.4, metalness: 0.4 });
for (const [x, z, s] of [[-9.4, 6.4, 1.3], [4.6, 6.5, 1.1], [-9.4, -0.1, 1.1]]) pottedTree(x, z, s, "ficus", potM);

// tables: round, cloths to the floor, velvet chairs on brass legs, a candle and a posy each
function vchair(x, z, ry) {
  part(MC.velvet, BOX, x, 0.47, z, ry, 0.5, 0.1, 0.5);
  part(MC.velvet, DETAIL.CHAIR_BACK, x - Math.sin(ry) * 0.23, 0.48, z - Math.cos(ry) * 0.23, ry);
  for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) part(C.brass, CYL, x + a, 0.21, z + b, 0, 0.035, 0.42, 0.035);
}
const vases = []; // where the posies stand; the vases come with the props
function roundTable(tx, tz, n, r) {
  const t = { x: tx, z: tz, seats: [], party: [], state: "empty", timer: rand(0, 10), plates: new THREE.Group(), reach: 0.505 };
  part(C.cloth, ROUND, tx, 0.76, tz, 0, r * 2, 0.04, r * 2);
  part(C.cloth, DETAIL.drape(r, r, true, 0.77, 0.02, 0.05), tx, 0, tz);
  const d = r + 0.32;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (n === 2 ? 0 : Math.PI / n); t.seats.push(seatAt(tx + Math.sin(a) * d, tz + Math.cos(a) * d, tx, tz)); }
  t.seats.forEach(s => vchair(s.x, s.z, s.ry));
  candle(tx - 0.1, tz); PROPS.posy(part, tx + 0.09, 0.78, tz); vases.push([tx + 0.09, 0.78, tz]);
  M_GROUP.add(t.plates); tables.push(t);
  return t;
}
// the terrace: marble bistro tables on iron, iron chairs, out in the air over the harbour
const ironM = mat(0x1c1b1a, { roughness: 0.5, metalness: 0.5 });
function bistro(tb) {
  const tx = tb.X, tz = tb.Z, t = newTable(tb, tx, tz, { reach: 0.4 });
  part(ironM, CYL, tx, 0.37, tz, 0, 0.06, 0.74, 0.06); part(ironM, CYL, tx, 0.02, tz, 0, 0.45, 0.04, 0.45); part(C.marble, ROUND, tx, 0.75, tz, 0, 0.78, 0.03, 0.78);
  t.seats = [seatAt(tx - 0.62, tz, tx, tz), seatAt(tx + 0.62, tz, tx, tz)];
  for (const s of t.seats) { part(ironM, BOX, s.x, 0.45, s.z, s.ry, 0.42, 0.04, 0.42); part(ironM, BOX, s.x - Math.sin(s.ry) * 0.2, 0.72, s.z - Math.cos(s.ry) * 0.2, s.ry, 0.42, 0.5, 0.03); for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) part(ironM, CYL, s.x + a, 0.22, s.z + b, 0, 0.03, 0.44, 0.03); }
  candle(tx, tz); M_GROUP.add(t.plates); tables.push(t);
}
let privT = null;
for (const tb of PLAN_OF("fine")) {
  if (tb.room === "bar") { const t = newTable(tb, MBX, tb.Z, { top: 1.145, reach: 0.51 }); t.seats = [-0.65, 0.65].map(dz => ({ x: MBX + 0.8, z: tb.Z + dz, ry: -Math.PI / 2, y: -0.05, taken: null })); M_GROUP.add(t.plates); tables.push(t); continue; }
  if (tb.room === "terrace") { bistro(tb); continue; }
  const t = roundTable(tb.X, tb.Z, tb.seats, tb.W / 2); t.id = tb.id; t.room = tb.room; t.key = "";
  if (tb.room === "private") privT = t;
}
flush();

margine(M_GROUP, MW, { MBX, PIX, PIZ }); margineKitchen(M_GROUP, { KX }); terrace(M_GROUP); DETAIL.finishKits();

// chandeliers: brass rings of candle bulbs and crystal drops, each with a light
{
  const ring = new THREE.TorusGeometry(0.5, 0.025, 6, 28).rotateX(Math.PI / 2), drop = new THREE.OctahedronGeometry(0.05);
  const crystal = mat(0xffffff, { roughness: 0.05, metalness: 0.2, emissive: 0x6a5a40 });
  const chand = (x, z, s = 1) => {
    part(cord, CYL, x, (MH + 2.9) / 2, z, 0, 0.02, MH - 2.9, 0.02);
    part(C.brass, ring, x, 2.75, z, 0, s, 1, s); part(C.brass, ring, x, 2.55, z, 0, s * 0.6, 1, s * 0.6);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; part(glow(0xfff0c8), SPH, x + Math.sin(a) * 0.5 * s, 2.82, z + Math.cos(a) * 0.5 * s, 0, 0.06, 0.09, 0.06); part(crystal, drop, x + Math.sin(a + 0.3) * 0.45 * s, 2.6, z + Math.cos(a + 0.3) * 0.45 * s, 0, 1, 1.6, 1); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; part(crystal, drop, x + Math.sin(a) * 0.28 * s, 2.38, z + Math.cos(a) * 0.28 * s, 0, 0.8, 1.4, 0.8); }
    const l = new THREE.PointLight(0xffd8a0, 9, 8, 1.6); l.position.set(x, 2.5, z); M_GROUP.add(l);
  };
  for (const [x, z] of [[-4.8, -3.4], [1.6, -3.4], [-4.8, 2.2], [1.6, 2.2]]) chand(x, z);
  chand(7.6, 4.8, 0.8);
  const kl = new THREE.PointLight(0xfff0dc, 3.5, 7, 1.6); kl.position.set(8.4, 2.4, -4.1); // a soft fill; the heat lamps and the hood light do the rest M_GROUP.add(kl);
  const bl = new THREE.PointLight(0xffc890, 6, 6, 1.6); bl.position.set(-8.4, 2.2, 3.7); M_GROUP.add(bl);
  const wl = new THREE.PointLight(0xffd6a0, 5, 5, 1.8); wl.position.set(-9, 1.8, -3.5); M_GROUP.add(wl);
  flush();
}

// the people of Il Margine: waiters in black tie, three chefs, a bartender, a pianist
AX = [-4.8, -1.6, 1.6, 4.7]; AZ = [-8.3, -6.2, -3.4, -0.6, 2.2, 5.4]; // -8.3 is out on the terrace, through the doors at x -1.6
DOOR = { x: -1.6, z: 7.8 }; PASS = { x: 6.5, z: -4.1 };
for (let i = 0; i < 3; i++) { const w = person("butler"); const h = { x: 6.5, z: -5.3 + i * 1.2, ry: -Math.PI / 2 }; w.g.position.set(h.x, 0, h.z); w.g.rotation.y = h.ry; w.home = h; w.job = null; waiters.push(w); }
// two plate up at the pass, facing the room; one cooks at the range, facing the pans
for (const [x, z, ry, style] of [[7.8, -5.2, -Math.PI / 2], [7.8, -3.0, -Math.PI / 2], [8.85, -4.6, Math.PI / 2, "stir"]]) {
  const c = person("chef"); c.g.position.set(x, 0, z); c.g.rotation.y = ry; c.home = { x, z, ry }; c.axis = "z"; c.sway = style ? 1.6 : 0.6; c.style = style; chefs.push(c);
}
bartender = person("butler", "barfine"); bartender.home = { x: -9.25, z: 3.7, ry: Math.PI / 2 }; bartender.g.position.set(-9.25, 0, 3.7); bartender.g.rotation.y = Math.PI / 2; bartender.axis = "z"; bartender.sway = 1.8;
// smokers: now and then a guest steps out through the terrace doors to the rail for a cigarette, then goes back in
const cigM = mat(0xf4f0e6, { roughness: 0.6 }), emberM = new THREE.MeshBasicMaterial({ color: 0xff7a30 });
const smokers = [[4.6, -11.55], [5.3, -11.6]].map(([x, z], i) => {
  const p = person("guest"), cig = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 5).rotateX(Math.PI / 2), cigM), tip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 5, 4), emberM);
  cig.position.set(0, -0.62, 0.06); tip.position.set(0, -0.62, 0.105); p.armR.add(cig, tip);
  p.g.visible = false; p.spot = { x, z }; p.st = "off"; p.timer = 8 + i * 25; return p;
});
const pianist = person("butler", "pianist"); sit(pianist, { x: PIX, z: PIZ - 1.4, ry: 0, y: -0.36 });
pack("fine", M_GROUP, MW, { meal: makeMeal(privT, 7, M_GROUP), pianist, smokers, passFood, stove, bg: MOODS.dusk.bg });
target = P_GROUP;

/* ---------- cameras: CCTV boxes on the walls, a slow orbit for the title. A wall between a camera and the room is cut away ---------- */
await breathe();
const closer = (w, look, k, width) => { const d = w.pos.map((v, i) => v - w.look[i]); return { pos: look.map((v, i) => v + d[i] * k), look, width }; };
const P_PASS = { pos: [5, 10.5, 8.5], look: [-0.6, 0.8, -5.4], width: 14 }, P_BAR = { pos: [4, 11, 9], look: [-7.2, 0.6, -0.8], width: 13 };
VENUES.pizza.cams = {
  top: { pos: [0, 60, 0.6], look: [0, 0, 0.5], width: 26, fov: 30 },
  dining: { pos: [15, 18, 21], look: [0.5, 0, 0.2], width: 22 },
  dining2: { pos: [-13, 17, -19], look: [1, 0, 1.2], width: 22 },
  bar: P_BAR, kitchen: P_PASS,
  long: { pos: [LX + 9, 8.5, 9], look: [LX - 0.6, 0.6, -0.8], width: 10.5 },
  oven: closer(P_PASS, [OX, 0.9, OZ + 0.6], 0.62, 8),
  cellar: closer(P_BAR, [-8.6, 1.2, -1], 0.7, 8),
  street: { pos: [9.4, 3.3, 9.2], look: [-3, 1.4, 13.2], width: 3, fov: 55, keep: ["front", "upper", "out", "street"] }, // stands outside the door, so the front wall stays
  hero: { orbit: { c: [0, 0.4, 0], r: 30, h: 17, a0: 0.6, speed: 0.035 }, width: 24 },
  title: { orbit: { c: [OX + 1.5, 1.0, OZ + 1.2], r: 7, h: 3.0, a0: 0.5, swing: 0.55, speed: 0.07 }, width: 7, fov: 48 }
};
VENUES.fine.cams = {
  top: { pos: [0, 60, -1.4], look: [0, 0, -1.5], width: 26, fov: 30 },
  dining: { pos: [7, 6.5, 22], look: [-0.5, 1.4, -4], width: 19 },
  dining2: { pos: [-5, 9, -24], look: [0.5, 0.6, 1.5], width: 20 },
  bar: { pos: [3, 7, 14], look: [-8.3, 0.9, 3.7], width: 9 },
  private: { pos: [-1, 7.5, 13], look: [7.6, 0.6, 4.8], width: 8, cut: ["privL"] },
  kitchen: { pos: [-1.5, 6.5, 2.5], look: [8.6, 1.0, -4.1], width: 8.5 },
  cellar: { pos: [3, 6, -1.5], look: [-9.6, 1.5, -3.5], width: 8 },
  terrace: { pos: [1.0, 3.3, -6.3], look: [1.8, 0.2, -15], width: 3, fov: 60 }, // just outside the terrace doors: the tables, the smokers at the rail, the harbour beyond
  hero: { orbit: { c: [0, 1.2, -1], r: 24, h: 8, a0: 0, swing: 0.75, speed: 0.05 }, width: 22 },
  title: { orbit: { c: [8.6, 1.3, -4.1], r: 7.2, h: 2.75, a0: -Math.PI / 2 + 0.3, swing: 0.3, speed: 0.08 }, width: 5, fov: 48 }
};
let camKey = "dining";
const clock = new THREE.Clock();
const _look = new THREE.Vector3(), _dir = new THREE.Vector3();
function frame(t = clock.elapsedTime) {
  const cams = V.cams, c = cams[camKey] || cams.dining, w = stage.clientWidth || 360, h = stage.clientHeight || 240, aspect = w / h;
  camera.aspect = aspect; camera.fov = c.fov || 20; // the title's camera is a wider lens, close in; the CCTV boxes are long lenses
  let pos = c.pos;
  if (c.orbit) {
    const o = c.orbit, a = o.a0 + (o.swing ? Math.sin(t * o.speed * 6) * o.swing : t * o.speed);
    pos = [o.c[0] + Math.sin(a) * o.r, o.h, o.c[2] + Math.cos(a) * o.r]; _look.set(...o.c);
  } else _look.set(...c.look);
  _dir.set(...pos).sub(_look); const base = _dir.length();
  const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * aspect);
  const need = (c.width * (aspect < 1 ? 0.6 : 1)) / (2 * Math.tan(hfov / 2));
  camera.position.copy(_look).add(_dir.normalize().multiplyScalar(Math.max(base, need)));
  camera.lookAt(_look); camera.far = Math.max(base, need) + (V.id === "fine" ? 200 : 60); camera.updateProjectionMatrix();
  const p = camera.position, W = V.walls; // cut away any wall the camera is behind
  if (W.back) W.back.visible = p.z > -7.1; if (W.front) W.front.visible = p.z < 7.1;
  if (W.left) W.left.visible = p.x > -10.1; if (W.right) W.right.visible = p.x < 10.1;
  if (W.out) W.out.visible = W.front.visible;
  if (W.street) W.street.visible = !!(W.out && W.out.visible) && p.z < 18.4;
  if (W.upper) W.upper.visible = false;
  (c.keep || []).forEach(k => { if (W[k]) W[k].visible = true; });
  if (W.privL) W.privL.visible = !(c.cut || []).includes("privL") && !(p.x > 5.2 && p.z > 2.6 && p.z < 7.1);
}
function setCam(id) { camKey = V.cams[id] ? id : "dining"; levels(); frame(); renderer.shadowMap.needsUpdate = true; }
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

/* ---------- the day: closed (nobody in), prep (tables set, chefs at work), staff meal (cards at one table), service, close ---------- */
const PHASES = { closed: { k: 0.3, exp: 0.75 }, prep: { k: 0.9, exp: 1.08 }, meal: { k: 0.8, exp: 1.0 }, service: { k: 1, exp: 1.15 }, close: { k: 0.6, exp: 0.9 } };
let phase = "service", lightK = 1;
function applyPhase(ph) {
  phase = PHASES[ph] ? ph : "service";
  const P = PHASES[phase], staff = [...waiters, ...chefs, bartender];
  staff.forEach(p => {
    if (p.seated) stand(p);
    p.eating = false; p.path = []; p.wait = 0; p.busy = false; p.mode = null;
    if (p.job) { if (!orders.includes(p.job)) orders.push(p.job); p.job = null; }
    if (p.visit) { if (p.visit.table && p.visit.table.visitor === p) p.visit.table.visitor = null; p.visit = null; } p.carry = null; p.table = null; p.serve = null; if (p.tray) p.tray.visible = false;
    p.g.position.set(p.home.x, 0, p.home.z); p.g.rotation.y = p.home.ry;
    p.g.visible = phase !== "closed";
  });
  if (phase === "meal") staff.forEach((p, i) => { const s = V.meal.seats[i]; if (s) { sit(p, s, V.meal.table); p.eating = true; } else p.g.visible = false; });
  V.meal.table.party = phase === "meal" ? staff.filter(p => p.seated) : [];
  V.meal.group.visible = phase === "meal";
  if (V.pianist) V.pianist.g.visible = phase === "service" && svcOpen;
  V.candles.flames.visible = V.candles.halos.visible = phase === "service" || phase === "meal";
  if (V.passFood) V.passFood.visible = phase !== "closed";
  V.laid.visible = phase !== "close"; // cleared for the wipe-down, laid again for tomorrow
  lightK = P.k; V.lights.forEach(l => { l.intensity = l.userData.base * lightK; });
  levels();
  renderer.toneMappingExposure = P.exp;
  DETAIL.windowM.color.setScalar(phase === "closed" ? 0.1 : 0.95); // the windows, from the street
}
// the broad fill lights; the title's close view of the kitchen turns them down, so the lamps and the range light it warmly
function levels() {
  const k = lightK, low = camKey === "title" ? 1 : 0;
  hemi.intensity = 0.85 * (0.4 + 0.6 * k) * (low ? 0.75 : 1); scene.environmentIntensity = 0.35 * (0.35 + 0.65 * k) * (low ? 0.75 : 1);
  sun.intensity = 1.6 * (0.4 + 0.6 * k) * (low ? 0.7 : 1); rim.intensity = 0.55 * (0.3 + 0.7 * k) * (low ? 0.7 : 1);
}
function setVenue(id) {
  const v = VENUES[id === "fine" ? "fine" : "pizza"]; if (v === V) return;
  if (V) {
    tables.forEach(dropParty);
    for (let k = guests.length - 1; k >= 0; k--) if (!guests[k].bar) { removePerson(guests[k]); guests.splice(k, 1); }
    V.group.visible = false;
  }
  svcOpen = false; svcLevel = 0; v.synced = false; v.tables.forEach(t => t.key = "");
  V = v; ({ tables, AX, AZ, DOOR, PASS, guests, waiters, orders, chefs, bartender, bar } = v); target = v.group;
  v.group.visible = true; scene.background.setHex(v.bg);
  applyPhase(phase);
  if (!v.cams[camKey]) camKey = "dining";
  frame();
}
setVenue("pizza");
function moodOf(hour) { return hour >= 6.5 && hour < 17.5 ? "day" : hour >= 17.5 && hour < 19.75 ? "dusk" : "night"; }
// the game's service setting, with the day's phase and the Sydney hour (for the view out of Il Margine's windows)
function setServiceAll(o) {
  if (o.venue) setVenue(o.venue);
  if (typeof o.hour === "number") { paintView(moodOf(o.hour)); paintStreet(moodOf(o.hour)); }
  const ph = o.phase || (o.open ? "service" : "closed");
  setService(o);
  const fine = V.id === "fine";
  if (ph !== "closed") needPeople(...(fine ? ["butler", "chef-fine", "barfine", "blake"] : ["waiter", "chef-pizza", "barman", "blake"]));
  if (ph === "service" && svcOpen) needPeople(...(fine ? ["guest-fine", "pianist"] : ["guest-pizza"]));
  if (ph !== phase || (V.pianist && V.pianist.g.visible !== (ph === "service" && svcOpen))) applyPhase(ph);
}

/* ---------- loop ---------- */
let running = false, onScreen = true, lastMs = 0, frames = 0, gaps = [];
function start() { if (running || document.hidden || !onScreen || !stage.isConnected) return; running = true; lastMs = 0; gaps = []; clock.getDelta(); loop(performance.now()); }
new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) start(); }).observe(stage); // scrolled away: stop drawing
// every 45 frames: if the usual gap is well past 30 a second, draw fewer pixels, down to one per CSS pixel
function easeOff(gap) {
  if (gap > 250) return; // a pause while something loads says nothing about the phone
  gaps.push(gap); if (gaps.length < 45) return;
  const mid = gaps.sort((a, b) => a - b)[22]; gaps = [];
  if (mid > 42 && PR > 1) { PR = Math.max(1, PR * 0.8); renderer.setPixelRatio(PR); lastW = lastH = 0; resize(); }
}
document.addEventListener("visibilitychange", () => { if (document.hidden) running = false; else start(); });
const turnTo = (p, want, dt) => { let d = want - p.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.g.rotation.y += d * Math.min(1, dt * 4); };
function loop(ms) {
  if (!running) return;
  if (!stage.isConnected || !onScreen) { running = false; return; }
  requestAnimationFrame(loop);
  if (lastMs && ms - lastMs < 30) return; // about 30 frames a second: plenty for a security camera, and kinder to the battery
  if (lastMs) easeOff(ms - lastMs); lastMs = ms;
  if (frames++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
  for (let i = 0; i < 4 && toDress.length; i++) { const p = toDress.pop(); if (everyone.has(p)) dress(p); }
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if ((V.cams[camKey] || {}).orbit) frame(t);
  LIFE.begin(); if (phase === "service" || phase === "meal") LIFE.tables(phase === "meal" ? [V.meal.table] : tables, t, V.pianist && V.pianist.g.visible);
  serviceTick(dt);
  for (let i = guests.length - 1; i >= 0; i--) {
    const p = guests[i];
    if (p.wait > 0) { p.wait -= dt; continue; }
    if (p.seated) { idle(p, t, dt); continue; }
    if (step(p, dt)) {
      if (p.leaving) { removePerson(p); guests.splice(i, 1); continue; }
      if (p.seat) sit(p, p.seat);
    }
  }
  const svc = phase === "service", work = phase === "prep" || phase === "close";
  for (const w of waiters) {
    if (!w.g.visible) continue;
    if (w.seated) { idle(w, t, dt); continue; }
    if (svc && visitTick(w, t, dt)) continue;
    if (w.path.length) { step(w, dt); continue; }
    if (svc) {
      if (w.stage === "out" && w.job) { // at the table: lean in and set the plates down, one hand then the other
        const tb = w.job; if (w.real) { if (!w.serve) w.serve = { kind: "serve", table: tb, t0: t, dur: LIFE.STAY.serve }; turnTo(w, Math.atan2(tb.x - w.g.position.x, tb.z - w.g.position.z), dt); const over = LIFE.visit(w, w.serve, t, dt), u = (t - w.serve.t0) / w.serve.dur; w.tray.children.forEach((d, i) => { d.visible = u < 0.3 + i * 0.4; }); if (!over) continue; w.serve = null; w.tray.children.forEach(d => { d.visible = true; }); }
        w.tray.visible = false; setPlates(tb, true); tb.party.forEach(p => p.eating = true); tb.ordered = true; if (Math.random() < 0.6) ask(tb, "pour", rand(6, 26));
        tb.state = "eating"; tb.timer = rand(25, 50); w.job = null; w.stage = "back"; w.path = route(w.g.position, w.home);
      } else { idle(w, t, dt); turnTo(w, w.home.ry, dt); }
    } else if (work) { // setting tables before service, wiping them after: walk to a table, lean in for a few seconds, move on
      if (w.busy) {
        w.wait -= dt; turnTo(w, w.face, dt);
        if (w.real) { if (!w.serve) { w.serve = { kind: phase === "close" ? "wipe" : "set", table: w.last, t0: t, dur: w.wait + dt }; w.carry = "cloth"; } if (LIFE.visit(w, w.serve, t, dt)) { w.busy = false; w.serve = null; } continue; }
        idle(w, t);
        w.armL.rotation.x = -0.8 + Math.sin(t * 3 + w.phase) * 0.25; w.armR.rotation.x = -0.8 - Math.sin(t * 3 + w.phase) * 0.25; w.body.rotation.x = 0.12;
        if (w.wait <= 0) { w.busy = false; w.body.rotation.x = 0; }
      } else {
        const options = tables.filter(x => !x.long && x !== w.last), tb = pick(options); w.last = tb;
        const st = { x: tb.x + 0.7 * (Math.random() < 0.5 ? -1 : 1), z: tb.z + 0.75 };
        w.face = Math.atan2(tb.x - st.x, tb.z - st.z); w.path = route(w.g.position, st); w.busy = true; w.wait = rand(2, 4);
      }
    } else { idle(w, t, dt); }
  }
  const pace = svc ? 1 : 0.6;
  chefs.forEach(c => { if (c.g.visible) chefTick(c, t, dt, svc); });
  if (bartender.g.visible) {
    if (bartender.seated) idle(bartender, t, dt);
    else if (bartender.real) barTick(bartender, t, dt);
    else { bartender.g.position.z = bartender.home.z + Math.sin(t * 0.35 * pace) * bartender.sway; bartender.armR.rotation.x = -0.8 + Math.sin(t * 5 * pace) * 0.5; }
  }
  if (V.smokers) for (const p of V.smokers) { // off, out to the rail, a smoke looking at the view, back in
    const on = svc && svcOpen; if (!on && p.st !== "off") { p.st = "off"; p.g.visible = false; p.path = []; }
    if (!on) continue;
    p.timer -= dt;
    if (p.st === "off" && p.timer <= 0) { p.st = "out"; p.g.visible = true; p.g.position.set(-1.6, 0, -6.6); p.path = [{ x: -1.6, z: -8.3 }, { x: p.spot.x, z: -8.3 }, { x: p.spot.x, z: p.spot.z }]; }
    else if (p.st === "out") { if (step(p, dt)) { p.st = "smoke"; p.timer = rand(25, 45); p.legL.rotation.x = p.legR.rotation.x = 0; } }
    else if (p.st === "smoke") {
      turnTo(p, Math.PI, dt); if (p.real) LIFE.smoker(p, t, dt); else { p.g.position.y = 0; p.armL.rotation.x = -0.25;
      const drag = Math.max(0, Math.sin(t * 0.55 + p.phase)); p.armR.rotation.x = -0.5 - drag * 2.0; p.armR.rotation.z = drag * 0.35; }
      if (p.timer <= 0) { p.st = "in"; p.armR.rotation.z = 0; p.path = [{ x: p.spot.x, z: -8.3 }, { x: -1.6, z: -8.3 }, { x: -1.6, z: -6.6 }]; }
    } else if (p.st === "in") { if (step(p, dt)) { p.st = "off"; p.g.visible = false; p.timer = rand(30, 90); } }
  }
  if (V.pianist && V.pianist.g.visible) {
    const P = V.pianist; if (P.real) LIFE.pianist(P, t, dt);
    else { P.armL.rotation.x = -1.25 + Math.sin(t * 6.3) * 0.08; P.armR.rotation.x = -1.25 + Math.sin(t * 5.1 + 1) * 0.08; P.body.rotation.y = Math.sin(t * 0.8) * 0.1; }
  }
  blakeTick(t, dt); LIFE.end();
  { const K = (stage.clientHeight || 240) * PR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); everyone.forEach(p => LIFE.detail(p, camera.position, K)); }
  if (V.oven) {
    const k = phase === "closed" ? 0.25 : 1;
    V.oven.intensity = (20 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23.3) * 1.5) * k;
    V.fire.color.setScalar((0.85 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23.3) * 0.05) * (phase === "closed" ? 0.45 : 1));
  }
  tickCandles(t); tickSteam(dt, performance.now() / 1000);
  grade.uniforms.t.value = t % 100;
  composer.render();
}
// the bartender works along the bar: a job at one spot, a few steps, the next job
function barTick(b, t, dt) {
  if (b.path.length) { step(b, dt); return; }
  if (b.job2 && t > b.job2.t + b.job2.dur && !b.moved) { b.moved = true; b.path = [{ x: b.home.x, z: b.home.z + rand(-b.sway, b.sway) }]; return; }
  turnTo(b, b.home.ry, dt); LIFE.bartender(b, t, dt, V.id === "fine" ? 1.145 : 1.165); b.moved = b.job2.t !== b.jobT ? false : b.moved; b.jobT = b.job2.t;
}
/* Blake, the operations manager: an hour at one restaurant, an hour at the other. He stands where he can see the room, arms folded,
   then does the rounds: a word at a table, a nod to the pass, back to his spot. */
const blake = person("butler", "blake"); blake.g.removeFromParent(); blake.folded = true; blake.speed = 1.25; blake.st = "watch"; blake.timer = 8;
function blakeTick(t, dt) {
  const b = blake, fine = V.id === "fine", on = b.real && (phase === "service" || phase === "prep") && Math.floor(Date.now() / 36e5) % 2 === (fine ? 1 : 0);
  if (!on || b.at !== V.id) {
    if (b.visit && b.visit.table.visitor === b) b.visit.table.visitor = null;
    b.g.visible = on; b.visit = null; b.path = []; b.st = "watch"; b.timer = rand(5, 12); b.at = on ? V.id : ""; if (!on) return;
    V.group.add(b.g); b.home = fine ? { x: 4.7, z: 0.9, ry: -1.9 } : { x: 5.5, z: -3.3, ry: -0.9 }; b.g.position.set(b.home.x, 0, b.home.z); b.g.rotation.y = b.home.ry;
  }
  if (b.path.length) { step(b, dt); return; }
  if (b.st === "go") {
    const v = b.visit, tb = v.table; if (!v.t0) { v.t0 = t; v.dur = LIFE.STAY.chat * rand(0.8, 1.3); if (!tb.visitor && tb.party.length) tb.visitor = b; }
    turnTo(b, Math.atan2(tb.x - b.g.position.x, tb.z - b.g.position.z), dt);
    if (LIFE.visit(b, v, t, dt) || !tb.party.length) { if (tb.visitor === b) { tb.visitor = null; tb.party.forEach(p => { p.laugh = t + 1.8; }); } b.visit = null; b.st = "watch"; b.timer = rand(7, 16); b.path = route(b.g.position, b.home); }
    return;
  }
  turnTo(b, b.home.ry, dt); LIFE.stand(b, t, dt); b.timer -= dt;
  if (b.timer < 0) {
    b.timer = 6; const busy = tables.filter(x => x.party.length && x.party.every(p => p.seated) && !x.visitor && x.room !== "bar" && x.room !== "private" && x.room !== "terrace" && !waiters.some(w => w.job === x || (w.visit && w.visit.table === x)));
    if (busy.length && phase === "service") { const tb = pick(busy); b.visit = { kind: "chat", table: tb }; b.st = "go"; b.path = route(b.g.position, standAt(tb)); }
  }
}
/* chefs: a kitchen's rhythm rather than a loop. Each works at a station for a while (plating at the pass with small, unhurried
   hand movements, or stirring at the range or oven), straightens up for a breath, and now and then walks a few steps down the
   line to the next station and back. Standing, the feet stay planted: only a slow breath and a shift of weight. */
function chefTick(c, t, dt, svc) {
  if (c.seated) return idle(c, t, dt);
  if (c.seed === undefined) { c.seed = rand(0, 6.3); c.speed = rand(0.85, 1.05); }
  if (!c.mode) { c.mode = "work"; c.until = rand(2, 9); }
  if (c.mode === "walk") { if (step(c, dt)) { c.mode = "work"; c.until = rand(6, 14); } return; }
  c.until -= dt;
  c.g.position.y = 0; if (!c.real) c.legL.rotation.x = c.legR.rotation.x = 0;
  turnTo(c, c.home.ry, dt);
  if (c.real) LIFE.chef(c, t, dt, c.style === "stir" ? 0.96 : 1.08);
  const s = c.seed, breath = Math.sin(t * 1.3 + s) * 0.012, shift = Math.sin(t * 0.21 + s) * 0.022, pace = svc ? 1 : 0.75;
  if (c.real) { /* moved above */ } else if (c.mode === "work") {
    c.body.rotation.set(0.13 + breath, Math.sin(t * 0.17 + s) * 0.05, shift);
    if (c.style === "stir") { // one hand on the pan or the peel, small circles; the other resting at the edge
      const a = t * 2.2 * pace + s;
      c.armR.rotation.x = -0.42 + Math.sin(a) * 0.05; c.armR.rotation.z = Math.cos(a) * 0.035;
      c.armL.rotation.x = -0.2 + Math.sin(t * 0.5 + s) * 0.03; c.armL.rotation.z = 0;
    } else { // plating: both hands low over the pass, a slow reach and back
      c.armR.rotation.x = -0.3 + Math.sin(t * 1.1 * pace + s) * 0.05; c.armL.rotation.x = -0.26 + Math.sin(t * 0.8 * pace + s + 1.7) * 0.035;
      c.armR.rotation.z = c.armL.rotation.z = 0;
    }
  } else { // a pause: upright, arms loose, a glance along the line
    c.body.rotation.set(breath * 0.6, Math.sin(t * 0.35 + s) * 0.1, shift);
    c.armL.rotation.x = c.armR.rotation.x = 0.02 + breath; c.armL.rotation.z = c.armR.rotation.z = 0;
  }
  if (c.until > 0) return;
  if (c.mode === "work") { c.mode = "rest"; c.until = rand(2.5, 6); return; }
  if (c.sway && Math.random() < 0.4) { // a few steps to the next station, or back to their own
    const to = { x: c.home.x, z: c.home.z };
    if (Math.abs(c.g.position[c.axis] - c.home[c.axis]) < 0.05) to[c.axis] += (Math.random() < 0.5 ? -1 : 1) * c.sway;
    if (!c.real) { c.body.rotation.set(0, 0, 0); c.armL.rotation.z = c.armR.rotation.z = 0; } c.path = [to]; c.mode = "walk"; return;
  }
  c.mode = "work"; c.until = rand(6, 14);
}
scene.add(LIFE.hands);
/* ---------- the game's handle: mount the one canvas into a box, pick a venue and a camera, set the service ---------- */
window.ROOM3D = {
  mount(el) { if (stage.parentNode !== el) el.appendChild(stage); resize(); start(); },
  setVenue, setCam, setService: setServiceAll, setView, setFloor: (tabs, live) => { if (V) setFloor(tabs || [], !!live); },
  cams: () => Object.keys(V.cams),
  seated: () => tables.map(t => [t.id, t.party.length]) // for the tests: who the 3D room has at each table
};
PROPS.dressRooms({ pizza: P_GROUP, fine: M_GROUP, vases, breads }).then(() => { renderer.shadowMap.needsUpdate = true; }, () => {}); // the counters stay bare if the models can't load
dispatchEvent(new Event("room3d-ready"));
