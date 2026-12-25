/* Mise: Il Margine's dining room, private room and bar, in fine detail. js/room3d.js puts up the bare walls, tables and piano and calls
   margine() once (it pauses between areas, so a phone stays responsive while the room goes up); js/detail3d.js has the kit that merges small shapes, js/margine-art.js the drawn surfaces, and art/props/margine.glb
   the furniture and ornaments (Poly Haven, CC0). Three areas (dining, bar, private) are groups of their own, so a camera draws only what
   it can see. It returns { settle, arrive, dim, tick }: a call once the kits are merged, a call that loads the models the first time the
   restaurant is shown, the lamps' level, and the fire. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { kit, BOX, CYL, DISC, BALL, RING, QUAD, BOTTLE, CHAIR_BACK, lathe, rnd, plates, curtain, drape, CANDELABRA } from "./detail3d.js";
import * as PROPS from "./props3d.js";
import { damaskTex, rugTex, RUGS, onyxTex, fireTex, softTex } from "./margine-art.js";

const GILT = 0xd2a850, BRASS = 0xc9a24f, SILVER = 0xe4e2dc, OAK = 0x3a2216, IVORY = 0xf4ecdc, PI = Math.PI, H = 3.6;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), S = new THREE.Vector3(), P = new THREE.Vector3(), col = new THREE.Color();
const mx = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));

/* ---------- batches: shapes that share one material, merged into one mesh a group ---------- */
function batch(group, material, { shadow = false, tint = false, order = 0 } = {}) {
  const list = [];
  const add = (geo, x, y, z, ry, sx, sy, sz, rx, rz, uv, hex) => {
    const g = geo.clone().applyMatrix4(mx(x, y, z, ry, sx, sy, sz, rx, rz)); indexed(g);
    if (uv) { const u = g.attributes.uv, [a, b, c, d] = uv; for (let i = 0; i < u.count; i++) u.setXY(i, a + u.getX(i) * (c - a), b + u.getY(i) * (d - b)); }
    if (tint) { const n = g.attributes.position.count, a = new Float32Array(n * 3); col.setHex(hex); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); }
    list.push(g);
  };
  add.done = () => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), material); m.castShadow = shadow; m.receiveShadow = shadow || !material.transparent; m.renderOrder = order; group.add(m); return m; };
  return add;
}
function many(group, geo, material, list, shadow) {
  if (!list.length) return; const m = new THREE.InstancedMesh(geo, material, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = !!shadow; m.receiveShadow = !material.transparent; if (material.transparent) m.renderOrder = 2; group.add(m); return m;
}
const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });

/* ---------- shapes ---------- */
const indexed = g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const tube = (pts, r, n = 8, k = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, k);
const ROSE = lathe([[0.001, 0.62], [0.2, 0.66], [0.34, 1], [0.44, 0.62], [0.66, 0.92], [0.76, 0.5], [0.98, 0.6], [0.8, 0.12], [0.2, -0.1]], 7), LEAF = new THREE.IcosahedronGeometry(1, 0);
const SHADE = new THREE.CylinderGeometry(0.055, 0.095, 0.13, 12, 1, true), BULB = new THREE.OctahedronGeometry(1, 1), DROP = new THREE.OctahedronGeometry(1);
const ARM = tube([[0.04, 0, 0], [0.2, -0.13, 0], [0.42, -0.12, 0], [0.55, 0.0, 0], [0.55, 0.05, 0]], 0.012, 9, 4), CUP = lathe([[0.001, 0], [0.035, 0.008], [0.05, 0.03], [0.018, 0.035], [0.018, 0.12], [0.001, 0.12]], 8);
const STEM = lathe([[0.001, -0.5], [0.03, -0.47], [0.045, -0.42], [0.02, -0.37], [0.075, -0.28], [0.09, -0.2], [0.03, -0.12], [0.05, -0.02], [0.02, 0.06], [0.045, 0.2], [0.016, 0.3], [0.016, 0.62]], 10);
const FLUTE = lathe([[0.03, 0.001], [0.004, 0.006], [0.004, 0.09], [0.022, 0.125], [0.021, 0.225]], 8), CHARGER = lathe([[0.001, 0.004], [0.125, 0.004], [0.176, 0.011], [0.15, 0]], 20), SIDE = lathe([[0.001, 0.005], [0.045, 0.005], [0.068, 0.012], [0.05, 0]], 16);
const CLOCHE = lathe([[0.001, 0.17], [0.014, 0.165], [0.012, 0.145], [0.06, 0.135], [0.12, 0.09], [0.14, 0.02], [0.15, 0]], 18), COUPE = lathe([[0.03, 0], [0.004, 0.006], [0.004, 0.07], [0.05, 0.095], [0.05, 0.11], [0.001, 0.1]], 9);
const URN = lathe([[0.001, 0], [0.07, 0], [0.06, 0.02], [0.025, 0.05], [0.09, 0.14], [0.11, 0.22], [0.075, 0.28], [0.1, 0.31], [0.001, 0.29]], 14), DECANTER = lathe([[0.001, 0], [0.075, 0], [0.09, 0.05], [0.03, 0.13], [0.02, 0.21], [0.036, 0.24]], 12);
const MITRE = new THREE.ConeGeometry(0.052, 0.15, 5, 1, true).scale(1, 1, 0.55); // a napkin folded like a bishop's hat
const SPOON = mergeGeometries([new THREE.BoxGeometry(0.009, 0.003, 0.13), new THREE.IcosahedronGeometry(1, 0).scale(0.013, 0.003, 0.02).translate(0, 0, 0.08)].map(g => { if (g.index) g = g.toNonIndexed(); return g; }));
// the cloth on top: a square of linen over a round table, so its hem dips to four points
const OVERCLOTH = (() => { const n = 64, pos = [0, 0.004, 0], uv = [0, 0], idx = [], rows = [[1, 0.003], [1.02, -0.006], [1.05, -0.4], [1.08, -1]];
  rows.forEach(([r, t]) => { for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, q = Math.abs(Math.cos(a * 2 + PI / 2)), d = 0.17 + 0.2 * q ** 1.5, f = t < -0.1 ? Math.sin(a * 16) * 0.028 * -t : 0, R = r + f; pos.push(Math.sin(a) * R, t < -0.1 ? t * d : t, Math.cos(a) * R); uv.push(Math.sin(a) * r, Math.cos(a) * r + t * d); } });
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 2 + i); const w = n + 1; for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const p = 1 + r * w + i; idx.push(p, p + w, p + 1, p + 1, p + w, p + w + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; })();
// a swag of velvet between two points 2 wide, falling 1 at its middle
const SWAG = (() => { const n = 14, rows = 7, pos = [], uv = [], idx = []; for (let r = 0; r <= rows; r++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = r / rows, sag = 1 - u * u; pos.push(u * (1 - 0.03 * v), -0.12 * v - v * sag * 0.88, Math.sin(v * 13) * 0.09 * sag + 0.14 * sag * v); uv.push(u, v); }
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const p = r * (n + 1) + i; idx.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; })();
const FRINGE = tube(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * 0.97, -0.12 - (1 - u * u) * 0.88, 0.14 * (1 - u * u) + 0.01]; }), 0.03, 14, 4);
const STOOL_BACK = (() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.25, -1.25, 1.25, false); s.absarc(0, 0, 0.2, 1.25, -1.25, true); return indexed(new THREE.ExtrudeGeometry(s, { depth: 0.24, curveSegments: 9, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1 }).rotateX(-PI / 2)); })();
const ARCH = (() => { const s = new THREE.Shape(); s.moveTo(-0.75, 0); s.lineTo(-0.75, 0.62); s.lineTo(0.75, 0.62); s.lineTo(0.75, 0); s.lineTo(0.7, 0); s.absellipse(0, 0, 0.7, 0.5, 0, PI, false); s.lineTo(-0.75, 0); return indexed(new THREE.ExtrudeGeometry(s, { depth: 0.1, curveSegments: 14, bevelEnabled: false })); })();

