/* Mise: the silly unlocks in the 3D cameras. js/room3d.js fetches this file only when a restaurant has one switched on, so nobody else pays for them.
   The orca tank is js/orca3d.js and the moon is js/moon3d.js; this file fits them into rooms that are already built.
   clearing: a room's small things are merged into a few big meshes, so nothing can simply be hidden. Instead, whatever stands inside a box
   (the tables the tank replaces) or outside one (the street, once we're on the moon) is left out of each mesh's draw list, and put back
   when the unlock is switched off. It works on whatever the other files put there, so they never need to know about this one. */
import * as THREE from "three";

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _i = new THREE.Matrix4();

// where the tank stands (inside the glass), and what it clears away: [x0, x1, z0, z1, up to y]
export const TANKS = {
  pizza: { x0: 6.75, x1: 9.65, z0: -5.95, z1: 6.05, h: 3.15, len: 3.7, clear: [6.5, 9.85, -6.35, 6.5, 3.45], aisles: null },
  fine: { x0: -4.25, x1: 4.2, z0: -2.95, z1: -0.75, h: 2.85, len: 2.9, clear: [-4.6, 4.6, -3.4, -0.45, 2.2], aisles: { AX: [-4.85, 4.75], AZ: [-8.3, -6.2, -3.4, -0.3, 2.2, 5.4] } }
};
// what stays when the restaurant moves to the moon: the building and its doorstep, [x0, x1, z0, z1]
const SITE = { pizza: [-15.2, 15.2, -7.6, 10.4], fine: [-13.2, 13.2, -12.5, 7.6] };

