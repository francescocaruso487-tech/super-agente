# v188 «nuovo cliente → incarico → problema» con le IA gratuite (che rispondono meno ordinate di Gemini):
# cliente, pratica, problema e messaggio devono restare salvati SEMPRE, anche se nessuna IA risponde.
# Server locale: cd docs && python3 -m http.server 8792
import json, sys
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*"}; S = {"giu": False}; KO = []; CORPI = []
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    if S["giu"]: return r.fulfill(status=429, json={"error": {"message": "Rate limit exceeded", "code": 429}}, headers=H)
    b = json.loads(r.request.post_data); tutto = json.dumps(b, ensure_ascii=False); q = b["messages"][-1]["content"]; CORPI.append(tutto)
    if "Conduci il COLLOQUIO" in q:  # le gratuite spesso NON rispondono in JSON
        txt = "Certo! Benvenuto in studio. Per la veranda serve una sanatoria; le farò alcune domande:\n1. In che anno è stata costruita?\n2. **Ha la planimetria catastale?**"
    elif "TITOLO DA PROGETTO" in tutto: txt = "Sanatoria veranda e vendita – Marcianise"
    else: txt = "Per vendere la casa serve prima regolarizzare la veranda.\n\n- **Fatto:** veranda abusiva da sanare prima della vendita\n**FATTO CLIENTE:** preferisce essere contattato al mattino"
    return r.fulfill(json={"choices": [{"message": {"content": txt}}], "usage": {"total_tokens": 500}}, headers=H)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','true');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));}"
