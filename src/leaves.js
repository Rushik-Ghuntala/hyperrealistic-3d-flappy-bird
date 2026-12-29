/* Real leaves. Close to the camera every branch picture is swapped, twig for twig, for the leaves it was
   rendered from: folded, curved pieces of geometry hanging on real stems. Further off the pictures take over. */
import {THREE,G,mat,clamp} from './lib.js';
import TW from './twigs.json';
const b64=(s,T)=>{const a=atob(s),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return new T(u.buffer)};
const NEAR=4.2,CAP=[620,1500];export const RMAX=8.2;
/* q: position in the twig's own frame, lf: across, along, random, kind (0 leaf, 1 stem) */
const twig=(c,fine)=>{const D=TW[c],P=b64(D.p,Int16Array),K=b64(D.c,Uint8Array),p=[],l=[],k=[],ix=[];const V=(x,y,z,a,b,r,t,cr,cg,cb)=>{p.push(x,y,z);l.push(a,b,r,t);k.push(cr,cg,cb);return p.length/3-1};
 for(let i=0;i<D.n;i++){const r=((i*.61803)%1),g=j=>[P[(i*8+j)*3]/16e3,P[(i*8+j)*3+1]/16e3,P[(i*8+j)*3+2]/16e3],C=[0,1,2].map(j=>(K[i*3+j]/255)**2),v=(q,a,b)=>V(...q,a,b,r,0,...C);
  if(fine){const a=v(g(0),0,0),m=[1,2,3,4,5,6].map(j=>v(g(j),(j-1)%3-1,j<4?.3:.66)),z=v(g(7),0,1);ix.push(a,m[0],m[1],a,m[1],m[2],m[0],m[3],m[1],m[1],m[3],m[4],m[1],m[4],m[2],m[2],m[4],m[5],m[3],z,m[4],m[4],z,m[5])}
  else{const md=(A,B)=>A.map((x,j)=>x+(B[j]-x)*.4),a=v(g(0),0,0),L=v(md(g(1),g(4)),-1,.45),R=v(md(g(3),g(6)),1,.45),z=v(g(7),0,1);ix.push(a,L,z,a,z,R)}}
 for(const S of D.s){let o=-1;S.forEach(([x,y,z,r],i)=>{if(!fine&&i&&i<S.length-1)return;const n=p.length/3;r=Math.max(r,.0022);for(let j=0;j<3;j++){const a=j*2.094;V(x+Math.cos(a)*r,y,z+Math.sin(a)*r,Math.cos(a),y,.5,1,.10,.065,.035)}if(o>=0)for(let j=0;j<3;j++){const q=(j+1)%3;ix.push(o+j,o+q,n+j,n+j,o+q,n+q)}o=n})}
 return{p,l,k,ix}};
