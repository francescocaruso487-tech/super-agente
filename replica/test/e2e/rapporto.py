# v246: Rapporto di zona. Server: cd docs && python3 -m http.server 8889
import sys, json, datetime
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
LUOGO = {"v": 1, "d": 1, "chiave": "x", "punto": {"la": 41.07, "lo": 14.33, "comune": "Caserta"}, "righe": [
  {"g": "vincoli", "k": "Vincolo idrogeologico", "v": "Il punto cade nell'area vincolata", "esito": "si", "fonte": "Regione Campania", "link": ""},
  {"g": "rischi", "k": "Pericolosità da frana (PAI)", "v": "Nessuna", "esito": "no", "fonte": "ISPRA"},
  {"g": "sismica", "k": "Zona sismica", "v": "2", "esito": "info", "fonte": "INGV"},
  {"g": "fasce", "k": "Elettrodotto", "v": "Il servizio non risponde ora", "esito": "errore", "fonte": "OSM"},
  {"g": "urbanistica", "k": "Destinazione urbanistica", "v": "Serve il CDU", "esito": "verifica", "fonte": "Comune"}]}
PR = [{"id": "p1", "fig": "geometra", "team": [], "titolo": "Rossi – Capannone", "note": "", "stato": "aperta", "prio": 1, "creata": 1, "agg": 1, "n": 1, "ult": "", "compiti": [], "imm": {"comune": "Caserta"}, "luogo": LUOGO, "appunti": [{"t": "Muro lesionato lato nord", "d": 5}]},
      {"id": "p2", "fig": "geometra", "team": [], "titolo": "Bianchi – senza punto", "note": "", "stato": "aperta", "prio": 1, "creata": 1, "agg": 1, "n": 1, "ult": "", "compiti": []}]
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}")
OPZ = {"piani": [{"nome": "PUC di Caserta", "piano": "PUC"}],
       "news": [{"titolo": "Caserta, nuovo bando per il centro", "luogo": "Caserta", "fonte_nome": "Casertanews", "link": "https://x"}, {"titolo": "Nuova SCIA semplificata", "normativa": True, "visto": datetime.datetime.now(datetime.timezone.utc).isoformat(), "fonte_nome": "Teknoring"}],
       "sentenze": [{"sede": "TAR Campania · Napoli", "num": "123", "data": "2026-11-01", "tipo": "Sentenza", "esito": "Accoglie", "oggetto": "Permesso di costruire del Comune di Caserta", "estratto": "", "link": ""}, {"sede": "TAR", "num": "9", "data": "2026-11-02", "oggetto": "Altro comune", "estratto": ""}],
       "appalti": [{"desc": "Lavori di via Roma", "luogo": "Caserta", "sa": "COMUNE DI CASERTA", "d": "2026-12-01", "val": "50000", "link": ""}]}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8889/"); pg.wait_for_timeout(2200)
    R = pg.evaluate("(o)=>Rapporto.costruisci('p1', o)", OPZ)
    tit = [s["t"] for s in R["sez"]]
    ok(any("Vincoli" == t for t in tit) and any("Sismica" == t for t in tit), f"sezioni del luogo presenti: {tit[:4]}")
    ok(any("Piani" in t for t in tit) and not any("Nessun piano" in x for x in R["nonVer"]), "piano del Comune trovato nella Biblioteca")
    ok(any("Novità su Caserta" in t for t in tit) and any("Norme e novità" in t for t in tit), "novità del Comune e norme edilizie recenti")
    ok(any("TAR" in t for t in tit), "sentenza che nomina il Comune")
    s = [x for x in R["sez"] if "TAR" in x["t"]][0]; ok(len(s["righe"]) == 1, "solo la sentenza del Comune, non quella di un altro")
    ok(any("Appalti" in t for t in tit), "appalti del Comune")
    ok(any("Appunti" in t for t in tit), "appunti della pratica")
    nv = " | ".join(R["nonVer"]); ok("Elettrodotto" in nv and "Destinazione urbanistica" in nv and "SITAP" in nv, "il non verificato elenca servizio muto, CDU e SITAP")
    t = pg.evaluate("(r)=>Rapporto.testo(r)", R); ok("RAPPORTO DI ZONA" in t and "COSA NON SI È POTUTO VERIFICARE" in t and "[PRESENTE]" in t, "il testo ha intestazione, esiti e non verificato")
    h = pg.evaluate("(r)=>Rapporto.pagina(r)", R); ok("<h2>Vincoli</h2>" in h and "<script" not in h, "la pagina HTML è pulita")
    # pratica senza punto: dice chiaramente che non ha verificato
    R2 = pg.evaluate("(o)=>Rapporto.costruisci('p2', o)", {**OPZ, "piani": []})
    ok(any("non ha un punto" in x for x in R2["nonVer"]) and any("Nessun piano" in x or "Comune non indicato" in x for x in R2["nonVer"]), "senza punto né Comune: tutto segnato come non verificato")
    # tentativo di rete fallita: nonVer
    R3 = pg.evaluate("(o)=>Rapporto.costruisci('p1', o)", {"piani": [{"nome": "x"}]}); ok(isinstance(R3["nonVer"], list), "con i dati veri dal server non si rompe")
    pg.evaluate("document.querySelector('[data-rapporto]').click()"); pg.wait_for_timeout(300)
    pg.select_option("[data-rz-sel]", "p1"); pg.click("[data-rz-fai]"); pg.wait_for_timeout(1500)
    t = pg.inner_text("#rz-ov"); ok("Cosa non si è potuto verificare" in t and "Vincolo idrogeologico" in t, "dal pannello: rapporto con vincoli e non verificato")
    with pg.expect_download() as d: pg.click("[data-rz-scarica]")
    ok(d.value.suggested_filename.endswith(".html"), "si scarica la pagina")
    pg.click("[data-rz-x]"); ok(pg.query_selector("#rz-ov") is None, "si chiude")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
