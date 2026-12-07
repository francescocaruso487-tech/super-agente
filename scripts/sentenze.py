"""⚖️ Sentenze del TAR Campania e del Consiglio di Stato su edilizia, urbanistica e dintorni (v200).

Idea presa da SimonBerg255/gov-it-legal-mcp (MIT): i dati aperti di OpenGA (openga.giustizia-amministrativa.it,
catalogo CKAN con un file JSON all'anno per ogni sede) e il testo delle sentenze dal portale della Giustizia amministrativa.

Ogni giorno:
  1. legge i metadati delle sentenze di TAR Napoli, TAR Salerno e Consiglio di Stato (anno in corso e precedente);
  2. tiene quelle che riguardano il lavoro dello studio (abusi, demolizioni, sanatorie, permessi, SCIA/CILA, distanze,
     vincoli, espropri, oneri, agibilità, appalti di lavori, antincendio…);
  3. per le nuove scarica il testo e ne prende il dispositivo (P.Q.M.) e un estratto della motivazione;
  4. salva docs/data/sentenze.json. L'app le unisce alle notizie: i tecnici le citano, le abbinano alle pratiche aperte
     e avvisano quando una sentenza tocca una pratica.
"""
import datetime as dt
import html
import json
import os
import re
import sys
import time

import requests

OUT = "docs/data/sentenze.json"
OPENGA = "https://openga.giustizia-amministrativa.it"
MDP = "https://mdp.giustizia-amministrativa.it/visualizzah2/"
UA = {"User-Agent": "Mozilla/5.0 (rassegna-bot; dati aperti OpenGA)"}
SEDI = [  # pacchetto OpenGA, nome breve, codice del portale
    ("tar-campania-napoli-sentenze", "TAR Campania · Napoli", "tar_na"),
    ("tar-campania-salerno-sentenze", "TAR Campania · Salerno", "tar_sa"),
    ("cds-sentenze", "Consiglio di Stato", "cds"),
]
TEMI = [
    ("abusi", r"abus|demoli|ripristino dello stato|acquisizione gratuita|sanzion\w* edili|ordinanza di (demolizione|ripristino)"),
    ("sanatoria", r"sanatori|condono|accertamento di conformit|36.?bis|salva.?casa|L\.?\s?47/85|724/94|326/2003"),
    ("titoli", r"permesso di costruire|concessione edilizia|s\.?c\.?i\.?a|c\.?i\.?l\.?a|d\.?i\.?a\b|titolo edilizio|agibilit|abitabilit|cambio di destinazione|mutamento di destinazione"),
    ("urbanistica", r"urbanistic|p\.?u\.?c\b|piano regolatore|p\.?r\.?g|lottizza|piano attuativo|standard|zona agricola|distanz|altezz|volumetri|cubatur"),
    ("vincoli", r"paesaggistic|vincol|soprintendenz|beni culturali|d\.?lgs\.? 42/2004|idrogeolog|p\.?a\.?i\b|parco|rischio sismico|sismic"),
    ("oneri", r"oneri (di urbanizzazione|concessori)|contributo di costruzione|costo di costruzione|monetizzazion"),
    ("espropri", r"espropri|occupazione (acquisitiva|sine titulo|illegittima)|42.?bis|indennit\w* di esproprio|pubblica utilit"),
    ("appalti", r"appalt\w* (di )?lavori|lavori pubblici|aggiudicazion|esclusione dalla gara|soccorso istruttorio|d\.?lgs\.? 36/2023|codice dei contratti|s\.?o\.?a\b"),
    ("antincendio", r"antincendio|prevenzione incendi|vigili del fuoco|c\.?p\.?i\b"),
    ("ambiente", r"rifiuti|bonifica|a\.?u\.?a\b|scarichi|emissioni|terre e rocce|impatto ambientale|v\.?i\.?a\b|fotovoltaic|eolic|rinnovabil"),
    ("commercio", r"s\.?u\.?a\.?p|attivit\w* commercial|insegn|dehors|occupazione di suolo pubblico|esercizi? pubblic"),
    ("condominio", r"condomin|servit|confin"),
]
RX = [(t, re.compile(r, re.I)) for t, r in TEMI]


def leggi_vecchio():
    try:
        with open(OUT, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"sentenze": []}


def record_openga(pkg, anno, s):
    r = s.get(f"{OPENGA}/api/3/action/package_show", params={"id": pkg}, timeout=30)
    r.raise_for_status()
    res = [x for x in r.json()["result"].get("resources", []) if (x.get("format") or "").upper() == "JSON"]
    giusta = [x for x in res if str(anno) in (x.get("url", "") + x.get("name", ""))]
    if not giusta:
        return []
    d = s.get(giusta[0]["url"], timeout=180)
    d.raise_for_status()
    j = d.json()
    if isinstance(j, dict):
        j = j.get("data") or j.get("records") or []
    return j if isinstance(j, list) else []


def data_iso(x):
    x = str(x or "").strip()
    for f in ("%Y-%m-%d", "%d/%m/%Y", "%Y-%m-%dT%H:%M:%S", "%d-%m-%Y", "%Y%m%d"):
        try:
            return dt.datetime.strptime(x[: len(dt.datetime.now().strftime(f))], f).date().isoformat()
        except Exception:
            pass
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", x)
    return m.group(0) if m else ""


