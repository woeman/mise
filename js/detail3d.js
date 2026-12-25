/* Mise: the fine detail in the 3D cameras. js/room3d.js builds the rooms and calls in here for the small things that make them look lived in:
   draped cloths, mouldings, chalkboards, rugs, the espresso machine, beer taps, dockets, sconces, the cheese trolley, flower boxes.
   A kit collects small shapes by finish (matte, metal, glowing, or a picture from one drawn sheet), each piece tinted by its own colour,
   and merges them, so all this costs each room about four draws. Nothing here moves. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), DISC = new THREE.CylinderGeometry(0.5, 0.5, 1, 18), BALL = new THREE.IcosahedronGeometry(0.5, 1), QUAD = new THREE.PlaneGeometry(1, 1);
export const RING = new THREE.TorusGeometry(0.5, 0.03, 5, 16).rotateX(Math.PI / 2);
export const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const col = new THREE.Color();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), S = new THREE.Vector3(), P = new THREE.Vector3();
let seed = 11; export const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; }; // the same room every time

/* ---------- the drawn sheet: boards, rugs, checks, posters, signs ---------- */
const CELLS = { board: [0, 0, 512, 320], rug: [512, 0, 512, 384], sign: [0, 320, 512, 80], brass: [0, 400, 256, 64], docket: [256, 400, 32, 64], clock: [288, 400, 112, 112], mat: [0, 464, 256, 112], runner: [400, 400, 112, 368],
  check: [512, 384, 256, 256], aframe: [768, 384, 160, 240], p0: [0, 580, 120, 160], p1: [124, 580, 120, 160], p2: [248, 580, 120, 160], towel: [936, 384, 80, 120], glowwin: [768, 632, 256, 128], menu: [936, 512, 80, 112] };
