import { FULL } from "./looks.js";
/* The picture maker. One pose is lit from many directions, one after the other, and the results are averaged:
   soft shadows, smooth edges, and the same picture at any size. Works on phones: big pictures are made in tiles. */
const VS_COMMON = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;layout(location=4) in vec4 aT;
uniform vec4 uB[180];uniform int uMus;uniform float uBase;
void world(out vec3 p,out vec3 n){if(uMus==1){p=aP;n=aN;}else{int i=3*int(aC.w-uBase+.5);vec4 a=uB[i],b=uB[i+1],c=uB[i+2],q=vec4(aP,1.);p=vec3(dot(a,q),dot(b,q),dot(c,q));n=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN));}}
`;
const VS_SHADOW = VS_COMMON + `uniform mat4 uL;void main(){vec3 p,n;world(p,n);gl_Position=uL*vec4(p,1.);}`;
const FS_SHADOW = `#version 300 es
precision highp float;void main(){}`;
const VS_MAIN =
  VS_COMMON +
  `uniform mat4 uVP;uniform mat4 uL;uniform vec4 uHull;uniform float uMark;uniform highp sampler2D uGain;layout(location=5) in float aI;out vec3 vN,vW,vO;out vec4 vC,vM,vL,vT;flat out float vF,vG;
