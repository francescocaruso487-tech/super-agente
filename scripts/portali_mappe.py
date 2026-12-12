"""v216 — 🗺️ Catalogo dei portali delle mappe (idea 22 di Francesco).

Ogni settimana (e a ogni modifica di questo file) controlla che i portali pubblici che il «motore delle mappe» interroga
rispondano davvero, con una domanda vera su un punto di Caserta, e se rispondono anche al browser del telefono (CORS).
Scopre anche da solo:
  - i nomi e i numeri degli strati della Regione Campania (così l'app non si rompe se cambiano ordine),
  - gli strati dei vincoli paesaggistici del Ministero (SITAP),
  - le mappe online del Comune di Caserta (sit.comune.caserta.it),
  - i servizi nuovi per i Comuni di lavoro nel catalogo nazionale dei dati territoriali (RNDT).
Scrive docs/data/portali.json: l'app lo legge per sapere quali portali chiamare direttamente e quali far passare dal ponte.
Niente chiavi, niente account: sono tutti servizi pubblici. Mai aggirare blocchi anti-robot: se un portale blocca, si scrive.
"""
import json
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

import requests

ORIGINE = "https://francescocaruso487-tech.github.io"
UA = {"User-Agent": "SuperAgente-portali/1.0 (controllo settimanale di servizi pubblici)", "Origin": ORIGINE}
LA, LO = 41.0742, 14.3328  # Caserta, Reggia
BB = f"{LO - 0.01},{LA - 0.01},{LO + 0.01},{LA + 0.01}"
ESTENSIONE = f"mapExtent={BB}&imageDisplay=400,400,96"
IDENT = f"identify?f=json&geometry={LO},{LA}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=2&returnGeometry=false&{ESTENSIONE}"
REG = "https://geomaps.regione.campania.it/server/rest/services/SIT/Cartografia_Tematica/MapServer"
ISPRA = "https://sinacloud.isprambiente.it/arcgisina/rest/services/"
INGV = "https://carto.cs.ingv.it/arcgis/rest/services/ARCH/ARCH_THIS_IT_RIS/MapServer/1"
SITAP = ["https://sitap.cultura.gov.it/geoserver/apar.public/wms", "http://sitap.beniculturali.it:8080/geoserver/apar.public/wms"]
OVERPASS = "https://overpass-api.de/api/interpreter"

# id: (nome, indirizzo di prova, metodo, corpo)
PORTALI = {
    "catasto": ("Agenzia delle Entrate – cartografia catastale (WMS)", "https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php?service=WMS&request=GetCapabilities&version=1.3.0", "GET", None),
    "omi": ("Agenzia delle Entrate – zone OMI", "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/zoneomi.php?richiesta=5", "GET", None),
    "frane": ("ISPRA – pericolosità da frana (PAI)", ISPRA + "PAI_Frane/Aree_pericolosita_frana_PAI/MapServer/" + IDENT, "GET", None),
    "alluvioni": ("ISPRA – pericolosità idraulica", ISPRA + "Alluvioni/Aree_pericolosita_idraulica_/MapServer/" + IDENT, "GET", None),
    "regione": ("Regione Campania – cartografia tematica", REG + "/" + IDENT, "GET", None),
    "regione_ctr": ("Regione Campania – carta tecnica 2020", "https://geomaps.regione.campania.it/federated/services/Amministrativo/CTR2020/MapServer/WMSServer?service=WMS&request=GetCapabilities", "GET", None),
    "ingv": ("INGV – pericolosità sismica", INGV + f"/query?f=json&geometry={LO},{LA}&geometryType=esriGeometryPoint&inSR=4326&distance=6000&units=esriSRUnit_Meter&outFields=ag,lat,lon&returnGeometry=false", "GET", None),
    "quota": ("Open-Meteo – quota sul mare", f"https://api.open-meteo.com/v1/elevation?latitude={LA}&longitude={LO}", "GET", None),
    "osm2": ("OpenStreetMap – Overpass di riserva", "https://overpass.private.coffee/api/interpreter", "POST", f'[out:json][timeout:20];(way(around:400,{LA},{LO})["highway"~"^(motorway|trunk|primary|secondary)$"];);out tags 3;'),
    "osm": ("OpenStreetMap – Overpass (fiumi, cimiteri, ferrovie, strade)", OVERPASS, "POST", f'[out:json][timeout:20];(way(around:400,{LA},{LO})["highway"~"^(motorway|trunk|primary|secondary)$"];);out tags 3;'),
    "pvgis": ("Unione Europea – PVGIS (sole e fotovoltaico)", f"https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?lat={LA}&lon={LO}&peakpower=1&loss=14&outputformat=json", "GET", None),
    "wayback": ("Esri – foto aeree storiche (Wayback)", "https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json", "GET", None),
    "nominatim": ("OpenStreetMap – indirizzi (Nominatim)", f"https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&lat={LA}&lon={LO}", "GET", None),
}


