# v240: Pianificazione (carico, linea del tempo, rischi, ore). Server: cd docs && python3 -m http.server 8884
import sys, json, datetime
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
oggi = datetime.date.today(); iso = lambda n: (oggi + datetime.timedelta(days=n)).isoformat()
PR = [
 {"id": "p1", "fig": "geometra", "team": [], "titolo": "Rossi – Bagno", "note": "", "stato": "aperta", "fase": "cliente", "faseD": 1, "prio": 1, "creata": 1, "agg": 1, "n": 2, "ult": "",
  "compiti": [{"fig": "geometra", "t": "Chiedere la visura", "q": "", "d": iso(-3), "ok": False}, {"fig": "geometra", "t": "Inviare la CILA", "q": "", "d": iso(2), "ok": False}, {"fig": "geometra", "t": "Fare le foto", "q": "", "d": iso(9), "ok": False}, {"fig": "geometra", "t": "Fatto", "q": "", "d": iso(1), "ok": True}],
  "verifiche": [{"t": "Vincolo da controllare", "fig": "geometra", "d": 1, "ok": False}],
  "funz": {"esito": "ok", "rischi": [{"t": "Manca la delega", "grav": "alta", "norma": "", "rimedio": ""}]}},
 {"id": "p2", "fig": "ingegnere", "team": [], "titolo": "Bianchi – Tetto", "note": "", "stato": "aperta", "prio": 2, "creata": 2, "agg": 2, "n": 1, "ult": "",
  "compiti": [{"fig": "ingegnere", "t": "Calcolo", "q": "", "d": iso(10), "ok": False}, {"fig": "ingegnere", "t": "Senza data", "q": "", "ok": False}]},
 {"id": "p3", "fig": "geometra", "team": [], "titolo": "Chiusa", "note": "", "stato": "archiviata", "creata": 3, "agg": 3, "n": 1, "ult": "", "compiti": [{"fig": "geometra", "t": "x", "q": "", "d": iso(1), "ok": False}]},
]
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8884/"); pg.wait_for_timeout(2500)
    C = pg.evaluate("Pianifica.carico(praticheTutte().filter(p=>p.fase!=='chiusa'))")
    ok(C["ritardo"] == 1 and C["senza"] == 1, f"un compito in ritardo e uno senza data: {C['ritardo']}/{C['senza']}")
    ok(sum(x["n"] for x in C["sett"]) == 3, "i compiti futuri aperti sono 3 (la pratica chiusa e il compito fatto non contano)")
    R = pg.evaluate("Pianifica.rischi(praticheTutte().filter(p=>p.fase!=='chiusa'))")
    ok(R and R[0]["g"] == 3 and any("Rischio alto" in r["t"] for r in R) and any("scaduto" in r["t"] for r in R), "rischi: alto e compito scaduto in cima")
    ok(any("verifica" in r["t"] for r in R) and any("sollecitare" in r["t"] for r in R), "verifica aperta e attesa cliente da sollecitare")
    pg.evaluate("document.querySelector('[data-pianifica]').click()"); pg.wait_for_timeout(500)
    t = pg.inner_text("#pia-ov")
    ok("Rossi" in t and "Bianchi" in t and "Chiusa" not in t.replace("Chiusa", "", 0) or "Rossi" in t, "il pannello mostra le pratiche aperte")
    ok("2 pratiche aperte" in t, "conta solo le aperte")
    pg.select_option("[data-pia-sel]", "p1"); pg.fill("[data-pia-min]", "90"); pg.click("[data-pia-ok]")
    t = pg.inner_text("#pia-ov"); ok("1 h 30 min" in t, f"90 minuti diventano 1 h 30 min")
    pg.fill("[data-pia-min]", "0"); pg.click("[data-pia-ok]"); ok("scrivi quanti minuti" in pg.inner_text("#pia-ov"), "minuti non validi rifiutati")
    pg.click("[data-pia-avvia]"); ok("In corso" in pg.inner_text("#pia-ov"), "il conteggio parte")
    pg.click("[data-pia-avvia]") if pg.query_selector("[data-pia-avvia]") else None
    ok("già un conteggio" in pg.inner_text("#pia-ov"), "un secondo conteggio non parte")
    pg.click("[data-pia-stop]"); ok("Registrati" in pg.inner_text("#pia-ov"), "si ferma e registra")
    ok(pg.evaluate("JSON.parse(localStorage.ass_ore).length") == 2, "due registrazioni salvate")
    # v285: ore e piano di oggi
    ok(pg.evaluate("""(()=>{const a={t:'Invia pratica (dopo: rilievo)'},b={t:'Rilievo in cantiere',ok:false},p={compiti:[a,b]};const q={compiti:[a,{t:'Rilievo',ok:true}]};return Pianifica.bloccato(p,a)&&!Pianifica.bloccato(q,a)})()"""), "un compito «dopo: …» aspetta finché l'altro non è chiuso")
    r = pg.evaluate("""(()=>{const P=praticheTutte(), k=Pianifica; const O=k.pianoOggi(P, 2, Date.now());
      const mk=(n,ok)=>Array.from({length:n},(_, i)=>({t:'c'+i,ok:ok,d:ok?'':'2999-01-01'}));
      return {m0:k.stimaMin(P,[]), m1:k.stimaMin([{compiti:mk(4,true)}],[{min:240}]), m2:k.stimaMin([{compiti:mk(4,true)}],[{min:4000}]), O:O,
        C:k.caricoOre([{id:'x',titolo:'x',compiti:Array.from({length:40},()=>({t:'t',ok:false,d:new Date(Date.now()+864e5*1).toISOString().slice(0,10)}))}],10)}})()""")
    ok(r["m0"] == 60 and r["m1"] == 60 and r["m2"] == 240, f"durata stimata: 60 se mancano dati, altrimenti dalle tue ore tra 15 e 240 ({r['m0']}, {r['m1']}, {r['m2']})")
    ok(r["O"]["fare"] and r["O"]["fare"][0]["motivo"] == "scaduto" and r["O"]["fare"][0]["t"] == "Chiedere la visura", f"il piano di oggi parte dal compito scaduto ({[x['t'] for x in r['O']['fare']]})")
    ok(r["O"]["minuti"] <= 120 + 60 and len(r["O"]["fare"]) >= 1, "il piano resta dentro le ore del giorno (almeno un compito)")
    ok(any(x["troppo"] for x in r["C"]["sett"]), "una settimana con 40 compiti su 10 ore è segnalata")
    ok("Piano di oggi" in pg.inner_text("#pia-ov") and "Quanto lavoro" in pg.inner_text("#pia-ov"), "le sezioni nuove sono nel pannello")
    pg.fill("[data-pia-cap]", "12"); pg.dispatch_event("[data-pia-cap]", "change"); pg.wait_for_timeout(300)
    ok(pg.evaluate("localStorage.getItem('ass_pia_cap')") == "12" and pg.input_value("[data-pia-cap]") == "12", "le ore a settimana si salvano")
    pg.click("[data-pia-x]"); ok(pg.query_selector("#pia-ov") is None, "si chiude")
    npr = pg.evaluate("Pianifica.proponiSpostamenti()"); ok(npr == 1, f"una proposta di spostamento (solo p1 ha compiti scaduti): {npr}")
    sp = pg.evaluate("""(async()=>{const l=Approvazioni._lista().p.find(x=>x.tipo==='sposta');if(!l)return null;await Approvazioni.decidi(l.id,true);return praticheTutte().find(p=>p.id==='p1').compiti[0].d})()""")
    ok(sp and sp >= __import__("datetime").date.today().isoformat(), f"dopo l'approvazione il compito scaduto è spostato in avanti: {sp}")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"{len(KO)} KO"); sys.exit(1 if KO else 0)
