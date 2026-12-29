# Plant atlas: real leaf geometry rendered straight on, colour+AO and normals.
import bpy, numpy as np, sys, os, math
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(OUT,exist_ok=True)
RES=int(os.environ.get('RES','4096')); SPP=int(os.environ.get('SPP','24'))
R=np.random.default_rng(7)
def nrm(v): v=np.asarray(v,float); return v/(np.linalg.norm(v)+1e-9)
class Cell:
    def __init__(s): s.v=[];s.f=[];s.c=[];s.uv=[];s.n=0
    def add(s,v,f,c,uv):
        s.v.append(np.asarray(v,float));s.f+= [tuple(i+s.n for i in q) for q in f];s.c.append(np.asarray(c,float));s.uv.append(np.asarray(uv,float));s.n+=len(v)
    def leaf(s,p,d,up,L,W,col,curl=.3,fold=.35,prof='leaf',seg=7,lob=0,tip=None):
        s.L=getattr(s,'L',[]);s.L.append((s.n,seg,tuple(np.asarray(col,float))));d=nrm(d);x=nrm(np.cross(d,up));z=np.cross(x,d);p=np.asarray(p,float);v=[];c=[];uv=[];pos=p.copy();ang=0
        for i in range(seg+1):
            t=i/seg
            w={'leaf':math.sin(math.pi*min(1,t**.72))**.8*(1-.25*t),'oval':math.sin(math.pi*t**.9)**.55,'blade':(1-t)**.6*(.6+.4*min(1,t*6)),'petal':math.sin(math.pi*min(1,.08+.84*t**1.5))**.6,'heart':(min(1,t*7)**.5)*(1-t)**.62*1.15,'round':math.sqrt(max(0,1-(2*t-1)**2))}[prof]
            if i==seg and prof not in('petal',):w=.02
            if lob:w*=1+lob*math.cos(t*seg*math.pi)
            dd=d*math.cos(ang)-z*math.sin(ang);zz=z*math.cos(ang)+d*math.sin(ang)
            for k in(-1,0,1):
                v.append(pos+x*k*w*W/2+zz*abs(k)*w*W/2*fold);uv.append((k,t));cc=np.array(col)if tip is None else np.array(col)*(1-t)+np.array(tip)*t;c.append(cc*(1.1 if k==0 else 1.))
            pos=pos+dd*L/seg;ang+=curl/seg
        f=[]
        for i in range(seg):
            a=i*3
            f+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
        s.add(v,f,c,uv);return pos
    def tube(s,pts,r0,r1,col):
        pts=np.asarray(pts,float);v=[];n=len(pts);s.T=getattr(s,'T',[]);s.T.append((pts.copy(),r0,r1,tuple(col)))
        for i,p in enumerate(pts):
            d=nrm(pts[min(i+1,n-1)]-pts[max(i-1,0)]);x=nrm(np.cross(d,(0,0,1)+R.normal(0,.01,3)));z=np.cross(x,d);r=r0+(r1-r0)*i/(n-1)
            for k in range(5):
                a=k*math.tau/5;v.append(p+(x*math.cos(a)+z*math.sin(a))*r)
        f=[(i*5+k,i*5+(k+1)%5,i*5+5+(k+1)%5,i*5+5+k)for i in range(n-1)for k in range(5)]
        s.add(v,f,[col]*len(v),[(9,0)]*len(v))
    def disc(s,p,nr,r,col,dome=.4):
        nr=nrm(nr);x=nrm(np.cross(nr,(.3,1,.2)));y=np.cross(nr,x);p=np.asarray(p,float);v=[p+nr*r*dome];f=[]
        for j in(1,2):
            for k in range(10):
                a=k*math.tau/10;v.append(p+(x*math.cos(a)+y*math.sin(a))*r*j/2+nr*r*dome*(1-(j/2)**2))
        for k in range(10):
            f.append((0,1+k,1+(k+1)%10));f.append((1+k,11+k,11+(k+1)%10,1+(k+1)%10))
        s.add(v,f,[np.array(col)*R.uniform(.7,1.2)for _ in v],[(9,0)]*len(v))
def var(c,a=.18): 
    c=np.array(c,float);k=R.normal(1,a);h=R.normal(0,a*.5);return np.clip(c*k*np.array([1+h,1,1-h]),.004,.95)
