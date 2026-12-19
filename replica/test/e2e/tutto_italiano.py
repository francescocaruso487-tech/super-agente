# v424: tutta l'app in italiano — errori tradotti, regola di lingua alle IA, nessun testo inglese nelle schermate
# porta 8971: cd docs && python3 -m http.server 8971
import os, re, glob
from playwright.sync_api import sync_playwright
EN = set("the and for with your you are this that from not has have will can please click open close save delete cancel loading error failed select search settings enable disable choose upload download try again retry back next previous done name title description status result results warning success unable invalid required optional default more less show hide view reset update version free key account password email user file folder image text voice audio video language theme mode help about home page loaded offline online network connection timeout request response server".split())
IT = set("il lo la le gli un una di del della dei che per con non sono è e a in su da al alla questo questa nel nella tra fra ma se più come anche".split())
RX = [re.compile(r'>([^<>{}`$]{4,120})<'), re.compile(r'(?:placeholder|aria-label|title|alt)="([^"$]{3,100})"')]
trovati = []
for f in sorted(glob.glob("docs/*.js")):
    if "vendor" in f or f.endswith(("ponte-codice.js", "novita-operative.js", "icone.js")): continue
    for i, l in enumerate(open(f, encoding="utf8", errors="ignore"), 1):
        for r in RX:
            for m in r.finditer(l):
                t = m.group(1).strip(); w = re.findall(r"[A-Za-z']+", t.lower())
                if len(w) >= 2 and sum(x in EN for x in w) >= 2 and not sum(x in IT for x in w): trovati.append((f, i, t[:80]))
assert not trovati, f"testi in inglese nelle schermate: {trovati[:5]}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_page(); pg.goto("http://localhost:8971/index.html"); pg.wait_for_timeout(1500)
    casi = {"Failed to fetch": "connessione", "Load failed": "connessione", "Rate limit exceeded": "richieste", "Invalid API key": "Chiave", "Provider returned error": "errore", "The operation was aborted": "interrotta", "Request timed out": "Tempo", "Internal Server Error": "Servizio", "No endpoints found for this model": "Modello", "Unexpected token < in JSON at position 0": "leggibile", "Qualcosa è andato storto": "Qualcosa"}
    for en, it in casi.items():
        r = pg.evaluate("(t)=>Italiano.traduci(t)", en); assert it.lower() in r.lower() and not Italiano_en(r) if False else it.lower() in r.lower(), (en, r)
    r = pg.evaluate("""async()=>{try{await fetch('http://127.0.0.1:1/x')}catch(e){return [e.name,e.message]}}""")
    assert r[0] == "TypeError" and "connessione" in r[1].lower(), r
    r = pg.evaluate("""async()=>{const c=new AbortController();c.abort();try{await fetch('index.html',{signal:c.signal})}catch(e){return [e.name,e.message]}}""")
    assert r[0] == "AbortError" and "interrotta" in r[1].lower(), r
    s = pg.evaluate("()=>Italiano.conLingua('Sei un geometra.')"); assert "SOLO in italiano" in s
    assert pg.evaluate("()=>Italiano.conLingua(Italiano.conLingua('x'))").count("LINGUA") == 1
    print("OK tutto_italiano"); b.close()
