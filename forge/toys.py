"""Every machine: its exact outline, its plastic, and what is inside it.  python toys.py puma meta ..."""
import sys, json, os, numpy as np, math
from shape import *

class Toy:
    def __init__(s, name): s.name = name; s.dir = 'out/' + name; os.makedirs(s.dir, exist_ok=True); s.o = []; s.box = {}; s.out = []; s.info = {}
    def add(s, m, mat, layer):
        if isinstance(mat, str): mat = dict(kind=mat)
        n = f'o{len(s.o)}.npz'; np.savez(f'{s.dir}/{n}', v=m[0], n=m[1], t=m[2]); s.o.append(dict(mesh=n, mat=mat, layer=layer))
        if layer.startswith('p:'):
            v = m[0]; b = [v[:, 0].min() - 2, v[:, 1].min() - 2, v[:, 0].max() + 2, v[:, 1].max() + 2]; k = layer[2:]; a = s.box.get(k)
            s.box[k] = [float(x) for x in (b if a is None else [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])])]
        return s
    def shell(s, poly, rgb, layer='shell', power=1.0, glow=None, **k):
        s.out.append(poly); s.add(shell(poly, **k), dict(kind='clear', rgb=rgb), layer)
        q = inset(poly, 5)   # the light sheet under the plastic, used only when the room is dark
        if layer == 'shell' and not q.is_empty: s.add(sheet(q, .6), dict(kind='glow', rgb=glow or [1, .97, .95], power=power), 'glow')
        return s
    def screws(s, *xy, r=8, z=6, layer='fix'):
        for i, (x, y) in enumerate(xy): s.add(plate(disc(x, y, r * .8), z - .6, z + .9, .3), dict(kind='rubber', rgb=[.03, .03, .03]), layer).add(screw(x, y, z, r, turn=.35 + i * 1.1), 'steel', layer)
        return s
    def save(s):
        s.box = {k: [math.floor(b[0]), math.floor(b[1]), math.ceil(b[2]), math.ceil(b[3])] for k, b in s.box.items()}
        U = unary_union(s.out); s.info['bounds'] = [round(v, 1) for v in U.bounds]
        json.dump(dict(objects=s.o, boxes=s.box, **s.info), open(s.dir + '/scene.json', 'w')); print(s.name, 'objects', len(s.o), 'parts', list(s.box), s.info['bounds'], flush=True)

def sheet(p, z):
    """flat triangles"""
    import mapbox_earcut as ec
    V, T, m = [], [], 0
    for g in getattr(p, 'geoms', [p]):
        rings = [np.array(g.exterior.coords)[:-1]] + [np.array(r.coords)[:-1] for r in g.interiors]
        v = np.vstack(rings).astype(np.float32); t = ec.triangulate_float32(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3)
        V.append(v); T.append(t + m); m += len(v)
    V = np.vstack(V); return np.c_[V, np.full(len(V), z)].astype(np.float32), np.tile(np.float32([0, 0, 1]), (len(V), 1)), np.vstack(T).astype(np.int32)

def logo(n, i=0, d=None): return path_poly(d or svg_paths(f'logos/{n}.svg')[i])
def around(c, r, a): return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))
STEEL = dict(kind='steel'); WHITE = dict(kind='white')
def spun(x, y): return dict(kind='spun', at=[x, y])

def wheel(c, r, hub, z0=8, h=9, holes=5, hr=.18):
    """White moulded wheel with lightening holes."""
    p = disc(*c, r)
    for i in range(holes): p = p.difference(disc(*around(c, r * .60, i * 2 * math.pi / holes + .3), r * hr))
    return plate(p, z0, z0 + h, top=2.6, dish=[(ring(*c, r * .86, r * .34), 1.6, 1.6)])

# ------------------------------------------------------------------ PUMA: two cranks and a coupling rod, a running engine
def puma():
    t = Toy('puma'); P = soften(fit(logo('si_puma'), w=440, c=(256, 250)), 1.6, 1.6)
    A, B, L = (144, 153), (329, 257), (362, 326); k = 6.5; ph = 3.6
    pa, pb = around(A, k, ph), around(B, k, ph)
    t.shell(P, [.55, .002, .005], wall=12.5, H=34, floor=6, ledge=4.5, ledge_h=16,
            ribs=[((176, 118), (150, 200), 2, 12), ((214, 146), (186, 214), 2, 12), ((252, 176), (226, 232), 2, 12), ((288, 200), (270, 240), 2, 12), ((112, 92), (118, 150), 2, 12), ((330, 290), (372, 288), 2, 12), ((340, 306), (376, 304), 2, 12)],
            bosses=[(*A, 11, 12), (*B, 10, 12), (*L, 8, 11)])
    t.screws((92, 117), r=8)
    t.add(wheel(A, 25, 7), WHITE, 'p:front'); t.add(plate(disc(*pa, 5), 12, 19, 1.5), STEEL, 'p:front')
    t.add(wheel(B, 20, 7), WHITE, 'p:back'); t.add(plate(disc(*pb, 5), 12, 19, 1.5), STEEL, 'p:back')
    d = np.subtract(pb, pa); d = d / np.linalg.norm(d); a2, b2 = np.add(pa, d * 9), np.subtract(pb, d * 9)
    t.add(spring(pb, L, 6.2, 1.25, 7.5, 15, tail=5), STEEL, 'p:spring')
    t.add(rod(tuple(a2), tuple(b2), 3.6, 22), STEEL, 'p:rod')
    for q in (pa, pb): t.add(plate(ring(*q, 9.5, 3.4), 18, 26, 2), STEEL, 'p:rod'); t.add(plate(disc(*q, 3.2), 18, 28, 1.4), dict(kind='steel', rough=.15), 'p:rod')
    m = np.add(pa, np.subtract(pb, pa) * .5); t.add(lathe(tuple(m - d * 15), tuple(m + d * 15), [(0, 5.4), (.05, 6.4), (.95, 6.4), (1, 5.4)], 22), WHITE, 'p:rod')
    t.screws(L, r=8, z=17, layer='cap')
    t.info.update(A=A, B=B, L=L, pa=pa, pb=pb); t.save()

