# v368: lo studio è automatico: da solo impara, archivia (con motivo, recuperabile) ciò che il web non conferma, mostra «Cosa hanno imparato». Server su 8963: cd docs && python3 -m http.server 8963
import json, time
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
MUTO=[False]
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]
    txt="NESSUNA" if MUTO[0] else "K1 | geometra | Portale SUE Campania | Dal 2026 le pratiche edilizie si presentano sul portale unico regionale con SPID." if "multidisciplinare" in sysmsg else "NESSUNA"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
NEWS=[{"id":"r1","titolo":"Nuovo portale SUE regionale: come funziona","link":"https://x.it/r","pubblicata":ora,"nicchia":"edilizia","prof":["geometra"]},
      {"id":"r2","titolo":"Nuova app per misurare le stanze: come funziona","link":"https://x.it/a","pubblicata":ora,"nicchia":"edilizia","prof":["geometra"]}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_avvisi',JSON.stringify('no'));localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('bib_auto','0')}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8963/index.html"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev(f"state.news={json.dumps(NEWS)}"); ev("vaiTab('studio')"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-ass-impara]').click()"); pg.wait_for_timeout(400)
    n0=ev("document.querySelectorAll('[data-ass-impcopia]').length"); ok(n0>=2,"in coda ci sono %d argomenti"%n0)
    ev("document.querySelector('[data-ass-studiaora]').closest('details').open=true; document.querySelector('[data-ass-studiaora]').click()"); pg.wait_for_timeout(6000)
    ev("window.aggiornaStudio&&aggiornaStudio()"); pg.wait_for_timeout(400); tx=ev("document.body.innerText")
    ap=[x["nome"] for x in json.loads(ev("localStorage.getItem('ass_apprese')") or "[]")]
    ok("Portale SUE Campania" in ap,"«Studia ora» ha fatto imparare qualcosa: %s"%ap)
    ok("Cosa hanno imparato" in tx and "Portale SUE Campania" in tx,"compare «Cosa hanno imparato» con il tema")
    ok("Fatto:" in tx,"c'è un messaggio di esito visibile")
    ev("window.assStudiaTutto&&0"); 
    ok(ev("(JSON.parse(localStorage.getItem('ass_riep')||'null')||{}).imparate.length")>=1,"il riepilogo dell'ultimo giro è salvato")
    MUTO[0]=True; ev("localStorage.setItem('ass_imparare',JSON.stringify([{id:'zz1',fig:'geometra',t:'Argomento che il web non conferma',da:'studio'}]))")
    ev("_autoApprendimento(true,true)"); pg.wait_for_timeout(1500); ev("_autoApprendimento(true,true)"); pg.wait_for_timeout(1500)
    ok(any("non l'ha confermato" in x["motivo"] for x in json.loads(ev("JSON.stringify(ImparareArchivio.lista())"))),"ciò che il web non conferma dopo 2 tentativi va in archivio con il motivo")
    arch=ev("ImparareArchivio.lista().length"); print("  archiviate:",arch)
    if arch:
        ok(ev("Nascosti.lista().some(x=>x.gruppo==='Da imparare: archiviate')"),"le archiviate sono anche in Tolti")
        ev("ImparareArchivio.rimetti(0)"); ok(ev("ImparareArchivio.lista().length")==arch-1,"«Rimetti in coda» le recupera")
    ok(not errs,"nessun errore %s"%errs[:2]); b.close()
print("FALLITE %d"%ko if ko else "TUTTO OK"); raise SystemExit(1 if ko else 0)
