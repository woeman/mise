/* Mise — Blake's quick tour and Ask Blake (TOUR).
   The tour: seven short steps that show a new owner round. Mise is an idle game, so it says that up front: Blake runs both
   restaurants whether you watch or not, and you can drop in and change anything whenever you like. Each step names a screen
   (`at`, a route) and a part of it to light up (`sel`); Blake's picture sits beside each line. It is offered once, on the first
   game screen you open, and starts again from More (#sam-tour) or from Ask Blake. Progress is kept in localStorage `mise-tour-v1`
   ({s: step, seen, done, off}), so a tour left half way can carry on.
   Blake's pictures: each step asks for a pose in art/tutorial/web/blake-<pose>.webp (welcome, pointing, relaxed, listening, wave).
   Until ChatGPT's poses land there, every picture falls back to the portrait in art/staff/web/ (onerror), so nothing breaks.
   Ask Blake: a sheet with Blake's written answers to common questions, picked from a list or matched to a typed question by keywords.
   Some answers read the save (last night, opening times, last week). Opened by any element with [data-ask] (the face button in
   the top bar and on the title page). It reads the save and never changes it. */
const TOUR=(()=>{
const KEY="mise-tour-v1",POSE="art/tutorial/web/blake-",FACE="art/staff/web/blake.webp",HERO="art/staff/web/blake-hero.webp";
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let S=load(),i=-1,box=null,raf=0,offerEl=null,sheet=null;
const pic=(pose,cls,fb=FACE,w=120,h=150)=>`<img class="${cls}" src="${POSE}${pose}.webp" onerror="this.onerror=null;this.src='${fb}'" alt="Blake" width="${w}" height="${h}" decoding="async">`;

/* ---------- the steps ---------- */
const STEPS=[
 {at:"sam-title",pose:"welcome",big:1,h:"Welcome to Mise. I'm Blake.",t:"You and Frank own two Italian restaurants. I run them for you every night, whether you're watching or not."},
 {at:"sam-title",sel:".tp-vens",pose:"pointing",h:"Two restaurants",t:"Il Margine is fine dining. Trattoria Pronto is busy and casual. Both open on real Sydney time, Tuesday to Sunday from 5 pm."},
 {at:"sam-cams",sel:".cctv",pose:"pointing",h:"Drop in any time",t:"The cameras show the room live during service. While you're away I keep trading, and I tell you how it went when you're back."},
 {at:"sam-cams",sel:".g-ideas",pose:"relaxed",h:"You're the laid-back owner",t:"Change anything you like, or tap one of my ideas. If you never touch a thing, that's fine. I've got it."},
 {at:"sam-cams",sel:".g-tabs",pose:"pointing",h:"Look around when you're curious",t:"Floor, Menu, Staff and Decor are down here. More has the books, the weekly paper and a few games."},
 {at:"sam-cams",sel:"[data-ask]",pose:"listening",h:"Ask me anything",t:"Tap my picture up here whenever you have a question. It's there if you want it."},
 {at:"sam-cams",sel:".g-brand",pose:"wave",h:"That's the tour",t:"Tap Mise up here to get back to the front door. Add Mise to your home screen and check in whenever you like."}];
const here=()=>{const h=location.hash.slice(1);return h==""||h=="sam"?"sam-title":h};
const toast=t=>{let el=document.querySelector(".g-toast");if(!el){el=document.createElement("div");el.className="g-toast";el.setAttribute("role","status");document.body.appendChild(el)}
 el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),2600)};

/* ---------- the tour overlay: a dim layer, a ring round the part being explained, and Blake's card ---------- */
function frame(){if(box)return;box=document.createElement("div");box.className="bt";
 box.innerHTML=`<div class="bt-shade"></div><div class="bt-ring" hidden></div><section class="bt-card" role="dialog" aria-modal="true" aria-labelledby="btH"></section>`;
 document.body.appendChild(box);document.body.classList.add("bt-on");addEventListener("keydown",keys)}
function keys(e){if(!box)return;if(e.key=="Escape")end(false);else if(e.key=="ArrowRight")go(i+1);else if(e.key=="ArrowLeft"&&i>0)go(i-1)}
function card(){const s=STEPS[i],last=i==STEPS.length-1,c=box.querySelector(".bt-card");
 c.className="bt-card"+(s.big?" big":"")+(s.sel?"":" mid");
 c.innerHTML=`<div class="bt-row">${pic(s.pose,"bt-face",s.big?HERO:FACE,s.big?240:120,s.big?300:150)}<div class="bt-txt"><span class="bt-k">Quick tour · ${i+1} of ${STEPS.length}</span><h3 id="btH">${esc(s.h)}</h3><p>${esc(s.t)}</p></div></div>
 <div class="bt-dots" aria-hidden="true">${STEPS.map((_,k)=>`<i class="${k==i?"on":k<i?"done":""}"></i>`).join("")}</div>
 <div class="bt-nav">${last?"":'<button class="bt-skip" data-b="skip">Skip tour</button>'}<span></span>${i?'<button class="w-btn ghost" data-b="back">Back</button>':""}<button class="w-btn" data-b="next">${last?"Done":i?"Next":"Show me round"}</button></div>`;
 c.querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>{const k=b.dataset.b;if(k=="skip")end(false);else if(k=="back")go(i-1);else if(last)end(true);else go(i+1)});
 const n=c.querySelector('[data-b="next"]');if(n)n.focus({preventScroll:true})}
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
function end(done){cancelAnimationFrame(raf);if(box){box.remove();box=null}document.body.classList.remove("bt-on");removeEventListener("keydown",keys);
 S.s=-1;S.seen=1;if(done)S.done=1;keep();i=-1;if(!done)toast("You can take the tour again from More, or ask me any time.")}
