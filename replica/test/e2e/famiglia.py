# v284: Persona e famiglia. Server: cd docs && python3 -m http.server 8915
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8915/"); pg.wait_for_timeout(1500); ev = pg.evaluate
    r = ev("""(()=>{const k=Famiglia.calc, ora=new Date('2026-12-12T10:00').getTime();
      return {s1:k.stato({scad:'2026-12-01'},ora), s2:k.stato({scad:'2026-12-20',pre:30},ora), s3:k.stato({scad:'2027-06-01',pre:30},ora), s4:k.stato({scad:''},ora),
        t:k.totaleSpese([{imp:'100',per:'m',cat:'Utenze'},{imp:'600',per:'a',cat:'Tasse e tributi'},{imp:'150',per:'t',cat:'Utenze'}]),
        m:k.prossimaMan({ultima:'2026-03-15',ogni:12}), m2:k.prossimaMan({prossima:'2027-01-10'}),
        v:k.controlloViaggio({al:'2027-03-10',persone:['a','b']},[{pid:'a',tipo:'Passaporto',scad:'2027-07-01'},{pid:'b',tipo:'Passaporto',scad:'2028-01-01'},{pid:'a',tipo:'Patente',scad:'2020-01-01'}]),
        v2:k.controlloViaggio({al:'2027-03-10',persone:['a']},[{pid:'a',tipo:"Carta d'identità",scad:'2027-03-01'}])}})()""")
    ok(r["s1"]["k"] == "scaduta" and r["s2"]["k"] == "vicina" and r["s3"]["k"] == "ok" and r["s4"]["k"] == "senza", f"stato delle scadenze ({r['s1']['k']}, {r['s2']['k']}, {r['s3']['k']}, {r['s4']['k']})")
    ok(r["t"]["tot"] == 1200 + 600 + 600 and r["t"]["per"]["Utenze"] == 1800 and r["t"]["mese"] == 200, f"spese: totale annuo e per categoria ({r['t']})")
    ok(r["m"] == "2027-03-15" and r["m2"] == "2027-01-10", "prossima manutenzione")
    ok(len(r["v"]) == 1 and r["v"][0]["pid"] == "a" and "6 mesi" in r["v"][0]["perche"], f"passaporto che non vale 6 mesi dopo il rientro, solo per chi serve ({r['v']})")
    ok(len(r["v2"]) == 1, "carta d'identità che scade prima del rientro")
    ev("document.querySelector('[data-famiglia]').click()"); pg.wait_for_timeout(300)
    pg.fill("[data-fm-f=pn]", "Marta"); pg.click("[data-fm-pers]"); pg.wait_for_timeout(200)
    ok("Marta" in pg.inner_text("#fm-ov"), "persona aggiunta")
    pg.select_option("[data-fm-f=st]", "Passaporto"); pg.fill("[data-fm-f=sd]", "2020-01-01"); pg.click("[data-fm-addscad]"); pg.wait_for_timeout(200)
    ok("scaduta" in pg.inner_text("#fm-ov") and "In scadenza o scadute" in pg.inner_text("#fm-ov"), "scadenza passata evidenziata")
    ok(ev("Eventi.ultimi(5).some(e=>e.tipo==='famiglia.scadenza')"), "avviso sulla bacheca")
    pg.click("[data-fm-t=spese]"); pg.fill("[data-fm-f=vv]", "Bolletta luce"); pg.fill("[data-fm-f=vi]", "80,50"); pg.select_option("[data-fm-f=vp]", "b"); pg.click("[data-fm-addspesa]"); pg.wait_for_timeout(200)
    ok("483,00" in pg.inner_text("#fm-ov"), "spesa ogni 2 mesi → 483 €/anno")
    pg.click("[data-fm-t=man]"); pg.fill("[data-fm-f=mb]", "Caldaia"); pg.fill("[data-fm-f=mo]", "12"); pg.click("[data-fm-addman]"); pg.wait_for_timeout(200)
    ok("Caldaia" in pg.inner_text("#fm-ov") and "ogni 12 mesi" in pg.inner_text("#fm-ov"), "manutenzione aggiunta")
    pg.click("[data-fm-t=viag]"); pg.fill("[data-fm-f=gd]", "Londra"); pg.fill("[data-fm-f=gdal]", "2027-02-01"); pg.fill("[data-fm-f=gal]", "2027-02-05"); pg.click("[data-fm-addviag]"); pg.wait_for_timeout(200)
    ok("Londra" in pg.inner_text("#fm-ov") and "Passaporto" in pg.inner_text("#fm-ov"), "viaggio con avviso sul passaporto scaduto")
    pg.click("[data-fm-via^='viaggi:']"); ok(pg.is_visible(".pp-box"), "cancellare chiede conferma (finestra)"); pg.click(".pp-annulla,.pp-az [data-pp=no]")
    ok(ev("!!JSON.parse(localStorage.getItem('ass_famiglia')).spese.length"), "dati salvati sul telefono")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else "KO: " + str(KO)); raise SystemExit(1 if KO else 0)
