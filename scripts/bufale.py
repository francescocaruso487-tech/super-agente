"""🛡️ Cervello ANTI-BUFALA (v207): controlla ogni notizia prima che arrivi ai tecnici.

Regole semplici, senza IA (gratis e veloci), UGUALI a quelle dell'app (docs/assistenti.js, funzione dubbia()):
- uscita il 1° aprile da una fonte non ufficiale → può essere un pesce d'aprile;
- il titolo parla di bufala, notizia falsa o smentita;
- almeno due segnali di toni sensazionali («senza precedenti», «in 180 secondi», «rivoluzione»…) da fonte non ufficiale;
- in più (solo come motivo aggiuntivo, mai da solo): cita un decreto recente che non si trova in Gazzetta né su Normattiva.
Le notizie dubbie restano nell'archivio con il campo «dubbia» (il motivo): l'app le mostra con l'avviso e i tecnici non le usano.

Scrive anche docs/data/ultime.json: le notizie di edilizia degli ultimi 3 giorni in forma leggera, per lo SMISTATORE
del Worker Cloudflare (il piano gratuito ha pochissimo tempo di calcolo: news.json pesa diversi MB, questo poche decine di KB).
"""
import re
from datetime import datetime, timedelta, timezone

RX_PAROLE = re.compile(r"pesce d.aprile|\bbufal|notizia falsa|\bsmentit", re.I)
RX_SENS = [re.compile(x, re.I) for x in (
    r"senza precedenti", r"rivoluzion", r"clamoros", r"incredibil", r"\bin \d+ (secondi|minuti)\b", r"\baddio (a|al|alla|ai|agli)\b",
    r"\bchoc\b|\bshock\b", r"mai vist", r"miracol", r"\bsvolta storica\b", r"tutti (devono|dovranno)", r"\bgratis per tutti\b",
)]
RX_ATTO = re.compile(r"\b(d\.?\s?p\.?\s?c\.?\s?m\.?|d\.?\s?l\.?|d\.?\s?lgs\.?|decreto(?:-legge| legislativo| ministeriale)?|d\.?\s?m\.?)\s+(?:\d{1,2}\s+[a-zà-ù]+\s+)?(20\d\d),?\s*n\.?\s*(\d{1,4})", re.I)


def _data(n):
    return str(n.get("pubblicata") or n.get("visto") or "")[:10]


def dubbia(n, atti_noti=None):
    """Ritorna il motivo (frase breve) se la notizia è dubbia, altrimenti stringa vuota."""
    if n.get("tipo") == "ufficiale":
        return ""
    t = f"{n.get('titolo', '')} {n.get('sintesi', '')}"
    motivi = []
    if _data(n)[5:10] == "04-01":
        motivi.append("uscita il 1° aprile: può essere un pesce d'aprile")
    if RX_PAROLE.search(n.get("titolo", "")):
        motivi.append("il titolo parla di bufala o smentita")
    sens = sum(1 for r in RX_SENS if r.search(t))
    if sens >= 2:
        motivi.append("toni sensazionali")
    if motivi and atti_noti is not None:
        for m in RX_ATTO.finditer(t):
            anno, num = m.group(2), m.group(3)
            if f"{num}/{anno}" not in atti_noti:
                motivi.append(f"cita un atto (n. {num}/{anno}) che non trovo in Gazzetta né su Normattiva")
                break
    return "; ".join(motivi)


def atti_noti(norme_doc, atti_doc):
    """Numeri «n/anno» degli atti conosciuti (registro Normattiva + Gazzetta Ufficiale raccolta dal bot)."""
    out = set()
    for k in (norme_doc or {}).get("norme", {}):
        m = re.search(r"(\d{1,4})/(\d{4})$", k)
        if m:
            out.add(f"{m.group(1)}/{m.group(2)}")
    for a in (atti_doc or {}).get("atti", []):
        m = re.search(r"(\d{1,2}\s+[a-zà-ù]+\s+)?(\d{4}),?\s*n\.\s*(\d{1,4})", a.get("titolo", ""), re.I)
        if m:
            out.add(f"{m.group(3)}/{m.group(2)}")
    return out


def ultime(notizie, ora=None, giorni=3, massimo=250):
    """Le notizie di edilizia degli ultimi giorni, leggere, per lo smistatore del Worker."""
    ora = ora or datetime.now(timezone.utc)
    da = (ora - timedelta(days=giorni)).isoformat()[:19]
    out = []
    for n in notizie:
        if (n.get("nicchia") or "edilizia") != "edilizia":
            continue
        d = str(n.get("pubblicata") or n.get("visto") or "")
        if d[:19] < da:
            continue
        out.append({"id": n["id"], "t": n.get("titolo", "")[:200], "s": (n.get("sintesi") or "")[:160], "u": n.get("link", ""),
                    "f": n.get("fonte_nome", ""), "d": d[:10], "uff": n.get("tipo") == "ufficiale" or bool(n.get("normativa")),
                    "l": n.get("luogo") or "", "dub": n.get("dubbia", "")})
        if len(out) >= massimo:
            break
    return out
