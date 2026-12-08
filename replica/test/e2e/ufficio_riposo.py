# v211: ufficio H24 «a riposo» (parte dal test v191). Ultima proposta di 15 ore fa ma nessun errore: ogni pratica si ripensa ogni 20 ore,
# quindi il controllo deve dire «Tutto regolare» e l'ora del prossimo lavoro (prima sembrava un guasto). Server: porta 8816
import json, time, os
from playwright.sync_api import sync_playwright
OUT = "/home/claude/lav"; os.makedirs(OUT, exist_ok=True)
SYNC = []; PRESI = []
ORA = int(time.time() * 1000); STATO = {"ultimo": ORA, "giri": 88, "inStudio": 1, "ultimoOk": ORA - 15 * 3600000, "fatte": {"p1": ORA - 15 * 3600000}}
RIS = [{"id": "r1", "pid": "p1", "j": {"nulla": False, "studio": "Nuovo decreto sugli infissi.", "casa_chi": "un amico", "casa_comp": "avvocato", "casa": "Mettere per iscritto la scelta.", "prima": "CILA solo bagno", "ora": "Aggiungere gli infissi alla CILA", "perche": "1.800 euro in più", "passo": "Preparo il computo."},
        "mod": "groq · gpt-oss-120b", "web": [{"title": "GU", "uri": "https://www.gazzettaufficiale.it"}], "ctrl": {"esito": "ok", "punti": [], "mod": "cohere", "web": True, "d": 1}, "d": int(time.time() * 1000)}]
def ponte(r):
    u = r.request.url; h = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*"}
    if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=h)
    if r.request.headers.get("x-studio", "") and len(r.request.headers["x-studio"]) < 40: return r.fulfill(status=403, headers=h, json={"ok": False, "errore": "password"})
    if u.endswith("/studio/sync"): SYNC.append(json.loads(r.request.post_data)); return r.fulfill(headers=h, json={"ok": True, "stato": {"ultimo": int(time.time() * 1000), "inStudio": 1}})
    if u.endswith("/studio/risultati"): return r.fulfill(headers=h, json={"ok": True, "risultati": [x for x in RIS if x["id"] not in PRESI], "stato": STATO})
    if u.endswith("/studio/presi"): PRESI.extend(json.loads(r.request.post_data)["ids"]); return r.fulfill(headers=h, json={"ok": True})
    if u.endswith("/studio/ora"): return r.fulfill(headers=h, json={"ok": True})
    return r.fulfill(headers=h, json={"ponte": "Super Agente", "ok": True, "ufficio": True})
PR = [{"id": "p1", "titolo": "Rossi – CILA bagno", "fig": "geometra", "stato": "aperta", "agg": int(time.time() * 1000), "n": 2, "creata": 1, "cliente": "c1", "fatti": [{"t": "Mario Rossi vuole rifare il bagno"}]}]
CL = [{"id": "c1", "nome": "Mario Rossi", "tipo": "privato"}]
MSG = [{"r": "u", "t": "Mario Rossi vuole rifare il bagno", "d": 1}]
INIT = """if(!sessionStorage.x){sessionStorage.x=1;const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('ass_ingresso','chiedi');s('ass_voce',false);s('ass_auto',false);s('ass_avvisi','no');s('ass_ufficio','no');s('ass_sera','no');s('ass_okey','sk-or-xyz');s('ass_ultimo_backup',Date.now());s('ass_punto','x');s('ass_pratiche',%s);s('ass_clienti',%s);s('ass_p_p1',%s);s('ass_ponte','https://ponte.test');}""" % (json.dumps(PR), json.dumps(CL), json.dumps(MSG))
ok = True
def check(cond, msg):
    global ok; print(("OK  " if cond else "ERR ") + msg); ok = ok and cond
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.route("https://ponte.test/**", ponte); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8816/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.evaluate("window._h24Giro()"); pg.wait_for_timeout(1500)
    check(len(SYNC) == 1, "Pratiche mandate all'ufficio")
    s = json.dumps(SYNC[0], ensure_ascii=False) if SYNC else ""
    check("Mario" not in s and "Rossi" not in s, "Nessun nome del cliente nella copia per Cloudflare")
    check(SYNC and SYNC[0]["chiavi"]["okey"] == "sk-or-xyz" and "CONTROLLORE" in SYNC[0]["sisCtrl"] and "tornato a casa" in SYNC[0]["pratiche"][0]["sistema"], "Chiavi, controllo e istruzioni inviate")
    check(PRESI == ["r1"], "Risultato ritirato e confermato al Worker")
    M = pg.evaluate("JSON.parse(localStorage.getItem('ass_p_p1'))")
    check(M[-1].get("serale") and "Aggiungere gli infissi" in M[-1]["t"] and (M[-1].get("ctrl") or {}).get("esito") == "ok", "Il messaggio del tecnico è nella pratica, col doppio controllo")
    pg.evaluate("window.aggiornaStudio()"); pg.wait_for_timeout(300)
    check("Portato da casa" in (pg.locator(".ass-bg").inner_text() if pg.locator(".ass-bg").count() else ""), "Il Buongiorno lo mostra")
    pg.evaluate("window._h24Giro()"); pg.wait_for_timeout(1200)
    check(len([x for x in pg.evaluate("JSON.parse(localStorage.getItem('ass_p_p1'))") if x.get("serale")]) == 1, "Non lo ripete al giro dopo")
    pg.evaluate("document.querySelector('[data-ass-imp]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-ass-h24ctrl]').click()"); pg.wait_for_timeout(1500)
    e = pg.inner_text("#ass-esito-h24"); print(e)
    import datetime as dt
    atteso = dt.datetime.fromtimestamp((ORA + 5 * 3600000) / 1000).strftime("%H:")
    check("Giri fatti: 88" in e and "Tutto regolare" in e and "dopo 20 ore" in e and "non è un guasto" in e, "spiega che è a riposo, non rotto")
    check("Il prossimo lavoro verso" in e, "dice quando riprende")
    STATO["errore"] = "risposta dell'IA in formato sbagliato"
    pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-ass-imp]').click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-ass-h24ctrl]').click()"); pg.wait_for_timeout(1500)
    e2 = pg.inner_text("#ass-esito-h24")
    check("Ultimo problema" in e2 and "Tutto regolare" not in e2, "con un errore vero non dice «tutto regolare»")
    check(not errs, "Nessun errore JS %s" % errs[:2])
    b.close()
print("TUTTO OK" if ok else "CI SONO ERRORI")
