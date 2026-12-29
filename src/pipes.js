import {THREE,TAU,lerp,clamp,rng,LEN,at,wid,lake,G,mat,TX,TRI} from './lib.js';
const V3=THREE.Vector3,RAD=.78,LIP=.94;export const PIPE={RAD,LIP,GAP:3.05,SP:14};
export const pipeAt=[];{const n=Math.round(LEN/PIPE.SP);for(let i=0;i<n;i++)pipeAt.push(i*LEN/n)}
/* sweep a round section along rings {c centre, a axis, r radius, nr/na normal, l length} */
const sweep=(rings,side)=>{const p=[],n=[],u=[],ix=[],S=44,x=new V3(),z=new V3(),ref=side.clone();for(const q of rings){x.copy(ref).addScaledVector(q.a,-ref.dot(q.a)).normalize();z.crossVectors(q.a,x);for(let k=0;k<=S;k++){const c=Math.cos(k/S*TAU),s=Math.sin(k/S*TAU),X=x.x*c+z.x*s,Y=x.y*c+z.y*s,Z=x.z*c+z.z*s;p.push(q.c.x+X*q.r,q.c.y+Y*q.r,q.c.z+Z*q.r);const l=Math.hypot(q.nr,q.na)||1;n.push((X*q.nr+q.a.x*q.na)/l,(Y*q.nr+q.a.y*q.na)/l,(Z*q.nr+q.a.z*q.na)/l);u.push(k/S,q.l)}}
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<S;k++){const a=i*(S+1)+k,b=a+S+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
/* profile seen from the open end (l=0), running away along the pipe: bore, rounded rim, lip, shaft with collars */
const profile=(len)=>{const o=[],I=RAD-.10,b=.045,add=(l,r,nr,na)=>o.push([l,r,nr,na]);add(2.6,I,-1,0);add(b,I,-1,0);for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;add(b-b*Math.sin(a),I+b-b*Math.cos(a),-Math.cos(a),-Math.sin(a))}for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;add(b-b*Math.cos(a),LIP-b+b*Math.sin(a),Math.sin(a),-Math.cos(a))}
 const lip=(l0,l1,R)=>{for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;add(l1-b+b*Math.sin(a),R-b+b*Math.cos(a),Math.cos(a),Math.sin(a))}add(l1,RAD+.03,0,1);for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;add(l1+.03*Math.sin(a),RAD+.03-.03*Math.sin(a),Math.sin(a),Math.cos(a))}};lip(0,.56,LIP);
 for(let c=3.3;c<len-.6;c+=3.3){add(c-.03,RAD,1,0);for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;add(c+.03-.03*Math.cos(a)-.03,RAD+.045*Math.sin(a),Math.sin(a)+.2,-Math.cos(a))}add(c+.2,RAD+.045,1,0);for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;add(c+.2+.03*Math.sin(a),RAD+.045*Math.cos(a),Math.cos(a)+.2,Math.sin(a))}add(c+.26,RAD,1,0)}add(len,RAD,1,0);return o};
