/* Mise — the Sim Hub and Blake's restaurants: screens, artwork and the live service view.
   The engine is js/engine.js. Lessons and game modes are in js/modes.js. Routes: #play, #sam, #sam-fine, #sam-pizza, #sam-books-*. */
const SAMUI=(()=>{
const REST=SAM.REST,RIDS=SAM.RIDS;
let st=null,raf=0,ivs=[],ctx={away:null,first:false};
const V=()=>document.getElementById("view");
function stop(){cancelAnimationFrame(raf);raf=0;ivs.forEach(clearInterval);ivs=[]}
const every=(f,ms)=>ivs.push(setInterval(f,ms));
const m0=x=>$$(Math.round(x),0),m2=x=>$$(x,2),n0=x=>Math.round(x).toLocaleString("en-AU");
/* catch the restaurants up to now. The first time in a visit, remember what happened while the player was away */
function sync(){const now=Date.now();if(!st){st=SAM.load(now);ctx.first=!st.seen;if(st.seen&&now-st.seen>36e5)st.away={since:st.seen,services:0,covers:0,lost:0,rev:0,weeks:0}}
 SAM.advance(st,now);if(st.away){ctx.away=st.away;st.away=null}st.seen=now;SAM.save(st);return st}
const save=()=>SAM.save(st);
const flag=k=>{if(!st.flags[k]){st.flags[k]=Date.now();save()}};

/* ---------- icons and artwork (all drawn in code) ---------- */
const IC={back:'<path d="M14.5 5.5 8 12l6.5 6.5"/>',go:'<path d="M9.5 5.5 16 12l-6.5 6.5"/>',down:'<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',play:'<path d="M8 5.5v13l10.5-6.5z"/>',book:'<path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10.5"/>',star:'<path d="m12 3.5 2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.8l6-.7z"/>',grad:'<path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.5V16c3 2 7 2 10 0v-4.5M21 9.5v5"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',sheet:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.5h16M4 15h16M9.5 4v16"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const stars=r=>{let s="";for(let i=1;i<=5;i++)s+=`<span class="${r>=i-.25?"on":r>=i-.75?"half":""}">★</span>`;return`<span class="w-stars" aria-label="${r.toFixed(1)} out of 5 stars">${s}</span>`};
/* Blake: ChatGPT's portrait of the operations manager (dark hair, moustache, green waistcoat), from art/concepts/round-2/1-tiltshift-blake.png.
   The mood argument is kept so callers stay the same; the picture is a photo, so it doesn't change. */
function samFace(mood="happy",cls="sam"){return`<img class="${cls} face-photo" src="art/staff/web/blake.webp" alt="Blake" width="256" height="256" loading="lazy" decoding="async">`}
/* a diner's photo from ChatGPT's portraits, picked by name so the same diner always has the same face */
const DINER_FACES=["art/batch-next/web/diner-aldo.webp","art/batch-next/web/diner-ivo.webp","art/batch-next/web/diner-mara.webp","art/batch-next/web/diner-nella.webp","art/batch-next/web/diner-remy.webp","art/batch-next/web/diner-rina.webp","art/staff/web/manager.webp"];
function dinerFace(key,cls="",alt=""){let h=0;for(const c of String(key))h=(h*31+c.charCodeAt(0))|0;const src=typeof key=="number"?DINER_FACES[key%DINER_FACES.length]:DINER_FACES[Math.abs(h)%DINER_FACES.length];
 return`<img class="${cls} face-photo" src="${src}" alt="${esc(alt)}" width="192" height="192" loading="lazy" decoding="async">`}
/* small emblems for the hub */
const EMB={
 sam:`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 28h48l-4 26H12z" fill="#b4532d"/><path d="M8 28h48" stroke="#3a2316" stroke-width="2"/><path d="M14 22q18-16 36 0" fill="#fbf4e6" stroke="#3a2316" stroke-width="2"/><circle cx="32" cy="40" r="7" fill="#f6d27a" stroke="#3a2316" stroke-width="1.6"/><circle cx="29" cy="38" r="1.6" fill="#b4392a"/><circle cx="35" cy="42" r="1.6" fill="#b4392a"/><circle cx="34" cy="36.5" r="1.3" fill="#3d6b3a"/></svg>`,
 farm:`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="46" cy="18" r="8" fill="#f2b84b"/><path d="M4 44q28-14 56 0v14H4z" fill="#8a9a3c"/><path d="M4 50q28-10 56 0" stroke="#5f6d2c" stroke-width="2" fill="none"/><path d="M16 44V30l8-6 8 6v14z" fill="#b4532d" stroke="#3a2316" stroke-width="1.6"/></svg>`,
 vine:`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8v12" stroke="#5f6d2c" stroke-width="3"/><path d="M32 14q10-8 18-2q-8 6-18 2z" fill="#6f8a34"/>${[[26,26],[38,26],[32,34],[22,36],[42,36],[27,44],[37,44],[32,52]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#6b2a4a" stroke="#3a1426" stroke-width="1.2"/>`).join("")}</svg>`,
 mine:`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 56l18-30 10 14 8-10 20 26z" fill="#a8502e"/><path d="M22 26l10 14" stroke="#3a2316" stroke-width="2"/><path d="M34 12l18 18M38 30l12-12" stroke="#3a2316" stroke-width="4" stroke-linecap="round"/><path d="M48 10q8 2 8 10" stroke="#7b7b7b" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
 prop:`<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="26" width="18" height="30" fill="#c9922f" stroke="#3a2316" stroke-width="1.6"/><rect x="30" y="12" width="24" height="44" fill="#b4532d" stroke="#3a2316" stroke-width="1.6"/><path d="M35 19h4M45 19h4M35 27h4M45 27h4M35 35h4M45 35h4M13 33h4M13 41h4" stroke="#fbf4e6" stroke-width="3"/><path d="M4 56h56" stroke="#3a2316" stroke-width="2"/></svg>`,
 oz:`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 24l8-8 6 4 6-8 6 6 4-4 6 6 8 4 2 12-6 12-10 4-6-4-8 2-8-6-6-2-4-8z" fill="#c9922f" stroke="#3a2316" stroke-width="1.6" stroke-linejoin="round"/><circle cx="46" cy="44" r="2.6" fill="#b4392a"/><path d="M44 54l4 6" stroke="#3a2316" stroke-width="2"/></svg>`};

/* ---------- the dining room, drawn as a cut-away stage ---------- */
function tablePos(rid){const c=REST[rid];if(rid=="fine"){const o=[];for(const y of[142,202])for(const x of[34,92,150,208,266,324])o.push([x,y]);return o}
 const o=[];for(const y of[130,174,218])for(const x of[38,109,180,251,322])o.push([x,y]);return o}
const SEAT={fine:[[-15,-6],[15,-6],[-15,8],[15,8],[0,-11],[0,13]],pizza:[[-19,-4],[19,-4],[-19,8],[19,8],[-6,-11],[6,-11]]};
function sceneStatic(rid){const T=tablePos(rid);
 if(rid=="fine")return`<defs><linearGradient id="fw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e2a22"/><stop offset="1" stop-color="#3f1b16"/></linearGradient><radialGradient id="fg"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
 <rect width="360" height="98" fill="url(#fw)"/>${[70,180,290].map(x=>`<path d="M${x-26} 76V40a26 26 0 0 1 52 0v36z" fill="#1c2742" stroke="#c9922f" stroke-width="2.5"/><path d="M${x} 16v60M${x-26} 50h52" stroke="#c9922f" stroke-width="1.2" opacity=".7"/><circle cx="${x-12}" cy="34" r=".9" fill="#fff"/><circle cx="${x+9}" cy="28" r=".7" fill="#fff"/><circle cx="${x+15}" cy="58" r=".8" fill="#fff"/>`).join("")}
 <path d="M0 10q45 16 90 2t90 2t90 -2t90 6" stroke="#2a1410" stroke-width="1" fill="none"/>${[15,40,65,90,115,140,165,190,215,240,265,290,315,340].map((x,i)=>`<circle cx="${x}" cy="${12+5*Math.sin(i*1.3)+4}" r="2.3" fill="#ffd27a" class="w-bulb" style="animation-delay:${i*.3}s"/>`).join("")}
 <text x="180" y="93" text-anchor="middle" font-family="IM Fell English,serif" font-style="italic" font-size="13" fill="#e9c47a">Il Margine</text>
 <rect y="78" width="360" height="20" fill="#2e1710"/><path d="${Array.from({length:24},(_,i)=>`M${i*15+7} 80v16`).join("")}" stroke="#4a2a1c" stroke-width="1"/>
 <rect y="98" width="360" height="142" fill="#3b2416"/><path d="${Array.from({length:9},(_,i)=>`M0 ${112+i*15}H360`).join("")}" stroke="#2c1a10" stroke-width="1"/><path d="${Array.from({length:30},(_,i)=>`M${(i*47)%360} ${112+(i%9)*15}v15`).join("")}" stroke="#2c1a10" stroke-width="1"/>
 <rect x="340" y="30" width="18" height="68" fill="#24130d" stroke="#c9922f" stroke-width="1.5"/><circle cx="344" cy="66" r="1.5" fill="#c9922f"/>
 ${T.map(([x,y],i)=>`<ellipse cx="${x}" cy="${y+6}" rx="21" ry="8" fill="#000" opacity=".25"/><ellipse cx="${x}" cy="${y}" rx="20" ry="8.5" fill="#fbf6ec" stroke="#d8cdb8"/><circle cx="${x}" cy="${y-6}" r="9" fill="url(#fg)" class="w-candle" style="animation-delay:${i*.37}s"/><rect x="${x-1}" y="${y-5}" width="2" height="5" fill="#f3ead6"/><circle cx="${x}" cy="${y-6.5}" r="1.3" fill="#ffcf6a"/>`).join("")}`;
 return`<defs><pattern id="pk" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#efe0c4"/><rect width="8" height="8" fill="#b4532d" opacity=".85"/><rect x="8" y="8" width="8" height="8" fill="#b4532d" opacity=".85"/></pattern><pattern id="pc" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><rect width="3" height="3" fill="#c8372a"/><rect x="3" y="3" width="3" height="3" fill="#c8372a"/></pattern><pattern id="pt" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#f4e7cd"/><path d="M0 0h12v12" fill="none" stroke="#dcc8a4" stroke-width="1"/></pattern><radialGradient id="pf"><stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#ff8a2a"/><stop offset="1" stop-color="#b4321f" stop-opacity="0"/></radialGradient></defs>
 <rect width="360" height="98" fill="url(#pt)"/><rect y="62" width="360" height="10" fill="#b4532d"/><rect y="72" width="360" height="26" fill="#3d6b3a"/>
 <path d="M14 98V58q0-40 46-40t46 40v40z" fill="#a8502e" stroke="#5a2414" stroke-width="2"/><path d="${Array.from({length:6},(_,i)=>`M${20+i*15} ${32+Math.abs(2.5-i)*5}l6 3`).join("")}" stroke="#7a3018" stroke-width="2"/><path d="M38 98V78a22 20 0 0 1 44 0v20z" fill="#1d0d08"/><ellipse cx="60" cy="88" rx="22" ry="12" fill="url(#pf)" class="w-fire"/>
 <rect x="232" y="16" width="92" height="44" rx="3" fill="#2b2925" stroke="#7b4a2b" stroke-width="3"/><text x="278" y="33" text-anchor="middle" font-family="IM Fell English,serif" font-size="11" fill="#f4ead2">Pizza · Pasta</text><path d="M244 42h40M244 50h56M290 42h22" stroke="#f4ead2" stroke-width="1.2" opacity=".6"/>
 <text x="168" y="44" text-anchor="middle" font-family="IM Fell English,serif" font-style="italic" font-size="19" fill="#b4321f" class="w-neon">Trattoria Pronto</text>
 <rect x="334" y="22" width="22" height="76" fill="#7b4a2b" stroke="#3a2316" stroke-width="1.5"/><rect x="338" y="28" width="14" height="30" fill="#f6d27a" opacity=".6"/>
 <rect y="98" width="360" height="142" fill="url(#pk)" opacity=".9"/>
 ${T.map(([x,y])=>`<rect x="${x-17}" y="${y-5}" width="34" height="16" rx="2" fill="#000" opacity=".22"/><rect x="${x-16}" y="${y-8}" width="32" height="16" rx="2" fill="url(#pc)" stroke="#8a2318" stroke-width=".8"/>`).join("")}`}
const SKIN=["#f1c7a0","#e0a77c","#c68863","#8d5a3b","#f3d2b5","#b07a55","#6e4630"],SHIRT=["#3f5f8a","#6b2a4a","#2f2f38","#c9922f","#3d6b3a","#8a8d91","#b4532d","#e8e1d2","#2c5a5a"];
const guest=(x,y,k)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M-5 8q0-7 5-7t5 7z" fill="${SHIRT[k%SHIRT.length]}"/><circle cy="-2" r="4" fill="${SKIN[(k*3)%SKIN.length]}"/></g>`;
const samMini=(x,y,bob)=>`<g transform="translate(${x.toFixed(1)} ${(y+bob).toFixed(1)}) scale(1.25)"><path d="M-6 11q0-9 6-9t6 9z" fill="#fbf4e6" stroke="#3a2316" stroke-width=".8"/><path d="M-2.5 3l2.5 2.5 2.5-2.5z" fill="#b4392a"/><circle cy="-2.5" r="4.6" fill="#e6aa80" stroke="#3a2316" stroke-width=".7"/><ellipse cx="-1.6" cy="-5" rx="1.8" ry=".9" fill="#fff" opacity=".7"/></g>`;

/* a whole service as parties with tables, ready to draw */
function schedule(rid,ticks){const c=REST[rid],ps=[];for(const tk of ticks)ps.push(...SAM.parties(rid,tk));ps.sort((a,b)=>a.a-b.a);
 const free=Array(c.tables).fill(0),stay=c.stay*36e5;
 for(const p of ps){if(p.walk)continue;let ti=-1;const off=(p.a/9e5|0)%c.tables;for(let k=0;k<c.tables;k++){const j=(k+off)%c.tables;if(free[j]<=p.a){ti=j;break}}
  if(ti<0){ti=0;for(let j=1;j<c.tables;j++)if(free[j]<free[ti])ti=j}p.tb=ti;p.out=p.a+stay*(.85+.3*((p.n*7)%10)/10);free[ti]=p.out}
 return ps}
/* the live or replayed dining room. mode: {live:true} or {replay:service, speed} */
function stage(el,rid,mode){stop();const c=REST[rid],T=tablePos(rid),door=rid=="fine"?[349,104]:[345,104];
 el.innerHTML=`<div class="w-scene"><svg viewBox="0 0 360 240" role="img" aria-label="${c.name} dining room">${sceneStatic(rid)}<g class="dyn"></g></svg><div class="w-hud"><span class="w-clock">${ic("clock")}<b>–</b></span><span class="w-badge"></span></div><div class="w-over" hidden></div></div>
 <div class="w-tally"><div><span>Guests</span><b data-k="g">0</b></div><div><span>Walked out</span><b data-k="w">0</b></div><div><span>Takings</span><b data-k="r">$0</b></div></div><ol class="w-ticker" aria-live="polite"></ol>`;
 const dyn=el.querySelector(".dyn"),clk=el.querySelector(".w-clock b"),badge=el.querySelector(".w-badge"),over=el.querySelector(".w-over"),tick=el.querySelector(".w-ticker"),tal=k=>el.querySelector(`[data-k=${k}]`);
 let ps=[],t0=performance.now(),start=0,end=0,speed=1,sam=[180,120],lastN=-1;
 const load=()=>{if(mode.live){sync();const R=st.r[rid],now=Date.now(),cur=Math.floor(now/SAM.TICK)*SAM.TICK,tk=R.cur?[...R.cur.ticks]:[],x=SAM.tickCalc(st,rid,cur);if(x&&!x.closed)tk.push([cur,x.served,x.lost,x.P]);ps=schedule(rid,tk);start=tk.length?tk[0][0]:now}
  else{const s=mode.replay;ps=schedule(rid,s.ticks);start=s.start;end=s.end;speed=mode.speed}};
 load();if(mode.live)every(load,2e4);
 badge.innerHTML=mode.live?`<i class="w-dot"></i>Live`:`Replay ×${speed}`;el.querySelector(".w-hud").classList.toggle("live",!!mode.live);
 const frame=now=>{const simT=mode.live?Date.now():start+(now-t0)*speed;
  if(!mode.live&&simT>end+6e5){over.hidden=false;over.innerHTML=`<div><b>Service over</b><p>${mode.replay.covers} guests, ${m0(mode.replay.rev)} in takings.</p><button class="w-btn small" data-again>Watch again</button></div>`;over.querySelector("[data-again]").onclick=()=>{over.hidden=true;t0=performance.now();lastN=-1;raf=requestAnimationFrame(frame)};return}
  clk.textContent=SAM.clock(SAM.syd(Math.min(simT,mode.live?simT:end)));let h="",seated=[],g=0,w=0,r=0,arrived=[];
  for(const p of ps){if(p.a>simT)break;arrived.push(p);if(p.walk){w+=p.n;const age=(simT-p.a)/speed;if(age<5e3){const f=age/5e3;for(let k=0;k<p.n;k++)h+=guest(door[0]-10-k*9-f*18,door[1]+8+k*3,p.a%7+k)+(k==0?`<text x="${door[0]-16}" y="${door[1]-4}" font-size="11" fill="#e2664e" font-family="Cinzel,serif" font-weight="700">✕</text>`:"")}continue}
   g+=p.n;r+=p.bill;if(simT<p.out){const[x,y]=T[p.tb],S=SEAT[rid];seated.push(p);const age=(simT-p.a)/speed;
    for(let k=0;k<Math.min(p.n,6);k++){const[dx,dy]=S[k];const f=Math.min(1,age/2500);const gx=door[0]+(x+dx-door[0])*f,gy=door[1]+(y+dy-door[1])*f;h+=guest(gx,gy,p.a%11+k)}
    if(age>4e3&&rid=="pizza")h+=`<circle cx="${x}" cy="${y}" r="6" fill="#f6d27a" stroke="#a8502e"/>`;else if(age>4e3)h+=`<circle cx="${x+6}" cy="${y}" r="3.5" fill="#fff" stroke="#c9b892"/>`}}
  const last=seated[seated.length-1];if(last){const[x,y]=T[last.tb];sam[0]+=(x+24-sam[0])*.04;sam[1]+=(y-14-sam[1])*.04}
  h+=samMini(sam[0],sam[1],Math.sin(now/180)*.8);dyn.innerHTML=h;
  tal("g").textContent=g;tal("w").textContent=w;tal("r").textContent=m0(r);
  if(arrived.length!==lastN){lastN=arrived.length;tick.innerHTML=arrived.slice(-5).reverse().map(p=>p.walk?`<li class="bad"><time>${SAM.clock(SAM.syd(p.a))}</time>${p.n} ${p.n>1?"people":"person"} left. No table free, or too few staff to serve them.</li>`:`<li><time>${SAM.clock(SAM.syd(p.a))}</time>Table ${p.tb+1} · ${p.n} ${p.n>1?"guests":"guest"} · ${esc(p.items.slice(0,2).join(", "))}<b>${m0(p.bill)}</b></li>`).join("")||`<li class="mute">Waiting for the first guests…</li>`}
  raf=requestAnimationFrame(frame)};
 raf=requestAnimationFrame(frame)}

/* ---------- shared bits ---------- */
const head=(back,backL,title,sub,extra="")=>`<header class="w-head pad"><a class="w-back" href="${back}">${ic("back")}${backL}</a><h1>${title}</h1>${sub?`<p>${sub}</p>`:""}${extra}</header>`;
function stepper(id,label,val,min,max,hint=""){return`<div class="w-step" data-id="${id}"><div><b>${label}</b>${hint?`<span>${hint}</span>`:""}</div><div class="w-stepc"><button aria-label="Fewer" data-d="-1">−</button><output>${val}</output><button aria-label="More" data-d="1">+</button></div></div>`}
function bindStep(el,id,min,max,cb){const w=el.querySelector(`.w-step[data-id="${id}"]`),o=w.querySelector("output");w.querySelectorAll("button").forEach(b=>b.onclick=()=>{const v=Math.max(min,Math.min(max,+o.textContent+ +b.dataset.d));o.textContent=v;cb(v)})}
function slider(id,label,min,max,step,val,fmt){return`<div class="w-sl"><label for="ws-${id}"><span>${label}</span><output id="wo-${id}">${fmt(val)}</output></label><input type="range" id="ws-${id}" min="${min}" max="${max}" step="${step}" value="${val}" style="--p:${(val-min)/(max-min)*100}%"></div>`}
function bindSl(el,id,fmt,cb){const i=el.querySelector("#ws-"+id),o=el.querySelector("#wo-"+id);i.oninput=()=>{const v=+i.value;i.style.setProperty("--p",(v-i.min)/(i.max-i.min)*100+"%");o.textContent=fmt(v);cb(v)}}
const seg=(name,opts,val)=>`<div class="w-seg" data-n="${name}">${opts.map(([v,l])=>`<button data-v="${v}" class="${v==val?"on":""}">${l}</button>`).join("")}</div>`;
function bindSeg(el,name,cb){const w=el.querySelector(`.w-seg[data-n="${name}"]`);w.querySelectorAll("button").forEach(b=>b.onclick=()=>{w.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));cb(b.dataset.v)})}
function bars(data,{h=120,fmt=m0}={}){const mx=Math.max(1,...data.map(d=>Math.abs(d.v))),neg=data.some(d=>d.v<0),W=Math.max(300,data.length*44),bw=W/data.length,base=neg?h*.62:h-18;
 return`<svg class="w-bars" viewBox="0 0 ${W} ${h+16}" role="img" aria-label="${esc(data.map(d=>d.l+" "+fmt(d.v)).join(", "))}"><path d="M0 ${base}H${W}" stroke="currentColor" opacity=".3"/>${data.map((d,i)=>{const bh=Math.abs(d.v)/mx*(neg?base-14:base-14),x=i*bw+bw*.18,y=d.v>=0?base-bh:base;
  return`<rect x="${x}" y="${y}" width="${bw*.64}" height="${Math.max(1,bh)}" rx="3" fill="${d.c||(d.v>=0?"var(--w-basil)":"var(--w-tom)")}"/><text x="${x+bw*.32}" y="${d.v>=0?y-4:y+bh+12}" text-anchor="middle" font-size="11">${fmt(d.v)}</text><text x="${x+bw*.32}" y="${h+12}" text-anchor="middle" font-size="11" opacity=".75">${esc(d.l)}</text>`}).join("")}</svg>`}
