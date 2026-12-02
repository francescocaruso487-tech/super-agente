# 📑 prima la scaletta (approva / cambia) e 🎨 carta intestata nei Word (.docx con intestazione, logo, piè di pagina, firma)
import json, os, zipfile
from playwright.sync_api import sync_playwright
chiamate=[]; IMG=os.path.abspath(os.path.join(os.path.dirname(__file__),"img"))
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "SOLO LA SCALETTA" in q: txt="**Relazione tecnica illustrativa**\n1. Premessa – incarico e immobile\n2. Stato dei luoghi – descrizione\n3. Intervento – lavori previsti\n4. Conclusioni\n\nDati che mi mancano:\n- data di inizio lavori"
    else: txt="RELAZIONE TECNICA ILLUSTRATIVA\n## Premessa\nIl sottoscritto descrive l'intervento nell'immobile in {{IMMOBILE.INDIRIZZO}}.\n## Lavori previsti\n| N. | Lavorazione | Quantità |\n|---|---|---|\n| 1 | Demolizione rivestimenti | 25 mq |\n| 2 | Nuovo massetto | 6 mq |\n## Conclusioni\nL'intervento è conforme.\n\nNOTA PER TE: verifica le quantità."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_tecnico',JSON.stringify({nome:'Mario Rossi',titolo:'Geom.',albo:'Collegio Geometri Caserta n. 1234',pec:'rossi@pec.it'}));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{comune:'Marcianise',indirizzo:'Via Roma 1'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(450)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    c('[data-ptab=modelli]'); print("interruttore:", ev("document.querySelector('[data-ass-scaltog]').innerText"))
    c('[data-ass-az=relazione]'); pg.wait_for_timeout(600)
    print("chiesta la scaletta:", "SOLO LA SCALETTA" in chiamate[-1][1], "| in chat:", "Stato dei luoghi" in ev("document.querySelector('.ass-chat').innerText"), "| niente nel faldone:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc).length")==0)
    print("pulsanti:", ev("[...document.querySelectorAll('.ass-scal button')].map(b=>b.innerText)"))
    c('[data-ass-scalmod]'); ev("const t=document.querySelector('#ass-scaltxt'); t.value=t.value.replace('4. Conclusioni','4. Foto del sopralluogo\\n5. Conclusioni')")
    c('[data-ass-scalok]'); pg.wait_for_timeout(700)
    q=chiamate[-1][1]; print("documento con scaletta approvata:", "SCALETTA approvata" in q and "Foto del sopralluogo" in q and "SOLO LA SCALETTA" not in q)
    print("elaborato nel faldone:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc).length"), "| esito:", ev("(document.querySelector('.ass-reqok')||{}).innerText"))
    # carta intestata
    c('[data-ptab=doc]'); c('[data-ass-stile]')
    print("precompilata dal tecnico:", ev("document.querySelector('[data-st=firmatario]').value"), "|", ev("document.querySelector('[data-st=titoloFirma]').value"))
    for k,v in [("nome","Studio Tecnico Rossi"),("sotto","Ingegneria · Geometri"),("indirizzo","Via Napoli 5, Caserta"),("piede","Documento riservato al committente")]:
        ev(f"const i=document.querySelector('[data-st={k}]'); i.value='{v}'; i.dispatchEvent(new Event('input',{{bubbles:true}}))")
    pg.set_input_files("#ass-stlogo",os.path.join(IMG,"foto_gps.jpg")); pg.wait_for_timeout(800)
    print("anteprima:", ev("document.querySelector('.st-foglio').innerText.replace(/\\n/g,' | ')").replace("\n"," ")[:160], "| logo:", ev("!!document.querySelector('.st-testa img')"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v135-carta-intestata.png")
    c('[data-ass-stsalva]'); print("salvata:", ev("JSON.parse(localStorage.getItem('ass_stile')).nome"))
    with pg.expect_download() as dl: c('.ass-prod [data-ass-word]')
    d=dl.value; d.save_as("/tmp/el.docx"); z=zipfile.ZipFile("/tmp/el.docx"); n=z.namelist()
    print("docx:", d.suggested_filename, "| parti:", [x for x in n if "header" in x or "footer" in x or "media" in x])
    hd=z.read("word/header1.xml").decode(); ft=z.read("word/footer1.xml").decode(); dc=z.read("word/document.xml").decode()
    print("intestazione:", "Studio Tecnico Rossi" in hd and "rIdLogo" in hd, "| piè di pagina:", "Documento riservato" in ft and "NUMPAGES" in ft, "| tabella:", "<w:tbl>" in dc and "Demolizione rivestimenti" in dc, "| dato compilato:", "Via Roma 1" in dc, "| firma:", "Geom. Mario Rossi" in dc)
    import subprocess; print("Word valido (python-docx):", subprocess.run(["python3","-c","import docx;d=docx.Document('/tmp/el.docx');print(len(d.paragraphs), d.sections[0].header.paragraphs[-1].text[:40])"],capture_output=True,text=True).stdout.strip())
    with pg.expect_download() as dl2: c('[data-ass-zip]')
    print("zip con docx:", any(x.endswith(".docx") for x in ev("window.__ultimoZip.nomi")))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
