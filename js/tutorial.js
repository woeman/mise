/* Mise — Blake's quick tour and Ask Blake (TOUR).
   The tour: eight short steps, two of them quick decisions, that show a new owner round. Mise is an idle game, so it says that up front: Blake runs both
   restaurants whether you watch or not, and you can drop in and change anything whenever you like. Each step names a screen
   (`at`, a route) and a part of it to light up (`sel`); Blake's picture sits beside each line. It is offered once, on the first
   game screen you open, and starts again from More (#sam-tour) or from Ask Blake. Progress is kept in localStorage `mise-tour-v1`
   ({s: step, seen, done, off}), so a tour left half way can carry on.
   Blake's pictures: each step asks for a pose in art/tutorial/web/blake-<pose>.webp (welcome, thinking, pointing, relaxed, listening, wave).
   Scenes and dishes: steps with `pics`, and the decision options, ask for pictures in art/tutorial/web/ too (see art/tutorial/README.md).
   Until ChatGPT's pictures land there, each falls back to existing Mise art (onerror), so nothing breaks.
   Ask Blake: a sheet with Blake's written answers to common questions, picked from a list or matched to a typed question by keywords.
   Some answers read the save (last night, opening times, last week). Opened by any element with [data-ask] (the face button in
   the top bar and on the title page). It reads the save and never changes it. */
