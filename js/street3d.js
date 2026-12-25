/* Mise: the street outside Trattoria Pronto, seen from its "Out the front" camera. Everything here is made up: no real street or shop.
   Houses with real depth on both sides (windows in stone surrounds, louvred shutters, balconies, cornices, tiled roofs), eight shops with
   lit windows, awnings and signs, cobbles and paving, lamps, string lights, washing on a line, a church and its bell tower at the far end,
   and a sky that follows the clock. The windows and signs come from one drawn sheet (day and lit), the walls share one plaster photo tinted
   by vertex colour, and all of it merges, so the whole street is about a dozen draws.
   When the ground is wet the lit windows and lamps are drawn a second time, upside down under the street, and show through it: a true
   mirror, broken up by the cobbles. The stencil keeps it to the ground you can see. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { kit, BOX, CYL, DISC, festoon, lathe } from "./detail3d.js";

const WEB = new URL("../art/outside/web/", import.meta.url).href, loader = new THREE.TextureLoader();
export function photoTex(name, sx, sy = sx) { const t = loader.load(WEB + name); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy); t.anisotropy = 8; return t; }
let seed = 29; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; }, any = l => l[Math.floor(rnd() * l.length)]; // the same street every time

/* ---------- the drawn sheet: shop windows, house windows, shutters, signs and doors, by day and lit ---------- */
const N = 1024, SHOPS = ["FORNO", "FIORI", "LIBRERIA", "GELATO", "CAFFÈ", "SARTORIA", "ALIMENTARI", "VINI"];
const cell = {
  shop: i => [i % 4 * 256, Math.floor(i / 4) * 176, 256, 176], win: i => [i * 128, 352, 128, 176], sign: i => [i % 4 * 256, 704 + Math.floor(i / 4) * 56, 256, 56],
  louvre: [0, 528, 88, 176], shut: [96, 528, 160, 176], door: i => [i * 100, 820, 96, 200], clock: [420, 820, 200, 200], church: [264, 528, 200, 176], poster: i => [480 + i * 90, 528, 84, 120]
};
const sheet = (() => {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; }, day = mk(), lit = mk(), x = lit.getContext("2d"), d = day.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, N, N); d.fillStyle = "#777"; d.fillRect(0, 0, N, N);
  const within = (g, [X, Y, W, H], f) => { g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y); f(g, W, H); g.restore(); };
  const rect = (g, c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); }, disc = (g, c, a, b, r, q = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, b, r, q, 0, 0, 7); g.fill(); };
  const lampAt = (g, a, b, r) => { const q = g.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, "rgba(255,246,214,1)"); q.addColorStop(0.12, "rgba(255,226,160,.8)"); q.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = q; g.fillRect(a - r, b - r, r * 2, r * 2); };
  const person = (g, a, b, s, c = "rgba(34,16,10,.62)") => { g.filter = `blur(${2.4 * s}px)`; g.save(); g.translate(a, b); g.rotate(rnd(-0.06, 0.06)); g.translate(-a, -b); disc(g, c, a, b - 44 * s, 8 * s, 10 * s); g.fillStyle = c; g.beginPath(); g.moveTo(a - 17 * s, b); g.quadraticCurveTo(a - 17 * s, b - 32 * s, a, b - 34 * s); g.quadraticCurveTo(a + 17 * s, b - 32 * s, a + 17 * s, b); g.fill(); g.restore(); g.filter = "none"; };
  const jacket = (g, a, b, s, c) => { // on a tailor's stand: a neck, shoulders, a nipped waist, lapels and a shirt front
    rect(g, "#3a2010", a - 1.5, b, 3, 40 * s); g.fillStyle = c; g.beginPath(); g.moveTo(a - 5 * s, b - 62 * s); g.quadraticCurveTo(a - 24 * s, b - 58 * s, a - 21 * s, b - 34 * s); g.quadraticCurveTo(a - 12 * s, b - 24 * s, a - 18 * s, b); g.lineTo(a + 18 * s, b); g.quadraticCurveTo(a + 12 * s, b - 24 * s, a + 21 * s, b - 34 * s); g.quadraticCurveTo(a + 24 * s, b - 58 * s, a + 5 * s, b - 62 * s); g.fill();
    g.fillStyle = "#f2ead8"; g.beginPath(); g.moveTo(a - 6 * s, b - 62 * s); g.lineTo(a + 6 * s, b - 62 * s); g.lineTo(a, b - 26 * s); g.fill(); rect(g, "#7a2430", a - 1.5 * s, b - 60 * s, 3 * s, 28 * s); g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b - 26 * s); g.lineTo(a, b); g.stroke(); rect(g, "#6a4a30", a - 3 * s, b - 68 * s, 6 * s, 7 * s); };
  // the by-day picture: the same window with its lights low, and the sky in the glass
  const glass = (c, k = 0.42) => within(d, c, (g, w, h) => {
    rect(g, "#1c242b", 0, 0, w, h); g.globalAlpha = k; g.drawImage(lit, c[0], c[1], w, h, 0, 0, w, h); g.globalAlpha = 1;
    const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "rgba(190,214,232,.42)"); q.addColorStop(0.35, "rgba(190,214,232,.05)"); q.addColorStop(0.5, "rgba(200,220,235,.26)"); q.addColorStop(0.62, "rgba(190,214,232,.02)"); g.fillStyle = q; g.fillRect(0, 0, w, h);
  });
  const bars = (g, w, h, c, nx, ny, t) => { rect(g, c, 0, 0, w, t); rect(g, c, 0, h - t, w, t); for (let i = 0; i <= nx; i++) rect(g, c, i * (w - t) / nx, 0, t, h); for (let i = 1; i < ny; i++) rect(g, c, 0, i * h / ny, w, t * 0.7); };
  const wood = ["#4a2a18", "#23402f", "#1f2f45", "#5a1f22", "#2c1c14", "#33302c", "#28443a", "#4a1c26"];
  SHOPS.forEach((name, i) => {
    const c = cell.shop(i);
    within(x, c, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, ["#ffd890", "#ffe6b4", "#f2be78", "#fff0d8", "#f0b468", "#ffdca0", "#ffcf84", "#d89a58"][i]); q.addColorStop(1, ["#a85a24", "#8a7a48", "#7a3f1c", "#d8a0a0", "#6a3416", "#8a5a34", "#94501f", "#4a1a18"][i]); g.fillStyle = q; g.fillRect(0, 0, w, h);
      const stock = [["#c98238", "#e2a45a", "#b06a28", "#edc27e"], ["#d8453a", "#f0a0b0", "#f6e8d0", "#8a5ab0", "#f0c43a"], ["#7a2a26", "#2a4a6a", "#c8a050", "#2f5a40", "#e8dcc0"], ["#f4b8c0", "#fff2d8", "#b4d8a0", "#8a5030", "#f0d060"], ["#6a3a20", "#e8dcc8", "#a86a3a"], ["#23304a", "#7a7468", "#a8865a", "#5a2430"], ["#c8402a", "#e8b030", "#5a8a3a", "#f0e2c0", "#a8622a"], ["#2a3a1c", "#4a1420", "#23301a", "#6a4a1c"]][i];
      if (i !== 3 && i !== 5) for (let s = 0; s < 4; s++) { rect(g, "rgba(60,26,10,.8)", 8, 40 + s * 30, w - 16, 4); for (let k = 0; k < 34; k++) { const a = 12 + k * 7, H = rnd(9, 22); if (i === 0 || i === 1 || i === 6 && s > 1) disc(g, any(stock), a, 36 + s * 30 - 5, rnd(4, 7), rnd(4, 6)); else rect(g, any(stock), a, 40 + s * 30 - H, i === 7 ? 4 : 6, H); } }
      if (i === 3) { for (let k = 0; k < 9; k++) disc(g, any(stock), 30 + k * 25, 116, 15, 9); rect(g, "rgba(255,255,255,.7)", 14, 122, w - 28, 34); }
      if (i === 5) { for (let k = 0; k < 14; k++) rect(g, any(stock), 10, 22 + (k % 7) * 9, 70, 7); for (let k = 0; k < 14; k++) rect(g, any(stock), 176, 22 + (k % 7) * 9, 70, 7); [["#22304c", 50], ["#7a6a50", 128], ["#3a3a3e", 206]].forEach(([c, a]) => jacket(g, a, 148, 1.25, c)); }
      if (i !== 5) { rect(g, "rgba(70,30,12,.85)", 0, h - 26, w, 26); person(g, rnd(60, 110), h - 24, 1.35); person(g, rnd(150, 200), h - 12, 1.6); }
      for (const a of [w * 0.2, w * 0.5, w * 0.8]) { rect(g, "#2a1408", a, 0, 1.5, 16); lampAt(g, a, 20, 44); }
    });
    glass(c, 0.5);
    for (const g of [x, d]) within(g, c, (q, w, h) => bars(q, w, h, wood[i], 3, 1, 6));
    const s = cell.sign(i); within(d, s, (g, w, h) => { rect(g, wood[i], 0, 0, w, h); g.strokeStyle = "#d8b25a"; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#f2dca0"; g.textAlign = "center"; g.font = "600 34px Georgia, serif"; g.fillText(name, w / 2, 40); });
    within(x, s, (g, w, h) => { rect(g, wood[i], 0, 0, w, h); rect(g, "rgba(0,0,0,.45)", 0, 0, w, h); g.fillStyle = "#e8c884"; g.textAlign = "center"; g.font = "600 34px Georgia, serif"; g.fillText(name, w / 2, 40); });
  });
  for (let i = 0; i < 8; i++) { // house windows: dark, dark, curtains, someone in, a plant, a television, a blind, dark
    const c = cell.win(i), on = [0, 0, 1, 1, 1, 1, 1, 0][i];
    within(x, c, (g, w, h) => {
      if (!on) return rect(g, "#04060a", 0, 0, w, h);
      const q = g.createLinearGradient(0, 0, 0, h), [a, b] = [0, 0, ["#ffd48c", "#c4702c"], ["#ffc878", "#b05a22"], ["#ffe0a8", "#c98a48"], ["#5a7ab8", "#24304e"], ["#e8a860", "#a86428"]][i]; q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h);
      if (i !== 6) lampAt(g, w * 0.6, h * 0.3, 60); if (i === 3) person(g, w * 0.42, h, 2.0); if (i === 4) for (let k = 0; k < 14; k++) disc(g, "#2f4a1e", w * 0.3 + rnd(-22, 22), h * 0.72 + rnd(-26, 18), 12, 5);
      if (i === 6) for (let y = 0; y < h; y += 9) rect(g, "rgba(80,34,10,.35)", 0, y, w, 3);
      if (i === 2 || i === 3) for (const s of [0, 1]) { g.fillStyle = "rgba(250,232,196,.75)"; g.beginPath(); g.moveTo(s * w, 0); g.lineTo(s ? w - 48 : 48, 0); g.quadraticCurveTo(s ? w - 40 : 40, h * 0.6, s ? w - 14 : 14, h); g.lineTo(s * w, h); g.fill(); }
    });
    glass(c, 0.3); if (!on) within(d, c, (g, w, h) => { for (const s of [0, 1]) rect(g, "rgba(226,220,206,.5)", s ? w - 34 : 0, 0, 34, h); });
    within(d, c, (g, w, h) => bars(g, w, h, "#e8e0d0", 2, 3, 6)); within(x, c, (g, w, h) => bars(g, w, h, "#120a06", 2, 3, 6));
  }
  const slats = (g, w, h) => { rect(g, "#dcdcdc", 0, 0, w, h); for (let y = 10; y < h - 8; y += 8) if (Math.abs(y - h / 2) > 6) { rect(g, "#5c5c5c", 8, y + 4, w - 16, 3); rect(g, "#ffffff", 8, y, w - 16, 2); } rect(g, "#a8a8a8", 0, 0, 3, h); rect(g, "#a8a8a8", w - 3, 0, 3, h); };
  within(d, cell.louvre, slats); within(d, cell.shut, (g, w, h) => { g.save(); slats(g, w / 2 - 1, h); g.translate(w / 2 + 1, 0); slats(g, w / 2 - 1, h); g.restore(); });
  for (let i = 0; i < 4; i++) within(d, cell.door(i), (g, w, h) => { rect(g, ["#4a2c1a", "#2b4436", "#5a2420", "#2a3444"][i], 0, 0, w, h); for (const [a, b, H] of [[10, 34, 60], [52, 34, 60], [10, 106, 84], [52, 106, 84]]) { rect(g, "rgba(0,0,0,.35)", a, b, 34, H); rect(g, "rgba(255,255,255,.12)", a + 4, b + 4, 26, H - 8); } rect(g, "#10151a", 8, 6, w - 16, 20); disc(g, "#d8b25a", w / 2 + 8, 100, 4); });
  within(d, cell.clock, (g, w, h) => { rect(g, "#d8c8a8", 0, 0, w, h); disc(g, "#f4ead2", 100, 100, 92); g.strokeStyle = "#2a1c12"; g.lineWidth = 6; g.beginPath(); g.arc(100, 100, 92, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(100 + Math.sin(a) * 70, 100 - Math.cos(a) * 70); g.lineTo(100 + Math.sin(a) * 84, 100 - Math.cos(a) * 84); g.stroke(); } g.lineWidth = 8; g.beginPath(); g.moveTo(140, 82); g.lineTo(100, 100); g.lineTo(92, 34); g.stroke(); });
  within(x, cell.clock, (g, w, h) => { g.drawImage(day, ...cell.clock, 0, 0, w, h); rect(g, "rgba(120,60,10,.35)", 0, 0, w, h); });
  within(d, cell.church, (g, w, h) => { rect(g, "#2a2830", 0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = `hsl(${[215, 28, 350][i % 3]},38%,${34 + i % 2 * 12}%)`; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, 80, i * Math.PI / 6, (i + 0.86) * Math.PI / 6); g.fill(); } disc(g, "#e8c070", w / 2, h / 2, 20); });
  within(x, cell.church, (g, w, h) => g.drawImage(day, ...cell.church, 0, 0, w, h));
  for (let i = 0; i < 4; i++) within(d, cell.poster(i), (g, w, h) => { rect(g, "#eee2c8", 0, 0, w, h); rect(g, ["#b5402a", "#2f5f7a", "#d09a30", "#3f6a48"][i], 5, 5, w - 10, h * 0.55); disc(g, "#f6e8c4", w / 2, h * 0.32, 16); g.fillStyle = "#3a2a1c"; g.textAlign = "center"; g.font = "600 17px Georgia, serif"; g.fillText(["OPERA", "MARE", "FESTA", "CIRCO"][i], w / 2, h * 0.78); });
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { day: tex(day), lit: tex(lit) };
})();