const SHEET = 1024;
const artM = (() => {
  const c = document.createElement("canvas"); c.width = c.height = SHEET; const x = c.getContext("2d");
  const cell = (n, draw) => { const [X, Y, W, H] = CELLS[n]; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); draw(W, H); x.restore(); };
  const fill = (s, a, b, w, h) => { x.fillStyle = s; x.fillRect(a, b, w, h); };
  const text = (s, px, X, Y, colour, align = "center", face = "Georgia, serif") => { x.font = px + "px " + face; x.textAlign = align; x.fillStyle = colour; x.fillText(s, X, Y); };
  const chalk = (w, h) => { fill("#23282a", 0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = "rgba(255,255,255,.025)"; x.beginPath(); x.ellipse(rnd(0, w), rnd(0, h), rnd(20, 90), rnd(8, 30), rnd(0, 3), 0, 7); x.fill(); } };
  cell("board", (w, h) => {
    chalk(w, h); text("Specials", 46, w / 2, 50, "#f6e3a8", "center", "italic Georgia, serif"); fill("#d8d4c8", 150, 64, 212, 2);
    [["Burrata, peach, basil", "19"], ["Rigatoni alla norma", "24"], ["Pizza bianca, potato", "23"], ["Porchetta, fennel", "34"], ["Tiramisu for two", "18"]].forEach(([a, b], i) => { text(a, 27, 40, 108 + i * 42, i % 2 ? "#e9c7bd" : "#efece2", "left"); text(b, 27, w - 40, 108 + i * 42, "#efece2", "right"); });
  });
  cell("aframe", (w, h) => { chalk(w, h); text("Stasera", 32, w / 2, 40, "#f6e3a8", "center", "italic Georgia, serif"); text("pizza", 26, w / 2, 84, "#efece2"); text("pasta", 26, w / 2, 116, "#efece2"); text("vino", 26, w / 2, 148, "#e9b0a4"); fill("#d8d4c8", 40, 166, 80, 2); text("Sit down,", 20, w / 2, 194, "#cfe0c4"); text("you're home", 20, w / 2, 218, "#cfe0c4"); });
  const rug = (w, h, field, edge, line) => {
    fill(edge, 0, 0, w, h); fill(line, w * 0.03, h * 0.04, w * 0.94, h * 0.92); fill(edge, w * 0.04, h * 0.055, w * 0.92, h * 0.89);
    const n = 26; for (let i = 0; i < n; i++) for (const y of [h * 0.095, h * 0.905]) { x.fillStyle = i % 2 ? line : field; x.beginPath(); x.arc(w * 0.07 + i * w * 0.86 / (n - 1), y, h * 0.018, 0, 7); x.fill(); }
    for (let i = 0; i < 18; i++) for (const X of [w * 0.07, w * 0.93]) { x.fillStyle = i % 2 ? line : field; x.beginPath(); x.arc(X, h * 0.13 + i * h * 0.74 / 17, h * 0.018, 0, 7); x.fill(); }
    fill(line, w * 0.1, h * 0.135, w * 0.8, h * 0.73); fill(field, w * 0.108, h * 0.147, w * 0.784, h * 0.706);
    for (let i = 0; i < 60; i++) { const X = w * (0.15 + 0.7 * rnd()), Y = h * (0.2 + 0.6 * rnd()); x.fillStyle = i % 3 ? "rgba(214,178,110,.55)" : "rgba(30,44,60,.7)"; x.beginPath(); x.ellipse(X, Y, 5, 3, rnd(0, 3), 0, 7); x.fill(); }
    x.fillStyle = edge; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.2, h * 0.25, 0, 0, 7); x.fill(); x.strokeStyle = line; x.lineWidth = 3; x.stroke();
    x.fillStyle = field; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.1, h * 0.13, 0, 0, 7); x.fill(); x.stroke();
  };
  cell("rug", (w, h) => rug(w, h, "#7a2028", "#1f2c40", "#c8a25a"));
  cell("runner", (w, h) => { fill("#6a1622", 0, 0, w, h); fill("#c8a25a", 8, 8, 3, h - 16); fill("#c8a25a", w - 11, 8, 3, h - 16); fill("#c8a25a", 8, 8, w - 16, 3); fill("#c8a25a", 8, h - 11, w - 16, 3); });
  cell("check", (w, h) => { const n = 12, q = w / n; fill("#f6efe2", 0, 0, w, h); for (let i = 0; i < n; i += 2) { fill("rgba(172,38,34,.55)", i * q, 0, q, h); fill("rgba(172,38,34,.55)", 0, i * q, w, q); } });
  cell("sign", (w, h) => { fill("#1f3a2c", 0, 0, w, h); x.strokeStyle = "#d8b25a"; x.lineWidth = 3; x.strokeRect(7, 7, w - 14, h - 14); text("TRATTORIA  PRONTO", 40, w / 2, 54, "#f0d48a"); });
  cell("brass", (w, h) => { fill("#b8934a", 0, 0, w, h); fill("rgba(255,255,255,.18)", 0, 0, w, h * 0.4); text("Il Margine", 38, w / 2, 45, "#3a2810", "center", "italic Georgia, serif"); });
  cell("docket", (w, h) => { fill("#fbf8ee", 0, 0, w, h); fill("#333", 5, 7, 14, 3); for (let i = 0; i < 6; i++) fill("#777", 5, 17 + i * 7, 10 + (i * 7) % 13, 2); });
  cell("clock", (w, h) => { fill("#efe6d2", 0, 0, w, h); x.strokeStyle = "#2a1c12"; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = i % 3 ? 2 : 5; x.beginPath(); x.moveTo(56 + Math.sin(a) * 42, 56 - Math.cos(a) * 42); x.lineTo(56 + Math.sin(a) * 50, 56 - Math.cos(a) * 50); x.stroke(); } x.lineWidth = 5; x.beginPath(); x.moveTo(56 + 22, 56 + 12); x.lineTo(56, 56); x.lineTo(56 - 2, 18); x.stroke(); });
  cell("mat", (w, h) => { fill("#3a2c20", 0, 0, w, h); x.strokeStyle = "#a88a5a"; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20); text("CIAO", 56, w / 2, 76, "#cdb080"); });
  const poster = (n, bg, draw) => cell(n, (w, h) => { fill("#f2ead6", 0, 0, w, h); fill(bg, 8, 8, w - 16, h - 16); draw(w, h); });
  poster("p0", "#d98a3a", (w, h) => { x.fillStyle = "#b03a24"; x.beginPath(); x.moveTo(60, 136); x.lineTo(26, 56); x.lineTo(94, 56); x.fill(); x.fillStyle = "#f3d27a"; for (const [a, b] of [[48, 72], [70, 78], [58, 98]]) { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); } text("PIZZA", 24, w / 2, 40, "#fff3d6"); });
  poster("p1", "#2f5f7a", (w, h) => { fill("#e8c87a", 8, 100, w - 16, 52); x.fillStyle = "#f4efe0"; x.beginPath(); x.moveTo(56, 98); x.lineTo(56, 44); x.lineTo(90, 98); x.fill(); fill("#8a3a24", 38, 100, 58, 8); text("AMALFI", 20, w / 2, 34, "#fff3d6"); });
  poster("p2", "#3f5f3a", (w, h) => { x.fillStyle = "#6a1a2a"; for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - r; i++) { x.beginPath(); x.arc(36 + i * 12 + r * 6, 66 + r * 12, 7, 0, 7); x.fill(); } text("VINO", 24, w / 2, 42, "#f3e6c0"); });
  cell("towel", (w, h) => { fill("#efe9dc", 0, 0, w, h); for (const X of [10, 18, 58, 66]) fill("#3a5a7a", X, 0, 4, h); });
  cell("menu", (w, h) => { fill("#f4ecd8", 0, 0, w, h); x.strokeStyle = "#8a2f2a"; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); text("Menu", 20, w / 2, 30, "#8a2f2a", "center", "italic Georgia, serif"); for (let i = 0; i < 8; i++) fill("#8a8070", 14, 42 + i * 8, 30 + (i * 11) % 22, 2); });
  cell("glowwin", (w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ffd590"); g.addColorStop(1, "#c4742e"); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = "rgba(60,24,12,.55)"; const X = rnd(10, w - 10), H = rnd(30, 52); x.beginPath(); x.ellipse(X, h, 12, H * 0.72, 0, 0, 7); x.fill(); x.beginPath(); x.arc(X, h - H * 0.72 - 6, 8, 0, 7); x.fill(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
})();
export const matteM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), metalM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 0.88, envMapIntensity: 1.3 }), glowM = new THREE.MeshBasicMaterial({ vertexColors: true }); // js/light3d.js burns glowM brighter after dark
// the lit windows seen from the street: their own copy, dimmed when the restaurant is shut
export const windowM = new THREE.MeshBasicMaterial({ map: artM.map });

