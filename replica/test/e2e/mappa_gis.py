# v398: mappa, fonti e file (GPX/KML/GeoJSON/CSV, esporta, gestore WMS/WFS). Server: cd docs && python3 -m http.server 8987
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
GPX = '<gpx><wpt lat="41.07" lon="14.33"><name>Cantiere</name></wpt><trk><name>Giro</name><trkseg><trkpt lat="41.07" lon="14.33"/><trkpt lat="41.08" lon="14.34"/></trkseg></trk></gpx>'
KML = '<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>Lotto</name><Polygon><outerBoundaryIs><LinearRing><coordinates>14.33,41.07,0 14.34,41.07,0 14.34,41.08,0 14.33,41.07,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>'
CSV = 'nome;lat;lon\nPunto A;41,07;14,33\nPunto B;41,08;14,34'
WMS = '<WMS_Capabilities xmlns="http://www.opengis.net/wms"><Service><Title>Carta tecnica</Title></Service><Capability><Layer><Title>radice</Title><Layer><Name>ctr5k</Name><Title>CTR 1:5000</Title></Layer><Layer><Name>dtm5</Name><Title>Terreno 5 m</Title></Layer></Layer></Capability></WMS_Capabilities>'
WFS = '<wfs:WFS_Capabilities xmlns:wfs="http://www.opengis.net/wfs/2.0"><wfs:FeatureTypeList><wfs:FeatureType><wfs:Name>CP:CadastralParcel</wfs:Name><wfs:Title>Particelle</wfs:Title></wfs:FeatureType></wfs:FeatureTypeList></wfs:WFS_Capabilities>'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + "localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    def servizio(route):
        u = route.request.url
        if "wms.test" in u: route.fulfill(status=200, content_type="text/xml", body=WMS if "service=WMS" in u else "<x/>")
        elif "wfs.test" in u: route.fulfill(status=200, content_type="text/xml", body=WFS if "service=WFS" in u and "GetCapabilities" in u else '{"type":"FeatureCollection","features":[]}') if "service=WFS" in u else route.fulfill(status=404, body="")
        else: route.continue_()
    ctx.route("https://wms.test/**", servizio); ctx.route("https://wfs.test/**", lambda r: r.fulfill(status=200, content_type="text/xml", body=WFS) if "GetCapabilities" in r.request.url and "service=WMS" not in r.request.url else r.fulfill(status=404, body=""))
    pg.goto("http://localhost:8987/index.html"); pg.wait_for_timeout(2000)
    g = pg.evaluate("(a)=>{const M=MappaGis;return {gpx:M.daGPX(a[0]).features.map(f=>f.geometry.type),kml:M.daKML(a[1]).features.map(f=>f.geometry.type),csv:M.daCSV(a[2]).features.map(f=>f.geometry.coordinates)}}", [GPX, KML, CSV])
    ok(g["gpx"] == ["Point", "LineString"], "GPX: un punto e un tracciato letti: %s" % g["gpx"])
    ok(g["kml"] == ["Polygon"], "KML: un'area letta")
    ok(g["csv"] == [[14.33, 41.07], [14.34, 41.08]], "CSV con virgola decimale e punto e virgola: %s" % g["csv"])
    ok(pg.evaluate("(t)=>{try{MappaGis.daCSV(t);return 'no'}catch(e){return e.message}}", "a;b\n1;2").startswith("nel CSV mancano"), "CSV senza lat/lon: messaggio chiaro")
    r = pg.evaluate("(a)=>{const fc=MappaGis.daGPX(a);return [MappaGis.daGPX(MappaGis.aGPX(fc)).features.length,MappaGis.daKML(MappaGis.aKML(fc)).features.length,MappaGis.aCSV(fc).split('\\n').length]}", GPX)
    ok(r == [2, 2, 4], "andata e ritorno GPX, KML e CSV senza perdere elementi: %s" % r)
    c = pg.evaluate("(a)=>[MappaGis.leggiCapabilities(a[0]),MappaGis.leggiCapabilities(a[1])]", [WMS, WFS])
    ok(c[0]["tipo"] == "WMS" and [l["nome"] for l in c[0]["layers"]] == ["ctr5k", "dtm5"], "WMS: elenco strati letto")
    ok(c[1]["tipo"] == "WFS" and c[1]["layers"][0]["nome"] == "CP:CadastralParcel", "WFS: elenco strati letto")
    ok("https" in pg.evaluate("async()=>{try{await MappaGis.leggiServizio('http://x.it');return 'no'}catch(e){return e.message}}"), "indirizzo senza https rifiutato")
    # servizio che blocca il browser: si legge dal ponte
    ctx.route("https://chiuso.test/**", lambda r: r.abort())
    ctx.route("https://ponte.test/**", lambda r: r.fulfill(status=200, content_type="text/xml", body=WMS, headers={"Access-Control-Allow-Origin": "*"}) if "/geo?u=" in r.request.url and "chiuso.test" in r.request.url else r.continue_())
    pg.evaluate("localStorage.setItem('ass_ponte', JSON.stringify('https://ponte.test'))")
    ok(pg.evaluate("async()=>{try{const x=await MappaGis.leggiServizio('https://chiuso.test/ows');return x.layers.length}catch(e){return e.message}}") == 2, "servizio bloccato dal browser: si legge dal ponte Cloudflare")
    pg.evaluate("localStorage.removeItem('ass_ponte')")
    pg.evaluate("Mappa.apri({})"); pg.wait_for_selector("#mp-map canvas", timeout=15000); pg.wait_for_timeout(500)
    pg.click("[data-mp=altri]"); pg.click("[data-mp=gis]"); pg.wait_for_selector("#gis-ov [data-gis-file]")
    pg.set_input_files("[data-gis-file]", files=[{"name": "giro.gpx", "mimeType": "application/gpx+xml", "buffer": GPX.encode()}]); pg.wait_for_timeout(500)
    ok(pg.evaluate("MappaGis.importati().length") == 1 and pg.evaluate("MappaGis.raccogli().features.length") == 2, "file importato e disegnato sulla mappa")
    pg.fill("[data-gis-url]", "https://wms.test/ows"); pg.click("[data-gis-leggi]"); pg.wait_for_selector("[data-gis-att]", timeout=5000)
    ok(pg.locator("[data-gis-att]").count() == 2, "fonte WMS aggiunta con 2 strati")
    pg.locator("[data-gis-att]").first.check(); pg.wait_for_timeout(300)
    ok(pg.evaluate("Object.values(MappaGis.fonti()[0].attivi).length") == 1, "lo strato acceso viene ricordato")
    pg.click("[data-gis-impvia]"); pg.wait_for_timeout(300); pg.locator(".pp-ov button[data-pp=ok]").click(); pg.wait_for_timeout(300)
    ok(pg.evaluate("MappaGis.tolte().length") == 1 and pg.evaluate("Nascosti.lista().some(x=>x.gruppo==='Fonti e file della mappa')"), "file tolto: chiede conferma e resta in «Tolti»")
    pg.evaluate("Nascosti.rimetti(Nascosti.lista().find(x=>x.gruppo==='Fonti e file della mappa').id)")
    ok(pg.evaluate("MappaGis.tolte().length") == 0 and pg.evaluate("MappaGis.raccogli().features.length") == 2, "«Rimetti» lo riporta sulla mappa")
    # percorsi su strada (servizio finto)
    import json
    def ors(route):
        u = route.request.url
        if "matrix" in u: route.fulfill(status=200, content_type="application/json", body=json.dumps({"durations": [[0, 50, 10], [50, 0, 30], [10, 30, 0]]}))
        elif "isochrones" in u: route.fulfill(status=200, content_type="application/json", body=json.dumps({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"value": v}, "geometry": {"type": "Polygon", "coordinates": [[[14.3, 41.0], [14.3 + v / 20000, 41.0], [14.3 + v / 20000, 41.0 + v / 20000], [14.3, 41.0]]]}} for v in (900, 1800, 3600)]}))
        else: route.fulfill(status=200, content_type="application/json", body=json.dumps({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"summary": {"distance": 42300, "duration": 3900}}, "geometry": {"type": "LineString", "coordinates": [[14.33, 41.07], [14.34, 41.08], [14.35, 41.09]]}}]}))
    ctx.route("https://api.openrouteservice.org/**", ors)
    ctx.route("https://api.heigit.org/**", lambda route: route.abort())  # il nuovo indirizzo non risponde: deve ripiegare sul vecchio
    P = [{"la": 41.07, "lo": 14.33, "titolo": "Tu"}, {"la": 41.08, "lo": 14.34, "titolo": "Rossi"}, {"la": 41.09, "lo": 14.35, "titolo": "Bianchi"}]
    ok(pg.evaluate("async(P)=>{try{await MappaGis.percorso(P);return 'no'}catch(e){return e.manca?'manca':e.message}}", P) == "manca", "senza chiave dice di inserirla")
    pg.evaluate("localStorage.setItem('ass_orskey','prova')")
    r = pg.evaluate("(P)=>MappaGis.percorso(P,{ottimizza:true})", P)
    ok(pg.evaluate("localStorage.getItem('ass_orshost')") == "https://api.openrouteservice.org", "se un indirizzo non risponde prova l'altro e ricorda quello che funziona")
    ok(r["km"] == 42.3 and r["durata"] == "1 h 05 min", "percorso: chilometri e durata letti: %s" % r)
    ok([x["titolo"] for x in r["ordine"]] == ["Tu", "Bianchi", "Rossi"], "ordine scelto con i tempi di guida veri: %s" % [x["titolo"] for x in r["ordine"]])
    pg.evaluate("MappaGis.isocrone(41.07,14.33)"); pg.wait_for_timeout(300)
    ok(pg.evaluate("ol && true") and pg.evaluate("MappaGis.raccogli().features.length") >= 2, "il percorso e le aree sono sulla mappa senza rompere l'esportazione")
    if pg.locator("#gis-ov [data-gis-orsprova]").count():
        pg.click("#gis-ov [data-gis-orsprova]"); pg.wait_for_timeout(600)
        ok("funziona" in pg.inner_text("#gis-ov"), "Prova la chiave: dice che funziona")
    ok("openrouteservice.org/dev" in pg.inner_html("#gis-ov"), "ci sono i link diretti per creare la chiave")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if KO else 0)