/* ---------- materials ---------- */
const plasterM = new THREE.MeshStandardMaterial({ map: photoTex("plaster.jpg", 0.3), vertexColors: true, roughness: 0.94 });
const sheetM = new THREE.MeshStandardMaterial({ map: sheet.day, emissiveMap: sheet.lit, emissive: 0xffffff, emissiveIntensity: 1, vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
const roofM = new THREE.MeshStandardMaterial({ map: photoTex("roof.jpg", 0.34), roughness: 0.9 });
const onGround = { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }; // marks the ground, for the reflections
const roadM = new THREE.MeshStandardMaterial({ map: photoTex("cobbles.jpg", 0.36), roughness: 0.9, bumpScale: 2.2, ...onGround }), paveM = new THREE.MeshStandardMaterial({ map: photoTex("paving.jpg", 0.42), roughness: 0.92, bumpScale: 1.5, ...onGround });
for (const m of [roadM, paveM]) m.bumpMap = m.map;
const flagM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
export const WET = { value: 0 }, TIME = { value: 0 }; // shared by everything that gets wet or moves

/* ---------- shapes ---------- */
const lists = new Map(), col = new THREE.Color(), one = [1, 1, 1];
const push = (group, m, g) => { let by = lists.get(group); if (!by) lists.set(group, by = new Map()); if (!by.has(m)) by.set(m, []); by.get(m).push(g); };
function geo(pos, uv, c, idx) { const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
// an upright wall from a to b, in bands so its foot and the shade under the eaves are darker
function wall(group, ax, az, bx, bz, y0, y1, hex) {
  const L = Math.hypot(bx - ax, bz - az), ys = [y0, Math.min(y1, y0 + 1.6), Math.max(y0, y1 - 1.0), y1], ks = [0.62, 0.97, 1.0, 0.66], pos = [], uv = [], c = [], idx = [], o = rnd(0, 9); col.setHex(hex);
  ys.forEach((y, i) => { for (const [x, z, u] of [[ax, az, 0], [bx, bz, L]]) { pos.push(x, y, z); uv.push(u + o, y); c.push(col.r * ks[i], col.g * ks[i], col.b * ks[i]); } if (i) { const p = i * 2 - 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } });
  push(group, plasterM, geo(pos, uv, c, idx));
}
function ground(group, m, x0, x1, z0, z1, y) { const g = geo([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0], Array(12).fill(1), [0, 1, 2, 0, 2, 3]); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 1; group.add(o); return o; }

/* one house. side 1 faces the camera's side of the road (the far row, facing -z), side 0 stands on ours (facing +z).
   u runs along the front from its left as you look at it, d stands out from the wall. */
function house(group, k, side, x0, w, h, z, hex, trim, shutter, shop, o = {}) {
  const ry = side ? Math.PI : 0, s = side ? -1 : 1, X = u => side ? x0 + w - u : x0 + u, Z = d => z + s * d, floors = Math.max(1, Math.floor((h - 4.1) / 2.9)), up = (h - 4.0) / floors;
  const box = (c, u, y, d, W, H, D, rx = 0) => k.matte(c, BOX, X(u), y, Z(d), ry, W, H, D, rx), iron = (u, y, d, W, H, D) => k.metal(0x1d1b1a, BOX, X(u), y, Z(d), ry, W, H, D);
  const pic = (c, u, y, d, W, H, tint, turn = 0) => {
    const g = new THREE.PlaneGeometry(W, H), uv = g.attributes.uv, [cx, cy, cw, ch] = c; g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry + turn).setPosition(X(u), y, Z(d)));
    for (let i = 0; i < 4; i++) uv.setXY(i, (cx + 1 + uv.getX(i) * (cw - 2)) / N, 1 - (cy + 1 + (1 - uv.getY(i)) * (ch - 2)) / N);
    const t = tint === undefined ? one : col.setHex(tint).toArray(); g.setAttribute("color", new THREE.Float32BufferAttribute([...t, ...t, ...t, ...t], 3)); push(group, sheetM, g);
  };
  wall(group, X(0), z, X(w), z, 0, h, hex); // the end walls show where a neighbour is lower
  wall(group, X(w), z, X(w), z + -s * 5, 0, h, hex); wall(group, X(0), z - s * 5, X(0), z, 0, h, hex);
  // cornice, tiles, gutter and downpipe
  box(trim, w / 2, h - 0.12, 0.1, w + 0.1, 0.24, 0.24); box(trim, w / 2, h + 0.07, 0.2, w + 0.2, 0.14, 0.44); for (let u = 0.3; u < w; u += 0.55) box(trim, u, h - 0.12, 0.27, 0.13, 0.18, 0.18);
  { const W = w + 0.3, D = 3.4, g = new THREE.PlaneGeometry(W, D), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * D); g.deleteAttribute("color"); g.rotateX(-Math.PI / 2 + 0.42).translate(0, h + 0.14 + 0.68, -D / 2 + 0.62); g.rotateY(ry).translate(X(w / 2), 0, z); push(group, roofM, g); }
  k.metal(0x5a4a3a, BOX, X(w / 2), h + 0.12, Z(0.5), ry, w + 0.2, 0.09, 0.11); k.metal(0x5a4a3a, CYL, X(w - 0.16), h / 2, Z(0.08), 0, 0.09, h, 0.09);
  if (rnd() < 0.7) { const u = rnd(1, w - 1); k.matte(0xa8674a, BOX, X(u), h + 1.35, Z(-1.7), 0, 0.6, 1.3, 0.5); k.matte(0x7a4a36, BOX, X(u), h + 2.05, Z(-1.7), 0, 0.74, 0.12, 0.64); }
  if (!o.plain) { box(trim, w / 2, 3.86, 0.05, w, 0.18, 0.12); box(0x8f8474, w / 2, 0.3, 0.03, w, 0.6, 0.08); for (const u of [0.16, w - 0.16]) for (let y = 0.8, i = 0; y < h - 0.5; y += 0.46, i++) box(trim, u, y, 0.015, i % 2 ? 0.3 : 0.42, 0.4, 0.05); }
  // windows, floor by floor
  const nw = Math.max(2, Math.round(w / 2.15));
  for (let f = 0; f < floors; f++) for (let i = 0; i < nw; i++) {
    const u = (i + 0.5) * w / nw, y = 4.0 + f * up + 1.42, W = 0.92, H = f === floors - 1 && floors > 2 ? 1.2 : 1.62, closed = rnd() < 0.16;
    box(trim, u, y, 0.02, W + 0.26, H + 0.26, 0.07); box(trim, u, y - H / 2 - 0.12, 0.11, W + 0.42, 0.09, 0.24); if (f === 0) box(trim, u, y + H / 2 + 0.22, 0.09, W + 0.46, 0.1, 0.2);
    if (closed) pic(cell.shut, u, y, 0.075, W, H, shutter);
    else { pic(cell.win([0, 0, 2, 3, 4, 5, 6, 7, 2, 7][Math.floor(rnd(0, 10))]), u, y, 0.062, W, H); for (const q of [-1, 1]) pic(cell.louvre, u + q * (W / 2 + 0.33), y, 0.14, 0.46, H, shutter, q * (side ? 1 : 1) * rnd(0.12, 0.5)); }
    const bal = f === 0 ? rnd() < 0.42 : rnd() < 0.16;
    if (bal) { const Y = y - H / 2 - 0.16; box(trim, u, Y, 0.42, W + 0.9, 0.1, 0.84); for (const q of [-0.6, 0.6]) box(0xb4a68e, u + q, Y - 0.14, 0.34, 0.1, 0.2, 0.62); iron(u, Y + 0.92, 0.8, W + 0.86, 0.04, 0.04); iron(u, Y + 0.12, 0.8, W + 0.86, 0.025, 0.025); for (let q = 0; q <= 11; q++) iron(u - (W + 0.82) / 2 + q * (W + 0.82) / 11, Y + 0.5, 0.8, 0.016, 0.84, 0.016); for (const q of [-1, 1]) { iron(u + q * (W + 0.84) / 2, Y + 0.92, 0.42, 0.04, 0.04, 0.78); for (let e = 1; e < 5; e++) iron(u + q * (W + 0.84) / 2, Y + 0.5, e * 0.17, 0.016, 0.84, 0.016); } }
    if (!closed && (bal || rnd() < 0.34)) blooms(k, X(u), y - H / 2 + (bal ? 0.02 : 0.02), Z(bal ? 0.7 : 0.17), bal ? W + 0.5 : W, any([[0xd8332c, 0xe8605a], [0xf0a0b4, 0xf4efe4], [0xd84a8a, 0xf0b0d0], [0xe8b030, 0xd8602a]]));
  }
  // the shop: a timber front with two lit windows round a door, an awning, a sign and a lantern
  if (shop >= 0) {
    const tim = [0x4a2a18, 0x23402f, 0x1f2f45, 0x5a1f22, 0x2c1c14, 0x33302c, 0x28443a, 0x4a1c26][shop], W = w - 0.9, dw = 1.0, ww = (W - dw) / 2 - 0.12;
    box(tim, w / 2, 1.62, 0.04, W + 0.2, 3.24, 0.12); for (const q of [-1, 1]) { const u = w / 2 + q * (dw / 2 + ww / 2 + 0.06); pic(cell.shop(shop), u, 1.72, 0.115, ww, 2.0); box(tim, u, 0.38, 0.13, ww, 0.6, 0.06); box(0xb8a888, u, 0.72, 0.2, ww + 0.1, 0.06, 0.26); }
    pic(cell.door(shop % 4), w / 2, 1.3, 0.115, dw * 0.92, 2.45); box(0x9a9080, w / 2, 0.07, 0.3, dw + 0.4, 0.14, 0.5);
    pic(cell.sign(shop), w / 2, 3.34, 0.17, Math.min(3.4, W * 0.7), Math.min(3.4, W * 0.7) * 0.17); box(tim, w / 2, 3.34, 0.1, W + 0.3, 0.66, 0.1); box(trim, w / 2, 3.7, 0.16, W + 0.4, 0.08, 0.3);
    if (shop % 4 !== 2) { const n = Math.round(W / 0.36), sw = W / n, [a, b] = [[0xb2432b, 0xf1e4cc], [0x2f6a4a, 0xf1e4cc], [0x2e4a7a, 0xefe6d2], [0x8a2a3a, 0xf3e3c8]][shop % 4]; for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, u = (w - W) / 2 + (i + 0.5) * sw; box(c, u, 2.74, 0.72, sw, 0.03, 1.32, 0.4); box(c, u, 2.38, 1.33, sw, 0.22, 0.02); } }
    if (shop === 0 || shop === 6 || shop === 1) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const u = w / 2 + q * (0.95 + i * 0.58); if (Math.abs(u - w / 2) > w / 2 - 0.4) continue; if (shop === 1) { k.matte(0x6a6e70, CYL, X(u), 0.26, Z(0.75), 0, 0.3, 0.4, 0.3); blooms(k, X(u), 0.5, Z(0.75), 0.24, any([[0xd8332c, 0xf0c43a], [0xf0a0b4, 0xffffff], [0x8a5ab0, 0xc8a0e0]])); } else { box(0x9a6a3c, u, 0.44, 0.72, 0.5, 0.16, 0.4, 0.2); for (let e = 0; e < 7; e++) k.matte(any([0xc8402a, 0xe8b030, 0x6a9a3a, 0xe07a2a]), ICO, X(u + rnd(-0.18, 0.18)), 0.56, Z(0.72 + rnd(-0.12, 0.12)), rnd(0, 3), 0.12, 0.11, 0.12); } }
    if (shop === 4) for (const q of [-1.3, 1.3]) { k.metal(0x1c1b1a, CYL, X(w / 2 + q), 0.4, Z(1.25), 0, 0.05, 0.7, 0.05); k.matte(0xe8e0d0, DISC, X(w / 2 + q), 0.76, Z(1.25), 0, 0.6, 0.03, 0.6); for (const e of [-0.5, 0.5]) { k.matte(0x2f5a48, BOX, X(w / 2 + q + e), 0.46, Z(1.25), 0, 0.36, 0.05, 0.36); k.matte(0x2f5a48, BOX, X(w / 2 + q + e * 1.35), 0.72, Z(1.25), 0, 0.04, 0.5, 0.36); } }
    if (rnd() < 0.6) pic(cell.poster(shop % 4), 0.42, 1.8, 0.06, 0.36, 0.52);
  } else { pic(cell.door(Math.floor(rnd(0, 4))), w / 2, 1.3, 0.09, 1.1, 2.5); box(trim, w / 2, 1.35, 0.03, 1.5, 2.8, 0.08); for (const q of [-1, 1]) if (w > 5) { pic(cell.win(any([2, 4, 7])), w / 2 + q * w * 0.3, 1.9, 0.09, 0.9, 1.5); box(trim, w / 2 + q * w * 0.3, 1.9, 0.03, 1.15, 1.75, 0.08); } }
  if (o.lantern !== false) { const u = 0.5; iron(u, 3.05, 0.28, 0.04, 0.04, 0.5); iron(u, 2.96, 0.5, 0.2, 0.03, 0.2); k.glow(0xffd48a, BOX, X(u), 2.8, Z(0.5), 0, 0.13, 0.24, 0.13); k.metal(0x1d1b1a, new THREE.ConeGeometry(0.15, 0.12, 4), X(u), 3.0, Z(0.5), Math.PI / 4); spill.push([X(u), Z(1.0), 1.5]); }
  if (shop >= 0) spill.push([X(w / 2), Z(1.7), 2.6]);
}
const ICO = new THREE.IcosahedronGeometry(0.5, 0), spill = []; // where light falls on the ground: x, z, radius
function blooms(k, x, y, z, w, cols) { const n = Math.max(3, Math.round(w / 0.13)); for (let i = 0; i < n; i++) { const X = x - w / 2 + (i + 0.5) * w / n; k.matte(i % 2 ? 0x3f6a34 : 0x557f3e, ICO, X, y + rnd(0, 0.07), z + rnd(-0.05, 0.05), rnd(0, 6), 0.2, 0.18, 0.18); k.matte(cols[i % cols.length], ICO, X + rnd(-0.04, 0.04), y + 0.11 + rnd(0, 0.05), z + rnd(-0.06, 0.08), rnd(0, 6), 0.09, 0.08, 0.09); } }

