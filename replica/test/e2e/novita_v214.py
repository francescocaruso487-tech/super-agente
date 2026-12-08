# v214: 📤 Condividi → Super Agente (service worker + scelta della pratica), 👥 pagina per il cliente (lato app), 🧊 visore BIM (IFC).
# Server locale su docs/ alla porta 8814:  (cd docs && python3 -m http.server 8814)
import json, os, base64
src = open(os.path.join(os.path.dirname(__file__), "squadra_v207.py")).read()
exec(src[:src.index("with sync_playwright() as p:")])  # stessi dati di prova (pratica p1 di Mario Rossi, ponte finto)
from playwright.sync_api import sync_playwright
IFC = open(os.path.join(os.path.dirname(__file__), "dati", "esempio.ifc"), "rb").read()
CLIIN = [{"id": "cuabc123", "pid": "p1", "nome": "visura.pdf", "mime": "application/pdf", "size": 6, "d": 1}]
def ponte2(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.endswith("/studio/cliente"): log.append({"n": "cliente", "b": json.loads(r.request.post_data)}); return r.fulfill(json={"ok": True}, headers=H)
    if "/studio/file?c=" in u: return r.fulfill(body=b"%PDF-1", headers={**H, "Content-Type": "application/pdf"})
    if u.endswith("/studio/risultati"): return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}, "cliIn": CLIIN}, headers=H)
    if u.endswith("/studio/presi"): log.append({"n": "presi", "b": json.loads(r.request.post_data)}); return r.fulfill(json={"ok": True}, headers=H)
    if u.endswith("/cf/v1/chat/completions") and "COMPUTO METRICO" in json.loads(r.request.post_data)["messages"][0]["content"]:
        b = json.loads(r.request.post_data); log.append({"n": "computo", "q": json.dumps(b["messages"], ensure_ascii=False)})
        txt = json.dumps([{"cap": "Demolizioni", "cod": "E.01.040.010.a", "descr": "Demolizione pavimento", "um": "m²", "q": 6, "pu": 99},
                          {"cap": "Finiture", "cod": "", "descr": "Pulizia finale", "um": "a corpo", "q": 1, "pu": 50}])
        return r.fulfill(json={"choices": [{"message": {"content": txt}}]}, headers=H)
    return ponte(r)
