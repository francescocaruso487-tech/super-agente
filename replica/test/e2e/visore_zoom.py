# v223: 👁 visore a tutto schermo per foto e PDF del Faldone, zoom con due dita / doppio tocco / ＋−, Indietro chiude (porta 8799)
import os
from playwright.sync_api import sync_playwright
IMG=os.path.abspath(os.path.join(os.path.dirname(__file__),"img"))
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[],imm:{}}]));}"
def pizzico(cdp, x, y, d0=40, d1=200, passi=14):
    pt=lambda d:[{"x":x-d/2,"y":y,"id":1},{"x":x+d/2,"y":y,"id":2}]
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":pt(d0)})
    for i in range(1,passi+1): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":pt(d0+(d1-d0)*i/passi)})
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
def tap(cdp,x,y):
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":1}]}); cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
ok=True
def check(c,t):
    global ok; ok&=bool(c); print(("✓ " if c else "✗ ")+t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); ev=pg.evaluate
    pg.goto("http://localhost:8799/"); pg.wait_for_timeout(1500); cdp=ctx.new_cdp_session(pg)
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(400)
    ev("document.querySelector('[data-ptab=doc]').click()"); pg.wait_for_timeout(400)
    pg.set_input_files("#ass-file",[os.path.join(IMG,"visura.pdf"),os.path.join(IMG,"foto_gps.jpg")]); pg.wait_for_timeout(1500)
    n=ev("document.querySelectorAll('[data-vis-doc]').length"); check(n==2, f"👁 Apri accanto al PDF e alla foto ({n})")
    # PDF
    ev("[...document.querySelectorAll('[data-vis-doc]')].find(b=>/pdf/i.test(b.closest('.ass-doc').innerText)).click()")
    pg.wait_for_function("Visore.stato() && Visore.stato().pagine>0", timeout=30000); pg.wait_for_timeout(500)
    st=ev("Visore.stato()"); check(st["pdf"] and st["pagine"]>=1, f"PDF aperto nel visore: {st['pagine']} pagine")
    r=ev("(()=>{const r=document.querySelector('.vis-c').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/3]})()")
    pizzico(cdp,r[0],r[1]); pg.wait_for_timeout(900)
    s1=ev("Visore.stato().s"); check(s1>2, f"due dita ingrandiscono il PDF (×{s1:.1f})"); check(ev("visualViewport.scale")==1, "l'app sotto resta ferma (scala 1)")
    pg.wait_for_timeout(1500); w=ev("+document.querySelector('.vis-in img').dataset.w"); check(w>1500, f"la pagina ingrandita viene ridisegnata nitida ({w} px)")
    pg.screenshot(path="/tmp/visore_pdf.png")
    tap(cdp,r[0],r[1]); pg.wait_for_timeout(120); tap(cdp,r[0],r[1]); pg.wait_for_timeout(400)
    check(ev("Visore.stato().s")==1, "doppio tocco: torna intero")
    ev("document.querySelector('[data-vis=piu]').click()"); check(ev("Visore.stato().s")>1.5, "tasto ＋ ingrandisce")
    ev("history.back()"); pg.wait_for_timeout(600)
    check(not ev("Visore.aperto") and not ev("!!document.querySelector('.vis-o')"), "Indietro chiude il visore")
    check(ev("!!document.querySelector('[data-ptab=doc]')"), "e si resta nella pratica")
    # foto
    ev("[...document.querySelectorAll('[data-vis-doc]')].find(b=>/jpg/i.test(b.closest('.ass-doc').innerText)).click()"); pg.wait_for_timeout(1200)
    st=ev("Visore.stato()"); check(st and not st["pdf"] and ev("document.querySelector('.vis-in img').naturalWidth")>0, "foto aperta nel visore")
    pizzico(cdp,206,450); pg.wait_for_timeout(500); check(ev("Visore.stato().s")>2, "due dita ingrandiscono la foto")
    pg.screenshot(path="/tmp/visore_foto.png")
    ev("document.querySelector('[data-vis=x]').click()"); pg.wait_for_timeout(300)
    check(ev("document.body.style.overflow")=="", "chiuso: la pagina torna a scorrere")
    # foto di una notizia / sentinella: tocco → visore
    ev("(()=>{const a=document.createElement('a');a.className='sen-foto';a.href='#x';a.innerHTML='<img src=\"icons/icon-192.png\" alt=\"Prova\">';document.body.appendChild(a)})()")
    ev("document.querySelector('.sen-foto img').click()"); pg.wait_for_timeout(500)
    check(ev("Visore.aperto") and "#x" not in ev("location.href"), "tocco su una foto dell'app apre il visore")
    ev("Visore.chiudi()")
    # PDF lungo (40 pagine): si preparano solo le pagine vicine, il trascinamento scorre e continua da solo
    ev("""async()=>{const s=document.createElement('script');s.src='vendor/pdflib/pdf-lib.min.js';document.head.appendChild(s);await new Promise(r=>s.onload=r)}""")
    ev("""async()=>{const d=await PDFLib.PDFDocument.create();const f=await d.embedFont(PDFLib.StandardFonts.Helvetica);for(let i=1;i<=40;i++){const q=d.addPage([595,842]);q.drawText('Pagina '+i,{x:50,y:700,size:60,font:f})}window._b=new Blob([await d.save()],{type:'application/pdf'})}""")
    ev("Visore.apri(_b,'lungo.pdf')"); pg.wait_for_timeout(3500)
    pronte=lambda: ev("[...document.querySelectorAll('.vis-in img')].filter(i=>i._u).map(i=>+i.dataset.n)")
    a=pronte(); check(ev("document.querySelectorAll('.vis-in img').length")==40 and 0<len(a)<=6, f"PDF lungo: 40 pagine, pronte solo quelle vicine {a}")
    for k in range(6):
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":200,"y":800,"id":1}]})
        for i in range(1,11): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":200,"y":800-70*i,"id":1}]})
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]}); pg.wait_for_timeout(300)
    pg.wait_for_timeout(2500); z=pronte(); check(min(z)>4 and len(z)<=8, f"scorrendo si preparano le pagine più avanti e si liberano le prime {z}")
    ev("Visore.chiudi()")
    check(not errs, f"nessun errore {errs}")
    print("TUTTO OK" if ok else "QUALCOSA NON VA"); b.close()
