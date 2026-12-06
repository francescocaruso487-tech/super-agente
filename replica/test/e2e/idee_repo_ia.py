# v187: idee dai repo freellmapi, free-claude-code, ponytail, graphify.
# LLM7 senza chiave, giro che impara, lavori leggeri senza OpenRouter, più chiavi per la stessa IA, richieste più corte, mappa dei collegamenti.
# Server locale su docs/ alla porta 8794:  (cd docs && python3 -m http.server 8794)
import json, time
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
log = []; S = {"groq1": "429"}
ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
def mk(nome):
    def f(r):
        if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
        if r.request.method == "GET":
            if nome == "openrouter": return r.fulfill(json={"data": [{"id": "qwen/qwen3-235b:free", "name": "Qwen3", "context_length": 128000, "architecture": {"output_modalities": ["text"]}}]}, headers=H)
            return r.fulfill(status=404, json={}, headers=H)
        b = json.loads(r.request.post_data); au = r.request.headers.get("authorization", "")
        log.append({"n": nome, "m": b["model"], "au": au, "msgs": b["messages"]})
        if nome == "kilo": return r.abort("failed")  # Kilo bloccata dal browser: l'app la salta
        if nome == "groq" and au.endswith("1111") and S["groq1"] == "429": return r.fulfill(status=429, json={"error": {"message": "Rate limit reached: tokens per day (TPD)"}}, headers=H)
        sysm = (b["messages"][0] or {}).get("content", "")
        txt = '[{"id":"geometra","perche":"pratiche"},{"id":"ingegnere","perche":"strutture"}]' if "COORDINATORE di uno studio professionale" in sysm else f"Risposta di {nome}."
        return r.fulfill(json={"choices": [{"message": {"content": txt}}], "usage": {"total_tokens": 50}}, headers=H)
    return f
lungo = "Testo molto lungo della risposta precedente. " * 80
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": 1, "n": 2, "creata": 1, "cliente": "c1", "imm": {"comune": "Caserta"},
       "vant": {"voci": [{"tit": "Bonus ristrutturazioni 50%", "quanto": "50%", "perche": "lavori in casa", "ctrl": "ok"}, {"tit": "Conto Termico 3.0", "perche": "caldaia"}], "t": 1}},
      {"id": "p2", "titolo": "Bianchi – APE e infissi", "fig": "ingegnere", "stato": "aperta", "agg": 1, "n": 1, "creata": 1, "cliente": "c2", "imm": {"comune": "Caserta"},
       "vant": {"voci": [{"tit": "Bonus ristrutturazioni 50%", "quanto": "50%", "perche": "infissi", "ctrl": "dubbio"}], "t": 1}},
      {"id": "p3", "titolo": "Verdi – vecchia SCIA", "fig": "geometra", "stato": "chiusa", "agg": 1, "n": 1, "creata": 1, "cliente": "c3", "imm": {"comune": "Aversa"}}]
