"""🤖 Agenti del bot: leggono notizie, anteprime e registro norme e mandano avvisi sul telefono
anche ad app chiusa (app gratuita ntfy, canale topic_avvisi in docs/data/catasto/config.json).

  📰 Notizie   – novità ufficiali/normative delle ultime ore, raggruppate per materia
  ⚖️ Norme     – norme del registro modificate negli ultimi giorni (da Normattiva)
  ⏰ Scadenze  – scadenze ricavate dagli articoli nei prossimi 15 giorni + calendario .ics
  💶 Bandi     – bandi, contributi e incentivi appena usciti
  🗣️ Riunione  – il lunedì un riepilogo della settimana

Nessuna IA: solo regole, così è gratis e non consuma domande. Non ripete gli avvisi già mandati.
"""
import datetime as dt
import json, os
import re

import requests

CFG = "docs/data/catasto/config.json"
NEWS = "docs/data/news.json"
ANT = "docs/data/anteprime.json"
NORME = "docs/data/norme.json"
STATO = "docs/data/agenti.json"
ICS = "docs/data/scadenze.ics"
APP = "https://francescocaruso487-tech.github.io/super-agente/"
RX_BANDO = re.compile(r"\bband[oi]\b|contribut|incentiv|finanziament|fondo perduto|voucher|agevolaz|credito d.imposta|avviso pubblico", re.I)


def carica(p, d):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return d


def manda(topic, titolo, testo, tag, prio=3, link=APP):
    if not topic:
        print("[prova]", titolo, "|", testo[:200])
        return
    try:
        requests.post(f"https://ntfy.sh/{topic}", data=testo.encode("utf-8")[:3800],
                      headers={"Title": titolo.encode("utf-8"), "Tags": tag, "Priority": str(prio), "Click": link}, timeout=20)
    except Exception as e:  # noqa: BLE001
        print("ntfy:", e)


def quando(n):
    try:
        return dt.datetime.fromisoformat((n.get("pubblicata") or n.get("visto")).replace("Z", "+00:00"))
    except Exception:
        return dt.datetime(2000, 1, 1, tzinfo=dt.timezone.utc)


