/* Mise: the giant orca tank in the 3D cameras (js/unlocks3d.js puts it in the room). One orca, modelled here, swims laps of the tank: its body
   bends along the path its nose has just taken, the tail beats up and down, it banks into the turns, comes up to breathe and now and then
   leaps clear out of the water while the diners throw their arms up. Everything in the water is lit and tinted by the shaders here rather than
   by the room's lamps: light from above, moving caustics, and the blue that builds up with every metre of water the camera looks through.
   About a dozen draws in all, and no lights of its own: it borrows the nearest of the room's lamps. */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import * as D from "./detail3d.js";

const ART = new URL("../art/unlocks/", import.meta.url).href, caustics = new THREE.Texture();
export const ready = new THREE.TextureLoader().loadAsync(ART + "caustics.webp").then(t => { caustics.image = t.image; caustics.wrapS = caustics.wrapT = THREE.RepeatWrapping; caustics.needsUpdate = true; });
const lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);

// a tuft of fern: narrow blades leaning out from the middle
const FROND = mergeGeometries(Array.from({ length: 7 }, (_, i) => new THREE.ConeGeometry(0.03, 0.34, 3).translate(0, 0.17, 0).scale(1, 1, 0.35).rotateX(0.45 + (i % 3) * 0.22).rotateY(i * 0.9)));
const NODES = 15;
/* ---------- the shaders: what water does to anything seen in it ---------- */
const WATER = `
  uniform vec3 lo, hi; uniform float t, lum; uniform sampler2D caus;
  float caustic(vec2 p){ return min(texture2D(caus, p * 0.34 + vec2(t * 0.021, t * 0.013)).r, texture2D(caus, p * 0.29 - vec2(t * 0.017, t * 0.024) + 0.37).r); }
  float ahead(vec3 p, vec3 d){ vec3 k = (mix(lo, hi, step(0.0, d)) - p) / (abs(d) + 1e-4) * sign(d + 1e-6); return max(0.0, min(k.x, min(k.y, k.z))); } // metres of water from p along d
  vec3 deep(float y){ float h = clamp((y - lo.y) / (hi.y - lo.y), 0.0, 1.0); return mix(vec3(0.003, 0.045, 0.085), vec3(0.012, 0.19, 0.27), h * h) * lum; }
  vec3 wetLight(vec3 c, vec3 n, vec3 p, float gloss){
    vec3 v = normalize(cameraPosition - p); float under = step(p.y, hi.y);
    float up = n.y * 0.5 + 0.5, k = caustic(p.xz + p.y * 0.35) * smoothstep(-0.1, 0.6, n.y) * under;
    vec3 l = mix(vec3(0.05, 0.13, 0.19), vec3(0.62, 0.93, 1.0), up * up) * mix(1.0, 0.75, under * (1.0 - clamp((p.y - lo.y) / (hi.y - lo.y), 0.0, 1.0)));
    l = mix(vec3(0.42, 0.36, 0.3) + vec3(0.8, 0.7, 0.56) * up, l, under); // out of the water it stands in the room's warm light
    vec3 o = c * l * 1.15 + (c * 1.3 + gloss * 0.1) * k * vec3(0.7, 1.0, 1.0);
    float f = pow(1.0 - max(dot(n, v), 0.0), 3.0), s = pow(max(dot(reflect(-v, n), normalize(vec3(0.2, 1.0, 0.25))), 0.0), 26.0);
    o += gloss * (f * vec3(0.1, 0.3, 0.38) + s * mix(vec3(1.0, 0.9, 0.75), vec3(0.45, 0.8, 0.9), under));
    o *= mix(1.0, lum, under);
    float w = under * min(ahead(p, v), distance(cameraPosition, p));
    return mix(deep(p.y) * 1.1, o, exp(-w * vec3(0.36, 0.2, 0.17)));
  }`;
const TAIL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;

