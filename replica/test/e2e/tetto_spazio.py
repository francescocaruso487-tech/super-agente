# v420: tetto di spazio per i modelli IA sul telefono. Server: cd docs && python3 -m http.server 8991
from playwright.sync_api import sync_playwright
ko = 0
def ok(c, t):
    global ko; print(("  ✓ " if c else "  ✗ ") + t); ko += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8991/index.html"); pg.wait_for_timeout(2000)
    id = pg.evaluate("Locale.cat.find(x=>x.mb>3000&&!x.sf&&!x.nano).id")
    T = "(async(g)=>{Locale.impostaTetto(g);try{await Locale.controllaTetto(%r);return 'ok'}catch(e){return e.message}})" % id
    ok(pg.evaluate(T + "(0)") == "ok", "senza tetto si può scaricare")
    r = pg.evaluate(T + "(1)"); ok("tetto di spazio (1 GB)" in r and "Alza il tetto" in r, "tetto 1 GB: rifiuta un modello da ~4 GB e spiega cosa fare")
    ok(pg.evaluate(T + "(8)") == "ok", "tetto 8 GB: un modello da ~4 GB entra")
    pg.evaluate("Locale.impostaTetto(0)"); pg.evaluate("IAGestore ? 0 : 0") if False else None
    pg.evaluate("window.GestoreIA && GestoreIA.apri && GestoreIA.apri()"); pg.wait_for_timeout(800)
    if pg.locator("[data-gi-tetto]").count():
        pg.select_option("[data-gi-tetto]", "12"); pg.wait_for_timeout(200); ok(pg.evaluate("Locale.tetto()") == 12, "dal Gestore IA si sceglie il tetto e resta salvato")
    else: ok(False, "il menu del tetto è nel Gestore IA")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
