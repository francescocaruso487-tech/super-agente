# v269: Incarichi / cervello centrale (IA finta). Server: cd docs && python3 -m http.server 8909
import json
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
PR=[{"id":"p1","fig":"geometra","team":[],"titolo":"Rossi – Capannone","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
INIT=("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche',JSON.stringify("+json.dumps(PR)+"));}")
LUNGO="Serve il permesso di costruire e va verificata la destinazione d'uso (art. 23-ter DPR 380/2001, vedi https://www.normattiva.it). Poi si presenta la pratica e si attende l'esito."
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8909/"); pg.wait_for_timeout(2000); ev=pg.evaluate
    # piano: l'IA propone anche un tecnico che non esiste, un passo senza testo, 6 tecnici
    ev("""window.__c=[];window.__fallisci=null;DossierApi.haIA=()=>true;window.__ctrl=[];DossierApi.controlla=async(t,o)=>{__ctrl.push({evita:o.evita});return window.__dubbio?{esito:'dubbio',punti:['importo da verificare'],mod:'altra'}:{esito:'ok',punti:[],mod:'altra'}};DossierApi.rispondi=async(q,o)=>{
      const s=o.sistema||'';__c.push({q,s:s.slice(0,30),fig:o.fig||''});
      if(s.includes('Dividi')) return {testo:'Ecco: [{"tipo":"biblioteca","cosa":"Cerca le norme sul cambio di destinazione"},{"tipo":"tecnico:geometra","cosa":"Verifica lo stato legittimo"},{"tipo":"tecnico:inesistente","cosa":"Questo non deve esistere"},{"tipo":"tecnico:ingegnere","cosa":"Valuta la parte strutturale","dip":[2]},{"tipo":"tecnico:geometra","cosa":"x"}]',modello:'finto'};
      if(s.includes('capo di uno studio')) return {testo:'COSA FARE PER PRIMO: verificare lo stato legittimo. COSA VERIFICARE: la destinazione. DOVE NON CONCORDANO: nessun punto.',modello:'finto'};
      if(window.__fallisci && o.fig===window.__fallisci) { window.__fallisci_n=(window.__fallisci_n||0)+1; if(window.__fallisci_n<=1) throw new Error('429'); }
      return {testo:'Risposta di '+o.fig+': '+"""+json.dumps(LUNGO)+""",modello:'finto'}};0""")
    ev("document.querySelector('[data-incarichi]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('#inc-q').value='Cliente RSSMRA80A01B963X mario@x.it vuole cambiare la destinazione d uso di un capannone: cosa serve?'; document.querySelector('#inc-q').dispatchEvent(new Event('input',{bubbles:true}))")
    ev("document.querySelector('[data-inc-piano]').click()"); pg.wait_for_timeout(600)
    L=ev("Orchestra._lista()"); ok(len(L)==1,"incarico creato")
    pas=L[0]["passi"]; tip=[x["tipo"] for x in pas]
    ok(tip==["biblioteca","tecnico:geometra","tecnico:ingegnere"],f"piano ripulito (tecnico inesistente e passo senza testo scartati): {tip}")
    ok("tecnico:ingegnere" in tip and pas[2]["dip"]==["s1","s2"],f"dipendenze: l'ingegnere legge Biblioteca e geometra ({pas[2]['dip']})")
    ok(L[0]["stato"]=="pianificato" and ev("__c.filter(x=>x.fig).length")==0,"nessun tecnico chiamato prima dell'avvio")
    ok(all("RSSMRA" not in x["q"] and "mario@x.it" not in x["q"] for x in ev("__c")),"codice fiscale ed email tolti prima di uscire")
    ok("5 richieste" in ev("document.querySelector('[data-inc-vai]').innerText"),"il tasto dice quante richieste costa (con controllore)")
    # esecuzione con l'ingegnere che fallisce una volta
    ev("window.__fallisci='ingegnere';window.__dubbio=true")
    ev("document.querySelector('[data-inc-vai]').click()"); pg.wait_for_timeout(2500)
    L=ev("Orchestra._lista()")[0]; st={x["id"]:x["stato"] for x in L["passi"]}
    ok(st["s1"]=="fatto" and st["s2"]=="fatto" and st["s3"]=="errore",f"un passo fallito resta «errore» ({st})")
    ok(L["stato"]=="incompleto" and L["esito"].startswith("Incompleto: 1 passo"),f"stato calcolato dai passi, non dall'IA ({L['stato']}, {L.get('esito')})")
    ok(len(L["passi"][1]["fonti"])>=1 and "normattiva" in L["passi"][1]["fonti"][0],"fonti raccolte dal testo")
    ok(len(ev("__ctrl"))==1 and ev("__ctrl")[0]["evita"]=="finto","controllore chiamato per il tecnico riuscito, con «evita» = modello che ha scritto")
    ok(L["passi"][1]["ctrl"]["esito"]=="dubbio" and "da verificare" in L["passi"][1]["dubbi"],"dubbio del controllore segnato sul passo")
    prima=len([x for x in ev("__c") if x["fig"]=="geometra"])
    ev("document.querySelector('[data-inc-riprendi]').click()"); pg.wait_for_timeout(2500)
    L=ev("Orchestra._lista()")[0]
    ok(L["stato"]=="finito" and L["esito"].startswith("Completo, ma 2"),f"con un dubbio del controllore non è «Completo» pulito ({L['esito']})")
    ok(len([x for x in ev("__c") if x["fig"]=="geometra"])==prima,"«Riprendi» non ha rifatto i passi già fatti")
    ok("COSA FARE PER PRIMO" in ev("document.querySelector('#inc-ov').innerText"),"sintesi del capo mostrata")
    # passo con risposta troppo corta = errore
    ev("DossierApi.rispondi=async(q,o)=>{const s=o.sistema||'';if(s.includes('Dividi'))return {testo:'[{\"tipo\":\"tecnico:geometra\",\"cosa\":\"Fai il passo unico\"}]'};return {testo:'ok',modello:'f'}};0")
    ev("document.querySelector('[data-inc-lista]').click()"); pg.wait_for_timeout(100)
    ev("document.querySelector('#inc-q').value='Controllare la conformità urbanistica di una veranda chiusa';document.querySelector('#inc-q').dispatchEvent(new Event('input',{bubbles:true}))")
    ev("document.querySelector('[data-inc-piano]').click()"); pg.wait_for_timeout(500)
    ev("document.querySelector('[data-inc-vai]').click()"); pg.wait_for_timeout(1500)
    L=ev("Orchestra._lista()")[-1]
    ok(L["passi"][-1]["stato"]=="errore" and L["stato"]=="incompleto","risposta troppo corta non conta come fatta")
    # proposta alle approvazioni
    ev("document.querySelector('[data-inc-pratica]').click()"); pg.wait_for_timeout(300)
    ok(ev("JSON.parse(localStorage.getItem('ass_appr')||'{}').p?.length")==1 and len(ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti"))==0,"«Salva nella pratica» passa dalle approvazioni, non scrive da solo")
    # incarico rimasto in corso → fermo al caricamento
    ev("localStorage.setItem('ass_incarichi',JSON.stringify([{id:'x1',q:'Prova di ripresa lunga abbastanza',creato:1,stato:'in corso',passi:[{id:'s1',tipo:'biblioteca',chi:'B',cosa:'cerca nei documenti',dip:[],stato:'corso'}],sintesi:''}]))")
    pg.reload(); pg.wait_for_timeout(1800)
    L=pg.evaluate("Orchestra._lista()"); ok(L[0]["stato"]=="fermo" and L[0]["passi"][0]["stato"]=="attesa","incarico lasciato «in corso» diventa «fermo»")
    # modalità riservata: non parte
    pg.evaluate("localStorage.setItem('ass_riservato','true')"); pg.reload(); pg.wait_for_timeout(1800)
    pg.evaluate("document.querySelector('[data-incarichi]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('#inc-q').value='Un lavoro complesso lungo abbastanza per partire';document.querySelector('#inc-q').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.evaluate("document.querySelector('[data-inc-piano]').click()"); pg.wait_for_timeout(300)
    ok("riservata" in pg.evaluate("document.querySelector('#inc-ov').innerText"),"modalità riservata: non prepara il piano")
    pg.evaluate("localStorage.removeItem('ass_riservato')"); pg.reload(); pg.wait_for_timeout(1800)
    # frase libera nella Home
    r=pg.evaluate("Comandi.prova('incarico: ristrutturare un capannone e cambiare la destinazione')")
    ok(r and "Incarichi" in r["titolo"] and "capannone" in pg.evaluate("document.querySelector('#inc-q').value"),"«incarico: …» apre il pannello con il testo")
    # v291: ruoli cercatore e redattore
    R=pg.evaluate("""(()=>{const F=window.DossierApi.figure();const a=F[0].id,b=(F[1]||F[0]).id;
      const P=Orchestra._pulisci([{tipo:'biblioteca',cosa:'cerca nei documenti dello studio'},{tipo:'tecnico:'+a,cosa:'trova le norme che servono alla pratica'},{tipo:'tecnico:'+b,cosa:'scrivi la bozza della relazione',dip:[2],ruolo:'redattore'}],F);
      return P.map(p=>[p.tipo.slice(0,8),p.ruolo||null])})()""")
    ok(R[0][1] is None and R[1][1]=="cercatore" and R[2][1]=="redattore",f"ruoli: la Biblioteca nessuno, il primo tecnico cercatore, chi legge gli altri redattore ({R})")
    ok(not errs,f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else "KO: "+str(KO)); raise SystemExit(1 if KO else 0)
