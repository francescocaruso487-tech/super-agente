# v266: Altro → Cantiere. Voci e SAL (importo del periodo, ritenuta, IVA, da pagare), costi e margine, magazzino sotto scorta, documenti di sicurezza.
# Server: cd docs && python3 -m http.server 8905
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
PR = [{"id":"p1","fig":"geometra","team":[],"titolo":"Villetta Rossi","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_pratiche',JSON.stringify(" + json.dumps(PR) + "));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", accept_downloads=True); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8905/"); pg.wait_for_timeout(1500)
    c = pg.evaluate("""(()=>{const k=Cantiere.calcola; const c={voci:[{imp:10000,perc:50},{imp:5000,perc:100}],sal:[{cum:2000}],iva:'10',rit:'0,5',spese:[{cat:'Materiali',imp:3000},{cat:'Noli',imp:500}],budget:'11000',mag:[{nome:'x',gi:3,min:5},{nome:'y',gi:9,min:5}],doc:[{nome:'DURC',scad:'2000-01-01'},{nome:'POS',scad:'2999-01-01'}]};
      return {tot:k.totaleContratto(c),cum:k.lordoCumulato(c),p:k.prossimoSal(c),co:k.costi(c),m:k.margine(c),ss:k.sottoScorta(c).length,dv:k.docVicini(c).length}})()""")
    ok(c["tot"] == 15000 and c["cum"] == 10000 and c["p"]["periodo"] == 8000, f"totali e periodo (contratto 15000, eseguito 10000, periodo 8000): {c['tot']} {c['cum']} {c['p']['periodo']}")
    ok(c["p"]["rit"] == 40 and c["p"]["iva"] == 800 and c["p"]["daPagare"] == 8760, f"ritenuta 0,5%=40, IVA 10%=800, da pagare 8760 ({c['p']})")
    ok(c["co"]["tot"] == 3500 and c["m"]["utile"] == 6500 and c["m"]["previsto"] == 4000, f"costi 3500, utile finora 6500, previsto 4000 ({c['m']})")
    ok(c["ss"] == 1 and c["dv"] == 1, "un materiale sotto scorta e un documento scaduto")
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.click("[data-cantiere]"); pg.wait_for_timeout(300)
    pg.fill("[data-cn-f=nome]", "Ristrutturazione Via Roma"); pg.select_option("[data-cn-f=pid]", "p1"); pg.click("[data-cn-nuovo]"); pg.wait_for_selector("[data-cn-t]")
    pg.fill("[data-cn-f=iva]", "10"); pg.dispatch_event("[data-cn-f=iva]", "change"); pg.wait_for_timeout(150)
    pg.fill("[data-cn-f=rit]", "0,5"); pg.dispatch_event("[data-cn-f=rit]", "change"); pg.wait_for_timeout(150)
    for d, i in [("Demolizioni", "10000"), ("Impianti", "5000")]:
        pg.fill("[data-cn-f=vd]", d); pg.fill("[data-cn-f=vi]", i); pg.click("[data-cn-voce]"); pg.wait_for_timeout(150)
    ok(pg.evaluate("document.querySelectorAll('#cn-ov [data-cn-p]').length") == 2, "due voci inserite")
    pg.fill("#cn-ov [data-cn-p] >> nth=0", "50"); pg.wait_for_timeout(100)
    t = pg.inner_text("#cn-ov"); ok("5000,00" in t and "da pagare" in t, "avanzamento 50% → lavori eseguiti 5000 (si aggiorna già mentre scrivo)")
    pg.click("[data-cn-sal]"); pg.wait_for_timeout(400)
    t = pg.inner_text("#cn-ov"); ok("SAL n. 1 emesso" in t and "SAL n. 1 del" in t, "SAL n. 1 emesso e in elenco")
    ok(pg.evaluate("JSON.parse(localStorage.getItem('ass_appr')||'{}').p?.some(x=>/SAL n\\. 1/.test(x.titolo))"), "proposta «Scrivi nella pratica» nella coda delle approvazioni")
    ok(pg.evaluate("Eventi.ultimi(5).some(e=>e.tipo==='cantiere.sal')"), "evento cantiere.sal sulla bacheca")
    ok(pg.evaluate("document.querySelector('[data-cn-sal]').disabled"), "senza avanzamento nuovo non si emette un secondo SAL")
    pg.click("[data-cn-t=costi]"); pg.fill("[data-cn-f=sd]", "Cemento"); pg.fill("[data-cn-f=si]", "1200"); pg.select_option("[data-cn-f=sc]", "Materiali"); pg.click("[data-cn-spesa]"); pg.wait_for_timeout(200)
    t = pg.inner_text("#cn-ov"); ok("Cemento" in t and "1200,00" in t and "utile finora" in t, "spesa registrata e margine")
    pg.click("[data-cn-t=mag]"); pg.fill("[data-cn-f=mn]", "Cemento"); pg.fill("[data-cn-f=mu]", "sacchi"); pg.fill("[data-cn-f=mg]", "10"); pg.fill("[data-cn-f=mm]", "5"); pg.click("[data-cn-mat]"); pg.wait_for_timeout(200)
    pg.fill("[data-cn-q]", "7"); pg.click("[data-cn-scarico]"); pg.wait_for_timeout(300)
    t = pg.inner_text("#cn-ov"); ok("sotto scorta" in t and "3 sacchi" in t, "scarico di 7: restano 3, avviso sotto scorta")
    pg.click("[data-cn-t=sic]"); pg.click("[data-cn-tipici]"); pg.wait_for_timeout(200)
    pg.evaluate("const i=document.querySelectorAll('#cn-ov input[type=date]')[0]; i.value='2000-01-01'; i.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(300)
    t = pg.inner_text("#cn-ov"); ok("scaduto" in t, "documento con scadenza passata segnalato")
    ok(pg.evaluate("Eventi.ultimi(10).some(e=>e.tipo==='cantiere.scadenza')"), "evento di scadenza sulla bacheca")
    pg.click("[data-cn-t=sal]")
    with pg.expect_download() as dl: pg.click("[data-cn-csv]")
    ok("Da pagare" in open(dl.value.path(), encoding="utf-8-sig").read(), "il SAL si scarica in CSV")
    # persistenza
    pg.reload(); pg.wait_for_timeout(1200); pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.click("[data-cantiere]"); pg.wait_for_timeout(300)
    ok("Ristrutturazione Via Roma" in pg.inner_text("#cn-ov"), "il cantiere resta dopo aver riaperto l'app")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
