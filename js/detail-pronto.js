/* Mise: fine detail in Trattoria Pronto's dining room and bar. See js/detail3d.js for the kit. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { kit, BOX, CYL, DISC, BALL, RING, lathe, rnd, curtain, BOTTLE, frame, festoon, flowers, plates, SCONCE } from "./detail3d.js";

/* ---------- Pronto's own drawn sheet: family photos, the neon sign, floor tiles, the bar fridge, the wine list ---------- */
const SHEET = 1024, CELL = { tiles: [0, 0, 512, 256], fridge: [512, 0, 384, 256], wines: [0, 256, 256, 340], shirt: [256, 256, 200, 200], neon: [456, 256, 560, 170], open: [456, 426, 280, 130], label: [736, 426, 128, 128], photo: i => [(i % 6) * 170, 600 + Math.floor(i / 6) * 210, 166, 206] };
const sheetTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = SHEET; const x = c.getContext("2d");
  const cell = ([X, Y, W, H], draw) => { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); draw(W, H); x.restore(); }, fill = (s, a, b, w, h) => { x.fillStyle = s; x.fillRect(a, b, w, h); }, oval = (s, a, b, w, h) => { x.fillStyle = s; x.beginPath(); x.ellipse(a, b, w, h, 0, 0, 7); x.fill(); };
  const text = (s, font, X, Y, colour) => { x.font = font; x.textAlign = "center"; x.fillStyle = colour; x.fillText(s, X, Y); };
  cell(CELL.tiles, (w, h) => { // encaustic tiles: a star in a diamond, bordered in green
    fill("#e9ddc4", 0, 0, w, h); const q = 64;
    for (let i = 0; i < w / q; i++) for (let j = 0; j < h / q; j++) { const X = i * q, Y = j * q; x.fillStyle = "#7c2c22"; for (const [a, b] of [[0, 0], [q, 0], [0, q], [q, q]]) { x.beginPath(); x.moveTo(X + a, Y + b); x.lineTo(X + (a ? q - 22 : 22), Y + b); x.lineTo(X + a, Y + (b ? q - 22 : 22)); x.fill(); } x.fillStyle = "#2c4a42"; x.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 8 : 20, t = k * Math.PI / 8; x.lineTo(X + 32 + Math.cos(t) * r, Y + 32 + Math.sin(t) * r); } x.fill(); oval("#d9a441", X + 32, Y + 32, 5, 5); x.strokeStyle = "rgba(60,40,30,.5)"; x.lineWidth = 1.5; x.strokeRect(X, Y, q, q); }
    fill("#2c4a42", 0, 0, w, 14); fill("#2c4a42", 0, h - 14, w, 14);
  });
  cell(CELL.fridge, (w, h) => { // three glass doors with cold bottles behind
    fill("#1c1a18", 0, 0, w, h); for (let d = 0; d < 3; d++) { const X = d * 128 + 8; const g = x.createLinearGradient(0, 10, 0, h); g.addColorStop(0, "#fff2d0"); g.addColorStop(1, "#a88a54"); x.fillStyle = g; x.fillRect(X, 12, 112, h - 24); for (let r = 0; r < 2; r++) { for (let i = 0; i < 7; i++) { const c = ["#27502e", "#7a3a18", "#c8d8c0", "#b02a22", "#e0a030"][(i + d * 2 + r) % 5], bx = X + 5 + i * 15, by = 34 + r * 116; fill(c, bx, by + 22, 11, 62); fill(c, bx + 3, by, 5, 24); fill("#f4ead0", bx, by + 44, 11, 18); } fill("#6a5a3c", X, 120 + r * 116, 112, 4); } fill("#d8d4c8", X + 104, 90, 4, 70); }
  });
  cell(CELL.wines, (w, h) => { fill("#23282a", 0, 0, w, h); text("Vini", "italic 44px Georgia, serif", w / 2, 50, "#f6e3a8"); ["Rosso della casa", "Bianco secco", "Rosato", "Bollicine", "Sangiovese", "Vermentino", "Spritz", "Limoncello"].forEach((s, i) => { text(s, "22px Georgia, serif", w / 2, 92 + i * 31, i % 3 === 1 ? "#e9c7bd" : "#efece2"); }); });
  cell(CELL.shirt, (w, h) => { fill("#efe8d8", 0, 0, w, h); x.fillStyle = "#2a5a94"; x.beginPath(); x.moveTo(66, 30); x.lineTo(18, 62); x.lineTo(36, 96); x.lineTo(56, 84); x.lineTo(56, 180); x.lineTo(144, 180); x.lineTo(144, 84); x.lineTo(164, 96); x.lineTo(182, 62); x.lineTo(134, 30); x.quadraticCurveTo(100, 54, 66, 30); x.fill(); text("10", "bold 62px Georgia, serif", 100, 140, "#f4efe0"); });
  const neon = (s, font, a, b, halo, core) => { x.font = font; x.textAlign = "center"; x.lineJoin = "round"; x.shadowColor = halo; x.shadowBlur = 26; x.strokeStyle = halo; x.lineWidth = 9; x.strokeText(s, a, b); x.shadowBlur = 8; x.strokeStyle = core; x.lineWidth = 3.5; x.strokeText(s, a, b); x.shadowBlur = 0; };
  cell(CELL.neon, (w, h) => { fill("#1a100c", 0, 0, w, h); neon("aperitivo", "italic 104px Georgia, serif", w / 2, 108, "#ff4a2a", "#ffd9c0"); });
  cell(CELL.open, (w, h) => { fill("#0e1412", 0, 0, w, h); neon("vino", "italic 84px Georgia, serif", w / 2, 86, "#3ac8a0", "#e0fff4"); });
  cell(CELL.label, (w, h) => { fill("#caa06a", 0, 0, w, h); for (let i = 0; i < 4; i++) fill("rgba(70,40,16,.5)", 0, i * 32 + 30, w, 3); text("VINO", "bold 34px Georgia, serif", w / 2, 60, "#5a2414"); text("ROSSO", "20px Georgia, serif", w / 2, 90, "#5a2414"); });
  for (let i = 0; i < 12; i++) cell(CELL.photo(i), (w, h) => { // sepia photos: people, a harbour, a hill town, a scooter
    const old = i % 3 !== 2; fill("#f2ead8", 0, 0, w, h); x.beginPath(); x.rect(16, 18, w - 32, h - 40); x.clip(); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, old ? "#d8c4a0" : "#9cc0d0"); g.addColorStop(1, old ? "#8a6a48" : "#e0c890"); x.fillStyle = g; x.fillRect(0, 0, w, h); const ink = old ? "#4a3222" : "#5a3a30";
    if (i % 4 === 0) for (let p = 0; p < 4; p++) { const X = 36 + p * 32, H = 96 + (p * 37 + i * 11) % 34; oval(p % 2 ? ink : "#2e2018", X, h - 10, 21, H * 0.62); oval("#d8b48e", X, h - 26 - H * 0.6, 12, 15); oval(ink, X, h - 36 - H * 0.6, 13, 9); }
    else if (i % 4 === 1) { fill(old ? "#6a4e36" : "#3a7088", 0, h * 0.62, w, h); for (let b = 0; b < 3; b++) { const X = 40 + b * 44; x.fillStyle = "#f0e4cc"; x.beginPath(); x.moveTo(X, h * 0.64); x.lineTo(X, h * 0.3 + b * 10); x.lineTo(X + 26, h * 0.62); x.fill(); fill(ink, X - 14, h * 0.64, 42, 8); } }
    else if (i % 4 === 2) { for (let b = 0; b < 9; b++) { const X = 14 + b * 16, Y = h * 0.42 + Math.abs(b - 4) * 13; fill(["#c89a6a", "#b87850", "#dcbc88"][b % 3], X, Y, 17, h); fill(ink, X + 5, Y + 16, 5, 8); fill("#8a4028", X, Y - 5, 17, 6); } fill("#c89a6a", 76, h * 0.2, 14, 80); }
    else { oval(ink, 50, h * 0.72, 19, 19); oval(ink, 116, h * 0.72, 19, 19); x.fillStyle = old ? "#6a4a34" : "#3a7a6a"; x.beginPath(); x.moveTo(36, h * 0.62); x.lineTo(60, h * 0.46); x.lineTo(84, h * 0.62); x.lineTo(104, h * 0.6); x.lineTo(108, h * 0.32); x.lineTo(122, h * 0.32); x.lineTo(130, h * 0.62); x.fill(); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
})();
const picM = new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.7 }), litM = new THREE.MeshBasicMaterial({ map: sheetTex }), coldM = new THREE.MeshBasicMaterial({ map: sheetTex });
const piles = new Map(); // group -> material -> shapes, merged by hangAll
const QUAD = new THREE.PlaneGeometry(1, 1);
function hang(group, cell, x, y, z, ry, w, h, m = picM, flat = false) {
  const g = QUAD.clone().scale(w, h, 1); if (flat) g.rotateX(-Math.PI / 2); g.rotateY(ry).translate(x, y, z); const [X, Y, W, H] = cell, u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, (X + 1 + u.getX(i) * (W - 2)) / SHEET, 1 - (Y + 1 + (1 - u.getY(i)) * (H - 2)) / SHEET);
  if (!piles.has(group)) piles.set(group, new Map()); const p = piles.get(group); if (!p.has(m)) p.set(m, []); p.get(m).push(g);
}
function hangAll() { for (const [g, p] of piles) for (const [m, l] of p) { const o = new THREE.Mesh(mergeGeometries(l), m); o.receiveShadow = m === picM; g.add(o); } piles.clear(); }
// the neon and the fridge go dark when the restaurant is shut
export function prontoPhase(phase) { litM.color.setScalar(phase === "closed" ? 0.25 : 1.3); coldM.color.setScalar(phase === "closed" ? 0.25 : 0.8); }