/* ---------- the orca ---------- */
// built straight, nose at z = 0 and the notch of the tail at z = -1, one unit long; the shader bends it along the path
const ORCA = (() => {
  // z back from the nose, half width, half height, how far the middle sits above the line
  const P = [[0, 0.001, 0.001, -0.014], [0.006, 0.02, 0.018, -0.014], [0.025, 0.04, 0.036, -0.012], [0.06, 0.06, 0.056, -0.007], [0.11, 0.079, 0.077, -0.001], [0.18, 0.098, 0.099, 0.002], [0.27, 0.111, 0.115, 0.003], [0.37, 0.113, 0.119, 0.002], [0.47, 0.104, 0.112, 0.001], [0.57, 0.086, 0.097, 0.003],
    [0.67, 0.062, 0.076, 0.007], [0.76, 0.041, 0.056, 0.01], [0.84, 0.024, 0.041, 0.011], [0.91, 0.013, 0.027, 0.01], [0.96, 0.008, 0.014, 0.009], [0.985, 0.001, 0.003, 0.009]];
  const curve = k => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[k], 0)), false, "centripetal").getSpacedPoints(400);
  const cs = [1, 2, 3].map(curve), at = (k, z) => { const c = cs[k]; let i = 0; while (i < 399 && c[i + 1].x < z) i++; const a = c[i], b = c[i + 1]; return lerp(a.y, b.y, Math.max(0, Math.min(1, (z - a.x) / Math.max(1e-6, b.x - a.x)))); };
  const RINGS = 46, SEG = 26, pos = [], idx = [];
  for (let r = 0; r <= RINGS; r++) { const u = r / RINGS, z = 0.985 * (u * u * 0.35 + u * 0.65), w = at(0, z), h = at(1, z), y = at(2, z); for (let s = 0; s <= SEG; s++) { const a = s / SEG * Math.PI * 2; pos.push(Math.sin(a) * w, y - Math.cos(a) * h, -z); } }
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEG; s++) { const a = r * (SEG + 1) + s; idx.push(a, a + 1, a + SEG + 1, a + 1, a + SEG + 2, a + SEG + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const n = g.attributes.normal; for (let r = 0; r <= RINGS; r++) { const a = r * (SEG + 1), b = a + SEG, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  g.setAttribute("fin", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  // a fin: front and back edges from root to tip, a lens in between. out(h, c) gives the point at h up the fin and c along the chord
  const fin = (kind, rows, thick, out, side) => {
    const N = 9, p = [], ix = [], f = [];
    for (let r = 0; r <= rows; r++) for (let k = 0; k < N * 2; k++) { const up = k < N, c = up ? k / N : 2 - k / N, h = r / rows, q = out(h, c), e = thick * Math.sqrt(Math.max(0, c)) * (1 - c) * 2.6 * (1 - h * 0.8) * (r === rows ? 0 : 1) * (up ? 1 : -1); p.push(q[0] + side[0] * e, q[1] + side[1] * e, q[2]); f.push(kind); }
    for (let r = 0; r < rows; r++) for (let k = 0; k < N * 2; k++) { const a = r * N * 2 + k, b = r * N * 2 + (k + 1) % (N * 2); ix.push(a, b, a + N * 2, b, b + N * 2, a + N * 2); }
    const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); m.setIndex(ix); m.computeVertexNormals(); m.setAttribute("fin", new THREE.Float32BufferAttribute(f, 1)); return m;
  };
  const list = [g];
  list.push(fin(1, 9, 0.013, (h, c) => { const le = 0.355 + 0.115 * Math.pow(h, 1.25), te = 0.515 - 0.035 * h + 0.03 * Math.sin(h * Math.PI) * -1 + 0.012 * h * h; return [0, 0.095 + h * 0.185, -lerp(le, te, c)]; }, [1, 0])); // the tall dorsal fin of a bull
  for (const s of [-1, 1]) {
    list.push(fin(2, 8, 0.012, (h, c) => { const w = Math.sin(Math.min(1, h * 0.82 + 0.3) * Math.PI * 0.86) * 0.052 + 0.006, mid = 0.245 + h * 0.075; return [s * (0.082 + h * 0.125), -0.052 - h * 0.075, -(mid + (c - 0.5) * 2 * w)]; }, [0.5 * s, 0.86])); // the paddles
    list.push(fin(3, 8, 0.009, (h, c) => { const le = 0.9 + 0.092 * Math.pow(h, 1.1), te = 0.985 + 0.028 * Math.sin(h * Math.PI * 0.9) + 0.012 * h; return [s * h * 0.148, 0.01 + h * 0.006, -lerp(le, te, c)]; }, [0, 1])); // the flukes
  }
  return mergeGeometries(list);
})();
const orcaM = U => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U,
  vertexShader: `attribute float fin; uniform vec3 P[${NODES}], T[${NODES}], B[${NODES}]; uniform float L, flap; varying vec3 vB, vP, vN; varying float vF;
    void main(){
      vB = position; vF = fin; vec3 q = position, n = normal;
      if (fin > 1.5 && fin < 2.5) { float r = (abs(q.x) - 0.08) * 2.4 * flap; q.y += r * 0.5; q.z -= abs(r) * 0.12; }
      float s = clamp(-q.z, 0.0, 1.06) * float(${NODES - 1}) / 1.06; int i = int(min(floor(s), float(${NODES - 2}))); float f = s - float(i);
      vec3 p0 = P[i], p1 = P[i + 1], up = normalize(mix(B[i], B[i + 1], f)), a = normalize(mix(T[i], T[i + 1], f)), r = normalize(cross(up, a)); up = cross(a, r);
      vec3 c = mix(p0, p1, f) + (T[i] - T[i + 1]) * f * (1.0 - f) * -0.02;
      vP = c + (r * q.x + up * q.y) * L; vN = r * n.x + up * n.y + a * n.z;
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`,
  fragmentShader: `varying vec3 vB, vP, vN; varying float vF; ${WATER}
    float blob(vec2 p, vec2 c, vec2 r, float a){ p -= c; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; return length(p / r); }
    void main(){
      float z = -vB.z, x = abs(vB.x), y = vB.y, e = 0.05;
      vec3 black = vec3(0.012, 0.014, 0.019), white = vec3(0.86, 0.9, 0.9), c = black;
      if (vF < 0.5) {
        float g = atan(x, -(y - 0.002)); // round the body: 0 underneath, pi on top
        float w = mix(1.42, 1.18, smoothstep(0.02, 0.13, z)); w = mix(w, 0.42, smoothstep(0.17, 0.3, z)); w = mix(w, 0.62, smoothstep(0.42, 0.58, z)); w = mix(w, 0.5, smoothstep(0.72, 0.8, z)); w *= 1.0 - smoothstep(0.84, 0.92, z);
        float belly = smoothstep(e, -e, g - w);
        belly = max(belly, smoothstep(1.08, 0.92, blob(vec2(z, g), vec2(0.675, 1.02), vec2(0.1, 0.34), 0.0) + (z - 0.675) * -1.6)); // the lobe that runs up the flank
        belly = max(belly, smoothstep(1.1, 0.9, blob(vec2(z, y), vec2(0.132, 0.031), vec2(0.044, 0.0155), 0.16)) * step(0.02, x)); // the patch behind the eye
        c = mix(black, white, belly);
        float saddle = smoothstep(1.15, 0.7, blob(vec2(z, 3.14159 - g), vec2(0.565, 0.35), vec2(0.075, 0.62), 0.0)) * (1.0 - smoothstep(0.0, 0.12, 0.18 - (3.14159 - g)) * 0.4);
        c = mix(c, vec3(0.2, 0.22, 0.24), saddle * 0.75);
        c = mix(c, vec3(0.004), smoothstep(0.018, 0.0, abs(g - w)) * step(z, 0.115) * 0.8); // the mouth
        c = mix(c, vec3(0.05), smoothstep(0.0065, 0.004, length(vec2(z - 0.083, y - 0.013))));
        c += vec3(0.5) * smoothstep(0.0028, 0.0012, length(vec2(z - 0.081, y - 0.0155)));
      } else if (vF > 2.5) c = mix(black, white, smoothstep(0.0, 0.3, -vN.y) * smoothstep(0.02, 0.05, x) * smoothstep(0.142, 0.125, x) * 0.85);
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      gl_FragColor = vec4(wetLight(c, n, vP, 1.0), 1.0); ${TAIL}
    }` });

