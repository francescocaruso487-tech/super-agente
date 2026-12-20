# v459: le mani del tecnico (docs/guarda-mani.js): scorrere, cambiare scheda, interruttori, cose delicate con conferma a voce, annulla, registro. Server: cd docs && python3 -m http.server 8958
import os, json
from playwright.sync_api import sync_playwright
CL = [{"id": "c1", "tipo": "privato", "nome": "Mario Rossi", "cf": "RSSMRA80A01F839X"}]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); err = []
    c.add_init_script("localStorage.setItem('bib_auto','0'); localStorage.setItem('ass_clienti', %s); localStorage.removeItem('guarda_registro')" % json.dumps(json.dumps(CL)))
    p = c.new_page(); p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8958/"); p.wait_for_timeout(1800)
    p.evaluate("""() => { window.__q = []; window.__ia = () => '{"parla":"Non ho capito.","azioni":[]}';
      window.assRispondi = async (q) => { window.__q.push(q); return { testo: window.__ia(q) }; };
      const S = window.speechSynthesis; window.__voce = []; S.speak = (u) => { window.__voce.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); setTimeout(() => u.onend && u.onend({}), 20); }, 5); }; S.cancel = () => {}; S.resume = () => {};
      window.__recs = []; window.webkitSpeechRecognition = window.SpeechRecognition = class { start() { window.__recs.push(this); } abort() {} stop() {}
        dici(t) { this.onresult({ results: [[{ transcript: t }]] }); setTimeout(() => this.onend && this.onend(), 5); } };
      const h = document.querySelector('#tab-home'); const d = document.createElement('div'); d.id = 'prova-mani';
      d.innerHTML = '<label>Interruttore prova <input type="checkbox" id="t-chk"></label> <label>Carattere prova <select id="t-sel"><option value="a">Normale</option><option value="b">Grande</option></select></label> <button id="t-del" data-ass-del="x">Elimina cliente</button> <button id="t-ok">Mario Rossi apri</button> <a id="t-ext" href="https://example.com/">Sito esterno</a>';
      h.appendChild(d); window.__del = 0; document.getElementById('t-del').addEventListener('click', () => { window.__del++; }); }""")
    ultimo = "window.__recs[window.__recs.length-1]"
    def dici(t, aspetta=1500):
        n = p.evaluate("window.__recs.length"); p.wait_for_timeout(100)
        p.evaluate(ultimo + ".dici(%s)" % json.dumps(t)); p.wait_for_timeout(aspetta)
    p.click("#gd-fab"); p.wait_for_timeout(400); assert p.evaluate("Guarda.stato().attivo")
    # 1 scendi / cambia scheda: senza IA
    dici("scendi"); assert p.evaluate("window.scrollY") > 50 or p.evaluate("document.scrollingElement.scrollTop") > 50, "non ha scorso"
    assert p.evaluate("window.__q.length") == 0, "«scendi» non deve chiamare l'IA"
    dici("vai in altro"); assert p.evaluate("document.body.dataset.tab") == "altro", "non ha cambiato scheda"
    dici("annulla"); assert p.evaluate("document.body.dataset.tab") == "home", "«annulla» non è tornato alla scheda di prima"
    # 2 l'IA sceglie dall'elenco: interruttore e menu subito, con annulla
    p.evaluate("""window.__ia = (q) => { const r = {}; for (const m of q.matchAll(/\\[(\\d+)\\] (\\w+) «([^»]*)»/g)) r[m[3]] = m[1];
      if (/Carattere/.test(q) && /grande/i.test(q.split('Francesco dice')[1])) return JSON.stringify({ parla: 'Fatto, carattere grande.', azioni: [{ t: 'imposta', n: +r['Carattere prova'], v: 'Grande' }] });
      return JSON.stringify({ parla: 'Acceso.', azioni: [{ t: 'imposta', n: +r['Interruttore prova'], v: true }] }); }; null""")
    p.evaluate("document.querySelector('#prova-mani').scrollIntoView({block:'center'})"); p.wait_for_timeout(500)
    dici("accendi l'interruttore di prova"); assert p.evaluate("document.getElementById('t-chk').checked"), "interruttore non acceso"
    q = p.evaluate("window.__q[window.__q.length-1]"); assert "Mario Rossi" not in q and "Rossi" not in q, "nome del cliente nell'elenco dei tasti: " + q[:400]
    dici("metti il carattere grande"); assert p.evaluate("document.getElementById('t-sel').value") == "b", "menu non cambiato"
    dici("annulla"); assert p.evaluate("document.getElementById('t-sel').value") == "a", "annulla del menu non ha funzionato"
    # 3 cosa delicata: chiede a voce, NON tocca; col sì tocca e poi rilegge la conferma dell'app e aspetta un secondo sì
    p.evaluate("""window.__ia = (q) => { const m = q.match(/\\[(\\d+)\\] tocca «Elimina cliente»/); return JSON.stringify({ parla: 'Provo.', azioni: [{ t: 'tocca', n: +m[1] }] }); }; null""")
    p.evaluate("window.__voce = []; null"); dici("elimina il cliente")
    assert p.evaluate("window.__del") == 0, "ha toccato una cosa delicata senza chiedere!"
    assert any("delicata" in v for v in p.evaluate("window.__voce")), "non ha chiesto conferma a voce: %s" % p.evaluate("window.__voce")
    dici("no"); assert p.evaluate("window.__del") == 0 and not p.is_visible(".pp-ov"), "col «no» non doveva fare niente"
    dici("elimina il cliente"); dici("sì", 1800)
    assert p.is_visible(".pp-ov"), "doveva comparire la conferma dell'app"; assert p.evaluate("window.__del") == 0, "la conferma dell'app non si salta"
    assert any("Eliminare" in v or "eliminare" in v for v in p.evaluate("window.__voce")), "non ha letto la conferma dell'app"
    dici("no"); assert not p.is_visible(".pp-ov") and p.evaluate("window.__del") == 0, "il «no» doveva chiudere la conferma dell'app"
    dici("elimina il cliente"); dici("sì ma no", 800); assert p.evaluate("window.__del") == 0 and not p.is_visible(".pp-ov"), "«sì ma no» non deve confermare"
    dici("elimina il cliente"); dici("ok scendi", 800); assert p.evaluate("window.__del") == 0 and not p.is_visible(".pp-ov"), "«ok scendi» non deve confermare"
    dici("elimina il cliente"); dici("sì", 1500); dici("sì", 1500)
    assert p.evaluate("window.__del") == 1, "dopo due «sì» doveva eliminare (volte: %s)" % p.evaluate("window.__del")
    # 4 collegamenti fuori dall'app: no
    p.evaluate("""window.__ia = (q) => { const m = q.match(/\\[(\\d+)\\] tocca «Sito esterno»/); return JSON.stringify({ parla: 'Apro.', azioni: [{ t: 'tocca', n: +m[1] }] }); }; null""")
    p.evaluate("window.__voce = []; null"); dici("apri il sito esterno"); assert any("fuori dall'app" in v for v in p.evaluate("window.__voce")), p.evaluate("window.__voce")
    # 5 numeri inventati: non fa niente e lo dice
    p.evaluate("""window.__ia = () => JSON.stringify({ parla: '', azioni: [{ t: 'tocca', n: 999 }] }); null"""); p.evaluate("window.__voce = []; null"); dici("fai qualcosa")
    assert any("Non vedo" in v for v in p.evaluate("window.__voce")), p.evaluate("window.__voce")
    # 6 una domanda semplice (testo non JSON) viene solo letta
    p.evaluate("""window.__ia = () => 'La scadenza è tra 30 giorni.'; null"""); p.evaluate("window.__voce = []; null"); dici("quando scade?")
    assert any("30 giorni" in v for v in p.evaluate("window.__voce"))
    # 7 registro e interruttore generale
    reg = p.evaluate("JSON.parse(localStorage.getItem('guarda_registro')).map(x=>x.t)"); assert any("interruttore" in x.lower() or "Acceso" in x for x in reg), reg
    p.evaluate("localStorage.setItem('guarda_mani','0')"); p.evaluate("window.__q = []"); p.evaluate("window.__ia = () => 'solo parole'")
    dici("scendi"); assert p.evaluate("window.__q.length") == 1, "con le mani spente deve andare all'IA come una domanda normale"
    assert not err, err[:2]
    print("OK guarda_mani"); b.close()