const TOUR=(()=>{
const KEY="mise-tour-v1",POSE="art/tutorial/web/blake-",FACE="art/staff/web/blake.webp",HERO="art/staff/web/blake-hero.webp";
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let S=load(),i=-1,box=null,raf=0,offerEl=null,sheet=null,shown=-1,just="";
const calm=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
// a picture slot: loads art/tutorial/web/<file> once ChatGPT's picture is saved there, and until then shows existing Mise art (fb)
const ART="art/tutorial/web/",img=(file,fb,cls,w,h,alt="")=>`<img class="${cls}" src="${ART}${file}" onerror="this.onerror=null;this.src='${fb}'" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
const strip=ps=>`<div class="bt-pics n${ps.length}">${ps.map(([f,fb,l])=>`<figure>${img(f,fb,"",480,270)}${l?`<figcaption>${l}</figcaption>`:""}</figure>`).join("")}</div>`;
const pic=(pose,cls,fb=FACE,w=120,h=150)=>`<img class="${cls}" src="${POSE}${pose}.webp" onerror="this.onerror=null;this.src='${fb}'" alt="Blake" width="${w}" height="${h}" decoding="async">`;

/* ---------- the steps ---------- */
const STEPS=[
 {at:"sam-title",pose:"welcome",big:1,bg:"art/title-concepts/web/open-kitchen.jpg",pics:[["scene-il-margine.webp","art/batch-2/web/il-margine-dining.jpg","Il Margine"],["scene-pronto.webp","art/3d/web/pronto-room.jpg","Trattoria Pronto"]],h:"Welcome to Mise. I'm Blake.",t:"You and Frank own two Italian restaurants: Il Margine, for fine dining, and Trattoria Pronto, busy and casual. I run them for you every night, whether you're watching or not."},
 {at:"sam-title",pose:"thinking",ask:"dish",bg:"art/title-concepts/web/the-pass.jpg",h:"First decision: a new meat main"},
 {at:"sam-title",pose:"thinking",ask:"adas",bg:"art/batch-2/web/il-margine-wine-wall.jpg",h:"Second decision: next month's plan"},
 {at:"sam-cams",sel:".cctv",pose:"pointing",bg:"art/batch-2/web/il-margine-bar.jpg",h:"Drop in any time",t:"The cameras show the room live during service, Tuesday to Sunday from 5 pm, Sydney time. While you're away I keep trading, and I tell you how it went when you're back."},
 {at:"sam-cams",sel:".g-ideas",pose:"relaxed",bg:"art/3d/web/pronto-room.jpg",pics:[["scene-laid-back.webp","art/away/web/away-calm.webp"]],h:"You're the laid-back owner",t:"Change anything you like, or tap one of my ideas. If you never touch a thing, that's fine. I've got it."},
 {at:"sam-cams",sel:".g-tabs",pose:"pointing",bg:"art/batch-2/web/il-margine-dining.jpg",pics:[["tab-menu.webp","art/batch-next/web/dish-carbonara.webp","Menu"],["tab-staff.webp","art/staff/web/head-chef.webp","Staff"],["tab-decor.webp","art/batch-2/web/il-margine-wine-wall.jpg","Decor"]],h:"Look around when you're curious",t:"Floor, Menu, Staff and Decor are down here. More has the books, the weekly paper and a few games."},
 {at:"sam-cams",sel:"[data-ask]",pose:"listening",bg:"art/title-concepts/web/open-kitchen.jpg",pics:[["scene-ask-blake.webp","art/staff/web/blake-hero.webp"]],h:"Ask me anything",t:"Tap my picture up here whenever you have a question. It's there if you want it."},
 {at:"sam-cams",sel:".g-brand",pose:"wave",bg:"art/title-concepts/web/the-pass.jpg",pics:[["scene-good-night.webp","art/away/web/away-great.webp"]],h:"That's the tour",t:"Tap Mise up here to get back to the front door. Add Mise to your home screen and check in whenever you like."}];

/* ---------- the two decisions: one economy per tour (a recession, a boom or a cost shock), chosen at random and kept in S.w.
   The first decision reads unemployment, the second reads an AD/AS graph. Each right call adds a made-up 1% to both restaurants'
   demand for good (st.m.tour.ok, read by MISE.mods). Only the first answers to each count; a replayed tour asks again for practice. */
const WORLDS={
 down:{u:"6.8%",trend:"and rising",spark:[4.6,4.9,5.3,5.8,6.3,6.8],dish:"ragu",act:"lean",shift:"AD",dx:-1,
  why:"With more people out of work, many households have less to spend. Diners trade down to cheaper dishes, and treats like steak are the first thing they cut.",
  read:"Aggregate demand moved left: people are spending less. Real output falls and the price level dips. Quieter nights need fewer staff, and a price rise would push diners away."},
 up:{u:"3.4%",trend:"and falling",spark:[4.4,4.2,4.0,3.8,3.6,3.4],dish:"steak",act:"staff",shift:"AD",dx:1,
  why:"Jobs are easy to find and wages are rising, so diners are happy to treat themselves. Spending on treats like dry-aged steak grows faster than incomes.",
  read:"Aggregate demand moved right: people are spending more. Real output rises and prices creep up. Busier nights need more hands, or diners wait and walk out."},
 cost:{u:"4.7%",trend:"and steady",spark:[4.6,4.7,4.6,4.7,4.7,4.7],dish:"cheek",act:"price",shift:"AS",dx:-1,
  why:"Unemployment is steady, so diners still come out, but budgets are careful. A dish that feels special without a big bill sells best.",
  read:"Aggregate supply moved left: it costs more to produce, from food to power. The price level rises while real output slips. A small price rise protects your margin; more staff wouldn't bring more diners."}};
const DISHES=[["steak","Dry-aged rib-eye","$56. A proper treat.","dish-rib-eye.webp","art/batch-2/web/dish-steak.webp"],["cheek","Slow-braised beef cheek","$36. Special, but not a splurge.","dish-beef-cheek.webp","art/batch-next/web/dish-osso-buco.webp"],["ragu","Pork and fennel sausage ragù","$27. Hearty and cheap.","dish-sausage-ragu.webp","art/batch-next/web/dish-spaghetti-alla-vodka.webp"]];
const ACTS=[["staff","Add a waiter on Fridays and Saturdays","","plan-extra-waiter.webp","art/away/web/away-busy.webp"],["price","Raise menu prices by about 5%","","plan-new-prices.webp","art/batch-2/web/il-margine-bar.jpg"],["lean","Hold prices and roster one fewer casual","","plan-lean-roster.webp","art/away/web/away-quiet-lunch.webp"]];
const world=()=>WORLDS[S.w]||(S.w=["down","up","cost"][Math.floor(Math.random()*3)],keep(),WORLDS[S.w]);
function spark(v){const lo=Math.min(...v)-.3,hi=Math.max(...v)+.3,x=i=>8+i*(104/(v.length-1)),y=n=>34-(n-lo)/(hi-lo)*28;
 return`<svg class="bt-spark" viewBox="0 0 120 40" aria-hidden="true"><path class="bt-draw" pathLength="1" d="${v.map((n,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(n).toFixed(1)).join("")}" fill="none" stroke="#e07a68" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle class="bt-late" cx="${x(v.length-1)}" cy="${y(v[v.length-1]).toFixed(1)}" r="3" fill="#e07a68"/></svg>`}
// an AD/AS graph: AS slopes up, AD slopes down; one of them has shifted (dashed), with both equilibria marked
function adas(w){const k=140/190,AS=d=>[[70+d,180],[260+d,40]],AD=d=>[[70+d,40],[260+d,180]],sh=38*w.dx;
 // where AS (shifted by a) meets AD (shifted by b): 180-k(x-70-a) = 40+k(x-70-b)  =>  x = (140/k + 140 + a + b)/2
 const eq=(a,b)=>{const x=(140/k+140+a+b)/2;return[x,180-k*(x-70-a)]};
 const a2=w.shift=="AS"?sh:0,b2=w.shift=="AD"?sh:0,[x1,y1]=eq(0,0),[x2,y2]=eq(a2,b2);
 const ln=(p,c,dash)=>`<path d="M${p[0][0]} ${p[0][1]}L${p[1][0]} ${p[1][1]}" stroke="${c}" stroke-width="2.6" fill="none"${dash?' stroke-dasharray="7 5"':""}/>`;
 const lab=(x,y,t,c)=>`<text x="${x}" y="${y}" fill="${c}" font-size="13" font-weight="700">${t}</text>`;
 const drop=(x,y,c)=>`<path d="M44 ${y.toFixed(1)}H${x.toFixed(1)}V190" stroke="${c}" stroke-dasharray="3 4" fill="none" opacity=".8"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${c}"/>`;
 const B="#c9a35f",N="#e07a68",moved=w.shift=="AS"?AS(a2):AD(b2),mx=(moved[0][0]+moved[1][0])/2,ox=w.shift=="AS"?(AS(0)[0][0]+AS(0)[1][0])/2:(AD(0)[0][0]+AD(0)[1][0])/2;
 return`<svg class="bt-adas" viewBox="0 0 320 222" role="img" aria-label="An aggregate demand and aggregate supply graph. The ${w.shift=="AS"?"aggregate supply":"aggregate demand"} curve has shifted to the ${w.dx<0?"left":"right"}.">
 <path d="M44 16V190H306" stroke="#a8977f" stroke-width="1.6" fill="none"/><text x="14" y="104" fill="#a8977f" font-size="11" transform="rotate(-90 14 104)" text-anchor="middle">Price level</text><text x="175" y="210" fill="#a8977f" font-size="11" text-anchor="middle">Real output (GDP)</text>
 ${ln(AS(0),B).replace("<path ",'<path class="bt-draw" pathLength="1" ')}${ln(AD(0),B).replace("<path ",'<path class="bt-draw" pathLength="1" ')}${lab(264,38,"AS",B)}${lab(264,192,"AD",B)}${drop(x1,y1,B)}
 <g class="bt-shift" style="--sx:${-sh}px">${ln(moved,N,1)}${w.shift=="AS"?lab(moved[1][0]+4,moved[1][1]+6,"AS₂",N):lab(moved[0][0]-12,moved[0][1]-8,"AD₂",N)}</g><g class="bt-eq2">${drop(x2,y2,N)}
 <path d="M${ox} 110H${mx+(w.dx<0?8:-8)}" stroke="${N}" stroke-width="1.6" marker-end="url(#btArr)" opacity=".9"/></g>
 <defs><marker id="btArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${N}"/></marker></defs></svg>`}
// the save's record of the two decisions, and what they do to demand
function record(kind,pick,right){try{const st=SAMUI.st;if(!st||!st.m)return false;const T=st.m.tour||(st.m.tour={w:S.w,ok:0});if(T[kind]!=null)return false;
 T[kind]=pick;T.w=T.w||S.w;if(right)T.ok=(T.ok||0)+1;T.at=Date.now();MISE.touch(st);SAMUI.save();return true}catch(e){return false}}
function decision(c,s){const w=world(),dish=s.ask=="dish",opts=dish?DISHES:ACTS,right=dish?w.dish:w.act,picked=S["p"+s.ask];
 const intro=dish?`<div class="bt-chef"><img src="art/staff/web/head-chef.webp" alt="" width="48" height="48" decoding="async"><p>Chef wants one new meat main on both menus. Before you choose, here's this week's news from The Pass.</p></div>
  <div class="bt-news"><div><span class="bt-k">Unemployment</span><b data-count="${parseFloat(w.u)}">${w.u}</b><span>${w.trend}</span></div>${spark(w.spark)}</div><p class="bt-q">Which dish should we add?</p>`
 :`<p>The Pass printed this graph of the economy for the month ahead. The dashed curve shows what's changed.</p>${adas(w)}<p class="bt-q">Reading the graph, what should we do next month?</p>`;
 const ro=opts.find(o=>o[0]==right)||[];
 const res=picked?`<div class="bt-res ${picked==right?"ok":"no"}${just==s.ask?" just":""}">${img(ro[3],ro[4],"bt-res-pic"+(dish?" plate":""),dish?96:128,dish?96:72)}<div><b>${picked==right?"Good call.":`I'd have gone with ${esc((opts.find(o=>o[0]==right)||[])[1]).toLowerCase()}.`}</b> ${esc(dish?w.why:w.read)}${S["c"+s.ask]?` <span class="bt-fx">${picked==right?"That adds a made-up 1% to both restaurants' trade.":"No harm done; nothing changes."}</span>`:""}</div></div>`:"";
 return`${intro}<div class="bt-opts" role="group" aria-label="${dish?"Pick a dish":"Pick a plan"}">${opts.map(([id,n,d,f,fb])=>`<button class="bt-opt${picked==id?" on":""}${picked&&id==right?" right":""}${dish?" dish":""}${just==s.ask&&(picked==id||id==right)?" just":""}" data-pick="${id}" ${picked?"disabled":""}>${img(f,fb,"bt-thumb",dish?96:120,dish?96:68)}<span class="bt-ot"><b>${esc(n)}</b>${d?`<span>${esc(d)}</span>`:""}</span></button>`).join("")}</div>${res}`}
const here=()=>{const h=location.hash.slice(1);return h==""||h=="sam"?"sam-title":h};
const toast=t=>{let el=document.querySelector(".g-toast");if(!el){el=document.createElement("div");el.className="g-toast";el.setAttribute("role","status");document.body.appendChild(el)}
 el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),2600)};

