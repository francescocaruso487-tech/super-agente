# v384: UNA sola fonte di verità per l'IA. Server: cd docs && python3 -m http.server 8994
# scelta della schermata > scelta generale; 🔒 Riservato forza Locale; un cambio in un punto aggiorna gli altri; il percorso reale della richiesta segue la regola
import sys
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8994/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate
    ev("""window.__ev=0;document.addEventListener('ia-cambiata',()=>window.__ev++)""")
    ev("Motore.imposta('def','internet')")
    ok(ev("Motore.modo('studio')")=="internet","generale Internet: lo Studio usa Internet")
    ev("Motore.imposta('studio','libero')")
    ok(ev("Motore.modo('studio')")=="libero" and ev("Motore.modo('home')")=="internet","la scelta dello Studio vale solo per lo Studio")
    ev("Motore.imposta('studio',null)")
    ok(ev("Motore.modo('studio')")=="internet","tolta la scelta della schermata vale la generale")
    ev("localStorage.setItem('ass_riservato','true');Motore.cambiata()")
    ok(ev("Motore.modo('studio')")=="locale" and ev("Motore.modo('home')")=="locale","🔒 Riservato forza Locale in tutta l'app")
    ok(ev("document.getElementById('btn-motore').dataset.ris")=="1","il tasto in alto mostra 🔒")
    ev("Motore.imposta('studio','libero')")
    ok(ev("Motore.modo('studio')")=="libero","Riservato + Senza restrizioni resta Senza restrizioni (sempre sul telefono)")
    ev("Motore.imposta('studio',null);localStorage.setItem('ass_riservato','false');Motore.cambiata()")
    ok(ev("Motore.modo('studio')")=="internet" and ev("document.getElementById('btn-motore').dataset.ris")=="","spento Riservato si torna alla scelta generale")
    ok(ev("window.__ev")>=5,"ogni cambio manda l'evento unico (%s)"%ev("window.__ev"))
    # il Gestore IA aperto si aggiorna quando si attiva un modello altrove
    ev("GestoreIA.apri()"); pg.wait_for_timeout(800)
    prima=ev("document.querySelector('#gi-ov').innerText.length")
    ev("Locale.attiva('Qwen3.5-4B-q4f16_1-MLC', true)"); pg.wait_for_timeout(700)
    ok(ev("localStorage.getItem('loc_attivi')").count("Qwen3.5-4B")==1,"attivare un modello lo salva una volta sola")
    ok(ev("document.querySelector('#gi-ov')!==null"),"il Gestore resta aperto e si ridisegna senza errori")
    # percorso reale: Riservato + nessun modello pronto = risposta chiara, nessuna attesa infinita e nessuna rete
    ev("GestoreIA.chiudi&&GestoreIA.chiudi();Locale.attiva('Qwen3.5-4B-q4f16_1-MLC', false);localStorage.setItem('ass_riservato','true')")
    r=ev("""async()=>{const t=performance.now();const x=await Promise.race([window.DossierApi.rispondi('ciao',{chatD:true}),new Promise(r=>setTimeout(()=>r({testo:'TIMEOUT'}),8000))]);return {t:Math.round(performance.now()-t),testo:String(x.testo||'').slice(0,120)}}""")
    ok("TIMEOUT" not in r["testo"] and "riservata" in r["testo"].lower(),"Riservato senza modello: risposta chiara in %d ms (%s)"%(r["t"],r["testo"][:60]))
    # un solo punto: il Gestore ha riservato e staffetta; lo Studio rimanda al Gestore senza elenco modelli duplicato
    ev("localStorage.setItem('ass_riservato','false');GestoreIA.apri()"); pg.wait_for_timeout(900)
    ok(ev("!!document.querySelector('#gi-ov [data-ass-riservato]') && !!document.querySelector('#gi-ov [data-gi-vai=chiavi]')"),"il Gestore ha «Dove si cambia cosa», il riservato e i tasti per saltare")
    pg.evaluate("document.querySelector('#gi-ov [data-ass-riservato]').click()"); pg.wait_for_timeout(400)
    ok(ev("Motore.modo('home')")=="locale" and ev("localStorage.getItem('ass_riservato')")=="true","il riservato acceso dal Gestore vale subito in tutta l'app")
    ev("localStorage.setItem('ass_riservato','false');Motore.cambiata();GestoreIA.chiudi&&GestoreIA.chiudi()")
    ev("vaiTab('studio');apriIAStudio('telefono')"); pg.wait_for_timeout(800)
    ok(ev("!!document.querySelector('[data-ass-gestore]') && !document.querySelector('[data-ass-locusa]') && !document.querySelector('[data-ass-riservato]')"),"le impostazioni dello Studio non hanno più un secondo elenco di modelli né un secondo interruttore riservato")
    ok(not errs,"nessun errore: %s"%errs[:1])
    b.close()
sys.exit(1 if KO else 0)
