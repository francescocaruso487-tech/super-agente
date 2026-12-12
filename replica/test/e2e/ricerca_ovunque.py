# v272: ricerca universale nella barra della Home (senza IA). Server: cd docs && python3 -m http.server 8911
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
A = pdf("Regolamento sismico Testopoli", ["Per la verifica sismica degli edifici esistenti vale la zona sismica del Comune e la microzonazione.", "Le varianti sostanziali richiedono nuova autorizzazione sismica."])
PR = [{"id":"p1","fig":"geometra","team":[],"titolo":"Villetta Rossi","note":"Serve la verifica sismica del solaio","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]},
      {"id":"p2","fig":"geometra","team":[],"titolo":"Capannone Bianchi","note":"","stato":"aperta","prio":2,"creata":1,"agg":1,"n":1,"ult":"","compiti":[{"t":"Chiamare il Comune per il deposito sismico","d":"","f":False}],"fatti":[]},
      {"id":"p3","fig":"geometra","team":[],"titolo":"Garage Verdi","note":"Solo CILA","stato":"aperta","prio":3,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('bib_auto','0');localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8911/"); pg.wait_for_timeout(1800)
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.set_input_files("#bib-file", [A]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===1", timeout=60000)
    pg.evaluate("BIBLIO.chiudi()"); pg.evaluate("window.__r=[];window.chiediAlVolo=(q)=>__r.push(q);0")
    r = pg.evaluate("Ricerca.ovunque('sismica')")
    pids = [x.get("pid") for x in r["righe"] if x.get("pid")]
    ok(set(pids) == {"p1", "p2"}, f"trova le due pratiche con «sismica» e non il garage ({pids})")
    ok(any(x.get("bib") for x in r["righe"]), "trova anche il documento della Biblioteca")
    ok(pg.evaluate("Ricerca.ovunque('xyzxyz parola inesistente')").get("righe") == [], "niente trovato: nessuna riga")
    # dalla barra della Home
    pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(500)
    pg.fill("#hm-q", "trova ovunque sismica"); pg.press("#hm-q", "Enter"); pg.wait_for_timeout(1500)
    t = pg.evaluate("document.querySelector('.hm-ris')?.innerText||''")
    ok("Villetta Rossi" in t and "Capannone Bianchi" in t and "Garage" not in t, "la Home mostra i risultati")
    ok(pg.evaluate("__r.length") == 0, "non è andata al tecnico (nessuna IA)")
    pg.click(".hm-ris [data-hm-p='p2']"); pg.wait_for_timeout(600)
    ok(pg.evaluate("document.body.innerText").count("Capannone Bianchi") >= 1, "un clic apre la pratica")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else "KO: " + str(KO)); raise SystemExit(1 if KO else 0)
