/* Mise: watch mode (?watch=1). A night at the restaurants plays by itself, filmed by a director instead of the CCTV operator.
   The service is the game's own: a throwaway business (nothing is read from or saved to this device, see index.html) trades a real
   Saturday through SAM.advance, and MISE.floor hands its parties to the 3D rooms, just as a replay does, on a clock that runs about twenty
   times faster than life. js/room3d.js gives this file the camera (ROOM3D.direct); js/cine3d.js still picks the unplanned close shots.
     ?style=<id>   one style (STYLES, below); without it, a different one each time
     ?chapter=<n>  start at one chapter      ?tv=1  inside the channel: no controls, no hints
   Tells the page around it: ready, chapter, ended, failed. Listens for play and pause. The rest of the game never loads this file. */
(() => {
const Q = new URLSearchParams(location.search), TV = Q.get("tv") === "1", M = MISE;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const HOME = "https://woeman.github.io", FRIENDS = new Set([HOME, location.origin]);
if (TV) document.documentElement.classList.add("tv");

/* ---------- the page ---------- */
const $ = (cls, tag = "div") => { const e = document.createElement(tag); e.className = cls; return e; };
const wt = $("wt"), pic = $("wt-pic"), still = $("wt-still", "canvas"), dip = $("wt-dip"), cap = $("wt-cap"), out = $("wt-out");
out.textContent = "Tap or press any key to play"; wt.append(pic, still, dip, cap, out); document.body.append(wt); wt.setAttribute("role", "img"); wt.setAttribute("aria-label", "Mise plays itself: a night at the restaurants");
const pen = still.getContext("2d");
function tell(event, more) { const m = { app: "watch", event, ...more }; for (const o of new Set(window.parent === window ? [location.origin] : [location.origin, HOME])) try { window.parent.postMessage(m, o); } catch (e) {} }
let style = "", failed = false;
function fail(reason) { if (failed) return; failed = true; tell("failed", { game: "mise", style, reason: String(reason).slice(0, 200) }); if (!TV) cap.textContent = "This browser can't show the 3D rooms.", cap.style.opacity = 1; }

/* ---------- the night: a business of its own, traded by the engine and played back by the clock ---------- */
const nights = {};
// a Saturday with this event at each restaurant, from the game's own calendar
function saturday(ev, month) { for (let t = Date.parse("2026-01-03T02:00:00Z"), i = 0; i < 400; i++, t += 7 * SAM.DAY) { const s = SAM.syd(t); if (s.dow === 6 && SAM.dayEvent(s.ymd) === ev && (!month || s.ymd.slice(5, 7) === month)) return s.ymd; } return "2026-12-05"; }
const moment = (ymd, hm) => { let t = Date.parse(ymd + "T00:00:00+11:00"); const s = SAM.syd(t); t -= (s.ymd === ymd ? s.h : s.h - 24) * 36e5; return t + hm * 36e5; }; // Sydney's clock, summer or winter
function night(rid, ev, month, prepare) {
  const key = rid + ev + (month || "") + (prepare ? prepare.name : ""); if (nights[key]) return nights[key];
  const ymd = saturday(ev, month), st = SAM.fresh(moment(ymd, 12)); if (prepare) prepare(st); SAM.advance(st, moment(ymd, 24.4));
  const svc = st.r[rid].hist.find(h => h.ymd === ymd); if (!svc) throw new Error("no service on " + ymd);
  return nights[key] = { rid, st, ymd, svc, fest: ev === "fest", december: ymd.slice(5, 7) === "12" };
}

/* ---------- the director ---------- */
let R = null, now = null, V3; // R: what room3d.js hands over; now: the chapter on air
const eye = [0, 2, 0], see = [0, 1, 0]; let fov = 30, focus = null, open = 1, near = 0.2;
let shot = null, cutting = 0, since = 0, vt = 0, floorAt = 0, svcKey = "", line = null, held = false, over = false, begun = false, airing = false, chapT = 0, dipTo = 1, dipK = 1, sway = 0;
const boss = {
  walls: null, noBlake: false,
  aim(camera, dt, aspect) {
    if (!shot) return true;
    camera.position.set(...eye); camera.near = near; camera.far = R.V.id === "fine" ? 250 : 220;
    let v = fov; if (aspect < 16 / 9) { const w = Math.tan(fov * Math.PI / 360) * 16 / 9, keep = aspect < 1 ? 0.5 : 0.86; v = clamp(2 * Math.atan(Math.max(Math.tan(fov * Math.PI / 360), w * keep / aspect)) * 180 / Math.PI, fov, 62); } // on a tall phone, see a little more
    camera.fov = v; camera.up.set(Math.sin(sway * 0.4) * 0.0016, 1, 0); camera.lookAt(...see); camera.up.set(0, 1, 0);
    const u = R.film.lens.u, d = Math.hypot(...eye.map((e, i) => e - (focus || see)[i])); u.near.value = camera.near; u.far.value = camera.far; u.focus.value = d; u.open.value = open;
    return true;
  },
  after(dt) { // the room has just been drawn
    if (held) { if (pic.firstChild) { grab(); pic.dataset.off = 1; pic.firstChild.remove(); } return; }
    if (cutting === 1) { grab(); cutting = 2; next(); }
    if (!airing && shot && ready()) { // up from black, once everyone is dressed and the room is as it should be
      airing = true; dipTo = 0; if (!begun) { begun = true; tell("ready", { game: "mise", style, seconds: Math.round(left()) }); prepare(); }
      tell("chapter", { title: now.title }); if (now.cap) say(now.cap);
    }
  }
};
function grab() { const c = R.renderer.domElement; if (still.width !== c.width || still.height !== c.height) { still.width = c.width; still.height = c.height; } pen.drawImage(c, 0, 0); still.style.opacity = fadeK = 1; }
let fadeK = 0;

const people = () => { const v = R.V; return [...v.guests, ...v.waiters, ...v.chefs, v.bartender, v.pianist, ...(v.smokers || []), R.blake].filter(p => p && p.g.parent); };
let hidden = [];
function clearLens() { // nobody walks through the lens
  hidden.forEach(p => { p.g.visible = true; }); hidden = [];
  for (const p of people()) if (p.g.visible && Math.hypot(p.g.position.x - eye[0], p.g.position.z - eye[2]) < 0.42 && eye[1] < 2) { p.g.visible = false; hidden.push(p); }
}

const lerp3 = (o, a, b, t) => { for (let i = 0; i < 3; i++) o[i] = mix(a[i], b[i], t); };
// a point on a smooth line through any number of places
function along(o, pts, t) { const n = pts.length - 1; if (n < 2) return lerp3(o, pts[0], pts[n], t); const s = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(s)), f = s - i, p = k => pts[clamp(k, 0, n)]; for (let k = 0; k < 3; k++) { const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k]; o[k] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); } }

