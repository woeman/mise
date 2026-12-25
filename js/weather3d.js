/* Mise: weather in the 3D cameras (imported by room3d.js). Rain is one draw of streaks and one of splashes, moved on the
   graphics chip; mist is a few soft drifting sheets; rain on the glass is one sheet over Il Margine's windows.
   Everything here is hidden, and costs nothing, on a clear night. Gulls fly over the harbour by day. */
import * as THREE from "three";

const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }`;
const quads = (n, seed) => { // n unit quads that share one buffer; each corner knows its quad's three random numbers
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute("position", p.attributes.position); let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, r), 4)); g.instanceCount = n; return g; };
const soft = { transparent: true, depthWrite: false };

/* box: [x0, x1, y0, y1, z0, z1], the air the rain falls through; floors: [[x0, x1, z0, z1, y]...], where it lands */
export function makeWeather(group, { box, floors, mist, time, drops = 1100 }) {
  const [x0, x1, y0, y1, z0, z1] = box, lo = { value: new THREE.Vector3(x0, y0, z0) }, size = { value: new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0) }, tint = { value: new THREE.Color() };
  const all = [], add = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.visible = false; group.add(o); all.push(o); return o; };
  const rain = add(quads(drops, 11), new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, uniforms: { time, lo, size, tint },
    vertexShader: `attribute vec4 seed; uniform float time; uniform vec3 lo, size; varying float v, k; void main(){
      float sp = 8.0 + seed.w * 3.0; vec3 p = lo + seed.xyz * size; p.y = lo.y + size.y - mod(seed.y * size.y + time * sp, size.y); p.x += (p.y - lo.y) * 0.07;
      vec3 e = normalize(cross(vec3(0.07, 1.0, 0.0), cameraPosition - p)); float d = distance(cameraPosition, p);
      v = position.y + 0.5; k = (0.35 + 0.65 * seed.w) * smoothstep(0.6, 2.0, d); p += e * position.x * (0.006 + d * 0.0007) + vec3(0.07, 1.0, 0.0) * position.y * (0.32 + seed.w * 0.35);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: "uniform vec3 tint; varying float v, k; void main(){ gl_FragColor = vec4(tint, k * 0.5 * v * (1.0 - v * v)); }" }), 8);
  const splash = floors.map(([a, b, c, d, y], i) => add(quads(Math.round((b - a) * (d - c) * 0.8), 31 + i), new THREE.ShaderMaterial({ ...soft, uniforms: { time, tint, at: { value: new THREE.Vector4(a, c, b - a, d - c) }, y: { value: y } },
    vertexShader: `attribute vec4 seed; uniform float time, y; uniform vec4 at; varying vec2 q; varying float t; void main(){ float c = time * (1.6 + seed.z) + seed.w * 9.0, i = floor(c); t = fract(c);
      vec2 r = fract(seed.xy + vec2(i * 0.6180, i * 0.7548)); q = position.xy * 2.0; float s = 0.03 + t * 0.11; vec3 p = vec3(at.x + r.x * at.z + q.x * s, y, at.y + r.y * at.w + q.y * s); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: "uniform vec3 tint; varying vec2 q; varying float t; void main(){ float r = length(q), a = smoothstep(0.55, 0.8, r) * smoothstep(1.0, 0.85, r); gl_FragColor = vec4(tint, a * (1.0 - t) * 0.5); }" }), 7));
  const fogM = new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, uniforms: { time, tint, k: { value: 0 } }, vertexShader: "varying vec2 q; varying vec3 w; void main(){ q = uv; w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }",
    fragmentShader: `uniform vec3 tint; uniform float time, k; varying vec2 q; varying vec3 w; ${NOISE} void main(){ vec2 p = vec2(w.x + w.z, w.y * 1.8) * 0.28 + vec2(time * 0.06, 0.0); float f = n(p) * 0.6 + n(p * 2.3 + 7.0) * 0.4;
      float e = smoothstep(0.0, 0.25, q.x) * smoothstep(1.0, 0.75, q.x) * smoothstep(1.0, 0.35, q.y) * smoothstep(1.5, 4.0, distance(cameraPosition, w)); gl_FragColor = vec4(tint * 0.85, smoothstep(0.25, 0.8, f) * e * k); }` });
  const sheets = mist.map(([x, y, z, w, H, ry]) => { const o = add(new THREE.PlaneGeometry(w, H), fogM, 6); o.position.set(x, y, z); o.rotation.y = ry; return o; });
  return { set(weather, night) { const wet = weather === "rain", fog = wet ? 0.12 : weather === "mist" ? 0.42 : 0; tint.value.setHex(0xd4dee8).lerp(new THREE.Color(0x8a90a4), night); rain.visible = wet; splash.forEach(s => s.visible = wet); sheets.forEach(s => s.visible = fog > 0); fogM.uniforms.k.value = fog; } };
}

// drops that sit on the glass and trickles that run down it. w and h in metres
export function wetGlass(w, h, time) {
  const m = new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, uniforms: { time }, vertexShader: `varying vec2 q; void main(){ q = uv * vec2(${w.toFixed(2)}, ${h.toFixed(2)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; varying vec2 q; ${NOISE} void main(){ float a = 0.0; vec2 c = q * 26.0, i = floor(c); float r = h(i); vec2 o = fract(c) - 0.5 - (vec2(h(i + 3.0), h(i + 9.0)) - 0.5) * 0.5; float d = length(o); a += step(0.55, r) * smoothstep(0.24 * r, 0.1 * r, d) * (0.35 + 0.65 * smoothstep(-0.1, 0.12, o.y));
      float l = floor(q.x * 7.0), s = h(vec2(l, 4.0)), y = fract(q.y * 0.28 + time * (0.05 + s * 0.09) + s * 7.0), x = fract(q.x * 7.0) - 0.5 + (n(vec2(l, q.y * 3.0)) - 0.5) * 0.5; a += step(0.35, s) * smoothstep(0.045, 0.0, abs(x)) * smoothstep(0.75, 0.0, y) * 0.55;
      gl_FragColor = vec4(vec3(0.72, 0.8, 0.88), a * 0.3 + 0.03); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.renderOrder = 9; o.visible = false; return o;
}

// a few gulls circling over the water
export function gulls(count, time) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.16, 0.42, 1, 0.04, 0.42, 1, 0.04, 0, 0, -0.16, 1.0, 2, -0.14, 0, 0, 0.22, -0.42, 1, 0.04, 0, 0, -0.16, -0.42, 1, 0.04, -1.0, 2, -0.14, 0, 0, -0.16], 3)); // y counts the joints out from the body
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => (Math.sin(i * 91.7) * 4375.5 % 1 + 1) % 1), 4)); g.instanceCount = count;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time, tone: { value: new THREE.Color(0xffffff) } }, vertexShader: `attribute vec4 seed; uniform float time; varying float s; void main(){
      float a = seed.x * 6.283 + time * (0.10 + seed.y * 0.07), R = 5.0 + seed.z * 9.0, beat = sin(time * (5.0 + seed.w * 3.0) + seed.x * 20.0) * (0.35 + 0.65 * step(0.0, sin(time * 0.4 + seed.y * 20.0)));
      vec3 p = position * 0.62; p.y = position.y < 0.5 ? 0.0 : position.y < 1.5 ? beat * 0.16 + 0.05 : beat * 0.3; s = position.y; float c = cos(a), d = sin(a); p = vec3(p.x * c - p.z * d, p.y + p.x * 0.25, p.x * d + p.z * c);
      p += vec3(4.0 + cos(a) * R, 3.2 + seed.w * 4.5 + sin(time * 0.3 + seed.x * 9.0) * 0.6, -25.0 + sin(a) * R * 0.7); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: "uniform vec3 tone; varying float s; void main(){ gl_FragColor = vec4(tone * mix(0.95, 0.35, smoothstep(1.4, 2.0, s)), 1.0); }" });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
