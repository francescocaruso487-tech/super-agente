# v378: se il modello locale è lento parte Internet dopo 15 s e vince chi arriva prima; se il locale risponde subito vince il locale.
# uso: server su 8983: cd docs && python3 -m http.server 8983
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Risposta da Internet."}]}}]})
INIT="localStorage.setItem('bib_auto','0');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_coll','false');"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8983/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate
    ev("Motore.imposta('home','locale')")
    # locale veloce
    ev("void (Locale.generaModo=async()=>({testo:'Risposta locale.',id:'x',nome:'Modello X',ruolo:'generale',saltati:[]}))")
    r=ev("assRispondi('ciao',{perTe:true,senzaStoria:true}).then(x=>x.testo)"); ok("locale" in r.lower() and "Internet" not in r, "locale veloce: risponde il telefono")
    # locale che non risponde mai
    ev("void (Locale.generaModo=()=>new Promise(()=>{}))")
    t0=pg.evaluate("Date.now()")
    r=ev("assRispondi('ciao',{perTe:true,senzaStoria:true}).then(x=>x.testo)"); dt=(pg.evaluate("Date.now()")-t0)/1000
    ok("Internet" in r and "lento" in r, f"locale lento: vince Internet e lo dichiara ({r[:60]!r})")
    ok(14<dt<25, f"l'attesa è di circa 15 secondi, non di minuti ({dt:.1f} s)")
    ok(not errs, f"nessun errore {errs[:2]}")
    b.close()
print("KO" if ko else "TUTTO OK"); raise SystemExit(ko)
