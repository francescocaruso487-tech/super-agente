# v213: idee dai progetti di agenti: rifai finché è giusto sul telefono, lezioni, lavagna e controlli nel pannello, lezioni nel sync.
# Server locale su docs/ alla porta 8813:  (cd docs && python3 -m http.server 8813)
import json, datetime as dt
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "ab" * 24
log = []; ok = True
def check(c, m):
    global ok; print(("OK  " if c else "ERR ") + m); ok = ok and c
SMIST = [{"id": "sm-1", "pid": "p1", "titolo": "CILA bagno", "nid": "n-x", "nt": "Nuove regole per la CILA in Campania", "u": "https://regione.campania.it/x", "f": "Regione Campania", "data": "2026-12-07", "liv": "attenzione", "perche": "cambia il modulo della CILA", "d": 1}]
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if u.endswith("/cf/v1/chat/completions"):
        b = json.loads(r.request.post_data); sysm = b["messages"][0]["content"]; user = b["messages"][-1]["content"]
        log.append({"n": "ia", "sys": sysm[:200], "user": user if isinstance(user, str) else ""})
        if "cervello dei COMUNI" in sysm: txt = json.dumps({"regolamento": {"t": "RUEC approvato con delibera n. 10 del 2020", "u": "https://comune.caserta.it/ruec"}, "piano": {"t": "PUC 2022", "u": "https://comune.caserta.it/puc"}, "sue": {"t": "Portale telematico SUE", "u": "https://comune.caserta.it/sue"}, "oneri": {"t": "", "u": ""}, "vincoli": ["Reggia: vincolo UNESCO"], "note": [], "fonti": [{"t": "Comune di Caserta", "u": "https://comune.caserta.it"}]})
        elif "cervello delle CHECKLIST" in sysm and "CONTROLLO dello studio" in user: txt = json.dumps([{"t": "Titolo giusto", "norma": "D.P.R. 380/2001", "art": "art. 6-bis", "link": "https://www.normattiva.it/a"}, {"t": "Asseverazione", "norma": "D.P.R. 380/2001", "art": "art. 6-bis c. 2", "link": "https://www.normattiva.it/b"}, {"t": "Catasto", "norma": "L. 122/2010", "art": "art. 19", "link": "https://www.normattiva.it/c"}])
        elif "cervello delle CHECKLIST" in sysm: txt = json.dumps([{"t": "Verificare che l'intervento rientri nella CILA", "norma": "D.P.R. 380/2001", "art": "art. 6-bis", "link": "https://www.normattiva.it/x", "fase": "corso"}, {"t": "Senza norma", "norma": ""}])
        elif "Sei lo STRATEGA" in sysm: txt = json.dumps({"da": "bagno vecchio", "a": "bagno nuovo spendendo poco", "strade": [{"nome": "CILA con bonus casa", "tipo": "economica", "passi": ["CILA", "bonifico parlante"], "tempi": "1 mese", "costi": "1.500 euro", "resa": "detrazione 50%", "rischi": "nessuno", "bonus": ["Bonus casa"], "norme": ["art. 16-bis TUIR"]}, {"nome": "Edilizia libera", "tipo": "veloce", "passi": ["lavori subito"], "tempi": "1 settimana", "costi": "0", "resa": "-", "rischi": "niente detrazione", "bonus": [], "norme": ["art. 6 DPR 380/2001"]}], "consiglio": "Conviene la CILA con il bonus casa.", "subito": "Chiedere i preventivi", "serve": "", "fonti": [{"t": "Agenzia Entrate", "u": "https://www.agenziaentrate.gov.it/x"}]})
        elif "un mese dopo la fine della pratica" in sysm: txt = "Gentile {{CLIENTE.NOME}},\ncome va con il bagno nuovo?\n{{TECNICO.NOME}}"
        elif "CAPO dei tecnici" in sysm: txt = json.dumps({"pratiche": [], "nota": "ok"})
        elif "segreteria tecnica" in sysm: txt = "NESSUNA"
        else: txt = "Va bene."
        return r.fulfill(json={"choices": [{"message": {"content": txt}}]}, headers=H)
    if u.endswith("/studio/sync"): log.append({"n": "sync", "b": json.loads(r.request.post_data)})
    if u.endswith("/studio/presi"): log.append({"n": "presi", "b": json.loads(r.request.post_data)})
    if u.endswith("/studio/risultati"): return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}, "smist": SMIST, "smistSt": {"ultimo": 1, "giri": 3, "collegate": 1, "dubbie": 1}, "cervelli": CERV, "cervelliSt": {"ultimo": 1, "log": [{"d": 2, "chi": "strat", "t": "Strategia pronta"}]}}, headers=H)
    return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
