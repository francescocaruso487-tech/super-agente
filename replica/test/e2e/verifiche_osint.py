# v227: idee da OSINT4ALL scelte da Francesco (9/12): 🔎 Verifiche e controlli (impresa/fornitore con VIES, LEI e gare ANAC;
# professionista; prima di firmare; appalti in Campania; soldi pubblici nei Comuni) + mappa: 📅 date vere delle foto e 🌗 ombre e sole.
# Tutte le fonti esterne sono finte (ctx.route). Server: cd docs && python3 -m http.server 8827
import json, sys
from urllib.parse import unquote
from playwright.sync_api import sync_playwright

AP = {"aggiornato": "2026-12-09T05:20:00Z", "fonte": "ANAC - Piattaforma di Pubblicità Legale", "nota": "prova", "avvisi": [
    {"id": "a1", "t": "esito", "d": "2026-12-01", "scad": "", "sa": ["COMUNE DI SAN TAMMARO"], "desc": "Ristrutturazione palestra", "cig": ["BC3E962322"], "nat": "Lavori", "cpv": "", "val": 1387528.9, "luogo": "San Tammaro", "prov": "CE",
     "agg": [{"cf": "00488410010", "n": "TIM S.P.A.", "imp": 1387528.9}], "cat": ["OG 1"], "link": "https://esempio.it/gara", "rett": False},
    {"id": "a2", "t": "bando", "d": "2026-12-05", "scad": "2099-01-10", "sa": ["COMUNE DI CASERTA"], "desc": "Manutenzione strade comunali", "cig": [], "nat": "Lavori", "cpv": "", "val": 250000, "luogo": "Caserta", "prov": "CE", "agg": [], "cat": ["OG 3"], "link": "", "rett": False},
    {"id": "a3", "t": "affidamento", "d": "2026-12-06", "scad": "", "sa": ["COMUNE DI NAPOLI"], "desc": "Progettazione scuola", "cig": [], "nat": "Servizi", "cpv": "", "val": 90000, "luogo": "Napoli", "prov": "NA",
     "agg": [{"cf": "", "n": "ING. MARIO ROSSI", "imp": 90000}], "cat": ["FS"], "link": "", "rett": False}]}
VIES = {"isValid": True, "requestDate": "2026-12-09T19:46:21.296Z", "userError": "VALID", "name": "TIM S.P.A.", "address": "VIA GAETANO NEGRI 1 \n20123 MILANO MI\n", "vatNumber": "00488410010"}
LEI = {"data": [{"id": "815600A3D7E2AD7D9A39", "attributes": {"lei": "815600A3D7E2AD7D9A39", "entity": {"legalName": {"name": "TIM S.P.A."}, "legalAddress": {"addressLines": ["VIA GAETANO NEGRI 1"], "city": "MILANO", "postalCode": "20123"}, "registeredAs": "00488410010", "status": "ACTIVE"}, "registration": {"status": "ISSUED"}}}]}
CFG = {"100": {"itemTitle": "World Imagery (Wayback 2023-08-31)", "itemURL": "https://wb.test/tile/100/{level}/{row}/{col}", "metadataLayerUrl": "https://meta.test/M100"},
       "90": {"itemTitle": "World Imagery (Wayback 2021-05-01)", "itemURL": "https://wb.test/tile/90/{level}/{row}/{col}", "metadataLayerUrl": "https://meta.test/M90"},
       "80": {"itemTitle": "World Imagery (Wayback 2020-01-01)", "itemURL": "https://wb.test/tile/80/{level}/{row}/{col}", "metadataLayerUrl": "https://meta.test/M80"},
       "70": {"itemTitle": "World Imagery (Wayback 2018-01-01)", "itemURL": "https://wb.test/tile/70/{level}/{row}/{col}", "metadataLayerUrl": "https://meta.test/M70"}}
