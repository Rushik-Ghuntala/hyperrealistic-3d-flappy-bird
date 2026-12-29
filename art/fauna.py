# Blender: grooms every animal hair by hair (or feather by feather, scale by scale) over the sculpt and
# bakes that into colour + normal + shade textures for the game model; builds wings from single feathers.
# KIND=deer blender -b --python art/fauna.py
import bpy,numpy as np,json,base64,os,sys,math
K=os.environ['KIND'];HERE=os.path.dirname(os.path.abspath(__file__));RNG=np.random.default_rng(abs(hash(K))%9999 if 0 else sum(map(ord,K)))
D=json.load(open(HERE+'/out/raw/%s.json'%K))
def dec(o):
    b=lambda k,t:np.frombuffer(base64.b64decode(o[k]),t)
    return dict(R=o['R'],p=b('p','<i2').reshape(-1,3)/32767*o['R'],n=b('o','i1').reshape(-1,3)/127.,c=(b('c','u1').reshape(-1,3)/255.)**2,e=b('e','u1').reshape(-1,2)/255.,b=b('b','u1').reshape(-1,3),i=b('i','<u4').reshape(-1,3),j=b('j','<u4').reshape(-1,3))
lo=dec(D['lo']);hi=dec(D['hi'])
nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def vn(p):
    i=np.floor(p).astype(int);f=p-i;f=f*f*(3-2*f);h=lambda a:np.modf(np.abs(np.sin(a@np.array([127.1,311.7,74.7])))*43758.5453)[0];r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):r=r+h(i+np.array([a,b,c]))*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c,f[:,2],1-f[:,2])
    return r
# style, length, width, how many, how flat they lie (0 flat..1 upright), colour change
G=dict(deer=('hair',.034,.0042,130000,.20,.30),fox=('hair',.040,.0032,110000,.30,.30),bear=('hair',.085,.0075,120000,.30,.42),rabbit=('hair',.019,.0018,100000,.34,.40),capy=('hair',.050,.0048,90000,.20,.45),duckling=('hair',.014,.0013,90000,.55,.25),
 duck=('plume',.034,.020,5200,.10,.22),swan=('plume',.085,.048,4200,.09,.10),finch=('plume',.120,.060,2600,.12,.22),macaw=('plume',.125,.066,3000,.11,.22),egret=('plume',.120,.050,3000,.09,.10),
 fish=('scale',.052,.046,2600,.10,.25),turtle=('scale',.016,.014,5200,.06,.30),frog=(None,0,0,0,0,0))[K]
