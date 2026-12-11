/* Mise — the phone-first game screens (MUI). Opens on a CCTV camera of the dining room, with the working floor plan one tap away.
   Bottom tabs: Cameras, Floor, Menu, Staff, Decor, More. The top bar switches venue and shows tonight's takings and your net worth.
   Drawn entirely in code (SVG). Reads and changes the same save as the rest of Mise through SAMUI and MISE. */
const MUI=(()=>{
const U=SAMUI,M=MISE,REST=SAM.REST,RIDS=SAM.RIDS,V=()=>document.getElementById("view");
const m0=x=>$$(Math.round(x),0),m2=x=>$$(x,2),n0=x=>Math.round(x).toLocaleString("en-AU");
const kf=x=>Math.abs(x)>=1e6?(x<0?"−":"")+"$"+nf(Math.abs(x)/1e6,2)+"m":Math.abs(x)>=1e4?(x<0?"−":"")+"$"+n0(Math.abs(x)/1e3)+"k":m0(x);
let st=null,tab="cams",cam=0,sel=null,hl=null,talk=null,timers=[],cached=null,welcome=null,arm=null,night="busy",replayFrom=0,camMode=null;
function stop(){timers.forEach(clearInterval);timers=[]}
const every=(f,ms)=>timers.push(setInterval(f,ms));
const save=()=>U.save();
const rid=()=>st.m.venue;
const short=r=>r=="fine"?"Il Margine":"Pronto";

/* ---------- which moment the screens show: live service, or last night replayed at speed ---------- */
const SPEED=120;
function moment(r){const R=st.r[r],now=Date.now(),s=SAM.status(st,r,now);
 if(R.cur&&s.open&&camMode!=="room")return{live:true,svc:R.cur,vt:now,s};
 const h=R.hist[0];if(h&&camMode!=="room"){if(!replayFrom)replayFrom=now;const len=h.end-h.start,vt=h.start+((now-replayFrom)*SPEED)%len;return{live:false,replay:true,svc:h,vt,s}}
 return{live:false,svc:null,vt:now,s}}
function lightOf(mo){if(mo.live||mo.replay)return"service";const r=rid(),n=SAM.nextOpen(st,r);return n&&n.t-Date.now()<2*36e5?"prep":"closed"}

/* ---------- shell: top bar and bottom tabs ---------- */
const TABS=[["cams","Cameras",'<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 11 5-3v8l-5-3"/>'],["floor","Floor",'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><circle cx="9" cy="9" r="2"/><circle cx="15.5" cy="15.5" r="2"/><rect x="13" y="6.5" width="5" height="4" rx="1"/><rect x="6" y="14" width="5" height="4" rx="1"/>'],
 ["menu","Menu",'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1-3 4-3 8h3"/>'],["staff","Staff",'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>'],
 ["decor","Decor",'<path d="M12 3c-3 3-6 5-6 9a6 6 0 0 0 12 0c0-4-3-6-6-9z"/><path d="M12 21v-7"/>'],["more","More",'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>']];
function topbar(){const r=rid(),R=st.r[r],s=SAM.status(st,r),tonight=R.cur?R.cur.rev:0,last=R.hist[0];
 return`<header class="g-top"><div class="g-row"><div class="g-brand"><img src="icons/wordmark.png" alt="Mise" width="98" height="36"></div>${musicBtn()}<div class="g-ven" role="tablist" aria-label="Venue">${RIDS.slice().reverse().map(x=>`<button role="tab" data-v="${x}" class="${x==r?"on":""}" aria-selected="${x==r}">${REST[x].name}</button>`).join("")}</div></div>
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
 if(r=="fine"&&tab=="cams"&&M.CAMS[r][cam]&&M.CAMS[r][cam][0]=="cellar")return"close"; // the wine cellar on a quiet night
 return sp.h<16?"lunch":r=="fine"?"fine":"calm"}
function setMood(){try{MUSIC.mood(roomMood())}catch(e){}}
const NOTE='<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
function musicBtn(){const o=MUSIC.on();return`<button class="g-mus ${o?"on":""}" id="gMus" aria-pressed="${o}" aria-label="Music ${o?"on":"off"}"><svg viewBox="0 0 24 24" aria-hidden="true">${NOTE}${o?"":'<path d="M3 3l18 18"/>'}</svg></button>`}
function bindMusic(){const b=V().querySelector("#gMus");if(b)b.onclick=()=>{MUSIC.toggle();b.outerHTML=musicBtn();bindMusic();toast(MUSIC.on()?"Music on.":"Music off.")}}
function refreshTop(){const r=rid(),R=st.r[r],a=V().querySelector("#gTon"),b=V().querySelector("#gNw");if(a)a.textContent=m0(R.cur?R.cur.rev:R.hist[0]?R.hist[0].rev:0);if(b)b.textContent=kf(M.netWorth(st))}
const toast=t=>{let el=document.querySelector(".g-toast");if(!el){el=document.createElement("div");el.className="g-toast";el.setAttribute("role","status");document.body.appendChild(el)}el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),2600)};
/* a buy button that needs a second tap, instead of a browser confirm */
function twoTap(btn,label,go){btn.onclick=()=>{if(arm===btn){arm=null;go();return}if(arm&&arm.isConnected){arm.textContent=arm.dataset.l;arm.classList.remove("armed")}arm=btn;btn.dataset.l=btn.textContent;btn.textContent=label;btn.classList.add("armed")}}

/* ---------- drawing helpers ---------- */
const SKIN=["#f1c7a0","#e0a77c","#c68863","#8d5a3b","#f3d2b5","#b07a55","#6e4630"],SHIRT=["#3f5f8a","#6b2a4a","#2f2f38","#c9922f","#3d6b3a","#8a8d91","#b4532d","#e8e1d2","#2c5a5a","#7a4a8a"];
const STC={empty:"#d9c9ae",seated:"#5f86b3",ent:"#5f8f4e",main:"#c9922f",des:"#b4537a",bill:"#a8321f",reset:"#9a8f80"};
const f1=x=>x.toFixed(1);
/* a guest seen from a high corner: shoulders and head */
const seated=(x,y,s,k)=>`<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(2)})"><path d="M-6 6q0-8 6-8t6 8z" fill="${SHIRT[k%SHIRT.length]}"/><circle cy="-5" r="4.2" fill="${SKIN[(k*3+1)%SKIN.length]}"/><path d="M-4.2 -6.5q4.2-4.5 8.4 0" fill="${k%3?"#3a2316":"#7a5a3a"}" opacity=".85"/></g>`;
const standing=(x,y,s,o={})=>`<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(2)})"><ellipse cy="16" rx="6" ry="2" fill="#000" opacity=".18"/><path d="M-3.5 9v7M3.5 9v7" stroke="#2a2420" stroke-width="2.6" stroke-linecap="round"/><path d="M-6 10q0-13 6-13t6 13z" fill="${o.shirt||"#f6f1e6"}"/>${o.apron?`<path d="M-4.5 2h9v9h-9z" fill="${o.apron}"/>`:""}<circle cy="-7" r="4.4" fill="${o.skin||"#e0a77c"}"/>${o.hat?`<path d="M-4 -10q4-8 8 0z" fill="#fff" stroke="#ccc" stroke-width=".5"/>`:o.bald?`<ellipse cx="-1.3" cy="-9.4" rx="1.6" ry=".8" fill="#fff" opacity=".6"/>`:`<path d="M-4.4 -8.5q4.4-5 8.8 0" fill="#3a2316"/>`}</g>`;

/* ---------- CCTV: one fixed camera per room, looking down from a high corner ---------- */
const FAR=78,NEAR=240,FW=236,NW=420;
const P=(u,v)=>{const w=FW+(NW-FW)*v;return[180+(u-.5)*w,FAR+v*(NEAR-FAR),.6+.55*v]};
function roomBg(r,camId,light,pre){const d=st.m.decor[r],fine=r=="fine",moon=M.unlockOn(st,r,"moon"),orca=M.unlockOn(st,r,"orca")&&((r=="pizza"&&camId=="long")||(r=="fine"&&camId=="dining"));
 const wall=moon?"#3b3f4a":fine?"#5a2b2b":"#e9d6b4",wall2=moon?"#2d3038":fine?"#46201f":"#d9bf95",floorC=moon?"#8a8a86":fine?"#4a2e1f":"#b8643c";let g="";
 g+=`<defs><linearGradient id="${pre}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wall}"/><stop offset="1" stop-color="${wall2}"/></linearGradient><radialGradient id="${pre}glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
 <linearGradient id="${pre}tank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb3d9"/><stop offset="1" stop-color="#0c4a6e"/></linearGradient></defs>`;
 g+=`<rect width="360" height="${FAR+2}" fill="url(#${pre}w)"/>`;
 /* windows or the moon's view of Earth */
 if(moon)g+=`<rect x="40" y="14" width="280" height="50" rx="25" fill="#05060c" stroke="#9aa3ad" stroke-width="3"/>${Array.from({length:26},(_,i)=>`<circle cx="${50+((i*67)%260)}" cy="${20+((i*29)%40)}" r="${i%5?0.7:1.2}" fill="#fff"/>`).join("")}<circle cx="250" cy="38" r="15" fill="#2f6fbf"/><path d="M240 32q8-4 12 4t10 2" stroke="#4e9a4a" stroke-width="5" fill="none"/>`;
 else if(camId!="kitchen"&&camId!="oven"&&camId!="cellar")for(let i=0;i<3;i++)g+=`<rect x="${52+i*100}" y="14" width="56" height="44" rx="3" fill="${light=="closed"?"#1d2330":light=="prep"?"#cfe3ee":"#26304a"}" stroke="${fine?"#2a1210":"#7a4a2a"}" stroke-width="3"/><path d="M${80+i*100} 14v44M${52+i*100} 36h56" stroke="${fine?"#2a1210":"#7a4a2a"}" stroke-width="2"/>`;
 /* floor */
 g+=`<path d="M${180-FW/2} ${FAR}H${180+FW/2}L${180+NW/2} ${NEAR}H${180-NW/2}z" fill="${floorC}"/>`;
 if(!moon)for(let i=1;i<9;i++){const[x1,y1]=P(i/9,0),[x2,y2]=P(i/9,1);g+=`<path d="M${f1(x1)} ${y1}L${f1(x2)} ${y2}" stroke="#000" stroke-opacity="${fine?.18:.12}" stroke-width="1"/>`}
 if(!moon&&!fine)for(let j=1;j<6;j++){const[,y]=P(0,j/6);g+=`<path d="M0 ${f1(y)}H360" stroke="#000" stroke-opacity=".1"/>`}
 if(moon)for(let i=0;i<7;i++)g+=`<ellipse cx="${30+i*55}" cy="${110+(i%3)*40}" rx="${10+(i%4)*5}" ry="${4+(i%3)*2}" fill="#6f6f6b" opacity=".6"/>`;
 g+=`<rect y="${FAR-2}" width="360" height="5" fill="#000" opacity=".18"/>`;
 if(camId=="dining"||camId=="long"||camId=="private"){
  /* art on the walls */
  const art=moon?0:d.art||0;for(let i=0;i<art;i++){const x=18+i*86+(i>1?12:0);g+=`<rect x="${x}" y="${20+(i%2)*6}" width="${22+i*2}" height="28" fill="${["#c9922f","#3d6b3a","#6b2a4a","#2c5a5a"][i]}" stroke="#d4af37" stroke-width="2.5"/>`}
  /* lighting: pendants with glow */
  const L=d.light||0;for(let i=0;i<=L+1;i++){const x=40+i*(280/(L+1||1));g+=`<path d="M${f1(x)} 0v${16+(i%2)*6}" stroke="#2a1a10"/><path d="M${f1(x-7)} ${22+(i%2)*6}q7-10 14 0z" fill="${fine?"#c9a35a":"#2f2f38"}"/>${light=="service"?`<circle cx="${f1(x)}" cy="${28+(i%2)*6}" r="${22+L*6}" fill="url(#${pre}glow)"/>`:""}`}
  /* music: speakers */
  if((d.music||0)>=1)g+=`<rect x="4" y="8" width="10" height="16" rx="2" fill="#222"/><rect x="346" y="8" width="10" height="16" rx="2" fill="#222"/>`;
  /* furniture: a banquette along the back wall */
  if((d.furn||0)>=2)g+=`<path d="M${180-FW/2+6} ${FAR-14}h${FW-12}v16h-${FW-12}z" fill="${fine?"#7a1f2b":"#3d6b3a"}" opacity=".9"/>`;
  /* plants in the corners */
  const pl=d.plants||0;const pot=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0h14l-2 10h-10z" fill="#b4532d"/>${[0,1,2,3,4].map(i=>`<ellipse cx="${(i-2)*4}" cy="${-6-(i%2)*6}" rx="5" ry="9" fill="${i%2?"#3d6b3a":"#5f8f4e"}" transform="rotate(${(i-2)*18} ${(i-2)*4} ${-6})"/>`).join("")}</g>`;
  if(pl>=1)g+=pot(20,FAR+6,1.1);if(pl>=2)g+=pot(340,FAR+6,1.1);if(pl>=3)g+=pot(12,212,1.7);if(pl>=4)g+=pot(348,212,1.7)}
 if(orca){const[x1,y1]=P(.18,.2),[x2,y2]=P(.82,.75);g+=`<rect x="${f1(x1)}" y="${f1(y1-60)}" width="${f1(x2-x1)}" height="${f1(y2-y1+60)}" rx="6" fill="url(#${pre}tank)" stroke="#cfe8f3" stroke-width="3" opacity=".92"/>${Array.from({length:8},(_,i)=>`<circle cx="${f1(x1+12+i*((x2-x1-24)/7))}" cy="${f1(y2-8-(i%3)*14)}" r="${1.5+(i%3)}" fill="#fff" opacity=".5"/>`).join("")}`}
 if(camId=="bar"){g+=`<rect x="20" y="10" width="320" height="56" fill="#3a2316" opacity=".55"/>${[0,1,2].map(j=>`<path d="M24 ${24+j*18}H336" stroke="#c9a35a" stroke-width="2"/>`).join("")}${Array.from({length:42},(_,i)=>{const j=Math.floor(i/14),x=30+(i%14)*22;return`<rect x="${x}" y="${12+j*18}" width="6" height="12" rx="2" fill="${["#3d6b3a","#6b2a4a","#c9922f","#2c5a5a","#e8e1d2"][i%5]}"/>`}).join("")}
  <path d="M10 150 L350 150 L360 182 L0 182z" fill="${fine?"#2a1a12":"#6e4226"}"/><rect x="0" y="182" width="360" height="10" fill="#000" opacity=".25"/><path d="M10 150H350" stroke="#c9a35a" stroke-width="3"/>`}
 if(camId=="kitchen"){g+=`<rect x="0" y="0" width="360" height="${FAR}" fill="#cfd5d6"/>${Array.from({length:12},(_,i)=>`<path d="M${i*30} 0v${FAR}" stroke="#b5bcbe"/>`).join("")}<rect x="30" y="40" width="300" height="34" fill="#5b6266"/><rect x="40" y="2" width="280" height="22" fill="#8d9599"/>
  ${[0,1,2,3,4,5].map(i=>`<circle cx="${60+i*48}" cy="58" r="9" fill="#2a2a2a"/>`).join("")}<path d="M0 196H360V240H0z" fill="#aeb6b9"/><path d="M0 196H360" stroke="#e5eaec" stroke-width="4"/>${[0,1,2,3].map(i=>`<rect x="${40+i*80}" y="176" width="30" height="5" fill="#ff8a3d" opacity=".55"/>`).join("")}<path d="M20 170H340" stroke="#888" stroke-width="2"/>`}
 if(camId=="oven"){g+=`<rect x="0" y="0" width="360" height="${FAR}" fill="#c9b9a0"/><path d="M90 150Q90 40 180 40T270 150z" fill="#a35a3a" stroke="#6e3a24" stroke-width="4"/>${Array.from({length:18},(_,i)=>`<path d="M${100+i*9.5} ${150-Math.sin(i/17*Math.PI)*100}l4 6" stroke="#7a3a24" stroke-width="1.5"/>`).join("")}<path d="M140 150q0-38 40-38t40 38z" fill="#1a0d08"/>
  <rect x="40" y="196" width="280" height="40" fill="#e8e1d2"/><path d="M40 196H320" stroke="#b5a98f" stroke-width="3"/>${[0,1,2,3,4].map(i=>`<circle cx="${70+i*55}" cy="214" r="9" fill="#f3e3c7" stroke="#d9c19a"/>`).join("")}`}
 if(camId=="cellar"){g+=`<rect x="0" y="0" width="360" height="240" fill="#2a1a12"/>${[0,1,2,3].map(j=>`<path d="M10 ${40+j*44}H350" stroke="#6e4226" stroke-width="5"/>${Array.from({length:22},(_,i)=>`<circle cx="${22+i*15}" cy="${30+j*44}" r="5" fill="${["#3d1a1a","#5a2a3a","#c9c08a","#3d1a1a","#e8d9a0"][(i+j)%5]}" stroke="#111"/>`).join("")}`).join("")}<text x="300" y="225" fill="#9fd" font-size="11" font-family="monospace">14°C 70%</text>`}
 return g}
/* tables in a room camera, with guests, plates and glasses matching the bill */
function camTables(r,camId,fl,t){const room=M.ROOMS[r].find(x=>x[0]==camId);if(!room)return"";const[, ,rx,ry,rw,rh]=room;let back="",front="";
 const tabs=fl.tabs.filter(x=>x.room==camId).map(x=>{const u=(x.x+x.w/2-rx)/rw,v=(x.y+x.h/2-ry)/rh;return{x,u:.08+.84*u,v:.12+.8*v}}).sort((a,b)=>a.v-b.v);
 const fine=r=="fine";let out="";
 for(const{x,u,v}of tabs){const[cx,cy,s]=P(u,v),tw=Math.max(16,(x.w/rw)*(FW+(NW-FW)*v)*.8),th=tw*.42*(x.shape=="c"?1.1:1),p=x.p,n=p?Math.min(p.n,x.seats):0;
  const chairs=[];for(let i=0;i<x.seats;i++){const a=(i+.5)/x.seats*Math.PI*2;chairs.push({a,x:cx+Math.cos(a)*(tw/2+5*s),y:cy+Math.sin(a)*(th/2+4*s)})}
  let g="";
  for(const[i,c]of chairs.entries())if(Math.sin(c.a)<0){g+=`<ellipse cx="${f1(c.x)}" cy="${f1(c.y)}" rx="${f1(4*s)}" ry="${f1(2.6*s)}" fill="#2a1a10" opacity=".7"/>`;if(i<n)g+=seated(c.x,c.y-2*s,s*.95,(p.a/1e4|0)+i)}
  g+=x.shape=="c"?`<ellipse cx="${f1(cx)}" cy="${f1(cy+2)}" rx="${f1(tw/2)}" ry="${f1(th/2)}" fill="#000" opacity=".2"/><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(tw/2)}" ry="${f1(th/2)}" fill="${fine?"#f7f1e6":"#8a5634"}" stroke="${fine?"#d9cfbf":"#5a3420"}"/>`
   :`<rect x="${f1(cx-tw/2)}" y="${f1(cy-th/2+2)}" width="${f1(tw)}" height="${f1(th)}" rx="3" fill="#000" opacity=".2"/><rect x="${f1(cx-tw/2)}" y="${f1(cy-th/2)}" width="${f1(tw)}" height="${f1(th)}" rx="3" fill="${fine?"#f7f1e6":"#8a5634"}" stroke="${fine?"#d9cfbf":"#5a3420"}"/>`;
  if(fine)g+=`<rect x="${f1(cx-1)}" y="${f1(cy-5*s)}" width="2" height="${f1(4*s)}" fill="#fff8e0"/><circle cx="${f1(cx)}" cy="${f1(cy-6*s)}" r="${f1(1.6*s+Math.sin(t/180+cx)*.3)}" fill="#ffcf5a"/>`;
  if(p&&x.lines){const it=[];for(const l of x.lines){const k=l.course;for(let q=0;q<l.q&&it.length<14;q++)it.push(k=="wine"?"bottle":k=="drink"?"glass":k=="bill"?null:(l.id&&/marg|diav|funghi/.test(l.id)&&x.stage=="main")?"pizza":x.stage==k||(k=="main"&&x.stage=="main")||(k=="ent"&&x.stage=="ent")||(k=="des"&&x.stage=="des")?"plate":null)}
   const shown=it.filter(Boolean);shown.forEach((k,i)=>{const a=(i+.5)/Math.max(1,shown.length)*Math.PI*2,px=cx+Math.cos(a)*tw*.3,py=cy+Math.sin(a)*th*.28;
    g+=k=="glass"?`<rect x="${f1(px-1)}" y="${f1(py-5*s)}" width="${f1(2.2*s)}" height="${f1(5*s)}" rx=".6" fill="#f3c9a8" opacity=".85" stroke="#fff" stroke-width=".4"/>`:k=="bottle"?`<rect x="${f1(px-1.6*s)}" y="${f1(py-9*s)}" width="${f1(3.2*s)}" height="${f1(9*s)}" rx="1" fill="#3d1a1a"/>`
     :k=="pizza"?`<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(4.2*s)}" fill="#e8b66a" stroke="#b4532d" stroke-width="1.2"/><circle cx="${f1(px-1)}" cy="${f1(py)}" r="${f1(1.2*s)}" fill="#a8321f"/>`:`<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(3.6*s)}" ry="${f1(2.2*s)}" fill="#fff" stroke="#ccc" stroke-width=".5"/><ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(1.8*s)}" ry="${f1(1*s)}" fill="${x.stage=="des"?"#6b3a24":"#c9922f"}"/>`});
   if(x.stage=="bill")g+=`<rect x="${f1(cx+tw*.15)}" y="${f1(cy-2)}" width="${f1(7*s)}" height="${f1(4*s)}" fill="#1a1a1a"/>`}
  for(const[i,c]of chairs.entries())if(Math.sin(c.a)>=0){g+=`<ellipse cx="${f1(c.x)}" cy="${f1(c.y+3*s)}" rx="${f1(4.5*s)}" ry="${f1(2.8*s)}" fill="#2a1a10" opacity=".75"/>`;if(i<n)g+=seated(c.x,c.y,s,(p.a/1e4|0)+i)}
  if(talk===x.id)g+=`<g class="g-talk"><path d="M${f1(cx-9*s)} ${f1(cy-th/2-30*s)}h${f1(18*s)}a3 3 0 0 1 3 3v${f1(7*s)}a3 3 0 0 1-3 3h${f1(-10*s)}l-4 ${f1(4*s)}v${f1(-4*s)}h-4a3 3 0 0 1-3-3v${f1(-7*s)}a3 3 0 0 1 3-3z" fill="#fff" opacity=".92"/><text x="${f1(cx)}" y="${f1(cy-th/2-21*s)}" text-anchor="middle" font-size="${f1(9*s)}" fill="#333" font-family="monospace">…</text></g>`;
  if(hl===x.id)g+=`<ellipse class="g-hl" cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(tw/2+14*s)}" ry="${f1(th/2+12*s)}" fill="none" stroke="#ffd34d" stroke-width="2.5"/>`;
  g+=`<text x="${f1(cx)}" y="${f1(cy+th/2+16*s)}" text-anchor="middle" font-size="${f1(7*s)}" fill="#fff" opacity=".75" font-family="monospace">T${x.id}</text>`;
  out+=g}
 return out}
/* moving staff, placed by time so it looks the same on every redraw */
function walkers(r,camId,fl,t,live){if(!live)return"";const busy=SAM.busyNight(r,SAM.syd(t).dow),ro=st.m.roster[r][busy?"busy":"quiet"];let g="";
 const room=M.ROOMS[r].find(x=>x[0]==camId);
 if(room&&(camId=="dining"||camId=="long"||camId=="private")){const tabs=fl.tabs.filter(x=>x.room==camId);if(!tabs.length)return"";const[, ,rx,ry,rw,rh]=room;
  const n=camId=="dining"?Math.max(1,ro.waiter-1):1;for(let i=0;i<n;i++){const seg=Math.floor(t/7000+i*.37),fr=(t/7000+i*.37)%1,pick=k=>tabs[(SAM.h32("w"+i+k)%tabs.length)],a=pick(seg),b=pick(seg+1);
   const pos=tb=>[.08+.84*(tb.x+tb.w/2-rx)/rw,.12+.8*(tb.y+tb.h-ry)/rh+.06],[u1,v1]=pos(a),[u2,v2]=pos(b),e=fr<.6?fr/.6:1,ee=e*e*(3-2*e),[x,y,s]=P(u1+(u2-u1)*ee,Math.min(.98,v1+(v2-v1)*ee));
   g+=standing(x,y-8*s,s*.95,{shirt:"#f6f1e6",apron:"#1a1a1a",skin:SKIN[(i*2+3)%SKIN.length]})}
  if(camId=="dining"&&Math.floor(t/45000)%3==0){const fr=(t/45000)%1,[x,y,s]=P(.1+.8*fr,.9);g+=standing(x,y-8*s,s,{shirt:"#2f2f38",skin:"#e6aa80",bald:true})+`<text x="${f1(x)}" y="${f1(y-28*s)}" text-anchor="middle" font-size="7" fill="#fff" font-family="monospace">BLAKE</text>`}}
 if(camId=="bar"){const n=ro.bar||1;for(let i=0;i<n;i++){const x=70+((t/3000+i*1.7)%1<.5?(t/3000+i*1.7)%1*2:2-((t/3000+i*1.7)%1)*2)*220,s=1.1;g+=standing(x,118,s,{shirt:"#2f2f38",apron:"#6b2a4a",skin:SKIN[(i*4+2)%SKIN.length]})}}
 if(camId=="kitchen"){const n=(ro.line||1)+(ro.larder||0);for(let i=0;i<n;i++){const x=60+i*(240/Math.max(1,n-1||1))+Math.sin(t/600+i)*8;g+=standing(x,120,1.25,{shirt:"#fff",apron:"#e8e1d2",hat:true,skin:SKIN[(i*5+1)%SKIN.length]})}
  for(let i=0;i<6;i++)g+=`<path d="M${60+i*48-5} 50q5-${6+Math.sin(t/120+i)*3} 10 0" fill="#ff8a3d" opacity=".8"/>`}
 if(camId=="oven"){const n=ro.pizza||1;for(let i=0;i<n;i++)g+=standing(120+i*120+Math.sin(t/900+i)*14,168,1.3,{shirt:"#fff",apron:"#b4532d",skin:SKIN[(i*3+4)%SKIN.length]})}
 return g}
function camDyn(r,camId,fl,t,live,light){let g="";const orca=M.unlockOn(st,r,"orca")&&((r=="pizza"&&camId=="long")||(r=="fine"&&camId=="dining"));
 if(orca){const[x1,y1]=P(.18,.2),[x2]=P(.82,.75),k=(t/9000)%2,dir=k<1?1:-1,ox=x1+20+(k<1?k:2-k)*(x2-x1-60),oy=y1-30+Math.sin(t/1500)*6;
  g+=`<g transform="translate(${f1(ox)} ${f1(oy)}) scale(${dir} 1)"><path d="M-26 0q10-12 34-8q14 2 20 8q-6 8-20 9q-24 3-34-9z" fill="#111"/><path d="M-26 0l-10-8v16z" fill="#111"/><path d="M-4 -9l6-12 4 12z" fill="#111"/><ellipse cx="18" cy="-3" rx="5" ry="2.4" fill="#fff"/><path d="M-10 3q14 6 32 1" stroke="#fff" stroke-width="3" fill="none"/></g>`}
 g+=camTables(r,camId,fl,t);
 if(camId=="bar"){const bt=fl.tabs.filter(x=>x.room=="bar");let k=0;for(const x of bt)for(let i=0;i<2;i++){const sx=50+k*48;if(x.p&&i<x.p.n){g+=seated(sx,164,1.35,(x.p.a/1e4|0)+i)+`<rect x="${sx+8}" y="146" width="3" height="7" fill="#f3c9a8"/>`}g+=`<ellipse cx="${sx}" cy="186" rx="9" ry="3" fill="#2a1a10"/>`;k++}}
 g+=walkers(r,camId,fl,t,live);
 if(camId=="kitchen"){const q=fl.tabs.filter(x=>x.stage=="ent"||x.stage=="main").length;for(let i=0;i<Math.min(14,q);i++)g+=`<rect x="${28+i*22}" y="152" width="16" height="20" fill="#fffbe8" stroke="#aaa" stroke-width=".5"/><path d="M${31+i*22} 158h10M${31+i*22} 162h8M${31+i*22} 166h9" stroke="#555" stroke-width=".8"/>`;
  g+=`<text x="12" y="230" fill="#123" font-size="10" font-family="monospace">TICKETS ON THE RAIL: ${q}</text>`}
 if(camId=="oven"){const pz=fl.tabs.filter(x=>x.stage=="main"&&x.lines&&x.lines.some(l=>/marg|diav|funghi/.test(l.id))).length;const glow=.55+.25*Math.sin(t/140);
  g+=`<path d="M146 150q0-32 34-32t34 32z" fill="#ff7a2a" opacity="${live?glow.toFixed(2):.1}"/>`;for(let i=0;i<Math.min(4,pz);i++)g+=`<ellipse cx="${160+i*12}" cy="146" rx="7" ry="2.6" fill="#e8b66a" stroke="#a8321f"/>`;
  g+=`<text x="12" y="230" fill="#3a2316" font-size="10" font-family="monospace">PIZZAS IN THE OVEN: ${Math.min(4,pz)}</text>`}
 if(camId=="cellar"&&live&&Math.floor(t/20000)%2==0){const fr=(t/20000)%1;g+=standing(40+fr*280,206,1.4,{shirt:"#2f2f38",apron:"#6b2a4a",skin:"#c68863"})}
 if(light=="closed")g+=`<rect width="360" height="240" fill="#020512" opacity=".66"/>`;else if(light=="prep")g+=`<rect width="360" height="240" fill="#bfd9ff" opacity=".12"/>`;else g+=`<rect width="360" height="240" fill="#ff9a3a" opacity="${r=="fine"?.1:.06}"/>`;
 return g}
function miniMap(r,camId){const rooms=M.ROOMS[r],cams=M.CAMS[r];
 return`<svg class="g-mm" viewBox="0 0 360 410" role="group" aria-label="Map of the venue: tap a room to see its camera">${rooms.map(([id,n,x,y,w,h])=>{const ci=cams.findIndex(c=>c[0]==id);
  return`<g class="g-mmr${cams[cam]&&cams[cam][0]==id?" on":""}" data-cam="${ci}" role="button" tabindex="0" aria-label="${n}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x+w/2}" y="${y+h/2+9}" text-anchor="middle">${n}</text></g>`}).join("")}
  ${r=="pizza"?`<g class="g-mmr${camId=="oven"?" on":""}" data-cam="4" role="button" tabindex="0" aria-label="Pizza oven"><circle cx="305" cy="350" r="26"/><text x="305" y="358" text-anchor="middle">Oven</text></g>`:""}</svg>`}

/* ---------- the Cameras tab (home) ---------- */
function cams(){const r=rid(),list=M.CAMS[r];cam=Math.min(cam,list.length-1);const mo=moment(r);
 const R=st.r[r],h=R.hist[0],s=mo.s,away=welcome;welcome=null;
 shell(`${away?awayCard(away):""}
 <div class="g-cols"><div class="g-camwrap">
 <div class="cctv" id="cctv"><svg id="camSvg" viewBox="0 0 360 240" role="img" aria-label="Camera ${cam+1}: ${list[cam][1]}"><g id="camBg"></g><g id="camDyn"></g></svg>
  <div class="cc-ov" aria-hidden="true"><span class="cc-tl">CAM 0${cam+1} · ${list[cam][1].toUpperCase()}</span><span class="cc-tr"><i></i>REC</span><span class="cc-bl" id="ccTime"></span><span class="cc-br" id="ccMode"></span><span class="cc-sub" id="ccSub" aria-live="off"></span></div></div>
 <div class="g-camnav"><button id="camPrev" aria-label="Previous camera">‹</button><div class="g-dots">${list.map((c,i)=>`<button data-i="${i}" class="${i==cam?"on":""}" aria-label="${c[1]}"${i==cam?' aria-current="true"':""}><span>${c[1]}</span></button>`).join("")}</div><button id="camNext" aria-label="Next camera">›</button></div>
 ${!s.open&&h?`<div class="w-seg g-cmode"><button data-m="replay" class="${camMode!=="room"?"on":""}">Replay last night</button><button data-m="room" class="${camMode==="room"?"on":""}">The room now</button></div>`:""}</div>
 <div class="g-side"><div class="g-mapbox"><span class="g-h5">The venue · tap a room</span>${miniMap(r,list[cam][0])}</div><div class="pad">${nightCard(r,mo)}${complaintCard(r,mo)}${ideasCard()}</div></div></div>`);
 const on=v=>v.querySelector(".g-dots button.on");setTimeout(()=>{const b=on(V());if(b)b.scrollIntoView({block:"nearest",inline:"center"})},0);
 const v=V(),bg=v.querySelector("#camBg"),dyn=v.querySelector("#camDyn"),ct=v.querySelector("#ccTime"),cm=v.querySelector("#ccMode"),sub=v.querySelector("#ccSub");let fl=null,lt=0,light=lightOf(mo);
 const camId=()=>list[cam][0];bg.innerHTML=roomBg(r,camId(),light,"c");
 const frame=()=>{const mo=moment(r),now=Date.now();if(!fl||now-lt>(mo.live?3000:400)){fl=M.floor(st,r,mo.svc,mo.vt);lt=now;const nl=lightOf(mo);if(nl!==light){light=nl;bg.innerHTML=roomBg(r,camId(),light,"c")}}
  const heard=overheard(r,camId(),fl,!!(mo.live||mo.replay));talk=heard&&heard.id;sub.textContent=heard?heard.text:"";sub.classList.toggle("on",!!heard);
  dyn.innerHTML=camDyn(r,camId(),fl,mo.vt,!!(mo.live||mo.replay),light);const sp=SAM.syd(mo.vt),sec=String(new Date(mo.vt).getSeconds()).padStart(2,"0");
  ct.textContent=`${sp.ymd.split("-").reverse().join("/")} ${String(sp.h).padStart(2,"0")}:${String(sp.m).padStart(2,"0")}:${sec}`;cm.textContent=mo.live?"● LIVE":mo.replay?`REPLAY ${SPEED}×`:light=="prep"?"PREP":"CLOSED"};
 frame();every(frame,mo.live?250:160);
 const go=i=>{cam=(i+list.length)%list.length;hl=hl&&M.layout(r,st).find(x=>x.id===hl&&x.room===list[cam][0])?hl:null;cams();setMood()};
 v.querySelector("#camPrev").onclick=()=>go(cam-1);v.querySelector("#camNext").onclick=()=>go(cam+1);v.querySelectorAll(".g-dots button").forEach(b=>b.onclick=()=>go(+b.dataset.i));
 v.querySelectorAll(".g-mmr").forEach(g=>{const f=()=>{const i=+g.dataset.cam;if(i>=0)go(i)};g.onclick=f;g.onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();f()}}});
 const cc=v.querySelector("#cctv");let x0=null;cc.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true});cc.addEventListener("touchend",e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)go(cam+(dx<0?1:-1))});
 v.querySelectorAll(".g-cmode button").forEach(b=>b.onclick=()=>{camMode=b.dataset.m=="room"?"room":null;cams()});
 bindAway(v);bindIdeas(v);bindComplaint(v)}