void main(){vec3 p,n;world(p,n);vec4 c=uVP*vec4(p,1.);if(uHull.x>0.){vec4 q=uVP*vec4(n,0.);vec2 d=q.xy*uHull.yz;float l=length(d);if(l>1e-6)c.xy+=d/l*uHull.x/uHull.yz*c.w;c.z+=uHull.w*c.w;}gl_Position=c;vN=n;vW=p;vO=aP;vC=aC;vM=aM;vT=aT;vF=abs(aI-uMark)<.5?1.:0.;vG=uMus==1?texelFetch(uGain,ivec2(int(aI+.5),0),0).r:1.;vL=uL*vec4(p+normalize(n)*.0016,1.);}`;
/* Muscles: the data colour is lit almost flat, so that it can be compared with the scale; depth comes from fine fibres and from
   the dark gap between two muscles. Highlights keep the hue. Bones: dry and dull, with stains, pores and a fine grain. The second output: bone (0.1),
   muscle (0.5) or chosen muscle (2.5), how active it is, and how far the place is from the eye. */
const FS_MAIN = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 vN,vW,vO;in vec4 vC,vM,vL,vT;layout(location=0) out vec4 o;layout(location=1) out vec4 r;
uniform sampler2DShadow uS;uniform vec3 uD,uE;uniform float uW,uPx,uFast,uSky,uAmb,uAmbM,uDif,uDifM,uSpec,uSheen,uRim,uFib,uBump,uGrain,uTone,uTex,uOrtho,uSoft,uInk;uniform float uPat,uStri,uPit;uniform vec3 uBone,uBone2,uLine,uLine2,uVw,uRimC,uTen;uniform float uD0;uniform int uMus;uniform vec4 uHull;uniform float uFlag;flat in float vF,vG;
float vis(){vec3 q=vL.xyz/vL.w*.5+.5;q.z-=.0008;float s=0.;for(int i=0;i<4;i++){vec2 d=vec2(float(i&1)-.5,float(i>>1)-.5)*uTex*1.4;s+=texture(uS,vec3(q.xy+d,q.z));}return s*.25;}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bend(vec3 N,float h,float k){vec3 a=dFdx(vW),b=dFdy(vW),x=cross(b,N),y=cross(N,a);float d=dot(a,x);vec3 g=sign(d)*(dFdx(h)*x+dFdy(h)*y);return normalize(abs(d)*N-k*g);}
#define BAND(f) (1.-smoothstep(.25,.6,e*(f)))
#define FINE(p,f) (e*(f)<.6?mix(.5,n3(p),BAND(f)):.5)
#define PORE(a,p,f) (e*(f)<.6?smoothstep(a,a+.16,n3(p))*BAND(f):0.)
void main(){
 float act=vT.w;r=vec4(uMus==1?.5:.1,uMus==1?act:0.,dot(vW-uE,uVw)+uD0,1.);
 if(uHull.x>0.){o=vec4(uMus==1?uLine:mix(uLine2,uLine,vC.r),1.);return;}
 if(uFlag>0.&&vC.w>.45&&vF>.5)r.x+=uFlag;
 vec3 V=uOrtho>.5?uVw:normalize(uE-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec3 A;float be=1.,fib=.5;vec3 T=vec3(0.);
 if(uMus==1){
  /* vG: how much the colour of this muscle is raised or lowered, so that light does not change what it says; below 0: a grey for the trial */
  A=vG<0.?vec3(-vG):vC.rgb*vG;be=vC.w;vec2 q=vM.xy;float tw=abs(vM.w);bool two=vM.w<0.;
  /* engraving: every muscle has a fixed number of lines, evenly spread around it, so that a line runs unbroken from end to end. Only where
     lines crowd together, at the rim of a flat muscle, every second one thins out. The share of ink is the activation everywhere.
     Resting muscle is outline only. */
  if(uInk>0.){
   float c=6.2831853,x=atan(q.y,q.x)/c,sg=two&&x<0.?-1.:1.,l2=max(dot(q,q),1e-9)*c;vec2 g2=sg*vec2(q.x*dFdx(q.y)-q.y*dFdx(q.x),q.x*dFdy(q.y)-q.y*dFdy(q.x))/l2+vec2(dFdx(vM.z),dFdy(vM.z))*tw/c;
   x=x*sg+vM.z*tw/c;float n=4.*max(2.,floor(vT.x/uInk*.25+.5)),w=max(length(g2)*n,1e-6),a=${FULL}*act*smoothstep(.03,.07,act),g=dot(N,V);
   float l=clamp(log2(w/min(.3,2.5*uPx/uInk)),0.,1.999),k=floor(l),f=l-k,y=x*n/exp2(k),e=w/exp2(k),d1=abs(fract(y*.5+.5)-.5)*2.,d2=abs(fract(y*.5)-.5)*2.;
   float h=max(clamp((a*(1.+f)*.5-d1)/e+.5,0.,1.),clamp((a*(1.-f)*.5-d2)/e+.5,0.,1.)*step(f,.999));
   h=mix(h,a,smoothstep(.45,.8,e))*step(.001,a);
   /* no value: an even light grey, which no share of lines gives */
   vec3 base=mix(vec3(1.),vec3(.62),smoothstep(.0,.5,-act));o=vec4(mix(base,uLine,max(h*step(0.,act),.35*(1.-smoothstep(.0,.2,g)))),1.);return;}
  if(two)q.x=abs(q.x);
  /* pennation: the fibres wind around the muscle, so that they lie on its surface on all sides */
  float tu=vM.z*tw,cu=cos(tu),su=sin(tu);q=vec2(cu*q.x-su*q.y,su*q.x+cu*q.y);
  float e=max(length(dFdx(q)),length(dFdy(q)));q+=.0009*vec2(sin(vM.z*31.+q.y*300.),sin(vM.z*23.+q.x*300.));
  /* bundles of fibres about six pixels wide at any size of the picture, and finer ones inside them */
  float s=max(0.,log2(uPx*3.4/.0007)),k=floor(s),m=s-k,P=.0007*exp2(k);
  float a=1.-smoothstep(.2,.5,e/P*.5),b=1.-smoothstep(.2,.5,e/P);
  float f1=mix(n2(q/P*.5+k*17.),n2(q/P*.25+k*17.+17.),m),f2=mix(n2(q/P+k*31.),n2(q/P*.5+k*31.+31.),m);fib=.5+(f1-.5)*a+(f2-.5)*.7*b;
  /* flesh ends in bundles, not in a mist */
  be=smoothstep(.3,.7,be+((f1-.5)*a*1.7+(f2-.5)*b*2.6)*be*(1.-be)*2.);A=mix(uTen,A,be);
  N=bend(N,(f1*a*2.+f2*b)*P*(1.+m)*.16*uBump*be,1.);T=normalize(vT.xyz);
  A*=1.+uFib*(fib-.5)*be;
 }else{
  float t=mix(1.,vC.r,uTone),e=length(fwidth(vO));
  A=uBone*t;
  if(uPat>0.){
   /* natural bone. vC.g: how hollow the surface is here; vC.b: joint end (1) or shaft (0); vT: the long axis of the bone, and how long it is.
      Stains gather in hollows and at the ends, the shaft is finely grained along its length, the ends are porous. All of it is decoration
      from fixed noise; none of it was measured. What is finer than a pixel fades out, and costs nothing. */
   float cv=vC.g,en=vC.b,lg=vT.w;vec3 ax=vT.xyz;
   float m1=n3(vO*34.+7.),m2=n3(vO*88.+m1*2.),m3=FINE(vO*230.,230.),m=m1*.4+m2*.33+m3*.27;
   vec3 qs=vO-ax*dot(vO,ax)*.94*lg;float s1=FINE(qs*620.,620.),s2=FINE(qs*1500.,1500.),st=(s1*.6+s2*.4-.5)*(1.-en*.8);
   float p1=PORE(.60,vO*640.,640.),p2=PORE(.62,vO*1300.+3.,1300.),p0=PORE(.64,vO*310.+11.,310.),po=max(max(p0*.8,p1),p2*.8)*(.3+.7*en);
   float pat=clamp(uPat*(smoothstep(.3,.85,m)*.5+max(0.,cv)*.9+en*.22-max(0.,-cv)*.25),0.,1.);
   A=mix(uBone,uBone2,pat)*t;A*=1.+uPat*(.25*(m-.5)+.22*(m3-.5))+uStri*st*.42;A*=1.-uPit*po*.45;
   N=bend(N,((m2*.0008+m3*.0006)*.8*min(1.,uPat+.35)+st*.00016*uStri-po*.0006*uPit)*uGrain,1.);
  }
 }
 float nl=dot(N,uD),soft=uMus==1?.35:uSoft,d=max(0.,(nl+soft)/(1.+soft));
 float am=uMus==1?uAmbM:uAmb,di=uMus==1?uDifM:uDif;
 if(uFast>.5){float w=uFast*max(0.,nl)*.8+uSky*(1.+N.y)*.2;o=vec4(A*(am+di*2.*w)+uRimC*pow(1.-max(0.,dot(N,V)),3.)*uRim*(uMus==1?0.:1.),1.);return;}
 float s=nl>-.02?vis():0.;vec3 H=normalize(uD+V);float w=d*s*uW;
 vec3 c=A*(am+di*2.*w);
 if(uMus==1){float th=dot(T,H),k=pow(max(0.,1.-th*th),uSheen>0.?22.:1.)*smoothstep(-.1,.4,nl);c+=A*k*uSheen*s*uW*be;}
 else{c+=uBone*pow(max(0.,dot(N,H)),26.)*uSpec*s*uW*mix(1.,vC.r,uTone);c+=uRimC*pow(1.-max(0.,dot(N,V)),3.)*uRim*mix(1.,vC.r,uTone);}
 o=vec4(c,1.);}`;
