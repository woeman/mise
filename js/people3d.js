/* Mise: the people in the 3D cameras, and what they do. js/room3d.js decides who is in the room and where they walk; this file dresses
   them and moves them:
     CAST, load(cast)     the figures in art/people (built by scripts/build-people.py), by job and by restaurant
     dress(p)             puts a real figure in place of the drawn one, in its own colours
     seated, walk, stand, chef, bartender, pianist, smoker, visit   one pose a frame for each kind of moment
     tables(list, t)      the talk at each table: who is speaking, who laughs, when they raise a glass
     begin(), end()       the things in people's hands, drawn as a handful of instanced meshes
   A pose is a set of goal rotations; the bones ease towards them, so one action always melts into the next. Hands find what they
   reach for (a glass, a plate, a pan) with a two-bone arm solver. People are drawn thin from far away and in full close up. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import * as PROPS from "./props3d.js";

const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], chance = p => Math.random() < p;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// rises from 0 to 1 between a and b, falls back between c and d
const hump = (a, b, c, d, x) => ease(a, b, x) * (1 - ease(c, d, x));
const V3 = THREE.Vector3, QT = THREE.Quaternion;

/* ---------- who there is ---------- */
export const CAST = {
  "guest-pizza": ["p-m1", "p-m2", "p-m3", "p-m4", "p-m5", "p-m6", "p-m7", "p-f1", "p-f2", "p-f3", "p-f4", "p-f5", "p-f6", "p-f7"],
  "guest-fine": ["m-m1", "m-m2", "m-m3", "m-m4", "m-m5", "m-m6", "m-m7", "m-f1", "m-f2", "m-f3", "m-f4", "m-f5", "m-f6", "m-f7"],
  waiter: ["waiter-f1", "waiter-m1", "waiter-m2", "waiter-f2"], butler: ["butler-m1", "butler-f1", "butler-m2"],
  "chef-pizza": ["pizzaiolo", "cook-f", "cook-m"], "chef-fine": ["chef-m1", "chef-f1", "chef-m2"],
  barman: ["barman"], barfine: ["barfine"], pianist: ["pianist"], blake: ["blake"]
};
const LOADED = 10; // of the fourteen guests a restaurant has, each visit loads ten, so the crowd changes from night to night
const models = {}, bags = {}, counts = {};
/* the colours that change from guest to guest: the sheet marks a top with alpha and the hair by where it is (scripts/build-people.py) */
const RECOLOUR = `#include <map_fragment>
  { vec2 q = vMapUv * 512.0; if (q.x < 256.0 && q.y < 256.0) diffuseColor.rgb *= uSkin;
    else if (q.x > 256.0 && q.y < 256.0) { if (uTop.r >= 0.0) diffuseColor.rgb = mix(sampledDiffuseColor.rgb * uTop * 1.15, sampledDiffuseColor.rgb, smoothstep(0.72, 0.98, sampledDiffuseColor.a)); }
    else if (uHair.r >= 0.0 && ((q.x < 256.0 && q.y > 256.0) || (q.x > 384.0 && q.x < 416.0 && q.y > 480.0))) diffuseColor.rgb = sampledDiffuseColor.rgb * uHair * 1.25; }`;
function clothes(base, ex) {
  const m = base.clone(), of = l => l ? new THREE.Color(pick(l)) : new THREE.Color(-1, 0, 0), U = { uTop: { value: of(ex.tops) }, uHair: { value: of(ex.hairs) }, uSkin: { value: rand(0.9, 1.06) } };
  if (ex.tops) U.uTop.value.offsetHSL(rand(-0.015, 0.015), 0, rand(-0.02, 0.03));
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.fragmentShader = "uniform vec3 uTop, uHair; uniform float uSkin;\n" + s.fragmentShader.replace("#include <map_fragment>", RECOLOUR); };
  m.customProgramCacheKey = () => "mise-person"; return m; // one program for everyone
}
export async function load(cast) {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  let ids = CAST[cast]; if (cast.startsWith("guest")) ids = ids.slice().sort(() => Math.random() - 0.5).slice(0, LOADED);
  await Promise.allSettled(ids.map(id => L.loadAsync(new URL("../art/people/" + id + ".glb", import.meta.url).href).then(g => {
    g.scene.updateMatrixWorld(true);
    models[id] = { scene: g.scene, ex: g.parser.json.extras || {}, hipH: g.scene.getObjectByName("thigh_L").getWorldPosition(new V3()).y };
  })));
  return ids.some(id => models[id]);
}
// staff come in the order of the list, so each is one person; guests are dealt like cards, so a table rarely seats the same face twice
function deal(cast) {
  const all = CAST[cast].filter(id => models[id]); if (!all.length) return null;
  if (!cast.startsWith("guest")) { counts[cast] = (counts[cast] || 0) + 1; return all[(counts[cast] - 1) % all.length]; }
  if (!bags[cast] || !bags[cast].length) bags[cast] = all.sort(() => Math.random() - 0.5);
  return bags[cast].pop();
}

/* ---------- dressing: the figure, its bones and its rest lengths ---------- */
const NAMES = ["hips", "spine", "chest", "neck", "head", "upperarm_L", "forearm_L", "hand_L", "upperarm_R", "forearm_R", "hand_R", "thigh_L", "shin_L", "thigh_R", "shin_R"];
const HIP = 0, SP = 1, CH = 2, NK = 3, HD = 4, ARM = [5, 8], TL = 11, SL = 12, TR = 13, SR = 14; // ARM[0] is the left, on +x; ARM[1] the right
const SPHERE = new THREE.Sphere(new V3(0, 0.9, 0), 1.5), PALM = 0.085;
export function dress(p) {
  const id = deal(p.cast); if (!id) return false;
  const src = models[id], m = cloneSkinned(src.scene), bone = {}, meshes = {};
  m.traverse(o => { if (o.isBone) bone[o.name] = o; if (o.isSkinnedMesh) { o.castShadow = true; o.boundingSphere = SPHERE; meshes[o.name] = o; } }); // a roomy sphere, so people out of shot aren't drawn
  const mat = clothes(meshes.person.material, src.ex); meshes.person.material = meshes.far.material = meshes.tiny.material = mat; meshes.person.visible = meshes.far.visible = false;
  const held = p.armR.children.slice(); held.forEach(h => h.removeFromParent()); // a cigarette in the drawn hand moves to the real one
  p.drawn.forEach(o => { o.removeFromParent(); o.traverse(x => { if (x.isMesh) x.geometry.dispose(); }); });
  const B = NAMES.map(n => bone[n]), s = p.kind === "guest" ? rand(0.95, 1.05) : rand(0.99, 1.04);
  Object.assign(p, { drawn: [], real: true, id, model: m, near: meshes.person, far: meshes.far, tiny: meshes.tiny, mat, skirt: null, scale: s, hipH: src.hipH * s, B, G: B.map(() => new QT()),
    body: bone.spine, hip: bone.hips, legL: bone.thigh_L, legR: bone.thigh_R, kneeL: bone.shin_L, kneeR: bone.shin_R, armL: bone.upperarm_L, armR: bone.upperarm_R, elbowL: bone.forearm_L, elbowR: bone.forearm_R,
    rest: Math.floor(rand(0, 5)), k: rand(0, 6.3), next: 0, act: null, gaze: new V3(0, 1.4, 2), gazeAt: null });
  p.g.add(m); p.g.scale.setScalar(s); if (p.tray) p.tray.position.set(0, 1.09, 0.4);
  held.forEach((h, i) => { h.position.set(0.02, -0.1, 0.03 + i * 0.045); bone.hand_R.add(h); });
  return true;
}
export function undress(p) { p.model.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); p.mat.dispose(); release(p); }

