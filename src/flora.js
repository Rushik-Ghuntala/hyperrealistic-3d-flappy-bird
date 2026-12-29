import {THREE,TAU,lerp,clamp,ss,rng,n2,fbm,LEN,at,wid,open,high,cliffH,wallOff,canyon,falls,lake,rapids,jungle,G,mat,TX,TRI} from './lib.js';
import {NC,CL,wallAt} from './land.js';
const V3=THREE.Vector3,v=(x,y,z)=>new V3(x,y,z);
/* leaves and flowers: Blender-made cards. x = (atlas cell, sway, shade) */
const leafMat=(def={})=>mat({a2c:true,def,u:def.JUN?{tL:TX.jlf,tLn:TX.jlfn}:{tL:TX.leaf,tLn:TX.leafn},vs:'attribute vec3 x;varying vec3 vX;varying vec4 vT;\n#ifdef USE_INSTANCING\nattribute vec4 ic;\n#endif\n',
 vm:/*glsl*/`vX=x;vT=vec4(1.);
 #ifdef USE_INSTANCING
 vT=ic;
 #ifdef COVER
 vX.x=ic.w;vec3 o=M[3].xyz;
 #ifndef DEPTH
 p*=1.-smoothstep(COVER*.72,COVER,distance(o.xz,cam.xz));
 #endif
 #endif
 #endif
 W=M*vec4(p,1.);float q=dot(W.xz,vec2(.31,.23));W.xyz+=vec3(sin(t*1.25+q)+.45*sin(t*3.7+q*3.1+x.x+p.y*2.),.25*sin(t*2.9+q*2.),cos(t*1.05+q*1.3)*.7+.3*sin(t*4.3+q*4.))*x.y*.075;`,
 fs:'varying vec3 vX;varying vec4 vT;uniform sampler2D tL,tLn;',
 fm:/*glsl*/`
 vec2 cu=clamp(vU,.004,.996);float ce=floor(vX.x+.5);
 #ifdef JUN
 vec2 au=(vec2(mod(ce,2.),1.-floor(ce/2.))+cu)*.5;
 #else
 vec2 au=(vec2(mod(ce,4.),3.-floor(ce/4.))+cu)*.25;
 #endif
 vec4 T=texture(tL,au);
 vec2 dl=fwidth(vU)*1024.;float lod=max(0.,log2(max(dl.x,dl.y)));float a=T.a*(1.+min(lod,5.)*.17);
 #ifdef DEPTH
 if(a<.45)discard;
 #else
 float near=distance(cam,P);if(near<.9)discard;
 #if !defined(JUN)&&!defined(COVER)
 if(near<lfR&&(ce<4.5||ce>13.5)&&smoothstep(lfR-1.7,lfR-.1,near)<=hash(gl_FragCoord.xy+.5))discard;
 #endif
 if(soft>.5){a=(a-.42)/max(fwidth(a),.06)+.5;if(a<.06)discard;A=clamp(a,0.,1.);}else if(a<.45)discard;
 vec3 al=T.rgb*vT.rgb;vec3 X=dFdx(P),Y=dFdy(P);vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 fn=normalize(cross(X,Y));if(dot(fn,V)<0.)fn=-fn;vec3 tg=normalize(X*uy.y-Y*ux.y),bt=normalize(Y*ux.x-X*uy.x);float dt=ux.x*uy.y-ux.y*uy.x;if(dt<0.){tg=-tg;bt=-bt;}
 vec2 nx=near<38.?texture(tLn,au).rg*2.-1.:vec2(0.);vec3 nf=normalize(n*.85+fn*.45+tg*nx.x*.95+bt*nx.y*.95);
 /* seen from close by: fine cells, bumps and an uneven waxy shine */
 float cl=smoothstep(9.,1.8,near),gl=0.;if(cl>.01){vec2 q=cu*
 #ifdef JUN
 1.9
 #else
 1.
 #endif
 ;float a1=vn(q*420.),a2=vn(q*170.+7.),a3=vn(q*38.+3.);al*=1.+cl*((a1-.5)*.20+(a2-.5)*.22+(a3-.5)*.26);al=mix(al,al*vec3(1.35,1.05,.6),cl*.35*smoothstep(.60,.85,a3));nf=normalize(nf+cl*.22*(tg*(a1+a2-1.)+bt*(vn(q*420.+31.)+vn(q*170.+19.)-1.)));gl=cl*(.55+.9*a2);}
 float s=sunSh(P+n*.05,gl_FragCoord.xy);float ndl=dot(nf,sunD),d=max(ndl,0.)*.85+.08,tr=max(-dot(nf,sunD)*.5+.35,0.)*.55+pow(max(dot(-V,sunD),0.),4.)*.8;
 vec3 tc=al*vec3(1.35,1.45,.42)+al*al*vec3(.6,.9,0.);
 #ifdef JUN
 if(ce>2.5&&al.r>al.g)tc=al*.9;
 #else
 if(ce>7.5&&ce<12.5&&vU.y>.3)tc=al*.9;
 #endif
 
 col=al*amb(nf,P,vX.z)+sunC*s*(al*d+tc*tr)*mix(.45,1.,vX.z)+al*vec3(.35,.5,.12)*vX.z*skyVis(P)*.35+sunC*s*(ggx(nf,V,.42)*.022+gl*ggx(nf,V,.27)*.020)+gl*skyC*skyVis(P)*max(nf.y*.5+.5,0.)*(.010+.045*pow(1.-max(dot(nf,V),0.),4.))*vX.z;
 #endif`});
