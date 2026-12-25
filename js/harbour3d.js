/* Mise: the view past Il Margine's terrace (imported by room3d.js). Gemini's photographs (art/views/web) on a curved
   backdrop, drawn by one shader that follows the clock and the weather: the golden-hour harbour regraded to a blue midday,
   faded into its night photo (the two line up exactly) at dusk, with moving water, twinkling windows, the lighthouse's
   sweep, and cloud, mist or rain over it. The other views are one photo each, tinted by the hour. */
import * as THREE from "three";

const ART = new URL("../art/views/web/", import.meta.url).href;
export const VIEWS = { // hz is where the horizon sits in the photo (0 top, 1 bottom)
  harbour: { golden: "harbour-golden-hour", night: "harbour-night", hz: 0.45 },
  cliffs: { golden: "cliffs-sunset", hz: 0.4 }, vineyard: { golden: "vineyard-dusk", hz: 0.36 },
  street: { golden: "old-town-rain", hz: 0.55 }, terrace: { golden: "city-terrace-winter", hz: 0.4 }
};
const clamp = x => Math.max(0, Math.min(1, x)), ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// where the harbour photo's water (red) and sky (green) are, traced by hand at 1600 x 900
function harbourMask() {
  const c = document.createElement("canvas"); c.width = 400; c.height = 225; const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, 400, 225); x.filter = "blur(1.6px)"; x.globalCompositeOperation = "lighter";
  const poly = (col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a / 4, b / 4)); x.fill(); };
  poly("#f00", [[640, 476], [740, 442], [850, 446], [880, 495], [900, 560], [1050, 592], [1100, 574], [985, 655], [820, 715], [630, 800], [540, 822], [250, 836], [90, 622], [240, 545], [430, 520], [480, 480]]);
  poly("#f00", [[960, 455], [1190, 408], [1190, 505]]);
  poly("#f00", [[1284, 404], [1600, 400], [1600, 900], [950, 900], [1110, 780], [1240, 660], [1400, 672], [1470, 640], [1340, 565], [1284, 510]]);
  poly("#0f0", [[0, 0], [1600, 0], [1600, 400], [1548, 400], [1420, 352], [1284, 330], [1262, 240], [1235, 212], [1205, 240], [1188, 322], [1060, 318], [1010, 296], [900, 288], [770, 286], [650, 294], [525, 268], [360, 262], [270, 236], [190, 216], [60, 200], [0, 194]]);
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}

