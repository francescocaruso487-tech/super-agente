import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    u=r.request.url
    if "/models?" in u:
        return r.fulfill(json=({"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-3-pro-preview","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-3-flash-lite","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-3-flash-image","supportedGenerationMethods":["generateContent"]}]}))
    body=json.loads(r.request.post_data); m=u.split("models/")[1].split(":")[0]
    log.append((m,"tools" in body, len(body["systemInstruction"]["parts"][0]["text"])))
    if "pro" in m: return r.fulfill(status=429,json={"error":{"message":"quota"}})
    if "tools" in body: return r.fulfill(status=429,json={"error":{"message":"grounding not available"}})
    sysmsg=body["systemInstruction"]["parts"][0]["text"]
    has=("[N1]" in sysmsg)
    txt="Per aprire una finestra serve in genere la **CILA** [N1].\n\n## Passaggi\n1. Verifica il regolamento edilizio\n2. Presenta la CILA al SUE\n- costo: da verificare\n\n✅ Da verificare: regolamento del Comune."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt if has else "Nessun aggiornamento."}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://generativelanguage.googleapis.com/**",route)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8771/"); pg.wait_for_timeout(2500)
    pg.locator("[data-vista=assistenti]").click(); pg.wait_for_timeout(400)
    print("schermata chiave:", pg.locator("#ass-key").count())
    pg.screenshot(path="../replica/screens/ass_chiave.png")
    pg.fill("#ass-key","sbagliata"); pg.locator("[data-ass-salva]").click(); pg.wait_for_timeout(200)
    print("errore chiave:", pg.locator(".ass-err").inner_text())
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.locator("[data-ass-salva]").click(); pg.wait_for_timeout(300)
    print("figure:", pg.locator("[data-ass-fig]").count(), "esempi:", pg.locator("[data-ass-es]").count())
    pg.fill("#ass-in","Che pratica serve per aprire una finestra? superbonus cila")
    pg.locator("[data-ass-invia]").click(); pg.wait_for_timeout(1500)
    print("chiamate:",log)
    print("risposte:",pg.locator(".ass-a").count(),"citazioni:",pg.locator(".ass-a .ass-cit").count(),"fonti usate:",pg.locator(".ass-fonti a").count(),"modello:",pg.locator(".ass-piede small").inner_text())
    pg.locator(".ass-a .ass-cit").first.click(); pg.wait_for_timeout(500)
    print("scheda notizia da citazione:", pg.locator("#pop .pop-t").count())
    pg.locator("#pop .pop-x").click(); pg.wait_for_timeout(300)
    pg.screenshot(path="../replica/screens/ass_chat.png", full_page=False)
    pg.reload(); pg.wait_for_timeout(2000); pg.locator("[data-vista=assistenti]").click(); pg.wait_for_timeout(300)
    print("chat salvata dopo ricarica:", pg.locator(".ass-a").count())
    print("errori JS:",errs); b.close()
