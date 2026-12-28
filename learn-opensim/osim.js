/* Where a scaled model puts its markers in a given pose: reads an .osim file (version 4) and a pose, and does the arithmetic that OpenSim does.
   Used by "Look at your results" for the standing fit of step 6. Joints: custom, pin, universal, gimbal, ball, planar, slider, free, weld. */
"use strict";
const OSIM=(()=>{
const vec=s=>s.trim().split(/\s+/).map(Number),I=[1,0,0,0,1,0,0,0,1];
const mm=(A,B)=>{const C=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[3*i+j]=A[3*i]*B[j]+A[3*i+1]*B[3+j]+A[3*i+2]*B[6+j];return C},mv=(A,v)=>[0,1,2].map(i=>A[3*i]*v[0]+A[3*i+1]*v[1]+A[3*i+2]*v[2]),tr=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]];
const add=(a,b)=>a.map((x,i)=>x+b[i]),X=(a,b)=>({R:mm(a.R,b.R),p:add(a.p,mv(a.R,b.p))}),inv=a=>{const R=tr(a.R);return{R,p:mv(R,a.p).map(x=>-x)}};
function rot(k,a){const n=Math.hypot(...k)||1,[x,y,z]=k.map(v=>v/n),c=Math.cos(a),s=Math.sin(a),t=1-c;return[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]}
const EX=[1,0,0],EY=[0,1,0],EZ=[0,0,1],xyz=o=>mm(mm(rot(EX,o[0]),rot(EY,o[1])),rot(EZ,o[2]));
const kid=(e,t)=>[...e.children].find(c=>c.tagName===t),txt=(e,t)=>{const k=kid(e,t);return k?k.textContent.trim():""};
/* the curve through points that OpenSim calls SimmSpline: cubic pieces, straight outside the points */
function spline(x,y){const n=x.length,b=Array(n).fill(0),c=Array(n).fill(0),d=Array(n).fill(0),m=n-1;if(n<2)return()=>y[0]||0;if(n===2){const s=(y[1]-y[0])/(x[1]-x[0]);return v=>y[0]+s*(v-x[0])}
 d[0]=x[1]-x[0];c[1]=(y[1]-y[0])/d[0];for(let i=1;i<m;i++){d[i]=x[i+1]-x[i];b[i]=2*(d[i-1]+d[i]);c[i+1]=(y[i+1]-y[i])/d[i];c[i]=c[i+1]-c[i]}
 b[0]=-d[0];b[m]=-d[m-1];c[0]=0;c[m]=0;if(n>3){c[0]=c[2]/(x[3]-x[1])-c[1]/(x[2]-x[0]);c[m]=c[m-1]/(x[m]-x[m-2])-c[m-2]/(x[m-1]-x[m-3]);c[0]=c[0]*d[0]*d[0]/(x[3]-x[0]);c[m]=-c[m]*d[m-1]*d[m-1]/(x[m]-x[m-3])}
 for(let i=1;i<n;i++){const t=d[i-1]/b[i-1];b[i]-=t*d[i-1];c[i]-=t*c[i-1]}c[m]/=b[m];for(let i=m-1;i>=0;i--)c[i]=(c[i]-d[i]*c[i+1])/b[i];
 b[m]=(y[m]-y[m-1])/d[m-1]+d[m-1]*(c[m-1]+2*c[m]);for(let i=0;i<m;i++){b[i]=(y[i+1]-y[i])/d[i]-d[i]*(c[i+1]+2*c[i]);d[i]=(c[i+1]-c[i])/d[i];c[i]*=3}c[m]*=3;d[m]=d[m-1];
 return v=>{if(v<=x[0])return y[0]+(v-x[0])*b[0];if(v>=x[m])return y[m]+(v-x[m])*b[m];let i=0;while(i<m-1&&v>x[i+1])i++;const h=v-x[i];return y[i]+h*(b[i]+h*(c[i]+h*d[i]))}}
function fn(e){const t=e.tagName;if(t==="Constant"){const v=+txt(e,"value");return()=>v}if(t==="LinearFunction"){const c=vec(txt(e,"coefficients"));return q=>q.reduce((s,x,i)=>s+c[i]*x,c[c.length-1])}
 if(t==="PolynomialFunction"){const c=vec(txt(e,"coefficients"));return q=>c.reduce((s,k)=>s*q[0]+k,0)}if(/^(SimmSpline|NaturalCubicSpline)$/.test(t)){const f=spline(vec(txt(e,"x")),vec(txt(e,"y")));return q=>f(q[0])}
 if(t==="PiecewiseLinearFunction"){const x=vec(txt(e,"x")),y=vec(txt(e,"y"));return q=>{let i=0;while(i<x.length-2&&q[0]>x[i+1])i++;return y[i]+(y[i+1]-y[i])*(q[0]-x[i])/(x[i+1]-x[i])}}
 if(t==="MultiplierFunction"){const k=+(txt(e,"scale")||1),f=fn(kid(e,"function").children[0]);return q=>k*f(q)}throw new Error("The model holds a function this page cannot read: "+t)}
