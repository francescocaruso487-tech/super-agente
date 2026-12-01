import json
from playwright.sync_api import sync_playwright
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); q=body["contents"][-1]["parts"][-1]["text"]
    if "Conduci il COLLOQUIO" in q: txt=json.dumps({"risposta":"Buongiorno, le faccio due domande.","modelli":["assunzione"],"domande":[{"mid":"","k":"","q":"Per quando serve il lavoratore?"}],"colleghi":[]})
    else: txt="Quadro finale ok."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,pending:false,getVoices:()=>[],speak:(u)=>{setTimeout(()=>u.onend&&u.onend(),5)},cancel:()=>{}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};
window.__starts=0;window.__frasi=["Buongiorno, sono Pasquale Manna. Devo assumere un operaio per il cantiere di domani","Entro domani mattina"];
window.SpeechRecognition=window.webkitSpeechRecognition=function(){const r=this;r.start=()=>{window.__starts++;const f=window.__frasi.shift();setTimeout(()=>{if(f)r.onresult({resultIndex:0,results:[Object.assign([{transcript:f}],{isFinal:true})]})},100)};r.stop=()=>{setTimeout(()=>r.onend&&r.onend(),50)}};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Pasquale Manna Devo',tipo:'privato'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'lavoro',team:[],cliente:'c1',titolo:'Pasquale Manna Devo – fare',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:''}]));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(400)
    c=lambda s: (pg.evaluate(f"document.querySelector('{s}').click()"), pg.wait_for_timeout(500))
    c('[data-ass-mic="ass-acc-in"]'); print("bottone durante:",pg.evaluate("document.querySelector('[data-ass-mic=ass-acc-in]').innerText"))
    c('[data-ass-mic="ass-acc-in"]'); pg.wait_for_timeout(2500)
    print("cliente/pratica:",pg.evaluate("document.querySelector('.ass-ph') && document.querySelector('.ass-ph').innerText"))
    print("nomi in rubrica:",pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).map(c=>c.nome)"))
    c('[data-ass-mic="ass-in"]'); c('[data-ass-mic="ass-in"]'); pg.wait_for_timeout(2500)
    print("avvii microfono:",pg.evaluate("window.__starts"))
    print(pg.evaluate("[...document.querySelectorAll('.ass-u,.ass-a .ass-chi,.ass-verb')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,60))"))
    pg.evaluate("document.querySelector('#ass-in').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300); pg.screenshot(path="/home/claude/super-agente/replica/screens/v104-scrivi.png")
    # salvataggio cliente
    pg.evaluate("window.aggiornaStudio()")
    print("errori:",errs); b.close()
