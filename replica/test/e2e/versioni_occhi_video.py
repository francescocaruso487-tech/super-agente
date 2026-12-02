# 🕘 versioni dell'elaborato (modifica, rigenera, confronto, ripristino), 🐟🐟 revisione a più occhi, 🎬 riassumi il video
import json
from playwright.sync_api import sync_playwright
chiamate=[]; N=[0]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; parts=body["contents"][-1]["parts"]; chiamate.append((si,q,parts))
    if "REVISORE ESTERNO" in si: txt="🐟 Revisione\nTutto bene.\n✅ Pronto da inviare"
    elif "RIASSUNTO" in q: txt="Di cosa parla: novità PriMus.\n- 02:10 importazione prezzari"
    else:
        N[0]+=1; txt=f"RELAZIONE TECNICA\nPremessa del lavoro.\nIl bagno sarà rifatto con nuovi impianti.\nVersione numero {N[0]}.\n\nNOTA PER TE: ok."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['ingegnere'],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{comune:'Marcianise'}}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    c('[data-ptab=modelli]'); c('[data-ass-az=relazione]'); c('[data-ass-apridoc]')
    c('[data-ass-moddoc]'); ev("const t=document.querySelector('#ass-doctxt'); t.value=t.value.replace('nuovi impianti','nuovi impianti e piastrelle in gres')"); c('[data-ass-salvadoc]')
    print("versioni dopo modifica:", ev("document.querySelector('[data-ass-vers]').innerText"))
    c('[data-ass-rigen]'); pg.wait_for_timeout(500)
    M=ev("JSON.parse(localStorage.getItem('ass_p_p1'))"); docs=[m for m in M if m.get('doc')]
    print("dopo rigenera: elaborati", len(docs), "| versioni", len(docs[-1].get('ver',[])), "| traccia:", any('Rigenerato' in (m.get('t') or '') for m in M if m.get('r')=='v'))
    c('[data-ass-apridoc]'); c('[data-ass-vers]'); ev("document.querySelectorAll('[data-ass-vcmp]')[0].click()"); pg.wait_for_timeout(300)
    print("confronto:", ev("document.querySelector('.ass-vers small').innerText"), "| aggiunto:", ev("[...document.querySelectorAll('.ass-diff ins')].map(e=>e.innerText.trim())"), "| tolto:", ev("[...document.querySelectorAll('.ass-diff del')].map(e=>e.innerText.trim())"))
    c('[data-ass-vripr]'); print("ripristinato:", "gres" in ev("document.querySelector('.ass-docbody').innerText"), "| versioni:", ev("JSON.parse(localStorage.getItem('ass_p_p1')).filter(m=>m.doc)[0].ver.length"))
    # più occhi
    c('[data-ass-occhi]'); ev("document.querySelector('[data-occhio=avvocato]').checked=true")
    k=len(chiamate); c('[data-ass-occhivai]'); pg.wait_for_timeout(1600)
    rv=[x for x in chiamate[k:] if "REVISORE ESTERNO" in x[0]]
    print("revisori:", len(rv), "| punti di vista:", ["GEOMETRA" in x[0] for x in rv], ["AVVOCATO" in x[0] for x in rv])
    # riassumi video
    ev("state.news=[{id:'v1',titolo:'PriMus: novità importazione prezzari',tipo:'video',link:'https://www.youtube.com/watch?v=NE-Qw8ZN9fQ',fonte_nome:'ACCA',prof:['geometra'],pubblicata:new Date().toISOString()}]")
    ev("window.riassumiVideo('v1')"); pg.wait_for_timeout(1200)
    q,parts=chiamate[-1][1],chiamate[-1][2]; print("video:", "RIASSUNTO" in q, "| file_data:", any('file_data' in x and 'youtube.com' in x['file_data']['file_uri'] for x in parts))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
