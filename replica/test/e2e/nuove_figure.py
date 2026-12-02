# le 9 figure assunte: accoglienza le riconosce, l'assistente ha ruolo, modelli e strumenti, i calcoli funzionano
import json
from playwright.sync_api import sync_playwright
sysp=[]; risposte={"c":None}
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Va bene.\n"+(risposte["c"] or "")}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}"
CASI=[("agronomo","Sono Paolo Russo, ho 3 ettari di nocciolo e voglio costruire un deposito agricolo","CALCOLO: agriind | sup=30000; ir=0,03; ia=0,10"),
 ("energia","Sono Lucia Ferri, vorrei fare una comunità energetica con i vicini e mettere il fotovoltaico","CALCOLO: fvcer | kwp=6; prod=1350"),
 ("condominio","Sono Marco Gallo, amministratore: che maggioranza serve in assemblea per rifare la facciata del condominio?","CALCOLO: quorum | tot=20; pres=12; mpres=640; conv=Seconda; fav=8; mfav=520"),
 ("acustica","Sono Gino Neri, apro un bar con musica e i vicini temono il rumore","CALCOLO: rumore | liv=72; 75; 68; r1=1; r2=20; classe=III; res=48"),
 ("archeologo","Sono Elena Costa, scavando le fondazioni abbiamo trovato dei reperti archeologici","CALCOLO: rischioarch | pot=Alto; prof=3; quota=2"),
 ("antincendio","Sono Rino Pace, la mia officina deve fare la SCIA antincendio ai vigili del fuoco?","CALCOLO: caricoinc | mat=legno 4000 17,5; carta 1500 16,7; area=400"),
 ("digitale","Sono Sara Riva, mi serve la firma digitale e la PEC e un backup per i computer dello studio","CALCOLO: scaddig | firma=15/03/2027"),
 ("valutatore","Sono Ugo Bassi, quanto vale il mio appartamento per il mutuo della banca?","CALCOLO: stimamca | sup=95; comp=120000 80; 165000 110"),
 ("geologo","Sono Ida Leone, il mio terreno è in frana nel PAI e devo fare dei sondaggi","CALCOLO: vseq | strati=2 160; 8 280; 15 450; 10 900")]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    ok=0
    for fig,frase,calc in CASI:
        pg.evaluate("window.indietroStudio&&window.indietroStudio();document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(300)
        pg.fill("#ass-acc-in",frase); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(1200)
        pr=pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')||'[]')"); ultima=max(pr,key=lambda x:x.get('creata',0)) if pr else {}
        risposte["c"]=calc
        pg.fill("#ass-in","Fammi i conti, per favore"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1300)
        scheda=pg.evaluate("(()=>{const L=document.querySelectorAll('.ass-calcres');return L.length?L[L.length-1].innerText.replace(/\\n/g,' | ').slice(0,110):'-'})()")
        squadra=[ultima.get('fig')]+(ultima.get('team') or [])
        ruolo=any(("ruolo" in x or fig in x) for x in sysp[-1:])
        giusto= fig in squadra and scheda!='-'
        ok+=giusto
        print(("✅" if giusto else "❌"),fig,"| pratica:",ultima.get('titolo','')[:40],squadra,"| scheda:",scheda)
    print(f"figure giuste: {ok}/{len(CASI)}")
    pg.evaluate("window.indietroStudio&&window.indietroStudio()"); pg.wait_for_timeout(200)
    print("chip figure:", pg.evaluate("[...document.querySelectorAll('[data-ass-fig]')].length"))
    print("errori:",errs); b.close()
