# v206: la chat coi tecnici con 5 regole semplici (scelta di Francesco, 7/12).
# 1) quello che scrivi non si tocca mai; 2) una domanda = una risposta (colleghi e opportunità solo a tocco);
# 3) niente riquadro grande in alto: solo una striscia sottile mentre suona un audio, e il microfono la chiude;
# 4) la chat scende da sola solo se sei in fondo, altrimenti «↓ nuovi»; 5) una riga «sta scrivendo… ■ Ferma».
# Server: cd docs && python3 -m http.server 8806
import json, time, asyncio
from playwright.async_api import async_playwright
H = {"Access-Control-Allow-Origin": "*"}; KO = []; CHIAMATE = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
async def orr(r):
    if r.request.url.endswith("/models"): return await r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    b = json.loads(r.request.post_data); sis = " ".join(m["content"] for m in b["messages"] if m["role"] == "system")
    await asyncio.sleep(2.5)
    regia = "REGIA" in sis; CHIAMATE.append("regia" if regia else "risposta" if sis.startswith("Sei un assistente esperto") else "sfondo")  # sfondo = titolo della pratica, studio, capo
    t = json.dumps({"subito": [{"id": "ingegnere", "domanda": "Serve una verifica strutturale?"}, {"id": "avvocato", "domanda": "Ci sono rischi legali?"}], "dopo": [{"id": "notaio", "quando": "al rogito"}], "opportunita": "Bonus ristrutturazione 50% sulle spese", "opp_chi": "commercialista"}) if regia else "Risposta di prova. " + ("Frase lunga di riempimento per allungare la chat. " * 25)
    return await r.fulfill(json={"choices": [{"message": {"content": t}}], "usage": {"total_tokens": 100}}, headers=H)
