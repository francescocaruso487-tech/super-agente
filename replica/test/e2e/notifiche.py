# v347: Centro notifiche (stato, orari silenziosi, ntfy spento di serie, ripristino). Server su 8940: cd docs && python3 -m http.server 8940
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8940/index.html"); pg.wait_for_timeout(2000)
    ok(pg.evaluate("Notifiche.cfg().ntfy")==False,"ntfy è spento di serie")
    pg.evaluate("Notifiche.apri()"); pg.wait_for_timeout(800)
    t=pg.inner_text("#nt-ov")
    ok("Notifiche dell'app" in t and "Telegram" in t and "ntfy (riserva)" in t and "Orari silenziosi" in t,"il pannello mostra i tre canali e gli orari silenziosi")
    ok(pg.query_selector("[data-nt-prova=loc]") and pg.query_selector("[data-nt-prova=tg]") and pg.query_selector("[data-nt-prova=ntfy]"),"ogni canale ha «Prova invio»")
    ok(pg.evaluate("Notifiche.inSilenzio(new Date(2026,11,13,23,0))") and pg.evaluate("Notifiche.inSilenzio(new Date(2026,11,13,3,0))") and not pg.evaluate("Notifiche.inSilenzio(new Date(2026,11,13,12,0))"),"22-7 è silenzio, mezzogiorno no")
    ok(pg.evaluate("Notifiche.fuoriSilenzio(new Date(2026,11,13,23,30)).getHours()")==7 and pg.evaluate("Notifiche.fuoriSilenzio(new Date(2026,11,13,23,30)).getDate()")==14,"una scadenza nel silenzio slitta alle 7 del giorno dopo")
    pg.evaluate("document.querySelector('[data-nt-ntfy]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("Notifiche.cfg().ntfy")==True,"ntfy si riattiva dal pannello")
    ok(pg.evaluate("Notifiche.perH24().silenzio")==[22,7],"l'ufficio H24 riceve gli orari silenziosi")
    pg.evaluate("document.querySelector('[data-nt-rip]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("Notifiche.cfg().ntfy")==False,"Ripristina riporta alle regole scelte")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
