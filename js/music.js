/* Mise — background music (MUSIC). Gemini's tracks in music/, one per mood of the room:
   prep    "Unfolding the Linens"      before service: the room before opening, and Blake's office
   calm    "The View from Table Four"  quiet dinner service at Trattoria Pronto
   fine    "The Linen Tablecloth"      quiet dinner service at Il Margine
   lunch   "Midday at the Trattoria"   a quiet room before 4 pm
   busy    "Piazza Stroll at Noon"     a full room
   slammed "Panic at the Trattoria"    a packed room, nearly every table taken
   close   "Second Glass of Red"       late at Il Margine as the room empties, and its wine cellar camera on a quiet night
   late    "After the Last Plate"      late at Trattoria Pronto as the room empties
   after   "The Last Chair"            after closing time, 11 pm to 6 am Sydney time, when no service is live
   office  "The First Course"          the books, lessons and the two quick games
   battle  "Table Four Is Waiting"     the Karen Battle
   Three later songs take turns with some moods, one picked each time the mood starts (ALT):
           "Late Lunch" with lunch, "Saturday Rush" with busy and slammed, "Evening Service" with calm and fine.
   Each file is 1 to 1.9 MB of AAC with a crossfade baked into its loop point, so it loops without a seam.
   Phones block sound until the player touches the page, so nothing loads or plays before the first tap or key.
   On/off is kept in localStorage "mise-music" (apart from the game save). Moods change with a 3 second crossfade. */
const MUSIC=(()=>{
const TRACKS={prep:"music/prep-linens.m4a",calm:"music/table-four.m4a",fine:"music/linen-tablecloth.m4a",lunch:"music/midday.m4a",busy:"music/piazza-stroll.m4a",
 slammed:"music/panic.m4a",close:"music/second-glass.m4a",late:"music/last-plate.m4a",after:"music/last-chair.m4a",office:"music/first-course.m4a",battle:"music/battle-table-four.m4a"};
const ALT={lunch:["music/late-lunch.m4a"],busy:["music/saturday-rush.m4a"],slammed:["music/saturday-rush.m4a"],
 calm:["music/evening-service.m4a"],fine:["music/evening-service.m4a"]};
// AI drop-ins (AI-GUIDE.md): a song merged into music/dropins/<mood>/ takes turns with that mood's own songs
if(window.DROPINS)DROPINS.ready.then(()=>DROPINS.list("music").forEach(it=>{if(!it.group||!TRACKS[it.group])return;const a=ALT[it.group]||(ALT[it.group]=[]);if(!a.includes(it.path))a.push(it.path)}));
const chosen={};
const KEY="mise-music",FADE=3,LEVEL=.55;
let ctx=null,master=null,want="calm",cur=null,unlocked=false;const bufs={},loading={},subs=new Set();
const on=()=>{try{return localStorage.getItem(KEY)!=="off"}catch(e){return true}};
const file=m=>chosen[m]||TRACKS[m]||TRACKS.calm;
function load(f){if(bufs[f])return Promise.resolve(bufs[f]);if(loading[f])return loading[f];
 return loading[f]=fetch(f).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))).then(b=>bufs[f]=b).catch(e=>{delete loading[f];throw e})}
function play(){if(!ctx||!on())return;const f=file(want);if(cur&&cur.f===f)return;
 load(f).then(b=>{if(file(want)!==f||!on()||(cur&&cur.f===f))return;const t=ctx.currentTime,g=ctx.createGain(),s=ctx.createBufferSource();
  s.buffer=b;s.loop=true;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+FADE);s.connect(g).connect(master);s.start(t);
  if(cur){const o=cur;o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+FADE);o.s.stop(t+FADE+.1)}
  cur={f,s,g}}).catch(()=>{})}
function silence(){if(!cur)return;const t=ctx.currentTime,o=cur;cur=null;o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+.6);o.s.stop(t+.7)}
function unlock(){if(unlocked)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;unlocked=true;
 ctx=new AC();master=ctx.createGain();master.gain.value=LEVEL;master.connect(ctx.destination);
 ["pointerdown","keydown","touchend"].forEach(e=>removeEventListener(e,unlock,true));
 if(ctx.state==="suspended")ctx.resume();play()}
function start(){if(unlocked)return;["pointerdown","keydown","touchend"].forEach(e=>addEventListener(e,unlock,true))}
// the room's mood, set by the game screens: one of the keys of TRACKS
function mood(m){if(!(m in TRACKS)||m===want)return;const o=[TRACKS[m],...(ALT[m]||[])];chosen[m]=o[Math.floor(Math.random()*o.length)];want=m;play()}
function toggle(){const n=!on();try{localStorage.setItem(KEY,n?"on":"off")}catch(e){}if(n){unlock();if(ctx&&ctx.state==="suspended")ctx.resume();play()}else if(ctx)silence();subs.forEach(f=>f(n));return n}
function onChange(f){subs.add(f);return()=>subs.delete(f)}
document.addEventListener("visibilitychange",()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else if(on())ctx.resume()});
return{start,mood,toggle,on,onChange,TRACKS}})();
