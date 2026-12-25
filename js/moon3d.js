/* Mise: the restaurant on the moon, in the 3D cameras (js/unlocks3d.js fits it round the room). The street or the harbour is cleared away and
   the building stands on a small, very round moon: craters and hills, long black shadows, Earth coming up behind, a glass dome over
   the lot, a rocket, a delivery rover and astronauts hopping about. Inside, gravity is a sixth of what it was: waiters bound between
   the tables, diners drift up off their chairs, wine hangs in the air in beads and the soufflés rise and keep rising.
   The dust, craters and Earth are pictures from art/unlocks; the ground, sky and dome have their own small shaders and use no lights. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as D from "./detail3d.js";

const ART = new URL("../art/unlocks/", import.meta.url).href, pics = {};
// both pictures come first, so the moon never shows up half made
export const ready = Promise.all(["dust", "earth"].map(n => new THREE.TextureLoader().loadAsync(ART + n + ".webp").then(t => { pics[n] = t; })));
const TAIL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
const lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; }; // the same moon every time
// Pronto's two dining cameras look down too steeply to see any sky, so up here they drop and tilt back a little
const CAMS = { pizza: { dining: { pos: [15, 12.5, 23], look: [0.5, 2.2, -1.5], width: 21, fov: 27 }, dining2: { pos: [-13, 12, -22], look: [1, 2.2, 1.8], width: 21, fov: 27 } }, fine: {} };
const SUN = new THREE.Vector3(-0.72, 0.42, -0.35).normalize();

// where Earth hangs in each camera's picture: across, up (-1 to 1) and how big (1 is the picture's height)
const EARTH = { pizza: { dining: [0.5, 0.62, 0.5], dining2: [-0.42, 0.62, 0.5], street: [-0.3, 0.52, 0.62], long: [-0.62, 0.9, 0.5], bar: [0.6, 0.9, 0.3] },
  fine: { dining: [0.2, 0.62, 0.6], dining2: [-0.5, 0.78, 0.5], terrace: [0.34, 0.42, 0.66], orca: [-0.45, 0.8, 0.6], kitchen: [-0.6, 0.85, 0.4], bar: [-0.6, 0.85, 0.4], cellar: [0.6, 0.85, 0.4] } };

/* vertex-coloured pieces merged into one mesh */
function pieces() {
  const list = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return { add(hex, geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); const n = g.attributes.position.count, a = new Float32Array(n * 3); c.setHex(hex); for (let i = 0; i < n; i++) c.toArray(a, i * 3); const o = new THREE.BufferGeometry(); o.setAttribute("position", g.attributes.position); o.setAttribute("normal", g.attributes.normal); o.setAttribute("color", new THREE.BufferAttribute(a, 3)); list.push(o); return this; }, done: () => mergeGeometries(list) };
}
const SPH = new THREE.SphereGeometry(0.5, 12, 9);

