// Builds js/bank.js from the writing in text/grok-bank (diners.md, diners-2.md, il-margine-regulars.md, trattoria-pronto-regulars.md, karen-battle.md, karen-moves.md and karen-battle-2.md).
// The markdown is the source: edit it, then run `npm run bank` and commit both.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, "text/grok-bank", f), "utf8").replace(/\r/g, "");
const unq = s => s.trim().replace(/^["“]|["”]$/g, "").trim();

// split a file into sections by a heading prefix ("# " or "## " or "### ")
function sections(text, mark) {
  const out = {}; let cur = null;
  for (const line of text.split("\n")) {
    if (line.startsWith(mark) && !line.startsWith(mark + "#")) { cur = line.slice(mark.length).trim(); out[cur] = []; }
    else if (cur) out[cur].push(line);
  }
  return out;
}
const numbered = lines => lines.map(l => l.trim()).filter(l => /^\d+\.\s/.test(l)).map(l => l.replace(/^\d+\.\s+/, ""));

/* ---------- diners.md ---------- */
const D = sections(read("diners.md"), "# ");
const TAG = { "function group": "func", "pairing table": "big", "frugal table": "frugal", "family": "family", "first date": "date", "follow-up date": "follow", "old couple": "regular", "regular": "regular" };
const overheard = {};
for (const l of D["Overheard Table Snippets"]) {
  const m = l.trim().match(/^\[([^\]]+)\]\s*(.+)$/); if (!m) continue;
  const k = TAG[m[1].toLowerCase()]; if (!k) throw new Error("unknown snippet tag: " + m[1]);
  (overheard[k] ||= []).push(m[2].trim());
}
/* kids-table.md: Grok's kids'-table chatter, heard at family tables. An entry may be a short exchange (two quoted lines). */
for (const f of ["kids-table.md", "kids-table-2.md"]) {
  for (const block of read(f).split(/\n(?=- )/)) {
    const q = [...block.matchAll(/"([^"]+)"/g)].map(m => m[1].trim()); if (!q.length) continue;
    (overheard.kids ||= []).push(q.join("\u201d \u201c"));
  }
}
const complaints = [];
for (const block of D["Small Complaints"].join("\n").split(/\n\s*\n/)) {
  const lines = block.split("\n").map(s => s.trim()).filter(Boolean); if (!lines.length) continue;
  const c = { says: lines[0], options: [] };
  for (const l of lines.slice(1)) {
    let m = l.match(/^Response (\d):\s*(.+)$/); if (m) c.options[m[1] - 1] = { do: m[2] };
    m = l.match(/^Outcome (\d):\s*(.+)$/); if (m) c.options[m[1] - 1].then = m[2];
  }
  if (c.options.length !== 3 || c.options.some(o => !o || !o.do || !o.then)) throw new Error("complaint without three responses and outcomes: " + c.says);
  complaints.push(c);
}
/* ---------- complaints-1.md: thirty fuller complaint scenarios, each with a diner type and three choices that cost money, reputation or morale ---------- */
const SC_TYPE = { "date night": "date", "family": "family", "frugal table": "frugal", "function table": "func", "high-spend pairing table": "big", "regulars": "regular" };
const scenarios = [];
for (const [head, lines] of Object.entries(sections(read("complaints-1.md"), "## "))) {
  const title = head.replace(/^\d+\.\s*/, "").trim(), t = lines.map(l => l.trim()).filter(Boolean);
  const ty = (t.find(l => /^Diner type:/.test(l)) || "").replace(/^Diner type:\s*/, "").toLowerCase(), what = (t.find(l => /^What happened:/.test(l)) || "").replace(/^What happened:\s*/, "");
  const options = t.map(l => l.match(/^\d\.\s*(.+?)\s*Money:\s*([-+]?\d+)\s*Reputation:\s*([-+]?\d+)\s*Staff morale:\s*([-+]?\d+)\s*Outcome:\s*(.+)$/)).filter(Boolean)
    .map(m => ({ do: m[1], money: +m[2], rep: +m[3], morale: +m[4], then: m[5] }));
  if (!SC_TYPE[ty] || !what || options.length !== 3) throw new Error("complaints-1.md: scenario without a known diner type, what happened and three choices: " + title);
  if (options.some(o => o.money > 0 || Math.abs(o.rep) > 3 || Math.abs(o.morale) > 3)) throw new Error("complaints-1.md: a choice's effect is out of range: " + title);
  // a wine pairing, the sommelier or the risotto belong to Il Margine; kids' chips to Trattoria Pronto
  const text = what + " " + options.map(o => o.do + " " + o.then).join(" ");
  const at = SC_TYPE[ty] == "big" || /sommelier|risotto|pairing/i.test(text) ? "fine" : /\bchips\b/i.test(text) || ["family", "frugal"].includes(SC_TYPE[ty]) ? "pizza" : "";
  scenarios.push({ title, type: SC_TYPE[ty], at, what, options });
}
if (scenarios.length !== 30) throw new Error("complaints-1.md: expected 30 scenarios, found " + scenarios.length);

