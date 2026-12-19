# 🗺️ v215: il pannello delle informazioni si chiude (✕ e tasto indietro), si riduce (▾ e trascinando la mappa) e si riapre toccandolo
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
src=open(os.path.join(os.path.dirname(__file__),"mappa_gps.py"),encoding="utf-8").read().split("with sync_playwright()")[0]
exec(src)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",geolocation={"latitude":41.0311,"longitude":14.2953,"accuracy":8},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT); ctx.route("**/*",rt)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    vis=lambda: ev("(()=>{const e=document.querySelector('#mp-info');if(!e||e.hidden)return e&&e.getBoundingClientRect().height>0?'CHIUSO MA VISIBILE':'chiuso';return e.classList.contains('ridotto')?'ridotto':'aperto'})()")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-mappa]'); pg.wait_for_timeout(2500)
    print("dopo il GPS:", vis(), "| altezza pannello:", ev("Math.round(document.querySelector('#mp-info').getBoundingClientRect().height)"), "| mappa:", ev("Math.round(document.querySelector('#mp-map').getBoundingClientRect().height)"))
    c('[data-mp=chiudi-info]'); print("✕:", vis())
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1200); print("nuovo tocco:", vis())
    c('[data-mp=riduci]'); print("▾:", vis()); ev("document.querySelector('#mp-info b').click()"); pg.wait_for_timeout(300); print("tocco sul pannello ridotto:", vis())
    r=ev("(()=>{const m=document.querySelector('#mp-map').getBoundingClientRect();return [m.x+m.width/2,m.y+m.height/2]})()")
    pg.mouse.move(r[0],r[1]); pg.mouse.down(); pg.mouse.move(r[0]+60,r[1]+40,steps=6); pg.mouse.up(); pg.wait_for_timeout(400); print("trascino la mappa:", vis())
    ev("history.back()"); pg.wait_for_timeout(600); print("indietro 1:", vis(), "| mappa aperta:", ev("!!document.querySelector('#mappa-sheet')"))
    print("dopo indietro 1 non resta nessuna particella selezionata:", ev("!Mappa.deseleziona()"))
    ev("history.back()"); pg.wait_for_timeout(600); print("indietro 2: mappa aperta:", ev("!!document.querySelector('#mappa-sheet')"))
    c('[data-ass-mappa]'); pg.wait_for_timeout(2000); c('[data-mp=misura].chip'); print("misura:", vis()); c('[data-mp=chiudi-info]'); print("✕ in misura:", vis(), "| misura spenta:", ev("!document.querySelector('[data-mp=misura].chip').classList.contains('on')"))
    pg.screenshot(path="/tmp/pannello.png")
    print("errori:",errs); b.close()