// a full, loose bouquet over a vase: roses packed round a dome, leaves between
function bouquet(k, x, y, z, R, n, cols) {
  for (let i = 0; i < n; i++) { const v = 1 - i / n * 0.95, a = i * 2.4, r = Math.sqrt(1 - v * v), s = R * rnd(0.24, 0.34); k.matte(col.setHex(cols[i % cols.length]).multiplyScalar(rnd(0.82, 1.08)).getHex(), ROSE, x + Math.cos(a) * r * R, y + v * R * 0.8, z + Math.sin(a) * r * R, PI / 2 - a, s, s, s, r * 1.1); }
  for (let i = 0; i < n * 0.8; i++) { const a = i * 1.9 + 0.4, r = R * rnd(0.9, 1.18); k.matte([0x35572c, 0x4a6e3a, 0x2a4826][i % 3], LEAF, x + Math.cos(a) * r, y + rnd(-0.05, 0.55) * R, z + Math.sin(a) * r, -a, R * 0.34, R * 0.04, R * 0.15, 0, rnd(-0.3, 0.6)); }
}

export async function margine(group, walls, { MBX, PIX, PIZ, C, MC, part, wallGroup, tables, chandeliers, breathe }) {
  const zones = {}, zone = (name, build) => { wallGroup(zones, name, build || (() => {})); return zones[name]; };
  /* ---------- shared materials ---------- */
  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), soft = softTex();
  const pool = new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
  const shade = new THREE.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const silk = std(0xffffff, { map: damaskTex(), roughness: 0.62 }), rugM = std(0xddd4ca, { map: rugTex(), roughness: 0.95 }), onyx = new THREE.MeshBasicMaterial({ map: onyxTex() });
  const crystal = std(0xffffff, { roughness: 0.04, metalness: 0.15, emissive: 0x6a5a3c, envMapIntensity: 3, flatShading: true }), fire = new THREE.MeshBasicMaterial({ map: fireTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const canvas = std(0x5b4a32, { roughness: 0.55 });
  await breathe();
  // everything one area or one wall is made of
  const sets = [];
  const area = g => { const k = kit(g), a = { g, k, lit: batch(g, lamp, { tint: true }), pool: batch(g, pool, { tint: true, order: 1 }), silk: batch(g, silk), rug: batch(g, rugM), crystal: batch(g, crystal), paint: batch(g, canvas), shade: batch(g, shade, { order: 1 }), glb: [] }; sets.push(a); return a; };
  const A = { dining: area(zone("dining")), priv: area(zone("private")), bar: area(zone("bar")), front: area(walls.front), left: area(walls.left), right: area(walls.right), back: area(walls.back), privB: area(walls.privB) };

  /* ---------- the walls: skirting, raised panels, a gilt rail, silk between fluted pilasters, a cornice ---------- */
  // face: where the plaster is; nx, nz point into the room; segs: the stretches left bare by the bar, the cellar and the kitchen
  function dress(a, face, nx, nz, full, segs, { sconces = true, skip = [] } = {}) {
    const alongZ = !!nx, k = a.k, ry = nx ? nx * PI / 2 : nz > 0 ? 0 : PI;
    const at = (u, d) => alongZ ? [face + nx * d, u] : [u, face + nz * d];
    const box = (f, hex, u, y, w, h, d, out = d / 2) => { const [x, z] = at(u, out); f(hex, BOX, x, y, z, 0, alongZ ? d : w, h, alongZ ? w : d); };
    const rim = (f, hex, u, y, w, h, t, d) => { for (const s of [-1, 1]) { box(f, hex, u, y + s * h / 2, w + t, t, d); box(f, hex, u + s * w / 2, y, t, h - t, d); } };
    const [f0, f1] = full, fc = (f0 + f1) / 2, L = f1 - f0;
    box(k.matte, 0x2b4a3d, fc, 3.3, L, 0.12, 0.05); box(k.matte, 0x37594a, fc, 3.42, L, 0.09, 0.12); box(k.metal, GILT, fc, 3.355, L, 0.025, 0.08); box(k.matte, 0x446a58, fc, 3.52, L, 0.12, 0.2); box(k.metal, GILT, fc, 3.215, L, 0.02, 0.045);
    for (let u = f0 + 0.1; u < f1; u += 0.2) box(k.metal, GILT, u, 3.43, 0.09, 0.055, 0.06, 0.14); // the dentils
    for (const [s0, s1] of segs) {
      const l = s1 - s0, c = (s0 + s1) / 2, n = Math.max(1, Math.round(l / 1.6)), w = l / n;
      box(k.matte, 0x1b3027, c, 0.09, l, 0.18, 0.05); box(k.matte, 0x37594a, c, 0.19, l, 0.03, 0.035); box(k.metal, GILT, c, 1.05, l, 0.035, 0.06); box(k.matte, 0x37594a, c, 1.01, l, 0.05, 0.04);
      for (let i = 0; i <= n; i++) { const u = s0 + i * w, e = i === 0 ? 0.09 : i === n ? -0.09 : 0; // pilasters, with three flutes and a gilt capital
        box(k.matte, 0x37594a, u + e, 2.12, 0.18, 2.1, 0.045); for (const d of [-0.05, 0, 0.05]) box(k.matte, 0x223c32, u + e + d, 2.1, 0.016, 1.8, 0.052); box(k.metal, GILT, u + e, 3.08, 0.23, 0.09, 0.075); box(k.metal, GILT, u + e, 1.12, 0.21, 0.05, 0.065);
        if (sconces && !skip.includes(i)) sconce(a, ...at(u + e, 0.05), 2.22, ry); }
      for (let i = 0; i < n; i++) { const u = s0 + (i + 0.5) * w; rim(k.matte, 0x3f6352, u, 0.6, w - 0.36, 0.56, 0.035, 0.035); rim(k.matte, 0x2f5143, u, 0.6, w - 0.52, 0.4, 0.02, 0.025);
        const W = w - 0.3, [x, z] = at(u, 0.012); a.silk(QUAD, x, 2.12, z, ry, W, 1.92, 1, 0, 0, [0, 0, W / 0.8, 1.6]); rim(k.metal, GILT, u, 2.12, W, 1.92, 0.028, 0.032); }
    }
  }
  // two silk-shaded lamps on a gilt bracket, and the light they throw on the wall
  const _arm = tube([[0, 0, 0], [0.03, -0.05, 0.05], [0.1, -0.05, 0.1], [0.12, 0.03, 0.11]], 0.009, 6, 4);
  function sconce(a, x, z, y, ry) {
    const s = Math.sin(ry), c = Math.cos(ry), k = a.k; k.metal(GILT, BALL, x + s * 0.02, y, z + c * 0.02, ry, 0.075, 0.24, 0.035); k.metal(GILT, BALL, x + s * 0.03, y + 0.13, z + c * 0.03, ry, 0.04, 0.07, 0.03);
    for (const d of [-1, 1]) { k.metal(GILT, _arm, x + s * 0.02, y, z + c * 0.02, d > 0 ? ry : ry, d, 1, 1); a.lit(SHADE, x + s * 0.13 + c * 0.12 * d, y + 0.13, z + c * 0.13 - s * 0.12 * d, 0, 0.8, 0.95, 0.8, 0, 0, null, 0xffcf8a); }
    a.pool(QUAD, x + s * 0.035, y + 0.32, z + c * 0.035, ry, 1.7, 2.1, 1, 0, 0, null, 0x6a4420);
  }
  const PAINT = { pasta: [0, 0], wine: [1, 0], door: [2, 0], easel: [3, 0], coast: [4, 0], cliffs: [0, 1], vines: [1, 1], harbour: [2, 1], feast: [0, 2], rain: [1, 2], bill: [2, 2] };
  function painting(a, name, x, y, z, ry, w) { // the sheet: five upright pictures, then two rows of three wide ones
    const [i, r] = PAINT[name], h = w * (r ? 247 / 341 : 272 / 204), s = Math.sin(ry), c = Math.cos(ry), X = r ? i * 341 : i * 205, Y = r ? 273 + (r - 1) * 248 : 0, W = r ? 341 : 204, h1 = r ? 247 : 272;
    a.k.metal(0x9a7430, BOX, x + s * 0.015, y, z + c * 0.015, ry, w + 0.07, h + 0.07, 0.03); a.paint(QUAD, x + s * 0.034, y, z + c * 0.034, ry, w, h, 1, 0, 0, [(X + 2) / 1024, 1 - (Y + h1 - 2) / 768, (X + W - 2) / 1024, 1 - (Y + 2) / 768]);
    a.glb.push(["fancy_picture_frame_01", x + s * 0.03, y, z + c * 0.03, ry, w * 1.12 / 0.6, h * 1.12 / 0.46, 2]);
    a.k.metal(BRASS, CYL, x + s * 0.13, y + h / 2 + 0.13, z + c * 0.13, ry, 0.03, w * 0.5, 0.03, 0, PI / 2); a.k.metal(BRASS, BOX, x + s * 0.07, y + h / 2 + 0.12, z + c * 0.07, ry, 0.015, 0.015, 0.13); a.pool(QUAD, x + s * 0.05, y + h * 0.18, z + c * 0.05, ry, w * 1.1, h * 1.1, 1, 0, 0, null, 0x4a3420);
  }
  dress(A.left, -10, 1, 0, [-7.1, 7.1], [[-0.5, 1.1], [6.3, 7.05]], { sconces: false }); sconce(A.left, -9.95, 6.62, 2.22, PI / 2);
  dress(A.right, 10, -1, 0, [-7.1, 7.1], [[-1.1, 2.5], [2.72, 7.0]], { skip: [0] });
  dress(A.front, 7, 0, -1, [-10, 10], [[-10, -2.85], [-0.35, 5.1], [5.3, 10]], { skip: [2] });
  dress(A.privB, 2.7, 0, 1, [5.28, 10], [[5.3, 10]], {}); dress(A.privB, 2.5, 0, -1, [5.28, 10], [[5.3, 10]], { skip: [3] });
  painting(A.front, "feast", -8.21, 2.2, 6.97, PI, 1.1); painting(A.front, "vines", -6.4, 2.2, 6.97, PI, 1.15); painting(A.front, "door", -4.63, 2.18, 6.97, PI, 0.82); painting(A.front, "coast", 0.57, 2.18, 6.97, PI, 0.85); painting(A.front, "easel", 4.2, 2.18, 6.97, PI, 0.85);
  painting(A.right, "wine", 9.97, 2.18, -0.2, -PI / 2, 0.85); painting(A.right, "cliffs", 9.97, 2.2, 1.6, -PI / 2, 1.1); painting(A.right, "pasta", 9.97, 2.18, 3.43, -PI / 2, 0.82); painting(A.right, "harbour", 9.97, 2.2, 6.28, -PI / 2, 0.98);
  painting(A.privB, "feast", 7.65, 2.2, 2.73, 0, 1.12); painting(A.privB, "rain", 6.09, 2.2, 2.73, 0, 1.05); painting(A.privB, "bill", 9.21, 2.2, 2.73, 0, 1.05); painting(A.privB, "vines", 7.65, 2.3, 2.47, PI, 1.1);

  await breathe();
  /* ---------- the front door, its lamps, and the fireplace ---------- */
  { const a = A.front, k = a.k; // the doors: panels, a fanlight, a gilt surround
    for (const dx of [-0.58, 0.58]) for (const [y, h] of [[0.55, 0.7], [1.55, 1.0], [2.55, 0.7]]) { k.matte(0x5a3320, BOX, -1.6 + dx, y, 7.08, 0, 0.8, h, 0.03); k.matte(0x3a2014, BOX, -1.6 + dx, y, 7.066, 0, 0.62, h - 0.18, 0.02); }
    for (const dx of [-1.22, 1.22]) { k.matte(0x446a58, BOX, -1.6 + dx, 1.6, 6.97, 0, 0.2, 3.2, 0.12); k.metal(GILT, BOX, -1.6 + dx, 3.12, 6.95, 0, 0.27, 0.12, 0.16); } k.matte(0x446a58, BOX, -1.6, 3.22, 6.96, 0, 2.7, 0.16, 0.16); k.metal(GILT, BOX, -1.6, 3.12, 6.955, 0, 2.3, 0.03, 0.12); k.art("brass", -1.6, 3.22, 6.875, PI, 0.62, 0.14);
    a.lit(BOX, -1.6, 2.98, 7.02, 0, 2.1, 0.16, 0.02, 0, 0, null, 0xffcf90); for (let i = -4; i <= 4; i++) k.metal(BRASS, BOX, -1.6 + i * 0.24, 2.98, 7.0, 0, 0.018, 0.17, 0.02);
    // the fireplace: a marble surround, a lit grate, a gilt mirror over the mantel with a clock and vases
    const X = 2.38, Z = 6.98, m = 0xe6ddcd; k.matte(0x14100e, BOX, X, 0.5, Z - 0.02, 0, 1.0, 0.9, 0.04); for (const d of [-1, 1]) { k.matte(m, BOX, X + d * 0.66, 0.55, Z - 0.14, 0, 0.3, 1.1, 0.28); k.matte(0xf3ecdf, BOX, X + d * 0.66, 0.6, Z - 0.29, 0, 0.18, 0.72, 0.02); k.matte(m, BOX, X + d * 0.66, 0.06, Z - 0.16, 0, 0.36, 0.12, 0.32); k.matte(0x2a1c16, BOX, X + d * 0.5, 0.46, Z - 0.13, 0, 0.03, 0.92, 0.24); k.matte(0xf3ecdf, URN, X + d * 0.66, 0.98, Z - 0.3, 0, 0.5, 0.45, 0.4); }
    k.matte(m, BOX, X, 1.04, Z - 0.14, 0, 1.62, 0.24, 0.28); k.matte(0xf3ecdf, BOX, X, 1.04, Z - 0.29, 0, 0.8, 0.12, 0.02); k.metal(GILT, BALL, X, 1.04, Z - 0.3, 0, 0.13, 0.09, 0.04); k.matte(0xf1e9da, BOX, X, 1.19, Z - 0.2, 0, 1.86, 0.06, 0.42); k.matte(m, BOX, X, 1.145, Z - 0.17, 0, 1.74, 0.04, 0.34); k.matte(0x24302b, BOX, X, 0.02, Z - 0.4, 0, 1.7, 0.04, 0.8);
    for (const [dy, dz, r, l] of [[0.13, 0.12, 0.3, 0.62], [0.13, 0.22, -0.2, 0.6], [0.23, 0.17, 0.1, 0.52]]) k.matte(0x3a2416, CYL, X, dy + 0.03, Z - dz, r, 0.1, l, 0.1, 0, PI / 2); for (let i = 0; i < 14; i++) a.lit(BALL, X + rnd(-0.28, 0.28), 0.08, Z - rnd(0.1, 0.26), 0, 0.07, 0.04, 0.06, 0, 0, null, i % 2 ? 0xff6a1c : 0xd8340c);
    for (const d of [-0.34, 0.34]) { k.metal(BRASS, CYL, X + d, 0.2, Z - 0.32, 0, 0.025, 0.36, 0.025); k.metal(BRASS, BALL, X + d, 0.41, Z - 0.32, 0, 0.07, 0.07, 0.07); } k.metal(BRASS, BOX, X, 0.1, Z - 0.62, 0, 1.3, 0.03, 0.02); k.metal(BRASS, BOX, X, 0.2, Z - 0.62, 0, 1.3, 0.02, 0.02); for (let i = 0; i <= 12; i++) k.metal(BRASS, BOX, X - 0.65 + i * 0.108, 0.12, Z - 0.62, 0, 0.012, 0.2, 0.012);
    a.pool(QUAD, X, 0.045, Z - 0.75, 0, 2.6, 2.2, 1, -PI / 2, 0, null, 0x9a4412); a.pool(QUAD, X, 0.5, Z - 0.05, PI, 1.3, 1.3, 1, 0, 0, null, 0xb8480e);
    a.glb.push(["ornate_mirror_01", X, 2.13, Z - 0.02, PI, 2.0, 1.9, 1.6], ["mantel_clock_01", X, 1.22, Z - 0.22, PI, 1.25], ["antique_ceramic_vase_01", X - 0.62, 1.22, Z - 0.2, 0.3, 0.8], ["antique_ceramic_vase_01", X + 0.62, 1.22, Z - 0.2, 1.8, 0.8], ["vintage_grandfather_clock_01", -3.24, 0, 6.8, PI, 1.12], ["ClassicConsole_01", -8.21, 0, 6.74, PI, 1], ["marble_bust_01", -8.21, 0.93, 6.76, PI, 0.95], ["brass_vase_02", -8.72, 0.93, 6.76, 2, 0.9], ["brass_vase_02", -7.7, 0.93, 6.76, 1, 0.9]);
    a.fire = batch(a.g, fire, { order: 2 }); for (const [dz, ry, s] of [[0.15, 0, 1], [0.2, 0.5, 0.8], [0.12, -0.5, 0.85]]) a.fire(QUAD, X, 0.42, Z - dz, ry, 0.78 * s, 0.62 * s, 1); }

  /* ---------- velvet at the glass: swags and tails, gold fringe ---------- */
  { const a = A.back, k = a.k;
    wallGroup(zones, "swags", () => { for (let i = 0; i < 8; i++) part(MC.velvet, SWAG, -8.94 + i * 2.125, 3.42, -6.9, 0, 1.08, 0.52, 0.5); }); a.g.add(zones.swags);
    for (let i = 0; i < 8; i++) k.metal(GILT, FRINGE, -8.94 + i * 2.125, 3.42, -6.9, 0, 1.08, 0.52, 0.5); for (let i = 0; i <= 8; i++) { k.metal(GILT, BALL, -10 + i * 2.125, 3.4, -6.84, 0, 0.13, 0.13, 0.08); k.matte(0x7a2434, CYL, -10 + i * 2.125, 3.15, -6.85, 0, 0.09, 0.42, 0.07); k.metal(GILT, CYL, -10 + i * 2.125, 2.9, -6.85, 0, 0.1, 0.08, 0.08); }
    k.metal(GILT, BOX, -1.5, 3.5, -6.9, 0, 17.2, 0.05, 0.12); }

  await breathe();
  /* ---------- the dining room: rugs, chandeliers, stations ---------- */
  const D = A.dining, V = A.priv, B = A.bar;
  const rug = (a, x, z, w, d, turn = 0) => a.rug(QUAD, x, 0.009, z, turn, w, d, 1, -PI / 2, 0, [0.002, 0.252, 0.748, 0.998]);
  rug(D, -4.8, -3.4, 4.9, 4.9); rug(D, 1.6, -3.4, 4.9, 4.9, PI / 2); rug(D, 1.6, 2.2, 4.9, 4.9, PI / 2); rug(D, -4.4, 1.55, 4.1, 3.6); rug(V, 7.62, 4.84, 3.7, 3.4); rug(D, 7.7, 1.15, 2.9, 2.3);
  for (let i = 0; i < 4; i++) D.rug(QUAD, -1.6, 0.01, 5.2 - i * 3.6, 0, 1.05, 3.6, 1, -PI / 2, 0, [0.762, 0.252, 0.988, 0.998]);
  { const k = D.k; for (const s of [-1, 1]) { k.matte(0x141a17, BOX, s * 9.72, 0.004, 0, 0, 0.5, 0.008, 14); k.matte(0x141a17, BOX, 0, 0.004, s * 6.8, 0, 19.9, 0.0085, 0.4); k.metal(BRASS, BOX, s * 9.44, 0.005, 0, 0, 0.025, 0.01, 13.2); k.metal(BRASS, BOX, 0, 0.005, s * 6.57, 0, 18.9, 0.01, 0.025); } } // a dark border to the marble, lined in brass
  const halos = [];
  function chandelier(a, x, z, s) {
    const k = a.k, y = 2.72; k.metal(GILT, STEM, x, y, z, 0, s, 1, s); k.metal(GILT, CYL, x, 3.35, z, 0, 0.12, 0.05, 0.12); k.metal(GILT, RING, x, y - 0.12, z, 0, s * 0.62, 1, s * 0.62);
    for (const [n, r, lift, q] of [[10, 1, 0, 0], [5, 0.55, 0.27, 0.3]]) for (let i = 0; i < n; i++) {
      const t = q + i / n * PI * 2, c = Math.cos(t), v = -Math.sin(t), R = 0.55 * r * s, X = x + c * R, Z = z + v * R; k.metal(GILT, ARM, x, y + lift, z, t, r * s, 1, 1); k.metal(GILT, CUP, X, y + lift + 0.04, Z); k.matte(IVORY, CYL, X, y + lift + 0.19, Z, 0, 0.022, 0.09, 0.022);
      a.lit(BULB, X, y + lift + 0.27, Z, 0, 0.017, 0.045, 0.017, 0, 0, null, 0xfff0c4); halos.push(X, y + lift + 0.27, Z); a.crystal(DROP, X, y + lift - 0.04, Z, t, 0.016, 0.045, 0.016);
      const t2 = t + PI / n, u = Math.cos(t2), w = -Math.sin(t2); for (let j = 1; j < 5; j++) { const f = j / 5, d = 0.1 * Math.sin(f * PI), A1 = t + f * PI * 2 / n, R1 = R * (1 - 0.08 * Math.sin(f * PI)); a.crystal(DROP, x + Math.cos(A1) * R1, y + lift + 0.02 - d, z - Math.sin(A1) * R1, t, 0.012, 0.016, 0.012); }
      if (!lift) { a.crystal(DROP, x + u * R * 0.6, y - 0.24, z + w * R * 0.6, t, 0.018, 0.06, 0.018); a.crystal(DROP, x + u * R * 0.3, y - 0.42, z + w * R * 0.3, t, 0.016, 0.05, 0.016); } }
    a.crystal(DROP, x, y - 0.56, z, 0, 0.04, 0.065, 0.04);
  }
  chandeliers.forEach(([x, z, s]) => chandelier(x > 5.2 ? V : D, x, z, s * 1.12));
  { const k = D.k; // the settee where parties wait, a low table, and the floor staff's sideboard
    D.glb.push(["Sofa_01", 7.7, 0, 2.08, PI, 1.08], ["GothicCommode_01", 9.62, 0, 0.12, -PI / 2, 0.86], ["GothicCommode_01", 9.62, 0, 1.24, -PI / 2, 0.86], ["ArmChair_01", 1.1, 0, 6.28, PI * 0.86, 0.95], ["ArmChair_01", 3.72, 0, 6.28, PI * 1.14, 0.95], ["side_table_tall_01", 6.42, 0, 2.18, 0, 0.92], ["horse_statue_01", 6.42, 0.7, 2.18, 2.4, 1.5], ["side_table_tall_01", 4.8, 0, 6.6, 0.4, 1.1]);
    k.metal(BRASS, CYL, 7.7, 0.22, 1.15, 0, 0.05, 0.44, 0.05); k.metal(BRASS, DISC, 7.7, 0.02, 1.15, 0, 0.36, 0.03, 0.36); k.matte(0xece4d6, DISC, 7.7, 0.45, 1.15, 0, 0.66, 0.03, 0.66); k.metal(BRASS, RING, 7.7, 0.45, 1.15, 0, 0.66, 1, 0.66); k.metal(SILVER, URN, 7.7, 0.465, 1.15, 0, 0.7, 0.6, 0.7); bouquet(k, 7.7, 0.64, 1.15, 0.13, 14, [0xf3e6da, 0xe0a0a4, 0xc8606c]); for (let i = 0; i < 3; i++) k.matte([0x7a2030, 0x2c4a60, 0xd8c8a0][i], BOX, 7.5, 0.475 + i * 0.016, 1.3, 0.3 * i, 0.2, 0.014, 0.15);
    k.metal(SILVER, URN, 4.8, 0.84, 6.6, 0, 0.9, 0.9, 0.9); bouquet(k, 4.8, 1.12, 6.6, 0.24, 24, [0xf6eee2, 0xe8b8b4, 0xb8485c]);
    const T = 1.045 * 0.99; plates(k, 9.66, T, -0.22, 14); plates(k, 9.66, T, 0.1, 10); for (let j = 0; j < 8; j++) k.matte(0xf4eee2, BOX, 9.64, T + 0.01 + j * 0.018, 0.4, 0, 0.2, 0.015, 0.2); for (const z of [0.9, 1.22]) { k.metal(SILVER, DISC, 9.62, T + 0.006, z, 0, 0.32, 0.01, 0.32); k.metal(SILVER, CLOCHE, 9.62, T + 0.012, z, 0, 0.95, 0.95, 0.95); } CANDELABRA(k, 9.7, T, 1.56, PI / 2);
    // the cheese trolley: a brass frame, two shelves, a glass-domed board
    { const x = 6.15, z = 0.1, c = Math.cos(0.3), s = Math.sin(0.3), at = (u, v) => [x + u * c + v * s, z - u * s + v * c]; for (const y of [0.3, 0.78]) { k.matte(0x5a3422, BOX, x, y, z, 0.3, 0.95, 0.035, 0.52); for (const v of [-0.26, 0.26]) { const [X, Z] = at(0, v); k.metal(BRASS, BOX, X, y + 0.05, Z, 0.3, 0.95, 0.012, 0.012); } }
      for (const u of [-0.45, 0.45]) for (const v of [-0.25, 0.25]) { const [X, Z] = at(u, v); k.metal(BRASS, CYL, X, 0.46, Z, 0, 0.026, 0.8, 0.026); k.metal(BRASS, BALL, X, 0.87, Z, 0, 0.045, 0.045, 0.045); k.matte(0x1a1a1a, DISC, X, 0.05, Z, 0.3, 0.1, 0.03, 0.1, PI / 2); }
      [[-0.32, 0.02, 0xe8c26a, 0.24, 0.1], [-0.02, 0.08, 0xf3ead2, 0.18, 0.06], [0.28, 0.03, 0xd8942e, 0.22, 0.13], [0.02, -0.14, 0xe9e2cc, 0.13, 0.07], [-0.12, 0.19, 0xc8b89a, 0.1, 0.05], [0.3, -0.17, 0x9aa6b0, 0.12, 0.06]].forEach(([u, v, h, d, y]) => { const [X, Z] = at(u, v); k.matte(h, new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, false, 0.4, 5.3), X, 0.8 + y / 2, Z, 0.3, d, y, d); });
      for (let i = 0; i < 16; i++) { const [X, Z] = at(0.15 + rnd(-0.05, 0.05), -0.02 + rnd(-0.05, 0.05)); k.matte(i % 3 ? 0x4a1a36 : 0x6a2a4a, BALL, X, 0.815 + rnd(0, 0.045), Z, 0, 0.026, 0.026, 0.026); } const [X, Z] = at(-0.2, 0); plates(k, X, 0.32, Z, 8); const [X2, Z2] = at(0.2, 0); k.metal(SILVER, CLOCHE, X2, 0.32, Z2, 0, 0.9, 0.9, 0.9); D.shade(QUAD, x, 0.016, z, 0.3, 1.5, 1.0, 1, -PI / 2); }
    // the host's stand: a panelled desk with the book, a shaded lamp and a bell
    for (const dx of [-0.31, 0.31]) k.metal(BRASS, BOX, 0.4 + dx, 0.55, 6.07, 0, 0.02, 1.0, 0.02); k.matte(0x5a3422, BOX, 0.4, 0.58, 6.07, 0, 0.44, 0.76, 0.02); k.metal(BRASS, BALL, 0.4, 0.62, 6.055, 0, 0.16, 0.16, 0.03); k.matte(0x6a1622, BOX, 0.3, 1.146, 6.3, 0, 0.37, 0.016, 0.27); k.matte(0xf6f0e0, BOX, 0.3, 1.16, 6.3, 0, 0.34, 0.02, 0.24); k.matte(0x9a8a6a, BOX, 0.3, 1.171, 6.3, 0, 0.005, 0.004, 0.24); for (let i = 0; i < 6; i++) for (const d of [-0.085, 0.085]) k.matte(0x8a8070, BOX, 0.3 + d, 1.1705, 6.22 + i * 0.032, 0, 0.12, 0.002, 0.005);
    tableLamp(D, 0.6, 1.14, 6.34, 1); k.metal(BRASS, new THREE.SphereGeometry(1, 10, 5, 0, PI * 2, 0, PI / 2), 0.58, 1.145, 6.17, 0, 0.035, 0.028, 0.035);
    // champagne on ice, where there's room between the chairs
    for (const [x, z] of [[-4.12, -2.95], [2.42, -0.9], [-2.25, 3.0], [4.35, 3.6]]) bucket(D, x, z); bucket(V, 5.85, 6.35);
    // on the piano: candles
    CANDELABRA(k, PIX - 0.55, 1.01, PIZ - 0.45);
  }
  function tableLamp(a, x, y, z, s) { const k = a.k; k.metal(BRASS, lathe([[0.001, 0], [0.075, 0], [0.07, 0.015], [0.012, 0.03], [0.022, 0.1], [0.01, 0.2], [0.01, 0.27], [0.001, 0.27]], 12), x, y, z, 0, s, s, s); a.lit(SHADE, x, y + 0.29 * s, z, 0, s * 1.25, s * 1.15, s * 1.25, 0, 0, null, 0xffc678); k.metal(BRASS, RING, x, y + 0.215 * s, z, 0, 0.237 * s, 0.3, 0.237 * s); a.pool(QUAD, x, y + 0.012, z, 0, 0.9 * s, 0.9 * s, 1, -PI / 2, 0, null, 0x6a4218); halos.push(x, y + 0.3 * s, z); }
  function bucket(a, x, z) { const k = a.k; for (let i = 0; i < 3; i++) { const t = i * 2.09; k.metal(SILVER, CYL, x + Math.cos(t) * 0.09, 0.32, z + Math.sin(t) * 0.09, -t, 0.018, 0.66, 0.018, 0, 0.12); } k.metal(SILVER, RING, x, 0.3, z, 0, 0.2, 0.6, 0.2); k.metal(SILVER, lathe([[0.001, 0], [0.08, 0], [0.1, 0.05], [0.125, 0.22], [0.135, 0.23], [0.11, 0.2], [0.001, 0.19]], 16), x, 0.62, z); for (const s of [-1, 1]) k.metal(SILVER, RING, x + s * 0.135, 0.78, z, 0, 0.06, 0.5, 0.06, 0, PI / 2);
    for (let i = 0; i < 10; i++) k.matte(0xe4eef2, BOX, x + rnd(-0.07, 0.07), 0.82, z + rnd(-0.07, 0.07), rnd(0, 3), 0.035, 0.035, 0.035, rnd(0, 3)); k.matte(0x1a3a24, BOTTLE, x + 0.02, 0.74, z, 0, 1.35, 1.5, 1.35, 0.12, -0.22); k.metal(GILT, CYL, x + 0.075, 1.0, z + 0.03, 0, 0.036, 0.1, 0.036, 0.12, -0.22); a.shade(QUAD, x, 0.016, z, 0, 0.6, 0.6, 1, -PI / 2); }

  await breathe();
  /* ---------- the bar ---------- */
  { const k = B.k, o = batch(B.g, onyx), Z0 = 1.2, Z1 = 6.2, ZC = 3.7, T = 1.14;
    wallGroup(zones, "barStone", () => {
      part(MC.stone, BOX, MBX + 0.05, 1.105, ZC, 0, 0.87, 0.07, 5.24); part(MC.stone, BOX, -9.8, 1.075, ZC, 0, 0.46, 0.05, 5.04); part(MC.black, BOX, MBX, 0.09, ZC, 0, 0.7, 0.18, 5.06); part(C.woodDark, BOX, -9.82, 0.52, ZC, 0, 0.36, 1.04, 5);
      for (const z of [1.27, 2.89, 4.51, 6.13]) part(C.woodDark, BOX, -9.84, 2.1, z, 0, 0.3, 2.0, 0.14); part(C.woodDark, BOX, -9.8, 3.14, ZC, 0, 0.42, 0.14, 5.16); part(C.woodDark, BOX, -9.77, 3.24, ZC, 0, 0.5, 0.06, 5.28);
      for (const z of [2.08, 3.7, 5.32]) part(C.woodDark, ARCH, -9.86, 2.46, z, PI / 2, 1.0, 1, 1.6);
      for (const z of [1.8, 3.1, 4.4, 5.7]) { part(MC.velvet, new THREE.CylinderGeometry(0.21, 0.225, 1, 18), MBX + 0.8, 0.745, z, 0, 1, 0.1, 1); part(MC.velvet, STOOL_BACK, MBX + 0.83, 0.82, z); }
    }); B.g.add(zones.barStone);
    // the counter: onyx lit from inside, behind brass ribs; a foot rail on brackets
    o(QUAD, MBX + 0.303, 0.6, ZC, PI / 2, 5, 0.86, 1); for (const s of [-1, 1]) o(QUAD, MBX, 0.6, ZC + s * 2.503, s > 0 ? 0 : PI, 0.6, 0.86, 1, 0, 0, [0, 0, 0.12, 1]); k.matte(0x1b1410, BOX, MBX, 0.6, ZC, 0, 0.59, 0.86, 4.99);
    for (let i = 0; i <= 10; i++) { const z = Z0 + 0.02 + i * 0.496; k.metal(BRASS, BOX, MBX + 0.32, 0.61, z, 0, 0.04, 0.88, 0.035); if (i < 10) for (const y of [0.24, 0.97]) k.metal(BRASS, BOX, MBX + 0.313, y, z + 0.248, 0, 0.02, 0.018, 0.46); } k.metal(BRASS, BOX, MBX + 0.05, 1.058, ZC, 0, 0.84, 0.025, 5.2); k.metal(BRASS, BOX, MBX + 0.36, 0.185, ZC, 0, 0.03, 0.02, 5.06);
    k.metal(BRASS, CYL, MBX + 0.5, 0.24, ZC, 0, 0.045, 5.0, 0.045, PI / 2); for (let i = 0; i < 6; i++) { k.metal(BRASS, BOX, MBX + 0.43, 0.22, Z0 + 0.1 + i * 0.96, 0, 0.16, 0.025, 0.025); } for (const z of [Z0, Z1]) k.metal(BRASS, BALL, MBX + 0.5, 0.24, z, 0, 0.08, 0.08, 0.08);
    B.pool(QUAD, MBX + 0.95, 0.017, ZC, 0, 1.9, 6.4, 1, -PI / 2, 0, null, 0x8a5018);
    for (const z of [1.8, 3.1, 4.4, 5.7]) { const x = MBX + 0.8; k.metal(BRASS, lathe([[0.001, 0.035], [0.05, 0.035], [0.19, 0.012], [0.2, 0]], 18), x, 0, z); k.metal(BRASS, CYL, x, 0.36, z, 0, 0.05, 0.7, 0.05); k.metal(BRASS, RING, x, 0.3, z, 0, 0.38, 1, 0.38); for (const a of [0, 1.57]) k.metal(BRASS, BOX, x, 0.3, z, a, 0.38, 0.014, 0.014); k.metal(BRASS, RING, x, 0.69, z, 0, 0.45, 1, 0.45); B.shade(QUAD, x, 0.016, z, 0, 0.75, 0.75, 1, -PI / 2); }
    // the back bar: three lit arches, glass shelves edged in brass, cupboards below, the name above
    [2.08, 3.7, 5.32].forEach((z, i) => { o(QUAD, -9.97, 2.0, z, PI / 2, 1.5, 1.9, 1, 0, 0, [i * 0.33, 0, i * 0.33 + 0.3, 1]); for (const y of [1.4, 2.0]) { k.metal(BRASS, BOX, -9.8, y, z, 0, 0.32, 0.022, 1.48); B.lit(BOX, -9.93, y - 0.015, z, 0, 0.02, 0.012, 1.46, 0, 0, null, 0xffe0a8); } k.metal(BRASS, BOX, -9.84, 2.46, z, 0, 0.26, 0.022, 1.46);
      k.metal(GILT, new THREE.TorusGeometry(0.7, 0.016, 5, 18, PI).scale(1, 0.714, 1), -9.69, 2.46, z, PI / 2); for (const d of [-0.37, 0.37]) { k.matte(0x4c2e1e, BOX, -9.63, 0.55, z + d, 0, 0.02, 0.8, 0.66); k.matte(0x2c190f, BOX, -9.622, 0.55, z + d, 0, 0.016, 0.62, 0.48); k.metal(BRASS, BALL, -9.605, 0.6, z + d * 0.2, 0, 0.035, 0.035, 0.035); } });
    for (const z of [1.27, 2.89, 4.51, 6.13]) { k.metal(GILT, BOX, -9.68, 3.02, z, 0, 0.05, 0.09, 0.19); k.metal(GILT, BOX, -9.68, 1.14, z, 0, 0.04, 0.05, 0.18); for (const d of [-0.035, 0, 0.035]) k.metal(0x8a6a34, BOX, -9.687, 2.06, z + d, 0, 0.01, 1.6, 0.01); }
    for (let z = Z0; z <= Z1; z += 0.16) k.metal(GILT, BOX, -9.58, 3.14, z, 0, 0.03, 0.06, 0.07); k.matte(0x182a22, BOX, -9.86, 3.4, ZC, 0, 0.1, 0.27, 1.5); k.art("brass", -9.8, 3.4, ZC, PI / 2, 0.95, 0.22); for (const s of [-1, 1]) k.metal(GILT, BALL, -9.82, 3.4, ZC + s * 0.82, 0, 0.08, 0.2, 0.2);
    B.glb.push(["brass_vase_02", -9.82, 2.475, 1.75, 0, 0.75], ["horse_statue_01", -9.82, 2.475, 2.3, 1.2, 1.5], ["antique_ceramic_vase_01", -9.82, 2.475, 3.35, 0, 0.75], ["brass_vase_04", -9.82, 2.475, 3.7, 0.6, 1.9], ["antique_ceramic_vase_01", -9.82, 2.475, 4.05, 1, 0.75], ["horse_statue_01", -9.82, 2.475, 5.1, 1.9, 1.5], ["brass_vase_02", -9.82, 2.475, 5.65, 2, 0.75]);
    { const spots = [], bay = z => [1.27, 2.89, 4.51, 6.13].every(p => Math.abs(z - p) > 0.13); let i = 0; for (const y of [0, 1]) for (const dx of [-0.06, 0.06]) for (let z = 1.42; z <= 5.98; z += 0.105) if (bay(z) && rnd() < 0.9) spots.push([-9.8 + dx, 1.412 + y * 0.6, z, y ? [0, 1, 2, 4, 1][i++ % 5] : [3, 3, 2, 4, 3, 1][i++ % 6]]); B.g.add(PROPS.bottles(spots));
      const row = []; for (let z = 1.42; z <= 5.98; z += 0.1) if (bay(z)) row.push([-9.72, 1.1, z], [-9.83, 1.1, z + 0.05]); for (const z of [2.72, 2.82, 2.92, 4.75, 4.85]) row.push([MBX - 0.24, T, z]); B.g.add(PROPS.glassRow(row)); }
    // on the counter: the espresso machine and its cups
    { const x = MBX - 0.06, z = 1.42; k.metal(BRASS, lathe([[0.001, 0], [0.15, 0], [0.16, 0.03], [0.13, 0.05], [0.13, 0.08], [0.001, 0.08]], 18), x, T, z); k.metal(0xb4482e, lathe([[0.125, 0], [0.13, 0.04], [0.13, 0.36], [0.125, 0.4]], 18), x, T + 0.08, z); for (const y of [0.1, 0.27, 0.46]) k.metal(BRASS, RING, x, T + y, z, 0, 0.264, 1, 0.264); k.metal(BRASS, new THREE.SphereGeometry(1, 16, 6, 0, PI * 2, 0, PI / 2), x, T + 0.48, z, 0, 0.128, 0.1, 0.128); k.metal(BRASS, CYL, x, T + 0.6, z, 0, 0.03, 0.06, 0.03);
      k.metal(BRASS, BALL, x, T + 0.67, z, 0, 0.05, 0.08, 0.05); for (const s of [-1, 1]) k.metal(BRASS, LEAF, x, T + 0.7, z + s * 0.06, 0, 0.012, 0.03, 0.065, s * 0.5); k.metal(SILVER, BOX, x - 0.16, T + 0.22, z, 0, 0.1, 0.05, 0.06); k.matte(0x1a1210, CYL, x - 0.26, T + 0.2, z, 0, 0.025, 0.14, 0.025, 0, PI / 2 - 0.15); k.metal(SILVER, tube([[0, 0, 0], [-0.05, 0, 0.06], [-0.07, -0.16, 0.08]], 0.007), x - 0.1, T + 0.27, z + 0.08); k.metal(SILVER, DISC, x, T + 0.31, z + 0.128, 0, 0.055, 0.02, 0.055, PI / 2);
      for (let i = 0; i < 6; i++) k.matte(0xf6f1e6, lathe([[0.001, 0], [0.018, 0], [0.03, 0.045], [0.024, 0.045], [0.001, 0.01]], 9), x + 0.24 - (i % 2) * 0.07, T + (i > 3 ? 0.045 : 0), z - 0.14 + (i % 4 > 1 ? 0.075 : 0)); }
    // the cocktail station: a mat, shakers, a mixing glass and spoon, a jigger, jars of cherries and olives
    { const x = MBX - 0.2; k.matte(0x1c1a18, BOX, x, T + 0.006, 3.3, 0, 0.26, 0.012, 0.62); for (const z of [3.08, 3.2]) { k.metal(SILVER, lathe([[0.001, 0], [0.034, 0], [0.045, 0.14], [0.045, 0.15], [0.028, 0.19], [0.026, 0.225], [0.001, 0.23]], 12), x, T + 0.012, z); } k.metal(0xd8e4e4, lathe([[0.001, 0], [0.045, 0], [0.05, 0.14], [0.046, 0.14], [0.041, 0.01]], 12), x + 0.03, T + 0.012, 3.34); k.metal(SILVER, CYL, x + 0.045, T + 0.15, 3.34, 0, 0.007, 0.28, 0.007, 0, 0.12); k.metal(BRASS, lathe([[0.024, 0], [0.006, 0.05], [0.02, 0.085]], 9), x - 0.04, T + 0.012, 3.44);
      for (const [z, c] of [[3.52, 0x7a1424], [3.62, 0x6f7c34]]) { k.matte(c, CYL, x, T + 0.055, z, 0, 0.07, 0.08, 0.07); k.metal(BRASS, CYL, x, T + 0.105, z, 0, 0.076, 0.018, 0.076); } }
    [[3, 0], [2, 0.112], [1, 0.224]].forEach(([n, y]) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.metal(0xf0dca0, COUPE, MBX + 0.08 + (i - (n - 1) / 2) * 0.1, T + y, 3.75 + (j - (n - 1) / 2) * 0.1); }); // champagne in a tower
    tableLamp(B, MBX - 0.05, T, 6.02, 1.15); tableLamp(B, MBX - 0.22, T, 4.05, 0.85); for (const z of [2.12, 3.42, 4.72, 5.38]) { k.matte(0x4a1420, BOX, MBX + 0.27, T + 0.004, z, 0.15, 0.13, 0.007, 0.2); k.metal(BRASS, BOX, MBX + 0.27, T + 0.009, z, 0.15, 0.08, 0.003, 0.02); }
    B.shade(QUAD, MBX, 0.015, ZC, 0, 1.6, 6.2, 1, -PI / 2);
    for (const z of [2.2, 3.7, 5.2]) { k.metal(BRASS, CYL, MBX - 0.1, 3.05, z, 0, 0.014, 1.1, 0.014); k.metal(BRASS, lathe([[0.02, 0.1], [0.05, 0.06], [0.055, 0]], 12), MBX - 0.1, 2.44, z); B.lit(new THREE.IcosahedronGeometry(0.1, 2), MBX - 0.1, 2.36, z, 0, 1, 1, 1, 0, 0, null, 0xffe2b0); halos.push(MBX - 0.1, 2.36, z, MBX - 0.1, 2.36, z); } // globes on brass rods
    o.done();
  }

  await breathe();
  /* ---------- the private room ---------- */
  { const k = V.k, S0 = 0.89; // the sideboard under the pictures: candles, flowers, decanters on a tray
    k.matte(OAK, BOX, 7.65, 0.44, 2.94, 0, 1.9, 0.84, 0.36); k.matte(0xe2d8c8, BOX, 7.65, 0.875, 2.94, 0, 1.98, 0.03, 0.42); k.metal(GILT, BOX, 7.65, 0.845, 2.95, 0, 1.94, 0.02, 0.4); for (const d of [-0.63, 0, 0.63]) { k.matte(0x4c2e1e, BOX, 7.65 + d, 0.44, 3.125, 0, 0.56, 0.68, 0.02); k.matte(0x2c190f, BOX, 7.65 + d, 0.44, 3.137, 0, 0.42, 0.52, 0.012); k.metal(GILT, BALL, 7.65 + d + 0.24, 0.46, 3.15, 0, 0.035, 0.035, 0.035); }
    CANDELABRA(k, 6.85, S0, 2.94); CANDELABRA(k, 8.45, S0, 2.94); k.metal(GILT, URN, 7.65, S0, 2.94, 0, 1, 0.95, 1); bouquet(k, 7.65, S0 + 0.29, 2.94, 0.24, 26, [0xf6eee2, 0xe8b0b0, 0xb03a50, 0xf0d8b0]);
    k.metal(SILVER, DISC, 8.08, S0 + 0.005, 2.96, 0, 0.36, 0.01, 0.24); for (const [d, c] of [[-0.08, 0x6a1420], [0.08, 0xb8742a]]) { k.metal(c, DECANTER, 8.08 + d, S0 + 0.01, 2.96, 0, 0.8, 0.8, 0.8); k.metal(0xf0f0ea, BALL, 8.08 + d, S0 + 0.22, 2.96, 0, 0.045, 0.055, 0.045); }
    // against the far wall: a console, a tall gilt mirror and a clock between candles; a bust on a marble column in the corner
    V.glb.push(["ClassicConsole_01", 9.66, 0, 4.86, -PI / 2, 1.05], ["mantel_clock_01", 9.72, 0.98, 4.86, -PI / 2, 1.2], ["marble_bust_01", 9.5, 1.12, 3.2, -PI / 4, 1.15]); A.right.glb.push(["ornate_mirror_01", 9.95, 2.2, 4.86, -PI / 2, 2.0, 1.95, 1.6]);
    for (const z of [4.36, 5.36]) CANDELABRA(k, 9.68, 0.98, z, PI / 2); k.matte(0xe4dccc, lathe([[0.001, 0], [0.2, 0], [0.2, 0.1], [0.15, 0.13], [0.13, 0.2], [0.12, 0.95], [0.15, 1.0], [0.19, 1.04], [0.19, 1.12], [0.001, 1.12]], 16), 9.5, 0, 3.2); V.shade(QUAD, 9.5, 0.016, 3.2, 0, 0.9, 0.9, 1, -PI / 2);
    // on the table: silver candelabra either side of a long, low bowl of roses
    const t = tables.find(t => t.room === "private"); if (t) { const y = 0.79; k.metal(SILVER, URN, t.x, y, t.z, 0, 1.2, 0.36, 0.9); bouquet(k, t.x, y + 0.08, t.z, 0.2, 26, [0xf6eee2, 0xe8b0b0, 0xb03a50]); for (const s of [-1, 1]) { CANDELABRA(k, t.x + s * 0.4, y, t.z, PI / 2); halos.push(t.x + s * 0.4, y + 0.42, t.z); } }
  }

  await breathe();
  /* ---------- the tables ---------- */
  const settings = new THREE.Group(), before = new THREE.Group(); group.add(settings); settings.add(before);
  const indoors = tables.filter(t => t.room === "dining" || t.room === "private"), cl = (a, ...m) => a.push(mx(...m).clone());
  const under = [], over = [], chairs = { d: [], p: [] }, chargers = [], flutes = [], sides = [], spoons = [], mitres = [];
  for (const t of indoors) {
    const r = t.r, a = t.room === "private" ? V : D; cl(under, t.x, 0, t.z, 0, r / 0.55, 1, r / 0.55); cl(over, t.x, 0.782, t.z, t.x * 0.7, r + 0.012, 1, r + 0.012); a.shade(QUAD, t.x, 0.0165, t.z, 0, r * 3.1, r * 3.1, 1, -PI / 2);
    for (const s of t.seats) {
      cl(t.room === "private" ? chairs.p : chairs.d, s.x, 0, s.z, s.ry, 1.08, 1.04, 1.02); a.shade(QUAD, s.x, 0.0175, s.z, s.ry, 0.85, 0.9, 1, -PI / 2);
      const p = PROPS.place(t, s), at = (u, v, y = 0) => [p.x + p.rx * u + p.fx * v, p.y + y, p.z + p.rz * u + p.fz * v], g = at(0.045, 0.2);
      cl(chargers, ...at(0, 0, -0.002)); cl(flutes, ...g); cl(mitres, ...at(0, 0, 0.09), s.ry); cl(spoons, ...at(0, 0.187, 0.003), s.ry + PI / 2, 0.8, 1, 0.8); cl(spoons, ...at(0.207, 0, 0.003), s.ry);
      if (t.seats.length !== 4) cl(sides, ...at(-0.21, 0.13));
    }
  }
  const silver = std(SILVER, { roughness: 0.22, metalness: 0.95 }), glass = new THREE.MeshStandardMaterial({ color: 0xe6eef0, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.34, envMapIntensity: 2.6, side: THREE.DoubleSide, depthWrite: false });
  many(group, drape(0.55, 0.55, true, 0.775, 0.012, 0.05), std(0xb59a68, { roughness: 0.55, map: C.cloth.map, side: THREE.DoubleSide }), under, true);
  many(group, OVERCLOTH, std(0xf4eee2, { roughness: 0.95, map: C.cloth.map, side: THREE.DoubleSide }), over);
  many(settings, CHARGER, std(0xb98c3c, { roughness: 0.5, metalness: 0.55 }), chargers); many(settings, FLUTE, glass, flutes); many(settings, SIDE, std(0xfaf6ee, { roughness: 0.3 }), sides); many(settings, SPOON, silver, spoons); many(before, MITRE, std(0xfaf5ea, { roughness: 0.9, side: THREE.DoubleSide }), mitres);
  // plain velvet chairs stand in until the models arrive
  const spare = new THREE.Group(); group.add(spare); many(spare, CHAIR_BACK, MC.velvet, [...chairs.d, ...chairs.p].map(m => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.48, -0.23)))); many(spare, BOX, MC.velvet, [...chairs.d, ...chairs.p].map(m => m.clone().multiply(new THREE.Matrix4().makeScale(0.46, 0.5, 0.46).setPosition(0, 0.25, 0))));

  await breathe();
  /* ---------- finish ---------- */
  for (const [x, z, w, d] of [[PIX, PIZ, 2.2, 2.8], [0.4, 6.3, 1.1, 0.9], [7.7, 2.1, 2.3, 1.1], [9.62, 0.68, 0.9, 2.9], [1.1, 6.28, 1.2, 1.2], [3.72, 6.28, 1.2, 1.2], [7.7, 1.15, 0.9, 0.9]]) D.shade(QUAD, x, 0.018, z, 0, w, d, 1, -PI / 2);
  for (const a of sets) for (const n of ["lit", "pool", "silk", "rug", "crystal", "paint", "shade"]) a[n].done();
  const flames = A.front.fire.done();
  const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(halos, 3)), new THREE.PointsMaterial({ size: 0.34, map: soft, color: 0x7a5426, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(dots);

  let asked = false;
  return {
    // called once the kits are merged: small things cast no real shadow (the soft ones drawn under the furniture do), which spares a phone three passes over them
    settle() { for (const a of sets) a.g.traverse(o => { if (o.isMesh && o.material.vertexColors) o.castShadow = false; }); },
    // the models, the first time Il Margine is on screen
    arrive(then) {
      if (asked) return; asked = true;
      new THREE.TextureLoader().load(new URL("../art/3d/margine/paintings.jpg", import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; canvas.map = t; canvas.color.setHex(0xffffff); canvas.needsUpdate = true; }, undefined, () => {});
      new GLTFLoader().loadAsync(new URL("../art/props/margine.glb", import.meta.url).href).then(({ scene }) => {
        const geos = {}; let mat; scene.updateMatrixWorld(true);
        scene.traverse(o => { if (!o.isMesh) return; mat = o.material; const g = new THREE.BufferGeometry(); g.setIndex([...o.geometry.index.array]); // the file packs its numbers small: back to floats, so they can be moved and merged
          for (const [n, w] of [["position", 3], ["normal", 3], ["uv", 2]]) { const a = o.geometry.attributes[n], f = new Float32Array(a.count * w); for (let i = 0; i < a.count; i++) for (let j = 0; j < w; j++) f[i * w + j] = a.getComponent(i, j); g.setAttribute(n, new THREE.BufferAttribute(f, w)); } geos[o.name] = g.applyMatrix4(o.matrixWorld); });
        mat.envMapIntensity = 1.3; mat.map.anisotropy = 4;
        for (const a of sets) if (a.glb.length) { const m = new THREE.Mesh(mergeGeometries(a.glb.map(([id, x, y, z, ry, s, sy = s, sz = s]) => geos[id].clone().applyMatrix4(mx(x, y, z, ry, s, sy, sz)))), mat); m.castShadow = m.receiveShadow = true; a.g.add(m); }
        many(D.g, geos.dining_chair_02, mat, chairs.d, true); many(V.g, geos.dining_chair_02, mat, chairs.p, true); group.remove(spare); then();
      }).catch(() => {}); // the plain chairs stay
    },
    // the lamps follow the room's own level and the hour (up: 1 in the evening, less by day); napkins stand folded on the plates until the doors open
    dim(k, phase, up) { const q = Math.min(1, up); lamp.color.setScalar(0.35 + 1.0 * up); pool.color.setScalar(k * k * q); onyx.color.setScalar(0.15 + 0.8 * k * q); crystal.emissiveIntensity = k * q; dots.material.opacity = k * q; before.visible = phase === "prep" || phase === "closed"; if (flames) flames.visible = phase !== "closed"; settings.visible = phase !== "close"; },
    tick(t) { if (flames && flames.visible) fire.color.setScalar(0.85 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23.3) * 0.07); }
  };
}