export function makeHarbour({ R, spread, photo, shore, time, onColours }) {
  const H = R * photo * 9 / 16, blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const u = { a: { value: blank }, b: { value: blank }, mask: { value: blank }, span: { value: spread / photo }, hz: { value: 0.45 }, night: { value: 0 }, day: { value: 0 }, pair: { value: 0 }, lamp: { value: 0 }, grey: { value: 0 }, haze: { value: 0 }, hazeC: { value: new THREE.Color() }, dim: { value: 1 }, time };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: "varying vec2 q; void main(){ q = vec2(1.0 - uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D a, b, mask; uniform float span, hz, night, day, pair, lamp, grey, haze, dim, time; uniform vec3 hazeC; varying vec2 q;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
    float lum(vec3 c){ return dot(c, vec3(0.3, 0.55, 0.15)); }
    void main(){
      float x = (q.x - 0.5) * span + 0.5, m = abs(mod(x + 1.0, 2.0) - 1.0), side = smoothstep(0.0, 0.03, max(-x, x - 1.0)); // past its edges the photo is mirrored and softened
      vec2 p = vec2(m, q.y); vec2 M = texture2D(mask, p).rg * pair; float near = clamp((p.y - hz) / (1.0 - hz), 0.0, 1.0), W = M.r;
      vec2 s = vec2(p.x * 90.0, p.y * 260.0) / (0.25 + near * 1.6);
      float w1 = n(s + vec2(time * 0.35, -time * 0.8)) - 0.5, w2 = n(s * 1.9 - vec2(time * 0.5, time * 0.6)) - 0.5;
      vec2 o = vec2(w1 + w2 * 0.6, w2) * W * (0.0012 + near * 0.0045); float soft = side * 3.0;
      vec3 g = texture2D(a, p + o, soft).rgb, d = g; float L = lum(g);
      // midday: take the gold out of the stone and the water, and put a blue sky behind the same clouds
      d = mix(vec3(L), g, 0.72) * vec3(0.98, 1.12, 1.42) * 1.12; float cl = smoothstep(-0.02, 0.13, L - lum(texture2D(a, p, 6.5).rgb) + 0.03);
      vec3 blue = mix(vec3(0.10, 0.27, 0.62), vec3(0.50, 0.68, 0.83), smoothstep(0.0, hz, p.y)); d = mix(d, mix(blue, vec3(0.86, 0.9, 0.94), cl * 0.75), M.g);
      d = mix(d, d * vec3(0.62, 0.92, 1.12) + vec3(0.0, 0.02, 0.04), W);
      vec3 c = mix(g, d, day);
      vec3 k = pair > 0.5 ? texture2D(b, p + o, soft).rgb : g * vec3(0.16, 0.2, 0.36) + g * smoothstep(0.45, 0.95, L) * vec3(0.7, 0.5, 0.25);
      float hot = smoothstep(0.25, 0.8, lum(k)); k *= 1.0 + hot * (0.9 + 0.5 * sin(time * (1.0 + 3.0 * h(floor(p * 220.0))) + 40.0 * h(floor(p * 220.0) + 3.0)));
      k += k * W * smoothstep(0.1, 0.35, w1 + w2) * 1.6;
      c += vec3(1.0, 0.86, 0.6) * W * smoothstep(0.42, 0.62, w1 + w2) * (0.35 + near) * (1.0 - night) * (1.0 - grey) * 0.55; // sun on the ripples
      c = mix(c, k, night);
      // cloud and rain take the colour and the sun away
      c = mix(c, vec3(lum(c)) * vec3(0.88, 0.97, 1.08), grey * (1.0 - hot * night)) * mix(1.0, 0.8, grey * M.g);
      // the lamp turns: a beam to each side as it swings across, and a flash as it faces us
      if (lamp > 0.01) { vec2 r = (p - vec2(0.7725, 0.302)) * vec2(1.78, 1.0); float t = time * 0.55, f = cos(t), e = sin(t), dx = max(r.x * (f < 0.0 ? -1.0 : 1.0), 0.0);
        float beam = smoothstep(0.0, 0.004, dx) * exp(-abs(r.y + r.x * 0.05) / (0.004 + dx * 0.075)) * exp(-dx * 2.6 / max(abs(f), 0.08)) * abs(f);
        c += vec3(1.0, 0.86, 0.6) * lamp * (beam * (0.24 + haze * 0.5) * (1.0 - side) + pow(max(e, 0.0), 30.0) * exp(-length(r) * 34.0) * 5.0 + exp(-length(r) * 90.0) * 2.0); }
      float far = mix(smoothstep(1.0, 0.0, abs(p.y - hz) * 3.2), 1.0, haze * 0.55); c = mix(c, hazeC, clamp(haze * far * (0.75 + 0.5 * n(vec2(p.x * 5.0 - time * 0.02, p.y * 9.0))), 0.0, 0.95) * (1.0 - hot * night * 0.6));
      gl_FragColor = vec4(c * dim * mix(1.0, 0.82, side), 1.0); }` });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true, Math.PI - spread / 2, spread), mat); mesh.visible = false;
  const tex = {}, mean = {}; let id = "harbour", state = { hour: 20, weather: "clear" }, shown = false;
  const get = name => tex[name] || (tex[name] = (() => {
    const t = new THREE.TextureLoader().load(ART + name + ".jpg", im => {
      const c = document.createElement("canvas"); c.width = 16; c.height = 9; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im.image, 0, 0, 16, 9);
      const row = y => { const d = x.getImageData(0, y, 16, 1).data, o = [0, 0, 0]; for (let i = 0; i < 64; i++) if (i % 4 < 3) o[i % 4] += d[i] / 16 / 255; return new THREE.Color().setRGB(...o, THREE.SRGBColorSpace); };
      mean[name] = [row(8), row(0)]; apply();
    }); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; })());
  function apply() {
    const set = VIEWS[id], { hour, weather } = state, night = clamp(ramp(18.7, 20.1, hour) + 1 - ramp(5.2, 6.6, hour)), day = ramp(6.8, 9, hour) * (1 - ramp(15.6, 17.6, hour)), pair = !!set.night;
    const wantA = !pair || night < 1, wantB = pair && night > 0; if (wantA) get(set.golden); if (wantB) get(set.night);
    const A = mean[set.golden], B = pair && mean[set.night]; if (!(A && wantA) && !(B && wantB)) return; // nothing to show yet: the painted harbour stays
    u.a.value = A ? tex[set.golden] : blank; u.b.value = B ? tex[set.night] : blank; if (pair && u.mask.value === blank) u.mask.value = harbourMask();
    u.pair.value = pair ? 1 : 0; u.hz.value = set.hz; u.night.value = pair && !B ? 0 : pair && !A ? 1 : night; u.day.value = pair ? day : 0;
    u.lamp.value = pair ? Math.max(night, weather === "mist" || weather === "rain" ? 0.5 : 0) : 0;
    const grey = u.grey.value = { cloud: 0.6, mist: 0.75, rain: 0.85 }[weather] || 0; u.haze.value = { mist: 0.85, rain: 0.5, heat: 0.3, cloud: 0.14 }[weather] || 0.05; u.dim.value = 1.1 - 0.35 * (weather === "rain" ? 1 : 0);
    u.hazeC.value.setHex(0xb9c6d0).lerp(new THREE.Color(weather === "heat" ? 0xf2d8b0 : 0xd8b098), (1 - day) * (1 - grey) + (weather === "heat" ? 0.5 : 0)).lerp(new THREE.Color(0x141d30), night);
    const top = shore + set.hz * H; mesh.position.y = top - H / 2; mesh.visible = true;
    const mixed = i => { const c = new THREE.Color(); if (A) c.copy(A[i]); if (A && day && pair) c.multiply(new THREE.Color(i ? 0.6 : 0.6, 1, 1.5)); if (B) c.lerp(B[i], u.night.value); else if (!pair) c.lerp(c.clone().multiply(new THREE.Color(0.16, 0.2, 0.36)), night); const l = lumOf(c); return c.lerp(new THREE.Color(l * 0.88, l * 0.97, l * 1.08), grey).lerp(u.hazeC.value, u.haze.value * 0.5).multiplyScalar(u.dim.value); };
    onColours(mixed(0), mixed(1), top - H, !shown); shown = true;
  }
  const lumOf = c => c.r * 0.3 + c.g * 0.55 + c.b * 0.15;
  return { mesh, choose(v) { v = VIEWS[v] ? v : "harbour"; if (v !== id) { id = v; apply(); } }, set(hour, weather) { state = { hour, weather }; apply(); } };
}
