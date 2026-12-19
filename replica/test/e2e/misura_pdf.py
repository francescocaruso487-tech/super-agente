# v429: Misura sul PDF — scala, lunghezza, area, conteggio, salvataggio, togli/rimetti. Server: cd docs && python3 -m http.server 8980
import os, re, tempfile
from playwright.sync_api import sync_playwright
def pdf(pagine):
    og = []; add = lambda s: og.append(s)
    add("<< /Type /Catalog /Pages 2 0 R >>")
    add("<< /Type /Pages /Kids [" + " ".join(f"{3 + 2 * i} 0 R" for i in range(pagine)) + f"] /Count {pagine} >>")
    for i in range(pagine):
        add(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents {4 + 2 * i} 0 R /Resources << >> >>")
        c = "0.2 w 50 50 200 100 re S"
        add(f"<< /Length {len(c)} >>\nstream\n{c}\nendstream")
    out = b"%PDF-1.4\n"; off = []
    for i, o in enumerate(og, 1):
        off.append(len(out)); out += f"{i} 0 obj\n{o}\nendobj\n".encode()
    x = len(out); out += f"xref\n0 {len(og) + 1}\n0000000000 65535 f \n".encode() + b"".join(f"{o:010d} 00000 n \n".encode() for o in off)
    return out + f"trailer\n<< /Size {len(og) + 1} /Root 1 0 R >>\nstartxref\n{x}\n%%EOF\n".encode()
d = tempfile.mkdtemp(); f = os.path.join(d, "tavola.pdf"); open(f, "wb").write(pdf(2))
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block")
    c.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'Rossi – Bagno',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:0,ult:''}]));}")
    p = c.new_page(); err = []; p.on("pageerror", lambda e: err.append(str(e)))
    p.goto("http://localhost:8980/"); p.wait_for_timeout(1500)
    p.evaluate("window.__copiato=[]; Object.defineProperty(navigator,'clipboard',{value:{writeText:async(t)=>{window.__copiato.push(t)}},configurable:true}); localStorage.removeItem('mis_doc'); localStorage.removeItem('mis_tolte'); document.querySelector('[data-misura]').click()"); p.wait_for_timeout(500)
    p.set_input_files("#mis-file", f); p.wait_for_selector("#mis-cv", timeout=15000); p.wait_for_function("document.getElementById('mis-cv').width>500", timeout=15000)
    cw = p.evaluate("document.getElementById('mis-cv').width"); ch = p.evaluate("document.getElementById('mis-cv').height")
    def tocca(fx, fy_px):  # fx = frazione della larghezza; fy_px = distanza dall'alto in unità di larghezza
        r = p.eval_on_selector("#mis-sv", "e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}")
        p.mouse.click(r[0] + r[2] * fx, r[1] + r[3] * (fy_px * cw / ch))
    # senza strumento scelto non si misura
    tocca(.2, .1); assert p.evaluate("document.querySelectorAll('#mis-sv circle').length") == 0
    # scala: due punti a distanza nota (0,4 della larghezza = 4 m)
    p.click("[data-mis-s=scala]"); tocca(.1, .05); tocca(.5, .05); p.fill("#mis-reale", "4"); p.click("[data-mis-imposta]"); p.wait_for_timeout(200)
    assert "Scala impostata" in p.inner_text("#mis-top") and "mpp" in p.evaluate("localStorage.getItem('mis_doc')")
    # lunghezza 4 m
    p.click("[data-mis-s=len]"); tocca(.1, .1); tocca(.5, .1); p.click("[data-mis-fine]"); p.wait_for_timeout(200)
    # area quadrata 0,2 x 0,2 = 4 m²
    p.click("[data-mis-s=area]"); tocca(.1, .2); tocca(.3, .2); tocca(.3, .4); tocca(.1, .4); p.click("[data-mis-fine]"); p.wait_for_timeout(200)
    # conteggio 3
    p.click("[data-mis-s=conta]"); tocca(.6, .1); tocca(.7, .1); tocca(.8, .1); p.click("[data-mis-fine]"); p.wait_for_timeout(200)
    v = p.eval_on_selector_all("#mis-lista .rd-voto", "e=>e.map(x=>x.textContent)")
    num = lambda t: float(re.search(r"([\d.,]+)", t).group(1).replace(".", "").replace(",", ".")) if re.search(r"\d", t) else None
    assert len(v) == 3 and abs(num(v[0]) - 4) < 0.15 and abs(num(v[1]) - 4) < 0.25 and num(v[2]) == 3, v
    assert p.evaluate("(()=>{const c=document.getElementById('mis-cv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]<128)return true;return false})()"), "la tavola non resta disegnata dopo i tocchi"
    # il testo per il computo
    # pizzico con due dita: lo zoom cresce
    z0 = p.evaluate("document.getElementById('mis-w').style.width")
    p.evaluate("""()=>{const st=document.getElementById('mis-stage'),r=st.getBoundingClientRect(),mk=(x,y,i)=>new Touch({identifier:i,target:st,clientX:x,clientY:y}),cx=r.left+r.width/2,cy=r.top+50;
      const ev=(t,a)=>st.dispatchEvent(new TouchEvent(t,{touches:a,bubbles:true,cancelable:true}));
      ev('touchstart',[mk(cx-20,cy,1),mk(cx+20,cy,2)]);ev('touchmove',[mk(cx-60,cy,1),mk(cx+60,cy,2)]);ev('touchend',[])}""")
    z1 = p.evaluate("document.getElementById('mis-w').style.width"); assert float(z1.rstrip('%')) > float(z0.rstrip('%')), (z0, z1)
    # manda al computo della pratica
    p.select_option("#mis-pr", "p1"); p.click("[data-mis-manda]"); p.wait_for_timeout(300)
    vc = p.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0].moduli.computo.voci")
    assert len(vc) == 3 and vc[0]["cap"] == "Misure sul PDF" and any(x["um"] == "cad" and x["q"] == "3" for x in vc), vc
    p.click("[data-mis-copia]"); p.wait_for_timeout(200); t = p.evaluate("window.__copiato[0]"); assert "Descrizione; Pagina; Unità; Quantità" in t and "m²" in t and "pz; 3" in t, t
    # pagina 2: senza scala la misura chiede la scala
    p.click("[data-mis-pag='1']"); p.wait_for_timeout(800); assert "pagina 2 di 2" in p.inner_text("#mis-top")
    p.click("[data-mis-pag='-1']"); p.wait_for_timeout(800)
    # le misure restano salvate: chiudo, riapro lo stesso file
    p.click("[data-mis-x]"); p.evaluate("document.querySelector('[data-misura]').click()"); p.wait_for_timeout(300)
    p.set_input_files("#mis-file", f); p.wait_for_function("document.getElementById('mis-cv') && document.getElementById('mis-cv').width>500", timeout=15000); p.wait_for_timeout(300)
    assert p.locator("#mis-lista .mis-voce").count() == 3, "le misure non sono state ricordate"
    # togli con conferma → Tolti → rimetti
    p.click("[data-mis-togli='0']"); p.wait_for_selector(".pp-ov"); p.click("[data-pp=ok]"); p.wait_for_timeout(400)
    assert p.locator("#mis-lista .mis-voce").count() == 2
    assert p.evaluate("window.Nascosti.lista().some(x=>x.gruppo==='Misure sul PDF tolte')"), "non compare in Tolti"
    p.evaluate("window.MisuraPdf.tolte()[0].rimetti()"); p.wait_for_timeout(300); assert p.locator("#mis-lista .mis-voce").count() == 3
    assert p.evaluate("(()=>{const o=document.getElementById('mis-ov');return o.scrollWidth<=o.clientWidth+1})()"), "il foglio esce dallo schermo"
    assert not err, err
    print("OK misura_pdf"); b.close()
