"""Anteprime degli articoli: per le notizie recenti legge la pagina e ne ricava
descrizione dell'editore, autore, sezione, tag e tempo di lettura.
Non copia il testo degli articoli: solo i dati che l'editore stesso pubblica per le anteprime.
Con trafilatura (Apache-2.0) individua il corpo dell'articolo e ne ricava SOLO dati derivati:
norme citate, scadenze e importi (il testo non viene salvato)."""
import html
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

try:
    import trafilatura
except Exception:  # noqa: BLE001
    trafilatura = None

ROOT = Path(__file__).resolve().parent.parent
NEWS = ROOT / "docs" / "data" / "news.json"
OUT = ROOT / "docs" / "data" / "anteprime.json"
UA = "Mozilla/5.0 (compatible; RassegnaPersonale/1.0; app personale non commerciale; +https://github.com/francescocaruso487-tech/super-agente)"
GIORNI = 3
MAX_RUN = 140
BUDGET_S = 240


_EN_P = set("the and for with your you are this that from not has have will can its their about more new says said after over into than which also".split())
_IT_P = set("il lo la le gli un una di del della dei che per con non sono è e in su da al alla questo questa nel nella tra fra ma se più come anche".split())


def _italiano(t):
    w = re.findall(r"[a-zàèéìòù']+", t.lower())
    if len(w) < 4:
        return True
    return sum(x in _EN_P for x in w) <= sum(x in _IT_P for x in w)


def txt(s, n=420):
    s = re.sub(r"\s+", " ", html.unescape(s or "")).strip()
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + "…"


def meta(soup, *chiavi):
    for k in chiavi:
        t = soup.find("meta", attrs={"property": k}) or soup.find("meta", attrs={"name": k})
        if t and t.get("content"):
            return t["content"].strip()
    return None


RE_NORMA = re.compile(r"\b(D\.?\s?Lgs\.?|D\.\s?L\.|DL|D\.?\s?P\.?\s?R\.?|D\.?\s?P\.?\s?C\.?\s?M\.?|D\.\s?M\.|DM|L\.|[Ll]egge|[Dd]ecreto[ -][Ll]egislativo|[Dd]ecreto[ -][Ll]egge)\s*(?:(?:\d{1,2}°?\s+[a-zà-ù]+\s+(\d{4}),?\s*)?n\.?\s*)?(\d{1,4})\s*/\s*(\d{4})?")
RE_NORMA2 = re.compile(r"\b(D\.?\s?Lgs\.?|D\.?\s?P\.?\s?R\.?|D\.\s?L\.|DL|L\.|[Ll]egge|[Dd]ecreto[ -][Ll]egislativo|[Dd]ecreto[ -][Ll]egge)\s+\d{1,2}°?\s+(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\s+(\d{4}),?\s*n\.?\s*(\d{1,4})")
TIPO = [(r"^D\.?\s?Lgs|^[Dd]ecreto[ -][Ll]egislativo", "D.Lgs."), (r"^D\.?\s?P\.?\s?C\.?\s?M", "D.P.C.M."), (r"^D\.?\s?P\.?\s?R", "D.P.R."), (r"^D\.?\s?L\.|^DL$|^[Dd]ecreto[ -][Ll]egge", "D.L."), (r"^D\.?\s?M", "D.M."), (r"^L\.|^[Ll]egge", "L.")]
MESI = "gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre"
RE_SCAD = re.compile(rf"\b(entro il|entro|scade il|scadenza(?: del| il| fissata al)?|termine(?: ultimo)?(?: del| è il| fissato al)?|fino al|dal|a partire dal|a decorrere dal|prorogat[oa] al)\s+(?:giorno\s+)?(\d{{1,2}})°?\s+({MESI})\s+(\d{{4}})", re.I)
RE_EURO = re.compile(r"(?:(fino a|massimo(?: di)?|pari a|di|da|contributo di|tetto di|limite di|importo di)\s+)?(?:€\s?(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,\d{2})?|(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,\d{2})?\s?(?:euro|€)|(\d+(?:,\d+)?)\s?(milioni|miliardi) di euro)", re.I)


def derivati(testo):
    """Dati ricavati dal corpo dell'articolo, senza conservarne il testo."""
    out = {}
    norme = []
    for m in RE_NORMA2.finditer(testo):
        t = next((v for rx, v in TIPO if re.search(rx, m.group(1))), m.group(1))
        k = f"{t} {m.group(3)}/{m.group(2)}"
        if k not in norme:
            norme.append(k)
    for m in RE_NORMA.finditer(testo):
        anno = m.group(4) or m.group(2)
        if not anno:
            continue
        t = next((v for rx, v in TIPO if re.search(rx, m.group(1))), m.group(1))
        k = f"{t} {m.group(3)}/{anno}"
        if k not in norme:
            norme.append(k)
    if norme:
        out["norme"] = norme[:8]
    mesi = MESI.split("|")
    oggi = datetime.now(timezone.utc).date().isoformat()
    sc = []
    for m in RE_SCAD.finditer(testo):
        d = f"{m.group(4)}-{mesi.index(m.group(3).lower()) + 1:02d}-{int(m.group(2)):02d}"
        if d >= oggi and not any(x["d"] == d for x in sc):
            sc.append({"d": d, "c": m.group(1).lower()})
    if sc:
        out["scad"] = sorted(sc, key=lambda x: x["d"])[:4]
    eu = []
    for m in RE_EURO.finditer(testo):
        if m.group(4):
            v = f"{m.group(4)} {m.group(5).lower()} €"
        else:
            n = (m.group(2) or m.group(3) or "").replace(" ", ".")
            if len(n.replace(".", "")) < 3:
                continue
            v = f"{n} €"
        v = ((m.group(1) or "").lower() + " " + v).strip()
        if v not in eu:
            eu.append(v)
    if eu:
        out["euro"] = eu[:4]
    return out


