# v255: Testo in tabella per Excel. Server: cd docs && python3 -m http.server 8897
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
SPAZI="Voce    Quantità    Prezzo\nScavo    120    8,50\nCalcestruzzo    35    1.250,00\nFerro    900    1,10"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8897/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    r=ev("(t)=>Tabelle.leggi(t,'auto')",SPAZI); ok(r["sep"]=="spazi" and len(r["rows"])==4 and len(r["rows"][0])==3,"colonne a spazi multipli riconosciute")
    r2=ev("()=>Tabelle.leggi('Voce;Q;P\\nA;3;1.250,00\\nB;2;10,5','auto')"); ok(r2["sep"]=="pv","punto e virgola riconosciuto")
    r3=ev("()=>Tabelle.leggi('A | 1 | x\\nB | 2 | y','auto')"); ok(r3["sep"]=="barra","barra riconosciuta")
    ok(ev("Tabelle.num('1.250,00')")==1250 and ev("Tabelle.num('8,50')")==8.5 and ev("Tabelle.num('abc')") is None,"numeri all'italiana")
    T=ev("(t)=>Tabelle.totali(Tabelle.leggi(t,'auto').rows)",SPAZI); ok(T[0] is None and T[1]==1055 and abs(T[2]-1259.6)<0.01,f"totali colonne {T}")
    ev("document.querySelector('[data-tabelle]').click()"); pg.wait_for_timeout(400)
    pg.fill("#tab-t",SPAZI); pg.wait_for_timeout(200)
    ok("1259,6" in ev("document.querySelector('#tab-anteprima').innerText") or "1.259,6" in ev("document.querySelector('#tab-anteprima').innerText"),"anteprima con i totali")
    with pg.expect_download() as d: ev("document.querySelector('[data-tab-csv]').click()")
    t=open(d.value.path(),encoding="utf-8-sig").read()
    ok(t.startswith("Voce;Quantità;Prezzo") and "Calcestruzzo;35;1.250,00" in t,"csv con «;» e numeri italiani")
    ok(open(d.value.path(),"rb").read()[:3]==b"\xef\xbb\xbf","il file ha il BOM per Excel")
    with pg.expect_download() as d3: ev("document.querySelector('[data-tab-xlsx]').click()")
    import zipfile; z=zipfile.ZipFile(d3.value.path()); sh=z.read("xl/worksheets/sheet1.xml").decode()
    ok("<v>1250</v>" in sh and "<v>8.5</v>" in sh,"xlsx vero con i numeri come numeri")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
