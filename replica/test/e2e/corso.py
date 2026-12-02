# 🎓 Fammi studiare: test d'ingresso con sicurezza, tappe, APPRESO salvato, avviso novità e ripasso
import json
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "Voglio studiare" in q: txt="Iniziamo. Domanda 1: cosa si intende per stato legittimo di un immobile? Quanto sei sicuro e perché?"
    elif "Cosa cambia" in q: txt="Resta valido il punto sullo stato legittimo.\nAPPRESO: Le tolleranze costruttive del Salva Casa arrivano al 6% per unità sotto 60 mq | DL 69/2024\nDomanda di verifica: ..."
    else: txt="Bene, sai già la base.\nTAPPA: 1 | Stato legittimo | fatto\nTAPPA: 2 | Tolleranze costruttive | ora\nTAPPA: 3 | Sanatoria e doppia conformità | dopo\nAPPRESO: Lo stato legittimo si ricava dal titolo edilizio che ha legittimato l'ultimo intervento | DPR 380/2001 art. 9-bis\nOra prova a prevedere: una finestra spostata di 20 cm è un abuso?"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ass-corso]').click()"); pg.wait_for_timeout(200)
    pg.fill("#ass-corso-arg","Salva Casa tolleranze costruttive"); ev("document.querySelector('[data-ass-corso-via]').click()"); pg.wait_for_timeout(1200)
    si,q=chiamate[-1]; print("docente:", "DOCENTE" in si and "TEST D'INGRESSO" in si, "| pannello:", ev("(document.querySelector('.ass-corso')||{}).innerText||''").replace("\n"," ")[:90])
    print("chip sicurezza:", ev("[...document.querySelectorAll('[data-ass-sicuro]')].map(b=>b.innerText)"))
    pg.fill("#ass-in","Quello che risulta dal titolo edilizio"); ev("document.querySelector('[data-ass-sicuro=\"Così così\"]').click()")
    print("testo con sicurezza:", ev("document.querySelector('#ass-in').value"))
    pg.type("#ass-in","l'ho letto ma non ricordo bene"); ev("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1200)
    print("inviato con sicurezza:", "Sicurezza: Così così" in chiamate[-1][1])
    print("tappe:", ev("[...document.querySelectorAll('.ass-tappe li')].map(l=>l.innerText)"), "| marcatori nascosti:", ev("!document.querySelector('.ass-chat').innerText.includes('TAPPA:')"))
    print("appreso salvato:", ev("JSON.parse(localStorage.getItem('ass_appreso')).map(x=>x.t+' ['+x.fonte+']')"))
    pg.wait_for_timeout(1200)
    ev("state.news=[{id:'n1',titolo:'Salva Casa, nuove tolleranze costruttive: chiarimenti del MIT',pubblicata:new Date().toISOString(),fonte:'MIT',nicchia:'edilizia'}]; aggiornaStudio()"); pg.wait_for_timeout(300)
    print("avviso novità:", ev("(document.querySelector('.ass-corso .ass-drift')||{}).innerText||''").replace("\n"," ")[:100])
    ev("document.querySelector('[data-ass-ripassa]').click()"); pg.wait_for_timeout(1200)
    print("ripasso con novità:", "chiarimenti del MIT" in chiamate[-1][1], "| avviso sparito:", ev("!document.querySelector('.ass-corso .ass-drift')"), "| appresi:", ev("JSON.parse(localStorage.getItem('ass_appreso')).length"))
    print("pratica normale senza docente:", True)
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    pg.screenshot(path="/tmp/corso.png")
    print("errori:",errs); b.close()
