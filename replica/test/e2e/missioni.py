# v258: Missioni. Server: cd docs && python3 -m http.server 8898
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8898/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("window.__r='IMPORTANTE: SI\\nSINTESI: Nuovo bando da 5 milioni.\\nFONTI:\\nhttps://esempio.gov.it/bando';window.__c=0;DossierApi.haIA=()=>true;DossierApi.rispondi=async(q,o)=>{__c++;return {testo:__r,modello:'finto',web:[]}};0")
    ev("document.querySelector('[data-missioni]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('#mis-t').value='bandi efficientamento energetico Campania'; document.querySelector('[data-mis-add]').click()"); pg.wait_for_timeout(200)
    ok(len(ev("Missioni._lista()"))==1,"missione aggiunta")
    ev("document.querySelector('[data-mis-ora]').click()"); pg.wait_for_timeout(600)
    h=ev("Missioni._lista()[0].storia[0]"); ok(h["esito"]=="importante" and h["links"],"«sì» con link = importante")
    ev("window.__r='IMPORTANTE: SI\\nSINTESI: Pare che ci sia una novità.\\nFONTI:\\nnessuna';0"); ev("document.querySelector('[data-mis-ora]').click()"); pg.wait_for_timeout(600)
    ok(ev("Missioni._lista()[0].storia[0].esito")=="verificare","«sì» senza link NON è importante (da verificare)")
    ev("window.__r='IMPORTANTE: NO\\nSINTESI: Niente di nuovo.\\nFONTI:';0"); ev("document.querySelector('[data-mis-ora]').click()"); pg.wait_for_timeout(600)
    ok(ev("Missioni._lista()[0].storia[0].esito")=="niente" and ev("Missioni._lista()[0].storia.length")==3,"«no» = niente di nuovo, tutti i controlli nel registro")
    # scadenza
    ok(ev("Missioni.scaduta({attiva:true,f:'g1',ult:Date.now()-26*3600e3},new Date())")==True,"giornaliera scaduta dopo 26 ore")
    ok(ev("Missioni.scaduta({attiva:true,f:'g1',ult:Date.now()-3600e3},new Date())")==False,"giornaliera non scaduta dopo 1 ora")
    ok(ev("Missioni.scaduta({attiva:false,f:'g1',ult:0},new Date())")==False,"in pausa non parte")
    lun=ev("(()=>{const d=new Date();d.setDate(d.getDate()+((8-d.getDay())%7||7));d.setHours(9,0,0,0);return d.getTime()})()")
    ok(ev("(t)=>Missioni.scaduta({attiva:true,f:'s1',ult:0},new Date(t))",lun)==True and ev("(t)=>Missioni.scaduta({attiva:true,f:'s1',ult:0},new Date(t+86400000))",lun)==False,"«ogni lunedì» scade solo di lunedì")
    # riservato
    ev("localStorage.setItem('ass_riservato','true');__c=0;0"); ev("document.querySelector('[data-mis-ora]').click()"); pg.wait_for_timeout(300)
    ok(ev("__c")==0,"con la modalità riservata non parte")
    # tetto giornaliero
    ev("localStorage.removeItem('ass_riservato');localStorage.setItem('ass_miss_cap',JSON.stringify({g:(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})(),n:4}));__c=0;0")
    ev("(()=>{const L=Missioni._lista();L[0].ult=0;L[0].f='g1';L[0].attiva=true;localStorage.setItem('ass_missioni',JSON.stringify(L))})()")
    ev("Missioni.giro()"); pg.wait_for_timeout(300); ok(ev("__c")==0,"dopo 4 controlli al giorno il giro automatico si ferma")
    # ufficio H24: risultato ritirato dall'app
    ev("(()=>{const L=Missioni._lista();L[0].ult=0;localStorage.setItem('ass_missioni',JSON.stringify(L));localStorage.removeItem('ass_appr')})()")
    mid=ev("Missioni._lista()[0].id")
    r1=ev("(m)=>Missioni.applicaH24({mid:m,esito:'importante',testo:'Bando dall\\'ufficio',links:['https://x.gov.it/b'],mod:'cf',d:1234567890000})",mid)
    ok(r1 is True and ev("Missioni._lista()[0].storia[0].h24")==True and ev("Approvazioni.conta()")==1,"risultato dell'ufficio H24: registro + proposta da approvare")
    ok(ev("(m)=>Missioni.applicaH24({mid:m,esito:'importante',testo:'x',links:[],d:1234567890000})",mid) is False,"lo stesso risultato non si applica due volte")
    ok(ev("(m)=>Missioni.perH24().find(x=>x.id===m).ult>0",mid),"l'ultimo controllo dell'ufficio aggiorna la missione")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
