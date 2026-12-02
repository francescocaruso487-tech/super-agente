# 📜 registro norme da Normattiva + dati ricavati dalle anteprime (trafilatura) + 🎙️ Whisper sul telefono
import json, time
from playwright.sync_api import sync_playwright
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
oggi=time.strftime("%Y-%m-%d")
REG={"aggiornato":ora,"norme":{"dlgs81/2008":{"k":"dlgs81/2008","breve":"D.Lgs. 81/2008","nome":"Testo unico sicurezza sul lavoro","url":"https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2008-04-09;81","n_mod":70,"abrogata":False,"ultima":{"d":oggi,"atto":"DECRETO LEGISLATIVO 2 novembre 2026, n. 208","art":["art. 2","art. 15"],"tipi":["modifica"]},"eventi":[]},
 "dpr380/2001":{"k":"dpr380/2001","breve":"D.P.R. 380/2001","nome":"Testo unico edilizia","url":"https://www.normattiva.it/x","n_mod":71,"abrogata":False,"ultima":{"d":"2019-01-01","atto":"LEGGE 1 gennaio 2019, n. 1","art":[],"tipi":["modifica"]},"eventi":[]}},"non_trovate":[]}
NEWS=[{"id":"n1","titolo":"Bando regionale per la messa in sicurezza dei laboratori","sintesi":"","link":"https://x.it/1","fonte_nome":"Regione","pubblicata":ora,"aree":["sicurezza"],"normativa":True,"tipo":"ufficiale","nicchia":"edilizia"}]
AN={"n1":{"desc":"x","norme":["D.Lgs. 81/2008"],"scad":[{"d":"2027-03-31","c":"entro il"}],"euro":["fino a 50.000 €"],"v":3}}
DOC="RELAZIONE\nSecondo il D.Lgs. 81/2008, il D.P.R. 380/2001 e la L. 13/1989 il laboratorio seminterrato richiede verifiche.\n"
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'sicurezza',team:[],cliente:'',titolo:'Laboratorio seminterrato sicurezza D.Lgs. 81/2008',note:'laboratorio seminterrato messa in sicurezza',stato:'aperta',creata:Date.now(),agg:1,n:1,imm:{}}]));localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Prepara la relazione sul laboratorio seminterrato',d:1},{r:'a',fig:'sicurezza',t:%s,d:2,az:'relazione',doc:'Relazione tecnica',st:'bozza'}]));}"%json.dumps(DOC)
ntfy=[]
def nt(route):
    ntfy.append(route.request.post_data); route.fulfill(json={})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("**/data/norme.json",lambda r:r.fulfill(json=REG)); ctx.route("**/ntfy.sh/**",nt)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1200); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev(f"state.news={json.dumps(NEWS)};state.anteprime={json.dumps(AN)}")
    ev("apriNews(state.news[0])"); pg.wait_for_timeout(300)
    print("chip notizia:", ev("[...document.querySelectorAll('.pop-chips span')].map(x=>x.innerText)"))
    ev("document.querySelector('.pop-x, [data-chiudi]')&&document.querySelector('.pop-x, [data-chiudi]').click()")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-apri="p1"]')
    print("opportunità:", ev("(document.querySelector('.ass-opp-i small')||{}).innerText||''"))
    c('[data-ptab=doc]'); ev("const s=document.querySelector('[data-docst]'); s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(800)
    print("norme:", ev("[...document.querySelectorAll('.ass-norma')].map(x=>x.innerText.replace(/\\n/g,' ').slice(0,140))"))
    print("gate:", ev("(document.querySelector('.ass-gate ul')||{}).innerText||''").replace("\n"," | ")[:300])
    pg.wait_for_timeout(800); print("richiesta al bot per la norma sconosciuta:", ntfy)
    # 🎙️ Whisper
    print("libreria caricabile:", ev("Whisper._libreria().then(T=>typeof T.pipeline+' '+typeof T.env.backends.onnx)"))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1200); ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-fig="sicurezza"]'); c('[data-ass-diz]')
    print("pannello:", ev("(document.querySelector('.ass-whisper')||{}).innerText||''")[:160].replace("\n"," | "))
    c('[data-ass-wmotore][value=whisper]')
    print("motore:", ev("localStorage.getItem('dett_motore')"), "| modelli:", ev("[...document.querySelectorAll('#ass-wmod option')].map(o=>o.value)"))
    ev("Whisper.disponibile=()=>true;Whisper.avvia=async()=>{};Whisper.ferma=async(cb)=>{cb&&cb('Trascrivo sul telefono…');return 'presentare la ciglia entro venerdì'}")
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1200); ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    ev("Whisper.disponibile=()=>true;Whisper.avvia=async()=>{};Whisper.ferma=async(cb)=>{cb&&cb('Trascrivo sul telefono…');return 'presentare la ciglia entro venerdì'}")
    c('[data-ass-apri="p1"]')
    c('[data-ass-wa=ass-in]'); print("in ascolto:", ev("!!document.querySelector('.wa-reg')"))
    c('[data-ass-wa=ass-in]'); pg.wait_for_timeout(400)
    print("testo dettato:", ev("document.querySelector('#ass-in').value"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:", errs); b.close()
