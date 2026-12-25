/* Mise: the food, tableware and kitchen props in the 3D cameras. js/room3d.js builds the rooms and calls in here for what stands on
   the tables, counters and shelves:
     dish(name)       a plated dish: ChatGPT's photo from above laid over a modelled plate, with the food raised off it
     bottles(spots)   real bottle shapes with foil, glass and a label, instanced; five kinds
     lay(tables)      a place setting at every seat (wine glass, water glass, knife, fork, napkin)
     wine(red)        what's in a guest's glass
     dressRooms(...)  boards, vegetables, bowls, pots, pans, cakes and jugs from Poly Haven's CC0 models (art/props/props.glb)
   Everything here is shared or instanced, so a full room costs a phone a handful of draws. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
const at = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(s));

/* ---------- plated dishes ---------- */
// how far each dish stands off the plate, in metres; pizzas also get a raised crust
const RISE = { margherita: 0.007, diavola: 0.007, funghi: 0.007, carbonara: 0.034, "prawn-linguine": 0.03, agnolotti: 0.022, "garlic-bread": 0.026, "fried-olives": 0.034, "market-fish": 0.024, steak: 0.026, tiramisu: 0.042, crumbs: 0 };
const PIZZA = new Set(["margherita", "diavola", "funghi"]);
export const PLATE_R = 0.155;
const RINGS = 9, SEGS = 24, EDGE = 0.9; // the plate's edge in the photos, as a share of half their width
function plateGeo(name, img) {
  const n = 64, c = document.createElement("canvas"); c.width = c.height = n;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data;
  const food = (u, v) => { // 0 on bare china, 1 on food: colour or darkness, averaged over a few pixels
    let s = 0, l = 0, k = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const q = 4 * (Math.min(n - 1, Math.max(0, Math.round(v * n) + j)) * n + Math.min(n - 1, Math.max(0, Math.round(u * n) + i)));
      const hi = Math.max(d[q], d[q + 1], d[q + 2]), lo = Math.min(d[q], d[q + 1], d[q + 2]);
      s += Math.min(1, Math.max(0, ((hi - lo) / 255 - 0.12) * 5) + Math.max(0, (120 - hi) / 90)); l += hi / 255; k++;
    }
    return [s / k, l / k];
  };
  const pos = [], uv = [], idx = [], rise = RISE[name] || 0, pizza = PIZZA.has(name);
  const put = (r, a, y, ru = r) => { const cx = Math.cos(a), cz = Math.sin(a); pos.push(cx * r * PLATE_R, y, cz * r * PLATE_R); uv.push(0.5 + cx * ru * EDGE / 2, 0.5 - cz * ru * EDGE / 2); };
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEGS; j++) {
    const r = i / RINGS, a = j / SEGS * Math.PI * 2, rim = Math.max(0, (r - 0.68) / 0.32);
    let y = 0.006 + rim * rim * 0.014;
    if (pizza) { if (r < 0.95) y = Math.max(y, 0.012 + 0.013 * Math.exp(-(((r - 0.82) / 0.09) ** 2)) + (1 - food(0.5 + Math.cos(a) * r * EDGE / 2, 0.5 + Math.sin(a) * r * EDGE / 2)[1]) * 0.004); }
    else if (rise && r < 0.93) { const [f, l] = food(0.5 + Math.cos(a) * r * EDGE / 2, 0.5 + Math.sin(a) * r * EDGE / 2); y += f * rise * (0.7 + 0.5 * l) * (1 - 0.45 * r); }
    put(r, a, y);
  }
  for (let j = 0; j <= SEGS; j++) put(0.72, j / SEGS * Math.PI * 2, 0, 0.8); // the underside, down to the foot
  const w = SEGS + 1;
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j < SEGS; j++) { const p = i * w + j; idx.push(p, p + 1, p + w, p + 1, p + w + 1, p + w); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
const ART = new URL("../art/3d/web/", import.meta.url).href, dishes = {}, waiting = {};
function load(name) {
  waiting[name] = [];
  new THREE.TextureLoader().load(ART + "plate-" + name + ".webp", t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    dishes[name] = { geo: plateGeo(name, t.image), mat: new THREE.MeshStandardMaterial({ map: t, color: 0xf4f0ea, roughness: 0.42 }) };
    waiting[name].forEach(m => { m.geometry = dishes[name].geo; m.material = dishes[name].mat; });
  }, undefined, () => {});
}
Object.keys(RISE).forEach(load);
export const MAINS = Object.keys(RISE).filter(n => n !== "crumbs" && n !== "tiramisu"), FINE = MAINS.filter(n => !PIZZA.has(n)), STARTERS = ["garlic-bread", "fried-olives"];
const bare = lathe([[0.001, 0.006], [0.1, 0.006], [0.155, 0.02], [0.112, 0]], 24), china = std(0xfaf6ee, { roughness: 0.3 });
// an empty plate until the photo is in, then the dish
export function setDish(mesh, name) { const d = dishes[name]; if (d) { mesh.geometry = d.geo; mesh.material = d.mat; } else waiting[name].push(mesh); }
export function dish(name) { const m = new THREE.Mesh(bare, china); m.receiveShadow = true; m.rotation.y = Math.random() * 6.3; setDish(m, name); return m; }

