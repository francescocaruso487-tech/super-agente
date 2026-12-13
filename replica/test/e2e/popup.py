# v353: finestre di dialogo, conferme, fogli, avvisi. Server su 8946: cd docs && python3 -m http.server 8946
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8946/index.html"); pg.wait_for_timeout(1800)
    pg.evaluate("void (()=>{window.__r=null;Popup.conferma({titolo:'Eliminare?',testo:'x',pericolo:true,ok:'Elimina'}).then(v=>window.__r=v)})()"); pg.wait_for_timeout(300)
    ok(pg.is_visible(".pp-box") and "Elimina" in pg.inner_text(".pp-box"),"finestra di conferma in vetro")
    pg.click(".pp-ok"); pg.wait_for_timeout(300); ok(pg.evaluate("window.__r")==True,"«sì» → true"); 
    pg.evaluate("void (()=>{window.__r=null;Popup.conferma({}).then(v=>window.__r=v)})()"); pg.wait_for_timeout(200); pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__r")==False,"Esc = annulla")
    pg.evaluate("void (()=>{window.__s=null;Popup.scelta({titolo:'Scegli',voci:[{id:'a',nome:'Uno'},{id:'b',nome:'Due'}]}).then(v=>window.__s=v)})()"); pg.wait_for_timeout(300)
    pg.click(".pp-voce[data-pp=b]"); pg.wait_for_timeout(300); ok(pg.evaluate("window.__s")=="b","foglio con scelta")
    pg.evaluate("void (()=>{window.__u=0;Popup.toast('Fatto',{annulla:()=>window.__u=1})})()"); pg.wait_for_timeout(200); pg.click(".pp-toast button"); ok(pg.evaluate("window.__u")==1,"avviso con Annulla")
    # window.confirm sostituita: il click viene ripetuto dopo il sì
    pg.evaluate("document.body.insertAdjacentHTML('beforeend','<button id=tb>x</button>');window.__n=0;document.getElementById('tb').addEventListener('click',()=>{if(confirm('Eliminare la cosa?'))window.__n++})")
    pg.click("#tb"); pg.wait_for_timeout(300); ok(pg.evaluate("window.__n")==0 and pg.is_visible(".pp-box"),"confirm() apre la finestra, non quella del browser")
    pg.click(".pp-ok"); pg.wait_for_timeout(400); ok(pg.evaluate("window.__n")==1,"dopo il sì l'azione parte una volta sola")
    # pulsanti a doppio tocco nei pannelli
    pg.evaluate("""document.body.insertAdjacentHTML('beforeend','<div class="sk-ov" id="t2"><div class="ass-comp"><span><b>Modello X</b></span><button class="mini" data-gi-via="x">Togli</button></div></div>');window.__v=0;
      document.getElementById('t2').addEventListener('click',e=>{const b=e.target.closest('[data-gi-via]');if(b){if(b.textContent!=='Sicuro?'){b.textContent='Sicuro?';return}window.__v++}})""")
    pg.click("#t2 [data-gi-via]"); pg.wait_for_timeout(300); ok(pg.evaluate("window.__v")==0 and "Modello X" in pg.inner_text(".pp-box"),"«Togli» chiede conferma col nome")
    pg.click(".pp-ok"); pg.wait_for_timeout(500); ok(pg.evaluate("window.__v")==1,"dopo il sì i due tocchi partono da soli")
    ok(not errs,"nessun errore: "+str(errs[:2])); b.close()
print("KO" if ko else "OK"); raise SystemExit(ko)
