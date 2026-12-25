/* Mise: fine detail in Il Margine's dining room, private room and bar. See js/detail3d.js for the kit. */
import * as THREE from "three";
import { kit, BOX, CYL, DISC, BALL, RING, lathe, rnd, plates, flowers, CANDELABRA, SCONCE, BUCKET } from "./detail3d.js";

export function margine(group, walls, { MBX, PIX, PIZ }) {
  let k = kit(walls.front); for (const x of [-8.7, -4.1, 0.85, 4.75]) SCONCE(k, x, 2.1, 6.97, Math.PI); k.art("brass", -1.6, 2.78, 6.965, Math.PI, 0.9, 0.22);
  k = kit(walls.right); for (const z of [-0.35, 1.95, 3.5, 6.2]) SCONCE(k, 9.97, 2.1, z, -Math.PI / 2);
  k = kit(walls.left); for (const z of [1.1, 6.4]) SCONCE(k, -9.97, 2.35, z, Math.PI / 2);
  k = kit(walls.privB); for (const x of [6.3, 9.0]) SCONCE(k, x, 2.1, 2.72, 0);
  k = kit(group);
  // rugs: under the piano, the private table and the settee, and a runner in from the door
  k.art("rug", PIX, 0.008, PIZ - 0.35, 0, 3.3, 3.0, -Math.PI / 2); k.art("rug", 7.6, 0.008, 4.85, 0, 4.0, 3.6, -Math.PI / 2); k.art("rug", 7.7, 0.008, 1.05, 0, 3.0, 2.0, -Math.PI / 2); k.art("runner", -1.6, 0.008, 5.5, 0, 1.1, 2.9, -Math.PI / 2);
  // the settee where parties wait, with a low table, and a sideboard for the floor staff
  k.matte(0x5a1626, BOX, 7.7, 0.32, 2.12, 0, 1.9, 0.2, 0.6); k.matte(0x6a1c2e, BOX, 7.7, 0.66, 2.38, 0, 1.9, 0.6, 0.12); for (const d of [-0.98, 0.98]) k.matte(0x6a1c2e, BOX, 7.7 + d, 0.46, 2.15, 0, 0.1, 0.42, 0.6);
  for (let i = 0; i < 14; i++) k.metal(0xd6b25c, BALL, 6.92 + (i % 7) * 0.26, 0.6 + (i > 6 ? 0.18 : 0), 2.315, 0, 0.022, 0.022, 0.012); for (const [dx, c] of [[-0.68, 0x2f5a48], [0.66, 0xc8a25a]]) k.matte(c, BOX, 7.7 + dx, 0.56, 2.2, 0.2 * Math.sign(dx), 0.36, 0.34, 0.1, 0.25);
  for (const dx of [-0.88, 0.88]) for (const dz of [-0.22, 0.24]) k.metal(0xd6b25c, CYL, 7.7 + dx, 0.11, 2.12 + dz, 0, 0.035, 0.22, 0.035);
  k.metal(0xd6b25c, CYL, 7.7, 0.22, 1.15, 0, 0.04, 0.44, 0.04); k.metal(0xd6b25c, DISC, 7.7, 0.02, 1.15, 0, 0.36, 0.03, 0.36); k.matte(0xece4d6, DISC, 7.7, 0.45, 1.15, 0, 0.62, 0.03, 0.62); flowers(k, 7.7, 0.56, 1.15, 0.12, 6, [0xf6f0e6, 0xe8a8b0]);
  k.matte(0x3a2216, BOX, 9.68, 0.46, 0.8, 0, 0.5, 0.86, 1.9); k.matte(0xe2d8c8, BOX, 9.66, 0.905, 0.8, 0, 0.56, 0.03, 1.96); for (const d of [-0.47, 0.47]) { k.matte(0x4c2e1e, BOX, 9.42, 0.44, 0.8 + d, 0, 0.02, 0.68, 0.84); k.metal(0xd6b25c, BOX, 9.4, 0.55, 0.8 + d * 0.2, 0, 0.02, 0.16, 0.02); }
  plates(k, 9.7, 0.92, 0.1, 12); plates(k, 9.7, 0.92, 0.45, 9); for (let j = 0; j < 7; j++) k.matte(0xf4eee2, BOX, 9.68, 0.935 + j * 0.018, 0.85, 0, 0.2, 0.015, 0.2); CANDELABRA(k, 9.72, 0.92, 1.25, Math.PI / 2); for (const z of [1.5, 1.62]) k.matte(0x4a1420, lathe([[0.001, 0], [0.06, 0], [0.08, 0.05], [0.02, 0.13], [0.016, 0.2], [0.03, 0.23], [0.001, 0.2]]), 9.7, 0.92, z);
  // the cheese trolley
  { const x = 6.15, z = 0.1; for (const y of [0.3, 0.78]) k.matte(0x5a3422, BOX, x, y, z, 0.3, 0.95, 0.035, 0.52); for (const dx of [-0.42, 0.42]) for (const dz of [-0.22, 0.22]) { const X = x + dx * Math.cos(0.3) + dz * Math.sin(0.3), Z = z - dx * Math.sin(0.3) + dz * Math.cos(0.3); k.metal(0xd6b25c, CYL, X, 0.45, Z, 0, 0.026, 0.76, 0.026); k.matte(0x1a1a1a, BALL, X, 0.05, Z, 0, 0.09, 0.09, 0.05); }
    [[-0.3, 0, 0xe8c26a, 0.24, 0.1], [0, 0.06, 0xf3ead2, 0.18, 0.06], [0.26, 0.03, 0xd8942e, 0.22, 0.13], [0.03, -0.14, 0xe9e2cc, 0.13, 0.07], [-0.12, 0.17, 0xc8b89a, 0.12, 0.05]].forEach(([dx, dz, c, d, h]) => { k.matte(c, new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1, false, 0.4, 5.3), x + dx, 0.8 + h / 2, z + dz, 0.3, d, h, d); }); for (let i = 0; i < 12; i++) k.matte(0x4a1a36, BALL, x + 0.14 + rnd(-0.05, 0.05), 0.82 + rnd(0, 0.04), z - 0.12 + rnd(-0.04, 0.04), 0, 0.03, 0.03, 0.03); plates(k, x - 0.2, 0.32, z, 8); }
  for (const [x, z] of [[-4.85, -4.1], [1.75, -1.35], [-1.55, 1.55], [4.6, 4.45]]) BUCKET(k, x, z);
  // the bar: brass fluting over the onyx, tools, and glasses stacked for champagne
  for (let z = 1.28; z < 6.2; z += 0.28) k.metal(0xc9a24f, BOX, MBX + 0.31, 0.56, z, 0, 0.022, 0.92, 0.03); for (const y of [0.14, 1.0]) k.metal(0xc9a24f, BOX, MBX + 0.31, y, 3.7, 0, 0.03, 0.05, 5);
  for (const z of [1.8, 3.1, 4.4, 5.7]) { k.metal(0xc9a24f, DISC, MBX + 0.8, 0.02, z, 0, 0.38, 0.03, 0.38); k.metal(0xc9a24f, RING, MBX + 0.8, 0.3, z, 0, 0.36, 1, 0.36); k.metal(0xc9a24f, RING, MBX + 0.8, 0.69, z, 0, 0.45, 1, 0.45); }
  for (const z of [3.3, 3.42, 1.55]) k.metal(0xe0deda, lathe([[0.001, 0], [0.036, 0], [0.045, 0.14], [0.03, 0.19], [0.03, 0.22], [0.001, 0.225]]), MBX - 0.15, 1.14, z); k.matte(0x24221f, BOX, MBX - 0.12, 1.147, 3.4, 0, 0.24, 0.014, 0.5);
  { const COUPE = lathe([[0.03, 0], [0.004, 0.006], [0.004, 0.07], [0.05, 0.095], [0.05, 0.11], [0.001, 0.1]], 9); [[3, 0], [2, 0.112], [1, 0.224]].forEach(([n, y]) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.metal(0xf0dca0, COUPE, MBX - 0.06 + (i - (n - 1) / 2) * 0.1, 1.14 + y, 4.75 - 0.35 + (j - (n - 1) / 2) * 0.1 - 0.0); }); }
  // the host's stand: the bookings, a pen, menus; the piano: candelabra and a tip glass
  k.matte(0xf6f0e0, BOX, 0.3, 1.15, 6.3, 0, 0.34, 0.025, 0.24); k.matte(0x6a1622, BOX, 0.3, 1.143, 6.3, 0, 0.37, 0.02, 0.27); k.matte(0x2a2420, BOX, 0.3, 1.164, 6.3, 0, 0.006, 0.006, 0.24); for (let i = 0; i < 6; i++) for (const d of [-0.085, 0.085]) k.matte(0x8a8070, BOX, 0.3 + d, 1.1635, 6.22 + i * 0.032, 0, 0.12, 0.002, 0.005);
  CANDELABRA(k, PIX - 0.55, 1.0, PIZ - 0.45); k.matte(0xf4eee0, BOX, PIX + 0.62, 1.015, PIZ - 0.55, 0.3, 0.14, 0.01, 0.2);
  // the private room: a sideboard with candles, flowers and two decanters
  k.matte(0x3a2216, BOX, 7.65, 0.44, 2.9, 0, 1.9, 0.84, 0.34); k.matte(0xe2d8c8, BOX, 7.65, 0.875, 2.9, 0, 1.96, 0.03, 0.38); for (const d of [-0.63, 0, 0.63]) { k.matte(0x4c2e1e, BOX, 7.65 + d, 0.44, 3.075, 0, 0.56, 0.66, 0.02); k.metal(0xd6b25c, BALL, 7.65 + d + 0.2, 0.46, 3.095, 0, 0.035, 0.035, 0.035); }
  CANDELABRA(k, 6.95, 0.89, 2.9); CANDELABRA(k, 8.35, 0.89, 2.9); k.metal(0xd6b25c, lathe([[0.001, 0], [0.06, 0], [0.08, 0.08], [0.05, 0.16], [0.07, 0.19], [0.001, 0.17]]), 7.65, 0.89, 2.9); flowers(k, 7.65, 1.12, 2.9, 0.26, 12, [0xf6f0e6, 0xe8a8b0, 0xb84a5c]);
}
