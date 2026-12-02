# 🚪 colleghi che entrano da soli + 📣 avviso spontaneo delle novità + ☕ riunione del mattino + ⚖️ agente norme + 🔔 avvisi
import json, time
from playwright.sync_api import sync_playwright
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()); oggi=time.strftime("%Y-%m-%d")
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    web=bool(body.get("tools"))
    if "responsabile della formazione" in sysmsg: log.append("STUDIO web=%s"%web); txt="geometra | Nuovo modello CILA dal 1/1/2027 | N1\nCAFFE | geometra | ingegnere | Dal 2027 cambia il modello CILA: serve la relazione strutturale | N1"
    elif "Sei la REGIA" in sysmsg: log.append("REGIA"); txt=json.dumps({"subito":[{"id":"ingegnere","domanda":"Serve verifica strutturale?"},{"id":"architetto","domanda":"Vincoli paesaggistici?"}],"dopo":[],"opportunita":""})
    elif "AVVISO SPONTANEO" in q: log.append("AVVISO %s web=%s"%(chi,web)); txt="Attenzione, è uscita stamattina la nuova CILA: per questa pratica cambia l'allegato."
    elif "QUADRO" in q: log.append("QUADRO "+chi); txt="Quadro finale."
    else: log.append("RISP "+chi); txt="Risposta di "+chi
    c={"content":{"parts":[{"text":txt}]}}
    if web: c["groundingMetadata"]={"groundingChunks":[{"web":{"uri":"https://www.gazzettaufficiale.it/x","title":"Gazzetta Ufficiale"}}]}
    return r.fulfill(json={"candidates":[c]})
NEWS=[{"id":"n1","titolo":"CILA: nuovo modello unico per la ristrutturazione di ruderi e fabbricati","sintesi":"","link":"https://x.it/1","fonte_nome":"Ministero","pubblicata":ora,"aree":["edilizia"],"normativa":True,"tipo":"ufficiale","nicchia":"edilizia","prof":["geometra"]}]
REG={"norme":{"dpr380/2001":{"k":"dpr380/2001","breve":"D.P.R. 380/2001","nome":"Testo unico edilizia","url":"https://www.normattiva.it/x","n_mod":72,"abrogata":False,"ultima":{"d":oggi,"atto":"DECRETO-LEGGE 1 dicembre 2026, n. 221","art":["art. 6-bis"]},"eventi":[]}},"non_trovate":[]}
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_voce','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['ingegnere'],cliente:'',titolo:'Ristrutturazione ruderi con CILA modello unico',note:'ruderi fabbricati ristrutturazione',stato:'aperta',creata:Date.now(),agg:1,n:1,imm:{}}]));
localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Ristrutturazione dei ruderi con CILA',d:1},{r:'a',fig:'geometra',t:'RELAZIONE\\nAi sensi dell\\'art. 6-bis del D.P.R. 380/2001 si presenta la CILA.',d:1000,doc:'Relazione',az:'relazione',st:'inviato'}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    ctx.route("**/data/norme.json",lambda r:r.fulfill(json=REG))
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev(f"state.news={json.dumps(NEWS)}"); ev("window.studioQuotidiano(true)"); pg.wait_for_timeout(1500)
    print("studio:", log[-1:])
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(400)
    print("caffè:", ev("(document.querySelector('.ass-caffe')||{}).innerText||''").replace("\n"," | ")[:200])
    print("agente norme:", ev("(()=>{const x=[...document.querySelectorAll('.ass-opp')].find(e=>/Agente norme/.test(e.innerText));return x?x.innerText.replace(/\\n/g,' | ').slice(0,200):''})()"))
    c('[data-ass-apri="p1"]'); ev("window._avvisoNovita('p1')"); pg.wait_for_timeout(1500)
    print("avviso:", log[-1], "|", ev("(()=>{const L=[...document.querySelectorAll('.ass-a')];return L[L.length-1].innerText.replace(/\\n/g,' ').slice(0,160)})()"))
    print("opportunità:", ev("(document.querySelector('.ass-opp-i small:last-child, .ass-kbtn small')||{}).innerText||''"))
    ev("(()=>{const i=document.querySelector('#ass-in');i.value='Posso ricostruire il rudere?';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); c('[data-ass-wa=ass-in]')
    pg.wait_for_timeout(9000)
    print("riunione:", [x for x in log if not x.startswith("STUDIO")][-5:])
    print("in chat:", ev("[...document.querySelectorAll('.ass-a')].slice(-6).map(e=>e.innerText.replace(/\\n/g,' ').slice(0,60))"))
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1200); ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-fig="geometra"]'); c('[data-ass-avvisi]'); pg.wait_for_timeout(600)
    print("pannello avvisi:", ev("(document.querySelector('.ass-nuova')||{}).innerText||''").replace("\n"," | ")[:400])
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:", errs); b.close()
