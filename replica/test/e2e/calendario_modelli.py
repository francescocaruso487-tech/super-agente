# v210: modelli di pratica (idea AppFlowy) e calendario del mese nell'Agenda (idea AppFlowy).
# Nuova pratica dal modello CILA → professionista, squadra, checklist, documenti da chiedere e obiettivo già pronti.
# Agenda → griglia del mese con i puntini nei giorni con impegni, tocco su un giorno → elenco, frecce per cambiare mese.
# Server: cd docs && python3 -m http.server 8815
import sys, datetime as dt
from playwright.sync_api import sync_playwright
KO = []
oggi = dt.date.today(); g = oggi.replace(day=15).isoformat()
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());"
        "localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Anna Bianchi'}]));"
        f"localStorage.setItem('ass_pratiche',JSON.stringify([{{id:'p1',fig:'geometra',team:[],titolo:'Bianchi – Sopralluogo',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',compiti:[{{cr:1,fig:'geometra',t:'Sopralluogo in via Roma',d:'{g}',h:'10:00',ok:false}},{{cr:2,fig:'geometra',t:'Consegna elaborati',d:'{g}',ok:false}}]}}]));}}")
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=500)); ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8815/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    # --- calendario
    pg.evaluate("document.querySelector('[data-ass-age]').click()"); pg.wait_for_timeout(400)
    ok(pg.evaluate("!!document.querySelector('.ass-cal')"), "nell'Agenda c'è il calendario del mese")
    ok(pg.evaluate(f"(document.querySelector('[data-ass-calg=\"{g}\"]')||{{}}).className||''").find("pieno") >= 0, "il giorno con impegni ha i puntini")
    pg.evaluate(f"document.querySelector('[data-ass-calg=\"{g}\"]').click()"); pg.wait_for_timeout(300)
    t = pg.evaluate("(document.querySelector('.ass-cal-gio')||{}).innerText||''")
    ok("Sopralluogo in via Roma" in t and "10:00" in t and "Consegna elaborati" in t, f"tocco sul giorno: elenco degli impegni ({t[:60]!r})")
    m0 = pg.evaluate("document.querySelector('.ass-cal-top b').innerText")
    pg.evaluate("document.querySelector('[data-ass-cal=\"1\"]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelector('.ass-cal-top b').innerText") != m0, "la freccia porta al mese dopo")
    # --- modelli di pratica
    pg.evaluate("vaiTab('studio');document.querySelector('[data-ass-nuovap]')?.click()"); pg.wait_for_timeout(400)
    if not pg.evaluate("!!document.querySelector('[data-ass-modp]')"):
        pg.evaluate("document.querySelector('[data-ass-prat]')?.click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-ass-nuovap]')?.click()"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.querySelectorAll('[data-ass-modp]').length") >= 10, "nella nuova pratica ci sono i modelli")
    pg.evaluate("document.querySelector('[data-ass-modp=\"cila\"]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelector('#ass-tito').value") == "geometra", "il modello CILA sceglie il geometra")
    ok(pg.evaluate("document.querySelector('[data-team=commercialista]').checked"), "e mette il commercialista in squadra")
    pg.evaluate("document.querySelector('[data-ass-crea]').click()"); pg.wait_for_timeout(500)
    P = pg.evaluate("JSON.parse(localStorage.ass_pratiche).slice(-1)[0]")
    ok(P.get("modello") == "cila" and len(P.get("compiti", [])) >= 6, f"checklist pronta ({len(P.get('compiti', []))} passi)")
    ok("Documenti da chiedere" in P.get("note", "") and "visura" in P.get("note", ""), "documenti da chiedere al cliente nelle note")
    ok((P.get("obiettivo") or {}).get("t", "").startswith("Lavori di manutenzione"), "obiettivo del cliente già scritto")
    ok("CILA" in P.get("titolo", ""), f"titolo proposto: {P.get('titolo')}")
    ok(not errs, f"nessun errore JS {errs}")
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
