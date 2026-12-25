/* Mise: Il Margine's drawn surfaces, made once in code: the marble floor, silk damask for the walls, the rugs and the runner, the lit onyx
   of the bar, the fire, and the soft pools of light and shadow. js/detail-margine.js lays them out. */
import * as THREE from "three";

let seed = 77; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; }; // the same room every time
function sheet(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// a vein wandering across a slab: a soft wide stroke under a thin sharp one
function vein(x, X, Y, w, h, colour, wide) {
  let px = X + rnd(0, w), py = Y + rnd(-0.1, 0.4) * h, a = rnd(0.5, 1.4); x.beginPath(); x.moveTo(px, py);
  for (let i = 0; i < 9; i++) { a += rnd(-0.6, 0.6); px += Math.cos(a) * w * 0.17; py += Math.sin(a) * h * 0.17; x.lineTo(px, py); }
  x.strokeStyle = colour; x.globalAlpha = 0.12; x.lineWidth = wide * 5; x.stroke(); x.globalAlpha = 0.2; x.lineWidth = wide * 2.2; x.stroke(); x.globalAlpha = 0.55; x.lineWidth = wide * 0.7; x.stroke(); x.globalAlpha = 1;
}
function slab(x, X, Y, w, h, base, blots, veins, n) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = base; x.fillRect(X, Y, w, h); x.lineJoin = "round";
  for (let i = 0; i < 7; i++) { const bx = X + rnd(0, w), by = Y + rnd(0, h), r = rnd(0.2, 0.55) * w, g = x.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, blots[i % blots.length]); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(X, Y, w, h); }
  for (let i = 0; i < n; i++) vein(x, X, Y, w, h, veins[i % veins.length], rnd(0.8, 2.4));
  x.restore();
}
// eight by eight tiles, cream Calacatta against green Verde Alpi, each its own slab, with a brass line between
export const floorTex = () => sheet(1024, 1024, (x, n) => {
  const q = n / 8;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) (i + j) % 2
    ? slab(x, i * q, j * q, q, q, ["#cdc2ae", "#d3c9b6", "#c7bba5"][(i * 3 + j) % 3], ["rgba(255,250,238,.4)", "rgba(150,130,105,.22)", "rgba(190,165,120,.2)"], ["#7d7568", "#a98d5c", "#8f877a"], 4)
    : slab(x, i * q, j * q, q, q, ["#1f352c", "#243c32", "#1a2e27"][(i + j * 3) % 3], ["rgba(70,110,90,.35)", "rgba(5,12,9,.5)", "rgba(110,140,115,.18)"], ["#8fb09a", "#c9d4c4", "#4f7a66"], 5);
  x.fillStyle = "#a8854a"; for (let i = 0; i <= 8; i++) { x.fillRect(i * q - 1, 0, 2, n); x.fillRect(0, i * q - 1, n, 2); }
}, true);

const leafAt = (x, X, Y, a, l, w) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.4, -w, l, 0); x.quadraticCurveTo(l * 0.4, w, 0, 0); x.fill(); x.restore(); };
// silk damask: a palmette in a pointed frame of leaves, half-dropped; one tile is 0.8 by 1.2 m
export const damaskTex = () => sheet(384, 576, (x, W, H) => {
  x.fillStyle = "#2c5a48"; x.fillRect(0, 0, W, H); for (let i = 0; i < H; i += 2) { x.fillStyle = `rgba(${i % 4 ? "255,255,255" : "0,0,0"},.025)`; x.fillRect(0, i, W, 1); }
  const motif = (cx, cy) => {
    for (const s of [-1, 1]) { // the frame, leaf by leaf, then scrolls
      for (let i = 0; i < 9; i++) { const t = i / 8, X = cx + s * Math.sin(t * Math.PI) * W * 0.235, Y = cy + (t - 0.5) * H * 0.47, a = Math.atan2(H * 0.47, s * Math.cos(t * Math.PI) * Math.PI * W * 0.235); x.fillStyle = i % 2 ? "#6f9068" : "#5c8463"; leafAt(x, X, Y, a - 0.5 * s, 34, 9); leafAt(x, X, Y, a + 0.7 * s, 24, 7); }
      x.strokeStyle = "#5c8463"; x.lineWidth = 4; x.beginPath(); x.arc(cx + s * 26, cy + 58, 15, 0, 5); x.stroke(); x.beginPath(); x.arc(cx + s * 22, cy - 72, 10, 1, 6); x.stroke();
    }
    x.fillStyle = "#86a072"; for (let i = -4; i <= 4; i++) leafAt(x, cx, cy + 26, -Math.PI / 2 + i * 0.34, 82 - Math.abs(i) * 9, 10); // the palmette
    x.fillStyle = "#b0a86c"; for (let i = -2; i <= 2; i++) leafAt(x, cx, cy + 22, -Math.PI / 2 + i * 0.34, 46 - Math.abs(i) * 6, 5);
    x.fillStyle = "#86a072"; for (let i = -2; i <= 2; i++) leafAt(x, cx, cy + 34, Math.PI / 2 + i * 0.4, 44 - Math.abs(i) * 8, 7);
    x.fillStyle = "#b0a86c"; x.beginPath(); x.arc(cx, cy + 29, 8, 0, 7); x.fill();
  };
  for (const [a, b] of [[0.5, 0.25], [0, 0.75], [1, 0.75], [0, -0.25], [1, -0.25], [0.5, 1.25]]) motif(a * W, b * H);
}, true);

