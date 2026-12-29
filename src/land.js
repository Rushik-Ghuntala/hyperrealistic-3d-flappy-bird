import {BOULD} from './rapids.js';
import {THREE,TAU,lerp,clamp,ss,rng,n2,fbm,LEN,at,wid,open,high,lake,cliffH,wallOff,G,U,LIT,TRI,mat,TX,SUN} from './lib.js';
export const CH=44,NC=Math.round(LEN/CH),CL=LEN/NC;
/* caustics: bright moving lines of sunlight on the river bed */
const CAU=/*glsl*/`float cau(vec2 p){float r=0.;mat2 m=mat2(.8,-.6,.6,.8);vec2 q=p;float a=1e3;for(int i=0;i<3;i++){q=m*q*1.27+vec2(t*.35,-t*.27)*(i==1?-1.:1.);vec2 g=fract(q)-.5,w=.35*vec2(sin(t*.9+q.y*3.),cos(t*.8+q.x*3.));a=min(a,length(g+w*.6));}return pow(clamp(a*1.75,0.,1.),4.)*2.6;}`;
const ground=()=>mat({u:{tP:TX.peb,tPn:TX.pebn,tM:TX.moss,tMn:TX.mossn,tR:TX.rock,tRn:TX.rockn},vs:'attribute float e;varying float vE;',vm:'vE=e;',fs:'varying float vE;uniform sampler2D tP,tPn,tM,tMn,tR,tRn;'+TRI+CAU,
 fm:/*glsl*/`
 #ifndef DEPTH
 vec2 q=P.xz;float big=vn(q*.35),mid=vn(q*1.7);
 float bank=smoothstep(.25,1.5,vE+(mid-.5)*1.3+(big-.5)*.8);
 vec4 pn=texture(tPn,q*.42),mn=texture(tMn,q*.47);vec3 pc=mix(texture(tP,q*.42).rgb,texture(tP,q.yx*.19).rgb,.28),mc=mix(texture(tM,q*.47).rgb,texture(tM,q.yx*.13+.3).rgb,.4);
 mc*=mix(vec3(.75,.8,.7),vec3(1.35,1.3,.95),big);
 vec3 al=mix(pc,mc*1.25,bank);vec3 nt=mix(vec3(pn.rg*2.-1.,1.),vec3((mn.rg*2.-1.)*.8,1.),bank);vec3 nn=normalize(n+vec3(nt.x,0.,-nt.y)*.8);float ao=mix(pn.b*.6+.4,mn.b*.55+.45,bank);
 float st=smoothstep(.62,.45,n.y);if(st>0.){vec3 w=triW(n);al=mix(al,tri(tR,P*.22,w).rgb,st);nn=normalize(mix(nn,triN(tRn,P*.22,w,n,.8),st));}
 float wet=1.-smoothstep(-.02,.3,P.y+(mid-.5)*.12);al*=mix(1.,.5,wet);
 float s=sunSh(P,gl_FragCoord.xy);vec3 L=sunC*s*max(dot(nn,sunD),0.);
 if(P.y<0.){al=mix(al,vec3(.30,.34,.24),.18+.2*big);L*=.45+cau(P.xz*.9)*exp(P.y*.35);}
 col=al*(L+amb(nn,P,ao))+sunC*s*ggx(nn,V,mix(.75,.28,wet))*.04*wet;
 #endif`});
