import * as THREE from 'three';
export {THREE};
export const TAU=Math.PI*2,lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export const n2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v)};
export const fbm=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*n2(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s};

/* ---- the river: one closed loop, so the flight never ends ---- */
const M=4096,ra=t=>112+8*Math.sin(3*t)+4.5*Math.sin(5*t+1);
const tx=new Float32Array(M+1),tz=new Float32Array(M+1),tl=new Float32Array(M+1);
for(let i=0;i<=M;i++){const t=i/M*TAU,r=ra(t);tx[i]=Math.cos(t)*r;tz[i]=Math.sin(t)*r;tl[i]=i?tl[i-1]+Math.hypot(tx[i]-tx[i-1],tz[i]-tz[i-1]):0}
export const LEN=tl[M];
const xy=s=>{s=((s%LEN)+LEN)%LEN;let a=0,b=M;while(b-a>1){const m=a+b>>1;tl[m]<=s?a=m:b=m}const f=(s-tl[a])/(tl[b]-tl[a]);return[lerp(tx[a],tx[b],f),lerp(tz[a],tz[b],f)]};
const NS=2048,PT=new Float32Array(NS*4);
for(let i=0;i<NS;i++){const s=i/NS*LEN,p=xy(s),a=xy(s-.6),b=xy(s+.6);let x=b[0]-a[0],z=b[1]-a[1];const l=Math.hypot(x,z);PT.set([p[0],p[1],x/l,z/l],i*4)}
/* s along the river, d metres to the right of its centre */
export const at=(s,d=0,y=0,o={})=>{let u=((s/LEN%1)+1)%1*NS;const i=Math.floor(u)%NS,j=(i+1)%NS,f=u-Math.floor(u);const X=lerp(PT[i*4],PT[j*4],f),Z=lerp(PT[i*4+1],PT[j*4+1],f);let a=lerp(PT[i*4+2],PT[j*4+2],f),b=lerp(PT[i*4+3],PT[j*4+3],f);const l=Math.hypot(a,b);a/=l;b/=l;o.x=X-b*d;o.z=Z+a*d;o.y=y;o.tx=a;o.tz=b;return o};
const per=(s,k,p)=>Math.sin(s/LEN*TAU*k+p);
/* ---- zones: canyon, then the great falls on the outer (d<0) side ---- */
const fr=s=>((s/LEN%1)+1)%1,band=(z,a,b,c,d)=>ss(a,b,z)*(1-ss(c,d,z));
export const canyon=s=>band(fr(s),.150,.195,.335,.372),falls=s=>band(fr(s),.340,.378,.462,.498),basin=s=>band(fr(s),.352,.398,.442,.488);
/* white water, then a wide mountain lake on the outer side */
export const jungle=s=>band(fr(s),.020,.062,.128,.172);
export const rapids=s=>band(fr(s),.572,.598,.698,.728),lake=s=>band(fr(s),.738,.785,.885,.940);
export const cliffH=(s,sd)=>{const c=canyon(s),f=sd<0?falls(s):0,n=n2(s*.055,sd*5+20);return Math.max(c*((sd<0?17:14)+9*n),f*(29+7*n2(s*.09,4)))};
const vor=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let m=9,r=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const u=h2(i+a,j+b+500),v=h2(i+a+900,j+b),d=Math.hypot((i+a+u-x),(j+b+v-y));if(d<m){m=d;r=h2(i+a+77,j+b+33)}}return r};
/* how far a cliff face stands back from the water at height y: ledges, bulges, broken blocks */
export const wallOff=(s,y,sd)=>{const w=n2(s*.07+sd*9,3)*1.6,q=Math.max(0,y)/4.4+w,k=Math.floor(q),f=q-k,g=Math.min(1,Math.max(0,y)/5);return Math.max(.4+y*.02,.9+y*.07+(k+ss(.80,1,f)-Math.floor(w)-ss(.80,1,w%1))*.95+(fbm(s*.10+sd*31+60,y*.10,3)-.45)*5.5*g+(vor(s*.42+sd*70+n2(s*.5,y*.5)*.5,y*.55)-.5)*1.5*(.35+.65*g)+(vor(s*1.05+9,y*1.2+sd*8)-.5)*.42+(fbm(s*.9,y*.9+sd*50,2)-.37)*.5)};
export const wid=(s,sd)=>(sd<0?11.5*basin(s)+36*lake(s):2.6*lake(s))+4.7+.9*per(s,7,sd)+.55*per(s,17,sd*2.3)+.3*per(s,41,sd*4);
/* open meadow stretches between the deep forest */
export const open=s=>(1-jungle(s))*Math.max(.95*lake(s),ss(.15,.75,per(s,4,.4)*.7+per(s,9,2)*.3));
export const high=(s,d)=>{const sd=d<0?-1:1,p=at(s,d),e=Math.abs(d)-wid(s,sd),n=fbm(p.x*.09,p.z*.09,3)-.45,m=n2(p.x*.7,p.z*.7)-.5;
 if(e<0){const t=ss(0,3.6,-e);return -.08-1.15*t+(n*.5+m*.14)*t-(d<0?5.5*lake(s)*ss(3,20,-d)*ss(1,14,-e):0)}
 const o=open(s);const H=cliffH(s,sd);let y=ss(0,1.1,e)*.42-.06+ss(1,9,e)*(.9+n*1.7)*(1-Math.min(1,H/6)*.8)+ss(7,34,e)*(8+n*15)*(1-.45*o)*(1-Math.min(1,H/10)*.7)+m*.16*ss(.2,1.5,e);if(H>1.2){const t=wallOff(s,H-1,sd);y+=ss(t+.4,t+2.2,e)*(H-1.1)}return y};

