# v259: bacheca eventi + azioni da approvare. Server: cd docs && python3 -m http.server 8899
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
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8899/"); pg.wait_for_timeout(1800); ev=pg.evaluate
    # bus
    ev("window.__g=[];Eventi.on('prova.*',e=>__g.push(e.tipo));Eventi.on('*',e=>{if(e.tipo==='rotto')throw new Error('x')});Eventi.emit('prova.uno',{testo:'a'});Eventi.emit('altro');Eventi.emit('rotto');Eventi.emit('prova.due');0")
    ok(ev("__g")==["prova.uno","prova.due"],"il bus recapita per prefisso e un ascoltatore che sbaglia non ferma gli altri")
    ok(len(ev("Eventi.ultimi(10)"))>=4,"gli eventi restano sul telefono")
    # proposta
    ev("vaiTab('home')"); ok(not ev("!!document.querySelector('[data-hm-w=approvazioni]')"),"nessun riquadro in Home se non c'è niente da approvare")
    ev("Approvazioni.proponi({da:'Prova',titolo:'Salva la novità X',dettaglio:'dettagli',tipo:'fatto',dati:{testo:'🎯 Novità X'}});0"); pg.wait_for_timeout(300)
    ok(ev("Approvazioni.conta()")==1,"proposta registrata")
    ev("Approvazioni.proponi({da:'Prova',titolo:'Salva la novità X',dettaglio:'dettagli',tipo:'fatto',dati:{testo:'🎯 Novità X'}});0")
    ok(ev("Approvazioni.conta()")==1,"nessun doppione")
    ev("vaiTab('home');HOME.disegna()"); pg.wait_for_timeout(300)
    ok(ev("!!document.querySelector('[data-hm-w=approvazioni] [data-hm-appr]')"),"riquadro «Da approvare» in Home")
    ev("document.querySelector('[data-hm-appr]').click()"); pg.wait_for_timeout(300)
    ok("Salva la novità X" in ev("document.querySelector('#appr-ov').innerText"),"la proposta si vede nel pannello")
    ev("document.querySelector('[data-ap-si]').click()"); pg.wait_for_timeout(500)
    f=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.map(x=>x.t)"); ok(f==["🎯 Novità X"],"approvata: il fatto è nella pratica")
    ok(ev("Approvazioni.conta()")==0 and ev("Approvazioni._lista().s[0].esito")=="approvata","esce dalla coda ed entra nello storico")
    ok("pratica.fatto" in str(ev("Eventi.ultimi(10)")) and "approvazione.ok" in str(ev("Eventi.ultimi(10)")),"eventi pratica.fatto e approvazione.ok nella bacheca")
    # rifiuto
    ev("Approvazioni.proponi({da:'Prova',titolo:'Altra azione',tipo:'fatto',dati:{testo:'NO'}});0"); ev("document.querySelector('[data-ap-no]').click()"); pg.wait_for_timeout(300)
    ok(len(ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti"))==1 and ev("Approvazioni._lista().s[0].esito")=="rifiutata","rifiutata: non succede niente")
    # tipo sconosciuto
    ev("Approvazioni.proponi({da:'Prova',titolo:'Tipo strano',tipo:'boh',dati:{}});0"); ev("document.querySelector('[data-ap-si]').click()"); pg.wait_for_timeout(300)
    ok(ev("Approvazioni._lista().s[0].esito")=="non riuscita","un'azione sconosciuta non riesce e lo dice")
    # missione importante → proposta
    ev("DossierApi.haIA=()=>true;DossierApi.rispondi=async()=>({testo:'IMPORTANTE: SI\\nSINTESI: Nuovo bando.\\nFONTI:\\nhttps://x.gov.it/b',modello:'finto',web:[]});0")
    ev("(async()=>{const m=Missioni.aggiungi('bandi efficientamento Campania','g1');await Missioni.esegui(m.id,true)})()"); pg.wait_for_timeout(800)
    ok(ev("Approvazioni.conta()")==1,"una missione importante propone di salvare la novità")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