/* ---------- the pose solver: everything below works in the person's own space (x to their left, z ahead, feet at 0) ---------- */
const E = new THREE.Euler(), q0 = new QT(), q1 = new QT(), q2 = new QT(), q3 = new QT(), qa = new QT(), qb = new QT(), qi = new QT();
const v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), pc = new V3(), S = new V3(), D = new V3(), EL = new V3(), T = new V3(), T2 = new V3(), W = new V3(), W2 = new V3(), M4 = new THREE.Matrix4(), ONE = new V3(1, 1, 1);
const turn = (q, x, y = 0, z = 0) => q.setFromEuler(E.set(x, y, z));
const UP = new V3(0, 1, 0), FWD = new V3(0, 0, 1);
function clear(p) { for (const g of p.G) g.identity(); }
// where the chest is, from the goal rotations: fills pc (its place) and q2 (its turn)
function trunk(p, R = p.G) {
  const B = p.B; q0.copy(R === p.G ? R[HIP] : B[HIP].quaternion); q1.copy(q0).multiply(R === p.G ? R[SP] : B[SP].quaternion); q2.copy(q1).multiply(R === p.G ? R[CH] : B[CH].quaternion);
  pc.copy(B[SP].position).applyQuaternion(q0).add(B[HIP].position).add(v0.copy(B[CH].position).applyQuaternion(q1));
}
// put a palm at a point: side 0 left, 1 right; w blends from the pose already set; out swings the elbow away from the body
function reach(p, side, x, y, z, w = 1, out = 0.5) {
  if (w <= 0.001) return;
  const i = ARM[side], B = p.B, u = B[i + 1].position, f = B[i + 2].position, a = u.length(), b = f.length() + PALM, sx = side ? -1 : 1;
  trunk(p); S.copy(B[i].position).applyQuaternion(q2).add(pc);
  D.set(x, y, z).sub(S); const L = clamp(D.length(), 0.16, (a + b) * 0.995); D.normalize();
  const c = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1);
  v1.set(out * sx, -1, -0.3); v1.addScaledVector(D, -v1.dot(D)).normalize();
  EL.copy(D).multiplyScalar(a * c).addScaledVector(v1, a * Math.sqrt(1 - c * c)); // the elbow, from the shoulder
  v2.copy(u).normalize().applyQuaternion(q2); qa.setFromUnitVectors(v2, v3.copy(EL).normalize()).multiply(q2);
  v4.copy(D).multiplyScalar(L).sub(EL).normalize(); v2.copy(f).normalize().applyQuaternion(qa); qb.setFromUnitVectors(v2, v4).multiply(qa);
  p.G[i].slerp(q3.copy(qi.copy(q2).invert()).multiply(qa), w); p.G[i + 1].slerp(q3.copy(qi.copy(qa).invert()).multiply(qb), w); p.G[i + 2].slerp(qi.identity(), w);
}
// ease the bones to the goals; legs can snap when walking
function settle(p, dt, rate = 9, legs = rate) { const k = 1 - Math.exp(-dt * rate), l = 1 - Math.exp(-dt * legs); for (let i = 0; i < 15; i++) p.B[i].quaternion.slerp(p.G[i], i >= TL ? l : k); }
const palmQ = new QT();
// where a palm really is this frame, in the world; palmQ keeps the hand's turn
function palm(p, side, out) {
  const i = ARM[side], B = p.B; trunk(p, null); S.copy(B[i].position).applyQuaternion(q2).add(pc);
  qa.copy(q2).multiply(B[i].quaternion); S.add(v0.copy(B[i + 1].position).applyQuaternion(qa)); qa.multiply(B[i + 1].quaternion); S.add(v0.copy(B[i + 2].position).applyQuaternion(qa)); qa.multiply(B[i + 2].quaternion);
  out.set(side ? 0.028 : -0.028, -PALM, 0.012).applyQuaternion(qa).add(S).multiplyScalar(p.scale).applyQuaternion(p.g.quaternion).add(p.g.position); palmQ.copy(p.g.quaternion).multiply(qa); return out;
}
const local = (p, w, out) => out.copy(w).sub(p.g.position).applyQuaternion(qi.copy(p.g.quaternion).invert()).divideScalar(p.scale);
const world = (p, x, y, z, out) => out.set(x, y, z).multiplyScalar(p.scale).applyQuaternion(p.g.quaternion).add(p.g.position);
const eyes = (p, out) => out.set(p.g.position.x, p.g.position.y + (p.real ? 1.52 * p.scale : 1.6), p.g.position.z);
// turn the head (and a little of the chest) to a point in the world
function look(p, dt, w = 1, nod = 0) {
  const k = 1 - Math.exp(-dt * 4); if (p.gazeAt) { eyes(p.gazeAt, W); p.gaze.lerp(W, k); }
  local(p, p.gaze, v1); const y = clamp(Math.atan2(v1.x, Math.max(0.05, v1.z)), -1.15, 1.15) * w, x = clamp(Math.atan2(1.5 - v1.y, Math.hypot(v1.x, v1.z)), -0.35, 0.75) * w;
  p.G[CH].multiply(turn(q3, 0, y * 0.16)); p.G[NK].multiply(turn(q3, x * 0.35 + nod * 0.4, y * 0.34)); p.G[HD].multiply(turn(q3, x * 0.5 + nod * 0.6, y * 0.46));
}
const gazeTo = (p, x, y, z, dt, r = 4) => { p.gazeAt = null; p.gaze.lerp(world(p, x, y, z, W), 1 - Math.exp(-dt * r)); };

