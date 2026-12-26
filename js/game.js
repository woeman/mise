/* Mise — the phone-first game screens (MUI). Opens on a CCTV camera of the dining room, with the working floor plan one tap away.
   Bottom tabs: Cameras, Floor, Menu, Staff, Decor, More. The top bar switches venue and shows tonight's takings and your net worth.
   Drawn entirely in code (SVG). Reads and changes the same save as the rest of Mise through SAMUI and MISE. */
const MUI=(()=>{
const U=SAMUI,M=MISE,REST=SAM.REST,RIDS=SAM.RIDS,V=()=>document.getElementById("view");
const m0=x=>$$(Math.round(x),0),m2=x=>$$(x,2),n0=x=>Math.round(x).toLocaleString("en-AU");
const kf=x=>Math.abs(x)>=1e6?(x<0?"−":"")+"$"+nf(Math.abs(x)/1e6,2)+"m":Math.abs(x)>=1e4?(x<0?"−":"")+"$"+n0(Math.abs(x)/1e3)+"k":m0(x);
let st=null,tab="cams",cam=0,sel=null,hl=null,talk=null,timers=[],cached=null,welcome=null,arm=null,night="busy",replayFrom=0,camMode=null;
function stop(){timers.forEach(clearInterval);timers=[];document.body.classList.remove("tp-on")}
const every=(f,ms)=>timers.push(setInterval(f,ms));
const save=()=>U.save();
const rid=()=>st.m.venue;
const short=r=>r=="fine"?"Il Margine":"Pronto";

/* ---------- which moment the screens show: live service; when closed the cameras show the room now (last night's replay is a tap away)
   and the floor plan replays last night at speed ---------- */
const SPEED=120;
function moment(r){const R=st.r[r],now=Date.now(),s=SAM.status(st,r,now);
 if(R.cur&&s.open)return{live:true,svc:R.cur,vt:now,s};
 const h=R.hist[0];if(h&&(camMode==="replay"||(tab!="cams"&&tab!="title"))){if(!replayFrom)replayFrom=now;const len=h.end-h.start,vt=h.start+((now-replayFrom)*SPEED)%len;return{live:false,replay:true,svc:h,vt,s}}
 return{live:false,svc:null,vt:now,s}}
// the day behind the cameras: prep (from three hours before opening), the staff meal (the last half hour), service, closing up (an hour after), closed
function lightOf(mo,r=rid()){if(mo.live||mo.replay)return"service";const now=Date.now(),n=SAM.nextOpen(st,r),h=st.r[r].hist[0];
 if(n&&n.t-now<30*6e4)return"meal";if(n&&n.t-now<3*36e5)return"prep";if(h&&now-h.end<36e5&&now>=h.end)return"close";return"closed"}
const PHASE_LABEL={service:"",prep:"PREP",meal:"STAFF MEAL",close:"CLOSING UP",closed:"CLOSED"};
const roomOf=c=>c[2]||c[0];
// a restaurant with the orca gets a camera on the tank: at Pronto it takes the long table's place, at Il Margine it's one more
const camsOf=r=>{const L=M.CAMS[r];if(!M.unlockOn(st,r,"orca"))return L;return r=="pizza"?L.map(c=>c[0]=="long"?["long","Orca tank"]:c):[L[0],["orca","Orca tank","dining"],...L.slice(1)]};

/* ---------- shell: top bar and bottom tabs ---------- */
const TABS=[["cams","Cameras",'<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 11 5-3v8l-5-3"/>'],["floor","Floor",'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><circle cx="9" cy="9" r="2"/><circle cx="15.5" cy="15.5" r="2"/><rect x="13" y="6.5" width="5" height="4" rx="1"/><rect x="6" y="14" width="5" height="4" rx="1"/>'],
 ["menu","Menu",'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1-3 4-3 8h3"/>'],["staff","Staff",'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>'],
 ["decor","Decor",'<path d="M12 3c-3 3-6 5-6 9a6 6 0 0 0 12 0c0-4-3-6-6-9z"/><path d="M12 21v-7"/>'],["more","More",'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>']];
function topbar(){const r=rid(),R=st.r[r],s=SAM.status(st,r),tonight=R.cur?R.cur.rev:0,last=R.hist[0];
 return`<header class="g-top"><div class="g-row"><a class="g-brand" href="#sam-title" aria-label="Mise: back to the front door"><img src="icons/wordmark.png" alt="" width="98" height="36"></a>${askBtn()}${musicBtn()}<div class="g-ven" role="tablist" aria-label="Venue">${RIDS.slice().reverse().map(x=>`<button role="tab" data-v="${x}" class="${x==r?"on":""}" aria-selected="${x==r}">${REST[x].name}</button>`).join("")}</div></div>
 <div class="g-stats"><div><span>${R.cur?"Tonight":"Last night"}</span><b id="gTon">${m0(R.cur?tonight:last?last.rev:0)}</b></div><div><span>Net worth</span><b id="gNw">${kf(M.netWorth(st))}</b></div><div class="g-stat ${s.open?"on":""}"><i></i>${esc(s.open?"Open now":s.label.replace(/ · .*/,""))}</div></div></header>`}
function tabbar(){return`<nav class="g-tabs" aria-label="Sections">${TABS.map(([k,l,p])=>`<a href="#sam-${k}" class="${k==tab?"on":""}" ${k==tab?'aria-current="page"':""}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg><span>${l}</span></a>`).join("")}</nav>`}
function shell(body){V().innerHTML=`<div class="g-page">${topbar()}<div class="g-body">${body}</div>${tabbar()}</div>`;
 V().querySelectorAll(".g-ven button").forEach(b=>b.onclick=()=>{if(b.dataset.v===rid())return;st.m.venue=b.dataset.v;cam=0;sel=null;hl=null;replayFrom=0;save();show(tab)});bindMusic()}
/* ---------- music: the mood follows how full the room is (js/music.js) ---------- */
let busyMood="";
function roomMood(){const r=rid(),mo=moment(r),h=SAM.syd(Date.now()).h;
 if(!mo.live&&(h>=23||h<6))return"after";                                              // after closing time, even while the cameras replay last night
 if(!mo.svc||(!mo.live&&!mo.replay))return"prep";
 const fl=M.floor(st,r,mo.svc,mo.vt),n=fl.tabs.length||1,full=fl.tabs.filter(x=>x.p).length/n,sp=SAM.syd(mo.vt),c=REST[r],now=sp.h*60+sp.m;
 // a little give at each step so it doesn't flick between tracks
 busyMood=busyMood=="slammed"?(full>=.75?"slammed":full>=.4?"busy":""):busyMood=="busy"?(full>=.85?"slammed":full>=.4?"busy":""):(full>=.85?"slammed":full>=.6?"busy":"");
 if(busyMood)return busyMood;
 if((now>=c.to*60-30||sp.h>=21)&&full<.5)return r=="fine"?"close":"late";             // late, with the room emptying
 if(r=="fine"&&tab=="cams"&&camsOf(r)[cam]&&roomOf(camsOf(r)[cam])=="cellar")return"close"; // the wine cellar on a quiet night
 return sp.h<16?"lunch":r=="fine"?"fine":"calm"}
function setMood(){try{MUSIC.mood(roomMood())}catch(e){}}
const NOTE='<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
function musicBtn(){const o=MUSIC.on();return`<button class="g-mus ${o?"on":""}" id="gMus" aria-pressed="${o}" aria-label="Music ${o?"on":"off"}"><svg viewBox="0 0 24 24" aria-hidden="true">${NOTE}${o?"":'<path d="M3 3l18 18"/>'}</svg></button>`}
const askBtn=()=>window.TOUR?TOUR.askBtn():"";   // Ask Blake (js/tutorial.js), in the top bar and on the title page
function bindMusic(){const b=V().querySelector("#gMus");if(b)b.onclick=()=>{MUSIC.toggle();b.outerHTML=musicBtn();bindMusic();toast(MUSIC.on()?"Music on.":"Music off.")}}
function refreshTop(){const r=rid(),R=st.r[r],a=V().querySelector("#gTon"),b=V().querySelector("#gNw");if(a)a.textContent=m0(R.cur?R.cur.rev:R.hist[0]?R.hist[0].rev:0);if(b)b.textContent=kf(M.netWorth(st))}
const toast=t=>{let el=document.querySelector(".g-toast");if(!el){el=document.createElement("div");el.className="g-toast";el.setAttribute("role","status");document.body.appendChild(el)}el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),2600)};
/* a buy button that needs a second tap, instead of a browser confirm */
function twoTap(btn,label,go){btn.onclick=()=>{if(arm===btn){arm=null;go();return}if(arm&&arm.isConnected){arm.innerHTML=arm.dataset.l;arm.classList.remove("armed")}arm=btn;btn.dataset.l=btn.innerHTML;btn.textContent=label;btn.classList.add("armed")}}

/* ---------- drawing helpers ---------- */

function miniMap(r,camId){const rooms=M.ROOMS[r],cams=camsOf(r),P=M.PLAN[r];
 return`<svg class="g-mm" viewBox="0 0 360 ${P.h}" role="group" aria-label="Map of the venue: tap a room to see its camera">${rooms.map(([id,n,x,y,w,h])=>{const ci=cams.findIndex(c=>c[0]==id);if(id=="long"&&ci>=0)n=cams[ci][1];
  return`<g class="g-mmr${cams[cam]&&roomOf(cams[cam])==id?" on":""}" data-cam="${ci}" role="button" tabindex="0" aria-label="${n}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle">${w<80?n.split(" ").pop():n}</text></g>`}).join("")}</svg>`}
/* ---------- the Cameras tab (home) ---------- */
/* the cameras are the 3D room in js/room3d.js (a module that loads after this file); one canvas is moved into each new camera box.
   It's a heavy file (with three.js behind it), so it loads the first time a camera opens, over a dimmed photo of the room; warm3d()
   fetches the code, and nothing else, while the title page sits idle. Without WebGL the box keeps the photo. */
