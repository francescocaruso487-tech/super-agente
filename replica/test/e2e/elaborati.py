# elaborati nel Faldone: in chat solo la scheda parlata, il testo nel Faldone (in preparazione, leggi, modifica, elimina)
import json, time
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "RELAZIONE TECNICA completa" in q:
        time.sleep(1.5); txt="RELAZIONE TECNICA ILLUSTRATIVA\nPremessa: intervento di rifacimento del bagno nell'immobile in {{IMMOBILE.INDIRIZZO}} con demolizione dei rivestimenti e nuovi impianti idrici ed elettrici.\n\nConclusioni: l'intervento è conforme.\n\nNOTA PER TE: controlla la planimetria e inserisci la data di inizio lavori. Serve anche il DURC dell'impresa."
    else: txt="Certo, ti spiego: per il bagno basta la CILA."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{comune:'Marcianise',indirizzo:'Via Roma 1'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    c('[data-ptab=modelli]')
    ev("setTimeout(()=>{window.__chat=(document.querySelector('.ass-load')||{}).innerText; document.querySelector('[data-ptab=doc]').click(); setTimeout(()=>{window.__fald=(document.querySelector('.ass-incorso')||{}).innerText},100)},300); document.querySelector('[data-ass-az=relazione]').click()")
    pg.wait_for_timeout(2600)
    print("durante, in chat:", (ev("window.__chat") or "").replace("\n"," ")[:90]); print("durante, nel faldone:", (ev("window.__fald") or "").replace("\n"," ")[:80])
    c('[data-ptab=chat]')
    card=ev("(document.querySelector('.ass-doccard')||{}).innerText||''")
    print("scheda in chat:", card.replace("\n"," ")[:220]); print("testo NON in chat:", "Premessa" not in ev("document.querySelector('.ass-chat').innerText"), "| nota separata:", "NOTA PER TE" not in card and "planimetria" in card)
    c('[data-ass-apridoc]')
    print("visore:", ev("!!document.querySelector('.ass-viewer')"), "| testo compilato:", "Via Roma 1" in ev("document.querySelector('.ass-docbody').innerText"))
    c('[data-ass-moddoc]'); ev("const t=document.querySelector('#ass-doctxt'); t.value=t.value.replace('Conclusioni: l\\'intervento è conforme.','Conclusioni: intervento conforme, MODIFICATO A MANO.')"); c('[data-ass-salvadoc]')
    print("modifica salvata:", "MODIFICATO A MANO" in ev("document.querySelector('.ass-docbody').innerText"), "| data modifica:", "modificato il" in ev("document.querySelector('.ass-vmeta').innerText"))
    pg.go_back(); pg.wait_for_timeout(400)
    print("indietro → lista faldone:", ev("!document.querySelector('.ass-viewer') && !!document.querySelector('.ass-fald')"))
    c('[data-ass-apridoc]'); c('[data-ass-deldoc]')
    print("eliminato:", ev("document.querySelectorAll('.ass-prod').length")==0, "| traccia in chat:", "Elaborato eliminato" in ev("JSON.stringify(JSON.parse(localStorage.getItem('ass_p_p1')))"))
    c('[data-ptab=chat]'); pg.fill("#ass-in","Serve un permesso?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(900)
    print("risposta normale in chat:", "basta la CILA" in ev("document.querySelector('.ass-chat').innerText"), "| prompt chiede NOTA PER TE:", any("NOTA PER TE" in s for s,q in chiamate))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
