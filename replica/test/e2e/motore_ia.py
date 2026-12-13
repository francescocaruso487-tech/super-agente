# v371: motore IA a tre modalità per area + pannello unico (locali / senza restrizioni / internet) + ripiego dichiarato. Server su 8968: cd docs && python3 -m http.server 8968
import json
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Risposta da Internet."}]}}]})
INIT="localStorage.setItem('bib_auto','0');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));try{Object.defineProperty(navigator,'gpu',{value:{},configurable:true})}catch(e){};localStorage.setItem('loc_gguf_ok',JSON.stringify(['gguf:mradermacher/SmolLM2-1.7B-Instruct-abliterated-GGUF','gguf:bartowski/gemma-2-2b-it-abliterated-GGUF']))"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8968/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate
    ok(ev("!!document.getElementById('btn-motore')"),"c'è il tasto del motore IA in alto")
    ok(ev("Motore.modo('novita')")=="internet","di partenza tutto è Internet")
    ev("Motore.imposta('novita','libero')"); ev("Motore.imposta('studio','locale')")
    ev("vaiTab('novita')"); pg.wait_for_timeout(200); ok(ev("document.getElementById('btn-motore').dataset.modo")=="libero","in Notizie il tasto mostra «Senza restrizioni»")
    ev("vaiTab('studio')"); pg.wait_for_timeout(200); ok(ev("document.getElementById('btn-motore').dataset.modo")=="locale","in Studio mostra «Locale»: la scelta è per area")
    ev("vaiTab('home')"); pg.wait_for_timeout(200); ok(ev("document.getElementById('btn-motore').dataset.modo")=="internet","in Home resta Internet")
    ev("location.reload()"); pg.wait_for_timeout(2500); ok(ev("Motore.modo('novita')")=="libero","la scelta si ricorda dopo il riavvio")
    ok(ev("Motore.perChiamata({chatD:1})")=="locale","la chat segue la scelta di Studio")
    ok(ev("Motore.perChiamata({sistema:'x',web:true})")=="internet","i lavori automatici restano Internet")
    ok(ev("Motore.perChiamata({perTe:true})")=="internet","una richiesta in Home segue la Home")
    # popup di scelta dal tasto
    ev("vaiTab('novita')"); pg.wait_for_timeout(200); ev("document.getElementById('btn-motore').click()"); pg.wait_for_timeout(400)
    ok(ev("!!document.querySelector('.pp-ov') && /Internet/.test(document.querySelector('.pp-ov').innerText) && /Locale/.test(document.querySelector('.pp-ov').innerText) && /Senza restrizioni/.test(document.querySelector('.pp-ov').innerText)"),"il tasto apre la scelta a tre modalità")
    ev("Popup.chiudi()")
    # criteri: modelli senza filtri pronti, scelti per compito
    ev("Locale.attiva('gguf:bartowski/gemma-2-2b-it-abliterated-GGUF',true);Locale.attiva('gguf:mradermacher/SmolLM2-1.7B-Instruct-abliterated-GGUF',true)")
    c=ev("Locale.candidati('libero')"); print("   candidati libero:",c)
    L=ev("Locale.sceltaPerCompito('Scrivi una lettera al cliente sulla sanatoria','libero')"); ok(L and "gemma" in L[0]["id"].lower(),"per scrivere sceglie Gemma tra i senza filtri: %s"%[x["id"][-30:] for x in (L or [])])
    L=ev("Locale.sceltaPerCompito('Ciao','libero')"); ok(L and "smollm" in L[0]["id"].lower(),"per una risposta rapida sceglie il più piccolo (SmolLM2)")
    ev("Locale.attiva('gguf:bartowski/gemma-2-2b-it-abliterated-GGUF',false)"); L=ev("Locale.sceltaPerCompito('Scrivi una lettera','libero')"); ok(L and len(L)==1 and "smollm" in L[0]["id"].lower(),"un modello non attivo non viene usato")
    ok(ev("Locale.candidati('locale')")==[],"in modalità Locale non entrano i modelli senza filtri")
    # ripiego dichiarato: modalità Locale senza modelli → Internet con nota
    ev("Motore.imposta('def','locale')"); 
    r=ev("assRispondi('Ciao, come stai?',{chatD:1,senzaStoria:true})"); t=r["testo"] if isinstance(r,dict) else str(r)
    ok("Nessun modello locale pronto" in t and "Internet" in t,"senza modelli pronti ripiega su Internet e lo dichiara")
    # pannello unico
    ev("Motore.imposta('def','internet')"); ev("GestoreIA.apri()"); pg.wait_for_timeout(1500)
    tx=ev("document.querySelector('#gi-ov').innerText")
    ok("Locali" in tx and "Senza restrizioni" in tx and "Internet con chiavi API" in tx and "Dove uso cosa" in tx,"il pannello cataloga Locali · Senza restrizioni · Internet · Dove uso cosa")
    ok(ev("!!document.querySelector('#gi-ov [data-gi-att]')"),"ogni modello scaricato ha l'interruttore Attivo")
    ok(not ev("!!document.querySelector('#gi-ov [data-gi-usa]') && [...document.querySelectorAll('#gi-ov [data-gi-usa]')].some(b=>/^Usa/.test(b.innerText.trim()))"),"niente più «Usa»: solo Scarica / Attivo / Preferito")
    ev("document.querySelector('#gi-ov [data-gi-area=\"home:libero\"]').click()"); pg.wait_for_timeout(200); ok(ev("Motore.modo('home')")=="libero","dal pannello si cambia la modalità di un'area")
    ok(not errs,"nessun errore %s"%errs[:2]); b.close()
print("FALLITE %d"%ko if ko else "TUTTO OK"); raise SystemExit(1 if ko else 0)
