# v336: notizie per significato (senza modello: parole del titolo)
# uso: server su 8933: cd docs && python3 -m http.server 8933
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8933/index.html"); pg.wait_for_timeout(2000)
    r=pg.evaluate("""Significato.raggruppa(['Superbonus: proroga delle detrazioni per i condomini','Detrazioni Superbonus prorogate per i condomini nel 2026','Concorso per geometri a Caserta','Bando regionale per il fotovoltaico nelle imprese']).then(x=>x.gruppi)""")
    ok(r==[[0,1]],"le due notizie sul Superbonus vanno insieme, le altre restano sole: "+str(r))
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
