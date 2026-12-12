# v302: nell'APK i download (link con blob:) passano dal foglio «Condividi» nativo e il selettore file nativo è disponibile.
# uso: server su 8924: cd docs && python3 -m http.server 8924
from playwright.sync_api import sync_playwright
U="http://localhost:8924/index.html"
INIT="""(()=>{const o=Cache.prototype.put;Cache.prototype.put=async function(r,x){if(String(r.url||r).includes("/condivisi/")){const t=await x.clone().text();sessionStorage.setItem("put_cond",JSON.stringify([decodeURIComponent(x.headers.get("x-nome")),t]))}return o.call(this,r,x)}})();window.__sh=[];window.__fs=[];
window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:n=>['Filesystem','Share','FilePicker','Preferences','LocalNotifications','App','Browser','CapacitorShareTarget','GeminiNano'].includes(n),
 registerPlugin:n=>({writeFile:async o=>{__fs.push(['w',o.path,o.data.length]);return {uri:'file:///cache/'+o.path}},appendFile:async o=>{__fs.push(['a',o.path,o.data.length])},
 share:async o=>{__sh.push(o)},pickFiles:async()=>({files:[]}),set:async o=>{__pr=o},stato:async()=>({stato:'disponibile'}),genera:async o=>({testo:'RISPOSTA NANO su '+o.prompt.length}),addListener:(e,f)=>{__st[e]=f},readFile:async o=>({data:btoa('PDFDATA')}),deleteFile:async()=>{},getInfo:async()=>({build:'3'}),open:async o=>{__ap=o.url},checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]}),cancel:async()=>{},schedule:async o=>{__ln=o.notifications}})};window.__st={};window.__pr=null;window.__ap=null;window.__ln=null;"""
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(service_workers="block"); ctx.add_init_script(INIT); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); navs=[]; pg.on("framenavigated",lambda f:navs.append(f.url)); pg.goto(U); pg.wait_for_timeout(1500)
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
    pg.route("https://api.github.com/repos/**",lambda r: r.fulfill(status=200,content_type="application/json",headers={"access-control-allow-origin":"*"},body='{"body":"APK FIRMATO guscio 7. ok","assets":[{"name":"super-agente.apk","browser_download_url":"https://x.test/super-agente.apk"}]}'))
    n=pg.evaluate("NativoApk.controllaApk()")
    ok(n and n["n"]==7 and n["mio"]==3,"il guscio 7 è più nuovo del 3: avviso «nuovo APK»")
    pg.evaluate("window.dispatchEvent(new Event('apk-nuovo'))"); pg.wait_for_timeout(400)
    ok(pg.evaluate("!!document.querySelector('[data-hm-apk]')"),"in Home compare il riquadro con il tasto per scaricare")
    pg.evaluate("document.querySelector('[data-hm-apk]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("__ap")=="https://x.test/super-agente.apk","il tasto apre il download dell'APK")
    pg.wait_for_timeout(2000)
    ok(pg.evaluate("Locale.cat.some(x=>x.id==='nano:aicore')"),"Gemini Nano compare nel catalogo dei modelli quando Android lo supporta")
    r=pg.evaluate("""(async()=>{localStorage.setItem('loc_grande','1');await Locale.scegli('nano:aicore');return await Locale.genera('Che cos\u2019\u00e8 una CILA?','Sei un tecnico')})()""")
    ok(str(r).startswith("RISPOSTA NANO"),"con Gemini Nano scelto, le risposte passano dal plugin nativo: "+str(r)[:40])
    ok(pg.evaluate("typeof __st.shareReceived")=="function","l'APK ascolta le condivisioni da altre app")
    pg.evaluate("__st.shareReceived({title:'Rilievo',texts:['ciao'],files:[{uri:'/data/cache/shared_files/a.pdf',name:'a.pdf',mimeType:'application/pdf'}]})"); pg.wait_for_timeout(1500)
    pg.wait_for_load_state()
    ok("vai=condivisi" in " ".join(navs),"dopo la condivisione si apre la schermata dei file condivisi")
    ch=pg.evaluate("JSON.parse(sessionStorage.getItem('put_cond')||'null')")
    ok(ch==["a.pdf","PDFDATA"],"il file condiviso va nella cache «condivisi» come nella PWA")
    pg.evaluate("document.querySelector('[data-gestoreia]').click()"); pg.wait_for_timeout(1500)
    ok(pg.evaluate("!!document.querySelector('#gi-ov [data-gi-apk]')"),"in Gestore IA c'è «Controlla se c'è un nuovo APK»")
    ok(pg.evaluate("!!document.querySelector('#gi-ov [data-gi-apkscarica]')") and "guscio" in pg.evaluate("document.querySelector('#gi-ov').innerText"),"e il tasto per scaricare il guscio nuovo, con le due versioni")
    pg.wait_for_timeout(1500)
    ok(pg.evaluate("typeof __st.appUrlOpen")=="function","l'APK ascolta le scorciatoie e il tasto del pannello rapido")
    pg.evaluate("__st.appUrlOpen({url:'superagente://vai/chiedi'})"); pg.wait_for_timeout(2500)
    ok(pg.evaluate("document.activeElement && document.activeElement.id")=="hm-q","«superagente://vai/chiedi» porta alla barra dei comandi")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
