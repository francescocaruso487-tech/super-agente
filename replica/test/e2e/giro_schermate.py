# giro di tutte le schermate principali: errori, testo che esce dallo schermo, pulsanti senza nome, tema chiaro e scuro
import json, sys
from playwright.sync_api import sync_playwright
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Rossi',tel:'3331234567',profilo:[{t:'Ha una casa a Nocera',d:1}]}]));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'Mario Rossi – CILA bagno con un titolo molto lungo per vedere se va a capo bene',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{cila:{ind:'Via Roma 1'}},compiti:[{fig:'geometra',t:'Consegnare CILA',d:'2026-12-10',ok:false}],sopr:{foto:[],note:'Muro con crepa',testo:''},imm:{rilievo:{testo:'cucina 3 per 4',righe:[{nome:'Cucina',a:3,b:4,area:12,h:2.7,cat:'pri'}],tot:{pri:12,bal:0,acc:0,sco:0,box:0,comm:12,vol:32.4}}}}]));
localStorage.setItem('ass_p_p1',JSON.stringify([{r:'u',t:'Ciao',d:1},{r:'a',fig:'geometra',t:'Ecco **la risposta** con un link lunghissimo https://www.esempio.it/una/pagina/con/un/indirizzo/molto/molto/lungo/che/potrebbe/uscire/dallo/schermo e un elenco:\\n- primo punto\\n- secondo punto',d:2}]));}"""
CHECK="""(()=>{const W=innerWidth,out=[];document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>W+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('[class*=scroll],.ass-tabw,.ass-fig,.chips,pre,.wa-dock .ass-fig,[style*=overflow]')){let p=e.parentElement,sc=false;while(p){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'){sc=true;break}p=p.parentElement}if(!sc)out.push((e.className||e.tagName)+':'+Math.round(r.right))}});
const senza=[...document.querySelectorAll('button,[role=button],a')].filter(b=>b.offsetParent&&!(b.textContent.trim()||b.getAttribute('aria-label')||b.title||b.querySelector('img[alt]'))).map(b=>b.outerHTML.slice(0,80));
return {largo:document.documentElement.scrollWidth>W+1,fuori:[...new Set(out)].slice(0,5),senzaNome:senza.slice(0,5)}})()"""
SCHERMATE=[("Notizie","vaiTab('novita')"),("Altro","vaiTab('altro')"),("Cerca","vaiTab('archivio')"),
 ("Studio Tutte","vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-tutte]').click()"),
 ("Accoglienza","document.querySelector('[data-ass-acc]').click()"),("Rubrica","document.querySelector('[data-ass-rub]').click()"),("Scheda cliente","document.querySelector('[data-ass-cli=c1]').click()"),
 ("Calcolatori","document.querySelector('[data-ass-calc]').click()"),("Compensi","document.querySelector('[data-ass-inc]').click()"),("Agenda","document.querySelector('[data-ass-age]').click()"),
 ("Geometra","document.querySelector('[data-ass-prat]').click();document.querySelector('[data-ass-fig=geometra]').click()"),("Pratica chat","document.querySelector('[data-ass-apri]').click()"),
 ("Compiti","document.querySelector('[data-ptab=compiti]').click()"),("Modelli","document.querySelector('[data-ptab=modelli]').click()"),("Modello CILA","document.querySelector('[data-ass-mod=cila]').click()"),
 ("Doc","document.querySelector('[data-ass-modx]')?.click();document.querySelector('[data-ptab=doc]').click()"),("Attrezzi","document.querySelector('[data-ptab=attrezzi]').click()"),("Dati","document.querySelector('[data-ptab=dati]').click()"),
 ("Uscita","window.indietroApp&&0;vaiTab('novita');window.scrollTo(0,0);window.indietroApp()")]
tot=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for tema in ("light","dark"):
        ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",color_scheme=tema); ctx.add_init_script(INIT)
        pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
        for nome,js in SCHERMATE:
            try: pg.evaluate(js)
            except Exception as e: print(tema,nome,"NAVIGAZIONE:",str(e).split("\n")[0][:120]); tot+=1; continue
            pg.wait_for_timeout(250); r=pg.evaluate(CHECK)
            if r["largo"] or r["fuori"] or r["senzaNome"]: print(tema,nome,r); tot+=1
            if tema=="dark" and nome in ("Attrezzi","Scheda cliente","Uscita"): pg.screenshot(path=f"/tmp/g_{nome.replace(' ','_')}.png")
        if errs: print(tema,"errori JS:",errs[:3]); tot+=1
        ctx.close()
    b.close()
print("problemi:",tot)
