#!/usr/bin/env python3
"""Super Agente - appalti pubblici in Campania dalla Piattaforma di Pubblicità Legale dell'ANAC (v227).

Dal 2024 tutti i bandi, gli esiti e gli affidamenti diretti italiani passano dalla piattaforma ANAC
(pubblicitalegale.anticorruzione.it), anche quelli SOTTO la soglia europea che TED non ha.
Ogni giorno il bot legge gli avvisi degli ultimi giorni (API pubblica, senza chiave, richieste normali col
nome dell'app), tiene quelli in Campania che interessano lo studio (lavori e servizi tecnici) e scrive
docs/data/appalti.json: bandi aperti, aggiudicazioni con le imprese vincitrici, affidamenti diretti.
Servono a: verifica di un'impresa (gare vinte), clienti imprese (nuove gare e concorrenti), finanziamenti
pubblici nei Comuni. Se la fonte non risponde NON si sovrascrive nulla.
"""
import json
import re
import sys
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "docs" / "data"
API = "https://pubblicitalegale.anticorruzione.it/api/v0/avvisi"
UA = {"Accept": "application/json", "User-Agent": "SuperAgente-appalti/1.0 (bot della rassegna; github.com/francescocaruso487-tech/super-agente)"}
CAMPANIA = {"CE": "Caserta", "NA": "Napoli", "BN": "Benevento", "AV": "Avellino", "SA": "Salerno"}
NUTS = {"caserta": "CE", "napoli": "NA", "benevento": "BN", "avellino": "AV", "salerno": "SA", "campania": "Campania"}
TIPO = {"BANDI": "bando", "RISULTATI": "esito", "AFFIDAMENTI_DIRETTI_SOTTO_SOGLIA": "affidamento", "PREAVVISI_DI_AGGIUDICAZIONE_DIRETTA": "affidamento",
        "MODIFICHE_CONTRATTUALI": "modifica", "INDAGINI_DI_MERCATO_SOTTO_SOGLIA": "indagine", "AVVISI_DI_PRE-INFORMAZIONE_INDITTIVI": "preavviso",
        "AVVISI_DI_PRE-INFORMAZIONE_INFORMATIVI": "preavviso", "ELENCHI_OPERATORI_ECONOMICI": "elenco", "AFFIDAMENTI_IN_HOUSE": "inhouse"}
TECNICI = re.compile(r"ingegner|architett|progett|urbanist|topograf|collaud|direzione (dei )?lavori|geolog|catast|rilievo|verifica .*sismic|"
                     r"sicurezza .*cantier|coordinamento .*sicurezza|edil|manutenzion|ristruttur|restaur|riqualific|efficientamento|impiant|"
                     r"fotovoltaic|antincendio|bonifica|demoli|costruzion|strad|fognat|idric|verde pubblic", re.I)
GIORNI_TIENI = 90
MAX_AVVISI = 3000


