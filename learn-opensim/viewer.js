/* The 3D view. One canvas that moves to whichever chapter is open. Data: data/view.json (see "How this guide was made"). */
"use strict";
const V3={ready:null,mount:null};
(()=>{
let T,W,rd,scene,cam,ctl,raf=0,box=null,cfg=null,last=0,u=0,playing=true,dirty=true,G={},ui=null,spin=null,bar=null,near=1;
const COL={bone:0xefe9dc,meas:0x4d74ff,model:0xff4f9a,track:0xffd91a,force:0x2fd07f,load:0xffb52e,rest:0x8f8b82,full:0xf0291a,err:0xffffff};let lin;
const still=matchMedia("(prefers-reduced-motion: reduce)");
const b16=s=>{const b=atob(s),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return a.buffer};
const script=s=>new Promise((ok,no)=>{const x=document.createElement("script");x.src=at$(s);x.onload=ok;x.onerror=()=>no(new Error(s));document.head.append(x)});
const LAND=/^(ASIS|PSIS|KNEE|MAL|C7)/,CENT=/^(HJC|KJC|AJC)/;
const WHAT={ASIS:"front of the pelvis",PSIS:"back of the pelvis",C7:"seventh cervical vertebra (C7)",STERNUM:"breastbone",ACROM:"shoulder",TROCH:"lateral hip (trochanter)",THIGH:"thigh",KNEE_LAT:"lateral knee",KNEE_MED:"medial knee",SHANK:"shank",MAL_LAT:"lateral ankle",MAL_MED:"medial ankle",HEEL:"heel",MTP1:"big-toe joint",MTP5:"little-toe joint",HJC:"hip centre (calculated)",KJC:"knee centre (calculated)",AJC:"ankle centre (calculated)"};
const what=n=>{const k=Object.keys(WHAT).filter(k=>n.startsWith(k)).sort((a,b)=>b.length-a.length)[0],s=n.endsWith("_R")?"right ":n.endsWith("_L")?"left ":"";return s+(WHAT[k]||n)};
const job=n=>CENT.test(n)?"Calculated from other markers. Used for the bone lengths.":LAND.test(n)?"An anatomical landmark. It sets the size of the bones and the joint centres.":"A tracking marker. It follows the segment; its exact place is not important.";
async function load(){
 if(V3.ready)return V3.ready;
 return V3.ready=(async()=>{
  if(!window.THREE)await script("vendor/three.min.js");if(!THREE.OrbitControls)await script("vendor/OrbitControls.js");
  T=THREE;lin=c=>new T.Color(c).convertSRGBToLinear();W=await(await fetch(at$("data/view.json"))).json();
  rd=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});rd.setPixelRatio(Math.min(devicePixelRatio||1,2));rd.outputEncoding=T.sRGBEncoding;
  scene=new T.Scene();cam=new T.PerspectiveCamera(30,1,.05,40);ctl=new T.OrbitControls(cam,rd.domElement);ctl.enableZoom=false;ctl.enablePan=false;ctl.maxPolarAngle=Math.PI*.56;ctl.addEventListener("change",()=>dirty=true);ctl.addEventListener("start",()=>{spin=null});
  scene.add(new T.HemisphereLight(0xffffff,0x24327c,.78));const a=new T.DirectionalLight(0xfff4e2,.95);a.position.set(2.5,4,3);scene.add(a);const c=new T.DirectionalLight(0x4d6dff,.8);c.position.set(-3,1.5,-2.5);scene.add(c);
  /* bones */
  const mat=new T.MeshStandardMaterial({color:lin(COL.bone),roughness:.82,metalness:0});G.mat=mat;G.matD=new T.MeshStandardMaterial({color:lin(0x7c7f9e),roughness:.9});G.bones={};
  W.meshes.forEach(m=>{const q=new Uint16Array(b16(m.v)),f=new Uint16Array(b16(m.f)),p=new Float32Array(q.length);for(let i=0;i<q.length;i++)p[i]=m.lo[i%3]+q[i]/65535*(m.hi[i%3]-m.lo[i%3]);const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(f,1));g.computeVertexNormals();const o=new T.Mesh(g,mat);scene.add(o);G.bones[m.body]=o});
  const P=k=>{const s=W[k]||W.sweep[k],p=new Int16Array(b16(s.p)),q=new Int16Array(b16(s.q));s.P=Float32Array.from(p,v=>v/1e4);s.Q=Float32Array.from(q,v=>v/32767)};["walk","stand","generic","scaled",...Object.keys(W.sweep)].forEach(P);
  const w=W.walk;w.M=Float32Array.from(new Int16Array(b16(w.measured)),v=>v/1e4);w.K=Float32Array.from(new Int16Array(b16(w.model)),v=>v/1e4);w.L=Float32Array.from(new Int16Array(b16(w.path)),v=>v/1e4);w.A=Float32Array.from(new Int16Array(b16(w.act)),v=>v/1e3);w.nm=w.names.length;w.np=w.points.reduce((a,b)=>a+b,0);
  /* dots: spheres, instanced */
  const sph=new T.SphereGeometry(1,20,14),dots=(c,n,o={})=>{const m=new T.InstancedMesh(sph,new T.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.5,emissive:lin(c),emissiveIntensity:.32},o)),n);m.frustumCulled=false;m.count=0;scene.add(m);return m};
  G.meas=dots(COL.meas,45);G.model=dots(COL.model,45);G.open=dots(COL.track,45);G.pt=dots(0xffffff,4);
  const cyl=new T.CylinderGeometry(1,1,1,7,1,true),rod=(c,n,basic)=>{const m=new T.InstancedMesh(cyl,basic?new T.MeshBasicMaterial({color:lin(c)}):new T.MeshStandardMaterial({color:0xffffff,roughness:.6}),n);m.frustumCulled=false;if(!basic){const k=new T.Color();for(let i=0;i<n;i++)m.setColorAt(i,k)}m.count=0;scene.add(m);return m};
  G.err=rod(COL.err,45,true);G.err.material.depthTest=false;G.err.material.transparent=true;G.err.renderOrder=3;G.pt.material.depthTest=false;G.pt.renderOrder=5;G.mus=rod(0xffffff,340);G.line=rod(0xffffff,60,true);G.lever=rod(0xffb52e,1,true);[G.line,G.lever].forEach(m=>{m.material.depthTest=false;m.material.transparent=true;m.renderOrder=4});
  const arrow=c=>{const g=new T.Group(),m=new T.MeshStandardMaterial({color:lin(c),roughness:.5,emissive:lin(c),emissiveIntensity:.35}),s=new T.Mesh(new T.CylinderGeometry(1,1,1,16),m),h=new T.Mesh(new T.ConeGeometry(1,1,22),m);g.add(s,h);g.visible=false;scene.add(g);g.set=(a,d,len,r)=>{const hl=Math.min(r*5.2,len*.4);g.position.copy(a);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);s.scale.set(r,len-hl,r);s.position.y=(len-hl)/2;h.scale.set(r*2.5,hl,r*2.5);h.position.y=len-hl/2;g.visible=len>.02};return g};
  G.arrow=arrow;G.force=arrow(COL.force);G.forceR=arrow(COL.force);G.load=arrow(COL.load);
  /* the two belts of the treadmill */
  G.belts=new T.Group();scene.add(G.belts);W.belts.forEach((b,i)=>{const s=new T.Shape(b.map(p=>new T.Vector2(p[0],-p[1]))),m=new T.Mesh(new T.ShapeGeometry(s),new T.MeshBasicMaterial({color:lin(i?0x1c2658:0x161f4c)}));m.rotation.x=-Math.PI/2;m.position.y=-.004;G.belts.add(m)});
  const xs=W.belts.flat().map(p=>p[0]),zs=W.belts.flat().map(p=>p[1]);G.bx=[Math.min(...xs),Math.max(...xs)];G.bz=[Math.min(...zs),Math.max(...zs)];
  G.tick=rod(0x5a69b0,16,true);G.disc=new T.Mesh(new T.RingGeometry(.62,.626,96),new T.MeshBasicMaterial({color:lin(0x3c4a99)}));G.disc.rotation.x=-Math.PI/2;scene.add(G.disc);
  new ResizeObserver(size).observe(rd.domElement.parentElement||document.body);addEventListener("resize",size);rd.domElement.addEventListener("webglcontextrestored",()=>{dirty=true});
  return true})().catch(e=>{V3.failed=e;console.error(e);throw e})}
