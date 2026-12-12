"""v278 — «Il polso dello studio» in Home: 6 tessere con dati veri, tessere cliccabili, nessuna richiesta all'IA. Server: cd docs && python3 -m http.server 8931"""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None)
    c = b.new_context(viewport={"width": 412, "height": 860}, service_workers="block"); p = c.new_page()
    err = []; p.on("pageerror", lambda e: err.append(str(e)))
    reqIA = []; p.on("request", lambda r: reqIA.append(r.url) if any(h in r.url for h in ("googleapis.com/v1beta", "openrouter", "groq.com")) else None)
    p.add_init_script("""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());const N=Date.now();const d=(i)=>new Date(N+i*864e5).toISOString().slice(0,10);
localStorage.setItem('polso_meteo',JSON.stringify({t:N,temp:14,cond:'nuvoloso',pioggia:60}));
localStorage.setItem('ass_uso_storia',JSON.stringify({[d(-1)]:{Groq:[10,1]},[d(0)]:{Groq:[5,1]}}));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'CILA bagno',note:'',stato:'aperta',prio:1,imm:{coord:[41.07,14.33]},creata:N-9e8,agg:N-3e6,n:12,ult:'x',moduli:{},compiti:[{t:'Ritirare visura',ok:false,d:d(-1)},{t:'Invio',ok:false,d:d(1)}]}]));}""")
    p.goto("http://localhost:8931/"); p.wait_for_timeout(2000)
    assert p.locator(".po-t").count() == 6, p.locator(".po-t").count()
    t = p.inner_text("[data-po=carico]"); assert "2" in t and "1 in ritardo" in t, t
    assert "pioggia 60%" in p.inner_text("#po-meteo")
    p.click("[data-po=auto]"); p.wait_for_timeout(400); assert p.locator("#mis-ov").count() == 1
    p.evaluate("window.indietroApp()"); p.wait_for_timeout(300)
    p.click("[data-po=cantiere]"); p.wait_for_timeout(400); assert p.locator("#cn-ov").count() == 1
    p.evaluate("window.indietroApp()"); p.wait_for_timeout(300)
    p.click("[data-po=pratiche]"); p.wait_for_timeout(500); assert p.evaluate("document.body.dataset.tab") == "studio"
    # v283: grafico richieste IA, stato dei bot, collegamenti sotto le pratiche
    p.evaluate("window.vaiTab('home')"); p.wait_for_timeout(500)
    assert "15 negli ultimi 7 giorni" in p.inner_text("[data-po=ia]"), p.inner_text("[data-po=ia]")
    p.wait_for_timeout(1200); assert "fonti in regola" in p.inner_text("#po-bot"), p.inner_text("#po-bot")
    assert "Sentinelle:" in p.inner_text("#po-bot")
    assert p.locator("[data-co=doc]").count() >= 1 and p.locator("[data-co=map]").count() >= 1
    p.locator("[data-co=doc]").first.click(); p.wait_for_timeout(500)
    assert p.evaluate("document.body.dataset.tab") == "studio" and "Faldone" in p.inner_text("#studio-box")
    p.evaluate("window.vaiTab('home')"); p.wait_for_timeout(400)
    p.locator("[data-co=map]").first.click(); p.wait_for_timeout(900); assert p.locator("#mappa-sheet").count() == 1, "mappa non aperta"
    assert not reqIA, reqIA
    assert not err, err
    b.close(); print("OK polso")
