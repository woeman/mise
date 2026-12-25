/* Mise: what moves in the 3D kitchens. Steam, gas rings, flames, bubbles, smoke and sparks are one instanced draw a restaurant,
   worked out on the graphics chip from the time and a seed, so the phone's processor does nothing for them each frame.
   A few real objects move too: a sauté pan that tosses its food while a chef stands at it, a pasta basket that dips, and the pizza oven's
   round (dough, tomato, cheese, in on the peel, out baked). js/room3d.js calls tick() on the restaurant that is on screen. */
import * as THREE from "three";
import { BOX, CYL, DISC, lathe, col, matteM, metalM } from "./detail3d.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/* ---------- steam, flames, bubbles, sparks: one draw ---------- */
const STEAM = 0, FLAME = 1, GAS = 2, SPARK = 3, BUBBLES = 4, GLOW = 5, FLARE = 6, SMOKE = 7;
const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float lick(vec2 p, float t, float s){ // p.x across -1 to 1, p.y up 0 to 1: a tongue of flame
    float n = vn(vec2(p.x * 1.6 + s * 9.0, p.y * 2.2 - t * 2.1)) * 0.65 + vn(vec2(p.x * 4.0 + s * 5.0, p.y * 5.0 - t * 3.6)) * 0.35;
    float w = 0.8 * (1.0 - p.y) * smoothstep(-0.12, 0.2, p.y); return smoothstep(0.0, 0.5, w - abs(p.x + (n - 0.5) * p.y * 0.9) + (n - 0.55) * 0.7 * (0.3 + p.y)); }
  vec3 heat(float f){ return mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.62, 0.16), f) * f * 1.7; }`;
const fxMat = () => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, flare: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // light adds (alpha 0), steam covers
  vertexShader: `attribute vec3 at; attribute vec4 k; uniform float t, flare; varying vec2 q; varying vec4 v; // k: kind, seed, size, strength
    void main(){
      float kind = k.x, s = k.y, z = k.z, a = k.w; vec3 p = at; vec2 c = position.xy; q = uv; bool flat_ = false; bool up = false;
      if (kind < 0.5 || kind > 6.5) { // steam and smoke rise, spread and thin out
        float life = kind > 6.5 ? 4.2 : 2.7, f = fract(t / life + s), tall = kind > 6.5 ? 1.25 : 0.62;
        p.y += f * tall; p.x += sin(t * 0.7 + s * 40.0) * 0.06 * f + (fract(s * 7.3) - 0.5) * 0.12; p.z += cos(t * 0.6 + s * 31.0) * 0.05 * f + (fract(s * 13.7) - 0.5) * 0.1;
        z *= 0.45 + 1.5 * f; a *= sin(3.1416 * f) * (1.0 - 0.4 * f);
      } else if (kind < 1.5) up = true;
      else if (kind < 2.5) flat_ = true;
      else if (kind < 3.5) { float f = fract(t / 1.5 + s), e = fract(s * 91.7 + floor(t / 1.5 + s) * 0.37); p += vec3((e - 0.5) * 0.5 * f + sin(t * 5.0 + s * 20.0) * 0.03, f * 0.8, f * 0.35); a *= (1.0 - f) * step(0.5, e); }
      else if (kind < 4.5) flat_ = true;
      else if (kind < 5.5) a *= 0.85 + 0.1 * sin(t * 9.0 + s * 30.0) + 0.05 * sin(t * 23.0);
      else { up = true; z *= 0.35 + 0.65 * flare; a *= flare; }
      vec4 mv;
      if (flat_) mv = viewMatrix * vec4(p + vec3(c.x, 0.0, c.y) * z, 1.0);
      else if (up) { mv = viewMatrix * vec4(p + vec3(0.0, (c.y + 0.5) * z, 0.0), 1.0); mv.x += c.x * z * 0.62; }
      else { mv = viewMatrix * vec4(p, 1.0); mv.xy += c * z; }
      v = vec4(kind, s, a, 0.0); gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
    }`,
  fragmentShader: `uniform float t; varying vec2 q; varying vec4 v; ${NOISE}
    void main(){
      float kind = v.x, s = v.y, a = v.z; vec2 p = q * 2.0 - 1.0; float r = length(p); vec4 o = vec4(0.0);
      if (kind < 0.5 || kind > 6.5) { float m = smoothstep(1.0, 0.1, r) * (0.45 + 0.75 * vn(p * 1.7 + vec2(s * 30.0, -t * 0.5))); float d = m * a; o = vec4((kind > 6.5 ? vec3(0.42, 0.38, 0.35) : vec3(0.82, 0.77, 0.7)) * d, d); }
      else if (kind < 1.5 || kind > 5.5) { if (kind < 5.5 || kind > 5.9) { float f = lick(vec2(p.x, q.y), t, s); o = vec4(heat(f) * a, f * 0.25 * a); } }
      else if (kind < 2.5) { // a gas ring: blue teeth, each with a pale root
        float an = atan(p.y, p.x), th = 0.55 + 0.45 * sin(an * 18.0), len = 0.2 + 0.07 * vn(vec2(an * 6.0, t * 7.0 + s * 9.0)), x = (r - 0.56) / len;
        float f = step(0.0, x) * smoothstep(1.0, 0.1, x) * smoothstep(0.1, 0.7, th); o = vec4(mix(vec3(0.05, 0.22, 1.0), vec3(0.4, 0.75, 1.0), smoothstep(0.35, 0.0, x)) * f * a * 1.6, 0.0); }
      else if (kind < 3.5) { float f = smoothstep(1.0, 0.0, r); o = vec4(vec3(1.0, 0.45, 0.1) * f * a * 3.0, 0.0); }
      else if (kind < 4.5) { // a rolling boil: rings that open and burst
        float m = 0.0; for (int i = 0; i < 2; i++) { vec2 g = p * (3.2 + float(i) * 1.9) + s * 17.0, c = floor(g), f = fract(g) - 0.5; float e = h21(c + float(i) * 7.0), l = fract(t * (0.7 + e) + e * 9.0), d = length(f - (vec2(e, fract(e * 17.0)) - 0.5) * 0.45);
          m += smoothstep(0.07, 0.0, abs(d - 0.36 * l)) * (1.0 - l) + smoothstep(0.1, 0.0, length(f - vec2(-0.08, 0.08))) * 0.3 * (1.0 - l); }
        float d = m * a * smoothstep(1.0, 0.9, r); o = vec4(vec3(1.0, 0.95, 0.85) * d, d * 0.8); }
      else { float f = pow(smoothstep(1.0, 0.0, r), 2.0); o = vec4(vec3(1.0, 0.4, 0.1) * f * a, 0.0); }
      gl_FragColor = o;
    }`
});
let n = 0; const seedOf = () => (++n * 0.61803) % 1; // evenly spread, the same every time
export function makeFx(group) {
  const L = [], put = (kind, x, y, z, size, a = 1) => L.push([x, y, z, kind, seedOf(), size, a]), mat = fxMat(); let mesh;
  return {
    mat,
    steam: (x, y, z, size = 0.2, count = 4, a = 0.3) => { for (let i = 0; i < count; i++) put(STEAM, x, y, z, size, a); },
    smoke: (x, y, z, size = 0.25, count = 4, a = 0.22) => { for (let i = 0; i < count; i++) put(SMOKE, x, y, z, size, a); },
    flame: (x, y, z, size, a = 1) => put(FLAME, x, y, z, size, a), gas: (x, y, z, size = 0.36) => put(GAS, x, y, z, size),
    bubbles: (x, y, z, size, a = 0.6) => put(BUBBLES, x, y, z, size, a), glow: (x, y, z, size, a = 0.5) => put(GLOW, x, y, z, size, a),
    sparks: (x, y, z, count = 8) => { for (let i = 0; i < count; i++) put(SPARK, x + (i % 5 - 2) * 0.05, y, z, 0.022); },
    flare: (x, y, z, size) => { for (const d of [-0.05, 0.05, 0]) put(FLARE, x + d, y, z + d, size * (d ? 0.75 : 1)); },
    done() {
      const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]);
      g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
      g.setAttribute("at", new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(q => q.slice(0, 3))), 3)); g.setAttribute("k", new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(q => q.slice(3))), 4)); g.instanceCount = L.length;
      g.boundingSphere = new THREE.Box3().setFromPoints(L.map(q => new THREE.Vector3(...q))).getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 0.8; // out of shot, not drawn
      mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3; group.add(mesh);
    },
    show(on) { if (mesh) mesh.visible = on; }
  };
}

/* ---------- the pizza oven's mouth: a deep, lit chamber with a wood fire at the back left, drawn in the shader ---------- */
export function ovenFire() {
  const color = new THREE.Color(1, 1, 1), m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: color } },
    vertexShader: `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float t; uniform vec3 k; varying vec2 q; ${NOISE}
      void main(){
        float fl = 0.38; vec3 c; // the floor's horizon
        float fire = 0.85 + 0.15 * vn(vec2(t * 4.0, 1.0)), near = length((q - vec2(0.34, 0.42)) * vec2(1.0, 1.25));
        if (q.y < fl) { float d = (fl - q.y) / fl; vec2 w = vec2((q.x - 0.5) / (0.35 + d * 0.65), 1.0 / (0.25 + d)); vec2 g = abs(fract(w * vec2(3.0, 2.0)) - 0.5); c = vec3(0.34, 0.16, 0.08) * (0.65 + 0.35 * vn(w * 9.0)) * (max(g.x, g.y) > 0.47 ? 0.45 : 1.0); }
        else { float a = (q.y - fl) / (1.0 - fl); vec2 w = vec2((q.x - 0.5) * (1.0 + a) * 9.0, a * 7.0); w.x += step(1.0, mod(w.y, 2.0)) * 0.5; vec2 g = fract(w); c = vec3(0.42, 0.15, 0.06) * (0.6 + 0.4 * h21(floor(w))) * (g.x < 0.09 || g.y < 0.12 ? 0.4 : 1.0); }
        c *= (0.16 + 2.4 * exp(-near * 3.6)) * fire;
        for (int i = 0; i < 3; i++) { float x0 = 0.2 + float(i) * 0.1, y = q.y - (0.36 + float(i) * 0.035) - (q.x - 0.3) * (float(i) - 1.0) * 0.25; if (abs(q.x - 0.32) < 0.21 && abs(y) < 0.026) c = mix(vec3(0.06, 0.025, 0.015), vec3(1.4, 0.35, 0.05), smoothstep(0.45, 0.9, vn(q * 28.0 + vec2(0.0, t * 0.4)))); }
        float f = 0.0; for (int i = 0; i < 4; i++) { float fi = float(i); vec2 p = vec2((q.x - 0.17 - fi * 0.1) / (0.12 + 0.03 * mod(fi, 2.0)), (q.y - 0.38) / (0.34 + 0.16 * mod(fi + 1.0, 2.0))); if (p.y > -0.05 && p.y < 1.0) f = max(f, lick(p, t * 0.9, fi * 0.37 + 0.1)); }
        c = mix(c, heat(f) * 1.25, f); gl_FragColor = vec4(c * k * 1.15, 1.0);
      }` });
  m.color = color; return m;
}

/* ---------- things that move ---------- */
const tint = (geo, hex) => { const g = geo.index ? geo : (geo.setIndex([...Array(geo.attributes.position.count).keys()]), geo), n = g.attributes.position.count, a = new Float32Array(n * 3); col.setHex(hex); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g; };
const box = (hex, sx, sy, sz, x, y, z, rz = 0, rx = 0) => tint(BOX.clone().scale(sx, sy, sz).rotateZ(rz).rotateX(rx).translate(x, y, z), hex);
const mesh = (list, m) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = true; return o; };
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const SKILLET = lathe([[0.001, 0], [0.11, 0], [0.142, 0.045], [0.136, 0.045], [0.106, 0.007], [0.001, 0.007]], 20);

// a pan of food that tosses while a chef stands at it. The handle points along -x turned by ry
export function tossPan(group, x, y, z, ry, foods, copper) {
  const g = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  g.position.set(x, y, z); g.rotation.order = "YXZ"; g.rotation.y = ry; group.add(g);
  g.add(mesh([tint(SKILLET.clone(), copper ? 0xc0703f : 0xb9b6b0), box(0xd0cdc6, 0.24, 0.014, 0.024, -0.24, 0.06, 0, -0.16)], metalM));
  const N = 22, bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N), B = [];
  for (let i = 0; i < N; i++) { const a = i * 2.4, r = 0.095 * Math.sqrt((i + 0.5) / N); B.push([Math.cos(a) * r, Math.sin(a) * r, seedOf(), 0.013 + 0.008 * seedOf()]); bits.setColorAt(i, col.setHex(foods[i % foods.length])); }
  bits.frustumCulled = false; g.add(bits);
  let busy = 0, clock = 0; const D = 1.0, EVERY = 3.2; // a toss a second long, then a rest
  return { x, z, flare: 0, show(on) { g.visible = on; }, tick(dt, near) {
    busy += ((near ? 1 : 0) - busy) * Math.min(1, dt * 2); clock += dt; const c = clock % EVERY, f = c < D && busy > 0.5 ? c / D : 0, up = Math.sin(Math.PI * f);
    g.position.x = x - Math.cos(ry) * up * 0.05; g.position.z = z + Math.sin(ry) * up * 0.05; g.position.y = y + up * 0.05; g.rotation.z = -Math.sin(f * Math.PI * 2) * 0.24;
    const turn = Math.floor(clock / EVERY); this.flare = turn % 3 === 0 && busy > 0.5 ? smooth(0.35, 0.6, c) * (1 - smooth(1.2, 2.2, c)) : 0;
    B.forEach(([bx, bz, s, r], i) => { const h = Math.sin(Math.PI * Math.min(1, Math.max(0, f * 1.35 - s * 0.35))); bits.setMatrixAt(i, M.compose(P.set(bx - h * 0.05 * (1 - s), 0.016 + h * (0.12 + 0.12 * s), bz), Q.setFromEuler(E.set(h * 5 + s * 6, s * 9, h * 4)), S.set(r * 1.25, r * 0.7, r))); });
    bits.instanceMatrix.needsUpdate = true;
  } };
}
// a pasta basket: down in the water, up for a shake, down again
export function basket(group, x, y, z, k = 0) {
  const o = mesh([tint(lathe([[0.001, 0], [0.05, 0], [0.058, 0.13], [0.052, 0.13], [0.046, 0.006], [0.001, 0.006]], 10), 0xd6d4ce), box(0x1c1c1c, 0.024, 0.02, 0.2, 0, 0.17, 0.12, 0, -0.35), ...[0, 1, 2, 3, 4, 5].map(i => box(0xe9cf86, 0.07, 0.012, 0.012, Math.cos(i) * 0.012, 0.118 + (i % 3) * 0.008, Math.sin(i * 2) * 0.03, 0, i))], metalM); group.add(o);
  return { tick(t) { const f = (t + k * 6) % 15, up = smooth(0, 0.8, f) * (1 - smooth(3.4, 4.2, f)); o.position.set(x, y - 0.1 + up * 0.24, z + (up > 0.95 ? Math.sin(t * 22) * 0.008 * (f < 2.6 ? 1 : 0) : 0)); } };
}
/* the pizza oven's round, 44 seconds: a ball of dough opens out on the stone, tomato, cheese and basil go on, the peel carries it in,
   it bakes out of sight, and it comes back out blistered and waits on the left for a waiter. */
const pizzas = (() => {
  const c = document.createElement("canvas"), n = 128; c.width = n * 4; c.height = n; const x = c.getContext("2d"), dot = (X, Y, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  for (let i = 0; i < 4; i++) {
    const X = i * n + 64, R = a => { const k = (a * 7919 % 97) / 97; return k; }; x.fillStyle = i === 3 ? "#c98a45" : "#ecdcb6"; x.fillRect(i * n, 0, n, n);
    if (i === 3) for (let j = 0; j < 40; j++) { const a = j * 2.4, r = 52 + R(j + 1) * 9; dot(X + Math.cos(a) * r, 64 + Math.sin(a) * r, 2 + R(j + 5) * 4, j % 3 ? "rgba(110,54,20,.55)" : "rgba(30,14,8,.75)"); }
    if (i > 0) { dot(X, 64, 49, i === 3 ? "#a93a1a" : "#c23a20"); for (let j = 0; j < 30; j++) dot(X + Math.cos(j * 2.4) * 46 * R(j + 3), 64 + Math.sin(j * 2.4) * 46 * R(j + 3), 4, "rgba(230,90,50,.3)"); }
    if (i > 1) { for (let j = 0; j < 13; j++) { const a = j * 2.4, r = 43 * Math.sqrt((j + 0.4) / 13); dot(X + Math.cos(a) * r, 64 + Math.sin(a) * r, 6 + R(j + 2) * 5, i === 3 ? "#f4dfa4" : "#faf4e4"); if (i === 3) dot(X + Math.cos(a) * r + 2, 64 + Math.sin(a) * r, 2.5, "rgba(176,104,40,.6)"); }
      for (let j = 0; j < 5; j++) { x.fillStyle = i === 3 ? "#39561f" : "#4c8a2c"; x.beginPath(); x.ellipse(X + Math.cos(j * 1.26) * 26, 64 + Math.sin(j * 1.26) * 26, 8, 4.5, j, 0, 7); x.fill(); } }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const geos = [0, 1, 2, 3].map(i => { const g = lathe([[0.001, 0.012], [0.112, 0.012], [0.13, i === 3 ? 0.03 : 0.022], [0.15, 0.016], [0.15, 0.001]].reverse(), 28), p = g.attributes.position, u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (i + 0.5 + p.getX(j) / 0.31) / 4, 0.5 - p.getZ(j) / 0.31); return g; });
  return { geos, mat: new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }) };
})();
export function pizzaRound(group, OX, Y, MZ) {
  const pie = new THREE.Mesh(pizzas.geos[0], pizzas.mat), done = new THREE.Mesh(pizzas.geos[3], pizzas.mat), peel = new THREE.Group(); group.add(pie, done, peel);
  peel.add(mesh([tint(DISC.clone().scale(0.35, 0.008, 0.35), 0xc8c6c0)], metalM), mesh([tint(CYL.clone().scale(0.03, 1.05, 0.03).rotateX(Math.PI / 2).translate(0, 0.012, 0.68), 0x9a6a3e)], matteM)); peel.rotation.y = 0.3;
  const HX = OX + 0.36, HZ = MZ + 0.1, OUT = MZ + 0.24, IN = MZ - 0.34, mix = (a, b, k) => a + (b - a) * k;
  return { tick(t, on) {
    const f = on ? t % 44 : 0; let px = HX, pz = HZ, kx = OX, kz = OUT + 0.5, py = Y, held = false, stage = f < 8 ? 0 : f < 12 ? 1 : 2, show = true, peelOn = false;
    if (f >= 17 && f < 23) { // onto the peel, across, in, and the peel comes away empty
      const a = smooth(17.4, 18.8, f), b = smooth(19, 20.4, f), c = smooth(20.9, 22.4, f); peelOn = true; held = f < 20.6;
      kx = mix(HX, OX, a); kz = c > 0 ? mix(IN, OUT + 0.3, c) : mix(mix(HZ, OUT, a), IN, b); show = held;
    } else if (f >= 23 && f < 34) show = false;
    else if (f >= 34) { // the peel goes in, out with the baked one, and sets it down on the left
      const b = smooth(34, 35.3, f), c = smooth(35.7, 37, f), d = smooth(37.4, 39, f); peelOn = f < 41; stage = 3; held = f > 35.4 && f < 39.4; show = held;
      kx = mix(OX, OX - 0.36, d); kz = c > 0 ? mix(mix(IN, OUT, c), HZ, d) : mix(OUT + 0.3, IN, b); if (f >= 39.4) kz = mix(HZ, OUT + 0.4, smooth(39.6, 41, f));
    }
    if (held) { px = kx; pz = kz; py = Y + 0.012; }
    pie.visible = on && show && f < 39.4; pie.geometry = pizzas.geos[stage]; pie.position.set(px, py, pz); pie.scale.setScalar(f < 6 ? 0.45 + 0.55 * smooth(0.5, 6, f) : 1); if (f < 6) pie.scale.y = 3 - 2 * smooth(0.5, 6, f); pie.rotation.y = f < 6 ? f * 2 : 0;
    done.visible = on && (f >= 39.4 || f < 15); done.position.set(OX - 0.36, Y, HZ);
    peel.visible = on && peelOn; peel.position.set(kx, Y + 0.004, kz);
  } };
}
