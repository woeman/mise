// Thin a person's mesh for phones with meshoptimizer's simplifier (used by build-people.py).
// node scripts/simplify.mjs in.bin out.bin  (in: u32 nv, u32 ni, f32 pos[nv*3], f32 uv[nv*2], u8 lock[nv], f32 target, u32 idx[ni])
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(process.env.MESHOPT ? process.env.MESHOPT + "/" : import.meta.url);
const { MeshoptSimplifier: S } = await import(require.resolve("meshoptimizer"));
await S.ready; S.useExperimentalFeatures = true;
const b = readFileSync(process.argv[2]), dv = new DataView(b.buffer, b.byteOffset);
const nv = dv.getUint32(0, true), ni = dv.getUint32(4, true);
let o = 8;
const pos = new Float32Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + nv * 12)); o += nv * 12;
const attr = new Float32Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + nv * 8)); o += nv * 8;
const lock = new Uint8Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + nv)); o += nv; o += (4 - o % 4) % 4;
const target = dv.getFloat32(o, true); o += 4;
const idx = new Uint32Array(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + ni * 4));
const want = Math.floor(ni * target / 3) * 3;
const loose = process.env.SIMPLIFY_LOOSE === "1"; // the thinnest version keeps the outline only: loose layers of cloth and hair merge
const slip = Number(process.env.SIMPLIFY_ERROR || 0.008), near = S.simplifyWithAttributes(idx, pos, 3, attr, 2, [1, 1], lock, want, slip, []);
// merge every vertex in a cube of the given size into the one nearest their middle, and drop the triangles that collapse
function cluster(size) {
  const cells = new Map(), used = new Set(idx), to = new Uint32Array(nv), key = v => [0, 1, 2].map(k => Math.floor(pos[v * 3 + k] / size)).join();
  for (const v of used) { const k = key(v); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(v); }
  for (const list of cells.values()) {
    const mid = [0, 1, 2].map(k => list.reduce((a, v) => a + pos[v * 3 + k], 0) / list.length), far = v => Math.hypot(...mid.map((m, k) => m - pos[v * 3 + k]));
    const best = list.reduce((a, v) => far(v) < far(a) ? v : a); for (const v of list) to[v] = best;
  }
  const got = [], seen = new Set();
  for (let i = 0; i < ni; i += 3) { const t = [to[idx[i]], to[idx[i + 1]], to[idx[i + 2]]], k = t.slice().sort().join(); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2] && !seen.has(k)) { seen.add(k); got.push(...t); } }
  return Uint32Array.from(got);
}
let [out, err] = near;
if (loose && out.length > want * 1.3) { let lo = 0.004, hi = 0.2; for (let i = 0; i < 12; i++) { err = (lo + hi) / 2; out = cluster(err); if (out.length > want) lo = err; else hi = err; } out = cluster(err = hi); }
writeFileSync(process.argv[3], Buffer.from(out.buffer, out.byteOffset, out.byteLength));
console.error(`  simplified ${ni / 3} -> ${out.length / 3} tris (error ${err.toFixed(4)})`);