def ora():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def norm(s):
    s = unicodedata.normalize("NFD", str(s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", s)).strip()


def comuni_campania():
    """nome del comune (normalizzato) → sigla della provincia, dall'elenco che il bot delle mappe tiene già."""
    try:
        z = json.loads((DATA / "zone_comuni.json").read_text("utf-8")).get("z", {})
    except Exception:
        z = {}
    out = {}
    for k in z:
        nome, _, sig = k.partition("|")
        if sig in CAMPANIA:
            out[norm(nome)] = sig
    return out


def pagina(giorno, n):
    d = giorno.strftime("%d/%m/%Y")
    for prova in range(3):
        try:
            r = requests.get(API, params={"dataPubblicazioneStart": d, "dataPubblicazioneEnd": d, "page": n, "size": 500}, headers=UA, timeout=90)
            if r.status_code == 200:
                return r.json()
            print(f"  {d} pagina {n}: HTTP {r.status_code}", file=sys.stderr)
        except Exception as e:  # noqa: BLE001
            print(f"  {d} pagina {n}: {e}", file=sys.stderr)
        time.sleep(5 * (prova + 1))
    return None


def sezioni(av):
    for t in av.get("templates") or []:
        tp = (t or {}).get("template") or {}
        yield tp.get("metadata") or {}, tp.get("sections") or []


def riduci(av, com):
    """Un avviso ANAC → una riga compatta, oppure None se non è in Campania o non interessa lo studio."""
    meta, sa, items, link = {}, [], [], ""
    for m, secs in sezioni(av):
        meta = meta or m
        for s in secs:
            f = s.get("fields") or {}
            for x in f.get("soggetti_sa") or []:
                if x.get("denominazione_amministrazione"):
                    sa.append(x["denominazione_amministrazione"].strip())
            link = link or f.get("documenti_di_gara_link") or ""
            items += [i for i in (s.get("items") or []) if isinstance(i, dict)]
    prov, luogo = "", ""
    for i in items:
        c = norm(i.get("luogo_istat"))
        if c in com:
            prov, luogo = com[c], (i.get("luogo_istat") or "").title()
            break
        nu = NUTS.get(norm(i.get("luogo_nuts")))
        if nu:
            prov, luogo = nu, (i.get("luogo_nuts") or "")
            break
    if not prov:
        testo = " ".join(sa) + " " + (meta.get("titolo") or meta.get("descrizione") or "")
        m = re.search(r"\((CE|NA|BN|AV|SA)\)", testo)
        if m:
            prov = m.group(1)
    if not prov:
        return None
    desc = (meta.get("titolo") or meta.get("descrizione") or (items[0].get("descrizione") if items else "") or "").strip()
    nat = next((i.get("natura_principale") for i in items if i.get("natura_principale")), "")
    cpv = next((i.get("cpv") for i in items if i.get("cpv")), "")
    if nat != "Lavori" and not TECNICI.search(desc + " " + str(cpv)):
        return None
    agg = []
    for i in items:
        for a in (i.get("aggiudicatari") or []) + (i.get("aggiudicatari_ad") or []):
            for s in a.get("soggetti") or []:
                if s.get("denominazione"):
                    cf = str(s.get("codice_fiscale") or "").strip().upper()
                    # privacy: si tiene solo il codice delle imprese (11 cifre); quello personale dei professionisti no
                    agg.append({"cf": cf if re.fullmatch(r"\d{11}", cf) else "", "n": s["denominazione"].strip()[:120], "imp": a.get("importo")})
    val = 0
    for i in items:
        v = i.get("valore_offerta_vincente") or i.get("valore_affidamento") or i.get("valore_complessivo_stimato") or 0
        try:
            val += float(v)
        except (TypeError, ValueError):
            pass
    cat = sorted({c.get("codice", "").strip() for i in items for c in (i.get("categorie") or []) if c.get("codice")})
    t = TIPO.get(av.get("tipologia") or "", "altro")
    # fuori dalla provincia di Caserta gli affidamenti diretti piccoli sono tanti: si tengono solo lavori o da 40.000 euro in su
    if prov != "CE" and t in ("affidamento", "inhouse", "modifica") and nat != "Lavori" and val < 40000:
        return None
    return {
        "id": av.get("idAvviso"), "t": t, "d": (av.get("dataPubblicazione") or "")[:10],
        "scad": (av.get("dataScadenza") or "")[:10], "sa": sa[:3], "desc": re.sub(r"\s+", " ", desc)[:320],
        "cig": [i.get("cig") for i in items if i.get("cig")][:5], "nat": nat or "", "cpv": str(cpv)[:90],
        "val": round(val, 2) if val else None, "luogo": luogo, "prov": prov, "agg": agg[:6], "cat": cat[:6],
        "link": (link or meta.get("link_eform_ted") or "")[:300], "rett": av.get("tipo") == "rettifica",
    }


def main():
    out = DATA / "appalti.json"
    try:
        vecchio = json.loads(out.read_text("utf-8"))
    except Exception:
        vecchio = {"avvisi": []}
    com = comuni_campania()
    if len(com) < 400:
        print(f"Elenco comuni della Campania troppo corto ({len(com)}): esco senza toccare nulla", file=sys.stderr)
        return 1
    giorni = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    oggi = datetime.now(timezone.utc).date()
    nuovi, letti, errori = [], 0, 0
    for k in range(giorni, -1, -1):
        g = oggi - timedelta(days=k)
        n = 0
        while True:
            d = pagina(g, n)
            if d is None:
                errori += 1
                break
            for av in d.get("content") or []:
                letti += 1
                if av.get("oscurato") or av.get("attivo") is False:
                    continue
                r = riduci(av, com)
                if r and r["id"]:
                    nuovi.append(r)
            if d.get("last", True) or n > 40:
                break
            n += 1
            time.sleep(1)
        print(f"{g}: letti finora {letti}, tenuti {len(nuovi)}")
    if letti == 0:
        print("Nessun avviso letto: la fonte non risponde, non sovrascrivo nulla", file=sys.stderr)
        return 1
    per = {a["id"]: a for a in vecchio.get("avvisi") or []}
    for a in nuovi:
        per[a["id"]] = a
    lim = (oggi - timedelta(days=GIORNI_TIENI)).isoformat()
    tutti = sorted((a for a in per.values() if a.get("d", "") >= lim), key=lambda a: a.get("d", ""), reverse=True)[:MAX_AVVISI]
    dati = {"aggiornato": ora(), "fonte": "ANAC - Piattaforma di Pubblicità Legale (pubblicitalegale.anticorruzione.it)",
            "nota": "Campania, lavori e servizi tecnici, ultimi 90 giorni. Dati ufficiali ANAC «non verificati» dalla piattaforma: per gli atti fa fede la stazione appaltante.",
            "letti_ultimo_giro": letti, "errori_ultimo_giro": errori, "avvisi": tutti}
    out.write_text(json.dumps(dati, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"Scritti {len(tutti)} avvisi ({len(nuovi)} da questo giro, {errori} pagine non lette)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
