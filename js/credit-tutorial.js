/* Mise — Paying for the oven (#sam-learn-credit): a short consumer credit tutorial for WUCB105 week 9, led by Blake.
   Pronto's combi oven dies and Blake weighs four ways to pay for a new one: cash from the takings, buy now pay later,
   the credit card and a loan (interest rate against comparison rate). Then what a missed payment does to a credit report,
   what a lender must check (responsible lending), the total cost of each option, and a three-question check.
   Nine cards, one idea each, phone-first. Every price, rate and fee is a made-up round number; the loan repayments use the
   standard amortisation formula and every total is worked out here, in code, so the cards always add up.
   Real-world facts on the cards come from Moneysmart, ASIC, the OAIC and Treasury (checked 12 Dec 2026).
   Pictures: Mise's own photographs, Blake's portrait, and engraved plates from The Cedent (woeman/oddly-enough), shown on a
   cream mat with a sepia wash so they sit with the photos. Slots (SLOTS below) load art/tutorials/credit/<name>.webp once
   ChatGPT's pictures are added (docs/credit-tutorial-art.md): the three big ones show an existing photo until then, the
   three small ones stay hidden until then.
   Animations follow what the player does (the till counts down, instalments fill, a late fee swings in, the card balance
   rolls, rate bars grow, a DEFAULT stamp lands, the rate tag flips, cost bars grow, Blake's pick lifts, answers pulse or
   shake). All of it is CSS plus a small number roller, and it all stops under prefers-reduced-motion.
   Progress is saved in st.m.credit; with Margin's StudyXP on the page, each question's first right answer adds 10 study XP. */