const strip=(s0,s1,ds,D)=>{const ns=Math.ceil((s1-s0)/ds),nd=D.length,pos=[],nor=[],e=[],ix=[];for(let i=0;i<=ns;i++){const s=lerp(s0,s1,i/ns);for(const d of D){const y=high(s,d),p=at(s,d,y),k=.25,hs=(high(s+k,d)-high(s-k,d))/(2*k),hd=(high(s,d+k)-high(s,d-k))/(2*k);pos.push(p.x,y,p.z);const x=-hs*p.tx+hd*p.tz,z=-hs*p.tz-hd*p.tx,l=Math.hypot(x,1,z);nor.push(x/l,1/l,z/l);e.push(Math.abs(d)-wid(s,d<0?-1:1))}}
 for(let i=0;i<ns;i++)for(let j=0;j<nd-1;j++){const a=i*nd+j,b=a+nd;ix.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setAttribute('e',new THREE.Float32BufferAttribute(e,1));g.setIndex(ix);return g};
export const makeLand=scene=>{const D=[];for(let d=-61.5;d<=40;){D.push(d);const a=Math.abs(d);d+=a<11?.5:a<20?1.2:a<38?3:a<47&&d<0?1.6:3.5}
 const m=ground();for(let c=0;c<NC;c++){const o=new THREE.Mesh(strip(c*CL,(c+1)*CL,.7,D),m);o.name='land';scene.add(o)}
 /* hills inside and outside the loop, then mountains */
 for(const sd of[-1,1]){const pos=[],e=[],ix=[],R=sd<0?10:16,Q=260;for(let i=0;i<=Q;i++){const s=i/Q*LEN,E=sd<0?61:39.5,lk=sd<0?lake(s):0,p=at(s,sd*E),y0=high(s,sd*E),inw=Math.hypot(p.x,p.z)<Math.hypot(at(s).x,at(s).z);for(let j=0;j<R;j++){const f=j/(R-1);let x,z,y;if(inw){x=p.x*(1-f);z=p.z*(1-f);y=lerp(y0,13,ss(0,.6,f))+fbm(x*.06,z*.06)*5*ss(0,.2,f)-1}else{const r=1+f*f*1.2;x=p.x*r;z=p.z*r;y=y0+(f*12+(fbm(x*.03,z*.03)-.45)*26*ss(0,.4,f))*(1-.6*lk);y=Math.max(y,Math.min(y0,1)+f*6)}pos.push(x,y-.05,z);e.push(9)}}
  for(let i=0;i<Q;i++)for(let j=0;j<R-1;j++){const a=i*R+j,b=a+R;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setAttribute('e',new THREE.Float32BufferAttribute(e,1));g.setIndex(ix);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));const o=new THREE.Mesh(g,m);o.name='land';scene.add(o)}
 {const A=420,B=46,pos=[],ix=[];for(let i=0;i<=A;i++){const a=i/A*TAU;for(let j=0;j<B;j++){const f=j/(B-1),r=250+f*620,x=Math.cos(a)*r,z=Math.sin(a)*r,c=Math.cos(a)*3,s=Math.sin(a)*3;let q=0,k=.55,X=x*.0038+9,Z=z*.0038;for(let o=0;o<6;o++){const v=1-Math.abs(n2(X,Z)*2-1);q+=v*v*k;X=X*2.1+3;Z=Z*2.1+1;k*=.42}const da=Math.atan2(Math.sin(a-.12),Math.cos(a-.12)),pk=Math.exp(-((da/.62)**2)),mass=(.45+.75*n2(c*1.1+5,s*1.1+5))*(1+.55*pk)+.22*pk;pos.push(x,(j?8:-25)+ss(.05,.75,f)*(q*300*mass+45*mass)*(1-.35*ss(.75,1,f))+fbm(x*.02,z*.02)*16,z)}}
 for(let i=0;i<A;i++)for(let j=0;j<B-1;j++){const a=i*B+j,b=a+B;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));
 const o=new THREE.Mesh(g,mat({u:{tR:TX.rock,tRn:TX.rockn},fs:'uniform sampler2D tR,tRn;'+TRI,fm:/*glsl*/`
 #ifndef DEPTH
 vec3 w=triW(n);n=triN(tRn,P*.016,w,n,1.1);n=triN(tRn,P*.05,w,n,.6);vec3 al=tri(tR,P*.02,w).rgb*vec3(.95,1.,1.1);float nz=vn(P.xz*.05)+vn(P.xz*.21)*.5;
 al=mix(al,vec3(.075,.14,.04)*(.6+nz*.6),smoothstep(120.,55.,P.y+nz*40.)*smoothstep(.35,.6,n.y));float sn=smoothstep(95.,175.,P.y+nz*46.)*smoothstep(.42,.68,n.y);al=mix(al,vec3(.86,.9,.97),sn);
 col=al*(sunC*max(dot(n,sunD),0.)+mix(gndC,skyC,n.y*.5+.5)*.8);
 #endif`}));o.name='far';scene.add(o)}
 return m};

