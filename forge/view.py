import sys,numpy as np,cv2
def load(p,paper=None):
    a=cv2.imread(p,-1)[...,:3][...,::-1].astype(np.float32)/65535
    if paper is None: paper=np.median(np.concatenate([a[:40,:40].reshape(-1,3),a[-40:,:40].reshape(-1,3)]),0)
    a=a/paper*np.array([.956,.947,.965]); 
    # soft shoulder over paper white
    return np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,1)**(1/2.4)-.055),paper
if __name__=='__main__':
    s,p=load(sys.argv[1]);print('paper',p);cv2.imwrite(sys.argv[2],(np.clip(s,0,1)*255)[...,::-1].astype(np.uint8))
