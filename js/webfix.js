/* Mise — Weekly website challenge (#sam-web): an optional, small HTML task on the restaurants' own website, new every Monday (Sydney time).
   Four tasks take turns: opening hours, the menu board, bookings and links, and this week's specials. Each one starts from a
   messy page built from the game's real data (opening days, menu, current prices) and is checked line by line as you type.
   The checks read the HTML with DOMParser, which never runs scripts or loads anything. The preview is a sandboxed iframe with
   no scripts, a Content-Security-Policy that blocks every request, and all links and picture sources stripped out first.
   Below it, a books question reads last week's Monday summary.
   A finished page lifts that restaurant's demand by 1% (up to 4%, a made-up game number) through st.m.web.done in MISE.mods.
   If Margin's study XP is on the page (StudyXP from margin/js/xp.js), finishing the week adds 30 XP, and a right books answer 10 more.
   StudyXP caps all game XP at a tenth of what the player earns studying in Margin. */
const WEBFIX=(()=>{
const U=SAMUI,M=MISE,V=()=>document.getElementById("view");
const st=()=>M.ensure(U.st);
const web=s=>{const w=s.m.web||(s.m.web={done:{fine:[],pizza:[]},wk:null,rid:"pizza"});if(!w.done)w.done={fine:[],pizza:[]};return w};
const PHONE={fine:"(02) 5550 1830",pizza:"(02) 5550 4417"},MAIL={fine:"bookings@ilmargine.example",pizza:"ciao@trattoriapronto.example"};
const digits=s=>String(s).replace(/\D/g,"");
const money=p=>Number.isInteger(+p)?String(+p):(+p).toFixed(2);
const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const hr=h=>h==12?"12 pm":h>12?`${h-12} pm`:`${h} am`;

/* the Monday that starts this week in Sydney, and a running week number for the rotation */
function weekKey(){const p=SAM.syd(Date.now()),d=new Date(p.ymd+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-(p.dow+6)%7);return d.toISOString().slice(0,10)}
const weekNo=k=>Math.floor(Date.parse(k+"T00:00:00Z")/6048e5);
const nice=k=>{const d=new Date(k+"T00:00:00Z");return d.getUTCDate()+" "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()]};

/* the venue's real details, from the engine and the menu */
function venue(s,rid){const c=SAM.REST[rid],open=c.days.map(d=>(d+6)%7);
 const items=M.MENU[rid].filter(d=>d.course=="ent"||d.course=="main"),top=[...items].sort((a,b)=>b.share-a.share).slice(0,5),
  dishes=items.filter(d=>top.includes(d)).map(d=>({name:d.name,price:money(M.priceOf(s,rid,d))}));
 const sig=M.MENU[rid].filter(d=>d.sig&&d.course!="des"),sp=(sig.length>=2?sig:top).slice(0,2).map(d=>({name:d.name,price:money(M.priceOf(s,rid,d))}));
 return{rid,name:c.name,short:rid=="fine"?"Il Margine":"Pronto",phone:PHONE[rid],mail:MAIL[rid],open,from:hr(c.from),to:hr(c.to),dishes,specials:sp,
  closed:DAYS.filter((d,i)=>!open.includes(i))}}

/* each check: [label, test(doc, venue), hint] */
const txt=e=>(e&&e.textContent||"").replace(/\s+/g," ").trim();
const has=(doc,q)=>doc.querySelector(q)!=null;
const CH=[
 {id:"hours",title:"Opening hours",brief:v=>`Guests keep ringing to ask when ${v.short} is open. The home page says it in one cramped line. Tidy it up so people (and Google) can read it at a glance.`,
  start:v=>`<center><font size="6">welcome to ${v.name.toLowerCase()}!!!</font></center>
<p>open ${v.open.length==6?"tue-sun":"most days"} ${v.from.replace(" ","")}-${v.to.replace(" ","")}. closed ${v.closed.map(d=>d.toLowerCase()+"s").join(", ")||"never"}</p>
<p>call us on ${v.phone}</p>
<img src="dining-room.jpg">`,
  checks:[
   ["One main heading with the restaurant's name",(d,v)=>d.querySelectorAll("h1").length==1&&txt(d.querySelector("h1")).toLowerCase().includes(v.name.toLowerCase()),v=>`Put <h1>${v.name}</h1> at the top. Use one <h1> on a page.`],
   ["Opening hours as a list, one line for each day",(d,v)=>[...d.querySelectorAll("ul,ol")].some(l=>l.querySelectorAll(":scope>li").length==7),()=>"Use <ul> with seven <li> lines, Monday to Sunday."],
   ["Each day says its hours, and closed days say Closed",(d,v)=>{const l=[...d.querySelectorAll("ul,ol")].find(l=>l.querySelectorAll(":scope>li").length==7);if(!l)return false;
     return[...l.querySelectorAll(":scope>li")].every(li=>{const t=txt(li).toLowerCase(),i=DAYS.findIndex(x=>t.includes(x.toLowerCase())||t.startsWith(x.slice(0,3).toLowerCase()));
      return i>=0&&(v.open.includes(i)?/\d/.test(t)&&!t.includes("closed"):t.includes("closed"))})},v=>`For example <li>Tuesday: ${v.from} to ${v.to}</li> and <li>${v.closed[0]||"Monday"}: Closed</li>.`],
   ["The phone number is a link you can tap to ring",(d,v)=>[...d.querySelectorAll("a[href]")].some(a=>/^tel:/i.test(a.getAttribute("href").trim())&&digits(a.getAttribute("href")).endsWith(digits(v.phone).slice(1))),v=>`Wrap it: <a href="tel:+61${digits(v.phone).slice(1)}">${v.phone}</a>`],
   ["Every picture has alt text",d=>{const im=[...d.querySelectorAll("img")];return im.length>0&&im.every(i=>(i.getAttribute("alt")||"").trim().length>2)},()=>`Describe the photo for people who can't see it: <img src="dining-room.jpg" alt="The dining room at night">. Keep the picture.`],
   ["No old-fashioned tags",d=>!has(d,"center,font,marquee,blink"),()=>"<center> and <font> stopped being part of HTML years ago. Delete them; styling belongs in CSS."]]},
 {id:"menu",title:"The menu board",brief:v=>`The online menu is a jumble of lines with prices out of date. Rebuild it as a proper table, using today's prices from your menu in the game.`,
  start:v=>`<b>MENU</b><br>
${v.dishes.map(d=>`${d.name} ..... ${Math.round(d.price*.9)}<br>`).join("\n")}`,
  checks:[
   ["A heading that says Menu",d=>[...d.querySelectorAll("h1,h2")].some(h=>/menu/i.test(txt(h))),()=>"Swap the bold text for a real heading: <h2>Menu</h2>."],
   ["The dishes sit in a table with a caption",d=>[...d.querySelectorAll("table")].some(t=>txt(t.querySelector("caption")).length>0),()=>"Start the table with <table><caption>Dinner menu</caption>."],
   ["Column headings for Dish and Price",d=>{const th=[...d.querySelectorAll("table th")].map(x=>txt(x).toLowerCase());return th.some(x=>x.includes("dish")||x.includes("item"))&&th.some(x=>x.includes("price"))},()=>"Add a heading row: <tr><th>Dish</th><th>Price</th></tr>"],
   ["Every dish has its own row",(d,v)=>{const rows=[...d.querySelectorAll("table tr")];return v.dishes.every(x=>rows.some(r=>r.querySelectorAll("td").length>=2&&txt(r).toLowerCase().includes(x.name.toLowerCase())))},v=>`One <tr> each, with the dish and price in <td> cells: <tr><td>${v.dishes[0].name}</td><td>$${v.dishes[0].price}</td></tr>`],
   ["Prices match the game's menu, with a $",(d,v)=>{const rows=[...d.querySelectorAll("table tr")];return v.dishes.every(x=>rows.some(r=>{const t=txt(r);return t.toLowerCase().includes(x.name.toLowerCase())&&new RegExp("\\$\\s?"+x.price.replace(".","\\.")+"(\\.00)?(?!\\d)").test(t)}))},v=>`The prices on your menu right now: ${v.dishes.map(x=>`${x.name} $${x.price}`).join(", ")}.`],
   ["No <br> line breaks holding the layout together",d=>!has(d,"br"),()=>"The table does the lining up now, so the <br> tags can go."]]},
 {id:"book",title:"Bookings and links",brief:v=>`People can't tell what the booking link does, and the email address isn't clickable. Fix the bookings page so it works for everyone, screen readers included.`,
  start:v=>`<html>
<p><b>Bookings</b></p>
<p>To book a table <a href="/book">click here</a>.</p>
<p>Groups over 8, email ${v.mail}</p>
</html>`,
  checks:[
   ["The page says it's in English",d=>/^en\b/i.test(d.documentElement.getAttribute("lang")||""),()=>`Open with <html lang="en-AU"> so phones and screen readers use the right voice.`],
   ["A Bookings heading",d=>[...d.querySelectorAll("h1,h2")].some(h=>/book/i.test(txt(h))),()=>"Use <h1>Bookings</h1> instead of bold text."],
   ["Links say where they go",d=>{const a=[...d.querySelectorAll("a")];return a.length>0&&a.every(x=>!/^(click )?here$|^link$|^more$/i.test(txt(x)))&&a.some(x=>/book/i.test(txt(x)))},()=>`"Click here" means nothing on its own. Try <a href="/book">Book a table online</a>.`],
   ["The email address is a link",(d,v)=>[...d.querySelectorAll("a[href]")].some(a=>a.getAttribute("href").trim().toLowerCase()=="mailto:"+v.mail),v=>`<a href="mailto:${v.mail}">${v.mail}</a>`],
   ["No bold paragraph pretending to be a heading",d=>![...d.querySelectorAll("p")].some(p=>p.children.length==1&&/^(B|STRONG)$/.test(p.children[0].tagName)&&txt(p)==txt(p.children[0])),()=>"Delete <p><b>Bookings</b></p> once the real heading is in."]]},
 {id:"specials",title:"This week's specials",brief:v=>`Blake wants this week's specials on the home page, built so each dish stands on its own. The starter uses plain <div>s for everything.`,
  start:v=>`<div class="title">SPECIALS THIS WEEK</div>
${v.specials.map(x=>`<div><b>${x.name}</b> - <i>our classic</i> ${x.price}</div>`).join("\n")}`,
  checks:[
   ["A <section> for the specials, with an <h2>",d=>[...d.querySelectorAll("section")].some(s=>/special/i.test(txt(s.querySelector("h2")))),()=>"<section><h2>This week's specials</h2> … </section>"],
   ["Each dish is an <article> with an <h3>",(d,v)=>{const ar=[...d.querySelectorAll("section article")];return ar.length>=v.specials.length&&ar.every(a=>txt(a.querySelector("h3")).length>0)},v=>`<article><h3>${v.specials[0].name}</h3><p>…</p></article>, one for each dish.`],
   ["Prices shown with a $",(d,v)=>v.specials.every(x=>[...d.querySelectorAll("article")].some(a=>txt(a).toLowerCase().includes(x.name.toLowerCase())&&new RegExp("\\$\\s?"+x.price.replace(".","\\.")+"(?!\\d)").test(txt(a)))),v=>`From your menu now: ${v.specials.map(x=>`${x.name} $${x.price}`).join(", ")}.`],
   ["<strong> and <em> instead of <b> and <i>",d=>!has(d,"b,i")&&has(d,"strong,em"),()=>"<strong> means important and <em> means stressed. Screen readers use them; <b> and <i> only change the look."],
   ["No <div> standing in for a heading",d=>![...d.querySelectorAll("div")].some(x=>/special/i.test(txt(x))&&!x.querySelector("h1,h2,h3,section,article")),()=>"Delete the title <div>; the <h2> does that job."]]}];

/* the preview: strip everything that could run or reach the network, then show it in a sandbox */
const DROP="script,link,meta,base,iframe,frame,frameset,object,embed,applet,form,input,button,textarea,select,video,audio,source,track,svg,math,template,noscript,portal";
const URLA=/^(href|src|srcset|action|formaction|poster|background|ping|xlink:href|data|cite|longdesc|lowsrc|dynsrc|manifest|codebase)$/i;
function preview(src){const d=new DOMParser().parseFromString(src,"text/html");
 d.querySelectorAll(DROP).forEach(e=>e.remove());
 d.querySelectorAll("*").forEach(e=>{for(const a of[...e.attributes]){if(/^on/i.test(a.name)||URLA.test(a.name)||(a.name=="style"&&/url\(|@import|expression/i.test(a.value)))e.removeAttribute(a.name)}});
 d.querySelectorAll("style").forEach(e=>{if(/url\(|@import/i.test(e.textContent))e.remove()});
 d.querySelectorAll("img").forEach(i=>{const a=(i.getAttribute("alt")||"").trim(),sp=d.createElement("span");sp.className="ph";sp.textContent=a?`Photo: ${a}`:"Photo with no description";i.replaceWith(sp)});
 const css="body{font:16px/1.5 Georgia,serif;margin:14px;color:#2b1a10;background:#fffaf0}h1,h2,h3{line-height:1.2;margin:.6em 0 .3em}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e2c9a2;padding:6px 4px;text-align:left}caption{text-align:left;font-style:italic;color:#7b5c45}a{color:#b4532d;text-decoration:underline}.ph{display:block;padding:18px 10px;margin:8px 0;border:1px dashed #b98e66;border-radius:8px;color:#7b5c45;font:14px/1.3 system-ui,sans-serif;text-align:center}";
 return`<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${d.body.innerHTML}</body></html>`}

function run(C,v,src){const d=new DOMParser().parseFromString(src,"text/html");return C.checks.map(([label,test,hint])=>{let ok=false;try{ok=!!test(d,v)}catch(e){}return{label,ok,hint:hint(v)}})}

/* the books question: read last week's Monday summary */
function question(s,n){const w=s.weeks&&s.weeks[0];if(!w||!w.r)return null;const F=w.r.fine,P=w.r.pizza,m0=U.m0;
 const Q=[
  ()=>({q:"Which restaurant had more guests last week?",opts:["Il Margine","Trattoria Pronto"],a:F.covers>P.covers?0:1,why:`Il Margine had ${U.n0(F.covers)} guests and Pronto had ${U.n0(P.covers)}.`,ok:F.covers!=P.covers}),
  ()=>{const x=P.covers?P.rev/P.covers:0,f=y=>"$"+y.toFixed(2);return{q:"What did the average guest spend at Pronto last week? (Takings ÷ guests)",opts:[f(x),f(x*1.18),f(x*.84)],a:0,why:`${m0(P.rev)} ÷ ${U.n0(P.covers)} guests = ${f(x)} a head.`,ok:P.covers>0}},
  ()=>{const x=F.rev?100*F.food/F.rev:0;return{q:"What share of Il Margine's takings went on food and drink cost last week?",opts:[Math.round(x)+"%",Math.round(x+9)+"%",Math.max(1,Math.round(x-9))+"%"],a:0,why:`${m0(F.food)} ÷ ${m0(F.rev)} = ${Math.round(x)}%.`,ok:F.rev>0&&x>10}},
  ()=>({q:"Which restaurant made more profit last week?",opts:["Il Margine","Trattoria Pronto"],a:F.net>P.net?0:1,why:`Il Margine made ${m0(F.net)} and Pronto made ${m0(P.net)}, after all its costs.`,ok:F.net!=P.net})];
 for(let i=0;i<4;i++){const o=Q[(n+i)%4]();if(o.ok){const ord=o.opts.map((t,j)=>({t,j})).sort((a,b)=>SAM.h32(n+a.t)-SAM.h32(n+b.t));return{...o,opts:ord.map(x=>x.t),a:ord.findIndex(x=>x.j==o.a),w}}}
 return null}

const xpOn=()=>typeof StudyXP!="undefined"&&StudyXP&&typeof StudyXP.add=="function";
function xp(amt,why){if(!xpOn())return 0;try{const r=StudyXP.add("mise",amt,why);return r&&r.gained||0}catch(e){return 0}}

let timer=0;
function page(){const s=st(),w=web(s),key=weekKey(),n=weekNo(key),C=CH[n%CH.length];
 if(!w.wk||w.wk.key!==key)w.wk={key,src:{},site:{},q:null,xp:0};
 const rid=w.rid=="fine"?"fine":"pizza",v=venue(s,rid),src=w.wk.src[rid]??C.start(v),Q=question(s,n);
 const boost=r=>Math.min(4,(w.done[r]||[]).length);
 V().innerHTML=`<div class="w-page">${U.head("#sam-more","More","Website challenge",`Week of ${nice(key)} · a new task every Monday`)}<div class="pad">
  <section class="w-card"><h4>This week: ${C.title}</h4><p class="small">${esc(C.brief(v))}</p>
   <div class="w-row wf-row"><b>Whose site?</b>${U.seg("wv",[["pizza","Pronto"],["fine","Il Margine"]],rid)}</div>
   <p class="small mute" id="wf-state"></p></section>
  <section class="w-card"><div class="w-sech"><h4>The page's HTML</h4><button class="w-link" id="wf-reset" type="button">Start again</button></div>
   <textarea id="wf-src" class="wf-src" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="HTML for the ${esc(v.name)} page">${esc(src)}</textarea>
   <ul class="wf-checks" id="wf-res" aria-live="polite"></ul></section>
  <section class="w-card"><h4>How guests see it</h4><p class="small mute">A safe preview: links and photos are switched off, and nothing on it can run.</p><iframe class="wf-prev" id="wf-prev" sandbox="" title="Preview of the ${esc(v.name)} page"></iframe></section>
  <section class="w-card" id="wf-q">${qCard(w,Q)}</section>
  <p class="w-foot">Each page you finish lifts that restaurant's bookings by 1%, up to 4% (<span id="wf-boost">Pronto +${boost("pizza")}%, Il Margine +${boost("fine")}% so far</span>). It's a game number, not a real-world one.${xpOn()?" Finishing the week's page adds 30 study XP to your Margin profile, and a right books answer 10 more. Games can add up to a tenth of what you earn studying.":""}</p></div></div>`;
 const v0=V(),ta=v0.querySelector("#wf-src");
 U.bindSeg(v0,"wv",x=>{w.wk.src[rid]=ta.value;w.rid=x;U.save();page()});
 v0.querySelector("#wf-reset").onclick=()=>{ta.value=C.start(v);update(C,v,w,rid,ta.value,true)};
 ta.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(document.body.contains(ta))update(C,v,w,rid,ta.value,true)},350)};
 bindQ(w,Q);update(C,v,w,rid,src,false)}

