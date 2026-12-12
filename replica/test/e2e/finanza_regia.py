# v268: Finanza (profilo, regole, avvertenza, cifre senza fonte, tavolo d'investimento), schede di calcolo, Umore delle notizie e Regia
# (contatore, corsia, domande prima, guida alle IA piccole, autodiagnosi). IA finta con ctx.route. Server: cd docs && python3 -m http.server 8908
import json
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*"}; KO = []; PROMPT = []; ADV = {"n": 0}
def ok(c, t):
    print(("  ✓ " if c else "  ✗ ") + t)
    if not c: KO.append(t)
RISP = [
    "🙋 Prima di consigliarti, ho capito che hai 10.000 euro da parte.\n1. Per quanto tempo puoi lasciarli fermi?\n2. Quanto puoi vederli scendere?\nRispondimi e preparo il consiglio completo.",
    "Il BTP Valore rende circa 3,5% lordo.\nUn conto deposito vincolato offre il 3,2% annuo (Banca di prova, 9/12/2026).\nLa tassa sui titoli di Stato è il 12,5%.",
]
def orr(route):
    r = route.request
    if r.url.endswith("/models"): return route.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    b = json.loads(r.post_data); sis = " ".join(m["content"] for m in b["messages"] if m["role"] == "system")
    if sis.startswith("Sei un assistente esperto"):
        PROMPT.append(sis); t = RISP[0] if len(PROMPT) == 1 else RISP[1]
    elif "COORDINATORE" in sis: PROMPT.append(sis); t = "**Consiglio finale:** il tipo di soluzione adatto è un conto deposito."
    else: t = "{}"
    return route.fulfill(json={"choices": [{"message": {"content": t}}], "usage": {"total_tokens": 100}}, headers=H)
