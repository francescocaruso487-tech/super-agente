# 📚 studio quotidiano degli assistenti + ⚖️ verifica delle norme citate prima dell'invio
import json, time
from playwright.sync_api import sync_playwright
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
NEWS=[{"id":"n1","titolo":"Locali interrati: con la Legge 203/2024 modificato l'art. 65 del D.Lgs. 81/2008, comunicazione all'Ispettorato","sintesi":"","link":"https://x.it/1","fonte_nome":"INL","pubblicata":ora,"aree":["sicurezza"],"normativa":True,"tipo":"ufficiale","nicchia":"edilizia"},
      {"id":"n2","titolo":"QGIS: nuova versione 3.44","sintesi":"","link":"https://x.it/2","fonte_nome":"GitHub","pubblicata":ora,"aree":["norme"],"tipo":"software","nicchia":"edilizia"}]
DOC="RELAZIONE TECNICA\n## Premessa\nI locali seminterrati sono usati come luogo di lavoro ai sensi dell'art. 65 del D.Lgs. 81/2008 e del D.P.R. 380/2001, nel rispetto del Reg. (CE) 852/2004 e del D.Lgs. 9 aprile 2008, n. 81.\n"
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'sicurezza',team:[],cliente:'',titolo:'Laboratorio seminterrato',note:'',stato:'aperta',creata:1,agg:1,n:1,imm:{}}]));localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Prepara la relazione',d:1},{r:'a',fig:'sicurezza',t:%s,d:2,az:'relazione',doc:'Relazione tecnica',st:'bozza'}]));}"%json.dumps(DOC)
calls=[]
def gem(route):
    r=route.request
    if r.method=="GET": return route.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.url: return route.fulfill(status=429,body="{}")
    b=json.loads(r.post_data); si=((b.get("systemInstruction") or {}).get("parts") or [{}])[0].get("text",""); q=b["contents"][-1]["parts"][-1]["text"]; calls.append((si,q,b))
    if "responsabile della formazione" in si: t="sicurezza | Dal 2025 l'uso di locali interrati come luogo di lavoro si comunica all'Ispettorato del lavoro 30 giorni prima (L. 203/2024) | N1\ndigitale | QGIS 3.44 disponibile: aggiornare l'installazione | N2\nfuffa | niente | N9"
    elif b.get("tools"): t="D.Lgs. 81/2008 | modificata | art. 65 modificato dalla L. 203/2024: comunicazione all'INL\nD.P.R. 380/2001 | vigente | modifiche recenti con il Salva Casa\nReg. (CE) 852/2004 | vigente | nessuna modifica rilevante"
    else: t="RELAZIONE TECNICA\n## Premessa\nComunicazione all'Ispettorato ai sensi dell'art. 65 come modificato dalla L. 203/2024.\n\nNOTA PER TE: aggiornato l'art. 65."
    return route.fulfill(json={"candidates":[{"content":{"parts":[{"text":t}]},"groundingMetadata":{"groundingChunks":[{"web":{"uri":"https://www.normattiva.it/x","title":"Normattiva"}}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT); ctx.route("**/generativelanguage.googleapis.com/**",gem)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1200); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev(f"state.news={json.dumps(NEWS)}"); ev("window.studioQuotidiano(true)"); pg.wait_for_timeout(1500)
    print("studiato:", ev("JSON.parse(localStorage.getItem('ass_studio')||'[]').map(x=>x.fig+': '+x.t.slice(0,60))"))
    print("una volta al giorno:", ev("JSON.parse(localStorage.getItem('ass_studio_stato')).giorno")==time.strftime("%Y-%m-%d"))
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-apri="p1"]')
    ev("(()=>{const i=document.querySelector('#ass-in');i.value='Si possono usare i seminterrati?';i.dispatchEvent(new Event('input',{bubbles:true}))})()"); c('[data-ass-wa=ass-in]'); pg.wait_for_timeout(1200)
    print("nel prompt dell'assistente:", "Ispettorato del lavoro 30 giorni prima" in calls[-1][0])
    c('[data-ptab=doc]'); ev("const s=document.querySelector('[data-docst]'); s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(400)
    print("gate:", ev("(document.querySelector('.ass-gate ul')||{}).innerText||''").replace("\n"," | ")[:300])
    print("norme trovate:", ev("[...document.querySelectorAll('.ass-norma b')].map(x=>x.innerText)"))
    c('[data-ass-vnorme]'); pg.wait_for_timeout(1200)
    print("verifica web:", ev("[...document.querySelectorAll('.ass-norma')].map(x=>x.innerText.replace(/\\n/g,' ').slice(0,90))"), "| con ricerca:", bool(calls[-1][2].get("tools")))
    c('[data-ass-naggiorna]'); pg.wait_for_timeout(1500)
    si=calls[-1][0]; print("rigenerato con le norme:", "NORME DA AGGIORNARE" in si and "L. 203/2024" in si, "| nota tolta:", ev("!JSON.parse(localStorage.getItem('ass_pratiche'))[0].notaNorme"))
    print("versioni:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc).map(m=>(m.ver||[]).length)"))
    ev("vaiTab('studio');document.querySelector('[data-ass-studio]')&&document.querySelector('[data-ass-studio]').click()"); pg.wait_for_timeout(300)
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:", errs); b.close()