/* ---------- the tour overlay: a dim layer, a ring round the part being explained, and Blake's card ---------- */
function frame(){if(box)return;box=document.createElement("div");box.className="bt";
 box.innerHTML=`<div class="bt-shade"></div><div class="bt-ring" hidden></div><section class="bt-card" role="dialog" aria-modal="true" aria-labelledby="btH"></section>`;
 document.body.appendChild(box);document.body.classList.add("bt-on");addEventListener("keydown",keys)}
function keys(e){if(!box)return;if(e.key=="Escape")end(false);else if(e.key=="ArrowRight"&&!(STEPS[i].ask&&!S["p"+STEPS[i].ask]))go(i+1);else if(e.key=="ArrowLeft"&&i>0)go(i-1)}
function card(){const s=STEPS[i],last=i==STEPS.length-1,c=box.querySelector(".bt-card");
 const fresh=shown!==i;shown=i;
 c.className="bt-card"+(s.big?" big":"")+(s.sel?"":" mid")+(fresh?" enter":"");
 c.classList.toggle("ask",!!s.ask);const wait=s.ask&&!S["p"+s.ask];
 c.innerHTML=`${s.bg?`<img class="bt-bg" src="${s.bg}" alt="" aria-hidden="true" decoding="async">`:""}${s.pics?strip(s.pics):""}<div class="bt-row">${pic(s.pose,"bt-face",s.big?HERO:FACE,s.big?240:120,s.big?300:150)}<div class="bt-txt"><span class="bt-k">Quick tour · ${i+1} of ${STEPS.length}</span><h3 id="btH">${esc(s.h)}</h3>${s.t?`<p>${esc(s.t)}</p>`:""}</div></div>${s.ask?`<div class="bt-dec${fresh?" fresh":""}">${decision(c,s)}</div>`:""}
 <div class="bt-dots" aria-hidden="true">${STEPS.map((_,k)=>`<i class="${k==i?"on":k<i?"done":""}"></i>`).join("")}</div>
 <div class="bt-nav">${last?"":'<button class="bt-skip" data-b="skip">Skip tour</button>'}<span></span>${i?'<button class="w-btn ghost" data-b="back">Back</button>':""}<button class="w-btn" data-b="next"${wait?" disabled":""}>${last?"Done":wait?"Pick one first":i?"Next":"Show me round"}</button></div>`;
 c.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{const w=world(),right=s.ask=="dish"?w.dish:w.act;S["p"+s.ask]=b.dataset.pick;S["c"+s.ask]=record(s.ask,b.dataset.pick,b.dataset.pick==right);keep();just=s.ask;card();just="";
  const r=c.querySelector(".bt-res");if(r)r.scrollIntoView({block:"nearest"})});
 c.querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>{const k=b.dataset.b;if(k=="skip")end(false);else if(k=="back")go(i-1);else if(last)end(true);else go(i+1)});
 const n=c.querySelector(wait?"[data-pick]":'[data-b="next"]');if(n)n.focus({preventScroll:true});
 if(fresh)c.querySelectorAll("[data-count]").forEach(countUp)}
