# v460: aggiornando l'app, le librerie cambiate nella stessa cartella non restano vecchie sul telefono; i modelli IA e le mappe non si toccano
import os, re, sys
from playwright.sync_api import sync_playwright
ko = 0
def ok(c, m):
    global ko
    print("✓" if c else "✗", m); ko += not c
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_context(viewport={"width": 412, "height": 915}).new_page()
    pg.route("**/index.html*", lambda r: r.fulfill(status=200, content_type="text/html", body="<!doctype html><title>x</title>"))
    pg.goto("http://localhost:9461/index.html")
    pg.evaluate("""async()=>{const V=await caches.open('vendor-ocr-5.1.1'),u=(x)=>new URL('vendor/'+x,location.href).href;
      for(const x of ['piper/ort.min.js','wllama/index.min.js','ocr/worker.min.js','xlsx-0.18.5/xlsx.full.min.js','ol/ol.js','bim-0.0.81/bim-lib.js']) await V.put(u(x),new Response('VECCHIO'));
      const M=await caches.open('webllm/model');await M.put('https://hf.test/peso.bin',new Response('MODELLO'));const Z=await caches.open('mappa-offline');await Z.put('https://t.test/1',new Response('T'));}""")
    pg.evaluate("async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const r=await navigator.serviceWorker.getRegistration();if(r.active.state!=='activated')await new Promise(f=>r.active.addEventListener('statechange',()=>r.active.state==='activated'&&f()));}")
    leggi = lambda: pg.evaluate("""async()=>{const V=await caches.open('vendor-ocr-5.1.1');const o={};for(const r of await V.keys())o[r.url.split('/vendor/')[1]]=await(await V.match(r)).text();
      o.modello=!!(await(await caches.open('webllm/model')).match('https://hf.test/peso.bin'));o.mappa=!!(await(await caches.open('mappa-offline')).match('https://t.test/1'));return o}""")
    d = leggi()
    ok("piper/ort.min.js" not in d and "wllama/index.min.js" not in d, "la voce e il motore IA vecchi si buttano (si riscaricano al primo uso)")
    ok("ocr/worker.min.js" not in d and "xlsx-0.18.5/xlsx.full.min.js" not in d, "le cartelle non più usate liberano lo spazio")
    ok(d.get("ol/ol.js") == "VECCHIO" and d.get("bim-0.0.81/bim-lib.js") == "VECCHIO", "le librerie non cambiate restano")
    ok(d["modello"] and d["mappa"], "modelli IA e mappe salvate restano")
    # secondo aggiornamento: la copia buona non si riscarica
    pg.evaluate("async()=>{const V=await caches.open('vendor-ocr-5.1.1');await V.put(new URL('vendor/piper/ort.min.js',location.href).href,new Response('NUOVO'));const r=await navigator.serviceWorker.getRegistration();await r.unregister();}")
    pg.goto("http://localhost:9461/index.html?2")
    pg.evaluate("async()=>{await navigator.serviceWorker.register('sw.js');const r=await navigator.serviceWorker.ready;if(r.active.state!=='activated')await new Promise(f=>r.active.addEventListener('statechange',()=>r.active.state==='activated'&&f()));}")
    pg.wait_for_timeout(500)
    ok(leggi().get("piper/ort.min.js") == "NUOVO", "se la versione è la stessa la copia sul telefono non si tocca")
    b.close()
# ogni libreria scritta in sw.js corrisponde a quella vera
sw = open("docs/sw.js", encoding="utf-8").read()
for nome, ver in re.findall(r'"?([\w.-]+)"?: "([^"]+)"', re.search(r"const LIBRERIE = \{(.*?)\};", sw, re.S).group(1)):
    file = {"piper": "piper/ort.min.js", "wllama": "wllama/LEGGIMI.txt", "pdf": "pdf/pdf.min.mjs"}[nome]
    ok(ver.replace("ort-", "") in open("docs/vendor/" + file, encoding="utf-8", errors="ignore").read(), f"versione di {nome} in sw.js uguale a quella vera ({ver})")
sys.exit(ko)
