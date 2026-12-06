# Prova di ogni tasto (idea «click-path-audit» di ECC): apre ogni scheda della pratica e ogni sezione dello Studio,
# preme UNO PER UNO tutti i pulsanti visibili e segnala quelli che fanno nascere un errore JavaScript.
# Le IA sono finte (risposta fissa), le finestre di conferma vengono annullate, niente viene cancellato. Server su docs/ alla porta 8793.
# Uso: python3 replica/test/e2e/ogni_tasto.py [-v]
import re, sys, time
from playwright.sync_api import sync_playwright
VERBOSO = "-v" in sys.argv
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
def oai(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    return r.fulfill(json={"choices": [{"message": {"content": "Risposta di prova. ESITO: CONFERMATO\n[]"}}]}, headers=H)
SALTA = ["data-ass-del", "data-ass-cdel", "data-compdel", "data-ass-importa", "data-ass-esporta", "data-ass-stop", "data-ass-word", "data-ass-zip", "data-ass-pdf", "data-ass-ics", "data-ass-scarica"]
KEY = "localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)))"
def log(*a):
    print(*a, flush=True)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(re.compile(r"^https?://(?!localhost)"), lambda r: r.abort())  # niente rete esterna, tranne le IA finte qui sotto
    ctx.route("https://openrouter.ai/**", oai)
    ctx.route("**/data/catasto/config.json", lambda r: r.fulfill(json={}))
    ctx.add_init_script("localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_voce','false');" + KEY + ";window.open=()=>null;")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.dismiss())
    pg.set_default_timeout(10000)
    pg.goto("http://localhost:8793/", wait_until="domcontentloaded"); pg.wait_for_timeout(1500); ev = pg.evaluate
    log("app caricata, versione", ev("window.VERSIONE_APP"))
    ev("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"(document.querySelector('{s}')||{{click(){{}}}}).click()"); pg.wait_for_timeout(300)
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit", "Prova tasti – Aversa"); c('[data-ass-crea]')
    pid = ev("JSON.parse(localStorage.ass_pratiche)[0].id"); log("pratica creata")
    def tasti():
        return ev("""(S)=>[...document.querySelectorAll('#studio-box button:not([disabled])')].filter(b=>b.offsetParent&&!S.some(a=>b.hasAttribute(a))).map(b=>{const a=[...b.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}="${x.value.replace(/"/g,'\\\\"')}"]`).join('');return {sel:a,txt:b.innerText.trim().slice(0,40)}}).filter(x=>x.sel)""", SALTA)
    rotti = []; provati = [0]
    def schermo(nome, apri):
        ev(KEY + "; window.aggiornaStudio()"); apri(); L = tasti(); visti = set(); t0 = time.time()
        log(f"{nome}: {len(L)} tasti")
        for t in L:
            if t["sel"] in visti or time.time() - t0 > 300: continue
            visti.add(t["sel"]); n = len(errs)
            if VERBOSO: log("  ·", t["sel"][:80])
            try: ev(f"document.querySelector('#studio-box {t['sel']}')?.click()"); pg.wait_for_timeout(120)
            except Exception as e: errs.append(str(e)[:160])
            provati[0] += 1
            if len(errs) > n: rotti.append((nome, t["txt"], t["sel"], errs[-1][:160]))
            ev(KEY); apri()
    torna = lambda: (c('[data-ass-chiudimp]'), c('[data-ass-studio]'))
    apriP = lambda: (torna(), c('[data-ass-prat]'), c(f'[data-ass-apri="{pid}"]'))
    apriP(); ptabs = list(dict.fromkeys(ev("[...document.querySelectorAll('[data-ptab]')].map(x=>x.dataset.ptab)") or []))
    log("schede della pratica:", ptabs)
    for t in ptabs: schermo("Pratica · " + t, lambda t=t: (apriP(), c(f'[data-ptab="{t}"]')))
    for nome, sel in [("Accoglienza", "[data-ass-acc]"), ("Pratiche", "[data-ass-prat]"), ("Rubrica", "[data-ass-rub]"), ("Calcoli", "[data-ass-calc]"), ("Incassi", "[data-ass-inc]"), ("Agenda", "[data-ass-age]"), ("Cervello", "[data-ass-cerv]")]:
        schermo(nome, lambda sel=sel: (torna(), c(sel)))
    log(f"tasti provati: {provati[0]}")
    for r in rotti: log("ROTTO:", r)
    log("errori JS:", errs[:10]); br.close()
sys.exit(1 if rotti else 0)
