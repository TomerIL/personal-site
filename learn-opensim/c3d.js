/* Reads C3D and TRC files and makes the marker and force files for OpenSim, in the browser. The same steps as opensim_guide.py. */
"use strict";
const C3D=(()=>{
const nan=NaN;
/* ------------------------------------------------ the file */
const view=async(f,a,b)=>new DataView(await f.slice(a,b).arrayBuffer());
/* a number of 4 bytes; DEC computers stored the two halves the other way round and four times as large */
const real=(d,a,le,dec)=>{if(!dec)return d.getFloat32(a,le);const v=new DataView(new ArrayBuffer(4));v.setUint16(0,d.getUint16(a+2,true),true);v.setUint16(2,d.getUint16(a,true),true);return v.getFloat32(0,true)/4};
/* two markers with the same name: the longer description in the file if it tells them apart, else a number behind the name */
const once=(names,said=[])=>{const twice=names.map(x=>names.indexOf(x)!==names.lastIndexOf(x)),D=said.map(x=>x.trim()),seen={};return names.map((x,i)=>{if(!twice[i])return x;const d=D[i];if(d&&!names.includes(d)&&D.indexOf(d)===D.lastIndexOf(d))return d;seen[x]=(seen[x]||0)+1;return x+" ("+seen[x]+")"})};
async function open(file){
 if(/^\uFEFF?PathFileType/.test(await file.slice(0,64).text()))return openTrc(await file.text());
 const h=await view(file,0,512);if(h.byteLength<512||h.getUint8(1)!==0x50)throw new Error("This is not a C3D or TRC file.");
 const at=(h.getUint8(0)-1)*512,s=await view(file,at,at+512),proc=s.getUint8(3);
 const le=proc!==86,dec=proc===85,start=(h.getUint16(16,le)-1)*512,d=await view(file,at,Math.max(at+s.getUint8(2)*512,start>at?start:0));
 const G={},id={},todo=[];let o=4;
 const str=(a,n)=>{let t="";for(let i=0;i<n;i++){const c=d.getUint8(a+i);if(c)t+=String.fromCharCode(c)}return t.trim()};
 while(o+4<d.byteLength){const n=Math.abs(d.getInt8(o)),g=d.getInt8(o+1);if(!n||!g)break;const name=str(o+2,n).toUpperCase(),q=o+2+n,off=d.getUint16(q,le);
  if(g<0){id[-g]=name;G[name]=G[name]||{}}else{const t=d.getInt8(q+2),nd=d.getUint8(q+3),dims=[];for(let i=0;i<nd;i++)dims.push(d.getUint8(q+4+i));let a=q+4+nd,v=[];
   if(t===-1){const w=nd?dims[0]:1,k=dims.slice(1).reduce((x,y)=>x*y,1);for(let i=0;i<k&&a+w<=d.byteLength;i++,a+=w)v.push(str(a,w))}
   else{const k=dims.reduce((x,y)=>x*y,1),b=t===4?4:t===2?2:1;for(let i=0;i<k&&a+b<=d.byteLength;i++,a+=b)v.push(t===4?real(d,a,le,dec):t===2?d.getInt16(a,le):d.getInt8(a))}
   todo.push([g,name,v,dims])}
  if(!off)break;o=q+off}
 for(const[g,name,v,dims]of todo)(G[id[g]]=G[id[g]]||{})[name]={v,dims};
 const val=(g,p)=>G[g]&&G[g][p]?G[g][p].v:[],all=(g,p)=>{let v=[...val(g,p)];for(let k=2;G[g]&&G[g][p+k];k++)v=v.concat(val(g,p+k));return v};
 const nP=h.getUint16(2,le),nA=h.getUint16(4,le),scale=real(h,12,le,dec),per=h.getUint16(18,le),bytes=scale<0?4:2,size=bytes*(4*nP+nA);
 let n=h.getUint16(8,le)-h.getUint16(6,le)+1;const fit=Math.floor((file.size-start)/size),A=val("TRIAL","ACTUAL_START_FIELD"),E=val("TRIAL","ACTUAL_END_FIELD"),w=x=>(x[0]&65535)+65536*(x[1]&65535||0);
 if(A.length&&E.length&&w(E)-w(A)+1>n)n=w(E)-w(A)+1;if(n<1||h.getUint16(8,le)===65535||n>fit)n=fit;
 const rate=real(h,20,le,dec)||val("POINT","RATE")[0],nCh=per?nA/per:0,labels=all("POINT","LABELS"),gen=val("ANALOG","GEN_SCALE")[0];
 let names=[];for(let i=0;i<nP;i++)names.push((labels[i]||"point "+(i+1)).split(":").pop().trim());
 /* some programs also store calculated angles, forces and moments as points: they are listed in groups of their own and are no markers */
 const sums=new Set(["ANGLES","FORCES","MOMENTS","POWERS","SCALARS"].flatMap(g=>all("POINT",g)).map(x=>x.split(":").pop().trim()));names=once(names,all("POINT","DESCRIPTIONS"));const idx=names.map((_,i)=>i).filter(i=>!sums.has(names[i]));names=idx.map(i=>names[i]);
 const F=val("FORCE_PLATFORM","USED")[0]||0,type=val("FORCE_PLATFORM","TYPE"),cor=val("FORCE_PLATFORM","CORNERS"),org=val("FORCE_PLATFORM","ORIGIN"),chP=G.FORCE_PLATFORM&&G.FORCE_PLATFORM.CHANNEL,cal=val("FORCE_PLATFORM","CAL_MATRIX"),plates=[],nc=chP&&chP.dims[0]||6;
 for(let k=0;k<F;k++)plates.push({k,type:type[k],corners:[0,1,2,3].map(i=>cor.slice(12*k+3*i,12*k+3*i+3)),origin:org.slice(3*k,3*k+3),channel:chP?chP.v.slice(nc*k,nc*k+nc):[],cal:type[k]===4&&cal.length>=36*(k+1)?cal.slice(36*k,36*k+36):null});
 const unit=(val("POINT","UNITS")[0]||"mm").toLowerCase(),unsigned=/^unsigned/i.test(val("ANALOG","FORMAT")[0]||"");
 return{file,le,dec,names,idx,nP,nA,nCh,per,n,rate,fast:rate*per,scale,bytes,size,start,plates,unit,toM:unit==="m"?1:unit==="cm"?.01:unit==="dm"?.1:.001,gen:gen===undefined?1:gen,chScale:all("ANALOG","SCALE"),chOffset:all("ANALOG","OFFSET"),chUnits:all("ANALOG","UNITS"),chNames:all("ANALOG","LABELS"),unsigned,params:G}}
/* a TRC file: text, one row for each frame, three columns for each marker. An empty field or 0, 0, 0 is a gap. It holds no forces */
function openTrc(text){
 const L=text.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/).map(x=>x.split("\t").map(y=>y.trim())),head=Object.fromEntries((L[1]||[]).map((k,i)=>[k,(L[2]||[])[i]])),names=once((L[3]||[]).slice(2).filter(Boolean).map(x=>x.split(":").pop().trim())),nP=names.length;
 const rows=L.slice(4).filter(r=>r[0]!==""&&!Number.isNaN(+r[0])&&r.length>2),n=rows.length;if(!nP||!n)throw new Error("This TRC file has no marker names in its fourth line, or no rows of positions.");
 if(names.includes("HJC_R")&&names.includes("KJC_R"))throw new Error("This TRC file already holds the joint centres, so Fill the folder (3) is done. Choose the file that your camera software exported.");
 const unit=(head.Units||"mm").toLowerCase(),toM=unit==="m"?1:unit==="cm"?.01:.001,xyz=names.map((_,k)=>{const v=new Float64Array(3*n).fill(nan);rows.forEach((r,i)=>{const q=[0,1,2].map(d=>{const x=r[2+3*k+d];return x===undefined||x===""?nan:+x});if(q.some(Number.isNaN)||!(q[0]||q[1]||q[2]))return;v.set(q.map(x=>x*toM),3*i)});return v});
 const said=+head.DataRate,seen=(n-1)/(rows[n-1][1]-rows[0][1]),rate=said>0&&!(Math.abs(seen/said-1)>.005)?said:seen;if(!(rate>0&&rate<1e5))throw new Error("The frame rate of this TRC file cannot be read.");
 return{trc:xyz,names,nP,nA:0,nCh:0,per:1,n,rate,fast:rate,plates:[],unit,toM}}
/* frames a..b (inclusive), every step-th; markers as {name: Float64Array(3 n)} in metres, channels as arrays */
async function read(c,a,b,{step=1,channels=[],markers=true,progress}={}){
 if(c.trc){a=Math.max(0,a);b=Math.min(c.n-1,b);const n=Math.floor((b-a)/step)+1,p={};c.names.forEach((x,k)=>{if(!(x in p))p[x]=each(n,i=>at(c.trc[k],a+i*step))});if(progress)progress(1);return{rate:c.rate/step,n,p,channels:[]}}
 a=Math.max(0,a);b=Math.min(c.n-1,b);const n=Math.floor((b-a)/step)+1,P=markers?c.names.map(()=>new Float64Array(3*n).fill(nan)):[],Q=channels.map(()=>new Float64Array(n*c.per)),block=step>1?1:Math.max(1,Math.floor(32e6/c.size));
 const f=c.bytes===4,sc=Math.abs(c.scale),num=(d,a)=>real(d,a,c.le,c.dec);
 for(let i=0;i<n;i+=block){const m=Math.min(block,n-i),z=c.start+(a+i*step)*c.size,d=await view(c.file,z,z+m*c.size);
  for(let j=0;j<m;j++){let o=j*c.size;
   if(markers)for(let k=0;k<c.idx.length;k++){const q=o+c.idx[k]*4*c.bytes,x=f?num(d,q):d.getInt16(q,c.le)*sc,y=f?num(d,q+4):d.getInt16(q+2,c.le)*sc,w=f?num(d,q+8):d.getInt16(q+4,c.le)*sc,r=f?num(d,q+12):d.getInt16(q+6,c.le);
    if(r<0||!(x||y||w)||Number.isNaN(x))continue;const t=3*(i+j);P[k][t]=x*c.toM;P[k][t+1]=y*c.toM;P[k][t+2]=w*c.toM}
   o+=4*c.nP*c.bytes;
   for(let u=0;u<channels.length;u++){const ch=channels[u];for(let s=0;s<c.per;s++){const q=o+(s*c.nCh+ch)*c.bytes,raw=f?num(d,q):c.unsigned?d.getUint16(q,c.le):d.getInt16(q,c.le);Q[u][(i+j)*c.per+s]=(raw-(c.chOffset[ch]||0))*(c.chScale[ch]===undefined?1:c.chScale[ch])*c.gen}}}
  if(progress)progress((i+m)/n)}
 const p={};if(markers)c.names.forEach((x,k)=>{if(!(x in p))p[x]=P[k]});return{rate:c.rate/step,n,p,channels:Q}}
/* ------------------------------------------------ filter: Butterworth, forwards and backwards, as scipy does it */
function butter(N,wn){const W=4*Math.tan(Math.PI*wn/2),mul=(A,B)=>[A[0]*B[0]-A[1]*B[1],A[0]*B[1]+A[1]*B[0]];let a=[[1,0]],k=[1,0];
 for(let i=0;i<N;i++){const t=Math.PI*(2*i+N+1)/(2*N),p=[W*Math.cos(t),W*Math.sin(t)],den=[4-p[0],-p[1]],m=den[0]**2+den[1]**2,z=mul([4+p[0],p[1]],[den[0]/m,-den[1]/m]);k=mul(k,[W*den[0]/m,-W*den[1]/m]);
  const c=[...a,[0,0]];for(let j=0;j<a.length;j++){const x=mul(a[j],z);c[j+1]=[c[j+1][0]-x[0],c[j+1][1]-x[1]]}a=c}
 let b=[1];for(let i=0;i<N;i++){const c=[...b,0];for(let j=0;j<b.length;j++)c[j+1]+=b[j];b=c}
 return{b:b.map(x=>x*k[0]),a:a.map(x=>x[0])}}
function start({b,a}){const n=a.length-1;let S=0,D=1;for(let i=1;i<=n;i++){S+=b[i]-a[i]*b[0];D+=a[i]}const z=[S/D];let as=1,cs=0;for(let k=1;k<n;k++){as+=a[k];cs+=b[k]-a[k]*b[0];z.push(as*z[0]-cs)}return z}
function run({b,a},x,z0){const n=a.length-1,z=[...z0,0],y=new Float64Array(x.length);for(let i=0;i<x.length;i++){const v=x[i],o=b[0]*v+z[0];for(let k=0;k<n;k++)z[k]=b[k+1]*v+z[k+1]-a[k+1]*o;y[i]=o}return y}
function both(f,x){const n=3*f.a.length,L=x.length,e=new Float64Array(L+2*n);for(let i=0;i<n;i++){e[i]=2*x[0]-x[n-i];e[L+n+i]=2*x[L-1]-x[L-2-i]}e.set(x,n);const zi=start(f);let y=run(f,e,zi.map(v=>v*e[0])).reverse();y=run(f,y,zi.map(v=>v*y[0])).reverse();return y.slice(n,n+L)}
function lowpass(x,rate,cut,dim=1,order=5){const f=butter(order,cut/(rate/2)),n=x.length/dim,y=Float64Array.from(x);
 for(let k=0;k<dim;k++){let i=0;while(i<n){while(i<n&&Number.isNaN(x[i*dim+k]))i++;let j=i;while(j<n&&!Number.isNaN(x[j*dim+k]))j++;if(j-i>3*f.a.length){const c=new Float64Array(j-i);for(let q=i;q<j;q++)c[q-i]=x[q*dim+k];const r=both(f,c);for(let q=i;q<j;q++)y[q*dim+k]=r[q-i]}i=j}}return y}
/* ------------------------------------------------ small vector sums */
const mean=v=>{const s=[0,0,0],n=[0,0,0];for(let i=0;i<v.length;i++)if(!Number.isNaN(v[i])){s[i%3]+=v[i];n[i%3]++}return s.map((x,k)=>n[k]?x/n[k]:nan)},
 sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mulv=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),unit=a=>mulv(a,1/len(a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 at=(v,i)=>[v[3*i],v[3*i+1],v[3*i+2]],each=(n,f)=>{const o=new Float64Array(3*n);for(let i=0;i<n;i++)o.set(f(i),3*i);return o},avg=(n,f)=>{let s=0,k=0;for(let i=0;i<n;i++){const x=f(i);if(!Number.isNaN(x)){s+=x;k++}}return k?s/k:nan};
/* the lab's axes to OpenSim's: x forward, y up, z right */
const turns={z:v=>[v[0],v[2],-v[1]],y:v=>[v[0],v[1],v[2]],x:v=>[v[1],v[0],-v[2]]};
const mapped=(v,f)=>{const o=new Float64Array(v.length);for(let i=0;i<v.length;i+=3)o.set(f([v[i],v[i+1],v[i+2]]),i);return o};
function facing(m){const p=m.p,F=i=>mulv(add(at(p.ASIS_R,i),at(p.ASIS_L,i)),.5),B=i=>mulv(add(at(p.PSIS_R,i),at(p.PSIS_L,i)),.5),d=mean(each(m.n,i=>sub(F(i),B(i)))),a=Math.atan2(-d[2],d[0]),c=Math.cos(a),s=Math.sin(a),turn=v=>[c*v[0]-s*v[2],v[1],s*v[0]+c*v[2]],q=mean(each(m.n,i=>turn(mulv(add(F(i),B(i)),.5))));return{turn,shift:[q[0],0,q[2]]}}
const face=(m,f)=>({...m,p:Object.fromEntries(Object.entries(m.p).map(([k,v])=>[k,mapped(v,x=>sub(f.turn(x),f.shift))]))});
const legs=m=>({R:avg(m.n,i=>len(sub(at(m.p.ASIS_R,i),at(m.p.MAL_MED_R,i)))),L:avg(m.n,i=>len(sub(at(m.p.ASIS_L,i),at(m.p.MAL_MED_L,i))))});
function centres(m,leg){const p=m.p,o={...p},n=m.n,h={R:new Float64Array(3*n),L:new Float64Array(3*n)},f=.011-.063*leg,s=.008+.086*leg,u=-.009-.078*leg;
 for(let i=0;i<n;i++){const r=at(p.ASIS_R,i),l=at(p.ASIS_L,i),mid=mulv(add(r,l),.5),right=unit(sub(r,l));let ahead=sub(mid,mulv(add(at(p.PSIS_R,i),at(p.PSIS_L,i)),.5));ahead=unit(sub(ahead,mulv(right,dot(ahead,right))));const up=cross(right,ahead),c=add(add(mid,mulv(ahead,f)),mulv(up,u));h.R.set(add(c,mulv(right,s)),3*i);h.L.set(sub(c,mulv(right,s)),3*i)}
 for(const S of"RL"){o["HJC_"+S]=h[S];if(p["KNEE_LAT_"+S]&&p["KNEE_MED_"+S])o["KJC_"+S]=each(n,i=>mulv(add(at(p["KNEE_LAT_"+S],i),at(p["KNEE_MED_"+S],i)),.5));if(p["MAL_LAT_"+S]&&p["MAL_MED_"+S])o["AJC_"+S]=each(n,i=>mulv(add(at(p["MAL_LAT_"+S],i),at(p["MAL_MED_"+S],i)),.5))}
 return{...m,p:o}}
function pelvis(m){const p=m.p,n=m.n,g=i=>{const r=at(p.ASIS_R,i),l=at(p.ASIS_L,i),b=mulv(add(at(p.PSIS_R,i),at(p.PSIS_L,i)),.5);return{r,l,b,ac:unit(sub(r,l)),no:unit(cross(sub(r,b),sub(l,b)))}};
 return{width:avg(n,i=>{const q=g(i);return len(sub(q.r,q.l))}),height:avg(2*n,j=>{const i=j>>1,q=g(i);return Math.abs(dot(sub(at(p[j&1?"HJC_L":"HJC_R"],i),q.b),q.no))})}}
const lean=(m,S)=>{const d=mean(each(m.n,i=>sub(at(m.p["KJC_"+S],i),at(m.p["AJC_"+S],i))));return Math.atan2(d[0],d[1])*180/Math.PI};
/* ------------------------------------------------ force plates */
const axes=c=>{const x=sub(c[0],c[1]),z=unit(cross(x,sub(c[0],c[3]))),X=unit(x);return[X,cross(z,X),z]};
/* one plate: force and moment about the middle of its surface, lab axes, newtons and metres. Plate types 1 to 4 of the C3D standard */
function plate(c,k,ch,flip){const p=c.plates[k],R=axes(p.corners),n=ch[0].length,F=new Float64Array(3*n),M=new Float64Array(3*n),L=v=>add(add(mulv(R[0],v[0]),mulv(R[1],v[1])),mulv(R[2],v[2])),u=c.toM,q=p.type===1?[0,0,p.origin[2]]:p.origin,s=(q[2]>0?-1:1)*(flip?-1:1),O=mulv(q,s*u),um=p.channel.map(x=>/mm/i.test(c.chUnits[x-1]||"")?.001:1);
 for(let i=0;i<n;i++){let r=ch.map(x=>x[i]),f,m;
  if(p.type===3){f=[r[0]+r[1],r[2]+r[3],r[4]+r[5]+r[6]+r[7]];const A=Math.abs(O[0]),B=Math.abs(O[1]);m=add([B*(r[4]+r[5]-r[6]-r[7]),A*(r[5]+r[6]-r[4]-r[7]),B*(r[1]-r[0])+A*(r[2]-r[3])],cross(f,[0,0,O[2]]))}
  else if(p.type===1){f=r.slice(0,3);m=add(cross([r[3]*u,r[4]*u,0],f),[0,0,r[5]*um[5]])}
  else{if(p.cal)r=[0,1,2,3,4,5].map(a=>r.reduce((s,v,b)=>s+v*p.cal[6*b+a],0));f=r.slice(0,3);m=add(p.cal?[r[3]*u,r[4]*u,r[5]*u]:[r[3]*um[3],r[4]*um[4],r[5]*um[5]],cross(f,O))}
  F.set(L(f),3*i);M.set(L(m),3*i)}
 return{F,M,mid:mulv(p.corners.reduce(add),u/4)}}
/* where nobody stands on the plate (vertical force small for 0.05 s before and after) */
function empty(v,rate,limit){const n=v.length,m=Math.round(.05*rate),bad=new Uint8Array(n);let last=-1e9;for(let i=0;i<n;i++){if(Math.abs(v[i])>limit)last=i;if(i-last<=m)bad[i]=1}last=1e9;for(let i=n-1;i>=0;i--){if(Math.abs(v[i])>limit)last=i;if(last-i<=m)bad[i]=1}return bad.map(x=>x?0:1)}
/* force, point and twist of one foot from the summed force and moment about the lab's origin */
function foot(F,M,fast,cut,frame,limit,step){const f=lowpass(F,fast,cut,3),m=lowpass(M,fast,cut,3),N=f.length/3,P=new Float64Array(3*N).fill(nan),T=new Float64Array(N);
 for(let i=0;i<N;i++){const a=frame.turn(at(f,i)),b=frame.turn(at(m,i));f.set(a,3*i);m.set(b,3*i);if(a[1]>limit)P.set([b[2]/a[1],0,-b[0]/a[1]],3*i)}
 let prev=-1;const lin=(i,a,b)=>{for(let k=0;k<3;k+=2)P[3*i+k]=P[3*a+k]+(P[3*b+k]-P[3*a+k])*(i-a)/(b-a)};
 for(let i=0;i<=N;i++){if(i<N&&Number.isNaN(P[3*i]))continue;const b=i<N?i:-1;for(let j=prev+1;j<i;j++){if(prev<0&&b<0){P.set([0,0,0],3*j);continue}if(prev<0)P.set(at(P,b),3*j);else if(b<0)P.set(at(P,prev),3*j);else{P[3*j+1]=0;lin(j,prev,b)}}prev=i}
 const out={f:[],p:[],t:[]};for(let i=0;i<N;i+=step){const a=at(f,i),on=a[1]>limit,q=at(P,i);out.f.push(on?a:[0,0,0]);out.p.push(sub(q,frame.shift));out.t.push(on?m[3*i+1]-(q[2]*a[0]-q[0]*a[2]):0)}return out}
/* ------------------------------------------------ files */
/* a gap is an empty field. OpenSim does not count an empty field at the end of a row, unless a tab follows it */
const n5=x=>Number.isNaN(x)?"":(+x.toFixed(5)).toString();
function trc(name,m,names){const r=m.rate,L=[`PathFileType\t4\t(X/Y/Z)\t${name}`,"DataRate\tCameraRate\tNumFrames\tNumMarkers\tUnits\tOrigDataRate\tOrigDataStartFrame\tOrigNumFrames",`${r}\t${r}\t${m.n}\t${names.length}\tm\t${r}\t0\t${m.n}`,"Frame#\tTime\t"+names.join("\t\t\t"),"\t\t"+names.map((_,i)=>`X${i+1}\tY${i+1}\tZ${i+1}`).join("\t"),""];
 for(let i=0;i<m.n;i++)L.push(`${i+1}\t${+(i/r).toFixed(6)}\t`+names.map(k=>`${n5(m.p[k][3*i])}\t${n5(m.p[k][3*i+1])}\t${n5(m.p[k][3*i+2])}`).join("\t")+(Number.isNaN(m.p[names[names.length-1]][3*i+2])?"\t":""));return L.join("\n")+"\n"}
function mot(name,feet,rate){const S=Object.keys(feet),n=feet[S[0]].f.length,g=x=>(+x.toPrecision(8)).toString(),L=[name,"version=1",`nRows=${n}`,`nColumns=${1+9*S.length}`,"inDegrees=no","endheader","time\t"+S.map(s=>["force_"+s+"_v","force_"+s+"_p","torque_"+s+"_"].map(k=>["x","y","z"].map(a=>k+a).join("\t")).join("\t")).join("\t")];
 for(let i=0;i<n;i++)L.push(`${+(i/rate).toFixed(6)}\t`+S.map(s=>[...feet[s].f[i],...feet[s].p[i],0,feet[s].t[i],0].map(g).join("\t")).join("\t"));return L.join("\n")+"\n"}
return{open,read,lowpass,butter,turns,mapped,facing,face,legs,centres,pelvis,lean,plate,empty,foot,trc,mot,mean,at,add,sub,mulv,len,dot,cross,unit,avg,each}})();
if(typeof module!=="undefined")module.exports=C3D;