/* shots. Planned: { d: seconds, p: [places the camera passes through], l: [what it looks at, along the way], f: [lens, in degrees], o: how soft the background is, z: what's in focus, k: which light (street, terrace, or a room) }
   Found: { d, find: which moments will do, in order of preference, as the operator names them: t table, p plates, w a waiter with a course, arr arrivals, chef, bartender, pianist, pass, smoke, blake } */
let queue = [], seen = [];
function pickFound(s) {
  const C = R.cine.scout, map = C.map(); if (!map.ready) { if (dipK < 0.99 && airing) return null; while (!map.work(20)); } // what is solid in this room: read ahead of time, a little each frame (beat)
  const areas = s.in || ["dining"], list = [];
  for (const a of areas) list.push(...C.find(a));
  const late = kit.late; if (late && late.path.length > 1) list.push({ id: "late", score: 1, w: 2.1, at: o => o.set(late.g.position.x, 1.15, late.g.position.z), party: [late], who: late, dur: 9, away: 0.5, moving: true, goal: late.path[late.path.length - 1], done: () => !late.path.length });
  for (const w of R.V.waiters) if (w.g.visible && !w.seated && w.real && Math.abs(w.g.position.x) < 6.5 && w.g.position.z > -4.4) list.push({ id: "crew" + R.V.waiters.indexOf(w), score: Math.random(), w: 2.2, at: o => o.set(w.g.position.x, 1.12, w.g.position.z), party: [w], who: w, dur: 9, away: 0.5, moving: w.path.length > 0, goal: w.path[w.path.length - 1] });
  const b = R.blake; if (b.g.visible && b.real) list.push({ id: "blake", score: 1, w: 2.2, at: o => o.set(b.g.position.x, 1.22, b.g.position.z), party: [b], who: b, dur: 9, away: 0.5, moving: b.path.length > 1, goal: b.path[b.path.length - 1] });
  for (const m of list) if (!m.over && !m.fixed) m.w *= 1.4; // stand back a little further than the game's operator does: the room is the star
  for (const want of s.find) {
    const mine = s.mine && s.mine(), re = new RegExp("^(" + want + ")"), fit = list.filter(m => re.test(m.id) && (!mine || m.table === mine.id)).sort((a, b) => (seen.includes(a.id) - seen.includes(b.id)) || b.score - a.score);
    for (const m of fit.slice(0, 5)) { const p = C.place(m); if (!p) continue; seen.push(m.id); if (seen.length > 9) seen.shift(); const from = p.from.toArray(), to = p.to.toArray();
      if (m.over && !m.fixed && m.id !== "pass") { // food is filmed from above and to one side, clear of the candle and the flowers in the middle of the table
        const c = m.at(new V3()), a0 = m.across ? Math.atan2(m.across[0], m.across[1]) : Math.atan2(from[0] - c.x, from[2] - c.z), r = m.across ? 1.0 : 0.85;
        const free = a => { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; return !map.solid(x, c.y + 0.75, z) && !map.solid(x, c.y + 0.4, z) && people().every(p => !p.g.visible || Math.hypot(p.g.position.x - x, p.g.position.z - z) > 0.5); };
        const a = (m.across ? [1.0, -1.0, 0.8, -0.8, 1.2, -1.2, 0] : [0]).map(o => a0 + o).find(free) ?? a0;
        [from, to].forEach((q, i) => { const k = a - i * 0.16, d = r * (1 - i * 0.08); q[0] = c.x + Math.sin(k) * d; q[2] = c.z + Math.cos(k) * d; q[1] = c.y + 0.82 - i * 0.12; }); m.w = 1.42; m.open = 1.5;
      }
      return { ...s, live: m, from, to, key: m.id }; }
  }
  return null;
}
const FALL = { // if nothing can be filmed just now: the room itself, from somewhere new each time
  fine: [{ p: [[-3.2, 1.6, 6.3], [-2.2, 1.5, 6.0]], l: [[0, 1.05, -2]], f: [36], o: 0.35 }, { p: [[4.4, 1.6, -5.9], [3.2, 1.5, -6.0]], l: [[-3, 1.0, 1.6]], f: [38], o: 0.35 }, { p: [[-4.8, 1.5, -5.9], [-4.8, 1.42, -4.4]], l: [[0, 1.05, 3.6]], f: [38], o: 0.35 }, { p: [[4.7, 1.6, 2.0], [4.65, 1.5, 0.6]], l: [[-4, 1.0, -2.4]], f: [38], o: 0.35 }],
  pizza: [{ p: [[5.6, 1.7, 6.2], [4.6, 1.6, 6.0]], l: [[-1, 1.0, -1]], f: [40], o: 0.35 }, { p: [[-6.7, 1.6, 2.6], [-6.6, 1.5, 1.2]], l: [[1, 0.95, -1.6]], f: [40], o: 0.35 }, { p: [[5.5, 1.65, -4.5], [5.4, 1.55, -3.6]], l: [[-2, 0.95, 2.4]], f: [40], o: 0.35 }, { p: [[2.3, 1.55, 6.2], [2.3, 1.45, 4.9]], l: [[0, 0.95, -2]], f: [40], o: 0.35 }] };
