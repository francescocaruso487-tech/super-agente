import json, docx
from playwright.sync_api import sync_playwright
n={"c":0}
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); q=body["contents"][-1]["parts"][-1]["text"]; n["c"]+=1; n["q"]=q
    if "Appunti del sopralluogo" in q: txt="Premessa: sopralluogo presso l'immobile di {{CLIENTE.NOME}}.\nStato dei luoghi: crepa sul muro della cucina (foto 1)."
    else: txt="Verifico.\nCALCOLO: tolleranze | quando=entro il 24 maggio 2024; su=85; par=Superficie utile (m²); prog=85; ril=88,5"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Casa via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}
window.Tesseract={createWorker:async()=>({recognize:async()=>({data:{text:'REPUBBLICA ITALIANA\\nCARTA DI IDENTITA\\nCOGNOME / SURNAME\\nESPOSITO\\nNOME / NAME\\nGIUSEPPE\\nLUOGO E DATA DI NASCITA\\nCASERTA (CE) 12.03.1970\\nCODICE FISCALE SPSGPP70C12B963X'}}),terminate:async()=>{}})};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio(); document.querySelector('.ass-area [data-ass-apri]').click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-ptab=attrezzi]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-t-ril","altezza 2,70; soggiorno 5 per 4; cucina 3,5 per 3; bagno 6 metri quadri; balcone 1,5 per 4; cantina 3 per 2")
    pg.evaluate("document.querySelector('[data-ass-ril]').click()"); pg.wait_for_timeout(300)
    print("rilievo:",pg.evaluate("document.querySelector('.ass-attr .ass-calcres').innerText.replace(/\\n/g,' | ')"))
    print("fatto:",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.map(f=>f.t)"))
    with pg.expect_download() as d: pg.evaluate("document.querySelector('[data-ass-rilw]').click()")
    dd=docx.Document(d.value.path()); print("word rilievo: tabelle",len(dd.tables),"righe",len(dd.tables[1].rows), dd.paragraphs[0].text)
    pg.set_input_files("#ass-t-foto",[__import__("os").path.dirname(__import__("os").path.abspath(__file__))+"/img/f0.jpg",__import__("os").path.dirname(__import__("os").path.abspath(__file__))+"/img/f1.jpg"]); pg.wait_for_timeout(1500)
    print("foto:",pg.evaluate("document.querySelectorAll('.ass-foto img').length"))
    fid=pg.evaluate("document.querySelector('.ass-foto textarea').id")
    pg.fill("#"+fid,"crepa sul muro della cucina"); pg.fill("#ass-t-snote","Sopralluogo con il proprietario")
    pg.evaluate("document.querySelector('[data-ass-soprai]').click()"); pg.wait_for_timeout(1500)
    print("verbale AI:", pg.evaluate("(document.querySelector('#ass-t-stesto')||{}).value"), "| inviato:", n.get("q","")[:80])
    with pg.expect_download() as d: pg.evaluate("document.querySelector('[data-ass-soprdoc]').click()")
    dd=docx.Document(d.value.path()); print("word sopralluogo: immagini",len(dd.inline_shapes), "| testo:", [x.text for x in dd.paragraphs if x.text][:5])
    pg.set_input_files("#ass-t-ocr",__import__("os").path.dirname(__import__("os").path.abspath(__file__))+"/img/f0.jpg"); pg.wait_for_timeout(1500)
    print("ocr dati:",pg.evaluate("[...document.querySelectorAll('.ass-attr')].pop().querySelector('.ass-calcres').innerText.replace(/\\n/g,' | ')"))
    pg.evaluate("document.querySelector('[data-ass-ocrok]').click()"); pg.wait_for_timeout(800)
    print("cliente:",pg.evaluate("localStorage.getItem('ass_clienti')"))
    pg.evaluate("document.querySelector('[data-ptab=doc]').click()"); pg.wait_for_timeout(300)
    print("doc:",pg.evaluate("[...document.querySelectorAll('.ass-doc')].map(e=>e.innerText.replace(/\\n/g,' '))"))
    pg.evaluate("document.querySelector('[data-ptab=chat]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Il soggiorno è più grande del progetto, rientra nelle tolleranze?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    print("tolleranze:",pg.evaluate("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,260)"))
    pg.evaluate("document.querySelector('[data-ptab=attrezzi]').click()"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/attr.png",full_page=False)
    print("errori:",errs); b.close()
