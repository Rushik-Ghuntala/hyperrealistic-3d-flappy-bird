import {THREE,rng,ss,lerp,LEN,at,wid,rapids,mat} from './lib.js';
import {pipeAt} from './pipes.js';
/* boulders standing in the fast water, never in the flight path: s, d, size */
export const BOULD=(()=>{const r=rng(91),L=[],g=LEN/pipeAt.length;for(let s=.578*LEN;s<.722*LEN;s+=1.55){const k=rapids(s);if(r()>k*.95)continue;const sd=r()<.5?-1:1,w=wid(s,sd),d=1.95+r()*(w-1.7),z=(.38+r()*r()*.95)*(d>3?1.25:.85);const dp=Math.abs(((s/g+.5)%1+1)%1-.5)*g;if(dp<2&&d<2.6)continue;L.push({s,d:sd*d,z,y:-.12+r()*.12})}return L})();
/* how white the water is: churn everywhere, thick foam below each boulder */
export const white=(s,d)=>{const k=rapids(s);if(k<.02)return 0;let f=.36*k;for(const b of BOULD){const a=s-b.s;if(a<-2||a>8)continue;const l=Math.abs(d-b.d)-b.z*.7;f=Math.max(f,k*1.1*(1-ss(0,.5+Math.max(0,a)*.16,l))*(a<0?ss(-1.4,-.5,a):1-ss(2.5,8,a)))}return f};
/* raised, breaking water over the flat river */
export const makeWaves=scene=>{const s0=.572*LEN,s1=.728*LEN,ds=.24,ND=46,P=[],A=[],Uv=[],ix=[],n=Math.round((s1-s0)/ds);for(let i=0;i<=n;i++){const s=lerp(s0,s1,i/n),k=rapids(s),L=-wid(s,-1),R=wid(s,1);for(let j=0;j<=ND;j++){const d=lerp(L,R,j/ND),p=at(s,d);let up=0;for(const b of BOULD){const a=s-b.s,q=Math.abs(d-b.d)/b.z;if(a<-3||a>5||q>2.5)continue;up+=b.z*(.34*Math.exp(-(((a+b.z*.95)/(b.z*.55))**2)-q*q*.9)-.26*Math.exp(-(((a-b.z*1.2)/(b.z*.8))**2)-q*q*1.4)+.22*Math.exp(-(((a-b.z*2.6)/(b.z*.9))**2)-q*q*.8))}
  P.push(p.x,0,p.z);A.push(k*ss(0,1.3,Math.min(d-L,R-d)),up*k,white(s,d),0);Uv.push(s-s0,d)}}
 for(let i=0;i<n;i++)for(let j=0;j<ND;j++){const a=i*(ND+1)+j,b=a+ND+1;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_,i)=>i%3==1?1:0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setAttribute('wa',new THREE.Float32BufferAttribute(A,4));g.setIndex(ix);
 const H=/*glsl*/`float hw(vec2 u,vec4 a){float q=vn(u*vec2(.45,.6))*5.;float st=sin(u.x*1.75+q+u.y*.4+sin(t*1.3+u.x*.3)*.5);float h=st*.13+(vn(vec2(u.x*.95-t*2.2,u.y*1.3))-.5)*.42+(vn(vec2(u.x*2.3-t*4.6,u.y*2.6+4.))-.5)*.20;return a.x*(h-.02+a.z*.07)+a.y*a.x*(1.+.25*sin(t*5.+u.x*3.));}`;
 const o=new THREE.Mesh(g,mat({a2c:true,vs:'attribute vec4 wa;varying vec4 vA;varying vec2 vS;'+H,vm:'vA=wa;vS=uv;float hh=hw(uv,wa);vA.w=hh;p.y=hh;W=vec4(p,1.);',fs:'varying vec4 vA;varying vec2 vS;'+H,fm:/*glsl*/`
 #ifndef DEPTH
 if(P.y<.004)discard;vec3 X=dFdx(P),Y=dFdy(P);n=normalize(cross(X,Y));if(n.y<0.)n=-n;float dc=distance(P,cam);
 vec2 e=vec2(.05,0.);vec2 u=vS;float f1=vn(vec2(u.x*3.2-t*7.,u.y*7.)),f3=vn(vec2(u.x*1.2-t*2.4,u.y*2.6+9.));
 float d1=0.,d2=0.;if(dc<24.){d1=vn(vec2(u.x*5.-t*9.+.2,u.y*9.))-vn(vec2(u.x*5.-t*9.-.2,u.y*9.));d2=vn(vec2(u.x*5.-t*9.,u.y*9.+.2))-vn(vec2(u.x*5.-t*9.,u.y*9.-.2));}n=normalize(mix(vec3(0.,1.,0.),n,.75)+vec3(d1,0.,d2)*.9*exp(-dc*.05));
 vec2 wr=vec2(f3-.5,f1-.5);float l1=1.-abs(vn(vec2(u.x*2.1-t*4.4,u.y*5.5)+wr*1.4)*2.-1.),l2=1.-abs(vn(vec2(u.x*5.5-t*11.,u.y*14.)+wr*2.)*2.-1.),l3=.5;if(dc<30.)l3=mix(.5,1.-abs(vn(vec2(u.x*14.-t*28.,u.y*36.)+wr*3.)*2.-1.),exp(-dc*.07));
 float am=clamp(vA.z*.46+vA.w*.75,0.,.60),la=l1*.34+l2*.36+l3*.30;float w=smoothstep(1.-am-.04,1.-am+.24,la)*(.5+.5*l3);
 float s=sunSh(P+vec3(0.,.1,0.),gl_FragCoord.xy),sv=skyVis(P+vec3(0.,.3,0.));vec3 R=reflect(-V,n);float F=.03+.97*pow(1.-max(dot(n,V),0.),5.);
 vec3 wa=vec3(.012,.235,.225)*(skyC*sv*.95+sunC*(.10+.26*s))*(.62+vA.w*1.9);col=mix(wa,mix(gndC*.25,skyC*.9,smoothstep(-.1,.7,R.y))*sv,min(F,.7))+sunC*s*ggx(n,V,.2)*.02;
 vec3 fo=vec3(.84,.91,.93)*(sunC*s*(.10+.17*max(dot(n,sunD),0.))+skyC*sv*.62)*(.55+.35*l2+.25*l3);col=mix(col,fo,w);A=smoothstep(.004,.05,P.y);
 #endif`}));o.name='bird';o.frustumCulled=false;scene.add(o);return o};
/* spray over the rapids and thin morning mist on the lake: s, d, height, size, strength */
export const spray=()=>{const r=rng(8),L=[];for(const b of BOULD)for(let i=0;i<2;i++)L.push([b.s+.4+r()*1.4,b.d,r()*.35,.55+r()*.5+b.z*.35,.42]);for(let s=.755*LEN;s<.935*LEN;s+=2.6)L.push([s,-(9+r()*24),.2+r()*.5,3.4+r()*2.6,.30]);for(let s=.045*LEN;s<.15*LEN;s+=2.2)L.push([s,(r()<.5?-1:1)*(3+r()*5),.3+r()*1.6,2.2+r()*2,.34]);return L};