def prova(id_, nome, url, metodo, corpo):
    t0 = time.time()
    r = {"id": id_, "nome": nome, "url": url.split("?")[0], "ok": False, "cors": False, "stato": None, "ms": None, "nota": ""}
    try:
        if metodo == "POST":
            x = requests.post(url, data={"data": corpo}, headers=UA, timeout=40)
        else:
            x = requests.get(url, headers=UA, timeout=40)
        r["stato"], r["ms"] = x.status_code, int((time.time() - t0) * 1000)
        aco = x.headers.get("Access-Control-Allow-Origin", "")
        r["cors"] = aco == "*" or aco == ORIGINE
        testo = x.text[:3000]
        r["ok"] = x.ok and len(x.content) > 20 and not re.search(r"\"error\"\s*:", testo[:400])
        r["campione"] = re.sub(r"\s+", " ", testo[:600])
        if re.search(r"captcha|access denied|verify you are human", testo, re.I):
            r["ok"], r["nota"] = False, "il portale blocca i robot: non lo aggiriamo"
    except Exception as e:  # noqa: BLE001 - si scrive l'errore e si va avanti
        r["nota"] = str(e)[:200]
    return r


def strati_regione():
    try:
        d = requests.get(REG + "/layers?f=json", headers=UA, timeout=60).json()
        return [{"id": L["id"], "nome": L["name"], "geo": L.get("geometryType", ""), "campi": [f["name"] for f in (L.get("fields") or [])][:25]} for L in d.get("layers", [])]
    except Exception as e:  # noqa: BLE001
        return {"errore": str(e)[:200]}


def strati_wms(url):
    try:
        x = requests.get(url + "?service=WMS&request=GetCapabilities&version=1.3.0", headers=UA, timeout=60)
        if not x.ok:
            return {"url": url, "errore": f"HTTP {x.status_code}"}
        root = ET.fromstring(x.content)
        ns = {"w": "http://www.opengis.net/wms"}
        out = []
        for L in root.iter("{http://www.opengis.net/wms}Layer"):
            n, t = L.find("w:Name", ns), L.find("w:Title", ns)
            if n is not None and n.text:
                out.append({"nome": n.text, "titolo": t.text if t is not None else "", "interrogabile": L.get("queryable") == "1"})
        aco = x.headers.get("Access-Control-Allow-Origin", "")
        return {"url": url, "cors": aco in ("*", ORIGINE), "strati": out[:120]}
    except Exception as e:  # noqa: BLE001
        return {"url": url, "errore": str(e)[:200]}