const ROOM_PHOTO={fine:"art/batch-2/web/il-margine-dining.jpg",pizza:"art/3d/web/pronto-room.jpg"};
const photoHTML=(cls,note)=>`<img class="cc3d-photo${cls}" src="${ROOM_PHOTO[rid()]}" alt=""><span class="cc3d-note">${note}</span>`;
const camStill=()=>{try{return localStorage.getItem("mise-camera")=="still"}catch(e){return false}}; // js/cine3d.js reads the same key
function camPhoto(el,why){el.innerHTML=photoHTML("",why||"This browser can't show the 3D cameras.")}
const unlocksOn=()=>Object.fromEntries(["pizza","fine"].map(r=>[r,{orca:M.unlockOn(st,r,"orca"),moon:M.unlockOn(st,r,"moon")}])); // the orca and the moon, for the 3D rooms
let room3dJob=null,askWatch=null; // askWatch: the table "Watch" was tapped for, passed on once the camera is up
const load3d=()=>room3dJob||(room3dJob=import("./room3d.js").catch(e=>{room3dJob=null;throw e})); // forget a failed load, so the next camera tries again
function mount3d(el,id,venue=rid(),fail=camPhoto){const go=()=>{ROOM3D.setView&&ROOM3D.setView(st.m.view||"harbour");ROOM3D.setUnlocks&&ROOM3D.setUnlocks(unlocksOn());ROOM3D.setVenue(venue);ROOM3D.mount(el);ROOM3D.setCam(id);if(askWatch&&id=="close"){ROOM3D.watch(askWatch);askWatch=null}};
 if(window.ROOM3D){go();return}if(window.ROOM3D_FAILED)return fail(el);
 el.innerHTML=photoHTML(" wait","Connecting to the camera…");
 load3d().then(()=>{if(el.isConnected){el.innerHTML="";go()}},()=>{if(el.isConnected)fail(el,window.ROOM3D_FAILED?"":"The 3D camera didn't load. Try again in a moment.")})}
const T3="https://cdn.jsdelivr.net/npm/three@0.170.0/",T3X=["utils/BufferGeometryUtils","utils/SkeletonUtils","loaders/GLTFLoader","libs/meshopt_decoder.module"];
// every file room3d.js pulls in, so none waits for another to arrive first (the smoke test checks this list)
const ROOM_JS=["room3d","lite3d","light3d","cine3d","people3d","props3d","detail3d","detail-pronto","detail-margine","detail-kitchens","detail-outside","detail-cellar","kitchen-fx","margine-art","street3d","harbour3d","weather3d"];
let warmed=false;
function warm3d(){if(warmed||window.ROOM3D||(navigator.connection&&navigator.connection.saveData))return;warmed=true;
 for(const u of[...ROOM_JS.map(x=>`js/${x}.js`),T3+"build/three.module.js",...T3X.map(x=>`${T3}examples/jsm/${x}.js`)]){const l=document.createElement("link");l.rel="modulepreload";l.href=u;document.head.append(l)}}
// what the sky is doing on a date: rain, a heatwave and a street festival are the same events the books count; other days draw clear, cloud or mist
function skyOf(ymd){const ev=SAM.dayEvent(ymd),n=SAM.h32("sky"+ymd)%20;return{weather:ev=="rain"||ev=="heat"?ev:ev=="fest"||n<12?"clear":n<17?"cloud":"mist",fest:ev=="fest",december:ymd.slice(5,7)=="12"}}
function cams(){const r=rid(),list=camsOf(r);cam=Math.min(cam,list.length-1);const mo=moment(r);
 const R=st.r[r],h=R.hist[0],s=mo.s,away=welcome;welcome=null;
 shell(`${away?awayCard(away):""}
 <div class="g-cols"><div class="g-camwrap">
 <div class="cctv" id="cctv"><div class="cc3d" id="cc3d" role="img" aria-label="Camera ${cam+1}: ${list[cam][1]}, 3D view"></div>
  <div class="cc-ov" aria-hidden="true"><span class="cc-tl">CAM 0${cam+1} · ${list[cam][1].toUpperCase()}</span><span class="cc-tr"><i></i>REC</span><span class="cc-bl" id="ccTime"></span><span class="cc-br" id="ccMode"></span><span class="cc-sub" id="ccSub" aria-live="off"></span></div></div>
 <div class="g-camnav"><button id="camPrev" aria-label="Previous camera">‹</button><div class="g-dots">${list.map((c,i)=>`<button data-i="${i}" class="${i==cam?"on":""}" aria-label="${c[1]}"${i==cam?' aria-current="true"':""}><span>${c[1]}</span></button>`).join("")}</div><button id="camNext" aria-label="Next camera">›</button></div>
 ${!s.open&&h?`<div class="w-seg g-cmode"><button data-m="room" class="${camMode!=="replay"?"on":""}">The room now</button><button data-m="replay" class="${camMode==="replay"?"on":""}">Replay last night</button></div>`:""}</div>
 <div class="g-side"><div class="g-mapbox"><span class="g-h5">The venue · tap a room</span>${miniMap(r,list[cam][0])}</div><div class="pad">${nightCard(r,{...mo,svc:mo.svc||h})}${RIVALS.card(st)}${complaintCard(r,{...mo,svc:mo.svc||h})}${passCard()}${ideasCard()}</div></div></div>`);
 const on=v=>v.querySelector(".g-dots button.on");setTimeout(()=>{const b=on(V());if(b)b.scrollIntoView({block:"nearest",inline:"center"})},0);
 const v=V(),box=v.querySelector("#cc3d"),ct=v.querySelector("#ccTime"),cm=v.querySelector("#ccMode"),sub=v.querySelector("#ccSub");let fl=null,lt=0,light=lightOf(mo),svcKey="",fed3d=null;
 const camId=()=>roomOf(list[cam]);mount3d(box,list[cam][0]);
 const frame=()=>{const mo=moment(r),now=Date.now();if(!fl||now-lt>(mo.live?3000:400)){fl=M.floor(st,r,mo.svc,mo.vt);lt=now;light=lightOf(mo)}
  const heard=overheard(r,camId(),fl,!!(mo.live||mo.replay));talk=heard&&heard.id;window.ROOM3D&&ROOM3D.hear&&ROOM3D.hear(talk);sub.textContent=heard?heard.text:"";sub.classList.toggle("on",!!heard);
  const open=!!(mo.live||mo.replay),ts=fl&&fl.tabs?fl.tabs.filter(x=>x.room!="bar"):[],lvl=ts.length?ts.filter(x=>x.p&&x.stage!="empty"&&x.stage!="reset").length/ts.length:0,key0=open+":"+Math.round(lvl*10);
  const sh=SAM.syd(mo.replay?mo.vt:Date.now()),hr=sh.h+sh.m/60,sky=skyOf(sh.ymd);const key=key0+":"+light+":"+Math.floor(hr*(mo.replay?12:4))+sh.ymd; // a replay shows its own night's hour and weather
  if(key!==svcKey&&window.ROOM3D){svcKey=key;ROOM3D.setService({venue:r,open,level:lvl,phase:light,hour:hr,...sky})}
  if(window.ROOM3D&&ROOM3D.setFloor&&fl&&fl!==fed3d){fed3d=fl;ROOM3D.setFloor(open?fl.tabs:[],open,!!mo.replay)}const sp=SAM.syd(mo.vt),sec=String(new Date(mo.vt).getSeconds()).padStart(2,"0");
  ct.textContent=`${sp.ymd.split("-").reverse().join("/")} ${String(sp.h).padStart(2,"0")}:${String(sp.m).padStart(2,"0")}:${sec}`;cm.textContent=mo.live?"● LIVE":mo.replay?`REPLAY ${SPEED}×`:PHASE_LABEL[light]};
 frame();every(frame,mo.live?250:160);
 const go=i=>{cam=(i+list.length)%list.length;hl=hl&&M.layout(r,st).find(x=>x.id===hl&&x.room===roomOf(list[cam]))?hl:null;cams();setMood()};
 v.querySelector("#camPrev").onclick=()=>go(cam-1);v.querySelector("#camNext").onclick=()=>go(cam+1);v.querySelectorAll(".g-dots button").forEach(b=>b.onclick=()=>go(+b.dataset.i));
 v.querySelectorAll(".g-mmr").forEach(g=>{const f=()=>{const i=+g.dataset.cam;if(i>=0)go(i)};g.onclick=f;g.onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();f()}}});
 const cc=v.querySelector("#cctv");let x0=null;cc.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true});cc.addEventListener("touchend",e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)go(cam+(dx<0?1:-1))});
 v.querySelectorAll(".g-cmode button").forEach(b=>b.onclick=()=>{camMode=b.dataset.m=="replay"?"replay":null;replayFrom=0;cams()});
 bindAway(v);bindIdeas(v);bindComplaint(v)}
