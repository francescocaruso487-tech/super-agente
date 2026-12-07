# v206: questo test prova il giro automatico dei colleghi, che ora è facoltativo («Colleghi da soli: sì», ass_entrano)
# v190: l'«Opportunità» della regia non resta un banner da interpretare: il tecnico la sviluppa da solo come proposta concreta.
# Anche: JSON della regia scritto storto (```json, virgola in più) letto lo stesso. Server: cd docs && python3 -m http.server 8792
import json, sys
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*"}; KO = []; log = []
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    tutto = r.request.post_data
    if "Sei la REGIA" in tutto: log.append("regia"); txt = '```json\n{"subito":[],"dopo":[],"opportunita":"Usare il bonus ristrutturazioni al 50% sulla sanatoria con lavori: risparmio di circa 4.000 euro","opp_chi":"commercialista",}\n```'
    elif "Sviluppala TU" in tutto: log.append("proposta"); txt = "👉 La mia proposta: facciamo i lavori con detrazione al 50%. Risparmio stimato 4.000 € in 10 anni. Primo passo: preparo io l'elenco spese ammesse."
    elif "TITOLO DA PROGETTO" in tutto: txt = "Sanatoria veranda – Caserta"
    else: log.append("risposta"); txt = "Per la veranda serve la sanatoria (accertamento di conformità).\n\n👉 La mia proposta: partiamo dal rilievo."
    return r.fulfill(json={"choices": [{"message": {"content": txt}}], "usage": {"total_tokens": 300}}, headers=H)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','true');localStorage.setItem('ass_entrano','true');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));}"
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route("https://openrouter.ai/**", orr); ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500)); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in", "Sono Paolo Verdi, ho una veranda abusiva a Caserta: come posso sanarla?")
    pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(7000)
    M = pg.evaluate("(()=>{const P=JSON.parse(localStorage.ass_pratiche);const p=P[P.length-1];return JSON.parse(localStorage['ass_p_'+p.id]||'[]')})()")
    print("  chiamate:", log)
    ok("regia" in log and "proposta" in log, "la regia trova l'opportunità e il tecnico la sviluppa da solo (senza tocchi)")
    pr = [m for m in M if m.get("r") == "a" and "proposta dello studio" in (m.get("intervento") or "")]
    ok(len(pr) == 1 and pr[0].get("fig") == "commercialista", f"proposta scritta dal tecnico giusto: {[m.get('fig') for m in pr]}")
    ok(any(m.get("opp") for m in M), "JSON della regia scritto storto letto lo stesso")
    txt = pg.evaluate("document.querySelector('.ass-opp')?.innerText||''")
    ok("Opportunità" in txt and "sviluppata qui sotto" in txt, f"banner chiaro: {txt[:90]}")
    ok(not errs, f"nessun errore JS {errs}")
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
