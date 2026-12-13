# v242: Registri del mestiere. Server: cd docs && python3 -m http.server 8886
import sys, json, datetime, re
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
oggi = datetime.date.today(); iso = lambda n: (oggi + datetime.timedelta(days=n)).isoformat()
PR = [{"id": "p1", "fig": "geometra", "team": [], "titolo": "Rossi – Bagno", "note": "", "stato": "aperta", "prio": 1, "creata": 1, "agg": 1, "n": 1, "ult": "", "compiti": []}]
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8886/"); pg.wait_for_timeout(2000)
    pg.evaluate("document.querySelector('[data-registri]').click()"); pg.wait_for_timeout(400)
    ok("Diario di cantiere" in pg.inner_text("#rm-ov"), "il pannello si apre")
    pg.select_option("[data-rm-pr]", "p1")
    pg.click("#rm-ov summary"); pg.fill("[data-rm-f=lavori]", "Getto del massetto"); pg.click("[data-rm-ok]")
    t = pg.inner_text("#rm-ov"); ok("Getto del massetto" in t and "Voce aggiunta" in t and "Rossi" in t, "voce del diario con la pratica")
    pg.click("#rm-ov summary"); pg.click("[data-rm-ok]"); ok("scrivi almeno" in pg.inner_text("#rm-ov"), "voce vuota rifiutata")
    pg.click("[data-rm-tab=nc]"); pg.click("#rm-ov summary"); pg.fill("[data-rm-f=cosa]", "Ferri scoperti sul pilastro"); pg.fill("[data-rm-f=scad]", iso(5)); pg.click("[data-rm-ok]")
    t = pg.inner_text("#rm-ov"); ok("Ferri scoperti" in t and "Scadenze vicine" in t, "non conformità aperta compare anche nelle scadenze")
    pg.click("[data-rm-ris]"); t = pg.inner_text("#rm-ov"); ok("Scadenze vicine" not in t, "risolta: sparisce dalle scadenze")
    pg.click("[data-rm-tab=manut]"); pg.click("#rm-ov summary"); pg.fill("[data-rm-f=bene]", "Caldaia via Roma 5"); pg.fill("[data-rm-f=prossima]", iso(10)); pg.fill("[data-rm-f=garanzia]", iso(20)); pg.click("[data-rm-ok]")
    S = pg.evaluate("RegistriMestiere.scadenze(30)"); ok(len(S) == 2 and S[0]["t"].startswith("Controllo"), f"controllo e garanzia in scadenza: {[x['t'] for x in S]}")
    ok(len(pg.evaluate("RegistriMestiere.scadenze(5)")) == 0, "con 5 giorni non c'è nulla")
    # preventivo
    L = pg.evaluate("RegistriMestiere.leggiListino('Posa pavimento; mq; 45\\nPunto luce; 60\\nrigaSenzaPrezzo')"); ok(len(L) == 2 and L[0]["p"] == 45 and L[1]["p"] == 60, "listino letto (con e senza unità)")
    pg.evaluate("localStorage.setItem('ass_listino', JSON.stringify(arguments[0]))", L) if False else pg.evaluate("(L)=>localStorage.setItem('ass_listino', JSON.stringify(L))", L)
    c = pg.evaluate("RegistriMestiere.calcolaPreventivo('Posa pavimento; 25\\nPunto luce; 3; 70\\nVoce strana; 2', 22, 10)")
    ok(abs(c["imponibile"] - (25 * 45 + 3 * 70)) < 0.01 and abs(c["totale"] - (25 * 45 + 3 * 70) * 0.9 * 1.22) < 0.01, f"totale preventivo giusto: {c['totale']}")
    ok(c["mancanti"] == ["Voce strana"], "voce senza prezzo segnalata, non inventata")
    pg.click("[data-rm-tab=prev]"); pg.fill("[data-rm-pt]", "Posa pavimento; 10"); pg.press("[data-rm-pt]", "Tab"); pg.wait_for_timeout(200)
    ok("Totale" in pg.inner_text("#rm-ov"), "il preventivo mostra il totale")
    pg.click("[data-rm-spv]"); ok("Preventivo salvato" in pg.inner_text("#rm-ov") and "Bozza" in pg.inner_text("#rm-ov"), "preventivo salvato come bozza")
    pg.click("[data-rm-pst]"); ok("Inviato" in pg.inner_text("#rm-ov"), "stato avanza a inviato")
    csv = pg.evaluate("RegistriMestiere.csv('diario')"); ok("Getto del massetto" in csv and "Rossi" in csv and csv.count("\n") == 1, "export CSV con intestazione e riga")
    # v288: personale e scadenze dell'azienda
    pg.click("[data-rm-tab=pers]"); pg.click("#rm-ov summary"); pg.fill("[data-rm-f=nome]", "Luigi Bianchi"); pg.fill("[data-rm-f=ruolo]", "operaio"); pg.fill("[data-rm-f=scad]", iso(12)); pg.click("[data-rm-ok]")
    t = pg.inner_text("#rm-ov"); ok("Luigi Bianchi" in t and "Visita medica" in t, "personale: voce con corso e scadenza")
    pg.click("[data-rm-tab=az]"); pg.click("#rm-ov summary")
    pg.fill("[data-rm-f=ente]", "Cassa edile"); pg.fill("[data-rm-f=scad]", iso(8)); pg.click("[data-rm-ok]")
    S2 = pg.evaluate("RegistriMestiere.scadenze(30).map(x=>x.tipo)"); ok("pers" in S2 and "az" in S2, f"le scadenze di personale e azienda compaiono ({S2})")
    ok("Cassa edile" in pg.evaluate("RegistriMestiere.csv('az')"), "export CSV dell'azienda")
    C = pg.evaluate("""(()=>{const R=RegistriMestiere;R.aggiungi('auto',{veicolo:'Panda',cosa:'Rifornimento',km:'10000',litri:'30',costo:'55'});R.aggiungi('auto',{veicolo:'Panda',cosa:'Rifornimento',km:'10500',litri:'30',costo:'57'});return R.consumiAuto('Panda')})()""")
    ok(C and C["l100"] == 6 and C["km"] == 500, f"consumo medio dell'auto dai pieni: {C}")
    pg.click("[data-rm-x]"); ok(pg.query_selector("#rm-ov") is None, "si chiude")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
