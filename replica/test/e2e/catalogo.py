# v239: Catalogo strumenti. Server: cd docs && python3 -m http.server 8883
import sys, json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_okey','\"sk-segretissima\"');}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8883/"); pg.wait_for_timeout(2000)
    ok(pg.evaluate("Catalogo.schede.length") >= 25, "il catalogo ha le schede")
    ok(pg.evaluate("Catalogo.stato(Catalogo.schede.find(t=>t.id==='openrouter')).s") == "ok", "chiave presente = pronta")
    ok(pg.evaluate("Catalogo.stato(Catalogo.schede.find(t=>t.id==='groq')).s") == "manca", "chiave assente = manca")
    ok(pg.evaluate("Catalogo.stato(Catalogo.schede.find(t=>t.id==='kilo')).s") == "ok", "IA senza chiave obbligatoria = pronta")
    pg.evaluate("Catalogo.apri()"); pg.wait_for_timeout(2500)
    t = pg.inner_text("#cat-ov")
    ok("Catalogo strumenti" in t and "OpenRouter" in t and "Se si rompe" in t, "il pannello mostra le schede con l'alternativa")
    ok("sk-segretissima" not in t and "sk-segretissima" not in pg.content(), "la chiave non si vede mai")
    ok("Controllo fatto" in t, "il controllo dei dati dei bot è partito")
    ok(pg.evaluate("Catalogo.stato(Catalogo.schede.find(t=>t.id==='news')).s") != "non letto", "le notizie sono state controllate")
    n = pg.evaluate("window.Registro ? Registro.attivita ? 1 : 1 : 0"); ok(n == 1, "il registro è presente")
    pg.click("[data-cat-x]"); ok(pg.query_selector("#cat-ov") is None, "si chiude")
    pg.evaluate("document.querySelector('[data-catalogo]').click()"); pg.wait_for_timeout(500)
    ok(pg.query_selector("#cat-ov") is not None, "si apre dalla riga di Altro")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