/* ---------- shapes ---------- */
const LEAF = (() => { const g = new THREE.BufferGeometry(), v = [0, 0, 0, 0.5, 0.12, 0.5, 0, 0, 1.2, -0.5, 0.12, 0.5]; g.setAttribute("position", new THREE.Float32BufferAttribute([...v, ...v], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7]); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(16).fill(0), 2)); g.computeVertexNormals(); return g; })();
const GREENS = [0x3f6a34, 0x53803e, 0x6a9048, 0x2f5a30];
// leaves along a drooping line, with lemons in it
const garland = (k, a, b, sag, lemons = 0.1, thick = 0.1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(L * 26); for (let i = 0; i < n; i++) { const t = i / n, p = a.map((v, j) => v + (b[j] - v) * t + rnd(-thick, thick) * 0.6); p[1] -= sag * 4 * t * (1 - t); const s = rnd(0.07, 0.12); k.matte(GREENS[i % 4], LEAF, p[0], p[1], p[2], rnd(0, 6.3), s * 0.8, s, s, rnd(-0.9, 0.9), rnd(-0.6, 0.6)); if (rnd() < lemons) k.matte(0xf0c83a, BALL, p[0], p[1] - 0.05, p[2], 0, 0.065, 0.08, 0.065); } };
const brickPatch = (k, x, y, z, ry, w, h) => { const c = Math.cos(ry), s = Math.sin(ry); for (let r = 0; r < h / 0.085; r++) for (let i = 0; i < w / 0.24; i++) { const u = (i + (r % 2) * 0.5) * 0.24 - w / 2, v = r * 0.085 - h / 2; if ((u / (w / 2)) ** 2 + (v / (h / 2)) ** 2 > rnd(0.55, 1.1)) continue; k.matte([0xa85a3c, 0x96482e, 0xb86c48, 0x8a4630][Math.floor(rnd(0, 4))], BOX, x + u * c + s * 0.012, y + v, z - u * s + c * 0.012, ry, 0.225, 0.072, 0.03); } };
const beads = (k, at, from, to, along) => { for (let p = from; p < to; p += 0.22) along ? k.matte(0x9a4c2a, BOX, at, 0.52, p, 0, 0.02, 0.76, 0.016) : k.matte(0x9a4c2a, BOX, p, 0.52, at, 0, 0.016, 0.76, 0.02); };
const photoAt = (k, g, i, x, y, z, ry, w, h, wood) => { const s = Math.sin(ry), c = Math.cos(ry); k.matte(wood || [0x2a1a10, 0x6a4028, 0x14100c][i % 3], BOX, x + s * 0.012, y, z + c * 0.012, ry, w + 0.06, h + 0.06, 0.028); hang(g, CELL.photo(i % 12), x + s * 0.029, y, z + c * 0.029, ry, w, h); };
// a straw-covered flask with a candle in its neck, wax down its sides
const FLASK = lathe([[0.001, 0], [0.045, 0], [0.062, 0.05], [0.058, 0.1]], 9), NECK = lathe([[0.058, 0.1], [0.03, 0.15], [0.016, 0.18], [0.016, 0.25], [0.001, 0.25]], 8);
const fiasco = (k, x, y, z, lit = true) => { k.matte(0xc09450, FLASK, x, y, z); k.matte(0x1e3a22, NECK, x, y, z); k.matte(0xa87a3a, RING, x, y + 0.055, z, 0, 0.125, 0.5, 0.125); if (!lit) return; k.matte(0xf6ecd4, CYL, x, y + 0.3, z, 0, 0.022, 0.11, 0.022); for (let i = 0; i < 5; i++) k.matte(0xf6ecd4, BALL, x + Math.sin(i * 1.3) * 0.022, y + 0.2 - (i % 3) * 0.03, z + Math.cos(i * 1.3) * 0.022, 0, 0.016, 0.075, 0.016); k.glow(0xffd27a, BALL, x, y + 0.375, z, 0, 0.018, 0.04, 0.018); };
const grissini = (k, x, y, z) => { k.metal(0xd8dcd8, CYL, x, y + 0.045, z, 0, 0.06, 0.09, 0.06); for (let i = 0; i < 7; i++) k.matte(i % 2 ? 0xd8a860 : 0xc8924a, CYL, x + rnd(-0.015, 0.015), y + 0.13, z + rnd(-0.015, 0.015), 0, 0.01, 0.2, 0.01, rnd(-0.16, 0.16), rnd(-0.16, 0.16)); };
const parmesan = (k, x, y, z) => { k.matte(0xf7f3ea, lathe([[0.001, 0], [0.03, 0], [0.055, 0.035], [0.05, 0.035], [0.001, 0.012]], 10), x, y, z); k.matte(0xf0dc9a, BALL, x, y + 0.025, z, 0, 0.085, 0.04, 0.085); k.metal(0xd8d6d0, BOX, x + 0.05, y + 0.05, z, 0.6, 0.1, 0.006, 0.016, 0, 0.4); };
const HUNG = lathe([[0.03, 0], [0.042, 0.05], [0.03, 0.085], [0.004, 0.095], [0.004, 0.16], [0.032, 0.168]], 7), FRONT = -9.55;
const parmesanOlives = (k, x, y, z) => { k.matte(0xf7f3ea, DISC, x, y + 0.015, z, 0, 0.1, 0.03, 0.1); for (let i = 0; i < 9; i++) k.matte(i % 3 ? 0x6a7a2c : 0x3a2430, BALL, x + rnd(-0.032, 0.032), y + 0.036, z + rnd(-0.032, 0.032), 0, 0.026, 0.024, 0.026); };
const carafe = (k, x, y, z) => { k.metal(0xc6d8dc, lathe([[0.001, 0], [0.045, 0], [0.05, 0.05], [0.022, 0.14], [0.03, 0.18]], 10), x, y, z); };
const spritz = (k, x, y, z) => { k.metal(0xd8dcd8, DISC, x, y + 0.003, z, 0, 0.06, 0.005, 0.06); k.metal(0xd8dcd8, CYL, x, y + 0.045, z, 0, 0.008, 0.08, 0.008); k.matte(0xf07a24, lathe([[0.001, 0.08], [0.03, 0.09], [0.045, 0.13], [0.04, 0.175], [0.001, 0.175]], 10), x, y, z); k.matte(0xf8a83a, DISC, x + 0.035, y + 0.185, z, 0, 0.055, 0.008, 0.055, 0.2, 1.3); k.matte(0xf4efe4, CYL, x - 0.015, y + 0.2, z, 0, 0.006, 0.12, 0.006, 0, 0.25); };