def main():
    # 6/12: le notizie vanno sul canale NOTIZIE (secret NTFY_TOPIC, lo stesso della rassegna); topic_avvisi resta solo per lo STUDIO
    topic = os.environ.get("NTFY_TOPIC") or carica(CFG, {}).get("topic_avvisi")
    st = carica(STATO, {"inviati": [], "settimana": ""})
    inv = set(st.get("inviati", []))
    ora = dt.datetime.now(dt.timezone.utc)
    news = [n for n in carica(NEWS, {}).get("notizie", []) if n.get("nicchia") in (None, "edilizia")]
    ant = carica(ANT, {})
    nuovi = []

    # 📰 notizie ufficiali / normative delle ultime 30 ore
    rec = [n for n in news if (ora - quando(n)).total_seconds() < 30 * 3600 and (n.get("normativa") or n.get("tipo") == "ufficiale") and "n:" + n["id"] not in inv]
    if rec:
        rec.sort(key=quando, reverse=True)
        righe = [f"• {n['titolo'][:140]} ({n.get('fonte_nome', '')})" for n in rec[:6]]
        manda(topic, f"📰 {len(rec)} novità ufficiali", "\n".join(righe) + ("\n…e altre" if len(rec) > 6 else ""), "newspaper", 3)
        nuovi += ["n:" + n["id"] for n in rec]

    # 💶 bandi e contributi
    ban = [n for n in news if (ora - quando(n)).total_seconds() < 48 * 3600 and RX_BANDO.search(n["titolo"]) and "b:" + n["id"] not in inv]
    for n in ban[:4]:
        a = ant.get(n["id"], {})
        extra = " · ".join([*(a.get("euro") or [])[:1], *[f"{x['c']} {x['d']}" for x in (a.get("scad") or [])[:1]]])
        manda(topic, "💶 Bando / contributo", f"{n['titolo'][:200]}\n{n.get('fonte_nome', '')}{' · ' + extra if extra else ''}", "moneybag", 4, n.get("link") or APP)
        nuovi.append("b:" + n["id"])

    # ⚖️ norme modificate negli ultimi 3 giorni
    for k, v in carica(NORME, {}).get("norme", {}).items():
        u = v.get("ultima") or {}
        try:
            g = (ora.date() - dt.date.fromisoformat(u.get("d", "2000-01-01"))).days
        except Exception:
            continue
        chiave = f"m:{k}:{u.get('d')}"
        if g <= 3 and chiave not in inv:
            art = ", ".join((u.get("art") or [])[:6])
            manda(topic, f"⚖️ Modificata: {v.get('breve')}", f"{v.get('nome', '')}\nCon {u.get('atto', '')} (G.U. {u.get('d')}){': ' + art if art else ''}.\nControlla i documenti che la citano.", "scales", 4, v.get("url") or APP)
            nuovi.append(chiave)

    # ⏰ scadenze nei prossimi 15 giorni + calendario
    eventi = []
    for n in news:
        for x in (ant.get(n["id"], {}).get("scad") or []):
            try:
                d = dt.date.fromisoformat(x["d"])
            except Exception:
                continue
            if d >= ora.date():
                eventi.append((d, n, x))
    eventi.sort(key=lambda e: e[0])
    vicine = [e for e in eventi if (e[0] - ora.date()).days <= 15 and f"s:{e[1]['id']}:{e[0]}" not in inv]
    if vicine:
        manda(topic, f"⏰ {len(vicine)} scadenze nei prossimi 15 giorni", "\n".join(f"• {d.strftime('%d/%m')} – {n['titolo'][:120]}" for d, n, _ in vicine[:8]), "alarm_clock", 4)
        nuovi += [f"s:{n['id']}:{d}" for d, n, _ in vicine]
    ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rassegna//Scadenze//IT", "X-WR-CALNAME:Scadenze dalle notizie"]
    for d, n, x in eventi[:150]:
        t = re.sub(r"[,;\\]", " ", n["titolo"])[:150]
        ics += ["BEGIN:VEVENT", f"UID:{n['id']}-{d:%Y%m%d}@rassegna", f"DTSTAMP:{ora:%Y%m%dT%H%M%SZ}", f"DTSTART;VALUE=DATE:{d:%Y%m%d}",
                f"SUMMARY:⏰ {t}", f"DESCRIPTION:{x['c']} {d:%d/%m/%Y} – {n.get('fonte_nome', '')} {n.get('link', '')}", "END:VEVENT"]
    ics.append("END:VCALENDAR")
    open(ICS, "w", encoding="utf-8").write("\r\n".join(ics) + "\r\n")

    # 🗣️ riunione settimanale (lunedì)
    sett = ora.strftime("%G-W%V")
    if ora.weekday() == 0 and st.get("settimana") != sett:
        w = [n for n in news if (ora - quando(n)).days < 7]
        uff = sum(1 for n in w if n.get("normativa") or n.get("tipo") == "ufficiale")
        nb = sum(1 for n in w if RX_BANDO.search(n["titolo"]))
        nm = sum(1 for v in carica(NORME, {}).get("norme", {}).values() if (v.get("ultima") or {}).get("d", "") >= (ora.date() - dt.timedelta(days=7)).isoformat())
        manda(topic, "🗣️ Riunione della settimana", f"Ultimi 7 giorni: {len(w)} notizie, {uff} ufficiali, {nb} bandi, {nm} norme modificate, {len([e for e in eventi if (e[0] - ora.date()).days <= 30])} scadenze entro 30 giorni.\nApri lo Studio: il punto della settimana è pronto.", "calendar", 3)
        st["settimana"] = sett

    st["inviati"] = (st.get("inviati", []) + nuovi)[-3000:]
    st["aggiornato"] = ora.isoformat(timespec="minutes")
    json.dump(st, open(STATO, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("avvisi:", len(nuovi))


if __name__ == "__main__":
    main()