const m4=()=>new T.Matrix4();let _m,_q,_v,_w,_s,_y;
function tools(){_m=m4();_q=new T.Quaternion();_v=new T.Vector3();_w=new T.Vector3();_s=new T.Vector3();_y=new T.Vector3(0,1,0)}
function dot(im,i,p,r){_m.compose(p,_q.identity(),_s.set(r,r,r));im.setMatrixAt(i,_m)}
function seg(im,i,a,b,r){_v.subVectors(b,a);const l=_v.length();if(l<1e-5){_m.makeScale(0,0,0);im.setMatrixAt(i,_m);return}_q.setFromUnitVectors(_y,_v.multiplyScalar(1/l));_w.addVectors(a,b).multiplyScalar(.5);_m.compose(_w,_q,_s.set(r,l,r));im.setMatrixAt(i,_m)}
const done=(im,n)=>{im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true};
function pose(s,f,sc){const n=W.bodies.length,k=Math.floor(f)%s.n,j=s.wrap?(k+1)%s.n:Math.min(k+1,s.n-1),t=f-Math.floor(f),a=new T.Quaternion(),b=new T.Quaternion();
 W.bodies.forEach((name,i)=>{const o=G.bones[name],p=(k*n+i)*3,q=(j*n+i)*3,P=s.P,Q=s.Q,x=(k*n+i)*4,y=(j*n+i)*4;o.position.set(P[p]+(P[q]-P[p])*t,P[p+1]+(P[q+1]-P[p+1])*t,P[p+2]+(P[q+2]-P[p+2])*t);a.set(Q[x],Q[x+1],Q[x+2],Q[x+3]);b.set(Q[y],Q[y+1],Q[y+2],Q[y+3]);o.quaternion.copy(a.slerp(b,t));const g=W.scale[name],z=sc??1;o.scale.set(1+(g[0]-1)*z,1+(g[1]-1)*z,1+(g[2]-1)*z)})}
