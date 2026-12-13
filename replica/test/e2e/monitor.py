# v342: Monitor del telefono (batteria, memoria, spazio, rete) e pulizia dei documenti doppi
# uso: server su 8936: cd docs && python3 -m http.server 8936
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8936/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Monitor.apri()"); pg.wait_for_timeout(600)
    t=pg.evaluate("document.getElementById('mon-ov').innerText")
    ok("Batteria" in t and "Memoria" in t and "Temperatura" in t and "non può leggere la temperatura" in t,"il monitor mostra batteria, memoria, spazio, rete e dice che la temperatura non è leggibile")
    ok(pg.evaluate("Monitor.lista().length")>=1,"ogni apertura salva una rilevazione")
    pg.evaluate("""(async()=>{await BIBLIO.aggiungi('Prova.pdf',[{t:'uno due tre',n:1}],{}).catch(()=>{})})()""")
    r=pg.evaluate("""(async()=>{const d=await BIBLIO.elenco();return d.length})()""")
    pg.evaluate("document.querySelector('[data-mon-dup]').click()"); pg.wait_for_timeout(500)
    ok("Nessun documento doppio" in pg.evaluate("document.getElementById('mon-ov').innerText"),"senza doppioni lo dice")
    g=pg.evaluate("""(async()=>{const o=BIBLIO.elenco;BIBLIO.elenco=async()=>[{id:'a',nome:'Piano.pdf',dim:100,d:1},{id:'b',nome:'piano.PDF',dim:100,d:5},{id:'c',nome:'Altro.pdf',dim:7,d:2}];const r=await Monitor.trovaDuplicati();BIBLIO.elenco=o;return r.map(x=>[x.tieni.id,x.via.map(v=>v.id)])})()""")
    ok(g==[["b",["a"]]],"trova le copie doppie e tiene la più recente: "+str(g))
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
