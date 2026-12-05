# v166: vocali a tocco come WhatsApp: la voce non parte da sola; tocchi ▶ e poi continua coi colleghi dopo. Prima: Mentre un collega "parla" (voce simulata) gli altri aspettano in coda nel lettore in alto.
import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    if "QUADRO" in q: log.append("QUADRO "+chi); txt="Quadro finale. Primo passo. Secondo passo."
    elif "Sei la REGIA" in sysmsg: log.append("REGIA"); txt=json.dumps({"subito":[{"id":"notaio","domanda":"Serve un atto?"},{"id":"geometra","domanda":"Le planimetrie sono conformi?"}],"dopo":[],"opportunita":""})
    else: log.append("RISP "+chi); txt="Risposta di "+chi+". Seconda frase della risposta. Terza frase."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
# voce del telefono finta: ogni frase dura 700 ms
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('auto'));localStorage.setItem('ass_voce','true');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_vimp',JSON.stringify({motore:'tel'}));localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}
(()=>{let cur=null,tm=null;const ss={speaking:false,pending:false,paused:false,onvoiceschanged:null,getVoices:()=>[],speak(u){window.__parlate=(window.__parlate||0)+1;ss.speaking=true;cur=u;tm=setTimeout(()=>{ss.speaking=false;cur=null;u.onend&&u.onend({})},700)},cancel(){clearTimeout(tm);if(cur){const u=cur;cur=null;ss.speaking=false;u.onerror&&u.onerror({error:'interrupted'})}},pause(){},resume(){},addEventListener(){}};Object.defineProperty(window,'speechSynthesis',{value:ss,configurable:true});})();"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Sono Mario Bianchi, devo vendere la casa ereditata"); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(8000)
    def st(): return pg.evaluate("({n:document.querySelectorAll('#studio-box .ass-a').length, vn:[...document.querySelectorAll('#studio-box .ass-vn')].map(e=>e.innerText.replace(/\\n/g,' ')), bar:((document.querySelector('#ass-lbar')||{}).innerText||'').replace(/\\n/g,' | ').slice(0,140), parlate:window.__parlate||0})")
    s=st(); print("dopo 8s, senza toccare:",s)
    pg.screenshot(path="/mnt/project-files/riunioni-leggibili/vocali-a-tocco.png")
    pg.click("#studio-box .ass-vn-b"); 
    prev=None
    for k in range(24):
        pg.wait_for_timeout(500); s=st(); x=(s["n"],s["bar"][:50],s["parlate"])
        if x!=prev: print(" ",x)
        prev=x
    print("fine:",st()["vn"])
    print("errori:",errs); b.close()
