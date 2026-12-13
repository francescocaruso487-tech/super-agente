# v382: ogni cancellazione chiede conferma. Server: cd docs && python3 -m http.server 8992
# 1) ogni attributo data-… che elimina (nome con del/canc/via/togli/azzera) è in ELIMINA o in NO; 2) un tasto vero chiede conferma e «Annulla» non elimina
import re, glob, sys
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
cod=""
for f in glob.glob("docs/*.js"): cod+=open(f,encoding="utf8").read()
attr=set(re.findall(r'data-[a-z0-9-]*(?:del|canc|elimina|rimuovi|via|togli|svuota|azzera|vuota|azz|cst-v|cst-x|kpiux|diario)(?=[ =>"\\\'`\]])',cod))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8992/index.html"); pg.wait_for_timeout(2000)
    E=pg.evaluate("()=>window.ConfermaElimina")
    cop=set(E["ELIMINA"].keys())|set(E["NO"])
    mancanti=sorted(a for a in attr if a not in cop)
    ok(not mancanti,"nessuna cancellazione senza conferma (mancano: %s)"%mancanti)
    # prova viva: un tasto finto con attributo di eliminazione
    pg.evaluate("""()=>{window.__x=0;const b=document.createElement('button');b.id='prova-del';b.setAttribute('data-ass-del','1');b.textContent='x';b.style.cssText='position:fixed;top:300px;left:100px;z-index:99999';document.body.appendChild(b);document.addEventListener('click',e=>{if(e.target.id==='prova-del')window.__x++;});}""")
    pg.click("#prova-del"); pg.wait_for_timeout(400)
    ok(pg.evaluate("()=>window.__x")==0 and pg.locator(".pp-ov").count()>0,"il tocco apre il popup e non elimina subito")
    pg.locator(".pp-ov button[data-pp=no]").click(); pg.wait_for_timeout(300)
    ok(pg.evaluate("()=>window.__x")==0,"Annulla: non elimina")
    pg.click("#prova-del"); pg.wait_for_timeout(300); pg.locator(".pp-ov button[data-pp=ok]").click(); pg.wait_for_timeout(400)
    ok(pg.evaluate("()=>window.__x")==1,"Elimina: l'azione parte una volta sola")
    ok(not errs,"nessun errore: %s"%errs[:1])
    b.close()
sys.exit(1 if KO else 0)
