/* Mise — Karen Battle (#sam-karen): an opt-in, turn-based stand-off with an angry diner, Pokemon style.
   The writing comes from BANK.battle (js/bank.js, built from text/grok-bank/karen-battle.md).
   Your waiter's training decides which moves they know: speed unlocks Speed moves, upselling unlocks Knowledge,
   staff morale unlocks Charm, three comps are there once each, and Blake brings the Manager moves when he steps in.
   Any diner may also pull a stunt (BANK.battle.wild, from karen-moves.md): a harder hit, a calmer temper, a kind of move
   taken off the table for a turn, or a demand for the manager. The stunt deals a counter into your hand that answers it.
   The fight fills the screen with an oil painting that suits the diner (SCENE, drawn by js/epic.js, css/epic.css): a hit shakes it and
   throws up the number, then the diner answers a beat later (tap anywhere to skip the wait). A win ends on the feast.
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
function stuntNote(w){const f=wildFx(w);return f.block?` ${f.block} moves are off the table for a turn.`:f.heal?` The table regroups and the temper climbs back a little.`:f.blake?" Blake is on his way over.":" It stings."}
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
// which painting suits which diner: the endless bill, the wine expert, the storm at the door, the artist at work, or a plate of pasta
const SCENE=[["bill",["Coupon","Percentage","Bill Algebraist","Receipt","Split"]],["wine",["Wine","Memoriser","Menu Rewrite","Ingredient","Substitution"]],
 ["door",["Reservation","Late","Know the Owner"]],["easel",["Photo","Review Rehearser","Ambience","Noise"]]];
const scene=d=>(SCENE.find(([,a])=>a.some(k=>d.name.includes(k)))||["pasta"])[0];
const meter=(label,v,cls)=>`<div class="kx-meter ${cls}"><span>${label}</span><div><i style="width:${clamp(v,0,100)}%"></i></div><b>${Math.max(0,Math.round(v))}</b></div>`;

/* ---------- the screen: one painting, with the fight written over it ---------- */
const ui=()=>V().querySelector(".kx-ui");
const back=`<a class="kx-back" href="#sam-more"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>More</a>`;
function hang(name){let box=V().querySelector(".kx-art");if(!box){V().innerHTML=`<div class="kx"><div class="kx-art" aria-hidden="true"></div><div class="kx-ui"></div></div>`;box=V().querySelector(".kx-art");
  V().querySelector(".kx").addEventListener("click",()=>{if(g&&g.skip&&Date.now()-g.since>250)g.skip()})}
 if(box.dataset.p===name)return;box.dataset.p=name;const old=[...box.children],b=document.createElement("div");b.className="kx-pic";box.append(b);EPIC.paint(b,name);setTimeout(()=>old.forEach(o=>o.remove()),900)}
// the next beat of the fight: after a pause, or as soon as the player taps. Dropped if they've left the screen.
function then(f,ms){const me=g,go=()=>{clearTimeout(t);if(g!==me||me.skip!==go)return;me.skip=null;if(V().querySelector(".kx"))f()},t=setTimeout(go,ms);me.skip=go;me.since=Date.now()}

function intro(){const s=st(),rid=s.m.venue,team=s.m.team[rid].filter(p=>p.role=="waiter"),morale=s.m.morale[rid],k=kb(s),last=g&&g.d;
 const d=pick(BANK.battle.diners.filter(x=>x!==last)),table=1+Math.floor(Math.random()*24);g={d,table,rid};
 const moves=p=>known(p,morale).filter(t=>t.tree!="Manager").reduce((a,t)=>a+t.moves.length,0),best=team.map((p,i)=>[moves(p),i]).sort((a,b)=>b[0]-a[0])[0][1];
 hang(scene(d));
 ui().innerHTML=`<div class="kx-top">${back}${k.won||k.lost?`<span class="kx-score">Won ${k.won} · Lost ${k.lost}</span>`:""}</div><div class="kx-grow"></div>
  <div class="kx-foot"><p class="kx-kick">Karen Battle · Table ${table}, ${SAM.REST[rid].name}</p><h1 class="kx-name">${esc(d.name)}</h1><p class="kx-blurb">${esc(d.blurb)}</p>
  <button class="kx-go" data-i="${best}">Send ${esc(team[best].name)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button>
  <details class="kx-who"><summary>Send someone else</summary><div>${team.map((p,i)=>i===best?"":`<button data-i="${i}"><b>${esc(p.name)}</b><span>Speed ${p.speed} · Upsell ${p.upsell} · ${moves(p)} moves</span></button>`).join("")}</div>
  <p>Speed and upselling courses, and staff meals, teach a waiter more moves. Nothing here touches the books.</p></details></div>`;
 ui().querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>start(team[+b.dataset.i],morale));ui().scrollTop=0}

