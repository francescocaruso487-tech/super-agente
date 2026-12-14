# v350: (1) rinomina di un elemento (tasto profilo Home) resta ovunque e al riavvio; (2) «Sì, chiudi» e secondo Indietro chiudono davvero nel guscio
# uso: server su 8943: cd docs && python3 -m http.server 8943
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8943/index.html"); pg.wait_for_timeout(2000)
    testo=lambda:pg.evaluate("document.querySelector('[data-hm-prof=risparmio]').textContent.trim()")
    ok("Risparmio" in testo(),"all'inizio il tasto si chiama Risparmio: "+testo())
    k=pg.evaluate("Pressione.chiave(document.querySelector('[data-hm-prof=risparmio]'))")
    ok(k=='button[data-hm-prof="risparmio"]',"la chiave dell'elemento è stabile (non dipende dalla posizione): "+str(k))
    pg.evaluate("k=>Pressione.imposta(k,{nome:'Casa'})",k); pg.wait_for_timeout(200)
    ok("Casa" in testo(),"rinominato subito: "+testo())
    # il lampo: subito dopo un ridisegno non deve comparire il nome vecchio
    vecchio=pg.evaluate("""(()=>{let v=0;const o=new MutationObserver(()=>{const e=document.querySelector('[data-hm-prof=risparmio]');if(e&&/Risparmio/.test(e.textContent))v++});o.observe(document.getElementById('home-box'),{childList:true,subtree:true});aggiornaHome();aggiornaHome();return new Promise(r=>setTimeout(()=>{o.disconnect();r(v)},300))})()""")
    ok(vecchio==0,"ai ridisegni il nome vecchio non ricompare nemmeno per un attimo (%s)"%vecchio)
    for pr in ["cantiere","lavoro","focus"]:
        pg.click("[data-hm-prof=%s]"%pr); pg.wait_for_timeout(250)
        ok("Casa" in testo(),"cambiando profilo (%s) resta «Casa»"%pr)
    pg.evaluate("vaiTab('studio')"); pg.wait_for_timeout(300); pg.evaluate("vaiTab('home')"); pg.wait_for_timeout(300)
    ok("Casa" in testo(),"anche cambiando schermata")
    pg.reload(); pg.wait_for_timeout(2000); ok("Casa" in testo(),"e dopo aver riaperto l'app")
    pg.evaluate("k=>Pressione.ripristina(k)",k); pg.wait_for_timeout(200); ok("Risparmio" in testo(),"«Ripristina» rimette il nome originale")
    # uscita
    pg.evaluate("""void (()=>{window.__x=0;window.NativoApk={nativo:true,disponibile:n=>n==='App',plugin:()=>({exitApp:()=>{window.__x++}})}})()""")
    pg.evaluate("window.indietroApp()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.getElementById('uscita').classList.contains('on')"),"all'Indietro dalla Home compare «Vuoi chiudere l'app?»")
    pg.evaluate("document.querySelector('[data-uscita=si]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("window.__x")==1,"«Sì, chiudi» chiude davvero l'app (exitApp chiamato)")
    pg.reload(); pg.wait_for_timeout(1800)
    pg.evaluate("""void (()=>{window.__x=0;window.NativoApk={nativo:true,disponibile:n=>n==='App',plugin:()=>({exitApp:()=>{window.__x++}})}})()""")
    pg.evaluate("window.indietroApp()"); pg.wait_for_timeout(200)
    pg.evaluate("void (()=>{history.replaceState({},'');window.dispatchEvent(new PopStateEvent('popstate',{state:null}))})()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("window.__x")==1,"un secondo Indietro con il popup aperto chiude l'app")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