/* ---------- things in hands: one instanced mesh a kind, filled afresh each frame ---------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };
const box = (w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), hex);
const cyl = (a, b, h, x, y, z, hex, n = 10) => paint(new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z), hex);
const lathe = (pts, hex) => paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 10), hex);
const lines = (n, w, x, y0, dy, z, hex) => Array.from({ length: n }, (_, i) => box(w * (i % 3 === 2 ? 0.6 : 1), 0.004, 0.001, x, y0 - i * dy, z, hex));
const SHAPES = {
  menu: () => [box(0.15, 0.235, 0.004, -0.074, 0, 0, 0x5a1a22, 0, 0.22), box(0.15, 0.235, 0.004, 0.074, 0, 0, 0x5a1a22, 0, -0.22), box(0.135, 0.215, 0.002, -0.072, 0, 0.004, 0xf4ecd8, 0, 0.22), box(0.135, 0.215, 0.002, 0.072, 0, 0.004, 0xf4ecd8, 0, -0.22), box(0.07, 0.05, 0.002, -0.074, 0.02, -0.02, 0xc9a24a, 0, 0.22)],
  phone: () => [box(0.072, 0.15, 0.008, 0, 0, 0, 0x15161a), box(0.064, 0.138, 0.002, 0, 0, 0.005, 0x9fc4e8)],
  pad: () => [box(0.09, 0.14, 0.012, 0, 0, 0, 0x1b1b1f), box(0.084, 0.13, 0.003, 0, 0, 0.0075, 0xfbf8ee), ...lines(6, 0.06, -0.004, 0.045, 0.016, 0.0095, 0x6a6a74)],
  pen: () => [cyl(0.004, 0.004, 0.13, 0, 0.03, 0, 0x20242c, 6), cyl(0.0045, 0.0045, 0.02, 0, 0.085, 0, 0xc9a24a, 6)],
  red: () => [lathe([[0.001, 0], [0.037, 0.002], [0.038, 0.19], [0.03, 0.215], [0.0145, 0.24]], 0x1c2a17), lathe([[0.0385, 0.05], [0.0385, 0.13]], 0xefe6cf), cyl(0.0145, 0.0145, 0.06, 0, 0.27, 0, 0x6d1522)],
  jug: () => [lathe([[0.001, 0], [0.045, 0.002], [0.05, 0.09], [0.034, 0.17], [0.042, 0.2], [0.036, 0.2], [0.028, 0.17]], 0xbfd3d8), box(0.012, 0.1, 0.012, -0.064, 0.12, 0, 0xbfd3d8)],
  stream: () => [cyl(0.0025, 0.0018, 1, 0, -0.5, 0, 0x6a0f20, 5)],
  shaker: () => [lathe([[0.001, -0.1], [0.036, -0.1], [0.046, 0.03], [0.044, 0.05], [0.028, 0.1], [0.02, 0.13], [0.001, 0.132]], 0xd6d9dc)],
  cloth: () => [box(0.15, 0.012, 0.11, 0, 0, 0, 0xf2eee4, 0, 0.2), box(0.11, 0.02, 0.09, 0.02, 0.008, 0.01, 0xe6e0d2, 0.1, 0.7), box(0.012, 0.004, 0.1, -0.05, 0.008, 0, 0xa82a28, 0, 0.2)],
  stack: () => [0, 1, 2].flatMap(i => [lathe([[0.001, i * 0.022], [0.09, i * 0.022], [0.15, 0.018 + i * 0.022], [0.148, 0.021 + i * 0.022], [0.09, 0.004 + i * 0.022], [0.001, 0.004 + i * 0.022]], 0xf6f1e8)]).concat([box(0.012, 0.004, 0.19, 0.03, 0.055, 0, 0xcfd2d4, 0, 0.5), box(0.012, 0.004, 0.19, -0.02, 0.058, 0.01, 0xcfd2d4, 0, -0.3), cyl(0.03, 0.04, 0.012, -0.04, 0.058, -0.04, 0x9a4a28, 7)]),
  knife: () => [box(0.004, 0.045, 0.19, 0, 0, 0.13, 0xdfe3e6), box(0.018, 0.026, 0.11, 0, 0.012, -0.02, 0x1c1714)],
  spoon: () => [cyl(0.006, 0.007, 0.26, 0, -0.09, 0, 0xb98a52, 6), paint(new THREE.SphereGeometry(0.03, 8, 5).scale(1, 1.3, 0.45).translate(0, -0.23, 0), 0xb98a52)],
  goblet: () => [lathe([[0.034, 0.001], [0.004, 0.007], [0.004, 0.092], [0.034, 0.115], [0.04, 0.15], [0.031, 0.2]], 0xe4edf0)],
  card: () => [box(0.075, 0.03, 0.15, 0, 0, 0, 0x23262c, 0.2), box(0.06, 0.004, 0.05, 0, 0.018, -0.03, 0x9fd0c0, 0.2)]
};
const heldM = std(0xffffff, { vertexColors: true, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide }), KIND = {};
export const hands = new THREE.Group(); // room3d.js adds it to the scene
for (const [k, make] of Object.entries(SHAPES)) { const g = mergeGeometries(make()); g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, heldM, k === "menu" ? 60 : 16); m.count = 0; m.frustumCulled = false; m.castShadow = k !== "stream" && k !== "pen"; KIND[k] = m; hands.add(m); }
export function begin() { for (const k in KIND) KIND[k].count = 0; }
export function end() { for (const k in KIND) { const m = KIND[k]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; } moved.forEach(m => { m.instanceMatrix.needsUpdate = true; }); moved.clear(); }
function put(kind, pos, quat, s = ONE) { const m = KIND[kind]; if (m.count < m.instanceMatrix.count) m.setMatrixAt(m.count++, M4.compose(pos, quat, s)); }
// something held upright (or tipped by rx) in front of a person
const inHand = (p, kind, side, dx, dy, dz, rx = 0, ry = 0, rz = 0) => { palm(p, side, W); qb.copy(p.g.quaternion).multiply(turn(q3, rx, ry, rz)); W.add(v0.set(dx, dy, dz).applyQuaternion(qb)); put(kind, W, qb); };

/* ---------- a guest's own glass and cutlery: the ones laid at their place (PROPS.lay) lift off the table with the hand ---------- */
const moved = new Set(), REST = new WeakMap();
function restOf(mesh, i) { let r = REST.get(mesh); if (!r) REST.set(mesh, r = mesh.instanceMatrix.array.slice()); return M4.fromArray(r, i * 16); }
function lift(seat, what, pos, quat) { const l = seat && seat.laid && seat.laid[what]; if (!l) return; l[0].setMatrixAt(l[1], M4.compose(pos, quat, ONE)); moved.add(l[0]); (seat.up || (seat.up = {}))[what] = true; }
function drop(seat, what) { const l = seat && seat.laid && seat.laid[what]; if (!l || !seat.up || !seat.up[what]) return; l[0].setMatrixAt(l[1], restOf(...l)); moved.add(l[0]); seat.up[what] = false; }
// the wine in a glass is drawn with every other glass's (lite3d.js batches them), so it leaves its table's group while it is in the air
function takeWine(p) { const w = p.wine; if (!w || p.wineAt || !w.parent) return; p.wineAt = w.position.clone(); p.wineOf = w.parent; w.layers.enable(0); hands.add(w); }
function putWine(p) { const w = p.wine; if (!w || !p.wineAt) return; w.position.copy(p.wineAt); w.quaternion.identity(); p.wineOf.add(w); p.wineAt = null; }
function release(p) { if (p.seat) { drop(p.seat, "glass"); drop(p.seat, "fork"); } putWine(p); p.act = null; }
export const leave = release; // up from the table: the glass goes back where it stood
const mid = new V3(), GQ = new QT();
function glass(p, w, tilt) { // w 0 on the table, 1 in the hand
  const s = p.seat; if (!s || !s.laid || !s.laid.glass) return;
  if (w < 0.02) { drop(s, "glass"); putWine(p); return; }
  palm(p, 1, W); GQ.copy(p.g.quaternion).multiply(turn(q3, -tilt, 0, 0)); W.sub(v0.set(0, 0.1, 0).applyQuaternion(GQ));
  const g = s.spot; mid.set(g[0], g[1], g[2]).lerp(W, ease(0, 1, w)); lift(s, "glass", mid, GQ);
  takeWine(p); if (p.wineAt) { p.wine.position.copy(mid); p.wine.quaternion.copy(GQ); }
}
function fork(p, w, x, y, z) { // the fork points along (x, y, z) from the hand
  const s = p.seat; if (!s || !s.laid || !s.laid.fork) return; if (w < 0.02) return drop(s, "fork");
  palm(p, 1, W); v1.set(x, y, z).normalize().applyQuaternion(p.g.quaternion); GQ.setFromUnitVectors(FWD, v1); W.addScaledVector(v1, 0.045); lift(s, "fork", W, GQ);
}