/* ---------- glasses, cutlery, napkins ---------- */
const glassM = new THREE.MeshStandardMaterial({ color: 0xe6eef0, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.34, envMapIntensity: 2.6, side: THREE.DoubleSide, depthWrite: false });
const WINE = lathe([[0.034, 0.001], [0.004, 0.007], [0.004, 0.092], [0.034, 0.115], [0.04, 0.15], [0.031, 0.2]], 8);
const TUMBLER = lathe([[0.001, 0.003], [0.028, 0.002], [0.035, 0.1]], 8);
const FILL = lathe([[0.001, 0.099], [0.019, 0.102], [0.035, 0.126], [0.0365, 0.142], [0.001, 0.142]], 8);
const reds = std(0x5a0a18, { roughness: 0.12 }), whites = std(0xe2c766, { roughness: 0.1, transparent: true, opacity: 0.8 });
export function wine(red = Math.random() < 0.6) { return new THREE.Mesh(FILL, red ? reds : whites); }
// flat silver, seen from a security camera: the outline and the shine are what count
function flat(pts) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.004, 0); }
const KNIFE = flat([[-0.007, -0.1], [0.007, -0.1], [0.006, 0], [0.011, 0.02], [0.009, 0.09], [0, 0.11], [-0.006, 0.09]]);
const FORK = mergeGeometries([flat([[-0.006, -0.1], [0.006, -0.1], [0.004, 0.02], [0.013, 0.045], [0.013, 0.06], [-0.013, 0.06], [-0.013, 0.045], [-0.004, 0.02]]), ...[-0.0105, 0, 0.0105].map(x => flat([[x - 0.0025, 0.06], [x + 0.0025, 0.06], [x + 0.0015, 0.1], [x - 0.0015, 0.1]]))]);
const silver = std(0xe4e2dc, { roughness: 0.22, metalness: 0.95 }), linen = std(0xd9c9a8, { roughness: 0.95 }), linenRed = std(0x8f2f2a, { roughness: 0.95 });
const NAPKIN = new THREE.BoxGeometry(0.075, 0.008, 0.17);

/* where a seat's plate goes: straight in front of the guest, `reach` metres from the middle of the chair, so it always sits on the cloth.
   fx, fz point across the table from the guest; rx, rz to the guest's right. */
