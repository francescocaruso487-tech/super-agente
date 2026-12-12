# v253: Dossier a più tecnici (IA finta). Server: cd docs && python3 -m http.server 8896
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
    pg.goto("http://localhost:8896/"); pg.wait_for_timeout(2000); ev=pg.evaluate
    ev("window.__chiamate=[];DossierApi.rispondi=async(q,o)=>{__chiamate.push({q,s:o.sistema.slice(0,40)});return {testo:o.sistema.includes('capo di uno studio')?'CONCORDANO su: serve un titolo edilizio.\\nDIVERGONO su: tempi.':'Risposta del tecnico su '+q.slice(0,20),modello:'finto'}};0")
    ev("document.querySelector('[data-dossier]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('#dos-q').value='Cliente RSSMRA80A01B963X vuole trasformare un magazzino in due appartamenti e venderli: cosa serve? mario@x.it'; document.querySelector('#dos-q').dispatchEvent(new Event('input',{bubbles:true}))")
    ev("document.querySelector('[data-dos-prop]').click()"); pg.wait_for_timeout(200)
    n=ev("Dossier._stato.sel.length"); ok(n>=2,f"tecnici proposti ({n})")
    ev("document.querySelector('[data-dos-vai]').click()"); pg.wait_for_timeout(1500)
    c=ev("__chiamate"); ok(len(c)==n+1,f"una chiamata per tecnico più la sintesi ({len(c)})")
    ok(all("RSSMRA" not in x["q"] and "mario@x.it" not in x["q"] for x in c),"codice fiscale ed email tolti prima di uscire")
    ok("CONCORDANO" in ev("document.querySelector('#dos-ov').innerText"),"la sintesi del capo è mostrata")
    with pg.expect_download() as d: ev("document.querySelector('[data-dos-scarica]').click()")
    ok("DOSSIER A PIÙ TECNICI" in open(d.value.path(),encoding="utf-8").read(),"scarico")
    ev("document.querySelector('[data-dos-fatto]').click()"); pg.wait_for_timeout(300)
    ok(len(ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti"))==0,"non scrive da solo: prima passa dalle approvazioni")
    ok(ev("JSON.parse(localStorage.getItem('ass_appr')||'{}').p?.length")==1,"proposta «Salva il dossier» nella coda")
    ev("(async()=>{const p=JSON.parse(localStorage.getItem('ass_appr')).p[0]; await Approvazioni.decidi(p.id,true,JSON.parse(localStorage.getItem('ass_pratiche'))[0].id); return 1})()"); pg.wait_for_timeout(500)
    ok(len(ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti"))==1,"dopo l'approvazione è tra i fatti")
    ok(len(ev("JSON.parse(localStorage.getItem('ass_dossier'))"))==1,"dossier salvato")
    # modalità riservata: non parte
    ev("localStorage.setItem('ass_riservato','true')"); ev("__chiamate.length=0; document.querySelector('[data-dos-nuovo]').click()")
    ev("document.querySelector('#dos-q').value='Una domanda lunga abbastanza per partire davvero'; document.querySelector('#dos-q').dispatchEvent(new Event('input',{bubbles:true}))")
    ev("Dossier._stato.sel=['geometra','avvocato']; document.querySelector('[data-dos-vai]').click()"); pg.wait_for_timeout(400)
    ok(ev("__chiamate.length")==0 and "riservata" in ev("document.querySelector('#dos-ov').innerText"),"con la modalità riservata non esce niente")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