/* ---------- sitting ---------- */
// called when someone takes a chair: works out where their plate and glass are, in their own space
export function sat(p, table) {
  const s = p.seat || p.chair; p.table = table || null; p.act = null;
  if (!s || !table) { p.top = 0.785; return; }
  const w = PROPS.place(table, s); s.spot = PROPS.glassSpot(w); p.plate = local(p, v0.set(w.x, w.y, w.z), new V3()); p.cup = local(p, v0.set(...s.spot), new V3()); p.top = p.plate.y;
}
const start = (p, k, t, dur, o) => { p.act = Object.assign({ k, t, dur }, o); };
// something worth cheering, at a point in the room (the orca's leap): both arms up, unless their hands are full
export function cheer(p, t, at) { if (p.act && (p.act.k === "eat" || p.act.k === "drink" || p.act.k === "toast")) return; start(p, "cheer", t, 3.2, { at }); p.gazeAt = null; p.next = t + rand(3.4, 6); }
// the next thing a guest does, when nothing at the table has already decided it
function choose(p, t) {
  const tb = p.table, wine = !!p.wine, r = Math.random();
  if (p.eating) { if (r < 0.62) start(p, "eat", t, rand(3.2, 4.4)); else if (r < 0.76 && wine) start(p, "drink", t, rand(4, 5.4)); else if (r < 0.8) start(p, "dab", t, 2.6); else if (r < 0.83) start(p, "phone", t, rand(3, 5)); p.next = t + rand(0.4, 3.2); return; }
  if (tb && !tb.ordered && !(tb.course > 0) && tb.party && tb.party.length) { if (r < 0.75) start(p, "menu", t, rand(7, 14)); p.next = t + rand(1, 4); return; }
  if (wine && r < 0.34) start(p, "drink", t, rand(4, 5.4)); else if (r < 0.42) start(p, "phone", t, rand(5, 9)); else if (r < 0.46) start(p, "wave", t, 3.2);
  else if (r < 0.56 && tb && tb.party && tb.party.length === 2 && tb.seats.length === 2) tb.party.forEach(m => { if (m.real && m.seated && !m.act) { start(m, "hold", t, 7); m.next = t + 9; } });
  p.next = t + rand(3, 9); if (chance(0.25)) p.rest = Math.floor(rand(0, 5));
}
export function seated(p, t, dt) {
  const G = p.G, top = p.top || 0.785, k = p.k, a = p.act, u = a ? (t - a.t) / a.dur : 0;
  if (a && u >= 1) { p.act = null; if (a.k === "menu" && p.table) p.seen = true; }
  else if (!a && t > p.next) { if (!p.next) p.next = t + rand(0, 4); else if (!p.mute) choose(p, t); }
  clear(p); const breath = Math.sin(t * 1.4 + k) * 0.012, shift = Math.sin(t * 0.13 + k * 3) * 0.05;
  G[TL].copy(turn(q3, -Math.PI / 2, 0.07 + shift * 0.4)); G[TR].copy(turn(q3, -Math.PI / 2, -0.07 + shift * 0.4)); G[SL].copy(turn(q3, Math.PI / 2 - 0.1 + Math.sin(k) * 0.22)); G[SR].copy(turn(q3, Math.PI / 2 - 0.1 - Math.sin(k) * 0.2));
  const talk = p.talking && !a, st = p.eating ? 0 : p.rest; let lean = st === 4 ? -0.1 : 0.07, side = shift * 0.6, nod = 0, w = 1;
  if (talk) lean += 0.05 + Math.sin(t * 0.9 + k) * 0.03;
  const laugh = p.laugh > t ? hump(0, 0.15, 0.7, 1, 1 - (p.laugh - t) / 1.8) : 0;
  let F = 0; if (a) { if (a.k === "drink" || a.k === "toast") F = hump(0, 0.2, 0.8, 1, u) * 0.16; if (a.k === "eat") F = 0.12; if (a.k === "hold") F = 0.2 * hump(0, 0.15, 0.85, 1, u); }
  G[SP].copy(turn(q3, lean + F + breath - laugh * 0.16, side * 0.5, side * 0.4)); G[CH].copy(turn(q3, lean * 0.4 + F * 0.5 - laugh * 0.08 + laugh * Math.sin(t * 17) * 0.03, 0, 0));
  // how the arms rest
  const hipY = p.B[HIP].position.y;
  if (st === 0 || st === 3) reach(p, 0, 0.19, top + 0.035, 0.3); else if (st === 1) reach(p, 0, 0.045, top + 0.045, 0.34, 1, 0.8); else if (st === 2) reach(p, 0, 0.13, hipY + 0.1, 0.27); else reach(p, 0, -0.07, hipY + 0.3, 0.24, 1, 0.9);
  if (st === 0) reach(p, 1, -0.2, top + 0.035, 0.3); else if (st === 1) reach(p, 1, -0.035, top + 0.06, 0.34, 1, 0.8); else if (st === 2) reach(p, 1, -0.12, hipY + 0.1, 0.25); else if (st === 3) reach(p, 1, -0.05, 1.405, 0.13, 1, 0.3); else reach(p, 1, 0.09, hipY + 0.26, 0.26, 1, 0.9);
  if (talk) { // hands that talk: small beats, now and then an open sweep
    const b = Math.sin(t * 5.2 + k) * 0.5 + Math.sin(t * 3.1 + k * 2) * 0.5, big = ease(0.35, 0.9, Math.sin(t * 0.8 + k * 5)), on = ease(0, 0.5, t - p.talkFrom);
    reach(p, 1, -0.2 - big * 0.14, top + 0.2 + b * 0.06 + big * 0.1, 0.36, on, 0.7); if (k > 2.4) reach(p, 0, 0.2 + big * 0.14, top + 0.17 - b * 0.05 + big * 0.1, 0.35, on * (0.35 + 0.65 * big), 0.7);
    nod = b * 0.06;
  } else if (!a && p.gazeAt) nod = Math.max(0, Math.sin(t * 0.7 + k * 4) - 0.8) * Math.sin(t * 7) * 0.5; // a nod as they listen
  let gw = 0, tilt = 0, fw = 0, fx = 0.3, fy = -0.6, fz = 0.75; const my = 1.435, mz = 0.15 + lean + F; // the mouth
  if (a) {
    const P = p.plate, C = p.cup;
    if (a.k === "eat" && P) { // down to the plate, a turn of the fork, up, a mouthful, and back
      const up = hump(0.34, 0.54, 0.68, 0.86, u), dig = hump(0.02, 0.12, 0.28, 0.36, u); fw = 1;
      reach(p, 1, P.x - 0.07 + Math.sin(t * 9) * 0.012 * dig, P.y + 0.15 - dig * 0.03 + up * (my - P.y - 0.17), P.z - 0.05 + (mz + 0.13 - P.z) * up, 1, 0.75); reach(p, 0, P.x + 0.2, top + 0.035, P.z - 0.08);
      fx = 0.35 + up * 0.25; fy = -0.7 + up * 0.75; fz = 0.6 - up * 1.35; nod = 0.16 - up * 0.1; if (up < 0.6 && !p.gazeAt) gazeTo(p, P.x, P.y, P.z, dt);
    } else if ((a.k === "drink" || a.k === "toast") && C) {
      const toast = a.k === "toast", get = ease(0, 0.16, u), hold = hump(0.16, 0.3, 0.78, 0.92, u), sip = toast ? hump(0.56, 0.66, 0.76, 0.84, u) : hump(0.36, 0.5, 0.66, 0.78, u), cl = toast ? hump(0.2, 0.34, 0.5, 0.6, u) : 0, back = 1 - ease(0.92, 1, u);
      let x = C.x, y = C.y + 0.1, z = C.z - 0.02; x += (-0.13 - x) * hold; y += (top + 0.3 - y) * hold; z += (0.36 - z) * hold; // held a little in front of the chest
      if (cl) { const L = local(p, a.at, v4), d = Math.min(1, 0.56 / Math.max(0.01, Math.hypot(L.x, L.z))); x += (L.x * d - x) * cl; y += (L.y - y) * cl; z += (L.z * d + Math.sin(clamp((u - 0.4) / 0.06, 0, 1) * Math.PI) * 0.05 - z) * cl; }
      x += (-0.03 - x) * sip; y += (my + 0.005 - y) * sip; z += (mz + 0.12 - z) * sip;
      reach(p, 1, x, y, z, get * back, 0.7); gw = hump(0.1, 0.18, 0.9, 0.98, u); tilt = -sip * 0.95; nod -= sip * 0.28;
    } else if (a.k === "menu") {
      const o = hump(0, 0.08, 0.92, 1, u); reach(p, 0, 0.13, top + 0.17, 0.36, o); reach(p, 1, -0.13, top + 0.17, 0.36, o); if (!p.gazeAt || u % 0.4 < 0.3) gazeTo(p, Math.sin(t * 0.6 + k) * 0.08, top + 0.2, 0.4, dt); a.o = o;
    } else if (a.k === "phone" && P) { const o = hump(0, 0.15, 0.85, 1, u); reach(p, 1, -0.05, top + 0.26, 0.34, o); gazeTo(p, -0.05, top + 0.25, 0.4, dt); a.o = o; }
    else if (a.k === "cheer") {
      const o = hump(0, 0.14, 0.72, 1, u), b = Math.sin(t * 9 + k) * 0.04; reach(p, 0, 0.3, 1.86 + b, 0.2, o, 0.9); reach(p, 1, -0.3, 1.86 - b, 0.2, o, 0.9); const L = local(p, a.at, v4); gazeTo(p, L.x, L.y, L.z, dt);
    } else if (a.k === "wave") reach(p, 1, -0.24 + Math.sin(t * 8) * 0.04, 1.72, 0.2, hump(0, 0.2, 0.8, 1, u), 1);
    else if (a.k === "dab") { const o = hump(0, 0.3, 0.7, 1, u); reach(p, 1, -0.02 + Math.sin(t * 9) * 0.012, my - 0.03, mz + 0.11, o, 0.7); a.o = o; }
    else if (a.k === "hold") { const o = hump(0, 0.15, 0.85, 1, u); reach(p, 1, -0.05, top + 0.05, 0.62, o); reach(p, 0, 0.06, top + 0.04, 0.6, o); }
    else if (a.k === "clap") { const o = hump(0, 0.12, 0.88, 1, u), c = Math.abs(Math.sin(t * 9 + k)) * 0.09; reach(p, 0, 0.02 + c, top + 0.36, 0.34, o, 0.9); reach(p, 1, -0.02 - c, top + 0.36, 0.34, o, 0.9); }
    else if (a.k === "cards") { reach(p, 0, 0.06, top + 0.14, 0.32); reach(p, 1, -0.08, top + 0.12 - hump(0.3, 0.5, 0.6, 0.8, u) * 0.08, 0.34 + hump(0.3, 0.5, 0.6, 0.8, u) * 0.2); }
  }
  look(p, dt, w, nod); G[HD].multiply(turn(q3, -laugh * 0.22, 0, Math.sin(t * 0.37 + k) * 0.05)); settle(p, dt, a || talk ? 11 : 6);
  p.g.position.y = p.seatY + (p.lift || 0);
  if (p.seat) { glass(p, gw, tilt); fork(p, fw, fx, fy, fz); }
  if (a && a.o > 0.5) {
    if (a.k === "menu") { palm(p, 0, W); palm(p, 1, W2); W.add(W2).multiplyScalar(0.5); W.y += 0.05; put("menu", W, qb.copy(p.g.quaternion).multiply(turn(q3, 0.95, Math.PI, 0))); }
    if (a.k === "phone") inHand(p, "phone", 1, 0, 0.03, 0.01, -0.9 + Math.PI, 0, 0);
    if (a.k === "dab") inHand(p, "cloth", 1, 0, 0, 0, 1.2, 0, 0);
  }
}

