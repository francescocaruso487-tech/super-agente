# v369: Indietro unico: chiude ciò che sta sopra, poi risale la pila delle schermate fino alla Home, poi «Vuoi chiudere l'app?». Server su 8964: cd docs && python3 -m http.server 8964
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},has_touch=True,service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8964/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate
    tab=lambda: ev("document.body.dataset.tab")
    def indietro():
        ev("window.indietroApp()"); pg.wait_for_timeout(350)
    ok(tab()=="home","si parte dalla Home")
    # 1 pila: home → altro → studio → indietro → altro → indietro → home
    ev("vaiTab('altro')"); ev("vaiTab('studio')"); pg.wait_for_timeout(300)
    n=0
    while tab()=="studio" and n<4: indietro(); n+=1  # dentro lo Studio prima si risalgono i suoi livelli interni (accoglienza, pratica…)
    ok(tab()=="altro","da Studio (arrivato da Altro) Indietro torna ad Altro dopo %d passi: %s"%(n,tab()))
    indietro(); ok(tab()=="home","poi alla Home: %s"%tab())
    indietro(); ok(ev("!!document.querySelector('#uscita.on')"),"dalla Home compare «Vuoi chiudere l'app?»")
    ev("document.querySelector('[data-uscita=no]').click()"); pg.wait_for_timeout(300)
    ok(not ev("!!document.querySelector('#uscita.on')") and tab()=="home","«No» chiude il popup e resta in Home")
    # 2 area di Altro
    ev("vaiTab('altro')"); pg.wait_for_timeout(300); ev("(Altro.aree[0]&&Altro.apriArea(Altro.aree[0].id))"); pg.wait_for_timeout(300)
    ok(ev("Altro.inArea()"),"un'area di Altro è aperta")
    indietro(); ok(not ev("Altro.inArea()") and tab()=="altro","Indietro chiude l'area e resta su Altro")
    indietro(); ok(tab()=="home","poi Home")
    # 3 popup sopra
    ev("vaiTab('archivio')"); pg.wait_for_timeout(200); ev("void Popup.conferma({titolo:'Prova',testo:'x'})"); pg.wait_for_timeout(300)
    ok(ev("!!document.querySelector('.pp-ov')"),"popup aperto")
    indietro(); ok(not ev("!!document.querySelector('.pp-ov')") and tab()=="archivio","Indietro chiude il popup e NON cambia schermata")
    indietro(); ok(tab()=="home","poi Home")
    # 4 modalità modifica e galleria
    ev("Widget.modifica(true)"); pg.wait_for_timeout(300); ok(ev("document.body.classList.contains('home-edit')"),"modifica Home attiva")
    ev("Widget.apriGalleria()"); pg.wait_for_timeout(300); ok(ev("!!document.querySelector('#wd-ov')"),"galleria aperta")
    indietro(); ok(not ev("!!document.querySelector('#wd-ov')") and ev("document.body.classList.contains('home-edit')"),"1° Indietro chiude la galleria")
    indietro(); ok(not ev("document.body.classList.contains('home-edit')") and tab()=="home" and not ev("!!document.querySelector('#uscita.on')"),"2° esce dalla modifica")
    # 5 pila senza giri: andata e ritorno ripetuti
    for t in ["studio","altro","archivio","novita","altro"]: ev("vaiTab('%s')"%t)
    n=0
    while tab()!="home" and n<12: indietro(); n+=1
    ok(tab()=="home" and n<=6,"dopo molte schermate si torna alla Home senza giri (%d passi)"%n)
    ok(ev("navPila.length")==0,"la pila è vuota in Home")
    # 6 pannello a tutto schermo (sk-ov)
    ev("vaiTab('altro')"); ev("(()=>{const o=document.createElement('div');o.className='sk-ov';o.innerHTML='<div class=\"sk-box\"><button aria-label=\"Chiudi\" id=\"xx\">x</button></div>';o.querySelector(\"button\").onclick=()=>o.remove();document.body.appendChild(o)})()")
    indietro(); ok(not ev("!!document.querySelector('.sk-ov')") and tab()=="altro","un pannello a tutto schermo si chiude prima della schermata")
    # 7 il tasto della barra in basso dentro la sua schermata = torna alla schermata iniziale, poi Indietro → Home
    ev("document.querySelectorAll('.sk-ov').forEach(o=>o.remove())"); ev("vaiTab('home')"); ev("vaiTab('altro')"); pg.wait_for_timeout(300); ev("Altro.apriArea(Altro.aree[0].id)"); pg.wait_for_timeout(300)
    ev("document.querySelector('.bottom [data-tab=altro]').click()"); pg.wait_for_timeout(400)
    ok(not ev("Altro.inArea()") and tab()=="altro","toccando «Altro» mentre sei in un'area torni all'inizio di Altro")
    indietro(); ok(tab()=="home","e Indietro ti porta alla Home")
    # 8 pannelli: la barra in alto occupa tutta la larghezza del telefono
    ev("GestoreIA.apri()"); pg.wait_for_timeout(600)
    r=ev("(()=>{const r=document.querySelector('.sk-ov .sk-top').getBoundingClientRect();return [r.left,r.right]})()"); ok(r[0]<=0.5 and r[1]>=411.5,"la barra del pannello è larga come il telefono (%s)"%r)
    ok(not errs,"nessun errore %s"%errs[:2]); b.close()
print("FALLITE %d"%ko if ko else "TUTTO OK"); raise SystemExit(1 if ko else 0)
