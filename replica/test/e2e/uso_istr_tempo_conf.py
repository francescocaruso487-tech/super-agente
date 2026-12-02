# 📊 contatore richieste, ✍️ istruzioni personali nel prompt, 📌 fonti e incognite, ⏱️ tempo per pratica, ⚖️ controllo conflitti
import json
from playwright.sync_api import sync_playwright
chiamate=[]; n=[0]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); chiamate.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Serve la CILA.\n📌 Su cosa mi baso: DPR 380/2001 art. 6-bis\n❓ Da verificare: regolamento edilizio del Comune"}]}}]})
CL="[{id:'c1',nome:'Mario Rossi',tipo:'privato'},{id:'c2',nome:'Anna Bianchi',tipo:'privato'}]"
PRAT="[{id:'p1',fig:'avvocato',team:[],cliente:'c1',titolo:'Rossi – recupero crediti',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{}},{id:'p2',fig:'avvocato',team:[],cliente:'c2',titolo:'Bianchi – causa contro Mario Rossi',note:'controparte: Mario Rossi',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{}}]"
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_clienti',JSON.stringify("+CL+"));localStorage.setItem('ass_pratiche',JSON.stringify("+PRAT+"));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-fig=avvocato]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('.ass-stanza').open=true")
    pg.fill("#ass-istrp-avvocato","Cita sempre gli articoli del codice civile"); pg.fill("#ass-istrp-_studio","Tono cordiale ma formale"); c('[data-ass-istrsalva]')
    print("istruzioni salvate:", ev("localStorage.getItem('ass_istrpers')"))
    c('[data-ass-apri="p1"]')
    print("conflitto:", (ev("(document.querySelector('.ass-conf')||{}).innerText||''")).replace("\n"," ")[:160])
    pg.fill("#ass-in","Posso diffidare il debitore?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(900)
    si=chiamate[-1]; print("istruzioni nel prompt:", "ISTRUZIONI DEL TITOLARE" in si and "codice civile" in si and "Tono cordiale" in si, "| fonti e incognite:", "📌 Su cosa mi baso" in si)
    c('[data-ass-confok]'); print("conflitto verificato:", ev("!document.querySelector('.ass-conf')"))
    c('[data-ass-timer]'); print("timer avviato:", ev("document.querySelector('.ass-timer').innerText"))
    ev("const L=JSON.parse(localStorage.getItem('ass_pratiche'));")  # nothing
    ev("(()=>{const P=JSON.parse(localStorage.getItem('ass_pratiche'));})()")
    ev("document.querySelector('[data-ass-timer]').click()"); pg.wait_for_timeout(300)
    print("timer fermato, sessioni:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].tempo.s.length"))
    c('[data-ptab=dati]'); print("tempo in dati:", ev("(document.querySelector('.ass-docs')||{}).innerText.split('\\n').slice(0,2).join(' ')"))
    c('[data-ass-studio]'); print("contatore:", ev("(document.querySelector('[data-ass-uso]')||{}).innerText"))
    c('[data-ass-uso]'); print("pannello uso:", ev("(document.querySelector('.ass-usobox')||{}).innerText||''").replace("\n"," ")[:120])
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
