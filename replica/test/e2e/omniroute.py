# OmniRoute come prima IA gratuita: indirizzo+chiave, prova, giro (OmniRoute -> OpenRouter), spento -> saltato, Gemini ultima
import json
from playwright.sync_api import sync_playwright
log=[]; H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}; S={"omni":"ok"}
def omni(r):
    if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=H)
    b=json.loads(r.request.post_data); log.append(("omniroute",b["model"],r.request.headers.get("authorization","")))
    if S["omni"]=="spento": return r.abort("connectionrefused")
    if S["omni"]=="503": return r.fulfill(status=503,json={"error":{"message":"No eligible candidate"}},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta da OmniRoute."}}],"usage":{"total_tokens":500}},headers=H)
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
    log.append(("openrouter",)); return r.fulfill(json={"choices":[{"message":{"content":"Risposta OpenRouter."}}],"usage":{"total_tokens":300}},headers=H)
def gem(r): log.append(("google",)); return r.fulfill(status=500)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("http://omni.test:20128/**",omni); ctx.route("https://openrouter.ai/**",orr); ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.add_init_script("localStorage.setItem('ass_wurl','\"omni.test:20128\"');localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s.startswith("[data-ass-invia]") or s=="[data-ass-studio]": pg.evaluate("(a=>{const b=document.createElement('button');b.setAttribute(a,'');document.body.appendChild(b);b.click();b.remove()})('%s')"%s[1:-1])
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-imp','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    pg.fill("#ass-wurl","omni.test:20128"); pg.fill("#ass-wkey","sk-omni-"+"x"*24); pg.fill("#ass-okey","sk-or-v1-"+"a"*40)
    c('[data-ass-provaf="omniroute"]'); pg.wait_for_timeout(600); print("prova:",pg.locator("#ass-provaf").inner_text())
    c("[data-ass-salva]"); print("conferma:",pg.locator(".ass-okbox").inner_text())
    print("stato:",[l for l in pg.locator(".ass-box").first.inner_text().split("\n") if "Omni" in l or "omni" in l])
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    pg.screenshot(path="replica/screens/omniroute.png",full_page=True)
    c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova Omni"); c('[data-ass-crea]')
    def chiedi(q,et):
        n=len(log); pg.fill("#ass-in",q); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
        print(et,[x[:2] for x in log[n:]],"|",pg.locator(".ass-a").last.inner_text()[:90].replace("\n"," | "))
        return log[n:]
    L=chiedi("Che pratica serve per una finestra?","1) acceso:")
    assert L[0][0]=="omniroute" and L[0][1]=="auto" and L[0][2].startswith("Bearer sk-omni"), L
    S["omni"]="spento"; L=chiedi("E un soppalco?","2) spento:"); assert L[0][0]=="omniroute" and L[-1][0]=="openrouter", L
    L=chiedi("E una tettoia?","3) spento, già saltato:"); assert all(x[0]!="omniroute" for x in L), L
    S["omni"]="503"; pg.evaluate("localStorage.removeItem('ass_skip')"); L=chiedi("E un muretto?","4) senza IA libere:"); assert L[-1][0]=="openrouter", L
    assert not any(x[0]=="google" for x in log), "Gemini non deve essere chiamata prima delle gratuite"
    c("[data-ass-studio]"); c("[data-ass-uso]")
    print("consumi:",[l for l in pg.locator(".ass-usobox").inner_text().split("\n") if "Omni" in l][:3])
    print("errori JS:",errs); assert not errs; br.close()