/* ---------- the writing bank on the cameras: overheard lines at tables, shouts in the kitchen, one small complaint a night ---------- */
const hasBank=()=>typeof BANK!="undefined";
// what the camera's microphone picks up right now: a line from one occupied table every eight seconds (real time, so replays stay readable)
function overheard(r,camId,fl,live){if(!live||!hasBank()||!fl)return null;const slot=Math.floor(Date.now()/8000),fresh=Date.now()%8000<6500;if(!fresh)return null;
 if(camId=="kitchen"||camId=="oven"){const L=BANK.shouts;return{id:null,text:"“"+L[SAM.h32("sh"+slot)%L.length]+"”"}}
 const G=r=="fine"?BANK.margine:BANK.pronto,sell=()=>({id:null,text:`${r=="fine"?"Sommelier":"Waiter"}: “${G.upsell[SAM.h32("up"+slot)%G.upsell.length]}”`});
 if(G&&(camId=="cellar"||(camId=="bar"&&SAM.h32("ub"+slot)%2)))return sell();
 const on=camId=="close"?window.ROOM3D&&ROOM3D.watching&&ROOM3D.watching():0; // the camera at the tables hears the table it is looking at
 const tabs=fl.tabs.filter(x=>(camId=="close"?x.id===on:x.room==camId)&&x.p&&x.stage!="empty"&&x.stage!="reset");if(!tabs.length)return null;
 const near=window.ROOM3D&&ROOM3D.shot&&ROOM3D.shot(),tb=near&&near.table&&tabs.find(x=>x.id===near.table)||tabs[SAM.h32("ov"+slot+camId)%tabs.length],type=tb.p.type,reg=regularAt(r,tb),kids=type=="family"&&BANK.overheard.kids&&SAM.h32("kd"+slot+tb.id)%2==0,L=kids?BANK.overheard.kids:BANK.overheard[type]||BANK.overheard.regular;
 if(reg)return{id:camId=="bar"?null:tb.id,text:`T${tb.id} · ${reg.name.replace(/ \(.*\)$/,"")}: “${reg.chat[SAM.h32("rc"+slot+tb.id)%reg.chat.length]}”`};
 return{id:camId=="bar"?null:tb.id,text:`T${tb.id} · ${kids?"Kids' table":M.TYPES[type]?M.TYPES[type].n:"Diners"}: “${L[SAM.h32("ol"+slot+tb.id)%L.length]}”`}}
const kbOf=()=>st.m.kb||(st.m.kb={cp:{},won:0,lost:0});
// two days in three the complaint is one of Grok's fuller scenarios (complaints-1.md), costed in money, reputation and morale;
// otherwise a quick one from diners.md. Scenarios tied to one venue (wine pairing, risotto, kids' chips) only show there.
function complaintOf(r,mo){if(!hasBank()||!mo.svc)return null;const key=SAM.syd(mo.svc.start).ymd+r,tabs=M.layout(r,st),t=tabs[SAM.h32("ct"+key)%tabs.length].id,
  S=(BANK.scenarios||[]).filter(s=>!s.at||s.at==r);
 if(S.length&&SAM.h32("cs"+key)%3)return{key,t,s:S[SAM.h32("cp"+key)%S.length]};
 const L=BANK.complaints;return{key,t,c:L[SAM.h32("cp"+key)%L.length]}}
const fx=o=>{const n=(v,w)=>v?`${v>0?"+":"−"}${Math.abs(v)} ${w}`:"";return[o.money?`−$${Math.abs(o.money)}`:"",n(o.rep,"rep"),n(o.morale,"morale")].filter(Boolean).join(" · ")||"No cost"};
function complaintCard(r,mo){const x=complaintOf(r,mo);if(!x||kbOf().cp[x.key]!=null)return"";const when=mo.live?"Just now":"Last night";
 if(x.s)return`<section class="w-card g-cmp" id="gCmp"><div class="g-blake">${U.samFace("worry")}<div><span class="w-kicker">${when} · Table ${x.t} · ${esc((M.TYPES[x.s.type]||{}).n||"")}</span><h4>${esc(x.s.title)}</h4></div></div>
  <p class="g-cmpw">${esc(x.s.what)}</p><p class="small">Blake asks how you'd like it handled.</p><div class="g-cmpo">${x.s.options.map((o,i)=>`<button class="w-btn ghost" data-i="${i}">${esc(o.do)}<small class="g-cmpfx">${fx(o)}</small></button>`).join("")}</div></section>`;
 return`<section class="w-card g-cmp" id="gCmp"><div class="g-blake">${U.samFace("worry")}<div><span class="w-kicker">${when} · Table ${x.t}</span><h4>“${esc(x.c.says)}”</h4></div></div>
  <p class="small">Blake asks how you'd like it handled.</p><div class="g-cmpo">${x.c.options.map((o,i)=>`<button class="w-btn ghost" data-i="${i}">${esc(o.do)}</button>`).join("")}</div></section>`}
function bindComplaint(v){const box=v.querySelector("#gCmp");if(!box)return;const r=rid(),x=complaintOf(r,moment(r));if(!x)return;
 box.querySelectorAll(".g-cmpo button").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,k=kbOf();if(k.cp[x.key]!=null)return;k.cp[x.key]=i;const keys=Object.keys(k.cp);if(keys.length>40)delete k.cp[keys[0]];
  const o=(x.s||x.c).options[i];if(x.s)M.complaint(st,r,o,`complaint at table ${x.t}, ${x.s.title}`);M.touch(st);save();
  box.querySelector(".g-cmpo").outerHTML=`<p class="g-cmpr"><b>${esc(o.do)}</b><br>${esc(o.then)}${x.s?`<br><span class="small">${fx(o)}</span>`:""}</p><a class="w-link g-cmpmore" href="#sam-desk">Take five more at the complaints desk</a>`})}
// reviews for this venue: three a day, skipping any that name the other restaurant
// one table in four holds a character from diners-2.md, matched to how the table spends; never at a function, never pizza at Il Margine
const BAND={frugal:"low",family:"low",big:"high",date:"medium",follow:"medium",regular:"medium"};
function characterAt(r,x){const p=x.p,band=p&&BANK.characters&&BAND[p.type];if(!band)return null;const h=SAM.h32("ch"+p.s+x.id);if(h%4)return null;
 const L=BANK.characters.filter(c=>c.spend==band&&!(r=="fine"&&c.pizza));return L.length?L[(h>>2)%L.length]:null}
// every regulars' table is one of Grok's six regulars for that venue, who keep to their own nights
function regularAt(r,x){const p=x.p,G=p&&p.type=="regular"&&hasBank()&&(r=="fine"?BANK.margine:BANK.pronto);if(!G)return null;return G.regulars[SAM.h32("rg"+SAM.syd(p.s).ymd+x.id)%G.regulars.length]}
// three wine-list notes a day at Il Margine, from Grok's list for its cellar
function cellarCard(){const G=rid()=="fine"&&hasBank()&&BANK.margine;if(!G)return"";const day=SAM.syd(Date.now()).ymd,L=G.cellar,out=[];
 for(let i=0;out.length<3&&i<30;i++){const w=L[SAM.h32("wl"+day+i)%L.length];if(!out.includes(w))out.push(w)}
 const shelf=["barolo-reserve","nebbiolo-single-vineyard","chianti-classico","house-sangiovese","sicilian-nero-davola","barossa-shiraz","georgian-amber","house-pinot-grigio","margaret-river-chardonnay","prosecco","dessert-vin-santo","cellar-oddity"];
 return`<section class="w-card g-rev g-cel"><div class="g-shelf" aria-hidden="true">${shelf.map(b=>artImg(BOTTLES+b+".webp","",40,80)).join("")}</div><h4>On the wine list tonight</h4>${out.map(w=>`<blockquote><p><b>${esc(w.name)}</b> · ${esc(w.grape)}, ${esc(w.from)}. ${esc(w.note)}</p><cite>${w.glass?"By the glass":"Bottle only"}${w.cellar?" · from the cellar":""}</cite></blockquote>`).join("")}<p class="small mute">A new three each day.</p></section>`}
// four lines a day from Trattoria Pronto's specials board (Grok's), without the board's prices
function boardCard(){const G=rid()=="pizza"&&hasBank()&&BANK.pronto;if(!G)return"";const day=SAM.syd(Date.now()).ymd,L=G.specials,out=[];
 for(let i=0;out.length<4&&i<40;i++){const x=L[SAM.h32("sb"+day+i)%L.length];if(!out.includes(x))out.push(x)}
 return`<section class="w-card g-board"><h4>On the board today</h4><ul>${out.map(x=>`<li><b>${esc(x.dish)}</b> · ${esc(x.note)}</li>`).join("")}</ul><p class="small mute">The chalkboard changes each day.</p></section>`}
function reviewsCard(){if(!hasBank())return"";const r=rid(),other=r=="fine"?/Pronto|pizza/i:/Il Margine/i,
 L=BANK.reviews.concat((BANK.characters||[]).filter(c=>!(r=="fine"&&c.pizza)).map(c=>({stars:c.stars,text:c.review,by:c.name}))).filter(x=>!other.test(x.text)),day=SAM.syd(Date.now()).ymd,out=[];
 for(let i=0;out.length<3&&i<40;i++){const x=L[SAM.h32("rv"+day+r+i)%L.length];if(!out.includes(x))out.push(x)}
 return`<section class="w-card g-rev"><h4>What diners are saying</h4>${out.map(x=>`<blockquote><span class="w-stars" aria-label="${x.stars} out of 5 stars">${"★".repeat(x.stars)}<i>${"★".repeat(5-x.stars)}</i></span><p>${esc(x.text)}</p>${x.by?`<cite>${esc(x.by)}</cite>`:""}</blockquote>`).join("")}<p class="small mute">New reviews each day.</p></section>`}
// Il Margine's room photos, one a day; Trattoria Pronto has none yet
function roomPhoto(r){if(r!="fine")return"";const P=["dining","bar","wine-wall"],f=P[SAM.h32("ph"+SAM.syd(Date.now()).ymd)%P.length];
 return`<img class="g-photo" src="${ART2}il-margine-${f}.jpg" alt="Il Margine's ${f=="wine-wall"?"wine wall":f=="bar"?"bar":"dining room"} at night" width="960" height="540" loading="lazy" decoding="async">`}
