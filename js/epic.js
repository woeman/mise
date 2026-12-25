/* Mise — the big pictures (EPIC): film stills for the title page, the silly unlocks and the page headers, oil paintings for Karen Battle (art/epic/web).
   EPIC.paint(box, name) fills a box with a picture and brings it to life in WebGL: water moves, candles flicker, light beams breathe,
   and a few motes or bubbles drift over the top. The plain <img> goes in first and stays if there's no WebGL, if the phone is too slow
   for it, or under prefers-reduced-motion. A stage stops itself once its box leaves the page, and rests while it's scrolled out of sight.
   <epic-still name="books"> is the same thing as a tag, for screens that build their HTML as one string (header() and band() below). */
const EPIC=(()=>{
const DIR="art/epic/web/",calm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
/* at: which part of the picture to keep when it's cropped [x, y], 0 to 1.
   fx: the moving parts, up to four ellipses [centre x, centre y, radius x, radius y, kind] in picture fractions (KIND below).
   air: what drifts over the top [kind, how many]. */
const KIND={water:1,smoke:2,beam:3,tank:4};
const ART={
 title:{at:[.5,.55],air:["mote",16],fx:[[.15,.55,.42,.13,"water"],[.28,.86,.42,.17,"water"],[.12,.62,.24,.06,"beam"]]},
 orca:{at:[.5,.3],air:["bubble",26],fx:[[.62,.28,.42,.32,"tank"],[.6,.78,.35,.13,"tank"],[.7,.1,.3,.2,"beam"]]},
 moon:{at:[.7,.45],air:["mote",12],fx:[[.71,.31,.3,.13,"beam"],[.55,.9,.4,.1,"beam"]]},
 pasta:{at:[.25,.2],air:["mote",26],fx:[[.42,.29,.17,.09,"smoke"],[.3,.15,.18,.1,"beam"]]},
 bill:{at:[.1,.35],air:["mote",26],fx:[[.2,.22,.24,.1,"beam"],[.5,.525,.05,.03,"smoke"]]},
 wine:{at:[0,.35],air:["mote",26],fx:[[.22,.23,.24,.12,"beam"],[.95,.61,.04,.03,"smoke"]]},
 door:{at:[.1,.4],air:["mote",18],fx:[[.23,.34,.17,.09,"beam"],[.86,.54,.12,.05,"smoke"]]},
 easel:{at:[0,.35],air:["mote",20],fx:[[.44,.385,.06,.03,"smoke"],[.2,.27,.2,.1,"beam"]]},
 peace:{at:[.35,.3],air:["mote",40],fx:[[.5,.05,.2,.09,"beam"],[.085,.14,.05,.03,"smoke"],[.85,.56,.04,.03,"smoke"]]},
 // the wide stills (1360 across) behind the page headers
 books:{at:[.3,.5],air:["mote",12],fx:[[.37,.27,.2,.32,"beam"],[.4,.4,.08,.12,"smoke"]]},
 learn:{at:[.8,.35],air:["mote",26],fx:[[.36,.38,.26,.4,"beam"]]},
 daily:{at:[.5,.35],air:["mote",8],fx:[[.5,.3,.1,.22,"smoke"],[.5,.12,.13,.28,"beam"]]},
 room:{at:[.5,.3],air:["mote",6],fx:[[.45,.32,.45,.3,"water"],[.78,.4,.1,.3,"smoke"]]},
 web:{at:[.5,.6],air:["mote",8],fx:[[.51,.53,.14,.18,"beam"],[.67,.43,.05,.12,"smoke"]]},
 office:{at:[.5,.35],air:["mote",14],fx:[[.56,.28,.12,.18,"beam"]]},
 staff:{at:[.5,.18],air:["mote",20],fx:[[.1,.36,.14,.26,"smoke"],[.42,.14,.14,.16,"smoke"],[.62,.16,.18,.2,"beam"]]},
 "pronto-room":{at:[.5,.4],air:["mote",18],fx:[[.5,.09,.09,.09,"beam"],[.5,.45,.4,.35,"beam"]]},
 "margine-room":{at:[.45,.5],air:["mote",14],fx:[[.43,.28,.05,.09,"beam"],[.5,.6,.45,.35,"beam"]]},
 menu:{at:[.45,.6],air:["mote",14],fx:[[.3,.36,.12,.26,"smoke"],[.51,.3,.07,.26,"smoke"]]}};
const src=n=>`${DIR}${n}.webp`,small=n=>`${DIR}${n}-s.webp`;

const VS="attribute vec2 p;varying vec2 q;void main(){q=p*.5+.5;q.y=1.-q.y;gl_Position=vec4(p,0,1);}";
const FS=`precision highp float;varying vec2 q;uniform sampler2D s;uniform vec4 r[4];uniform float k[4];uniform vec4 crop;uniform float t,zoom;uniform vec2 ptr;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=crop.xy+((q-.5)/zoom+.5+ptr*.012)*crop.zw;vec2 o=vec2(0);float g=1.;
for(int i=0;i<4;i++){if(k[i]<.5)continue;vec2 e=(u-r[i].xy)/r[i].zw;float a=1.-smoothstep(.45,1.,length(e));if(a<=0.)continue;
if(k[i]<1.5){o+=a*.0035*vec2(sin(u.y*150.+t*1.7+n(u*22.)*5.),.5*sin(u.x*60.-t*1.1));g+=a*.12*(n(vec2(u.x*50.,u.y*110.-t*.9))-.45);}
else if(k[i]<2.5)o+=a*.009*(vec2(n(vec2(u.x*13.,u.y*13.+t*.55)),n(vec2(u.x*13.+7.,u.y*13.+t*.5)))-.5);
else if(k[i]<3.5)g+=a*.28*sin(t*.8)*sin(t*.8);
else g+=a*.5*(n(u*vec2(26.,40.)+vec2(t*.5,t*.35))*n(u*vec2(31.,22.)-vec2(t*.4,t*.3))-.22);}
vec3 c=texture2D(s,u+o).rgb;float warm=smoothstep(.45,.9,c.r)*smoothstep(.12,.4,c.r-c.b);
c*=g*(1.+.5*warm*(n(vec2(u.x*70.+t*1.3,u.y*110.-t*.7))-.45));gl_FragColor=vec4(c,1);}`;

/* the picture as a WebGL canvas; null when it can't be done */
function glStage(img,a){
 const c=document.createElement("canvas"),gl=c.getContext("webgl",{failIfMajorPerformanceCaveat:true,antialias:false});if(!gl)return null;
 const P=gl.createProgram();
 for(const[T,S]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const x=gl.createShader(T);gl.shaderSource(x,S);gl.compileShader(x);gl.attachShader(P,x)}
 gl.bindAttribLocation(P,0,"p");gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))return null;gl.useProgram(P);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 for(const x of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,x,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const at=x=>gl.getUniformLocation(P,x),R=[],K=[];
 for(let i=0;i<4;i++){const f=a.fx[i];R.push(...(f?f.slice(0,4):[0,0,1,1]));K.push(f?KIND[f[4]]:0)}
 gl.uniform4fv(at("r"),R);gl.uniform1fv(at("k"),K);
 const T=at("t"),Z=at("zoom"),Q=at("ptr"),C=at("crop"),ratio=img.naturalWidth/img.naturalHeight;
 return{c,
  // cover the box, like object-fit; no point drawing more pixels than the picture has
  size(w,h){const s=Math.min(devicePixelRatio||1,img.naturalWidth/w,2),W=c.width=Math.max(1,Math.round(w*s)),H=c.height=Math.max(1,Math.round(h*s)),
   b=w/h,cw=Math.min(1,b/ratio),ch=Math.min(1,ratio/b);gl.viewport(0,0,W,H);gl.uniform4f(C,(1-cw)*a.at[0],(1-ch)*a.at[1],cw,ch)},
  draw(t,px,py){gl.uniform1f(T,t);gl.uniform1f(Z,1.05+.03*Math.sin(t*.12));gl.uniform2f(Q,px,py);gl.drawArrays(gl.TRIANGLES,0,3)},
  free(){const x=gl.getExtension("WEBGL_lose_context");x&&x.loseContext()}}}

/* motes in the candlelight, bubbles in the tank */
function air([kind,num]){const c=document.createElement("canvas"),x=c.getContext("2d"),r=Math.random,tank=kind=="bubble";let W=1,H=1;
 const mk=first=>({x:tank?.3+r()*.65:r(),y:tank?.52-(first?r()*.5:0):r(),v:.4+r(),z:.6+r()*1.6,p:r()*9,l:first?r()*.6:0}),A=Array.from({length:num},()=>mk(true));
 return{c,size(w,h){W=c.width=Math.round(w);H=c.height=Math.round(h)},
  draw(t){x.clearRect(0,0,W,H);x.fillStyle=tank?"#bff1f5":"#ffe2a8";
   A.forEach((e,i)=>{e.l+=.02*e.v;if(e.l>=1){A[i]=mk(false);return}
    e.y-=(tank?.002:.0003)*e.v;e.x+=Math.sin(t*(tank?3:.5)+e.p)*(tank?.0018:.0007);
    x.globalAlpha=Math.min(1,e.l*5)*(1-e.l)*(tank?.9:.45);x.beginPath();x.arc(e.x*W,e.y*H,e.z,0,7);x.fill()})}}}

function paint(box,name){const a=ART[name],img=new Image();box.classList.add("epic");
 img.alt="";img.decoding="async";img.style.objectPosition=`${a.at[0]*100}% ${a.at[1]*100}%`;img.src=src(name);box.append(img);
 if(!calm())img.decode().then(()=>{if(box.isConnected&&img.isConnected)animate(box,img,a)}).catch(()=>{}); // the plain picture stays
 return img}
function animate(box,img,a){let g=null;try{g=glStage(img,a)}catch(e){}
 if(!g)return;
 const d=air(a.air),size=()=>{const w=box.clientWidth,h=box.clientHeight;if(w&&h){g.size(w,h);d.size(w,h)}};
 size();g.draw(0,0,0);box.append(g.c,d.c);
 const ro=new ResizeObserver(size);ro.observe(box);
 let seen=true;const io=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting});io.observe(box);
 let px=0,py=0,tx=0,ty=0,last=0,slow=0,n=0;
 const move=e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5};addEventListener("pointermove",move,{passive:true});
 let on=true;const end=()=>{if(!on)return;on=false;ro.disconnect();io.disconnect();removeEventListener("pointermove",move);g.c.remove();d.c.remove();g.free()};
 g.c.addEventListener("webglcontextlost",end);
 // about 30 frames a second is plenty for candlelight and kinder to the battery; a phone that can't manage 10 goes back to the still
 const loop=ms=>{if(!on)return;if(!img.isConnected)return end();requestAnimationFrame(loop);if(document.hidden||!seen){last=0;return}
  const gap=ms-last;if(gap<30)return;if(last&&n<60){n++;if(gap>100&&++slow>20)return end()}last=ms;
  px+=(tx-px)*.08;py+=(ty-py)*.08;g.draw(ms/1000,px,py);d.draw(ms/1000)};
 requestAnimationFrame(loop)}

