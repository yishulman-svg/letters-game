"""Building parts shared by the two halves of the toy city. x = east, y = north."""
import random
from kit import *
GROUPS = {}
def add(place, *objs): GROUPS.setdefault(place, []).extend(objs)
def P(place, dx=0, dy=0):
    """primitives offset to a place"""
    class K: pass
    k = K(); sh = lambda l: (l[0]+dx, l[1]+dy, l[2])
    k.box = lambda c, l, s, rot=(0, 0, 0), bevel=.05: add(place, box(c, sh(l), s, rot, bevel))
    k.cyl = lambda c, l, r, h, r2=None, rot=(0, 0, 0), n=16, bevel=0: add(place, cyl(c, sh(l), r, h, r2, rot, n, bevel))
    k.ball = lambda c, l, r, scale=(1, 1, 1), rot=(0, 0, 0), n=14: add(place, ball(c, sh(l), r, scale, rot, n))
    k.torus = lambda c, l, r, t, rot=(0, 0, 0), n=20: add(place, torus(c, sh(l), r, t, rot, n))
    def rod(c, a, b, r, r2=None, n=8):
        a, b = Vector(sh(a)), Vector(sh(b)); d = b-a
        add(place, cyl(c, (a+b)/2, r, d.length, r2, [math.degrees(q) for q in d.to_track_quat('Z', 'Y').to_euler()], n))
    k.rod = rod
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