export function place(t, s) {
  const fx = Math.sin(s.ry), fz = Math.cos(s.ry), d = s.reach || t.reach || 0.41, y = t.top || 0.785;
  return { x: s.x + fx * d, z: s.z + fz * d, y, fx, fz, rx: -fz, rz: fx };
}
export function glassSpot(p) { return [p.x + p.fx * 0.155 + p.rx * 0.12, p.y, p.z + p.fz * 0.155 + p.rz * 0.12]; }
function many(geo, mat, list, shadow) {
  const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = !!shadow; m.receiveShadow = !mat.transparent; m.renderOrder = mat.transparent ? 2 : 0; return m;
}
export function lay(tables, fine) {
  const g = new THREE.Group(), glasses = [], waters = [], knives = [], forks = [], napkins = [];
  for (const t of tables) for (const s of t.seats) {
    const at_ = s.laid = {}; at_.glass = [null, glasses.length]; if (t.room !== "bar") at_.fork = [null, forks.length]; // which glass and fork are this seat's, so a guest can pick them up (people3d.js)
    const p = place(t, s), side = k => [p.x + p.rx * k, p.y, p.z + p.rz * k], w = glassSpot(p);
    glasses.push(at(w[0], w[1], w[2]).clone());
    if (t.room === "bar") continue;
    waters.push(at(w[0] + p.rx * 0.075 - p.fx * 0.045, p.y, w[2] + p.rz * 0.075 - p.fz * 0.045).clone());
    const k = side(0.185), f = side(-0.19); // on a napkin to the left, the fork; to the right, the knife
    knives.push(at(k[0], p.y, k[2], s.ry).clone()); napkins.push(at(f[0], p.y + 0.004, f[2], s.ry).clone()); forks.push(at(f[0], p.y + 0.008, f[2], s.ry).clone());
  }
  const forkM = many(FORK, silver, forks), wineM = many(WINE, glassM, glasses); wineM.frustumCulled = forkM.frustumCulled = false;
  g.add(many(NAPKIN, fine ? linen : linenRed, napkins), many(KNIFE, silver, knives), forkM, many(TUMBLER, glassM, waters), wineM);
  for (const t of tables) for (const s of t.seats) { s.laid.glass[0] = wineM; if (s.laid.fork) s.laid.fork[0] = forkM; }
  return g;
}
// spare glasses, on the bar and the shelves behind it
export function glassRow(list) { return many(WINE, glassM, list.map(([x, y, z]) => at(x, y, z).clone())); }

