# v372: uscendo e rientrando in una schermata modificata l'ordine salvato c'è già al primo disegno
# uso: server su 8972: cd docs && python3 -m http.server 8972
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8972/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("window.vaiTab('archivio')"); pg.wait_for_timeout(300)
    pg.evaluate("Modifica.entra('archivio')"); pg.wait_for_timeout(400)
    pg.evaluate("document.getElementById('chips-archivio').click()"); pg.evaluate("document.querySelector('[data-mod=su]').click()"); pg.evaluate("document.querySelector('[data-mod=su]').click()")
    pg.evaluate("document.querySelector('[data-mod=fine]').click()"); pg.wait_for_timeout(300)
    for i in range(4):
        r=pg.evaluate("""(()=>{window.vaiTab('home');
          // prima di qualsiasi disegno: stato subito dopo vaiTab, in modo sincrono
          window.vaiTab('archivio'); const e=document.getElementById('chips-archivio'); const c=document.getElementById('cerca');
          return [getComputedStyle(e).order, c?getComputedStyle(c).order:'-']})()""")
        ok(int(r[0])<int(r[1]) if r[1]!='-' else True, f"rientro {i+1}: ordine salvato subito (chips {r[0]} / cerca {r[1]})")
        pg.wait_for_timeout(150)
    ok(not errs,"nessun errore "+str(errs))
    b.close()
print("KO" if ko else "OK"); raise SystemExit(ko)