function nightCard(r,mo){const R=st.r[r],svc=mo.svc,c=REST[r];if(!svc){const n=SAM.nextOpen(st,r);return`<section class="w-card g-night"><h4>${esc(mo.s.label)}</h4><p class="small">${n?`Blake opens ${c.name} at ${SAM.clock(n.sp)} ${n.sp.ymd===SAM.syd(Date.now()).ymd?"today":SAM.DAYN[n.sp.dow]}.`:""} Prep starts three hours before. Every figure in Mise is a made-up game number.</p></section>`}
 const best=topDish(r,svc.dish),nm=best?dishName(r,best[0]):null;
 return`<section class="w-card g-night">${roomPhoto(r)}<div class="w-sech"><h4>${mo.live?"Tonight so far":`Last night · ${SAM.DAYN[SAM.syd(svc.start).dow]}`}</h4><a class="w-link" href="#sam-floor">Floor plan</a></div>
 <div class="w-mini three"><div><span>Guests</span><b>${n0(svc.covers)}</b></div><div><span>Walked out</span><b>${n0(svc.lost)}</b></div><div><span>Spend a head</span><b>${m0(svc.covers?svc.rev/svc.covers:0)}</b></div><div><span>Takings</span><b>${m0(svc.rev)}</b></div><div><span>Food and drink cost</span><b>${m0(svc.food)}</b></div><div><span>Best seller</span><b class="g-small">${nm?esc(nm):"–"}</b></div></div></section>`}
function topDish(r,dish){const food=new Set(M.MENU[r].filter(d=>d.course!="drink").map(d=>d.id));return Object.entries(dish||{}).filter(([k])=>food.has(k)).sort((a,b)=>b[1]-a[1])[0]}
function dishName(r,id){if(id.startsWith("w:")||id.startsWith("g:")){const w=M.WINE[r].find(x=>x.id===id.slice(2));return w?w.name+(id[0]=="g"?" (glass)":" (bottle)"):id}const d=M.MENU[r].find(x=>x.id===id);return d?d.name:id}

/* ---------- while you were away, and Blake's ideas ---------- */
const AWAY_ART="art/away/web/away-";
function awayScene(x){const lost=x.lost||Object.values(x.by||{}).reduce((t,b)=>t+(b.lost||0),0),per=x.covers/Math.max(1,x.services),h=SAM.syd(Date.now()).h;
 if(lost>x.covers*.08)return"rough";if(x.weeks)return"delivery";if(h>=23||h<6)return"closing";if(per>=140)return lost?"busy":"great";if(h>=10&&h<16)return"quiet-lunch";
 return SAM.h32("aw"+SAM.syd(Date.now()).ymd)%3?"calm":"function"}
function awayCard(a){if(a.first)return window.TOUR&&TOUR.covered()?"":`<section class="w-card g-away" id="gAway"><div class="g-blake">${U.samFace("happy")}<div><h4>Welcome to Mise</h4><p class="small">I'm Blake. I run both restaurants for you and Frank. Swipe the camera to look round. Floor shows every table.</p></div></div><button class="w-btn full" id="gAwayOk">Show me the room</button></section>`;
 const x=a.away;if(!x||!x.services)return"";const by=x.by||{};
 const row=r=>{const b=by[r];if(!b)return"";const best=topDish(r,b.dish);return`<div class="g-awr"><b>${REST[r].name}</b><span>${b.services} ${b.services>1?"services":"service"} · ${n0(b.covers)} guests · ${m0(b.rev)} takings${b.lost?` · ${n0(b.lost)} walked out`:""}${best?` · best seller ${esc(dishName(r,best[0]))}`:""}</span></div>`};
 return`<section class="w-card g-away" id="gAway"><img class="g-awimg" src="${AWAY_ART}${awayScene(x)}.webp" alt="" width="800" height="450" loading="lazy" decoding="async"><div class="g-blake">${U.samFace("happy")}<div><span class="w-kicker">While you were away</span><h4>${n0(x.covers)} guests, ${m0(x.rev)} in takings</h4></div></div>${row("pizza")}${row("fine")}${x.weeks?`<p class="small">I closed the books on ${x.weeks>1?x.weeks+" Mondays":"Monday"} too. <a class="w-link" href="#sam-books-week">Weekly summary</a></p>`:""}<button class="w-btn ghost full" id="gAwayOk">Thanks, Blake</button></section>`}
function bindAway(v){const b=v.querySelector("#gAwayOk");if(b)b.onclick=()=>{const c=v.querySelector("#gAway");if(c)c.remove()}}
function ideasCard(){if(!cached||cached.ver!==st.m.ver||Date.now()-cached.t>6e4)cached={ver:st.m.ver,t:Date.now(),list:M.suggestions(st)};const L=cached.list;
 return`<section class="w-card g-ideas"><h4>Blake's ideas</h4>${L.length?`<p class="small mute">One tap each. Blake tried each change on a normal week's forecast.</p>${L.map((s,i)=>`<div class="g-idea"><div><b>${esc(s.t)}</b><span>About ${s.gain>0?"+":""}${m0(s.gain)} a week</span></div><button class="w-btn" data-i="${i}">Do it</button></div>`).join("")}`:`<p class="small">Blake thinks the settings are about right for now. Check back after a few nights.</p>`}<p class="small mute">Estimates use made-up game numbers. Reviews may shift after a price change.</p></section>`}
function bindIdeas(v){v.querySelectorAll(".g-idea button").forEach(b=>b.onclick=()=>{const s=cached.list[+b.dataset.i];if(!s)return;M.apply(st,s);save();cached=null;toast("Done. Blake starts from the next quarter hour.");show(tab)})}

/* ---------- the Floor tab: the restaurant from above (js/plan.js draws it). Tap a table to glide in on it and see the bill ---------- */
const STAGE_SHORT={empty:"Free",seated:"Drinks",ent:"Entrées",main:"Mains",des:"Dessert",bill:"Bill"};
const wineKind=id=>{const w=id[1]==":"&&M.WINE[rid()].find(x=>x.id===id.slice(2));return w?/Red/.test(w.style)?"wine":"white":id=="beer"?"beer":id=="spritz"||id=="negroni"?"spritz":"soft"};
function floorTab(){const r=rid(),mo=moment(r),P=M.PLAN[r],VW=PLANVIEW.VIEW[r],vb=v=>`${v[0]} ${v[1]} ${v[2]-v[0]} ${v[3]-v[1]}`;
 shell(`<div class="fp-cols"><div class="fp-side"><div class="fp ${r}" id="fBox" style="aspect-ratio:${VW[2]-VW[0]}/${VW[3]-VW[1]}"><canvas aria-hidden="true"></canvas><svg id="fSvg" viewBox="${vb(VW)}" role="group" aria-label="Floor plan of ${REST[r].name}"></svg><span class="fp-time" id="fNote"></span><button class="fp-out" id="fOut" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>Whole room</button></div>
 <div class="fp-leg" id="fLeg" role="group" aria-label="Show the tables at each stage">${M.STAGES.filter(s=>s[0]!="reset").map(([k,l])=>`<button data-st="${k}" style="--c:${PLANVIEW.TINT[k]}" aria-label="${l}"><b>0</b><span>${STAGE_SHORT[k]}</span></button>`).join("")}</div></div><div class="pad" id="fCard"></div></div>`);
 const v=V(),box=v.querySelector("#fBox"),svg=v.querySelector("#fSvg"),leg=v.querySelector("#fLeg"),card=v.querySelector("#fCard"),note=v.querySelector("#fNote"),out=v.querySelector("#fOut");
 const plan=PLANVIEW.mount(box,{r,staff:st.m.roster[r][SAM.busyNight(r,SAM.syd(mo.vt).dow)?"busy":"quiet"].waiter,wineKind,dish:id=>{const a=dishArt(id,r);return a?dishSrc(a):null},onView:w=>svg.setAttribute("viewBox",vb(w))});
 // The figures refresh every half second in replay. Only rebuild what changed, and hold the rebuild while a finger is down,
 // so a tap on a table (or the Watch button) is never lost to a redraw.
 let lastG="",lastC="",down=null;
 const pick=id=>{sel=id;plan.focus(id);out.hidden=!id;draw(true);const el=id&&svg.querySelector(`.g-tab[data-id="${id}"]`);if(el&&document.activeElement!==el&&down===false)el.focus()};
 // tables are small on a phone, so a tap that just misses counts for the closest one
 const near=e=>{let b=null,m=16;svg.querySelectorAll(".g-tab").forEach(t=>{const r=t.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-e.clientY,0,e.clientY-r.bottom));if(d<m){m=d;b=t}});return b};
 svg.addEventListener("pointerdown",e=>{const t=e.target.closest(".g-tab")||near(e);down={id:t?t.dataset.id:null,x:e.clientX,y:e.clientY}});
 svg.addEventListener("pointerup",e=>{const d=down;down=null;if(d&&(d.id||sel)&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)pick(d.id===sel?null:d.id)});
 svg.addEventListener("pointercancel",()=>{down=null});out.onclick=()=>pick(null);
 leg.querySelectorAll("button").forEach(b=>b.onclick=()=>{if(sel)pick(null);plan.flash(b.dataset.st)});
 let cdown=false;card.addEventListener("pointerdown",()=>{cdown=true});const cup=()=>setTimeout(()=>{cdown=false},60);card.addEventListener("pointerup",cup);card.addEventListener("pointercancel",cup);
 svg.addEventListener("keydown",e=>{const t=e.target.closest(".g-tab");if(t&&(e.key=="Enter"||e.key==" ")){e.preventDefault();down=false;pick(t.dataset.id);down=null}else if(e.key=="Escape"&&sel)pick(null)});
 const draw=now=>{const mo=moment(r),fl=M.floor(st,r,mo.svc,mo.vt),cnt={},sp=SAM.syd(mo.vt),h=sp.h+sp.m/60;for(const x of fl.tabs)cnt[x.stage]=(cnt[x.stage]||0)+1;
  plan.data(fl,{mood:h>=6&&h<17.5?"day":h>=17.5&&h<20.4?"dusk":"night",orca:M.unlockOn(st,r,"orca"),dim:!mo.svc});
  leg.querySelectorAll("button").forEach(b=>{const n=String(cnt[b.dataset.st]||0),o=b.firstChild;if(o.textContent!==n){o.textContent=n;b.classList.remove("bump");void b.offsetWidth;b.classList.add("bump")}b.classList.toggle("zero",n=="0")});
  const nt=`${mo.live?"Live":mo.replay?"Last night":"Now"} · ${SAM.clock(sp)}${fl.wait.length?` · ${fl.wait.length} waiting`:""}`;if(note.textContent!==nt)note.textContent=nt;
  const g=fl.tabs.map(x=>`<g class="g-tab${sel===x.id?" on":""}" data-id="${x.id}" role="button" tabindex="0" aria-label="Table ${x.id}, ${x.seats} seats, ${M.STAGES.find(s=>s[0]==x.stage)[1]}"><rect x="${(x.X-x.W/2-.5).toFixed(2)}" y="${(x.Z-x.D/2-.5).toFixed(2)}" width="${(x.W+1).toFixed(2)}" height="${(x.D+1).toFixed(2)}" rx=".3"/></g>`).join("");
  if(g!==lastG&&!down){const f=svg.contains(document.activeElement)&&document.activeElement.dataset.id;svg.innerHTML=g;lastG=g;if(f){const el=svg.querySelector(`.g-tab[data-id="${f}"]`);if(el)el.focus()}}
  const ch=tableCard(r,fl.tabs.find(x=>x.id===sel),fl,mo);if(ch===lastC||(cdown&&!now))return;const same=card.dataset.sel===String(sel);card.innerHTML=ch;card.dataset.sel=sel;card.classList.toggle("fresh",!same);lastC=ch;const w=card.querySelector("#fWatch");if(w)w.onclick=()=>{const tb=fl.tabs.find(x=>x.id===sel);hl=sel;const near=tb.room!="bar"&&tb.room!="terrace";cam=Math.max(0,camsOf(r).findIndex(c=>c[0]==(near?"close":tb.room)));if(near)askWatch=sel;location.hash="#sam-cams"}};
 draw();if(sel){if(M.layout(r,st).some(t=>t.id===sel))pick(sel);else sel=null}every(draw,mo.live?3000:500)}
