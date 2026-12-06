# Prova di ogni tasto (idea «click-path-audit» di ECC): apre ogni sezione dello Studio e ogni scheda della pratica,
# preme UNO PER UNO tutti i pulsanti visibili e segnala quelli che fanno nascere un errore JavaScript.
# Le IA sono finte (risposta fissa), le finestre di conferma vengono annullate, niente viene cancellato.
import json, sys
from playwright.sync_api import sync_playwright
H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}
def oai(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta di prova. ESITO: CONFERMATO\n[]"}}]},headers=H)
SALTA=["data-ass-del","data-ass-cdel","data-compdel","data-ass-importa","data-ass-esporta","data-ass-stop","data-ass-word","data-ass-zip","data-ass-pdf","data-ass-ics","data-ass-scarica"]
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=False)
    ctx.route("https://openrouter.ai/**",oai); ctx.route("https://api.groq.com/**",oai)
    ctx.route("https://generativelanguage.googleapis.com/**",lambda r:r.fulfill(status=429,json={"error":{"message":"quota"}}))
    ctx.route("https://ntfy.sh/**",lambda r:r.fulfill(json={})); ctx.route("**/data/catasto/config.json",lambda r:r.fulfill(json={}))
    import re as _re
    ctx.route(_re.compile(r"openstreetmap|arcgis|sinacloud|esri|unpkg|tavily|jina|cohere|sambanova|z\.ai"),lambda r:r.abort())
    ctx.add_init_script("""localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','"no"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true');localStorage.setItem('ass_avvisi','"no"');localStorage.setItem('ass_voce','false');
      localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));window.open=()=>null;""")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.dismiss())
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"(document.querySelector('{s}')||{{click(){{}}}}).click()"); pg.wait_for_timeout(350)
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova tasti – Aversa"); c('[data-ass-crea]')
    pid=ev("JSON.parse(localStorage.ass_pratiche)[0].id"); ev("document.querySelector('#ass-in').value='Serve la CILA?'"); c("[data-ass-invia]"); pg.wait_for_timeout(1500)
    def tasti():
        return ev("""(S)=>[...document.querySelectorAll('#studio-box button:not([disabled])')].filter(b=>b.offsetParent&&!S.some(a=>b.hasAttribute(a))).map(b=>{const a=[...b.attributes].filter(x=>x.name.startsWith('data-')).map(x=>`[${x.name}="${x.value.replace(/"/g,'\\\\"')}"]`).join('');return {sel:a,txt:b.innerText.trim().slice(0,40)}}).filter(x=>x.sel)""",SALTA)
    SCHERMI=[("Accoglienza","[data-ass-acc]"),("Pratiche","[data-ass-prat]"),("Rubrica","[data-ass-rub]"),("Calcoli","[data-ass-calc]"),("Incassi","[data-ass-inc]"),("Agenda","[data-ass-age]"),("Cervello","[data-ass-cerv]")]
    rotti=[]; provati=0
    def schermo(nome, apri):
        global provati
        ev("localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40))); window.aggiornaStudio()"); apri(); L=tasti(); visti=set(); print(f"{nome}: {len(L)} tasti ·", ev("document.querySelector('#studio-box').innerText.replace(/\\s+/g,' ').slice(0,110)"))
        for t in L:
            if t["sel"] in visti: continue
            visti.add(t["sel"]); n=len(errs)
            try: ev(f"document.querySelector('#studio-box {t['sel']}')?.click()"); pg.wait_for_timeout(120)
            except Exception as e: errs.append(str(e)[:120])
            provati+=1
            if provati>400: break
            if len(errs)>n: rotti.append((nome,t["txt"],t["sel"],errs[-1][:160]))
            ev("if(!localStorage.ass_okey||localStorage.ass_okey.length<20){localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)))}"); apri()
    c('[data-ass-chiudimp]'); c('[data-ass-studio]'); c('[data-ass-prat]'); c(f'[data-ass-apri="{pid}"]')
    ptabs=ev("[...document.querySelectorAll('[data-ptab]')].map(x=>x.dataset.ptab)") or []; print("schede della pratica:",ptabs)
    for t in dict.fromkeys(ptabs): schermo("Pratica · "+t, lambda t=t:(c('[data-ass-chiudimp]'),c('[data-ass-studio]'),c('[data-ass-prat]'),c(f'[data-ass-apri="{pid}"]'),c(f'[data-ptab="{t}"]')))
    for nome,sel in SCHERMI: schermo(nome, lambda sel=sel:(c('[data-ass-chiudimp]'),c('[data-ass-studio]'),c(sel)))
    print(f"tasti provati: {provati}")
    for r in rotti: print("ROTTO:",r)
    print("errori JS:",errs[:10]); br.close()
sys.exit(1 if rotti else 0)
