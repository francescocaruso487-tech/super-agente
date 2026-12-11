# v235: archivio dei piani (PUC…) per Comune nella Biblioteca: etichetta Comune/tipo, ricerca solo in un Comune, elenco per Comune (usato dalla mappa).
# Server: cd docs && python3 -m http.server 8878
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
    pg.goto("http://localhost:8878/"); pg.wait_for_timeout(1800)
    T1 = "Piano urbanistico comunale. Nelle zone B di completamento la distanza minima tra i fabbricati è di dieci metri e l'indice di fabbricabilità è di tre metri cubi per metro quadro. " * 3
    T2 = "Regolamento edilizio. Nelle zone agricole la distanza dai confini è di cinque metri e l'indice di fabbricabilità è di zero virgola zero uno. " * 3
    pg.evaluate("async ([a, b]) => { await BIBLIO.aggiungi(new File([a], 'PUC Caserta.txt', {type:'text/plain'}), false, {comune:'Caserta', tipo:'PUC'}); await BIBLIO.aggiungi(new File([b], 'RUEC Maddaloni.txt', {type:'text/plain'}), false, {comune:'Maddaloni', tipo:'RUEC'}); }", [T1, T2])
    n = pg.evaluate("BIBLIO.perComune('caserta').then(x => x.map(d => d.piano))")
    ok(n == ["PUC"], f"i piani di Caserta (anche scritto minuscolo): {n}")
    ok(pg.evaluate("BIBLIO.perComune('Napoli').then(x => x.length)") == 0, "per un Comune senza piani l'elenco è vuoto")
    r = pg.evaluate("BIBLIO.cerca('indice di fabbricabilità', {comune:'Maddaloni'}).then(x => x.map(y => y.nome))")
    ok(r and all("Maddaloni" in x for x in r), f"la ricerca per Comune guarda solo i suoi documenti: {r}")
    r2 = pg.evaluate("BIBLIO.cerca('indice di fabbricabilità').then(x => new Set(x.map(y => y.nome)).size)")
    ok(r2 == 2, "senza filtro li trova tutti e due")
    pg.evaluate("BIBLIO.apri({comune:'Caserta'})"); pg.wait_for_selector("#bib-com", timeout=5000)
    ok(pg.input_value("#bib-com") == "Caserta", "aperta dalla mappa, il Comune è già scritto")
    pg.wait_for_selector(".bib-doc", timeout=4000); ok("Caserta · PUC" in pg.inner_text("#bib-ov"), "nell'elenco si vede il Comune e il tipo")
    pg.click("[data-bib-com]"); pg.wait_for_selector("#bib-dcom", timeout=3000); pg.fill("#bib-dcom", "Santa Maria Capua Vetere"); pg.select_option("#bib-dtipo", "PRG"); pg.click("[data-bib-dsalva]"); pg.wait_for_timeout(400)
    ok(pg.evaluate("BIBLIO.perComune('Santa Maria Capua Vetere').then(x => x.map(d => d.piano))") in (["PRG"], ["RUEC"]), "il Comune di un documento si cambia dall'elenco")
    ok(pg.evaluate("document.querySelectorAll('#bib-comuni option').length") > 400, "elenco dei 550 Comuni per completare mentre scrivi")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else "DA CORREGGERE: " + "; ".join(KO)); sys.exit(1 if KO else 0)
