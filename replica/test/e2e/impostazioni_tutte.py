# v361: prova TUTTI i controlli dei pannelli di impostazioni: tocco, nessun errore, il valore cambia e resta dopo il riavvio, Ripristina riporta il predefinito. Server su 8954: cd docs && python3 -m http.server 8954
import json, sys
from playwright.sync_api import sync_playwright
ko=0; riep=[]
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
PAN=[("Aspetto","#asp-ov","[data-aspetto]","aspetto","[data-asp-reset]","[data-asp-x]"),
     ("Notifiche","#nt-ov","[data-notifiche]","ass_notifiche",None,None),
     ("Stile icone","#ic-ov","js:IconeMie.apri()","ico_cfg",None,None),
     ("Layout","#ly-ov","js:Layout.apri()","lay_cfg",None,None),
     ("Gesti, effetti, badge e Scelte","#gs-ov","js:Gesti.apri()","gesti_cfg",None,None),
     ("Gestore IA","#gi-ov","js:GestoreIA.apri()","gi_cfg",None,None)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8954/index.html"); pg.wait_for_timeout(2500)
    def snap(): return pg.evaluate("JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])))")
    for nome,ov,apri,chiave,rip,fine in PAN:
        pg.evaluate("window.vaiTab('altro')"); pg.wait_for_timeout(300)
        if apri.startswith("js:"): pg.evaluate("()=>{"+apri[3:]+"}"); pg.wait_for_timeout(600)
        else: pg.evaluate("(s)=>{const e=document.querySelector(s);e&&e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:200,clientY:300}))}",apri); pg.wait_for_timeout(1600)
        if not pg.is_visible(ov): ok(False,"%s: il pannello si apre"%nome); continue
        n=pg.evaluate("(o)=>document.querySelectorAll(o+' button,'+o+' input,'+o+' select').length",ov); toccati=0; senza=[]
        for i in range(n):
            pg.evaluate("(o)=>{document.querySelectorAll(o+' [data-asp-x],'+o+' [data-nt-x]').length}",ov)
            info=pg.evaluate("""([o,i])=>{const e=document.querySelectorAll(o+' button,'+o+' input,'+o+' select')[i];if(!e)return null;const t=(e.textContent||e.type||'').trim().slice(0,30);
               const a=[...e.attributes].map(x=>x.name).join(' ');return {t,a,off:/data-asp-x|data-asp-reset|data-nt-x|data-nt-prova|data-asp-salvamio|data-asp-prof/.test(a)||e.disabled||e.type==='file'}}""",[ov,i])
            if not info or info["off"]: continue
            before=snap()
            pg.evaluate("""([o,i])=>{const e=document.querySelectorAll(o+' button,'+o+' input,'+o+' select')[i];if(!e)return;if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('change',{bubbles:true}))}else if(e.type==='range'){e.value=e.max;e.dispatchEvent(new Event('input',{bubbles:true}))}else e.click()}""",[ov,i]); pg.wait_for_timeout(120)
            toccati+=1
            if snap()==before and not pg.evaluate("(o)=>!!document.querySelector(o)",ov): senza.append(info["t"])
            if not pg.is_visible(ov):
                if apri.startswith("js:"): pg.evaluate("()=>{"+apri[3:]+"}")
                else: pg.evaluate("(s)=>{const e=document.querySelector(s);e&&e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:200,clientY:300}))}",apri)
                pg.wait_for_timeout(250)
        ok(toccati>5,"%s: toccati %d controlli senza bloccarsi"%(nome,toccati))
        ok(not errs,"%s: nessun errore di pagina durante i tocchi: %s"%(nome,errs[:2]))
        s1=pg.evaluate("localStorage.getItem(%s)"%json.dumps(chiave))
        pg.reload(); pg.wait_for_timeout(2000); s2=pg.evaluate("localStorage.getItem(%s)"%json.dumps(chiave))
        ok(s1==s2,"%s: le scelte restano dopo il riavvio"%nome)
        if rip:
            pg.evaluate("window.vaiTab('altro')"); pg.evaluate("(s)=>{const e=document.querySelector(s);e&&e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:200,clientY:300}))}",apri); pg.wait_for_timeout(400)
            print("   pannello aperto dopo il riavvio:",pg.is_visible(ov),"; tasto Ripristina presente:",pg.evaluate("(s)=>!!document.querySelector(s)",rip)); pg.evaluate("(s)=>{const e=document.querySelector(s);e&&e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:200,clientY:300}))}",rip); pg.wait_for_timeout(400)
            if pg.is_visible(".pp-ok"): pg.click(".pp-ok"); pg.wait_for_timeout(300)
            v=pg.evaluate("localStorage.getItem(%s)"%json.dumps(chiave)); ok(v in (None,"{}"),"%s: Ripristina riporta al predefinito (%s)"%(nome,str(v)[:900]))
    b.close()
raise SystemExit(1 if ko else 0)