function read(text){const D=new DOMParser().parseFromString(text,"text/xml"),M=D.getElementsByTagName("Model")[0];if(!M||!kid(M,"JointSet"))throw new Error("This file holds no model.");
 const last=s=>s.trim().split("/").pop(),joints=[],coords={};for(const j of kid(kid(M,"JointSet"),"objects").children){const F={};const fr=kid(j,"frames");if(fr)for(const f of fr.children)if(f.tagName==="PhysicalOffsetFrame")F[f.getAttribute("name")]={body:last(txt(f,"socket_parent")),X:{R:xyz(vec(txt(f,"orientation")||"0 0 0")),p:vec(txt(f,"translation")||"0 0 0")}};
  const side=t=>{const s=last(txt(j,t));return F[s]||{body:s,X:{R:I,p:[0,0,0]}}},q=[];const cs=kid(j,"coordinates");if(cs)for(const c of cs.children){const n=c.getAttribute("name");coords[n]={v:+(txt(c,"default_value")||0),turn:false};q.push(n)}
  const J={name:j.getAttribute("name"),type:j.tagName,q,a:side("socket_parent_frame"),b:side("socket_child_frame")};
  if(J.type==="CustomJoint"){J.ax=[...kid(j,"SpatialTransform").children].filter(e=>e.tagName==="TransformAxis").map(e=>({c:txt(e,"coordinates").split(/\s+/).filter(Boolean),k:vec(txt(e,"axis")||"1 0 0"),f:fn([...e.children].find(x=>!/^(coordinates|axis)$/.test(x.tagName))||{tagName:"Constant",children:[]})}));J.ax.slice(0,3).forEach(a=>a.c.forEach(n=>{if(coords[n])coords[n].turn=true}))}
  else{const T={PinJoint:1,UniversalJoint:2,GimbalJoint:3,BallJoint:3,PlanarJoint:1,SliderJoint:0,FreeJoint:3,WeldJoint:0};if(!(J.type in T))throw new Error("The model holds a joint this page cannot read: "+J.type);q.slice(0,T[J.type]).forEach(n=>coords[n].turn=true)}
  joints.push(J)}
 const ms=kid(M,"MarkerSet"),mo=ms&&kid(ms,"objects"),markers=mo?[...mo.children].map(m=>({n:m.getAttribute("name"),body:last(txt(m,"socket_parent_frame")),p:vec(txt(m,"location")),fixed:/true/i.test(txt(m,"fixed"))})):[];
 return{name:M.getAttribute("name"),joints,coords,markers}}
/* the place of every body for one set of coordinate values (radians, metres) */
function place(M,q){const val=n=>n in q?q[n]:M.coords[n]?M.coords[n].v:0,B={ground:{R:I,p:[0,0,0]}};let todo=[...M.joints],n=-1;
 while(todo.length&&todo.length!==n){n=todo.length;todo=todo.filter(J=>{const P=B[J.a.body];if(!P)return true;const c=J.q.map(val);let R=I,p=[0,0,0];
  if(J.type==="CustomJoint"){const v=J.ax.map(a=>a.f(a.c.map(val)));for(let i=0;i<3;i++)R=mm(R,rot(J.ax[i].k,v[i]));for(let i=3;i<6;i++)p=add(p,J.ax[i].k.map(x=>x*v[i]))}
  else if(J.type==="PinJoint")R=rot(EZ,c[0]);else if(J.type==="UniversalJoint")R=mm(rot(EX,c[0]),rot(EY,c[1]));else if(J.type==="GimbalJoint"||J.type==="BallJoint")R=xyz(c);else if(J.type==="PlanarJoint"){R=rot(EZ,c[0]);p=[c[1],c[2],0]}else if(J.type==="SliderJoint")p=[c[0],0,0];else if(J.type==="FreeJoint"){R=xyz(c);p=c.slice(3,6)}
  B[J.b.body]=X(X(X(P,J.a.X),{R,p}),inv(J.b.X));return false})}return B}
/* one row of a .mot file as coordinate values; the file may give degrees and may use full paths */
function pose(M,F,row=0){const q={};for(const n of F.names){const s=n.split("/");if(/^(speed|activation|fiber_length)$/.test(s[s.length-1]))continue;const k=s.length>1?s[s.length-2]:n;if(M.coords[k])q[k]=F.d[n][row]*(!F.rad&&M.coords[k].turn&&!/_beta$/.test(k)?Math.PI/180:1)}return q}
const where=(M,q)=>{const B=place(M,q);return Object.fromEntries(M.markers.filter(m=>B[m.body]).map(m=>[m.n,add(B[m.body].p,mv(B[m.body].R,m.p))]))};
return{read,place,pose,where,spline}})();

