# v457: «Guarda questa schermata» (docs/guarda.js): testo della schermata, dati personali coperti PRIMA dell'invio, risposta, voce a pressione lunga. Server: cd docs && python3 -m http.server 8957
import os, json
from playwright.sync_api import sync_playwright
CL = [{"id": "c1", "tipo": "privato", "nome": "Mario Rossi", "cf": "RSSMRA80A01F839X", "tel": "3331234567", "email": "mario.rossi@example.com", "indirizzo": "Via Garibaldi 12 Caserta"}, {"id": "c2", "tipo": "privato", "nome": "Nicolò Esposito"}]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); err = []
    c.add_init_script("localStorage.setItem('bib_auto','0'); localStorage.setItem('ass_clienti', %s);" % json.dumps(json.dumps(CL)))
    p = c.new_page(); p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8957/"); p.wait_for_timeout(1800)
    # IA, voce e microfono finti
    p.evaluate("""() => { window.__q = []; window.assRispondi = async (q) => { window.__q.push(q); return { testo: '**Controlla** la scadenza. Poi chiama.' }; };
      window.__voce = []; const S = window.speechSynthesis; S.speak = (u) => { window.__voce.push(u.text); }; S.cancel = () => {};
      window.webkitSpeechRecognition = window.SpeechRecognition = class { start() { window.__rec = this; } stop() { this.onresult({ results: [[{ transcript: 'cosa devo fare per Mario Rossi' }]] }); setTimeout(() => this.onend(), 10); } }; }""")
    assert p.is_visible("#gd-fab"), "manca il tasto rotondo"
    # 1 tocco: legge il testo della schermata e lo copre
    p.evaluate("() => { const d = document.createElement('div'); d.id = 'gd-prova'; d.textContent = 'Pratica sanatoria. Cliente Mario Rossi, tel 3331234567, CF RSSMRA80A01F839X, mario.rossi@example.com, Via Garibaldi 12 Caserta. Scadenza 30 giorni. Chiama Nicolò allo 0823 456789 in Corso Umberto 45. Chiave sk-abcdefghijklmnopqrstuvwxyz0123456789.'; document.querySelector('#tab-home').appendChild(d); }")
    p.click("#gd-fab"); p.wait_for_timeout(400)
    assert p.is_visible("#guarda-ov"), "il pannello non si apre"
    sicuro = p.inner_text("#guarda-ov .gd-det pre") if p.locator("#guarda-ov .gd-det pre").count() else p.evaluate("Guarda.stato().cat.sicuro")
    p.evaluate("document.querySelector('#guarda-ov .gd-det').open = true"); sicuro = p.evaluate("Guarda.stato().cat.sicuro")
    assert "Scadenza 30 giorni" in sicuro, sicuro[:200]
    for x in ("Rossi", "Mario", "3331234567", "RSSMRA80A01F839X", "example.com", "Garibaldi", "Nicolò", "0823 456789", "Corso Umberto", "abcdefghijklmnopqrstuvwxyz0123456789"):
        assert x not in sicuro, "dato personale non coperto: " + x + " → " + sicuro[:300]
    # 2 chiedi: la domanda parte coperta, la risposta compare
    p.fill("#gd-q", "Che scadenza ha Mario Rossi?"); p.click("[data-gd-chiedi]"); p.wait_for_timeout(500)
    q = p.evaluate("window.__q[0]"); assert q and "Rossi" not in q and "Mario" not in q and "Scadenza 30 giorni" in q, q
    assert "Controlla la scadenza" in p.inner_text("#guarda-ov .gd-testo"), "manca la risposta"
    assert "**" not in p.inner_text("#guarda-ov .gd-testo")
    # 3 lettura a voce
    p.click("[data-gd-leggi]"); p.wait_for_timeout(200); assert any("Controlla" in v for v in p.evaluate("window.__voce")), "non legge a voce"
    # 4 senza maschera niente parte
    p.evaluate("window.__m = window.assMascheraTutto; window.assMascheraTutto = undefined; window.__n = window.__q.length"); p.click("[data-gd-chiedi]"); p.wait_for_timeout(300)
    assert p.evaluate("window.__q.length") == p.evaluate("window.__n"), "è partito qualcosa senza maschera!"
    p.evaluate("window.assMascheraTutto = window.__m"); p.click("[data-gd-x]"); p.wait_for_timeout(200); assert not p.is_visible("#guarda-ov")
    # 5 pressione lunga: parla subito, «Ho finito», e il tecnico risponde da solo anche a voce
    p.evaluate("window.__q = []; window.__voce = []")
    box = p.locator("#gd-fab").bounding_box(); p.mouse.move(box["x"] + 20, box["y"] + 20); p.mouse.down(); p.wait_for_timeout(800); p.mouse.up(); p.wait_for_timeout(500)
    assert p.is_visible("#guarda-ov") and p.evaluate("Guarda.stato().rec"), "la pressione lunga non apre il microfono"
    p.click("[data-gd-parla]"); p.wait_for_timeout(800)
    assert p.evaluate("window.__q.length") == 1 and "Rossi" not in p.evaluate("window.__q[0]") and "cosa devo fare per" in p.evaluate("window.__q[0]"), p.evaluate("window.__q")
    assert p.evaluate("window.__voce.length") > 0, "la risposta non è stata letta a voce"
    # 6 dalla riga di Altro: domanda libera + «Guarda la schermata di prima»
    p.click("[data-gd-x]"); p.evaluate("vaiTab('novita')"); p.wait_for_timeout(200); p.evaluate("vaiTab('altro')"); p.wait_for_timeout(200)
    p.evaluate("document.querySelector('[data-guarda]').click()"); p.wait_for_timeout(300)
    assert "senza schermata" in p.inner_text("#guarda-ov"), "la riga di Altro deve aprire la domanda libera"
    p.click("[data-gd-prima]"); p.wait_for_timeout(900)
    assert p.evaluate("Guarda.stato().cat.nome") == "Notizie", p.evaluate("Guarda.stato().cat && Guarda.stato().cat.nome")
    # 7 spegnere il tasto rotondo
    p.evaluate("document.querySelector('[data-gd-opt=fab]').click()"); p.click("[data-gd-x]"); p.wait_for_timeout(200)
    assert not p.locator("#gd-fab").count(), "il tasto rotondo doveva sparire"
    assert not err, err[:2]
    print("OK guarda"); b.close()
