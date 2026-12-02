#!/usr/bin/env python3
"""Indice delle particelle catastali per comune (dati Agenzia delle Entrate, CC BY 4.0).

Perché: il servizio WFS del catasto è gratuito ma non permette a un'app web di leggerlo
direttamente (manca il permesso CORS). Il bot lo scarica a riquadri e pubblica un file
compatto per comune in docs/data/catasto/CCCC.json: l'app ci cerca foglio e particella,
riconosce la particella toccata sulla mappa e ne disegna l'estratto.

Quali comuni:
  - quelli già nell'indice (rifatti ogni ~6 mesi, uno per giro);
  - quelli chiesti dall'app: un messaggio con il codice catastale (es. E932) sul canale
    ntfy indicato in docs/data/catasto/config.json;
  - quelli passati a mano: python scripts/catasto.py E932 B963
"""
import concurrent.futures as cf
import datetime as dt
import json
import os
import re
import sys
import time

import requests

WFS = "https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php"
OMI = "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/zoneomi.php"
DIR = "docs/data/catasto"
UA = {"User-Agent": "rassegna-bot (studio tecnico; uso personale)", "Referer": "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/index.htm"}
Q = 1_000_000  # gradi → interi (≈ 0,1 m)
PASSO = 0.01  # lato del riquadro WFS in gradi: oltre, il servizio a volte risponde vuoto
MAX_PER_GIRO = 12
RIFAI_GIORNI = 180

S = requests.Session()
S.headers.update(UA)


def get(url, params=None, tent=3, timeout=60):
    for k in range(tent):
        try:
            r = S.get(url, params=params, timeout=timeout)
            if r.status_code == 200:
                return r
        except requests.RequestException:
            pass
        time.sleep(2 * (k + 1))
    return None


def info_comune(cod):
    """Nome e riquadro del comune, dalle zone OMI (coprono tutto il territorio comunale)."""
    r = get(OMI, {"richiesta": 5})
    semestri = [x["SEMESTRE"] for x in (r.json() if r else [])][:4] or ["20251"]
    for sem in semestri:
        r = get(OMI, {"richiesta": 6, "codcom": cod, "semestre": sem})
        if not r:
            continue
        try:
            feats = r.json()["dat"]["features"]
        except Exception:
            continue
        if not feats:
            continue
        xs, ys = [], []

        def scorri(c):
            if isinstance(c[0], (int, float)):
                xs.append(c[0]); ys.append(c[1])
            else:
                for y in c:
                    scorri(y)

        for f in feats:
            scorri(f["geometry"]["coordinates"])
        nome = re.sub(r"\s+Zona:.*$", "", feats[0]["properties"].get("descZona", "")).strip()
        return nome or cod, (min(ys), min(xs), max(ys), max(xs))
    return None, None


RE_MEM = re.compile(r"<wfs:member>(.*?)</wfs:member>", re.S)
RE_REF = re.compile(r"<CP:NATIONALCADASTRALREFERENCE>([^<]+)<")
RE_UNIT = re.compile(r"<CP:ADMINISTRATIVEUNIT>([^<]+)<")
RE_EXT = re.compile(r"<gml:exterior>.*?<gml:posList[^>]*>([^<]+)</gml:posList>", re.S)


def riquadro(tipo, b, prof=0):
    """Particelle (o fogli) in un riquadro lat/lon; se il servizio sbaglia, divide in quattro."""
    p = {"SERVICE": "WFS", "VERSION": "2.0.0", "REQUEST": "GetFeature", "TYPENAMES": tipo, "COUNT": 5000,
         "BBOX": f"{b[0]:.5f},{b[1]:.5f},{b[2]:.5f},{b[3]:.5f},urn:ogc:def:crs:EPSG::4258"}
    r = get(WFS, p, tent=2, timeout=45)
    testo = r.text if r else ""
    errore = (not r) or "ServiceException" in testo
    membri = RE_MEM.findall(testo)
    if (errore or len(membri) >= 5000) and prof < 2:
        la, lo = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        out = []
        for q in ((b[0], b[1], la, lo), (b[0], lo, la, b[3]), (la, b[1], b[2], lo), (la, lo, b[2], b[3])):
            out += riquadro(tipo, q, prof + 1)
        return out
    return membri


