"""Formato UNICO delle notifiche ntfy (canale 📰 Notizie e canale 🏢 Studio), uguale nell'app e nel Worker.

Titolo:  «<emoji> <Tipo> · <oggetto>»
Testo:   riga principale, eventuali punti «• …», eventuale «👉 cosa fare», ultima riga «— fonte o chi · data»
Tocco:   apre la fonte (notizie) o la pratica nell'app (studio); pulsanti «🔗 Leggi la fonte» e «📱 Apri nell'app».
"""
import os

import requests

APP = os.environ.get("APP_URL") or "https://francescocaruso487-tech.github.io/super-agente/"
TIPI = {
    "notizia": ("📰", "Notizia", "newspaper"),
    "ufficiale": ("🏛️", "Ufficiale", "classical_building"),
    "tech": ("📱", "Tecnologia", "iphone"),
    "novita": ("📰", "Novità", "newspaper"),
    "norma": ("⚖️", "Norma modificata", "scales"),
    "bando": ("💶", "Bando", "moneybag"),
    "gare": ("📋", "Gare", "clipboard"),
    "scadenze": ("⏰", "Scadenze", "alarm_clock"),
    "buongiorno": ("☀️", "Buongiorno", "sunrise"),
    "riunione": ("🗣️", "Riunione", "speaking_head"),
    "auto": ("🚗", "Offerta auto", "red_car"),
    "atto": ("📍", "Gazzetta · Campania", "round_pushpin"),
    "sentinella": ("🛰️", "Sentinella", "satellite"),
    "prova": ("🔔", "Prova", "bell"),
    "controllo": ("🛠️", "Controllo app", "hammer_and_wrench"),
    "amico": ("🤝", "Amico di fiducia", "handshake"),
}


def scheda(tipo, oggetto, righe=(), link=None, vai=None, prio=3, fonte=None):
    em, nome, tag = TIPI.get(tipo, TIPI["notizia"])
    oggetto = " ".join(str(oggetto or "").split())
    titolo = f"{em} {nome} · {oggetto}" if oggetto else f"{em} {nome}"
    if len(titolo) > 110:
        titolo = titolo[:109].rstrip() + "…"
    corpo = [" ".join(str(r).split()) if not str(r).startswith("•") else str(r).strip() for r in righe if r and str(r).strip()]
    if fonte:
        corpo.append(f"— {fonte}")
    msg = "\n".join(corpo) or oggetto
    while len(msg.encode()) > 3000 and "\n" in msg:
        msg = msg.rsplit("\n", 1)[0]
    app = APP + (f"?vai={vai}" if vai else "")
    azioni = ([{"action": "view", "label": "🔗 Leggi la fonte", "url": link, "clear": True}] if link else []) + [{"action": "view", "label": "📱 Apri nell'app", "url": app, "clear": True}]
    return {"title": titolo, "message": msg[:3000], "tags": [tag], "priority": prio, "click": link or app, "actions": azioni}


def invia(topic, payload):
    # v347: ntfy dei contenuti (notizie, bandi, norme...) spento di serie: gli avvisi vanno su Telegram e notifiche dell'app.
    # Si riaccende impostando la variabile del repository NTFY_ATTIVO = 1 (Settings > Variables). I workflow tecnici (controllo, salute, ponte) non lo usano.
    if os.environ.get("NTFY_CONTENUTI") == "spento":
        print("[ntfy spento] ", payload.get("title", "")[:80])
        return False
    if not topic:
        print("[prova]", payload["title"], "|", payload["message"][:200])
        return False
    try:
        r = requests.post("https://ntfy.sh/", json=dict(payload, topic=topic), timeout=20)
        r.raise_for_status()
        return True
    except Exception as e:  # noqa: BLE001
        print("ntfy:", type(e).__name__)
        return False
