# 🌉 Ponte Cloudflare: copia del codice, indirizzo, prova; Kilo/NVIDIA/SambaNova/Z.ai passano dal ponte, le altre no
import json
from playwright.sync_api import sync_playwright
H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}; log=[]
def ponte(r):
    u=r.request.url; log.append(("ponte",u.split("workers.dev")[1]))
    if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=H)
    if u.rstrip("/").endswith("workers.dev"): return r.fulfill(json={"ponte":"Super Agente","ok":True},headers=H)
    if r.request.method=="GET": return r.fulfill(json={"data":[{"id":"kilo-auto/free"},{"id":"glm-4.7-flash"},{"id":"gpt-oss-120b"}]},headers=H)
    m=json.loads(r.request.post_data)["model"]; return r.fulfill(json={"choices":[{"message":{"content":"ok dal ponte "+m}}]},headers=H)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block",permissions=["clipboard-read","clipboard-write"])
    ctx.route("https://ponte.test.workers.dev/**",ponte)
    for h in ["api.kilo.ai","integrate.api.nvidia.com","api.sambanova.ai","api.z.ai"]: ctx.route(f"https://{h}/**",lambda r:(log.append(("DIRETTO",r.request.url)),r.abort("failed")))
    ctx.add_init_script("localStorage.setItem('ass_auto','false');localStorage.setItem('ass_nkey','\"nvapi-xxxxxxxxxxxxxxxxxxxxxxx\"');localStorage.setItem('ass_skey','\"sn-xxxxxxxxxxxxxxxxxxxxxxxxx\"');localStorage.setItem('ass_zkey','\"zzzzzzzzzzzzzzzzzzzzzzzzzzz\"')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500); pg.evaluate("vaiTab('studio'); window.aggiornaStudio()")
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-imp','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(500)
    def c(s): pg.evaluate(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(600)
    print("scheda ponte:",pg.locator("#ass-esito-ponte").locator("xpath=..").inner_text().replace("\n"," | ")[:220])
    c("[data-ass-copiaponte]"); cod=pg.evaluate("navigator.clipboard.readText()")
    print("codice copiato:",len(cod),"caratteri; origine giusta:", 'const APP = "http://localhost:8793"' in cod, "| tasto:",pg.locator("[data-ass-copiaponte]").inner_text())
    pg.fill("#ass-ponte","ponte.test.workers.dev"); c("[data-ass-provaponte]"); pg.wait_for_timeout(500); print("prova ponte:",pg.locator("#ass-esito-ponte").inner_text())
    c("[data-ass-salva]"); print("salvato:",pg.evaluate("localStorage.ass_ponte"))
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-imp','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(500)
    c("[data-ass-provatutte]"); pg.wait_for_timeout(14000); print("TUTTE:",pg.locator("#ass-provatutte").inner_text())
    print("chiamate dirette alle IA bloccate (devono essere 0):",[x for x in log if x[0]=="DIRETTO"])
    print("passate dal ponte:",sorted(set(x[1].split("/")[1] for x in log if x[0]=="ponte" and x[1].count("/")>1)))
    pg.screenshot(path="replica/screens/ponte.png",full_page=True)
    print("errori JS:",errs); assert not errs; br.close()