const VS_PLANE = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;uniform mat4 uVP,uL;uniform vec3 uC;uniform float uR;out vec3 vW;out vec4 vL;void main(){vec3 p=uC+aP*uR;vW=p;gl_Position=uVP*vec4(p,1.);vL=uL*vec4(p,1.);}`;
const FS_PLANE = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;in vec3 vW;in vec4 vL;layout(location=0) out vec4 o;layout(location=1) out vec4 r;uniform sampler2DShadow uS;uniform vec3 uC,uShade;uniform float uR,uK,uW,uTex,uLow,uTurn;
void main(){r=vec4(0.);vec3 q=vL.xyz/vL.w*.5+.5;q.z-=.001;float s=0.;for(int i=0;i<8;i++){float t=uTurn+float(i)*2.39996,r=sqrt((float(i)+.5)*.125)*24.;s+=texture(uS,vec3(q.xy+vec2(cos(t),sin(t))*r*uTex,q.z));}s*=.125;float r=length(vW.xz-uC.xz)/uR,f=1.-smoothstep(.3,1.,r);float a=clamp((1.-s)*uK*f*min(uW,2.)*uLow,0.,1.);o=vec4(uShade*a,a);}`;
const VS_Q = `#version 300 es
precision highp float;out vec2 u;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));u=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS_COPY = `#version 300 es
precision highp float;in vec2 u;layout(location=0) out vec4 o;layout(location=1) out vec4 r;uniform sampler2D uT,uR;void main(){o=texture(uT,u);r=texture(uR,u);}`;
/* Linear light to screen colours, with one grain of noise against bands. Hollows get darker: where the surface on both sides of a place
   lies nearer to the eye than the place itself, there is a groove between two muscles, or a shape in front of another one. Only the
   last millimetres next to an edge change, so the colour on a muscle keeps its meaning.
   uCav: strength, reach in pixels, metres per pixel, number of directions. uKnee: from this light on, bones hardly get brighter, so
   that they stay behind the active muscles */
const FS_OUT = `#version 300 es
precision highp float;precision highp int;in vec2 u;layout(location=0) out vec4 o;layout(location=1) out vec4 r;uniform sampler2D uT,uR;uniform vec4 uCav,uRing;uniform vec2 uPix;uniform float uKnee;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
/* the outline of the muscles whose curves are shown: places next to them, but not on them. uRing: colour, width in pixels */
float mine(vec2 p){vec4 q=texture(uR,p);return q.a>.01?smoothstep(1.02,2.05,q.r/q.a)*min(1.,q.a):0.;}
float hollow(float z0,float t){float s=0.,n=0.;int D=int(uCav.w);for(int i=0;i<12;i++){if(i>=D)break;float a=3.14159265*(float(i)+t)/float(D);vec2 d=vec2(cos(a),sin(a));for(int j=0;j<4;j++){float f=(float(j)+.35+.65*fract(t+.618*float(i)))/4.,q=uCav.y*f,w=1.25-f;vec4 A=texture(uR,u+d*q*uPix),B=texture(uR,u-d*q*uPix);n+=w;if(A.a>.6&&B.a>.6){float x=A.b/A.a-z0,y=B.b/B.a-z0;s+=w*clamp((x+y)*.5/(q*uCav.z)*1.15-.1,0.,1.)*(1.-.45*smoothstep(.03,.2,max(x,y)));}}}return s/n;}
/* A pixel on the edge of a shape shows a little of both sides. It gets the groove of the farther side for the share that it shows of it;
   otherwise light dots would line the edge. An edge is a jump in depth between two calm sides; the steep rim of a round bone is none. */
float groove(float z0){float t=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),n=z0,x=z0,T=.004+3.*uCav.z;for(int i=0;i<2;i++){vec2 d=(i==0?vec2(1.,0.):vec2(0.,1.))*uPix;vec4 a=texture(uR,u+d),b=texture(uR,u-d),A=texture(uR,u+2.*d),B=texture(uR,u-2.*d);if(a.a>.6&&b.a>.6){float za=a.b/a.a,zb=b.b/b.a,j=abs(za-zb),oa=A.a>.6?abs(A.b/A.a-za):j,ob=B.a>.6?abs(B.b/B.a-zb):j;if(j>T&&max(oa,ob)<.3*j){n=min(n,min(za,zb));x=max(x,max(za,zb));}}}float k=hollow(z0,t);if(x-n>T){float c=clamp((z0-n)/(x-n),0.,1.);if(c<.97)k=mix(hollow(n,t),k,c);}return k;}
void main(){vec4 c=texture(uT,u);r=texture(uR,u);float a=clamp(c.a,0.,1.);vec3 l=a>1e-4?c.rgb/a:vec3(0.);if(uCav.x>0.&&r.a>.3){float k=groove(r.b/r.a);l*=1.-uCav.x*(1.-(1.-k)*(1.-k));}if(uKnee>0.&&r.a>.3&&r.r<.2*r.a){float y=dot(l,vec3(.2126,.7152,.0722));if(y>uKnee)l*=(uKnee+(y-uKnee)*.45)/y;}l=clamp(l,0.,1.);vec3 s=mix(12.92*l,1.055*pow(l,vec3(1./2.4))-.055,step(.0031308,l));s+=(h(gl_FragCoord.xy)-.5)/255.;o=vec4(clamp(s,0.,1.)*a,a);if(uRing.w>0.){float m=0.;for(int i=0;i<16;i++){float t=.3926991*float(i);vec2 d=vec2(cos(t),sin(t))*uRing.w*uPix;m=max(m,max(mine(u+d),mine(u+d*.5)));}m*=1.-mine(u);o=mix(o,vec4(uRing.rgb,1.),m);}}`;
/* one more pose onto the plate, in front of those that are there already; colours of two poses are never mixed */
const VS_PUT = `#version 300 es
precision highp float;uniform vec4 uAt,uBox;out vec2 u,v;void main(){vec2 p=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));v=mix(uBox.xy,uBox.zw,p);u=(v-uAt.xy)/(uAt.zw-uAt.xy);gl_Position=vec4(v*2.-1.,0.,1.);}`;
/* uGap: a thin gap in the colour of the page around the body in front, so that two bodies never melt into one. It is taken from the body
   behind; the outline of the one in front stays whole. */
const FS_PUT = `#version 300 es
precision highp float;precision highp int;in vec2 u,v;layout(location=0) out vec4 o;layout(location=1) out vec4 r;uniform sampler2D uT,uR,uA,uB;uniform vec4 uAt;uniform vec2 uGap;
bool body(vec2 d){vec2 U=u+d/(uAt.zw-uAt.xy);return U.x>=0.&&U.y>=0.&&U.x<=1.&&U.y<=1.&&texture(uR,U).a>.5;}
void main(){float i=u.x<0.||u.y<0.||u.x>1.||u.y>1.?0.:1.;vec4 c=texture(uT,u)*i,q=texture(uR,u)*i,C=texture(uA,v),Q=texture(uB,v);
 if(uGap.x>0.&&C.a>.004&&c.a<.996){float g=0.;for(int k=0;k<8;k++){float t=.7853982*float(k);vec2 d=vec2(cos(t),sin(t))*uGap;if(body(d*.6)){g=1.;break;}if(body(d))g=.55;}C*=1.-g;Q*=1.-g;}
 o=c+C*(1.-c.a);r=q+Q*(1.-q.a);}`;
/* the light that active muscles throw on the background */
const FS_GLOW = `#version 300 es
precision highp float;in vec2 u;layout(location=0) out vec4 o;layout(location=1) out vec4 r;uniform sampler2D uT,uR;uniform vec2 uStep;void main(){r=vec4(0.);vec3 s=vec3(0.);for(int i=0;i<16;i++){vec2 p=u+(vec2(float(i&3),float(i>>2))-1.5)*.25*uStep;vec4 c=texture(uT,p),q=texture(uR,p);float a=q.a>.01?q.g/q.a:0.;s+=c.rgb*smoothstep(.2,1.,a);}o=vec4(s/16.,1.);}`;
const FS_FLAT = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uT,uR;void main(){o=texture(uT,u);if(texture(uR,u).a<-1.)o=vec4(0.);}`;
/* which muscle is seen where: its number, how much the place matters, and whether it is flesh (1) or tendon (0.5) */
const VS_WHO =
  VS_COMMON +
  `layout(location=5) in float aI;uniform mat4 uVP;flat out int vI;out float vA,vB;void main(){vec3 p,n;world(p,n);gl_Position=uVP*vec4(p,1.);vI=uMus==1?int(aI+.5):0;vA=uMus==1?aT.w:0.;vB=uMus==1?aC.w:1.;}`;
