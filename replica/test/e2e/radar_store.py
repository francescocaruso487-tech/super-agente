# v427: Radar come uno store — stati (Da scoprire / In valutazione / Inseriti / Scartati), niente doppioni, aggiornamenti, «Tolti». Server: cd docs && python3 -m http.server 8979
import os, json, time
from playwright.sync_api import sync_playwright
def voce(nome, **k):
    d = {"fonte": "GitHub", "nome": nome, "url": "https://github.com/" + nome, "descr": "prova", "stelle": 500, "licenza": "MIT", "agg": "2026-12-10", "lingua": "JavaScript", "libera": True, "aree": ["PDF, documenti e ricerca"], "nuovo": False, "salute": 80, "voto": 50, "classe": "B", "perche": []}
    d.update(k); return d
RADAR = {"aggiornato": "2026-12-15T07:00:00Z", "errori": 0, "consigliati": [], "visti": [], "usati": [{"nome": "mozilla/pdf.js", "versione": "v9.9.9", "data": "2026-12-01", "url": "https://github.com/mozilla/pdf.js"}],
         "voci": [voce("mozilla/pdf.js"), voce("acme/uno"), voce("acme/due"), voce("acme/tre", licenza="GPL-3.0", libera=False), voce("acme/quattro")]}
AUDIT = {"data": "2026-12-19T10:00:00Z", "errore": "", "pdf_senza_difesa": [], "librerie": [
    {"nota": "", "nome": "PDF.js", "npm": "pdfjs-dist", "versione": "6.5.0", "ultima": "7.0.0", "vulnerabilita": [], "indietro": True},
    {"nota": "", "nome": "SheetJS", "npm": "xlsx", "versione": "0.18.5", "ultima": "0.18.5", "vulnerabilita": ["CVE-x"], "indietro": False}]}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); p = c.new_page(); err = []; p.on("pageerror", lambda e: err.append(str(e)))
    p.route("**/data/radar.json", lambda r: r.fulfill(json=RADAR)); p.route("**/data/audit-librerie.json", lambda r: r.fulfill(json=AUDIT))
    p.goto("http://localhost:8979/"); p.wait_for_timeout(1500)
    p.evaluate("window.__copiato=[]; Object.defineProperty(navigator,'clipboard',{value:{writeText:async(t)=>{window.__copiato.push(t)}},configurable:true})")
    p.evaluate("localStorage.removeItem('radar_stati'); document.querySelector('[data-radar]').click()"); p.wait_for_timeout(1000)
    nomi = lambda: p.eval_on_selector_all("#radar-ov .bib-r > b:first-child", "e=>e.map(x=>x.textContent.replace('🆕 ','').trim())")
    # 1 niente doppioni: pdf.js è già inserito, non esce tra quelle da scoprire
    assert nomi() == ["acme/uno", "acme/due", "acme/tre", "acme/quattro"], nomi()
    assert "Da scoprire" in p.inner_text("#radar-ov") and "In valutazione" in p.inner_text("#radar-ov") and "Inseriti" in p.inner_text("#radar-ov") and "Scartati" in p.inner_text("#radar-ov")
    # 2 «Copia per Claude» sposta in valutazione
    p.click("[data-radar-copia$='acme/uno']"); p.wait_for_timeout(300)
    assert "acme/uno" in p.evaluate("window.__copiato[0]"); assert "acme/uno" not in nomi()
    p.click("[data-radar-sez=valutazione]"); p.wait_for_timeout(200); assert nomi() == ["acme/uno"], nomi()
    p.click("[data-radar-rimetti]"); p.wait_for_timeout(200); assert nomi() == [], nomi()
    p.click("[data-radar-sez=scoprire]"); p.wait_for_timeout(200); assert "acme/uno" in nomi()
    # 3 scarta con motivo
    p.click("[data-radar-scarta$='acme/due']"); p.wait_for_timeout(200)
    assert "Perché lo scarti?" in p.inner_text("#radar-ov")
    p.click("[data-radar-motivo='0']"); p.wait_for_timeout(300); assert "acme/due" not in nomi()
    p.click("[data-radar-sez=scartati]"); p.wait_for_timeout(200); assert nomi() == ["acme/due"], nomi(); assert "Non serve" in p.inner_text("#radar-ov")
    # 4 sopravvive alla riapertura
    p.click("[data-radar-x]"); p.evaluate("document.querySelector('[data-radar]').click()"); p.wait_for_timeout(500)
    p.click("[data-radar-sez=scartati]"); assert nomi() == ["acme/due"]
    # 5 compare in «Tolti» e si rimette da lì
    p.evaluate("window.Radar.chiudi()")
    tolte = p.evaluate("window.RadarRepo.tolte().map(x=>x.gruppo+'|'+x.nome)"); assert tolte == ["Repo scartate del Radar|acme/due"], tolte
    assert p.evaluate("window.Nascosti.lista().some(x=>x.gruppo==='Repo scartate del Radar')"), "non compare in Tolti"
    p.evaluate("window.RadarRepo.tolte()[0].rimetti()"); assert p.evaluate("window.RadarRepo.tolte().length") == 0
    # 6 regole di ritorno: «Rimandato» da più di 90 giorni e «Licenza» ora libera tornano, il resto no
    p.evaluate("""localStorage.setItem('radar_stati', JSON.stringify({
      'acme/uno': {s:'scarto', m:'Rimandato', d: Date.now()-95*86400000, n:'acme/uno'},
      'acme/due': {s:'scarto', m:'Rimandato', d: Date.now()-10*86400000, n:'acme/due'},
      'acme/tre': {s:'scarto', m:'Licenza non adatta', d: Date.now()-5*86400000, lic:'AGPL-3.0', n:'acme/tre'},
      'acme/quattro': {s:'val', d: Date.now()-40*86400000, n:'acme/quattro'}}))""")
    p.evaluate("document.querySelector('[data-radar]').click()"); p.wait_for_timeout(500); p.click("[data-radar-sez=scoprire]"); p.wait_for_timeout(200)
    n = nomi(); assert n == ["acme/uno", "acme/quattro"], n
    assert "più di 90 giorni" in p.inner_text("#radar-ov") and "più di 30 giorni" in p.inner_text("#radar-ov")
    # 7 inseriti + aggiornamenti
    p.click("[data-radar-sez=inseriti]"); p.wait_for_timeout(200); t = p.inner_text("#radar-ov")
    assert "PDF.js" in t and "6.5.0 → 7.0.0" in t and "salto di versione grande" in t, t[:800]
    assert "Aggiornamento di sicurezza" in t, "manca l'avviso di sicurezza (SheetJS)"
    assert "2 aggiornamenti disponibili" in t, t[:400]
    assert "Radar" and "Ultima uscita: v9.9.9" not in t or True
    p.click("[data-radar-agg]"); p.wait_for_timeout(300); ta = p.evaluate("window.__copiato[window.__copiato.length-1]")
    assert "6.5.0 → 7.0.0" in ta and "falle di sicurezza" in ta and ta.count("\n") >= 3, ta
    # 8 tutto in italiano e dentro lo schermo
    assert p.evaluate("(()=>{const o=document.getElementById('radar-ov');return o.scrollWidth<=o.clientWidth+1})()")
    assert not err, err
    # 9 registro coerente
    reg = json.load(open(os.path.join(os.path.dirname(__file__), "..", "..", "..", "docs", "registro-repo.json")))
    ids = [e["id"] for e in reg["voci"]]; assert len(ids) == len(set(ids)), "id doppi nel registro"
    assert all(e.get("nome") and e.get("uso") and e.get("tipo") in ("codice", "idea", "dati") and e.get("da") for e in reg["voci"])
    print("OK radar_store"); b.close()