/* ---------- the writing bank on the cameras: overheard lines at tables, shouts in the kitchen, one small complaint a night ---------- */
const hasBank=()=>typeof BANK!="undefined";
// what the camera's microphone picks up right now: a line from one occupied table every eight seconds (real time, so replays stay readable)
function overheard(r,camId,fl,live){if(!live||!hasBank()||!fl)return null;const slot=Math.floor(Date.now()/8000),fresh=Date.now()%8000<6500;if(!fresh)return null;
 if(camId=="kitchen"||camId=="oven"){const L=BANK.shouts;return{id:null,text:"“"+L[SAM.h32("sh"+slot)%L.length]+"”"}}
 const G=r=="fine"?BANK.margine:BANK.pronto,sell=()=>({id:null,text:`${r=="fine"?"Sommelier":"Waiter"}: “${G.upsell[SAM.h32("up"+slot)%G.upsell.length]}”`});
 if(G&&(camId=="cellar"||(camId=="bar"&&SAM.h32("ub"+slot)%2)))return sell();
 const tabs=fl.tabs.filter(x=>x.room==camId&&x.p&&x.stage!="empty"&&x.stage!="reset");if(!tabs.length)return null;
 const tb=tabs[SAM.h32("ov"+slot+camId)%tabs.length],type=tb.p.type,L=BANK.overheard[type]||BANK.overheard.regular,reg=regularAt(r,tb);
 if(reg)return{id:camId=="bar"?null:tb.id,text:`T${tb.id} · ${reg.name.replace(/ \(.*\)$/,"")}: “${reg.chat[SAM.h32("rc"+slot+tb.id)%reg.chat.length]}”`};
 return{id:camId=="bar"?null:tb.id,text:`T${tb.id} · ${M.TYPES[type]?M.TYPES[type].n:"Diners"}: “${L[SAM.h32("ol"+slot+tb.id)%L.length]}”`}}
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
  box.querySelector(".g-cmpo").outerHTML=`<p class="g-cmpr"><b>${esc(o.do)}</b><br>${esc(o.then)}${x.s?`<br><span class="small">${fx(o)}</span>`:""}</p>`})}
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
 return`<section class="w-card g-rev g-cel"><h4>On the wine list tonight</h4>${out.map(w=>`<blockquote><p><b>${esc(w.name)}</b> · ${esc(w.grape)}, ${esc(w.from)}. ${esc(w.note)}</p><cite>${w.glass?"By the glass":"Bottle only"}${w.cellar?" · from the cellar":""}</cite></blockquote>`).join("")}<p class="small mute">A new three each day.</p></section>`}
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
function nightCard(r,mo){const R=st.r[r],svc=mo.svc,c=REST[r];if(!svc){const n=SAM.nextOpen(st,r);return`<section class="w-card g-night"><h4>${esc(mo.s.label)}</h4><p class="small">${n?`Blake opens ${c.name} at ${SAM.clock(n.sp)} ${n.sp.ymd===SAM.syd(Date.now()).ymd?"today":SAM.DAYN[n.sp.dow]}.`:""} Prep starts about two hours before. Every figure in Mise is a made-up game number.</p></section>`}
 const best=topDish(r,svc.dish),nm=best?dishName(r,best[0]):null;
 return`<section class="w-card g-night">${roomPhoto(r)}<div class="w-sech"><h4>${mo.live?"Tonight so far":`Last night · ${SAM.DAYN[SAM.syd(svc.start).dow]}`}</h4><a class="w-link" href="#sam-floor">Floor plan</a></div>
 <div class="w-mini three"><div><span>Guests</span><b>${n0(svc.covers)}</b></div><div><span>Walked out</span><b>${n0(svc.lost)}</b></div><div><span>Spend a head</span><b>${m0(svc.covers?svc.rev/svc.covers:0)}</b></div><div><span>Takings</span><b>${m0(svc.rev)}</b></div><div><span>Food and drink cost</span><b>${m0(svc.food)}</b></div><div><span>Best seller</span><b class="g-small">${nm?esc(nm):"–"}</b></div></div></section>`}
