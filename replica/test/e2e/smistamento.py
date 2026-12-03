# 📣 smistamento automatico: niente pulsanti, la segreteria decide, il tecnico scrive da solo (anche su pratica archiviata) + notifica
import json, time
from playwright.sync_api import sync_playwright
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
log=[]; ntfy=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    if "segreteria tecnica" in sysmsg: log.append("SMISTA"); txt="P1 | N1 | Il nuovo modulo CILA cambia gli allegati della pratica\nP2 | N1 | La sanatoria già presentata può usare la nuova tolleranza"
    elif "responsabile della formazione" in sysmsg: txt="NESSUNA"
    elif "AVVISO SPONTANEO" in q: log.append("AVVISO "+chi+(" arch" if "archiviata" in q else "")); txt="Attenzione, è uscita la nuova CILA: per questa pratica cambia l'allegato B."
    else: txt="ok"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
def nt(r): ntfy.append(r.request.headers.get("title","")); r.fulfill(json={})
NEWS=[{"id":"n1","titolo":"CILA: nuovo modulo unico nazionale","sintesi":"","link":"https://x.it/1","fonte_nome":"Ministero","pubblicata":ora,"aree":["edilizia"],"normativa":True,"tipo":"ufficiale","nicchia":"edilizia","prof":["geometra"]},
 {"id":"n2","titolo":"Oltre la semplice demolizione: tecniche avanzate e gestione del cantiere","sintesi":"","link":"https://x.it/2","fonte_nome":"QuiFinanza","pubblicata":ora,"aree":["edilizia"],"nicchia":"edilizia"}]
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_voce','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Ristrutturazione con CILA in via Roma',note:'cila ristrutturazione',stato:'aperta',creata:Date.now(),agg:2,n:1,imm:{comune:'Caserta'}},{id:'p2',fig:'geometra',team:[],cliente:'',titolo:'Sanatoria veranda 2025',note:'sanatoria',stato:'archiviata',creata:Date.now(),agg:1,n:1,imm:{}}]));
localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Ristrutturazione con CILA',d:1}]));localStorage.setItem('ass_p_p2',JSON.stringify([{r:'u',t:'Sanatoria veranda',d:1}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.route("**/ntfy.sh/**",nt); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev(f"state.news={json.dumps(NEWS)}"); ev("window._smistamento(true)"); pg.wait_for_timeout(5000)
    print("chiamate:", log)
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(400)
    print("avvisi salvati:", ev("JSON.parse(localStorage.getItem('ass_pratiche')).map(x=>x.id+':'+(x.nuoviAvvisi||0))"))
    print("riquadro novità con pulsanti:", ev("!!document.querySelector('[data-ass-oppchiedi],[data-ass-oppno]')"))
    print("segni 📣 in elenco:", ev("[...document.querySelectorAll('.ass-opp-b')].map(e=>e.innerText)"))
    ev("document.querySelector('[data-ass-apri=\"p1\"]').click()"); pg.wait_for_timeout(500)
    print("chat p1:", ev("(()=>{const L=[...document.querySelectorAll('.ass-a')];return L.length?L[L.length-1].innerText.replace(/\\n/g,' ').slice(0,120):''})()"))
    print("segno azzerato:", ev("JSON.parse(localStorage.getItem('ass_pratiche')).find(x=>x.id==='p1').nuoviAvvisi||0"))
    print("p2 archiviata ha il messaggio:", ev("JSON.parse(localStorage.getItem('ass_p_p2')).some(m=>m.novita==='n1')"))
    print("notifiche:", ntfy)
    print("errori:", errs); b.close()