function download(name,data,type){const b=new Blob([data],{type}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const lastWeek=()=>st.weeks[0];

/* ---------- #play: the Sim Hub ---------- */
/* Blake at the bar: Gemini's 4.5 s loop (art/staff/clips/), muted, over his portrait. Skipped under reduced motion, so the still stays. */
function blakeClip(){try{if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return""}catch(e){}
 return`<video class="lx-clip" src="art/staff/clips/blake-bar-loop.mp4" poster="art/staff/clips/blake-bar-loop.webp" autoplay muted loop playsinline preload="auto" disablepictureinpicture aria-hidden="true" tabindex="-1" onerror="this.remove()"></video>`}
function hub(){const v=V(),open=RIDS.filter(r=>SAM.status(st,r).open).length;
 const soon=[["farm","Kurrajong farm","Scarcity and the PPF: wheat or sheep on the same paddocks. Droughts as supply shocks. Being a price taker."],
  ["vine","The vineyard","Time and patience: ageing wine is an investment. Cellar door v export prices. Standing out from other wineries."],
  ["mine","The mine","Diminishing returns as the pit gets deeper. Fixed v variable costs. World price shocks, dust and carbon: externalities."],
  ["prop","Property developer","Housing supply and demand, zoning as a limit on supply, rent control, and how interest rates bite."],
  ["oz","Australia map","A 3D map for macro: move the cash rate or spend on a stimulus and watch the states react."]];
 v.innerHTML=`<div class="w-page lx-hub"><header class="lx-hero"><img src="art/staff/web/blake-hero.webp" alt="" width="720" height="900" decoding="async" fetchpriority="high">${blakeClip()}
 <a class="w-back" href="https://woeman.github.io/margin/">${ic("back")}Margin</a>
 <span class="lx-kick">Sim Hub · Restaurant sim</span><h1>Mise</h1>
 <p>Two Italian restaurants in Sydney. You and Frank own them. Watch a service, read the books, and learn what moves the numbers.</p>
 <span class="lx-who">Blake, your operations manager, runs the floor.</span>
 <span class="lx-open">${open?`<i class="w-dot"></i>${open} open now`:"Trading on Sydney time"}</span>
 <a class="w-btn" href="#sam">Open the restaurants ${ic("go")}</a></header>
 <div class="pad"><h3 class="lx-h">Coming next</h3><ol class="lx-soon">${soon.map(([k,t,d],i)=>`<li><span>${String(i+1).padStart(2,"0")}</span><div><b>${t}</b><p>${d}</p></div></li>`).join("")}</ol>
 <p class="w-foot">Every business in the Sim Hub uses made-up numbers for teaching. None of them are real firms.</p></div></div>`}

/* ---------- #sam: Blake's home ---------- */
function home(){const v=V(),now=Date.now(),sp=SAM.syd(now),ev=SAM.EV[SAM.dayEvent(sp.ymd)],w=lastWeek(),a=ctx.away;
 const hr=sp.h,greet=hr<12?"Buongiorno":hr<17?"Buon pomeriggio":"Buonasera";
 let say;if(ctx.first)say=`${greet}! I'm Blake. I run both restaurants for you and Frank. We've been trading since Monday, so the books already have a few nights in them.`;
 else if(a&&a.services)say=`${greet}! While you were away we ran ${a.services} ${a.services>1?"services":"service"} and served ${n0(a.covers)} guests.${a.weeks?` I closed the books on ${a.weeks>1?a.weeks+" Mondays":"Monday"} too.`:""}`;
 else if(sp.dow===1)say=`It's Monday, so both restaurants are closed. I'm banking the takings and closing the books for the week.`;
 else say=RIDS.some(r=>SAM.status(st,r).open)?`${greet}! We're in service right now. Come and watch.`:`${greet}! Doors open at 5. Tonight: ${ev.t.toLowerCase()}.`;
 const draw=st.bal["Drawings: You"]||0,lessons=Object.keys(st.lessons).length,dl=SAM.daily(now),ds=st.daily[dl.ymd];
 const card=rid=>{const c=REST[rid],R=st.r[rid],s=SAM.status(st,rid,now),h=R.hist[0];
  return`<a class="w-rest ${rid}" href="#sam-${rid}"><div class="w-rtop"><div><span class="w-kicker">${c.kind} · ${c.seats} seats</span><h3>${c.name}</h3></div>${stars(R.rep)}</div><span class="w-pill ${s.open?"on":""}">${s.open?'<i class="w-dot"></i>':""}${s.label}</span>${h?`<div class="w-mini"><div><span>Last service</span><b>${n0(h.covers)} guests</b></div><div><span>Takings</span><b>${m0(h.rev)}</b></div><div><span>Tips for staff</span><b>${m0(h.tips||0)}</b></div></div>`:""}<span class="w-go">${s.open?"Watch live":"Open"} ${ic("go")}</span></a>`};
 v.innerHTML=`<div class="w-page"><header class="w-head w-samhead pad"><a class="w-back" href="#sam-more">${ic("back")}Mise</a><div class="w-samrow">${samFace(sp.dow===1?"think":"happy")}<div class="w-bubble">${esc(say)}</div></div></header>
 <div class="pad">
 ${a&&a.services?`<div class="w-card w-away"><h4>While you were away</h4><div class="w-mini"><div><span>Services</span><b>${a.services}</b></div><div><span>Guests</span><b>${n0(a.covers)}</b></div><div><span>Takings</span><b>${m0(a.rev)}</b></div></div>${a.lost?`<p class="small">${n0(a.lost)} people walked out because there was no table or not enough staff.</p>`:""}</div>`:""}
 <div class="w-event"><span class="w-kicker">Tonight in Sydney</span><b>${sp.dow===1?"Monday: closed for books day":esc(ev.t)}</b><p>${sp.dow===1?"Blake banks both tills into the one account, pays the staff, the supplier and the owners, and writes the weekly summary.":esc(ev.d)}</p></div>
 ${card("fine")}${card("pizza")}
 <section class="w-card w-week"><div class="w-sech"><h4>Monday report</h4><a href="#sam-books-week" class="w-link">Full summary</a></div>
 ${w?`<p class="small mute">Week of ${w.from} to ${w.to}</p><div class="w-mini three"><div><span>Il Margine</span><b class="${w.r.fine.net<0?"neg":""}">${m0(w.r.fine.net)}</b></div><div><span>Pronto</span><b class="${w.r.pizza.net<0?"neg":""}">${m0(w.r.pizza.net)}</b></div><div><span>Group profit</span><b class="${w.net<0?"neg":""}">${m0(w.net)}</b></div></div><p class="small">Group profit is after Blake's salary (${m0(w.ho)} a week). You and Frank then drew ${m0(w.draw)} between you.</p>`:`<p class="small">Blake writes the first weekly summary next Monday. Until then, open the books to see each night as it's posted.</p>`}</section>
 <section class="w-card w-own"><h4>Your share</h4><p class="small w-frank"><img class="w-fface" src="art/staff/web/frank.webp" alt="" width="48" height="48" loading="lazy">You and Frank own half each. Blake pays you both about ${m0(SAM.OWNER_DRAW)} a year as drawings. Drawings aren't a wage, so they never show up in the profit and loss.</p><div class="w-mini"><div><span>You've drawn</span><b>${m0(draw)}</b></div><div><span>Profit so far</span><b>${m0(SAM.totalProfit(st))}</b></div><div><span>Cash at bank</span><b>${m0(st.bal["Cash at bank"]||0)}</b></div></div></section>
 <h3 class="w-h3">Play and learn</h3>
 <div class="w-modes"><a href="#sam-learn" class="w-mode">${ic("grad")}<b>Learn</b><span>${lessons}/${SAMM.LESSONS.length} lessons</span></a><a href="#sam-daily" class="w-mode">${ic("dice")}<b>Daily Special</b><span>${ds?`Today: ${ds.best}/100`:`Puzzle #${dl.num}`}</span></a><a href="#sam-room" class="w-mode">${ic("eye")}<b>Read the Room</b><span>${st.best.room?`Best ${m0(st.best.room)}`:"45-second game"}</span></a><a href="#sam-books" class="w-mode">${ic("book")}<b>The books</b><span>Journal, Excel, Xero</span></a></div>
 ${badges()}
 <p class="w-foot">The restaurants trade on Sydney time, Tuesday to Sunday from 5 pm. Monday is books day. All figures are made up for the game. <button class="w-linkbtn" id="wreset">Start over</button></p></div></div>`;
 ctx.away=null;ctx.first=false;
 v.querySelector("#wreset").onclick=()=>{if(confirm("Start Blake's restaurants again from scratch? This wipes the books and your scores.")){SAM.reset();st=null;sync();home()}}}
function badges(){const B=[["books","Opened the books"],["xlsx","Downloaded the spreadsheet"],["xero","Made a Xero file"],["watch","Watched a service"],["daily90","Scored 90+ on a Daily Special"],["room","Played Read the Room"],["lessons","Finished every lesson"],["shut","Closed for a night"]];
 return`<div class="w-badges">${B.map(([k,l])=>`<span class="w-bdg ${st.flags[k]?"on":""}" title="${l}">${st.flags[k]?"★":"☆"} ${l}</span>`).join("")}</div>`}

/* ---------- #sam-fine and #sam-pizza: a restaurant ---------- */
function rest(rid){const v=V(),c=REST[rid],R=st.r[rid],set=R.set,now=Date.now(),sp=SAM.syd(now),s=SAM.status(st,rid,now),h=R.hist[0];
 const nights=st.days.filter(d=>d[rid].open).slice(-7);
 const nx=SAM.nextOpen(st,rid,now),fdow=s.open?sp.dow:nx?nx.sp.dow:5,fymd=s.open?sp.ymd:nx?nx.sp.ymd:sp.ymd,fev=SAM.dayEvent(fymd);
 const posted=h?st.journal.filter(e=>e.r===rid&&e.t===h.end):[];
 v.innerHTML=`<div class="w-page">${head("#sam","Blake's",c.name,`${c.kind} · ${c.seats} seats · ${stars(R.rep)}`,`<span class="w-pill ${s.open?"on":""}">${s.open?'<i class="w-dot"></i>':""}${s.label}</span>`)}
 <div class="pad">
 <div class="w-seg w-modeseg" id="wm">${s.open?'<button data-m="live" class="on">Live</button>':""}${h?`<button data-m="300" class="${s.open?"":"on"}">Replay last night</button><button data-m="60">Slow replay</button>`:""}</div>
 <div id="wst"></div>
 ${h?`<section class="w-card"><div class="w-sech"><h4>Last service · ${SAM.DAYN[SAM.syd(h.start).dow]}</h4></div><div class="w-mini three"><div><span>Guests</span><b>${h.covers}</b></div><div><span>Walked out</span><b>${h.lost}</b></div><div><span>Average bill</span><b>${m0(h.covers?h.rev/h.covers:0)}</b></div><div><span>Takings</span><b>${m0(h.rev)}</b></div><div><span>Food used</span><b>${m0(h.food)}</b></div><div><span>Casual wages</span><b>${m0(h.wages)}</b></div></div>
  <p class="small">The night added <b>${m0(h.rev-h.food-h.wages)}</b> towards the rent, lease and salaries. Economists call that its contribution.</p>
  <details class="w-det"><summary>How Blake recorded it (${posted.length} journal entries)</summary>${posted.map(jEntry).join("")}<a class="w-link" href="#sam-books">Open the books</a></details></section>`:""}
 <section class="w-card"><h4>The last ${nights.length} nights</h4><p class="small mute">What each night added after food and casual wages.</p>${nights.length?bars(nights.map(d=>({l:SAM.DOW[d.dow],v:d[rid].rev-d[rid].food-d[rid].wages}))):"<p>No nights yet.</p>"}</section>
 <section class="w-card"><div class="w-sech"><h4>Ask Blake to change something</h4></div><p class="small">Blake runs it all on his own. You don't have to touch a thing. But you're an owner, so you can ask. Changes start from the next quarter hour.</p>
  <div id="wfc" class="w-fc"></div>
  ${slider("p","Average bill per guest",c.price.min,c.price.max,c.price.step,set.price,m0)}<p class="w-hint">${esc(c.sens)}</p>
  ${slider("e","Early-bird discount (seated before 6:30 pm)",0,40,5,set.early,x=>x?x+"% off":"None")}<p class="w-hint">Early diners are more price-sensitive. Charging them less is price discrimination.</p>
  ${stepper("busy","Casual staff, Fri and Sat",set.busy,c.casual.min,c.casual.max,`plus the head chef and manager · ${m0(c.casual.rate)}/hour`)}
  ${stepper("quiet","Casual staff, other nights",set.quiet,c.casual.min,c.casual.max,"Too few and guests walk out")}
  <div class="w-row"><b>Ingredients</b>${seg("q",[["std","Standard"],["prem","Premium"]],set.qual)}</div><p class="w-hint">Premium costs ${m0(c.food.prem)} a plate instead of ${m0(c.food.std)}. Guests notice, and the reviews go up.</p>
  ${s.open||nx?`<div class="w-row"><b>Close ${s.open?"tonight":SAM.DAYN[fdow]}</b><button class="w-toggle ${set.shut.includes(fymd)?"on":""}" id="wshut" aria-pressed="${set.shut.includes(fymd)}"><i></i></button></div><p class="w-hint">Rent, lease and salaries are paid anyway. Close only if the night won't cover its food and casual wages.</p>`:""}
  <button class="w-btn ghost full" id="wdef">Back to Blake's usual settings</button></section>
 <section class="w-card"><h4>The team</h4><div class="w-mini three"><div><span>Kitchen (BOH)</span><b>${c.team.boh}</b></div><div><span>Floor (FOH)</span><b>${c.team.foh}</b></div><div><span>Rent a week</span><b>${m0(c.rent)}</b></div></div><p class="small">Head chef ${m0(c.head.chef)} a year and manager ${m0(c.head.mgr)} a year, both on salary. Everyone else is casual and paid by the hour. Blake, the operations manager for both restaurants, is on ${m0(SAM.SAM_PAY)}. Pay rates in the game are made up. Real casual rates come from the Restaurant Industry Award: look up the current Pay Guide on the Fair Work Ombudsman's website.</p></section>
 <section class="w-card"><h4>On the menu</h4><ul class="w-menu">${c.menu.map(m=>`<li><span>${esc(m[0])}</span><b>${m0(m[1])}</b></li>`).join("")}</ul><p class="small mute">Designing the menu yourself is coming as an optional deep dive.</p></section>
 </div></div>`;
 const box=v.querySelector("#wst"),pick=m=>{if(m=="live"){stage(box,rid,{live:true});flag("watch")}else if(h){stage(box,rid,{replay:h,speed:+m});flag("watch")}else box.innerHTML=`<div class="w-scene empty"><svg viewBox="0 0 360 240" aria-hidden="true">${sceneStatic(rid)}</svg><div class="w-over"><div><b>${esc(s.label)}</b><p>Come back during service to watch it live.</p></div></div></div>`};
 const wm=v.querySelector("#wm");wm.querySelectorAll("button").forEach(b=>b.onclick=()=>{wm.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));pick(b.dataset.m)});
 pick(s.open?"live":h?"300":null);
 const fc=()=>{const o={P:set.price,early:set.early,S:SAM.staffOn(rid,set,fdow),dow:fdow,rep:R.rep,q:set.qual,ev:fev},x=SAM.service(rid,o),shut=set.shut.includes(fymd);
  v.querySelector("#wfc").innerHTML=`<span class="w-kicker">Blake's forecast for ${s.open?"tonight":SAM.DAYN[fdow]} · ${esc(SAM.EV[fev].t.toLowerCase())}</span>${shut?`<p><b>Closed.</b> No takings, no food, no casual wages. The fixed costs are still paid.</p>`:`<div class="w-mini three"><div><span>Guests</span><b>${n0(x.covers)}</b></div><div><span>Walk-outs</span><b>${n0(x.lost)}</b></div><div><span>Contribution</span><b class="${x.profit<0?"neg":""}">${m0(x.profit)}</b></div></div>`}`};
 const ch=()=>{sync();save();fc()};
 bindSl(v,"p",m0,x=>{set.price=x;ch()});bindSl(v,"e",x=>x?x+"% off":"None",x=>{set.early=x;ch()});
 bindStep(v,"busy",c.casual.min,c.casual.max,x=>{set.busy=x;ch()});bindStep(v,"quiet",c.casual.min,c.casual.max,x=>{set.quiet=x;ch()});bindSeg(v,"q",x=>{set.qual=x;ch()});
 const sh=v.querySelector("#wshut");if(sh)sh.onclick=()=>{const on=!set.shut.includes(fymd);set.shut=on?[...set.shut,fymd]:set.shut.filter(y=>y!==fymd);sh.classList.toggle("on",on);sh.setAttribute("aria-pressed",on);if(on)flag("shut");ch()};
 v.querySelector("#wdef").onclick=()=>{Object.assign(set,{price:c.price.def,early:0,busy:c.casual.busy,quiet:c.casual.quiet,qual:"std"});save();rest(rid)};fc()}

/* ---------- the books ---------- */
function jEntry(e){return`<div class="w-je"><div class="w-jh"><span>#${e.n} · ${e.ymd.slice(5).split("-").reverse().join("/")} ${e.time}</span>${e.r?`<span class="w-tag ${e.r}">${esc(SAM.RNAME(e.r))}</span>`:""}</div><table><tbody>${e.lines.map(([a,dr,cr])=>`<tr class="${cr?"cr":""}"><td>${cr?"To ":""}${esc(a)}</td><td>${dr?m2(dr):""}</td><td>${cr?m2(cr):""}</td></tr>`).join("")}</tbody></table><p class="w-narr">${esc(e.desc)}</p></div>`}
const BT=[["journal","Journal"],["week","Weekly"],["nights","Nights"],["tb","Trial balance"],["xl","Excel"],["xero","Xero"]];
function books(tab="journal"){flag("books");const v=V();
 v.innerHTML=`<div class="w-page">${head("#sam","Blake's","The books","Every service is recorded here the moment it ends.")}<nav class="w-tabs pad" aria-label="Books">${BT.map(([k,l])=>`<a href="#sam-books-${k}" class="${k==tab?"on":""}">${l}</a>`).join("")}</nav><div class="pad" id="wb"></div></div>`;
 const el=v.querySelector("#wb");({journal:bJournal,week:bWeek,nights:bNights,tb:bTB,xl:bXL,xero:bXero})[tab](el);
 const on=v.querySelector(".w-tabs .on");if(on)on.scrollIntoView({inline:"center",block:"nearest"})}
function bJournal(el){let n=40;const draw=()=>{const list=st.journal.slice(-n).reverse();let last="";
 el.innerHTML=`<details class="w-card w-explain"><summary>How to read a journal entry</summary><p>Every entry has two sides that always add up to the same amount. <b>Debits</b> (left column) are listed first. <b>Credits</b> (right column) are indented and start with "To".</p><p>Assets, expenses and drawings go up with a debit. Liabilities, capital and revenue go up with a credit. So when guests pay, cash goes up (debit) and sales revenue goes up (credit).</p><p>Takings sit in each restaurant's own "takings to bank" account until Monday, when Blake banks them into the one business account. That is where the two restaurants come together.</p></details>
 ${list.map(e=>{const d=e.ymd!==last?(last=e.ymd,`<h4 class="w-day">${SAM.DAYN[SAM.syd(e.t).dow]} ${e.ymd.split("-").reverse().join("/")}</h4>`):"";return d+jEntry(e)}).join("")}
 ${st.journal.length>n?`<button class="w-btn ghost full" id="wmore">Show older entries</button>`:""}`;const m=el.querySelector("#wmore");if(m)m.onclick=()=>{n+=60;draw()}};draw()}
function plTable(rows,cols){return`<div class="w-scroll"><table class="w-tbl"><thead><tr><th></th>${cols.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map(([l,vals,cls])=>`<tr class="${cls||""}"><th>${l}</th>${vals.map(x=>`<td class="${x<0?"neg":""}">${x==null?"":typeof x=="number"?m0(x):x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
function bWeek(el){if(!st.weeks.length){const from=st.wk.start,p=RIDS.map(r=>SAM.pl(st,{from,rid:r}));
  el.innerHTML=`<div class="w-card"><h4>This week so far</h4><p class="small">Blake closes the week next Monday. Here's the running total from the nights already posted.</p>${plTable([["Guests",p.map(x=>n0(x.covers)).concat(n0(p[0].covers+p[1].covers))],["Sales revenue",[p[0].rev,p[1].rev,p[0].rev+p[1].rev]],["Cost of food sold",[-p[0].food,-p[1].food,-p[0].food-p[1].food]],["Gross profit",[p[0].gross,p[1].gross,p[0].gross+p[1].gross],"tot"],["Casual wages",[-p[0].wages,-p[1].wages,-p[0].wages-p[1].wages]],["Contribution",[p[0].contrib,p[1].contrib,p[0].contrib+p[1].contrib],"tot"]],["Il Margine","Pronto","Both"])}</div>`;return}
 el.innerHTML=st.weeks.map((w,i)=>{const f=w.r.fine,p=w.r.pizza,s=(k)=>[f[k],p[k],0,f[k]+p[k]];const gp=x=>x.rev-x.food;
  return`<section class="w-card"><h4>${i?"":"Latest · "}${w.from.split("-").reverse().join("/")} to ${w.to.split("-").reverse().join("/")}</h4>${plTable([["Guests",[n0(f.covers),n0(p.covers),"",n0(f.covers+p.covers)]],["Sales revenue",s("rev")],["Cost of food sold",[-f.food,-p.food,0,-f.food-p.food]],["Gross profit",[gp(f),gp(p),0,gp(f)+gp(p)],"tot"],["Casual wages",[-f.wages,-p.wages,0,-f.wages-p.wages]],["Salaries",[-f.sal,-p.sal,-w.ho,-f.sal-p.sal-w.ho]],["Rent",[-f.rent,-p.rent,0,-f.rent-p.rent]],["Lease and utilities",[-f.lease,-p.lease,0,-f.lease-p.lease]],["Net profit",[f.net,p.net,-w.ho,w.net],"tot"],["Owners' drawings",["","","",-w.draw]],["Kept in the business",["","","",w.net-w.draw],"tot"]],["Il Margine","Pronto","Head office","Group"])}
  ${i==0?`<p class="small">Each restaurant reports on its own. Head office is Blake's salary, which belongs to neither. Added together, that's the <b>consolidated</b> result for the group. Drawings come after profit: they're you and Frank taking money out, not a cost of running the business.</p>`:""}</section>`}).join("")}
function bNights(el){const rows=[];for(const d of[...st.days].reverse())for(const rid of RIDS){const x=d[rid];if(x.open)rows.push(`<tr><th>${SAM.DOW[d.dow]} ${d.ymd.slice(8)}/${d.ymd.slice(5,7)}</th><td><span class="w-tag ${rid}">${rid=="fine"?"Margine":"Pronto"}</span></td><td>${x.covers}</td><td>${x.lost}</td><td>${m0(x.rev)}</td><td>${m0(x.food)}</td><td>${m0(x.wages)}</td><td>${m0(x.tips||0)}</td></tr>`)}
 el.innerHTML=`<div class="w-card"><h4>Night by night</h4><p class="small">Tips are kept separate. They belong to the staff, so they're never counted as Blake's sales.</p><div class="w-scroll"><table class="w-tbl"><thead><tr><th>Night</th><th></th><th>Guests</th><th>Left</th><th>Sales</th><th>Food</th><th>Casuals</th><th>Tips</th></tr></thead><tbody>${rows.join("")||"<tr><td colspan=8>No nights yet.</td></tr>"}</tbody></table></div></div>`}
function bTB(el){const T=SAM.tb(st),g=a=>st.bal[a]||0,assets=T.rows.filter(r=>r.ty=="Asset").reduce((a,r)=>a+r.dr-r.cr,0),liab=T.rows.filter(r=>r.ty=="Liability").reduce((a,r)=>a+r.cr-r.dr,0),profit=SAM.totalProfit(st),cap=-g("Owner's capital: You")-g("Owner's capital: Frank"),draw=g("Drawings: You")+g("Drawings: Frank");
 el.innerHTML=`<div class="w-card"><h4>Trial balance</h4><p class="small">Every account and its balance today. If total debits equal total credits, the double entry has been kept.</p><div class="w-scroll"><table class="w-tbl"><thead><tr><th>Code</th><th>Account</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${T.rows.map(r=>`<tr><td>${r.code}</td><th>${esc(r.a)}<small>${r.ty}</small></th><td>${r.dr?m2(r.dr):""}</td><td>${r.cr?m2(r.cr):""}</td></tr>`).join("")}<tr class="tot"><td></td><th>Totals</th><td>${m2(T.dr)}</td><td>${m2(T.cr)}</td></tr></tbody></table></div><p class="w-ok">${Math.abs(T.dr-T.cr)<.01?"✓ The books balance.":"✗ Out of balance"}</p></div>
 <div class="w-card"><h4>The accounting equation</h4><p class="small">What the business owns equals what it owes plus what belongs to the owners.</p><div class="w-eq"><div><span>Assets</span><b>${m0(assets)}</b></div><i>=</i><div><span>Liabilities</span><b>${m0(liab)}</b></div><i>+</i><div><span>Equity</span><b>${m0(cap-draw+profit)}</b></div></div><p class="small">Equity is the owners' capital (${m0(cap)}), plus profit so far (${m0(profit)}), less what you and Frank have drawn (${m0(draw)}).</p></div>`}
function bXL(el){const sh=SAM.workbookSheets(st),P=sh[2][1],rows=[P[0],...P.slice(1,-3).slice(-8)];
 el.innerHTML=`<div class="w-card"><h4>Blake's spreadsheet</h4><p class="small">An Excel workbook that fills itself in after every service: the journal, nightly sales, the weekly summary and the trial balance. Profit columns are real formulas. Tap a cell below to see it.</p>
 <div class="w-xl"><div class="w-fx"><b id="wxr">A1</b><span id="wxf">Date</span></div><div class="w-scroll"><table><thead><tr><th></th>${rows[0].map((_,i)=>`<th>${String.fromCharCode(65+i)}</th>`).join("")}</tr></thead><tbody>${rows.map((r,ri)=>{const rn=ri==0?1:P.length-3-(rows.length-1)+ri;return`<tr><th>${rn}</th>${r.map((x,ci)=>{const o=typeof x=="object"&&x?x:{v:x},val=o.f&&o.v==null?"":o.v==null?"":typeof o.v=="number"?(ci>=6&&ci!=4&&ci!=5?nf(o.v,2):o.v):o.v;return`<td data-r="${String.fromCharCode(65+ci)}${rn}" data-f="${esc(o.f?"="+o.f:String(val))}" class="${ri==0?"h":typeof o.v=="number"?"":"s"}">${esc(val)}</td>`}).join("")}</tr>`}).join("")}</tbody></table></div><div class="w-sheets"><span>Read me</span><span>Journal</span><span class="on">Nightly sales</span><span>Weekly summary</span><span>Trial balance</span></div></div>
 <button class="w-btn full" id="wdx">${ic("down")} Download Blake's books (.xlsx)</button><p class="small mute">Opens in Excel, Numbers or Google Sheets. Download it again after the next service and the new rows will be there.</p></div>`;
 el.querySelectorAll(".w-xl td").forEach(td=>td.onclick=()=>{el.querySelectorAll(".w-xl td.sel").forEach(x=>x.classList.remove("sel"));td.classList.add("sel");el.querySelector("#wxr").textContent=td.dataset.r;el.querySelector("#wxf").textContent=td.dataset.f});
 el.querySelector("#wdx").onclick=()=>{download(`Blakes-books-${SAM.syd(Date.now()).ymd}.xlsx`,SAM.xlsx(st),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");flag("xlsx")}}
function bXero(el){const opts=[["week","Since last Monday"],["month","The last four weeks"],["all","Everything kept"]];let pick="month";
 el.innerHTML=`<div class="w-card"><h4>Put Blake's books into Xero</h4><p class="small">Xero is accounting software that many Australian small businesses use. Margin can't connect to Xero directly, but it can make a file in the layout Xero uses to import manual journals. You then import it into Xero's free practice company.</p>
 ${seg("xp",opts,pick)}<button class="w-btn full" id="wdc">${ic("down")} Download the Xero file (.csv)</button></div>
 <div class="w-card w-guide"><h4>Step by step</h4><ol>
 <li><b>Open the Demo Company.</b> Sign up for a free Xero trial or log in. Xero has a practice organisation called the Demo Company: choose it from the organisation menu at the top left. It's safe to experiment in.</li>
 <li><b>Add Blake's accounts.</b> Go to the chart of accounts and add each account below with its code and type. If the Demo Company already uses a code, pick a free one and change that code in the file too.</li>
 <li><b>Add a tracking category</b> called <i>Restaurant</i> with three options: Il Margine, Trattoria Pronto and Head office. This is how one set of books keeps each restaurant separate.</li>
 <li><b>Check the template.</b> Go to manual journals and choose Import. Xero offers its own template there. Download it and check its column headings match the first row of our file. If Xero has changed them, copy our columns under Xero's headings.</li>
 <li><b>Import the file.</b> Each journal entry becomes a manual journal. Amounts are positive for debits and negative for credits, and the dates are day/month/year. The tax rate is BAS Excluded because the game leaves GST out.</li>
 <li><b>Check and post.</b> Imported journals may arrive as drafts. Open a few, compare them with the Journal tab here, then post them.</li>
 <li><b>Run the reports.</b> Run a Profit and Loss for the whole group (consolidated). Then filter it by the Restaurant tracking category to see each restaurant on its own. The numbers should match the Weekly tab.</li></ol>
 <p class="small mute">Xero changes its menus from time to time. If a step doesn't match, search Xero Central (Xero's help site) for "import manual journals".</p></div>
 <div class="w-card"><h4>Accounts to add</h4><div class="w-scroll"><table class="w-tbl"><thead><tr><th>Code</th><th>Name</th><th>Type</th></tr></thead><tbody>${SAM.ACC.map(([c,a,t])=>`<tr><td>${c}</td><th>${esc(a)}</th><td>${t=="Asset"?(c=="090"?"Bank":"Current asset"):t=="Liability"?"Current liability":t=="Equity"?"Equity":t=="Revenue"?"Revenue":"Expense"}</td></tr>`).join("")}</tbody></table></div><p class="small">When you add <i>Cash at bank</i> in Xero, add it as a bank account. Xero handles bank accounts in a separate place from other accounts.</p></div>`;
 bindSeg(el,"xp",x=>pick=x);
 el.querySelector("#wdc").onclick=()=>{const now=Date.now(),from=pick=="all"?null:pick=="week"?st.wk.start:SAM.syd(now-28*SAM.DAY).ymd;download(`Blakes-books-Xero-${SAM.syd(now).ymd}.csv`,SAM.xeroCsv(st,{from}),"text/csv");flag("xero")}}

/* ---------- router ---------- */
function route(h){stop();sync();document.body.classList.add("warm");let m;
 try{MUSIC.start();MUSIC.mood(h=="sam-karen"||h=="sam-rivals"?"battle":/^sam-(books|learn|daily|room|web)/.test(h)?"office":"prep")}catch(e){}
 if(h=="play")hub();else if(h=="sam"||h=="sam-blake")home();else if(h=="sam-fine"||h=="sam-pizza")rest(h.slice(4));
 else if((m=h.match(/^sam-books(?:-(\w+))?$/)))books(BT.some(b=>b[0]==m[1])?m[1]:"journal");
 else if(!SAMM.route(h)&&!KAREN.route(h)&&!WEBFIX.route(h)&&!CREDIT.route(h)&&!RIVALS.route(h))home()}
return{route,stop,sync,get st(){return st},takeAway:()=>{const a={away:ctx.away,first:ctx.first};ctx.away=null;ctx.first=false;return a},reset:()=>{SAM.reset();st=null;sync()},save,flag,ic,samFace,dinerFace,head,slider,bindSl,stepper,bindStep,seg,bindSeg,bars,m0,m2,n0,stars,jEntry,download,EMB,every,setRaf:f=>{raf=f},plTable}})();
