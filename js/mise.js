/* Mise — the game layer on top of the engine (no screen code). It makes the restaurants feel real:
   guests come as parties of a type and order actual dishes and drinks from the menu, so spend per head and food cost
   come out of the menu; the kitchen and floor are a roster by role; decor sets an ambience score; and a couple of
   silly late-game unlocks (an orca tank, the moon) stay switched off in class mode.
   State lives in st.m inside the same save (localStorage "margin-sam-v1"). Old saves get st.m added on load.
   Every price, cost, rate and effect here is a made-up game number. */
const MISE=(()=>{
const {REST,RIDS,TICK,DAY,h32,rng,r2,syd}=SAM;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ---------- the pantry: game cost of one portion unit of each ingredient ---------- */
const PANTRY={dough:[1.2,"Pizza dough"],tom:[.9,"Tomatoes"],mozz:[1.8,"Fior di latte"],basil:[.25,"Basil"],oil:[.35,"Olive oil"],pasta:[.9,"Fresh pasta"],
 guan:[2.6,"Guanciale"],egg:[.5,"Eggs"],pec:[1.3,"Pecorino"],cream:[.9,"Cream"],vodka:[.6,"Vodka"],prawn:[4.6,"Prawns"],fish:[10,"Market fish"],beef:[11,"Beef"],
 veal:[15,"Veal shank"],burrata:[3.6,"Burrata"],bread:[.7,"Bread"],garlic:[.2,"Garlic"],salumi:[4.5,"Salumi"],mush:[1.8,"Mushrooms"],truffle:[7,"Truffle"],
 masc:[1.6,"Mascarpone"],coffee:[.4,"Coffee"],choc:[1.6,"Chocolate"],lemon:[.4,"Lemon"],greens:[1.1,"Leaves and greens"],potato:[.9,"Potatoes"],scallop:[8,"Scallops"],
 duck:[11,"Duck"],lamb:[12,"Lamb"],rice:[1.1,"Carnaroli rice"],stock:[.8,"Stock"],squid:[3.6,"Squid"],nduja:[1.6,"Nduja"],gelato:[2.2,"Gelato"],butter:[.5,"Butter"],parm:[1.4,"Parmesan"]};
/* the food cost share each kind of dish aims for (green at or under, amber up to 5 points over, red beyond) */
const TARGET={pizza:.25,pasta:.25,meat:.38,ent:.30,side:.30,des:.30,soft:.25,beer:.30,cocktail:.18,wine:.30};
const CATN={pizza:"Pizza",pasta:"Pasta",meat:"Fish and meat",ent:"Entrée",side:"Side",des:"Dessert",soft:"Soft drink",beer:"Beer",cocktail:"Cocktail",wine:"Wine"};
const COURSES=[["ent","Entrées"],["main","Mains"],["side","Sides"],["des","Desserts"],["drink","Drinks"],["wine","Wine list"]];

/* dishes: id, name, course, kind, price, ingredients, share (how popular at the default price), signature?
   drinks have a fixed cost instead of ingredients. wines: id, name, bottle cost, bottle price, glass price (or 0), share by the glass, share by the bottle */
const D=(id,name,course,cat,price,ing,share,sig)=>({id,name,course,cat,price,ing,share,sig:!!sig});
const MENU={
 pizza:[D("garlic","Garlic and rosemary bread","ent","ent",14,{bread:1.5,garlic:1,oil:1,pec:.5},.35),D("burrata","Burrata, tomato and basil","ent","ent",24,{burrata:1,tom:1.5,basil:1,oil:1,bread:.5},.25),
  D("calam","Fried calamari","ent","ent",24,{squid:1.6,lemon:1,oil:2},.25),D("salumi","Salumi board","ent","ent",28,{salumi:1.4,bread:1,oil:.5},.15),
  D("marg","Margherita","main","pizza",24,{dough:1,tom:1,mozz:1.2,basil:1,oil:.5},.22,1),D("diav","Diavola","main","pizza",27,{dough:1,tom:1,mozz:1.2,salumi:.5,nduja:.5},.14),
  D("funghi","Funghi and truffle","main","pizza",28,{dough:1,mozz:1.2,mush:1,truffle:.3,oil:1},.1),D("vodka","Spaghetti alla vodka","main","pasta",28,{pasta:1.2,tom:1,cream:.6,vodka:.5,parm:.6},.16),
  D("carb","Carbonara","main","pasta",29,{pasta:1.2,guan:1,egg:1.5,pec:1},.16,1),D("prawn","Prawn linguine","main","pasta",36,{pasta:1.2,prawn:1.3,tom:.6,garlic:1,oil:1,lemon:.5},.08),
  D("fish","Market fish","main","meat",39,{fish:1,lemon:1,greens:.5,oil:1,potato:.5},.07),D("steak","Steak tagliata","main","meat",44,{beef:1.2,greens:.8,potato:.8,oil:.5},.07),
  D("rocket","Rocket and parmesan","side","side",13,{greens:1.2,parm:.4,oil:.5,lemon:.3},.5),D("pots","Rosemary potatoes","side","side",12,{potato:1.5,oil:1,garlic:1},.5),
  D("tira","Tiramisu","des","des",15,{masc:1.2,coffee:1,egg:.5,choc:.3},.6,1),D("gelato","Gelato","des","des",11,{gelato:1.2},.4),
  D("soft","Soft drink or sparkling","drink","soft",6,{cost:1.3},.2),D("beer","Draught beer","drink","beer",12,{cost:3.4},.3),D("spritz","Spritz","drink","cocktail",20,{cost:3.6},.12),D("negroni","Negroni","drink","cocktail",24,{cost:4.6},.08)],
 fine:[D("scallop","Scallop crudo","ent","ent",32,{scallop:1,lemon:1,oil:1,greens:.3},.35),D("burrata","Burrata, heirloom tomato","ent","ent",28,{burrata:1,tom:1.5,basil:1,oil:1},.3),
  D("carpac","Beef carpaccio","ent","ent",30,{beef:.6,parm:.5,greens:.5,oil:1,lemon:.5},.35),
  D("agno","Agnolotti del plin","main","pasta",38,{pasta:1.2,veal:.4,butter:1,parm:.6},.18,1),D("tagl","Tagliolini, shaved truffle","main","pasta",52,{pasta:1.2,truffle:1.2,butter:1,parm:.6},.12),
  D("risotto","Mushroom risotto","main","pasta",44,{rice:1.2,stock:1.5,mush:1.2,parm:.6,butter:1},.1),D("fish","Market fish","main","meat",58,{fish:1.1,lemon:1,greens:.5,oil:1,potato:.5},.16),
  D("duck","Roast duck","main","meat",62,{duck:1.2,greens:.5,potato:.5,stock:.5},.14),D("lamb","Lamb rump","main","meat",64,{lamb:1.3,greens:.5,potato:.7,stock:.5},.14),
  D("osso","Osso buco, saffron risotto","main","meat",66,{veal:1.3,rice:.8,stock:1,parm:.4},.16,1),D("greens","Charred greens","side","side",16,{greens:1.5,oil:1,lemon:.5},1),
  D("tira","Tiramisu","des","des",20,{masc:1.3,coffee:1,egg:.6,choc:.4},.4),D("tart","Dark chocolate tart","des","des",22,{choc:1.5,butter:1,egg:1,cream:.5},.35),D("affo","Affogato","des","des",16,{gelato:.7,coffee:1},.25),
  D("soft","Soft drink or sparkling","drink","soft",8,{cost:1.5},.1),D("beer","Lager","drink","beer",12,{cost:3.6},.05),D("martini","Martini","drink","cocktail",28,{cost:4.8},.1),D("negroni","Negroni","drink","cocktail",26,{cost:4.6},.1)]};
const W=(id,name,style,cost,bottle,glass,gs,bs,odd)=>({id,name,style,cost,bottle,glass,gs,bs,odd:!!odd});
const WINE={
 pizza:[W("house","Rosso della Casa","Red",15,55,15,.15,.45),W("pinot","Pinot grigio, Ora di Vetro","White",14,52,14,.08,.2),W("pros","Prosecco, Fiore di Campo","Sparkling",16,58,15,.07,.15),W("monte","Montepulciano, Piega del Sasso","Red",22,72,0,0,.2)],
 fine:[W("house","Rosso della Casa","Red",15,60,16,.2,.2),W("verm","Vermentino, Sarta del Vento","White",20,75,18,.2,.2),W("spark","Metodo classico, Bollicine Alte","Sparkling",28,105,24,.15,.12),
  W("sangio","Sangiovese riserva, Poggio del Rigo","Red",32,120,0,0,.2),W("nebb","Nebbiolo, Filo di Bruma","Red",45,165,0,0,.15),W("lupi","Collina dei Lupi 2016","Red",60,220,0,0,.08),
  W("amber","Amber wine, Tvalmori","Amber",30,150,0,0,.05,1),W("moscato","Moscato d'Oro","Dessert",22,70,14,.1,0)]};
const GLASSES=5;   /* glasses poured from a bottle, plus a little waste allowed for */

/* ---------- guest types: habits and spend (made-up game multipliers) ---------- */
const TYPES={
 family:{n:"Family dinner",sizes:[3,4,4,5],ent:.35,side:.3,des:.7,drinks:1,soft:.6,bottle:.12,tilt:-.3,stay:.8,care:.4},
 frugal:{n:"Frugal table",sizes:[2,2,3,4],ent:.1,side:.08,des:.1,drinks:.6,soft:.5,bottle:.02,tilt:-1,stay:.7,care:.3},
 date:{n:"First date",sizes:[2],ent:.7,side:.2,des:.6,drinks:2,soft:0,bottle:.2,tilt:.2,stay:1.2,care:1.4},
 follow:{n:"Follow-up date",sizes:[2],ent:.6,side:.2,des:.5,drinks:1.4,soft:0,bottle:.6,tilt:.3,stay:1.1,care:1.2},
 regular:{n:"Regulars",sizes:[1,2,2,3],ent:.4,side:.2,des:.3,drinks:1.2,soft:.1,bottle:.35,tilt:0,stay:1,care:.8},
 big:{n:"Big spenders",sizes:[2,4,4,6],ent:1,side:.6,des:.8,drinks:2.4,soft:0,bottle:.9,tilt:.8,stay:1.15,care:1.5},
 func:{n:"Function table",sizes:[8,10,12],ent:.9,side:.3,des:.6,drinks:2,soft:.1,bottle:.5,tilt:0,stay:1.1,care:.8}};
const MIX={pizza:{family:.2,frugal:.22,date:.12,follow:.08,regular:.2,big:.05,func:.13},fine:{family:.04,frugal:.04,date:.22,follow:.2,regular:.2,big:.25,func:.05}};
const SHIFT=7.5;   /* hours paid per casual shift, prep and close included */
const DISH_E={pizza:2,fine:1.2},VENUE_E={pizza:1.3,fine:.6},STAY={pizza:1.75,fine:2.25};

/* ---------- roles: guests per hour one person can look after, game pay per hour, and which part of the night they carry ---------- */
const ROLES={
 pizza:[{id:"waiter",n:"Waiters",one:"waiter",rate:9,pay:37,load:"all"},{id:"bar",n:"Bartenders",one:"bartender",rate:28,pay:38,load:"drinks"},{id:"pizza",n:"Pizza chefs",one:"pizza chef",rate:20,pay:36,load:"pizza"},
  {id:"line",n:"Hot line cooks",one:"line cook",rate:16,pay:38,load:"line"},{id:"dish",n:"Kitchen hands",one:"kitchen hand",rate:40,pay:30,load:"all"}],
 fine:[{id:"waiter",n:"Section waiters",one:"section waiter",rate:7,pay:36,load:"all"},{id:"bar",n:"Bartenders",one:"bartender",rate:22,pay:36,load:"drinks"},{id:"line",n:"Hot line cooks",one:"line cook",rate:9,pay:40,load:"line"},
  {id:"larder",n:"Larder and pastry",one:"larder cook",rate:19,pay:36,load:"larder"},{id:"dish",n:"Dishwashers",one:"dishwasher",rate:30,pay:30,load:"all"}]};
const ROSTER0={pizza:{busy:{waiter:6,bar:2,pizza:2,line:3,dish:2},quiet:{waiter:4,bar:1,pizza:1,line:2,dish:1}},fine:{busy:{waiter:5,bar:2,line:3,larder:1,dish:1},quiet:{waiter:3,bar:1,line:2,larder:1,dish:1}}};
const NAMES=["Gio","Mia","Sid","Luca","Ava","Noah","Chloe","Marco","Isla","Tom","Zara","Ben","Lily","Raf","Ana","Jack","Ella","Leo","Nina","Kai","Rosa","Finn","Lucia","Ollie","Bea","Dom","Sofia","Theo","Priya","Matteo","Jess","Arlo","Gemma","Nico","Hana","Iris"];

/* ---------- decor and ambience ---------- */
const DECOR=[["light","Lighting","Pendants, candles and dimmers"],["furn","Furniture","Chairs, banquettes and linen"],["art","Art and walls","Prints, mirrors and plaster"],["music","Music","Speakers and a better playlist"],["plants","Plants","Olive trees, herbs and hanging vines"]];
const DECOR0={pizza:{light:2,furn:1,art:1,music:2,plants:1},fine:{light:2,furn:2,art:2,music:2,plants:1}};
const decorCost=(rid,lvl)=>Math.round((lvl+1)*2500*(rid=="fine"?1.4:1));

/* ---------- silly unlocks: fantasy only, off in class mode ---------- */
const UNL={
 orca:{n:"The giant orca tank",need:250000,cost:{pizza:150000,fine:180000},seats:{pizza:30,fine:8},minHead:500,dm:{pizza:.2,fine:.32},upkeep:9000,
  d:{pizza:"The long function table goes. In its place: a floor-to-ceiling tank with a (very well looked after) orca. Minimum spend $500 a head.",fine:"The big round centre table goes. In its place: an orca tank that glows blue all night. Minimum spend $500 a head."}},
 moon:{n:"Move to the moon",need:1000000,cost:{pizza:800000,fine:800000},seats:{pizza:0,fine:0},minTable:10000,dm:{pizza:.05,fine:.09},upkeep:240000,
  d:{pizza:"Relocate to a crater with a view of Earth. Minimum $10,000 a table. Rocket fuel is not cheap.",fine:"Fine dining in low gravity. Minimum $10,000 a table, and the soufflés rise beautifully."}}};

/* ---------- state ---------- */
function team0(rid){const r=rng(h32("team"+rid)),out=[];let k=0;const used=new Set();
 for(const ro of ROLES[rid]){const n=ROSTER0[rid].busy[ro.id]+1;for(let i=0;i<n;i++){let nm;do nm=NAMES[Math.floor(r()*NAMES.length)];while(used.has(nm)&&used.size<NAMES.length);used.add(nm);
  out.push({id:rid+(k++),name:nm,role:ro.id,speed:2+Math.floor(r()*3),upsell:1+Math.floor(r()*4)})}}return out}
function ensure(st){if(st.m&&st.m.v===1)return st;const m={v:1,ver:0,venue:"pizza",home:"cams",classMode:false,price:{},roster:{},team:{},morale:{},decor:{},unl:{},hired:0,tips:{}};
 for(const rid of RIDS){m.price[rid]={};m.roster[rid]=JSON.parse(JSON.stringify(ROSTER0[rid]));m.team[rid]=team0(rid);m.morale[rid]=70;m.decor[rid]={...DECOR0[rid]};m.unl[rid]={orca:0,moon:0}}
 st.m=m;syncSet(st);return st}
/* keep the engine's old casual counts in step with the roster, for screens that still read them */
function syncSet(st){for(const rid of RIDS){const R=st.r[rid];if(!R)continue;const ro=st.m.roster[rid],sum=o=>Object.values(o).reduce((a,b)=>a+b,0);R.set.busy=sum(ro.busy);R.set.quiet=sum(ro.quiet)}}
const touch=st=>{st.m.ver++;syncSet(st)};

/* ---------- prices and costs ---------- */
const evCost=ek=>ek=="tomato"?{tom:2.2,dough:1.15}:{};
function dishCost(d,ek){if(d.ing.cost!=null)return d.ing.cost;const f=evCost(ek);let c=0;for(const k in d.ing)c+=PANTRY[k][0]*1.2*d.ing[k]*(f[k]||1);return r2(c)}
const priceOf=(st,rid,d)=>st.m.price[rid][d.id]??d.price;
const wPrice=(st,rid,w,k)=>st.m.price[rid][w.id+":"+k]??w[k];
const active=(st,rid,k)=>!st.m.classMode&&st.m.unl[rid][k]===1;
function costTag(share,cat){const t=TARGET[cat];return share<=t+1e-9?"green":share<=t+.05?"amber":"red"}

/* the menu as guests see it tonight: prices, costs and choice weights (cached until something changes) */
const cache=new WeakMap();
function view(st,rid,ek="none",busy=true){let c=cache.get(st.m);if(!c||c.ver!==st.m.ver){c={ver:st.m.ver,m:{}};cache.set(st.m,c)}
 const key=rid+ek+busy;if(c.m[key])return c.m[key];
 const E=DISH_E[rid],items=MENU[rid].map(d=>{const p=priceOf(st,rid,d),cost=dishCost(d,ek);return{...d,p,cost,w:d.share*Math.pow(d.price/p,E)}});
 const wines=WINE[rid].map(w=>{const g=w.glass?wPrice(st,rid,w,"glass"):0,b=wPrice(st,rid,w,"bottle");return{...w,g,b,gc:w.cost/GLASSES*1.1,gw:w.glass?w.gs*Math.pow(w.glass/g,E):0,bw:w.bs*Math.pow(w.bottle/b,E*.8)}});
 const by={};for(const it of items)(by[it.course]||(by[it.course]=[])).push(it);
 const cm={};for(const k in by){const s0=by[k].reduce((a,x)=>a+x.share,0),s1=by[k].reduce((a,x)=>a+x.w,0);cm[k]=clamp(Math.sqrt(s1/s0),.4,1.3)}
 const bs0=WINE[rid].reduce((a,w)=>a+w.bs,0),bs1=wines.reduce((a,w)=>a+w.bw,0);cm.bottle=clamp(Math.sqrt(bs1/bs0),.4,1.3);
 const team=st.m.team[rid],ro=st.m.roster[rid][busy?"busy":"quiet"],ws=team.filter(p=>p.role=="waiter").sort((a,b)=>b.speed-a.speed).slice(0,ro.waiter||1);
 const up=.85+.05*(ws.reduce((a,p)=>a+p.upsell,0)/Math.max(1,ws.length));
 return c.m[key]={items,wines,by,cm,up,wl:rid=="fine"?1.25:1}}
function pickW(list,wf,r){const tot=list.reduce((a,x)=>a+wf(x),0);if(tot<=0)return null;let u=r()*tot;for(const x of list){u-=wf(x);if(u<=0)return x}return list[list.length-1]}

/* one party orders. Returns its bill lines; prices are tonight's menu prices */
function partyOrder(v,type,n,r){const T=TYPES[type],lines=[],add=(id,name,course,price,cost,q=1)=>{const l=lines.find(x=>x.id===id);if(l){l.q+=q}else lines.push({id,name,course,price,cost,q})};
 const tilt=x=>Math.pow(x.p/x.price,0)*Math.pow(x.price/30,T.tilt);
 const bottle=r()<T.bottle*v.cm.bottle*v.up*v.wl&&n>=2;let bw=null;
 if(bottle){bw=pickW(v.wines.filter(w=>w.bw>0),w=>w.bw*Math.pow(w.bottle/60,T.tilt),r);if(bw)add("w:"+bw.id,bw.name+" (bottle)","wine",bw.b,bw.cost,Math.max(1,Math.round(n/3)))}
 for(let g=0;g<n;g++){
  if(v.by.ent&&r()<T.ent*v.cm.ent){const d=pickW(v.by.ent,x=>x.w*tilt(x),r);add(d.id,d.name,"ent",d.p,d.cost)}
  const mn=pickW(v.by.main,x=>x.w*tilt(x),r);add(mn.id,mn.name,"main",mn.p,mn.cost);
  if(v.by.side&&r()<T.side*v.cm.side*.5){const d=pickW(v.by.side,x=>x.w,r);add(d.id,d.name,"side",d.p,d.cost)}
  if(v.by.des&&r()<T.des*v.cm.des*v.up*.8){const d=pickW(v.by.des,x=>x.w*tilt(x),r);add(d.id,d.name,"des",d.p,d.cost)}
  let k=T.drinks*(bottle?.35:1);k=Math.floor(k)+(r()<k-Math.floor(k)?1:0);
  for(let i=0;i<k;i++){const pool=[...v.by.drink.map(x=>({x,w:x.w*(x.cat=="soft"?1+4*T.soft:1)})),...v.wines.filter(w=>w.gw>0).map(w=>({w:w.gw,x:w,glass:1}))];
   const o=pickW(pool,o=>o.w,r);if(!o)continue;if(o.glass)add("g:"+o.x.id,o.x.name+" (glass)","drink",o.x.g,o.x.gc);else add(o.x.id,o.x.name,"drink",o.x.p,o.x.cost)}}
 return lines}
function pickType(rid,dow,r){const mix={...MIX[rid]};if(!(dow==5||dow==6)){mix.regular+=mix.func;mix.func=0}let u=r()*Object.values(mix).reduce((a,b)=>a+b,0);for(const k in mix){u-=mix[k];if(u<=0)return k}return"regular"}

/* the guests served in one quarter hour, split into parties with real orders. Deterministic for a given tick */
function orders(st,rid,t,served,ek,detail){const sp=syd(t),v=view(st,rid,ek,SAM.busyNight(rid,sp.dow)),r=rng(h32("o"+rid+t)),ps=[],dish={};let left=served,rev=0,food=0;
 const minHead=active(st,rid,"orca")?UNL.orca.minHead:0,minTable=active(st,rid,"moon")?UNL.moon.minTable:0;
 while(left>0){let type=pickType(rid,sp.dow,r),T=TYPES[type],n=T.sizes[Math.floor(r()*T.sizes.length)];if(n>left){n=left;if(type=="func")type="regular"}left-=n;
  const lines=partyOrder(v,type,n,r);let bill=lines.reduce((a,l)=>a+l.price*l.q,0),cost=lines.reduce((a,l)=>a+l.cost*l.q,0);
  const min=Math.max(minHead*n,minTable);if(bill<min){lines.push({id:"min",name:minTable?"Lunar minimum spend":"Minimum spend top-up",course:"bill",price:r2(min-bill),cost:0,q:1});bill=min}
  rev+=bill;food+=cost;for(const l of lines)if(l.id!=="min")dish[l.id]=(dish[l.id]||0)+l.q;
  if(detail)ps.push({a:t+Math.floor(r()*TICK),n,type,lines,bill:r2(bill),stay:STAY[rid]*T.stay*(.85+.3*r())})}
 return{rev:r2(rev),food:r2(food),dish,ps}}

/* ---------- what the menu, roster, decor and unlocks do to tonight ---------- */
function sample(st,rid,ek,busy){let c=cache.get(st.m);const key="s"+rid+ek+busy;if(c&&c.ver===st.m.ver&&c.m[key])return c.m[key];
 const v=view(st,rid,ek,busy),r=rng(h32("mc"+rid)),N=600;let g=0,rev=0,food=0,pizza=0,mains=0,line=0,larder=0,drinks=0;
 while(g<N){const type=pickType(rid,busy?5:3,r),T=TYPES[type],n=T.sizes[Math.floor(r()*T.sizes.length)];g+=n;
  for(const l of partyOrder(v,type,n,r)){rev+=l.price*l.q;food+=l.cost*l.q;const it=v.items.find(x=>x.id===l.id);
   if(l.course=="main"){mains+=l.q;if(it&&it.cat=="pizza")pizza+=l.q;else line+=l.q}else if(l.course=="ent"||l.course=="side"){line+=.3*l.q;larder+=.7*l.q}else if(l.course=="des")larder+=l.q;else drinks+=l.q}}
 const o={spend:rev/g,food:food/g,load:{all:1,drinks:drinks/g/1.5,pizza:pizza/g,line:rid=="pizza"?line/g:line/g*.8,larder:larder/g/1.3}};
 (cache.get(st.m)||{m:{}}).m[key]=o;return o}
function ambience(st,rid){const d=st.m.decor[rid];let s=40;for(const[k]of DECOR)s+=3*(d[k]||0);return clamp(s,0,100)}
function priceLevel(st,rid){let a=0,b=0;for(const d of MENU[rid]){if(d.course=="drink")continue;a+=d.share*priceOf(st,rid,d);b+=d.share*d.price}
 for(const w of WINE[rid]){a+=.5*w.bs*wPrice(st,rid,w,"bottle")/4;b+=.5*w.bs*w.bottle/4}return a/b}
function speedOf(st,rid,role,n){const ps=st.m.team[rid].filter(p=>p.role===role).sort((a,b)=>b.speed-a.speed).slice(0,n);return ps.length?.7+.1*ps.reduce((a,p)=>a+p.speed,0)/ps.length:1}
function caps(st,rid,dow,ek="none"){const busy=SAM.busyNight(rid,dow),s=sample(st,rid,ek,busy),ro=st.m.roster[rid][busy?"busy":"quiet"],mor=.8+.3*st.m.morale[rid]/100,out=[];
 for(const R of ROLES[rid]){const n=ro[R.id]||0,load=Math.max(.05,s.load[R.load]);out.push({id:R.id,n:R.n,count:n,cap:n*R.rate*speedOf(st,rid,R.id,n)*mor/load})}
 const seats=Math.max(0,REST[rid].seats-(active(st,rid,"orca")?UNL.orca.seats[rid]:0));out.push({id:"seats",n:"Seats",count:seats,cap:active(st,rid,"moon")?6:seats/STAY[rid]});return out}
function mods(st,rid,dow,ek="none"){const busy=SAM.busyNight(rid,dow),s=sample(st,rid,ek,busy),cs=caps(st,rid,dow,ek),ro=st.m.roster[rid][busy?"busy":"quiet"],c=REST[rid];
 const amb=ambience(st,rid),care=rid=="fine"?1:.6;let dm=Math.pow(priceLevel(st,rid),-VENUE_E[rid])*(1+care*(amb-60)/250);
 if(active(st,rid,"orca"))dm*=UNL.orca.dm[rid];if(active(st,rid,"moon"))dm*=UNL.moon.dm[rid];
 const web=st.m.web&&st.m.web.done&&st.m.web.done[rid];if(web)dm*=1+.01*Math.min(4,web.length); // weekly website challenge (js/webfix.js): a made-up 1% a finished page, up to 4%
 const tq=st.m.tour;if(tq&&tq.ok)dm*=1+.01*Math.min(2,tq.ok); // Blake's tour decisions (js/tutorial.js): a made-up 1% for each right first answer, up to 2%
 const rv=st.m.rv;if(rv&&rv.fx&&rv.fx[rid]>st.day)dm*=1.03; // seeing off a rival (js/rivals.js): a made-up 3% more guests for a week
 let cap=Infinity,bott=null;for(const x of cs)if(x.cap<cap){cap=x.cap;bott=x.id}
 let staff=0,pay=0;for(const R of ROLES[rid]){staff+=ro[R.id]||0;pay+=(ro[R.id]||0)*R.pay}
 const wpt=r2(pay*SHIFT/((c.to-c.from)*4));
 const spend=Math.max(s.spend,active(st,rid,"orca")?UNL.orca.minHead:0,active(st,rid,"moon")?UNL.moon.minTable/2.5:0);
 return{spend:r2(spend),food:s.food,dm,cap,bott,caps:cs,staff,pay,wpt,amb}}
function fair(st,rid){const base=REST[rid].fair.std*(rid=="fine"?.9:1.3),amb=ambience(st,rid);let f=base*(.92+.16*amb/100);
 if(active(st,rid,"orca"))f=Math.max(f,UNL.orca.minHead*1.1);if(active(st,rid,"moon"))f=Math.max(f,UNL.moon.minTable/2.5*1.1);return f}
const repBonus=(st,rid)=>(ambience(st,rid)-50)/60+(active(st,rid,"orca")?.3:0)+(active(st,rid,"moon")?.5:0);
const upkeep=(st,rid)=>(active(st,rid,"orca")?UNL.orca.upkeep:0)+(active(st,rid,"moon")?UNL.moon.upkeep:0);
function newDay(st){for(const rid of RIDS){const m=st.m.morale[rid];st.m.morale[rid]=Math.round(m+(68-m)*.15)}}

/* ---------- forecasts and Blake's suggestions (expected values, no randomness) ---------- */
/* steady: use the star rating these prices would settle at, so a price rise that slowly costs reviews is judged fairly */
function forecast(st,rid,dow,ek="none",steady){const c=REST[rid],R=st.r[rid],m=mods(st,rid,dow,ek);let covers=0,lost=0,n=0,rep=R.rep;
 if(steady){const f=fair(st,rid),P=m.spend;rep=(R.rep+Math.max(1,Math.min(5,3.4+repBonus(st,rid)-Math.max(0,(P-f)/f)*4+Math.max(0,(f-P)/f)*1.5)))/2}
 for(let x=c.from;x<c.to-1e-9;x+=.25){const{d}=SAM.demandQ(rid,{x,P:c.price.def,dow,rep,ev:ek}),dd=d*m.dm,cap=m.cap/4;covers+=Math.min(dd,cap);lost+=Math.max(0,dd-cap);n++}
 const rev=covers*m.spend,food=covers*m.food,wages=m.wpt*n;return{covers,lost,rev,food,wages,contrib:rev-food-wages,m}}
function week(st,rid){let o=0;for(const dow of REST[rid].days)o+=forecast(st,rid,dow,"none",true).contrib;return o}
function trial(st,f){const keep=st.m,clone=JSON.parse(JSON.stringify(keep));st.m=clone;try{f(st);clone.ver=keep.ver+1e6+Math.random();return RIDS.reduce((a,r)=>a+week(st,r),0)}finally{st.m=keep}}
function suggestions(st){const base=RIDS.reduce((a,r)=>a+week(st,r),0),out=[];
 for(const rid of RIDS){const nm=REST[rid].name,short=rid=="fine"?"Il Margine":"Pronto";
  const mains=st2=>MENU[rid].filter(d=>d.course=="main");
  out.push({rid,t:`Put ${short}'s mains up 5%`,f:s=>{for(const d of mains())s.m.price[rid][d.id]=Math.round(priceOf(s,rid,d)*1.05)}});
  out.push({rid,t:`Take ${short}'s mains down 5%`,f:s=>{for(const d of mains())s.m.price[rid][d.id]=Math.max(1,Math.round(priceOf(s,rid,d)*.95))}});
  const fb=forecast(st,rid,5).m,fq=forecast(st,rid,3).m,bR=ROLES[rid].find(x=>x.id===fb.bott);
  if(bR&&(st.m.roster[rid].busy[bR.id]||0)<st.m.team[rid].filter(p=>p.role===bR.id).length)out.push({rid,t:`Add a ${bR.one} at ${short} on Fri and Sat`,f:s=>{s.m.roster[rid].busy[bR.id]++}});
  const slack=fq.caps.filter(x=>x.id!=="seats"&&x.count>1).sort((a,b)=>b.cap/b.count-a.cap/a.count)[0];
  if(slack){const sR=ROLES[rid].find(x=>x.id===slack.id);out.push({rid,t:`One fewer ${sR.one} at ${short} on quiet nights`,f:s=>{s.m.roster[rid].quiet[sR.id]--}})}
  const hw=WINE[rid][0];out.push({rid,t:`House red by the glass $1 dearer at ${short}`,f:s=>{s.m.price[rid][hw.id+":glass"]=wPrice(s,rid,hw,"glass")+1}})}
 for(const o of out)o.gain=trial(st,o.f)-base;
 return out.filter(o=>o.gain>25).sort((a,b)=>b.gain-a.gain).slice(0,3)}
function apply(st,s){s.f(st);touch(st)}

/* ---------- buying things: decor, training, staff meals, hires, unlocks. All posted to the journal ---------- */
function netWorth(st){let a=0,l=0;for(const[,acc,ty]of SAM.ACC){const b=st.bal[acc]||0;if(ty=="Asset")a+=b;else if(ty=="Liability")l-=b}return r2(a-l)}
function spend(st,rid,amt,acc,desc){SAM.post(st,{t:st.t,r:rid,desc,lines:[[acc,amt,0],["Cash at bank",0,amt]]})}
function buyDecor(st,rid,k){const lvl=st.m.decor[rid][k]||0;if(lvl>=4)return false;const c=decorCost(rid,lvl),nm=DECOR.find(x=>x[0]==k)[1];
 spend(st,rid,c,"Fit-out and decor",`${REST[rid].name}: decor upgrade, ${nm.toLowerCase()} to level ${lvl+1}`);st.m.decor[rid][k]=lvl+1;touch(st);return true}
function train(st,rid,pid,stat){const p=st.m.team[rid].find(x=>x.id===pid);if(!p||p[stat]>=5)return false;
 spend(st,rid,450,"Staff training and meals",`${REST[rid].name}: ${stat=="speed"?"speed":"upselling"} course for ${p.name}`);p[stat]++;touch(st);return true}
function staffMeal(st,rid){spend(st,rid,320,"Staff training and meals",`${REST[rid].name}: staff meal before service`);st.m.morale[rid]=Math.min(100,st.m.morale[rid]+8);touch(st)}
// a complaint handled your way (text/grok-bank/complaints-1.md): what you comp or refund comes out of the bank,
// reputation moves a little (it drifts back toward where service puts it), and staff morale moves two points per step
function complaint(st,rid,o,desc){if(o.money<0)spend(st,rid,-o.money,"Complaints: comps and refunds",`${REST[rid].name}: ${desc}`);
 const R=st.r[rid];R.rep=Math.round(Math.max(1,Math.min(5,R.rep+.03*o.rep))*100)/100;st.m.morale[rid]=Math.max(0,Math.min(100,st.m.morale[rid]+2*o.morale));touch(st)}
// answering a rival's move (js/rivals.js): what it cost comes out of the bank as promotion
function promo(st,rid,amt,desc){if(amt>0)spend(st,rid,amt,"Advertising and promotions",`${REST[rid].name}: ${desc}`)}
function hire(st,rid,role){const r=rng(h32("hire"+rid+st.m.hired++)),used=new Set(st.m.team[rid].map(p=>p.name));let nm=NAMES[Math.floor(r()*NAMES.length)];for(let i=0;i<40&&used.has(nm);i++)nm=NAMES[Math.floor(r()*NAMES.length)];
 const p={id:rid+"h"+st.m.hired,name:nm,role,speed:1+Math.floor(r()*4),upsell:1+Math.floor(r()*4)};st.m.team[rid].push(p);touch(st);return p}
function setRoster(st,rid,night,role,n){const max=st.m.team[rid].filter(p=>p.role===role).length;st.m.roster[rid][night][role]=clamp(n,1,max);touch(st)}
function setPrice(st,rid,key,p){st.m.price[rid][key]=Math.max(1,Math.round(p));touch(st)}
function resetMenu(st,rid){st.m.price[rid]={};touch(st)}
function buyUnlock(st,rid,k){const u=UNL[k];if(st.m.classMode||st.m.unl[rid][k])return false;
 spend(st,rid,u.cost[rid],"Fit-out and decor",`${REST[rid].name}: ${u.n.toLowerCase()} (fantasy unlock)`);st.m.unl[rid][k]=1;touch(st);return true}
function toggleUnlock(st,rid,k){const u=st.m.unl[rid];if(!u[k])return;u[k]=u[k]==1?2:1;touch(st)}   /* 1 on, 2 owned but switched off */
const unlockOn=(st,rid,k)=>st.m.unl[rid][k]===1&&!st.m.classMode;

/* ---------- the floor: who is at which table, at what stage, with what on the bill ---------- */
/* The plan of each venue in metres, seen from above (x across, z from the back wall to the street). The 3D cameras (js/room3d.js)
   build their tables from layout() and the floor plan draws the same plan, so both show the same tables, seats and diners.
   PLAN: the area drawn, the rooms (tap one to see its camera) and the fixed things drawn on the floor plan. */
const PLAN={pizza:{x0:-10.4,z0:-7.4,x1:10.4,z1:7.4,
  rooms:[["dining","Dining room",-7,-4.9,7,7.2],["kitchen","Kitchen pass",-3.4,-7.2,7,-4.9],["oven","Pizza oven",-7,-7.2,-3.4,-4.5],["bar","Bar",-10.2,-5.4,-7,7.2],["long","Long table",7,-7.2,10.2,7.2]],
  fx:[["counter",-8.75,-5.1,-8.05,3.9],["shelf",-10.1,-5.1,-9.6,3.9],["counter",-2.5,-5.95,6.5,-5.25,"PASS"],["oven",-6.5,-7.1,-3.9,-5.1,"OVEN"],["door",4.6,6.95,6.4,7.25]]},
 fine:{x0:-10.4,z0:-12.4,x1:10.4,z1:7.4,
  rooms:[["terrace","Terrace",-10.2,-12.2,10.2,-7.2],["dining","Dining room",-10.2,-7.2,5.2,7.2],["kitchen","Open kitchen",5.2,-7.2,10.2,2.6],["private","Private room",5.2,2.6,10.2,7.2],["bar","Bar",-10.2,0.9,-6.9,6.5],["cellar","Wine cellar",-10.2,-6.5,-8.6,-0.6]],
  fx:[["counter",-8.5,1.2,-7.9,6.2],["shelf",-10.1,1.4,-9.6,6],["counter",6.85,-6.75,7.55,-1.45,"PASS"],["shelf",9.1,-6.8,10,-1.4],["glass",-10.2,-7.2,10.2,-7.05],["glass",5.15,2.6,5.25,7.2],["glass",5.2,2.55,10.2,2.65],
   ["wine",-10.1,-6.2,-9.7,-0.8],["piano",-6.15,4.35,-4.65,6.25,"PIANO"],["rail",-10.2,-12.2,10.2,-11.85],["door",-2.5,6.95,-0.7,7.25]]}};
/* table: id, seats, X, Z (centre, metres), W, D (footprint), shape (c round, r square or long), room; plus x, y, w, h on the floor plan (360 wide) */
function layout(rid,st){const P=PLAN[rid],k=360/(P.x1-P.x0),T=[];let n=1;
 const t=(seats,X,Z,W,D,room,shape="r",label)=>{const w=Math.max(W*k,seats>2?30:26),h=Math.max(D*k,seats>2?30:26);T.push({id:label||String(n++),seats,X,Z,W,D,room,shape,x:+((X-P.x0)*k-w/2).toFixed(1),y:+((Z-P.z0)*k-h/2).toFixed(1),w:+w.toFixed(1),h:+h.toFixed(1)})};
 if(rid=="pizza"){
  for(const x of [-2.2,0.8,3.8])t(2,x,-3.6,1,1,"dining","c");
  for(const z of [-1.2,1.2]){t(2,-5.2,z,1,1,"dining","c");for(const x of [-2.2,0.8,3.8])t(4,x,z,1.15,1.15,"dining")}
  t(2,-5.2,3.6,1,1,"dining","c");t(6,-2.2,3.6,1.9,1,"dining");t(6,3.8,3.6,1.9,1,"dining");
  for(const x of [-5.2,-2.2,0.8])t(2,x,5.9,1,1,"dining","c");
  [-4.1,-1.1,1.9].forEach((z,i)=>t(2,-7.5,z,0.5,1.5,"bar","r","B"+(i+1)));
  [-3.9,0.1,4.1].forEach((z,i)=>t(10,8.1,z,1.2,3.9,"long","r","L"+(i+1)));
  if(st&&unlockOn(st,rid,"orca"))for(let i=T.length-1;i>=0;i--)if(T[i].room=="long")T.splice(i,1)}
 else{const C=[-6.4,-3.2,0,3.2],R=[-4.8,-2,0.8,3.6];
  R.forEach((z,ri)=>C.forEach((x,ci)=>{if(ri==3&&ci==0)return;const four=(ri+ci)%2;t(four?4:2,x,z,four?1.1:0.84,four?1.1:0.84,"dining","c")}));
  [2.45,5.05].forEach((z,i)=>t(2,-7.4,z,0.5,1.5,"bar","r","B"+(i+1)));
  t(8,7.6,4.8,1.9,1.9,"private","c","P");
  [-5.7,0].forEach((x,i)=>t(2,x,-9.2,0.8,0.8,"terrace","c","T"+(i+1)));
  if(st&&unlockOn(st,rid,"orca"))for(let i=T.length-1;i>=0;i--)if((T[i].X==0&&T[i].Z==-2)||(T[i].X==-3.2&&T[i].Z==0.8))T.splice(i,1)}
 return T}
const ROOMS={};for(const r in PLAN){const P=PLAN[r],k=360/(P.x1-P.x0);P.k=k;P.h=+((P.z1-P.z0)*k).toFixed(1);
 P.box=([X0,Z0,X1,Z1])=>[+((X0-P.x0)*k).toFixed(1),+((Z0-P.z0)*k).toFixed(1),+((X1-X0)*k).toFixed(1),+((Z1-Z0)*k).toFixed(1)];
 ROOMS[r]=P.rooms.map(([id,n,...b])=>[id,n,...P.box(b)])}
// [3D camera id, name, room it watches when that differs from the id]
const CAMS={pizza:[["dining","Dining room"],["close","At the tables"],["dining2","From the kitchen","dining"],["bar","Bar"],["long","Long table"],["kitchen","Kitchen pass"],["oven","Pizza oven"],["cellar","Wine corner","bar"],["street","Out the front"]],
 fine:[["dining","Dining room"],["close","At the tables"],["dining2","From the terrace","dining"],["bar","Bar"],["private","Private room"],["kitchen","Open kitchen"],["cellar","Wine cellar"],["terrace","The terrace"]]};
const STAGES=[["empty","Empty"],["seated","Seated, drinks"],["ent","Entrées"],["main","Mains"],["des","Dessert"],["bill","Bill"],["reset","Resetting"]];
/* replay the night's parties onto the tables up to moment vt */
function floor(st,rid,svc,vt){const tabs=layout(rid,st).map(x=>({...x,free:0,p:null})),out={tabs,wait:[],walk:0,served:0,rev:0};if(!svc)return out;
 const ps=[];for(const tk of svc.ticks){if(tk[0]>vt)break;const ek=SAM.dayEvent(syd(tk[0]).ymd);out.walk+=tk[2];ps.push(...orders(st,rid,tk[0],tk[1],ek,true).ps)}
 ps.sort((a,b)=>a.a-b.a);
 for(const p of ps){if(p.a>vt)break;const fits=tabs.filter(x=>x.seats>=p.n&&!(p.type!="func"&&x.room=="long"&&p.n<6)).sort((a,b)=>a.seats-b.seats);let tb=fits.find(x=>x.free<=p.a);
  if(!tb){const any=(fits.length?fits:tabs).slice().sort((a,b)=>a.free-b.free)[0];tb=any}
  const s=Math.max(p.a,tb.free),end=s+p.stay*36e5;if(s>vt){out.wait.push(p);continue}
  out.served+=p.n;tb.free=end+6e5;tb.p={...p,s,end}}
 for(const x of tabs){const p=x.p;if(!p){x.stage="empty";continue}
  if(vt>=p.end){x.stage=vt<p.end+6e5?"reset":"empty";if(x.stage=="empty")x.p=null;continue}
  const f=(vt-p.s)/(p.end-p.s);x.stage=f<.12?"seated":f<.35?"ent":f<.7?"main":f<.88?"des":"bill";x.f=f;x.mins=Math.floor((vt-p.s)/6e4);
  const show={drink:0,wine:0,ent:.12,side:.35,main:.35,des:.7,bill:.88};x.lines=p.lines.filter(l=>f>=(show[l.course]??0));x.so=r2(x.lines.reduce((a,l)=>a+l.price*l.q,0))}
 return out}

return{PANTRY,TARGET,CATN,COURSES,MENU,WINE,TYPES,ROLES,DECOR,UNL,PLAN,ROOMS,CAMS,STAGES,STAY,GLASSES,ensure,touch,view,dishCost,priceOf,wPrice,costTag,orders,mods,caps,sample,
 ambience,priceLevel,fair,repBonus,upkeep,newDay,forecast,week,suggestions,apply,netWorth,buyDecor,decorCost,train,staffMeal,complaint,promo,hire,setRoster,setPrice,resetMenu,buyUnlock,toggleUnlock,unlockOn,active,layout,floor,evCost}})();
SAM.setLayer(MISE);
