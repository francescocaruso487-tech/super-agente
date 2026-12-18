# v411: ogni interruttore della mappa si accende E si spegne davvero; vista classica e ritorno senza riavviare. Server: cd docs && python3 -m http.server 8993
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", permissions=[]); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8993/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Mappa.apri({gps:false})"); pg.wait_for_selector("#mp-map canvas", timeout=15000); pg.wait_for_timeout(600)
    pg.click("[data-mu-b=strati]"); pg.wait_for_selector("#mu-ov .mu-sw")
    chiavi = pg.evaluate("[...document.querySelectorAll('#mu-ov [data-mu-sw]')].map(x=>x.dataset.muSw)")
    ok(len(chiavi) >= 8, f"{len(chiavi)} interruttori trovati")
    chip = lambda k: pg.evaluate(f"document.querySelector('#mappa-sheet [data-mp-strato=\"{k}\"]').classList.contains('on')")
    sw = lambda k: pg.locator(f"#mu-ov [data-mu-sw=\"{k}\"]").get_attribute("aria-checked") == "true"
    for k in chiavi:
        i = chip(k)
        pg.locator(f"#mu-ov [data-mu-sw=\"{k}\"]").click(); pg.wait_for_timeout(250)
        ok(chip(k) != i and sw(k) == chip(k), f"{k}: cambia stato")
        if k == "anni": ok(pg.evaluate("(()=>{const e=document.querySelector('#mp-anni');return !!e&&e.offsetParent!==null})()"), "anni: gli strumenti di «Com'era» compaiono")
        pg.locator(f"#mu-ov [data-mu-sw=\"{k}\"]").click(); pg.wait_for_timeout(250)
        ok(chip(k) == i and sw(k) == i, f"{k}: torna come prima")
        if k == "anni": ok(pg.evaluate("(()=>{const e=document.querySelector('#mp-anni');return !e||e.offsetParent===null})()"), "anni: spenti, gli strumenti di «Com'era» spariscono davvero")
    pg.click("[data-mu-x]")
    # vista classica e ritorno
    pg.click("[data-mu-b=attrezzi]"); pg.click("[data-mu-ui]"); pg.wait_for_timeout(300)
    ok(pg.locator("#mu-bar").count() == 0 and pg.locator("#mu-torna").count() == 1, "vista classica: barra tolta, tasto per tornare presente")
    ok(pg.locator("#mappa-sheet .mp-strati").is_visible(), "vista classica: tasti di prima visibili")
    pg.click("#mu-torna"); pg.wait_for_timeout(400)
    ok(pg.locator("#mu-bar").count() == 1 and pg.locator("#mu-strip").count() == 1 and pg.locator("#mu-torna").count() == 0, "ritorno agli strumenti senza riavviare l'app")
    ok(not pg.locator("#mappa-sheet .mp-strati").is_visible(), "e i tasti di prima si nascondono")
    pg.click("[data-mu-b=strati]"); pg.wait_for_selector("#mu-ov"); ok(pg.locator("#mu-ov .mu-sw").count() >= 8, "gli strumenti funzionano dopo il ritorno")
    ok(not errs, f"nessun errore {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}")
raise SystemExit(1 if KO else 0)