def mappe_caserta():
    """Cerca nel SIT del Comune di Caserta i collegamenti a mappe interrogabili (geoserver, wms, lizmap, qgis, webgis)."""
    trovati, pagine = set(), ["https://sit.comune.caserta.it/", "https://sit.comune.caserta.it/piano-urbanistico-comunale/"]
    esito = {"pagine": [], "link": []}
    for p in pagine:
        try:
            x = requests.get(p, headers=UA, timeout=40)
            esito["pagine"].append({"url": p, "stato": x.status_code})
            for m in re.finditer(r"""(?:href|src)=["']([^"']+)["']""", x.text):
                u = m.group(1)
                if re.search(r"geoserver|wms|wfs|lizmap|qgis|webgis|mapserver|arcgis|\.shp|\.zip|prg|puc|tav", u, re.I):
                    trovati.add(requests.compat.urljoin(p, u))
        except Exception as e:  # noqa: BLE001
            esito["pagine"].append({"url": p, "errore": str(e)[:200]})
    esito["link"] = sorted(trovati)[:80]
    return esito


def rndt(comuni):
    """Catalogo nazionale dei dati territoriali (RNDT, CSW): servizi che parlano dei Comuni di lavoro."""
    out = []
    for c in comuni:
        q = ("https://geodati.gov.it/RNDT/csw?service=CSW&version=2.0.2&request=GetRecords&resultType=results&typeNames=csw:Record"
             "&elementSetName=brief&maxRecords=15&constraintLanguage=CQL_TEXT&constraint_language_version=1.1.0"
             f"&constraint=AnyText%20LIKE%20%27%25{requests.utils.quote(c)}%25%27")
        try:
            x = requests.get(q, headers=UA, timeout=60)
            tit = re.findall(r"<dc:title>([^<]{3,200})</dc:title>", x.text)
            ids = re.findall(r"<dc:identifier>([^<]{3,200})</dc:identifier>", x.text)
            out.append({"comune": c, "stato": x.status_code, "risultati": [{"titolo": t, "id": i} for t, i in zip(tit, ids)][:15]})
        except Exception as e:  # noqa: BLE001
            out.append({"comune": c, "errore": str(e)[:200]})
    return out


def chiave(nome, sigla):
    import unicodedata
    n = unicodedata.normalize("NFD", str(nome)).encode("ascii", "ignore").decode().lower()
    n = re.sub(r"[^a-z0-9]+", " ", n).strip()
    return f"{n}|{str(sigla).strip().upper()}"


