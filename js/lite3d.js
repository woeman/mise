/* Mise: keeping the 3D cameras smooth on a phone. js/room3d.js builds the rooms and runs them; this file decides how much of each to draw.
   Everything here works from the scene itself, so new furniture, props and people are covered without being listed.
   Always on, and made to be invisible from where the cameras hang:
     coarse people   each figure also gets two simpler versions (same bones, same clothes); the camera uses the simplest one that still
                     looks the same at the size it is on screen
     batches         guests' plates and glasses, one mesh each in the room, are drawn together by dish
     trim            things too small to see from this camera aren't drawn (flames and lamps always are), and things only a few pixels across cast no shadow
     lamps           a lamp's own shadows are redrawn only while the camera can see its light
   Slower phones: step() makes the picture cheaper one stage at a time, the least noticeable first. The stage is remembered for three
   days (localStorage mise-3d), so a slow phone starts there next time instead of stuttering first. */
import * as THREE from "three";

const SIMPLIFIER = "https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_simplifier.module.js";
const KEY = "mise-3d", DAYS = 3;
// each stage: the smallest thing drawn and the smallest thing with a shadow (in pixels), and how many frames between shadow redraws
const LEVELS = [{ see: 1.2, cast: 5, every: 3 }, { see: 1.6, cast: 9, every: 5 }, { see: 2.5, cast: 16, every: 9 }];

