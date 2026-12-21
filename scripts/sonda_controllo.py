"""Sonda una tantum (controllo del 21/12): prova da GitHub gli indirizzi delle pagine che non rispondono. Legge soltanto, non aggira nessun blocco."""
import concurrent.futures as cf, re, sys, time
from urllib.parse import urljoin, urlparse
import requests
from bs4 import BeautifulSoup
import sentinelle as S
UA = S.UA
ALBO = r"albo\s*pretorio|albo on.?line|\balbo\b"
C = ["caserta", "marcianise", "maddaloni", "santamariacapuavetere", "capua", "aversa", "casagiove", "recale", "sanmarcoevangelista", "castelmorrone", "sanprisco", "curti"]
P = []
for c in C:
    d = "comune.caserta.it" if c == "caserta" else f"comune.{c}.ce.it"
    for h in (f"https://www.{d}/", f"https://{d}/", f"http://www.{d}/"):
        P.append((h, ALBO + r"|bandi|trasparen"))
P += [("https://www.comune.santa-maria-capua-vetere.ce.it/", ALBO), ("https://www.comune.san-prisco.ce.it/", ALBO), ("https://www.comune.san-marco-evangelista.ce.it/", ALBO),
      ("https://www.provincia.caserta.it/", ALBO + "|bandi|trasparen"),
      ("https://burc.regione.campania.it/", "bollettin|burc"), ("http://burc.regione.campania.it/", "bollettin"), ("https://burc.regione.campania.it/eBurcWeb/publicContent/home/home.iface", "bollettin"),
      ("https://www.regione.campania.it/", r"bandi|burc|avvisi"), ("https://pgt.regione.campania.it/", "."), ("https://bandi.regione.campania.it/", "bandi"),
      ("https://www.gse.it/", "comunicat|news|rss"), ("https://www.incentivi.gov.it/it", "catalogo|incentiv"), ("https://www.incentivi.gov.it/it/open-data", "csv|json|dati"),
      ("https://www.vigilfuoco.it/", "norm|circolar"), ("https://www.vigilfuoco.it/rss.xml", "."), ("https://cslp.mit.gov.it/", "linee|avvis|norm"), ("https://www.mit.gov.it/consiglio-superiore-dei-lavori-pubblici", "consiglio"),
      ("https://dati.camera.it/", "sparql|scaric|dati"), ("https://dati.camera.it/en/", "sparql|download|data"), ("https://dati.camera.it/sparql", "."), ("https://data.camera.it", "sparql|dati"),
      ("https://dati.camera.it/sparql?query=ASK+%7B%3Fs+%3Fp+%3Fo%7D&format=application%2Fsparql-results%2Bjson", "."),
      ("https://www.camera.it/leg19/126", "pdl|proposta|atti"), ("https://www.camera.it/leg19/76", "votazion"), ("https://www.governo.it/it/i-ministri", "ministr"), ("https://www.governo.it/it/ministri-e-sottosegretari", "ministr")]
def prova(x):
    u, rx = x; t = time.time()
    try:
        r = requests.get(u, headers=UA, timeout=25)
    except Exception as e:
        return u, f"ERR {type(e).__name__} {S.err_it(e)} {time.time()-t:.0f}s", []
    so = BeautifulSoup(r.text[:1500000], "lxml"); L = []
    for a in so.find_all("a", href=True):
        tx = " ".join(a.get_text(" ", strip=True).split())[:70]
        if re.search(rx, tx + " " + a["href"].replace("-", " "), re.I): L.append((tx, urljoin(r.url, a["href"])[:170]))
    ti = so.title.get_text(strip=True)[:70] if so.title else ""
    return u, f"{r.status_code} {len(r.text)} «{ti}» {r.url if r.url != u else ''} {time.time()-t:.0f}s sfida={bool(S.SFIDA.search(r.text[:20000]))} corpo={' '.join(so.get_text(' ').split())[:160] if r.status_code != 200 or len(L) < 1 else ''}", list(dict.fromkeys(L))[:14]
def segui(L):
    # apre i link «albo» trovati per vedere se si leggono davvero
    return [(u, m) for u, m, _ in ex.map(prova, [(u, "a^") for u in L])]
ex = cf.ThreadPoolExecutor(24)
R = list(ex.map(prova, P)); albi = []
for u, m, L in R:
    print("##", u, "->", m)
    for tx, h in L: print("     ", tx, "|", h)
    albi += [h for tx, h in L if re.search(ALBO, tx + " " + h.replace("-", " "), re.I)]
print("\n==== ALBI")
for u, m in segui(list(dict.fromkeys(albi))[:45]): print("->", u, "\n      ", m)