const CREDIT=(()=>{
const U=SAMUI,V=()=>document.getElementById("view"),ART="art/tutorials/credit/";
const MARGIN="https://woeman.github.io/margin/#t-fcc-notes";

/* ---------- money ---------- */
const c2=x=>Math.round(x*100)/100;
const $2=x=>(x<0?"−":"")+"$"+Math.abs(x).toLocaleString("en-AU",{minimumFractionDigits:2,maximumFractionDigits:2});
const $0=x=>(x<0?"−":"")+"$"+Math.round(Math.abs(x)).toLocaleString("en-AU");
const pc=x=>(x*100).toFixed(2)+"%";
const yrs=m=>{const y=Math.floor(m/12),r=m%12;return[y?y+(y==1?" year":" years"):"",r?r+(r==1?" month":" months"):""].filter(Boolean).join(" ")};

/* the amortisation formula: repayment = P × r ÷ (1 − (1 + r)^−n), with r the monthly rate and n the number of months */
const pmt=(P,rate,n)=>{const r=rate/12;return P*r/(1-Math.pow(1+r,-n))};
function loan(P,rate,n,est,fee){const p=c2(pmt(P,rate,n)),repay=c2(p*n),fees=est+fee*n,total=c2(repay+fees);
 return{p,monthly:c2(p+fee),repay,interest:c2(repay-P),fees,total,cost:c2(total-P)}}
/* comparison rate: the yearly rate at which the repayments and fees are worth exactly the money you receive */
function comparison(P,rate,n,est,fee){const p=pmt(P,rate,n);let lo=0,hi=1;
 for(let k=0;k<100;k++){const m=(lo+hi)/2,r=m/12;let pv=0;for(let t=1;t<=n;t++)pv+=(p+fee)/Math.pow(1+r,t);if(pv>P-est)lo=m;else hi=m}
 return(lo+hi)/2}
/* a credit card balance paid down month by month: interest is added, then the payment comes off */
function card(B,rate,plan){if(plan=="full")return{months:1,interest:0,total:B};let m=0,ti=0;
 while(B>0.004&&m<1200){const i=c2(B*rate/12);B=c2(B+i);ti=c2(ti+i);const pay=Math.min(B,plan=="min"?Math.max(c2(B*CARD.minPct),CARD.minFloor):+plan);B=c2(B-pay);m++}
 return{months:m,interest:ti,total:c2(PRICE+ti)}}

/* ---------- the made-up numbers ---------- */
const PRICE=6000;
const CASH={left:7000};                                       // what last week left after Monday's wages, suppliers and rent
const BNPL={n:4,each:1500,late:10};                           // four fortnightly payments, a late fee each time one is missed
const CARD={rate:.20,minPct:.03,minFloor:30,days:50};
const LEND={A:{name:"Lender A",rate:.11,est:400,fee:15},B:{name:"Lender B",rate:.12,est:0,fee:0}};
const TERM=24,BAD=.18;                                        // two years; the rate Lender B offers with a default on file
const L={A:loan(PRICE,LEND.A.rate,TERM,LEND.A.est,LEND.A.fee),B:loan(PRICE,LEND.B.rate,TERM,LEND.B.est,LEND.B.fee),bad:loan(PRICE,BAD,TERM,0,0)};
const CMP={A:comparison(30000,LEND.A.rate,60,LEND.A.est,LEND.A.fee),B:comparison(30000,LEND.B.rate,60,LEND.B.est,LEND.B.fee)};
const CC={full:card(PRICE,CARD.rate,"full"),600:card(PRICE,CARD.rate,600),300:card(PRICE,CARD.rate,300),min:card(PRICE,CARD.rate,"min")};

/* ---------- motion ---------- */
const calm=()=>!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
const now=()=>(window.performance&&performance.now)?performance.now():Date.now();
const raf=f=>(window.requestAnimationFrame?window.requestAnimationFrame(f):setTimeout(()=>f(now()),16));
const later=(f,ms)=>calm()?f():setTimeout(f,ms);
/* restart a CSS animation: take the class off, force a layout, put it back */
const again=(e,c)=>{if(!e)return;e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
/* roll a number from what it shows now to a new value (ease-out); the newest roll wins */
function roll(e,to,fmt,ms=700){if(!e)return;const from=e._cur!=null?e._cur:to,tok=(e._tok||0)+1;e._tok=tok;
 if(calm()||from===to){e._cur=to;e.textContent=fmt(to);return}
 const t0=now();const step=t=>{if(e._tok!==tok)return;const k=Math.min(1,((t||now())-t0)/ms),q=1-Math.pow(1-k,3);e._cur=from+(to-from)*q;
  e.textContent=fmt(k<1?e._cur:to);if(k<1&&e.isConnected)raf(step);else e._cur=to};raf(step)}
/* swap text with a quick fade */
function swap(e,txt){if(!e||e.textContent===txt)return;e.textContent=txt;again(e,"cr-swap")}

/* ---------- pictures ---------- */
/* Slots wait on ChatGPT (docs/credit-tutorial-art.md). A big slot shows an existing photo until its file is there;
   a small one ("-") stays hidden. */
const SLOTS={"blake-oven":"art/away/web/away-rough.webp",showroom:"art/away/web/away-delivery.webp","new-oven":"art/away/web/away-great.webp",
 "blake-till":"-","blake-report":"-","blake-lender":"-"};
const im=(src,alt,fb,lazy)=>`<img src="${src}"${fb?` data-fb="${fb}"`:""} alt="${esc(alt)}" decoding="async"${lazy?' loading="lazy"':""}>`;
const slotImg=(name,alt,lazy)=>im(ART+name+".webp",alt,SLOTS[name],lazy);
const PL=["cafe-till","budget-envelopes","renewal-table","vault-door","signature-tray","proof-glass"];
const ROM=["I","II","III","IV","V","VI"];
/* a photograph running edge to edge at the top of a card, with anything laid over it */
const photoHero=(name,alt,over="")=>`<figure class="cr-hero cr-photo"><div class="cr-ph">${slotImg(name,alt)}<span class="cr-veil"></span>${over}</div></figure>`;
/* one of The Cedent's plates on a cream mat, numbered like a book's plates */
const plateHero=(name,alt,cap)=>`<figure class="cr-hero cr-plate"><button class="cr-mat cr-zoom" type="button" data-zoom="${ART}cedent-${name}.webp" data-cap="${esc(cap)}" aria-label="Enlarge the picture: ${esc(cap)}">${im(`${ART}cedent-${name}.webp`,alt)}</button>
 <figcaption><span class="cr-pl">Plate ${ROM[PL.indexOf(name)]}</span>${cap}</figcaption></figure>`;
/* a small picture beside a line of text: an engraving (plate) or a ChatGPT photo slot */
const inset=(name,alt,title,text,photo)=>{const src=photo?ART+name+".webp":`${ART}cedent-${name}.webp`;
 return`<figure class="cr-inset${photo?" cr-inset-photo":""}"><button class="cr-thumb cr-zoom" type="button" data-zoom="${src}" data-cap="${esc(title)}" aria-label="Enlarge the picture: ${esc(title)}">${photo?slotImg(name,alt,1):im(src,alt,"",1)}</button>
  <figcaption><b>${title}</b>${text}</figcaption></figure>`};
function fallbacks(el){el.querySelectorAll("img[data-fb]").forEach(i=>{const go=()=>{const f=i.dataset.fb;if(!f)return;i.dataset.fb="";
  if(f=="-"){const box=i.closest(".cr-inset,.cr-hero");if(box)box.remove();return}
  i.classList.add("cr-fb");i.src=f;const z=i.closest(".cr-zoom");if(z)z.dataset.zoom=f};
 i.addEventListener("error",go);if(i.complete&&i.naturalWidth===0&&i.getAttribute("src"))go()})}

/* a lightbox for the plates and insets */
function zoom(src,cap,from){close();const d=document.createElement("div");d.className="cr-box"+(/cedent-/.test(src)?"":" cr-boxp");d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label",cap||"Picture");
 d.innerHTML=`<figure><img src="${src}" alt="${esc(cap||"")}"><figcaption>${esc(cap||"")}</figcaption></figure><button class="cr-boxx" type="button" aria-label="Close the picture">×</button>`;
 d.onclick=()=>close(from);document.body.appendChild(d);raf(()=>d.classList.add("on"));
 const x=d.querySelector(".cr-boxx");if(x&&x.focus)x.focus()}
function close(back){const d=document.querySelector(".cr-box");if(d)d.remove();if(back&&back.focus)back.focus()}

/* ---------- small parts ---------- */
const blake=say=>`<div class="w-samrow cr-say">${U.samFace("happy","samsm")}<div class="w-bubble">${say}</div></div>`;
/* the number boxes; a cell with a key gets an id-like data-k so its number can roll */
const mini=cells=>`<div class="w-mini cr-mini${cells.length==2?" cr-two":""}">${cells.map(([k,v,cls,key])=>`<div><span>${k}</span><b class="${cls||""}"${key?` data-k="${key}"`:""}>${v}</b></div>`).join("")}</div>`;
/* Blake's choices: a row of buttons, at least 44 px tall, that wraps on a phone */
const choice=(name,label,opts,val,cls="")=>`<div class="cr-seg ${cls}" role="group" aria-label="${esc(label)}" data-n="${name}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${v==val}" class="${v==val?"on":""}">${l}</button>`).join("")}</div>`;
function bindChoice(el,name,cb){const w=el.querySelector(`.cr-seg[data-n="${name}"]`);if(!w)return;
 w.querySelectorAll("button").forEach(b=>b.onclick=()=>{if(b.classList.contains("on"))return;w.querySelectorAll("button").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});cb(b.dataset.v)})}
const K=(el,k)=>el.querySelector(`[data-k="${k}"]`);

/* ---------- the cards ---------- */
const WAYS=[["Cash","from the takings","cedent-cafe-till.webp",1],["Buy now, pay later","four instalments","showroom",2],["The credit card","interest-free days","cedent-budget-envelopes.webp",3],["A loan","over two years","cedent-renewal-table.webp",4]];
const CARDS=[
 {k:"The problem",t:"The oven has died",
  art:()=>photoHero("blake-oven","Blake in Pronto's kitchen beside the broken combi oven",
   `<span class="cr-tag" aria-hidden="true"><i></i><small>New combi oven</small><b>${$0(PRICE)}</b></span>`),
  say:`Pronto's combi oven gave up halfway through Saturday service. A new one costs <b>${$0(PRICE)}</b>. I can pay for it four ways, and they don't all cost ${$0(PRICE)}.`,
  body:()=>`<ol class="cr-ways">${WAYS.map(([a,b,src,n],i)=>`<li style="--d:${.15+i*.09}s"><button type="button" class="cr-way" data-go="${n}">
     <span class="cr-wimg${src.endsWith(".webp")?" cr-eng":""}">${src.endsWith(".webp")?im(ART+src,a,"",1):slotImg(src,a,1)}</span>
     <span class="cr-wn">${ROM[i]}</span><span class="cr-wt"><b>${a}</b><small>${b}</small></span></button></li>`).join("")}</ol>
   <div class="cr-key"><b>Sticker price</b> is what the oven costs. <b>Total cost of credit</b> is everything borrowing adds on top: interest and fees. What you really pay is the two together.</div>
   <p class="cr-note">Honest note: a real restaurant would usually use business finance. The rules in this tutorial (comparison rates, credit reports, responsible lending) are the consumer credit rules for borrowing as a person. Every price, rate and fee here is made up.</p>`,
  bind(el){el.querySelectorAll(".cr-way").forEach(b=>b.onclick=()=>go(+b.dataset.go))}},
 {k:"Option 1",t:"Pay cash from the takings",
  art:()=>plateHero("cafe-till","A cafe owner counts the till after closing, chairs up on the tables behind her","Counting the till"),
  say:`Cash is the cheapest way on paper. No interest, no fees. The catch is what's left in the bank afterwards.`,
  body:()=>`<p>After Monday's wages, suppliers and rent, last week left Pronto <b>${$0(CASH.left)}</b>. Paying for the oven leaves ${$0(CASH.left-PRICE)} for a bad week.</p>
   <div class="cr-till" aria-label="Pronto's bank balance, before and after paying for the oven">
    <div class="cr-reg"><span class="cr-regl">Pronto's bank</span><b class="cr-regn" data-k="bank">${$0(CASH.left)}</b></div>
    <div class="cr-drawer" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><span class="cr-out">− ${$0(PRICE)}</span></div>
    <div class="cr-buf"><div class="cr-bufbar"><i class="cr-bufleft"></i><i class="cr-bufoven"><span>The oven</span></i></div>
     <div class="cr-bufk"><span>${$0(0)}</span><span>Buffer for a bad week</span><span>${$0(CASH.left)}</span></div></div>
    <button class="w-link cr-replay" type="button">Count it again</button></div>
   ${mini([["Sticker price",$0(PRICE)],["Cost of credit","$0"],["Left in the bank",$0(CASH.left-PRICE)]])}
   ${inset("blake-till","Blake counting Pronto's till after close","After close at Pronto","Blake counts the week's takings before Monday's bills go out.",1)}
   <div class="cr-key">No borrowing means no cost of credit. But with no buffer left, the next surprise bill is a problem.</div>`,
  bind(el){const t=el.querySelector(".cr-till"),n=K(el,"bank");
   const run=()=>{if(!t)return;t.classList.remove("paid");n._cur=CASH.left;n.textContent=$0(CASH.left);again(t,"open");
    later(()=>{t.classList.add("paid");roll(n,CASH.left-PRICE,$0,1300)},650)};
   run();const r=el.querySelector(".cr-replay");if(r)r.onclick=run}},
 {k:"Option 2",t:"Buy now, pay later",
  art:()=>photoHero("showroom","A commercial kitchen equipment showroom with a new combi oven on display"),
  say:`The supplier offers ${BNPL.n} payments of ${$0(BNPL.each)}, one a fortnight, no interest. It's free, as long as every payment goes through on time.`,
  body:()=>`<div class="cr-pips" aria-hidden="true">${[1,2,3,4].map(i=>`<div class="cr-pip" style="--d:${.25+i*.28}s"><i><b>${["1st","2nd","3rd","4th"][i-1]}</b></i><span>${$0(BNPL.each)}</span><em>Late</em></div>`).join("")}
    </div>
   <div class="cr-feerow"><p class="cr-cap">One payment a fortnight. Choose how many go through late.</p><span class="cr-fee" aria-hidden="true"><i></i><small>Late fees</small><b data-k="fee">${$0(0)}</b></span></div>
   <p class="cr-lab">Late payments</p>${choice("crl","Late payments",[0,1,2,3,4].map(x=>[x,String(x)]),0,"cr-five")}
   <div id="cr-latex"></div>
   <div class="cr-key">In Australia, buy now pay later has been regulated as credit since 10 June 2025. Providers need a credit licence and must check you can afford it. Late payments can be reported to credit reporting bodies.</div>`,
  bind(el){let k=0;const box=el.querySelector("#cr-latex"),pips=[...el.querySelectorAll(".cr-pip")],fee=el.querySelector(".cr-fee");
   box.innerHTML=mini([["Instalments",`${BNPL.n} × ${$0(BNPL.each)}`],["Late fees",$0(0),"","late"],["Total paid",$0(PRICE),"","tot"]])+`<p class="w-hint"></p>`;
   const draw=first=>{pips.forEach((p,i)=>{const late=i<k;if(late&&!p.classList.contains("late")&&!first)again(p,"cr-nudge");p.classList.toggle("late",late)});
    fee.classList.toggle("on",k>0);if(k>0)again(fee,"swing");roll(K(el,"fee"),k*BNPL.late,$0,450);
    const lt=K(box,"late");lt.classList.toggle("neg",k>0);roll(lt,k*BNPL.late,$0,450);roll(K(box,"tot"),PRICE+k*BNPL.late,$0,450);
    box.querySelector(".w-hint").textContent=k?`Each missed payment adds a ${$0(BNPL.late)} late fee (made up) and can go on Blake's credit report.`:"Every payment on time: the oven costs exactly the sticker price."};
   draw(1);bindChoice(el,"crl",v=>{k=+v;draw()})}},
 {k:"Option 3",t:"The credit card",
  art:()=>plateHero("budget-envelopes","Hands sort coins into envelopes on a kitchen table","Making the payments"),
  say:`The card gives up to ${CARD.days} interest-free days. That only counts if I pay the <b>whole balance</b> by the due date. Pay less and interest starts at ${CARD.rate*100}% a year.`,
  body:()=>`${inset("two-closing-times","A printer in a waistcoat sets two clocks on his bench at dusk","The due date",`The interest-free days end here. Pay the whole balance by then, or interest is charged on what's left.`)}
   <p class="cr-lab">How Blake pays the ${$0(PRICE)} off</p>${choice("crc","How Blake pays the card off",[["full","In full"],["600","$600 a month"],["300","$300 a month"],["min","Minimum"]],"full","cr-four")}
   <div class="cr-bal"><span>Total paid</span><b data-k="total">${$2(PRICE)}</b><small>of which interest <em data-k="int">${$2(0)}</em></small></div>
   <div class="cr-time" aria-hidden="true"><div class="cr-tbar"><i></i>${Array.from({length:Math.floor(CC.min.months/12)},(_,y)=>`<s style="left:${(y+1)*12/CC.min.months*100}%"></s>`).join("")}</div>
    <div class="cr-tk"><span>Today</span><span>Each mark is a year</span><span>${yrs(CC.min.months)}</span></div></div>
   <div id="cr-ccx"></div>
   <div class="cr-key">The <b>minimum repayment</b> (here ${CARD.minPct*100}% of the balance or ${$0(CARD.minFloor)}, whichever is more) keeps the account in good standing. It doesn't get you out of debt. Real card rates average over 18% a year (Moneysmart).</div>`,
  bind(el){let p="full";const box=el.querySelector("#cr-ccx"),bar=el.querySelector(".cr-tbar i"),bal=el.querySelector(".cr-bal");
   box.innerHTML=mini([["Paid off in","Due date","","when"],["Interest",$2(0),"","i"],["Total paid",$2(PRICE),"","t"]])+`<p class="w-hint"></p>`;
   const draw=()=>{const x=CC[p];bar.style.width=Math.max(1.2,x.months/CC.min.months*100)+"%";bar.parentNode.classList.toggle("long",p=="min");
    swap(K(box,"when"),p=="full"?"Due date":yrs(x.months));const ki=K(box,"i");ki.classList.toggle("neg",x.interest>0);
    [K(box,"i"),K(el,"int")].forEach(e=>roll(e,x.interest,$2,800));[K(box,"t"),K(el,"total")].forEach(e=>roll(e,x.total,$2,800));
    bal.classList.toggle("hot",x.interest>PRICE*.5);
    box.querySelector(".w-hint").textContent=p=="full"?"Paid in full by the due date: no interest at all.":p=="min"?`Paying only the minimum, the interest comes to more than the oven itself.`:`Interest is charged each month on what's still owing.`};
   draw();bindChoice(el,"crc",v=>{p=v;draw()})}},
 {k:"Option 4",t:"The loan: rate or comparison rate?",
  art:()=>plateHero("renewal-table","Across a polished table, two people pass a folded loan document","The loan offer"),
  say:`Two lenders will lend me ${$0(PRICE)} over two years. Lender A shouts about the lower rate. Watch what the fees do.`,
  body:()=>`<div class="w-scroll"><table class="w-tbl cr-tbl"><thead><tr><th></th><th>Lender A</th><th>Lender B</th></tr></thead><tbody>
    <tr><th>Interest rate</th><td>${pc(LEND.A.rate)}</td><td>${pc(LEND.B.rate)}</td></tr>
    <tr><th>Establishment fee</th><td>${$0(LEND.A.est)}</td><td>${$0(LEND.B.est)}</td></tr>
    <tr><th>Monthly fee</th><td>${$0(LEND.A.fee)}</td><td>${$0(LEND.B.fee)}</td></tr>
    <tr class="tot"><th>Comparison rate*</th><td>${pc(CMP.A)}</td><td>${pc(CMP.B)}</td></tr></tbody></table></div>
   <div class="cr-rates" aria-hidden="true">${["A","B"].map((w,j)=>`<div class="cr-rg" data-w="${w}"><b>Lender ${w}</b>
     ${[["Interest rate",LEND[w].rate,"r"],["Comparison rate",CMP[w],"c"]].map(([l,v,c],i)=>`<div class="cr-rb ${c}"><span>${l}</span><div><i style="--w:${v/.14*100}%;--d:${.2+j*.25+i*.12}s"></i></div><em>${pc(v)}</em></div>`).join("")}</div>`).join("")}
    <p class="cr-axis"><span>0%</span><span>14%</span></p></div>
   <p class="cr-lab">Blake's ${$0(PRICE)} over ${TERM} months</p>${choice("crn","Which lender",[["A","Lender A"],["B","Lender B"]],"A")}<div id="cr-lnx"></div>
   ${inset("exchange-gallery","Two brokers lean over a gallery rail, reading a folder together","Read both numbers","The headline rate is what lenders advertise. The comparison rate is the one to compare.")}
   <div class="cr-key">The <b>comparison rate</b> includes the interest rate and most fees, so it's the better number for comparing loans. *Personal loan comparison rates are worked out on ${$0(30000)} over 5 years, so they're only exact for that example.</div>
   <details class="w-det"><summary>How the repayment is worked out</summary><p class="small">Repayment = P × r ÷ (1 − (1 + r)<sup>−n</sup>). For Lender B: P = ${$0(PRICE)}, r = ${pc(LEND.B.rate)} ÷ 12 = 1% a month, n = ${TERM}. That gives ${$2(L.B.p)} a month, and ${TERM} × ${$2(L.B.p)} = ${$2(L.B.repay)}.</p></details>`,
  bind(el){let w="A";const box=el.querySelector("#cr-lnx");
   box.innerHTML=mini([["Each month",$2(L.A.monthly),"","m"],["Interest",$2(L.A.interest),"","i"],["Fees",$0(L.A.fees),"","f"]])+mini([["Cost of credit",$2(L.A.cost),"neg","c"],["Total paid",$2(L.A.total),"","t"]])+`<p class="w-hint"></p>`;
   ["m","i","f","c","t"].forEach(k=>{const e=K(box,k);e._cur=parseFloat(e.textContent.replace(/[^0-9.]/g,""))});
   const draw=()=>{const x=L[w];roll(K(box,"m"),x.monthly,$2);roll(K(box,"i"),x.interest,$2);roll(K(box,"f"),x.fees,$0);roll(K(box,"c"),x.cost,$2);roll(K(box,"t"),x.total,$2);
    el.querySelectorAll(".cr-rg").forEach(g=>g.classList.toggle("on",g.dataset.w==w));
    box.querySelector(".w-hint").textContent=w=="A"?`The lower rate, but ${$0(x.fees)} of fees make it ${$2(L.A.total-L.B.total)} dearer than Lender B.`:`A higher rate and no fees: the cheaper loan, as its lower comparison rate said.`};
   draw();bindChoice(el,"crn",v=>{w=v;draw()})}},
 {k:"If a payment is missed",t:"What goes on the record",
  art:()=>plateHero("vault-door","A heavy round vault door opens onto rows of deposit boxes","Records are kept"),
  say:`A missed payment costs more than the late fee. Lenders report how you repay, and the next lender reads it.`,
  body:()=>`<p class="cr-lab">What if Blake…</p>${choice("crr","What happens to the repayments",[["ok","Pays on time"],["late","Misses one"],["def","Never catches up"]],"ok","cr-three")}
   <div class="cr-rep" aria-live="polite"><div class="cr-reph"><span>Credit report</span><b>Blake</b></div>
    <p class="cr-repl">Repayment history, last 12 months</p>
    <div class="cr-months" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--d:${.1+i*.05}s"></i>`).join("")}</div>
    <ul class="cr-rows"><li class="ok"><b>Repayments</b><span>On time every month</span></li></ul>
    <span class="cr-stamp" aria-hidden="true">Default</span></div>
   <ol class="cr-steps">
    <li><b>Late fee.</b> Charged straight away.</li>
    <li><b>Repayment history.</b> Each month shows on your credit report as paid on time or late. It stays for <b>2 years</b>.</li>
    <li><b>Default.</b> If a debt stays unpaid long enough, the lender can list a default. It stays for <b>5 years</b>, even after you pay it (it's then shown as paid).</li>
    <li><b>The next loan.</b> A lender reads your report and decides whether to lend, and at what rate.</li></ol>
   ${inset("reserve-drawer","Two clerks file papers in long wooden drawers","Who keeps the record","Credit reporting bodies hold your report. Lenders send them how you repay, and read it before they lend.")}
   ${inset("blake-report","Blake at his desk reading a letter","Blake reads his report","He checks his own credit report before he applies.",1)}
   ${inset("household-renewal","A woman reads a letter at her kitchen table","Check your own","You can check your own credit report for free every 3 months.")}
   <div class="cr-key">Struggling to pay? Ask the lender for hardship help early. A hardship arrangement doesn't lower your credit score.</div>`,
  bind(el){const rep=el.querySelector(".cr-rep"),ms=[...el.querySelectorAll(".cr-months i")],rows=el.querySelector(".cr-rows");
   const ROWS={late:`<li class="late cr-slide"><b>Late payment</b><span>Shown in repayment history for 2 years</span></li>`,
    def:`<li class="def cr-slide"><b>Default listed</b><span>Stays 5 years, even after it's paid (then shown as paid)</span></li>`};
   const draw=v=>{ms.forEach((m,i)=>{m.className=v=="late"&&i==8?"late":v=="def"&&i>=8?(i==8?"late":"miss"):""});
    rows.innerHTML=`<li class="${v=="ok"?"ok":"meh"}"><b>Repayments</b><span>${v=="ok"?"On time every month":v=="late"?"On time, bar one month":"Late, then stopped"}</span></li>`+(v!="ok"?ROWS.late:"")+(v=="def"?ROWS.def:"");
    if(v=="late")rows.children[1].style.animationDelay="0s";if(v=="def"){rows.children[1].style.animationDelay="0s";rows.children[2].style.animationDelay=".25s"}
    rep.classList.toggle("def",v=="def");if(v=="def")again(rep,"stamped");else rep.classList.remove("stamped");if(v=="late")again(rep,"cr-nudge")};
   bindChoice(el,"crr",draw)}},
 {k:"The lender's side",t:"What the lender must check",
  art:()=>plateHero("signature-tray","A stack of tied files beside a fountain pen and a blank sheet","The application"),
  say:`Before Lender B says yes, they have to check I can afford it. My record also sets the rate they offer me.`,
  body:()=>`<p class="cr-lab">Responsible lending: before lending, a lender must</p><ol class="cr-steps cr-tight cr-checks">
    <li>ask about your income, your expenses and what the credit is for,</li><li>check what you tell them (payslips, bank statements),</li><li>decide the loan is not unsuitable for you, and</li><li>give you a written copy of that assessment if you ask.</li></ol>
   ${inset("blake-lender","Blake across a desk from a loan officer","The application","Blake brings payslips and bank statements to Lender B.",1)}
   <p class="cr-lab">Blake's record</p>${choice("crh","Blake's credit record",[["clean","Clean record"],["def","A default listed"]],"clean")}
   <div class="cr-offer"><div class="cr-ratetag"><i></i><small>Lender B offers</small><b>${pc(LEND.B.rate)}</b><span>a year</span></div><p class="w-hint" aria-live="polite"></p></div>
   <div id="cr-histx"></div>
   ${inset("dealing-room","A lender on the telephone at a desk under a lamp","The rate comes back","A lender reads the report, then sets the rate, or says no.")}`,
  bind(el){let h="clean";const box=el.querySelector("#cr-histx"),tag=el.querySelector(".cr-ratetag");
   box.innerHTML=mini([["Rate offered",pc(LEND.B.rate),"","r"],["Each month",$2(L.B.monthly),"","m"],["Cost of credit",$2(L.B.cost),"neg","c"]]);
   K(box,"m")._cur=L.B.monthly;K(box,"c")._cur=L.B.cost;K(box,"r")._cur=LEND.B.rate;
   const draw=first=>{const bad=h=="def",x=bad?L.bad:L.B,r=bad?BAD:LEND.B.rate;
    roll(K(box,"r"),r,pc,600);roll(K(box,"m"),x.monthly,$2);roll(K(box,"c"),x.cost,$2);
    if(!first){again(tag,"flip");later(()=>{tag.querySelector("b").textContent=pc(r);tag.classList.toggle("bad",bad)},220)}
    el.querySelector(".cr-offer .w-hint").textContent=bad?`With a default on file Lender B charges ${pc(BAD)} (made up), and could say no. Same oven, ${$2(L.bad.cost-L.B.cost)} more.`:"A clean record gets Lender B's usual rate."};
   draw(1);bindChoice(el,"crh",v=>{h=v;draw()})}},
 {k:"The decision",t:"What the oven really costs",
  art:()=>plateHero("proof-glass","A magnifying glass over the edge of a printed page","Read the whole cost"),
  say:`Same ${$0(PRICE)} oven, very different totals. I'll pay with buy now pay later, from the takings each fortnight, so all four payments go through on time and Pronto keeps its cash buffer.`,
  body:()=>{const rows=[["Cash",PRICE,"Leaves only "+$0(CASH.left-PRICE)],["Buy now, pay later, on time",PRICE,"Free only if never late",1],["Card, paid in full",CC.full.total,"By the due date"],
    ["Loan, Lender B",L.B.total,"Over 2 years"],["Loan, Lender A",L.A.total,"Fees push it up"],["Card, minimum only",CC.min.total,yrs(CC.min.months)]];
   const top=Math.max(...rows.map(r=>r[1]));
   return`<div class="cr-legend" aria-hidden="true"><span class="s">Sticker price</span><span class="x">Credit adds</span></div>
    <ol class="cr-costs" aria-label="What each way of paying costs in total">${rows.map(([a,t,n,pick],i)=>`<li class="${pick?"pick":""}" style="--d:${.15+i*.12}s">
     <div class="cr-ct"><b>${a}</b><small>${n}</small></div><div class="cr-cv"><b>${$2(t)}</b><small class="${t>PRICE?"neg":""}">${t>PRICE?"+ "+$2(t-PRICE):"nothing added"}</small></div>
     <div class="cr-cb" aria-hidden="true"><i class="s" style="--w:${PRICE/top*100}%"></i><i class="x" style="--w:${(t-PRICE)/top*100}%"></i></div></li>`).join("")}</ol>
    <div class="cr-pick"><img src="art/staff/web/blake-hero.webp" alt="Blake" loading="lazy" decoding="async"><div><span class="w-kicker">Blake's pick</span><b>Buy now, pay later, every payment on time</b>
     <p>${$2(PRICE)} in total, paid from the takings each fortnight, and Pronto keeps its cash buffer.</p></div></div>
    ${inset("bread-scales","A grocer weighs bread on a balance scale","Weigh the whole cost","Two loaves can look the same until they're on the scale.")}
    <div class="cr-key">Compare the <b>total cost</b>, not the sticker price or the headline rate. The cheapest credit is the credit you can pay back on time.</div>`},
  bind(el){const p=el.querySelector(".cr-pick");later(()=>p&&p.classList.add("up"),1300)}},
 {k:"Check yourself",t:"Three questions",check:true,
  art:()=>photoHero("new-oven","Pronto's kitchen team around the new combi oven"),
  say:`The new oven's in. Three questions before you go.`}
];

