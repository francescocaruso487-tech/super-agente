from playwright.sync_api import sync_playwright
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Nicola Esposito'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'Nicola Esposito – catasto',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: m.type=="error" and errs.append(m.text))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio(); document.querySelector('.ass-area [data-ass-apri]').click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-ptab=attrezzi]').click()"); pg.wait_for_timeout(300)
    pg.set_input_files("#ass-t-ocr",__import__("os").path.dirname(__import__("os").path.abspath(__file__))+"/img/visura.jpg")
    for i in range(60):
        pg.wait_for_timeout(1000); st=pg.evaluate("(document.querySelector('#ass-ocr-stato')||{}).textContent||''")
        if i%5==0: print(i,st)
        if pg.evaluate("!!document.querySelector('[data-ass-ocrok]')") or pg.evaluate("!!document.querySelector('.ass-err')"): break
    print("err:",pg.evaluate("(document.querySelector('.ass-err')||{}).textContent"))
    print("testo:",pg.evaluate("(document.querySelector('#ass-t-ocrtxt')||{}).value")[:600])
    print("dati:",pg.evaluate("[...document.querySelectorAll('.ass-attr')].pop().querySelector('.ass-calcres')?.innerText.replace(/\\n/g,' | ')"))
    if pg.evaluate("!!document.querySelector('[data-ass-ocrok]')"):
        pg.evaluate("document.querySelector('[data-ass-ocrok]').click()"); pg.wait_for_timeout(800)
        print("imm:",pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('ass_pratiche'))[0].imm)"), "| clienti:", pg.evaluate("localStorage.getItem('ass_clienti')"))
        print("proposta mappa dopo il salvataggio:", pg.evaluate("!!document.querySelector('.ass-attr [data-ass-mappa]')"))
    print("errori:",errs[:5]); b.close()