def subs(n, i=0):
    """each closed ring of a logo path on its own"""
    out = []
    for q in parse_path(svg_paths(f'logos/{n}.svg')[i]).continuous_subpaths():
        pts = []
        for g in q:
            k = 1 if isinstance(g, Line) else 40
            pts += [(g.point(j / k).real, g.point(j / k).imag) for j in range(k)]
        out.append(Polygon(pts).buffer(0))
    return out
def fitter(polys, w=None, h=None, c=(256, 256)):
    U = unary_union(polys); x0, y0, x1, y1 = U.bounds; k = w / (x1 - x0) if w else h / (y1 - y0)
    return lambda p: aff.affine_transform(p, [k, 0, 0, k, c[0] - k * (x0 + x1) / 2, c[1] - k * (y0 + y1) / 2])
def hide(poly): return None

# ------------------------------------------------------------------ Meta: a marble run that never ends
def meta():
    from skimage.morphology import skeletonize
    t = Toy('meta'); P = soften(fit(logo('si_meta'), w=452, c=(256, 256)), 1.2, 1.2)
    t.shell(P, [.004, .11, .72], wall=9.5, H=34, floor=6, ledge=2.5, ledge_h=15, pr=1.5)
    # centre line of the track
    k = 3; X, Y = np.meshgrid(np.arange(0, 512 * k) / k, np.arange(0, 512 * k) / k)
    ins = shapely.contains_xy(P.buffer(-6), X.ravel(), Y.ravel()).reshape(X.shape); sk = skeletonize(ins); pts = np.argwhere(sk)[:, ::-1] / k
    np.save(t.dir + '/skel.npy', pts)
    t.info['quiet'] = ['ball1', 'ball2', 'ball3']
    for i, (n, m, r) in enumerate((('ball1', 'chrome', 11.5), ('ball2', 'white', 11.5), ('ball3', 'chrome', 11.5))): t.add(ball(70 + i * 40, 256, 18, r), m, 'p:' + n)
    t.save()

# ------------------------------------------------------------------ EY: three drawers in the E, a sprung plunger in the Y, and the beam swings
def ey():
    t = Toy('ey'); a, b = logo('ey', 0), logo('ey', 1); F = fitter([a, b], h=404, c=(256, 256))
    L, Bm = soften(F(a), 1.6, 1.6), soften(F(b), 1.4, 0); E, Y = sorted(L.geoms, key=lambda g: g.bounds[0])
    smoke = [.075, .082, .095]
    t.shell(E, smoke, wall=11, H=32, floor=6, ledge=3.5, ledge_h=15); t.shell(Y, smoke, wall=11, H=32, floor=6, ledge=3.5, ledge_h=15)
    x0, y0, x1, y1 = E.bounds; k = (y1 - y0) / 34.42 * .9918 if False else 404 / 69.23
    y = lambda v: F(Point(0, v)).y; x = lambda v: F(Point(v, 0)).x
    for i, (yy, xe) in enumerate(((38.9, 20.2), (52.1, 21.6), (65.3, 26.4))):
        n = f'p:pin{i+1}'; q = y(yy); t.add(rod((x(6.5), q), (x(xe - 5.4), q), 3.4, 16), STEEL, n); t.add(lathe((x(xe - 6.6), q), (x(xe - 3.2), q), [(0, 6), (.1, 7.6), (.9, 7.6), (1, 6)], 16), dict(kind='gloss', rgb=[.95, .62, .01]), n)
        t.add(lathe((x(9.6), q), (x(12.4), q), [(0, 7), (.08, 8.6), (.92, 8.6), (1, 7)], 16), WHITE, 'cap')
    t.screws((x(5.9), y(45.4)), (x(5.9), y(58.7)), r=8)
    cx = x(41.0); top, bot = y(46.5), y(66.2)
    t.add(spring((cx, y(56.2)), (cx, bot), 7.6, 1.5, 6.5, 16), STEEL, 'p:spring')
    t.add(rod((cx, y(50.0)), (cx, y(56.8)), 4, 17), STEEL, 'p:plunger'); t.add(lathe((cx, y(47.6)), (cx, y(50.6)), [(0, 8), (.12, 10), (.88, 10), (1, 8)], 17), WHITE, 'p:plunger'); t.add(lathe((cx, y(55.3)), (cx, y(57)), [(0, 8), (.12, 9.6), (.88, 9.6), (1, 8)], 17), WHITE, 'p:plunger')
    t.screws((x(30.2), y(38.6)), (x(52.2), y(38.6)), r=8)
    t.add(lathe((cx, y(65.4)), (cx, y(67.0)), [(0, 8.4), (.12, 10), (.88, 10), (1, 8.4)], 17), WHITE, 'cap')
    # the beam: a solid yellow wedge with its own channel
    t.out.append(Bm); t.add(shell(Bm, wall=9.5, H=30, floor=7, ledge=3, ledge_h=14, lip=3), dict(kind='clear', rgb=[.93, .56, .002]), 'p:beam')
    m = (x(60), y(9.7)); t.add(plate(disc(x(62.6), y(9.6), 1), 1, 2, .2), STEEL, 'p:beam')
    t.add(rod((x(40), y(14.9)), (x(61), y(9.4)), 3.1, 17), STEEL, 'p:beam'); t.add(lathe((x(58.5), y(10.05)), (x(63), y(8.9)), [(0, 7), (.1, 8.6), (.9, 8.6), (1, 7)], 17), WHITE, 'p:beam')
    t.info.update(solo=['beam'], hinge=[x(0), y(24.83)], px=cx, bot=bot, plug=y(56.2), tip=[x(66), y(6)]); t.save()

