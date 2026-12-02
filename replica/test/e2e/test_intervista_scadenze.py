import json
from playwright.sync_api import sync_playwright
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Edil Sud srl',tipo:'impresa'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'Cantiere via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[{fig:'geometra',t:'Consegnare POS al CSE',d:'2026-12-10',ok:false},{fig:'geometra',t:'Rinnovo DURC',d:'2026-11-20',ok:false},{fig:'geometra',t:'fatto',d:'2026-12-01',ok:true}]}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio(); document.querySelector('.ass-area [data-ass-apri]').click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-ptab=modelli]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-ass-mod=pos]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-ass-intervista]').click()"); pg.wait_for_timeout(300)
    last=lambda: pg.evaluate("[...document.querySelectorAll('.ass-a')].pop().innerText.slice(0,160)")
    print("Q1:",last())
    def rispondi(x):
        pg.fill("#ass-in",x); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(300)
    rispondi("Mario Bianchi"); print("Q2:",last()); rispondi("salta"); print("Q3:",last()); rispondi("basta domande"); print("fine:",last())
    print("pos:",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0].moduli.pos"))
    pg.evaluate("window.apriCalcoli(); window.aggiornaStudio()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-ass-rub]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ass-cli=c1]').click()"); pg.wait_for_timeout(300)
    print("scadenze:",pg.evaluate("[...document.querySelectorAll('.ass-docs')].map(e=>e.innerText).find(t=>t.includes('Scadenze'))"))
    with pg.expect_download() as d: pg.evaluate("document.querySelector('[data-ass-icscli]').click()")
    t=open(d.value.path()).read(); print("ics eventi:",t.count("BEGIN:VEVENT"), d.value.suggested_filename)
    print("errori:",errs); b.close()
