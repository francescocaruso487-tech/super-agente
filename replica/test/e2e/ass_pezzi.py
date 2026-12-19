# v431: pezzi staccati da assistenti.js (ass-modelli.js…): l'Assistente si apre, la pratica mostra computo, analisi, offerte, SAL senza errori. Server: cd docs && python3 -m http.server 8881
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'Rossi – Bagno',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:0,ult:'',obiettivo:{t:'CILA per il bagno di Rossi',da:'u',d:1},compiti:[{cr:1,t:'Chiedere a Rossi la visura catastale',d:'',ok:true},{cr:2,t:'Presentare la CILA via Roma 12 al Comune',d:'',ok:false}]}]));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8881/"); pg.wait_for_timeout(2000)
    ok(pg.evaluate("typeof window.AssModelli === 'function'"), "il pezzo ass-modelli.js è caricato")
    pg.evaluate("window.vaiTab('studio'); window.apriPraticaStudio('p1','modelli')"); pg.wait_for_timeout(600)
    ok(pg.locator(".ass-ptabs").count() == 1, "la pratica si apre con le sue schede")
    pg.evaluate("document.querySelector('[data-ass-mod=\"computo\"]') && document.querySelector('[data-ass-mod=\"computo\"]').click()"); pg.wait_for_timeout(400)
    cs = pg.eval_on_selector_all("[data-ctab]", "e=>e.map(x=>x.dataset.ctab)")
    ok(len(cs) >= 3, f"schede del computo: {cs}")
    for k in cs:
        pg.evaluate("k=>document.querySelector('[data-ctab=\"'+k+'\"]').click()", k); pg.wait_for_timeout(250)
        ok(pg.evaluate("k=>document.querySelector('[data-ctab=\"'+k+'\"]').classList.contains('on')", k), f"scheda «{k}» si apre")
    ok(not errs, f"nessun errore nella pagina: {errs[:2]}")
    b.close()
print("KO:", KO); sys.exit(1 if KO else 0)
