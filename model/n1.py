"""NOCTURNE N1 — geometría paramétrica, AO horneado y GLB. Copa en local: +x hacia fuera. 1 unidad ≈ 12,5 cm."""
import numpy as np
import bpy
import bmesh
from math import pi,cos,sin
TAU=2*pi
G={}
def fil(P,r,seg=4):
    """redondea una poligonal 2D; r escalar o lista por vértice"""
    P=[np.array(p,float) for p in P]
    n=len(P)
    r=[r]*n if np.isscalar(r) else r
    o=[]
    for i,p in enumerate(P):
        a,b=P[i-1],P[(i+1)%n]
        u=(a-p)
        v=(b-p)
        lu,lv=np.linalg.norm(u),np.linalg.norm(v)
        d=min(r[i],lu*.48,lv*.48)
        if d<1e-6:
            o.append(p)
            continue
        s,e=p+u/lu*d,p+v/lv*d
        for k in range(seg+1):
            t=k/seg
            o.append((1-t)**2*s+2*t*(1-t)*p+t*t*e)
    return np.array(o)
def quads(nu,nv,cu,cv,off=0):
    f=[]
    for i in range(nu if cu else nu-1):
        for j in range(nv if cv else nv-1):
            a=i*nv+j
            b=((i+1)%nu)*nv+j
            c=((i+1)%nu)*nv+(j+1)%nv
            d=i*nv+(j+1)%nv
            f.append((a+off,b+off,c+off,d+off))
    return f
def lathe(P,n=128,closed=True,c=(0,0),mod=None):
    """P: [(a,r)] eje x"""
    P=np.array(P)
    th=np.arange(n)/n*TAU
    V=[]
    for t in th:
        A,R=P[:,0].copy(),P[:,1].copy()
        if mod:
            A,R=mod(t,A,R,np.arange(len(P))/len(P))
        V.append(np.stack([A,c[0]+R*cos(t),c[1]+R*sin(t)],-1))
    return np.concatenate(V),quads(n,len(P),True,closed)
def join(*L):
    V,F,o=[],[],0
    for v,f in L:
        V.append(v)
        F+= [tuple(i+o for i in q) for q in f]
        o+=len(v)
    return np.concatenate(V),F
def sweep(C,S,up,closed=False,caps=True,scale=None):
    """C curva Nx3, S sección Mx2 (n,b), up vector binormal fijo"""
    C=np.array(C)
    T=np.gradient(C,axis=0)
    T/=np.linalg.norm(T,axis=1)[:,None]
    up=np.array(up,float)
    N=np.cross(up,T)
    N/=np.linalg.norm(N,axis=1)[:,None]
    B=np.cross(T,N)
    S=np.array(S)
    m=len(S)
    k=np.ones((len(C),2)) if scale is None else np.array(scale)
    V=(C[:,None]+N[:,None]*(S[None,:,0:1]*k[:,None,0:1])+B[:,None]*(S[None,:,1:2]*k[:,None,1:2])).reshape(-1,3)
    F=quads(len(C),m,closed,True)
    if caps and not closed:
        F+=[tuple(range(m))[::-1],tuple((len(C)-1)*m+i for i in range(m))]
    return V,F
def circ(r,n=14): t=np.arange(n)/n*TAU; return np.stack([r*np.cos(t),r*np.sin(t)],-1)
def rrect(w,h,r,seg=4): return fil([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],r,seg)
def box(c,s,r=.008,axis=2,seg=3):
    """prisma redondeado con chaflán en los extremos, extruido sobre axis"""
    i=[k for k in range(3) if k!=axis]
    R=rrect(s[i[0]],s[i[1]],r,seg)
    L=s[axis]/2
    q=min(r*.6,.006)
    V=[]
    for z,k in((-L,q),(-L+q,0),(L-q,0),(L,q)):
        p=np.zeros((len(R),3))
        f=np.array([1-2*k/s[i[0]],1-2*k/s[i[1]]])
        p[:,i[0]]=R[:,0]*f[0]
        p[:,i[1]]=R[:,1]*f[1]
        p[:,axis]=z
        V.append(p+np.array(c))
    m=len(R)
    return np.concatenate(V),quads(4,m,False,True)+[tuple(range(m))[::-1],tuple(3*m+j for j in range(m))]
