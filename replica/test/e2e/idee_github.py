# v200: idee dalla ricerca su GitHub. IA di Cloudflare nel Worker (chat, 429 fino a domani, dettatura), sentenze TAR/CdS tra le
# notizie, modifiche recenti delle norme nella risposta, modulo PDF compilato dal Faldone, IA grande sul telefono (web-llm).
# Server locale su docs/ alla porta 8794:  (cd docs && python3 -m http.server 8794)
import json, base64, os, tempfile
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "ab" * 24
log = []; S = {"cf": "ok"}
ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url; au = r.request.headers.get("authorization", "")
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if u.endswith("/cf/trascrivi"): log.append({"n": "cf-whisper", "au": au, "len": len(r.request.post_data_buffer or b"")}); return r.fulfill(json={"text": "Nuovo cliente Rossi via Roma 12"}, headers=H)
    if u.endswith("/cf/v1/chat/completions"):
        b = json.loads(r.request.post_data); log.append({"n": "cloudflare", "m": b["model"], "au": au, "msgs": b["messages"]})
        if S["cf"] == "429": return r.fulfill(status=429, json={"error": {"message": "4006: daily free allocation of 10,000 neurons"}}, headers=H)
        sysm = (b["messages"][0] or {}).get("content", "")
        txt = json.dumps({"campi": {"nome_dichiarante": "{{CLIENTE.NOME}}", "comune": "{{IMMOBILE.COMUNE}}", "cila": True, "scia": False, "titolo": "Proprietario", "pec": "{{CLIENTE.PEC}}"}, "da_fare": ["firma del tecnico"]}) if "compili un modulo ufficiale" in sysm else "Risposta di Cloudflare."
        return r.fulfill(json={"choices": [{"message": {"content": txt}}], "usage": {"total_tokens": 40}}, headers=H)
    if "/studio/" in u: return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
    return r.fulfill(status=404, json={}, headers=H)