function tableCard(r,x,fl,mo){
 if(!x){const top=fl.tabs.filter(t=>t.p&&t.so).sort((a,b)=>b.so-a.so)[0];return`<section class="w-card fp-tip"><p><b>Tap a table</b> to see who's there.</p><div class="w-mini three"><div><span>Seated</span><b>${n0(fl.served)}</b></div><div><span>Walked out</span><b>${n0(fl.walk)}</b></div><div><span>Top table</span><b>${top?m0(top.so):"–"}</b></div></div></section>`}
 const p=x.p,stg=M.STAGES.find(s=>s[0]==x.stage)[1];
 if(!p||x.stage=="empty")return`<section class="w-card g-tcard"><h4>Table ${x.id} · ${x.seats} seats</h4><p class="small">${x.stage=="reset"?"Being reset for the next party.":"Free right now."}</p></section>`;
 const T=M.TYPES[p.type],rg=regularAt(r,x),ch=hasBank()?characterAt(r,x):null,L=x.lines||[],pl=L.filter(l=>["ent","main","side","des"].includes(l.course)).map(l=>[l,dishArt(l.id,r)]).filter(q=>q[1]);
 return`<section class="fp-table" style="--c:${PLANVIEW.TINT[x.stage]}"><header>${rg&&FACE[rg.name]?artImg(ARTN+"diner-"+FACE[rg.name]+".webp","g-face",56,56):`<i class="fp-no">${x.id}</i>`}<div><h4>${rg?esc(rg.name):ch?esc(ch.name):esc(T.n)}</h4><p>Table ${x.id} · ${p.n} ${p.n>1?"guests":"guest"} · ${x.mins} min</p></div><span class="fp-stg">${stg}</span></header>
 ${rg||ch?`<p class="fp-bio">${esc(rg?rg.bio:ch.description)}</p>`:""}
 ${pl.length?`<div class="fp-plates">${pl.map(([l,a],i)=>`<figure style="--i:${i}">${artImg(dishSrc(a),"",72,72)}${l.q>1?`<b>${l.q}</b>`:""}</figure>`).join("")}</div>`:""}
 <div class="fp-paper"><ul>${L.map(l=>`<li><span>${l.q>1?l.q+" × ":""}${esc(l.name)}</span><b>${m2(l.price*l.q)}</b></li>`).join("")||"<li><span>Menus just handed over</span><b></b></li>"}</ul><div class="fp-tot"><span>So far</span><b>${m2(x.so||0)}</b></div></div>
 <button class="w-btn full" id="fWatch">Watch on camera</button></section>`}

/* ---------- the Menu tab: menu and wine pricing with game-calculated food cost ---------- */
/* ChatGPT's art batch 2 (art/batch-2/web): dish photos, wine labels, table stage icons and Il Margine room photos */
const ART2="art/batch-2/web/",DISH_ART={garlic:"garlic-bread",marg:"margherita",diav:"salami-pizza",prawn:"seafood-linguine",fish:"market-fish",steak:"steak",tira:"tiramisu",
  agno:"#agnolotti",carpac:"#beef-carpaccio",tart:"#chocolate-tart",risotto:"#mushroom-risotto",osso:"#osso-buco",duck:"#roast-duck",scallop:"#scallop-crudo",tagl:"#truffle-tagliolini",
  burrata:{pizza:"#burrata",fine:"#burrata-heirloom-tomato"},calam:"#fried-calamari",salumi:"#salumi-board",funghi:"#funghi-truffle-pizza",vodka:"#spaghetti-alla-vodka",
  carb:"#carbonara",rocket:"#rocket-parmesan-salad",pots:"#rosemary-potatoes",gelato:"#gelato",lamb:"#lamb-rump",greens:"#charred-greens",affo:"#affogato",
  beer:"#drink-draught-beer",spritz:"#drink-spritz",negroni:"#drink-negroni",martini:"#drink-martini"},
 // ChatGPT's bottle photos (art/wine/bottles/web), used only where the label matches the wine's name on the list
 BOTTLES="art/wine/bottles/web/";
// "#name" is from the next batch (art/batch-next/web), Il Margine's plates; the portraits there are matched to Grok's regulars by look
// batch 3 added the rest of both menus and the bar drinks; burrata is a different plate at each restaurant
// AI drop-ins (AI-GUIDE.md): a photo converted into art/dropins/ after a merge fills a dish or wine that has no art of its own
const dropArt=(slot,id)=>{const D=window.DROPINS,x=D&&D.list(slot).find(i=>i.name===id);return x?x.path:null};
const ARTN="art/batch-next/web/",dishSrc=k=>k[0]=="@"?k.slice(1):k[0]=="#"?ARTN+(k.startsWith("#drink-")?"":"dish-")+k.slice(1)+".webp":ART2+"dish-"+k+".webp",
 dishArt=(id,r)=>{const a=DISH_ART[id];if(!a){const d=dropArt("dish-art",id);return d?"@"+d:a}return typeof a=="object"?a[r]:a},
 FACE={"Marco Pell":"aldo","Julian Voss (no relation)":"ivo","Nia Sol":"mara","Sera Quinn":"nella","Tomas Reed":"remy","Elira Voss":"rina"};
const artImg=(f,cls,w,h)=>`<img class="${cls}" src="${f.includes("/")?f:ART2+f}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`;
/* The tab is a table for one: the dish you picked sits big under the lamp with its price, and the rest of the course waits below it.
   Wines stand on a shelf the same way. art/plates/web and art/wine/list are built by scripts/build-flat-art.py. */
