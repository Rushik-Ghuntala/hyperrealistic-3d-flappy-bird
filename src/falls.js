import {THREE,TAU,lerp,clamp,ss,rng,n2,LEN,at,wid,cliffH,wallOff,G,U,LIT,mat} from './lib.js';
import {pipeAt} from './pipes.js';
import {white} from './rapids.js';
const V3=THREE.Vector3,F=x=>x*LEN;
/* s, side, half width, strength */
export const FALLS=[[F(.213),1,1.1,.6],[F(.247),-1,1.7,.8],[F(.283),1,.9,.6],[F(.318),-1,1.5,.8],
 [F(.366),-1,1.3,.8],[F(.383),-1,2.7,1],[F(.398),-1,1.5,.9],[F(.4135),-1,5.2,1.3],[F(.431),-1,1.9,1],[F(.4445),-1,3.1,1.1],[F(.4605),-1,1.5,.9]].map(([s,sd,w,k])=>{const base=at(s,sd*(wid(s,sd)+.1),0);return{s,sd,w,k,x:base.x,z:base.z,H:cliffH(s,sd)-1}});
export const ARCH=[.231,.301].map(z=>{const g=LEN/pipeAt.length;return(Math.floor(F(z)/g)+.5)*g});
export const foam=(x,z,s,d)=>{let f=white(s,d);for(const q of FALLS){const d=Math.hypot(x-q.x,z-q.z)-q.w*.8;f=Math.max(f,(1-ss(-.5,3.2+q.k*2.4,d))*1.15)}return f};
export const nearFalls=(x,z)=>{let f=0;for(const q of FALLS)f+=q.w*q.k*2/(6+((x-q.x)**2+(z-q.z)**2)*.035);return Math.min(1,f)};
/* sheets of falling water that cling to the rock, tear into strands and turn white */
export const makeFalls=scene=>{const m=mat({a2c:true,u:{},vs:'attribute vec4 fa;varying vec4 vF;',vm:'vF=fa;',fs:/*glsl*/`varying vec4 vF;float st(vec2 u){return vn(u)*.55+vn(u*vec2(2.3,1.9)+7.)*.3+vn(u*vec2(5.1,3.1)+3.)*.15;}`,fm:/*glsl*/`
 float x=vF.x,y=vF.y,ed=vF.z,k=vF.w;float v0=sqrt(y*2.2+1.);float fl=(y*.0+v0*2.1)-t*2.6;
 float a=st(vec2(x*2.1,fl*.62)),b=st(vec2(x*5.5+a*1.2,fl*1.35+4.)),c=st(vec2(x*.55+9.,fl*.22));float body=a*.55+b*.45;
 float thin=smoothstep(0.,1.,ed);A=smoothstep(.30,.52,body*.55+thin*.60*k+c*.32-.28*(1.-thin)-.10*smoothstep(2.,22.,y));
 #ifdef DEPTH
 if(A<.55)discard;
 #else
 if(soft<.5)A=step(.5,A);if(A<.08)discard;
 if(dot(n,V)<0.)n=-n;n=normalize(n+vec3(dFdx(b),0.,dFdy(b))*0.+normalize(vec3(sunD.x,.25,sunD.z))*.35);float s=sunSh(P+n*.5,gl_FragCoord.xy);
 float w=smoothstep(.30,.75,body)*(.75+.25*smoothstep(0.,8.,y));vec3 al=mix(vec3(.30,.47,.52),vec3(.90,.95,.98),w);
 col=al*(sunC*s*(max(dot(n,sunD),0.)*.42+.10)+skyC*(.42+.50*skyVis(P)))*(.62+.55*w);
 #endif`});
 for(const q of FALLS){const NX=Math.max(6,Math.ceil(q.w*4)),NY=70,P=[],A=[],ix=[];for(let i=0;i<=NX;i++){const u=i/NX*2-1,s=q.s+u*q.w,H=cliffH(s,q.sd)-1;let o=wallOff(s,H,q.sd)+1.1;for(let j=0;j<=NY;j++){const y=lerp(H+.32,-.35,j/NY);const w0=Math.min(wallOff(s,y,q.sd),wallOff(s-.5,y,q.sd),wallOff(s+.5,y,q.sd));o=Math.min(o-.012,w0-.28);o=Math.max(o,-.6);const w1=1+.18*(1-j/NY)*-1,p=at(q.s+u*q.w*w1,q.sd*(wid(s,q.sd)+o),y);P.push(p.x,y,p.z);A.push(u*q.w+q.s%50,H-y,(1-Math.abs(u))*q.w*1.3,q.k)}}
  for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const a=i*(NY+1)+j,b=a+NY+1;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setAttribute('fa',new THREE.Float32BufferAttribute(A,4));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.name='falls';scene.add(o)}};