def zone_comuni():
    """Zona sismica (Protezione Civile, CC BY 4.0, copia di ferdi2005/zonasismica) e zona climatica con gradi giorno
    (DPR 412/1993 all. A, raccolta di onData/aborruso) per ogni Comune. Scrive docs/data/zone_comuni.json."""
    Z, fonti = {}, {}
    try:
        t = requests.get("https://raw.githubusercontent.com/ferdi2005/zonasismica/master/classificazione2024.csv", headers=UA, timeout=60).content.decode("utf-8-sig")
        for r in t.splitlines()[1:]:
            c = r.split(";")
            if len(c) >= 6 and c[5].strip():
                Z.setdefault(chiave(c[3], c[2]), {})["s"] = c[5].strip()
        fonti["sismica"] = "Dipartimento della Protezione Civile, classificazione sismica dei Comuni (CC BY 4.0)"
    except Exception as e:  # noqa: BLE001
        fonti["sismica_errore"] = str(e)[:200]
    try:
        import os
        import time
        H = dict(UA)
        g = {}
        for _ in range(3):  # il gist a volte risponde «limite raggiunto»: si riprova
            g = requests.get("https://api.github.com/gists/ba9bddd3e3c849a473d13b869ca91547", headers=H, timeout=60).json()
            if "files" in g:
                break
            fonti["gist_risposta"] = str(g)[:150]
            time.sleep(8)
        if "files" not in g:  # senza l'API: i due file si leggono direttamente dall'indirizzo «raw» del gist
            g = {"files": {n: {"raw_url": "https://gist.github.com/ba9bddd3e3c849a473d13b869ca91547/raw/" + n}
                           for n in ("zone.csv", "dati-zone-climatiche-decreto_412_1993.csv")}}
        import csv
        import io
        fonti["file_climatica"] = list(g["files"].keys())
        rd = None
        def trova(cols, *parti):
            for c in cols:
                if (c or "").lower() in parti or any(len(x) > 2 and x in (c or "").lower() for x in parti):
                    return c
            return None
        # v286: si prova ogni CSV, con separatore riconosciuto da solo; le colonne si cercano per parola e si salvano sempre
        for nomef, f in sorted(g["files"].items(), key=lambda kv: ("412" not in kv[0], kv[0])):
            if not nomef.lower().endswith(".csv"):
                continue
            t = f.get("content") if not f.get("truncated") else None
            t = (t or requests.get(f["raw_url"], headers=UA, timeout=60).text).lstrip("\ufeff")
            riga = t.splitlines()[0] if t else ""
            sep = max(";,\t|", key=riga.count)
            prova_rd = csv.DictReader(io.StringIO(t), delimiter=sep)
            cols = prova_rd.fieldnames or []
            fonti.setdefault("colonne_prove", {})[nomef] = cols
            if trova(cols, "z", "zona", "zone", "clim") and trova(cols, "comun", "denomin", "nome"):
                rd = prova_rd
                break
        if rd is None:
            raise ValueError("nessun CSV con la zona climatica nel gist")
        cols = rd.fieldnames
        cC, cP = trova(cols, "comun", "denomin", "nome"), trova(cols, "pr", "provin", "prov", "sigla")
        cZ = trova(cols, "z", "zona", "zone", "clim")
        cG, cA = trova(cols, "gr-g", "gradi", "gg"), trova(cols, "alt", "altitud", "quota")
        for r in rd:
            nome = (r.get(cC) or "").strip()
            sig = (r.get(cP) or "").strip() if cP else ""
            zc = (r.get(cZ) or "").strip()
            gg = (r.get(cG) or "").strip() if cG else ""
            alt = (r.get(cA) or "").strip() if cA else ""
            if nome and zc:
                k = chiave(nome, sig)
                if len(sig) != 2:  # provincia scritta per esteso o assente: si abbina per nome solo se è unico
                    nn = chiave(nome, "").split("|")[0]
                    cand = [x for x in Z if x.split("|")[0] == nn]
                    k = cand[0] if len(cand) == 1 else None
                if k is None:
                    continue
                d = Z.setdefault(k, {})
                d["c"], d["gg"], d["alt"] = zc.upper()[:1], gg, alt
        fonti["climatica"] = "DPR 412/1993 allegato A (raccolta onData): zona climatica, gradi giorno, quota della casa comunale"
        fonti["colonne_climatica"] = rd.fieldnames
    except Exception as e:  # noqa: BLE001
        fonti["climatica_errore"] = str(e)[:200]
    out = {"aggiornato": datetime.now(timezone.utc).isoformat(timespec="seconds"), "fonti": fonti, "z": Z}
    if len(Z) > 1000:
        with open("docs/data/zone_comuni.json", "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("zone comuni:", len(Z), fonti)


def main():
    zone_comuni()
    ris = [prova(k, *v) for k, v in PORTALI.items()]
    sit = [strati_wms(u) for u in SITAP]
    for s in sit:
        ok = bool(s.get("strati"))
        ris.append({"id": "sitap" + ("_https" if s["url"].startswith("https") else "_http"), "nome": "Ministero della Cultura – SITAP vincoli paesaggistici",
                    "url": s["url"], "ok": ok, "cors": bool(s.get("cors")), "stato": None, "ms": None, "nota": s.get("errore", "")})
    out = {
        "aggiornato": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "punto_di_prova": [LA, LO],
        "portali": ris,
        "regione_strati": strati_regione(),
        "sitap": sit,
        "caserta": mappe_caserta(),
        "rndt": rndt(["Caserta"]),
    }
    with open("docs/data/portali.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    for r in ris:
        print(("✅" if r["ok"] else "❌"), ("CORS" if r["cors"] else "ponte"), r["id"], r.get("stato"), r.get("ms"), r.get("nota", ""))


if __name__ == "__main__":
    main()
