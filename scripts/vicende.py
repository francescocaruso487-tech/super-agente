"""📚 Vicende (v230, idea «notizie a vicende» delle proposte ChatGPT scelta da Francesco l'11/12).

Raggruppa le notizie che parlano della STESSA vicenda (stesso fatto raccontato da più testate, o lo stesso
provvedimento che va avanti nei giorni: decreto → conversione → circolare), senza IA e senza rete:
parole importanti del titolo e della sintesi (TF-IDF) + riferimenti normativi (DPR 380/01, D.L. 69/24...).
Ogni notizia si confronta solo con la PRIMA notizia di ogni vicenda (niente catene che uniscono tutto),
stessa sezione, entro 45 giorni, massimo 12 notizie per vicenda. Leggi i riferimenti diversi = vicende diverse.
Scrive docs/data/vicende.json: {"aggiornato", "g": [[id più vecchia, ..., id più recente], ...]}.
"""
import collections
import datetime as dt
import json
import math
import re
import unicodedata
from pathlib import Path

DATI = Path(__file__).resolve().parent.parent / "docs" / "data"
STOP = set(("il lo la i gli le un uno una di a da in con su per tra fra e o ed ma se che chi cui non piu come del dello della dei degli delle "
            "al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col coi "
            "quale quali questo questa questi queste quello quella sono essere stato stata ha hanno ad anche gia ogni sia nonche tale tali arriva "
            "arrivano ecco cosa come quando dove nuovo nuova nuovi nuove oggi anni anno via dopo prima tutto tutti tutte molto ancora sempre fino "
            "normattiva comunicato stampa").split())
RIF = re.compile(r"\b(?:d\.?\s?l(?:gs)?\.?|dpr|d\.p\.r\.|legge|l\.|decreto(?:[\s-]+legge)?|dm|d\.m\.|dpcm)\s*(?:n\.?\s*)?(\d{1,4})\s*(?:/|del\s+)\s*(\d{2,4})", re.I)
SOGLIA, SOGLIA_RIF, GIORNI, MAX = 0.42, 0.15, 45, 12


def _norm(t):
    return unicodedata.normalize("NFD", (t or "").lower()).encode("ascii", "ignore").decode()


def _parole(t):
    return [w[:-1] if len(w) > 5 else w for w in re.findall(r"[a-z0-9]+", _norm(t)) if len(w) > 2 and w not in STOP and not w.isdigit()]


def _data(n):
    try:
        d = dt.datetime.fromisoformat((n.get("pubblicata") or n.get("visto") or "").replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
    except Exception:
        return dt.datetime(2000, 1, 1, tzinfo=dt.timezone.utc)


def raggruppa(notizie):
    docs = []
    for n in notizie:
        sint = (n.get("sintesi") or "")[:300]
        testo = (n.get("titolo") or "") + " " + sint
        docs.append((n, collections.Counter(_parole(n.get("titolo")) * 2 + _parole(sint)),
                     {m.group(1) + "/" + m.group(2)[-2:] for m in RIF.finditer(testo)}))
    N = len(docs) or 1
    df = collections.Counter()
    for _, c, _ in docs:
        df.update(set(c))
    V = []
    for _, c, _ in docs:
        v = {w: f * math.log(N / (1 + df[w])) for w, f in c.items() if df[w] < N * 0.05}
        s = math.sqrt(sum(x * x for x in v.values())) or 1
        V.append({w: x / s for w, x in v.items()})
    date = [_data(d[0]) for d in docs]
    semi, G = collections.defaultdict(list), {}
    for i in sorted(range(len(docs)), key=lambda k: date[k]):
        cand = collections.Counter()
        for w, x in V[i].items():
            for j in semi[w]:
                cand[j] += x * V[j][w]
        best, bs = None, 0.0
        for j, sc in cand.items():
            if docs[i][0].get("nicchia") != docs[j][0].get("nicchia") or len(G[j]) >= MAX:
                continue
            if abs((date[i] - date[j]).days) > GIORNI:
                continue
            ri, rj = docs[i][2], docs[j][2]
            if ri and rj and not (ri & rj):
                continue  # provvedimenti diversi: vicende diverse
            if (sc >= SOGLIA or (ri & rj and sc >= SOGLIA_RIF)) and sc > bs:
                best, bs = j, sc
        if best is None:
            G[i] = [i]
            for w in V[i]:
                semi[w].append(i)
        else:
            G[best].append(i)
    gruppi = []
    for g in G.values():
        ids = list(dict.fromkeys(docs[k][0]["id"] for k in sorted(g, key=lambda k: date[k]) if docs[k][0].get("id")))
        if len(ids) > 1:
            gruppi.append(ids)
    return gruppi


def main():
    news = json.loads((DATI / "news.json").read_text(encoding="utf-8")).get("notizie", [])
    g = raggruppa(news)
    out = {"aggiornato": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "g": g}
    (DATI / "vicende.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"vicende: {len(g)} gruppi da {len(news)} notizie")


if __name__ == "__main__":
    main()