const PLATES="art/plates/web/",CELLAR="art/wine/list/",course={},onStage={};
const plateBig=(id,r)=>{if(id=="soft")return PLATES+"drink-soft.webp";const a=dishArt(id,r);return!a?"":a[0]=="@"?a.slice(1):PLATES+a.replace("#","")+".webp"};
const wineBig=id=>dropArt("wine-art",id)||CELLAR+"b-"+id+".webp",wineSmall=id=>dropArt("wine-art",id)||CELLAR+"s-"+id+".webp";
const TAGN={green:"on target",amber:"a bit high",red:"too high"};
function menuTab(){const r=rid(),ev=SAM.dayEvent(SAM.syd(Date.now()).ymd),R=st.r[r],sold=(R.cur||R.hist[0]||{}).dish||{};
 const cs=()=>course[r]||(course[r]="main"),list=()=>cs()=="wine"?M.WINE[r]:M.MENU[r].filter(d=>d.course==cs()),
  cur=()=>{const L=list();return L.find(d=>d.id===onStage[r+cs()])||L.find(d=>d.sig)||L[0]},view=()=>M.view(st,r,ev);
 shell(`${EPIC.band("menu",`${REST[r].name} menu`)}<div class="mn-tabs" role="tablist" aria-label="Courses">${M.COURSES.map(([k,l])=>`<button role="tab" data-c="${k}">${k=="wine"?"Wine":l}</button>`).join("")}</div>
 <section id="mStage" aria-live="polite"></section><div id="mGrid"></div>
 <div class="pad">${ev=="tomato"?`<p class="g-warn">Tomato prices jumped today, so tomato dishes and pizza dough cost more to make.</p>`:""}
 <div class="w-card g-fc" id="mFc"></div>
 <button class="w-btn ghost full" id="mReset">Back to Blake's prices</button>
 <p class="small mute">The ring shows food cost: green is on target, amber up to 5 points over, red beyond. All costs and prices are made-up game numbers.</p></div>`);
 const v=V(),stage=v.querySelector("#mStage"),grid=v.querySelector("#mGrid"),fc=v.querySelector("#mFc");
 const split=(cost,p,cat,what)=>{const sh=cost/p,t=M.costTag(sh,cat);return`<div class="mn-split ${t}"><div class="mn-bar"><i style="width:${Math.min(100,sh*100).toFixed(1)}%"></i></div><p><span>${what} costs <b>${m2(cost)}</b></span><span>You keep <b>${m2(p-cost)}</b></span></p><em class="g-tag ${t}">${Math.round(sh*100)}% food cost, ${TAGN[t]}</em></div>`};
 const priced=()=>{const d=cur(),vw=view();if(cs()=="wine"){const x=vw.wines.find(y=>y.id===d.id);return`<div class="mn-pr"><span>Bottle</span>${pstep("b:"+d.id,x.b,5)}</div>${split(d.cost,x.b,"wine","A bottle")}${d.glass?`<div class="mn-pr"><span>Glass</span>${pstep("g:"+d.id,x.g,1)}</div>${split(x.gc,x.g,"wine","A glass")}`:""}`}
  const it=vw.items.find(x=>x.id===d.id);return pstep("p:"+d.id,it.p,1)+split(it.cost,it.p,d.cat,"It")};
 const drawStage=()=>{const d=cur(),wine=cs()=="wine",n=wine?(sold["w:"+d.id]||0)+(sold["g:"+d.id]||0):sold[d.id]||0,hot=!wine&&(d.course=="main"||d.id=="garlic"||d.id=="calam"||d.course=="side"&&d.id!="rocket");
  const tag=d.sig?`<span class="g-sig">Signature</span>`:d.odd?`<span class="g-sig odd">Odd bottle</span>`:"",sub=[wine?d.style:M.CATN[d.cat],n?`${n0(n)} sold ${R.cur?"tonight":"last night"}`:""].filter(Boolean).join(" · ");
  stage.className="mn-stage"+(wine?" wine":d.course=="drink"?" bar":"");
  stage.innerHTML=`<div class="mn-pic">${wine?`<img src="${wineBig(d.id)}" alt="" width="480" height="600">`:`<img src="${plateBig(d.id,r)}" alt="" width="480" height="480">${hot?"<i></i><i></i><i></i>":""}`}</div><div class="mn-info"><h3>${esc(d.name)}</h3><p class="mn-sub">${tag}${sub}</p><div id="mPrice">${priced()}</div>
  ${d.ing&&d.ing.cost==null?`<div class="mn-ing" aria-label="Ingredients">${Object.keys(d.ing).map((k,i)=>`<span style="--i:${i}">${M.PANTRY[k][1]}</span>`).join("")}</div>`:""}</div>`;bind()};
 const drawGrid=()=>{const vw=view(),d0=cur(),wine=cs()=="wine";grid.className=wine?"mn-rack":"mn-grid";
  grid.innerHTML=list().map((d,i)=>{const x=(wine?vw.wines:vw.items).find(y=>y.id===d.id),p=wine?x.b:x.p,sh=(wine?d.cost:x.cost)/p,t=M.costTag(sh,wine?"wine":d.cat);
   return`<button class="mn-tile ${t}${d===d0?" on":""}" data-id="${d.id}" style="--i:${i};--p:${Math.min(100,sh*100).toFixed(0)}" aria-pressed="${d===d0}"><span class="mn-dish"><img src="${wine?wineSmall(d.id):d.id=="soft"?PLATES+"drink-soft.webp":dishSrc(dishArt(d.id,r)||"#gelato")}" alt="" loading="lazy" decoding="async"></span><b>${m0(p)}</b><em>${esc(wine?d.name.split(", ").pop():d.name)}</em></button>`}).join("");
  grid.querySelectorAll("button").forEach(b=>b.onclick=()=>{if(b.dataset.id===cur().id)return;onStage[r+cs()]=b.dataset.id;grid.querySelectorAll("button").forEach(q=>{const o=q===b;q.classList.toggle("on",o);q.setAttribute("aria-pressed",o)});drawStage();
   const top=stage.getBoundingClientRect().top,bar=v.querySelector(".g-top").offsetHeight+54;if(top<bar-60)scrollBy({top:top-bar,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})})};
 const forecast=()=>{const f=M.forecast(st,r,5),q=M.forecast(st,r,3);fc.innerHTML=`<h4>Blake's forecast</h4><div class="w-mini three"><div><span>A head</span><b>${m0(f.m.spend)}</b></div><div><span>Food cost</span><b>${Math.round(f.m.food/f.m.spend*100)}%</b></div><div><span>The week</span><b>${kf(M.week(st,r))}</b></div></div><p class="small mute">Friday about ${n0(f.covers)} guests, Wednesday ${n0(q.covers)}. The week is takings less food and casual wages. ${r=="pizza"?"Pronto's guests watch prices closely.":"Il Margine's guests barely notice a few dollars."}</p>`};
 const bind=()=>stage.querySelectorAll(".g-ps button").forEach(b=>b.onclick=()=>{const w=b.closest(".g-ps"),key=w.dataset.k,step=+w.dataset.s,[kind,id]=key.split(":"),nv=Math.max(step,+w.querySelector("output").dataset.v+ +b.dataset.d*step);
  M.setPrice(st,r,kind=="p"?id:id+":"+(kind=="b"?"bottle":"glass"),nv);save();const old=[...stage.querySelectorAll(".mn-bar i")].map(i=>i.style.width);
  stage.querySelector("#mPrice").innerHTML=priced();stage.querySelectorAll(".mn-bar i").forEach((i,n)=>{const to=i.style.width;i.style.width=old[n];void i.offsetWidth;i.style.width=to});
  const nw=stage.querySelector(`.g-ps[data-k="${key}"]`);nw.classList.add(b.dataset.d>0?"up":"dn");bind();nw.querySelector(`button[data-d="${b.dataset.d}"]`).focus({preventScroll:true});
  const y=grid.scrollLeft;drawGrid();grid.classList.add("still");grid.scrollLeft=y;forecast()});
 const pickCourse=k=>{course[r]=k;v.querySelectorAll(".mn-tabs button").forEach(b=>{const o=b.dataset.c==k;b.classList.toggle("on",o);b.setAttribute("aria-selected",o)});drawStage();drawGrid();grid.scrollLeft=0};
 v.querySelectorAll(".mn-tabs button").forEach(b=>b.onclick=()=>pickCourse(b.dataset.c));pickCourse(cs());forecast();
 v.querySelector("#mReset").onclick=()=>{M.resetMenu(st,r);save();menuTab();toast("Prices are back to Blake's defaults.")}}
const pstep=(k,val,step)=>`<div class="g-ps" data-k="${k}" data-s="${step}"><button data-d="-1" aria-label="Lower price">−</button><output data-v="${val}">${m0(val)}</output><button data-d="1" aria-label="Raise price">+</button></div>`;

/* ---------- the Staff tab: roster by role, capacity, morale, training ---------- */
/* ChatGPT's staff portraits: each person keeps one face, picked by their place in their role. art/staff/card has them all in one warm light */
const STAFF_ART="art/staff/web/",STAFF_CARD="art/staff/card/",STAFF_FACES={waiter:["waiter-1","waiter-2","waiter-3","waiter-4","supervisor","r-waiter-1","r-waiter-2","r-runner","r-supervisor"],bar:["bartender-1","bartender-2","r-bartender-1","r-bartender-2"],
 pizza:["pizza-chef-1","pizza-chef-2","r-pizza-chef-1","r-pizza-chef-2"],line:["sous-chef","head-chef","r-sous-chef","r-head-chef"],larder:["larder-chef","r-larder-chef"],dish:["dishwasher","kitchen-hand","r-kitchen-hand"]};
function staffFace(team,p){const fs=STAFF_FACES[p.role];if(!fs)return"";const i=team.filter(q=>q.role===p.role).indexOf(p);return STAFF_CARD+fs[(i<0?0:i)%fs.length]+".webp"}
const moodIcon=m=>`<img src="${STAFF_ART}mood-${m>=80?"proud":m>=60?"happy":m>=45?"tired":m>=30?"stressed":"fed-up"}.webp" alt="" width="96" height="96">`;
/* one row a role: how many work, whether they can keep up, and their cards. The fastest are rostered first, so the lit cards are who's on.
   moved: the card to animate after a change, {id, how} */
