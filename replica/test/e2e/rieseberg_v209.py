# v209: idee dal post di Felix Rieseberg «How to be more ambitious» (scelte tutte da Francesco l'8/12):
# 1) obiettivo del cliente come risultato; 2) secondo parere automatico in chat da un'altra IA; 3) prova del funzionario automatica;
# 4) domanda del miglior tecnico nelle istruzioni; 5) traguardi misurati con contatore. Il Worker è provato in replica/test/worker/funzionario_h24.mjs
# Server locale su docs/ alla porta 8809:  (cd docs && python3 -m http.server 8809)
import json, os
SCH = os.environ.get("SCHERMATE")  # cartella dove salvare le schermate (facoltativo)
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "ab" * 24
log = []; ok = True
def check(c, m):
    global ok; print(("OK  " if c else "ERR ") + m); ok = ok and c
FUNZ = {"ente": "SUE del Comune di Caserta", "esito": "integrazioni", "giudizio": "Pratica incompleta: manca l'asseverazione.", "rischi": [
    {"t": "Manca l'asseverazione del tecnico sulla conformità", "grav": "alta", "norma": "D.P.R. 380/2001, art. 6-bis", "rimedio": "Allegare l'asseverazione firmata"},
    {"t": "Diritti di segreteria non pagati", "grav": "media", "norma": "Delibera comunale", "rimedio": "Pagare con PagoPA e allegare la ricevuta"}], "fonti": [{"t": "Normattiva", "u": "https://www.normattiva.it/x"}]}
RISP = ("Per il bagno basta la CILA ai sensi dell'art. 6-bis del D.P.R. 380/2001: la presenta il tecnico al SUE del Comune prima di iniziare. "
        "Costo dei diritti di segreteria circa 100 euro; sanzione di 1.000 euro se non la presenti. Si può abbinare il bonus casa (art. 16-bis TUIR) con detrazione del 50%. "
        "Il passo dopo: preventivi e bonifico parlante.\n\nOBIETTIVO: Far partire i lavori del bagno entro marzo spendendo poco e recuperando metà con il bonus")
def risposta(sysm):
    if "FUNZIONARIO ISTRUTTORE" in sysm: return json.dumps(FUNZ)
    if "CONTROLLORE QUALITÀ" in sysm: return "ESITO: CONFERMATO"
    if sysm.startswith("Sei un assistente esperto"): return RISP
    return "Va bene."
def orr(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    if r.request.url.endswith("/models"): return r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    b = json.loads(r.request.post_data); sysm = " ".join(m["content"] for m in b["messages"] if m["role"] == "system" and isinstance(m["content"], str)); user = b["messages"][-1]["content"]
    log.append({"n": "ia", "or": True, "sys": sysm, "user": user if isinstance(user, str) else ""})
    return r.fulfill(json={"choices": [{"message": {"content": risposta(sysm)}}], "usage": {"total_tokens": 10}}, headers=H)
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if u.endswith("/cf/v1/chat/completions"):
        b = json.loads(r.request.post_data); sysm = " ".join(m["content"] for m in b["messages"] if m["role"] == "system" and isinstance(m["content"], str)); user = b["messages"][-1]["content"]
        log.append({"n": "ia", "sys": sysm, "user": user if isinstance(user, str) else ""})
        txt = risposta(sysm)
        return r.fulfill(json={"choices": [{"message": {"content": txt}}]}, headers=H)
    if u.endswith("/studio/sync"): log.append({"n": "sync", "b": json.loads(r.request.post_data)})
    if u.endswith("/studio/presi"): log.append({"n": "presi", "b": json.loads(r.request.post_data)})
    if u.endswith("/studio/risultati"): return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}, "cervelli": CERV, "cervelliSt": {"ultimo": 1, "log": [{"d": 2, "chi": "funz", "t": "Prova del funzionario fatta"}]}}, headers=H)
    return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
CERV = [{"id": "funz-1", "tipo": "funz", "pid": "p3", "j": {"ente": "Genio civile", "esito": "bocciata", "giudizio": "Manca il deposito sismico", "rischi": [{"t": "Deposito sismico assente", "grav": "alta", "norma": "L.R. Campania 9/1983", "rimedio": "Depositare il progetto"}]}, "web": [{"title": "Regione", "uri": "https://regione.campania.it"}], "mod": "groq", "d": 1}]
t0 = 1748736000000
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "fase": "corso", "faseD": t0, "agg": t0, "n": 1, "creata": t0, "cliente": "c1", "note": "CILA per il bagno di Mario Rossi in via Roma 1", "imm": {"comune": "Caserta"}, "fatti": [{"t": "Sopralluogo fatto", "d": t0}]},
      {"id": "p3", "titolo": "Bianchi – ampliamento", "fig": "ingegnere", "stato": "aperta", "fase": "nuova", "agg": t0, "n": 1, "creata": t0, "fatti": [{"t": "Vuole ampliare", "d": t0}]}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tel": "333 1234567"}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','true');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));localStorage.setItem('ass_libere','false');localStorage.setItem('ass_h24','\"no\"');localStorage.setItem('ass_capo',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_studio_stato',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_fald_auto','\"no\"');localStorage.setItem('ass_squadra',JSON.stringify({giro:Date.now()}));localStorage.setItem('ass_sera','false');localStorage.setItem('ass_scaletta','false');"