# ------------------------------------------------------------------ Red Bull: the sun is a flywheel and the bull charges it
def redbull():
    t = Toy('redbull'); S = subs('si_redbull'); F = fitter(S, w=470, c=(256, 256)); S = [F(s) for s in S]
    bull = S[3].difference(unary_union([S[i] for i in (8, 12, 14)])) if S[3].area > 9000 else max(S, key=lambda s: s.area)
    big = sorted(range(len(S)), key=lambda i: -S[i].area)[:3]; t.info['areas'] = [[i, round(S[i].area)] for i in big]
    inkall = Polygon()
    for s in S: inkall = inkall.symmetric_difference(s)
    inkall = inkall.buffer(0); bs = S[big[0]]
    bullp = soften(unary_union([g for g in getattr(inkall, 'geoms', [inkall]) if g.intersection(bs.buffer(.5)).area > .5 * g.area] + [S[i] for i in range(len(S)) if S[i].bounds[2] < 60 and S[i].area > 20]), .5, .4)
    rays = soften(inkall.difference(bullp.buffer(1.5)), .35, .3)
    x1 = max(s.bounds[2] for s in S); y0 = min(s.bounds[1] for s in S); y1 = max(s.bounds[3] for s in S); r = (y1 - y0) / 2; c = (x1 - r, (y0 + y1) / 2)
    t.shell(disc(*c, r + 1), [.95, .50, .002], wall=9, H=20, floor=6, ledge=3, ledge_h=11, bosses=[(*c, 20, 9)])
    red = dict(kind='gloss', rgb=[.62, .005, .02])
    # flywheel: the brush strokes of the sun, on a spinning plate
    t.add(plate(gear(*c, r - 17, 40, 5, hole=r * .56), 9, 14, 1.4), STEEL, 'p:wheel')
    t.add(plate(ring(*c, r * .62, r * .5), 9, 18, 2), WHITE, 'p:wheel')
    for i in range(6): t.add(plate(disc(*around(c, r * .56, i * math.pi / 3), 3), 17, 19.4, .8), STEEL, 'p:wheel')
    t.add(plate(rays, 21, 28, 1.6, vox=.35), dict(kind='clear', rgb=[.16, .0002, .001]), 'fix2')
    v, n, tr = shell(bullp, wall=6.2, H=26, floor=6, ledge=2, ledge_h=12, pr=1.2, lip=2.2, lip_h=9); v = v + np.float32([0, 0, 22]); t.add((v, n, tr), dict(kind='clear', rgb=[.30, .0004, .002]), 'p:bull')
    b = bullp.bounds; U = lambda u, w: (b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * w)
    hp, sh = U(.335, .40), U(.70, .27)
    for q, rr in ((hp, 15), (sh, 21)): v, n, tr = wheel(q, rr, 5, z0=30, h=8); t.add((v, n, tr), WHITE, 'p:bull'); t.add(plate(disc(*around(q, rr * .5, 2.4), 4), 38, 45, 1.4), STEEL, 'p:bull'); t.add(plate(disc(*q, 4), 38, 42, 1.4), STEEL, 'p:bull')
    a, e = around(hp, 7.5, 2.4), around(sh, 10.5, 2.4); t.add(rod(a, e, 2.8, 43), STEEL, 'p:bull')
    t.info['bull'] = [list(hp), list(sh)]; t.info.update(under=dict(bull=['p:wheel', 'cap']), solo=['bull'])
    t.info.update(c=list(c), r=r); t.o = [dict(o, layer='cap') if o['layer'] == 'fix2' else o for o in t.o]; t.save()

# ------------------------------------------------------------------ Ferrari: the horse rears on a sprung pivot over a clear yellow badge
def ferrari():
    t = Toy('ferrari'); S = subs('si_ferrari'); F = fitter(S, h=356, c=(258, 262)); H = Polygon()
    for s in S: H = H.symmetric_difference(F(s))
    H = soften(H.buffer(0), .4, .4)
    Bd = box(96, 34, 416, 478).buffer(0); Bd = inset(Bd, 0, 0).buffer(-46).buffer(46, 48)
    t.shell(Bd, [.90, .40, .001], wall=17, H=34, floor=7, ledge=5, ledge_h=16, ribs=[((122, 104), (390, 104), 2, 12), ((122, 330), (390, 330), 2, 12), ((178, 60), (178, 330), 2, 12), ((334, 60), (334, 330), 2, 12)], bosses=[(172, 388, 15, 11), (350, 398, 13, 11)])
    t.screws((134, 72), (378, 72), (134, 440), (378, 440), r=9)
    blk = dict(kind='gloss', rgb=[.012, .012, .014], rough=.18)
    G, K = (172, 388), (350, 398)
    t.add(plate(gear(*G, 41, 22, 6), 9, 19, 2, dish=[(ring(*G, 31, 14), 3, 2)]), WHITE, 'p:gear')
    for i in range(5): t.add(plate(disc(*around(G, 22.5, i * 2 * math.pi / 5 + .3), 4.6), 14, 17.6, 1), dict(kind='rubber', rgb=[.05, .05, .05]), 'p:gear')
    t.add(plate(disc(*around(G, 28, -.5), 5.5), 16, 26, 1.8), STEEL, 'p:gear')
    t.add(plate(gear(230.5, 375, 21, 11, 6), 9, 18, 2), STEEL, 'p:pinion'); t.add(plate(disc(230.5, 375, 7), 17, 22, 2), WHITE, 'p:pinion')
    pin = around(G, 28, -.5); t.add(rod(pin, (296, 431), 3.2, 23), STEEL, 'p:link')
    for q in (pin, (296, 431)): t.add(plate(ring(*q, 9, 3.2), 19, 27, 1.8), STEEL, 'p:link')
    t.add(spring((306, 431), K, 7, 1.5, 5, 18, tail=5), STEEL, 'p:spring')
    t.screws(G, r=9, z=18, layer='cap'); t.screws(K, r=9, z=14, layer='cap')
    t.info.update(G=G, pin=pin, K=K, P2=[230.5, 375])
    t.add(plate(H, 27, 39, 2.8, vox=.4), blk, 'p:horse')
    t.info.update(hoof=[312, 432]); t.save()

