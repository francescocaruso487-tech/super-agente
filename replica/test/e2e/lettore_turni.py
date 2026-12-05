# v162: un messaggio alla volta. Mentre un collega "parla" (voce simulata) gli altri aspettano in coda nel lettore in alto.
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
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('auto'));localStorage.setItem('ass_voce','true');localStorage.setItem('ass_vauto','true');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_vimp',JSON.stringify({motore:'tel'}));localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}
(()=>{let cur=null,tm=null;const ss={speaking:false,pending:false,paused:false,onvoiceschanged:null,getVoices:()=>[],speak(u){ss.speaking=true;cur=u;tm=setTimeout(()=>{ss.speaking=false;cur=null;u.onend&&u.onend({})},700)},cancel(){clearTimeout(tm);if(cur){const u=cur;cur=null;ss.speaking=false;u.onerror&&u.onerror({error:'interrupted'})}},pause(){},resume(){},addEventListener(){}};Object.defineProperty(window,'speechSynthesis',{value:ss,configurable:true});})();"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Sono Mario Bianchi, devo vendere la casa ereditata"); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(1500)
    def stato(): return pg.evaluate("({msg:[...document.querySelectorAll('#studio-box .ass-a')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,60)), bar:(document.querySelector('#ass-lbar')||{}).innerText||''})")
    pg.fill("#ass-in","Posso vendere la casa ereditata?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()")
    snaps=[]
    for k in range(40):
        pg.wait_for_timeout(500); s=stato(); snaps.append((len(s["msg"]), s["bar"].replace("\n"," | ")[:150]))
        if k==4: pg.screenshot(path="/home/claude/super-agente/replica/screens/v162-lettore.png"); print("barra top:",pg.evaluate("(document.querySelector('#ass-lbar')||{getBoundingClientRect:()=>({top:-1})}).getBoundingClientRect().top"))
    prev=None
    for n,bar in snaps:
        if (n,bar[:60])!=prev: print(n, bar)
        prev=(n,bar[:60])
    print("log:",log)
    fin=stato(); print("FINE msg:",fin["msg"]); print("FINE bar:",repr(fin["bar"][:80]))
    # controllo: il numero di messaggi visibili non cresce mai di più di uno alla volta mentre il lettore legge
    salti=[(a[0],b2[0]) for a,b2 in zip(snaps,snaps[1:]) if b2[0]-a[0]>2]
    print("salti:",salti)
    # senza voce: il secondo intervento aspetta «Avanti»
    pg.evaluate("(()=>{const c=document.querySelector('#ass-voce');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}))})()"); pg.wait_for_timeout(300)
    n0=len(stato()["msg"]); print("aperta, messaggi:",n0)
    pg.fill("#ass-in","Altra domanda?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(6000)
    s2=stato(); print("senza voce dopo 6s:",len(s2["msg"])-n0,"visibili | barra:",s2["bar"].replace("\n"," | ")[:120])
    for k in range(4):
        if not pg.query_selector("[data-ass-lavanti]"): break
        pg.click("[data-ass-lavanti]"); pg.wait_for_timeout(400); s2=stato(); print(" avanti ->",len(s2["msg"])-n0,"|",s2["bar"].replace("\n"," | ")[:80])
    print("errori:",errs); b.close()
