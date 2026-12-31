/* Chapters, search, program/Python switch, glossary, self-test, saving files. */
"use strict";
(()=>{
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)],B=document.body;
const mem={get(k){try{return JSON.parse(localStorage.getItem("los-"+k))}catch(e){return null}},set(k,v){try{localStorage.setItem("los-"+k,JSON.stringify(v))}catch(e){}}};
const toyDone=new WeakSet();let cur=null,seen=new Set(mem.get("seen")||[]);
/* program or Python */
const track=t=>{B.dataset.track=t;$$(".switch button").forEach(b=>b.setAttribute("aria-selected",b.dataset.set===t));mem.set("track",t)};
document.addEventListener("click",e=>{const b=e.target.closest(".switch button");if(!b)return;const y=b.getBoundingClientRect().top;track(b.dataset.set);scrollBy(0,b.getBoundingClientRect().top-y);wake()});
/* chapters */
const ids=new Set(["start",...GUIDE.order]);
const fold=v=>$$(".scrollx>table",v).forEach(t=>{t.classList.remove("stack");if(innerWidth<=640&&(t.scrollWidth>t.parentElement.clientWidth+2||$$("thead th",t).length>=3&&t.offsetHeight>520))t.classList.add("stack")});
const script=s=>new Promise((ok,no)=>{const x=document.createElement("script");x.src=at$(s);x.onload=ok;x.onerror=no;document.head.append(x)});
const tool=async(h,js,k)=>{h.textContent="Loading…";try{for(const s of js)await script(s);h.textContent="";Toy[k](h)}catch(e){h.textContent="This tool could not be loaded. Please reload the page.";toyDone.delete(h)}};   // only when this chapter is opened
function wake(){const v=$("#"+cur);if(!v)return;fold(v);drawCharts(v);[["#conv","conv"],["#res","res"],["#toy-fit","fit"],["#toy-share","share"],["#toy-gas","gas"],["#toy-hill","hill"],["#toy-moco","moco"],["#map","map"]].forEach(([q,k])=>{const h=$(q,v);if(h&&!toyDone.has(h)){toyDone.add(h);if(k==="conv")tool(h,["c3d.js","convert.js"],k);else if(k==="res")tool(h,["osim.js","results.js"],k);else Toy[k](h)}});const s=cur==="start"?$("#herobox"):$(".stage .sbox",v);if(s)V3.mount(s,cur==="start"?"hero":s.parentElement.dataset.scene);else V3.unmount();labView(v)}
/* the 3D leg of "Marker numbers and placement": loaded when that chapter opens, removed when it closes, so that a phone keeps its memory */
let labOn=false;
async function labView(v){const h=$(".lab-host",v);if(!h){if(labOn){labOn=false;Lab.unmount()}return}if(labOn||h.dataset.busy)return;h.dataset.busy=1;h.textContent="Loading the 3D view…";
 try{if(!$("#labcss")){const l=document.createElement("link");l.id="labcss";l.rel="stylesheet";l.href=at$("lab/lab.css");const ok=new Promise((y,n)=>{l.onload=y;l.onerror=n});document.head.append(l);await ok}
  if(!window.THREE)await script("vendor/three.min.js");if(typeof Lab==="undefined")await script("lab/lab.js");delete h.dataset.busy;if(v.id!==cur){h.textContent="";return}h.textContent="";labOn=true;Lab.mount(h,"lab/")}
 catch(e){delete h.dataset.busy;h.textContent="The 3D view could not be loaded. Please reload the page."}}