function staffTab(moved){const r=rid(),dow=night=="busy"?5:3,f=M.forecast(st,r,dow),cs=f.m.caps,c=REST[r],mor=st.m.morale[r],old={};V().querySelectorAll(".sf-row").forEach(e=>{old[e.dataset.r]=e.scrollLeft});
 let peak=0;for(let x=c.from;x<c.to-1e-9;x+=.25){const{d}=SAM.demandQ(r,{x,P:c.price.def,dow,rep:st.r[r].rep,ev:"none"});peak=Math.max(peak,d*4*f.m.dm)}
 const team=st.m.team[r],pips=n=>`<span class="sf-pips">${[1,2,3,4,5].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}</span>`;
 const skill=(p,k,l)=>p[k]<5?`<button class="sf-sk" data-p="${p.id}" data-s="${k}" aria-label="${l} ${p[k]} out of 5. Train ${esc(p.name)} for $450"><span>${l}</span>${pips(p[k])}<b aria-hidden="true">+</b></button>`:`<div class="sf-sk max"><span>${l}</span>${pips(5)}</div>`;
 const gauge=(x,bn)=>{const q=x.cap/Math.max(1,peak);return`<div class="sf-cap${bn?" bn":""}"><div class="g-bar"><i style="width:${Math.min(100,q*100)}%"></i></div><span>${bn?`<b>${f.lost>=1?"Holding you back":"Tightest spot"}</b> · `:""}${n0(x.cap)} guests an hour</span></div>`};
 shell(`${EPIC.band("staff",`${REST[r].name} staff`)}<div class="pad">
 <div class="w-seg g-night2"><button data-n="busy" class="${night=="busy"?"on":""}">Fri and Sat</button><button data-n="quiet" class="${night=="quiet"?"on":""}">Other nights</button></div>
 <div class="w-mini three sf-sum"><div><span>Guests</span><b>${n0(f.covers)}</b></div><div><span>Turned away</span><b>${n0(f.lost)}</b></div><div><span>Wages</span><b>${m0(f.wages)}</b></div></div></div>
 ${M.ROLES[r].map(R=>{const x=cs.find(y=>y.id===R.id),L=team.filter(p=>p.role===R.id).map((p,i)=>[p,i]).sort((a,b)=>b[0].speed-a[0].speed||a[1]-b[1]).map(q=>q[0]),up=R.id=="waiter"||R.id=="bar";
  return`<section class="sf-role"><header><div><h3>${R.n}</h3>${gauge(x,f.m.bott===R.id)}</div><div class="w-stepc g-rs" data-role="${R.id}" data-max="${L.length}"><button data-d="-1" aria-label="Fewer ${R.n}">−</button><output>${x.count}</output><button data-d="1" aria-label="More ${R.n}">+</button></div></header>
  <div class="sf-row" data-r="${R.id}">${L.map((p,i)=>`<article class="sf-card${i<x.count?" on":""}${moved&&(moved.id===p.id||moved.role===R.id&&moved.i===i)?" "+moved.how:""}" data-id="${p.id}"><img src="${staffFace(team,p)}" alt="" width="320" height="320" loading="lazy" decoding="async"><h4>${esc(p.name)}</h4>${i<x.count?"":`<em>Off</em>`}${skill(p,"speed","Speed")}${up?skill(p,"upsell","Upsell"):""}</article>`).join("")}
  <button class="sf-hire" data-hire="${R.id}"><b aria-hidden="true">+</b>Hire a ${R.one}</button></div></section>`}).join("")}
 <div class="pad"><section class="sf-role seats"><header><div><h3>Seats</h3>${gauge(cs.find(y=>y.id=="seats"),f.m.bott=="seats")}</div><b class="sf-n">${cs.find(y=>y.id=="seats").count}</b></header></section>
 <section class="sf-mor"><img src="${AWAY_ART}great.webp" alt="" loading="lazy" decoding="async"><div class="g-ring" style="--p:${mor}">${moodIcon(mor)}</div><div><h3>Morale ${mor}</h3><p>Happy people work faster.</p></div><button class="w-btn full" id="sMeal">Shout a staff meal · $320</button></section>
 <p class="small mute">The busiest hour brings about ${n0(peak)} guests. Speed serves more of them; upselling sells bottles and desserts. Training costs $450 a course. Each casual is paid 7.5 hours a shift. Pay here is made-up game numbers: for real rates, see the Restaurant Industry Award pay guide on the Fair Work Ombudsman's website.</p></div>`);
 const v=V();v.querySelectorAll(".sf-row").forEach(e=>{e.scrollLeft=old[e.dataset.r]||0});
 v.querySelectorAll(".g-night2 button").forEach(b=>b.onclick=()=>{night=b.dataset.n;staffTab()});
 v.querySelectorAll(".g-rs").forEach(w=>{const o=w.querySelector("output");w.querySelectorAll("button").forEach(b=>b.onclick=()=>{const was=+o.textContent,d=+b.dataset.d,n=was+d,max=+w.dataset.max,role=w.dataset.role;if(n>max){toast(`Hire another first: the team has ${max}.`);return}if(n<1)return;M.setRoster(st,r,night,role,n);save();staffTab({role,i:d>0?n-1:n,how:d>0?"in":"out"});
  const row=V().querySelector(`.sf-row[data-r="${role}"]`),card=row.children[d>0?n-1:n];if(card)row.scrollTo({left:card.offsetLeft-row.clientWidth/2+card.offsetWidth/2,behavior:"smooth"});const nb=V().querySelector(`.g-rs[data-role="${role}"] button[data-d="${b.dataset.d}"]`);nb&&nb.focus({preventScroll:true})})});
 twoTap(v.querySelector("#sMeal"),"Tap again to pay $320",()=>{M.staffMeal(st,r);save();toast("Staff meal served. Morale is up.");staffTab()});
 v.querySelectorAll("button.sf-sk").forEach(b=>twoTap(b,"Train for $450?",()=>{M.train(st,r,b.dataset.p,b.dataset.s);save();toast("Course booked. Posted to the books as training.");staffTab({id:b.dataset.p,how:"up"})}));
 v.querySelectorAll("[data-hire]").forEach(b=>b.onclick=()=>{const p=M.hire(st,r,b.dataset.hire);save();toast(`${p.name} joins the team. Paid only when rostered.`);staffTab({id:p.id,how:"in"});const e=V().querySelector(`.sf-card[data-id="${p.id}"]`),row=e&&e.parentNode;if(row)row.scrollTo({left:e.offsetLeft-row.clientWidth/2+e.offsetWidth/2,behavior:"smooth"})})}

/* ---------- the Decor tab: ambience, upgrades, Il Margine's view and the silly unlocks ---------- */
/* Gemini's photographs out of Il Margine's glass (art/views/web). Scenery only: free, and no effect on ambience or the books. */
const VIEWS=[["harbour","Harbour","Golden hour, lights on the water at night","harbour-golden-hour"],["cliffs","Cliffs","Sea and cliffs at sunset","cliffs-sunset"],["vineyard","Vineyard","Hills of vines at dusk","vineyard-dusk"],["street","Old town","A lane after rain","old-town-rain"],["terrace","City terrace","A winter evening over the city","city-terrace-winter"]];
function viewCard(){const cur=st.m.view||"harbour";
 return`<section class="dc-view"><h3>The view</h3><p class="small mute">Free to change. It's scenery, so the books don't move.</p>
 <div class="g-views" role="radiogroup" aria-label="The view through the glass">${VIEWS.map(([k,n,d,img])=>`<button class="g-vw${k==cur?" on":""}" data-view="${k}" role="radio" aria-checked="${k==cur}"><img src="art/views/web/thumb-${img}.jpg" alt="" loading="lazy"><b>${n}</b><span>${d}</span></button>`).join("")}</div></section>`}
const DECOR_ART="art/decor/web/";
function decorTab(done){const r=rid(),d=st.m.decor[r],amb=M.ambience(st,r),nw=M.netWorth(st),cash=st.bal["Cash at bank"]||0,cls=st.m.classMode;
 shell(`<div class="dc-room" style="--lit:${(.8+.08*(d.light||0)).toFixed(2)}">${EPIC.band(r=="fine"?"margine-room":"pronto-room",`${REST[r].name} decor`)}<div class="g-ring" style="--p:${amb}"><b>${amb}</b><span>ambience</span></div></div>
 <div class="pad"><p class="dc-lead">A better room earns kinder reviews and a higher fair price.</p>
 <div class="dc-grid">${M.DECOR.map(([k,n,hint])=>{const lv=d[k]||0,cost=M.decorCost(r,lv);return`<section class="dc-up ${k}${done===k?" done":""}">${k=="music"?`<div class="dc-deck" aria-hidden="true"><i class="dc-disc"></i><i class="dc-arm"></i></div>`:`<img src="${DECOR_ART}${k}.webp" alt="" width="480" height="300" loading="lazy" decoding="async">`}<div class="dc-txt"><h3>${n}</h3><p>${hint}</p><span class="dc-lv" role="img" aria-label="Level ${lv} of 4">${[1,2,3,4].map(i=>`<i class="${i<=lv?"on":""}${done===k&&i==lv?" new":""}"></i>`).join("")}</span></div>${lv<4?`<button class="w-btn g-buy" data-k="${k}" aria-label="Upgrade ${n.toLowerCase()} for ${m0(cost)}">${m0(cost)}</button>`:`<span class="g-max">As good as it gets</span>`}</section>`}).join("")}</div>
 <p class="small mute">You have ${m0(cash)} at the bank. Fit-out is an asset, so it adds to net worth. Costs are game numbers.</p>
 ${r=="fine"?viewCard():""}<section class="w-card g-silly"><h4>Big ideas</h4>${cls?`<p class="small">Fantasy unlocks are switched off in class mode, so the classroom version stays realistic. Turn class mode off under More to see them.</p>`:
  Object.entries(M.UNL).map(([k,u])=>{const own=st.m.unl[r][k],on=own===1,ok=nw>=u.need;return`<div class="g-unl ${k}${on?" on":""}"><button class="g-unlart" data-see="${k}" ${own?`aria-label="See ${esc(u.n)}"`:`disabled aria-label="${esc(u.n)}"`}><img src="${EPIC.src(k)}" alt="" loading="lazy"></button><div><b>${u.n}</b><p class="small">${esc(u.d[r])}</p><p class="small mute">Fantasy unlock. Costs ${kf(u.cost[r])}, then ${kf(u.upkeep)} a week to run.</p>
   ${own?`<div class="w-row"><b>${on?"On":"Switched off"}</b><button class="w-toggle ${on?"on":""}" data-tog="${k}" aria-pressed="${on}" aria-label="${u.n}"><i></i></button></div>`:ok?`<button class="w-btn full g-unlb" data-u="${k}">Buy for ${kf(u.cost[r])}</button>`:`<div class="g-bar"><i style="width:${Math.max(2,Math.min(100,nw/u.need*100))}%"></i></div><p class="small mute">Unlocks at ${kf(u.need)} net worth (you have ${kf(nw)}).</p>`}</div></div>`}).join("")}</section></div>`);
 const v=V();v.querySelectorAll(".g-buy").forEach(b=>twoTap(b,"Tap again to buy",()=>{M.buyDecor(st,r,b.dataset.k);save();toast("Done. The room looks better already.");decorTab(b.dataset.k)}));
 v.querySelectorAll(".g-unlb").forEach(b=>twoTap(b,"Tap again. Really?",()=>{M.buyUnlock(st,r,b.dataset.u);save();decorTab();reveal(b.dataset.u)}));
 v.querySelectorAll("[data-see]").forEach(b=>b.onclick=()=>reveal(b.dataset.see));
 v.querySelectorAll("[data-tog]").forEach(b=>b.onclick=()=>{M.toggleUnlock(st,r,b.dataset.tog);save();decorTab()});
 v.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{st.m.view=b.dataset.view;save();window.ROOM3D&&ROOM3D.setView&&ROOM3D.setView(st.m.view);toast("The view is changed. Have a look on the cameras.");const x=V().querySelector(".g-views").scrollLeft;decorTab();V().querySelector(".g-views").scrollLeft=x})}

