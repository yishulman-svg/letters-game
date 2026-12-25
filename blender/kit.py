"""Small modelling kit shared by all scripts: one palette, rounded toy shapes, GLB export."""
import bpy, math, os
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PALETTE = dict(
    stone='E9D3A6', stone2='D9BC86', stone3='F4E5C4', dark='7A5C3E', wood='B57B4A', white='FFFDF7', black='2B2140',
    purple='7C4DFF', pink='FF5FA2', orange='FFA63D', turq='2EC4B6', yellow='FFD84D', red='F2545B', blue='4D8DFF',
    grass='8CCB5E', leaf='4FA35A', cypress='2F7D4F', olive='93A871', path='F0DDB8', water='6FD0F0', metal='B9C0CC', gold='E8B23A',
    skin='F2C09A', skin2='D99A6C', hairbrown='6B3F26', hairblack='33241F', hairred='B5562B', hairblond='D9A54A', navy='2F3E7A',
    blush='F59A8B', shell='5FA86A', turtle='A9D77B', lion='F0B04A', mane='B9652B')
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(c): return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
def mat(name):
    m = bpy.data.materials.get(name)
    if m: return m
    h = PALETTE[name]; rgb = [lin(int(h[i:i+2], 16)/255) for i in (0, 2, 4)]
    m = bpy.data.materials.new(name); m.use_nodes = True; m.diffuse_color = (*rgb, 1)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = .85
    return m
def finish(o, color, loc, rot=(0, 0, 0), bevel=0, smooth=True):
    o.location = loc; o.rotation_euler = [math.radians(r) for r in rot]; o.data.materials.append(mat(color))
    bpy.context.view_layer.update()
    if bevel:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
        bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if smooth: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o
def box(color, loc, size, rot=(0, 0, 0), bevel=.05):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = size
    return finish(o, color, loc, rot, bevel)
def cyl(color, loc, r, h, r2=None, rot=(0, 0, 0), n=16, bevel=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return finish(bpy.context.object, color, loc, rot, bevel)
def ball(color, loc, r, scale=(1, 1, 1), rot=(0, 0, 0), n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=max(6, n*5//8), radius=r); o = bpy.context.object; o.scale = scale
    return finish(o, color, loc, rot)
def torus(color, loc, r, t, rot=(0, 0, 0), n=20):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=n, minor_segments=8)
    return finish(bpy.context.object, color, loc, rot)
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = o.data.name = name
    return o
def export(path, **kw):
    p = os.path.join(ROOT, 'public', 'models', path); os.makedirs(os.path.dirname(p), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_yup=True, export_texcoords=False, **kw)
    print('EXPORTED', path, os.path.getsize(p)//1024, 'KB')
def shot(path, cam, target, size=(1200, 800), lens=40):
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.resolution_x, s.render.resolution_y = size
    s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .78, 1, 1); bg.inputs[1].default_value = .75
    if 'sun' not in bpy.data.objects:
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 2.6; l.angle = .1; o = bpy.data.objects.new('sun', l); s.collection.objects.link(o)
        o.rotation_euler = (math.radians(48), math.radians(12), math.radians(35))
    c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_end = 500; o = bpy.data.objects.new('c', c); s.collection.objects.link(o)
    o.location = cam; o.rotation_euler = (Vector(target)-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    s.render.filepath = path; bpy.ops.render.render(write_still=True)