SCATTO = {"M100": 1679961600000, "M90": 1600000000000, "M80": 1600000000000, "M70": 1500000000000}  # 90 e 80 hanno la STESSA foto: deve restarne una
richieste = []
def rotta(r):
    u = r.request.url; richieste.append(u)
    if "/data/appalti.json" in u: return r.fulfill(json=AP)
    if "ponte.test/geo" in u:
        dest = unquote(u.split("u=", 1)[1])
        if "vies/rest-api/ms/IT/vat/00488410010" in dest: return r.fulfill(json=VIES)
        if "vies/rest-api/ms/IT/vat/01234567897" in dest: return r.fulfill(json={"isValid": False, "userError": "MS_UNAVAILABLE"})
        return r.fulfill(status=404, json={})
    if "api.gleif.org" in u: return r.fulfill(json=LEI if "00488410010" in u else {"data": []})
    if "waybackconfig.json" in u: return r.fulfill(json=CFG)
    if "/tilemap/" in u:
        rel = int(u.split("/tilemap/")[1].split("/")[0]); sel = {100: 100, 90: 90, 80: 80, 70: 70}.get(rel, rel)
        return r.fulfill(json={"data": [1 if rel >= 70 else 0], "select": [sel], "size": [1000], "valid": True})
    if "meta.test" in u:
        m = u.split("meta.test/")[1].split("/")[0]; assert "/6/query" in u, u
        return r.fulfill(json={"features": [{"attributes": {"SRC_DATE2": SCATTO[m], "NICE_DESC": "Maxar", "SRC_DESC": "GE01", "SAMP_RES": 0.3}}]})
    return r.fulfill(status=404, body="")