/* ---- canyon walls: real overhanging rock, not a height map ---- */
export const wallAt=(s,y,sd,out=0)=>at(s,sd*(wid(s,sd)+wallOff(s,y,sd)-out),y);
export const wallMat=()=>mat({u:{tR:TX.rock,tRn:TX.rockn,tM:TX.moss,tMn:TX.mossn},fs:'uniform sampler2D tR,tRn,tM,tMn;'+TRI,fm:/*glsl*/`
 #ifndef DEPTH
 vec3 w=triW(n),n0=n;float far=smoothstep(30.,75.,distance(P,cam));vec3 a1=tri(tR,P*.17,w).rgb,a2=tri(tR,P.zxy*.47+.3,w.zxy).rgb;vec4 r1=tri(tRn,P*.17,w);float cv=r1.b;vec3 al=mix(a1,a1*a2*3.2,.55);
 float big=vn(P.xz*.09+P.y*.05),band=vn(vec2(P.y*.75+big*3.,big*4.));al*=mix(vec3(.70,.72,.76),vec3(1.28,1.18,1.02),band*.6+big*.5);
 vec3 n1=triN(tRn,P*.17,w,n,1.25);n1=triN(tRn,P*.47,w,n1,.8*(1.-far*.6));if(far<.9)n1=triN(tRn,P*1.5,w,n1,.35*(1.-far));
 float ms=smoothstep(.40,.72,n1.y+(vn(P.xz*.9+P.y*.8)-.5)*.9+(.5-cv)*.35);float dr=smoothstep(.60,.80,vn(vec2(dot(P.xz,vec2(.8,.6))*.8,P.y*.05)))*.5;
 al=mix(al,tri(tM,P*.6,w).rgb*vec3(1.2,1.5,.7),max(ms,dr*.7));n=normalize(mix(n1,triN(tMn,P*.6,w,n0,.9),ms));
 float wet=max(1.-smoothstep(.05,.7,P.y+vn(P.xz*2.)*.3),dr);al*=mix(1.,.55,wet);float s=sunSh(P+n0*.12,gl_FragCoord.xy);
 col=al*(sunC*s*max(dot(n,sunD),0.)+amb(n,P,cv*.7+.42)*1.12+vec3(.35,.32,.2)*skyVis(P)*max(-n.y*.5+.5,0.))+sunC*s*ggx(n,V,mix(.7,.3,wet))*.05*(wet+.1);
 #endif`});
