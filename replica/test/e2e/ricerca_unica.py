# 🔎 ricerca unica nello Studio: clienti, pratiche, elaborati, file, conversazioni; apertura del risultato; anche dalla scheda Cerca
import json, os
from playwright.sync_api import sync_playwright
IMG=os.path.abspath(os.path.join(os.path.dirname(__file__),"img")); chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    return r.fulfill(status=429,json={"error":{"message":"q"}})
CL="[{id:'c1',nome:'Mario Rossi',cf:'RSSMRA70C12B963X',tel:'3331234567',tipo:'privato'},{id:'c2',nome:'Anna Bianchi',tipo:'privato'}]"
M1="[{r:'u',t:'Il cliente chiede se il soppalco in legno va dichiarato',d:1700000000000},{r:'a',fig:'geometra',t:'Sì, il soppalco cambia la superficie utile.',d:1700000001000},{r:'a',fig:'geometra',doc:true,az:'relazione',t:'RELAZIONE TECNICA\\nIntervento sul soppalco in legno della mansarda.',d:1700000002000}]"
PRAT="[{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'Rossi – CILA mansarda',note:'',stato:'aperta',creata:1,agg:5,n:0,ult:'',moduli:{},compiti:[{t:'Chiedere planimetria al Catasto',ok:false}],imm:{indirizzo:'Via Roma 1',comune:'Marcianise'}},{id:'p2',fig:'avvocato',team:[],cliente:'c2',titolo:'Bianchi – sfratto',note:'',stato:'archiviata',creata:1,agg:2,n:0,ult:'',moduli:{},compiti:[],imm:{}}]"
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_clienti',JSON.stringify("+CL+"));localStorage.setItem('ass_pratiche',JSON.stringify("+PRAT+"));localStorage.setItem('ass_p_p1',JSON.stringify("+M1+"));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    # un file nel faldone della p1
    ev("document.querySelector('[data-ass-apri=\"p1\"]').click()"); pg.wait_for_timeout(300); ev("document.querySelector('[data-ptab=doc]').click()"); pg.wait_for_timeout(300)
    pg.set_input_files("#ass-file",os.path.join(IMG,"visura.pdf")); pg.wait_for_timeout(800)
    ev("document.querySelector('[data-ass-studio]').click()"); pg.wait_for_timeout(300)
    def cerca(q):
        pg.fill("#ass-cerca-st",q); pg.wait_for_timeout(700)
        return ev("[...document.querySelectorAll('.ass-cr-g')].map(g=>g.querySelector('b').innerText.replace(/\\n/g,' ')+': '+[...g.querySelectorAll('.ass-cr b')].map(x=>x.innerText).join(' / '))")
    print("soppalco:", cerca("soppalco"))
    print("rossi:", cerca("rossi"))
    print("codice fiscale:", cerca("RSSMRA70"))
    print("visura (file):", cerca("visura"))
    print("planimetria (compito):", cerca("planimetria catasto"))
    print("evidenziato:", ev("document.querySelector('.ass-cr mark')?.innerText"))
    print("nessuno:", cerca("zzzqqq") or ev("document.querySelector('.ass-cerca-ris')?.innerText.slice(0,40)"))
    cerca("soppalco"); ev("[...document.querySelectorAll('.ass-cr')].find(b=>b.dataset.assRis.startsWith('el:')).click()"); pg.wait_for_timeout(500)
    print("apre l'elaborato:", ev("!!document.querySelector('.ass-viewer') && document.querySelector('.ass-docbody').innerText.includes('soppalco')"))
    ev("document.querySelector('[data-ass-studio]').click()"); pg.wait_for_timeout(300)
    cerca("soppalco"); ev("[...document.querySelectorAll('.ass-cr')].find(b=>b.dataset.assRis.startsWith('msg:')).click()"); pg.wait_for_timeout(600)
    print("apre la conversazione:", ev("!!document.querySelector('.ass-trovato')"))
    ev("document.querySelector('[data-ass-studio]').click()"); pg.wait_for_timeout(300)
    cerca("Bianchi"); ev("[...document.querySelectorAll('.ass-cr')].find(b=>b.dataset.assRis.startsWith('cli:')).click()"); pg.wait_for_timeout(400)
    print("apre il cliente:", ev("document.querySelector('.ass-ph b')?.innerText"))
    # scheda Cerca (notizie)
    ev("vaiTab('archivio')"); pg.wait_for_timeout(300); pg.fill("#cerca","soppalco"); pg.wait_for_timeout(600)
    print("nella scheda Cerca:", ev("document.querySelector('#lista-archivio .gruppo')?.innerText"), ev("document.querySelectorAll('[data-studio-ris]').length"))
    ev("document.querySelector('[data-studio-ris]').click()"); pg.wait_for_timeout(500); print("dalla scheda Cerca apre:", ev("document.querySelector('.ass-ph b')?.innerText"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
