"""Records the built page being used, in real time, and saves screenshots. Usage: film.py <docs folder>"""
import sys,base64,os,subprocess,tempfile
from playwright.sync_api import sync_playwright
D=sys.argv[1]; U='http://localhost:5191/?probe'
CH=os.environ.get('CHROME')   # path to a Chrome; empty uses Playwright's own
G=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--force-color-profile=srgb']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=G)
    def page(dark,w=1280,h=800,**k):
        c=b.new_context(viewport=dict(width=w,height=h),**k); pg=c.new_page()
        if dark: pg.add_init_script("localStorage.setItem('lights','off')")
        pg.goto(U); pg.wait_for_timeout(1200); return c,pg
    def go(pg,s,off=70,ms=900):
        pg.evaluate("""async([s,o,ms])=>{const a=scrollY,b=document.querySelector(s).getBoundingClientRect().top+a-o,t0=performance.now();for(;;){const t=Math.min(1,(performance.now()-t0)/ms),e=t<.5?4*t*t*t:1-(-2*t+2)**3/2;scrollTo({top:a+(b-a)*e,behavior:'instant'});if(t==1)break;await new Promise(requestAnimationFrame)}}""",[s,off,ms])
    def film(name,dark,act):
        c,pg=page(dark); cd=c.new_cdp_session(pg); fr=[]
        def on(e): fr.append((e['metadata']['timestamp'],e['data'])); cd.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
        cd.on('Page.screencastFrame',on); cd.send('Page.startScreencast',{'format':'jpeg','quality':88,'maxWidth':1280,'maxHeight':800,'everyNthFrame':1})
        act(pg); cd.send('Page.stopScreencast'); T=f'{tempfile.gettempdir()}/film_{name}'; subprocess.run(['rm','-rf',T]); os.makedirs(T)
        with open(T+'/l.txt','w') as f:
            for i,(t,d) in enumerate(fr):
                open(f'{T}/{i:05}.jpg','wb').write(base64.b64decode(d)); f.write(f"file '{i:05}.jpg'\nduration {max(.001,(fr[i+1][0]-t) if i+1<len(fr) else .1):.4f}\n")
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-i',T+'/l.txt','-vf','fps=30,scale=1280:800','-c:v','libx264','-crf','24','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',f'{D}/film/{name}.mp4'],check=True)
        print(name,len(fr),'frames',round(fr[-1][0]-fr[0][0],1),'s',os.path.getsize(f'{D}/film/{name}.mp4')//1024,'KB',flush=True); c.close()
    def tour(pg):
        pg.wait_for_timeout(1800); pg.click('#hello [data-machine=arrow]'); pg.wait_for_timeout(1500)
        for s,m in [('#ai','.machine'),('#muse','.machine'),('#partner','.machine'),('#puma','.machine')]:
            go(pg,s); pg.wait_for_timeout(300); pg.evaluate("([s,m])=>document.querySelector(s+' '+m).click()",[s,m]); pg.wait_for_timeout(1900)
        go(pg,'#loop .paddock',90); [ (pg.evaluate("i=>document.querySelectorAll('#loop .machine')[i].click()",i),pg.wait_for_timeout(900)) for i in range(5)]
        for s in ['#ey','#isro','#years','#off']: go(pg,s); pg.evaluate("s=>document.querySelector(s+' .machine')?.click()",s); pg.wait_for_timeout(1900)
    def table(pg):
        go(pg,'.table',90,600); pg.wait_for_timeout(500)
        for k,(m,dx,dy) in enumerate([('puma',330,90),('meta',-280,160),('ferrari',420,60),('redbull',260,-160),('helmet',330,-120)]):
            r=pg.locator(f'.table [data-machine={m}]').bounding_box(); x,y=r['x']+r['width']/2,r['y']+r['height']/2; pg.mouse.move(x,y); pg.mouse.down(); [(pg.mouse.move(x+dx*i/12,y+dy*i/12),pg.wait_for_timeout(14)) for i in range(1,13)]; pg.mouse.up(); pg.wait_for_timeout(900)
        pg.evaluate("document.querySelector('.table [data-machine=move]').click()"); pg.wait_for_timeout(2400)
    film('tour-light',False,tour); film('tour-dark',True,tour); film('table',False,table)
    for th in ('light','dark'):
        c,pg=page(th=='dark',1440,900)
        for n,s in [('hello','#hello'),('ai','#ai'),('muse','#muse'),('partner','#partner'),('puma','#puma'),('salzburg','#loop'),('ey','#ey'),('isro','#isro'),('years','#years'),('offduty','#off'),('hi','#hi'),('table','.table')]:
            pg.evaluate("s=>scrollTo({top:document.querySelector(s).getBoundingClientRect().top+scrollY-70,behavior:'instant'})",s); pg.wait_for_timeout(1600); pg.screenshot(path=f'{D}/screens/{th}-{n}.jpg',type='jpeg',quality=86)
        c.close()
        c,pg=page(th=='dark',390,844,device_scale_factor=2,is_mobile=True,has_touch=True)
        for n,s in [('hello','#hello'),('salzburg','#loop'),('table','.table')]:
            pg.evaluate("s=>scrollTo({top:document.querySelector(s).getBoundingClientRect().top+scrollY-70,behavior:'instant'})",s); pg.wait_for_timeout(1500); pg.screenshot(path=f'{D}/screens/{th}-phone-{n}.jpg',type='jpeg',quality=84)
        c.close()
    b.close()