/* ---------- the talk at a table: one person speaks at a time, the rest listen; a story ends in a laugh; now and then, glasses go up ---------- */
export function tables(list, t, music) {
  for (const tb of list) {
    const P = tb.party; if (!P.length) { tb.speaker = null; tb.toastAt = 0; continue; }
    const here = P.filter(p => p.seated && p.real); if (!here.length) continue;
    if (tb.visitor) { here.forEach((p, i) => { p.gazeAt = tb.visitor; p.talking = false; if (i === Math.floor(t / 2.6) % here.length) { if (!p.talking) p.talkFrom = Math.min(p.talkFrom || t, t); p.talking = !p.act; } }); tb.until = 0; continue; }
    if (here.length < 2) { const p = here[0]; if (!p.act && t > (tb.until || 0)) { tb.until = t + rand(3, 7); p.talking = false; p.gazeAt = null; world(p, rand(-1.5, 1.5), rand(1, 1.6), 3, p.gaze); } continue; }
    if (t > (tb.until || 0)) {
      if (tb.speaker && chance(0.34)) here.forEach(p => { p.laugh = t + 1.8 + rand(-0.2, 0.3); });
      here.forEach(p => { p.talking = false; });
      const free = here.filter(p => p !== tb.speaker && !p.act), s = free.length ? pick(free) : null; tb.speaker = s; tb.until = t + rand(2.4, 6.5);
      if (s) { s.talking = true; s.talkFrom = t; }
      // at a big table people turn to whoever is near
      here.forEach(p => { if (p === s) { const o = here.filter(x => x !== s).sort((a, b) => a.g.position.distanceToSquared(s.g.position) - b.g.position.distanceToSquared(s.g.position)); p.gazeAt = pick(o.slice(0, 3)); } else p.gazeAt = s && (here.length < 7 || p.g.position.distanceTo(s.g.position) < 2.6) ? s : here.length > 6 ? pick(here) : s; if (p.gazeAt === p) p.gazeAt = null; });
    }
    if (tb.speaker && tb.speaker.act && tb.speaker.act.k !== "eat") { tb.speaker.talking = false; }
    const wine = here.every(p => p.wine);
    if (!wine) tb.toastAt = 0; else if (!tb.toastAt) tb.toastAt = t + rand(2, 14);
    else if (t > tb.toastAt && here.length === P.length) {
      tb.toastAt = t + rand(70, 180);
      const c = new V3(); here.slice(0, 8).forEach(p => c.add(p.g.position)); c.divideScalar(Math.min(8, here.length)); c.y = (tb.top || 0.785) + 0.42;
      here.forEach(p => { const at = c.clone(); if (here.length > 6) { p.gazeAt = null; world(p, 0, (p.top || 0.785) + 0.42, 0.7, at); } p.gaze.copy(at); p.gazeAt = null; p.talking = false; start(p, "toast", t, 6 + rand(-0.15, 0.15), { at }); p.next = t + 7; });
      tb.speaker = null; tb.until = t + 6.4;
    }
    if (music && chance(0.00004)) here.forEach(p => { if (!p.act) start(p, "clap", t, 4); });
  }
}

