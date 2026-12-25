/* Mise — Blake's restaurants: the engine (no screen). Two Italian restaurants trade on real Sydney time,
   a quarter hour at a time. While the player is away the engine catches up from the last saved moment,
   so watching and not watching give the same figures. Every service is posted to a double-entry journal.
   All prices, costs and demand settings here are made-up numbers for the game, not real statistics. */
const SAM=(()=>{
const KEY="margin-sam-v1",TZ="Australia/Sydney",TICK=9e5,DAY=864e5,MAXBACK=35*DAY;
const h32=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const r2=x=>Math.round(x*100)/100;
const DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],DAYN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
let fmt;try{fmt=new Intl.DateTimeFormat("en-AU",{timeZone:TZ,weekday:"short",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}catch(e){fmt=null}
const cache=new Map();
/* Sydney wall-clock parts for a moment in time */
function syd(ms){const k=Math.floor(ms/6e4);if(cache.has(k))return cache.get(k);let o;
 if(fmt){const p={};for(const x of fmt.formatToParts(new Date(ms)))p[x.type]=x.value;o={dow:DOW.indexOf(p.weekday),h:+p.hour%24,m:+p.minute,ymd:`${p.year}-${p.month}-${p.day}`}}
 else{const d=new Date(ms+10*36e5);o={dow:d.getUTCDay(),h:d.getUTCHours(),m:d.getUTCMinutes(),ymd:d.toISOString().slice(0,10)}}
 if(cache.size>5000)cache.clear();cache.set(k,o);return o}
const clock=sp=>{const h=sp.h%12||12;return`${h}:${String(sp.m).padStart(2,"0")} ${sp.h<12?"am":"pm"}`};
const hh=x=>{const h=Math.floor(x),m=Math.round((x-h)*60);return clock({h,m})};

/* ---------- the two restaurants (game settings, made up for teaching) ---------- */
/* nights: expected guests on a normal night at Blake's usual price. Both close on Monday, which is books day. */
const REST={
 fine:{id:"fine",name:"Il Margine",kind:"Fine dining",seats:60,blurb:"Sixty seats, candles and white tablecloths. A six-course tasting menu that guests book weeks ahead.",
  from:17,to:23,days:[2,3,4,5,6,0],nights:[50,0,50,50,50,100,100],prof:{17:.8,18:.6,19:1,20:.7,21:.8,22:.2},tips:{quiet:[120,180],busy:[300,500]},
  price:{min:80,max:320,step:5,def:165},choke:440,early:{to:18.5,choke:300},stay:2,
  team:{boh:5,foh:10},casual:{busy:13,quiet:8,min:3,max:13,rate:38,shift:7},perStaff:3.9,
  food:{std:55,prem:68},qual:{std:1,prem:1.1},fair:{std:165,prem:190},rent:4000,lease:2000,
  head:{chef:120000,mgr:90000},party:[2,2,2,2,2,4,4,3,6],rep0:3.6,tables:12,
  menu:[["Tasting menu (six courses)",145,44,.7],["À la carte: osso buco",58,17,.15],["Wine pairing",85,26,.45],["Tiramisu",22,5,.2]],
  sens:"Fine diners don't watch the price closely. Few places offer the same night out."},
 pizza:{id:"pizza",name:"Trattoria Pronto",kind:"High volume",seats:90,blurb:"Ninety seats, a wood-fired oven and a queue out the door on Friday night. Pizza, pasta and quick turns.",
  from:17,to:23,days:[2,3,4,5,6,0],nights:[150,0,150,150,150,200,200],prof:{17:.8,18:.6,19:1,20:.7,21:.8,22:.2},tips:{quiet:[80,120],busy:[300,500]},
  price:{min:25,max:80,step:1,def:52},choke:80,early:{to:18.5,choke:60},stay:2,
  team:{boh:10,foh:20},casual:{busy:28,quiet:16,min:6,max:28,rate:33,shift:6},perStaff:4.6,
  food:{std:14,prem:17},qual:{std:1,prem:1.06},fair:{std:52,prem:58},rent:5000,lease:2500,
  head:{chef:120000,mgr:90000},party:[1,2,2,2,3,4,4,5],rep0:3.8,tables:15,
  menu:[["Margherita pizza",24,6,.45],["Spaghetti carbonara",28,7,.35],["Garlic bread",12,2,.4],["House wine (glass)",13,3,.5],["Gelato",9,2,.2]],
  sens:"Pizza and pasta buyers watch the price. There are three other places on the same street."}};
const RIDS=["fine","pizza"];
/* the Mise game layer (js/mise.js) registers itself here: menu-driven spend, roster by role, decor and unlocks */
let L=null;const setLayer=x=>{L=x};
const SAM_PAY=150000,OWNER_DRAW=200000,OWNERS=["You","Frank"],CAPITAL=50000,WK=52;

/* ---------- daily events (the same for every player on the same Sydney day) ---------- */
const EV={
 none:{t:"An ordinary night",d:"Nothing unusual. A normal night of trade.",fine:1,pizza:1,cost:1},
 rain:{t:"Rain all evening",d:"People stay closer to home. The trattoria does better and Il Margine does worse.",fine:.88,pizza:1.12,cost:1},
 footy:{t:"Big footy final tonight",d:"Crowds want pizza in front of the big screen, not a six-course menu.",fine:.85,pizza:1.25,cost:1},
 critic:{t:"A food critic is in town",d:"Word gets around. More people want a table at Il Margine.",fine:1.15,pizza:1,cost:1},
 tomato:{t:"Tomato prices jump",d:"A storm hit the growers. Every plate costs more to make. That's a supply shock to Blake's costs.",fine:1,pizza:1,cost:1.25},
 heat:{t:"Heatwave",d:"Too hot to go out. Fewer guests at both restaurants.",fine:.85,pizza:.85,cost:1},
 hols:{t:"School holidays",d:"Families are out early. The trattoria is busier.",fine:1,pizza:1.15,cost:1},
 fest:{t:"Street festival nearby",d:"Crowds on the street all evening. Both restaurants get more walk-ins.",fine:1.15,pizza:1.2,cost:1}};
const EVK=["rain","footy","critic","tomato","heat","hols","fest"];
function dayEvent(ymd){const r=rng(h32("ev"+ymd));return r()<.4?EVK[Math.floor(r()*EVK.length)]:"none"}

/* ---------- chart of accounts. Codes are our own, for the Xero export. Debit balances are positive. ---------- */
const ACC=[["090","Cash at bank","Asset"],["160","Fit-out and decor","Asset"],["111","Takings to bank: Il Margine","Asset"],["112","Takings to bank: Trattoria Pronto","Asset"],
 ["800","Accounts payable","Liability"],["814","Wages payable","Liability"],["815","Tips held for staff","Liability"],
 ["960","Owner's capital: You","Equity"],["961","Owner's capital: Frank","Equity"],["970","Drawings: You","Equity"],["971","Drawings: Frank","Equity"],
 ["200","Sales revenue","Revenue"],["310","Cost of food sold","Expense"],["477","Casual wages","Expense"],["478","Salaries","Expense"],["400","Advertising and promotions","Expense"],["469","Rent","Expense"],["470","Lease, insurance and utilities","Expense"],["480","Staff training and meals","Expense"],["481","Complaints: comps and refunds","Expense"]];
const CODE=Object.fromEntries(ACC.map(a=>[a[1],a[0]]));
const TILL={fine:"Takings to bank: Il Margine",pizza:"Takings to bank: Trattoria Pronto"};

/* ---------- state ---------- */
function lastMonday(now){let t=Math.floor(now/TICK)*TICK-2*DAY;for(let i=0;i<8*96;i++,t-=TICK){const sp=syd(t);if(sp.dow===1&&sp.h===9&&sp.m===0)return t}return Math.floor((now-3*DAY)/TICK)*TICK}
function fresh(now){const t0=lastMonday(now),sp=syd(t0);
 const st={v:2,t:t0,day:sp.ymd,born:t0,jn:0,bal:{},journal:[],days:[],weeks:[],away:null,r:{},best:{room:0},daily:{},lessons:{},flags:{}};
 for(const rid of RIDS){const c=REST[rid];st.r[rid]={set:{price:c.price.def,early:0,busy:c.casual.busy,quiet:c.casual.quiet,qual:"std",shut:[]},rep:c.rep0,cur:null,hist:[]}}
 post(st,{t:t0,r:"",desc:"You and Frank each put $50,000 into the business",lines:[["Cash at bank",2*CAPITAL,0],["Owner's capital: You",0,CAPITAL],["Owner's capital: Frank",0,CAPITAL]]});
 if(L)L.ensure(st);st.wk={start:sp.ymd};monday(st,t0,sp,true);dayRow(st,sp.ymd);return st}
function load(now=Date.now()){let st=null;try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!st||st.v!==2||!st.r||!st.r.fine)st=fresh(now);else if(L)L.ensure(st);return st}
function save(st){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
function reset(){try{localStorage.removeItem(KEY)}catch(e){}}

function post(st,{t,r,desc,lines}){const sp=syd(t),e={n:++st.jn,t,ymd:sp.ymd,time:clock(sp),r,desc,lines:lines.filter(l=>l[1]||l[2]).map(l=>[l[0],r2(l[1]),r2(l[2]),l[3]??r])};
 for(const[a,dr,cr]of e.lines)st.bal[a]=r2((st.bal[a]||0)+dr-cr);st.journal.push(e);if(st.journal.length>800)st.journal.splice(0,st.journal.length-800);return e}
function dayRow(st,ymd){let d=st.days.find(x=>x.ymd===ymd);if(!d){const sp=syd(Date.parse(ymd+"T12:00:00+10:00"));d={ymd,dow:sp.dow,ev:dayEvent(ymd)};
 for(const rid of RIDS)d[rid]={open:0,covers:0,lost:0,rev:0,food:0,wages:0};st.days.push(d);st.days.sort((a,b)=>a.ymd<b.ymd?-1:1);if(st.days.length>70)st.days.splice(0,st.days.length-70)}return d}

const isOpenAt=(rid,sp)=>{const c=REST[rid],x=sp.h+sp.m/60;return c.days.includes(sp.dow)&&x>=c.from&&x<c.to};
const repMult=rep=>.6+.12*rep;
const busyNight=(rid,dow)=>REST[rid].nights[dow]>=Math.max(...REST[rid].nights);
const staffOn=(rid,set,dow)=>(busyNight(rid,dow)?set.busy:set.quiet)+2;   /* casuals on the roster plus the head chef and manager */
const staffCap=(c,S)=>Math.min(c.seats/c.stay,c.perStaff*S**.7);          /* guests per hour the team (or the seats) can handle */
const profSum=c=>{let s=0;for(let x=c.from;x<c.to-1e-9;x+=.25)s+=c.prof[Math.floor(x)]||0;return s};
/* expected guests in one quarter hour, before seats and staff limit it */
function demandQ(rid,o){const c=REST[rid],x=o.x,early=x<c.early.to,P=early?o.P*(1-(o.early||0)/100):o.P,ch=early?c.early.choke:c.choke,P0=c.price.def;
 const lin=Math.max(0,1-P/ch)/Math.max(.01,1-P0/ch);
 return{P,d:(o.nights??c.nights[o.dow])*((c.prof[Math.floor(x)]||0)/profSum(c))*(repMult(o.rep)/repMult(c.rep0))*c.qual[o.q||"std"]*(o.mult??EV[o.ev||"none"][rid])*lin}}
/* one quarter hour of trade. Pure: reads the state, changes nothing */
function tickCalc(st,rid,t){const sp=syd(t);if(!isOpenAt(rid,sp))return null;const R=st.r[rid],set=R.set,c=REST[rid];
 if(set.shut.includes(sp.ymd))return{closed:true};
 const ek=dayEvent(sp.ymd),rnd=rng(h32(rid+t)),x=sp.h+sp.m/60;
 const sr=v=>{const f=Math.floor(v);return f+(rnd()<v-f?1:0)};
 if(L&&st.m){const m=L.mods(st,rid,sp.dow,ek),{d:b0}=demandQ(rid,{x,P:c.price.def,dow:sp.dow,rep:R.rep,ev:ek});
  const d=sr(b0*m.dm*(.8+.4*rnd())),cap=sr(m.cap/4),served=Math.min(d,cap),lost=d-served,o=L.orders(st,rid,t,served,ek);
  return{t,sp,P:served?r2(o.rev/served):m.spend,S:m.staff+2,q:"std",served,lost,rev:o.rev,food:o.food,wages:m.wpt,ek,dish:o.dish}}
 const S=staffOn(rid,set,sp.dow);
 const{P,d:base}=demandQ(rid,{x,P:set.price,early:set.early,dow:sp.dow,rep:R.rep,q:set.qual,ev:ek});
 const d=sr(base*(.8+.4*rnd())),cap=sr(staffCap(c,S)/4),served=Math.min(d,cap),lost=d-served;
 return{t,sp,P,S,q:set.qual,served,lost,rev:served*P,food:served*c.food[set.qual]*EV[ek].cost,wages:(S-2)*c.casual.rate*c.casual.shift/((c.to-c.from)*4),ek}}

function closeService(st,rid,t){const R=st.r[rid],s=R.cur;if(!s)return;R.cur=null;const c=REST[rid],nm=`${DAYN[syd(s.start).dow]} dinner`;
 if(s.rev)post(st,{t,r:rid,desc:`${c.name}: takings, ${nm}, ${s.covers} guests (held to bank on Monday)`,lines:[[TILL[rid],s.rev,0],["Sales revenue",0,s.rev]]});
 const busy=busyNight(rid,syd(s.start).dow),tr=c.tips[busy?"busy":"quiet"],tip=s.covers?Math.round((tr[0]+(tr[1]-tr[0])*rng(h32("tip"+rid+s.start))())*Math.min(1.3,s.covers/(c.nights[syd(s.start).dow]||1))):0;s.tips=tip;
 if(tip)post(st,{t,r:rid,desc:`${c.name}: tips added to card bills, ${nm}. Held for staff: not Blake's revenue`,lines:[[TILL[rid],tip,0],["Tips held for staff",0,tip]]});
 if(s.food)post(st,{t,r:rid,desc:`${c.name}: food used, ${nm}, on the supplier's account`,lines:[["Cost of food sold",s.food,0],["Accounts payable",0,s.food]]});
 post(st,{t,r:rid,desc:`${c.name}: casual wages, ${nm}, ${s.staff-2} casuals (paid on Monday)`,lines:[["Casual wages",s.wages,0],["Wages payable",0,s.wages]]});
 const d=dayRow(st,s.ymd)[rid];d.open++;d.covers+=s.covers;d.lost+=s.lost;d.rev=r2(d.rev+s.rev);d.food=r2(d.food+s.food);d.wages=r2(d.wages+s.wages);d.tips=(d.tips||0)+tip;
 s.end=t;R.hist.unshift(s);R.hist.length=Math.min(R.hist.length,3);
 if(st.away){const a=st.away;a.services++;a.covers+=s.covers;a.lost+=s.lost;a.rev+=s.rev;
  const b=(a.by||(a.by={}))[rid]||(a.by[rid]={services:0,covers:0,lost:0,rev:0,contrib:0,dish:{}});b.services++;b.covers+=s.covers;b.lost+=s.lost;b.rev=r2(b.rev+s.rev);b.contrib=r2(b.contrib+s.rev-s.food-s.wages);
  for(const k in s.dish||{})b.dish[k]=(b.dish[k]||0)+s.dish[k]}}

/* the week's fixed costs, by restaurant (rent, lease, the head chef's and manager's salaries) */
const weekFixed=(rid,st)=>{const c=REST[rid],x=L&&st&&st.m?L.upkeep(st,rid):0;return{rent:c.rent,lease:c.lease+x,sal:r2((c.head.chef+c.head.mgr)/WK)}};
/* Monday 9 am: close last week's books, write the weekly summary, then bank, pay and draw for the new week */
function monday(st,t,sp,first){
 if(!first){const from=st.wk.start,days=st.days.filter(d=>d.ymd>=from&&d.ymd<sp.ymd),w={from,to:days.length?days[days.length-1].ymd:from,made:sp.ymd,r:{}};
  for(const rid of RIDS){const o={covers:0,lost:0,rev:0,food:0,wages:0,nights:0};for(const d of days){const x=d[rid];o.covers+=x.covers;o.lost+=x.lost;o.rev+=x.rev;o.food+=x.food;o.wages+=x.wages;o.nights+=x.open}
   Object.assign(o,st.wk[rid]||{rent:0,lease:0,sal:0});o.net=r2(o.rev-o.food-o.wages-o.rent-o.lease-o.sal);w.r[rid]=o}
  w.ho=st.wk.ho||0;w.net=r2(w.r.fine.net+w.r.pizza.net-w.ho);w.draw=st.wk.draw||0;w.cash=st.bal["Cash at bank"]||0;
  st.weeks.unshift(w);st.weeks.length=Math.min(st.weeks.length,12);if(st.away)st.away.weeks++}
 const bank=RIDS.map(rid=>[rid,st.bal[TILL[rid]]||0]).filter(x=>x[1]>0);
 if(bank.length)post(st,{t,r:"",desc:"Bank both restaurants' takings into the one business account (consolidation)",lines:[["Cash at bank",bank.reduce((a,x)=>a+x[1],0),0,""],...bank.map(([rid,v])=>[TILL[rid],0,v,rid])]});
 const ap=-(st.bal["Accounts payable"]||0);if(ap>0)post(st,{t,r:"",desc:"Pay the food supplier's bill for last week",lines:[["Accounts payable",ap,0],["Cash at bank",0,ap]]});
 const wp=-(st.bal["Wages payable"]||0);if(wp>0)post(st,{t,r:"",desc:"Pay last week's casual wages",lines:[["Wages payable",wp,0],["Cash at bank",0,wp]]});
 const tp=-(st.bal["Tips held for staff"]||0);if(tp>0)post(st,{t,r:"",desc:"Pass last week's tips on to the staff",lines:[["Tips held for staff",tp,0],["Cash at bank",0,tp]]});
 st.wk={start:sp.ymd,ho:r2(SAM_PAY/WK),draw:r2(2*OWNER_DRAW/WK)};
 const sal=RIDS.map(rid=>[rid,weekFixed(rid,st).sal]),ho=r2(SAM_PAY/WK);
 post(st,{t,r:"",desc:"Salaries for the week: each head chef and manager, and Blake (operations manager for both)",lines:[...sal.map(([rid,v])=>["Salaries",v,0,rid]),["Salaries",ho,0,"ho"],["Cash at bank",0,r2(sal.reduce((a,x)=>a+x[1],0)+ho),""]]});
 for(const rid of RIDS){const f=weekFixed(rid,st);st.wk[rid]=f;post(st,{t,r:rid,desc:`${REST[rid].name}: rent and lease for the week (paid whether busy or quiet)`,lines:[["Rent",f.rent,0],["Lease, insurance and utilities",f.lease,0],["Cash at bank",0,f.rent+f.lease]]})}
 const dr=r2(OWNER_DRAW/WK);post(st,{t,r:"",desc:"Owners' drawings for the week: you and Frank each take your share",lines:[["Drawings: You",dr,0],["Drawings: Frank",dr,0],["Cash at bank",0,2*dr]]})}

function newDay(st,t,sp){const prev=st.days.find(x=>x.ymd===st.day);
 if(prev)for(const rid of RIDS){const R=st.r[rid],c=REST[rid],d=prev[rid];if(!d.covers)continue;
  const avgP=d.rev/d.covers,walk=d.lost/(d.covers+d.lost),fair=L&&st.m?L.fair(st,rid):c.fair[R.set.qual];
  const target=Math.max(1,Math.min(5,3.4+(L&&st.m?L.repBonus(st,rid):R.set.qual=="prem"?.7:0)-Math.max(0,(avgP-fair)/fair)*4+Math.max(0,(fair-avgP)/fair)*1.5-walk*5));
  R.rep=r2(R.rep+(target-R.rep)*.2);d.rep=R.rep}
 st.day=sp.ymd;dayRow(st,sp.ymd);if(L&&st.m)L.newDay(st,sp);for(const rid of RIDS){const R=st.r[rid];R.set.shut=R.set.shut.filter(y=>y>=sp.ymd)}}

/* run the restaurants forward to now, one quarter hour at a time */
function advance(st,now=Date.now()){let t=st.t;if(now-t>MAXBACK){t=Math.floor((now-MAXBACK)/TICK)*TICK;for(const rid of RIDS)st.r[rid].cur=null}
 let n=0;while(t+TICK<=now){const sp=syd(t);if(sp.ymd!==st.day)newDay(st,t,sp);
  if(sp.dow===1&&sp.h===9&&sp.m===0&&st.wk.start!==sp.ymd)monday(st,t,sp);
  for(const rid of RIDS){const R=st.r[rid],x=tickCalc(st,rid,t);
   if(x&&!x.closed){const key=sp.ymd;if(R.cur&&R.cur.key!==key)closeService(st,rid,t);
    if(!R.cur)R.cur={key,ymd:sp.ymd,start:t,covers:0,lost:0,rev:0,food:0,wages:0,staff:x.S,P:x.P,q:x.q,ticks:[],dish:{}};
    const s=R.cur;s.covers+=x.served;s.lost+=x.lost;s.rev=r2(s.rev+x.rev);s.food=r2(s.food+x.food);s.wages=r2(s.wages+x.wages);s.staff=Math.max(s.staff,x.S);s.P=R.set.price;s.ticks.push([t,x.served,x.lost,x.P]);if(x.dish){s.dish=s.dish||{};for(const k in x.dish)s.dish[k]=(s.dish[k]||0)+x.dish[k]}}
   else if(R.cur)closeService(st,rid,t)}
  t+=TICK;n++}
 st.t=t;return n}

/* when does this restaurant next open? */
function nextOpen(st,rid,now=Date.now()){let t=Math.ceil(now/TICK)*TICK;for(let i=0;i<9*96;i++,t+=TICK){const sp=syd(t);if(isOpenAt(rid,sp)&&!st.r[rid].set.shut.includes(sp.ymd))return{t,sp}}return null}
function status(st,rid,now=Date.now()){const sp=syd(now),c=REST[rid];if(isOpenAt(rid,sp)&&st.r[rid].set.shut.includes(sp.ymd))return{open:false,shut:true,label:"Closed tonight"};
 if(isOpenAt(rid,sp))return{open:true,label:`Open now · dinner until ${hh(c.to)}`};const n=nextOpen(st,rid,now);
 if(!n)return{open:false,label:"Closed"};const same=n.sp.ymd===sp.ymd;
 return{open:false,label:`${sp.dow===1?"Closed Mondays (books day)":"Closed"} · opens ${same?"today":syd(now+DAY).ymd===n.sp.ymd?"tomorrow":DAYN[n.sp.dow]} ${clock(n.sp)}`}}

/* split a quarter hour's guests into parties with arrival times (for drawing only; totals match the books) */
function parties(rid,tk){const[t,served,lost,P]=tk,c=REST[rid],r=rng(h32("p"+rid+t)),out=[];let left=served;
 while(left>0){let n=c.party[Math.floor(r()*c.party.length)];n=Math.min(n,left);left-=n;
  const items=[];for(const m of c.menu)if(r()<m[3])items.push(m[0]);if(!items.length)items.push(c.menu[0][0]);
  out.push({a:t+Math.floor(r()*TICK),n,walk:false,bill:n*P,items})}
 let l=lost;while(l>0){const n=Math.min(l,1+Math.floor(r()*3));l-=n;out.push({a:t+Math.floor(r()*TICK),n,walk:true})}
 return out.sort((a,b)=>a.a-b.a)}

/* ---------- one whole dinner service with no noise (lessons and the Daily Special) ---------- */
/* o: {P, S (total staff), early, dow, rep, q, ev, mult, nights, foodCost, noCap} */
function service(rid,o){const c=REST[rid],q=o.q||"std",rep=o.rep??c.rep0,ek=o.ev||"none",foodC=o.foodCost??c.food[q]*EV[ek].cost,S=o.S??(c.casual.busy+2);
 let covers=0,lost=0,rev=0;for(let x=c.from;x<c.to-1e-9;x+=.25){const{P,d}=demandQ(rid,{...o,x,rep,q,ev:ek}),cap=o.noCap?1e9:staffCap(c,S)/4,sv=Math.min(d,cap);covers+=sv;lost+=Math.max(0,d-cap);rev+=sv*P}
 const food=covers*foodC,wages=(S-2)*c.casual.rate*c.casual.shift;return{covers,lost,rev,food,wages,vc:food+wages,profit:rev-food-wages}}
function bestService(rid,o){const c=REST[rid];let best=null;for(let P=c.price.min;P<=c.price.max;P+=c.price.step)for(let L=c.casual.min;L<=c.casual.max;L++){const x=service(rid,{...o,P,S:L+2});if(!best||x.profit>best.profit)best={...x,P,L}}return best}

/* ---------- the Daily Special: one puzzle per Sydney day, the same for everyone ---------- */
function daily(now=Date.now()){const sp=syd(now),r=rng(h32("daily"+sp.ymd)),rid=r()<.5?"fine":"pizza",c=REST[rid];
 const dow=c.days[Math.floor(r()*c.days.length)],ek=r()<.55?EVK[Math.floor(r()*EVK.length)]:"none",q=r()<.35?"prem":"std",rep=r2(2.8+r()*1.8);
 const o={dow,ev:ek,q,rep},best=bestService(rid,o),num=Math.floor((Date.parse(sp.ymd)-Date.parse("2026-01-01"))/DAY)+1;
 return{num,ymd:sp.ymd,rid,o,best}}

/* ---------- books: profit and loss, trial balance ---------- */
function pl(st,{from,to,rid}={}){const o={covers:0,lost:0,rev:0,food:0,wages:0,days:0};
 for(const d of st.days){if(from&&d.ymd<from)continue;if(to&&d.ymd>to)continue;o.days++;for(const k of rid?[rid]:RIDS){const x=d[k];o.covers+=x.covers;o.lost+=x.lost;o.rev+=x.rev;o.food+=x.food;o.wages+=x.wages}}
 o.gross=o.rev-o.food;o.contrib=o.gross-o.wages;return o}
function tb(st){let dr=0,cr=0;const rows=ACC.map(([code,a,ty])=>{const b=st.bal[a]||0;const d=b>0?b:0,c=b<0?-b:0;dr+=d;cr+=c;return{code,a,ty,dr:r2(d),cr:r2(c)}});return{rows,dr:r2(dr),cr:r2(cr)}}
function totalProfit(st){const g=a=>st.bal[a]||0;return r2(-ACC.filter(a=>a[2]=="Revenue"||a[2]=="Expense").reduce((s,a)=>s+g(a[1]),0))}
const RNAME=r=>r=="fine"||r=="pizza"?REST[r].name:r=="ho"?"Head office":"";

/* ---------- Xero manual journal export (CSV). One journal per entry; the restaurant goes in a tracking category. ---------- */
const XERO_HEAD=["*Narration","*Date","Description","*AccountCode","*TaxRate","*Amount","TrackingName1","TrackingOption1"];
function xeroCsv(st,{from}={}){const q=v=>{v=String(v);return/[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v},rows=[XERO_HEAD];
 for(const e of st.journal){if(from&&e.ymd<from)continue;const[y,m,d]=e.ymd.split("-");
  for(const[a,dr,cr,r]of e.lines){const tn=RNAME(r);rows.push([e.desc,`${d}/${m}/${y}`,a,CODE[a],"BAS Excluded",r2(dr-cr).toFixed(2),tn?"Restaurant":"",tn])}}
 return rows.map(r=>r.map(q).join(",")).join("\r\n")}

/* ---------- a real .xlsx built in the browser (a zip of XML files, no library) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;
 for(const[name,text]of files){const nb=enc.encode(name),db=enc.encode(text),crc=crc32(db),h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,0,true);h.setUint32(14,crc,true);h.setUint32(18,db.length,true);h.setUint32(22,db.length,true);h.setUint16(26,nb.length,true);
  parts.push(new Uint8Array(h.buffer),nb,db);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,db.length,true);c.setUint32(24,db.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
  cen.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+db.length}
 const csz=cen.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csz,true);e.setUint32(16,off,true);
 const all=[...parts,...cen,new Uint8Array(e.buffer)],out=new Uint8Array(all.reduce((a,b)=>a+b.length,0));let p=0;for(const b of all){out.set(b,p);p+=b.length}return out}
const xe=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const col=i=>{let s="";i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
/* a cell is a string, a number, or {f:"formula",v:value,s:style}. styles: 1 bold, 2 money, 3 bold money, 4 italic note, 5 title */
function sheetXml(rows,widths){const r=rows.map((row,ri)=>`<row r="${ri+1}">${row.map((v,ci)=>{if(v==null||v==="")return"";const ref=col(ci)+(ri+1);
  let o=typeof v=="object"?v:{v},s=o.s?` s="${o.s}"`:typeof o.v=="number"?' s="2"':"";
  if(o.f!=null)return`<c r="${ref}"${s}><f>${xe(o.f)}</f>${o.v!=null?`<v>${o.v}</v>`:""}</c>`;
  if(typeof o.v=="number")return`<c r="${ref}"${s}><v>${o.v}</v></c>`;return`<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${xe(o.v)}</t></is></c>`}).join("")}</row>`).join("");
 return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${rows.freeze||1}" topLeftCell="A${(rows.freeze||1)+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${r}</sheetData></worksheet>`}
function workbookSheets(st){const B=x=>({v:x,s:1}),M=x=>({v:r2(x),s:2}),N=x=>({v:x,s:4});
 const readme=[[{v:"Blake's books",s:5}],[N("Made by the Margin study app. The restaurants are a game and every number is made up.")],[""],
  [B("Sheet"),B("What it shows")],["Journal","Every transaction in date order. Each entry has a debit (Dr) side and a credit (Cr) side, and they always match."],
  ["Nightly sales","One row per restaurant per night. Gross profit and contribution are Excel formulas: click a cell to see it."],
  ["Weekly summary","Each Monday Blake closes the week: each restaurant's profit, head office (Blake's salary), the consolidated profit, and what the owners drew."],
  ["Trial balance","The balance of every account. Total debits must equal total credits. That is how accountants check the books add up."],[""],
  [B("Account"),B("What it means")],...ACC.map(([c,a,ty])=>[`${c} ${a}`,{"Asset":"Asset: something the business owns.","Liability":"Liability: something the business owes.","Equity":"Equity: the owners' stake.","Revenue":"Revenue: income from guests.","Expense":"Expense: a cost of running the business."}[ty]]),[""],
  [N("Debit and credit just mean left and right. Assets, expenses and drawings go up with a debit. Liabilities, capital and revenue go up with a credit.")],
  [N("Tips are not revenue. Guests leave them for the staff, so Blake holds them as a liability and pays them out on Monday.")],
  [N("Drawings are not wages. They are owners taking money out of the business, so they lower equity and never appear in the profit and loss.")]];readme.freeze=0;
 const J=[[B("Entry"),B("Date"),B("Time"),B("Account code"),B("Account"),B("Restaurant"),B("Debit"),B("Credit"),B("Narration")]];let tdr=0,tcr=0;
 for(const e of st.journal)e.lines.forEach(([a,dr,cr,r],i)=>{tdr+=dr;tcr+=cr;J.push([i?"":e.n,i?"":e.ymd,i?"":e.time,CODE[a],cr?"      "+a:a,RNAME(r),dr?M(dr):"",cr?M(cr):"",i?"":N(e.desc)])});
 const jl=J.length;J.push([B("Totals"),"","","","","",{f:`SUM(G2:G${jl})`,v:r2(tdr),s:3},{f:`SUM(H2:H${jl})`,v:r2(tcr),s:3},N("Debits and credits always match.")]);
 const P=[[B("Date"),B("Night"),B("Restaurant"),B("Tonight's event"),B("Guests"),B("Walked out"),B("Sales revenue"),B("Cost of food sold"),B("Gross profit"),B("Casual wages"),B("Contribution"),B("Average bill"),B("Tips held for staff")]];
 for(const d of st.days)for(const rid of RIDS){const x=d[rid];if(!x.open)continue;const i=P.length+1;
  P.push([d.ymd,DAYN[d.dow],REST[rid].name,EV[d.ev].t,x.covers,x.lost,M(x.rev),M(x.food),{f:`G${i}-H${i}`,v:r2(x.rev-x.food),s:2},M(x.wages),{f:`I${i}-J${i}`,v:r2(x.rev-x.food-x.wages),s:2},x.covers?{f:`G${i}/E${i}`,v:r2(x.rev/x.covers),s:2}:"",M(x.tips||0)])}
 const pn=P.length,sum=c=>({f:`SUM(${c}2:${c}${pn})`,s:3});P.push([B("Totals"),"","","",{f:`SUM(E2:E${pn})`,s:1},{f:`SUM(F2:F${pn})`,s:1},sum("G"),sum("H"),sum("I"),sum("J"),sum("K"),"",sum("M")]);
 P.push([""],[N("Contribution is what a night adds towards the fixed costs (rent, lease, salaries) before profit.")]);
 const W=[[B("Week"),B("Line"),B("Il Margine"),B("Trattoria Pronto"),B("Head office"),B("Consolidated")]];
 for(const w of[...st.weeks].reverse()){const f=w.r.fine,p=w.r.pizza,i=W.length+1,row=(l,a,b,h,form)=>{const k=W.length+1;W.push([W.length+1===i?`${w.from} to ${w.to}`:"",l,a==null?"":M(a),b==null?"":M(b),h==null?"":M(h),{f:form?form(k):`SUM(C${k}:E${k})`,s:2}]);return k};
  const rv=row("Sales revenue",f.rev,p.rev,0),fd=row("Cost of food sold",f.food,p.food,0),gp=W.length+1;W.push(["","Gross profit",{f:`C${rv}-C${fd}`,s:2},{f:`D${rv}-D${fd}`,s:2},{f:`E${rv}-E${fd}`,s:2},{f:`F${rv}-F${fd}`,s:3}]);
  const cw=row("Casual wages",f.wages,p.wages,0),sl=row("Salaries",f.sal,p.sal,w.ho),rt=row("Rent",f.rent,p.rent,0),ls=row("Lease, insurance and utilities",f.lease,p.lease,0),np=W.length+1;
  W.push(["","Net profit",...["C","D","E","F"].map(c=>({f:`${c}${gp}-${c}${cw}-${c}${sl}-${c}${rt}-${c}${ls}`,s:3}))]);
  W.push(["","Owners' drawings (you and Frank)","","","",M(w.draw)],["","Kept in the business",,"","",{f:`F${np}-F${np+1}`,s:3}],["","Guests served",{v:f.covers},{v:p.covers},"",{f:`C${np+3}+D${np+3}`}],[""])}
 if(W.length==1)W.push([N("The first weekly summary appears after Blake's first Monday.")]);
 const T=tb(st),TB=[[B("Code"),B("Account"),B("Type"),B("Debit"),B("Credit")],...T.rows.map(x=>[x.code,x.a,x.ty,x.dr?M(x.dr):"",x.cr?M(x.cr):""])],tn=TB.length;
 TB.push([B("Totals"),"","",{f:`SUM(D2:D${tn})`,v:T.dr,s:3},{f:`SUM(E2:E${tn})`,v:T.cr,s:3}],[""],[B("Check (should be 0)"),"","",{f:`D${tn+1}-E${tn+1}`,v:r2(T.dr-T.cr),s:3}],[""],[N("Older journal entries drop off the Journal sheet after a few months, but they stay in these balances.")]);
 return[["Read me",readme,[40,100]],["Journal",J,[7,11,9,8,34,16,12,12,70]],["Nightly sales",P,[11,11,16,24,8,10,13,15,13,13,13,12,14]],["Weekly summary",W,[24,32,14,16,13,14]],["Trial balance",TB,[7,34,10,14,14]]]}
function xlsx(st){const sh=workbookSheets(st),ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const files=[["[Content_Types].xml",`${ct}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sh.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
  ["_rels/.rels",`${ct}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ["xl/workbook.xml",`${ct}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sh.map((s,i)=>`<sheet name="${xe(s[0])}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
  ["xl/_rels/workbook.xml.rels",`${ct}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sh.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${sh.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ["xl/styles.xml",`${ct}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;[Red]\\-&quot;$&quot;#,##0.00"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="11"/><color rgb="FF6B5B4B"/><name val="Calibri"/></font><font><b/><sz val="16"/><color rgb="FF8A3A1E"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
  ...sh.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXml(s[1],s[2])])];
 return zip(files)}

return{setLayer,demandQ,post,KEY,TZ,TICK,DAY,REST,RIDS,EV,EVK,ACC,CODE,DOW,DAYN,OWNER_DRAW,SAM_PAY,WK,syd,clock,hh,h32,rng,r2,load,save,reset,fresh,advance,tickCalc,isOpenAt,status,nextOpen,parties,service,bestService,daily,pl,tb,totalProfit,workbookSheets,xlsx,xeroCsv,XERO_HEAD,staffCap,staffOn,busyNight,weekFixed,dayEvent,RNAME}})();