function topDish(r,dish){const food=new Set(M.MENU[r].filter(d=>d.course!="drink").map(d=>d.id));return Object.entries(dish||{}).filter(([k])=>food.has(k)).sort((a,b)=>b[1]-a[1])[0]}
function dishName(r,id){if(id.startsWith("w:")||id.startsWith("g:")){const w=M.WINE[r].find(x=>x.id===id.slice(2));return w?w.name+(id[0]=="g"?" (glass)":" (bottle)"):id}const d=M.MENU[r].find(x=>x.id===id);return d?d.name:id}

/* ---------- while you were away, and Blake's ideas ---------- */
function awayCard(a){if(a.first)return`<section class="w-card g-away" id="gAway"><div class="g-blake">${U.samFace("happy")}<div><h4>Welcome to Mise</h4><p class="small">I'm Blake. I run Trattoria Pronto and Il Margine for you and Frank. The cameras show the room live when we're open, and last night at speed when we're not. Tap Floor to see every table, and what's on its bill.</p></div></div><button class="w-btn full" id="gAwayOk">Show me the room</button></section>`;
 const x=a.away;if(!x||!x.services)return"";const by=x.by||{};
 const row=r=>{const b=by[r];if(!b)return"";const best=topDish(r,b.dish);return`<div class="g-awr"><b>${REST[r].name}</b><span>${b.services} ${b.services>1?"services":"service"} · ${n0(b.covers)} guests · ${m0(b.rev)} takings${b.lost?` · ${n0(b.lost)} walked out`:""}${best?` · best seller ${esc(dishName(r,best[0]))}`:""}</span></div>`};
 return`<section class="w-card g-away" id="gAway"><div class="g-blake">${U.samFace("happy")}<div><span class="w-kicker">While you were away</span><h4>${n0(x.covers)} guests, ${m0(x.rev)} in takings</h4></div></div>${row("pizza")}${row("fine")}${x.weeks?`<p class="small">I closed the books on ${x.weeks>1?x.weeks+" Mondays":"Monday"} too. <a class="w-link" href="#sam-books-week">Weekly summary</a></p>`:""}<button class="w-btn ghost full" id="gAwayOk">Thanks, Blake</button></section>`}
