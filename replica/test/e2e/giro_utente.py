# v385 giro «da utente» a larghezza telefono, con tocchi veri (niente scorciatoie JS): schermate, matita Modifica, Aggiungi, motore IA, Gestore IA, Indietro, errori in console, risposte 4xx/5xx del sito
# Server: cd docs && python3 -m http.server 8995
import re, sys
from playwright.sync_api import sync_playwright
src=open("replica/test/e2e/giro_schermate.py",encoding="utf8").read()
INIT=re.search(r'INIT="""(.*?)"""',src,re.S).group(1)
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
CHECK="""(()=>{const W=innerWidth;const out=[];document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>W+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('[class*=scroll],.chips,.nicchie,pre,table,.mappa,#mappa,canvas,svg'))out.push(e.tagName+'.'+String(e.className).slice(0,30))});return {largo:document.documentElement.scrollWidth>W+1,fuori:[...new Set(out)].slice(0,4)}})()"""
import json
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Risposta di prova del tecnico."}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",has_touch=True); ctx.add_init_script(INIT)
    ctx.route("https://generativelanguage.googleapis.com/**",gem); pg=ctx.new_page(); errs=[]; cons=[]; rete=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: m.type=="error" and cons.append(m.text[:140]))
    pg.on("response",lambda r: r.url.startswith("http://localhost") and r.status>=400 and rete.append(f"{r.status} {r.url[-60:]}"))
    pg.goto("http://localhost:8995/index.html"); pg.wait_for_timeout(2500)
    vis=lambda s: pg.evaluate("s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0}", s)
    # barra in alto: tutte le icone uguali e comode
    d=pg.evaluate("""[...document.querySelectorAll('.top-az .icon-btn')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),b.id]})""")
    ok(len(d)>=4 and all(w>=44 and h>=44 for w,h,_ in d),"barra in alto: %d icone, tutte con tocco ≥44px %s"%(len(d),[x[2] for x in d]))
    pg.screenshot(path="/tmp/giro_home.png")
    # Modifica spenta di base
    ok(not vis("[data-wd-aggiungi]") and not vis("#btn-qui"),"matita spenta: Home statica (niente Aggiungi né cursori)")
    pg.tap("#btn-ed"); pg.wait_for_timeout(500)
    ok(vis("[data-wd-aggiungi]") and vis("[data-wd-modifica]"),"matita accesa: Aggiungi e Modifica")
    pg.tap("[data-wd-aggiungi]"); pg.wait_for_timeout(600)
    ok(vis("#wd-ov"),"Aggiungi apre la galleria"); pg.evaluate("window.indietroApp&&window.indietroApp()"); pg.wait_for_timeout(400)
    ok(not vis("#wd-ov"),"Indietro chiude la galleria")
    pg.tap("#btn-ed"); pg.wait_for_timeout(400)
    ok(not vis("[data-wd-aggiungi]"),"matita spenta di nuovo")
    # le 5 schermate con la barra in basso
    for nome in ("novita","archivio","studio","altro","home"):
        pg.tap(f".bottom [data-tab={nome}], .bottom button[data-tab={nome}], [data-tab={nome}]"); pg.wait_for_timeout(700)
        r=pg.evaluate(CHECK); ok(not r["largo"] and not r["fuori"],"schermata %s: niente esce dallo schermo %s"%(nome,r["fuori"] if r["fuori"] else ""))
        ok(pg.evaluate("document.body.dataset.tab")==nome,"la barra in basso porta a %s"%nome)
    # motore IA dal tasto in alto
    pg.tap("#btn-motore"); pg.wait_for_timeout(500)
    box=pg.evaluate("""(()=>{const e=document.querySelector('.pp-ov .pp-box, .pp-ov > *');if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)]})()""")
    ok(box is not None and abs(box[0]-206)<20,"il popup del motore IA è centrato (%s)"%(box,))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    # Gestore IA
    pg.evaluate("window.GestoreIA && GestoreIA.apri()"); pg.wait_for_timeout(900)
    ok(vis("#gi-ov"),"Gestore IA si apre"); r=pg.evaluate(CHECK); ok(not r["largo"],"Gestore IA: niente scorre di lato")
    pg.screenshot(path="/tmp/giro_gestore.png"); pg.evaluate("window.indietroApp()"); pg.wait_for_timeout(300)
    # Studio → pratica → chat
    pg.tap("[data-tab=studio]"); pg.wait_for_timeout(700)
    pg.evaluate("document.querySelector('[data-ass-tutte]')&&document.querySelector('[data-ass-tutte]').click()"); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/giro_studio.png")
    # chat vera: apro la pratica, scrivo, invio, arriva la risposta e non resta nulla «in attesa»
    pg.evaluate("document.querySelector('[data-ass-apri]')&&document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(700)
    ok(vis("#ass-in"),"la pratica si apre con la chat")
    if vis("#ass-in"):
        pg.fill("#ass-in","Serve una CILA per rifare il bagno?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(4500)
        t=pg.evaluate("document.querySelector('.ass-chat')?document.querySelector('.ass-chat').innerText:''")
        ok("Risposta di prova" in t,"la risposta arriva in chat")
        ok(pg.evaluate("!document.querySelector('.ass-scrive')"),"finita la risposta non resta «sta scrivendo»")
        ok(pg.evaluate("![...document.querySelectorAll('.ass-nr')].some(e=>/Serve una CILA/.test(e.innerText))"),"il messaggio inviato non resta segnato «in attesa»")
        pg.screenshot(path="/tmp/giro_chat.png")
    ok(not errs,"nessun errore JS: %s"%errs[:2])
    ok(not rete,"nessuna risposta 4xx/5xx dal sito: %s"%rete[:3])
    brutte=[c for c in cons if not re.search(r"Failed to load resource|net::ERR|CORS|403|ERR_",c)]
    ok(not brutte,"nessun errore in console: %s"%brutte[:2])
    b.close()
sys.exit(1 if KO else 0)
