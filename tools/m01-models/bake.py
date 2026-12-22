import bpy, os, json, math
from mathutils import Vector
import os
BASE=os.environ.get('M01_MODELS','/tmp/m01models')
OUT=f'{BASE}/baked'; DL=f'{BASE}/dl'
KK=f'{BASE}/x/low-poly-characters-rigged-animated/models'
meta={}
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def meshes(): return [o for o in bpy.context.scene.objects if o.type=='MESH']
def drop_materials(names):
    names=set(names)
    for o in meshes():
        me=o.data
        kill={i for i,m in enumerate(me.materials) if m and m.name.split('.')[0] in names}
        if not kill: continue
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bpy.ops.object.mode_set(mode='OBJECT')
        for p in me.polygons: p.select = p.material_index in kill
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE')
        bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
def drop_objects(names):
    for o in list(bpy.context.scene.objects):
        if o.name.split('.')[0] in names: bpy.data.objects.remove(o,do_unlink=True)
def crop(box): # blender coords minx,maxx,miny,maxy,minz,maxz : delete faces whose center outside
    for o in meshes():
        me=o.data; mw=o.matrix_world
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        bpy.ops.object.mode_set(mode='OBJECT')
        for p in me.polygons:
            c=mw@p.center
            p.select=not(box[0]<=c.x<=box[1] and box[2]<=c.y<=box[3] and box[4]<=c.z<=box[5])
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE')
        bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
def apply_all():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.make_single_user(object=True,obdata=True)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for o in meshes():
        bpy.context.view_layer.objects.active=o
        for m in list(o.modifiers):
            try: bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception as e: print('mod fail',o.name,m.name,e)
def tris():
    n=0
    for o in meshes():
        o.data.calc_loop_triangles(); n+=len(o.data.loop_triangles)
    return n
def decimate(target):
    # Presupuesto por material: las piezas ligeras (caja del remolque, puertas)
    # quedan intactas; el diezmado cae sobre ruedas/tornillería/interiores.
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=meshes()[0]
    if len(meshes())>1: bpy.ops.object.join()
    o=meshes()[0]
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL')
    bpy.ops.object.mode_set(mode='OBJECT')
    parts=[]
    for p in meshes():
        p.data.calc_loop_triangles(); parts.append((p,len(p.data.loop_triangles)))
    total=sum(n for _,n in parts)
    if total<=target: return total
    light=sum(n for _,n in parts if n<=120)
    heavy=[(p,n) for p,n in parts if n>120]
    budget=max(0,target-light)
    wsum=sum(n**0.5 for _,n in heavy)
    for p,n in heavy:
        share=max(40,int(budget*(n**0.5)/wsum))
        if share>=n: continue
        bpy.context.view_layer.objects.active=p; p.select_set(True)
        mod=p.modifiers.new('dec','DECIMATE'); mod.ratio=share/n; mod.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=mod.name); p.select_set(False)
    return tris()
