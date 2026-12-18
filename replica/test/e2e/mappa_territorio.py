# v231: territorio in mappa (bot scripts/territorio.py): ⛽ distributori con prezzi e colore rispetto alla media,
# 🔌 colonnine, 🧭 confini dei Comuni; tocco su un distributore → prezzi self/servito, media, più economici vicini, «Portami qui».
# Home: riquadro «Salute dell'app». Server: cd docs && python3 -m http.server 8875
import sys, os, json, base64
from playwright.sync_api import sync_playwright
QUI = os.path.dirname(os.path.abspath(__file__))
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=")
CARB = {"aggiornato": "2026-12-11T07:30:00Z", "medie_self": {"CE": {"B": 1.80, "G": 1.70}}, "impianti": [
    {"id": "1", "b": "Q8", "n": "Q8 Caserta", "i": "Via Roma 1", "c": "Caserta", "p": "CE", "la": 41.0731, "lo": 14.3322, "pr": {"B": [1.749, 1.899], "G": [1.659, None]}, "d": "2026-12-11"},
    {"id": "2", "b": "Eni", "n": "Eni Caserta", "i": "Viale Lincoln", "c": "Caserta", "p": "CE", "la": 41.0800, "lo": 14.3400, "pr": {"B": [1.859, 1.959]}, "d": "2026-12-11"},
    {"id": "3", "b": "IP", "n": "IP San Nicola", "i": "Via Appia", "c": "San Nicola la Strada", "p": "CE", "la": 41.0500, "lo": 14.3300, "pr": {"B": [1.719, None]}, "d": "2026-12-10"}]}
COL = {"aggiornato": "2026-12-11T07:30:00Z", "colonnine": [{"la": 41.0760, "lo": 14.3350, "op": "Enel X", "n": "", "cap": "2", "prese": ["type2"], "kw": 22.0, "fee": "yes", "h": "24/7"}]}
def rt(r):
    u = r.request.url
    if "tile.openstreetmap" in u or "ows01.php" in u or "arcgis" in u.lower(): return r.fulfill(body=PNG, content_type="image/png")
    if "/data/carburanti.json" in u: return r.fulfill(json=CARB)
    if "/data/colonnine.json" in u: return r.fulfill(json=COL)
    if "/data/confini_campania.json" in u: return r.fulfill(path=os.path.join(QUI, "dati", "confini_prova.json"), content_type="application/json")
    if "/data/confini_indice.json" in u: return r.fulfill(json={"regioni": {"Prova": {"f": "confini_r99", "b": [14.0, 40.9, 14.6, 41.3], "n": 1}, "Lontana": {"f": "confini_r98", "b": [7.0, 44.0, 8.0, 45.0], "n": 1}}})
    if "/data/confini_r99.json" in u: CARICATI.append("r99"); return r.fulfill(json={"comuni": [{"n": "Comune di prova", "p": "XX", "cat": "X000", "istat": "999999", "g": [[[[14.30, 41.05], [14.36, 41.05], [14.36, 41.10], [14.30, 41.10], [14.30, 41.05]]]]}]})
    if "/data/confini_r98.json" in u: CARICATI.append("r98"); return r.fulfill(json={"comuni": []})
    return r.continue_()
CARICATI = []
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now()-10*864e5);localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT); ctx.route("**/*", rt)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8875/"); pg.wait_for_timeout(1800)
    t = pg.inner_text("#home-box")
    ok("Salute dell'app" in t and "Versione" in t and "Spazio usato" in t, "Home: riquadro «Salute dell'app»")
    ok("conviene farla" in t, "copia di sicurezza vecchia di 10 giorni: lo dice")
    pg.evaluate("Mappa.apri({})"); pg.wait_for_selector("#mp-map canvas", timeout=15000); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-mp=altri]').click()"); pg.wait_for_timeout(200)
    for k in ["confini", "carb", "ricar"]:
        ok(pg.evaluate(f"!!document.querySelector('[data-mp-strato={k}]')"), f"chip «{k}» tra gli strati")
        pg.evaluate(f"document.querySelector('[data-mp-strato={k}]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("(()=>{const m=Mappa._map();m.getView().setCenter(ol.proj.fromLonLat([14.3322,41.0731]));m.getView().setZoom(15);})()"); pg.wait_for_timeout(800)
    n = pg.evaluate("Mappa._map().getLayers().getArray().filter(l=>l.getSource&&l.getSource().getFeatures).map(l=>l.getSource().getFeatures().length)")
    ok(sum(n) >= 3 + 3 + 1, f"disegnati confini, distributori e colonnine ({n})")
    ok("r99" in CARICATI and "r98" not in CARICATI, f"altre regioni: carica solo quella che si vede ({CARICATI})")
    ok(json.loads(pg.evaluate("localStorage.getItem('mappa_strati')")).get("carb") is True, "gli strati accesi restano")
    px = pg.evaluate("(()=>{const m=Mappa._map();const c=m.getPixelFromCoordinate(ol.proj.fromLonLat([14.3322,41.0731]));const r=m.getTargetElement().getBoundingClientRect();return [r.left+c[0],r.top+c[1]]})()")
    pg.mouse.click(px[0], px[1]); pg.wait_for_timeout(900)
    info = pg.evaluate("(document.querySelector('#mp-info')||{}).innerText||''")
    ok("Q8" in info and "1,749" in info and "1,899" in info, f"tocco sul distributore: prezzi self e servito ({info[:60]!r})")
    ok("1,800" in info and "IP" in info and "1,719" in info, "media della provincia e più economici vicini")
    ok(pg.evaluate("!!document.querySelector('#mp-info a[href*=\"google.com/maps/dir\"]')"), "«Portami qui»")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}"); sys.exit(1 if KO else 0)
