# v180 — idee da ECC: doppio controllo (santa-method), avvisi a 3 livelli, fatti/opinioni, fiducia (continuous-learning),
# decisione a 4 voci (council), registro dei lavori non riusciti (silent-failure-hunter). Server locale su docs/ alla porta 8793.
import json, sys
from playwright.sync_api import sync_playwright
log=[]; ntfy=[]; H={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"}; S={"or":"ok"}
def sistema(b): return b["messages"][0]["content"] if b["messages"][0]["role"]=="system" else ""
def risposta(sysm, user):
    if "segreteria tecnica" in sysm: return "P1 | N1 | urgente | il nuovo modello CILA cambia la pratica entro 30 giorni"
    if "CONTROLLORE QUALITÀ" in sysm:
        return "ESITO: DA VERIFICARE\n- V1: il Conto Termico 3.0 copre fino al 65%, non al 90%" if "V1 " in user else "ESITO: DA VERIFICARE\n- La CILA unica è in vigore dal 1/1/2027, non da oggi"
    if "array JSON" in sysm: return json.dumps([{"tit":"Conto Termico 3.0","tipo":"contributo","quanto":"fino al 90%","perche":"Caldaia.","come":"GSE.","scad":"","serve":"","fonte":"GSE","link":"https://www.gse.it/","n":""},{"tit":"Ecobonus","tipo":"detrazione","quanto":"50%","perche":"Prima casa.","come":"Fattura.","scad":"31/12/2099","serve":"","fonte":"ENEA","link":"https://www.enea.it/","n":""}])
    if "COORDINATORE" in sysm: return "**Consiglio finale:** CILA."
    if "DECISIONE A 4 VOCI" in sysm: return "Parere della voce. Voto: CILA"
    return "Attenzione, è uscita la CILA unica [W1].\n\n🧭 Su cosa si basa\n📎 Fatti con fonte: D.Lgs. 2026\n👉 Consiglio: aggiornare il modello\n\n✅ Da verificare: testo vigente"
def oai(nome):
    def h(r):
        if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
        b=json.loads(r.request.post_data); sysm=sistema(b); user=b["messages"][-1]["content"]
        tipo="segreteria" if "segreteria" in sysm else "controllo" if "CONTROLLORE" in sysm else "voce" if "DECISIONE A 4 VOCI" in sysm else "coordinatore" if "COORDINATORE" in sysm else "vantaggi" if "array JSON" in sysm else "tecnico"
        log.append((nome,tipo,"W1" if "[W1]" in sysm else ""))
        if nome=="openrouter" and S["or"]=="ko": return r.fulfill(status=500,json={"error":{"message":"giù"}},headers=H)
        return r.fulfill(json={"choices":[{"message":{"content":risposta(sysm,user)}}]},headers=H)
    return h
def tav(r): log.append(("tavily",json.loads(r.request.post_data)["query"][:50],"")); return r.fulfill(json={"results":[{"title":"Gazzetta","url":"https://www.gazzettaufficiale.it/x","content":"CILA unica..."}]},headers=H)
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    b=json.loads(r.request.post_data); log.append(("google","+web" if b.get("tools") else "",""))
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"ESITO: CONFERMATO"}]}}]})
def nt(r):
    # dal v2xx le notifiche partono come JSON nel corpo (topic, title, message, priority): si leggono da lì
    h=dict(r.request.headers)
    try:
        j=json.loads(r.request.post_data or "{}"); h.update({"priority":str(j.get("priority","")),"title":str(j.get("title","")),"x-body":str(j.get("message",""))})
    except Exception: pass
    ntfy.append(h); return r.fulfill(json={},headers=H)
