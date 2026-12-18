# v421: comandi dalla barra: quelli normali tornano indietro con «Annulla», le cose delicate non partono. Server: cd docs && python3 -m http.server 8993
from playwright.sync_api import sync_playwright
ko = 0
def ok(c, t):
    global ko; print(("  ✓ " if c else "  ✗ ") + t); ko += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8993/index.html"); pg.wait_for_timeout(2000); ev = pg.evaluate
    for frase in ["elimina la pratica Rossi", "cancella tutti i clienti", "invia la relazione al cliente", "manda la pec al comune", "svuota il backup", "paga la fattura"]:
        r = ev("(f)=>AzioniApp.prova(f)", frase); ok(r and r["azione"] == "rischio" and not r["ok"], f"«{frase}» non parte dalla barra")
    ok(ev("AzioniApp.prova('testo piu grande')")["ok"] if ev("AzioniApp.prova('testo piu grande')") else False, "un comando normale (testo più grande) funziona")
    ev("AzioniApp.prova('testo normale')")
    ok(ev("AzioniApp.prova('buongiorno')") is None, "una frase qualunque non fa niente")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
