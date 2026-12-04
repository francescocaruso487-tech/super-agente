# v161: il titolo della pratica nata dall'accoglienza lo scrive l'IA come un titolo da progetto (richiesta – oggetto – luogo – cliente)
import json
from playwright.sync_api import sync_playwright
chiesti=[]
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    b=json.loads(r.request.post_data); si=b.get("systemInstruction",{}).get("parts",[{}])[0].get("text","")
    if "TITOLO DA PROGETTO" in si:
        chiesti.append(b["contents"][-1]["parts"][-1]["text"])
        return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"«Richiesta acquisto terreno agricolo – Sant'Arpino.»"}]}}]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Per l'acquisto serve prima il certificato di destinazione urbanistica (CDU) e la visura catastale."}]}}]})
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},device_scale_factor=2,service_workers="block")
    ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_pratiche',JSON.stringify([{id:'v1',fig:'geometra',team:[],cliente:'',titolo:'Buongiorno volevo sapere per la veranda',note:'',stato:'aperta',creata:1,agg:1,n:1,ult:'',imm:{}},{id:'v2',fig:'geometra',team:[],cliente:'',titolo:'Nome scelto a mano',titMan:true,note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',imm:{}}]));localStorage.setItem('ass_p_v1',JSON.stringify([{r:'u',t:'Buongiorno volevo sapere per la veranda chiusa a Caserta se si può sanare',d:1}]));}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Buongiorno, sono Mario Rossi, vorrei comprare un terreno a Sant'Arpino, che documenti servono?")
    ev("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(5000)
    tit=ev("(()=>{const L=JSON.parse(localStorage.ass_pratiche);return L[L.length-1].titolo})()")
    print("titolo nuova pratica:", tit)
    print("al modello niente nome del cliente:", all("Rossi" not in c for c in chiesti), len(chiesti))
    ev("window.indietroStudio()"); pg.wait_for_timeout(300); ev("document.querySelector('.ass-sez [data-ass-acc]').click()"); pg.wait_for_timeout(400)
    print("tasto in Scrivania:", ev("!!document.querySelector('[data-ass-titoli]')"))
    ev("document.querySelector('[data-ass-titoli]').click()"); pg.wait_for_timeout(3000)
    L=ev("JSON.parse(localStorage.ass_pratiche).map(p=>p.titolo)")
    print("dopo il riordino:", L)
    pg.screenshot(path="/tmp/titoli_scrivania.png", full_page=False)
    ev("(()=>{const e=[...document.querySelectorAll('.ass-faldone')][0];e&&e.scrollIntoView({block:'center'})})()"); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/titoli_scrivania2.png")
    print("errori:",errs); br.close()
# riordino automatico delle pratiche già esistenti, una volta sola dopo l'aggiornamento
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'v1',fig:'geometra',team:[],cliente:'',titolo:'Buongiorno volevo sapere',note:'',stato:'aperta',creata:1,agg:1,n:1,ult:'',imm:{}},{id:'v3',fig:'geometra',team:[],cliente:'',titolo:'Vuota',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',imm:{}},{id:'v4',fig:'geometra',team:[],cliente:'',titolo:'Archiviata vecchia',note:'',stato:'chiusa',creata:1,agg:1,n:1,ult:'',imm:{}}]));localStorage.setItem('ass_p_v1',JSON.stringify([{r:'u',t:'Buongiorno volevo sapere per il terreno a Sant Arpino',d:1}]));localStorage.setItem('ass_p_v4',JSON.stringify([{r:'u',t:'vecchia cosa',d:1}]));}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(11000)
    print("automatico:", pg.evaluate("JSON.parse(localStorage.ass_pratiche).map(p=>p.titolo)"), "| fatto:", pg.evaluate("localStorage.ass_titoli_ok"))
    print("errori:",errs); br.close()
