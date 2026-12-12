# Pannello chiavi semplice: una scheda per IA; se manca il campo è aperto, se c'è dice «già inserita» e «Sostituisci» apre il campo
import json
from playwright.sync_api import sync_playwright
H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}
def ok(r):
    if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=H)
    if r.request.method=="GET": return r.fulfill(json={"data":[{"id":"kilo-auto/free"},{"id":"gpt-oss-120b"},{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Funziono."}}],"usage":{"total_tokens":10}},headers=H)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://integrate.api.nvidia.com/**",lambda r:r.abort("failed"))
    ctx.route("https://generativelanguage.googleapis.com/**",lambda r:r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]},headers=H))
    for u in ["https://openrouter.ai/**","https://api.kilo.ai/**","https://oai.endpoints.kepler.ai.cloud.ovh.net/**","https://router.requesty.ai/**","https://api.groq.com/**"]: ctx.route(u,ok)
    ctx.add_init_script("localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_okey','\"sk-or-v1-vecchiavecchiavecchia1234\"')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-imp','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(500)
    def c(s): pg.evaluate(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(500)
    print("riepilogo:",pg.locator(".ass-kriep").inner_text())
    print("schede:",[x.split("\n")[0] for x in pg.locator(".ass-kcard .ass-khead").all_inner_texts()])
    print("OpenRouter:",pg.locator(".ass-kcard").first.inner_text().replace("\n"," | ")[:200])
    assert not pg.locator("#ass-okey").is_visible(), "il campo OpenRouter deve essere nascosto se la chiave c'è"
    assert pg.locator("#ass-gkey").is_visible(), "il campo Groq deve essere aperto se manca"
    pg.screenshot(path="replica/screens/pannello_chiavi.png",full_page=True)
    c('[data-ass-kcambia="okey"]'); print("dopo Sostituisci, campo visibile:",pg.locator("#ass-okey").is_visible())
    pg.fill("#ass-okey","sk-or-v1-"+"n"*40); pg.fill("#ass-gkey","gsk_"+"g"*30)
    c('[data-ass-provaf="groq"]'); pg.wait_for_timeout(500); print("prova Groq nella sua scheda:",pg.locator("#ass-esito-groq").inner_text())
    c('.ass-kcard [data-ass-orprova]'); pg.wait_for_timeout(800); print("prova OpenRouter nella sua scheda:",pg.locator("#ass-esito-openrouter").inner_text()[:120])
    c('[data-ass-provaf="kilo"]'); pg.wait_for_timeout(600); print("prova Kilo:",pg.locator("#ass-esito-kilo").inner_text()[:120])
    c("[data-ass-salva]")
    print("conferma:",pg.locator(".ass-okbox").inner_text())
    print("chiave OpenRouter sostituita:",pg.evaluate("JSON.parse(localStorage.ass_okey)").endswith("nnnn"))
    print("riepilogo dopo:",pg.locator(".ass-kriep").inner_text()[:30])
    pg.evaluate("localStorage.setItem('ass_nkey','\"nvapi-xxxxxxxxxxxxxxxxxxxxxxxx\"');localStorage.setItem('ass_key','\"AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX\"')")
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-imp','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(500)
    print("OVH scheda:",pg.locator("#ass-esito-ovh").locator("xpath=..").inner_text().replace("\n"," | ")[:160])
    c("[data-ass-provatutte]"); pg.wait_for_timeout(9000)
    print("PROVA TUTTE:",pg.locator("#ass-provatutte").inner_text())
    print("esito Google:",pg.locator("#ass-esito-google").inner_text())
    pg.screenshot(path="replica/screens/prova_tutte.png")
    print("errori JS:",errs); assert not errs; br.close()
