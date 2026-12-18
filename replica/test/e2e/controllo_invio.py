# v421: «🚦 Prima di segnarlo come inviato»: un documento con dati vuoti e senza revisione non passa in silenzio. Server: cd docs && python3 -m http.server 8992
import json
from playwright.sync_api import sync_playwright
ko = 0
def ok(c, t):
    global ko; print(("  ✓ " if c else "  ✗ ") + t); ko += (not c)
SEED = """if(!sessionStorage.x){sessionStorage.x=1;
['ass_auto','ass_coll','ass_voce','ass_scaletta'].forEach(k=>localStorage.setItem(k,'false'));localStorage.setItem('ass_ultimo_backup',String(Date.now()));localStorage.setItem('bib_auto','0');
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'CILA via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));
localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Prepara la relazione',d:1},{r:'a',fig:'geometra',d:2,az:'relazione',doc:'Relazione tecnica',t:'RELAZIONE TECNICA\\n## Premessa\\nIntervento per [nome committente] in via Roma.'}]));}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(SEED)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8992/index.html"); pg.wait_for_timeout(2000); ev = pg.evaluate
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(400)
    ev("document.querySelector('[data-ptab=doc]').click()"); pg.wait_for_timeout(400)
    n = ev("document.querySelectorAll('[data-docst]').length"); ok(n >= 1, f"nel Faldone c'è il documento con il menu dello stato ({n})")
    ev("const s=document.querySelector('[data-docst]'); s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(400)
    g = ev("(document.querySelector('.ass-gate')||{}).innerText||''")
    ok("Prima di segnarlo come inviato" in g, "compare il controllo prima dell'invio")
    ok("revisione" in g and "da completare" in g, "dice che manca la revisione e che ci sono dati da completare: " + g.replace("\n", " | ")[:160])
    st = ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc)[0].st||'bozza'"); ok(st == "bozza", "lo stato NON è cambiato in silenzio")
    ev("document.querySelector('[data-ass-gateno]').click()"); pg.wait_for_timeout(300); ok(ev("document.querySelectorAll('.ass-gate').length") == 0, "«No» chiude il controllo e lascia la bozza")
    ev("const s=document.querySelector('[data-docst]'); s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(400)
    ev("document.querySelector('[data-ass-gateok]').click()"); pg.wait_for_timeout(400)
    ok(ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc)[0].st") == "inviato", "«Invia lo stesso»: lo segna inviato e lo ricorda")
    ok(ev("document.documentElement.scrollWidth<=412"), "niente scorrimento laterale")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
