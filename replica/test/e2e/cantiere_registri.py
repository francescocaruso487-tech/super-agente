# v280/v282: Cantiere — imprese e mezzi con scadenze, giornale, lista da ordinare. Server: cd docs && python3 -m http.server 8914
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
PR = [{"id":"p1","fig":"geometra","team":[],"titolo":"Villetta Rossi","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}"
import os, tempfile
from PIL import Image
FOTO = tempfile.mkdtemp() + "/f.jpg"; Image.new("RGB", (1600, 1200), (120, 90, 60)).save(FOTO)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", accept_downloads=True); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8914/"); pg.wait_for_timeout(1500); ev = pg.evaluate
    r = ev("""(()=>{const k=Cantiere.calcola; const c={nome:'Via Roma',mag:[{nome:'Cemento',um:'sacchi',gi:3,min:10},{nome:'Sabbia',um:'q',gi:50,min:10}],imp:[{nome:'Edil Rossi',scad:'2020-01-01'},{nome:'Gru',scad:'2999-01-01'},{nome:'Senza',scad:''}]};
      return {o:k.daOrdinare(c),t:k.testoOrdine(c),iv:k.impVicine(c).map(x=>x.nome),g:k.testoGiornale(c,{data:'2026-12-12',pres:'6',meteo:'sereno',lav:'Getto solaio',prob:''})}})()""")
    ok(r["o"] == [{"nome": "Cemento", "um": "sacchi", "q": 17}], f"da ordinare = due volte il minimo meno la giacenza ({r['o']})")
    ok("Cemento: 17 sacchi" in r["t"] and "Sabbia" not in r["t"], "testo della lista da ordinare")
    ok(r["iv"] == ["Edil Rossi"], f"solo l'impresa con scadenza passata/vicina ({r['iv']})")
    ok("Getto solaio" in r["g"] and "6" in r["g"], "testo del rapporto")
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); ev("document.querySelector('[data-cantiere]').click()"); pg.wait_for_timeout(300)
    pg.fill("[data-cn-f=nome]", "Via Roma"); pg.click("[data-cn-nuovo]"); pg.wait_for_selector("[data-cn-t]")
    pg.click("[data-cn-t=imp]"); pg.fill("[data-cn-f=in]", "Edil Rossi srl"); pg.select_option("[data-cn-f=it]", "subappalto"); pg.fill("[data-cn-f=ir]", "impianti"); pg.click("[data-cn-imp]"); pg.wait_for_timeout(200)
    ok("Edil Rossi srl" in pg.inner_text("#cn-ov") and "Subappaltatore" in pg.inner_text("#cn-ov"), "impresa aggiunta")
    pg.fill("[data-cn-is]", "2020-03-01"); pg.dispatch_event("[data-cn-is]", "change"); pg.wait_for_timeout(300)
    ok("scaduto" in pg.inner_text("#cn-ov"), "scadenza passata segnata")
    ok(ev("Eventi.ultimi(5).some(e=>e.tipo==='cantiere.scadenza' && /Edil Rossi/.test(e.testo))"), "avviso sulla bacheca")
    pg.click("[data-cn-t=gio]"); pg.fill("[data-cn-f=gp]", "6"); pg.fill("[data-cn-f=gm]", "sereno"); pg.fill("[data-cn-f=gl]", "Getto del solaio"); pg.click("[data-cn-gio]"); pg.wait_for_timeout(300)
    ok("Getto del solaio" in pg.inner_text("#cn-ov") and "Rapporto salvato" in pg.inner_text("#cn-ov"), "rapporto salvato")
    pg.click("[data-cn-gprat]"); pg.wait_for_timeout(300)
    ok(ev("JSON.parse(localStorage.getItem('ass_appr')||'{}').p?.length") == 1 and len(ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti")) == 0, "il rapporto passa dalle approvazioni, non scrive da solo")
    pg.click("[data-cn-t=mag]"); pg.fill("[data-cn-f=mn]", "Cemento"); pg.fill("[data-cn-f=mu]", "sacchi"); pg.fill("[data-cn-f=mg]", "3"); pg.fill("[data-cn-f=mm]", "10"); pg.click("[data-cn-mat]"); pg.wait_for_timeout(200)
    ok("Copia la lista da ordinare" in pg.inner_text("#cn-ov"), "tasto della lista da ordinare")
    # v282: documenti d'accesso e rapporto di periodo
    a = ev("(()=>{const k=Cantiere.calcola; const x={nome:'Edil Rossi',acc:{0:true,1:true}}; const c={nome:'Via Roma'}; return {a:k.accesso(x),r:k.testoRichiesta(c,x),p:k.accesso({acc:Object.fromEntries(k.DOC_ACCESSO.map((_,i)=>[i,true]))}).pronta,r2:k.testoRichiesta(c,{nome:'Z',acc:Object.fromEntries(k.DOC_ACCESSO.map((_,i)=>[i,true]))})}})()")
    ok(a["a"]["ok"] == 2 and a["a"]["tot"] == 8 and not a["a"]["pronta"], f"conta i documenti d'accesso ({a['a']['ok']}/{a['a']['tot']})")
    ok("Edil Rossi" in a["r"] and "POS dell'impresa" in a["r"] and "Visura camerale" not in a["r"], "la richiesta elenca solo i documenti mancanti")
    ok(a["p"] is True and a["r2"] == "", "impresa completa: pronta e nessuna richiesta")
    pg.click("[data-cn-t=imp]"); pg.click("[data-cn-accs]"); pg.click("[data-cn-acc$=':0']"); pg.wait_for_timeout(200)
    ok("1/8" in pg.inner_text("#cn-ov"), "spuntare un documento aggiorna il conteggio")
    ok(ev("JSON.parse(localStorage.getItem('ass_cantieri'))[0].imp[0].acc['0']") is True, "spunta salvata")
    pg.click("[data-cn-t=gio]"); pg.set_input_files("[data-cn-rfoto]", FOTO); pg.wait_for_timeout(600)
    ok("1 foto" in pg.inner_text("#cn-ov"), "foto aggiunta al rapporto")
    with pg.expect_download() as dl: pg.click("[data-cn-rapporto]")
    h = open(dl.value.path(), encoding="utf-8").read()
    ok("Rapporto di cantiere: Via Roma" in h and "Getto del solaio" in h and "Edil Rossi srl" in h and "data:image/jpeg" in h, "rapporto con giornale, imprese e foto")
    ok(len(h) < 400000, f"foto ridotte (file di {len(h)//1024} kB)")
    pg.click("[data-cn-t=imp]"); pg.click("[data-cn-via^='imp:']"); pg.wait_for_timeout(150); ok(pg.is_visible(".pp-box"), "la cancellazione chiede conferma (finestra)"); pg.click(".pp-az [data-pp=no]")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else "KO: " + str(KO)); raise SystemExit(1 if KO else 0)