function start(){S.off=0;go(0)}

/* ---------- the one-time offer, on the first game screen opened ---------- */
function hideOffer(){if(offerEl){offerEl.remove();offerEl=null}}
function offer(){if(offerEl||box||S.done||S.off||sheet)return;const mid=S.s>0;if(S.seen&&!mid)return;
 offerEl=document.createElement("section");offerEl.className="bt-offer";offerEl.setAttribute("role","dialog");offerEl.setAttribute("aria-label","Blake's tour");
 offerEl.innerHTML=`<div class="bt-row">${pic("welcome","bt-face")}<div class="bt-txt"><h3>${mid?"Carry on the tour?":"New here? I'm Blake."}</h3><p>${mid?`You stopped at step ${S.s+1} of ${STEPS.length}.`:"I run your restaurants. Want a quick look round? It's seven short steps."}</p></div></div>
 <div class="bt-nav"><button class="bt-skip" data-o="no">Not now</button><span></span>${mid?'<button class="w-btn ghost" data-o="again">Start again</button>':""}<button class="w-btn" data-o="go">${mid?"Carry on":"Show me round"}</button></div>`;
 document.body.appendChild(offerEl);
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
 {q:"What about complaints?",k:["angry","complaint","complain","karen","rude","refund"],a:()=>"Now and then a diner complains, and the Cameras screen shows one a night for you to settle. If you want a proper stand-off, try Karen Battle under More."},
 {q:"Are the numbers real?",k:["real","made up","made-up","true","actual","accurate","fair work","award"],a:()=>"No. Every price, cost and effect in Mise is a made-up game number, and the restaurants and people are invented. For real pay rates, look at the Fair Work Ombudsman's Pay Guide."},
 {q:"What is class mode?",k:["class mode","class","students","teacher","orca","moon","fantasy","unlock"],a:()=>"Class mode switches off the silly unlocks, like the orca tank, so the numbers stay realistic for a class. It's in Settings under More."},
 {q:"How do I get back to the start?",k:["title","front door","start screen","home screen","go back","back","main menu","start"],a:()=>"Tap Mise in the top left at any point and you're back at the front door."},
 {q:"How do I install it?",k:["install","home screen","phone","app","iphone","android","download"],a:()=>"On an iPhone, open Mise in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome, then choose Install app or Add to Home screen from the menu."},
 {q:"Can you show me round again?",k:["tour","tutorial","help","show me","how does","explain","guide","learn"],a:()=>"Happy to. Tap the button below and I'll walk you round again.",tour:1}];
const CHIPS=[0,1,2,3,4,7,16,20];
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
  log.insertAdjacentHTML("beforeend",`<p class="ba-q">${esc(q)}</p><div class="ba-a">${pic("listening","ba-mini",FACE,40,40)}<p>${esc(a)}</p></div>${x&&x.tour?'<button class="w-btn ghost ba-tour">Take the quick tour</button>':""}`);
  const t=log.querySelector(".ba-tour:last-of-type");if(t)t.onclick=()=>{close();if(!GAME.test(location.hash.slice(1)))location.hash="sam-title";start()};
  log.lastElementChild.scrollIntoView({block:"nearest"})};
 sheet.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{const x=QA[+b.dataset.q];say(x.q,x)});
 sheet.querySelector(".ba-form").onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(!q)return;input.value="";say(q,match(q))};
 sheet.querySelectorAll("[data-x]").forEach(b=>b.onclick=close);addEventListener("keydown",esc1);sheet.querySelector(".ba-x").focus({preventScroll:true})}
function esc1(e){if(e.key=="Escape")close()}
function close(){if(!sheet)return;sheet.remove();sheet=null;document.body.classList.remove("ba-on");removeEventListener("keydown",esc1)}
const askBtn=()=>`<button class="g-ask" data-ask aria-label="Ask Blake a question"><img src="${FACE}" alt="" width="34" height="34" decoding="async"></button>`;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-ask]");if(b){e.preventDefault();ask()}});

/* ---------- start up: #sam-tour starts the tour; otherwise offer it once ---------- */
addEventListener("hashchange",check);
addEventListener("load",check);
// covered: the tour or its offer already introduces Blake, so the game's first-visit welcome card can stand down
const covered=()=>!!(S.seen||S.off||offerEl||box);
return{start,end,ask,askBtn,covered,match,STEPS,QA,get active(){return!!box},reset:()=>{S={};keep()}}})();
window.TOUR=TOUR; // game.js and main.js look for it as window.TOUR
