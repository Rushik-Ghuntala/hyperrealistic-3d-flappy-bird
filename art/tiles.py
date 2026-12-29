# Seamless ground textures: river pebbles and mossy floor from real geometry, rock and bark from noise.
import bpy, numpy as np, os, math
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out');os.makedirs(OUT,exist_ok=True);N=1024;R=np.random.default_rng(5)
def save(rgb,p):
    im=bpy.data.images.new('o',N,N);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.clip(np.c_[rgb.reshape(-1,3),np.ones(N*N)],0,1).astype('f').ravel());im.filepath_raw=OUT+'/'+p;im.file_format='PNG';im.save()
fx=np.fft.fftfreq(N)*N;FX,FY=np.meshgrid(fx,fx)
def noise(b,lo=1,hi=400,ax=1,ay=1):
    k=np.sqrt((FX*ax)**2+(FY*ay)**2);k[0,0]=1;s=np.fft.fft2(R.normal(size=(N,N)))*k**-b*(k>=lo)*np.exp(-(k/hi)**2);a=np.real(np.fft.ifft2(s));return (a-a.mean())/a.std()
def blur(a,s): return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s/N)**2*(FX**2+FY**2))))
def vor(n,sx=1,sy=1,warp=None):
    P=R.random((n,2));y,x=np.mgrid[0:N,0:N]/N
    if warp is not None:x=x+warp[0];y=y+warp[1]
    d1=np.full((N,N),9.);d2=d1.copy()
    for p in P:
        dx=np.abs((x-p[0])%1);dx=np.minimum(dx,1-dx)*sx;dy=np.abs((y-p[1])%1);dy=np.minimum(dy,1-dy)*sy;d=np.hypot(dx,dy);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1)
    return d1,d2
def pack(h,scale): # rg slope, b cavity
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*scale;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*scale;l=np.sqrt(gx*gx+gy*gy+1);cav=np.clip(.5+(h-blur(h,14))*.42,0,1);return np.dstack((-gx/l*.5+.5,-gy/l*.5+.5,cav))
srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
mixc=lambda a,b,t:np.asarray(a)*(1-t[...,None])+np.asarray(b)*t[...,None]
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# rock: broken plates, cracks, grain, lichen
w=(noise(2,1,30)*.02,noise(2,1,30)*.02);d1,d2=vor(26,1,1.7,w);e=sm(0,.035,d2-d1);w2=(noise(1.8,2,60)*.012,noise(1.8,2,60)*.012);a1,a2=vor(130,1,1.5,w2);e2=sm(0,.02,a2-a1)
h=noise(1.9,1,300)*.9+e*1.1+e2*.35+np.abs(noise(1.7,3,200))*-.5+noise(1.0,20,400)*.22;h=(h-h.mean())/h.std();save(pack(h,2.1),'rock_n.png')
t=sm(-1.6,1.6,h*.5+noise(1.6,1,60)*.7);c=mixc((.115,.108,.098),(.36,.345,.31),t);c=mixc(c,(.3,.23,.15),sm(.3,1.8,noise(2,1,20))*.5);l=sm(.9,1.5,noise(1.5,4,120)+h*.25);c=mixc(c,(.42,.44,.36),l*.6);c=c*(.5+.6*np.clip(.5+(h-blur(h,10))*.5,0,1))[...,None];save(srgb(c),'rock_c.png')
# bark: long vertical plates
w=(noise(2.2,1,16)*.012,noise(2,1,30)*.05);d1,d2=vor(110,1,.2,w);e=sm(0,.022,d2-d1);h=e*1.7+noise(1.6,2,300,.2,1)*.7+noise(1.1,10,400,.4,1)*.3;h=(h-h.mean())/h.std();save(pack(h,2.4),'bark_n.png')
t=sm(-1.8,1.6,h);c=mixc((.05,.036,.026),(.25,.2,.15),t);c=mixc(c,(.1,.14,.045),sm(.1,1.4,noise(1.8,1,40))*.55);save(srgb(c),'bark_c.png')
if os.environ.get('NOISE'):
    def ld(p):
        im=bpy.data.images.load(OUT+'/'+p);im.colorspace_settings.name='Non-Color';a=np.empty(N*N*4,'f');im.pixels.foreach_get(a);return a.reshape(N,N,4)[...,:3]
    c=ld('_pebc.png');n=ld('_pebn.png');a=ld('_peba.png');m=np.clip(blur((n.sum(2)<.2).astype('f'),.8),0,1)[...,None];g=noise(.7,8,400);sand=srgb(np.array((.25,.205,.14))*(1+.16*g)[...,None]);sn=np.dstack((.5+.1*noise(.6,20,400),.5+.1*noise(.6,20,400),np.full((N,N),.5)))
    save(c*(.45+.55*a)*(1-m)+sand*m,'peb_c.png');save(np.dstack((n[...,0],n[...,1],a[...,0]))*(1-m)+sn*m,'peb_n.png');print('NOISE DONE');raise SystemExit
# real geometry tiles
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;V=[];F=[];C=[];n=0
def put(v,f,c):
    global n
    v=np.asarray(v);cx,cy=v[:,0].mean(),v[:,1].mean();r=max(np.ptp(v[:,0]),np.ptp(v[:,1]))
    for ox in(-1,0,1):
        for oy in(-1,0,1):
            if -.5-r<cx+ox<.5+r and -.5-r<cy+oy<.5+r:
                V.append(v+(ox,oy,0));F.extend([tuple(int(i)+n for i in q)for q in f]);C.append(np.asarray(c)*np.ones((len(v),3)));n+=len(v)
