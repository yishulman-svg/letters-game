"""Children and grown-ups on the KayKit (CC0) skeleton and movements, with our own faces and clothes."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
SRC = os.path.join(ROOT, 'assets-src/KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf/Rogue.glb')
KEEP = {'Idle': 'idle', 'Walking_A': 'walk', 'Running_A': 'run', 'Cheer': 'cheer', 'Interact': 'point', 'Sit_Floor_Idle': 'sit', 'PickUp': 'pick'}
def ss(a, b, x):
    t = max(0, min(1, (x-a)/(b-a))); return t*t*(3-2*t)

def person(name, skin='skin', hair='hairbrown', style='braids', top='pink', bottom='purple', trim='white', bag=None, boy=False, scarf=None, shot_only=False):
    reset(); bpy.ops.import_scene.gltf(filepath=SRC)
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    for o in list(bpy.data.objects):
        if o != rig: bpy.data.objects.remove(o)
    rig.animation_data.action = None
    for t in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(t)
    for a in list(bpy.data.actions):
        if a.name in KEEP: a.name = KEEP[a.name]; a.use_fake_user = True
        else: bpy.data.actions.remove(a)
    for b in rig.pose.bones: b.matrix_basis.identity()
    parts = []
    def bind(o, fn):
        """fn(co) -> {bone: weight}"""
        for v in o.data.vertices:
            for bone, w in fn(v.co).items():
                if w > 0: (o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone)).add([v.index], w, 'REPLACE')
        parts.append(o)
    to = lambda bone: (lambda co: {bone: 1})
    H = to('head')
    # head: large and round, child proportions
    z = 1.72
    bind(ball(skin, (0, 0, z), .52, (1, .92, .94), n=40), H)
    for s in (-1, 1):
        bind(ball(skin, (s*.5, .02, z-.04), .1, (.6, 1, 1.1)), H)
        bind(ball('black', (s*.185, -.438, z-.02), .08, (.84, .45, 1.24), n=24), H)
        bind(ball('hairred', (s*.185, -.4565, z-.045), .058, (.82, .4, 1.0), n=20), H)
        bind(ball('black', (s*.185, -.4655, z-.025), .04, (.82, .4, 1.1), n=16), H)
        bind(ball('white', (s*.185+.022, -.481, z+.022), .022, n=10), H); bind(ball('white', (s*.185-.02, -.478, z-.062), .011, n=8), H)
        if not boy:
            for q in (0, 1): bind(cyl('black', (s*(.248+.016*q), -.425+.012*q, z+.052-.035*q), .009, .055, .003, rot=(0, s*(52+16*q), 0), n=6), H)
        bind(ball('blush', (s*.3, -.362, z-.165), .07, (1, .3, .62), rot=(0, 0, s*40)), H)
        bind(cyl(hair, (s*.185, -.452, z+.15), .012, .11, rot=(12, 90+s*2, 0), n=6), H)
    bind(ball(skin, (0, -.49, z-.1), .034), H)
    smile = bpy.data.curves.new('smile', 'CURVE'); smile.dimensions = '3D'; smile.bevel_depth = .017; smile.bevel_resolution = 2; smile.use_fill_caps = True
    sp = smile.splines.new('POLY'); sp.points.add(10)
    for i in range(11):
        a = math.radians(-58+11.6*i); sp.points[i].co = (.135*math.sin(a), -.462+.028*math.sin(a)**2, z-.13-.09*math.cos(a), 1)
    so = bpy.data.objects.new('smile', smile); bpy.context.scene.collection.objects.link(so)
    bpy.ops.object.select_all(action='DESELECT'); so.select_set(True); bpy.context.view_layer.objects.active = so; bpy.ops.object.convert(target='MESH')
    so = bpy.context.object; so.data.materials.clear(); bind(finish(so, 'red', (0, 0, 0)), H)
    if scarf:
        bind(ball(scarf, (0, .1, z+.07), .575, (1, .95, .98), n=24), H)
        bind(torus('white', (0, .0, z+.17), .535, .045, rot=(-14, 0, 0), n=28), H)
        for q in (-.2, 0, .2): bind(ball('yellow', (q, -.52+.35*abs(q), z+.31), .045, n=8), H)
        bind(ball(scarf, (0, .58, z-.28), .16), H)
        for s in (-1, 1): bind(ball(scarf, (s*.12, .62, z-.55), .13, (.6, .45, 2), rot=(0, s*14, 0)), H)
    else:
        bind(ball(hair, (0, .085, z+.075), .55, (1, .93, .96), n=40), H)
        for x, r in ((-.25, 26), (0, 0), (.25, -26)): bind(ball(hair, (x, -.3+.35*abs(x), z+.31-.12*abs(x)), .22, (1.05, .6, .52), rot=(38, r, 0), n=24), H)
    if style == 'braids':
        for s in (-1, 1):
            for i in range(4): bind(ball(hair, (s*(.5+.02*i), .1, z-.22-.13*i), .115-.012*i, n=10), H)
            bind(torus(trim, (s*.56, .1, z-.67), .06, .028, n=10), H); bind(ball(hair, (s*.565, .1, z-.75), .075, (1, 1, 1.3), n=10), H)
    elif style == 'pony':
        bind(torus(trim, (0, .56, z+.2), .1, .04, rot=(70, 0, 0), n=12), H)
        for i in range(4): bind(ball(hair, (0, .68+.03*i, z+.12-.17*i), .17-.02*i, n=12), H)
    elif style == 'bob':
        for s in (-1, 1): bind(ball(hair, (s*.4, .1, z-.22), .24, (.6, 1.25, 1.2)), H)
    if boy: bind(ball(trim, (0, .17, z+.52), .27, (1, 1, .28), rot=(-16, 0, 0)), H)
    # torso, collar
    torso = lambda co: {'hips': 1-ss(.55, .75, co.z), 'spine': ss(.55, .75, co.z)*(1-ss(.85, 1.05, co.z)), 'chest': ss(.85, 1.05, co.z)}
    bind(cyl(top, (0, 0, .9), .335, .72, .235, n=20, bevel=.05), torso)
    bind(torus(trim, (0, 0, 1.235), .17, .055, n=16), to('chest'))
    # full-length sleeves, hands
    for s, k in ((1, 'l'), (-1, 'r')):
        arm = lambda co, s=s, k=k: {'upperarm.'+k: 1-ss(.38, .52, s*co.x), 'lowerarm.'+k: ss(.38, .52, s*co.x)}
        for a in range(5): bind(ball(top, (s*(.24+.1*a), 0, 1.11), .118-.006*a, (1.15, 1, 1), n=12), arm)
        bind(cyl(trim, (s*.7, 0, 1.11), .098, .06, rot=(0, 90, 0), n=12), to('lowerarm.'+k))
        bind(ball(skin, (s*.79, 0, 1.11), .105, (1.1, .85, .95), n=12), to('hand.'+k))
        # stockings and shoes
        leg = lambda co, k=k: {'upperleg.'+k: ss(.24, .34, co.z), 'lowerleg.'+k: 1-ss(.24, .34, co.z)}
        bind(cyl('navy' if boy else 'white', (s*.17, 0, .33), .12 if boy else .095, .5, .15 if boy else .1, n=12), leg)
        bind(ball(bottom if not boy else 'dark', (s*.17, -.06, .08), .14, (.95, 1.45, .72), n=12), to('foot.'+k))
    if not boy:  # skirt well below the knee, swinging with the legs
        def skirt(co):
            t = 1-ss(.2, .62, co.z); l = ss(-.22, .22, co.x)
            return {'hips': 1-.36*t, 'upperleg.l': .36*t*l, 'upperleg.r': .36*t*(1-l)}
        for i in range(5):
            z0, z1 = .72-.1*i, .72-.1*(i+1); r = lambda q: .335+(.72-q)*.36
            bind(cyl(bottom, (0, 0, (z0+z1)/2), r(z1), z0-z1+.002, r(z0), n=40), skirt)
        bind(torus(trim, (0, 0, .22), .513, .022, n=40), skirt)
    else: bind(cyl('navy', (0, 0, .56), .32, .2, .33, n=16), to('hips'))
    if bag:
        bind(box(bag, (0, .36, .93), (.5, .24, .56), bevel=.09), to('chest')); bind(box('yellow', (0, .49, .82), (.32, .08, .24), bevel=.03), to('chest'))
        for s in (-1, 1): bind(torus(bag, (s*.17, .04, 1.0), .25, .035, rot=(0, 90, 0), n=16), to('chest'))
    body = join(parts, name); body.parent = rig; m = body.modifiers.new('rig', 'ARMATURE'); m.object = rig; rig.name = name+'_rig'
    print(name, 'triangles', sum(len(p.vertices)-2 for p in body.data.polygons))
    export(f'{name}.glb', export_animations=True, export_animation_mode='ACTIONS', export_skins=True, export_def_bones=False)
    return rig

CAST = [
    dict(name='girl', style='braids', top='pink', bottom='purple', bag='turq'),
    dict(name='ahuva', hair='hairblack', skin='skin2', style='pony', top='turq', bottom='navy', bag='orange'),
    dict(name='chana', hair='hairred', style='bob', top='yellow', bottom='turq'),
    dict(name='chanan', hair='hairbrown', style='', top='blue', trim='purple', boy=True),
    dict(name='hadassa', hair='hairblond', style='braids', top='orange', bottom='pink'),
    dict(name='neighbour', style='', top='blue', bottom='navy', scarf='purple'),
]
if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    out = args[0]; only = args[1:]
    for c in CAST:
        if only and c['name'] not in only: continue
        rig = person(**c)
        for act, f, cam in (('idle', 5, (2.1, -5.4, 2.1)), ('walk', 8, (4.6, -3.2, 1.9))) if c['name'] == 'girl' else (('idle', 5, (1.6, -5.6, 2.0)),):
            a = bpy.data.actions[act]; rig.animation_data.action = a
            if a.slots: rig.animation_data.action_slot = a.slots[0]
            bpy.context.scene.frame_set(f); shot(f'{out}/{c["name"]}_{act}.png', cam, (0, 0, 1.12), (420, 520), 62)
