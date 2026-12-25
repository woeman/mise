/* Mise — Blake's restaurants: lessons (Learn), the Daily Special puzzle and the Read the Room arcade game.
   Routes: #sam-learn, #sam-learn-1 … #sam-learn-8, #sam-daily, #sam-room. Uses the engine (SAM) and screen helpers (SAMUI). */
const SAMM=(()=>{
/* titles of the Margin topics the lessons link to (Margin is the study app at woeman.github.io/margin) */
const NOTES={e2:"Supply and demand",e3:"Elasticity",e4:"Markets, surplus and government",e5:"Firms and market power"};
const U=SAMUI,REST=SAM.REST,V=()=>document.getElementById("view");
const m0=x=>U.m0(x),n0=x=>U.n0(x),st=()=>U.st;
const pronto=REST.pizza,marg=REST.fine;
const profSum=c=>{let s=0;for(let x=c.from;x<c.to-1e-9;x+=.25)s+=c.prof[Math.floor(x)]||0;return s};
const pctS=x=>(x>0?"+":x<0?"−":"")+nf(Math.abs(x),1)+"%";
const dayFixed=rid=>{const f=SAM.weekFixed(rid);return(f.rent+f.lease+f.sal)/7};

/* ---------- lessons ---------- */
const LESSONS=[
 {t:"Two menus, two elasticities",topic:"e3",tag:"Elasticity",
  intro:"Frank wants to put prices up 10% at both restaurants. Before we do it, let's test what happens to the guests and the takings on a Saturday.",
  take:"At Il Margine guests barely react to price, so demand is <b>inelastic</b> and a price rise brings in more money. At Pronto there are lots of other places to eat, so demand is <b>elastic</b>: a price rise loses so many guests that takings fall. (Price elasticity of demand = % change in quantity ÷ % change in price.)",
  q:["Blake raises prices 10% at both restaurants. Takings go up at Il Margine but down at Pronto. Why?",["Pronto's guests have more close substitutes, so their demand is more elastic","Il Margine's food costs are higher","Pronto has more seats","Price rises always increase takings"],0,"Elastic demand (more than 1) means quantity falls by a bigger percentage than the price rises, so total revenue falls. Close substitutes make demand elastic."],
  build(el){let pct=10;el.innerHTML=`${U.slider("pc","Change both prices by",-30,30,5,pct,pctS)}<div id="lx"></div>`;
   const draw=()=>{const rows=["fine","pizza"].map(rid=>{const c=REST[rid],P0=c.price.def,P1=P0*(1+pct/100),a=SAM.service(rid,{P:P0,dow:6,noCap:true}),b=SAM.service(rid,{P:P1,dow:6,noCap:true}),dq=(b.covers/a.covers-1)*100;return{c,P0,P1,a,b,dq,e:pct?Math.abs(dq/pct):null}});
    el.querySelector("#lx").innerHTML=`<div class="w-scroll"><table class="w-tbl"><thead><tr><th></th><th>Il Margine</th><th>Pronto</th></tr></thead><tbody>
    <tr><th>Price</th>${rows.map(r=>`<td>${m0(r.P0)} → ${m0(r.P1)}</td>`).join("")}</tr><tr><th>Guests</th>${rows.map(r=>`<td>${n0(r.a.covers)} → ${n0(r.b.covers)}</td>`).join("")}</tr>
    <tr><th>Change in guests</th>${rows.map(r=>`<td>${pctS(r.dq)}</td>`).join("")}</tr><tr class="tot"><th>Elasticity</th>${rows.map(r=>`<td>${r.e==null?"–":nf(r.e,2)+(r.e<1?" inelastic":" elastic")}</td>`).join("")}</tr>
    <tr><th>Takings</th>${rows.map(r=>`<td class="${r.b.rev<r.a.rev?"neg":""}">${m0(r.a.rev)} → ${m0(r.b.rev)}</td>`).join("")}</tr></tbody></table></div>
    ${U.bars(rows.map(r=>({l:r.c.name.split(" ").pop(),v:r.b.rev-r.a.rev})))}<p class="w-hint">Bars show the change in Saturday takings. For this test Blake has unlimited tables, so only demand matters.</p>`};
   U.bindSl(el,"pc",pctS,v=>{pct=v;draw()});draw()}},
 {t:"Costs that stay, costs that go",topic:"e5",tag:"Fixed and variable costs",
  intro:"It's a quiet Tuesday at Pronto. Some costs change with every guest and every casual on shift. Others arrive no matter what. Let's sort them.",
  take:"<b>Variable costs</b> (food, casual wages) rise and fall with how much Blake sells, and drop to zero if he closes. <b>Fixed costs</b> (rent, the equipment lease, the head chef's and manager's salaries) are paid every week whatever happens. In the short run you can't escape them.",
  q:["Pronto closes for a night. Which cost does Blake still pay that night?",["The rent","Pizza ingredients","Casual wages","Tips for staff"],0,"Rent is a fixed cost. It's owed whether the doors open or not. Food and casual wages are variable: no service, no cost."],
  build(el){let open=true,L=pronto.casual.quiet;el.innerHTML=`<div class="w-row"><b>Tuesday night</b>${U.seg("op",[["1","Open"],["0","Closed"]],"1")}</div>${U.stepper("lc","Casual staff on",L,4,28,"Each one costs "+m0(pronto.casual.rate*pronto.casual.shift)+" a night")}<div id="lx"></div>`;
   const fx=dayFixed("pizza"),draw=()=>{const x=open?SAM.service("pizza",{P:pronto.price.def,dow:2,S:L+2}):{covers:0,rev:0,food:0,wages:0},p=x.rev-x.food-x.wages-fx;
    el.querySelector("#lx").innerHTML=`${U.bars([{l:"Takings",v:x.rev,c:"var(--w-basil)"},{l:"Food",v:-x.food,c:"var(--w-gold)"},{l:"Casuals",v:-x.wages,c:"var(--w-gold)"},{l:"Fixed",v:-fx,c:"var(--w-tom)"}])}
    <div class="w-mini three"><div><span>Guests</span><b>${n0(x.covers)}</b></div><div><span>Variable costs</span><b>${m0(x.food+x.wages)}</b></div><div><span>Profit for the day</span><b class="${p<0?"neg":""}">${m0(p)}</b></div></div><p class="w-hint">Fixed costs here are one day's share of the week's rent, lease and two salaries: ${m0(fx)}. Gold bars are variable, red is fixed.</p>`};
   U.bindSeg(el,"op",v=>{open=v=="1";draw()});U.bindStep(el,"lc",4,28,v=>{L=v;draw()});draw()}},
 {t:"Should Blake open tonight?",topic:"e5",tag:"The shutdown rule",
  intro:"It's a stinking hot Tuesday and bookings at Il Margine are thin. Should we open? Slide the bookings and see what the numbers say.",
  take:"In the short run Blake should open if the night's takings cover its <b>variable costs</b> (food and casual wages). Fixed costs don't matter for tonight's choice, because he pays them either way. That's also why both restaurants close on Mondays: so few people eat out that a Monday wouldn't cover its own wages.",
  q:["Tonight's takings will be $3,000. Food and casual wages would be $2,400. Rent for the night is $1,000. What should Blake do?",["Open: takings cover the variable costs, so opening loses less","Close: he'd make a loss of $400","Close: takings don't cover all the costs","It makes no difference"],0,"Open: −$400 (3,000 − 2,400 − 1,000). Closed: −$1,000 (rent only). Opening loses $600 less. The rule is to open if revenue covers variable cost."],
  build(el){let g=20;const P=marg.price.def,fc=marg.food.std,wg=8*marg.casual.rate*marg.casual.shift,fx=dayFixed("fine"),be=Math.ceil(wg/(P-fc));
   el.innerHTML=`${U.slider("g","Bookings tonight",0,60,1,g,x=>x+" guests")}<div id="lx"></div>`;
   const draw=()=>{const rev=g*P,vc=g*fc+wg,o=rev-vc-fx,s=-fx,go=rev>=vc;
    el.querySelector("#lx").innerHTML=`<div class="w-mini three"><div><span>Takings</span><b>${m0(rev)}</b></div><div><span>Food + 8 casuals</span><b>${m0(vc)}</b></div><div><span>Fixed (paid anyway)</span><b>${m0(fx)}</b></div></div>
    <div class="w-vs"><div class="${go?"win":""}"><span>If Blake opens</span><b class="${o<0?"neg":""}">${m0(o)}</b></div><div class="${go?"":"win"}"><span>If Blake closes</span><b class="neg">${m0(s)}</b></div></div>
    <div class="w-verdict">${U.samFace(go?"happy":"worry","samsm")}<p>${go?`Open. ${g} guests bring in ${m0(rev)}, which covers tonight's ${m0(vc)} of food and wages${o<0?". We still lose money, but less than if we close":""}.`:`Stay shut. ${g} guests won't even pay for the food and the casuals. We'd lose ${m0(vc-rev)} more by opening.`}</p></div><p class="w-hint">Break-even for opening: about ${be} guests. Below that, close.</p>`};
   U.bindSl(el,"g",x=>x+" guests",v=>{g=v;draw()});draw()}},
 {t:"One more pair of hands",topic:"e5",tag:"Marginal product of labour",
  intro:"How many casuals should Blake roster at Pronto? Each extra person helps serve more guests, but only up to a point. The kitchen and the 90 seats don't grow.",
  take:"The <b>marginal product</b> is the extra guests served by one more worker. It falls as Blake adds staff because the kitchen and seats are fixed: that's <b>diminishing returns</b>. Hire while the extra worker brings in more than they cost (marginal revenue product ≥ wage). A busy hour justifies far more staff than a quiet one.",
  q:["The 20th casual lets Pronto serve 1.5 more guests an hour. Each guest adds $38 after food. The casual costs $33 an hour. Should Blake roster them?",["Yes: they add $57 an hour and cost $33","No: marginal product is falling","No: 1.5 guests is too few to matter","Only if the price goes up"],0,"Marginal revenue product = 1.5 × $38 = $57, which is more than the $33 wage. Falling marginal product is normal. The question is whether it still covers the wage."],
  build(el){let busy=true,S=20;el.innerHTML=`${U.seg("bq",[["1","Friday 7 pm"],["0","Tuesday 5 pm"]],"1")}<div id="lc"></div><div id="lx"></div>`;
   const c=pronto,ps=profSum(c),gain=c.price.def-c.food.std,wage=c.casual.rate,draw=()=>{const d=(busy?c.nights[5]*c.prof[19]:c.nights[2]*c.prof[17])*4/ps,sv=k=>Math.min(d,SAM.staffCap(c,k));
    const mp=[];for(let k=3;k<=34;k++)mp.push({k,mp:sv(k)-sv(k-1)});const best=Math.max(...mp.filter(x=>x.mp*gain>=wage).map(x=>x.k),2);
    el.querySelector("#lc").innerHTML=U.stepper("st","Staff on (including chef and manager)",S,3,34,"");U.bindStep(el,"st",3,34,v=>{S=v;draw()});
    const x=mp.find(z=>z.k===S)||{mp:0},W=320,H=110,bw=W/mp.length,mx=Math.max(...mp.map(z=>z.mp),.1);
    el.querySelector("#lx").innerHTML=`<svg class="w-bars" viewBox="0 0 ${W} ${H+18}" role="img" aria-label="Extra guests served by each extra worker">${mp.map((z,i)=>`<rect x="${i*bw+1}" y="${H-z.mp/mx*(H-10)}" width="${bw-2}" height="${Math.max(.5,z.mp/mx*(H-10))}" fill="${z.mp*gain>=wage?"var(--w-basil)":"var(--w-line)"}" ${z.k===S?'stroke="var(--w-ink)" stroke-width="1.5"':""}/>`).join("")}<path d="M0 ${H-wage/gain/mx*(H-10)}H${W}" stroke="var(--w-tom)" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${W-2}" y="${H-wage/gain/mx*(H-10)-4}" text-anchor="end" font-size="10" fill="var(--w-tom)">worth the wage</text><text x="0" y="${H+14}" font-size="10">3 staff</text><text x="${W}" y="${H+14}" text-anchor="end" font-size="10">34 staff</text></svg>
    <div class="w-mini three"><div><span>Guests an hour</span><b>${nf(sv(S),1)}</b></div><div><span>Extra from no. ${S}</span><b>${nf(x.mp,1)}</b></div><div><span>Worth</span><b class="${x.mp*gain<wage?"neg":""}">${m0(x.mp*gain)}/h</b></div></div>
    <p class="w-hint">Demand this hour: about ${n0(d)} guests. Green bars earn more than the ${m0(wage)} wage. Best roster for this hour: about ${best} staff.</p>`};
   U.bindSeg(el,"bq",v=>{busy=v=="1";S=busy?20:12;draw()});draw()}},
 {t:"The early-bird deal",topic:"e5",tag:"Price discrimination",
  intro:"People who eat at 5 pm are often families and students watching their money. Late diners care less about price. What if we charged them differently?",
  take:"Charging different groups different prices for the same meal is <b>price discrimination</b>. It works when the groups have different elasticities and can be kept apart, here by the time they sit down. A discount for the price-sensitive early crowd wins many extra guests, without giving the same discount to late diners who would have paid full price.",
  q:["Why does Blake give the discount only before 6:30 pm, not to everyone?",["Early diners are more price-sensitive, so a discount wins many more of them; late diners would mostly come anyway","Food is cheaper before 6:30 pm","It's against the law to discount late","Late diners have more elastic demand"],0,"The early crowd has more elastic demand. Discounting the late crowd would give away money on guests who were coming anyway."],
  build(el){let d=20;el.innerHTML=`${U.slider("d","Early-bird discount",0,40,5,d,x=>x+"% off")}<div id="lx"></div>`;
   const base=SAM.service("pizza",{P:52,early:0,dow:2,noCap:true}),draw=()=>{const a=SAM.service("pizza",{P:52,early:d,dow:2,noCap:true}),b=SAM.service("pizza",{P:52*(1-d/100),early:0,dow:2,noCap:true});
    el.querySelector("#lx").innerHTML=`${U.bars([{l:"No deal",v:base.profit,c:"var(--w-line)"},{l:"Early-bird",v:a.profit},{l:"Everyone",v:b.profit,c:"var(--w-gold)"}])}
    <div class="w-mini three"><div><span>Guests, no deal</span><b>${n0(base.covers)}</b></div><div><span>With early-bird</span><b>${n0(a.covers)}</b></div><div><span>Everyone ${d}% off</span><b>${n0(b.covers)}</b></div></div><p class="w-hint">Bars show a Tuesday night's contribution (takings less food and casual wages) at Pronto. "Everyone" gives the same discount to the whole night.</p>`};
   U.bindSl(el,"d",x=>x+"% off",v=>{d=v;draw()});draw()}},
 {t:"Who gains at the table?",topic:"e4",tag:"Consumer and producer surplus",
  intro:"Every guest who'd happily pay more than the menu price walks away with a bit of extra value. Blake keeps the gap between the price and the cost of the food. Let's draw it.",
  take:"<b>Consumer surplus</b> is the gap between what guests would pay and what they actually pay (the area under demand, above the price). <b>Producer surplus</b> is the gap between the price and the extra cost of each meal. A higher price moves surplus from guests to Blake, but some meals that were worth making never happen: that lost value is the <b>deadweight loss</b>.",
  q:["Blake raises the price at Pronto. What happens to consumer surplus?",["It falls: guests pay more and fewer of them eat","It rises: Blake earns more","It stays the same","It becomes producer surplus with nothing lost"],0,"Higher prices shrink consumer surplus. Part goes to Blake as producer surplus and part is lost as deadweight loss."],
  build(el){let P=52;const ch=pronto.choke,mc=pronto.food.std,k=pronto.nights[6]/(1-pronto.price.def/ch),Q=p=>Math.max(0,k*(1-p/ch));
   el.innerHTML=`${U.slider("p","Average bill",mc,ch,1,P,m0)}<div id="lx"></div>`;
   const draw=()=>{const q=Q(P),qm=Q(mc),W=320,H=200,x=v=>30+v/Q(0)*(W-40),y=p=>H-20-p/ch*(H-30),cs=.5*q*(ch-P),ps=q*(P-mc),dw=.5*(qm-q)*(P-mc);
    el.querySelector("#lx").innerHTML=`<svg class="w-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Demand for dinner at Pronto with consumer surplus, producer surplus and deadweight loss shaded"><path d="M${x(0)} ${y(ch)}L${x(0)} ${y(P)}L${x(q)} ${y(P)}z" fill="var(--w-basil)" opacity=".35"/><path d="M${x(0)} ${y(P)}H${x(q)}V${y(mc)}H${x(0)}z" fill="var(--w-gold)" opacity=".45"/><path d="M${x(q)} ${y(P)}L${x(qm)} ${y(mc)}L${x(q)} ${y(mc)}z" fill="var(--w-tom)" opacity=".35"/>
    <path d="M${x(0)} ${y(ch)}L${x(Q(0))} ${y(0)}" stroke="var(--w-ink)" stroke-width="2"/><path d="M${x(0)} ${y(mc)}H${W-6}" stroke="var(--w-terra)" stroke-width="1.5" stroke-dasharray="5 3"/><path d="M${x(0)} ${y(P)}H${x(q)}V${y(0)}" stroke="var(--w-ink)" stroke-dasharray="3 3" fill="none"/>
    <path d="M30 10V${H-20}H${W-4}" stroke="currentColor" fill="none"/><text x="26" y="${y(P)+4}" text-anchor="end" font-size="10">${m0(P)}</text><text x="26" y="${y(mc)+4}" text-anchor="end" font-size="10">${m0(mc)}</text><text x="${x(Q(0))}" y="${H-6}" text-anchor="end" font-size="10">guests</text><text x="${W-6}" y="${y(mc)-4}" text-anchor="end" font-size="10" fill="var(--w-terra)">cost of a meal</text><text x="${x(Q(0))*.55}" y="${y(ch)+40}" font-size="10">demand</text></svg>
    <div class="w-mini three"><div><span>Consumer surplus</span><b>${m0(cs)}</b></div><div><span>Producer surplus</span><b>${m0(ps)}</b></div><div><span>Deadweight loss</span><b class="neg">${m0(dw)}</b></div></div><p class="w-hint">A Saturday at Pronto with ${n0(q)} guests. Green: guests' surplus. Gold: Blake's surplus over food cost. Red: meals worth making that don't happen at this price.</p>`};
   U.bindSl(el,"p",m0,v=>{P=v;draw()});draw()}},
 {t:"Tomato shock",topic:"e2",tag:"Supply shocks and pass-through",
  intro:"A storm wiped out the tomato crop and our supplier's prices jumped. Every pizza costs more to make. Do we pass the whole rise on to guests?",
  take:"A rise in input costs is a <b>supply shock</b>: it shifts Blake's supply curve up. With straight-line demand the best price rises by only about <b>half</b> the cost increase. Passing on the full rise would lose too many guests. How much gets passed on depends on how elastic demand is.",
  q:["Food costs rise $6 a plate at Pronto. Roughly how much does Blake's best price rise?",["About $3","$6","$12","It doesn't change"],0,"With a straight-line demand curve the profit-maximising price rises by about half the rise in marginal cost. Guests and Blake share the shock."],
  build(el){let fc=pronto.food.std;el.innerHTML=`${U.slider("f","Food cost per plate",14,30,1,fc,m0)}<div id="lx"></div>`;
   const best=f=>{let b=null;for(let P=25;P<=80;P+=.5){const x=SAM.service("pizza",{P,dow:6,noCap:true,foodCost:f});if(!b||x.profit>b.profit)b={...x,P}}return b},b0=best(14),draw=()=>{const b=best(fc);
    el.querySelector("#lx").innerHTML=`<div class="w-mini three"><div><span>Best price before</span><b>${m0(b0.P)}</b></div><div><span>Best price now</span><b>${m0(b.P)}</b></div><div><span>Passed on</span><b>${fc>14?n0((b.P-b0.P)/(fc-14)*100)+"%":"–"}</b></div></div>
    ${U.bars([{l:"Guests before",v:b0.covers,c:"var(--w-line)"},{l:"Guests now",v:b.covers}],{fmt:n0})}<p class="w-hint">A Saturday at Pronto, with tables unlimited so only price and cost matter. Cost up ${m0(fc-14)}, best price up ${m0(b.P-b0.P)}.</p>`};
   U.bindSl(el,"f",m0,v=>{fc=v;draw()});draw()}},
 {t:"Reading Blake's books",topic:null,tag:"Accounting: double entry",
  intro:"Every night, the moment service ends, I post the night to the journal. Let's walk through one Friday at Pronto, then what happens on Monday.",
  take:"Each transaction is recorded twice, as a <b>debit</b> and a <b>credit</b> of the same amount. Revenue is recorded when it's earned (Friday), even though the cash is banked on Monday. Tips are a <b>liability</b> because they belong to the staff. Drawings reduce the owners' equity, so they never appear as an expense.",
  q:["A guest adds a $20 tip to their card bill. How does Blake record it?",["Debit takings to bank $20, credit tips held for staff $20","Debit cash $20, credit sales revenue $20","Debit wages expense $20, credit cash $20","He doesn't record tips"],0,"The tip is money Blake holds for the staff, so it's a liability (tips held for staff), not revenue. He pays it out on Monday."],
  build(el){const P=52,g=186,tips=400,food=g*14,wg=28*33*6,rev=g*P,steps=[
    ["Takings","Guests pay their bills. The money sits in Pronto's own till account until Monday. Sales revenue goes up with a credit.",[["Takings to bank: Trattoria Pronto",rev,0],["Sales revenue",0,rev]]],
    ["Tips","Guests add tips on their cards. That money belongs to the staff, so it's a liability, not revenue.",[["Takings to bank: Trattoria Pronto",tips,0],["Tips held for staff",0,tips]]],
    ["Food used","The ingredients used tonight become an expense. Blake hasn't paid yet: the supplier sends a bill, so he owes them (accounts payable).",[["Cost of food sold",food,0],["Accounts payable",0,food]]],
    ["Casual wages","28 casuals worked 6 hours at $33. The wage is an expense tonight, but it's paid on Monday, so Blake owes it until then.",[["Casual wages",wg,0],["Wages payable",0,wg]]],
    ["Monday: bank it","Both restaurants' takings go into the one business account. This is where the two restaurants' money comes together.",[["Cash at bank",rev+tips,0],["Takings to bank: Trattoria Pronto",0,rev+tips]]],
    ["Monday: pay what's owed","Blake pays the supplier, the casuals and the tips. Each payment cancels a liability and lowers cash. None of it is a new expense.",[["Accounts payable",food,0],["Wages payable",wg,0],["Tips held for staff",tips,0],["Cash at bank",0,food+wg+tips]]],
    ["Monday: owners' drawings","You and Frank each take your weekly share. Drawings reduce equity. They're not a wage, so they're not in the profit and loss.",[["Drawings: You",3846.15,0],["Drawings: Frank",3846.15,0],["Cash at bank",0,7692.3]]]];let i=0;
   const draw=()=>{const[t,x,lines]=steps[i];el.innerHTML=`<div class="w-stepn">Step ${i+1} of ${steps.length}: <b>${t}</b></div>${U.jEntry({n:i+1,ymd:i<4?"2026-12-04":"2026-12-07",time:i<4?"11:00 pm":"9:00 am",r:"",desc:x,lines})}<div class="w-row"><button class="w-btn ghost" id="lp" ${i?"":"disabled"}>Back</button><button class="w-btn" id="ln" ${i<steps.length-1?"":"disabled"}>Next entry</button></div><p class="w-hint">Friday at Pronto: ${g} guests at ${m0(P)}. Check: in every entry the debits equal the credits.</p>`;
    el.querySelector("#lp").onclick=()=>{i--;draw()};el.querySelector("#ln").onclick=()=>{i++;draw()}};draw()}}];

function learnList(){const v=V(),s=st();v.innerHTML=`<div class="w-page">${U.head("#sam","Blake's","Learn with Blake","Short lessons. Each one uses the restaurants to show one idea from the course.")}<div class="pad"><div class="w-lessons">${LESSONS.map((l,i)=>`<a class="w-lesson ${s.lessons[i+1]?"done":""}" href="#sam-learn-${i+1}"><span class="w-num">${s.lessons[i+1]?"✓":i+1}</span><div><span class="w-kicker">${l.tag}</span><b>${l.t}</b></div>${U.ic("go")}</a>`).join("")}</div><h3 class="cr-listh">Finance tutorials</h3><div class="w-lessons cr-list"><a class="w-lesson${s.m&&s.m.credit&&s.m.credit.done?" done":""}" href="#sam-learn-credit"><span class="w-num">${s.m&&s.m.credit&&s.m.credit.done?"✓":"9"}</span><div><span class="w-kicker">Week 9 · Consumer credit</span><b>Paying for the oven</b></div>${U.ic("go")}</a></div><p class="w-foot">All numbers are made up for the game.</p></div></div>`}
function lesson(n){const l=LESSONS[n-1],v=V(),s=st(),Q=l.q,o=Q[1].map((x,i)=>[x,i]);shuf(o);
 v.innerHTML=`<div class="w-page">${U.head("#sam-learn","Lessons",l.t,`Lesson ${n} · ${l.tag}`)}<div class="pad">
 <div class="w-samrow">${U.samFace("think","samsm")}<div class="w-bubble">${l.intro}</div></div>
 <section class="w-card" id="lw"></section><section class="w-card w-take"><h4>What you just saw</h4><p>${l.take}</p>${l.topic&&NOTES[l.topic]?`<a class="w-link" href="https://woeman.github.io/margin/#t-${l.topic}">Read the notes in Margin: ${NOTES[l.topic]}</a>`:""}</section>
 <section class="w-card"><h4>Check yourself</h4><p class="w-q">${Q[0]}</p>${o.map(([x,i])=>`<button class="w-opt" data-i="${i}">${x}</button>`).join("")}<div id="lq"></div></section>
 ${n<LESSONS.length?`<a class="w-btn full" href="#sam-learn-${n+1}">Next lesson ${U.ic("go")}</a>`:`<a class="w-btn full" href="#sam">Back to Blake's</a>`}</div></div>`;
 l.build(v.querySelector("#lw"));
 v.querySelectorAll(".w-opt").forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===Q[2];v.querySelectorAll(".w-opt").forEach(x=>{x.disabled=true;if(+x.dataset.i===Q[2])x.classList.add("right");else if(x===b)x.classList.add("wrong")});
  v.querySelector("#lq").innerHTML=`<p class="w-expl"><b>${ok?"Correct.":"Not quite."}</b> ${Q[3]}</p>`;if(ok){s.lessons[n]=Date.now();U.save();if(Object.keys(s.lessons).length>=LESSONS.length)U.flag("lessons")}})}

/* ---------- the Daily Special ---------- */
function daily(){const v=V(),s=st(),d=SAM.daily(),c=REST[d.rid],rec=s.daily[d.ymd]||(s.daily[d.ymd]={tries:[],best:0});let P=c.price.def,L=Math.round((c.casual.busy+c.casual.quiet)/2);
 const ev=SAM.EV[d.o.ev],done=()=>rec.tries.length>=3||rec.best>=100,foodC=c.food[d.o.q]*ev.cost;
 const draw=()=>{v.innerHTML=`<div class="w-page">${U.head("#sam","Blake's",`Daily Special #${d.num}`,"One night, one puzzle, the same for everyone today. Three tries.")}<div class="pad">
 <section class="w-card w-scen"><span class="w-kicker">Tonight's puzzle</span><h3>${SAM.DAYN[d.o.dow]} dinner at ${c.name}</h3><ul><li><b>${esc(ev.t)}.</b> ${esc(ev.d)}</li><li>Reviews: ${U.stars(d.o.rep)} (${nf(d.o.rep,1)})</li><li>${d.o.q=="prem"?"Premium":"Standard"} ingredients: ${m0(foodC)} a plate</li><li>Casuals cost ${m0(c.casual.rate)} an hour for a ${c.casual.shift}-hour shift. The head chef and manager are on salary.</li></ul></section>
 ${done()?"":`<section class="w-card">${U.slider("p","Average bill per guest",c.price.min,c.price.max,c.price.step,P,m0)}${U.stepper("l","Casual staff",L,c.casual.min,c.casual.max,"plus the head chef and manager")}<button class="w-btn full ep-go" id="dg">${U.ic("play")} Run the night (try ${rec.tries.length+1} of 3)</button><p class="small">Set the price and the roster to make the most from the night (takings less food and casual wages). Fixed costs are paid either way, so they don't change the best answer.</p></section>`}
 <div id="dr">${rec.tries.map((t,i)=>tryCard(t,i)).reverse().join("")}</div>
 ${done()?reveal():""}</div></div>`;
  if(!done()){U.bindSl(v,"p",m0,x=>P=x);U.bindStep(v,"l",c.casual.min,c.casual.max,x=>L=x);v.querySelector("#dg").onclick=run}
  const sh=v.querySelector("#dsh");if(sh)sh.onclick=()=>{const txt=`Margin Daily Special #${d.num} 🍝 ${rec.best}/100 ${rec.tries.map(t=>t.score>=95?"🟩":t.score>=75?"🟨":"🟥").join("")}`;try{navigator.clipboard.writeText(txt);sh.textContent="Copied"}catch(e){sh.textContent=txt}}};
 const hint=t=>{const x=t.x,up=SAM.service(d.rid,{...d.o,P:t.P+c.price.step*2,S:t.L+2}).profit,dn=SAM.service(d.rid,{...d.o,P:t.P-c.price.step*2,S:t.L+2}).profit,less=t.L>c.casual.min?SAM.service(d.rid,{...d.o,P:t.P,S:t.L+1}):null,more=SAM.service(d.rid,{...d.o,P:t.P,S:t.L+3});const h=[];
  if(x.lost>x.covers*.04&&more.profit>x.profit)h.push(`${n0(x.lost)} guests walked out. One more casual would have served more of them.`);
  else if(less&&less.profit>x.profit)h.push("Someone was standing around. One fewer casual would have served almost the same guests for less.");
  if(up>x.profit&&up>=dn)h.push("A higher price would have made more. These guests aren't that sensitive tonight.");else if(dn>x.profit)h.push("A lower price would have made more. You lost too many guests.");
  return h.length?h.join(" "):"Very close to the best you can do."};
 const tryCard=(t,i)=>`<section class="w-card w-try"><div class="w-sech"><h4>Try ${i+1}: ${m0(t.P)} and ${t.L} casuals</h4><span class="w-score s${t.score>=95?3:t.score>=75?2:1}">${t.score}</span></div><div class="w-mini three"><div><span>Guests</span><b>${n0(t.x.covers)}</b></div><div><span>Walked out</span><b>${n0(t.x.lost)}</b></div><div><span>Night's profit</span><b class="${t.x.profit<0?"neg":""}">${m0(t.x.profit)}</b></div></div><p class="small">${t.hint}</p></section>`;
 const reveal=()=>`<section class="w-card w-take"><h4>The best night</h4><p>${m0(d.best.P)} a guest with ${d.best.L} casuals: ${n0(d.best.covers)} guests and ${m0(d.best.profit)} after food and wages. Your best: <b>${rec.best}/100</b>.</p><p class="small">The best price is where one more dollar on the bill loses as much (from guests who stay away) as it gains (from guests who still come). The best roster stops where one more casual brings in less than their wage. That's thinking at the margin.</p><button class="w-btn ghost full" id="dsh">Copy my result</button><p class="small mute">A new puzzle arrives at midnight, Sydney time.</p></section>`;
 const run=()=>{const x=SAM.service(d.rid,{...d.o,P,S:L+2}),score=Math.max(0,Math.min(100,Math.round(100*x.profit/d.best.profit))),t={P,L,x,score};t.hint=hint(t);rec.tries.push(t);rec.best=Math.max(rec.best,score);if(score>=90)U.flag("daily90");
  for(const k of Object.keys(s.daily))if(k<SAM.syd(Date.now()-14*SAM.DAY).ymd)delete s.daily[k];U.save();draw();window.scrollTo(0,0)};
 draw()}

/* ---------- Read the Room: a 45-second pricing game at Pronto's takeaway counter ---------- */
const CUST=[{k:"student",n:"Uni student",say:"Just something cheap, please.",w:[18,26],shirt:"#3f5f8a"},{k:"tradie",n:"Tradie after work",say:"Big feed. Not fussed about fancy.",w:[24,32],shirt:"#e8892c"},{k:"office",n:"Office worker",say:"Quick dinner before the train.",w:[28,38],shirt:"#2f2f38"},{k:"family",n:"Family takeaway",say:"Dinner for the kids tonight.",w:[32,42],shirt:"#5f6d2c"},{k:"tourist",n:"Tourist",say:"Is this the famous wood-fired place?",w:[38,50],shirt:"#b4532d"}];
const PRICES=[20,28,36,44];
/* each kind of customer has one of ChatGPT's diner portraits */
const CUST_FACE={student:"art/batch-next/web/diner-remy.webp",tradie:"art/batch-next/web/diner-ivo.webp",office:"art/batch-next/web/diner-nella.webp",tourist:"art/batch-next/web/diner-mara.webp",family:"art/batch-next/web/diner-rina.webp"};
function avatar(cu){return`<img class="w-cust face-photo" src="${CUST_FACE[cu.k]||CUST_FACE.office}" alt="" width="192" height="192" decoding="async">`}
function room(){const v=V(),s=st();let g=null;
 const intro=()=>{v.innerHTML=`<div class="w-page">${U.head("#sam","Blake's","Read the Room","45 seconds at Pronto's takeaway counter.")}<div class="pad">
  <div class="w-samrow">${U.samFace("happy","samsm")}<div class="w-bubble">Customers come to the counter one at a time. Pick a price for their pizza deal. Too high and they walk. Too low and you leave money on the table. Read who they are and guess what they'll pay.</div></div>
  <section class="w-card"><h4>Who pays what?</h4><ul class="w-menu">${CUST.map(c=>`<li><span>${c.n}</span><b>usually ${m0(c.w[0])} to ${m0(c.w[1])}</b></li>`).join("")}</ul><p class="small">Each customer's real limit is somewhere in their range. You can't see it.</p></section>
  <button class="w-btn full big ep-go" id="rg">${U.ic("play")} Start</button>${s.best.room?`<p class="w-foot">Your best: ${m0(s.best.room)}</p>`:""}</div></div>`;v.querySelector("#rg").onclick=start};
 const next=()=>{if(!v.querySelector("#rc")){g.on=false;return}const cu={...CUST[Math.floor(Math.random()*CUST.length)],skin:Math.floor(Math.random()*4)};cu.wtp=cu.w[0]+Math.random()*(cu.w[1]-cu.w[0]);cu.born=performance.now();cu.pat=Math.max(2400,4200-g.seen.length*70);g.cur=cu;g.seen.push(cu);
  const box=v.querySelector("#rc");box.innerHTML=`<div class="w-cin">${avatar(cu)}<div><b>${cu.n}</b><p>"${cu.say}"</p></div></div><div class="w-pat"><i></i></div>`;box.classList.remove("out")};
 const fb=(txt,cls)=>{const f=v.querySelector("#rf");if(!f)return;f.textContent=txt;f.className="w-fb "+cls;f.style.animation="none";void f.offsetWidth;f.style.animation=""};
 const choose=p=>{const cu=g.cur;if(!cu||!v.querySelector("#rs"))return;g.cur=null;cu.price=p;const ok=p<=cu.wtp,best=Math.max(...PRICES.filter(x=>x<=cu.wtp),0);
  if(ok){g.rev+=p;g.sold++;g.cs+=cu.wtp-p;if(p===best){g.streak++;g.perfect++;fb(`+${m0(p)} · Perfect read!${g.streak>2?` ${g.streak} in a row`:""}`,"good")}else{g.streak=0;fb(`+${m0(p)} · they'd have paid ${m0(best)}`,"ok")}}
  else{g.streak=0;g.lostp++;fb("Too dear! They walked out.","bad")}
  upd();v.querySelector("#rc").classList.add("out");setTimeout(()=>{if(g.on)next()},380)};
 const upd=()=>{v.querySelector("#rs").textContent=m0(g.rev);v.querySelector("#rn").textContent=g.sold};
 const start=()=>{U.flag("room");g={on:true,t0:performance.now(),rev:0,sold:0,cs:0,lostp:0,streak:0,perfect:0,seen:[],cur:null};
  v.innerHTML=`<div class="w-page w-game"><div class="pad"><div class="w-ghud"><div><span>Takings</span><b id="rs">$0</b></div><div class="w-timer"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="var(--w-line)" stroke-width="4"/><circle id="rt" cx="20" cy="20" r="17" fill="none" stroke="var(--w-terra)" stroke-width="4" stroke-dasharray="106.8" transform="rotate(-90 20 20)"/></svg><b id="rtt">45</b></div><div><span>Sold</span><b id="rn">0</b></div></div>
  <div class="w-counter"><div id="rc" class="w-custbox"></div><div id="rf" class="w-fb"></div></div><div class="w-prices">${PRICES.map(p=>`<button data-p="${p}">${m0(p)}</button>`).join("")}</div><p class="w-hint" style="text-align:center">Tap a price before they lose patience.</p></div></div>`;
  v.querySelectorAll(".w-prices button").forEach(b=>b.onclick=()=>choose(+b.dataset.p));next();
  const loop=()=>{if(!g.on)return;if(!v.querySelector("#rtt")){g.on=false;return}const now=performance.now(),left=Math.max(0,45-(now-g.t0)/1e3);v.querySelector("#rtt").textContent=Math.ceil(left);v.querySelector("#rt").style.strokeDashoffset=106.8*(1-left/45);
   if(g.cur){const f=1-(now-g.cur.born)/g.cur.pat;const bar=v.querySelector(".w-pat i");if(bar)bar.style.width=Math.max(0,f*100)+"%";if(f<=0){g.cur.price=null;g.cur=null;g.streak=0;fb("Waited too long and left.","bad");v.querySelector("#rc").classList.add("out");setTimeout(()=>{if(g.on)next()},380)}}
   if(left<=0){g.on=false;end();return}U.setRaf(requestAnimationFrame(loop))};U.setRaf(requestAnimationFrame(loop))};
 const end=()=>{const one=PRICES.map(p=>({p,r:g.seen.reduce((a,c)=>a+(c.wtp>=p?p:0),0)})).sort((a,b)=>b.r-a.r)[0],perf=g.seen.reduce((a,c)=>a+Math.max(...PRICES.filter(x=>x<=c.wtp),0),0),nb=g.rev>s.best.room;if(nb){s.best.room=g.rev;U.save()}
  v.innerHTML=`<div class="w-page">${U.head("#sam","Blake's","Time's up!",nb?"A new best score.":"")}<div class="pad"><section class="w-card w-big"><span class="w-kicker">Takings</span><b>${m0(g.rev)}</b><div class="w-mini three"><div><span>Customers</span><b>${g.seen.length}</b></div><div><span>Sold</span><b>${g.sold}</b></div><div><span>Perfect reads</span><b>${g.perfect}</b></div></div></section>
  <section class="w-card w-take"><h4>What you just did</h4><p>You charged different customers different prices for the same pizza. That's <b>price discrimination</b>. If you'd charged everyone one price, the best you could have done was <b>${m0(one.r)}</b> at ${m0(one.p)}.</p><p>If you'd read every customer perfectly you'd have made <b>${m0(perf)}</b>. Customers kept <b>${m0(g.cs)}</b> of value above what they paid: that's their <b>consumer surplus</b>.</p><p class="small">Real businesses can't read minds, so they sort customers by things they can see: student discounts, early-bird deals, lunch specials.</p></section>
  <button class="w-btn full big" id="ra">${U.ic("play")} Play again</button><a class="w-btn ghost full" href="#sam-learn-5">The lesson on price discrimination</a></div></div>`;v.querySelector("#ra").onclick=start};
 intro()}

function route(h){let m;if(h=="sam-learn"){learnList();return true}if((m=h.match(/^sam-learn-(\d)$/))&&LESSONS[m[1]-1]){lesson(+m[1]);return true}
 if(h=="sam-daily"){daily();return true}if(h=="sam-room"){room();return true}return false}
return{route,LESSONS}})();
