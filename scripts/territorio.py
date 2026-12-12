#!/usr/bin/env python3
"""🗺️ Territorio per la mappa (v231, idee «mappa carburanti/colonnine» e «confini ISTAT» delle proposte ChatGPT, 11/12).

Ogni mattina il bot prepara per la mappa dell'app, solo Campania, tutto da fonti pubbliche e gratuite:
- ⛽ docs/data/carburanti.json: distributori con i prezzi comunicati al Ministero (MIMIT, open data «prezzo alle 8»
  e anagrafica degli impianti, licenza IODL 2.0), solo prezzi degli ultimi 10 giorni, self e servito;
- 🔌 docs/data/colonnine.json: colonnine di ricarica da OpenStreetMap (Overpass, ODbL), con prese e potenza se indicate;
- 🧭 docs/data/confini_campania.json: confini dei 550 Comuni (ISTAT tramite openpolis/geojson-italy, CC BY 4.0), semplificati
  a circa 50 m, con codice catastale: una volta al mese.
Se una fonte non risponde, il file di prima resta com'è (mai sovrascritto con dati vuoti).
"""
import csv
import io
import json
import math
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

DATA = Path(__file__).resolve().parent.parent / "docs" / "data"
UA = {"User-Agent": "SuperAgente-territorio/1.0 (bot della rassegna; github.com/francescocaruso487-tech/super-agente)"}
PROV = {"CE", "NA", "BN", "AV", "SA"}
MIMIT = "https://www.mimit.gov.it/images/exportCSV/"
OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
CONFINI = "https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_R_15_municipalities.geojson"
ORA = lambda: datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")  # noqa: E731


