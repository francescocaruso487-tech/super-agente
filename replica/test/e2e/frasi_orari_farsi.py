# 💬 frasi pronte, 📅 proponi gli orari al cliente, 📣 farsi trovare
import json
from playwright.sync_api import sync_playwright
CL="[{id:'c1',nome:'Mario Rossi',tel:'333 1234567',email:'m@r.it',tipo:'privato'}]"
PRAT="[{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'CILA bagno',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{cila:{}},compiti:[],imm:{indirizzo:'Via Roma 1',comune:'Marcianise'},comp:{patt:'1000',inc:[{v:'400'}]}}]"
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_tecnico',JSON.stringify({nome:'Mario Bianchi',titolo:'Geom.',studio:'Via Napoli 5, Caserta'}));localStorage.setItem('ass_clienti',JSON.stringify("+CL+"));localStorage.setItem('ass_pratiche',JSON.stringify("+PRAT+"));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    popups=[]; ctx.on("page",lambda x:popups.append(x))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    c('[data-ass-frasi]'); print("frasi:", len(ev("[...document.querySelectorAll('[data-ass-frase]')]")) )
    c('[data-ass-frase="doc"]'); t=ev("document.querySelector('#ass-fr-testo').value"); print("richiesta documenti:", "Mario Rossi" in t and "CILA bagno" in t and "Geom. Mario Bianchi" in t and "- " in t)
    c('[data-ass-frase="soll"]'); print("sollecito con importo:", "restano" in ev("document.querySelector('#ass-fr-testo').value"))
    ev("window.__ap=[];window.open=(u)=>{window.__ap.push(u);return null}"); c('[data-ass-frinvia="wa"]'); print("WhatsApp:", ev("JSON.stringify(window.__ap)")[:70])
    c('[data-ass-frnuova]'); pg.fill("#ass-fr-t","Richiesta APE"); pg.fill("#ass-fr-x","Gentile {nome}, ci serve l'APE di {immobile}."); c('[data-ass-frsalva]')
    print("frase mia:", ev("document.querySelector('#ass-fr-testo').value"))
    c('[data-ass-frasi]')
    c('[data-ptab=compiti]'); c('[data-ass-orari]')
    print("orari proposti:", ev("[...document.querySelectorAll('[data-sl-d]')].map((d,i)=>d.value+' '+document.querySelectorAll('[data-sl-h]')[i].value)"))
    print("messaggio:", ev("document.querySelector('#ass-sl-testo').value.split('\\n').slice(0,3).join(' | ')"))
    with pg.expect_download() as dl: c('[data-ass-slok="1"]')
    ics=open(dl.value.path()).read(); print("scelto → compito:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].compiti.map(c=>c.t+' '+c.d+' '+c.h)"), "| ics:", "DTSTART:" in ics)
    c('[data-ass-frasi]'); c('[data-ass-frase="conf"]'); print("conferma con l'appuntamento:", ev("document.querySelector('#ass-fr-testo').value.split('\\n')[1].slice(0,90)"))
    c('[data-ass-studio]'); c('[data-ass-age]'); print("agenda con ora:", ev("document.querySelector('.ass-faldone small')?.innerText"), "| orari:", ev("document.querySelector('#ass-ore').value"))
    c('[data-ass-farsi]'); print("parole:", ev("[...document.querySelectorAll('.ass-kw .chip')].slice(0,4).map(x=>x.textContent)"))
    ev("document.querySelector('[data-checkg=\"0\"]').click()"); pg.wait_for_timeout(200); print("checklist:", ev("localStorage.getItem('ass_checkg')"))
    pg.fill("#ass-recensioni","https://g.page/r/abc/review"); ev("document.querySelector('#ass-recensioni').dispatchEvent(new Event('input',{bubbles:true}))")
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
