"""v273 — Altro a indice: tutte le 50 voci restano raggiungibili, ricerca, area, recenti. Server: cd docs && python3 -m http.server 8931"""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=__import__("os").environ.get("PW_CHROMIUM") or None); c = b.new_context(viewport={"width": 412, "height": 860}, service_workers="block"); p = c.new_page()
    err = []; p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8931/"); p.wait_for_timeout(1200); p.evaluate("window.vaiTab('altro')")
    n = p.evaluate("document.querySelectorAll('#tab-altro .ui-riga').length"); assert n == 50, n
    tot = p.evaluate("window.Altro.aree.reduce((s,a)=>s+a.n,0)"); assert tot == 50, tot
    assert p.locator(".al-tile").count() == 9
    p.click("[data-area=cantiere]"); assert p.locator("#altro-g .ui-riga").count() == 4
    p.click("[data-cantiere]"); p.wait_for_timeout(500)
    p.evaluate("window.Altro.mostraHub()")
    assert p.locator(".al-chip").count() >= 1, "recenti"
    p.fill("#altro-q", "norme"); assert p.locator("#altro-r .ui-riga").count() >= 1
    p.fill("#altro-q", "zzzzqq"); assert "Nessuno strumento" in p.inner_text("#altro-ris")
    assert not err, err
    b.close(); print("OK altro_hub")
