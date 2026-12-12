# v304: le chiavi IA viaggiano da un'app all'altra solo cifrate con una parola d'ordine (e portano ponte e password dell'ufficio)
# uso: server su 8925: cd docs && python3 -m http.server 8925
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_context(service_workers="block").new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8925/index.html"); pg.wait_for_timeout(1200)
    pg.evaluate("""localStorage.setItem('ass_okey','sk-or-SEGRETA');localStorage.setItem('ass_gkey','gsk-ALTRA');localStorage.setItem('ass_ponte','"https://p.x.workers.dev"');localStorage.setItem('ass_h24_pw','"%s"')""" % ("a"*48))
    r=pg.evaluate("""(async()=>{const x=await Cassaforte.pacchetto('parola-lunga-1');return {s:JSON.stringify(x.blocco),n:x.n}})()""")
    ok(r["n"]==4,"il pacchetto contiene 2 chiavi + ponte + password ufficio")
    ok("SEGRETA" not in r["s"] and "gsk-ALTRA" not in r["s"] and "workers.dev" not in r["s"],"nel pacchetto non c'è niente in chiaro")
    pg.evaluate("localStorage.removeItem('ass_okey');localStorage.removeItem('ass_gkey');localStorage.removeItem('ass_ponte');localStorage.removeItem('ass_h24_pw')")
    bad=pg.evaluate("(async b=>{try{await Cassaforte.apriPacchetto(JSON.parse(b),'sbagliata-123');return 'aperto'}catch(e){return e.message}})", r["s"])
    ok(bad=="parola d'ordine sbagliata" and pg.evaluate("localStorage.getItem('ass_okey')")is None,"con la parola sbagliata non si apre e non si scrive niente")
    n=pg.evaluate("(async b=>await Cassaforte.apriPacchetto(JSON.parse(b),'parola-lunga-1'))", r["s"])
    ok(n==4 and pg.evaluate("localStorage.getItem('ass_okey')")=="sk-or-SEGRETA","con la parola giusta le chiavi tornano")
    short=pg.evaluate("(async()=>{try{await Cassaforte.pacchetto('corta');return 'ok'}catch(e){return e.message}})()")
    ok("almeno 8" in short,"parola d'ordine troppo corta rifiutata")
    pg.evaluate("document.querySelector('[data-backup]') && document.querySelector('[data-backup]').click()"); pg.wait_for_timeout(400)
    ok(pg.evaluate("!!document.querySelector('[data-bk-chiavi]') && !!document.querySelector('#bk-kpw')"),"nel backup ci sono parola d'ordine e tasto «Manda le chiavi»")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
