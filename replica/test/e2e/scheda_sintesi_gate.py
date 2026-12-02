# 🪪 scheda professionale (stanza + prompt), 📊 sintesi per il cliente (nel Faldone, con compiti e decisioni), 🚦 controllo prima di inviare
import json
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "REVISORE ESTERNO" in si: txt="🐟 Revisione a mente fresca\nNessun problema serio.\n✅ Pronto da inviare"
    elif "SINTESI PER IL CLIENTE" in q: txt="SINTESI DELLA PRATICA\n## A che punto siamo\nAbbiamo verificato i documenti.\n## Cosa ci serve da lei\n- planimetria\n\nCordiali saluti, {{TECNICO.NOME}}\n\nNOTA PER TE: allega il preventivo."
    else: txt="RELAZIONE TECNICA\n## Premessa\nIntervento per [nome committente] in via Roma, conforme alle norme vigenti e agli strumenti urbanistici.\n\nNOTA PER TE: completa il nome."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_tecnico',JSON.stringify({nome:'Mario Rossi'}));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[{fig:'geometra',t:'Richiedere visura',q:'entro 7 giorni',ok:false}],decisioni:[{chi:'cliente',t:'Rifare tutto il bagno?',ok:false}],imm:{comune:'Marcianise'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(300)
    ev("document.querySelector('.ass-stanza').open=true"); print("scheda nella stanza:", ev("(document.querySelector('.ass-scheda')||{}).innerText||''").replace("\n"," ")[:200])
    print("schede per tutti:", ev("FIGURE_IDS=[...document.querySelectorAll('[data-ass-fig]')].map(b=>b.dataset.assFig).length"))
    c('[data-ass-apri]'); c('[data-ptab=modelli]'); c('[data-ass-az=relazione]')
    si=chiamate[-1][0]; print("scheda nel prompt:", "LA TUA SCHEDA PROFESSIONALE" in si and "Mettere in regola gli immobili" in si and "Non firma e non assevera" in si)
    c('[data-ptab=modelli]'); c('[data-ass-az=sintesi]')
    q=chiamate[-1][1]; print("sintesi senza scaletta e con compiti/decisioni:", "SINTESI PER IL CLIENTE" in q and "Richiedere visura" in q and "Rifare tutto il bagno" in q)
    print("nel faldone:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc).map(m=>m.az)"))
    # gate sulla relazione (segnaposto vuoto, nessuna revisione)
    c('[data-ptab=doc]')
    ev("const s=document.querySelector('[data-docst]'); s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(400)
    print("controllo:", ev("(document.querySelector('.ass-gate')||{}).innerText||''").replace("\n"," | ")[:330])
    print("stato non cambiato:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc)[0].st||'bozza'"))
    c('[data-ass-gateok]'); print("invia lo stesso →", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc)[0].st"))
    # sintesi: revisione poi inviato → solo i problemi che restano
    ev("document.querySelectorAll('.ass-prod [data-ass-pesce]')[1].click()"); pg.wait_for_timeout(700); c('[data-ptab=doc]')
    ev("const s=document.querySelectorAll('[data-docst]')[1]; s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(400)
    g=ev("(document.querySelector('.ass-gate')||{}).innerText||''"); print("dopo la 🐟:", "revisione a mente fresca" not in g, "| resta solo:", g.replace("\n"," | ")[:200])
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
