import bpy, bmesh, math, random, sys
from mathutils import Matrix, Vector
argv=sys.argv[sys.argv.index('--')+1:]
MODE,OUT,SCALE,SAMPLES=argv[0],argv[1],float(argv[2]),int(argv[3])
WINTER='winter' in argv   # сніг на дахах і деревах, ялинка, більше світла у вікнах
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene

def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
HAZE=lin('#CDEFF0')
SNOWY=dict(roof=1.13,roof2=1.13,roof3=1.13,slate=.86,copper=.98,stone=1.25,stone2=1.2,trim=1.2,quay=1.1,grass=.5,leaf=.88,leaf2=.88,leaf3=.88,pine=1.0,dark=1.2,wood=1.3,teal=1.3,
 cream=1.2,peach=1.2,rose=1.2,mint=1.2,white=1.2,butter=1.2,sky=1.2)
def mat(name,col,rough=.7,emit=0,var=0,metal=0,haze=.42):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; n=nt.nodes; l=nt.links
    b=n['Principled BSDF']; out=n['Material Output']
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=lin(col); b.inputs['Emission Strength'].default_value=emit
    if var:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=var; g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],t.inputs['Vector'])
        r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=.86; r.inputs[4].default_value=1.12; l.new(t.outputs[0],r.inputs[0])
        hs=n.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=lin(col); l.new(r.outputs[0],hs.inputs['Value']); l.new(hs.outputs[0],b.inputs['Base Color'])
    if WINTER and name in SNOWY:
        # сніг лежить там, де поверхня дивиться вгору, з нерівним краєм
        src=b.inputs['Base Color']; g2=n.new('ShaderNodeNewGeometry'); xyz=n.new('ShaderNodeSeparateXYZ'); l.new(g2.outputs['Normal'],xyz.inputs[0])
        no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.42; no.inputs['Detail'].default_value=2; l.new(g2.outputs['Position'],no.inputs['Vector'])
        ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=1.15; l.new(no.outputs[0],ad.inputs[0]); l.new(xyz.outputs[2],ad.inputs[2])
        lo=SNOWY[name]; sr=n.new('ShaderNodeMapRange'); sr.inputs[1].default_value=lo; sr.inputs[2].default_value=lo+.1; l.new(ad.outputs[0],sr.inputs[0])
        cm=n.new('ShaderNodeMix'); cm.data_type='RGBA'; l.new(sr.outputs[0],cm.inputs[0]); cm.inputs[6].default_value=src.default_value; cm.inputs[7].default_value=lin('#F6FBFF')
        if src.links: l.new(src.links[0].from_socket,cm.inputs[6])
        l.new(cm.outputs[2],src); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.25; l.new(sr.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    # повітряна димка з відстанню
    cd=n.new('ShaderNodeCameraData'); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=85; mr.inputs[2].default_value=230; mr.inputs[3].default_value=0; mr.inputs[4].default_value=haze
    l.new(cd.outputs['View Z Depth'],mr.inputs[0]); em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=HAZE; em.inputs[1].default_value=.95
    mx=n.new('ShaderNodeMixShader'); l.new(mr.outputs[0],mx.inputs[0]); l.new(b.outputs[0],mx.inputs[1]); l.new(em.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    return m
M={k:mat(k,*v) for k,v in dict(
 cream=('#FBE9C8',.8),peach=('#F9CDA4',.8),rose=('#F3B9A6',.8),mint=('#CBE8D2',.8),white=('#FFF7EA',.8),butter=('#FFD98A',.8),sky=('#BFE0EA',.8),
 roof=('#D9582F',.65,0,1.6),roof2=('#C2452A',.65,0,1.6),roof3=('#E8743C',.65,0,1.6),slate=('#3F6F7C',.55,0,1.2),copper=('#4FB79A',.45,0,1.4),
 stone=('#D9BE94',.85,0,.9),stone2=('#B8976D',.85,0,.9),dark=('#6B5542',.85),gold=('#FFC83D',.25,0,0,.8),
 glass=('#31585F',.2),lit=('#FFC65C',.5,1.6),trim=('#FFFDF5',.7),
 leaf=('#4FAE62',.85,0,.8),leaf2=('#2F9468',.85,0,.8),leaf3=('#8CC657',.85,0,.8),grass=('#79C267',.95,0,.25),quay=('#C9B08A',.9,0,.7),trunk=('#7A5437',.9),
 blue=('#1F6FE0',.5),yellow=('#FFD02E',.5),teal=('#0E9C8C',.5),red=('#E4483C',.5),wood=('#A8683A',.6),cloud=('#FFFFFF',1,.32,0,0,0),pine=('#1F7A58',.85,0,.8),lamp=('#FFD76A',.4,3.2),lamp2=('#FF6B57',.4,1.6),lamp3=('#6FD6FF',.4,1.6)).items()}
BUF={}
def bm(m): 
    if m not in BUF: BUF[m]=bmesh.new()
    return BUF[m]
I=Matrix.Identity(4)
def T(x,y,z=0,rz=0,s=1): return Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4)
def box(P,x,y,z,sx,sy,sz,m):   # z = низ
    bmesh.ops.create_cube(bm(m),size=1,matrix=P@Matrix.Translation((x,y,z+sz/2))@Matrix.Diagonal((sx,sy,sz,1)))
def cone(P,x,y,z,r1,r2,h,m,seg=4,rot=0):
    if seg==4: r1*=math.sqrt(2); r2*=math.sqrt(2); rot+=math.pi/4
    bmesh.ops.create_cone(bm(m),cap_ends=True,segments=seg,radius1=r1,radius2=max(r2,.0001),depth=h,matrix=P@Matrix.Translation((x,y,z+h/2))@Matrix.Rotation(rot,4,'Z'))
def ball(P,x,y,z,r,m,sz=1,sub=2):
    bmesh.ops.create_icosphere(bm(m),subdivisions=sub,radius=r,matrix=P@Matrix.Translation((x,y,z))@Matrix.Diagonal((1,1,sz,1)))
def prism(P,x,y,z,sx,sy,h,m,axis='x'): # двосхилий дах; гребінь уздовж axis
    b=bm(m); X,Y=sx/2,sy/2
    pts=[(-X,-Y,0),(X,-Y,0),(X,Y,0),(-X,Y,0)]+([(-X,0,h),(X,0,h)] if axis=='x' else [(0,-Y,h),(0,Y,h)])
    v=[b.verts.new(P@Vector((x+a,y+c,z+d))) for a,c,d in pts]
    fs=[(3,2,1,0),(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5)] if axis=='x' else [(3,2,1,0),(0,1,4),(2,3,5),(1,2,5,4),(3,0,4,5)]
    for f in fs: b.faces.new([v[i] for i in f])
def lathe(P,x,y,z,prof,m,seg=24):
    b=bm(m); rings=[]
    for r,h in prof: rings.append([b.verts.new(P@Vector((x+max(r,.001)*math.cos(2*math.pi*i/seg),y+max(r,.001)*math.sin(2*math.pi*i/seg),z+h))) for i in range(seg)])
    for a,c in zip(rings,rings[1:]):
        for i in range(seg): f=b.faces.new((a[i],a[(i+1)%seg],c[(i+1)%seg],c[i])); f.smooth=True
def window(P,x,y,z,w,h,lit=.22,arch=False):
    g='lit' if random.random()<(lit*2.1 if WINTER else lit) else 'glass'
    box(P,x,y,z-.06,w+.18,.10,h+(.06 if arch else .14),'trim'); box(P,x,y-.05,z,w,.08,h,g)
    if arch:
        R=P@Matrix.Translation((x,y,z+h-.02))@Matrix.Rotation(math.pi/2,4,'X'); cone(R,0,0,-.05,w/2+.09,w/2+.09,.1,'trim',24); cone(R,0,0,.01,w/2,w/2,.081,g,24)
def house(P,w,d,h,wall,roof,front=False,wins=True):
    box(P,0,0,0,w,d,h,wall); rh=(w if front else d)*random.uniform(.42,.55)
    box(P,0,0,h-.14,w+.25,d+.25,.2,'trim')
    prism(P,0,0,h+.05,w+.45,d+.45,rh,roof,'y' if front else 'x')
    if wins:
        n=max(2,int(w/1.15)); fl=max(1,int((h-.5)/1.35)); step=w/n
        for f in range(fl):
            for i in range(n):
                z=.55+f*1.35
                if f==0 and i==n//2: box(P,-w/2+step*(i+.5),-d/2-.02,0,.62,.14,1.15,'dark'); continue
                window(P,-w/2+step*(i+.5),-d/2-.02,z,.46,.74)
    if front:
        prism(P,0,-d/2+.08,h+.05,w*.86,.3,rh*.82,wall,'y'); window(P,0,-d/2-.1,h+rh*.18,.4,.55)
    else:
        for i in range(max(1,int(w/2.2))):
            x=-w/2+(i+.5)*w/max(1,int(w/2.2)); Q=P@Matrix.Translation((x,-d*.27,h+rh*.18))
            box(Q,0,0,0,.72,.9,.7,wall); prism(Q,0,0,.7,.95,1.1,.42,roof,'y'); window(Q,0,-.46,.12,.36,.42,.4)
    for s in (-1,1):
        if random.random()<.75: box(P,s*w*.28,d*.12,h+rh*.45,.34,.34,rh*.75,'stone'); box(P,s*w*.28,d*.12,h+rh*1.18,.44,.44,.12,'roof2')
WALLS=['cream','peach','rose','mint','white','butter','cream','sky']; ROOFS=['roof','roof2','roof3']
def tree(x,y,z,s):
    m=random.choice(['leaf','leaf2','leaf3']); cone(I,x,y,z,.12*s,.09*s,1.1*s,'trunk',8)
    for k in range(4): ball(I,x+random.uniform(-.45,.45)*s,y+random.uniform(-.4,.4)*s,z+(1.3+.42*k)*s,(.85-.12*k)*s*random.uniform(.9,1.1),m)
def poplar(x,y,z,s): cone(I,x,y,z,.12*s,.1*s,.8*s,'trunk',8); lathe(I,x,y,z+.5*s,[(0,0),(.5*s,.5*s),(.62*s,1.4*s),(.4*s,2.8*s),(0,4*s)],'leaf2',10)
def spire(P,x,y,z,r,h,m,ball_=True):
    cone(P,x,y,z,r,0,h,m,8,math.pi/8); 
    if ball_: ball(P,x,y,z+h,.09+r*.06,'gold'); cone(P,x,y,z+h,.03+r*.02,.02,.55+r*.25,'gold',6)

# ---- вежа мосту / Тинський храм
def gothic_tower(P,w,h,wall='stone',roof='slate',rh=None):
    rh=rh or w*1.7
    box(P,0,0,0,w,w,h,wall)
    for z in (h*.36,h*.68,h-.1): box(P,0,0,z,w+.28,w+.28,.2,'trim')
    for z in (h*.44,h*.76):
        for x in (-w*.2,w*.2): window(P,x,-w/2-.03,z,w*.15,h*.12,.75,True)
        Q=P@Matrix.Rotation(math.pi/2,4,'Z'); Q2=P@Matrix.Rotation(-math.pi/2,4,'Z')
        for x in (-w*.2,w*.2): window(Q,x,-w/2-.03,z,w*.15,h*.12,.6,True); window(Q2,x,-w/2-.03,z,w*.15,h*.12,.6,True)
    for i in range(6):
        for s in (-1,1):
            t=-w/2+w*(i+.5)/6; box(P,t,s*w/2,h,w/9,.3,.45,wall); box(P,s*w/2,t,h,.3,w/9,.45,wall)
    cone(P,0,0,h+.1,w*.46,w*.2,rh*.62,roof); cone(P,0,0,h+.1+rh*.62,w*.24,w*.02,rh*.38,roof)
    for sx in (-1,1):
        for sy in (-1,1):
            cone(P,sx*w*.48,sy*w*.48,h-w*.3,.02,w*.15,w*.3,wall,8); cone(P,sx*w*.48,sy*w*.48,h,w*.15,w*.15,w*.42,wall,8); spire(P,sx*w*.48,sy*w*.48,h+w*.42,w*.2,w*.95,roof)
        ball(P,sx*w*.16,0,h+rh+.12,.13,'gold'); cone(P,sx*w*.16,0,h+rh,.04,.02,.9,'gold',6)
def tyn(P,s=1):
    P=P@Matrix.Scale(s,4)
    box(P,0,3,0,6.4,9,8,'cream'); prism(P,0,3,8,6.9,9.4,4.4,'roof','y'); prism(P,0,-1.45,8,6.4,.3,4,'cream','y')
    window(P,0,-1.6,3.6,1.3,3.2,1,True)
    for sx in (-1,1):
        Q=P@Matrix.Translation((sx*3.5,-1,0)); box(Q,0,0,0,2.7,2.7,12,'cream')
        for z in (4,8.2,11.9): box(Q,0,0,z,2.95,2.95,.2,'trim')
        for z in (5.2,9): window(Q,0,-1.38,z,.6,1.7,.6,True)
        cone(Q,0,0,12,1.35,.12,6.2,'slate',8,math.pi/8); spire(Q,0,0,17.6,.24,1.8,'slate')
        for ax in (-1,1):
            for ay in (-1,1): cone(Q,ax*1.15,ay*1.15,12,.27,.27,1,'cream',8); spire(Q,ax*1.15,ay*1.15,13,.36,2.2,'slate'); spire(Q,ax*.72,ay*.72,14.4,.24,1.8,'slate')
def dome_church(P,s=1):
    P=P@Matrix.Scale(s,4)
    box(P,0,2,0,8,8,6.4,'cream'); box(P,0,2,6.3,8.5,8.5,.3,'trim'); prism(P,0,2,6.6,8.3,8.3,1.7,'roof','x')
    for x in (-2.6,0,2.6): window(P,x,-2.03,1.8,.9,2.6,.5,True)
    lathe(P,0,2,6.6,[(2.9,0),(2.9,3),(3.2,3.05),(3.2,3.35)],'white',32)
    for i in range(12):
        a=i*math.pi/6; Q=P@Matrix.Translation((0,2,0))@Matrix.Rotation(a,4,'Z'); window(Q,0,-2.92,7.4,.5,1.5,.6,True)
    lathe(P,0,2,9.95,[(3.1,0),(3.05,.9),(2.7,2),(2,3),(1.1,3.7),(.75,3.9),(.75,5),(.95,5.05),(.7,5.7),(.12,6.4),(0,6.6)],'copper',32)
    ball(P,0,2,16.7,.24,'gold'); cone(P,0,2,16.7,.06,.03,1.3,'gold',6)
    Q=P@Matrix.Translation((5.6,0,0)); box(Q,0,0,0,2.4,2.4,11.5,'cream')
    for z in (6.4,11.4): box(Q,0,0,z,2.8,2.8,.25,'trim')
    window(Q,0,-1.22,8,.75,2,.8,True); lathe(Q,0,0,11.6,[(1.4,0),(1.3,.7),(.8,1.4),(.45,1.7),(.45,2.6),(.6,2.7),(.2,3.7),(0,4.6)],'copper',20); ball(Q,0,0,16.2,.17,'gold')
def castle(P,s=1):
    P=P@Matrix.Scale(s,4)
    # палацові крила
    for x,w,h,y in ((-17,15,5.4,0),(-3,12,6,-1.5),(12,14,5.6,0),(25,10,4.8,.8)):
        box(P,x,y,-4,w,5,h+4,'cream' if x!=-3 else 'white'); box(P,x,y,h-.15,w+.35,5.35,.3,'trim'); prism(P,x,y,h+.1,w+.5,5.6,2.3,'roof' if x!=12 else 'roof2','x')
        n=int(w/1.05)
        for f in range(3):
            for i in range(n): window(P,x-w/2+(i+.5)*w/n,y-2.52,.8+f*1.6,.42,.85,.2)
        for i in range(int(w/3)): Q=P@Matrix.Translation((x-w/2+(i+.5)*w/int(w/3),y-1.7,h+.5)); box(Q,0,0,0,.8,.9,.7,'cream'); prism(Q,0,0,.7,1.05,1.1,.45,'roof','y'); window(Q,0,-.46,.12,.36,.42,.4)
    # собор святого Віта
    C=P@Matrix.Translation((1,7,0)); box(C,3,0,0,15,5,11.5,'stone'); prism(C,3,0,11.5,15.4,5.4,4.8,'slate','x')
    for i in range(7):
        x=-3.4+i*2.1; window(C,x,-2.55,4.5,.8,5,.45,True); box(C,x+1.05,-3,0,.42,1.1,10.2,'stone2'); spire(C,x+1.05,-3.1,10.2,.32,2.2,'stone2',False); prism(C,x,-2.5,11.5,1.5,.3,1.5,'stone','y')
    for sy in (-1.6,1.6):
        Q=C@Matrix.Translation((-6,sy,0)); box(Q,0,0,0,2.6,2.6,16,'stone')
        for z in (8,12,15.9): box(Q,0,0,z,2.85,2.85,.22,'trim')
        for z in (9,12.8): window(Q,0,-1.33,z,.6,2.2,.6,True)
        cone(Q,0,0,16,1.25,.1,8.5,'slate',8,math.pi/8); spire(Q,0,0,23.8,.2,1.7,'slate')
        for ax in (-1,1):
            for ay in (-1,1): spire(Q,ax*1.15,ay*1.15,16,.34,3,'stone2')
    Q=C@Matrix.Translation((5,-3.2,0)); box(Q,0,0,0,3.6,3.6,18,'stone')
    for z in (7,12.5,17.9): box(Q,0,0,z,3.95,3.95,.28,'trim')
    window(Q,0,-1.83,8.4,1.1,3,.9,True); window(Q,0,-1.83,13.6,1.1,2.8,.9,True)
    lathe(Q,0,0,18.1,[(1.9,0),(1.95,.9),(1.6,1.9),(.95,2.6),(.8,2.9),(.8,4.2),(1.1,4.3),(1,5),(.5,5.8),(.36,6.4),(.36,7.2),(.5,7.3),(.1,9),(0,10)],'copper',24); ball(Q,0,0,28,.22,'gold')
    for ax in (-1,1):
        for ay in (-1,1): lathe(Q,ax*1.6,ay*1.6,18.1,[(.36,0),(.36,.9),(.46,1),(.2,1.8),(0,2.7)],'copper',12)
    # базиліка святого Юрія
    for x in (17,20): box(P,x,5,0,1.7,1.7,12,'white'); window(P,x,4.12,8.4,.45,1.5,.6,True); box(P,x,5,11.9,1.95,1.95,.2,'trim'); spire(P,x,5,12.1,1.25,4,'slate')

# ---- рельєф: берег і пагорб
def ground():
    b=bm('grass'); NX,NY=170,70; g=[]
    for j in range(NY+1):
        row=[]
        for i in range(NX+1):
            x=-200+400*i/NX; y=bank(x)+(150)*(j/NY)**1.3
            row.append(b.verts.new((x,y,hz(x,y))))
        g.append(row)
    for j in range(NY):
        for i in range(NX): f=b.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i])); f.smooth=True
