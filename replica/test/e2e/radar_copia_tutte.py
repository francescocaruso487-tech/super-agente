# v426: Radar dei repo — un solo pulsante «Copia tutte le repo per Claude» (le repo viste con i filtri, al massimo 40). Server: cd docs && python3 -m http.server 8978
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); p = c.new_page(); err = []; p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8978/"); p.wait_for_timeout(1500)
    p.evaluate("window.__copiato=[]; Object.defineProperty(navigator,'clipboard',{value:{writeText:async(t)=>{window.__copiato.push(t)}},configurable:true})")
    p.evaluate("window.vaiTab('altro'); window.Altro&&window.Altro.mostraHub&&window.Altro.mostraHub(); document.querySelector('[data-radar]').click()"); p.wait_for_timeout(1200)
    n_voci = p.locator("#radar-ov #rd-lista .rd-riga").count(); assert n_voci > 5, n_voci
    assert p.locator("[data-radar-tutte]").count() == 1
    assert p.evaluate("(()=>{const o=document.getElementById('radar-ov');return o.scrollWidth<=o.clientWidth+1})()"), "il foglio del Radar esce dallo schermo"
    p.click("[data-radar-tutte]"); p.wait_for_timeout(300)
    t = p.evaluate("window.__copiato[0]"); assert t and t.startswith("Valuta questi "), t
    righe = [l for l in t.split("\n") if l[:1].isdigit()]
    assert len(righe) == min(n_voci, 40) and all("http" in l for l in righe), (len(righe), n_voci)
    p.click("[data-radar-filtri]"); p.wait_for_timeout(150); p.check("[data-radar-libere]"); p.wait_for_timeout(300)
    n2 = p.locator("#radar-ov #rd-lista .rd-riga").count(); p.click("[data-radar-tutte]"); p.wait_for_timeout(300)
    t2 = p.evaluate("window.__copiato[1]"); r2 = [l for l in t2.split("\n") if l[:1].isdigit()]
    assert len(r2) == min(n2, 40) and len(r2) <= len(righe), (len(r2), n2)
    assert not err, err
    print("OK radar_copia_tutte", len(righe), "->", len(r2)); b.close()