# ------------------------------------------------------------------ Mercedes: the star turns on a bearing
def mercedes():
    t = Toy('mercedes'); S = subs('si_mercedes'); F = fitter(S, w=430, c=(256, 256)); S = [F(s) for s in S]; full = S[0]; star = full.difference(unary_union(S[1:]))
    c = (256, 256); R = 215; r0 = R - 1.64 / 12 * R
    star = star.intersection(disc(*c, r0 + 1)); star = soften(star, .5, .5)
    t.shell(disc(*c, R), [.003, .26, .25], wall=(R - r0) - 4, H=38, floor=6, ledge=4, ledge_h=17, bosses=[(*c, 44, 12)], raise_=[(ring(*c, 110, 104), 10), (ring(*c, 171, 141), 9)], ribs=[(around(c, 40, a), around(c, r0 - 6, a), 2.2, 10) for a in np.arange(6) * math.pi / 3 + math.pi / 6])
    for a in np.arange(3) * 2 * math.pi / 3 + math.pi / 2: t.screws(around(c, 156, a), r=9)
    t.add(plate(star, 15, 30, 9, vox=.5), spun(256, 256), 'p:star')
    t.add(plate(ring(*c, 30, 13), 26, 34, 2), WHITE, 'p:star')
    for i in range(6): t.add(ball(*around(c, 21.5, i * math.pi / 3 + .5), 33, 4.6), 'chrome', 'p:star')
    t.screws(c, r=12, z=31, layer='cap'); t.info.update(c=list(c)); t.save()

# ------------------------------------------------------------------ BMW: the roundel is a propeller again
def bmw():
    t = Toy('bmw'); S = subs('si_bmw'); F = fitter(S, w=430, c=(256, 256)); S = [F(s) for s in S]; c = (256, 256); R = 215
    ri = 7.12 / 12 * R; rq = 6.18 / 12 * R
    t.shell(disc(*c, R), [.010, .0105, .0125], wall=13, H=36, floor=9, ledge=3, ledge_h=19, bosses=[(*c, ri - 4, 9.5)], raise_=[(ring(*c, ri + 7, ri - 2), 22)])
    let = [S[2], S[3], S[4].difference(S[5]).difference(S[7])]
    for l in let: t.add(plate(soften(l, .5, .5), 9, 24, 2.4, vox=.4), WHITE, 'fix')
    for a in (math.pi * .5 - .95, math.pi * .5 + .95, math.pi * .5): t.screws(around(c, (R + ri) / 2 - 1, a), r=9, z=9)
    rot = disc(*c, ri - 5); qs = [Polygon([c] + [around(c, 300, q * math.pi / 2 + j * math.pi / 40) for j in range(21)]) for q in range(4)]
    for i, q in enumerate(qs):
        p = soften(q.intersection(disc(*c, rq)).buffer(-1.2), 2, 0)
        t.add(plate(p, 13, 23, 3), WHITE if i in (1, 3) == False and i in (0, 2) and False else (dict(kind='gloss', rgb=[.008, .13, .62]) if i in (1, 3) else WHITE), 'p:rotor')
    t.add(plate(rot, 11, 14, 1), STEEL, 'p:rotor'); t.add(plate(ring(*c, ri - 5, rq + .5), 12, 24, 1.6), spun(256, 256), 'p:rotor')
    t.add(plate(disc(*c, 17), 20, 30, 4), spun(256, 256), 'cap'); t.info.update(c=list(c)); t.save()

# ------------------------------------------------------------------ F1: five red lights, then the pistons fire
def f1():
    t = Toy('f1'); S = subs('si_f1'); F = fitter(S, w=470, c=(256, 256)); S = [soften(F(s), 1.6, 1.6) for s in S]; red = [.60, .0015, .003]
    for s in S: t.shell(s, red, wall=8.6, H=32, floor=6, ledge=3, ledge_h=15, pr=3)
    p = lambda x, y: tuple(F(Point(x, y)).coords[0])
    y1 = p(0, 10.12)[1]; y2 = p(0, 12.65)[1]
    for i in range(5):
        q = p(8.6 + i * 2.1, 10.12); t.add(plate(ring(*q, 9.6, 6.6), 6, 17, 1.5), dict(kind='rubber', rgb=[.04, .04, .045]), 'fix'); t.add(plate(disc(*q, 6.4), 7, 13, 2.5), dict(kind='gloss', rgb=[.16, .01, .012]), 'fix')
        t.add(plate(disc(*q, 6.6), 7, 15, 3), dict(kind='glow', rgb=[1, .035, .012], power=5), f'p:led{i+1}')
    a, b = p(9.2, 12.65), p(15.6, 12.65); m = p(12.6, 12.65)
    t.add(rod(a, b, 3.2, 17), STEEL, 'p:piston'); t.add(lathe(p(13.9, 12.65), p(15.8, 12.65), [(0, 7.4), (.1, 9), (.9, 9), (1, 7.4)], 17), WHITE, 'p:piston')
    t.add(spring(p(9.6, 12.65), p(13.9, 12.65), 6.6, 1.35, 9, 17), STEEL, 'p:spring'); t.add(lathe(p(8.6, 12.65), p(9.7, 12.65), [(0, 7.4), (.1, 9), (.9, 9), (1, 7.4)], 17), WHITE, 'cap')
    a, b = p(16.9, 14.35), p(21.5, 9.75); d = np.subtract(b, a) / math.dist(a, b)
    q = lambda u: tuple(np.add(a, np.subtract(b, a) * u))
    t.add(rod(q(.1), q(.72), 3.2, 17), STEEL, 'p:ram'); t.add(lathe(q(.55), q(.74), [(0, 7.4), (.1, 9), (.9, 9), (1, 7.4)], 17), WHITE, 'p:ram')
    t.screws(q(.0), q(.98), r=7.5, layer='cap'); t.screws(p(4.6, 12.7), r=7.5)
    t.info.update(dir=[float(d[0]), float(d[1])], spring=[p(9.6, 12.65), p(13.9, 12.65)]); t.save()

