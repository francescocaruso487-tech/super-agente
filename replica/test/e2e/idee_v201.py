# v201: sentinelle (pannello + cambiamenti tra le novità), capo dei tecnici (pagella, smistamento, precedenze anche all'H24),
# titoli delle sentenze sistemati. Server locale su docs/ alla porta 8795:  (cd docs && python3 -m http.server 8795)
import json
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "cd" * 24
log = []; ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if u.endswith("/cf/v1/chat/completions"):
        b = json.loads(r.request.post_data); sysm = (b["messages"][0] or {}).get("content", ""); user = b["messages"][-1]["content"]
        log.append({"n": "ia", "sys": sysm[:80], "user": user if isinstance(user, str) else ""})
        if "CAPO dei tecnici" in sysm:
            txt = json.dumps({"pratiche": [{"p": "P1", "prio": 1, "aggiungi": ["ingegnere", "geometra", "inventato"], "perche": "Scadenza della CILA tra due giorni"}, {"p": "P2", "prio": 3, "aggiungi": [], "perche": "Può aspettare"}], "nota": "Il geometra lavora bene; oggi prima la CILA."})
        else: txt = "NESSUNA"
        return r.fulfill(json={"choices": [{"message": {"content": txt}}], "usage": {"total_tokens": 40}}, headers=H)
    if "/studio/" in u:
        if u.endswith("/sync"): log.append({"n": "sync", "b": json.loads(r.request.post_data)})
        return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
    return r.fulfill(status=404, json={}, headers=H)
SENT = {"sentenze": [{"id": "tar_na-202606860-2026", "sede": "TAR Campania · Napoli", "num": "202606860", "data": "2026-11-23", "tipo": "Sentenza breve", "esito": "Dichiara inammissibile", "oggetto": "ESECUZIONE DELL'ORDINANZA DI SGOMBERO E DEMOLIZIONE - PUC DI CASERTA", "temi": ["abusi"], "link": "https://x", "nuova": "2026-12-07"}]}
import datetime as dt
ora = dt.datetime.utcnow().replace(microsecond=0).isoformat() + "Z"
SENTI = {"aggiornato": ora, "sentinelle": [{"id": "comune", "nome": "Comune di Caserta", "ic": "🏛️", "pagine": ["ce-albo", "ce-bandi"]}, {"id": "fisco", "nome": "Fisco e catasto", "ic": "🧾", "pagine": ["ade-provv"]}],
         "pagine": {"ce-albo": {"sent": "comune", "nome": "Comune di Caserta · albo pretorio", "url": "https://comune.caserta.it/albo", "ok": True, "err": "", "ultimo_cambio": ora}, "ce-bandi": {"sent": "comune", "nome": "Comune di Caserta · bandi", "url": "", "ok": False, "err": "link non trovato nella home"}, "ade-provv": {"sent": "fisco", "nome": "Agenzia Entrate · provvedimenti", "url": "https://ade", "ok": True, "err": ""}},
         "cambi": [{"id": "ce-albo-x", "sent": "comune", "sic": "🏛️", "snome": "Comune di Caserta", "pag": "ce-albo", "pnome": "Comune di Caserta · albo pretorio", "url": "https://comune.caserta.it/albo", "d": ora, "n": 2, "righe": [{"t": "Ordinanza n. 45 demolizione opere abusive via Roma", "u": "https://comune.caserta.it/ord45.pdf"}, {"t": "Avviso pubblico manutenzione strade"}]}]}
oggi = dt.date.today().isoformat(); dopo = (dt.date.today() + dt.timedelta(days=2)).isoformat()
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "team": [], "stato": "aperta", "agg": 1, "n": 1, "creata": 1, "cliente": "c1", "compiti": [{"t": "Depositare la CILA", "d": dopo}], "fatti": ["x"]},
      {"id": "p2", "titolo": "Bianchi – APE", "fig": "ingegnere", "team": [], "stato": "aperta", "agg": 1, "n": 1, "creata": 1, "cliente": "c2", "fatti": ["y"]}]
