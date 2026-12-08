# v207: squadra dei cervelli (anti-bufala, norme con la data, comuni, fasi, checklist con norme, dopo la pratica, documenti, capo)
# e collegamento con lo smistatore del Worker (impronte anonime nel sync, notizie collegate ritirate nei fatti).
# Server locale su docs/ alla porta 8807:  (cd docs && python3 -m http.server 8807)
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
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8807/"); pg.wait_for_timeout(4500)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(600)
    P = lambda: pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")
    # 1) anti-bufala: la notizia «EdilIA» del 1° aprile è dubbia, una notizia ufficiale no
    d1 = pg.evaluate("notiziaDubbia({titolo:'Edilizia 4.0: permessi in automatico, rivoluzione senza precedenti in 180 secondi',pubblicata:'2025-04-01T06:00:00Z',tipo:'stampa'})")
    d2 = pg.evaluate("notiziaDubbia({titolo:'Decreto pubblicato in Gazzetta',pubblicata:'2026-04-01T06:00:00Z',tipo:'ufficiale'})")
    check("pesce d'aprile" in d1 and "sensazionali" in d1 and d2 == "", "anti-bufala: EdilIA dubbia (%s), la Gazzetta no" % d1)
    v = pg.evaluate("verifica({titolo:'x',dubbia:'uscita il 1° aprile'}).liv"); check(v == "dub", "nella Rassegna la notizia dubbia ha il bollino «Da verificare»")
    # 2) il capo fa il giro: norme con la data, dopo la pratica, comuni, checklist, messaggio al cliente
    pg.evaluate("cervelloCapo(true)"); pg.wait_for_timeout(7000)
    p1, p2 = P()
    fn = [f for f in p1.get("fatti", []) if f["t"].startswith("⚖️")]
    check(len(fn) == 1 and "28/02/2026" in fn[0]["t"] and "va controllato quale versione" in fn[0]["t"], "cervello delle norme: il cambio del 2026 (dopo l'apertura) entra nei fatti con la data, quello del 2020 no: %s" % [f["t"][:90] for f in fn])
    pg.evaluate("cervelloCapo(true)"); pg.wait_for_timeout(3000)
    check(len([f for f in P()[0]["fatti"] if f["t"].startswith("⚖️")]) == 1, "nessun doppione al secondo giro")
    C = pg.evaluate("JSON.parse(localStorage.getItem('ass_comuni')||'{}')")
    check("caserta" in C and "RUEC" in C["caserta"]["regolamento"]["t"], "cervello dei comuni: scheda di Caserta pronta")
    ck = P()[0].get("ckn") or {}
    check(len(ck.get("voci", [])) == 1 and ck["voci"][0]["norma"] == "D.P.R. 380/2001", "cervello delle checklist: solo le voci con la norma (%s)" % ck.get("voci"))
    req = [x for x in log if x["n"] == "ia" and "CHECKLIST" in x["sys"]]
    check(req and "Rossi" not in req[-1]["user"] and "Mario" not in req[-1]["user"], "alla checklist vanno dati anonimi")
    dp = P()[1].get("dopo") or {}
    check(any("Agibilità" in x["t"] for x in dp.get("voci", [])) and "{{CLIENTE.NOME}}" in (dp.get("msg") or {}).get("t", ""), "dopo la pratica: scadenze (agibilità) e messaggio con i segnaposto")
    rq = [x for x in log if x["n"] == "ia" and "un mese dopo" in x["sys"]]
    check(rq and "ansioso" in rq[-1]["user"] and "Rossi" not in rq[-1]["user"], "il messaggio tiene conto del carattere del cliente, senza il nome: %s" % (rq[-1]["user"][:300] if rq else "nessuna richiesta"))
    st = P()[0].get("strat") or {}
    check(len(st.get("strade", [])) == 2 and "CILA" in st.get("consiglio", ""), "cervello stratega: 2 strade confrontate e un consiglio")
    rs = [x for x in log if x["n"] == "ia" and "STRATEGA" in x["sys"]]
    check(rs and "Rossi" not in rs[-1]["user"] and "Mario" not in rs[-1]["user"], "allo stratega vanno dati anonimi")
    istr = pg.evaluate("_squadra.istrSquadra(JSON.parse(localStorage.getItem('ass_pratiche'))[0])")
    check("DATE CHE CONTANO" in istr and "SCHEDA DEL COMUNE DI CASERTA" in istr and "Responsabile di questa fase" in istr and "CHECKLIST DEI REQUISITI" in istr and "STRATEGIA DELLO STUDIO" in istr, "i tecnici leggono date, comune, fase e checklist")
    # 3) Studio: dopo la pratica col nome vero, documenti da preparare al cambio di fase, bacheca con responsabile
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(500)
    clic('[data-ass-studio]'); pg.wait_for_timeout(400)
    tx = pg.inner_text("#studio-box")
    check("Dopo la pratica" in tx and "Gentile Mario Rossi" in tx, "nello Studio il messaggio di un mese dopo ha il nome vero")
    clic('[data-ass-fase="p1|inviata"]'); pg.wait_for_timeout(300)
    tx = pg.inner_text("#studio-box")
    check("Documenti da preparare" in tx and "Bozza per la fase" in tx, "al cambio di fase il cervello dei documenti propone la bozza")
    # 4) Cervello: pannello della squadra e tab Comuni
    clic('[data-ass-cerv]'); pg.wait_for_timeout(500)
    tx = pg.inner_text("#studio-box")
    check("La squadra dei cervelli" in tx, "pannello «La squadra dei cervelli» nel Cervello")
    clic('[data-ass-csez="comuni"]'); tx = pg.inner_text("#studio-box")
    check("Caserta" in tx and "RUEC" in tx, "tab Comuni con la scheda")
    # 5) ufficio H24: impronte anonime e notizie collegate dallo smistatore
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')"); pg.evaluate("_h24Sync()"); pg.wait_for_timeout(1500)
    sy = [x for x in log if x["n"] == "sync"]
    b = sy[-1]["b"] if sy else {}
    im = b.get("impronte", [])
    check(len(im) == 2 and "Rossi" not in json.dumps(im) and "Sei la segreteria" in b.get("sisSmist", ""), "sync: impronte anonime e istruzioni dello smistatore (%s)" % json.dumps(im)[:200])
    check("STRATEGA" in b.get("sisStrat", "") and "COMUNI" in b.get("sisComuni", "") and "CHECKLIST" in b.get("sisCkn", "") and im[0].get("ctx") and "dpr380/2001" in im[0].get("norme", []) and any(c["k"] == "caserta" for c in b.get("comuni", [])), "sync: istruzioni e contesto anonimo per stratega, comuni, checklist e norme H24")
    pg.evaluate("_h24Ritira()"); pg.wait_for_timeout(1500)
    f = [x for x in P()[0]["fatti"] if x["t"].startswith("📬")]
    pr = [x for x in log if x["n"] == "presi"]
    check(len(f) == 1 and "Nuove regole per la CILA" in f[0]["t"] and pr and "sm-1" in pr[-1]["b"]["ids"], "la notizia collegata dallo smistatore entra nei fatti della pratica")
    fn2 = [x for x in P()[0]["fatti"] if "D.Lgs. 192/2005" in x["t"]]
    C2 = pg.evaluate("JSON.parse(localStorage.getItem('ass_comuni')||'{}')")
    check(len(fn2) == 1 and "marcianise" in C2 and C2["marcianise"].get("h24") and "nr-1" in pr[-1]["b"]["ids"] and "comuni-1" in pr[-1]["b"]["ids"], "i risultati dei cervelli H24 (norma cambiata, scheda del comune) entrano nell'app")
    check(not errs, "nessun errore JavaScript: %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