/* ---------- cars: a small rounded body drawn through a row of ribs, glass and paint by vertex colour ---------- */
const carM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.3, envMapIntensity: 1.5 });
const RIBS = [[1.72, 0.5, 0.62, 0.42], [1.66, 0.66, 0.74, 0.58], [1.5, 0.74, 0.84, 0.66], [1.15, 0.78, 0.93, 0.71], [0.86, 0.79, 0.98, 0.73], [0.62, 0.8, 1.17, 0.74], [0.34, 0.8, 1.37, 0.74], [0.1, 0.81, 1.44, 0.75], [-0.3, 0.81, 1.46, 0.75], [-0.42, 0.81, 1.455, 0.75], [-0.8, 0.8, 1.4, 0.74], [-1.12, 0.79, 1.22, 0.72], [-1.38, 0.77, 0.96, 0.69], [-1.58, 0.72, 0.82, 0.64], [-1.7, 0.55, 0.66, 0.46]]; // x, belt, roof, half width
export function carShape(hex) {
  const ring = ([x, belt, roof, w]) => { const t = Math.min(1, (roof - belt) / 0.55), wr = w * (1 - 0.26 * t), R = [[0.24, w * 0.86], [0.34, w * 0.99], [belt - 0.12, w], [belt, w * 0.97], [belt + (roof - belt) * 0.14, w * (0.97 - 0.05 * t)], [roof - (roof - belt) * 0.2, wr], [roof - (roof - belt) * 0.05, wr * 0.86], [roof, wr * 0.45]]; return [...R.map(([y, z]) => [x, y, z]), ...R.reverse().map(([y, z]) => [x, y, -z])]; };
  const rows = RIBS.map(ring), P = [], C = [], paint = new THREE.Color(hex), glass = new THREE.Color(0x141c22), trim = new THREE.Color(0xc8c4ba), n = rows[0].length;
  const tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(k.r, k.g, k.b); };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = rows[i][j], b = rows[i][(j + 1) % n], c = rows[i + 1][(j + 1) % n], d = rows[i + 1][j], m = j > 7 ? n - 2 - j : j, x = (RIBS[i][0] + RIBS[i + 1][0]) / 2, cabin = x < 0.86 && x > -1.38, side = m === 4 && x < 0.62 && x > -1.12 && i !== 8, screen = cabin && (x > 0.34 || x < -1.1) && m >= 4 && m <= 7;
    const k = side || screen ? glass : m === 3 && Math.abs(x) < 1.5 ? trim : paint; if (j === n - 1) continue; tri(a, b, c, k); tri(a, c, d, k);
  }
  for (const [r, f] of [[rows[0], 1], [rows[rows.length - 1], 0]]) for (let j = 1; j < n - 1; j++) f ? tri(r[0], r[j + 1], r[j], paint) : tri(r[0], r[j], r[j + 1], paint);
  let g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  { // smooth the paint: average the normals of corners that meet
    const key = i => P.slice(i * 3, i * 3 + 3).map(v => v.toFixed(3)).join(), N2 = g.attributes.normal, sum = {}; for (let i = 0; i < N2.count; i++) { const s = sum[key(i)] ||= [0, 0, 0]; s[0] += N2.getX(i); s[1] += N2.getY(i); s[2] += N2.getZ(i); } for (let i = 0; i < N2.count; i++) { const s = sum[key(i)], L = Math.hypot(...s) || 1; N2.setXYZ(i, s[0] / L, s[1] / L, s[2] / L); }
  }
  const bits = [g], put = (geo, c, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const q = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz))); q.deleteAttribute("uv"); col.setHex(c); q.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, () => col.toArray()).flat(), 3)); bits.push(q); };
  for (const x of [-1.05, 1.08]) for (const z of [-1, 1]) { put(DISC, 0x0c0c0c, x, 0.36, z * 0.69, 0.78, 0.12, 0.74, Math.PI / 2); put(DISC, 0x161616, x, 0.29, z * 0.7, 0.58, 0.18, 0.58, Math.PI / 2); put(DISC, 0xd8d4ca, x, 0.29, z * 0.795, 0.34, 0.02, 0.34, Math.PI / 2); put(DISC, 0x8a867c, x, 0.29, z * 0.81, 0.12, 0.02, 0.12, Math.PI / 2); }
  for (const x of [-1.74, 1.74]) put(CYL, 0xd8d4ca, x, 0.4, 0, 0.07, 1.36, 0.1, Math.PI / 2); put(BOX, 0xf0ead8, 1.765, 0.42, 0, 0.02, 0.1, 0.36); put(BOX, 0xf0ead8, -1.765, 0.52, 0, 0.02, 0.1, 0.36); put(BOX, 0x1a1a1a, 1.7, 0.55, 0, 0.06, 0.06, 0.5);
  for (const z of [-1, 1]) { put(DISC, 0xd8d4ca, 1.62, 0.64, z * 0.47, 0.25, 0.1, 0.25, 0, Math.PI / 2 - 0.25); put(DISC, 0xfff4dc, 1.675, 0.65, z * 0.47, 0.19, 0.03, 0.19, 0, Math.PI / 2 - 0.25); put(BOX, 0x9a1a14, -1.63, 0.62, z * 0.52, 0.08, 0.18, 0.1); put(BOX, 0xd8d4ca, 0.52, 0.98, z * 0.82, 0.05, 0.09, 0.14); put(BOX, 0xd8d4ca, -0.15, 0.72, z * 0.768, 0.14, 0.025, 0.02); }
  bits[0].deleteAttribute("uv"); return mergeGeometries(bits);
}
export const car = (hex, x, z, back) => { const g = carShape(hex); if (back) g.rotateY(Math.PI); return g.translate(x, 0.01, z); };