const QS=[
 {q:"Blake's card has interest-free days. When does he pay no interest on the oven?",o:["If he pays at least the minimum repayment on time","For the first 50 days, whatever he pays","Only if he pays the whole balance by the due date","Never: credit cards always charge interest"],a:2,
  why:`Interest-free days only count if the full balance is paid by the due date. Paying the minimum keeps the account in good standing, but interest is charged on everything left.`},
 {q:`Lender A: ${pc(LEND.A.rate)} interest, comparison rate ${pc(CMP.A)}. Lender B: ${pc(LEND.B.rate)} interest, comparison rate ${pc(CMP.B)}. Which is likely to cost Blake less?`,o:["Lender A, because its interest rate is lower","Lender B, because its comparison rate is lower","They cost the same","You can't tell without the sticker price"],a:1,
  why:`The comparison rate includes the interest rate and most fees. Lender A's fees push its true cost above Lender B's: ${$2(L.A.total)} against ${$2(L.B.total)} on Blake's loan.`},
 {q:"A default is listed on someone's credit report. How long does it stay there?",o:["1 year","2 years","5 years","Until the debt is paid"],a:2,
  why:"Defaults stay on a credit report for 5 years, even after the debt is paid (it's then shown as paid). Repayment history (on time or late each month) stays for 2 years."}
];

