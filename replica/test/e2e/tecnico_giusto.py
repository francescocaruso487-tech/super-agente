# v225: ogni domanda va al tecnico del SETTORE GIUSTO (segnalazione di Francesco, 9/12: «devo investire 10.000 euro» → rispondeva l'ingegnere).
# Cause: 1) nessun consulente per risparmi e investimenti; 2) se nessuna parola corrispondeva l'app sceglieva sempre l'ingegnere;
# 3) dentro una pratica già aperta rispondeva sempre il tecnico della pratica, anche su un altro argomento.
# Server: cd docs && python3 -m http.server 8792
import json, sys
from playwright.sync_api import sync_playwright
chi=[]; segreteria=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]
    if "segreteria di uno studio multidisciplinare" in si: segreteria.append(body["contents"][-1]["parts"][-1]["text"]); txt="patrimonio"
    else:
        if 'Sei il professionista "' in si: chi.append(si.split('Sei il professionista "')[1].split('"')[0])
        txt="Risposta di prova." if "COLLOQUIO" not in body["contents"][-1]["parts"][-1]["text"] else json.dumps({"risposta":"ok","modelli":[],"domande":[],"colleghi":[]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'ingegnere',team:[],cliente:'',titolo:'Verifica sismica solaio',note:'solaio',stato:'aperta',creata:Date.now(),agg:2,n:1,imm:{}}]));
localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Ci sono crepe nel solaio',d:1},{r:'a',t:'Serve una verifica.',d:2,fig:'ingegnere'}]));}"""
ok=True
def controlla(nome, cond):
    global ok; print(("✅ " if cond else "❌ ")+nome); ok = ok and cond
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    # 1) dentro la pratica dell'ingegnere arriva una domanda sui soldi da investire
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri=\"p1\"]').click()"); pg.wait_for_timeout(500)
    pg.fill("#ass-in","Il cliente vuole investire 10.000 euro: meglio BTP o conto deposito?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(2500)
    controlla("in pratica: risponde il Consulente finanziario, non l'ingegnere ("+str(chi[-1:])+")", chi[-1:]==["Consulente finanziario"])
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche')).find(x=>x.id==='p1')")
    controlla("il consulente entra nella squadra della pratica", "patrimonio" in P["team"] and P["fig"]=="ingegnere")
    controlla("riga «risponde Consulente finanziario» in chat", ev("[...document.querySelectorAll('.ass-verb')].some(e=>/Consulente finanziario/.test(e.innerText))"))
    # 2) una domanda del suo settore resta all'ingegnere
    pg.fill("#ass-in","E per il solaio serve il deposito al Genio civile?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(2500)
    controlla("domanda strutturale resta all'ingegnere ("+str(chi[-1:])+")", chi[-1:]==["Ingegnere"])
    # 3) nuovo cliente in accoglienza con parole che l'app non riconosce: decide la segreteria (IA), non più «ingegnere» fisso
    pg.reload(); pg.wait_for_timeout(1500)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Buongiorno, sono Mario Bianchi, ho 10.000 euro fermi, cosa ci faccio?")
    ev("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(3500)
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche')).filter(x=>x.id!=='p1').map(x=>x.fig)")
    controlla("accoglienza: la segreteria ha scelto con l'IA", len(segreteria)==1)
    controlla("alla segreteria il nome del cliente NON arriva ("+(segreteria[0][:80] if segreteria else "")+")", bool(segreteria) and "Bianchi" not in segreteria[0])
    controlla("accoglienza: pratica nuova al Consulente finanziario ("+str(P)+")", P==["patrimonio"])
    controlla("nessun errore nella pagina "+str(errs), not errs)
    b.close()
sys.exit(0 if ok else 1)
