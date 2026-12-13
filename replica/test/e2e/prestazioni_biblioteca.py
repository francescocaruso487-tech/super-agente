# v383: Biblioteca grande (4000 pezzi) con CPU 4 volte più lenta: la ricerca non blocca mai più di 150 ms e dà risultati giusti.
# uso: server su 8993: cd docs && python3 -m http.server 8993
import sys
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8993/index.html"); pg.wait_for_timeout(2500)
    n=pg.evaluate("""async()=>{await window.BIBLIO.elenco();const d=await new Promise((ok,ko)=>{const r=indexedDB.open('sa_biblio');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);});
      const par=['edilizia','permesso','costruire','sanatoria','abuso','tolleranza','sismica','vincolo','paesaggistico','agibilità','destinazione','frazionamento','condono','distanza','altezza','volume'];
      await new Promise((ok)=>{const t=d.transaction(['doc','pezzi'],'readwrite');for(let k=0;k<40;k++){t.objectStore('doc').put({id:'D'+k,nome:'Norma '+k,d:Date.now()-k,dim:1000,auto:false});for(let i=0;i<100;i++){let s='';for(let j=0;j<120;j++)s+=par[(k*7+i*3+j*5)%par.length]+' ';t.objectStore('pezzi').put({id:'D'+k+':'+i,doc:'D'+k,pag:i+1,t:s+(k==5&&i==7?' tolleranza costruttiva zzzunico':'')});}}t.oncomplete=ok;});return 4000;}""")
    pg.evaluate("window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({entryTypes:['longtask']})")
    cdp=ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate",{"rate":4})
    r=pg.evaluate("async()=>{const t=performance.now();const R=await window.BIBLIO.cerca('zzzunico tolleranza',{riservati:true,n:3});return {ms:Math.round(performance.now()-t),top:R[0]&&R[0].doc}}")
    mx=pg.evaluate("Math.max(0,...window.__lt)")
    ok(r["top"]=="D5","la ricerca trova il pezzo giusto (ms totali %d)"%r["ms"])
    ok(mx<=250,"nessun blocco sopra 250 ms durante la costruzione dell'indice (massimo %d ms)"%mx)
    pg.evaluate("window.__lt=[]")
    r2=pg.evaluate("async()=>{const t=performance.now();await window.BIBLIO.cerca('sanatoria',{riservati:true,n:3});return Math.round(performance.now()-t)}")
    mx2=pg.evaluate("Math.max(0,...window.__lt)")
    ok(mx2<=150,"seconda ricerca: nessun blocco sopra 150 ms (massimo %d ms, %d ms totali)"%(mx2,r2))
    ok(not errs,"nessun errore: %s"%errs[:1])
    b.close()
sys.exit(1 if KO else 0)