function show(id,jump){
 let sub=null;if(!ids.has(id)){const t=document.getElementById(id),v=t&&t.closest(".view");if(v){sub=t;id=v.id}else id="start"}
 if(cur!==id){$$("main>.view").forEach(v=>{if(v.id===id)v.removeAttribute("hidden");else v.setAttribute("hidden","until-found")});cur=id;B.classList.toggle("home",id==="start");seen.add(id);mem.set("seen",[...seen]);
  $$("#rail a").forEach(a=>{const k=a.getAttribute("href").slice(1);k===id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");a.classList.toggle("seen",seen.has(k))});
  const h=$("h1",$("#"+id));document.title=id==="start"?"Learn OpenSim: interactive guide to OpenSim 4.6":h.textContent.trim()+" · Learn OpenSim";const a=$("#rail a[aria-current]");if(a&&a.offsetParent){const r=$("#rail");r.scrollTop=a.offsetTop-r.clientHeight/2}
  if(jump!==false){scrollTo(0,0);if(jump&&id!=="start")h.focus({preventScroll:true})}wake()}
 menu(false);popClose();if(sub)sub.scrollIntoView({block:"start"})}
const go=j=>show(decodeURIComponent(location.hash.slice(1))||"start",j);addEventListener("hashchange",()=>go(true));
$$("main>.view").forEach(v=>v.addEventListener("beforematch",()=>{history.replaceState(null,"","#"+v.id);show(v.id,false)}));
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute("href")===location.hash){e.preventDefault();show(a.getAttribute("href").slice(1),true);scrollTo(0,0)}});
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{const v=$("#"+cur);fold(v);drawCharts(v);if(cur==="test")quizFigs(v)},160)});
/* contents on small screens */
const pop=$("#pop");
const menu=o=>{B.classList.toggle("menu",o);$("#menubtn").setAttribute("aria-expanded",o)};$("#menubtn").onclick=()=>menu(!B.classList.contains("menu"));addEventListener("keydown",e=>{if(e.key==="Escape"){menu(false);popClose()}});
/* start page */
const LT=["35 markers on the skin, seen by cameras 200 times per second. This is all that was measured of the movement.","OpenSim finds the pose in which the model's own markers (pink) come closest to the measured ones (blue): the joint angles (1 to 8).","The force plates under the two belts measure the force of the floor on each foot, its direction and where: the ground reaction force. From this follow the joint moments (9 and 10).","The muscle forces that could produce these moments. Static optimization shares the load so that the total effort is smallest. Red means active. Estimate muscle forces (11).","The force between femur and tibia at the left knee. It comes from the ground reaction force and, for the larger part, from the muscles that cross the joint. Compute the knee joint reaction force (12)."];
const lay=$("#layer"),setL=v=>{lay.value=v;$$(".layers button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.l==v));$("#layertext").textContent=LT[v];V3.level=+v;V3.hero(+v)};lay.oninput=()=>setL(lay.value);$$(".layers button").forEach(b=>b.onclick=()=>setL(b.dataset.l));
/* terms: the explanation opens when the mouse rests on a term, on click or tap, and with the keyboard */
let popOn=null,popPin=false,popT=0;
const popClose=()=>{clearTimeout(popT);if(popOn)popOn.removeAttribute("aria-describedby");popOn=null;popPin=false;pop.hidden=true};
const popShow=(t,pin)=>{clearTimeout(popT);popPin=pin;if(popOn!==t||pop.hidden){if(popOn)popOn.removeAttribute("aria-describedby");popOn=t;const k=t.dataset.t;pop.textContent="";pop.append(el("b",{text:k.startsWith("pelvis_")?k:k[0].toUpperCase()+k.slice(1)}),el("span",{text:GUIDE.gloss[k]||""}),el("a",{href:"#t-"+k.toLowerCase().replace(/[^a-z0-9]+/g,"-"),text:"All terms"}));t.setAttribute("aria-describedby","pop");pop.hidden=false}
 const R=[...t.getClientRects()],r=R[0]||t.getBoundingClientRect(),z=R[R.length-1]||r,w=Math.min(330,document.documentElement.clientWidth-24);pop.style.width=w+"px";pop.style.left=Math.max(12,Math.min(document.documentElement.clientWidth-w-12,r.left))+"px";const h=pop.offsetHeight;pop.style.top=(z.bottom+h+12>innerHeight&&r.top-h-8>0?r.top-h-6:z.bottom+6)+scrollY+"px"};
document.addEventListener("click",e=>{const t=e.target.closest(".term");if(t){popOn===t&&popPin&&!pop.hidden?popClose():popShow(t,true);return}if(!pop.contains(e.target)||e.target.closest("a"))popClose()});
document.addEventListener("pointerover",e=>{if(e.pointerType!=="mouse")return;const t=e.target.closest(".term");if(t){if(popPin)return;clearTimeout(popT);popT=setTimeout(()=>popShow(t,false),popOn?60:180)}else if(pop.contains(e.target))clearTimeout(popT);else if(!popPin){clearTimeout(popT);if(popOn)popT=setTimeout(popClose,260)}});
document.addEventListener("focusin",e=>{const t=e.target.closest(".term");if(t&&t.matches(":focus-visible"))popShow(t,false);else if(!t&&!pop.contains(e.target)&&!popPin)popClose()});
document.addEventListener("keydown",e=>{const t=e.target.closest&&e.target.closest(".term");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();t.click()}});
/* search */
const find=$("#find"),q=$("#q"),hits=$("#hits");
const search=()=>{const w=q.value.toLowerCase().split(/\s+/).filter(x=>x.length>1);hits.textContent="";if(!w.length)return;const R=GUIDE.search.map(([id,t,hs,x])=>{let s=0;for(const a of w){const i=x.indexOf(a);if(t.toLowerCase().includes(a))s+=12;else if(hs.toLowerCase().includes(a))s+=6;else if(i>=0)s+=1+Math.min(4,x.split(a).length-1)*.6;else return null}const i=Math.max(0,x.indexOf(w[0])-50);return{id,t,s,x:x.slice(i,i+130)}}).filter(Boolean).sort((a,b)=>b.s-a.s).slice(0,12);
 if(!R.length){hits.append(el("li",{text:"Nothing found. Try one word, or look at Fix it."}));return}R.forEach(r=>{const a=el("a",{href:"#"+r.id},el("b",{text:r.t}),document.createTextNode("… "+r.x+" …"));a.onclick=()=>find.close();hits.append(el("li",{},a))})};
const open=()=>{find.showModal();q.value="";search();q.focus()};$("#findbtn").onclick=open;q.oninput=search;addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea/i.test(document.activeElement.tagName)){e.preventDefault();open()}});
q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();const a=$("a",hits);if(a){find.close();location.hash=a.getAttribute("href")}}});
/* problems */
const fq=$("#fixq");fq.oninput=()=>{const w=fq.value.toLowerCase().split(/\s+/).filter(x=>x.length>1);let n=0;$$(".fixlist section").forEach(s=>{let k=0;$$("details",s).forEach(d=>{const t=d.textContent.toLowerCase(),ok=w.every(a=>t.includes(a));d.hidden=!ok;d.open=ok&&w.length>0;ok&&k++});s.hidden=!k;n+=k});$("#fixn").textContent=w.length?(n?n+(n===1?" entry":" entries"):"Nothing found. Try another word for what you see."):""};
/* copy and save. The practice files are packed into one zip here, in the browser */
const crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})(),crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return~c>>>0};
async function zip(files){const head=(a,n)=>{const v=new DataView(new ArrayBuffer(n));let o=0;a.forEach(([x,s])=>{s===4?v.setUint32(o,x,true):v.setUint16(o,x,true);o+=s});return new Uint8Array(v.buffer)},out=[],dir=[],E=new TextEncoder(),d=new Date(),day=(d.getFullYear()-1980<<9)|(d.getMonth()+1<<5)|d.getDate();let at=0,dl=0;
 for(const[name,data]of files){const n=E.encode(name),c=crc(data);let b=data,m=0;if(window.CompressionStream)try{b=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());m=8}catch(x){b=data;m=0}
  const s=[[20,2],[2048,2],[m,2],[0,2],[day,2],[c,4],[b.length,4],[data.length,4],[n.length,2],[0,2]];out.push(head([[0x04034b50,4],...s],30),n,b);const h=head([[0x02014b50,4],[20,2],...s,[0,2],[0,2],[0,2],[0,4],[at,4]],46);dir.push(h,n);dl+=46+n.length;at+=30+n.length+b.length}
 return new Blob([...out,...dir,head([[0x06054b50,4],[0,2],[0,2],[files.length,2],[files.length,2],[dl,4],[at,4],[0,2]],22)],{type:"application/zip"})}
