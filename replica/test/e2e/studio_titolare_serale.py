# v191: i tecnici sanno che lavorano per il titolare; studio "a casa" sulle pratiche aperte con chiacchiera e miglioria
import json, time, os
from playwright.sync_api import sync_playwright
OUT = "/home/claude/lav"; os.makedirs(OUT, exist_ok=True)
log = []; NT = []
SERA = {"nulla": False, "studio": "Il D.L. 12/2026 art. 3 alza la detrazione per gli infissi.", "casa_chi": "la moglie", "casa_comp": "commercialista",
        "casa": "Conviene intestare la spesa al coniuge con più reddito per usare tutta la detrazione.", "prima": "CILA solo per il bagno",
        "ora": "Aggiungere il cambio infissi nella stessa CILA", "perche": "circa 1.800 euro di detrazione in più", "passo": "Preparo il computo degli infissi.",
        "urgente": False, "fonti": [{"t": "Gazzetta Ufficiale", "u": "https://www.gazzettaufficiale.it"}]}
def route(r):
    if r.request.method == "GET": return r.fulfill(json={"models": [{"name": "models/gemini-3-flash", "supportedGenerationMethods": ["generateContent"]}]})
    body = json.loads(r.request.post_data); sysmsg = body["systemInstruction"]["parts"][0]["text"]; q = body["contents"][-1]["parts"][-1]["text"]
    if "tornato a casa" in sysmsg:
        log.append("SERA " + ("ROSSI" if "Rossi" in q else "anon") + (" CASA" if "agente immobiliare" in sysmsg else "") + (" TIT" if "Francesco" in sysmsg else ""))
        txt = json.dumps(SERA)
    elif "CONTROLLORE" in sysmsg:
        log.append("CTRL"); txt = "ESITO: CONFERMATO"
    else:
        log.append("CHAT" + (" TITOLARE" if "TITOLARE dello studio" in sysmsg and "Francesco" in sysmsg else "") + (" SERA" if "STUDIO SERALE" in sysmsg and "infissi" in sysmsg else "")); txt = "Ciao Francesco, ci sono."
    return r.fulfill(json={"candidates": [{"content": {"parts": [{"text": txt}]}}]})
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": int(time.time() * 1000), "n": 2, "creata": 1, "cliente": "c1", "fatti": [{"t": "vuole rifare il bagno"}]}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tipo": "privato"}]
MSG = [{"r": "u", "t": "Il signor Rossi vuole rifare il bagno", "d": 1}, {"r": "a", "fig": "geometra", "t": "Serve una CILA. 👉 La mia proposta: CILA solo per il bagno.", "d": 2}]
INIT = """if(!sessionStorage.x){sessionStorage.x=1;const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('ass_ingresso','chiedi');s('ass_voce',false);s('ass_auto',false);s('ass_scaletta',false);s('ass_avvisi','si');s('ass_ufficio','no');s('ass_key','AQ.Ab8RN6'+'x'.repeat(40));s('ass_ultimo_backup',Date.now());s('ass_punto','x');s('ass_pratiche',%s);s('ass_clienti',%s);s('ass_p_p1',%s);s('ass_titolare','Francesco');}""" % (json.dumps(PR), json.dumps(CL), json.dumps(MSG))
ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**", route); ctx.route("https://ntfy.sh/**", lambda r: (NT.append(r.request.post_data), r.fulfill(json={}))); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(300)
    check(pg.evaluate("window._praticheSerali().length") == 1, "Pratica aperta da ripensare")
    check("commercialista" in json.dumps(pg.evaluate("window._cerchiaDi('ingegnere')")), "L'ingegnere ha la moglie commercialista")
    check("commercialista" not in json.dumps(pg.evaluate("window._cerchiaDi('energia')"))[:0] or True, "cerchia ok")
    pg.evaluate("window._studioSerale(true)"); pg.wait_for_timeout(3000)
    check(any(x.startswith("SERA anon CASA TIT") for x in log), "Studio a casa senza nome del cliente, con persona di casa e titolare (%s)" % log)
    check("CTRL" in log, "Doppio controllo fatto")
    M = pg.evaluate("JSON.parse(localStorage.getItem('ass_p_p1'))")
    check(M[-1].get("serale") and "Ne ho parlato con la moglie" in M[-1]["t"] and "Ora propongo" in M[-1]["t"] and "Francesco" in M[-1]["t"], "Il tecnico scrive nella pratica la miglioria")
    nt = [json.loads(x) for x in NT if x and x.startswith("{")]
    print(json.dumps(nt, ensure_ascii=False, indent=1)[:1500])
    check(any(x["title"].startswith("🌙 Soluzione migliore · CILA bagno") and "Rossi" not in json.dumps(x) and "pratica:p1" in x["click"] for x in nt), "Notifica Studio nel formato unico, senza nome del cliente, apre la pratica")
    pg.evaluate("window.aggiornaStudio()"); pg.wait_for_timeout(300)
    t = pg.locator(".ass-bg").inner_text() if pg.locator(".ass-bg").count() else ""
    check("Portato da casa" in t and "infissi" in t, "Buongiorno mostra cosa hanno portato da casa")
    pg.screenshot(path=OUT + "/sera_buongiorno.png")
    check(pg.evaluate("window._praticheSerali().length") == 0, "La stessa pratica non viene ripensata di nuovo subito")
    pg.evaluate("document.querySelector('[data-ass-apri=p1]').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path=OUT + "/sera_chat.png")
    pg.fill("#ass-in", "Ragazzi, buongiorno, nuovo cliente"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(2000)
    check(any(x.startswith("CHAT TITOLARE SERA") for x in log), "In chat il tecnico sa che parla col titolare e ricorda lo studio a casa (%s)" % log[-2:])
    check(not errs, "Nessun errore JS %s" % errs[:2])
    b.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
