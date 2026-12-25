/* Mise: both kitchens in the middle of service. The still things go through the kit (js/detail3d.js), what moves is js/kitchen-fx.js.
   Each kitchen returns { tick(dt, t, chefs), show(phase), props, more }: props are models from art/props/props.glb, more from art/props/kitchen.glb. */
import * as THREE from "three";
import { kit, BOX, CYL, DISC, BALL, RING, lathe, rnd, col, plates, dockets, tubs, BOTTLE } from "./detail3d.js";
import { makeFx, tossPan, basket, pizzaRound, SKILLET } from "./kitchen-fx.js";

const BIT = new THREE.IcosahedronGeometry(0.5, 0), TUBE = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, true), CONE = new THREE.CylinderGeometry(0.12, 0.5, 1, 8);
const POT = lathe([[0.001, 0], [0.138, 0], [0.145, 0.012], [0.145, 0.25], [0.153, 0.256], [0.137, 0.256], [0.137, 0.02], [0.001, 0.02]], 18);
const CLOCHE = lathe([[0.15, 0], [0.152, 0.012], [0.146, 0.05], [0.118, 0.1], [0.07, 0.128], [0.012, 0.136], [0.01, 0.15], [0.02, 0.165], [0.001, 0.172]], 18);
const NEST = new THREE.TorusGeometry(0.032, 0.014, 5, 10).rotateX(Math.PI / 2);
const steel = 0xd2d0ca, brass = 0xd6b25c, iron = 0x191919, wood = 0x9a6a3e;
const vary = (hex, l = 0.07) => col.setHex(hex).offsetHSL(rnd(-0.012, 0.012), 0, rnd(-l, l)).getHex();
const deck = (shape, depth) => new THREE.ExtrudeGeometry(new THREE.Shape(shape.map(([a, b]) => new THREE.Vector2(a, b))), { depth, bevelEnabled: false });