export const makeWalls=(scene,arches)=>{const m=wallMat(),z0=.145*LEN,z1=.502*LEN,ds=.42,CL2=22;const grid=(P,nr,flip)=>{const ix=[],nc=P.length/3/nr;for(let i=0;i<nc-1;i++)for(let j=0;j<nr-1;j++){const a=i*nr+j,b=a+nr;flip?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.name='wall';scene.add(o);return o};
 for(const sd of[-1,1])for(let a=z0;a<z1;a+=CL2){let any=0;for(let s=a;s<=a+CL2;s+=3)any=Math.max(any,cliffH(s,sd));if(any<.6)continue;const P=[],NR=64,n=Math.round(CL2/ds);for(let i=0;i<=n;i++){const s=a+i/n*CL2,H=cliffH(s,sd)-1;for(let j=0;j<NR;j++){let y,d;if(j<NR-5){y=lerp(-1.1,H,Math.pow(j/(NR-6),1.12));d=wid(s,sd)+wallOff(s,y,sd)}else{const k=j-(NR-6);d=wid(s,sd)+wallOff(s,H,sd)+[0,.5,1.2,2.1,3.2,4.4][k];y=H+[0,.22,.3,.25,.1,-.9][k]+(n2(s*1.1,k*.7)-.5)*.35}const p=at(s,sd*d,y);P.push(p.x,y,p.z)}}
  grid(P,NR,sd>0)}
 /* natural stone arches */
 arches.forEach((s0,q)=>{const P=[],NR=26,NC=70;const wL=wid(s0,-1)+3.5,wR=wid(s0,1)+3.5;for(let i=0;i<=NC;i++){const t=i/NC,a=Math.PI*t,cx=lerp(-wL,wR,.5-.5*Math.cos(a)*1.0),cy=lerp(6.5,12.4,Math.pow(Math.sin(a),.75));for(let j=0;j<NR;j++){const b=j/(NR-1)*TAU,ds2=Math.cos(b),up=Math.sin(b);const nz=(fbm(t*9+q*7,ds2*1.4+up*1.7+5,4)-.45)*2+(n2(t*22+q*3,Math.round(b*2.2))-.5)*.7,r=1.55+1.9*Math.pow(Math.abs(t-.5)*2,2.2)+nz*.75,ru=up<0?.78:1.05;const y=cy+up*r*ru+(up<0?.35:0),d=cx+up*r*Math.cos(a)*-.55,s=s0+ds2*r*1.15;const p=at(s,d,y);P.push(p.x,y,p.z)}}
  /* close the seam */for(let i=0;i<=NC;i++)for(let k=0;k<3;k++)P[(i*NR+NR-1)*3+k]=P[i*NR*3+k];grid(P,NR,true)})};

/* ---- rocks ---- */
const rockG=(seed,flat,det)=>{const r=rng(seed),g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,C=[];for(let i=0;i<17;i++){const a=r()*TAU,y=r()*2-1,q=Math.sqrt(1-y*y);C.push([Math.cos(a)*q,y*.9,Math.sin(a)*q,.5+r()*.36])}
 const o=seed*7.3;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);for(const c of C){const d=x*c[0]+y*c[1]+z*c[2]-c[3];if(d>0){x-=c[0]*d*.94;y-=c[1]*d*.94;z-=c[2]*d*.94}}
  const a=fbm(x*2+o+y,z*2+y*1.7,4)-.47,b=fbm(x*7+o,z*7+y*6,3)-.44,st=Math.abs(((y*3.2+a*1.5)%1+1)%1-.5)-.25,k=1+a*.42+b*.13+st*.1;p.setXYZ(i,x*k,y*k*flat,z*k)}
 /* join split corners so the light stays smooth */
 const map=new Map(),ix=[],P=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();if(!map.has(k)){map.set(k,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i))}ix.push(map.get(k))}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));q.setIndex(ix);q.computeVertexNormals();return q};
export const rockMat=()=>mat({u:{tR:TX.rock,tRn:TX.rockn,tM:TX.moss,tMn:TX.mossn},fs:'uniform sampler2D tR,tRn,tM,tMn;'+TRI+CAU,fm:/*glsl*/`
 #ifndef DEPTH
 vec3 w=triW(n),n0=n;vec3 al=tri(tR,P*.33,w).rgb;float cv=tri(tRn,P*.33,w).b;vec3 n1=triN(tRn,P*.33,w,n,.9);if(distance(P,cam)<22.)n1=triN(tRn,P*1.3,w,n1,.4);
 float ms=smoothstep(.35,.8,n1.y+(vn(P.xz*1.4+P.y)-.5)*1.1+(.5-cv)*.5)*smoothstep(.12,.5,P.y);al=mix(al,tri(tM,P*.8,w).rgb*vec3(1.15,1.45,.7),ms);n=normalize(mix(n1,triN(tMn,P*.8,w,n0,.9),ms));
 float wet=1.-smoothstep(.02,.28,P.y+vn(P.xz*3.)*.1);al*=mix(1.,.42,wet);float s=sunSh(P,gl_FragCoord.xy);vec3 L=sunC*s*max(dot(n,sunD),0.);if(P.y<0.)L*=.45+cau(P.xz*.9);
 col=al*(L+amb(n,P,cv*.6+.5))+sunC*s*ggx(n,V,mix(.7,.25,wet))*.05*(wet+.12);
 #endif`});
