"""End-to-end V7 tests with synthetic pages only. No Notion or GitHub credentials."""
import os, json, pathlib, threading, functools, http.server, shutil, time
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parents[1]
(R/'previews').mkdir(exist_ok=True)
ids=json.loads((R/'tests/ids.json').read_text()); html=(R/'build/index.html').read_text()
report={'checks':[], 'errors':[], 'storage_mode':None, 'metrics':{}}; pages=[]
def check(name, value):
    report['checks'].append({'name':name,'passed':bool(value)})
    print(('PASS ' if value else 'FAIL ')+name,flush=True)
    assert value,name
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(R/'build'))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/index.html'
with sync_playwright() as pw:
    options={'headless':True,'args':['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']}
    if os.environ.get('CHROMIUM_PATH'):options['executable_path']=os.environ['CHROMIUM_PATH']
    elif shutil.which('chromium'):options['executable_path']=shutil.which('chromium')
    browser=pw.chromium.launch(**options)
    def pause_others(except_page=None):
        # Avoid benchmarking several software-rendered WebGL tabs at the same time.
        for other in pages:
            if other is except_page or other.is_closed():continue
            other.evaluate("if(window.__RESEAU_TEST__ && !window.__RESEAU_TEST__.status().paused)document.querySelector('#motionBtn').click()")
    def new_page(storage=None,mobile=False,reduced=False):
        pause_others()
        page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1512,'height':945},reduced_motion='reduce' if reduced else 'no-preference',is_mobile=mobile,has_touch=mobile)
        pages.append(page);page.on('pageerror',lambda e:report['errors'].append(str(e)))
        if not str(report['storage_mode']).startswith('simulated'):
            try:
                page.goto(url,timeout=30000,wait_until='domcontentloaded')
                report['storage_mode']='real localhost origin'
                if storage is not None:
                    page.evaluate('(s)=>{localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v)}',storage);page.reload(wait_until='domcontentloaded')
                return page
            except Exception as e:
                if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(e):raise
                report['storage_mode']='simulated (local navigation blocked by environment)'
                page.close();page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1512,'height':945},reduced_motion='reduce' if reduced else 'no-preference',is_mobile=mobile,has_touch=mobile);pages.append(page);page.on('pageerror',lambda e:report['errors'].append(str(e)))
        page.evaluate("""(s)=>{window.__testStorage={...s};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>window.__testStorage[k]??null,setItem:(k,v)=>window.__testStorage[k]=String(v),removeItem:k=>delete window.__testStorage[k],clear:()=>window.__testStorage={}}});}""",storage or {})
        page.set_content(html,wait_until='load');return page
    st=lambda p:p.evaluate('window.__RESEAU_TEST__.status()')
    v7=lambda p:p.evaluate('window.__RESEAU_V7__.status()')
    def speed(p,n):p.locator('#speedRange').evaluate('(e,n)=>{e.value=n;e.dispatchEvent(new Event("input",{bubbles:true}))}',n)
    def click_node(p,key):p.locator('[data-node-id="'+ids[key]+'"]').evaluate('(e)=>e.click()')
    def wait_arrival(p):p.wait_for_function('window.__RESEAU_TEST__.status().flight===null',timeout=15000)
    try:
        p=new_page();p.wait_for_function('!!window.__RESEAU_V7__',timeout=5000);p.wait_for_timeout(350)
        intro1=p.locator('#introHeading').inner_text();p.wait_for_timeout(1100)
        check('Typewriter progresses to Bonjour Louka',len(p.locator('#introHeading').inner_text())>len(intro1))
        check('Application boots without out-of-scope errors',not report['errors'])
        check('Every synthetic Notion page is retained',len(p.evaluate('window.__RESEAU_TEST__.snapshot().pages'))==21)
        box=p.locator('[data-node-id="'+ids['root']+'"]').bounding_box();check('Invisible hit area at least 44 pixels',box['width']>=44 and box['height']>=44)
        t=st(p)['time'];p.wait_for_timeout(300);check('Scene really animates',st(p)['time']>t)
        p.locator('#universe').focus();p.keyboard.press('Space');check('Space pauses exactly once',st(p)['paused']);t=st(p)['time'];p.wait_for_timeout(350);check('Simulation is frozen during pause',st(p)['time']==t);p.keyboard.press('Space');check('Space resumes exactly once',not st(p)['paused'])
        speed(p,3);click_node(p,'archive1');wait_arrival(p);before=st(p)['selected'];p.locator('#universe').focus();p.keyboard.press('ArrowRight')
        check('Right selects next weekly archive',v7(p)['cursor']==ids['archive2'])
        check('Selection alone does not open a different page',st(p)['selected']==before)
        p.keyboard.press('Enter');wait_arrival(p);check('Enter opens selected sibling',st(p)['selected']==ids['archive2'])
        p.keyboard.press('ArrowLeft');check('Left selects previous archive',v7(p)['cursor']==ids['archive1']);p.keyboard.press('ArrowUp');check('Up selects real parent',v7(p)['cursor']==ids['archives']);p.keyboard.press('ArrowDown');check('Down selects first real child',v7(p)['cursor']==ids['archive1'])
        p.keyboard.press('Escape');check('Escape closes reader',not p.locator('#reader').is_visible())
        p.keyboard.press('Control+k');p.locator('#searchInput').fill('FX');cursor=v7(p)['cursor'];p.keyboard.press('ArrowLeft');check('Text input arrows do not navigate graph',v7(p)['cursor']==cursor);p.keyboard.press('Escape')
        p.locator('[data-shape="solar"]').click();p.wait_for_timeout(300);s=v7(p)
        check('Solar mode is selectable',st(p)['shape']=='solar')
        check('Solar contains Roadmap but excludes Macro Desk',ids['root'] in s['visible'] and ids['macro'] not in s['visible'] and ids['archive1'] not in s['visible'])
        check('Roadmap is exactly at the solar origin',next(n['position'] for n in s['solar'] if n['id']==ids['root'])==[0,0,0])
        a=next(n['position'] for n in s['solar'] if n['id']==ids['finance'])
        p.wait_for_function("([id,a])=>{const p=window.__RESEAU_V7__.status().solar.find(n=>n.id===id)?.position;return p&&p.some((x,i)=>Math.abs(x-a[i])>1e-6)}",arg=[ids['finance'],a],timeout=8000)
        check('Planets really move along their orbits',True)
        p.screenshot(path=str(R/'previews/v7-solar-desktop.png'))
        click_node(p,'finance');wait_arrival(p);p.locator('#focusV7').click();s=v7(p);check('Focus isolates selected subtree',set(s['visible'])=={ids['finance'],ids['desks'],ids['fx'],ids['rates']})
        p.locator('#focusV7').click();check('Focus can be exited',v7(p)['focus'] is None)
        p.locator('#closeReader').click();p.locator('#immersionV7').click();check('Immersion hides navigation but retains exit',not p.locator('#sidebar').is_visible() and p.locator('#exitImmersion').is_visible());p.keyboard.press('Escape');check('Escape restores interface',p.locator('#sidebar').is_visible())
        p.locator('.nav-link[data-view="library"]').click();check('Library remains complete in solar mode',p.locator('.page-card').count()==21)
        p.locator('[data-page="'+ids['macro']+'"]').click();check('Opening outside Roadmap exits solar safely',st(p)['shape']=='blackhole')
        p.locator('.nav-link[data-view="network"]').click();speed(p,.25);click_node(p,'fx');p.wait_for_timeout(400);slow=st(p)['flight']['elapsed'];click_node(p,'root');speed(p,3);click_node(p,'rates');p.wait_for_timeout(400);fast=st(p)['flight'];check('Speed changes real travel progression',fast is None or fast['elapsed']>slow*3);wait_arrival(p)
        click_node(p,'fx');click_node(p,'rates');wait_arrival(p);check('Rapid clicks keep the last destination',st(p)['selected']==ids['rates'])
        p.locator('#starPage').click();check('Favorites still work',ids['rates'] in p.evaluate('window.__RESEAU_TEST__.snapshot().favorites'))
        p.locator('#closeReader').click();p.locator('#customBtn').click();p.locator('#glowRange').evaluate('(e)=>{e.value=130;e.dispatchEvent(new Event("input"))}');p.locator('#densityRange').evaluate('(e)=>{e.value=100;e.dispatchEvent(new Event("input"))}');p.locator('#qualitySelect').select_option('balanced');p.locator('[data-palette="ember"]').click();p.locator('#showLinks').check();p.locator('#autoRotate').check();p.locator('#reduceMotion').uncheck();speed(p,1.75);p.keyboard.press('Escape');p.locator('[data-shape="solar"]').click()
        saved=p.evaluate("Object.fromEntries(['le-reseau.preferences.v1','le-reseau.notion.v2.favorites'].map(k=>[k,localStorage.getItem(k)]).filter(x=>x[1]))")
        q=new_page(saved);q.wait_for_timeout(250);s=v7(q)['settings'];check('All chosen settings survive fresh page load',s['shape']=='solar' and s['glow']==1.3 and s['density']==1 and s['quality']=='balanced' and s['palette']=='ember' and s['speed']==1.75 and s['links'] and s['autoRotate'] and not s['reduced'])
        old={'le-reseau.v6.settings':json.dumps({'shape':'galaxy','palette':'ocean','glow':1.3,'density':1,'quality':'fluid','links':True,'autoRotate':False,'reduced':False})};r=new_page(old);r.wait_for_timeout(150);check('V6 preferences migrate without resetting them',v7(r)['settings']['shape']=='galaxy' and v7(r)['settings']['glow']==1.3 and not v7(r)['settings']['autoRotate'])
        red=new_page(reduced=True);speed(red,3);click_node(red,'fx');check('Reduced motion opens without cinematic flight',st(red)['flight'] is None and st(red)['selected']==ids['fx'])
        mobile=new_page(mobile=True);mobile.wait_for_timeout(300);mobile.locator('[data-shape="solar"]').click();mobile.screenshot(path=str(R/'previews/v7-solar-mobile.png'));check('Mobile controls and solar mode work',st(mobile)['shape']=='solar' and mobile.locator('#focusV7').is_visible());check('Mobile has no horizontal page overflow',mobile.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        mobile.locator('#immersionV7').click();mobile.locator('#exitImmersion').click();check('Mobile immersion can always be exited',not v7(mobile)['settings']['immersive'])
        pause_others(q)
        if st(q)['paused']:q.locator('#motionBtn').click()
        for shape in ['blackhole','galaxy','brain','orbit','solar']:
            q.locator('[data-shape="'+shape+'"]').click();q.wait_for_timeout(120);check('Mode '+shape+' remains operational',st(q)['shape']==shape)
        q.locator('[data-shape="galaxy"]').click();q.wait_for_timeout(800)
        s8=lambda p:p.evaluate('window.__RESEAU_V8__.status()')
        check('V8 starts, colored clusters and cache are present',s8(q)['version']=='8.0' and s8(q)['groups']>=3 and s8(q)['clouds']>=3)
        check('Shader has no compilation error when GPU is available',not s8(q)['gpuError'] or 'indisponible' in s8(q)['gpuError'] or 'Canvas demandé' in s8(q)['gpuError'])
        check('All cluster world positions are finite',q.evaluate('window.__RESEAU_V8__.status().positions.every(n=>n.position.every(Number.isFinite))'))
        q.wait_for_function("()=>[...document.querySelectorAll('.node.v8-hub')].every(n=>n.style.visibility==='visible')",timeout=8000)
        check('All six hub targets are visible in Galaxy overview',q.locator('.node.v8-hub').count()==6 and q.evaluate("[...document.querySelectorAll('.node.v8-hub')].every(n=>n.style.visibility==='visible')"))
        q.screenshot(path=str(R/'previews/v8-galaxy-desktop.png'))
        q.locator('[data-shape="solar"]').click();q.wait_for_timeout(1300)
        check('Sun and planets have cached procedural sphere textures',s8(q)['planetTextures']>=3 and s8(q)['planetDiscs']>=3)
        q.screenshot(path=str(R/'previews/v8-solar-desktop.png'))
        q.locator('[data-shape="blackhole"]').click();q.wait_for_timeout(800);q.screenshot(path=str(R/'previews/v8-blackhole-desktop.png'))
        report['v8_metrics']={k:v for k,v in s8(q).items() if k in ['groups','particles','clouds','planetTextures','gpu','gpuError','renderMs','frameMs','budget']}
        report['metrics']={'desktop':v7(p),'mobile':v7(mobile),'renderer':st(p)['renderer']}
        for name in ['desktop','mobile']:
            report['metrics'][name]={k:v for k,v in report['metrics'][name].items() if k in ['gpu','gpuError','renderMs','frameMs','budget']}
        if report['storage_mode']=='real localhost origin':
            pause_others()
            live=browser.new_page(viewport={'width':1512,'height':945});live.on('pageerror',lambda e:report['errors'].append(str(e)))
            live.on('dialog',lambda dialog:dialog.accept('SYNTHETIC-only-browser-test-2026'))
            live.goto(url.replace('index.html','live.html'))
            live.wait_for_function('window.__RESEAU_TEST__?.snapshot().pages.length===21',timeout=15000)
            check('Real WebCrypto unlock hydrates graph from empty bootstrap',st(live)['notionConnected'])
            live.locator('[data-shape=solar]').click();check('Solar also works after asynchronous encrypted hydration',v7(live)['root']==ids['root'] and ids['macro'] not in v7(live)['visible'])
            report['metrics']['gpu_live']=v7(live)['gpu'];report['metrics']['gpu_live_error']=v7(live)['gpuError'];live.close()
        check('No JavaScript error through all interactions',not report['errors'])
    finally:
        (R/'tests/browser-report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));browser.close();server.shutdown()
print(json.dumps({'passed':sum(c['passed'] for c in report['checks']),'storage':report['storage_mode'],'metrics':report['metrics']},ensure_ascii=False))
