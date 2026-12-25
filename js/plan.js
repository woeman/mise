/* Mise: the floor plan's picture (PLANVIEW). The restaurant from straight above at night: real floors, linen, plates and people,
   drawn on one canvas from MISE.PLAN and MISE.layout, the same plan the 3D cameras are built from.
   PLANVIEW.mount(box, opts) puts it in a box and returns {data, focus, flash, stop}. js/game.js owns the tables' state, the taps and the card.
   Two layers. The still layer (floors, walls, furniture, light) is painted once, and once more, sharper, for the part you zoom into.
   The moving layer (guests, plates, candles, waiters, the oven, the harbour) is drawn about 30 times a second while it is on screen,
   and only when something changes under prefers-reduced-motion. Nothing here touches the save. */
const PLANVIEW=(()=>{
const T3="art/3d/web/",TK="art/textures/kitchen/web/",TAU=Math.PI*2;
const VIEW={pizza:[-10.65,-7.7,10.65,12.3],fine:[-10.65,-15,10.65,7.75]};          // metres drawn: Pronto's street is at the bottom, Il Margine's harbour at the top
const AISLE={pizza:{x:[-6.4,-3.7,-.7,2.3,5.9],z:[-4.6,-2.44,0,2.42,4.76],door:[5.5,7.9],pass:[1.2,-4.6]},fine:{x:[-4.8,-1.6,1.6,4.7],z:[-8.2,-6.2,-3.4,-.6,2.2,5.4],door:[-1.6,7.9],pass:[6.4,-4.1]}};
const TINT={empty:"#cdbd9f",seated:"#6f9fd8",ent:"#74b35f",main:"#e8ac3e",des:"#d9699a",bill:"#e0573f",reset:"#9a8f80"};
const calm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const rnd=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const near=(L,v)=>L.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};

/* ---------- pictures: loaded once, kept ---------- */
const pics={};
function pic(src){let p=pics[src];if(!p){p=pics[src]={img:new Image(),ok:false};p.ready=new Promise(r=>{p.img.onload=()=>{p.ok=true;r()};p.img.onerror=r});p.img.decoding="async";p.img.src=src}return p}
const MATS={oak:T3+"oak-floor.jpg",walnut:T3+"walnut-tabletop.jpg",marble:T3+"marble-bar.jpg",linen:T3+"white-linen.jpg",tile:T3+"terracotta-tile.jpg",velvet:T3+"burgundy-velvet.jpg",brick:T3+"oven-brick-soot.jpg",brass:T3+"aged-brass.jpg",steel:TK+"steel-brushed.jpg",mat:TK+"rubber-mat.jpg",board:TK+"wood-chopping.jpg"};
/* a repeating texture, each tile m metres across, shrunk first so it stays smooth from far away */
function tex(x,k,name,m,flat){const p=pic(MATS[name]);if(!p.ok)return flat;const n=Math.max(2,Math.round(m*k)),key=n;p.t=p.t||{};let c=p.t[key];
 if(!c){c=p.t[key]=mk(n,n);const g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(p.img,0,0,n,n)}
 const f=x.createPattern(c,"repeat");f.setTransform(new DOMMatrix().scale(m/n));return f}

/* ---------- where people sit, as in js/room3d.js: [x, z, facing x, facing z] ---------- */
/* furniture is drawn a touch larger than life so it reads on a phone; the long table and the bar keep their true size */
const grow=(t,r)=>t.room=="long"||t.room=="bar"?1:r=="pizza"?1.16:t.room=="private"?1.1:1.26;
function seatsOf(t,r){const F=grow(t,r),S=[],a=(x,z)=>S.push([t.X+x*F,t.Z+z*F]);
 if(t.room=="bar"){const d=r=="pizza"?.5:.65;a(.72,-d);a(.72,d)}
 else if(t.room=="long")for(let i=0;i<5;i++){a(-.9,-1.56+i*.78);a(.9,-1.56+i*.78)}
 else if(t.room=="terrace"){a(-.66,0);a(.66,0)}
 else if(r=="pizza"){if(t.seats==2){a(0,-.76);a(0,.76)}else if(t.seats==6){for(const d of[-.48,.48]){a(d,-.79);a(d,.79)}a(-1.28,0);a(1.28,0)}else{a(-.86,0);a(.86,0);a(0,-.86);a(0,.86)}}
 else{const n=t.seats,d=t.W/2+.36;for(let i=0;i<n;i++){const q=i/n*TAU+(n==2?0:Math.PI/n);a(Math.sin(q)*d,Math.cos(q)*d)}}
 return S.map(([x,z])=>{let fx=t.X-x,fz=t.Z-z;if(t.room=="long"||t.room=="bar")fz=0;if(t.seats==6&&Math.abs(z-t.Z)>.5)fx=0;const l=Math.hypot(fx,fz)||1;return[x,z,fx/l,fz/l]})}

/* ---------- the still layer ---------- */
function round(x,x0,z0,w,h,r){x.beginPath();x.roundRect(x0,z0,w,h,r)}
function drop(x,k,b,dy=.08,a=.6){x.shadowColor=`rgba(0,0,0,${a})`;x.shadowBlur=b*k;x.shadowOffsetX=dy*.5*k;x.shadowOffsetY=dy*k}
const noDrop=x=>{x.shadowColor="transparent";x.shadowBlur=x.shadowOffsetX=x.shadowOffsetY=0};
function slab(x,k,b,fill,o={}){const[x0,z0,x1,z1]=b;x.save();drop(x,k,o.sh??.35,o.dy??.12,o.a??.7);x.fillStyle=fill;round(x,x0,z0,x1-x0,z1-z0,o.r??.06);x.fill();noDrop(x);
 if(o.tint){x.fillStyle=o.tint;x.fill()}
 x.lineWidth=.045;x.strokeStyle=o.edge||"rgba(255,230,190,.28)";x.stroke();x.restore()}
function herring(x,b){const[x0,z0,x1,z1]=b,L=.96,W=.16,r=rnd(7);x.save();x.beginPath();x.rect(x0,z0,x1-x0,z1-z0);x.clip();x.lineWidth=.014;x.strokeStyle="rgba(12,6,3,.55)";
 x.translate((x0+x1)/2,(z0+z1)/2);x.rotate(Math.PI/4);const N=Math.ceil(Math.hypot(x1-x0,z1-z0)/2/W)+8;
 for(let i=-N;i<N;i++)for(let j=-6;j<6;j++){const u=i*W+j*L*2,v=i*W;
  for(const q of[0,1]){const v0=r();x.fillStyle=v0<.5?`rgba(255,190,120,${(.5-v0)*.24})`:`rgba(10,4,2,${(v0-.5)*.5})`;const a=q?[u+W,v,W,L]:[u,v-L+W*0,L,W];
   if(q){x.fillRect(u,v,W,L);x.strokeRect(u,v,W,L)}else{x.fillRect(u+W,v,L,W);x.strokeRect(u+W,v,L,W)}}}
 x.restore()}
function checker(x,k,b,m){const[x0,z0,x1,z1]=b;x.save();x.beginPath();x.rect(x0,z0,x1-x0,z1-z0);x.clip();x.fillStyle=tex(x,k,"marble",2.4,"#cfc6b4");x.fillRect(x0,z0,x1-x0,z1-z0);x.fillStyle="rgba(150,118,80,.62)";x.fillRect(x0,z0,x1-x0,z1-z0);
 const r=rnd(3);for(let i=0,z=z0;z<z1;z+=m,i++)for(let j=0,xx=x0;xx<x1;xx+=m,j++){if((i+j)%2){x.fillStyle="#17251d";x.fillRect(xx,z,m,m);x.strokeStyle=`rgba(190,220,200,${.05+r()*.1})`;x.lineWidth=.02;x.beginPath();x.moveTo(xx+r()*m,z);x.bezierCurveTo(xx+r()*m,z+m*.3,xx+r()*m,z+m*.6,xx+r()*m,z+m);x.stroke()}else{x.fillStyle=`rgba(80,50,20,${r()*.12})`;x.fillRect(xx,z,m,m)}}
 x.strokeStyle="rgba(10,8,5,.5)";x.lineWidth=.018;for(let xx=x0;xx<x1;xx+=m){x.beginPath();x.moveTo(xx,z0);x.lineTo(xx,z1);x.stroke()}for(let z=z0;z<z1;z+=m){x.beginPath();x.moveTo(x0,z);x.lineTo(x1,z);x.stroke()}x.restore()}
function rug(x,k,cx,cz,w,h){x.save();x.translate(cx,cz);drop(x,k,.12,.03,.5);x.fillStyle="#5d1420";round(x,-w/2,-h/2,w,h,.04);x.fill();noDrop(x);
 x.strokeStyle="#c79a55";x.lineWidth=.05;x.strokeRect(-w/2+.16,-h/2+.16,w-.32,h-.32);x.strokeStyle="#1d2f3f";x.lineWidth=.12;x.strokeRect(-w/2+.3,-h/2+.3,w-.6,h-.6);x.strokeStyle="rgba(230,190,120,.55)";x.lineWidth=.03;
 for(let i=-w/2+.7;i<w/2-.5;i+=.42)for(let j=-h/2+.7;j<h/2-.5;j+=.42){x.save();x.translate(i,j);x.rotate(Math.PI/4);x.strokeRect(-.09,-.09,.18,.18);x.restore()}
 x.strokeStyle="rgba(235,215,180,.6)";x.lineWidth=.025;for(let j=-h/2;j<h/2;j+=.08){for(const s of[-1,1]){x.beginPath();x.moveTo(s*w/2,j);x.lineTo(s*(w/2+.11),j);x.stroke()}}x.restore()}
/* a plant from above: a clay pot, then leaves in rings, darker underneath */
function plant(x,k,cx,cz,s,o={}){const r=rnd(cx*91+cz*37+5000);x.save();x.translate(cx,cz);drop(x,k,.4,.18,.75);x.fillStyle=o.box?"#c9bfa9":"#a3593a";if(o.box)round(x,-.45,-.45,.9,.9,.05);else{x.beginPath();x.arc(0,0,.3*s,0,TAU)}x.fill();noDrop(x);x.fillStyle="#22150d";x.beginPath();x.arc(0,0,.23*s,0,TAU);x.fill();
 const C=o.olive?["#3c4a35","#56684a","#76875f","#98a67c"]:["#1c3a20","#2a5429","#3f7234","#5c9344"];
 for(let g=0;g<4;g++){if(g==0)drop(x,k,.3,.2,.6);else noDrop(x);const n=26-g*3,R=(.78-g*.16)*s;x.fillStyle=C[g];for(let i=0;i<n;i++){const a=i/n*TAU+r()*.5,d=R*(.55+r()*.45);x.save();x.translate(Math.cos(a)*d*.8,Math.sin(a)*d*.8);x.rotate(a+(r()-.5)*1.1);x.beginPath();x.ellipse(0,0,.19*s,(o.olive?.045:.075)*s,0,0,TAU);x.fill();x.restore()}}
 if(o.fruit)for(let i=0;i<7;i++){const a=r()*TAU,d=r()*.5*s;x.fillStyle="#e9c437";x.beginPath();x.ellipse(Math.cos(a)*d,Math.sin(a)*d,.075*s,.06*s,a,0,TAU);x.fill()}
 x.restore()}
function chair(x,k,c,r,room,F=1){const[cx,cz,fx,fz]=c;x.save();x.translate(cx,cz);x.rotate(Math.atan2(fz,fx));x.scale(F,F);drop(x,k,.16,.07,.6);
 if(room=="bar"){x.fillStyle="#b08a4a";x.beginPath();x.arc(0,0,.23,0,TAU);x.fill();noDrop(x);x.fillStyle="#6d1d2b";x.beginPath();x.arc(0,0,.19,0,TAU);x.fill()}
 else if(r=="pizza"){x.fillStyle="#4a2a17";round(x,-.24,-.23,.46,.46,.06);x.fill();noDrop(x);x.fillStyle="#c49a5c";round(x,-.17,-.18,.35,.36,.03);x.fill();x.strokeStyle="rgba(90,55,20,.6)";x.lineWidth=.02;for(const[a,b]of[[-.17,-.18],[.18,.18],[-.17,.18],[.18,-.18]]){x.beginPath();x.moveTo(0,0);x.lineTo(a,b);x.stroke()}x.fillStyle="#6b3f22";round(x,-.3,-.24,.09,.48,.04);x.fill()}
 else if(room=="terrace"){x.fillStyle="#22211f";round(x,-.21,-.21,.42,.42,.06);x.fill();noDrop(x);x.fillStyle="#2f5a48";round(x,-.16,-.17,.34,.34,.05);x.fill();x.fillStyle="#3a3835";round(x,-.27,-.21,.07,.42,.03);x.fill()}
 else{x.fillStyle="#6d1d2f";round(x,-.25,-.25,.5,.5,.13);x.fill();noDrop(x);x.fillStyle="rgba(255,170,170,.12)";round(x,-.14,-.18,.34,.36,.1);x.fill();x.fillStyle="#8a2a40";x.beginPath();x.moveTo(-.12,-.27);x.quadraticCurveTo(-.42,0,-.12,.27);x.lineTo(-.22,.25);x.quadraticCurveTo(-.5,0,-.22,-.25);x.fill()}
 x.restore()}
/* a table: the cloth hangs a little past the top, with folds round a round one */
function table(x,k,t,r){const w=t.W+(t.room=="bar"?0:.12),d=t.D+(t.room=="bar"?0:.12);if(t.room=="bar")return;x.save();x.translate(t.X,t.Z);x.scale(grow(t,r),grow(t,r));drop(x,k,.34,.14,.75);
 const shape=()=>{x.beginPath();if(t.shape=="c"){if(t.room=="terrace"){x.arc(0,0,w/2,0,TAU);return}const n=12;for(let i=0;i<=n*6;i++){const a=i/(n*6)*TAU,R=w/2+.035*Math.cos(a*n);x[i?"lineTo":"moveTo"](Math.cos(a)*R,Math.sin(a)*R)}}else x.roundRect(-w/2,-d/2,w,d,.05)};
 const ter=t.room=="terrace";x.fillStyle="#efe6d6";shape();x.fill();noDrop(x);x.fillStyle=tex(x,k,ter?"marble":"linen",1.1,"#efe6d6");shape();x.fill();x.save();shape();x.clip();
 if(r=="pizza"){const m=.17;x.fillStyle="rgba(176,34,28,.5)";for(let i=-w/2-m;i<w/2+m;i+=m*2)x.fillRect(i,-d/2-.1,m,d+.2);for(let j=-d/2-m;j<d/2+m;j+=m*2)x.fillRect(-w/2-.1,j,w+.2,m);
  if(t.room=="long"){x.fillStyle="rgba(246,238,222,.96)";x.fillRect(-.2,-d/2,.4,d)}}
 else if(!ter){x.strokeStyle="rgba(120,95,60,.16)";x.lineWidth=.02;for(const q of[-.17,.17]){x.beginPath();x.moveTo(q*w,-d);x.lineTo(q*w,d);x.moveTo(-w,q*d);x.lineTo(w,q*d);x.stroke()}}
 const g=x.createRadialGradient(0,0,Math.min(w,d)*.2,0,0,Math.max(w,d)*.62);g.addColorStop(0,"rgba(60,25,5,0)");g.addColorStop(1,"rgba(60,25,5,.4)");x.fillStyle=g;x.fillRect(-w,-d,w*2,d*2);x.restore();
 if(!ter){shape();x.strokeStyle="rgba(255,250,235,.5)";x.lineWidth=.025;x.stroke()}x.restore()}
const wall=(x,k,b)=>slab(x,k,b,"#241810",{sh:.5,dy:.2,a:.85,r:.02,edge:"rgba(214,170,100,.42)"});
function glass(x,k,x0,z0,x1,z1){const h=x1-x0>z1-z0;x.save();x.fillStyle="#14120f";x.fillRect(x0,z0,x1-x0,z1-z0);x.fillStyle="rgba(170,215,225,.55)";h?x.fillRect(x0,(z0+z1)/2-.025,x1-x0,.05):x.fillRect((x0+x1)/2-.025,z0,.05,z1-z0);x.fillStyle="#caa35c";const n=Math.round((h?x1-x0:z1-z0)/1.25);
 for(let i=0;i<=n;i++){const q=i/n;h?x.fillRect(x0+(x1-x0)*q-.05,z0-.04,.1,z1-z0+.08):x.fillRect(x0-.04,z0+(z1-z0)*q-.05,x1-x0+.08,.1)}x.restore()}
function bottles(x,b,seed,ends){const[x0,z0,x1,z1]=b,r=rnd(seed),C=["#2f5a2c","#6d1a22","#b07a28","#d9d2bd","#27405c","#7e2f16","#466b3a"];x.save();
 for(let z=z0+.12;z<z1-.06;z+=.17)for(let xx=x0+.12;xx<x1-.04;xx+=.17){if(r()<.08)continue;x.fillStyle=ends?"#0f1a10":C[Math.floor(r()*C.length)];x.beginPath();x.arc(xx,z,.062,0,TAU);x.fill();x.fillStyle=ends?["#7a1c28","#c9a35f","#1f1f1f","#8d8d8d"][Math.floor(r()*4)]:"rgba(255,240,210,.6)";x.beginPath();x.arc(xx,z,.026,0,TAU);x.fill()}x.restore()}
/* the range: burners, pans with something in them */
function range(x,k,b,seed){const[x0,z0,x1,z1]=b,h=x1-x0>z1-z0,L=h?x1-x0:z1-z0,n=Math.floor(L/.72),r=rnd(seed),F=["#b5391d","#d9a441","#5e7d34","#e8dcc0","#7a3a1c"];slab(x,k,b,tex(x,k,"steel",1.4,"#77736c"),{tint:"rgba(40,26,16,.35)"});
 for(let i=0;i<n;i++){const q=(i+.5)/n*L,cx=h?x0+q:(x0+x1)/2,cz=h?(z0+z1)/2:z0+q,t=r();x.fillStyle="#161412";x.beginPath();x.arc(cx,cz,.27,0,TAU);x.fill();x.strokeStyle="#4a463f";x.lineWidth=.03;x.beginPath();x.arc(cx,cz,.17,0,TAU);x.moveTo(cx-.27,cz);x.lineTo(cx+.27,cz);x.moveTo(cx,cz-.27);x.lineTo(cx,cz+.27);x.stroke();
  if(t<.72){x.save();x.translate(cx,cz);x.rotate(r()*TAU);drop(x,k,.12,.05,.6);x.fillStyle=t<.36?"#9c5a30":"#2b2926";x.beginPath();x.arc(0,0,.25,0,TAU);x.fill();noDrop(x);x.fillRect(.2,-.035,.42,.07);x.fillStyle=F[Math.floor(r()*F.length)];x.beginPath();x.arc(0,0,.2,0,TAU);x.fill();x.fillStyle="rgba(255,240,200,.35)";for(let j=0;j<7;j++){x.beginPath();x.arc((r()-.5)*.26,(r()-.5)*.26,.028,0,TAU);x.fill()}x.restore()}}}
function counter(x,k,b,top,plates){slab(x,k,[b[0]-.07,b[1]-.07,b[2]+.07,b[3]+.07],tex(x,k,"walnut",1.6,"#5a3620"),{tint:"rgba(20,8,2,.35)"});slab(x,k,b,tex(x,k,top,2,"#cfc6b4"),{sh:.05,dy:.02,a:.4,tint:top=="steel"?"rgba(60,40,24,.28)":"rgba(210,170,110,.16)"});
 const h=b[2]-b[0]>b[3]-b[1];if(plates)for(let i=0;i<plates;i++){const q=(i+.7)/(plates+.4),cx=h?b[0]+(b[2]-b[0])*q:(b[0]+b[2])/2,cz=h?(b[1]+b[3])/2:b[1]+(b[3]-b[1])*q;x.save();drop(x,k,.08,.04,.5);x.fillStyle="#f3ecdf";x.beginPath();x.arc(cx,cz,.17,0,TAU);x.fill();noDrop(x);x.strokeStyle="rgba(120,70,40,.4)";x.lineWidth=.015;x.beginPath();x.arc(cx,cz,.11,0,TAU);x.stroke();x.restore()}}
function car(x,k,cx,cz,col){x.save();x.translate(cx,cz);drop(x,k,.5,.2,.8);x.fillStyle=col;round(x,-2,-.82,4,1.64,.45);x.fill();noDrop(x);const g=x.createLinearGradient(0,-.82,0,.82);g.addColorStop(0,"rgba(255,255,255,.3)");g.addColorStop(.4,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(0,0,0,.35)");x.fillStyle=g;x.fill();
 x.fillStyle="#11161b";round(x,-1.25,-.66,2.35,1.32,.3);x.fill();x.fillStyle=col;round(x,-.8,-.6,1.35,1.2,.2);x.fill();x.fillStyle="rgba(255,255,255,.14)";round(x,-.72,-.52,1.2,.34,.12);x.fill();for(const s of[-1,1]){x.fillStyle="#ffe9b8";round(x,1.82,s*.56-.12,.14,.24,.05);x.fill();x.fillStyle="#d2321f";round(x,-1.97,s*.56-.12,.1,.24,.04);x.fill()}x.restore()}
function piano(x,k){x.save();x.translate(-5.4,5.3);drop(x,k,.5,.2,.8);x.fillStyle="#0c0b0b";x.beginPath();x.moveTo(-.75,-.95);x.lineTo(.75,-.95);x.lineTo(.75,.95);x.lineTo(.35,.95);x.bezierCurveTo(-.05,.95,.1,.25,-.3,.05);x.bezierCurveTo(-.75,-.1,-.75,-.3,-.75,-.95);x.fill();noDrop(x);x.lineWidth=.04;x.strokeStyle="rgba(214,178,100,.7)";x.stroke();
 const g=x.createLinearGradient(-.7,-.9,.7,.9);g.addColorStop(.2,"rgba(255,255,255,0)");g.addColorStop(.42,"rgba(255,240,215,.28)");g.addColorStop(.55,"rgba(255,255,255,0)");x.fillStyle=g;x.fill();
 x.fillStyle="#f4eddd";x.fillRect(-.68,-1.12,1.36,.2);x.fillStyle="#111";for(let i=0;i<20;i++)if(![2,6,9,13,16].includes(i))x.fillRect(-.66+i*.067,-1.0,.035,.09);x.fillStyle="#3a2416";round(x,-.36,-1.72,.72,.32,.05);x.fill();x.restore()}
const TANK={pizza:[6.75,-5.95,9.65,6.05],fine:[-4.25,-2.95,4.2,-.75]}; // the orca's, the same box as TANKS in js/unlocks3d.js: the long table goes, or the middle row of tables
const LAMPS={pizza:[[-4,9.95],[10.5,9.95]],fine:[[-6,-11.55],[0,-11.55],[6,-11.55]]};
function still(x,k,r,tabs,o){const V=VIEW[r],P=MISE.PLAN[r];x.fillStyle="#0b0806";x.fillRect(V[0],V[1],V[2]-V[0],V[3]-V[1]);
 const fx=kind=>P.fx.filter(f=>f[0]==kind).map(f=>f.slice(1,5));
 if(r=="pizza"){
  x.fillStyle="#262528";x.fillRect(-11,10.3,22,3);const g=rnd(12);for(let i=0;i<500;i++){x.fillStyle=g()<.5?"rgba(255,255,255,.05)":"rgba(0,0,0,.25)";x.fillRect(-11+g()*22,10.3+g()*2.2,.07,.07)}
  x.fillStyle=tex(x,k,"tile",1.5,"#a8927a");x.fillRect(-11,7.2,22,3.05);x.fillStyle="rgba(196,186,166,.62)";x.fillRect(-11,7.2,22,3.05);x.fillStyle="#cdc1ad";x.fillRect(-11,10.16,22,.2);
  car(x,k,-8.1,11.4,"#8a2a22");car(x,k,8.9,11.4,"#cbbf9f");
  x.save();x.translate(-1.4,10.95);x.rotate(.2);drop(x,k,.2,.1,.7);x.fillStyle="#3f7d86";round(x,-.75,-.2,1.5,.4,.2);x.fill();noDrop(x);x.fillStyle="#3a2416";round(x,-.5,-.14,.6,.28,.12);x.fill();x.fillStyle="#1a1a1a";x.fillRect(.42,-.36,.07,.72);x.restore();
  x.fillStyle="#1a100a";x.fillRect(-10.55,-7.6,21.1,15);x.fillStyle=tex(x,k,"oak",2.2,"#4a3020");x.fillRect(-10.4,-7.4,20.8,14.8);x.fillStyle="rgba(120,62,24,.34)";x.fillRect(-10.4,-7.4,20.8,14.8);herring(x,[-10.4,-7.4,10.4,7.4]);
  x.fillStyle=tex(x,k,"mat",1,"#201e1c");x.fillRect(-3.3,-7.3,10.2,2.05);rug(x,k,5.5,6.45,1.7,.9);
  range(x,k,[-1.9,-7.3,3.6,-6.65],5);slab(x,k,[3.8,-7.3,6.7,-6.65],tex(x,k,"board",.9,"#a8703a"),{tint:"rgba(40,18,6,.35)"});
  for(const b of fx("counter"))b[1]<-5.5?counter(x,k,b,"steel",6):counter(x,k,b,"marble");
  for(const b of fx("shelf")){slab(x,k,b,tex(x,k,"walnut",1.4,"#3a2618"),{tint:"rgba(15,6,2,.45)"});bottles(x,b,11)}
  x.save();x.translate(-5.2,-6.1);drop(x,k,.6,.2,.8);x.fillStyle="#7a4630";x.beginPath();x.arc(0,0,1.22,0,TAU);x.fill();noDrop(x);x.fillStyle=tex(x,k,"brick",1.3,"#8a5238");x.fill();const d=x.createRadialGradient(-.3,-.35,.1,0,0,1.25);d.addColorStop(0,"rgba(255,200,140,.4)");d.addColorStop(.6,"rgba(60,20,5,.1)");d.addColorStop(1,"rgba(15,5,0,.75)");x.fillStyle=d;x.fill();x.fillStyle="#1a0d07";x.beginPath();x.arc(0,-.35,.27,0,TAU);x.fill();x.strokeStyle="#c08a5a";x.lineWidth=.07;x.stroke();x.fillStyle="#2a0f05";round(x,-.55,.78,1.1,.5,.2);x.fill();x.restore();
  wall(x,k,[-10.6,-7.65,10.6,-7.35]);wall(x,k,[-10.65,-7.65,-10.35,7.4]);wall(x,k,[10.35,-7.65,10.65,7.4]);
  for(const[a,b]of[[-10.65,-7.3],[-4.1,-1.3],[1.9,4.55],[6.45,10.65]])wall(x,k,[a,7.1,b,7.4]);for(const a of[-7.3,-1.3])glass(x,k,a,7.17,a+3.2,7.33);
  for(const xc of[-5.7,.3]){for(const dx of[-.8,.8]){for(const s of[-1,1])chair(x,k,[xc+dx,8.72+s*.5,0,-s],"fine","terrace");table(x,k,{X:xc+dx,Z:8.72,W:.6,D:.6,shape:"c",room:"terrace"},"fine")}
   x.save();drop(x,k,.4,.25,.6);for(let i=0;i<8;i++){x.fillStyle=i%2?"#efe2ca":"#a83a26";x.fillRect(xc-1.5+i*.375,7.36,.376,.82);x.beginPath();x.arc(xc-1.5+i*.375+.1875,8.18,.1875,0,Math.PI);x.fill();if(!i)noDrop(x)}const s=x.createLinearGradient(0,7.36,0,8.3);s.addColorStop(0,"rgba(0,0,0,.45)");s.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=s;x.fillRect(xc-1.5,7.36,3,.95);x.restore()}
  for(const[a,b,s]of[[9.75,-6.7,.85],[9.75,6.5,.85],[-9.5,5.9,1],[-2.95,-6.75,.62],[-9.2,8,.75],[7.2,8,.75]])plant(x,k,a,b,s,{fruit:1});
  slab(x,k,[3.55,5.75,4.15,6.35],tex(x,k,"walnut",1,"#4a2a17"),{});x.fillStyle="#f3ead6";x.fillRect(3.64,5.86,.42,.3)}
 else{
  const s=x.createLinearGradient(0,-15,0,-12.3);const S=o.mood=="day"?["#2f7f9c","#3f97a8"]:o.mood=="dusk"?["#3b4d74","#8a5a63"]:["#081a33","#0f2f4a"];s.addColorStop(0,S[0]);s.addColorStop(1,S[1]);x.fillStyle=s;x.fillRect(-11,-15,22,3);
  x.fillStyle="#3a332b";x.fillRect(-11,-12.4,22,.4);x.fillStyle=tex(x,k,"marble",1.8,"#c9bfaa");x.fillRect(-11,-12.2,22,5.1);x.fillStyle="rgba(190,160,115,.42)";x.fillRect(-11,-12.2,22,5.1);x.strokeStyle="rgba(60,40,20,.4)";x.lineWidth=.025;for(let a=-11;a<11;a+=1.3){x.beginPath();x.moveTo(a,-12.2);x.lineTo(a,-7.1);x.stroke()}for(let b=-10.9;b<-7.2;b+=1.3){x.beginPath();x.moveTo(-11,b);x.lineTo(11,b);x.stroke()}
  slab(x,k,[-11,-12.22,11,-11.82],"#d8ccb4",{sh:.4,r:0});for(let a=-10.6;a<10.7;a+=.4){x.fillStyle="#a89a80";x.beginPath();x.arc(a,-12.02,.1,0,TAU);x.fill();x.fillStyle="#efe5d0";x.beginPath();x.arc(a-.02,-12.05,.065,0,TAU);x.fill()}
  for(const a of[-8.5,-3,3,8.5])plant(x,k,a,-10.3,1.05,{olive:1,box:1});
  x.fillStyle="#0f1a14";x.fillRect(-10.55,-7.2,21.1,14.8);checker(x,k,[-10.4,-7.1,10.4,7.4],.8);
  x.fillStyle=tex(x,k,"mat",1,"#201e1c");x.fillRect(5.3,-7,5.1,9.4);
  rug(x,k,-5.4,4.95,3.2,2.9);rug(x,k,7.65,4.95,4,3.7);rug(x,k,-1.6,6.05,1.1,2);
  range(x,k,[9.35,-6.7,10.1,-1.5],9);slab(x,k,[8,-7,9.9,-6.75],"#8a867e",{});slab(x,k,[5.7,1.1,9.9,1.9],tex(x,k,"steel",1.4,"#77736c"),{tint:"rgba(40,26,16,.35)"});for(const a of[6.4,7.4]){x.fillStyle="#2a2826";round(x,a,1.25,.75,.5,.08);x.fill()}
  for(const b of fx("counter"))b[0]>0?counter(x,k,b,"steel",7):counter(x,k,b,"marble");
  for(const b of fx("shelf"))if(b[0]<0){slab(x,k,b,tex(x,k,"walnut",1.4,"#3a2618"),{tint:"rgba(15,6,2,.45)"});bottles(x,b,17)}
  {const b=[-10.3,-6.4,-9.35,-.7];slab(x,k,b,tex(x,k,"walnut",1.4,"#3a2618"),{tint:"rgba(15,6,2,.5)"});bottles(x,b,23,1);x.fillStyle="rgba(201,163,95,.8)";for(let i=0;i<=4;i++)x.fillRect(b[0],b[1]+(b[3]-b[1])*i/4-.03,b[2]-b[0],.06)}
  piano(x,k);wall(x,k,[-10.65,-7.2,-10.35,7.7]);wall(x,k,[10.35,-7.2,10.65,7.7]);wall(x,k,[-10.65,7.35,-2.6,7.65]);wall(x,k,[-.6,7.35,10.65,7.65]);wall(x,k,[5.2,2.4,10.5,2.62]);wall(x,k,[5.1,-7.1,5.3,-6.6]);
  glass(x,k,-10.35,-7.27,-2.5,-7.1);glass(x,k,-.7,-7.27,10.35,-7.1);glass(x,k,5.13,2.6,5.29,3.9);glass(x,k,5.13,5.7,5.29,7.35);
  for(const[a,b,s]of[[-9.75,6.7,.9],[4.55,6.75,.85],[-9.7,-.1,.8]])plant(x,k,a,b,s)}
 for(const[a,b]of LAMPS[r]){x.save();drop(x,k,.2,.1,.6);x.fillStyle="#1b1a19";x.beginPath();x.arc(a,b,.15,0,TAU);x.fill();x.restore();x.fillStyle="#ffe9bd";x.beginPath();x.arc(a,b,.085,0,TAU);x.fill()}
 if(o.orca){const b=TANK[r];slab(x,k,b,"#0a3c5a",{r:r=="pizza"?.5:.3,sh:.8,edge:"#d6b25c"})}
 for(const t of tabs)for(const s of seatsOf(t,r))chair(x,k,s,r,t.room,grow(t,r));for(const t of tabs)table(x,k,t,r)}
/* the evening's light, multiplied over the still: a dim room with a warm pool at every table, the pass, the bar and the lamps outside */
function light(x,W,H,view,r,tabs,o){const c=mk(W/4,H/4),g=c.getContext("2d"),k=c.width/(view[2]-view[0]);g.fillStyle=o.dim?"#4a4038":o.mood=="day"?"#a39786":"#75675a";g.fillRect(0,0,c.width,c.height);
 g.setTransform(k,0,0,k,-view[0]*k,-view[1]*k);const out=r=="pizza"?[-11,7.35,22,6]:[-11,-15,22,7.8];g.fillStyle=o.mood=="day"?"#fff3dd":o.mood=="dusk"?"#b98f86":"#4f587a";g.fillRect(...out);
 g.globalCompositeOperation="lighter";const pool=(a,b,R,s,col="255,196,120")=>{const q=g.createRadialGradient(a,b,0,a,b,R);q.addColorStop(0,`rgba(${col},${s})`);q.addColorStop(.45,`rgba(${col},${s*.45})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(a-R,b-R,R*2,R*2)};
 const f=o.dim?.3:1;for(const t of tabs)if(t.room=="long")for(const d of[-1.4,0,1.4])pool(t.X,t.Z+d,1.9,.5*f);else pool(t.X,t.Z,t.seats>4?2.5:1.9,.72*f);
 if(r=="pizza"){pool(-5.2,-4.7,3.2,.9*f,"255,130,50");for(let a=-1.5;a<6.5;a+=1.8)pool(a,-5.8,1.6,.6*f);for(let b=-4.5;b<4;b+=2)pool(-9,b,1.7,.6*f);if(o.mood!="day"){for(const a of[-5.7,.3])pool(a,7.9,2.2,.6*f);for(const l of LAMPS.pizza)pool(...l,2.8,.6,"255,178,120")}}
 else{for(let b=-6;b<-1;b+=1.6)pool(7.4,b,1.7,.7*f);for(let b=1.8;b<6;b+=1.7)pool(-9,b,1.7,.6*f);for(let b=-5.8;b<-1;b+=1.5)pool(-9.4,b,1.2,.6*f);if(o.mood!="day")for(const l of LAMPS.fine)pool(...l,2.6,.5,"255,178,120")}
 x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation="multiply";x.imageSmoothingQuality="high";x.drawImage(c,0,0,W,H);x.restore()}
/* where the plates, glasses and candle of a table go */
function spotsOf(t,r,S){const F=grow(t,r);return S.map(([sx,sz,fx,fz])=>{const reach=F*(t.room=="bar"?.62:t.seats==6||t.room=="long"?.54:.5);return[sx+fx*reach,sz+fz*reach]})}
const candle=t=>t.room=="long"?[[0,-1.17],[0,.39]]:t.room=="bar"?[[0,0]]:[[0,0]];

/* ---------- the moving layer ---------- */
const HAIR=["#1d130d","#3a2314","#6b4424","#a67a3e","#8d8a85","#0f0c0b","#54301a","#cbc4b8"],SKIN=["#f0c9a4","#d9a577","#b57b4e","#8a5532","#5d3821"],
 CLOTH={pizza:["#4a6a8a","#a8452f","#e0d3b8","#56704a","#c98d3a","#3c3f4a","#8a5a7a","#d8dbe0"],fine:["#1c1f2a","#5a1626","#e6dcc8","#26463a","#3a2a3e","#0f1214","#8a6a3a","#40506e"]};
let glowC=null;
function glow(){if(glowC)return glowC;glowC=mk(64,64);const g=glowC.getContext("2d"),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,"rgba(255,214,140,1)");q.addColorStop(.25,"rgba(255,170,80,.45)");q.addColorStop(1,"rgba(255,120,30,0)");g.fillStyle=q;g.fillRect(0,0,64,64);return glowC}
/* one person from above: shoulders, head, hair. dir: where they face, in radians */
function person(x,px,pz,dir,c,lean=0){x.save();x.translate(px,pz);x.rotate(dir);const F=(c.F||1)*1.1;x.scale(F,F);x.fillStyle="rgba(0,0,0,.35)";x.beginPath();x.ellipse(.03,.05,.2,.3,0,0,TAU);x.fill();
 x.fillStyle=c.cloth;x.beginPath();x.ellipse(0,0,.15,.27,0,0,TAU);x.fill();if(c.apron){x.fillStyle=c.apron;x.beginPath();x.ellipse(.07,0,.09,.2,0,0,TAU);x.fill()}
 x.strokeStyle=c.cloth;x.lineWidth=.1;x.lineCap="round";const r=c.reach||0;x.beginPath();x.moveTo(.02,-.2);x.lineTo(.16+r,-.17+lean*.05);x.moveTo(.02,.2);x.lineTo(.16+r*(c.tray?0:1),.17+lean*.05);x.stroke();x.fillStyle=c.skin;for(const s of c.tray?[-1]:[-1,1]){x.beginPath();x.arc(.2+r,s*.165+lean*.05,.045,0,TAU);x.fill()}
 x.translate(.03+lean*.03,lean*.03);x.fillStyle=c.skin;x.beginPath();x.arc(.045,0,.115,0,TAU);x.fill();x.fillStyle=c.hat||c.hair;x.beginPath();x.arc(-.015,0,c.hat?.15:.128,0,TAU);x.fill();if(c.bun&&!c.hat){x.beginPath();x.arc(-.15,0,.06,0,TAU);x.fill()}x.fillStyle="rgba(255,225,180,.16)";x.beginPath();x.arc(-.045,-.04,.06,0,TAU);x.fill();x.restore()}
const look=(seed,r)=>{const g=rnd(seed);return{hair:HAIR[Math.floor(g()*HAIR.length)],skin:SKIN[Math.floor(g()*SKIN.length)],cloth:CLOTH[r][Math.floor(g()*CLOTH[r].length)],bun:g()<.35,ph:g()*9,sp:.6+g()*.7}};
const GLASSC={wine:"#7a1426",white:"#ead98a",beer:"#dd9c2c",spritz:"#ee6a2c",soft:"#dfeef0"};
function routeTo(A,from,to){const ax=near(A.x,from[0]),az=near(A.z,to[1]);return[[ax,from[1]],[ax,az],[to[0],az],to]}
function stepW(w,dt){let m=w.v*dt;while(m>0&&w.path.length){const[a,b]=w.path[0],dx=a-w.x,dz=b-w.z,d=Math.hypot(dx,dz);if(d>.02){const want=Math.atan2(dz,dx),df=Math.atan2(Math.sin(want-w.dir),Math.cos(want-w.dir));w.dir+=df*Math.min(1,dt*9)}
  if(d<=m){w.x=a;w.z=b;m-=d;w.path.shift()}else{w.x+=dx/d*m;w.z+=dz/d*m;m=0}}return!w.path.length}

/* opts: r (venue), st (the save), dish(id) gives a plate photo's address or null, wineKind(id) names a glass colour, staff (waiters on) */
function mount(box,o){const r=o.r,V=VIEW[r],A=AISLE[r],cv=box.querySelector("canvas"),x=cv.getContext("2d"),still0={c:null,v:V},near1={c:null,v:null};
 let tabs=[],info=new Map(),opt={},view=V.slice(),from=null,to=null,tz=0,W=0,H=0,dpr=1,on=true,seen=true,sel=null,last=0,pend=false,flashS=null,flashT=0,first=true;const walkers=[],pops=[],jobs=[],quiet=calm();
 const waiters=Array.from({length:Math.min(4,o.staff||3)},(_,i)=>({...look(900+i*17,r),cloth:r=="fine"?"#17181c":"#1f1d1e",apron:r=="fine"?"#f1eadb":"#7a1f2a",x:A.pass[0]+i*.6-1,z:A.pass[1]+.1,dir:1.5,path:[],v:2.1+i*.17,wait:i*1.4,carry:null}));
 const chefs=(r=="pizza"?[[-.9,-6.28,-1.57],[2.2,-6.28,-1.57],[4.9,-6.28,-1.57],[-5,-4.62,-1.57]]:[[8.75,-5.6,0],[8.75,-3.9,0],[8.3,-2.2,3.14],[8.1,.75,1.57]]).map(([a,b,d],i)=>({...look(700+i*31,r),cloth:"#efe9dd",hat:i==3&&r=="pizza"?"#a8322a":"#fbf7ee",x:a,z:b,dir:d,reach:.06}));
 const bar={...look(61,r),cloth:"#efe7d6",apron:"#3a2416",x:r=="pizza"?-9.15:-9.05,z:0,dir:0};const player={...look(88,r),cloth:"#0d0d10",x:-5.4,z:3.72,dir:1.57};
 const scale=v=>W/(v[2]-v[0]);
 function paint(v,w,h){const c=mk(w,h),g=c.getContext("2d"),k=w/(v[2]-v[0]);g.setTransform(k,0,0,k,-v[0]*k,-v[1]*k);still(g,k,r,tabs,opt);light(g,w,h,v,r,tabs,opt);return c}
 function sizes(){const b=box.getBoundingClientRect();if(!b.width)return false;dpr=Math.min(devicePixelRatio||1,2.5);const w=Math.round(b.width*dpr),h=Math.round(b.height*dpr);if(w==W&&h==H)return false;W=cv.width=w;H=cv.height=h;return true}
 function restill(){if(!tabs.length||!W)return;still0.c=paint(V,W,H);if(to){near1.v=to;near1.c=paint(to,W,H)}else near1.c=near1.v=null}
 const aspect=(V[3]-V[1])/(V[2]-V[0]);
 // the part of the plan to show for a table: about nine metres across, kept inside the picture
 function zoomTo(t){const w=t.room=="long"||t.seats>6?10:8.4,h=w*aspect,cx=Math.max(V[0]+w/2,Math.min(V[2]-w/2,t.X)),cz=Math.max(V[1]+h/2,Math.min(V[3]-h/2,t.Z));return[cx-w/2,cz-h/2,cx+w/2,cz+h/2]}
 function focus(id){sel=id;const t=tabs.find(q=>q.id===id);const nv=t?zoomTo(t):null;if(t){near1.v=nv;near1.c=null;setTimeout(()=>{if(on&&near1.v===nv){near1.c=paint(nv,W,H);kick()}},quiet?0:60)}
  from=view.slice();to=nv;tz=quiet?1:0;if(quiet){view=(to||V).slice()}o.onView&&o.onView(to||V);kick()}
 /* new figures from the game: who is where, at what stage */
 function data(fl,op){const key=JSON.stringify([fl.tabs.map(t=>t.id),op.mood,op.orca,op.dim]),grew=sizes();opt=op;tabs=fl.tabs;
  for(const t of tabs){const S=seatsOf(t,r),old=info.get(t.id),p=t.stage!="empty"&&t.stage!="reset"?t.p:null,k=p?p.s+":"+p.n:"",e=old&&old.k===k?old:{k,F:grow(t,r),S,P:spotsOf(t,r,S),n:p?Math.min(S.length,p.n):0,who:p?S.map((_,i)=>look(Math.floor(p.s/1000)%1e7+i*77+t.X*50,r)):[],in:1,at:0};
   e.t=t;e.party=p;
   if(!first&&!quiet){
    if(p&&(!old||old.k!==k)){e.in=0;const n=e.n;let left=n;for(let i=0;i<n;i++)walkers.push({...e.who[i],x:A.door[0]+(i%2)*.4,z:A.door[1]+.3+i*.42,dir:-1.5,v:3.1,wait:i*.16,path:routeTo(A,A.door,[S[i][0],S[i][1]]),done:()=>{if(--left==0)e.in=1}});setTimeout(()=>{e.in=1},9000)}
    if(old&&old.k&&old.k!==k){const b=old.party;for(let i=0;i<Math.min(old.n,6);i++)walkers.push({...old.who[i],x:old.S[i][0],z:old.S[i][1],dir:1.5,v:3.1,wait:i*.2,path:routeTo(A,[old.S[i][0],old.S[i][1]],A.door).concat([[A.door[0],A.door[1]+1.6]])});if(b)pops.push({x:t.X,z:t.Z,s:"+$"+Math.round(b.bill).toLocaleString("en-AU"),l:0})}
    if(old&&p&&old.k===k&&old.stage!==t.stage){e.at=1;if(t.stage!="seated")jobs.unshift(t.id)}}
   e.stage=t.stage;
   // what is on each plate now: the dishes of this course, shared round the table
   const L=t.lines||[],out=(...c)=>L.filter(l=>c.includes(l.course)).flatMap(l=>Array(l.q).fill(l.id)),food=!p?[]:t.stage=="ent"?out("ent"):t.stage=="main"?out("main"):t.stage=="des"?out("des"):[];
   e.food=food.map(id=>o.dish(id));e.drink=p?out("drink","wine").map(o.wineKind):[];info.set(t.id,e)}
  for(const id of[...info.keys()])if(!tabs.some(t=>t.id===id))info.delete(id);
  if(jobs.length>8)jobs.length=8;first=false;if(grew||key!==data.key||!still0.c){data.key=key;restill()}kick()}
 const flash=stage=>{flashS=stage;flashT=2.4;kick()};
 /* the plate photo at the size it's drawn, so it stays crisp */
 const small={};function plateAt(src,px){const p=pic(src);if(!p.ok)return null;const n=px<40?40:px<90?90:180,key=src+n;if(small[key])return small[key];const c=small[key]=mk(n,n),g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(p.img,0,0,n,n);return c}
 function tickW(w,dt){if(w.wait>0){w.wait-=dt;return}if(w.path.length){stepW(w,dt);return}
  if(w.job){const e=info.get(w.job);w.job=null;w.wait=1.1+Math.random();w.carry=e&&Math.random()<.5&&e.stage!="seated"?"#efe6d6":null;w.back=1;return}
  if(w.back){w.back=0;w.path=routeTo(A,[w.x,w.z],A.pass).slice(0,2).concat([[A.pass[0]+Math.random()*2-1,r=="fine"?A.pass[1]+Math.random()*2-1:A.pass[1]]]);return}
  w.wait=.5+Math.random()*2.5;const busy=tabs.filter(t=>info.get(t.id)&&info.get(t.id).party&&t.room!="bar");const id=jobs.shift()||(busy.length?busy[Math.floor(Math.random()*busy.length)].id:null),e=id&&info.get(id);if(!e||!e.party)return;const t=e.t;w.job=id;const f=e.food.filter(Boolean);w.carry=f.length?f[Math.floor(Math.random()*f.length)]:"#7a1426";
  const side=t.room=="long"?[t.X-1.35,t.Z]:t.room=="private"?[t.X-1.7,t.Z]:[t.X+(t.seats>4&&r=="pizza"?1:.62),t.Z+.82];w.path=routeTo(A,[w.x,w.z],side)}
 function draw(ms,dt){if(!still0.c)return;const t=ms/1000;
  if(tz<1&&from){tz=Math.min(1,tz+dt/.75);const e=1-Math.pow(1-tz,3),g=to||V;view=from.map((a,i)=>a+(g[i]-a)*e)}
  const k=scale(view),kz=(V[2]-V[0])/(view[2]-view[0]),lin=(c,v)=>{const q=scale(V)*0+k;x.drawImage(c,(v[0]-view[0])*q,(v[1]-view[1])*q,(v[2]-v[0])*q,(v[3]-v[1])*q)};
  x.setTransform(1,0,0,1,0,0);x.imageSmoothingQuality="high";x.globalAlpha=1;x.globalCompositeOperation="source-over";lin(still0.c,V);if(near1.c&&near1.v)lin(near1.c,near1.v);
  x.setTransform(k,0,0,k,-view[0]*k,-view[1]*k);
  if(r=="fine"){x.strokeStyle=opt.mood=="day"?"rgba(255,255,255,.4)":"rgba(255,214,150,.34)";x.lineWidth=.045;x.lineCap="round";for(let i=0;i<34;i++){const a=(i*3.7)%21-10.5,b=-14.8+(i*.77)%2.3,s=.25+.35*Math.abs(Math.sin(t*.7+i*1.9));x.globalAlpha=.25+.6*Math.abs(Math.sin(t*.9+i));x.beginPath();x.moveTo(a-s,b);x.quadraticCurveTo(a,b+.06*Math.sin(t+i),a+s,b);x.stroke()}x.globalAlpha=1;
   const bx=-6+Math.sin(t*.05)*2.4,bz=-13.7+Math.sin(t*.8)*.05;x.save();x.translate(bx,bz);x.rotate(Math.sin(t*.6)*.04);x.fillStyle="#e8dec8";x.beginPath();x.moveTo(-1.1,-.3);x.quadraticCurveTo(.7,-.42,1.3,0);x.quadraticCurveTo(.7,.42,-1.1,.3);x.closePath();x.fill();x.fillStyle="#7a4a26";x.beginPath();x.ellipse(0,0,.75,.18,0,0,TAU);x.fill();x.fillStyle="#efe8d8";x.fillRect(-.5,-.04,1.2,.08);x.restore()}
  if(opt.orca){const b=TANK[r],cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;x.save();round(x,b[0]+.08,b[1]+.08,b[2]-b[0]-.16,b[3]-b[1]-.16,r=="pizza"?.45:.24);x.clip();const g=x.createRadialGradient(cx,cz,.3,cx,cz,6);g.addColorStop(0,"#1f8fb8");g.addColorStop(1,"#06283f");x.fillStyle=g;x.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);
   const q=t*.35,ox=cx+(r=="pizza"?Math.sin(q*2)*.15:Math.sin(q)*2.7),oz=cz+(r=="pizza"?Math.sin(q)*4.2:Math.sin(q*2)*.1),od=r=="pizza"?(Math.cos(q)>0?1.57:-1.57):Math.cos(q)>0?0:Math.PI,L=r=="pizza"?1:.72;x.translate(ox,oz);x.rotate(od);x.scale(L,L);x.fillStyle="#080b0e";x.beginPath();x.ellipse(0,0,1.45,.46,0,0,TAU);x.fill();x.beginPath();x.moveTo(-1.2,0);x.lineTo(-1.95,-.5+Math.sin(t*3)*.1);x.lineTo(-1.7,0);x.lineTo(-1.95,.5+Math.sin(t*3)*.1);x.fill();for(const s of[-1,1]){x.beginPath();x.ellipse(.45,s*.55,.34,.15,s*.9,0,TAU);x.fill();x.fillStyle="#f2f5f5";x.beginPath();x.ellipse(.86,s*.25,.2,.075,s*.2,0,TAU);x.fill();x.fillStyle="#080b0e"}x.fillStyle="#8a949b";x.beginPath();x.ellipse(-.25,0,.3,.13,0,0,TAU);x.fill();x.restore()}
  // the tables' rings, plates, glasses and guests
  if(flashT>0)flashT-=dt;const big=k*.44;
  for(const e of info.values()){const T=e.t,col=TINT[e.stage],on1=sel===T.id,fl=flashT>0&&flashS===e.stage,ringOn=e.party||e.stage=="reset";
   if(e.at>0)e.at=Math.max(0,e.at-dt*.9);
   const more=e.at*.35+(on1?.05*Math.sin(t*3)+.08:0)+(fl?.12+.1*Math.sin(t*9):0);
   if(ringOn||on1||fl){x.strokeStyle=on1?"#ffe6ae":col;x.globalAlpha=e.stage=="reset"?.45:1;x.lineWidth=(on1||fl?.13:.1)+e.at*.06;x.beginPath();const w=T.W/2*e.F+.12+more,d=T.D/2*e.F+.12+more;if(T.shape=="c")x.arc(T.X,T.Z,w,0,TAU);else x.roundRect(T.X-w,T.Z-d,w*2,d*2,.16);x.stroke();x.globalAlpha=.22;x.lineWidth=.32;x.stroke();x.globalAlpha=1}
   const here=e.in&&e.party;
   for(let i=0;i<e.S.length;i++){const P=e.P[i],s=e.S[i];const f=here&&e.food.length&&i<e.n?e.food[i%Math.max(e.n,e.food.length)]:null,has=here&&i<e.n;
    if(f){const im=plateAt(f,big);if(im){x.fillStyle="rgba(30,12,2,.4)";x.beginPath();x.arc(P[0]+.02,P[1]+.045,.21,0,TAU);x.fill();x.drawImage(im,P[0]-.225,P[1]-.225,.45,.45)}}
    else if(e.stage!="reset"&&!(has&&e.stage=="bill")){x.fillStyle="rgba(30,12,2,.3)";x.beginPath();x.arc(P[0]+.012,P[1]+.03,.165,0,TAU);x.fill();x.fillStyle="#f6f0e4";x.beginPath();x.arc(P[0],P[1],.16,0,TAU);x.fill();x.strokeStyle="rgba(130,80,40,.35)";x.lineWidth=.014;x.beginPath();x.arc(P[0],P[1],.1,0,TAU);x.stroke()}
    const gx=P[0]+s[3]*.2+s[2]*.17,gz=P[1]-s[2]*.2+s[3]*.17;if(e.stage!="reset"&&T.room!="bar"||has){x.fillStyle="rgba(235,245,245,.5)";x.beginPath();x.arc(gx,gz,.062,0,TAU);x.fill();const d=has&&e.drink.length?e.drink[i%e.drink.length]:null;if(d){x.fillStyle=GLASSC[d];x.beginPath();x.arc(gx,gz,.046,0,TAU);x.fill()}x.fillStyle="rgba(255,255,255,.85)";x.beginPath();x.arc(gx-.02,gz-.02,.013,0,TAU);x.fill()}
    if(has){const w=e.who[i],l=Math.sin(t*w.sp+w.ph);person(x,s[0]+s[2]*.03,s[1]+s[3]*.03,Math.atan2(s[3],s[2])+l*.16,{...w,F:Math.sqrt(e.F),reach:e.stage=="main"||e.stage=="ent"||e.stage=="des"?.05+.05*Math.max(0,Math.sin(t*w.sp*2.3+w.ph)):0},l)}}
   if(here&&e.stage=="bill"){x.save();x.translate(T.X+.2,T.Z+.18);x.rotate(.25);x.fillStyle="#2a1712";x.fillRect(-.13,-.18,.26,.36);x.fillStyle="#fbf5e6";x.fillRect(-.1,-.15,.2,.29);x.restore()}}
  // staff
  if(!opt.dim){for(const c of chefs){const l=Math.sin(t*1.3*c.sp+c.ph);person(x,c.x+Math.sin(t*.4+c.ph)*.18*(Math.abs(Math.cos(c.dir))<.5?1:0),c.z+Math.sin(t*.4+c.ph)*.18*(Math.abs(Math.cos(c.dir))<.5?0:1),c.dir+l*.2,{...c,reach:.06+.06*Math.sin(t*4+c.ph)},l)}
   const bz0=r=="pizza"?-.6:3.7;person(x,bar.x,bz0+Math.sin(t*.32)*(r=="pizza"?3.4:1.9),Math.sin(t*.9)*.3,{...bar,reach:.08+.05*Math.sin(t*5)},0);
   if(r=="fine")person(x,player.x,player.z,1.57+Math.sin(t*1.7)*.1,{...player,reach:.12+.04*Math.sin(t*6)},Math.sin(t*1.7));
   for(const w of waiters){if(dt)tickW(w,dt);const mv=w.path.length?Math.sin(t*11+w.ph)*.6:Math.sin(t+w.ph)*.3;person(x,w.x,w.z,w.dir,{...w,tray:w.carry,reach:w.carry?.1:0},mv);if(w.carry){const a=w.x+Math.cos(w.dir)*.38+Math.sin(w.dir)*.12,b=w.z+Math.sin(w.dir)*.38-Math.cos(w.dir)*.12,im=w.carry[0]=="#"?null:plateAt(w.carry,big);if(im)x.drawImage(im,a-.21,b-.21,.42,.42);else{x.fillStyle=w.carry=="#7a1426"?"#b98f4a":"#f3ecdf";x.beginPath();x.arc(a,b,.19,0,TAU);x.fill();if(w.carry=="#7a1426"){x.fillStyle="#7a1426";for(const q of[-.07,.07]){x.beginPath();x.arc(a+q,b,.05,0,TAU);x.fill()}}}}}}
  for(let i=walkers.length-1;i>=0;i--){const w=walkers[i];if(w.wait>0){w.wait-=dt;if(w.done&&w.z>7.4)continue}else if(stepW(w,dt)){walkers.splice(i,1);w.done&&w.done();continue}person(x,w.x,w.z,w.dir,w,Math.sin(t*11+w.ph)*.6)}
  // candlelight, the oven's fire, the burners
  x.globalCompositeOperation="lighter";const G=glow(),lampAt=(a,b,R,s)=>{x.globalAlpha=Math.max(0,Math.min(1,s));x.drawImage(G,a-R,b-R,R*2,R*2)};
  for(const e of info.values()){if(opt.dim)break;const T=e.t;candle(T).forEach(([a,b],i)=>{const f=.8+.12*Math.sin(t*7.3+T.X*3+i)+.08*Math.sin(t*17+T.Z*5);lampAt(T.X+a,T.Z+b,e.party?.85:.5,(e.party?.5:.28)*f)})}
  if(r=="pizza"&&!opt.dim){const f=.75+.15*Math.sin(t*9)+.1*Math.sin(t*23);lampAt(-5.2,-4.95,1.5,f);lampAt(-5.2+Math.sin(t*13)*.1,-5.15,.6,1)}
  if(!opt.dim)for(let i=0;i<4;i++){const q=r=="pizza"?[-1.5+i*1.45,-6.97]:[9.72,-6.2+i*1.3];lampAt(q[0],q[1],.42,.28+.14*Math.sin(t*11+i*2))}
  x.globalAlpha=1;x.globalCompositeOperation="source-over";
  // steam off the mains
  if(!quiet)for(const e of info.values())if(e.in&&e.party&&e.stage=="main"&&kz>1.4)for(let i=0;i<e.n;i++){const P=e.P[i];for(let j=0;j<2;j++){const l=(t*.35+j*.5+i*.23)%1;x.globalAlpha=.16*Math.sin(l*Math.PI);x.fillStyle="#fff";x.beginPath();x.arc(P[0]+Math.sin(t+i+j*3)*.06,P[1]-l*.3,.06+l*.1,0,TAU);x.fill()}}
  x.globalAlpha=1;
  // table numbers: always the same size on the glass, whatever the zoom
  x.setTransform(1,0,0,1,0,0);const X=a=>(a-view[0])*k,Z=b=>(b-view[1])*k,fs=dpr*(kz>1.5?12:8.6),R=fs*.78;x.textAlign="center";x.textBaseline="middle";
  for(const e of info.values()){const T=e.t,a=X(T.X+(T.room=="bar"?-.02:0)),b=Z(T.Z),col=TINT[e.stage],w=Math.max(R,x.measureText(T.id).width/2+fs*.35);x.font=`700 ${fs}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;x.fillStyle=e.party?col:"rgba(24,15,9,.72)";x.beginPath();x.roundRect(a-w,b-R,w*2,R*2,R);x.fill();x.lineWidth=dpr;x.strokeStyle=e.party?"rgba(20,10,4,.7)":"rgba(230,205,160,.45)";x.stroke();x.fillStyle=e.party?"#160d06":"#e6d6ba";x.fillText(T.id,a,b+dpr*.5)}
  for(let i=pops.length-1;i>=0;i--){const p=pops[i];p.l+=dt/1.8;if(p.l>=1){pops.splice(i,1);continue}x.globalAlpha=Math.min(1,p.l*6)*Math.min(1,(1-p.l)*2.5);x.font=`600 ${dpr*(kz>1.5?26:18)}px "Cormorant Garamond",Georgia,serif`;x.lineWidth=dpr*3;x.strokeStyle="rgba(20,8,2,.8)";x.fillStyle="#ffdf94";const a=X(p.x),b=Z(p.z)-dpr*(14+34*(1-Math.pow(1-p.l,2)));x.strokeText(p.s,a,b);x.fillText(p.s,a,b);x.globalAlpha=1}}
 const kick=()=>{if(quiet&&!pend){pend=true;requestAnimationFrame(ms=>{pend=false;if(on)draw(4000,0)})}};
 const loop=ms=>{if(!on)return;if(!cv.isConnected)return stop();requestAnimationFrame(loop);if(document.hidden||!seen){last=0;return}const gap=ms-last;if(last&&gap<31)return;const dt=last?Math.min(.1,gap/1000):0;last=ms;draw(ms,dt)};
 const io=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting});io.observe(box);const ro=new ResizeObserver(()=>{if(sizes()){restill();kick()}});ro.observe(box);
 function stop(){if(!on)return;on=false;io.disconnect();ro.disconnect()}
 // the textures arrive after the first paint: paint again when they are all in, and again as each plate photo lands under reduced motion
 Promise.all(Object.values(MATS).map(m=>pic(m).ready)).then(()=>{if(on){restill();kick()}});
 if(!quiet)requestAnimationFrame(loop);
 return{data,focus,flash,stop,seats:t=>seatsOf(t,r)}}
return{mount,VIEW,TINT,seatsOf}})();
