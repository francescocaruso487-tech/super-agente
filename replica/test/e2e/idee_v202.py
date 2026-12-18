# v202: foto aeree storiche sulla mappa, prova dei dati letti, schizzo del sopralluogo, Telegram nell'app.
# Server locale su docs/ alla porta 8796:  (cd docs && python3 -m http.server 8796)
import json, base64
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "ef" * 24
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
log = []; ok = True
def check(c, m):
    global ok; print(("OK  " if c else "ERR ") + m); ok = ok and c
WB = {"10": {"itemTitle": "World Imagery (Wayback 2015-03-01)", "itemURL": "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{level}/{row}/{col}"},
      "11": {"itemTitle": "World Imagery (Wayback 2015-09-01)", "itemURL": "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/11/{level}/{row}/{col}"},
      "12": {"itemTitle": "World Imagery (Wayback 2026-11-18)", "itemURL": "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12/{level}/{row}/{col}"}}
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if "/aeree" in u: log.append({"n": "aeree", "u": u}); return r.fulfill(body=PNG, content_type="image/png", headers=H)
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if u.endswith("/studio/telegram"):
        b = json.loads(r.request.post_data); log.append({"n": "tg", "b": b})
        return r.fulfill(json={"ok": True, "tg": None if b.get("togli") else {"bot": "StudioFraBot", "collegato": False, "codice": "123456"}}, headers=H)
    if u.endswith("/studio/risultati"):
        return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}, "tg": {"bot": "StudioFraBot", "collegato": True},
            "telegram": [{"id": "tg-1", "u": "Ricordami di chiamare il Comune", "a": "Va bene.\nDA FARE: chiamare il Comune per la CILA", "voce": True, "d": 1}], "tgDec": []}, headers=H)
    if u.endswith("/studio/presi"): log.append({"n": "presi", "b": json.loads(r.request.post_data)})
    return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": 1, "n": 1, "creata": 1, "cliente": "c1"}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));localStorage.setItem('ass_libere','false');localStorage.setItem('ass_h24','\"no\"');localStorage.setItem('ass_capo',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));localStorage.setItem('ass_studio_stato',JSON.stringify({giorno:new Date().toISOString().slice(0,10)}));"