// the unemployment rate ticks up to its value as the card opens
function countUp(el){const to=+el.dataset.count,t0=performance.now(),d=calm()?0:900,from=Math.max(0,to-2);
 const f=t=>{const k=d?Math.min(1,(t-t0)/d):1,e=1-Math.pow(1-k,3);el.textContent=(from+(to-from)*e).toFixed(1)+"%";if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
// keep the ring on its target while the screen moves (the cameras redraw, the page scrolls, a card loads in)
function track(){cancelAnimationFrame(raf);const s=STEPS[i];if(!box)return;const ring=box.querySelector(".bt-ring"),c=box.querySelector(".bt-card"),shade=box.querySelector(".bt-shade");
 const t=s.sel&&document.querySelector(s.sel);
 if(t&&t.getClientRects().length){const r=t.getBoundingClientRect(),p=6;ring.hidden=false;shade.classList.remove("dim");
  Object.assign(ring.style,{left:r.left-p+"px",top:r.top-p+"px",width:r.width+2*p+"px",height:r.height+2*p+"px"});
  const low=r.top+r.height/2>innerHeight*.5;c.classList.toggle("top",low);c.classList.toggle("bot",!low)}
 else{ring.hidden=true;shade.classList.add("dim");c.classList.remove("top","bot")}
 raf=requestAnimationFrame(track)}
// show step n: open its screen if needed, wait for the part to appear, bring it into view
function go(n){if(n<0||n>=STEPS.length)return;i=n;S.s=n;S.seen=1;keep();frame();hideOffer();const s=STEPS[i];
 if(here()!==s.at)location.hash=s.at;
 card();let k=0;const find=()=>{if(i!==n||!box)return;const t=s.sel&&document.querySelector(s.sel);
  if(t){const pos=getComputedStyle(t).position,fixed=pos=="fixed"||t.closest(".g-top");if(!fixed)t.scrollIntoView({block:"center",inline:"nearest"});track()}
  else if(s.sel&&k++<30)setTimeout(find,100);else track()};
 setTimeout(find,80)}
function end(done){cancelAnimationFrame(raf);if(box){const b=box;b.classList.add("out");setTimeout(()=>b.remove(),calm()?0:260);box=null}shown=-1;document.body.classList.remove("bt-on");removeEventListener("keydown",keys);
 S.s=-1;S.seen=1;if(done)S.done=1;keep();i=-1;toast(done?"Enjoy the restaurants. I've got it from here.":"You can take the tour again from More, or ask me any time.")}
function start(){S.off=0;delete S.w;delete S.pdish;delete S.padas;delete S.cdish;delete S.cadas;keep();go(0)}

/* ---------- the one-time offer, on the first game screen opened ---------- */
function hideOffer(){if(offerEl){offerEl.remove();offerEl=null}}
// on the title page the offer sits above the gold button, never over it
function clearGo(){const g=offerEl&&document.querySelector(".tp-go");if(!g)return;const r=g.getBoundingClientRect(),o=offerEl.getBoundingClientRect(),up=innerHeight-r.top+12;
 if(r.right>o.left&&r.left<o.right&&up+offerEl.offsetHeight<innerHeight-60)offerEl.style.bottom=up+"px"}
addEventListener("resize",clearGo);
function offer(){if(offerEl||box||S.done||S.off||sheet)return;const mid=S.s>0;if(S.seen&&!mid)return;
 offerEl=document.createElement("section");offerEl.className="bt-offer";offerEl.setAttribute("role","dialog");offerEl.setAttribute("aria-label","Blake's tour");
 offerEl.innerHTML=`<div class="bt-row">${pic("welcome","bt-face")}<div class="bt-txt"><h3>${mid?"Carry on the tour?":"New here? I'm Blake."}</h3><p>${mid?`You stopped at step ${S.s+1} of ${STEPS.length}.`:"I run your restaurants. Want a quick look round? Eight short steps, with two quick decisions."}</p></div></div>
 <div class="bt-nav"><button class="bt-skip" data-o="no">Not now</button><span></span>${mid?'<button class="w-btn ghost" data-o="again">Start again</button>':""}<button class="w-btn" data-o="go">${mid?"Carry on":"Show me round"}</button></div>`;
 document.body.appendChild(offerEl);clearGo();
 offerEl.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const k=b.dataset.o;hideOffer();if(k=="no"){S.off=1;S.s=-1;S.seen=1;keep();toast("No worries. The tour is under More, and my picture up top answers questions.")}else if(k=="again")start();else go(mid?S.s:0)})}
