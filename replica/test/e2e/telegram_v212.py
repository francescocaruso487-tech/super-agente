# v212: l'app ritira da Telegram promemoria, pratiche nuove, foto e documenti (nel Faldone), note e spostamenti.
# Server locale su docs/ alla porta 8797:  (cd docs && python3 -m http.server 8797)
import json, base64
from playwright.sync_api import sync_playwright
H = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
PONTE = "https://ponte.prova.workers.dev"; PW = "ef" * 24
JPG = base64.b64decode("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==")
log = []; ok = True; giro = {"n": 0}
def check(c, m):
    global ok; print(("OK  " if c else "ERR ") + m); ok = ok and c
T1 = [{"id": "tg-pr1", "tipo": "prom", "rif": "a1", "t": 1900000000000, "cosa": "chiamare il Comune", "d": 1},
      {"id": "tg-nvx1", "tipo": "nuova", "testo": "Mario Bianchi, sanatoria di una veranda a Marcianise", "fig": "geometra", "d": 2},
      {"id": "tg-m1", "tipo": "media", "rif": "m1", "fid": "f1", "mime": "image/jpeg", "nome": "Bagno piano terra 08-12-2026.jpg", "pid": "p1", "descr": "Macchie di umidità in basso.", "punti": ["Umidità di risalita"], "scad": [], "cat": "Foto e sopralluogo", "nota": "", "foto": True, "d": 3},
      {"id": "tg-m2", "tipo": "media", "rif": "m2", "fid": "f2", "mime": "application/pdf", "nome": "visura.pdf", "pid": "", "descr": "Visura catastale A/2.", "punti": [], "scad": [], "cat": "Catasto", "nota": "", "foto": False, "d": 4}]
T2 = [{"id": "tg-notax", "tipo": "nota", "rif": "m1", "nota": "c'è anche una crepa", "d": 5}, {"id": "tg-spx", "tipo": "sposta", "rif": "m2", "pid": "p1", "d": 6},
      {"id": "tg-pfx", "tipo": "promfatto", "rif": "pra1", "d": 7}, {"id": "tg-nfx", "tipo": "nuovafig", "rif": "nvx1", "fig": "architetto", "d": 8}]