/* ---------- bottles ---------- */
// one column each on a drawn sheet: glass, shoulder light, foil and label. Made-up labels.
const KINDS = [
  { glass: "#1c2a17", foil: "#6d1522", label: "#efe6cf", ink: "#5a1a20", pts: [[0.001, 0], [0.037, 0.002], [0.038, 0.19], [0.03, 0.215], [0.0145, 0.24], [0.014, 0.298], [0.001, 0.3]] },
  { glass: "#26331a", foil: "#1d1d1f", label: "#e9e2d2", ink: "#2a2a2a", pts: [[0.001, 0], [0.04, 0.002], [0.04, 0.15], [0.032, 0.19], [0.015, 0.245], [0.014, 0.302], [0.001, 0.304]] },
  { glass: "#8a8a3a", foil: "#c9a648", label: "#f6f3ea", ink: "#2f5a3a", pts: [[0.001, 0], [0.036, 0.002], [0.036, 0.15], [0.026, 0.21], [0.014, 0.265], [0.0135, 0.326], [0.001, 0.328]] },
  { glass: "#8a4a16", foil: "#20140c", label: "#d9b777", ink: "#3a1c0c", pts: [[0.001, 0], [0.044, 0.002], [0.044, 0.16], [0.036, 0.19], [0.015, 0.205], [0.015, 0.25], [0.02, 0.252], [0.02, 0.275], [0.001, 0.276]] },
  { glass: "#16301f", foil: "#d2b060", label: "#f1e3b8", ink: "#6a4a12", pts: [[0.001, 0], [0.042, 0.002], [0.042, 0.15], [0.034, 0.19], [0.018, 0.235], [0.017, 0.29], [0.02, 0.3], [0.001, 0.316]] }
];
const bottleM = (() => {
  const w = 64, h = 256, c = document.createElement("canvas"); c.width = w * 5; c.height = h; const x = c.getContext("2d");
  KINDS.forEach((k, i) => {
    const X = i * w; x.fillStyle = k.glass; x.fillRect(X, 0, w, h);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(0.45, "rgba(255,255,255,.05)"); g.addColorStop(1, "rgba(0,0,0,.35)"); x.fillStyle = g; x.fillRect(X, 0, w, h);
    x.fillStyle = k.foil; x.fillRect(X, 0, w, h * 0.2); x.fillStyle = "rgba(255,255,255,.25)"; x.fillRect(X, h * 0.185, w, 2);
    for (const dx of [2, 34]) { // a label front and back, so one always shows
      x.fillStyle = k.label; x.fillRect(X + dx, h * 0.56, 27, h * 0.27); x.fillStyle = k.ink; x.fillRect(X + dx + 4, h * 0.6, 19, 3); x.fillRect(X + dx + 7, h * 0.64, 13, 2);
      x.beginPath(); x.arc(X + dx + 13.5, h * 0.71, 6, 0, 7); x.fill(); x.fillRect(X + dx + 4, h * 0.78, 19, 2);
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.16, metalness: 0.05, envMapIntensity: 1.5 });
})();
const BOTTLES = KINDS.map((k, i) => { const g = lathe(k.pts, 8), p = g.attributes.position, u = g.attributes.uv, top = k.pts[k.pts.length - 1][1]; for (let j = 0; j < u.count; j++) u.setXY(j, (i + 0.02 + 0.96 * u.getX(j)) / 5, p.getY(j) / top); return g; });
// spots: [x, y, z, kind, lying down]; a bottle lying in a rack points its neck into the room (+x)
export function bottles(spots) {
  const g = new THREE.Group();
  KINDS.forEach((_, i) => {
    const list = spots.filter(s => s[3] === i); if (!list.length) return;
    g.add(many(BOTTLES[i], bottleM, list.map(s => (s[4] ? at(s[0], s[1], s[2], 0, 1, 0, -Math.PI / 2) : at(s[0], s[1], s[2], Math.random() * 6.3)).clone())));
  });
  return g;
}

/* ---------- a posy for a table: seven blooms and some leaves in a small vase (the vase comes with the props) ---------- */
const BLOOM = new THREE.IcosahedronGeometry(1, 1), blooms = [0xf3ece0, 0xe7a5ac, 0xc95a6c].map(c => std(c, { roughness: 0.85 })), leaf = std(0x3f5c33, { roughness: 0.8 });
export function posy(part, x, y, z) {
  for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? 0.034 : 0; part(blooms[i % 3], BLOOM, x + Math.cos(a) * r, y + 0.15 + (i ? 0 : 0.018), z + Math.sin(a) * r, a, 0.021, 0.017, 0.021); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.5; part(leaf, BLOOM, x + Math.cos(a) * 0.045, y + 0.132, z + Math.sin(a) * 0.045, -a, 0.026, 0.005, 0.012, 0, 0.5); }
}

