# v210: «Leggi questa pagina». Link incollato in chat → il ponte lo legge col browser (Browser Run finto) e il testo arriva al tecnico;
# sito che blocca i robot → il tecnico lo sa e non si aggira niente; senza ponte né Jina → nessuna chiamata. Server: cd docs && python3 -m http.server 8814
import json, sys
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}; KO = []; chiamate = []; letture = []
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    chiamate.append(r.request.post_data or "")
    return r.fulfill(json={"choices": [{"message": {"content": "Ho letto la pagina: c'è la determina n. 12."}}], "usage": {"total_tokens": 100}}, headers=H)
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.endswith("/leggi"):
        j = json.loads(r.request.post_data); letture.append(j["url"])
        if "blocca" in j["url"]: return r.fulfill(status=451, json={"errore": "il sito blocca i robot: non aggiriamo il blocco"}, headers=H)
        return r.fulfill(json={"url": j["url"], "testo": "# Albo\nDetermina n. 12 manutenzione strade comunali di Aversa, scadenza 20 dicembre."}, headers=H)
    return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": False, "browser": True}, headers=H)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');"
        "localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_parere','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));"
        "localStorage.setItem('ass_ponte',JSON.stringify('https://ponte.prova.workers.dev'));localStorage.setItem('ass_browser_ok','true');localStorage.setItem('ass_h24_pw',JSON.stringify('e'.repeat(48)));"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['geometra'],titolo:'Strade – Aversa',titAuto:1,note:'',stato:'aperta',creata:1,agg:1,n:0,ult:''}]));}")
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def invia(pg, testo):
    pg.fill("#ass-in", testo); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route("https://openrouter.ai/**", orr); ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    ctx.route("https://ponte.prova.workers.dev/**", ponte); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8814/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ass-fig=geometra]')?.click()"); pg.wait_for_timeout(300)
    pg.evaluate("[...document.querySelectorAll('[data-ass-apri]')].forEach(b=>b.dataset.assApri==='p1'&&b.click())"); pg.wait_for_timeout(400)
    invia(pg, "Guarda questa pagina del Comune: https://www.comune.aversa.ce.it/albo-pretorio cosa c'è di nuovo?"); pg.wait_for_timeout(4000)
    ok(letture == ["https://www.comune.aversa.ce.it/albo-pretorio"], f"il link incollato viene letto dal ponte: {letture}")
    q = [c for c in chiamate if "Guarda questa pagina" in c]
    ok(q and "PAGINE INCOLLATE" in q[-1] and "Determina n. 12" in q[-1], "il testo della pagina arriva al tecnico")
    invia(pg, "E questa? https://sito.blocca.it/bando"); pg.wait_for_timeout(4000)
    q = [c for c in chiamate if "E questa?" in c]
    ok(q and "non letta" in q[-1].lower() and "non aggiriamo" in q[-1], "sito che blocca i robot: il tecnico lo sa, nessun aggiramento")
    n = len(letture); invia(pg, "Riguarda https://www.comune.aversa.ce.it/albo-pretorio"); pg.wait_for_timeout(4000)
    ok(len(letture) == n, "stessa pagina nella stessa sessione: non si rilegge (risparmia i minuti gratuiti)")
    pg.evaluate("localStorage.setItem('ass_browser_ok','false')"); n = len(letture)
    invia(pg, "E https://www.regione.campania.it/x ?"); pg.wait_for_timeout(4000)
    ok(len(letture) == n, "lettura spenta e niente Jina: nessuna chiamata al ponte")
    ok(not errs, f"nessun errore JS {errs}")
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