def curve(p,d,L,n=10,bend=(0,0,0),j=.05):
    p=np.array(p,float);d=nrm(d);o=[p.copy()]
    for i in range(n):
        d=nrm(d+np.array(bend)/n+R.normal(0,j,3)*(1,1,.6));p=p+d*L/n;o.append(p.copy())
    return np.array(o)
WOOD=(.09,.06,.04);GST=(.12,.2,.04)
def branch(col,LL,LW,twigs=11,per=9,prof='leaf',young=None,spread=.85,lob=0,wood=WOOD):
    c=Cell();m=curve((0,0,0),(0,1,0),1,14,(R.normal(0,.3),0,.1));c.tube(m,.011,.004,wood)
    for i in range(twigs):
        t=.12+.86*i/(twigs-1);b=m[int(t*14)];sd=-1 if i%2 else 1;L=spread*(1-.62*t)*R.uniform(.75,1.15)
        tw=curve(b,(sd*(1.2-.6*t),.35+.5*t,R.normal(0,.35)),L,8,(0,.3,R.normal(0,.4)));c.tube(tw,.005,.002,wood)
        for j in range(per):
            u=.1+.9*j/(per-1);q=tw[min(8,int(u*8))];d=nrm(tw[-1]-tw[0]);s2=-1 if j%2 else 1;px=np.array((-d[1],d[0],0))*s2
            k=young if young is not None and u>.72 else col
            c.leaf(q,d*.75+px*R.uniform(.5,1)+(0,-.12,R.normal(0,.35)),nrm((R.normal(0,.45),R.normal(.1,.4),1)),LL*R.uniform(.7,1.15),LW*R.uniform(.8,1.1),var(k),R.uniform(.1,.9),R.uniform(.15,.5),prof,lob=lob)
    return c
def strand(col,LL,LW,n=5,per=34,w=.18,prof='leaf',big=0):
    c=Cell()
    for a in range(n):
        x=(a-(n-1)/2)*w/max(1,n-1)*2;m=curve((x*.4,0,R.normal(0,.04)),(x*.5+R.normal(0,.04),1,0),1*R.uniform(.72,1),18,(0,0,0),.035);c.tube(m,.004,.0015,(.14,.15,.04))
        for j in range(per):
            t=(j+R.random())/per;q=m[int(t*18)];s=-1 if j%2 else 1
            c.leaf(q,(s*R.uniform(.35,.9),R.uniform(.6,1.0),R.normal(0,.5)),nrm((R.normal(0,.5),0,1)),LL*R.uniform(.7,1.2),LW*R.uniform(.8,1.1),var(col),R.uniform(-.2,.6),.25,prof)
    return c
def blades(c,n,h,w,col,tip,sp=.3,x0=0):
    for i in range(n):
        x=R.normal(0,sp*.4);c.leaf((x+x0,0,R.normal(0,.08)),(x*1.1+R.normal(0,.22),1,R.normal(0,.3)),(R.normal(0,.6),0,1),h*R.uniform(.45,1),w*R.uniform(.7,1.2),var(col),R.normal(0,.7),.3,'blade',9,tip=var(tip))
def fl(c,p,nr,rad,np_,col,ctr,cr=.25,W=.6,prof='petal',lay=1,cup=.25):
    nr=nrm(nr);x=nrm(np.cross(nr,(.2,1,.1)));y=np.cross(nr,x);o=R.random()*6
    for l in range(lay):
        for k in range(np_):
            a=o+(k+l*.5)*math.tau/np_;d=x*math.cos(a)+y*math.sin(a);c.leaf(p,d+nr*(cup+l*.35),nr,rad*(1-.18*l)*R.uniform(.9,1.06),rad*W,var(col,.09),R.uniform(-.1,.5),.12,prof,5)
    c.disc(np.asarray(p)+nr*rad*.05,nr,rad*cr,ctr)
