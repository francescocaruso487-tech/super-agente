# v263: Wiki della Biblioteca. Norme citate nei testi, documenti collegati, Comuni e pratiche, norme mancanti, pagina .md.
# Server: cd docs && python3 -m http.server 8902
import os, tempfile, json
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def pdf(nome, righe):
    d = tempfile.mkdtemp(); f = os.path.join(d, nome + ".pdf"); c = canvas.Canvas(f)
    for r in righe: c.drawString(40, 760, r); c.showPage()
    c.save(); return f
A = pdf("Regolamento edilizio Testopoli", ["Il presente regolamento attua il D.P.R. 380/2001 e la L.R. 19/2009 per ogni intervento sul territorio.", "Si applica anche la legge 241/1990 sul procedimento amministrativo e il D.Lgs. 36/2023."])
B = pdf("Linee guida sanatorie", ["Per le sanatorie vale il DPR n. 380/2001 articolo 36 e la L.R. 19/2009 della Campania.", "Resta ferma la L. 241/1990 e il decreto ministeriale 37/2008 sugli impianti."])
C = pdf("Appunti isolati", ["Nota senza riferimenti di legge, solo indicazioni generali per il cantiere di prova."])
PR = [{"id":"p1","fig":"geometra","team":[],"titolo":"Villetta Rossi","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[],"imm":{"comune":"Testopoli"}}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('bib_auto','0');localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", accept_downloads=True); ctx.add_init_script(INIT); ctx.route("**/data/sentenze.json*", lambda r: r.fulfill(json={"sentenze": [{"id": "x1", "sede": "TAR Campania · Napoli", "num": "123", "data": "2026-11-01", "oggetto": "Ricorso su permesso di costruire", "estratto": "ai sensi del D.P.R. 380/2001 art. 36", "link": "https://example.org/s1"}]}))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8902/"); pg.wait_for_timeout(1500)
    est = pg.evaluate("Wiki.estrai('Vedi L.R. 19/2009, il d.p.r. n. 380/01 e la legge 241/90; art. 5/2020 no').map(x=>x.nome)")
    ok(set(est) == {"L.R. 19/2009", "D.P.R. 380/2001", "L. 241/1990"}, f"riconosce le norme senza confondere L.R. e L. ({est})")
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.set_input_files("#bib-file", [A, B]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===2", timeout=60000)
    pg.set_input_files("#bib-file", [C]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===3", timeout=60000)
    pg.evaluate("(async()=>{for(const d of await BIBLIO.elenco()) if(!/Appunti/.test(d.nome)) await BIBLIO.etichetta(d.id,'Testopoli','PUC')})()"); pg.wait_for_timeout(500)
    pg.click("[data-bib-x]"); pg.wait_for_timeout(300)
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-wiki]').click()"); pg.wait_for_selector("#wk-ov .rt-riga", timeout=15000); pg.wait_for_timeout(300)
    t = pg.inner_text("#wk-ov")
    ok("D.P.R. 380/2001" in t and "citata in 2 documenti" in t, "la norma citata in due documenti è contata")
    ok("3 documenti" in t, "tre documenti letti")
    ok("Citate ma non in Biblioteca" in t and "L. 241/1990" in t, "le norme citate ma mancanti compaiono come buchi")
    pg.click("[data-wk-n='DPR 380/2001']"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#wk-ov .bib-ed [data-wk-d]').length") == 2, "toccando la norma si vedono i due documenti che la citano")
    ok("Sentenze che la citano (1)" in pg.inner_text("#wk-ov") and "TAR Campania · Napoli n. 123" in pg.inner_text("#wk-ov"), "v290: la norma mostra la sentenza che la cita")
    pg.click("[data-wk-v=docs]"); pg.wait_for_timeout(300)
    t = pg.inner_text("#wk-ov"); ok("Senza collegamenti" in t and "Appunti isolati" in t, "il documento senza norme né Comune è segnalato")
    pg.click("[data-wk-d]:has-text('Regolamento edilizio')"); pg.wait_for_timeout(300)
    t = pg.inner_text("#wk-ov"); ok("Linee guida sanatorie" in t and "norme in comune" in t, "il documento collegato compare con le norme in comune")
    pg.click("[data-wk-v=comuni]"); pg.wait_for_timeout(300)
    t = pg.inner_text("#wk-ov"); ok("Testopoli" in t and "2 documenti · 1 pratiche" in t, f"il Comune lega documenti e pratica ({t[t.find('Testopoli'):t.find('Testopoli')+50]!r})")
    pg.click("[data-wk-c]"); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!document.querySelector('#wk-ov [data-wk-p=p1]')"), "dal Comune si arriva alla pratica")
    with pg.expect_download() as dl: pg.click("[data-wk-md]")
    md = open(dl.value.path()).read()
    ok("[[D.P.R. 380/2001]]" in md and "[[Regolamento edilizio Testopoli]]" in md and "## Comuni" in md, "la pagina .md ha i [[collegamenti]]")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
