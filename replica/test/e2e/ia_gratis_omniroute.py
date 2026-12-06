# IA gratuite dell'elenco OmniRoute chiamate dal telefono: Kilo e OVH senza chiave, Requesty/NVIDIA/SEA-LION con chiave; giro e Gemini ultima
import json
from playwright.sync_api import sync_playwright
log=[]; H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}; S={"kilo":"ok","req":"ok","nv":"cors"}
def mk(nome,stato_key):
    def f(r):
        if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=H)
        if r.request.method=="GET":
            M={"kilo":["kilo-auto/free","z-ai/glm-5:free","qwen/qwen3-235b:free","anthropic/claude-sonnet-5","nvidia/nemotron-nano-9b-v2:free"],"ovh":["gpt-oss-120b","Qwen3.6-27B","bge-m3-embed","Llama-3.1-8B-Instruct"]}.get(nome)
            return r.fulfill(json={"data":[{"id":i} for i in M]},headers=H) if M else r.fulfill(status=404,json={},headers=H)
        b=json.loads(r.request.post_data); log.append((nome,b["model"],bool(r.request.headers.get("authorization"))))
        st=S.get(stato_key,"ok")
        if st=="cors": return r.abort("failed")
        if st=="429": return r.fulfill(status=429,json={"error":{"message":"rate limit"}},headers=H)
        return r.fulfill(json={"choices":[{"message":{"content":f"Risposta {nome}."}}],"usage":{"total_tokens":100}},headers=H)
    return f
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://api.kilo.ai/**",mk("kilo","kilo")); ctx.route("https://router.requesty.ai/**",mk("requesty","req"))
    ctx.route("https://integrate.api.nvidia.com/**",mk("nvidia","nv")); ctx.route("https://api.sea-lion.ai/**",mk("sealion","sl"))
    ctx.route("https://oai.endpoints.kepler.ai.cloud.ovh.net/**",mk("ovh","ovh"))
    ctx.route("https://generativelanguage.googleapis.com/**",lambda r:(log.append(("google",)),r.fulfill(status=500)))
    ctx.add_init_script("localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s.startswith("[data-ass-invia]") or s=="[data-ass-studio]": pg.evaluate("(a=>{const b=document.createElement('button');b.setAttribute(a,'');document.body.appendChild(b);b.click();b.remove()})('%s')"%s[1:-1])
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    print("senza nessuna chiave l'app è già pronta (pannello chiavi chiuso)?", pg.locator("#ass-libere").count()==0)
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-imp','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    c('[data-ass-provaf="kilo"]'); pg.wait_for_timeout(500); print("prova Kilo:",pg.locator("#ass-provaf").inner_text())
    c('[data-ass-provaf="ovh"]'); pg.wait_for_timeout(500); print("prova OVH:",pg.locator("#ass-provaf").inner_text())
    c('[data-ass-provaf="nvidia"]'); print("prova NVIDIA senza chiave:",pg.locator("#ass-provaf").inner_text())
    pg.fill("#ass-rkey","rq-"+"r"*30); pg.fill("#ass-nkey","nvapi-"+"n"*30); pg.fill("#ass-lkey","sl-"+"l"*30)
    c('[data-ass-provaf="nvidia"]'); pg.wait_for_timeout(500); print("prova NVIDIA (CORS bloccato):",pg.locator("#ass-provaf").inner_text())
    c("[data-ass-salva]"); print("conferma:",pg.locator(".ass-okbox").inner_text())
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    pg.screenshot(path="replica/screens/ia_gratis_omniroute.png",full_page=True)
    c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova gratis"); c('[data-ass-crea]')
    def chiedi(q,et):
        n=len(log); pg.fill("#ass-in",q); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
        print(et,[x[:2] for x in log[n:]],"|",pg.locator(".ass-a").last.inner_text()[:80].replace("\n"," | ")); return log[n:]
    print("modelli Kilo letti online:",pg.evaluate("JSON.parse(localStorage.ass_mod_kilo||'null')"))
    print("modelli OVH letti online:",pg.evaluate("JSON.parse(localStorage.ass_mod_ovh||'null')"))
    L=chiedi("Che pratica serve per una finestra?","1) Kilo senza chiave:"); assert L[0][0]=="kilo" and L[0][2]==False, L
    S["kilo"]="429"; pg.evaluate("localStorage.removeItem('ass_skip')"); L=chiedi("E un soppalco?","2) Kilo pieno:"); assert any(x[0]=="requesty" for x in L), L
    S["req"]="429"; L=chiedi("E una tettoia?","3) anche Requesty pieno:"); assert any(x[0] in ("sealion","ovh") for x in L), L
    assert not any(x[0]=="google" for x in log), "Gemini non deve essere chiamata"
    c("[data-ass-studio]"); c("[data-ass-uso]")
    print("ordine:",[l for l in pg.locator(".ass-usobox").inner_text().split("\n") if "Ordine" in l][:1])
    print("errori JS:",errs); assert not errs; br.close()
