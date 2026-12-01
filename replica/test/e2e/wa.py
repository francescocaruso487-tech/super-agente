import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); q=body["contents"][-1]["parts"][-1]["text"]; log.append(q[:40])
    if "Conduci il COLLOQUIO" in q: txt=json.dumps({"risposta":"Buongiorno Pasquale, le faccio due domande.","modelli":["assunzione"],"domande":[{"mid":"","k":"","q":"Per quando serve il lavoratore?"},{"mid":"","k":"","q":"Che mansione farà?"}],"colleghi":[]})
    else: txt="Quadro finale ok."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,pending:false,getVoices:()=>[],speak:(u)=>{setTimeout(()=>u.onend&&u.onend(),5)},cancel:()=>{}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};
window.__frasi=["Buongiorno sono Pasquale Manna devo assumere un operaio","entro domani mattina"];
window.SpeechRecognition=window.webkitSpeechRecognition=function(){const r=this;r.start=()=>{const f=window.__frasi.shift();setTimeout(()=>{if(f)r.onresult({resultIndex:0,results:[Object.assign([{transcript:f}],{isFinal:true})]})},100)};r.stop=()=>{setTimeout(()=>r.onend&&r.onend(),50)}};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(400)
    print("nav h:",pg.evaluate("document.querySelector('nav.bottom').getBoundingClientRect().height"), pg.evaluate("innerHeight-document.querySelector('nav.bottom').getBoundingClientRect().top"))
    btn=lambda i: pg.evaluate(f"document.querySelector('[data-ass-wa={i}]').getAttribute('aria-label')")
    c=lambda s: (pg.evaluate(f"document.querySelector('{s}').click()"), pg.wait_for_timeout(500))
    print("1:",btn("ass-acc-in")); c('[data-ass-wa="ass-acc-in"]'); print("2 registra:",btn("ass-acc-in"))
    c('[data-ass-wa="ass-acc-in"]'); print("3 dopo stop:",btn("ass-acc-in"), "| testo:",pg.evaluate("document.querySelector('#ass-acc-in').value"), "| richieste IA:",len(log))
    c('[data-ass-wa="ass-acc-in"]'); pg.wait_for_timeout(2000); print("4 inviato, richieste IA:",len(log))
    c('[data-ass-wa="ass-in"]'); c('[data-ass-wa="ass-in"]'); print("5 risposta dettata:",pg.evaluate("document.querySelector('#ass-in').value"),"| bottone:",btn("ass-in"))
    pg.fill("#ass-in","entro domani mattina alle 7"); pg.wait_for_timeout(200); c('[data-ass-wa="ass-in"]'); pg.wait_for_timeout(800)
    print(pg.evaluate("[...document.querySelectorAll('.ass-u,.ass-a .ass-chi + *')].map(e=>e.innerText.slice(0,50))"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v105-whatsapp.png")
    print("errori:",errs); b.close()
