# v341: Cestino delle pratiche (30 giorni, recupero)
# uso: server su 8935: cd docs && python3 -m http.server 8935
import json
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
PR=[{"id":"p1","fig":"geometra","team":[],"titolo":"Rossi – Bagno","note":"","stato":"aperta","creata":1,"agg":1,"n":1,"ult":"","compiti":[]}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('bib_auto','0');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche',JSON.stringify("+json.dumps(PR)+"));localStorage.setItem('ass_p_p1','CHAT');}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8935/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Cestino.metti(JSON.parse(localStorage.getItem('ass_pratiche'))[0],'CHAT')"); pg.evaluate("localStorage.setItem('ass_pratiche','[]')")
    ok(pg.evaluate("Cestino.lista().length")==1,"la pratica eliminata va nel cestino")
    pg.evaluate("Cestino.apri()"); pg.wait_for_timeout(300)
    ok("Rossi" in pg.evaluate("document.getElementById('cst-ov').innerText"),"il cestino la mostra")
    pg.evaluate("localStorage.setItem('ass_cestino',JSON.stringify(Cestino.lista().map(x=>({...x,d:Date.now()-40*864e5}))));Cestino.pulisci()")
    ok(pg.evaluate("Cestino.lista().length")==0,"dopo 30 giorni la pratica esce dal cestino")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