function bindAway(v){const b=v.querySelector("#gAwayOk");if(b)b.onclick=()=>{const c=v.querySelector("#gAway");if(c)c.remove()}}
function ideasCard(){if(!cached||cached.ver!==st.m.ver||Date.now()-cached.t>6e4)cached={ver:st.m.ver,t:Date.now(),list:M.suggestions(st)};const L=cached.list;
 return`<section class="w-card g-ideas"><h4>Blake's ideas</h4>${L.length?`<p class="small mute">One tap each. Blake tried each change on a normal week's forecast.</p>${L.map((s,i)=>`<div class="g-idea"><div><b>${esc(s.t)}</b><span>About ${s.gain>0?"+":""}${m0(s.gain)} a week</span></div><button class="w-btn" data-i="${i}">Do it</button></div>`).join("")}`:`<p class="small">Blake thinks the settings are about right for now. Check back after a few nights.</p>`}<p class="small mute">Estimates use made-up game numbers. Reviews may shift after a price change.</p></section>`}
function bindIdeas(v){v.querySelectorAll(".g-idea button").forEach(b=>b.onclick=()=>{const s=cached.list[+b.dataset.i];if(!s)return;M.apply(st,s);save();cached=null;toast("Done. Blake starts from the next quarter hour.");show(tab)})}

/* ---------- the Floor tab: a working floor plan, tables coloured by stage ---------- */
function floorTab(){const r=rid(),mo=moment(r);
 shell(`<div class="pad"><div class="g-legend" id="fLeg"></div></div><div class="g-floorbox"><svg id="fSvg" viewBox="0 0 360 410" role="group" aria-label="Floor plan of ${REST[r].name}"></svg></div>
 <div class="pad"><p class="small mute g-fnote" id="fNote"></p><div id="fCard"></div>${!mo.s.open&&st.r[r].hist[0]?`<p class="small mute">Closed now, so this is last night replayed at ${SPEED}× speed.</p>`:""}</div>`);
 const v=V(),svg=v.querySelector("#fSvg"),leg=v.querySelector("#fLeg"),card=v.querySelector("#fCard"),note=v.querySelector("#fNote");
 const draw=()=>{const mo=moment(r),fl=M.floor(st,r,mo.svc,mo.vt),cnt={};for(const x of fl.tabs)cnt[x.stage]=(cnt[x.stage]||0)+1;
  leg.innerHTML=M.STAGES.filter(s=>s[0]!="reset").map(([k,l])=>`<span><i style="background:${STC[k]}"></i>${l} <b>${cnt[k]||0}</b></span>`).join("");
  const sp=SAM.syd(mo.vt);note.textContent=`${mo.live?"Live":mo.replay?"Replay":"Now"} · ${SAM.clock(sp)} · ${fl.served} seated so far${fl.walk?` · ${fl.walk} walked out`:""}${fl.wait.length?` · ${fl.wait.length} waiting`:""}`;
  let g=M.ROOMS[r].map(([id,n,x,y,w,h])=>`<g class="g-room ${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text x="${x+6}" y="${y+h-6}">${n}</text></g>`).join("");
  if(M.unlockOn(st,r,"orca")){g+=r=="pizza"?`<rect x="20" y="318" width="220" height="58" rx="8" fill="#2a8fbf" opacity=".8"/><text x="130" y="352" text-anchor="middle" fill="#fff" font-size="13">Orca tank</text>`:`<circle cx="150" cy="186" r="30" fill="#2a8fbf" opacity=".8"/><text x="150" y="190" text-anchor="middle" fill="#fff" font-size="11">Orca</text>`}
  g+=`<path d="M270 20h70v6h-70z" fill="${r=="pizza"?"#6e4226":"#2a1a12"}"/>`;const k=M.ROOMS[r].find(x=>x[0]=="kitchen");
  g+=`<rect x="${k[2]+8}" y="${k[3]+10}" width="10" height="${k[5]-40}" fill="#b5bcbe"/><text x="${k[2]+13}" y="${k[3]+k[5]/2}" class="g-kt" transform="rotate(-90 ${k[2]+13} ${k[3]+k[5]/2})" text-anchor="middle">PASS</text>${[0,1,2,3].map(i=>`<circle cx="${k[2]+60}" cy="${k[3]+30+i*30}" r="8" fill="none" stroke="#8d9599" stroke-width="3"/>`).join("")}${r=="pizza"?`<path d="M${k[2]+34} ${k[3]+k[5]-40}a22 22 0 0 1 44 0z" fill="#a35a3a"/><text x="${k[2]+56}" y="${k[3]+k[5]-28}" text-anchor="middle" class="g-kt">OVEN</text>`:""}`;
  for(const x of fl.tabs){const c=STC[x.stage],on=sel===x.id,cx=x.x+x.w/2,cy=x.y+x.h/2;
   g+=`<g class="g-tab${on?" on":""}" data-id="${x.id}" role="button" tabindex="0" aria-label="Table ${x.id}, ${x.seats} seats, ${M.STAGES.find(s=>s[0]==x.stage)[1]}">${x.shape=="c"?`<circle cx="${cx}" cy="${cy}" r="${x.w/2}" fill="${c}"/>`:`<rect x="${x.x}" y="${x.y}" width="${x.w}" height="${x.h}" rx="5" fill="${c}"/>`}
    <text x="${cx}" y="${cy-(x.p?1:-4)}" text-anchor="middle" class="g-tno">${x.id}</text>${x.p&&x.stage!="reset"?`<text x="${cx}" y="${cy+9}" text-anchor="middle" class="g-tmin">${x.w>=50?`${x.p.n} guests · `:""}${x.mins}m</text>`:""}</g>`}
  svg.innerHTML=g;svg.querySelectorAll(".g-tab").forEach(el=>{const f=()=>{sel=el.dataset.id;draw()};el.onclick=f;el.onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();f()}}});
  card.innerHTML=tableCard(r,fl.tabs.find(x=>x.id===sel));const w=card.querySelector("#fWatch");if(w)w.onclick=()=>{const tb=fl.tabs.find(x=>x.id===sel);hl=sel;cam=Math.max(0,M.CAMS[r].findIndex(c=>c[0]==tb.room));location.hash="#sam-cams"}};
 draw();every(draw,mo.live?3000:500)}