const FS_WHO = `#version 300 es
precision highp float;precision highp int;flat in int vI;in float vA,vB;out vec4 o;uniform int uMus;void main(){o=vec4(float(vI&255)/255.,float(vI>>8)/255.,vA,vB>.6?1.:.5);}`;
/* the most muscles that can have a number of their own */
const MANY = 2048;
const FLOATS = ["uAmb", "uAmbM", "uDif", "uDifM", "uSpec", "uSheen", "uRim", "uFib", "uBump", "uGrain", "uTone", "uSoft", "uInk", "uPat", "uStri", "uPit"];
const mulM = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
};
const nrm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  },
  crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function look(eye, at, up = [0, 1, 0]) {
  const z = nrm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]);
  let x = crs(up, z);
  if (Math.hypot(...x) < 1e-5) x = crs([1, 0, 0], z);
  x = nrm(x);
  const y = crs(z, x);
  return {
    m: new Float32Array([
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dt(x, eye),
      -dt(y, eye),
      -dt(z, eye),
      1,
    ]),
    x,
    y,
    z,
  };
}
const ortho = (l, r, b, t, n, f) =>
  new Float32Array([
    2 / (r - l),
    0,
    0,
    0,
    0,
    2 / (t - b),
    0,
    0,
    0,
    0,
    -2 / (f - n),
    0,
    -(r + l) / (r - l),
    -(t + b) / (t - b),
    -(f + n) / (f - n),
    1,
  ]);
const frust = (l, r, b, t, n, f) =>
  new Float32Array([
    (2 * n) / (r - l),
    0,
    0,
    0,
    0,
    (2 * n) / (t - b),
    0,
    0,
    (r + l) / (r - l),
    (t + b) / (t - b),
    -(f + n) / (f - n),
    -1,
    0,
    0,
    (-2 * f * n) / (f - n),
    0,
  ]);
/* a camera: az 0 looks at the right side of a person who walks towards +x; h = metres that fit into the height of the picture */
export function camera({ az = 0, el = 0, at = [0, 0.95, 0], h = 2, persp = 0 }, aspect) {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180,
    dir = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)],
    fov = (persp * Math.PI) / 180,
    D = persp > 0 ? h / 2 / Math.tan(fov / 2) : 6,
    eye = [at[0] + dir[0] * D, at[1] + dir[1] * D, at[2] + dir[2] * D],
    V = look(eye, at);
  return {
    V,
    at,
    eye,
    dir,
    D,
    h,
    aspect,
    persp,
    win: (x0, x1, y0, y1) => {
      const H = h / 2,
        W = H * aspect,
        n = Math.max(0.05, D - 4),
        f = D + 4;
      if (persp > 0) {
        const k = n / D;
        return mulM(frust((x0 * 2 - 1) * W * k, (x1 * 2 - 1) * W * k, (y0 * 2 - 1) * H * k, (y1 * 2 - 1) * H * k, n, f), V.m);
      }
      return mulM(ortho((x0 * 2 - 1) * W, (x1 * 2 - 1) * W, (y0 * 2 - 1) * H, (y1 * 2 - 1) * H, D - 4, D + 4), V.m);
    },
    /* a point in the lab as a place in the picture: 0..1 from the left, 0..1 from the top */
    project: (p) => {
      const q = [p[0] - at[0], p[1] - at[1], p[2] - at[2]],
        x = dt(q, V.x),
        y = dt(q, V.y),
        z = dt(q, V.z),
        k = persp > 0 ? D / (D - z) : 1;
      return [0.5 + (x * k) / (h * aspect), 0.5 - (y * k) / h];
    },
  };
}
/* What the surface of a bone tells about itself, for its natural look. c: hollow (above 0) or ridge (below 0), about -1 to 1;
   e: 1 at the ends of a long bone, 0 on its shaft; a: its long axis and how long it is against its width (0 to 1) */
