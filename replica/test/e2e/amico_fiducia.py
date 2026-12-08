# v216: l'amico di fiducia di ogni cliente (Rubrica): studio di tutta la storia, ragionamento per il titolare, messaggio pronto,
# niente nome/telefono all'IA, giro automatico con notifica anonima, novità nel Buongiorno, riassunto nelle istruzioni della pratica
import json, time, os
from playwright.sync_api import sync_playwright
OUT = "/home/claude/lav"; os.makedirs(OUT, exist_ok=True)
log, ntfy = [], []
def route(r):
    if r.request.method == "GET": return r.fulfill(json={"models": [{"name": "models/gemini-3-flash", "supportedGenerationMethods": ["generateContent"]}]})
    body = json.loads(r.request.post_data); sysmsg = body["systemInstruction"]["parts"][0]["text"]; q = body["contents"][-1]["parts"][-1]["text"]
    if "CONTROLLORE QUALITÀ" in sysmsg: log.append("CTRL"); txt = "ESITO: CONFERMATO"
    elif "AMICO DI FIDUCIA" in sysmsg:
        priv = any(x in q for x in ["Bianchi", "Lucia", "3331234567", "lucia@", "BNCLCU"])
        log.append("AMICO " + ("PRIVATO" if priv else "anon") + (" WEB" if "ricerca web" in sysmsg else "") + (" SQUADRA" if "Commercialista" in sysmsg and "Broker" in sysmsg else ""))
        txt = ("**Come sta [cliente]** Ha chiuso l'APE l'anno scorso e ha una caldaia del 2005.\n\n**Cosa gli conviene adesso**\n- **Conto Termico 3.0** — ⚡ Esperto energia — fino al 65% della nuova pompa di calore — domanda entro 60 giorni dai lavori — [GSE](https://www.gse.it)\n- **Rinegoziare la polizza casa** — 🛡️ Broker — risparmio stimato 80 euro l'anno\n\n"
               "**Da tenere d'occhio**\n- Controllo caldaia entro marzo\n\n**Come ci ho ragionato**\n- La caldaia è vecchia: conviene sostituirla ora\n---MESSAGGIO---\nCiao [cliente], ti penso! Con il Conto Termico puoi cambiare la caldaia e riavere fino al 65%. Passa in studio quando vuoi. Lo studio")
    else:
        log.append("CHAT " + ("AMICO_IN_PROMPT" if "amico di fiducia del cliente" in sysmsg.lower() or "amico di fiducia del cliente" in q.lower() else "no")); txt = "Risposta.\n📌 Su cosa mi baso: norme"
    return r.fulfill(json={"candidates": [{"content": {"parts": [{"text": txt}]}}]})
def rntfy(r):
    try: ntfy.append(json.loads(r.request.post_data))
    except Exception: pass
    return r.fulfill(json={"ok": True})
PT = {"sync": [], "presi": [], "ris": []}
def rponte(r):
    u = r.request.url; H = {"Access-Control-Allow-Origin": "*"}
    if u.endswith("/studio/sync"): PT["sync"].append(r.request.post_data); return r.fulfill(json={"ok": True, "stato": {"ultimo": int(time.time() * 1000)}}, headers=H)
    if u.endswith("/studio/risultati"): return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "amici": PT["ris"], "amiciSt": {"n": 1, "ok": 1, "errore": ""}, "stato": {"ultimo": int(time.time() * 1000)}}, headers=H)
    if u.endswith("/studio/presi"): PT["presi"].append(r.request.post_data); PT["ris"] = []; return r.fulfill(json={"ok": True}, headers=H)
    return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True}, headers=H)
vecchio = int((time.time() - 400 * 86400) * 1000)
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": int(time.time() * 1000), "n": 2, "creata": 1, "cliente": "c1"},
      {"id": "p2", "titolo": "Bianchi – APE", "fig": "ingegnere", "stato": "chiusa", "agg": vecchio, "n": 1, "creata": 1, "cliente": "c2"}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tipo": "privato"}, {"id": "c2", "nome": "Lucia Bianchi", "tipo": "privato", "comune": "Caserta", "tel": "3331234567", "email": "lucia@esempio.it", "cf": "BNCLCU80A41B963X", "profilo": [{"t": "ha una caldaia del 2005, Lucia ci tiene a risparmiare"}]}]