def dp(pts, tol):
    """Douglas-Peucker su interi (toglie i punti che non cambiano la forma)."""
    if len(pts) < 3:
        return pts
    a, z = pts[0], pts[-1]
    dmax, k = -1, 0
    dx, dy = z[0] - a[0], z[1] - a[1]
    n = (dx * dx + dy * dy) ** 0.5 or 1
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / n
        if d > dmax:
            dmax, k = d, i
    if dmax <= tol:
        return [a, z]
    return dp(pts[: k + 1], tol)[:-1] + dp(pts[k:], tol)


def anelli(m):
    out = []
    for pl in RE_EXT.findall(m):
        v = [float(x) for x in pl.split()]
        pts = [(round(v[i] * Q), round(v[i + 1] * Q)) for i in range(0, len(v) - 1, 2)]
        if len(pts) > 1 and pts[0] == pts[-1]:
            pts = pts[:-1]
        if len(pts) >= 3:
            if len(pts) > 4:  # anello: si divide nel punto più lontano dal primo, poi semplifica le due metà
                k = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
                pts = dp(pts[: k + 1], 2)[:-1] + dp(pts[k:] + [pts[0]], 2)[:-1]
            if len(pts) >= 3:
                out.append(pts)
    return out


def costruisci(cod):
    nome, bb = info_comune(cod)
    if not bb:
        print(f"  {cod}: comune non trovato nelle zone OMI", file=sys.stderr)
        return None
    print(f"  {cod} {nome}: riquadro {bb}")
    m = 0.002
    bb = (bb[0] - m, bb[1] - m, bb[2] + m, bb[3] + m)
    celle = []
    la = bb[0]
    while la < bb[2]:
        lo = bb[1]
        while lo < bb[3]:
            celle.append((la, lo, min(la + PASSO, bb[2]), min(lo + PASSO, bb[3])))
            lo += PASSO
        la += PASSO
    part, fogli = {}, {}
    t0 = time.time()
    print(f"  {cod}: {len(celle)} riquadri", flush=True)
    with cf.ThreadPoolExecutor(6) as ex:
        for k, membri in enumerate(ex.map(lambda c: riquadro("CP:CadastralParcel", c), celle)):
            if k % 10 == 0:
                print(f"    {k}/{len(celle)} riquadri, {len(part)} particelle, {int(time.time()-t0)} s", flush=True)
            for mm in membri:
                ref = RE_REF.search(mm); un = RE_UNIT.search(mm)
                if not ref or (un and un.group(1) != cod):
                    continue
                ref = ref.group(1)
                if ref in part or "." not in ref:
                    continue
                fo, num = ref[4:].lstrip("_").split(".", 1)  # sezione (se c'è) + foglio + allegato + sviluppo
                a = anelli(mm)
                if a:
                    part[ref] = (fo, num, a)
    # fogli (pochi): riquadri più grandi
    celle_f = []
    la = bb[0]
    while la < bb[2]:
        lo = bb[1]
        while lo < bb[3]:
            celle_f.append((la, lo, min(la + 0.03, bb[2]), min(lo + 0.03, bb[3])))
            lo += 0.03
        la += 0.03
    for c in celle_f:
        for mm in riquadro("CP:CadastralZoning", c):
            ref = RE_REF.search(mm)
            if not ref or not ref.group(1).startswith(cod):
                continue
            fo = ref.group(1)[4:].lstrip("_")
            for an in anelli(mm):
                ys = [p[0] for p in an]; xs = [p[1] for p in an]
                b0 = fogli.get(fo)
                nb = [min(ys), min(xs), max(ys), max(xs)]
                fogli[fo] = nb if not b0 else [min(b0[0], nb[0]), min(b0[1], nb[1]), max(b0[2], nb[2]), max(b0[3], nb[3])]
    for ref, (fo, num, an) in part.items():
        for ring in an:
            ys = [q[0] for q in ring]; xs = [q[1] for q in ring]; nb = [min(ys), min(xs), max(ys), max(xs)]
            b0 = fogli.get(fo)
            fogli[fo] = nb if not b0 else [min(b0[0], nb[0]), min(b0[1], nb[1]), max(b0[2], nb[2]), max(b0[3], nb[3])]
    if not part:
        print(f"  {cod}: nessuna particella (servizio non disponibile?)", file=sys.stderr)
        return None
    o = [round(bb[0] * Q), round(bb[1] * Q)]
    P = []
    for ref, (fo, num, an) in sorted(part.items()):
        for ring in an:
            flat, py, px = [], o[0], o[1]
            for (y, x) in ring:
                flat += [y - py, x - px]; py, px = y, x
            P.append([fo, num, flat])
    out = {"v": 2, "c": cod, "n": nome, "d": dt.date.today().isoformat(), "o": o, "q": Q,
           "fonte": "Agenzia delle Entrate – cartografia catastale, licenza CC BY 4.0",
           "f": {k: [v[0] - o[0], v[1] - o[1], v[2] - o[0], v[3] - o[1]] for k, v in sorted(fogli.items())}, "p": P}
    os.makedirs(DIR, exist_ok=True)
    s = json.dumps(out, separators=(",", ":"))
    open(f"{DIR}/{cod}.json", "w").write(s)
    print(f"  {cod}: {len(part)} particelle, {len(fogli)} fogli, {len(s)//1024} KB, {int(time.time()-t0)} s")
    return {"v": 2, "n": nome, "d": out["d"], "np": len(part), "nf": len(fogli), "kb": len(s) // 1024}


def richieste(topic):
    """Codici chiesti dall'app sul canale ntfy nelle ultime ore."""
    try:
        r = requests.get(f"https://ntfy.sh/{topic}/json", params={"poll": 1, "since": "6h"}, timeout=30)
        cod = []
        for riga in r.text.splitlines():
            try:
                msg = json.loads(riga).get("message", "")
            except Exception:
                continue
            for c in re.findall(r"\b([A-Z]\d{3})\b", msg.upper()):
                if c not in cod:
                    cod.append(c)
        return cod
    except Exception:
        return []


def elenco_comuni():
    """Tutti i comuni con codice catastale e provincia (dalla banca dati OMI), una volta sola."""
    out = "docs/data/comuni.json"
    if os.path.exists(out):
        return
    r = get(OMI, {"richiesta": 1})
    if not r:
        return
    tutti = []
    for pv in r.json():
        rr = get(OMI, {"richiesta": 2, "prov": pv["PROVINCIA"]})
        for c in (rr.json() if rr else []):
            tutti.append([c.get("DIZIONE", "").title(), c.get("CODCOM", ""), pv["PROVINCIA"]])
        time.sleep(0.3)
    if len(tutti) > 7000:
        json.dump(tutti, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
        print(f"comuni: {len(tutti)}")


def main():
    os.makedirs(DIR, exist_ok=True)
    elenco_comuni()
    cfg_p = f"{DIR}/config.json"
    cfg = json.load(open(cfg_p)) if os.path.exists(cfg_p) else {}
    idx_p = f"{DIR}/indice.json"
    idx = json.load(open(idx_p)) if os.path.exists(idx_p) else {}
    da_fare = [c.upper() for c in sys.argv[1:] if re.fullmatch(r"[A-Za-z]\d{3}", c)]
    if not da_fare:
        fisso = re.findall(r"^\s*([A-Z]\d{3})", open(f"{DIR}/richiesti.txt").read(), re.M) if os.path.exists(f"{DIR}/richiesti.txt") else []
        validi = {c[1] for c in json.load(open("docs/data/comuni.json"))} if os.path.exists("docs/data/comuni.json") else None
        da_fare = [c for c in dict.fromkeys(fisso + richieste(cfg.get("topic", ""))) if (validi is None or c in validi) and (c not in idx or idx[c].get("v", 1) < 2) and c not in idx.get("_falliti", {})][:MAX_PER_GIRO]
        vecchi = sorted((v.get("d", ""), c) for c, v in idx.items() if not c.startswith("_"))
        if vecchi and (dt.date.today() - dt.date.fromisoformat(vecchi[0][0] or "2000-01-01")).days > RIFAI_GIORNI:
            da_fare.append(vecchi[0][1])
    if not da_fare:
        print("catasto: niente da fare")
        return
    t0 = time.time()
    for c in da_fare:
        if time.time() - t0 > 70 * 60:  # resta tempo per salvare: gli altri al prossimo giro
            break
        r = costruisci(c)
        if r:
            idx[c] = r
        else:
            idx.setdefault("_falliti", {})[c] = dt.date.today().isoformat()
        json.dump(idx, open(idx_p, "w"), ensure_ascii=False, indent=0)


if __name__ == "__main__":
    main()
