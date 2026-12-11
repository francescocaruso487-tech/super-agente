# v244: Cassaforte delle chiavi (WebCrypto). Server: cd docs && python3 -m http.server 8888
import sys, json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_okey','\"sk-or-SEGRETISSIMA\"');localStorage.setItem('ass_gkey','\"gsk_ALTRASEGRETA\"');}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8888/"); pg.wait_for_timeout(2000)
    ev = lambda js, *a: pg.evaluate(js, *a) if a else pg.evaluate(js)
    err = lambda js: (lambda: (ev(js), None)[1])
    def prova(js):
        try: ev(js); return ""
        except Exception as e: return str(e)
    ok(ev("Cassaforte.stato()") == "nessuna", "all'inizio non c'è cassaforte")
    ok("almeno 8" in prova("Cassaforte.abilita('corta','corta')"), "parola d'ordine corta rifiutata")
    ok("non sono uguali" in prova("Cassaforte.abilita('parolaLunga1','parolaLunga2')"), "due parole diverse rifiutate")
    ok(ev("Cassaforte.abilita('parolaLunga1','parolaLunga1')") == 2, "attivata con 2 chiavi")
    ok(ev("Cassaforte.stato()") == "aperta" and ev("localStorage.getItem('ass_okey')") is not None, "dopo l'attivazione le chiavi funzionano ancora (aperta)")
    blob = ev("localStorage.getItem('ass_cassaforte')"); ok("SEGRETISSIMA" not in blob and "gsk_" not in blob, "il blocco cifrato non contiene le chiavi in chiaro")
    ev("localStorage.setItem('ass_tkey','\"tvly-NUOVA\"')")  # chiave aggiunta mentre è aperta
    ok(ev("Cassaforte.blocca()") is True, "chiusura riuscita")
    ok(ev("localStorage.getItem('ass_okey')") is None and ev("localStorage.getItem('ass_gkey')") is None and ev("localStorage.getItem('ass_tkey')") is None, "chiusa: nessuna chiave in chiaro, nemmeno quella nuova")
    ok("SEGRETISSIMA" not in json.dumps(ev("Object.assign({}, localStorage)")), "nessuna traccia in chiaro nel telefono")
    ok(ev("Cassaforte.stato()") == "chiusa", "stato chiusa")
    ok("sbagliata" in prova("Cassaforte.sblocca('parolaSbagliata')"), "parola sbagliata rifiutata")
    ok(ev("localStorage.getItem('ass_okey')") is None, "dopo il tentativo sbagliato resta chiusa")
    ok(ev("Cassaforte.sblocca('parolaLunga1')") == 3, "sbloccata: 3 chiavi (compresa quella aggiunta)")
    ok(ev("JSON.parse(localStorage.getItem('ass_okey'))") == "sk-or-SEGRETISSIMA" and ev("JSON.parse(localStorage.getItem('ass_tkey'))") == "tvly-NUOVA", "i valori tornano identici")
    # prima chiusura con memoria, poi ricarico la pagina: deve chiedere la parola d'ordine
    ev("Cassaforte.blocca()"); pg.reload(); pg.wait_for_timeout(2500)
    ok(pg.query_selector("#cas-ask") is not None, "alla riapertura chiede di sbloccare")
    pg.fill("[data-ask-p]", "no no no"); pg.click("[data-ask-ok]"); pg.wait_for_timeout(600); ok("sbagliata" in pg.inner_text("#cas-ask"), "dalla finestra: parola sbagliata")
    pg.fill("[data-ask-p]", "parolaLunga1"); pg.click("[data-ask-ok]"); pg.wait_for_timeout(800)
    ok(pg.query_selector("#cas-ask") is None and ev("localStorage.getItem('ass_okey')") is not None, "dalla finestra: sbloccata")
    # copia cifrata e ripristino
    copia = ev("localStorage.getItem('ass_cassaforte')"); ev("Cassaforte.blocca()")
    ok("sbagliata" in prova("Cassaforte.disabilita('xxxxxxxx')"), "togliere la cassaforte con parola sbagliata: rifiutato")
    ok(ev("Cassaforte.stato()") == "chiusa", "dopo il rifiuto resta chiusa")
    ev("Cassaforte.disabilita('parolaLunga1')"); ok(ev("Cassaforte.stato()") == "nessuna" and ev("localStorage.getItem('ass_gkey')") is not None, "tolta: chiavi di nuovo in chiaro e nessun blocco")
    ev("(c)=>Cassaforte.importaCopia(c)", copia) if False else pg.evaluate("(c)=>Cassaforte.importaCopia(c)", copia)
    ok(ev("Cassaforte.stato()") == "chiusa", "copia importata: cassaforte chiusa")
    ok("non è una copia" in prova("localStorage.clear();Cassaforte.importaCopia('{\"a\":1}')"), "file sbagliato rifiutato")
    # ciclo completo: riattivare con una parola nuova, disattivare di nuovo, le chiavi restano
    ev("localStorage.clear()"); ev("localStorage.setItem('ass_okey','\"sk-CICLO\"')")
    for giro in range(2):
        ev("Cassaforte.abilita('ParolaNuova%d','ParolaNuova%d')" % (giro, giro)); ev("Cassaforte.blocca()")
        ok(ev("localStorage.getItem('ass_okey')") is None, f"giro {giro+1}: attivata e chiusa")
        ev("Cassaforte.disabilita('ParolaNuova%d')" % giro)
        ok(ev("JSON.parse(localStorage.getItem('ass_okey'))") == "sk-CICLO" and ev("Cassaforte.stato()") == "nessuna", f"giro {giro+1}: disattivata, chiave intatta")
    pg.evaluate("document.querySelector('[data-cassaforte]').click()"); pg.wait_for_timeout(300)
    ok("Attiva la cassaforte" in pg.inner_text("#cas-ov"), "il pannello offre di riattivarla")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
