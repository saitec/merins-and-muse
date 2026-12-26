"""Exact part mask straight from the mesh (the camera is orthographic, straight down)."""
import sys, json, numpy as np, cv2
d, names = sys.argv[1], sys.argv[2].split(','); S = json.load(open(d + '/scene.json')); K = 8
for n in names:
    im = np.zeros((512 * K, 512 * K), np.uint8)
    for o in S['objects']:
        if o['layer'] != 'p:' + n: continue
        z = np.load(f"{d}/{o['mesh']}"); V, F = z['v'][:, :2], z['t']
        for t in np.round(V[F] * K * 16).astype(np.int32): cv2.fillConvexPoly(im, t, 255, cv2.LINE_8, 4)
    a = cv2.resize(im, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.uint16) * 257
    cv2.imwrite(f'{d}/m_p_{n}.png', np.dstack([a, a, a, a])); print(n, (a > 30000).sum())
