# v441: PDF impaginati con PDFKit (pdf-doc.js): documento da blocchi, computo e preventivo. Server: cd docs && python3 -m http.server 8885
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');"
        "localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],titolo:'Rossi – Bagno',note:'',stato:'aperta',prio:1,creata:1,agg:1,n:0,ult:'',moduli:{computo:{voci:[{cap:'Demolizioni',descr:'Demolizione pavimento è più',um:'m²',l:'3',b:'2',pu:'25'},{cap:'Impianti',descr:'Punto luce',um:'cad',q:'4',pu:'60'}],iva:'10',sicT:'%',sicV:'2'}}}]));"
        "localStorage.setItem('ass_listino',JSON.stringify([{v:'Posa pavimento',u:'mq',p:45}]));}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8885/"); pg.wait_for_timeout(1800)
    info = pg.evaluate("""async()=>{const B=[{titolo:'Relazione 🏠 di prova'},{h:'Premessa'},{p:'Testo con accenti àèìòù, euro € 1.234,50 e **grassetto**.\\n- punto uno\\n- punto due'}];
      B.push({tab:[['Voce','Importo'],['Demolizioni','1.000,00'],['Impianti','240,00']]});for(let i=0;i<70;i++)B.push({p:'Riga numero '+i+' del documento lungo per andare a capo di pagina.'});
      const bl=await PdfDoc.crea(B,{titolo:'Prova'});const t=new TextDecoder('latin1').decode(new Uint8Array(await bl.arrayBuffer()));return {n:bl.size,testa:t.slice(0,5),pagine:(t.match(/\\/Type \\/Page\\b/g)||[]).length}}""")
    ok(info["testa"] == "%PDF-" and info["n"] > 3000, f"nasce un PDF vero: {info}")
    ok(info["pagine"] >= 2, f"il documento lungo va su più pagine ({info['pagine']})")
    sv = pg.evaluate("""async()=>{const bl=await PdfDoc.crea([{titolo:'Schema'},{svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="200" height="100"><rect x="10" y="10" width="180" height="80" fill="none" stroke="#000" stroke-width="2"/><text x="20" y="50" font-size="14">Cucina 4,2 x 3,1</text></svg>'}]);const u=new Uint8Array(await bl.arrayBuffer());return {n:bl.size,testa:String.fromCharCode(...u.slice(0,5))}}""")
    ok(sv["testa"] == "%PDF-" and sv["n"] > 1500, f"disegno vettoriale nel PDF: {sv}")
    pg.evaluate("window.vaiTab('studio'); window.apriPraticaStudio('p1','modelli')"); pg.wait_for_timeout(600)
    pg.evaluate("document.querySelector('[data-ass-mod=\"computo\"]').click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-cexp=\"pdf\"]').click()"); pg.wait_for_function("window.__ultimoPdf", timeout=15000)
    ok(pg.evaluate("window.__ultimoPdf.size") > 2000, "il computo si scarica in PDF")
    pg.evaluate("window.__ultimoPdf=null; window.Registri && Registri.apri && Registri.apri()")
    ok(not errs, f"nessun errore: {errs[:2]}")
    b.close()
print("KO:", KO); sys.exit(1 if KO else 0)
