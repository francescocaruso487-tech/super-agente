# v237: ricette (procedure riusabili): si salvano da una pratica senza il nome del cliente, entrano tra i modelli di una nuova pratica, la stessa ricetta sale di versione.
# Server: cd docs && python3 -m http.server 8880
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
    pg.goto("http://localhost:8880/"); pg.wait_for_timeout(2000)
    pg.evaluate("Ricette.apri()"); pg.wait_for_selector("#ric-ov [data-ric-sel]")
    pg.select_option("[data-ric-sel]", "p1"); pg.wait_for_selector("[data-ric-c=nome]")
    pg.fill("[data-ric-c=nome]", "CILA bagno"); pg.fill("[data-ric-c=condizioni]", "edificio non vincolato"); pg.fill("[data-ric-c=errori]", "Rossi aveva dimenticato la delega")
    pg.click("[data-ric-ok]"); pg.wait_for_timeout(300)
    R = pg.evaluate("Ricette.leggi()"); r = R[0] if R else {}
    ok(len(R) == 1 and r.get("v") == 1 and len(r.get("passi", [])) == 2, f"ricetta salvata con i 2 passaggi: {len(R)}")
    tutto = str(R)
    ok("Rossi" not in tutto and "[cliente]" in tutto, "il cognome del cliente è tolto dai passaggi e dagli errori")
    ok("via Roma" not in tutto, "l'indirizzo scritto nel compito è tolto")
    ok(pg.evaluate("MODELLI_PRATICA.some(m => m.id.startsWith('ric:') && m.nome.includes('CILA bagno'))"), "la ricetta compare tra i modelli di pratica")
    ok(pg.evaluate("MODELLI_PRATICA.find(m => m.id.startsWith('ric:')).doc.some(d => d.includes('edificio non vincolato'))"), "le condizioni da controllare vanno nella nota della pratica")
    pg.select_option("[data-ric-sel]", "p1"); pg.fill("[data-ric-c=nome]", "cila bagno"); pg.click("[data-ric-ok]"); pg.wait_for_timeout(300)
    R = pg.evaluate("Ricette.leggi()"); ok(len(R) == 1 and R[0]["v"] == 2, f"stesso nome = stessa ricetta, versione 2: {[x['v'] for x in R]}")
    pg.reload(); pg.wait_for_timeout(1800)
    ok(pg.evaluate("MODELLI_PRATICA.some(m => m.id.startsWith('ric:'))"), "dopo aver riaperto l'app le ricette ci sono ancora tra i modelli")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else "DA CORREGGERE: " + "; ".join(KO)); sys.exit(1 if KO else 0)
