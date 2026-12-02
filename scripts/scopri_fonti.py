#!/usr/bin/env python3
"""Scopre fonti nuove e attendibili per le notizie (una volta a settimana) e applica le approvazioni.

Come funziona:
  1. rilancia su Google News una parte delle ricerche delle fonti già seguite (nicchia edilizia);
  2. conta i siti che compaiono più volte e che non sono ancora tra le fonti;
  3. enti pubblici (ministeri, .gov.it, Regioni, Comuni, ASL, ordini professionali, enti nazionali)
     -> aggiunti subito a sources.json (lettura indiretta, filtrata sulle sezioni);
     siti privati -> docs/data/fonti_proposte.json: li approva l'utente dall'app;
  4. le approvazioni arrivano dall'app sul canale ntfy indicato in docs/data/catasto/config.json
     ("topic_fonti"): messaggi «APPROVA dominio» o «RIFIUTA dominio».
"""
import datetime as dt
import json
import os
import random
import re
import sys
import time
from collections import Counter, defaultdict
from urllib.parse import quote_plus, urlparse

import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "sources.json")
PROP = os.path.join(ROOT, "docs/data/fonti_proposte.json")
CFG = os.path.join(ROOT, "docs/data/catasto/config.json")
UA = {"User-Agent": "Mozilla/5.0 (rassegna-bot; studio tecnico)"}
PUBBLICO = re.compile(r"(\.gov\.it$|^(www\.)?(regione|provincia|comune|cittametropolitana|asl|aslnapoli|aulss|ausl|ats|asp|arpa|arpac|inail|inps|istat|enea|gse|anac|agenziaentrate|agenziademanio|mit|mase|mimit|lavoro|salute|iss|vigilfuoco|protezionecivile|camera|senato|governo|gazzettaufficiale|normattiva|cnr|ispra|invitalia|consiglionazionale|cni|cng|cnappc|cngegl|cnpi|federazione|fnomceo|ingegneri|architetti|geometri|periti|geologi|agronomi|notariato|commercialisti|cndcec|consulentidellavoro|unioncamere|camcom|ance|uni)\b|^(www\.)?(asl|ausl|aulss|asp|ats|arpa)[a-z0-9-]*\.it$|^(www\.)?(ordine|ordini|collegio)[a-z.-]*\.(it|org)$|\.regione\.|\.comune\.|\.provincia\.|(^|\.)edu\.it$|\.(europa\.eu|eur-lex\.europa\.eu)$)")
SCARTA = re.compile(r"(news\.google|youtube|facebook|instagram|twitter|x\.com|tiktok|linkedin|wikipedia|amazon|ebay|subito\.it|virgilio|libero\.it|msn\.com|yahoo)")


def dominio(u):
    d = urlparse(u if "://" in u else "https://" + u).netloc.lower()
    return d[4:] if d.startswith("www.") else d


def noti(fonti):
    D = set()
    for f in fonti:
        for k in ("home", "feed", "lista"):
            if f.get(k):
                D.add(dominio(f[k]))
        for q in f.get("gnews", []):
            for m in re.findall(r"site:([\w.-]+)", q):
                D.add(dominio(m))
    D.discard("news.google.com")
    return D


def gnews(q, when="30d"):
    url = f"https://news.google.com/rss/search?q={quote_plus(q + ' when:' + when)}&hl=it&gl=IT&ceid=IT:it"
    try:
        r = requests.get(url, headers=UA, timeout=30)
        return re.findall(r"<item>.*?<title>(.*?)</title>.*?<source url=\"([^\"]+)\">(.*?)</source>", r.text, re.S)
    except requests.RequestException:
        return []


def approvazioni(topic):
    if not topic:
        return []
    try:
        r = requests.get(f"https://ntfy.sh/{topic}/json", params={"poll": 1, "since": "7d"}, timeout=30)
        out = []
        for riga in r.text.splitlines():
            try:
                m = re.match(r"^\s*(APPROVA|RIFIUTA)\s+([\w.-]+\.[a-z]{2,})\s*$", json.loads(riga).get("message", ""), re.I)
            except Exception:
                continue
            if m:
                out.append((m.group(1).upper(), dominio(m.group(2))))
        return out
    except requests.RequestException:
        return []


