# v243: Regole automatiche «se succede X, avvisami». Server: cd docs && python3 -m http.server 8887
import sys, json, datetime, time
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
oggi = datetime.date.today(); iso = lambda n: (oggi + datetime.timedelta(days=n)).isoformat()
ora = int(time.time() * 1000)
PR = [
 {"id": "p1", "fig": "geometra", "team": [], "titolo": "Rossi – Bagno", "note": "", "stato": "aperta", "fase": "cliente", "faseD": ora - 10 * 864e5, "creata": 1, "agg": ora - 10 * 864e5, "n": 1, "ult": "",
  "compiti": [{"fig": "geometra", "t": "Inviare la CILA", "q": "", "d": iso(2), "ok": False}, {"fig": "geometra", "t": "Lontano", "q": "", "d": iso(40), "ok": False}]},
 {"id": "p2", "fig": "ingegnere", "team": [], "titolo": "Bianchi – Tetto", "note": "", "stato": "aperta", "fase": "corso", "faseD": ora - 20 * 864e5, "creata": 2, "agg": ora - 20 * 864e5, "n": 1, "ult": "", "compiti": []},
]
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8887/"); pg.wait_for_timeout(2000)
    pg.evaluate("Regole.aggiungi('compiti', 3)"); pg.evaluate("Regole.aggiungi('cliente', 7)"); pg.evaluate("Regole.aggiungi('ferma', 14)")
    r = pg.evaluate("Regole.valuta({senzaNotifica: true})")
    nomi = {x["tipo"]: x for x in r}
    ok(set(nomi) == {"compiti", "cliente", "ferma"}, f"scattano tre regole: {list(nomi)}")
    ok(nomi["compiti"]["n"] == 1 and "Inviare la CILA" in nomi["compiti"]["righe"][0], "compito in scadenza trovato, quello lontano no")
    ok("10 giorni" in nomi["cliente"]["righe"][0], "cliente in attesa da 10 giorni")
    ok("Bianchi" in nomi["ferma"]["righe"][0], "pratica ferma trovata (non quella in attesa del cliente)")
    ok(pg.evaluate("Regole.valuta({senzaNotifica: true})") == [], "lo stesso avviso non si ripete lo stesso giorno")
    try: pg.evaluate("Regole.aggiungi('compiti', 3)"); ok(False, "regola doppia rifiutata")
    except Exception as e: ok("c'è già" in str(e), "regola doppia rifiutata")
    try: pg.evaluate("Regole.aggiungi('compiti', 0)"); ok(False, "giorni non validi rifiutati")
    except Exception as e: ok("giorni" in str(e), "giorni non validi rifiutati")
    # regola spenta e regola notizia con dati finti
    pg.evaluate("Regole.regole().forEach(r=>{})")
    pg.evaluate("(()=>{const L=Regole.regole(); L.forEach(r=>r.attiva=false); localStorage.setItem('ass_regole', JSON.stringify(L)); localStorage.removeItem('ass_regole_vis');})()")
    ok(pg.evaluate("Regole.valuta({senzaNotifica: true})") == [], "regole spente: nessun avviso")
    pg.evaluate("localStorage.setItem('ass_regole', '[]')"); pg.evaluate("Regole.aggiungi('notizia', 'SCIA')")
    N = [{"id": "a", "titolo": "Nuova SCIA in Campania", "visto": datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat() + "Z"}, {"id": "b", "titolo": "Altro", "visto": datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat() + "Z"}, {"id": "c", "titolo": "Vecchia scia", "visto": "2020-01-01T00:00:00Z"}]
    r = pg.evaluate("(N)=>Regole.valuta({senzaNotifica: true, N})", N); ok(len(r) == 1 and r[0]["n"] == 1, "regola notizia: solo la recente con la parola")
    pg.evaluate("document.querySelector('[data-regole]').click()"); pg.wait_for_timeout(400)
    t = pg.inner_text("#reg2-ov"); ok("Cosa è scattato" in t and "Nuova SCIA" in t, "il pannello mostra lo storico")
    pg.click("[data-rg-mod='0']"); ok("Regola aggiunta" in pg.inner_text("#reg2-ov"), "modello pronto aggiunto")
    ok(pg.query_selector(".rg-cat") is not None and "QUANDO" in pg.inner_text("#reg2-ov") and "ALLORA" in pg.inner_text("#reg2-ov"), "ogni regola mostra la catena QUANDO → SE → ALLORA")
    pg.click("[data-rg-prova]"); pg.wait_for_timeout(500); ok("Trovato" in pg.inner_text("#reg2-ov") or "Controllato" in pg.inner_text("#reg2-ov"), "«Controlla adesso» risponde")
    pg.click("[data-rg-x]"); ok(pg.query_selector("#reg2-ov") is None, "si chiude")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
