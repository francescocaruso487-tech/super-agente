# v224 motore delle IA: gara più rapida, corsia veloce, OpenRouter tenuta per Francesco, NVIDIA/Cloudflare più forti, Pollinations, Exa e Firecrawl
# server: cd docs && python3 -m http.server 8824
import json, time
from playwright.sync_api import sync_playwright
H={"Access-Control-Allow-Origin":"*"}; log=[]; S={"or_lento":True}; pendenti=[]
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"meta-llama/llama-3.3-70b-instruct:free","context_length":131072}]},headers=H)
    b=json.loads(r.request.post_data); log.append(("openrouter",b["model"],round(time.time()-S["t0"],1)))
    if S["or_lento"]: pendenti.append(r); return  # non risponde: resta appesa (modello gratuito in coda)
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta da OpenRouter."}}]},headers=H)
def groq(r):
    if r.request.method=="GET": return r.fulfill(json={"data":[{"id":"openai/gpt-oss-120b"}]},headers=H)
    b=json.loads(r.request.post_data); log.append(("groq",b["model"],round(time.time()-S["t0"],1)))
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta veloce da Groq."}}]},headers=H)
def nvidia(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"nvidia/llama-3.1-8b"},{"id":"deepseek-ai/deepseek-v4-pro"},{"id":"moonshotai/kimi-k3"},{"id":"nvidia/nemotron-3.5-super-vl-120b-a12b"}]},headers=H)
    b=json.loads(r.request.post_data); log.append(("nvidia",b["model"],round(time.time()-S["t0"],1)))
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta da NVIDIA."}}]},headers=H)
def poll(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"openai"},{"id":"kimi"},{"id":"claude"},{"id":"glm"}]},headers=H)
    b=json.loads(r.request.post_data); log.append(("pollinations",b["model"],r.request.headers.get("authorization","")[:10]))
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta da Pollinations."}}]},headers=H)
def tav(r): log.append(("tavily",)); return r.fulfill(json={"results":[{"title":"GSE","url":"https://www.gse.it/ct","content":"Conto Termico"},{"title":"Doppio","url":"https://www.mase.gov.it/x","content":"uguale"}]},headers=H)
def exa(r):
    b=json.loads(r.request.post_data); log.append(("exa",b.get("type"),r.request.headers.get("authorization","")[:10]))
    return r.fulfill(json={"results":[{"title":"MASE","url":"https://www.mase.gov.it/x/","text":"Decreto"},{"title":"ENEA","url":"https://www.efficienzaenergetica.enea.it/y","text":"Ecobonus"}]},headers=H)
