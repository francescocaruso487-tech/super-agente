# v241: nuovi calcolatori (liquidazione IVA, mutuo, affitto, flusso di cassa, computo, costo auto). Server: cd docs && python3 -m http.server 8885
import sys, re
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def num(t):  # primo numero in euro dal testo
    return float(re.search(r"([\d\.]+,\d{2})", t.replace("\xa0", " ")).group(1).replace(".", "").replace(",", "."))
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8885/"); pg.wait_for_timeout(2000)
    C = lambda i, v: re.sub(r"(?<=\d)\.(?=\d{3})", "", pg.evaluate("([i,v])=>CALCOLI.CALC.find(c=>c.id===i).calc(v)", [i, v]).replace("\xa0", " "))
    ids = pg.evaluate("CALCOLI.CALC.map(c=>c.id)")
    ok(all(x in ids for x in ["ivaliq", "mutuo", "affitto", "cassa", "computo", "autocosto", "iva", "irpef"]), "nuovi calcolatori presenti, i vecchi non spariti")
    # mutuo 150000 al 3,2% per 25 anni
    i = 0.032 / 12; N = 300; R = 150000 * i / (1 - (1 + i) ** -N)
    h = C("mutuo", {"cap": "150000", "tasso": "3,2", "anni": "25", "red": "2000", "spese": "2500"})
    ok(abs(num(h) - R) < 0.01, f"rata del mutuo giusta ({R:.2f}): {num(h)}")
    ok("Formula" in h and "Simulazione" in h, "formula e avvertenza presenti")
    ok("alta" in h, "rata oltre il 35% del reddito segnalata")
    ok("Scrivi importo" in C("mutuo", {"cap": "0", "tasso": "3", "anni": "20", "red": "", "spese": "0"}), "mutuo con importo zero: errore chiaro")
    h0 = C("mutuo", {"cap": "12000", "tasso": "0", "anni": "10", "red": "", "spese": "0"}); ok(abs(num(h0) - 100) < 0.01, "tasso zero: rata = capitale / mesi")
    # IVA
    h = C("ivaliq", {"deb": "5000", "cred": "3200", "prec": "0", "per": "Mensile"}); ok("1800,00" in h, "IVA da versare 1.800 €")
    h = C("ivaliq", {"deb": "5000", "cred": "3200", "prec": "0", "per": "Trimestrale"}); ok("1818,00" in h, "trimestrale: +1%")
    h = C("ivaliq", {"deb": "1000", "cred": "3200", "prec": "0", "per": "Mensile"}); ok("Credito da riportare" in h and "2200,00" in h, "credito da riportare")
    h = C("ivaliq", {"deb": "100", "cred": "80", "prec": "0", "per": "Mensile"}); ok("25,82" in h, "sotto 25,82 € non si versa")
    # affitto: incasso 600*11=6600, spese 1500, tasse 21% = 1386, netto 3714
    h = C("affitto", {"prezzo": "120000", "spacq": "10000", "canone": "600", "sfitto": "1", "spese": "1500", "tassa": "21"}); ok("3714,00" in h and "2,86%" in h, "affitto: netto 3.714 € e rendimento netto 2,86%")
    # cassa
    h = C("cassa", {"saldo": "8000", "ent": "4500", "usc": "5200", "cred": "0", "gg": "0"}); ok("11,4 mesi" in h, "autonomia 11,4 mesi")
    # computo: 25*28+25*32+25*45 = 2625; nudi: +15% +10% = 3320,63; IVA 10%
    h = C("computo", {"d1": "A", "q1": "25", "p1": "28", "d2": "B", "q2": "25", "p2": "32", "d3": "C", "q3": "25", "p3": "45", "inc": "No", "rib": "0", "iva": "10"})
    ok("2625,00" in h and "3320,6" in h, "computo: totale voci e importo lavori con spese generali e utile")
    h = C("autocosto", {"prezzo": "24000", "riv": "11000", "anni": "6", "km": "12000", "cons": "6,5", "carb": "1,85", "ass": "650", "bollo": "180", "man": "500"})
    ok("Costo al chilometro" in h and "Costo all'anno" in h, "costo auto con costo al km")
    ok("mutuo" in pg.evaluate("CALCOLI.render('patrimonio')") and "ivaliq" in pg.evaluate("CALCOLI.render('commercialista')"), "i tasti compaiono per i tecnici giusti")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