/* spray and rainbow, drawn over the finished water with soft edges */
export const makeMist=(film,extra=[])=>{const sc=new THREE.Scene(),r=rng(5),O=[],Z=[];for(const q of FALLS){const n=Math.round(5+q.w*4.2);for(let i=0;i<n;i++){const s=q.s+(r()*2-1)*q.w*1.15,p=at(s,q.sd*(wid(s,q.sd)-r()*(1.2+q.k*2.4)),0);O.push(p.x,r()*r()*(q.k>.95?5.5:2.4),p.z,1.3+r()*1.6+q.k*q.k*1.6);Z.push(r(),q.k)}}
 for(const[s,d,y,z,k]of extra){const p=at(s,d);O.push(p.x,y,p.z,z);Z.push(r(),k)}
 const g=new THREE.InstancedBufferGeometry(),pg=new THREE.PlaneGeometry(1,1);g.index=pg.index;g.setAttribute('position',pg.attributes.position);g.setAttribute('uv',pg.attributes.uv);g.setAttribute('o',new THREE.InstancedBufferAttribute(new Float32Array(O),4));g.setAttribute('z',new THREE.InstancedBufferAttribute(new Float32Array(Z),2));g.instanceCount=Z.length/2;
 const depth=/*glsl*/`uniform sampler2D tD;uniform vec2 nf,px;varying vec3 P;varying float vz;float gap(){vec2 u=gl_FragCoord.xy*px;float z=texture(tD,u).x*2.-1.;float d=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));return d-vz;}`;
 const m=new THREE.ShaderMaterial({uniforms:film.u,transparent:true,depthTest:false,depthWrite:false,vertexShader:LIT+/*glsl*/`attribute vec4 o;attribute vec2 z;varying vec3 P;varying float vz,vL,vA;varying vec2 q,vR;void main(){float a=fract(t*(.10+.07*z.x)+z.x*7.);vec3 c=o.xyz+vec3(sin(z.x*40.)*a*1.8,a*(1.2+o.w*.55),cos(z.x*31.)*a*1.8);float s=o.w*(.7+a*1.1);vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float g=z.x*6.+a*.8;vec2 p=mat2(cos(g),-sin(g),sin(g),cos(g))*position.xy;q=position.xy*2.;vR=vec2(z.x*17.,a);P=c+(rt*p.x+up*p.y)*s*2.;vec4 v=viewMatrix*vec4(P,1.);vz=-v.z;float dc=distance(c,cam);vA=sin(a*3.1416)*smoothstep(1.+o.w*.9,6.+o.w*3.2,dc)*(1.-smoothstep(85.,120.,dc))*z.y;vL=shade1(c+vec3(0.,1.,0.))*.75+.25*skyVis(c);gl_Position=vA<.003?vec4(0.,0.,9.,1.):projectionMatrix*v;}`,
  fragmentShader:LIT+depth+/*glsl*/`varying float vL,vA;varying vec2 q,vR;void main(){float r=dot(q,q);if(r>1.)discard;float n=vn(q*2.2+vR.x)*.6+vn(q*5.+vR.x*2.+vR.y*2.)*.4;float a=(1.-r)*(1.-r)*smoothstep(.18,.85,n)*vA*.20*smoothstep(0.,1.4,gap())*smoothstep(-.6,.9,P.y);gl_FragColor=vec4(skyC*.62+sunC*vL*.17,a);}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;sc.add(o);
 const c=at(F(.428),-13,0),rb=new THREE.Mesh(new THREE.PlaneGeometry(44,24),new THREE.ShaderMaterial({uniforms:{...film.u,ctr:{value:new V3(c.x,-1.5,c.z)}},transparent:true,depthTest:false,depthWrite:false,vertexShader:LIT+/*glsl*/`uniform vec3 ctr;varying vec3 P;varying float vz,vA;varying vec2 q;void main(){float d=distance(cam.xz,ctr.xz);vec3 f=normalize(vec3(cam.x-ctr.x,0.,cam.z-ctr.z)),r=vec3(f.z,0.,-f.x),c2=vec3(cam.x,ctr.y,cam.z)-f*min(d,36.);c2.y=ctr.y;q=vec2(position.x,position.y+12.);P=c2+r*q.x+vec3(0.,q.y,0.);vA=smoothstep(12.,26.,d)*(1.-smoothstep(66.,90.,d));vec4 v=viewMatrix*vec4(P,1.);vz=-v.z;gl_Position=projectionMatrix*v;}`,
  fragmentShader:LIT+depth+/*glsl*/`varying float vA;varying vec2 q;vec3 sp(float x){return clamp(vec3(smoothstep(.45,.95,x)+.35*smoothstep(.22,.0,x),1.-abs(x-.56)*3.1,1.-abs(x-.25)*3.4),0.,1.)*smoothstep(0.,.12,x)*smoothstep(1.,.86,x);}void main(){float r=length(q);vec3 c=sp((r-12.2)/1.9)+sp(1.-(r-16.6)/2.6)*.32;float n=.65+.5*vn(q*.35+t*.15);float a=clamp(max(c.r,max(c.g,c.b)),0.,1.);gl_FragColor=vec4(c/max(a,.05)*1.15,a*n*vA*.62*smoothstep(-12.,-5.,gap())*smoothstep(-.1,3.,P.y));}`}));rb.frustumCulled=false;sc.add(rb);film.mist=sc};