def ponte(r):
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=H)
    u = r.request.url
    if u.rstrip("/") == PONTE: return r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True, "ai": True}, headers=H)
    if "/studio/file" in u:
        log.append({"n": "file", "u": u, "pw": r.request.headers.get("x-studio")})
        return r.fulfill(body=JPG if "m=m1" in u else b"%PDF-1.4 prova", content_type="image/jpeg" if "m=m1" in u else "application/pdf", headers=H)
    if u.endswith("/studio/risultati"):
        giro["n"] += 1
        return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}, "tg": {"bot": "StudioFraBot", "collegato": True}, "telegram": [x for x in (T1 if not giro.get("t1") else T2) if x["id"] not in giro.get("presi", set())], "tgDec": []}, headers=H)
    if u.endswith("/studio/presi"):
        b = json.loads(r.request.post_data); log.append({"n": "presi", "b": b}); giro.setdefault("presi", set()).update(b["ids"])
    if u.endswith("/studio/sync"): log.append({"n": "sync", "b": json.loads(r.request.post_data)})
    return r.fulfill(json={"ok": True, "risultati": [], "chat": [], "attesa": [], "stato": {}}, headers=H)
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": 1, "n": 1, "creata": 1, "cliente": "c1"}]
BASE = "localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_doppio','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',JSON.stringify(Date.now()));localStorage.setItem('ass_titoli_ok','true');localStorage.setItem('ass_h24','\"si\"');"
BASE += "localStorage.setItem('ass_ponte',%s);localStorage.setItem('ass_h24_pw',%s);localStorage.setItem('ass_pratiche',%s);localStorage.setItem('ass_clienti',%s);" % (json.dumps(json.dumps(PONTE)), json.dumps(json.dumps(PW)), json.dumps(json.dumps(PR)), json.dumps(json.dumps([{"id": "c1", "nome": "Mario Rossi"}])))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    ctx.route(PONTE + "/**", ponte); ctx.route(PONTE, ponte)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;" + BASE + "}")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8797/"); pg.wait_for_timeout(2500)
    pg.evaluate("_h24Ritira()"); pg.wait_for_timeout(2000)
    F = pg.evaluate("JSON.parse(localStorage.getItem('ass_tg_fare')||'[]')")
    check(any(x.get("pr") == "a1" and "chiamare il Comune" in x["t"] and x["t"].startswith("⏰") for x in F), "⏰ promemoria nell'elenco «Da Telegram»: %s" % [x["t"] for x in F])
    P = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")
    nv = [x for x in P if x.get("tgNv") == "nvx1"]
    check(nv and nv[0]["fig"] == "geometra" and nv[0]["titolo"].startswith("Mario Bianchi – sanatoria") and nv[0].get("cliente"), "➕ pratica nuova da Telegram, col tecnico scelto e il cliente in rubrica: %s" % (nv and nv[0]["titolo"]))
    check("Bianchi" not in pg.evaluate("(()=>{const p=JSON.parse(localStorage.ass_pratiche).find(x=>x.tgNv==='nvx1');return window._titoloAnon?window._titoloAnon(p):''})()") , "nel titolo anonimo il nome non c'è")
    fl = [x for x in log if x["n"] == "file"]
    check(len(fl) == 2 and all(x["pw"] == PW for x in fl), "📸📄 foto e documento scaricati dal ponte con la password")
    docs = pg.evaluate("new Promise(ok=>{const r=indexedDB.open('ass_docs',1);r.onsuccess=()=>{const q=r.result.transaction('docs').objectStore('docs').getAll();q.onsuccess=()=>ok(q.result.map(d=>({pid:d.pid,nome:d.nome,cat:d.cat,size:d.size,tgm:d.tgm})))}})")
    check(any(d["tgm"] == "m1" and d["pid"] == "p1" and d["cat"] == "Foto e sopralluogo" and d["size"] > 50 for d in docs), "📸 foto nel Faldone della pratica giusta")
    check(any(d["tgm"] == "m2" and d["pid"] == "_tg" for d in docs), "📄 documento senza pratica messo da parte")
    p1 = [x for x in P if x["id"] == "p1"][0]
    check(any("umidità" in f["t"] for f in p1.get("fatti", [])), "i tecnici sanno cosa c'è nella foto (fatti della pratica)")
    ids = giro.get("presi", set())
    check(all(t["id"] in ids for t in T1), "tutto ritirato dal ponte")
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(500)
    body = pg.inner_text("body")
    check("visura.pdf" in body and pg.locator("[data-ass-tgsposta]").count() == 1, "riquadro «Da Telegram» con il documento da sistemare e la scelta della pratica")
    giro["t1"] = True
    # secondo ritiro: nota, spostamento fatto su Telegram, promemoria fatto, tecnico cambiato
    pg.evaluate("_h24Ritira()"); pg.wait_for_timeout(1500)
    docs = pg.evaluate("new Promise(ok=>{const r=indexedDB.open('ass_docs',1);r.onsuccess=()=>{const q=r.result.transaction('docs').objectStore('docs').getAll();q.onsuccess=()=>ok(q.result.map(d=>({pid:d.pid,tgm:d.tgm,nota:d.nota})))}})")
    check(any(d["tgm"] == "m2" and d["pid"] == "p1" for d in docs), "📄 spostato nella pratica scelta su Telegram")
    check(any(d["tgm"] == "m1" and "crepa" in (d["nota"] or "") for d in docs), "✍️ nota della foto salvata")
    check(not pg.evaluate("JSON.parse(localStorage.getItem('ass_tg_sosp')||'[]')").__len__(), "niente più documenti da sistemare")
    check(not any(x.get("pr") == "a1" for x in pg.evaluate("JSON.parse(localStorage.getItem('ass_tg_fare')||'[]')")), "⏰ promemoria fatto su Telegram tolto dall'elenco")
    P = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))")
    check([x for x in P if x.get("tgNv") == "nvx1"][0]["fig"] == "architetto", "tecnico della pratica nuova cambiato da Telegram")
    # la sincronizzazione manda i tecnici al bot
    pg.evaluate("window._h24Sync && window._h24Sync()"); pg.wait_for_timeout(1200)
    sy = [x for x in log if x["n"] == "sync"]
    check(sy and any(f["id"] == "geometra" and f["nome"] for f in sy[-1]["b"].get("figure", [])), "i tecnici arrivano al bot per il tasto 🧑‍🔧 Tecnico")
    check(not errs, "nessun errore JavaScript %s" % errs[:3])
    br.close()
print("ESITO:", "OK" if ok else "FALLITO")