# ------------------------------------------------------------------ ISRO: the arrow lifts off its rail, the panels flap
def isro():
    t = Toy('isro'); S = subs('si_isro'); F = fitter(S, h=440, c=(256, 256)); S = [F(s) for s in S]; blue = dict(kind='gloss', rgb=[.012, .05, .36])
    ink = Polygon()
    for s in S[5:]: ink = ink.symmetric_difference(s)
    t.add(plate(soften(ink.buffer(0), .5, .4), 1, 13, 2.4, vox=.35), blue, 'shell2')
    A = soften(S[0], 1.2, 1.0); t.out += [A, ink]
    t.add(shell(A, wall=9, H=34, floor=6, ledge=3, ledge_h=15, pr=3, lip=3), dict(kind='clear', rgb=[.93, .17, .002]), 'p:arrow')
    x = S[0].bounds[2] - 23; y0 = S[0].bounds[1]
    t.add(rod((x, y0 + 76), (x, y0 + 146), 2.6, 17), STEEL, 'p:arrow'); t.add(spring((x, y0 + 94), (x, y0 + 138), 5, 1.2, 6, 17), STEEL, 'p:arrow')
    t.add(lathe((x, y0 + 80), (x, y0 + 93), [(0, 5), (.1, 6.4), (.9, 6.4), (1, 5)], 17), WHITE, 'p:arrow'); t.add(lathe((x, y0 + 137), (x, y0 + 148), [(0, 5), (.1, 6.4), (.9, 6.4), (1, 5)], 17), WHITE, 'p:arrow')
    for n, g in (('left', S[1:3]), ('right', S[3:5])):
        for s in g:
            t.add(plate(soften(s, 1, 0), 4, 14, 2), dict(kind='gloss', rgb=[.015, .05, .3], rough=.12), 'p:' + n)
            q = np.array(s.exterior.coords)[:-1]; e = [np.linalg.norm(q[(i + 1) % len(q)] - q[i]) for i in range(len(q))]
            cs = np.array(s.minimum_rotated_rectangle.exterior.coords)[:4]
            for u in (.33, .66):
                for (i, j, k, l) in ((0, 1, 3, 2), (1, 2, 0, 3)):
                    a, b = cs[i] + (cs[j] - cs[i]) * u, cs[k] + (cs[l] - cs[k]) * u; g2 = bar(a, b, .7).intersection(s.buffer(-3))
                    if not g2.is_empty: t.add(plate(g2, 13, 14.8, .3, vox=.35), STEEL, 'p:' + n)
    t.o = [dict(o, layer='fix') if o['layer'] == 'shell2' else o for o in t.o]
    t.info.update(solo=['arrow'], left=[round(v, 1) for v in unary_union(S[1:3]).bounds], right=[round(v, 1) for v in unary_union(S[3:5]).bounds]); t.save()

# ------------------------------------------------------------------ fal: a turbine in the hole of the nut
def fal():
    t = Toy('fal'); S = subs('fal', 3); F = fitter(S, w=400, c=(256, 256)); S = [F(s) for s in S]; out, hole = soften(S[0], 1, 1), S[1]; c = (hole.centroid.x, hole.centroid.y); r = math.sqrt(hole.area / math.pi)
    rp = [((c[0], c[1]), 0)]
    t.shell(out, [.10, .010, .46], wall=16, H=38, floor=6, ledge=5, ledge_h=17, solid=[ring(*c, r + 13, r - 13)], cuts=[], raise_=[])
    # the hole itself: clear floor, dark ring
    t.o.pop(-1) if False else None
    for a in range(4): t.screws(around(c, 168, a * math.pi / 2 + math.pi / 2), r=10)
    t.add(plate(ring(*c, r + 1, r - 12), 8, 38, 3), spun(*c), 'fix')
    w = []
    for i in range(7):
        a = i * 2 * math.pi / 7; pts = [around(c, 20 + (r - 38) * u, a + .62 * u) for u in np.linspace(0, 1, 14)] + [around(c, 20 + (r - 38) * u, a + .62 * u + .56 - .12 * u) for u in np.linspace(1, 0, 14)]
        w.append(soften(Polygon(pts), 3, 0))
    t.add(plate(unary_union(w + [disc(*c, 30)]), 10, 22, 4, dish=[(ring(*c, 27, 19), 2, 2)]), WHITE, 'p:fan')
    t.add(plate(gear(*c, r - 14, 48, 4, hole=r - 25), 9, 18, 1.4), STEEL, 'p:fan')
    t.add(plate(disc(*c, 13), 21, 30, 3.5), spun(*c), 'cap'); t.info.update(c=list(c), r=r); t.save()

def curve(*pts, n=24, closed=True):
    """smooth line through points; a point given as (x, y, 0) is a hard corner"""
    P = [np.array(p[:2], float) for p in pts]; hard = [len(p) > 2 for p in pts]; m = len(P); out = []
    for i in range(m if closed else m - 1):
        a, b = P[i], P[(i + 1) % m]; p0 = P[i - 1] if not hard[i] else a; p3 = P[(i + 2) % m] if not hard[(i + 1) % m] else b
        t1 = (b - p0) / 2 if not hard[i] else (b - a) * .7; t2 = (p3 - a) / 2 if not hard[(i + 1) % m] else (b - a) * .7
        for j in range(n):
            u = j / n; out.append(a * (2*u**3 - 3*u**2 + 1) + t1 * (u**3 - 2*u**2 + u) + b * (3*u**2 - 2*u**3) + t2 * (u**3 - u**2))
    if not closed: out.append(P[-1])
    return out

