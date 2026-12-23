"""Fotografía de estudio del N1 con Cycles. uso: python3 studio.py toma ancho alto muestras salida [acabado]"""
import bpy
import sys
import math
import numpy as np
from mathutils import Vector,Matrix,Euler
shot,W,H,SPP,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
FIN=sys.argv[6] if len(sys.argv)>6 else 'grafito'
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
F={'grafito':dict(plate='#4a4a50',shell='#17171a',metal='#b9b9bf',soft='#212024',mag='#77777d',pr=.34),
   'plata':dict(plate='#d3d2d6',shell='#dddce0',metal='#dedee2',soft='#8f8d95',mag='#aaaab0',pr=.30),
   'malva':dict(plate='#8a7f96',shell='#3a3441',metal='#cfc9d6',soft='#5b5168',mag='#8a8494',pr=.32),
   'arena':dict(plate='#c5b49f',shell='#ddd5c9',metal='#d9cdbd',soft='#8d7f6f',mag='#a99f92',pr=.32)}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/tmp/raw.glb')
src={o.name.split('.')[0]:o for o in bpy.data.objects if o.type=='MESH'}
sc=bpy.context.scene
CX,CZ=.715,-.36
def node(m): m.use_nodes=True; n=m.node_tree; return n,n.nodes['Principled BSDF']
def mat(name,col,rough,metal=0,**k):
    m=bpy.data.materials.new(name)
    n,b=node(m)
    b.inputs['Base Color'].default_value=lin(col)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    if k.get('coat'):
        b.inputs['Coat Weight'].default_value=k['coat']
        b.inputs['Coat Roughness'].default_value=.06
    if k.get('sheen'):
        b.inputs['Sheen Weight'].default_value=k['sheen']
        b.inputs['Sheen Roughness'].default_value=.4
    L=n.links
    N=n.nodes
    tc=N.new('ShaderNodeTexCoord')
    def math_(op,a,b_=None,c=None):
        q=N.new('ShaderNodeMath')
        q.operation=op
        for i,v in enumerate((a,b_,c)):
            if v is None:
                continue
            if isinstance(v,(int,float)):
                q.inputs[i].default_value=v
            else:
                L.new(v,q.inputs[i])
        return q.outputs[0]
    sep=N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'],sep.inputs[0])
    x,y,z=sep.outputs   # objeto: x eje, y=-z local, z=y local
    def bump(h,s,d=.002):
        q=N.new('ShaderNodeBump')
        q.inputs['Strength'].default_value=s
        q.inputs['Distance'].default_value=d
        L.new(h,q.inputs['Height'])
        L.new(q.outputs[0],b.inputs['Normal'])
    if k.get('groove'):
        r=math_('SQRT',math_('ADD',math_('POWER',math_('SUBTRACT',z,.082),2.),math_('POWER',math_('ADD',y,.057),2.)))
        bump(math_('SINE',math_('MULTIPLY',r,980.)),.16,.0012)
        b.inputs['Anisotropic'].default_value=.0
    if k.get('knit'):
        th=math_('ARCTAN2',y,z) if k['knit']=='pad' else math_('MULTIPLY',x,2.6)
        rr=math_('SQRT',math_('ADD',math_('POWER',y,2.),math_('POWER',z,2.)))
        v=math_('MULTIPLY',math_('ADD',x,math_('MULTIPLY',rr,1.3)),520.) if k['knit']=='pad' else math_('MULTIPLY',y,430.)
        u=math_('MULTIPLY',th,210.)
        hx=math_('MULTIPLY',math_('SINE',u),math_('SINE',math_('ADD',v,math_('MULTIPLY',math_('SIGN',math_('SINE',math_('MULTIPLY',u,.5))),1.57))))
        bump(hx,.55,.004)
    if k.get('noise'):
        q=N.new('ShaderNodeTexNoise')
        q.inputs['Scale'].default_value=k['noise']
        L.new(tc.outputs['Object'],q.inputs['Vector'])
        bump(q.outputs[0],.10,.002)
    if k.get('mesh'):
        s=56.
        hx=math_('MULTIPLY',math_('SINE',math_('MULTIPLY',y,s*3.1416)),math_('SINE',math_('MULTIPLY',z,s*3.1416)))
        bump(hx,.8,.006)
    return m
def film_mat():
    m=mat('film','#8f86a8',.25,.9)
    n,b=node(m)
    return m