export function relief(v, n, f) {
  const N = v.length / 3,
    at = new Map(),
    id = new Uint32Array(N);
  for (let i = 0; i < N; i++) {
    const k = Math.round(v[3 * i] * 2e4) + "_" + Math.round(v[3 * i + 1] * 2e4) + "_" + Math.round(v[3 * i + 2] * 2e4);
    if (!at.has(k)) at.set(k, i);
    id[i] = at.get(k);
  }
  const s = new Float32Array(N * 3),
    len = new Float32Array(N),
    cnt = new Float32Array(N),
    edge = (go) => {
      for (let i = 0; i < f.length; i += 3)
        for (let j = 0; j < 3; j++) {
          const a = id[f[i + j]],
            b = id[f[i + ((j + 1) % 3)]];
          if (a !== b) go(a, b);
        }
    };
  edge((a, b) => {
    let l = 0;
    for (let k = 0; k < 3; k++) {
      const d = v[3 * b + k] - v[3 * a + k];
      s[3 * a + k] += d;
      s[3 * b + k] -= d;
      l += d * d;
    }
    l = Math.sqrt(l);
    len[a] += l;
    len[b] += l;
    cnt[a]++;
    cnt[b]++;
  });
  let c = new Float32Array(N);
  for (let i = 0; i < N; i++)
    if (cnt[i]) {
      const l = len[i] / cnt[i] || 1;
      /* bend per centimetre, not per edge, so that coarse and fine shapes read alike */
      c[i] = ((s[3 * i] * n[3 * i] + s[3 * i + 1] * n[3 * i + 1] + s[3 * i + 2] * n[3 * i + 2]) / cnt[i] / (l * l)) * 0.008;
    }
  for (let q = 0; q < 2; q++) {
    const t = Float32Array.from(c, (x) => 2 * Math.max(-2, Math.min(2, x))),
      w = new Float32Array(N).fill(2);
    edge((a, b) => {
      t[a] += c[b];
      t[b] += c[a];
      w[a]++;
      w[b]++;
    });
    c = t.map((x, i) => x / w[i]);
  }
  /* the long axis: where the points spread most */
  const m = [0, 0, 0],
    C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < v.length; i++) m[i % 3] += v[i] / N;
  for (let i = 0; i < N; i++)
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[3 * a + b] += (v[3 * i + a] - m[a]) * (v[3 * i + b] - m[b]);
  let x = [0.3, 1, 0.2];
  for (let q = 0; q < 40; q++) x = nrm([0, 1, 2].map((a) => C[3 * a] * x[0] + C[3 * a + 1] * x[1] + C[3 * a + 2] * x[2]));
  let lo = 1e9,
    hi = -1e9,
    r = 0;
  const y = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const d = [v[3 * i] - m[0], v[3 * i + 1] - m[1], v[3 * i + 2] - m[2]];
    y[i] = dt(d, x);
    lo = Math.min(lo, y[i]);
    hi = Math.max(hi, y[i]);
    r += Math.max(0, dt(d, d) - y[i] * y[i]);
  }
  const L = hi - lo || 1,
    slim = Math.max(0, Math.min(1, (L / (2 * Math.sqrt(r / N) + 1e-6) - 2.5) / 3)),
    e = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = Math.abs((2 * (y[i] - lo)) / L - 1),
      z = Math.max(0, Math.min(1, (u - 0.6) / 0.3));
    e[i] = slim * z * z * (3 - 2 * z) + (1 - slim) * 0.3;
  }
  for (let i = 0; i < N; i++) c[i] = Math.max(-1, Math.min(1, c[i]));
  return { c: Float32Array.from(c, (_, i) => c[id[i]]), e, a: [...x, slim] };
}
export class Studio {
  constructor(canvas, opt = {}) {
    this.cv = canvas || document.createElement("canvas");
    const gl = (this.gl = this.cv.getContext("webgl2", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      depth: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    }));
    if (!gl) throw new Error("no-webgl");
    this.float = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("EXT_float_blend");
    this.SM = opt.shadow || 2048;
    this.tile = opt.tile || Math.min(1536, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    const sh = (t, s) => {
        const x = gl.createShader(t);
        gl.shaderSource(x, s);
        gl.compileShader(x);
        if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) + s.slice(0, 80));
        return x;
      },
      pr = (v, f) => {
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
          const n = gl.getActiveUniform(p, i).name.replace("[0]", "");
          u[n] = gl.getUniformLocation(p, n);
        }
        return { p, u };
      };
    this.P = {
      sh: pr(VS_SHADOW, FS_SHADOW),
      main: pr(VS_MAIN, FS_MAIN),
      plane: pr(VS_PLANE, FS_PLANE),
      copy: pr(VS_Q, FS_COPY),
      out: pr(VS_Q, FS_OUT),
      put: pr(VS_PUT, FS_PUT),
      glow: pr(VS_Q, FS_GLOW),
      flat: pr(VS_Q, FS_FLAT),
      who: pr(VS_WHO, FS_WHO),
    };
    this.sTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.sTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sFb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    this.gTex = gl.createTexture();
    this.gains(null);
    this.eVao = gl.createVertexArray();
    this.pVao = gl.createVertexArray();
    gl.bindVertexArray(this.pVao);
    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.bones = null;
    this.mus = this.stream();
  }
  stream() {
    const gl = this.gl,
      vao = gl.createVertexArray(),
      vb = gl.createBuffer(),
      ib = gl.createBuffer();
    return { vao, vb, ib, n: 0 };
  }
  attribs() {
    const gl = this.gl,
      S = 72;
    for (const [i, n, o] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 4, 24],
      [3, 4, 40],
      [4, 4, 56],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, S, o);
    }
  }
  /* parts: [{v,n,f,body,tone}] in body coordinates */
  setBones(parts) {
    const gl = this.gl;
    let nv = 0,
      nf = 0;
    parts.forEach((p) => {
      nv += p.v.length / 3;
      nf += p.f.length;
    });
    const A = new Float32Array(nv * 18),
      I = new Uint32Array(nf);
    let a = 0,
      k = 0,
      base = 0;
    const chunks = [];
    parts = parts.slice().sort((x, y) => x.body - y.body);
    for (const p of parts) {
      const c = Math.floor(p.body / 60),
        R = (p.relief = p.relief || relief(p.v, p.n, p.f));
      if (!chunks.length || chunks[chunks.length - 1].c !== c) chunks.push({ c, start: k, n: 0 });
      for (let i = 0; i < p.v.length / 3; i++) {
        A.set(
          [
            p.v[3 * i],
            p.v[3 * i + 1],
            p.v[3 * i + 2],
            p.n[3 * i],
            p.n[3 * i + 1],
            p.n[3 * i + 2],
            p.tone ?? 1,
            R.c[i],
            R.e[i],
            p.body,
            0,
            0,
            0,
            0,
            ...R.a,
          ],
          a,
        );
        a += 18;
      }
      for (let i = 0; i < p.f.length; i++) I[k++] = p.f[i] + base;
      chunks[chunks.length - 1].n += p.f.length;
      base += p.v.length / 3;
    }
    this.bones = this.bones || this.stream();
    gl.bindVertexArray(this.bones.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bones.vb);
    gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
    this.attribs();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bones.ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.bones.chunks = chunks;
    this.bones.n = nf;
  }
  setMuscles(M) {
    const gl = this.gl;
    gl.bindVertexArray(this.mus.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mus.vb);
    gl.bufferData(gl.ARRAY_BUFFER, M.a, gl.DYNAMIC_DRAW);
    this.attribs();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.mus.ib);
    if (this.mus.i !== M.i) {
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.i, gl.STATIC_DRAW);
      this.mus.i = M.i;
    }
    if (M.who) {
      this.mus.wb = this.mus.wb || gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.mus.wb);
      gl.bufferData(gl.ARRAY_BUFFER, M.who, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 1, gl.FLOAT, false, 0, 0);
    }
    gl.bindVertexArray(null);
    this.mus.n = M.n;
    this.mus.range = M.range;
  }
  tex(w, h, deep, soft) {
    const gl = this.gl,
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, deep && this.float ? gl.RGBA16F : gl.RGBA8, w, h);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, soft ? gl.LINEAR : gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  }
  /* a surface with two pictures: colour, and how much each place matters */
  pair(w, h, deep, soft) {
    const gl = this.gl,
      P = { w, h, c: this.tex(w, h, deep, soft), r: this.tex(w, h, deep, soft), f: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, P.c, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, P.r, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    return P;
  }
  free(P) {
    if (!P) return;
    const gl = this.gl;
    gl.deleteTexture(P.c);
    gl.deleteTexture(P.r);
    gl.deleteFramebuffer(P.f);
  }
  target(w, h) {
    if (this.T && this.T.w === w && this.T.h === h) return this.T;
    const gl = this.gl;
    if (this.T) {
      this.free(this.T.one);
      this.free(this.T.all);
      gl.deleteRenderbuffer(this.T.rb);
    }
    const T = { w, h, one: this.pair(w, h, true), all: this.pair(w, h, true), rb: gl.createRenderbuffer() };
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.one.f);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.float) {
      this.float = false;
      this.free(T.one);
      this.free(T.all);
      gl.deleteRenderbuffer(T.rb);
      this.T = null;
      return this.target(w, h);
    }
    return (this.T = T);
  }
  geometry(P, S) {
    const gl = this.gl,
      B = this.bones;
    if (S.bones !== false && B && B.n) {
      gl.uniform1i(P.u.uMus, 0);
      gl.bindVertexArray(B.vao);
      for (const c of B.chunks) {
        gl.uniform1f(P.u.uBase, c.c * 60);
        gl.uniform4fv(P.u.uB, S.mats.subarray(c.c * 720, Math.min(S.mats.length, c.c * 720 + 720)));
        gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_INT, c.start * 4);
      }
    }
    if (S.muscles !== false && this.mus.n) {
      gl.uniform1i(P.u.uMus, 1);
      gl.bindVertexArray(this.mus.vao);
      gl.drawElements(gl.TRIANGLES, this.mus.n, gl.UNSIGNED_INT, 0);
    }
  }
  /* directions of light: an even sky plus one large soft lamp, up and to the left of the viewer */
  light(i, n, cam, L) {
    const g = 1.32471795724,
      u = (0.5 + i / g) % 1,
      v = (0.5 + i / g / g) % 1,
      key = i % 5 < Math.round(5 * L.key);
    if (key) {
      const c = cam.V,
        k = nrm([0, 1, 2].map((j) => -c.x[j] * L.kx + c.y[j] * L.ky + c.z[j] * L.kz)),
        t = nrm(crs(Math.abs(k[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], k)),
        b = crs(k, t),
        r = L.size * Math.sqrt(u),
        a = 6.2832 * v;
      return { d: nrm([0, 1, 2].map((j) => k[j] + r * (Math.cos(a) * t[j] + Math.sin(a) * b[j]))), w: L.kw };
    }
    const y = u * 1.0,
      a = 6.2832 * v,
      r = Math.sqrt(Math.max(0, 1 - y * y));
    return { d: [r * Math.cos(a), y, r * Math.sin(a)], w: L.sw };
  }
  /* one number per muscle: how much its colour is raised or lowered. all: the same number for every muscle */
  gains(g, all = 1) {
    if (this.gNow === g && this.gAll === all) return;
    this.gNow = g;
    this.gAll = all;
    const gl = this.gl,
      a = new Float32Array(MANY).fill(all);
    if (g) a.set(g.subarray(0, MANY));
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.gTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, MANY, 1, 0, gl.RED, gl.FLOAT, a);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
  }
  /* a small picture in which all muscles have the same grey: how the light falls on each of them from this side. Its own surfaces, so that
     the large ones stay. grain: metres per pixel in the picture that is meant. Returns the picture in screen colours, which muscle is seen
     where, and the grey. */
  trial(S, cam, win, L, w, h, n, grain) {
    const gl = this.gl,
      big = this.T,
      px = this.px,
      grey = 0.2;
    this.T = this.small || null;
    this.gains(null, -grey);
    this.begin({ ...S, marks: null }, cam, w, h, { ...L, ground: 0, hull: 0 });
    this.win = win;
    this.px = 1;
    /* fibres and hollows as wide as in the picture that is meant */
    this.grain = grain;
    this.step(n);
    this.tried = this.store(this.tried, true);
    this.grain = 0;
    const c = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.tried.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, c);
    this.small = this.T;
    this.T = big;
    this.px = px;
    this.job = null;
    this.gains(null);
    return { w, h, c, id: this.who(S, cam, w, h, win), grey };
  }
  /* begin a picture; step() adds light samples until done */
  begin(S, cam, w, h, look) {
    this.job = { S, cam, w, h, L: look, k: 0 };
    const T = this.target(w, h),
      gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.all.f);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.win = [0, 1, 0, 1];
  }
  /* sets of muscle solids stay on the graphics card, so that turning the picture costs no new geometry */
  muscleSet(key, build, film) {
    /* a running film uses one set again and again */
    if (film) {
      this.mus = this.reel = this.reel || this.stream();
      return this.setMuscles(build());
    }
    this.sets = this.sets || new Map();
    let s = this.sets.get(key);
    if (s) {
      this.sets.delete(key);
      this.sets.set(key, s);
      this.mus = s;
      return;
    }
    if (this.sets.size >= (this.keep || 30)) {
      const [k, o] = this.sets.entries().next().value;
      this.sets.delete(k);
      const gl = this.gl;
      gl.deleteBuffer(o.vb);
      gl.deleteBuffer(o.ib);
      if (o.wb) gl.deleteBuffer(o.wb);
      gl.deleteVertexArray(o.vao);
    }
    this.mus = this.stream();
    this.setMuscles(build());
    this.sets.set(key, this.mus);
  }
  step(n, fast) {
    const J = this.job,
      { S, cam, w, h, L } = J,
      gl = this.gl,
      T = this.T,
      c = S.centre,
      R = S.radius,
      W = this.win;
    for (let q = 0; q < n; q++) {
      const i = J.k,
        l = this.light(fast ? 0 : i, 0, cam, fast ? { ...L, size: 0 } : L),
        d = l.d,
        LV = look([c[0] + d[0] * 4, c[1] + d[1] * 4, c[2] + d[2] * 4], c, Math.abs(d[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0]),
        LM = mulM(ortho(-R, R, -R, R, 4 - R * 1.6, 4 + R * 2.4), LV.m);
      if (!fast) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.sFb);
        gl.viewport(0, 0, this.SM, this.SM);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.P.sh.p);
        gl.uniformMatrix4fv(this.P.sh.u.uL, false, LM);
        this.geometry(this.P.sh, S);
      }
      const jx = ((((i * 0.754877666) % 1) - 0.5) / w) * (W[1] - W[0]),
        jy = ((((i * 0.569840291) % 1) - 0.5) / h) * (W[3] - W[2]),
        VP = cam.win(W[0] + jx, W[1] + jx, W[2] + jy, W[3] + jy);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.one.f);
      gl.viewport(0, 0, w, h);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sTex);
      const M = this.P.main,
        u = M.u;
      gl.useProgram(M.p);
      gl.uniform1i(u.uS, 0);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, this.gTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u.uGain, 5);
      gl.uniformMatrix4fv(u.uVP, false, VP);
      gl.uniformMatrix4fv(u.uL, false, LM);
      gl.uniform3fv(u.uD, d);
      gl.uniform3fv(u.uE, cam.eye);
      gl.uniform3fv(u.uVw, cam.dir);
      gl.uniform1f(u.uOrtho, cam.persp > 0 ? 0 : 1);
      gl.uniform1f(u.uW, l.w);
      gl.uniform1f(u.uFast, fast ? L.key * L.kw : 0);
      gl.uniform1f(u.uSky, (1 - L.key) * L.sw);
      gl.uniform1f(u.uTex, 1 / this.SM);
      for (const k of FLOATS) gl.uniform1f(u[k], L[k] || 0);
      gl.uniform1f(u.uPx, this.grain || (cam.h / h) * (W[3] - W[2]));
      /* the depth of a place is counted from the middle of this body; from the middle of a wide plate the steps of half-precision numbers
         would show as a pattern in the hollows */
      gl.uniform1f(u.uD0, -[0, 1, 2].reduce((q, k) => q + (c[k] - cam.eye[k]) * cam.dir[k], 0));
      for (const k of ["uBone", "uBone2", "uLine", "uLine2", "uRimC", "uTen"]) gl.uniform3fv(u[k], L[k] || [0, 0, 0]);
      if (L.hull > 0) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.FRONT);
        const px = L.hull * (this.px || 1);
        gl.uniform4f(u.uHull, px * 2, w, h, 0.0002);
        this.geometry(M, S);
        gl.disable(gl.CULL_FACE);
      }
      gl.uniform4f(u.uHull, 0, w, h, 0);
      this.geometry(M, S);
      if (S.marks && S.marks.length && this.mus.range) {
        /* the same muscles once more, only to note where they are seen. Several muscles can share one shape, like the three parts of the
           gluteus maximus; uMark says which part is meant */
        gl.depthFunc(gl.LEQUAL);
        gl.uniform1f(u.uFlag, 2);
        gl.uniform1i(u.uMus, 1);
        gl.bindVertexArray(this.mus.vao);
        for (const { m } of S.marks) {
          const g = this.mus.range.get(m);
          gl.uniform1f(u.uMark, m + 1);
          if (g) gl.drawElements(gl.TRIANGLES, g[1], gl.UNSIGNED_INT, g[0] * 4);
        }
        gl.uniform1f(u.uFlag, 0);
        gl.depthFunc(gl.LESS);
      }
      if (L.ground > 0 && !fast) {
        const p = this.P.plane;
        gl.useProgram(p.p);
        gl.uniform1i(p.u.uS, 0);
        gl.uniformMatrix4fv(p.u.uVP, false, VP);
        gl.uniformMatrix4fv(p.u.uL, false, LM);
        gl.uniform3f(p.u.uC, c[0], S.floor || 0, c[2]);
        gl.uniform1f(p.u.uR, R * (L.reach || 1.05));
        gl.uniform1f(p.u.uK, L.ground);
        gl.uniform1f(p.u.uW, l.w);
        gl.uniform1f(p.u.uTurn, i * 1.7);
        gl.uniform1f(p.u.uLow, Math.max(0, d[1]) * 1.7);
        gl.uniform1f(p.u.uTex, 1 / this.SM);
        gl.uniform3fv(p.u.uShade, L.shade || [0, 0, 0]);
        gl.bindVertexArray(this.pVao);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.all.f);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, 1 / (i + 1));
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      gl.useProgram(this.P.copy.p);
      this.read(this.P.copy.u, T.one);
      gl.bindVertexArray(this.eVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
      J.k++;
    }
    return J.k;
  }
  /* both pictures of a surface as the input of a program */
  read(u, P, a = "uT", b = "uR", at = 0) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + at);
    gl.bindTexture(gl.TEXTURE_2D, P.c);
    gl.uniform1i(u[a], at);
    gl.activeTexture(gl.TEXTURE0 + at + 1);
    gl.bindTexture(gl.TEXTURE_2D, P.r);
    gl.uniform1i(u[b], at + 1);
    gl.activeTexture(gl.TEXTURE0);
  }
  /* how far the darkening of hollows reaches, in pixels: 8 mm of the body, but at least half a point on the page */
  reach(perPixel, L) {
    return L.cav > 0 && this.float
      ? Math.min(48, Math.max(1.7, 0.5 * (this.px || 1), Math.max(0.008, 1.7 * (this.grain || 0)) / perPixel))
      : 0;
  }
  /* keeps the picture as it is now on the graphics card, in screen colours */
  store(old, quick) {
    const gl = this.gl,
      { w, h } = this.T,
      J = this.job,
      per = J ? (J.cam.h / h) * (this.win[3] - this.win[2]) : 1,
      far = J ? this.reach(per, J.L) : 0;
    if (old && (old.w !== w || old.h !== h)) {
      this.free(old);
      old = null;
    }
    const P = old || this.pair(w, h, false, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.f);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.P.out.p);
    this.read(this.P.out.u, this.T.all);
    gl.uniform4f(this.P.out.u.uCav, far ? J.L.cav : 0, far, per, quick ? 3 : 8);
    gl.uniform1f(this.P.out.u.uKnee, J.L.knee || 0);
    gl.uniform2f(this.P.out.u.uPix, 1 / w, 1 / h);
    const ring = J && J.S.marks && J.S.marks.length ? J.S.marks[0].c : null;
    gl.uniform4f(this.P.out.u.uRing, ...(ring || [0, 0, 0]), ring ? Math.max(1, 1.25 * (this.px || 1)) : 0);
    gl.bindVertexArray(this.eVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return P;
  }
  /* puts the poses onto one plate of w x h pixels. list: [{ p: stored picture, at: [left, bottom, right, top] as shares }] */
  merge(list, w, h, gap = 0) {
    const gl = this.gl;
    if (!this.M || this.M[0].w !== w || this.M[0].h !== h) {
      if (this.M) this.M.forEach((m) => this.free(m));
      this.M = [this.pair(w, h, false, true), this.pair(w, h, false, true)];
    }
    const [A, B] = this.M,
      P = this.P.put,
      both = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const { p, at } of list) {
      const x0 = Math.max(0, Math.floor(at[0] * w)),
        y0 = Math.max(0, Math.floor(at[1] * h)),
        x1 = Math.min(w, Math.ceil(at[2] * w)),
        y1 = Math.min(h, Math.ceil(at[3] * h));
      if (x1 <= x0 || y1 <= y0) continue;
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.f);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.useProgram(P.p);
      gl.uniform4f(P.u.uAt, ...at);
      gl.uniform4f(P.u.uBox, x0 / w, y0 / h, x1 / w, y1 / h);
      gl.uniform2f(P.u.uGap, list.length > 1 ? gap / w : 0, gap / h);
      this.read(P.u, p);
      this.read(P.u, A, "uA", "uB", 2);
      gl.bindVertexArray(this.eVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      /* the part that was drawn goes back to the first surface */
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, A.f);
      for (const k of [0, 1]) {
        gl.readBuffer(both[k]);
        gl.drawBuffers(k ? [gl.NONE, both[1]] : [both[0], gl.NONE]);
        gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      }
      gl.drawBuffers(both);
      gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return this.show(A);
  }
  show(P) {
    const gl = this.gl;
    if (this.cv.width !== P.w || this.cv.height !== P.h) {
      this.cv.width = P.w;
      this.cv.height = P.h;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, P.w, P.h);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.P.flat.p);
    this.read(this.P.flat.u, P);
    gl.bindVertexArray(this.eVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.cv;
  }
  /* which muscle is seen at every pixel of a w x h picture, rows from the bottom up */
  who(S, cam, w, h, win) {
    const gl = this.gl;
    if (!this.H || this.H.w < w || this.H.h < h) {
      if (this.H) {
        gl.deleteTexture(this.H.t);
        gl.deleteRenderbuffer(this.H.d);
        gl.deleteFramebuffer(this.H.f);
      }
      const H = {
        w: Math.max(w, this.H ? this.H.w : 0),
        h: Math.max(h, this.H ? this.H.h : 0),
        f: gl.createFramebuffer(),
        d: gl.createRenderbuffer(),
      };
      H.t = this.tex(H.w, H.h, false);
      gl.bindRenderbuffer(gl.RENDERBUFFER, H.d);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, H.w, H.h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, H.f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, H.t, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, H.d);
      this.H = H;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.H.f);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.P.who.p);
    gl.uniformMatrix4fv(this.P.who.u.uVP, false, cam.win(...win));
    this.geometry(this.P.who, S);
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.disable(gl.DEPTH_TEST);
    return px;
  }
  /* the light of active muscles from the last plate, very small; it is blurred later. n: pixels of the plate per pixel here */
  glow(n) {
    const gl = this.gl,
      A = this.M[0],
      w = Math.max(1, Math.round(A.w / n)),
      h = Math.max(1, Math.round(A.h / n));
    if (!this.G || this.G.w !== w || this.G.h !== h) {
      this.free(this.G);
      this.G = this.pair(w, h, false);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.G.f);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.P.glow.p);
    this.read(this.P.glow.u, A);
    gl.uniform2f(this.P.glow.u.uStep, 1 / w, 1 / h);
    gl.bindVertexArray(this.eVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const px = new Uint8Array(w * h * 4);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return { w, h, px };
  }
}