function tableCard(r,x){if(!x)return`<section class="w-card"><p class="small">Tap a table to see who's there, how long they've been seated and their running bill.</p></section>`;const p=x.p,stg=M.STAGES.find(s=>s[0]==x.stage)[1];
 if(!p||x.stage=="empty")return`<section class="w-card g-tcard"><h4>Table ${x.id} · ${x.seats} seats</h4><p class="small">${x.stage=="reset"?"Being reset for the next party.":"Empty right now."}</p></section>`;
 const T=M.TYPES[p.type],cs={drink:"Drinks",wine:"Wine",ent:"Entrées",main:"Mains",side:"Sides",des:"Dessert",bill:"Extras"};
 return`<section class="w-card g-tcard"><div class="w-sech"><h4>Table ${x.id} · ${p.n} ${p.n>1?"guests":"guest"}</h4><span class="g-stg" style="background:${STC[x.stage]}">${STAGE_ART[x.stage]?artImg("status-"+STAGE_ART[x.stage]+".webp","g-sico",18,18):""}${stg}</span></div>
 <p class="small">${esc(T.n)} · seated ${SAM.clock(SAM.syd(p.s))} · ${x.mins} min</p>${((ch,rg)=>rg?`<p class="g-char">${FACE[rg.name]?artImg(ARTN+"diner-"+FACE[rg.name]+".webp","g-face",56,56):""}<b>${esc(rg.name)}, a regular.</b> ${esc(rg.bio)} <span class="mute">Usually orders: ${esc(rg.orders)}</span></p>`:ch?`<p class="g-char"><b>${esc(ch.name)}.</b> ${esc(ch.description)} <span class="mute">Orders: ${esc(ch.orders)}</span></p>`:"")(hasBank()?characterAt(r,x):null,regularAt(r,x))}
 <ul class="g-bill">${(x.lines||[]).map(l=>`<li><span>${l.q>1?l.q+" × ":""}${esc(l.name)}</span><b>${m2(l.price*l.q)}</b></li>`).join("")||"<li><span>Menus just handed over</span><b></b></li>"}</ul>
 <div class="g-billt"><span>Running bill</span><b>${m2(x.so||0)}</b></div>
 <button class="w-btn full" id="fWatch">Watch on camera</button></section>`}