def testo_sentenza(schema, nrg, num, s):
    """Dispositivo ed estratto della motivazione dal portale (il nome del file cambia: si provano i suffissi noti)."""
    suff = ["_11", "_01", "_00", "_20"] if schema == "cds" else ["_01", "_11", "_00", "_20"]
    for x in suff:
        url = f"{MDP}?nodeRef=&schema={schema}&nrg={nrg}&nomeFile={num}{x}.html&subDir=Provvedimenti"
        try:
            r = s.get(url, timeout=30)
        except Exception:
            continue
        if r.status_code != 200 or len(r.text) < 2000 or not re.search(r"P\.\s?Q\.\s?M|DIRITTO|FATTO", r.text):
            continue
        t = re.sub(r"<(script|style)[\s\S]*?</\1>", " ", r.text)
        t = html.unescape(re.sub(r"<[^>]+>", "\n", t))
        t = re.sub(r"[ \t\r]+", " ", t)
        t = re.sub(r"\n\s*\n+", "\n", t).strip()
        up = t.upper()
        pqm = max(up.rfind("P.Q.M"), up.rfind("P. Q. M"))
        disp = re.sub(r"\s+", " ", t[pqm:pqm + 900]).strip() if pqm > 0 else ""
        dir_ = up.find("DIRITTO")
        corpo = t[dir_ + 7:pqm] if dir_ > 0 and pqm > dir_ else t[: pqm if pqm > 0 else 4000]
        # il passaggio più utile è di solito dove il giudice enuncia il principio
        frasi = re.split(r"(?<=[.;])\s+", re.sub(r"\s+", " ", corpo))
        chiave = [f for f in frasi if re.search(r"(principio|orientamento|consolidat|giurisprudenza|ne consegue|pertanto|va affermato|deve ritenersi|è illegittim|è legittim)", f, re.I)]
        estr = " ".join((chiave or frasi)[:4])[:900]
        return {"disp": disp, "estratto": estr, "url": url}
    return None


def main():
    s = requests.Session()
    s.headers.update(UA)
    vecchio = leggi_vecchio()
    noti = {x["id"]: x for x in vecchio.get("sentenze", [])}
    oggi = dt.date.today()
    anni = [oggi.year, oggi.year - 1]
    tutte = []
    errori = []
    for pkg, nome, schema in SEDI:
        for anno in anni:
            try:
                recs = record_openga(pkg, anno, s)
            except Exception as e:
                errori.append(f"{pkg} {anno}: {e}")
                continue
            for r in recs:
                ogg = " ".join(str(r.get("OGGETTO_RICORSO") or "").split())
                temi = [t for t, rx in RX if rx.search(ogg)]
                if not temi:
                    continue
                d = data_iso(r.get("DATA_PUBBLICAZIONE"))
                if not d or (oggi - dt.date.fromisoformat(d)).days > 400:
                    continue
                num, nrg = str(r.get("NUMERO_PROVVEDIMENTO") or "").strip(), str(r.get("NUMERO_RICORSO") or "").strip()
                if not num:
                    continue
                sid = f"{schema}-{num}-{d[:4]}"
                tutte.append({
                    "id": sid, "sede": nome, "schema": schema, "sez": str(r.get("NOME_SEZIONE") or "").strip(),
                    "num": num, "nrg": nrg, "data": d, "tipo": str(r.get("TIPO_PROVVEDIMENTO") or "Sentenza").strip().capitalize(),
                    "esito": str(r.get("ESITO_PROVVEDIMENTO") or "").strip().capitalize(), "oggetto": ogg[:400], "temi": temi,
                })
            time.sleep(1)
    if not tutte and not noti:
        print("Nessuna sentenza letta:", errori)
        sys.exit(0 if errori else 1)
    tutte.sort(key=lambda x: x["data"], reverse=True)
    # le sentenze già viste tengono il testo già scaricato
    visti = set()
    out = []
    for x in tutte:
        if x["id"] in visti:
            continue
        visti.add(x["id"])
        old = noti.get(x["id"]) or {}
        for k in ("disp", "estratto", "link", "nuova"):
            if k in old:
                x[k] = old[k]
        out.append(x)
    out = out[:400] or list(noti.values())
    # testo per le nuove (al massimo 40 a giro, per non pesare sul portale)
    fatte = 0
    for x in out:
        if fatte >= 40:
            break
        if "disp" in x:
            continue
        x["nuova"] = oggi.isoformat()
        t = None
        if x.get("nrg"):
            try:
                t = testo_sentenza(x["schema"], x["nrg"], x["num"], s)
            except Exception:
                t = None
            time.sleep(1.5)
        fatte += 1
        x["disp"] = (t or {}).get("disp", "")
        x["estratto"] = (t or {}).get("estratto", "")
        if t:
            x["link"] = t["url"]
    for x in out:
        x.setdefault("link", f"https://www.giustizia-amministrativa.it/web/guest/dcsnprr?searchtextProvvedimenti={x['num']}")
    dati = {"aggiornato": dt.datetime.utcnow().replace(microsecond=0).isoformat() + "Z", "fonte": "OpenGA e portale della Giustizia amministrativa (dati aperti)", "errori": errori[:10], "sentenze": out}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(dati, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Sentenze salvate: {len(out)} (testo scaricato per {fatte} nuove). Errori: {len(errori)}")


if __name__ == "__main__":
    main()