style,L,Wd,NN,LIE,VAR=G;QUAD='bones'in D['lo']and len(D['lo']['bones'])>10;MASK=K in('finch','macaw','egret','fish')
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def mesh(name,v,f,col=None,uv=None):
    m=bpy.data.meshes.new(name);m.from_pydata([],[],[]);nv=len(v);nf=len(f);w=f.shape[1]
    m.vertices.add(nv);m.vertices.foreach_set('co',np.asarray(v,'f').ravel());m.loops.add(nf*w);m.loops.foreach_set('vertex_index',np.asarray(f,'i').ravel());m.polygons.add(nf);m.polygons.foreach_set('loop_start',np.arange(nf,dtype='i')*w);m.update(calc_edges=True);m.validate()
    m.polygons.foreach_set('use_smooth',np.ones(nf,bool))
    if col is not None:a=m.attributes.new('Col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[col,np.ones(nv)].astype('f').ravel())
    if uv is not None:a=m.attributes.new('Uv','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',np.c_[uv,np.zeros(nv)].astype('f').ravel())
    o=bpy.data.objects.new(name,m);S.collection.objects.link(o);return o
# ---- the detailed sculpt: skin folds, pores, muscle, shell plates
P=hi['p'].copy();N=hi['n'];C=hi['c'].copy();F=hi['e'][:,1];gl=hi['e'][:,0];R=hi['R'];amp=np.where(gl>.7,0,1)
if K=='turtle':
    top=(P[:,1]>.05)&(np.abs(P[:,2])<.185)&(gl>.12)&(gl<.6);x=P[:,0]*15;z=P[:,2]*13;row=np.floor(z);a=np.abs((x+.5*(row%2)+50)%1-.5);b=np.abs((z+50)%1-.5);e=np.maximum(a,b);ring=np.sin(e*70)*.5+.5
    P+=N*(np.where(top,-.0050*np.clip((e-.40)/.08,0,1)+.0011*ring,0))[:,None];C=np.where(top[:,None],C*(.75+.5*ring[:,None]),C)
if K=='frog':
    w=vn(P*210)*vn(P*90+5);P+=N*(np.clip(w-.25,0,1)*.0035*amp)[:,None];C*=(.7+.9*w)[:,None]
P+=N*((vn(P*60/R)-.5)*.010*R*.35*amp*np.clip(F+.15,0,1)+(vn(P*230/R)-.5)*.0022*R*amp)[:,None]
C*=(.86+.28*vn(P*34/R))[:,None]
if MASK:base=np.full_like(C,.72)*(np.where(gl>.7,.12,1))[:,None]
else:base=C
obs=[mesh('skin',P,hi['i'],base*(.62 if style=='hair' else .8 if style else 1)**np.clip(F,0,1)[:,None],np.zeros((len(P),2))-1)]
# ---- the coat
def coat():
    t=hi['i'];A,B,Q=P[t[:,0]],P[t[:,1]],P[t[:,2]];ar=np.linalg.norm(np.cross(B-A,Q-A),axis=1);fw=F[t].mean(1);ok=fw>.12
    if K=='fish':ok&=(C[t].mean(1)[:,2]<.4)&(np.abs(P[t].mean(1)[:,2]-.02)<.32)
    if K=='turtle':
        tc=P[t].mean(1);ok=(gl[t].mean(1)<.12)
        fw=np.ones(len(t))
    if K in('finch','macaw','egret','duck','swan'):ok=gl[t].mean(1)<.15;fw=np.ones(len(t))
    w=ar*ok*(1 if style!='hair' else 1/np.clip(fw,.35,1)**.6);pick=RNG.choice(len(t),NN,p=w/w.sum());u=RNG.random((NN,2));fl=u.sum(1)>1;u[fl]=1-u[fl];w3=np.c_[1-u.sum(1),u];mixv=lambda V:(V[t[pick]]*w3[...,None]).sum(1)
    p=mixv(P);n=nz(mixv(N));c=mixv(base);f=(np.clip(mixv(F[:,None])[:,0],.1,1) if fw.min()<1 else np.ones(NN));bn=hi['b'][t[pick,0],0]
    d=np.tile(np.array([0,-.35,-1.]),(NN,1))
    if QUAD:
        d[bn>=4]=(0,-1,-.18);d[(bn==1)]=(0,-.75,-.65);d[bn==2]=(0,-.15,-1);d[(bn==12)|(bn==13)]=(0,1,-.2);d[bn==3]=(0,-.6,-.8) if K!='fox' else (0,-.35,-1)
        if K=='bear':d[bn==0]=(0,-.7,-.7)
    elif K in('duck','swan','egret'):d[bn>=1]=(0,-.9,-.45)
    d+= (np.c_[vn(p*18/R),vn(p*18/R+9),vn(p*18/R+31)]-.5)*(.9 if style=='hair' else .25)+RNG.normal(0,.12 if style=='hair' else .05,(NN,3))
    d=nz(d-n*(d*n).sum(1)[:,None]);s=np.cross(n,d);ln=L*f**.7*(.7+.6*RNG.random(NN))
    if K=='fox':ln=np.where(bn==3,ln*2.0,ln)
    if K in('finch','macaw','egret'):hd=p[:,2]>.24;ln*=np.where(hd,.42,1)
    if K in('duck','swan'):ln*=np.where(bn>=1,.30,1)
    wd=Wd*(ln/L)**(.35 if style=='hair' else 1)
    if style=='hair':
        # locks: neighbours lean together
        cl=(np.c_[vn(p*70/R+3),vn(p*70/R+17),vn(p*70/R+51)]-.5);cl-=n*(cl*n).sum(1)[:,None]
        ts=np.array([0,.4,.75,1.]);ws=np.array([1,.95,.6,.06]);V=[];sh=[]
        for t0,w0 in zip(ts,ws):
            q=p+d*(ln*t0)[:,None]*.95+n*(ln*LIE*np.sin(t0*2.2))[:,None]+cl*(ln*1.1*t0*t0)[:,None]
            for k in(-.5,.5):V.append(q+s*(wd*w0*k)[:,None]);sh.append(.62+.62*t0)
        m=8;V=np.stack(V,1);sh=np.array(sh);tone=1+VAR*(RNG.random(NN)*2-1);dk=RNG.random(NN)<.10;tone[dk]*=.55
        col=c[:,None]*(sh[None,:,None])*tone[:,None,None];idx=np.array([[0,2,3,1],[2,4,5,3],[4,6,7,5]]);uv=np.tile(np.array([[-1,-1]]*m),(NN,1,1))
    else:
        ts=np.array([0,.3,.6,.85,1.]);ws=np.array([.5,.95,1,.72,.22])if style=='plume'else np.array([.6,1,1,.75,.3]);V=[];uv0=[];sh=[]
        for t0,w0 in zip(ts,ws):
            for k in(-1,-.5,0,.5,1):
                q=p+d*(ln*(t0-.25))[:,None]+n*(ln*(LIE*t0+.02)-np.abs(k)**2*wd*.16)[:,None];V.append(q+s*(wd*w0*k*.5)[:,None]);uv0.append((k*.5+.5,t0));sh.append((.70+.42*t0)*(1 if abs(k)<.9 else 1.10)*(.90 if k==0 and style=='plume' else 1)*(1.12 if t0>.95 else 1))
        m=25;V=np.stack(V,1);sh=np.array(sh);tone=1+VAR*(RNG.random(NN)*2-1);col=c[:,None]*sh[None,:,None]*tone[:,None,None];uv=np.tile(np.array(uv0),(NN,1,1));idx=np.array([[a*5+b,a*5+b+5,a*5+b+6,a*5+b+1]for a in range(4)for b in range(4)])
    return mesh('coat',V.reshape(-1,3),(np.arange(NN)[:,None,None]*m+idx[None]).reshape(-1,4),np.clip(col,0,4).reshape(-1,3),uv.reshape(-1,2))
if style:obs.append(coat())
mt=bpy.data.materials.new('m');mt.use_nodes=True;nt=mt.node_tree;nt.nodes.clear();nw=nt.nodes.new;ou=nw('ShaderNodeOutputMaterial');em=nw('ShaderNodeEmission');at=nw('ShaderNodeAttribute');at.attribute_name='Col';au=nw('ShaderNodeAttribute');au.attribute_name='Uv'
if style in('plume','scale'):
    sx=nw('ShaderNodeSeparateXYZ');nt.links.new(au.outputs['Vector'],sx.inputs[0])
    def M(op,a,b=None):
        x=nw('ShaderNodeMath');x.operation=op
        for i,v in enumerate((a,b)):
            if v is None:continue
            if hasattr(v,'default_value')or hasattr(v,'links'):nt.links.new(v,x.inputs[i])
            else:x.inputs[i].default_value=v
        return x.outputs[0]
    ax=M('ABSOLUTE',M('SUBTRACT',sx.outputs[0],.5));barb=M('SINE',M('MULTIPLY',M('SUBTRACT',sx.outputs[1],M('MULTIPLY',ax,.9)),150. if style=='plume' else 60.));sc=M('ADD',M('MULTIPLY',barb,.11 if style=='plume' else .05),1.)
    vm=nw('ShaderNodeVectorMath');vm.operation='SCALE';nt.links.new(at.outputs['Color'],vm.inputs[0]);nt.links.new(sc,vm.inputs['Scale']);nt.links.new(vm.outputs[0],em.inputs[0])
else:nt.links.new(at.outputs['Color'],em.inputs[0])
nt.links.new(em.outputs[0],ou.inputs[0])
for o in obs:o.data.materials.append(mt)
# ---- the game model, unwrapped
low=mesh('low',lo['p'],lo['i']);low.data.normals_split_custom_set_from_vertices(lo['n'].tolist())
bpy.context.view_layer.objects.active=low;low.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=.006,area_weight=.4);bpy.ops.uv.pack_islands(margin=.006);bpy.ops.object.mode_set(mode='OBJECT')
RES=int(os.environ.get('RES',dict(finch=512,macaw=512,egret=512,fish=512,duckling=512,frog=512).get(K,1024)))
S.render.engine='CYCLES';S.cycles.use_denoising=False;S.cycles.max_bounces=0
try:
    if not os.environ.get('GPU'):raise Exception('use the processor')
    PR=bpy.context.preferences.addons['cycles'].preferences;PR.compute_device_type='METAL';PR.get_devices()
    for d in PR.devices:d.use=True
    S.cycles.device='GPU'
