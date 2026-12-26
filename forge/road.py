import json,numpy as np,shapely,cv2
from scipy.ndimage import gaussian_filter1d as g
from toys import *
P=soften(fit(logo('si_meta'),w=452,c=(256,256)),1.2,1.2)
rings=sorted([shapely.geometry.Polygon(r) for r in P.interiors],key=lambda q:q.centroid.x)
# the middle of the tube around each hole: halfway between the hole and the outside, found by growing the hole
def loop(h,side):
    C=np.array(h.buffer(18).exterior.segmentize(1.).coords)[:-1]
    inn=P.exterior
    # push each point to the middle between hole edge and outer edge
    out=[]
    for p in C:
        q=np.array(shapely.ops.nearest_points(h.exterior,Point(p))[0].coords[0]); d=(p-q)/np.linalg.norm(p-q)
        ray=LineString([q,q+d*90]).intersection(P.exterior); w=min([np.hypot(*(np.array(c)-q)) for gg in getattr(ray,'geoms',[ray]) for c in getattr(gg,'coords',[])] or [36]); w=min(w,44); out.append(q+d*w/2)
    return np.array(out)
L,R=loop(rings[0],0),loop(rings[1],1); cx=(rings[0].bounds[2]+rings[1].bounds[0])/2; print('hole gap',rings[0].bounds,rings[1].bounds,cx)
ang=lambda q,c:np.arctan2(q[:,1]-c[1],q[:,0]-c[0])
def arc(C,h,sign):
    # keep the part away from the crossing, ordered from its top end round to its bottom end
    c=np.array([h.centroid.x,h.centroid.y]); tip=np.array(max(h.exterior.coords,key=lambda p:sign*p[0])); keep=np.hypot(*(C-tip).T)>62; i=np.where(~keep)[0]
    C=np.roll(C,-((i[np.argmax(np.diff(np.r_[i,i[0]+len(C)]))]+1)),0); keep=np.hypot(*(C-tip).T)>62; C=C[keep]
    return C if C[0,1]<C[-1,1] else C[::-1]
a,b=arc(L,rings[0],1),arc(R,rings[1],-1)
def join(p,dp,q,dq,n=60):
    d=np.linalg.norm(q-p); u=np.linspace(0,1,n)[1:-1,None]; return p*(2*u**3-3*u**2+1)+dp*d*(u**3-2*u**2+u)+q*(3*u**2-2*u**3)+dq*d*(u**3-u**2)
un=lambda v:v/np.linalg.norm(v)
pth=np.vstack([a,join(a[-1],un(a[-1]-a[-6]),b[0],un(b[5]-b[0])),b,join(b[-1],un(b[-1]-b[-6]),a[0],un(a[5]-a[0]))])
s=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([pth,pth[:1]]),axis=0).T))]; u=np.linspace(0,s[-1],721)[:-1]; pp=np.vstack([pth,pth[:1]]); q=np.c_[np.interp(u,s,pp[:,0]),np.interp(u,s,pp[:,1])]
q=np.c_[g(q[:,0],5,mode='wrap'),g(q[:,1],5,mode='wrap')]
dist=[P.boundary.distance(Point(p)) if P.contains(Point(p)) else -1 for p in q]; print('closest to a wall',min(dist),'length',s[-1])
json.dump([round(v,1) for p in q[::3] for v in p],open('../site/src/machines/road.json','w'))
from view import load
im=(load('out/meta/l_body.png')[0].clip(0,1)*255)[...,::-1].astype(np.uint8).copy()
for i,p in enumerate(q): cv2.circle(im,tuple(int(v*2) for v in p),3,(0,0,255-i//4),-1)
cv2.imwrite('out/v.png',im)
