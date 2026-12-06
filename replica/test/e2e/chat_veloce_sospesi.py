# v198: chat veloce e che non perde niente. 1) gara tra IA: se la prima è lenta risponde un'altra in parallelo;
# 2) messaggio in coda e app chiusa a metà: ripartono da soli alla riapertura, senza doppioni;
# 3) app chiusa mentre si aspetta: la domanda (anonima) passa all'ufficio H24, la risposta arriva in chat alla riapertura.
# Server: cd docs && python3 -m http.server 8792
import json, sys, time, asyncio
from playwright.async_api import async_playwright
H = {"Access-Control-Allow-Origin": "*"}; KO = []; S = {"or_lento": 0, "gq_lento": 0, "beacon": [], "chat": []}
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
async def orr(r):
    if r.request.url.endswith("/models"): return await r.fulfill(json={"data": [{"id": "google/gemma-4-31b-it:free", "context_length": 131072}]}, headers=H)
    if S["or_lento"]: await asyncio.sleep(S["or_lento"])
    q = json.loads(r.request.post_data)["messages"][-1]["content"]
    return await r.fulfill(json={"choices": [{"message": {"content": "Risposta OpenRouter a: " + q[:40]}}], "usage": {"total_tokens": 100}}, headers=H)
async def gq(r):
    if r.request.url.endswith("/models"): return await r.fulfill(json={"data": [{"id": "openai/gpt-oss-120b"}]}, headers=H)
    if S["gq_lento"]: await asyncio.sleep(S["gq_lento"])
    q = json.loads(r.request.post_data)["messages"][-1]["content"]
    return await r.fulfill(json={"choices": [{"message": {"content": "Risposta Groq a: " + q[:40]}}], "usage": {"total_tokens": 100}}, headers=H)
async def ponte(r):
    u = r.request.url
    if u.rstrip("/").endswith("workers.dev"): return await r.fulfill(json={"ponte": "Super Agente", "ok": True, "ufficio": True, "chat": True}, headers=H)
    if u.endswith("/studio/chat"): S["beacon"].append(r.request.post_data); return await r.fulfill(json={"ok": True}, headers=H)
    if u.endswith("/studio/risultati"): return await r.fulfill(json={"ok": True, "risultati": [], "chat": S["chat"], "attesa": [], "stato": {}}, headers=H)
    if u.endswith("/studio/presi"): S["chat"] = []; return await r.fulfill(json={"ok": True}, headers=H)
    return await r.fulfill(json={"ok": True, "stato": {}}, headers=H)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_sera','false');localStorage.setItem('ass_impara','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_okey',JSON.stringify('sk-or-v1-'+'a'.repeat(40)));localStorage.setItem('ass_gkey',JSON.stringify('gsk_'+'g'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:['geometra'],titolo:'Sanatoria veranda – Mario Bianchi',stato:'aperta',creata:Date.now(),agg:Date.now(),n:0,cliente:'c1',imm:{}}]));localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Bianchi',tipo:'privato'}]));}"
