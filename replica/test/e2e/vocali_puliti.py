# v171: vocali puliti: a Google arriva solo il testo del messaggio (niente istruzioni sul tono lette ad alta voce), niente prologhi «Interviene…». Prima: v166 vocali a tocco come WhatsApp: la voce non parte da sola; tocchi ▶ e poi continua coi colleghi dopo. Prima: Mentre un collega "parla" (voce simulata) gli altri aspettano in coda nel lettore in alto.
import json
from playwright.sync_api import sync_playwright
log=[]; tts=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url:
        import base64,struct
        tts.append(json.loads(r.request.post_data)["contents"][0]["parts"][0]["text"])
        pcm=b"".join(struct.pack("<h",16000) for _ in range(2400))
        return r.fulfill(json={"candidates":[{"content":{"parts":[{"inlineData":{"mimeType":"audio/L16;codec=pcm;rate=24000","data":base64.b64encode(pcm).decode()}}]}}]})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    if "QUADRO" in q: log.append("QUADRO "+chi); txt="Quadro finale. Primo passo. Secondo passo."
    elif "Sei la REGIA" in sysmsg: log.append("REGIA"); txt=json.dumps({"subito":[{"id":"notaio","domanda":"Serve un atto?"},{"id":"geometra","domanda":"Le planimetrie sono conformi?"}],"dopo":[],"opportunita":""})
    else: log.append("RISP "+chi); txt="Risposta di "+chi+". Seconda frase della risposta. Terza frase."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
# voce del telefono finta: ogni frase dura 700 ms
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('auto'));localStorage.setItem('ass_voce','true');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}
(()=>{let cur=null,tm=null;const ss={speaking:false,pending:false,paused:false,onvoiceschanged:null,getVoices:()=>[],speak(u){window.__parlate=(window.__parlate||0)+1;(window.__testi=window.__testi||[]).push(u.text);ss.speaking=true;cur=u;tm=setTimeout(()=>{ss.speaking=false;cur=null;u.onend&&u.onend({})},700)},cancel(){clearTimeout(tm);if(cur){const u=cur;cur=null;ss.speaking=false;u.onerror&&u.onerror({error:'interrupted'})}},pause(){},resume(){},addEventListener(){}};Object.defineProperty(window,'speechSynthesis',{value:ss,configurable:true});})();"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Sono Mario Bianchi, devo vendere la casa ereditata"); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(8000)
    pg.click("#studio-box .ass-vn-b"); pg.wait_for_timeout(5000)
    print("a Google (voce Gemini):", tts[:3])
    print("prologo letto?", any(("tono" in t or "Leggi in italiano" in t or "Interviene" in t) for t in tts))
    # voce del telefono
    pg.evaluate("localStorage.setItem('ass_vimp',JSON.stringify({motore:'tel'}))"); pg.click("#studio-box .ass-vn-b"); pg.wait_for_timeout(1500)
    print("voce telefono:", pg.evaluate("(window.__testi||[]).slice(0,3)"))
    print("errori:",errs); b.close()