const at=(A,n,k,j,t,i,o)=>{const p=(k*n+i)*3,q=(j*n+i)*3;return o.set(A[p]+(A[q]-A[p])*t,A[p+1]+(A[q+1]-A[p+1])*t,A[p+2]+(A[q+2]-A[p+2])*t)};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const hide=()=>{if(G.ax)Object.values(G.ax).forEach(a=>a.visible=false);["meas","model","open","pt","err","mus","line","lever","tick"].forEach(k=>G[k].count=0);G.force.visible=G.forceR.visible=G.load.visible=false;if(G.mods){G.cord.count=0;G.mods.children.forEach(o=>o.visible=false)}};
/* step 3: the person as an unchanged file would show them, then turned in two quarter turns. A.s runs from 0 (raw) to 2 (turned) */
const A={s:0,goal:0,walk:false,go:0};
const AXES={x:["x forward",0xff5d5d,"#ff8a8a"],y:["y up",0x35d07f,"#4fe096"],z:["z right",0x6d92ff,"#9db4ff"],lx:["lab x"],ly:["lab y"],lz:["lab z"]};
function axes(f){const w=W.walk,k=Math.floor(f)%w.n,j=(k+1)%w.n,t=f-Math.floor(f),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},v=new T.Vector3();
 if(!G.ax){G.ax={};G.axn={};for(const n in AXES){const c=AXES[n];G.ax[n]=G.arrow(c[1]||0xffffff);G.axn[n]=el("span",{class:"sside sax",text:c[0]});G.axn[n].style.color=c[2]||"#fff"}G.probe=[];W.bodies.forEach(n=>{const p=G.bones[n].geometry.attributes.position;for(let i=0;i<p.count;i+=20)G.probe.push([n,new T.Vector3().fromBufferAttribute(p,i)])})}
 /* raw file: the person's right, front and up stand in x, y and z; the first turn is about x, the second about y */
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Y,Z,X));q.premultiply(new T.Quaternion().setFromAxisAngle(X,-Math.PI/2*e(A.s))).premultiply(new T.Quaternion().setFromAxisAngle(Y,-Math.PI/2*e(A.s-1)));
 pose(w,f);const mid=new T.Vector3(0,.92,0).applyQuaternion(q),off=new T.Vector3(-mid.x,0,-mid.z);W.bodies.forEach(n=>{const o=G.bones[n];o.position.applyQuaternion(q);o.quaternion.premultiply(q)});
 let y=9;for(const[n,p]of G.probe){const o=G.bones[n];v.copy(p).multiply(o.scale).applyQuaternion(o.quaternion);y=Math.min(y,v.y+o.position.y)}off.y=-y;W.bodies.forEach(n=>G.bones[n].position.add(off));
 let m=0;w.names.forEach((n,i)=>{if(!CENT.test(n))dot(G.meas,m++,at(w.M,w.nm,k,j,t,i,v).applyQuaternion(q).add(off),.0165)});done(G.meas,m);
 const R=1.5,s=A.s>=2?A.go%.5:0,a=new T.Vector3();let i=0;for(let g=0;g<7;g++){const c=-R+g*.5,x=c-s+.5*(s>0);if(x<=R)seg(G.tick,i++,a.set(x,0,-R),v.set(x,0,R),.0025);seg(G.tick,i++,a.set(-R,0,c),v.set(R,0,c),.0025)}done(G.tick,i);
 const c=new T.Vector3(1,.004,-.8),b=mid.clone().add(off),put=(n,o,d,l,r)=>{G.ax[n].set(o,d,l,r);G.ax[n].end=o.clone().addScaledVector(d,l+.14)};put("x",c,X,.62,.013);put("y",c,Y,.62,.013);put("z",c,Z,.62,.013);put("lx",b,Z.clone().applyQuaternion(q),.5,.0075);put("ly",b,X.clone().applyQuaternion(q),.62,.0075);put("lz",b,Y.clone().applyQuaternion(q),1.08,.0075)}
function axisNames(){if(!G.axn)return;const on=cfg.set==="axes"&&box;for(const n in G.axn){const x=G.axn[n];if(!on){x.remove();continue}if(x.parentNode!==box)box.append(x);const p=G.ax[n].end.clone().project(cam),w=box.clientWidth,h=box.clientHeight,m=x.offsetWidth/2+6;x.style.left=Math.max(m,Math.min(w-m,(p.x+1)/2*w))+"px";x.style.top=Math.max(12,Math.min(h-low()-10,(1-p.y)/2*h))+"px"}}
/* step 1: four models that come with OpenSim, one joint moved at a time (data/models.json) */
let D=null;
const MODEL={
 arm:{j:{r_elbow_flex:["Elbow",40],r_shoulder_elev:["Shoulder",0,1.6,.17]},r:.0042},
 wrist:{j:{flexion:["Wrist flexion",0],deviation:["Deviation",0],pro_sup:["Rotation",0],MCP2_flex:["Finger",0]},r:.0014,cam:"front",skip:"humerus"},
 legs:{j:{knee_angle_r:["Knee",-40],hip_flexion_r:["Hip flexion",0],ankle_angle_r:["Ankle",0]},r:.0036},
 body:{j:{knee_angle_r:["Knee",40],hip_flexion_r:["Hip flexion",0],ankle_angle_r:["Ankle",0],elbow_flex_r:["Elbow",0]},r:.0036}};
async function models(){if(D)return;D=await(await fetch(at$("data/models.json"))).json();
 const f=new T.Matrix4();G.mods=new T.Group();scene.add(G.mods);
 G.cord=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7,1),new T.MeshStandardMaterial({color:lin(0xc8413a),roughness:.55}),620);G.cord.frustumCulled=false;G.cord.count=0;scene.add(G.cord);
 for(const k in D){const d=D[k];d.m={};
  for(const j in d.joints){const s=d.joints[j];s.P=Float32Array.from(new Int16Array(b16(s.p)),v=>v/1e4);s.Q=Float32Array.from(new Int16Array(b16(s.q)),v=>v/32767);s.L=Float32Array.from(new Int16Array(b16(s.l)),v=>v/1e4)}
  (d.meshes||[]).forEach(m=>{const q=new Uint16Array(b16(m.v)),p=new Float32Array(q.length);for(let i=0;i<q.length;i++)p[i]=m.lo[i%3]+q[i]/65535*(m.hi[i%3]-m.lo[i%3]);const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(new Uint16Array(b16(m.f)),1));g.computeVertexNormals();const o=new T.Mesh(g,G.mat);o.visible=false;G.mods.add(o);d.m[m.body]=o});
  if(!d.meshes)d.bodies.forEach(b=>d.m[b]=G.bones[b])}}
