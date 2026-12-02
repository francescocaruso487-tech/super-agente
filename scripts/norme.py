"""⚖️ Registro dello stato delle norme, da Normattiva (dati aperti CC BY 4.0).

Per ogni norma legge la pagina «Aggiornamenti all'atto» e salva in docs/data/norme.json:
quante modifiche ha avuto, l'ultima (data, atto che l'ha modificata, articoli toccati)
e le ultime modifiche. L'app lo usa per avvisare, prima di consegnare un documento,
se una norma citata è stata cambiata di recente.

Quali norme:
  - un elenco base delle più usate in uno studio tecnico (sotto);
  - quelle chieste dall'app: messaggio "dlgs|2008|81" sul canale ntfy topic_norme
    indicato in docs/data/catasto/config.json (la norma viene cercata con la sola data dell'anno).
"""
import datetime as dt
import html
import json
import os
import re
import sys
import time

import requests

OUT = "docs/data/norme.json"
CFG = "docs/data/catasto/config.json"
BASE = "https://www.normattiva.it"
UA = {"User-Agent": "Mozilla/5.0 (rassegna-bot; dati aperti Normattiva CC BY 4.0)"}
TIPI = {
    "dlgs": ("decreto.legislativo", "D.Lgs."),
    "dpr": ("decreto.del.presidente.della.repubblica", "D.P.R."),
    "l": ("legge", "L."),
    "dl": ("decreto.legge", "D.L."),
    "dpcm": ("decreto.del.presidente.del.consiglio.dei.ministri", "D.P.C.M."),
}
# (tipo, data, numero, nome breve)
ELENCO = [
    ("dpr", "2001-06-06", 380, "Testo unico edilizia"),
    ("dlgs", "2008-04-09", 81, "Testo unico sicurezza sul lavoro"),
    ("dlgs", "2004-01-22", 42, "Codice dei beni culturali e del paesaggio"),
    ("dlgs", "2023-03-31", 36, "Codice dei contratti pubblici"),
    ("dlgs", "2016-04-18", 50, "Vecchio codice dei contratti"),
    ("dpr", "2010-10-05", 207, "Regolamento appalti (vecchio)"),
    ("dlgs", "2006-04-03", 152, "Codice dell'ambiente"),
    ("dlgs", "2005-08-19", 192, "Prestazione energetica degli edifici"),
    ("l", "1991-01-09", 10, "Risparmio energetico"),
    ("dpr", "2013-04-16", 74, "Impianti termici"),
    ("dlgs", "2014-07-04", 102, "Efficienza energetica"),
    ("dlgs", "2011-03-03", 28, "Fonti rinnovabili (2011)"),
    ("dlgs", "2021-11-08", 199, "Fonti rinnovabili RED II"),
    ("dlgs", "2024-11-25", 190, "Regimi amministrativi rinnovabili"),
    ("dpr", "2011-08-01", 151, "Prevenzione incendi"),
    ("dpr", "2017-02-13", 31, "Autorizzazione paesaggistica semplificata"),
    ("dpr", "2017-06-13", 120, "Terre e rocce da scavo"),
    ("dpr", "2013-03-13", 59, "Autorizzazione unica ambientale"),
    ("dpr", "2010-09-07", 160, "SUAP"),
    ("l", "1990-08-07", 241, "Procedimento amministrativo"),
    ("dpr", "2000-12-28", 445, "Documentazione amministrativa"),
    ("dlgs", "2016-06-30", 126, "SCIA (Madia 1)"),
    ("dlgs", "2016-11-25", 222, "SCIA 2 e tabella dei titoli"),
    ("dl", "2024-05-29", 69, "Salva Casa"),
    ("dl", "2020-05-19", 34, "Decreto Rilancio (Superbonus)"),
    ("dpr", "1986-12-22", 917, "TUIR (detrazioni)"),
    ("l", "1971-11-05", 1086, "Opere in cemento armato"),
    ("l", "1974-02-02", 64, "Costruzioni in zona sismica"),
    ("l", "1989-01-09", 13, "Barriere architettoniche"),
    ("l", "1985-02-28", 47, "Condono edilizio 1985"),
    ("dlgs", "2020-07-31", 101, "Radiazioni ionizzanti e radon"),
    ("dlgs", "2011-09-06", 159, "Codice antimafia"),
]


def chiave(tipo, n, anno):
    return f"{tipo}{n}/{anno}"


def righe(h):
    h = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", h)
    t = re.sub(r"<[^>]+>", "\n", h)
    t = html.unescape(t)
    return [re.sub(r"\s+", " ", x).strip() for x in t.split("\n") if x.strip()]


RE_DATA = re.compile(r"^(\d{2})/(\d{2})/(\d{4})$")
RE_ATTO = re.compile(r"^(?:Il|La|L'|Lo|I|Le|Gli)\s+(.{6,160}?)\s*\(in\b")
RE_ART = re.compile(r"(?:dell'|dell’|all'|all’)\s*(art\.\s*[\w-]+|allegato\s+[\w-]+)", re.I)
RE_TIPO = re.compile(r"(?:la |l')(modifica|abrogazione|introduzione|sostituzione|conversione)", re.I)