/* the big moment when an unlock is bought (and again from its picture): the film still, full screen, coming up out of the dark */
function reveal(k){const u=M.UNL[k],r=rid(),el=document.createElement("div"),from=document.activeElement;el.className="ep-rev";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label",u.n);
 el.innerHTML=`<div class="ep-art" aria-hidden="true"></div><div class="ep-txt"><p class="kx-kick">Now at ${REST[r].name}</p><h2 class="kx-name">${u.n}</h2><p class="kx-blurb">${esc(u.d[r])}</p><a class="kx-go" href="#sam-cams">See the cameras<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></a><button class="ep-x">Back to decor</button></div>`;
 document.body.append(el);EPIC.paint(el.querySelector(".ep-art"),k);
 const key=e=>{if(e.key==="Escape")close();else if(e.key==="Tab"){const f=[...el.querySelectorAll("a,button")],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}};
 const close=()=>{el.remove();removeEventListener("keydown",key);removeEventListener("hashchange",close);const b=from!==document.body&&from.isConnected?from:V().querySelector(`[data-see="${k}"]`);b&&b.focus({preventScroll:true})};
 addEventListener("keydown",key);addEventListener("hashchange",close);el.querySelector(".ep-x").onclick=close;el.querySelector(".kx-go").focus({preventScroll:true})}

/* ---------- the More tab: books, lessons, settings ---------- */
function moreTab(){const w=st.weeks[0],cls=st.m.classMode;
 shell(`<div class="pad"><h2 class="g-h">More</h2>${RIVALS.tiles(st)}
 ${w?`<section class="w-card"><div class="w-sech"><h4>Last week</h4><a class="w-link" href="#sam-books-week">Full summary</a></div><div class="w-mini three"><div><span>Pronto</span><b class="${w.r.pizza.net<0?"neg":""}">${m0(w.r.pizza.net)}</b></div><div><span>Il Margine</span><b class="${w.r.fine.net<0?"neg":""}">${m0(w.r.fine.net)}</b></div><div><span>Group profit</span><b class="${w.net<0?"neg":""}">${m0(w.net)}</b></div></div><p class="small mute">Monday is books day: Blake banks both tills, pays everyone and writes this summary.</p></section>`:""}
 <div class="w-modes">${[["pass","The Pass",PASS.isNew(st)?"New issue out":"This week's trade paper","#sam-pass"],["books","The books","Journal, Excel, Xero","#sam-books"],["learn","Learn","Lessons with Blake","#sam-learn"],["daily","Daily Special","Today's puzzle","#sam-daily"],
  ["room","Read the Room","45-second game","#sam-room"],["karen","Karen Battle","Calm an angry diner","#sam-karen"],["web","Website challenge","A new HTML task each week","#sam-web"],["tour","Quick tour","Blake shows you round","#sam-tour"],
  ["ask","Ask Blake","Questions answered","data-ask"],["city","Economics tour","Inflation and jobs, in Margin","https://woeman.github.io/margin/#tour-mise"]].map(t=>EPIC.tile(...t)).join("")}</div>
 ${cellarCard()}${boardCard()}${reviewsCard()}
 <section class="w-card"><h4>Settings</h4>
 <div class="w-row"><b>Open on</b>${U.seg("home",[["cams","Cameras"],["floor","Floor plan"]],st.m.home)}</div>
 <div class="w-row"><b>Cameras</b>${U.seg("camera",[["follow","Follow"],["still","Fixed"]],camStill()?"still":"follow")}</div>
 <div class="w-row"><div><b>Class mode</b><span class="small mute g-blk">Switches off the fantasy unlocks so the numbers stay realistic.</span></div><button class="w-toggle ${cls?"on":""}" id="oCls" aria-pressed="${cls}" aria-label="Class mode"><i></i></button></div>
 <p class="small"><a class="w-link" href="#sam-blake">Blake's office</a> · <a class="w-link" href="#play">Sim Hub</a> · <a class="w-link" href="https://woeman.github.io/margin/">Margin</a></p>
 <button class="w-btn ghost full" id="oReset">Start over</button></section>
 <p class="w-foot">Mise trades on Sydney time, Tuesday to Sunday from 5 pm. Every price, cost, rate and effect in it is a made-up game number. The restaurants and people are invented.</p></div>`);
 const v=V();U.bindSeg(v,"home",x=>{st.m.home=x;save()});U.bindSeg(v,"camera",x=>{if(window.ROOM3D&&ROOM3D.follow)ROOM3D.follow(x=="follow");else try{localStorage.setItem("mise-camera",x)}catch(e){}});
 v.querySelector("#oCls").onclick=()=>{st.m.classMode=!st.m.classMode;M.touch(st);save();moreTab();toast(st.m.classMode?"Class mode on: fantasy unlocks are off.":"Class mode off.")};
 twoTap(v.querySelector("#oReset"),"Tap again to wipe the save",()=>{U.reset();st=U.st;welcome={first:true};location.hash="#sam-cams"})}

/* ---------- The Pass (js/pass.js): the weekly trade paper whose stories hint at the nights ahead ---------- */
function passCard(){if(!PASS.isNew(st))return"";const I=PASS.issue();
 return`<section class="w-card ps-card"><span class="ps-kick">The Pass · No. ${I.no}</span><h4 class="ps-cardh">${esc(I.cover.h)}</h4><p class="small">${esc(I.cover.s)}</p><a class="w-btn ghost full" href="#sam-pass">Read this week's issue</a></section>`}
function passTab(){shell(`<div class="pad">${PASS.html(st)}</div>`);PASS.markRead(st);save()}

/* ---------- router ---------- */
/* ---------- the title page (#sam): the name over a film still of the cliffside restaurant (js/epic.js), one gold button, the two restaurants ---------- */
function title(){stop();tab="title";document.body.classList.add("tp-on");const a=welcome&&!welcome.first&&welcome.away?welcome.away:null;if(a)welcome=null;
 const now=Date.now(),stat=x=>SAM.status(st,x,now),live=RIDS.some(x=>st.r[x].cur&&stat(x).open);
 const soon=RIDS.map(x=>SAM.nextOpen(st,x,now)).filter(Boolean).reduce((m,n)=>!m||n.t<m.t?n:m,null),prep=!live&&soon&&soon.t-now<3*36e5;
 const go=live?"Watch service":prep?"Watch the prep":"Enter";
 const ven=x=>{const s=stat(x),t=s.open?"Open now":s.shut?"Closed tonight":(s.label.split(" · ")[1]||s.label).replace(/^opens (today )?/,(m,t)=>t?"Opens ":"").replace(/^tomorrow/,"Tomorrow");
  return`<a class="tp-ven" href="#sam-${x}"><b>${REST[x].name}</b><span><i class="${s.open?"on":""}" aria-hidden="true"></i>${esc(t)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>`};
 V().innerHTML=`<div class="tp"><div class="tp-scene" aria-hidden="true"></div>
  <div class="tp-col">
   <div class="tp-head"><div class="tp-nw"><span>Net worth</span><b>${kf(M.netWorth(st))}</b></div>${askBtn()}${musicBtn()}</div>
   <div class="tp-mid"><h1 class="tp-name" aria-label="Mise">M<span class="tp-i">ı</span>se</h1><p class="tp-tag">Run two Italian restaurants.</p></div>
   <div class="tp-act">
    <a class="tp-go" href="#sam-${st.m.home||"cams"}"><span>${go}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></a>
    ${a&&a.services?`<p class="tp-away"><img src="${AWAY_ART}${awayScene(a)}.webp" alt="" width="64" height="36"><span>While you were away: ${n0(a.covers)} guests, ${m0(a.rev)}</span></p>`:""}
    <h2 class="tp-h">Your restaurants</h2>
    <nav class="tp-vens" aria-label="Your restaurants">${ven("fine")}${ven("pizza")}</nav>
   </div></div></div>`;
 const v=V();bindMusic();MUSIC.start();setMood();
 const pic=EPIC.paint(v.querySelector(".tp-scene"),"title"),rest=()=>setTimeout(()=>{if(pic.isConnected)warm3d()},1500);pic.complete?rest():pic.onload=pic.onerror=rest;every(()=>U.sync(),15000)}
function show(t){stop();document.body.classList.remove("tp-on");tab=t;({cams,floor:floorTab,menu:menuTab,staff:()=>staffTab(),decor:()=>decorTab(),more:moreTab,pass:passTab})[t]();MUSIC.start();setMood();every(()=>{U.sync();refreshTop();setMood()},15000)}
function route(h){const m=h.match(/^sam(?:-(cams|floor|menu|staff|decor|more|pass|fine|pizza|title))?$/);if(!m)return false;
 U.sync();st=U.st;M.ensure(st);const a=U.takeAway();if(a.first||(a.away&&a.away.services))welcome=a;document.body.classList.add("warm");
 let t=m[1]||"title";if(t=="title"){title();return true}if(t=="fine"||t=="pizza"){st.m.venue=t;save();t="cams"}show(t);return true}
return{route,stop}})();