# ---------- copa
OFF=(.082,.057)  # centro de la lente (y,z): la excentricidad que dibuja la media luna
G['shell']=lathe(fil([(-.050,.352),(-.050,.402),(-.018,.432),(.050,.452),(.128,.450),(.150,.441),(.150,.412),(.126,.404),(-.030,.396),(-.030,.352)],[.004,.02,.03,.05,.03,.006,.004,.01,.01,.004]),144)
def plate():
    n=160
    R,r=.4375,.2905
    prof=[]  # (s, a) s=0 exterior → 1 interior, sección cerrada
    k=np.linspace(0,1,15)
    front=[(s,.158-.020*np.sin(pi*s)**.8) for s in k]
    prof=[(0.0,.146),(-.0,.152)]+[(.018+.964*s,a) for s,a in front]+[(1.,.152),(1.,.132),(0.,.132)]
    prof=np.array(prof)
    V=[]
    for t in np.arange(n)/n*TAU:
        o=np.array([cos(t)*R,sin(t)*R])
        i=np.array(OFF)+r*np.array([cos(t),sin(t)])
        q=o+(i-o)*prof[:,0:1]
        V.append(np.concatenate([prof[:,1:2],q],1))
    return np.concatenate(V),quads(n,len(prof),True,True)
G['plate']=plate()
G['bezel']=lathe(fil([(.128,.276),(.128,.292),(.160,.292),(.169,.287),(.169,.281),(.158,.276)],[.001,.001,.005,.005,.004,.002],3),128,c=OFF)
G['lens']=lathe([(.160+.024*(1-(r/.279)**2),max(r,1e-4)) for r in np.linspace(.279,0,14)],96,False,OFF)
def padmod(t,A,R,u):
    ph=u*TAU
    w=.0022*np.sin(t*46+3*np.sin(t*5))*np.clip(np.cos(ph-2.6),0,1)**2+.0016*np.sin(t*31+1.3*np.sin(t*7))*np.clip(np.cos(ph-.6),0,1)**2
    return A,R+w
ps=[]
for u in np.arange(40)/40*TAU:
    c,s=cos(u),sin(u)
    e=.72
    a=-.132+.080*np.sign(s)*abs(s)**e
    r=.330+.092*np.sign(c)*abs(c)**e
    g=.010*np.exp(-((u-0.0+pi)%TAU-pi)**2/.006)
    ps.append((a,r-g))
G['pad']=lathe(ps,160,True,mod=padmod)
G['baffle']=lathe([(-.052-.010*(1-(r/.36)**2),max(r,1e-4)) for r in np.linspace(.36,0,12)],96,False)
def magnets(a):
    L=[lathe(fil([(a-.013,.334),(a-.013,.388),(a+.013,.388),(a+.013,.334)],.003,2),128)]
    for i in range(9):
        y=(i-4)*.0735
        h=2*np.sqrt(max(.336**2-(abs(y)+.017)**2,.001))
        L.append(box((a,y,0),(.024,.034,h+.012),.0045,2,3))
    return join(*L)
