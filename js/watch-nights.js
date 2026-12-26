/* Mise: the scripts for watch mode (js/watch.js films them). A style is a list of chapters; a chapter is a time of night at one restaurant and
   a list of shots. s(seconds, camera path, where it looks, lens, more) is a planned shot; f(seconds, what to look for, more) lets the camera
   operator find one (t a table, p food, w a waiter with a course, arr arrivals, chef, bartender, pianist, pass, smoke, blake, crew any waiter), so those differ
   every time. Room positions are in metres: x across, z from the terrace or the kitchen (minus) to the street (plus). */
window.WATCH_NIGHTS = K => {
const s = (d, p, l, f, more) => ({ d, p, l, f, ...more }), f = (d, find, more) => ({ d, find, ...more });
const takings = N => `${SAM.REST[N.rid].name} | ${N.svc.covers} guests, $${Math.round(N.svc.rev).toLocaleString("en-AU")}`; // the night's own books
const FOOD = "p\\d|p[BTPL]", TABLE = "t\\d", ONE_SHORT = function oneShort(st) { for (const r of SAM.RIDS) MISE.setRoster(st, r, "busy", "waiter", st.m.roster[r].busy.waiter - 1); };
const out = { k: "terrace" }, town = { k: "street" }, glass = { walls: { back: true } };

/* ---------- Il Margine: one Saturday, from the laid tables to the last light out ---------- */
const margine = () => {
  const N = K.night("fine", "rain", "", ONE_SHORT), table = K.chosen(t => t.id === "11"); // on this night two people sit down at table 11 just before nine and wait
  const sweet = K.chosen(t => t.course === 3); // whoever is on dessert
  return [
    { title: "Before anyone arrives", night: N, from: 16.1, phase: "prep", rate: 6, cap: "Saturday | Il Margine", shots: [
      s(11, [[-4.4, 2.35, -9.6], [-1.6, 2.2, -9.9], [1.2, 2.15, -9.8]], [[1, 0.6, -24], [4, 0.5, -24]], [34, 33], { ...out, o: 0.045, z: [2, 0, -110] }),
      s(11, [[4.4, 1.6, 6.0], [2.4, 1.5, 5.6], [0.6, 1.42, 5.4]], [[-2.4, 1.15, -4], [-3.4, 1.1, -5]], [42, 38], { o: 0.5, z: [0, 1, 0.8] }),
      f(8, ["table"], { o: 1 }),
      s(9, [[-8.05, 1.62, -5.3], [-8.0, 1.5, -2.5]], [[-9.8, 1.45, -4.9], [-9.8, 1.35, -2.9]], [44], { o: 0.7 }),
      f(8, ["lay", "crew"], {}),
      s(9, [[8.25, 1.85, -0.9], [8.3, 1.72, -1.7]], [[8.35, 1.1, -5.6]], [42, 38], { o: 0.5, z: [8.8, 1.1, -4.6] }),
      s(8, [[2.4, 1.35, 4.5], [2.38, 1.15, 5.15]], [[2.38, 0.95, 7]], [40], { o: 0.8 }) ] },
    { title: "The staff meal", night: N, from: 16.6, phase: "meal", rate: 6, cap: "Half an hour to doors", shots: [
      s(9, [[5.6, 1.78, 3.1], [5.62, 1.6, 3.7]], [[7.7, 0.95, 4.9]], [50, 46], { o: 0.5 }),
      s(8, [[6.0, 2.35, 6.7], [6.5, 2.1, 6.75]], [[7.7, 0.85, 4.6]], [50, 46], { o: 0.5 }),
      s(10, [[-5.0, 1.5, -6.1], [-4.8, 1.45, -4.2]], [[-1.2, 1.25, 4], [-0.4, 1.15, 4]], [42], { o: 0.4 }) ] },
    { title: "Doors", night: N, from: 17.25, rate: 17, cap: "5:15 pm | One waiter short", setup: K.short, shots: [
      s(9, [[-5.3, 1.65, 0.5], [-5.55, 1.55, 1.5]], [[-9.1, 1.35, 4.2]], [44, 40], { o: 0.5 }),
      f(8, ["bartender"], { in: ["bar"] }),
      f(8, ["arr", TABLE]),
      s(10, [[-3.3, 1.5, -3.1], [-2.3, 1.5, -3.7]], [[0.6, 0.85, -14], [1.6, 0.8, -14]], [36, 33], { o: 0.4, z: [0, 1, -9.2] }),
      f(8, [TABLE]),
      f(8, ["w", "arr", TABLE]),
      s(11, [[0.2, 3.15, 6.7], [-0.4, 2.8, 5.2]], [[0, 1.05, -3.6]], [50, 46], { o: 0.15 }) ] },
    { title: "First courses", night: N, from: 18.15, rate: 18, cap: "6:10 pm | First courses", shots: [
      s(10, [[-9.3, 2.9, -6.1], [-7.8, 2.5, -5.7]], [[1.6, 0.75, 2.2]], [46], { o: 0.2 }),
      f(8, ["pianist"]),
      f(7, [FOOD]), f(9, ["w", TABLE]), f(7, [FOOD]),
      s(9, [[4.3, 1.62, -0.8], [4.4, 1.55, -2.4]], [[8.6, 1.25, -4.2], [8.6, 1.25, -4.6]], [40], { o: 0.5 }),
      f(8, [TABLE]), f(8, ["blake", TABLE]),
      s(10, [[-1.6, 1.5, 6.2], [-1.6, 1.42, 3.4]], [[-1.55, 1.25, -6]], [36], { o: 0.35, z: [-1.6, 1.2, -2] }) ] },
    { title: "The cellar", night: N, from: 18.95, rate: 14, cap: "The cellar wall", shots: [
      s(10, [[-6.3, 1.72, -3.42], [-7.4, 1.55, -3.42]], [[-9.8, 1.5, -3.55]], [48, 44], { o: 0.4 }),
      s(10, [[-8.35, 1.62, -1.5], [-8.3, 1.55, -5.2]], [[-9.8, 1.62, -1.9], [-9.8, 1.55, -4.8]], [42], { o: 0.7 }),
      s(9, [[-8.35, 1.4, -4.7], [-8.4, 1.3, -3.0]], [[-9.55, 1.0, -4.3], [-9.55, 1.0, -2.8]], [36], { o: 0.8 }),
      f(8, [TABLE], { in: ["cellar"] }) ] },
    { title: "Blue hour on the terrace", night: N, from: 19.55, rate: 10, cap: "7:30 pm | The terrace", setup() { K.V.smokers.forEach((p, i) => { p.timer = 0.2 + i * 7; }); }, shots: [
      s(11, [[2.6, 2.0, -8.3], [0.6, 1.9, -8.8]], [[5, 0.55, -22], [3, 0.45, -22]], [34], { ...out, o: 0.045, z: [2, 0, -110] }),
      s(10, [[-8.6, 1.75, -8.4], [-7.6, 1.6, -8.9]], [[1, 0.85, -11], [2, 0.85, -11]], [36, 33], { ...out, o: 0.5, z: [-5.7, 1, -9.2] }),
      s(10, [[2.5, 1.7, -7.9], [1.7, 1.58, -8.1]], [[-0.4, 0.98, -9.5]], [44, 40], { ...out, o: 0.5 }),
      f(9, ["smoke", "rail"], { ...out, in: ["terrace"] }),
      s(12, [[-3.4, 2.5, -14.6], [-1.6, 2.3, -14.0], [0.4, 2.2, -13.6]], [[0.4, 1.5, -4], [1.4, 1.4, -4]], [44], { ...glass, o: 0.25 }) ] },
    { title: "The pass", night: N, from: 19.95, rate: 16, cap: "The pass", shots: [
      s(9, [[8.3, 1.8, -0.8], [8.32, 1.7, -1.9]], [[8.3, 1.15, -5.6]], [42, 38], { o: 0.5, z: [8.8, 1.1, -4.4] }),
      f(7, ["chef2", "chef"], { in: ["kitchen"] }), f(6, ["pass"], { in: ["kitchen"] }), f(7, ["chef0", "chef1"], { in: ["kitchen"] }),
      s(8, [[8.5, 1.52, -2.2], [8.62, 1.42, -2.75]], [[9.35, 0.98, -4.3]], [36, 32], { o: 0.7 }),
      f(8, ["w", "pass"], { in: ["dining", "kitchen"] }),
      s(9, [[5.1, 1.65, -6.2], [5.0, 1.55, -3.4]], [[8.0, 1.2, -4.8], [8.0, 1.2, -3.8]], [44], { o: 0.5 }),
      f(7, [FOOD]) ] },
    { title: "The rush", night: N, from: 20.35, rate: 26, cap: "8:20 pm | Every table", shots: [
      s(5, [[4.6, 2.5, 5.9], [3.4, 2.3, 5.5]], [[-3, 0.9, -3]], [48], { o: 0.2 }),
      f(4.5, ["w", TABLE]), f(3.5, ["chef2"], { in: ["kitchen"] }), f(4, [FOOD]), f(4, [TABLE]), f(3.5, ["bartender"], { in: ["bar"] }),
      f(4.5, [TABLE]),
      f(4, ["chef0", "chef1"], { in: ["kitchen"] }), f(4.5, ["w", "pass"], { in: ["dining", "kitchen"] }), f(3.5, [FOOD]), f(4, ["tB"], { in: ["bar"] }), f(4, [TABLE]), f(3.5, ["pianist"]),
      f(4, ["pass"], { in: ["kitchen"] }), f(4.5, ["blake"]), f(4, [TABLE]),
      s(9, [[-9.3, 3.0, 0.6], [-8.0, 2.6, -0.2]], [[2.4, 0.7, -1.2]], [48], { o: 0.18 }) ] },
    { title: "Across town", night: K.night("pizza", "rain", "", ONE_SHORT), from: 20.55, rate: 24, weather: "cloud", cap: "Meanwhile, across town | Trattoria Pronto", shots: [
      s(8, [[9.8, 1.8, 14.6], [6.6, 1.65, 14.2]], [[-10, 2.4, 11.4], [-10, 2.2, 11]], [44], { ...town, o: 0.2 }),
      s(7, [[-1.6, 1.62, -2.2], [-2.8, 1.52, -3.0]], [[-5.1, 1.15, -5.7]], [42, 38], { o: 0.5, tint: [0.84, 0.82, 0.8] }),
      f(5, ["chef0"], { in: ["oven"] }), f(5, [TABLE]), f(4, [FOOD]),
      s(8, [[6.95, 1.75, 6.3], [6.95, 1.6, 4.4]], [[8.2, 0.95, -1]], [44], { o: 0.4, z: [8.1, 0.9, 2.2] }),
      f(5, ["w", TABLE]), f(5, ["bartender"], { in: ["bar"] }) ] },
    { title: "The private room", night: N, from: 20.72, rate: 9, cap: "The private room", shots: [
      s(10, [[3.4, 1.68, 6.4], [3.75, 1.6, 5.5]], [[7.6, 1.1, 4.7]], [40, 37], { o: 0.4 }),
      { ...f(8, ["tP"], { in: ["private"] }), do() { K.toast(K.V.tables.find(t => t.id === "P")); } },
      s(10, [[6.2, 2.22, 4.12], [8.8, 2.2, 4.12]], [[6.3, 2.18, 2.7], [8.9, 2.18, 2.7]], [46], { o: 0.6 }),
      f(7, ["pP"], { in: ["private"] }),
      s(10, [[5.75, 1.75, 3.2], [5.7, 1.62, 4.1]], [[7.9, 1.0, 5.1], [7.9, 1.0, 4.9]], [50, 46], { o: 0.4 }) ] },
    { title: "Rain", night: N, from: 20.8, rate: 12, weather: "rain", cap: "8:50 pm | Rain", shots: [
      s(11, [[-1.4, 1.5, -3.2], [-1.0, 1.5, -4.2]], [[1.2, 1.35, -9]], [42, 38], { o: 0.5, z: [0.4, 1.4, -7] }),
      s(10, [[-2.4, 1.75, -8.0], [-1.0, 1.7, -8.2]], [[2.6, 0.9, -14], [3.6, 0.9, -14]], [50, 46], { ...out, o: 0.2 }),
      f(8, [TABLE]),
      s(10, [[4.4, 1.5, -6.2], [2.6, 1.45, -6.3]], [[-4, 1.15, -6.0]], [40, 36], { o: 0.4, z: [-0.6, 1, -5.6] }),
      s(9, [[2.3, 1.65, -7.9], [1.6, 1.55, -8.1]], [[-0.4, 0.98, -9.5]], [44, 40], { ...out, o: 0.5 }),
      s(10, [[6.4, 2.4, -14.4], [4.2, 2.2, -14.0]], [[-0.4, 1.5, -4]], [44], { ...glass, o: 0.25 }) ] },
    { title: "Table 11 is waiting", night: N, from: 21.12, rate: 9, weather: "rain", cap: "Table 11 is still waiting", tick() { K.rush(table()); },
      shots: [
      f(7, [TABLE], { mine: table }),
      { ...f(9, ["blake"]), do() { K.send(table()); } },
      f(10, [TABLE], { mine: table }),
      { ...f(8, ["chef0", "chef1"], { in: ["kitchen"] }) },
      f(6, ["pass"], { in: ["kitchen"] }),
      f(9, ["w11", "w", "blake"]),
      { ...f(8, [FOOD], { mine: table }) },
      { ...f(9, [TABLE], { mine: table }), do() { K.toast(table()); } } ] },
    { title: "The room breathes out", night: N, from: 21.35, rate: 17, weather: "cloud", cap: "9:20 pm | The late shift walks in", setup: K.back, shots: [
      f(7, ["late", "blake"]),
      f(8, ["pianist"]),
      { ...f(8, [TABLE]), do() { K.busy().slice(0, 4).forEach(K.toast); } },
      f(7, [FOOD]), f(8, ["tB", "bartender"], { in: ["bar"] }), f(8, [TABLE]),
      s(9, [[2.9, 1.5, 3.4], [2.7, 1.3, 4.6]], [[2.38, 0.95, 7]], [38], { o: 0.7 }),
      s(11, [[0, 2.9, 5.4], [0.3, 2.5, 3.4]], [[0.2, 1.3, -6]], [48, 44], { o: 0.15 }) ] },
    { title: "Something sweet", night: N, from: 21.9, rate: 12, weather: "cloud", cap: "10 pm | Something sweet", shots: [
      s(11, [[4.7, 1.4, 5.5], [4.65, 1.4, 0.4]], [[1.2, 1.0, 1.4], [0.8, 1.0, -3.6]], [42], { o: 0.4 }),
      f(8, [FOOD], { mine: sweet }), f(8, [TABLE], { mine: sweet }),
      s(10, [[-3.1, 1.66, 2.15], [-3.8, 1.52, 2.35]], [[-5.4, 1.0, 3.9]], [42, 38], { o: 0.6 }),
      f(7, [FOOD], { mine: sweet }), f(8, ["blake", "crew"]) ] },
    { title: "Last tables", night: N, from: 22.55, rate: 14, weather: "clear", cap: "10:30 pm | Last tables", shots: [
      s(10, [[-4.8, 1.55, 6.3], [-4.7, 1.45, 3.6]], [[-3.4, 1.15, -5]], [38], { o: 0.4, z: [-3.4, 1, -1.8] }),
      f(9, [TABLE]), f(8, ["bartender"], { in: ["bar"] }), f(8, [FOOD, TABLE]),
      s(10, [[-7.7, 1.5, -1.6], [-7.6, 1.5, -4.2]], [[-9.8, 1.5, -2.2], [-9.8, 1.4, -4.4]], [46], { o: 0.6 }),
      f(9, [TABLE]) ] },
    { title: "Close", night: N, from: 23.2, phase: "close", rate: 8, cap: "11:15 pm | Close", shots: [
      s(10, [[4.5, 1.65, 5.7], [2.6, 1.55, 5.3]], [[-2.6, 1.0, -3]], [42], { o: 0.4, z: [0, 1, 0] }),
      f(8, ["lay", "crew"]), f(8, ["lay", "crew"]),
      s(9, [[8.3, 1.75, -0.9], [8.3, 1.65, -1.8]], [[8.3, 1.1, -5.6]], [42], { o: 0.5, z: [8.8, 1.1, -4.6] }) ] },
    { title: "After", night: N, from: 24.3, phase: "closed", rate: 4, shots: [
      s(10, [[-3.7, 1.62, 1.7], [-4.3, 1.45, 2.15]], [[-5.4, 0.92, 4.2]], [40, 36], { o: 0.6 }),
      s(12, [[1.6, 1.5, 2.2], [0.4, 1.48, -1.0]], [[-1.0, 1.35, -8], [-0.4, 1.4, -10]], [42], { o: 0.3, z: [-0.8, 1, -4] }),
      s(12, [[3.4, 2.3, -14.2], [0.6, 2.1, -13.6]], [[0.4, 0.9, -5], [-0.6, 0.9, -5]], [38], { ...glass, o: 0.2 }),
      s(22, [[-2.2, 2.2, -11.0], [0.6, 2.05, -11.25]], [[1.4, 0.6, -25], [4.6, 0.55, -25]], [34, 31], { ...out, o: 0.045, z: [2, 0, -110], cap: takings(N) }) ] }
  ];
};

/* ---------- Trattoria Pronto: festival Saturday, two hundred through the door ---------- */
const pronto = () => {
  const N = K.night("pizza", "fest", "12", ONE_SHORT), F = N, table = K.chosen(t => t.party.length >= 3 && t.x > -4 && t.z > -3);
  const AISLE = s(5, [[5.6, 1.55, 5.6], [5.5, 1.5, 3.4]], [[-1, 0.95, -2], [-1.6, 0.95, -3]], [44], { o: 0.45 });
  return [
    { title: "The street", night: N, from: 17.1, hour: 18.3, rate: 10, cap: "Festival Saturday | Trattoria Pronto", shots: [
      s(9, [[11.4, 1.9, 15.2], [7.8, 1.75, 14.8]], [[-14, 3.6, 12.8]], [46], { ...town, o: 0.2 }),
      s(8, [[-7.4, 1.6, 15.6], [-4.2, 1.6, 15.0]], [[-3.2, 1.75, 8], [-0.2, 1.75, 8]], [42], { ...town, o: 0.35 }),
      s(8, [[8.6, 1.65, 10.4], [7.0, 1.6, 9.9]], [[-6, 1.75, 10.6]], [42, 38], { ...town, o: 0.4 }) ] },
    { title: "Doors", night: N, from: 17.4, rate: 26, cap: "No bookings", shots: [
      f(6, ["arr", TABLE]),
      s(7, [[-3.0, 1.62, -2.2], [-3.3, 1.56, -3.0]], [[-5.1, 1.2, -5.7]], [44], { o: 0.6, tint: [0.86, 0.85, 0.84] }),
      f(5, [FOOD]), f(6, ["arr", "w", TABLE]),
      s(7, [[-5.7, 1.68, -4.3], [-5.8, 1.6, -3.2]], [[-9, 1.3, 1.4]], [44, 40], { o: 0.4 }),
      f(5, ["bartender"], { in: ["bar"] }) ] },
    { title: "The oven", night: N, from: 18.6, rate: 24, cap: "Four hundred and thirty degrees", shots: [
      f(7, ["fire"], { in: ["oven"], tint: [0.62, 0.6, 0.58] }), f(7, ["chef0"], { in: ["oven"] }),
      s(7, [[-4.4, 1.75, -3.0], [-4.7, 1.62, -3.35]], [[-5.3, 1.12, -5.6]], [36, 30], { o: 0.7, tint: [0.8, 0.78, 0.76] }),
      f(5, ["pass"], { in: ["kitchen"] }), f(6, ["w", FOOD]), f(5, [FOOD]) ] },
    { title: "Lights on", night: N, from: 19.45, rate: 12, cap: "7:30 pm | The whole street", shots: [
      s(10, [[10.4, 1.7, 13.2], [6.0, 1.6, 13.2]], [[-14, 3.3, 13], [-14, 3.0, 13]], [46, 42], { ...town, o: 0.2 }),
      s(8, [[4.0, 1.62, 10.3], [2.0, 1.55, 9.95]], [[-10, 1.85, 10.5]], [42, 38], { ...town, o: 0.3 }),
      s(8, [[-5.4, 1.6, 15.6], [-2.8, 1.6, 15.2]], [[-2.2, 1.8, 8], [0.2, 1.8, 8]], [42], { ...town, o: 0.3 }) ] },
    { title: "Slammed", night: N, from: 19.9, rate: 34, cap: "8:00 pm | One short, two hundred in", setup: K.short, shots: [
      s(4, [[-6.6, 1.95, 4.8], [-5.6, 1.9, 4.75]], [[3, 0.85, -2.4]], [48], { o: 0.14 }),
      f(3, ["w", TABLE]), f(3, ["chef1", "chef2"], { in: ["kitchen"] }), f(3, [FOOD]), f(3, ["chef0"], { in: ["oven"] }), f(3.5, [TABLE]), f(3, ["bartender"], { in: ["bar"] }),
      f(3.5, [TABLE]),
      f(3, ["pass"], { in: ["kitchen"] }), f(3.5, ["w", TABLE]), f(3, [FOOD]),
      s(4, [[6.95, 1.75, 6.2], [6.95, 1.65, 5.0]], [[8.2, 0.95, 0]], [42], { o: 0.5, z: [8.1, 0.9, 2] }),
      f(3, ["tL", TABLE], { in: ["long", "dining"] }), f(3, ["chef1", "chef2"], { in: ["kitchen"] }), f(3, ["blake", "w"]), f(3, [FOOD]), f(3, ["tB"], { in: ["bar"] }), AISLE,
      s(5, [[2.9, 1.75, -3.1], [1.4, 1.7, -3.1]], [[2.4, 1.2, -7], [1.2, 1.2, -7]], [48], { o: 0.4 }) ] },
    { title: "The forgotten birthday", night: N, from: 20.6, rate: 7, cap: "Nonna's cake never came", shots: [
      f(7, [TABLE], { mine: table }),
      { ...f(8, ["blake"]), do() { K.send(table()); } },
      f(8, [TABLE], { mine: table }),
      f(5, ["pass"], { in: ["kitchen"] }),
      { ...f(9, [TABLE], { mine: table }), do() { const m = table(); if (!m) return; K.cheer(m); setTimeout(() => K.busy(t => t !== m && Math.hypot(t.x - m.x, t.z - m.z) < 4.5).forEach(K.cheer), 900); } },
      { ...f(7, [TABLE]), do() { K.busy().slice(0, 6).forEach(K.toast); } } ] },
    { title: "Third sitting", night: N, from: 21.2, rate: 26, cap: "The third sitting", setup: K.back, shots: [
      f(5, ["late", "w"]),
      s(8, [[7.05, 1.7, 6.6], [7.0, 1.6, 4.6]], [[8.2, 0.95, -1]], [42], { o: 0.5, z: [8.1, 0.9, 2.4] }),
      f(6, ["tL"], { in: ["long"] }), f(6, ["w", TABLE]), f(5, [FOOD]),
      s(8, [[-5.8, 1.7, 5.4], [-5.7, 1.6, 3.6]], [[-9, 1.35, -1]], [44], { o: 0.4 }),
      f(6, ["tB"], { in: ["bar"] }), f(6, [TABLE]), f(6, ["fire"], { in: ["oven"], tint: [0.62, 0.6, 0.58] }) ] },
    { title: "Close", night: N, from: 23.15, phase: "close", rate: 8, cap: "11:10 pm | Chairs back", shots: [
      s(8, [[5.6, 1.65, 5.6], [4.4, 1.55, 5.3]], [[-1.6, 0.95, -1]], [44], { o: 0.4 }),
      f(7, ["lay", "crew"]), f(7, ["corner"], { in: ["cellar"] }) ] },
    { title: "The street, late", night: K.night("pizza", "rain", "12"), from: 24.2, phase: "closed", rate: 4, weather: "rain", shots: [
      s(10, [[9.2, 1.6, 12.4], [6.4, 1.55, 12.5]], [[-12, 2.2, 13]], [44], { ...town, o: 0.25 }),
      s(9, [[-5.6, 1.7, 15.4], [-2.8, 1.65, 15.2]], [[-2.2, 1.8, 7.4], [0.6, 1.8, 7.4]], [42], { ...town, o: 0.35 }),
      s(16, [[10.6, 2.2, 15.4], [12.6, 3.4, 16.4]], [[-16, 3.8, 12.6]], [44, 48], { ...town, o: 0.15, cap: takings(F) }) ] }
  ];
};

/* ---------- after hours: nobody in the picture, slow, room by room and through the weather ---------- */
const after = () => {
  const N = K.night("fine", "none"), R = K.night("pizza", "rain", "12"), quiet = { phase: "closed", rate: 5, noBlake: true };
  return [
    { ...quiet, title: "Wet street", night: R, from: 25.1, weather: "rain", cap: "After hours", shots: [
      s(16, [[10.4, 1.7, 12.9], [4.6, 1.6, 12.9]], [[-14, 2.6, 13]], [44, 40], { ...town, o: 0.25 }),
      s(14, [[-7.6, 1.55, 14.9], [-3.4, 1.55, 14.6]], [[-3.4, 1.75, 8], [0.6, 1.75, 8]], [42], { ...town, o: 0.4 }) ] },
    { ...quiet, title: "Embers", night: R, from: 25.4, weather: "rain", shots: [
      s(15, [[-1.0, 1.55, -1.6], [-3.1, 1.45, -3.1]], [[-5.0, 1.1, -5.6]], [44, 36], { o: 0.6 }),
      s(14, [[-6.4, 1.6, 5.6], [-6.2, 1.5, 1.6]], [[-9.2, 1.4, 0], [-9.2, 1.35, -2.6]], [44], { o: 0.5 }),
      f(10, ["table"], { o: 1 }) ] },
    { ...quiet, title: "The harbour asleep", night: N, from: 25.6, cap: "Il Margine, 1:30 am", shots: [
      s(16, [[-3.4, 2.2, -11.1], [0.6, 2.0, -11.3]], [[0, 0.6, -25], [4.4, 0.55, -25]], [34, 33], { ...out, o: 0.045, z: [2, 0, -110] }),
      s(15, [[-1.6, 1.5, 5.8], [-1.6, 1.4, 1.2]], [[-1.4, 1.3, -8]], [42, 38], { o: 0.35, z: [-1.6, 1, -3] }),
      s(14, [[-3.6, 1.65, 1.5], [-4.4, 1.42, 2.1]], [[-5.4, 0.92, 4.2]], [40, 36], { o: 0.6 }),
      s(14, [[-7.9, 1.6, -5.6], [-7.85, 1.45, -1.6]], [[-9.8, 1.5, -5.4], [-9.8, 1.35, -1.9]], [46], { o: 0.7 }) ] },
    { ...quiet, title: "First light", night: N, from: 6.9, phase: "closed", rate: 20, cap: "First light", shots: [
      s(16, [[3.9, 1.7, 5.9], [0.4, 1.5, 5.3]], [[-1.6, 1.15, -5], [-2.8, 1.1, -5]], [44], { o: 0.35, z: [0, 1, 0.8] }),
      s(14, [[-9.0, 1.55, -5.9], [-7.4, 1.45, -5.6]], [[-1.0, 0.95, -1.4]], [40, 36], { o: 0.5 }),
      s(14, [[3.8, 2.2, -11.0], [0.4, 2.05, -11.3]], [[6, 0.6, -25], [2.6, 0.55, -25]], [34, 33], { ...out, o: 0.045, z: [2, 0, -110] }) ] },
    { ...quiet, title: "The cliffs", night: N, from: 18.3, phase: "closed", rate: 16, view: "cliffs", cap: "Same glass, another coast", shots: [
      s(13, [[-3.2, 2.2, -11.0], [0.4, 2.05, -11.3]], [[-1.4, 0.5, -25], [2.4, 0.45, -25]], [32, 30], { ...out, o: 0.045, z: [2, 0, -110] }),
      s(13, [[-0.6, 1.5, -2.4], [-1.4, 1.45, -4.6]], [[-0.2, 1.3, -9]], [40], { o: 0.5, z: [0, 1.2, -7] }) ] },
    { ...quiet, title: "The vineyard", night: N, from: 19.2, phase: "closed", rate: 14, view: "vineyard", cap: "The vineyard", shots: [
      s(13, [[3.6, 2.25, -11.0], [0.2, 2.1, -11.3]], [[2, 0.2, -25], [-1, 0.15, -25]], [29, 27], { ...out, o: 0.045, z: [2, 0, -110] }),
      s(12, [[3.2, 1.5, -3.1], [2.0, 1.45, -4.3]], [[0.4, 1.25, -10]], [42], { o: 0.45, z: [1, 1.2, -7] }) ] },
    { ...quiet, title: "The old town, raining", night: N, from: 20.2, phase: "closed", rate: 10, view: "street", weather: "rain", cap: "The old town", shots: [
      s(13, [[-1.2, 1.5, -3.6], [-0.6, 1.5, -4.6]], [[1.4, 1.3, -9]], [42, 38], { o: 0.5, z: [0.6, 1.4, -7] }),
      s(13, [[-1.8, 2.2, -11.0], [1.4, 2.05, -11.3]], [[0, 0.5, -25], [2.6, 0.45, -25]], [32], { ...out, o: 0.045, z: [2, 0, -110] }) ] },
    { ...quiet, title: "Lights out", night: N, from: 24.8, phase: "closed", rate: 4, shots: [
      s(14, [[2.6, 1.5, 2.6], [2.5, 1.3, 4.6]], [[2.38, 0.95, 7]], [40, 36], { o: 0.7 }),
      s(14, [[-3.6, 2.3, -14.2], [-0.8, 2.1, -13.6]], [[-0.4, 0.9, -5], [0.8, 0.9, -5]], [38], { ...glass, o: 0.2 }),
      s(20, [[2.4, 2.2, -11.0], [0.2, 2.05, -11.3]], [[5.6, 0.6, -25], [3.6, 0.5, -25]], [34, 29], { ...out, o: 0.045, z: [2, 0, -110] }) ] }
  ];
};

/* ---------- what the profits bought: the orca, and the moon ---------- */
const dream = () => {
  const N = K.night("fine", "none"), P = K.night("pizza", "none");
  const whale = (k, y = 1.5) => () => { const w = K.whale; if (!w) return null; return [w.at.x * k, y + (w.at.y - y) * k, -1.85]; }; // the camera turns to it, this much of the way
  return [
    { title: "The tank", night: N, from: 20.4, rate: 16, unlock: ["orca"], cap: "What the profits bought", shots: [
      s(13, [[-6.6, 1.5, 2.2], [-3.6, 1.55, 2.6]], [[-0.6, 1.45, -2]], [44], { o: 0.3 }),
      s(16, [[-2.6, 1.5, 2.5], [2.4, 1.5, 2.5]], [[0, 1.45, -2]], [40, 36], { o: 0.4, eye: whale(0.75) }),
      f(8, [TABLE]),
      s(16, [[0.9, 2.1, 5.6], [0.2, 2.25, 4.9]], [[0, 2.0, -1.9]], [48], { o: 0.18, do() { K.whale && K.whale.soon(); }, eye: whale(0.35, 2.2) }), // the leap
      s(14, [[3.4, 1.4, 0.95], [-1.4, 1.4, 0.8]], [[1.6, 1.4, -2]], [46], { o: 0.4, eye: whale(0.9) }),
      s(12, [[-6.8, 2.2, -5.6], [-5.2, 2.0, -5.2]], [[0.6, 1.3, -1.6]], [46], { o: 0.25, do() { K.whale && K.whale.soon(); } }) ] },
    { title: "Pronto goes to the moon", night: P, from: 20.6, rate: 16, unlock: ["moon"], cap: "Then Pronto moved", shots: [
      s(13, [[9.0, 3.0, 13.6], [6.4, 2.8, 13.2]], [[-4.6, 2.6, 8], [-7.2, 2.4, 7.6]], [50], { ...town, o: 0.15 }),
      s(11, [[5.6, 1.9, 6.1], [4.2, 1.9, 5.2]], [[-3.4, 1.7, -6], [-4.8, 1.7, -6.9]], [50], { o: 0.14 }),
      f(8, ["w", "chef1"], { in: ["dining", "kitchen"] }),
      s(13, [[-9.4, 2.4, 14.8], [-6.0, 2.2, 13.8]], [[2.6, 2.0, 8.4], [6, 1.8, 7.4]], [48], { ...town, o: 0.12 }) ] },
    { title: "One sixth of the splash", night: N, from: 20.9, rate: 14, unlock: ["orca", "moon"], cap: "One sixth of the splash", shots: [
      s(17, [[1.4, 2.0, 6.0], [0.5, 2.1, 5.2]], [[0.4, 2.3, -1.9], [-0.5, 2.4, -2.7]], [52], { o: 0.12, do() { K.whale && K.whale.soon(); } }),
      s(14, [[-2.4, 1.5, 2.5], [2.2, 1.5, 2.5]], [[0, 1.5, -2]], [42], { o: 0.4, eye: whale(0.8) }) ] },
    { title: "Il Margine, Sea of Tranquillity", night: N, from: 20.8, rate: 14, unlock: ["moon"], cap: "Il Margine, Sea of Tranquillity", shots: [
      s(14, [[0.8, 1.9, 6.3], [0.4, 2.0, 3.0]], [[0.4, 2.3, -6], [0, 2.4, -9.3]], [50], { o: 0.12 }),
      f(8, ["w", "chef1"], { in: ["dining", "kitchen"] }),
      s(14, [[-9.4, 4.4, -19], [-5.4, 4.0, -18.6]], [[1, 2.4, -4], [5, 2.0, -3.6]], [48], { ...out, ...glass, o: 0.1 }),
      s(18, [[4.0, 3.4, -16.4], [2.4, 6.0, -23], [1.0, 9.0, -30]], [[2.0, 2.8, -4], [0.4, 5.4, -10.6], [-1, 8.4, -17.6]], [48], { ...out, ...glass, o: 0.08, still: true }) ] }
  ];
};

return {
  margine: { title: "Saturday at Il Margine", chapters: margine },
  pronto: { title: "Festival night at Trattoria Pronto", chapters: pronto },
  after: { title: "After hours", chapters: after },
  dream: { title: "What the profits bought", chapters: dream }
};
};
