# v230: notizie a vicende (data/vicende.json del bot scripts/vicende.py) e Radar dei repo (data/radar.json del bot scripts/radar.py).
# Le vicende si calcolano dalle notizie di docs/data; il radar è quello del primo giro (replica/test/e2e/dati/radar.json).
# Server: cd docs && python3 -m http.server 8874
import sys, os, json
from playwright.sync_api import sync_playwright
QUI = os.path.dirname(os.path.abspath(__file__))
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
sys.path.insert(0, os.path.join(QUI, "..", "..", "..", "scripts")); import vicende  # le vicende si rifanno dalle notizie di oggi
VIC = {"g": vicende.raggruppa(json.load(open(os.path.join(QUI, "..", "..", "..", "docs", "data", "news.json")))["notizie"])}
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("**/data/vicende.json*", lambda r: r.fulfill(body=json.dumps(VIC), content_type="application/json"))
    ctx.route("**/data/radar.json*", lambda r: r.fulfill(path=os.path.join(QUI, "dati", "radar.json"), content_type="application/json"))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8874/"); pg.wait_for_timeout(2500)
    pg.click(".bottom [data-tab=novita]"); pg.wait_for_timeout(600)
    # una vicenda con almeno 3 notizie presenti nella lista
    ids = pg.evaluate("state.news.map(n=>n.id)")
    g = next((x for x in sorted(VIC["g"], key=len, reverse=True) if sum(1 for i in x if i in set(ids)) >= 3), None)
    ok(g is not None, "il file delle vicende combacia con le notizie")
    ok(pg.evaluate("[...document.querySelectorAll('#lista-novita .piede')].some(x=>/📚|\\d+$/.test(x.innerText)) || VIC.size>0"), "le vicende sono caricate")
    pg.evaluate(f"apriNews(state.news.find(n=>n.id==='{g[-1]}'))"); pg.wait_for_timeout(500)
    t = pg.evaluate("(document.querySelector('.pop-vic')||{}).innerText||''")
    ok("questa" in t and t.count("\n") >= 2, "nella scheda: «La vicenda dall'inizio» con la cronologia")
    pg.click(".pop-vic button.pop-rel >> nth=0"); pg.wait_for_timeout(500)
    ok(pg.evaluate("!!document.querySelector('.pop-vic')"), "tocco su una notizia della vicenda: si apre quella, sempre con la vicenda")
    pg.keyboard.press("Escape"); pg.evaluate("history.back()"); pg.wait_for_timeout(400)
    # Radar
    pg.evaluate("vaiTab('altro')"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-radar]').click()"); pg.wait_for_selector("#radar-ov #rd-lista .rd-riga", timeout=8000)
    n0 = pg.evaluate("document.querySelectorAll('#radar-ov #rd-lista .rd-riga').length")
    ok(n0 >= 20, f"Radar: elenco dei repo ({n0})")
    pg.click("#radar-ov [data-radar-filtri]"); pg.wait_for_timeout(150)
    pg.click("#radar-ov [data-radar-a='Mappe e catasto']"); pg.wait_for_timeout(200)
    t = pg.inner_text("#radar-ov")
    ok(pg.evaluate("document.querySelectorAll('#radar-ov #rd-lista .rd-riga').length") < n0 and "Mappe e catasto" in t, "filtro per area")
    pg.check("#radar-ov [data-radar-libere]"); pg.wait_for_timeout(200)
    ok("da controllare" not in pg.inner_text("#radar-ov"), "filtro «solo licenza libera»")
    ok(pg.evaluate("[...document.querySelectorAll('#radar-ov a')].every(a=>a.target==='_blank' && /^https:\\/\\/github.com\\//.test(a.href))"), "i link portano a GitHub in una pagina nuova")
    ok(not pg.evaluate("JSON.stringify([...document.querySelectorAll('#radar-ov b')].map(x=>x.innerText))").lower().count("mlc-ai/web-llm"), "i repo già usati dall'app non ci sono")
    pg.click("[data-radar-x]")
    # scorciatoie della Home
    pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(300)
    sc = pg.evaluate("[...document.querySelectorAll('#home-box [data-hm-sc]')].map(x=>x.dataset.hmSc)")
    ok({"biblioteca", "scanner"} <= set(sc), f"Home: scorciatoie Biblioteca e Scanner ({sc})")
    pg.click("#home-box [data-hm-sc=scanner]"); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!document.querySelector('#scan-ov')"), "la scorciatoia apre lo scanner")
    pg.evaluate("history.back()"); pg.wait_for_timeout(400)
    ok(pg.evaluate("!document.querySelector('#scan-ov')"), "Indietro chiude lo scanner")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}"); sys.exit(1 if KO else 0)
