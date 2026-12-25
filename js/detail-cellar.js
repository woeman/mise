/* Mise: the wine. Il Margine's cellar wall (walnut racks lit shelf by shelf, twelve bottles on show, a tasting counter, a brass ladder)
   and Trattoria Pronto's wine corner between the bar and the oven. The kit is js/detail3d.js.
   Bottles in the racks are one instanced draw a room: only the end that shows is modelled, and each has its own capsule colour. */
import * as THREE from "three";
import { kit, BOX, CYL, DISC, BALL, lathe, rnd, col, CANDELABRA } from "./detail3d.js";

const walnut = 0x4a2a18, walnutDark = 0x2a170d, brass = 0xd6b25c;
/* ---------- bottles lying in a rack, necks out ---------- */
const NECK = (() => { // points along +z: shoulder and neck in dark glass, then the capsule, which takes each bottle's colour
  const g = lathe([[0.038, 0.06], [0.036, 0.11], [0.0148, 0.15], [0.0165, 0.161], [0.0165, 0.215], [0.001, 0.217]].reverse(), 7).rotateX(Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const cap = p.getZ(i) > 0.1605; c.set(cap ? [1, 1, 1] : [0.05, 0.075, 0.045], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.deleteAttribute("uv"); return g;
})();
const neckM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15, envMapIntensity: 1.5, side: THREE.DoubleSide });
const CAPS = [0x7a1220, 0x7a1220, 0x5a0e1a, 0x1c1c20, 0xc9a040, 0xa83a22, 0x24402c, 0xd8d2c4, 0x2a3a5a];
function racked(group, spots, ry) { // [x, y, z]
  const m = new THREE.InstancedMesh(NECK, neckM, spots.length), M = new THREE.Matrix4(), R = new THREE.Matrix4().makeRotationY(ry);
  spots.forEach(([x, y, z], i) => { m.setMatrixAt(i, M.copy(R).setPosition(x, y, z)); m.setColorAt(i, col.setHex(CAPS[Math.floor(rnd(0, CAPS.length))])); });
  m.receiveShadow = true; group.add(m);
}
// bottles piled in a diamond bin, w wide and h high: only spots inside one of the four triangles, resting in its corner
function bin(out, a0, y0, w, h, put) {
  const d = 0.081; for (let r = 0; r * d * 0.88 < h; r++) for (let i = 0; i * d < w; i++) {
    const a = (i + 0.5 + (r % 2) * 0.5) * d, y = r * d * 0.88 + 0.045, u = a / w, v = y / h; if (u > 0.96 || v > 0.94) continue;
    if (Math.min(Math.abs(u - v) * w, Math.abs(u + v - 1) * w) < 0.062) continue; // the crossed boards
    if (rnd() < 0.07) continue; out.push(put(a0 + a, y0 + y));
  }
}
// a barrel's worth of things on top: a lantern or candles, glasses, cheese
const cheese = (k, x, y, z) => { k.matte(0xb98a56, DISC, x, y + 0.012, z, 0, 0.34, 0.024, 0.34); k.matte(0xe0b04a, DISC, x - 0.05, y + 0.055, z, 0, 0.16, 0.065, 0.16); k.matte(0xf2e8cc, DISC, x + 0.08, y + 0.045, z + 0.05, 0, 0.1, 0.045, 0.1); for (let i = 0; i < 9; i++) k.matte(i % 3 ? 0x5a1a34 : 0x7a2a44, BALL, x + 0.05 + rnd(-0.04, 0.04), y + 0.045 + rnd(0, 0.03), z - 0.08 + rnd(-0.03, 0.03), 0, 0.03, 0.03, 0.03); };
const DECANTER = lathe([[0.001, 0], [0.1, 0.004], [0.105, 0.03], [0.05, 0.1], [0.022, 0.15], [0.024, 0.24], [0.036, 0.26]], 14), WINE = lathe([[0.001, 0.004], [0.098, 0.006], [0.101, 0.03], [0.07, 0.07], [0.001, 0.07]], 14);
const glassM = new THREE.MeshStandardMaterial({ color: 0xe6eef0, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.2, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false });
function decanters(group, k, list) { const m = new THREE.InstancedMesh(DECANTER, glassM, list.length), M = new THREE.Matrix4(); list.forEach(([x, y, z, s = 1], i) => { m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z)); k.matte(0x7a0e20, WINE, x, y, z, 0, s, s, s); }); m.renderOrder = 2; group.add(m); }

