/* Mise — Paying for the oven (#sam-learn-credit): a short consumer credit tutorial for WUCB105 week 9, led by Blake.
   Pronto's combi oven dies and Blake weighs four ways to pay for a new one: cash from the takings, buy now pay later,
   the credit card and a loan (interest rate against comparison rate). Then what a missed payment does to a credit report,
   what a lender must check (responsible lending), the total cost of each option, and a three-question check.
   Nine cards, one idea each, phone-first. Every price, rate and fee is a made-up round number; the loan repayments use the
   standard amortisation formula and every total is worked out here, in code, so the cards always add up.
   Real-world facts on the cards come from Moneysmart, ASIC, the OAIC and Treasury (checked 12 Dec 2026).
   Pictures: Mise's own photographs, Blake's portrait, and six engraved plates from The Cedent's stock bank (woeman/oddly-enough).
   Three picture slots (blake-oven, showroom, new-oven) load art/tutorials/credit/<name>.webp when ChatGPT's pictures are
   added (docs/credit-tutorial-art.md) and show an existing photo until then.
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

/* ---------- pictures ---------- */
/* a slot tries ChatGPT's picture first and falls back to an existing one, so a card never shows a broken image */
const slot=(name,fb,alt)=>`<figure class="cr-fig cr-photo"><img src="${ART+name}.webp" data-fb="${fb}" alt="${esc(alt)}" decoding="async"></figure>`;
const photo=(src,alt)=>`<figure class="cr-fig cr-photo"><img src="${src}" alt="${esc(alt)}" decoding="async"></figure>`;
const plate=(name,alt,cap)=>`<figure class="cr-fig cr-plate"><img src="${ART}cedent-${name}.webp" alt="${esc(alt)}" decoding="async"><figcaption>${cap}</figcaption></figure>`;
function fallbacks(el){el.querySelectorAll("img[data-fb]").forEach(i=>{const go=()=>{const f=i.dataset.fb;if(f){i.dataset.fb="";i.classList.add("cr-fb");i.src=f}};
 i.addEventListener("error",go);if(i.complete&&i.naturalWidth===0)go()})}
const blake=say=>`<div class="w-samrow cr-say">${U.samFace("happy","samsm")}<div class="w-bubble">${say}</div></div>`;
const mini=cells=>`<div class="w-mini${cells.length==2?" cr-two":""}">${cells.map(([k,v,cls])=>`<div><span>${k}</span><b class="${cls||""}">${v}</b></div>`).join("")}</div>`;

