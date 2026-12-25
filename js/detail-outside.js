/* Mise: fine detail outdoors: Pronto's shopfront and street, Il Margine's terrace. See js/detail3d.js for the kit. */
import * as THREE from "three";
import { photoTex } from "./street3d.js";
import { kit, festoon, BOX, CYL, DISC, BALL, flowers } from "./detail3d.js";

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
    k.matte(0x4a2a18, BOX, -1.44, 0.92, 7.5, 0, 0.2, 0.05, 0.1); k.metal(0xc8c6c0, CYL, -0.82, 1.0, 7.5, 0, 0.025, 0.42, 0.025, Math.PI / 2); k.matte(0xa8804a, BOX, -0.52, 0.86, 7.5, 0, 0.24, 0.2, 0.3); k.matte(0x4a4744, DISC, 4.2, 0.018, 13.6, 0, 0.66, 0.012, 0.66); for (let i = -2; i < 3; i++) k.matte(0x2c2a28, BOX, 4.2, 0.026, 13.6 + i * 0.11, 0.6, 0.4, 0.004, 0.03); void z; }
}

export function terrace(group) {
  const k = kit(group);
  // the terrace: paving joints, geraniums along the balustrade, lavender in the planters, lanterns, cushions
  for (const x of [-10.2, -7.2, -4.4, -1.4, 1.5, 4.6, 7.2, 10.2]) { k.matte(0xb0603a, new THREE.CylinderGeometry(0.12, 0.085, 0.18, 10), x, 1.15, -12); flowers(k, x, 1.28, -12, 0.2, 7, [0xd8332c, 0xe8607a]); }
  for (const x of [-8.5, -3, 6.3, 9.8]) { for (const y of [0.06, 0.66]) k.matte(0xd8cebc, BOX, x, y, -10.3, 0, 1.0, 0.1, 1.0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k.matte(0x6f8460, BALL, x - 0.32 + i * 0.16, 0.78, -10.3 + s * 0.33, i, 0.18, 0.16, 0.14); k.matte(0x8a72b8, BALL, x - 0.32 + i * 0.16, 0.9, -10.3 + s * 0.33, i, 0.09, 0.14, 0.09); } }
  for (const x of [-4.5, 1.35, 4.4]) { k.metal(0x2a2622, BOX, x, 0.03, -10.95, 0, 0.24, 0.05, 0.24); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.metal(0x2a2622, BOX, x + a * 0.1, 0.22, -10.95 + b * 0.1, 0, 0.02, 0.36, 0.02); k.metal(0x2a2622, new THREE.ConeGeometry(0.18, 0.13, 4), x, 0.46, -10.95, Math.PI / 4); k.matte(0xf6ecd4, CYL, x, 0.13, -10.95, 0, 0.09, 0.16, 0.09); k.glow(0xffcf78, BALL, x, 0.25, -10.95, 0, 0.05, 0.09, 0.05); }
  for (const x of [-5.7, 0]) for (const s of [-1, 1]) k.matte(0x2f5a48, BOX, x + s * 0.62, 0.495, -9.2, 0, 0.38, 0.05, 0.38);
  // flagstones, laid once over the slab
  { const g = new THREE.PlaneGeometry(26, 4.75), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 13, uv.getY(i) * 2.4); const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: photoTex("paving.jpg", 1), color: 0xe8dcc8, roughness: 0.8 })); m.position.set(0, 0.006, -9.55); m.receiveShadow = true; group.add(m); }
  // iron posts at the rail with bulbs strung between them and back to the house
  const posts = [-10.4, -6.2, -2.3, 4.2, 7.8, 11.4], tip = x => [x, 2.95, -11.75], rnd = (a, b) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647); let seed = 77;
  for (const x of posts) { k.metal(0x2a2622, CYL, x, 1.5, -11.75, 0, 0.05, 3.0, 0.05); k.metal(0x2a2622, BALL, x, 3.03, -11.75, 0, 0.09, 0.09, 0.09); k.metal(0x2a2622, DISC, x, 0.03, -11.75, 0, 0.2, 0.05, 0.2); }
  for (let i = 0; i < posts.length - 1; i++) festoon(k, tip(posts[i]), tip(posts[i + 1]), 0.42, 13);
  for (const [a, b] of [[-6.2, -7.4], [-2.3, -3.2], [4.2, 5.6], [7.8, 8.0]]) festoon(k, tip(a), [b, 3.35, -7.35], 0.5, 14);
  // bougainvillea over the balustrade and up two of the posts, jasmine along the foot of it
  const LEAF = new THREE.IcosahedronGeometry(0.5, 0), leaf = [0x3f6a34, 0x4f7a3c, 0x33582c], bloom = [0xc8327a, 0xd84a8e, 0xb82a70, 0xe070a8], any = l => l[Math.floor(rnd(0, l.length))];
  for (const [x0, w, n] of [[-6.2, 1.5, 120], [4.2, 1.3, 120], [8.6, 1.6, 90]]) for (let i = 0; i < n; i++) { const up = i % 3 === 0 && x0 < 8, x = x0 + (up ? rnd(-0.2, 0.2) : rnd(-w, w)), y = up ? rnd(1.1, 2.9) : 1.12 + rnd(-0.3, 0.2) * (1 - Math.abs(x - x0) / w * 0.6), s = rnd(0.1, 0.2); k.matte(rnd(0, 1) < 0.5 ? any(bloom) : any(leaf), LEAF, x, y, -11.78 + rnd(-0.16, 0.2), rnd(0, 6), s, s * 0.85, s); }
  for (let i = 0; i < 260; i++) { const x = rnd(-12.4, 12.4), s = rnd(0.06, 0.13); if (Math.abs(x + 1.6) < 0.4) continue; k.matte(any(leaf), LEAF, x, 0.13 + rnd(0, 0.12), -11.7 + rnd(0, 0.14), rnd(0, 6), s, s, s); if (i % 2) k.matte(0xf8f4e4, LEAF, x + rnd(-0.1, 0.1), 0.24, -11.58, 0, 0.035, 0.035, 0.035); }
  // big terracotta pots with lavender and a lemon-yellow daisy by the doors, and an ice bucket on its stand
  for (const [x, c] of [[-3.0, [0x8a72b8, 0xa08ad0]], [-0.2, [0xe8c040, 0xf4e8b0]], [3.0, [0x8a72b8, 0xf4efe4]], [7.0, [0xe8c040, 0xd8602a]]]) { k.matte(0xa85a38, new THREE.CylinderGeometry(0.27, 0.19, 0.44, 14), x, 0.22, -7.6); k.matte(0xb86a46, new THREE.CylinderGeometry(0.3, 0.29, 0.08, 14), x, 0.45, -7.6); flowers(k, x, 0.56, -7.6, 0.36, 16, c); }
  k.metal(0xc9c4b8, new THREE.CylinderGeometry(0.13, 0.1, 0.22, 14), 1.25, 0.74, -9.1); for (let i = 0; i < 3; i++) k.metal(0x2a2622, CYL, 1.25 + Math.cos(i * 2.1) * 0.12, 0.33, -9.1 + Math.sin(i * 2.1) * 0.12, 0, 0.02, 0.66, 0.02); k.matte(0x1f3a28, CYL, 1.28, 0.9, -9.1, 0, 0.07, 0.26, 0.07, 0, -0.25); k.matte(0xc9a24f, CYL, 1.32, 1.05, -9.1, 0, 0.032, 0.1, 0.032, 0, -0.25);
  // a parasol behind each table: up for rain or a heatwave, furled and tied the rest of the time
  const open = new THREE.Group(), shut = new THREE.Group(), O = kit(open), S = kit(shut); group.add(open, shut);
  for (const x of [-5.7, 0]) { const z = -10.0; k.matte(0x6a4a30, CYL, x, 1.35, z, 0, 0.055, 2.7, 0.055); k.matte(0x8a8478, DISC, x, 0.05, z, 0, 0.6, 0.1, 0.6);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, seg = new THREE.CylinderGeometry(0.03, 1.35, 0.5, 1, 1, true, a, Math.PI / 4); O.matte(i % 2 ? 0x2f5a48 : 0xf1e6ce, seg, x, 2.5, z); const under = seg.clone(); under.index.array.reverse(); under.computeVertexNormals(); O.matte(i % 2 ? 0x24483a : 0xd8ccb2, under, x, 2.49, z); O.matte(i % 2 ? 0x2f5a48 : 0xf1e6ce, BOX, x + Math.sin(a + Math.PI / 8) * 1.25, 2.18, z + Math.cos(a + Math.PI / 8) * 1.25, a + Math.PI / 8, 1.02, 0.16, 0.012); }
    S.matte(0xf1e6ce, new THREE.CylinderGeometry(0.05, 0.13, 1.15, 9), x, 2.1, z); S.matte(0x2f5a48, new THREE.CylinderGeometry(0.105, 0.115, 0.07, 9), x, 1.85, z); }
  return { open, shut };
}
