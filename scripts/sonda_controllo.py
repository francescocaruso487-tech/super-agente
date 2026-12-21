"""Sonda una tantum (controllo del 21/12), secondo giro. Legge soltanto, non aggira nessun blocco."""
import re, requests, concurrent.futures as cf
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import sentinelle as S
def g(u):
    try: return requests.get(u, headers=S.UA, timeout=25)
    except Exception as e: return type("X", (), {"status_code": type(e).__name__, "text": "", "url": u})()
print("## CAMERA", g("https://dati.camera.it/sparql").text)
r = g("https://www.governo.it/it/ministri-e-sottosegretari"); so = BeautifulSoup(r.text, "lxml")
m = so.find("main") or so.find(id="main-content") or so.body
for t in m(["script", "style"]): t.decompose()
i = str(m).find("Ciriani"); print("## GOV-HTML", re.sub(r"\s+", " ", str(m)[max(0, i-2500):i+2500])); print("## GOV-TXT", m.get_text("|", strip=True)[:9000])
def link(x):
    u, rx = x; r = g(u); so = BeautifulSoup(r.text, "lxml"); o = []
    for a in so.find_all("a", href=True):
        tx = " ".join(a.get_text(" ", strip=True).split())[:70]
        if re.search(rx, tx + a["href"], re.I): o.append(tx + " | " + urljoin(r.url, a["href"])[:160])
    return u, r.status_code, len(r.text), so.title and so.title.get_text(strip=True)[:60], list(dict.fromkeys(o))[:14], len(S.righe(r.url, r.text)), len(S.righe(r.url, r.text, moduli=True))
L = [("https://www.regione.campania.it/", "band|avvis|concors|finanziament"), ("https://www.regione.campania.it/regione/it/bandi", "."), ("https://www.regione.campania.it/it/bandi", "band"), ("https://pgt.regione.campania.it/portalegare/index.php/bandi", "band"),
 ("https://www.provincia.caserta.it/amministrazione/trasparenza/trasparenza.html", "albo|band"), ("https://www.provincia.caserta.it/EG0/EGSCHTST45.HBL?ARG=23", "band|gara"), ("https://www.provincia.caserta.it/", "albo|atti|mc_p|halley|servizi"),
 ("https://www.comune.sanmarcoevangelista.ce.it/", "atti|pubblic|mc_p|servizi"), ("https://sanmarcoevangelista.halleyweb.it/c061104/mc/mc_p_ricerca.php", "atto|mc_"), ("https://www.halleyweb.com/c061049/mc/mc_p_ricerca.php", "mc_"),
 ("https://trasparenza.comune.caserta.it/", "band|gar"), ("https://www.comune.caserta.it/", "avvis|gar|notiz|novit"),
 ("https://www.mit.gov.it/", "consiglio superiore|lavori pubblici|normativa"), ("https://www.mit.gov.it/normativa", "."), ("https://www.mit.gov.it/node/13037", "consiglio"),
 ("https://comune.castelmorrone.ce.it/", "albo"), ("https://www.comunecastelmorrone.it/", "albo"), ("https://www.comunedisanprisco.it/", "albo"), ("https://www.comune.sanprisco.caserta.it/", "albo"), ("https://www.comune.castelmorrone.caserta.it/", "albo"), ("https://www.comune.casagiove.caserta.it/", "albo"), ("https://burc.regione.campania.it/eBurcWeb/publicContent/home/index.iface", "pdf")]
for x in cf.ThreadPoolExecutor(12).map(link, L):
    print("##", *x[:4], "righe", x[5], "con moduli", x[6]); [print("    ", y) for y in x[4]]