def flowers(kind):
    c=Cell();blades(c,26,.5,.022,(.09,.2,.025),(.2,.36,.06),.5)
    n={'daisy':11,'poppy':7,'butter':15,'blue':12}[kind]
    for i in range(n):
        x=((i+.5)/n-.5)*.9+R.normal(0,.03);h=R.uniform(.42,1);m=curve((x*.6,0,R.normal(0,.06)),(x*.5,1,R.normal(0,.1)),h,9,(0,0,.2),.06);c.tube(m,.0045,.003,GST);p=m[-1];nr=(R.normal(0,.4),.55,1)
        if kind=='daisy':fl(c,p,nr,.075,15,(.86,.86,.82),(.8,.46,.02),.32,.3)
        if kind=='poppy':fl(c,p,nr,.11,5,(.78,.035,.012),(.02,.015,.02),.2,1.15,lay=2,cup=.5)
        if kind=='butter':fl(c,p,nr,.05,5,(.92,.62,.01),(.75,.5,.02),.3,.95,cup=.5)
        if kind=='blue':fl(c,p,nr,.062,6,(.1,.13,.72),(.75,.6,.1),.2,.75,lay=2,cup=.35)
        for j in range(4):
            q=m[1+j];c.leaf(q,(R.choice((-1,1)),.8,R.normal(0,.4)),(0,.2,1),.13,.028,var((.08,.19,.03)),.5,.3)
    return c
