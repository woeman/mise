/* Mise: fine detail outdoors: Pronto's shopfront and street, Il Margine's terrace. See js/detail3d.js for the kit. */
import * as THREE from "three";
import { kit, BOX, CYL, DISC, BALL, flowers } from "./detail3d.js";

export function street(walls) {
  let k = kit(walls.front); // lit windows and flower boxes
  for (const xc of [-5.7, 0.3]) {
    k.win("glowwin", xc - 0.75, 1.85, 7.158, 0, 1.38, 1.88); k.win("glowwin", xc + 0.75, 1.85, 7.158, 0, 1.38, 1.88);
    for (const dx of [-0.75, 0.75]) { k.matte(0x3a2014, BOX, xc + dx, 1.85, 7.17, 0, 0.05, 1.9, 0.04); k.matte(0x3a2014, BOX, xc + dx, 2.2, 7.17, 0, 1.4, 0.05, 0.04); }
    k.matte(0xb8593a, BOX, xc, 0.82, 7.32, 0, 2.7, 0.2, 0.22); flowers(k, xc, 0.95, 7.33, 2.5, 26, [0xd8332c, 0xf0a0a8, 0xf4efe4]);
  }
  k.matte(0x2a1a10, BOX, 5.5, 2.86, 7.22, 0, 2.3, 0.46, 0.05); k.art("sign", 5.5, 2.86, 7.25, 0, 2.2, 0.36);
  for (const x of [4.45, 6.55]) { k.metal(0x2a2622, BOX, x, 2.1, 7.26, 0, 0.04, 0.3, 0.12); k.glow(0xffd48a, CYL, x, 2.02, 7.34, 0, 0.12, 0.2, 0.12); k.metal(0x2a2622, new THREE.ConeGeometry(0.11, 0.09, 8), x, 2.17, 7.34); }
  k.metal(0xc9a24f, BOX, 5.5, 0.22, 7.2, 0, 1.4, 0.24, 0.015); k.matte(0x3a2014, BOX, 5.5, 1.25, 7.2, 0, 0.03, 2.4, 0.03);
  k = kit(walls.out); // on the pavement
  for (const xc of [-5.7, 0.3]) for (const dx of [-0.8, 0.8]) {
    const x = xc + dx; k.art("check", x, 0.758, 8.6, 0, 0.6, 0.6, -Math.PI / 2, new THREE.CircleGeometry(0.5, 20)); k.matte(0xf3dca8, CYL, x, 0.8, 8.6, 0, 0.06, 0.08, 0.06); k.glow(0xffd27a, BALL, x, 0.86, 8.6, 0, 0.03, 0.05, 0.03);
    k.metal(0x1c1b1a, DISC, x, 0.075, 8.6, 0, 0.42, 0.03, 0.42);
    for (const s of [-1, 1]) { k.matte(0xa83a2c, BOX, x, 0.495, 8.6 + s * 0.45, 0, 0.36, 0.05, 0.36); for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) k.metal(0x1c1b1a, CYL, x + a, 0.25, 8.6 + s * 0.45 + b, 0, 0.025, 0.4, 0.025); k.matte(0xf6efe2, CYL, x + 0.1, 0.8, 8.6 + s * 0.16, 0, 0.05, 0.06, 0.05); }
  }
  for (const s of [-1, 1]) k.art("aframe", 3.2 + 0.09 * s, 0.56, 7.62, s * Math.PI / 2, 0.56, 0.86, 0);
  for (const x of [-8.1, -3.0, 2.3, 8.3]) { k.matte(0xa85a38, new THREE.CylinderGeometry(0.2, 0.14, 0.34, 12), x, 0.23, 7.75); flowers(k, x, 0.46, 7.75, 0.22, 7, [0x8a6ab8, 0xa88ad0]); }
  for (const x of [-13, -4, 10.5]) { k.metal(0x1c1b1a, CYL, x, 0.35, 9.95, 0, 0.17, 0.6, 0.17); k.metal(0x1c1b1a, DISC, x, 0.1, 9.95, 0, 0.32, 0.1, 0.32); k.glow(0xffe2ac, BOX, x, 3.85, 9.95, 0, 0.2, 0.26, 0.2); k.metal(0x1c1b1a, new THREE.ConeGeometry(0.24, 0.2, 4), x, 4.18, 9.95, Math.PI / 4); }
  { const z = 10.9, wheel = new THREE.TorusGeometry(0.3, 0.018, 5, 20), tube = (x0, y0, x1, y1) => k.metal(0x2f7a5a, CYL, (x0 + x1) / 2, (y0 + y1) / 2, 7.5, 0, 0.03, Math.hypot(x1 - x0, y1 - y0), 0.03, 0, -Math.atan2(x1 - x0, y1 - y0)); // a bicycle against the wall
    for (const x of [-3.0, -2.0]) { k.matte(0x141414, wheel, x + 1.4, 0.38, 7.5); k.metal(0xc8c6c0, new THREE.TorusGeometry(0.27, 0.006, 4, 16), x + 1.4, 0.38, 7.5); }
    tube(-1.6, 0.38, -1.42, 0.86); tube(-1.42, 0.82, -0.78, 0.86); tube(-1.18, 0.36, -1.42, 0.86); tube(-1.18, 0.36, -0.78, 0.84); tube(-0.6, 0.38, -0.8, 0.98); tube(-1.6, 0.38, -1.18, 0.36);
    k.matte(0x4a2a18, BOX, -1.44, 0.92, 7.5, 0, 0.2, 0.05, 0.1); k.metal(0xc8c6c0, CYL, -0.82, 1.0, 7.5, 0, 0.025, 0.42, 0.025, Math.PI / 2); k.matte(0xa8804a, BOX, -0.52, 0.86, 7.5, 0, 0.24, 0.2, 0.3); k.metal(0x26262a, DISC, 5, 0.018, 12.4, 0, 0.7, 0.01, 0.7); void z; }
}

