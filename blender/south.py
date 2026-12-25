"""The southern gardens: sixteen more Jerusalem places, one for each later letter. Loaded after the game has opened."""
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from parts import *
random.seed(11); reset()
def row(z): return -(z-3.9)          # a place stands a few steps north of where she stops
def pine(k, x, y, s=1):
    k.cyl('dark', (x, y, .4*s), .15*s, .8*s, n=8)
    for i, (z, r) in enumerate(((1.1, .95), (1.9, .75), (2.65, .52))): k.cyl('cypress', (x, y, z*s), r*s, 1.05*s, .06, n=12)
def lamp(k, x, y): k.cyl('dark', (x, y, 1.1), .05, 2.2, n=8); k.ball('yellow', (x, y, 2.3), .17, n=12); k.cyl('dark', (x, y, 2.47), .2, .1, .03, n=10)
def bench(k, x, y): k.box('wood', (x, y, .42), (1.5, .45, .08), bevel=.02); k.box('wood', (x, y+.22, .72), (1.5, .07, .34), bevel=.02); [k.box('dark', (x+s*.6, y, .2), (.08, .4, .4), bevel=.01) for s in (-1, 1)]
def palm(k, x, y, h=2.8):
    for i in range(5): k.cyl('wood', (x+.03*i, y, h*(i+.5)/5), .16-.012*i, h/5, .13-.012*i, n=9)
    for a in range(8):
        r = math.radians(a*45); k.rod('grass', (x+.12, y, h), (x+.12+.7*math.cos(r), y+.7*math.sin(r), h+.28), .07, .1); k.rod('grass', (x+.12+.7*math.cos(r), y+.7*math.sin(r), h+.28), (x+.12+1.3*math.cos(r), y+1.3*math.sin(r), h-.25), .1, .01)

# ---- nun: the Chords Bridge with the light rail
n = P('nun', 20, row(26))
n.box('white', (0, 0, 1), (7, 1.5, .22), bevel=.05)
for x in (-3, -.2, 2.9): n.cyl('stone3', (x, 0, .45), .26, .9, n=14)
n.rod('white', (-2, .5, 0), (-2.7, .5, 3.7), .3, .22, 14); n.ball('white', (-2.7, .5, 3.7), .23); n.rod('white', (-2.7, .5, 3.7), (-1.2, .5, 6), .22, .08, 14)
for i in range(11): t = i/10; n.rod('metal', (-2.7+1.5*t, .5, 3.7+2.3*t), (-.9+4.2*t, .5, 1.1), .022, n=5)
for x in (-.55, 1.05): n.box('metal', (x, -.15, 1.62), (1.5, .8, .85), bevel=.12); n.box('navy', (x, -.56, 1.75), (1.2, .04, .34), bevel=.01); n.box('blue', (x, -.56, 1.38), (1.44, .04, .1), bevel=.01)
flowers(n, 2.6, -1.4, ['pink', 'white'], 7); flowers(n, -3, -1.2, ['yellow', 'red'], 7)
# ---- kof: the Teddy fountain
f = P('kof', 10, row(26))
f.cyl('stone2', (0, 0, .16), 2.45, .32, n=44, bevel=.04); f.cyl('water', (0, 0, .33), 2.2, .03, n=44); f.torus('stone3', (0, 0, .34), 2.32, .13, n=44)
for i in range(12):
    a = math.radians(i*30); h = 1.1+.35*(i % 2); X, Y = 1.55*math.cos(a), 1.55*math.sin(a); f.cyl('water', (X, Y, .3+h/2), .1, h, .035, n=8); [f.ball('white', (X+dx, Y, .35+h+dz), r, n=8) for dx, dz, r in ((0, .03, .1), (.1, -.08, .06), (-.1, -.06, .06))]
