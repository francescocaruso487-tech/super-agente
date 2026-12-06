# v181: Buongiorno dello studio, clienti da risentire, obiettivi nei prompt, firma col dito dei documenti, schede illustrate
import json, time, os
from playwright.sync_api import sync_playwright
OUT = "/home/claude/lav"; os.makedirs(OUT, exist_ok=True)
log = []
def route(r):
    if r.request.method == "GET": return r.fulfill(json={"models": [{"name": "models/gemini-3-flash", "supportedGenerationMethods": ["generateContent"]}]})
    body = json.loads(r.request.post_data); sysmsg = body["systemInstruction"]["parts"][0]["text"]; q = body["contents"][-1]["parts"][-1]["text"]
    if "richiamare un vecchio cliente" in sysmsg:
        log.append("DORM " + ("BIANCHI" if "Bianchi" in q else "anon")); txt = "**Perché chiamarlo** Ha un impianto da controllare.\n- **Conto Termico 3.0**: fino al 65% ([GSE](https://www.gse.it))\n\n**Cosa dirgli al telefono:** Buongiorno, la chiamo per…"
    else:
        log.append("OBIETTIVI" if "OBIETTIVI DELLO STUDIO" in sysmsg and "efficientamento" in sysmsg else "NO_OB"); txt = "Risposta.\n📌 Su cosa mi baso: norme"
    return r.fulfill(json={"candidates": [{"content": {"parts": [{"text": txt}]}}]})
oggi = time.strftime("%Y-%m-%d"); vecchio = int((time.time() - 400 * 86400) * 1000)
cid = format(vecchio, "x")  # finto id: non serve, usiamo 'sentito'
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": int(time.time() * 1000) - 10 * 86400000, "n": 2, "creata": 1, "cliente": "c1",
       "compiti": [{"t": "Depositare la CILA", "d": oggi, "ok": False}], "vant": {"voci": [{"tit": "Bonus ristrutturazioni 50%", "nuovo": True}], "nuovi": 1, "t": 1}},
      {"id": "p2", "titolo": "Bianchi – APE", "fig": "ingegnere", "stato": "chiusa", "agg": vecchio, "n": 1, "creata": 1, "cliente": "c2"}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tipo": "privato"}, {"id": "c2", "nome": "Lucia Bianchi", "tipo": "privato", "comune": "Caserta", "tel": "3331234567", "profilo": [{"t": "ha una caldaia del 2005"}]}]