except Exception as e:print('cpu',e)
lm=bpy.data.materials.new('l');lm.use_nodes=True;tn=lm.node_tree.nodes.new('ShaderNodeTexImage');lm.node_tree.nodes.active=tn;low.data.materials.append(lm)
ext={'hair':L*LIE*1.6+.004*R,'plume':L*LIE*1.3+.006*R,'scale':L*LIE*1.3+.006*R,None:.012*R}[style]
if K=='fox':ext*=1.4
B=S.render.bake;B.use_selected_to_active=True;B.cage_extrusion=ext;B.max_ray_distance=ext*2.6;B.margin=10
if not hasattr(low.data,'uv_layers'):sys.exit(1)
px={}
S.world=bpy.data.worlds.new('w');S.world.light_settings.distance=L*2.2 if style else .05*R
for typ,sp,srgb in(('EMIT',12,1),('NORMAL',10,0),('AO',24,0)):
    im=bpy.data.images.new(typ,RES,RES,float_buffer=True);im.colorspace_settings.name='Non-Color' if not srgb else 'Linear Rec.709';tn.image=im;S.cycles.samples=sp
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    low.select_set(True);bpy.context.view_layer.objects.active=low
    bpy.ops.object.bake(type=typ);a=np.empty(RES*RES*4,'f');im.pixels.foreach_get(a);px[typ]=a.reshape(RES,RES,4)