def nuova_fonte(dom, nome, aree, pubblico, titoli):
    slug = re.sub(r"[^a-z0-9]+", "-", re.sub(r"\.(it|eu|org|com|net|gov\.it)$", "", dom))[:30].strip("-")
    parole = [w for w in re.findall(r"[a-zà-ù]{5,}", " ".join(titoli).lower()) if w not in ("della", "delle", "degli", "nella", "sulla", "anche", "quando", "dopo", "prima")]
    top = [w for w, _ in Counter(parole).most_common(3)]
    return {"id": "auto-" + slug, "nome": nome[:60] or dom, "tipo": "ente" if pubblico else "stampa", "home": "https://" + dom + "/",
            "aree": aree[:2], "gnews": [f"site:{dom}"] + [f"site:{dom} {w}" for w in top[:2]], "gnews_when": "30d", "filtra": True,
            "auto": "pubblica" if pubblico else "approvata", "aggiunta": dt.date.today().isoformat()}


def main():
    S = json.load(open(SRC))
    fonti = S["fonti"]
    cfg = json.load(open(CFG)) if os.path.exists(CFG) else {}
    prop = json.load(open(PROP)) if os.path.exists(PROP) else {"aggiornato": None, "proposte": [], "rifiutate": [], "aggiunte": []}
    cambiato = False
    # 1) approvazioni dall'app
    for az, dom in approvazioni(cfg.get("topic_fonti", "")):
        p = next((x for x in prop["proposte"] if x["dominio"] == dom), None)
        if not p:
            continue
        prop["proposte"] = [x for x in prop["proposte"] if x["dominio"] != dom]
        if az == "APPROVA" and dom not in noti(fonti):
            f = nuova_fonte(dom, p["nome"], p.get("aree", []), False, p.get("esempi", []))
            fonti.append(f)
            prop["aggiunte"].append({"dominio": dom, "nome": p["nome"], "id": f["id"], "come": "approvata", "d": dt.date.today().isoformat()})
        else:
            prop["rifiutate"].append(dom)
        cambiato = True
    # 2) scoperta (una volta a settimana, o se forzata)
    ultimo = prop.get("aggiornato")
    if "--forza" in sys.argv or not ultimo or (dt.date.today() - dt.date.fromisoformat(ultimo[:10])).days >= 6:
        noti_d, rifiut = noti(fonti), set(prop.get("rifiutate", []))
        ed = [f for f in fonti if f.get("nicchia", "edilizia") == "edilizia" and f.get("gnews")]
        query = [(q, (f.get("aree") or [None])[0]) for f in ed for q in f["gnews"] if "site:" not in q]
        random.seed(dt.date.today().toordinal())
        random.shuffle(query)
        cont, nomi, titoli, aree = Counter(), {}, defaultdict(list), defaultdict(Counter)
        for q, a in query[:70]:
            for tit, url, nome in gnews(q):
                d = dominio(url)
                if not d or d in noti_d or d in rifiut or SCARTA.search(d):
                    continue
                cont[d] += 1
                nomi[d] = re.sub(r"<!\[CDATA\[|\]\]>", "", nome).strip()
                if len(titoli[d]) < 5:
                    titoli[d].append(re.sub(r"<!\[CDATA\[|\]\]>|\s+-\s+[^-]+$", "", tit).strip())
                if a:
                    aree[d][a] += 1
            time.sleep(0.6)
        nuovi_pub, nuove_prop = 0, []
        for d, n in cont.most_common():
            if n < 3:
                break
            ar = [x for x, _ in aree[d].most_common(2)]
            if PUBBLICO.search(d):
                if nuovi_pub < 8:
                    f = nuova_fonte(d, nomi[d], ar, True, titoli[d])
                    if f["id"] not in {x["id"] for x in fonti}:
                        fonti.append(f)
                        prop["aggiunte"].append({"dominio": d, "nome": nomi[d], "id": f["id"], "come": "pubblica", "d": dt.date.today().isoformat()})
                        nuovi_pub += 1
            elif not any(x["dominio"] == d for x in prop["proposte"]) and len(nuove_prop) < 10:
                nuove_prop.append({"dominio": d, "nome": nomi[d], "conteggio": n, "aree": ar, "esempi": titoli[d][:3], "d": dt.date.today().isoformat()})
        prop["proposte"] = (prop["proposte"] + nuove_prop)[-25:]
        prop["aggiornato"] = dt.datetime.utcnow().isoformat(timespec="seconds") + "Z"
        prop["aggiunte"] = prop["aggiunte"][-60:]
        print(f"fonti: {nuovi_pub} enti pubblici aggiunti, {len(nuove_prop)} siti privati proposti")
        cambiato = True
    if cambiato:
        json.dump(S, open(SRC, "w"), ensure_ascii=False, indent=2)
        json.dump(prop, open(PROP, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