function model(){const d=D[cfg.model],s=d.joints[cfg.joint],f=Math.max(0,Math.min(1,(cfg.val-s.lo)/(s.hi-s.lo)))*(s.n-1),k=Math.min(s.n-2,Math.floor(f)),t=f-k,n=d.bodies.length,a=new T.Quaternion(),b=new T.Quaternion(),v=new T.Vector3(),w=new T.Vector3();
 for(const m in D)if(D[m].meshes)Object.values(D[m].m).forEach(o=>o.visible=m===cfg.model);W.bodies.forEach(x=>G.bones[x].visible=!d.meshes);
 d.bodies.forEach((x,i)=>{const o=d.m[x];if(!o)return;const p=(k*n+i)*3,q=(k*n+i)*4,P=s.P,Q=s.Q,e=n*3,g=n*4;o.scale.set(1,1,1);o.position.set(P[p]+(P[p+e]-P[p])*t,P[p+1]+(P[p+e+1]-P[p+1])*t,P[p+2]+(P[p+e+2]-P[p+2])*t);a.set(Q[q],Q[q+1],Q[q+2],Q[q+3]);b.set(Q[q+g],Q[q+g+1],Q[q+g+2],Q[q+g+3]);o.quaternion.copy(a.slerp(b,t))});
 let c=0,o=0;if(cfg.layers.muscles){const N=d.points.reduce((x,y)=>x+y,0);d.points.forEach(m=>{for(let i=0;i<m-1;i++){at(s.L,N,k,k+1,t,o+i,v);at(s.L,N,k,k+1,t,o+i+1,w);seg(G.cord,c++,v,w,MODEL[cfg.model].r)}o+=m})}done(G.cord,c)}
