# 📖 dizionario della dettatura, 🌍 istruzioni per la squadra (traduzione + voce), ♻️ cache delle risposte
import json
from playwright.sync_api import sync_playwright
PR=[{"id":"p1","fig":"geometra","team":[],"cliente":"","titolo":"Cantiere Rossi","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{}}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify(%s));}"%json.dumps(PR)
calls=[]
def gem(route):
    r=route.request
    if r.method=="GET": return route.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.url: return route.fulfill(status=429,body="{}")
    body=r.post_data or ""; calls.append(body)
    if "traduttore" in body: t=json.dumps({"tr":"Mâine la 7:30 se toarnă planșeul: cască obligatorie.","it":"Domani alle 7:30 si getta il solaio: casco obbligatorio."})
    else: t="Il video spiega la nuova CILA.\n1) punto uno"
    route.fulfill(status=200,content_type="application/json",body=json.dumps({"candidates":[{"content":{"parts":[{"text":t}]}}],"usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":10}}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT); ctx.route("**/generativelanguage.googleapis.com/**",gem)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-fig="geometra"]'); c('[data-ass-diz]')
    pg.fill("#ass-diz-da","ciglia"); pg.fill("#ass-diz-a","CILA"); c('[data-ass-dizadd]')
    print("regole mie:", ev("localStorage.getItem('ass_dettatura')"))
    # dettatura simulata: SpeechRecognition finta
    ev("""window.SpeechRecognition=function(){const r=this;r.start=()=>setTimeout(()=>{r.onresult({results:[Object.assign([{transcript:'presento la scia e il doc fa, poi la ciglia e il durc per la salva casa'}],{isFinal:true})]});r.onend();},50);r.stop=()=>{};}""")
    c('[data-ass-apri="p1"]'); ev("const b=document.createElement('button');b.dataset.assMic='ass-in';document.querySelector('#studio-box').appendChild(b);b.click()"); pg.wait_for_timeout(500)
    print("dettato:", ev("document.querySelector('#ass-in').value"))
    print("non tocca le parole normali:", ev("window.__t=1; document.querySelector('#ass-in').value.includes('presento')"))
    # squadra
    c('[data-ptab=attrezzi]'); ev("document.querySelector('.ass-sq').open=true")
    pg.fill("#ass-sq-in","Domani alle 7:30 si getta il solaio: casco obbligatorio."); ev("document.querySelector('#ass-sq-in').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.select_option("#ass-sq-l","ro"); c('[data-ass-sqtrad]'); pg.wait_for_timeout(1200)
    print("traduzione:", ev("document.querySelector('.ass-sq-out')?.innerText"), "| lang:", ev("document.querySelector('.ass-sq-out')?.lang"))
    print("controllo:", ev("document.querySelector('.ass-sq .ass-nota')?.innerText.slice(0,80)"))
    n0=len(calls); c('[data-ass-sqtrad]'); pg.wait_for_timeout(600); print("seconda volta dalla cache:", len(calls)==n0, "|", ev("document.querySelector('.ass-sq').innerText.includes('già tradotto')"))
    ev("window.__said=[];window.speechSynthesis.speak=(u)=>window.__said.push(u.lang+':'+u.text.slice(0,20));0"); c('[data-ass-sqplay]'); pg.wait_for_timeout(800)
    print("voce:", ev("window.__said"))
    ev("window.__ap=[];window.open=(u)=>{window.__ap.push(u);return null};0"); c('[data-ass-sqinv="wa"]'); print("WhatsApp:", ev("(window.__ap.filter(Boolean)[0]||'').slice(0,40)"))
    # cache video
    ev("state.news=[{id:'v1',tipo:'video',titolo:'Nuova CILA spiegata',link:'https://www.youtube.com/watch?v=abc',prof:['geometra'],fonte_nome:'YT'}]")
    ev("window.riassumiVideo('v1')"); pg.wait_for_timeout(1800); n1=len(calls)
    ev("state.news=[{id:'v1',tipo:'video',titolo:'Nuova CILA spiegata',link:'https://www.youtube.com/watch?v=abc',prof:['geometra'],fonte_nome:'YT'}]"); ev("window.riassumiVideo('v1')"); pg.wait_for_timeout(1800)
    print("video 2ª volta senza IA:", len(calls)==n1, "|", ev("document.querySelector('#studio-box').innerText.includes('non ha consumato')"), "| prima chiamata col video:", any("youtube" in x for x in calls))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
