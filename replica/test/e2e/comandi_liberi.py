# v267: frasi libere nella barra della Home, senza IA. Server: cd docs && python3 -m http.server 8907
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def pr(i, tit, comp=None, fase=None, faseD=1):
    return {"id": i, "fig": "geometra", "team": [], "titolo": tit, "note": "", "stato": "aperta", "prio": 1, "creata": 1, "agg": 1, "n": 1, "ult": "", "compiti": comp or [], "fatti": [], **({"fase": fase, "faseD": faseD} if fase else {})}
PR = [pr("p1", "Rossi Mario – Ristrutturazione bagno", [{"t": "Inviare la CILA", "ok": False, "d": "2020-01-01"}, {"t": "Chiamare il comune", "ok": False, "d": ""}], fase="cliente"),
      pr("p2", "Bianchi Luca – Capannone Aversa"), pr("p3", "Rossi Anna – Villetta")]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    corpi = []
    ctx.route("https://**/*", lambda r: (corpi.append(r.request.url), r.abort()) if not r.request.url.startswith("http://localhost") else r.continue_())
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto("http://localhost:8907/"); pg.wait_for_timeout(2000)
    def dì(f):
        pg.fill("#hm-q", f); pg.press("#hm-q", "Enter"); pg.wait_for_timeout(500)
    P = lambda: json.loads(ev("localStorage.getItem('ass_pratiche')"))
    ev("window.__ai=0; window.__q=[]; window.chiediAlVolo=(x)=>{window.__ai++; window.__q.push(x||String(new Error().stack).slice(0,300))};0")
    dì("cosa scade questa settimana"); t = pg.inner_text(".hm-ris")
    ok("Inviare la CILA" in t and "Chiamare il comune" not in t, "«cosa scade questa settimana» elenca solo i compiti con data")
    dì("compiti aperti"); t = pg.inner_text(".hm-ris"); ok("2 compiti aperti" in t, "«compiti aperti» li elenca tutti")
    dì("quali pratiche sono ferme"); ok("pratiche ferme" in pg.inner_text(".hm-ris") and "Bianchi" in pg.inner_text(".hm-ris"), "«pratiche ferme» elenca quelle ferme (non quella che aspetta il cliente)")
    dì("chi aspetta il cliente"); t = pg.inner_text(".hm-ris"); ok("Rossi Mario" in t and "aspetta il cliente" in t, "«chi aspetta il cliente» trova la pratica in attesa")
    dì("aggiungi un compito alla pratica Bianchi: ordinare il cemento domani"); t = pg.inner_text(".hm-ris")
    c = P()[1]["compiti"]
    ok(len(c) == 1 and c[0]["t"] == "ordinare il cemento domani" and c[0]["d"], f"compito aggiunto alla pratica Bianchi con la data capita da «domani» ({c})")
    dì("ricordami di richiamare il geometra per Capannone tra 3 giorni"); c = P()[1]["compiti"]
    ok(len(c) == 2 and "richiamare il geometra" in c[1]["t"] and c[1]["d"], f"«ricordami di … per Capannone» crea il compito con data ({[x['d'] for x in c]})")
    dì("scrivi nella pratica Villetta: il cliente ha firmato il preventivo"); f = P()[2]["fatti"]
    ok(len(f) == 1 and "firmato" in f[0]["t"], "«scrivi nella pratica» mette una nota tra i fatti")
    dì("aggiungi un compito alla pratica Rossi: telefonare"); t = pg.inner_text(".hm-ris")
    ok("Quale pratica intendi" in t and len(P()[0]["compiti"]) == 2 and len(P()[2]["compiti"]) == 0, "due pratiche Rossi: non indovina, chiede quale (e non scrive niente)")
    ev("document.querySelectorAll('.hm-ris [data-hm-p]')[0].click()"); pg.wait_for_timeout(400)
    ok(ev("document.body.dataset.tab") == "studio", "toccando una riga si apre la pratica")
    ev("vaiTab('home')"); pg.wait_for_timeout(300)
    dì("apri la pratica Capannone"); ok(ev("document.body.dataset.tab") == "studio", "«apri la pratica Capannone» apre la pratica")
    ev("vaiTab('home')"); pg.wait_for_timeout(300)
    dì("apri la pratica Zanzibar"); ok("Non trovo" in pg.inner_text(".hm-ris") and ev("document.body.dataset.tab") == "home", "pratica inesistente: lo dice e non va all'IA")
    dì("apri cantiere"); ok(ev("!!document.querySelector('#cn-ov')"), "«apri cantiere» apre ancora il modulo Cantiere")
    ev("Cantiere.chiudi()")
    ok(ev("window.__ai") == 0, f"nessuna di queste frasi è andata a un tecnico (nessuna IA) {ev('window.__q')}")
    dì("che tempo farà domani a Caserta"); ok(ev("window.__ai") == 1, "una domanda vera continua ad andare al tecnico")
    ok(not [u for u in corpi if "openrouter" in u or "generativelanguage" in u or "groq" in u], "nessuna richiesta online alle IA")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
