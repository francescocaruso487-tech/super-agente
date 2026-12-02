# 🗂️ bacheca, ❓ verifiche in sospeso, 📊 cronoprogramma, 🔗 collegamenti, 🗺️ perché, 🗓️ punto della settimana, 📰 notizia → pratiche
import json, time
from playwright.sync_api import sync_playwright
oggi=time.strftime("%Y-%m-%d"); ieri=time.strftime("%Y-%m-%d",time.localtime(time.time()-86400)); tra3=time.strftime("%Y-%m-%d",time.localtime(time.time()+3*86400))
vecchio=int((time.time()-20*86400)*1000)
CL=[{"id":"c1","nome":"Mario Rossi","tel":"3331234567","tipo":"privato"},{"id":"c2","nome":"Anna Rossi","tipo":"privato"}]
PR=[{"id":"p1","fig":"geometra","team":[],"cliente":"c1","titolo":"CILA bagno","note":"","stato":"aperta","creata":vecchio,"agg":vecchio,"n":2,"ult":"","imm":{"indirizzo":"Via Roma 1","comune":"Marcianise","foglio":"12","particella":"345"},
     "compiti":[{"fig":"","t":"Deposito CILA","d":tra3,"ok":False,"cr":vecchio},{"fig":"","t":"Visura","d":ieri,"ok":False}],"decisioni":[{"chi":"cliente","t":"Piatto doccia o vasca?","ok":False}]},
    {"id":"p2","fig":"geometra","team":[],"cliente":"c1","titolo":"Accatastamento garage","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{"indirizzo":"Via Roma 1","comune":"Marcianise"}},
    {"id":"p3","fig":"geometra","team":[],"cliente":"c2","titolo":"SCIA villetta","stato":"aperta","creata":1,"agg":1,"n":1,"imm":{"indirizzo":"Via Roma 7","comune":"Marcianise"}}]
RISP="Per la CILA serve la relazione asseverata.\n\n📌 Su cosa mi baso: DPR 380/2001.\n❓ Da verificare: regolamento edilizio di Marcianise; vincoli paesaggistici sull'area"
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_clienti',JSON.stringify(%s));localStorage.setItem('ass_pratiche',JSON.stringify(%s));}"%(json.dumps(CL),json.dumps(PR))
def gem(route):
    if route.request.method=="GET": return route.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in route.request.url: return route.fulfill(status=429,body="{}")
    route.fulfill(status=200,content_type="application/json",body=json.dumps({"candidates":[{"content":{"parts":[{"text":RISP}]}}],"usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":10}}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT); ctx.route("**/generativelanguage.googleapis.com/**",gem)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    print("punto della settimana:", ev("document.querySelector('.ass-punto')?.innerText.replace(/\\n+/g,' | ').slice(0,260)"))
    c('[data-ass-puntox]'); print("punto chiuso:", ev("!document.querySelector('.ass-punto')"))
    c('[data-ass-bacheca]'); print("colonne:", ev("[...document.querySelectorAll('.ass-kcol>b')].map(x=>x.innerText)"))
    c('[data-ass-fase="p2|corso"]'); c('[data-ass-fase="p1|cliente"]'); print("dopo ▶:", ev("[...document.querySelectorAll('.ass-kcol')].map(k=>k.querySelectorAll('.ass-kcard').length)"), "| sollecito?", ev("document.body.innerText.includes('sollecitare')"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    c('[data-ass-vaip="p1"]'); print("aperta:", ev("document.querySelector('.ass-ph b')?.innerText"))
    pg.fill("#ass-in","Che pratica serve?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); c('[data-ass-wa=ass-in]'); pg.wait_for_timeout(1500)
    c('[data-ptab=compiti]')
    print("verifiche:", ev("[...document.querySelectorAll('.ass-verif .ass-comp b')].map(x=>x.innerText)"))
    print("fase:", ev("document.querySelector('#ass-fase').value"))
    print("cronoprogramma:", ev("[...document.querySelectorAll('.ass-gr')].map(r=>r.querySelector('.ass-gl').innerText+':'+r.querySelector('i').className)"))
    ev("document.querySelector('[data-ver=\"0\"]').click()"); pg.wait_for_timeout(300); print("verificata:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].verifiche.map(v=>v.ok)"))
    c('[data-ass-ver2c="1"]'); print("verifica → compito:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].compiti.slice(-1)[0].t"))
    ev("document.querySelector('#ass-dec-0').value='Piatto doccia';document.querySelector('#ass-decp-0').value='Il cliente è anziano, niente gradino'"); c('[data-ass-decok="0"]')
    print("decisione:", ev("document.querySelector('.ass-deci-s')?.innerText"), "| nei fatti:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.slice(-1)[0].t"))
    c('[data-ptab=dati]'); print("collegamenti:", ev("[...document.querySelectorAll('.ass-comp-b small')].map(x=>x.innerText).filter(x=>/documentato|dedotto/.test(x))"))
    # notizia
    ev("state.news=[{id:'n1',titolo:'CILA: nuovo modello unico e relazione asseverata',sintesi:'Cambia la CILA per gli interventi edilizi',prof:['geometra'],fonte_nome:'Test',link:'https://x.it'}]")
    print("notizia → pratiche:", ev("(window.praticheInteressate('n1').match(/data-notizia-pratica=\"[^\"]+\"/g)||[])"))
    ev("window.notiziaInPratica('p1','n1')"); pg.wait_for_timeout(300); print("bozza:", ev("document.querySelector('#ass-in').value.slice(0,60)"))
    c('[data-ass-studio]'); c('[data-ass-age]'); c('[data-ass-punto]'); print("punto da agenda:", ev("!!document.querySelector('.ass-punto')"))
    print("errori:",errs); b.close()
