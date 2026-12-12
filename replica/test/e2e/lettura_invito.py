# v307: senza voce italiana sul telefono (APK) la lettura propone subito di scaricare la voce Piper, con il tasto
# uso: server su 8926: cd docs && python3 -m http.server 8926
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
INIT="""Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak(){},pause(){},resume(){},addEventListener(){}},configurable:true});localStorage.setItem('bib_auto','0')"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(service_workers="block"); ctx.add_init_script(INIT); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8926/index.html"); pg.wait_for_timeout(1500)
    pg.evaluate("window.BIBLIO.leggibile=async()=>[{pag:1,t:'Articolo uno. Testo di prova.'}]")
    pg.evaluate("Lettura.avvia('x','Documento di prova',false)"); pg.wait_for_timeout(600)
    ok(pg.evaluate("!!document.querySelector('#lt-bar [data-lt=piper]')"),"senza voce italiana compare «Scarica la voce migliore»")
    ok("voce italiana" in pg.evaluate("document.querySelector('#lt-bar').innerText"),"il messaggio spiega cosa fare")
    pg.evaluate("document.querySelector('[data-gestoreia]').click()"); pg.wait_for_timeout(1500)
    ok(pg.evaluate("!!document.querySelector('#gi-ov [data-gi-piper]')"),"in Altro → Strumenti IA → Gestore IA c'è il tasto per scaricare la voce migliore")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