/* ---------- saving and study XP ---------- */
const rec=()=>{const s=U.st;if(!s)return null;const m=s.m||(s.m={});return m.credit||(m.credit={ans:{},done:0,xp:0})};
const xpOn=()=>typeof StudyXP!="undefined"&&StudyXP&&typeof StudyXP.add=="function";
function xp(amt,why){if(!xpOn())return 0;try{const r=StudyXP.add("mise",amt,why);return r&&r.gained||0}catch(e){return 0}}
const save=()=>{try{U.save()}catch(e){}};

/* ---------- the screen ---------- */
let at=0,dir=0;
function page(){const v=V();
 v.innerHTML=`<div class="w-page cr-page">${U.head("#sam-learn","Lessons","Paying for the oven","Finance · Week 9 · Consumer credit")}<div class="pad">
  <div class="cr-prog" role="progressbar" aria-label="Tutorial progress" aria-valuemin="1" aria-valuemax="${CARDS.length}"><span class="cr-rail"><i></i></span>${CARDS.map((_,i)=>`<b data-i="${i}" style="left:${i/(CARDS.length-1)*100}%"></b>`).join("")}</div>
  <p class="cr-progl"><span></span><span></span></p>
  <article class="cr-card" id="cr-card" aria-live="polite"></article>
  <div class="cr-nav"><button class="w-btn ghost" id="cr-back" type="button">${U.ic("back")} Back</button><button class="w-btn" id="cr-next" type="button">Next ${U.ic("go")}</button></div>
  <p class="w-foot">Every price, rate and fee is a made-up game number. Real-world facts are from Moneysmart, ASIC and the OAIC.</p></div></div>`;
 v.querySelector("#cr-back").onclick=()=>go(at-1);v.querySelector("#cr-next").onclick=()=>go(at+1);
 swipe(v.querySelector("#cr-card"));draw()}
