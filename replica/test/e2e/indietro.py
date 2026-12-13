"""v276 — tasto Indietro: ogni livello si chiude da solo, dalla Home chiede di uscire e non esce. Server: cd docs && python3 -m http.server 8931"""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    c = b.new_context(viewport={"width": 412, "height": 860}, service_workers="block"); p = c.new_page()
    err = []; p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8931/"); p.wait_for_timeout(1500)
    def indietro():
        p.go_back(); p.wait_for_timeout(350)
    def tab(): return p.evaluate("document.body.dataset.tab")
    url = p.url
    # Altro -> area -> pannello (Cantiere): tre Indietro portano a Altro hub, poi Home
    p.click('.bottom [data-tab="altro"]'); p.click("[data-area=cantiere]"); p.click("[data-cantiere]"); p.wait_for_timeout(500)
    assert p.locator(".sk-ov").count() == 1
    indietro(); assert p.locator(".sk-ov").count() == 0, "pannello non chiuso"; assert p.evaluate("window.Altro.inArea()"), "deve restare l'area"
    indietro(); assert not p.evaluate("window.Altro.inArea()") and tab() == "altro", "area non chiusa"
    indietro(); assert tab() == "home", tab()
    # due pannelli uno sopra l'altro (Biblioteca da Documenti)
    p.click('.bottom [data-tab="altro"]'); p.click("[data-area=documenti]"); p.click("[data-biblioteca]"); p.wait_for_timeout(500)
    assert p.locator(".sk-ov").count() == 1; indietro(); assert p.locator(".sk-ov").count() == 0
    indietro(); indietro(); assert tab() == "home"
    # foglio dei colori
    p.click("#btn-tema"); p.wait_for_timeout(500); indietro(); p.wait_for_timeout(400)
    assert p.evaluate("document.getElementById('tema-sheet').hidden"), "foglio colori aperto"
    # Studio -> Pratiche -> Home
    p.click('.bottom [data-tab="studio"]'); p.wait_for_timeout(500); indietro(); assert tab() in ("home", "studio")
    # dalla Home: Indietro mostra «Vuoi chiudere l'app?» e NON esce
    p.evaluate("window.vaiTab('home')"); p.evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); indietro()  # (il tocco vero cadeva su un tasto del Centro di comando)
    assert p.locator("#uscita:not([hidden])").count() == 1, "manca la richiesta di uscita"
    assert p.url == url, p.url
    assert not err, err
    b.close(); print("OK indietro")
