/* Mise: the camera operator for the 3D cameras. Someone is watching the CCTV: each camera starts on its own fixed view, drifts a little,
   then zooms in on whatever is worth seeing and cuts to a slow close shot of it, and comes back. js/room3d.js owns the rooms and calls in.
   makeLens: soft focus from the room's depth, drawn at half size and only while a close shot is on.
   makeCine: the operator. `find` lists the moments going on in this camera's room (a plate landing, a party walking in, the table being
     overheard, the chef at the oven…) with a score; `place` tries angles round the best one and keeps the clearest; `tick` runs the
     wide view, the zoom and the shots, and `aim` puts the camera there.
   makeMap: a coarse map of what is solid in a venue, read from the meshes themselves, so close shots don't end up inside a wall, a
     lamp or a plant however the rooms change.
   makeOverlay: the words and the button on the picture (css/cine.css).
   Nothing here touches the game's save or its books. */
import * as THREE from "three";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- soft focus ---------- */
export function makeLens(taps = 26) { // taps: samples in the blur; watch mode (js/watch.js) asks for more, so lamps out of focus are smooth discs
  const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const sharp = target(), soft = target();
  // how far out of focus each point is, from -1 (nearer than the subject) to 1 (behind it), kept beside its colour
  const measure = pass(`uniform sampler2D t, z; uniform float near, far, focus, open; varying vec2 vUv;
    void main(){ float d = near * far / (far - texture2D(z, vUv).x * (far - near));
      gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(9.0)), clamp((d - focus) / d * open, -1.0, 1.0)); }`,
  { t: { value: null }, z: { value: null }, near: { value: 0.2 }, far: { value: 60 }, focus: { value: 3 }, open: { value: 1 } });
  // a disc of samples; each only spreads as far as its own blur, so a sharp face doesn't smear into the soft wall behind it
  const gather = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    void main(){ vec4 c = texture2D(t, vUv); vec3 sum = c.rgb; float n = 1.0, front = 0.0;
      for (int i = 0; i < ${taps}; i++) {
        float r = sqrt((float(i) + 0.5) / ${taps}.0), a = float(i) * 2.39996; vec4 s = texture2D(t, vUv + vec2(cos(a), sin(a)) * r * px);
        float k = abs(s.a); if (s.a > c.a) k = min(k, abs(c.a) * 2.0);
        float m = smoothstep(r - 0.12, r + 0.04, k); sum += mix(sum / n, s.rgb, m); n += 1.0;
        if (s.a < c.a - 0.05 && s.a < 0.0) front += m;
      }
      gl_FragColor = vec4(sum / n, clamp(max(smoothstep(0.03, 0.22, abs(c.a)), front / ${taps / 2}.0), 0.0, 1.0)); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
  return {
    on: false, off: false,
    drop() { if (this.off) return false; this.off = true; this.on = false; return true; }, // for a phone that can't keep up
    texture: soft.texture, u: measure.uniforms,
    setSize(W, H) { for (const t of [sharp, soft]) t.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); gather.uniforms.px.value.set(0.026 * H / W, 0.026); },
    draw(room, draw) { measure.uniforms.t.value = room.texture; measure.uniforms.z.value = room.depthTexture; draw(measure, sharp); gather.uniforms.t.value = sharp.texture; draw(gather, soft); }
  };
}