function start(w,morale){const tr=known(w,morale);
 Object.assign(g,{w,tr,temper:100,calm:100,turn:0,blake:false,used:new Set(),stunts:new Set(),last:null,block:null,sk:skill(g.d),log:[],mark:0,over:null});
 say(`${short(g.d.name)} waves ${w.name} over. "${pick(BANK.battle.dinerBarks)}"`);
 ui().innerHTML=`<div class="kx-top">${back}</div><h1 class="kx-name kx-foe">${esc(g.d.name)}</h1><div class="kx-meters"></div><div class="kx-grow"></div><div class="kx-foot"><div class="kx-log" aria-live="polite"></div><div class="kx-act"></div></div>`;
 ui().scrollTop=0;g.hand=deal();draw(true)}
const say=t=>g.log.push(t);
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
// quotes stand out from who said them
const line=l=>esc(l).replace(/&quot;(.*?)&quot;|"(.*?)"/g,(m,a,b)=>`<q>${a||b}</q>`);
/* the meters move, the newest lines show, and the hand is there when it's the player's turn */
function draw(turn){const u=ui(),d=g.d,m=u.querySelector(".kx-meters");
 if(!m.children.length)m.innerHTML=meter("Temper",g.temper,"hot")+meter(`${esc(g.w.name)}'s composure`,g.calm,"cool");
 [g.temper,g.calm].forEach((v,i)=>{const e=m.children[i];e.querySelector("i").style.width=clamp(v,0,100)+"%";e.querySelector("b").textContent=Math.max(0,Math.round(v))});
 const fresh=g.log.slice(g.mark);if(fresh.length){u.querySelector(".kx-log").innerHTML=(g.blake&&fresh.some(l=>l.startsWith("Blake"))?U.samFace("think","samsm"):"")+`<div>${fresh.map(l=>`<p>${line(l)}</p>`).join("")}</div>`;g.mark=g.log.length}
 const act=u.querySelector(".kx-act");act.classList.toggle("wait",!turn);act.inert=!turn;if(!turn)return;
 act.innerHTML=g.hand.map((m,i)=>`<button class="kx-move t-${m.tree.toLowerCase()}" data-i="${i}"><span class="kx-tree">${m.tree}${m.tree=="Comp"?" · once":""}</span><b>${esc(m.name)}</b><span>${esc(m.does)}</span></button>`).join("");
 act.querySelectorAll(".kx-move").forEach(b=>b.onclick=e=>{e.stopPropagation();play(g.hand[+b.dataset.i])})}
/* a blow landing: the painting shakes and the number flies up. A hit on the waiter flashes red at the edges instead. */
function blow(n,cls){const kx=V().querySelector(".kx"),art=kx.querySelector(".kx-art");n=Math.round(n);if(n<=0)return;
 art.classList.remove("shake","sting");void art.offsetWidth;art.classList.add(cls==="us"?"sting":"shake");
 const e=document.createElement("div");e.className=`kx-hit ${cls}`;e.textContent="−"+n;e.setAttribute("aria-hidden","true");kx.append(e);setTimeout(()=>e.remove(),1000)}
function play(m){if(g.over||g.skip)return;g.turn++;const sk=g.sk,w=g.w;
 if(m.tree=="Counter")return counter(m);
 let dmg=BASE[m.tree]*R(.85,1.15);if(m.tree=="Knowledge")dmg*=.85+.06*w.upsell;if(m.tree=="Speed")dmg*=.85+.06*w.speed;
 let note="";if(sk.weak.includes(m.tree)){dmg*=1.6;note=" It's very effective."}else if(sk.resist.includes(m.tree)){dmg*=.5;note=" It barely lands."}
 g.temper-=dmg;if(m.tree=="Charm")g.calm=Math.min(100,g.calm+5);if(m.tree=="Comp")g.used.add(m.name);
 say(`${m.tree=="Manager"?"Blake":w.name} uses ${m.name}. "${m.says}"${note}`);
 struck(dmg)}