G['magA']=magnets(.100)
G['magB']=magnets(.018)
G['clamp']=lathe(fil([(.052,.333),(.052,.352),(.066,.352),(.066,.333)],.002,2),128)
# ---------- órbita, pivotes, corona
orb=lathe(fil([(-.008,.482),(-.008,.508),(.072,.508),(.072,.482)],.009,5),176)
L=[orb]
for sg in(1,-1):
    z=sg*.468
    L.append((lambda v,f:(np.stack([v[:,1]*0+.032+v[:,1],v[:,2],v[:,0]*1.+z],-1),f if sg>0 else f))(*lathe(fil([(-.026,.0001),(-.026,.022),(.026,.022),(.026,.0001)],[0,.003,.003,0],2),28,False)))
    L.append((lambda v,f:(np.stack([.032+v[:,1],v[:,2],v[:,0]*sg+sg*.507],-1),f if sg>0 else [q[::-1] for q in f]))(*lathe(fil([(0,.0001),(0,.027),(.007,.027),(.007,.0001)],[0,.002,.004,0],2),36,False)))
G['orbit']=join(*L)
def knurl(t,A,R,u): return A,R+(.0022*np.sign(np.sin(t*40)))*(R>.036)
kv,kf=lathe(fil([(-.026,.0001),(-.026,.040),(.026,.040),(.026,.0001)],[0,.004,.004,0],3),160,False,mod=knurl)
an=np.radians(215)
G['crown']=(np.stack([kv[:,1]+.052,kv[:,2]*1.,kv[:,0]],-1),kf)  # eje z local → se coloca tangente al canto
v=G['crown'][0]
d=np.array([0,cos(an),sin(an)])
tn=np.array([0,-sin(an),cos(an)])
G['crown']=(np.outer(v[:,0]-.052,[1,0,0])+np.outer(v[:,1],d)+np.outer(v[:,2],tn)+d*.446+np.array([.052,0,0]),kf)
# ---------- diadema (en coordenadas del conjunto; copa derecha en x=.80,y=-.36)
CX,CY=.715,-.36
X0=CX+.032
Y0=CY+.60
YT=.93
def arch(n,x0,y0,yt,p=.80,q=.86,t0=0): 
    t=np.linspace(t0,pi-t0,n)
    return np.stack([x0*np.sign(np.cos(t))*abs(np.cos(t))**p,y0+(yt-y0)*np.sin(t)**q,0*t],-1)
A=arch(140,X0,Y0,YT)
rails=[]
low=lambda s:np.array([[s*X0,y,0] for y in np.linspace(CY+.525,Y0,6)])[:-1]
Cv=np.concatenate([low(1),A,low(-1)[::-1]])
for z in(-.060,.060):
    rails.append(sweep(Cv+np.array([0,0,z]),circ(.0175,16),(0,0,1)))
G['rails']=join(*rails)
bl=[]
for s in(1,-1):
    bl.append(box((s*X0,CY+.575,0),(.062,.150,.178),.018,1,5))
    bl.append(box((s*X0,CY+.672,0),(.048,.052,.160),.014,1,4))
i=np.argmin(abs(A[:,0]-.600))
q=A[i]
for s in(1,-1):
    bl.append(box((s*q[0],q[1]-.004,0),(.050,.042,.196),.008,2,3))
G['blocks']=join(*bl)
S=arch(110,q[0]-.004,q[1]-.020,YT-.098,.84,.9)
w=np.interp(abs(S[:,0]),[0,.34,.60],[1.42,1.30,.80])
th=np.interp(abs(S[:,0]),[0,.45,.60],[1.75,1.55,.8])
sec=fil([(-.014,-.105),(.014,-.105),(.014,.105),(-.014,.105)],.012,4)
sec=np.array([p*[1,1] for p in sec])
G['strap']=sweep(S,np.array([(a*(1+.45*(1-(b/.105)**2)),b) for a,b in np.concatenate([np.linspace(sec[k],sec[(k+1)%len(sec)],5)[:-1] if np.linalg.norm(sec[k]-sec[(k+1)%len(sec)])>.05 else sec[k:k+1] for k in range(len(sec))])]),(0,0,1),scale=np.stack([th,w],-1))
def moon(R=.030,q=.80,n=64):
    a=np.linspace(0,TAU,n,endpoint=False)
    import shapely.geometry as g
    A=g.Point(0,0).buffer(R,64).difference(g.Point(R*.17,R*.12).buffer(R*q,64))
    c=np.array(A.exterior.coords)[:-1]
    h=np.array(A.interiors[0].coords)[:-1] if A.interiors else None
    return A