let fell = 0;
function next() {
  let s = queue.shift(); if (!s) return endChapter();
  if (s.find) { const f = pickFound(s); s = f || { ...(s.or || FALL[R.V.id][fell++ % 4]), d: s.d, cap: s.cap }; }
  start(s);
}
function start(s) {
  shot = s; since = 0; if (s.do) s.do(); boss.walls = s.walls || null;
  if (s.cap) say(s.cap); const key = s.k || (R.V.id === "fine" ? "dining" : "dining");
  if (s.live) { s.mid = s.live.at(new V3()).clone(); s.hold = s.mid.clone(); }
  move(0); if (key !== start.key || s.cut) { start.key = key; } ROOM3D.setCam(key); if (s.live && s.live.id === "chef0" && R.V.id === "pizza") R.film.u.glow.value *= 0.3; // up against the fire, the glow would swallow him
  R.film.lens.on = !R.film.lens.off; trimAt = 0;
  R.film.u.tint.value.set(...(s.tint || s.live && s.live.tint && s.live.tint.map(v => v < 0.6 ? v * 0.72 : v) || [1, 1, 1]));
}
let trimAt = 0;
function move(dt) {
  const s = shot; if (!s) return; const u = clamp(since / s.d, 0, 1), e = s.even ? u : mix(u, smooth(u), 0.55);
  if (s.live) {
    lerp3(eye, s.from, s.to, e); const a = s.live.at(new V3()); s.mid.lerp(a, dt ? 1 - Math.exp(-dt * (s.live.moving ? 4 : 1.6)) : 1); see[0] = s.mid.x; see[1] = s.mid.y - 0.035; see[2] = s.mid.z;
    const d = Math.hypot(eye[0] - see[0], eye[1] - see[1], eye[2] - see[2]); fov = clamp(2 * Math.atan((s.w || s.live.w) / 2 / d / (16 / 9)) * 180 / Math.PI, 9, 46); focus = null; open = (s.o || s.live.open || 1.25) * (s.live.over ? 0.9 : 1.2);
  } else { along(eye, s.p, e); along(see, s.l, e); if (s.eye) { const w = s.eye(since); if (w) { s.at = s.at || see.slice(); for (let i = 0; i < 3; i++) { s.at[i] = mix(s.at[i], w[i], dt ? 1 - Math.exp(-dt * 1.5) : 0); see[i] = s.at[i]; } } } fov = mix(s.f[0], s.f[s.f.length - 1], e); focus = s.z || null; open = (s.o ?? 0.8) * 0.62; }
  sway += dt; const h = s.still ? 0 : 1; eye[0] += Math.sin(sway * 0.61) * 0.007 * h; eye[1] += Math.sin(sway * 0.83 + 2) * 0.006 * h; near = s.near || 0.2;
}
function lost() { // a found shot whose subject has left, or gone behind something
  const s = shot, m = s.live; if (!m || since < 1.3 || s.d - since < 0.8) return false;
  if (!m.over && people().some(p => { if (!p.g.visible || (m.party || []).includes(p)) return false; const x = p.g.position.x - eye[0], z = p.g.position.z - eye[2], d = Math.hypot(x, z), lx = see[0] - eye[0], lz = see[2] - eye[2], L = Math.hypot(lx, lz); return d < Math.min(1.35, L - 0.7) && (x * lx + z * lz) / d / L > 0.94; })) return true; // somebody has stopped in front of the lens
  if (m.party && !m.fixed && !m.party.some(p => p.g.visible && p.g.parent)) return true;
  return m.moving ? !!(m.done && m.done() && (s.gone = (s.gone || 0) + 0.033) > 2.2) : m.at(new V3()).distanceTo(s.hold) > 1.2;
}