def bank(x): return 20+ (6*math.sin(x/26+.6)) - (12*(1/(1+math.exp(-(x-34)/4))))
CX,CY=-31,78
def hz(x,y):
    h=1.3+17.5*math.exp(-(((x-CX)/47)**2+((y-CY-12)/33)**2)**2)
    h+=9*math.exp(-(((x-62)/36)**2+((y-120)/26)**2))+7*math.exp(-(((x-12)/30)**2+((y-135)/22)**2))
    return h
ground()
# набережна
b=bm('quay')
for i in range(200):
    x0=-200+2*i; x1=x0+2; y0,y1=bank(x0),bank(x1)
    P=[(x0,y0-.8,-1),(x1,y1-.8,-1),(x1,y1-.8,1.55),(x0,y0-.8,1.55),(x0,y0+.6,1.55),(x1,y1+.6,1.55)]
    v=[b.verts.new(p) for p in P]; b.faces.new(v[:4]); b.faces.new((v[3],v[2],v[5],v[4]))

# ---- міст
A=Vector((27.5,-3)); B=Vector((-15,bank(-15)+2.5)); D=B-A; L=D.length; ang=math.atan2(D.y,D.x); BR=T(A.x,A.y,0,ang)
W,H,N=4.4,4.3,7; span=L/N
cu=bpy.data.curves.new('br','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=W/2
pts=[(-3,-1),(-3,H)]+[(L+3,H),(L+3,-1)]
for k in reversed(range(N)):
    c=(k+.5)*span; r=span*.39
    pts+=[(c+r,-1)]+[(c+r*math.cos(t*math.pi/18),.35+ r*.98*math.sin(t*math.pi/18)) for t in range(19)]+[(c-r,-1)]
sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u=True
for p,q in zip(sp.points,pts): p.co=(q[0],q[1],0,1)
ob=bpy.data.objects.new('bridge',cu); sc.collection.objects.link(ob); ob.matrix_world=BR@Matrix.Rotation(math.pi/2,4,'X'); cu.materials.append(M['stone'])
for s in (-1,1):
    box(BR,L/2,s*W/2,H,L+6,.34,.62,'stone2'); box(BR,L/2,s*W/2,H-.25,L+6,.6,.2,'trim')
    for k in range(N+1):
        x=k*span
        if 0<k<N or True:
            cone(BR,x,s*(W/2),-1,1.0,.95,3.6,'stone2',6,math.pi/6); cone(BR,x,s*(W/2),2.6,.95,.15,1,'stone',6,math.pi/6)
        if 0<k<N:
            box(BR,x,s*W/2,H+.5,.75,.65,.75,'stone'); cone(BR,x,s*W/2,H+1.25,.26,.17,1,'dark',10); ball(BR,x,s*W/2,H+2.4,.2,'dark'); ball(BR,x+.18,s*W/2,H+1.9,.15,'dark')
        if k<N:
            x2=x+span/2; cone(BR,x2,s*W/2,H+.5,.06,.05,1.75,'dark',8); ball(BR,x2,s*W/2,H+2.45,.24,'lit')
random.seed(5)
for i in range(26):
    x=random.uniform(2,L-3); y=random.uniform(-1.4,1.4); c=random.choice(['blue','yellow','teal','red','white','dark']); cone(BR,x,y,H,.2,.13,.85,c,10); ball(BR,x,y,H+1.02,.16,'peach')
gothic_tower(T(27.8,-3.3,0,ang-math.pi/2+math.pi),6.2,17.5,rh=9.5)
gothic_tower(T(B.x-1,B.y+1.5,1,ang+math.pi/2),3.6,9.5,rh=6)

# ---- місто
random.seed(21)
def blocked(x,y,r=3.2):
    d=B-A; p=Vector((x,y))-A; t=max(-.1,min(1.2,p.dot(d)/d.length_squared)); return (p-d*t).length<W/2+r
LM=[(4,48,8),(25,42,7.5),(CX,CY,31)]
for row in range(9):
    x=-128
    while x<132:
        w=random.uniform(3.4,6.2); d=random.uniform(3.6,4.6); y=bank(x)+4.2+row*6.6+random.uniform(-.5,.5); xx=x+w/2
        lim=9 if x>-8 else 6
        if row<lim and not blocked(xx,y) and all(((xx-a)/r)**2+((y-c)/(r*.8 if r<20 else 12))**2>1 for a,c,r in LM):
            z=hz(xx,y)-.3; house(T(xx,y,z,random.uniform(-.09,.09)),w,d,random.uniform(3.2,6.2),random.choice(WALLS),random.choice(ROOFS),random.random()<.36,row<6)
        elif random.random()<.3 and not blocked(xx,y,1): tree(xx,y,hz(xx,y),random.uniform(1,1.5))
        x+=w+random.choice([.06,.06,.1,1.7])
dome_church(T(4,47,hz(4,47)-.3,-.08),1.12); tyn(T(25,42,hz(25,42)-.3,.1),1.12)
castle(T(CX,CY,hz(CX,CY)-1.6,.06),1.12)
for i in range(620):
    a=random.uniform(0,6.283); r=random.uniform(.5,1.15); x=CX+math.cos(a)*36*r; y=CY-3+math.sin(a)*20*r
    if y<CY-5 and y>bank(x)+20: tree(x,y,hz(x,y)-.2,random.uniform(1.2,2.1))
for i in range(75):
    x=random.uniform(-90,90); y=bank(x)+1.5
    if not blocked(x,y,1.2): (poplar if random.random()<.2 else tree)(x,y,1.3,random.uniform(.85,1.25))
# правий передній берег
Q0=T(42,-1,0)
box(Q0,8,3,-1,26,20,2.4,'quay'); box(Q0,8,3,1.4,25.4,19.4,.15,'grass')
for x,y,w,h,c,r,f in ((3.4,-3,4.6,7.4,'butter','roof',True),(8.3,-3,4.8,8.6,'rose','roof2',False),(13.4,-3,5,7.6,'mint','roof3',True),(5,4,5,9,'white','roof',False),(11,4,6,10,'peach','roof2',False)): house(T(42+x,-1+y,1.5),w,4.6,h,c,r,f)
for x,y in ((-3.2,-5.4),(-3,-2),(.2,-6.4),(5.8,-6.6),(11,-6.6)): tree(42+x,-1+y,1.5,1.35)

# ---- ялинка на набережній
def fir(x,y,z,s):
    cone(I,x,y,z,.7*s,.6*s,1.6*s,'trunk',10); R=random.Random(3)
    for k in range(6):
        r0=(4.1-.62*k)*s; z0=z+(1.2+1.95*k)*s; seg=26; b=bm('pine'); rim=[]; top=b.verts.new((x,y,z0+3.4*s)); low=b.verts.new((x,y,z0+.35*s))
        for i in range(seg*2):
            a=2*math.pi*i/(seg*2); rr=r0*(1 if i%2 else .8)*R.uniform(.95,1.05); rim.append(b.verts.new((x+rr*math.cos(a),y+rr*math.sin(a),z0-(.35 if i%2 else .05)*s)))
        for i in range(seg*2): b.faces.new((rim[i],rim[(i+1)%(seg*2)],top)); b.faces.new((rim[(i+1)%(seg*2)],rim[i],low))
        for i in range(max(6,15-2*k)):
            a=2*math.pi*(i+.5*(k%2))/max(6,15-2*k); t=.72; ball(I,x+r0*t*math.cos(a),y+r0*t*math.sin(a),z0+3.4*s*(1-t)+.12*s,.27*s,('lamp','lamp2','lamp','lamp3')[(i+k)%4])
    zt=z+(1.2+1.95*5+3.4)*s; pts=[(math.pi/2+i*math.pi/5,1.15*s if i%2==0 else .5*s) for i in range(10)]; b=bm('lamp')
    f=[b.verts.new((x+r*math.cos(a),y-.25*s,zt+.5*s+r*math.sin(a))) for a,r in pts]; c=b.verts.new((x,y-.6*s,zt+.5*s)); e=b.verts.new((x,y+.1*s,zt+.5*s))
    for i in range(10): b.faces.new((f[i],f[(i+1)%10],c)); b.faces.new((f[(i+1)%10],f[i],e))
if WINTER and MODE in ('wide','mobile'): fir(-31,bank(-31)+.6,1.4,1.02)

# ---- човни
def boat(x,y,rz,s,c):
    P=T(x,y,.05,rz,s); b=bm(c); n=14; rings=[]
    for i in range(n+1):
        t=i/n*2-1; hw=.95*(1-abs(t)**2.6)**.6+.01; rings.append([b.verts.new(P@Vector((t*3.4,a*hw,z+.28*t*t))) for a,z in ((-1,.72),(-.7,0),(.7,0),(1,.72))])
    for p,q in zip(rings,rings[1:]):
        for k in range(3): b.faces.new((p[k],p[k+1],q[k+1],q[k]))
        b.faces.new((p[3],p[0],q[0],q[3]))
    return P
P=boat(-1,-15,.22,1.3,'white'); box(P,-.2,0,.7,3.4,1.25,.75,'glass'); box(P,-.2,0,1.42,3.8,1.5,.14,'teal'); box(P,-.2,0,.68,3.5,1.35,.18,'yellow')
for x,y,r,c in ((-19,-4,-.4,'red'),(-27,-14,.25,'yellow'),(14,-20,.1,'wood'),(-31,6,.3,'teal'),(-9,1,.5,'wood')):
    P=boat(x,y,r,.72,c)
    for k in (-.8,.7): cone(P,k,0,.5,.3,.2,.95,random.choice(['blue','teal','white']),10); ball(P,k,0,1.65,.25,'peach')
# ---- кулі та хмари
def balloon(x,y,z,s,cols):
    P=T(x,y,z,.3,s); seg=32
    prof=[(math.sin(t)*3.1*(1 if t<1.75 else 1-.16*(t-1.75)),3.3-math.cos(math.pi-t)*0+3.3*math.cos(t)) for t in [math.pi*k/22 for k in range(20)]]
    prof=[(r,h if h>0 else h*1.18) for r,h in [(a,b_-3.3) for a,b_ in prof]]
    for i in range(seg):
        b=bm(cols[(i//4)%len(cols)])
        for (r0,h0),(r1,h1) in zip(prof,prof[1:]):
            v=[b.verts.new(P@Vector((max(r,.01)*math.cos(2*math.pi*k/seg),max(r,.01)*math.sin(2*math.pi*k/seg),h))) for r,h,k in ((r0,h0,i),(r0,h0,i+1),(r1,h1,i+1),(r1,h1,i))]
            f=b.faces.new(v[::-1]); f.smooth=True
    zb=prof[-1][1]
    for ax in (-.4,.4):
        for ay in (-.4,.4): cone(P,ax,ay,zb-1.5,.03,.03,1.6,'dark',5)
    box(P,0,0,zb-2.2,1,1,.8,'wood')
SPRITE=MODE if MODE in ('b1','b2','c1') else None
if SPRITE:
    for b_ in BUF.values(): b_.free()
    BUF.clear(); cu.splines.clear()
if SPRITE=='b1': balloon(0,0,10,1,['blue','yellow'])
if SPRITE=='b2': balloon(0,0,10,1,['teal','white'])
random.seed(8)
def cloud(x,y,z,s):
    for k in range(9): ball(I,x+(k-4)*1.25*s+random.uniform(-.3,.3)*s,y+random.uniform(-1,1)*s,z+random.uniform(0,.5)*s,(2-.32*abs(k-4))*s*random.uniform(.9,1.15),'cloud',.8,3)
if SPRITE=='c1': cloud(0,0,10,1)
if not SPRITE:
    for c in ((-16,150,30,2.1),(98,130,33,2.3),(-108,130,30,2.4),(28,170,34,1.8)): cloud(*c)

SMOOTH={'leaf','leaf2','leaf3','cloud','gold','lit','dark'}
for m,b in BUF.items():
    if m in ('blue','yellow','teal','red'): bmesh.ops.remove_doubles(b,verts=b.verts[:],dist=.002)
    me=bpy.data.meshes.new(m); 
    if m in SMOOTH:
        for f in b.faces: f.smooth=True
    b.to_mesh(me); b.free(); me.materials.append(M[m]); o=bpy.data.objects.new(m,me); sc.collection.objects.link(o)
    if m in ('cream','peach','rose','mint','white','butter','sky','stone','stone2','trim'):
        mod=o.modifiers.new('b','BEVEL'); mod.width=.045; mod.segments=2; mod.limit_method='ANGLE'
    if m.startswith('leaf'):
        t=bpy.data.textures.new('n'+m,'CLOUDS'); t.noise_scale=.55; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.texture_coords='GLOBAL'; d.strength=.55

# ---- вода
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,-10,0)); w=bpy.context.object; w.scale=(420,130,1); w.hide_render=bool(SPRITE)
m=mat('water','#0E8F92',.09); w.data.materials.append(m); nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['IOR'].default_value=1.45
g=nt.nodes.new('ShaderNodeNewGeometry'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.35,1.25,1); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.75; no.inputs['Detail'].default_value=3
bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.16; bu.inputs['Distance'].default_value=.35
nt.links.new(g.outputs['Position'],mp.inputs[0]); nt.links.new(mp.outputs[0],no.inputs['Vector']); nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])

