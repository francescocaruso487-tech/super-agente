# v210: memoria a strati (idea da billion-context). Pratica lunga (40 messaggi): i 20 più vecchi diventano un riassunto
# («archivista», chiamata leggera), il prompt dopo contiene la STORIA A STRATI; una domanda su una cosa detta all'inizio
# ritrova il passaggio esatto (PASSAGGI RITROVATI). Nomi veri mai all'IA. Server: cd docs && python3 -m http.server 8811
import json, sys
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*"}; KO = []; chiamate = []
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    tutto = r.request.post_data or ""; chiamate.append(tutto)
    if "archivista" in tutto: txt = "- Rilievo fatto il 3 marzo\n- Il pozzetto di ispezione va spostato di 2 metri\n- In sospeso: visura catastale"
    elif "TITOLO DA PROGETTO" in tutto: txt = "CILA bagno – Aversa"
    else: txt = "Va bene, procediamo come deciso."
    return r.fulfill(json={"choices": [{"message": {"content": txt}}], "usage": {"total_tokens": 200}}, headers=H)
msgs = []
for i in range(40):
    t0 = 1_700_000_000_000 + i * 60_000
    if i == 2: msgs.append({"r": "u", "t": "Mario Rossi dice che il pozzetto di ispezione del bagno va spostato di due metri verso il cortile", "d": t0})
    elif i % 2 == 0: msgs.append({"r": "u", "t": f"Domanda numero {i} sulla pratica", "d": t0})
    else: msgs.append({"r": "a", "fig": "geometra", "t": f"Risposta numero {i}: tutto in ordine.", "d": t0})
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');"
        "localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_parere','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));"
        "localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Rossi',cf:'RSSMRA70C12B963X'}]));"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['geometra'],cliente:'c1',titolo:'Mario Rossi – CILA bagno',titAuto:1,note:'',stato:'aperta',creata:1,agg:1,n:40,ult:''}]));"
        f"localStorage.setItem('ass_p_p1',JSON.stringify({json.dumps(msgs)}));}}")
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
def invia(pg, testo):
    pg.fill("#ass-in", testo); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route("https://openrouter.ai/**", orr); ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500)); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8811/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ass-fig=geometra]')?.click()"); pg.wait_for_timeout(300)
    pg.evaluate("[...document.querySelectorAll('[data-ass-apri]')].forEach(b=>b.dataset.assApri==='p1'&&b.click())"); pg.wait_for_timeout(400)
    invia(pg, "Dove avevamo detto di spostare il pozzetto di ispezione?"); pg.wait_for_timeout(4000)
    prima = [c for c in chiamate if "Dove avevamo detto" in c]
    ok(prima and "PASSAGGI RITROVATI" in prima[-1] and "pozzetto di ispezione del bagno" in prima[-1], "la domanda ritrova il passaggio esatto detto all'inizio")
    pg.wait_for_timeout(9000)
    arch = [c for c in chiamate if "archivista" in c]
    ok(len(arch) >= 1, f"i messaggi vecchi vengono riassunti in background ({len(arch)} chiamata/e leggere)")
    S = pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].strati||[]")
    ok(len(S) >= 1 and S[0]["n"] == 20 and "pozzetto" in S[0]["t"], f"strato salvato nella pratica: {[(s['n'], s['liv']) for s in S]}")
    M = pg.evaluate("JSON.parse(localStorage.ass_p_p1).length")
    ok(M >= 42, f"nessun messaggio cancellato ({M})")
    invia(pg, "Riepiloga a che punto siamo"); pg.wait_for_timeout(4000)
    dopo = [c for c in chiamate if "Riepiloga a che punto" in c]
    ok(dopo and "STORIA DELLA PRATICA A STRATI" in dopo[-1] and "visura catastale" in dopo[-1], "il prompt successivo contiene la storia a strati")
    ok(dopo and dopo[-1].count("Domanda numero") < prima[-1].count("Domanda numero"), "si manda meno testo vecchio di prima")
    ok(not any("Mario Rossi" in c or "RSSMRA" in c for c in chiamate), "nessun nome vero mandato all'IA")
    pg.evaluate("localStorage.setItem('ass_strati','false')")
    invia(pg, "Dove va il pozzetto di ispezione?"); pg.wait_for_timeout(4000)
    off = [c for c in chiamate if "Dove va il pozzetto" in c]
    ok(off and "PASSAGGI RITROVATI" not in off[-1] and "A STRATI" not in off[-1], "con «Memoria a strati: no» si torna a come prima")
    ok(not errs, f"nessun errore JS {errs}")
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