/* ---------- the sky ---------- */
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y); }`;
const skyU = { low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, top: { value: new THREE.Color() }, orb: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, cover: { value: 0.3 }, stars: { value: 0 }, night: { value: 0 }, time: TIME };
const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: "varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform vec3 low, mid, top, orb, dir; uniform float cover, stars, night, time; varying vec3 v; ${NOISE}
    void main(){ vec3 d = normalize(v); float y = max(d.y, 0.0);
      vec3 c = mix(low, mid, smoothstep(0.0, 0.32, y)); c = mix(c, top, smoothstep(0.25, 0.85, y));
      float s = max(dot(d, dir), 0.0); c += orb * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.5) * (1.0 - night * 0.75);
      vec2 q = d.xz / (y + 0.16) * 1.3 + time * vec2(0.006, 0.002); float n = n2(q) * 0.5 + n2(q * 2.3 + 4.0) * 0.28 + n2(q * 5.1) * 0.15 + n2(q * 11.0) * 0.07;
      float cl = smoothstep(1.0 - cover, 1.35 - cover, n + 0.25) * smoothstep(0.0, 0.12, y);
      vec2 g = floor(d.xz / (y + 0.3) * 160.0); c += step(0.9965, h2(g)) * stars * (0.4 + 0.6 * h2(g + 3.0)) * (1.0 - cl);
      c += orb * smoothstep(0.99935, 0.9996, s) * mix(3.0, 1.6, night) * (1.0 - cl * 0.9);
      vec3 lit = mix(mid, low, 0.5) * 1.12 + orb * pow(s, 4.0) * 0.45 * (1.0 - night * 0.7); c = mix(c, lit, cl * 0.8);
      gl_FragColor = vec4(c, 1.0); }` });