# ------------------------------------------------------------------ the bulb: lights off, lights on
def bulb():
    t = Toy('bulb'); G = unary_union([disc(256, 190, 136), Polygon([(192, 270), (320, 270), (300, 372), (212, 372)])]).buffer(60, 48).buffer(-60, 48); G = soften(G, 10, 0)
    t.shell(G, [.96, .52, .06], wall=16, H=40, floor=6, ledge=5, ledge_h=18, ribs=[((222, 330), (222, 238), 3, 13), ((290, 330), (290, 238), 3, 13)], bosses=[(222, 236, 10, 14), (290, 236, 10, 14)])
    base = soften(box(210, 366, 302, 452), 8, 0); t.out.append(base)
    t.add(plate(soften(box(206, 362, 306, 440), 6, 0), 2, 14, 3), dict(kind='rubber', rgb=[.05, .05, .055]), 'fix')
    for i in range(4): t.add(rod((203, 376 + i * 17), (309, 376 + i * 17), 8.4, 18, bev=4), STEEL, 'fix')
    t.add(plate(soften(box(232, 434, 280, 462), 9, 0), 4, 20, 6), dict(kind='rubber', rgb=[.03, .03, .03]), 'fix')
    t.add(tube([(222, 330, 17), (222, 260, 18), (222, 214, 20), (205, 186, 22)], 2.2), STEEL, 'fix'); t.add(tube([(290, 330, 17), (290, 260, 18), (290, 214, 20), (307, 186, 22)], 2.2), STEEL, 'fix')
    t.add(lathe((222, 262), (222, 240), [(0, 6), (.1, 8), (.9, 8), (1, 6)], 18), WHITE, 'fix'); t.add(lathe((290, 262), (290, 240), [(0, 6), (.1, 8), (.9, 8), (1, 6)], 18), WHITE, 'fix')
    t.add(spring((205, 186), (307, 186), 9, 1.9, 11, 22), dict(kind='steel', rgb=[.35, .3, .26]), 'p:coil'); t.add(spring((205, 186), (307, 186), 9, 2.5, 11, 22), dict(kind='glow', rgb=[1, .55, .16], power=9), 'p:hot')
    t.info.update(c=[256, 186]); t.save()

# ------------------------------------------------------------------ the envelope: the flap opens, the letter jumps out
def envelope():
    t = Toy('envelope'); E = soften(box(56, 126, 456, 396), 30, 0)
    t.shell(E, [.004, .34, .10], wall=16, H=38, floor=6, ledge=5, ledge_h=17, ribs=[((80, 372), (206, 262), 2.4, 12), ((432, 372), (306, 262), 2.4, 12)])
    t.screws((98, 354), (414, 354), r=10)
    for i, x in enumerate((146, 366)): t.add(spring((x, 366), (x, 300), 9, 1.7, 6, 18), STEEL, f'p:spring{i+1}'); t.add(lathe((x, 362), (x, 374), [(0, 9), (.12, 11), (.88, 11), (1, 9)], 17), WHITE, 'cap')
    L = soften(box(112, 156, 400, 306), 12, 0); ln = [bar((138, 200 + 22 * i), (138 + w, 200 + 22 * i), 2.6) for i, w in enumerate((150, 176, 120, 160))]
    t.add(plate(L, 10, 20, 2.4), WHITE, 'p:letter')
    for q in ln: t.add(plate(q, 19, 21.2, .8, vox=.35), dict(kind='gloss', rgb=[.3, .3, .33]), 'p:letter')
    h = unary_union([disc(352, 214, 13), disc(374, 214, 13), Polygon([(341.5, 221.5), (384.5, 221.5), (363, 246)])]); t.add(plate(soften(h, 1, 1), 19, 26, 4), dict(kind='gloss', rgb=[.72, .01, .03]), 'p:letter')
    fl = soften(Polygon([(70, 128), (442, 128), (270, 268), (242, 268)]), 9, 0)
    v, n, tr = shell(fl, wall=11, H=20, floor=5, ledge=3, ledge_h=11, lip=3, lip_h=8); t.add((v + np.float32([0, 0, 24]), n, tr), dict(kind='clear', rgb=[.004, .34, .10]), 'p:flap')
    t.add(plate(disc(256, 246, 11), 40, 50, 5), dict(kind='gloss', rgb=[.72, .01, .03]), 'p:flap')
    v2 = v * np.float32([1, -.86, 1]) + np.float32([0, 128 * 1.86, 6]); n2 = n * np.float32([1, -1, 1]); t.add((v2, n2, tr), dict(kind='clear', rgb=[.004, .34, .10]), 'p:flapup_')
    t.info.update(under=dict(flap=['p:letter', 'p:spring1', 'p:spring2']), solo=['flapup_'])
    for x in (108, 404): t.add(rod((x - 20, 128), (x + 20, 128), 5.4, 40, bev=2), STEEL, 'cap')
    t.info.update(hinge=128); t.save()

