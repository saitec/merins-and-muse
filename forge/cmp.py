import json,glob,numpy as np,cv2
K=8
for sj in sorted(glob.glob('out/*/scene.json')):
    d=sj[:-11]; S=json.load(open(sj)); r=[]
    if d.endswith('case'): continue
    for n in ['body','cap']+list(S['boxes']):
        im=np.zeros((512*K,512*K),np.uint8); hit=0
        for o in S['objects']:
            l=o['layer']
            if (n=='body' and l.startswith('p:') ) or (n=='cap' and l!='cap') or (n not in('body','cap') and l!='p:'+n) or l=='glow': continue
            hit=1; z=np.load(f"{d}/{o['mesh']}")
            for t in np.round(z['v'][:,:2][z['t']]*K*16).astype(np.int32): cv2.fillConvexPoly(im,t,255,cv2.LINE_8,4)
        if not hit: continue
        a=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)>127
        f=d+('/m_body.png' if n=='body' else '/m_cap.png' if n=='cap' else f'/m_p_{n}.png'); q=cv2.imread(f,-1)
        b=q[...,3]>30000; r.append(f'{n}:{a.sum()}/{b.sum()}'+('' if abs(int(a.sum())-int(b.sum()))<max(40,.02*a.sum()) else ' <<<'))
    print(d[4:],' '.join(r),flush=True)
