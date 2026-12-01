# video dei canali YouTube: etichetta nelle notizie, sezione "Video per imparare" nella stanza
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.add_init_script("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)))")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("""state.news.unshift({id:'v1',titolo:'Tutorial PriMus - Contabilità lavori e SAL',link:'https://www.youtube.com/watch?v=abc',sintesi:'Come fare il SAL',fonte:'yt-acca',fonte_nome:'ACCA software – video tutorial',tipo:'video',aree:['software'],prof:['geometra','ingegnere'],nicchia:'edilizia',pubblicata:new Date().toISOString(),visto:new Date().toISOString()})""")
    pg.evaluate("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.ass-stanza summary').click()"); pg.wait_for_timeout(200)
    print("stanza video:", pg.evaluate("[...document.querySelectorAll('.ass-st-sez')].map(s=>s.innerText).find(t=>t.includes('Video per imparare'))?.replace(/\\n/g,' | ').slice(0,140)"))
    pg.evaluate("apriNews(state.news[0])"); pg.wait_for_timeout(300)
    print("popup:", pg.evaluate("[...document.querySelectorAll('.pop-btn')].map(b=>b.innerText).join(' / ')"), "|", pg.evaluate("document.querySelector('.pop-box').innerText.includes('Video')"))
    print("errori:",errs); b.close()
