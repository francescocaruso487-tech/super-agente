# v279: tabella da una FOTO (lettura Tesseract vera, sul browser). Server: cd docs && python3 -m http.server 8913
import os, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
# foto finta: una tabella a tre colonne, con un po' di ombra
f=tempfile.mkdtemp()+"/tab.png"; im=Image.new("RGB",(1100,520),(235,232,226)); d=ImageDraw.Draw(im)
fnt=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",40)
RIG=[("Voce","Quantita","Prezzo"),("Scavo","120","8,50"),("Calcestruzzo","35","1250,00"),("Ferro","900","1,10")]
for i,r in enumerate(RIG):
    y=40+i*100
    for x,t in zip((50,520,830),r): d.text((x,y),t,fill=(20,20,20),font=fnt)
im.save(f)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8913/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    # funzione pura: parole → righe e colonne
    W=[{"text":"Voce","x0":10,"y0":10,"x1":60,"y1":30},{"text":"Qta","x0":300,"y0":12,"x1":340,"y1":32},{"text":"Scavo","x0":10,"y0":60,"x1":70,"y1":80},{"text":"120","x0":300,"y0":62,"x1":330,"y1":82},{"text":"di","x0":75,"y0":60,"x1":90,"y1":80},{"text":"terra","x0":95,"y0":61,"x1":140,"y1":81}]
    t=ev("(w)=>Tabelle.righeDaParole(w)",W); R=t.split("\n")
    ok(len(R)==2 and R[0]=="Voce\tQta" and R[1]=="Scavo di terra\t120",f"righe e colonne dalle posizioni ({R})")
    ok(ev("Tabelle.righeDaParole([])")=="","niente parole: testo vuoto")
    # foto vera
    ev("document.querySelector('[data-tabelle]').click()"); pg.wait_for_timeout(400)
    pg.set_input_files("[data-tab-foto]",f); pg.wait_for_function("document.querySelector('#tab-t').value.length>10",timeout=120000); pg.wait_for_timeout(300)
    txt=ev("document.querySelector('#tab-t').value"); print(repr(txt))
    righe=[r for r in txt.split("\n") if r.strip()]
    ok(len(righe)==4,f"4 righe lette ({len(righe)})")
    ok(all(len(r.split("\t"))==3 for r in righe),"ogni riga ha 3 colonne")
    ok("Calcestruzzo" in txt and "1250" in txt.replace(".","").replace(",00",""),"contenuto riconosciuto")
    an=ev("document.querySelector('#tab-anteprima').innerText"); ok("Voce" in an and "Scavo" in an,"l'anteprima mostra la tabella")
    ok(not errs,f"nessun errore {errs[:2]}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO)); raise SystemExit(1 if KO else 0)