const reviews = D["Online Reviews"].map(l => l.trim().match(/^\[(\d)\]\s*(.+)$/)).filter(Boolean).map(m => ({ stars: +m[1], text: m[2] }));
const shouts = D["Waiter and Kitchen Shouts"].map(l => l.trim().replace(/^\d+\.\s+/, "")).filter(Boolean);

/* ---------- diners-2.md: characters who turn up at some tables, each with a review ---------- */
// Grok gave most reviews a star count in words; these are the ones without, read from the tone
const STARS = { one: 1, two: 2, three: 3, four: 4, five: 5 }, NOSTARS = { "The Modifier": 1, "The Tip Calculator": 3, "The Photo Series": 4, "The Empty Chair": 4,
  "The Receipt Inspector": 2, "The Window Seat Claimant": 2, "The Cork Sniffer": 3, "The Closing Time Tester": 2, "The Child-Free Advocate": 1,
  "The Leftover Negotiator": 3, "The Reservation Ghost": 3, "The Atmosphere Auditor": 4, "The Tablecloth Inspector": 4, "The Receipt Poet": 4 };
const characters = Object.entries(sections(read("diners-2.md"), "## ")).map(([head, lines]) => {
  const c = { name: head.replace(/^\d+\.\s*/, "") };
  for (const l of lines) { const m = l.trim().match(/^\*\*(Description|Orders|Spend|Review):\*\*\s*(.+)$/); if (m) c[m[1].toLowerCase()] = unq(m[2]); }
  if (!c.description || !c.orders || !c.review || !/^(Low|Medium|High)$/.test(c.spend || "")) throw new Error("diner without description, order, spend and review: " + c.name);
  c.spend = c.spend.toLowerCase();
  const w = c.review.match(/\b(one|two|three|four|five) stars?\b/i), n = w ? STARS[w[1].toLowerCase()] : NOSTARS[c.name];
  if (!n) throw new Error("no star count for " + c.name);
  c.stars = n; c.pizza = /pizza/i.test(c.orders + c.review);
  return c;
});
for (const k of Object.keys(NOSTARS)) if (!characters.some(c => c.name === k)) throw new Error("star count for a diner that isn't in diners-2.md: " + k);

/* ---------- il-margine-regulars.md: Il Margine's regulars, its wine-list notes and the waiters' upsell lines ---------- */
const G = sections(read("il-margine-regulars.md"), "## ");
const regularsOf = lines0 => Object.entries(sections(lines0.join("\n"), "### ")).map(([name, lines]) => {
  const g = { name, chat: [] };
  for (const raw of lines) {
    const l = raw.trim(); let m = l.match(/^\*\*(Bio|Usually orders|Tips):\*\*\s*(.+)$/);
    if (m) { g[{ Bio: "bio", "Usually orders": "orders", Tips: "tips" }[m[1]]] = m[2].trim(); continue; }
    m = l.match(/^- (.+)$/); if (m) g.chat.push(unq(m[1]));
  }
  if (!g.bio || !g.orders || g.chat.length < 3) throw new Error("regular without a bio, an order and table chat: " + name);
  return g;
});
const regulars = regularsOf(G["1. Regular Diners"]);
const cellar = numbered(G["2. Wine-List Notes"]).map(l => {
  const m = l.match(/^\*\*(.+?)\*\*\s*[—-]\s*([^,]+),\s*([^.]+)\.\s*(.+?)\s*(By the glass|Bottle only)\.(\s*Cellar\.)?$/);
  if (!m) throw new Error("wine note not in the usual shape: " + l);
  return { name: m[1], grape: m[2].trim(), from: m[3].trim(), note: m[4].trim(), glass: m[5] == "By the glass", cellar: !!m[6] };
});
const upsell = numbered(G["3. Upsell Lines (waiter’s point of view)"] || G["3. Upsell Lines (waiter's point of view)"]).map(unq);
if (regulars.length !== 6 || cellar.length !== 30 || upsell.length !== 15) throw new Error("il-margine-regulars.md: expected 6 regulars, 30 wine notes and 15 upsell lines");
const margine = { regulars, cellar, upsell };

