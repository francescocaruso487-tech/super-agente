# ecosistema: stanza del professionista, novità della materia nel prompt, collegamenti dalla chat, guide con link, notizia → Studio
import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Per il bagno serve la CILA con la relazione asseverata; poi aggiorna il catasto con il DOCFA e verifica le tolleranze costruttive."}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('.ass-stanza summary').click()"); pg.wait_for_timeout(200)
    print("stanza:", ev("document.querySelector('.ass-stanza summary').innerText.replace(/\\n/g,' ')"))
    print("  novità:", ev("document.querySelectorAll('.ass-st-news').length"), "| software:", ev("document.querySelectorAll('.ass-st-chips span').length"), "| documenti:", ev("document.querySelectorAll('[data-ass-damod]').length"), "| strumenti:", ev("document.querySelectorAll('[data-ass-vcalc]').length"))
    tot={f:ev(f"(window.notizieFigura('{f}')||[]).length") for f in ["geometra","ingegnere","geologo","agronomo","energia","condominio","acustica","archeologo","antincendio","digitale","valutatore","avvocato","notaio","commercialista","sicurezza"]}
    print("  novità per figura (30 gg):", tot)
    ev("document.querySelector('[data-ass-vcalc]').click()"); pg.wait_for_timeout(200); print("strumento dalla stanza →", ev("(document.querySelector('[data-calc-ap].on')||{}).innerText"))
    ev("window.indietroStudio();document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('.ass-stanza summary').click(); document.querySelector('[data-ass-damod=imuprec]').click()"); pg.wait_for_timeout(300)
    print("documento dalla stanza →", ev("JSON.parse(localStorage.getItem('ass_pratiche')).slice(-1)[0].titolo"), "| modello aperto:", ev("!!document.querySelector('[data-ass-modx]')"))
    print("  guida con link:", ev("[...document.querySelectorAll('.ass-guida .ass-lnk')].map(a=>a.innerText)"))
    ev("while(window.indietroStudio()){} ; document.querySelector('[data-ass-tutte]').click()"); pg.wait_for_timeout(200); ev("[...document.querySelectorAll('[data-ass-apri]')].find(x=>x.dataset.assApri==='p1').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Devo rifare il bagno, cosa serve?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1300)
    print("prompt: sempre aggiornato", "SEMPRE AGGIORNATO" in sysp[-1], "| software", "DOCFA" in sysp[-1], "| novità materia", "Ultime novità della tua materia" in sysp[-1])
    print("collegati:", ev("[...document.querySelectorAll('.ass-coll .chip')].map(c=>c.innerText)"))
    ev("document.querySelector('.ass-coll [data-ass-pcalc]')?.click()"); pg.wait_for_timeout(300); print("  strumento dalla chat →", ev("(document.querySelector('#ass-calcdet[open] [data-calc-ap].on')||{}).innerText"))
    nid=ev("state.news.find(n=>(n.prof||[]).includes('geometra')).id")
    ev(f"vaiTab('novita'); apriNews(state.news.find(n=>n.id==='{nid}'))"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-chiedi-studio]').click()"); pg.wait_for_timeout(400)
    print("notizia → Studio:", ev("document.body.dataset.tab"), "| bozza:", ev("(document.querySelector('#ass-in')||{}).value.slice(0,80)"))
    print("errori:",errs); b.close()
