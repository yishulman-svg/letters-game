"""Toy Jerusalem. x = east, y = north. Every object is named <place>__<part>; the game brings colour back per place."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(7); reset(); GROUPS = {}
def add(place, *objs): GROUPS.setdefault(place, []).extend(objs)
def P(place, dx=0, dy=0):
    """primitives offset to a place"""
    class K: pass
    k = K(); sh = lambda l: (l[0]+dx, l[1]+dy, l[2])
    k.box = lambda c, l, s, rot=(0, 0, 0), bevel=.05: add(place, box(c, sh(l), s, rot, bevel))
    k.cyl = lambda c, l, r, h, r2=None, rot=(0, 0, 0), n=16, bevel=0: add(place, cyl(c, sh(l), r, h, r2, rot, n, bevel))
    k.ball = lambda c, l, r, scale=(1, 1, 1), rot=(0, 0, 0), n=14: add(place, ball(c, sh(l), r, scale, rot, n))
    k.torus = lambda c, l, r, t, rot=(0, 0, 0), n=20: add(place, torus(c, sh(l), r, t, rot, n))
    return k
def cypress(k, x, y, h=3): k.cyl('dark', (x, y, .25), .1, .5, n=8); k.cyl('cypress', (x, y, .4+h*.18), .22, h*.36, .46, n=10); k.cyl('cypress', (x, y, .4+h*.68), .46, h*.64, .03, n=10)
def olive(k, x, y, s=1): k.cyl('wood', (x, y, .5*s), .16*s, s, .1*s, n=8); [k.ball('olive', (x+a*s, y+b*s, c*s), r*s, n=10) for a, b, c, r in ((0, 0, 1.55, .62), (.48, .1, 1.25, .45), (-.45, -.1, 1.3, .48))]
def flowers(k, x, y, colors, n=7, spread=.7):
    for i in range(n): a, r = random.random()*6.28, spread*random.random()**.5; c = colors[i % len(colors)]; X, Y = x+r*math.cos(a), y+r*math.sin(a); k.cyl('leaf', (X, Y, .14), .025, .28, n=5); k.ball(c, (X, Y, .32), .1, n=8)
def arch(k, c, x, y, z0, w, h, d=.12, rot=0):
    """dark arched opening on a south-facing wall"""
    k.box(c, (x, y, z0+(h-w/2)/2), (w, d, h-w/2), bevel=0); k.cyl(c, (x, y, z0+h-w/2), w/2, d, rot=(90, 0, 0), n=20)
def crenel(k, x0, x1, y, z, d=.5, step=.9):
    n = max(1, round((x1-x0)/step)); w = (x1-x0)/n
    for i in range(n): k.box('stone2', (x0+w*(i+.5), y, z+.22), (w*.56, d, .44), bevel=.04)
def house(k, x, y, w, d, h, c='stone', dome=False, shutters='turq', door='blue'):
    k.box(c, (x, y, h/2), (w, d, h), bevel=.08); k.box('stone3', (x, y, h+.06), (w+.16, d+.16, .18), bevel=.04)
    f = y-d/2; arch(k, door, x-w*.24, f, 0, .72, 1.35, .1)
    for wx in ([w*.22] if w < 3.2 else [w*.08, w*.34]):
        arch(k, 'navy', x+wx, f, h*.45, .5, .85, .08)
        for s in (-1, 1): k.box(shutters, (x+wx+s*.36, f-.03, h*.45+.34), (.2, .07, .66), bevel=.02)
    if dome: k.ball('white', (x, y, h+.1), min(w, d)*.36, (1, 1, .8), n=20)

# ---- ground
g = P('ground')
g.cyl('grass', (0, 3, -.5), 34, 1, n=64); g.cyl('path', (0, 0, .02), 3.1, .06, n=40); g.torus('stone2', (0, 0, .03), 3.1, .09, n=40)
SPOTS = {'bet': (-9, -8.6), 'alef': (12, -9.4), 'lamed': (3.5, 6.6), 'chet': (-8, 8.2), 'he': (15.5, .8)}
def road(a, b, w=1.5):
    dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy); g.box('path', ((a[0]+b[0])/2, (a[1]+b[1])/2, .025), (L, w, .05), (0, 0, math.degrees(math.atan2(dy, dx))), 0)
for p in SPOTS.values(): road((0, 0), p); g.cyl('path', (*p, .03), 1.7, .06, n=28)
road((0, 0), (12.5, 11.5)); road((-15.5, -.5), (0, 0))
# ---- Old City wall, along the north
w = P('oldcity'); Y = 12
def wall(x0, x1):
    w.box('stone', ((x0+x1)/2, Y, 1.7), (x1-x0, 1, 3.4), bevel=.06); crenel(w, x0, x1, Y-.25, 3.4)
wall(-24, -17.2); wall(-11.4, -10.2); wall(-5.8, 9.4); wall(15.6, 25)
for i, (x, y, a, b, h, dm) in enumerate([(-3, 15.6, 3, 2.6, 4.6, 0), (.6, 16.6, 3, 3, 5.6, 1), (4.2, 15.4, 2.8, 2.6, 4.3, 0), (-6.6, 16.5, 3, 3, 5, 1), (-20, 15.5, 3.4, 3, 4.6, 1), (22, 15.5, 3.2, 3, 4.8, 0)]):
    house(w, x, y, a, b, h, ['stone3', 'stone', 'stone2'][i % 3], bool(dm))
# Hurva-like great dome
w.box('stone3', (-3.2, 19.6, 3.4), (4, 4, 6.8), bevel=.1); w.cyl('stone3', (-3.2, 19.6, 7.1), 1.75, .9, n=28); w.ball('white', (-3.2, 19.6, 7.5), 1.8, (1, 1, .95), n=28); w.ball('gold', (-3.2, 19.6, 9.3), .16)
for x, y in ((-22, 10), (-18.6, 10.1), (7.6, 10.4), (18, 10.2), (21.5, 10)): cypress(w, x, y, 3.4)
# ---- Jaffa Gate (chet)
j = P('chet', -8, Y)
j.box('stone', (0, 0, 2.7), (4.6, 1.5, 5.4), bevel=.08); crenel(j, -2.3, 2.3, -.5, 5.4, .45, .75)
arch(j, 'stone3', 0, -.76, 0, 2.7, 3.75, .1); arch(j, 'dark', 0, -.83, 0, 2.1, 3.3, .08)
for x in (-1.55, 1.55): j.box('dark', (x, -.77, 3.9), (.16, .1, .7), bevel=0)
j.box('stone3', (0, -.8, 4.45), (1.5, .1, .45), bevel=.03)
j.box('wood', (0, -4.1, .62), (1.7, 1.1, .12), bevel=.04); [j.cyl('wood', (x, y, .3), .07, .6, n=8) for x in (-.7, .7) for y in (-4.5, -3.7)]
for i in range(6): j.box(['pink', 'turq', 'yellow'][i % 3], (-.5+.5*(i % 3), -4.32+.45*(i//3), .7), (.3, .34, .04), bevel=.01)
# ---- Migdal David
t = P('migdal', -14.3, Y+.3)
t.box('stone2', (0, .4, 1.9), (5.6, 3.4, 3.8), bevel=.08); crenel(t, -2.8, 2.8, -1.1, 3.8, .45, .8)
t.box('stone', (-1.6, .5, 3), (2, 2, 6), bevel=.07); crenel(t, -2.6, -.6, -.3, 6, .4, .6)
t.cyl('stone3', (1.2, .3, 5.2), .62, 4.6, .54, n=20); t.cyl('stone', (1.2, .3, 7.15), .86, .28, n=20); t.cyl('stone3', (1.2, .3, 7.9), .44, 1.3, n=18); t.ball('stone2', (1.2, .3, 8.5), .5, (1, 1, .9)); t.ball('gold', (1.2, .3, 9.05), .1)
for a in range(6): t.box('dark', (1.2+.59*math.sin(a*1.05), .3-.59*math.cos(a*1.05), 5.6), (.16, .1, .5), (0, 0, math.degrees(a*1.05)), 0)
for x in (.2, 2): arch(t, 'dark', x, -1.31, 1, .4, 1, .06)
# ---- the Kotel plaza, seen through the opening in the wall: quiet, no game
k = P('kotel', 12.5, 19)
k.box('stone3', (0, -3.6, .04), (11, 7.4, .08), bevel=0); k.box('stone', (0, .7, 3.1), (12, 1.2, 6.2), bevel=.05)
for row in range(9):
    h = .82 if row < 5 else .42; z = row*.82 if row < 5 else 4.1+(row-5)*.42
    n = 8 if row < 5 else 14; W = 12/n; off = (row % 2)*W/2
    for i in range(n+(row % 2)):
        x0, x1 = max(-6, -6+W*i-off), min(6, -6+W*(i+1)-off)
        if x1-x0 > .1: k.box(['stone3', 'stone', 'stone2'][(i*5+row*3) % 3], ((x0+x1)/2, .06, z+h/2), (x1-x0-.05, .16, h-.05), bevel=.035)
for x, z in ((-4.2, 3.35), (-1.1, 2.5), (1.9, 4.15), (3.9, 2.5), (.2, 4.6), (-3, 4.6)):
    for a in range(5): k.ball('leaf', (x+(random.random()-.5)*.6, -.1, z+(random.random()-.5)*.3), .17, (1, .6, .8), n=8)
k.box('stone3', (2.2, -2.6, .5), (.14, 5, 1), bevel=.03)
for x in (-9.4+6.2, 9.4-6.2): w.box('stone2', (12.5+x, Y, 2.1), (.9, 1.3, 4.2), bevel=.07); w.ball('gold', (12.5+x, Y, 4.4), .24)
# ---- Montefiore windmill
m = P('windmill', -17, 1)
m.cyl('stone3', (0, 0, 2.6), 1.7, 5.2, 1.15, n=28); m.torus('stone2', (0, 0, 5.2), 1.16, .1, n=28); m.cyl('metal', (0, 0, 5.95), 1.25, 1.5, .1, n=28)
arch(m, 'blue', 0, -1.62, 0, .8, 1.6, .2); arch(m, 'navy', 0, -1.4, 2.9, .45, .8, .2)
m.cyl('dark', (0, -1.45, 5.1), .13, 1.1, rot=(90, 0, 0), n=10); flowers(m, 2.2, -1.6, ['pink', 'red']); cypress(m, -2.6, .8, 3)
s_ = P('sails', 0, 0)
for a in range(4):
    r = math.radians(45+90*a); c, q = math.cos(r), math.sin(r)
    s_.box('wood', (c*1.3, 0, q*1.3), (2.6, .09, .1), (0, -45-90*a, 0), .02); s_.box('white', (c*1.6-q*.27, 0, q*1.6+c*.27), (1.8, .04, .48), (0, -45-90*a, 0), .01)
# ---- bet: balloons in Liberty Bell Park
b = P('bet', -9, -5.6)
for x in (-1.1, 1.1): b.box('wood', (x, 0, 1.25), (.22, .22, 2.5), bevel=.04)
b.box('wood', (0, 0, 2.5), (2.8, .3, .24), bevel=.05); b.cyl('gold', (0, 0, 1.75), .62, .95, .3, n=24); b.torus('gold', (0, 0, 1.3), .62, .08, n=24); b.ball('dark', (0, 0, 1.2), .13)
for i, (x, y, z, c) in enumerate([(-3.2, -1.2, 2.5, 'red'), (-2.8, -.7, 3.1, 'yellow'), (-3.6, -.6, 3.2, 'blue'), (3.1, -1.3, 2.6, 'purple'), (3.5, -.8, 3.2, 'orange'), (2.8, -.7, 3.3, 'turq')]):
    b.ball(c, (x, y, z), .42, (1, 1, 1.18), n=18); b.cyl(c, (x, y, z-.52), .07, .1, .02, n=8); b.cyl('white', (x, y, (z-.5)/2), .012, z-.5, n=5)
for x, y in ((-5, .6), (4.9, -3.6)): olive(b, x, y, 1.3)
flowers(b, -2, -1.5, ['pink', 'yellow', 'purple'], 9); flowers(b, 2.1, -1.6, ['red', 'white', 'orange'], 9)
# ---- alef: the school
a = P('alef', 12, -5.4)
a.box('stone', (0, 0, 1.9), (6, 3, 3.8), bevel=.09); a.box('red', (0, 0, 4.05), (6.5, 3.5, .3), bevel=.06); a.cyl('red', (0, 0, 4.75), 2.4, 1.2, .5, n=4, rot=(0, 0, 45))
arch(a, 'stone3', 0, -1.52, 0, 1.9, 2.8, .1); arch(a, 'turq', 0, -1.58, 0, 1.45, 2.45, .1); a.ball('gold', (.45, -1.68, 1.15), .08)
for x in (-2.05, 2.05): a.box('white', (x, -1.52, 2.1), (1.5, .1, 1.3), bevel=.03); a.box('blue', (x, -1.56, 2.1), (1.3, .1, 1.1), bevel=.02); a.box('white', (x, -1.6, 2.1), (.07, .1, 1.1), bevel=0); a.box('orange', (x, -1.7, 1.35), (1.6, .3, .2), bevel=.04); flowers(a, x, -2.3, ['pink', 'yellow', 'purple'], 6, .5)
a.cyl('metal', (-3.9, -1.5, 1.8), .05, 3.6, n=8); a.box('white', (-3.35, -1.5, 3.2), (1.05, .04, .7), bevel=0)
for z in (2.95, 3.45): a.box('blue', (-3.35, -1.5, z), (1.05, .06, .09), bevel=0)
# a small unnamed plaque by the school door: open book and heart
a.box('stone3', (1.12, -1.56, 1.75), (.5, .1, .56), bevel=.04)
for s in (-1, 1): a.box('white', (1.12+s*.085, -1.63, 1.68), (.17, .03, .2), (0, 0, s*16), .01); a.ball('pink', (1.12+s*.036, -1.63, 1.89), .05, (1, .5, 1), n=10)
a.cyl('pink', (1.12, -1.63, 1.845), .002, .09, .072, n=12)
# ---- lamed: stage of the Sultan's Pool
l = P('lamed', 3.5, 9.2)
l.cyl('stone2', (0, 0, .3), 2.5, .6, n=36, bevel=.05); l.cyl('wood', (0, 0, .62), 2.3, .08, n=36)
for x in (-2.3, 2.3): l.cyl('stone3', (x, .9, 1.7), .2, 3.4, n=14); l.ball('gold', (x, .9, 3.5), .24)
l.box('purple', (0, 1.05, 3.1), (4.8, .3, .7), bevel=.08)
for i in range(5): l.cyl(['red', 'pink'][i % 2], (-1.9+.24*i, 1.2, 1.7), .17, 2.5, n=10); l.cyl(['red', 'pink'][i % 2], (1.9-.24*i, 1.2, 1.7), .17, 2.5, n=10)
for i in range(7): l.ball('yellow', (-1.8+.6*i, .86, 2.95), .1, n=8)
# ---- he: Nachlaot courtyard
h = P('he', 18.6, 1)
def side_house(y, H, c, sh, dr):
    h.box(c, (.6, y, H/2), (2.6, 3, H), bevel=.08); h.box('red', (.6, y, H+.1), (2.9, 3.3, .22), bevel=.05)
    h.box(dr, (-.72, y+.6, .75), (.1, .8, 1.5), bevel=.03); h.box('navy', (-.72, y-.6, 1.6), (.1, .7, .9), bevel=.03)
    for s in (-1, 1): h.box(sh, (-.76, y-.6+s*.48, 1.6), (.08, .24, .95), bevel=.02)
    h.box('wood', (-.9, y-.6, 1.02), (.34, 1, .22), bevel=.03); [h.ball(q, (-.95, y-.95+.23*i, 1.2), .12, n=8) for i, q in enumerate(['red', 'pink', 'red', 'orange'])]
side_house(-3.4, 3.2, 'stone', 'turq', 'blue'); side_house(0, 4, 'stone3', 'blue', 'purple'); side_house(3.4, 3.4, 'stone2', 'leaf', 'red')
h.cyl('stone2', (-3.2, 2.9, .4), .62, .8, n=20, bevel=.05); h.cyl('water', (-3.2, 2.9, .81), .5, .02, n=20); h.cyl('wood', (-3.2, 2.9, 1.5), .05, 1.5, n=6)
olive(h, -3.4, -3.7, 1.2)
for y in (-1.7, 1.7): h.cyl('white', (-1.9, y, 2.75), .012, 2.4, rot=(0, 90, 0), n=5)
# ---- green edges
for i in range(26):
    an = math.radians(200+i*140/25); R = 26+2.5*random.random(); x, y = R*math.cos(an), 3+R*math.sin(an)
    (cypress(g, x, y, 2.6+random.random()*1.6) if i % 3 else olive(g, x, y, 1.5))
for x, y in ((-4.6, -4.2), (4.4, -4.6), (-12, 4.6), (9.4, 4.2)): olive(g, x, y, 1.15)
for x, y in ((-3.6, 3), (3.8, -2.6), (10, -2.2), (-10, -3.4), (13, 6)): flowers(g, x, y, ['pink', 'white', 'yellow'], 8, .8)

objs = {n: join(o, n) for n, o in GROUPS.items()}
objs['sails'].location = (-17, 1-2.05, 5.1)
print('WORLD triangles', sum(len(p.vertices)-2 for o in objs.values() for p in o.data.polygons), 'materials', len(bpy.data.materials))
export('world.glb', export_animations=False)
out = sys.argv[sys.argv.index('--')+1]
shot(out+'/world.png', (-1, -29, 17), (-.5, 5, 1.2), (1300, 780), 30)
shot(out+'/world2.png', (5, -1.5, 4.2), (9, 14, 3), (800, 560), 26)
shot(out+'/world3.png', (-7, -1, 4), (-13, 11, 3), (800, 560), 26)