/* ---------- the kit ---------- */
// one kit per group: every file that adds to the same room shares its merged meshes. Call finishKits() once, after all of them.
const kits = new Map();
export function kit(group) { if (!kits.has(group)) kits.set(group, makeKit(group)); return kits.get(group); }
export function finishKits() { for (const k of kits.values()) k.done(); kits.clear(); }
function makeKit(group) {
  const lists = { matte: [], metal: [], glow: [], art: [], win: [] };
  const place = (geo, x, y, z, ry, sx, sy, sz, rx, rz) => geo.clone().applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
  const tinted = list => (hex, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
    const g = place(geo, x, y, z, ry, sx, sy, sz, rx, rz); g.deleteAttribute("uv"); col.setHex(hex);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); list.push(g.index ? g : indexed(g));
  };
  const pic = list => (cell, x, y, z, ry, w, h, rx = 0, geo = QUAD) => {
    const g = place(geo, x, y, z, ry, w, h, 1, rx, 0), [X, Y, W, H] = CELLS[cell], u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, (X + 1 + u.getX(i) * (W - 2)) / SHEET, 1 - (Y + 1 + (1 - u.getY(i)) * (H - 2)) / SHEET); list.push(g);
  };
  return {
    matte: tinted(lists.matte), metal: tinted(lists.metal), glow: tinted(lists.glow), art: pic(lists.art), win: pic(lists.win),
    done() { for (const [k, m] of [["matte", matteM], ["metal", metalM], ["glow", glowM], ["art", artM], ["win", windowM]]) if (lists[k].length) { const o = new THREE.Mesh(mergeGeometries(lists[k]), m); o.castShadow = !group.userData.noShadow && (k === "matte" || k === "metal"); /* a group of tiny things can skip shadows */ o.receiveShadow = true; group.add(o); } }
  };
}
const indexed = g => { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };

/* ---------- cloth ---------- */
// a tablecloth's skirt, falling in folds from the table's edge: round (hx is the radius) or square, from y1 down to y0
export function drape(hx, hz, round, y1, y0, amp = 0.03) {
  const pts = [], pos = [], uv = [], idx = [], rows = 3;
  if (round) { const n = 48; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.sin(a) * hx, Math.cos(a) * hx, Math.sin(a), Math.cos(a), Math.sin(i * Math.PI * 2 / 4) * 0.8 + 0.4, a * hx]); } }
  else {
    const corners = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]], nn = [[0, 1], [1, 0], [0, -1], [-1, 0]]; let run = 0;
    for (let c = 0; c < 4; c++) { const a = corners[c], b = corners[(c + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(6, Math.round(L / 0.09)), m = nn[c], q = nn[(c + 3) % 4];
      for (let i = 0; i < n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i ? m[0] : (m[0] + q[0]) * 0.75, i ? m[1] : (m[1] + q[1]) * 0.75, i ? Math.sin(i * 1.7 + c) * 0.7 : 2.1, run + L * t]); } run += L; }
    pts.push([...pts[0].slice(0, 5), run]);
  }
  for (let r = 0; r <= rows; r++) for (const [x, z, nx, nz, f, s] of pts) { const t = r / rows, o = amp * f * t ** 0.8 + 0.012 * t; pos.push(x + nx * o, y1 + (y0 - y1) * t, z + nz * o); uv.push(s, t * (y1 - y0)); }
  const w = pts.length; for (let r = 0; r < rows; r++) for (let i = 0; i < w - 1; i++) { const p = r * w + i; idx.push(p, p + w, p + 1, p + 1, p + w, p + w + 1); }
  return finish(pos, uv, idx);
}
// a hanging curtain, w by h, facing +z, drawn in at tie (0 to 1 up its height)
export function curtain(w, h, folds, tie = -1) {
  const n = folds * 6, rows = 6, pos = [], uv = [], idx = [];
  for (let r = 0; r <= rows; r++) for (let i = 0; i <= n; i++) { const t = r / rows, k = tie < 0 ? 1 : 1 - 0.42 * Math.exp(-(((t - tie) / 0.16) ** 2)), u = i / n; pos.push((u - 0.5) * w * k, t * h, Math.sin(u * folds * Math.PI * 2) * 0.04); uv.push(u * w, t * h); }
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const p = r * (n + 1) + i; idx.push(p, p + 1, p + n + 1, p + 1, p + n + 2, p + n + 1); }
  return finish(pos, uv, idx);
}
function finish(pos, uv, idx) { const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.length, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
// the arched, padded back of a velvet chair, standing on y = 0 and facing +z
export const CHAIR_BACK = (() => { const s = new THREE.Shape(); s.moveTo(-0.23, 0); s.lineTo(0.23, 0); s.lineTo(0.25, 0.5); s.quadraticCurveTo(0.24, 0.72, 0, 0.74); s.quadraticCurveTo(-0.24, 0.72, -0.25, 0.5); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 1 }).translate(0, 0, -0.025); return indexed(g); })();
export const BALUSTER = lathe([[0.075, 0], [0.075, 0.07], [0.04, 0.1], [0.085, 0.3], [0.07, 0.42], [0.036, 0.62], [0.05, 0.72], [0.075, 0.75], [0.075, 0.82]], 8);
// a small Italian car, side on: bodywork, then glass
const side = (pts, d) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(p => new THREE.Vector2(...p))); return indexed(new THREE.ExtrudeGeometry(s, { depth: d, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 2 }).translate(0, 0, -d / 2)); };
export const CAR = side([[-1.6, 0.32], [-1.66, 0.62], [-1.45, 0.86], [-1.05, 0.95], [-0.72, 1.34], [-0.1, 1.46], [0.5, 1.36], [0.85, 0.98], [1.45, 0.88], [1.66, 0.6], [1.6, 0.32]], 1.32);
export const CAR_GLASS = side([[-0.92, 0.98], [-0.66, 1.3], [-0.1, 1.4], [0.44, 1.31], [0.7, 0.98]], 1.35);

