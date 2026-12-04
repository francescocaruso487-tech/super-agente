# le righe che scorrono (professionisti, calcolatori, sezioni) tengono al centro la voce scelta, non tornano all'inizio
from playwright.sync_api import sync_playwright
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Prova',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    centro=lambda sel: ev(f"(()=>{{const e=document.querySelector('{sel}');if(!e)return 'manca';let r=e.parentElement;while(r&&!(r.scrollWidth>r.clientWidth+2))r=r.parentElement;if(!r||r===document.body||r===document.documentElement)return 'riga che non scorre';const a=r.getBoundingClientRect(),c=e.getBoundingClientRect();return Math.round((c.left+c.width/2)-(a.left+a.width/2))+' px dal centro, riga spostata di '+Math.round(r.scrollLeft)}})()")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-ass-fig=costruttore]').click()"); pg.wait_for_timeout(400)
    print("professionista scelto (Costruttore):", centro(".ass-fig .chip.on"))
    ev("document.querySelector('[data-ass-fig=valutatore]').click()"); pg.wait_for_timeout(400)
    print("poi Valutatore:", centro(".ass-fig .chip.on"))
    ev("document.querySelector('[data-ass-calc]').click()"); pg.wait_for_timeout(400)
    ids=ev("[...document.querySelectorAll('[data-calc-ap]')].map(b=>b.dataset.calcAp)"); ultimo=ids[-3]
    ev(f"document.querySelector('[data-calc-ap=\"{ultimo}\"]').click()"); pg.wait_for_timeout(400)
    print("calcolatore in fondo alla riga:", centro("[data-calc-ap].on"))
    ev("vaiTab('novita')"); pg.wait_for_timeout(300)
    n=ev("[...document.querySelectorAll('.chips .chip, .nicchie .chip, .nicchie button')].filter(x=>x.offsetParent).length")
    ev("[...document.querySelectorAll('.chips .chip')].filter(x=>x.offsetParent).slice(-2)[0]?.click()"); pg.wait_for_timeout(400)
    print("sezione delle notizie:", n, centro(".chips .chip.on"))
    ev("vaiTab('studio')"); pg.wait_for_timeout(300); ev("document.querySelector('[data-ass-prat]').click()"); pg.wait_for_timeout(200); ev("document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(300); ev("document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-ptab=dati]').click()"); pg.wait_for_timeout(400); print("schede della pratica (Dati):", centro(".ass-ptabs .on"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
