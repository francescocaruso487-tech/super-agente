import json,base64,struct,math
from playwright.sync_api import sync_playwright
pcm=b"".join(struct.pack("<h",int(8000*math.sin(i/10))) for i in range(4800)); B=base64.b64encode(pcm).decode()
log=[]; state={"tts":0}
def route(r):
    u=r.request.url
    if r.request.method=="GET":
        return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-3.1-flash-tts-preview","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-2.5-pro-preview-tts","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in u:
        state["tts"]+=1; body=json.loads(r.request.post_data); log.append(("TTS",u.split("models/")[1].split(":")[0],body["generationConfig"]["speechConfig"]["voiceConfig"]["prebuiltVoiceConfig"]["voiceName"]))
        if state["tts"]>=3: return r.fulfill(status=429,json={"error":{"message":"quota"}})
        return r.fulfill(json={"candidates":[{"content":{"parts":[{"inlineData":{"mimeType":"audio/L16;codec=pcm;rate=24000","data":B}}]}}]})
    log.append(("TXT",)); return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Serve la **SCIA** (art. 22 D.P.R. 380/2001), costo circa € 1.000.\n- documento 1\n- documento 2"}]}}]})
INIT="""window.__det=[];Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,pending:false,getVoices:()=>[{lang:'it-IT',name:'Google italiano',localService:false}],speak:(u)=>{window.__det.push(u.text);setTimeout(()=>u.onend&&u.onend(),10)},cancel:()=>{}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};localStorage.setItem('ass_auto','false');"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): pg.evaluate(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova voce"); c('[data-ass-crea]')
    for q in ["Domanda uno","Domanda due","Domanda tre"]:
        pg.fill("#ass-in",q); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print(log)
    print("voce telefono usata per:",pg.evaluate("window.__det.map(x=>x.slice(0,80))"))
    print("pannello:",pg.evaluate("document.querySelector('.ass-vimp summary').innerText"))
    print("errori:",errs); b.close()