MSG = [{"r": "u", "t": "Prepara l'incarico", "d": 1}, {"r": "a", "fig": "geometra", "mid": None, "doc": True, "t": "# Lettera d'incarico\n\nIl committente {{CLIENTE.NOME}} affida l'incarico per la CILA del bagno.", "d": 2}]
INIT = """if(!sessionStorage.x){sessionStorage.x=1;const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('ass_ingresso','chiedi');s('ass_voce',false);s('ass_auto',false);s('ass_scaletta',false);s('ass_avvisi','no');s('ass_key','AQ.Ab8RN6'+'x'.repeat(40));s('ass_ultimo_backup',Date.now());s('ass_punto','x');s('ass_pratiche',%s);s('ass_clienti',%s);s('ass_p_p1',%s);s('ass_obiettivi','Più lavori di efficientamento energetico\\nChiudere le sanatorie entro marzo');}""" % (json.dumps(PR), json.dumps(CL), json.dumps(MSG))
ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**", route); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
    bg = pg.locator(".ass-bg")
    check(bg.count() == 1, "Buongiorno presente")
    t = bg.inner_text() if bg.count() else ""
    check("Depositare la CILA" in t and "Vantaggi nuovi" in t and "Lucia Bianchi" in t and "efficientamento" in t, "Buongiorno: compiti, vantaggi, dormienti, obiettivi")
    pg.screenshot(path=OUT + "/buongiorno.png")
    # dormienti dalla rubrica
    pg.evaluate("document.querySelector('[data-ass-dmapri=c2]').click()"); pg.wait_for_timeout(300)
    check(pg.locator("[data-ass-dmidee=c2]").count() == 1, "Scheda cliente con 'Cosa possiamo proporgli'")
    pg.evaluate("document.querySelector('[data-ass-dmidee=c2]').click()"); pg.wait_for_timeout(1500)
    check(log and log[-1] == "DORM anon", "Idee cercate senza mandare il nome del cliente all'IA (%s)" % log[-1:])
    check("Conto Termico" in pg.locator(".ass-dorm-idee").first.inner_text(), "Idee mostrate al titolare")
    pg.screenshot(path=OUT + "/dormiente.png")
    pg.evaluate("document.querySelector('[data-ass-dmsentito=c2]').click()"); pg.wait_for_timeout(300)
    check(pg.evaluate("window._dormienti().length") == 0, "'L'ho sentito' lo toglie dai dormienti")
    # obiettivi nei prompt
    pg.evaluate("document.querySelector('[data-ass-prat]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-ass-apri=p1]').click()"); pg.wait_for_timeout(400)
    pg.fill("#ass-in", "Che documenti servono?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    check("OBIETTIVI" in log, "Obiettivi dello studio nelle istruzioni dei tecnici (%s)" % log[-1:])
    # firma col dito
    pg.evaluate("window._apriFirmaDoc('p1', 1)"); pg.wait_for_timeout(300)
    check(pg.locator("#ass-fdoc").count() == 1 and pg.input_value("#ass-fdoc-nome") == "Mario Rossi", "Riquadro firma aperto col nome del cliente")
    pg.evaluate("document.querySelector('[data-fdoc-ok]').click()"); pg.wait_for_timeout(200)
    check("Manca la firma" in pg.locator("#ass-fdoc-err").inner_text(), "Senza firma non va avanti")
    box = pg.locator("#ass-fdoc-c").bounding_box(); pg.mouse.move(box["x"] + 30, box["y"] + 100); pg.mouse.down()
    for i in range(1, 30): pg.mouse.move(box["x"] + 30 + i * 9, box["y"] + 100 + (25 if i % 2 else -25))
    pg.mouse.up(); pg.check("#ass-fdoc-cons"); pg.evaluate("document.querySelector('[data-fdoc-ok]').click()"); pg.wait_for_timeout(300)
    check(pg.locator("[data-fdoc-pdf]").count() == 1, "Prima firma raccolta, si può creare il PDF")
    pg.screenshot(path=OUT + "/firma.png")
    with pg.expect_download() as dl: pg.evaluate("document.querySelector('[data-fdoc-pdf]').click()")
    path = dl.value.path(); data = open(path, "rb").read()
    check(data[:4] == b"%PDF" and len(data) > 2000, "PDF firmato scaricato (%d byte)" % len(data))
    pg.wait_for_timeout(500)
    st = pg.evaluate("JSON.parse(localStorage.getItem('ass_p_p1'))[1].firmato")
    check(st and st["chi"] == ["Mario Rossi"] and len(st["hash"]) == 64, "Documento segnato come firmato con impronta SHA-256")
    # schede illustrate
    pg.evaluate("window.SCHEDE.apri('cappotto')"); pg.wait_for_timeout(300)
    a = pg.locator("#sk-lett").inner_text()
    pg.evaluate("const r=document.querySelector('#schede-ov input[type=range]'); r.value=0; r.dispatchEvent(new Event('input',{bubbles:true}))"); pg.wait_for_timeout(200)
    b2 = pg.locator("#sk-lett").inner_text()
    check(a != b2 and "non ancora" in b2 and "rispettato" in a, "Cappotto: i numeri cambiano col cursore (10 cm ok, 0 cm no)")
    pg.screenshot(path=OUT + "/scheda-cappotto.png")
    for sid in ["pompa", "fotovoltaico"]:
        pg.evaluate(f"window.SCHEDE.apri('{sid}')"); pg.wait_for_timeout(300); pg.screenshot(path=OUT + f"/scheda-{sid}.png")
        check(pg.locator(".sk-r").count() == 4, f"Scheda {sid} con 4 letture")
    pg.evaluate("window.SCHEDE.apri()"); pg.wait_for_timeout(200); pg.screenshot(path=OUT + "/schede-elenco.png")
    check(not errs, "Nessun errore JS " + str(errs[:2]))
    b.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