def leggi(item):
    url = item["link"]
    host = urlparse(url).netloc.lower()
    if "google." in host or url.lower().endswith(".pdf"):
        return item["id"], {"x": 1}
    try:
        r = requests.get(url, headers={"User-Agent": UA, "Accept": "text/html,*/*"}, timeout=9)
        if r.status_code != 200 or "html" not in r.headers.get("content-type", "").lower():
            return item["id"], {"x": 1}
        soup = BeautifulSoup(r.content[:900_000], "html.parser")
    except Exception:  # noqa: BLE001
        return item["id"], {"x": 1}
    out = {}
    d = txt(meta(soup, "og:description", "description", "twitter:description") or "", 600)
    if len(d) < 160:
        # descrizione corta: aggiungo l'attacco dell'articolo (primo paragrafo, breve)
        box0 = soup.find("article") or soup
        for p_ in box0.find_all("p"):
            t_ = p_.get_text(" ", strip=True)
            if len(t_) >= 120 and t_[:40] not in d:
                d = txt((d + " " + t_).strip(), 520)
                break
    if len(d) >= 50 and _italiano(d):  # v424: l'app è solo in italiano: anteprime in inglese scartate
        out["desc"] = d
    im = meta(soup, "og:image", "twitter:image", "og:image:url")
    if im:
        im = urljoin(url, im.strip())
        if im.startswith("https://") and len(im) < 500 and not re.search(r"logo|favicon|placeholder|default", im, re.I):
            out["img"] = im
    a = meta(soup, "author", "article:author", "twitter:creator")
    if not a:
        ra = soup.find(attrs={"rel": "author"})
        a = ra.get_text(" ", strip=True) if ra else None
    if a and not a.startswith("http") and 3 <= len(a) <= 60 and "@" not in a:
        out["autore"] = txt(a, 60)
    sez = meta(soup, "article:section")
    if sez and len(sez) <= 40:
        out["sezione"] = txt(sez, 40)
    tags = [t["content"].strip() for t in soup.find_all("meta", attrs={"property": "article:tag"}) if t.get("content")]
    if not tags:
        kw = meta(soup, "keywords", "news_keywords") or ""
        tags = [k.strip() for k in kw.split(",")]
    tags = [t for t in dict.fromkeys(tags) if 2 < len(t) <= 28][:5]
    if tags:
        out["tag"] = tags
    box = soup.find("article") or soup
    parole = sum(len(p.get_text(" ", strip=True).split()) for p in box.find_all("p") if len(p.get_text(strip=True)) > 60)
    if parole >= 120:
        out["parole"] = parole
    corpo = None
    if trafilatura is not None:
        try:
            corpo = trafilatura.extract(r.content[:900_000].decode(r.encoding or "utf-8", "ignore"), include_comments=False, include_tables=True, favor_precision=True)
        except Exception:  # noqa: BLE001
            corpo = None
    if not corpo:
        corpo = " ".join(p.get_text(" ", strip=True) for p in box.find_all("p"))
    out.update(derivati((item.get("titolo") or "") + "\n" + (corpo or "")[:60000]))
    out["v"] = 3
    return item["id"], out if len(out) > 1 else {"x": 1}


def main():
    news = json.loads(NEWS.read_text(encoding="utf-8"))["notizie"]
    try:
        cache = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        cache = {}
    ids = {n["id"] for n in news}
    cache = {k: v for k, v in cache.items() if k in ids}
    limite = (datetime.now(timezone.utc) - timedelta(days=GIORNI)).strftime("%Y-%m-%dT%H:%M:%SZ")
    quando = lambda n: n.get("pubblicata") or n["visto"]  # noqa: E731
    cand = [n for n in news if (n["id"] not in cache or (cache[n["id"]].get("v") != 3 and "x" not in cache[n["id"]])) and quando(n) >= limite]
    # prima le notizie professionali e politiche, poi il resto; dentro ogni gruppo le piu' recenti
    cand.sort(key=lambda n: quando(n), reverse=True)
    cand.sort(key=lambda n: n.get("nicchia") not in ("edilizia", "tech", "politica"))
    cand = cand[:MAX_RUN]
    t0 = time.time()
    fatti = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        for i, v in pool.map(leggi, cand):
            cache[i] = v
            fatti += 1
    ok = sum(1 for v in cache.values() if "x" not in v)
    print(f"anteprime: lette {fatti} in {time.time() - t0:.0f}s; in cache {len(cache)} ({ok} con dati)")
    OUT.write_text(json.dumps(cache, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