CL = [{"id": "c1", "nome": "Mario Rossi"}, {"id": "c2", "nome": "Anna Bianchi"}]
ST = [{"fig": "geometra", "t": "x", "d": 0}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));localStorage.setItem('ass_libere','false');localStorage.setItem('ass_h24','\"no\"');localStorage.setItem('ass_capo',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_studio_stato',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));"
BASE += "localStorage.setItem('ass_ponte',%s);localStorage.setItem('ass_cf_ok','true');localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);" % (json.dumps(json.dumps(PONTE)), json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps(CL)))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.route("**/data/sentenze.json*", lambda r: r.fulfill(json=SENT))
    ctx.route("**/data/sentinelle.json*", lambda r: r.fulfill(json=SENTI))
    ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=404, json={}, headers=H))
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8795/"); pg.wait_for_timeout(4000)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(600)
    # 1) titolo sentenza: numero/anno e frase normale
    t = pg.evaluate("(state.news.find(x=>x.sentenza)||{}).titolo||''")
    check("6860/2026" in t and "Esecuzione dell'ordinanza" in t and "PUC" in t and "SGOMBERO" not in t, "titolo sentenza leggibile: %s" % t)
    # 2) sentinelle: cambiamenti tra le novità + pannello
    sn = pg.evaluate("state.news.filter(x=>x.sentinella).map(x=>x.titolo)")
    check(len(sn) == 2 and "Ordinanza n. 45" in sn[0], "cambiamenti delle sentinelle tra le novità: %s" % sn)
    check(pg.locator("[data-sentinelle]").count() == 1, "riga Sentinelle nel menu Altro")
    clic("[data-sentinelle]"); pg.wait_for_timeout(800)
    tx = pg.inner_text("#sen-ov")
    check("2 sentinelle guardano 3 pagine" in tx and "rispondono 2" in tx and "Ordinanza n. 45" in tx, "pannello sentinelle con conteggi e cambiamento")
    check(pg.locator('#sen-ov a[href$="ord45.pdf"]').count() == 1, "il PDF nuovo si apre dal pannello")
    clic("[data-sen-stato]"); tx = pg.inner_text("#sen-ov")
    check("link non trovato nella home" in tx and "Agenzia Entrate · provvedimenti" in tx, "stato delle pagine con l'errore di quella che non risponde")
    clic('[data-sen-f="fisco"]'); check("Nessun cambiamento per questa sentinella" in pg.inner_text("#sen-ov"), "filtro per sentinella")
    clic("[data-sen-x]"); check(pg.locator("#sen-ov").count() == 0, "pannello si chiude")
    # 3) capo dei tecnici
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(500)
    check("Il capo dei tecnici" in pg.inner_text("#studio-box"), "il capo compare nello Studio")
    pgl = pg.evaluate("pagellaTecnici().filter(x=>x.guida).map(x=>[x.f.id,x.voto,x.giorni])")
    check(len(pgl) == 2 and all(0 <= v <= 100 for _, v, _ in pgl), "pagella dei tecnici con voto 0-100: %s" % pgl)
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')")
    k = len(log); pg.evaluate("capoGiro(true)"); pg.wait_for_timeout(6000)
    L = log[k:]; capo = [x for x in L if x["n"] == "ia" and "Rossi" not in x["user"] and "P1 |" in x["user"]]
    check(bool(capo), "il capo chiede all'IA lo smistamento (%s)" % [x["n"] for x in L])
    check(bool(capo) and "Mario" not in capo[0]["user"] and "Bianchi" not in capo[0]["user"], "pratiche ANONIME nella richiesta del capo")
    P = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")
    check(P[0].get("prio") == 1 and P[0].get("team") == ["ingegnere"] and P[1].get("prio") == 3, "precedenze e squadra aggiornate (niente id inventati, niente doppioni): %s" % [(x.get("prio"), x.get("team")) for x in P])
    c = pg.evaluate("JSON.parse(localStorage.getItem('ass_capo'))")
    check("geometra lavora bene" in (c.get("nota") or "") and "geometra" in c.get("pigri", []), "nota del capo e tecnici mandati a studiare: %s" % c.get("pigri"))
    sy = [x for x in log[k:] if x["n"] == "sync"]
    check(bool(sy) and sy[-1]["b"]["pratiche"][0]["prio"] == 1 and [x["id"] for x in sy[-1]["b"]["pratiche"]][:1] == ["p1"], "l'ufficio H24 riceve le precedenze, prima l'urgente")
    tx = pg.inner_text("#studio-box")
    check("Prima di tutto" in tx and "oggi prima la CILA" in tx, "lo Studio mostra la nota del capo e le urgenti")
    clic("[data-ass-capotog]"); check("/100" in pg.inner_text("#studio-box"), "pagella visibile")
    check(not errs, "nessun errore JavaScript %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