/* ---------- the Menu tab: menu and wine pricing with game-calculated food cost ---------- */
/* ChatGPT's art batch 2 (art/batch-2/web): dish photos, wine labels, table stage icons and Il Margine room photos */
const ART2="art/batch-2/web/",DISH_ART={garlic:"garlic-bread",marg:"margherita",diav:"salami-pizza",prawn:"seafood-linguine",fish:"market-fish",steak:"steak",tira:"tiramisu",
  agno:"#agnolotti",carpac:"#beef-carpaccio",tart:"#chocolate-tart",risotto:"#mushroom-risotto",osso:"#osso-buco",duck:"#roast-duck",scallop:"#scallop-crudo",tagl:"#truffle-tagliolini",
  burrata:{pizza:"#burrata",fine:"#burrata-heirloom-tomato"},calam:"#fried-calamari",salumi:"#salumi-board",funghi:"#funghi-truffle-pizza",vodka:"#spaghetti-alla-vodka",
  carb:"#carbonara",rocket:"#rocket-parmesan-salad",pots:"#rosemary-potatoes",gelato:"#gelato",lamb:"#lamb-rump",greens:"#charred-greens",affo:"#affogato",
  beer:"#drink-draught-beer",spritz:"#drink-spritz",negroni:"#drink-negroni",martini:"#drink-martini"},
 WINE_ART={pinot:"ora-di-vetro",monte:"piega-del-sasso",verm:"sarta-del-vento",sangio:"poggio-del-rigo",nebb:"filo-di-bruma",amber:"tvalmori"},
 STAGE_ART={seated:"seated",ent:"entrees-out",main:"mains-out",des:"dessert",bill:"bill-requested"};
// "#name" is from the next batch (art/batch-next/web), Il Margine's plates; the portraits there are matched to Grok's regulars by look
// batch 3 added the rest of both menus and the bar drinks; burrata is a different plate at each restaurant
const ARTN="art/batch-next/web/",dishSrc=k=>k[0]=="#"?ARTN+(k.startsWith("#drink-")?"":"dish-")+k.slice(1)+".webp":ART2+"dish-"+k+".webp",
 dishArt=(id,r)=>{const a=DISH_ART[id];return a&&typeof a=="object"?a[r]:a},
 FACE={"Marco Pell":"aldo","Julian Voss (no relation)":"ivo","Nia Sol":"mara","Sera Quinn":"nella","Tomas Reed":"remy","Elira Voss":"rina"};