import csv
righe = [["Codice", "Descrizione", "U.M.", "Prezzo €"]] + [["E.01.%03d.010.a" % i, "Voce di prova numero %d intonaco civile" % i, "m²", "%d,50" % (10 + i)] for i in range(30)]
righe.append(["E.01.040.010.a", "Demolizione di pavimento in piastrelle di ceramica compreso il sottofondo", "m²", "12,34"])
with open("/tmp/Prezzario_Campania_2026.csv", "w", newline="") as f: csv.writer(f, delimiter=";").writerows(righe)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = br.new_context(viewport={"width": 412, "height": 915})
    ctx.route(PONTE + "/**", ponte2); ctx.route(PONTE, ponte2)
    ctx.route("https://generativelanguage.googleapis.com/**", lambda r: r.fulfill(status=500))
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=404, json={}, headers=H))
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8814/"); pg.wait_for_timeout(3000)
    pg.evaluate("navigator.serviceWorker.ready"); pg.reload(); pg.wait_for_timeout(3500)
    check(pg.evaluate("!!navigator.serviceWorker.controller"), "il service worker controlla l'app")
    man = pg.evaluate("fetch('manifest.webmanifest').then(r=>r.json())")
    check(man.get("share_target", {}).get("action") == "./condividi" and man["share_target"]["method"] == "POST", "manifest: l'app compare in «Condividi» di Android")
    # 📤 condivisione: un PDF con il nome del cliente nel nome del file e un testo da WhatsApp
    st = pg.evaluate("""async()=>{const f=new FormData();f.append('title','');f.append('text','Ecco la visura di Rossi');f.append('file',new File([new Uint8Array([37,80,68,70])],'Visura Rossi Mario.pdf',{type:'application/pdf'}));
      const r=await fetch('./condividi',{method:'POST',body:f});return {s:r.status,u:r.url,red:r.redirected}}""")
    check(st["s"] == 200 and "vai=condivisi" in st["u"], "il service worker riceve il file e riapre l'app (%s)" % st)
    pg.evaluate("""async()=>{const f=new FormData();f.append('text','Il cliente dice che il bagno è di 6 metri quadri');await fetch('./condividi',{method:'POST',body:f})}""")
    n = pg.evaluate("_condivisi.ritiraCondivisi()"); pg.wait_for_timeout(500)
    S = pg.evaluate("JSON.parse(localStorage.getItem('ass_cond')||'[]')")
    check(n == 2 and len(S) == 2 and S[0]["nome"] == "Visura Rossi Mario.pdf" and S[0]["prop"] == "p1", "i file condivisi aspettano la pratica e quella giusta è indovinata dal nome del cliente (%s)" % S)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(600)
    tx = pg.inner_text("#studio-box")
    check("Condivisi con l'app" in tx and "Forse è di" in tx, "nello Studio compare il riquadro «📤 Condivisi con l'app» con il suggerimento")
    pg.evaluate("document.querySelector('[data-ass-condsi]').click()"); pg.wait_for_timeout(1200)
    P1 = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0]")
    check(any("File condiviso" in f["t"] and "Visura Rossi" in f["t"] for f in P1.get("fatti", [])), "un tocco su «✅ Sì, lì» e il file entra nella pratica")
    S = pg.evaluate("JSON.parse(localStorage.getItem('ass_cond')||'[]')")
    check(len(S) == 1 and S[0]["nome"] == "Testo condiviso", "resta solo il testo, da mettere in una pratica")
    pg.evaluate("document.querySelector('[data-ass-condsel]').value='p1';document.querySelector('[data-ass-condsel]').dispatchEvent(new Event('change',{bubbles:true}))"); pg.wait_for_timeout(800)
    P1 = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0]")
    check(any("6 metri quadri" in f["t"] for f in P1.get("fatti", [])) and not pg.evaluate("JSON.parse(localStorage.getItem('ass_cond')||'[]').length"), "anche il testo condiviso entra nei fatti della pratica")
    # 👥 pagina per il cliente
    pg.evaluate("localStorage.setItem('ass_h24','\"si\"')")
    pg.evaluate("_cliente.creaLinkCliente('p1')"); pg.wait_for_timeout(1500)
    cli = [x for x in log if x["n"] == "cliente"]
    P1 = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0]")
    check(cli and len(cli[-1]["b"]["tok"]) == 40 and P1.get("cli", {}).get("tok") == cli[-1]["b"]["tok"], "creato il link segreto della pagina per il cliente")
    dati = json.dumps(cli[-1]["b"]["dati"]) if cli else ""
    check(dati and "Rossi" not in dati and "333" not in dati and "CILA bagno" in dati, "sul ponte va il minimo: titolo senza nome, niente telefono del cliente (%s)" % dati[:200])
    n0 = len(cli)
    pg.evaluate("_h24Sync()"); pg.wait_for_timeout(1500); n0 = len([x for x in log if x["n"] == "cliente"])
    pg.evaluate("_h24Sync()"); pg.wait_for_timeout(1500)
    cl2 = [x for x in log if x["n"] == "cliente"]
    check(len(cl2) == n0, "se non cambia niente la pagina non si ripubblica")
    pg.evaluate("_h24Ritira()"); pg.wait_for_timeout(2000)
    P1 = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0]")
    check(any("Il cliente ha mandato «visura.pdf»" in f["t"] for f in P1.get("fatti", [])), "il documento mandato dal cliente entra nella pratica")
    pr = [x for x in log if x["n"] == "presi"]
    check(pr and "cuabc123" in pr[-1]["b"]["ids"], "e il ponte lo può cancellare")
    clic = lambda s: pg.evaluate("document.querySelector('%s') && document.querySelector('%s').click()" % (s, s))
    pg.evaluate("document.querySelector('[data-ass-apri=\"p1\"]') ? document.querySelector('[data-ass-apri=\"p1\"]').click() : (()=>{const b=document.createElement('button');b.dataset.assApri='p1';document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-ptab=\"doc\"]').click()"); pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelectorAll('#studio-box details').forEach(d=>d.open=true)")
    tx = pg.inner_text("#studio-box")
    check("Pagina per il cliente" in tx and "/cliente/" in tx and "Mandalo su WhatsApp" in tx, "nel Faldone il riquadro «👥 Pagina per il cliente» con link e WhatsApp")
    # 🧊 visore BIM
    b64 = base64.b64encode(IFC).decode()
    pg.evaluate("b=>{const a=Uint8Array.from(atob(b),c=>c.charCodeAt(0));window._ifc=new Blob([a])}", b64)
    pg.evaluate("BIM.apri(window._ifc,'esempio.ifc')"); pg.wait_for_function("BIM.stato() && (BIM.stato().pronto || BIM.stato().errore)", timeout=90000)
    s = pg.evaluate("BIM.stato()")
    check(s["pronto"] and s["elementi"] > 10 and len(s["piani"]) == 2, "il modello IFC si apre in 3D sul telefono: %s elementi, piani %s %s" % (s.get("elementi"), s.get("piani"), s.get("errore")))
    pg.wait_for_timeout(800)
    tx = pg.inner_text(".bim-o")
    check("115 elementi" in tx and "Level 1" in tx and "Level 2" in tx, "si vedono misure del modello e i tasti dei piani")
    # tocco al centro: dice cos'è
    c = pg.evaluate("(()=>{const r=document.querySelector('.bim-c canvas').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()")
    pg.evaluate("p=>BIM._tocco({clientX:p.x,clientY:p.y})", c); pg.wait_for_timeout(300)
    s = pg.evaluate("BIM.stato()")
    check(s.get("tocco") and s["tocco"]["tipo"], "tocco su un elemento: tipo %s" % (s.get("tocco") or {}).get("tipo"))
    pg.evaluate("document.querySelector('[data-bim-mis]').click()")
    pg.evaluate("p=>{BIM._tocco({clientX:p.x-60,clientY:p.y});BIM._tocco({clientX:p.x+60,clientY:p.y})}", c); pg.wait_for_timeout(300)
    s = pg.evaluate("BIM.stato()")
    check(s.get("misura") and s["misura"] > 0.1, "misura tra due punti: %.2f m" % (s.get("misura") or 0))
    pg.evaluate("document.querySelector('[data-bim-piano=\"0\"]').click()"); pg.wait_for_timeout(200)
    t0 = pg.evaluate("BIM.stato().taglio"); pg.evaluate("document.querySelector('[data-bim-piano=\"1\"]').click()"); pg.wait_for_timeout(200)
    t1 = pg.evaluate("BIM.stato().taglio")
    check(t0 < 1e5 and t1 > t0, "un piano alla volta: taglio a %.2f poi %.2f" % (t0, t1))
    pg.screenshot(path="/tmp/bim_v214.png")
    pg.evaluate("document.querySelector('[data-bim-x]').click()"); pg.wait_for_timeout(200)
    check(not pg.evaluate("!!document.querySelector('.bim-o')"), "il visore si chiude")
    # revisione: due ritiri insieme = un solo documento; pratica eliminata = il file aspetta tra i Condivisi
    r = pg.evaluate("""async()=>{const x={id:'cudoppio',pid:'p1',nome:'doppio.pdf',mime:'application/pdf',d:2};
      const [a,b]=await Promise.all([_cliente.daPaginaCliente({cliIn:[x]}),_cliente.daPaginaCliente({cliIn:[x]})]);
      const n=await _cliente.docsCli('cudoppio');
      await _cliente.daPaginaCliente({cliIn:[{id:'cuorfano',pid:'pnonce',nome:'orfano.pdf',mime:'application/pdf',d:3}]});
      const S=JSON.parse(localStorage.getItem('ass_cond')||'[]');return {n,orf:S.some(s=>s.nome==='orfano.pdf')}}""")
    check(r["n"] == 1 and r["orf"], "documento del cliente: mai doppio, e se la pratica non c'è più non si perde (%s)" % r)
    # 💶 prezzario: carico il file della Regione dal computo, cerco una voce, la uso; l'IA usa i prezzi veri
    pg.evaluate("(()=>{const b=document.createElement('button');b.dataset.assMod='computo';document.querySelector('#studio-box').appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(600)
    check("Prezzario ufficiale della Campania" in pg.inner_text("#studio-box"), "nel computo c'è il riquadro per caricare il prezzario")
    pg.set_input_files("#ass-pzfile", "/tmp/Prezzario_Campania_2026.csv"); pg.wait_for_function("window.PREZZARIO.stato()", timeout=20000); pg.wait_for_timeout(500)
    S = pg.evaluate("PREZZARIO.stato()")
    check(S["anno"] == 2026 and S["n"] == 31, "prezzario letto dal file: anno %s, %s voci" % (S.get("anno"), S.get("n")))
    L = pg.evaluate("PREZZARIO.cerca('demolizione pavimento piastrelle', 3)")
    check(L and L[0]["cod"] == "E.01.040.010.a" and abs(L[0]["prezzo"] - 12.34) < 1e-6, "la ricerca trova la voce giusta con il prezzo giusto (%s)" % (L[:1]))
    check("Prezzario Campania 2026" in pg.inner_text("#studio-box"), "il riquadro dice anno e numero di voci")
    pg.fill("[data-cs=descr]", "rifacimento bagno: demolizione pavimento in piastrelle"); pg.evaluate("document.querySelector('[data-cs=descr]').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.evaluate("document.querySelector('[data-ass-proponi]').click()"); pg.wait_for_function("document.querySelectorAll('.ass-voce').length>=2", timeout=20000); pg.wait_for_timeout(400)
    V = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')).find(x=>x.id==='p1').moduli.computo.voci")
    q = [x for x in log if x["n"] == "computo"]
    check(q and "VOCI DEL PREZZARIO UFFICIALE" in q[-1]["q"] and "E.01.040.010.a" in q[-1]["q"], "all'IA arrivano i codici del prezzario ufficiale")
    check(V[0].get("cod") == "E.01.040.010.a" and V[0]["pu"] == "12,34" and "Prezzario Campania 2026" in V[0]["nota"] and V[1]["pu"] == "50" and "verificare" in V[1]["nota"].lower(),
          "voce con codice ufficiale = prezzo della Regione (non dell'IA); senza codice = da verificare (%s)" % [(v.get("cod"), v.get("pu")) for v in V])
    pg.evaluate("document.querySelectorAll('[data-ass-pzcerca]')[1].click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('[data-ass-pzcerca]')[1].click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('[data-ass-pzcerca]')[0].click()"); pg.wait_for_timeout(300)
    check(pg.evaluate("!!document.querySelector('[data-ass-pzusa]')"), "«🔎 Prezzario» su una voce mostra le voci ufficiali simili")
    pg.evaluate("document.querySelector('[data-ass-pzusa]').click()"); pg.wait_for_timeout(300)
    V = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')).find(x=>x.id==='p1').moduli.computo.voci")
    check(V[0]["cod"] == "E.01.040.010.a" and V[0]["pu"] == "12,34", "«Usa» mette codice e prezzo ufficiali nella voce")
    check(not errs, "nessun errore JavaScript: %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI"); exit(0 if ok else 1)