CL = [{"id": "c1", "nome": "Mario Rossi"}, {"id": "c2", "nome": "Lucia Bianchi"}, {"id": "c3", "nome": "Gino Verdi"}]
MSG = [{"r": "u", "t": "Ciao", "d": 1}, {"r": "a", "fig": "geometra", "t": lungo, "d": 2}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def nuovo(extra):
        ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
        for host, nome in [("api.llm7.io", "llm7"), ("api.kilo.ai", "kilo"), ("oai.endpoints.kepler.ai.cloud.ovh.net", "ovh"), ("api.groq.com", "groq"), ("api.sambanova.ai", "sambanova"), ("openrouter.ai", "openrouter")]:
            ctx.route(f"https://{host}/**", mk(nome))
        ctx.route("https://generativelanguage.googleapis.com/**", lambda r: (log.append({"n": "google"}), r.fulfill(status=500)))
        ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + extra + "}")
        pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("http://localhost:8794/"); pg.wait_for_timeout(1500)
        pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(400)
        return ctx, pg, errs
    def clic(pg, s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(500)
    def chiedi(pg, q):
        n = len(log); pg.fill("#ass-in", q); clic(pg, "[data-ass-invia]"); pg.wait_for_timeout(2500); return log[n:]

    # 1) LLM7 senza chiave (Kilo bloccata dal browser), con la chiave finta «unused»; la voce «mani libere» non spegne più le IA senza chiave
    ctx, pg, errs = nuovo("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_pratiche',JSON.stringify(%s));localStorage.setItem('ass_clienti',JSON.stringify(%s));localStorage.setItem('ass_p_p1',JSON.stringify(%s));" % (json.dumps(PR), json.dumps(CL), json.dumps(MSG)))
    check(pg.evaluate("localStorage.getItem('ass_libere')") is None, "vecchio ass_libere=false (messo dalla voce) tolto una volta: le IA senza chiave tornano attive")
    clic(pg, '[data-ass-vaip="p1"]')
    L = chiedi(pg, "Serve la CILA per spostare il lavandino?")
    nomi = [x["n"] for x in L]
    check("llm7" in nomi and nomi.index("llm7") > nomi.index("kilo") if "kilo" in nomi else "llm7" in nomi, "Kilo bloccata, risponde LLM7 (%s)" % nomi)
    l7 = [x for x in L if x["n"] == "llm7"]
    check(bool(l7) and l7[0]["au"] == "Bearer unused", "LLM7 chiamata senza account con «Bearer unused»")
    check("google" not in nomi, "Gemini non chiamata")
    # 5) richieste più corte: il vecchio messaggio lungo della chat arriva accorciato, la domanda intera
    m = l7[0]["msgs"] if l7 else []
    vecchio = [x for x in m if x["role"] == "assistant"]
    check(bool(vecchio) and "[…accorciato…]" in vecchio[0]["content"] and len(vecchio[0]["content"]) < 1600, "messaggio vecchio accorciato (%d caratteri)" % (len(vecchio[0]["content"]) if vecchio else -1))
    check(m and m[-1]["content"].endswith("Serve la CILA per spostare il lavandino?"), "domanda nuova intera")
    check((pg.evaluate("JSON.parse(localStorage.ass_corto_ris||'{}')").get("tot") or 0) > 1000, "testo risparmiato contato")
    check(pg.evaluate("Object.keys(JSON.parse(localStorage.ass_voti||'{}'))") and "llm7" in pg.evaluate("Object.keys(JSON.parse(localStorage.ass_voti||'{}'))"), "voti registrati")
    # 6) mappa dei collegamenti
    clic(pg, "[data-rete]")
    check(pg.locator("#rete-ov .rt-svg").count() == 1, "mappa aperta")
    n_nodi = pg.locator("#rete-ov g.rt-n").count()
    check(n_nodi == 7, "nodi delle pratiche in corso: 2 pratiche, 2 clienti, 1 comune, 2 vantaggi (%d)" % n_nodi)
    sp = pg.locator(".rt-spunti").inner_text() if pg.locator(".rt-spunti").count() else ""
    check("Bonus ristrutturazioni" in sp and "vale per 2 pratiche" in sp and "2 pratiche in questo comune" in sp, "collegamenti da sfruttare")
    pg.locator("#rete-ov").screenshot(path="replica/screens/mappa_collegamenti.png")
    clic(pg, '#rete-ov [data-rt-n^="v:bonus"]')
    det = pg.locator(".rt-det").inner_text()
    check("ricontrollato" in det and "in dubbio" in det, "il dettaglio dice da dove viene ogni collegamento")
    pg.locator("#rete-ov").screenshot(path="replica/screens/mappa_dettaglio.png")
    clic(pg, '#rete-ov [data-rt-n="c:c2"]'); clic(pg, '#rete-ov [data-rt-n="p:p2"]'); clic(pg, "[data-rt-apri]")
    check(pg.locator("#rete-ov").count() == 0 and "Bianchi" in pg.locator("#studio-box").inner_text()[:600], "«Apri la pratica» porta alla pratica nello Studio")
    clic(pg, "[data-rete]"); clic(pg, '[data-rt-tutte="1"]')
    check(pg.locator("#rete-ov g.rt-n").count() == 10, "con le archiviate: 3 nodi in più")
    clic(pg, "[data-rt-x]")
    check(not errs, "nessun errore JS (%s)" % errs[:2]); ctx.close()

    # 2-4) giro che impara, lavori leggeri senza OpenRouter, seconda chiave Groq
    S["groq1"] = "429"; log.clear()
    ctx, pg, errs = nuovo("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_okey',JSON.stringify('sk-or-'+'o'.repeat(30)));localStorage.setItem('ass_gkey',JSON.stringify('gsk_'+'g'.repeat(26)+'1111'));localStorage.setItem('ass_skey',JSON.stringify('sn-'+'s'.repeat(30)));"
        "localStorage.setItem('ass_voti',JSON.stringify({groq:[[0,0,Date.now()],[0,0,Date.now()],[0,0,Date.now()]],sambanova:[[1,900,Date.now()],[1,800,Date.now()]]}));")
    # seconda chiave Groq dal pannello: «➕ Aggiungi un'altra chiave»
    clic(pg, "[data-ass-imp]")
    check(pg.locator('[data-ass-kpiu="gkey"]').count() == 1, "tasto «Aggiungi un'altra chiave» sulla scheda Groq")
    clic(pg, '[data-ass-kpiu="gkey"]'); pg.fill("#ass-piu-gkey", "gsk_" + "h" * 26 + "2222"); clic(pg, "[data-ass-salva]")
    check(pg.evaluate("JSON.parse(localStorage.ass_piu||'{}').gkey") == ["gsk_" + "h" * 26 + "2222"], "seconda chiave salvata")
    check("Chiave n. 2" in pg.locator(".ass-box").inner_text(), "la scheda mostra la chiave n. 2")
    pg.screenshot(path="replica/screens/seconda_chiave.png", full_page=True)
    clic(pg, "[data-ass-chiudimp]")
    clic(pg, '[data-ass-fig="geometra"]'); clic(pg, "[data-ass-nuovap]"); pg.fill("#ass-tit", "Prova giro"); clic(pg, "[data-ass-crea]")
    L = chiedi(pg, "Che pratica serve per una tettoia?")
    check(L and L[0]["n"] == "openrouter", "domanda normale: OpenRouter per prima (%s)" % [x["n"] for x in L])
    # OpenRouter occupata: dopo di lei la più affidabile (SambaNova) prima di Groq che ha sbagliato
    pg.evaluate("localStorage.setItem('ass_skip',JSON.stringify({openrouter:Date.now()+36e5}))")
    L = chiedi(pg, "E un soppalco?")
    check(L and L[0]["n"] == "sambanova", "giro che impara: SambaNova (voti buoni) prima di Groq (%s)" % [x["n"] for x in L])
    # SambaNova occupata: Groq chiave 1 finita per oggi → passa alla chiave 2
    pg.evaluate("localStorage.setItem('ass_skip',JSON.stringify({openrouter:Date.now()+36e5,sambanova:Date.now()+36e5}))")
    L = chiedi(pg, "E una veranda?")
    g = [x["au"][-4:] for x in L if x["n"] == "groq"]
    ult = pg.evaluate("(()=>{const a=[...document.querySelectorAll('.ass-a')].pop();return a?a.closest('.ass-m,.ass-msg,div').parentElement.innerText:''})()")
    check("1111" in g and g[-1] == "2222" and "Risposta di groq" in ult, "Groq: chiave 1 finita, risponde la chiave 2 (%s)" % g)
    # lavoro leggero (il coordinatore sceglie i colleghi della riunione): niente OpenRouter
    pg.evaluate("localStorage.removeItem('ass_skip')"); n = len(log)
    pg.fill("#ass-in", "Riunione su una sanatoria con tettoia"); clic(pg, "[data-ass-riunione]"); pg.wait_for_timeout(3000)
    first = log[n] if len(log) > n else {}
    check(first.get("n") in ("sambanova", "groq"), "lavoro leggero: il coordinatore non usa OpenRouter (%s)" % first.get("n"))
    check(any(x["n"] == "openrouter" for x in log[n + 1:]), "i pareri della riunione usano OpenRouter")
    clic(pg, "[data-ass-studio]"); clic(pg, "[data-ass-uso]")
    u = pg.locator(".ass-usobox").inner_text()
    check("Chi risponde meglio" in u and "SambaNova" in u and "Giro che impara" in u and "Richieste più corte" in u, "pannello consumi con i voti e gli interruttori")
    pg.locator(".ass-voti").screenshot(path="replica/screens/voti_ia.png")
    check(not errs, "nessun errore JS (%s)" % errs[:2])
    br.close()
print("TUTTO OK" if ok else "QUALCOSA NON VA"); assert ok
