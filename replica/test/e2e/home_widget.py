# v229: Home con riquadri (al posto delle Notizie come prima schermata), barra «chiedi o comanda»,
# Personalizza, IA sul telefono (catalogo e prova di velocità), modalità riservata, esame delle IA.
# Server: cd docs && python3 -m http.server 8871
import sys, datetime as dt
from playwright.sync_api import sync_playwright
KO = []
oggi = dt.date.today(); ieri = (oggi - dt.timedelta(days=1)).isoformat(); dom = (oggi + dt.timedelta(days=2)).isoformat()
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());"
        "localStorage.setItem('ass_okey','\"sk-or-finta\"');"
        f"localStorage.setItem('ass_pratiche',JSON.stringify([{{id:'p1',fig:'geometra',team:[],titolo:'Rossi – Bagno',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:0,ult:'',compiti:[{{cr:1,t:'Consegna CILA',d:'{ieri}',ok:false}},{{cr:2,t:'Sopralluogo',d:'{dom}',h:'10:00',ok:false}}]}}]));}}")
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__("os").environ.get("PW_CHROMIUM") or "/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    fuori = []
    def blocca(r):
        if "Serve la CILA" in (r.request.post_data or ""): fuori.append(r.request.url)
        r.fulfill(status=500)
    for h in ["https://openrouter.ai/**", "https://generativelanguage.googleapis.com/**", "https://api.groq.com/**", "https://api.cohere.com/**"]: ctx.route(h, blocca)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8871/"); pg.wait_for_timeout(2200)
    ok(pg.evaluate("document.body.dataset.tab") == "home", "l'app si apre sulla Home")
    ok(pg.evaluate("document.querySelector('.bottom button.on').dataset.tab") == "home", "nella barra in basso è acceso Home")
    ok(pg.evaluate("document.querySelector('#tab-home').offsetHeight > 200"), "la Home è visibile")
    w = pg.evaluate("[...document.querySelectorAll('#home-box [data-hm-w]')].map(x=>x.dataset.hmW).filter(k=>k!='comando')")
    ok(w[0] == "barra" and {"giornata", "urgenti", "scadenze", "notizie", "ia", "scorciatoie"} <= set(w), f"tutti i riquadri, la barra in cima ({w})")
    ok(w.index("scadenze") == w.index("polso") + 1 and w.index("polso") <= 2, "c'è una scadenza passata: le scadenze salgono subito sotto la barra e il polso (v278)")
    t = pg.inner_text("#home-box")
    ok("Rossi – Bagno" in t and "Alta" in t, "pratica urgente con la priorità")
    ok("Consegna CILA" in t and "Sopralluogo" in t, "scadenza passata e quella della settimana")
    ok("Francesco" in t and "pratiche aperte" in t, "saluto e riassunto della giornata")
    ok(pg.evaluate("document.querySelectorAll('#home-box [data-hm-n]').length") >= 1, "notizie delle ultime 48 ore nella Home")
    # barra: comando «cerca»
    pg.fill("#hm-q", "cerca superbonus"); pg.press("#hm-q", "Enter"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.body.dataset.tab") == "archivio" and pg.input_value("#cerca") == "superbonus", "«cerca superbonus» apre Cerca con la parola")
    pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(300)
    # tocco su una pratica
    pg.click("#home-box [data-hm-p=p1] >> nth=0"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.body.dataset.tab") == "studio" and "Rossi – Bagno" in pg.inner_text("#studio-box"), "tocco su una pratica: si apre nello Studio")
    pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(300)
    # Personalizza: spegni le notizie, sposta, ordine automatico
    pg.click("[data-hm-pers]"); pg.wait_for_timeout(200)
    pg.click("[data-hm-on=notizie]"); pg.wait_for_timeout(200)
    pg.click("[data-hm-fine]"); pg.wait_for_timeout(200)
    ok(pg.evaluate("!document.querySelector('[data-hm-w=notizie]')"), "Personalizza: le notizie spente spariscono")
    pg.reload(); pg.wait_for_timeout(1500)
    ok(pg.evaluate("!document.querySelector('[data-hm-w=notizie]')") and pg.evaluate("document.body.dataset.tab") == "home", "la scelta resta dopo aver riaperto l'app")
    pg.click("[data-hm-pers]"); pg.click("[data-hm-auto]"); pg.wait_for_timeout(200)
    ok(pg.evaluate("!!document.querySelector('[data-hm-w=notizie]')"), "«Ordine automatico» rimette tutto")
    # IA sul telefono
    pg.click("[data-hm-ia=telefono]"); pg.wait_for_timeout(600)
    pg.wait_for_selector("[data-gi-usa]", timeout=8000)
    ok(pg.evaluate("!!document.querySelector('[data-gi-usa]')"), "«IA sul telefono» apre il Gestore IA")
    n = pg.evaluate("document.querySelectorAll('[data-gi-usa]').length")
    ok(n >= 6, f"catalogo dei modelli scaricabili ({n})")
    tt = pg.evaluate("document.body.innerText")
    ok("Gemma" in tt and "Qwen" in tt, "nel catalogo ci sono Gemma e Qwen")
    ok(pg.evaluate("!!document.querySelector('[data-gi-vel]')") and pg.evaluate("!!document.querySelector('[data-gi-tieni]')"), "tasti Prova velocità e Proteggi archivio")
    pg.click("[data-gi-usa] >> nth=0"); pg.wait_for_timeout(400)
    ok("Scaricare" in pg.evaluate("document.body.innerText"), "«Scarica e usa» chiede conferma prima di scaricare")
    pg.evaluate("[...document.querySelectorAll('.pp-ov button')].filter(b=>/Annulla/i.test(b.textContent)).forEach(b=>b.click())"); pg.wait_for_timeout(300)
    # modalità riservata: niente esce dal telefono
    pg.evaluate("window.GestoreIA && window.GestoreIA.chiudi && window.GestoreIA.chiudi()"); pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('ass_riservato','true')"); fuori.clear()
    pg.fill("#hm-q", "Serve la CILA per il bagno di Rossi?"); pg.press("#hm-q", "Enter"); pg.wait_for_timeout(6000)
    ok(pg.evaluate("document.body.dataset.tab") == "studio", "una domanda dalla barra va allo Studio")
    tt = pg.inner_text("#studio-box")
    ok("Domande al volo" in tt and "Serve la CILA" in tt, "pratica «Domande al volo» con la domanda")
    ok("riservata" in tt.lower(), "modalità riservata: avvisa che l'IA del telefono non è pronta")
    dom = fuori  # solo le richieste che contengono la domanda di Francesco
    ok(not dom, f"modalità riservata: la domanda non va a nessuna IA online ({dom[:2]})")
    # riservata in una pratica normale (con titolo da fare e indirizzo nel testo): nessun lavoro di contorno va online
    fuori.clear(); pg.evaluate("apriPraticaStudio('p1')"); pg.wait_for_timeout(500)
    pg.fill("#ass-in", "Serve la CILA per il bagno in via Roma 12 a Caserta?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(9000)
    ok("riservata" in pg.inner_text("#studio-box").lower(), "riservata anche nella pratica del cliente")
    ok(not fuori, f"riservata: né regia, né parere, né ufficio, né riassunti mandano la domanda online ({fuori[:2]})")
    # la barra della Home non perde il testo quando si ridisegna
    pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(300)
    pg.fill("#hm-q", "testo a metà"); pg.evaluate("document.activeElement.blur(); aggiornaHome()")
    ok(pg.input_value("#hm-q") == "testo a metà", "la Home ridisegnata non cancella quello che stava scrivendo")
    pg.fill("#hm-q", "")
    # esame delle IA nelle chiavi
    pg.click(".bottom [data-tab=home]"); pg.wait_for_timeout(300)
    pg.click("[data-hm-ia=chiavi]"); pg.wait_for_timeout(500)
    ok(pg.evaluate("!!document.querySelector('[data-ass-esame]')"), "tasto «Esame delle IA» nelle chiavi")
    # Notizie ancora raggiungibili
    pg.click(".bottom [data-tab=novita]"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.querySelectorAll('#lista-novita > *').length") > 1, "le Notizie restano a un tocco")
    # v232 diario degli errori
    pg.evaluate("window.diarioErrori.annota('Errore di prova https://x.it/a?nome=Rossi', 'http://h/docs/app.js?v=1:10')"); pg.evaluate("window.diarioErrori.annota('Errore di prova https://x.it/a?nome=Rossi', 'x.js:1')")
    pg.evaluate("window.aggiornaHome && window.aggiornaHome()"); pg.wait_for_timeout(500)
    t = pg.inner_text("#home-box")
    ok("Diario degli errori: 1 registrat" in t, "il diario mostra l'errore (ripetuto = una riga ×2)")
    ok("Rossi" not in pg.evaluate("localStorage.getItem('diario_err')"), "il diario toglie i dati dopo il punto interrogativo degli indirizzi")
    pg.evaluate("localStorage.removeItem('diario_err')")
    # v294: stato di ogni errore, niente si nasconde, si cancella solo a mano
    pg.evaluate("localStorage.setItem('diario_err', JSON.stringify([{t:1,m:'Promessa non gestita: A valid external Instance reference no longer exists',d:'',v:'234'},{t:2,m:'Errore nuovo',d:'x.js',v:'293'},{t:3,m:'Promessa non gestita: A valid external Instance reference no longer exists',d:'',v:'293'}]))")
    pg.evaluate("window.HOME.disegna()"); t2 = pg.evaluate("document.querySelector('#home-box').textContent")
    ok("corretto nella v293" in t2 and t2.count("da correggere") == 2 and "3 registrat" in t2, "stato: corretto nella v293 solo per la versione vecchia, gli altri da correggere")
    pg.evaluate("document.querySelector('[data-hm-diario^=\"del:\"]').click()"); pg.wait_for_timeout(300); pg.locator(".pp-ov button[data-pp=ok]").click(); pg.wait_for_timeout(300); ok(pg.evaluate("JSON.parse(localStorage.getItem('diario_err')).length") == 2, "si cancella un errore alla volta")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}"); sys.exit(1 if KO else 0)