INIT = """if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_ponte',JSON.stringify('https://ponte.test'));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Telefoni Srl',tipo:'azienda',piva:'IT 00488410010'}]));localStorage.setItem('ass_pratiche','[]');}"""
ok = True
def controlla(nome, cond):
    global ok; print(("✅ " if cond else "❌ ") + nome); ok = ok and bool(cond)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    for pat in ["**/data/appalti.json*", "https://ponte.test/**", "https://api.gleif.org/**", "https://s3-us-west-2.amazonaws.com/**", "https://wayback.maptiles.arcgis.com/**", "https://meta.test/**"]: ctx.route(pat, rotta)
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8827/"); pg.wait_for_timeout(1500); ev = pg.evaluate
    controlla("partita IVA: cifra di controllo giusta e sbagliata", ev("VERIFICHE.pivaOk('00488410010') && !VERIFICHE.pivaOk('00488410011')"))
    controlla("riga «Verifiche e controlli» in Altro", ev("!!document.querySelector('#tab-altro [data-verifiche]')"))
    ev("vaiTab('altro');document.querySelector('[data-verifiche]').click()"); pg.wait_for_timeout(500)
    ev("document.querySelector('[data-ver-tab=impresa]').click()"); pg.wait_for_timeout(200)
    pg.fill("#ver-q", "IT 00488410010"); ev("document.querySelector('[data-ver-az=impresa]').click()"); pg.wait_for_timeout(1500)
    t = pg.inner_text("#ver-ov")
    controlla("VIES (dal ponte): partita IVA ATTIVA con nome e indirizzo", "Partita IVA ATTIVA" in t and "TIM S.P.A." in t and "MILANO" in t)
    controlla("codice LEI attivo da GLEIF", "LEI 815600A3D7E2AD7D9A39" in t and "attivo" in t)
    controlla("gare vinte in Campania dai dati ANAC (1, con l'importo)", "1 gare o incarichi pubblici" in t and "1.387.529" in t)
    controlla("ogni risultato dice la fonte", t.count("Fonte:") >= 3)
    controlla("VIES passa SOLO dal ponte (il telefono non chiama ec.europa.eu diretto)", any("ponte.test/geo" in u and "vies" in unquote(u) for u in richieste) and not any(u.startswith("https://ec.europa.eu") for u in richieste))
    pg.fill("#ver-q", "00488410011"); ev("document.querySelector('[data-ver-az=impresa]').click()"); pg.wait_for_timeout(800)
    controlla("partita IVA sbagliata segnalata (e niente VIES)", "Partita IVA sbagliata" in pg.inner_text("#ver-ov"))
    pg.fill("#ver-q", "01234567897"); ev("document.querySelector('[data-ver-az=impresa]').click()"); pg.wait_for_timeout(1200)
    t = pg.inner_text("#ver-ov")
    controlla("VIES fermo (MS_UNAVAILABLE): «non raggiungibile», NON «non attiva»", "VIES non raggiungibile ora" in t and "NON attiva" not in t)
    pg.fill("#ver-q", "00488410010"); ev("document.querySelector('[data-ver-az=impresa]').click()"); pg.wait_for_timeout(1200)
    ev("document.querySelector('[data-ver-az=chiedi-impresa]').click()"); pg.wait_for_timeout(800)
    P = ev("JSON.parse(localStorage.getItem('ass_pratiche'))")
    controlla("«Controllo completo» apre una pratica col Consulente aziendale", len(P) == 1 and P[0]["fig"] == "azienda" and "Verifica" in P[0]["titolo"])
    controlla("la domanda è già scritta (non inviata) con la partita IVA e i controlli fatti", ev("(document.querySelector('#ass-in')||{}).value||''").count("00488410010") >= 1)
    controlla("il pannello si chiude e si va allo Studio", not ev("!!document.querySelector('#ver-ov')") and ev("document.body.dataset.tab") == "studio")
    # professionista
    ev("VERIFICHE.apri('pro')"); pg.wait_for_timeout(400); pg.fill("#ver-pn", "Mario Rossi"); ev("document.querySelector('[data-ver-az=pro-gare]').click()"); pg.wait_for_timeout(400)
    controlla("professionista: incarichi pubblici trovati per nome (ANAC)", "1 incarichi pubblici" in pg.inner_text("#ver-ov"))
    controlla("professionista: avviso «solo dati professionali»", "vita privata" in pg.inner_text("#ver-ov"))
    # appalti
    ev("document.querySelector('[data-ver-tab=appalti]').click()"); pg.wait_for_timeout(300)
    t = pg.inner_text("#ver-ov"); controlla("appalti: provincia di Caserta = 2 avvisi", "2 avvisi" in t)
    ev("document.querySelector('[data-ver-at=aperti]').click()"); pg.wait_for_timeout(200); controlla("bandi aperti = 1", "1 avvisi" in pg.inner_text("#ver-ov"))
    ev("document.querySelector('[data-ver-at=clienti]').click()"); pg.wait_for_timeout(200); controlla("imprese clienti: la gara vinta dal cliente della Rubrica", "1 avvisi" in pg.inner_text("#ver-ov") and "San Tammaro" in pg.inner_text("#ver-ov"))
    ev("document.querySelector('[data-ver-prov=tutte]').click();document.querySelector('[data-ver-at=tutti]').click()"); pg.wait_for_timeout(200)
    pg.fill("#ver-apq", "scuola"); pg.wait_for_timeout(500); controlla("ricerca negli appalti", "1 avvisi" in pg.inner_text("#ver-ov") and "Progettazione scuola" in pg.inner_text("#ver-ov"))
    # soldi pubblici nei Comuni
    ev("document.querySelector('[data-ver-tab=fondi]').click()"); pg.wait_for_timeout(200); pg.fill("#ver-com", "San Tammaro"); pg.wait_for_timeout(700)
    controlla("soldi pubblici a San Tammaro: 1 avviso di lavori", "1</b> avvisi pubblici" in ev("document.querySelector('#ver-ov').innerHTML"))
    # prima di firmare
    ev("document.querySelector('[data-ver-tab=firma]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ver-fk=conforme]').click()"); pg.wait_for_timeout(200)
    controlla("prima di firmare: la spunta resta salvata", ev("JSON.parse(localStorage.getItem('ver_firma')).fatti.immobile.conforme===true") and "fatti 1 su 8" in pg.inner_text("#ver-ov"))
    ev("document.querySelector('[data-ver-az=chiedi-firma]').click()"); pg.wait_for_timeout(800)
    P = ev("JSON.parse(localStorage.getItem('ass_pratiche'))")
    controlla("prima di firmare → pratica con l'Agente immobiliare e la lista di cosa manca", any(x["fig"] == "immobiliare" for x in P) and "Ipoteche" in ev("(document.querySelector('#ass-in')||{}).value||''"))
    # indietro del telefono chiude il pannello
    ev("VERIFICHE.apri()"); pg.wait_for_timeout(300); pg.go_back(); pg.wait_for_timeout(400)
    controlla("il tasto Indietro chiude le Verifiche", not ev("!!document.querySelector('#ver-ov')"))
    # 🌗 sole: posizione al mezzogiorno vero (21 giugno e 21 dicembre, Caserta)
    g = ev("_ombre.solePos(new Date(Date.UTC(2026,5,21,11,5)),41.07,14.33)"); d = ev("_ombre.solePos(new Date(Date.UTC(2026,11,21,10,55)),41.07,14.33)")
    controlla(f"sole 21 giugno a mezzogiorno alto ~72° a sud ({g['alt']:.1f}°, {g['az']:.0f}°)", abs(g["alt"] - 72.4) < 0.7 and abs(g["az"] - 180) < 3)
    controlla(f"sole 21 dicembre alto ~25,5° ({d['alt']:.1f}°)", abs(d["alt"] - 25.5) < 0.7)
    o = ev("_ombre.ombraDi([[41.07,14.33]],10,{alt:45,az:180})")
    controlla("ombra di un palo di 10 m col sole a 45° a sud: 10 m verso nord", abs(o["L"] - 10) < 0.01 and o["linea"][1][0] > 41.07)
    # 📅 date vere: le versioni con la stessa foto contano una volta sola, dalla più recente
    L = ev("_dateVere(41.0733,14.327)")
    controlla("date vere: 3 foto diverse (90 e 80 sono la stessa)", [x["data"] for x in L] == ["2023-03-28", "2020-09-13", "2017-07-14"])
    controlla("date vere: dettaglio e satellite", L[0]["chi"] == "Maxar GE01" and L[0]["ris"] == 0.3)
    # 🌗 nella mappa: pannello delle ombre
    ev("Mappa.apri({imm:{coord:[41.0733,14.327]}})"); pg.wait_for_timeout(2500)
    ev("Mappa._tocco(41.0733,14.327)"); pg.wait_for_timeout(1500)
    has = ev("!!document.querySelector('[data-mp=ombre]')"); controlla("nel punto c'è il tasto «Ombre e sole»", has)
    if has:
        ev("document.querySelector('[data-mp=ombre]').click()"); pg.wait_for_timeout(500); t = pg.inner_text("#mp-info")
        controlla("pannello ombre: alba, tramonto, ore di sole", "Alba" in t and "tramonto" in t and "ore" in t)
        ev("document.querySelector('[data-mp-omg=dic]').click()"); pg.wait_for_timeout(300)
        controlla("21 dicembre: meno di 10 ore di sole", ev("(()=>{const m=document.querySelector('#mp-info').innerText.match(/(\\d+(?:,\\d)?) ore/);return m&&parseFloat(m[1].replace(',','.'))<10})()"))
    ev("document.querySelector('[data-mp-strato=anni]').click()"); pg.wait_for_timeout(800)
    controlla("Com'era: tasti «Date vere qui» e Copernicus", ev("!!document.querySelector('[data-mp=date-vere]')") and ev("!!document.querySelector('a[href*=\"browser.dataspace.copernicus.eu\"]')"))
    ev("document.querySelector('[data-mp=date-vere]').click()"); pg.wait_for_timeout(1500)
    controlla("Com'era: compaiono le 3 date dello scatto", ev("[...document.querySelectorAll('[data-mp-anno^=dv]')].length") == 3)
    # v333: foto pulita (GPS riconosciuto nel JPEG) e scheda «Foto e prove»
    g = pg.evaluate("""(()=>{const mk=(gps)=>{const tiff=[0x4D,0x4D,0,0x2A,0,0,0,8,0,1,...(gps?[0x88,0x25]:[0x01,0x0F]),0,4,0,0,0,1,0,0,0,0,0,0,0,0];const body=[0x45,0x78,0x69,0x66,0,0,...tiff];const len=body.length+2;return new Uint8Array([0xFF,0xD8,0xFF,0xE1,len>>8,len&255,...body,0xFF,0xD9]).buffer};return [VERIFICHE.exifGps(mk(true)),VERIFICHE.exifGps(mk(false))]})()""")
    controlla("riconosce la posizione GPS nei metadati di una foto: " + str(g), g == [True, False])
    pg.evaluate("VERIFICHE.apri('prove')"); pg.wait_for_timeout(300)
    controlla("scheda «Foto e prove» con scelta foto e prova datata", pg.evaluate("!!document.querySelector('#ver-ov [data-ver-foto]') && !!document.querySelector('#ver-purl')"))
    controlla("nessun errore JavaScript" + (": " + errs[0][:200] if errs else ""), not errs)
    b.close()
print("TUTTO OK" if ok else "QUALCOSA NON VA"); sys.exit(0 if ok else 1)