const GAME=/^(sam|sam-(title|cams|floor|menu|staff|decor|more|fine|pizza))?$/;
function check(){if(!box&&GAME.test(location.hash.slice(1)))setTimeout(()=>{if(GAME.test(location.hash.slice(1)))offer()},900);else hideOffer()}

/* ---------- Ask Blake ---------- */
const m0=x=>$$(Math.round(x),0),n0=x=>Math.round(x).toLocaleString("en-AU");
const st=()=>{try{return SAMUI.st}catch(e){return null}};
const QA=[
 {q:"Do I have to do anything?",k:["have to","need to","must","do anything","idle","what do i do","how do i play","play"],a:()=>"No. Mise is an idle game. I open, serve and close every night on my own. Come in when you're curious, change whatever you like, and leave the rest to me."},
 {q:"What happens when I'm away?",k:["away","leave","offline","gone","not playing","stop playing","don't play","dont play","ignore","forget","close the app","holiday","busy"],a:()=>"We keep trading. When you come back I catch the books up and tell you how it went: guests, takings and anything that went wrong. I can catch up as far back as five weeks."},
 {q:"How did we go last night?",k:["last night","how did","how'd","how did we go","yesterday","takings","so far","tonight"],a:()=>{const s=st();if(!s)return"Open the cameras and I'll have the numbers for you.";
  return SAM.RIDS.map(r=>{const R=s.r[r],c=SAM.REST[r],open=R.cur&&SAM.status(s,r).open,h=open?R.cur:R.hist[0];if(!h)return`${c.name} hasn't had a service yet.`;
   return`${c.name}${open?" so far tonight":" last service"}: ${n0(h.covers)} guests and ${m0(h.rev)} in takings${h.lost?`, with ${n0(h.lost)} walking out`:""}.`}).join(" ")}},
 {q:"When do we open?",k:["open","opening","hours","when","what time","closed","trading"],a:()=>{const s=st();if(!s)return"Tuesday to Sunday from 5 pm, Sydney time. Monday we're closed for the books.";const now=Date.now();
  return SAM.RIDS.map(r=>{const c=SAM.REST[r],x=SAM.status(s,r,now);if(x.open)return`${c.name} is open now.`;const n=SAM.nextOpen(s,r,now);
   return n?`${c.name} opens at ${SAM.clock(n.sp)} ${n.sp.ymd===SAM.syd(now).ymd?"today":SAM.DAYN[n.sp.dow]}.`:`${c.name} is closed.`}).join(" ")+" We trade Tuesday to Sunday on Sydney time, and Monday is books day."}},
 {q:"How do I make more money?",k:["money","profit","earn","improve","grow","richer","net worth","make more"],a:()=>"Start with my ideas on the Cameras screen: each one shows roughly what it should add a week. After that, the big levers are menu prices, enough staff for the busy nights, and a nicer room."},
 {q:"Which restaurant did better last week?",k:["which","better","best restaurant","busier","compare","last week","weekly"],a:()=>{const s=st(),w=s&&s.weeks[0];if(!w)return"I write the first weekly summary next Monday. Ask me again after that.";
  const f=w.r.fine.net,p=w.r.pizza.net,top=f>=p?"Il Margine":"Trattoria Pronto";return`${top} did better. Il Margine made ${m0(f)} and Trattoria Pronto made ${m0(p)}, after their own costs. The full summary is under More, in the books.`}},
 {q:"Who are you?",k:["who are you","blake","your job","manager","you do"],a:()=>"I'm Blake, the operations manager. I run both restaurants for you and Frank: the rosters, the orders and the floor. You own the place, and I do the running."},
 {q:"Who is Frank?",k:["frank","partner","co-owner","own","owner","share"],a:()=>"Frank is your business partner. You own half each. I pay you both drawings through the year, and you can see your share in my office, under More."},
 {q:"What's a bottleneck?",k:["bottleneck","staff","roster","wages","hire","waiter","chef","team"],a:()=>"It's the role that runs out first on a busy night. If the kitchen can only cook for 80 an hour, more waiters won't help. The Staff tab marks the bottleneck for each restaurant."},
 {q:"What's food cost?",k:["food cost","menu","price","prices","dish","dishes","ingredient","wine"],a:()=>"It's what a dish costs to make, as a share of its price. The Menu tab works it out from each dish's ingredients and colours it against a target. Pizza and pasta are cheap to make; fish and steak cost more."},
 {q:"What does decor do?",k:["decor","ambience","room","decorate","furniture","lights"],a:()=>"A nicer room lifts what guests think is a fair price and how kindly they review you. Dates and big spenders care the most. It's under Decor."},
 {q:"Why is Monday books day?",k:["monday","books","accounts","journal","banking","excel","xero","bank"],a:()=>"Both restaurants are closed on Monday. I bank both tills into the one account, pay the supplier, the casuals and the tips, and write the weekly summary. You can open the books under More."},
 {q:"Why aren't tips revenue?",k:["tip","tips","liability"],a:()=>"Tips belong to the staff, so I hold them as a liability until Monday and pay them out. They never count as the restaurant's takings."},
 {q:"What are drawings?",k:["drawings","drawing","draw","pay me","my pay","salary","paid","income"],a:()=>"Drawings are what you and Frank take out as owners. They aren't a wage, so they never show in the profit and loss. They come out of your equity instead."},
 {q:"What is The Pass?",k:["pass","paper","newspaper","trade paper","news","magazine","forecast"],a:()=>"The Pass is a trade paper that comes out every Monday. Its stories hint at the nights ahead, like rain, a big game or a food critic, so a careful reader can plan for them."},
 {q:"What about complaints?",k:["angry","complaint","complain","karen","rude","refund"],a:()=>"Now and then a diner complains, and the Cameras screen shows one a night for you to settle. If you want a proper stand-off, try Karen Battle under More. The complaints desk is there too: five silly ones in a minute."},
 {q:"Who are our rivals?",k:["rival","rivals","competitor","competition","turf"],a:()=>"Eight other restaurants would love your guests. One of them tries something every Tuesday and Friday. Look for their weak spot before you answer. If you're busy, ignore them. It costs nothing."},
 {q:"Are the numbers real?",k:["real","made up","made-up","true","actual","accurate","fair work","award"],a:()=>"No. Every price, cost and effect in Mise is a made-up game number, and the restaurants and people are invented. For real pay rates, look at the Fair Work Ombudsman's Pay Guide."},
 {q:"Why did the economy matter for my decisions?",k:["unemployment","economy","aggregate","demand","supply","ad/as","adas","graph","recession","boom","inflation","macro","decision","dish","why was"],a:()=>"What people earn and spend sets the mood in the dining room. When unemployment rises, diners trade down to cheaper dishes; when jobs are easy to find, they treat themselves. On the graph, demand moving left means quieter nights, demand moving right means busier ones, and supply moving left means costs are rising. Margin, the study app, explains it properly."},
 {q:"What is class mode?",k:["class mode","class","students","teacher","orca","moon","fantasy","unlock"],a:()=>"Class mode switches off the silly unlocks, like the orca tank, so the numbers stay realistic for a class. It's in Settings under More."},
 {q:"How do I get back to the start?",k:["title","front door","start screen","home screen","go back","back","main menu","start"],a:()=>"Tap Mise in the top left at any point and you're back at the front door."},
 {q:"How do I install it?",k:["install","home screen","phone","app","iphone","android","download"],a:()=>"On an iPhone, open Mise in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome, then choose Install app or Add to Home screen from the menu."},
 {q:"Can you show me round again?",k:["tour","tutorial","help","show me","how does","explain","guide","learn"],a:()=>"Happy to. Tap the button below and I'll walk you round again.",tour:1}];
