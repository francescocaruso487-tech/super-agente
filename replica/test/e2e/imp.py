from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_context(viewport={"width":412,"height":915},service_workers="block").new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(2500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(400)
    print(pg.evaluate("(document.querySelector('[data-ass-impara]')||{}).innerText"))
    pg.evaluate("document.querySelector('[data-ass-impara]').click()"); pg.wait_for_timeout(400)
    print(pg.evaluate("[...document.querySelectorAll('.ass-area')].map(e=>e.innerText.replace(/\\n/g,' | ').slice(0,120))"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v97-da-imparare.png")
    print(errs); b.close()
