# v238: fatti con stato (attuale / superato / da verificare) e testo per i tecnici. Server: cd docs && python3 -m http.server 8882
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'Rossi – Bagno',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:0,ult:'',compiti:[]}]));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8882/"); pg.wait_for_timeout(2000)
    pg.evaluate("Fatti.metti('p1', 'Superficie utile', '85 mq', {fonte: 'visura del 3/12'})")
    pg.evaluate("Fatti.metti('p1', 'Vincolo paesaggistico', 'forse sì', {daVerificare: true})")
    pg.evaluate("Fatti.metti('p1', 'superficie UTILE', '92 mq')")
    L = pg.evaluate("Fatti.di('p1')")
    st = {(x["k"], x["v"]): x["s"] for x in L}
    ok(st.get(("Superficie utile", "85 mq")) == "superato" and st.get(("superficie UTILE", "92 mq")) == "attuale", f"un valore nuovo per lo stesso dato rende vecchio il precedente: {st}")
    t = pg.evaluate("Fatti.istruzione('p1')")
    ok("92 mq" in t and "SUPERATI" in t and "85 mq" in t and "NON valgono" in t, "il testo per i tecnici ha attuali e superati con l'avviso")
    ok("DA VERIFICARE" in t and "forse sì" in t, "i dati incerti sono segnati da verificare")
    pg.evaluate("Fatti.metti('p1', 'Superficie utile', '92 mq')"); ok(len(pg.evaluate("Fatti.di('p1')")) == 3, "stesso valore ripetuto: nessun doppione")
    ok(pg.evaluate("Fatti.istruzione('nessuna')") == "", "pratica senza fatti: niente testo")
    pg.evaluate("Fatti.apri('p1')"); pg.wait_for_selector("#fat-ov .bib-r"); tt = pg.inner_text("#fat-ov")
    ok("attuale" in tt and "superato" in tt and "da verificare" in tt, "la schermata mostra i tre stati")
    pg.fill("[data-fat-k]", "Data CILA"); pg.fill("[data-fat-v]", "10/12/2026"); pg.click("[data-fat-ok]"); pg.wait_for_timeout(300)
    ok(any(x["k"] == "Data CILA" for x in pg.evaluate("Fatti.di('p1')")), "si aggiunge dalla schermata")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else "DA CORREGGERE: " + "; ".join(KO)); sys.exit(1 if KO else 0)