export const makeLeaves=(scene,plants)=>{
 const m=mat({vs:'attribute vec4 lf;attribute vec3 kc;attribute vec4 i0,i1,i2,i3,i4;varying vec4 vL;varying vec4 vK;varying float vH;uniform vec2 band;',u:{band:{value:new THREE.Vector2(0,NEAR)}},
  vm:/*glsl*/`vL=lf;vec3 dv=i1.xyz,rv=i2.xyz,zv=normalize(cross(rv,dv))*length(rv);float f=p.y;vK=vec4(kc*i3.rgb,i3.w);n=i4.xyz;
  W=vec4(i0.xyz+dv*f+rv*(p.x-.5)+zv*p.z,1.);W.y-=i0.w*f*f;float q=dot(W.xz,vec2(.31,.23)),sw=i1.w*(.15+f);
  W.xyz+=vec3(sin(t*1.25+q)+.45*sin(t*3.7+q*3.1+i2.w+W.y*2.),.25*sin(t*2.9+q*2.),cos(t*1.05+q*1.3)*.7+.3*sin(t*4.3+q*4.))*sw*.075;
  /* each leaf also trembles on its own stalk */
  if(lf.w<.5)W.xyz+=zv*(sin(t*(3.+lf.z*4.)+lf.z*60.)*.006*lf.y);`,
  fs:'varying vec4 vL;varying vec4 vK;',
  fm:/*glsl*/`
  #ifndef DEPTH
  float near=distance(cam,P);if(near<.8||smoothstep(lfR-1.7,lfR-.1,near)>hash(gl_FragCoord.xy+.5))discard;
  vec3 X=dFdx(P),Y=dFdy(P),fn=normalize(cross(X,Y));if(dot(fn,V)<0.)fn=-fn;vec3 al=vK.rgb;float s=sunSh(P+n*.05,gl_FragCoord.xy),gl=1.;vec3 nf;
  if(vL.w>.5){nf=normalize(fn+n*.3);al*=.7+.6*vn(vec2(vL.y*160.,vL.x*3.));col=al*(amb(nf,P,vK.w)+sunC*s*max(dot(nf,sunD),0.));}
  else{float ax=abs(vL.x),y=vL.y,cl=smoothstep(6.,1.2,near);
   /* midrib, side veins running to the edge, cells between them */
   float rib=smoothstep(.10,.02,ax),vp=(y-ax*.30)*9.+vL.z*3.,vv=abs(fract(vp)-.5),side=smoothstep(.10,.02,vv)*smoothstep(1.,.5,ax);
   al*=.80+.40*vL.z;al*=mix(.86,1.12,smoothstep(0.,.8,ax));al=mix(al,al*1.45+vec3(.03,.045,.0),cl*max(rib,side*.45)*.7);al*=1.+cl*(vn(vec2(vL.x*22.+vL.z*50.,y*60.))-.5)*.35;
   al=mix(al,vec3(.42,.30,.05),smoothstep(.93,1.,vL.z)*.5*smoothstep(.2,1.,y));
   nf=normalize(fn*.80+n*.55);vec3 tg=normalize(X+Y);nf=normalize(nf+tg*cl*(vv-.25)*.35);
   float ndl=dot(nf,sunD),d=max(ndl,0.)*.85+.08,bk=max(-dot(fn,sunD)*sign(dot(fn,V)),0.),tr=max(-ndl*.5+.35,0.)*.55+bk*.30+pow(max(dot(-V,sunD),0.),4.)*.8;
   vec3 tc=al*vec3(1.35,1.45,.42)+al*al*vec3(.6,.9,0.);tc*=1.-cl*max(rib,side*.5)*.45;
   col=al*amb(nf,P,vK.w)+sunC*s*(al*d+tc*tr)*mix(.45,1.,vK.w)+al*vec3(.35,.5,.12)*vK.w*skyVis(P)*.35;
   vec3 h=normalize(fn+n*.2);col+=(sunC*s*ggx(h,V,.34)*.030+skyC*skyVis(P)*max(h.y*.5+.5,0.)*(.012+.10*pow(1.-max(dot(h,V),0.),4.)))*vK.w;}
  #endif`});
 const cells=Object.keys(TW),sets=[];
 for(const c of cells)for(const f of[0,1]){const t=twig(c,!f),g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(t.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(t.p.length),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(t.p.length/3*2),2));g.setAttribute('lf',new THREE.Float32BufferAttribute(t.l,4));g.setAttribute('kc',new THREE.Float32BufferAttribute(t.k,3));g.setIndex(t.ix);
  const A=[0,1,2,3,4].map(i=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(CAP[f]*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('i'+i,a);return a});g.instanceCount=0;const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.name='bird';o.visible=false;scene.add(o);(sets[c]??=[])[f]={o,g,A,n:0,tri:t.ix.length/3}}
 let lx=1e9,lz=0,ly=0,la=0,R=RMAX,cur=RMAX;const L=G.lfR,st={n:0,tri:0,R:RMAX};
 return{st,off(){L.value=0;for(const c of cells)for(const q of sets[c])q.o.visible=false},
  on(cam,fx,fz){const p=cam.position;const mv=Math.abs(p.x-lx)+Math.abs(p.y-ly)+Math.abs(p.z-lz);if(mv>.22||Math.abs(fx-la)>.05){lx=p.x;ly=p.y;lz=p.z;la=fx;for(const c of cells)for(const q of sets[c])q.n=0;st.n=0;let ov=0;const RR=(R+.6)**2;
    for(const u of plants){const X=u.x-p.x,Z=u.z-p.z,D=u.r+R+.6;if(X*X+Z*Z>D*D)continue;const C=Math.cos(u.ry),S=Math.sin(u.ry),K=u.k;
     for(let i=0;i<K.length;i+=17){const mx=K[i]+K[i+3]*.5,mz=K[i+2]+K[i+5]*.5,x=X+(mx*C+mz*S)*u.sx,z=Z+(-mx*S+mz*C)*u.sx,y=u.y+(K[i+1]+K[i+4]*.5)*u.sy-p.y,d2=x*x+y*y+z*z;const e=Math.hypot(K[i+3],K[i+4],K[i+5])*.6*u.sx,q=Math.sqrt(d2)-e;if(q>R)continue;/* behind the camera */if(x*fx+z*fz<-e-.2)continue;
      const f=q<NEAR?0:1,s=sets[K[i+9]]?.[f];if(!s)continue;if(s.n>=CAP[f]){ov=1;continue}const o=s.n++*4,[a,b,c,h,g]=s.A;
      a.array[o]=u.x+(K[i]*C+K[i+2]*S)*u.sx;a.array[o+1]=u.y+K[i+1]*u.sy;a.array[o+2]=u.z+(-K[i]*S+K[i+2]*C)*u.sx;a.array[o+3]=K[i+10]*u.sy;
      b.array[o]=(K[i+3]*C+K[i+5]*S)*u.sx;b.array[o+1]=K[i+4]*u.sy;b.array[o+2]=(-K[i+3]*S+K[i+5]*C)*u.sx;b.array[o+3]=K[i+11];
      c.array[o]=(K[i+6]*C+K[i+8]*S)*u.sx;c.array[o+1]=K[i+7]*u.sy;c.array[o+2]=(-K[i+6]*S+K[i+8]*C)*u.sx;c.array[o+3]=K[i+9];
      h.array[o]=u.c[0];h.array[o+1]=u.c[1];h.array[o+2]=u.c[2];h.array[o+3]=K[i+12];g.array[o]=K[i+13]*C+K[i+15]*S;g.array[o+1]=K[i+14];g.array[o+2]=-K[i+13]*S+K[i+15]*C;st.n++}}
    st.tri=0;for(const c of cells)for(const s of sets[c]){s.g.instanceCount=s.n;st.tri+=s.n*s.tri;for(const a of s.A){a.clearUpdateRanges();a.addUpdateRange(0,s.n*4);a.needsUpdate=true}}
    /* too thick here: bring the change-over point closer instead of leaving gaps */
    R=ov||st.tri>7e5?Math.max(3.5,R*.96):Math.min(RMAX,R*1.006)}
   cur=Math.min(cur+.05,R);st.R=cur;L.value=cur;for(const c of cells)for(const q of sets[c])q.o.visible=q.n>0}}};
