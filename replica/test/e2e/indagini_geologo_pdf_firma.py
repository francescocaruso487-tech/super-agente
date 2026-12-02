# Geologo nello Studio, visura PDF letta sul telefono, foto con data e GPS, firma col dito nel verbale Word
import json, os, docx
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__))+"/img/"
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Servono indagini.\nCALCOLO: vseq | strati=2 160; 8 280; 15 450; 10 900; top=T2; ag=0,18; f0=2,4; tc=0,35\nDOCUMENTO: indagini"}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Anna De Luca'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geologo',team:[],cliente:'c1',titolo:'Anna De Luca – casa su versante',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True,geolocation={"latitude":40.81,"longitude":14.61},permissions=["geolocation"])
    ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(200)
    print("figura geologo:", ev("!!document.querySelector('[data-ass-fig=geologo]')"))
    ev("document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Il terreno è su un versante in zona sismica 2: che indagini servono?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    print("ruolo geologo nel prompt:", "geologo:" in sysp[-1], "| strumenti:", "vseq" in sysp[-1] and "cattop" in sysp[-1], "| modelli:", "relgeo" in sysp[-1])
    print("scheda Vs,eq:", ev("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,160)"))
    print("proposta documento:", ev("[...document.querySelectorAll('.ass-a')].map(e=>e.innerText).filter(t=>t.includes('Lo preparo'))[0]?.slice(0,90)"))
    ev("document.querySelector('[data-ptab=attrezzi]').click()"); pg.wait_for_timeout(300)
    # PDF
    pg.set_input_files("#ass-t-ocrf",D+"visura.pdf")
    for i in range(40):
        pg.wait_for_timeout(500)
        if ev("!!document.querySelector('[data-ass-ocrok]')") or ev("!!document.querySelector('.ass-err')"): break
    print("errore pdf:", ev("(document.querySelector('.ass-err')||{}).textContent"))
    print("pdf dati:", ev("[...document.querySelectorAll('.ass-attr')].pop().querySelector('.ass-calcres')?.innerText.replace(/\\n/g,' | ')"))
    ev("document.querySelector('[data-ass-ocrok]')?.click()"); pg.wait_for_timeout(600)
    print("pdf in Doc:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].imm"))
    # foto con GPS + una senza (GPS dal telefono)
    pg.set_input_files("#ass-t-fotog",[D+"foto_gps.jpg",D+"f1.jpg"]); pg.wait_for_timeout(2500)
    print("foto:", ev("[...document.querySelectorAll('.ass-fmeta')].map(e=>e.innerText)"))
    # firma
    ev("document.querySelector('[data-ass-firma=tecnico]').click()"); pg.wait_for_timeout(300)
    bb=pg.locator("#ass-firma canvas").bounding_box(); pg.mouse.move(bb["x"]+20,bb["y"]+60); pg.mouse.down()
    for k in range(12): pg.mouse.move(bb["x"]+30+k*20,bb["y"]+60+(k%3)*15)
    pg.mouse.up(); ev("document.querySelector('#ass-firma [data-f=ok]').click()"); pg.wait_for_timeout(300)
    print("firma salvata:", ev("!!document.querySelector('.ass-firma img')"))
    with pg.expect_download() as d: ev("document.querySelector('[data-ass-soprdoc]').click()")
    dd=docx.Document(d.value.path()); print("Word: immagini", len(dd.inline_shapes), "| didascalie:", [x.text[:110] for x in dd.paragraphs if x.text.startswith("Foto") or x.text.startswith("Posizione")])
    print("errori:",errs); b.close()
