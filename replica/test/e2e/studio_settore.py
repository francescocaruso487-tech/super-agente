# v226: 📚 studio del settore: ogni tecnico studia TUTTE le novità del suo settore sulle sue fonti, con verifica web obbligatoria;
# le novità entrano nel suo studio (ass_studio) con la fonte, i nuovi strumenti tra le competenze da imparare (ass_imparare);
# la stanza del tecnico mostra le sue fonti, il suo studio e il tasto «Fallo studiare adesso»; i risultati dell'ufficio H24 entrano uguali.
# Server: cd docs && python3 -m http.server 8792
import json, sys
from playwright.sync_api import sync_playwright
studi=[]; senzaWeb={"si":False}
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]
    gm={}
    if "ora di STUDIO" in si:
        studi.append(si); txt="SAPERE | BTP Valore dicembre 2026: premio fedeltà 0,8% a scadenza | W1\nSAPERE | Notizia senza fonte | W9\nSTRUMENTO | Simulatore costi COVIP | confronta i costi dei fondi pensione | W1"
        if not senzaWeb["si"]: gm={"groundingMetadata":{"groundingChunks":[{"web":{"uri":"https://www.dt.mef.gov.it/btp","title":"MEF Tesoro"}}]}}
    else: txt="ok"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]},**gm}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}"""
ok=True
def controlla(nome, cond):
    global ok; print(("✅ " if cond else "❌ ")+nome); ok = ok and cond
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    n=ev("window._studioSettore('patrimonio')"); pg.wait_for_timeout(300)
    controlla("lo studio usa le sue fonti (MEF, Consob, COVIP) e chiede TUTTE le novità", bool(studi) and "dt.mef.gov.it" in studi[-1] and "covip.it" in studi[-1] and "non una cosa sola" in studi[-1])
    S=ev("JSON.parse(localStorage.getItem('ass_studio')||'[]')")
    controlla("salvata la novità con la sua fonte ("+str([x['t'][:30] for x in S])+")", len(S)==1 and S[0]["fig"]=="patrimonio" and S[0]["link"]=="https://www.dt.mef.gov.it/btp")
    I=ev("JSON.parse(localStorage.getItem('ass_imparare')||'[]')")
    controlla("nuovo strumento tra le competenze da imparare", any(x["t"]=="Simulatore costi COVIP" and x["fig"]=="patrimonio" for x in I))
    controlla("segnato quando ha studiato", bool(ev("(JSON.parse(localStorage.getItem('ass_studio_set')||'{}')).patrimonio")))
    senzaWeb["si"]=True; ev("window._studioSettore('mutui')"); pg.wait_for_timeout(300)
    controlla("senza fonti web non salva niente", not ev("(JSON.parse(localStorage.getItem('ass_studio_set')||'{}')).mutui") and len(ev("JSON.parse(localStorage.getItem('ass_studio')||'[]')"))==1)
    n=ev("window._applicaStudio('immobiliare','SAPERE | Prezzi Aversa +3% nel 2026 | W1',[{title:'OMI',uri:'https://www.agenziaentrate.gov.it/omi'}],{d:Date.now(),h24:true})")
    controlla("lo studio fatto dall'ufficio H24 entra uguale", n==1)
    ev("""(()=>{const L=JSON.parse(localStorage.getItem('ass_studio')||'[]');for(let i=0;i<60;i++)L.push({fig:'ingegnere',t:'vecchia '+i,set:true,d:Date.now()});L.push({fig:'geometra',t:'dalla rassegna',d:Date.now()});localStorage.setItem('ass_studio',JSON.stringify(L));})()""")
    ev("window._applicaStudio('ingegnere','SAPERE | NTC aggiornate | W1',[{title:'CSLP',uri:'https://cslp.mit.gov.it'}],{})")
    L=ev("JSON.parse(localStorage.getItem('ass_studio'))")
    controlla("tetto per tecnico: ingegnere max 40, gli altri non perdono niente", sum(1 for x in L if x["fig"]=="ingegnere")==40 and any(x["t"]=="dalla rassegna" for x in L) and any(x["fig"]=="patrimonio" for x in L))
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-ass-fig=\"patrimonio\"]').click()"); pg.wait_for_timeout(400)
    ev("const d=document.querySelector('.ass-stanza'); if(d) d.open=true"); pg.wait_for_timeout(200)
    st=ev("(document.querySelector('.ass-stanza')||{}).innerText||''")
    controlla("la stanza mostra fonti, studio e tasto", "Il suo studio di ogni giorno" in st and "Consob" in st and "BTP Valore" in st and "Fallo studiare adesso" in st)
    controlla("nessun errore nella pagina "+str(errs), not errs)
    b.close()
sys.exit(0 if ok else 1)
