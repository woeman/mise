/* Mise — shared helpers (taken from Margin): escaping, random picks, number formatting, multiple-choice builder */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const nf=(x,d=2)=>Number(x).toLocaleString("en-AU",{minimumFractionDigits:d,maximumFractionDigits:d});
const $$=(x,d=2)=>(x<0?"−$":"$")+nf(Math.abs(x),d);
const pct=(x,d=2)=>(x<0?"−":"")+nf(Math.abs(x),d)+"%";
const co=n=>n===1?"":n;
const tidy=n=>String(+n.toFixed(2));
const g1=n=>Number.isInteger(n)?n.toLocaleString("en-AU"):nf(n,1);
const loc=n=>n.toLocaleString("en-AU");
function mk(q,right,wrong,x){const o=[right];for(const w of wrong){if(o.length>3)break;if(w!=null&&!o.includes(w))o.push(w)}shuf(o);return{q,o,a:o.indexOf(right),x}}