/* ---------- the tank ---------- */
export function orcaTank(T, v, ctx) {
  const fine = v.id === "fine", group = new THREE.Group(), Y0 = 0.42, TOP = T.h, SURF = TOP - 0.2;
  const W = T.x1 - T.x0, Z = T.z1 - T.z0, cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2, alongX = W > Z, LONG = Math.max(W, Z), WIDE = Math.min(W, Z);
  const to = (u, w) => alongX ? [cx + u, cz + w] : [cx + w, cz + u]; // along the tank, across it
  const shared = { lo: { value: new THREE.Vector3(T.x0, Y0, T.z0) }, hi: { value: new THREE.Vector3(T.x1, SURF, T.z1) }, t: { value: 0 }, lum: { value: 1 }, caus: { value: caustics } };
  const add = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };

  /* the case: a plinth, brass posts and rails, planting and lamps along its foot */
  const k = D.kit(group), BR = fine ? 0x86642c : 0xb08a42, base = fine ? 0x16261f : 0x6e2f22;
  k.matte(base, D.BOX, cx, Y0 / 2 - 0.03, cz, 0, W + 0.16, Y0 - 0.06, Z + 0.16);
  for (const y of [0.06, Y0 - 0.02]) k.matte(BR, D.BOX, cx, y, cz, 0, W + 0.22, 0.05, Z + 0.22);
  const bays = Math.round(LONG / 2.4);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= bays; i++) { const [x, z] = to((i / bays - 0.5) * LONG, s * WIDE / 2); k.matte(BR, D.BOX, x, (Y0 + TOP) / 2, z, 0, i % bays ? 0.05 : 0.1, TOP - Y0, i % bays ? 0.05 : 0.1); }
    let [x, z] = to(0, s * WIDE / 2); k.matte(BR, D.BOX, x, TOP, z, 0, alongX ? LONG + 0.12 : 0.1, 0.09, alongX ? 0.1 : LONG + 0.12);
    [x, z] = to(s * LONG / 2, 0); k.matte(BR, D.BOX, x, TOP, z, 0, alongX ? 0.1 : WIDE + 0.12, 0.09, alongX ? WIDE + 0.12 : 0.1);
    for (let i = 0; i < bays; i++) { // a trough of ferns in each bay, and a small lamp between
      const u = ((i + 0.5) / bays - 0.5) * LONG, [a, b] = to(u, s * (WIDE / 2 + 0.15));
      k.matte(0x2a1a10, D.BOX, a, 0.12, b, 0, alongX ? 1.7 : 0.16, 0.22, alongX ? 0.16 : 1.7);
      for (let j = 0; j < 8; j++) { const [p, q] = to(u + (j / 7 - 0.5) * 1.55, s * (WIDE / 2 + 0.15 + D.rnd(-0.03, 0.03))); k.matte([0x2f5a30, 0x47753a, 0x3a6a4a][j % 3], FROND, p, 0.22, q, D.rnd(0, 6), 1, D.rnd(0.8, 1.25), 1); if (j % 4 === 1) k.matte(fine ? 0xf4ead8 : 0xe0603a, D.BALL, p, 0.4, q, 0, 0.06, 0.05, 0.06); }
    }
  }
  { // the feeding deck at one end, with a ladder, a bucket of fish and a board to dive from
    const e = LONG / 2, deck = (u, w, y, lu, lw, h, c) => { const [x, z] = to(u, w); k.matte(c, D.BOX, x, y, z, 0, alongX ? lu : lw, h, alongX ? lw : lu); };
    deck(-e + 0.3, 0, TOP + 0.07, 0.7, WIDE + 0.1, 0.05, 0x8a5a34); deck(-e + 0.95, 0, TOP + 0.13, 1.1, 0.34, 0.04, 0xf1e4cc); deck(-e + 1.44, 0, TOP + 0.155, 0.12, 0.34, 0.02, 0xb2432b);
    const [bx, bz] = to(-e + 0.25, WIDE * 0.3); k.metal(0xd6d9dc, D.lathe([[0.001, 0], [0.09, 0], [0.13, 0.22], [0.12, 0.22], [0.085, 0.02], [0.001, 0.02]]), bx, TOP + 0.1, bz);
    for (let i = 0; i < 5; i++) k.metal(0x9fc0d0, D.BALL, bx + D.rnd(-0.06, 0.06), TOP + 0.31, bz + D.rnd(-0.06, 0.06), D.rnd(0, 6), 0.16, 0.05, 0.05, 0, 0.7);
    for (const w of [-0.18, 0.18]) { const [x, z] = to(-e - 0.1, w - WIDE * 0.25); k.metal(BR, D.CYL, x, TOP / 2 + 0.25, z, 0, 0.035, TOP + 0.5, 0.035); }
    for (let y = 0.3; y < TOP; y += 0.3) { const [x, z] = to(-e - 0.1, -WIDE * 0.25); k.matte(BR, D.BOX, x, y, z, 0, alongX ? 0.03 : 0.36, 0.03, alongX ? 0.36 : 0.03); }
  }
  D.finishKits();

  /* the bottom: sand, rocks, a drowned Roman column or two, amphorae, and kelp that leans with the water */
  {
    let rock = null; const sand = new THREE.PlaneGeometry(W, Z, Math.round(W * 3), Math.round(Z * 3));
    const list = [], c = new THREE.Color(), put = (geo, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, sway = 0) => {
      const soft = geo === rock || geo === sand, g0 = geo.clone(); if (soft) g0.computeVertexNormals(); const g = g0.index ? g0.toNonIndexed() : g0; g.scale(sx, sy, sz); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); if (!soft) g.computeVertexNormals();
      const n = g.attributes.position.count, col = new Float32Array(n * 3), w = new Float32Array(n); c.setHex(hex); for (let i = 0; i < n; i++) { const f = 0.85 + Math.random() * 0.2; col.set([c.r * f, c.g * f, c.b * f], i * 3); w[i] = sway ? Math.max(0, g.attributes.position.getY(i) - Y0) : 0; }
      const o = new THREE.BufferGeometry(); o.setAttribute("position", g.attributes.position); o.setAttribute("normal", g.attributes.normal); o.setAttribute("color", new THREE.BufferAttribute(col, 3)); o.setAttribute("sway", new THREE.BufferAttribute(w, 1)); list.push(o);
    };
    sand.rotateX(-Math.PI / 2); { const p = sand.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.05 + Math.sin(p.getX(i) * 2.1 + p.getZ(i)) * 0.025 + Math.sin(p.getZ(i) * 3.3) * 0.02); }
    put(sand, 0x8a7c5e, cx, Y0, cz, 1, 1, 1);
    rock = mergeVertices(new THREE.IcosahedronGeometry(1, 2).deleteAttribute("uv").deleteAttribute("normal")); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.82 + 0.3 * Math.abs(Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 + y)); p.setXYZ(i, x * f, y * f, z * f); } }
    const E = LONG / 2, blades = (u, w, n) => { for (let i = 0; i < n; i++) { const h = rand(0.9, SURF - Y0 - 0.5), g = new THREE.PlaneGeometry(0.11, h, 1, 7).translate(0, h / 2, 0), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setZ(j, Math.sin(y * 7 + i) * 0.045); p.setX(j, p.getX(j) * (1 - y / h * 0.7) * (1 + 0.35 * Math.sin(y * 26))); } const [x, z] = to(u + rand(-0.22, 0.22), w + rand(-0.1, 0.1)); put(g, [0x5a7a2a, 0x3f6a34, 0x7a8a34][i % 3], x, Y0, z, 1, 1, 1, 0, rand(0, 6), 0, 1); } };
    for (const [u, w, s] of [[-E + 0.45, -0.32, 0.5], [-E + 0.9, 0.36, 0.3], [E - 0.45, 0.3, 0.52], [E - 1.0, -0.38, 0.32], [E * 0.3, 0.42, 0.24], [-E * 0.35, -0.42, 0.26], [0.1, 0.02, 0.18]]) { const [x, z] = to(u, w * WIDE); put(rock, 0x4a5458, x, Y0 + s * 0.2, z, s * 1.2, s * 0.85, s, 0, u * 3); put(rock, 0x5d6660, x + s * 0.7, Y0 + 0.04, z + s * 0.3, s * 0.5, s * 0.4, s * 0.45, 0, u); }
    const drum = new THREE.CylinderGeometry(0.13, 0.15, 1, 12), [px, pz] = to(E * 0.55, -0.33 * WIDE), [qx, qz] = to(E * 0.18, -0.3 * WIDE);
    put(drum, 0xd9d0c0, px, Y0 + 0.5, pz, 1, 1, 1); put(D.BOX, 0xd9d0c0, px, Y0 + 1.03, pz, 0.38, 0.09, 0.38); put(drum, 0xcfc6b4, qx, Y0 + 0.17, qz, 1, 1.1, 1, Math.PI / 2 - 0.04, alongX ? 1.2 : 0.3);
    const jar = D.lathe([[0.001, 0], [0.04, 0.02], [0.13, 0.22], [0.14, 0.32], [0.06, 0.44], [0.05, 0.54], [0.075, 0.56], [0.001, 0.56]], 12);
    for (const [u, w, r] of [[-E * 0.6, 0.34, 1.35], [-E * 0.52, 0.28, 0.2], [E * 0.72, 0.1, 1.2]]) { const [x, z] = to(u, w * WIDE); put(jar, 0xb0653c, x, Y0 + (r > 1 ? 0.14 : 0.02), z, 1, 1, 1, r, u); }
    for (const [u, w, h, s] of [[-E + 1.5, 0.4, 0xd8604a, 1], [E * 0.42, 0.36, 0xe08a4a, 0.8], [E - 1.5, -0.36, 0xc85a8a, 1], [-E * 0.15, 0.4, 0xd8a04a, 0.7]]) for (let i = 0; i < 9; i++) { const [x, z] = to(u + rand(-0.2, 0.2), w * WIDE + rand(-0.12, 0.12)), q = rand(0.14, 0.34) * s; put(D.CYL, h, x, Y0 + q / 2, z, 0.05, q, 0.05, rand(-0.4, 0.4), 0, rand(-0.4, 0.4)); put(D.BALL, h, x, Y0 + q, z, 0.09, 0.09, 0.09); }
    for (const [u, w, n] of [[-E + 0.35, 0.36, 7], [E - 0.35, -0.36, 7], [-E * 0.42, -0.42, 4], [E * 0.36, 0.43, 4], [0, 0.44, 3]]) blades(u, w * WIDE, n);
    add(new THREE.Mesh(mergeGeometries(list), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared,
      vertexShader: `attribute vec3 color; attribute float sway; uniform float t; varying vec3 vP, vN, vC; void main(){ vec3 p = position; p.x += sin(t * 0.8 + p.z * 2.0 + sway * 1.6) * sway * 0.09; p.z += cos(t * 0.63 + p.x * 2.0 + sway * 1.3) * sway * 0.07; vP = p; vN = normal; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying vec3 vP, vN, vC; ${WATER} void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(wetLight(vC, n, vP, 0.12), 1.0); ${TAIL} }` })));
  }

  /* small fish, each shoal circling its own corner */
  {
    const n = 44, f = new THREE.InstancedBufferGeometry(), b = new THREE.OctahedronGeometry(1, 1), tail = new THREE.BufferGeometry(); b.scale(0.022, 0.034, 0.085);
    tail.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.07, 0, 0.04, -0.125, 0, -0.04, -0.125], 3)); tail.setAttribute("normal", new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); b.deleteAttribute("uv");
    const g = mergeGeometries([b, tail]); f.setAttribute("position", g.attributes.position); f.setAttribute("normal", g.attributes.normal); f.instanceCount = n;
    const a = new Float32Array(n * 4), h = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = i % 4, [x, z] = to((s - 1.5) / 4 * LONG * 1.02, (s % 2 ? 0.16 : -0.16) * WIDE); a.set([x + rand(-0.08, 0.08), Y0 + rand(0.45, 1.05) + (s === 1 ? 0.4 : 0), z, Math.floor(i / 4) * 0.32 + rand(0, 0.2)], i * 4); h.set([rand(0.5, 0.95), rand(0.16, 0.3) * WIDE, (s % 2 ? 1 : -1) * rand(0.42, 0.5), s], i * 4); }
    f.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4)); f.setAttribute("h", new THREE.InstancedBufferAttribute(h, 4));
    add(new THREE.Mesh(f, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared,
      vertexShader: `attribute vec4 a, h; uniform float t; varying vec3 vP, vN, vC; const float AX = ${alongX ? "1.0" : "0.0"};
        void main(){ float q = t * h.z + a.w; vec2 r = mix(h.yx, h.xy, AX); vec3 o = a.xyz + vec3(cos(q) * r.x, sin(t * 0.7 + a.w * 5.0) * 0.07, sin(q) * r.y), d = normalize(vec3(-sin(q) * r.x, 0.0, cos(q) * r.y) * sign(h.z)), s = vec3(d.z, 0.0, -d.x);
          vec3 p = position; p.x += sin(t * 9.0 + a.w * 20.0 + p.z * 26.0) * 0.012 * (1.0 - p.z * 6.0); vP = o + s * p.x + vec3(0.0, p.y, 0.0) + d * p.z; vN = s * normal.x + vec3(0.0, normal.y, 0.0) + d * normal.z;
          vC = h.w < 0.5 ? vec3(0.95, 0.42, 0.08) : h.w < 1.5 ? vec3(0.75, 0.82, 0.88) : h.w < 2.5 ? vec3(0.98, 0.78, 0.16) : vec3(0.35, 0.62, 0.95); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      fragmentShader: `varying vec3 vP, vN, vC; ${WATER} void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(wetLight(vC, n, vP, 0.5), 1.0); ${TAIL} }` })));
  }

  /* the water itself: the far side of it first (the blue, and shafts of light), later its surface, last the glass */
  const box = new THREE.BoxGeometry(W, SURF - Y0, Z).translate(cx, (SURF + Y0) / 2, cz), POSV = "varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  add(new THREE.Mesh(box, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: shared, vertexShader: POSV,
    fragmentShader: `varying vec3 vP, vN; ${WATER}
      void main(){ vec3 v = normalize(cameraPosition - vP); float w = ahead(vP + v * 0.001, v); vec3 m = vP + v * w * 0.5; float h = clamp((m.y - lo.y) / (hi.y - lo.y), 0.0, 1.0);
        vec3 c = deep(m.y) * 1.15; float a = 1.0 - exp(-w * 0.75), s = 0.0;
        for (int i = 0; i < 3; i++) { vec3 q = vP + v * w * (0.2 + 0.3 * float(i)); float y = hi.y - q.y; s += caustic((q.xz + vec2(0.35, 0.2) * y) * 0.55) * exp(-y * 0.55); } // shafts of light, sampled at three depths
        c += vec3(0.08, 0.42, 0.5) * s * 0.5 * lum * min(1.0, w);
        gl_FragColor = vec4(c, clamp(a + s * 0.1, 0.0, 0.93)); ${TAIL} }` })), 1);
  const topG = new THREE.PlaneGeometry(W, Z, Math.round(W * 6), Math.round(Z * 6)).rotateX(-Math.PI / 2).translate(cx, SURF, cz), rings = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)); let ringAt = 0;
  add(new THREE.Mesh(topG, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: Object.assign({ rings: { value: rings } }, shared),
    vertexShader: `uniform float t; uniform vec4 rings[4]; varying vec3 vP; varying vec3 vN; varying float vF;
      float hgt(vec2 p, out float f){ f = 0.0; float h = 0.018 * sin(p.x * 3.1 + t * 1.7) + 0.016 * sin(p.y * 3.7 - t * 1.4 + p.x) + 0.008 * sin((p.x + p.y) * 7.0 + t * 2.9);
        for (int i = 0; i < 4; i++) { float age = t - rings[i].z, d = distance(p, rings[i].xy), e = exp(-age * 1.1) * rings[i].w, k = exp(-pow((d - age * 1.5) * 2.2, 2.0)); h += e * (0.2 * k * cos((d - age * 1.5) * 6.0) + 0.1 * exp(-d * d * 3.0) * sin(age * 9.0)); f += e * (k * 0.7 + 1.4 * exp(-d * d * (1.0 + age))); } return h; }
      void main(){ vec3 p = position; float f, g; p.y += hgt(p.xz, f); vF = f; float a = hgt(p.xz + vec2(0.05, 0.0), g), b = hgt(p.xz + vec2(0.0, 0.05), g), c = p.y - position.y; vN = normalize(vec3(c - a, 0.05, c - b)); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vP, vN; varying float vF; ${WATER}
      void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN + vec3(caustic(vP.xz * 1.4) - 0.2, 0.0, caustic(vP.zx * 1.3 + 0.4) - 0.2) * 0.3); float f = pow(1.0 - abs(dot(n, v)), 3.0);
        vec3 r = reflect(-v, n); float s = pow(max(dot(r, normalize(vec3(-0.35, 1.0, -0.5))), 0.0), 60.0) + 0.7 * pow(max(dot(r, normalize(vec3(0.5, 0.9, -0.3))), 0.0), 90.0);
        float k = caustic(vP.xz * 0.9); float foam = clamp(vF * (0.35 + texture2D(caus, vP.xz * 1.1 + t * 0.05).r * 1.6), 0.0, 1.0);
        vec3 c = vec3(0.02, 0.2, 0.28) * lum + vec3(0.35, 0.8, 0.9) * k * k * 0.3 * lum + vec3(1.0, 0.82, 0.6) * s * 0.7; c = mix(c, vec3(0.55, 0.68, 0.72), foam);
        gl_FragColor = vec4(c, clamp(0.14 + f * 0.5 + k * k * 0.1 + s * 0.6 + foam, 0.0, 1.0)); ${TAIL} }` })), 4);
  const glass = new THREE.BoxGeometry(W + 0.03, TOP - Y0, Z + 0.03).translate(cx, (TOP + Y0) / 2, cz); glass.setIndex(Array.from(glass.index.array).filter((_, i) => i < 12 || i >= 24)); // sides only: it is open at the top
  add(new THREE.Mesh(glass, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared, vertexShader: POSV,
    fragmentShader: `varying vec3 vP, vN; ${WATER} void main(){ vec3 v = normalize(cameraPosition - vP); float f = pow(1.0 - abs(dot(normalize(vN), v)), 2.5), u = dot(vP, vec3(0.55, 0.8, 0.55)), s = smoothstep(0.42, 0.5, fract(u * 0.21)) * smoothstep(0.66, 0.58, fract(u * 0.21)) + 0.5 * smoothstep(0.71, 0.73, fract(u * 0.21)) * smoothstep(0.78, 0.76, fract(u * 0.21));
      vec3 c = vec3(0.5, 0.7, 0.75) * (0.012 + f * 0.12) + vec3(0.9, 0.95, 1.0) * s * 0.022; gl_FragColor = vec4(c, 1.0); ${TAIL} }` })), 5);

  /* the light it throws on the floor round about */
  {
    const m = 3.4, g = new THREE.PlaneGeometry(W + m * 2, Z + m * 2).rotateX(-Math.PI / 2).translate(cx, 0.024, cz);
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared, vertexShader: POSV,
      fragmentShader: `varying vec3 vP, vN; ${WATER} void main(){ vec2 d = max(max(lo.xz - vP.xz, vP.xz - hi.xz), 0.0); float r = length(d), a = exp(-r * 0.95) * smoothstep(${m.toFixed(1)}, 1.4, r) * step(0.001, r) * step(abs(vP.x), 9.95) * step(abs(vP.z), 6.98), k = caustic(vP.xz * 0.62);
        gl_FragColor = vec4(vec3(0.05, 0.42, 0.52) * a * (0.32 + 2.6 * k * k) * lum, 1.0); ${TAIL} }` })), 3);
  }

  /* bubbles from the bottom, and the spray of a leap */
  const dots = (n, order, uniforms, vert, frag) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute("s", new THREE.BufferAttribute(s, 4)); return add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign(uniforms, shared), vertexShader: vert, fragmentShader: frag })), order); };
  const scale = { value: 600 };
  dots(90, 3, { scale }, `attribute vec4 s; uniform float t, scale; uniform vec3 lo, hi; varying float a; void main(){ float col = floor(s.x * 5.0), y = fract(s.y + t * (0.1 + s.z * 0.07)); vec2 c = mix(lo.xz, hi.xz, vec2(fract(col * 0.37 + 0.13), fract(col * 0.61 + 0.2)) * 0.86 + 0.07); vec3 p = vec3(c.x + sin(t * 2.0 + s.w * 40.0) * 0.05 + (s.z - 0.5) * 0.14, mix(lo.y, hi.y, y), c.y + cos(t * 1.7 + s.w * 30.0) * 0.05 + (s.w - 0.5) * 0.14);
    a = smoothstep(0.0, 0.1, y) * 0.75; vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (0.022 + s.w * 0.035) * (0.6 + y * 0.6) * scale / -m.z; }`,
    `uniform float lum; varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float r = smoothstep(0.55, 0.9, d) * 0.7 + 0.18 + smoothstep(0.35, 0.0, length(gl_PointCoord - vec2(0.35, 0.32))); gl_FragColor = vec4(vec3(0.6, 0.92, 1.0) * lum, r * a * smoothstep(1.0, 0.9, d)); ${TAIL} }`);
  const DROPS = 150, drops = Array.from({ length: DROPS }, () => ({ life: 0 })), spray = dots(DROPS, 6, { scale }, `attribute vec4 s; uniform float scale; varying float a; void main(){ vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; a = s.x; gl_PointSize = s.y * scale / -m.z; }`,
    `varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.82, 0.95, 1.0), a * smoothstep(1.0, 0.3, d)); ${TAIL} }`);
  let dropAt = 0;
  const gravity = () => ctx.on("moon") ? 1.9 : 7.5;
  const splash = (x, z, n, power, puff) => {
    if (!puff) { rings[ringAt++ % 4].set(x, z, shared.t.value, Math.min(1.4, power * 0.42)); }
    for (let i = 0; i < n; i++) { const d = drops[dropAt++ % DROPS], a = rand(0, 6.28), r = rand(0.1, 0.55) * (puff ? 0.25 : 1); Object.assign(d, { x: x + Math.sin(a) * r, y: SURF + 0.03, z: z + Math.cos(a) * r, vx: Math.sin(a) * rand(0.2, 1.1) * power * 0.55, vz: Math.cos(a) * rand(0.2, 1.1) * power * 0.55, vy: rand(0.5, 1.25) * power * (puff ? 1.5 : 1), life: puff ? 0.9 : 2.2, max: puff ? 0.9 : 2.2, size: puff ? rand(0.1, 0.22) : rand(0.035, 0.11), puff }); }
  };

  /* the swim: laps of the tank, up and down as it goes */
  const U = Object.assign({ P: { value: [] }, T: { value: [] }, B: { value: [] }, L: { value: T.len }, flap: { value: 0 } }, shared), N = NODES;
  for (const n of ["P", "T", "B"]) for (let i = 0; i < N; i++) U[n].value.push(new THREE.Vector3());
  add(new THREE.Mesh(ORCA, orcaM(U)));
  const R = WIDE / 2 - T.len * 0.135, A = LONG / 2 - R - T.len * 0.13, LAP = 4 * A + 2 * Math.PI * R, girth = T.len * 0.125;
  const track = q => { // metres round the lap to a place along and across the tank
    q = ((q % LAP) + LAP) % LAP; const w = x => R * (1 - 0.55 * Math.sin(Math.PI * x) ** 2);
    if (q < 2 * A) return [-A + q, w(q / 2 / A)]; q -= 2 * A;
    if (q < Math.PI * R) return [A + Math.sin(q / R) * R, Math.cos(q / R) * R]; q -= Math.PI * R;
    if (q < 2 * A) return [A - q, -w(q / 2 / A)]; q -= 2 * A;
    return [-A - Math.sin(q / R) * R, -Math.cos(q / R) * R];
  };
  let q = 0.1, y = Y0 + 1.1, speed = 1, beat = 0, roll = 0, leap = null, rest = 5, over = false, tailOver = false, blow = 0, cheer = 0, leaps = 0; const splashAt = new THREE.Vector3();
  const trail = []; // where the nose has been, newest first: x, y, z and how far it had swum
  let swum = 0;
  const lowest = Y0 + girth + 0.12, highest = SURF - girth * 0.95;
  const cruise = q => lerp(lowest, highest, 0.5 + 0.34 * Math.sin(q * 0.31) + 0.22 * Math.sin(q * 0.173 + 1.3));
  function advance(d) { // move the nose d metres
    const far = 0.03, n = Math.max(1, Math.ceil(d / far));
    for (let i = 0; i < n; i++) {
      const s = d / n, y0 = y; let want;
      if (leap) { leap.at += s * leap.k; const u = leap.at / leap.span; if (u >= 1) leap = null; else want = leap.y0 + (leap.y1 - leap.y0) * u + leap.h * Math.sin(Math.PI * u) ** 2; }
      if (!leap) want = lerp(y, cruise(q), Math.min(1, s * 1.2));
      const dy = want - y, flat = leap ? s / Math.sqrt(1 + Math.min(9, (dy / (s * leap.k)) ** 2)) : s; // steep climbs cover less ground
      if (leap) { leap.at += (flat - s) * leap.k; const u = Math.max(0, leap.at / leap.span); want = leap.y0 + (leap.y1 - leap.y0) * u + leap.h * Math.sin(Math.PI * u) ** 2; }
      q += flat; y = want; const [a, b] = track(q), [x, z] = to(a, b); swum += Math.hypot(flat, y - y0); trail.unshift([x, y, z, swum]);
    }
    while (trail.length > 2 && swum - trail[trail.length - 1][3] > T.len * 1.25) trail.pop();
  }
  const place = (back, out) => { const d = swum - back; let i = 0; while (i < trail.length - 2 && trail[i + 1][3] > d) i++; const a = trail[i], b = trail[i + 1], k = Math.max(0, Math.min(1, (a[3] - d) / Math.max(1e-6, a[3] - b[3]))); return out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); };
  const side = new THREE.Vector3(), up = new THREE.Vector3(), Yup = new THREE.Vector3(0, 1, 0);
  function swim(dt, t) {
    const inLap = ((q % LAP) + LAP) % LAP, half = LAP / 2, along = inLap % half; // how far into this half of the lap
    rest -= dt;
    if (!leap && rest <= 0 && along > 0.05 && along < 0.5) { const span = Math.min(2 * A - 0.9, T.len * 1.85), low = ctx.on("moon"); leap = { at: 0, k: 1, span, y0: y, y1: lowest + 0.35, h: (SURF - y) + T.len * (low ? 0.62 : 0.42) }; rest = rand(16, 28); }
    const target = leap ? (ctx.on("moon") ? 2.1 : 3.4) : along > 2 * A ? 0.95 : 1.15 + 0.25 * Math.sin(t * 0.3); speed = lerp(speed, target, Math.min(1, dt * 1.6));
    advance(Math.min(0.3, speed * dt)); beat += dt * (1.9 + speed * 1.5);
    const turn = along > 2 * A - 0.4 ? 1 : 0; roll = lerp(roll, turn * 0.55 + Math.sin(t * 0.23) * 0.16 + (leap ? 0.35 * Math.sin(Math.PI * leap.at / leap.span) : 0), Math.min(1, dt * 1.5));
    const P = U.P.value, Tn = U.T.value, B = U.B.value, amp = T.len * (leap ? 0.05 : 0.036);
    for (let i = 0; i < N; i++) place(i / (N - 1) * 1.06 * T.len, P[i]);
    for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)]; Tn[i].subVectors(a, b).normalize(); side.crossVectors(Yup, Tn[i]).normalize(); up.crossVectors(Tn[i], side); B[i].copy(up).multiplyScalar(Math.cos(roll)).addScaledVector(side, -Math.sin(roll)); }
    for (let i = 0; i < N; i++) { const s = i / (N - 1), w = 0.12 + s * s * 1.6; P[i].addScaledVector(B[i], Math.sin(beat - s * 3.3) * amp * w); } // cetaceans beat up and down, not side to side
    for (let i = 0; i < N; i++) Tn[i].subVectors(P[Math.max(0, i - 1)], P[Math.min(N - 1, i + 1)]).normalize();
    U.flap.value = 0.12 + Math.sin(beat * 0.5) * 0.16 + (leap ? 0.5 : 0);
    // through the surface: going up, coming down, and the tail after it
    const nose = P[1].y > SURF, tail = P[N - 3].y > SURF;
    if (nose !== over) { over = nose; if (leap || !nose) { splash(P[1].x, P[1].z, nose ? 34 : 62, nose ? 2.4 : 3.1); if (nose) { cheer = 3.4; leaps++; splashAt.set(P[1].x, 2, P[1].z); } } }
    if (tail !== tailOver) { tailOver = tail; splash(P[N - 3].x, P[N - 3].z, 22, 1.8); }
    blow -= dt; if (!leap && blow <= 0 && P[2].y > highest - 0.12) { blow = 7; splash(P[2].x, P[2].z, 16, 1.0, true); } // a breath at the top
  }
  for (let i = 0; i < 160; i++) advance(0.03);

  // borrow the nearest of the room's lamps for the glow it throws on people
  const lamps = v.lights.filter(l => l.isPointLight && l !== v.oven).map(l => { l.userData.home = l.userData.home || l.position.clone(); l.userData.hue = l.userData.hue === undefined ? l.color.getHex() : l.userData.hue; l.userData.reach = l.userData.reach || l.distance; return l; });
  const near = lamps.map(l => ({ l, d: Math.hypot(Math.max(T.x0 - l.userData.home.x, 0, l.userData.home.x - T.x1), Math.max(T.z0 - l.userData.home.z, 0, l.userData.home.z - T.z1)) })).sort((a, b) => a.d - b.d).slice(0, fine ? 2 : 1).map(({ l }, i) => ({ l, was: { home: l.userData.home, hue: l.userData.hue, base: l.userData.base, reach: l.userData.reach }, i }));

  // the camera that follows it: outside the glass, a little above the water line's middle, always turning toward the orca
  const eye = { u: 0, y: 1.8, up: 0 }, view = { pos: [0, 0, 0], look: [0, 0, 0], width: fine ? 6.4 : 7.4, fov: 28 };
  function follow(k) {
    const c = U.P.value[4]; eye.u = lerp(eye.u, Math.max(-1, Math.min(1, (alongX ? c.x - cx : c.z - cz) / (LONG / 2))) * (LONG / 2 - 2.1), k); eye.y = lerp(eye.y, Math.max(1.75, Math.min(3, c.y)), k * 1.5);
    const [a, b] = to(eye.u, 0), [x, z] = to(eye.u * 0.72, 9.5); eye.up = lerp(eye.up, Math.max(0, c.y - SURF), k); view.look = [a, fine ? 1.75 + eye.up * 0.9 : eye.y - 0.1, b]; view.pos = [x, fine ? 1.75 : 5.2, z]; // at Il Margine it sits at a diner's eye level, under the chandeliers
  }
  follow(1);
  return {
    group,
    on(on) { v.camsWere = v.camsWere || { long: v.cams.long, orca: v.cams.orca }; if (!fine) v.cams.long = on ? view : v.camsWere.long; if (on) v.cams.orca = view; else delete v.cams.orca; near.forEach(({ l, was, i }) => { const [x, z] = fine ? to((i ? 1 : -1) * LONG * 0.27, WIDE / 2 + 1.7) : to(0, -WIDE / 2 - 0.9); Object.assign(l.userData, on ? { home: new THREE.Vector3(x, fine ? 2.3 : 1.7, z), hue: 0x58c8e0, base: was.base * (fine ? 0.8 : 1.25), reach: was.reach } : was); }); },
    whale: { get at() { return U.P.value[4]; }, get leaping() { return !!leap; }, soon() { rest = 0; } }, // for js/watch.js: where it is, and a leap on its next straight
    view, // the tank's own camera: low and close, drifting along with the orca
    frame(cam) { scale.value = ctx.pixels() / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)); },
    tick(dt, t) {
      shared.t.value = t; const ph = ctx.phase; shared.lum.value = lerp(shared.lum.value, ph === "closed" ? 0.62 : ph === "close" ? 0.85 : 1.05, Math.min(1, dt * 2)); // at night the tank is the only light left on
      swim(dt, t); if (ctx.camKey === "long" || ctx.camKey === "orca") { follow(Math.min(1, dt * 0.9)); ctx.reframe(); }
      const p = spray.geometry.attributes.position, s = spray.geometry.attributes.s, g = gravity(); let any = false;
      drops.forEach((d, i) => { if (d.life <= 0) { s.setX(i, 0); return; } any = true; d.life -= dt; d.vy -= g * (d.puff ? 0.12 : 1) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const inside = d.x > T.x0 && d.x < T.x1 && d.z > T.z0 && d.z < T.z1; if (!d.puff && d.y < (inside ? SURF : 0.03)) d.life = 0; p.setXYZ(i, d.x, d.y, d.z); s.setX(i, Math.max(0, Math.min(1, d.life / d.max * 1.6)) * (d.puff ? 0.3 : 0.9)); s.setY(i, d.size * (d.puff ? 2.6 - d.life / d.max * 1.6 : 1)); });
      spray.visible = any; p.needsUpdate = s.needsUpdate = true;
      cheer -= dt;
      if (cheer > 0) for (const g of ctx.guests) if (g.seated && g.g.visible) { // arms up for the leap
        const late = (g.phase * 0.37) % 0.5, k = smooth(0, 0.45, 3.4 - late - cheer) * smooth(0, 0.7, cheer), near = smooth(9, 5, Math.hypot(Math.max(T.x0 - g.g.position.x, 0, g.g.position.x - T.x1), Math.max(T.z0 - g.g.position.z, 0, g.g.position.z - T.z1))), a = k * near; if (a < 0.02 || (g.phase * 1.7) % 1 > 0.72) continue;
        if (g.real) { if (cheer < 3.35 && g.cheered !== leaps) { g.cheered = leaps; ctx.cheer(g, t, splashAt); } continue; }
        g.armL.rotation.x = lerp(g.armL.rotation.x, -2.75 + Math.sin(t * 9 + g.phase) * 0.12, a); g.armR.rotation.x = lerp(g.armR.rotation.x, -2.7 - Math.sin(t * 8 + g.phase) * 0.12, a);
      }
    }
  };
}