/* ---------- what is solid ---------- */
const CELL = 0.2, X0 = -10.6, Y0 = 0, Z0 = -12.8, NX = 106, NY = 17, NZ = 102;
export function makeMap(group, skip) {
  const grid = new Uint8Array(NX * NY * NZ), at = (x, y, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL), k = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : i + NX * (j + NY * k); };
  const list = [];
  group.updateMatrixWorld(true);
  (function walk(o) {
    if (skip.has(o) || !o.visible && o.userData.unlock || o.userData.person || o.userData.batch) return;
    if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m.transparent || m.opacity > 0.6 && m.blending === THREE.NormalBlending && m.depthWrite) list.push(o); }
    o.children.forEach(walk);
  })(group);
  const map = {
    ready: false,
    solid(x, y, z) { const i = at(x, y, z); return i >= 0 && grid[i] > 0; },
    // work for a few milliseconds at a time; true when it's done
    work: null
  };
  function* read() {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4(); let n = 0;
    for (const o of list) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, tris = (ix ? ix.count : p.count) / 3, copies = o.isInstancedMesh ? o.count : 1;
      for (let q = 0; q < copies; q++) {
        if (o.isInstancedMesh) { o.getMatrixAt(q, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
        for (let i = 0; i < tris; i++) {
          if (++n % 400 === 0) yield;
          a.fromBufferAttribute(p, ix ? ix.getX(i * 3) : i * 3).applyMatrix4(m); b.fromBufferAttribute(p, ix ? ix.getX(i * 3 + 1) : i * 3 + 1).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix.getX(i * 3 + 2) : i * 3 + 2).applyMatrix4(m);
          if (Math.max(a.y, b.y, c.y) < 0.06 || Math.min(a.y, b.y, c.y) > 3.4 || Math.min(a.z, b.z, c.z) > 7.6 || Math.max(a.z, b.z, c.z) < Z0) continue;
          const s = Math.min(130, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c)) / (CELL * 0.8))));
          for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const w = s - u - v, k = at((a.x * w + b.x * u + c.x * v) / s, (a.y * w + b.y * u + c.y * v) / s, (a.z * w + b.z * u + c.z * v) / s); if (k >= 0) grid[k] = 1; }
        }
      }
    }
  }
  const it = read();
  map.work = ms => { if (map.ready) return true; const t = performance.now(); while (performance.now() - t < ms) if (it.next().done) { map.ready = true; return true; } return false; };
  return map;
}

/* ---------- shots worked out by hand: things that are always worth a look, with where the camera slides from and to ----------
   in: which cameras; look: what's in focus; w: how many metres of the picture's width it fills; when: which parts of the day (any if left out) */
const STILLS = {
  pizza: [
    { id: "fire", in: ["oven", "kitchen"], label: "The oven", from: [-3.35, 1.7, -2.9], to: [-3.5, 1.6, -3.2], look: [-4.95, 1.2, -5.05], w: 1.8, tint: [0.78, 0.76, 0.74], score: 1.6 },
    { id: "bottles", in: ["bar"], label: "The back bar", from: [-7.0, 1.75, 1.2], to: [-7.0, 1.7, -0.6], look: [-9.7, 1.55, -0.3], w: 2.2, score: 0.8, slide: true },
    { id: "table", in: ["dining", "dining2"], label: "Laid and waiting", still: "table", w: 0.95, when: ["closed", "prep", "meal"], score: 1.2 },
    { id: "corner", in: ["cellar"], label: "The wine corner", from: [-7.3, 1.75, -4.1], to: [-7.35, 1.6, -4.6], look: [-8.3, 1.0, -6.4], w: 1.7, score: 1.4 },
    { id: "longt", in: ["long"], label: "The long table", from: [8.1, 1.5, 6.5], to: [8.1, 1.32, 5.9], look: [8.1, 0.85, 3.0], w: 1.7, score: 1.1 }
  ],
  fine: [
    { id: "wine", in: ["cellar"], label: "The wine wall", from: [-8.0, 1.6, -4.3], to: [-8.0, 1.5, -2.9], look: [-9.8, 1.4, -3.6], w: 1.9, score: 3.6, slide: true },
    { id: "keys", in: ["dining", "dining2", "bar"], label: "The piano", from: [-3.6, 1.7, 3.0], to: [-3.9, 1.55, 3.4], look: [-5.4, 1.0, 4.8], w: 1.9, score: 1.0 },
    { id: "bottles", in: ["bar"], label: "The back bar", from: [-6.6, 1.75, 4.8], to: [-6.6, 1.65, 3.2], look: [-9.7, 1.5, 3.7], w: 2.2, score: 0.8, slide: true },
    { id: "table", in: ["dining", "dining2"], label: "Laid and waiting", still: "table", w: 0.95, when: ["closed", "prep", "meal"], score: 1.2 },
    { id: "private", in: ["private"], label: "The private room", still: "private", w: 1.5, when: ["closed", "prep", "meal", "close"], score: 1.2 },
    { id: "rail", in: ["terrace"], label: "The harbour", from: [-3.4, 2.05, -8.6], to: [-2.7, 1.95, -8.9], look: [1.4, 0.95, -11.9], w: 4.2, open: 0.3, tint: [0.97, 1, 1.05], score: 1.3 }
  ]
};
const ROOM_OF = { dining2: "dining", hero: "", title: "", top: "" };