// what both kitchens are made of. w(a, d) turns "along the counter, out from the wall" into x, z, so one set of parts serves both
function parts(k, w, ry, lit) { // lit: the kit for oven windows
  const P = {
    heap: (hexes, a, y, d, r, n, s, flat = 0.6, geo = BIT) => { for (let i = 0; i < n; i++) { const t = i * 2.4, q = r * Math.sqrt((i + 0.4) / n), [x, z] = w(a + Math.cos(t) * q, d + Math.sin(t) * q); k.matte(vary(hexes[i % hexes.length]), geo, x, y + (1 - q / r) * s * 0.9 + s * 0.2, z, rnd(0, 6), s, s * flat, s * rnd(0.7, 1.2)); } },
    board: (a, y, d, l = 0.42, deep = 0.27, hex = 0xb98a56) => { const [x, z] = w(a, d); k.matte(hex, BOX, x, y + 0.014, z, ry, l, 0.028, deep); },
    knife: (a, y, d, turn) => { const [x, z] = w(a, d); const s = Math.sin(ry + turn), c = Math.cos(ry + turn); k.metal(0xe6e4de, BOX, x + c * 0.08, y + 0.006, z - s * 0.08, ry + turn, 0.19, 0.004, 0.035); k.matte(0x201a16, BOX, x - c * 0.07, y + 0.01, z + s * 0.07, ry + turn, 0.11, 0.018, 0.022); },
    bowl: (a, y, d, r, fill, hex = steel) => { const [x, z] = w(a, d); k.metal(hex, lathe([[0.001, 0], [0.55, 0], [0.95, 0.6], [1, 0.62], [0.9, 0.58], [0.001, 0.14]], 16), x, y, z, 0, r, r * 0.85, r); if (fill) P.heap(fill, a, y + r * 0.34, d, r * 0.78, 16, r * 0.42); },
    pan: (a, y, d, sauce, copper, turn = 0) => { const [x, z] = w(a, d), s = Math.sin(ry + turn), c = Math.cos(ry + turn); k.metal(copper ? 0xc0703f : 0xb9b6b0, SKILLET, x, y, z); k.metal(copper ? brass : steel, BOX, x + s * 0.24, y + 0.06, z + c * 0.24, ry + turn, 0.024, 0.014, 0.24, 0.16); if (sauce) k.matte(sauce, DISC, x, y + 0.016, z, 0, 0.23, 0.012, 0.23); },
    pot: (a, y, d, s, liquid, hex = steel) => { const [x, z] = w(a, d); k.metal(hex, POT, x, y, z, 0, s, s, s); if (liquid) k.matte(liquid, DISC, x, y + 0.2 * s, z, 0, 0.272 * s, 0.01, 0.272 * s); for (const e of [-1, 1]) { const [hx, hz] = w(a + e * 0.16 * s, d); k.metal(hex, BOX, hx, y + 0.19 * s, hz, ry, 0.05 * s, 0.014, 0.09 * s); } },
    grate: (a, y, d) => { const [x, z] = w(a, d); k.matte(iron, BOX, x, y + 0.012, z, ry, 0.33, 0.016, 0.02); k.matte(iron, BOX, x, y + 0.012, z, ry, 0.02, 0.016, 0.33); k.metal(0x5a5650, DISC, x, y + 0.005, z, 0, 0.13, 0.012, 0.13); },
    squeeze: (a, y, d, hex) => { const [x, z] = w(a, d); k.matte(hex, CYL, x, y + 0.07, z, 0, 0.055, 0.14, 0.055); k.matte(hex, CONE, x, y + 0.17, z, 0, 0.05, 0.06, 0.05); },
    jar: (a, y, d, hex, h = 0.13, r = 0.09, lid = brass) => { const [x, z] = w(a, d); k.matte(hex, CYL, x, y + h / 2, z, 0, r, h, r); k.metal(lid, CYL, x, y + h + 0.012, z, 0, r * 1.05, 0.024, r * 1.05); },
    nest: (a, y, d) => { const [x, z] = w(a, d); for (let i = 0; i < 3; i++) k.matte(vary(0xecd085, 0.05), NEST, x + rnd(-0.008, 0.008), y + 0.012 + i * 0.014, z + rnd(-0.008, 0.008), rnd(0, 6), 1.1 - i * 0.22, 1, 1.1 - i * 0.22, rnd(-0.2, 0.2)); },
    tin: (a, y, d) => { const [x, z] = w(a, d); k.matte(0xc23322, CYL, x, y + 0.06, z, 0, 0.11, 0.12, 0.11); k.matte(0xf0e2b8, CYL, x, y + 0.06, z, 0, 0.113, 0.045, 0.113); k.metal(0xd8d6d0, CYL, x, y + 0.121, z, 0, 0.1, 0.006, 0.1); },
    oven: (a, d, l) => { const [x, z] = w(a, d), [x2, z2] = w(a, d + 0.012), [x3, z3] = w(a, d + 0.05), [x4, z4] = w(a, d + 0.02); k.matte(0x1b1c1e, BOX, x, 0.4, z, ry, l, 0.52, 0.02); k.metal(steel, BOX, x2, 0.36, z2, ry, l * 0.66, 0.26, 0.012); (lit || k).glow(0x54200a, BOX, x4, 0.36, z4, ry, l * 0.58, 0.2, 0.006); k.metal(0xe8e6e0, BOX, x3, 0.62, z3, ry, l * 0.88, 0.024, 0.024); for (const e of [-0.4, 0.4]) { const [hx, hz] = w(a + e * l, d + 0.025); k.metal(0xe8e6e0, BOX, hx, 0.62, hz, ry, 0.02, 0.02, 0.05); } },
    knobs: (a0, a1, d, n, hex = 0xb02a22) => { for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * (a1 - a0) / n, [x, z] = w(a, d + 0.02), [x2, z2] = w(a, d + 0.043); k.metal(0xe0ded8, BOX, x, 0.8, z, ry, 0.05, 0.05, 0.035); k.matte(hex, BOX, x2, 0.812, z2, ry, 0.007, 0.024, 0.008); } }
  };
  return P;
}
// a string of garlic, chillies or a cured ham on a hook, hanging down from (x, y, z)
const garlic = (k, x, y, z) => { for (let i = 0; i < 9; i++) k.matte(vary(0xeee4d2, 0.04), BIT, x + (i % 2 ? 0.026 : -0.026), y - 0.06 - i * 0.034, z + 0.02, i, 0.062, 0.056, 0.062); k.matte(0xcab98c, BOX, x, y - 0.03, z, 0, 0.012, 0.1, 0.012); };
const chillies = (k, x, y, z) => { for (let i = 0; i < 16; i++) k.matte(vary(0xb01c12, 0.05), CONE, x + Math.cos(i * 2.4) * 0.035, y - 0.05 - i * 0.017, z + 0.03 + Math.sin(i * 2.4) * 0.02, i, 0.022, 0.085, 0.022, Math.PI + 0.35, 0.4); };
const salami = (k, x, y, z, s = 1) => { k.matte(0x6a2a22, CYL, x, y - 0.2 * s, z, 0, 0.075 * s, 0.26 * s, 0.075 * s); for (const e of [-1, 1]) k.matte(0x6a2a22, BALL, x, y - 0.2 * s + e * 0.13 * s, z, 0, 0.075 * s, 0.05 * s, 0.075 * s); for (let i = 0; i < 3; i++) k.matte(0xe6dcc4, RING, x, y - 0.11 * s - i * 0.09 * s, z, 0, 0.078 * s, 0.2, 0.078 * s); k.matte(0xe6dcc4, BOX, x, y - 0.03, z, 0, 0.006, 0.08, 0.006); };
const LEG = lathe([[0.001, 0], [0.07, 0.01], [0.105, 0.09], [0.1, 0.2], [0.06, 0.33], [0.032, 0.42], [0.036, 0.47], [0.001, 0.48]], 10), SACK = lathe([[0.001, 0], [0.17, 0.005], [0.2, 0.05], [0.195, 0.3], [0.16, 0.38], [0.05, 0.41], [0.07, 0.47], [0.001, 0.46]], 10);
const ham = (k, x, y, z) => { k.matte(0x7e4430, LEG, x, y - 0.56, z, 0, 1, 1, 0.75); k.matte(0xcf9a78, BALL, x, y - 0.48, z + 0.045, 0, 0.13, 0.16, 0.08); k.matte(0xe6dcc4, BOX, x, y - 0.05, z, 0, 0.01, 0.1, 0.01); };
const sack = (k, x, y, z, ry) => { k.matte(0xd9c6a0, SACK, x, y, z, ry, 1.05, 1.05, 0.85); k.matte(0x9a3a2a, BOX, x + Math.sin(ry) * 0.17, y + 0.2, z + Math.cos(ry) * 0.17, ry, 0.17, 0.1, 0.014); };
const tile = (() => { const t = new THREE.TextureLoader().load(new URL("../art/textures/kitchen/web/kitchen-tile-white.jpg", import.meta.url).href, undefined, undefined, () => {}); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
const quiet = group => { const g = new THREE.Group(); g.userData.noShadow = true; group.add(g); return kit(g); }; // small things: no shadows of their own
// what is only out while the kitchen works: food on the heat, lit ovens, embers. show() hides the group when the kitchen shuts
const working = group => { const g = new THREE.Group(); g.userData.noShadow = true; group.add(g); return g; };
const stirring = (chefs, pan) => chefs.some(c => c.style === "stir" && c.g.visible && !c.seated && c.mode !== "walk" && Math.hypot(c.g.position.x - pan.x, c.g.position.z - pan.z) < 0.95);

/* ---------- Pronto: the line along the back wall, the pass and the pizza oven ---------- */
export function prontoKitchen(group, walls, { OX, OZ, MOUTH_Z }) {
  const k = kit(group), s = quiet(group), W = kit(walls.back), fx = makeFx(group), B = 0.9, Z = -6.75;
  const hot = working(group), hk = kit(hot), p = parts(s, (a, d) => [a, Z + d], 0, hk), hp = parts(hk, (a, d) => [a, Z + d], 0), props = [], more = [], add = (...a) => props.push(a), put = (...a) => more.push(a);
  // white tiles behind the line, with a dark rail along the top
  { const g = new THREE.PlaneGeometry(9, 2.15), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 2.15); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tile, color: 0xf6ecdc, roughness: 0.32 })); m.position.set(2, 1.975, -6.94); m.receiveShadow = true; walls.back.add(m); }
  W.matte(0x4a2a1c, BOX, 2, 3.07, -6.95, 0, 9.06, 0.05, 0.04);
  // the hood: a sloping steel canopy with filters, a duct and a strip of light under its lip
  const HX0 = -0.55, HX1 = 3.95, HL = HX1 - HX0, HC = (HX0 + HX1) / 2;
  W.metal(0xd8d6d0, deck([[0, 0], [0.8, 0], [0.8, 0.16], [0.42, 0.62], [0, 0.62]], HL).rotateY(-Math.PI / 2).translate(HL, 0, 0), HX0, 2.3, -6.98, 0, 1, 1, 1);
  W.metal(0xc4c2bc, BOX, HC, 3.05, -6.8, 0, 0.9, 0.34, 0.34); for (let i = 0; i < 4; i++) W.metal(0x9a9890, BOX, HC, 2.95 + i * 0.07, -6.62, 0, 0.92, 0.01, 0.012);
  for (let x = HX0 + 0.05; x < HX1; x += 0.45) W.metal(0x8a8880, BOX, x, 2.38, -6.172, 0, 0.012, 0.14, 0.012); W.metal(0xf0eee8, BOX, HC, 2.31, -6.165, 0, HL, 0.025, 0.025);
  W.glow(0xfff0d2, BOX, HC, 2.294, -6.5, 0, HL * 0.92, 0.008, 0.12);

  // the prep end: tomatoes and onions on the board, herbs, then fresh pasta on a floured one
  add("wooden_cutting_board", -2.12, B, Z + 0.06, 0.1, 1.15); add("yellow_onion", -2.3, B + 0.045, Z + 0.02, 0, 1.2); add("yellow_onion", -2.26, B + 0.045, Z + 0.13, 2, 1.1);
  p.heap([0xc4281a, 0xd23a22, 0xb01e14], -2.03, B + 0.045, 0.05, 0.075, 18, 0.034); p.knife(-1.93, B + 0.045, 0.12, 1.1); p.bowl(-1.72, B, 0.13, 0.12, [0x3f7a2c, 0x4f8c34, 0x2f6422]); p.bowl(-1.74, B, -0.13, 0.13, [0xc4281a, 0xd8442a]);
  p.board(-1.05, B, 0.06, 0.8, 0.42, 0xc59a66); for (let i = 0; i < 26; i++) s.matte(0xf4ecd8, DISC, -1.05 + rnd(-0.36, 0.36), B + 0.029, Z + 0.06 + rnd(-0.18, 0.18), 0, rnd(0.02, 0.1), 0.002, rnd(0.02, 0.07));
  for (let i = 0; i < 8; i++) p.nest(-1.36 + (i % 4) * 0.12, B + 0.028, 0.0 + (i > 3 ? 0.13 : 0)); s.matte(0xefdca6, BOX, -0.83, B + 0.032, Z + 0.1, 0.05, 0.2, 0.006, 0.34); for (let i = 0; i < 9; i++) s.matte(0xe6cd8c, BOX, -0.7 + i * 0.013, B + 0.034, Z + 0.1, 0.05, 0.007, 0.008, 0.3);
  s.metal(steel, BOX, -0.86, B + 0.12, Z - 0.13, 0, 0.24, 0.13, 0.13); s.metal(0x9a9890, CYL, -0.86, B + 0.17, Z - 0.05, 0, 0.05, 0.2, 0.05, 0, Math.PI / 2); s.metal(steel, BOX, -0.7, B + 0.12, Z - 0.12, 0, 0.12, 0.012, 0.012); s.matte(0x1c1c1c, CYL, -0.65, B + 0.15, Z - 0.12, 0, 0.024, 0.07, 0.024);

  // the range: eight burners, sauce pots at the back, pans at the front
  k.matte(0x17181a, BOX, 0.4, B + 0.022, Z, 0, 1.78, 0.044, 0.62); k.metal(steel, BOX, 0.4, B + 0.012, Z + 0.315, 0, 1.8, 0.05, 0.03);
  const T = B + 0.044, U = T + 0.02; for (let i = 0; i < 4; i++) for (const d of [-0.15, 0.15]) { p.grate(-0.2 + i * 0.4, T, d); fx.gas(-0.2 + i * 0.4, T + 0.012, Z + d, 0.4); }
  hp.pot(-0.2, U, -0.15, 1.05, 0x9a2414); fx.bubbles(-0.2, U + 0.222, Z - 0.15, 0.27, 0.5); fx.steam(-0.2, U + 0.26, Z - 0.15, 0.24, 7);
  hp.pot(0.2, U, -0.15, 0.85, 0xa8721e, 0xc0703f); fx.steam(0.2, U + 0.22, Z - 0.15, 0.2, 5); hp.pot(1.0, U, -0.15, 1.1, 0xb98a3a); fx.bubbles(1.0, U + 0.232, Z - 0.15, 0.28, 0.4); fx.steam(1.0, U + 0.28, Z - 0.15, 0.26, 7);
  hk.matte(wood, CYL, -0.13, U + 0.3, Z - 0.13, 0, 0.018, 0.34, 0.018, 0.2, -0.4); hk.metal(steel, CYL, 1.07, U + 0.33, Z - 0.12, 0, 0.014, 0.36, 0.014, 0.15, -0.35);
  hp.pan(-0.2, U, 0.15, 0x9a2414, true, 0.35); hp.heap([0xe57a48, 0xf0a070], -0.2, U + 0.022, 0.15, 0.09, 8, 0.045); hp.heap([0x3d6a26], -0.2, U + 0.034, 0.15, 0.09, 5, 0.02); fx.steam(-0.2, U + 0.05, Z + 0.15, 0.17, 4, 0.24);
  hp.pan(0.6, U, 0.15, 0xe9dcb0, false, -0.3); hp.heap([0xead9a0, 0xf2e6bc, 0xc98a6a], 0.6, U + 0.02, 0.15, 0.1, 18, 0.036, 0.5); fx.steam(0.6, U + 0.05, Z + 0.15, 0.17, 4, 0.24);
  hp.pan(1.0, U, 0.15, 0xb9962e, false, 0.4); hp.heap([0xc98a46, 0xb87434], 1.0, U + 0.016, 0.15, 0.075, 5, 0.085, 0.35); fx.steam(1.0, U + 0.04, Z + 0.15, 0.16, 3, 0.22);
  const toss = tossPan(group, 0.2, U, Z + 0.15, Math.PI / 2, [0xc4281a, 0xeee0b0, 0x4a7a30, 0xe8c04a, 0xf2e6bc, 0x8a4a2a], false); fx.flare(0.2, U + 0.03, Z + 0.15, 0.62); fx.steam(0.2, U + 0.06, Z + 0.15, 0.2, 4, 0.24);
  p.oven(-0.03, 0.315, 0.8); p.oven(0.83, 0.315, 0.8); p.knobs(-0.4, 1.2, 0.315, 8);

  // the pasta boiler: four baskets in rolling water
  k.metal(steel, BOX, 1.65, B + 0.05, Z, 0, 0.64, 0.1, 0.6); s.matte(0xb8b49a, BOX, 1.65, B + 0.094, Z, 0, 0.54, 0.016, 0.46); fx.bubbles(1.54, B + 0.106, Z, 0.42, 0.8); fx.bubbles(1.78, B + 0.107, Z + 0.02, 0.42, 0.8); fx.steam(1.55, B + 0.14, Z, 0.32, 10, 0.34); fx.steam(1.78, B + 0.14, Z, 0.32, 10, 0.34);
  const dip = [[1.5, 0.09], [1.78, 0.09]].map(([x, d], i) => basket(group, x, B + 0.08, Z + d, i)); s.metal(steel, BOX, 1.65, 0.45, Z + 0.312, 0, 0.6, 0.72, 0.012); s.metal(0xe8e6e0, BOX, 1.42, 0.5, Z + 0.335, 0, 0.02, 0.3, 0.03);
  // the chargrill: embers under the bars, steaks and peppers on them
  k.metal(0x6a6862, BOX, 2.42, B + 0.06, Z, 0, 0.82, 0.12, 0.6); hk.glow(0xd8480e, BOX, 2.42, B + 0.123, Z + 0.02, 0, 0.72, 0.004, 0.46); for (let i = 0; i < 60; i++) hk.matte(vary(0x1e1410, 0.02), BIT, 2.42 + rnd(-0.35, 0.35), B + 0.124, Z + 0.02 + rnd(-0.22, 0.22), rnd(0, 6), 0.05, 0.02, 0.05); for (let i = 0; i < 17; i++) s.matte(0x141414, BOX, 2.08 + i * 0.0425, B + 0.148, Z + 0.02, 0, 0.013, 0.014, 0.5);
  for (const [x, d, r] of [[2.2, 0.1, 0.4], [2.42, 0.12, -0.3], [2.24, -0.1, 0.1]]) { hk.matte(0x5a2a1a, BALL, x, B + 0.175, Z + d, r, 0.18, 0.05, 0.12); for (const o of [-0.045, 0, 0.045]) hk.matte(0x1e0f0a, BOX, x + o * Math.cos(r), B + 0.199, Z + d - o * Math.sin(r), r + 0.5, 0.008, 0.004, 0.09); }
  for (let i = 0; i < 7; i++) hk.matte(i % 2 ? 0xc43a1c : 0xe0a02c, BOX, 2.58 + (i % 4) * 0.055, B + 0.165, Z - 0.1 + (i > 3 ? 0.14 : 0), rnd(-0.4, 0.4), 0.035, 0.014, 0.12);
  for (let i = 0; i < 9; i++) fx.flame(2.1 + i * 0.08, B + 0.12, Z + 0.02 + (i % 3 - 1) * 0.14, 0.12 + (i % 4) * 0.025, 0.9); fx.glow(2.42, B + 0.16, Z, 0.9, 0.22); fx.smoke(2.3, B + 0.2, Z, 0.3, 7); fx.smoke(2.55, B + 0.2, Z, 0.26, 5); p.oven(2.42, 0.315, 0.76); p.knobs(2.05, 2.8, 0.315, 4);
  // the fryer: two wells, a basket of olives draining
  k.metal(steel, BOX, 3.28, B + 0.06, Z, 0, 0.72, 0.12, 0.6); for (const x of [3.1, 3.46]) { s.matte(0xb87a1e, BOX, x, B + 0.118, Z + 0.04, 0, 0.29, 0.01, 0.42); fx.bubbles(x, B + 0.128, Z + 0.02, 0.3, 0.75); fx.steam(x, B + 0.15, Z, 0.2, 4, 0.2); }
  hp.heap([0xd8a24a, 0xb87a30, 0xe0b45a], 3.46, B + 0.12, 0.1, 0.11, 14, 0.045, 0.9); for (const x of [3.1, 3.46]) { s.metal(0x9a9890, TUBE, x, B + 0.14, Z + 0.1, 0, 0.27, 0.07, 0.27); s.matte(0x1c1c1c, BOX, x, B + 0.2, Z + 0.34, 0, 0.026, 0.02, 0.24, -0.25); } p.knobs(3.0, 3.6, 0.315, 2);

  // the cold end: salads, a ham on the slicer, tiramisu, bread
  add("wooden_bowl_01", 4.0, B, Z + 0.04, 0, 1.2); p.heap([0x4f8c34, 0x7aa84a, 0x3f7a2c, 0xc4281a], 4.0, B + 0.09, 0.04, 0.15, 26, 0.07);
  s.metal(0xe2e0da, BOX, 4.5, B + 0.06, Z, 0, 0.42, 0.12, 0.34); s.matte(0xb0221a, BOX, 4.5, B + 0.03, Z + 0.175, 0, 0.42, 0.05, 0.01); s.metal(0xf0eee8, DISC, 4.42, B + 0.26, Z - 0.02, 0, 0.3, 0.012, 0.3, 0, Math.PI / 2); s.matte(0x8a3428, BALL, 4.57, B + 0.2, Z - 0.02, 0, 0.24, 0.15, 0.17); s.matte(0xd98a7c, DISC, 4.445, B + 0.2, Z - 0.02, 0, 0.14, 0.01, 0.16, 0, Math.PI / 2);
  p.board(4.95, B, 0.12, 0.34, 0.24); for (let i = 0; i < 9; i++) s.matte(vary(0xc9685c, 0.05), DISC, 4.84 + (i % 5) * 0.052, B + 0.036 + i * 0.002, Z + 0.07 + (i > 4 ? 0.1 : 0), 0, 0.1, 0.006, 0.075, rnd(-0.2, 0.2));
  s.metal(steel, BOX, 5.42, B + 0.03, Z + 0.06, 0, 0.5, 0.06, 0.32); s.matte(0x5a3520, BOX, 5.42, B + 0.064, Z + 0.06, 0, 0.47, 0.012, 0.29); for (let i = 0; i < 12; i++) s.matte(0xf2e6cc, BALL, 5.23 + (i % 4) * 0.125, B + 0.072, Z - 0.04 + Math.floor(i / 4) * 0.1, 0, 0.09, 0.02, 0.07);
  add("wooden_cutting_board", 6.05, B, Z + 0.06, 0.05, 1.2); add("hamburger_buns", 6.05, B + 0.045, Z + 0.02, 0.1, 1.05); add("hamburger_buns", 6.05, B + 0.045, Z + 0.13, 0.2, 1); put("croissant", 5.86, B + 0.045, Z + 0.1, 0.9, 1.1); put("croissant", 6.26, B + 0.045, Z + 0.06, 2.2, 1.1);
  for (let x = 3.75; x < 6.45; x += 0.9) { s.matte(0x4a4a48, BOX, x + 0.42, 0.45, Z + 0.305, 0, 0.012, 0.78, 0.01); s.metal(0xe0ded8, BOX, x + 0.1, 0.72, Z + 0.32, 0, 0.3, 0.02, 0.03); }
  for (let x = -2.35; x < -0.6; x += 0.9) { s.matte(0x4a4a48, BOX, x + 0.42, 0.45, Z + 0.305, 0, 0.012, 0.78, 0.01); s.metal(0xe0ded8, BOX, x + 0.1, 0.72, Z + 0.32, 0, 0.3, 0.02, 0.03); }

  // two shelves either side of the hood, crowded; copper hung along the tiles; hams, salami and garlic from the high rail
  const w = parts(W, (a, d) => [a, -6.86 + d], 0), spice = [0x8a2a1c, 0xc8902a, 0x4a6a30, 0x3a2a1c, 0xd8c8a0, 0xa84a24];
  for (const [x0, x1] of [[-2.45, -0.62], [4.02, 6.45]]) {
    for (const y of [1.86, 2.36]) { W.matte(0x5a3422, BOX, (x0 + x1) / 2, y - 0.02, -6.83, 0, x1 - x0, 0.04, 0.24); for (const x of [x0 + 0.12, x1 - 0.12]) W.metal(0x2a2826, BOX, x, y - 0.1, -6.88, 0, 0.02, 0.16, 0.1); }
    for (let x = x0 + 0.1; x < x1 - 0.08; x += 0.115) if (rnd() < 0.9) w.jar(x, 1.86, rnd(-0.02, 0.05), spice[Math.floor(rnd(0, 6))], rnd(0.1, 0.16), 0.085);
    for (let x = x0 + 0.62; x < x1 - 0.5; x += 0.13) for (let j = 0; j < 1 + Math.floor(rnd(0, 2.4)); j++) w.tin(x, 2.36 + j * 0.125, 0.02);
    add("brass_pot_01", x0 + 0.24, 2.36, -6.84, 0.3, 0.95); add("pot_enamel_01", x1 - 0.24, 2.36, -6.84, 0.6, 1);
    put("oil_tin", x0 + 0.5, 2.36, -6.82, 0.1, 1.2);
  }
  W.metal(steel, BOX, 2, 1.78, -6.9, 0, 4.4, 0.016, 0.016); for (let i = 0; i < 9; i++) add("brass_pan_01", -0.2 + i * 0.5, 1.78 - 0.33 * (1 + (i % 3) * 0.14), -6.86, 0, 1 + (i % 3) * 0.14, Math.PI / 2);
  W.metal(0x2a2826, BOX, 5.24, 2.98, -6.74, 0, 2.5, 0.025, 0.025); [ham, salami, salami, garlic, ham, salami, chillies, garlic, salami].forEach((f, i) => f(W, 4.18 + i * 0.265, 2.97, -6.72)); garlic(W, -0.72, 2.32, -6.72); chillies(W, -2.4, 1.82, -6.72); garlic(W, -1.55, 1.82, -6.72); chillies(W, 4.1, 1.82, -6.72);
  // knives on their magnet by the prep board
  W.matte(0x241812, BOX, -1.2, 1.42, -6.925, 0, 0.8, 0.05, 0.02); for (let i = 0; i < 7; i++) { const x = -1.53 + i * 0.11, h = 0.14 + (i * 5 % 4) * 0.03; W.metal(0xe6e4de, BOX, x, 1.42 + h * 0.4, -6.905, 0, 0.03 + (i % 3) * 0.01, h, 0.006); W.matte(0x1a1512, BOX, x, 1.42 - 0.09, -6.905, 0, 0.022, 0.11, 0.018); }

  // the pass: tubs of toppings, stacks of plates, dockets on their rail, squeeze bottles, a pepper mill, a brass bell
  const q = parts(s, (a, d) => [a, -5.6 + d], 0), TP = 1.08;
  tubs.concat(0xb42a1c).forEach((c, i) => { const x = 0.95 + i * 0.27; s.metal(0xcfcdc8, BOX, x, 1.1, -5.83, 0, 0.255, 0.07, 0.25); s.matte(c, BOX, x, 1.137, -5.83, 0, 0.225, 0.012, 0.22); for (let j = 0; j < 12; j++) s.matte(vary(c), BIT, x + rnd(-0.095, 0.095), 1.148, -5.83 + rnd(-0.09, 0.09), rnd(0, 6), 0.055, 0.03, 0.05); });
  for (const x of [-1.15, -0.8, 4.75, 5.1]) plates(k, x, TP, -5.82, 8 + Math.round(rnd(0, 6)));
  for (const x of [-1.3, 5.4]) s.metal(0xcfcdc8, CYL, x, 1.36, -5.97, 0, 0.025, 0.56, 0.025); dockets(s, -1.3, 5.4, 1.64, -5.97, false, 26);
  [[-0.45, 0xb42a1c], [-0.37, 0xe8dcae], [-0.29, 0x3f6a2c], [3.42, 0x2a1a14], [3.5, 0xb42a1c], [3.58, 0xe8dcae]].forEach(([x, c]) => q.squeeze(x, TP, -0.24, c)); s.matte(0x5a3422, lathe([[0.001, 0], [0.03, 0], [0.02, 0.09], [0.026, 0.15], [0.012, 0.2], [0.02, 0.23], [0.001, 0.25]], 10), 0.0, TP, -5.8);
  for (const x of [-1.6, 2.75, 5.7]) { s.metal(brass, lathe([[0.05, 0], [0.048, 0.02], [0.03, 0.042], [0.006, 0.05], [0.006, 0.062], [0.001, 0.064]], 14), x, TP, -5.4); }
  for (const x of [0.55, 3.05]) s.art("towel", x, 0.86, -5.222, 0, 0.26, 0.36);
  for (let i = 0; i < 5; i++) q.jar(5.75 + (i % 3) * 0.13, TP, -0.2 + (i > 2 ? 0.13 : 0), [0xd8c8a0, 0x4a6a30, 0xc8902a][i % 3], 0.1, 0.08); for (const x of [-1.9, 0.3, 1.5, 4.0]) fx.steam(x, TP + 0.04, -5.52, 0.18, 3, 0.2);
  for (let x = -2.1; x < 6.4; x += 1.02) { for (const y of [0.16, 0.88]) s.matte(0x7a4a30, BOX, x + 0.02, y, -5.24, 0, 0.86, 0.035, 0.03); for (const dx of [-0.41, 0.45]) s.matte(0x7a4a30, BOX, x + dx, 0.52, -5.24, 0, 0.035, 0.75, 0.03); }
  for (let x = -1.9; x < 6.2; x += 1.5) { s.matte(0x1c1b1b, BOX, x, 0.016, -6.2, 0, 1.44, 0.014, 0.4); for (let i = 0; i < 9; i++) s.matte(0x2c2a2a, BOX, x - 0.62 + i * 0.155, 0.025, -6.2, 0, 0.04, 0.006, 0.36); }
  // deliveries at the end of the pass
  put("plastic_crate_02", 7.0, 0.01, -6.6, 0.08, 1.05); p.heap([0xc4281a, 0xd23a22, 0xb82418], 7.0, 0.2, 0.15, 0.2, 26, 0.1, 0.95, BALL); put("wooden_crate_02", 7.0, 0.01, -6.05, Math.PI / 2, 0.62); for (let i = 0; i < 12; i++) put("sweet_potato", 6.78 + (i % 6) * 0.09, 0.27 + (i % 2) * 0.03, -6.13 + (i > 5 ? 0.15 : 0), i, 1.5, 1.4, i);
  put("oil_tin", 6.72, 0.01, -6.86, 0.4, 1.7); put("korean_fire_extinguisher_01", 6.85, 0.75, -6.92, 0, 0.85); put("wooden_bucket_01", 7.42, 0.01, -6.7, 0.3, 0.8);

  // the oven: a ring of bricks round its mouth, logs and tools to hand, dough proving, flour on the floor, the round itself
  for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12, r = 0.335; k.matte(vary(0x8a3e26, 0.05), BOX, OX + Math.cos(a) * r, 1.18 + Math.sin(a) * r, MOUTH_Z + 0.012, 0, 0.096, 0.09, 0.05, 0, a - Math.PI / 2); }
  k.metal(brass, DISC, OX + 0.42, 1.55, MOUTH_Z + 0.012, 0, 0.12, 0.02, 0.12, Math.PI / 2); s.matte(0xf6f0e0, DISC, OX + 0.42, 1.55, MOUTH_Z + 0.024, 0, 0.1, 0.004, 0.1, Math.PI / 2); s.matte(0xa82018, BOX, OX + 0.43, 1.565, MOUTH_Z + 0.03, 0, 0.008, 0.06, 0.004, 0, -0.6);
  k.metal(0x2a2826, CYL, OX, 3.32, OZ - 0.3, 0, 0.42, 0.06, 0.42); k.matte(0x4e2a1c, RING, OX, 1.02, OZ, 0, 2.32, 2.2, 2.12);
  fx.sparks(OX - 0.05, 1.2, MOUTH_Z + 0.03, 12); fx.glow(OX, 1.16, MOUTH_Z + 0.1, 1.1, 0.07); for (let i = 0; i < 6; i++) fx.smoke(OX + rnd(-0.1, 0.1), 1.45, MOUTH_Z + 0.06, 0.2, 1, 0.16);
  for (const [x, y, z, r] of [[-6.8, 0, -6.4, 0.2], [-6.82, 0, -5.95, -0.2], [-6.8, 0.42, -6.2, 0.1]]) sack(k, x, y, z, r);
  for (const [x, len] of [[OX + 1.45, 0.95], [OX + 1.87, 0.8]]) { W.matte(wood, CYL, x, 2.62 - len / 2, -6.93, 0, 0.032, len, 0.032); W.metal(0xc8c6c0, DISC, x, 2.76, -6.93, 0, 0.36, 0.012, 0.36, Math.PI / 2); W.matte(0x2a2826, BOX, x, 2.5, -6.94, 0, 0.1, 0.03, 0.05); } // peels on the wall
  for (let j = 0; j < 9; j++) k.matte(j % 3 ? 0xe6d9bc : 0xd8c8a4, BOX, OX + 1.6 + rnd(-0.015, 0.015), 1.15 + j * 0.046, OZ - 0.05 + rnd(-0.015, 0.015), rnd(-0.05, 0.05), 0.4, 0.04, 0.4);
  k.matte(0xb98a56, BOX, OX - 0.94, 1.03, OZ + 0.9, 0, 0.62, 0.05, 0.5); for (let i = 0; i < 12; i++) s.matte(vary(0xf2e6cc, 0.02), BALL, OX - 1.15 + (i % 4) * 0.14, 1.08, OZ + 0.75 + Math.floor(i / 4) * 0.145, 0, 0.12, 0.08, 0.12);
  const o = parts(s, (a, d) => [OX + a, MOUTH_Z + d], 0); o.bowl(0.86, 1.0, -0.05, 0.12, [0xc23a20, 0xd04a2c]); o.bowl(1.08, 1.0, -0.2, 0.12, [0xfaf4e4, 0xf2ead2]); o.bowl(0.92, 1.0, -0.36, 0.1, [0x3f7a2c, 0x4c8a2c]);
  put("wooden_bucket_01", OX + 0.98, 0.01, MOUTH_Z + 0.22, 0, 0.75); for (let i = 0; i < 5; i++) s.matte(vary(0x7a5636), CYL, OX + 0.98 + rnd(-0.06, 0.06), 0.36, MOUTH_Z + 0.22 + rnd(-0.06, 0.06), 0, 0.05, 0.36, 0.05, rnd(-0.2, 0.2), rnd(-0.2, 0.2));
  for (let i = 0; i < 34; i++) s.matte(0xa58a72, DISC, OX + rnd(-0.9, 0.9), 0.004, OZ + 1.9 + rnd(-0.5, 0.6), 0, rnd(0.01, 0.05), 0.002, rnd(0.01, 0.04));
  const round = pizzaRound(group, OX, 1.046, MOUTH_Z); fx.done();
  return { props, more, flare: 0, on: true,
    show(phase) { this.on = phase === "service" || phase === "prep"; fx.show(this.on); hot.visible = this.on; round.tick(0, this.on); toss.show(this.on); },
    tick(dt, t, chefs) { fx.mat.uniforms.t.value = t % 3600; if (!this.on) return; toss.tick(dt, stirring(chefs, toss)); fx.mat.uniforms.flare.value = this.flare = toss.flare; dip.forEach(b => b.tick(t)); round.tick(t, true); } };
}

