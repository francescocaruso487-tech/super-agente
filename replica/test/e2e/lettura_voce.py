# v297: lettura a voce dei documenti della Biblioteca (voce finta del browser). Server: cd docs && python3 -m http.server 8919
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
TXT1 = "/tmp/lt_normale.txt"; TXT2 = "/tmp/lt_ris.txt"
open(TXT1, "w").write(("Articolo uno. Le distanze tra fabbricati non possono essere inferiori a dieci metri. " * 6) + "\n\n" + "Seconda parte del regolamento edilizio con altre regole da leggere ad alta voce con calma. " * 5)
open(TXT2, "w").write("Il signor Rossi, codice fiscale RSSMRA80A01B963X, ha una pratica riservata. " * 8)
FINTA = """(()=>{ window.__parlato=[]; window.__voci=[{lang:'it-IT',name:'Italiano rete',localService:false}];
 window.SpeechSynthesisUtterance=function(t){this.text=t};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{speaking:false,getVoices:()=>window.__voci,cancel(){},pause(){},resume(){},addEventListener(){},speak(u){window.__parlato.push({t:u.text,r:u.rate,v:u.voice&&u.voice.name});setTimeout(()=>{u.onend&&u.onend()},400)}}}); })();"""
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT); ctx.add_init_script("localStorage.setItem('bib_auto','0')"); ctx.add_init_script(FINTA)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8919/"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.set_input_files("#bib-file", [TXT1, TXT2]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===2", timeout=60000); pg.wait_for_timeout(300)
    ids = pg.evaluate("[...document.querySelectorAll('#bib-ov [data-bib-voce]')].map(b=>b.dataset.bibVoce)"); ok(len(ids) == 2, "ogni documento ha il tasto «Leggi»")
    fr = pg.evaluate("Lettura._frasi([{pag:1,t:'Prima frase. Seconda frase molto lunga '+'parola '.repeat(60)+'. Terza.'}]).map(x=>x.t.length)")
    ok(all(n <= 230 for n in fr) and len(fr) >= 2, f"le frasi lunghe si spezzano (max 220): {fr}")
    # documento normale: legge con la voce disponibile, finché finisce
    nome_n = pg.evaluate("(async()=>{const L=await BIBLIO.elenco();return L.map(d=>[d.id,d.nome,d.riservato])})()")
    idn = [x[0] for x in nome_n if not x[2]][0]; idr = [x[0] for x in nome_n if x[2]][0]
    pg.evaluate("Lettura.avvia(arguments[0]||'', 'Doc', false)") if False else None
    pg.evaluate(f"Lettura.avvia('{idn}', 'Regolamento', false)"); pg.wait_for_timeout(1200)
    P = pg.evaluate("window.__parlato"); ok(len(P) >= 2 and "distanze" in P[0]["t"], f"legge il documento a pezzi ({len(P)} frasi finora)")
    ok(pg.evaluate("!!document.querySelector('#lt-bar')"), "barra del lettore visibile")
    pg.evaluate("document.querySelector('[data-lt=vel]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__parlato.slice(-1)[0].r") == 1.2, "la velocità cambia (1,2×)")
    pg.evaluate("document.querySelector('[data-lt=pausa]').click()"); n = len(pg.evaluate("window.__parlato")); pg.wait_for_timeout(500)
    ok(len(pg.evaluate("window.__parlato")) == n and pg.evaluate("Lettura._stato().stato") == "pausa", "pausa ferma la lettura")
    pg.evaluate("document.querySelector('[data-lt=x]').click()"); ok(pg.evaluate("!document.querySelector('#lt-bar')"), "Chiudi toglie il lettore")
    # riservato: solo voci sul telefono. Qui c'è solo una voce di rete -> non legge
    n = len(pg.evaluate("window.__parlato"))
    pg.evaluate(f"Lettura.avvia('{idr}', 'Riservato', true)"); pg.wait_for_timeout(1500)
    ok(len(pg.evaluate("window.__parlato")) == n and "riservato" in pg.inner_text("#lt-bar").lower(), "documento riservato con sola voce di rete: NON legge e lo spiega")
    pg.evaluate("document.querySelector('[data-lt=x]').click()")
    pg.evaluate("window.__voci.push({lang:'it-IT',name:'Italiano locale',localService:true})")
    pg.evaluate(f"Lettura.avvia('{idr}', 'Riservato', true)"); pg.wait_for_timeout(1500)
    P = pg.evaluate("window.__parlato"); ok(len(P) > n and P[-1]["v"] == "Italiano locale", "riservato con voce locale: legge con quella")
    ok(not errs, "nessun errore JS: " + str(errs[:2]))
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
