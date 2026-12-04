# 📚 apprendimento automatico: gli assistenti studiano da soli le cose da imparare; le notizie vecchie non compaiono
import json, time
from playwright.sync_api import sync_playwright
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()); vecchia=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time()-60*86400))
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    txt="K1 | geometra | Portale SUE Campania | Dal 2026 le pratiche edilizie si presentano sul portale unico regionale con SPID.\nK2 | SCARTA | pubblicitario" if "multidisciplinare" in sysmsg else "ok"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
NEWS=[{"id":"v1","titolo":"Nuovo portale per le pratiche edilizie: come funziona","link":"https://x.it/v","pubblicata":vecchia,"nicchia":"edilizia","prof":["geometra"]},
      {"id":"r1","titolo":"Nuovo portale SUE regionale: come funziona","link":"https://x.it/r","pubblicata":ora,"nicchia":"edilizia","prof":["geometra"]},
      {"id":"r2","titolo":"Nuova app per misurare le stanze: come funziona","link":"https://x.it/a","pubblicata":ora,"nicchia":"edilizia","prof":["geometra"]}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_avvisi',JSON.stringify('no'));localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)))}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev(f"state.news={json.dumps(NEWS)}"); ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    ev("A_imp()") if False else ev("document.querySelector('[data-ass-impara]').click()"); pg.wait_for_timeout(400)
    tx=ev("document.body.innerText"); print("vecchia in lista:", "pratiche edilizie: come" in tx, "| recenti in lista:", "SUE regionale" in tx)
    ev("window._autoApprendimento(true)"); pg.wait_for_timeout(2500)
    print("imparato:", [x["nome"] for x in json.loads(ev("localStorage.getItem('ass_apprese')") or "[]")])
    ev("aggiornaStudio()"); pg.wait_for_timeout(300); tx=ev("document.body.innerText")
    print("riquadro imparato:", "Imparato da soli" in tx, "| ancora da imparare SUE:", "Nuovo portale SUE regionale" in tx)
    print("errori:", errs); b.close()