export function unlocks(ctx) {
  const state = {}, parts = { pizza: {}, fine: {} }, seen = new Map(), jobs = {};
  let want = {}, clock = 0;

  /* ---------- clearing ---------- */
  const things = v => v.group.children.reduce((n, o) => n + !o.userData.batch, 0);
  const people = () => { const s = new Set(); ctx.everyone.forEach(p => s.add(p.g)); return s; };
  function clearing(v) {
    const on = state[v.id] || {}, T = TANKS[v.id].clear, S = SITE[v.id], skip = people(); v.tables.concat(v.allTables || []).forEach(t => skip.add(t.plates));
    if (v.meal) skip.add(v.meal.group);
    for (const k in parts[v.id]) skip.add(parts[v.id][k].group);
    // a: the lowest corner, b: the highest. In the tank's place, or off the site?
    const gone = (ax, ay, az, bx, by, bz) => ((on.orca || on.moon) && ay > 3.4 && by < 3.8 && by - ay < 0.01 && bx - ax > 15) || // the ceiling: the orca needs the headroom, and the moon has a better view
      (on.orca && ax > T[0] && bx < T[1] && az > T[2] && bz < T[3] && by > 0.004 && by < T[4]) ||
      (on.moon && (ax > S[1] || bx < S[0] || az > S[3] || bz < S[2] || by < -0.6 || bz > S[3] + 1.5 || az < S[2] - 1.5 || bx > S[1] + 4 || ax < S[0] - 4));
    v.group.updateMatrixWorld(true);
    const visit = o => {
      if (skip.has(o) || o.userData.batch) return; // js/lite3d.js draws the guests' plates in batches, which come and go
      if (o.isMesh && !o.isSkinnedMesh && o !== v.candles.flames) o.isInstancedMesh ? many(o) : one(o);
      o.children.forEach(visit);
    };
    const one = o => {
      let r = seen.get(o); const g = o.geometry; if (!g.attributes.position) return;
      if (!r) { // measure it once: the corners of every triangle's box, in the room's own metres
        const p = g.attributes.position, n = p.count; if (!n) return;
        const ix = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i), at = new Float32Array(n * 3), box = new Float32Array(ix.length * 2);
        for (let i = 0; i < n; i++) _v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(at, i * 3);
        for (let t = 0; t < ix.length; t += 3) for (let c = 0; c < 3; c++) { const a = at[ix[t] * 3 + c], b = at[ix[t + 1] * 3 + c], d = at[ix[t + 2] * 3 + c]; box[t * 2 + c] = Math.min(a, b, d); box[t * 2 + 3 + c] = Math.max(a, b, d); }
        seen.set(o, r = { ix, box, full: g, cut: null });
        // a painted backdrop: far bigger than the room, so it goes whole
        const B = new THREE.Box3().setFromBufferAttribute(new THREE.BufferAttribute(at, 3)), s = B.getSize(_v); r.sky = Math.max(s.x, s.y, s.z) > 32 && !!o.material.isMeshBasicMaterial;
      }
      const keep = [], B = r.box; let cut = false;
      for (let t = 0; t < r.ix.length; t += 3) { const k = t * 2; if (r.sky ? on.moon : gone(B[k], B[k + 1], B[k + 2], B[k + 3], B[k + 4], B[k + 5])) cut = true; else keep.push(r.ix[t], r.ix[t + 1], r.ix[t + 2]); }
      if (r.cut) { r.cut.dispose(); r.cut = null; }
      if (!cut) { o.geometry = r.full; return; }
      const c = r.cut = new THREE.BufferGeometry(); for (const n in r.full.attributes) c.setAttribute(n, r.full.attributes[n]);
      c.setIndex(keep); c.boundingSphere = r.full.boundingSphere; o.geometry = c;
    };
    const many = o => {
      let r = seen.get(o); if (!r) seen.set(o, r = { all: o.instanceMatrix.array.slice(), hues: o.instanceColor && o.instanceColor.array.slice(), n: o.count });
      let k = 0; const a = o.instanceMatrix.array;
      for (let i = 0; i < r.n; i++) {
        _i.fromArray(r.all, i * 16); _v.setFromMatrixPosition(_m.multiplyMatrices(o.matrixWorld, _i)); const { x, y, z } = _v;
        if (gone(x - 0.01, y, z - 0.01, x + 0.01, Math.max(y, 0.01), z + 0.01)) continue;
        a.set(r.all.subarray(i * 16, i * 16 + 16), k * 16); if (r.hues) o.instanceColor.array.set(r.hues.subarray(i * 3, i * 3 + 3), k * 3); k++;
      }
      o.count = k; o.instanceMatrix.needsUpdate = true; if (r.hues) o.instanceColor.needsUpdate = true;
    };
    visit(v.group);
    // candle flames follow their list of spots; one that's gone burns a long way off
    const c = v.candles; c.home = c.home || c.spots.map(s => s.slice());
    c.home.forEach(([x, z], i) => { const X = gone(x, 0.8, z, x, 0.9, z) ? 9999 : x; c.spots[i][0] = X; c.geo.attributes.position.setX(i, X); }); c.geo.attributes.position.needsUpdate = true;
    v.groupSize = things(v);
  }

  /* ---------- the tables and the aisles ---------- */
  function seating(v) {
    const on = state[v.id], T = TANKS[v.id], [x0, x1, z0, z1] = T.clear;
    if (!v.allTables) { v.allTables = v.tables; v.allAX = v.AX; v.allAZ = v.AZ; v.allMeal = v.meal; }
    const under = t => t.x > x0 && t.x < x1 && t.z > z0 && t.z < z1;
    if (on.orca) {
      v.allTables.filter(under).forEach(t => { v.waiters.forEach(w => { if (w.job === t) { w.job = null; w.path = []; w.stage = "back"; if (w.tray) w.tray.visible = false; } }); ctx.dropParty(t); });
      v.tables = v.allTables.filter(t => !under(t));
      if (T.aisles) { v.AX = T.aisles.AX; v.AZ = T.aisles.AZ; }
      if (v.id === "pizza") { if (!v.tankMeal) v.tankMeal = ctx.makeMeal(v.tables.find(t => t.seats.length === 6), 6, v.group); v.meal.group.visible = false; v.meal = v.tankMeal; } // the staff meal moves to a six
    } else { if (v.meal !== v.allMeal) v.meal.group.visible = false; v.tables = v.allTables; v.AX = v.allAX; v.AZ = v.allAZ; v.meal = v.allMeal; }
  }

  function build(v, k, make) {
    if (parts[v.id][k]) return;
    const kids = things(v), p = make(v); parts[v.id][k] = p; p.group.userData.unlock = true; v.group.add(p.group); if (v.groupSize) v.groupSize += things(v) - kids;
  }
  const FILES = { orca: () => import("./orca3d.js").then(m => m.ready.then(() => m)).then(m => v => m.orcaTank(TANKS[v.id], v, ctx)), moon: () => import("./moon3d.js").then(m => m.ready.then(() => m)).then(m => v => m.moon(SITE[v.id], v, ctx)) };
  function apply() {
    const v = ctx.V; if (!v) return;
    const w = want[v.id] || {}, now = { orca: !!w.orca, moon: !!w.moon }, was = state[v.id] || { orca: false, moon: false };
    for (const k of ["orca", "moon"]) if (now[k] && !parts[v.id][k]) { // fetch it, then come back
      now[k] = false; if (!jobs[k]) jobs[k] = FILES[k]().catch(() => { jobs[k] = null; });
      jobs[k].then(make => { if (make) { VENUE_LATER(v, k, make); } });
    }
    if (now.orca === was.orca && now.moon === was.moon) return;
    state[v.id] = now;
    for (const k in parts[v.id]) { parts[v.id][k].group.visible = now[k]; if (parts[v.id][k].on) parts[v.id][k].on(now[k], now); }
    seating(v); clearing(v); ctx.sync();
  }
  const VENUE_LATER = (v, k, make) => { build(v, k, make); if (ctx.V === v) apply(); };
  const live = () => { const v = ctx.V, on = v && state[v.id]; return on ? ["orca", "moon"].filter(k => on[k]).map(k => parts[v.id][k]) : []; };

  return {
    set(w) { want = w || {}; apply(); },
    // after each frame's people have moved, before it is drawn
    tick(dt, t) {
      const v = ctx.V; clock += dt;
      if (clock > 1) { clock = 0; const on = state[v.id]; if (on && (on.orca || on.moon) && things(v) > v.groupSize) { clearing(v); ctx.trim(); } } // props that arrived late
      for (const p of live()) p.tick(dt, t);
    },
    frame(cam) { for (const p of live()) if (p.frame) p.frame(cam); },
    tank(x, z) { const T = ctx.V && TANKS[ctx.V.id]; return !!T && this.on("orca") && x > T.x0 - 0.5 && x < T.x1 + 0.5 && z > T.z0 - 0.5 && z < T.z1 + 0.5; }, // is this spot in (or right against) the tank?
    part: k => (ctx.V && parts[ctx.V.id][k]) || null,
    on: k => !!(ctx.V && state[ctx.V.id] && state[ctx.V.id][k])
  };
}
