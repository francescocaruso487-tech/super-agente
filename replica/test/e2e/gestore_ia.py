# v264: Altro → IA sul telefono. Locale (web-llm) è simulato: il browser di prova non ha la scheda grafica.
# Server: cd docs && python3 -m http.server 8903
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());}"
FINTO = """(()=>{
 const L=window.Locale; window.__tolti=[]; window.__scelti=[]; window.__dentro={'Qwen3.5-4B-q4f16_1-MLC':true,'gemma-4-E2B-it-q4f16_1-MLC':true,'Llama-3.2-3B-Instruct-q4f16_1-MLC':true}; let uso='Qwen3.5-4B-q4f16_1-MLC';
 L.inMemoria=async()=>({...window.__dentro}); L.webgpu=()=>true; ['Qwen3.5-4B-q4f16_1-MLC','gemma-4-E2B-it-q4f16_1-MLC','Llama-3.2-3B-Instruct-q4f16_1-MLC'].forEach(i=>L.attiva(i,true)); L.scelto=()=>uso;
 L.banco=()=>({'gemma-4-E2B-it-q4f16_1-MLC':{avvio:3.1,primo:1.2,tps:21.5},'Qwen3.5-4B-q4f16_1-MLC':{avvio:5,primo:2,tps:14}});
 L.elimina=async(id)=>{window.__tolti.push(id); delete window.__dentro[id];};
 L.scegli=async(id)=>{window.__scelti.push(id); uso=id;}; L.prepara=async(k,cb)=>{cb&&cb('ok');return {}};
 L.spazio=async()=>({usato:5*1073741824,quota:900*1073741824,fisso:false}); L.batteria=async()=>({livello:80,carica:false}); L.tieni=async()=>true;
 return 1})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8903/"); pg.wait_for_timeout(1500)
    pg.evaluate(FINTO)
    pg.click(".bottom [data-tab=altro]"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-gestoreia]').click()"); pg.wait_for_selector("#gi-ov .bib-doc", timeout=10000); pg.wait_for_timeout(400)
    t = pg.inner_text("#gi-ov")
    ok(pg.evaluate("document.querySelectorAll('#gi-ov [data-gi-vel]').length") == 11, "i modelli del catalogo (8 + 3 senza filtri) sono tutti elencati")
    ok("Nel telefono: 3 modelli" in t, f"conta i modelli scaricati ({t[t.find('Nel telefono'):t.find('Nel telefono')+50]!r})")
    ok("Gemma 4 E2B" in t and "21,5 parole al secondo" in t and "È il più veloce".lower() or "Il più veloce che hai provato è Gemma" in t, "il consiglio indica il modello più veloce provato")
    ok("⭐" in t or "In uso" in t, "si vede quale è in uso")
    ok("5 GB su 900 GB" in t and "Batteria 80%" in t, "spazio e batteria")
    pg.click("[data-gi-pref='gemma-4-E2B-it-q4f16_1-MLC']"); pg.wait_for_timeout(800)
    ok(pg.evaluate("window.__scelti") == ["gemma-4-E2B-it-q4f16_1-MLC"], "«Preferito» mette in uso il modello scelto (v371: i modelli si attivano, non si «usa» uno solo)")
    pg.click("[data-gi-via='Llama-3.2-3B-Instruct-q4f16_1-MLC']"); pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__tolti") == [], "«Togli» chiede conferma al primo tocco")
    pg.click(".pp-ok"); pg.wait_for_timeout(900)
    ok(pg.evaluate("window.__tolti") == ["Llama-3.2-3B-Instruct-q4f16_1-MLC"], "al secondo tocco toglie il modello")
    pg.click("[data-gi-libera]"); pg.wait_for_timeout(300); pg.click(".pp-ok"); pg.wait_for_timeout(900)
    ok(pg.evaluate("window.__tolti").count("Qwen3.5-4B-q4f16_1-MLC") == 1 and "gemma-4-E2B-it-q4f16_1-MLC" not in pg.evaluate("window.__tolti"), "«Libera spazio» toglie gli altri ma non quello in uso")
    pg.click("[data-gi-tieni]"); pg.wait_for_timeout(500)
    ok("Dati protetti" in pg.inner_text("#gi-ov"), "tasto per proteggere i dati")
    sc = pg.evaluate("""(()=>{localStorage.setItem('ass_scheda','1');const m=[{role:'system',content:'sei un tecnico'},{role:'user',content:'ciao'}];const o=Regia.adatta(m,'openrouter','qualcosa');localStorage.setItem('ass_scheda','0');const n=Regia.adatta(m,'openrouter','qualcosa');return [o[0].content.includes('Risposta in breve'),n[0].content.includes('Risposta in breve')]})()""")
    ok(sc == [True, False], f"risposte a scheda fissa solo se acceso: {sc}")
    # v373: centro unico chiavi e IA
    pg.evaluate("window.Gestore && 0")
    ok(pg.evaluate("document.querySelectorAll('#gi-ov [data-gi-chiavi]').length")>=2, "ogni IA su Internet ha il tasto Chiave + «Tutte le chiavi»")
    ok(pg.evaluate("!!document.querySelector('#gi-ov [data-gi-provatutte]')"), "c'è «Prova tutte le IA»")
    ok(pg.evaluate("/Suggerimenti|Tutto in ordine/.test(document.getElementById('gi-ov').textContent)"), "ci sono i suggerimenti automatici")
    ok("Nessuna chiave collegata" in pg.evaluate("document.getElementById('gi-ov').textContent"), "senza chiavi suggerisce di aggiungerne")
    pg.evaluate("document.querySelector('#gi-ov [data-gi-chiavi]').click()"); pg.wait_for_timeout(700)
    ok(pg.evaluate("!document.getElementById('gi-ov') && document.body.dataset.tab")=="studio", "«Chiave» porta alle chiavi nello Studio")
    # v374: stato allineato tra Gestore e pannello chiavi, per ogni IA, con chiave assente e presente
    NOMI=pg.evaluate("IAInternet().map(x=>x.id+'|'+x.stato)")
    ok(not any(n.startswith('sambanova') for n in NOMI), "SambaNova (tolta) non compare più")
    for ia in pg.evaluate("IAInternet().filter(x=>x.id!='cloudflare').map(x=>x.id)"):
        pg.evaluate("window.vaiTab('home')"); pg.evaluate("void GestoreIA.apri()"); pg.wait_for_timeout(250)
        pg.evaluate(f"document.querySelector('#gi-ov [data-gi-chiavi=\"{ia}\"]').click()"); pg.wait_for_timeout(700)
        ok(pg.evaluate("document.body.dataset.tab")=="studio" and pg.evaluate("!!document.querySelector('.gi-evid')"), f"«{ia}»: il tasto porta alla scheda giusta nel pannello chiavi")
        card=pg.evaluate("(document.querySelector('.gi-evid')||{}).innerText||''")
        st=pg.evaluate(f"IAInternet().find(x=>x.id=='{ia}').stato")
        if ia!="omniroute": ok(("Manca la chiave" in card)==(st=="assente"), f"«{ia}»: stato uguale nei due pannelli ({st})")
    ok(not errs, f"nessun errore ({errs})")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}")