function go(i){if(i<0||i>=CARDS.length||i==at)return;dir=i>at?1:-1;at=i;draw();const c=V().querySelector("#cr-card");
 if(c){const y=Math.max(0,c.getBoundingClientRect().top+(window.scrollY||0)-70);if((window.scrollY||0)>y)window.scrollTo(0,y)}}
function draw(){const v=V(),C=CARDS[at],el=v.querySelector("#cr-card");if(!el)return;
 el.innerHTML=`${C.art()}<div class="cr-in"><span class="w-kicker cr-kick"><em>${at+1}</em> of ${CARDS.length} · ${C.k}</span><h2 class="cr-h">${C.t}</h2><span class="cr-rule" aria-hidden="true"></span>${blake(C.say)}<div class="cr-body">${C.check?check():C.body()}</div></div>`;
 el.classList.remove("cr-f","cr-b","cr-0");void el.offsetWidth;el.classList.add(dir>0?"cr-f":dir<0?"cr-b":"cr-0");
 fallbacks(el);el.querySelectorAll(".cr-zoom").forEach(b=>b.onclick=()=>zoom(b.dataset.zoom,b.dataset.cap,b));
 if(C.bind)C.bind(el);if(C.check)bindCheck(el);
 v.querySelectorAll(".cr-prog b").forEach((d,i)=>{d.className=i<at?"done":i==at?"on":""});
 const pr=v.querySelector(".cr-prog");pr.setAttribute("aria-valuenow",at+1);pr.querySelector(".cr-rail i").style.width=at/(CARDS.length-1)*100+"%";
 const pl=v.querySelectorAll(".cr-progl span");pl[0].textContent=C.k;pl[1].textContent=at<CARDS.length-1?"Next: "+CARDS[at+1].k:"Last card";
 v.querySelector("#cr-back").disabled=at==0;v.querySelector("#cr-next").style.visibility=at==CARDS.length-1?"hidden":"visible"}