const barkMat=()=>mat({u:{tB:TX.bark,tBn:TX.barkn,tM:TX.moss},fs:'uniform sampler2D tB,tBn,tM;',fm:/*glsl*/`
 #ifndef DEPTH
 if(distance(cam,P)<.7)discard;
 vec2 u=vU;vec3 al=texture(tB,u).rgb;vec3 bn=texture(tBn,u).rgb;vec3 tg=normalize(cross(vec3(0.,1.,.01),n)),bt=cross(n,tg);vec3 n0=n;n=normalize(n+(tg*(bn.x*2.-1.)+bt*(bn.y*2.-1.))*1.1);
 float ms=smoothstep(.45,.85,vn(P.xz*1.1+P.y*.9)*.6+vn(P.zy*4.)*.35+n0.y*.45+.28*smoothstep(4.,0.,P.y)+(bn.b-.5)*.4);al=mix(al,texture(tM,u*1.3).rgb*vec3(1.1,1.35,.7),ms);
 float s=sunSh(P+n0*.05,gl_FragCoord.xy);col=al*(sunC*s*max(dot(n,sunD),0.)+amb(n,P,bn.b*.6+.45));
 #endif`});
class Card{constructor(){this.p=[];this.n=[];this.u=[];this.x=[];this.i=[];this.k=[];this.c=[]}
 /* fewer, larger cards for trees far away */
 low(ev,z){const C=new Card();this.k.forEach(([o,s],i)=>{if(i%ev)return;const m=C.p.length/3,c=[0,1,2].map(j=>(this.p[o*3+j]+this.p[(o+s*2)*3+j])/2);for(const e of[0,s])for(const q of[0,1]){const w=o+e*2+q;for(let j=0;j<3;j++)C.p.push(c[j]+(this.p[w*3+j]-c[j])*z);C.n.push(...this.n.slice(w*3,w*3+3));C.u.push(q,e/s);C.x.push(...this.x.slice(w*3,w*3+3))}C.i.push(m,m+1,m+2,m+2,m+1,m+3)});return C.geo()}
 /* base point b, grow direction d, sideways r, soft normal n */
 add(b,d,r,L,W,cell,n,fl,ao,seg=2,droop=0,flex0=.15){const o=this.p.length/3,fl2=cell;this.k.push([o,seg]);this.c.push(b.x,b.y,b.z,d.x*L,d.y*L,d.z*L,r.x*W,r.y*W,r.z*W,cell,droop*L,fl,ao,n.x,n.y,n.z,flex0);for(let i=0;i<=seg;i++){const f=i/seg,y=b.y+d.y*L*f-droop*f*f*L;for(const k of[-.5,.5]){this.p.push(b.x+d.x*L*f+r.x*W*k,y+r.y*W*k,b.z+d.z*L*f+r.z*W*k);this.n.push(n.x,n.y,n.z);this.u.push(k+.5,f);this.x.push(fl2,fl*(flex0+f),ao)}if(i<seg){const a=o+i*2;this.i.push(a,a+1,a+2,a+2,a+1,a+3)}}}
 /* the same card with a raised midrib: folded, rippled at the edges, twisting toward the tip */
 fold(b,d,r,L,W,cell,n,fl,ao,seg=6,droop=0,flex0=.05,V=.3,rip=.03,tw=.3){const o=this.p.length/3,up=v().crossVectors(d,r).normalize();if(up.y<0)up.negate();this.k.push([o,seg*1.5]);for(let i=0;i<=seg;i++){const f=i/seg,y=b.y+d.y*L*f-droop*f*f*L,a=tw*f*f,c=Math.cos(a),q=Math.sin(a);for(const k of[-.5,0,.5]){const e=Math.abs(k)*2,h=W*.5*V*e*(.35+.65*f)+rip*L*e*Math.sin(f*11+k*5+tw*40),x=W*k*(1-V*V*.4*e);const px=x*c-h*q,pu=x*q+h*c;this.p.push(b.x+d.x*L*f+r.x*px+up.x*pu,y+r.y*px+up.y*pu,b.z+d.z*L*f+r.z*px+up.z*pu);this.n.push(n.x,n.y,n.z);this.u.push(k+.5,f);this.x.push(cell,fl*(flex0+f),ao)}if(i<seg)for(const j of[0,1]){const m=o+i*3+j;this.i.push(m,m+1,m+3,m+3,m+1,m+4)}}}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('x',new THREE.Float32BufferAttribute(this.x,3));g.setIndex(this.i);const c=this.c;for(let i=9;i<c.length;i+=17)if(!(c[i]<5||c[i]==14)){g.userData.k=null;return g}g.userData.k=c.length?Float32Array.from(c):null;return g}}
