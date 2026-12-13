# v251: Sopralluogo a voce. Server: cd docs && python3 -m http.server 8894
import json
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
PR=[{"id":"p1","fig":"geometra","team":[],"titolo":"Rossi – Capannone","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
FAKE="""window.SpeechRecognition=function(){this.start=()=>{setTimeout(()=>{this.onresult({resultIndex:0,results:[Object.assign([{transcript:'stanza cucina: umidità sul muro nord'}],{isFinal:true})]})},50)};this.stop=()=>setTimeout(()=>this.onend&&this.onend(),10)};"""
INIT=("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche',JSON.stringify("+json.dumps(PR)+"));}")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(FAKE+INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8894/"); pg.wait_for_timeout(2000); ev=pg.evaluate
    ev("document.querySelector('[data-sopralluogo]').click()"); pg.wait_for_timeout(300)
    ok(ev("!!document.querySelector('#sop-ov [data-sop-mic]')"),"pannello aperto con la pratica")
    ev("document.querySelector('#sop-pres').value='Sig. Rossi, geom.'; document.querySelector('#sop-pres').dispatchEvent(new Event('change',{bubbles:true}))")
    ev("document.querySelector('[data-sop-mic]').click()"); pg.wait_for_timeout(400)
    ok("umidità" in ev("document.querySelector('#sop-t').value"),"la dettatura riempie il campo")
    ev("document.querySelector('[data-sop-add]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('#sop-t').value='Crepa sul solaio'; document.querySelector('[data-sop-add]').click()"); pg.wait_for_timeout(200)
    ok(abs(ev("Sopralluogo.misure('Camera 3,40 per 2,80')")-9.52)<0.001 and ev("Sopralluogo.misure('nessuna misura')")is None,"le misure dettate diventano metri quadri")
    r=ev("Sopralluogo.relazione('p1')")
    ok("CUCINA" in r and "1. umidità" in r and "2. Crepa" in r and "Sig. Rossi" in r,"relazione numerata per stanza con i presenti")
    with pg.expect_download() as d: ev("document.querySelector('[data-sop-rel]').click()")
    ok("RELAZIONE DI SOPRALLUOGO" in open(d.value.path(),encoding="utf-8").read(),"file scaricato")
    ev("document.querySelector('[data-sop-fatto]').click()"); pg.wait_for_timeout(300)
    f=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.map(x=>x.t)")
    ok(len(f)==1 and "2 annotazioni" in f[0],"messo tra i fatti della pratica")
    import base64
    PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==")
    pg.set_input_files("#sop-file",files=[{"name":"muro.png","mimeType":"image/png","buffer":PNG}]); pg.wait_for_timeout(1200)
    nn=ev("Sopralluogo.bozza('p1').note"); ok(len(nn)==3 and nn[2].get("f"),"foto aggiunta come annotazione")
    ok(ev("Sopralluogo.fotoGet(Sopralluogo.bozza('p1').note[2].f).then(b=>!!b&&b.size>0)"),"la foto è salvata sul telefono")
    pg.wait_for_timeout(300); ok(ev("!!document.querySelector('[data-sop-img]')?.src"),"miniatura mostrata")
    ok("data:image" in ev("Sopralluogo.pagina('p1')"),"la pagina con foto contiene l'immagine")
    with pg.expect_download() as d2: ev("document.querySelector('[data-sop-html]').click()")
    ok("<img" in open(d2.value.path(),encoding="utf-8").read(),"scarico pagina con foto")
    ev("document.querySelector('[data-sop-del=\"2\"]').click()"); pg.wait_for_timeout(300)
    ok(len(ev("Sopralluogo.bozza('p1').note"))==2,"togli la foto")
    ev("document.querySelector('[data-sop-del=\"0\"]').click()"); ok(len(ev("Sopralluogo.bozza('p1').note"))==1,"si toglie una annotazione")
    ev("document.querySelector('[data-sop-x]').click()"); pg.reload(); pg.wait_for_timeout(1500)
    ok(len(ev("Sopralluogo.bozza('p1').note"))==1,"la bozza resta dopo la ricarica")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
