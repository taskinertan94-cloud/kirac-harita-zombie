# Sokak eşyaları: Blender'da modellenir, köşelere ortam gölgesi (AO) pişirilir. Çıktı: esya.blend, esya.glb, esya.json
import bpy,math,json,sys,os
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'esya'; os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
M={}
def mat(n,c):
    if n not in M:
        m=bpy.data.materials.new(n); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*c,1); m.diffuse_color=(*c,1); M[n]=m
    return M[n]
CEL=mat('celik',(.33,.35,.37));KOY=mat('koyu',(.035,.04,.045));CAM=mat('cam',(.13,.2,.24));ACK=mat('acik',(.75,.75,.72));KIR=mat('kirmizi',(.6,.03,.03));SARI=mat('sari',(.75,.4,.02));YES=mat('yesil',(.02,.42,.12));KON=mat('konteyner',(.03,.17,.07));AHS=mat('ahsap',(.32,.15,.06));LED=mat('led',(1,.93,.78));MAV=mat('mavi',(.02,.1,.36))
parts=[]
def bit(o,m,bev=0,seg=2):
    o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'
    parts.append(o); return o
def kutu(x,y,z,w,d,h,m,bev=.012,rx=0,ry=0,rz=0,seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=(rx,ry,rz)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return bit(o,m,bev,seg)
def sil(x,y,z,r,h,m,rx=0,ry=0,rz=0,v=14,bev=.008,r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=h,location=(x,y,z),rotation=(rx,ry,rz))
    else: bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r2,depth=h,location=(x,y,z),rotation=(rx,ry,rz))
    return bit(bpy.context.object,m,bev)
def boru(ps,r,m,res=3):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.resolution_u=7; s=c.splines.new('BEZIER'); s.bezier_points.add(len(ps)-1)
    for b,p in zip(s.bezier_points,ps): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.convert(target='MESH'); return bit(bpy.context.object,m)
# her eşyada yol +X yönünde, taban z=0
def lamba():
    sil(0,0,.12,.17,.24,KOY,bev=.02); sil(0,0,3.9,.095,7.4,CEL,r2=.055,v=12); boru([(0,0,7.5),(.12,0,8.15),(.7,0,8.45),(1.5,0,8.5)],.042,CEL,2); kutu(1.75,0,8.49,.78,.3,.1,KOY,.035,ry=-.06,seg=3); kutu(1.78,0,8.43,.6,.22,.03,LED,.008,ry=-.06); kutu(.02,0,1.1,.1,.13,.42,KOY,.015)
def durak():
    for y in(-1.75,1.75):
        for x in(-.62,.5): kutu(x,y,1.25,.07,.07,2.5,KOY,.012)
    kutu(-.02,0,2.56,1.55,3.95,.11,KOY,.035,seg=3); kutu(.74,0,2.56,.03,3.7,.16,MAV,.008); kutu(-.62,0,1.3,.02,3.4,1.85,CAM,.004)
    for y in(-.6,.6): kutu(-.62,y,1.3,.04,.04,1.9,KOY,.006)
    kutu(-.1,-1.75,1.3,.95,.05,1.85,ACK,.012); kutu(-.1,-1.785,1.3,.84,.02,1.7,KIR,.006); kutu(-.1,1.75,1.3,.95,.02,1.85,CAM,.004)
    for i in range(4): kutu(-.44+i*.105,0,.47,.085,2.5,.035,AHS,.01)
    for y in(-1,1): kutu(-.28,y,.23,.4,.05,.44,KOY,.012)
    sil(.72,2.25,1.35,.035,2.7,CEL); kutu(.72,2.25,2.55,.04,.5,.5,MAV,.02); kutu(.745,2.25,2.55,.012,.3,.3,ACK,.01)
