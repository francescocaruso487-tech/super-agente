# 💡 opportunità: novità recenti che servono a una pratica (banner in chat e faldone, Studio, badge, chiedi, non serve)
import json, time
from playwright.sync_api import sync_playwright
ora=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
PR=[{"id":"p1","fig":"geometra","team":[],"cliente":"","titolo":"Cappotto termico condominio Rossi","note":"","stato":"aperta","creata":int(time.time()*1000)-5*864e5,"agg":int(time.time()*1000),"n":1,"imm":{"comune":"Caserta"}},
    {"id":"p2","fig":"geometra","team":[],"cliente":"","titolo":"Frazionamento catastale garage","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{}}]
MSG=[{"r":"u","t":"Il condominio vuole fare il cappotto termico e sostituire la caldaia centralizzata","d":1},{"r":"a","t":"Va bene","d":2}]
NEWS=[{"id":"n1","titolo":"Cappotto termico in condominio: nuova circolare sulle detrazioni per la caldaia centralizzata","sintesi":"Chiarimenti per i condomini","link":"https://x.it/1","fonte_nome":"Agenzia Entrate","pubblicata":ora,"aree":["bonus"],"normativa":True,"tipo":"ufficiale","nicchia":"edilizia","prof":["geometra"]},
      {"id":"n2","titolo":"Mercato auto, crescono le elettriche","sintesi":"","link":"https://x.it/2","fonte_nome":"X","pubblicata":ora,"aree":["mercato_auto"],"nicchia":"auto"},
      {"id":"n3","titolo":"Concerto in piazza a Caserta","sintesi":"","link":"https://x.it/3","fonte_nome":"X","pubblicata":ora,"aree":[],"nicchia":"edilizia"}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify(%s));localStorage.setItem('ass_p_p1',JSON.stringify(%s));}"%(json.dumps(PR),json.dumps(MSG))
calls=[]
def gem(route):
    r=route.request
    if r.method=="GET": return route.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.url: return route.fulfill(status=429,body="{}")
    calls.append(r.post_data or "")
    route.fulfill(status=200,content_type="application/json",body=json.dumps({"candidates":[{"content":{"parts":[{"text":"💡 Opportunità: sì, la circolare [N1] si applica."}]}}]}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT); ctx.route("**/generativelanguage.googleapis.com/**",gem)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    ev(f"state.news={json.dumps(NEWS)}; vaiTab('studio'); aggiornaStudio()"); pg.wait_for_timeout(400)
    print("Studio:", ev("document.querySelector('.ass-opp')?.innerText.replace(/\\n+/g,' | ').slice(0,160)"))
    c('[data-ass-vaip="p1"]')
    print("in chat:", ev("document.querySelector('.ass-opp')?.innerText.replace(/\\n+/g,' | ').slice(0,200)"))
    print("solo utili:", ev("document.querySelectorAll('.ass-opp-i').length"))
    c('[data-ptab=doc]'); print("nel faldone:", ev("!!document.querySelector('.ass-opp')"))
    c('[data-ptab=chat]'); c('[data-ass-oppchiedi]'); pg.wait_for_timeout(1500)
    print("chiesto:", any("cappotto" in x.lower() and "OPPORTUNIT" in x for x in calls), "| risposta:", ev("document.querySelector('#studio-box').innerText.includes('Opportunità: sì')"), "| banner sparito:", ev("!document.querySelector('.ass-opp')"))
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))"); print("segnato:", P[0].get("opp"))
    print("altra pratica senza novità:", ev("(()=>{document.querySelector('[data-ass-studio]').click();return 1})()") and pg.wait_for_timeout(300) or ev("[...document.querySelectorAll('.ass-faldone b')].map(x=>x.innerText).join(' / ')")[:200])
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:", errs); b.close()