const artImg=(f,cls,w,h)=>`<img class="${cls}" src="${f.includes("/")?f:ART2+f}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`;
function menuTab(){const r=rid(),ev=SAM.dayEvent(SAM.syd(Date.now()).ymd),v0=M.view(st,r,ev);
 const row=d=>{const it=v0.items.find(x=>x.id===d.id),sh=it.cost/it.p,tag=M.costTag(sh,d.cat);
  return`<li class="g-dish" data-id="${d.id}">${dishArt(d.id,r)?artImg(dishSrc(dishArt(d.id,r)),"g-dimg",56,56):""}<div class="g-dl"><b>${esc(d.name)}${d.sig?` <span class="g-sig">Signature</span>`:""}</b><span>${M.CATN[d.cat]} · costs ${m2(it.cost)} to make · <i class="g-tag ${tag}">${Math.round(sh*100)}% food cost</i></span>
  ${d.ing.cost==null?`<details><summary>Ingredients</summary><p class="small">${Object.entries(d.ing).map(([k,q])=>`${M.PANTRY[k][1]} ${q}×`).join(", ")}. Target for ${M.CATN[d.cat].toLowerCase()}: ${Math.round(M.TARGET[d.cat]*100)}% or less.</p></details>`:""}</div>
  ${pstep("p:"+d.id,it.p,1)}</li>`};
 const wrow=w=>{const x=v0.wines.find(y=>y.id===w.id);return`<li class="g-dish g-wine" data-id="${w.id}">${WINE_ART[w.id]?artImg("wine-"+WINE_ART[w.id]+".webp","g-wimg",36,72):""}<div class="g-dl"><b>${esc(w.name)}${w.odd?` <span class="g-sig odd">Odd bottle</span>`:""}</b><span>${w.style} · costs ${m0(w.cost)} a bottle · bottle <i class="g-tag ${M.costTag(w.cost/x.b,"wine")}">${Math.round(w.cost/x.b*100)}%</i>${w.glass?` · glass <i class="g-tag ${M.costTag(x.gc/x.g,"wine")}">${Math.round(x.gc/x.g*100)}%</i>`:""}</span></div>
  <div class="g-wp"><span>Bottle</span>${pstep("b:"+w.id,x.b,5)}${w.glass?`<span>Glass</span>${pstep("g:"+w.id,x.g,1)}`:""}</div></li>`};
 shell(`<div class="pad"><h2 class="g-h">${REST[r].name} menu</h2><div class="w-card g-fc" id="mFc"></div>
 ${ev=="tomato"?`<p class="g-warn">Tomato prices jumped today, so tomato dishes and pizza dough cost more to make.</p>`:""}
 ${M.COURSES.map(([k,l])=>k=="wine"?`<h3 class="w-h3">${l}</h3><p class="small mute">A bottle pours about ${M.GLASSES} glasses. Selling by the glass earns more per bottle, but an opened bottle has to sell soon.</p><ul class="g-menu">${M.WINE[r].map(wrow).join("")}</ul>`:`<h3 class="w-h3">${l}</h3><ul class="g-menu">${M.MENU[r].filter(d=>d.course==k).map(row).join("")}</ul>`).join("")}
 <p class="small mute">Colour tags: green is at or under the target food cost for that kind of dish, amber is up to 5 points over, red is beyond. All costs and prices are made-up game numbers.</p>
 <button class="w-btn ghost full" id="mReset">Back to Blake's prices</button></div>`);
 const v=V(),fc=()=>{const f=M.forecast(st,r,5),q=M.forecast(st,r,3);v.querySelector("#mFc").innerHTML=`<span class="w-kicker">Blake's forecast</span><div class="w-mini three"><div><span>Spend a head</span><b>${m0(f.m.spend)}</b></div><div><span>Food cost</span><b>${Math.round(f.m.food/f.m.spend*100)}%</b></div><div><span>Price level</span><b>${Math.round(M.priceLevel(st,r)*100)}</b></div><div><span>Friday guests</span><b>${n0(f.covers)}</b></div><div><span>Wednesday guests</span><b>${n0(q.covers)}</b></div><div><span>Week's contribution</span><b>${kf(M.week(st,r))}</b></div></div><p class="small mute">Guests compare your prices with what they think is fair. ${r=="pizza"?"Pronto's guests watch prices closely.":"Il Margine's guests barely notice a few dollars."}</p>`};
 fc();
 v.querySelectorAll(".g-ps").forEach(w=>{const key=w.dataset.k,step=+w.dataset.s,o=w.querySelector("output");w.querySelectorAll("button").forEach(b=>b.onclick=()=>{const[kind,id]=key.split(":"),nv=Math.max(step,+o.dataset.v+ +b.dataset.d*step);
  M.setPrice(st,r,kind=="p"?id:id+":"+(kind=="b"?"bottle":"glass"),nv);save();menuTab();const el=V().querySelector(`.g-ps[data-k="${key}"] button[data-d="${b.dataset.d}"]`);if(el)el.focus()})});
 v.querySelector("#mReset").onclick=()=>{M.resetMenu(st,r);save();menuTab();toast("Prices are back to Blake's defaults.")}}
const pstep=(k,val,step)=>`<div class="g-ps" data-k="${k}" data-s="${step}"><button data-d="-1" aria-label="Lower price">−</button><output data-v="${val}">${m0(val)}</output><button data-d="1" aria-label="Raise price">+</button></div>`;

/* ---------- the Staff tab: roster by role, capacity, morale, training ---------- */
/* ChatGPT's staff portraits (art/staff): each person keeps one face, picked by their place in their role */
const STAFF_ART="art/staff/web/",STAFF_FACES={waiter:["waiter-1","waiter-2","waiter-3","waiter-4","supervisor"],bar:["bartender-1","bartender-2"],
 pizza:["pizza-chef-1","pizza-chef-2"],line:["sous-chef","head-chef"],larder:["larder-chef"],dish:["dishwasher","kitchen-hand"]};
function staffFace(team,p){const fs=STAFF_FACES[p.role];if(!fs)return"";const i=team.filter(q=>q.role===p.role).indexOf(p);
 return`<img class="g-sface" src="${STAFF_ART}${fs[(i<0?0:i)%fs.length]}.webp" alt="" loading="lazy">`}
const moodIcon=m=>`<img class="g-mood" src="${STAFF_ART}mood-${m>=80?"proud":m>=60?"happy":m>=45?"tired":m>=30?"stressed":"fed-up"}.webp" alt="">`;
function staffTab(){const r=rid(),dow=night=="busy"?5:3,f=M.forecast(st,r,dow),cs=f.m.caps,c=REST[r];
 let peak=0;for(let x=c.from;x<c.to-1e-9;x+=.25){const{d}=SAM.demandQ(r,{x,P:c.price.def,dow,rep:st.r[r].rep,ev:"none"});peak=Math.max(peak,d*4*f.m.dm)}
 const team=st.m.team[r],dots=n=>`<span class="g-dots5" aria-label="${n} out of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}</span>`;
 shell(`<div class="pad"><h2 class="g-h">${REST[r].name} staff</h2>
 <div class="w-seg g-night2"><button data-n="busy" class="${night=="busy"?"on":""}">Fri and Sat</button><button data-n="quiet" class="${night=="quiet"?"on":""}">Other nights</button></div>
 <section class="w-card"><div class="w-sech"><h4>Roster by role</h4><span class="small mute">Peak about ${n0(peak)} guests an hour</span></div>
 ${M.ROLES[r].map(R=>{const x=cs.find(y=>y.id===R.id),max=team.filter(p=>p.role===R.id).length,pct=Math.min(100,x.cap/Math.max(1,peak)*100),bn=f.m.bott===R.id;
  return`<div class="g-role${bn?" bn":""}"><div class="g-rl"><b>${R.n}${bn?' <span class="g-bn">Bottleneck</span>':""}</b><span>Handles about ${n0(x.cap)} guests an hour · ${m0(R.pay)}/hr game rate</span><div class="g-bar"><i style="width:${pct}%"></i></div></div>
  <div class="w-stepc g-rs" data-role="${R.id}" data-max="${max}"><button data-d="-1" aria-label="Fewer ${R.n}">−</button><output>${x.count}</output><button data-d="1" aria-label="More ${R.n}">+</button></div></div>`}).join("")}
 ${(()=>{const s=cs.find(y=>y.id=="seats");return`<div class="g-role${f.m.bott=="seats"?" bn":""}"><div class="g-rl"><b>Seats${f.m.bott=="seats"?' <span class="g-bn">Bottleneck</span>':""}</b><span>${s.count} seats turn over about ${n0(s.cap)} guests an hour</span><div class="g-bar"><i style="width:${Math.min(100,s.cap/Math.max(1,peak)*100)}%"></i></div></div></div>`})()}
 <p class="small">${night=="busy"?"Friday":"Wednesday"} forecast: ${n0(f.covers)} guests, ${n0(f.lost)} turned away, casual wages ${m0(f.wages)} (${Math.round(f.wages/Math.max(1,f.rev)*100)}% of takings). Each casual is paid ${7.5} hours a shift, prep and close included.</p></section>
 <section class="w-card"><div class="w-sech"><h4>Morale</h4><b>${moodIcon(st.m.morale[r])}${st.m.morale[r]}/100</b></div><div class="g-bar big"><i style="width:${st.m.morale[r]}%"></i></div><p class="small">Low morale slows everyone down. A staff meal lifts it for a few days.</p><button class="w-btn full" id="sMeal">Shout a staff meal · $320</button></section>
 <section class="w-card"><h4>The team</h4><p class="small mute">The fastest people are rostered first. Upselling helps sell bottles and desserts.</p>
 ${M.ROLES[r].map(R=>`<h5 class="g-h5">${R.n}</h5><ul class="g-team">${team.filter(p=>p.role===R.id).map(p=>`<li>${staffFace(team,p)}<b>${esc(p.name)}</b><span>Speed ${dots(p.speed)}</span>${R.id=="waiter"||R.id=="bar"?`<span>Upsell ${dots(p.upsell)}</span>`:""}
  <div class="g-tr">${p.speed<5?`<button class="g-mini" data-p="${p.id}" data-s="speed">Train speed $450</button>`:""}${(R.id=="waiter"||R.id=="bar")&&p.upsell<5?`<button class="g-mini" data-p="${p.id}" data-s="upsell">Train upselling $450</button>`:""}</div></li>`).join("")}</ul><button class="g-link" data-hire="${R.id}">Hire another ${R.one}</button>`).join("")}
 <p class="small mute">Pay rates here are made-up game numbers. For real rates, look up the current Restaurant Industry Award pay guide on the Fair Work Ombudsman's website.</p></section></div>`);
 const v=V();v.querySelectorAll(".g-night2 button").forEach(b=>b.onclick=()=>{night=b.dataset.n;staffTab()});
 v.querySelectorAll(".g-rs").forEach(w=>{const o=w.querySelector("output");w.querySelectorAll("button").forEach(b=>b.onclick=()=>{const n=+o.textContent+ +b.dataset.d,max=+w.dataset.max;if(n>max){toast(`Hire another first: the team has ${max}.`);return}M.setRoster(st,r,night,w.dataset.role,n);save();staffTab()})});
 twoTap(v.querySelector("#sMeal"),"Tap again to pay $320",()=>{M.staffMeal(st,r);save();toast("Staff meal served. Morale is up.");staffTab()});
 v.querySelectorAll(".g-mini").forEach(b=>twoTap(b,"Tap again: $450",()=>{M.train(st,r,b.dataset.p,b.dataset.s);save();toast("Course booked. Posted to the books as training.");staffTab()}));
 v.querySelectorAll("[data-hire]").forEach(b=>b.onclick=()=>{const p=M.hire(st,r,b.dataset.hire);save();toast(`${p.name} joins the team. Paid only when rostered.`);staffTab()})}

