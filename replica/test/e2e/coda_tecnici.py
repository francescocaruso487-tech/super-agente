# v267: la coda «Azioni da approvare» raccoglie anche: proposte delle regole (pratica già scelta), richieste dei tecnici (Sì/Dopo/No) e compiti aperti.
# Server: cd docs && python3 -m http.server 8906
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
PR = [{"id":"p1","fig":"geometra","team":[],"titolo":"Rossi – Villetta","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":2,"ult":"","compiti":[{"t":"Inviare la CILA","ok":False,"d":"2020-01-01"},{"t":"Chiamare il comune","ok":False,"d":""}],"fatti":[]},
      {"id":"p2","fig":"ingegnere","team":[],"titolo":"Bianchi – Capannone","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":0,"ult":"","compiti":[],"fatti":[]}]
MSG = [{"r":"u","t":"ciao","d":1},{"r":"a","fig":"geometra","req":{"tipo":"doc","stato":"attesa","fig":"geometra","mid":"cila"},"t":"📄 Geometra: «Ho i dati per la CILA: la preparo?»","d":2}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));localStorage.setItem('ass_p_p1',JSON.stringify(" + json.dumps(MSG) + "));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto("http://localhost:8906/"); pg.wait_for_timeout(2000)
    r = ev("richiesteTecnici()")
    ok(len(r) == 1 and r[0]["pid"] == "p1" and r[0]["tipo"] == "doc", f"la richiesta del geometra è trovata ({r})")
    ok(ev("Approvazioni.conta()") == 1, "la richiesta conta tra le cose da approvare (Home)")
    # regola → proposta con pratica già scelta
    ev("localStorage.setItem('ass_regole', JSON.stringify([{id:'g1',tipo:'compiti',n:3,nome:'Compiti in scadenza',attiva:true,creata:1}])); 0")
    n = ev("(async()=>{const x=await Regole.valuta(); return x.length})()")
    ok(n == 1, "la regola scatta sul compito scaduto")
    A = ev("JSON.parse(localStorage.getItem('ass_appr')||'{}').p||[]")
    ok(len(A) == 1 and A[0]["dati"]["pid"] == "p1" and "CILA" in A[0]["dati"]["testo"], f"la regola PROPONE di scriverlo nella pratica giusta ({[a['titolo'] for a in A]})")
    ev("(async()=>{await Regole.valuta({ora:Date.now()+864e5*2}); return 1})()")
    ok(len(ev("JSON.parse(localStorage.getItem('ass_appr')).p")) == 1, "lo stesso caso non viene riproposto il giorno dopo")
    ev("Approvazioni.apri()"); pg.wait_for_timeout(400)
    t = pg.inner_text("#appr-ov")
    ok("I tecnici aspettano te (1)" in t and "Ho i dati per la CILA" in t, "sezione «I tecnici aspettano te»")
    ok("Compiti ancora aperti" in t and "Inviare la CILA" in t, "lista dei compiti aperti nelle pratiche")
    ok(pg.evaluate("document.querySelector('#appr-ov select[data-ap-pr]').value") == "p1", "nella proposta la pratica è già selezionata")
    pg.click("[data-ap-rq='p1|1|no']"); pg.wait_for_timeout(600)
    ok(ev("JSON.parse(localStorage.getItem('ass_p_p1'))[1].req.stato") == "no", "«No» risponde al tecnico")
    ok(ev("richiesteTecnici().length") == 0 and "I tecnici aspettano te" not in pg.inner_text("#appr-ov"), "la richiesta sparisce dalla coda")
    pg.click("[data-ap-si]"); pg.wait_for_timeout(500)
    ok("CILA" in ev("JSON.stringify(JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti)"), "approvando, il fatto va nella pratica scelta")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