/* ---------- Il Margine: the open kitchen in the corner ---------- */
export function margineKitchen(group, walls, { KX }) {
  const k = kit(group), s = quiet(group), W = kit(walls.back), fx = makeFx(group), RX = 9.45, U = 0.956, Y = 0.94, props = [], more = [], add = (...a) => props.push(a), put = (...a) => more.push(a);
  const enamel = 0x24443a, hot = working(group), hk = kit(hot);
  // the range in green enamel and brass: oven doors with a glow behind the glass, knobs, a rail with towels
  k.matte(enamel, BOX, 9.09, 0.45, -4.4, 0, 0.02, 0.88, 4.8); const r = parts(s, (a, d) => [9.08 - d, a], -Math.PI / 2, hk);
  for (let i = 0; i < 5; i++) { const z = -6.32 + i * 0.96; r.oven(z, 0, 0.8); r.knobs(z - 0.38, z + 0.38, 0, 4, 0x1a1a1a); } s.metal(brass, BOX, 9.075, 0.885, -4.4, 0, 0.03, 0.03, 4.8); s.metal(brass, BOX, 9.075, 0.74, -4.4, 0, 0.02, 0.012, 4.8);
  for (const z of [-5.5, -3.3]) s.art("towel", 9.0, 0.5, z, -Math.PI / 2, 0.24, 0.34);
  // the hood to match: a sloping canopy banded in brass, with a duct to the ceiling and a strip of light
  k.matte(enamel, deck([[0, 0], [-1.02, 0], [-1.02, 0.2], [-0.5, 0.72], [0, 0.72]], 5.4), 10.0, 2.52, -6.95, 0, 1, 1, 1); k.matte(enamel, BOX, 9.78, 3.42, -4.3, 0, 0.44, 0.36, 1.3);
  for (const y of [2.54, 2.71]) k.metal(brass, BOX, 8.975, y, -4.25, 0, 0.025, 0.035, 5.42); for (let z = -6.8; z < -1.5; z += 0.425) s.metal(brass, BALL, 8.97, 2.625, z, 0, 0.032, 0.032, 0.032); for (const z of [-6.95, -5.6, -4.25, -2.9, -1.55]) k.metal(brass, BOX, 9.235, 2.985, z, 0, 0.74, 0.02, 0.035, 0, 0.785);
  // spice jars, ladles and knives along the tiles, a crock of spoons
  s.metal(0xd8d6d0, BOX, 9.9, 1.5, -4.3, 0, 0.16, 0.02, 4.4); for (let i = 0; i < 30; i++) { const z = -6.4 + i * 0.145, c = [0x8a2a1c, 0xc8902a, 0x4a6a30, 0x3a2a1c, 0xd8c8a0, 0xa84a24][i % 6]; s.matte(c, CYL, 9.9, 1.56, z, 0, 0.075, 0.1, 0.075); s.metal(brass, CYL, 9.9, 1.62, z, 0, 0.08, 0.025, 0.08); }
  for (let i = 0; i < 9; i++) { const z = -6.1 + i * 0.09, h = 0.22 + (i % 3) * 0.04; s.metal(steel, BOX, 9.955, 1.46 - h / 2, z, 0, 0.008, h, 0.014); s.metal(steel, i % 2 ? BALL : BOX, 9.94, 1.46 - h, z, 0, 0.03, 0.05, 0.05); }
  s.matte(0x241812, BOX, 9.96, 1.3, -2.1, 0, 0.02, 0.05, 0.8); for (let i = 0; i < 7; i++) { const z = -2.42 + i * 0.11, h = 0.14 + (i * 5 % 4) * 0.03; s.metal(0xe6e4de, BOX, 9.94, 1.3 + h * 0.4, z, 0, 0.006, h, 0.03 + (i % 3) * 0.01); s.matte(0x1a1512, BOX, 9.94, 1.21, z, 0, 0.018, 0.11, 0.022); }
  s.matte(0xe8e0d0, CYL, 9.8, 1.03, -6.62, 0, 0.12, 0.18, 0.12); for (let i = 0; i < 6; i++) s.matte(i % 2 ? wood : 0xc8c6c0, CYL, 9.8 + rnd(-0.03, 0.03), 1.2, -6.62 + rnd(-0.03, 0.03), 0, 0.016, 0.3, 0.016, rnd(-0.2, 0.2), rnd(-0.2, 0.2));
  [1.5, 1.2, 1.4, 1.05, 1.5, 1.2, 1.3].forEach((c, i) => add("brass_pan_01", 9.9, 2.33 - 0.33 * c, -6.15 + i * 0.6, 0, c, Math.PI / 2, 0, -Math.PI / 2));
  // the range at work: gas under every pan, steam off them, one that tosses and flames up
  for (const z of [-6.2, -5.4, -4.6, -3.8, -3.0, -2.2]) fx.gas(RX, 0.95, z, 0.44);
  fx.steam(RX, U + 0.04, -6.2, 0.18, 6); fx.steam(RX, U + 0.24, -5.4, 0.26, 9, 0.34); fx.bubbles(RX, U + 0.212, -5.4, 0.27, 0.6); fx.steam(RX, U + 0.04, -3.8, 0.18, 6); fx.steam(RX, U + 0.04, -3.0, 0.15, 4, 0.24); fx.bubbles(RX, U + 0.018, -3.0, 0.22, 0.4); fx.steam(RX, U + 0.04, -2.2, 0.2, 7);
  const toss = tossPan(group, RX, U, -4.6, 0, [0xe57a48, 0xf0a070, 0x4a7a30, 0xf0cf4a, 0xeee0b0, 0xc4281a], true); fx.flare(RX, U + 0.03, -4.6, 0.7); fx.steam(RX, U + 0.06, -4.6, 0.2, 5, 0.24);
  // small copper pots kept warm between the burners at the back
  const b = parts(hk, (a, d) => [9.86 - d, a], -Math.PI / 2); for (const [z, c] of [[-5.8, 0x5a2414], [-5.0, 0xe9dcb0], [-4.2, 0x7a3a18], [-3.4, 0x3f5a24], [-2.6, 0xd8a24a]]) b.pot(z, U, 0.03, 0.5, c, 0xc0703f);

  // the side counter: tagliatelle drying in nests, a sheet of pasta being cut, lemons, bowls, a dessert to go
  const c = parts(s, (a, d) => [a, -1.6 + d], 0); c.board(8.02, Y, 0.0, 0.66, 0.46, 0xc59a66); for (let i = 0; i < 24; i++) s.matte(0xf4ecd8, DISC, 8.02 + rnd(-0.3, 0.3), Y + 0.029, -1.6 + rnd(-0.2, 0.2), 0, rnd(0.02, 0.09), 0.002, rnd(0.02, 0.07));
  for (let i = 0; i < 9; i++) c.nest(7.8 + (i % 3) * 0.115, Y + 0.028, -0.13 + Math.floor(i / 3) * 0.125); s.matte(0xefdca6, BOX, 8.23, Y + 0.032, -1.58, 0.04, 0.18, 0.006, 0.36); c.knife(8.3, Y + 0.036, 0.1, 1.4);
  s.metal(0xe2e0da, BOX, 8.55, Y + 0.13, -1.72, 0, 0.22, 0.13, 0.13); s.metal(0x9a9890, CYL, 8.55, Y + 0.18, -1.64, 0, 0.05, 0.19, 0.05, 0, Math.PI / 2); s.metal(steel, BOX, 8.7, Y + 0.13, -1.72, 0, 0.12, 0.012, 0.012);
  add("wooden_bowl_01", 8.55, Y, -1.46, 0, 0.7); add("lemon", 8.52, Y + 0.09, -1.47, 0, 1.0, 1.4); add("lemon", 8.59, Y + 0.09, -1.43, 2, 1.0, 1.5); add("strawberry_chocolate_cake", 8.98, Y, -1.6, 0.4, 1.1); add("metal_jug", 9.36, Y, -1.66, 1, 0.95); add("brass_pot_01", 9.7, Y, -1.6, 0.5, 0.95); c.bowl(9.3, Y, 0.17, 0.09, [0x4f8c34, 0x7aa84a]);
  for (let i = 0; i < 4; i++) { const x = 7.92 + i * 0.58; k.matte(enamel, BOX, x, 0.46, -1.293, 0, 0.54, 0.8, 0.02); s.metal(brass, BOX, x + 0.18, 0.62, -1.27, 0, 0.022, 0.26, 0.03); for (const y of [0.13, 0.79]) s.metal(0xb8934a, BOX, x, y, -1.28, 0, 0.44, 0.012, 0.01); for (const d of [-0.22, 0.22]) s.metal(0xb8934a, BOX, x + d, 0.46, -1.28, 0, 0.012, 0.66, 0.01); }

  // brass shelves in the corner: china, copper, jars of preserved lemons and olives
  const v = parts(W, (a, d) => [a, -6.86 + d], 0); for (const y of [1.45, 1.92, 2.39]) { W.metal(brass, BOX, 8.12, y - 0.012, -6.84, 0, 1.62, 0.024, 0.28); } for (const x of [7.34, 8.9]) W.metal(brass, BOX, x, 1.9, -6.72, 0, 0.022, 1.06, 0.022);
  for (let i = 0; i < 5; i++) plates(W, 7.52 + i * 0.3, 1.45, -6.83, 5 + (i * 3) % 6); [0xe0b83a, 0x5a6a2a, 0x9a2414, 0xe8dcae, 0x3a2a1c, 0xe0b83a, 0x7a8a3a, 0xc8472a, 0xd8c8a0, 0x5a6a2a].forEach((h, i) => v.jar(7.44 + i * 0.15, 1.92, 0.01, h, 0.17 + (i % 3) * 0.03, 0.115)); [0.75, 0.6, 0.85, 0.6, 0.7].forEach((z, i) => v.pot(7.52 + i * 0.3, 2.39, 0.02, z, 0, 0xc0703f));
  garlic(W, 7.5, 1.42, -6.74); chillies(W, 8.74, 1.42, -6.74);

  // the pass: silver cloches, micro herbs, sauces, folded linen, dockets, brass on its panels
  for (const z of [-6.62, -1.72]) s.metal(brass, CYL, KX + 0.3, 1.36, z, 0, 0.025, 0.56, 0.025); dockets(s, -6.62, -1.72, 1.64, KX + 0.3, true, 18);
  for (let z = -6.35; z < -1.6; z += 0.9) { for (const y of [0.2, 0.86]) s.metal(0xb8934a, BOX, KX - 0.31, y, z, 0, 0.016, 0.02, 0.74); for (const d of [-0.37, 0.37]) s.metal(0xb8934a, BOX, KX - 0.31, 0.53, z + d, 0, 0.016, 0.68, 0.02); }
  s.metal(brass, CYL, KX - 0.42, 0.14, -4.1, 0, 0.035, 5.1, 0.035, Math.PI / 2); k.metal(brass, BOX, KX - 0.378, 1.04, -4.1, 0, 0.012, 0.06, 5.3);
  plates(k, KX + 0.2, 1.08, -6.52, 13); plates(k, KX + 0.2, 1.08, -1.75, 9); for (const [dx, z] of [[-0.12, -5.68], [0.14, -4.92], [-0.1, -2.7]]) k.metal(0xf0eee8, CLOCHE, KX + dx, 1.082, z);
  const h = parts(s, (a, d) => [KX + d, a], Math.PI / 2); for (const [z, g] of [[-4.2, 0x5a9a34], [-4.0, 0x8a3a5a], [-3.4, 0x7ab04a]]) { s.metal(steel, BOX, KX + 0.24, 1.1, z, 0, 0.17, 0.04, 0.17); for (let i = 0; i < 20; i++) s.matte(vary(g), BIT, KX + 0.24 + rnd(-0.07, 0.07), 1.13 + rnd(0, 0.02), z + rnd(-0.07, 0.07), rnd(0, 6), 0.028, 0.035, 0.028); }
  [[-5.1, 0x5a2414], [-5.02, 0xe8dcae], [-4.94, 0x3f6a2c], [-2.45, 0x5a2414], [-2.37, 0xd8a24a]].forEach(([z, g]) => h.squeeze(z, 1.08, 0.27, g)); for (const z of [-5.95, -2.05]) for (let i = 0; i < 4; i++) s.matte(0xf4eee2, BOX, KX + 0.22, 1.09 + i * 0.014, z, 0, 0.17, 0.012, 0.24);
  for (const z of [-6.0, -5.3, -4.55, -3.8, -3.05]) fx.steam(KX, 1.12, z, 0.16, 3, 0.18);
  put("korean_fire_extinguisher_01", 9.86, 0.0, -0.95, -Math.PI / 2, 0.85); fx.done();
  return { props, more, flare: 0, on: true,
    show(phase) { this.on = phase === "service" || phase === "prep"; fx.show(this.on); hot.visible = this.on; toss.show(this.on); },
    tick(dt, t, chefs) { if (!this.on) return; fx.mat.uniforms.t.value = t % 3600; toss.tick(dt, stirring(chefs, toss)); fx.mat.uniforms.flare.value = this.flare = toss.flare; } };
}
