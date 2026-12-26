"""Uses the built page like a person: every control, dragging, keys, calm mode, no graphics, lost graphics, speed."""
import os,sys,tempfile
from playwright.sync_api import sync_playwright
CH=os.environ.get('CHROME')   # path to a Chrome; empty uses Playwright's own
G=['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']; U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:5191/'
bad=0
def ok(n,c,x=''):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=G); c=b.new_context(viewport=dict(width=1440,height=900),permissions=['clipboard-read','clipboard-write']); pg=c.new_page(); errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(U+'?probe'); pg.wait_for_timeout(1500)
    see=lambda s: (pg.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'})",s),pg.wait_for_timeout(500))
    ok('light by default',pg.evaluate("getComputedStyle(document.body).backgroundColor")=='rgb(250, 249, 251)')
    pg.click('header [data-machine=bulb]'); pg.wait_for_timeout(700); ok('bulb turns the lights off',pg.evaluate("getComputedStyle(document.body).backgroundColor")=='rgb(20, 19, 23)')
    pg.reload(); pg.wait_for_timeout(800); ok('dark is remembered',pg.evaluate("document.documentElement.dataset.lights")=='dark'); pg.click('header [data-machine=bulb]'); pg.wait_for_timeout(500)
    pg.click('header [data-machine=speaker]'); ok('sound toggles',pg.get_attribute('header [data-machine=speaker]','aria-label')=='Turn sound off'); pg.click('header [data-machine=speaker]')
    for m,to in [('meta','ai'),('puma','puma'),('f1','loop'),('ey','ey'),('isro','isro'),('arrow','ai')]:
        pg.evaluate("scrollTo({top:0,behavior:'instant'})"); pg.wait_for_timeout(150); pg.click(f'#hello [data-machine={m}]'); pg.wait_for_timeout(2000); t=pg.evaluate(f"document.getElementById('{to}').getBoundingClientRect().top"); ok(f'hello {m} goes to {to}',abs(t-76)<4,round(t))
    see('#ai .hero-toy'); a=pg.inner_text('#ai figcaption'); pg.click('#ai .hero-toy'); pg.wait_for_timeout(700); ok('Meta shows the next clip',pg.inner_text('#ai figcaption')!=a,pg.inner_text('#ai figcaption'))
    see('#ai .case'); a=pg.inner_text('#ai figcaption'); pg.click('#ai .case-window'); pg.wait_for_timeout(900); ok('viewer shows the next clip',pg.inner_text('#ai figcaption')!=a); pg.click('#ai .case-window'); pg.wait_for_timeout(1500)
    ok('clip plays',pg.evaluate("(()=>{const v=document.querySelector('#ai .slide.in video')||document.querySelector('#ai .slide:last-of-type video');return v&&!v.paused&&v.currentTime>0})()"))
    see('#muse .hero-toy'); [pg.click('#muse .hero-toy') for _ in range(19)]; pg.wait_for_timeout(200); ok('hand rings all 19',pg.locator('#muse .names .on').count()==19); pg.click('#muse .hero-toy'); ok('and starts again',pg.locator('#muse .names .on').count()==1)
    see('#puma .campaigns'); names=[]
    for i in range(12): names.append(pg.locator('.campaigns [aria-pressed=true]').inner_text()); pg.evaluate("document.querySelector('#puma .case-window').click()"); pg.wait_for_timeout(60)
    ok('PUMA walks all four campaigns',list(dict.fromkeys(names))==['Suede Gully','one8','En Pointe','Propah Lady'],names)
    pg.click('text=En Pointe'); ok('campaign can be picked','52%' in pg.inner_text('#puma .words'))
    see('#years ol'); s=[]
    for _ in range(14): s.append(pg.locator('#years li[data-on=yes]').count()); pg.wait_for_timeout(600)
    ok('years follow the sand',max(s)==10 and min(s)<4,s)
    see('#hi form'); pg.fill('textarea','Hi Merin, a test.'); pg.fill('input[name=from]','Sam'); pg.evaluate("document.querySelector('form a').addEventListener('click',e=>{window.__o=e.currentTarget.href;e.preventDefault()})"); pg.click('form a'); pg.wait_for_timeout(300)
    ok('note copied, LinkedIn opened',pg.evaluate('navigator.clipboard.readText()')=='Hi Merin, a test.\n\nSam' and 'linkedin.com/in/merin' in pg.evaluate('__o'),pg.inner_text('form [role=status]'))
    see('.table'); r=pg.locator('.table [data-machine=puma]').bounding_box(); x,y=r['x']+r['width']/2,r['y']+r['height']/2
    pg.mouse.move(x,y); pg.mouse.down(); [ (pg.mouse.move(x+i*22,y+i*7),pg.wait_for_timeout(12)) for i in range(1,14)]; pg.mouse.up(); pg.wait_for_timeout(1600)
    T="[...document.querySelectorAll('.loose')].filter(e=>e.style.transform).length"; n=pg.evaluate(T); q=pg.locator('.table [data-machine=puma]').bounding_box(); ok('thrown, and it knocks others',n>=2 and q['x']-r['x']>120,(n,round(q['x']-r['x'])))
    pg.screenshot(path=tempfile.gettempdir()+'/thrown.jpg',type='jpeg'); pg.click('.table [data-machine=move]'); pg.wait_for_timeout(2500); ok('four arrows tidy up',pg.evaluate(T)==0,pg.evaluate(T))
    pg.reload(); pg.wait_for_timeout(800); pg.keyboard.press('Tab'); pg.keyboard.press('Tab'); pg.keyboard.press('Enter'); pg.wait_for_timeout(500); ok('works from the keyboard',pg.evaluate("document.documentElement.dataset.lights")=='dark'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    # speed: one long scroll
    pg.evaluate("workshop.stats={frames:0,painted:0,ms:0}"); d=pg.evaluate("""async()=>{const H=document.documentElement.scrollHeight-innerHeight,f=[];let l=performance.now(),t0=l;while(l-t0<9000){scrollTo({top:H*(l-t0)/9000,behavior:'instant'});await new Promise(requestAnimationFrame);const n=performance.now();f.push(n-l);l=n}f.sort((a,b)=>a-b);return [f.length,f[f.length>>1],f[Math.floor(f.length*.99)],f.at(-1),workshop.stats]}""")
    ok('scrolls smoothly',d[1]<18 and d[2]<34,[round(v,1) if isinstance(v,(int,float)) else v for v in d])
    # lost graphics
    see('#loop .paddock'); pg.wait_for_timeout(600); L="document.querySelectorAll('#loop .machine[data-live]').length"; a=pg.evaluate(L); pg.evaluate("window.__l=workshop.canvas.getContext('webgl2').getExtension('WEBGL_lose_context');__l.loseContext()"); pg.wait_for_timeout(500); m=pg.evaluate(L); pg.evaluate("__l.restoreContext()"); pg.wait_for_timeout(2500); ok('survives losing the graphics card',a==5 and m==0 and pg.evaluate(L)==5,(a,m,pg.evaluate(L)))
    ok('no page errors',not [e for e in errs if 'CONTEXT_LOST' not in e],errs[:3]); c.close()
    for w,h in [(320,640),(390,844),(768,1024),(1024,768),(1920,1080)]:
        c=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,has_touch=w<800,is_mobile=w<800); pg=c.new_page(); pg.goto(U+'?probe'); pg.wait_for_timeout(700); ok(f'no sideways scroll at {w}',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if w==390: pg.tap('header [data-machine=bulb]'); pg.wait_for_timeout(400); ok('tap works',pg.evaluate("document.documentElement.dataset.lights")=='dark')
        c.close()
    c=b.new_context(viewport=dict(width=1440,height=900),reduced_motion='reduce'); pg=c.new_page(); pg.goto(U+'?probe'); pg.wait_for_timeout(2500); s0=pg.evaluate("({...workshop.stats})"); pg.wait_for_timeout(1500); s1=pg.evaluate("workshop.stats"); ok('calm mode: nothing moves by itself',s1['painted']-s0['painted']==0,s1['painted']-s0['painted']); c.close(); b.close()
    b=p.chromium.launch(executable_path=CH,args=['--headless=new','--disable-gpu','--disable-3d-apis']); pg=b.new_page(viewport=dict(width=1440,height=900)); pg.goto(U+'?probe'); pg.wait_for_timeout(1500); ok('without WebGL the stills show',pg.evaluate("workshop.broken&&[...document.querySelectorAll('#hello .machine img')].every(i=>i.naturalWidth&&getComputedStyle(i).visibility=='visible')")); pg.click('header [data-machine=bulb]'); ok('and buttons still work',pg.evaluate("document.documentElement.dataset.lights")=='dark'); b.close()
print('failed:',bad)