/* ---------- small things both rooms use ---------- */
export const BOTTLE = lathe([[0.001, 0], [0.028, 0], [0.028, 0.12], [0.01, 0.16], [0.01, 0.2], [0.001, 0.2]], 7), STACK = n => { const p = [[0.001, 0]]; for (let i = 0; i < n; i++) p.push([0.09, i * 0.014], [0.14, i * 0.014 + 0.009]); p.push([0.09, n * 0.014 - 0.004], [0.001, n * 0.014 - 0.004]); return lathe(p, 14); };
export const plates = (k, x, y, z, n = 9) => k.matte(0xf7f3ea, STACK(n), x, y, z);
export const frame = (k, cell, x, y, z, ry, w, h, wood = 0x2a1a10) => { const s = Math.sin(ry), c = Math.cos(ry); k.matte(wood, BOX, x + s * 0.012, y, z + c * 0.012, ry, w + 0.08, h + 0.08, 0.03); k.art(cell, x + s * 0.03, y, z + c * 0.03, ry, w, h); };
export const flowers = (k, x, y, z, w, n, cols) => { for (let i = 0; i < n; i++) { const X = x + rnd(-w / 2, w / 2), Z = z + rnd(-0.07, 0.07); k.matte(i % 2 ? 0x3f6a34 : 0x53803e, BALL, X, y + rnd(0, 0.06), Z, rnd(0, 6), 0.12, 0.1, 0.12); k.matte(cols[i % cols.length], BALL, X + rnd(-0.04, 0.04), y + 0.09 + rnd(0, 0.04), Z + 0.03, 0, 0.055, 0.045, 0.055); } };
// bulbs on a drooping cord between two points
export const festoon = (k, a, b, sag, n) => { let q = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; if (q) { const L = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); P.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize(); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), P), "YXZ"); k.matte(0x1a1410, BOX, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, e.y, L, 0.012, 0.012, e.x, e.z); } if (i && i < n) k.glow(0xffd894, BALL, p[0], p[1] - 0.05, p[2], 0, 0.06, 0.08, 0.06); q = p; } };
export const dockets = (k, x0, x1, y, z, along, n) => { const L = x1 - x0; k.metal(0xd6d4ce, BOX, along ? z : (x0 + x1) / 2, y, along ? (x0 + x1) / 2 : z, 0, along ? 0.03 : L, 0.025, along ? L : 0.03); for (let i = 0; i < n; i++) { const p = x0 + (i + 0.5 + rnd(-0.3, 0.3)) * L / n; if (along) k.art("docket", z - 0.02, y - 0.075, p, -Math.PI / 2, 0.075, 0.15); else k.art("docket", p, y - 0.075, z + 0.02, 0, 0.075, 0.15); } };
export const tubs = [0xb42a1c, 0xf3ead2, 0x4a7a30, 0x6a4a34, 0xc8472a, 0x26241f, 0xe0b04a];
export const CANDELABRA = (k, x, y, z, ry = 0) => { const c = Math.cos(ry), s = -Math.sin(ry); k.metal(0xd6b25c, lathe([[0.001, 0], [0.07, 0], [0.06, 0.015], [0.012, 0.03], [0.02, 0.1], [0.01, 0.2], [0.012, 0.27], [0.001, 0.27]], 10), x, y, z); k.metal(0xd6b25c, BOX, x, y + 0.23, z, ry, 0.26, 0.014, 0.014); for (const d of [-0.12, 0, 0.12]) { k.matte(0xf8f0dc, CYL, x + d * c, y + 0.32, z + d * s, 0, 0.02, 0.14, 0.02); k.glow(0xffd27a, BALL, x + d * c, y + 0.41, z + d * s, 0, 0.022, 0.045, 0.022); } };
export const SCONCE = (k, x, y, z, ry) => { const s = Math.sin(ry), c = Math.cos(ry); k.metal(0xd6b25c, BOX, x + s * 0.02, y, z + c * 0.02, ry, 0.07, 0.34, 0.03); for (const d of [-0.12, 0.12]) { const X = x + s * 0.12 + c * d, Z = z + c * 0.12 - s * d; k.metal(0xd6b25c, CYL, X, y + 0.02, Z, 0, 0.022, 0.09, 0.022); k.glow(0xffe2ae, new THREE.CylinderGeometry(0.045, 0.075, 0.13, 10), X, y + 0.13, Z); } k.metal(0xd6b25c, BOX, x + s * 0.11, y - 0.02, z + c * 0.11, ry, 0.27, 0.018, 0.018); k.metal(0xd6b25c, BOX, x + s * 0.06, y - 0.02, z + c * 0.06, ry, 0.018, 0.018, 0.12); };
export const BUCKET = (k, x, z) => { k.metal(0xe0deda, lathe([[0.001, 0], [0.13, 0], [0.12, 0.02], [0.015, 0.04], [0.015, 0.58], [0.08, 0.6], [0.115, 0.83], [0.122, 0.84], [0.1, 0.8], [0.001, 0.8]], 14), x, 0, z); for (let i = 0; i < 9; i++) k.matte(0xdfeaf0, BOX, x + rnd(-0.06, 0.06), 0.82, z + rnd(-0.06, 0.06), rnd(0, 3), 0.04, 0.04, 0.04, rnd(0, 3)); k.matte(0x1a3a24, BOTTLE, x + 0.02, 0.76, z, 0, 1.35, 1.5, 1.35, 0.15, -0.25); k.metal(0xd6b25c, CYL, x + 0.075, 1.0, z + 0.035, 0, 0.035, 0.1, 0.035, 0.15, -0.25); };