def finish(name,target=None,scale=1.0):
    for o in meshes():
        o.vertex_groups.clear()
        if o.data.shape_keys: o.shape_key_clear()
    if scale!=1.0:
        for o in meshes(): o.scale=(scale,scale,scale)
    # delete non-mesh, join
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH': bpy.data.objects.remove(o,do_unlink=True)
    apply_all()
    before=tris()
    after=decimate(target) if target else before
    if target and after>target*1.2: after=decimate(target)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=meshes()[0]
    if len(meshes())>1: bpy.ops.object.join()
    o=meshes()[0]; me=o.data
    me.calc_loop_triangles()
    import numpy as np
    nv=len(me.vertices); co=np.empty(nv*3,dtype=np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    # world = identity after apply_all (location/rotation/scale applied, parent cleared)
    pos_g=np.stack([co[:,0],co[:,2],-co[:,1]],axis=1)
    nt=len(me.loop_triangles); lv=np.empty(nt*3,dtype=np.int32); me.loop_triangles.foreach_get('vertices',lv); lv=lv.reshape(-1,3)
    lp=np.empty(nt*3,dtype=np.int32); me.loop_triangles.foreach_get('loops',lp); lp=lp.reshape(-1,3)
    pidx=np.empty(nt,dtype=np.int32); me.loop_triangles.foreach_get('polygon_index',pidx)
    pmat=np.empty(len(me.polygons),dtype=np.int32); me.polygons.foreach_get('material_index',pmat)
    mat=pmat[pidx]
    # corner normals
    try:
        cn=np.empty(len(me.loops)*3,dtype=np.float32); me.corner_normals.foreach_get('vector',cn); cn=cn.reshape(-1,3)
    except Exception:
        cn=np.zeros((len(me.loops),3),dtype=np.float32)
        vn=np.empty(nv*3,dtype=np.float32); me.vertices.foreach_get('normal',vn); vn=vn.reshape(-1,3)
        loopv=np.empty(len(me.loops),dtype=np.int32); me.loops.foreach_get('vertex_index',loopv); cn=vn[loopv]
    nor_g=np.stack([cn[:,0],cn[:,2],-cn[:,1]],axis=1)
    uv=np.zeros((len(me.loops),2),dtype=np.float32)
    if me.uv_layers:
        me.uv_layers.active.data.foreach_get('uv',uv.ravel())
    corners_pos=pos_g[lv].reshape(-1,3); corners_nor=nor_g[lp].reshape(-1,3); corners_uv=uv[lp].reshape(-1,2)
    corners_mat=np.repeat(mat,3)
    # winding: blender->gltf mirror flips orientation; reverse each tri
    idx=np.arange(len(corners_pos)).reshape(-1,3)[:,::-1].ravel()
    corners_pos,corners_nor,corners_uv,corners_mat=corners_pos[idx],corners_nor[idx],corners_uv[idx],corners_mat[idx]
    mats=[]
    os.makedirs(f'{OUT}/tex',exist_ok=True)
    for mi,m in enumerate(me.materials):
        info={'name':m.name if m else f'mat{mi}','color':[1,1,1,1],'rough':0.8,'metal':0.0,'image':None}
        if m and m.use_nodes:
            for node in m.node_tree.nodes:
                if node.type=='BSDF_PRINCIPLED':
                    info['color']=list(node.inputs['Base Color'].default_value)
                    info['rough']=float(node.inputs['Roughness'].default_value)
                    info['metal']=float(node.inputs['Metallic'].default_value)
                    info['alpha']=float(node.inputs['Alpha'].default_value)
                    for link in m.node_tree.links:
                        if link.to_node==node and link.to_socket.name=='Base Color' and link.from_node.type=='TEX_IMAGE' and link.from_node.image:
                            img=link.from_node.image
                            fn=f"{name}_{mi}_{img.name}.png".replace('/','_')
                            try:
                                img.filepath_raw=f'{OUT}/tex/{fn}'; img.save(); info['image']=fn
                            except Exception as e: print('img save fail',fn,e)
        mats.append(info)
    np.savez_compressed(f'{OUT}/{name}.npz',pos=corners_pos,nor=corners_nor,uv=corners_uv,mat=corners_mat)
    bb=[[float(corners_pos[:,i].min()),float(corners_pos[:,i].max())] for i in range(3)]
    gbb=[[bb[0][0],bb[1][0],bb[2][0]],[bb[0][1],bb[1][1],bb[2][1]]]
    meta[name]={'tris_before':before,'tris':int(nt),'bbox_gltf':gbb,'materials':mats}
    print('BAKED',name,before,'->',nt,'gltf bbox',[[round(x,2) for x in r] for r in gbb],flush=True)

INTERIOR=['Seat','Seat_Insert','Headliner','Pedal','Belt_Red','Screen_Edge','Screens','Lining','Lining_Dark','Labels','Plate','Plate_Back','Dash','Console','Door_Card','Carpet','Mirror_Interior']
def glb(name,path,target,drop=(),drop_obj=(),crop_box=None):
    reset(); bpy.ops.import_scene.gltf(filepath=path)
    if drop_obj: drop_objects(drop_obj)
    if drop: drop_materials(drop)
    if crop_box: crop(crop_box)
    finish(name,target)

glb('trailer-dry',f'{DL}/dry-van-trailer.glb',6000,drop=INTERIOR)
glb('trailer-curtain',f'{DL}/curtainside-trailer.glb',6000,drop=INTERIOR)
glb('luton',f'{DL}/luton-van.glb',5500,drop=INTERIOR)
glb('car-sedan',f'{DL}/executive-sedan.glb',2600,drop=INTERIOR)
glb('car-offroader',f'{DL}/boxy-off-roader.glb',3000,drop=INTERIOR)
glb('car-retro',f'{DL}/retro-city-car.glb',2400,drop=INTERIOR)
glb('covered-car',f'{DL}/covered_car/covered_car.gltf',4500)
glb('grandstand',f'{DL}/covered-race-grandstand.glb',3600,drop=['Dirt','Grass_Track','Chain_Link','Post_Grey'])
glb('pit-garage',f'{DL}/pit-garage-block.glb',None,
    drop=['Dirt','Paddock','Track_Asphalt','Concrete_Slab','Tyre_Wall','Gantry_Grey'],
    drop_obj=['CarA','CarB','TyresA','TyresB'],crop_box=(-12.6,12.6,-5.4,11.2,-0.1,13.0))
glb('canopy',f'{DL}/pop-up-canopy-tent.glb',None)
glb('pergola',f'{DL}/timber-pergola.glb',None)
glb('barrel',f'{DL}/Barrel_01/Barrel_01.gltf',500)
glb('tyre',f'{DL}/old_tyre/old_tyre.gltf',220)

def person(name,char,pose,target=340):
    reset(); bpy.ops.import_scene.gltf(filepath=f'{KK}/{char}.glb')
    drop_objects(['Icosphere'])
    arm=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
    act=bpy.data.actions[pose+'_Esqueleto']
    arm.animation_data.action=act
    bpy.context.scene.frame_set(int((act.frame_range[0]+act.frame_range[1])/2))
    # apply armature modifier on meshes (evaluated pose)
    for o in meshes():
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        for m in list(o.modifiers):
            if m.type=='ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(False)
    finish(name,target)

person('sit-a','crowd_spectator_man_blue_tshirt','sentar')
person('sit-b','crowd_spectator_woman_pink_tshirt','sentar')
person('sit-c','crowd_spectator_old_man_blue_polo','sentar')
person('stand-a','crowd_spectator_man_green_jacket_jeans','parado')
person('stand-b','crowd_spectator_woman_green_polo','parado')
person('cheer','crowd_spectator_man_red_tshirt_shorts','torcer')
person('marshal','crowd_marshal_man_orange_vest','parado',500)
person('mechanic','crowd_mechanic_man_navy_overalls','parado',420)

# Rocketbox seated
reset(); bpy.ops.import_scene.fbx(filepath=f'{DL}/rocketbox/Male_Adult_01.fbx')
avatar_arm=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
avatar_arm.animation_data_clear()
before=set(bpy.context.scene.objects)
bpy.ops.import_scene.fbx(filepath=f'{DL}/rocketbox/m_sit_chair_idle_neutral_01.fbx')
new=[o for o in bpy.context.scene.objects if o not in before]
anim_arm=[o for o in new if o.type=='ARMATURE'][0]
bpy.context.scene.frame_set(400)
for pb in avatar_arm.pose.bones:
    if anim_arm.pose.bones.get(pb.name):
        c=pb.constraints.new('COPY_TRANSFORMS'); c.target=anim_arm; c.subtarget=pb.name
        c.target_space='WORLD'; c.owner_space='WORLD'
bpy.context.view_layer.update()
print('ROCKET retarget via constraints')
# textures
texmap={'m002_body':'m002_body_color.tga','m002_head':'m002_head_color.tga','m002_opacity':'m002_opacity_color.tga'}
for m in bpy.data.materials:
    key=m.name.split('.')[0]
    if key in texmap:
        m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
        out=nt.nodes.new('ShaderNodeOutputMaterial'); bs=nt.nodes.new('ShaderNodeBsdfPrincipled')
        tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(f'{DL}/rocketbox/{texmap[key]}')
        nt.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
        if key=='m002_opacity':
            nt.links.new(tx.outputs['Alpha'],bs.inputs['Alpha']); m.blend_method='CLIP'
        nt.links.new(bs.outputs['BSDF'],out.inputs['Surface'])
for o in meshes():
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    for m in list(o.modifiers):
        if m.type=='ARMATURE':
            try: bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception as e: print('rocket mod fail',e)
    o.select_set(False)
for o in new: bpy.data.objects.remove(o,do_unlink=True)
finish('rocketbox',4500)
json.dump(meta,open(f'{OUT}/meta.json','w'),indent=1)
print('DONE')
