# v361: regola «niente doppioni»: ciò che è già aggiunto sparisce dalle scelte, non si aggiunge due volte, i doppioni salvati si puliscono. Server su 8955: cd docs && python3 -m http.server 8955
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("""localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1');
      localStorage.setItem('sch_mie',JSON.stringify([{id:'s1',nome:'Doppia',blocchi:[{t:'riq',k:'polso'},{t:'riq',k:'polso'},{t:'riq',k:'bot'},{t:'riq',k:'bot'},{t:'kpi',k:'scadute'}]}]));
      localStorage.setItem('fun_pin',JSON.stringify(['fn:data-schede','fn:data-schede']));
      localStorage.setItem('home_sc',JSON.stringify(['chiedi','chiedi','mappa','mappa']));localStorage.setItem('aspetto',JSON.stringify({bord:['home','home','studio','studio'],boff:['novita','novita'],alOrd:['pratiche','pratiche'],alOff:['mappa','mappa']}));
      localStorage.setItem('home_w',JSON.stringify({ord:['polso','polso','giornata','giornata'],off:[]}));""")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8955/index.html"); pg.wait_for_timeout(2500)
    ok(pg.evaluate("Schermate.lista()[0].blocchi.length")==3,"le schermate salvate con doppioni vengono pulite: %d blocchi"%pg.evaluate("Schermate.lista()[0].blocchi.length"))
    ok(pg.evaluate("Funzioni.pin().length")==1,"le funzioni agganciate non si ripetono")
    ok(pg.evaluate("HOME.ordine(HOME.studio()).ord.filter(k=>k==='polso').length")==1,"i riquadri della Home non si ripetono")
    pg.evaluate("Schermate.apriEditor ? Schermate.apriEditor(Schermate.lista()[0]) : Schermate.apri(Schermate.lista()[0])"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.querySelectorAll('#sm-ov [data-sm-add=\"riq:polso\"]').length")==0,"«Il polso dello studio» è già nella schermata: non è più tra le scelte")
    ok(pg.evaluate("document.querySelectorAll('#sm-ov [data-sm-add=\"riq:giornata\"]').length")==1,"quello non ancora aggiunto resta tra le scelte")
    pg.evaluate("document.querySelector('#sm-ov [data-sm-add=\"riq:giornata\"]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#sm-ov [data-sm-add=\"riq:giornata\"]').length")==0,"dopo l'aggiunta sparisce dalle scelte")
    n=pg.evaluate("document.querySelectorAll('#sm-ov .sm-b').length"); pg.evaluate("document.querySelector('#sm-ov .sm-bl .sm-b button[data-sm-del],#sm-ov .sm-bl .sm-b button:last-child').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#sm-ov [data-sm-add]').length")>0,"se lo togli torna disponibile")
    pg.evaluate("document.querySelector('#sm-ov [data-sm-ann]').click()"); pg.wait_for_timeout(300)
    # galleria della Home
    pg.evaluate("localStorage.removeItem('home_w')"); pg.evaluate("window.vaiTab('home')"); pg.reload(); pg.wait_for_timeout(2000)
    pg.click("[data-wd-aggiungi]"); pg.wait_for_timeout(500)
    ok(pg.evaluate("[...document.querySelectorAll('#wd-ov .wd-card')].every((c,i,a)=>a.findIndex(x=>x.dataset.wdK===c.dataset.wdK)===i)"),"nella galleria nessun riquadro compare due volte")
    ok(pg.evaluate("[...document.querySelectorAll('#wd-ov [data-wd-agg]')].every(b=>!document.querySelector('#home-box [data-hm-w=\"'+b.dataset.wdAgg+'\"]'))"),"in «Da aggiungere» c'è solo ciò che non è già nella Home")
    a=pg.evaluate("Aspetto.leggi()")
    ok(all(len(set(a[k]))==len(a[k]) for k in ["bord","boff","alOrd","alOff"]),"barra in basso e aree di Altro: nessun doppione nelle liste salvate")
    pg.evaluate("window.vaiTab('home')"); pg.evaluate("localStorage.removeItem('home_w')"); pg.evaluate("HOME.disegna()"); pg.wait_for_timeout(300)
    n=pg.evaluate("[...document.querySelectorAll('#home-box [data-hm-sc]')].map(e=>e.dataset.hmSc)"); ok(len(n)==len(set(n)),"scorciatoie della Home senza doppioni: %s"%n)
    ok(pg.evaluate("[...document.querySelectorAll('[data-hm-prof]')].map(e=>e.dataset.hmProf).length")==len(set(pg.evaluate("[...document.querySelectorAll('[data-hm-prof]')].map(e=>e.dataset.hmProf)"))),"profili senza doppioni")
    ok(not errs,"nessun errore: %s"%errs[:2]); b.close()
raise SystemExit(1 if ko else 0)
