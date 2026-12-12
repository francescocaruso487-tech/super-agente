# v271: storico degli esami, esame settimanale automatico, peso nel giro. Server: cd docs && python3 -m http.server 8910
import json
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8910/"); pg.wait_for_timeout(1800); ev=pg.evaluate
    ok(ev("EsamiIA.dovuto()")==True,"anche senza chiavi le IA libere contano: dovuto la prima volta")
    ev("localStorage.setItem('ass_gkey','\"gsk_prova\"')"); pg.reload(); pg.wait_for_timeout(1500)
    ok(ev("EsamiIA.dovuto()")==True,"con una chiave e mai fatto: dovuto")
    ev("localStorage.setItem('ass_esame_ultimo',String(Date.now()-2*864e5))"); ok(ev("EsamiIA.dovuto()")==False,"fatto 2 giorni fa: non dovuto")
    ev("localStorage.setItem('ass_esame_ultimo',String(Date.now()-8*864e5))"); ok(ev("EsamiIA.dovuto()")==True,"fatto 8 giorni fa: dovuto")
    ev("localStorage.setItem('ass_esame_auto','false')"); ok(ev("EsamiIA.dovuto()")==False,"interruttore spento: mai")
    ev("localStorage.setItem('ass_esame_auto','true');localStorage.setItem('ass_riservato','true')"); ok(ev("EsamiIA.dovuto()")==False,"modalità riservata: mai")
    ev("localStorage.removeItem('ass_riservato')")
    # storico e andamento
    ev("EsamiIA.registra({groq:{ok:3,tot:6,ms:900},cohere:{ok:5,tot:6,ms:1200}})")
    ev("EsamiIA.registra({groq:{ok:5,tot:6,ms:800},cohere:{ok:4,tot:6,ms:1000,err:''}})")
    ok(len(ev("EsamiIA.storia()"))==2,"due esami nello storico")
    ok(ev("EsamiIA.andamento('groq')").strip()=="▲" and ev("EsamiIA.andamento('cohere')").strip()=="▼","▲ chi migliora, ▼ chi peggiora")
    for i in range(14): ev("EsamiIA.registra({groq:{ok:1,tot:6,ms:1}})")
    ok(len(ev("EsamiIA.storia()"))==12,"storico limitato a 12")
    # peso nel giro
    ev("localStorage.setItem('ass_esami',JSON.stringify({groq:{ok:6,tot:6,ms:500,err:'',d:Date.now()},cohere:{ok:1,tot:6,ms:500,err:'',d:Date.now()},zai:{ok:6,tot:6,ms:500,err:'',d:Date.now()-20*864e5}}))")
    g,c,z,n=ev("[EsamiIA.punteggio('groq'),EsamiIA.punteggio('cohere'),EsamiIA.punteggio('zai'),EsamiIA.punteggio('mai_visto')]")
    ok(g>c,f"chi ha preso 6/6 sta sopra chi ha preso 1/6 ({g:.2f} > {c:.2f})")
    ok(abs(z-n)<1e-9,"un esame vecchio di 20 giorni non conta")
    ok(g-c<0.35,"il peso dell'esame resta piccolo")
    ok(ev("(()=>{localStorage.setItem('ass_esame_auto','true');return 1})()")==1,"")
    # v281: bravura per mestiere e compito leggero
    ev("localStorage.setItem('ass_esami',JSON.stringify({groq:{ok:5,tot:6,ms:300,err:'',d:Date.now(),s:{fisco:1,sicurezza:0}},cohere:{ok:5,tot:6,ms:9000,err:'',d:Date.now(),s:{fisco:0,sicurezza:1}}}))")
    ok(ev("EsamiIA.settoreDi('commercialista')")=="fisco" and ev("EsamiIA.settoreDi('sicurezza')")=="sicurezza" and ev("EsamiIA.settoreDi('geometra')")=="","figura → mestiere (il geometra resta sull'esame base)")
    gf,cf=ev("[EsamiIA.punteggioPer('groq',{}, 'fisco'),EsamiIA.punteggioPer('cohere',{}, 'fisco')]")
    gs,cs=ev("[EsamiIA.punteggioPer('groq',{}, 'sicurezza'),EsamiIA.punteggioPer('cohere',{}, 'sicurezza')]")
    ok(gf>cf and cs>gs,f"in fisco sale chi ha risposto giusto, in sicurezza l'altra ({gf:.2f}>{cf:.2f}, {cs:.2f}>{gs:.2f})")
    g0,g1=ev("[EsamiIA.punteggioPer('cohere',{}, ''),EsamiIA.punteggioPer('cohere',{leggero:true}, '')]"); ok(g1<g0,"compito leggero: la IA lenta perde un po'")
    ok(abs(ev("EsamiIA.punteggioPer('groq',{}, 'edilizia')")-ev("EsamiIA.punteggio('groq')"))<1e-9,"mestiere senza domanda: nessun cambiamento")
    ok(ev("EsamiIA.ESAME_M.length")==5,"cinque mestieri nell'esame")
    ok(not errs,f"nessun errore di pagina {errs[:2]}")
    b.close()
print("TUTTO OK" if not KO else "KO: "+str(KO)); raise SystemExit(1 if KO else 0)