/* ---------- the Decor tab: ambience, upgrades and the silly unlocks ---------- */
function decorTab(){const r=rid(),d=st.m.decor[r],amb=M.ambience(st,r),nw=M.netWorth(st),cash=st.bal["Cash at bank"]||0,cls=st.m.classMode;
 shell(`<div class="pad"><h2 class="g-h">${REST[r].name} decor</h2></div>
 <div class="cctv small"><svg viewBox="0 0 360 240" role="img" aria-label="Preview of the dining room">${roomBg(r,"dining","service","d")}${camDyn(r,"dining",{tabs:M.layout(r,st).map(x=>({...x,stage:"empty"}))},Date.now(),false,"service")}</svg><div class="cc-ov" aria-hidden="true"><span class="cc-tl">PREVIEW · DINING ROOM</span></div></div>
 <div class="pad"><section class="w-card g-amb"><div class="g-ring" style="--p:${amb}"><b>${amb}</b><span>ambience</span></div><p class="small">A better room lifts what guests think is a fair price and how kindly they review you. Dates and big spenders care most; families and frugal tables less.</p></section>
 <section class="w-card"><h4>Upgrades</h4>${M.DECOR.map(([k,n,hint])=>{const lv=d[k]||0,cost=M.decorCost(r,lv);return`<div class="g-dec"><div><b>${n}</b><span>${hint}</span><span class="g-dots5">${[1,2,3,4].map(i=>`<i class="${i<=lv?"on":""}"></i>`).join("")}</span></div>${lv<4?`<button class="w-btn g-buy" data-k="${k}">${m0(cost)}</button>`:`<span class="g-max">Top level</span>`}</div>`}).join("")}
 <p class="small mute">Paid from cash at bank (${m0(cash)}) and recorded as fit-out, an asset, so it adds to net worth. Costs are game numbers.</p></section>
 <section class="w-card g-silly"><h4>Big ideas</h4>${cls?`<p class="small">Fantasy unlocks are switched off in class mode, so the classroom version stays realistic. Turn class mode off under More to see them.</p>`:
  Object.entries(M.UNL).map(([k,u])=>{const own=st.m.unl[r][k],on=own===1,ok=nw>=u.need;return`<div class="g-unl ${k}${on?" on":""}"><div class="g-unlart">${k=="orca"?"🐋":"🌕"}</div><div><b>${u.n}</b><p class="small">${esc(u.d[r])}</p><p class="small mute">Fantasy unlock. Costs ${kf(u.cost[r])}, then ${kf(u.upkeep)} a week to run.</p>
   ${own?`<div class="w-row"><b>${on?"On":"Switched off"}</b><button class="w-toggle ${on?"on":""}" data-tog="${k}" aria-pressed="${on}" aria-label="${u.n}"><i></i></button></div>`:ok?`<button class="w-btn full g-unlb" data-u="${k}">Buy for ${kf(u.cost[r])}</button>`:`<div class="g-bar"><i style="width:${Math.max(2,Math.min(100,nw/u.need*100))}%"></i></div><p class="small mute">Unlocks at ${kf(u.need)} net worth (you have ${kf(nw)}).</p>`}</div></div>`}).join("")}</section></div>`);
 const v=V();v.querySelectorAll(".g-buy").forEach(b=>twoTap(b,"Tap again to buy",()=>{M.buyDecor(st,r,b.dataset.k);save();toast("Done. The room looks better already.");decorTab()}));
 v.querySelectorAll(".g-unlb").forEach(b=>twoTap(b,"Tap again. Really?",()=>{M.buyUnlock(st,r,b.dataset.u);save();toast("It's happening. Check the cameras.");decorTab()}));
 v.querySelectorAll("[data-tog]").forEach(b=>b.onclick=()=>{M.toggleUnlock(st,r,b.dataset.tog);save();decorTab()})}

/* ---------- the More tab: books, lessons, settings ---------- */
function moreTab(){const w=st.weeks[0],cls=st.m.classMode;
 shell(`<div class="pad"><h2 class="g-h">More</h2>
 ${w?`<section class="w-card"><div class="w-sech"><h4>Last week</h4><a class="w-link" href="#sam-books-week">Full summary</a></div><div class="w-mini three"><div><span>Pronto</span><b class="${w.r.pizza.net<0?"neg":""}">${m0(w.r.pizza.net)}</b></div><div><span>Il Margine</span><b class="${w.r.fine.net<0?"neg":""}">${m0(w.r.fine.net)}</b></div><div><span>Group profit</span><b class="${w.net<0?"neg":""}">${m0(w.net)}</b></div></div><p class="small mute">Monday is books day: Blake banks both tills, pays everyone and writes this summary.</p></section>`:""}
 <div class="w-modes"><a href="#sam-books" class="w-mode">${U.ic("book")}<b>The books</b><span>Journal, Excel, Xero</span></a><a href="#sam-learn" class="w-mode">${U.ic("grad")}<b>Learn</b><span>Lessons with Blake</span></a><a href="#sam-daily" class="w-mode">${U.ic("dice")}<b>Daily Special</b><span>Today's puzzle</span></a><a href="#sam-room" class="w-mode">${U.ic("eye")}<b>Read the Room</b><span>45-second game</span></a><a href="#sam-karen" class="w-mode">${U.ic("star")}<b>Karen Battle</b><span>Calm an angry diner</span></a></div>
 ${cellarCard()}${boardCard()}${reviewsCard()}
 <section class="w-card"><h4>Settings</h4>
 <div class="w-row"><b>Open on</b>${U.seg("home",[["cams","Cameras"],["floor","Floor plan"]],st.m.home)}</div>
 <div class="w-row"><div><b>Class mode</b><span class="small mute g-blk">Switches off the fantasy unlocks so the numbers stay realistic.</span></div><button class="w-toggle ${cls?"on":""}" id="oCls" aria-pressed="${cls}" aria-label="Class mode"><i></i></button></div>
 <p class="small"><a class="w-link" href="#sam-blake">Blake's office</a> · <a class="w-link" href="#play">Sim Hub</a> · <a class="w-link" href="https://woeman.github.io/margin/">Margin</a></p>
 <button class="w-btn ghost full" id="oReset">Start over</button></section>
 <p class="w-foot">Mise trades on Sydney time, Tuesday to Sunday from 5 pm. Every price, cost, rate and effect in it is a made-up game number. The restaurants and people are invented.</p></div>`);
 const v=V();U.bindSeg(v,"home",x=>{st.m.home=x;save()});
 v.querySelector("#oCls").onclick=()=>{st.m.classMode=!st.m.classMode;M.touch(st);save();moreTab();toast(st.m.classMode?"Class mode on: fantasy unlocks are off.":"Class mode off.")};
 twoTap(v.querySelector("#oReset"),"Tap again to wipe the save",()=>{U.reset();st=U.st;welcome={first:true};location.hash="#sam-cams"})}

/* ---------- router ---------- */
function show(t){stop();tab=t;({cams,floor:floorTab,menu:menuTab,staff:staffTab,decor:decorTab,more:moreTab})[t]();MUSIC.start();setMood();every(()=>{U.sync();refreshTop();setMood()},15000)}
function route(h){const m=h.match(/^sam(?:-(cams|floor|menu|staff|decor|more|fine|pizza))?$/);if(!m)return false;
 U.sync();st=U.st;M.ensure(st);const a=U.takeAway();if(a.first||(a.away&&a.away.services))welcome=a;document.body.classList.add("warm");
 let t=m[1]||st.m.home||"cams";if(t=="fine"||t=="pizza"){st.m.venue=t;save();t="cams"}show(t);return true}
return{route,stop}})();
