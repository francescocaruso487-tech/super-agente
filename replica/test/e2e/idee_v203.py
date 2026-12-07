# v203: Faldone che si legge da solo, checklist dal testo, solleciti pronti, sentinella per pratica, parcella suggerita, agenda per Telegram.
# Server locale su docs/ alla porta 8797:  (cd docs && python3 -m http.server 8797)
import json, datetime as dt
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "ab" * 24
log = []; ok = True
def check(c, m):
    global ok; print(("OK  " if c else "ERR ") + m); ok = ok and c
oggi = dt.date.today(); fra = (oggi + dt.timedelta(days=20)).strftime("%d/%m/%Y")
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if u.endswith("/cf/v1/chat/completions"):
        b = json.loads(r.request.post_data); sysm = b["messages"][0]["content"]; user = b["messages"][-1]["content"]
        log.append({"n": "ia", "sys": sysm[:60], "user": user if isinstance(user, str) else ""})
        if "SOLLECITO" in sysm: txt = "Gentile {{CLIENTE.NOME}},\nle ricordo che ci servono:\n- visura catastale\nCordiali saluti\n{{TECNICO.NOME}}"
        elif "compensi professionali" in sysm: txt = json.dumps({"min": 900, "consigliato": 1200, "max": 1500, "voci": [{"t": "Progetto e pratica CILA", "euro": 900}, {"t": "Direzione lavori", "euro": 300}], "spese": [{"t": "Diritti di segreteria", "euro": 50}], "perche": "In linea con le tue pratiche simili.", "fonti": [{"t": "DM 17/06/2016", "u": "https://www.gazzettaufficiale.it/x"}]})
        elif "CAPO dei tecnici" in sysm: txt = json.dumps({"pratiche": [], "nota": "ok"})
        else: txt = "NESSUNA"
        return r.fulfill(json={"choices": [{"message": {"content": txt}}]}, headers=H)
    if u.endswith("/studio/sync"): log.append({"n": "sync", "b": json.loads(r.request.post_data)})
    return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
ora = dt.datetime.utcnow().replace(microsecond=0).isoformat() + "Z"
SENTI = {"aggiornato": ora, "sentinelle": [{"id": "comuni", "nome": "Comuni della zona", "ic": "📍", "pagine": ["albo-marcianise"]}], "pagine": {},
         "cambi": [{"id": "albo-marcianise-x", "sent": "comuni", "sic": "📍", "snome": "Comuni della zona", "pag": "albo-marcianise", "pnome": "Marcianise · albo pretorio", "url": "https://m.it/albo", "d": ora, "n": 2,
                    "righe": [{"t": "Ordinanza di demolizione opere abusive in Via Roma civico 15", "u": "https://m.it/ord.pdf"}, {"t": "Determina lavori manutenzione scuole"}]}]}
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "fase": "cliente", "faseD": 1, "agg": 1, "n": 1, "creata": 1, "cliente": "c1", "imm": {"comune": "Marcianise", "indirizzo": "Via Roma 15"}, "fatti": [{"t": "Sopralluogo fatto", "d": 1}], "compiti": [{"t": "Depositare {{CLIENTE.NOME}} la CILA", "d": (oggi + dt.timedelta(days=2)).isoformat()}]},
      {"id": "p2", "titolo": "Rossi – CILA cucina", "fig": "geometra", "stato": "chiusa", "agg": 1, "n": 1, "creata": 1, "cliente": "c1", "compenso": 1100}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tel": "333 1234567", "email": "m@r.it"}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));localStorage.setItem('ass_libere','false');localStorage.setItem('ass_h24','\"no\"');localStorage.setItem('ass_capo',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_studio_stato',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_fald_auto','\"no\"');"
