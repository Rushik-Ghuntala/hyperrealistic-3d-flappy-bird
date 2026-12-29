import {THREE,TAU,lerp,clamp,ss,rng,LEN,at,wid,high,canyon,falls,rapids,lake,jungle,G,U,SUN,loadTex,TX,mat} from './lib.js';
import {makeFalls,makeMist,FALLS,ARCH,foam,nearFalls} from './falls.js';
import {makeWaves,spray} from './rapids.js';
import {makeLand,makeWalls,makeRocks,bakeSky,makeSky,full} from './land.js';
import {makeFlora} from './flora.js';
import {makeBird} from './bird.js';
import {makePipes,pipeAt,PIPE} from './pipes.js';
import {makeLeaves} from './leaves.js';
import {makeAnimals,FTEX} from './animals.js';
import {Film} from './film.js';
import {Sfx} from './sfx.js';
import leaf from './tex/leaf.webp';import leafn from './tex/leafn.webp';import rock from './tex/rock.webp';import rockn from './tex/rockn.webp';import bark from './tex/bark.webp';import barkn from './tex/barkn.webp';import peb from './tex/peb.webp';import pebn from './tex/pebn.webp';import moss from './tex/moss.webp';import mossn from './tex/mossn.webp';import jun from './tex/jun.webp';import junn from './tex/junn.webp';
const $=q=>document.querySelector(q),V3=THREE.Vector3,wait=(p,s)=>{$('#bar i').style.width=p+'%';if(s)$('#lt').textContent=s;return new Promise(r=>setTimeout(r,20))};
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance'});R.autoClear=false;R.toneMapping=THREE.NoToneMapping;R.outputColorSpace=THREE.LinearSRGBColorSpace;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.12,2600);scene.matrixWorldAutoUpdate=true;
const HALF=172,all=n=>scene.children.filter(o=>n.includes(o.name));
(async()=>{
 await wait(6);await loadTex({leaf,leafn,rock,rockn,bark,barkn,peb,pebn,moss,mossn,jlf:jun,jlfn:junn,...FTEX});await wait(18);
 G.topS.value=.5/HALF;bakeSky(R);await wait(26,'Digging the river');makeLand(scene);makeWalls(scene,ARCH);makeRocks(scene,pipeAt);await wait(44,'Growing the forest');const fi=makeFlora(scene);makeFalls(scene);makeSky(scene);await wait(66,'Letting the sun in');
 const lod0=()=>{for(const L of fi.lods)if(L.q){L.o.visible=false;L.q.visible=true}};
 /* light probes along the river, used for reflections in the paint */
 const NP=10,probes=[];for(let i=0;i<NP;i++){const p=at(i/NP*LEN,0),rt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});probes.push({p:new V3(p.x,3.2,p.z),rt,tex:rt.texture})}
 const pipes=makePipes(scene,(Math.random()*1e6)|0,probes),pm=all(['pipe']);
 /* bake sunlight once for the whole valley: the forest never moves far enough to matter */
 const swap=(d,hide)=>{for(const o of scene.children)if(o.isMesh){if(d){if(hide.includes(o.name)||o.userData.low){o.visible=false;continue}o.userData.m=o.material;o.material=o.material.userData.depth||o.material}else{o.visible=true;if(o.userData.m)o.material=o.userData.m}}};
 G.soft.value=0;const SZ=Math.min(8192,R.capabilities.maxTextureSize),sh=new THREE.WebGLRenderTarget(SZ,SZ,{format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});sh.depthTexture=new THREE.DepthTexture(SZ,SZ,THREE.UnsignedShortType);sh.depthTexture.compareFunction=THREE.LessEqualCompare;sh.depthTexture.minFilter=sh.depthTexture.magFilter=THREE.LinearFilter;G.shPx.value=1/SZ;
 const sc=new THREE.OrthographicCamera(-HALF+6,HALF-6,HALF*.80,-HALF*.80,1,420);sc.position.copy(SUN).multiplyScalar(210);sc.up.set(0,1,0);sc.lookAt(0,4,0);sc.updateMatrixWorld();G.shM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse);
 const dummy=new THREE.DepthTexture(1,1);dummy.compareFunction=THREE.LessEqualCompare;G.tSh.value=dummy;const tt=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
 swap(1,['sky','far','bird','cover']);const tc=new THREE.OrthographicCamera(-HALF,HALF,HALF,-HALF,1,200);tc.position.set(0,100,0);tc.up.set(0,0,-1);tc.lookAt(0,0,0);const w1=new THREE.DataTexture(new Float32Array([0,0,0,1]),1,1,THREE.RGBAFormat,THREE.FloatType);w1.needsUpdate=true;G.tTop.value=w1;
 for(const o of pm)o.visible=false;R.setRenderTarget(tt);R.setClearColor(0,1);R.clear();R.render(scene,tc);for(const o of pm)o.visible=true;swap(0);
 swap(1,['sky','far','bird']);R.setRenderTarget(sh);R.clear();R.render(scene,sc);swap(0);
 /* canopy map is seen from above: flip so that u=x, v=z */
 const tf=new THREE.WebGLRenderTarget(1024,1024,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,depthBuffer:false});full(R,new THREE.ShaderMaterial({uniforms:{a:{value:tt.texture}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D a;void main(){gl_FragColor=vec4(texture2D(a,vec2(v.x,1.-v.y)).rg,0.,1.);}',depthTest:false}),tf);
 G.tSh.value=sh.depthTexture;G.tTop.value=tf.texture;await wait(82,'Polishing the pipes');
 for(const o of pm)o.visible=false;lod0();for(const q of probes){const c=new THREE.CubeCamera(.3,2600,q.rt);c.position.copy(q.p);G.cam.value.copy(q.p);c.update(R,scene)}for(const o of pm)o.visible=true;G.soft.value=1;await wait(92,'Waking the bird');
 const bird=makeBird();scene.add(bird.root);const lv3=makeLeaves(scene,fi.near);await wait(95,'Calling the animals');const zoo=makeAnimals(scene);const film=new Film(R,HALF,foam),waves=makeWaves(scene),sfx=(makeMist(film,spray()),new Sfx()),rocks=all(['rock']).filter(o=>!o.userData.low),fur=bird.root.children[0].geometry,lod=rf=>{const c=cam.position;waves.visible=!rf&&rapids(S.s)+rapids(S.s+45)+rapids(S.s-20)+rapids(S.s+75)>0;for(const L of fi.lods){const d=Math.hypot(L.c.x-c.x,L.c.z-c.z)-L.r*.55,lo=L.q&&(rf||d>28);L.o.visible=!lo&&d<L.far&&!(rf&&L.far<100);if(L.q)L.q.visible=!!lo&&d<L.far*(rf?.6:1)}for(const o of rocks){const d=Math.hypot(o.boundingSphere.center.x-c.x,o.boundingSphere.center.z-c.z)-o.boundingSphere.radius*.6;const lo=o.userData.lo;if(!lo)o.visible=!rf&&d<34;else{o.visible=!rf&&d<20;lo.visible=!o.visible&&d<(rf?70:140)}}fur.instanceCount=rf?10:26;zoo.lod(rf);if(rf)lv3.off();else lv3.on(cam,-cam.matrixWorld.elements[8],-cam.matrixWorld.elements[10]);bird.root.userData.down.visible=!rf};
 /* ---- drifting petals and pollen, butterflies, passing birds ---- */
 const rd=Math.random,FN=260,fly=(()=>{const g=new THREE.PlaneGeometry(1,1),o=new Float32Array(FN*4);for(let i=0;i<FN;i++)o.set([rd(),rd(),rd(),i<150?0:i<215?1:2],i*4);const q=new THREE.InstancedBufferGeometry();q.index=g.index;q.attributes={...g.attributes};q.setAttribute('o',new THREE.InstancedBufferAttribute(o,4));q.instanceCount=FN;const u={mid:{value:new V3()}};const m=new THREE.Mesh(q,mat({u,vs:'attribute vec4 o;varying vec4 vO;uniform vec3 mid;',vm:/*glsl*/`vO=o;vec3 c=o.xyz*vec3(34.,9.,34.);c+=vec3(sin(t*.31+o.y*30.)*1.5+t*.35,-t*(o.w<.5?.05:o.w<1.5?.42:0.),cos(t*.27+o.x*30.)*1.5);c=mod(c-mid,vec3(34.,9.,34.))-vec3(17.,4.5,17.)+mid;float a=t*(1.+o.x*2.)+o.y*40.;float z=o.w<.5?.022:o.w<1.5?.075:.17;vec3 ax=vec3(cos(a),sin(a*.7)*.6,sin(a)),bx=normalize(vec3(sin(a*1.3),1.,cos(a)));
  if(o.w>1.5){float h=o.x*6.28+sin(t*.6+o.y*9.)*1.5;c.y+=sin(t*5.+o.z*40.)*.12;float f=abs(sin(t*13.+o.y*50.));ax=vec3(cos(h),0.,sin(h))*(.25+.75*f)+vec3(0.,sign(p.x)*(1.-f),0.);bx=vec3(-sin(h),.25,cos(h));}
  if(o.w<.5){ax=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);bx=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);}
  n=normalize(cross(ax,bx));W=vec4(c+(ax*p.x+bx*p.y)*z,1.);if(c.y<.05)W=vec4(0.,-99.,0.,1.);`,fs:'varying vec4 vO;',fm:/*glsl*/`
  #ifndef DEPTH
  vec2 q=vU*2.-1.;float s=sunSh(P,vec2(0.));vec3 al;if(vO.w<.5){if(length(q)>.7)discard;al=vec3(1.,.95,.7)*(.5+s*1.4);col=al*(.3+s);}else{if(vO.w<1.5){if(length(q*vec2(1.,.72)+vec2(0.,.1))>.62-.2*q.y)discard;al=mix(vec3(1.,.62,.72),vec3(1.,.92,.9),vO.x);}else{float ax=abs(q.x);if(length(vec2(ax-.5,q.y*.9-.25))>.48&&length(vec2(ax-.42,q.y*.9+.42))>.36)discard;al=vO.x<.4?vec3(.08,.25,.95):vO.x<.7?vec3(1.,.42,.03):vec3(1.,.85,.2);al*=1.-.85*smoothstep(.36,.46,length(vec2(ax-.5,q.y*.9-.25)));}col=al*(sunC*s*.42+skyC*skyVis(P)*.6);}
  #endif`}));m.frustumCulled=false;m.name='bird';scene.add(m);return u})();
 /* splash drops */
 const DN=90,drop={a:[],m:null};{const g=new THREE.SphereGeometry(1,8,6);drop.m=new THREE.InstancedMesh(g,mat({fm:/*glsl*/`
  #ifndef DEPTH
  float f=pow(1.-abs(dot(n,V)),2.);col=mix(vec3(.25,.55,.55),vec3(1.1,1.3,1.4),f)+sunC*ggx(n,V,.12)*.08;
  #endif`}),DN);drop.m.frustumCulled=false;drop.m.name='bird';drop.m.visible=false;scene.add(drop.m)}
 const Mx=new THREE.Matrix4(),splash=p=>{drop.a=[];for(let i=0;i<DN;i++){const a=rd()*TAU,k=rd();drop.a.push({p:p.clone().setY(.03),v:new V3(Math.cos(a)*k*2.3,2+rd()*4.2*(1.1-k*.6),Math.sin(a)*k*2.3),r:.012+rd()*rd()*.05})}drop.m.visible=true};
 /* ---- game ---- */
 const GR=21,FL=6.5,SP=9.6,BR=.30,S={mode:'title',s:0,y:3,vy:0,n:0,score:0,best:+localStorage['flappy-bird-best']||0,ph:9,t:0,dead:0,wing:.3,wv:0,cy:3,roll:0,start:0,next:0,bot:0,shake:0,t0:0,lat:0,sp:0,pit:0};
 const N=pipes.length,gap=k=>pipes[((k%N)+N)%N];
 const show=()=>{$('#title').classList.toggle('on',S.mode==='title');$('#over').classList.toggle('on',S.mode==='over');$('#score').classList.toggle('on',S.mode==='play'||S.mode==='ready'||S.mode==='fall');$('#hint').classList.toggle('on',S.mode==='ready')};
 /* where a flight begins; the title shows the chosen place */
 const PL=[['forest','Forest',0,0],['jungle','Jungle',.050,.098],['canyon','Canyon',.185,.262],['falls','Waterfall',.345,.446],['rapids','Rapids',.588,.665],['lake','Lake',.765,.845]];let pl=Math.max(0,PL.findIndex(p=>p[0]===localStorage['flappy-bird-start']));
 const pb=PL.map((p,i)=>{const b=document.createElement('button');b.textContent=p[1];b.onclick=()=>{pick(i);b.blur()};$('#places').append(b);return b}),mark=()=>pb.forEach((b,i)=>b.setAttribute('aria-pressed',i===pl)),pick=i=>{pl=(i+PL.length)%PL.length;localStorage['flappy-bird-start']=PL[pl][0];mark();title()};mark();
 const starts=()=>pl?[Math.round(PL[pl][2]*N)-1]:[...Array(N).keys()].filter(k=>k/N>.94&&k/N<.985);
 const ready=()=>{const st=starts();S.start=st[rd()*st.length|0];const g=gap(S.start+1);S.next=S.start+1;S.s=S.next*LEN/N-8.4;S.y=S.cy=gap(S.next).y;S.vy=0;S.score=0;S.lat=S.sp=0;S.roll=0;S.pit=0;$('#score').textContent=0;S.mode='ready';drop.m.visible=false;film.first=1;show()};
 const flap=()=>{sfx.start();if(S.mode==='title')return ready();if(S.mode==='over'){if(S.t-S.t0>.55)ready();return}if(S.mode==='ready'){S.mode='play';show()}if(S.mode!=='play')return;S.vy=FL;S.ph=0;sfx.flap()};
 const die=w=>{S.mode='fall';S.t0=S.t;S.shake=1;if(w){splash(bird.root.position);sfx.splash();S.t0-=.5}else{sfx.hit();S.vy=Math.max(S.vy,2.2);S.sp=-2.4}if(S.score>S.best&&!S.bot){S.best=S.score;localStorage['flappy-bird-best']=S.best}};
 const step=dt=>{S.ph+=dt;if(S.mode==='ready'){S.s+=SP*.0*dt;S.y=gap(S.next).y+Math.sin(S.t*2.6)*.16;S.cy=lerp(S.cy,S.y,dt*4);if(S.ph>.72)S.ph=0;return}
  if(S.mode==='play'){S.vy-=GR*dt;S.y+=S.vy*dt;S.s+=SP*dt;if(S.y>8.6){S.y=8.6;S.vy=Math.min(0,S.vy)}
   if(S.bot){const g=gap(S.s-(S.next-1)*LEN/N<1.45?S.next-1:S.next);if(S.y<g.y-.52&&S.vy<1)flap()}
   const L=LEN/N;for(const k of[S.next-1,S.next]){const dx=Math.abs(S.s-k*L);if(dx<PIPE.LIP+BR){const g=gap(k),e=S.y-g.y,h=PIPE.GAP/2;const rr=Math.sqrt(Math.max(0,BR*BR-Math.max(0,dx-PIPE.LIP)**2));if(Math.abs(e)+rr>h){return die(0)}}}
   if(S.s>S.next*L){S.score++;S.next++;$('#score').textContent=S.score;const q=$('#score');q.classList.remove('pop');void q.offsetWidth;q.classList.add('pop');sfx.point(S.score)}
   if(S.y<.24)die(1)}
  else if(S.mode==='fall'){S.vy-=GR*dt;S.y+=S.vy*dt;S.s+=S.sp*dt;S.sp*=Math.exp(-dt*1.5);S.pit=Math.min(1.35,S.pit+dt*3.4);S.roll+=dt*2.6;if(S.y<.12&&S.vy<0){if(!S.wet){S.wet=1;splash(bird.root.position);sfx.splash()}S.vy=0;S.y=-.12}if(S.t-S.t0>1.15){S.mode='over';S.t0=S.t;$('#res').textContent=S.score===1?'1 point':S.score+' points';$('#bst').textContent='Best: '+S.best;show()}}
  if(S.mode==='play')S.wet=0};
 const look=new V3(),tmp=new V3(),fwd=new V3(),cp=new V3();let fov=62;
 const place=dt=>{const L=S.s,p=at(L,0),b=bird.root;b.position.set(p.x,S.y,p.z);const p2=at(L+1.2);fwd.set(p2.x-p.x,0,p2.z-p.z).normalize();
  const pi=S.mode==='fall'||S.mode==='over'?S.pit:clamp(-S.vy*.065,-.42,.75);S.pp=lerp(S.pp||0,pi,1-Math.exp(-dt*11));const a1=at(L-2),a2=at(L+4),tu=(a1.tx*a2.tz-a1.tz*a2.tx);b.up.set(0,1,0);b.lookAt(tmp.copy(b.position).add(fwd));b.rotateX(S.pp);b.rotateZ(tu*1.3+(S.mode==='fall'||S.mode==='over'?S.roll:Math.sin(S.t*2.1)*.035));
  /* wing beat: fast push down, softer recovery, then glide */
  const h=S.ph,dn=ss(0,.10,h),up=ss(.13,.40,h),gl=S.mode==='play'?.30+.05*Math.sin(S.t*7):S.mode==='title'?-.34+.05*Math.sin(S.t*1.7):.22;let a=h<.10?lerp(.75,-.78,dn):lerp(-.78,gl,up);if(S.mode==='fall'||S.mode==='over')a=.9+.3*Math.sin(S.t*17)*(S.mode==='fall'?1:0);const o=S.wing;S.wing=lerp(S.wing,a,1-Math.exp(-dt*34));const wv=(S.wing-o)/Math.max(dt,1e-3);S.wv=lerp(S.wv,wv,1-Math.exp(-dt*22));
  bird.pose(S.t,{a:S.wing,lag:clamp(-S.wv*.055,-.62,.62),fold:clamp(S.wv*.052,0,.62)+(S.mode==='fall'?.25:0),flx:clamp(-S.wv*.045,-.8,.8)+.1,tail:clamp(.45+S.vy*-.03,.15,.9),tp:clamp(-S.vy*.03,-.2,.2)});bird.root.userData.blow.set(0,clamp(-S.vy*.09,-.6,.6),-1.15);
  b.updateMatrixWorld();G.bird.value.copy(b.position);G.wL.value.copy(bird.tipW[0]).applyMatrix4(b.matrixWorld);G.wR.value.copy(bird.tipW[1]).applyMatrix4(b.matrixWorld);
  /* camera */
  S.shake*=Math.exp(-dt*6);S.cy=lerp(S.cy,S.y,1-Math.exp(-dt*(S.mode==='play'?5.2:3)));const pv=innerWidth/innerHeight<.8;
  if(S.mode==='title'||dbg.view){const v=dbg.view||[2.5+.25*Math.sin(S.t*.25),.24+.08*Math.sin(S.t*.21),.75+Math.sin(S.t*.17)*.4],y=v[2];tmp.set(-fwd.z,0,fwd.x);cp.copy(b.position).addScaledVector(fwd,Math.cos(y)*v[0]).addScaledVector(tmp,Math.sin(y)*v[0]);cp.y+=v[1]*v[0];cp.y=Math.max(.35,cp.y);look.copy(b.position);if(!dbg.view)look.y-=pv?.35:.28;fov=v[3]||44}
  else{const bk=pv?4.1:3.25,c=at(L-bk),q=at(L+7),ks=(L-bk)/(LEN/N),kn=Math.round(ks),kd=Math.abs(ks-kn)*LEN/N;let yy=Math.max(.75,lerp(S.cy,S.y,.35)+.62);if(S.mode!=='ready'){const g=gap(kn).y;yy=lerp(clamp(yy,g-.85,g+.80),yy,ss(1.2,5,kd))}cp.set(c.x,yy,c.z);look.set(q.x,lerp(yy,S.cy,.62)-.10,q.z);const dd=S.mode==='fall'||S.mode==='over'?1:0;S.dc=dd?lerp(S.dc||0,1,1-Math.exp(-dt*2.6)):0;if(S.dc>.001){const e=S.dc,z=at(L-3.1,2.7,Math.max(1.5,S.y+1.1));cp.lerp(tmp.set(z.x,z.y,z.z),e);look.lerp(tmp.set(p.x,Math.max(.35,S.y),p.z),e)}if(S.shake>.01){cp.x+=(rd()-.5)*S.shake*.25;cp.y+=(rd()-.5)*S.shake*.25}fov=pv?74:62}
  /* the air changes slowly from place to place: green and hazy in the jungle, damp by the falls, clear over the lake */
  {const j=jungle(L+6),f=falls(L+6),k=lake(L+6);G.fogC.value.setRGB(.66-.16*j+.05*f,.86-.05*j+.03*f,.92-.30*j+.02*f);G.fogD.value=.0052*(1+.55*j+.18*f-.12*k)}
  if(dbg.cam){cp.set(...dbg.cam);look.set(...dbg.cam.slice(3));fov=dbg.cam[6]||50}
  cam.position.copy(cp);cam.up.set(0,1,0);cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(look);cam.updateMatrixWorld();zoo.upd(S.t,dt,S,cam);
  tmp.copy(b.position).project(cam);const ds=cam.position.distanceTo(b.position);film.u.bs.value.set(tmp.x*.5+.5,tmp.y*.5+.5,.5*.62/(ds*Math.tan(cam.fov*Math.PI/360)),0);fly.mid.value.copy(cam.position).addScaledVector(fwd,12);
  if(drop.m.visible){drop.a.forEach((q,i)=>{q.v.y-=9.8*dt;q.p.addScaledVector(q.v,dt);const k=q.p.y>0?q.r:0;Mx.makeScale(k,k*(1+Math.abs(q.v.y)*.12),k).setPosition(q.p);drop.m.setMatrixAt(i,Mx)});drop.m.instanceMatrix.needsUpdate=true}
  film.u.hurt.value=lerp(film.u.hurt.value,S.mode==='over'?.55:0,1-Math.exp(-dt*4));film.u.blur.value=S.mode==='play'?clamp((1/60)/Math.max(dt,1/240),.3,1.5):0};
 const BUD=1.42e6;let rs=0;let q=1,W=0,H=0;const size=()=>{const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,Math.sqrt(BUD/(w*h)))*q;W=Math.max(2,Math.round(w*d));H=Math.max(2,Math.round(h*d));R.setSize(W,H,false);film.size(W,H);cam.aspect=w/h;film.first=1};addEventListener('resize',()=>rs=1);
 const dbg={view:null,hold:0};window.__wb={S,G,R,scene,cam,film,fi,dbg,zoo,lv3,step,place,ready,flap,pipes,sfx,size,LEN,at,get q(){return[q,W,H]},setq:x=>{q=x;size()},draw(dt=1/60){place(dt);film.render(scene,cam,lod)}};
 const title=()=>{S.mode='title';S.s=dbg.ts??Math.round(PL[pl][3]*N)*LEN/N+5.5;film.first=1;S.roll=S.pit=0;drop.m.visible=false;S.y=S.cy=2.6;S.vy=0;S.ph=9;show()};__wb.title=title;
 let last=0,acc=0,ft=16,slow=0,good=0,qm=1,since=1e9;const loop=now=>{requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;if(dbg.hold)return;const dt=Math.min(.05,raw);S.t+=dt;G.t.value=S.t;acc+=dt;if(S.mode==='title'&&S.ph>1.5)S.ph=0;while(acc>=1/120){step(1/120);acc-=1/120}if(rs){rs=0;size()}place(dt);film.render(scene,cam,lod);sfx.tick(S.t,S.vy,S.mode==='play',nearFalls(cam.position.x,cam.position.z),canyon(S.s),rapids(S.s),lake(S.s),jungle(S.s));
  /* keep it smooth on slower machines */
  if(raw<.2){ft=lerp(ft,raw*1000,.05);if(ft>19.5){good=0;if(++slow>70&&q>.55){if(since<900)qm=Math.max(.55,q*.88);q=Math.max(.55,q*.88);rs=1;slow=0;ft=16.7}}else{slow=0;/* sharpen again once things are smooth */if(ft<17.4&&q<qm-.01){if(++good>720){q=Math.min(qm,q/.88);rs=1;good=0;since=0}}else good=0}since++}};
 const lb=()=>{$('#mu').textContent=sfx.m?'Music on':'Music off';$('#so').textContent=sfx.s?'Sound on':'Sound off'};lb();$('#mu').onclick=e=>{sfx.set('m',!sfx.m);sfx.start();lb();e.target.blur()};$('#so').onclick=e=>{sfx.set('s',!sfx.s);sfx.start();lb();e.target.blur()};
 addEventListener('keydown',e=>{if(e.repeat)return;if(S.mode==='title'&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){pick(pl+(e.code==='ArrowRight'?1:-1));return}if(['Space','ArrowUp','Enter'].includes(e.code)){if(e.code!=='ArrowUp'&&e.target.closest?.('#au,#places,#place'))return;e.preventDefault();flap()}});addEventListener('pointerdown',e=>{if(e.target.closest('#au,#places,#place'))return;e.preventDefault();flap()});
 $('#place').onclick=e=>{e.target.blur();title()};
 size();title();dbg.hold=/hold/.test(location.hash)?1:0;place(1/60);film.render(scene,cam,lod);await wait(100);$('#load').classList.add('off');last=performance.now();requestAnimationFrame(loop);window.__ok=1;
})().catch(e=>{console.error('Error:',e);$('#lt').textContent='This browser could not start the game: '+e.message});