SEL = """(()=>JSON.parse(localStorage.ass_p_p1||'[]').map(m=>({r:m.r,t:String(m.t).slice(0,60),att:!!m.att,coda:!!m.coda,nr:!!m.nr,uff:!!m.uff,mod:m.mod||''})))()"""
async def main():
  async with async_playwright() as p:
      b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
      ctx = await b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
      await ctx.route("https://openrouter.ai/**", orr); await ctx.route("https://api.groq.com/**", gq); await ctx.route("https://generativelanguage.googleapis.com/**", lambda r: asyncio.ensure_future(r.fulfill(status=500)))
      await ctx.route("https://ponte-prova.esempio.workers.dev/**", ponte); await ctx.add_init_script(INIT)
      pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: None if "sessionStorage" in str(e) else errs.append(str(e)))
      await pg.goto("http://localhost:8792/"); await pg.wait_for_timeout(1500)
      await pg.evaluate("vaiTab('studio');aggiornaStudio();apriPraticaStudio('p1')"); await pg.wait_for_timeout(400)
      async def manda(t):
          await pg.fill("#ass-in", t); await pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()")
      print("1) gara: OpenRouter ci mette 25 secondi, Groq è pronto")
      S["or_lento"] = 25; t0 = time.time(); await manda("Prima domanda sulla veranda")
      while time.time() - t0 < 40 and not any(m["r"] == "a" for m in (await pg.evaluate(SEL))): await pg.wait_for_timeout(500)
      dt = time.time() - t0; M = await pg.evaluate(SEL)
      ok(any(m["r"] == "a" and "Groq" in m["t"] for m in M), "ha risposto Groq, in gara")
      ok(dt < 20, f"risposta in {dt:.0f} s invece di aspettare OpenRouter (25 s)")
      await pg.wait_for_timeout(1000); ok(sum(1 for m in M if m["r"] == "a") == 1, "una sola risposta (quella lenta viene fermata)")
      print("2) secondo messaggio mentre il primo è in corso, poi l'app viene chiusa")
      S["or_lento"] = 0; S["gq_lento"] = 0
      await pg.evaluate("localStorage.removeItem('ass_skip')")
      S["or_lento"] = 30; S["gq_lento"] = 30
      await manda("Domanda A in corso"); await pg.wait_for_timeout(1200); await manda("Domanda B in coda"); await pg.wait_for_timeout(800)
      M = await pg.evaluate(SEL)
      ok(any(m["t"].startswith("Domanda A") and m["att"] for m in M), "domanda A salvata subito")
      ok(any(m["t"].startswith("Domanda B") and m["coda"] for m in M), "domanda B in coda salvata subito (prima restava solo in memoria)")
      S["or_lento"] = 0; S["gq_lento"] = 0
      await pg.goto("about:blank"); await pg.wait_for_timeout(300); await pg.goto("http://localhost:8792/"); await pg.wait_for_timeout(1500)
      await pg.evaluate("vaiTab('studio');aggiornaStudio();apriPraticaStudio('p1')")
      t0 = time.time()
      while time.time() - t0 < 30 and sum(1 for m in await pg.evaluate(SEL) if m["r"] == "a") < 3: await pg.wait_for_timeout(500)
      M = await pg.evaluate(SEL); print("    ", [(m["r"], m["t"][:30]) for m in M])
      ok(sum(1 for m in M if m["r"] == "u" and m["t"].startswith("Domanda A")) == 1 and sum(1 for m in M if m["r"] == "u" and m["t"].startswith("Domanda B")) == 1, "nessun doppione dei messaggi")
      ok(sum(1 for m in M if m["r"] == "a") == 3 and not any(m["att"] or m["coda"] or m["nr"] for m in M), "riaprendo l'app A e B ripartono da sole e ricevono risposta")
      print("3) app chiusa mentre si aspetta: passa all'ufficio H24")
      await pg.evaluate("localStorage.setItem('ass_ponte',JSON.stringify('https://ponte-prova.esempio.workers.dev'));localStorage.setItem('ass_h24','\"si\"');localStorage.setItem('ass_h24_chatok','true');localStorage.removeItem('ass_skip')")
      S["or_lento"] = 40; S["gq_lento"] = 40
      await manda("Mario Bianchi chiede: quanto costa la sanatoria?"); await pg.wait_for_timeout(2500)
      aff = await pg.evaluate("window._h24Affida()"); await pg.wait_for_timeout(1500)
      ok(aff and len(S["beacon"]) == 1, "domanda affidata all'ufficio alla chiusura")
      bj = json.loads(S["beacon"][0]) if S["beacon"] else {}
      ok(bj.get("pw") and bj.get("msgs") and "Mario Bianchi" not in S["beacon"][0], "con password e SENZA il nome del cliente")
      um = [m for m in await pg.evaluate(SEL) if m["t"].startswith("Mario") or "sanatoria" in m["t"]]
      S["chat"] = [{"id": "p1:" + str(bj.get("uD")), "pid": "p1", "uD": bj.get("uD"), "testo": "La sanatoria costa circa 1.500 €.\nFATTO: preventivo sanatoria chiesto", "mod": "groq · gpt-oss", "d": int(time.time() * 1000)}]
      S["or_lento"] = 0; S["gq_lento"] = 0
      await pg.goto("about:blank"); await pg.wait_for_timeout(300); await pg.goto("http://localhost:8792/"); await pg.wait_for_timeout(1500)
      await pg.evaluate("vaiTab('studio');aggiornaStudio();apriPraticaStudio('p1')")
      t0 = time.time()
      while time.time() - t0 < 25 and not any("ufficio H24" in m["mod"] for m in await pg.evaluate(SEL)): await pg.wait_for_timeout(500)
      M = await pg.evaluate(SEL)
      ok(any("ufficio H24" in m["mod"] and "1.500" in m["t"] for m in M), "riaprendo, la risposta dell'ufficio è nella chat")
      ok(not any(m["att"] or m["uff"] or m["nr"] for m in M if m["r"] == "u"), "domanda segnata come risposta, nessun doppione")
      ok(await pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].fatti.some(f=>/preventivo sanatoria/.test(f.t))"), "il FATTO dell'ufficio va nella memoria della pratica")
      ok(not S["chat"], "l'app dice all'ufficio che l'ha presa")
      ok(not errs, f"nessun errore JS {errs}")
      await b.close()
asyncio.run(main())
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