/* the tag. Screens redraw all their HTML on every tap, so the newest stage of each picture is kept and moved into the new page:
   the picture carries on instead of starting again. */
const kept={};
customElements.define("epic-still",class extends HTMLElement{connectedCallback(){const n=this.getAttribute("name");if(!ART[n]||this.firstChild)return;
 this.setAttribute("aria-hidden","true");const old=kept[n];
 if(old&&old.querySelector("canvas"))return this.append(old);
 const b=kept[n]=document.createElement("div");this.append(b);paint(b,n)}});
// which still goes behind a page header (SAMUI.head), by route; the credit tutorial has its own photo
const PAGES=[["books",/^#sam-books/],["learn",/^#sam-learn(-\d+)?$/],["daily",/^#sam-daily/],["room",/^#sam-room/],["web",/^#sam-web/],["office",/^#sam-blake/]];
const header=()=>{const p=PAGES.find(([,re])=>re.test(location.hash));return p?`<epic-still name="${p[0]}"></epic-still>`:""};
// a tab's title over its still
const band=(n,title)=>`<header class="ep-band"><epic-still name="${n}"></epic-still><h2 class="g-h">${title}</h2></header>`;
// a picture tile for the More page and Blake's office: the still, a name and a few words
const tile=(n,title,sub,attr)=>{const t=attr[0]=="#"||/^https/.test(attr)?"a":"button";
 return`<${t} ${t=="a"?`href="${attr}"`:attr} class="w-mode ep-tile"><img src="${small(n)}" alt="" width="440" height="248" loading="lazy" decoding="async"><b>${title}</b><span>${sub}</span></${t}>`};
return{paint,src,header,band,tile}})();