ok=True
def verifica(cond, cosa):
    global ok; print(("OK  " if cond else "NO  ")+cosa); ok = ok and bool(cond)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",oai("openrouter")); ctx.route("https://api.groq.com/**",oai("groq")); ctx.route("https://api.tavily.com/**",tav); ctx.route("https://generativelanguage.googleapis.com/**",gem); ctx.route("https://ntfy.sh/**",nt)
    ctx.route("**/data/catasto/config.json",lambda r:r.fulfill(json={"topic_avvisi":"prova"}))
    ctx.add_init_script("""localStorage.setItem('notif_cfg','{\"ntfy\":true}');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','"no"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true');localStorage.setItem('ass_avvisi','"no"');
      localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));localStorage.setItem('ass_gkey',JSON.stringify('gsk_'+'g'.repeat(40)));localStorage.setItem('ass_tkey',JSON.stringify('tvly-'+'t'.repeat(30)));""")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    ev=pg.evaluate; ev("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Sostituzione caldaia e CILA – Aversa"); c('[data-ass-crea]')
    pid=ev("JSON.parse(localStorage.ass_pratiche)[0].id")
    # 1) avvisi a 3 livelli + doppio controllo con un'IA DIVERSA + ricerca web mai tolta
    ev("localStorage.setItem('ass_avvisi',JSON.stringify('si')); state.news=[{id:'n1',titolo:'CILA unica: nuovo modello nazionale',sintesi:'Cambia la CILA',nicchia:'edilizia',normativa:true,pubblicata:new Date().toISOString(),fonte_nome:'Gazzetta',link:'https://www.gazzettaufficiale.it/x'}]")
    n=len(log); ev("window._smistamento(true)"); pg.wait_for_timeout(12000)
    print("chiamate:",log[n:])
    M=ev(f"JSON.parse(localStorage['ass_p_{pid}'])"); a=[m for m in M if m.get("novita")]
    verifica(a and a[-1].get("liv")=="urgente","l'avviso ha il livello «urgente»")
    verifica(any(x[0]=="tavily" for x in log[n:]) and any(x[2]=="W1" and x[1]=="tecnico" for x in log[n:]),"l'avviso è passato dalla ricerca web (Tavily → [W1] alla gratuita)")
    tec=[x for x in log[n:] if x[1]=="tecnico"][0][0]; ctr=[x for x in log[n:] if x[1]=="controllo"]
    verifica(ctr and ctr[0][0]!=tec,f"il doppio controllo l'ha fatto un'IA diversa ({tec} ha scritto, {ctr[0][0] if ctr else '-'} ha controllato)")
    verifica(a and (a[-1].get("ctrl") or {}).get("esito")=="dubbio","il controllo ha trovato un dubbio e l'ha salvato")
    verifica(any(h.get("priority")=="5" and "URGENTE" in h.get("title","") for h in ntfy),"la notifica urgente suona (Priority 5)")
    ev("window.aggiornaStudio()"); pg.wait_for_timeout(300)
    verifica(pg.locator(".ass-ctrl.dubbio").count()>=1 and pg.locator(".ass-liv.liv-urgente").count()>=1,"in chat si vedono «Urgente» e «Doppio controllo: da verificare»")
    verifica("Su cosa si basa" in ev("document.querySelector('#studio-box').innerText"),"la risposta separa fatti e opinioni (🧭 Su cosa si basa)")
    pg.screenshot(path="/home/claude/lav/avviso_urgente.png")
    # 2) vantaggi: voce in dubbio non fa suonare il telefono
    nn=len(ntfy); ev(f"window._vantaggi('{pid}', false)"); pg.wait_for_timeout(3000)
    V=ev(f"JSON.parse(localStorage.ass_pratiche).find(x=>x.id==='{pid}').vant.voci")
    verifica(V[0].get("ctrl")=="dubbio" and V[1].get("ctrl")=="ok",f"vantaggi: la voce sbagliata è «da verificare», l'altra confermata ({[v.get('ctrl') for v in V]})")
    verifica(all("Conto Termico" not in (h.get("x-body","")) for h in ntfy[nn:]) and all(h.get("priority")!="5" for h in ntfy[nn:]),"vantaggi senza scadenze vicine: notifica silenziosa, mai urgente")
    # 3) decisione a 4 voci: 4 voci + consiglio, IA a rotazione
    n=len(log); ev("document.querySelector('#ass-in').value='CILA o SCIA per sostituire la caldaia?'"); c('[data-ass-4voci]'); pg.wait_for_timeout(5000)
    voci=[x for x in log[n:] if x[1]=="voce"]; print("4 voci:",voci)
    M=ev(f"JSON.parse(localStorage['ass_p_{pid}'])")
    verifica(len([m for m in M if m.get("voce")])==5,"4 voci + consiglio finale in chat")
    verifica(len({x[0] for x in voci})==2,"le voci si alternano tra le IA gratuite")
    pg.screenshot(path="/home/claude/lav/quattro_voci.png")
    # 4) doppio controllo a mano su una risposta
    k=ev(f"JSON.parse(localStorage['ass_p_{pid}']).findIndex(m=>m.voce&&m.voce.includes('Rischi'))"); ev("document.querySelector('#ass-in').value=''")
    ev(f"(()=>{{const b=document.createElement('button');b.setAttribute('data-ass-ctrl','{k}');document.body.appendChild(b);b.click();b.remove()}})()"); pg.wait_for_timeout(2500)
    verifica(ev(f"!!JSON.parse(localStorage['ass_p_{pid}'])[{k}].ctrl"),"«🔍 Doppio controllo» a mano funziona")
    # 5) fiducia: due 👍 promuovono la lezione a procedura
    ev(f"localStorage.setItem('ass_lezioni',JSON.stringify([{{t:'Per le CILA in Aversa allegare sempre la relazione asseverata firmata digitalmente',fig:'geometra',d:123,pid:'{pid}'}}]))")
    c('[data-ass-studio]'); c('[data-ass-cerv]'); c('[data-ass-csez="esperienza"]')
    c('[data-ass-lfid="123|su"]'); c('[data-ass-lfid="123|su"]')
    verifica(ev("JSON.parse(localStorage.ass_cervello||'[]').some(v=>v.sez==='procedura'&&v.daLez)"),"lezione confermata 2 volte → procedura del cervello")
    c('[data-ass-csez="procedura"]'); pg.screenshot(path="/home/claude/lav/fiducia.png")
    vid=ev("JSON.parse(localStorage.ass_cervello)[0].id"); c(f'[data-ass-cfid="{vid}|giu"]'); c(f'[data-ass-cfid="{vid}|giu"]')
    verifica(ev("JSON.parse(localStorage.ass_cervello).length===0 && JSON.parse(localStorage.ass_cervello_arch).some(v=>v.perche==='bocciata da te')"),"due 👎 la bocciano e va in archivio")
    # 6) lavori automatici non riusciti: restano scritti
    S["or"]="ko"; ev("localStorage.removeItem('ass_gkey'); localStorage.removeItem('ass_key'); localStorage.removeItem('ass_skip')")
    ev(f"(()=>{{const P=JSON.parse(localStorage.ass_pratiche);P[0].vant=null;localStorage.ass_pratiche=JSON.stringify(P)}})()")
    ev(f"window._vantaggi('{pid}', false)"); pg.wait_for_timeout(2500)
    verifica(ev("JSON.parse(localStorage.ass_problemi||'[]').length>0"),"un lavoro automatico fallito finisce nel registro dei problemi")
    print("errori JS:",errs); verifica(not errs,"nessun errore JavaScript")
    br.close()
print("TUTTO OK" if ok else "CI SONO PROBLEMI"); sys.exit(0 if ok else 1)
