/* Mise: fine detail in both kitchens. See js/detail3d.js for the kit. */
import { kit, BOX, CYL, DISC, BALL, rnd, col, plates, dockets, tubs } from "./detail3d.js";

// Pronto: the pass, the back counter and the oven
export function prontoKitchen(group, { OX, OZ }) {
  const k = kit(group);
  // the pass: tubs of toppings, stacks of plates, dockets on their rail, panelling on the front
  tubs.concat(0xb42a1c).forEach((c, i) => { const x = 0.95 + i * 0.27; k.metal(0xcfcdc8, BOX, x, 1.1, -5.83, 0, 0.255, 0.07, 0.25); k.matte(c, BOX, x, 1.137, -5.83, 0, 0.225, 0.012, 0.22); for (let j = 0; j < 7; j++) k.matte(col.setHex(c).offsetHSL(rnd(-0.01, 0.01), 0, rnd(-0.06, 0.08)).getHex(), BALL, x + rnd(-0.09, 0.09), 1.148, -5.83 + rnd(-0.085, 0.085), 0, 0.05, 0.03, 0.05); });
  for (const x of [-1.15, -0.8, 4.75, 5.1]) plates(k, x, 1.08, -5.82, 8 + Math.round(rnd(0, 6)));
  for (const x of [-1.3, 5.4]) k.metal(0xcfcdc8, CYL, x, 1.36, -5.97, 0, 0.025, 0.56, 0.025); dockets(k, -1.3, 5.4, 1.64, -5.97, false, 17);
  for (let x = -2.1; x < 6.4; x += 1.02) { for (const y of [0.16, 0.88]) k.matte(0x7a4a30, BOX, x + 0.02, y, -5.24, 0, 0.86, 0.035, 0.03); for (const dx of [-0.41, 0.45]) k.matte(0x7a4a30, BOX, x + dx, 0.52, -5.24, 0, 0.035, 0.75, 0.03); }
  // tins of tomatoes and jars along the back counter, doors and handles under it
  for (const [x, n] of [[5.15, 3], [5.27, 2], [6.3, 2]]) for (let j = 0; j < n; j++) { k.matte(0xc23322, CYL, x, 0.96 + j * 0.125, -6.86, 0, 0.11, 0.12, 0.11); k.matte(0xf0e2b8, CYL, x, 0.96 + j * 0.125, -6.86, 0, 0.113, 0.045, 0.113); k.metal(0xd8d6d0, CYL, x, 1.021 + j * 0.125, -6.86, 0, 0.1, 0.006, 0.1); }
  for (let x = -2.0; x < 6.4; x += 0.9) { k.matte(0x4a4a48, BOX, x + 0.42, 0.45, -6.445, 0, 0.012, 0.78, 0.01); k.metal(0xe0ded8, BOX, x, 0.72, -6.43, 0, 0.3, 0.02, 0.03); }
  // by the oven: flour sacks, the peels, a stack of pizza boxes, dough under flour
  for (const [x, z, r] of [[-6.88, -6.3, 0.2], [-6.95, -5.8, -0.3], [-6.9, -6.05, 0.1]].map((q, i) => i === 2 ? [q[0], q[1], q[2], 1] : q)) { const y = x === -6.9 ? 0.62 : 0.22; k.matte(0xd9c6a0, BALL, x, y, z, r, 0.46, 0.46, 0.4); k.matte(0xc8b48c, BALL, x, y + 0.2, z, r, 0.2, 0.18, 0.16); k.matte(0x9a3a2a, BOX, x + 0.02, y, z + 0.19, r, 0.18, 0.1, 0.02); }
  for (const [x, t, len] of [[OX - 1.42, 0.14, 1.75], [OX - 1.52, 0.2, 1.55]]) { k.matte(0x9a6a3e, CYL, x, len / 2, OZ + 1.35, 0, 0.035, len, 0.035, -t, 0.06); k.metal(0xc8c6c0, DISC, x - 0.05, len + 0.13, OZ + 1.35 - t * len * 0.62, 0, 0.36, 0.012, 0.36, Math.PI / 2 - t); }
  for (let j = 0; j < 9; j++) k.matte(j % 3 ? 0xe6d9bc : 0xd8c8a4, BOX, OX + 1.6 + rnd(-0.015, 0.015), 1.15 + j * 0.046, OZ - 0.05 + rnd(-0.015, 0.015), rnd(-0.05, 0.05), 0.4, 0.04, 0.4);
  for (let i = 0; i < 6; i++) k.matte(0xf2e6cc, BALL, OX - 1.0 + (i % 3) * 0.17, 1.05, OZ + 0.8 + (i > 2 ? 0.17 : 0), 0, 0.14, 0.09, 0.14);
  for (let i = 0; i < 26; i++) k.matte(0xe9dcc4, DISC, OX + rnd(-0.9, 0.9), 0.004, OZ + 1.9 + rnd(-0.5, 0.6), 0, rnd(0.02, 0.09), 0.002, rnd(0.02, 0.07)); // flour on the floor

}