/* target and distance, so that the bones of the model fill the picture */
function frame(){const d=D[cfg.model],B=new T.Box3();model();d.bodies.forEach(x=>{const o=d.m[x];if(!o||x===MODEL[cfg.model].skip)return;o.updateMatrixWorld();B.expandByObject(o)});if(d.m.ground){B.expandByObject(d.m.ground)}const c=B.getCenter(new T.Vector3()),z=B.getSize(new T.Vector3());cfg.target=[c.x,c.y+z.y*.035,c.z];cfg.dist=z.y*2.3;cfg.need=Math.max(z.x,z.z)/z.y*1.1}
/* one picture */
function draw(){
 const L=cfg.layers,w=W.walk,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();hide();G.mat.transparent=!!cfg.ghost;G.mat.opacity=cfg.ghost||1;G.mat.depthWrite=!cfg.ghost;W.bodies.forEach(n=>G.bones[n].visible=L.bones!==false&&!(cfg.noarms&&ARM.test(n)));
 G.belts.visible=cfg.set==="walk"&&!cfg.bare;G.disc.visible=cfg.set!=="walk"&&!cfg.bare;
 if(cfg.set==="walk"){w.wrap=true;const f=u*w.n,k=Math.floor(f)%w.n,j=(k+1)%w.n,t=f-Math.floor(f);pose(w,f);
  const nT=9,span=G.bx[1]-G.bx[0],off=((1-u)*w.period*1.2)%(span/nT);for(let i=0;i<nT;i++){const x=G.bx[0]+(i*span/nT+off)%span;seg(G.tick,i,a.set(x,.001,G.bz[0]+.02),b.set(x,.001,G.bz[1]-.02),.0022)}done(G.tick,cfg.bare?0:nT);
  let nm=0,nk=0,ne=0;w.names.forEach((n,i)=>{if(CENT.test(n))return;const m=at(w.M,w.nm,k,j,t,i,a);if(L.meas)dot(G.meas,nm++,m,cfg.r||.0125);if(L.model){const q=at(w.K,w.nm,k,j,t,i,b);dot(G.model,nk++,q,(cfg.r||.0125)*.92);if(L.err)seg(G.err,ne++,m,q,.0028)}});done(G.meas,nm);done(G.model,nk);done(G.err,ne);
  const push=(f,c,shift,arrow)=>{const F=mix(f[k],f[j],t),on=c[k][0]||c[k][2],on2=c[j][0]||c[j][2],cp=on&&on2?mix(c[k],c[j],t):on?c[k]:c[j],mag=Math.hypot(...F);if(mag>80){a.set(cp[0],cp[1]+.003,cp[2]);if(L.stored)a.add(b.fromArray(shift));c0.fromArray(F).multiplyScalar(1/mag);arrow.set(a,c0,mag/1250,.0105)}return{F,cp,mag}},c0=new T.Vector3();if(L.force&&!L.one)push(w.forceR,w.copR,w.stored_shiftR,G.forceR);
  const{F,cp,mag}=L.force?push(w.force,w.cop,w.stored_shift,G.force):{mag:0};if(L.force&&mag>80){c.copy(c0);
   if(L.moment){const K=b.fromArray(mix(w.knee_at[k],w.knee_at[j],t)).clone(),d=c.clone(),foot=a.clone().addScaledVector(d,K.clone().sub(a).dot(d));for(let i=0;i<26;i++)seg(G.line,i,a.clone().addScaledVector(d,i*.045),a.clone().addScaledVector(d,i*.045+.024),.0022);done(G.line,26);seg(G.lever,0,foot,K,.0052);done(G.lever,1);dot(G.pt,0,K,.017);done(G.pt,1);
    const sx=(cp[0]-K.x)*F[1]-(cp[1]-K.y)*F[0];cfg.say&&cfg.say({lever:sx/Math.hypot(F[0],F[1]),mag,sag:sx})}}else cfg.say&&cfg.say(null);
  if(L.muscles){let n=0,o=0;const col=new T.Color(),r=lin(COL.rest),h=lin(COL.full);w.muscles.forEach((name,i)=>{const cnt=w.points[i],skip=!name.endsWith("_l")&&!L.right,ac=w.A[k*w.muscles.length+i]*(1-t)+w.A[j*w.muscles.length+i]*t;if(!skip)for(let p=0;p<cnt-1;p++){at(w.L,w.np,k,j,t,o+p,a);at(w.L,w.np,k,j,t,o+p+1,b);const q=Math.pow(Math.max(0,ac),.62);seg(G.mus,n,a,b,.0034+.008*q);G.mus.setColorAt(n,col.copy(r).lerp(h,q));n++}o+=cnt});done(G.mus,n)}
  if(L.load){const Q=mix(w.knee[k],w.knee[j],t),m=Math.hypot(...Q);c.fromArray(Q).multiplyScalar(1/m);b.fromArray(mix(w.knee_at[k],w.knee_at[j],t));const len=m/825/4.2*.62;G.load.set(b.clone().addScaledVector(c,-len),c,len,.0135);cfg.loadsay&&cfg.loadsay(m/825)}
 }else if(cfg.set==="stand"){pose(W.stand,0);let x=0,y=0,z=0,o=0;W.walk.names.forEach((n,i)=>{const lm=LAND.test(n),ce=CENT.test(n),tr=!lm&&!ce;if(cfg.only&&!cfg.only(n))return;a.fromArray(W.stand.measured[i]);if(L.meas&&!(ce&&L.nocentre))dot(G.meas,x++,a,cfg.pick===n?.021:cfg.r||.0135);if(L.model){b.fromArray(W.stand[L.rough&&tr?"rough":"model"][i]);if(tr)dot(G.open,o++,b,cfg.r||.0125);else dot(G.model,y++,b,cfg.r||.0125);if(L.err)seg(G.err,z++,a,b,.0028)}});done(G.meas,x);done(G.model,y);done(G.open,o);done(G.err,z)}
 else if(cfg.set==="morph"){const z=cfg.z??1,A=W.generic,B=W.scaled,n=W.bodies.length;pose(A,0,z);W.bodies.forEach((name,i)=>{const o=G.bones[name];for(const[k,ax]of[[0,"x"],[1,"y"],[2,"z"]])o.position[ax]=A.P[i*3+k]+(B.P[i*3+k]-A.P[i*3+k])*z})}
 else if(cfg.set==="generic"){pose(W.generic,0,0);let x=0,y=0;W.walk.names.forEach((n,i)=>{a.fromArray(W.generic.model[i]);if(LAND.test(n)||CENT.test(n))dot(G.model,x++,a,cfg.pick===n?.022:.0155);else dot(G.open,y++,a,cfg.pick===n?.022:.0125)});done(G.model,x);done(G.open,y)}
 else if(cfg.set==="models")model();
 else if(cfg.set==="sweep"){const s=W.sweep[cfg.joint];pose(s,Math.min(s.n-1.001,Math.max(0,(cfg.val-s.lo)/(s.hi-s.lo)*(s.n-1))))}
 else if(cfg.set==="axes")axes(u*w.n);
 rd.render(scene,cam);sides();axisNames()}