# ---- світло
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; n=wd.node_tree.nodes; l=wd.node_tree.links
tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); cr=n.new('ShaderNodeValToRGB'); l.new(tc.outputs['Generated'],sx.inputs[0]); l.new(sx.outputs[2],cr.inputs[0])
cr.color_ramp.elements[0].color=lin('#FFE3BF'); cr.color_ramp.elements[0].position=0; cr.color_ramp.elements[1].color=lin('#A9D2F2' if WINTER else '#8FD8E8'); cr.color_ramp.elements[1].position=.55
l.new(cr.outputs[0],n['Background'].inputs[0]); n['Background'].inputs[1].default_value=.62
s=bpy.data.lights.new('sun','SUN'); s.energy=5.2 if WINTER else 6.2; s.angle=math.radians(1.6); s.color=(1,.79,.55); so=bpy.data.objects.new('sun',s); sc.collection.objects.link(so); so.rotation_euler=(math.radians(57),0,math.radians(-58))

# ---- камера
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.rotation_euler=(math.pi/2,0,0); cam.clip_end=1000
r=sc.render
if SPRITE: r.resolution_x,r.resolution_y=560,(560 if SPRITE!='c1' else 320); co.location=(0,-40,10.3 if SPRITE=='c1' else 7.6); cam.lens=112 if SPRITE!='c1' else 96
elif MODE=='wide': r.resolution_x,r.resolution_y=3840,1316; co.location=(0,-64,10.5); cam.lens=23.3; cam.shift_y=.026
else: r.resolution_x,r.resolution_y=1080,1000; co.location=(-8,-66,10.5); cam.lens=43; cam.shift_y=.125
r.resolution_percentage=int(SCALE*100); r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=OUT
sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=SAMPLES; cy.use_denoising=True; cy.max_bounces=6
pr=bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX','CUDA'):
    try:
        pr.compute_device_type=t; pr.get_devices(); 
        for d in pr.devices: d.use=d.type==t
        cy.device='GPU'; break
    except Exception as e: print(e)
sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.exposure=-.25
if MODE=='wide' and not WINTER: bpy.ops.wm.save_as_mainfile(filepath=OUT.rsplit('/',1)[0]+'/prague.blend')
bpy.ops.render.render(write_still=True)
