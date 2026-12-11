#!/usr/bin/env python3
"""⚖️ Norme strutturate (v232, priorità «intelligenza normativa» della chat di ChatGPT, scelta da Francesco l'11/12).

Dal corpus pubblico ahmeabd/italia-corpus (tutta la legislazione di Normattiva in Markdown; i testi di legge sono atti pubblici, art. 5 L. 633/1941)
il bot prende POCHI atti che servono a chi lavora in edilizia (TUE 380/2001, codice dei beni culturali, codice ambiente, codice dei contratti,
sicurezza sul lavoro), li divide in articoli e scrive docs/data/norme/<id>.json + docs/data/norme/indice.json.
Ogni giorno confronta con il giro prima: gli articoli cambiati finiscono in `modifiche` (con il testo di prima), così l'app può dire
«l'articolo X del TUE è cambiato». Se il corpus non risponde NON si sovrascrive nulla. Nessuna IA: è solo testo e confronto.
"""
import hashlib, json, os, re, sys, time, urllib.parse
from datetime import datetime, timezone
from pathlib import Path
import requests

DATA = Path(__file__).resolve().parent.parent / "docs" / "data" / "norme"
R = "https://api.github.com/repos/ahmeabd/italia-corpus"
RAW = "https://raw.githubusercontent.com/ahmeabd/italia-corpus/main/"
# id, nome breve, cartelle da guardare, espressione sul nome del file, numero, anno
ATTI = [
    ("dpr380-2001", "Testo unico edilizia (DPR 380/2001)", ["DPR", "Testi Unici"], r"2001 n\. 380|materia edilizia", 380, 2001),
    ("dlgs42-2004", "Codice dei beni culturali e del paesaggio (D.Lgs. 42/2004)", ["Decreti Legislativi", "Codici"], r"^Codice dei beni culturali e del paesaggio", 42, 2004),
    ("dlgs152-2006", "Norme in materia ambientale (D.Lgs. 152/2006)", ["Decreti Legislativi", "Codici"], r"^Norme in materia ambientale", 152, 2006),
    ("dlgs36-2023", "Codice dei contratti pubblici (D.Lgs. 36/2023)", ["Decreti Legislativi", "Codici"], r"^Codice dei contratti pubblici in attuazione dell", 36, 2023),
    ("dlgs81-2008", "Sicurezza sul lavoro (D.Lgs. 81/2008)", ["Decreti Legislativi", "Codici", "Testi Unici"], r"sicurezza nei luoghi di lavoro|salute e della sicurezza", 81, 2008),
    ("dm1444-1968", "Limiti di densità, altezze e distanze (DM 1444/1968)", ["Regolamenti ministeriali", "Regolamenti governativi", "Decreti Legislativi"], r"densita edilizia|distanza fra i fabbricati|distanza tra i fabbricati", 1444, 1968),
    ("dm37-2008", "Impianti negli edifici (DM 37/2008)", ["Regolamenti ministeriali", "Regolamenti governativi"], r"installazione degli impianti", 37, 2008),
    ("dpr151-2011", "Prevenzione incendi (DPR 151/2011)", ["DPR", "Regolamenti governativi"], r"2011 n\. 151\b|prevenzione degli incendi", 151, 2011),
    ("dpr59-2013", "Autorizzazione unica ambientale (DPR 59/2013)", ["DPR", "Regolamenti governativi"], r"2013 n\. 59\b|autorizzazione unica ambientale", 59, 2013),
    ("dpr31-2017", "Autorizzazione paesaggistica semplificata (DPR 31/2017)", ["DPR", "Regolamenti governativi", "Regolamenti di delegificazione"], r"2017 n\. 31\b|autorizzazione paesaggistica", 31, 2017),
    ("dpr160-2010", "SUAP (DPR 160/2010)", ["DPR", "Regolamenti governativi"], r"2010 n\. 160\b|sportello unico per le attivita produttive", 160, 2010),
    ("dlgs222-2016", "SCIA 2: procedimenti, autorizzazioni e SCIA (D.Lgs. 222/2016)", ["Decreti Legislativi"], r"oggetto di autorizzazione, segnalazione certificata|oggetto di autorizzazione segnalazione certificata", 222, 2016),
    ("dlgs192-2005", "Rendimento energetico in edilizia (D.Lgs. 192/2005)", ["Decreti Legislativi"], r"rendimento energetico nell'?edilizia|rendimento energetico nelledilizia", 192, 2005),
    ("dlgs28-2011", "Energie rinnovabili (D.Lgs. 28/2011)", ["Decreti Legislativi"], r"2009-28-CE|2009/28/CE", 28, 2011),
    ("dpr412-1993", "Impianti termici (DPR 412/1993)", ["DPR", "Regolamenti governativi"], r"1993 n\. 412\b|impianti termici degli edifici", 412, 1993),
    ("dpr445-2000", "Documentazione amministrativa (DPR 445/2000)", ["DPR", "Testi Unici"], r"2000 n\. 445\b|documentazione amministrativa", 445, 2000),
    ("dpr327-2001", "Espropriazione per pubblica utilità (DPR 327/2001)", ["DPR", "Testi Unici"], r"2001 n\. 327\b|espropriazione per pubblica utilita", 327, 2001),
]
SCHEMA = 3  # se cambia il modo di leggere gli articoli, il giro dopo riparte da zero senza segnare «modifiche» false
NUM = r"[0-9]+(?:[- ]?(?:bis|ter|quater|quinquies|sexies|septies|octies|novies|decies|undecies|duodecies|terdecies))?"
ART = re.compile(r"(?m)^#{1,4}\s*Art(?:icolo|\.)?\s*(" + NUM + r")\.?[ \t]*(?:[—–-][ \t]*)?(.*)$", re.I)
LINK = re.compile(r"\[([^\]]+)\]\([^)]*\)")


