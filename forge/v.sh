#!/bin/bash
# v.sh out.png raw.png... : sheet of raw renders
cd "$(dirname "$0")"; uv run -q --no-project --with numpy,opencv-python-headless python - "$@" <<'P'
import sys,cv2,numpy as np
from view import load
T=[]
for f in sys.argv[2:]:
    dark='/d_' in f
    s,_=load(f, np.array([1.,1.,1.])*.55 if dark else None); T.append(cv2.resize(np.clip(s,0,1),(1024,1024),interpolation=cv2.INTER_AREA))
n=len(T);c=min(n,2 if n<=4 else 3);r=-(-n//c);S=np.ones((r*1024,c*1024,3),np.float32)
for i,t in enumerate(T): S[(i//c)*1024:(i//c+1)*1024,(i%c)*1024:(i%c+1)*1024]=t
k=2048/max(S.shape[:2]); S=cv2.resize(S,None,fx=min(1,k),fy=min(1,k),interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[1],(S*255)[...,::-1].astype(np.uint8))
P
