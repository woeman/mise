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
const [out, err] = S.simplifyWithAttributes(idx, pos, 3, attr, 2, [1, 1], lock, want, Number(process.env.SIMPLIFY_ERROR || 0.008), []);
writeFileSync(process.argv[3], Buffer.from(out.buffer, out.byteOffset, out.byteLength));
console.error(`  simplified ${ni / 3} -> ${out.length / 3} tris (error ${err.toFixed(4)})`);
