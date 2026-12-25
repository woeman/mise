/* Mise: the light in the 3D cameras. js/room3d.js builds the rooms and hands them over; this file decides how they are lit and filmed.
   makeFilm: what the camera does. One pass draws the room with smooth edges, small ones collect the bright parts and spread them (the glow
     round lamps, candles and the oven), and a last one adds the soft bands top and bottom, the colour grade, the vignette and the grain.
   makeRig: the light itself, by the hour: a key light (the sun, or a soft lamp after dark), sky and floor fill, a cool rim, and the
     rooms' own lamps, which come up as the day goes down. For the cameras outdoors it carries the room's lamps out to the street
     lamps and lanterns, so no camera costs more lights than another.
   dress: what makes light visible and costs almost nothing, merged per venue: pools under the lamps, candlelight on the cloths, soft
     shade under the tables, daylight lying across the floor and hanging in the air, and dust turning in it. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const clamp01 = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t;

/* ---------- the film ---------- */
export function makeFilm(renderer, scene, camera) {
  const target = (samples = 0, depth = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: depth, stencilBuffer: depth });
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const depth = t => { const d = t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type); d.format = THREE.DepthStencilFormat; t.resolveDepthBuffer = false; return t; }; // read only by the soft focus of a close shot (js/cine3d.js)
  let room = depth(target(4, true));
  const near = [target(), target()], far = [target(), target()]; // the glow at a quarter and a sixteenth of the size
  const bright = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(12.0)); float m = max(c.r, max(c.g, c.b)); return c * smoothstep(0.85, 2.2, m); }
    void main(){ gl_FragColor = vec4((s(vec2(-1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0))) * 0.25, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = pass(`uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227027;
      c += (texture2D(t, vUv + dir * 1.384615).rgb + texture2D(t, vUv - dir * 1.384615).rgb) * 0.316216;
      c += (texture2D(t, vUv + dir * 3.230769).rgb + texture2D(t, vUv - dir * 3.230769).rgb) * 0.070270;
      gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, dir: { value: new THREE.Vector2() } });
  // a close shot sets its own exposure, as a camera does: the vertex shader reads the blurred picture on a coarse grid, so it costs next to nothing
  const METER = `uniform sampler2D lb; uniform float lens; varying vec2 vUv; varying float ex;
    void main(){ vUv = uv; ex = 1.0; gl_Position = vec4(position.xy, 0.0, 1.0);
      if (lens > 0.0) { float s = 0.0; for (int i = 0; i < 48; i++) { vec2 p = vec2(mod(float(i), 8.0) + 0.5, floor(float(i) / 8.0) + 0.5) / vec2(8.0, 6.0); s += min(dot(texture2D(lb, p * 0.84 + 0.08).rgb, vec3(0.3, 0.5, 0.2)), 4.0); } ex = clamp(0.24 / max(s / 48.0, 0.01), 0.3, 1.25); } }`;
  const last = pass(`uniform sampler2D t, g1, g2; uniform vec2 px; uniform vec3 gain, shade; uniform float glow, sat, time, soft; varying vec2 vUv;
    uniform sampler2D lb; uniform float lens; uniform vec3 tint; varying float ex;
    void main(){
      float k = smoothstep(0.34, 0.5, abs(vUv.y - 0.5)) * soft;
      vec3 c = texture2D(t, vUv).rgb;
      if (k > 0.02) { // out of focus at the very top and bottom: a ring of samples, turned a little at every pixel
        float a = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832; vec3 s = min(c, vec3(6.0));
        for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + 0.5) / 12.0), th = float(i) * 2.39996 + a; s += min(texture2D(t, vUv + vec2(cos(th), sin(th)) * r * k * px).rgb, vec3(6.0)); }
        c = s / 13.0;
      }
      if (lens > 0.0) { vec4 b = texture2D(lb, vUv); c = mix(c, b.rgb, b.a); } // a close shot, soft before and behind its subject
      c += (texture2D(g1, vUv).rgb * 0.5 + texture2D(g2, vUv).rgb * vec3(1.05, 0.8, 0.62)) * glow; c *= ex; // the wide glow leans red, as it does on film
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat) * gain * tint;
      c += shade * exp(-l * 9.0); // colour in the shadows, which never go quite black
      vec3 cc = clamp(c, 0.0, 1.0); c = mix(c, cc * cc * (3.0 - 2.0 * cc), 0.3);
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.6;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float n = fract(sin(dot(vUv * 913.7 + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor.rgb += n * 0.035 * (1.0 - 0.6 * gl_FragColor.g);
    }`, { t: { value: null }, g1: { value: near[0].texture }, g2: { value: far[0].texture }, px: { value: new THREE.Vector2() }, gain: { value: new THREE.Vector3(1, 1, 1) },
    shade: { value: new THREE.Vector3() }, glow: { value: 0.5 }, sat: { value: 0.9 }, time: { value: 0 }, soft: { value: 1 }, lb: { value: null }, lens: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } });
  last.vertexShader = METER;
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)));
  quad.frustumCulled = false; const flat = new THREE.Scene(), eye = new THREE.Camera(); flat.add(quad);
  const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(flat, eye); };
  const spread = (from, a, b) => { // blur across into b, then down into a
    blur.uniforms.t.value = from.texture; blur.uniforms.dir.value.set(1 / a.width, 0); draw(blur, b);
    blur.uniforms.t.value = b.texture; blur.uniforms.dir.value.set(0, 1 / a.height); draw(blur, a);
  };
  let W = 4, H = 4;
  const size = () => {
    room.setSize(W, H); for (const [set, d] of [[near, 4], [far, 16]]) set.forEach(t => t.setSize(Math.max(2, Math.round(W / d)), Math.max(2, Math.round(H / d))));
    bright.uniforms.px.value.set(1 / W, 1 / H); last.uniforms.px.value.set(H * 0.0085 / W, 0.0085);
    if (film.lens) film.lens.setSize(W, H);
  };
  const film = {
    lens: null, // the soft focus, from js/cine3d.js
    u: last.uniforms, info: { calls: 0, triangles: 0 },
    setSize(w, h, ratio) { W = Math.max(2, Math.round(w * ratio)); H = Math.max(2, Math.round(h * ratio)); size(); },
    // a phone that can't keep up loses the smoothed edges first. Returns false once there's nothing left to drop
    ease() {
      if (room.samples) { room.dispose(); room = depth(target(0, true)); size(); return true; }
      return false;
    },
    // build a venue's shaders ahead of the first close shot, in the background where the phone can
    warm(group) { renderer.setRenderTarget(room); renderer.compileAsync(group, camera, scene).catch(() => {}); renderer.setRenderTarget(null); },
    render() {
      const lens = film.lens && film.lens.on; room.resolveDepthBuffer = !!lens;
      renderer.setRenderTarget(room); renderer.render(scene, camera); this.info = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      bright.uniforms.t.value = room.texture; draw(bright, near[0]); spread(near[0], near[0], near[1]); spread(near[0], far[0], far[1]);
      if (lens) { film.lens.draw(room, draw); last.uniforms.lb.value = film.lens.texture; } last.uniforms.lens.value = lens ? 1 : 0;
      const soft = last.uniforms.soft.value; if (film.close) last.uniforms.soft.value = 0; // the bands top and bottom belong to the fixed view
      last.uniforms.t.value = room.texture; draw(last, null); last.uniforms.soft.value = soft;
    }
  };
  return film;
}

/* ---------- the light by the hour ---------- */
// key: where the light comes from (sun or lamp), its colour and strength; sky/floor/fill: the soft light all round; rim: from behind;
// lamps: how far up the room's own lamps are; day: how much daylight lies on the floor; gain/shade/sat: the grade.
// "in" is a room seen from above with its ceiling off, so after dark the key becomes a soft warm lamp overhead. "out" is the street and terrace.
const HOURS = [
  { h: 0, in: { key: 0xffcf98, k: 0.98, sky: 0xb4aeb8, floor: 0x4c2a12, fill: 0.58, rim: 0x90a6e0, r: 0.42, lamps: 1.5, day: 0, env: 0.3, gain: [1.07, 0.99, 0.88], shade: [0.0, 0.0035, 0.009], sat: 0.95 },
    out: { key: 0x86a4e6, k: 0.42, sky: 0x4a62a4, floor: 0x33241a, fill: 0.42, rim: 0x86a4ee, r: 0.3, lamps: 1.5, day: 0, env: 0.16, gain: [1.0, 1.0, 1.02], shade: [0.0, 0.003, 0.01], sat: 0.98 } },
  { h: 5.2, same: 0 },
  { h: 6.6, in: { key: 0xffc49a, k: 1.0, sky: 0xc4cbe6, floor: 0x4a3020, fill: 0.7, rim: 0xa8b8e0, r: 0.6, lamps: 0.7, day: 0.55, env: 0.34, gain: [1.03, 1.0, 0.97], shade: [0.002, 0.003, 0.007], sat: 0.92 },
    out: { key: 0xffb98c, k: 1.5, sky: 0xaebfe8, floor: 0x5a4434, fill: 0.9, rim: 0xa8b8e0, r: 0.4, lamps: 0.5, day: 1, env: 0.32, gain: [1.04, 1.0, 0.98], shade: [0.002, 0.003, 0.007], sat: 0.95 } },
  { h: 9, in: { key: 0xfff0d8, k: 1.7, sky: 0xdfe8f2, floor: 0x5a4028, fill: 0.95, rim: 0xc8d6ee, r: 0.6, lamps: 0.45, day: 0.85, env: 0.42, gain: [1.02, 1.0, 0.96], shade: [0.002, 0.002, 0.003], sat: 0.93 },
    out: { key: 0xfff2de, k: 2.6, sky: 0xc4dcf6, floor: 0x8a7258, fill: 1.25, rim: 0xc8d6ee, r: 0.3, lamps: 0, day: 1, env: 0.5, gain: [1.02, 1.0, 0.98], shade: [0.0, 0.001, 0.003], sat: 0.98 } },
  { h: 15.5, same: 3 },
  { h: 18.2, in: { key: 0xffba70, k: 1.45, sky: 0xe0bcae, floor: 0x54301a, fill: 0.66, rim: 0x9aa6e0, r: 0.45, lamps: 1.0, day: 1, env: 0.36, gain: [1.08, 0.99, 0.87], shade: [0.004, 0.002, 0.007], sat: 0.96 },
    out: { key: 0xffc088, k: 2.3, sky: 0xb4bce4, floor: 0x74523c, fill: 1.0, rim: 0x9aa6e0, r: 0.5, lamps: 0.7, day: 1, env: 0.42, gain: [1.03, 1.0, 0.95], shade: [0.004, 0.002, 0.008], sat: 1.0 } },
  { h: 19.7, in: { key: 0xffc890, k: 0.8, sky: 0xb2aac8, floor: 0x4c2a14, fill: 0.6, rim: 0x90a4ea, r: 0.5, lamps: 1.4, day: 0.12, env: 0.31, gain: [1.06, 0.99, 0.91], shade: [0.001, 0.003, 0.011], sat: 0.96 },
    out: { key: 0x96a0e0, k: 0.7, sky: 0x6a7cc8, floor: 0x4a3024, fill: 0.68, rim: 0x86a0f0, r: 0.5, lamps: 1.35, day: 0, env: 0.24, gain: [1.0, 0.99, 1.04], shade: [0.002, 0.003, 0.014], sat: 1.0 } },
  { h: 20.9, same: 0 }, { h: 24, same: 0 }
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function lightAt(hour, side) {
  const get = e => (e.same === undefined ? e : HOURS[e.same])[side], h = ((hour % 24) + 24) % 24;
  let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1].h <= h) i++;
  const a = get(HOURS[i]), b = get(HOURS[i + 1]), t = clamp01((h - HOURS[i].h) / (HOURS[i + 1].h - HOURS[i].h)), o = {};
  for (const n in a) o[n] = ["key", "sky", "floor", "rim"].includes(n) ? _c1.setHex(a[n]).lerp(_c2.setHex(b[n]), t).getHex() : Array.isArray(a[n]) ? a[n].map((v, j) => mix(v, b[n][j], t)) : mix(a[n], b[n], t);
  return o;
}
// weather takes the sun away, cools what's left and brings the lamps up sooner
const SKY = { clear: { sun: 1, fill: 1, cool: 0, lamps: 0, sat: 1 }, cloud: { sun: 0.42, fill: 1.12, cool: 0.45, lamps: 0.2, sat: 0.94 }, mist: { sun: 0.35, fill: 1.15, cool: 0.35, lamps: 0.25, sat: 0.88 }, rain: { sun: 0.2, fill: 0.95, cool: 0.7, lamps: 0.4, sat: 0.92 }, heat: { sun: 1.15, fill: 1.05, cool: -0.1, lamps: 0, sat: 1.02 } };
const COOL = new THREE.Color(0x9fb4d2);

export function makeRig(renderer, scene, film) {
  const hemi = new THREE.HemisphereLight(0xffe0b0, 0x3a2412, 0.85), sun = new THREE.DirectionalLight(0xffd7a0, 1.6), rim = new THREE.DirectionalLight(0xa8b8e0, 0.55);
  sun.position.set(6, 14, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); // sharp enough for a person's shadow at a table
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 2, far: 40 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  rim.position.set(-8, 9, -12); scene.add(hemi, sun, sun.target, rim);

  // what brass, glass, marble and steel reflect: a dark room with warm lamps overhead and the windows' own colour down one side
  const envs = {}, pm = new THREE.PMREMGenerator(renderer);
  const envFor = (name, wall, lamp, window) => envs[name] || (envs[name] = (() => {
    const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), add = (c, k, x, y, z, sx, sy, sz, side) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: side || THREE.FrontSide })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); s.add(m); };
    add(wall, 0.9, 0, 3, 0, 20, 9, 20, THREE.BackSide); add(0x6a4a30, 0.5, 0, -1.2, 0, 19, 0.4, 19);
    for (const [x, z] of [[-5, -4], [3, -5], [-2, 3], [5, 4], [0, -1]]) add(lamp, 16, x, 6.6, z, 1.3, 0.2, 1.3);
    for (let i = 0; i < 4; i++) add(window, 5, -7 + i * 4.6, 3, -9.7, 3.2, 5, 0.1);
    add(window, 2.5, 9.7, 3, 0, 0.1, 4, 9);
    const t = pm.fromScene(s, 0.03).texture; s.traverse(o => o.material && o.material.dispose()); box.dispose(); return t;
  })());

  let last = "";
  const tmp = new THREE.Color();
  return {
    hemi, sun, rim, light: null,
    // V the venue's record; k how far up the lights are in this part of the day; out: the camera is outdoors; low: a camera down in the room
    set({ V, hour, k, exp, out, low, weather = "clear" }) {
      const L = this.light = lightAt(hour, out ? "out" : "in"), w = SKY[weather] || SKY.clear, daylight = clamp01(L.day);
      const cool = (hex, by) => tmp.setHex(hex).lerp(COOL, Math.max(0, by) * (0.35 + 0.65 * daylight));
      const inK = out ? 1 : 0.4 + 0.6 * k, lo = low ? 0.72 : 1;
      sun.color.copy(cool(L.key, w.cool)); sun.intensity = L.k * mix(1, w.sun, out ? 1 : daylight) * inK * lo;
      hemi.color.copy(cool(L.sky, w.cool)); hemi.groundColor.setHex(L.floor); hemi.intensity = L.fill * w.fill * inK * lo * (V.id === "fine" && !out ? 1.6 : 1); // green panelling and velvet drink light
      rim.color.setHex(L.rim); rim.intensity = L.r * (0.3 + 0.7 * k) * lo; scene.environmentIntensity = L.env * (out ? 1 : 0.35 + 0.65 * k) * lo * 1.6;
      // the sun swings round and drops through the afternoon; after dark the key sits high, so shadows fall softly under things
      const a = clamp01((hour - 9) / 9.5), dusk = clamp01((hour - 15.5) / 3) * daylight, high = mix(10.5, 14, daylight); // the evening key is lower, so it reaches faces and chair backs
      if (V.id === "fine") sun.position.set(mix(9, -9, a), mix(out ? 14 : high, out ? 6 : 9, dusk), out ? mix(-4, -9, dusk) + (daylight < 0.1 ? 14 : 0) : 8);
      else sun.position.set(out ? mix(6, -13, a) : mix(4, 9, a), mix(out ? 14 : high, out ? 5 : 9, dusk), out ? mix(-9, -2.2, dusk) : 8); // over Pronto's own roof in the morning, down the end of the street by evening
      sun.target.position.set(0, 0, out ? (V.id === "fine" ? -9 : 12) : 0); if (out) sun.position.z += sun.target.position.z;
      // the lamps: indoors where they hang; outdoors they go where the camera is looking
      const spots = out && V.lampsOut, up = Math.max(L.lamps, L.lamps + w.lamps * (0.4 + daylight));
      let n = 0;
      V.lights.forEach(l => {
        const d = l.userData; if (!d.home) { d.home = l.position.clone(); d.hue = l.color.getHex(); d.reach = l.distance; }
        const s = spots && l.isPointLight && l !== V.oven && spots[n++];
        if (s) { l.position.set(s[0], s[1], s[2]); l.color.setHex(s[3] || 0xffb866); l.distance = s[5] || 9; l.intensity = (s[4] || 9) * up * (s[6] ? k : 1); }
        else { l.position.copy(d.home); l.color.setHex(d.hue); l.distance = d.reach; l.intensity = spots && l.isPointLight && l !== V.oven ? 0 : d.base * k * (l === V.oven ? 1 : up); }
      });
      const mood = hour >= 6 && hour < 17 ? "day" : hour >= 17 && hour < 19.6 ? "dusk" : "night", key = V.id + mood;
      if (key !== last) { last = key; scene.environment = envFor(key, V.id === "fine" ? 0x14241d : 0x3a2415, 0xffc684, mood === "day" ? 0xe4e6e2 : mood === "dusk" ? 0xe08a5a : 0x182440); }
      const D = V.dress;
      if (D) { // pools and candlelight show in the dark, daylight on the floor by day
        const lit = k * clamp01(L.lamps - 0.35);
        D.pools.material.opacity = 0.42 * lit; D.cones.material.opacity = 0.055 * lit; D.cloths.visible = D.cones.visible = D.pools.visible = lit > 0.02;
        D.day.visible = D.dust.visible = !out && daylight * w.sun > 0.1; const s = daylight * w.sun; tmp.setHex(L.key);
        D.day.material.color.copy(tmp); D.day.material.opacity = 0.5 * s; D.dust.material.uniforms.k.value = 0.5 * s; D.dust.material.uniforms.c.value.copy(tmp);
      }
      const u = film.u; u.gain.value.set(...L.gain); u.shade.value.set(...L.shade); u.sat.value = L.sat * w.sat; u.glow.value = mix(0.62, 0.3, daylight) * (weather === "mist" || weather === "rain" ? 1.35 : 1); u.soft.value = out ? 0.6 : 1;
      renderer.toneMappingExposure = out ? 1.12 : exp;
      return L;
    }
  };
}

/* ---------- light you can see ---------- */
const canvas = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const POOL = canvas(128, 128, (x, n) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [s, a] of [[0, 1], [0.25, 0.72], [0.5, 0.34], [0.75, 0.09], [1, 0]]) g.addColorStop(s, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, n, n); });
const flatQuad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const CONE = new THREE.CylinderGeometry(0.16, 1, 1, 18, 1, true).translate(0, -0.5, 0);
{ const p = CONE.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = Math.pow(p.getY(i) + 1, 1.6); c.set([a, a * 0.7, a * 0.36], i * 3); } CONE.setAttribute("color", new THREE.BufferAttribute(c, 3)); }
const merged = (list, m, order) => { const o = new THREE.Mesh(list.length ? mergeGeometries(list) : new THREE.BufferGeometry(), m); o.castShadow = o.receiveShadow = false; o.renderOrder = order; o.frustumCulled = false; return o; };
const addM = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
/* lamps: [x, y, z, radius of the pool] · tables: the venue's tables · windows: { x0, x1 (or z0, z1), y0, y1, at, dir: [dx, dz] } the glass the daylight
   comes through, and which way and how far it falls for each metre of height */
export function dress(group, { lamps, tables, candles, windows, beams = 1, poolHue = 0xffa650 }) {
  const at = (x, y, z, sx, sz) => flatQuad.clone().scale(sx, 1, sz).translate(x, y, z), D = {};
  D.pools = merged(lamps.map(([x, , z, r]) => at(x, 0.014, z, r * 2, r * 2)), addM({ map: POOL, color: poolHue }), 1);
  D.cones = merged(lamps.map(([x, y, z, r]) => CONE.clone().scale(r * 0.62, y - 0.85, r * 0.62).translate(x, y, z)), addM({ vertexColors: true, side: THREE.DoubleSide }), 4);
  D.cloths = merged(candles.map(([x, z]) => at(x, 0.786, z, 0.85, 0.85)), addM({ map: POOL, color: 0xff9a40, opacity: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 2);
  D.shade = merged(tables.filter(t => !t.long && !t.top).map(t => at(t.x, 0.01, t.z, 2.5, 2.5)), new THREE.MeshBasicMaterial({ map: POOL, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }), 0);
  // daylight: from each pane a patch on the floor and, between pane and patch, the beam itself, fading as it goes
  const tri = [], patch = (a, b, ka, kb) => { // a quad between two edges, each [p, q], with how bright each edge is
    const g = new THREE.BufferGeometry(), v = [a[0], a[1], b[1], a[0], b[1], b[0]], kk = [ka, ka, kb, ka, kb, kb];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kk.flatMap(s => [s, s, s]), 3)); tri.push(g);
  };
  for (const w of windows) {
    const alongX = w.x0 !== undefined, p = (u, y) => alongX ? [u, y, w.at] : [w.at, y, u], land = (u, y) => { const q = p(u, y); return [q[0] + w.dir[0] * y, 0.017, q[2] + w.dir[1] * y]; };
    const a = alongX ? w.x0 : w.z0, b = alongX ? w.x1 : w.z1, m = (w.y0 + w.y1) / 2, f = (b - a) * 0.05;
    for (const [g, s] of [[0, 0.32], [f, 0.32]]) patch([land(a + g, w.y0), land(b - g, w.y0)], [land(a + g, w.y1), land(b - g, w.y1)], s, s * 0.7); // twice, the second a little smaller, for a soft edge
    for (const y of [w.y0, m, w.y1]) patch([p(a, y), p(b, y)], [land(a, y), land(b, y)], 0.085 * beams, 0.0);
  }
  D.day = merged(tri, addM({ vertexColors: true, side: THREE.DoubleSide }), 3);
  { // dust, turning slowly wherever the daylight comes in
    const n = 90, pos = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { const w = windows[i % windows.length], y = Math.random() * w.y1, t = Math.random() * (w.y1 - y + 0.3), alongX = w.x0 !== undefined, a = alongX ? w.x0 : w.z0, b = alongX ? w.x1 : w.z1, u = a + (b - a) * Math.random();
      pos.set(alongX ? [u + w.dir[0] * t, y, w.at + w.dir[1] * t] : [w.at + w.dir[0] * t, y, u + w.dir[1] * t], i * 3); s[i] = Math.random(); }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setAttribute("s", new THREE.BufferAttribute(s, 1));
    D.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, c: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: "attribute float s; uniform float t; varying float a; void main(){ vec3 p = position + vec3(sin(t * 0.21 + s * 40.0), sin(t * 0.13 + s * 70.0), cos(t * 0.17 + s * 55.0)) * 0.28; a = 0.35 + 0.65 * abs(sin(t * (0.3 + s * 0.5) + s * 90.0)); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = (1.0 + 1.6 * s) * projectionMatrix[1][1] * 9.0 / -m.z; }",
      fragmentShader: "uniform float k; uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(c * k * a * smoothstep(0.5, 0.0, d), 1.0); }" }));
    D.dust.frustumCulled = false; D.dust.renderOrder = 5;
  }
  group.add(D.pools, D.cones, D.cloths, D.shade, D.day, D.dust);
  return D;
}
// lamp glass and bulbs, brighter than white, so the film's glow picks them up
// (a big lit panel, like an onyx bar front, sets userData.panel and only ever reaches that)
export const burn = (m, k) => { if (m.userData.panel) k = Math.min(k, 1.4) / 1.4 * m.userData.panel; if (!m.userData.hue) m.userData.hue = m.color.clone(); m.color.copy(m.userData.hue).multiplyScalar(k); };
