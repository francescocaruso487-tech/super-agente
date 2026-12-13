# v356: registro unico delle funzioni, ricerca, aggancio alla Home, suggerite. Server su 8950: cd docs && python3 -m http.server 8950
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8950/index.html"); pg.wait_for_timeout(2500)
    n=pg.evaluate("Funzioni.ricostruisci().length"); ok(n>50,"il registro conosce funzioni, schermate e widget: %d"%n)
    R=pg.evaluate("Funzioni.regole()"); ok(R==[],"ogni funzione rispetta le regole di integrazione (nome, icona, area, parole, apertura): %s"%R[:3])
    ok(pg.evaluate("Funzioni.cerca('cantiere sal').some(f=>f.nome.toLowerCase().includes('cantiere'))"),"«cantiere sal» trova Cantiere")
    ok(pg.evaluate("Funzioni.cerca('scansione').length")>0 and pg.evaluate("Funzioni.cerca('scansione')[0].nome")!="","la ricerca usa parole di tutti i giorni")
    pg.fill("#hm-q","calcoli"); pg.wait_for_timeout(300); ok(pg.is_visible(".fn-ris .fn-r"),"scrivendo nella barra della Home compaiono le funzioni")
    pg.evaluate("document.querySelector('#hm-q').value=''")
    id=pg.evaluate("Funzioni.cerca('biblioteca')[0].id"); pg.evaluate("(i)=>Funzioni.aggancia(i)",id); pg.wait_for_timeout(300)
    ok(pg.is_visible(f"#home-box [data-hm-fn='{id}']"),"una funzione agganciata compare nella Home come tessera")
    pg.click(f"#home-box [data-hm-fn='{id}']"); pg.wait_for_timeout(500); ok(pg.is_visible("#bib-ov"),"toccando la tessera si apre la funzione (Biblioteca)")
    pg.evaluate("void (()=>{const x=document.querySelector(\"#bib-ov [data-bib-x]\");if(x)x.click()})()")
    pg.evaluate("(i)=>Funzioni.stacca(i)",id); ok(pg.evaluate("Funzioni.pin().length")==0,"si stacca")
    ok(pg.evaluate("Array.isArray(Funzioni.suggerite(null,4))"),"le suggerite si calcolano dal contesto")
    pg.evaluate("""void (()=>{window.praticheTutte=()=>[{id:'a',titolo:'Sanatoria villetta Rossi',stato:'aperta',compiti:[{t:'Verifica sismica del solaio'}]},{id:'b',titolo:'Solaio magazzino Bianchi',stato:'aperta',compiti:[{t:'Calcolo sismica'}]}];
      document.body.insertAdjacentHTML('beforeend','<div class="card" data-pid="a" id="cx">Sanatoria villetta: verifica sismica del solaio secondo DPR 380/2001 art. 36</div>')})()""")
    r=pg.evaluate("Collegati.calcola(document.getElementById('cx')).out.map(x=>x.id+'|'+x.gruppo)")
    ok(any(x.startswith('p:b') for x in r),"Collegati: trova l'altra pratica con le stesse parole (sismica, solaio)")
    ok(any('Funzioni' in x for x in r),"Collegati: propone anche funzioni utili")
    ok(not errs,"nessun errore "+str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