export function pronto(group, walls, tables, { BX }) {
  let k = kit(walls.back); // the back wall: rails and skirting, the specials board, the clock, posters, a string of bulbs
  const run = (z, len, along) => { for (const [y, h, d, c] of [[0.93, 0.05, 0.05, 0x5a3220], [0.07, 0.14, 0.03, 0x3a2014], [3.1, 0.1, 0.09, 0xead2a8], [3.0, 0.04, 0.05, 0xead2a8]]) along ? k.matte(c, BOX, z + d / 2, y, 0, 0, d, h, len) : k.matte(c, BOX, 0, y, z + d / 2, 0, len, h, d); };
  run(-6.95, 20, false);
  frame(k, "board", 8.15, 2.05, -6.98, 0, 2.2, 1.35, 0x6a4028);
  k.matte(0x2a1a10, DISC, -8.2, 2.3, -6.97, 0, 0.62, 0.05, 0.62, Math.PI / 2); k.art("clock", -8.2, 2.3, -6.94, 0, 0.52, 0.52, 0, new THREE.CircleGeometry(0.5, 20));
  frame(k, "p0", -9.35, 2.05, -6.98, 0, 0.6, 0.8); frame(k, "p1", -7.1, 2.05, -6.98, 0, 0.6, 0.8);
  festoon(k, [-10, 2.95, -6.85], [-6.4, 2.95, -6.85], 0.16, 9); for (const x of [-2.6, 1.5, 5.7]) festoon(k, [x, 2.95, -6.85], [x + 4.1, 2.95, -6.85], 0.16, 10);
  k = kit(walls.left);
  run(-9.95, 14, true); frame(k, "p0", -9.98, 2.1, -5.9, Math.PI / 2, 0.75, 1.0);
  for (const z of [-7, -2.4, 2.2]) festoon(k, [-9.85, 3.0, z], [-9.85, 3.0, z + 4.6], 0.13, 11);
  k.matte(0x2a1a10, BOX, -9.93, 2.66, 5.25, 0, 0.05, 0.7, 2.16); hang(walls.left, CELL.neon, -9.9, 2.66, 5.25, Math.PI / 2, 2.1, 0.64, litM); // the sign on its board, then the family below it
  [[4.45, 1.95, 0.42, 0.52], [5.0, 2.0, 0.5, 0.62], [5.6, 1.93, 0.4, 0.5], [6.15, 2.0, 0.44, 0.56], [4.6, 1.33, 0.46, 0.56], [5.2, 1.28, 0.42, 0.52], [5.78, 1.34, 0.46, 0.58]].forEach(([z, y, w, h], i) => photoAt(k, walls.left, i, -9.98, y, z, Math.PI / 2, w, h));
  beads(k, -9.94, -6.9, 6.95, true); garland(k, [-9.85, 3.02, -5.2], [-9.85, 3.02, -0.6], 0.1); garland(k, [-9.85, 3.02, -0.6], [-9.85, 3.02, 4.0], 0.1);
  k = kit(walls.back);
  beads(k, -6.94, -9.9, 9.95, false); brickPatch(k, 6.35, 2.35, -6.99, 0, 0.9, 0.8); brickPatch(k, 9.6, 2.4, -6.99, 0, 0.6, 1.0); garland(k, [6.9, 2.9, -6.88], [9.4, 2.9, -6.88], 0.06, 0.05);
  // the window wall: glazing bars, red curtains tied back between the panes, a sill with herbs, lamps on the posts
  k = kit(walls.right);
  for (let z = -6.5; z <= 6.6; z += 2.6) {
    if (z < 6) { for (const d of [-0.42, 0.42]) k.matte(0x3a2014, BOX, 10.08, 1.9, z + 1.3 + d, 0, 0.05, 2, 0.04); k.matte(0x3a2014, BOX, 10.08, 2.3, z + 1.3, 0, 0.05, 0.05, 2.3); k.metal(0xc9a24f, CYL, 9.9, 2.86, z + 1.3, 0, 0.03, 2.4, 0.03, Math.PI / 2);
      for (const d of [0.26, 2.34]) { k.matte(0x9a2c26, curtain(0.46, 1.9, 4, 0.35), 9.9, 0.95, z + d, -Math.PI / 2); k.metal(0xc9a24f, BOX, 9.88, 1.61, z + d, 0, 0.09, 0.04, 0.3); }
      for (const d of [0.95, 1.3, 1.65]) { k.matte(0xb0603a, new THREE.CylinderGeometry(0.075, 0.055, 0.13, 9), 9.93, 0.975, z + d); for (let i = 0; i < 16; i++) k.matte(GREENS[i % 4], LEAF, 9.93 + rnd(-0.05, 0.05), 1.04 + rnd(0, 0.12), z + d + rnd(-0.05, 0.05), rnd(0, 6.3), 0.07, 0.08, 0.08, rnd(-0.9, 0.2)); } }
    SCONCE(k, 10.0, 2.1, z, -Math.PI / 2);
  }
  k.matte(0x5a3220, BOX, 9.93, 0.9, 0, 0, 0.24, 0.04, 14);
  // inside the street front: photos and lamps, a shelf of flasks with salami and garlic under it, the wine list, a dresser of plates
  k = kit(walls.front); const FZ = 6.98, PI = Math.PI;
  beads(k, 6.94, -9.9, 4.4, false); beads(k, 6.94, 6.6, 9.9, false); for (const [x0, x1] of [[-10, 4.55], [6.45, 10]]) { k.matte(0x5a3220, BOX, (x0 + x1) / 2, 0.93, 6.92, 0, x1 - x0, 0.05, 0.05); k.matte(0x3a2014, BOX, (x0 + x1) / 2, 0.07, 6.93, 0, x1 - x0, 0.14, 0.03); }
  k.matte(0xead2a8, BOX, 0, 3.1, 6.95, 0, 20, 0.1, 0.09);
  [[-9.2, 2.2, 0.5, 0.62], [-8.6, 2.12, 0.42, 0.52], [-9.15, 1.5, 0.42, 0.52], [-8.55, 1.46, 0.48, 0.6], [2.2, 2.2, 0.46, 0.58], [2.8, 2.25, 0.5, 0.62], [3.4, 2.18, 0.42, 0.52]].forEach(([x, y, w, h], i) => photoAt(k, walls.front, i + 5, x, y, FZ, PI, w, h));
  k.matte(0x2a1a10, BOX, 3.95, 1.95, 6.97, 0, 0.72, 0.94, 0.03); hang(walls.front, CELL.wines, 3.95, 1.95, 6.952, PI, 0.66, 0.88);
  k.matte(0x2a1a10, BOX, -7.65, 1.9, 6.97, 0, 0.62, 0.62, 0.03); hang(walls.front, CELL.shirt, -7.65, 1.9, 6.952, PI, 0.56, 0.56);
  k.matte(0x2a1a10, BOX, 9.35, 2.4, 6.96, 0, 1.01, 0.5, 0.05); hang(walls.front, CELL.open, 9.35, 2.4, 6.93, PI, 0.95, 0.44, litM);
  for (const x of [-4.0, -1.4, 6.75]) SCONCE(k, x, 2.05, 6.99, PI);
  k.matte(0x5a3220, BOX, -2.7, 2.42, 6.84, 0, 2.0, 0.045, 0.3); for (const d of [-0.8, 0.8]) k.matte(0x3a2014, BOX, -2.7 + d, 2.3, 6.88, 0, 0.05, 0.2, 0.2);
  for (let i = 0; i < 9; i++) i % 4 === 3 ? plates(k, -3.5 + i * 0.2, 2.445, 6.84, 7) : fiasco(k, -3.5 + i * 0.2, 2.445, 6.84, false);
  k.metal(0x2a2622, CYL, -2.7, 2.24, 6.78, 0, 0.018, 1.5, 0.018, 0, PI / 2);
  for (let i = 0; i < 9; i++) { const x = -3.35 + i * 0.165; if (i % 3 === 2) for (let j = 0; j < 7; j++) k.matte(j % 2 ? 0xf4eee0 : 0xe4d4dc, BALL, x + (j % 2 ? 0.025 : -0.025), 2.17 - j * 0.045, 6.78, 0, 0.065, 0.06, 0.065); else if (i % 3) { k.matte(0x7a2a22, CYL, x, 1.99, 6.78, 0, 0.055, 0.36, 0.055); for (const y of [1.88, 2.0, 2.12]) k.matte(0xe8dcc0, CYL, x, y, 6.78, 0, 0.058, 0.007, 0.058); } else for (let j = 0; j < 12; j++) k.matte(0xb8221a, BALL, x + rnd(-0.03, 0.03), 2.17 - j * 0.028, 6.78 + rnd(-0.03, 0.03), 0, 0.02, 0.07, 0.02, rnd(-0.6, 0.6), rnd(-0.6, 0.6)); }
  k.matte(0x4a2a1a, BOX, 7.65, 0.45, 6.76, 0, 1.7, 0.9, 0.38); k.matte(0x7a4a30, BOX, 7.65, 0.915, 6.75, 0, 1.78, 0.035, 0.42); for (const d of [-0.56, 0, 0.56]) { k.matte(0x6a4028, BOX, 7.65 + d, 0.36, 6.562, 0, 0.5, 0.56, 0.02); k.matte(0x6a4028, BOX, 7.65 + d, 0.76, 6.562, 0, 0.5, 0.17, 0.02); for (const y of [0.56, 0.76]) k.metal(0xc9a24f, BALL, 7.65 + d, y, 6.545, 0, 0.035, 0.035, 0.035); }
  for (const y of [1.42, 1.85]) { k.matte(0x4a2a1a, BOX, 7.65, y, 6.88, 0, 1.7, 0.03, 0.2); for (let i = 0; i < 6; i++) { k.matte(0xf4efe4, DISC, 6.98 + i * 0.27, y + 0.15, 6.92, 0, 0.24, 0.012, 0.24, PI / 2 - 0.2); k.matte([0x2a5a94, 0xb03a24][i % 2], DISC, 6.98 + i * 0.27, y + 0.15, 6.912, 0, 0.13, 0.012, 0.13, PI / 2 - 0.2); } } for (const d of [-0.84, 0.84]) k.matte(0x4a2a1a, BOX, 7.65 + d, 1.5, 6.88, 0, 0.03, 1.15, 0.2);
  plates(k, 7.0, 0.935, 6.74, 12); plates(k, 7.32, 0.935, 6.74, 8); for (let i = 0; i < 4; i++) { const x = 7.66 + i * 0.11; k.metal(0xc8c6c0, CYL, x, 0.98, 6.72, 0, 0.085, 0.1, 0.085); for (let j = 0; j < 6; j++) k.metal(0xe6e4de, BOX, x + rnd(-0.025, 0.025), 1.07, 6.72 + rnd(-0.025, 0.025), rnd(0, 3), 0.012, 0.14, 0.004); } for (let j = 0; j < 9; j++) k.matte(j % 2 ? 0xb83a34 : 0xf4eee2, BOX, 8.25, 0.94 + j * 0.016, 6.74, 0, 0.2, 0.014, 0.2);
  for (const x of [5.06, 5.94]) for (const y of [1.55, 2.1]) k.matte(0x7a4a30, BOX, x, y, 7.12, 0, 0.5, 0.42, 0.02); k.metal(0xc9a24f, BOX, 5.42, 1.15, 7.08, 0, 0.035, 0.34, 0.04); k.metal(0xc9a24f, lathe([[0.001, 0.09], [0.02, 0.085], [0.03, 0.03], [0.05, 0]], 9), 5.5, 2.5, 6.98);
  // half curtains on brass rods
  for (const xc of [-5.7, 0.3]) {
    k.metal(0xc9a24f, CYL, xc, 1.68, 6.94, 0, 0.025, 3, 0.025, 0, Math.PI / 2); for (const dx of [-0.74, 0.74]) k.matte(0xf3ead8, curtain(1.4, 0.75, 7), xc + dx, 0.92, 6.95, Math.PI);
  }
  k = kit(group);
  walls.strings = new THREE.Group(); group.add(walls.strings); const sk = kit(walls.strings); // their own group: the close cameras on the kitchen and oven hide them
  for (const z of [-4.7, -1.6, 1.6, 4.7]) festoon(sk, [-9.8, 3.02, z], [9.9, 3.02, z], 0.3, 24); // strings of bulbs across the room
  for (let i = 0; i < 5; i++) hang(group, CELL.tiles, -7.44, 0.006, -4.35 + i * 1.86, Math.PI / 2, 1.86, 1.0, picM, true); // tiles under the stools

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
    const T = 0.783;
    if (t.long) { // greenery down the middle, flasks, water, flowers, breadsticks
      garland(k, [t.x, T + 0.01, t.z - 1.85], [t.x, T + 0.01, t.z + 1.85], 0, 0.05, 0.09); fiasco(k, t.x + 0.03, T, t.z - 0.36); carafe(k, t.x - 0.05, T, t.z + 1.56); grissini(k, t.x + 0.08, T, t.z + 0.05); parmesan(k, t.x - 0.12, T, t.z - 1.42);
      k.metal(0xc6d8dc, CYL, t.x, T + 0.05, t.z - 1.62, 0, 0.07, 0.1, 0.07); flowers(k, t.x, T + 0.11, t.z - 1.62, 0.08, 6, [0xf0c83a, 0xf4efe4, 0xd8605a]);
    } else if (t.seats.length === 6) { fiasco(k, t.x - 0.02, T, t.z - 0.17); grissini(k, t.x + 0.3, T, t.z + 0.11); parmesan(k, t.x - 0.3, T, t.z + 0.12); carafe(k, t.x + 0.32, T, t.z - 0.12); }
    else if (t.seats.length === 4) { [grissini, carafe, fiasco][i % 3](k, t.x + 0.27, T, t.z - 0.27); [parmesan, grissini, carafe][i % 3](k, t.x - 0.27, T, t.z + 0.27); }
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

  for (const [z, d] of [[-3.62, 0], [-1.35, 1], [1.02, 0], [3.2, 1]]) { k.matte(0x8a5a34, DISC, BX + 0.02, 1.166, z, 0, 0.3, 0.014, 0.2); parmesanOlives(k, BX + 0.05, 1.173, z - 0.06); if (d) { spritz(k, BX - 0.04, 1.166, z + 0.17); spritz(k, BX + 0.08, 1.166, z + 0.24); } else grissini(k, BX, 1.173, z + 0.08); }
  [[0xf2d23a, -1.68], [0xc8401e, -1.6], [0x1e4a2a, -1.52]].forEach(([c, z]) => { k.matte(c, BOTTLE, BX - 0.18, 1.16, z, 0, 1.25, 1.45, 1.25); k.matte(0xf4ead0, CYL, BX - 0.18, 1.24, z, 0, 0.073, 0.06, 0.073); });
  // the back bar: lit shelves, a fridge of cold bottles, rubber mats, glasses hanging from a brass rack over the counter
  for (const y of [1.5, 2.05, 2.6]) k.glow(0xffc070, BOX, -9.72, y - 0.03, -0.6, 0, 0.015, 0.01, 8.9);
  for (const z of [-3.2, 1.9]) hang(group, CELL.fridge, FRONT + 0.012, 0.5, z, Math.PI / 2, 1.5, 0.84, coldM);
  for (let z = -4.7; z < 3.6; z += 0.5) if (Math.abs(z + 3.2) > 0.85 && Math.abs(z - 1.9) > 0.85) { k.matte(0x7a4a30, BOX, FRONT + 0.008, 0.5, z, 0, 0.015, 0.7, 0.42); k.metal(0xc9a24f, BALL, FRONT + 0.03, 0.62, z + 0.14, 0, 0.035, 0.035, 0.035); }
  for (const z of [-2.7, -0.2, 2.3]) k.matte(0x1c1a18, BOX, -9.08, 0.012, z, 0, 0.62, 0.02, 1.8);
  for (const [z0, z1] of [[-4.3, -2.3], [1.2, 3.2]]) { const Y = 2.36, L = z1 - z0; for (const dx of [-0.17, 0, 0.17]) k.metal(0xd6b25c, BOX, BX + dx, Y, (z0 + z1) / 2, 0, 0.018, 0.018, L); for (const z of [z0, z1]) { k.metal(0xd6b25c, BOX, BX, Y, z, 0, 0.36, 0.018, 0.018); k.metal(0xd6b25c, CYL, BX, (Y + 3.2) / 2, z, 0, 0.014, 3.2 - Y, 0.014); } for (let z = z0 + 0.1; z < z1; z += 0.115) for (const dx of [-0.085, 0.085]) k.metal(0xe8ecea, HUNG, BX + dx, Y - 0.17, z); }

  // the front door: a mat, the host's stand with menus and a lamp, a coat stand
  k.art("mat", 5.5, 0.008, 6.35, 0, 1.5, 0.66, -Math.PI / 2);
  k.matte(0x4a2a1a, BOX, 4.0, 0.52, 6.45, 0, 0.55, 1.04, 0.4); k.matte(0x7a4a30, BOX, 4.0, 1.07, 6.45, 0, 0.64, 0.05, 0.5, 0.12); for (let j = 0; j < 5; j++) k.matte(0x8a2f2a, BOX, 3.88, 1.11 + j * 0.012, 6.45, rnd(-0.1, 0.1), 0.2, 0.01, 0.28); k.art("menu", 3.88, 1.172, 6.45, 0, 0.18, 0.26, -Math.PI / 2);
  k.metal(0xc9a24f, CYL, 4.2, 1.22, 6.4, 0, 0.02, 0.26, 0.02); k.glow(0xffe0a4, new THREE.CylinderGeometry(0.05, 0.09, 0.11, 10), 4.2, 1.38, 6.4);
  k.matte(0x3a2014, CYL, 2.5, 0.9, 6.65, 0, 0.045, 1.8, 0.045); k.matte(0x3a2014, DISC, 2.5, 0.03, 6.65, 0, 0.46, 0.05, 0.46);
  [[0x2a3a55, 0], [0x7a2c2c, 1.6], [0x8a7550, 3.2], [0x24221f, 4.7]].forEach(([c, a]) => { const x = 2.5 + Math.sin(a) * 0.16, z = 6.65 + Math.cos(a) * 0.16; k.matte(c, BALL, x, 1.28, z, a, 0.3, 0.86, 0.17); k.matte(c, BALL, x, 1.62, z, a, 0.2, 0.2, 0.14); });
  for (const [x, r] of [[3.1, 0], [3.42, 0.15]]) { for (const a of [-1, 1]) for (const b of [-1, 1]) k.matte(0x8a5a34, BOX, x + a * 0.13, 0.4, 6.7 + b * 0.13, r, 0.03, 0.8, 0.03, b * 0.08, -a * 0.08); k.matte(0xa87448, BOX, x, 0.52, 6.7, r, 0.28, 0.025, 0.28); k.matte(0xa87448, BOX, x, 0.8, 6.82, r, 0.28, 0.14, 0.025); k.matte(0xa87448, BOX, x, 0.72, 6.56, r, 0.32, 0.02, 0.14); } // high chairs
  hangAll();
}