BASE += "localStorage.setItem('ass_okey','\"sk-or-prova\"');localStorage.setItem('ass_ponte',%s);localStorage.setItem('ass_cf_ok','true');localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);localStorage.setItem('ass_tecnico',JSON.stringify({nome:'Francesco Caruso',titolo:'Geom.'}));localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Il cliente vuole rifare il bagno',d:%d}]));" % (json.dumps(json.dumps(PONTE)), json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps(CL)), t0)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    ctx.route("https://openrouter.ai/**", orr)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8809/"); pg.wait_for_timeout(4500)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(600)
    P = lambda: {x["id"]: x for x in pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")}
    print("3) prova del funzionario")
    pg.evaluate("_squadra.cervelloFunzionario('p1', true)"); pg.wait_for_timeout(5000)
    fz = P()["p1"].get("funz") or {}
    check(fz.get("esito") == "integrazioni" and len(fz.get("rischi", [])) == 2 and fz["rischi"][0]["grav"] == "alta" and "SUE" in fz.get("ente", ""), "il funzionario fa l'istruttoria: chiederebbe integrazioni, 2 rischi con il rimedio")
    rq = [x for x in log if x["n"] == "ia" and "FUNZIONARIO ISTRUTTORE" in x["sys"]]
    check(rq and "DOCUMENTI:" in rq[-1]["user"] and "Rossi" not in rq[-1]["user"] and "Mario" not in rq[-1]["user"], "al funzionario vanno dati anonimi, con l'elenco dei documenti")
    check("FAI l'istruttoria" in rq[-1]["sys"] and "RICERCA WEB" in rq[-1]["sys"], "il funzionario fa davvero l'istruttoria (non recita) e verifica sul web")
    check(pg.evaluate("_squadra.misureTraguardi().funz") == 0, "traguardo: 0% delle pratiche passa (c'è un rischio alto aperto)")
    print("1+2+4+5) chat: obiettivo, secondo parere, miglior tecnico, traguardi")
    pg.evaluate("vaiTab('studio');aggiornaStudio();apriPraticaStudio('p1')"); pg.wait_for_timeout(600)
    pg.fill("#ass-in", "Che pratica serve per il bagno e quanto costa?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()")
    for _ in range(40):
        pg.wait_for_timeout(500)
        if not pg.evaluate("!!document.querySelector('.ass-scrive')"): break
    pg.wait_for_timeout(800)
    M = pg.evaluate("JSON.parse(localStorage.ass_p_p1)"); a = [m for m in M if m["r"] == "a"]
    check(len(a) == 1, "una domanda = una risposta (il secondo parere non aggiunge messaggi)")
    check(a and "OBIETTIVO:" not in a[-1]["t"], "la riga OBIETTIVO non resta nel testo")
    ob = P()["p1"].get("obiettivo") or {}
    check(ob.get("da") == "tecnico" and "marzo" in ob.get("t", ""), "il tecnico ha capito l'obiettivo del cliente: %s" % ob.get("t"))
    check(a and (a[-1].get("ctrl") or {}).get("esito") == "ok", "secondo parere automatico: confermato (%s)" % (a[-1].get("ctrl") if a else None))
    ctl = [x for x in log if x["n"] == "ia" and "CONTROLLORE QUALITÀ" in x["sys"]]
    check(ctl and "art. 6-bis" in ctl[-1]["user"], "il secondo parere ricontrolla proprio quella risposta")
    check(pg.evaluate("[...document.querySelectorAll('.ass-ctrl')].some(x=>/confermato/.test(x.innerText))"), "sotto la risposta compare il bollino «confermato»")
    if SCH: pg.evaluate("[...document.querySelectorAll('.ass-ctrl')].pop().scrollIntoView({block:'center'})"); pg.screenshot(path=SCH + "/secondo-parere.png")
    ch = [x for x in log if x["n"] == "ia" and x["sys"].startswith("Sei un assistente esperto")]
    s = ch[-1]["sys"] if ch else ""
    check("IL RISULTATO, NON IL MODULO" in s and "e dopo cosa succede?" in s, "istruzioni: il risultato, non il modulo (altitudine)")
    check("COME IL MIGLIORE DEL SETTORE" in s and "DATI VERI" in s and "più PROFONDA" in s, "istruzioni: la domanda del miglior tecnico (profondità)")
    check("PROVA DEL FUNZIONARIO" in s and "asseverazione" in s, "i tecnici conoscono i rischi trovati dal funzionario")
    check("TRAGUARDI MISURATI" in s and "oggi 0%" in s, "i tecnici conoscono i traguardi dello studio")
    istr = pg.evaluate("_squadra.istrSquadra(JSON.parse(localStorage.getItem('ass_pratiche'))[0])")
    check("OBIETTIVO DEL CLIENTE" in istr and "marzo" in istr, "dalla prossima domanda i tecnici leggono l'obiettivo")
    print("Faldone")
    clic('[data-ptab="doc"]'); pg.wait_for_timeout(500)
    tx = pg.inner_text("#studio-box")
    check("Obiettivo del cliente" in tx and "Capito da" in tx and "Prova del funzionario" in tx and "chiederebbe integrazioni" in tx and "rimedio" in tx, "nel Faldone: obiettivo del cliente e prova del funzionario con i rimedi")
    if SCH: pg.evaluate("document.querySelectorAll('#studio-box details.ass-fsez').forEach(d=>{if(/funzionario/i.test(d.innerText))d.open=true})"); pg.evaluate("(document.querySelector('.ass-obp')||document.body).scrollIntoView()"); pg.screenshot(path=SCH + "/faldone-obiettivo-funzionario.png")
    clic('[data-ass-obp="p1"]'); pg.fill("#ass-obp-t", "Bagno finito entro aprile per Mario Rossi"); clic('[data-ass-obpsalva="p1"]')
    ob = P()["p1"].get("obiettivo") or {}
    check(ob.get("da") == "titolare" and "aprile" in ob.get("t", ""), "il titolare può scrivere l'obiettivo")
    ist2 = pg.evaluate("_squadra.istrSquadra(JSON.parse(localStorage.getItem('ass_pratiche'))[0])")
    check("Rossi" not in ist2 and "aprile" in ist2, "l'obiettivo arriva all'IA senza il nome del cliente")
    print("passaggio a Inviata")
    clic('[data-ass-studio]'); pg.wait_for_timeout(300)
    clic('[data-ass-fase="p1|inviata"]'); pg.wait_for_timeout(300)
    tx = pg.inner_text("#studio-box"); pp = P()["p1"]
    check("1 rischio alto ancora da sistemare" in tx, "passando a «Inviata» avvisa che c'è un rischio alto ancora aperto")
    check(pp.get("inviataD") and pp.get("funzPresto"), "data dell'invio segnata e il funzionario ripasserà da solo")
    clic('[data-ass-funzr="p1|0"]')
    pg.evaluate("localStorage.setItem('ass_x','1')")
    check((P()["p1"]["funz"]["rischi"][0]).get("ok") is True and pg.evaluate("_squadra.misureTraguardi().funz") == 100, "segnato il rimedio, il traguardo sale al 100%")
    print("Cervello: traguardi")
    clic('[data-ass-cerv]'); pg.wait_for_timeout(500)
    tx = pg.evaluate("document.querySelector('#studio-box').textContent")
    check("Traguardi dello studio" in tx and "prova del funzionario" in tx and "Funzionario" in tx, "nel Cervello: traguardi e il Funzionario nella squadra dei cervelli")
    if SCH: pg.evaluate("document.querySelector('.ass-trag').scrollIntoView()"); pg.screenshot(path=SCH + "/traguardi.png")
    pg.fill('[data-ass-trag="giorni"]', "15"); pg.dispatch_event('[data-ass-trag="giorni"]', "change"); pg.wait_for_timeout(300)
    check(pg.evaluate("JSON.parse(localStorage.ass_traguardi).giorni") == 15, "il titolare cambia il traguardo dei giorni")
    print("ufficio H24")
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')"); pg.evaluate("_h24Sync()"); pg.wait_for_timeout(1500)
    sy = [x for x in log if x["n"] == "sync"]; b = sy[-1]["b"] if sy else {}
    im = {x["id"]: x for x in b.get("impronte", [])}
    check("FUNZIONARIO ISTRUTTORE" in b.get("sisFunz", "") and im.get("p3", {}).get("serveFunz") and "DOCUMENTI:" in im["p3"].get("fzDom", "") and not im.get("p1", {}).get("serveFunz") and "Rossi" not in json.dumps(im), "sync: istruzioni del funzionario e domanda anonima per l'ufficio H24 (la pratica appena controllata aspetta)")
    pg.evaluate("_h24Ritira()"); pg.wait_for_timeout(1500)
    f3 = P()["p3"].get("funz") or {}
    pr = [x for x in log if x["n"] == "presi"]
    check(f3.get("esito") == "bocciata" and f3.get("h24") and pr and "funz-1" in pr[-1]["b"]["ids"], "la prova fatta di notte dall'ufficio H24 entra nella pratica")
    check(not errs, "nessun errore JavaScript: %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
