# v265: Radar con «utile per te»: voto, perché, solo i consigliati. Server: cd docs && python3 -m http.server 8904
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
V = lambda n, voto, lib=True, perche=None: {"fonte": "GitHub", "nome": n, "url": "https://github.com/" + n, "descr": "d " + n, "stelle": 500, "licenza": "MIT", "agg": "2026-12-10", "lingua": "TypeScript", "creato": "2026-12-01", "libera": lib, "aree": ["PDF, documenti e ricerca"], "nuovo": False, "salute": 80, "utile": voto, "voto": voto, "perche": perche or []}
DATI = {"aggiornato": "2026-12-08T06:41:00Z", "errori": 0, "usati": [{"nome": "mozilla/pdf.js", "versione": "v9.9.9", "data": "2026-12-01", "url": "https://github.com/mozilla/pdf.js/releases"}], "voci": [V("a/alto", 85, perche=["gira nel browser, come l'app", "riguarda PDF"]), V("a/medio", 50), V("a/basso", 12, perche=["serve un programma sul computer: non entra nel telefono"])], "consigliati": ["a/alto"], "visti": []}
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("**/data/radar.json*", lambda r: r.fulfill(body=json.dumps(DATI), content_type="application/json"))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8904/"); pg.wait_for_timeout(1500)
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-radar]').click()"); pg.wait_for_selector("#radar-ov #rd-lista .rd-riga", timeout=8000)
    t = pg.inner_text("#radar-ov")
    ok("utile per te 85/100" in t and "utile per te 12/100" in t, "ogni repo mostra «utile per te»")
    ok("Perché: gira nel browser, come l'app; riguarda PDF." in t, "si legge il perché in italiano")
    ok(pg.evaluate("document.querySelectorAll('#radar-ov #rd-lista .rd-riga').length") == 3, "senza filtri si vedono tutti")
    pg.click("#radar-ov [data-radar-filtri]"); pg.wait_for_timeout(150)
    pg.check("#radar-ov [data-radar-cons]"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelectorAll('#radar-ov #rd-lista .rd-riga').length") == 1 and "a/alto" in pg.inner_text("#radar-ov"), "«Solo i consigliati» lascia solo quello utile")
    pg.uncheck("#radar-ov [data-radar-cons]"); pg.wait_for_timeout(200)
    ok("v9.9.9" in pg.evaluate("document.querySelector('#radar-ov').textContent"), "componenti già usati: si vede l'ultima versione uscita")
    ok("Classe" not in pg.inner_text("#radar-ov"), "senza classi nei dati, niente classi")
    DATI["voci"][0]["classe"] = "A"; DATI["voci"][0]["tec"] = {"dove": "nel browser del telefono", "peso": "leggero", "cosa_si_prende": "integrarlo (prova isolata prima)"}; DATI["voci"][1]["classe"] = "B"; DATI["voci"][2]["classe"] = "D"
    pg.reload(); pg.wait_for_timeout(1500); pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-radar]').click()"); pg.wait_for_selector("#radar-ov #rd-lista .rd-riga", timeout=8000); pg.wait_for_timeout(400)
    t = pg.inner_text("#radar-ov"); ok("Classe A" in t and "integrarlo" in t and "A integrare" in t, "classe A/B/C/D con la scheda tecnica")
    pg.click("#radar-ov [data-radar-filtri]"); pg.wait_for_timeout(150)
    pg.evaluate("document.querySelector('[data-radar-cl=D]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelectorAll('#radar-ov #rd-lista .rd-riga').length") == 1, "filtro per classe D: ne resta uno")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