NO = lambda r: asyncio.ensure_future(r.fulfill(status=500))
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_sera','false');localStorage.setItem('ass_impara','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['geometra'],titolo:'Sanatoria veranda – Mario Bianchi',stato:'aperta',creata:Date.now(),agg:Date.now(),n:0,cliente:'c1',imm:{}}]));localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Bianchi',tipo:'privato'}]));}"
MSG = "JSON.parse(localStorage.ass_p_p1||'[]').map(m=>({r:m.r,fig:m.fig||'',t:String(m.t).slice(0,50),coinv:(m.coinv||[]).map(c=>c.id),opp:m.opp||''}))"
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = await b.new_context(viewport={"width": 412, "height": 915}, service_workers="block", is_mobile=True, has_touch=True)
    await ctx.route("https://openrouter.ai/**", orr)
    for u in ["https://api.groq.com/**", "https://generativelanguage.googleapis.com/**", "https://api.cohere.com/**", "https://api.kilo.ai/**", "https://router.requesty.ai/**", "https://api.sea-lion.ai/**"]: await ctx.route(u, NO)
    await ctx.add_init_script(INIT)
    pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto("http://localhost:8806/"); await pg.wait_for_timeout(1500)
    await pg.evaluate("vaiTab('studio');aggiornaStudio();apriPraticaStudio('p1')"); await pg.wait_for_timeout(500)
    print("1) scrivo la domanda dopo mentre lo studio lavora")
    await pg.fill("#ass-in", "Il cliente vuole sanare la veranda"); await pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()")
    await pg.wait_for_timeout(800)
    sc = await pg.evaluate("(()=>{const s=document.querySelector('.ass-scrive');return s?s.innerText:''})()")
    ok("sta scrivendo" in sc and "Ferma" in sc, f"una sola riga «sta scrivendo… ■ Ferma» ({sc.splitlines()[0] if sc else '-'})")
    ok(await pg.evaluate("!document.querySelector('.ass-load')"), "niente più vecchio riquadro di attesa con la domanda ripetuta")
    await pg.click("#ass-in"); await pg.evaluate("window._el=document.querySelector('#ass-in')")
    frase = "Poi chiedi anche per il condono del garage"; persi = 0
    for ch in frase:
        await pg.keyboard.type(ch); await pg.wait_for_timeout(110)
        if not await pg.evaluate("window._el===document.querySelector('#ass-in') && document.activeElement===window._el"): persi += 1; await pg.click("#ass-in"); await pg.evaluate("window._el=document.querySelector('#ass-in')")
    await pg.wait_for_timeout(5000)
    v = await pg.evaluate("document.querySelector('#ass-in').value")
    ok(v == frase, f"il testo che scrivevo è rimasto intero: {v!r}")
    ok(persi == 0, f"il riquadro non è stato ricreato e la tastiera non si è chiusa ({persi} volte)")
    ok(await pg.evaluate("!document.querySelector('[data-ass-wa=ass-in]').disabled"), "posso inviare anche mentre lo studio lavora (va in coda)")
    print("2) una domanda = una risposta")
    t0 = time.time()
    while time.time() - t0 < 15 and await pg.evaluate("!!document.querySelector('.ass-scrive')"): await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(4000)
    M = await pg.evaluate(MSG); print("    ", [(m["r"], m["fig"], m["t"][:25]) for m in M])
    ok(sum(1 for m in M if m["r"] == "a") == 1, "una sola risposta in chat (prima 9 messaggi)")
    ok(CHIAMATE.count("regia") == 1 and CHIAMATE.count("risposta") == 1, f"chiamate IA: {CHIAMATE} (prima 10 in chat)")
    a = [m for m in M if m["r"] == "a"][0]
    ok(set(a["coinv"]) >= {"ingegnere", "avvocato", "notaio"} and "Bonus" in a["opp"], "colleghi e opportunità restano sotto la risposta")
    anche = await pg.evaluate("[...document.querySelectorAll('.ass-anche [data-ass-bussa]')].map(b=>b.innerText)")
    ok(len(anche) == 2, f"tasti «Chiedi anche a»: {anche}")
    ok(await pg.evaluate("!!document.querySelector('[data-ass-oppsvil]') && !!document.querySelector('.ass-poi')"), "riga 💡 Opportunità con «👉 Sviluppala» e «Più avanti servirà: notaio»")
    print("3) nessun riquadro in alto")
    ok(await pg.evaluate("!(document.getElementById('ass-lettore')||{}).innerText"), "niente «messaggi in attesa · Avanti» in alto")
    ok(await pg.evaluate("document.querySelectorAll('#studio-box .ass-a').length") == 1, "la risposta si vede subito, senza toccare Avanti")
    print("4) un tocco su «Chiedi anche a» fa entrare solo quel collega; io intanto leggo più su")
    await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('.ass-anche [data-ass-bussa]').click()")
    t0 = time.time()
    while time.time() - t0 < 15 and sum(1 for m in await pg.evaluate(MSG) if m["r"] == "a") < 2: await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(2500)
    M = await pg.evaluate(MSG)
    ok(sum(1 for m in M if m["r"] == "a") == 2 and any(m["fig"] == "ingegnere" for m in M), "è entrato solo l'ingegnere")
    y = await pg.evaluate("window.scrollY")
    ok(y < 50, f"la chat non è saltata giù mentre leggevo (scrollY={y})")
    pill = await pg.evaluate("(document.getElementById('ass-nuovi')||{}).innerText||''")
    ok("nuov" in pill, f"compare il bottoncino «{pill}»")
    await pg.evaluate("document.getElementById('ass-nuovi').click()"); await pg.wait_for_timeout(1200)
    ok(await pg.evaluate("!document.getElementById('ass-nuovi') && window.scrollY>200"), "toccandolo vado in fondo e sparisce")
    print("5) striscia audio sottile e microfono che la chiude")
    await pg.evaluate("localStorage.setItem('ass_vimp',JSON.stringify({motore:'tel'}));speechSynthesis.speak=()=>{}")
    await pg.evaluate("document.querySelector('#studio-box .ass-a [data-ass-voce]').click()"); await pg.wait_for_timeout(800)
    bar = await pg.evaluate("(()=>{const b=document.getElementById('ass-lbar');return b?{t:b.innerText,h:b.getBoundingClientRect().height}:null})()")
    ok(bar and bar["h"] < 80 and "Avanti" not in bar["t"], f"mentre suona c'è solo una striscia sottile ({bar and round(bar['h'])} px)")
    await pg.evaluate("window.SpeechRecognition=function(){this.start=()=>{};this.stop=()=>{if(this.onend)this.onend()}};")
    await pg.evaluate("document.querySelector('#ass-in').value='';document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("!document.getElementById('ass-lbar')"), "tocco il microfono: l'audio si ferma e la striscia sparisce")
    await pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); await pg.wait_for_timeout(300)
    print("6) «Colleghi da soli: sì» rimette il giro di prima")
    CHIAMATE.clear(); await pg.evaluate("localStorage.setItem('ass_entrano','true')")
    await pg.fill("#ass-in", "Seconda domanda"); await pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()")
    await pg.wait_for_timeout(20000)
    ok(CHIAMATE.count("risposta") >= 3, f"con l'opzione accesa i colleghi entrano da soli ({CHIAMATE})")
    ok(not errs, f"nessun errore nella pagina {errs[:2]}")
    await b.close()
  print("\nRISULTATO:", "TUTTO OK" if not KO else f"{len(KO)} problemi: {KO}")
asyncio.run(main())
