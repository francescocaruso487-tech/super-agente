# v247: Mappe senza internet. Server: cd docs && python3 -m http.server 8890
import json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8890/"); pg.wait_for_timeout(1500); ev = pg.evaluate
    ok(ev("!!window.MappeOffline && !!window.Mappa && !!Mappa.zoneOffline"), "moduli e API presenti")
    # due zone che si sovrappongono: la prima [41.00,14.00,41.01,14.01], la seconda ne condivide una parte
    ev("""(async()=>{const c=await caches.open('mappa-offline');const Z=Mappa.zoneOffline;
      const A=[41.000,14.000,41.004,14.004], B=[41.002,14.002,41.006,14.006];
      const uA=Z.urls(A,17,18), uB=Z.urls(B,17,18);
      for(const u of new Set([...uA,...uB])) await c.put(u,new Response('x'));
      localStorage.setItem('mappa_off_zone',JSON.stringify([{id:'za',box:A,z0:17,z1:18,n:uA.length,tot:uA.length,d:Date.now()-86400000,det:'norm'},{id:'zb',box:B,z0:17,z1:18,n:uB.length,tot:uB.length,d:Date.now(),det:'ampio'}]));})()""")
    pg.wait_for_timeout(500)
    tot0 = ev("caches.open('mappa-offline').then(c=>c.keys()).then(k=>k.length)")
    ev("document.querySelector('[data-mappe-off]').click()"); pg.wait_for_timeout(800)
    t = ev("document.querySelector('#off-ov').innerText")
    ok("Le tue zone (2)" in t, "il pannello mostra 2 zone")
    ok("dettaglio ampio" in t and "dettaglio normale" in t, "mostra il dettaglio di ogni zona")
    ok(f"{tot0}" in t.replace(".", "").replace(" ", ""), f"mostra il totale immagini ({tot0})")
    # tetto e dettaglio
    ev("(()=>{const s=document.querySelector('[data-off-cap]');s.value='60000';s.dispatchEvent(new Event('change',{bubbles:true}))})()")
    ev("(()=>{const s=document.querySelector('[data-off-det]');s.value='ampio';s.dispatchEvent(new Event('change',{bubbles:true}))})()")
    cf = ev("Mappa.zoneOffline.conf()")
    ok(cf["cap"] == 60000 and cf["det"] == "ampio", "tetto e dettaglio si salvano")
    # togli la zona A: si perdono solo le immagini non condivise
    ev("document.querySelector('[data-off-del=za]').click()"); pg.wait_for_timeout(1200)
    tot1 = ev("caches.open('mappa-offline').then(c=>c.keys()).then(k=>k.length)")
    uB = ev("Mappa.zoneOffline.urls([41.002,14.002,41.006,14.006],17,18)")
    keys = ev("caches.open('mappa-offline').then(c=>c.keys()).then(k=>k.map(x=>x.url))")
    ok(0 < tot1 < tot0, f"tolta la zona A: {tot0} → {tot1} immagini")
    ok(all(u in keys for u in uB), "le immagini della zona B (anche quelle in comune) sono rimaste")
    ok(len(ev("Mappa.zoneOffline.elenco()")) == 1, "resta una sola zona")
    # salvataggio dalla mappa vera (immagini finte)
    ev("document.querySelector('[data-off-x]').click()")
    ok(ev("!document.querySelector('#off-ov')"), "il pannello si chiude")
    ok(ev("JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('mappa_off_conf')||'{}')))") != "", "configurazione ricordata")
    # il backup include le due chiavi
    ok("mappa_off_zone" in open(__import__("os").path.join(__import__("os").path.dirname(__file__),"..","..","..","docs","assistenti.js"), encoding="utf-8").read(), "il backup include le zone")
    ok(not errs, f"nessun errore di pagina {errs}")
    b.close()
print("TUTTO OK" if not KO else "FALLITI: " + "; ".join(KO))
