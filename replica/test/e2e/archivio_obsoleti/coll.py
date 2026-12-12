import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    if "Conduci il COLLOQUIO" in q:
        log.append("COLLOQUIO "+chi)
        if chi=="Geometra": t={"risposta":"Buongiorno, per il cortile e l'allaccio in fogna serve una pratica edilizia. Le faccio qualche domanda.","modelli":["cila"],"domande":[{"mid":"cila","k":"zona","q":"In quale zona urbanistica si trova la casa?"},{"mid":"","k":"","q":"Il cortile sarà pavimentato?"}],"colleghi":[{"id":"ambiente","motivo":"allaccio fognario e scavo"}]}
        else: t={"risposta":"Per l'allaccio servono pochi dati.","modelli":["terre"],"domande":[{"mid":"terre","k":"volume","q":"Quanti metri cubi di scavo prevede?"}],"colleghi":[]}
        txt="```json\n"+json.dumps(t,ensure_ascii=False)+"\n```"
    elif "QUADRO" in q: log.append("QUADRO"); txt="Quadro: facciamo la CILA e la domanda di allaccio.\nCOMPITO: geometra | Preparare CILA | 7 giorni\nCOMPITO: ambiente | Domanda allaccio | 10 giorni"
    elif "VERBALE" in q: log.append("VERBALE"); txt="Verbale.\nCOMPITO: geometra | Rilievo | 3 giorni"
    else: log.append("ALTRO "+chi); txt="ok"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""window.__det=[];Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,pending:false,getVoices:()=>[],speak:(u)=>{window.__det.push(u.text);setTimeout(()=>u.onend&&u.onend(),5)},cancel:()=>{}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};
window.__frasi=["Nuovo cliente Mario Rossi, casa in via Roma 15 a Marcianise foglio 12 particella 345. Devo fare l'immissione in fogna per il nuovo cortile","Zona B2 di completamento","Sì, in autobloccanti","Circa 30 metri cubi","fine riunione"];
window.SpeechRecognition=window.webkitSpeechRecognition=function(){const r=this;r.start=()=>{const f=window.__frasi.shift();setTimeout(()=>{if(f){r.onresult({resultIndex:0,results:[Object.assign([{transcript:f}],{isFinal:true})]})}r.onend&&r.onend()},150)};r.stop=()=>{}};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ass-nuovovoce]').click()"); pg.wait_for_timeout(14000)
    print(log)
    print(pg.evaluate("[...document.querySelectorAll('.ass-u,.ass-a .ass-chi,.ass-verb')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,75))"))
    pr=pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0]"); print("moduli:",pr.get("moduli"),"note:",pr.get("note"),"compiti:",len(pr.get("compiti",[])))
    print("letto:",[x[:50] for x in pg.evaluate("window.__det")])
    pg.evaluate("window.scrollTo(0,0)"); pg.screenshot(path="/home/claude/super-agente/replica/screens/v102-colloquio.png", full_page=True)
    print("errori:",errs); b.close()