/* ---------- captions: one at a time ---------- */
let capAt = -1, capFor = 5.2;
function say(t, small) { line = t; capAt = 0; cap.textContent = ""; if (small || t.includes("|")) { const [a, b] = t.split("|"), i = document.createElement("i"); i.textContent = a.trim(); cap.append(i, b.trim()); } else cap.textContent = t; }

/* ---------- the clock, the floor and the weather ---------- */
const phaseNow = () => now.phase || "service";
function keepTime(dt, force) {
  const n = now.night, hour = (vt - moment(n.ymd, 0)) / 36e5; vt += dt * 1000 * now.rate; floorAt -= dt;
  const live = phaseNow() === "service", weather = typeof now.weather === "function" ? now.weather(hour) : now.weather || "clear";
  if (floorAt <= 0 || force) {
    floorAt = 1.2; const fl = live ? M.floor(n.st, n.rid, n.svc, vt) : { tabs: [] }, ts = fl.tabs.filter(x => x.room !== "bar"), level = ts.length ? ts.filter(x => x.p && x.stage !== "empty" && x.stage !== "reset").length / ts.length : 0;
    now.level = level; const key = [n.rid, phaseNow(), Math.round(level * 10), Math.floor(hour * 12), weather].join();
    if (key !== svcKey || force) { svcKey = key; ROOM3D.setService({ venue: n.rid, open: live, level, phase: phaseNow(), hour: (now.hour ?? hour) % 24, weather, fest: n.fest, december: n.december }); }
    if (force) R.V.synced = false;
    ROOM3D.setFloor(live ? fl.tabs : [], live);
  }
}
const casts = rid => rid === "fine" ? ["butler", "chef-fine", "barfine", "blake", "guest-fine", "pianist"] : ["waiter", "chef-pizza", "barman", "blake", "guest-pizza"];
let waited = 0;
const needed = () => { const ph = phaseNow(), all = casts(now.night.rid); return ph === "closed" ? [] : ph === "service" ? all : all.filter(c => !/guest|pianist/.test(c)); };
function ready() { waited += 0.033; return waited > 25 || (waited > (begun ? 0.25 : 1.2) && needed().every(R.ready) && !R.dressing && (now.unlock || []).every(k => R.UN && R.UN.on(k))); } // the real figures are in, and the room is as it should be