def fire(r):
    b=json.loads(r.request.post_data); log.append(("firecrawl",b.get("country")))
    return r.fulfill(json={"success":True,"data":{"web":[{"title":"Agenzia","url":"https://www.agenziaentrate.gov.it/z","description":"Detrazioni 2026"}]}},headers=H)
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    log.append(("google",)); return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Google."}]}}]})
ok=[]; ko=[]
def prova(nome, cond, info=""):
    (ok if cond else ko).append(nome); print(("✓ " if cond else "✗ ")+nome+(f"  [{info}]" if info else ""))
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://api.groq.com/**",groq); ctx.route("https://integrate.api.nvidia.com/**",nvidia)
    ctx.route("https://gen.pollinations.ai/**",poll); ctx.route("https://api.tavily.com/**",tav); ctx.route("https://api.exa.ai/**",exa); ctx.route("https://api.firecrawl.dev/**",fire)
    ctx.route("https://generativelanguage.googleapis.com/**",gem); ctx.route("**/data/catasto/config.json",lambda r:r.fulfill(json={}))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_impara','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8824/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(400)
    # schede nuove nel pannello delle chiavi
    prova("schede Pollinations, Exa, Firecrawl nel pannello", pg.locator("#ass-pokey").count()==1 and pg.locator("#ass-xkey").count()==1 and pg.locator("#ass-fkey").count()==1)
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.fill("#ass-okey","sk-or-v1-"+"a"*40); pg.fill("#ass-gkey","gsk_"+"b"*40)
    pg.fill("#ass-xkey","exa-"+"e"*30); pg.fill("#ass-fkey","fc-"+"f"*30); pg.fill("#ass-tkey","tvly-"+"t"*30); c("[data-ass-salva]")
    prova("chiavi Exa e Firecrawl salvate", pg.evaluate("!!localStorage.ass_xkey && !!localStorage.ass_fkey"))
    c("[data-ass-imp]") if pg.locator("[data-ass-imp]").count() else None
    S["t0"]=time.time(); c("[data-ass-provaw]"); pg.wait_for_timeout(1500)
    t=pg.locator("#ass-provaf, #ass-esito-tavily").first.inner_text() if pg.locator("#ass-provaf, #ass-esito-tavily").count() else ""
    prova("prova ricerca: unisce Tavily, Exa e Firecrawl senza doppioni", "4 risultati" in t and "Exa" in t and "Firecrawl" in t, t[:140])
    prova("Exa e Firecrawl chiamati insieme a Tavily", {"tavily","exa","firecrawl"} <= {x[0] for x in log}, str([x for x in log if x[0] in ("exa","firecrawl")]))
    c("[data-ass-chiudimp]") if pg.locator("[data-ass-chiudimp]").count() else None
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova motore"); c('[data-ass-crea]')
    # 1) domanda breve di Francesco: OpenRouter resta appesa, Groq parte SUBITO insieme e risponde
    n=len(log); S["t0"]=time.time(); pg.fill("#ass-in","Serve la CILA per una finestra?"); c('[data-ass-invia]')
    pg.wait_for_function("document.querySelectorAll('.ass-a').length && /Groq/.test([...document.querySelectorAll('.ass-a')].pop().innerText)", timeout=15000)
    dt=time.time()-S["t0"]; L=log[n:]
    prova("chat breve: OpenRouter per prima", L and L[0][0]=="openrouter", str(L))
    g=[x for x in L if x[0]=="groq"]
    prova("chat breve: Groq parte subito (corsia veloce) e risponde in meno di 3 s", g and g[0][2]<1.5 and dt<3.5, f"{dt:.1f}s {L}")
    # 2) domanda lunga: niente corsia veloce, la seconda IA entra dopo ~4 s (prima 10 s)
    n=len(log); S["t0"]=time.time(); pg.fill("#ass-in","Domanda lunga sulla pratica. "*30); c('[data-ass-invia]')
    pg.wait_for_function("document.querySelectorAll('.ass-a').length>=2", timeout=20000); pg.wait_for_timeout(300)
    L=log[n:]; g=[x for x in L if x[0] in ("groq","nvidia","pollinations")]
    prova("domanda lunga: la seconda IA entra dopo circa 4 s", g and 3.0<=g[0][2]<=6.5, str(L))
    # 3) lavoro automatico (senza Francesco che aspetta): OpenRouter per ultima
    S["or_lento"]=False; n=len(log); S["t0"]=time.time()
    r=pg.evaluate("window._rispondiProva ? 1 : 0")
    pg.evaluate("(async()=>{ window.__r = await window.assRispondi('prova automatica', { senzaStoria: true, sistema: 'Sei un tecnico.' }); })()")
    pg.wait_for_function("!!window.__r", timeout=15000)
    L=log[n:]
    prova("lavoro automatico: non parte da OpenRouter", L and L[0][0]!="openrouter", str(L))
    # 4) NVIDIA: DeepSeek V4 / Kimi K3 letti online
    pg.evaluate("localStorage.ass_nkey=JSON.stringify('nvapi-'+'n'.repeat(40)); localStorage.removeItem('ass_gkey'); localStorage.removeItem('ass_mod_nvidia')")
    n=len(log); pg.evaluate("(async()=>{ window.__r = null; window.__r = await window.assRispondi('prova nvidia', { senzaStoria: true, sistema: 'Sei un tecnico.' }); })()")
    pg.wait_for_function("!!window.__r", timeout=15000); L=log[n:]
    nv=[x for x in L if x[0]=="nvidia"]
    prova("NVIDIA usa DeepSeek V4 Pro", nv and nv[0][1]=="deepseek-ai/deepseek-v4-pro", str(L))
    # 5) Pollinations con la sua chiave: modelli gratuiti, mai «claude»
    pg.evaluate("localStorage.removeItem('ass_nkey'); localStorage.ass_pokey=JSON.stringify('pk_'+'p'.repeat(20)); localStorage.removeItem('ass_okey')")
    n=len(log); pg.evaluate("(async()=>{ window.__r = null; window.__r = await window.assRispondi('prova pollinations', { senzaStoria: true, sistema: 'Sei un tecnico.' }); })()")
    pg.wait_for_function("!!window.__r", timeout=15000); L=log[n:]
    po=[x for x in L if x[0]=="pollinations"]
    prova("Pollinations risponde con Kimi e la chiave pk_", po and po[0][1]=="kimi" and po[0][2].startswith("Bearer pk_"), str(L))
    prova("nessun errore JS", not errs, str(errs[:3]))
    for rr in pendenti:
        try: rr.abort()
        except Exception: pass
    br.close()
print("TUTTO OK" if not ko else f"FALLITI {len(ko)}: {ko}")
