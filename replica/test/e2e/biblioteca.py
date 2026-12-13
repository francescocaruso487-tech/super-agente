# v230: Biblioteca dello studio. PDF letto sul telefono, pezzi con la pagina, ricerca, i tecnici ricevono i pezzi e devono citare la pagina;
# documento con codice fiscale = riservato in automatico e MAI mandato alle IA online; eliminazione con doppio tocco.
# Server: cd docs && python3 -m http.server 8872
import sys, os, json, tempfile
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
d = tempfile.mkdtemp(); pdf = os.path.join(d, "Regolamento edilizio Testopoli.pdf"); txt = os.path.join(d, "Appunti cliente.txt")
c = canvas.Canvas(pdf)
for t in ["Capo I. Disposizioni generali sul territorio comunale.", "Art. 12. La distanza minima tra pareti finestrate e pareti di edifici antistanti e di 10 metri.", "Art. 30. Le recinzioni non possono superare 2,50 metri di altezza."]:
    c.drawString(60, 760, t); c.drawString(60, 740, "Testo di prova del regolamento con parole sufficienti per essere letto bene."); c.showPage()
c.save()
open(txt, "w").write("Il signor Rossi, codice fiscale RSSMRA80A01B963X, vuole sapere la pergola segreta del giardino zigrinato.")
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey','\"sk-or-finta\"');}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT); ctx.add_init_script("localStorage.setItem('bib_auto','0')")  # v238: la Biblioteca si riempie da sola; qui si prova solo il caricamento a mano
    corpi = []
    def ia(r):
        corpi.append(r.request.post_data or ""); r.fulfill(status=500)
    for h in ["https://openrouter.ai/api/v1/chat/completions", "https://generativelanguage.googleapis.com/**", "https://api.groq.com/**"]: ctx.route(h, ia)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8872/"); pg.wait_for_timeout(1500)
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("!!document.querySelector('#bib-ov')"), "Altro → Biblioteca apre il pannello")
    pg.set_input_files("#bib-file", [pdf, txt]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===2", timeout=60000); pg.wait_for_timeout(300)
    t = pg.inner_text("#bib-ov")
    ok("Regolamento edilizio Testopoli" in t and "3 pagine" in t, "PDF letto: 3 pagine")
    ok("🔒" in t or "contiene dati personali" in t, "il file con un codice fiscale è riservato da solo")
    pg.fill("#bib-q", "distanza pareti finestrate"); pg.press("#bib-q", "Enter"); pg.wait_for_timeout(600)
    r = pg.inner_text("#bib-ov .bib-ris")
    ok("p. 2" in r and "10 metri" in r, f"la ricerca trova la pagina giusta ({r[:80]!r})")
    pg.click("[data-bib-chiedi]"); pg.wait_for_timeout(4000)
    ok(pg.evaluate("document.body.dataset.tab") == "studio", "«Chiedi a un tecnico» va allo Studio")
    q = [x for x in corpi if "pareti finestrate" in x]
    ok(q and "BIBLIOTECA DELLO STUDIO" in q[0] and "p. 2" in q[0] and "Regolamento edilizio Testopoli" in q[0], "l'IA riceve il pezzo con documento e pagina da citare")
    # il riservato non va online
    corpi.clear(); pg.evaluate("chiediAlVolo('Cosa dice degli appunti sulla pergola segreta zigrinata?')"); pg.wait_for_timeout(4000)
    ok(corpi and not any("zigrinato" in x or "RSSMRA80A01B963X" in x for x in corpi), "il documento riservato non va alle IA online")
    # elimina con doppio tocco
    pg.click(".bottom [data-tab=altro]"); pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.click("[data-bib-via] >> nth=0"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelectorAll('#bib-ov .bib-doc').length") == 2 and (pg.evaluate("!!document.querySelector('.pp-ok')") or "Sicuro" in pg.inner_text("#bib-ov")), "il primo tocco chiede conferma")
    pg.click(".pp-ok"); pg.wait_for_timeout(700)
    ok(pg.evaluate("document.querySelectorAll('#bib-ov .bib-doc').length") == 1, "il secondo tocco elimina")
    pg.reload(); pg.wait_for_timeout(1200); pg.evaluate("BIBLIO.apri()"); pg.wait_for_timeout(600)
    ok(pg.evaluate("document.querySelectorAll('#bib-ov .bib-doc').length") == 1, "i documenti restano dopo aver riaperto l'app")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}"); sys.exit(1 if KO else 0)