/* ---------- the cards ---------- */
const CARDS=[
 {k:"The problem",t:"The oven has died",
  art:()=>slot("blake-oven","art/title-concepts/web/open-kitchen.jpg","Blake in Pronto's kitchen beside the broken combi oven"),
  say:`Pronto's combi oven gave up halfway through Saturday service. A new one costs <b>${$0(PRICE)}</b>. I can pay for it four ways, and they don't all cost ${$0(PRICE)}.`,
  body:()=>`<ol class="cr-ways"><li><b>Cash</b> from the week's takings</li><li><b>Buy now, pay later</b>: four instalments</li><li><b>The credit card</b></li><li><b>A loan</b> over two years</li></ol>
   <div class="cr-key"><b>Sticker price</b> is what the oven costs. <b>Total cost of credit</b> is everything borrowing adds on top: interest and fees. What you really pay is the two together.</div>
   <p class="cr-note">Honest note: a real restaurant would usually use business finance. The rules in this tutorial (comparison rates, credit reports, responsible lending) are the consumer credit rules for borrowing as a person. Every price, rate and fee here is made up.</p>`},
 {k:"Option 1",t:"Pay cash from the takings",
  art:()=>plate("cafe-till","A cafe owner counts the till after closing, chairs up on the tables behind her","Counting the till"),
  say:`Cash is the cheapest way on paper. No interest, no fees. The catch is what's left in the bank afterwards.`,
  body:()=>`<p>After Monday's wages, suppliers and rent, last week left Pronto <b>${$0(CASH.left)}</b>. Paying for the oven leaves ${$0(CASH.left-PRICE)} for a bad week.</p>
   ${mini([["Sticker price",$0(PRICE)],["Cost of credit","$0"],["Left in the bank",$0(CASH.left-PRICE)]])}
   <div class="cr-key">No borrowing means no cost of credit. But with no buffer left, the next surprise bill is a problem.</div>`},
 {k:"Option 2",t:"Buy now, pay later",
  art:()=>slot("showroom","art/title-concepts/web/the-pass.jpg","A commercial kitchen equipment showroom with a new combi oven on display"),
  say:`The supplier offers ${BNPL.n} payments of ${$0(BNPL.each)}, one a fortnight, no interest. It's free, as long as every payment goes through on time.`,
  body:()=>`<p class="cr-lab">Late payments</p><div id="cr-late"></div><div id="cr-latex"></div>
   <div class="cr-key">In Australia, buy now pay later has been regulated as credit since 10 June 2025. Providers need a credit licence and must check you can afford it. Late payments can be reported to credit reporting bodies.</div>`,
  bind(el){let k=0;const draw=()=>{el.querySelector("#cr-late").innerHTML=U.seg("crl",[0,1,2,3,4].map(x=>[x,String(x)]),k);U.bindSeg(el,"crl",v=>{k=+v;draw()});
    el.querySelector("#cr-latex").innerHTML=mini([["Instalments",`${BNPL.n} × ${$0(BNPL.each)}`],["Late fees",$0(k*BNPL.late),k?"neg":""],["Total paid",$0(PRICE+k*BNPL.late)]])+
     `<p class="w-hint">${k?`Each missed payment adds a ${$0(BNPL.late)} late fee (made up) and can go on Blake's credit report.`:"Every payment on time: the oven costs exactly the sticker price."}</p>`};draw()}},
 {k:"Option 3",t:"The credit card",
  art:()=>plate("budget-envelopes","Hands sort coins into envelopes on a kitchen table","Making the payments"),
  say:`The card gives up to ${CARD.days} interest-free days. That only counts if I pay the <b>whole balance</b> by the due date. Pay less and interest starts at ${CARD.rate*100}% a year.`,
  body:()=>`<p class="cr-lab">How Blake pays the ${$0(PRICE)} off</p><div id="cr-cc"></div><div id="cr-ccx"></div>
   <div class="cr-key">The <b>minimum repayment</b> (here ${CARD.minPct*100}% of the balance or ${$0(CARD.minFloor)}, whichever is more) keeps the account in good standing. It doesn't get you out of debt. Real card rates average over 18% a year (Moneysmart).</div>`,
  bind(el){let p="full";const draw=()=>{el.querySelector("#cr-cc").innerHTML=U.seg("crc",[["full","In full"],["600","$600 a month"],["300","$300 a month"],["min","Minimum"]],p);U.bindSeg(el,"crc",v=>{p=v;draw()});
    const x=CC[p];el.querySelector("#cr-ccx").innerHTML=mini([["Paid off in",p=="full"?"Due date":yrs(x.months)],["Interest",$2(x.interest),x.interest?"neg":""],["Total paid",$2(x.total)]])+
     `<p class="w-hint">${p=="full"?"Paid in full by the due date: no interest at all.":p=="min"?`Paying only the minimum, the interest comes to more than the oven itself.`:`Interest is charged each month on what's still owing.`}</p>`};draw()}},
 {k:"Option 4",t:"The loan: rate or comparison rate?",
  art:()=>plate("renewal-table","Across a polished table, two people pass a folded loan document","The loan offer"),
  say:`Two lenders will lend me ${$0(PRICE)} over two years. Lender A shouts about the lower rate. Watch what the fees do.`,
  body:()=>`<div class="w-scroll"><table class="w-tbl cr-tbl"><thead><tr><th></th><th>Lender A</th><th>Lender B</th></tr></thead><tbody>
    <tr><th>Interest rate</th><td>${pc(LEND.A.rate)}</td><td>${pc(LEND.B.rate)}</td></tr>
    <tr><th>Establishment fee</th><td>${$0(LEND.A.est)}</td><td>${$0(LEND.B.est)}</td></tr>
    <tr><th>Monthly fee</th><td>${$0(LEND.A.fee)}</td><td>${$0(LEND.B.fee)}</td></tr>
    <tr class="tot"><th>Comparison rate*</th><td>${pc(CMP.A)}</td><td>${pc(CMP.B)}</td></tr></tbody></table></div>
   <p class="cr-lab">Blake's ${$0(PRICE)} over ${TERM} months</p><div id="cr-ln"></div><div id="cr-lnx"></div>
   <div class="cr-key">The <b>comparison rate</b> includes the interest rate and most fees, so it's the better number for comparing loans. *Personal loan comparison rates are worked out on ${$0(30000)} over 5 years, so they're only exact for that example.</div>
   <details class="w-det"><summary>How the repayment is worked out</summary><p class="small">Repayment = P × r ÷ (1 − (1 + r)<sup>−n</sup>). For Lender B: P = ${$0(PRICE)}, r = ${pc(LEND.B.rate)} ÷ 12 = 1% a month, n = ${TERM}. That gives ${$2(L.B.p)} a month, and ${TERM} × ${$2(L.B.p)} = ${$2(L.B.repay)}.</p></details>`,
  bind(el){let w="A";const draw=()=>{el.querySelector("#cr-ln").innerHTML=U.seg("crn",[["A","Lender A"],["B","Lender B"]],w);U.bindSeg(el,"crn",v=>{w=v;draw()});
    const x=L[w];el.querySelector("#cr-lnx").innerHTML=mini([["Each month",$2(x.monthly)],["Interest",$2(x.interest)],["Fees",$0(x.fees)]])+
     mini([["Cost of credit",$2(x.cost),"neg"],["Total paid",$2(x.total)]])+
     `<p class="w-hint">${w=="A"?`The lower rate, but ${$0(x.fees)} of fees make it ${$2(L.A.total-L.B.total)} dearer than Lender B.`:`A higher rate and no fees: the cheaper loan, as its lower comparison rate said.`}</p>`};draw()}},
 {k:"If a payment is missed",t:"What goes on the record",
  art:()=>plate("vault-door","A heavy round vault door opens onto rows of deposit boxes","Records are kept"),
  say:`A missed payment costs more than the late fee. Lenders report how you repay, and the next lender reads it.`,
  body:()=>`<ol class="cr-steps">
    <li><b>Late fee.</b> Charged straight away.</li>
    <li><b>Repayment history.</b> Each month shows on your credit report as paid on time or late. It stays for <b>2 years</b>.</li>
    <li><b>Default.</b> If a debt stays unpaid long enough, the lender can list a default. It stays for <b>5 years</b>, even after you pay.</li>
    <li><b>The next loan.</b> A lender reads your report and decides whether to lend, and at what rate.</li></ol>
   <div class="cr-key">Struggling to pay? Ask the lender for hardship help early. A hardship arrangement doesn't lower your credit score. You can check your own credit report for free every 3 months.</div>`},
 {k:"The lender's side",t:"What the lender must check",
  art:()=>plate("signature-tray","A stack of tied files beside a fountain pen and a blank sheet","The application"),
  say:`Before Lender B says yes, they have to check I can afford it. My record also sets the rate they offer me.`,
  body:()=>`<p class="cr-lab">Responsible lending: before lending, a lender must</p><ol class="cr-steps cr-tight">
    <li>ask about your income, your expenses and what the credit is for,</li><li>check what you tell them (payslips, bank statements),</li><li>decide the loan is not unsuitable for you, and</li><li>give you a written copy of that assessment if you ask.</li></ol>
   <p class="cr-lab">Blake's record</p><div id="cr-hist"></div><div id="cr-histx"></div>`,
  bind(el){let h="clean";const draw=()=>{el.querySelector("#cr-hist").innerHTML=U.seg("crh",[["clean","Clean record"],["def","A default listed"]],h);U.bindSeg(el,"crh",v=>{h=v;draw()});
    const x=h=="clean"?L.B:L.bad;el.querySelector("#cr-histx").innerHTML=mini([["Rate offered",pc(h=="clean"?LEND.B.rate:BAD)],["Each month",$2(x.monthly)],["Cost of credit",$2(x.cost),"neg"]])+
     `<p class="w-hint">${h=="clean"?"A clean record gets Lender B's usual rate.":`With a default on file Lender B charges ${pc(BAD)} (made up), and could say no. Same oven, ${$2(L.bad.cost-L.B.cost)} more.`}</p>`};draw()}},
 {k:"The decision",t:"What the oven really costs",
  art:()=>plate("proof-glass","A magnifying glass over the edge of a printed page","Read the whole cost"),
  say:`Same ${$0(PRICE)} oven, very different totals. I'll pay with buy now pay later, from the takings each fortnight, so all four payments go through on time and Pronto keeps its cash buffer.`,
  body:()=>{const rows=[["Cash",PRICE,"Leaves only "+$0(CASH.left-PRICE)],["Buy now, pay later, on time",PRICE,"Free only if never late"],["Card, paid in full",CC.full.total,"By the due date"],
    ["Loan, Lender B",L.B.total,"Over 2 years"],["Loan, Lender A",L.A.total,"Fees push it up"],["Card, minimum only",CC.min.total,yrs(CC.min.months)]];
   return`<div class="w-scroll"><table class="w-tbl cr-tbl cr-cost"><thead><tr><th>How Blake pays</th><th>Total</th><th>Credit adds</th></tr></thead><tbody>
    ${rows.map(([a,t,n])=>`<tr><th>${a}<small>${n}</small></th><td>${$2(t)}</td><td class="${t>PRICE?"neg":""}">${$2(t-PRICE)}</td></tr>`).join("")}</tbody></table></div>
   <div class="cr-key">Compare the <b>total cost</b>, not the sticker price or the headline rate. The cheapest credit is the credit you can pay back on time.</div>`}},
 {k:"Check yourself",t:"Three questions",check:true,
  art:()=>slot("new-oven","art/away/web/away-great.webp","Pronto's kitchen team around the new combi oven"),
  say:`The new oven's in. Three questions before you go.`}
];

const QS=[
 {q:"Blake's card has interest-free days. When does he pay no interest on the oven?",o:["If he pays at least the minimum repayment on time","For the first 50 days, whatever he pays","Only if he pays the whole balance by the due date","Never: credit cards always charge interest"],a:2,
  why:`Interest-free days only count if the full balance is paid by the due date. Paying the minimum keeps the account in good standing, but interest is charged on everything left.`},
 {q:`Lender A: ${pc(LEND.A.rate)} interest, comparison rate ${pc(CMP.A)}. Lender B: ${pc(LEND.B.rate)} interest, comparison rate ${pc(CMP.B)}. Which is likely to cost Blake less?`,o:["Lender A, because its interest rate is lower","Lender B, because its comparison rate is lower","They cost the same","You can't tell without the sticker price"],a:1,
  why:`The comparison rate includes the interest rate and most fees. Lender A's fees push its true cost above Lender B's: ${$2(L.A.total)} against ${$2(L.B.total)} on Blake's loan.`},
 {q:"A default is listed on someone's credit report. How long does it stay there?",o:["1 year","2 years","5 years","Until the debt is paid"],a:2,
  why:"Defaults stay on a credit report for 5 years, even after the debt is paid. Repayment history (on time or late each month) stays for 2 years."}
];

/* ---------- saving and study XP ---------- */
const rec=()=>{const s=U.st;if(!s)return null;const m=s.m||(s.m={});return m.credit||(m.credit={ans:{},done:0,xp:0})};
const xpOn=()=>typeof StudyXP!="undefined"&&StudyXP&&typeof StudyXP.add=="function";
function xp(amt,why){if(!xpOn())return 0;try{const r=StudyXP.add("mise",amt,why);return r&&r.gained||0}catch(e){return 0}}
const save=()=>{try{U.save()}catch(e){}};

/* ---------- the screen ---------- */
let at=0;
function page(){const v=V();
 v.innerHTML=`<div class="w-page cr-page">${U.head("#sam-learn","Lessons","Paying for the oven","Finance · Week 9 · Consumer credit")}<div class="pad">
  <div class="cr-prog" role="progressbar" aria-label="Tutorial progress" aria-valuemin="1" aria-valuemax="${CARDS.length}">${CARDS.map((_,i)=>`<i data-i="${i}"></i>`).join("")}</div>
  <article class="cr-card" id="cr-card" aria-live="polite"></article>
  <div class="cr-nav"><button class="w-btn ghost" id="cr-back" type="button">${U.ic("back")} Back</button><button class="w-btn" id="cr-next" type="button">Next ${U.ic("go")}</button></div>
  <p class="w-foot">Every price, rate and fee is a made-up game number. Real-world facts are from Moneysmart, ASIC and the OAIC.</p></div></div>`;
 v.querySelector("#cr-back").onclick=()=>go(at-1);v.querySelector("#cr-next").onclick=()=>go(at+1);
 draw()}
function go(i){if(i<0||i>=CARDS.length)return;at=i;draw();const c=V().querySelector("#cr-card");window.scrollTo(0,c?Math.max(0,c.getBoundingClientRect().top+window.scrollY-12):0)}
function draw(){const v=V(),C=CARDS[at],el=v.querySelector("#cr-card");if(!el)return;
 el.innerHTML=`${C.art()}<div class="cr-in"><span class="w-kicker">${at+1} of ${CARDS.length} · ${C.k}</span><h2 class="cr-h">${C.t}</h2>${blake(C.say)}<div class="cr-body">${C.check?check():C.body()}</div></div>`;
 fallbacks(el);if(C.bind)C.bind(el);if(C.check)bindCheck(el);
 v.querySelectorAll(".cr-prog i").forEach((d,i)=>{d.className=i<at?"done":i==at?"on":""});
 const pr=v.querySelector(".cr-prog");pr.setAttribute("aria-valuenow",at+1);
 v.querySelector("#cr-back").disabled=at==0;v.querySelector("#cr-next").style.visibility=at==CARDS.length-1?"hidden":"visible"}

function check(){const r=rec()||{ans:{}};
 return QS.map((Q,n)=>{const a=r.ans[n];const o=Q.o.map((t,i)=>[t,i]);
  return`<section class="cr-q" data-n="${n}"><p class="w-q"><b>${n+1}.</b> ${esc(Q.q)}</p>${o.map(([t,i])=>`<button class="w-opt${a!=null?i==Q.a?" right":i==a?" wrong":"":""}" data-i="${i}" ${a!=null?"disabled":""}>${esc(t)}</button>`).join("")}
   ${a!=null?`<p class="w-expl"><b>${a==Q.a?"Right.":"Not quite."}</b> ${esc(Q.why)}</p>`:""}</section>`}).join("")+`<div id="cr-end">${end()}</div>`}
function end(){const r=rec();if(!r||Object.keys(r.ans).length<QS.length)return"";const right=QS.filter((Q,n)=>r.ans[n]==Q.a).length;
 return`<section class="w-card w-take cr-end"><h4>${right} of ${QS.length} right</h4><p>Credit's sticker price is the easy number. The total cost, the due date and your credit report are the ones that matter.</p>
  ${r.xp?`<p class="small">+${r.xp} study XP added to Margin.</p>`:""}
  <a class="w-btn full" href="${MARGIN}" target="_blank" rel="noopener">Week 9 notes in Margin: consumer credit</a>
  <a class="w-btn ghost full" href="#sam-learn">Back to the lessons</a>
  <button class="w-link cr-again" type="button" id="cr-again">Try the questions again</button>
  <p class="small mute">Need help with debt? Free financial counsellors: National Debt Helpline, 1800 007 007.</p></section>`}
function bindCheck(el){const r=rec();if(!r)return;
 el.querySelectorAll(".cr-q").forEach(sec=>{const n=+sec.dataset.n,Q=QS[n];sec.querySelectorAll(".w-opt").forEach(b=>b.onclick=()=>{if(r.ans[n]!=null)return;const i=+b.dataset.i;r.ans[n]=i;
   if(i==Q.a){const k="q"+n;r.got=r.got||{};if(!r.got[k]){r.got[k]=1;r.xp=(r.xp||0)+xp(10,"Mise consumer credit tutorial")}}
   if(Object.keys(r.ans).length==QS.length&&!r.done)r.done=Date.now();save();draw()})});
 const ag=el.querySelector("#cr-again");if(ag)ag.onclick=()=>{r.ans={};save();draw()}}

function route(h){if(h!=="sam-learn-credit")return false;at=0;page();return true}
return{route,CARDS,QS,loan,comparison,card,pmt,L,CMP,CC}})();
