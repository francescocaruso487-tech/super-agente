# v250: calcoli tracciabili (relazione + fatto nella pratica). Server: cd docs && python3 -m http.server 8893
import json
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
PR=[{"id":"p1","fig":"geometra","team":[],"titolo":"Rossi – Capannone","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
INIT=("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche',JSON.stringify("+json.dumps(PR)+"));}")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8893/"); pg.wait_for_timeout(2000); ev=pg.evaluate
    ev("window._calcAperto='mutuo'; document.body.insertAdjacentHTML('beforeend','<div id=cx>'+CALCOLI.render()+'</div>')")
    ev("(()=>{const b=document.querySelector('#cx [data-calcbox]');b.querySelector('[data-cf=cap]').value='150000';b.querySelector('[data-cf=cap]').dispatchEvent(new Event('input',{bubbles:true}))})()"); pg.wait_for_timeout(300)
    r=ev("CALCOLI.relazione('mutuo')")
    ok(r and r["nome"] and any(x["v"]=="150000" for x in r["dati"]) and "727" in r["ris"].replace(".",""),"la relazione contiene dati e risultato")
    with pg.expect_download() as d: ev("document.querySelector('#cx [data-calc-rel=scarica]').click()")
    t=open(d.value.path(),encoding="utf-8").read()
    ok("RELAZIONE DI CALCOLO" in t and "150000" in t and "Stima fatta" in t,"il file scaricato ha dati, risultato e avvertenza")
    ev("document.querySelector('#cx [data-calc-rel=pratica]').click()"); pg.wait_for_timeout(300)
    f=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.map(x=>x.t)")
    ok(len(f)==1 and "🧮" in f[0] and "727" in f[0].replace(".",""),"messo tra i fatti della pratica")
    ok(len(ev("JSON.parse(localStorage.getItem('calc_storia'))"))==2,"storico dei calcoli salvato")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
