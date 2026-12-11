# v252: Confronto in tabella. Server: cd docs && python3 -m http.server 8895
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8895/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("document.querySelector('[data-confronto]').click()"); pg.wait_for_timeout(300)
    def v(j,i,x): ev(f"(()=>{{const e=document.querySelector('[data-cf-v=\"{j}.{i}\"]');e.value={x!r};e.dispatchEvent(new Event('input',{{bubbles:true}}))}})()")
    v(0,0,"12.500"); v(0,1,"11.800"); v(1,0,"30"); v(1,1,"45"); v(2,0,"24"); v(2,1,"12")
    ok("Offerta A" in ev("document.querySelector('#cf-sum').textContent") and "2 voci su 3" in ev("document.querySelector('#cf-sum').textContent"),"A in vantaggio 2 voci su 3 (B vince solo sul prezzo): "+ev("document.querySelector('#cf-sum').textContent"))
    ok("34" in ev("getComputedStyle(document.querySelector('[data-cf-td=\"0.1\"]')).backgroundColor") or ev("document.querySelector('[data-cf-td=\"0.1\"]').style.background")!="","il prezzo più basso è evidenziato")
    ev("document.querySelector('[data-cf-dir=\"0\"]').value='max'; document.querySelector('[data-cf-dir=\"0\"]').dispatchEvent(new Event('change',{bubbles:true}))")
    ok("Offerta A (3 voci su 3)" in ev("document.querySelector('#cf-sum').textContent"),"cambiando il criterio (prezzo più alto) cambia il risultato")
    ev("document.querySelector('[data-cf-addc]').click()"); ok(ev("Confronto._stato().cols.length")==3,"si aggiunge una opzione")
    ev("document.querySelector('[data-cf-mod=auto]').click()"); ok("Prezzo" in ev("Confronto._stato().rows[0].k"),"modello auto")
    with pg.expect_download() as d: ev("document.querySelector('[data-cf-scarica]').click()")
    ok("CONFRONTO" in open(d.value.path(),encoding="utf-8").read(),"scarico")
    pg.reload(); pg.wait_for_timeout(1200); ok("Prezzo" in ev("Confronto._stato().rows[0].k"),"il confronto resta dopo la ricarica")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