NO = lambda r: r.fulfill(status=500)
PR = [{"id": "p1", "fig": "patrimonio", "team": ["patrimonio"], "titolo": "Risparmi di famiglia", "stato": "aperta", "creata": 1, "agg": 1, "n": 0, "imm": {}, "compiti": [], "fatti": []}]
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_sera','false');localStorage.setItem('ass_impara','false');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route("https://openrouter.ai/**", orr)
    for u in ["https://api.groq.com/**", "https://generativelanguage.googleapis.com/**", "https://api.cohere.com/**", "https://api.kilo.ai/**", "https://router.requesty.ai/**", "https://api.sea-lion.ai/**"]: ctx.route(u, NO)
    ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8908/"); pg.wait_for_timeout(1500); ev = pg.evaluate
    ok(ev("!!(window.Finanza && window.Umore && window.Regia)"), "i tre moduli sono caricati")

    print("1) controlli senza IA")
    C = ev("Finanza.cifreSenzaFonte('Il BTP rende circa 3,5% lordo.\\nBTP Valore 3,1% lordo (MEF, 9/12/2026)\\n100.000 € × 3% = 3.000 €\\nIl conto offre il 4% annuo\\nFonte: Banca d\\'Italia')")
    ok(len(C) == 2 and "3,5%" in C[0]["riga"] and "4%" in C[1]["riga"], f"cifre senza fonte trovate, quelle con fonte e data e quelle calcolate no ({[c['riga'] for c in C]})")
    ok(ev("Regia.corsia('Cos\\'è il bollo sul conto titoli?', true)") == "veloce", "domanda breve = corsia veloce")
    ok(ev("Regia.corsia('Ho 10.000 euro da parte, dove conviene metterli per 5 anni?', true)") == "approfondita", "scelta con soldi = corsia approfondita")
    ok(ev("Regia.corsia('Mi spieghi come funziona la cedolare secca sugli affitti e quali documenti servono per la registrazione del contratto che abbiamo firmato a settembre con l\\'inquilino?', false)") == "normale", "via di mezzo = normale")
    ok("LIVELLO" not in ev("Regia.risorse({n:3,q:0,fermi:[]})") and "Livello: ampio" in ev("Regia.risorse({n:3,q:0,fermi:[]})"), "contatore: livello ampio")
    ok("Livello: scarso" in ev("Regia.risorse({n:80,q:6,fermi:['groq','openrouter','kilo']})") and "Non togliere MAI la verifica" in ev("Regia.risorse({n:1,q:0,fermi:[]})"), "contatore: livello scarso e la verifica non si toglie")
    M = ev("[{role:'system',content:'Sei un assistente'},{role:'user',content:'ciao'}]")
    ok("GUIDA PASSO-PASSO" in ev(f"Regia.adatta({json.dumps(M)},'groq','openai/gpt-oss-20b')")[0]["content"], "IA piccola (20b): riceve la guida")
    ok("GUIDA PASSO-PASSO" not in ev(f"Regia.adatta({json.dumps(M)},'openrouter','openai/gpt-oss-120b:free')")[0]["content"], "IA grande: nessuna aggiunta")
    ok("limite" in ev("Regia.diagnosi('limite gratuito delle IA raggiunto')")["causa"].lower() or "richieste" in ev("Regia.diagnosi('limite gratuito delle IA raggiunto')")["causa"], "autodiagnosi: limite")
    ok("non riconosciuta" in ev("Regia.diagnosi('boh')")["causa"], "autodiagnosi: causa sconosciuta detta onestamente")
    ev("Finanza.salva('p1',{oriz:2,perd:1,liq:2,esp:1,obj:'comprare casa',imp:'10.000'})"); ok(ev("Finanza.livello(Finanza.prof('p1'))") == "prudente" and ev("Finanza.livello({oriz:2,perd:3,liq:2,esp:2})") == "dinamico" and ev("Finanza.livello({oriz:2,perd:3,liq:0,esp:2})") == "prudente", "profilo salvato e livello calcolato")
    ev("localStorage.removeItem('ass_fin_prof')")

    print("2) schede di calcolo")
    ok(ev("CALCOLI.CALC.some(c=>c.id==='mutuo2')&&CALCOLI.CALC.some(c=>c.id==='scenari')"), "i due calcolatori nuovi ci sono")
    h = ev("(()=>{const c=CALCOLI.CALC.find(c=>c.id==='mutuo2');return c.calc(Object.fromEntries(c.campi.map(x=>[x[0],x[2]])))})()")
    ok("Conviene la B" in h and "TAEG stimato" in h and "Simulazione" in h, "confronto mutui: dice quale conviene, mostra il TAEG e l'avvertenza")
    h = ev("(()=>{const c=CALCOLI.CALC.find(c=>c.id==='scenari');return c.calc(Object.fromEntries(c.campi.map(x=>[x[0],x[2]])))})()")
    ok("Male" in h and "Medio" in h and "Bene" in h and "Potere d" in h, "scenari: male, medio, bene con potere d'acquisto")
    ok("Scrivi" in ev("(()=>{const c=CALCOLI.CALC.find(c=>c.id==='scenari');return c.calc({imp:'0',anni:'5',male:'1',medio:'2',bene:'3',costi:'0',tassa:'26',bollo:'No',infl:'2'})})()"), "scenari: numeri sbagliati = messaggio chiaro")

    print("3) umore delle notizie")
    ev("Umore.carica()"); pg.wait_for_timeout(800)
    ok(ev("Umore._punti('Crollo dei prezzi, stangata sui mutui')")[1] >= 2 and ev("Umore._punti('Calo dei tassi e nuovi incentivi per la casa')")[0] >= 2, "parole dei titoli: negative e positive (calo dei tassi = buono)")
    ev("document.querySelector('[data-umore]').click()"); pg.wait_for_timeout(900)
    tx = ev("document.querySelector('#um-ov').innerText"); ok("Immobili e casa" in tx and "non una previsione" in tx, "pannello con i gruppi e l'avviso")
    ev("document.querySelector('[data-um-x]').click()")

    print("4) la chat finanziaria: domande prima, avvertenza, cifre senza fonte")
    ev("vaiTab('studio');aggiornaStudio();apriPraticaStudio('p1')"); pg.wait_for_timeout(500)
    ev("(()=>{const e=document.querySelector('#ass-in');e.value='Ho 10.000 euro da parte: dove conviene metterli per 5 anni?';e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()})()")
    pg.wait_for_timeout(6000)
    ok(len(PROMPT) >= 1, "il tecnico ha ricevuto la domanda")
    P0 = PROMPT[0] if PROMPT else ""
    for k in ["FINANZA: REGOLE FISSE", "PROFILO DEL CLIENTE: MANCANTE", "CORSIA APPROFONDITA", "CHIARIMENTI PRIMA DI CONSIGLIARE", "RISORSE DI OGGI", "PROVA PRIMA DI DIRE"]:
        ok(k in P0, f"il prompt contiene «{k}»")
    ok("albo OCF" in P0 and "FONTE e la DATA" in P0, "regole: albo OCF e fonte+data per ogni cifra")
    pagina = ev("document.body.innerText")
    ok("Informazione generale, non consulenza personalizzata" in pagina, "sotto la risposta c'è l'avvertenza fissa scritta dall'app")
    ok("approfondita" in pagina, "etichetta «risposta approfondita»")
    ev("(()=>{const e=document.querySelector('#ass-in');e.value='5 anni, posso perdere il 10%, ho una scorta di 6 mesi, poca esperienza';e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()})()")
    pg.wait_for_timeout(6000)
    P1 = PROMPT[1] if len(PROMPT) > 1 else ""
    ok("CHIARIMENTI GIÀ CHIESTI" in P1 and "CHIARIMENTI PRIMA DI CONSIGLIARE" not in P1, "dopo le sue risposte: il consiglio completo, senza altre domande")
    pagina = ev("document.body.innerText")
    ok("senza fonte o senza data" in pagina, "cifre senza fonte segnalate sotto la risposta")
    ok(ev("document.querySelector('[data-fin-dv]')") is not None, "tasto «metti tra i fatti da verificare»")
    ev("document.querySelector('[data-fin-dv]').click()"); pg.wait_for_timeout(300)
    ok(len(ev("Fatti.di('p1')")) >= 1 and ev("Fatti.di('p1')")[0]["s"] == "da verificare", "le cifre finiscono tra i fatti, da verificare")

    print("5) con il profilo non chiede più")
    ev("Finanza.salva('p1',{oriz:1,perd:1,liq:2,esp:1,obj:'integrare la pensione',imp:'10.000'})")
    ev("(()=>{const e=document.querySelector('#ass-in');e.value='Ho 12.000 euro da parte: meglio un conto deposito o un BTP per 5 anni?';e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()})()")
    pg.wait_for_timeout(6000)
    P2 = PROMPT[2] if len(PROMPT) > 2 else ""
    ok("PROFILO DEL CLIENTE (scritto dal titolare" in P2 and "MANCANTE" not in P2 and "CHIARIMENTI PRIMA DI CONSIGLIARE" not in P2, "con il profilo: nessuna domanda, il profilo è nel prompt")
    ok("integrare la pensione" in P2, "l'obiettivo del profilo arriva ai tecnici")

    print("6) tavolo d'investimento")
    n0 = len(PROMPT)
    ok("Tavolo d'investimento" in ev("document.body.innerText"), "il tasto si chiama «Tavolo d'investimento» nelle pratiche finanziarie")
    ok(ev("!!document.querySelector('[data-finprof]')"), "tasto «Profilo del cliente» nella pratica")
    ev("(()=>{const e=document.querySelector('#ass-in');e.value='Meglio comprare un bilocale da affittare o tenere i soldi in titoli?';e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-4voci]').click()})()")
    pg.wait_for_timeout(9000)
    nuovi = PROMPT[n0:]
    ok(len(nuovi) == 5, f"quattro voci + coordinatore ({len(nuovi)})")
    ok(sum("TAVOLO D'INVESTIMENTO" in x for x in nuovi) == 4 and any("Economia e tassi, Fisco e costi" in x for x in nuovi), "le voci usano le lenti della finanza e il coordinatore le nomina")

    print("7) pannello del profilo e autodiagnosi nel registro")
    ev("document.querySelector('[data-finprof]')?.click()"); pg.wait_for_timeout(300)
    ok("Profilo del cliente" in ev("document.querySelector('#fin-ov')?.innerText||''"), "il pannello del profilo si apre")
    ev("document.querySelector('[data-fin-x]').click()")
    ev("localStorage.setItem('ass_problemi',JSON.stringify([{d:Date.now(),dove:'Avvisi',msg:'limite gratuito delle IA raggiunto'}]))")
    pg.reload(); pg.wait_for_timeout(1500); ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(500); ev("document.querySelector('[data-ass-uso]')?.click()"); pg.wait_for_timeout(500)
    ok("🩺" in ev("document.body.innerText") or "Le IA gratuite hanno finito" in ev("document.body.innerText"), "il registro dei lavori falliti spiega la causa e cosa fare")
    ok(not errs, f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: " + "; ".join(KO))
