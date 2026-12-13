# v370: menu a pressione e popup CENTRATI, intestazione evidente, nessun lampo di colore (transizioni solo di movimento). Server su 8967: cd docs && python3 -m http.server 8967
import json
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8967/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate
    ev("Pressione.apri(document.querySelector('#home-box [data-hm-prof=lavoro]'))"); pg.wait_for_timeout(400)
    r=ev("(()=>{const r=document.querySelector('#lp-menu').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]})()")
    ok(abs((r[0]+r[1])/2-206)<=2,"il menu è centrato in orizzontale (%s)"%[round(x) for x in r])
    ok(r[2]>=20 and r[3]<=915-20,"…e dentro lo schermo")
    ok(ev("!!document.querySelector('#lp-menu .lp-hd .lp-ht small') && /Ufficio/.test(document.querySelector('#lp-menu .lp-hd b').innerText)"),"intestazione «Stai modificando · Ufficio»")
    ok(ev("document.querySelectorAll('#lp-menu .lp-b').length")>=3 and ev("getComputedStyle(document.querySelector('#lp-menu .lp-b')).borderTopWidth")!="0px","le azioni hanno il riquadro")
    pg.screenshot(path="/tmp/menu.png")
    ev("document.querySelector('[data-lp-pers]').click()"); pg.wait_for_timeout(400)
    r=ev("(()=>{const r=document.querySelector('#lp-menu').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]})()")
    ok(abs((r[0]+r[1])/2-206)<=2 and 100<r[2]<500,"il sottomenu «Personalizza» è centrato (%s)"%[round(x) for x in r])
    pg.screenshot(path="/tmp/menu2.png")
    ev("Pressione.chiudi()")
    ev("void Popup.conferma({titolo:'Prova',testo:'x'})"); pg.wait_for_timeout(400)
    r=ev("(()=>{const r=document.querySelector('.pp-box').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]})()")
    ok(abs((r[0]+r[1])/2-206)<=2 and abs((r[2]+r[3])/2-457)<120,"il popup è centrato anche in verticale")
    ev("Popup.chiudi()")
    ev("void Popup.elenco({titolo:'Foglio',voci:[{id:'a',nome:'Uno'},{id:'b',nome:'Due'}]})"); pg.wait_for_timeout(400)
    r=ev("(()=>{const r=document.querySelector('.pp-box').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]})()")
    ok(abs((r[0]+r[1])/2-206)<=2 and r[3]<915-40,"anche l'elenco/foglio è una carta centrata, non attaccata al fondo (%s)"%[round(x) for x in r])
    ev("Popup.chiudi()")
    # niente transizioni di colore sui pulsanti
    t=ev("(()=>{const e=document.querySelector('#home-box [data-hm-prof=lavoro]');return getComputedStyle(e).transitionProperty})()")
    ok("background" not in t and "color" not in t,"i chip non animano il colore (transition: %s)"%t)
    ok(ev("getComputedStyle(document.body).transitionDuration")in("0s",""),"lo sfondo non si dissolve")
    ok(not errs,"nessun errore %s"%errs[:2]); b.close()
print("FALLITE %d"%ko if ko else "TUTTO OK"); raise SystemExit(1 if ko else 0)