def glass():
    m=bpy.data.materials.new('lens')
    n,b=node(m)
    b.inputs['Base Color'].default_value=(.09,.085,.10,1)
    b.inputs['Roughness'].default_value=.02
    b.inputs['Transmission Weight'].default_value=1
    b.inputs['IOR'].default_value=1.35
    return m
def build(fin):
    f=F[fin]
    M=dict(shell=mat('shell',f['shell'],.30,0,coat=.55,noise=900),plate=mat('plate',f['plate'],f['pr'],1,groove=1),metal=mat('metal',f['metal'],.14,1),rough=mat('rough',f['metal'],.30,1,noise=700),lens=glass(),pad=mat('pad',f['soft'],.88,0,knit='pad',sheen=.5),strap=mat('strap',f['soft'],.85,0,knit='strap',sheen=.5),baffle=mat('baffle',f['soft'],.9,0,mesh=1),mag=mat('mag',f['mag'],.30,1,noise=600),film=film_mat())
    of=dict(shell='shell',plate='plate',bezel='metal',lens='lens',pad='pad',baffle='baffle',magA='mag',magB='mag',clamp='metal',orbit='metal',crown='rough',rails='metal',blocks='rough',strap='strap',mark='metal')
    root=bpy.data.objects.new('N1',None)
    sc.collection.objects.link(root)
    for k,mk in of.items():
        cup=k not in('rails','blocks','strap','mark')
        for s in ((1,-1) if cup else (0,)):
            o=src[k].copy()
            o.data=src[k].data.copy()
            sc.collection.objects.link(o)
            o.parent=None
            o.matrix_world=Matrix.Identity(4)
            o.data.materials.clear()
            o.data.materials.append(M[mk])
            o.parent=root
            if cup:
                o.location=(s*CX,0,CZ)
                o.rotation_mode='XYZ'
                o.rotation_euler=(0,0,0 if s>0 else math.pi)
    for s in(1,-1):
        bpy.ops.mesh.primitive_circle_add(radius=.336,vertices=96,fill_type='NGON')
        o=bpy.context.object
        o.data.materials.append(M['film'])
        o.parent=root
        o.rotation_euler=(0,math.pi/2,0)
        o.location=(s*(CX+.06),0,CZ)
    return root
sc.render.engine='CYCLES'
sc.cycles.samples=SPP
sc.cycles.use_denoising=True
sc.cycles.max_bounces=9
sc.cycles.caustics_reflective=False
sc.cycles.caustics_refractive=False
sc.render.resolution_x=W
sc.render.resolution_y=H
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.02
w=bpy.data.worlds.new('w')
sc.world=w
w.use_nodes=True
WB=w.node_tree.nodes['Background']
def amb(c,s): WB.inputs[0].default_value=lin(c); WB.inputs[1].default_value=s
def area(loc,tgt,size,power,col='#ffffff',sy=None,vis=False):
    l=bpy.data.lights.new('a','AREA')
    l.energy=power
    l.color=lin(col)[:3]
    l.shape='RECTANGLE'
    l.size=size
    l.size_y=sy or size
    o=bpy.data.objects.new('a',l)
    sc.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    o.visible_camera=vis
    return o
def cam(loc,tgt,f=70,roll=0,shift=(0,0),dof=None):
    c=bpy.data.cameras.new('c')
    c.lens=f
    c.shift_x,c.shift_y=shift
    c.sensor_fit='AUTO'
    o=bpy.data.objects.new('c',c)
    sc.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    sc.camera=o
    if dof:
        c.dof.use_dof=True
        c.dof.focus_distance=(Vector(dof[0])-Vector(loc)).length
        c.dof.aperture_fstop=dof[1]
def cyc(col,z=-.925,rough=.75,back=5.5,r=2.2):
    """ciclorama: suelo y fondo sin esquina"""
    P=[(-9,0)]
    P=[(-12,z)]+[(back-r+r*math.sin(a),z+r-r*math.cos(a)) for a in np.linspace(0,math.pi/2,24)]+[(back,14)]
    V=[]
    Fc=[]
    for x in(-16,16):
        V+=[(x,p[0],p[1]) for p in P]
    n=len(P)
    Fc=[(i,i+1,n+i+1,n+i) for i in range(n-1)]
    m=bpy.data.meshes.new('cyc')
    m.from_pydata(V,[],Fc)
    m.shade_smooth()
    o=bpy.data.objects.new('cyc',m)
    sc.collection.objects.link(o)
    m.materials.append(mat('cyc',col,rough))
    return o
exec(open(__file__.replace('studio.py','shots.py')).read())
for o in src.values():
    o.hide_render=True
sc.render.filepath=OUT
sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
