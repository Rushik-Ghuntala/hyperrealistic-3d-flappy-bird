import {THREE,LEN,at,wid,rapids,lake,G,U,LIT} from './lib.js';
import {full,SKY} from './land.js';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsm=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false});
/* seamless ripples: slope in rg, height in b, bubbles in a */
export const bakeWaves=R=>{const rt=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:8});
 full(R,fsm({},/*glsl*/`varying vec2 v;float h(vec2 p,float n){p=mod(p,n);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i,m),h(i+vec2(1,0),m),f.x),mix(h(i+vec2(0,1),m),h(i+1.,m),f.x),f.y);}
 float H(vec2 u){float s=0.,a=.5,m=5.;for(int i=0;i<5;i++){float k=n(u*m+float(i)*3.7,m);s+=a*(1.-abs(k*2.-1.));a*=.5;m*=2.;}return s;}
 float W(vec2 u,float m){vec2 p=u*m,i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y);d=min(d,length(g+vec2(h(i+g,m),h(i+g+7.,m))-f));}return d;}
 void main(){float e=1./512.;gl_FragColor=vec4(H(v-vec2(e,0.))-H(v+vec2(e,0.)),H(v-vec2(0.,e))-H(v+vec2(0.,e)),H(v),W(v,14.)*.55+W(v+.3,31.)*.45);gl_FragColor.rg*=26.;}`),rt);return rt.texture};
/* flow direction and distance to the bank, seen from above */
export const bakeRiver=(R,half,foam)=>{const rt=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType});const p=[],e=[],ix=[],D=[-46,-43,-41,-39,-37,-34,-31,-28,-24,-21,-19,-17,-15,-13,-11,-9,-7.5,-6.5,-5.7,-5,-4.3,-3.6,-3,-2.4,-1.8,-1,0,1,1.8,2.4,3,3.6,4.3,5,5.7,6.5,7.5,9,11],Q=1000;for(let i=0;i<=Q;i++){const s=i/Q*LEN;for(const d of D){const o=at(s,d),fl=(1+1.5*rapids(s))*(1-.86*lake(s));p.push(o.x/half,o.z/half,0);e.push(o.tx*fl,o.tz*fl,Math.abs(d)-wid(s,d<0?-1:1),foam(o.x,o.z,s,d))}}
 for(let i=0;i<Q;i++)for(let j=0;j<D.length-1;j++){const a=i*D.length+j,b=a+D.length;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('e',new THREE.Float32BufferAttribute(e,4));g.setIndex(ix);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'attribute vec4 e;varying vec4 k;void main(){k=e;gl_Position=vec4(position,1.);}',fragmentShader:'varying vec4 k;void main(){gl_FragColor=k;}'}));m.frustumCulled=false;const s=new THREE.Scene();s.add(m);R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(s,new THREE.Camera());return rt.texture};
