# Sonda una tantum (8/12, ok di Francesco): come il portale del prezzario della Regione Campania offre i file da scaricare.
# Legge SOLO pagine pubbliche, come un browser normale, poche richieste lente; se il sito blocca (403/428) si ferma e lo dice
# (regola: mai aggirare i blocchi). Il risultato va nel registro del workflow, per decidere l'aggiornamento automatico.
import re, sys, time, urllib.parse, requests

BASE = "https://prezzario.regione.campania.it/"
S = requests.Session(); S.headers["User-Agent"] = "Mozilla/5.0 (compatible; SuperAgente-sonda/1.0; app personale di un tecnico)"
visti = set()

def prendi(u, tipo="pagina"):
    if u in visti: return None
    visti.add(u); time.sleep(1.5)
    try: r = S.get(u, timeout=30)
    except Exception as e: print(f"  {tipo}: {u} → errore {e}"); return None
    print(f"  {tipo}: {u} → {r.status_code} {r.headers.get('content-type','')} {len(r.content)} byte")
    if r.status_code in (403, 428, 429): print("  BLOCCATO: il sito non vuole robot, mi fermo qui."); sys.exit(0)
    return r

print("== Pagina principale")
r = prendi(BASE)
if not r or r.status_code != 200: sys.exit(0)
h = r.text
print("Titolo:", (re.search(r"<title>(.*?)</title>", h, re.S | re.I) or [None, "?"])[1].strip())
script = [urllib.parse.urljoin(BASE, s) for s in re.findall(r'<script[^>]+src="([^"]+)"', h)]
link = [urllib.parse.urljoin(BASE, s) for s in re.findall(r'href="([^"#]+)"', h)]
print("Script:", script[:15]); print("Link:", sorted(set(link))[:60])
interessanti = set(l for l in link if re.search(r"xls|csv|xml|pdf|ods|zip|download|scarica|export|elenco|prezzari|anno", l, re.I))
print("== File nelle pagine:", sorted(interessanti))
print("== Indirizzi dentro i programmi della pagina")
api = set()
for s in script[:12]:
    if urllib.parse.urlparse(s).netloc != urllib.parse.urlparse(BASE).netloc: continue
    rs = prendi(s, "programma")
    if not rs or rs.status_code != 200: continue
    for m in re.findall(r'["\'`](/?(?:api|rest|services?|download|export|file|prezzari?|odata)[A-Za-z0-9_\-/.{}$]*)["\'`]', rs.text, re.I): api.add(m)
    for m in re.findall(r'https?://[A-Za-z0-9.\-]+(?::\d+)?/[A-Za-z0-9_\-/.]*', rs.text):
        if "w3.org" not in m and "github" not in m: api.add(m)
print(sorted(api)[:150])
print("== Dove il programma usa gli indirizzi del prezzario (pezzi di testo)")
if "rs" in dir() and rs is not None:
    T = rs.text
    for kw in ["apillppv2", "apiUrl", "baseUrl", "apiBase", "environment", "export-type", "download-document", "xlsx", "csv", "xml"]:
        for m in list(re.finditer(re.escape(kw), T))[:6]:
            print(f"  [{kw}] ...{T[max(0, m.start() - 250):m.end() + 250]}...".replace("\n", " "))
print("== Prove su indirizzi tipici (solo lettura)")
for p in ["robots.txt", "api", "api/prezzari", "api/v1/prezzari", "swagger", "openapi.json", "sitemap.xml"]:
    r2 = prendi(urllib.parse.urljoin(BASE, p), "prova")
    if r2 is not None and r2.status_code == 200 and len(r2.content) < 200000: print("   ", r2.text[:800].replace("\n", " "))
for l in sorted(interessanti)[:10]:
    prendi(l, "file")
print("FINE")
