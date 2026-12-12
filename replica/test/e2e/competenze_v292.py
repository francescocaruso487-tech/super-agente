# v292: firma qualificata (Cosmo v9, JSIGN3) e apertura partita IVA online. Server: cd docs && python3 -m http.server 8917
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8917/"); pg.wait_for_timeout(2500)
    C = lambda i, v: pg.evaluate("([i,v])=>CALCOLI.CALC.find(c=>c.id===i).calc(v)", [i, v]).replace("\xa0", " ")
    h = C("firmaqual", {"disp": "Cosmo v9", "conf": "31/12/2025", "cert": ""})
    ok("SCADUTA" in h and "Cosmo v9" in h, "Cosmo v9 (31/12/2025) risulta scaduto")
    h = C("firmaqual", {"disp": "JSIGN3", "conf": "29/06/2026", "cert": "01/01/2030"})
    ok("SCADUTA" in h and "valido ancora" in h, "JSIGN3 (29/06/2026) scaduto, certificato ancora valido")
    h = C("firmaqual", {"disp": "Altro", "conf": "31/12/2099", "cert": ""})
    ok("Ancora conforme" in h and "SCADUTA" not in h, "data futura: ancora conforme")
    ok("gg/mm/aaaa" in C("firmaqual", {"disp": "Altro", "conf": "boh", "cert": ""}), "data non valida: messaggio chiaro")
    h = C("apriva", {"chi": "Società o ente", "att": "x", "accesso": "SPID", "albo": "No"}); ok("AA7/10" in h, "società: AA7/10")
    h = C("apriva", {"chi": "Persona fisica / lavoratore autonomo", "att": "perizie", "accesso": "SPID", "albo": "Sì"}); ok("AA9/12" in h and "30 giorni" in h, "persona fisica: AA9/12 e 30 giorni")
    ok(pg.evaluate("['firmaqual','apriva'].every(k=>MODELLI[k]&&MODELLI[k].sez&&GUIDE[k]&&GUIDE[k].passi.length>=4)"), "modelli con guida «Come si fa»")
    ok(pg.evaluate("MODELLI.firmaqual.per.includes('digitale')&&MODELLI.apriva.per.includes('perito')"), "assegnati a Esperto digitale e Perito")
    ok(pg.evaluate("NOVITA_OPERATIVE.filter(x=>/Cosmo v9/.test(x.t)&&/JSIGN3/.test(x.t)&&x.per.includes('digitale')&&/NON ricontrollata/.test(x.fonte)).length===1&&NOVITA_OPERATIVE.filter(x=>/PARTITA IVA/.test(x.t)&&x.per.includes('perito')).length===1"), "istruzioni per l'assistente presenti e dichiarate non ricontrollate")
    ok(pg.evaluate("CALCOLI.CALC.find(c=>c.id==='firmaqual').per.includes('digitale')"), "strumento assegnato")
    ok(not errs, "nessun errore JS: " + str(errs[:2]))
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
