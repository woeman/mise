/* Mise — two quick games with Grok's writing (js/bank.js, built from text/grok-bank/rivals.md and complaints-2.md).
   Turf war (#sam-rivals): twice a week, from Tuesday and from Friday, one of eight rival restaurants makes a move on one of yours. Pick one of three
   replies. The one that hits the rival's weak spot wins (a made-up 3% more guests for a week, in MISE.mods), a safe one holds, and the petty one
   backfires (a small knock to reputation). What a reply costs goes to 400 Advertising and promotions. Ignoring a rival costs nothing.
   Complaints desk (#sam-desk): five silly complaints, one tap each: fix it, joke, or give them something. Read what the table wants. It never touches the
   books; the first good round of the day lifts staff morale a little.
   State: st.m.rv (rivals) and st.m.kb.desk (the desk), both made when first needed so old saves load. The look is Karen Battle's (.kx-*) plus css/rivals.css. */
const RIVALS=(()=>{
const U=SAMUI,M=MISE,V=()=>document.getElementById("view"),pic=(n,s="")=>`art/rivals/web/rival-${n}${s}.webp`;
const st=()=>M.ensure(U.st),venue=r=>r=="fine"?"Il Margine":"Pronto",first=g=>g.owner.split(",")[0];
const GO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const back=(h,l)=>`<a class="kx-back" href="${h}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>${l}</a>`;
// the writing uses straight quotes; the screens show curly ones
const txt=s=>esc(String(s).replace(/(^|[\s(])"/g,"$1“").replace(/"/g,"”").replace(/'/g,"’"));
// a seeded shuffle: the same key always gives the same order
const mix=(key,list)=>list.map((x,i)=>[SAM.rng(SAM.h32(key+"."+i))(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const ready=()=>typeof BANK!="undefined"&&BANK.rivals&&BANK.desk;
const ui=()=>V().querySelector(".kx-ui");
function frame(cls){V().innerHTML=`<div class="kx ${cls}"><div class="kx-art" aria-hidden="true"></div><div class="kx-ui"></div></div>`;return V().querySelector(".kx-art")}
function jolt(cls){const a=V().querySelector(".kx-art");a.classList.remove("shake","sting");void a.offsetWidth;a.classList.add(cls)}
// a fresh screen of words: back to the top, and the next button ready for a keyboard
function say(html){const u=ui();u.innerHTML=html;u.scrollTop=0}

/* ---------- the turf war ---------- */
// rounds run Tuesday to Thursday and Friday to Monday, Sydney time. The rivals take turns and each has three moves, so 24 rounds pass before a repeat
function round(now=Date.now()){const d=Date.parse(SAM.syd(now).ymd)/SAM.DAY-1,i=((d+3)%7+7)%7,n=Math.floor((d+3)/7)*2+(i>=3?1:0),B=BANK.rivals,g=B[n%B.length];
 return{n,g,mv:g.moves[Math.floor(n/B.length)%g.moves.length],next:i>=3?"Tuesday":"Friday"}}
const rvOf=s=>{const v=s.m.rv||(s.m.rv={});v.done=v.done||{};v.beat=v.beat||{};v.fx=v.fx||{};return v};
const beaten=s=>Object.keys(rvOf(s).beat).length;
// where the winning reply sits: evenly first, second and third over twelve rounds, in no obvious pattern
const order=n=>{const o=mix("rv"+n,["hold","backfire"]);o.splice(+"021102210120"[n%12],0,"win");return o};
const EFFECT={win:g=>`3% more guests at ${venue(g.after)} for a week`,hold:()=>"Honours even",backfire:g=>`A small knock to ${venue(g.after)}'s reputation`};
function answer(kind){const s=st(),v=rvOf(s),{n,g,mv}=round();if(v.done[n])return;const o=mv[kind];v.done[n]=kind;
 for(const k of Object.keys(v.done))if(+k<n-12)delete v.done[k];
 M.promo(s,g.after,o.cost,`answering ${g.name}: ${o.do.charAt(0).toLowerCase()+o.do.slice(1)}`);
 if(kind=="win"){v.beat[g.name]=(v.beat[g.name]||0)+1;v.fx[g.after]=SAM.syd(Date.now()+7*SAM.DAY).ymd}
 if(kind=="backfire")M.complaint(s,g.after,{money:0,rep:-1,morale:0},"");
 M.touch(s);U.save();war();jolt(kind=="backfire"?"sting":"shake")}
const street=s=>`<details class="kx-who rv-street"><summary>The street: ${beaten(s)} of ${BANK.rivals.length} seen off</summary><div>${BANK.rivals.map(g=>{const b=rvOf(s).beat[g.name];
 return`<figure class="${b?"beat":""}"><img src="${pic(g.photo,"-s")}" alt="" width="440" height="275" loading="lazy" decoding="async"><figcaption><b>${txt(g.name)}</b><span>${b?`Seen off${b>1?` ${b} times`:""}`:`After ${venue(g.after)}`}</span></figcaption></figure>`}).join("")}</div>
 <p>A new move every Tuesday and Friday. Ignoring one costs nothing. Every effect is a made-up game number.</p></details>`;
function war(){const s=st(),v=rvOf(s),{n,g,mv,next}=round(),k=v.done[n],art=frame("rv");
 art.innerHTML=`<div class="kx-pic epic"><img src="${pic(g.photo)}" alt=""></div>`;
 const top=`<div class="kx-top">${back("#sam-cams","Cameras")}<span class="kx-score">${beaten(s)} of ${BANK.rivals.length} seen off</span></div><div class="kx-grow"></div>`;
 if(!k){say(`${top}<div class="kx-foot"><p class="kx-kick">${txt(g.owner)}</p><h1 class="kx-name">${txt(g.name)}</h1><p class="kx-blurb">${txt(mv.says)}</p>
  <p class="rv-weak"><b>Weak spot</b> ${txt(g.weak)}</p>
  <div class="rv-opts">${order(n).map(x=>`<button class="kx-move" data-k="${x}"><b>${txt(mv[x].do)}</b><span>${mv[x].cost?U.m0(mv[x].cost):"Free"}</span></button>`).join("")}</div>${street(s)}</div>`);
  ui().querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>answer(b.dataset.k));return}
 const o=mv[k],all=beaten(s)==BANK.rivals.length;
 say(`${top}<div class="kx-foot" aria-live="polite"><p class="kx-kick">${txt(g.name)}</p><h1 class="kx-name">${k=="win"?"You win":k=="hold"?"A draw":"That backfired"}</h1><p class="kx-blurb">${txt(o.then)}</p>
  ${k=="win"?`<p class="kx-blurb rv-q">${txt(first(g))}: <q>${txt(g.concedes)}</q></p>`:""}
  <p class="rv-weak"><b>${EFFECT[k](g)}</b>${o.cost?` Cost ${U.m0(o.cost)}`:""}</p>
  <a class="kx-go" href="#sam-cams">Back to work${GO}</a><p class="rv-next">${all?"You've seen off the whole street. They'll be back. ":""}The next move comes on ${next}.</p>${street(s)}</div>`)}

/* the card on the cameras screen, only while there's a move to answer; and two tiles for the More tab */
function card(s){if(!ready())return"";const{n,g,mv}=round();if(rvOf(s).done[n])return"";
 return`<a class="w-card rv-card" href="#sam-rivals"><img src="${pic(g.photo,"-s")}" alt="" width="440" height="275" decoding="async"><span class="w-kicker">A rival is after ${venue(g.after)}</span><b>${txt(g.name)}</b><span class="rv-says">${txt(mv.says)}</span><span class="w-btn">Answer ${txt(first(g))}</span></a>`}
function tiles(s){if(!ready())return"";const{n,g}=round(),d=(s.m.kb||{}).desk;
 return`<div class="w-modes rv-tiles"><a class="w-mode rv-tile" href="#sam-rivals"><img src="${pic(g.photo,"-s")}" alt="" width="440" height="275" decoding="async"><b>Turf war</b><span>${rvOf(s).done[n]?`${beaten(s)} of ${BANK.rivals.length} rivals seen off`:"A rival has made a move"}</span></a>
 <a class="w-mode rv-tile" href="#sam-desk"><img src="${EPIC.src("bill")}" alt="" loading="lazy" decoding="async"><b>Complaints desk</b><span>${d&&d.best?`Best ${"★".repeat(d.best)}`:"Five silly ones, one minute"}</span></a></div>`}

/* ---------- the complaints desk ---------- */
const TAG={fix:"Fix it",joke:"Joke",treat:"On the house"},TYPE={regular:"A regular",date:"A first date",family:"A family",func:"A function table",frugal:"A frugal table"};
// how a table takes the wrong kind of reply: [what you did][what they wanted]
const MISS={fix:{joke:"Sorted, very politely. They were hoping for a laugh.",treat:"Sorted. They were hoping for something free."},
 joke:{fix:"Nobody laughs. They'd just like it fixed.",treat:"A small smile. They were hoping for something free."},
 treat:{fix:"They enjoy it. The problem is still there.",joke:"Very kind. They only wanted a laugh."}};
const VERDICT=["Let's say the computer was down.","I've hidden the comment cards.","Nobody cried. I'll take it.","Solid. I only winced once.","Lovely work. Two of them hugged me.","Perfect. I'm framing the comment cards."];
let run=null;
const deskOf=s=>{const k=s.m.kb||(s.m.kb={cp:{},won:0,lost:0});return k.desk||(k.desk={n:0,best:0,day:""})};
// every complaint comes round once before any repeats; the order changes each time through the thirty
function deal(s){const D=BANK.desk,n=deskOf(s).n,lap=Math.floor(n*5/D.length),L=mix("dk"+lap,D);
 const at=n*5%D.length;return L.slice(at,at+5)}
function desk(){run={list:deal(st()),i:0,pts:0};EPIC.paint(frame("rv dk").appendChild(Object.assign(document.createElement("div"),{className:"kx-pic"})),"bill");ask()}
const pips=()=>`<span class="dk-pips" role="img" aria-label="Complaint ${Math.min(run.i+1,5)} of 5">${run.list.map((_,i)=>`<i class="${i<run.i?"on":i==run.i?"now":""}"></i>`).join("")}</span>`;
function ask(){const c=run.list[run.i],n=deskOf(st()).n*5+run.i;
 const ks=mix("do"+n,["fix","joke","treat"]);
 say(`<div class="kx-top">${back("#sam-more","More")}${pips()}</div><div class="kx-grow"></div><div class="kx-foot"><div class="dk-who">${U.dinerFace(n)}<p class="kx-kick">${TYPE[c.type]}</p></div>
  <h1 class="kx-name dk-says">“${txt(c.says)}”</h1><div class="rv-opts">${ks.map(k=>`<button class="kx-move" data-k="${k}"><span class="kx-tree">${TAG[k]}</span><b>${txt(c[k])}</b></button>`).join("")}</div></div>`);
 ui().querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>reply(b.dataset.k))}
function reply(k){const c=run.list[run.i],hit=k==c.best,p=hit?2:k=="joke"?0:1;run.pts+=p;run.i++;const end=run.i==run.list.length;
 say(`<div class="kx-top">${back("#sam-more","More")}${pips()}</div><div class="kx-grow"></div><div class="kx-foot" aria-live="polite"><p class="kx-kick">${txt(c[k])}</p><h1 class="kx-name">${hit?"They love it":p?"Fair enough":"Oh dear"}</h1>
  <p class="kx-blurb">${txt(hit?c.then:MISS[k][c.best])}</p><button class="kx-go" id="dkNext">${end?"How did I do?":"Next table"}${GO}</button></div>`);
 ui().querySelector("#dkNext").onclick=end?done:ask;if(!p)jolt("shake")}
function done(){const s=st(),d=deskOf(s),stars=Math.floor(run.pts/2),today=SAM.syd(Date.now()).ymd,r=s.m.venue;let note="";
 d.n++;d.best=Math.max(d.best,stars);
 if(stars>=4&&d.day!==today){d.day=today;M.complaint(s,r,{money:0,rep:0,morale:1},"");note=`Staff morale is up a little at ${venue(r)}.`}
 M.touch(s);U.save();
 say(`<div class="kx-top">${back("#sam-more","More")}</div><div class="kx-grow"></div><div class="kx-foot" aria-live="polite"><p class="dk-stars" role="img" aria-label="${stars} out of 5 stars">${"★".repeat(stars)}<i>${"★".repeat(5-stars)}</i></p>
  <div class="dk-who">${U.samFace(stars>=3?"happy":"worry")}<h1 class="kx-name dk-says">“${VERDICT[stars]}”</h1></div>${note?`<p class="kx-blurb">${note}</p>`:""}
  <button class="kx-go" id="dkAgain">Five more${GO}</button></div>`);
 ui().querySelector("#dkAgain").onclick=desk}

function route(h){if(h!="sam-rivals"&&h!="sam-desk")return false;
 if(!ready()){V().innerHTML=`<div class="w-page">${U.head("#sam-more","More","Rivals","")}<div class="pad"><p class="small">The writing didn't load. Refresh to try again.</p></div></div>`;return true}
 h=="sam-rivals"?war():desk();return true}
return{route,card,tiles,round,answer,order}})();