STATO = """(()=>{const P=JSON.parse(localStorage.ass_pratiche||'[]'),C=JSON.parse(localStorage.ass_clienti||'[]');const p=P[P.length-1]||{};return {clienti:C.map(c=>c.nome+'|'+((c.profilo||[]).map(x=>x.t).join(';'))),titolo:p.titolo,note:p.note||'',fatti:(p.fatti||[]).map(f=>f.t),imm:p.imm||{},msgs:JSON.parse(localStorage['ass_p_'+p.id]||'[]')}})()"""
def ok(cond, cosa):
    print(("  ✓ " if cond else "  ✗ ") + cosa)
    if not cond: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def nuova(testo, giu=False):
        S["giu"] = giu
        ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
        ctx.route("https://openrouter.ai/**", orr); ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
        ctx.route("https://nominatim.openstreetmap.org/**", lambda r: r.fulfill(json=[], headers=H)); ctx.add_init_script(INIT)
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
        pg.evaluate("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(300)
        pg.fill("#ass-acc-in", testo); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(5000)
        return ctx, pg, errs
    print("1) scritto, IA gratuita che risponde a parole (niente JSON)")
    ctx, pg, errs = nuova("Buongiorno, sono un nuovo cliente, mi chiamo Giuseppe Esposito. Vi do l'incarico per la mia casa a Marcianise in via Roma 12: c'è una veranda abusiva da sanare e devo vendere la casa.")
    st = pg.evaluate(STATO); u = [m for m in st["msgs"] if m["r"] == "u"]
    ok(any(c.startswith("Giuseppe Esposito") for c in st["clienti"]), "cliente in rubrica")
    ok(st["imm"].get("comune") == "Marcianise", f"Comune Marcianise (non Roma della via): {st['imm'].get('comune')}")
    ok("veranda abusiva" in st["note"], "richiesta nelle note della pratica")
    ok(any("veranda" in f for f in st["fatti"]), "problema nella memoria della pratica")
    ok(any("veranda abusiva da sanare prima della vendita" in f for f in st["fatti"]), "riga «- **Fatto:**» letta anche se scritta storta")
    ok(any("mattino" in c for c in st["clienti"]), "FATTO CLIENTE nel profilo del cliente")
    ok(len(u) >= 1 and "Giuseppe" in u[0]["t"], "messaggio del cliente salvato in chat")
    ok(any(m.get("t", "").startswith("❓ In che anno") for m in st["msgs"] if isinstance(m.get("t"), str)), "domande del colloquio prese dal testo")
    ok(not any(m.get("att") or m.get("nr") for m in u), "nessun messaggio rimasto «in attesa»")
    print("1b) discorso lungo come su WhatsApp: le cose dette all'inizio restano in memoria")
    pid = pg.evaluate("JSON.parse(localStorage.ass_pratiche).slice(-1)[0].id")
    pg.evaluate(f"""(()=>{{const M=JSON.parse(localStorage['ass_p_{pid}']);M.push({{r:'u',t:'La veranda è di 18 metri quadri, chiusa nel 2004',d:Date.now()}});for(let i=0;i<10;i++){{M.push({{r:'u',t:'Messaggio di passaggio '+i,d:Date.now()}});M.push({{r:'a',fig:'geometra',t:'Risposta '+i,d:Date.now()}});}}localStorage['ass_p_{pid}']=JSON.stringify(M);}})()""")
    pg.reload(); pg.wait_for_timeout(1500); pg.evaluate(f"vaiTab('studio');aggiornaStudio();apriPraticaStudio('{pid}')"); pg.wait_for_timeout(400)
    pg.evaluate("(()=>{const p=JSON.parse(localStorage.ass_pratiche).slice(-1)[0];})()")
    n0 = len(CORPI); pg.fill("#ass-in", "E per quella cosa di cui le parlavo all'inizio, quanto costa?")
    pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(3000)
    nuovi = CORPI[n0:]
    ok(any("18 metri quadri" in c and "DISCORSO PRECEDENTE" in c for c in nuovi), "il messaggio di 20 messaggi fa arriva ancora all'IA")
    ok(any("È UNA CHAT VERA" in c for c in nuovi), "regole da chat (ricollegare, non ripetere) nelle istruzioni")
    ok(not errs, f"nessun errore JS {errs}"); ctx.close()
    print("2) dettato a voce, tutto minuscolo e senza punteggiatura")
    ctx, pg, errs = nuova("buongiorno sono un nuovo cliente mi chiamo giuseppe esposito vi do l incarico per la mia casa a marcianise in via roma 12 c è una veranda abusiva da sanare")
    st = pg.evaluate(STATO)
    ok(any(c.startswith("Giuseppe Esposito") for c in st["clienti"]), f"nome riconosciuto anche minuscolo: {st['clienti']}")
    ok(any("veranda" in f and "nuovo cliente" not in f for f in st["fatti"]), f"problema senza la presentazione: {st['fatti'][:1]}")
    ok(not errs, "nessun errore JS"); ctx.close()
    print("3) nessuna IA risponde (limiti gratuiti finiti)")
    ctx, pg, errs = nuova("Buongiorno, sono un nuovo cliente, mi chiamo Anna De Luca. Vi do l'incarico per il capannone a Caserta: devo fare la SCIA antincendio.", giu=True)
    st = pg.evaluate(STATO); u = [m for m in st["msgs"] if m["r"] == "u"]
    ok(any(c.startswith("Anna De Luca") for c in st["clienti"]), "cliente salvato anche senza IA")
    ok("SCIA antincendio" in st["note"] and any("SCIA" in f for f in st["fatti"]), "problema salvato anche senza IA")
    ok(st["titolo"] and "nuovo cliente" not in st["titolo"].lower() and "SCIA" in st["titolo"], f"titolo di riserva sensato: {st['titolo']}")
    ok(len(u) == 1 and u[0].get("nr"), "messaggio salvato e segnato «senza risposta»")
    ok(pg.locator("[data-ass-riprova]").count() == 1, "tasto 🔁 Riprova visibile")
    ok("salvato" in pg.evaluate("document.querySelector('.ass-err')?.innerText||''"), "avviso: il messaggio è salvato")
    pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    st2 = pg.evaluate(STATO); ok(any(m["r"] == "u" for m in st2["msgs"]), "dopo aver riaperto l'app il messaggio c'è ancora")
    S["giu"] = False; pid = pg.evaluate("JSON.parse(localStorage.ass_pratiche).slice(-1)[0].id")
    pg.evaluate("localStorage.removeItem('ass_skip')"); pg.evaluate(f"apriPraticaStudio('{pid}')"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-ass-riprova]').click()"); pg.wait_for_timeout(3000)
    st = pg.evaluate(STATO); u = [m for m in st["msgs"] if m["r"] == "u"]
    ok(len(u) == 1 and not u[0].get("nr") and st["msgs"][-1]["r"] == "a", "Riprova: risposta arrivata, nessun doppione")
    ok(not errs, f"nessun errore JS {errs}"); ctx.close()
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
