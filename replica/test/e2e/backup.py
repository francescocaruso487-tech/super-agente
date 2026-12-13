# v261: Backup completo (.zip) e ripristino. Server: cd docs && python3 -m http.server 8900
import json, zipfile, base64
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
PR=[{"id":"p1","fig":"geometra","team":[],"titolo":"Rossi – Capannone","note":"","stato":"aperta","prio":1,"creata":1,"agg":1,"n":1,"ult":"","compiti":[],"fatti":[]}]
INIT=("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche',JSON.stringify("+json.dumps(PR)+"));localStorage.setItem('ass_akey','segreta-123');}")
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8900/"); pg.wait_for_timeout(2000); ev=pg.evaluate
    # un allegato della pratica (IndexedDB «ass_docs») e una foto del sopralluogo
    ev("""(async()=>{const d=await new Promise((ok)=>{const r=indexedDB.open('ass_docs',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs',{keyPath:'id'}).createIndex('pid','pid');r.onsuccess=()=>ok(r.result)});
      await new Promise((ok)=>{const t=d.transaction('docs','readwrite');t.objectStore('docs').put({id:'d1',pid:'p1',nome:'visura.txt',mime:'text/plain',size:5,blob:new Blob(['CIAO!']),creato:1});t.oncomplete=ok});})()""")
    pg.reload(); pg.wait_for_timeout(1800)
    pg.set_input_files("#sop-file",files=[]) if False else None
    ev("document.querySelector('[data-sopralluogo]').click()"); pg.wait_for_timeout(300)
    pg.set_input_files("#sop-file",files=[{"name":"m.png","mimeType":"image/png","buffer":PNG}]); pg.wait_for_timeout(1200); ev("Sopralluogo.chiudi()")
    ev("BIBLIO.importaTutto({doc:[{id:'b1',nome:'norma.pdf',d:5}],pezzi:[{id:'b1:0',doc:'b1',t:'testo della norma'}],file:[{id:'b1',blob:new Blob(['PDFFINTO'])}]}).then(()=>0)"); pg.wait_for_timeout(500)
    ev("document.querySelector('[data-backup]').click()"); pg.wait_for_timeout(800)
    with pg.expect_download() as d: ev("document.querySelector('[data-bk-crea]').click()")
    path=d.value.path(); z=zipfile.ZipFile(path); nomi=z.namelist()
    ok(z.testzip() is None,"lo zip è valido (controllo CRC di Python)")
    ok("MANIFEST.json" in nomi and "copia.json" in nomi,"manifest e copia.json presenti")
    ok("allegati/d1" in nomi and z.read("allegati/d1")==b"CIAO!","l'allegato è un file vero dentro lo zip")
    ok(any(n.startswith("foto-sopralluogo/") for n in nomi),"la foto del sopralluogo c'è")
    ok("biblioteca/file/b1" in nomi and z.read("biblioteca/file/b1")==b"PDFFINTO" and "biblioteca/doc.json" in nomi,"la Biblioteca c'è, con il file originale")
    cj=json.loads(z.read("copia.json")); ok(cj["pratiche"][0]["id"]=="p1" and "segreta-123" not in z.read("copia.json").decode(),"pratiche dentro, chiavi delle IA fuori")
    # ripristino su un telefono «vuoto»
    ctx2=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx2.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}")
    pg2=ctx2.new_page(); pg2.on("pageerror",lambda e:errs.append(str(e)))
    pg2.goto("http://localhost:8900/"); pg2.wait_for_timeout(2000)
    pg2.evaluate("document.querySelector('[data-backup]').click()"); pg2.wait_for_timeout(500)
    pg2.set_input_files("#bk-file",path); pg2.wait_for_timeout(2500)
    ok("Ripristinate 1 pratiche, 1 foto" in pg2.evaluate("document.querySelector('#bk-ov').innerText"),"ripristino: "+pg2.evaluate("document.querySelector('#bk-ov .ass-nota:nth-of-type(4), #bk-ov').innerText")[-160:].replace("\n"," "))
    ok(pg2.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')||'[]').some(p=>p.id==='p1')"),"la pratica è tornata")
    ok(pg2.evaluate("""(async()=>{const d=await new Promise((ok)=>{const r=indexedDB.open('ass_docs',1);r.onsuccess=()=>ok(r.result)});const x=await new Promise((ok)=>{const q=d.transaction('docs').objectStore('docs').get('d1');q.onsuccess=()=>ok(q.result)});return !!x&&(await x.blob.text())==='CIAO!'})()"""),"l'allegato è tornato uguale")
    ok(pg2.evaluate("BIBLIO.esportaTutto().then(async T=>T.doc.length===1&&T.pezzi.length===1&&(await T.file[0].blob.text())==='PDFFINTO')"),"la Biblioteca è tornata (scheda, testo e file originale)")
    # secondo ripristino: non duplica
    pg2.set_input_files("#bk-file",path); pg2.wait_for_timeout(2000)
    ok(pg2.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')).filter(p=>p.id==='p1').length")==1,"un secondo ripristino non duplica niente")
    # file sbagliato
    pg2.set_input_files("#bk-file",files=[{"name":"x.zip","mimeType":"application/zip","buffer":b"non sono uno zip"}]); pg2.wait_for_timeout(800)
    ok("Non riesco a ripristinare" in pg2.evaluate("document.querySelector('#bk-ov').innerText"),"un file sbagliato è rifiutato con un messaggio chiaro")
    r=pg2.evaluate("""(async()=>{const B=Backup,z=new Blob(['ciao zip']);const c=await B.cifraBlob(z,'parola-lunga');const f=new File([c],'x.sacif');const cif=await B.eCifrato(f);let sbagl='';try{await B.decifraBlob(f,'altra-parola')}catch(e){sbagl=e.message}const d=await B.decifraBlob(f,'parola-lunga');return {cif,sbagl,t:await d.text(),chiaro:await B.eCifrato(new File([z],'a.zip'))}})()""")
    ok(r["cif"] and r["t"]=="ciao zip" and "sbagliata" in r["sbagl"] and not r["chiaro"],f"backup cifrato: si apre solo con la parola giusta {r}")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