/* ---------- chapters ---------- */
let list = [], at = 0;
const secs = c => c.shots.reduce((n, s) => n + s.d, 0), left = () => list.slice(at).reduce((n, c, i) => n + secs(c) + (i ? 2.05 : 0), 0);
function openChapter(i) {
  at = i; now = list[i]; now.rate = now.rate ?? 20; vt = moment(now.night.ymd, now.from); queue = now.shots.slice(); seen = []; chapT = 0; start.key = "";
  boss.noBlake = !!now.noBlake; ROOM3D.setUnlocks({ [now.night.rid]: Object.fromEntries((now.unlock || []).map(k => [k, true])) }); ROOM3D.setView(now.view || "harbour");
  keepTime(0, true); if (now.setup) now.setup(); next(); still.style.opacity = fadeK = 0; airing = false; waited = 0;
}
// what later chapters need, fetched while the first one plays
function prepare() { for (const c of list) { R.need(...casts(c.night.rid)); for (const k of c.unlock || []) import(new URL(`js/${k}3d.js`, location.href)).catch(() => {}); } }
function endChapter() { if (at + 1 < list.length) { dipTo = 1; turning = true; } else { over = true; tell("ended", { game: "mise", style }); } }
let turning = false;

/* ---------- the beat, once a frame ---------- */
let last = 0;
function beat(ms) {
  requestAnimationFrame(beat); try { step(ms); } catch (e) { if (!slips++) console.error(e); if (slips > 60) fail(e.message); }
}
let slips = 0;
function step(ms) {
  const dt = last ? Math.min((ms - last) / 1000, 0.1) : 0; last = ms;
  if (!now || !shot || over) return;
  if (held) return;
  // the dip to black between places, and the dissolve between shots
  if (dipK !== dipTo) { dipK = clamp(dipK + Math.sign(dipTo - dipK) * dt / (dipTo ? 0.65 : 1.1), 0, 1); if (Math.abs(dipK - dipTo) < 0.001) dipK = dipTo; dip.style.opacity = smooth(dipK).toFixed(3); }
  if (turning && dipK === 1) { turning = false; openChapter(at + 1); return; }
  if (fadeK > 0 && cutting !== 1) { cutting = 0; fadeK = Math.max(0, fadeK - dt / 0.55); still.style.opacity = smooth(fadeK).toFixed(3); }
  if (capAt >= 0) { capAt += dt; cap.style.opacity = capAt < 0.9 ? smooth(capAt / 0.9) : capAt > capFor - 1 ? smooth(clamp(capFor - capAt, 0, 1)) : 1; if (capAt > capFor) { capAt = -1; cap.style.opacity = 0; } }
  if (!airing) { keepTime(0); move(0); return; }
  chapT += dt; since += dt; keepTime(dt); if (now.tick) now.tick(dt, chapT); if (shot.tick) shot.tick(dt, since);
  { const map = R.cine.scout.map(); if (!map.ready) map.work(3); }
  move(dt); clearLens(); trimAt += dt; if (trimAt > 1.6 && !shot.live) { trimAt = 0; R.lite.trim(R.V.group); }
  if (!cutting && !turning && dipTo === 0) {
    if (since >= shot.d) { if (queue.length) cutting = 1; else endChapter(); }
    else if (shot.live && lost()) { const more = shot.d - since; if (more > 2.4 || !queue.length) queue.unshift({ ...shot, live: null, d: more, cap: null, do: null }); else queue[0] = { ...queue[0], d: queue[0].d + more }; cutting = 1; }
  }
}