export function moon(site, v, ctx) {
  const fine = v.id === "fine", group = new THREE.Group(), [sx0, sx1, sz0, sz1] = site, R = fine ? 330 : 66; // how round the moon is: smaller shows more sky over its edge to a camera looking down
  const add = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };
  const off = (x, z) => Math.hypot(Math.max(sx0 - x, 0, x - sx1), Math.max(sz0 - z, 0, z - sz1)); // metres from the doorstep

  /* the ground */
  const holes = [], far = fine ? 150 : 74;
  for (let i = 0; i < 150 && holes.length < 46; i++) { const a = rnd(0, 6.283), d = 17 + Math.pow(rnd(), 1.5) * (far - 20), r = rnd(1.3, 3) + d * rnd(0.02, 0.1), x = Math.cos(a) * d, z = Math.sin(a) * d; if (off(x, z) > r * 1.5 + 1 && holes.every(h => Math.hypot(h[0] - x, h[1] - z) > (h[2] + r) * 0.8)) holes.push([x, z, r, rnd(0.6, 1)]); }
  const height = (x, z) => {
    const d = Math.hypot(x, z), o = off(x, z), w = step(0.4, 9, o); let y = -0.07 - d * d / (2 * R) * step(0, 7, o);
    y += w * (Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) * 0.5 + Math.sin(x * 0.09 - z * 0.11) * 0.9) * (1 + d / 60) + step(24, 70, d) * (Math.max(0, Math.sin(x * 0.071 + 2) * Math.sin(z * 0.063 + x * 0.02)) * (fine ? 6.5 : 3)) + Math.sin(x * 1.7 + z) * Math.sin(z * 1.3) * 0.04 * w;
    for (const [hx, hz, r, k] of holes) { const q = Math.hypot(x - hx, z - hz) / r; if (q < 2.4) y += k * r * (q < 1 ? (q * q - 1) * 0.3 + 0.1 : 0.1 * Math.exp(-(q - 1) * 3.4)); }
    return y;
  };
  {
    const rings = 52, segs = 132, pos = [], idx = [];
    for (let i = 0; i <= rings; i++) { const r = 5.5 + (far - 5.5) * Math.pow(i / rings, 1.75); for (let j = 0; j <= segs; j++) { const a = j / segs * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, height(x, z), z); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j; idx.push(a, a + 1, a + segs + 1, a + 1, a + segs + 2, a + segs + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const n = new Float32Array(pos.length), e = 0.12; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], q = new THREE.Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); q.toArray(n, i); } g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
    const dust = pics.dust; dust.wrapS = dust.wrapT = THREE.RepeatWrapping; dust.anisotropy = 4;
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { dust: { value: dust }, sun: { value: SUN }, site: { value: new THREE.Vector4(sx0, sz0, sx1, sz1) }, glow: { value: 1 }, spots: { value: [] } },
      vertexShader: "varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D dust; uniform vec3 sun, spots[8]; uniform vec4 site; uniform float glow; varying vec3 vP, vN;
        void main(){ vec3 n = normalize(vN); float a = texture2D(dust, vP.xz / 13.0).r, b = texture2D(dust, mat2(0.6, -0.8, 0.8, 0.6) * vP.xz / 47.0 + 0.3).r; float d = (a - 0.5) * 1.5 + (b - 0.5) * 1.1;
          float l = max(dot(n, sun) + d * 0.6, 0.0) * 1.9, sh = 1.0; vec2 sd = normalize(sun.xz);
          for (int i = 0; i < 8; i++) { if (spots[i].z <= 0.0) continue; vec2 q = vP.xz - spots[i].xy; float al = -dot(q, sd), ac = abs(dot(q, vec2(sd.y, -sd.x))), r = spots[i].z; sh *= 1.0 - 0.9 * smoothstep(r, r * 0.75, ac) * smoothstep(-r, -r * 0.6, al) * smoothstep(r * 6.0, r * 4.0, al); } // long shadows
          vec2 o = max(max(site.xy - vP.xz, vP.xz - site.zw), 0.0); float e = length(o);
          vec3 c = vec3(0.29, 0.285, 0.29) * (0.75 + d * 0.5), r = c * (l * sh * vec3(1.0, 0.97, 0.92) + vec3(0.035, 0.06, 0.11) * (0.6 + 0.6 * n.y));
          r += c * vec3(1.0, 0.56, 0.24) * glow * 0.85 * exp(-e * 0.42) * (0.8 + d); // light spilling from the restaurant
          gl_FragColor = vec4(r, 1.0); ${TAIL} }` }))).name = "ground";
  }
  const groundM = group.children[0].material.uniforms, spots = [];

  /* the sky: stars all round, and Earth where each camera will see it */
  const sky = new THREE.Group(); group.add(sky);
  {
    const n = 1100, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), h = new THREE.Color();
    for (let i = 0; i < n; i++) { const y = rnd(-0.75, 1), a = rnd(0, 6.283), r = Math.sqrt(1 - y * y), m = Math.pow(rnd(), 5); p.set([Math.cos(a) * r * 200, y * 200, Math.sin(a) * r * 200], i * 3); h.setHSL(rnd() < 0.3 ? 0.08 : 0.6, 0.4, 0.8).multiplyScalar(0.22 + m * 2.4).toArray(c, i * 3); s[i] = 1.1 + m * 2.6; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("s", new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 } }, vertexShader: "attribute vec3 color; attribute float s; uniform float px; varying vec3 c; void main(){ c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = s * px; }", fragmentShader: `varying vec3 c; void main(){ gl_FragColor = vec4(c * smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)), 1.0); ${TAIL} }` }));
    m.frustumCulled = false; sky.add(m); sky.userData.stars = m;
  }
  const map = pics.earth; map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping;
  const eu = { map: { value: map }, sun: { value: new THREE.Vector3(0.62, 0.62, 0.48).normalize() }, t: { value: 0 } }; // lit from the upper right of the picture, whichever camera it is
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: eu, vertexShader: "varying vec3 vO, vN; void main(){ vO = position; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec3 sun; uniform float t; varying vec3 vO, vN;
      float h3(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ return n3(p) * 0.5 + n3(p * 2.1 + 3.0) * 0.27 + n3(p * 4.3 + 7.0) * 0.14 + n3(p * 9.1) * 0.09; }
      void main(){ vec3 o = normalize(vO), n = normalize(vN); vec2 uv = vec2(atan(o.x, o.z) / 6.28318 + 0.5, asin(o.y) / 3.14159 + 0.5); vec3 c = textureGrad(map, uv, dFdx(o.xy) * 0.2, dFdy(o.xy) * 0.2).rgb;
        float sea = smoothstep(0.02, 0.1, c.b - c.r); c = mix(c * 1.5, vec3(0.01, 0.07, 0.2) + c * 0.9, sea);
        vec3 q = o * vec3(2.4, 4.2, 2.4) + vec3(0.0, 0.0, t * 0.006); float w = fbm(q + 1.6 * fbm(q * 1.3 + 4.0)), k = smoothstep(0.5, 0.74, w); c = mix(c, vec3(0.92), k);
        float l = dot(n, sun), day = smoothstep(-0.12, 0.35, l); float s = pow(max(dot(reflect(-sun, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0) * sea * (1.0 - k); float f = pow(1.0 - max(n.z, 0.0), 2.6);
        vec3 r = c * (day * (0.35 + 1.15 * max(l, 0.0)) + 0.012) + vec3(0.9, 0.85, 0.7) * s * 0.5 + vec3(0.18, 0.46, 1.0) * f * (0.12 + day * 1.5);
        gl_FragColor = vec4(r, 1.0); ${TAIL} }` }));
  const air = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: eu, vertexShader: "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 sun; varying vec2 q; void main(){ float r = length(q); if (r < 0.97 || r > 1.35) discard; float a = exp(-(r - 1.0) * 17.0) * smoothstep(1.35, 1.2, r) * (0.1 + 0.9 * smoothstep(-0.5, 0.8, dot(normalize(q), normalize(sun.xy)))); gl_FragColor = vec4(vec3(0.16, 0.42, 1.0) * a * 1.1, 1.0); ${TAIL} }` }));
  for (const m of [earth, air]) { m.frustumCulled = false; sky.add(m); }

  /* the dome: brass ribs and a breath of glass. Only its far side is drawn, so it never stands between a camera and the room */
  {
    const cx = (sx0 + sx1) / 2, cz = (sz0 + sz1) / 2, g = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale((sx1 - sx0) / 2 + 2.6, fine ? 9.5 : 8.5, (sz1 - sz0) / 2 + 3.4).translate(cx, -0.1, cz);
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, vertexShader: "varying vec2 vUv; varying vec3 vP, vN; void main(){ vUv = uv; vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 vUv; varying vec3 vP, vN; float rib(float x, float w){ float d = abs(fract(x + 0.5) - 0.5), a = fwidth(x); return smoothstep(w + a, w, d); }
        void main(){ vec2 g = vec2(vUv.x * 16.0, (1.0 - vUv.y) * 4.0); float pole = smoothstep(0.985, 0.95, vUv.y); float r = max(rib(g.x, 0.011) * pole, rib(g.y, 0.007)); float f = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 2.0);
          vec3 brass = vec3(0.62, 0.4, 0.17) * (0.35 + 0.9 * smoothstep(0.75, 0.0, 1.0 - vUv.y)); float s = smoothstep(0.55, 0.6, fract(vUv.x * 6.0 + vUv.y * 1.5)) * smoothstep(0.72, 0.62, fract(vUv.x * 6.0 + vUv.y * 1.5));
          gl_FragColor = vec4(mix(vec3(0.3, 0.55, 0.9), brass, r), max(r * 0.9, 0.03 + f * 0.1 + s * 0.035)); ${TAIL} }` })), 1);
  }

  /* what stands about outside: the rocket, the delivery rover, a flag, solar panels, a habitat, boulders */
  {
    const k = D.kit(group), stand = (x, z, r, sh = 1) => { if (sh && spots.length < 8) spots.push(new THREE.Vector3(x, z, r)); return height(x, z); };
    const spot = fine ? { rocket: [-13.5, -27], rover: [6.5, -17.5], flag: [-2.5, -16.5], sun: [15.5, -23], hut: [25, -33], ship: [17, 11] } : { rocket: [-16.5, -17], rover: [-4.5, 14.2], flag: [2.2, 13.4], sun: [2.5, -14.5], hut: [13.5, -18.5], ship: [-21, 5] };
    { // a rocket out of an old comic: cream and red, three fins, a ring of lit portholes
      const [x, z] = spot.rocket, y = stand(x, z, 1.1), S = 1.25, L = pts => D.lathe(pts, 22);
      k.matte(0xe9e2d2, L([[0.55, 1.1], [0.95, 1.9], [1.12, 3.2], [1.06, 4.6], [0.84, 5.8]]), x, y, z, 0, S, S, S); k.matte(0xb2301f, L([[0.84, 5.8], [0.52, 6.8], [0.16, 7.7], [0.001, 8.1]]), x, y, z, 0, S, S, S); k.metal(0xc9a24f, L([[0.86, 5.72], [0.9, 5.78], [0.84, 5.86]]), x, y, z, 0, S, S, S); k.matte(0xb2301f, L([[1.115, 2.6], [1.13, 2.62], [1.135, 3.1], [1.12, 3.14]]), x, y, z, 0, S, S, S); k.metal(0x8a8c90, L([[0.42, 0.55], [0.62, 0.6], [0.5, 1.1]]), x, y, z, 0, S, S, S);
      const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[0.75, 2.5], [1.15, 1.9], [1.95, 0.5], [1.95, 0], [1.75, 0], [1.3, 0.75], [0.6, 1.25]].map(p => new THREE.Vector2(...p))), { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06);
      for (let i = 0; i < 4; i++) { const g = fin.clone(); g.setIndex([...Array(g.attributes.position.count).keys()]); k.matte(0xb2301f, g, x, y, z, i * Math.PI / 2 + 0.4, S, S, S); }
      for (let i = 0; i < 6; i++) for (const [h, r] of [[4.3, 1.08], [5.2, 0.97]]) { const a = i * Math.PI / 3 + h; k.glow(0xffc878, D.BALL, x + Math.sin(a) * r * S, y + h * S, z + Math.cos(a) * r * S, 0, 0.3, 0.3, 0.3); k.metal(0xc9a24f, D.RING, x + Math.sin(a) * r * S, y + h * S, z + Math.cos(a) * r * S, a, 0.42, 0.42, 0.42, Math.PI / 2); }
    }
    { // the rover: a trattoria's delivery cart, awning, pizza boxes and all
      const [x, z] = spot.rover, y = stand(x, z, 1.0), ry = fine ? 0.5 : -0.35, c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c], b = (hex, geo, dx, h, dz, sx, sy, sz, rx = 0, rz = 0, kind = "matte") => { const [X, Z] = at(dx, dz); k[kind](hex, geo, X, y + h, Z, ry, sx, sy, sz, rx, rz); };
      b(0xd9cfb8, D.BOX, 0, 0.62, 0, 2.5, 0.2, 1.2); b(0x8a2a22, D.BOX, 0.2, 0.75, 0, 1.9, 0.08, 1.1); b(0x5a3a22, D.BOX, 0.75, 1.0, 0, 0.5, 0.1, 1.0); b(0x5a3a22, D.BOX, 0.52, 1.25, 0, 0.1, 0.5, 1.0);
      for (const dx of [-0.95, 0, 0.95]) for (const dz of [-0.72, 0.72]) { b(0x3a3a3c, D.CYL, dx, 0.36, dz, 0.72, 0.24, 0.72, Math.PI / 2); b(0xc9ccd0, D.CYL, dx, 0.36, dz * 1.12, 0.4, 0.1, 0.4, Math.PI / 2, 0, "metal"); }
      for (let i = 0; i < 5; i++) b([0xd8b27a, 0xe6c896][i % 2], D.BOX, -0.7, 0.85 + i * 0.1, 0.05 * (i % 2), 0.66, 0.085, 0.66); b(0xb2301f, D.BOX, -0.7, 1.31, 0, 0.3, 0.01, 0.3);
      for (const dx of [-1.05, 1.05]) for (const dz of [-0.52, 0.52]) b(0xc9a24f, D.CYL, dx, 1.3, dz, 0.05, 1.3, 0.05, 0, 0, "metal"); for (let i = 0; i < 9; i++) b(i % 2 ? 0xf3ead6 : 0xb2301f, D.BOX, -1.12 + i * 0.28, 1.98, 0, 0.28, 0.05, 1.35);
      for (let i = 0; i < 9; i++) for (const dz of [-0.67, 0.67]) b(i % 2 ? 0xf3ead6 : 0xb2301f, D.BOX, -1.12 + i * 0.28, 1.88, dz, 0.28, 0.2, 0.03);
      b(0xe8e8ea, D.lathe([[0.001, 0], [0.2, 0.05], [0.36, 0.17], [0.38, 0.18], [0.2, 0.07], [0.001, 0.02]]), -1.0, 2.35, -0.3, 1, 1, 1, 0.7); b(0xffe0a0, D.BALL, 1.28, 0.7, -0.4, 0.2, 0.2, 0.2, 0, 0, "glow"); b(0xffe0a0, D.BALL, 1.28, 0.7, 0.4, 0.2, 0.2, 0.2, 0, 0, "glow");
    }
    { const [x, z] = spot.flag, y = stand(x, z, 0.1); k.metal(0xd6d9dc, D.CYL, x, y + 1.3, z, 0, 0.05, 2.6, 0.05); [0x2f7a45, 0xf3efe4, 0xb2301f].forEach((h, i) => k.matte(h, D.BOX, x + 0.26 + i * 0.48, y + 2.2 + Math.sin(i * 1.4) * 0.03, z + Math.sin(i * 1.7) * 0.05, 0.12 - i * 0.12, 0.48, 0.86, 0.02)); }
    { const [x, z] = spot.sun; for (let i = 0; i < 3; i++) { const X = x + i * 2.5 - 2.5, y = stand(X, z, 0.9, i === 1); k.metal(0x9a9c9f, D.CYL, X, y + 0.6, z, 0, 0.09, 1.2, 0.09); k.matte(0x10244a, D.BOX, X, y + 1.3, z, 0.5, 2.1, 0.05, 1.4, -0.6); for (let j = -2; j <= 2; j++) k.metal(0x7f93b8, D.BOX, X + j * 0.42 * Math.cos(0.5), y + 1.325, z - j * 0.42 * Math.sin(0.5), 0.5, 0.025, 0.05, 1.41, -0.6); } }
    { const [x, z] = spot.hut, y = stand(x, z, 2.4), dome = new THREE.SphereGeometry(2.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); k.matte(0xcfcabf, dome, x, y - 0.1, z); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; k.glow(0xffb860, D.BALL, x + Math.sin(a) * 2.05, y + 1.15, z + Math.cos(a) * 2.05, 0, 0.5, 0.5, 0.5); } k.matte(0xb2301f, D.CYL, x, y + 0.25, z, 0, 4.95, 0.3, 4.95); }
    { // a lander on gold legs
      const [x, z] = spot.ship, y = stand(x, z, 1.1); k.metal(0xd6a63c, D.CYL, x, y + 1.5, z, 0.3, 2.3, 0.9, 2.3); k.matte(0xc6c8ca, new THREE.IcosahedronGeometry(1.05, 0), x, y + 2.6, z, 0.4); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3; k.metal(0xd6a63c, D.CYL, x + Math.sin(a) * 1.35, y + 0.75, z + Math.cos(a) * 1.35, a, 0.09, 1.7, 0.09, -0.45); k.metal(0xd6a63c, D.CYL, x + Math.sin(a) * 1.75, y + 0.05, z + Math.cos(a) * 1.75, 0, 0.7, 0.07, 0.7); }
    }
    const stone = new THREE.IcosahedronGeometry(1, 1); { const p = stone.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.8 + 0.3 * Math.abs(Math.sin(p.getX(i) * 4.7 + p.getY(i) * 3.1) * Math.cos(p.getZ(i) * 5.3)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } stone.computeVertexNormals(); }
    for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283), d = rnd(15, 46), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.12 + Math.pow(rnd(), 4) * 1.1; if (off(x, z) > 1.6 + s && Object.values(spot).every(q => Math.hypot(q[0] - x, q[1] - z) > 3)) k.matte([0x6f6d6c, 0x5d5b5b, 0x7c7976][i % 3], stone, x, height(x, z) + s * 0.25, z, rnd(0, 6), s, s * 0.75, s * 0.9); }
    D.finishKits();
  }
  while (spots.length < 8) spots.push(new THREE.Vector3(0, 0, 0)); groundM.spots.value = spots;

  /* astronauts out for a walk: one mesh, five of them, hopping round the building. One has the pizzas */
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), SUIT = 0xe9e7e0;
  const suit = pieces().add(SUIT, SPH, 0, 1.0, 0, 0.62, 0.78, 0.5).add(SUIT, SPH, 0, 1.6, 0, 0.5, 0.5, 0.5).add(0xd8962a, SPH, 0, 1.62, 0.09, 0.4, 0.34, 0.38).add(0xcfcdc6, D.BOX, 0, 1.12, -0.3, 0.46, 0.62, 0.24).add(0xb2301f, D.BOX, 0, 1.0, 0.24, 0.2, 0.12, 0.05)
    .add(SUIT, SPH, -0.17, 0.42, 0.04, 0.25, 0.8, 0.27, -0.25).add(SUIT, SPH, 0.17, 0.42, -0.02, 0.25, 0.8, 0.27, 0.2).add(0x8a8c90, SPH, -0.17, 0.09, 0.16, 0.24, 0.16, 0.38).add(0x8a8c90, SPH, 0.17, 0.09, -0.02, 0.24, 0.16, 0.38)
    .add(SUIT, SPH, -0.36, 1.1, 0.16, 0.2, 0.62, 0.2, -0.95, 0, -0.2).add(SUIT, SPH, 0.36, 1.1, 0.16, 0.2, 0.62, 0.2, -0.95, 0, 0.2).add(0xb2301f, SPH, -0.38, 0.96, 0.4, 0.17, 0.17, 0.17).add(0xb2301f, SPH, 0.38, 0.96, 0.4, 0.17, 0.17, 0.17);
  const boxes = pieces(); for (let i = 0; i < 3; i++) boxes.add([0xd8b27a, 0xe9cda0][i % 2], D.BOX, 0, 1.0 + i * 0.09, 0.62, 0.56, 0.08, 0.56); boxes.add(0xb2301f, D.BOX, 0, 1.225, 0.62, 0.26, 0.01, 0.26);
  const suits = new THREE.InstancedMesh(suit.done(), paint, 5), pizzas = new THREE.Mesh(boxes.done(), paint); suits.castShadow = pizzas.castShadow = true; add(suits); add(pizzas);
  const walks = fine ? [[2, -15.5, 3.4, 1.2, 0.16], [-7, -18, 3, 2.4, -0.13], [11, -20, 4, 2.4, 0.12], [-16, -13, 1.6, 5, 0.15], [17, 2, 1.8, 6, -0.13]] : [[-1, 13, 4.6, 1.1, 0.16], [-8.5, -11.5, 3.6, 1.6, -0.15], [6, -11.6, 4, 1.7, 0.14], [-18, 1, 1.4, 5.5, 0.14], [18, -3, 1.5, 6, -0.13]];

  /* inside: what floats. Beads of wine, soufflés on their way up, breadsticks and forks */
  const glassy = new THREE.MeshStandardMaterial({ color: 0x5a0614, roughness: 0.06, metalness: 0.1, emissive: 0x1a0004 }), puff = pieces().add(0xf6f1e6, D.lathe([[0.001, 0], [0.09, 0], [0.1, 0.1], [0.094, 0.1]], 14), 0, 0, 0).add(0xd99a4a, SPH, 0, 0.12, 0, 0.2, 0.16, 0.2).add(0xe8b466, SPH, 0.01, 0.17, 0, 0.17, 0.12, 0.17).done();
  const stick = pieces().add(0xc98a42, D.CYL, 0, 0, 0, 0.028, 0.34, 0.028).done(), NB = 34, NS = 9, NK = 12;
  const beads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), glassy, NB), souffles = new THREE.InstancedMesh(puff, paint, NS), sticks = new THREE.InstancedMesh(stick, paint, NK);
  for (const m of [beads, souffles, sticks]) add(m);
  // and a glass helmet for everyone who works the floor or eats outdoors
  const NH = 16, helmets = add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec3 vN, vP; void main(){ vec4 p = instanceMatrix * vec4(position, 1.0); vP = p.xyz; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * p; }",
    fragmentShader: `varying vec3 vN, vP; void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); float f = pow(1.0 - abs(dot(n, v)), 2.2), s = pow(max(dot(reflect(-v, n), normalize(vec3(-0.4, 0.9, 0.3))), 0.0), 40.0); gl_FragColor = vec4(vec3(0.62, 0.82, 1.0) + s * 2.0, clamp(0.08 + f * 0.8 + s, 0.0, 1.0)); ${TAIL} }` }), NH), 5);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), put = (m, i, x, y, z, sx, sy, sz, rx, ry, rz) => m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));

  const dir = new THREE.Vector3(), head = new THREE.Vector3();
  function floating(t, live) {
    beads.visible = souffles.visible = sticks.visible = live; if (!live) return;
    const T = v.tables.filter(x => x.room !== "terrace"), n = T.length;
    for (let i = 0; i < NB; i++) { const tb = T[Math.floor(i / 3) * 5 % n], s = i * 2.399, r = 0.018 + (i * 7 % 5) * 0.01, w = 1 + 0.16 * Math.sin(t * 2.3 + s); put(beads, i, tb.x + Math.sin(t * 0.13 + s) * 0.42, 1.28 + (i % 3) * 0.2 + Math.sin(t * 0.21 + s * 2) * 0.22, tb.z + Math.cos(t * 0.11 + s * 1.3) * 0.42, r * w, r / w, r * (2 - w), s, t * 0.3, 0); }
    for (let i = 0; i < NS; i++) { const tb = T[(i * 7 + 2) % n], life = (t * 0.045 + i / NS) % 1, k = step(0, 0.05, life) * step(1, 0.9, life) * (1 + life * 0.5); put(souffles, i, tb.x + 0.18 + Math.sin(t * 0.3 + i) * 0.1 * life * 3, 0.8 + life * life * 3.4, tb.z - 0.12 + Math.cos(t * 0.23 + i * 2) * 0.1 * life * 3, k, k * (1 + life * 0.35), k, Math.sin(t * 0.4 + i) * 0.35 * life, t * 0.25 + i, Math.cos(t * 0.33 + i) * 0.35 * life); }
    for (let i = 0; i < NK; i++) { const tb = T[(i * 3 + 1) % n], s = i * 1.7; put(sticks, i, tb.x + Math.sin(t * 0.09 + s) * 0.5, 1.45 + Math.sin(t * 0.15 + s) * 0.3, tb.z + Math.cos(t * 0.1 + s) * 0.5, 1, 1, 1, t * 0.4 + s, s, t * 0.3); }
    for (const m of [beads, souffles, sticks]) m.instanceMatrix.needsUpdate = true;
  }
  return {
    group,
    on(on) { v.camsHome = v.camsHome || { dining: v.cams.dining, dining2: v.cams.dining2 }; Object.assign(v.cams, v.camsHome, on ? CAMS[v.id] : {}); if (on) return; for (const p of ctx.everyone) { p.lift = 0; if (p.seated) p.g.position.y = p.seatY; } },
    // after a camera moves: the black sky, room enough to see it, and Earth in its place in the picture
    frame(cam) {
      const box = ctx.scene.background; box.setHex(0x010207); cam.far = Math.max(cam.far, 330); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      sky.position.copy(cam.position); sky.userData.stars.material.uniforms.px.value = Math.max(1, ctx.pixels() / 520);
      const e = EARTH[v.id][ctx.camKey]; earth.visible = air.visible = !!e; if (!e) return;
      const wide = cam.aspect < 1.2 ? 0.7 : 1; dir.set(e[0] * wide, e[1], 0.5).unproject(cam).sub(cam.position).normalize(); const D0 = 180, size = e[2] * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * D0;
      for (const m of [earth, air]) { m.position.copy(dir).multiplyScalar(D0); m.scale.setScalar(size); m.quaternion.copy(cam.quaternion); } air.position.multiplyScalar(0.999);
    },
    tick(dt, t) {
      eu.t.value = t; const ph = ctx.phase; groundM.glow.value = lerp(groundM.glow.value, ph === "closed" ? 0.25 : 1, Math.min(1, dt * 2));
      if (earth.visible) { earth.quaternion.copy(ctx.camera.quaternion); earth.rotateX(-0.42); earth.rotateY(-2.35 + t * 0.006); } // Australia first, then round it goes
      walks.forEach(([x, z, rx, rz, w], i) => { const a = t * w + i * 2, X = x + Math.cos(a) * rx, Z = z + Math.sin(a) * rz, hop = Math.abs(Math.sin(t * 1.15 + i * 1.3)), y = height(X, Z) + hop * 0.55, ry = Math.atan2(-Math.sin(a) * rx * w, Math.cos(a) * rz * w), lean = 0.18 * Math.cos(t * 2.3 + i * 2.6); put(suits, i, X, y, Z, 1, 1, 1, 0.1 + lean * 0.5, ry, 0); if (i === 0) { pizzas.position.set(X, y, Z); pizzas.rotation.set(0.1 + lean * 0.5, ry, 0); } });
      suits.instanceMatrix.needsUpdate = true;
      floating(t, ph === "service" || ph === "meal");
      // a sixth of the gravity
      let h = 0;
      for (const p of ctx.everyone) {
        if (!p.g.visible || p.g.parent !== v.group && !p.g.parent) continue;
        if (p.path && p.path.length) { const b = Math.abs(Math.sin(p.phase * 0.3)); p.g.position.y = b * 0.42; p.legL.rotation.x = lerp(p.legL.rotation.x, -0.5, b * 0.7); p.legR.rotation.x = lerp(p.legR.rotation.x, 0.45, b * 0.7); } // long, slow bounds
        else if (p.seated && ph === "service" && p !== v.pianist) { p.lift = Math.max(0, Math.sin(t * 0.33 + p.phase * 2.1) - 0.25) * 0.26; p.g.position.y = p.seatY + p.lift; } // js/people3d.js keeps the lift, so a glass stays in the hand
        const out = p.g.position.z < -7.3 || p.g.position.z > 7.5;
        if (h < NH && (out || p.kind === "waiter" || p.kind === "butler") && p !== v.pianist && p.g.visible) {
          if (p.real) { p.headBone = p.headBone || p.model.getObjectByName("head"); p.headBone.getWorldPosition(head); head.y += 0.1; } else head.set(p.g.position.x, p.g.position.y + 1.62 * (p.scale || 1), p.g.position.z);
          helmets.setMatrixAt(h++, M.makeTranslation(head.x, head.y, head.z));
        }
      }
      helmets.count = h; helmets.instanceMatrix.needsUpdate = true;
    }
  };
}