# ------------------------------------------------------------------ the speaker: the cone pumps, the waves pop out
def speaker():
    t = Toy('speaker'); B = soften(Polygon([(78, 190), (152, 190), (262, 98), (262, 414), (152, 322), (78, 322)]), 15, 6)
    t.shell(B, [.62, .10, .012], wall=16, H=38, floor=6, ledge=5, ledge_h=17, ribs=[((200, 160), (200, 200), 2.4, 12), ((200, 312), (200, 352), 2.4, 12)])
    t.screws((234, 142), (234, 370), r=9)
    t.add(rod((116, 256), (206, 256), 5, 17), STEEL, 'p:cone'); t.add(lathe((196, 256), (236, 256), [(0, 16), (.08, 18), (.6, 36), (.66, 40), (1, 40)], 18), WHITE, 'p:cone'); t.add(lathe((112, 256), (126, 256), [(0, 9), (.1, 11), (.9, 11), (1, 9)], 17), WHITE, 'p:cone')
    t.add(spring((128, 256), (194, 256), 11, 1.8, 6, 17), STEEL, 'p:spring'); t.add(plate(soften(box(92, 230, 108, 282), 4, 0), 7, 22, 3), dict(kind='rubber', rgb=[.05, .05, .05]), 'fix')
    for i, r in enumerate((92, 156)):
        arc = LineString([around((262, 256), r, a) for a in np.linspace(-.82, .82, 60)]).buffer(17, 48); t.add(shell(arc, wall=9, H=30, floor=6, ledge=2, ledge_h=14), dict(kind='clear', rgb=[.62, .10, .012]), f'p:wave{i+1}')
    t.info.update(solo=['wave1', 'wave2']); t.out.append(box(60, 98, 436, 414)); t.save()

# ------------------------------------------------------------------ the sneaker: five coils in the sole
def sneaker():
    t = Toy('sneaker'); up = Polygon(curve((44, 338), (50, 300), (92, 268), (150, 248), (206, 196), (246, 146), (282, 122), (306, 138), (326, 176), (368, 190), (410, 168), (440, 154), (462, 176), (464, 232), (474, 300), (476, 338, 0), (44, 338, 0))).buffer(0)
    P = soften(unary_union([up, soften(box(38, 326, 480, 398), 22, 0)]), 6, 6); mag = [.62, .004, .20]
    t.shell(P, mag, wall=13, H=38, floor=6, ledge=4, ledge_h=17, solid=[box(60, 322, 458, 334)], ribs=[((96, 300), (180, 300), 2, 12), ((400, 210), (440, 210), 2, 12)])
    fs = Polygon(curve((206, 312, 0), (262, 276), (330, 242), (420, 226, 0), (428, 262, 0), (350, 274), (284, 296), (246, 318, 0))).buffer(0)
    t.add(plate(soften(fs, 3, 0), 8, 24, 3), WHITE, 'fix')
    for i in range(4):
        x, y = 166 + i * 27, 246 - i * 26; t.add(rod((x - 8, y - 6), (x + 36, y + 30), 6, 22, bev=3), WHITE, 'fix')
    for i in range(5): x = 92 + i * 82; t.add(spring((x, 340), (x, 380), 12, 2.1, 3.5, 19), STEEL, 'p:coils')
    t.add(plate(soften(box(58, 376, 460, 390), 5, 0), 8, 24, 3), WHITE, 'fix')
    t.screws((110, 312), (440, 188), r=8.5); t.info.update(top=338, bot=380); t.save()

# ------------------------------------------------------------------ the helmet: visor on a ratchet
def helmet():
    t = Toy('helmet'); P = Polygon(curve((60, 246), (74, 168), (132, 96), (232, 62), (338, 78), (420, 146), (452, 246), (444, 340), (402, 410, 0), (300, 432), (190, 430), (112, 410), (66, 352), (54, 296))).buffer(0); P = soften(P, 8, 0); red = [.52, .0015, .004]
    t.shell(P, red, wall=17, H=42, floor=6, ledge=5, ledge_h=19, ribs=[((250, 96), (420, 190), 2.4, 13), ((300, 400), (420, 330), 2.4, 13)], bosses=[(330, 240, 26, 14)])
    v = Polygon(curve((44, 214, 0), (150, 176), (276, 178), (346, 206), (356, 244), (340, 280), (270, 300), (160, 312), (46, 306, 0), (36, 260))).buffer(0); v = soften(v, 8, 0)
    t.add(plate(soften(v.intersection(P.buffer(-20)), 6, 0), 7, 12, 2), dict(kind='rubber', rgb=[.03, .03, .035]), 'fix')
    for i in range(3): t.add(rod((96, 352 + i * 16), (170 - i * 8, 358 + i * 16), 4, 17, bev=2), dict(kind='rubber', rgb=[.03, .03, .035]), 'fix')
    m, n, tr = shell(v, wall=11, H=26, floor=6, ledge=3, ledge_h=13, lip=3, lip_h=9); t.add((m + np.float32([0, 0, 20]), n, tr), dict(kind='clear', rgb=[.035, .045, .08]), 'p:visor')
    t.add(plate(soften(bar((86, 200), (300, 190), 9), 0, 0), 40, 47, 3), WHITE, 'p:visor')
    t.add(plate(gear(330, 240, 27, 20, 4), 44, 52, 2), STEEL, 'p:visor'); t.add(plate(disc(330, 240, 15), 50, 58, 3), spun(330, 240), 'cap')
    st = Polygon(curve((226, 92, 0), (330, 108), (414, 178, 0), (404, 200, 0), (322, 134), (222, 116, 0))).buffer(0); t.add(plate(soften(st, 3, 0), 8, 24, 3), WHITE, 'fix')
    t.screws((396, 300), (250, 402), r=10); t.info.update(pivot=[330, 240]); t.save()

# ------------------------------------------------------------------ YouTube: two tape reels and a sprung play key
def play():
    t = Toy('play'); S = subs('si_youtube'); F = fitter(S, w=440, c=(256, 256)); a, b = [F(s) for s in S]
    t.shell(a, [.66, .002, .004], wall=17, H=38, floor=6, ledge=5, ledge_h=17, bosses=[(118, 256, 14, 12), (394, 256, 14, 12)], ribs=[((118, 200), (118, 312), 2, 11), ((394, 200), (394, 312), 2, 11)])
    t.screws((92, 156), (420, 156), (92, 356), (420, 356), r=10)
    for n, x in (('reel1', 118), ('reel2', 394)): t.add(wheel((x, 256), 42, 10, z0=9, h=11, holes=3, hr=.22), WHITE, 'p:' + n); t.add(plate(gear(x, 256, 13, 6, 4), 18, 24, 1.4), STEEL, 'p:' + n); t.screws((x, 256), r=8, z=22, layer='cap')
    for y in (218, 294): t.add(rod((150, y), (362, y), 1.8, 14), dict(kind='rubber', rgb=[.06, .05, .05]), 'fix')
    B = soften(b, 5, 0); t.add(plate(B, 14, 36, 7), WHITE, 'p:key'); t.info.update(tri=[round(v, 1) for v in b.bounds]); t.save()