export const makePipes=(scene,seed,probes)=>{const r=rng(seed),L=[],ms=probes.map(q=>mat({u:{tE:q.tex,tR:TX.rock,tRn:TX.rockn,tM:TX.moss},fs:'uniform samplerCube tE;uniform sampler2D tR,tRn,tM;'+TRI,fm:/*glsl*/`
 #ifndef DEPTH
 if(dot(n,V)<0.)n=-n;vec3 w=triW(n);vec4 g=tri(tRn,P*.5,w);float gr=vn(vec2(vU.x*40.,vU.y*.7))*.6+vn(vec2(vU.x*140.,vU.y*1.6))*.4,sp=vn(P.xz*7.+P.y*9.);
 vec3 al=vec3(.006,.185,.016);al=mix(al,vec3(.012,.245,.024),smoothstep(.3,.8,gr));float dirt=smoothstep(.52,.95,gr+.35*smoothstep(1.4,-.2,P.y));al=mix(al,vec3(.05,.11,.025),dirt*.55);
 float ms=smoothstep(.72,1.,vn(P.xz*2.3+P.y*1.7)*.75+.55*smoothstep(1.,-.1,P.y)+.12*n.y+(sp-.5)*.3);
 float ro=mix(.10,.30,gr*.6+sp*.4)+dirt*.18+ms*.5;vec3 nn=normalize(n+(g.rgb-.5).xyz*vec3(.035)*(1.+dirt*2.)+ms*(tri(tRn,P*1.7,w).rgb-.5)*.7);
 vec3 R=reflect(-V,nn);float F=.05+.95*pow(1.-max(dot(nn,V),0.),5.);vec3 e=textureLod(tE,R,ro*7.).rgb;
 /* the bird shows up in the shiny paint */
 vec3 o=bird-P;float b=dot(o,R);if(b>0.){float d=length(o-R*b);vec3 a1=normalize(wR-wL+1e-4);vec3 q=o-R*b;float dw=length(q-a1*clamp(dot(q,a1),-.55,.55));float k=max(smoothstep(.40+ro*.3,.30-ro*.2,d),smoothstep(.17+ro*.2,.08,dw)*.8);e=mix(e,vec3(1.35,.80,.05),k);}
 float in1=vU.y<2.61&&dot(normalize(P-vec3(P.x,P.y,P.z)),n)<-9.?0.:1.;al=mix(al,texture(tM,P.xz*.9+P.y*.5).rgb*vec3(.9,1.3,.6),ms);
 float s=sunSh(P+n*.03,gl_FragCoord.xy);col=al*(sunC*s*max(dot(nn,sunD),0.)+amb(nn,P,1.)*.85)+e*F*(1.-ms)*(1.-ro*.6)*1.7+sunC*s*(ggx(nn,V,max(ro,.13))*.055+ggx(nn,V,.45)*.012)*(1.-ms);
 float wet=1.-smoothstep(.0,.2,P.y);col*=mix(1.,.6,wet);
 #endif`}));let y=3.2;
 pipeAt.forEach((s,i)=>{const first=i<0;y=clamp(y+(r()-.5)*4.6,2.35,5.7);if(r()<.12)y=lerp(2.4,5.6,r());const p=at(s),yb=y-PIPE.GAP/2,yt=y+PIPE.GAP/2,side=new V3(-p.tz,0,p.tx),fw=new V3(p.tx,0,p.tz);const m=ms[probes.reduce((a,q,j)=>q.p.distanceTo(new V3(p.x,3,p.z))<probes[a].p.distanceTo(new V3(p.x,3,p.z))?j:a,0)];
  const up=new V3(0,1,0),dn=new V3(0,-1,0),mk=(rings,ref)=>{const o=new THREE.Mesh(sweep(rings,ref),m);o.name='pipe';scene.add(o)};
  mk(profile(yb+2.2).map(q=>({c:new V3(p.x,yb-q[0],p.z),a:dn,r:q[1],nr:q[2],na:q[3],l:q[0]})),fw);
  /* the upper pipe comes out of the forest through an elbow, or drops straight down */
  const bend=r()<.68,H=bend?2.6+r()*2.4:26,lk=lake(s)>.02,sg=lk?(r(),1):r()<.5?-1:1,A=side.clone().multiplyScalar(sg).addScaledVector(fw,(r()-.5)*.7).setY(.05+r()*.12).normalize(),top=profile(H).map(q=>({c:new V3(p.x,yt+q[0],p.z),a:up,r:q[1],nr:q[2],na:q[3],l:q[0]}));
  if(bend){const RB=1.45,c0=new V3(p.x,yt+H,p.z),Ah=A.clone().setY(0).normalize();let c=c0,a=up;for(let k=1;k<=12;k++){const t=k/12*Math.PI/2;c=c0.clone().addScaledVector(up,Math.sin(t)*RB).addScaledVector(Ah,(1-Math.cos(t))*RB);a=up.clone().multiplyScalar(Math.cos(t)).addScaledVector(Ah,Math.sin(t));top.push({c,a,r:RAD,nr:1,na:0,l:H+t*RB})}
   for(const[d,R]of[[.02,RAD+.05],[.24,RAD+.05],[.26,RAD],[4.5,RAD],[4.52,RAD+.05],[4.74,RAD+.05],[4.76,RAD],[17,RAD]])top.push({c:c.clone().addScaledVector(Ah,d),a:Ah,r:R,nr:1,na:0,l:H+3+d})}
  mk(top,fw);L.push({s,y})});return L};
