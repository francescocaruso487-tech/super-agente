# v234: staffetta tra i modelli sul telefono: quale modello per quale domanda, interruttore, modello non scaricato = ripiego. Server: cd docs && python3 -m http.server 8877
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8877/"); pg.wait_for_timeout(1800)
    r = lambda q: pg.evaluate("q => Locale.staffetta.ruolo(q)", q)
    ok(r("Che ore apre il comune?") == "veloce", "domanda breve → risposte rapide")
    ok(r("Scrivi una bozza di lettera al cliente per la proroga dei lavori nel suo appartamento di Caserta, con tono gentile.") == "scrivere", "«scrivi una bozza» → scrivere")
    ok(r("Fammi un preventivo per rifare 25 mq di bagno con piastrelle e sanitari nuovi, indicativo, in euro.") == "calcoli", "preventivo → conti")
    ok(r("Ci sono difformità rispetto al progetto approvato: serve la sanatoria o basta l'accertamento di conformità?") == "difficile", "sanatoria/difformità → casi difficili")
    ok(r("Spiegami la differenza tra CILA e SCIA per un intervento di manutenzione straordinaria leggera in un condominio, con esempi concreti sui lavori nel bagno e nella cucina.") == "generale", "domanda normale lunga → modello di base")
    ok(pg.evaluate("Locale.staffetta.attiva()") is True, "la staffetta è accesa di base")
    pg.evaluate("Locale.staffetta.imposta(false)"); ok(pg.evaluate("Locale.staffetta.attiva()") is False, "si spegne")
    ok(pg.evaluate("Locale.staffetta.ruoli.every(r => !r.id || Locale.cat.some(c => c.id === r.id))"), "ogni ruolo usa un modello che esiste nel catalogo")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else "DA CORREGGERE: " + "; ".join(KO)); sys.exit(1 if KO else 0)
