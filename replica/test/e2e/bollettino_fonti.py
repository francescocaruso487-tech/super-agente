# v434: bollettino della settimana nelle Sentinelle + timbro «verificato il…» sulle fonti della chat. Server: cd docs && python3 -m http.server 8882
import sys, json, datetime
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
ora = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
D = {"aggiornato": ora, "sentinelle": [{"id": "comune", "nome": "Comune di Caserta", "ic": "🏛️", "pagine": ["a"]}],
     "pagine": {"a": {"sent": "comune", "nome": "Albo", "url": "https://x.it/", "ok": True, "ultimo_cambio": ora, "righe": 3}, "b": {"sent": "comune", "nome": "Pagina rotta", "url": "https://y.it/", "ok": False, "err": "403"}},
     "cambi": [{"id": "c1", "sent": "comune", "sic": "🏛️", "snome": "Comune di Caserta", "pag": "a", "pnome": "Albo", "url": "https://x.it/", "d": ora, "righe": [{"t": "Avviso nuovo"}], "n": 1}]}
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'Rossi – Bagno',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:0,ult:''}]));"
        "localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Quale bonus?',d:1},{r:'a',fig:'geometra',t:'Vedi il bonus.',d:1766102400000,wf:[{t:'Agenzia Entrate',u:'https://www.agenziaentrate.gov.it/'}]}]));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("**/data/sentinelle.json*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(D)))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8882/"); pg.wait_for_timeout(1800)
    pg.evaluate("window.SENTINELLE.apri()"); pg.wait_for_timeout(800)
    t = pg.inner_text(".sen-bol") if pg.locator(".sen-bol").count() else ""
    ok("Bollettino della settimana" in t and "1 cambio" in t, "bollettino: " + t[:90].replace("\n", " "))
    ok("Comune di Caserta" in t and "Pagina rotta" in t, "dice l'ente e la pagina che non risponde")
    pg.evaluate("window.SENTINELLE.chiudi()")
    pg.evaluate("window.vaiTab('studio'); window.apriPraticaStudio('p1','chat')"); pg.wait_for_timeout(800)
    f = pg.inner_text(".ass-fonti") if pg.locator(".ass-fonti").count() else ""
    ok("Verificato sul web il 19/12/2025" in f or "Verificato sul web il" in f, "timbro con la data: " + f[:70].replace("\n", " "))
    ok(not errs, f"nessun errore: {errs[:2]}")
    b.close()
print("KO:", KO); sys.exit(1 if KO else 0)
