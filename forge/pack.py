"""pack.py <toy...> : renders -> one sheet per toy (site/public/machines/<toy>.webp and <toy>.s.webp) plus src/machines/sheets.json"""
import sys, os, json, cv2, numpy as np
from scipy import ndimage as nd
from PIL import Image
SITE = '../site'; OUT = SITE + '/public/machines'; os.makedirs(OUT, exist_ok=True); os.makedirs(SITE + '/src/machines', exist_ok=True)
W = np.array([.956, .947, .965], np.float32)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - .055)
raw = lambda p: cv2.imread(p, -1)[..., :3][..., ::-1].astype(np.float32) / 65535
def paper_of(a): return np.median(np.concatenate([a[:40, :40].reshape(-1, 3), a[-40:, :40].reshape(-1, 3), a[:40, -40:].reshape(-1, 3), a[-40:, -40:].reshape(-1, 3)]), 0)
def mask(p): return cv2.imread(p, -1)[..., 3].astype(np.float32) / 65535
def bleed(rgb, m):
    """carry the plastic's own colour out past its edge, so no paper white rides along in dark mode"""
    good = nd.binary_erosion(m > .985, iterations=1); good = good if good.any() else m > .5
    i = nd.distance_transform_edt(~good, return_distances=False, return_indices=True); out = rgb[i[0], i[1]]
    b = cv2.GaussianBlur(out, (0, 0), 1.2); return np.where(good[..., None], rgb, np.where((m > .02)[..., None], out, b))
def crop(rgb, m, pad=6):
    ys, xs = np.where(m > .004); x0, y0, x1, y1 = max(0, xs.min() - pad), max(0, ys.min() - pad), min(m.shape[1], xs.max() + 1 + pad), min(m.shape[0], ys.max() + 1 + pad)
    x0 -= x0 % 2; y0 -= y0 % 2; x1 += x1 % 2; y1 += y1 % 2
    return np.dstack([bleed(rgb, m)[y0:y1, x0:x1], m[y0:y1, x0:x1]]), (x0, y0, x1, y1)
def shelves(items, W):
    order = sorted(items, key=lambda k: -items[k][0].shape[0]); x = y = h = 0; pos = {}
    for k in order:
        a = items[k][0]; H, w = a.shape[:2]
        if x + w > W: x = 0; y += h + 8; h = 0
        pos[k] = (x, y); x += w + 8; h = max(h, H)
    return pos, y + h
def full_box(S):
    b = [S['bounds']] + [v for k, v in S['boxes'].items() if not k.endswith('_') and k not in S.get('quiet', [])]
    return [max(0, min(q[0] for q in b)), max(0, min(q[1] for q in b)), min(512, max(q[2] for q in b)), min(512, max(q[3] for q in b))]