CERV = [{"id": "nr-1", "tipo": "norma", "pid": "p1", "k": "dlgs192/2005", "breve": "D.Lgs. 192/2005", "nome": "Energia", "dal": "2026-11-30", "atto": "D.L. 30 novembre 2026", "art": ["art. 4"], "d": 1},
        {"id": "comuni-1", "tipo": "comuni", "nome": "Marcianise", "j": {"regolamento": {"t": "RUEC di Marcianise", "u": "https://comune.marcianise.ce.it/ruec"}, "vincoli": [], "note": []}, "web": [{"title": "Comune", "uri": "https://comune.marcianise.ce.it"}], "mod": "x", "d": 1}]
NORME = {"aggiornato": "2026-12-07", "norme": {"dpr380/2001": {"k": "dpr380/2001", "breve": "D.P.R. 380/2001", "nome": "Testo unico edilizia", "ultima": {"d": "2026-02-28", "atto": "LEGGE 27 febbraio 2026, n. 26", "art": ["art. 6-bis"]}, "eventi": [{"d": "2026-02-28", "atto": "LEGGE 27 febbraio 2026, n. 26", "art": ["art. 6-bis"]}, {"d": "2020-01-01", "atto": "vecchio", "art": []}]}}, "non_trovate": []}
t0 = int(dt.datetime(2025, 6, 1).timestamp() * 1000); chiusa = int((dt.datetime.now() - dt.timedelta(days=40)).timestamp() * 1000)
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "fase": "corso", "faseD": t0, "agg": t0, "n": 1, "creata": t0, "cliente": "c1", "note": "CILA ai sensi del D.P.R. 380/2001 per il bagno", "imm": {"comune": "Caserta"}, "fatti": [{"t": "Sopralluogo fatto", "d": t0}]},
      {"id": "p2", "titolo": "Rossi – CILA cucina", "fig": "geometra", "stato": "archiviata", "faseD": chiusa, "agg": chiusa, "n": 1, "creata": t0, "cliente": "c1"}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tel": "333 1234567", "profilo": [{"t": "È ansioso per i tempi"}]}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));localStorage.setItem('ass_libere','false');localStorage.setItem('ass_h24','\"no\"');localStorage.setItem('ass_capo',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_studio_stato',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_fald_auto','\"no\"');localStorage.setItem('ass_squadra',JSON.stringify({giro:Date.now()}));"