const CHIPS=["Do I have to do anything?","What happens when I'm away?","How did we go last night?","When do we open?","How do I make more money?","Who is Frank?","Why did the economy matter for my decisions?","Can you show me round again?"].map(q=>QA.findIndex(x=>x.q==q)).filter(n=>n>=0);
const norm=s=>" "+String(s).toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9' -]+/g," ").replace(/\s+/g," ").trim()+" ";
function match(text){const t=norm(text);let best=null,score=0;
 for(const x of QA){let s=0;for(const k of x.k)if(t.includes(" "+k+" ")||(k.length>4&&t.includes(k)))s+=k.includes(" ")?2:1;if(norm(x.q)===t)s+=9;if(s>score){score=s;best=x}}
 return best}
function ask(){if(sheet)return;if(box)end(false);hideOffer();sheet=document.createElement("div");sheet.className="ba";
 sheet.innerHTML=`<div class="ba-shade" data-x></div><section class="ba-card" role="dialog" aria-modal="true" aria-labelledby="baH">
 <header class="ba-head">${pic("listening","ba-face")}<div><h3 id="baH">Ask Blake</h3><p>Pick a question or type your own. I know these restaurants inside out, and not much else.</p></div><button class="ba-x" data-x aria-label="Close">×</button></header>
 <div class="ba-log" aria-live="polite"></div>
 <div class="ba-chips">${CHIPS.map(n=>`<button data-q="${n}">${esc(QA[n].q)}</button>`).join("")}</div>
 <form class="ba-form"><label class="sr" for="baIn">Your question</label><input id="baIn" type="text" autocomplete="off" maxlength="140" placeholder="Type a question"><button class="w-btn" type="submit">Ask</button></form></section>`;
 document.body.appendChild(sheet);document.body.classList.add("ba-on");
 const log=sheet.querySelector(".ba-log"),input=sheet.querySelector("#baIn");
 const say=(q,x)=>{const a=x?x.a():"I'm not sure about that one. Try one of the questions below, or ask about the menu, staff, decor, the books or opening times.";
  log.insertAdjacentHTML("beforeend",`<p class="ba-q">${esc(q)}</p><div class="ba-t" aria-label="Blake is typing">${pic("listening","ba-mini",FACE,40,40)}<p><i></i><i></i><i></i></p></div>`);
  const tb=log.lastElementChild;tb.scrollIntoView({block:"nearest"});
  // Blake "types" for a moment, then his answer takes the place of the dots
  setTimeout(()=>{if(!sheet||!tb.isConnected)return;
   tb.insertAdjacentHTML("afterend",`<div class="ba-a">${pic("listening","ba-mini",FACE,40,40)}<p>${esc(a)}</p></div>${x&&x.tour?'<button class="w-btn ghost ba-tour">Take the quick tour</button>':""}`);
   const nx=tb.nextElementSibling;tb.remove();
   const t=nx.nextElementSibling&&nx.nextElementSibling.classList.contains("ba-tour")?nx.nextElementSibling:null;
   if(t)t.onclick=()=>{close();if(!GAME.test(location.hash.slice(1)))location.hash="sam-title";start()};
   (t||nx).scrollIntoView({block:"nearest"})},calm()?0:650)};
 sheet.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{const x=QA[+b.dataset.q];say(x.q,x)});
 sheet.querySelector(".ba-form").onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(!q)return;input.value="";say(q,match(q))};
 sheet.querySelectorAll("[data-x]").forEach(b=>b.onclick=close);addEventListener("keydown",esc1);sheet.querySelector(".ba-x").focus({preventScroll:true})}
function esc1(e){if(e.key=="Escape")close()}
function close(){if(!sheet)return;const sh=sheet;sh.classList.add("out");setTimeout(()=>sh.remove(),calm()?0:220);sheet=null;document.body.classList.remove("ba-on");removeEventListener("keydown",esc1)}
const askBtn=()=>`<button class="g-ask" data-ask aria-label="Ask Blake a question"><img src="${FACE}" alt="" width="34" height="34" decoding="async"></button>`;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-ask]");if(b){e.preventDefault();b.classList.remove("tap");void b.offsetWidth;b.classList.add("tap");setTimeout(()=>b.classList.remove("tap"),700);ask()}});

/* ---------- start up: #sam-tour starts the tour; otherwise offer it once ---------- */
addEventListener("hashchange",check);
addEventListener("load",check);
// covered: the tour or its offer already introduces Blake, so the game's first-visit welcome card can stand down
const covered=()=>!!(S.seen||S.off||offerEl||box);
return{start,end,ask,askBtn,covered,match,STEPS,QA,get active(){return!!box},reset:()=>{S={};keep()}}})();
window.TOUR=TOUR; // game.js and main.js look for it as window.TOUR
