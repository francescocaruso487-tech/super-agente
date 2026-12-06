"""Manda una notifica di prova per canale (📰 Notizie e 🏢 Studio) nel formato unico. Si lancia a mano da GitHub Actions."""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from notifica import APP, invia, scheda  # noqa: E402

notizie = os.environ.get("NTFY_TOPIC")
studio = json.load(open(os.path.join(os.path.dirname(__file__), "..", "docs", "data", "catasto", "config.json"))).get("topic_avvisi")
invia(notizie, scheda("prova", "canale 📰 Notizie", ["Qui arrivano rassegna, novità ufficiali, norme modificate, scadenze, bandi e la riunione del lunedì.",
      "Tocca la notifica per aprire la fonte, oppure «📱 Apri nell'app»."], link="https://www.gazzettaufficiale.it", fonte="Super Agente · prova"))
p = scheda("prova", "canale 🏢 Studio", ["Qui arrivano solo le tue pratiche: 🌙 soluzioni migliori trovate dai tecnici, 💰 vantaggi per i clienti, 📣 novità su una pratica.",
      "👉 Tocca la notifica per aprire lo Studio nell'app."], vai="studio", fonte="Super Agente · prova")
invia(studio, p)
print("prove inviate")
