# v418: «Pronto per partire» (controllo offline) e «Ascolta il punto» della pratica. Server: cd docs && python3 -m http.server 8999
from playwright.sync_api import sync_playwright
ko = 0
def ok(c, t):
    global ko; print(("  ✓ " if c else "  ✗ ") + t); ko += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8999/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Pronto.apri()"); pg.wait_for_selector("#pronto-ov [data-pronto-prep]"); pg.wait_for_timeout(800)
    t = pg.inner_text("#pronto-ov"); ok("Mappe della zona" in t and "IA sul telefono" in t and "Copia di sicurezza" in t, "il pannello controlla app, mappe, IA, voce, Biblioteca, backup")
    ok("da sistemare" in t or "Tutto pronto" in t, "dice in una riga com'è messo")
    pg.click("[data-pronto-ricontrolla]"); pg.wait_for_timeout(500); ok(pg.locator("#pronto-ov .mu-r").count() >= 6, "«Ricontrolla» rifà l'elenco")
    pg.click("[data-pronto-prep]"); pg.wait_for_function("document.querySelector('#pronto-ov').innerText.includes('Controllati')", timeout=30000); ok(True, "«Prepara l'app» scarica i file e lo dice")
    pg.click("[data-pronto-x]"); ok(pg.locator("#pronto-ov").count() == 0, "si chiude")
    pg.evaluate("""localStorage.setItem('ass_pratiche', JSON.stringify([{id:'p1',titolo:'Sanatoria villetta',stato:'aperta',obiettivo:{t:'Chiudere la sanatoria entro marzo'},compiti:[{t:'Chiedere visura',d:'2020-01-01'},{t:'Foto prospetti',ok:true}],note:'Cliente preferisce mattina'}]))""")
    pg.reload(); pg.wait_for_timeout(1500)
    tx = pg.evaluate("Pronto.testoPunto(JSON.parse(localStorage.getItem('ass_pratiche'))[0])")
    ok("Sanatoria villetta" in tx and "Chiudere la sanatoria" in tx and "Chiedere visura" in tx and "scaduta" in tx and "Foto prospetti" not in tx, "il testo letto: obiettivo, cose da fare, scaduta, niente di già fatto")
    pg.evaluate("window.__d=[];speechSynthesis.speak=(u)=>{window.__d.push(u.text)}; speechSynthesis.cancel=()=>{}")
    r = pg.evaluate("Pronto.ascolta('p1')"); ok(r["ok"] and pg.evaluate("window.__d.length") == 1, "«Ascolta il punto» parla con la voce del telefono")
    ok(not pg.evaluate("Pronto.ascolta('zzz')")["ok"], "pratica sconosciuta: non legge")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
