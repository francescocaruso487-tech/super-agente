# v287: «passo successivo» dopo l'approvazione. Porta 8916.
import json, sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: KO.append(m)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('bib_auto','false');localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'CILA via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8916/"); pg.wait_for_timeout(1500)
    ev = pg.evaluate
    ev("Approvazioni.proponi({da:'Incarichi',titolo:'Salva A',tipo:'fatto',dati:{testo:'Incarico A'},dopo:{titolo:'Da fare per primo: chiamare il Comune',tipo:'compito',dati:{testo:'Chiamare il Comune'}}})")
    ev("Approvazioni.proponi({da:'Incarichi',titolo:'Salva B',tipo:'fatto',dati:{testo:'Incarico B'},dopo:{titolo:'Da fare per primo: non deve nascere',tipo:'compito',dati:{testo:'No'}}})")
    L = ev("Approvazioni._lista().p.map(x=>x.titolo)")
    ok(L == ["Salva A", "Salva B"], f"all'inizio ci sono solo le due proposte principali ({L})")
    ev("(async()=>{const o=Approvazioni._lista();const a=o.p.find(x=>x.titolo==='Salva B');await Approvazioni.decidi(a.id,false)})()"); pg.wait_for_timeout(300)
    L = ev("Approvazioni._lista().p.map(x=>x.titolo)")
    ok(not any("non deve nascere" in t for t in L), "rifiutata: il passo dopo NON nasce")
    ev("(async()=>{const o=Approvazioni._lista();const a=o.p.find(x=>x.titolo==='Salva A');await Approvazioni.decidi(a.id,true,'p1')})()"); pg.wait_for_timeout(500)
    P = ev("Approvazioni._lista().p")
    n = [x for x in P if "chiamare il Comune" in x["titolo"]]
    ok(len(n) == 1 and n[0]["tipo"] == "compito" and n[0]["dati"].get("pid") == "p1", f"approvata: nasce il passo dopo, nella stessa pratica ({[x['titolo'] for x in P]})")
    ev("(async()=>{const a=Approvazioni._lista().p.find(x=>x.titolo.includes('chiamare il Comune'));await Approvazioni.decidi(a.id,true,'p1')})()"); pg.wait_for_timeout(500)
    c = ev("JSON.parse(localStorage.ass_pratiche)[0].compiti.map(x=>x.t)")
    ok(any("Chiamare il Comune" in t for t in c), f"approvato anche il passo dopo: il compito è nella pratica ({c})")
    ok(not errs, f"nessun errore JS {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else f"KO: {KO}"); sys.exit(1 if KO else 0)