/* ---------- trattoria-pronto-regulars.md: Trattoria Pronto's regulars, its specials board and the waiters' upsell lines ---------- */
const P = sections(read("trattoria-pronto-regulars.md"), "## ");
const specials = numbered(P["2. Specials Board"]).map(l => {
  const m = l.match(/^(.+?)\s+[—-]\s+(.+?)(?:,\s*\$\d+)?$/);  // the board's prices are left out: the Menu tab sets the real ones
  if (!m) throw new Error("specials line not in the usual shape: " + l);
  return { dish: m[1].trim(), note: m[2].trim() };
});
const pronto = { regulars: regularsOf(P["1. Regular Diners"]), specials,
  upsell: numbered(P["3. Upsell Lines (waiter’s point of view)"] || P["3. Upsell Lines (waiter's point of view)"]).map(unq) };
if (pronto.regulars.length !== 6 || specials.length !== 20 || pronto.upsell.length !== 15) throw new Error("trattoria-pronto-regulars.md: expected 6 regulars, 20 specials and 15 upsell lines");
const regNames = [...regulars, ...pronto.regulars].map(g => g.name.replace(/ \(.*\)$/, ""));
const regDup = regNames.filter((n, i) => regNames.indexOf(n) !== i || characters.some(c => c.name === n));
if (regDup.length) throw new Error("regular's name used twice: " + regDup.join(", "));

/* ---------- karen-battle.md ---------- */
const K = sections(read("karen-battle.md"), "## ");
const diners = Object.entries(sections(K["Diner Types"].join("\n"), "### ")).map(([name, lines]) => {
  const d = { name, blurb: "", moves: [], defeat: "" };
  for (const raw of lines) {
    const l = raw.trim(); if (!l) continue;
    let m = l.match(/^- ([^:]+):\s*(.+)$/);
    if (m) { d.moves.push({ name: m[1].trim(), says: unq(m[2]) }); continue; }
    m = l.match(/^Defeat:\s*(.+)$/);
    if (m) { d.defeat = unq(m[1]); continue; }
    if (!d.blurb) d.blurb = l;
  }
  if (d.moves.length !== 3 || !d.defeat) throw new Error("diner type without three moves and a defeat line: " + name);
  return d;
});
const trees = Object.entries(sections(K["Staff Moves"].join("\n"), "### ")).map(([tree, lines]) => ({
  tree,
  moves: lines.map(l => l.trim().match(/^- ([^:]+):\s*(.*?)\s*["“](.+)["”]\s*$/)).filter(Boolean).map(m => ({ name: m[1].trim(), does: m[2].trim(), says: m[3].trim() }))
}));
for (const t of trees) if (t.moves.length !== 6) throw new Error("staff tree without six moves: " + t.tree);
const B = sections(K["Battle Barks"].join("\n"), "### "), E = sections(K["End Screens"].join("\n"), "### ");
const battle = { diners, trees, dinerBarks: numbered(B["Diner Barks"]), staffBarks: numbered(B["Staff Barks"]), victory: numbered(E["Victory"]), defeat: numbered(E["Defeat"]) };

/* ---------- karen-moves.md: wild attacks any diner can throw, and the staff counters that answer them ---------- */
const KM = sections(read("karen-moves.md"), "## ");
const moveList = lines => Object.entries(sections(lines.join("\n"), "### ")).map(([name, ls]) => {
  const t = ls.join("\n"), eff = t.match(/\*\*Effect:\*\*\s*(.+)/), say = t.match(/\*\*Taunt:\*\*\s*(.+)/);
  if (!eff || !say) throw new Error("move without an effect and a taunt: " + name);
  return { name, effect: eff[1].trim(), says: unq(say[1]).replace(/^\*(.+)\*$/, "($1)") };
});
battle.wild = moveList(KM["Diner Attacks"]); battle.counters = moveList(KM["Staff Counters"]);

