# v457: «Guarda questa schermata» (docs/guarda.js): testo della schermata, dati personali coperti PRIMA dell'invio, risposta, voce a pressione lunga. Server: cd docs && python3 -m http.server 8957
import os, json
from playwright.sync_api import sync_playwright
CL = [{"id": "c1", "tipo": "privato", "nome": "Mario Rossi", "cf": "RSSMRA80A01F839X", "tel": "3331234567", "email": "mario.rossi@example.com", "indirizzo": "Via Garibaldi 12 Caserta"}, {"id": "c2", "tipo": "privato", "nome": "Nicolò Esposito"}]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); err = []
    c.add_init_script("localStorage.setItem('bib_auto','0'); localStorage.setItem('guarda_mani','0'); localStorage.setItem('ass_clienti', %s);" % json.dumps(json.dumps(CL)))
    p = c.new_page(); p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8957/"); p.wait_for_timeout(1800)
    # IA, voce e microfono finti: la voce finta avvisa inizio e fine come un telefono vero; il microfono finto si pilota dalla prova
    p.evaluate("""() => { window.__q = []; window.assRispondi = async (q, o) => { window.__q.push(q); window.__o = o; return { testo: '**Controlla** la scadenza. Poi chiama il cliente. Infine salva la pratica.' }; };
      window.__voce = []; window.__muta = false; window.__annulla = 0; const S = window.speechSynthesis;
      S.speak = (u) => { if (window.__muta) return; window.__voce.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); setTimeout(() => u.onend && u.onend({}), 30); }, 10); }; S.cancel = () => { window.__annulla++; }; S.resume = () => {};
      window.__recs = []; window.webkitSpeechRecognition = window.SpeechRecognition = class { start() { this.vivo = true; window.__recs.push(this); } stop() { this.abort(); } abort() { this.vivo = false; window.__ab = (window.__ab || 0) + 1; }
        dici(t) { this.onresult({ results: [[{ transcript: t }]] }); this.vivo = false; setTimeout(() => this.onend && this.onend(), 5); } tace(e) { this.vivo = false; if (e) this.onerror({ error: e }); setTimeout(() => this.onend && this.onend(), 5); } }; }""")
    ultimo = lambda: p.evaluate("window.__recs[window.__recs.length-1] ? 1 : 0") and "window.__recs[window.__recs.length-1]"
    assert p.is_visible("#gd-fab"), "manca il tasto rotondo"
    p.evaluate("() => { const d = document.createElement('div'); d.id = 'gd-prova'; d.textContent = 'Pratica sanatoria. Cliente Mario Rossi, tel 3331234567, CF RSSMRA80A01F839X, mario.rossi@example.com, Via Garibaldi 12 Caserta. Scadenza 30 giorni. Chiama Nicolò allo 0823 456789 in Corso Umberto 45. Chiave sk-abcdefghijklmnopqrstuvwxyz0123456789.'; document.querySelector('#tab-home').appendChild(d); }")
    # 1 un tocco: il tecnico si accende e ascolta
    p.click("#gd-fab"); p.wait_for_timeout(300)
    assert p.evaluate("Guarda.stato().attivo") and p.evaluate("document.querySelector('#gd-fab').classList.contains('gd-on')"), "un tocco deve accendere il tecnico"
    assert p.evaluate("window.__recs.length") == 1 and p.evaluate("window.__recs[0].vivo"), "non ascolta"
    assert not p.is_visible("#guarda-ov"), "un tocco non deve aprire il pannello"
    # 2 parli: domanda con la schermata coperta, risposta PARLATA per intero, poi riascolta da solo
    p.evaluate("window.__recs[0].dici('che scadenza ha Mario Rossi')"); p.wait_for_timeout(1200)
    q = p.evaluate("window.__q[0]"); assert q and all(x not in q for x in ("Rossi", "Mario", "Nicolò", "0823 456789", "Corso Umberto", "abcdefghijklmnopqrstuvwxyz0123456789", "RSSMRA80A01F839X")) and "Scadenza 30 giorni" in q, q
    voce = p.evaluate("window.__voce"); assert len(voce) >= 1 and "Controlla" in " ".join(voce) and "salva la pratica" in " ".join(voce), "la risposta non è stata letta per intero: %s" % voce
    assert "**" not in p.inner_text("#gd-bolla") and "Controlla" in p.inner_text("#gd-bolla"), "la risposta deve restare scritta"
    assert p.evaluate("window.__recs.length") == 2 and p.evaluate("window.__recs[1].vivo"), "dopo la risposta deve riascoltare da solo"
    # 3 «basta» lo spegne
    p.evaluate("window.__recs[1].dici('basta')"); p.wait_for_timeout(300)
    assert not p.evaluate("Guarda.stato().attivo") and "Spento" in p.inner_text("#gd-bolla")
    # 4 se la voce del telefono non parte lo dice, non resta zitto in silenzio
    p.evaluate("window.__muta = true; window.__q = []"); p.click("#gd-fab"); p.wait_for_timeout(300)
    p.evaluate("window.__recs[window.__recs.length-1].dici('cosa guardo?')"); p.wait_for_timeout(6200)
    assert "non è partita" in p.inner_text("#gd-bolla"), p.inner_text("#gd-bolla")
    p.evaluate("window.__muta = false")
    # 5 tre silenzi lo spengono; un tocco mentre ascolta lo ferma subito
    p.click("#gd-fab"); p.wait_for_timeout(300); assert not p.evaluate("Guarda.stato().attivo"), "il tocco doveva spegnere"
    assert p.evaluate("window.__ab") >= 1, "il microfono doveva fermarsi"
    p.click("#gd-fab"); p.wait_for_timeout(300)
    for k in range(3): p.evaluate("window.__recs[window.__recs.length-1].tace('no-speech')"); p.wait_for_timeout(700)
    assert not p.evaluate("Guarda.stato().attivo") and "Non ti sento" in p.inner_text("#gd-bolla"), p.inner_text("#gd-bolla")
    # 6 pressione lunga: impostazioni e domanda scritta, con la schermata coperta
    box = p.locator("#gd-fab").bounding_box(); p.mouse.move(box["x"] + 20, box["y"] + 20); p.mouse.down(); p.wait_for_timeout(800); p.mouse.up(); p.wait_for_timeout(400)
    assert p.is_visible("#guarda-ov") and not p.evaluate("Guarda.stato().attivo"), "la pressione lunga deve aprire le impostazioni"
    p.evaluate("document.querySelector('#guarda-ov .gd-det').open = true"); sicuro = p.evaluate("Guarda.stato().cat.sicuro")
    assert "Scadenza 30 giorni" in sicuro, sicuro[:200]
    for x in ("Rossi", "Mario", "3331234567", "RSSMRA80A01F839X", "example.com", "Garibaldi", "Nicolò", "0823 456789", "Corso Umberto", "abcdefghijklmnopqrstuvwxyz0123456789"):
        assert x not in sicuro, "dato personale non coperto: " + x + " → " + sicuro[:300]
    p.evaluate("window.__q = []; window.__voce = []"); p.fill("#gd-q", "Che scadenza ha Mario Rossi?"); p.click("[data-gd-chiedi]"); p.wait_for_timeout(500)
    q = p.evaluate("window.__q[0]"); assert q and "Rossi" not in q and "Mario" not in q and "Scadenza 30 giorni" in q, q
    assert "Controlla la scadenza" in p.inner_text("#guarda-ov .gd-testo") and "**" not in p.inner_text("#guarda-ov .gd-testo")
    p.click("[data-gd-leggi]"); p.wait_for_timeout(900); assert "salva la pratica" in " ".join(p.evaluate("window.__voce")), "il pannello non legge a voce"
    # 7 senza maschera niente parte
    p.evaluate("window.__m = window.assMascheraTutto; window.assMascheraTutto = undefined; window.__n = window.__q.length"); p.click("[data-gd-chiedi]"); p.wait_for_timeout(300)
    assert p.evaluate("window.__q.length") == p.evaluate("window.__n"), "è partito qualcosa senza maschera!"
    p.evaluate("window.assMascheraTutto = window.__m"); p.click("[data-gd-x]"); p.wait_for_timeout(200); assert not p.is_visible("#guarda-ov")
    # 8 modalità riservata: risponde solo l'IA del telefono (chatD)
    p.evaluate("localStorage.setItem('ass_riservato','true')"); p.click("#gd-fab"); p.wait_for_timeout(300)
    p.evaluate("window.__recs[window.__recs.length-1].dici('ciao')"); p.wait_for_timeout(800); assert p.evaluate("window.__o && window.__o.chatD") is True, "riservato ignorato"
    p.click("#gd-fab"); p.evaluate("localStorage.removeItem('ass_riservato')")
    # 9 dalla riga di Altro: domanda libera + «Guarda la schermata di prima»
    p.evaluate("vaiTab('novita')"); p.wait_for_timeout(200); p.evaluate("vaiTab('altro')"); p.wait_for_timeout(200)
    p.evaluate("document.querySelector('[data-guarda]').click()"); p.wait_for_timeout(300)
    assert "senza schermata" in p.inner_text("#guarda-ov"), "la riga di Altro deve aprire la domanda libera"
    p.click("[data-gd-prima]"); p.wait_for_timeout(900)
    assert p.evaluate("Guarda.stato().cat.nome") == "Notizie", p.evaluate("Guarda.stato().cat && Guarda.stato().cat.nome")
    # 10 spegnere il tasto rotondo
    p.evaluate("document.querySelector('[data-gd-opt=fab]').click()"); p.click("[data-gd-x]"); p.wait_for_timeout(200)
    assert not p.locator("#gd-fab").count(), "il tasto rotondo doveva sparire"
    assert not err, err[:2]
    print("OK guarda"); b.close()