def scrivi(nome, dati):
    (DATA / nome).write_text(json.dumps(dati, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def leggi_csv(testo):
    """I CSV del MIMIT hanno una prima riga «Estrazione del …» e il separatore «|» (prima era «;»)."""
    righe = testo.lstrip("\ufeff").splitlines()
    estr = ""
    if righe and righe[0].lower().startswith("estrazione"):
        estr = righe[0]
        righe = righe[1:]
    if not righe:
        return estr, []
    sep = "|" if righe[0].count("|") >= righe[0].count(";") else ";"
    # niente virgolette «intelligenti»: una virgoletta non chiusa in un nome si mangerebbe le righe dopo
    return estr, [[c.strip().strip('"') for c in r] for r in csv.reader(righe[1:], delimiter=sep, quoting=csv.QUOTE_NONE)]


def tipo_carb(d):
    d = (d or "").lower()
    if "gpl" in d:
        return "L"
    if "gnl" in d or "l-gnc" in d:
        return ""  # metano liquido per camion (€/kg): non è il metano delle auto
    if "metano" in d:
        return "M"
    if "gasolio" in d or "diesel" in d:
        return "G"
    if "benzina" in d or "super" in d:
        return "B"
    return ""


def data_mimit(s):
    for f in ("%d/%m/%Y %H:%M:%S", "%Y-%m-%d %H:%M:%S", "%d/%m/%Y %H:%M"):
        try:
            return datetime.strptime(s.strip(), f).replace(tzinfo=timezone.utc)
        except Exception:
            pass
    return None


def carburanti(anag_txt, prezzi_txt, adesso=None):
    adesso = adesso or datetime.now(timezone.utc)
    _, A = leggi_csv(anag_txt)
    estr, P = leggi_csv(prezzi_txt)
    imp = {}
    for r in A:
        if len(r) < 10:
            continue
        idi, gest, band, tipo, nome, ind, com, prov, la, lo = [x.strip() for x in r[:10]]
        if prov.upper() not in PROV:
            continue
        try:
            la, lo = round(float(la.replace(",", ".")), 5), round(float(lo.replace(",", ".")), 5)
        except ValueError:
            continue
        if not (39.9 < la < 41.6 and 13.7 < lo < 16.0):  # fuori dalla Campania: coordinate sbagliate nell'anagrafica
            continue
        imp[idi] = {"id": idi, "b": band or gest, "n": nome, "i": ind, "c": com.title(), "p": prov.upper(), "la": la, "lo": lo, "t": tipo, "pr": {}, "d": ""}
    lim = adesso - timedelta(days=10)
    for r in P:
        if len(r) < 5 or r[0].strip() not in imp:
            continue
        k = tipo_carb(r[1])
        try:
            prezzo = float(r[2].replace(",", "."))
        except ValueError:
            continue
        quando = data_mimit(r[4])
        if not k or not (0.3 < prezzo < 4) or (quando and quando < lim):
            continue
        x = imp[r[0].strip()]
        cella = x["pr"].setdefault(k, [None, None])  # [self, servito], il prezzo più basso di quel tipo
        j = 0 if r[3].strip() in ("1", "true", "True") else 1
        cella[j] = prezzo if cella[j] is None else min(cella[j], prezzo)
        if quando and quando.strftime("%Y-%m-%d") > x["d"]:
            x["d"] = quando.strftime("%Y-%m-%d")
    L = [x for x in imp.values() if x["pr"]]
    medie = {}
    for prov in PROV:
        for k in "BGLM":
            v = [x["pr"][k][0] for x in L if x["p"] == prov and k in x["pr"] and x["pr"][k][0]]
            if v:
                medie.setdefault(prov, {})[k] = round(sum(v) / len(v), 3)
    return {"aggiornato": ORA(), "estrazione": estr, "fonte": "MIMIT open data (IODL 2.0)", "medie_self": medie, "impianti": L}


def scarica_carburanti():
    a = requests.get(MIMIT + "anagrafica_impianti_attivi.csv", headers=UA, timeout=120)
    p = requests.get(MIMIT + "prezzo_alle_8.csv", headers=UA, timeout=120)
    a.raise_for_status(); p.raise_for_status()

    def testo(r):
        try:
            return r.content.decode("utf-8")
        except UnicodeDecodeError:
            return r.content.decode("latin-1")
    d = carburanti(testo(a), testo(p))
    if len(d["impianti"]) < 800:  # la Campania ne ha circa 2000: meno vuol dire file letto male
        raise RuntimeError(f"solo {len(d['impianti'])} distributori")
    return d


def colonnine():
    q = '[out:json][timeout:150];area["ISO3166-2"="IT-72"]->.a;(node["amenity"="charging_station"](area.a);way["amenity"="charging_station"](area.a););out center tags;'
    for url in OVERPASS:
        try:
            r = requests.post(url, data={"data": q}, headers=UA, timeout=200)
            r.raise_for_status()
            E = r.json().get("elements", [])
            break
        except Exception as e:
            print(f"⚠️ Overpass {url}: {e}", file=sys.stderr)
            time.sleep(10)
    else:
        return None
    out = []
    for e in E:
        t = e.get("tags", {})
        la, lo = (e.get("lat"), e.get("lon")) if "lat" in e else ((e.get("center") or {}).get("lat"), (e.get("center") or {}).get("lon"))
        if la is None:
            continue
        prese = sorted({k.split(":")[1] for k in t if k.startswith("socket:") and k.count(":") == 1 and t[k] not in ("0", "no")})
        kw = 0.0
        for k, v in t.items():
            if k.startswith("socket:") and k.endswith(":output"):
                try:
                    kw = max(kw, float(str(v).lower().replace("kw", "").replace(",", ".").split()[0]))
                except Exception:
                    pass
        out.append({"la": round(la, 5), "lo": round(lo, 5), "op": t.get("operator") or t.get("network") or t.get("brand") or "", "n": t.get("name", ""),
                    "cap": t.get("capacity", ""), "prese": prese, "kw": kw or None, "fee": t.get("fee", ""), "h": t.get("opening_hours", "")})
    return {"aggiornato": ORA(), "fonte": "© OpenStreetMap (ODbL)", "colonnine": out}


def semplifica(anello, passo=0.0005):
    out = [anello[0]]
    for p in anello[1:-1]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= passo:
            out.append(p)
    out.append(anello[-1])
    if len(out) < 4:
        return [[round(x, 4), round(y, 4)] for x, y in anello]
    return [[round(x, 4), round(y, 4)] for x, y in out]


def confini(reg=15, nome="confini_campania.json", minimo=500):
    """Confini dei Comuni di una regione (codice ISTAT 1-20). v286: tutte le regioni, un file ciascuna, caricate dall'app solo quando servono."""
    f = DATA / nome
    vecchio = None
    if f.exists():
        try:
            vecchio = json.loads(f.read_text(encoding="utf-8"))
            if datetime.now(timezone.utc) - datetime.fromisoformat(vecchio["aggiornato"].replace("Z", "+00:00")) < timedelta(days=30):
                return None  # basta una volta al mese
        except Exception:
            pass
    r = requests.get(CONFINI.replace("_R_15_", f"_R_{reg}_"), headers=UA, timeout=180)
    r.raise_for_status()
    F = []
    for ft in r.json().get("features", []):
        g, pr = ft.get("geometry") or {}, ft.get("properties") or {}
        polys = [g["coordinates"]] if g.get("type") == "Polygon" else g.get("coordinates", []) if g.get("type") == "MultiPolygon" else []
        geo = [[semplifica(an) for an in poly] for poly in polys]
        F.append({"n": pr.get("name", ""), "p": pr.get("prov_acr", ""), "cat": pr.get("com_catasto_code", ""), "istat": pr.get("com_istat_code", ""), "g": geo})
    if len(F) < minimo:
        raise RuntimeError(f"solo {len(F)} comuni")
    if vecchio and vecchio.get("comuni") == F:  # contenuto uguale: non si riscrive (la storia del repo non cresce)
        return None
    return {"aggiornato": ORA(), "fonte": "ISTAT tramite openpolis/geojson-italy (CC BY 4.0)", "reg": reg, "comuni": F}


def confini_italia():
    """Le altre 19 regioni + indice con il rettangolo di ognuna (l'app carica solo la regione dove guarda la mappa)."""
    REG = {1: "Piemonte", 2: "Valle d'Aosta", 3: "Lombardia", 4: "Trentino-Alto Adige", 5: "Veneto", 6: "Friuli-Venezia Giulia", 7: "Liguria", 8: "Emilia-Romagna", 9: "Toscana", 10: "Umbria", 11: "Marche", 12: "Lazio", 13: "Abruzzo", 14: "Molise", 15: "Campania", 16: "Puglia", 17: "Basilicata", 18: "Calabria", 19: "Sicilia", 20: "Sardegna"}
    idx = {}
    for reg, nm in REG.items():
        nome = "confini_campania.json" if reg == 15 else f"confini_r{reg:02d}.json"
        try:
            if reg != 15:
                d = confini(reg, nome, 20)
                if d:
                    scrivi(nome, d)
                    print(f"{nome}: {len(d['comuni'])} comuni")
            f = DATA / nome
            if not f.exists():
                continue
            d = json.loads(f.read_text(encoding="utf-8"))
            xs = [pt[0] for c in d["comuni"] for poly in c["g"] for an in poly for pt in an]
            ys = [pt[1] for c in d["comuni"] for poly in c["g"] for an in poly for pt in an]
            idx[nm] = {"f": nome[:-5], "b": [min(xs), min(ys), max(xs), max(ys)], "n": len(d["comuni"])}
        except Exception as e:
            print(f"⚠️ confini {nm}: {e}", file=sys.stderr)
    if idx:
        scrivi("confini_indice.json", {"aggiornato": ORA(), "regioni": idx})


def main():
    ok = 0
    for nome, fn in (("carburanti.json", scarica_carburanti), ("colonnine.json", colonnine), ("confini_campania.json", confini)):
        try:
            d = fn()
            if d is None:
                print(f"{nome}: invariato")
                continue
            n = len(d.get("impianti") or d.get("colonnine") or d.get("comuni") or [])
            if n == 0:
                print(f"⚠️ {nome}: vuoto, tengo quello di prima")
                continue
            scrivi(nome, d)
            ok += 1
            print(f"{nome}: {n} voci")
        except Exception as e:
            print(f"⚠️ {nome}: {e} (tengo quello di prima)", file=sys.stderr)
    confini_italia()
    return 0


if __name__ == "__main__":
    sys.exit(main())
