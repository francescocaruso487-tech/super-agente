# 🐟 revisione a mente fresca (senza storia della chat) e ⚠️ documento da aggiornare con Rigenera
import json
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q,len(body["contents"])))
    if "REVISORE ESTERNO" in si: txt="🐟 Revisione a mente fresca\n1. Manca il riferimento catastale completo.\n✏️ Da correggere (1 punto)"
    else: txt="RELAZIONE TECNICA\nPremessa: il sottoscritto {{TECNICO.NOME}} per conto di {{CLIENTE.INTESTAZIONE}} descrive l'intervento di rifacimento del bagno nell'immobile in {{IMM.INDIRIZZO}}, con demolizione dei rivestimenti e nuovi impianti, nel rispetto delle norme vigenti."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{comune:'Marcianise',indirizzo:'Via Roma 1'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Ciao, prima domanda di chat"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(900)
    ev("document.querySelector('[data-ptab=modelli]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ass-az=relazione]').click()"); pg.wait_for_timeout(900)
    print("pulsante 🐟:", ev("!!document.querySelector('[data-ass-pesce]')"), "| avviso subito:", ev("!!document.querySelector('.ass-drift')"))
    ev("document.querySelector('[data-ass-pesce]').click()"); pg.wait_for_timeout(900)
    si,q,n=chiamate[-1]
    print("revisore:", "REVISORE ESTERNO" in si, "| senza storia (contents=1):", n==1, "| documento passato:", "RELAZIONE TECNICA" in q, "| tipo:", "Relazione tecnica" in si)
    print("risposta:", ev("[...document.querySelectorAll('.ass-a')].pop().innerText.slice(0,60).replace(/\\n/g,' ')"), "| 🐟 non sulla revisione:", ev("document.querySelectorAll('[data-ass-pesce]').length")==1)
    pg.wait_for_timeout(1200)
    ev("const L=JSON.parse(localStorage.getItem('ass_pratiche'));L[0].imm.comune='Caserta';localStorage.setItem('ass_pratiche',JSON.stringify(L))")
    pg.reload(); pg.wait_for_timeout(1500)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(400)
    print("avviso dopo cambio dati:", ev("(document.querySelector('.ass-drift')||{}).innerText||''").replace("\n"," "))
    k=len(chiamate); ev("document.querySelector('[data-ass-rigen]').click()"); pg.wait_for_timeout(1000)
    print("rigenera → nuova relazione:", len(chiamate)==k+1 and "RELAZIONE TECNICA" in chiamate[-1][1], "| avvisi rimasti:", ev("document.querySelectorAll('.ass-drift').length"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
