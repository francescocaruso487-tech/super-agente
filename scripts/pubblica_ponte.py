# v215 — pubblica da solo il codice del ponte (replica/ponte-cloudflare.js) sul Worker Cloudflare di Francesco.
# Prima andava copiato e incollato a mano dal telefono (120 mila caratteri: l'editor di Cloudflare si bloccava).
# Lo lancia il workflow «Aggiorna il ponte» a ogni modifica del file su main. Gratis (API di Cloudflare, piano gratuito).
# Segreti di GitHub (li mette Francesco una volta sola): CF_API_TOKEN (modello «Edit Cloudflare Workers»); facoltativi
# CF_ACCOUNT_ID (se manca lo trova da solo, se il permesso vede un solo account) e CF_WORKER (nome del Worker, di solito «ponte»).
# Sicurezza: legge prima le impostazioni del Worker e TIENE tutti i collegamenti (KV STUDIO, IA, Browser, segreti) e la data
# di compatibilità; gli orari (Cron) sono a parte e non si toccano. Dopo l'invio controlla che il ponte risponda come prima.
import json, os, sys, urllib.request, urllib.error, uuid

API = os.environ.get("CF_API", "https://api.cloudflare.com/client/v4").rstrip("/")
TOKEN, CONTO = os.environ.get("CF_API_TOKEN", "").strip(), os.environ.get("CF_ACCOUNT_ID", "").strip()
NOME = os.environ.get("CF_WORKER", "").strip() or "ponte"
FILE = os.path.join(os.path.dirname(__file__), "..", "replica", "ponte-cloudflare.js")
# impostazioni del Worker da ricopiare uguali (se non si mandano, Cloudflare le rimetterebbe di base)
TIENI = ["compatibility_date", "compatibility_flags", "observability", "placement", "tail_consumers", "logpush"]


def chiama(metodo, percorso, corpo=None, tipo=None):
    req = urllib.request.Request(API + percorso, data=corpo, method=metodo, headers={"Authorization": "Bearer " + TOKEN, **({"Content-Type": tipo} if tipo else {})})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except ValueError: return e.code, {}


def errori(j): return "; ".join(str(x.get("message", x)) for x in (j.get("errors") or [])) or "risposta senza dettagli"


def stato_ponte(url):
    """Come risponde il ponte all'indirizzo principale (ufficio = memoria KV collegata, ai, browser)."""
    if not url: return None
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "super-agente-pubblica-ponte"}), timeout=30) as r: return json.loads(r.read())
    except Exception as e: return {"errore": str(e)[:200]}


def trova_conto():
    """Senza CF_ACCOUNT_ID: chiede a Cloudflare quali account vede il permesso (di solito uno solo)."""
    s, j = chiama("GET", "/accounts?per_page=50")
    L = [a.get("id") for a in (j.get("result") or []) if a.get("id")] if s == 200 else []
    if len(L) == 1: return L[0], ""
    return "", (f"il permesso vede {len(L)} account: aggiungi il segreto CF_ACCOUNT_ID" if L else f"non trovo l'account ({s}): {errori(j)}")


def main():
    global CONTO
    if not TOKEN:
        print("Aggiornamento automatico del ponte non ancora acceso (manca il segreto CF_API_TOKEN): salto.")
        return 0
    if not CONTO:
        CONTO, perche = trova_conto()
        if not CONTO: print("ERRORE: " + perche); return 1
        print("Account trovato da solo.")
    codice = open(FILE, "rb").read()
    base = f"/accounts/{CONTO}/workers/scripts/{NOME}"
    s, j = chiama("GET", base + "/settings")
    if s != 200 or not j.get("success"):
        print(f"ERRORE: non leggo le impostazioni del Worker «{NOME}» ({s}): {errori(j)}"); return 1
    imp = j.get("result") or {}
    tipi = sorted({b.get("type") for b in imp.get("bindings") or [] if b.get("type")})
    meta = {"main_module": "ponte.js", "keep_bindings": tipi, **{k: imp[k] for k in TIENI if imp.get(k) not in (None, "", [])}}
    # indirizzo pubblico del ponte (per controllare prima e dopo)
    s2, j2 = chiama("GET", f"/accounts/{CONTO}/workers/subdomain")
    sub = ((j2.get("result") or {}).get("subdomain") or "") if s2 == 200 else ""
    url = os.environ.get("CF_URL_PROVA") or (f"https://{NOME}.{sub}.workers.dev/" if sub else "")
    prima = stato_ponte(url)
    b = "----ponte" + uuid.uuid4().hex
    corpo = (f"--{b}\r\nContent-Disposition: form-data; name=\"metadata\"\r\nContent-Type: application/json\r\n\r\n{json.dumps(meta)}\r\n"
             f"--{b}\r\nContent-Disposition: form-data; name=\"ponte.js\"; filename=\"ponte.js\"\r\nContent-Type: application/javascript+module\r\n\r\n").encode() + codice + f"\r\n--{b}--\r\n".encode()
    s, j = chiama("PUT", base, corpo, "multipart/form-data; boundary=" + b)
    if s != 200 or not j.get("success"):
        print(f"ERRORE: Cloudflare non ha accettato il codice ({s}): {errori(j)}"); return 1
    print(f"Codice del ponte pubblicato su «{NOME}» ({len(codice)} byte). Collegamenti tenuti: {', '.join(tipi) or 'nessuno'}; compatibilità {meta.get('compatibility_date', '?')}.")
    dopo = stato_ponte(url)
    print("Prima:", prima, "\nDopo:", dopo)
    if dopo is not None:
        if dopo.get("ponte") != "Super Agente":
            print("ERRORE: dopo l'aggiornamento il ponte non risponde come dovrebbe."); return 1
        for k in ("ufficio", "ai", "browser"):
            if prima and prima.get(k) and not dopo.get(k):
                print(f"ERRORE: dopo l'aggiornamento il ponte ha perso «{k}» (collegamento sparito)."); return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
