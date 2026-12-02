# 📐 schema dei locali dal rilievo, ✏️ segna sulle foto, 🤖 difetti trovati dall'assistente (riquadri sulla foto)
import json, os, zipfile
from playwright.sync_api import sync_playwright
IMG=os.path.abspath(os.path.join(os.path.dirname(__file__),"img")); chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); chiamate.append(body)
    txt=json.dumps({"difetti":[{"box_2d":[200,150,520,600],"label":"crepa diagonale","gravita":"alta"},{"box_2d":[600,500,900,900],"label":"macchia di umidità","gravita":"media"}],"nota":"Crepa a 45° vicino all'apertura: possibile cedimento. Verificare con fessurimetro."})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Rilievo via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{comune:'Marcianise'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    c('[data-ptab=attrezzi]')
    pg.fill("#ass-t-ril","altezza 2,70; soggiorno 5 per 4; cucina 3,5 per 3; bagno 2 per 2,5; camera 4 per 3,5; balcone 1,5 per 4; cantina 6 metri quadri")
    ev("document.querySelector('#ass-t-ril').dispatchEvent(new Event('input',{bubbles:true}))"); c('[data-ass-ril]')
    print("schema:", ev("document.querySelectorAll('.ass-schema-svg rect').length"), "rettangoli | testi:", ev("[...document.querySelectorAll('.ass-schema-svg text')].map(t=>t.textContent).filter(t=>/Soggiorno|Balcone|Cantina/.test(t))"))
    with pg.expect_download() as dl: c('[data-ass-schema="1"]')
    d=dl.value; d.save_as("/tmp/schema.png"); print("immagine:", d.suggested_filename, os.path.getsize("/tmp/schema.png")>3000)
    pg.set_input_files("#ass-t-foto",os.path.join(IMG,"foto_gps.jpg")); pg.wait_for_timeout(1500)
    fid0=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].sopr.foto[0].id")
    # segna a mano
    c('[data-ass-segna]'); print("editor aperto:", ev("!!document.querySelector('#ass-segna canvas')"))
    pg.fill("#ass-sg-txt","crepa 3 mm")
    bb=pg.locator("#ass-sg-c").bounding_box(); pg.mouse.move(bb["x"]+30,bb["y"]+30); pg.mouse.down(); pg.mouse.move(bb["x"]+150,bb["y"]+120,steps=5); pg.mouse.up(); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-sg=quota]').click()"); pg.mouse.move(bb["x"]+40,bb["y"]+bb["height"]-30); pg.mouse.down(); pg.mouse.move(bb["x"]+200,bb["y"]+bb["height"]-30,steps=5); pg.mouse.up()
    ev("document.querySelector('[data-sgf=salva]').click()"); pg.wait_for_timeout(1200)
    f=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].sopr.foto[0]"); print("foto segnata:", f["id"]!=fid0, "| originale tenuta:", f.get("orig")==fid0, "| segni:", [x["t"] for x in f.get("forme",[])])
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v138-attrezzi.png", full_page=True)
    # difetti dall'IA
    c('[data-ass-difetti]'); pg.wait_for_timeout(1200)
    print("immagine inviata all'IA:", any('inline_data' in x for x in chiamate[-1]["contents"][-1]["parts"]), "| editor con riquadri:", ev("!!document.querySelector('#ass-segna')"))
    ev("document.querySelector('[data-sgf=salva]').click()"); pg.wait_for_timeout(1200)
    f=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].sopr.foto[0]"); print("riquadri:", [x["s"] for x in f["forme"] if x["t"]=="riquadro"], "| nota:", "fessurimetro" in f["nota"])
    print("docs nel faldone:", ev("JSON.stringify((window.__x=0)||1)") and len(ev("[...document.querySelectorAll('.ass-foto img')]")))
    with pg.expect_download() as dl2: c('[data-ass-soprdoc]')
    dl2.value.save_as("/tmp/verb.docx"); z=zipfile.ZipFile("/tmp/verb.docx"); dc=z.read("word/document.xml").decode()
    print("verbale con schema:", "Schema dei locali" in dc, "| immagini:", len([n for n in z.namelist() if n.startswith("word/media/")]))
    pg.go_back(); pg.wait_for_timeout(300)
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
