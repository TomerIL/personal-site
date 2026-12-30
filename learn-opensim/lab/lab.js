/* Markers on the lower limb. Lab.mount(host, folder) builds the view, Lab.unmount() frees it. */
"use strict";
const Lab=(()=>{
const url=p=>typeof at$==="function"?at$(p):p;
const HTML=`<div class="l-in"><section class="l-stage" aria-label="3D lower limb"><canvas class="l-cv"></canvas><div class="l-load" role="status">Loading the leg</div>
<div class="l-rail"><span>Pelvis</span><input type="range" class="l-along" min="0" max="100" step="1" value="60" aria-label="Move the view along the limb, foot to pelvis"><span>Foot</span></div>
<div class="l-zoom"><button class="l-zi" aria-label="Zoom in">+</button><button class="l-zo" aria-label="Zoom out">−</button></div><figure class="l-end"><canvas class="l-c2"></canvas><span class="l-fro">Front</span><figcaption><b class="l-ang"></b><br><span></span></figcaption></figure></section>
<div class="l-side"><div class="l-mode"><button data-m="bone">Follow the bone</button><button data-m="joint">Find the joints</button></div><div class="l-key"><div class="l-bar"><span>Distance from the real bone</span><i></i><em>0</em><em>10</em><em>20 mm or more</em></div><button class="l-kC" aria-pressed="true"><i></i><span></span></button><button class="l-kR" aria-pressed="true"><i></i><span>Real bone</span></button><button class="l-next"></button></div><div class="l-hjk"></div><div class="l-segs m-b"><button data-s="pelvis">Pelvis</button><button data-s="thigh">Thigh</button><button data-s="shank">Shank</button></div><div class="l-jts m-j"><button data-j="hip">Hip</button><button data-j="knee">Knee</button><button data-j="ank">Ankle</button></div>
<div class="l-sets"></div>
<div><p class="l-ttl"></p><p class="l-say"></p></div>
<dl class="l-out"><div class="l-oS big"><dt></dt><dd></dd></div><div class="l-oT"><dt></dt><dd></dd></div><div class="l-oP"><dt></dt><dd></dd></div><div class="l-oF"><dt>Marker error seen in the data</dt><dd></dd></div></dl>
<label class="m-j"><span class="l-aL"></span><output class="l-aO"></output><input type="range" class="l-a" step="1"></label><label class="m-j"><span class="l-bL"></span><output class="l-bO"></output><input type="range" class="l-b" step="1"><small>Set once in the static trial, so every frame carries the same error.</small></label>
<label class="m-b">Each marker off by<output class="l-errO"></output><input type="range" class="l-err" min="0" max="10" step="0.5" value="3"><small class="l-errN"></small></label>
<label class="m-b"><span class="l-slipL"></span><output class="l-slipO"></output><input type="range" class="l-slip" min="0" max="20" step="1" value="0"><small>All markers move together, so the data look perfect.</small></label>
<button class="l-hide m-b" aria-pressed="false">Hide one marker</button>
<div class="l-view"><button class="l-mus">Muscles</button><button class="l-skn" aria-pressed="true">Skin</button><button class="l-all">Whole limb</button></div>
<p class="l-foot"><span class="l-geo"></span> Drag a marker to move it. Two fingers, or the right mouse button, move the view. Body: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html">BodyParts3D</a>, © The Database Center for Life Science, CC BY 4.0, simplified and recoloured.</p></div></div>`;
const st={mode:"bone",j:"knee",eq:"Harrington",off:{hip:[16,0],knee:[10,0],ank:[10,0]},seg:"thigh",set:"three",pset:"four",err:3,slip:0,mus:false,skin:true,hide:false};let live=null,DATA={};
function mount(host,base=""){unmount();host.classList.add("lab");host.innerHTML=HTML;live=run(host,base);return live}
function unmount(){if(live){live.stop();live.host.innerHTML="";live=null}}
function run(host,base){
let dead=false;const phone=matchMedia("(pointer: coarse)").matches,own=[],T=THREE,$=i=>host.querySelector(".l-"+i),V=(x,y,z)=>new T.Vector3(x,y,z),RAD=Math.PI/180;
const cv=$("cv"),stage=$("stage"),still=matchMedia("(prefers-reduced-motion: reduce)");
const rd=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:phone?"default":"high-performance",preserveDrawingBuffer:!!window.SHOT});
rd.outputEncoding=T.sRGBEncoding;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=.78;rd.shadowMap.enabled=true;rd.shadowMap.autoUpdate=false;rd.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,50,9000);

/* ---------- light: one large warm key from the front left, a cool rim from behind ---------- */
{const e=new T.Scene(),box=(c,i,w,h,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);e.add(m)};
e.background=new T.Color(0x2b2a28);box(0xffecd2,7,9,9,[7,7,8]);box(0xd9ecff,4,4,12,[-10,3,-3]);box(0xfff6ea,1.8,14,14,[0,14,0]);box(0xbfe3e0,.6,6,10,[10,0,-8]);
const p=new T.PMREMGenerator(rd);const t=p.fromScene(e,.03);scene.environment=t.texture;own.push(t);e.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});p.dispose()}
const key=new T.DirectionalLight(0xfff1df,1.5);key.castShadow=true;key.shadow.mapSize.setScalar(phone?1024:2048);key.shadow.radius=5;key.shadow.bias=-.0006;key.shadow.normalBias=1.5;scene.add(key,key.target);
const rim=new T.DirectionalLight(0xbfe8ff,1.1);scene.add(rim,rim.target);

/* ---------- materials ---------- */
const NOISE=`varying vec3 vP;varying vec2 vC;uniform vec3 uAx;uniform float uK;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fib(vec3 p){float l=dot(p,uAx);vec3 q=p-uAx*l;float w=length(fwidth(q));return .5+(n3(q*.42+uAx*l*.012)-.5)*.75+(n3(q*1.1+uAx*l*.02)-.5)*.7*(1.-smoothstep(.25,.8,w))+(n3(q*2.4+uAx*l*.03)-.5)*.45*(1.-smoothstep(.12,.4,w));}
float bon(vec3 p){return .5*n3(p*.09)+.3*n3(vec3(p.x*.5,p.y*.06,p.z*.5))+.2*n3(p*.9);}`;
function body(ax,muscle,tint){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:muscle?.42:.62,metalness:0,envMapIntensity:muscle?.75:.8});
 m.onBeforeCompile=s=>{s.uniforms.uAx={value:ax};s.uniforms.uK={value:tint};
  s.vertexShader="attribute vec2 aC;varying vec3 vP;varying vec2 vC;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvP=position;vC=aC;");
  s.fragmentShader=NOISE+"\n"+s.fragmentShader.replace("#include <color_fragment>",muscle?
   `float f=fib(vP);vec3 mu=mix(vec3(.23,.028,.022),vec3(.56,.105,.075),smoothstep(.15,.85,f))*uK;vec3 te=mix(vec3(.62,.50,.38),vec3(.86,.77,.64),f);
    diffuseColor.rgb=mix(te,mu,smoothstep(.12,.55,vC.y+(f-.5)*.28))*mix(vec3(.24,.13,.13),vec3(1.),pow(vC.x,.9));`:
   `float f=bon(vP);diffuseColor.rgb=mix(vec3(.50,.36,.21),vec3(.80,.68,.49),smoothstep(.22,.66,f))*mix(vec3(.30,.19,.12),vec3(1.),pow(vC.x,1.1));`)
  .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
   {float e=${muscle?".35":".5"};vec3 g=${muscle?"vec3(fib(vP+vec3(e,0,0))-f,fib(vP+vec3(0,e,0))-f,fib(vP+vec3(0,0,e))-f)":"vec3(bon(vP+vec3(e,0,0))-f,bon(vP+vec3(0,e,0))-f,bon(vP+vec3(0,0,e))-f)"}/e;normal=normalize(normal-normalMatrix_(g)*${muscle?"1.1":".55"});}`)
  .replace("void main() {","uniform mat3 uN;vec3 normalMatrix_(vec3 g){return uN*g;}\nvoid main() {");
  s.uniforms.uN={value:nmat}};
 m.extensions={derivatives:true};m.customProgramCacheKey=()=>muscle?"m":"b";return m}
const nmat=new T.Matrix3();
const skinU={uA:{value:V()},uB:{value:V()},uPhi:{value:0},uOn:{value:1},uTop:{value:800},uBot:{value:-100}},trunkU={uA:skinU.uA,uB:skinU.uB,uPhi:skinU.uPhi,uOn:{value:0},uTop:{value:1118},uBot:{value:752}};
const skinOf=u=>new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:"varying vec3 vN,vV,vP;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}",
 fragmentShader:`varying vec3 vN,vV,vP;uniform vec3 uA,uB;uniform float uPhi,uOn,uTop,uBot;
 void main(){float d=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.);float r=pow(1.-d,2.6);
 vec3 a=normalize(uA-uB);float t=dot(vP-uB,a)/length(uA-uB);vec3 q=vP-uB-a*dot(vP-uB,a);vec3 fr=normalize(vec3(1,0,0)-a*a.x),la=cross(fr,a);
 float az=atan(dot(q,fr),dot(q,la))-uPhi;float s=az/0.5235988;float w=fwidth(s);float l=1.-smoothstep(.6*w,1.6*w,abs(fract(s+.5)-.5));
 l*=smoothstep(.02,.12,t)*(1.-smoothstep(.86,.97,t))*step(w,.5);
 float al=.045+.62*r+uOn*l*.20;al*=(1.-smoothstep(uTop-110.,uTop,vP.y))*smoothstep(uBot,uBot+60.,vP.y);
 gl_FragColor=vec4(mix(vec3(.93,.74,.62),vec3(1.,.95,.88),r),al);}`,extensions:{derivatives:true}}),skinM=skinOf(skinU),trunkM=skinOf(trunkU);
const ghostM=(o,over)=>new T.ShaderMaterial({uniforms:{uO:{value:o}},transparent:true,depthWrite:false,depthTest:!over,vertexShader:"varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}",
 fragmentShader:"varying vec3 vN,vV;uniform float uO;void main(){float d=clamp(dot(normalize(vN),normalize(vV)),0.,1.);float r=pow(1.-d,1.7);gl_FragColor=vec4(mix(vec3(.17,.53,.86),vec3(.72,.93,1.),r),uO*(.07+.93*r));}"});
/* The bone is drawn where the markers put it. Its colour is the distance of each point from its true place, 0 to 20 mm. A white line shows the real bone */
const EST=0xffd23f,JC=0x3ddcff,ESTL=0xffd23f,errU={value:new T.Matrix4()},errU2={value:new T.Matrix4()},errOf=U=>{const m=body(V(0,1,0),false,1),f=m.onBeforeCompile;m.onBeforeCompile=q=>{f(q);q.uniforms.uE=U;
 q.vertexShader="uniform mat4 uE;varying float vE;\n"+q.vertexShader.replace("vP=position;","vP=position;vE=length((uE*vec4(position,1.)).xyz-position);");
 q.fragmentShader=`varying float vE;
 vec3 ramp(float x){vec3 a=vec3(.93,.88,.78),b=vec3(1.,.82,.25),c=vec3(1.,.50,.10),d=vec3(.88,.10,.42),e=vec3(.42,.10,.55);x=clamp(x,0.,1.)*4.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):mix(d,e,x-3.);}
