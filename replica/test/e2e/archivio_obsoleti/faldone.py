# 📁 Faldone: caricati (con categoria), file da software, preparati dallo Studio con stato, elaborato come da software, cosa serve, messaggio al cliente, ZIP
import json, os
from playwright.sync_api import sync_playwright
chiamate=[]; IMG=os.path.abspath(os.path.join(os.path.dirname(__file__),"img"))
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "REVISORE ESTERNO" in si: txt="🐟 Revisione a mente fresca\n1. Manca la planimetria.\n✏️ Da correggere (1 punto)"
    elif "ACCA PriMus" in q: txt="COMPUTO METRICO ESTIMATIVO\n| N. | Codice | Descrizione | U.M. | Quantità | Prezzo | Importo |\n|---|---|---|---|---|---|---|\n| 1 | E.01 | Demolizione rivestimenti | mq | 25 | 12,00 | 300,00 |\nDa completare in ACCA PriMus: importa la tabella, verifica i prezzi con il prezzario regionale, stampa e firma."
    elif "MESSAGGIO BREVE E CORTESE" in q: txt="Gentile cliente, per la pratica ci servono:\n- Titolo di proprietà\n- Documentazione fotografica"
    else: txt="RELAZIONE TECNICA ILLUSTRATIVA\nPremessa: intervento di rifacimento del bagno nell'immobile in {{IMM.INDIRIZZO}}, con demolizione e nuovi impianti, conforme alle norme vigenti e agli strumenti urbanistici del Comune."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['ingegnere'],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{cila:{descr:'Rifacimento bagno'}},compiti:[],imm:{comune:'Marcianise',indirizzo:'Via Roma 1'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(400)
    c('[data-ptab=doc]')
    print("tab:", ev("[...document.querySelectorAll('.ass-ptabs button')].map(b=>b.innerText.replace(/\\n/g,' ')).join(' | ')"))
    print("cosa serve (cila):", ev("[...document.querySelectorAll('.ass-chk')].map(b=>b.innerText.replace(/\\n/g,' ')).slice(0,3)"))
    pg.set_input_files("#ass-file",[os.path.join(IMG,"visura.pdf"),os.path.join(IMG,"foto_gps.jpg")]); pg.wait_for_timeout(800)
    open("/tmp/computo_bagno.dcf","wb").write(b"PRIMUS-DATI")
    pg.set_input_files("#ass-file-sw","/tmp/computo_bagno.dcf"); pg.wait_for_timeout(800)
    print("categorie:", ev("[...document.querySelectorAll('.ass-fcat')].map(e=>e.innerText)"))
    ev("const s=document.querySelector('[data-dosw]'); s.value='ACCA PriMus (computo)'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(500)
    print("software assegnato:", "ACCA PriMus (computo)" in ev("document.querySelector('.ass-fald').innerText"))
    # relazione dallo strumento
    c('[data-ptab=modelli]'); c('[data-ass-az=relazione]'); pg.wait_for_timeout(800)
    print("barra in chat:", ev("(document.querySelector('.ass-fbar')||{}).innerText||''"))
    # elaborato come da software
    c('[data-ptab=doc]')
    ev("const s=document.querySelector('#ass-swsel'); s.value=[...s.options].find(o=>o.value.includes('PriMus')).value"); ev("document.querySelector('#ass-swcosa').value='computo dei lavori del bagno'")
    c('[data-ass-swvai]'); pg.wait_for_timeout(900)
    q=chiamate[-1][1]; print("prompt software:", "«ACCA PriMus" in q and "Da completare in" in q and "computo dei lavori del bagno" in q, "| faldone nel prompt:", "=== FALDONE DELLA PRATICA ===" in chiamate[-1][0] and "computo_bagno.dcf" in chiamate[-1][0])
    c('[data-ptab=doc]')
    print("preparati:", ev("[...document.querySelectorAll('.ass-prod b')].map(e=>e.innerText)"))
    # stato e revisione
    ev("const s=document.querySelector('[data-docst]'); s.value='inviato'; s.dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(300)
    print("stato salvato:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.st).map(m=>m.st)"))
    ev("document.querySelectorAll('[data-ass-pesce]')[1].click()"); pg.wait_for_timeout(900)
    print("dopo 🐟 'Da correggere':", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.sw).map(m=>m.st)"))
    c('[data-ptab=doc]')
    # checklist: foto trovata automaticamente? cambia una voce
    print("auto trovati:", ev("[...document.querySelectorAll('.ass-chk-ok')].map(b=>b.innerText.replace(/\\n/g,' '))"))
    ev("document.querySelector('.ass-chk-manca').click()"); pg.wait_for_timeout(300)
    print("dopo tocco:", ev("document.querySelectorAll('.ass-chk-ok').length"))
    c('[data-ass-chiedidoc]'); pg.wait_for_timeout(900)
    print("messaggio al cliente:", "MESSAGGIO BREVE E CORTESE" in chiamate[-1][1])
    c('[data-ptab=doc]')
    with pg.expect_download() as dl: c('[data-ass-zip]')
    d=dl.value; print("zip:", d.suggested_filename, "| file:", ev("window.__ultimoZip.n"))
    print("cartelle:", ev("window.__ultimoZip.nomi.map(n=>n.split('/').slice(0,2).join('/'))"))
    import zipfile; zp="/tmp/fald.zip"; d.save_as(zp); z=zipfile.ZipFile(zp); print("zip valido:", z.testzip() is None, "| indice:", z.read("00 Indice del faldone.txt").decode()[:80].replace("\r\n"," / "))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v132-faldone.png", full_page=True)
    print("errori:",errs); b.close()
