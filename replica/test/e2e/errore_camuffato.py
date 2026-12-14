# v389: un messaggio di errore di un fornitore (saldo, crediti, quota) scritto come risposta NON è mai una risposta.
# Server: cd docs && python3 -m http.server 8997
import json, sys
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}
BAL="This request needs about $0.0055 available. That is more than your balance. [Complete a Quest](https://enter.pollinations.ai/quests) or [top up](https://enter.pollinations.ai/top-up). Pollinations openai/gpt-5.4-nano"
def pol(r):
    if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=H)
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"kimi"},{"id":"openai"}]},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":BAL}}]},headers=H)
def kilo(r):
    if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=H)
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"kilo-auto/free"}]},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta vera del tecnico."}}]},headers=H)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ass_pokey',JSON.stringify('pk_test'));localStorage.setItem('ass_libere','true')")
    ctx.route("https://gen.pollinations.ai/**",pol); ctx.route("https://api.kilo.ai/**",kilo)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8997/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate
    ok(ev("window.RX_ERRIA.test('This request needs about $0.0055 available. That is more than your balance.')"),"il riconoscitore vede il messaggio di saldo di Pollinations")
    ok(not ev("window.RX_ERRIA.test('Per la CILA serve la comunicazione al Comune e il pagamento dei diritti di segreteria.')"),"una risposta normale non viene scambiata per errore")
    r=ev("""async()=>{try{const x=await window.assRispondi('Ci siete?',{solo:'pollinations',perTe:true});return String(x.testo||'')}catch(e){return 'ERRORE:'+e.message}}""")
    ok("balance" not in r and "top up" not in r.lower() and "pollinations.ai" not in r,"il testo del saldo non diventa mai la risposta (%s)"%r[:60])
    sk=ev("JSON.parse(localStorage.getItem('ass_skip')||'{}')")
    ok("pollinations" in sk,"Pollinations viene messa da parte (silenzio fino a domani)")
    ok(ev("(window.IAInternet().find(x=>x.id==='pollinations')||{}).stato")=="saldo","il Gestore la mostra come «saldo insufficiente»")
    r2=ev("""async()=>{try{const x=await window.assRispondi('Ci siete?',{perTe:true});return String(x.testo||'')}catch(e){return 'ERRORE:'+e.message}}""")
    ok("balance" not in r2 and "top up" not in r2.lower(),"la richiesta normale parte dall'IA successiva senza testo tecnico (%s)"%r2[:60])
    ok(not errs,"nessun errore: %s"%errs[:1])
    b.close()
sys.exit(1 if KO else 0)