export class Film{constructor(R,half,foam){this.R=R;const H=THREE.HalfFloatType,rt=o=>new THREE.WebGLRenderTarget(4,4,{type:H,depthBuffer:false,...o});
 this.main=rt({depthBuffer:true,samples:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});this.refl=rt({depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.comp=rt({generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.ao=rt();this.ao2=rt();this.ray=rt();this.ray2=rt();
 const u=this.u=U({tC:this.main.texture,tD:this.main.depthTexture,tR:this.refl.texture,tM:this.comp.texture,tA:this.ao.texture,tG:this.ray.texture,tW:bakeWaves(R),tF:bakeRiver(R,half,foam),tSky:G.tSky,px:new THREE.Vector2(),ipv:new THREE.Matrix4(),pvO:new THREE.Matrix4(),pv:new THREE.Matrix4(),ip:new THREE.Matrix4(),nf:new THREE.Vector2(),dir:new THREE.Vector2(),bs:new THREE.Vector4(),blur:1,aoOn:1,ex:1,fl:0,fr:0,hurt:0});
 const C=LIT+/*glsl*/`varying vec2 v;uniform sampler2D tC,tD,tR,tM,tA,tG,tW,tF;uniform vec2 px,nf,dir;uniform mat4 ipv,pvO,pv,ip;uniform vec4 bs;uniform float blur,aoOn,ex,fl,fr,hurt;
 float ld(vec2 u){float z=texture(tD,u).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}vec3 wp(vec2 u,float d){vec4 q=ipv*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}float ign(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}`;
 this.mAO=fsm(u,C+/*glsl*/`vec3 vp(vec2 u){vec4 q=ip*vec4(vec3(u,texture(tD,u).x)*2.-1.,1.);return q.xyz/q.w;}void main(){vec3 p=vp(v);if(-p.z>70.){gl_FragColor=vec4(1.);return;}vec2 e=px;vec3 r=vp(v+vec2(e.x,0.))-p,l=p-vp(v-vec2(e.x,0.)),q=vp(v+vec2(0.,e.y))-p,b=p-vp(v-vec2(0.,e.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(q.z)<abs(b.z)?q:b));float o=0.,a=ign(gl_FragCoord.xy)*6.283,R=.55;float sc=clamp(R/-p.z*.8,px.y*3.,.16);for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,g=a+float(i)*2.4;vec2 d=vec2(cos(g)*px.x/px.y,sin(g))*sc*sqrt(k);vec3 w=vp(v+d)-p;float L=length(w);o+=max(0.,dot(w/L,n)-.12)*smoothstep(R*2.2,R*.4,L);}gl_FragColor=vec4(pow(max(0.,1.-o/12.*1.9),1.35));}`);
 this.mB=fsm(u,C+/*glsl*/`uniform sampler2D tI;void main(){float z=ld(v);vec4 s=vec4(0.);float w=0.;for(int i=-3;i<=3;i++){vec2 q=v+dir*px*2.*float(i);float k=exp(-abs(ld(q)-z)*(5./(1.+z*.12)))*exp(-float(i*i)*.12);s+=texture(tI,q)*k;w+=k;}gl_FragColor=s/w;}`);this.mB.uniforms={...u,tI:{value:null}};
 /* shafts of light: march the baked sun shadow through the misty air */
 this.mG=fsm(u,C+/*glsl*/`void main(){vec3 P=wp(v,texture(tD,v).x),d=P-cam;float L=length(d);d/=L;if(d.y<0.)L=min(L,-cam.y/d.y);L=min(L,58.);float s=0.,j=ign(gl_FragCoord.xy+fract(t*7.)*61.),st=L/26.,m=0.;for(int i=0;i<26;i++){float k=(float(i)+j)*st;vec3 q=cam+d*k;float h=exp(-max(q.y-1.,0.)*.12)*(.55+.9*vn(q.xz*.13+vec2(t*.12,q.y*.2)))*smoothstep(0.,5.,k);s+=shade1(q)*h;m+=h;}float c=dot(d,sunD),g=.55,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);gl_FragColor=vec4(vec3(1.,.88,.60)*s*st*.0046*(ph*.62+.38),1.);}`);
 this.mW=fsm(u,C+SKY+/*glsl*/`
 vec4 wav(vec2 p,vec2 f,float sc,float sp){float a=fract(t*.33),b=fract(t*.33+.5);vec4 x=texture(tW,(p-f*sp*(a-.5)*3.)*sc),y=texture(tW,(p-f*sp*(b-.5)*3.)*sc+.37);return mix(x,y,abs(a*2.-1.));}
 void main(){float dz=texture(tD,v).x;vec3 P=wp(v,dz),d=P-cam;float L=length(d);d/=L;vec3 c=textureLod(tC,v,0.).rgb;float ao=mix(1.,texture(tA,v).x,aoOn);
 float tw=d.y<-1e-4?-cam.y/d.y:1e9;if(tw<L&&tw<400.){vec3 Q=cam+d*tw;vec4 F=texture(tF,Q.xz*topS+.5);float fm=length(F.xy);fm=fm<.05?1.:fm;float calm=smoothstep(.75,.2,fm);vec2 f=normalize(F.xy+1e-4)*fm;float e=-F.z;
  float rap=smoothstep(.60,.78,vn(Q.xz*.07+3.))*.9*(1.-calm);rap=max(rap,min(F.w,1.15));vec4 w1=wav(Q.xz,f,.13,1.3),w2=wav(Q.xz+5.,f,.37,1.6),w3=wav(Q.zx,f.yx,.9,1.1);
  float gust=smoothstep(.45,.8,vn(Q.xz*.055+t*.06));float am=(.055+.10*rap)*mix(1.,.10+.30*gust,calm);vec2 sl=(w1.xy*1.1+w2.xy*.8+w3.yx*.35*exp(-tw*.06))*am;
  /* wing wash under a low-flying bird */
  float bd=distance(Q.xz,bird.xz),lo=smoothstep(2.6,.5,bird.y);sl+=normalize(Q.xz-bird.xz+1e-3)*sin(bd*11.-t*16.)*.16*exp(-bd*1.5)*lo;
  vec3 N=normalize(vec3(sl.x,1.,sl.y));vec3 V=-d;
  vec2 o=(pv*vec4(N.x,0.,N.z,0.)).xy*.5/max(tw,1.)*min(1.,(L-tw)*.8);vec2 rv=clamp(v+o*.9,px,1.-px);vec3 B=wp(rv,texture(tD,rv).x);if(B.y>0.){rv=v;B=P;}
  vec3 bed=textureLod(tC,rv,0.).rgb*mix(1.,mix(1.,texture(tA,rv).x,aoOn),.6);float th=max(0.,distance(B,cam)-tw),dep=max(0.,-B.y);float s=sunSh(Q,gl_FragCoord.xy),sv=skyVis(Q+vec3(0.,.3,0.));
  float path=th*.75+dep*1.1;vec3 T=exp(-path*vec3(.62,.115,.13));vec3 sc=vec3(.012,.215,.215)*(skyC*sv*.75+sunC*(.045+.16*s));vec3 wa=bed*T+sc*(1.-exp(-path*.62));
  vec2 ro=(pv*vec4(N.x,0.,N.z,0.)).xy*vec2(.5,.9)/max(tw,1.4)*2.2;vec3 R=reflect(d,N);R.y=abs(R.y);vec3 re=textureLod(tR,clamp(v+ro,px*2.,1.-px*2.),min(2.5,(.4+tw*.02)*(1.-calm*.75)+rap*2.)).rgb;
  float nv=max(dot(N,V),0.),fr_=.025+.975*pow(1.-nv,5.);fr_=mix(fr_,min(1.,fr_*1.15+.035),.8);
  c=mix(wa,re,fr_);
  vec3 N2=normalize(vec3(sl.x*1.7,1.,sl.y*1.7));c+=sunC*s*ggx(N2,V,.09)*.05;
  float edge=smoothstep(.34,.02,dep+(w2.b-.5)*.18)*.55*(1.-calm*.8),fo=max(edge,rap*smoothstep(.52,.80,w1.b+w2.b*.35-.1));float bu=smoothstep(.62,.20,mix(w2.a,w3.a,.5)+(1.-fo)*.62);c=mix(c,vec3(.80,.88,.90)*(sunC*s*.17+skyC*sv*.55),bu*.85);
  c=fog(c,Q);
 }else{c*=mix(1.,ao,.72*exp(-L*.02));}
 gl_FragColor=vec4(min(c,vec3(40.)),1.);}`);
 this.mF=fsm(u,C+/*glsl*/`
 vec3 gl(float l){vec2 o=px*exp2(l);return(textureLod(tM,v+o,l).rgb+textureLod(tM,v-o,l).rgb+textureLod(tM,v+vec2(o.x,-o.y),l).rgb+textureLod(tM,v+vec2(-o.x,o.y),l).rgb)*.25;}
 float me(vec2 u){vec2 q=(u-bs.xy)*vec2(px.y/px.x,1.);return smoothstep(bs.z*1.0,bs.z*1.35,length(q*vec2(.62,1.)));}
 vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;}
 void main(){float dz=texture(tD,v).x;vec3 P=wp(v,dz);vec3 r=P-cam;float l=length(r);if(r.y<0.&&cam.y+r.y<0.)P=cam+r*(-cam.y/r.y);
  vec4 q=pvO*vec4(P,1.);vec2 ve=(v-(q.xy/q.w*.5+.5))*blur*.62;float vl=length(ve*vec2(px.y/px.x,1.));ve*=min(1.,.075/max(vl,1e-5));float mk=me(v);ve*=mk;
  vec3 c=textureLod(tM,v,0.).rgb;if(vl*mk>.0012){float j=ign(gl_FragCoord.xy),w=1.;for(int i=0;i<11;i++){vec2 s=v+ve*((float(i)+j)/11.-.5);float k=me(s);c+=min(textureLod(tM,s,0.).rgb,vec3(9.))*k;w+=k;}c/=w;}
  else{vec3 b=(textureLod(tM,v+vec2(px.x,0.),0.).rgb+textureLod(tM,v-vec2(px.x,0.),0.).rgb+textureLod(tM,v+vec2(0.,px.y),0.).rgb+textureLod(tM,v-vec2(0.,px.y),0.).rgb)*.25;c=mix(mix(c,b,.45),c,me(v));c=max(c+(c-b)*.35*me(v)*step(max(c.g,b.g),4.),0.);}
  c+=texture(tG,v).rgb;vec3 bl=gl(2.)*.3+gl(3.5)*.3+gl(5.)*.25+gl(6.5)*.15;c=mix(c,bl,.085);
  c*=ex;c=aces(c*1.12);c=clamp(c,0.,1.);float y=dot(c,vec3(.25,.65,.1));c=mix(vec3(y),c,1.13);c=pow(max(c,0.),vec3(.97));vec2 k=v-.5;c*=1.-dot(k,k)*.34;c=mix(c,vec3(1.),fl);c=mix(c,vec3(y)*vec3(1.05,.95,.9),hurt*.6);
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(ign(gl_FragCoord.xy+fract(t)*97.)-.5)*.012;gl_FragColor=vec4(c,1.);}`);
 this.mc=new THREE.PerspectiveCamera();this.mc.matrixAutoUpdate=false;this.mc.matrixWorldAutoUpdate=false;this.Y=new THREE.Matrix4().makeScale(1,-1,1);this.first=1}
 size(w,h){this.main.setSize(w,h);this.comp.setSize(w,h);const a=Math.max(2,w>>1),b=Math.max(2,h>>1);this.refl.setSize(a,b);for(const k of['ao','ao2'])this[k].setSize(a,b);this.ray.setSize(Math.max(2,w/3|0),Math.max(2,h/3|0));this.ray2.setSize(Math.max(2,w/3|0),Math.max(2,h/3|0));this.u.px.value.set(1/w,1/h)}
 render(scene,cam,lod){const{R,u}=this;cam.updateMatrixWorld();G.cam.value.setFromMatrixPosition(cam.matrixWorld);
  const m=this.mc;m.projectionMatrix.copy(cam.projectionMatrix);m.projectionMatrixInverse.copy(cam.projectionMatrixInverse);m.matrixWorld.multiplyMatrices(this.Y,cam.matrixWorld);m.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse,this.Y);
  if(this.reflOn!==0){lod(1);const y=G.cam.value.y;G.cam.value.y=-y;G.clipY.value=.015;G.soft.value=0;R.setRenderTarget(this.refl);R.clear();R.render(scene,m);G.cam.value.y=y}lod(0);
  G.clipY.value=-99;G.soft.value=1;R.setRenderTarget(this.main);R.clear();R.render(scene,cam);
  u.ip.value.copy(cam.projectionMatrixInverse);u.pv.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.ipv.value.copy(u.pv.value).invert();if(this.first){u.pvO.value.copy(u.pv.value);this.first=0}u.nf.value.set(cam.near,cam.far);
  const bl=(s,d)=>{this.mB.uniforms.tI.value=s.texture;u.dir.value.set(1,0);full(R,this.mB,d);this.mB.uniforms.tI.value=d.texture;u.dir.value.set(0,1);full(R,this.mB,s)};
  if(u.aoOn.value){full(R,this.mAO,this.ao);bl(this.ao,this.ao2)}full(R,this.mG,this.ray);bl(this.ray,this.ray2);full(R,this.mW,this.comp);if(this.mist){G.tD=u.tD;R.setRenderTarget(this.comp);R.render(this.mist,cam)}full(R,this.mF,this.out||null);u.pvO.value.copy(u.pv.value)}}
