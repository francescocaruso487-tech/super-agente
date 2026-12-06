# 💰 Scheda vantaggi della pratica: ricerca con verifica web, voci nuove evidenziate, notifica, "non interessa", approfondisci
import json
from playwright.sync_api import sync_playwright
log=[]; ntfy=[]; S={"giro":0}
V1=[{"tit":"Bonus ristrutturazioni 50%","tipo":"detrazione","quanto":"50% fino a 96.000 €","perche":"Prima casa, lavori di manutenzione straordinaria.","come":"Bonifico parlante, comunicazione ENEA entro 90 giorni.","scad":"31/12/2026","serve":"","fonte":"Agenzia delle Entrate","link":"https://www.agenziaentrate.gov.it/","n":""}]
V2=V1+[{"tit":"Conto Termico 3.0","tipo":"contributo","quanto":"fino al 65%","perche":"Sostituzione caldaia con pompa di calore.","come":"Domanda al GSE dopo i lavori.","scad":"","serve":"Potenza dell'impianto attuale","fonte":"GSE","link":"https://www.gse.it/","n":""}]
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    b=json.loads(r.request.post_data); sys_=json.dumps(b.get("systemInstruction",""))
    if "scaltro come una volpe" in sys_ and "array JSON" in sys_:
        S["giro"]+=1; log.append(("vantaggi", bool(b.get("tools"))))
        return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"```json\n"+json.dumps(V1 if S["giro"]==1 else V2)+"\n```"}]},"groundingMetadata":{"groundingChunks":[{"web":{"title":"agenziaentrate.gov.it","uri":"https://www.agenziaentrate.gov.it/"}}]}}]})
    log.append(("altro", "SPIRITO DA CONSULENTE" in sys_))
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Approfondimento del vantaggio."}]}}]})
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.route("https://ntfy.sh/**",lambda r:(ntfy.append((r.request.headers.get("title"),r.request.post_data)),r.fulfill(json={}))[1])
    ctx.route("**/data/catasto/config.json",lambda r:r.fulfill(json={"topic_avvisi":"prova"}))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); c("[data-ass-salva]"); c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Ristrutturazione bagno e caldaia – Aversa"); c('[data-ass-crea]')
    print("schede:",pg.eval_on_selector_all(".ass-ptabs button","b=>b.map(x=>x.innerText.replace(/\\n/g,''))"))
    c('[data-ptab="vantaggi"]'); print("prima:",pg.locator(".ass-vant").inner_text().replace("\n"," | ")[:200])
    c("[data-ass-vtcerca]"); pg.wait_for_timeout(1500)
    print("1) dopo la ricerca:",pg.locator(".ass-vant").inner_text().replace("\n"," | ")[:500])
    pid=pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].id")
    c('[data-ptab="chat"]'); pg.evaluate(f"window._vantaggi('{pid}', false)"); pg.wait_for_timeout(2500)
    print("   salvato:",pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].vant && JSON.parse(localStorage.ass_pratiche)[0].vant.voci.map(v=>v.tit+':'+v.nuovo)"), pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].vant.nuovi"))
    pg.evaluate("window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("2) giro automatico, scheda:",[x for x in pg.eval_on_selector_all(".ass-ptabs button","b=>b.map(x=>x.innerText.replace(/\\n/g,''))") if "Vantaggi" in x])
    print("   banner in chat:",pg.locator(".ass-vt-bar").inner_text() if pg.locator(".ass-vt-bar").count() else "!! manca")
    c('[data-ptab="vantaggi"]')
    print("   nuovi evidenziati:",pg.locator(".ass-vt.vt-nuovo").count(),"| notifiche:",ntfy)
    pg.screenshot(path="replica/screens/vantaggi.png",full_page=True)
    c('[data-ass-vtno="0"]'); print("3) dopo Non interessa:",pg.locator(".ass-vt").count(),"voci; esclusi:",pg.evaluate(f"JSON.parse(localStorage.ass_pratiche)[0].vant.no"))
    c('[data-ass-vtchat="0"]'); pg.wait_for_timeout(1500)
    print("4) approfondisci -> chiamate:",log, "| chat:",pg.locator(".ass-a").last.inner_text()[:80].replace("\n"," | ") if pg.locator(".ass-a").count() else "nessuna")
    print("errori JS:",errs); br.close()
