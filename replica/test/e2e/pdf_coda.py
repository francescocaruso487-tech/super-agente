# 📎 PDF per il portale (unico e file numerati, limite e foto alleggerite) e ⏳ documenti in coda mentre lavori su altro
import json, os, time, zipfile
from playwright.sync_api import sync_playwright
IMG=os.path.abspath(os.path.join(os.path.dirname(__file__),"img")); chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append(q)
    t = "LETTERA AL CLIENTE" if "LETTERA" in q else "SINTESI PER IL CLIENTE" if "SINTESI" in q else "RELAZIONE TECNICA"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":f"{t}\n## Premessa\nTesto del documento con accenti: è, à, perché; € 1.200; superficie 20 m².\n| Vano | m² |\n|---|---|\n| Cucina | 10,50 |\n\nNOTA PER TE: ok."}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:2,n:0,ult:'',moduli:{},compiti:[],imm:{}},{id:'p2',fig:'geometra',team:[],cliente:'',titolo:'Altra pratica',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT); ctx.add_init_script("const _f=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('generateContent'))await new Promise(r=>setTimeout(r,1500));return _f(u,o)}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(300)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri=\"p1\"]').click()"); pg.wait_for_timeout(300)
    # coda: tre documenti di fila
    c('[data-ptab=modelli]'); c('[data-ass-az=relazione]'); c('[data-ptab=modelli]'); c('[data-ass-az=lettera]'); c('[data-ptab=modelli]'); c('[data-ass-az=sintesi]')
    c('[data-ptab=doc]'); print("in coda nel faldone:", ev("[...document.querySelectorAll('.ass-incorso b')].map(e=>e.innerText)"))
    c('[data-ass-studio]'); c('[data-ass-apri="p2"]'); print("barra lavori in altra pratica:", ev("(document.querySelector('.ass-lavori')||{}).innerText||''"))
    pg.fill("#ass-in","Domanda mentre aspetto"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.wait_for_timeout(6500)
    print("bozza intatta:", ev("document.querySelector('#ass-in').value"), "| avviso:", ev("(document.querySelector('.ass-avviso')||{}).innerText||''").replace("\n"," "))
    print("fatti tutti:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc).map(m=>m.az)"), "| niente in p2:", ev("JSON.parse(localStorage.getItem('ass_p_p2')||'[]').length"))
    c('[data-ass-apriavv]'); print("aperto il faldone giusto:", ev("A=document.querySelector('.ass-ph b').innerText"))
    # PDF portale
    pg.set_input_files("#ass-file",[os.path.join(IMG,"visura.pdf"),os.path.join(IMG,"foto_gps.jpg")]); pg.wait_for_timeout(800)
    c('[data-ass-pdfmix]'); print("voci:", ev("[...document.querySelectorAll('.ass-pdfv')].map(e=>e.innerText.trim())"))
    ev("document.querySelectorAll('[data-pdfgiu]')[0].click()"); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=30000) as dl: c('[data-ass-pdfvai]')
    d=dl.value; d.save_as("/tmp/portale.pdf"); pg.wait_for_timeout(500)
    print("pdf unico:", d.suggested_filename, "| esito:", ev("(document.querySelector('.ass-fald .ass-nota:last-child')||{}).innerText"))
    import subprocess; print("pagine:", subprocess.run(["pdfinfo","/tmp/portale.pdf"],capture_output=True,text=True).stdout.split("Pages:")[1].split("\n")[0].strip(), "| testo:", "perché" in subprocess.run(["pdftotext","/tmp/portale.pdf","-"],capture_output=True,text=True).stdout)
    ev("const s=document.querySelector('#ass-pdfmodo'); s.value='separati'; s.dispatchEvent(new Event('change',{bubbles:true}))")
    with pg.expect_download(timeout=30000) as dl2: c('[data-ass-pdfvai]')
    dl2.value.save_as("/tmp/portale.zip"); print("zip numerato:", zipfile.ZipFile("/tmp/portale.zip").namelist())
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