/* ---------- Il Margine: six bays along the left wall, z -6.35 to -0.65 ---------- */
export function margineCellar(group) {
  const big = kit(group), q = new THREE.Group(); q.userData.noShadow = true; group.add(q); const k = kit(q), more = [], put = (...a) => more.push(a);
  const X0 = -9.98, D = 0.46, XF = X0 + D, Z0 = -6.35, BAY = 0.95, TOP = 3.0, necks = [], at = (z, y) => [XF - 0.2, y, z];
  big.matte(walnutDark, BOX, X0 + 0.01, 1.55, -3.5, 0, 0.04, 3.0, 5.7); big.matte(walnut, BOX, X0 + 0.27, 0.1, -3.5, 0, 0.56, 0.2, 5.86);
  big.matte(walnut, BOX, X0 + 0.28, TOP + 0.08, -3.5, 0, 0.6, 0.1, 5.9); big.matte(walnut, BOX, X0 + 0.24, TOP - 0.02, -3.5, 0, 0.5, 0.1, 5.76); k.metal(brass, BOX, XF + 0.055, TOP + 0.02, -3.5, 0, 0.02, 0.025, 5.88); k.metal(brass, BOX, XF + 0.06, 0.2, -3.5, 0, 0.02, 0.02, 5.86);
  for (let i = 0; i <= 6; i++) { const z = Z0 + i * BAY; big.matte(walnut, BOX, X0 + D / 2, 1.58, z, 0, D + 0.02, 2.8, 0.06); k.metal(brass, BOX, XF + 0.012, 1.58, z, 0, 0.012, 2.76, 0.018); }
  const light = (z, y, w = BAY - 0.1) => k.glow(0xffc470, BOX, X0 + 0.05, y - 0.02, z, 0, 0.02, 0.014, w); // a strip along the back, under the shelf above
  for (let b = 0; b < 6; b++) {
    const z0 = Z0 + b * BAY + 0.03, w = BAY - 0.06, zc = z0 + w / 2;
    if (b === 0 || b === 5) for (let r = 0; r < 3; r++) { // diamond bins
      const y0 = 0.24 + r * 0.91, h = 0.86, L = Math.hypot(w, h), a = Math.atan2(h, w); for (const e of [-1, 1]) k.matte(0x5e3820, BOX, XF - 0.17, y0 + h / 2, zc, 0, 0.34, 0.024, L, e * a);
      big.matte(walnut, BOX, X0 + D / 2, y0 + h + 0.025, zc, 0, D, 0.045, w); light(zc, y0 + h); bin(necks, z0, y0, w, h, at);
    } else if (b === 1 || b === 4) for (let y = 0.24; y < 2.9; y += 0.178) { // close rows
      k.matte(0x5e3820, BOX, X0 + D / 2, y - 0.008, zc, 0, D - 0.03, 0.016, w); if (y > 0.3) light(zc, y - 0.004); for (let i = 0; i < 9; i++) if (rnd() < 0.94) necks.push(at(z0 + 0.052 + i * 0.0985, y + 0.04));
    } else {
      for (let y = 0.24; y < 0.8; y += 0.178) { k.matte(0x5e3820, BOX, X0 + D / 2, y - 0.008, zc, 0, D - 0.03, 0.016, w); for (let i = 0; i < 9; i++) necks.push(at(z0 + 0.052 + i * 0.0985, y + 0.04)); }
      for (const y of [1.36, 2.12, 2.88]) { big.matte(walnut, BOX, X0 + D / 2, y - 0.02, zc, 0, D, 0.04, w); light(zc, y - 0.04); } for (const e of [-1, 1]) k.matte(0x5e3820, BOX, X0 + 0.22, 2.1, zc + e * w / 6, 0, 0.4, 1.48, 0.02);
    }
  }
  racked(group, necks, Math.PI / 2);
  // twelve bottles from the list, stood up and lit, in the two middle bays
  { const pos = [], uv = [], idx = [], W = 0.285, H = 0.7; for (let i = 0; i < 12; i++) { const bay = Math.floor(i / 6), j = i % 6, z = Z0 + (2 + bay + 0.5) * BAY - (j % 3 - 1) * (BAY - 0.06) / 3, y = j < 3 ? 2.13 : 1.37, x = X0 + 0.06, n = pos.length / 3; // seen from +x, left to right runs from +z to -z
      pos.push(x, y, z + W / 2, x, y, z - W / 2, x, y + H, z - W / 2, x, y + H, z + W / 2); const u = (i % 6) / 6, v = 1 - (Math.floor(i / 6) + 1) / 2, a = 0.12 / 6; uv.push(u + a, v + 0.004, u + 1 / 6 - a, v + 0.004, u + 1 / 6 - a, v + 0.496, u + a, v + 0.496); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: 0x1c0f08 }); new THREE.TextureLoader().load(new URL("../art/wine/bottles/web/sheet.webp", import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.color.setHex(0xffe9cc).multiplyScalar(0.95); m.needsUpdate = true; }, undefined, () => {}); group.add(new THREE.Mesh(g, m)); }
  // the tasting counter across the middle: marble on brass brackets, decanters, glasses, a candle, a cheese board, a ledger
  const zc = Z0 + 3 * BAY, CY = 0.96, CX = XF + 0.12; big.matte(0xe8dfd0, BOX, CX - 0.1, CY - 0.03, zc, 0, 0.6, 0.05, 1.96); k.metal(brass, BOX, CX + 0.2, CY - 0.045, zc, 0, 0.012, 0.03, 1.96); for (const z of [zc - 0.85, zc, zc + 0.85]) k.metal(brass, BOX, CX, CY - 0.18, z, 0, 0.03, 0.26, 0.03, 0, -0.6);
  decanters(group, k, [[CX, CY - 0.005, zc - 0.72, 1.1], [CX - 0.12, CY - 0.005, zc - 0.48], [CX - 0.05, CY - 0.005, zc + 0.12, 1.15]]); cheese(k, CX, CY - 0.005, zc + 0.7); CANDELABRA(k, CX - 0.14, CY - 0.005, zc + 0.38, Math.PI / 2);
  k.matte(0x5a1a20, BOX, CX + 0.02, CY + 0.01, zc - 0.2, 0.2, 0.2, 0.03, 0.27); k.matte(0xf4ecd8, BOX, CX + 0.02, CY + 0.028, zc - 0.2, 0.2, 0.185, 0.008, 0.25); for (let i = 0; i < 6; i++) k.matte(0xb98a56, CYL, CX + 0.12 + rnd(-0.05, 0.05), CY + 0.008, zc + rnd(-0.1, 0.05), rnd(0, 3), 0.022, 0.024, 0.022, Math.PI / 2);
  // a ladder on a brass rail, leaning at the near end
  k.metal(brass, CYL, XF + 0.09, 2.8, -3.5, 0, 0.028, 5.6, 0.028, Math.PI / 2); for (let z = -6.2; z <= -0.7; z += 1.1) k.metal(brass, BOX, XF + 0.045, 2.8, z, 0, 0.1, 0.02, 0.02);
  { const lz = -1.62, x1 = XF + 0.62, x0 = XF + 0.12, H = 2.86, tilt = Math.atan2(x1 - x0, H), L = Math.hypot(x1 - x0, H); for (const e of [-0.2, 0.2]) { big.matte(0x6a3f22, BOX, (x0 + x1) / 2, H / 2, lz + e, 0, 0.055, L, 0.03, 0, tilt); k.metal(brass, DISC, x1, 0.05, lz + e, 0, 0.1, 0.02, 0.1, Math.PI / 2); k.metal(brass, BOX, x0 - 0.02, 2.82, lz + e, 0, 0.09, 0.05, 0.035); } for (let i = 1; i < 10; i++) { const t = i / 10; big.matte(0x7a4a2a, BOX, x1 + (x0 - x1) * t, H * t, lz, 0, 0.09, 0.022, 0.4); } }
  // a barrel to taste at, a crate just in with its bottles in straw, a runner down the front, the name in brass
  put("wine_barrel_01", -8.95, 0, -6.05, 0.4, 1); put("wooden_lantern_01", -9.05, 0.87, -6.2, 0.5, 0.95); decanters(group, k, [[-8.84, 0.87, -5.92, 0.9]]);
  put("wooden_crate_02", -9.12, 0.0, -0.78, 0, 0.8); for (let i = 0; i < 30; i++) k.matte(i % 2 ? 0xd8bc78 : 0xc8a860, BOX, -9.12 + rnd(-0.16, 0.16), 0.33, -0.78 + rnd(-0.36, 0.36), rnd(0, 6), 0.16, 0.006, 0.01, rnd(-0.4, 0.4)); { const s = []; for (let i = 0; i < 5; i++) s.push([-9.22, 0.36, -1.06 + i * 0.13]); racked(group, s, Math.PI / 2); }
  k.art("runner", -8.72, 0.008, -3.4, 0, 1.0, 4.4, -Math.PI / 2); k.art("brass", XF - 0.02, TOP + 0.25, -3.5, Math.PI / 2, 0.88, 0.22);
  return { more };
}