/* ---------- the operator ---------- */
export function makeCine({ room, lens, film, warm }) {
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const seen = []; // the last few moments shown, so it doesn't sit on one table all night
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  let mode = "wide", since = 0, shot = null, next = null, run = 0, lastLook = 0, want = null, heard = null, clock = 0, tell = () => {};
  const maps = {};
  const c = { near: 1, close: false };
  let follow = true; try { follow = localStorage.getItem("mise-camera") !== "still"; } catch (e) {}

  const R = () => room(), V = () => R().V;
  function mapFor() {
    const r = R(), v = r.V, fit = `${r.orca}${r.moon}`, old = maps[v.id]; if (old && old.fit === fit && clock - old.looked < 5) return old.map; 
    const skip = new Set([v.laid, v.meal.group, v.walls.out, v.walls.street, v.walls.upper, v.candles.flames, v.candles.halos, ...v.tables.map(t => t.plates)]); let n = 0;
    (function count(o) { if (skip.has(o) || o.userData.person || o.userData.batch) return; if (o.isMesh) n++; o.children.forEach(count); })(v.group);
    // plates, wine and people come and go and don't count; the room is read again when its own things have changed (props that load late, an unlock)
    if (old && old.fit === fit && old.n === n) { old.looked = clock; return old.map; }
    maps[v.id] = { map: makeMap(v.group, skip), n, fit, at: clock, looked: clock }; return maps[v.id].map;
  }
  const people = () => { const r = R(), v = r.V; return [...v.guests, ...v.waiters, ...v.chefs, v.bartender, ...(v.pianist ? [v.pianist] : []), ...(v.smokers || []), r.blake].filter(p => p && p.g.parent && p.g.visible && !(p.wait > 0 && !p.seated && p.path.length && p.seat)); };

  /* moments: { id, label, score, w: metres across the picture, at: a function that says where the subject is now, face: which way it looks, dur, follow } */
  // nobody is filmed up close until their real figure has loaded: the stand-ins (drawnPerson) are only made for the wide view
  function find(camKey) {
    const r = R(), v = r.V, area = ROOM_OF[camKey] ?? camKey, out = [], svc = r.phase === "service" && r.open, now = performance.now() / 1000;
    if (!area || r.own || area === "street") return out;
    const add = m => { if (m.party && !m.party.every(p => p.real)) return; const i = seen.lastIndexOf(m.id); m.score += Math.random() * 0.8 - (i < 0 ? 0 : 0.8 + 0.7 * (i + 6 - seen.length)); out.push(m); };
    const name = t => /^\d/.test(t.id) ? "Table " + t.id : /^B/.test(t.id) ? "At the bar" : /^L/.test(t.id) ? "The long table" : /^T/.test(t.id) ? "On the terrace" : "The private room";
    for (const t of v.tables) {
      if (t.room !== area && !(area === "cellar" && v.id === "fine" && t.room === "dining" && t.x < -5)) continue;
      const sat = t.party.filter(p => p.seated); if (!sat.length) continue;
      const near = sat.length > 4 ? sat.slice(0, 4) : sat, top = t.top ? 0.35 : 0;
      const cx = near.reduce((s, p) => s + p.g.position.x, t.x) / (near.length + 1), cz = near.reduce((s, p) => s + p.g.position.z, t.z) / (near.length + 1);
      const say = heard === t.id && !seen.slice(-2).some(i => i.slice(1) === t.id); // not the table it has just left
      add({ id: "t" + t.id, table: t.id, label: name(t), score: 1.9 + (say ? 5 : 0) + (sat.length > 1 ? 0.4 : 0) + (sat.some(p => p.act && p.act.k === "toast") ? 2 : t.visitor ? 1.2 : 0), w: near.length > 2 ? 2.5 : 2.0, at: o => o.set(cx, 1.0 + top, cz), party: near, dur: 8, away: 0.9 });
      const plates = t.plates.children.filter(m => m.userData.food); // the plates themselves, best when they have just landed
      if (plates.length && t.course !== 4) {
        const n = Math.floor(Math.random() * plates.length), p = plates[n].position, fresh = t.broughtAt && now - t.broughtAt < 25;
        add({ id: "p" + t.id, table: t.id, label: name(t) + (fresh ? ", just served" : ", the plates"), score: 1.4 + (fresh ? 1.6 : 0) - (/^p\d|^p[BLPT]/.test(seen[seen.length - 1] || "") ? 1.5 : 0), w: 1.25, at: o => o.set(p.x, p.y + 0.02, p.z), over: true, across: [t.x - p.x, t.z - p.z], party: sat, dur: 6.5, away: 0.42, open: 0.8 });
      }
    }
    const inside = p => area === "dining" ? Math.abs(p.x) < 7 && p.z > -5 && p.z < 7 : area === "long" ? p.x > 6.4 : area === "bar" ? p.x < -6 : area === "private" ? p.x > 5.2 && p.z > 2.6 : area === "terrace" ? p.z < -7.2 : false;
    const walk = (p, id, label, score) => add({ id, label, score, w: 2.4, at: o => o.set(p.g.position.x, 1.12, p.g.position.z), who: p, party: [p], dur: 9, away: 0.4, moving: true, goal: p.path[p.path.length - 1], done: () => !p.path.length || !p.g.visible });
    for (const w of v.waiters) if (w.g.visible && !w.seated && w.job && w.stage === "out" && w.path.length && w.job.room === area) { if (Math.hypot(w.g.position.x - w.job.x, w.g.position.z - w.job.z) < 6.5) walk(w, "w" + w.job.id, "Service for " + name(w.job).replace(/^(Table|The|At|On)/, s => s.toLowerCase()), 4.6); }
    for (const g of v.guests) if (g.path.length > 1 && !g.leaving && !(g.wait > 0) && g.seat && inside(g.g.position) && inside(g.seat)) { walk(g, "arr" + Math.round(g.seat.x) + Math.round(g.seat.z), "New arrivals", 3.4); break; }
    if (r.phase === "prep" || r.phase === "close") for (const w of v.waiters) if (w.g.visible && w.busy && !w.path.length && w.last && w.last.room === area) add({ id: "lay" + w.last.id, label: r.phase === "prep" ? "Setting table " + w.last.id : "Wiping down table " + w.last.id, score: 1.6, w: 2.7, side: 1, at: o => o.set((w.g.position.x + w.last.x) / 2, 1.2, (w.g.position.z + w.last.z) / 2), party: [w], dur: 6, away: 0.7 });
    if (area === "kitchen" || area === "oven") {
      v.chefs.forEach((p, i) => { if (!p.g.visible || p.seated || (area === "oven" && i)) return;
        add({ id: "chef" + i, label: v.id === "pizza" && !i ? "The pizza chef" : p.style === "stir" ? "At the range" : "At the pass", score: 2, w: 2.1, at: o => o.set(p.g.position.x + Math.sin(p.home.ry) * 0.25, 1.36, p.g.position.z + Math.cos(p.home.ry) * 0.25), party: [p], dur: 8, away: 0.6, side: p.style === "stir" ? 1 : 0, tint: v.oven && !i ? [0.5, 0.49, 0.48] : null }); });
      if (v.passFood && v.passFood.visible && area === "kitchen") { const f = v.passFood.children.filter(m => m.isMesh && m.position.y > 0.5); if (f.length) { const p = f[Math.floor(Math.random() * f.length)].getWorldPosition(new THREE.Vector3()); add({ id: "pass", label: "On the pass", score: 1.9, w: 0.95, at: o => o.copy(p), over: true, dur: 6, away: 0.4 }); } }
    }
    if (area === "bar" && v.bartender.g.visible && !v.bartender.seated) { const p = v.bartender; add({ id: "bartender", label: "Behind the bar", score: 1.9, w: 1.8, at: o => o.set(p.g.position.x + 0.2, 1.3, p.g.position.z), party: [p], dur: 8, away: 0.7 }); }
    if (v.pianist && v.pianist.g.visible && (area === "dining" || area === "bar")) { const p = v.pianist; add({ id: "pianist", label: "The pianist", score: 2.1, w: 1.8, at: o => o.set(p.g.position.x, 1.05, p.g.position.z + 0.35), party: [p], dur: 8, away: 0.7, side: 1 }); }
    if (area === "terrace") for (const p of v.smokers || []) if (p.g.visible && p.st === "smoke") { add({ id: "smoke", label: "A smoke at the rail", score: 2.8, w: 1.9, at: o => o.set(p.spot.x + 0.2, 1.3, p.spot.z), party: [p], dur: 8, away: 0.8, side: 1, tint: [0.96, 1, 1.06] }); break; }
    if (r.phase === "meal") { const s = v.meal.seats, mid = s.reduce((o, q) => { o.x += q.x / s.length; o.z += q.z / s.length; return o; }, { x: 0, z: 0 }), staff = v.waiters.filter(w => w.seated); if (staff.length && (area === (v.id === "fine" ? "private" : "long"))) add({ id: "meal", label: "The staff meal", score: 3, w: 2.6, at: o => o.set(mid.x, 0.98, mid.z), party: staff, dur: 9, away: 0.9 }); }
    for (const s of STILLS[v.id]) if (s.in.includes(camKey) && !(r.moon && s.id === "rail") && (!s.when || s.when.includes(r.phase))) {
      if (!s.still) { add({ ...s, at: o => o.set(...s.look), dur: 8, fixed: true }); continue; }
      const ts = v.tables.filter(t => t.room === (s.still === "private" ? "private" : "dining")); if (!ts.length || !v.laid.visible) continue;
      const t = ts[Math.floor(Math.random() * ts.length)]; add({ ...s, id: s.id + t.id, at: o => o.set(t.x, 0.86, t.z), over: true, dur: 8, away: 0.4 });
    }
    return out.sort((x, y) => y.score - x.score);
  }

  /* where to stand: try angles, distances and heights round the subject, and score what each sees */
  function place(m) {
    const map = mapFor(); if (!map.ready) return null;
    if (m.fixed) return people().some(p => [m.from, m.to].some(q => Math.hypot(p.g.position.x - q[0], p.g.position.z - q[2]) < 0.75)) ? null : { from: new THREE.Vector3(...m.from), to: new THREE.Vector3(...m.to) };
    const mine = new Set(m.party || []), others = people().filter(p => !mine.has(p)).map(p => [p.g.position.x, p.g.position.z, p.seated ? 1.4 : 1.8]);
    const s = m.at(new THREE.Vector3()).clone(); if (m.moving && m.goal) s.lerp(b.set(m.goal.x, s.y, m.goal.z), 0.6);
    const own = (m.party || []).map(p => [p.g.position.x, p.g.position.z, p.g.rotation.y]), all = others.concat(m.moving ? [] : own), v = V();
    const clear = (x, y, z, stop) => { // how much is in the way between here and the subject
      const dx = s.x - x, dy = s.y - y, dz = s.z - z, d = Math.hypot(dx, dy, dz), n = Math.ceil((d - stop) / 0.14); let hit = 0;
      for (let i = 1; i < n; i++) { const k = i * 0.14 / d; if (map.solid(x + dx * k, y + dy * k, z + dz * k)) hit++; }
      for (const [px, pz, top] of others) { const k = clamp(((px - x) * dx + (pz - z) * dz) / (dx * dx + dz * dz), 0, 1); if (k > 0.03 && k < 0.97 && y + dy * k < top && Math.hypot(x + dx * k - px, z + dz * k - pz) < 0.32) hit += 4; }
      return hit;
    };
    const blocked = (x, y, z, [px, pz]) => { const dx = px - x, dy = 1.25 - y, dz = pz - z, d = Math.hypot(dx, dz); for (let i = 2; i * 0.16 < d - 0.55; i++) { const k = i * 0.16 / d; if (map.solid(x + dx * k, y + dy * k, z + dz * k)) return 1; } return 0; }; // can it see this person's face?
    const roomy = (x, y, z) => { for (const q of [0.3, -0.3]) if (map.solid(x + q, y, z) || map.solid(x, y, z + q) || map.solid(x, y + q * 0.7, z)) return false; return !map.solid(x, y, z) && others.every(p => Math.hypot(p[0] - x, p[1] - z) > 0.7) && own.every(p => Math.hypot(p[0] - x, p[1] - z) > (m.over ? 0.35 : 0.9)); };
    const behind = (x, y, z) => { const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz); let k = 0; while (k < 34 && !map.solid(s.x + dx / d * (m.away + k * 0.2), 1.5, s.z + dz / d * (m.away + k * 0.2)) && Math.abs(s.x + dx / d * k * 0.2) < 10) k++; return k * 0.2; };
    let best = null;
    const spin = Math.random() * 6.28;
    for (let i = 0; i < 18; i++) for (const d of m.over ? [1.15, 1.5, 1.9] : [2.3, 3, 3.8]) for (const h of m.over ? [0.85, 1.15] : [0.32, 0.62, 0.95]) {
      const ang = spin + i / 18 * 6.283, x = s.x + Math.sin(ang) * d, z = s.z + Math.cos(ang) * d, y = s.y + h * (m.over ? d / 1.5 : 1);
      if (y > 2.15 || Math.abs(x) > 9.6 || z > 6.6 || z < (v.id === "fine" ? -11.6 : -6.6)) continue;
      if (!roomy(x, y, z)) continue;
      const hit = clear(x, y, z, m.away); if (hit > 1) continue;
      let k = 2 - hit * 2.4 - own.reduce((n, p) => n + blocked(x, y, z, p), 0) * 0.9 + Math.min(2.2, behind(x, y, z) * 0.32) - Math.abs(d - (m.over ? 1.4 : 3)) * 0.35 - (h > 0.9 ? 0.4 : 0) + Math.random() * 0.4;
      if (m.across) { const l = Math.hypot(...m.across) || 1; k += ((x - s.x) * m.across[0] + (z - s.z) * m.across[1]) / l / d * 1.8; } // a plate is seen from over the table, not over an elbow
      for (const [px, pz] of all) { const n = ((px - x) * (s.x - x) + (pz - z) * (s.z - z)) / d; if (n > 0 && n < d - 0.3 && Math.abs((px - x) * (s.z - z) - (pz - z) * (s.x - x)) / d - 0.28 < n / d * m.w / 2) k -= 0.8; } // someone in front, filling part of the picture
      // faces: three-quarter views, and nobody's back filling the frame
      if (!m.over) for (const [px, pz, ry] of own) { const tx = x - px, tz = z - pz, l = Math.hypot(tx, tz), f = m.moving ? 0 : (Math.sin(ry) * tx + Math.cos(ry) * tz) / l; k += (m.side ? 0.9 - Math.abs(f - 0.25) * 1.6 : f > 0 ? 0.5 + f * 0.8 - (f > 0.93 ? 0.4 : 0) : f * 1.3) / own.length * 1.6; if (f < -0.2 && l < d - 0.25) { k -= 0.9; if (Math.abs((px - x) * (s.z - z) - (pz - z) * (s.x - x)) / d < 0.42) k -= 1.8; } }
      if (m.moving && m.goal) { const p = m.who.g.position, gx = m.goal.x - p.x, gz = m.goal.z - p.z, l = Math.hypot(gx, gz) || 1; k += ((x - s.x) * gx + (z - s.z) * gz) / l / d * 1.6; if (Math.hypot(p.x - x, p.z - z) < 1.3) k -= 4; if (Math.abs((p.x - x) * gz - (p.z - z) * gx) / l < 0.7) k -= 2; }
      if (!best || k > best.k) best = { k, x, y, z, d };
    }
    if (!best) return null;
    // the move: mostly a slow push, sometimes a pull or a slide, a few tenths of a metre, only where there's room for it
    const from = new THREE.Vector3(best.x, best.y, best.z), to = from.clone(), dir = s.clone().sub(from).normalize(), kind = m.moving ? 9 : Math.random();
    const reach = m.over ? 0.22 : 0.5;
    if (kind < 0.55) to.addScaledVector(dir, reach); else if (kind < 0.9) { const sx = Math.random() < 0.5 ? 1 : -1; to.x += dir.z * reach * sx; to.z -= dir.x * reach * sx; to.y += m.over ? 0 : -0.06; } else if (kind < 1) { to.addScaledVector(dir, reach); from.copy(to); to.addScaledVector(dir, -reach); }
    if (!roomy(to.x, to.y, to.z)) to.copy(from).addScaledVector(dir, 0.12);
    return { from, to };
  }

  // whoever is being filmed has walked behind something
  const hidden = map => { const d = pos.distanceTo(look), n = Math.floor((d - 0.6) / 0.15); let hit = 0; for (let i = 2; i < n; i++) { a.lerpVectors(pos, look, i * 0.15 / d); if (map.solid(a.x, a.y, a.z)) hit++; } return hit > 1; };
  // someone has walked right up to the lens
  const inFront = p => { const x = p.g.position.x - pos.x, z = p.g.position.z - pos.z, d = Math.hypot(x, z); return d < 0.5 || (d < 1.2 && (x * (look.x - pos.x) + z * (look.z - pos.z)) / d / Math.hypot(look.x - pos.x, look.z - pos.z) > 0.96); };
  function choose(only) { // the best moment that can also be filmed
    if (!mapFor().ready) return null;
    for (const m of find(R().camKey).slice(0, 5)) { if (only && m.score < only) break; const p = place(m); if (p) return Object.assign(m, p); }
    return null;
  }
  const say = () => tell(mode === "close" ? { close: true, label: shot.label, table: shot.table || null } : { close: false, label: mode === "zoom" && next ? next.label : "", table: null, zoom: mode === "zoom" });
  function go(m) { mode = m; since = 0; c.close = m === "close"; lens.on = c.close && !lens.off; film.u.tint.value.set(...(c.close && shot.tint || [1, 1, 1])); say(); }
  function cut(m) { shot = m; m.at(look); shot.mid = look.clone(); shot.start = look.clone(); shot.hand = Math.random() * 100; seen.push(m.id); if (seen.length > 6) seen.shift(); go("close"); run++; R().cutTo(); }
  function wide() { shot = next = null; run = 0; if (mode !== "wide") { go("wide"); R().cutTo(); } else say(); since = 0; lastLook = 0; }

  return {
    state: c, wide, scout: { map: mapFor, find, place }, // js/watch.js picks its close shots with the same eyes
    get following() { return follow && !quiet.matches; },
    setFollow(on) { follow = on; try { localStorage.setItem("mise-camera", on ? "follow" : "still"); } catch (e) {} wide(); },
    onShot(f) { tell = f; say(); },
    shot: () => mode === "close" && shot ? { id: shot.id, label: shot.label, table: shot.table || null } : null,
    hear(id) { heard = id; if (id && mode === "wide" && since > 1.5 && this.following) lastLook = 0; },
    tap() { want = true; }, // the player asks for a closer look, or for the next one
    can() { return !R().own && !!(ROOM_OF[R().camKey] ?? R().camKey) && R().camKey !== "street"; },
    tick(dt) {
      clock += dt; since += dt;
      const map = mapFor(); if (!map.ready) { if (map.work(3)) warm(); return; }
      if (!this.can()) { want = null; if (mode !== "wide") wide(); return; }
      if (mode === "wide") {
        if (!want && !this.following) return;
        lastLook -= dt; if (!want && (since < 2.5 || lastLook > 0)) return;
        lastLook = 1.2; next = choose(want ? 0 : since < 6 ? 4 : 0); want = want && !next && since < 4 ? want : null;
        if (next) { if (quiet.matches) cut(next); else go("zoom"); }
      } else if (mode === "zoom") { if (since > 1.35) cut(next); }
      else {
        const old = since > shot.dur || (shot.done && shot.done() && since > 3 && (shot.dur = Math.min(shot.dur, since + 1.6))), gone = shot.party && !shot.fixed && !shot.party.some(p => p.g.visible && p.g.parent);
        const crowded = since > 0.6 && !shot.over && people().some(p => !(shot.party || []).includes(p) && inFront(p));
        if (!shot.fixed && !shot.over && since > 0.8 && hidden(map)) shot.lost = (shot.lost || 0) + dt; else shot.lost = 0;
        const lost = shot.lost > 0.6 || (!shot.moving && shot.at(a).distanceTo(shot.start) > 1.1); // or has set off somewhere else, as the bartender does
        if (!old && !gone && !crowded && !lost && !want) return;
        const more = want || (run < 2 && !gone && this.following) ? choose(want ? 0 : 1.2) : null; want = null;
        if (more && more.id !== shot.id) cut(more); else wide();
      }
    },
    /* put the camera where it belongs. base: the fixed view's { pos, look, fov }. True when it is a close shot */
    aim(camera, base, dt, aspect, inside) {
      if (mode === "close") {
        const k = ease(clamp(since / (shot.dur + 1), 0, 1)), t = quiet.matches ? 0 : since + shot.hand;
        pos.lerpVectors(shot.from, shot.to, quiet.matches ? 0 : k);
        pos.x += Math.sin(t * 0.61) * 0.009 + Math.sin(t * 1.37) * 0.004; pos.y += Math.sin(t * 0.83 + 2) * 0.007; // a hand on the camera, barely
        shot.at(a); shot.mid.lerp(a, 1 - Math.exp(-dt * (shot.moving ? 4 : 1.5 + 3 * Math.min(1, a.distanceTo(shot.mid))))); look.copy(shot.mid);
        const d = pos.distanceTo(look), f = 2 * Math.atan(shot.w * (aspect < 1 ? 0.75 : 1) / 2 / d / aspect) * 180 / Math.PI;
        look.y -= shot.over ? 0.03 : 0.04;
        camera.position.copy(pos); camera.fov = clamp(f, 9, 46); camera.near = 0.22; camera.far = V().id === "fine" ? 250 : 60; camera.lookAt(look);
        const u = lens.u; u.near.value = camera.near; u.far.value = camera.far; // focus finds the subject just after the cut
        u.focus.value = quiet.matches ? d : mix(d * 0.62, d, ease(clamp(since / 0.75, 0, 1))); u.open.value = (shot.open || 1.25) * (shot.over ? 1 : 1.35);
        return true;
      }
      camera.near = inside ? 0.3 : 1; pos.set(...base.pos); look.set(...base.look); camera.fov = base.fov;
      if (!quiet.matches && follow) { // the bracket's motor: a slow sweep and a slow creep in
        const s = clock * 0.13;
        if (inside) { look.x += Math.sin(s) * 0.9; look.y += Math.sin(s * 0.7) * 0.05; }
        else { a.copy(pos).sub(look); a.applyAxisAngle(camera.up, Math.sin(s) * 0.035); pos.copy(look).add(a); look.x += Math.sin(s * 0.8) * 0.35; camera.fov *= 1 - 0.07 * (0.5 - 0.5 * Math.cos(clock * 0.19)); }
        if (mode === "zoom") { const k = ease(clamp(since / 1.35, 0, 1)); next.at(a); if (!inside) { look.lerp(a, Math.min(1, k * 1.25)); camera.fov = mix(camera.fov, camera.fov * clamp(next.w * 1.7 / base.width, 0.2, 0.6), k); } else { look.lerp(a, k); camera.fov = mix(camera.fov, 24, k); } }
      }
      camera.position.copy(pos); camera.lookAt(look); return false;
    }
  };
}

/* ---------- the words and the button on the picture ---------- */
export function makeOverlay(stage, cine) {
  const line = document.createElement("div"); line.className = "cn-line"; line.setAttribute("aria-hidden", "true");
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "cn-look"; btn.setAttribute("aria-label", "Closer look");
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.6"/></svg>';
  btn.onclick = e => { e.stopPropagation(); cine.tap(); };
  stage.addEventListener("click", () => cine.tap());
  let overlayOff = false, box = null, now = { close: false, label: "" };
  const show = () => { if (!box) return; box.classList.toggle("cn-close", now.close); box.classList.toggle("cn-zoom", !!now.zoom); line.textContent = now.label || line.textContent; btn.hidden = !cine.can(); btn.setAttribute("aria-label", now.close ? "Next close shot" : "Closer look"); };
  cine.onShot(s => { now = s; show(); });
  return { off() { line.remove(); btn.remove(); box = null; overlayOff = true; }, mount() { if (overlayOff) return; const b = stage.closest(".cctv"); if (b && (b !== box || !line.isConnected)) { box = b; b.append(line, btn); } show(); } };
}
