# 🔎 ricerca su fonti ufficiali (nota nel Faldone, senza scaletta), 🗺️ mappa delle decisioni (una alla volta), 🧭 quale strumento mi serve
import json
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "NOTA DI RICERCA" in q: txt="NOTA DI RICERCA\n## Quesito\nServe l'autorizzazione paesaggistica per il cappotto?\n## Risposta in breve\nIn genere no se non cambia l'aspetto esteriore (D.P.R. 31/2017, all. A).\n## Fonti consultate\n1. D.P.R. 31/2017 (Normattiva)\n\nNOTA PER TE: verifica il vincolo sul Geoportale."
    elif "MAPPA DELLE DECISIONI" in q: txt="Ecco le scelte, in ordine.\nDECISIONE: cliente | Rifare tutto il bagno o solo gli impianti? | budget e stato degli impianti | preventivi e pratica\nDECISIONE: geometra | CILA o edilizia libera? | se si toccano tramezzi | inizio lavori\nDECISIONE: cliente | Quale impresa scegliere? | 3 preventivi | cantiere"
    elif "STRUMENTI DELL'APP" in q: txt="Per l'IMU della seconda casa ti servono questi.\nAPRI: calcolo | imu | calcola acconto e saldo con l'aliquota del Comune\nAPRI: modello | imuprec | controlla rendita e riduzioni prima della precompilata\nAPRI: strumento | inesistente | non va mostrato"
    else: txt="Ne parliamo: le alternative sono due..."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['commercialista'],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{comune:'Marcianise'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    c('[data-ptab=modelli]'); print("strumenti nuovi:", ev("[...document.querySelectorAll('.ass-azb')].map(b=>b.innerText).filter(t=>/Ricerca|decisioni/.test(t))"))
    # ricerca (scaletta attiva di base ma saltata)
    c('[data-ass-az=ricerca]')
    q=chiamate[-1][1]; print("ricerca diretta:", "NOTA DI RICERCA" in q and "SOLO LA SCALETTA" not in q, "| nel faldone:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc&&m.az==='ricerca').length"), "| scheda in chat:", "Ricerca su fonti ufficiali" in ev("document.querySelector('.ass-doccard').innerText"))
    # decisioni
    c('[data-ptab=modelli]'); c('[data-ass-az=decisioni]')
    print("prompt decisioni senza 'testo completo':", "Produci il testo completo" not in chiamate[-1][0] and "Produci il testo completo" not in chiamate[-1][1])
    print("in chat:", "3 decisioni" in ev("document.querySelector('.ass-chat').innerText"), "| marcatori nascosti:", "DECISIONE:" not in ev("document.querySelector('.ass-chat').innerText"), "| non nel faldone:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc&&m.az==='decisioni').length")==0)
    c('[data-ptab=compiti]')
    print("decisioni:", ev("[...document.querySelectorAll('.ass-deci')].map(d=>d.querySelector('.ass-deci-n').innerText+' '+d.querySelector('b').innerText)"))
    c('[data-ass-decparla="0"]'); print("parliamone:", "Rifare tutto il bagno" in chiamate[-1][1] and "pro, contro" in chiamate[-1][1])
    c('[data-ptab=compiti]'); pg.fill("#ass-dec-0","Solo impianti, budget 8.000 €"); c('[data-ass-decok="0"]')
    print("dopo decisa:", ev("[...document.querySelectorAll('.ass-deci-n')].map(e=>e.innerText).join('')"), "| in memoria:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.map(f=>f.t)"))
    # quale strumento
    c('[data-ptab=modelli]'); pg.fill("#ass-quale-in","quanto paga di IMU una seconda casa"); c('[data-ass-quale]')
    print("bottoni:", ev("[...document.querySelectorAll('.ass-apri-b b')].map(b=>b.innerText)"), "| id inventato scartato:", "inesistente" not in ev("document.querySelector('.ass-chat').innerText"))
    c('.ass-apri-b[data-ass-mod]'); print("apre il modello:", ev("!!document.querySelector('.ass-guida')"))
    pg.go_back(); pg.wait_for_timeout(300); c('[data-ptab=chat]'); c('.ass-apri-b[data-ass-pcalc]'); print("apre il calcolatore:", ev("!!document.querySelector('#ass-calcdet[open]')"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    c('[data-ptab=compiti]'); print("larghezza compiti:", ev("document.documentElement.scrollWidth<=412"))
    c('[data-ptab=modelli]'); print("larghezza modelli:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
