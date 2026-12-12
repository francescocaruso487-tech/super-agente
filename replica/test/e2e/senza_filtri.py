# v298: modelli senza filtri (GGUF con wllama). Il download vero da Hugging Face non si può provare dal container: qui si prova catalogo, motore caricato, avviso fisso. Server: cd docs && python3 -m http.server 8920
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--enable-unsafe-webgpu"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    hf = []; ctx.route("**/huggingface.co/**", lambda r: (hf.append(r.request.url), r.abort()))
    pg.goto("http://localhost:8920/"); pg.wait_for_timeout(2000)
    sf = pg.evaluate("Locale.cat.filter(x=>x.sf).map(x=>x.id)"); ok(len(sf) == 3 and all(x.startswith("gguf:") for x in sf), f"3 modelli senza filtri nel catalogo: {sf}")
    ok(not hf, "niente scaricato all'apertura (solo su richiesta)")
    ok(pg.evaluate("Locale.nomeMod('gguf:bartowski/gemma-2-2b-it-abliterated-GGUF')").startswith("🔓"), "nome leggibile")
    r = pg.evaluate("""(async()=>{ const m = await import('/vendor/wllama/index.min.js'); const w = new m.Wllama({default:'/vendor/wllama/wllama.wasm'}); return [typeof m.Wllama, typeof w.loadModelFromHF, typeof w.createChatCompletion, typeof w.exit]; })()""")
    ok(r == ["function"] * 4, f"il motore wllama si carica dalla cartella vendor: {r}")
    w = pg.evaluate("fetch('/vendor/wllama/wllama.wasm').then(r=>r.arrayBuffer()).then(b=>WebAssembly.validate(b))"); ok(w is True, "il file wasm è valido")
    # risposta con motore finto: l'avviso lo scrive l'app
    g = pg.evaluate("""(async()=>{ if(!Locale.webgpu()) return 'nogpu'; localStorage.setItem('loc_grande','1'); localStorage.setItem('loc_staff','0');
      Locale._motoreFinto({chat:{completions:{create:async()=>({choices:[{message:{content:'Bozza di prova.'}}]})}}, unload(){}}, 'gguf:bartowski/gemma-2-2b-it-abliterated-GGUF');
      localStorage.setItem('loc_scelto','gguf:bartowski/gemma-2-2b-it-abliterated-GGUF'); return await Locale.genera('ciao','x'); })()""")
    if g == "nogpu": print("  - WebGPU assente in questo browser: prova dell'avviso saltata")
    else: ok("Bozza di prova." in g and "senza filtri" in g and "verifica" in g.lower(), "ogni risposta senza filtri porta l'avviso scritto dall'app")
    ok(not errs, "nessun errore JS: " + str(errs[:2]))
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
