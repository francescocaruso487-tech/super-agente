# v302: nell'APK i download (link con blob:) passano dal foglio «Condividi» nativo e il selettore file nativo è disponibile.
# uso: server su 8924: cd docs && python3 -m http.server 8924
from playwright.sync_api import sync_playwright
U="http://localhost:8924/index.html"
INIT="""window.__sh=[];window.__fs=[];
window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:n=>['Filesystem','Share','FilePicker','Preferences','LocalNotifications'].includes(n),
 registerPlugin:n=>({writeFile:async o=>{__fs.push(['w',o.path,o.data.length]);return {uri:'file:///cache/'+o.path}},appendFile:async o=>{__fs.push(['a',o.path,o.data.length])},
 share:async o=>{__sh.push(o)},pickFiles:async()=>({files:[]}),set:async o=>{__pr=o},checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]}),cancel:async()=>{},schedule:async o=>{__ln=o.notifications}})};window.__pr=null;window.__ln=null;"""
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(service_workers="block"); ctx.add_init_script(INIT); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.goto(U); pg.wait_for_timeout(1500)
    ok(pg.evaluate("NativoApk.nativo===true && NativoApk.disponibile('FilePicker')"),"nell'APK i pezzi nativi sono visti")
    pg.evaluate("""(async()=>{const big=new Blob([new Uint8Array(7*1024*1024)],{type:'application/zip'});const a=document.createElement('a');a.href=URL.createObjectURL(big);a.download='prova.zip';document.body.appendChild(a);a.click();a.remove()})()""")
    pg.wait_for_timeout(1500)
    ok(pg.evaluate("__sh.length")==1 and pg.evaluate("__sh[0].url").endswith("scarichi/prova.zip"),"il download apre il foglio Condividi con il file")
    ok(pg.evaluate("__fs.filter(x=>x[0]=='a').length")==2,"il file grande è scritto a pezzi (1 + 2 aggiunte)")
    pg.evaluate("document.querySelector('[data-backup]') && document.querySelector('[data-backup]').click()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.querySelector('[data-bk-nativo]')!==null"),"nel backup compare «modo 2» (selettore nativo)")
    ok(pg.evaluate("document.querySelector('[data-bk-invia]')!==null && document.querySelector('#bk-cod')!==null"),"nel backup ci sono il passaggio via ponte e il campo del codice")
    dom=(__import__("datetime").date.today()+__import__("datetime").timedelta(days=2)).isoformat()
    pg.evaluate("""d=>NativoApk.sincronizza({aperte:3,scadute:[],settimana:[{d:d,h:'10:00',t:'Consegna CILA',titolo:'Rossi',pid:'x'}]})""",dom); pg.wait_for_timeout(500)
    w=pg.evaluate("__pr && JSON.parse(__pr.value)")
    ok(w and w["righe"][0]=="3 pratiche aperte" and "Rossi" not in str(w),"il widget riceve il riassunto senza nomi di clienti")
    ok(pg.evaluate("__ln && __ln.length")==1 and pg.evaluate("__ln[0].body")=="Consegna CILA","la scadenza diventa un promemoria locale")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
