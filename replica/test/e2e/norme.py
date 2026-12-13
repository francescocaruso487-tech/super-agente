# v233: pannello Norme (ricerca negli articoli, cosa è cambiato, confronto di due testi). Server: cd docs && python3 -m http.server 8876
import os, sys
from playwright.sync_api import sync_playwright
QUI = os.path.dirname(__file__); KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route("**/data/norme/*", lambda r: r.fulfill(path=os.path.join(QUI, "dati", "norme", r.request.url.split("/")[-1].split("?")[0]), content_type="application/json"))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8876/"); pg.wait_for_timeout(1800)
    pg.evaluate("Norme.apri()"); pg.wait_for_selector("#nm-ov [data-nm-form]", timeout=6000)
    pg.fill("#nm-q", "SCIA sanzione"); pg.press("#nm-q", "Enter"); pg.wait_for_selector("#nm-ov .bib-r", timeout=6000)
    t = pg.inner_text("#nm-ov .bib-r")
    ok("art. 37" in t, "la ricerca trova l'articolo giusto per primo: " + t[:60].replace("\n", " "))
    pg.fill("#nm-q", "articolo 22"); pg.press("#nm-q", "Enter"); pg.wait_for_timeout(300)
    ok("art. 22" in pg.inner_text("#nm-ov .bib-r"), "«articolo 22» porta all'articolo 22")
    pg.click("#nm-ov [data-nm-ap]"); ok("articoli 6 e 10" in pg.inner_text("#nm-ov .bib-r"), "«Leggi tutto» mostra il testo")
    pg.click("[data-nm-t=cambi]"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelectorAll('#nm-ov del.nm-del').length") >= 1 and pg.evaluate("document.querySelectorAll('#nm-ov ins.nm-ins').length") >= 1, "«cosa è cambiato» mostra tolto e aggiunto")
    pg.click("[data-nm-t=conf]"); pg.fill("[data-nm-a]", "Il termine è di trenta giorni dalla data di presentazione."); pg.fill("[data-nm-b]", "Il termine è di sessanta giorni dalla data di presentazione.")
    pg.click("[data-nm-go]"); pg.wait_for_timeout(300)
    h = pg.inner_html("#nm-ov")
    ok("<del" in h and "trenta" in h and "<ins" in h and "sessanta" in h, "il confronto vede trenta → sessanta")
    r = pg.evaluate("Norme._confrontaFrasi('Prima frase abbastanza lunga del regolamento. Seconda frase abbastanza lunga del regolamento.', 'Prima frase abbastanza lunga del regolamento. Seconda frase CAMBIATA abbastanza lunga del regolamento.')")
    ok(r and r["agg"] == 1 and r["tol"] == 1, "confronto per frasi (PDF): una nuova e una tolta")
    rr = pg.evaluate("Norme.richiami('ai sensi dell\\'articolo 6 bis e del D.P.R. 380/2001 e del decreto legislativo 42 del 2004')")
    ok("art. 6-bis" in rr and "D.P.R. 380/2001" in rr and any(x.startswith("D.Lgs. 42") for x in rr), f"i richiami tra norme sono riconosciuti {rr}")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else "DA CORREGGERE: " + "; ".join(KO)); sys.exit(1 if KO else 0)