# ------------------------------------------------------------------ pad thai: chopsticks and coiled noodles
def bowl():
    t = Toy('bowl'); B = Polygon([(48, 250), (464, 250)] + [around((256, 246), 206, a) for a in np.linspace(.06, math.pi - .06, 60)]).buffer(0); B = unary_union([B.intersection(box(0, 0, 512, 424)), box(180, 400, 332, 446)]); B = unary_union([soften(B, 12, 8), soften(box(36, 236, 476, 270), 14, 0)])
    t.shell(B, [.006, .16, .42], wall=15, H=40, floor=6, ledge=5, ledge_h=18, ribs=[((120, 330), (200, 400), 2.2, 12), ((392, 330), (312, 400), 2.2, 12)])
    ndl = dict(kind='gloss', rgb=[.86, .55, .16], rough=.3); rnd = np.random.default_rng(4)
    for k in range(4): t.add(spring((108 + k * 6, 288 + k * 27), (404 - k * 6, 288 + k * 27), 15, 4.2, 10 - k, 19 + (k % 2) * 3), ndl, 'p:noodles')
    t.add(plate(disc(176, 226, 40).intersection(box(0, 0, 512, 262)), 8, 20, 3, dish=[(disc(176, 226, 31), 2.4, 2)]), dict(kind='gloss', rgb=[.14, .52, .02]), 'p:lime')
    for i in range(8): t.add(plate(bar(around((176, 226), 8, i * math.pi / 4), around((176, 226), 27, i * math.pi / 4), 1.3).intersection(box(0, 0, 512, 258)), 17, 20, .8, vox=.35), WHITE, 'p:lime') if math.sin(i * math.pi / 4) < .9 else None
    for i, (a, b) in enumerate((((246, 322), (430, 62)), ((282, 330), (470, 92)))): t.add(lathe(a, b, [(0, 3.4), (.02, 4.6), (.62, 8), (.64, 8.6), (.74, 8.6), (.76, 8), (.985, 9), (1, 7)], 34), dict(kind='gloss', rgb=[.62, .012, .01]), f'p:stick{i+1}')
    t.screws((84, 262), (428, 262), r=0.1) if False else None
    t.screws((208, 424), (304, 424), r=8.5); t.info.update(grip=[440, 80]); t.save()

# ------------------------------------------------------------------ the plane: a wound rubber motor
def plane():
    t = Toy('plane'); f = Polygon(curve((256, 44), (284, 84), (288, 200), (280, 400), (270, 446), (256, 462), (242, 446), (232, 400), (224, 200), (228, 84))).buffer(0)
    w = Polygon([(256, 176), (470, 262), (484, 300), (466, 312), (256, 268), (46, 312), (28, 300), (42, 262)]); tl = Polygon([(256, 380), (340, 424), (344, 450), (256, 436), (168, 450), (172, 424)])
    P = soften(unary_union([f, soften(w, 8, 0), soften(tl, 6, 0)]), 5, 10)
    t.shell(P, [.10, .52, .80], wall=13, H=36, floor=6, ledge=4, ledge_h=16, ribs=[((330, 220), (330, 280), 2, 12), ((394, 240), (394, 290), 2, 12), ((182, 220), (182, 280), 2, 12), ((118, 240), (118, 290), 2, 12)])
    t.add(spring((256, 110), (256, 356), 8, 2.0, 15, 18), dict(kind='rubber', rgb=[.32, .03, .015]), 'p:band'); t.add(lathe((256, 92), (256, 112), [(0, 9), (.1, 12), (.9, 12), (1, 9)], 18), WHITE, 'cap'); t.add(lathe((256, 354), (256, 370), [(0, 9), (.1, 12), (.9, 12), (1, 9)], 18), WHITE, 'cap')
    t.add(rod((256, 40), (256, 94), 3.4, 18), STEEL, 'fix'); t.add(plate(soften(bar((176, 38), (336, 38), 8), 0, 0), 16, 24, 3), WHITE, 'p:prop'); t.add(lathe((256, 24), (256, 48), [(0, 3), (.3, 9), (.5, 11), (1, 11)], 22), STEEL, 'cap')
    for x in (362, 150): t.screws((x, 258), r=9)
    t.info.update(hub=[256, 38]); t.save()

# ------------------------------------------------------------------ the case: a clear bezel that holds the clips (drawn at 4 px per unit)
def case():
    t = Toy('case'); o = soften(box(8, 96, 504, 416), 22, 0); w = box(26, 114, 486, 372.75); w = w.buffer(-9).buffer(9, 48); P = o.difference(w)
    t.shell(P, [.60, .70, .84], wall=5.4, H=26, floor=6, ledge=1.6, ledge_h=12, pr=2, lip=2)
    t.screws((30, 394), (482, 394), r=7)
    for x in (222, 256, 290): t.add(plate(disc(x, 394, 6.2), 5, 15, 2.5), WHITE if x != 256 else dict(kind='gloss', rgb=[.72, .01, .03]), 'fix')
    t.add(rod((60, 394), (198, 394), 2.4, 14), STEEL, 'fix'); t.add(rod((314, 394), (452, 394), 2.4, 14), STEEL, 'fix')
    t.info.update(window=[26, 114, 486, 372.75]); t.save()

if __name__ == '__main__':
    for n in sys.argv[1:]: globals()[n]()