import trimesh
V=[]
FF=[]
o=0
for s in(1,-1):
    m=trimesh.creation.extrude_polygon(moon(),.003)
    v=np.array(m.vertices)
    vv=np.stack([s*(X0+.0302)+s*v[:,2]*1.,v[:,1]+CY+.575,-s*v[:,0]],-1)
    V.append(vv)
    FF+=[tuple(int(k)+o for k in f) for f in m.faces]
    o+=len(v)
G['mark']=(np.concatenate(V),FF)
# ---------- Blender: normales, AO, GLB
bpy.ops.wm.read_factory_settings(use_empty=True)
obs={}
CUP=['shell','plate','bezel','lens','pad','baffle','magA','magB','clamp','orbit','crown']
SM={'pad':80,'strap':70,'rails':60,'lens':60}
for k,(v,f) in G.items():
    m=bpy.data.meshes.new(k)
    m.from_pydata(np.stack([v[:,0],-v[:,2],v[:,1]],-1).tolist(),[],[list(q) for q in f])
    m.update()
    bm=bmesh.new()
    bm.from_mesh(m)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if k in('lens','baffle'):
        for x in bm.faces:
            if (x.normal.x<0)==(k=='lens'):
                x.normal_flip()
    bmesh.ops.triangulate(bm,faces=bm.faces)
    bm.to_mesh(m)
    bm.free()
    m.shade_smooth()
    ob=bpy.data.objects.new(k,m)
    bpy.context.collection.objects.link(ob)
    obs[k]=ob
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    d=ob.modifiers.new('e','EDGE_SPLIT')
    d.split_angle=np.radians(SM.get(k,38))
    bpy.ops.object.modifier_apply(modifier='e')
    if k in CUP:
        ob.location=(CX,0,CY)
    ob.select_set(False)
    print('TRI',k,len(m.polygons),len(ob.data.vertices))
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=64
w=bpy.data.worlds.new('w')
sc.world=w
mt=bpy.data.materials.new('m')
for ob in obs.values():
    ob.data.materials.append(mt)
def bake(solo,dist):
    w.light_settings.distance=dist
    res={}
    for k,ob in obs.items():
        for j,b in obs.items():
            b.hide_render=(solo and j!=k) or (j=='lens' and k!='lens')
        ca=ob.data.color_attributes.get('Col') or ob.data.color_attributes.new('Col','FLOAT_COLOR','POINT')
        ob.data.color_attributes.active_color=ca
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active=ob
        bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
        a=np.empty(len(ob.data.vertices)*4,np.float32)
        ob.data.color_attributes['Col'].data.foreach_get('color',a)
        a=a.reshape(-1,4)[:,0].copy()
        ed=np.empty(len(ob.data.edges)*2,int)
        ob.data.edges.foreach_get('vertices',ed)
        ed=ed.reshape(-1,2)
        for _ in range(2):
            s=a.copy()
            n=np.ones_like(a)
            np.add.at(s,ed[:,0],a[ed[:,1]])
            np.add.at(s,ed[:,1],a[ed[:,0]])
            np.add.at(n,ed.ravel(),1)
            a=s/n
        res[k]=a
    return res
A1=bake(False,.45)
A2=bake(True,.25)
for k,ob in obs.items():
    n=len(ob.data.vertices)
    c=np.ones((n,4),np.float32)
    c[:,0]=np.clip(A1[k],0,1)
    c[:,1]=np.clip(A2[k],0,1)
    ob.data.color_attributes['Col'].data.foreach_set('color',c.ravel())
    ob.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath='/tmp/raw.glb',export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=True,export_yup=True)