/* stages: what step() runs through, in order: a level (0 to 2), or a function that returns false when it has nothing left to drop */
export function makeLite(renderer, camera, stages) {
  let level = 0, stage = 0;
  const size = new THREE.Vector2(), eye = new THREE.Vector3(), spot = new THREE.Vector3(), scale = new THREE.Vector3(), m4 = new THREE.Matrix4(), ball = new THREE.Sphere(), view = new THREE.Frustum();
  // pixels a metre takes up at distance d
  const perMetre = d => size.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.max(0.5, d));
  const look = () => { renderer.getDrawingBufferSize(size); camera.updateMatrixWorld(); eye.setFromMatrixPosition(camera.matrixWorld); };

  /* ---------- coarse people ---------- */
  const versions = new WeakMap(); let tool = null;
  const simplifier = () => tool || (tool = import(SIMPLIFIER).then(async m => { await m.MeshoptSimplifier.ready; return m.MeshoptSimplifier; }));
  // share: how many of the triangles to keep at best; slip: how far the shape may move, as a share of the figure's height
  function coarser(S, geo, share, slip) {
    const p = geo.attributes.position, pos = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { pos[i * 3] = p.getX(i); pos[i * 3 + 1] = p.getY(i); pos[i * 3 + 2] = p.getZ(i); }
    const [index] = S.simplify(new Uint32Array(geo.index.array), pos, 3, Math.floor(geo.index.count * share / 3) * 3, slip, []);
    const g = new THREE.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(index) : index, 1)); return g;
  }
  function learn(model) { // a newly loaded figure: work out its simpler versions. If the tool can't load, the full figure is used throughout
    simplifier().then(S => model.traverse(o => { if (o.isSkinnedMesh && o.geometry.index && !versions.has(o.geometry)) versions.set(o.geometry, [o.geometry, coarser(S, o.geometry, 0.35, 0.008), coarser(S, o.geometry, 0.17, 0.02)]); }), () => {});
  }
  function people(all) {
    for (const p of all) {
      if (!p.real || !p.g.visible) continue;
      if (!p.skins) { p.skins = []; p.model.traverse(o => { if (o.isSkinnedMesh) p.skins.push([o, o.geometry]); }); }
      const px = 1.7 * perMetre(eye.distanceTo(p.g.position)), v = px > 260 >> level ? 0 : px > 110 >> level ? 1 : 2;
      for (const [o, full] of p.skins) { const set = versions.get(full); if (set) o.geometry = set[v]; }
    }
  }

  /* ---------- batches: single meshes that repeat, drawn together. The originals stay in place as the record, on no layer ---------- */
  const batches = new Map(); let batchKey = "";
  function batch(root, groups) {
    let key = root.uuid; for (const g of groups) if (g.visible) for (const o of g.children) key += o.id + "," + o.geometry.id + ";";
    if (key === batchKey) return; batchKey = key;
    const sets = new Map();
    for (const g of groups) { if (!g.visible) continue; g.updateWorldMatrix(true, true);
      for (const o of g.children) { o.layers.disable(0); o.userData.plate = true; const k = o.geometry.uuid + o.material.uuid; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); } }
    for (const [k, b] of batches) if (!sets.has(k)) { b.removeFromParent(); b.dispose(); batches.delete(k); }
    for (const [k, list] of sets) {
      let b = batches.get(k);
      if (!b || b.instanceMatrix.count < list.length) { if (b) { b.removeFromParent(); b.dispose(); } b = new THREE.InstancedMesh(list[0].geometry, list[0].material, Math.ceil(list.length / 16) * 16); b.receiveShadow = list[0].receiveShadow; b.renderOrder = list[0].renderOrder; b.userData.batch = true; batches.set(k, b); }
      list.forEach((o, i) => b.setMatrixAt(i, o.matrixWorld)); b.count = list.length; b.instanceMatrix.needsUpdate = true; b.boundingSphere = null; // the room's group sits at the origin, unturned
      if (b.parent !== root) root.add(b);
    }
  }

  /* ---------- trim: what this camera can't make out ---------- */
  function trim(root) {
    look(); if (size.y < 32) return; const L = LEVELS[level]; // not on screen yet
    view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); root.updateMatrixWorld();
    (function walk(o) {
      if (o.userData.person || o.userData.batch) return; // people have their own versions
      if (o.isSpotLight && o.castShadow) { ball.set(o.getWorldPosition(spot), o.distance || 50); o.shadow.autoUpdate = view.intersectsSphere(ball); }
      if (o.isMesh && !o.isSkinnedMesh && o.frustumCulled && o.geometry.attributes.position && !o.userData.plate) { // frustumCulled off marks things whose parts move about, so their size now says little
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        let r = g.boundingSphere.radius, d;
        if (o.isInstancedMesh) { if (!o.count) return; if (!o.boundingSphere) o.computeBoundingSphere(); o.getMatrixAt(0, m4); r *= scale.setFromMatrixScale(m4).length() / Math.sqrt(3); ball.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); }
        else { ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); r = ball.radius; }
        d = eye.distanceTo(ball.center) - (o.isInstancedMesh ? ball.radius : 0); const px = 2 * r * perMetre(d);
        if (o.userData.casts === undefined) o.userData.casts = o.castShadow;
        o.castShadow = o.userData.casts && px >= L.cast; px >= L.see || o.material.isMeshBasicMaterial ? o.layers.enable(0) : o.layers.disable(0);
      }
      for (const c of o.children) walk(c);
    })(root);
    renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- a phone that can't keep up ---------- */
  function step() {
    while (stage < stages.length) { const s = stages[stage++]; if (typeof s === "number") { level = s; return true; } if (s() !== false) return true; }
    return false;
  }
  const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ stage, at: Date.now() })); } catch (e) {} };
  function recall() { // start where this phone settled last time
    let was = null; try { was = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (was && was.stage > 0 && Math.abs(Date.now() - was.at) < DAYS * 864e5) while (stage < was.stage && step());
  }
  let n = 0;
  return {
    learn, trim, recall,
    step() { const more = step(); if (more) remember(); return more; },
    // once a frame: root the venue's group, all everyone in it, plates the groups that hold guests' plates and glasses. True when shadows are due
    tick(root, all, plates) { if (n % 8 === 0) { look(); people(all); batch(root, plates); } return n++ % LEVELS[level].every === 0; },
    now(all) { look(); people(all); }, // the camera has jumped: don't wait for the next look round
    get stage() { return stage; }
  };
}
