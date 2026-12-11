/* Mise — Karen Battle (#sam-karen): an opt-in, turn-based stand-off with an angry diner, Pokemon style.
   The writing comes from BANK.battle (js/bank.js, built from text/grok-bank/karen-battle.md).
   Your waiter's training decides which moves they know: speed unlocks Speed moves, upselling unlocks Knowledge,
   staff morale unlocks Charm, three comps are there once each, and Blake brings the Manager moves when he steps in.
   Any diner may also pull a stunt (BANK.battle.wild, from karen-moves.md): a harder hit, a calmer temper, a kind of move
   taken off the table for a turn, or a demand for the manager. The stunt deals a counter into your hand that answers it.
   It keeps a win and loss count in st.m.kb and never touches the books. */
const KAREN=(()=>{
const U=SAMUI,M=MISE,V=()=>document.getElementById("view");
const pick=a=>a[Math.floor(Math.random()*a.length)],R=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// which kinds of move land hard on which diner, and which bounce off
// Grok's second batch of diners comes first, so "Allergy Archaeologist" finds its own row before the older "Allergy"
const SKILL=[["Reservation Phantom","Charm Manager","Knowledge"],["Sauce Separator","Speed","Charm"],["Percentage Prosecutor","Manager Knowledge","Charm"],
 ["Menu Rewrite","Knowledge","Comp"],["Temperature Detective","Speed Knowledge","Charm"],["Allergy Archaeologist","Knowledge","Speed"],["Bill Algebraist","Manager","Speed"],
 ["Ingredient Auditor","Knowledge","Comp"],["Substitution Supreme","Knowledge Speed","Comp"],["Review Rehearser","Charm Comp","Knowledge"],["Portion Police","Comp Charm","Manager"],
 ["Noise Negotiator","Speed Charm","Knowledge"],
 ["Coupon Lawyer","Manager Knowledge","Comp"],["Allergy","Knowledge","Speed"],["Know the Owner","Manager","Charm"],["Steak","Speed Knowledge","Charm"],
 ["Memoriser","Knowledge","Comp"],["Photo","Charm Speed","Manager"],["Split","Speed","Knowledge"],["Wine","Knowledge","Charm"],["Late","Speed Comp","Knowledge"],
 ["Kids","Charm Comp","Manager"],["Receipt","Comp Manager","Speed"],["Ambience","Charm","Speed"]];
const BASE={Charm:12,Knowledge:15,Speed:14,Comp:21,Manager:18};
// what each stunt does in a turn-based fight (Grok's effects were written in seconds and metres), and which counters answer it
const WILD={"The Menu Audit":{block:"Speed"},"Side-Eye Special":{hit:1.3},"The Infinite Modification":{heal:8},"Receipt Archaeology":{block:"Comp"},
 "Voice Escalation":{hit:1.3},"The Quiet Threat":{heal:6},"Table Hop":{block:"Speed"},"Allergy Roulette":{block:"Knowledge"},"The Group Chat":{hit:1.4},
 "Cold Coffee Gambit":{hit:1.2},"Manager Mirage":{blake:1},"The Long Pause":{hit:1.3}};
const ANSWERS={"The Calm Repeat":"*","Offer the Corner":["Voice Escalation","The Group Chat"],"The Written Confirmation":["The Infinite Modification","Table Hop"],
 "Kitchen Shield":["Cold Coffee Gambit","Allergy Roulette"],"The Time Check":["The Long Pause","The Menu Audit"],"Silent Nod":["Side-Eye Special"],
 "The Other Table":["The Quiet Threat","Voice Escalation"],"Policy Leaflet":["The Infinite Modification","The Menu Audit"],"The Walk-Away":"*",
 "Bill Clarity":["Receipt Archaeology"],"The Offer":["Cold Coffee Gambit","The Quiet Threat"],"Closing Statement":"end"};
const wildFx=w=>WILD[w.name]||{hit:1.2};
const answers=(c,w)=>{const a=ANSWERS[c.name];return!!w&&(a==="*"||(Array.isArray(a)&&a.includes(w.name)))};
function stuntNote(w){const f=wildFx(w);return f.block?` ${f.block} moves are off the table for a turn.`:f.heal?` The temper cools a little; the table regroups.`:f.blake?" Blake is on his way over.":" It stings."}
function counterCard(c){const a=ANSWERS[c.name];return{name:c.name,says:c.says,tree:"Counter",
 does:a==="end"?"Ends it, if the temper is already low.":a==="*"?"Takes the sting out of any stunt, at half strength.":`Answers ${a.map(short).join(" or ")}.`}}
let g=null;
const st=()=>M.ensure(U.st);
const kb=s=>s.m.kb||(s.m.kb={cp:{},won:0,lost:0});
const short=n=>n.replace(/^The\s+/,"");
function skill(d){const row=SKILL.find(([k])=>d.name.includes(k))||["","",""];return{weak:row[1].split(" ").filter(Boolean),resist:row[2].split(" ").filter(Boolean)}}
// a tree's later moves (Grok's second batch) open only once that skill is maxed: morale 90+, or Speed or Upsell at 5
function known(w,morale){const B=BANK.battle,all=99,n={Charm:morale>=90?all:clamp(Math.round(morale/20),2,6),Knowledge:w.upsell>=5?all:w.upsell,Speed:w.speed>=5?all:w.speed,Comp:3,Manager:all};
 return B.trees.map(t=>({tree:t.tree,moves:t.moves.slice(0,n[t.tree]),locked:Math.max(0,t.moves.length-n[t.tree])}))}
function face(mood){const brow=mood>.66?"M30 40l14 6M70 40l-14 6":mood>.33?"M30 42l14 3M70 42l-14 3":"M30 44q7-3 14 0M56 44q7-3 14 0";
 const mouth=mood>.66?"M38 74q12-10 24 0":mood>.33?"M38 72h24":"M38 70q12 9 24 0";
 return`<svg class="kb-face" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="54" r="34" fill="#e9b892"/><path d="M18 46q2-30 32-30t32 30q-6-14-32-14t-32 14z" fill="#7a4a2a"/><path d="${brow}" stroke="#3a2316" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="38" cy="54" r="3.5" fill="#2a1a10"/><circle cx="62" cy="54" r="3.5" fill="#2a1a10"/><path d="${mouth}" stroke="#7a2a22" stroke-width="4" stroke-linecap="round" fill="none"/>${mood>.66?'<path d="M80 30l6-8M86 36l8-3" stroke="#c23a2a" stroke-width="3" stroke-linecap="round"/>':""}</svg>`}
const meter=(label,v,cls)=>`<div class="kb-meter ${cls}"><span>${label}</span><div><i style="width:${clamp(v,0,100)}%"></i></div><b>${Math.max(0,Math.round(v))}</b></div>`;

function intro(){const s=st(),rid=s.m.venue,team=s.m.team[rid].filter(p=>p.role=="waiter"),morale=s.m.morale[rid],k=kb(s);
 const d=pick(BANK.battle.diners),table=1+Math.floor(Math.random()*24);g={d,table,rid};
 V().innerHTML=`<div class="w-page">${U.head("#sam-more","More","Karen Battle","A comic side game. Nothing here touches the books.")}<div class="pad">
  <section class="w-card kb-foe">${face(1)}<div><span class="w-kicker">Table ${table} · ${SAM.REST[rid].name}</span><h4>${esc(d.name)}</h4><p class="small">${esc(d.blurb)}</p></div></section>
  <section class="w-card"><h4>Who goes to the table?</h4><p class="small">Training decides the moves. Speed courses unlock Speed moves, upselling courses unlock Knowledge, and staff meals lift morale for Charm. Blake brings the Manager moves if things get heated.</p>
   <div class="kb-staff">${team.map((p,i)=>{const kn=known(p,morale),n=kn.filter(t=>t.tree!="Manager").reduce((a,t)=>a+t.moves.length,0);
    return`<button class="w-btn ghost" data-i="${i}"><b>${esc(p.name)}</b><span>Speed ${p.speed} · Upsell ${p.upsell} · ${n} moves</span></button>`}).join("")}</div></section>
  ${k.won||k.lost?`<p class="w-foot">Won ${k.won} · Lost ${k.lost}</p>`:""}</div></div>`;
 V().querySelectorAll(".kb-staff button").forEach(b=>b.onclick=()=>start(team[+b.dataset.i],morale))}

function start(w,morale){const tr=known(w,morale);
 Object.assign(g,{w,tr,temper:100,calm:100,turn:0,blake:false,used:new Set(),stunts:new Set(),last:null,block:null,sk:skill(g.d),log:[`${short(g.d.name)} waves ${w.name} over. "${pick(BANK.battle.dinerBarks)}"`],over:null});
 g.hand=deal();draw()}
function deal(){const pool=[];for(const t of g.tr){if(t.tree=="Manager"&&!g.blake)continue;if(t.tree===g.block)continue;for(const m of t.moves)if(!(t.tree=="Comp"&&g.used.has(m.name)))pool.push({...m,tree:t.tree})}
 const hand=[],trees=[...new Set(pool.map(m=>m.tree))].sort(()=>Math.random()-.5);
 if(g.blake){const mm=pool.filter(m=>m.tree=="Manager");if(mm.length)hand.push(pick(mm))}
 for(const t of trees){if(hand.length>=4)break;if(hand.some(m=>m.tree==t))continue;hand.push(pick(pool.filter(m=>m.tree==t)))}
 const rest=pool.filter(m=>!hand.includes(m)).sort(()=>Math.random()-.5);while(hand.length<4&&rest.length)hand.push(rest.pop());
 // a stunt deals a counter that answers it; a low temper deals the closing line
 const C=(BANK.battle.counters||[]).filter(c=>!g.used.has(c.name)),fit=g.last&&C.filter(c=>answers(c,g.last)),close=C.find(c=>ANSWERS[c.name]==="end");
 const extra=fit&&fit.length?pick(fit.filter(c=>ANSWERS[c.name]!=="*").length?fit.filter(c=>ANSWERS[c.name]!=="*"):fit):g.temper<=20&&close?close:null;
 if(extra){if(hand.length>=4)hand.pop();hand.unshift(counterCard(extra))}
 g.block=null;return hand}
function draw(){const d=g.d,mood=g.temper/100;
 V().innerHTML=`<div class="w-page">${U.head("#sam-more","More","Karen Battle",`Table ${g.table} · ${esc(g.w.name)} vs ${esc(short(d.name))}`)}<div class="pad">
  <section class="w-card kb-foe">${face(mood)}<div class="kb-m">${meter(esc(short(d.name))+"'s temper",g.temper,"hot")}${meter(esc(g.w.name)+"'s composure",g.calm,"cool")}</div></section>
  ${g.blake?`<div class="w-samrow">${U.samFace("think","samsm")}<div class="w-bubble">Blake is at the table. Manager moves are in your hand.</div></div>`:""}
  <section class="w-card kb-log" aria-live="polite">${g.log.slice(-4).map((l,i,a)=>`<p class="${i==a.length-1?"new":""}">${esc(l)}</p>`).join("")}</section>
  ${g.over?end():`<div class="kb-hand">${g.hand.map((m,i)=>`<button class="w-btn ghost kb-move t-${m.tree.toLowerCase()}" data-i="${i}"><span class="kb-tree">${m.tree}${m.tree=="Comp"?" · once":""}</span><b>${esc(m.name)}</b><span>${esc(m.does)}</span></button>`).join("")}</div>`}
 </div></div>`;
 const v=V();v.querySelectorAll(".kb-move").forEach(b=>b.onclick=()=>play(g.hand[+b.dataset.i]));
 const a=v.querySelector("#kbAgain");if(a)a.onclick=intro}
function play(m){if(g.over)return;g.turn++;const sk=g.sk,w=g.w;
 if(m.tree=="Counter")return counter(m);
 let dmg=BASE[m.tree]*R(.85,1.15);if(m.tree=="Knowledge")dmg*=.85+.06*w.upsell;if(m.tree=="Speed")dmg*=.85+.06*w.speed;
 let note="";if(sk.weak.includes(m.tree)){dmg*=1.6;note=" It's very effective."}else if(sk.resist.includes(m.tree)){dmg*=.5;note=" It barely lands."}
 g.temper-=dmg;if(m.tree=="Charm")g.calm=Math.min(100,g.calm+5);if(m.tree=="Comp")g.used.add(m.name);
 g.log.push(`${m.tree=="Manager"?"Blake":w.name} uses ${m.name}. "${m.says}"${note}`);
 if(g.temper<=0)return finish(true);
 dinerTurn()}
function counter(m){const c=(BANK.battle.counters||[]).find(x=>x.name===m.name),a=ANSWERS[m.name];g.used.add(m.name);
 let dmg=8,note="";if(a==="end"){if(g.temper<=20){g.temper=0;g.log.push(`${g.w.name} uses ${m.name}. "${m.says}" The table settles the bill.`);return finish(true)}note=" Too soon. The table isn't done."}
 else if(answers(c,g.last)){const full=a!=="*";dmg=full?18:9;g.calm=Math.min(100,g.calm+(full?6:3));note=full?" It answers the stunt perfectly.":" It takes the edge off."}
 g.temper-=dmg*R(.9,1.1);g.log.push(`${g.w.name} uses ${m.name}. "${m.says}"${note}`);g.last=null;
 if(g.temper<=0)return finish(true);dinerTurn()}
function dinerTurn(){const w=g.w,W=(BANK.battle.wild||[]).filter(x=>!g.stunts.has(x.name));
 if(g.turn>=2&&W.length&&Math.random()<.3){const s=pick(W),f=wildFx(s);g.stunts.add(s.name);g.last=s;
  let hit=R(14,20)+g.turn*.8;if(f.hit)hit*=f.hit;if(f.heal){hit*=.6;g.temper=Math.min(100,g.temper+f.heal)}if(f.block)g.block=f.block;
  g.calm-=hit;g.log.push(`${short(g.d.name)} pulls ${s.name}! "${s.says}"${stuntNote(s)}`);
  if(f.blake&&!g.blake){g.blake=true;g.log.push(`Blake steps over. "${BANK.battle.trees.find(t=>t.tree=="Manager").moves[0].says}"`)}}
 else{const dm=pick(g.d.moves),hit=R(14,20)+g.turn*.8;g.calm-=hit;g.last=null;
  g.log.push((dm.name?`${short(g.d.name)} uses ${dm.name}! "${dm.says}"`:`${short(g.d.name)}: "${dm.says}"`)+(Math.random()<.35?` ${w.name}: "${pick(BANK.battle.staffBarks)}"`:""))}
 if(g.calm<=0)return finish(false);
 if(!g.blake&&(g.calm<50||g.turn>=5)){g.blake=true;g.log.push(`Blake steps over. "${BANK.battle.trees.find(t=>t.tree=="Manager").moves[0].says}"`)}
 g.hand=deal();draw()}
function finish(won){const s=st(),k=kb(s);g.over={won,line:won?pick(BANK.battle.victory):pick(BANK.battle.defeat)};
 if(won)g.log.push(`${short(g.d.name)}: "${g.d.defeat}"`);won?k.won++:k.lost++;M.touch(s);U.save();draw()}
function end(){const o=g.over;return`<section class="w-card kb-end ${o.won?"won":"lost"}"><span class="w-kicker">${o.won?"Victory":"Defeat"}</span><p>${esc(o.line)}</p></section><button class="w-btn full big" id="kbAgain">Next diner</button>`}

function route(h){if(h!=="sam-karen")return false;if(typeof BANK=="undefined"){V().innerHTML=`<div class="w-page">${U.head("#sam-more","More","Karen Battle","")}<div class="pad"><p class="small">The battle writing didn't load. Refresh to try again.</p></div></div>`;return true}intro();return true}
return{route,known,skill}})();