ROAD = SITE + '/src/machines/road.json'
def still(rgb, a, sh, path, N=480, q=84):
    """rgb, a: 512 cell; sh: 640 span. light page look, written as straight alpha"""
    sh = cv2.resize(sh, (N, N), interpolation=cv2.INTER_CUBIC); mn = sh.min(-1, keepdims=True); sa = np.clip(1 - mn, 0, 1); sp = (sh - mn) * np.array([250, 249, 251]) / 255
    can = np.zeros((640, 640, 4), np.float32); can[64:576, 64:576] = cv2.resize(np.dstack([rgb * a[..., None], a]).astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA)
    can = cv2.resize(can, (N, N), interpolation=cv2.INTER_AREA); P = can[..., :3] + sp * (1 - can[..., 3:]); al = can[..., 3:] + sa * (1 - can[..., 3:]); P = P / np.maximum(al, 1e-4)
    Image.fromarray((np.clip(np.dstack([P, al]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(path, quality=q, method=6)
def cursors():
    R = 'cursors/'; im = lambda n: cv2.imread(R + n)[..., ::-1].astype(np.float32) / 255; B, M, Sh = im('still.webp'), cv2.resize(im('mask.webp'), (1536, 1024), interpolation=cv2.INTER_AREA)[..., 0], np.clip(im('shadow.webp') * 1.06, 0, 1)
    B = cv2.resize(B, (1536, 1024), interpolation=cv2.INTER_AREA); yy, xx = np.mgrid[0:512, 0:512]; fd = np.clip(np.minimum.reduce([xx, yy, 512 - xx, 512 - yy]) / 54, 0, 1); fd = (fd * fd * (3 - 2 * fd))[..., None]
    for i, n in enumerate('arrow hand caret lens move hourglass'.split()):
        c = np.s_[i // 3 * 512:i // 3 * 512 + 512, i % 3 * 512:i % 3 * 512 + 512]; sh = np.ones((640, 640, 3), np.float32); sh[64:576, 64:576] = Sh[c] ** fd; still(B[c], M[c], sh, f'{OUT}/{n}.still.webp')
def case():
    d = 'out/case'; b = raw(d + '/l_body.png'); body = np.clip(srgb(b / paper_of(b) * W), 0, 1); m = mask(d + '/m_body.png'); s = raw(d + '/l_shadow.png'); s = np.clip(srgb(np.clip(s / paper_of(s), 0, 1)), 0, 1)
    N = 2560; sh = cv2.resize(s, (N, N), interpolation=cv2.INTER_CUBIC); mn = sh.min(-1, keepdims=True); sa = np.clip(1 - mn, 0, 1); sp = (sh - mn) * np.array([250, 249, 251]) / 255
    can = np.zeros((N, N, 4), np.float32); can[256:2304, 256:2304] = np.dstack([bleed(body, m) * m[..., None], m]); P = can[..., :3] + sp * (1 - can[..., 3:]); al = can[..., 3:] + sa * (1 - can[..., 3:]); P = P / np.maximum(al, 1e-4)
    A = np.dstack([P, al]); x0, y0, x1, y1 = [round((v + 64) * 4) for v in (-20, 68, 532, 460)]; A = A[y0:y1, x0:x1]
    # nothing may fall on the screen itself
    wx0, wy0, wx1, wy1 = [round((v + 64) * 4) for v in json.load(open(d + '/scene.json'))['window']]; w = np.zeros(A.shape[:2], np.uint8); cv2.rectangle(w, (wx0 - x0 + 38, wy0 - y0 + 38), (wx1 - x0 - 38, wy1 - y0 - 38), 255, 76); cv2.rectangle(w, (wx0 - x0 + 38, wy0 - y0 + 38), (wx1 - x0 - 38, wy1 - y0 - 38), 255, -1)
    A[..., 3] = np.where((w > 0) & (can[y0:y1, x0:x1, 3] < .5), A[..., 3] * .35, A[..., 3]); A = cv2.resize(A, (1656, round(1656 * A.shape[0] / A.shape[1])), interpolation=cv2.INTER_AREA)
    Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(OUT + '/case.webp', quality=88, method=6); print('case', A.shape, os.path.getsize(OUT + '/case.webp') // 1024)
if 'cursors' in sys.argv: cursors(); sys.argv.remove('cursors')
if 'case' in sys.argv: case(); sys.argv.remove('case')
def ground(m):
    """The originals also stand in plain shade, not only in coloured light: one tight, one long."""
    c = np.zeros((640, 640), np.float32); c[64:576, 64:576] = cv2.resize(m.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA); o = np.ones_like(c)
    for dx, dy, sg, k in ((6, 8, 5, .13), (18, 23, 13, .20)): o *= 1 - k * cv2.GaussianBlur(cv2.warpAffine(c, np.float32([[1, 0, dx], [0, 1, dy]]), (640, 640)), (0, 0), sg)
    o = cv2.resize(o, (320, 320), interpolation=cv2.INTER_AREA)[..., None]; return o ** np.array([1.04, 1.02, .92], np.float32)
def inner(c, m):
    """The top-left wall shades the floor of the case."""
    q = m.shape[0] / 512; w = cv2.warpAffine(m.astype(np.float32), np.float32([[1, 0, 11 * q], [0, 1, 14 * q]]), m.shape[::-1]); w = cv2.GaussianBlur(w, (0, 0), 8 * q)
    e = np.clip((cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / q - 9) / 9, 0, 1); return c * (1 - .30 * (1 - w) * e)[..., None] ** np.array([.8, 1.15, 1.05], np.float32)
man = {}
for t in sys.argv[1:]:
    d = f'out/{t}'; S = json.load(open(d + '/scene.json')); b = raw(d + '/l_body.png'); pa = paper_of(b); K = b.shape[0] / 512; f = lambda a: np.clip(srgb(a / pa * W), 0, 1)
    items = {}; body = inner(f(b), mask(d + '/m_body.png'))
    items['body'] = crop(body, mask(d + '/m_body.png'))
    if os.path.exists(d + '/m_cap.png'): items['cap'] = crop(body, mask(d + '/m_cap.png'))
    for n in S['boxes']: items[n] = crop(f(raw(d + f'/l_p_{n}.png')), mask(d + f'/m_p_{n}.png'))
    shadows = {}
    for n in [''] + ['_' + k for k in S.get('solo', [])]:
        p = d + f'/l_shadow{n}.png'
        if not os.path.exists(p): continue
        s = raw(p); s = cv2.GaussianBlur(srgb(np.clip(s / paper_of(s), 0, 1)), (0, 0), .7); s = cv2.resize(s, (320, 320), interpolation=cv2.INTER_AREA)
        parts = [n[1:]] if n else [''] + [k for k in S['boxes'] if not k.endswith('_') and k not in S.get('solo', []) + S.get('quiet', [])]
        s = s * ground(np.maximum.reduce([mask(d + (f'/m_p_{k}.png' if k else '/m_body.png')) for k in parts]))
        shadows['shadow' + n] = np.clip(s, 0, 1); items['shadow' + n] = (np.dstack([shadows['shadow' + n], np.ones((320, 320), np.float32)]), None)
    best = min(((shelves(items, w), w) for w in range(1024 if K == 2 else 2048, 2049, 64)), key=lambda q: (q[0][1] * q[1], q[1])); (pos, H), WW = best; H += H % 2
    A = np.zeros((H, WW, 4), np.float32)
    for k, (a, _) in items.items(): x, y = pos[k]; A[y:y + a.shape[0], x:x + a.shape[1]] = a
    # keep the lossy coder from smearing neighbours: fill the gaps with the nearest colour
    e = A[..., 3] == 0; e &= A[..., :3].sum(-1) == 0
    if e.any(): i = nd.distance_transform_edt(e, return_distances=False, return_indices=True); A[..., :3] = A[..., :3][i[0], i[1]]
    im = Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'); im.save(f'{OUT}/{t}.webp', quality=90, method=6, exact=True, alpha_quality=95)
    sm = cv2.resize(A, (WW // 2, H // 2), interpolation=cv2.INTER_AREA); Image.fromarray((np.clip(sm, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{OUT}/{t}.s.webp', quality=88, method=6, exact=True, alpha_quality=92)
    # sprite: [sheet x, sheet y, w, h, photo x, photo y] in photo px
    man[t] = dict(size=[WW / K, H / K], sprites={k: [round(v, 2) for v in (pos[k][0] / K, pos[k][1] / K, items[k][0].shape[1] / K, items[k][0].shape[0] / K, *((items[k][1][0] / K, items[k][1][1] / K) if items[k][1] else (-64, -64)))] for k in items}, bounds=full_box(S), solo=S.get('solo', []))
    # a still for the first paint, and for browsers without WebGL2: the toy at rest with its own coloured shadow
    rgb, a = body.copy(), mask(d + '/m_body.png')
    for n in list(S['boxes']):
        if n.endswith('_') or n in S.get('quiet', []) or n.startswith('led'): continue
        q, m = f(raw(d + f'/l_p_{n}.png')), mask(d + f'/m_p_{n}.png')[..., None]; rgb = rgb * (1 - m) + q * m; a = np.maximum(a, m[..., 0])
    if 'cap' in items: m = mask(d + '/m_cap.png')[..., None]; rgb = rgb * (1 - m) + body * m
    sh = np.ones((320, 320, 3), np.float32)
    for k, s in shadows.items():
        if not k.endswith('_'): sh = sh * s
    yy, xx = np.mgrid[0:320, 0:320] * 2 - 64.; fd = np.minimum.reduce([xx + 64, yy + 64, 576 - xx, 576 - yy]) / 54; fd = np.clip(fd, 0, 1); fd = (fd * fd * (3 - 2 * fd))[..., None]; sh = np.clip(sh * 1.02, 0, 1) ** fd
    if t == 'meta':
        road = np.array(json.load(open(ROAD))).reshape(-1, 2)
        for i in range(3):
            x, y = road[int((.02 - i / 3) % 1 * len(road))]; T = np.float32([[1, 0, 2 * (x - 70 - 40 * i)], [0, 1, 2 * (y - 256)]]); q, m = f(raw(d + f'/l_p_ball{i+1}.png')), mask(d + f'/m_p_ball{i+1}.png')
            q = cv2.warpAffine(bleed(q, m), T, (1024, 1024)); m = cv2.warpAffine(m, T, (1024, 1024))[..., None]; rgb = rgb * (1 - m) + q * m
    still(rgb, a, sh, f'{OUT}/{t}.still.webp')
    print(t, WW, H, [os.path.getsize(f'{OUT}/{t}{x}.webp') // 1024 for x in ('', '.s', '.still')], 'KB', list(items))
dst = os.environ.get('MAN') or SITE + '/src/machines/sheets.json'
if os.path.exists(dst): man = {**json.load(open(dst)), **man}   # other machines keep their entries
json.dump(man, open(dst, 'w'), separators=(',', ':'))