/* 'right' and 'left' under the feet of the person, where nothing moves */
function sides(){if(!cfg.sides||!box){if(G.lab)G.lab.forEach(x=>x.remove());return}if(!G.lab)G.lab=["right","left"].map(t=>el("span",{class:"sside",text:t}));const src=cfg.set==="stand"?W.stand.measured:W.generic.model,w=box.clientWidth,h=box.clientHeight,v=new T.Vector3(),q=["R","L"].map(S=>{v.fromArray(src[W.walk.names.indexOf("MTP5_"+S)]);v.y=cfg.sidey??.05;v.z+=S==="R"?.12:-.12;v.project(cam);return[(v.x+1)/2*w,(1-v.y)/2*h]}),show=Math.abs(q[0][0]-q[1][0])>90;G.lab.forEach((x,i)=>{if(x.parentNode!==box)box.append(x);x.style.display=show&&q[i][1]<h-low()-9?"":"none";x.style.left=q[i][0]+"px";x.style.top=q[i][1]+"px"})}
const CAM={side:[0,.02,1],lefty:[.66,.2,-.74],front:[1,.05,.02],back:[-1,.05,-.02],three:[.72,.16,.72],axes:[.8,.42,1],top:[.02,1,.05],left:[0,.02,-1]};
const free=()=>{if(G.name!=="hero"||!box)return null;const w=box.clientWidth,h=box.clientHeight;if(w/h>1.25)return null;const b=box.getBoundingClientRect(),a=document.querySelector(".htext").getBoundingClientRect().bottom-b.top,c=document.querySelector(".layers").getBoundingClientRect().top-b.top,f=Math.max(180,c-a);return{d:Math.max(1.98*h/(.536*f),1.25*h/(.536*w)),y:h/2-(a+c)/2-f*.02}};
const low=()=>bar&&bar.isConnected?bar.offsetHeight:0;
const offset=(w,h)=>{const f=free(),b=low();if(f)cam.setViewOffset(w,h,0,f.y,w,h);else if(cfg&&(cfg.shift||cfg.up||b))cam.setViewOffset(w,h,w/h>1.25?-w*(cfg.shift||0):0,h*(cfg.up||0)+b/2,w,h);else cam.clearViewOffset()};
function look(k,quick){const t=cfg.target||[0,.92,0],d=cfg.dist||4.4,v=new T.Vector3(...CAM[k]).normalize(),w=box.clientWidth,h=box.clientHeight,asp=w/h,fr=free(),m=(fr?fr.d:d*Math.max((cfg.need||.62)/asp,h/(h-low())))/near;ctl.target.set(...t);if(k==="top")ctl.maxPolarAngle=Math.PI;const to=ctl.target.clone().addScaledVector(v,m);if(quick||still.matches){cam.position.copy(to);ctl.update();dirty=true}else spin={a:cam.position.clone().sub(ctl.target),b:to.sub(ctl.target),t:0};offset(w,h)}
function size(){if(!box)return;const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;const c=rd.domElement,pr=rd.getPixelRatio(),fresh=!c.dataset.keep&&(c.width!==Math.floor(w*pr)||c.height!==Math.floor(h*pr));if(fresh)rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cfg&&offset(w,h);if(cfg&&G.name==="hero"){const f=free();if(f){const s=cam.position.clone().sub(ctl.target).setLength(f.d);cam.position.copy(ctl.target).add(s)}}dirty=true;if(fresh&&raf){dirty=false;draw()}}
let visible=true;const io=new IntersectionObserver(e=>{const x=e.filter(x=>x.target===box).pop();if(x){visible=x.isIntersecting;dirty=true}});
function tick(t){raf=requestAnimationFrame(tick);const dt=Math.min(.06,(t-last)/1000||0);last=t;if(!box||!visible||document.hidden)return;
 if(spin){spin.t=Math.min(1,spin.t+dt*2.1);const k=1-Math.pow(1-spin.t,3),s=spin.a.length()+(spin.b.length()-spin.a.length())*k,q=new T.Quaternion().setFromUnitVectors(spin.a.clone().normalize(),spin.b.clone().normalize()),z=new T.Quaternion().slerp(q,k);cam.position.copy(ctl.target).add(spin.a.clone().normalize().applyQuaternion(z).multiplyScalar(s));cam.lookAt(ctl.target);dirty=true;if(spin.t>=1)spin=null}
 if(cfg.set==="walk"&&playing){u=(u+dt/W.walk.period*(cfg.speed||.5))%1;Stride.set(u,"view");dirty=true}
 if(cfg.set==="axes"){if(A.s!==A.goal){A.s=still.matches?A.goal:A.goal>A.s?Math.min(A.goal,A.s+dt/1.5):Math.max(A.goal,A.s-dt/.8);cfg.tell();dirty=true}if(A.walk){u=(u+dt/W.walk.period*.5)%1;A.go+=dt*.6;dirty=true}}
 if(dirty){dirty=false;draw()}}
Stride.l.add((p,src)=>{if(src==="view"||p==null)return;u=((p%1)+1)%1;playing=false;ui&&ui();dirty=true});
/* scenes */
const btn=(t,f,on)=>{const b=el("button",{class:"sbtn",type:"button",text:t});if(on!=null)b.setAttribute("aria-pressed",on);b.onclick=()=>{f(b);dirty=true};return b};
const toggle=(t,k,after)=>btn(t,b=>{cfg.layers[k]=!cfg.layers[k];b.setAttribute("aria-pressed",cfg.layers[k]);after&&after()},!!cfg.layers[k]);
const LEG=/^(femur|tibia|patella|talus|calcn|toes)_l$/,ARM=/^(humerus|ulna|radius|hand)_/;
const S={
 hero:{set:"walk",dist:4.15,target:[0,.9,0],shift:.21,up:.085,need:.56,layers:{meas:true,model:true,bones:true,force:true,muscles:true,right:true},cam:"three",speed:.42},
 axes:{set:"axes",bare:true,dist:5.5,target:[.3,.86,-.2],need:1.25,cam:"axes",layers:{}},
 markers:{set:"stand",sides:true,dist:3.72,target:[0,.9,0],cam:"three",ghost:.3,layers:{meas:true},only:n=>!CENT.test(n),pickable:1,views:["front","left","side","back"]},
 models:{set:"models",cam:"three",layers:{muscles:true},bare:true,views:["side","front","back"]},
 generic:{set:"generic",sides:true,dist:3.3,target:[0,.84,0],cam:"three",ghost:.45,layers:{},pickable:1,views:["front","left","side","back"]},
 scale:{set:"morph",z:1,dist:3.7,cam:"front",layers:{},views:["front","left","side"]},
 stand:{set:"stand",dist:.95,target:[0,.5,0],cam:"front",need:.42,sidey:.31,r:.0072,noarms:true,sides:true,layers:{meas:true,model:true,err:true},only:n=>LAND.test(n)||CENT.test(n),views:["front","left","side","back"]},
 ik:{set:"walk",dist:2.25,target:[0,.56,0],cam:"left",need:.74,tint:true,layers:{meas:true,model:true,err:true,bones:true},views:["left","side","front"],r:.0078},
 force:{set:"walk",ghost:.42,dist:3.9,cam:"lefty",need:.8,target:[.05,.84,.05],layers:{meas:true,force:true},views:["left","front","top"]},
 moment:{set:"walk",dist:2.9,cam:"left",target:[.05,.62,0],need:.8,ghost:.4,layers:{force:true,one:true,moment:true},views:["left","front"]},
 muscles:{set:"walk",dist:2.7,cam:"left",target:[0,.62,0],need:.7,layers:{muscles:true,force:true,right:true,bones:true},views:["left","front","back"]}};