function update(C,v,w,rid,src,store){const s=st(),res=run(C,v,src),ok=res.filter(r=>r.ok).length,all=ok==res.length,el=V();
 if(store){w.wk.src[rid]=src}
 let note="";
 if(all&&!w.wk.site[rid]){w.wk.site[rid]=1;const d=w.done[rid]||(w.done[rid]=[]);if(!d.includes(C.id)){d.push(C.id);M.touch(s)}
  if(!w.wk.xp){w.wk.xp=1;const g=xp(30,"Mise weekly website challenge");note=g?` +${g} study XP added to Margin${g<30?" (games can add up to a tenth of your study XP)":""}.`:xpOn()?" Your game XP is at its limit for now; study in Margin to make room.":""}store=true}
 if(store)U.save();
 el.querySelector("#wf-res").innerHTML=res.map(r=>`<li class="${r.ok?"ok":""}"><b>${r.ok?"✓":"○"}</b><span>${esc(r.label)}${r.ok?"":`<small>${esc(r.hint)}</small>`}</span></li>`).join("");
 el.querySelector("#wf-state").innerHTML=w.wk.site[rid]?`<b class="wf-done">Done for ${v.short} this week.</b>${note}${w.wk.site.fine&&w.wk.site.pizza?"":` You can do the other restaurant's site too.`}`:`${ok} of ${res.length} checks pass. Edit the HTML below; the checks update as you type.`;
 const b=el.querySelector("#wf-boost");if(b)b.textContent=`Pronto +${Math.min(4,w.done.pizza.length)}%, Il Margine +${Math.min(4,w.done.fine.length)}% so far`;
 el.querySelector("#wf-prev").srcdoc=preview(src)}

