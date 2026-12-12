/* Mise — The Pass, a weekly hospitality trade paper (PASS). One issue comes out each Monday, books day.
   Its stories foreshadow the real daily events the engine will draw (SAM.dayEvent is seeded by date, so the future is already fixed):
   "This week" names the night, "Further out" only gives the part of next week. Read it on Monday and you can plan menu, prices,
   roster and staff meals before the night arrives. Blake's reading under each story turns the hint into the game's own numbers.
   Grok's writing (text/grok-bank/trade-magazine-*.json, built into BANK.magazine by `npm run bank`) adds more versions of each story.
   No screen code here except the issue's HTML, which game.js puts inside its shell at #sam-pass. Never touches the books. */
const PASS=(()=>{
const {REST,RIDS,EV,DAYN,h32,rng,syd,dayEvent}=SAM;
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
const EPOCH="2026-01-05";   /* a Monday: issue No. 1 */

/* ---------- dates as plain YYYY-MM-DD strings (no time zone trouble) ---------- */
const ymdD=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(Date.UTC(y,m-1,d))};
const add=(s,n)=>{const d=ymdD(s);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dowOf=s=>ymdD(s).getUTCDay();
const long=s=>{const d=ymdD(s);return`${DAYN[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`};
function mondayOf(ymd){const w=dowOf(ymd);return add(ymd,-((w+6)%7))}

/* ---------- the writing: our own stories, plus Grok's from BANK.magazine. {when} becomes "on Thursday" or "late next week". ---------- */
const S=(h,s,b)=>({h,s,b});
const STORIES={
 rain:[S("Wet front to keep diners close to home","Neighbourhood rooms brace for a lift. The city's dearer tables, for a lull.","The Bureau has a band of steady rain crossing the coast {when}. Operators we spoke to say a wet night sends people to the place round the corner, not across town to a booked dinner. Expect casual rooms to fill and a few special-occasion bookings to slip."),
  S("Umbrellas out: the rain dividend","When it pours, the casual end of town does well.","Long-range models agree on a soaking {when}. “Rain is good for pizza,” one trattoria owner told The Pass. “Nobody wants to dress up and drive into the city.” Fine-dining rooms, meanwhile, report more late cancellations on wet nights."),
  S("Forecasters call a washout","A slow-moving low and a full oven: you know how this ends.","A slow-moving low is due {when}, with rain from late afternoon. Any dining room with a wood oven and a short walk from home should be busy. Tasting-menu rooms usually see quieter books when the roads are wet.")],
 footy:[S("Finals fever grips the suburbs","Big screens on, tasting menus off.","Finals football fills the big screens {when}, and publicans are already turning tables to face them. Casual Italian with a fast oven is the obvious winner. A room selling a three-hour, six-course evening should expect a soft night."),
  S("Kick-off clashes with second sitting","Who books a degustation on finals night?","Fixtures put a big game on the screens {when}. Last season's finals emptied serious dining rooms across the city while pizza ovens ran flat out until the siren. Plan the casual floor for a crowd."),
  S("Pizza and the big game","Order lines at casual venues are expected to run hot.","With finals football on the screens {when}, suppliers report casual venues ordering extra dough and draught. “It's the busiest night of our year,” says one pizzaiolo. Fine-dining managers say they mostly hope for walk-ins who don't follow football.")],
 critic:[S("Critic sighted in town","Booking lines at the city's serious rooms are said to be humming.","Word in the trade is that a well-known food critic will be eating out {when}. Top-end rooms usually see a run of bookings as the rumour spreads, from diners who hope to be there on the night that makes the review."),
  S("The reviewer is coming","Fine dining's most nervous evening of the month.","Our sources put the city's most-read reviewer at a table {when}. Expect tasting-menu rooms to take more bookings than usual as regulars hear the whisper. Casual rooms rarely notice."),
  S("A night to be seen","Diners chase the room the critic might choose.","A critic's visit is expected {when}, and the fine-dining end of town knows it. Front-of-house managers say the phones ring more whenever word gets out. Have the room, and the roster, ready for a fuller night.")],
 tomato:[S("Storm flattens the tomato crop","Wholesalers warn of a sharp rise at the markets.","Growers in the north lost much of their crop to hail, and wholesalers expect tomato prices to more than double at the markets {when}. Pizza and red-sauce kitchens will feel it most, and some millers are lifting flour and dough prices too. Watch the food cost on anything with a tomato base."),
  S("Red sauce, red ink","A one-day price spike is coming for anyone with a wood oven.","Market agents tell The Pass that tomato prices will jump {when}, after storms damaged the season's crop. Fior di latte and olive oil are steady. The pain is in the sauce: margherita, marinara and every pasta that starts with a tin of tomatoes."),
  S("Markets: tomatoes spike","Kitchens that cost every plate will see it first.","Expect tomatoes to cost a little over twice the usual price {when}, with pizza dough up as well. Operators who price their menus off last month's invoices will feel it at the bottom line before they see it on the docket.")],
 heat:[S("Heatwave to empty dining rooms","Forty degrees, and nobody wants to sit beside a hot oven.","A burst of extreme heat is forecast {when}. Across the trade, scorching evenings mean fewer bookings and more people staying home under the air conditioner, at the top end and the casual end alike."),
  S("Too hot to eat out","Both ends of the trade expect a thin night.","The Bureau has a heatwave peaking {when}. Restaurateurs say heat hurts every kind of room: families stay in, couples cancel, and walk-ins vanish. Rosters set for a normal night may be heavier than the books need."),
  S("Hot night, thin books","Ice, fans and a quieter floor.","Temperatures are forecast to climb past forty {when}. The usual pattern is fewer covers everywhere. Some owners trim casual shifts; others ask whether the night is worth opening at all.")],
 hols:[S("School's out: families take the early tables","Casual rooms gear up for the holiday rush.","School holidays bring families out {when}, and family dining picks up with them. Expect early sittings, more high chairs and bigger tables at the casual end. Fine dining sees little change."),
  S("Holiday crowds head for pizza","Kids' menus back in demand.","Holiday programs fill the calendar {when}, and parents look for somewhere easy to eat. Trattorias and pizzerias report bigger family tables and earlier starts. Tasting-menu rooms say the holidays barely register."),
  S("The family rush","Early sittings, crayons and extra garlic bread.","With school holidays falling {when}, casual operators expect families out early and in numbers. “Have the high chairs clean and a few extra hands on the floor,” one floor manager advises. The top end carries on as normal.")],
 fest:[S("Street festival to bring the crowds","Road closures, live music and plenty of passing trade.","The council's street festival takes over the main strip {when}. Last year, venues along the route reported a strong lift in walk-ins at every price point. Rosters may need a look."),
  S("Music on the street, queues at the door","Both ends of the trade expect a lift.","Stages go up on the strip {when} for the annual street festival. Every kind of room near the route did better last time, from pizza counters to white-tablecloth dining. Expect walk-ins well beyond the bookings."),
  S("Festival on the strip","A good night to have the tables ready.","The street festival returns {when}. Foot traffic past the restaurants is expected to be heavy all evening, and both casual and fine dining usually take more walk-ins than on a normal night.")]};
const QUIET=[S("A quiet week on the calendar","No storms, no finals, no critics. A good week to look at the numbers.","Nothing on the forecasts, fixtures or market sheets points to an unusual week. Operators say an ordinary week is the best time to test a price or a roster change, because nothing else muddies the result."),
 S("Steady as she goes","The forecasts are dull, and that's good news.","Weather, fixtures and produce prices all look normal for the week. Expect Friday and Saturday to carry the week, as they always do, and the weeknights to be what they usually are."),
 S("Business as usual","An ordinary week, and a chance to tidy the menu.","We could find nothing unusual on the horizon this week. Several owners told us they use quiet weeks to cost the menu again, train a junior and fix whatever annoyed them last weekend.")];

/* Trade school: one short piece an issue, each about an idea the sim really runs on. */
const SCHOOL=[
 ["Fixed costs don't stay home","Rent, the lease and the head chef's salary are paid whether the doors open or not. Close a night only if it won't cover its food and casual wages. Blake's office has the switch for the next night.","#sam-blake","Blake's office"],
 ["What's left after the plate","Take the price, subtract the food and the casual wages for that guest, and what's left is the contribution: the money that pays rent and salaries. A busy night with thin contribution can earn less than a quieter night priced well.","#sam-menu","Menu"],
 ["Who watches the price?","A pizza buyer has three other places on the street and notices a dollar. A fine diner booked weeks ahead mostly doesn't. Economists call that price elasticity, and it's why the same price rise does different things at the two rooms.","#sam-menu","Menu"],
 ["The bottleneck sets the night","Guests per hour can't go past the tightest role: too few pizza chefs and the waiters stand idle while the queue walks out. On a big night, find the bottleneck before you add anyone else.","#sam-staff","Staff"],
 ["Passing on a supply shock","When a cost jumps for a night, you can absorb it or pass it on. How much you can pass on depends on how closely your guests watch the price, and a price you forget to put back costs you for weeks.","#sam-learn","Learn with Blake"],
 ["Tips aren't takings","Tips belong to the staff. In the books they sit as a liability, money held for someone else, until Monday when they're paid out. They never show in the profit.","#sam-books","The books"],
 ["Why Monday matters","Food and casual wages are recorded on the night they're used, then paid on Monday. That's accrual accounting: the cost lands in the week that earned the revenue, not the week the cash leaves.","#sam-books-week","The week"],
 ["Morale is a productivity number","A tired team moves slower, and a slower team serves fewer guests at the same roster. A staff meal before a big night lifts morale for a few days. It's a cost that can pay for itself.","#sam-staff","Staff"]];

/* Around the trade: anecdotes, not forecasts. They never hint at the calendar. */
const AROUND=[
 "A sommelier at a harbourside room swears by decanting the house red at the table. “Same wine, five dollars more a glass. Theatre is a margin.”",
 "One pizzaiolo keeps a tally of burnt bases on the oven door. Four in a night and he slows the line down, whatever the docket rail says.",
 "The newest fit-out trend is less light, not more. Dimmers cost less than a chandelier and do more for the room.",
 "A head chef's advice to new owners: cost every dish twice, once when you write the menu and once when the invoices arrive.",
 "One owner limits her by-the-glass list to six wines. Any more and the half-empty bottles at close eat the margin.",
 "A floor manager's rule: the first five minutes decide the tip. Water on the table, the menu explained, drinks ordered.",
 "Dishwashers were the most quoted staff in our kitchen interviews this year, mostly for one line: “If I stop, you stop.”",
 "Bartenders report that the espresso martini refuses to die. A café owner across town says it pays her rent.",
 "At the fish market at five in the morning, one wholesaler told us nobody orders snapper until a menu calls it market fish.",
 "Odd bottles in the cellar? One wine bar lists them as a “limited release” at full price, and they sell out by Saturday."];

/* Blake's reading: the game's own numbers for each event, and the levers that really exist. */
const LEVER={
 rain:"Rain is about where guests go, not what plates cost. Check that Trattoria Pronto's roster isn't the bottleneck on a weeknight, and don't panic if Il Margine is quieter.",
 footy:"The biggest swing in the calendar. If it falls on a quiet night, Pronto's quiet roster may be too thin for the crowd: look at the Staff tab. Il Margine can expect a soft night.",
 critic:"Only Il Margine feels it. A staff meal that day keeps morale, and so speed, up for the fuller room.",
 tomato:"Guests come as normal, but every plate with tomato costs more for that one night. The Menu tab shows food cost against target on the day. A price change stays until you change it back.",
 heat:"Fewer guests at both rooms, while rent and salaries are paid anyway. On a quiet night, check whether it still covers food and casual wages.",
 hols:"Families arrive early at Pronto. Il Margine barely notices.",
 fest:"Both rooms get more walk-ins. Make sure neither roster is the bottleneck, and think about a staff meal before service."};
function effect(ek){const e=EV[ek],out=[];
 for(const rid of RIDS){const d=e[rid]-1;if(Math.abs(d)>.001)out.push(`${REST[rid].name}: about ${Math.round(Math.abs(d)*100)}% ${d>0?"more":"fewer"} guests than a normal night`)}
 if(e.cost>1)out.push("Food: tomatoes cost a little over twice as much and pizza dough about 15% more, for that night only");
 return out}

/* ---------- building an issue ---------- */
const bank=()=>typeof BANK!="undefined"&&BANK.magazine||null;
const poolOf=ek=>{const b=bank(),extra=b&&b.stories&&b.stories[ek]||[];return[...(ek=="none"?QUIET:STORIES[ek]),...extra.map(x=>S(x.headline,x.standfirst,x.body))]};
const aroundPool=()=>{const b=bank();return[...AROUND,...(b&&b.around||[])]};
const andJoin=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
function partOf(dow){return dow==2||dow==3?"early next week":dow==4?"midweek next week":"next weekend"}
function whenOf(days,phase){if(phase=="this")return"on "+andJoin(days.map(d=>DAYN[dowOf(d)]));
 const parts=[...new Set(days.map(d=>partOf(dowOf(d))))];return parts.length>1?"more than once next week":parts[0]}
const COVER_ART={rain:"art/views/web/old-town-rain.jpg",footy:"art/batch-2/web/dish-margherita.webp",critic:"art/batch-next/web/dish-scallop-crudo.webp",tomato:"art/batch-next/web/dish-burrata-heirloom-tomato.webp",
 heat:"art/views/web/cliffs-sunset.jpg",hols:"art/batch-next/web/dish-gelato.webp",fest:"art/views/web/harbour-night.jpg",none:"art/views/web/vineyard-dusk.jpg"};
/* how much a story matters, for the cover: the biggest swing in guests, with a cost shock counted as a big one */
const weight=ek=>{const e=EV[ek];return Math.max(...RIDS.map(r=>Math.abs(e[r]-1)))+(e.cost-1)*.8};

function issue(now=Date.now()){const today=syd(now).ymd,mon=mondayOf(today),no=Math.floor((ymdD(mon)-ymdD(EPOCH))/(7*864e5))+1,r=rng(h32("pass"+mon));
 const group=(from,to,phase)=>{const by={};for(let i=from;i<=to;i++){const d=add(mon,i),ek=dayEvent(d);if(ek!="none")(by[ek]||=[]).push(d)}
  return Object.entries(by).map(([ek,days])=>{const pool=poolOf(ek),s=pool[h32("s"+mon+ek+phase)%pool.length],when=whenOf(days,phase);
   return{ek,days,phase,when,h:s.h,s:s.s,b:s.b.replace(/\{when\}/g,when),art:COVER_ART[ek],effect:effect(ek),lever:LEVER[ek]}}).sort((a,b)=>a.days[0]<b.days[0]?-1:1)};
 const week=group(1,6,"this"),next=group(8,13,"next");
 let cover=week.slice().sort((a,b)=>weight(b.ek)-weight(a.ek))[0];
 if(!cover){const q=poolOf("none"),s=q[h32("q"+mon)%q.length];cover={ek:"none",days:[],phase:"this",when:"",h:s.h,s:s.s,b:s.b,art:COVER_ART.none,effect:[],lever:"",quiet:true}}
 const tomatoes=[...week,...next].filter(x=>x.ek=="tomato");
 const market=[["Tomatoes",tomatoes.length?"up":"steady",tomatoes.length?`Expected to more than double ${tomatoes.map(x=>x.when).join(", then ")}`:"Good supply, normal prices"],
  ["Flour and pizza dough",tomatoes.length?"up":"steady",tomatoes.length?"Millers lifting prices alongside the tomato shortage":"Steady"],
  ["Fior di latte","steady","Steady"],["Olive oil","steady","Steady"],["Basil and herbs","steady","Steady"]];
 const sc=SCHOOL[(no-1+SCHOOL.length*100)%SCHOOL.length],ar=aroundPool(),a1=h32("a"+mon)%ar.length,a2=(a1+1+h32("b"+mon)%(ar.length-1))%ar.length;
 return{no,mon,date:long(mon),today,cover,week,next,market,school:{t:sc[0],b:sc[1],href:sc[2],link:sc[3]},around:[ar[a1],ar[a2]]}}

/* how a past night turned out, from the save's own day rows */
function outcome(st,ymd){const d=st&&st.days&&st.days.find(x=>x.ymd===ymd);if(!d)return null;const dow=dowOf(ymd),out=[];
 for(const rid of RIDS){const x=d[rid];if(!x||!x.open)continue;out.push(`${REST[rid].name} ${Math.round(x.covers)} guests (a normal ${DAYN[dow]} is about ${REST[rid].nights[dow]})`)}
 return out.length?out.join(" · "):null}

const isNew=(st,now=Date.now())=>!!st&&!!st.m&&st.m.passRead!==mondayOf(syd(now).ymd);
const markRead=(st,now=Date.now())=>{if(st&&st.m)st.m.passRead=mondayOf(syd(now).ymd)};

/* ---------- the issue as HTML (game.js wraps it in the game's shell) ---------- */
function html(st,now=Date.now()){const I=issue(now),c=I.cover;
 const chip=d=>d===I.today?'<span class="ps-chip on">Tonight</span>':d<I.today?'<span class="ps-chip">Been and gone</span>':"";
 const reading=x=>x.effect.length?`<details class="w-det ps-read"><summary>Blake's reading</summary><ul>${x.effect.map(e=>`<li>${esc(e)}</li>`).join("")}</ul><p>${esc(x.lever)}</p></details>`:"";
 const story=(x,i)=>{const past=x.phase=="this"?x.days.filter(d=>d<I.today).map(d=>{const o=outcome(st,d);return o?`<p class="ps-how"><b>${DAYN[dowOf(d)]}:</b> ${esc(o)}</p>`:""}).join(""):"";
  return`<article class="ps-story${i===0?" lead":""}">${x.art?`<img class="ps-thumb" src="${x.art}" alt="" loading="lazy" decoding="async">`:""}<div class="ps-body"><span class="ps-kick">${x.phase=="this"?esc(x.days.map(d=>DAYN[dowOf(d)]).join(" · ")):"Early word"} ${x.phase=="this"?x.days.map(chip).join(""):""}</span><h3>${esc(x.h)}</h3><p class="ps-sf">${esc(x.s)}</p><p>${esc(x.b)}</p>${past}${reading(x)}</div></article>`};
 const rest=I.week.filter(x=>x!==c);
 return`<div class="ps">
 <header class="ps-mast"><span class="ps-rule">Sydney hospitality · weekly</span><h1 class="ps-name">The Pass</h1><span class="ps-rule">No. ${I.no} · ${esc(I.date)}</span></header>
 <section class="ps-cover" style="background-image:linear-gradient(180deg,rgba(14,10,8,.15) 0%,rgba(14,10,8,.55) 45%,rgba(14,10,8,.94) 100%),url(${c.art})">
  <span class="ps-kick">${c.quiet?"This week":esc(c.days.map(d=>DAYN[dowOf(d)]).join(" · "))} ${c.quiet?"":c.days.map(chip).join("")}</span><h2>${esc(c.h)}</h2><p>${esc(c.s)}</p></section>
 <article class="ps-story lead ps-coverbody"><div class="ps-body"><p>${esc(c.b)}</p>${c.quiet?"":I.week.filter(x=>x===c).map(x=>x.days.filter(d=>d<I.today).map(d=>{const o=outcome(st,d);return o?`<p class="ps-how"><b>${DAYN[dowOf(d)]}:</b> ${esc(o)}</p>`:""}).join("")).join("")}${reading(c)}</div></article>
 ${rest.length?`<h4 class="ps-sec">Also this week</h4>${rest.map((x,i)=>story(x,i+1)).join("")}`:""}
 <h4 class="ps-sec">Further out</h4>${I.next.length?I.next.map((x,i)=>story(x,i+1)).join(""):`<p class="small ps-none">Nothing unusual on the long-range sheets for next week yet.</p>`}
 <h4 class="ps-sec">Market report</h4><div class="ps-market">${I.market.map(([k,dir,t])=>`<div class="ps-mrow"><b>${k}</b><span class="ps-dir ${dir}">${dir=="up"?"▲ Up":"● Steady"}</span><span class="ps-mt">${esc(t)}</span></div>`).join("")}</div>
 <h4 class="ps-sec">Trade school</h4><article class="ps-story"><div class="ps-body"><h3>${esc(I.school.t)}</h3><p>${esc(I.school.b)}</p><a class="w-link" href="${I.school.href}">${esc(I.school.link)}</a></div></article>
 <h4 class="ps-sec">Around the trade</h4>${I.around.map(t=>`<p class="ps-around">${esc(t)}</p>`).join("")}
 <p class="w-foot">The Pass comes out every Monday, books day. "This week" names the night; "Further out" only gives the part of next week, so check the next issue. Its forecasts come true in the game. Every figure, place and person is made up.</p></div>`}

return{issue,html,isNew,markRead,mondayOf,STORIES,QUIET,SCHOOL,AROUND}})();