for i in range(6): a = math.radians(i*60); f.rod('water', (.3*math.cos(a), .3*math.sin(a), 1.9), (.75*math.cos(a), .75*math.sin(a), .5), .07, .03)
f.cyl('water', (0, 0, 1.25), .22, 1.9, .1, n=12); f.ball('white', (0, 0, 2.3), .26); f.ball('white', (.22, 0, 2.1), .15); f.ball('white', (-.2, .05, 2.12), .16)
# ---- resh: the First Station
r = P('resh', 0, row(26))
r.box('stone', (0, .9, 1.25), (6, 1.7, 2.5), bevel=.07); r.box('stone3', (0, .9, 2.55), (6.3, 2, .16), bevel=.04); r.box('stone', (0, .9, 3), (2, 1.7, .9), bevel=.06)
r.cyl('red', (0, .9, 3.75), 1.65, .7, .3, n=4, rot=(0, 0, 45))
for x in (-2.15, 0, 2.15): arch(r, 'stone3', x, .03, 0, 1.2, 2.1, .08); arch(r, 'blue' if x else 'turq', x, -.02, 0, .92, 1.88, .08)
r.cyl('white', (0, .02, 2.98), .3, .08, rot=(90, 0, 0), n=20); r.box('black', (0, -.04, 3.06), (.04, .03, .2), bevel=0); r.box('black', (.06, -.04, 2.98), (.14, .03, .04), bevel=0)
r.box('stone2', (0, -.35, .1), (6.6, .8, .2), bevel=.03)
for x in range(13): r.box('wood', (-3.3+.55*x, -1.45, .06), (.2, 1.1, .08), bevel=.01)
for y in (-1.75, -1.15): r.box('metal', (0, y, .14), (6.8, .08, .1), bevel=.01)
r.box('red', (-2.1, -1.45, .85), (.9, .85, 1.1), bevel=.08); r.box('navy', (-2.1, -1.89, 1.08), (.55, .04, .4), bevel=.02); r.box('dark', (-2.1, -1.45, 1.46), (1.1, 1, .12), bevel=.04)
r.cyl('red', (-1.05, -1.45, .72), .38, 1.3, rot=(0, 90, 0), n=20); r.cyl('gold', (-.38, -1.45, .72), .4, .1, rot=(0, 90, 0), n=20); r.cyl('dark', (-.65, -1.45, 1.28), .1, .45, .16, n=12); r.ball('gold', (-1.15, -1.45, 1.12), .14)
for x in (-2.35, -1.75, -1.1, -.6): [r.cyl('dark', (x, y, .36), .24, .08, rot=(90, 0, 0), n=16) for y in (-1.88, -1.02)]
# ---- mem: Machane Yehuda market
m = P('mem', -10, row(26))
FRUIT = [['red', 'red'], ['orange', 'orange'], ['yellow', 'grass'], ['purple', 'purple'], ['pink', 'red'], ['grass', 'yellow']]
for s in (-1, 1):
    X = s*1.75; m.box('wood', (X, -.3, .45), (2.9, 1, .9), bevel=.05); [m.cyl('wood', (X+dx, dy, 1.25), .06, 2.5, n=8) for dx in (-1.4, 1.4) for dy in (-.8, .7)]
    for i in range(8): m.box(['red', 'white'][i % 2] if s < 0 else ['turq', 'white'][i % 2], (X-1.4+.4*i, -.25, 2.55), (.4, 2.1, .07), (18, 0, 0), .01); m.ball(['red', 'white'][i % 2] if s < 0 else ['turq', 'white'][i % 2], (X-1.4+.4*i, -1.25, 2.2), .2, (1, .3, 1), n=10)
    for c in range(3):
        cx = X-.95+.95*c; m.box('stone3', (cx, -.4, .98), (.82, .8, .16), (12, 0, 0), .02)
        for i in range(12): m.ball(FRUIT[(c+3*(s > 0)) % 6][i % 2], (cx-.27+.18*(i % 4), -.62+.2*(i//4), 1.08+.045*(i//4)+.04*random.random()), .115, n=9)
m.box('stone', (0, 1.5, 1.6), (6.6, .7, 3.2), bevel=.06)
for x in (-2.2, 0, 2.2): arch(m, 'dark', x, 1.13, 0, 1.3, 2.4, .06)
for x in (-3.2, 0, 3.2): m.rod('metal', (x, 1.2, 3.2), (x, -.2, 3.7), .05); m.rod('metal', (x, -.2, 3.7), (x, -1.3, 3.3), .05)
for i in range(9): m.ball('yellow', (-3.2+.8*i, -1.3, 3.2-.18*math.sin(math.pi*(i % 4)/4)), .09, n=8)
# ---- tav: the Biblical Zoo and its ark
t = P('tav', -20, row(26))
t.ball('wood', (-.7, .5, 1), 1.35, (1.75, .8, .75), n=24); t.box('stone3', (-.7, .5, 1.45), (4.5, 1.9, .16), bevel=.05); t.box('wood', (-.7, .6, 2.05), (2.3, 1.2, 1.1), bevel=.06); t.cyl('red', (-.7, .6, 2.95), 1.5, .75, .15, n=4, rot=(0, 0, 45))
for x in (-1.3, -.1): t.cyl('navy', (x, -.03, 2.1), .22, .06, rot=(90, 0, 0), n=16)
for x in (-2, -.7, .6): t.ball('dark', (x, -.52, 1.05), .13, n=8)
for x, y in ((2.2, -.55), (2.2, -.05), (2.85, -.55), (2.85, -.05)): t.cyl('yellow', (x, y, .5), .09, 1, n=8)
t.ball('yellow', (2.5, -.3, 1.25), .5, (1.15, .8, .8), n=16); t.rod('yellow', (2.85, -.3, 1.4), (3.15, -.3, 3), .2, .13, 12); t.ball('yellow', (3.28, -.35, 3.1), .24, (1.35, .85, .85), n=14); t.ball('stone3', (3.52, -.37, 3.03), .13, n=10)
for s in (-1, 1): t.cyl('wood', (3.15, -.3+s*.09, 3.4), .025, .26, n=6); t.ball('wood', (3.15, -.3+s*.09, 3.53), .055, n=8)
t.ball('black', (3.36, -.56, 3.17), .045, n=8)
for x, z in ((2.2, 1.35), (2.55, 1.15), (2.8, 1.5), (2.45, 1.55)): t.ball('wood', (x, -.68, z), .1, (1, .4, 1), n=8)
for z in (1.8, 2.2, 2.6): t.ball('wood', (2.93+(z-1.8)*.19, -.49, z), .07, (1, .4, 1), n=8)
for i in range(7): t.box('wood', (-3.3+.35*i, -1.55, .35), (.1, .08, .7), bevel=.02)
t.box('wood', (-2.25, -1.55, .5), (2.4, .06, .09), bevel=.01)

# ---- yod: Jerusalem Forest and its owl
y = P('yod', -20, row(42))
for a, b, s in ((-3, .8, 1.15), (-1.5, 1.6, 1.4), (.6, 1.7, 1.25), (2.6, 1.1, 1.35), (3.3, -.6, .9)): pine(y, a, b, s)
y.cyl('wood', (-1.3, -.5, .85), .42, 1.7, .32, n=12); y.rod('wood', (-1.3, -.5, 1.5), (.2, -.6, 1.75), .13, .08)
y.ball('wood', (-.3, -.62, 2.15), .4, (1, .85, 1.15), n=18); y.ball('stone3', (-.3, -.85, 2.08), .26, (1, .6, 1.1), n=14)
for s in (-1, 1): y.ball('white', (-.3+s*.15, -.92, 2.38), .15, (1, .5, 1), n=14); y.ball('black', (-.3+s*.14, -1, 2.38), .07, (1, .5, 1), n=10); y.cyl('wood', (-.3+s*.24, -.68, 2.66), .1, .24, 0, n=8); y.ball('dark', (-.3+s*.38, -.62, 2.1), .22, (.45, .8, 1.3), n=12)
y.cyl('orange', (-.3, -1.04, 2.27), .05, .14, 0, rot=(110, 0, 0), n=8)
for a, b, c in ((1.4, -1, .3), (1.9, -.7, .22), (-2.6, -1.1, .26)): y.cyl('white', (a, b, c*.6), c*.35, c*1.2, n=10); y.ball('red', (a, b, c*1.2), c, (1, 1, .65), n=14); [y.ball('white', (a+c*.6*math.cos(q), b+c*.6*math.sin(q), c*1.6), c*.14, n=6) for q in (3.8, 4.7, 5.6)]
# ---- kaf: the Cardo, a lane of old columns
c = P('kaf', -10, row(42))
c.box('stone3', (0, 0, .06), (7, 3.6, .12), bevel=.03); c.box('stone', (0, 1.6, 1.7), (7, .7, 3.4), bevel=.06)
for x in (-2.3, 0, 2.3): arch(c, 'dark', x, 1.23, .1, 1.4, 2.5, .06)
for x in (-3, -1.5, 0, 1.5, 3): c.box('stone2', (x, -.5, .22), (.62, .62, .22), bevel=.03); c.cyl('stone3', (x, -.5, 1.55), .23, 2.5, .19, n=18); c.cyl('stone2', (x, -.5, 2.88), .2, .22, .34, n=18); c.box('stone2', (x, -.5, 3.04), (.7, .7, .12), bevel=.02)
c.box('stone', (0, -.5, 3.25), (6.8, .6, .3), bevel=.04)
for i in range(9): c.box('wood', (-3.2+.8*i, .5, 3.5), (.12, 2.4, .1), bevel=.02)
for x, q in ((-2.25, 'orange'), (2.25, 'turq')): c.ball(q, (x, -.9, .5), .34, (1, 1, 1.15), n=16); c.cyl(q, (x, -.9, .95), .13, .3, .19, n=14)
# ---- dalet: the Botanical Garden lake
d = P('dalet', 0, row(42))
d.ball('water', (0, 0, .04), 2.6, (1.18, .74, .05), n=44);
for a, b in ((-1.6, -.5), (-.9, .5), (1.5, .3), (.9, -.8), (2.2, -.3)): d.cyl('cypress', (a, b, .17), .3, .03, n=14); d.ball('pink', (a+.05, b, .27), .13, (1, 1, .8), n=10); d.ball('yellow', (a+.05, b, .36), .06, n=8)
d.box('wood', (-2.5, -.9, .34), (1.9, .8, .1), (0, 0, 14), .02); [d.cyl('wood', (a, b, .2), .07, .5, n=8) for a, b in ((-1.75, -1.05), (-1.8, -.4), (-3.1, -1.4), (-3.2, -.7))]
d.ball('water', (0, 1.75, .3), 1.5, (1, .7, 1.25), n=20)
for q in range(-3, 4): a = math.radians(q*26); d.rod('white', (1.5*math.sin(a), 1.75-.72*math.cos(a), .3), (.05*math.sin(a), 1.7, 2.2), .04)
d.torus('white', (0, 1.75, .35), 1.45, .06, n=30); d.ball('gold', (0, 1.75, 2.25), .12)
for a, b in ((2.9, .9), (3.1, .5), (2.7, 1.3), (-2.9, .9), (-3.1, .6)): d.rod('grass', (a, b, 0), (a+.05, b, 1.1), .03); d.cyl('wood', (a+.05, b, 1.2), .07, .34, n=8)
# ---- gimel: the promenade above the city
g = P('gimel', 10, row(42))
g.box('stone3', (0, 0, .08), (7, 3.4, .16), bevel=.03); g.box('stone2', (0, 1.35, .95), (7, .4, .2), bevel=.04)
for i in range(12): g.cyl('stone3', (-3.2+.58*i, 1.35, .5), .12, .75, .09, n=10)
for x in (-3, -1, 1, 3): [g.box('stone', (x, q, 1.35), (.3, .3, 2.5), bevel=.04) for q in (.9, -.6)]
for q in (.9, -.6): g.box('wood', (0, q, 2.68), (6.9, .16, .18), bevel=.03)
for i in range(12): g.box('wood', (-3.2+.58*i, .15, 2.83), (.11, 2.3, .1), bevel=.02)
for x in (-2.7, -1.6, 1.9, 2.9): g.ball('leaf', (x, .2, 2.95), .42, (1.2, 1.3, .45), n=12); g.ball('purple', (x+.2, -.5, 2.75), .13, n=8); g.ball('pink', (x-.2, -.55, 2.72), .13, n=8)
bench(g, -1.9, .1); g.cyl('metal', (1.7, -.2, .65), .09, 1.1, n=12); g.rod('blue', (1.45, -.45, 1.2), (1.9, .25, 1.5), .15, .19, 14); g.rod('gold', (1.86, .19, 1.47), (1.93, .3, 1.52), .21, .21, 14)
# ---- ayin: the Israel Museum, Shrine of the Book
a = P('ayin', 20, row(42))
a.box('stone3', (0, 0, .08), (7, 3.6, .16), bevel=.03); a.cyl('water', (-1.1, 0, .18), 2.1, .06, n=44); a.torus('white', (-1.1, 0, .18), 2.1, .1, n=44)
for z, r0, r1, h in ((.42, 1.7, 1.72, .5), (.84, 1.72, 1.55, .35), (1.16, 1.55, 1.2, .3), (1.42, 1.2, .78, .24), (1.65, .78, .5, .24), (1.92, .5, .36, .32), (2.23, .36, .42, .3)): a.cyl('white', (-1.1, 0, z), r0, h, r1, n=40)
a.cyl('dark', (-1.1, 0, 2.39), .3, .03, n=24)
a.box('black', (2.4, .5, 1.6), (.7, 2.2, 3.2), bevel=.04)
a.box('white', (1.55, -1.1, .45), (.5, .5, .6), bevel=.04); a.box('stone', (1.55, -1.1, .85), (.46, .3, .24), (0, 0, 20), .04); [a.cyl('stone2', (1.55+s*.2, -1.1+s*.07, .87), .07, .5, n=10) for s in (-1, 1)]

# ---- vav: the Rose Garden
v = P('vav', 20, row(58))
def rose(k, x, y, z, col): k.cyl('cypress', (x, y, z/2), .03, z, n=5); k.ball(col, (x, y, z), .15, n=10); k.torus(col, (x, y, z+.06), .09, .045, n=10)
for i in range(15):
    q = math.pi*i/14; X, Z = 1.35*math.cos(q), 1.5+1.35*math.sin(q); v.ball('leaf', (X, .5, Z), .25, n=8); v.ball(['red', 'pink', 'white'][i % 3], (X*1.05, .22, Z), .15, n=10)
for s in (-1, 1):
    for z in (.3, .75, 1.2): v.ball('leaf', (s*1.35, .5, z), .24, n=8); v.ball(['pink', 'red'][int(z*4) % 2], (s*1.37, .24, z), .13, n=10)
    v.box('stone2', (s*2.5, -.3, .14), (1.7, 2.6, .28), bevel=.05); v.box('dark', (s*2.5, -.3, .27), (1.45, 2.35, .06), bevel=.02)
    for i in range(12): rose(v, s*2.5-.5+.5*(i % 3), -1.2+.6*(i//3), .75+.12*random.random(), [['red', 'pink'], ['yellow', 'white']][s > 0][(i+i//3) % 2])
bench(v, 0, 1.3)
# ---- tzadi: the spring and terraces of Ein Yael
z = P('tzadi', 10, row(58))
for i, (yy, h, w) in enumerate(((1.6, 1.5, 6.6), (.9, 1, 5.8), (.25, .5, 5))): z.box('stone2' if i % 2 else 'stone', (0, yy, h/2), (w, .75, h), bevel=.07); z.box('grass', (0, yy+.05, h+.02), (w-.3, .5, .06), bevel=.02)
z.box('stone3', (0, 1.3, 1.5), (1.5, .8, 1.9), bevel=.07); arch(z, 'dark', 0, .88, .9, .8, 1.2, .08); z.rod('water', (0, .85, 1.15), (0, .3, .5), .14, .2, 10); z.rod('water', (0, .3, .55), (0, -.4, .2), .2, .26, 10)
z.cyl('stone2', (0, -.75, .18), 1.05, .36, n=28, bevel=.04); z.cyl('water', (0, -.75, .37), .88, .03, n=28)
olive(z, -2.5, 1.7, 1); olive(z, 2.6, 1.6, 1.1)
for i in range(9): z.ball(['pink', 'yellow', 'white'][i % 3], (-2.2+.55*i+(1 if i > 3 else 0)*.0, .3 if i % 2 else 1, .62 if i % 2 else 1.12), .11, n=8)
for i in range(16): q = i*math.pi/8; z.box(['turq', 'white', 'orange', 'blue'][i % 4], (2.2+.5*math.cos(q), -1.1+.5*math.sin(q), .03), (.16, .16, .05), (0, 0, math.degrees(q)), .01)
z.cyl('gold', (2.2, -1.1, .03), .3, .05, n=16)
# ---- zayin: Gazelle Valley
w = P('zayin', 0, row(58))
w.ball('water', (.9, .7, .02), 1.8, (1.2, .6, .05), n=32)
def gazelle(x, y, s, flip=1):
    F = lambda dx, dz: (x+flip*dx*s, y, dz*s)
    for dx in (-.42, .38): [w.cyl('wood', (x+flip*dx*s, y+q*s, .38*s), .045*s, .76*s, .06*s, n=8) for q in (-.13, .13)]
    w.ball('wood', F(0, .95), .4*s, (1.4, .72, .75), n=16); w.ball('white', F(0, .84), .33*s, (1.35, .74, .7), n=14); w.rod('wood', F(.42, 1.05), F(.68, 1.55), .15*s, .1*s, 10); w.ball('wood', F(.76, 1.64), .17*s, (1.35, .85, .9), n=12); w.ball('black', F(.99, 1.6), .045*s, n=8)
    for q in (-1, 1): w.rod('dark', (x+flip*.68*s, y+q*.07*s, 1.76*s), (x+flip*.55*s, y+q*.13*s, 2.2*s), .035*s, .01*s); w.ball('wood', (x+flip*.62*s, y+q*.17*s, 1.72*s), .07*s, (.7, 1.5, .8), n=8); w.ball('black', (x+flip*.83*s, y+q*.14*s, 1.68*s), .03*s, n=8)
    w.ball('white', F(-.58, 1.05), .1*s, n=8)
gazelle(-1.7, -.1, 1.15); gazelle(2.4, -.5, .8, -1)
for x, yy, q in ((-3, 1, .5), (-2.5, 1.3, .7), (3.1, 1.2, .6)): w.ball('stone2', (x, yy, q*.3), q, (1.2, 1, .7), n=12)
for x, yy in ((2.7, 1.3), (2.9, .9), (-.9, 1.3), (-1.1, 1), (.2, 1.7)): w.rod('grass', (x, yy, 0), (x+.05, yy, 1.1), .03); w.cyl('wood', (x+.05, yy, 1.2), .07, .32, n=8)
flowers(w, -.3, -1.1, ['yellow', 'white', 'purple'], 9, .8); flowers(w, -3.1, -1, ['pink', 'red'], 6, .5)
# ---- tet: Ticho House
h = P('tet', -10, row(58))
h.box('stone', (0, .8, 1.75), (5.4, 2, 3.5), bevel=.08); h.box('red', (0, .8, 3.6), (5.8, 2.4, .2), bevel=.05); h.cyl('red', (0, .8, 4.05), 2.3, .8, .4, n=4, rot=(0, 0, 45))
h.box('stone3', (0, -.75, 1.72), (3.3, 1.2, .16), bevel=.03)
for x in (-1.5, -.5, .5, 1.5): h.cyl('stone3', (x, -1.2, .85), .1, 1.65, n=12); h.cyl('stone3', (x, -1.2, 2), .05, .5, n=8)
h.box('wood', (0, -1.2, 2.27), (3.2, .08, .08), bevel=.01); arch(h, 'turq', 0, -.23, 0, .9, 1.6, .08); arch(h, 'turq', 0, -.23, 1.85, .8, 1.35, .08)
for x in (-2.1, 2.1):
    for q in (.7, 2.15): arch(h, 'navy', x, -.23, q, .5, .95, .08); [h.box('leaf' if 0 else 'turq', (x+s*.38, -.26, q+.38), (.22, .06, .76), bevel=.02) for s in (-1, 1)]
flowers(h, -2.4, -1.2, ['pink', 'purple', 'white'], 9, .6); flowers(h, 2.4, -1.2, ['red', 'yellow', 'pink'], 9, .6)
# ---- samech: Safra Square
s = P('samech', -20, row(58))
s.box('stone3', (0, -.2, .06), (7, 3.6, .12), bevel=.03); s.cyl('stone', (0, 1, 1.9), 1.7, 3.8, n=40, bevel=.05)
for q in (.9, 1.9, 2.9): s.cyl('navy', (0, 1, q), 1.72, .42, n=40); s.cyl('stone3', (0, 1, q+.27), 1.78, .12, n=40)
for x in (-2.6, 2.6): s.box('stone', (x, 1.2, 1.3), (2, 1.4, 2.6), bevel=.06); [s.box('navy', (x+dx, .48, q), (.42, .06, .55), bevel=.02) for dx in (-.55, .1, .65) for q in (.8, 1.8)]
arch(s, 'dark', 0, -.72, 0, 1, 1.4, .1)
for x in (-3, -1.6, 1.6, 3): palm(s, x, -.9, 2.5 if abs(x) < 2 else 2.8)
# ---- tzadi sofit: the finish line
e = P('tzadi_sofit', 0, row(73))
for x in (-2.7, 2.7): e.cyl('purple', (x, 0, 1.65), .16, 3.3, n=14); e.ball('gold', (x, 0, 3.4), .24); e.cyl('stone2', (x, 0, .14), .42, .28, n=18)
for i in range(14):
    for j in range(3): e.box(['white', 'black'][(i+j) % 2], (-2.6+.4*i, 0, 2.35+.32*j), (.4, .14, .32), bevel=0)
for i in range(13): e.box(['white', 'black'][i % 2], (-2.4+.4*i, -.9, .05), (.4, .4, .03), bevel=0); e.box(['black', 'white'][i % 2], (-2.4+.4*i, -.5, .05), (.4, .4, .03), bevel=0)
for i in range(4):
    for sx in (-1, 1): e.cyl('white', (sx*3.5, 1.4-1.1*i, .55), .05, 1.1, n=8); e.cyl(['red', 'yellow', 'turq', 'pink'][i], (sx*(3.5-.2), 1.4-1.1*i, .95), .02, .4, .2, rot=(0, -sx*90, 0), n=3)
# ---- outer trees and small things, in three parts so far ones can rest
def edge(i): return P('trees_'+'abc'[i])
def band(y): return 0 if y > -34 else 1 if y > -52 else 2
i = 0
for sx in (-1, 1):
    for q in range(17):
        X, Y = sx*(26.6+2*random.random()), -8-3.4*q; i += 1; k = edge(band(Y)); (cypress(k, X, Y, 2.8+random.random()*1.6) if i % 3 else olive(k, X, Y, 1.5))
for q in range(22):
    an = math.radians(184+q*172/21); R = 26.5+2*random.random(); X, Y = R*math.cos(an), -64+R*math.sin(an); k = edge(2); (cypress(k, X, Y, 2.8+random.random()*1.6) if q % 3 else olive(k, X, Y, 1.5))
for j, zz in enumerate((22, 38, 54)):
    k = edge(j)
    for x in (-15, 15): olive(k, x, -zz, 1.15)
    for x in (-6.2, 6.2): lamp(k, x, -(zz+6.4))
    for x, dy in ((-7, 1), (7, 1), (-14.6, 6.4), (14.6, 6.4), (2.2, 7.4), (-2.6, 7.2)): flowers(k, x, -(zz+dy), ['pink', 'white', 'yellow'], 7, .7)

objs = {n_: join(o, n_) for n_, o in GROUPS.items()}
print('SOUTH triangles', sum(len(p.vertices)-2 for o in objs.values() for p in o.data.polygons), {n_: sum(len(p.vertices)-2 for p in o.data.polygons) for n_, o in objs.items()})
export('south.glb', export_animations=False)
if '--' not in sys.argv: sys.exit()   # pictures only when a folder is given
out = sys.argv[sys.argv.index('--')+1]
mat('path'); bpy.ops.mesh.primitive_plane_add(size=200); bpy.context.object.data.materials.append(mat('grass'))
for i, zz in enumerate((26, 42, 58)): shot(f'{out}/south{i}.png', (0, -zz-13, 10), (0, -zz+4, 1), (1500, 620), 18)
shot(out+'/south3.png', (0, -83, 5), (0, -69, 1.6), (700, 460), 34)