/* ---------- on their feet ---------- */
function carry(p, t) { // what a waiter has in hand while walking
  const c = p.carry; if (!c) return;
  if (c === "umbrella") reach(p, 0, 0.16, 1.16, 0.16, 1, 0.6); // the umbrella itself hangs on the figure (strollers in js/room3d.js)
  if (c === "stack") { reach(p, 0, 0.12, 1.08, 0.3, 1, 0.7); reach(p, 1, -0.12, 1.08, 0.3, 1, 0.7); }
  if (c === "red" || c === "jug") reach(p, 1, -0.16, 1.02, 0.26, 1, 0.6);
  if (c === "pad" || c === "card" || c === "cloth") reach(p, 0, 0.14, 1.04, 0.22, 1, 0.6);
}
function show(p, t) {
  const c = p.carry; if (!c || c === "umbrella") return;
  if (c === "stack") { palm(p, 0, W); palm(p, 1, W2); W.add(W2).multiplyScalar(0.5); W.y += 0.02; put("stack", W, p.g.quaternion); }
  else if (c === "pad") inHand(p, "pad", 0, 0, 0.02, 0.02, -0.9); else if (c === "card") inHand(p, "card", 0, 0, 0.02, 0.02); else if (c === "cloth") inHand(p, "cloth", p.wiping ? 1 : 0, 0, -0.015, 0);
  else inHand(p, c, 1, 0, -0.1, 0.01);
}
const trayL = new V3(0.19, 1.06, 0.36), trayR = new V3(-0.19, 1.06, 0.36);
export function walk(p, dt, t) {
  const G = p.G, s = Math.sin(p.phase), c = Math.cos(p.phase), f = clamp(p.speed / 1.6, 0.6, 1.1); clear(p);
  G[HIP].copy(turn(q3, 0, -s * 0.09 * f, c * 0.02)); G[SP].copy(turn(q3, 0.045, s * 0.12 * f, -c * 0.02)); G[CH].copy(turn(q3, 0.01, s * 0.07 * f, 0)); G[HD].copy(turn(q3, 0, -s * 0.1 * f, 0));
  G[TL].copy(turn(q3, -s * 0.37 - 0.04)); G[TR].copy(turn(q3, s * 0.37 - 0.04)); // 0.37 is the swing that covers the ground at the pace step() sets, so feet don't slide; the knee bends as the leg comes through
  G[SL].copy(turn(q3, 0.08 + Math.max(0, c) * 0.62 + Math.max(0, -s) * 0.12)); G[SR].copy(turn(q3, 0.08 + Math.max(0, -c) * 0.62 + Math.max(0, s) * 0.12));
  G[5].copy(turn(q3, s * 0.42 * f, 0, 0.05)); G[8].copy(turn(q3, -s * 0.42 * f, 0, -0.05)); G[6].copy(turn(q3, -0.28 - Math.max(0, -s) * 0.3)); G[9].copy(turn(q3, -0.28 - Math.max(0, s) * 0.3));
  if (p.tray && p.tray.visible) { reach(p, 0, trayL.x, trayL.y, trayL.z, 1, 0.8); reach(p, 1, trayR.x, trayR.y, trayR.z, 1, 0.8); } else carry(p, t);
  settle(p, dt, 12, 26); p.g.position.y = Math.abs(s) * -0.012 * f; show(p, t);
}
function stance(p, t, lean = 0.02) { // standing: weight on one leg, then the other
  const G = p.G, k = p.k, w = Math.sin(t * 0.23 + k) * 0.035, b = Math.sin(t * 1.4 + k) * 0.012; clear(p);
  G[HIP].copy(turn(q3, 0, 0, w)); G[TL].copy(turn(q3, -0.02, 0.06, -w + 0.02)); G[TR].copy(turn(q3, 0.0, -0.06, -w - 0.02)); G[SL].copy(turn(q3, 0.04)); G[SR].copy(turn(q3, 0.04)); G[SP].copy(turn(q3, lean + b, Math.sin(t * 0.17 + k) * 0.05, -w * 1.3)); G[CH].copy(turn(q3, lean * 0.5 + b, 0, 0)); p.g.position.y = 0;
}
// waiting for something to do: hands behind the back, folded in front, or a cloth over one arm; a look round the room, a word to a colleague
export function stand(p, t, dt) {
  stance(p, t); const way = Math.floor((t * 0.045 + p.k) % 3);
  if (p.folded || way === 2) { reach(p, 0, -0.1, 1.17, 0.2, 1, 0.9); reach(p, 1, 0.09, 1.12, 0.24, 1, 0.9); } else if (way === 0) { reach(p, 0, 0.05, 0.92, -0.17, 1, 1.4); reach(p, 1, -0.04, 0.9, -0.17, 1, 1.4); } else { reach(p, 0, 0.03, 0.96, 0.2, 1, 0.8); reach(p, 1, -0.03, 0.97, 0.22, 1, 0.8); }
  if (t > (p.lookNext || 0)) { p.lookNext = t + rand(2, 6); p.gazeAt = null; p.toward = world(p, rand(-2.5, 2.5), rand(1.2, 1.6), 3, new V3()); } if (p.toward && !p.gazeAt) p.gaze.lerp(p.toward, 1 - Math.exp(-dt * 3));
  look(p, dt, 0.9); settle(p, dt, 5); show(p, t);
}
/* a waiter at a table: v = { kind, t0, dur, table }. Plates down, order taken, wine poured, plates cleared, the cloth wiped, the bill */
const aim = new V3();
export const STAY = { serve: 2.2, order: 7.5, pour: 5, clear: 3.6, wipe: 4.2, bill: 5, set: 3.2, chat: 11 };
export function visit(p, v, t, dt) {
  const u = clamp((t - v.t0) / v.dur, 0, 1), k = v.kind, tb = v.table, low = { serve: 0.3, pour: 0.17, clear: 0.32, wipe: 0.36, set: 0.32 }[k] || 0.05, in_ = hump(0, 0.15, 0.88, 1, u); stance(p, t, 0.02 + low * in_);
  const top = (tb && tb.top || 0.785) / p.scale; p.gazeAt = null; aim.set(tb ? tb.x : 0, 1.15, tb ? tb.z : 0);
  if (k === "serve" || k === "clear" || k === "set") { // one hand goes down as the other comes back
    const a = Math.sin(u * Math.PI * (k === "serve" ? 2 : 4)), r = Math.max(0, a), l = Math.max(0, -a); aim.y = 0.8;
    reach(p, 1, -0.2 + r * 0.06, 1.05 - r * (1.05 - top - 0.06), 0.34 + r * 0.24, 1, 0.8); reach(p, 0, 0.2 - l * 0.06, 1.05 - l * (1.05 - top - 0.06), 0.34 + l * 0.24, 1, 0.8);
  } else if (k === "order") { reach(p, 0, 0.1, 1.13, 0.27, 1, 0.7); reach(p, 1, -0.0 + Math.sin(t * 7) * 0.012, 1.17 + Math.sin(t * 11) * 0.006, 0.29, 1, 0.8); if (u % 0.3 < 0.17 && tb && tb.party.length) { const g = tb.party[Math.floor(u * 6) % tb.party.length]; eyes(g, aim); } else world(p, 0.05, 1.1, 0.3, aim); }
  else if (k === "pour") {
    const g = v.guest && v.guest.seat && v.guest.seat.spot, o = hump(0.12, 0.3, 0.78, 0.92, u); if (g) { local(p, v0.set(g[0], g[1] + 0.33, g[2]), T2); const d = Math.min(1, 0.62 / Math.hypot(T2.x, T2.z)); aim.set(g[0], g[1], g[2]);
      reach(p, 1, -0.16 + (T2.x * d + 0.16) * o - 0.1 * o, 1.05 + (T2.y - 1.05) * o, 0.28 + (T2.z * d - 0.28) * o, 1, 0.9); } reach(p, 0, 0.06, 0.98, -0.12, 1, 1.3);
  } else if (k === "wipe") { const a = t * 5; reach(p, 1, -0.05 + Math.cos(a) * 0.13, top + 0.035, 0.52 + Math.sin(a) * 0.09, 0.2 + 0.8 * in_, 0.7); reach(p, 0, 0.2, top + 0.03, 0.34, in_, 0.6); aim.y = 0.8; p.wiping = true; }
  else if (k === "bill") { reach(p, 0, 0.05, 1.08, 0.3 + 0.14 * in_, 1, 0.7); reach(p, 1, -0.12, 0.98, 0.16, 1, 0.8); if (tb && tb.party[0]) eyes(tb.party[0], aim); }
  else if (k === "chat") { const b = Math.sin(t * 4.6 + p.k) * 0.05, big = ease(0.2, 0.9, Math.sin(t * 0.9)); reach(p, 1, -0.2 - big * 0.14, 1.12 + b + big * 0.12, 0.3, 1, 0.8); if (big > 0.4) reach(p, 0, 0.2 + big * 0.12, 1.1 - b + big * 0.1, 0.3, big, 0.8); else reach(p, 0, 0.16, 0.98, 0.06, 1, 1.1);
    if (tb && tb.party.length) eyes(tb.party[Math.floor(t / 2.6) % tb.party.length], aim); }
  p.gaze.lerp(aim, 1 - Math.exp(-dt * 5)); look(p, dt, 1, k === "order" || k === "chat" ? Math.max(0, Math.sin(t * 1.1 + p.k) - 0.6) * Math.sin(t * 8) * 0.3 : 0); settle(p, dt, 9);
  if (k === "order") { inHand(p, "pad", 0, 0, 0.03, 0.02, -0.9); inHand(p, "pen", 1, 0, 0, 0.02, -0.5, 0, 0.3); }
  else if (k === "pour") pour(p, v, u); else if (k === "serve" || k === "set") {} else if (k === "clear") { if (u > 0.35) { palm(p, 0, W); W.y += 0.02; put("stack", W, p.g.quaternion); } } else show(p, t);
  p.wiping = false; return u >= 1;
}
const SCL = new V3();
function pour(p, v, u) { // the bottle tips over the glass and a thread of wine runs
  const o = hump(0.3, 0.42, 0.68, 0.78, u), kind = p.carry === "jug" ? "jug" : "red"; palm(p, 1, W); const g = v.guest && v.guest.seat && v.guest.seat.spot; let yaw = p.g.rotation.y; if (g) yaw = Math.atan2(g[0] - W.x, g[2] - W.z);
  qb.setFromEuler(E.set(o * 1.75, yaw, 0, "YXZ")); E.order = "XYZ"; v1.set(0, 0.11, 0).applyQuaternion(qb); W.sub(v1); put(kind, W, qb);
  if (o > 0.85 && g) { W.add(v1.set(0, kind === "red" ? 0.3 : 0.2, 0).applyQuaternion(qb)); const h = W.y - g[1] - 0.12; if (h > 0) put("stream", W, qi.identity(), SCL.set(1, h, 1)); }
}