export function terrace(group) {
  const k = kit(group);
  // the terrace: paving joints, geraniums along the balustrade, lavender in the planters, lanterns, cushions
  for (let x = -12; x <= 12; x += 1.2) k.matte(0xa89e8c, BOX, x, 0.002, -9.55, 0, 0.018, 0.003, 4.7); for (let z = -11.4; z < -7.4; z += 1.0) k.matte(0xa89e8c, BOX, 0, 0.002, z, 0, 25.6, 0.003, 0.018);
  for (const x of [-10.2, -7.2, -4.4, -1.4, 1.5, 4.6, 7.2, 10.2]) { k.matte(0xb0603a, new THREE.CylinderGeometry(0.12, 0.085, 0.18, 10), x, 1.15, -12); flowers(k, x, 1.28, -12, 0.2, 7, [0xd8332c, 0xe8607a]); }
  for (const x of [-8.5, -3, 3, 8.5]) { for (const y of [0.06, 0.66]) k.matte(0xd8cebc, BOX, x, y, -10.3, 0, 1.0, 0.1, 1.0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k.matte(0x6f8460, BALL, x - 0.32 + i * 0.16, 0.78, -10.3 + s * 0.33, i, 0.18, 0.16, 0.14); k.matte(0x8a72b8, BALL, x - 0.32 + i * 0.16, 0.9, -10.3 + s * 0.33, i, 0.09, 0.14, 0.09); } }
  for (const x of [-4.5, 1.35, 4.4]) { k.metal(0x2a2622, BOX, x, 0.03, -10.95, 0, 0.24, 0.05, 0.24); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.metal(0x2a2622, BOX, x + a * 0.1, 0.22, -10.95 + b * 0.1, 0, 0.02, 0.36, 0.02); k.metal(0x2a2622, new THREE.ConeGeometry(0.18, 0.13, 4), x, 0.46, -10.95, Math.PI / 4); k.matte(0xf6ecd4, CYL, x, 0.13, -10.95, 0, 0.09, 0.16, 0.09); k.glow(0xffcf78, BALL, x, 0.25, -10.95, 0, 0.05, 0.09, 0.05); }
  for (const x of [-5.7, 0]) for (const s of [-1, 1]) k.matte(0x2f5a48, BOX, x + s * 0.62, 0.495, -9.2, 0, 0.38, 0.05, 0.38);
 
}