const SKY = [[0, 0x18223f, 0x0a1430, 0x040a1c, 0xc8d4ff], [5, 0x18223f, 0x0a1430, 0x040a1c, 0xc8d4ff], [6.6, 0xffc49a, 0x9aa4d0, 0x4a66a8, 0xffb070], [9, 0xd4e4ee, 0x8ebbe0, 0x4482c4, 0xfff0d0], [15.5, 0xd8e2e6, 0x8ebbe0, 0x4482c4, 0xfff0d0], [18.2, 0xffba78, 0xb2a4b8, 0x4a68ac, 0xffa040], [19.5, 0xd08a70, 0x545c9c, 0x18265a, 0xff7a3a], [20.6, 0x26305a, 0x0e1838, 0x060c22, 0xc8d4ff], [24, 0x18223f, 0x0a1430, 0x040a1c, 0xc8d4ff]];
const tmp = new THREE.Color(), GREY = { cloud: 0.55, mist: 0.7, rain: 0.85, heat: 0.1, clear: 0 };
export function skyAt(hour, weather, out = skyU) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= hour) i++; const a = SKY[i], b = SKY[i + 1], t = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0]))), g = GREY[weather] || 0;
  ["low", "mid", "top"].forEach((n, j) => { const c = out[n].value.setHex(a[j + 1]).lerp(tmp.setHex(b[j + 1]), t), l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; c.lerp(tmp.setRGB(l * 0.84, l * 0.9, l), g); if (weather === "rain") c.multiplyScalar(0.72); });
  out.orb.value.setHex(a[4]).lerp(tmp.setHex(b[4]), t).multiplyScalar(1 - g * 0.9); return out;
}

/* ---------- wet ground: the sky lying in it, and the lit windows and lamps upside down under it ---------- */
const under = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
const cobbles = roadM.map, WETMASK = `uniform sampler2D stone; uniform float wet; ${NOISE}
  float wetAt(vec2 p){ float s = texture2D(stone, p * vec2(1.0, -1.0) * 0.36).g, pud = smoothstep(0.5, 0.72, n2(p * 0.55) * 0.7 + n2(p * 1.9) * 0.3); return wet * mix(0.25 + s * 0.9, 1.25, pud * smoothstep(0.45, 0.9, wet)); }`;
const sheenM = new THREE.ShaderMaterial({ ...under, uniforms: { ...skyU, stone: { value: cobbles }, wet: WET }, vertexShader: "varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }",
  fragmentShader: `uniform vec3 low, mid, orb, dir; varying vec3 w; ${WETMASK}
    void main(){ vec3 d = normalize(w - cameraPosition); float g = 1.0 - max(-d.y, 0.0), f = 0.05 + 0.95 * pow(g, 5.0); d.y = -d.y; float s = max(dot(d, dir), 0.0);
      vec3 c = mix(low, mid, smoothstep(0.0, 0.32, d.y)) + orb * (pow(s, 24.0) * 0.6 + pow(s, 5.0) * 0.12); float open = smoothstep(2.0, 3.6, abs(w.z - 13.3)); // the houses shut out the sky at the edges
      gl_FragColor = vec4(c * f * wetAt(w.xz) * mix(1.0, 0.35, open) * 0.8, 1.0); }` });
