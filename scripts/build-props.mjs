// Builds art/props/props.glb (the 3D cameras' counter props), art/props/kitchen.glb (the kitchens and cellars) and art/props/margine.glb (Il Margine's furniture and ornaments),
// from Poly Haven's CC0 models, small enough for a phone.
// Each model is thinned to a few hundred triangles and all of them share one texture sheet, so the room draws them in one go.
//   1. node scripts/build-props.mjs --list [margine|kitchen]  prints the model ids; download each one's 1k glTF into <dir>/<id>/
//   2. NODE_PATH=<folder with the packages below>/node_modules node scripts/build-props.mjs <dir> [margine|kitchen]
// Packages: @gltf-transform/core, @gltf-transform/extensions, @gltf-transform/functions, meshoptimizer, sharp.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

// id: triangles to aim for, or [triangles, the one material to keep, the one node to keep] for a model made of several
const SETS = { props: {
  lemon: 120, yellow_onion: 200, food_apple_01: 160, food_lime_01: 120, food_pomegranate_01: 180, hamburger_buns: 420,
  wooden_cutting_board: 140, wooden_bowl_01: 360, wooden_bowl_02: 260, wooden_spoon: 160, wooden_crate_01: 520,
  brass_pan_01: 420, brass_pot_01: 460, brass_pot_02: 460, pot_enamel_01: 560, jug_01: 420, metal_jug: 420,
  ceramic_vase_03: 260, carrot_cake: 700, strawberry_chocolate_cake: 800
}, margine: {
  marble_bust_01: 900, vintage_grandfather_clock_01: [900, "vintage_grandfather_clock_01"], ornate_mirror_01: 800, fancy_picture_frame_01: [400, "fancy_picture_frame_01"],
  antique_ceramic_vase_01: 380, brass_vase_02: 380, brass_vase_04: 220, ClassicConsole_01: 900, GothicCommode_01: 900, Sofa_01: 800, ArmChair_01: 800,
  mantel_clock_01: [600, "mantel_clock_01"], horse_statue_01: [500, "horse_statue_01"], side_table_tall_01: 420, dining_chair_02: 640
}, kitchen: { // the kitchens' and cellars' own
  wine_barrel_01: 760, wooden_crate_02: 420, oil_tin: 260, wooden_bucket_01: 420, korean_fire_extinguisher_01: 420, croissant: 260,
  wooden_lantern_01: 560, plastic_crate_02: 700, sweet_potato: 120, food_ginger_01: 160, wicker_basket_02: 900, brass_goblets: 700
} };
// recoloured: the chair's leather as velvet (its light and shade over one colour, the black legs left alone), and the mirror's white glass
// darkened, so it reflects a dim room and not a bright studio
const mix = (a, b, t) => a + (b - a) * t, ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const DYE = {
  dining_chair_02: (r, g, b) => { const l = (r + g + b) / 3 / 62, t = ramp(r - b, 5, 11), k = 0.35 + 0.65 * Math.min(1.2, l); return [172, 44, 62].map((v, i) => mix([r, g, b][i], v * k, t)); },
  ornate_mirror_01: (r, g, b) => { const t = 1 - ramp(Math.max(r, g, b) - Math.min(r, g, b), 14, 30); return [62, 74, 66].map((v, i) => mix([r, g, b][i], v, t)); }
};
const SET = process.argv[3] || "props", ITEMS = SETS[SET], ids = Object.keys(ITEMS);
if (process.argv[2] === "--list") { console.log(ids.join("\n")); process.exit(0); }

const require = createRequire(import.meta.url);
const { NodeIO, Document } = require("@gltf-transform/core");
const { EXTTextureWebP, KHRMeshQuantization } = require("@gltf-transform/extensions");
const { weld, simplify, flatten, join, dequantize, quantize } = require("@gltf-transform/functions");
const { MeshoptSimplifier } = require("meshoptimizer");
const sharp = require("sharp");

const dir = process.argv[2], out = path.join(path.dirname(fileURLToPath(import.meta.url)), "../art/props/" + SET + ".glb");
const COLS = 5, ROWS = Math.ceil(ids.length / 5), CELL = 256, OCELL = 128, PAD = 0.02; // the sheet: 5 cells across
await MeshoptSimplifier.ready;
const io = new NodeIO(), doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
const colour = [], orm = [];
const mat = doc.createMaterial("props").setRoughnessFactor(1).setMetallicFactor(1);

for (const [i, id] of ids.entries()) {
  const src = await io.read(path.join(dir, id, id + ".gltf")), root = src.getRoot(), [aim, only, node] = [ITEMS[id]].flat();
  if (only) for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) if (p.getMaterial().getName() !== only) p.dispose();
  if (node) for (const n of root.listNodes()) if (n.getName() !== node) n.dispose();
  await src.transform(dequantize(), flatten(), join({ keepNamed: false }), weld());
  const count = () => root.listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  const before = count();
  await src.transform(simplify({ simplifier: MeshoptSimplifier, ratio: aim / before, error: 0.03 }));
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
  const m = root.listMaterials().find(x => !only || x.getName() === only), inner = n => Math.round(n * (1 - 2 * PAD)), edge = n => Math.ceil(n * PAD);
  const fit = async (tex, n) => sharp(await sharp(tex.getImage()).removeAlpha().resize(inner(n), inner(n)).png().toBuffer())
    .extend({ top: edge(n), left: edge(n), bottom: n - inner(n) - edge(n), right: n - inner(n) - edge(n), extendWith: "copy" }).raw().toBuffer();
  const c = await fit(m.getBaseColorTexture(), CELL), R = m.getMetallicRoughnessTexture(), ao = m.getOcclusionTexture() || null;
  if (ao) { const a = await fit(ao, CELL); for (let k = 0; k < c.length; k += 3) { const s = 0.45 + 0.55 * a[k] / 255; c[k] *= s; c[k + 1] *= s; c[k + 2] *= s; } }
  if (DYE[id]) for (let k = 0; k < c.length; k += 3) c.set(DYE[id](c[k], c[k + 1], c[k + 2]).map(v => Math.min(255, Math.round(v))), k);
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