/* one sheet for every rug: a square Persian carpet (0 to 768 px), the runner's repeat beside it, a round one is cut from the square */
const flower = (x, X, Y, r, a, cols) => { for (let i = 0; i < 6; i++) { x.fillStyle = cols[0]; leafAt(x, X, Y, a + i * Math.PI / 3, r, r * 0.42); } x.fillStyle = cols[1]; x.beginPath(); x.arc(X, Y, r * 0.32, 0, 7); x.fill(); x.fillStyle = cols[2]; x.beginPath(); x.arc(X, Y, r * 0.14, 0, 7); x.fill(); };
const IVORY = "#d6c6a2", GOLD = "#b08a48", WINE = "#5c1a24", ROSE = "#a4545a", NAVY = "#1d2a3c", SAGE = "#6b7d5c";
export const RUGS = { square: [0, 0, 0.75, 0.75], runner: [0.76, 0, 0.99, 0.75] };
export const rugTex = () => sheet(1024, 1024, (x, S) => {
  const n = 768, h = n / 2;
  const quarter = () => { // one corner, drawn four ways round
    x.fillStyle = NAVY; x.fillRect(0, 0, h, h); x.fillStyle = GOLD; x.fillRect(10, 10, h, h); x.fillStyle = IVORY; x.fillRect(15, 15, h, h); x.fillStyle = WINE; x.fillRect(34, 34, h, h);
    for (let i = 0; i < 24; i++) for (const [a, b] of [[24.5, 24 + i * 16], [24 + i * 16, 24.5]]) { x.fillStyle = i % 2 ? WINE : NAVY; x.fillRect(a - 4, b - 4, 8, 8); }
    for (let i = 0; i < 9; i++) { const p = 62 + i * 46; for (const v of [0, 1]) { const X = v ? 62 : p, Y = v ? p : 62; x.fillStyle = SAGE; leafAt(x, X, Y, (v ? 1.57 : 0) + 0.6, 30, 7); leafAt(x, X, Y, (v ? 1.57 : 0) - 0.6, 30, 7); flower(x, X, Y, i % 2 ? 15 : 19, 0.3, i % 2 ? [IVORY, ROSE, GOLD] : [GOLD, WINE, IVORY]); } }
    x.fillStyle = GOLD; x.fillRect(90, 90, h, h); x.fillStyle = NAVY; x.fillRect(94, 94, h, h); x.fillStyle = IVORY; x.fillRect(108, 108, h, h); x.fillStyle = "#c4b48e"; x.fillRect(112, 112, h, h);
    // the field: vines with flowers, and a quarter of a medallion in each corner
    x.lineWidth = 2.5; x.strokeStyle = SAGE; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(250 - i * 8, 250 + i * 6, 54 + i * 26, 2.2 + i * 0.5, 5.2 + i * 0.4); x.stroke(); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 26 + i * 7.6, X = 262 + Math.cos(a) * r, Y = 262 + Math.sin(a) * r; if (X < 128 || Y < 128 || X > h + 12 || Y > h + 12) continue; x.fillStyle = SAGE; leafAt(x, X, Y, a + 1, 24, 6); leafAt(x, X, Y, a + 2.6, 20, 5); flower(x, X, Y, 10 + (i % 3) * 4, a, [[WINE, GOLD, IVORY], [ROSE, IVORY, WINE], [NAVY, GOLD, IVORY]][i % 3]); }
    const lobes = (cx, cy, R, c1, c2) => { for (const [k, c] of [[1, GOLD], [0.95, c1], [0.7, GOLD], [0.67, c2]]) { x.fillStyle = c; x.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * Math.PI * 2, r = R * k * (1 + 0.09 * Math.cos(a * 12)); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); } };
    lobes(112, 112, 92, WINE, NAVY); x.fillStyle = "#5c1a24"; x.fillRect(94, 94, 14, h); x.fillRect(94, 94, h, 14); flower(x, 140, 140, 26, 0.3, [IVORY, ROSE, GOLD]);
    lobes(h, h, 158, WINE, NAVY); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; flower(x, h + Math.cos(a) * 128, h + Math.sin(a) * 128, 13, a, i % 2 ? [IVORY, ROSE, GOLD] : [GOLD, WINE, IVORY]); }
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? IVORY : ROSE; leafAt(x, h, h, i * Math.PI / 6, 92, 14); } flower(x, h, h, 44, 0, [GOLD, WINE, IVORY]);
  };
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.save(); x.translate(a ? n : 0, b ? n : 0); x.scale(a ? -1 : 1, b ? -1 : 1); x.beginPath(); x.rect(0, 0, h, h); x.clip(); quarter(); x.restore(); }
  const X = 778, w = S - 778 - 10; x.save(); x.beginPath(); x.rect(X, 0, w, n); x.clip(); // the runner, four repeats high
  x.fillStyle = NAVY; x.fillRect(X, 0, w, n); x.fillStyle = GOLD; x.fillRect(X + 10, 0, w - 20, n); x.fillStyle = WINE; x.fillRect(X + 15, 0, w - 30, n); x.fillStyle = GOLD; x.fillRect(X + 44, 0, 3, n); x.fillRect(X + w - 47, 0, 3, n); x.fillStyle = "#6d202b"; x.fillRect(X + 47, 0, w - 94, n);
  for (let i = 0; i < 16; i++) for (const d of [30, w - 30]) flower(x, X + d, i * 48 + 24, 11, 0.2, i % 2 ? [IVORY, ROSE, GOLD] : [GOLD, NAVY, IVORY]);
  for (let i = 0; i < 4; i++) { const Y = i * 192 + 96; x.fillStyle = GOLD; for (const a of [0, 1.57, 3.14, 4.71]) leafAt(x, X + w / 2, Y, a, 74, 12); x.fillStyle = SAGE; for (const a of [0.78, 2.35, 3.92, 5.5]) leafAt(x, X + w / 2, Y, a, 58, 9); flower(x, X + w / 2, Y, 34, 0, [IVORY, ROSE, GOLD]); flower(x, X + w / 2, Y + 96, 18, 0.5, [GOLD, NAVY, IVORY]); }
  x.restore();
  for (let i = 0; i < S; i += 3) { x.fillStyle = "rgba(0,0,0,.07)"; x.fillRect(0, i, S, 1); } // the weave
});

