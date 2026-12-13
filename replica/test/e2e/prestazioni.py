# v376: regole di prestazione dell'app (scelte da Francesco il 13/12: «regole su qualsiasi cosa e va»).
# 1) ogni timer ripetuto (setInterval) non lavora a pagina nascosta; 2) ogni osservatore su tutta la pagina è smorzato;
# 3) con dati veri e CPU 4 volte più lenta: fermo non lavora, in uso nessun blocco lungo, le ricerche IA restano leggere.
# uso: server su 8981: cd docs && python3 -m http.server 8981
import re, glob, os, sys
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
DOCS=os.path.join(os.path.dirname(__file__),"..","..","..","docs")
# ---- regole statiche
SENZA_GUARDIA_OK={"assistenti.js:5527":"lettore a voce, ogni 250 ms solo mentre suona","gestore-ia.js":"solo mentre il pannello è aperto","gesti.js":"badge leggeri, ogni 20 s","monitor.js":"solo con il pannello aperto"}
brutti=[]
for f in sorted(glob.glob(DOCS+"/*.js")):
    n=os.path.basename(f)
    if n in ("sw.js",) or "vendor" in f: continue
    righe=open(f,encoding="utf-8").read().split("\n")
    for i,r in enumerate(righe,1):
        if re.match(r"\s*(setTimeout\(.*)?setInterval\(",r) or re.match(r"\s*setInterval\(",r):   # solo i timer di avvio, non quelli nati da un tocco
            blocco="\n".join(righe[i-1:i+3])
            if "document.hidden" not in blocco and 'L.modo === "gem"' not in blocco and 'scaricaInattivi' not in blocco and n not in SENZA_GUARDIA_OK and f"{n}:{i}" not in SENZA_GUARDIA_OK:
                brutti.append(f"{n}:{i}")
ok(not brutti,"ogni timer ripetuto salta il lavoro a pagina nascosta "+str(brutti[:8]))
osserv=[]
LIBERI={"icone.js":"le emoji diventano icone subito, altrimenti si vede il lampo","scelte.js":"deve agire prima del disegno (niente lampo)","motore.js":"solo figli diretti del body"}
for f in sorted(glob.glob(DOCS+"/*.js")):
    n=os.path.basename(f)
    t=open(f,encoding="utf-8").read()
    for m in re.finditer(r"new MutationObserver\(([^;]*?)\)\.observe\(([^;]*?)\)",t,re.S):
        cb,opz=m.group(1),m.group(2)
        if "subtree: true" in opz and n not in LIBERI and not re.search(r"setTimeout|requestAnimationFrame|pianifica|schedula|clearTimeout",cb):
            osserv.append(n)
ok(not osserv,"ogni osservatore su tutta la pagina è smorzato (debounce) "+str(osserv))
# ---- dinamica con CPU lenta e dati veri
SEED="""localStorage.setItem('bib_auto','0');
if(!localStorage.getItem('ass_pratiche')){const P=[];const T=['Ristrutturazione bagno','Sanatoria abuso','Superbonus condominio','Frazionamento immobile','Variante PUC','Cambio destinazione uso','Agibilità','Pratica catastale DOCFA','CILA tettoia','SCIA commerciale'];for(let i=0;i<60;i++)P.push({id:'p'+i,titolo:T[i%10]+' '+i,stato:i<45?'aperta':'chiusa',fig:['geometra','ingegnere','architetto'][i%3],creata:Date.now()-i*864e5,agg:Date.now()-i*36e5,note:'Intervento in via Roma, Caserta. '.repeat(20),msgs:[],cliente:'c'+(i%12)});localStorage.setItem('ass_pratiche',JSON.stringify(P));localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_avvisi','"si"');}
window.__lt=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({entryTypes:['longtask']})}catch(e){}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(SEED)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    cdp=ctx.new_cdp_session(pg); cdp.send("Emulation.setCPUThrottlingRate",{"rate":4})
    pg.goto("http://localhost:8981/index.html"); pg.wait_for_timeout(6000)
    pg.evaluate("window.vaiTab('archivio')"); pg.wait_for_timeout(3000)
    pg.evaluate("window.__lt.length=0"); pg.wait_for_timeout(10000)
    lt=pg.evaluate("window.__lt")
    ok(sum(lt)<800,f"a app ferma quasi nessun lavoro (10 s: blocchi {lt}, a CPU 4x più lenta)")
    pg.evaluate("window.__lt.length=0")
    for i in range(2):
        for t in ["notizie","archivio","studio","altro","home"]:
            pg.evaluate(f"window.vaiTab('{t}')"); pg.wait_for_timeout(900)
            for y in (400,1200,0): pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(120)
    lt=pg.evaluate("window.__lt")
    ok(max(lt or [0])<450,f"in uso nessun blocco lungo (massimo {max(lt or [0])} ms con CPU 4x più lenta)")
    ok(sum(lt)<3000,f"in uso poco lavoro totale ({sum(lt)} ms in 10 cambi di schermata)")
    # ricerca delle notizie per l'IA: con un prompt lunghissimo deve restare veloce
    t=pg.evaluate("""(async()=>{const t0=performance.now();for(let i=0;i<5;i++){try{await window.assRispondi('PRATICHE '+'ristrutturazione bagno sanatoria abuso edilizio bonus superbonus condominio catasto variante agibilita '.repeat(60)+i,{senzaStoria:true,solo:'x'})}catch(e){}}return performance.now()-t0})()""")
    ok(t<20000,f"5 richieste all'IA con prompt lungo non bloccano ({int(t)} ms in tutto, rete bloccata)")
    # v377: modalità leggera e registro dei blocchi
    pg.evaluate("localStorage.setItem('leggera','1')")
    ok(pg.evaluate("window.Leggera()")==True,"la modalità leggera si accende")
    pg.evaluate("void Monitor.apri()"); pg.wait_for_timeout(800)
    ok(pg.evaluate("!!document.querySelector('#mon-ov [data-perf-leggera]')"),"nel Monitor c'è l'interruttore e il registro dei blocchi")
    pg.evaluate("document.querySelector('#mon-ov').remove()"); pg.evaluate("localStorage.removeItem('leggera')")
    ok(not errs,f"nessun errore {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"FALLITO: {KO}"); sys.exit(1 if KO else 0)