export const makeRocks=(scene,pipesAt)=>{const r=rng(11),G5=[9,3].flatMap(d=>[1,2,3,4,5].map(i=>rockG(i,i>3?.62:.85,d))),m=rockMat(),L=[];
 const put=(s,d,sc,y,ry=r()*TAU,sy=1)=>L.push({s,d,sc,y,ry,sy,k:r()*5|0});
 for(let s=0;s<LEN;s+=.62){const sd=r()<.5?-1:1,w=wid(s,sd);if(r()<.8){const z=.1+r()*r()*.55;put(s,sd*(w+(r()-.55)*1.5),z,null)}if(r()<.1)put(s,sd*(w-.4-r()*1.6),.35+r()*.6,null);if(cliffH(s,sd)>3){if(r()<.42)put(s,sd*(w+.1+r()*1.1),.4+r()*.95,null)}else if(r()<.1)put(s,sd*(w+1.5+r()*9),.4+r()*1.1,null)}
 for(let s=5;s<LEN;s+=9+r()*15)for(const sd of[-1,1])if(r()<.42&&cliffH(s,sd)<1){const n=2+r()*4|0,z0=wid(s,sd)+5.5+r()*5;for(let i=0;i<n;i++){const z=1.7+r()*2.6;put(s+(r()-.5)*7,sd*(z0+r()*4),z,null,undefined,1+r()*.8)}}
 for(const b of BOULD)put(b.s,b.d,b.z*1.15,b.y,undefined,1.05);
 for(let s=.58*LEN;s<.72*LEN;s+=1.5)for(const sd of[-1,1])if(r()<.6)put(s,sd*(wid(s,sd)+r()*1.3),.6+r()*1.0,null);
 /* rocky islets in the lake */
 for(const[z,d]of[[.800,-15],[.838,-23],[.868,-13.5],[.893,-20]])for(let i=0;i<9;i++){const a=r()*TAU,q=r()*3.2;put(z*LEN+Math.cos(a)*q*1.4,d+Math.sin(a)*q,(1.9-q*.42)*(.8+r()*.5),-.15+r()*.15)}
 for(const s of pipesAt)for(let i=0;i<9;i++){const a=i/9*TAU+r();put(s+Math.cos(a)*(.95+r()*.35),Math.sin(a)*(.95+r()*.35),.32+r()*.3,-.22+r()*.12)}
 const by={};for(const q of L){const c=Math.floor(((q.s/LEN%1)+1)%1*NC)%NC;(by[c+'_'+(q.k+(q.sc<.85?5:0))]??=[]).push(q)}
 const X=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler();for(const k in by){const a=by[k],o=new THREE.InstancedMesh(G5[+k.split('_')[1]],m,a.length);a.forEach((q,i)=>{const y=q.y??high(q.s,q.d)+q.sc*.12,p=at(q.s,q.d,y);E.set((r()-.5)*.5,q.ry,(r()-.5)*.5);X.compose(new THREE.Vector3(p.x,y,p.z),Q.setFromEuler(E),new THREE.Vector3(q.sc*(.85+r()*.4),q.sc*q.sy*(.75+r()*.4),q.sc*(.85+r()*.4)));o.setMatrixAt(i,X)});o.computeBoundingSphere();const gi=+k.split('_')[1];o.userData.small=gi>4;o.name='rock';scene.add(o);if(gi<5){const l=new THREE.InstancedMesh(G5[gi+5],m,a.length);l.instanceMatrix=o.instanceMatrix;l.boundingSphere=o.boundingSphere;l.name='rock';l.userData.low=1;l.visible=false;o.userData.lo=l;scene.add(l)}}};