/* ---- shared light ---- */
export const SUN=new THREE.Vector3(.50,.62,-.42).normalize();
export const G={sunD:{value:SUN},sunC:{value:new THREE.Color(7.6,6.5,4.7)},skyC:{value:new THREE.Color(.95,1.22,1.5)},gndC:{value:new THREE.Color(.42,.5,.2)},fogC:{value:new THREE.Color(.66,.86,.92)},fogD:{value:.0052},tSh:{value:null},shM:{value:new THREE.Matrix4()},tTop:{value:null},topS:{value:1},t:{value:0},cam:{value:new THREE.Vector3()},clipY:{value:-99},bird:{value:new THREE.Vector3(0,-50,0)},wL:{value:new THREE.Vector3(0,-50,0)},wR:{value:new THREE.Vector3(0,-50,0)},soft:{value:1},near:{value:0},lfR:{value:0},shPx:{value:1/8192}};
export const LIT=/*glsl*/`
uniform vec3 sunD,sunC,skyC,gndC,fogC,cam,bird,wL,wR;uniform float fogD,topS,t,clipY,soft,shPx,lfR;uniform highp sampler2DShadow tSh;uniform sampler2D tTop;uniform mat4 shM;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float blob(vec3 P,vec3 c,float r){vec3 q=c-P;float a=dot(q,sunD);if(a<0.)return 1.;float d=length(q-sunD*a);return mix(1.,smoothstep(r*.55,r*1.25+a*.03,d),.8);}
float shade1(vec3 P){vec4 q=shM*vec4(P,1.);return texture(tSh,vec3(q.xy,q.z-.0004));}
float sunSh(vec3 P,vec2 fc){vec4 q=shM*vec4(P,1.);q.z-=.0005;float a=fract(52.98*fract(dot(floor(fc),vec2(.0671,.00584))))*6.283,s=0.;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));float r=shPx*1.5;
 if(distance(P,cam)>26.)return .5*(texture(tSh,vec3(q.xy+m*vec2(.6,.2)*r,q.z))+texture(tSh,vec3(q.xy-m*vec2(.6,.2)*r,q.z)));
 s=texture(tSh,vec3(q.xy+m*vec2(.35,0.)*r,q.z))+texture(tSh,vec3(q.xy+m*vec2(-.45,.7)*r,q.z))+texture(tSh,vec3(q.xy+m*vec2(-.5,-.75)*r,q.z))+texture(tSh,vec3(q.xy+m*vec2(1.,.55)*r,q.z));
 return s*.25*blob(P,bird,.34)*blob(P,wL,.24)*blob(P,wR,.24);}
/* how much open sky a point sees, from the blurred height of the canopy above it */
float skyVis(vec3 P){vec2 u=P.xz*topS+.5;float v=0.;for(int i=0;i<2;i++){vec2 m=textureLod(tTop,u,i==0?2.5:4.5).rg;float d=m.x-P.y-.4,va=max(m.y-m.x*m.x,.6);v+=d<0.?1.:va/(va+d*d);}return mix(.2,1.,v*.5);}
vec3 fog(vec3 c,vec3 P){vec3 d=P-cam;float l=length(d);d/=l;float k=1.-exp(-pow(l*fogD,1.35)*exp(-max(P.y-6.,0.)*.016));float s=pow(max(dot(d,sunD),0.),5.);return mix(c,fogC*(.72+.25*d.y)+vec3(1.,.82,.5)*s*.75,k);}
vec3 amb(vec3 N,vec3 P,float ao){return mix(gndC,skyC,N.y*.5+.5)*skyVis(P)*ao;}
float ggx(vec3 N,vec3 V,float r){vec3 H=normalize(V+sunD);float a=r*r,a2=a*a,n=max(dot(N,H),0.),d=n*n*(a2-1.)+1.;return a2/(3.14*d*d)*.25/max(.1,dot(sunD,H));}
`;
export const U=(o={})=>{const u={...G};for(const k in o)u[k]=o[k]&&typeof o[k]==='object'&&'value'in o[k]?o[k]:{value:o[k]};return u};
/* every solid thing uses this: P world position, N world normal. "depth" twins feed the baked sun shadow. */
export const mat=({u={},vs='',vm='',fs='',fm,a2c=false,def={},side=THREE.DoubleSide})=>{
 const V=/*glsl*/`varying vec3 P;varying vec3 N;varying vec2 vU;${vs}\n#ifndef FRAG\nvoid main(){mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=M*instanceMatrix;\n#endif\nvec3 p=position,n=normal;vU=uv;vec4 W;${vm.includes('W=')?vm:vm+'W=M*vec4(p,1.);'}\nN=normalize(mat3(M)*n);P=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;}\n#endif`;
 const m=new THREE.ShaderMaterial({uniforms:U(u),defines:def,side,vertexShader:LIT.replace(/uniform highp sampler2DShadow tSh;/,'uniform highp sampler2DShadow tSh;')+V,fragmentShader:LIT+`varying vec3 P;varying vec3 N;varying vec2 vU;${fs}\nvoid main(){if(P.y<clipY)discard;vec3 V=normalize(cam-P),n=normalize(N);vec3 col=vec3(0.);float A=1.;\n${fm}\n#ifdef DEPTH\ngl_FragColor=vec4(P.y,P.y*P.y,0.,1.);\n#else\ngl_FragColor=vec4(fog(col,P),A);\n#endif\n}`});
 m.alphaToCoverage=a2c;const d=m.clone();d.uniforms=m.uniforms;d.defines={...def,DEPTH:1};d.alphaToCoverage=false;m.userData.depth=d;return m};
