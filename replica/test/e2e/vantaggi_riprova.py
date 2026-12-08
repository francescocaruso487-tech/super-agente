# v208 💰 Scheda Vantaggi automatica: senza rete non si segna subito il problema (riprova da sola); quando riesce l'avviso sparisce
import json
from playwright.sync_api import sync_playwright
S={"rotta":True,"giri":0}
V=[{"tit":"Bonus ristrutturazioni 50%","tipo":"detrazione","quanto":"50%","perche":"Prima casa.","come":"Bonifico parlante.","scad":"31/12/2026","serve":"","fonte":"Agenzia delle Entrate","link":"https://www.agenziaentrate.gov.it/","n":""}]
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    b=json.loads(r.request.post_data); sys_=json.dumps(b.get("systemInstruction",""))
    if "scaltro come una volpe" in sys_ and "array JSON" in sys_:
        S["giri"]+=1
        if S["rotta"]: return r.abort("internetdisconnected")
        return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":json.dumps(V)}]},"groundingMetadata":{"groundingChunks":[{"web":{"title":"ade","uri":"https://www.agenziaentrate.gov.it/"}}]}}]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"ESITO: CONFERMATO"}]}}]})
ok=True
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.route("https://ntfy.sh/**",lambda r:r.fulfill(json={}))
    ctx.route("**/data/catasto/config.json",lambda r:r.fulfill(json={"topic_avvisi":"prova"}))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8794/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    c=lambda s:(pg.evaluate(f"document.querySelector('{s}').click()"),pg.wait_for_timeout(500))
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); c("[data-ass-salva]"); c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Ristrutturazione bagno – Aversa"); c('[data-ass-crea]')
    pid=pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].id")
    pg.evaluate("window._t=[];const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>{if(ms===180000){window._t.push(f);return 0}return st(f,ms,...a)}")
    pg.evaluate(f"window._vantaggi('{pid}', false)"); pg.wait_for_timeout(2500)
    P=pg.evaluate("JSON.parse(localStorage.ass_problemi||'[]')"); rip=pg.evaluate("window._t.length")
    print("1) senza rete: avvisi",P,"| riprova in coda:",rip); ok&=(P==[] and rip==1)
    pg.evaluate(f"window._vantaggi('{pid}', false, 2)"); pg.wait_for_timeout(2500)
    P=pg.evaluate("JSON.parse(localStorage.ass_problemi||'[]').map(x=>x.dove+': '+x.msg)")
    print("2) terzo tentativo fallito -> avviso:",P); ok&=(len(P)==1)
    S["rotta"]=False; pg.evaluate("window._t[0]()"); pg.wait_for_timeout(3500)
    P=pg.evaluate("JSON.parse(localStorage.ass_problemi||'[]')"); voci=pg.evaluate("(JSON.parse(localStorage.ass_pratiche)[0].vant||{}).voci||[]")
    print("3) riprova riuscita: voci",len(voci),"| avvisi rimasti",P); ok&=(P==[] and len(voci)==1)
    print("errori JS:",errs); ok&=not errs; br.close()
print("ESITO:", "OK" if ok else "FALLITO")