SENT = {"sentenze": [{"id": "tar_na-7001-2026", "sede": "TAR Campania · Napoli", "schema": "tar_na", "num": "7001", "data": "2026-11-20", "tipo": "Sentenza", "esito": "Respinto", "oggetto": "Annullamento ordinanza di demolizione veranda abusiva", "temi": ["abusi"], "disp": "P.Q.M. respinge il ricorso", "estratto": "L'ordine di demolizione è atto vincolato.", "link": "https://mdp.giustizia-amministrativa.it/x", "nuova": "2026-12-07"},
                     {"id": "cds-1-2024", "sede": "Consiglio di Stato", "num": "1", "data": "2024-01-10", "oggetto": "vecchia", "temi": ["titoli"]}]}
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": 1, "n": 0, "creata": 1, "cliente": "c1", "imm": {"comune": "Caserta"}}]
CL = [{"id": "c1", "nome": "Mario Rossi"}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_punto','\"x\"');localStorage.setItem('ass_bg_letto',JSON.stringify(new Date().toISOString().slice(0,10)));localStorage.setItem('ass_libere','false');localStorage.setItem('ass_h24','\"no\"');"
BASE += "localStorage.setItem('ass_ponte',%s);localStorage.setItem('ass_cf_ok','true');localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);" % (json.dumps(json.dumps(PONTE)), json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps(CL)))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.route("**/data/sentenze.json*", lambda r: r.fulfill(json=SENT))
    ctx.route("https://generativelanguage.googleapis.com/**", lambda r: (log.append({"n": "google"}), r.fulfill(status=500)))
    ctx.route("https://openrouter.ai/**", lambda r: r.fulfill(status=404, json={}, headers=H))
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8794/"); pg.wait_for_timeout(2500)
    def clic(s):
        pg.evaluate("(s=>{let e=document.querySelector(s);if(!e){const m=s.match(/^\\[([\\w-]+)(?:=\"?([^\"\\]]*)\"?)?\\]$/);e=document.createElement('button');e.setAttribute(m[1],m[2]||'');document.body.appendChild(e);e.click();e.remove();return}e.dispatchEvent(new MouseEvent(\"click\",{bubbles:true}))})('%s')" % s.replace("'", "\\'")); pg.wait_for_timeout(500)
    # 1) sentenze tra le notizie (solo le recenti)
    n = pg.evaluate("state.news.filter(x=>x.sentenza).map(x=>x.titolo)")
    check(len(n) == 1 and "TAR Campania" in n[0] and "7001/2026" in n[0], "sentenza recente unita alle notizie: %s" % n)
    check(pg.evaluate("(state.sentenze||[]).length") == 2, "tutte le sentenze in state.sentenze")
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(500)
    clic('[data-ass-vaip="p1"]')
    # 2) chat: risponde l'IA di Cloudflare con la password dell'ufficio; norme cambiate e sentenza nel contesto
    k = len(log); pg.fill("#ass-in", "Il cliente ha una veranda abusiva: serve l'accertamento di conformità dell'art. 36-bis del D.P.R. 380/2001? Rischia la demolizione?"); clic("[data-ass-invia]"); pg.wait_for_timeout(3500)
    L = log[k:]; cf = [x for x in L if x["n"] == "cloudflare"]
    check(bool(cf) and cf[0]["au"] == "Bearer " + PW, "risponde Cloudflare dal ponte con la password dell'ufficio (%s)" % [x["n"] for x in L])
    sysm = cf[0]["msgs"][0]["content"] if cf else ""
    check("MODIFICHE RECENTI ALLE NORME CITATE" in sysm and "D.P.R. 380/2001" in sysm, "il tecnico sa quando è cambiato il D.P.R. 380/2001")
    check("SENTENZE" in sysm and "7001" in sysm, "la sentenza del TAR sulla demolizione è nel contesto del tecnico")
    check("Risposta di Cloudflare" in pg.inner_text("#studio-box"), "risposta mostrata in chat")
    # 3) neuroni finiti → saltata fino a domani
    S["cf"] = "429"; k = len(log); pg.fill("#ass-in", "E per la tettoia?"); clic("[data-ass-invia]"); pg.wait_for_timeout(3000)
    sk = pg.evaluate("JSON.parse(localStorage.getItem('ass_skip')||'{}').cloudflare||0"); now = pg.evaluate("Date.now()")
    check(sk > now + 30 * 60000, "Cloudflare con i neuroni finiti saltata fino a domani")
    pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('ass_skip')||'{}');delete s.cloudflare;localStorage.setItem('ass_skip',JSON.stringify(s))})()"); S["cf"] = "ok"
    # 4) dettatura con Whisper di Cloudflare
    pg.evaluate("localStorage.setItem('dett_motore','cloudflare')")
    t = pg.evaluate("Whisper.trascrivi(new Blob([Whisper._wav(new Float32Array(16000*2))],{type:'audio/wav'}))")
    wh = [x for x in log if x["n"] == "cf-whisper"]
    check(t == "Nuovo cliente Rossi via Roma 12" and wh and wh[0]["au"] == "Bearer " + PW and wh[0]["len"] > 60000, "dettatura trascritta dal Whisper di Cloudflare (WAV 16 kHz): %r" % t)
    # 5) modulo PDF compilabile → compilato dal Faldone
    b64 = pg.evaluate("""(async()=>{await new Promise(ok=>{const s=document.createElement('script');s.src='vendor/pdflib/pdf-lib.min.js';s.onload=ok;document.head.appendChild(s)});
      const L=PDFLib, d=await L.PDFDocument.create(), pgg=d.addPage([595,842]), f=d.getForm();
      const a=f.createTextField('nome_dichiarante');a.addToPage(pgg,{x:50,y:700,width:300,height:20});
      const c=f.createTextField('comune');c.addToPage(pgg,{x:50,y:660,width:300,height:20});
      const e=f.createTextField('pec');e.addToPage(pgg,{x:50,y:620,width:300,height:20});
      const k=f.createCheckBox('cila');k.addToPage(pgg,{x:50,y:580,width:15,height:15});
      const k2=f.createCheckBox('scia');k2.addToPage(pgg,{x:80,y:580,width:15,height:15});
      const r=f.createRadioGroup('titolo');r.addOptionToPage('Proprietario',pgg,{x:50,y:540,width:15,height:15});r.addOptionToPage('Affittuario',pgg,{x:80,y:540,width:15,height:15});
      const by=await d.save();let s='';by.forEach(x=>s+=String.fromCharCode(x));return btoa(s)})()""")
    fn = os.path.join(tempfile.mkdtemp(), "CILA Caserta.pdf"); open(fn, "wb").write(base64.b64decode(b64))
    pg.evaluate("document.querySelector('[data-ptab=\"doc\"]') && document.querySelector('[data-ptab=\"doc\"]').click()"); pg.wait_for_timeout(400)
    if not pg.query_selector("#ass-file"): clic('[data-ptab="doc"]')
    pg.set_input_files("#ass-file", fn); pg.wait_for_timeout(1500)
    check(pg.query_selector("[data-ass-compila]") is not None, "tasto 📝 accanto al modulo PDF nel Faldone")
    clic("[data-ass-compila]"); pg.wait_for_timeout(3500)
    st = pg.inner_text("#studio-box")
    check("Compilate 4 caselle su 6" in st, "esito della compilazione mostrato: %s" % (st[st.find("Compilate"):st.find("Compilate") + 90] if "Compilate" in st else st[-300:]))
    mod = [x for x in log if x["n"] == "cloudflare" and "compili un modulo ufficiale" in x["msgs"][0]["content"]]
    check(bool(mod) and "Mario Rossi" not in json.dumps(mod[0]["msgs"]), "all'IA vanno solo le caselle e i segnaposto, mai il nome del cliente")
    v = pg.evaluate("""(async()=>{const db=await new Promise(ok=>{const r=indexedDB.open('ass_docs',1);r.onsuccess=()=>ok(r.result)});
      const all=await new Promise(ok=>{const q=db.transaction('docs').objectStore('docs').getAll();q.onsuccess=()=>ok(q.result)});
      const d=all.find(x=>/compilato/.test(x.nome)); if(!d) return null; const f=(await PDFLib.PDFDocument.load(await d.blob.arrayBuffer())).getForm();
      return {nome:d.nome, n:f.getTextField('nome_dichiarante').getText(), c:f.getTextField('comune').getText(), pec:f.getTextField('pec').getText()||'', cila:f.getCheckBox('cila').isChecked(), scia:f.getCheckBox('scia').isChecked(), t:f.getRadioGroup('titolo').getSelected()}})()""")
    check(v and v["n"] == "Mario Rossi" and v["c"] == "Caserta" and v["cila"] and not v["scia"] and v["t"] == "Proprietario" and v["pec"] == "", "PDF compilato salvato nel Faldone con i dati veri (PEC vuota lasciata bianca): %s" % v)
    # 6) IA grande sul telefono (web-llm): c'è, si scarica solo con WebGPU
    check(pg.evaluate("!!(Locale.M.grande && /Qwen3.5-4B/.test(Locale.M.grande.id) && typeof Locale.pronta==='function')"), "IA grande sul telefono pronta da scaricare (Qwen 3.5 4B con web-llm)")
    sz = os.path.getsize("docs/vendor/webllm/web-llm.min.js.gz") if os.path.exists("docs/vendor/webllm/web-llm.min.js.gz") else os.path.getsize("vendor/webllm/web-llm.min.js.gz")
    check(sz > 1_000_000, "libreria web-llm nell'app (%d KB)" % (sz // 1024))
    check(pg.evaluate("Locale.pronta()") is False, "senza modello scaricato non risponde al posto delle IA online")
    check(not errs, "nessun errore nella pagina: %s" % errs[:3])
    br.close()
print("TUTTO OK" if ok else "CI SONO ERRORI"); raise SystemExit(0 if ok else 1)
