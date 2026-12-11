# v238: Biblioteca che si riempie da sola (norme, novità normative, sentenze dai dati dei bot). Server: cd docs && python3 -m http.server 8881
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8881/"); pg.wait_for_timeout(1800)
    r = pg.evaluate("BIBLIO.riempiAuto()"); ok(r["doc"] >= 3 and r["n"] > 500, f"raccolte e pezzi caricati: {r}")
    L = pg.evaluate("BIBLIO.elenco().then(x => x.filter(d => d.auto).map(d => d.id))")
    ok("auto:novita" in L and "auto:sentenze" in L and any(i.startswith("auto:norma:") for i in L), f"norme, novità e sentenze: {L}")
    R = pg.evaluate("BIBLIO.cerca('interventi di manutenzione ordinaria attività edilizia libera senza titolo abilitativo').then(x => x.slice(0, 3).map(y => [y.nome, y.rif]))")
    ok(R and any("art." in (y[1] or "") and "edilizia" in y[0].lower() for y in R), f"la ricerca trova l'articolo e lo cita: {R}")
    c = pg.evaluate("BIBLIO.contesto('sanzioni per interventi eseguiti in assenza di permesso di costruire').then(x => x.slice(0, 400))")
    ok("art." in c, "il blocco per i tecnici cita l'articolo: " + c[:120].replace("\n", " "))
    pg.evaluate("BIBLIO.riempiAuto()"); n2 = pg.evaluate("BIBLIO.elenco().then(x => x.filter(d => d.auto).length)")
    ok(n2 == len(L), f"rifatto, nessun doppione: {n2}")
    pg.evaluate("localStorage.setItem('bib_auto_d', String(Date.now()))"); pg.evaluate("BIBLIO.autoSeServe()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("BIBLIO.elenco().then(x => x.filter(d => d.auto).length)") == len(L), "se è aggiornata da meno di una settimana non rifà niente")
    pg.evaluate("BIBLIO.apri()"); pg.wait_for_selector(".bib-doc", timeout=5000); t = pg.inner_text("#bib-ov")
    ok("automatico" in t and "voci" in t, "nell'elenco si vedono i documenti con il marchio automatico")
    ok(pg.evaluate("document.querySelector('.bib-doc [data-bib-apri]') === null || ![...document.querySelectorAll('.bib-doc')].some(d => d.innerText.includes('automatico') && d.querySelector('[data-bib-apri]'))"), "i documenti automatici non hanno «Apri» (non c'è un file)")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else "DA CORREGGERE: " + "; ".join(KO)); sys.exit(1 if KO else 0)