BASE += "localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);" % (json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps([{"id": "c1", "nome": "Mario Rossi"}])))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.route("**/waybackconfig.json", lambda r: r.fulfill(json=WB, headers=H))
    ctx.route("https://wayback.maptiles.arcgis.com/**", lambda r: (log.append({"n": "wb", "u": r.request.url}), r.fulfill(body=PNG, content_type="image/png")))
    ctx.route("https://*.tile.openstreetmap.org/**", lambda r: r.fulfill(body=PNG, content_type="image/png"))
    ctx.route("https://tile.openstreetmap.org/**", lambda r: r.fulfill(body=PNG, content_type="image/png"))
    ctx.route("https://server.arcgisonline.com/**", lambda r: r.fulfill(body=PNG, content_type="image/png"))
    ctx.route("https://wms.cartografia.agenziaentrate.gov.it/**", lambda r: r.fulfill(body=PNG, content_type="image/png"))
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + "if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8796/"); pg.wait_for_timeout(2500)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(600)
    # 1) Com'era: senza ponte gli anni 1988-2012 sono spenti
    pg.evaluate("Mappa.apri({})"); pg.wait_for_timeout(2500)
    clic('[data-mp-strato="anni"]'); pg.wait_for_timeout(1200)
    anni = pg.evaluate("[...document.querySelectorAll('[data-mp-anno]')].map(b=>[b.textContent,b.disabled])")
    check([a for a, _ in anni][:2] == ["2026", "2015"] and ["1994*", True] in [list(x) for x in anni], "anni disponibili (uno per anno) e Geoportale spento senza ponte: %s" % anni)
    clic('[data-mp-anno="wb2015"]'); pg.evaluate("Mappa.cerca && 0"); pg.wait_for_timeout(300)
    pg.evaluate("(()=>{const m=document.querySelector('#mp-map');})()")
    check("foto satellitare Esri del 01/09/2015" in pg.inner_text("#mp-anni"), "scelto il 2015 (ultima foto dell'anno)")
    clic("[data-mp-conf]"); check(pg.locator("#mp-tenda").count() == 1, "confronto a tendina con oggi")
    pg.evaluate("Mappa.chiudi()")
    # con il ponte: 1994 passa dal ponte
    pg.evaluate("localStorage.setItem('ass_ponte', JSON.stringify(%s))" % json.dumps(PONTE))
    pg.evaluate("window._mappaAnni.AN.anni=null; Mappa.apri({})"); pg.wait_for_timeout(2000)
    pg.evaluate("Mappa.leggi && 0")
    clic('[data-mp-strato="anni"]'); pg.wait_for_timeout(1000)
    check(not pg.evaluate("document.querySelector('[data-mp-anno=\"pcn1994\"]').disabled"), "con il ponte il 1994 si può scegliere")
    k = len(log); clic('[data-mp-anno="pcn1994"]'); pg.evaluate("(()=>{})()")
    pg.evaluate("document.querySelector('#mp-map') && window.dispatchEvent(new Event('resize'))"); pg.wait_for_timeout(2500)
    ae = [x for x in log[k:] if x["n"] == "aeree"]
    check(bool(ae) and "ortofoto_bn_94.map" in ae[0]["u"] and "GetMap" in ae[0]["u"] and "OI.ORTOIMMAGINI.1994" in ae[0]["u"], "la foto del 1994 arriva dal Geoportale tramite il ponte (%d richieste)" % len(ae))
    pg.evaluate("Mappa.chiudi()")
    # 2) prova dei dati letti
    r = pg.evaluate("ATTREZZI_S.rigaProva('RSSMRA80A01B963X', ['REPUBBLICA ITALIANA','Cognome ROSSI','Codice fiscale RSSMRA80A01B963X'])")
    check(r and r["i"] == 2, "la prova indica la riga del codice fiscale")
    check(pg.evaluate("ATTREZZI_S.rigaProva('Napoli', ['Cognome ROSSI'])") is None, "dato senza riga: niente prova inventata")
    # 3) schizzo
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
    clic('[data-ass-vaip="p1"]'); pg.evaluate("document.querySelector('[data-ptab=attrezzi]') && document.querySelector('[data-ptab=attrezzi]').click()"); pg.wait_for_timeout(500)
    check(pg.locator("[data-ass-schizzo]").count() == 1, "tasto Nuovo schizzo nel sopralluogo")
    clic("[data-ass-schizzo]"); pg.wait_for_timeout(1500)
    check(pg.locator("#ass-segna").count() == 1 and pg.locator('#ass-segna [data-sg="mano"].on').count() == 1, "si apre il foglio quadrettato con la mano libera")
    bx = pg.locator("#ass-sg-c").bounding_box()
    pg.mouse.move(bx["x"] + 40, bx["y"] + 40); pg.mouse.down()
    for i in range(10): pg.mouse.move(bx["x"] + 40 + i * 15, bx["y"] + 40 + (i % 3) * 10)
    pg.mouse.up(); clic('[data-sg="linea"]')
    pg.mouse.move(bx["x"] + 50, bx["y"] + 150); pg.mouse.down(); pg.mouse.move(bx["x"] + 250, bx["y"] + 153, steps=5); pg.mouse.up()
    clic('[data-sgf="salva"]'); pg.wait_for_timeout(1500)
    P = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")[0]; F = ((P.get("sopr") or {}).get("foto") or [])
    fo = [f for f in F if f.get("schizzo")]
    check(len(fo) == 1 and [x["t"] for x in fo[0].get("forme", [])] == ["mano", "linea"], "schizzo salvato con mano libera e linea: %s" % [x.get("t") for x in (fo[0].get("forme", []) if fo else [])])
    lin = fo[0]["forme"][1] if fo else {}
    check(lin and lin.get("y1") == lin.get("y2"), "la linea quasi orizzontale viene raddrizzata")
    # 4) Telegram
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')")
    pg.evaluate("(()=>{const i=document.createElement('input');i.id='ass-tg-tok';i.value='Use this token to access the HTTP API:\\n123456:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA\\nKeep your token secure';document.body.appendChild(i);const o=window.aggiornaStudio;window.aggiornaStudio=()=>{i.value='';o&&o()};})()")
    clic("[data-ass-tgcollega]"); pg.wait_for_timeout(800)
    tgl = [x for x in log if x["n"] == "tg"]
    check(tgl and tgl[0]["b"]["token"].startswith("123456:") and pg.evaluate("JSON.parse(localStorage.getItem('ass_tg')).codice") == "123456", "token mandato all'ufficio, codice da scrivere al bot")
    pg.evaluate("_h24Ritira()"); pg.wait_for_timeout(1200)
    check(pg.evaluate("JSON.parse(localStorage.getItem('ass_tg_fare'))[0].t") == "chiamare il Comune per la CILA", "il «DA FARE» di Telegram diventa un promemoria")
    pr = [x for x in log if x["n"] == "presi"]; check(pr and "tg-1" in pr[-1]["b"]["ids"], "messaggio di Telegram ritirato")
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
    clic('[data-ass-studio]')
    pg.evaluate("window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
    check("Da Telegram" in pg.inner_text("body"), "riquadro «Da Telegram» nello Studio")
    check(not errs, "nessun errore JavaScript %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
