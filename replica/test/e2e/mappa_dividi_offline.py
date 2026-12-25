# v461: catasto senza internet (zona salvata, particelle disegnate e toccate senza rete, servizio fermo) e «Dividi la particella» (superfici esatte, stacca m², schema). Server: cd docs && python3 -m http.server 8961
import os
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001000500010d0a2db40000000049454e44ae426082")
FOTO = os.environ.get("FOTO")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or "/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", accept_downloads=True); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); S = {"wms": "ok"}
    def esterni(r):
        u = r.request.url
        if "localhost" in u: return r.continue_()
        if "ows01.php" in u: return r.fulfill(status=200, content_type="image/png", body=PNG) if S["wms"] == "ok" else r.fulfill(status=503, body="")
        if "World_Imagery" in u or "tile" in u: return r.fulfill(status=200, content_type="image/png", body=PNG, headers={"access-control-allow-origin": "*"})
        return r.abort()
    ctx.route("**/*", esterni)
    pg.goto("http://localhost:8961/index.html"); pg.wait_for_timeout(2000)
    ev = pg.evaluate
    ev("()=>{window.__fald=[]; return Mappa.apri({gps:false, faldone: async (o,n)=>{window.__fald.push([n,o.blob.size,o.blob])}})}"); pg.wait_for_selector("#mp-map canvas", timeout=15000)
    # una particella vera di Marcianise, grande quanto basta
    P = ev("""async()=>{const ix=await Mappa._indice('E932'); const L=ix.P.filter(p=>!/[A-Z]/.test(p.num)&&p.pts.length>=4&&p.pts.length<=8&&ix.P.filter(q=>q.fo===p.fo&&q.num===p.num).length===1&&(p.b[2]-p.b[0])>0.0004&&(p.b[2]-p.b[0])<0.0007&&(p.b[3]-p.b[1])>0.0004&&(p.b[3]-p.b[1])<0.0008);
      for (const p of L){const g=MappaStrati.G.poligono(p.pts).getInteriorPoint().getCoordinates(), c=MappaStrati.G.a(g); return {num:p.num,la:c[0],lo:c[1],pts:p.pts}}}""")
    ok(bool(P), f"particella di prova {P and P['num']}")
    ev("([a,b])=>MappaStrati.G.vai(a,b,18)", [P["la"], P["lo"]]); pg.wait_for_timeout(900)
    ok(ev("Mappa._catTel()") == 0 and ev("Mappa._vista().wms"), "con la rete: il catasto è quello del servizio, niente doppioni")
    # ---- dividi
    ev("([a,b])=>Mappa._tocco(a,b)", [P["la"], P["lo"]]); pg.wait_for_selector("[data-mp=dividi]"); pg.wait_for_timeout(300)
    area = ev("Mappa._ultimo().area"); pg.click("[data-mp=dividi]"); pg.wait_for_selector("#md-ris b")
    st = lambda: ev("MappaDividi._stato()")
    s = st(); ok(abs(s["A"] + s["B"] - area) < 0.5 and abs(s["A"] - s["B"]) < 0.5, f"parte metà e metà e la somma torna ({s['A']:.1f} + {s['B']:.1f} = {area:.1f})")
    pg.fill("[data-mdv-m2]", "500"); pg.click("[data-mdv=stacca]"); s = st(); ok(abs(s["A"] - 500) < 0.5 and abs(s["A"] + s["B"] - area) < 0.5, f"stacca 500 m²: A = {s['A']:.2f}")
    if FOTO: pg.wait_for_timeout(500); pg.screenshot(path=FOTO + "/dividi.png")
    pg.fill("[data-mdv-m2]", "99999999"); pg.click("[data-mdv=stacca]"); ok(abs(st()["A"] - 500) < 0.5 and "tra 1 e" in pg.inner_text("#mp-msg"), "un numero impossibile non cambia niente e lo dice")
    pg.click("[data-mdv=scambia]"); s = st(); ok(abs(s["B"] - 500) < 0.5, "scambia A e B")
    pg.click("[data-mdv=scambia]"); pg.click("[data-mdv=piu]"); s2 = st(); ok(s2["A"] > 500.5, f"+ 1 m allarga A ({s2['A']:.0f})"); pg.click("[data-mdv=meno]"); ok(abs(st()["A"] - 500) < 0.6, "− 1 m torna indietro")
    pg.click("[data-mdv=dx]"); s = st(); ok(abs(s["A"] + s["B"] - area) < 0.5, "girando la linea la somma resta esatta"); pg.click("[data-mdv=gira]")
    pg.fill("[data-mdv-vis]", "1.000"); s = st(); ok(abs(s["A"] + s["B"] - 1000) < 0.5 and "1000 m² della visura" in pg.inner_text("#md-diff").replace(".", ""), "con la superficie in visura le parti si rapportano a quella")
    pg.fill("[data-mdv-m2]", "250,5"); pg.click("[data-mdv=stacca]"); ok(abs(st()["A"] - 250.5) < 0.1, "stacca anche con la visura e con la virgola"); pg.fill("[data-mdv-vis]", "")
    # due tocchi: la linea si aggancia a due spigoli opposti
    q = P["pts"]; i2 = len(q) // 2
    for k in (0, i2): ev("([a,b])=>MappaDividi.punto(a,b)", q[k])
    s = st(); ok(abs(s["A"] + s["B"] - area) < 0.5, f"due tocchi sulla mappa mettono la linea ({s['A']:.0f} + {s['B']:.0f})")
    ev("([a,b])=>MappaDividi.punto(a+0.01,b)", q[0]); ev("([a,b])=>MappaDividi.punto(a+0.01,b+0.001)", q[0]); ok(st() is not None and "non attraversa" in pg.inner_text("#mp-msg"), "una linea fuori dalla particella viene rifiutata")
    # un tocco vero sul canvas va alla linea, non apre un'altra scheda
    bb = pg.locator("#mp-map").bounding_box(); pg.mouse.click(bb["x"] + 150, bb["y"] + 200); pg.wait_for_timeout(500); ok(ev("MappaDividi.attivo()") and pg.locator("#md-ris").count() == 1, "il tocco sulla mappa mette un punto e resta in «Dividi»")
    pg.click("[data-mdv=faldone]"); pg.wait_for_function("window.__fald.length===1"); f = ev("window.__fald[0]"); ok(f[1] > 5000 and "Ipotesi di divisione" in f[0], f"schema nel Faldone ({f[0]}, {f[1]} byte)")
    if FOTO:
        import base64; d = ev("async()=>{const r=new FileReader();return await new Promise(o=>{r.onload=()=>o(r.result.split(',')[1]);r.readAsDataURL(window.__fald[0][2])})}"); open(FOTO + "/schema.png", "wb").write(base64.b64decode(d))
    n = ev("JSON.parse(localStorage.getItem('mappa_disegni')||'[]').length"); pg.click("[data-mdv=disegni]"); pg.wait_for_timeout(200); ok(ev("JSON.parse(localStorage.getItem('mappa_disegni')||'[]').length") >= n + 2, "le due parti nei disegni")
    pg.click("[data-mdv=fine]"); pg.wait_for_timeout(300); ok(not ev("MappaDividi.attivo()") and pg.locator("[data-mp=dividi]").count() == 1, "«Fine» torna alla scheda della particella")
    pg.click("[data-mp=dividi]"); ev("Mappa.indietro()"); ok(not ev("MappaDividi.attivo()") and ev("Mappa.aperta"), "Indietro chiude «Dividi», non la mappa")
    ev("Mappa.dividi()"); ok(not ev("MappaDividi.attivo()"), "senza particella scelta non parte")
    # avviso quando dentro la particella ce n'è un'altra (la superficie comprende anche quella), e solo allora
    ok("dentro questa particella" not in pg.inner_text("#mp-info") , "nessun avviso su una particella intera")
    g = ev("""async()=>{const ix=Mappa._idx.E932,G=MappaStrati.G,D=(b,a)=>a[0]>b[0]&&a[1]>b[1]&&a[2]<b[2]&&a[3]<b[3]; const gr=ix.P.filter(p=>!/[A-Z]/.test(p.num)&&p.b[2]-p.b[0]>0.0006); for(const q of gr){const pol=G.poligono(q.pts); for(const p of ix.P){ if(p===q||p.fo!==q.fo||!D(q.b,p.b)) continue; const c=G.poligono(p.pts).getInteriorPoint().getCoordinates(); if(pol.intersectsCoordinate(c)){ const cq=pol.getInteriorPoint().getCoordinates(), a=G.a(cq); await Mappa._tocco(a[0],a[1]); if(Mappa._ultimo()&&Mappa._ultimo().part===q.num){Mappa.dividi(); return [q.num,p.num,document.querySelector('#mp-info').innerText.includes('dentro questa particella')]} } }} return null}""")
    ok(bool(g) and g[2], f"avviso se dentro ce n'è un'altra {g}"); ev("Mappa.indietro()")
    # particella rientrante (a C): la somma resta esatta e la linea passa due volte
    r = ev("""()=>{const o=41,l=14,k=0.0001;const pts=[[0,0],[0,10],[3,10],[3,3],[7,3],[7,10],[10,10],[10,0]].map(([a,b])=>[o+a*k,l+b*k]);
      const G=MappaStrati.G; MappaDividi.avvia({P:[{pts}],part:'1',foglio:1,comune:'X'},{G,pannello:(h)=>{const e=document.querySelector('#mp-info');e.hidden=false;e.innerHTML=h},msg:()=>{},risoluzione:()=>0.0001,torna:()=>{}});
      MappaDividi.punto(o-1*k,l+6*k); MappaDividi.punto(o+11*k,l+6*k); const s=MappaDividi._stato(); MappaDividi.chiudi(); return s}""")
    ok(r["tratti"] == 2 and abs(min(r["A"], r["B"]) / r["tot"] - 24 / 72) < 0.001, f"particella a C: due tratti e superfici giuste ({min(r['A'], r['B']) / r['tot']:.4f})")
    ev("Mappa._map() && Mappa.indietro()")
    # ---- servizio del catasto fermo ma rete presente
    if not ev("Mappa.aperta"): ev("Mappa.apri({gps:false})"); pg.wait_for_timeout(800)
    S["wms"] = "ko"; ev("([a,b])=>MappaStrati.G.vai(a+0.0007,b,18)", [P["la"], P["lo"]]); pg.wait_for_function("Mappa._catTel()>5", timeout=8000)
    ok("Servizio del catasto fermo" in pg.inner_text("#mp-avviso") and not ev("Mappa._vista().wms"), f"servizio fermo: {ev('Mappa._catTel()')} particelle dai dati dell'app")
    S["wms"] = "ok"
    ev("([a,b])=>MappaStrati.G.vai(a,b,18)", [P["la"], P["lo"]]); pg.wait_for_timeout(400); ok(ev("Mappa._catTel()") > 5, "mentre il servizio è fermo muovendo la mappa le particelle restano")
    ev("window.dispatchEvent(new Event('online'))"); pg.wait_for_timeout(1500); ok(ev("Mappa._catTel()") == 0 and ev("Mappa._vista().wms") and "Carico" not in pg.inner_text("#mp-avviso"), "servizio tornato: torna la sua immagine e l'avviso «Carico…» sparisce")
    # ---- salva la zona e stacca la rete
    ev("([a,b])=>MappaStrati.G.vai(a,b,18)", [P["la"], P["lo"]]); pg.wait_for_timeout(500)
    ev("document.querySelector('#mappa-sheet [data-mp=offline]').click()"); pg.wait_for_function("/Salvate/.test(document.querySelector('#mp-msg').textContent)", timeout=30000)
    ok("Marcianise" in pg.inner_text("#mp-msg") and "E932" in ev("Object.keys(CatastoTel.elenco())"), "«Zona senza internet» salva anche il catasto: " + pg.inner_text("#mp-msg")[:140])
    z = ev("JSON.parse(localStorage.getItem('mappa_off_zone'))"); ok("E932" in z[-1]["com"], "la zona ricorda i suoi Comuni")
    ctx.set_offline(True); ev("()=>{for(const k in Mappa._idx) delete Mappa._idx[k]}") # come dopo aver riaperto l'app
    ev("([a,b])=>MappaStrati.G.vai(a+0.0002,b,18)", [P["la"], P["lo"]]); pg.wait_for_function("Mappa._catTel()>5", timeout=10000)
    ok("Senza internet: particelle del" in pg.inner_text("#mp-avviso"), "senza rete: " + pg.inner_text("#mp-avviso"))
    if FOTO: pg.wait_for_timeout(500); pg.screenshot(path=FOTO + "/offline.png")
    ev("([a,b])=>Mappa._tocco(a,b)", [P["la"], P["lo"]]); pg.wait_for_timeout(1200); t = pg.inner_text("#mp-info"); ok("particella " + P["num"] in t and "servono internet" in t, "senza rete il tocco riconosce la particella")
    pg.click("[data-mp=dividi]"); ok(st() and st()["A"] > 0, "e si può anche dividere"); ev("Mappa.indietro()")
    ev("MappaStrati.G.vai(40.0,15.0,18)"); pg.wait_for_timeout(700); ok(ev("Mappa._catTel()") == 0 and "non è salvato" in pg.inner_text("#mp-avviso"), "dove non è salvato lo dice")
    ctx.set_offline(False); ev("([a,b])=>MappaStrati.G.vai(a,b,18)", [P["la"], P["lo"]]); pg.wait_for_timeout(1200); ok(ev("Mappa._catTel()") == 0 and ev("Mappa._vista().wms"), "torna la rete: torna il catasto del servizio")
    # ---- elenco delle zone, zone vecchie, togli
    ev("MappeOffline.apri()"); pg.wait_for_timeout(400); ok("catasto di Marcianise" in pg.inner_text("#off-ov"), "«Mappe senza internet» dice quale catasto c'è"); ev("MappeOffline.chiudi()")
    ev("async()=>{const Z=JSON.parse(localStorage.getItem('mappa_off_zone'));Z.forEach(z=>delete z.com);localStorage.setItem('mappa_off_zone',JSON.stringify(Z));localStorage.removeItem('mappa_cat_tel');await caches.delete('catasto-telefono');await CatastoTel.completa()}")
    ok("E932" in ev("JSON.parse(localStorage.getItem('mappa_off_zone'))[0].com") and ev("CatastoTel.leggi('E932').then(d=>!!d)"), "le zone salvate prima si completano da sole")
    # rete debole: i confini dei Comuni non si leggono, la zona non perde e non finge di essere completa
    pg2 = ctx.new_page(); ctx.route("**/confini_campania.json", lambda r: r.fulfill(status=200, content_type="application/json", body="{}")); pg2.goto("http://localhost:8961/index.html"); pg2.wait_for_function("window.CatastoTel")
    r2 = pg2.evaluate("""async()=>{const K='mappa_off_zone',V=localStorage.getItem(K),Z=JSON.parse(V);const box=Z[0].box;localStorage.setItem(K,JSON.stringify([{id:'t',box}]));await CatastoTel.completa();const t=JSON.parse(localStorage.getItem(K))[0];const s=await CatastoTel.salvaZona(box);localStorage.setItem(K,V);return [t.com===undefined,s.errore,await CatastoTel.comuniIn(box)]}""")
    ok(r2 == [True, True, None], f"rete debole: la zona resta da completare e lo dice {r2}"); ctx.unroute("**/confini_campania.json"); pg2.close()
    ev("Mappa.zoneOffline.togli(JSON.parse(localStorage.getItem('mappa_off_zone'))[0].id)"); pg.wait_for_timeout(300); ok(ev("Object.keys(CatastoTel.elenco()).length") == 0 and ev("CatastoTel.leggi('E932')") is None, "tolta la zona si libera anche il suo catasto")
    ok(not errs, f"nessun errore {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}")
raise SystemExit(1 if KO else 0)
