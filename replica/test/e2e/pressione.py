# v345: menu a pressione lunga + «Personalizza qui» con anteprima, Applica/Annulla/Ripristina, regole per elemento
# uso: server su 8939: cd docs && python3 -m http.server 8939
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",has_touch=True); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8939/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("""void (()=>{const d=document.createElement('div');d.id='prv';d.style.cssText='position:fixed;top:120px;left:20px;z-index:50;background:#fff';d.innerHTML='<article class="card" id="cd"><h3>Titolo prova</h3><a href="https://esempio.it/x">leggi</a><button id="el1">Elimina</button></article><button id="bt">Pulsante</button>';document.body.appendChild(d)})()""")
    box=pg.evaluate("(()=>{const r=document.querySelector('#bt').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    def lungo(x,y,ms=800):
        pg.mouse.move(x,y); pg.mouse.down(); pg.wait_for_timeout(ms); pg.mouse.up()
    lungo(*box); pg.wait_for_timeout(200)
    ok(pg.query_selector("#lp-menu") is not None,"la pressione lunga apre il menu")
    ok("Personalizza questo elemento" in pg.inner_text("#lp-menu") and "Personalizza questa schermata" in pg.inner_text("#lp-menu"),"il menu offre «Personalizza» per elemento e per schermata")
    pg.evaluate("document.querySelector('[data-lp-pers]').click()"); pg.wait_for_timeout(100)
    pg.evaluate("document.querySelector('[data-lp-z=\"1.3\"]').click()"); pg.wait_for_timeout(100)
    ok(pg.evaluate("document.querySelector('#bt').style.zoom")=="1.3","dimensione dell'elemento applicata subito")
    ok(pg.evaluate("Object.keys(Pressione.reg()).length")==1,"la regola è salvata")
    pg.evaluate("document.querySelector('[data-lp-off]').click()"); pg.wait_for_timeout(100)
    ok(pg.evaluate("getComputedStyle(document.querySelector('#bt')).display")=="none","nascondi funziona")
    pg.evaluate("Pressione.ripristinaTutte()"); ok(pg.evaluate("getComputedStyle(document.querySelector('#bt')).display")!="none" and pg.evaluate("Object.keys(Pressione.reg()).length")==0,"ripristina tutte rimette l'elemento")
    # scorrimento: movimento annulla
    pg.mouse.move(*box); pg.mouse.down(); pg.mouse.move(box[0],box[1]+60,steps=4); pg.wait_for_timeout(800); pg.mouse.up()
    ok(pg.query_selector("#lp-menu") is None,"se il dito si muove (scorrimento) il menu non compare")
    # tocco breve: niente menu
    pg.mouse.click(*box); pg.wait_for_timeout(700); ok(pg.query_selector("#lp-menu") is None,"un tocco breve non apre il menu")
    # azioni esistenti sulla card
    c=pg.evaluate("(()=>{const r=document.querySelector('#cd h3').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    lungo(*c); pg.wait_for_timeout(200); t=pg.inner_text("#lp-menu") if pg.query_selector("#lp-menu") else ""
    ok("Apri il link" in t and "Copia il link" in t and "Elimina" in t,"sulla card: link e azioni già presenti dell'elemento: "+t[:80].replace("\n"," | "))
    pg.keyboard.press("Escape")
    # Personalizza qui
    pg.evaluate("Pressione.apriQui()"); pg.wait_for_timeout(200)
    ok(pg.query_selector("#qui-ov") is not None,"si apre il pannello Personalizza qui")
    a0=pg.evaluate("localStorage.getItem('aspetto')")
    pg.evaluate("""void (()=>{const r=document.querySelector('[data-qui-ts]');r.value=1.3;r.dispatchEvent(new Event('input',{bubbles:true}))})()""")
    pg.evaluate("document.querySelector('[data-qui-h=\"145\"]').click()"); pg.wait_for_timeout(200)
    ok("145" in (pg.evaluate("localStorage.getItem('aspetto')") or ""),"l'anteprima è dal vivo (le modifiche si applicano subito)")
    pg.evaluate("document.querySelector('[data-qui-ann]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("localStorage.getItem('aspetto')")==a0 and pg.query_selector("#qui-ov") is None,"Annulla torna com'era")
    pg.evaluate("Pressione.apriQui()"); pg.evaluate("document.querySelector('[data-qui-h=\"145\"]').click()"); pg.evaluate("document.querySelector('[data-qui-ok]').click()"); pg.wait_for_timeout(200)
    ok("145" in (pg.evaluate("localStorage.getItem('aspetto')") or ""),"Applica tiene le modifiche")
    pg.evaluate("Pressione.apriQui()"); pg.evaluate("document.querySelector('[data-qui-rip]').click()"); pg.evaluate("document.querySelector('[data-qui-ok]').click()"); pg.wait_for_timeout(200)
    ok("145" not in (pg.evaluate("localStorage.getItem('aspetto')") or ""),"Ripristina toglie le scelte della schermata")
    # v349: descrivi il tuo stile
    P=pg.evaluate("Pressione._stileDaParole('voglio tutto scuro, grande e verde')")
    ok(P and P.get("amoled") is True and P.get("ts")==1.25 and P.get("col")==145,"«scuro, grande, verde» diventa impostazioni: "+str(P))
    ok(pg.evaluate("Pressione._stileDaParole('xyz abc')") is None,"parole sconosciute: nessuna impostazione")
    V=pg.evaluate("Pressione._validaStile({ts:9,col:999,fnt:'comic',amoled:'si',r:0.1})")
    ok(V=={"ts":1.4,"col":360,"r":0.4},"i valori dell'IA vengono limitati e filtrati: "+str(V))
    pg.evaluate("Pressione.apriQui()"); pg.fill("#qui-desc","scuro e verde"); pg.evaluate("document.querySelector('[data-qui-desc]').click()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("Aspetto.leggi().amoled")==True,"lo stile descritto si applica dal vivo")
    pg.evaluate("document.querySelector('[data-qui-ann]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("Aspetto.leggi().amoled")==False,"Annulla lo toglie")
    # spegnere
    pg.evaluate("""void (()=>{const a=Aspetto.leggi();a.lp=false;Aspetto.salva(a)})()"""); lungo(*box); pg.wait_for_timeout(200)
    ok(pg.query_selector("#lp-menu") is None,"con l'opzione spenta non compare")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