/* ---------- play and pause, and leaving ---------- */
// pausing keeps the last picture and takes the room off the page, which stops it drawing (js/room3d.js); play puts it back
function hold(on) { held = on; last = 0; if (!on && pic.dataset.off) { delete pic.dataset.off; ROOM3D.mount(pic); still.style.opacity = fadeK = 0; } }
addEventListener("message", e => { if (!FRIENDS.has(e.origin) || !e.data || e.data.app !== "watch") return; if (e.data.do === "pause" && !held) hold(true); if (e.data.do === "play" && held) hold(false); });
if (!TV) {
  const leave = () => { location.href = location.pathname; }; let hint = 0;
  setTimeout(() => { addEventListener("keydown", e => { if (!e.metaKey && !e.ctrlKey && !e.altKey) leave(); }); addEventListener("pointerdown", leave); }, 900);
  addEventListener("pointermove", () => { out.classList.add("on"); clearTimeout(hint); hint = setTimeout(() => out.classList.remove("on"), 1800); });
  const pads = () => { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && (p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > 0.6))) return leave(); setTimeout(pads, 250); }; pads();
}

/* ---------- things a script can ask for ---------- */
const kit = { night, moment, say,
  get V() { return R.V; }, get blake() { return R.blake; }, get LIFE() { return R.LIFE; }, get t() { return R.clock.elapsedTime; }, ask: (t, k, w) => R.ask(t, k, w),
  // one waiter fewer on the floor, and one more again
  short() { const w = R.V.waiters; if (w.length > 2) { const p = w.pop(); p.g.visible = false; p.path = []; p.job = p.visit = null; kit.away = p; } },
  back() { if (!kit.away) kit.short(); const p = kit.away; if (!p) return; kit.away = null; kit.late = p; p.g.position.set(R.V.DOOR.x, 0, R.V.DOOR.z); p.g.visible = true; p.path = R.route(R.V.DOOR, p.home); R.V.waiters.push(p); },
  busy: test => R.V.tables.filter(t => t.party.length > 1 && t.party.every(p => p.seated && p.real) && t.room === "dining" && (!test || test(t))),
  // the table a chapter is about: picked once somebody suitable is sitting there, and kept while they stay
  chosen(test) { let t = null; return () => { if (!t || !t.party.length || !t.party.every(p => p.seated)) t = kit.busy(test)[0] || kit.busy()[0] || null; return t; }; },
  // Blake goes over to a table, as he does on his rounds
  send(t) { const b = R.blake; if (!t || !b.g.visible) return; if (b.visit && b.visit.table.visitor === b) b.visit.table.visitor = null; b.visit = { kind: "chat", table: t }; b.st = "go"; b.path = R.route(b.g.position, R.standAt(t)); },
  get whale() { const p = R.UN && R.UN.part && R.UN.part("orca"); return p && p.whale; },
  rush(t) { const o = R.orders, i = t ? o.indexOf(t) : -1; if (i > 0) o.unshift(...o.splice(i, 1)); }, // their plates go out next
  toast(t) { if (t) t.toastAt = R.clock.elapsedTime + 0.4; },
  cheer(t) { if (t) t.party.forEach(p => { if (p.real) { p.act = null; R.LIFE.cheer(p, R.clock.elapsedTime, new V3(t.x, 1.3, t.z)); } }); }
};
const STYLES = WATCH_NIGHTS(kit);
/* ---------- begin ---------- */
const ids = Object.keys(STYLES);
style = STYLES[Q.get("style")] ? Q.get("style") : ids[Math.floor(Math.random() * ids.length)];
addEventListener("room3d-failed", () => fail("no WebGL"));
import(new URL("js/room3d.js", location.href)).then(async () => {
  V3 = (await import("three")).Vector3; R = ROOM3D.direct(boss); R.renderer.domElement.addEventListener("webglcontextlost", () => fail("the picture was lost"));
  window.__watch = { plan: () => { let t = 0; return list.map((c, i) => ({ n: i + 1, title: c.title, from: t, shots: c.shots.map(x => { const r = +t.toFixed(2); t += x.d; return [r, x.d, x.find ? x.find.join() : "set"]; }), end: t += i + 1 < list.length ? 2.05 : 0 })); }, get now() { return { chapter: at + 1, since, key: shot && shot.key, u: +(shot ? since / shot.d : 0).toFixed(2), vt: SAM.clock(SAM.syd(vt)), level: now.level, fov: +fov.toFixed(1), eye: eye.map(v => +v.toFixed(2)), mem: R.renderer.info.memory, calls: R.film.info.calls, stage: R.lite.stage }; }, get over() { return over; } }; // for the tests
  if (Q.has("scout")) { window.__w = { R, night, moment, set(o) { now = { rate: 0, ...o }; now.night = night(o.rid, o.ev || "none", o.month); vt = moment(now.night.ymd, o.from); boss.noBlake = false; ROOM3D.setUnlocks({ [o.rid]: Object.fromEntries((o.unlock || []).map(k => [k, true])) }); keepTime(0, true); begun = airing = true; dip.style.opacity = 0; shot = shot || { p: [[0, 2, 0]], l: [[0, 1, -3]], f: [30], d: 1e6 }; }, look(s) { start({ d: 1e6, still: true, ...s }); }, found(s) { const f = pickFound(s); if (f) start({ ...f, d: 1e6 }); return f && f.key; } }; dipTo = dipK = 0; ROOM3D.mount(pic); requestAnimationFrame(beat); tell("ready", {}); return; }
  list = STYLES[style].chapters(); ROOM3D.setVenue(list[0].night.rid); ROOM3D.mount(pic);
  openChapter(clamp((+Q.get("chapter") || 1) - 1, 0, list.length - 1)); requestAnimationFrame(beat);
}).catch(e => { console.warn("watch mode:", e); fail(e && e.message || "could not load"); });
})();