const VN={side:"Right",left:"Left",front:"Front",back:"Back",top:"Above"};
let turn=0,slide=null;
V3.mount=async(host,name)=>{
 const s=host.classList.contains("sbox")?host:host.querySelector(".sbox");if(!s||box===s||!S[name])return;const my=++turn;
 s.querySelectorAll(".sui,.sinfo,.sviews,.fail").forEach(n=>n.remove());
 try{await load();if(name==="models")await models()}catch(e){s.append(el("div",{class:"fail",text:"The 3D view cannot be shown in this browser. The text and the charts work without it."}));return}
 if(my!==turn||!s.isConnected||!s.clientWidth)return;s.querySelectorAll(".sui,.sinfo,.sviews,.fail").forEach(n=>n.remove());tools();if(box)io.unobserve(box);box=s;visible=true;io.observe(s);s.prepend(rd.domElement);cfg=Object.assign({},S[name],{layers:Object.assign({},S[name].layers)});G.name=name;near=1;W.bodies.forEach(n=>G.bones[n].material=cfg.tint&&!LEG.test(n)?G.matD:G.mat);if(cfg.set==="walk"){if(slide)Stride.l.delete(slide);slide=null;if(name==="hero")u=0;else Stride.set(u=.15,"view");A.go=0}spin=null;ctl.maxPolarAngle=Math.PI*.56;
 const info=el("div",{class:"sinfo","aria-live":"off"});bar=el("div",{class:"sui"});ui=null;
 if(cfg.set==="walk"&&name!=="hero"){playing=!still.matches;const p=btn("Pause",()=>{playing=!playing;ui()}),r=el("input",{type:"range",min:0,max:100,step:.5,value:u*100,"aria-label":"Point of the stride in percent"}),pc=el("output",{class:"spc",text:Math.round(u*100)+"% of the stride"});r.oninput=()=>{Stride.set(+r.value/100,"slider")};ui=()=>{p.textContent=playing?"Pause":"Play"};ui();const f=v=>{if(!r.isConnected){Stride.l.delete(f);return}if(v!=null&&document.activeElement!==r||playing)r.value=v*100;if(v!=null)pc.textContent=Math.round(v*100)%100+"% of the stride"};slide=f;Stride.l.add(f);bar.append(p,r,pc)}
 if(cfg.views){const v=el("div",{class:"sviews",role:"group","aria-label":"Look from"});let at=cfg.cam;cfg.views.forEach(k=>{const b=el("button",{type:"button",text:VN[k]});b.onclick=()=>look(at=k);v.append(b)});[["Closer",1.35],["Further",1/1.35]].forEach(([n,z])=>{const b=el("button",{type:"button",text:n,class:z>1?"z":""});b.onclick=()=>{const q=Math.max(.75,Math.min(3.4,near*z)),d=cam.position.clone().sub(ctl.target).multiplyScalar(near/q);near=q;cam.position.copy(ctl.target).add(d);ctl.update();dirty=true};v.append(b)});s.append(v)}
 if(name==="axes"){Object.assign(A,{s:0,goal:0,walk:false,go:0});u=.16;info.setAttribute("aria-live","polite");let said="";
  cfg.tell=()=>{const s=A.s,t=s<=0?"<b>File read without a change</b><br>The person lies on the back.":s<1?"<b>Quarter turn about x</b><br>The person stands up.":s<2?"<b>Quarter turn about y</b><br>The person turns to face along x.":"<b>Axes turned</b><br>The person stands along y and faces along x.";if(t!==said)info.innerHTML=said=t};cfg.tell();
  bar.append(btn("Walk",b=>{A.walk=!A.walk;b.textContent=A.walk?"Pause":"Walk"}),btn("Turn the axes",b=>{A.goal=A.goal?0:2;b.textContent=A.goal?"Back to the raw file":"Turn the axes"}))}
 if(name==="models"){const tabs=[...host.closest(".stage").querySelectorAll(".mtab")],txt=[...host.closest(".stage").querySelectorAll(".mtxt")],r=el("input",{type:"range",step:1,"aria-label":"Angle in degrees"}),js=el("div",{class:"sjoints"});let wide=false;const
  say=()=>{cfg.val=+r.value;info.innerHTML=`<code style="color:#fff">${cfg.joint}</code><br><b style="font-size:30px;font-stretch:120%">${fmt(cfg.val)}°</b>`;dirty=true},
  joint=k=>{const s=D[cfg.model].joints[k];cfg.joint=k;r.min=s.lo;r.max=s.hi;r.value=MODEL[cfg.model].j[k][1];js.querySelectorAll(".sbtn").forEach(b=>b.setAttribute("aria-pressed",b.dataset.j===k));say();const[,,far,up]=MODEL[cfg.model].j[k],was=wide;wide=!!far;if(far||was){frame();if(far){cfg.dist*=far;cfg.target[1]+=up}look(cfg.cam)}},
  pick=k=>{cfg.model=k;tabs.forEach(b=>b.setAttribute("aria-pressed",b.dataset.model===k));txt.forEach(x=>x.hidden=x.dataset.model!==k);js.replaceChildren(...Object.entries(MODEL[k].j).map(([j,[t]])=>{const b=btn(t,()=>joint(j),false);b.dataset.j=j;return b}));joint(Object.keys(MODEL[k].j)[0]);frame();near=1;cfg.cam=MODEL[k].cam||"three"};
  tabs.forEach(b=>b.onclick=()=>{pick(b.dataset.model);look(cfg.cam,true)});r.oninput=say;bar.append(js,toggle("Muscles","muscles"),r);pick(tabs.find(b=>b.getAttribute("aria-pressed")==="true").dataset.model)}
 if(name==="scale"){const r=el("input",{type:"range",min:0,max:1,step:.01,value:1,"aria-label":"From the average adult to the example person"}),say=()=>{cfg.z=+r.value;info.innerHTML=r.value<.02?"<b>The model as it comes</b>, 75 kg":r.value>.98?"<b>The example person</b>, 84 kg":"on the way";dirty=true};r.oninput=say;bar.append(el("span",{text:"Model"}),r,el("span",{text:"Person"}));say()}
 if(name==="stand"){const Z={Knees:[.95,.5,.42,.31],Pelvis:[1.05,1,.42,.79],Ankles:[.95,.14,.42,0],"Whole body":[3.9,.92,1.02,.05]},zb=Object.keys(Z).map(k=>btn(k,b=>{zb.forEach(x=>x.setAttribute("aria-pressed",x===b));const all=k==="Whole body";cfg.noarms=!all;[cfg.dist,cfg.target,cfg.need,cfg.sidey]=[Z[k][0],[0,Z[k][1],0],Z[k][2],Z[k][3]];near=1;look("front")},k==="Knees"));bar.append(...zb,btn("Tracking markers",b=>{const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on);cfg.only=on?null:S.stand.only},false))}
 if(name==="ik")bar.append(toggle("Errors","err"),toggle("Bones","bones"));
 if(name==="force")bar.append(btn("As stored in the file",b=>{const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on);cfg.layers.stored=on;Object.assign(cfg,on?{dist:4.6,need:1.2,target:[.75,.62,.3]}:{dist:3.9,need:.8,target:[.05,.84,.05]});near=1;look(cfg.cam);info.innerHTML=on?"<b>Almost 2 m away from the feet.</b> The origin of both plates has the wrong sign in the file.":""},false));
 if(name==="moment")cfg.say=o=>{info.innerHTML=o?`Ground reaction force <b>${fmt(o.mag)} N</b> × moment arm <b>${fmt(Math.abs(o.lever)*100,1)} cm</b><br>= <b>${fmt(Math.abs(o.sag))} N·m</b>, tends to ${o.sag<0?"flex":"extend"} the knee`:"No force under the foot, or almost none."};
 if(name==="muscles"){bar.append(toggle("Bones","bones"),toggle("Force","force"));const a=lin(COL.rest),b=lin(COL.full),c=q=>"#"+a.clone().lerp(b,Math.pow(q,.62)).convertLinearToSRGB().getHexString();info.innerHTML=`Activation<span class="scale" style="background:linear-gradient(90deg,${[0,.05,.1,.2,.35,.5,.75,1].map(q=>c(q)+" "+100*q+"%").join(",")})"></span><span class="scalet"><i>0, inactive</i><i>0.5</i><i>1, full</i></span>`}
 if(cfg.pickable){info.textContent="Tap a marker.";rd.domElement.onclick=e=>{if(!cfg.pickable)return;const b=rd.domElement.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,src=cfg.set==="stand"?W.stand.measured:W.generic.model;let best=26,n=null;const v=new T.Vector3();W.walk.names.forEach((m,i)=>{if(cfg.only&&!cfg.only(m))return;v.fromArray(src[i]).project(cam);const d=Math.hypot((v.x+1)/2*b.width-x,(1-v.y)/2*b.height-y);if(d<best){best=d;n=m}});cfg.pick=n;info.innerHTML=n?`<b>${n}</b>, ${what(n)}<br>${job(n)}`:"Tap a marker.";dirty=true}}else rd.domElement.onclick=null;
 s.append(info);if(bar.children.length)s.append(bar);else bar=null;size();look(cfg.cam,true);if(name==="hero")V3.hero(V3.level??3);if(!raf)raf=requestAnimationFrame(tick);draw();dirty=true};
V3.hero=l=>{V3.level=l;if(!cfg||G.name!=="hero")return;playing=!still.matches;Object.assign(cfg.layers,{meas:l<4,model:l===1,bones:l>0,force:l>=2,muscles:l>=3,load:l===4});cfg.r=l===0?.0155:.0125;dirty=true};
V3.unmount=()=>{turn++;box=null};
/* for the picture of one stride: the left leg bright, the rest dimmed */
V3.strip=(p,w,h)=>{playing=false;cfg=Object.assign({},S.ik,{layers:{bones:true},bare:true,dist:3.75,target:[0,.89,0]});near=1;bar=null;W.bodies.forEach(n=>G.bones[n].material=LEG.test(n)?G.mat:G.matD);rd.setPixelRatio(1);rd.setSize(w,h,false);cam.aspect=w/h;cam.clearViewOffset();cam.position.set(0,.89,3.75);cam.lookAt(0,.89,0);cam.updateProjectionMatrix();u=p;draw();return rd.domElement.toDataURL("image/png")};
V3.test=(p)=>{playing=false;u=p;dirty=true;draw();return rd.domElement.toDataURL("image/png")};
})();

