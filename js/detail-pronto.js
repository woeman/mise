/* Mise: fine detail in Trattoria Pronto's dining room and bar. See js/detail3d.js for the kit. */
import * as THREE from "three";
import { kit, BOX, CYL, DISC, BALL, RING, lathe, rnd, curtain, BOTTLE, frame, festoon } from "./detail3d.js";

export function pronto(group, walls, tables, { BX }) {
  let k = kit(walls.back); // the back wall: rails and skirting, the specials board, the clock, posters, a string of bulbs
  const run = (z, len, along) => { for (const [y, h, d, c] of [[0.93, 0.05, 0.05, 0x5a3220], [0.07, 0.14, 0.03, 0x3a2014], [3.1, 0.1, 0.09, 0xead2a8], [3.0, 0.04, 0.05, 0xead2a8]]) along ? k.matte(c, BOX, z + d / 2, y, 0, 0, d, h, len) : k.matte(c, BOX, 0, y, z + d / 2, 0, len, h, d); };
  run(-6.95, 20, false);
  frame(k, "board", 8.15, 2.05, -6.98, 0, 2.2, 1.35, 0x6a4028);
  k.matte(0x2a1a10, DISC, -8.2, 2.3, -6.97, 0, 0.62, 0.05, 0.62, Math.PI / 2); k.art("clock", -8.2, 2.3, -6.94, 0, 0.52, 0.52, 0, new THREE.CircleGeometry(0.5, 20));
  frame(k, "p0", -9.35, 2.05, -6.98, 0, 0.6, 0.8); frame(k, "p1", -7.1, 2.05, -6.98, 0, 0.6, 0.8);
  festoon(k, [-10, 2.95, -6.85], [-6.4, 2.95, -6.85], 0.16, 9); for (const x of [-2.6, 1.5, 5.7]) festoon(k, [x, 2.95, -6.85], [x + 4.1, 2.95, -6.85], 0.16, 10);
  k = kit(walls.left);
  run(-9.95, 14, true); frame(k, "p2", -9.98, 2.1, 4.75, Math.PI / 2, 0.75, 1.0); frame(k, "p1", -9.98, 2.1, 5.85, Math.PI / 2, 0.75, 1.0); frame(k, "p0", -9.98, 2.1, -5.9, Math.PI / 2, 0.75, 1.0);
  for (const z of [-7, -2.4, 2.2]) festoon(k, [-9.85, 3.0, z], [-9.85, 3.0, z + 4.6], 0.13, 11);
  k = kit(walls.front); // half curtains on brass rods
  for (const xc of [-5.7, 0.3]) {
    k.metal(0xc9a24f, CYL, xc, 1.68, 6.94, 0, 0.025, 3, 0.025, 0, Math.PI / 2); for (const dx of [-0.74, 0.74]) k.matte(0xf3ead8, curtain(1.4, 0.75, 7), xc + dx, 0.92, 6.95, Math.PI);
  }
  k = kit(group);

  // tables: a red check over the white cloth, a pedestal under it, oil and vinegar, salt and pepper, a menu standing up
  tables.forEach((t, i) => {
    if (t.room === "bar") return;
    if (t.long) { k.art("check", t.x, 0.7825, t.z, Math.PI / 2, 4.0, 0.34, -Math.PI / 2); }
    else {
      const two = t.seats.length === 2, six = t.seats.length === 6;
      if (two) k.art("check", t.x, 0.7825, t.z, 0.4, 0.9, 0.9, -Math.PI / 2, new THREE.CircleGeometry(0.5, 28)); else k.art("check", t.x, 0.7825, t.z, 0, six ? 1.7 : 0.94, six ? 0.8 : 0.94, -Math.PI / 2);
      for (const dx of six ? [-0.6, 0.6] : [0]) { k.matte(0x3a2014, CYL, t.x + dx, 0.38, t.z, 0, 0.12, 0.72, 0.12); k.metal(0x2a2622, DISC, t.x + dx, 0.03, t.z, 0, 0.56, 0.05, 0.56); }
    }
    const a = t.long ? [0.02, 1.2] : t.seats.length === 2 ? [0.12, 0.05] : t.seats.length === 6 ? [0.02, 0.13] : [-0.02, 0.13], X = t.x + a[0], Z = t.z + a[1];
    k.matte(0xb8902a, BOTTLE, X, 0.785, Z, 0, 0.8, 0.8, 0.8); k.matte(0x3a1418, BOTTLE, X + 0.055, 0.785, Z, 0, 0.8, 0.8, 0.8); k.matte(0xf4f1ea, CYL, X + 0.02, 0.815, Z + 0.055, 0, 0.032, 0.06, 0.032); k.matte(0x2a2420, CYL, X + 0.06, 0.815, Z + 0.055, 0, 0.032, 0.06, 0.032);
    if (i % 2) { const [mx, mz] = t.seats.length === 2 ? [-0.27, 0.1] : [-0.14, -0.1]; k.art("menu", t.x + mx, 0.86, t.z + mz, 0.6, 0.11, 0.155, -0.12); }
  });

  // the bar: panelled front, an espresso machine and grinder, beer taps, the till, napkins and straws
  const F = BX + 0.36; for (let z = -4.55; z < 3.8; z += 1.0) { for (const y of [0.3, 0.98]) k.matte(0x7a4a30, BOX, F, y, z, 0, 0.03, 0.035, 0.84); for (const d of [-0.42, 0.42]) k.matte(0x7a4a30, BOX, F, 0.64, z + d, 0, 0.03, 0.7, 0.035); }
  for (let z = -4.6; z <= 3.4; z += 1.0) { k.metal(0xc9a24f, DISC, BX + 0.9, 0.02, z, 0, 0.36, 0.03, 0.36); k.metal(0xc9a24f, RING, BX + 0.9, 0.3, z, 0, 0.36, 1, 0.36); }
  const ex = -9.84, ez = -0.6;
  k.metal(0xd9d7d0, BOX, ex, 1.24, ez, 0, 0.34, 0.26, 0.74); k.metal(0xb02a22, BOX, ex + 0.02, 1.39, ez, 0, 0.38, 0.05, 0.78); k.metal(0x3a3836, BOX, ex + 0.12, 1.03, ez, 0, 0.4, 0.05, 0.74);
  for (const d of [-0.2, 0.05]) { k.metal(0xe6e4de, CYL, ex + 0.2, 1.24, ez + d, 0, 0.08, 0.07, 0.08); k.matte(0x1a1410, BOX, ex + 0.3, 1.2, ez + d, 0, 0.16, 0.022, 0.025); k.matte(0xf7f3ea, CYL, ex + 0.2, 1.08, ez + d, 0, 0.055, 0.045, 0.055); }
  k.metal(0xe6e4de, CYL, ex + 0.2, 1.17, ez + 0.3, 0, 0.012, 0.2, 0.012); k.glow(0x8fe08a, BOX, ex + 0.172, 1.32, ez - 0.28, 0, 0.004, 0.02, 0.02);
  for (let i = 0; i < 10; i++) k.matte(0xf7f3ea, CYL, ex - 0.08 + (i % 2) * 0.09, 1.44, ez - 0.3 + Math.floor(i / 2) * 0.12, 0, 0.065, 0.05, 0.065);
  k.matte(0x2a2826, BOX, ex, 1.12, ez + 0.53, 0, 0.17, 0.22, 0.15); k.matte(0x5a3a1c, new THREE.CylinderGeometry(0.08, 0.04, 0.15, 10), ex, 1.31, ez + 0.53);
  k.metal(0xd6b25c, CYL, BX - 0.05, 1.32, 0.35, 0, 0.07, 0.32, 0.07); k.metal(0xd6b25c, CYL, BX - 0.05, 1.48, 0.35, 0, 0.08, 0.56, 0.08, Math.PI / 2);
  [0xb02a22, 0x1f5a3a, 0xf0e6cc].forEach((c, i) => { const z = 0.17 + i * 0.18; k.matte(c, BOX, BX - 0.09, 1.62, z, 0, 0.035, 0.18, 0.045, 0, 0.12); k.metal(0xd8d6d0, CYL, BX - 0.13, 1.42, z, 0, 0.022, 0.1, 0.022); }); k.metal(0x8a8884, BOX, BX - 0.1, 1.166, 0.35, 0, 0.2, 0.012, 0.56);
  k.matte(0x1c1c1e, BOX, BX - 0.12, 1.33, 2.85, 0, 0.03, 0.22, 0.32, 0, 0.25); k.glow(0x9cc4d8, BOX, BX - 0.139, 1.333, 2.85, 0, 0.004, 0.18, 0.28, 0, 0.25); k.matte(0x1c1c1e, BOX, BX - 0.08, 1.18, 2.85, 0, 0.2, 0.04, 0.2);
  for (const z of [-3.05, -0.25, 2.2]) { k.metal(0xc8c6c0, BOX, BX + 0.08, 1.2, z, 0, 0.12, 0.08, 0.14); k.matte(0xfaf6ee, BOX, BX + 0.08, 1.225, z, 0, 0.1, 0.07, 0.12); k.matte(0x24221f, CYL, BX + 0.06, 1.21, z + 0.15, 0, 0.07, 0.1, 0.07); for (let i = 0; i < 5; i++) k.matte(i % 2 ? 0xd8332c : 0xf4efe4, CYL, BX + 0.06 + rnd(-0.02, 0.02), 1.3, z + 0.15 + rnd(-0.02, 0.02), 0, 0.007, 0.15, 0.007, rnd(-0.15, 0.15), rnd(-0.15, 0.15)); }
  k.metal(0xd8d6d0, lathe([[0.001, 0], [0.036, 0], [0.045, 0.14], [0.03, 0.19], [0.03, 0.22], [0.001, 0.225]]), BX - 0.15, 1.16, -2.05); k.metal(0xd8d6d0, lathe([[0.001, 0], [0.036, 0], [0.045, 0.14], [0.03, 0.19], [0.03, 0.22], [0.001, 0.225]]), BX - 0.15, 1.16, -1.9);

  // the front door: a mat, the host's stand with menus and a lamp, a coat stand
  k.art("mat", 5.5, 0.008, 6.35, 0, 1.5, 0.66, -Math.PI / 2);
  k.matte(0x4a2a1a, BOX, 4.0, 0.52, 6.45, 0, 0.55, 1.04, 0.4); k.matte(0x7a4a30, BOX, 4.0, 1.07, 6.45, 0, 0.64, 0.05, 0.5, 0.12); for (let j = 0; j < 5; j++) k.matte(0x8a2f2a, BOX, 3.88, 1.11 + j * 0.012, 6.45, rnd(-0.1, 0.1), 0.2, 0.01, 0.28); k.art("menu", 3.88, 1.172, 6.45, 0, 0.18, 0.26, -Math.PI / 2);
  k.metal(0xc9a24f, CYL, 4.2, 1.22, 6.4, 0, 0.02, 0.26, 0.02); k.glow(0xffe0a4, new THREE.CylinderGeometry(0.05, 0.09, 0.11, 10), 4.2, 1.38, 6.4);
  k.matte(0x3a2014, CYL, 2.5, 0.9, 6.65, 0, 0.045, 1.8, 0.045); k.matte(0x3a2014, DISC, 2.5, 0.03, 6.65, 0, 0.46, 0.05, 0.46);
  [[0x2a3a55, 0], [0x7a2c2c, 1.6], [0x8a7550, 3.2], [0x24221f, 4.7]].forEach(([c, a]) => { const x = 2.5 + Math.sin(a) * 0.16, z = 6.65 + Math.cos(a) * 0.16; k.matte(c, BALL, x, 1.28, z, a, 0.3, 0.86, 0.17); k.matte(c, BALL, x, 1.62, z, a, 0.2, 0.2, 0.14); });
}