class Tube{constructor(){this.p=[];this.n=[];this.u=[];this.i=[]}
 add(P,R,sg,flare=0,seed=0){const o=this.p.length/3,m=P.length;let l=0,x=v(1,0,0);const rep=Math.max(1,Math.round(R[0]*4));for(let i=0;i<m;i++){const d=P[Math.min(i+1,m-1)].clone().sub(P[Math.max(i-1,0)]).normalize();x.addScaledVector(d,-x.dot(d)).normalize();const z=v().crossVectors(d,x);if(i)l+=P[i].distanceTo(P[i-1]);for(let k=0;k<=sg;k++){const a=k/sg*TAU,f=flare*Math.exp(-l*1.5),r=R[i]*(1+f*(.6+.9*Math.pow(.5+.5*Math.sin(a*5+seed),2))+.1*Math.sin(a*3+l*1.3+seed)),q=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a));this.p.push(P[i].x+q.x*r,P[i].y+q.y*r,P[i].z+q.z*r);this.n.push(q.x,q.y,q.z);this.u.push(k/sg*rep,l*.45)}}
  for(let i=0;i<m-1;i++)for(let k=0;k<sg;k++){const a=o+i*(sg+1)+k,b=a+sg+1;this.i.push(a,a+1,b,b,a+1,b+1)}}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setIndex(this.i);return g}}
/* grow a tree: trunk, limbs, twigs, then leaf branches on the twigs */
const tree=(o)=>{const r=rng(o.seed),B=new Tube(),B2=new Tube(),C=new Card(),rd=()=>v(r()*2-1,r()*2-1,r()*2-1),tips=[];
 const limb=(p,d,L,R0,lv)=>{const n=lv==0?12:lv==1?7:4,P=[p.clone()],R=[R0];d=d.clone().normalize();for(let i=1;i<=n;i++){d.addScaledVector(rd(),(lv?.2:o.wig??.13)).add(v(lv==0?(o.lean||0)*.12*(1-i/n*.6):0,lv?(o.lift??.07):.05,0)).normalize();P.push(P[i-1].clone().addScaledVector(d,L/n));R.push(R0*(1-(lv==0?.62:.8)*i/n))}
  B.add(P,R,lv==0?14:lv==1?7:4,lv==0?(o.flare??1):0,o.seed);if(lv<2)B2.add(P.filter((_,i)=>i%2==0||i==n),R.filter((_,i)=>i%2==0||i==n),lv==0?7:3,0,o.seed);
  if(lv==0){const k=o.limbs;for(let i=0;i<k;i++){const f=lerp(o.from,1,(i+.3*r())/k),j=Math.min(n-1,Math.floor(f*n)),q=P[j].clone().lerp(P[j+1],f*n-j),a=i*2.4+r()*.8,up=lerp(.25,.95,f);limb(q,v(Math.cos(a)+(o.lean||0)*.5,up,Math.sin(a)),o.reach*(1.15-.55*f)*(.8+.4*r()),R[j]*.5,1)}}
  else if(lv==1){const k=o.twigs;for(let i=0;i<k;i++){const f=.3+.7*(i+r()*.5)/k,j=Math.min(n-1,Math.floor(f*n)),q=P[j].clone().lerp(P[Math.min(n,j+1)],clamp(f*n-j));limb(q,d.clone().multiplyScalar(.6).add(rd().multiplyScalar(.9)).add(v(0,.15,0)),L*(.55-.25*f)*(.7+.6*r()),Math.max(.012,R[j]*.45),2)}}
  else for(let i=1;i<=n;i++)tips.push([P[i],d.clone()])};
 limb(v(0,-.4,0),v(o.lean0||0,1,0),o.H,o.R,0);
 const c=v();let mx=0,lo=99,hi=0;for(const q of tips)c.add(q[0]);c.multiplyScalar(1/tips.length);for(const q of tips){mx=Math.max(mx,q[0].distanceTo(c));lo=Math.min(lo,q[0].y);hi=Math.max(hi,q[0].y)}
 const N=o.cards;for(let i=0;i<N;i++){const q=tips[r()*tips.length|0],out=q[0].clone().sub(c),e=out.length()/mx;out.normalize();const d=out.clone().multiplyScalar(.6).add(q[1].clone().multiplyScalar(.4)).add(rd().multiplyScalar(.75)).normalize(),s=v().crossVectors(d,rd()).normalize(),n=out.clone().multiplyScalar(.8).add(v(0,.45,0)).addScaledVector(rd(),.25).normalize(),z=o.size*(.7+.6*r()),b=q[0].clone().addScaledVector(rd(),z*.25).addScaledVector(d,-z*.35),ce=o.cell[r()*o.cell.length|0];C.add(b,d,s,z,z,ce,n,.8,clamp(.28+.75*Math.pow(e,1.2)+.2*(b.y-lo)/(hi-lo),.25,1),o.seg||2,.16)}
 /* hanging strands */
 for(let i=0;i<(o.hang||0);i++){const q=tips[r()*tips.length|0];if(q[0].y<o.hy)continue;const a=r()*TAU,L=Math.min(q[0].y-(o.hmin??1),o.hl*(.6+.6*r())),W=o.hw*(.7+.5*r());for(let k=0;k<2;k++)C.add(q[0],v((r()-.5)*.1,-1,(r()-.5)*.1).normalize(),v(Math.cos(a+k*1.6),0,Math.sin(a+k*1.6)),L,W,o.hc,v(Math.cos(a)*.6,.5,Math.sin(a)*.6),1.5,.55+.4*r(),4,0,0)}
 /* ivy climbing the trunk */
 const T=B.p;for(let i=0;i<(o.ivy||0);i++){const j=(14+1)*(r()*r()*9|0)+(r()*15|0),b=v(T[j*3],T[j*3+1],T[j*3+2]),n=v(B.n[j*3],B.n[j*3+1],B.n[j*3+2]),s=v().crossVectors(n,v(0,1,0)).normalize();if(b.y>o.H*.7)continue;const z=.8+r()*.9;C.add(b.clone().addScaledVector(n,.05).add(v(0,-.2+r()*.7,0)),v(n.x*.12+(r()-.5)*.5,1,n.z*.12+(r()-.5)*.5).normalize(),s.addScaledVector(n,(r()-.5)*.7).normalize(),z,z*.8,r()<.75?4:2,n.clone().add(v(0,.3,0)).normalize(),.12,.75,2)}
 return{bark:B.geo(),leaf:C.geo(),pts:C.k.map(([o,s])=>[0,1,2].map(j=>(C.p[(o+s*2)*3+j]+C.p[(o+s*2+1)*3+j])/2)),barkL:B2.geo(),leafL:C.low(4,1.95)}};