/* a sideways swipe on the card turns it, unless it starts on a control or a scrolling table */
function swipe(el){if(!el)return;let x0=null,y0=0;
 el.addEventListener("touchstart",e=>{const t=e.touches&&e.touches[0];x0=t&&!e.target.closest(".cr-seg,.w-scroll,details")?t.clientX:null;y0=t?t.clientY:0},{passive:true});
 el.addEventListener("touchend",e=>{const t=e.changedTouches&&e.changedTouches[0];if(x0==null||!t)return;const dx=t.clientX-x0,dy=t.clientY-y0;x0=null;
  if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy))go(at+(dx<0?1:-1))},{passive:true})}
document.addEventListener("keydown",e=>{if(location.hash!=="#sam-learn-credit")return;if(e.key=="Escape"&&document.querySelector(".cr-box")){close();return}
 if(e.target&&e.target.closest&&e.target.closest("input,textarea,select,.cr-seg"))return;if(document.querySelector(".cr-box"))return;
 if(e.key=="ArrowRight")go(at+1);else if(e.key=="ArrowLeft")go(at-1)});
window.addEventListener("hashchange",()=>close());

/* ---------- the three questions ---------- */
function qsec(n,hit){const r=rec()||{ans:{}},Q=QS[n],a=r.ans[n];
 return`<section class="cr-q" data-n="${n}"><p class="w-q"><b>${n+1}.</b> ${esc(Q.q)}</p>${Q.o.map((t,i)=>`<button type="button" class="w-opt${a!=null?i==Q.a?" right":i==a?" wrong":"":""}${hit&&i==a?(a==Q.a?" cr-pulse":" cr-shake"):""}" data-i="${i}" ${a!=null?"disabled":""}>${esc(t)}</button>`).join("")}
  ${a!=null?`<p class="w-expl${hit?" cr-rise":""}"><b>${a==Q.a?"Right.":"Not quite."}</b> ${esc(Q.why)}</p>`:""}</section>`}
