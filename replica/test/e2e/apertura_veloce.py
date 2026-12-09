# v228 — Apertura veloce: l'app mostra subito le notizie salvate e non resta mai su «Caricamento…».
# 1) prima apertura (il service worker salva i file); 2) apertura con le notizie lentissime dalla rete (8 s):
#    la lista deve comparire in meno di 3 s dalla copia salvata; 3) senza rete: notizie visibili e scritta «copia»/«Aggiornato»;
# 4) service worker attivo; 5) il disegno delle notizie resta veloce; 6) nessun errore JS.
# Server su docs/ alla porta 8861:  cd docs && python3 -m http.server 8861
import time
from playwright.sync_api import sync_playwright
URL = "http://localhost:8861/"
INIT = "localStorage.setItem('ass_ultimo_backup', Date.now());localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ufficio','\"no\"');"
PRONTO = "document.querySelector('#aggiornato') && !/Caricamento/.test(document.querySelector('#aggiornato').textContent) && document.querySelectorAll('#lista-novita > *').length > 1"
ok_tutto = True
def ok(c, m):
    global ok_tutto
    print(("OK  " if c else "NO  ") + m, flush=True); ok_tutto = ok_tutto and bool(c)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}); ctx.add_init_script(INIT)
    errs = []
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="load"); pg.wait_for_function(PRONTO, timeout=30000); pg.wait_for_timeout(3000)
    pg.goto(URL + "?2", wait_until="load"); pg.wait_for_function(PRONTO, timeout=30000); pg.wait_for_timeout(3000)  # ora il service worker comanda e salva la copia
    ok(pg.evaluate("caches.open('dati').then(c=>c.match(new URL('data/news.json',document.baseURI).href)).then(r=>!!r)"), "copia delle notizie salvata nella cache «dati»")
    ok(pg.evaluate("caches.open('dati').then(c=>c.keys()).then(k=>!k.some(r=>/[?]t=/.test(r.url)))"), "nessuna copia doppia con ?t= (il telefono non si riempie)")
    ok(pg.evaluate("caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys())))).then(a=>a.flat().filter(r=>/news\\.json/.test(r.url)).length)") == 1, "una sola copia di news.json in tutte le cache")
    # rete lentissima per le notizie
    pg.add_init_script("(()=>{const f=window.fetch;window.fetch=(u,o)=>/data\\/news\\.json\\?t=/.test(String(u))?new Promise(r=>setTimeout(r,8000)).then(()=>f(u,o)):f(u,o)})()")
    t0 = time.time(); pg.goto(URL + "?3", wait_until="commit"); pg.wait_for_function(PRONTO, timeout=20000); t = time.time() - t0
    ok(t < 3, f"con le notizie lente dalla rete (8 s) la lista compare dalla copia in {t:.1f} s")
    ok("v" in pg.inner_text("#aggiornato"), "scritta in alto: " + pg.inner_text("#aggiornato"))
    pg.wait_for_timeout(9000)
    pg.close(); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    # file dell'app presi dal telefono
    pg.goto(URL + "?4", wait_until="load"); pg.wait_for_function(PRONTO, timeout=20000)
    ok(pg.evaluate("navigator.serviceWorker.controller && true"), "service worker attivo")
    # senza rete
    ctx.set_offline(True)
    t0 = time.time(); pg.goto(URL + "?5", wait_until="commit"); pg.wait_for_function(PRONTO, timeout=20000); t = time.time() - t0
    n = pg.evaluate("state.news.length")
    ok(n > 100, f"senza rete: {n} notizie visibili in {t:.1f} s, scritta «{pg.inner_text('#aggiornato')}»")
    ctx.set_offline(False)
    # le sentinelle restano dopo ⟳
    pg.evaluate("state.news.push({id:'sen-prova-0',titolo:'prova',sentinella:true,aree:[],prof:[],pubblicata:new Date().toISOString(),visto:new Date().toISOString(),fonte_nome:'x',sotto:[]})")
    pg.evaluate("carica(true)"); pg.wait_for_timeout(4000)
    ok(pg.evaluate("state.news.some(n=>n.id==='sen-prova-0')"), "le novità delle sentinelle restano dopo l'aggiornamento")
    ms = pg.evaluate("(()=>{const a=performance.now(); renderNovita(); return performance.now()-a})()")
    ok(ms < 150, f"disegno delle notizie in {ms:.0f} ms")
    ok(not errs, f"nessun errore JavaScript: {errs[:3]}")
    b.close()
print("TUTTO OK" if ok_tutto else "QUALCOSA NON VA")