def isik():
    sil(0,0,.08,.14,.16,KOY,bev=.02); sil(0,0,1.75,.06,3.4,CEL,v=12)
    kutu(.0,-.17,2.95,.24,.32,.98,KOY,.035,seg=3); kutu(-.13,-.17,2.95,.02,.5,1.16,KOY,.01)
    for z,m in((3.24,KIR),(2.95,SARI),(2.66,YES)):
        sil(.125,-.17,z,.105,.03,m,ry=math.pi/2,v=18,bev=.006); boru([(.13,-.29,z+.02),(.2,-.25,z+.1),(.22,-.17,z+.135),(.2,-.09,z+.1),(.13,-.05,z+.02)],.012,KOY,1)
def konteyner():
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.72)); o=bpy.context.object; o.scale=(1.0,1.36,.92); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for v in o.data.vertices:
        if v.co.z<0: v.co.x*=.8; v.co.y*=.86
    bit(o,KON,.05,3)
    for i in range(5): kutu(.485,-.5+i*.25,.76,.05,.05,.7,KON,.014,ry=.11); kutu(-.485,-.5+i*.25,.76,.05,.05,.7,KON,.014,ry=-.11)
    kutu(0,0,1.19,1.1,1.46,.07,KON,.025); kutu(-.12,0,1.27,.86,1.4,.09,KOY,.04,ry=.05,seg=3); kutu(.36,0,1.27,.14,1.0,.05,KOY,.02)
    for x in(-.32,.32):
        for y in(-.45,.45): sil(x,y,.1,.1,.06,KOY,rx=math.pi/2,bev=.01); kutu(x,y,.22,.08,.1,.12,CEL,.01)
    for y in(-.77,.77): sil(0,y,1.02,.03,.1,CEL,rx=math.pi/2)
def bank():
    for y in(-.68,.68):
        boru([(.27,y,0),(.24,y,.3),(.25,y,.42)],.025,KOY,2); boru([(-.24,y,0),(-.2,y,.42),(-.33,y,.9)],.025,KOY,2); kutu(0,y,.41,.5,.05,.035,KOY,.01)
    for i in range(5): kutu(-.2+i*.105,0,.445,.088,1.7,.03,AHS,.01)
    for i in range(4): kutu(-.225-i*.028,0,.57+i*.1,.028,1.7,.08,AHS,.01,ry=-.27)
sc.render.engine='CYCLES'; sc.cycles.samples=48; sc.cycles.device='CPU'; w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=1.6
J={}
for i,(ad,f) in enumerate(dict(lamba=lamba,durak=durak,isik=isik,konteyner=konteyner,bank=bank).items()):
    parts=[]; f(); bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; o.name=ad; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38)) if hasattr(bpy.ops.object,'shade_smooth_by_angle') else None
    bpy.ops.object.modifier_add(type='TRIANGULATE'); bpy.ops.object.convert(target='MESH')
    bpy.ops.mesh.primitive_plane_add(size=12); yer=bpy.context.object
    ca=o.data.color_attributes.new('ao','FLOAT_COLOR','CORNER'); o.data.color_attributes.active_color=ca
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; sc.render.bake.target='VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    bpy.data.objects.remove(yer); me=o.data; ao=me.color_attributes['ao'].data
    if hasattr(me,'calc_normals_split'): me.calc_normals_split()
    vs={};P=[];N=[];C=[];I=[]
    for t in me.polygons:
        c=me.materials[t.material_index].diffuse_color
        for li in t.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co; n=me.corner_normals[li].vector if hasattr(me,'corner_normals') else me.loops[li].normal; a=.25+.75*min(1,ao[li].color[0]*1.15); e=1 if c[0]>.99 else a
            k=(round(v.x,3),round(v.z,3),round(-v.y,3),round(n.x,2),round(n.z,2),round(-n.y,2),*(round(q*e,3) for q in c[:3]))
            if k not in vs: vs[k]=len(vs); P+=k[:3];N+=k[3:6];C+=k[6:]
            I.append(vs[k])
    J[ad]=dict(p=P,n=N,c=C,i=I); print(ad,len(vs),len(I)//3); o.location.x=i*5
json.dump(J,open(out+'/esya.json','w'),separators=(',',':'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out+'/esya.blend'))
try: bpy.ops.export_scene.gltf(filepath=os.path.abspath(out+'/esya.glb'))
except Exception as e: print('glb',e)