import bmesh
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1);IV=np.array([q.co[:]for q in bm.verts]);IF=[[q.index for q in f.verts]for f in bm.faces];bm.free()
def peb(x,y,z,r):
    k=IV.copy()
    for _ in range(4):
        d=R.normal(size=3);d/=np.linalg.norm(d);o=R.uniform(.62,.9);q=k@d;k=k-np.outer(np.maximum(0,q-o)*.8,d)
    k=k*(r*R.uniform(.8,1.3),r*R.uniform(.65,1),r*R.uniform(.45,.7));a=R.random()*7;ca,sa=math.cos(a),math.sin(a);k=np.c_[k[:,0]*ca-k[:,1]*sa,k[:,0]*sa+k[:,1]*ca,k[:,2]]+(x,y,z)
    pal=[(.3,.28,.25),(.2,.2,.2),(.42,.38,.31),(.33,.24,.17),(.5,.48,.44),(.15,.16,.17),(.36,.33,.24)][R.integers(7)];put(k,IF,np.array(pal)*R.uniform(.75,1.2))
for i in range(1500):peb(*(R.random(2)-.5),R.uniform(-.02,.0),R.uniform(.007,.02))
for i in range(300):peb(*(R.random(2)-.5),.004,R.uniform(.02,.036))
for i in range(38):peb(*(R.random(2)-.5),.008,R.uniform(.04,.07))
def obj():
    global V,F,C,n
    me=bpy.data.meshes.new('t');me.from_pydata(np.concatenate(V).tolist(),[],F);me.polygons.foreach_set('use_smooth',[True]*len(F));c=np.concatenate(C);a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype('f').ravel());o=bpy.data.objects.new('t',me);S.collection.objects.link(o);V=[];F=[];C=[];n=0;return o
peb_o=obj()
def blade(x,y,L,W,col,z0=0,lean=.8,fl=0):
    a=R.random()*7;d=np.array((math.cos(a),math.sin(a)));p=np.array((-d[1],d[0]));v=[];
    for i in range(5):
        t=i/4;w=W*(1-t)**.7*.5 if not fl else W*math.sin(math.pi*min(.98,.06+t*.92))*.5;q=np.array((x,y))+d*L*t*lean;z=z0+L*t*(1-t*.7)*(.7 if not fl else .12)
        for s in(-1,1):v.append((*(q+p*w*s),z))
    put(v,[(i*2,i*2+1,i*2+3,i*2+2)for i in range(4)],np.linspace(.6,1.25,5).repeat(2)[:,None]*np.array(col))
for i in range(15000):
    x,y=R.random(2)-.5;g=.5+.5*math.sin(x*math.tau+1.3*math.sin(y*math.tau))*math.cos(y*math.tau*2);c=np.array((.075,.16,.02))*(1-g)+np.array((.14,.24,.03))*g;blade(x,y,R.uniform(.012,.034),R.uniform(.002,.004),c*R.uniform(.6,1.3))
for i in range(320):
    x,y=R.random(2)-.5
    for k in range(3):blade(x,y,.014,.011,np.array((.08,.2,.035))*R.uniform(.7,1.2),.015,1,1)
for i in range(110):blade(*(R.random(2)-.5),R.uniform(.03,.055),R.uniform(.014,.024),np.array([(.26,.14,.05),(.33,.21,.07),(.18,.1,.05)][R.integers(3)]),.018,1,1)
q=[(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0)];put(q,[(0,1,2,3)],(.06,.045,.025));moss_o=obj()
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=1;co=bpy.data.objects.new('c',cam);co.location=(0,0,2);S.collection.objects.link(co);S.camera=co
def mat(k):
    m=bpy.data.materials.new(k);m.use_nodes=True;t=m.node_tree;Q=t.nodes;Q.clear();L=t.links;o=Q.new('ShaderNodeOutputMaterial');e=Q.new('ShaderNodeEmission');L.new(e.outputs[0],o.inputs[0])
    if k=='c':a=Q.new('ShaderNodeAttribute');a.attribute_name='Col';L.new(a.outputs['Color'],e.inputs[0])
    elif k=='n':g=Q.new('ShaderNodeNewGeometry');s=Q.new('ShaderNodeVectorMath');s.operation='MULTIPLY_ADD';L.new(g.outputs['Normal'],s.inputs[0]);s.inputs[1].default_value=(.5,)*3;s.inputs[2].default_value=(.5,)*3;L.new(s.outputs[0],e.inputs[0])
    else:a=Q.new('ShaderNodeAmbientOcclusion');a.inputs['Distance'].default_value=.05;a.samples=6;L.new(a.outputs['AO'],e.inputs[0])
    return m
M={k:mat(k)for k in'cna'};S.render.engine='CYCLES';S.cycles.max_bounces=0;S.cycles.use_denoising=False;S.cycles.samples=24;S.render.resolution_x=S.render.resolution_y=N
P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='METAL';P.get_devices()
for d in P.devices:d.use=True
S.cycles.device='GPU';S.render.image_settings.file_format='PNG'
def load(p):
    im=bpy.data.images.load(p);im.colorspace_settings.name='Non-Color';a=np.empty(N*N*4,'f');im.pixels.foreach_get(a);return a.reshape(N,N,4)[...,:3]
for nm,o in(('peb',peb_o),('moss',moss_o)):
    peb_o.hide_render=o is not peb_o;moss_o.hide_render=o is not moss_o;r={}
    for k in'cna':
        o.data.materials.clear();o.data.materials.append(M[k]);S.view_settings.view_transform='Standard' if k=='c' else 'Raw';S.render.filepath=f'{OUT}/_{nm}{k}.png';bpy.ops.render.render(write_still=True);r[k]=load(S.render.filepath)
    save(r['c']*(.45+.55*r['a']),nm+'_c.png');save(np.dstack((r['n'][...,0],r['n'][...,1],r['a'][...,0])),nm+'_n.png')
print('TILES DONE')
