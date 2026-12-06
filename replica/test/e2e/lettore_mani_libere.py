# v162: conversazione continua (microfono finto) e riunione con i colleghi letta a voce, un parere alla volta.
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
(()=>{let cur=null,tm=null;const ss={speaking:false,pending:false,paused:false,onvoiceschanged:null,getVoices:()=>[],speak(u){ss.speaking=true;cur=u;tm=setTimeout(()=>{ss.speaking=false;cur=null;u.onend&&u.onend({})},700)},cancel(){clearTimeout(tm);if(cur){const u=cur;cur=null;ss.speaking=false;u.onerror&&u.onerror({error:'interrupted'})}},pause(){},resume(){},addEventListener(){}};Object.defineProperty(window,'speechSynthesis',{value:ss,configurable:true});
window.__avvii=0;window.__frasi=['Quanto costa la successione?','basta'];
class FSR{start(){window.__avvii++;const me=this;const f=window.__frasi.shift();if(!f){return}setTimeout(()=>{me.onresult&&me.onresult({results:[Object.assign([{transcript:f}],{isFinal:true})]})},400)}stop(){setTimeout(()=>this.onend&&this.onend(),50)}abort(){this.stop()}}
window.webkitSpeechRecognition=FSR;window.SpeechRecognition=FSR;})();"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_auto','false')")
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Sono Mario Bianchi, devo fare la successione"); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(4000)
    def utenti(): return pg.evaluate("[...document.querySelectorAll('#studio-box .ass-u')].map(e=>e.innerText.slice(0,40))")
    print("prima:",utenti())
    pg.click("[data-ass-libere]"); pg.wait_for_timeout(1500)
    print("barra in ascolto:",(pg.evaluate("(document.querySelector('#ass-lbar')||{}).innerText||''")).replace("\n"," | "))
    pg.wait_for_timeout(9000)
    print("dopo:",utenti()); print("avvii microfono:",pg.evaluate("window.__avvii"), "| conversazione continua:",pg.evaluate("localStorage.getItem('ass_mani_libere')"))
    # riunione con i colleghi, letta un parere alla volta
    pg.fill("#ass-in","Come dividiamo l'eredità tra i fratelli?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.evaluate("document.querySelector('[data-ass-riunione]').click()")
    vis=[]
    for k in range(30):
        pg.wait_for_timeout(500); vis.append((len(pg.query_selector_all('#studio-box .ass-riu')), (pg.evaluate("(document.querySelector('#ass-lbar .ass-lbar-n b')||{}).innerText||''"))))
    prev=None
    for v in vis:
        if v!=prev: print(" riunione:",v)
        prev=v
    print("log:",log[-6:]); print("errori:",errs); b.close()