/* ---------- karen-battle-2.md: twelve more diners (four unnamed lines each) and staff moves sorted into the five trees ---------- */
const K2 = sections(read("karen-battle-2.md"), "## ");
for (const [name, lines] of Object.entries(sections(K2["Difficult Diners"].join("\n"), "### "))) {
  const d = { name, blurb: "", moves: [], defeat: "" };
  for (const raw of lines) {
    const l = raw.trim(); if (!l) continue;
    let m = l.match(/^- (.+)$/); if (m) { d.moves.push({ name: "", says: unq(m[1]) }); continue; }
    m = l.match(/^Defeat:\s*(.+)$/); if (m) { d.defeat = unq(m[1]); continue; }
    if (!d.blurb) d.blurb = l;
  }
  if (d.moves.length !== 4 || !d.defeat) throw new Error("karen-battle-2.md: diner without four lines and a defeat line: " + name);
  battle.diners.push(d);
}
// Grok's twenty staff moves: the new ones join a tree; the rest repeat a move the trees already have, so they stay out
const TREE2 = { "Soft Redirect": "Charm", "Window Offer": "Charm", "Portion Promise": "Charm", "Kitchen Whisper": "Knowledge", "Temperature Check": "Knowledge",
  "Extra Ramekin": "Speed", "Playlist Pause": "Speed", "Calm Maths": "Manager", "Fair Split": "Manager" };
const SAME2 = { "Fresh Top-up": "Quick Refill", "Story Shift": "Kitchen Insight", "Manager Wave": "Efficient Handoff", "Allergy Double-check": "Allergy Check",
  "Complimentary Bite": "Complimentary Bread", "Clear the Clutter": "Swift Clear", "Loyalty Note": "Next Visit Credit", "Special Story": "Special Story",
  "Empathy Echo": "Empathy Echo", "Swift Alternative": "Fast Special", "Graceful Close": "Graceful Close" };
for (const [name, lines] of Object.entries(sections(K2["Staff Moves"].join("\n"), "### "))) {
  const ls = lines.map(l => l.trim()).filter(Boolean), says = ls.find(l => /^["“]/.test(l)), does = ls.find(l => !/^["“]/.test(l));
  if (!says || !does) throw new Error("karen-battle-2.md: staff move without a line and what it does: " + name);
  if (SAME2[name]) { if (!battle.trees.some(t => t.moves.some(m => m.name === SAME2[name]))) throw new Error("karen-battle-2.md: " + name + " was left out as a repeat of " + SAME2[name] + ", which isn't in the trees"); continue; }
  const t = battle.trees.find(t => t.tree === TREE2[name]); if (!t) throw new Error("karen-battle-2.md: put the new staff move in a tree (TREE2): " + name);
  t.moves.push({ name, does, says: unq(says) });
}
if (new Set(battle.diners.map(d => d.name)).size !== battle.diners.length) throw new Error("a battle diner's name is used twice");
const clash = characters.filter(c => battle.diners.some(d => d.name === c.name)).map(c => c.name);
if (clash.length || new Set(characters.map(c => c.name)).size !== characters.length) throw new Error("diner name used twice: " + clash.join(", "));
const all = [...battle.diners.flatMap(d => d.moves).filter(m => m.name), ...battle.trees.flatMap(t => t.moves), ...battle.wild, ...battle.counters].map(m => m.name);
const dup = all.filter((n, i) => all.indexOf(n) !== i); if (dup.length) throw new Error("move names used twice: " + dup.join(", "));

const bank = { overheard, complaints, scenarios, reviews, shouts, characters, margine, pronto, battle };
const names = [...JSON.stringify(bank).matchAll(/Kneading Ruby|Santino|\bSanto\b|\bSam\b|\bRuby\b|Instagram|TikTok|Facebook|Uber ?Eats|Campari|Aperol/g)];
if (names.length) throw new Error("a real name or brand slipped into the bank: " + names.map(m => m[0]).join(", "));
const js = `/* Mise: the writing bank (overheard lines, small complaints, reviews, kitchen shouts, table characters, Il Margine's regulars and wine notes, and the Karen Battle).
   Generated by scripts/build-bank.mjs from text/grok-bank/diners.md, diners-2.md, il-margine-regulars.md, trattoria-pronto-regulars.md, karen-battle.md, karen-moves.md and karen-battle-2.md. Don't edit by hand:
   change the markdown, then run \`npm run bank\`. */
const BANK=${JSON.stringify(bank)};
`;
fs.writeFileSync(path.join(root, "js/bank.js"), js);
console.log(`js/bank.js: ${Object.values(overheard).flat().length} overheard lines, ${complaints.length}+${scenarios.length} complaints, ${reviews.length} reviews, ${shouts.length} shouts, ${characters.length} table characters, ${regulars.length}+${pronto.regulars.length} regulars, ${cellar.length} wine notes, ${specials.length} specials, ${upsell.length}+${pronto.upsell.length} upsell lines, ${diners.length} diner types, ${trees.length} staff trees, ${battle.wild.length} wild attacks, ${battle.counters.length} counters.`);