`+q.fragmentShader.replace("#include <normal_fragment_maps>","{float k=smoothstep(.3,2.5,vE);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66)*mix(.35,1.,pow(vC.x,1.1)),k);}\n#include <normal_fragment_maps>").replace("#include <dithering_fragment>",`#include <dithering_fragment>
 {float l=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(gl_FragColor.rgb,ramp(vE/20.)*clamp(l*1.3,0.,1.1),smoothstep(.3,2.5,vE));}`)};m.customProgramCacheKey=()=>"e";return m},errM=errOf(errU),errM2=errOf(errU2);
const pxU={value:new T.Vector2(.005,.005)},maskM=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,transparent:true,stencilWrite:true,stencilRef:1,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp,side:T.DoubleSide});
const edgeOf=(c,k)=>new T.ShaderMaterial({uniforms:{uPx:pxU,uK:{value:k},uC:{value:new T.Color(c)}},transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,vertexShader:"uniform vec2 uPx;uniform float uK;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 n=(normalMatrix*normal).xy;gl_Position.xy+=n/max(length(n),1e-4)*uPx*uK*gl_Position.w;}",fragmentShader:"uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.);}"}),edgeM=edgeOf(0xffffff,1),haloM=edgeOf(0x0d2526,1.9);
const fillM=(c,l,o,k)=>new T.ShaderMaterial({uniforms:{uO:{value:o},uK:{value:k},uC:{value:new T.Color(c)},uL:{value:new T.Color(l)}},transparent:true,depthWrite:false,depthTest:false,vertexShader:"varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}",fragmentShader:"varying vec3 vN,vV;uniform vec3 uC,uL;uniform float uO,uK;void main(){float d=clamp(dot(normalize(vN),normalize(vV)),0.,1.);float r=pow(1.-d,1.7);if(d<=0.)discard;gl_FragColor=vec4(mix(uC,uL,r*.6),uO*(uK+(1.-uK)*r));}"});
const flats={},flat=(c,o=1,x={})=>flats[c+"|"+o+"|"+(x.depthTest===false)]||(flats[c+"|"+o+"|"+(x.depthTest===false)]=new T.MeshBasicMaterial(Object.assign({color:new T.Color(c).convertSRGBToLinear(),transparent:o<1,opacity:o,toneMapped:false,side:T.DoubleSide,depthWrite:o>=1},x)));
const pearl=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.32,emissive:0xffffff,emissiveIntensity:.42,clearcoat:.5,transparent:true});
const TR={transparent:true},dark=new T.MeshStandardMaterial({color:0x0c0e10,roughness:.6,envMapIntensity:.5,...TR}),strapM=new T.MeshStandardMaterial({color:0x0f2c30,roughness:1,envMapIntensity:.35,side:T.DoubleSide,...TR}),plateM=new T.MeshPhysicalMaterial({color:0x07090b,roughness:.42,envMapIntensity:.45,clearcoat:.3,side:T.DoubleSide,...TR}),blueM=new T.MeshBasicMaterial({color:new T.Color(ESTL).convertSRGBToLinear(),toneMapped:false,depthTest:false,side:T.DoubleSide}),dimM=new T.MeshPhysicalMaterial({color:0xe8430f,roughness:.55,emissive:0xff4a12,emissiveIntensity:.22,envMapIntensity:.3,transparent:true});

/* ---------- small maths: position and spin of a rigid body from points (Horn 1987) ---------- */
function eig4(A){const v=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];for(let s=0;s<12;s++){let o=0;for(let p=0;p<3;p++)for(let q=p+1;q<4;q++){o+=A[p][q]**2;if(Math.abs(A[p][q])<1e-14)continue;const th=(A[q][q]-A[p][p])/(2*A[p][q]),t=(th<0?-1:1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),n=t*c;
 for(let k=0;k<4;k++){const a=A[k][p],b=A[k][q];A[k][p]=c*a-n*b;A[k][q]=n*a+c*b}for(let k=0;k<4;k++){const a=A[p][k],b=A[q][k];A[p][k]=c*a-n*b;A[q][k]=n*a+c*b}for(let k=0;k<4;k++){const a=v[k][p],b=v[k][q];v[k][p]=c*a-n*b;v[k][q]=n*a+c*b}}if(o<1e-18)break}
 let m=0;for(let i=1;i<4;i++)if(A[i][i]>A[m][m])m=i;return v.map(r=>r[m])}
const mean=P=>P.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/P.length);
function fit(P,Q){const a=mean(P),b=mean(Q),S=[[0,0,0],[0,0,0],[0,0,0]];P.forEach((p,i)=>{const x=p.clone().sub(a).toArray(),y=Q[i].clone().sub(b).toArray();for(let r=0;r<3;r++)for(let c=0;c<3;c++)S[r][c]+=x[r]*y[c]});
 const k=1/(Math.abs(S[0][0])+Math.abs(S[1][1])+Math.abs(S[2][2])+1e-9),[[xx,xy,xz],[yx,yy,yz],[zx,zy,zz]]=S.map(r=>r.map(x=>x*k));
 const q=eig4([[xx+yy+zz,yz-zy,zx-xz,xy-yx],[yz-zy,xx-yy-zz,xy+yx,zx+xz],[zx-xz,xy+yx,-xx+yy-zz,yz+zy],[xy-yx,zx+xz,yz+zy,-xx-yy+zz]]),Q4=new T.Quaternion(q[1],q[2],q[3],q[0]).normalize();
 return new T.Matrix4().compose(b.sub(a.applyQuaternion(Q4)),Q4,V(1,1,1))}
const about=(p,ax,an)=>new T.Matrix4().makeTranslation(p.x,p.y,p.z).multiply(new T.Matrix4().makeRotationAxis(ax,an)).multiply(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
/* typical error of spin, tilt and position for markers P that are each off by s mm (first order) */
function spread(P,ax,mid,s){const c=mean(P),J=[0,0,0,0,0,0,0,0,0];P.forEach(p=>{const r=p.clone().sub(c),q=r.toArray(),d=r.lengthSq();for(let i=0;i<3;i++)for(let j=0;j<3;j++)J[i*3+j]+=(i===j?d:0)-q[i]*q[j]});
 const M=new T.Matrix3().fromArray(J),I=M.clone().invert(),va=u=>u.dot(u.clone().applyMatrix3(I)),e1=V(1,0,0).projectOnPlane(ax).normalize(),e2=ax.clone().cross(e1);
 const r=mid.clone().sub(c),ps=[V(1,0,0),V(0,1,0),V(0,0,1)].reduce((t,u)=>t+va(r.clone().cross(u)),0);
 return{spin:s*Math.sqrt(va(ax))/RAD,list:s*Math.sqrt(va(e1))/RAD,turn:s*Math.sqrt(va(e2))/RAD,tilt:s*Math.sqrt((va(e1)+va(e2))/2)/RAD,pos:s*Math.sqrt(3/P.length+ps)}}

/* ---------- set-ups. h: height along the bone (0 lower end, 1 upper end); a: degrees round the leg, 0 lateral side, 90 front ---------- */
const SET={
 one:{n:"One",m:[[.5,20]],t:"One marker",s:"It fixes one point. The bone can still rotate in any direction about that point."},
 two:{n:"Two",m:[[.74,20],[.3,14]],t:"Two markers",s:"They also fix the direction of the line between them. The bone can still rotate about that line."},
 line:{n:"In a line",m:[[.74,18],[.52,17],[.3,15]],t:"Three in a line",s:"Three in a line tell as much as two. The rotation about the line is still free.",line:1},
 three:{n:"Three",m:[[.72,2],[.34,-12],[.5,72]],t:"Three, spread out",s:"The smallest set that fixes position, direction and axial rotation. The error grows as one marker comes near the line of the other two."},
 four:{n:"Four",m:[[.72,-14],[.68,66],[.32,-14],[.34,58]],t:"Four, spread out",s:"Errors partly average out, and the set still works when one marker is hidden."},
 plate:{n:"Plate",m:[[.6,-4],[.6,40],[.4,-4],[.4,40]],t:"Rigid marker cluster",s:"The plate keeps its shape, so its markers cannot move apart. It moves with the skin as one piece, and that error does not show.",rigid:1},
 skin:{n:"Skin",m:[[.42,8]],t:"One marker and two joint centres",s:"The joint centres give the direction. The single marker only gives the axial rotation, as in Plug-in Gait.",joint:1},
 wand:{n:"Wand",m:[[.42,8]],t:"Wand and two joint centres",s:"The marker sits further from the bone, so the same marker error rotates the bone less. Soft tissue artefact still rotates it just as much.",joint:1,wand:75}};
/* pelvis. Places: front (ASIS), back (PSIS), crest (side of the iliac crest), sac (skin midway between the two PSIS); R right, L left */
const PSET={
 asis:{n:"ASIS",m:["asisR","asisL"],az:28,t:"Two markers on the ASIS",s:"The line between them is known. The pelvis can still tilt forward and back around it."},
 sac:{n:"ASIS, sacrum",m:["asisR","asisL","sac"],az:64,t:"ASIS and one sacral marker",s:"The Helen Hayes layout. The single marker sits midway between the two PSIS and alone sets the tilt."},
 four:{n:"ASIS, PSIS",m:["asisR","asisL","psisR","psisL"],az:64,t:"Four markers, ASIS and PSIS",s:"The midpoint of the two PSIS takes the place of the sacral marker. If one marker is hidden, the other three still fix the pelvis."},
 crest:{n:"Crest, PSIS",m:["crestR","crestL","psisR","psisL"],az:118,t:"Iliac crests and PSIS",s:"An alternative when the ASIS are hidden. The ASIS are still needed in the static trial, for the hip centre."},
 six:{n:"All six",m:["asisR","asisL","crestR","crestL","psisR","psisL"],az:64,t:"ASIS, crests and PSIS",s:"Two or three markers can be hidden and the pelvis is still fixed."},
 clus:{n:"Cluster",m:["sac"],az:148,t:"Rigid marker cluster on the sacrum",s:"The plate keeps its shape. The ASIS are pointed in during the static trial, so nothing has to stay visible at the front.",rigid:1}};
/* the markers that place a joint centre: each of the two sliders moves one of them */
const JSET={
 hip:{seg:"pelvis",az:52,el:12,zoom:1.2,n:"Hip centre",sec:["right femur"],t:"ASIS and PSIS markers",s:"The hip centre cannot be touched. An equation places it from these four markers, so their error moves it, and the equation adds an error of its own.",
  a:["Soft tissue in front of both ASIS",0,30],b:["Right ASIS marker",-20,20,"up","down"]},
 knee:{seg:"thigh",az:58,el:20,zoom:1.8,n:"Knee centre",sec:["right tibia","right fibula"],t:"Lateral and medial knee markers",s:"The midpoint of the two is the knee centre, and the line between them sets the axial rotation of the thigh. Moved the same way, they shift the centre. Moved opposite ways, they rotate the thigh while the centre stays right.",
  a:["Lateral marker",-20,20,"forward","back"],b:["Medial marker",-20,20,"forward","back"]},
 ank:{seg:"shank",az:58,el:20,zoom:1.7,n:"Ankle centre",sec:[],t:"Lateral and medial ankle markers",s:"The midpoint of the two is the ankle centre, and the line between them sets the axial rotation of the shank. The ankle is narrower than the knee, so the same error rotates the bone more.",
  a:["Lateral marker",-20,20,"forward","back"],b:["Medial marker",-20,20,"forward","back"]}};
let J={},LEG=0;const JM=()=>st.mode==="joint",axes=(o,y,z)=>{y=y.clone().normalize();z=z.clone().projectOnPlane(y).normalize();return new T.Matrix4().makeBasis(y.clone().cross(z),y,z).setPosition(o)},from=(a,b)=>b.clone().multiply(a.clone().invert());
/* hip centre by three equations. Pelvis axes: middle of the ASIS, side to side, plane through the PSIS */
function pelvisOf([aR,aL,pR,pL]){const o=aR.clone().lerp(aL,.5),b=pR.clone().lerp(pL,.5),z=aR.clone().sub(aL).normalize(),x=o.clone().sub(b).projectOnPlane(z).normalize(),y=z.clone().cross(x),W=aR.distanceTo(aL),P=o.distanceTo(b),G=LEG,C=.115*G-15.3,X=.1288*G-48.56,t=28.4*RAD,be=18*RAD,c={};
 for(const[n,a,u,l]of[["Bell",-.19*W,-.3*W,.36*W],["Davis",-X*Math.cos(be)+C*Math.cos(t)*Math.sin(be),-X*Math.sin(be)-C*Math.cos(t)*Math.cos(be),.5*W-C*Math.sin(t)],["Harrington",-.24*P-9.9,-.16*W-.04*G-7.1,.28*P+.16*W+7.9]])c[n]=o.clone().addScaledVector(x,a).addScaledVector(y,u).addScaledVector(z,l);
 return{c,W,P,G,x,y,z,m:new T.Matrix4().makeBasis(x,y,z).setPosition(o),tilt:Math.asin(-x.y)/RAD}}
const angle=(u,v)=>u.angleTo(v)/RAD,flex=(u,f)=>Math.atan2(u.dot(f),u.y)/RAD;
function joint(){const[a,b]=st.off[st.j],k=J.knee,n=J.ank,h=J.hip.c,out=k.m[0].clone().sub(k.m[1]),fw=segs[st.j==="ank"?"shank":"thigh"].fr;
 if(st.j==="hip"){const q0=["asisR","asisL","psisR","psisL"].map(i=>land[i].clone()),A=pelvisOf(q0),q=q0.map((p,i)=>p.clone().addScaledVector(A.x,i<2?a:0).addScaledVector(A.y,i?0:b)),B=pelvisOf(q),c=B.c[st.eq],u0=h.clone().sub(k.c),u=c.clone().sub(k.c),t=B.tilt-A.tilt,X=V(1,0,0);
  return{q0,q,c0:h,c,all:B.c,M:from(A.m,B.m),M2:from(axes(k.c,u0,out),axes(k.c,u,out)),rows:[["Direction of the thigh",angle(u0,u)],["Direction of the pelvis",new T.Quaternion().setFromRotationMatrix(from(A.m,B.m)).angleTo(new T.Quaternion())/RAD],["Hip flexion",Math.abs(flex(u,X)-flex(u0,X)-t)]]}}
 const j=J[st.j],q0=j.m.map(p=>p.clone()),q=q0.map((p,i)=>p.clone().addScaledVector(fw,i?b:a)),c=mean(q),w=q[0].clone().sub(q[1]);
 if(st.j==="knee"){const aw=n.m[0].clone().sub(n.m[1]),M=from(axes(h,h.clone().sub(k.c),out),axes(h,h.clone().sub(c),w)),M2=from(axes(n.c,k.c.clone().sub(n.c),aw),axes(n.c,c.clone().sub(n.c),aw)),s=segs.thigh,ax=s.hi.clone().sub(s.lo).normalize(),turn=Math.abs(spinNow(M,s,ax)),bend=c=>flex(h.clone().sub(c),fw)-flex(c.clone().sub(n.c),fw);
  return{q0,q,c0:k.c,c,M,M2,rows:[["Hip rotation",turn],["Knee flexion",Math.abs(bend(c)-bend(k.c))],["Knee ab/adduction at 60° flexion",Math.asin(Math.sin(turn*RAD)*Math.sin(60*RAD))/RAD]]}}
 const M=from(axes(k.c,k.c.clone().sub(n.c),q0[0].clone().sub(q0[1])),axes(k.c,k.c.clone().sub(c),w)),s=segs.shank;
 return{q0,q,c0:n.c,c,M,M2:null,rows:[["Knee and ankle rotation",Math.abs(spinNow(M,s,s.hi.clone().sub(s.lo).normalize()))],["Direction of the shank",angle(k.c.clone().sub(n.c),k.c.clone().sub(c))]]}}
let bones=[];const PDIR={},HJC=[];let D,land,MESH={},segs,mk=[],az=50,el=13,zoom=1,azG=null,elG=null,zoomG=null,free=false,goal=V(),tgt=V(),dist=2000,cur={},dirty=true,clock=1.8,until=0,drag=null;
const dyn=new T.Group(),ghosts=new T.Group(),lm=new T.Group();scene.add(dyn,ghosts,lm);
const seg=()=>segs[st.seg],PEL=()=>st.seg==="pelvis",set=()=>JM()?JSET[st.j]:PEL()?PSET[st.pset]:SET[st.set],ray=new T.Raycaster();
function onSkin(h,a){const s=seg(),o=s.lo.clone().lerp(s.hi,h),d=s.out.clone().multiplyScalar(Math.cos(a*RAD)).addScaledVector(s.fr,Math.sin(a*RAD));ray.set(o,d);ray.near=0;ray.far=400;const x=ray.intersectObject(MESH.hit,false);const p=x.length?x[x.length-1].point:o.clone().addScaledVector(d,70);return{p,d,o,r:p.distanceTo(o)}}
function onPelvis(n){const d=PDIR[n],b=land[n].clone();ray.set(b,d);ray.near=0;ray.far=140;const x=ray.intersectObject(MESH.hitT,false);return{p:b.clone().addScaledVector(d,Math.max(4,x.length?x[x.length-1].distance:4)),d:d.clone()}}
function place(){const S=set();if(JM()){cur.J=joint();mk=cur.J.q.map(q=>({p:q.clone(),q,d:V(0,1,0)}));build();return}if(PEL()){if(S.rigid){const k=onPelvis("sac"),u=V(0,1,0).projectOnPlane(k.d).normalize(),w=u.clone().cross(k.d).normalize(),f=k.p.clone().addScaledVector(k.d,7);mk=[[0,30],[-30,-22],[30,-22]].map(([a,b])=>({p:f.clone(),d:k.d,q:f.clone().addScaledVector(w,a).addScaledVector(u,b).addScaledVector(k.d,12)}));mk.box={f,d:k.d,u,w}}
  else mk=S.m.map((n,i)=>{const k=(S.moved||{})[i]||onPelvis(n);return{p:k.p.clone(),d:k.d.clone(),q:k.p.clone().addScaledVector(k.d,9)}});build();return}
 mk=S.m.map(([h,a])=>{const k=onSkin(h,a);k.h=h;k.a=a;k.q=k.p.clone().addScaledVector(k.d,9+(S.wand||0));return k});
 if(S.line){const a=mk[0].q,b=mk[2].q,l=b.clone().sub(a).normalize();mk[1].q=a.clone().addScaledVector(l,mk[1].q.clone().sub(a).dot(l))}
 if(S.rigid){const m=S.m,h=(m[0][0]+m[2][0])/2,a=(m[0][1]+m[1][1])/2,k=onSkin(h,a);let R=0;for(const x of[-1,0,1])for(const y of[-1,0,1])R=Math.max(R,onSkin(h+x*.11,a+y*22).r);mk.plate={h,a,k,R:R+2};mk.forEach(q=>{const c=onSkin(q.h,q.a);q.q=c.o.clone().addScaledVector(c.d,R+13)})}
 build()}
const visible=()=>!JM()&&st.hide&&mk.length>1?mk.slice(0,-1):mk;

/* ---------- what is drawn round the leg ---------- */
const ball=new T.SphereGeometry(9.5,40,28),pin=new T.CylinderGeometry(6.5,8,4,28);
const rod=new T.CylinderGeometry(1,1,1,16),dot=new T.SphereGeometry(7,28,20),UP=V(0,1,0);
const lay=(g,a,b,r)=>{g.position.copy(a).lerp(b,.5);g.scale.set(r,a.distanceTo(b),r);g.quaternion.setFromUnitVectors(UP,V().copy(b).sub(a).normalize());return g},tube=(a,b,r,m)=>lay(new T.Mesh(rod,m),a,b,r);
/* what is made anew at each change is freed here; the shared shapes stay */
const drop=g=>{g.traverse(o=>{if(!o.isMesh)return;if(o.geometry.userData.own)o.geometry.dispose();if(o.material.userData.own)o.material.dispose()});g.clear()},mine=g=>{g.userData.own=1;return g};
/* the thin lines and the triangle between the markers: made once, moved at each frame */
const link=new T.Group(),lineM=flat(0xffffff,.95,{depthTest:false}),rods=[],triG=new T.BufferGeometry();let used=0;triG.setAttribute("position",new T.BufferAttribute(new Float32Array(18),3).setUsage(T.DynamicDrawUsage));triG.setIndex([0,1,2,0,2,3,0,3,4,0,4,5]);const tri=new T.Mesh(triG,flat(0xffffff,.17,{depthTest:false}));tri.frustumCulled=false;tri.renderOrder=7;link.add(tri);scene.add(link);
const line=(a,b,r)=>{let m=rods[used];if(!m){m=rods[used]=new T.Mesh(rod,lineM);m.renderOrder=8;link.add(m)}used++;m.visible=true;lay(m,a,b,r)};
function dashed(a,b,r,m,n=18){const g=new T.Group();for(let i=0;i<n;i++)g.add(tube(a.clone().lerp(b,i/n),a.clone().lerp(b,(i+.55)/n),r,m));return g}
function patch(h0,h1,a0,a1,off,nu,nv,rf){const p=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const h=h0+(h1-h0)*j/nv,a=a0+(a1-a0)*i/nu,k=rf?null:onSkin(h,a);if(k)p.push(...k.p.addScaledVector(k.d,off).toArray());else{const s=seg(),d=s.out.clone().multiplyScalar(Math.cos(a*RAD)).addScaledVector(s.fr,Math.sin(a*RAD));p.push(...s.lo.clone().lerp(s.hi,h).addScaledVector(d,rf+off).toArray())}}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=j*(nu+1)+i;ix.push(q,q+1,q+nu+1,q+1,q+nu+2,q+nu+1)}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return mine(g)}
function build(){cur.n=(cur.n||0)+1;if(!drag)cur.age=cur.n>1?0:9;drop(dyn);const S=set(),s=seg();
 dyn.items=mk.map(k=>{const g=new T.Group();if(!S.rigid){if(!JM()){const c=new T.Mesh(pin,dark);c.position.copy(k.p).addScaledVector(k.d,1.5);c.quaternion.setFromUnitVectors(V(0,1,0),k.d);g.add(c)}}
  if(S.wand)g.add(tube(k.p,k.q,2.4,dark));const b=new T.Mesh(ball,pearl);b.position.copy(k.q);if(JM())b.scale.setScalar(.72);b.castShadow=true;g.add(b);g.ball=b;dyn.add(g);return g});
 if(PEL()&&S.rigid){const {f,d,u,w}=mk.box,pl=new T.Group(),b=new T.Mesh(mine(new T.BoxGeometry(92,84,4)),plateM);b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(w,u,d));b.position.copy(f);b.castShadow=true;pl.add(b);dyn.add(pl);dyn.plate=pl;dyn.items.forEach((g,i)=>{const c=new T.Mesh(pin,dark);c.position.copy(mk[i].q).addScaledVector(d,-8);c.quaternion.setFromUnitVectors(UP,d);g.add(c)})}
 else if(S.rigid){const {h,a,R}=mk.plate,L=s.len,dh=70/L,pl=new T.Group();
  for(const y of[.62,-.62]){const e=new T.Mesh(patch(h+y*dh-15/L,h+y*dh+15/L,0,360,1.6,72,3),strapM);e.receiveShadow=true;pl.add(e)}
  const da=36,f=new T.Mesh(patch(h-dh,h+dh,a-da,a+da,4,28,10,R),plateM),b=new T.Mesh(patch(h-dh,h+dh,a-da,a+da,0,28,10,R),plateM);f.castShadow=true;pl.add(f,b);
  mk.forEach(k=>{const c=new T.Mesh(pin,dark),q=onSkin(k.h,k.a);c.position.copy(q.o).addScaledVector(q.d,R+5);c.quaternion.setFromUnitVectors(V(0,1,0),q.d);pl.add(c)});dyn.add(pl);dyn.plate=pl}
 else dyn.plate=null;
 dyn.traverse(o=>{if(o.isMesh)o.renderOrder=o.material===strapM?8:o.material===plateM?9:o.geometry===ball?11:10});
 drop(lm);if(JM()){const R=cur.J,wh=flat(0xffffff,1,{depthTest:false}),jc=flat(JC,1,{depthTest:false}),bk=flat(0x0d2526,1,{depthTest:false}),put=(o,k)=>{o.renderOrder=k;lm.add(o)},sm=(p,m,z,k)=>{for(const[u,f]of[[bk,1.45],[m,1]]){const x=new T.Mesh(dot,u);x.scale.setScalar(z*f);x.position.copy(p);put(x,f>1?k-.1:k)}};
  /* white: the right place of the marker, the true joint centre and the true hinge. Light blue: what the markers give */
  R.q0.forEach((p,i)=>{if(p.distanceTo(R.q[i])>1){sm(p,wh,.4,12);put(tube(p,R.q[i],.9,wh),12)}});
  if(st.j!=="hip"){const g=dashed(R.q0[0],R.q0[1],1,wh,16);g.traverse(o=>o.renderOrder=12.9);lm.add(g);put(tube(R.q[0],R.q[1],2.2,bk),12.8);put(tube(R.q[0],R.q[1],1.3,jc),13)}
  sm(R.c0,wh,st.j==="hip"?.6:.4,14);if(R.c.distanceTo(R.c0)>.3)sm(R.c,jc,st.j==="hip"?.6:.4,15)}
 else if(S.joint){for(const j of s.joints){const c=new T.Mesh(dot,blueM);c.position.copy(j.c);c.renderOrder=9;lm.add(c)}const l=dashed(s.lo,s.hi,1.3,blueM,22);l.traverse(o=>o.renderOrder=8);lm.add(l)}
 /* ghosts */
 drop(ghosts);const parts=s.bones.map(n=>MESH[n]),n=visible().length,parts2=JM()?S.sec.map(n=>MESH[n]):[],free=!JM()&&!S.joint&&(n<3||(S.line));cur.free=free?(n===1?"all":"spin"):null;ghosts.fan=[];
 const copy=(...ms)=>copyOf(parts,...ms),copyOf=(parts,...ms)=>{const g=new T.Group();ms.forEach(([m,k,c])=>parts.forEach(p=>{const x=new T.Mesh(p.geometry,m);x.renderOrder=k;if(c)x.castShadow=x.receiveShadow=true;g.add(x)}));g.matrixAutoUpdate=false;ghosts.add(g);return g};
 if(free)for(let i=0;i<(n===1?6:4);i++)ghosts.fan.push(copy([mine(fillM(0xd9e6e2,0xffffff,n===1?.3:.36,.08)),5.9]));
 ghosts.live=copy([errM,0,1]);ghosts.live2=parts2.length?copyOf(parts2,[errM2,0,1]):null;ghosts.real=copyOf([...parts,...parts2],[maskM,6],[haloM,6.1],[edgeM,6.2]);ghosts.parts=[...parts,...parts2];
 /* the dial that shows the spin */
 if(cur.dial){drop(cur.dial);scene.remove(cur.dial)}cur.dial=new T.Group();scene.add(cur.dial);
 sync();calc();dirty=true}
function dialDraw(spin,off){const g=cur.dial,s=seg();drop(g);const R=s.dial,c=s.lo.clone().lerp(s.hi,s.dialAt),up=s.hi.clone().sub(s.lo).normalize();
 g.position.copy(c);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(s.out,up,s.out.clone().cross(up)));
 const arc=(r0,r1,a0,a1,m)=>{const q=new T.Mesh(mine(new T.RingGeometry(r0,r1,96,1,a0,a1-a0)),m);q.rotation.x=-Math.PI/2;q.renderOrder=4;g.add(q)};
 arc(R-1,R+1,0,2*Math.PI,flat(0xf6f1e7,.4));const w=spin===null?Math.PI:Math.min(Math.PI,spin*RAD);
 /* band: typical spin error. White hand: the real bone. Yellow hand: the bone from the markers, now */
 const I=R-20;arc(I,R,off*RAD-w,off*RAD+w,flat(JM()?JC:ESTL,spin===null?.2:.5,{depthTest:false}));
 const hand=(m,k)=>{const x=new T.Mesh(rod,m);x.rotation.z=-Math.PI/2;x.scale.set(1.3,R+8,1.3);x.position.x=(R+8)/2;x.renderOrder=k;const t=new T.Group();t.add(x);g.add(t);return t};hand(flat(0xffffff,1,{depthTest:false}),13);g.hand=hand(flat(JM()?JC:ESTL,1,{depthTest:false}),14)}

/* ---------- numbers ---------- */
const f1=x=>x<.05?"0":x<10?x.toFixed(1):x.toFixed(0);
function calc(){if(JM()){const R=cur.J,e=R.c.distanceTo(R.c0),big=$("oS");big.classList.remove("free");big.firstChild.textContent=JSET[st.j].n+", off by";big.lastChild.textContent=f1(e)+" mm";["oT","oP","oF"].forEach((i,k)=>{const r=R.rows[k];$(i).style.display=r?"":"none";$(i).classList.remove("free");if(r){$(i).firstChild.textContent=r[0]+", off by";$(i).lastChild.textContent=f1(r[1])+"°"}});dialDraw(0,0);dirty=true;return}
 $("oF").style.display="";$("oF").firstChild.textContent="Marker error seen in the data";const S=set(),s=seg(),P=visible().map(k=>k.q),ax=s.hi.clone().sub(s.lo).normalize(),mid=s.hipR||s.lo.clone().lerp(s.hi,.5),e=S.rigid?0:st.err;let spin=null,tilt="",pos="",mis="";
 if(S.joint){const q=P[0].clone().sub(s.lo),r=q.sub(ax.clone().multiplyScalar(q.dot(ax))).length();cur.r=r;spin=Math.atan(e/r)/RAD;tilt="from the joints";pos="from the joints";mis="nothing to compare"}
 else if(cur.free==="all"){tilt="unknown";pos="one point only";mis="nothing to compare"}
 else if(cur.free){tilt=P.length===2||S.line?`± ${f1(Math.atan(e*Math.SQRT2/P[0].distanceTo(P[P.length-1]))/RAD)}°`:"";pos=PEL()?"unknown":"known, not the rotation";mis=P.length===2?"only their distance":"very little"}
 else{const x=spread(P,ax,mid,Math.max(e,1e-6));spin=x.spin;tilt=`± ${f1(x.tilt)}°`;pos=`± ${f1(x.pos)} mm`;if(PEL())tilt=`± ${f1(x.list)}° and ± ${f1(x.turn)}°`;mis=`${f1(e*Math.sqrt((3*P.length-6)/P.length))} mm`;if(spin>45)spin=null}
 if(S.rigid){tilt="fixed";pos=PEL()?"as pointed in":"fixed";mis="none"}cur.spin=spin;const phi=st.slip,big=$("oS");
 big.classList.toggle("free",spin===null);big.lastChild.innerHTML=spin===null?"unknown":phi?`${spin>=.05?`<small>± ${f1(spin)}°</small> `:""}${phi}° off`:`± ${f1(spin)}°`;
 for(const[i,x]of[["oT",tilt],["oP",pos],["oF",mis]]){$(i).lastChild.textContent=x;$(i).classList.toggle("free",x==="unknown"||x==="one point only")}
 for(const[i,x]of PEL()?[["oS","Tilt forward or back"],["oT","Obliquity and rotation"],["oP","Hip centre"]]:[["oS","Axial rotation"],["oT","Direction of the bone"],["oP","Position"]])$(i).firstChild.textContent=x;$("slipL").textContent=PEL()?"Skin tilts the markers":"Skin slides around the bone";
 dialDraw(spin,phi);dirty=true}

/* ---------- one frame ---------- */
const wob=(i,t)=>{const f=[.61,.83,1.07,.71,.97,.53],a=i*2.399;return V(Math.sin(t*f[i%6]*2.1+a)+Math.sin(t*f[(i+2)%6]*3.3+2*a),Math.sin(t*f[(i+1)%6]*2.4+3*a)+Math.sin(t*f[(i+3)%6]*2.9+a),Math.sin(t*f[(i+4)%6]*1.9+a*4)+Math.sin(t*f[(i+5)%6]*3.1+5*a))};
/* the turn of this one pose about the bone, in degrees */
function spinNow(m,s,ax){const q=s.out.clone().transformDirection(m).projectOnPlane(ax);return Math.atan2(q.dot(ax.clone().cross(s.out)),q.dot(s.out))/RAD}
const STEP=2.8,ease=x=>x*x*(3-2*x),amp=()=>still.matches||window.SHOT?1:ease(Math.min(1,cur.age===undefined?1:cur.age/1.4)),tryAt=t=>{const k=Math.floor(t/STEP),f=ease(Math.min(1,(t/STEP-k)*STEP/.9));return[k,f]};
function poseJ(){const s=seg(),R=cur.J,on=!st.noEst;mk.forEach(k=>{k.now=k.q});used=0;tri.visible=false;for(const m of rods)m.visible=false;ghosts.live.matrix.copy(R.M);errU.value.copy(R.M);if(ghosts.live2){ghosts.live2.matrix.copy(R.M2);errU2.value.copy(R.M2);ghosts.live2.visible=on}
 cur.dial.visible=false;ghosts.live.visible=on;ghosts.parts.forEach(m=>m.visible=!on);ghosts.real.visible=on&&!st.noReal;cur.now=spinNow(R.M,s,s.hi.clone().sub(s.lo).normalize());if(cur.dial.hand)cur.dial.hand.rotation.y=cur.now*RAD}
function pose(){bones.forEach(m=>m.visible=true);if(JM())return poseJ();const S=set(),s=seg(),ax=s.hi.clone().sub(s.lo).normalize(),am=amp(),phi=st.slip*am,slip=about(s.lo,ax,phi*RAD),t=window.SHOT?(window.SHOTT??1.3):clock,[tk,tf]=tryAt(t),err=i=>window.SHOTE?V(...window.SHOTE):wob(i+1,tk*1.7+1.3).lerp(wob(i+1,tk*1.7+3),tf).multiplyScalar(st.err*am);skinU.uPhi.value=phi*RAD;
 mk.forEach((k,i)=>{k.now=k.q.clone();if(!S.rigid&&st.err)k.now.add(err(i));k.now.applyMatrix4(slip)});
 dyn.items.forEach((g,i)=>{const k=mk[i];g.matrixAutoUpdate=false;g.matrix.copy(slip);if(!S.rigid)g.matrix.premultiply(new T.Matrix4().makeTranslation(...k.now.clone().sub(k.q.clone().applyMatrix4(slip)).toArray()));g.visible=!(st.hide&&mk.length>1&&i===mk.length-1)});
 if(dyn.plate){dyn.plate.matrixAutoUpdate=false;dyn.plate.matrix.copy(slip)}
 const vis=visible();used=0;tri.visible=false;
 if(vis.length>1&&!S.rigid){const N=vis.map(k=>k.now);
  if(cur.free){const a=N[0],b=N[N.length-1],d=b.clone().sub(a).normalize(),p=b.clone().addScaledVector(d,95),q=a.clone().addScaledVector(d,-95);for(let i=0;i<20;i++)line(p.clone().lerp(q,i/20),p.clone().lerp(q,(i+.55)/20),1.3)}
  else{const c=mean(N),q=PEL()?N.slice().sort((a,b)=>Math.atan2(a.z-c.z,a.x-c.x)-Math.atan2(b.z-c.z,b.x-c.x)):(N.length===4?[0,1,3,2]:[0,1,2]).map(i=>N[i]);q.forEach((p,i)=>line(p,q[(i+1)%q.length],1.2));const A=triG.attributes.position;for(let i=0;i<6;i++){const p=q[Math.min(i,q.length-1)];A.setXYZ(i,p.x,p.y,p.z)}A.needsUpdate=true;tri.visible=true}}
 if(S.joint){const p=mk[0].now;line(s.lo.clone().addScaledVector(ax,p.clone().sub(s.lo).dot(ax)),p,1.2)}
 for(let i=used;i<rods.length;i++)rods[i].visible=false;
 /* estimate */
 const P=vis.map(k=>k.q),N=vis.map(k=>k.now),live=ghosts.live;
 const swing=window.SHOT?.55:Math.sin(t*.95);
 if(S.joint){const ang=v=>{const q=v.clone().sub(s.lo);return Math.atan2(q.dot(s.fr),q.dot(s.out))};live.matrix.copy(about(s.lo,ax,ang(N[0])-ang(P[0])))}
 else if(cur.free==="all"){const p=N[0],w=[[1,.2,.1],[-.7,.3,.8],[.2,.1,1],[-.2,.9,-.6],[.6,-.3,-.9],[-1,.1,-.2]];ghosts.fan.forEach((g,i)=>g.matrix.copy(about(p,V(...w[i]).normalize(),(.26+.09*i)*(i%2?-1:1))));live.matrix.copy(about(p,V(Math.sin(t*.4),.35,Math.cos(t*.53)).normalize(),.42*swing))}
 else if(cur.free){const a=N[0],d=N[N.length-1].clone().sub(a).normalize();const w=PEL()?.4:.62;ghosts.fan.forEach((g,i)=>g.matrix.copy(about(a,d,[-w,-w/2,w/2,w][i])));live.matrix.copy(about(a,d,w*swing))}
 else live.matrix.copy(fit(P,N));
 if(cur.free&&am<1){const Q=new T.Quaternion(),X=V(),Z=V();live.matrix.decompose(X,Q,Z);const c=N[0],l=X.clone().add(c.clone().applyQuaternion(Q)).sub(c);Q.slerp(new T.Quaternion(),1-am);live.matrix.compose(c.clone().add(l.multiplyScalar(am)).sub(c.clone().applyQuaternion(Q)),Q,V(1,1,1))}
 cur.dial.visible=false;ghosts.live.visible=!st.noEst;ghosts.fan.forEach(g=>g.visible=!st.noEst);ghosts.parts.forEach(m=>m.visible=!!st.noEst);ghosts.real.visible=!st.noReal&&!st.noEst;errU.value.copy(live.matrix);cur.now=spinNow(live.matrix,s,ax);if(cur.dial.hand)cur.dial.hand.rotation.y=cur.now*RAD;
}
function camera(){const w=stage.clientWidth,h=stage.clientHeight,s=seg();cam.aspect=w/h;const need=s.view/zoom,f=Math.tan(cam.fov*RAD/2);dist=Math.max(need/2/f,s.wide/zoom/2/f/cam.aspect);
 cam.position.set(tgt.x+dist*Math.cos(el*RAD)*Math.cos(az*RAD),tgt.y+dist*Math.sin(el*RAD),tgt.z+dist*Math.cos(el*RAD)*Math.sin(az*RAD));cam.lookAt(tgt);{const b=c2.clientWidth||0,p=PEL();cam.setViewOffset(w,h,p?0:-b*.3,p?b*.34:0,w,h)}cam.updateProjectionMatrix();cam.updateMatrixWorld();nmat.setFromMatrix4(cam.matrixWorldInverse);
 const r=V(1,0,0).applyQuaternion(cam.quaternion),b=V(0,0,1).applyQuaternion(cam.quaternion);key.target.position.copy(tgt);key.position.copy(tgt).addScaledVector(r,-600).addScaledVector(b,900).add(V(0,900,0));rim.target.position.copy(tgt);rim.position.copy(tgt).addScaledVector(r,900).addScaledVector(b,-900).add(V(0,300,0));
 const c=key.shadow.camera;c.left=c.bottom=-480;c.right=c.top=480;c.near=200;c.far=2600;c.updateProjectionMatrix()}
let sig='';function frame(){camera();pose();const k=[az,el,zoom,tgt.x|0,tgt.y|0,stage.clientWidth,st.mus,st.seg,st.slip,cur.n,drag?clock+Math.random():0].join();if(k!==sig){sig=k;rd.shadowMap.needsUpdate=true}along();rd.render(scene,cam)}
const oc=new T.OrthographicCamera(-1,1,1,-1,10,2400),c2=$("c2"),g2=c2.getContext("2d");
function along(){const box=c2.parentNode,on=!st.noEst;box.style.display=on?"":"none";if(!on)return;const s=seg(),n=c2.width,W=cv.width,H=cv.height,ax=s.hi.clone().sub(s.lo).normalize(),h=PEL()?150:s.dial*(JM()?1.16:1.48),c=PEL()?s.mid.clone().setZ(0):s.lo.clone().lerp(s.hi,.5);
 oc.left=oc.bottom=-h;oc.right=oc.top=h;oc.position.copy(c).addScaledVector(ax,900);oc.up.copy(s.fr);oc.lookAt(c);oc.updateProjectionMatrix();oc.updateMatrixWorld();
 const was=[],see=(o,v)=>{was.push([o,o.visible]);o.visible=v};scene.children.forEach(o=>{if(o.isMesh)see(o,false)});see(cur.dial,!(JM()&&PEL()));see(lm,JM());if(ghosts.live2)see(ghosts.live2,PEL());if(st.noEst)ghosts.parts.forEach(o=>see(o,true));
 const px=pxU.value.clone(),p=c2.clientWidth;pxU.value.set(2*1.4/p,2*1.4/p);nmat.setFromMatrix4(oc.matrixWorldInverse);const v=new T.Vector4();rd.getViewport(v);const pr=rd.getPixelRatio();rd.setViewport(0,0,n/pr,n/pr);rd.render(scene,oc);g2.clearRect(0,0,n,n);g2.drawImage(cv,0,H-n,n,n,0,0,n,n);
 rd.setViewport(v);pxU.value.copy(px);nmat.setFromMatrix4(cam.matrixWorldInverse);for(const[o,x]of was)o.visible=x;$("ang").textContent=JM()&&PEL()?f1(cur.J.c.distanceTo(cur.J.c0))+" mm off":cur.free?(PEL()?"Tilt unknown":"Rotation unknown"):(PEL()?"Tilted ":"Rotated ")+Math.abs(cur.now).toFixed(0)+"°"}
let last=0,onScreen=true,raf=0,lost=false;const move=(p,q,d,k)=>p+(q-p)*(1-Math.exp(-d*k));
function tick(n){raf=requestAnimationFrame(tick);if(phone&&n-last<30)return;const d=Math.min(.05,(n-last)/1000);last=n;if(lost||!onScreen||document.hidden)return;if(!free)goal.copy(seg().mid);if(tgt.distanceTo(goal)>.5){tgt.lerp(goal,1-Math.exp(-d*7));dirty=true}
 if(azG!==null){az=move(az,azG,d,6);if(Math.abs(az-azG)<.2)azG=null;dirty=true}if(elG!==null){el=move(el,elG,d,6);if(Math.abs(el-elG)<.2)elG=null;dirty=true}if(zoomG!==null){zoom=move(zoom,zoomG,d,6);if(Math.abs(zoom-zoomG)<.003)zoomG=null;dirty=true}
 if(!still.matches&&cur.age<1.4){cur.age+=d;dirty=true}/* nothing moves by itself: the clock runs only after a tap on the button */
 if(clock<until){clock=still.matches?until:Math.min(until,clock+d*1.4);dirty=true}if(dirty){dirty=false;frame()}}
/* the view moves along the whole limb: 0 foot, 1 pelvis */
const path=u=>{const y=30+u*905,P=[[40,95],[95,80],[440,75],[820,86],[935,86]],Z=[[40,85],[95,80],[440,74],[820,60],[935,0]],f=A=>{for(let i=1;i<A.length;i++)if(y<=A[i][0]||i===A.length-1){const t=Math.max(0,Math.min(1,(y-A[i-1][0])/(A[i][0]-A[i-1][0])));return A[i-1][1]+t*(A[i][1]-A[i-1][1])}};return V(f(P),y,f(Z))};
const railSync=()=>{const r=$("along");if(r&&document.activeElement!==r)r.value=Math.round((goal.y-30)/9.05)},clampGoal=()=>{goal.y=Math.max(10,Math.min(1010,goal.y));goal.x=Math.max(-90,Math.min(280,goal.x));goal.z=Math.max(-190,Math.min(240,goal.z))};
const zMin=()=>seg().view/1500,setZoom=z=>{zoomG=null;zoom=Math.max(zMin(),Math.min(4,z));dirty=true},home=()=>{if(JM()){free=true;goal.copy(J[st.j].c);if(st.j==="hip")goal.y-=30;zoomG=JSET[st.j].zoom*(stage.clientWidth<700?.9:1)}else{free=false;goal.copy(seg().mid);zoomG=1}railSync()};
function pan(dx,dy){const k=2*dist*Math.tan(cam.fov*RAD/2)/stage.clientHeight;if(!free){free=true;goal.copy(tgt)}goal.addScaledVector(V(1,0,0).applyQuaternion(cam.quaternion),-dx*k).addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion),dy*k);clampGoal();tgt.copy(goal);railSync();dirty=true}
function size(){if(!stage.clientWidth)return;rd.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.6:2));rd.setSize(stage.clientWidth,stage.clientHeight,false);const px=phone?2:3;pxU.value.set(2*px/stage.clientWidth,2*px/stage.clientHeight);const b=c2.clientWidth;c2.width=c2.height=Math.min(cv.height,Math.round(b*rd.getPixelRatio()));dirty=true}

/* ---------- controls ---------- */
function sync(){{const b=$("next");b.textContent=cur.free?"Show another position that fits":"Show another random error";b.style.display=JM()||st.noEst||(!cur.free&&(set().rigid||!st.err))?"none":""}$("end").querySelector("figcaption span").textContent=PEL()?"Seen from the right":"Seen from above";$("fro").classList.toggle("p",PEL());$("kR").firstChild.nextSibling.textContent=PEL()?"Real pelvis":"Real bone";$("kC").lastChild.textContent=PEL()?"Pelvis from the markers":"Bone from the markers";$("kR").setAttribute("aria-pressed",!st.noReal);$("kC").setAttribute("aria-pressed",!st.noEst);host.classList.toggle("j",JM());for(const b of $("mode").children)b.setAttribute("aria-pressed",b.dataset.m===st.mode);$("geo").textContent=JM()?"Errors are geometry, worked out live on this leg.":"Errors are geometry, worked out live as a typical value (one standard deviation).";$("hjk").innerHTML=JM()?[["#fff","True centre, right marker place"],["#3ddcff",st.j==="hip"?"Hip centre from the equation":`${JSET[st.j].n} from the markers`]].map(([c,t])=>`<span style="--c:${c}">${t}</span>`).join(""):"";$("sets").style.display=JM()&&st.j!=="hip"?"none":"";
 if(JM()){const S=JSET[st.j],o=st.off[st.j];for(const b of $("jts").children)b.setAttribute("aria-pressed",b.dataset.j===st.j);["a","b"].forEach((i,k)=>{const[n,lo,hi,u,d]=S[i],e=$(i),v=o[k];e.min=lo;e.max=hi;e.value=v;$(i+"L").textContent=n;$(i+"O").textContent=!v?(u?"right place":"0 mm"):`${Math.abs(v)} mm${u?" "+(v>0?u:d):""}`});if(st.j==="hip")for(const b of $("sets").children)b.lastChild.textContent=cur.J?f1(cur.J.all[b.dataset.k].distanceTo(J.hip.c))+" mm off":""}
 host.style.setProperty("--l-est","#"+(JM()?JC:ESTL).toString(16));host.style.setProperty("--l-estc","#"+EST.toString(16));const S=set(),off=!JM()&&st.hide&&mk.length>1&&!S.rigid;$("ttl").textContent=S.t+(off?", one hidden":"");$("say").textContent=off?(PEL()?({2:"One is left. Only that point is fixed.",3:"Two are left. The pelvis can rotate about the line between them."})[mk.length]||(mk.length-1===3?"Three":"Five")+" are left and still fix the pelvis.":({4:"Three are left and still fix the bone.",3:S.line?"Two are left. The axial rotation is still free.":"Two are left. The bone can rotate about the line between them.",2:"One is left. Only that point is fixed."})[mk.length]):S.s;
 for(const b of $("sets").children)b.setAttribute("aria-pressed",b.dataset.k===(JM()?st.eq:PEL()?st.pset:st.set));for(const b of $("segs").children)b.setAttribute("aria-pressed",b.dataset.s===st.seg);
 $("err").disabled=!!S.rigid;$("errO").textContent=S.rigid?"fixed":st.err+" mm";$("errN").textContent=S.rigid?"Markers on a plate cannot move on their own.":"Separate errors: placement, camera noise, soft tissue.";$("slipO").textContent=st.slip+"°";const one=mk.length<2||(PEL()&&S.rigid);$("hide").disabled=one;$("hide").style.opacity=one?.4:1;$("hide").setAttribute("aria-pressed",st.hide);
 $("mus").setAttribute("aria-pressed",st.mus);$("skn").setAttribute("aria-pressed",st.skin);
 skinM.visible=trunkM.visible=st.skin;skinU.uOn.value=PEL()||JM()?0:1;MESH.muscles.forEach(m=>m.visible=st.mus||!(seg().hide.test(m.name)||(JM()&&(segs.thigh.hide.test(m.name)||segs.shank.hide.test(m.name)))));skinU.uA.value.copy(seg().hi);skinU.uB.value.copy(seg().lo)}
const picon={asis:[[4,9],[26,9]],sac:[[4,9],[26,9],[15,25]],four:[[4,9],[26,9],[10,25],[20,25]],crest:[[2,14],[28,14],[10,25],[20,25]],six:[[6,6],[24,6],[2,16],[28,16],[10,26],[20,26]],clus:[[15,9],[9,21],[21,21]]};
const icon={one:[[15,16]],two:[[15,5],[15,27]],line:[[15,4],[15,16],[15,28]],three:[[7,5],[7,27],[24,16]],four:[[6,6],[24,6],[24,26],[6,26]],plate:[[9,9],[21,9],[21,23],[9,23]],skin:[[21,16]],wand:[[29,16]]};
function setBtns(){$("sets").classList.toggle("p",PEL());$("sets").classList.toggle("e",JM());if(JM())$("sets").innerHTML=["Bell","Davis","Harrington"].map(k=>`<button data-k="${k}">${k}<small></small></button>`).join("");else if(PEL())$("sets").innerHTML=Object.keys(PSET).map(k=>`<button data-k="${k}"><svg viewBox="0 0 30 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${k==="clus"?'<rect x="2" y="2" width="26" height="28" rx="5"/>':'<path d="M3 11Q15 2 27 11L20 27H10Z" opacity=".45"/>'}${picon[k].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor" stroke="none"/>`).join("")}</svg>${PSET[k].n}</button>`).join("");
 else $("sets").innerHTML=Object.keys(SET).map(k=>{const p=icon[k],j=/skin|wand/.test(k);return`<button data-k="${k}"><svg viewBox="0 0 30 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${j?`<path d="M9 2v28"/><circle cx="9" cy="3" r="2.2" fill="currentColor"/><circle cx="9" cy="29" r="2.2" fill="currentColor"/><path d="M9 16h${p[0][0]-9}"/>`:k==="plate"?'<rect x="2" y="2" width="26" height="28" rx="5"/>':`<path d="M${p.join("L")}${p.length>2&&k!=="line"?"Z":""}" ${k==="two"||k==="line"?'stroke-dasharray="3 3"':""}/>`}${p.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor" stroke="none"/>`).join("")}</svg>${SET[k].n}</button>`}).join("")}
$("sets").onclick=e=>{const b=e.target.closest("button");if(b&&JM()){st.eq=b.dataset.k;place()}else if(b){if(PEL()){st.pset=b.dataset.k;azG=PSET[st.pset].az}else st.set=b.dataset.k;st.hide=false;place()}};
$("segs").onclick=e=>{const b=e.target.closest("button");if(b){const p=PEL();st.seg=b.dataset.s;if(p!==PEL()){st.hide=false;st.slip=0;$("slip").value=0;azG=PEL()?PSET[st.pset].az:50;setBtns()}home();place()}};
const go=()=>{const S=JSET[st.j];st.hide=false;if(JM()){st.seg=S.seg;azG=S.az;elG=S.el}else{azG=PEL()?PSET[st.pset].az:50;elG=13}setBtns();home();place()};
$("mode").onclick=e=>{const b=e.target.closest("button");if(b&&b.dataset.m!==st.mode){st.mode=b.dataset.m;st.j={pelvis:"hip",thigh:"knee",shank:"ank"}[st.seg];go()}};$("jts").onclick=e=>{const b=e.target.closest("button");if(b){st.j=b.dataset.j;go()}};
["a","b"].forEach((i,k)=>$(i).oninput=e=>{st.off[st.j][k]=+e.target.value;place()});
$("err").oninput=e=>{st.err=+e.target.value;sync();calc()};$("slip").oninput=e=>{st.slip=+e.target.value;sync();calc()};$("next").onclick=()=>{until=Math.max(until,clock)+STEP};$("hide").onclick=()=>{st.hide=!st.hide;build()};
$("kR").onclick=()=>{st.noReal=!st.noReal;if(st.noReal)st.noEst=false;sync();dirty=true};$("kC").onclick=()=>{st.noEst=!st.noEst;if(st.noEst)st.noReal=false;sync();dirty=true};$("mus").onclick=()=>{st.mus=!st.mus;sync();dirty=true};$("skn").onclick=()=>{st.skin=!st.skin;sync();dirty=true};$("all").onclick=()=>{free=true;goal.copy(path(.52));zoomG=seg().view/1130;railSync()};$("along").oninput=e=>{free=true;goal.copy(path(e.target.value/100));dirty=true};
$("zi").onclick=()=>{setZoom(zoom*1.25)};$("zo").onclick=()=>{setZoom(zoom/1.25)};
const at=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2]};
function hit(e){if(PEL()&&set().rigid)return -1;const b=cv.getBoundingClientRect();let best=e.pointerType==="touch"?30:20,n=-1;visible().forEach((k,i)=>{const v=(k.now||k.q).clone().project(cam),d=Math.hypot((v.x+1)/2*b.width-(e.clientX-b.left),(1-v.y)/2*b.height-(e.clientY-b.top));if(d<best){best=d;n=i}});return n}
cv.addEventListener("touchstart",e=>{const t=e.changedTouches[0];if(D&&(e.touches.length>1||hit({clientX:t.clientX,clientY:t.clientY,pointerType:"touch"})>=0))e.preventDefault()},{passive:false});cv.addEventListener("touchmove",e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
const fing=new Map();let two=null;const pair2=()=>{const[a,b]=[...fing.values()];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}};
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{if(!D)return;azG=elG=zoomG=null;try{cv.setPointerCapture(e.pointerId)}catch(x){}if(e.pointerType==="touch"){fing.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fing.size===2){two=pair2();drag=null;return}}const p=e.button===2||e.button===1||e.shiftKey;drag={i:p?-1:hit(e),pan:p,x:e.clientX,y:e.clientY};cv.style.cursor="grabbing"};
cv.onpointermove=e=>{if(fing.has(e.pointerId))fing.set(e.pointerId,{x:e.clientX,y:e.clientY});if(two&&fing.size===2){const n=pair2();if(two.d>20&&n.d>20)setZoom(zoom*n.d/two.d);pan(n.x-two.x,n.y-two.y);two=n;return}
 if(!drag){if(D&&e.pointerType!=="touch")cv.style.cursor=hit(e)>=0?"move":"grab";return}
 if(drag.pan){pan(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 if(drag.i<0){az+=(e.clientX-drag.x)*.45;el=Math.max(-20,Math.min(75,el+(e.pointerType==="touch"?0:(e.clientY-drag.y)*.3)));drag.x=e.clientX;drag.y=e.clientY;dirty=true;return}
 if(JM()){const S=JSET[st.j],k=mk[drag.i],o=st.off[st.j];if(drag.i>1)return;ray.setFromCamera(new T.Vector2(...at(e)),cam);const pl=new T.Plane().setFromNormalAndCoplanarPoint(ray.ray.direction,k.q),x=ray.ray.intersectPlane(pl,V());if(!x)return;const m=x.sub(cur.J.q0[drag.i]),put=(i,v)=>{o[i]=Math.round(Math.max(S["ab"[i]][1],Math.min(S["ab"[i]][2],v)))},A=st.j==="hip"?V(1,0,0):seg().fr,sx=A.clone().projectOnPlane(ray.ray.direction),f=sx.lengthSq()>.02?m.dot(sx)/sx.lengthSq():0;
  if(st.j==="hip"){put(0,f);if(drag.i===0)put(1,m.y)}else put(drag.i,f);place();return}
 if(PEL()){ray.setFromCamera(new T.Vector2(...at(e)),cam);ray.near=0;ray.far=9e3;const x=ray.intersectObject(MESH.hitT,false)[0];if(!x||x.point.y<800||x.point.y>1040)return;const S=set(),n=x.face.normal.clone();if(n.dot(ray.ray.direction)>0)n.negate();const m=about(seg().lo,V(0,0,1),-st.slip*RAD);(S.moved=S.moved||{})[drag.i]={p:x.point.clone().applyMatrix4(m),d:n.transformDirection(m)};place();return}
 ray.setFromCamera(new T.Vector2(...at(e)),cam);ray.near=0;ray.far=9e3;const x=ray.intersectObject(MESH.hit,false)[0];if(!x)return;const s=seg(),ax=s.hi.clone().sub(s.lo),q=x.point.clone().applyMatrix4(about(s.lo,ax.clone().normalize(),-st.slip*RAD)).sub(s.lo),S=set();
 const h=Math.max(.14,Math.min(.88,q.dot(ax)/ax.lengthSq())),a=Math.atan2(q.dot(s.fr),q.dot(s.out))/RAD;
 if(S.rigid){const p=mk.plate,dh=Math.max(.3,Math.min(.7,p.h+h-S.m[drag.i][0]))-p.h,da=((a-S.m[drag.i][1]+540)%360)-180;S.m=S.m.map(m=>[m[0]+dh,m[1]+da])}else if(S.line)S.m=S.m.map(m=>[m[0],m[1]+a-S.m[drag.i][1]]);else S.m[drag.i]=[h,a];place()};
cv.onpointerup=cv.onpointercancel=e=>{fing.delete(e.pointerId);if(fing.size<2)two=null;drag=null;cv.style.cursor="grab";dirty=true};
cv.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.004))},{passive:false});
const RO=new ResizeObserver(size),IO=new IntersectionObserver(e=>{onScreen=e[0].isIntersecting;dirty=true});RO.observe(stage);IO.observe(stage);
/* the browser can take the 3D memory away. Then the view is built again, once by itself and after that on request */
cv.addEventListener("webglcontextlost",e=>{e.preventDefault();if(dead||lost)return;lost=true;const again=()=>mount(host,base);if(!run.tries||Date.now()-run.tries>60000){run.tries=Date.now();setTimeout(()=>{if(!dead)again()},400)}else{const d=document.createElement("div");d.className="l-load l-lost";d.innerHTML="<p>The browser stopped the 3D view to save memory.</p>";const b=document.createElement("button");b.textContent="Start it again";b.onclick=again;d.append(b);stage.append(d)}});
function stop(){dead=true;cancelAnimationFrame(raf);RO.disconnect();IO.disconnect();scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});for(const k in flats)flats[k].dispose();own.forEach(o=>o.dispose());key.shadow.map&&key.shadow.map.dispose();rd.dispose();if(!lost)try{rd.forceContextLoss()}catch(e){}}

/* ---------- load ---------- */
async function data(){if(DATA.buf)return;const j=await(await fetch(url(base+"leg.json"))).json(),r=await fetch(url(base+"leg.txt"));if(!r.ok)throw new Error(r.status);const rdr=r.body.getReader(),buf=new Uint8Array(j.bytes),dec=new TextDecoder,tx=[];let n=0;for(;;){const{done,value}=await rdr.read();if(done)break;tx.push(dec.decode(value,{stream:true}));n+=value.length;const l=$("load");if(l)l.textContent=`Loading the leg, ${Math.min(100,Math.round(75*n/j.bytes))}%`}
 const s=atob(tx.join("").trim());for(let i=0;i<buf.length;i++)buf[i]=s.charCodeAt(i);DATA={j,buf}}
async function start(){await data();if(dead)return;const{j,buf}=DATA;
 const B=buf.buffer,hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,7)/997;MESH.muscles=[];
 for(const p of j.parts){const g=new T.BufferGeometry(),q=new Int16Array(B,p.p,p.nv*3),v=new Float32Array(p.nv*3);for(let i=0;i<v.length;i++)v[i]=q[i]*j.scale;g.setAttribute("position",new T.BufferAttribute(v,3));g.setAttribute("normal",new T.BufferAttribute(new Int8Array(B,p.nr,p.nv*3),3,true));g.setAttribute("aC",new T.BufferAttribute(new Uint8Array(B,p.c,p.nv*2),2,true));g.setIndex(new T.BufferAttribute(new Uint16Array(B,p.i,p.nf*3),1));
  const m=new T.Mesh(g,p.g==="skin"?skinM:p.g==="trunk"?trunkM:body(V(...p.ax),p.g==="muscle",.86+.3*hash(p.n)));m.name=p.n;if(p.g==="trunk"){m.renderOrder=5;MESH.hitT=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))}else if(p.g==="skin"){m.renderOrder=5;MESH.skin=m;MESH.hit=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))}else{m.castShadow=m.receiveShadow=true;if(p.g==="muscle")MESH.muscles.push(m);else{MESH[p.n]=m;bones.push(m)}}scene.add(m)}
 land={};for(const k in j.land)if(j.land[k].length)land[k]=V(...j.land[k]);land.sac=land.psisR.clone().lerp(land.psisL,.5);const L=k=>land[k].clone(),hip=L("hip"),kn=L("kneeL").lerp(L("kneeM"),.5),an=L("ankL").lerp(L("ankM"),.5);
 const mkSeg=(lo,hi,o)=>{const up=hi.clone().sub(lo),len=up.length();up.normalize();const ou=V(0,0,1).projectOnPlane(up).normalize(),fr=up.clone().cross(ou).negate();if(fr.x<0)fr.negate();return Object.assign({lo,hi,len,out:ou,fr,mid:lo.clone().lerp(hi,o.at)},o)};
 const pair=(a,b,g)=>{const d=a.clone().sub(b).normalize();return[a.clone().addScaledVector(d,g),b.clone().addScaledVector(d,-g)]};
 J={hip:{n:"Hip centre",c:hip,m:[]},knee:{n:"Knee, both sides",c:kn,m:pair(L("kneeL"),L("kneeM"),17)},ank:{n:"Ankle, both sides",c:an,m:pair(L("ankL"),L("ankM"),13)}};
 segs={thigh:mkSeg(kn,hip,{bones:["right femur"],joints:[J.hip,J.knee],at:.56,view:690,wide:330,dial:92,dialAt:-.02,tagAt:.9,hide:/sartorius|semi|tensor|vastus|rectus fem|gracilis|adductor|pectineus|biceps|iliotib|quadratus|gluteus|obtur|gemel|pirif/}),
  shank:mkSeg(an,kn,{bones:["right tibia","right fibula"],joints:[J.knee,J.ank],at:.39,view:640,wide:300,dial:76,dialAt:.02,tagAt:.86,hide:/tibialis|extensor hallucis longus|extensor digitorum longus|fibularis|soleus|plantaris|popliteus|gastroc|calcaneal tendon|flexor hallucis longus|flexor digitorum longus/})};
/* the pelvis: its long axis here is the line from the left to the right hip centre, so the "spin" is the tilt */
 const hR=L("hip"),hL=L("hipL"),N=(x,y,z)=>V(x,y,z).normalize();Object.assign(PDIR,{asisR:N(1,.1,.35),asisL:N(1,.1,-.35),psisR:N(-1,.05,.12),psisL:N(-1,.05,-.12),crestR:N(.1,.3,1),crestL:N(.1,.3,-1),sac:N(-1,.05,0)});
 segs.pelvis={lo:hL,hi:hR,len:hR.distanceTo(hL),out:V(1,0,0),fr:V(0,1,0),mid:V(88,893,4),hipR:hR,bones:["right hip bone","left hip bone","sacrum"],joints:[J.hip,{n:"",c:hL,m:[]}],view:430,wide:430,dial:78,dialAt:1.6,tagE:L("crestL").add(V(0,38,0)),tagR:L("asisL").add(V(0,-70,0)),hide:new RegExp("^(?!.*("+segs.shank.hide.source+")).*$")};
 LEG=L("asisR").distanceTo(L("ankM"));{const A=pelvisOf(["asisR","asisL","psisR","psisL"].map(L));HJC.length=0;for(const n in A.c)HJC.push({n,p:A.c[n],e:A.c[n].distanceTo(hR)});cur.pel=A}
 D=j;goal.copy(seg().mid);tgt.copy(goal);setBtns();railSync();$("load").remove();size();place();if(!window.SHOT)raf=requestAnimationFrame(tick);window.LAB={st,place,build,calc,sync,frame,size,SET,view:(a,e,z,t)=>{az=a;el=e;zoom=z;if(t)tgt.add(V(...t));},goal:()=>{free=false;zoom=1;goal.copy(seg().mid);tgt.copy(goal)},setBtns,go,rd,HJC,PSET,lose:()=>rd.forceContextLoss(),segs,seg,cam,mk:()=>mk,scene,cur,fit,spread,V};if(window.SHOT)window.LABT=([a,e,z],ph)=>{az=a;el=e;zoom=z*(ph?.9:1);tgt.copy(goal);sync();calc();frame();return $("out").innerText.replace(/\n+/g,' | ')};window.READY=true}
start().catch(e=>{if(dead)return;const l=$("load");if(l)l.textContent="The 3D leg could not load. Reload the page to try again.";console.error(e)});
$("err").value=st.err;$("slip").value=st.slip;
return{host,stop}}
return{mount,unmount,st}})();