// the waiter's move lands; the diner answers a beat later, unless that settled it
function struck(dmg){if(g.temper<=0)settle(true);draw();blow(dmg,dmg>=22?"big":"");then(g.over?ending:dinerTurn,g.over?1100:1500)}
function counter(m){const c=(BANK.battle.counters||[]).find(x=>x.name===m.name),a=ANSWERS[m.name];g.used.add(m.name);
 let dmg=8,note="";if(a==="end"){if(g.temper<=20){dmg=g.temper;g.temper=0;say(`${g.w.name} uses ${m.name}. "${m.says}" The table settles the bill.`);return struck(dmg)}note=" Too soon. The table isn't done."}
 else if(answers(c,g.last)){const full=a!=="*";dmg=full?18:9;g.calm=Math.min(100,g.calm+(full?6:3));note=full?" It answers the stunt perfectly.":" It takes the edge off."}
 dmg*=R(.9,1.1);g.temper-=dmg;say(`${g.w.name} uses ${m.name}. "${m.says}"${note}`);g.last=null;
 struck(dmg)}
function dinerTurn(){const w=g.w,was=g.calm,W=(BANK.battle.wild||[]).filter(x=>!g.stunts.has(x.name));
 if(g.turn>=2&&W.length&&Math.random()<.3){const s=pick(W),f=wildFx(s);g.stunts.add(s.name);g.last=s;
  let hit=R(14,20)+g.turn*.8;if(f.hit)hit*=f.hit;if(f.heal){hit*=.6;g.temper=Math.min(100,g.temper+f.heal)}if(f.block)g.block=f.block;
  g.calm-=hit;say(`${short(g.d.name)} pulls ${s.name}! "${s.says}"${stuntNote(s)}`);
  if(f.blake&&!g.blake){g.blake=true;say(`Blake steps over. "${BANK.battle.trees.find(t=>t.tree=="Manager").moves[0].says}"`)}}
 else{const dm=pick(g.d.moves),hit=R(14,20)+g.turn*.8;g.calm-=hit;g.last=null;
  say((dm.name?`${short(g.d.name)} uses ${dm.name}! "${dm.says}"`:`${short(g.d.name)}: "${dm.says}"`)+(Math.random()<.35?` ${w.name}: "${pick(BANK.battle.staffBarks)}"`:""))}
 if(g.calm<=0){settle(false);draw();blow(was,"us");return then(ending,1800)}
 if(!g.blake&&(g.calm<50||g.turn>=5)){g.blake=true;say(`Blake steps over. "${BANK.battle.trees.find(t=>t.tree=="Manager").moves[0].says}"`)}
 g.hand=deal();draw(true);blow(was-g.calm,"us")}
// the count is saved as the last blow lands, so leaving early doesn't lose it
function settle(won){const s=st(),k=kb(s);g.over={won,line:pick(BANK.battle[won?"victory":"defeat"])};won?k.won++:k.lost++;M.touch(s);U.save()}
function ending(){const o=g.over;if(o.won)hang("peace");V().querySelector(".kx-art").classList.toggle("lost",!o.won);
 ui().innerHTML=`<div class="kx-top">${back}</div><div class="kx-grow"></div><div class="kx-foot"><p class="kx-kick">${o.won?"Victory":"Defeat"}</p><h1 class="kx-name">${esc(o.line)}</h1>
  ${o.won?`<p class="kx-blurb">${esc(short(g.d.name))}: <q>${esc(g.d.defeat)}</q></p>`:""}<button class="kx-go" id="kbAgain">Next diner<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button></div>`;
 ui().querySelector("#kbAgain").onclick=()=>{V().querySelector(".kx-art").classList.remove("lost");intro()}}

function route(h){if(h!=="sam-karen")return false;if(typeof BANK=="undefined"){V().innerHTML=`<div class="w-page">${U.head("#sam-more","More","Karen Battle","")}<div class="pad"><p class="small">The battle writing didn't load. Refresh to try again.</p></div></div>`;return true}intro();return true}
return{route,known,skill}})();