export const mirrorM = (map, k = 1) => new THREE.ShaderMaterial({ ...under, side: THREE.DoubleSide, vertexColors: !map, defines: map ? { MAP: 1 } : {}, uniforms: { map: { value: map }, stone: { value: cobbles }, wet: WET, k: { value: k }, time: TIME },
  vertexShader: `varying vec3 w; varying vec2 vUv; varying vec3 vC; void main(){ vUv = uv; vC = vec3(1.0);
    #ifndef MAP
      vC = color;
    #endif
    w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
  fragmentShader: `uniform sampler2D map; uniform float k, time; varying vec3 w; varying vec2 vUv; varying vec3 vC; ${WETMASK}
    void main(){ if (w.y > -0.02) discard; vec3 r = w - cameraPosition; vec2 p = (cameraPosition + r * (cameraPosition.y / max(cameraPosition.y - w.y, 0.01))).xz;
      float a = wetAt(p), g = 1.0 - max(-normalize(r).y, 0.0), f = 0.1 + 0.9 * pow(g, 3.0); vec3 c = vC;
      #ifdef MAP
        vec2 j = vec2(n2(p * 9.0) - 0.5, n2(p * 7.0 + 5.0) - 0.5 + (h2(gl_FragCoord.xy) - 0.5) * 0.6); c = texture2D(map, vUv + j * vec2(0.006, 0.05)).rgb; c *= c * 1.4;
      #endif
      gl_FragColor = vec4(c * k * a * f * exp(w.y * 0.16), 1.0); }` });

/* ---------- the street ---------- */
const WALLS = [0xe2a765, 0xedd09c, 0xd38a66, 0xf2e4c8, 0xc87a58, 0xe8bc84, 0xdca888, 0xe6d2a4], TRIM = 0xeadfc8, SHUT = [0x3f6a48, 0x4a5f4a, 0x6a4630, 0x3f5a6a, 0x587a5a];
export function buildStreet(walls, POOL) {
  const far = walls.street, near = walls.upper, out = walls.out, K = kit(far), U = kit(near), O = kit(out);
  const road = ground(out, roadM, -60, 34, 10.34, 16.26, 0.012), pave = ground(out, paveM, -60, 34, 7.2, 10.2, 0.06), pave2 = ground(out, paveM, -60, 34, 16.4, 18.8, 0.06);
  for (const z of [10.25, 16.35]) for (let x = -44; x < 26; x += 1.4) O.matte(x % 3 < 1 ? 0xb8ae9c : 0xa89e8e, BOX, x, 0.06, z, 0, 1.38, 0.16, 0.18);
  for (const z of [10.6, 16.0]) O.matte(0x6e675c, BOX, -8, 0.01, z, 0, 72, 0.008, 0.2); // gutters
  // the row across the road, then our side beyond Pronto
  let x = 12; const row = [[6.4, 11.2, 4], [5.4, 13.6, 0], [7.2, 10.4, 5], [6.0, 14.2, 1], [6.8, 11.6, 6], [5.2, 13.0, 2], [7.0, 10.0, 3], [6.0, 14.6, 7], [6.4, 12.0, -1]];
  row.forEach(([w, h, shop], i) => { x -= w; house(far, K, 1, x, w, h, 18.65, WALLS[i % 8], TRIM, SHUT[i % 5], shop); });
  x = -10.25; [[6.2, 12.4, -1], [5.6, 9.8, 7], [7.0, 13.4, -1], [6.0, 11.0, 2], [6.6, 12.6, -1]].forEach(([w, h, shop], i) => { x -= w; house(near, U, 0, x, w, h, 7.12, WALLS[(i * 3 + 5) % 8], TRIM, SHUT[(i + 2) % 5], shop); });
  { // Pronto's own upper floors, over the shopfront
    wall(near, -10.2, 7.21, 10.2, 7.21, 3.2, 10.4, 0xeecb94); wall(near, 10.2, 7.21, 10.2, 2, 3.2, 10.4, 0xeecb94);
    const w = 20.4, put = (c, xx, y, d, W, H, D) => U.matte(c, BOX, xx, y, 7.21 + d, 0, W, H, D), pic = (c, xx, y, d, W, H, tint, turn = 0) => { const g = new THREE.PlaneGeometry(W, H).applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(xx, y, 7.21 + d)), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (c[0] + 1 + uv.getX(i) * (c[2] - 2)) / N, 1 - (c[1] + 1 + (1 - uv.getY(i)) * (c[3] - 2)) / N); const t = tint ? col.setHex(tint).toArray() : one; g.setAttribute("color", new THREE.Float32BufferAttribute([...t, ...t, ...t, ...t], 3)); push(near, sheetM, g); };
    put(TRIM, 0, 3.36, 0.06, w, 0.2, 0.2); put(TRIM, 0, 10.3, 0.12, w + 0.1, 0.26, 0.28); put(TRIM, 0, 10.5, 0.24, w + 0.2, 0.14, 0.5); for (let u = -10; u <= 10; u += 0.6) put(TRIM, u, 10.3, 0.3, 0.14, 0.2, 0.18);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) { const u = -8.75 + i * 2.5, y = 5.15 + f * 3.05; put(TRIM, u, y, 0.02, 1.2, 1.9, 0.07); put(TRIM, u, y - 0.94, 0.12, 1.4, 0.09, 0.26); if (!f) put(TRIM, u, y + 1.05, 0.1, 1.44, 0.1, 0.22);
      pic(cell.win([2, 0, 3, 7, 4, 6, 1, 2, 7, 5, 2, 0, 3, 7, 4, 1][f * 8 + i]), u, y, 0.065, 0.94, 1.64); for (const q of [-1, 1]) pic(cell.louvre, u + q * 0.83, y, 0.15, 0.48, 1.64, 0x3f6a48, q * rnd(0.15, 0.45)); if ((i + f) % 3 === 0) blooms(U, u, y - 0.8, 7.4, 0.95, [0xd8332c, 0xf0a0a8]); }
  }
  { // a bougainvillea that has climbed the corner of the wall, and a little iron sign over the pavement
    for (let i = 0; i < 230; i++) { const t = rnd(), a = 9.9 - t * 3.2 + rnd(-0.35, 0.35), y = 0.5 + Math.min(1, t * 1.6) * 2.7 + rnd(-0.25, 0.35) * (0.6 + t), d = 0.05 + rnd() * 0.16, s = rnd(0.12, 0.24); U.matte(i % 5 < 2 ? any([0xc8327a, 0xd84a8e, 0xb02a6a]) : any([0x3f6a34, 0x4f7a3c, 0x335a2c]), ICO, a, y, 7.24 + d, rnd(0, 6), s, s * 0.9, s * 0.7); }
    for (const [a, h] of [[9.75, 2.0], [9.5, 2.6]]) U.matte(0x5a4230, CYL, a, h / 2, 7.27, 0, 0.05, h, 0.05, 0, 0.1);
    U.metal(0x1c1b1a, BOX, 7.4, 3.02, 7.62, 0, 0.03, 0.03, 0.85); U.matte(0x5a1f22, DISC, 7.4, 2.68, 7.72, 0, 0.62, 0.05, 0.62, 0, Math.PI / 2); for (const q of [-1, 1]) { U.matte(0xe8b860, DISC, 7.4 + q * 0.028, 2.68, 7.72, 0, 0.46, 0.012, 0.46, 0, Math.PI / 2); for (let e = 0; e < 5; e++) U.matte(0xb2402a, DISC, 7.4 + q * 0.037, 2.68 + Math.sin(e * 2.5) * 0.13, 7.72 + Math.cos(e * 2.5) * 0.13, 0, 0.08, 0.012, 0.08, 0, Math.PI / 2); } }
  // lamps on brackets and posts, and where they light the ground
  for (const lx of [-13, -4, 10.5, -22, -31]) { if (lx < -13) { O.metal(0x1c1b1a, CYL, lx, 2, 9.95, 0, 0.08, 4, 0.08); O.glow(0xffe2ac, BOX, lx, 3.85, 9.95, 0, 0.2, 0.26, 0.2); O.metal(0x1c1b1a, new THREE.ConeGeometry(0.24, 0.2, 4), lx, 4.18, 9.95, Math.PI / 4); } spill.push([lx, 9.9, 3.4]); }
  spill.push([-5.7, 8.6, 2.6], [0.3, 8.6, 2.6], [5.5, 8.2, 1.8]);
  // strings of bulbs over the road, and the week's washing
  for (const [a, b] of [[3.5, 1.0], [-3.5, -6.0], [-10.5, -13], [-18, -20.5], [-26, -28]]) festoon(U, [a, 6.2, 7.5], [b, 6.4, 18.5], 0.85, 22);
  { const lx = -15.4; for (let i = 0; i < 12; i++) { const at = q => 8.41 - 0.32 * Math.sin(q / 12 * Math.PI), a = at(i), b = at(i + 1); U.matte(0xd8d0c0, BOX, lx, (a + b) / 2, 7.2 + (i + 0.5) * 0.95, 0, 0.015, 0.015, 0.97, Math.atan2(a - b, 0.95)); } const cut = [ // a shirt, trousers, a sheet, a vest, a towel: outlines hung from the line at y 0
      [[-0.2, 0], [-0.44, -0.14], [-0.36, -0.36], [-0.24, -0.28], [-0.25, -0.82], [0.25, -0.82], [0.24, -0.28], [0.36, -0.36], [0.44, -0.14], [0.2, 0], [0, -0.07]], [[-0.22, 0], [-0.27, -1.0], [-0.06, -1.0], [0, -0.4], [0.06, -1.0], [0.27, -1.0], [0.22, 0]],
      [[-0.62, 0], [-0.6, -0.95], [-0.2, -1.02], [0.2, -0.97], [0.6, -1.0], [0.62, 0]], [[-0.2, 0], [-0.14, -0.2], [-0.24, -0.28], [-0.24, -0.72], [0.24, -0.72], [0.24, -0.28], [0.14, -0.2], [0.2, 0], [0.1, 0], [0, -0.16], [-0.1, 0]], [[-0.26, 0], [-0.25, -0.62], [0.25, -0.6], [0.26, 0]]];
    [[0, 0xf4efe4], [1, 0x4a5f80], [2, 0xf2ead8], [0, 0x9ab0c8], [4, 0xc86a5a], [3, 0xf4efe4], [2, 0xe8dcc8], [1, 0x8a7860], [0, 0xd8b468], [4, 0x7a98b8]].forEach(([c, hex], i) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(cut[c].map(p => new THREE.Vector2(...p)))), p = g.attributes.position, z = 8.0 + i * 1.03; for (let j = 0; j < p.count; j++) p.setZ(j, p.getY(j) * (0.12 + 0.06 * Math.sin(i * 2.1)) + Math.sin(p.getX(j) * 6 + i) * 0.04);
      g.computeVertexNormals(); const back = g.clone().scale(1, 1, 1); back.index.array.reverse(); back.computeVertexNormals(); const y = 8.4 - 0.32 * Math.sin((z - 7.2) / 11.4 * Math.PI); for (const q of [g, back]) U.matte(hex, q, lx, y, z, Math.PI / 2); }); }
  const parked = new THREE.Mesh(mergeGeometries([car(0x9a2a22, -8.5, 11.25), car(0xd8cfb8, 10.5, 11.25), car(0x3f7480, 1.5, 15.35, true), car(0xe0c27a, -13.6, 15.35, true), car(0x4a5a48, -19.5, 11.25)]), carM); parked.castShadow = parked.receiveShadow = true; out.add(parked);
  // the end of the street: a small church and its bell tower across a square
  { const cx = -46, stone = 0xd8c09a, put = (c, a, y, z, W, H, D, ry = 0) => U.matte(c, BOX, a, y, z, ry, W, H, D);
    wall(near, cx, 17.4, cx, 9.4, 0, 9, stone); put(TRIM, cx + 0.1, 5.2, 13.4, 0.3, 0.25, 8.1); put(TRIM, cx + 0.1, 9.05, 13.4, 0.4, 0.25, 8.4); for (const z of [9.7, 11.6, 15.2, 17.1]) put(TRIM, cx + 0.12, 4.5, z, 0.22, 9, 0.42);
    U.matte(stone, new THREE.CylinderGeometry(0.01, 1, 1, 3, 1).rotateY(Math.PI / 2 + Math.PI), cx, 10.3, 13.4, 0, 0.3, 2.4, 4.9);
    const face = (c, y, z, H, W, xx = cx + 0.14) => { const g = new THREE.PlaneGeometry(W, H).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(xx, y, z)), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (c[0] + uv.getX(i) * c[2]) / N, 1 - (c[1] + (1 - uv.getY(i)) * c[3]) / N); g.setAttribute("color", new THREE.Float32BufferAttribute(Array(12).fill(1), 3)); push(near, sheetM, g); };
    { const g = new THREE.CircleGeometry(0.95, 24).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(cx + 0.14, 7.1, 13.4)), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (276 + uv.getX(i) * 176) / N, 1 - (540 + (1 - uv.getY(i)) * 152) / N); g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: uv.count }, () => [0.5, 0.42, 0.4]).flat(), 3)); push(near, sheetM, g); U.matte(TRIM, new THREE.TorusGeometry(1.0, 0.1, 6, 28), cx + 0.14, 7.1, 13.4, Math.PI / 2); } face(cell.door(0), 1.9, 13.4, 3.6, 2.0);
    const tz = 7.6, tx = -45; for (const [a, b, c, d] of [[tx + 1.6, tz + 1.6, tx + 1.6, tz - 1.6], [tx - 1.6, tz + 1.6, tx + 1.6, tz + 1.6]]) wall(near, a, b, c, d, 0, 19, 0xd09a6a);
    for (const y of [6.5, 12.6, 15.0, 19.1]) put(TRIM, tx, y, tz, 3.6, 0.3, 3.6); face(cell.clock, 13.8, tz, 1.9, 1.9, tx + 1.72);
    for (const q of [-0.62, 0.62]) { put(0x120c0a, tx + 1.6, 17, tz + q, 0.06, 2.4, 0.8); U.glow(0xffb45a, BOX, tx + 1.64, 16.3, tz + q, 0, 0.02, 0.9, 0.7); }
    U.matte(0x9a5236, new THREE.ConeGeometry(0.72, 1, 4), tx, 21.2, tz, Math.PI / 4, 3.8, 4.2, 3.8); U.metal(0xd8b25a, BOX, tx, 23.9, tz, 0, 0.06, 1.3, 0.06); U.metal(0xd8b25a, BOX, tx, 24.1, tz, 0, 0.06, 0.06, 0.7);
    for (const z of [10.4, 16.4]) { U.metal(0x1c1b1a, CYL, -41, 1.8, z, 0, 0.1, 3.6, 0.1); U.glow(0xffe2ac, BOX, -41, 3.6, z, 0, 0.26, 0.34, 0.26); }
    for (let i = 0; i < 9; i++) { const a = rnd(-58, -49), z = rnd(1, 26); U.matte(any([0x2f4a2a, 0x3a5630]), new THREE.ConeGeometry(0.5, 1, 6), a, rnd(4, 6), z, 0, 2.2, rnd(9, 13), 2.2); } } // cypresses on the rise behind
  // small street furniture on our pavement
  { const V = (c, g, a, y, z, ry, sx, sy, sz, rx, rz) => O.matte(c, g, a, y, z, ry, sx, sy, sz, rx, rz), body = 0x6f9aa0, z = 10.95, X = -1.4; // a scooter on its stand
    V(body, lathe([[0.001, 0], [0.2, 0.02], [0.24, 0.3], [0.2, 0.62], [0.001, 0.66]], 10), X - 0.42, 0.58, z, 0, 1, 1.25, 0.8, 0, Math.PI / 2 + 0.12); V(body, BOX, X + 0.12, 0.33, z, 0, 0.62, 0.07, 0.34); V(body, BOX, X + 0.46, 0.66, z, 0, 0.05, 0.76, 0.42, 0, 0.22);
    V(0x3a2418, BOX, X - 0.42, 0.86, z, 0, 0.66, 0.1, 0.28); O.metal(0xc8c6c0, CYL, X + 0.4, 1.12, z, 0, 0.03, 0.56, 0.03, Math.PI / 2); O.metal(0xe8e4da, DISC, X + 0.46, 1.02, z, 0, 0.16, 0.08, 0.16, 0, Math.PI / 2); V(body, DISC, X + 0.56, 0.46, z, 0, 0.36, 0.16, 0.36, Math.PI / 2);
    for (const a of [-0.55, 0.58]) { V(0x141414, DISC, X + a, 0.23, z, 0, 0.46, 0.1, 0.46, Math.PI / 2); O.metal(0xc8c6c0, DISC, X + a, 0.23, z, 0, 0.24, 0.12, 0.24, Math.PI / 2); }
    for (const a of [-11.6, 9.2]) { O.matte(0x2c3a30, CYL, a, 0.5, 9.7, 0, 0.42, 0.86, 0.42); O.metal(0x20282a, DISC, a, 0.95, 9.7, 0, 0.48, 0.06, 0.48); } // bins
    for (const a of [-7.6, -2.0, 1.4, 4.4, 7.4]) { O.metal(0x23211f, lathe([[0.001, 0], [0.09, 0], [0.07, 0.06], [0.055, 0.7], [0.08, 0.74], [0.08, 0.8], [0.04, 0.86], [0.001, 0.92]], 8), a, 0.06, 10.0); } }

  // extras that come and go: bunting for the festival, stars and garlands in December
  const party = new THREE.Group(), xmas = new THREE.Group(); near.add(party, xmas);
  { const P = [], C = []; for (const lx of [1.5, -4.5, -12, -19]) for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 26, y = 5.4 - 1.1 * 4 * t * (1 - t), z = 7.5 + 11 * t; P.push(lx, y, z - 0.17, lx, y, z + 0.17, lx, y - 0.4, z); col.setHex([0xc8402a, 0xf4ead2, 0x3a7a4a, 0xe8b030, 0x2f5f9a][i % 5]); for (let j = 0; j < 3; j++) C.push(col.r, col.g, col.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); party.add(new THREE.Mesh(g, flagM));
    const k = kit(xmas); for (const lx of [-1, -8, -16.5, -24]) { for (let i = -3; i <= 3; i++) { const z = 13 + i * 1.35, y = 6.9 - Math.abs(i) * 0.22 + (i % 2 ? 0.3 : 0); for (let a = 0; a < 4; a++) k.glow(i % 2 ? 0xffe8c0 : 0xffc860, BOX, lx, y, z, 0, 0.03, i % 2 ? 0.5 : 0.95, 0.03, a * Math.PI / 4); } for (let i = 0; i < 40; i++) k.matte(0x2f5230, ICO, lx, 7.3 - Math.sin(i / 39 * Math.PI) * 0.7, 7.6 + i * 0.28, i, 0.28, 0.26, 0.3); }
    for (const [a, y, r] of [[3.7, 2.0, 0.34]]) for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; k.matte(0x2f5a34, ICO, a + Math.cos(t) * r, y + Math.sin(t) * r, 7.34, i, 0.17, 0.17, 0.14); if (i % 4 === 0) k.matte(0xc8302a, ICO, a + Math.cos(t) * r, y + Math.sin(t) * r, 7.44, i, 0.09, 0.09, 0.09); } }
  party.visible = xmas.visible = false;

  for (const [g, by] of lists) for (const [m, l] of by) { const o = new THREE.Mesh(mergeGeometries(l), m); o.receiveShadow = m !== sheetM; o.castShadow = g === near && m === plasterM; g.add(o); if (m === sheetM) o.userData.mirror = true; } lists.clear();
  const air = new THREE.Group(); near.add(air); // what isn't brick: the sky, shine and moving things, hidden in one go on the moon
  const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), skyM); sky.position.set(0, -4, 12); sky.renderOrder = -5; air.add(sky);
  // light spilling on the ground, and thin veils of distance down the street
  const pools = new THREE.Mesh(mergeGeometries(spill.map(([a, z, r]) => new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).translate(a, 0.075, z))), new THREE.MeshBasicMaterial({ map: POOL, color: 0xff9a48, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pools.renderOrder = 3; air.add(pools);
  const veilM = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), veils = new THREE.Mesh(mergeGeometries([-14, -23, -32, -40].map(a => new THREE.PlaneGeometry(30, 34).rotateY(Math.PI / 2).translate(a, 10, 12))), veilM); veils.renderOrder = 6; air.add(veils);
  const sheen = new THREE.Mesh(mergeGeometries([road, pave, pave2].map(o => o.geometry)), sheenM); sheen.renderOrder = 2; air.add(sheen);

  // lamps on wet stone smear into long streaks towards the camera
  const streakM = new THREE.ShaderMaterial({ ...under, uniforms: { stone: { value: cobbles }, wet: WET, k: { value: 1 } }, vertexShader: `attribute vec4 lamp; varying vec2 q; varying vec3 w; void main(){ q = position.xy * 2.0; vec2 c = cameraPosition.xz, d = lamp.xz - c; float f = cameraPosition.y / (cameraPosition.y + lamp.y), L = length(d); vec2 a = d / L;
      w = vec3(c + d * f + a * position.y * (0.8 + L * 0.13) * lamp.w + vec2(-a.y, a.x) * position.x * (0.16 + L * 0.012), 0.08).xzy; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float k; varying vec2 q; varying vec3 w; ${WETMASK} void main(){ float a = exp(-q.x * q.x * 5.0) * (1.0 - q.y * q.y); a *= 0.45 + 0.9 * n2(w.xz * vec2(7.0, 5.0)); gl_FragColor = vec4(vec3(1.0, 0.68, 0.32) * a * k * wetAt(w.xz) * 0.9, 1.0); }` });
  { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), L = [...[-13, -4, 10.5, -22, -31].map(a => [a, 3.85, 9.95, 1.3]), ...spill.filter(q => q[2] === 1.5).map(([a, z]) => [a, 2.8, z > 12 ? z + 0.5 : z - 0.5, 1])]; g.index = p.index; g.setAttribute("position", p.attributes.position); g.setAttribute("lamp", new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 4)); g.instanceCount = L.length; const o = new THREE.Mesh(g, streakM); o.frustumCulled = false; o.renderOrder = 3; air.add(o); }
  // one car that comes by now and then
  const driver = new THREE.Mesh(car(0x8a9a5a, 0, 0), carM), beamG = new THREE.PlaneGeometry(7, 3.4).rotateX(-Math.PI / 2).translate(4.6, 0.09, 0), beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ map: POOL, color: 0xffe0a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })), eyes = new THREE.Mesh(mergeGeometries([-0.47, 0.47].map(z => new THREE.CircleGeometry(0.11, 12).rotateY(Math.PI / 2).translate(1.72, 0.65, z))), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 4.4) })); driver.castShadow = true; driver.add(beam, eyes); beam.renderOrder = 3; driver.visible = false; out.add(driver);
  let mirrors = null;
  let quiet = 1, plain = false;
  return {
    // for a slow phone: the shine on wet stone goes, the light stays
    ease() { if (plain) return false; plain = true; for (const o of [sheen, veils, ...air.children.filter(c => c.userData.mirrored)]) o.visible = false; return near.visible; },
    party, xmas,
    show(on) { air.visible = on; if (!on) driver.visible = party.visible = xmas.visible = false; }, // call before set
    tick(t) { const every = 34 * quiet, a = (t + 20) % every, x = -44 + a * 5.2; driver.visible = air.visible && x < 24; driver.position.set(x, 0, 13.3); },
    // after finishKits: the lit things, drawn again below ground
    reflect() { mirrors = [mirrorM(sheet.lit, 1.5)]; for (const g of [far, near, out]) for (const o of [...g.children]) { const m = o.userData.mirror ? mirrors[0] : null; if (m) { const r = new THREE.Mesh(o.geometry, m); r.scale.y = -1; r.renderOrder = 2; r.frustumCulled = false; r.userData.mirrored = true; air.add(r); } } },
    // L is the light for the hour (js/light3d.js), sun its key light; wet runs from 0 to 1
    set({ hour, weather, L, sun, wet, fest, december }) {
      const u = skyAt(hour, weather), night = Math.max(0, Math.min(1, 1 - L.day)); u.dir.value.copy(sun.position).sub(sun.target.position).normalize();
      if (night > 0.5) u.dir.value.set(-0.86, 0.3, 0.12).normalize();
      u.night.value = night; u.stars.value = weather === "clear" || weather === "heat" ? night * 1.2 : 0; u.cover.value = { clear: 0.42, heat: 0.3, cloud: 0.86, mist: 0.9, rain: 1.0 }[weather] || 0.42;
      const lit = Math.max(0.12, Math.min(1.5, L.lamps * 1.05)); sheetM.emissiveIntensity = lit; pools.material.opacity = 0.4 * Math.max(0, lit - 0.25); pools.visible = lit > 0.3;
      WET.value = wet; roadM.roughness = 0.9 - 0.4 * wet; paveM.roughness = 0.92 - 0.35 * wet; roadM.color.setScalar(1 - 0.42 * wet); paveM.color.setScalar(1 - 0.3 * wet);
      if (mirrors) { mirrors[0].uniforms.k.value = 1.7 * lit; }
      veilM.color.copy(u.low.value).lerp(u.mid.value, 0.4); veilM.opacity = { mist: 0.34, rain: 0.2, heat: 0.12, cloud: 0.1 }[weather] || 0.075;
      streakM.uniforms.k.value = 1.6 * Math.min(1, lit) * wet; beam.visible = eyes.visible = night > 0.3 || weather === "rain" || weather === "mist"; quiet = hour < 6 ? 3 : 1;
      party.visible = air.visible && !!fest; xmas.visible = air.visible && !!december;
    }
  };
}