def leggi_aggiornamenti(h):
    eventi, cur = [], None
    for r in righe(h):
        m = RE_DATA.match(r)
        if m:
            cur = {"d": f"{m.group(3)}-{m.group(2)}-{m.group(1)}", "atto": "", "art": [], "tipi": []}
            eventi.append(cur)
            continue
        if cur is None:
            continue
        m = RE_ATTO.match(r)
        if m and not cur["atto"]:
            cur["atto"] = m.group(1).strip()
            continue
        if "a disposto" in r:
            for a in RE_ART.findall(r):
                a = re.sub(r"\s+", " ", a).replace("art. ", "art. ").strip()
                if a not in cur["art"]:
                    cur["art"].append(a)
            if re.search(r"\bl'abrogazione\s+(?:del(?:l'intero)?\s+presente\s+(?:decreto|provvedimento|legge|regolamento|codice)|dell'intero\s+(?:decreto|atto|provvedimento|testo))(?!\s*,?\s*(?:art|comma))", r, re.I):
                cur["tutto"] = r[:300]
            for t in RE_TIPO.findall(r):
                t = t.lower()
                if t not in cur["tipi"]:
                    cur["tipi"].append(t)
    return [e for e in eventi if e["atto"] or e["art"]]


def scheda(s, tipo, data, n, nome=""):
    urn = f"urn:nir:stato:{TIPI[tipo][0]}:{data};{n}"
    url = f"{BASE}/uri-res/N2Ls?{urn}"
    r = s.get(url, timeout=60)
    r.raise_for_status()
    p = r.text
    tit = html.unescape((re.search(r"<title>([^<]*)", p) or [None, ""])[1]).replace(" - Normattiva", "").strip()
    gu = re.search(r"dataGU=(\d{8})", p)
    cr = re.search(r"codiceRedaz=([0-9A-Z]+)", p)
    if not gu or not cr or not re.search(rf"\bn\.\s*{n}\b", tit):
        return None
    g = gu.group(1)
    a = s.get(f"{BASE}/do/atto/vediAggiornamentiAllAtto",
              params={"atto.dataPubblicazioneGazzetta": f"{g[:4]}-{g[4:6]}-{g[6:]}", "atto.codiceRedazionale": cr.group(1)},
              headers={"Referer": url}, timeout=90)
    ev = leggi_aggiornamenti(a.text) if a.ok else []
    abrogata = bool(re.search(r"(?i)\batto\s+abrogato\b|\(abrogat[oa]\)", p[:40000])) or any(e.get("tutto") for e in ev)
    anno = data[:4]
    da = next((f"{e['atto']} (G.U. {e['d']})" for e in ev if e.get("tutto")), "")
    return {
        "k": chiave(tipo, n, anno), "breve": f"{TIPI[tipo][1]} {n}/{anno}", "nome": nome, "titolo": tit[:200],
        "url": url, "n_mod": len(ev), "abrogata": abrogata, "abrogata_da": da,
        "ultima": ev[-1] if ev else None,
        "eventi": [dict(e, art=e["art"][:15]) for e in ev[-6:]][::-1],
        "letto": dt.date.today().isoformat(), "v": 5,
    }


def richieste():
    try:
        topic = json.load(open(CFG)).get("topic_norme")
    except Exception:
        topic = None
    if not topic:
        return []
    out = []
    try:
        r = requests.get(f"https://ntfy.sh/{topic}/json", params={"poll": 1, "since": "3d"}, timeout=30)
        for line in r.text.splitlines():
            try:
                m = json.loads(line).get("message", "")
            except Exception:
                continue
            x = re.match(r"^\s*(dlgs|dpr|l|dl|dpcm)\|(\d{4})\|(\d{1,4})\s*$", m, re.I)
            if x:
                out.append((x.group(1).lower(), x.group(2), int(x.group(3))))
    except Exception as e:
        print("ntfy:", e)
    return list(dict.fromkeys(out))[:20]


def main():
    try:
        reg = json.load(open(OUT))
    except Exception:
        reg = {"norme": {}, "non_trovate": []}
    s = requests.Session()
    s.headers.update(UA)
    lavori = [(t, d, n, nome) for t, d, n, nome in ELENCO]
    for t, y, n in richieste():
        k = chiave(t, n, y)
        if k not in reg["norme"] and k not in reg.get("non_trovate", []) and not any(chiave(a, c, b[:4]) == k for a, b, c, _ in ELENCO):
            lavori.append((t, y, n, ""))
    oggi = dt.date.today().isoformat()
    for t, d, n, nome in lavori:
        k = chiave(t, n, d[:4])
        vecchia = reg["norme"].get(k)
        if vecchia and vecchia.get("letto") == oggi and vecchia.get("v") == 5:
            continue
        try:
            sc = scheda(s, t, d, n, nome or (vecchia or {}).get("nome", ""))
        except Exception as e:
            print("errore", k, e)
            continue
        if sc:
            reg["norme"][k] = sc
            print("ok", k, sc["n_mod"], (sc["ultima"] or {}).get("d"))
        elif len(d) == 4:
            reg.setdefault("non_trovate", []).append(k)
            print("non trovata", k)
        time.sleep(2)
    reg["non_trovate"] = sorted(set(reg.get("non_trovate", [])))[-200:]
    reg["aggiornato"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")
    reg["fonte"] = "Normattiva (www.normattiva.it), dati aperti CC BY 4.0 — Istituto Poligrafico e Zecca dello Stato"
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(reg, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    if len(sys.argv) > 1:  # prova locale su un file html salvato
        print(json.dumps(leggi_aggiornamenti(open(sys.argv[1]).read())[-3:], ensure_ascii=False, indent=1))
    else:
        main()