/* ---- sky, baked once: sun, blue air and lit cumulus clouds ---- */
export const SKY=/*glsl*/`uniform sampler2D tSky;vec3 sky(vec3 d){return textureLod(tSky,vec2(atan(d.z,d.x)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5),0.).rgb;}`;
export const bakeSky=R=>{const rt=new THREE.WebGLRenderTarget(3072,1536,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping});const m=new THREE.ShaderMaterial({uniforms:U(),vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:/*glsl*/`varying vec2 v;uniform vec3 sunD,sunC;
 float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float den(vec3 p,int o){float y=(p.y-1.3)/1.7;if(y<0.||y>1.)return 0.;float b=n(p*.42+vec3(3.,0.,8.))*.65+n(p*.95)*.35;float f=0.,a=.5;vec3 q=p*2.1;for(int i=0;i<o;i++){f+=a*n(q);q=q*2.17+1.3;a*=.5;}float c=b-.605-y*.2+smoothstep(0.,.14,y)*.05;return clamp((c+(f-.5)*.42)*5.,0.,1.)*smoothstep(0.,.1,y);}
 void main(){float a=(v.x-.5)*6.28318,e=(v.y-.5)*3.14159;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));float y=max(d.y,0.),s=max(dot(d,sunD),0.);vec3 c=mix(vec3(.62,.84,.98),vec3(.10,.30,.78),pow(y,.52))*1.15;c+=vec3(1.,.85,.6)*(pow(s,6.)*.25+pow(s,60.)*.5)+vec3(60.,50.,36.)*smoothstep(.9994,.9998,s);
 if(d.y>.02){float t0=1.3/d.y,t1=min(3./d.y,t0+9.);float T=1.;vec3 L=vec3(0.);int S=56;float st=(t1-t0)/float(S);float j=h(vec3(gl_FragCoord.xy,1.));for(int i=0;i<S;i++){vec3 p=d*(t0+(float(i)+j)*st);float k=den(p,5);if(k>.01){float o=0.;for(int l=1;l<6;l++)o+=den(p+sunD*float(l)*.13,3)*.13;float hh=(p.y-1.3)/1.7;vec3 li=vec3(3.6,3.3,2.9)*(exp(-o*5.5)*.8+exp(-o*1.4)*.22)*(.7+.9*pow(s,8.))+mix(vec3(.55,.68,.85),vec3(.9,1.05,1.25),hh);float x=exp(-k*st*7.);L+=T*(1.-x)*li*.62;T*=x;if(T<.01)break;}}
 float fa=smoothstep(.03,.2,d.y);c=mix(c,c*T+L,fa);}gl_FragColor=vec4(c,1.);}`,depthTest:false});full(R,m,rt);rt.texture.wrapS=THREE.RepeatWrapping;G.tSky={value:rt.texture};return rt};
const qs=new THREE.Scene(),qc=new THREE.Camera(),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
export const full=(R,m,rt)=>{qm.material=m;R.setRenderTarget(rt);R.render(qs,qc)};
export const makeSky=scene=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1400,32,16),new THREE.ShaderMaterial({uniforms:U({tSky:G.tSky}),side:THREE.DoubleSide,depthWrite:false,vertexShader:'varying vec3 d;uniform vec3 cam;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cam,1.);}',fragmentShader:'varying vec3 d;'+SKY+'void main(){gl_FragColor=vec4(sky(normalize(d)),1.);}'}));o.renderOrder=9;o.frustumCulled=false;o.name='sky';scene.add(o)};
