# v160: sezioni dello Studio a griglia, una sola voce accesa, contatore compatto e pannello che si chiude cambiando sezione
from playwright.sync_api import sync_playwright
import datetime
OGGI=datetime.datetime.utcnow().strftime("%Y-%m-%d")
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_uso',JSON.stringify({g:'"+OGGI+"',n:69,m:{'gemini-2.5-flash':60,'llama-3.3-70b-versatile':9},q:4,qa:Date.now(),qf:{Google:4}}));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Prova',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},device_scale_factor=2,service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(400)
    accese=lambda: ev("[...document.querySelectorAll('#studio-box .ass-sez .on, #studio-box .ass-prof .on')].map(x=>x.textContent.trim())")
    print("all'avvio:", accese())
    print("sezioni senza scorrimento:", ev("(()=>{const r=document.querySelector('.ass-sez');return r.scrollWidth<=r.clientWidth})()"))
    print("contatore nella ricerca:", ev("document.querySelector('.ass-cerca-st [data-ass-uso]').textContent.trim()"))
    pg.screenshot(path="/tmp/barra_acc.png")
    ev("document.querySelector('.ass-cerca-st [data-ass-uso]').click()"); pg.wait_for_timeout(300)
    print("pannello aperto:", ev("!!document.querySelector('.ass-usobox')"))
    pg.screenshot(path="/tmp/barra_uso.png")
    for sel in ["data-ass-bacheca","data-ass-calc","data-ass-inc","data-ass-age","data-ass-rub","data-ass-farsi","data-ass-prat","data-ass-acc"]:
        ev(f"document.querySelector('.ass-sez [{sel}]').click()"); pg.wait_for_timeout(250)
        print(sel, "->", accese(), "| pannello:", ev("!!document.querySelector('.ass-usobox')"))
    ev("document.querySelector('.ass-sez [data-ass-prat]').click()"); pg.wait_for_timeout(250)
    ev("document.querySelector('[data-ass-fig=valutatore]').click()"); pg.wait_for_timeout(400)
    print("Valutatore:", accese(), ev("(()=>{const e=document.querySelector('.ass-prof .chip.on'),r=e.parentElement.getBoundingClientRect(),c=e.getBoundingClientRect();return Math.round((c.left+c.width/2)-(r.left+r.width/2))+' px dal centro'})()"))
    pg.screenshot(path="/tmp/barra_prat.png")
    ev("document.querySelector('.ass-sez [data-ass-calc]').click()"); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/barra_calc.png")
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