let sv;const saver=()=>sv||(sv=claude.use("downloads").catch(()=>null));if(window.claude&&claude.use)saver();
const SAVED="Saved. Unpack it into one folder. README.txt says what to do.";
window.losSave=async(name,files)=>{try{const blob=await zip(files);
  if(window.claude){const d=await Promise.race([saver(),new Promise(o=>setTimeout(()=>o(null),9000))]);if(!d)return"Saving does not work in this view. Open the guide in a browser on claude.ai while you are signed in.";await d.save({filename:name,data:blob});return SAVED}
  const u=URL.createObjectURL(blob),b=el("a",{href:u});b.setAttribute("download",name);document.body.append(b);b.click();b.remove();setTimeout(()=>URL.revokeObjectURL(u),4e3);return SAVED}
 catch(x){return x&&x.code==="declined"?"Nothing was saved.":x&&x.code==="host_unavailable"?"This app cannot save files. Open the guide in a browser.":"The files could not be saved. Please try again."}};
/* pictures of the program, enlarged */
document.addEventListener("click",e=>{const z=e.target.closest(".zoom");if(!z)return;const i=$("img",z.parentElement),d=$("#big"),b=$("div",d);b.textContent="";b.append(el("img",{src:i.src,alt:i.alt}));d.showModal();b.scrollTo(0,0)});
document.addEventListener("click",async e=>{const c=e.target.closest(".copy");if(c){const p=$("pre",c.parentElement);try{await navigator.clipboard.writeText(p.textContent);c.textContent="Copied"}catch(x){const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);c.textContent="Selected, now copy"}setTimeout(()=>c.textContent="Copy",2200)}
 const s=e.target.closest(".zip");if(s){const k=s.dataset.kind,old=s.textContent,name={prog:"opensim-practice-files.zip",py:"opensim-python-files.zip",second:"opensim-second-walk.zip",sheet:"opensim-check-sheet.zip",hand:"opensim-by-hand.zip"}[k],say=t=>{let p=s.parentElement.querySelector(".zipsay");if(!p){p=el("p",{class:"aside zipsay","aria-live":"polite"});s.after(p)}p.textContent=t};s.disabled=true;s.textContent="Packing…";
  let parts=null;try{parts=await Promise.all(GUIDE.files.filter(f=>f[0]===k).map(async f=>{const r=await fetch(at$(f[2]));if(!r.ok)throw new Error(f[2]);return[f[1],new Uint8Array(await r.arrayBuffer())]}))}catch(x){}
  let msg=parts?await losSave(name,parts):0;if(k==="sheet"&&msg===SAVED)msg="Saved. Unpack it and open check_sheet.csv in a spreadsheet program.";say(parts?msg:"The files could not be loaded. Please try again.");s.disabled=false;s.textContent=old}});
/* begin */
$$("main table").forEach(t=>{if(!t.closest(".check,.scrollx")){const w=el("div",{class:"scrollx"});t.replaceWith(w);w.append(t)}const H=$$("thead th",t).map(h=>h.textContent.trim());if(H.length)$$("tbody tr",t).forEach(r=>[...r.children].forEach((c,i)=>{if(H[i]&&!c.dataset.l&&r.children.length===H.length)c.dataset.l=H[i]}))});
track(mem.get("track")==="py"?"py":"prog");setL(3);go(false);
fetch(at$("data/charts.json")).then(r=>r.json()).then(d=>{D=d;wake()}).catch(()=>{$$("figure.chart").forEach(f=>f.textContent="The chart data could not be loaded.")});
})();