/* ---------- Poly Haven's models: loaded once, placed by the lists below, merged into one mesh a room ---------- */
// id, x, y, z, turn, scale, tip about x, tip about z
const PRONTO = () => {
  const L = [], add = (...a) => L.push(a), B = 0.9; // B: the back counter's top
  // the back counter, left to right: vegetables being cut, dough bowls, sauce pots, bread, crates below the shelf
  add("wooden_cutting_board", -1.9, B, -6.72, 0.1, 1.15); add("yellow_onion", -1.98, B + 0.045, -6.72, 0, 1.2); add("yellow_onion", -1.8, B + 0.045, -6.66, 2, 1.1); add("yellow_onion", -1.84, B + 0.045, -6.8, 4, 1.15);
  add("wooden_bowl_01", -1.25, B, -6.75, 0, 1.15); for (const [x, z, y] of [[-0.06, 0, 0.06], [0.05, 0.05, 0.06], [0.04, -0.06, 0.06], [0, 0, 0.12]]) add("lemon", -1.25 + x, B + y + 0.05, -6.75 + z, x * 40, 1.1, 1.4, x * 9);
  add("brass_pot_01", -0.5, B, -6.76, 0.4, 1.1); add("brass_pot_02", 0.05, B, -6.74, 0.2, 1.1); add("pot_enamel_01", 0.65, B, -6.74, 0.5, 1.25);
  add("metal_jug", 1.15, B, -6.78, 2.2, 1.05); add("wooden_cutting_board", 1.75, B, -6.74, 0, 1.2); add("hamburger_buns", 1.75, B + 0.045, -6.78, 0.1, 1.05); add("hamburger_buns", 1.75, B + 0.045, -6.67, 0.2, 1);
  add("wooden_cutting_board", 2.5, B, -6.72, -0.15, 1.15); add("wooden_spoon", 2.75, B + 0.045, -6.68, 0.9, 1.2); add("food_pomegranate_01", 2.4, B + 0.045, -6.72, 0, 1); add("food_lime_01", 2.54, B + 0.045, -6.66, 1, 1.1);
  add("wooden_bowl_02", 3.0, B, -6.7, 0, 1.6); add("wooden_bowl_02", 3.28, B, -6.78, 1, 1.6); add("jug_01", 3.75, B, -6.76, 0.4, 1.2); add("brass_pot_02", 4.3, B, -6.74, -0.3, 1.1); add("carrot_cake", 4.85, B + 0.01, -6.72, 0.5, 1.15);
  add("wooden_crate_01", 5.7, B, -6.76, 0, 0.8);
  // the shelf above: pots standing on it, pans hung below by the handle
  for (const [id, x, r] of [["brass_pot_01", -2.1, 0.2], ["brass_pot_02", -1.3, 0], ["metal_jug", -0.6, 1], ["brass_pot_01", 0.4, 1.2], ["pot_enamel_01", 1.3, 0.3], ["brass_pot_02", 2.2, 0.4], ["jug_01", 3.0, 2.6], ["brass_pot_01", 3.9, 2], ["brass_pot_02", 4.9, 0], ["metal_jug", 5.7, 2]]) add(id, x, 2.13, -6.95, r, 1.05);
  for (let i = 0; i < 13; i++) add("brass_pan_01", -2.2 + i * 0.7, 1.68, -6.86, 0, 1.05 + (i % 3) * 0.14, Math.PI / 2);
  // the bar: a bowl of lemons, limes on a board, a cake, a jug
  const T = 1.16, X = -8.45;
  add("wooden_bowl_01", X, T, -4.4, 0, 1); for (const [x, z, y] of [[-0.05, 0, 0.05], [0.05, 0.04, 0.05], [0.03, -0.06, 0.05], [0, 0, 0.11]]) add("lemon", X + x, T + y + 0.05, -4.4 + z, z * 40, 1.05, 1.4, x * 9);
  add("carrot_cake", X, T, -0.85, 0, 1.15); add("strawberry_chocolate_cake", X, T, 1.55, 0.6, 1.1); add("metal_jug", X, T, 3.55, 1.2, 1);
  add("wooden_cutting_board", X, T, -2.6, 1.5, 0.9); for (const [x, z] of [[0, 0.06], [0.05, -0.03], [-0.05, -0.05]]) add("food_lime_01", X + x, T + 0.04, -2.6 + z, z * 30, 1.05);
  // crates of apples and onions by the end of the pass
  add("wooden_crate_01", 7.15, 0.01, -6.55, 0.15, 1); add("wooden_crate_01", 7.15, 0.35, -6.55, -0.08, 0.95);
  return L;
};
const MARGINE = () => {
  const L = [], add = (...a) => L.push(a), Y = 0.94;
  // pans hung by the handle on the rail over the range
  [1.5, 1.2, 1.4, 1.05, 1.5, 1.2, 1.3].forEach((s, i) => add("brass_pan_01", 9.9, 2.33 - 0.33 * s, -6.15 + i * 0.6, 0, s, Math.PI / 2, 0, -Math.PI / 2));
  // the side counter: herbs and lemons to hand, bowls, a jug, desserts to go
  add("wooden_cutting_board", 8.0, Y, -1.6, 0.05, 1.05); add("lemon", 7.92, Y + 0.095, -1.6, 0, 1.05, 1.4); add("lemon", 8.03, Y + 0.095, -1.54, 2, 1.05, 1.5); add("yellow_onion", 8.1, Y + 0.04, -1.66, 0, 1.1);
  add("wooden_bowl_02", 8.45, Y, -1.52, 0, 1.4); add("wooden_bowl_02", 8.62, Y, -1.7, 1, 1.4); add("strawberry_chocolate_cake", 8.98, Y, -1.6, 0.4, 1.1); add("metal_jug", 9.36, Y, -1.62, 1, 0.95); add("brass_pot_01", 9.7, Y, -1.6, 0.5, 0.95);
  add("brass_pot_02", 9.45, 0.956, -3.8, Math.PI / 2, 0.85);
  // the bar: citrus, and a cake on the marble
  const T = 1.14, X = -8.3;
  add("wooden_bowl_01", X, T, 2.45, 0, 0.9); for (const [x, z, y] of [[-0.05, 0, 0.05], [0.05, 0.03, 0.05], [0, 0, 0.1]]) add("lemon", X + x, T + y + 0.04, 2.45 + z, z * 40, 1, 1.4, x * 9);
  add("food_lime_01", X + 0.03, T + 0.07, 2.39, 0, 1); add("carrot_cake", X, T, 5.05, 0, 1.1);
  return L;
};
export function dressRooms({ pizza, fine, vases, breads }) {
  return new GLTFLoader().loadAsync(new URL("../art/props/props.glb", import.meta.url).href).then(({ scene }) => {
    const geos = {}; let mat;
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.isMesh) return; mat = o.material; const g = new THREE.BufferGeometry(); g.setIndex(Array.from(o.geometry.index.array));
      for (const [k, n] of [["position", 3], ["normal", 3], ["uv", 2]]) { // the file packs these as small integers: back to floats, so they can be moved and merged
        const a = o.geometry.attributes[k], f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, n));
      }
      geos[o.name] = g.applyMatrix4(o.matrixWorld);
    });
    mat.envMapIntensity = 1.4; mat.map.anisotropy = 4;
    const build = (list, group) => {
      const m = new THREE.Mesh(mergeGeometries(list.filter(a => geos[a[0]]).map(([id, x, y, z, ry, s, rx, tz, turn]) => { const g = geos[id].clone(); if (turn) { g.applyMatrix4(at(0, 0, 0, 0, s, rx)); return g.applyMatrix4(at(x, y, z, turn)); } return g.applyMatrix4(at(x, y, z, ry, s, rx, tz)); })), mat);
      m.castShadow = m.receiveShadow = true; group.add(m);
    };
    build(PRONTO().concat(breads.flatMap(([x, y, z, r]) => [["wooden_bowl_01", x, y, z, r, 0.58], ["hamburger_buns", x, y + 0.022, z, r, 0.42], ["hamburger_buns", x, y + 0.032, z, r + 1.6, 0.42]])), pizza);
    build(MARGINE().concat(vases.map(([x, y, z]) => ["ceramic_vase_03", x, y, z, 0, 0.33])), fine);
  });
}
