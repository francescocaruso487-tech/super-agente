# v417: catasto e geometra: riferimento catastale, coordinate (proj4), scarico particelle (WFS finto), disegno, portami lì. Server: cd docs && python3 -m http.server 8998
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def quad(x, y, d):
    return [[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8998/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Mappa.apri({gps:false})"); pg.wait_for_selector("#mp-map canvas", timeout=15000); pg.wait_for_timeout(600)
    C = "window.MappaCatasto"
    d = pg.evaluate(f"{C}.decodifica('A509_000100.12')"); ok(d and d["comune"] == "A509" and d["foglio"] == "1" and d["particella"] == "12" and d["sezione"] == "", f"riferimento decodificato {d}")
    d = pg.evaluate(f"{C}.decodifica('B963A012301.345')"); ok(d and d["sezione"] == "A" and d["foglio"] == "123" and d["allegato"] == "0" or (d and d["allegato"] == ""), f"con sezione {d}")
    ok(pg.evaluate(f"{C}.decodifica('xyz')") is None, "codice sbagliato → non riconosciuto")
    # andata e ritorno proj4
    r = pg.evaluate(f"(()=>{{const e={C}.daWgs('EPSG:3004',41.07,14.33);const b={C}.aWgs('EPSG:3004',e[0],e[1]);return [e,b]}})()")
    ok(abs(r[1][0] - 41.07) < 1e-6 and abs(r[1][1] - 14.33) < 1e-6, "Gauss-Boaga: andata e ritorno esatti")
    ok(2.4e6 < r[0][0] < 2.5e6 and 4.5e6 < r[0][1] < 4.6e6, f"Caserta in Gauss-Boaga Est ≈ E 2,46M N 4,55M ({r[0][0]:.0f}, {r[0][1]:.0f})")
    u = pg.evaluate(f"{C}.daWgs('EPSG:25833',41.07,14.33)"); ok(440000 < u[0] < 450000 and 4540000 < u[1] < 4550000, f"UTM 33 ({u[0]:.0f}, {u[1]:.0f})")
    m = pg.evaluate(f"{C}.mgrs(41.07,14.33)"); ok(m.replace(' ', '').startswith("33TVF43"), f"MGRS {m}")
    # strumenti nel foglio attrezzi
    pg.click("[data-mu-b=attrezzi]"); ok(pg.locator("#mu-ov [data-mu-fn=disegna]").count() == 1 and pg.locator("#mu-ov [data-mu-fn=coordGeometra]").count() == 1, "attrezzi: ci sono Disegna e Coordinate da geometra")
    pg.click("[data-mu-fn=riferimento]"); pg.wait_for_selector("#mc-ov [data-mc-ref]"); pg.fill("[data-mc-ref]", "A509_000100.12"); pg.click("[data-mc-leggi]"); ok("foglio 1" in pg.inner_text("[data-mc-ro]") and "particella 12" in pg.inner_text("[data-mc-ro]"), "pannello riferimento: lettura in chiaro"); pg.click("[data-mc-x]")
    pg.click("[data-mu-b=attrezzi]"); pg.click("[data-mu-fn=coordGeometra]"); pg.wait_for_selector("#mc-ov [data-mc-e]"); ok("Gauss-Boaga" in pg.inner_text("#mc-ov") and "MGRS" in pg.inner_text("#mc-ov"), "tabella coordinate del centro")
    pg.select_option("[data-mc-s]", "EPSG:3004"); pg.fill("[data-mc-e]", "2460000"); pg.fill("[data-mc-n]", "4550000"); pg.click("[data-mc-vai]"); ok("Fatto" in pg.inner_text("[data-mc-m]"), "vai a un punto in Gauss-Boaga"); pg.click("[data-mc-x]")
    # scarico particelle con servizio finto
    def wfs(route):
        c = pg.evaluate("window.MappaStrati.G.centro()")
        route.fulfill(status=200, content_type="application/json", body=json.dumps({"type": "FeatureCollection", "features": [
            {"type": "Feature", "properties": {"nationalCadastralReference": "A509_000100.12"}, "geometry": {"type": "Polygon", "coordinates": [quad(1594000, 5017000, 30)]}},
            {"type": "Feature", "properties": {"nationalCadastralReference": "A509_000100.13"}, "geometry": {"type": "Polygon", "coordinates": [quad(1594040, 5017000, 20)]}}]}))
    pg.route("**/owfs01.php*", wfs)
    pg.evaluate("window.MappaStrati.vola(41.07,14.33,15)"); pg.wait_for_timeout(1000)
    pg.click("[data-mu-b=attrezzi]"); pg.click("[data-mu-fn=scarica]"); pg.wait_for_selector("#mc-ov"); ok("Avvicinati" in pg.inner_text("#mc-ov"), "troppo lontano: spiega di avvicinarsi"); pg.click("[data-mc-x]")
    pg.evaluate("window.MappaStrati.G.vai(41.07,14.33,18)"); pg.wait_for_timeout(600)
    pg.click("[data-mu-b=attrezzi]"); pg.click("[data-mu-fn=scarica]"); pg.wait_for_selector("[data-mc-f=csv]", timeout=8000); ok("Trovate 2 particelle" in pg.inner_text("#mc-ov"), "scarico: 2 particelle trovate")
    with pg.expect_download() as dl: pg.click("[data-mc-f=csv]")
    f = dl.value; txt = open(f.path(), encoding="utf-8-sig").read(); ok("A509_000100.12" in txt and "area_m2" in txt and ";\"12\";" in txt, "CSV con riferimento, foglio, particella e area")
    with pg.expect_download() as dl2: pg.click("[data-mc-f=kml]")
    ok("<kml" in open(dl2.value.path()).read(), "KML scaricato"); pg.click("[data-mc-x]")
    # disegno
    pg.click("[data-mu-b=attrezzi]"); pg.click("[data-mu-fn=disegna]"); pg.wait_for_selector("#md-bar"); ok(pg.evaluate(f"{C}.attivo()"), "disegno attivo")
    bb = pg.locator("#mp-map canvas").first.bounding_box(); cx, cy = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 3
    for dx, dy in [(-60, -40), (60, -40), (60, 40)]: pg.mouse.click(cx + dx, cy + dy)
    pg.mouse.dblclick(cx - 60, cy + 40); pg.wait_for_timeout(600)
    ok(pg.evaluate("JSON.parse(localStorage.getItem('mappa_disegni')||'[]').length") == 1, "area disegnata e salvata")
    ok("m²" in pg.inner_text("#md-info"), f"misura in diretta ({pg.inner_text('#md-info')})")
    pg.click("[data-md-t=linea]"); pg.mouse.click(cx - 80, cy + 100); pg.mouse.dblclick(cx + 80, cy + 100); pg.wait_for_timeout(500)
    ok(pg.evaluate("JSON.parse(localStorage.getItem('mappa_disegni')||'[]').length") == 2, "anche una linea")
    pg.click("[data-md-undo]"); pg.wait_for_timeout(300); ok(pg.evaluate("JSON.parse(localStorage.getItem('mappa_disegni')||'[]').length") == 1, "«Annulla l'ultimo» toglie la linea")
    pg.click("[data-md-t=modifica]"); ok(pg.locator("#md-bar [data-md-t=modifica].on").count() == 1, "modalità modifica attiva")
    pg.click("[data-md-pul]"); pg.wait_for_selector(".pp-box"); pg.click("[data-pp=ok]"); pg.wait_for_timeout(400)
    ok(pg.evaluate("JSON.parse(localStorage.getItem('mappa_disegni')||'[]').length") == 0 and pg.evaluate("window.Nascosti.lista().some(x=>x.gruppo==='Disegni della mappa tolti')"), "«Pulisci»: conferma e il disegno resta in «Tolti»")
    pg.click("[data-md-fine]"); ok(pg.locator("#md-bar").count() == 0 and not pg.evaluate(f"{C}.attivo()"), "«Fine» chiude la barra e spegne il disegno")
    # portami lì
    pg.evaluate("()=>{window.__aperti=[];window.open=(u)=>{window.__aperti.push(u)}}")
    pg.click("[data-mu-b=attrezzi]"); pg.click("[data-mu-fn=portami]"); pg.wait_for_selector(".pp-box"); pg.locator(".pp-box").get_by_text("Waze").first.click(); pg.wait_for_timeout(300)
    ok(any("waze.com" in u and "navigate=yes" in u for u in pg.evaluate("()=>window.__aperti")), "Portami lì → Waze con la destinazione")
    ok(not errs, f"nessun errore {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}")
raise SystemExit(1 if KO else 0)