// onyx lit from behind: honey bands and pale clouds
export const onyxTex = () => sheet(1024, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#b9732c"); g.addColorStop(0.45, "#e2a350"); g.addColorStop(1, "#a45c20"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const X = rnd(0, w), Y = rnd(0, h), r = rnd(40, 150), q = x.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, i % 3 ? "rgba(255,220,150,.3)" : "rgba(120,56,16,.35)"); q.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = q; x.fillRect(X - r, Y - r, r * 2, r * 2); }
  x.lineJoin = "round"; for (let i = 0; i < 40; i++) { x.strokeStyle = ["#7a3a10", "#fff0c8", "#c07a30", "#5a2a0c"][i % 4]; x.globalAlpha = rnd(0.12, 0.4); x.lineWidth = rnd(1, 6); let Y = rnd(-40, h + 40); x.beginPath(); x.moveTo(-10, Y); for (let X = 0; X <= w; X += 40) { Y += rnd(-13, 14); x.lineTo(X, Y); } x.stroke(); } x.globalAlpha = 1;
});
// tongues of flame on a clear ground
export const fireTex = () => sheet(128, 128, (x, n) => {
  for (const [c, k] of [["rgba(255,90,20,.5)", 1], ["rgba(255,150,40,.75)", 0.72], ["rgba(255,225,130,.95)", 0.42]]) for (let i = 0; i < 6; i++) { const X = n * (0.18 + 0.64 * i / 5), H = n * k * (0.55 + 0.4 * Math.sin(i * 2.1 + 1)), w = 15 * (0.6 + k * 0.5); x.fillStyle = c; x.beginPath(); x.moveTo(X - w, n); x.quadraticCurveTo(X - w, n - H * 0.45, X + 4, n - H); x.quadraticCurveTo(X + w, n - H * 0.4, X + w, n); x.fill(); }
});
export const softTex = () => sheet(64, 64, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, n, n); });