MSG = [{"r": "u", "t": "Ciao", "d": 1}]
INIT = """if(!sessionStorage.x){sessionStorage.x=1;const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('ass_ingresso','chiedi');s('ass_voce',false);s('ass_auto',false);s('ass_scaletta',false);s('ass_avvisi','no');s('ass_key','AQ.Ab8RN6'+'x'.repeat(40));s('ass_ultimo_backup',Date.now());s('ass_punto','x');s('ass_pratiche',%s);s('ass_clienti',%s);s('ass_p_p1',%s);}""" % (json.dumps(PR), json.dumps(CL), json.dumps(MSG))
ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**", route); ctx.route("https://ntfy.sh/**", rntfy); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8817/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-ass-rub]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ass-cli=c2]').click()"); pg.wait_for_timeout(300)
    am = pg.locator("#ass-amico")
    check(am.count() == 1 and "amico di fiducia" in am.inner_text().lower(), "Scheda cliente con l'amico di fiducia")
    check(pg.eval_on_selector("[data-ass-amfig=c2]", "e => e.value") == "ingegnere", "Tecnico di riferimento = chi ha seguito le sue pratiche (ingegnere)")
    pg.evaluate("document.querySelector('[data-ass-amstudia=c2]').click()"); pg.wait_for_timeout(2500)
    a = [x for x in log if x.startswith("AMICO")]
    check(a and a[-1] == "AMICO anon WEB SQUADRA", "All'IA niente nome, telefono, email, CF; ricerca web; tutta la squadra (%s)" % a[-1:])
    check("CTRL" in log, "Doppio controllo con un'altra IA")
    t = pg.locator(".ass-amico-t").inner_text() if pg.locator(".ass-amico-t").count() else ""
    check("Conto Termico" in t and "Come ci ho ragionato" in t and "Lucia" in t and "[cliente]" not in t, "Ragionamento mostrato al titolare col nome rimesso")
    m = pg.input_value("#ass-am-msg-c2")
    check(m.startswith("Ciao Lucia") and "---" not in m, "Messaggio pronto, chiamato per nome: " + m[:40])
    check(pg.locator("[data-ass-amwa=c2]").count() == 1 and pg.locator("[data-ass-amem=c2]").count() == 1, "Tasti WhatsApp ed Email")
    st = pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).find(c=>c.id==='c2').amico")
    check(st and "Lucia" not in st["t"] and "Lucia" not in st["msg"] and st["ctrl"]["esito"] == "ok" and st["nuovo"] is False, "Salvato anonimo, controllato, non 'nuovo' se chiesto a mano")
    pg.screenshot(path=OUT + "/amico-scheda.png", full_page=True)
    pg.evaluate("document.querySelector('[data-ass-aminv=c2]').click()"); pg.wait_for_timeout(300)
    check(pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).find(c=>c.id==='c2').amico.inviato") > 0, "'Gliel'ho mandato' lo segna")
    # tecnico di riferimento cambiato a mano
    pg.select_option("[data-ass-amfig=c2]", "commercialista"); pg.wait_for_timeout(300)
    check(pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).find(c=>c.id==='c2').amicoFig") == "commercialista", "Tecnico di riferimento scelto dal titolare")
    # giro automatico: studia Mario Rossi (mai studiato), notifica senza nome
    pg.evaluate("localStorage.setItem('ass_avvisi', JSON.stringify('si'))")
    n0 = len(log); pg.evaluate("window._amiciGiorno()"); pg.wait_for_timeout(3000)
    st1 = pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).find(c=>c.id==='c1').amico")
    check(st1 and st1["nuovo"] is True, "Giro automatico: studiato il cliente mai visto, segnato come novità")
    am_n = [x for x in ntfy if "Amico di fiducia" in x.get("title", "")]
    check(am_n and not any(w in json.dumps(am_n, ensure_ascii=False) for w in ["Rossi", "Mario", "Bianchi", "Lucia"]) and "vai=cliente%3Ac1" in am_n[-1].get("click", ""), "Notifica 🤝 senza nomi, che apre la scheda del cliente")
    # Buongiorno
    pg.evaluate("localStorage.removeItem('ass_bg_letto'); document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(400)
    bg = pg.locator(".ass-bg").inner_text() if pg.locator(".ass-bg").count() else ""
    check("amici di fiducia" in bg.lower() and "Mario Rossi" in bg, "Buongiorno: 'Gli amici di fiducia hanno novità'")
    pg.screenshot(path=OUT + "/amico-buongiorno.png")
    # il riassunto dell'amico entra nelle istruzioni della chat della pratica
    pg.evaluate("document.querySelector('[data-ass-prat]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-ass-apri=p1]').click()"); pg.wait_for_timeout(400)
    pg.fill("#ass-in", "Che documenti servono?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1800)
    ch = [x for x in log if x.startswith("CHAT")]
    check(ch and ch[-1] == "CHAT AMICO_IN_PROMPT", "I tecnici della pratica sanno cosa ha notato l'amico di fiducia (%s)" % ch[-1:])
    # ☁️ v218: ufficio H24 acceso: l'app manda la storia ANONIMA dei clienti e ritira gli studi fatti ad app chiusa
    ctx.route("https://ponte-prova.esempio.workers.dev/**", rponte)
    PT["ris"] = [{"id": "am1", "cid": "c2", "rif": "ingegnere", "testo": "**Come sta [cliente]** Tutto bene.\n\n**Cosa gli conviene adesso**\n- **Bonus mobili** — 50%\n\n**Da tenere d'occhio**\n- IMU\n\n**Come ci ho ragionato**\n- così\n---MESSAGGIO---\nCiao [cliente], novità sul bonus mobili!", "mod": "groq · x", "web": [{"title": "AdE", "uri": "https://www.agenziaentrate.gov.it"}], "ctrl": {"esito": "ok", "punti": [], "mod": "cohere", "web": True, "d": 1}, "d": int(time.time() * 1000) + 5000}]
    pg.evaluate("localStorage.setItem('ass_ponte',JSON.stringify('https://ponte-prova.esempio.workers.dev'));localStorage.setItem('ass_h24','\"si\"')")
    pg.evaluate("window._h24Giro()"); pg.wait_for_timeout(2500)
    sb = PT["sync"][-1] if PT["sync"] else "{}"; sj = json.loads(sb)
    check(len(sj.get("amici", [])) == 2 and not any(w in json.dumps(sj.get("amici"), ensure_ascii=False) for w in ["Lucia", "Bianchi", "Mario", "Rossi", "3331234567", "lucia@", "BNCLCU"]) and "AMICO DI FIDUCIA" in sj["amici"][0]["sistema"], "All'ufficio H24 va la storia dei clienti SENZA nomi né recapiti")
    a2 = pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).find(c=>c.id==='c2').amico")
    check(a2 and a2.get("h24") and "Bonus mobili" in a2["t"] and a2["nuovo"] is True and len(a2.get("storia", [])) >= 1 and PT["presi"] and "am1" in PT["presi"][-1], "Studio fatto dall'ufficio ritirato: nuovo, la volta prima finisce nello storico, l'ufficio lo cancella")
    n0 = len([x for x in log if x.startswith("AMICO")]); pg.evaluate("localStorage.removeItem('ass_amico_g'); window._amiciGiorno()"); pg.wait_for_timeout(1200)
    check(len([x for x in log if x.startswith("AMICO")]) == n0, "Con l'ufficio acceso il telefono non rifà lo stesso lavoro")
    # apertura dalla notifica
    pg.goto("http://localhost:8817/?vai=cliente:c2"); pg.wait_for_timeout(1800)
    check(pg.locator("#ass-amico").count() == 1 and pg.locator("[data-ass-amstudia=c2]").count() == 1, "Il tocco sulla notifica apre la scheda del cliente")
    check(not errs, "Nessun errore JS " + str(errs[:2]))
    b.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