function qCard(w,Q){if(!Q)return`<h4>Books question</h4><p class="small">Your first Monday summary isn't in yet. Next Monday there'll be a question on last week's books here.</p>`;
 const a=w.wk.q,F=Q.w.r.fine,P=Q.w.r.pizza,m0=U.m0,n0=U.n0;
 const rows=[["Guests",n0(F.covers),n0(P.covers)],["Walked out",n0(F.lost),n0(P.lost)],["Takings",m0(F.rev),m0(P.rev)],["Food and drink cost",m0(F.food),m0(P.food)],["Wages",m0(F.wages),m0(P.wages)],["Profit",m0(F.net),m0(P.net)]];
 return`<h4>Books question</h4><p class="small mute">From Blake's summary for ${Q.w.from.split("-").reverse().join("/")} to ${Q.w.to.split("-").reverse().join("/")}.</p>
  <table class="w-tbl wf-tbl"><thead><tr><th></th><th>Il Margine</th><th>Pronto</th></tr></thead><tbody>${rows.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table>
  <p class="wf-q">${esc(Q.q)}</p><div class="wf-opts">${Q.opts.map((t,i)=>`<button class="w-btn ghost${a?i==Q.a?" right":i==a.pick?" wrong":"":""}" data-i="${i}" ${a?"disabled":""}>${esc(t)}</button>`).join("")}</div>
  ${a?`<p class="small">${a.pick==Q.a?"<b class=\"wf-done\">Right.</b>":"<b>Not quite.</b>"} ${esc(Q.why)}${a.g?` +${a.g} study XP.`:""}</p>`:""}`}
function bindQ(w,Q){if(!Q)return;V().querySelectorAll(".wf-opts button").forEach(b=>b.onclick=()=>{if(w.wk.q)return;const pick=+b.dataset.i,g=pick==Q.a?xp(10,"Mise books question"):0;
 w.wk.q={pick,g};U.save();const c=V().querySelector("#wf-q");c.innerHTML=qCard(w,Q)})}

function route(h){if(h!=="sam-web")return false;page();return true}
return{route,run,preview,CH,venue,weekKey}})();