def foxglove():
    c=Cell();blades(c,8,.3,.03,(.08,.18,.03),(.17,.3,.06),.5)
    for i in range(5):
        x=(i-2)*.17;h=R.uniform(.72,1);m=curve((x*.7,0,0),(x*.3,1,0),h,20,(0,0,0),.03);c.tube(m,.008,.003,GST);col=[(.62,.12,.42),(.5,.12,.6),(.75,.3,.55)][i%3]
        for j in range(8):c.leaf(m[1+j//3],(R.normal(0,1),.45,R.normal(0,.6)),(0,.3,1),.17,.06,var((.07,.17,.03)),.7,.3)
        for j in range(30):
            t=.32+.66*j/30;q=m[int(t*20)];a=R.uniform(-1.4,1.4);d=(math.sin(a),-.45,math.cos(a)*.8);s=1.15-t*.85
            for k in(-1,1):c.leaf(q,np.array(d)+(k*.16,0,0),(0,1,.4),.085*s,.055*s,var(col,.1),.3,.5,'petal',4,tip=np.minimum(1,np.array(col)*1.5))
    return c
def fern():
    c=Cell()
    for i in range(9):
        a=(i-4)*.36+R.normal(0,.06);L=R.uniform(.7,1);m=curve((0,0,0),(math.sin(a),math.cos(a)*.9+.25,R.uniform(.0,.5)),L,22,(math.sin(a)*.8,-.7*abs(math.sin(a))-.1,.1),.012);c.tube(m,.006,.002,(.13,.16,.04));k=var((.085,.22,.03),.15)
        for j in range(2,22):
            t=j/22;d=nrm(m[j]-m[j-1]);px=nrm(np.cross(d,(0,0,1)));l=.2*math.sin(math.pi*min(1,.12+t*.9))**.8
            for s in(-1,1):c.leaf(m[j],px*s+d*.45,(0,.1,1),l,.034,var(k,.1),.35,.25,'blade',6,lob=.32)
    return c
def bigleaf():
    c=Cell()
    for i in range(15):
        a=(i-7)*.2+R.normal(0,.1);L=R.uniform(.25,.62);m=curve((0,0,R.normal(0,.05)),(math.sin(a),math.cos(a),R.uniform(0,.4)),L,8,(0,0,.1),.02);c.tube(m,.009,.006,(.16,.22,.06))
        c.leaf(m[-1],(math.sin(a)*1.3,.5,.5),(R.normal(0,.25),.55,1),R.uniform(.26,.4),R.uniform(.2,.3),var((.075,.21,.035),.13),R.uniform(.4,1),.16,'heart',10,lob=.03)
    return c
def pads():
    c=Cell()
    for i in range(8):
        a=i*2.4;r=.42*math.sqrt(i/8);r0=R.uniform(.12,.17);p=np.array((math.cos(a)*r,.5+math.sin(a)*r,i*.003))
        for k in range(14):
            b=.25+k*(math.tau-.5)/14+a;c.leaf(p,(math.cos(b),math.sin(b),.02),(0,0,1),r0,r0*.52,var((.09,.23,.05),.05),.05,.03,'petal',5)
    for p in((.12,.55,.05),(-.22,.72,.05)):fl(c,p,(.1,.1,1),.1,11,(.9,.55,.68),(.9,.6,.05),.25,.42,lay=3,cup=.35)
    return c
def grass(tall):
    c=Cell()
    if tall:
        blades(c,60,1,.02,(.075,.17,.02),(.27,.38,.09),.36)
        for i in range(9):
            x=R.normal(0,.2);m=curve((x*.5,0,0),(x*.7,1,0),R.uniform(.8,1),14,(R.normal(0,.4),0,0),.03);c.tube(m,.003,.002,(.3,.32,.12))
            for j in range(26):c.leaf(m[8+j//5],(R.normal(0,.5),1,R.normal(0,.4)),(0,0,1),.05,.012,var((.42,.36,.17)),.2,.2)
    else:
        blades(c,120,.8,.024,(.06,.16,.018),(.2,.36,.05),.55)
        for i in range(16):
            p=(R.uniform(-.42,.42),R.uniform(.12,.3),.1)
            for k in range(3):a=k*2.1+R.random();c.leaf(p,(math.cos(a),math.sin(a),.2),(0,0,1),.05,.05,var((.07,.2,.03)),.1,.15,'petal',4)
    return c
def frond():
    c=Cell();m=curve((0,0,0),(0,1,0),1,30,(.05,0,.05),.004);c.tube(m,.011,.002,(.2,.26,.07));k=(.075,.2,.028)
    for j in range(66):
        t=.10+.89*j/65;q=m[min(30,int(t*30))]+(m[min(30,int(t*30)+1)]-m[min(30,int(t*30))])*(t*30%1);s=-1 if j%2 else 1;l=.36*math.sin(math.pi*min(1,.14+t*.80))**.6
        c.leaf(q,(s*1,.62+t*.9,R.normal(.0,.16)),(s*-.25,.1,1),l*R.uniform(.9,1.06),.034,var(k,.1),R.uniform(.2,.6),.45,'blade',7,tip=var((.13,.27,.04),.1))
    return c
def sheet(c,P,D,X,Z,wf,shift,col,tip,cup,vt,rows=110,cols=9,wave=0):
    # one leaf blade as a real surface; wf(t,side) is its half width
    for sd in(-1,1):
        v=[];cc=[];uv=[]
        for i in range(rows+1):
            t=i/rows;w=wf(t,sd)
            for k in range(cols+1):
                f=k/cols;tt=min(1,t+shift*f*(1-t)*w/ max(1e-3,wf(.4,1)))
                p,d,x,z=P(tt),D,X,Z
                v.append(p+x*sd*w*f+z*(cup*w*f**1.5+wave*f*f*math.sin(t*34+sd)*w));uv.append((sd*f,t*vt));cc.append((np.array(col)*(1-f*.5)+np.array(tip)*f*.5)*(1.12 if k==0 else 1))
        F=[(i*(cols+1)+k,i*(cols+1)+k+1,(i+1)*(cols+1)+k+1,(i+1)*(cols+1)+k)for i in range(rows)for k in range(cols)]
        c.add(v,F,cc,uv)
def banana():
    c=Cell();m=curve((0,0,0),(0,1,0),1,30,(.06,0,0),.003);c.tube(m,.015,.003,(.27,.36,.10))
    def P(t):
        u=(.12+.88*t)*30;i=min(29,int(u));return m[i]+(m[i+1]-m[i])*(u-i)
    cuts={s:[(x,R.uniform(.25,.8),R.uniform(.004,.013))for x in sorted(R.uniform(.12,.93,7))]for s in(-1,1)}
    def wf(t,s):
        w=.172*max(0,math.sin(math.pi*min(1,.03+t*.97)))**.5
        for x,dp,wd in cuts[s]:w*=1-dp*math.exp(-((t-x)/wd)**2)
        return max(w,.001)
    sheet(c,P,np.array((0,1.,0)),np.array((1.,0,0)),np.array((0,0,1.)),wf,.10,(.085,.235,.03),(.13,.29,.045),.18,5,rows=260,wave=.05)
    return c
def monstera():
    c=Cell()
    for i in range(9):
        a=(i-4)*.33+R.normal(0,.08);L=R.uniform(.28,.72);m=curve((0,0,R.normal(0,.04)),(math.sin(a),math.cos(a),R.uniform(0,.3)),L,8,(0,0,.1),.02);c.tube(m,.009,.006,(.14,.2,.05));p=m[-1];d=nrm((math.sin(a)*1.5,.25-.5*abs(math.sin(a)),.3));u=nrm((R.normal(0,.2),.5,1));x=nrm(np.cross(d,u));z=np.cross(x,d);S=R.uniform(.30,.42);k=var((.045,.155,.03),.13);o=R.uniform(0,1)
        def wf(t,s,S=S,o=o):
            w=S*.56*min(1,(t+.02)*9)**.5*max(0,1-t)**.55
            q=abs(((t*6.2+o*.3+(.2 if s>0 else 0))%1)-.5);n=math.exp(-((q)/.085)**2)*(1 if .14<t<.86 else 0)
            return max(w*(1-.68*n),.001)
        sheet(c,lambda t,p=p,d=d,z=z,S=S:p-d*S*.12+d*S*1.15*t-z*S*.32*t*t,d,x,z,wf,.30,k,np.array(k)*1.35,-.10,1.3,rows=130)
    return c
def helico():
    c=Cell()
    for i in range(11):
        a=(i-5)*.17+R.normal(0,.05);c.leaf((a*.12,0,-.05),(math.sin(a),1,R.normal(0,.1)),(R.normal(0,.3),0,1),R.uniform(.5,.86),.13,var((.06,.18,.028),.12),R.uniform(.2,.8),.25,'oval',10)
    for i in range(4):
        x=(i-1.5)*.2;h=R.uniform(.72,1);m=curve((x*.5,0,.06),(x*.75,1,.05),h,16,(0,0,0),.02);c.tube(m,.009,.006,(.35,.08,.02))
        for j in range(8):
            q=m[8+j];s=-1 if j%2 else 1;l=.17*(1-.07*j)
            for z in(0,.012):c.leaf(q+(0,0,z),(s*1,.62,.1),(-s*.5,.8,.6),l,.062,var((.82,.05,.012),.08),-.3,.7,'petal',6,tip=(.95,.55,.02))
    return c
JUN=os.environ.get('SET')=='jungle';GR=2 if JUN else 4;PRE='jun' if JUN else 'leaf'
cells=[frond(),banana(),monstera(),helico()] if JUN else [branch((.085,.235,.022),.17,.085,young=(.2,.4,.04)),branch((.06,.17,.022),.135,.062,13,11,'oval',young=(.12,.28,.03)),
 branch((.035,.105,.022),.1,.055,15,12,'oval',young=(.08,.2,.03),spread=.78),strand((.13,.25,.035),.13,.02,7,42,.3),
 strand((.055,.16,.025),.095,.085,5,30,.26,'heart'),fern(),grass(0),grass(1),flowers('daisy'),flowers('poppy'),flowers('butter'),flowers('blue'),foxglove(),bigleaf(),
 branch((.13,.3,.025),.12,.07,14,11,'oval',young=(.3,.5,.05),spread=.78),pads()]
if os.environ.get('DUMP'):
    # the very same leaves as real geometry, for plants close to the camera
    import base64,struct,json
    out={}
    for i in(0,1,2,3,4,14):
        c=cells[i];v=np.concatenate(c.v);lo=v.min(0);hi=v.max(0);s=.965/max(hi[0]-lo[0],hi[1]-lo[1]);mx=(lo[0]+hi[0])/2;zc=np.median(v[:,2])
        q=(v-(mx,lo[1],zc))*s+(.5,.0175,0);P=[];K=[]
        for(a,seg,col)in c.L:
            r=[0,2,5,7]if seg==7 else[0,seg//3,2*seg//3,seg]
            idx=[a+r[0]*3+1]+[a+r[1]*3+k for k in range(3)]+[a+r[2]*3+k for k in range(3)]+[a+r[3]*3+1]
            P+=[q[j]for j in idx];K.append(col)
        S=[]
        for pts,r0,r1,col in c.T:
            e=max(1,len(pts)//4);ii=list(range(0,len(pts),e));ii=ii if ii[-1]==len(pts)-1 else ii+[len(pts)-1]
            S.append([[round(float(x),4)for x in((pts[j]-(mx,lo[1],zc))*s+(.5,.0175,0))]+[round(float((r0+(r1-r0)*j/(len(pts)-1))*s),5)]for j in ii])
        P=np.clip(np.array(P)*16000,-32000,32000).astype('<i2');K=(np.sqrt(np.clip(np.array(K),0,1))*255).astype('u1')
        out[i]={'n':len(K),'p':base64.b64encode(P.tobytes()).decode(),'c':base64.b64encode(K.tobytes()).decode(),'s':S}
        print('cell',i,'leaves',len(K))
    open(os.path.join(OUT,'../../src/twigs.json'),'w').write(json.dumps(out,separators=(',',':')));print('DUMPED');sys.exit(0)
V=[];F=[];C=[];U=[];n=0
for i,c in enumerate(cells):
    v=np.concatenate(c.v);lo=v.min(0);hi=v.max(0);s=.965/max(hi[0]-lo[0],hi[1]-lo[1]);mx=(lo[0]+hi[0])/2
    v=(v-(mx,lo[1],0))*s+(i%GR-(GR-1)/2,-(i//GR)+(GR-1)/2-.4825,0)
    V.append(v);F+=[tuple(k+n for k in f)for f in c.f];C.append(np.concatenate(c.c));U.append(np.concatenate(c.uv));n+=len(v)
V=np.concatenate(V);C=np.concatenate(C);U=np.concatenate(U);print('verts',len(V),'faces',len(F))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
me=bpy.data.meshes.new('p');me.from_pydata(V.tolist(),[],F);me.polygons.foreach_set('use_smooth',[True]*len(F))
a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype('f').ravel())
b=me.attributes.new('Lf','FLOAT_VECTOR','POINT');b.data.foreach_set('vector',np.c_[U,np.zeros(len(U))].astype('f').ravel())
o=bpy.data.objects.new('p',me);S.collection.objects.link(o)
def mat(kind):
    m=bpy.data.materials.new(kind);m.use_nodes=True;t=m.node_tree;N=t.nodes;N.clear();L=t.links;out=N.new('ShaderNodeOutputMaterial');em=N.new('ShaderNodeEmission');L.new(em.outputs[0],out.inputs[0])
    def math_(op,a,b=None):
        k=N.new('ShaderNodeMath');k.operation=op
        for i,x in enumerate((a,b)):
            if x is None:continue
            if isinstance(x,(int,float)):k.inputs[i].default_value=x
            else:L.new(x,k.inputs[i])
        return k.outputs[0]
    B=N.new('ShaderNodeAttribute');B.attribute_name='Lf';sp=N.new('ShaderNodeSeparateXYZ');L.new(B.outputs['Vector'],sp.inputs[0]);ax=math_('ABSOLUTE',sp.outputs[0])
    isl=math_('LESS_THAN',ax,1.5);g=N.new('ShaderNodeNewGeometry')
    def sm(x,a,b):
        k=N.new('ShaderNodeMapRange');k.interpolation_type='SMOOTHSTEP';L.new(x,k.inputs['Value']);k.inputs['From Min'].default_value=a;k.inputs['From Max'].default_value=b;return k.outputs['Result']
    def noise(sc,det=3):
        k=N.new('ShaderNodeTexNoise');L.new(g.outputs['Position'],k.inputs['Vector']);k.inputs['Scale'].default_value=sc;k.inputs['Detail'].default_value=det;return k.outputs[0]
    mid=sm(ax,.10,.025);ph=math_('MULTIPLY',math_('SUBTRACT',sp.outputs[1],math_('MULTIPLY',ax,.16)),50);side=math_('MULTIPLY',sm(math_('SINE',ph),.80,.98),sm(ax,1.,.55))
    vo=N.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=75 if JUN else 130;L.new(g.outputs['Position'],vo.inputs['Vector']);net=sm(vo.outputs['Distance'],.10,.02)
    if kind=='col':
        A=N.new('ShaderNodeAttribute');A.attribute_name='Col'
        big=noise(9);fine=noise(60,4);spot=sm(noise(34,2),.70,.76);edge=sm(ax,.86,1.)
        k=math_('ADD',.93,math_('MULTIPLY',isl,math_('ADD',math_('ADD',math_('MULTIPLY',mid,.42),math_('MULTIPLY',side,.24)),math_('ADD',math_('MULTIPLY',net,.10),math_('ADD',math_('MULTIPLY',math_('SUBTRACT',big,.5),.55),math_('MULTIPLY',math_('SUBTRACT',fine,.5),.40))))))
        ao=N.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.12;ao.samples=8;k=math_('MULTIPLY',k,math_('ADD',.3,math_('MULTIPLY',ao.outputs['AO'],.78)))
        mx=N.new('ShaderNodeVectorMath');mx.operation='SCALE';L.new(A.outputs['Color'],mx.inputs[0]);L.new(k,mx.inputs['Scale'])
        # dry spots and a slightly yellow rim
        br=N.new('ShaderNodeVectorMath');br.operation='MULTIPLY_ADD';L.new(mx.outputs[0],br.inputs[0]);br.inputs[1].default_value=(1.55,.86,.8);br.inputs[2].default_value=(.012,.004,0)
        w=N.new('ShaderNodeMix');w.data_type='VECTOR';L.new(math_('MULTIPLY',isl,math_('ADD',math_('MULTIPLY',spot,.55),math_('MULTIPLY',edge,.30))),w.inputs[0]);L.new(mx.outputs[0],w.inputs[4]);L.new(br.outputs[0],w.inputs[5]);L.new(w.outputs[1],em.inputs[0])
    else:
        h=math_('MULTIPLY',isl,math_('SUBTRACT',math_('MULTIPLY',noise(45,2),.35),math_('ADD',math_('ADD',math_('MULTIPLY',mid,.9),math_('MULTIPLY',side,.6)),math_('MULTIPLY',net,.22))))
        bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.006;L.new(h,bp.inputs['Height'])
        s=N.new('ShaderNodeVectorMath');s.operation='MULTIPLY_ADD';L.new(bp.outputs['Normal'],s.inputs[0]);s.inputs[1].default_value=(.5,.5,.5);s.inputs[2].default_value=(.5,.5,.5);L.new(s.outputs[0],em.inputs[0])
    return m
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=GR;co=bpy.data.objects.new('c',cam);co.location=(0,0,5);S.collection.objects.link(co);S.camera=co
S.render.engine='CYCLES';S.cycles.samples=SPP;S.cycles.use_denoising=False;S.cycles.max_bounces=0
try:
    P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='METAL';P.get_devices()
    for d in P.devices:d.use=True
    S.cycles.device='GPU'
except Exception as e:print('cpu',e)
S.render.resolution_x=S.render.resolution_y=RES;S.render.film_transparent=True;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
me.materials.append(mat('col'));S.view_settings.view_transform='Standard';S.render.filepath=OUT+'/'+PRE+'raw_c.png';bpy.ops.render.render(write_still=True)
me.materials[0]=mat('nrm');S.view_settings.view_transform='Raw';S.cycles.samples=max(8,SPP//2);S.render.filepath=OUT+'/'+PRE+'raw_n.png';bpy.ops.render.render(write_still=True)
def load(p):
    im=bpy.data.images.load(p);im.colorspace_settings.name='Non-Color';im.alpha_mode='CHANNEL_PACKED';w,h=im.size;a=np.empty(w*h*4,'f');im.pixels.foreach_get(a);return a.reshape(h,w,4)
def save(a,p):
    h,w=a.shape[:2];im=bpy.data.images.new('o',w,h);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.clip(np.c_[a.reshape(-1,3),np.ones(w*h)],0,1).astype('f').ravel());im.filepath_raw=p;im.file_format='PNG';im.save()
def dil(c,a):  # fill the empty pixels with nearby leaf colour so mipmaps stay clean
    w=(a>.6).astype('f');P=[(c*w[...,None],w)]
    while P[-1][1].shape[0]>4:
        x,y=P[-1];f=lambda q:(q[0::2,0::2]+q[1::2,0::2]+q[0::2,1::2]+q[1::2,1::2])/4;P.append((f(x),f(y)))
    x,y=P[-1];cur=x/np.maximum(y,1e-4)[...,None]
    for x,y in P[-2::-1]:
        cur=cur.repeat(2,0).repeat(2,1);m=np.clip(y*4,0,1)[...,None];cur=cur*(1-m)+x/np.maximum(y,1e-4)[...,None]*m
    return cur
c=load(OUT+'/'+PRE+'raw_c.png');n=load(OUT+'/'+PRE+'raw_n.png');al=c[...,3];save(dil(c[...,:3],al),OUT+'/'+PRE+'_c.png');q=dil(n[...,:3],al);q[...,2]=al;save(q,OUT+'/'+PRE+'_n.png');print('DONE')