def H():
    h = {"Accept": "application/vnd.github+json", "User-Agent": "SuperAgente-norme/1.0"}
    if os.environ.get("GITHUB_TOKEN"):
        h["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    return h


def get(u, **k):
    r = requests.get(u, timeout=90, **k)
    r.raise_for_status()
    return r


def cartelle():
    t = get(R + "/git/trees/HEAD", headers=H()).json()["tree"]
    return {x["path"]: x["sha"] for x in t if x["type"] == "tree"}


def elenco(sha):
    return [y["path"] for y in get(f"{R}/git/trees/{sha}", headers=H()).json()["tree"] if y["path"].endswith(".md")]


def testa(txt):
    m = re.match(r"---\n(.*?)\n---\n", txt, re.S)
    f = {}
    if m:
        for r in m.group(1).splitlines():
            if ":" in r:
                a, b = r.split(":", 1)
                f[a.strip()] = b.strip().strip('"')
    return f, txt[m.end():] if m else txt


def articoli(corpo):
    corpo = LINK.sub(r"\1", corpo)
    ms = list(ART.finditer(corpo))
    out, visti = [], set()
    for i, m in enumerate(ms):
        n = re.sub(r"\s+", "-", m.group(1).strip().lower())
        fine = ms[i + 1].start() if i + 1 < len(ms) else len(corpo)
        testo = re.sub(r"\n{3,}", "\n\n", corpo[m.end():fine]).strip()
        if n in visti or len(testo) < 20:  # allegati con lo stesso numero o articoli abrogati vuoti
            continue
        visti.add(n)
        out.append({"n": n, "t": m.group(2).strip()[:140], "x": testo})
    return out


def trova(cart, rx, num, anno, cs):
    for c in cart:
        if c not in cs:
            continue
        provati = 0
        for nome in elenco(cs[c]):
            if not re.search(rx, nome, re.I):
                continue
            provati += 1
            if provati > 15:  # nome troppo generico: meglio non trovarlo che scaricare mezza cartella
                break
            try:
                txt = get(RAW + urllib.parse.quote(c) + "/" + urllib.parse.quote(nome)).text
            except Exception:
                continue
            f, corpo = testa(txt)
            if f.get("numero") == str(num) and (f.get("data") or "")[:4] == str(anno):
                return f, corpo, c + "/" + nome
    return None


def main():
    DATA.mkdir(parents=True, exist_ok=True)
    idx_f = DATA / "indice.json"
    vecchio = json.loads(idx_f.read_text(encoding="utf-8")) if idx_f.exists() else {"atti": [], "modifiche": []}
    if vecchio.get("schema") != SCHEMA:
        vecchio["modifiche"] = []
    prima = {a["id"]: a for a in vecchio.get("atti", [])}
    try:
        cs = cartelle()
    except Exception as e:
        print("Norme: corpus non raggiungibile, tengo i dati di prima:", e)
        return 0
    ora = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    atti, mod, trovati = [], list(vecchio.get("modifiche", [])), 0
    for id_, nome, cart, rx, num, anno in ATTI:
        try:
            r = trova(cart, rx, num, anno, cs)
        except Exception as e:
            r = None
            print(f"⚠️ {id_}: {e}")
        time.sleep(1)
        if not r:
            print(f"⚠️ {id_}: non trovato nel corpus")
            if id_ in prima:
                atti.append(prima[id_])
            continue
        f, corpo, perc = r
        A = articoli(corpo)
        if len(A) < 5:
            print(f"⚠️ {id_}: solo {len(A)} articoli, lo salto")
            if id_ in prima:
                atti.append(prima[id_])
            continue
        trovati += 1
        for a in A:
            a["h"] = hashlib.sha1(a["x"].encode()).hexdigest()[:10]
        vf = DATA / (id_ + ".json")
        vec = {}
        if vf.exists():
            try:
                j0 = json.loads(vf.read_text(encoding="utf-8"))
                vec = {a["n"]: a for a in j0.get("articoli", [])} if j0.get("schema") == SCHEMA else {}
            except Exception:
                vec = {}
        if vec:  # primo giro: niente «modifiche», sarebbero tutte
            for a in A:
                v = vec.get(a["n"])
                if v and v["h"] != a["h"]:
                    mod.append({"atto": id_, "art": a["n"], "data": ora, "prima": v["x"][:1500], "dopo": a["x"][:1500]})
                elif not v:
                    mod.append({"atto": id_, "art": a["n"], "data": ora, "prima": "", "dopo": a["x"][:1500], "nuovo": True})
            for n in vec:
                if n not in {a["n"] for a in A}:
                    mod.append({"atto": id_, "art": n, "data": ora, "prima": vec[n]["x"][:1500], "dopo": "", "tolto": True})
        vf.write_text(json.dumps({"schema": SCHEMA, "id": id_, "nome": nome, "titolo": f.get("titolo", ""), "data": f.get("data", ""), "vigente": f.get("vigente") == "true",
                                  "urn": f.get("urn", ""), "articoli": A}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        atti.append({"id": id_, "nome": nome, "data": f.get("data", ""), "vigente": f.get("vigente") == "true", "articoli": len(A), "fonte": perc})
        print(f"Norme: {nome}: {len(A)} articoli")
    if not trovati:
        print("Norme: nessun atto letto, tengo i dati di prima")
        return 0
    out = {"schema": SCHEMA, "aggiornato": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "atti": atti, "modifiche": mod[-300:],
           "fonte": "ahmeabd/italia-corpus (testi di legge: atti pubblici, art. 5 L. 633/1941)"}
    idx_f.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