/* ---------- Pronto: a wine corner behind the end of the bar, x -9.4 to -7.0 against the back wall ---------- */
export function prontoCellar(group) {
  const k = kit(group), q = new THREE.Group(); q.userData.noShadow = true; group.add(q); const s = kit(q), more = [], put = (...a) => more.push(a), necks = [];
  const X0 = -9.55, W = 2.4, n = 4, w = W / n, Z = -6.94, D = 0.4, ZF = Z + D, H = 0.56;
  k.matte(walnutDark, BOX, X0 + W / 2, 0.68, Z + 0.01, 0, W, 1.24, 0.03); for (let i = 0; i <= n; i++) k.matte(0x7a4a2a, BOX, X0 + i * w, 0.7, Z + D / 2, 0, 0.045, 1.28, D);
  for (const y of [0.06, 0.68, 1.32]) k.matte(0x7a4a2a, BOX, X0 + W / 2, y, Z + D / 2 + 0.01, 0, W + 0.1, 0.05, D + 0.04);
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const x = X0 + i * w + 0.02, y0 = 0.09 + r * 0.62, ww = w - 0.04, L = Math.hypot(ww, H), a = Math.atan2(H, ww); for (const e of [-1, 1]) s.matte(0x8a5a34, BOX, x + ww / 2, y0 + H / 2, ZF - 0.16, 0, L, 0.02, 0.3, 0, e * a); bin(necks, x, y0, ww, H, (a, y) => [a, y, ZF - 0.19]); }
  racked(group, necks, 0);
  // on top: demijohns in straw, a candle in a bottle, a chalk slate, a little barrel of vinegar
  for (const [x, z, c] of [[-9.25, 1, 0x3a5a34], [-8.86, 0.8, 0x5a6a3a], [-7.5, 0.95, 0x3a5a34]]) { k.matte(c, lathe([[0.001, 0.1], [0.16, 0.12], [0.165, 0.2], [0.1, 0.32], [0.035, 0.36], [0.035, 0.44], [0.001, 0.44]], 12), x, 1.345, -6.74, 0, z, z, z); k.matte(0xc8a060, lathe([[0.13, 0], [0.175, 0.06], [0.178, 0.17], [0.165, 0.19]], 12), x, 1.345, -6.74, 0, z, z, z); k.matte(0xb98a56, CYL, x, 1.345 + 0.46 * z, -6.74, 0, 0.06, 0.05, 0.06); }
  s.art("board", -8.18, 1.6, -6.72, 0, 0.62, 0.42, -0.22); s.matte(0x6a4226, BOX, -8.18, 1.6, -6.74, 0, 0.68, 0.48, 0.02, -0.22);
  // two barrels to stand at, with a lantern, goblets and cheese
  put("wine_barrel_01", -7.35, 0, -6.05, 0.7, 0.95); put("wooden_lantern_01", -7.45, 0.83, -6.15, 0.3, 0.9); put("brass_goblets", -7.2, 0.83, -5.98, 0.5, 0.55);
  put("wine_barrel_01", -8.35, 0, -6.1, 2.2, 0.95); cheese(s, -8.35, 0.83, -6.1); put("wicker_basket_02", -9.25, 0.0, -6.05, 0.4, 1.3);
  return { more };
}