// Il Margine: the open kitchen
export function margineKitchen(group, { KX }) {
  const k = kit(group);
  // the kitchen: oven doors, knobs and towels along the range, a slatted hood, spice jars, dockets, brass on the pass
  for (let i = 0; i < 5; i++) { const z = -6.32 + i * 0.96; k.matte(0x1e1e20, BOX, 9.095, 0.4, z, 0, 0.02, 0.5, 0.78); k.metal(0xe0ded8, CYL, 9.05, 0.69, z, 0, 0.026, 0.74, 0.026, Math.PI / 2); for (const d of [-0.28, -0.09, 0.1, 0.29]) { k.metal(0xe0ded8, CYL, 9.08, 0.82, z + d, 0, 0.055, 0.04, 0.055, 0, Math.PI / 2); k.matte(0xb02a22, BOX, 9.056, 0.835, z + d, 0, 0.006, 0.02, 0.008); } }
  for (const z of [-5.5, -3.3]) k.art("towel", 9.03, 0.53, z, -Math.PI / 2, 0.24, 0.34);
  for (let z = -6.6; z < -1.6; z += 0.16) k.metal(0x9a9894, BOX, 9.045, 2.7, z, 0, 0.02, 0.24, 0.04); k.metal(0xe0ded8, BOX, 9.03, 2.55, -4.1, 0, 0.04, 0.03, 5.44); for (let z = -6.7; z < -1.4; z += 0.44) k.metal(0xe0ded8, BALL, 9.045, 2.95, z, 0, 0.03, 0.03, 0.03);
  k.metal(0xd8d6d0, BOX, 9.9, 1.5, -4.3, 0, 0.16, 0.02, 4.4); for (let i = 0; i < 30; i++) { const z = -6.4 + i * 0.145, c = [0x8a2a1c, 0xc8902a, 0x4a6a30, 0x3a2a1c, 0xd8c8a0, 0xa84a24][i % 6]; k.matte(c, CYL, 9.9, 1.56, z, 0, 0.075, 0.1, 0.075); k.metal(0xe0ded8, CYL, 9.9, 1.62, z, 0, 0.08, 0.025, 0.08); }
  k.matte(0xe8e0d0, CYL, 9.8, 1.03, -6.62, 0, 0.12, 0.18, 0.12); for (let i = 0; i < 6; i++) k.matte(i % 2 ? 0x9a6a3e : 0xc8c6c0, CYL, 9.8 + rnd(-0.03, 0.03), 1.2, -6.62 + rnd(-0.03, 0.03), 0, 0.016, 0.3, 0.016, rnd(-0.2, 0.2), rnd(-0.2, 0.2));
  for (const z of [-6.62, -1.72]) k.metal(0xd6b25c, CYL, KX + 0.3, 1.36, z, 0, 0.025, 0.56, 0.025); dockets(k, -6.62, -1.72, 1.64, KX + 0.3, true, 12);
  for (let z = -6.35; z < -1.6; z += 0.9) { for (const y of [0.2, 0.86]) k.metal(0xb8934a, BOX, KX - 0.31, y, z, 0, 0.016, 0.02, 0.74); for (const d of [-0.37, 0.37]) k.metal(0xb8934a, BOX, KX - 0.31, 0.53, z + d, 0, 0.016, 0.68, 0.02); }
  plates(k, KX + 0.2, 1.08, -6.52, 13); plates(k, KX + 0.2, 1.08, -1.75, 9);
  for (let i = 0; i < 4; i++) { const x = 7.92 + i * 0.58; k.matte(0x4a4a48, BOX, x + 0.29, 0.45, -1.296, 0, 0.012, 0.8, 0.008); k.metal(0xe8e6e0, BOX, x + 0.18, 0.55, -1.28, 0, 0.025, 0.3, 0.03); }
}
