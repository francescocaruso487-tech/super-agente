# v262: archivio delle versioni della Biblioteca. Stesso nome = nuova versione; la vecchia non entra più nelle ricerche,
# «Cosa è cambiato» mostra il confronto, «Rimetti in uso» scambia, togliere l'ultima rimette in uso la precedente.
# Server: cd docs && python3 -m http.server 8901
import os, tempfile
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def fai(cartella, righe):
    d = tempfile.mkdtemp(); f = os.path.join(d, "Regolamento Testopoli.pdf"); c = canvas.Canvas(f)
    for r in righe: c.drawString(50, 760, r); c.showPage()
    c.save(); return f
v1 = fai("a", ["Art. 1. La distanza minima tra le pareti finestrate e di dieci metri per ogni nuovo edificio.", "Art. 2. Le recinzioni non possono superare altezza di due metri e cinquanta centimetri."])
v2 = fai("b", ["Art. 1. La distanza minima tra le pareti finestrate e di quindici metri per ogni nuovo edificio.", "Art. 2. Le recinzioni non possono superare altezza di due metri e cinquanta centimetri."])
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('bib_auto','0');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8901/"); pg.wait_for_timeout(1500)
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.set_input_files("#bib-file", [v1]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===1", timeout=60000)
    pg.set_input_files("#bib-file", [v2]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===2", timeout=60000); pg.wait_for_timeout(400)
    t = pg.inner_text("#bib-ov")
    ok("versione 2" in t and "versione 1 (archivio" in t, "la seconda carica diventa versione 2, la prima va nell'archivio")
    pg.fill("#bib-q", "distanza pareti finestrate"); pg.press("#bib-q", "Enter"); pg.wait_for_timeout(600)
    r = pg.inner_text("#bib-ov .bib-ris")
    ok("quindici" in r and "dieci" not in r, "la ricerca usa solo la versione nuova")
    pg.click("[data-bib-diff]"); pg.wait_for_timeout(800)
    t = pg.inner_text("#bib-ov")
    ok("Dalla versione 1 alla 2" in t and "1 frasi nuove" in t, f"«Cosa è cambiato» conta la frase cambiata ({t[t.find('Dalla'):t.find('Dalla')+60]!r})")
    ok(pg.evaluate("!!document.querySelector('#bib-ov ins.nm-ins') && !!document.querySelector('#bib-ov del.nm-del')"), "si vedono parti nuove e tolte")
    pg.click("[data-bib-riusa]"); pg.wait_for_timeout(600)
    pg.fill("#bib-q", "distanza pareti finestrate"); pg.press("#bib-q", "Enter"); pg.wait_for_timeout(600)
    r = pg.inner_text("#bib-ov .bib-ris")
    ok("dieci" in r and "quindici" not in r, "«Rimetti in uso» riporta in ricerca la versione vecchia")
    # tolgo la versione in uso (la 1): deve tornare in uso la 2? no: la 2 è rimpiazzata da id della 1 → torna in uso
    ids = pg.evaluate("[...document.querySelectorAll('#bib-ov .bib-doc')].map(e=>!e.innerText.includes('archivio'))")
    i = ids.index(True)
    via = pg.query_selector_all("#bib-ov .bib-doc")[i].query_selector("[data-bib-via]"); via.click(); pg.wait_for_timeout(300)
    pg.query_selector_all("#bib-ov .bib-doc")[i].query_selector("[data-bib-via]").click(); pg.wait_for_timeout(800)
    t = pg.inner_text("#bib-ov")
    ok("1 documento" in t and "archivio" not in t, "tolta la versione in uso, resta l'altra e torna in uso")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
