// Builds art/props/props.glb: the 3D cameras' kitchen props, from Poly Haven's CC0 models, small enough for a phone.
// Each model is thinned to a few hundred triangles and all of them share one texture sheet, so the room draws them in one go.
//   1. node scripts/build-props.mjs --list            prints the model ids; download each one's 1k glTF into <dir>/<id>/
//   2. NODE_PATH=<folder with the packages below>/node_modules node scripts/build-props.mjs <dir>
// Add --kitchen to either step for the second set, art/props/kitchen.glb: the kitchens' and cellars' own props.
// Packages: @gltf-transform/core, @gltf-transform/extensions, @gltf-transform/functions, meshoptimizer, sharp.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

// id: triangles to aim for
const KITCHEN = process.argv.includes("--kitchen"); if (KITCHEN) process.argv.splice(process.argv.indexOf("--kitchen"), 1);
const ITEMS = KITCHEN ? {
  wine_barrel_01: 760, wooden_crate_02: 420, oil_tin: 260, wooden_bucket_01: 420, korean_fire_extinguisher_01: 420, croissant: 260,
  wooden_lantern_01: 560, plastic_crate_02: 700, sweet_potato: 120, food_ginger_01: 160, wicker_basket_02: 900, brass_goblets: 700
} : {
  lemon: 120, yellow_onion: 200, food_apple_01: 160, food_lime_01: 120, food_pomegranate_01: 180, hamburger_buns: 420,
  wooden_cutting_board: 140, wooden_bowl_01: 360, wooden_bowl_02: 260, wooden_spoon: 160, wooden_crate_01: 520,
  brass_pan_01: 420, brass_pot_01: 460, brass_pot_02: 460, pot_enamel_01: 560, jug_01: 420, metal_jug: 420,
  ceramic_vase_03: 260, carrot_cake: 700, strawberry_chocolate_cake: 800
};
const ids = Object.keys(ITEMS);
if (process.argv[2] === "--list") { console.log(ids.join("\n")); process.exit(0); }

const require = createRequire(import.meta.url);
const { NodeIO, Document } = require("@gltf-transform/core");
const { EXTTextureWebP, KHRMeshQuantization } = require("@gltf-transform/extensions");
const { weld, simplify, flatten, join, dequantize, quantize } = require("@gltf-transform/functions");
const { MeshoptSimplifier } = require("meshoptimizer");
const sharp = require("sharp");

const dir = process.argv[2], out = path.join(path.dirname(fileURLToPath(import.meta.url)), "../art/props/" + (KITCHEN ? "kitchen.glb" : "props.glb"));
const COLS = KITCHEN ? 4 : 5, ROWS = KITCHEN ? 3 : 4, CELL = 256, OCELL = 128, PAD = 0.02; // the sheet: 5 by 4 cells, or 4 by 3
await MeshoptSimplifier.ready;
const io = new NodeIO(), doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
const colour = [], orm = [];
const mat = doc.createMaterial("props").setRoughnessFactor(1).setMetallicFactor(1);

for (const [i, id] of ids.entries()) {
  const src = await io.read(path.join(dir, id, id + ".gltf")), root = src.getRoot();
  await src.transform(dequantize(), flatten(), join({ keepNamed: false }), weld());
  const count = () => root.listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  const before = count();
  await src.transform(simplify({ simplifier: MeshoptSimplifier, ratio: ITEMS[id] / before, error: 0.03 }));
  // UVs into this model's cell of the sheet, a little inside its edges so neighbours don't bleed in
  const cx = i % COLS, cy = Math.floor(i / COLS), pos = [], nor = [], uv = [], idx = [];
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const t = node.getWorldTranslation();
    for (const p of mesh.listPrimitives()) {
      const P = p.getAttribute("POSITION"), N = p.getAttribute("NORMAL"), U = p.getAttribute("TEXCOORD_0"), I = p.getIndices(), base = pos.length / 3, map = new Map(), v = [];
      for (const k of I.getArray()) {
        if (!map.has(k)) {
          map.set(k, map.size); P.getElement(k, v); pos.push(v[0] + t[0], v[1] + t[1], v[2] + t[2]); N.getElement(k, v); nor.push(v[0], v[1], v[2]); U.getElement(k, v);
          const w = v.slice(0, 2).map(q => PAD + (1 - 2 * PAD) * Math.min(1, Math.max(0, q >= 0 && q <= 1 ? q : q - Math.floor(q))));
          uv.push((cx + w[0]) / COLS, (cy + w[1]) / ROWS);
        }
        idx.push(base + map.get(k));
      }
    }
  }
  const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc("SCALAR", new Uint16Array(idx)))
    .setAttribute("POSITION", acc("VEC3", new Float32Array(pos))).setAttribute("NORMAL", acc("VEC3", new Float32Array(nor))).setAttribute("TEXCOORD_0", acc("VEC2", new Float32Array(uv)));
  scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)));
  console.log(id, before, "->", idx.length / 3, "triangles,", pos.length / 3, "vertices");

  // colour with the shadows in its creases baked in; roughness and metal from the model's packed map
  const m = root.listMaterials()[0], inner = n => Math.round(n * (1 - 2 * PAD)), edge = n => Math.ceil(n * PAD);
  const fit = async (tex, n) => sharp(await sharp(tex.getImage()).removeAlpha().resize(inner(n), inner(n)).png().toBuffer())
    .extend({ top: edge(n), left: edge(n), bottom: n - inner(n) - edge(n), right: n - inner(n) - edge(n), extendWith: "copy" }).raw().toBuffer();
  const c = await fit(m.getBaseColorTexture(), CELL), R = m.getMetallicRoughnessTexture(), ao = m.getOcclusionTexture() || null;
  if (ao) { const a = await fit(ao, CELL); for (let k = 0; k < c.length; k += 3) { const s = 0.45 + 0.55 * a[k] / 255; c[k] *= s; c[k + 1] *= s; c[k + 2] *= s; } }
  const o = R ? await fit(R, OCELL) : Buffer.alloc(OCELL * OCELL * 3, 0);
  for (let k = 0; k < o.length; k += 3) { o[k] = 255; if (!R) o[k + 1] = 140; else if (!ao) o[k + 2] = 0; }
  colour.push({ input: c, raw: { width: CELL, height: CELL, channels: 3 }, left: cx * CELL, top: cy * CELL });
  orm.push({ input: o, raw: { width: OCELL, height: OCELL, channels: 3 }, left: cx * OCELL, top: cy * OCELL });
}
const sheet = (cell, parts, q) => sharp({ create: { width: COLS * cell, height: ROWS * cell, channels: 3, background: "#000" } }).composite(parts).webp({ quality: q }).toBuffer();
doc.createExtension(EXTTextureWebP).setRequired(true);
mat.setBaseColorTexture(doc.createTexture("colour").setMimeType("image/webp").setImage(await sheet(CELL, colour, 80)));
mat.setMetallicRoughnessTexture(doc.createTexture("orm").setMimeType("image/webp").setImage(await sheet(OCELL, orm, 70)));
await doc.transform(quantize({ quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 14 })); // js/props3d.js turns these back into floats
await io.registerExtensions([EXTTextureWebP, KHRMeshQuantization]).write(out, doc);
console.log("wrote", out);
