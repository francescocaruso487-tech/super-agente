# v276: analisi dei contratti (senza IA). Server: cd docs && python3 -m http.server 8912
import os, tempfile, json
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def pdf(nome, righe):
    d = tempfile.mkdtemp(); f = os.path.join(d, nome + ".pdf"); c = canvas.Canvas(f)
    for i, r in enumerate(righe): c.drawString(30, 780 - 16 * i, r)
    c.showPage(); c.save(); return f
TESTO = ("Il presente contratto ha durata di 24 mesi con decorrenza dal 01/03/2026 e scade il 28 febbraio 2028. Si rinnova tacitamente salvo disdetta con preavviso di 60 giorni. "
 "In caso di ritardo nella consegna e' dovuta una penale del 15% dell'importo di euro 12.500,00. Il committente versa una caparra confirmatoria di 2.000,00 euro. "
 "Il prestatore puo' modificare unilateralmente le condizioni economiche senza preavviso. Per ogni controversia e' competente il Foro di Milano. "
 "La responsabilita' del fornitore e' illimitata per ogni danno. Il pagamento avviene entro 30 giorni dalla fattura.")
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('bib_auto','0');localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'avvocato',team:[],titolo:'Contratto Neri',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:1,ult:'',compiti:[],fatti:[]}]));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8912/"); pg.wait_for_timeout(1800); ev = pg.evaluate
    R = ev("Contratti.analizza(" + json.dumps(TESTO) + ")")
    nomi = set(R["clausole"].keys())
    ok({"Penale", "Caparra", "Rinnovo automatico", "Foro competente", "Modifica unilaterale", "Manleva e responsabilità"} <= nomi, f"clausole riconosciute ({sorted(nomi)})")
    ds = [d["d"] for d in R["date"]]
    ok(ds == ["2026-03-01", "2028-02-28"], f"date lette in due formati e in ordine ({ds})")
    ok(sorted(x["v"] for x in R["importi"]) == [2000.0, 12500.0], f"importi ({[x['v'] for x in R['importi']]})")
    ok(any("60 giorni" in d["x"] for d in R["durate"]) and any("24 mesi" in d["x"] for d in R["durate"]), "preavviso e durata")
    ok(len(R["avvisi"]) >= 2, f"avvisi su formule sbilanciate ({len(R['avvisi'])})")
    ok("Recesso" in R["mancano"] and "Foro competente" not in R["mancano"], f"dice cosa non ha trovato ({R['mancano']})")
    # pannello, testo incollato
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300)
    ev("document.querySelector('[data-contratti]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ct-txt", TESTO); pg.click("[data-ct-vai]"); pg.wait_for_timeout(400)
    ok("Penale" in pg.inner_text("#ct-ov") and "28/02/2028" in pg.inner_text("#ct-ov"), "il pannello mostra clausole e date")
    # date -> compito solo dalle approvazioni
    pg.click("[data-ct-comp='0']"); pg.wait_for_timeout(300)
    ok(ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].compiti.length") == 0 and ev("JSON.parse(localStorage.getItem('ass_appr')||'{}').p?.length") == 1, "la data non scrive da sola: passa dalle approvazioni")
    ev("(async()=>{const a=JSON.parse(localStorage.getItem('ass_appr')).p[0]; await Approvazioni.decidi(a.id,true,'p1'); return 1})()"); pg.wait_for_timeout(500)
    c = ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].compiti")
    ok(len(c) == 1 and "01/03/2026" in c[0]["t"], f"approvata: compito nella pratica ({c})")
    # avvocato: testo mascherato
    ev("window.__q=[];DossierApi.rispondi=async(q,o)=>{__q.push({q,fig:o.fig});return {testo:'Penale: sbilanciata.',modello:'f'}};0")
    pg.fill("#ct-txt", TESTO + " Contattare mario@x.it per RSSMRA80A01B963X. La penale e' dovuta."); pg.click("[data-ct-vai]"); pg.wait_for_timeout(300)
    pg.click("[data-ct-avv]"); pg.wait_for_timeout(600)
    q = ev("__q")
    ok(len(q) == 1 and q[0]["fig"] == "avvocato" and "RSSMRA" not in q[0]["q"] and "mario@x.it" not in q[0]["q"], "una richiesta all'avvocato, senza dati personali")
    ok("sbilanciata" in pg.inner_text("#ct-ov"), "commento mostrato")
    # da un PDF della Biblioteca
    pg.click("[data-ct-x]"); ev("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.set_input_files("#bib-file", [pdf("Contratto fornitura", ["Il contratto scade il 15 giugno 2027. Per ogni controversia e' competente il Foro di Napoli.", "Si applica una penale di euro 500,00 per ogni giorno di ritardo."])])
    pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length>=1", timeout=60000); pg.evaluate("BIBLIO.chiudi()")
    ev("document.querySelector('[data-contratti]').click()"); pg.wait_for_timeout(600)
    pg.select_option("#ct-doc", index=1); pg.click("[data-ct-vai]"); pg.wait_for_timeout(600)
    t = pg.inner_text("#ct-ov")
    ok("15/06/2027" in t and "Foro competente" in t, "analizza un documento della Biblioteca")
    ok(not errs, f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else "KO: " + str(KO)); raise SystemExit(1 if KO else 0)