def save(n,rgb):
    im=bpy.data.images.new(n,RES,RES);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.c_[np.clip(rgb,0,1).reshape(-1,3),np.ones(RES*RES)].astype('f').ravel());im.filepath_raw=HERE+'/out/%s.png'%n;im.file_format='PNG';im.save()
c=np.clip(px['EMIT'][...,:3],0,1);save('an_%s_c'%K,np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055))
n=px['NORMAL'][...,:3].copy();n[...,2]=np.clip(px['AO'][...,0],0,1)*(.5 if style in('plume','scale') else 1)+(.5 if style in('plume','scale') else 0);save('an_%s_n'%K,n)
# ---- export: vertices split where the unwrap is cut
me=low.data;vi=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',vi);uv=np.empty(len(me.loops)*2,'f');me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
key=np.c_[vi,np.round(uv*8192)];u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();src=vi[ix];U=uv[ix];first=np.zeros(len(lo['p']),'i');first[src[::-1]]=np.arange(len(src))[::-1]
V=dict(p=lo['p'][src],n=lo['n'][src],c=np.sqrt(lo['c'][src]),e=lo['e'][src],b=lo['b'][src],u=U);I=inv.reshape(-1,3);J=first[lo['j']]
# ---- wings and tail, one feather at a time
if K in('finch','macaw','egret'):
    big={'finch':1.,'macaw':1.10,'egret':1.12}[K];fid=[0]
    def feather(b,d,ln,w,nrm,col,seg=4,camb=.10,sweep=0.,sd=1,bone=1,curl=0.,tip=1.,bar=0,rnd=.25):
        d=np.array(d,float);d/=np.linalg.norm(d);nrm=np.array(nrm,float);nrm-=d*(nrm@d);nrm/=np.linalg.norm(nrm);s=np.cross(nrm,d);o=[];fid[0]+=1
        for a in range(seg+1):
            t=a/seg;wt=w*(.42+.58*min(1,t*3.2))*(1 if t<.7 else 1-(1-rnd)*((t-.7)/.3)**1.6);c=np.array(b)+d*ln*t+s*sweep*ln*t*t-nrm*curl*ln*t*t
            for k in(-1,0,1):
                kk=k*(.36 if k==sd else .64 if k else 0);o.append((c+s*wt*kk-nrm*abs(kk)*w*camb,nz(nrm+s*k*.28),np.array(col)*(1 if t<.55 else 1-(1-tip)*(t-.55)/.45)if not(bar and t>.8)else np.ones(3),(0,1.),(bone,0,0),(2+2*fid[0]+(k+1)/2*.98+.01,t)))
        f=[]
        for a in range(seg):
            for k in(0,1):q=a*3+k;f+=[(q,q+1,q+3),(q+3,q+1,q+4)]
        return o,f
    def wing(det):
        A=[];lerp=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t
        for sg in(1,-1):
            sh,wr,hd=(.09,.045,.06),(.50,.050,.17),(.75,.045,.09);up=(0,1,0);W=(0,0,1);X=lambda v:np.array(v)*np.array([sg,1,1])
            def put(b,ang,ln,w,y,**k):
                a=math.radians(ang);d=(math.sin(a),-.03,-math.cos(a));A.append(feather(X(np.array(b)+(0,y,0)),X(d),ln*big,w*big,(sg*.10*math.cos(a)*0,1,0),k.pop('col',W),sd=-sg,**k))
            n=10 if det else 7
            for i in range(n):t=i/(n-1);put(lerp(wr,hd,t),lerp(14,74,t**.85),(.40+.17*math.sin(min(1,t*1.25)*1.57)-.10*max(0,t-.8)*5*.6)*(1.04 if K!='finch' else 1),.105 if det else .15,-.012-.0022*i,seg=5 if det else 2,tip=.35,sweep=-.05*sg,curl=.05)
            n=10 if det else 6
            for i in range(n):t=i/(n-1);put(lerp(sh,wr,t),lerp(-6,12,t),(.33+.05*t)*(1.18 if K!='finch' else 1),.105 if det else .17,-.008-.0014*i,seg=4 if det else 2,tip=.6,rnd=.55,curl=.10)
            n=11 if det else 6
            for i in range(n):t=i/(n-1);put(lerp(sh,wr,t),lerp(-4,14,t),.19,.090 if det else .14,.006-.0012*i,seg=3 if det else 1,rnd=.6,bar=K=='finch',curl=.12)
            for i in range(8 if det else 0):t=i/7;put(lerp(wr,hd,t*.92),lerp(18,66,t),.20,.075,.004-.0014*i,seg=3,rnd=.5,tip=.7,curl=.08)
            if det:
                for i in range(11):t=i/10;put(lerp(sh,wr,t)+(0,0,.025),lerp(0,16,t),.125,.080,.020-.0010*i,seg=2,rnd=.7,curl=.16)
                for i in range(13):t=i/12;put(lerp(sh,wr,t)+(0,0,.060),lerp(4,20,t),.095,.070,.030-.0008*i,seg=2,rnd=.75,curl=.2)
                for i in range(7):t=i/6;put(lerp(wr,hd,t)+(0,0,.020),lerp(24,66,t),.100,.055,.018-.001*i,seg=2,rnd=.7,curl=.15)
        n=10 if det else 5
        for i in range(n):
            q=(i-(n-1)/2)/((n-1)/2);a=abs(q);ln={'finch':.36+.05*a,'macaw':1.05-.72*a**.8,'egret':.30-.05*a}[K];an=math.radians({'finch':17,'macaw':9,'egret':20}[K]*q)
            A.append(feather((q*.035,.012-.006*a,-.24),(math.sin(an),-.02,-math.cos(an)),ln,(.085 if K!='macaw'else .075)*(1 if det else 1.7),(q*.15,1,0),(0,0,1),seg=5 if det else 2,sd=1 if q>0 else -1,bone=0,tip=.55,rnd=.45,curl=.04))
        o=[];f=[]
        for v,t in A:f+=[tuple(len(o)+x for x in y)for y in t];o+=v
        return o,f
    n0=len(V['p'])
    for det in(1,0):
        o,f=wing(det);m=len(V['p'])
        for q,k in enumerate(('p','n','c','e','b','u')):V[k]=np.concatenate([V[k],np.array([x[q]for x in o],float)])
        f=np.array(f)+m
        if det:I=np.concatenate([I,f])
        else:J=np.concatenate([J,f])
R1=float(np.abs(V['p']).max());E=lambda a,t:base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode();q8=lambda a:np.clip(np.round(a*255),0,255)
json.dump(dict(R=R1,bones=D['lo']['bones'],p=E(np.round(V['p']/R1*32767),'<i2'),o=E(np.round(nz(V['n'])*127),'i1'),c=E(q8(V['c']),'u1'),e=E(q8(V['e']),'u1'),b=E(V['b'],'u1'),u=E(V['u'],'<f4'),i=E(I,'<u2'),j=E(J,'<u2')),open(HERE+'/../src/fauna/%s.json'%K,'w'),separators=(',',':'))
print('DONE',K,'verts',len(V['p']),'tris',len(I),'far',len(J),'coat',NN)
