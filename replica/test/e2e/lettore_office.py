# v400: Biblioteca legge Word, PowerPoint, Excel, OpenDocument, RTF ed EPUB + scheda automatica. Server: cd docs && python3 -m http.server 8988
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
JS = """async()=>{
  const z=async(files,nome)=>new File([await Backup.creaZip(files.map(([n,t])=>({nome:n,testo:t})))],nome);
  const W='<w:document><w:body><w:p><w:r><w:t>Relazione tecnica del Comune di Caserta del 12 marzo 2024</w:t></w:r></w:p><w:p><w:r><w:t>Il solaio è conforme.</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Voce</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Importo</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>';
  const D=await z([['word/document.xml',W]],'rel.docx');
  const Pp=await z([['ppt/slides/slide2.xml','<p:sld><a:p><a:t>Seconda</a:t></a:p></p:sld>'],['ppt/slides/slide1.xml','<p:sld><a:p><a:t>Prima diapositiva</a:t></a:p></p:sld>']],'pres.pptx');
  const O=await z([['content.xml','<office:text><text:h>Titolo ODT</text:h><text:p>Corpo del testo</text:p></office:text>']],'a.odt');
  const E=await z([['OEBPS/c2.xhtml','<html><body><p>Capitolo due</p></body></html>'],['OEBPS/c1.xhtml','<html><body><p>Capitolo uno</p></body></html>']],'l.epub');
  const R=new File(['{\\\\rtf1\\\\ansi{\\\\fonttbl{\\\\f0 Arial;}}\\\\f0 Parere favorevole\\\\par Perch\\\\\\'e8 conforme.}'],'p.rtf');
  await new Promise(r=>{const s=document.createElement('script');s.src='vendor/xlsx-0.20.3/xlsx.full.min.js';s.onload=r;document.head.appendChild(s)});
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Voce','Importo'],['Demolizione',1200],['Muratura',3400],['Intonaco',800],['Pavimenti',2100]]),'Computo');
  const X=new File([XLSX.write(wb,{type:'array',bookType:'xlsx'})],'computo.xlsx');
  const out={};for(const f of [D,Pp,O,E,R,X]){out[f.name]=await LettoreOffice.leggi(f)}
  return out}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8988/index.html"); pg.wait_for_timeout(2000)
    o = pg.evaluate(JS)
    ok("Il solaio è conforme" in o["rel.docx"][0] and "Voce | Importo" in o["rel.docx"][0], "Word: paragrafi e tabella letti: %s" % o["rel.docx"][0][:80].replace("\n", "/"))
    ok(o["pres.pptx"] == ["Prima diapositiva", "Seconda"], "PowerPoint: una pagina per diapositiva, in ordine: %s" % o["pres.pptx"])
    ok("Corpo del testo" in o["a.odt"][0], "OpenDocument letto")
    ok(o["l.epub"][0].index("uno") < o["l.epub"][0].index("due"), "EPUB: capitoli in ordine")
    ok("Parere favorevole" in o["p.rtf"][0] and "Perchè conforme" in o["p.rtf"][0] and "fonttbl" not in o["p.rtf"][0] and "Arial" not in o["p.rtf"][0], "RTF: testo e accenti, senza comandi: %s" % o["p.rtf"])
    ok("Demolizione | 1200" in o["computo.xlsx"][0], "Excel: righe lette con le colonne separate")
    s = pg.evaluate("LettoreOffice.scheda('Comune di Caserta\\nAutorizzazione paesaggistica n. 45\\nCaserta, 12 marzo 2024\\ntesto','x.pdf')")
    ok(s["ente"] == "Comune di Caserta" and s["data"] == "2024-03-12" and "Autorizzazione" in s["titolo"], "scheda automatica: %s" % s)
    ok(pg.evaluate("LettoreOffice.scheda('Prot. 1/2025 del 05/01/2025','')['data']") == "2025-01-05", "data scritta con le barre")
    # dentro la Biblioteca: si carica e si cerca
    ok(pg.evaluate("""async()=>{const t='Relazione sul solaio del magazzino. '.repeat(8)+' Il solaio in latero-cemento regge i carichi previsti.';
      const W='<w:document><w:body><w:p><w:r><w:t>'+t+'</w:t></w:r></w:p></w:body></w:document>';
      const f=new File([await Backup.creaZip([{nome:"word/document.xml",testo:W}])],'solaio.docx');
      const d=await BIBLIO.aggiungi(f,false,{}); const r=await BIBLIO.cerca('latero-cemento carichi',{n:3,riservati:true}); return !!d&&r.length>0&&r[0].nome==='solaio'}"""), "Word caricato in Biblioteca e ritrovato con la ricerca")
    ok(pg.evaluate("""async()=>{const W='<w:document><w:body><w:p><w:r><w:t>Testo del solaio da vedere</w:t></w:r></w:p></w:body></w:document>';
      const b=await Backup.creaZip([{nome:"word/document.xml",testo:W}]); const ok=await LettoreOffice.mostra(b,'vedi.docx'); await new Promise(r=>setTimeout(r,600));
      return ok&&document.querySelector('#lo-ov [data-lo-c]').innerText.includes('Testo del solaio da vedere')}"""), "«Apri» su un Word mostra il testo invece dell'errore")
    ok(pg.evaluate("""async()=>{await new Promise(r=>{const s=document.createElement('script');s.src='vendor/xlsx-0.20.3/xlsx.full.min.js';s.onload=r;document.head.appendChild(s)});
      const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Voce','Importo'],['Demolizione',1200]]),'Computo');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Altro'],['Secondo foglio']]),'Note');
      const ok=await LettoreOffice.mostra(new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})]),'c.xlsx'); await new Promise(r=>setTimeout(r,700));
      const o=document.querySelector('#lo-ov'); const t1=o.querySelectorAll('table td').length; o.querySelector('[data-lo-f="1"]').click();
      return ok&&t1===4&&o.querySelectorAll('[data-lo-f]').length===2&&o.querySelector('table').innerText.includes('Secondo foglio')}"""), "Excel: tabella vera con un tasto per foglio")
    ok(pg.evaluate("""async()=>{const W='<w:document xmlns:w="x"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Titolo uno</w:t></w:r></w:p><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>grassetto</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Cella A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Cella B</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>';
      const ok=await LettoreOffice.mostra(await Backup.creaZip([{nome:"word/document.xml",testo:W}]),'w.docx'); await new Promise(r=>setTimeout(r,600)); const o=document.querySelector('#lo-ov .lo-w');
      return ok&&!!o.querySelector('h2')&&!!o.querySelector('b')&&o.querySelectorAll('table td').length===2}"""), "Word: titolo, grassetto e tabella come nell'originale")
    pg.evaluate("window.vaiTab('altro')"); pg.evaluate("BIBLIO.apri()"); pg.wait_for_timeout(1000); pg.locator("[data-bib-apri]").first.click(); pg.wait_for_timeout(1200)
    ok(pg.locator("#lo-ov").count() == 1 and pg.locator(".vis-o").count() == 0, "dal tasto «Apri» della Biblioteca si apre il lettore (non il visore con l'errore)")
    ok(pg.evaluate("document.querySelector('#bib-file')===null || document.querySelector('#bib-file').accept.includes('.docx')"), "il selettore dei file accetta Word")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if KO else 0)
