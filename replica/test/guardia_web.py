# Test contro le ricadute (idea «ai-regression-testing» di ECC): la ricerca web nei lavori automatici NON deve mai sparire.
# Nasce dall'errore della v173, che l'aveva tolta per risparmiare Gemini. Si lancia senza browser: python3 replica/test/guardia_web.py
import re, sys, pathlib
DOCS = pathlib.Path(__file__).resolve().parents[2] / "docs"
# assistenti.js è spezzato in pezzi ass-*.js: la guardia legge tutti (le funzioni cambiano file, non regole)
JS = "\n".join(f.read_text(encoding="utf-8") for f in [DOCS / "assistenti.js"] + sorted(DOCS.glob("ass-*.js")))
def corpo(nome):
    m = re.search(r"\n  (?:async )?function " + re.escape(nome) + r"\(", JS)
    if not m: return ""
    fine = re.search(r"\n  (?:async )?function \w+\(|\n  // ----------", JS[m.end():])
    return JS[m.start(): m.end() + (fine.start() if fine else 20000)]
LAVORI = {  # lavoro automatico -> perché deve verificare sul web
    "avvisoAuto": "avvisi sulle pratiche quando esce una novità",
    "avvisoNovita": "avviso in chat sulla pratica aperta",
    "vantaggi": "scheda Vantaggi (bonus, agevolazioni)",
    "studioQuotidiano": "studio quotidiano e riunione del caffè",
    "autoApprendimento": "apprendimento automatico delle competenze",
    "doppioControllo": "doppio controllo dei fatti",
    "cervelloFunzionario": "prova del funzionario prima della presentazione",
    "studiaAmico": "amico di fiducia di ogni cliente (bonus, risparmi, scadenze)",
}
errori = []
for f, cosa in LAVORI.items():
    b = corpo(f)
    if not b: errori.append(f"{f}: funzione sparita ({cosa})"); continue
    if not re.search(r"\bweb:\s*true\b", b): errori.append(f"{f}: non chiede più la ricerca web ({cosa})")
    if re.search(r"webFacoltativo:\s*true", b): errori.append(f"{f}: ricerca web resa facoltativa ({cosa})")
g = corpo("rispondiGemini")
if "else primaRis = false" not in g: errori.append("rispondiGemini: senza risultati web gratuiti non passa più a Gemini con la sua ricerca web")
if "cercaWeb(" not in g: errori.append("rispondiGemini: le IA gratuite non ricevono più i risultati della ricerca web")
if "google_search" not in corpo("provaGemini"): errori.append("provaGemini: Gemini non usa più la ricerca Google")
if not re.search(r"\(opz\.novita \|\| opz\.doppio\)", JS): errori.append("invia: il doppio controllo automatico sugli avvisi è sparito")
for e in errori: print("NO ", e)
print("OK: la verifica sul web è presente in tutti i lavori automatici" if not errori else f"{len(errori)} problemi"); sys.exit(1 if errori else 0)