/* ---------- behind the pass and at the stoves ---------- */
// c.mode, c.style and c.home belong to room3d.js's chefTick; this only moves the body. y is the bench in front, in metres
export function chef(c, t, dt, bench) {
  const s = c.k, w = c.mode === "work"; stance(c, t, w ? 0.09 : 0.02); const y = bench / c.scale; let kind = null;
  if (!w) { // a breath: a wipe of the brow, or hands on hips, and a look along the line
    if (Math.sin(t * 0.3 + s) > 0.3) { reach(c, 0, 0.19, 0.98, 0.03, 1, 1.6); reach(c, 1, -0.19, 0.98, 0.03, 1, 1.6); } else { reach(c, 0, 0.12, y + 0.03, 0.36); reach(c, 1, -0.12, y + 0.03, 0.36); }
    c.gaze.lerp(world(c, Math.sin(t * 0.4 + s) * 2, 1.4, 2, W), 1 - Math.exp(-dt * 3));
  } else if (c.style === "peel") { // the pizza chef: both hands on the peel's long handle, in and out of the oven
    const a = Math.sin(t * 0.9 + s) * 0.13; reach(c, 0, 0.05, y + 0.05, 0.5 + a, 1, 0.8); reach(c, 1, -0.05, y + 0.02, 0.27 + a, 1, 0.9); c.gaze.lerp(world(c, 0, y + 0.05, 1.4, W), 1 - Math.exp(-dt * 4));
  } else if (c.style === "stir") { // one hand on the pan, the other with a spoon; every so often the pan jumps
    const a = t * 3 + s, toss = Math.max(0, Math.sin(t * 0.8 + s) - 0.72) * 3.2, j = Math.sin(t * 9) * toss; reach(c, 0, 0.14, y + 0.09 + j * 0.03, 0.42 + j * 0.05, 1, 0.8); reach(c, 1, -0.02 + Math.cos(a) * 0.035, y + 0.27, 0.46 + Math.sin(a) * 0.035, 1, 0.9); kind = "spoon"; c.gaze.lerp(world(c, 0.03, y, 0.55, W), 1 - Math.exp(-dt * 4));
  } else { // at the pass: chopping, then plating with a pinch from above, then a wipe of the rim
    const turnN = Math.floor((t * 0.11 + s) % 3); c.gaze.lerp(world(c, 0, y, 0.45, W), 1 - Math.exp(-dt * 4));
    if (turnN === 0) { const ch = Math.abs(Math.sin(t * 8.5 + s)), x = Math.sin(t * 0.7) * 0.05; reach(c, 0, 0.09 + x, y + 0.04, 0.4, 1, 0.7); reach(c, 1, -0.05 + x, y + 0.055 + ch * 0.045, 0.34, 1, 0.8); kind = "knife"; }
    else if (turnN === 1) { const d = Math.sin(t * 2.4 + s); reach(c, 1, Math.sin(t * 1.2) * 0.05, y + 0.17 + d * 0.05, 0.42, 1, 0.9); reach(c, 0, 0.17, y + 0.04, 0.36, 1, 0.7); }
    else { const a = t * 2.6; reach(c, 1, Math.cos(a) * 0.1, y + 0.05, 0.42 + Math.sin(a) * 0.08, 1, 0.8); reach(c, 0, 0.17, y + 0.04, 0.38, 1, 0.7); kind = "cloth"; }
  }
  look(c, dt, 1); settle(c, dt, 13);
  if (kind === "knife") inHand(c, "knife", 1, 0, 0, 0.02, 0.12, 0.15, 0); if (kind === "spoon") inHand(c, "spoon", 1, 0, 0.02, 0, -0.35, 0, 0.1); if (kind === "cloth") inHand(c, "cloth", 1, 0, -0.01, 0);
}
// the bar: shake, pour, polish a glass, wipe down, a word with whoever is on the stools
const BAR = ["shake", "pour", "polish", "wipe", "chat"];
export function bartender(p, t, dt, bench) {
  if (!p.job2 || t > p.job2.t + p.job2.dur) { const last = p.job2 && p.job2.k, k = pick(BAR.filter(x => x !== last)); p.job2 = { k, t, dur: { shake: 4.5, pour: 5, polish: 8, wipe: 5, chat: 7 }[k] }; p.moved = true; }
  const { k, t: t0, dur } = p.job2, u = (t - t0) / dur, y = bench / p.scale, on = hump(0, 0.1, 0.92, 1, u); stance(p, t, k === "wipe" || k === "pour" ? 0.1 : 0.03); p.gaze.lerp(world(p, k === "chat" ? Math.sin(t * 0.7) * 0.6 : 0, k === "chat" ? 1.45 : y + 0.1, k === "chat" ? 1.6 : 0.45, W), 1 - Math.exp(-dt * 4));
  if (k === "shake") { const a = Math.sin(t * 24) * 0.045 * on; reach(p, 1, -0.17, 1.4 + a, 0.24 + a, on, 1); reach(p, 0, -0.09, 1.3 + a, 0.27 + a, on, 1); }
  else if (k === "pour") { reach(p, 1, -0.1, y + 0.27, 0.36, on, 0.9); reach(p, 0, 0.1, y + 0.08, 0.36, on, 0.6); }
  else if (k === "polish") { const a = Math.sin(t * 6) * 0.03; reach(p, 0, 0.05, 1.22, 0.3, on, 0.8); reach(p, 1, -0.0 + a, 1.26, 0.31, on, 0.9); }
  else if (k === "wipe") { reach(p, 1, Math.cos(t * 4) * 0.18, y + 0.03, 0.4 + Math.sin(t * 4) * 0.07, on, 0.8); reach(p, 0, 0.2, y + 0.03, 0.3, on, 0.6); }
  else { reach(p, 0, 0.24, y + 0.03, 0.3, on, 0.9); reach(p, 1, -0.2, y + 0.16 + Math.sin(t * 4.5) * 0.06, 0.32, on, 0.8); }
  look(p, dt, 1, k === "chat" ? Math.max(0, Math.sin(t * 1.3)) * Math.sin(t * 7) * 0.12 : 0); settle(p, dt, k === "shake" ? 26 : 10);
  if (on < 0.6) return;
  if (k === "shake") { palm(p, 0, W); palm(p, 1, W2); W.lerp(W2, 0.5); put("shaker", W, qb.copy(p.g.quaternion).multiply(turn(q3, 0.9 + Math.sin(t * 24) * 0.12, 0, 0.5))); }
  if (k === "pour") { const o = hump(0.2, 0.3, 0.75, 0.85, u); palm(p, 1, W); qb.copy(p.g.quaternion).multiply(turn(q3, 0, 0, -1.75 * o)); W.sub(v1.set(0, 0.11, 0).applyQuaternion(qb)); put("red", W, qb); if (o > 0.9) { W.add(v1.set(0, 0.3, 0).applyQuaternion(qb)); const h = W.y - bench - 0.12; if (h > 0) put("stream", W, qi.identity(), SCL.set(1, h, 1)); W.y = bench + 0.004; put("goblet", W, qi.identity()); } }
  if (k === "polish") { inHand(p, "goblet", 0, 0, -0.06, 0.02, 0.2); inHand(p, "cloth", 1, 0, 0, 0, 0.6, 0, 0.6); }
  if (k === "wipe") inHand(p, "cloth", 1, 0, -0.015, 0);
}
export function pianist(p, t, dt) { // two hands wander the keys, the body leans with the phrase
  const G = p.G, ph = Math.sin(t * 0.45), y = (0.8 - p.g.position.y) / p.scale; clear(p); G[TL].copy(turn(q3, -Math.PI / 2, 0.08)); G[TR].copy(turn(q3, -Math.PI / 2 + 0.12, -0.05)); G[SL].copy(turn(q3, 1.45)); G[SR].copy(turn(q3, 1.2 + Math.max(0, Math.sin(t * 1.9)) * 0.05));
  G[SP].copy(turn(q3, 0.1 + ph * 0.05, Math.sin(t * 0.31) * 0.08, Math.sin(t * 0.6) * 0.04)); G[CH].copy(turn(q3, 0.05 + ph * 0.03));
  reach(p, 0, 0.26 + Math.sin(t * 0.7) * 0.13, y + 0.03 + Math.max(0, Math.sin(t * 6.3)) * 0.025, 0.47, 1, 0.8); reach(p, 1, -0.24 + Math.sin(t * 0.9 + 1) * 0.15, y + 0.03 + Math.max(0, Math.sin(t * 9.4)) * 0.03, 0.47, 1, 0.8);
  gazeTo(p, Math.sin(t * 0.4) * 0.3, 1.1, 0.7, dt); look(p, dt, 1, Math.sin(t * 1.9) * 0.05); settle(p, dt, 16); p.g.position.y = p.seatY + (p.lift || 0);
}
export function smoker(p, t, dt) { // a long look at the harbour, a drag, a breath out
  stance(p, t, 0.03); const d = hump(0.1, 0.35, 0.5, 0.7, (t * 0.09 + p.k) % 1); reach(p, 0, 0.16, 0.96, 0.2, 1, 0.9); reach(p, 1, -0.16 + d * 0.12, 1.0 + d * 0.44, 0.24 - d * 0.01, 1, 0.8); gazeTo(p, Math.sin(t * 0.2 + p.k) * 1.5, 1.5, 4, dt); look(p, dt, 1, -d * 0.1); settle(p, dt, 5);
}

/* ---------- how much of each person to draw: in full when they are big on the screen, thin when they are small ---------- */
export function detail(p, cam, K) { // K: pixels a metre covers at one metre away
  if (!p.real) return; const px = K / Math.max(0.5, cam.distanceTo(p.g.position)), near = px > (p.near.visible ? 62 : 72), tiny = !near && px < (p.tiny.visible ? 36 : 31); p.near.visible = near; p.tiny.visible = tiny; p.far.visible = !near && !tiny;
}
