# v230: Scanner dei documenti. Foglio bianco storto su fondo scuro → angoli trovati da soli (entro 4% dal vero),
# raddrizzato (foglio dritto, niente fondo scuro), 3 filtri, 2 pagine → PDF nel Faldone della pratica; dal Faldone c'è il tasto.
# Server: cd docs && python3 -m http.server 8873
import sys, os, tempfile, math
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
VERI = [(120, 90), (700, 140), (660, 900), (80, 850)]
d = tempfile.mkdtemp(); foto = os.path.join(d, "foglio.jpg")
im = Image.new("RGB", (800, 1000), (40, 45, 50)); dr = ImageDraw.Draw(im); dr.polygon(VERI, fill=(235, 235, 228))
for i in range(12): dr.line([(160, 200 + i * 55), (600, 240 + i * 55)], fill=(30, 30, 30), width=4)
im.save(foto, quality=92)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey','\"sk-or-finta\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'Bianchi – Sanatoria',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:''}]));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=500))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8873/"); pg.wait_for_timeout(1500)
    pg.evaluate("apriPraticaStudio('p1')"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-ptab=doc]') && document.querySelector('[data-ptab=doc]').click()"); pg.wait_for_timeout(400)
    ok(pg.evaluate("!!document.querySelector('#studio-box [data-scanner=p1]')"), "nel Faldone c'è «Scansiona un foglio»")
    pg.evaluate("document.querySelector('#studio-box [data-scanner=p1]') ? document.querySelector('#studio-box [data-scanner=p1]').click() : Scanner.apri({pid:'p1'})"); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!document.querySelector('#scan-ov #scan-cam[capture]')"), "lo scanner apre la fotocamera posteriore")
    for n in range(2):
        pg.set_input_files("#scan-gal", foto); pg.wait_for_selector("#scan-cv", timeout=15000); pg.wait_for_timeout(300)
        if n == 0:
            q = pg.evaluate("Scanner._S.quad")
            err = max(math.hypot(a[0] - v[0], a[1] - v[1]) for a, v in zip(q, VERI))
            ok(err < 40, f"angoli trovati da soli (scarto massimo {err:.0f} px su 1000)")
        pg.click("[data-scan-ok]"); pg.wait_for_selector("#scan-ris", timeout=20000); pg.wait_for_timeout(500)
        if n == 0:
            info = pg.evaluate("""(()=>{const i=document.querySelector('#scan-ris');const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);
              const px=(a,b)=>{const d=x.getImageData(a,b,1,1).data;return d[0]};return {w:c.width,h:c.height,ang:[px(6,6),px(c.width-6,6),px(6,c.height-6),px(c.width-6,c.height-6)]}})()""")
            ok(info["w"] == 1240 and 1.2 < info["h"] / info["w"] < 1.6, f"foglio raddrizzato in proporzione ({info['w']}×{info['h']})")
            ok(min(info["ang"]) > 150, f"negli angoli del risultato c'è il foglio, non il fondo scuro ({info['ang']})")
            for f in ["orig", "bn", "grigio"]:
                pg.click(f"[data-scan-f={f}]"); pg.wait_for_timeout(300)
            ok(pg.evaluate("localStorage.getItem('scan_filtro')") == "grigio", "il filtro scelto resta")
        pg.click("[data-scan-tieni]"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#scan-ov .scan-mini img').length") == 2, "due pagine pronte")
    pg.click("[data-scan-pdf]"); pg.wait_for_function("!!Scanner._S.uscita || /non creato/.test(document.querySelector('#scan-ov').innerText)", timeout=20000)
    u = pg.evaluate("Scanner._S.uscita")
    ok(u and u.get("pid") == "p1" and u.get("size", 0) > 20000, f"PDF salvato nel Faldone ({u})")
    pg.click("[data-scan-x]"); pg.wait_for_timeout(500)
    ok("Scansione" in pg.inner_text("#studio-box"), "il PDF si vede nel Faldone")
    ok(not errs, f"nessun errore JS {errs[:3]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}"); sys.exit(1 if KO else 0)