/* textures live inside the page as data */
export const TX={};
export const loadTex=async list=>Promise.all(Object.entries(list).map(async([k,url])=>{const b=await(await fetch(url)).blob(),im=await createImageBitmap(b,{premultiplyAlpha:'none',imageOrientation:'flipY',colorSpaceConversion:'none'});const x=new THREE.Texture(im);x.flipY=false;x.generateMipmaps=true;x.minFilter=THREE.LinearMipmapLinearFilter;x.wrapS=x.wrapT=/^leaf|^jlf/.test(k)?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;x.anisotropy=8;x.colorSpace=/n$/.test(k)&&k!=='n'?THREE.NoColorSpace:THREE.SRGBColorSpace;x.needsUpdate=true;TX[k]={value:x}}));
export const TRI=/*glsl*/`
vec3 triW(vec3 n){vec3 w=pow(abs(n),vec3(5.));return w/(w.x+w.y+w.z);}
vec4 tri(sampler2D a,vec3 p,vec3 w){return texture(a,p.zy)*w.x+texture(a,p.xz)*w.y+texture(a,p.xy)*w.z;}
vec3 triN(sampler2D a,vec3 p,vec3 w,vec3 n,float k){vec2 x=texture(a,p.zy).rg*2.-1.,y=texture(a,p.xz).rg*2.-1.,z=texture(a,p.xy).rg*2.-1.;return normalize(n+k*(vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.xy,0.)*w.z));}
`;