BASE += "localStorage.setItem('ass_ponte',%s);localStorage.setItem('ass_cf_ok','true');localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);localStorage.setItem('ass_tecnico',JSON.stringify({nome:'Francesco Caruso',titolo:'Geom.'}));" % (json.dumps(json.dumps(PONTE)), json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps(CL)))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.route("**/data/norme.json*", lambda r: r.fulfill(json=NORME))
    ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=404, json={}, headers=H))
    W = {"log": [{"d": 2, "chi": "strat", "t": "Strategia pronta (dopo 2 tentativi) · dalla lavagna"}], "lavagna": [{"id": "lv1", "d": 1765000000000, "da": "smistatore", "per": "strat", "pid": "p1", "titolo": "CILA bagno", "t": "Notizia nuova: cambia la CILA", "fatto": 1765000001000, "esito": "fatto"}, {"id": "lv2", "d": 1765000002000, "da": "norme", "per": "ckn", "pid": "p1", "titolo": "CILA bagno", "t": "D.P.R. 380/2001 cambiato"}],
         "pausa": {"comuni": 9999999999999}, "lez": {"strat": ["la strada N non cita la norma su cui si basa"]}, "tappa": {"lavoro": "funz", "passo": "ctrl", "d": 1}, "no": 2}
    extra = "localStorage.setItem('ass_cervelli_h24',%s);localStorage.setItem('ass_lezioni',%s);" % (json.dumps(json.dumps(W)), json.dumps(json.dumps([{"t": "Controlla sempre lo stato legittimo prima di tutto", "d": 1, "fid": 0.9}, {"t": "Lezione poco affidabile", "d": 1, "fid": 0.1}])))
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + extra + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8813/"); pg.wait_for_timeout(4500)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(600)
    # 1) il controllo dello studio (stesse regole del Worker)
    c1 = pg.evaluate("_squadra.controllaLavoro('strat',{strade:[{nome:'a',passi:['x'],norme:[]}],consiglio:''},true)")
    check(len(c1) >= 3 and any("norma" in x for x in c1) and any("2 strade" in x for x in c1), "controllo: strategia con una strada sola, senza norma e senza consiglio (%s)" % c1)
    c2 = pg.evaluate("_squadra.controllaLavoro('ckn',[{t:'a',norma:'DPR 380',art:'art. 6',link:'https://n.it'},{t:'b',norma:'DPR 380',art:'art. 7',link:'https://n.it'},{t:'c',norma:'DPR 380',art:'art. 8'}],true)")
    check(c2 == [], "controllo: checklist giusta passa")
    # 2) rifai finché è giusto sul telefono: la checklist con una voce sola viene rifatta sapendo cosa manca
    pg.evaluate("_squadra.cervelloChecklist('p1', true)"); pg.wait_for_timeout(5000)
    ck = (pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")[0].get("ckn") or {}).get("voci", [])
    check(len(ck) == 3, "🔁 checklist rifatta dopo il controllo: %d voci" % len(ck))
    rich = [x for x in log if x["n"] == "ia" and "cervello delle CHECKLIST" in x["sys"]]
    check(len(rich) == 2 and "troppe poche voci" in rich[1]["user"], "🔁 il secondo tentativo sa cosa correggere")
    check(all("Rossi" not in x["user"] for x in rich), "🔁 anche il secondo tentativo ha solo dati anonimi")
    sq = pg.evaluate("JSON.parse(localStorage.getItem('ass_squadra')||'{}')")
    check(any("rifatta dopo il controllo" in x["t"] for x in sq.get("log", [])), "🔁 il diario del capo lo dice")
    # 3) lezioni: errori del cervello (Cloudflare + telefono) e lezioni affidabili dello studio
    lz = pg.evaluate("_squadra.lezioniCervello('strat')")
    check("non cita la norma" in lz and "stato legittimo" in lz and "poco affidabile" not in lz, "📚 lezioni nelle istruzioni del cervello")
    lc = pg.evaluate("_squadra.lezioniCervello('ckn')")
    check("troppe poche voci" in lc, "📚 l'errore trovato sul telefono diventa una lezione")
    # 4) pannello: lavagna, pausa, tappa, lezioni, «no» del titolare
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(500)
    clic('[data-ass-studio]'); pg.wait_for_timeout(400)
    clic('[data-ass-cerv]'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('#studio-box details').forEach(d=>d.open=true)")
    tx = pg.inner_text("#studio-box")
    check("Lavagna dei cervelli" in tx and "da smistatore" in tx and "1 lavori in attesa" in tx, "📋 pannello: la lavagna con i passaggi di lavoro")
    check("in pausa" in tx and "Lavoro a metà" in tx and "ha imparato" in tx and "2 proposte che hai rifiutato" in tx, "🛡️ pannello: pausa, tappa, lezioni e «no»")
    # 5) sync: le lezioni dello studio vanno anche al Worker
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')"); pg.evaluate("_h24Sync()"); pg.wait_for_timeout(1500)
    sy = [x for x in log if x["n"] == "sync"]
    check(sy and "stato legittimo" in json.dumps(sy[-1]["b"].get("lezioni", [])), "sync: lezioni dello studio all'ufficio H24")
    check(not errs, "nessun errore JavaScript: %s" % errs)
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI"); exit(0 if ok else 1)