function check(){return QS.map((_,n)=>qsec(n)).join("")+`<div id="cr-end">${end()}</div>`}
function end(shine){const r=rec();if(!r||Object.keys(r.ans).length<QS.length)return"";const right=QS.filter((Q,n)=>r.ans[n]==Q.a).length;
 return`<section class="w-card w-take cr-end${shine?" cr-shine":""}"><img class="cr-sprig" src="${ART}cedent-wattle-sprig.webp" alt="" aria-hidden="true" loading="lazy">
  <h4>${right} of ${QS.length} right</h4><p>Credit's sticker price is the easy number. The total cost, the due date and your credit report are the ones that matter.</p>
  ${r.xp?`<p class="small">+${r.xp} study XP added to Margin.</p>`:""}
  <a class="w-btn full" href="${MARGIN}" target="_blank" rel="noopener">Week 9 notes in Margin: consumer credit</a>
  <a class="w-btn ghost full" href="#sam-learn">Back to the lessons</a>
  <button class="w-link cr-again" type="button" id="cr-again">Try the questions again</button>
  <p class="small mute">Need help with debt? Free financial counsellors: National Debt Helpline, 1800 007 007.</p></section>`}
function bindQ(el,sec){const r=rec();if(!r)return;const n=+sec.dataset.n,Q=QS[n];
 sec.querySelectorAll(".w-opt").forEach(b=>b.onclick=()=>{if(r.ans[n]!=null)return;const i=+b.dataset.i;r.ans[n]=i;
  if(i==Q.a){const k="q"+n;r.got=r.got||{};if(!r.got[k]){r.got[k]=1;r.xp=(r.xp||0)+xp(10,"Mise consumer credit tutorial")}}
  const fin=Object.keys(r.ans).length==QS.length;if(fin&&!r.done)r.done=Date.now();save();
  sec.outerHTML=qsec(n,1);const box=el.querySelector("#cr-end");if(box){box.innerHTML=end(fin);bindEnd(el)}
  const ns=el.querySelector(`.cr-q[data-n="${n}"]`);if(ns)bindQ(el,ns)})}
function bindEnd(el){const r=rec(),ag=el.querySelector("#cr-again");if(r&&ag)ag.onclick=()=>{r.ans={};save();el.querySelector(".cr-body").innerHTML=check();bindCheck(el)}}
function bindCheck(el){if(!rec())return;el.querySelectorAll(".cr-q").forEach(sec=>bindQ(el,sec));bindEnd(el)}

function route(h){if(h!=="sam-learn-credit")return false;at=0;dir=0;page();return true}
return{route,CARDS,QS,loan,comparison,card,pmt,L,CMP,CC}})();