BASE += "localStorage.setItem('ass_ponte',%s);localStorage.setItem('ass_cf_ok','true');localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);localStorage.setItem('ass_tecnico',JSON.stringify({nome:'Francesco Caruso',titolo:'Geom.'}));" % (json.dumps(json.dumps(PONTE)), json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps(CL)))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.route("**/data/sentinelle.json*", lambda r: r.fulfill(json=SENTI))
    ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=404, json={}, headers=H))
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8797/"); pg.wait_for_timeout(4500)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(600)
    P = lambda: pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")
    # 1) sentinella per pratica
    p1 = P()[0]; ft = [f["t"] for f in p1.get("fatti", []) if f["t"].startswith("🛰️")]
    check(len(ft) == 2, "le novità dell'albo di Marcianise vanno alla pratica di Marcianise: %s" % ft)
    cp = [c for c in p1.get("compiti", []) if c.get("auto")]
    check(len(cp) == 1 and "Via Roma" in cp[0]["prova"] and p1.get("prio") == 1, "l'ordinanza che nomina Via Roma diventa un compito urgente con la prova")
    pg.evaluate("abbinaSentinelle(%s)" % json.dumps(SENTI)); check(len([f for f in P()[0]["fatti"] if f["t"].startswith("🛰️")]) == 2, "nessun doppione al secondo giro")
    # 2) Faldone che si legge da solo (testo PDF finto tramite testoDi)
    pg.evaluate("ATTREZZI_S.testoDi = async () => 'AGENZIA DELLE ENTRATE Ufficio Provinciale di Caserta - Territorio\\nVisura per immobile\\nCategoria A/2 rendita catastale euro 500\\nIl permesso è valido fino al %s\\n'" % fra)
    pg.evaluate("""(async()=>{const r=indexedDB.open('ass_docs',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs',{keyPath:'id'}).createIndex('pid','pid');await new Promise(o=>r.onsuccess=o);const t=r.result.transaction('docs','readwrite');t.objectStore('docs').put({id:'d1',pid:'p1',nome:'documento.pdf',mime:'application/pdf',size:100,blob:new Blob(['%PDF'],{type:'application/pdf'}),creato:Date.now()});await new Promise(o=>t.oncomplete=o);})()""")
    pg.evaluate("localStorage.setItem('ass_fald_auto','\"si\"')"); pg.evaluate("_leggiFaldone()"); pg.wait_for_timeout(1500)
    d = pg.evaluate("""(async()=>{const r=indexedDB.open('ass_docs',1);await new Promise(o=>r.onsuccess=o);return await new Promise(o=>{const q=r.result.transaction('docs').objectStore('docs').get('d1');q.onsuccess=()=>{const x=q.result;o({cat:x.cat,letto:!!x.letto,testo:(x.testo||'').slice(0,30)})}})})()""")
    check(d["cat"] == "Catasto" and d["letto"], "il PDF letto da solo finisce in «Catasto»: %s" % d)
    sc = [c for c in P()[0]["compiti"] if c.get("da") == "d1"]
    check(len(sc) == 1 and fra.split("/")[0] in sc[0]["d"][-2:] and "valido fino" in sc[0]["prova"], "la data «valido fino al» diventa un compito con la prova")
    # 3) checklist che legge il testo + tipo di pratica dal titolo (CILA)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
    clic('[data-ass-vaip="p1"]'); pg.wait_for_timeout(500)
    has = pg.evaluate("document.querySelector('[data-ptab=doc]') && (document.querySelector('[data-ptab=doc]').click(),1)"); pg.wait_for_timeout(700)
    tx = pg.inner_text("#studio-box")
    check("Cosa serve" in tx, "la CILA nel titolo fa comparire la lista dei documenti che servono")
    # 4) parcella suggerita
    check("Parcella suggerita" in tx, "riquadro Parcella suggerita nel Faldone")
    k = len(log); clic('[data-ass-parcella="p1"]'); pg.wait_for_timeout(2500)
    pa = P()[0].get("parcella") or {}
    check(pa.get("cons") == 1200 and pa.get("simili") == 1, "parcella 1.200 € che tiene conto della pratica simile: %s" % {k2: pa.get(k2) for k2 in ("min", "cons", "max", "simili")})
    req = [x for x in log[k:] if x["n"] == "ia"]
    check(req and "1100 €" in req[-1]["user"] and "Rossi" not in req[-1]["user"] and "Verdi" not in req[-1]["user"], "all'IA vanno i compensi passati, senza nomi")
    t2 = pg.inner_text("#studio-box"); check("1.200 €" in t2, "la forbice si vede nel Faldone: %s" % (req[-1]["user"][:300] if req else t2[:300]))
    # 5) solleciti pronti (generati al giro del capo)
    clic('[data-ass-studio]'); pg.evaluate("capoGiro(true)"); pg.wait_for_timeout(4000)
    so = P()[0].get("sollecito") or {}
    check("{{CLIENTE.NOME}}" in so.get("t", ""), "sollecito scritto con i segnaposto (niente nomi all'IA)")
    tx = pg.inner_text("#studio-box")
    check("Solleciti pronti" in tx and "Gentile Mario Rossi" in tx, "nell'app il sollecito ha il nome vero")
    wa = pg.evaluate("(document.querySelector('[data-ass-sollinv]')||{}).href||''")
    check(wa.startswith("https://wa.me/393331234567?text=Gentile%20Mario%20Rossi"), "WhatsApp pronto con numero e testo")
    # 6) agenda anonima per il Buongiorno su Telegram
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')"); pg.evaluate("_h24Sync()"); pg.wait_for_timeout(1200)
    sy = [x for x in log if x["n"] == "sync"]
    ag = sy[-1]["b"].get("agenda", []) if sy else []
    check(ag and ag[0]["compiti"] and "Mario" not in json.dumps(ag) and "Rossi" not in json.dumps(ag), "agenda per il Buongiorno su Telegram, senza nomi: %s" % (ag[0]["compiti"][:1] if ag else ag))
    check(not errs, "nessun errore JavaScript %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