const shrub=(seed,cells,n,h)=>{const r=rng(seed),C=new Card();for(let i=0;i<n;i++){const a=i*2.4+r(),e=Math.sqrt((i+.5)/n),y=(1-e*e)*h*.75,d=v(Math.cos(a)*e*1.1,1.05-e*.55,Math.sin(a)*e*1.1).normalize(),s=v(-Math.sin(a),(r()-.5)*.8,Math.cos(a)).normalize(),z=.75+r()*.45,b=v(Math.cos(a)*e*.45,y*.75-.05,Math.sin(a)*e*.45);C.add(b,d,s,z,z,cells[i%cells.length],v(d.x*.8,d.y+.25,d.z*.8).normalize(),.5,clamp(.35+e*.35+y*.5,0,1),2,.12)}return{g:C.geo(),l:C.low(2,1.4)}};
const tuft=(n,lean,seg)=>{const C=new Card();for(let i=0;i<n;i++){const a=i/n*Math.PI+.3,s=i%2?1:-1;C.add(v(-Math.sin(a)*.08*s,-.03,Math.cos(a)*.08*s),v(-Math.sin(a)*lean*s,1,Math.cos(a)*lean*s).normalize(),v(Math.cos(a),0,Math.sin(a)),1,1,0,v(-Math.sin(a)*.25*s,1,Math.cos(a)*.25*s).normalize(),.45,.95,seg,.05,0)}return C.geo()};
export const makeFlora=scene=>{const r=rng(3),kinds={},lm=leafMat(),bm=barkMat(),R0=Math.random;const near=[];let cards=0;
 const T={arch:[1,2].map(i=>tree({seed:20+i,H:7.6,R:.36,lean:.9,wig:.3,limbs:9,from:.42,reach:3.4,twigs:5,cards:1150,size:1.15,cell:[0,0,14,1],hang:26,hy:3.6,hl:2.2,hw:.8,hc:4,hmin:1.3,ivy:46})),
  giant:[1,2].map(i=>tree({seed:40+i,H:17,R:.85,lean:.12,wig:.09,limbs:13,from:.34,reach:6.2,twigs:5,cards:1500,size:1.75,cell:[1,1,0],hang:44,hy:6,hl:4.4,hw:1.1,hc:4,hmin:2.5,ivy:230,flare:1.15})),
  willow:[1,2].map(i=>tree({seed:60+i,H:6.6,R:.42,lean:.35,wig:.2,limbs:10,from:.45,reach:3.3,twigs:4,cards:380,size:1,cell:[3,14],hang:430,hy:2.6,hl:3.6,hw:1.15,hc:3,hmin:.35,ivy:24,lift:.12})),
  young:[1,2].map(i=>tree({seed:80+i,H:6.4,R:.1,lean:.1,wig:.13,limbs:11,from:.25,reach:2,twigs:4,cards:520,size:.95,cell:[14,14,0],flare:.4})),
  back:[1,2,3].map(i=>tree({seed:90+i,H:11+i,R:.32,wig:.1,limbs:10,from:.16,reach:4.6,twigs:3,cards:430,size:2.3,cell:i==2?[1,2]:[1,0],flare:.6,seg:1}))};
 /* spruce: tiers of drooping boughs */
 T.pine=[1,2].map(i=>{const q=rng(120+i),B=new Tube(),B2=new Tube(),C=new Card(),H=12,P=[],R=[];for(let k=0;k<=8;k++){P.push(v((q()-.5)*.1,-.4+k/8*(H+.2),(q()-.5)*.1));R.push(.24*(1-k/8*.93))}B.add(P,R,8,.8,i);B2.add([P[0],P[4],P[8]],[R[0],R[4],R[8]],5,0,i);
  for(let y=1.1,j=0;y<H-.1;y+=lerp(.52,.30,y/H),j++){const rr=(2.75*Math.pow(1-y/H,.85)+.16)*(.88+q()*.24),n=Math.max(4,Math.round(4+rr*2.2));for(let k=0;k<n;k++){const a=k/n*TAU+j*1.7+q()*.5,L=rr*(.85+q()*.3),dy=lerp(-.22,.55,y/H);C.add(v(Math.cos(a)*.05,y,Math.sin(a)*.05),v(Math.cos(a),dy,Math.sin(a)).normalize(),v(-Math.sin(a),(q()-.5)*.7,Math.cos(a)).normalize(),L,Math.max(.5,L*.62),3,v(Math.cos(a)*.8,.6,Math.sin(a)*.8).normalize(),.35,.40+.6*q(),2,.20)}}
  C.add(v(0,H-1,0),v(0,1,0),v(1,0,0),1.2,.5,3,v(0,1,0),.3,1,1);return{bark:B.geo(),leaf:C.geo(),pts:[[0,5,0]],barkL:B2.geo(),leafL:C.low(2,1.35)}});
 /* ---- jungle plants ---- */
 const jm=leafMat({JUN:1}),up=v(0,1,0);
 const crown=(C,q,c,n,L,W,cell,o={})=>{for(let i=0;i<n;i++){const a=i*2.4+q()*.5,f=i/n,el=lerp(o.e0??1.1,o.e1??-.25,f)+q()*.15,d=v(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)),tw=(q()-.5)*(o.tw??.5),s=v(-Math.sin(a),tw,Math.cos(a)).normalize();C[(o.seg??5)>2?'fold':'add'](c.clone().addScaledVector(d,o.r0??.05),d,s,L*(.8+q()*.35),W*(.85+q()*.3),cell,v(d.x*.45,.85,d.z*.45).normalize(),o.fl??.7,.5+.5*(1-f),o.seg??5,(o.dr??.55)*(.8+q()*.5),.05,o.V??.34,o.rip??.006,(q()-.5)*.9)}};
 T.palm=[1,2].map(i=>{const q=rng(200+i),B=new Tube(),B2=new Tube(),C=new Card(),H=6.4+i*1.5,P=[],R=[];let x=0;for(let k=0;k<=12;k++){const f=k/12;x=1.7*f*f;P.push(v(x,-.4+f*H,Math.sin(f*3)*.12));R.push(lerp(.21,.12,f)*(1+.5*Math.exp(-f*9)))}B.add(P,R,10,.3,i);B2.add([P[0],P[6],P[12]],[R[0],R[6],R[12]],5,0,i);const c=P[12];crown(C,q,c,17,3.5,2.5,0,{e0:1.25,e1:-.55,dr:.62});const lo=new Card();crown(lo,rng(200+i),c,11,3.5,2.9,0,{e0:1.25,e1:-.55,dr:.62,seg:2});return{bark:B.geo(),leaf:C.geo(),pts:C.k.map(([o,s])=>[0,1,2].map(j=>C.p[(o+s*2)*3+j])),barkL:B2.geo(),leafL:lo.geo(),jun:1}});
 T.tfern=[1,2].map(i=>{const q=rng(220+i),B=new Tube(),B2=new Tube(),C=new Card(),H=2.1+i*.9,P=[],R=[];for(let k=0;k<=6;k++){const f=k/6;P.push(v(.35*f*f,-.3+f*H,0));R.push(.13*(1-.25*f))}B.add(P,R,8,.4,i);B2.add([P[0],P[6]],[R[0],R[6]],4,0,i);crown(C,q,P[6],18,2.0,1.35,0,{e0:1.15,e1:.05,dr:.62});const lo=new Card();crown(lo,rng(220+i),P[6],11,2,1.7,0,{e0:1.15,e1:.05,dr:.62,seg:2});return{bark:B.geo(),leaf:C.geo(),pts:C.k.map(([o,s])=>[0,1,2].map(j=>C.p[(o+s*2)*3+j])),barkL:B2.geo(),leafL:lo.geo(),jun:1}});
 const JS=[(()=>{const C=new Card(),lo=new Card();crown(C,rng(240),v(0,-.05,0),9,2.5,2.1,1,{e0:1.4,e1:.75,dr:.42,tw:.9,seg:8,V:.42,rip:.016});crown(lo,rng(240),v(0,-.05,0),6,2.5,2.4,1,{e0:1.4,e1:.75,dr:.42,tw:.9,seg:2});return{g:C.geo(),l:lo.geo()}})(),
  (()=>{const mk=(n,s)=>{const q=rng(250),C=new Card();for(let i=0;i<n;i++){const a=i*2.4+q(),e=Math.sqrt((i+.5)/n)*.55;C.add(v(Math.cos(a)*e*.7,-.06,Math.sin(a)*e*.7),v(Math.cos(a)*e*.7,1,Math.sin(a)*e*.7).normalize(),v(-Math.sin(a),0,Math.cos(a)),(1.15+q()*.5)*s,(1.15+q()*.5)*s,2,v(Math.cos(a)*.35,.9,Math.sin(a)*.35).normalize(),.4,.55+e*.8,2,.12,0)}return C.geo()};return{g:mk(11,1),l:mk(5,1.35)}})()];
 const S=[shrub(1,[2],34,1),shrub(2,[14,0],32,1.1),shrub(3,[1,2],34,1)];
 const put=(k,g,m,s,d,y,ry,sx,sy,c,cell=0,gl=null)=>{const ch=Math.floor(((s/LEN%1)+1)%1*NC)%NC,key=k+'|'+ch;(kinds[key]??={g,m,gl,a:[]}).a.push([s,d,y,ry,sx,sy,c,cell])};
 const tint=(q=.12)=>{const a=1+(r()-.5)*2*q,b=(r()-.5)*q*1.2;return[a*(1+b),a,a*(1-b)]};
 const face=(s,d)=>{const p=at(s);return Math.atan2(-(d<0?-1:1)*p.tx,(d<0?-1:1)*-p.tz)*1};
 const plant=(kind,s,d,z,ry)=>{const a=T[kind],i=r()*a.length|0,c=kind=='pine'?tint(.12).map((x,j)=>x*[.50,.66,.78][j]):tint(.14),sy=z*(.9+r()*.25);let y=high(s,d)-.1;
  /* keep the flight path clear of branches */
  if(kind!='back'){const p=at(s),sg=d<0?-1:1,C=Math.cos(ry),Z=Math.sin(ry);let m=99;for(const q of a[i].pts){if(q[1]*sy+y>8.6)continue;const x=(q[0]*C+q[2]*Z)*z,w=(-q[0]*Z+q[2]*C)*z;m=Math.min(m,sg*(d-p.tz*x+p.tx*w))}if(m<2.7){d+=sg*(2.7-m);y=high(s,d)-.1}}put(kind+i+'b',a[i].bark,bm,s,d,y,ry,z,sy,[1,1,1],0,a[i].barkL);put(kind+i+'l',a[i].leaf,a[i].jun?jm:lm,s,d,y,ry,z,sy,c,0,a[i].leafL)};
 /* turn local +x toward the river */
 const toR=(s,d)=>{const p=at(s),sg=d<0?-1:1,x=p.tz*sg,z=-p.tx*sg;return Math.atan2(-z,x)};
 for(const sd of[-1,1]){let s=sd<0?0:4;while(s<LEN-3){const o=open(s+sd*14),w=wid(s,sd),q=r();if(cliffH(s,sd)>1||cliffH(s+6,sd)>3||cliffH(s-6,sd)>3){s+=5;continue}
   if(sd<0&&lake(s)>.35){plant('pine',s,sd*(w+1.8+r()*4),.65+r()*.75,r()*TAU);if(r()<.6)plant('pine',s+r()*2,sd*(w+5+r()*6),.9+r()*.7,r()*TAU);s+=1.7+r()*2.4;continue}
   if(jungle(s)>.10+.75*n2(s*2.7,7)){if(q<.36)plant('giant',s,sd*(w+4.2+r()*2.6),.8+r()*.3,r()*TAU);else if(q<.60)plant('palm',s,sd*(w+1.6+r()*2.4),.8+r()*.4,toR(s,sd)+(r()-.5)*1.4);else if(q<.86)plant('tfern',s,sd*(w+1.0+r()*2),.85+r()*.4,r()*TAU);else plant('arch',s,sd*(w+2.9+r()*1.6),.9+r()*.3,toR(s,sd)+(r()-.5)*.9);s+=2.5+r()*2.1;continue}
   if(q<.34-.2*o)plant('giant',s,sd*(w+4.6+r()*3.5),.85+r()*.35,r()*TAU);
   else if(q<.62)plant('arch',s,sd*(w+2.9+r()*1.6),.85+r()*.35,toR(s,sd)+(r()-.5)*.9);
   else if(q<.80)plant('willow',s,sd*(w+2.6+r()*1.8),.9+r()*.4,toR(s,sd)+(r()-.5));
   else plant('young',s,sd*(w+2.4+r()*2.5),.8+r()*.5,r()*TAU);
   s+=(4.4+r()*4.2)*(1+o*1.5)}
  for(let s=0;s<LEN;s+=2.5){const o=open(s+sd*14),H=cliffH(s+1,sd);if(H>1){const e=wid(s+1,sd)+wallOff(s+1,H-1,sd);if(r()<.75)plant('back',s+1,sd*(e+3+r()*3),.55+r()*.4,r()*TAU);if(r()<.35)plant('young',s+1,sd*(e+2.4+r()*2),.6+r()*.4,r()*TAU);if(r()<.4)plant('back',s+1,sd*(e+8+r()*9),.8+r()*.4,r()*TAU);continue}const lk=lake(s);if(lk>.2){if(r()<.8)plant('pine',s+r()*2,sd*(wid(s,sd)+(sd<0?10:8)+r()*8),.8+r()*.8,r()*TAU);if(sd>0){if(r()<.8)plant('pine',s+r()*2,20+r()*16,.9+r()*.8,r()*TAU);if(r()<.4)plant('back',s,17+r()*18,.8+r()*.5,r()*TAU)}continue}if(r()<.9-.55*o)plant('back',s+r()*2,sd*(wid(s,sd)+11+r()*8),.75+r()*.4,r()*TAU);if(r()<.6)plant('back',s+r()*2,sd*(Math.max(24,wid(s,sd)+8)+r()*14),.9+r()*.55,r()*TAU);if(r()<.28)plant('young',s,sd*(wid(s,sd)+5+r()*8),.7+r()*.7,r()*TAU)}
  for(let s=0;s<LEN;s+=1.15){const w=wid(s,sd);for(const[a,b,k]of[[.7,2.2,.10],[4.2,8,.62],[8,16,.85]])if(r()<k&&cliffH(s+1,sd)<1){let d=sd*(w+a+r()*(b-a));const z=(a<1?.6:1)+r()*1.1;if(jungle(s)>.3+r()*.4){const j=r()<.42?0:1;d+=sd*(a<1&&j==0?1.3:.2);if(a<8){put('js'+j,JS[j].g,jm,s+r(),d,high(s,d)-.06,r()*TAU,.55+z*.36,.55+z*.36,tint(.14),0,JS[j].l);continue}}const i=n2(s*.13+a,sd*4+7)*3|0;const q=S[Math.min(2,i)];put('sh'+i,q.g,lm,s+r(),d,high(s,d)-.06,r()*TAU,z*1.25,z,tint(.18),0,q.l)}}}
 for(const k in kinds)cards+=kinds[k].a.length;
 /* meadow: grass, ferns, wild flowers in drifts */
 const cg=tuft(3,.28,2),cm=leafMat({COVER:'62.'}),jcm=leafMat({COVER:'62.',JUN:1}),fm=leafMat({COVER:'90.'}),pad=(()=>{const C=new Card();C.add(v(0,0,-.5),v(0,0,1),v(1,0,0),1,1,15,v(0,1,0),0,1,1);return C.geo()})();
 const W={5:1.35,6:.95,7:1.25,8:1.05,9:1.15,10:1.05,11:1.1,12:1.55,13:1.25};
 for(const sd of[-1,1])for(let s=0;s<LEN;s+=.115){const w=wid(s,sd),u=r(),e=.12+(u<.62?r()*4.2:u<.9?3.5+r()*5:8+r()*9),d=sd*(w+e),HH=cliffH(s,sd),o=open(s+sd*14),p=at(s,d),f=n2(p.x*.16+40,p.z*.16),h=n2(p.x*.11,p.z*.11+70),m=n2(p.x*.4,p.z*.4+20);let c=6;const q=r();if(jungle(s)>r()*.8+.1){const y=high(s,d)-.03;if(e<9){if(r()<.42)continue;const u2=r();if(u2<.075&&e>.4){const z=1.0+r()*.55;put('jcov',cg,jcm,s,d,y,r()*TAU,z,z,tint(.14),3);continue}c=u2<.62?5:u2<.9?13:7;const z=W[c]*(.9+r()*.6);put('cov',cg,cm,s,d,y,r()*TAU,z,z,tint(.18),c)}continue}if(HH>1.5&&e>.95)continue;
   const fl=.34+.40*o+(e<4.6?.16:-.10);if(m>.30&&q<fl){const g=f+(r()-.5)*.22;c=g<.36?10:g<.5?8:g<.62?9:g<.72?11:h>.5?12:8}else if(q<fl+.13+(1-o)*.16)c=e<1.6&&r()<.5?13:5;else if(q<fl+.32)c=7;
   const z=W[c]*(.75+r()*.55);put('cov',cg,cm,s,d,high(s,d)-.03,r()*TAU,z,z*(c==6?1.15:1),tint(.16),c)}
 /* hanging gardens: plants rooted on the ledges and in the cracks of the cliffs */
 const vine=(()=>{const q=rng(77),C=new Card();for(let i=0;i<11;i++){const a=(q()-.5)*1.3,row=i%3,x=(q()-.5)*(1.15-row*.32),L=[.62,.55,.5][row]*(.8+q()*.5),y=.12-row*.36-q()*.12;C.add(v(x,y,.10+q()*.18),v((q()-.5)*.5,-1,.10+q()*.15).normalize(),v(Math.cos(a),(q()-.5)*.3,Math.sin(a)).normalize(),L,L*(row==2?.75:.95),[2,1,3,2,0,3,1,2,3,2,1][i],v(a*.4,.5,.85).normalize(),.6,.75+.25*q(),3,0,0)}return{g:C.geo(),l:C.low(2,1.4)}})();
 for(const sd of[-1,1])for(let s=.145*LEN;s<.502*LEN;s+=.062){const H=cliffH(s,sd);if(H<3)continue;const y=.5+Math.pow(r(),1.15)*(H-1.2),o1=wallOff(s,y,sd),o2=wallOff(s,y+.55,sd),led=o2-o1,p=at(s),ry=Math.atan2(p.tz*sd,-p.tx*sd),D=sd*(wid(s,sd)+o1),far=y>12;const g=n2(s*.12+sd*8,y*.16);
  if(led>.42){const q=r();if(q<.34){const k=S[r()*3|0];put('ws'+(k==S[0]?0:k==S[1]?1:2),k.g,lm,s,D+sd*.15,y-.05,r()*TAU,(.6+r()*.8)*(far?1.5:1),(.55+r()*.6)*(far?1.4:1),tint(.18),0,k.l)}
   else if(!far||r()<.5){const c=q<.52?5:g<.38?10:g<.5?9:g<.6?12:q<.75?13:11,z=W[c]*(.7+r()*.5)*(far?1.5:1);put('cov',cg,fm,s,D+sd*.2,y+.05,r()*TAU,z,z,tint(.16),c)}}
  if(led<.2&&g>.40&&r()<.34){const z=(1.1+r()*1.6)*(far?1.35:1);put('vine',vine.g,lm,s,D-sd*.12,y,ry,z*1.1,z*1.5,tint(.16),0,vine.l)}
  else if(led<.35&&r()<.05){const z=.5+r()*.5;put('ws1',S[1].g,lm,s,D,y,r()*TAU,z,z,tint(.2),0,S[1].l)}}
 /* lianas slung over the river, roots hanging beside it, and a fallen giant bridging the banks */
 {const q=rng(300),B=new Tube(),C=new Card(),W3=(s,d,y)=>{const p=at(s,d);return v(p.x,y,p.z)},g=LEN/Math.round(LEN/14),leafy=(P,k,z)=>{for(let i=0;i<k;i++){const j=q()*(P.length-1)|0,b=P[j].clone().lerp(P[j+1],q()),a=q()*TAU;C.add(b,v(Math.cos(a)*.35,-1,Math.sin(a)*.35).normalize(),v(-Math.sin(a),0,Math.cos(a)),z*(.6+q()*.8),z*.7,q()<.7?4:2,v(Math.cos(a)*.5,.7,Math.sin(a)*.5).normalize(),.8,.55+.4*q(),2,0)}};
  for(let s=.026*LEN;s<.155*LEN;s+=2.7){if(q()>.15+jungle(s)*1.1)continue;const s2=s+(q()-.5)*7,a=-7.5-q()*2,b=7.5+q()*2,y0=11+q()*4,y1=11+q()*4,sag=Math.max(9.3,Math.min(y0,y1)-1-q()*2.6),P=[],R=[],n=18,rr=.025+q()*q()*.075;for(let i=0;i<=n;i++){const f=i/n,m=4*f*(1-f);P.push(W3(lerp(s,s2,f),lerp(a,b,f),lerp(y0,y1,f)*(1-m)+sag*m+.08*Math.sin(f*17+s)));R.push(rr)}B.add(P,R,5,0,s);leafy(P,10,.8);
   for(let k=0;k<2;k++){const sd=q()<.5?-1:1,d=sd*(2.9+q()*3.4),yb=.5+q()*q()*5,Q=[],R2=[],r2=.012+q()*.022,ph=q()*6;for(let i=0;i<=9;i++){const f=i/9;Q.push(W3(s+q()*.06+.22*Math.sin(f*4+ph),d+.18*Math.sin(f*5+ph*2)*(1-f*.4),lerp(11.5,yb,f)));R2.push(r2)}B.add(Q,R2,4,0,s);if(q()<.55)leafy(Q,5,.55)}}
  for(const z of[.086,.127]){const s=(Math.floor(z*LEN/g)+.5)*g,P=[],R=[];for(let i=0;i<=16;i++){const f=i/16;P.push(W3(s+lerp(-2.2,2.2,f),lerp(-12,12,f),lerp(9.2,12.6,f)+.25*Math.sin(f*6)));R.push(lerp(.85,.5,f))}B.add(P,R,16,0,z);leafy(P,70,1.05);for(let i=0;i<34;i++){const f=.15+q()*.7,b=P[0].clone().lerp(P[16],f);b.y+=.45+.2*Math.sin(f*6);const a=q()*TAU,L=.7+q()*.5;C.add(b,v(Math.cos(a)*.6,.8,Math.sin(a)*.6).normalize(),v(-Math.sin(a),0,Math.cos(a)),L,L,5,v(0,1,0),.3,.9,2,.3)}}
  const o=new THREE.Mesh(B.geo(),bm);o.name='trunk';scene.add(o);const l=new THREE.Mesh(C.geo(),lm);l.name='leaf';scene.add(l);const kk=C.c;for(let i=0;i<kk.length;i+=17)if(kk[i+9]<5)near.push({x:kk[i],y:0,z:kk[i+2],r:1.5,ry:0,sx:1,sy:1,c:[1,1,1],k:Float32Array.from(kk.slice(i,i+17)).map((x,j)=>j==0||j==2?0:x)})}
 for(let s=0;s<LEN;s+=1.3){const sd=r()<.5?-1:1,k=n2(s*.05,sd*9+3);if(k>.55&&rapids(s)<.02){const d=sd*(wid(s,sd)-.7-r()*1.7);put('pad',pad,fm,s,d,.014+r()*.012,r()*TAU,.9+r()*.8,1,tint(.12),15)}}
 const X=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=v(0,1,0),share=g=>{const q=new THREE.BufferGeometry();for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(g.index);return q},lods=[];let tot=0;for(const k in kinds){const{g,m,a,gl}=kinds[k],K=m===lm&&g.userData.k,kr=K?(()=>{let r=0;for(let i=0;i<K.length;i+=17)r=Math.max(r,Math.hypot(K[i],K[i+2])+1);return r})():0,G2=share(g),o=new THREE.InstancedMesh(G2,m,a.length),ic=new Float32Array(a.length*4);a.forEach((q,i)=>{const p=at(q[0],q[1],q[2]);X.compose(v(p.x,q[2],p.z),Q.setFromAxisAngle(Y,q[3]),v(q[4],q[5],q[4]));o.setMatrixAt(i,X);ic.set([...q[6],q[7]],i*4);if(K&&!/^back|^pine/.test(k))near.push({x:p.x,y:q[2],z:p.z,ry:q[3],sx:q[4],sy:q[5],c:q[6],k:K,r:kr*q[4]})});G2.setAttribute('ic',new THREE.InstancedBufferAttribute(ic,4));o.computeBoundingSphere();o.name=/^cov|^pad|^jcov/.test(k)?'cover':/^back/.test(k)?'back':/b\|/.test(k)?'trunk':/^sh|^ws|^vine|^js/.test(k)?'shrub':'leaf';scene.add(o);tot+=a.length*g.index.count/3;const L={o,c:o.boundingSphere.center,r:o.boundingSphere.radius,far:o.name=='cover'?(/^pad/.test(k)?95:62):o.name=='shrub'?130:1e9};if(gl){const f=share(gl),q=new THREE.InstancedMesh(f,m,a.length);q.instanceMatrix=o.instanceMatrix;f.setAttribute('ic',G2.attributes.ic);q.boundingSphere=o.boundingSphere;q.name=o.name;q.userData.low=1;scene.add(q);L.q=q}lods.push(L)}
 return{tris:tot,cards,lods,near}};
