#!/usr/bin/env python3
"""🛰️ Radar dei repo (v230, idea 5 delle proposte ChatGPT scelta da Francesco l'11/12: «l'evoluzione dell'app con nuovi repo»).

Ogni lunedì il bot cerca su GitHub (API di ricerca, con il GITHUB_TOKEN del workflow, gratis) i progetti open source
attivi nell'ultimo mese che potrebbero servire all'app, divisi per area (IA sul telefono, PDF e documenti, mappe e catasto,
BIM, voce, edilizia...). Scrive docs/data/radar.json: per ogni repo nome, descrizione, stelle, licenza, ultimo aggiornamento,
se è NUOVO rispetto ai giri precedenti e se la licenza è libera (MIT, Apache, BSD...). Niente installazioni automatiche:
Francesco li vede in Altro → Radar e chiede a Claude di valutare quelli che gli piacciono (skill nuova-idea-app).
Se GitHub non risponde NON si sovrascrive nulla.

v232 CONNETTORE UNICO: ogni piattaforma è un «fornitore» che restituisce voci nello stesso formato (nome, url, descr, stelle, licenza,
agg, lingua, fonte). Oggi: GitHub, GitLab, Codeberg (Forgejo/Gitea), Hugging Face (modelli con licenza). Per aggiungerne una basta
scrivere una funzione e metterla in FORNITORI. Fuori per scelta: AWS CodeCommit e Azure Repos (solo account aziendali), Bitbucket,
SourceHut e SourceForge (niente ricerca pubblica affidabile con licenza). Ogni fornitore che sbaglia viene saltato senza fermare gli altri.
"""
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

DATA = Path(__file__).resolve().parent.parent / "docs" / "data"
FILE = DATA / "radar.json"
API = "https://api.github.com/search/repositories"
LIBERE = {"MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "Unlicense", "0BSD", "CC0-1.0", "Zlib"}
# già dentro l'app: non serve segnalarli. Dal v427 l'elenco sta in docs/registro-repo.json (lo scrive Claude a ogni integrazione)
USATI_BASE = {"thatopen/engine_components", "xenova/transformers.js"}  # nomi vecchi/alternativi


def _usati():
    try:
        reg = json.loads((DATA.parent / "registro-repo.json").read_text(encoding="utf-8"))
        r = {str(e.get("repo", "")).lower() for e in reg.get("voci", []) if e.get("repo")}
    except Exception as e:
        print(f"⚠️ registro-repo.json non letto: {e}", file=sys.stderr)
        r = set()
    return r | USATI_BASE


USATI = _usati()
AREE = {
    "IA sul telefono": ["webgpu llm", "transformers.js", "web-llm", "wllama", "llm webgpu inference"],
    "PDF, documenti e ricerca": ["pdf javascript browser", "ocr browser javascript", "document scanner javascript", "rag browser local", "pdf table extraction"],
    "Mappe e catasto": ["openlayers", "pmtiles", "catasto", "cadastre", "geoportale italia"],
    "BIM e 3D": ["ifc viewer web", "bim javascript", "point cloud web viewer"],
    "Voce": ["whisper webgpu", "text to speech browser", "speech recognition browser"],
    "Edilizia e professioni": ["edilizia", "building permit ai", "construction estimating", "fatturazione elettronica"],
    "IA gratuite e agenti": ["free llm api", "llm gateway"],
}


def cerca(q, token, giorni=30):
    dal = (datetime.now(timezone.utc) - timedelta(days=giorni)).strftime("%Y-%m-%d")
    h = {"Accept": "application/vnd.github+json", "User-Agent": "SuperAgente-radar/1.0"}
    if token:
        h["Authorization"] = "Bearer " + token
    r = requests.get(API, params={"q": f"{q} pushed:>{dal} stars:>30 archived:false", "sort": "stars", "order": "desc", "per_page": 8}, headers=h, timeout=30)
    if r.status_code == 403 and "rate" in r.text.lower():
        time.sleep(30)
        r = requests.get(API, params={"q": f"{q} pushed:>{dal} stars:>30 archived:false", "sort": "stars", "order": "desc", "per_page": 8}, headers=h, timeout=30)
    r.raise_for_status()
    return r.json().get("items", [])


def _norm(fonte, nome, url, descr, stelle, lic, agg, lingua="", creato=""):
    return {"fonte": fonte, "nome": nome, "url": url, "descr": (descr or "")[:220], "stelle": int(stelle or 0), "licenza": lic or "?",
            "agg": (agg or "")[:10], "lingua": lingua or "", "creato": (creato or "")[:10]}


def _get(url, params=None, headers=None):
    h = {"User-Agent": "SuperAgente-radar/1.0", "Accept": "application/json"}
    h.update(headers or {})
    r = requests.get(url, params=params, headers=h, timeout=30)
    r.raise_for_status()
    return r.json()


def f_github(q, token, giorni=30):
    return [_norm("GitHub", it.get("full_name", ""), it.get("html_url", ""), it.get("description"), it.get("stargazers_count"),
                  (it.get("license") or {}).get("spdx_id"), it.get("pushed_at"), it.get("language"), it.get("created_at"))
            for it in cerca(q, token, giorni) if not it.get("fork")]


def f_gitlab(q, token, giorni=30):
    j = _get("https://gitlab.com/api/v4/projects", {"search": q, "order_by": "star_count", "sort": "desc", "per_page": 12, "license": "true",
                                                      "archived": "false", "visibility": "public"})
    dal = (datetime.now(timezone.utc) - timedelta(days=giorni)).strftime("%Y-%m-%d")
    out = []
    for it in j:
        l = it.get("license") or {}
        lic = {"mit": "MIT", "apache-2.0": "Apache-2.0", "mpl-2.0": "MPL-2.0", "bsd-3-clause": "BSD-3-Clause", "bsd-2-clause": "BSD-2-Clause",
               "isc": "ISC", "unlicense": "Unlicense"}.get((l.get("key") or "").lower(), l.get("nickname") or "?")
        if (it.get("last_activity_at") or "")[:10] < dal or it.get("star_count", 0) < 30:
            continue
        out.append(_norm("GitLab", it.get("path_with_namespace", ""), it.get("web_url", ""), it.get("description"), it.get("star_count"), lic,
                         it.get("last_activity_at"), "", it.get("created_at")))
    return out


def _forgejo(base, nome, q, giorni):
    j = _get(f"{base}/api/v1/repos/search", {"q": q, "sort": "updated", "order": "desc", "limit": 8, "archived": "false", "is_private": "false"})
    dal = (datetime.now(timezone.utc) - timedelta(days=giorni)).strftime("%Y-%m-%d")
    out = []
    for it in j.get("data", []):
        if it.get("fork") or (it.get("updated_at") or "")[:10] < dal or it.get("stars_count", 0) < 10:
            continue
        lic = "?"
        try:  # la ricerca non dice la licenza: la si chiede al singolo repo (Forgejo la espone)
            ls = _get(f"{base}/api/v1/repos/{it['full_name']}/licenses")
            if isinstance(ls, list) and ls:
                lic = str(ls[0])
        except Exception:
            pass
        out.append(_norm(nome, it.get("full_name", ""), it.get("html_url", ""), it.get("description"), it.get("stars_count"), lic,
                         it.get("updated_at"), it.get("language"), it.get("created_at")))
        time.sleep(0.5)
    return out


def f_codeberg(q, token, giorni=30):
    return _forgejo("https://codeberg.org", "Codeberg", q, giorni)


def f_gitea(q, token, giorni=30):
    """v344: Gitea.com (stessa interfaccia di Codeberg/Forgejo)."""
    return _forgejo("https://gitea.com", "Gitea", q, giorni)


def f_hf(q, token, giorni=30):
    out = []
    for tipo, etic, pre in (("models", "Modello", ""), ("datasets", "Dataset", "datasets/"), ("spaces", "Space", "spaces/")):
        try:
            j = _get("https://huggingface.co/api/" + tipo, {"search": q, "sort": "downloads" if tipo != "spaces" else "likes", "direction": -1, "limit": 8 if tipo == "models" else 4})
        except Exception as e:  # dataset o Spaces che non rispondono non fermano i modelli
            print(f"⚠️ HF {tipo} {q}: {e}", file=sys.stderr)
            continue
        out += _hf_voci(j, etic, pre)
    return out


def _hf_voci(j, etic, pre):
    out = []
    for it in j:
        lic = "?"
        for t in it.get("tags", []):
            if t.startswith("license:"):
                lic = {"mit": "MIT", "apache-2.0": "Apache-2.0", "bsd-3-clause": "BSD-3-Clause", "mpl-2.0": "MPL-2.0", "cc0-1.0": "CC0-1.0"}.get(t[8:], t[8:])
        out.append(_norm("Hugging Face", it.get("id", ""), "https://huggingface.co/" + pre + it.get("id", ""), etic + " · " + (it.get("pipeline_tag") or ""),
                         it.get("likes"), lic, it.get("lastModified"), "", it.get("createdAt")))
    return out


def f_npm(q, token, giorni=30):
    """v390 npm: librerie JavaScript pubbliche (la licenza c'è nella scheda del pacchetto)."""
    j = _get("https://registry.npmjs.org/-/v1/search", {"text": q, "size": 8, "quality": 0.5, "popularity": 0.5, "maintenance": 0.5})
    out = []
    for o in j.get("objects", []):
        p = o.get("package", {}); lic = p.get("license")
        if isinstance(lic, dict):
            lic = lic.get("type")
        out.append(_norm("npm", p.get("name", ""), (p.get("links") or {}).get("npm") or "https://www.npmjs.com/package/" + p.get("name", ""), p.get("description"),
                         int(((o.get("downloads") or {}).get("monthly") or 0) / 10000), lic, p.get("date"), "JavaScript"))
    return out


def f_mcp(q, token, giorni=30):
    """v390 registro ufficiale dei server MCP (gratis, senza chiave): idee di strumenti collegabili. La licenza non c'è: «da verificare»."""
    j = _get("https://registry.modelcontextprotocol.io/v0/servers", {"search": q, "limit": 8})
    out = []
    for o in j.get("servers", []):
        sv = o.get("server", {}); rep = (sv.get("repository") or {}).get("url") or sv.get("websiteUrl") or ""
        agg = ((o.get("_meta") or {}).get("io.modelcontextprotocol.registry/official") or {}).get("publishedAt")
        if sv.get("name") and rep:
            out.append(_norm("Registro MCP", sv["name"], rep, sv.get("description"), 0, "da verificare", agg))
    return out


FORNITORI = {"GitHub": f_github, "GitLab": f_gitlab, "Codeberg": f_codeberg, "Gitea": f_gitea, "Hugging Face": f_hf, "npm": f_npm, "Registro MCP": f_mcp}
SOLO_AREE = {"Hugging Face": {"IA sul telefono", "Voce"}, "Registro MCP": {"IA gratuite e agenti", "PDF, documenti e ricerca", "Edilizia e professioni"},
             "npm": {"IA sul telefono", "PDF, documenti e ricerca", "Mappe e catasto", "BIM e 3D", "Voce"}}  # i modelli hanno senso solo per queste aree


def giorni_da(agg):
    try:
        return (datetime.now(timezone.utc).date() - datetime.strptime(agg[:10], "%Y-%m-%d").date()).days
    except Exception:
        return 999


def salute(v):
    """Punteggio 0-100 di quanto un progetto è vivo e adottabile: licenza libera, attività recente, popolarità."""
    p = 40 if v["libera"] else 0
    d = giorni_da(v["agg"])
    p += 30 if d <= 14 else 20 if d <= 45 else 8 if d <= 120 else 0
    st = v["stelle"]
    p += 30 if st >= 1000 else 20 if st >= 200 else 10 if st >= 50 else 4
    return p


# v265: UTILITÀ PER QUESTA APP (non solo «è vivo»): l'app gira nel browser del telefono, offline dove si può, tutto gratis.
# Un progetto che gira nel browser, parla di PDF, catasto, BIM, voce o edilizia e funziona senza server vale tanto;
# uno che chiede server, Docker o schede grafiche da datacenter, o un modello troppo grande per il telefono, vale poco.
BROWSER = ("wasm", "webassembly", "webgpu", "browser", "pwa", "javascript", "typescript", "onnx", "client-side", "in-browser", "local-first", "pyodide")
TEMI = (("pdf", "PDF"), ("ocr", "lettura di documenti (OCR)"), ("catast", "catasto"), ("cadastr", "catasto"), ("ifc", "BIM/IFC"), ("bim", "BIM"),
        ("whisper", "voce"), ("speech", "voce"), ("tts", "voce"), ("edilizi", "edilizia"), ("building permit", "pratiche edilizie"), ("construction", "cantiere"),
        ("geojson", "mappe"), ("pmtiles", "mappe"), ("gis", "mappe"), ("rag", "ricerca nei documenti"), ("embedding", "ricerca per significato"),
        ("scanner", "scanner"), ("xlsx", "Excel"), ("spreadsheet", "Excel"), ("point cloud", "nuvole di punti"), ("fattur", "fatturazione"),
        ("normativ", "norme"), ("legal", "documenti legali"), ("transformers.js", "IA nel browser"), ("web-llm", "IA nel browser"), ("wllama", "IA nel browser"))
ITALIA = ("italia", "italian", "italiano", "pnrr", "agenzia delle entrate", "normattiva")
LOCALE = ("offline", "on-device", "privacy", "local-first", "senza server", "no server", "serverless")
PESANTI = ("docker", "kubernetes", "self-host", "cuda", "multi-gpu", "enterprise", "saas", "microservice", "backend", "data center", "cluster", "headless", "scrap", "crawl", "puppeteer", "playwright")
COMPILATI = {"Go", "Rust", "Java", "C#", "Swift", "Dart", "Kotlin", "C++", "C", "Ruby", "PHP", "Scala", "Shell"}
GRANDI = __import__("re").compile(r"(?<![\d.])(\d{1,3})\s?b(?![a-z])", __import__("re").I)  # 7b, 30B, 235b nel nome del modello


def utilita(v):
    """Quanto serve a QUESTA app, 0-100, con i motivi in italiano (per mostrarli a Francesco). Solo parole chiave: niente IA, niente rete."""
    t = (v.get("nome", "") + " " + v.get("descr", "")).lower()
    lingua = v.get("lingua", "")
    punti, perche = 30, []
    nel_browser = any(k in t for k in BROWSER) or lingua in ("JavaScript", "TypeScript")
    if any(k in t for k in BROWSER[:5] + BROWSER[7:]) or lingua in ("JavaScript", "TypeScript"):
        punti += 25; perche.append("gira nel browser, come l'app")
    elif lingua in COMPILATI:
        punti -= 15; perche.append("serve un programma sul computer: non entra nel telefono")
    elif lingua == "Python":
        punti -= 10; perche.append("è in Python: gira su un server, non nel telefono")
    temi = []
    for k, nome in TEMI:
        if k in t and nome not in temi:
            temi.append(nome)
    if temi:
        punti += min(25, 8 * len(temi)); perche.append("riguarda " + ", ".join(temi[:3]))
    if any(k in t for k in ITALIA):
        punti += 10; perche.append("pensato per l'Italia")
    if any(k in t for k in LOCALE):
        punti += 8; perche.append("funziona sul telefono, senza internet")
    pes = [k for k in PESANTI if k in t]
    if pes:
        punti -= min(25, 10 * len(pes)); perche.append("chiede un server (" + pes[0] + ")")
    if v.get("fonte") == "Hugging Face":
        m = GRANDI.search(v.get("nome", ""))
        if m and int(m.group(1)) >= 7:
            punti -= 40; perche.append(f"modello da {m.group(1)} miliardi: troppo grande per il telefono")
        elif any(k in t for k in ("wllama", "webgpu", "transformers", "onnx", "q4", "gguf")) and nel_browser:
            punti += 10; perche.append("modello pronto per il browser")
        if any(k in t for k in ("med", "uncensored", "nsfw", "roleplay")):
            punti -= 15
    if not v.get("descr") or v.get("descr", "").startswith("Modello ·") and not temi:
        punti -= 8
    if v.get("stelle", 0) < 20 and v.get("fonte") != "Hugging Face":
        punti -= 5
    if not v.get("libera"):
        punti -= 20; perche.append("licenza da controllare")
    return max(0, min(100, punti)), perche[:4]


def classe(v):
    """Graduatoria A/B/C/D (piano del 12/12): A = da integrare, B = da adattare, C = da studiare, D = da scartare. Solo regole, niente IA."""
    if not v.get("libera") or v["voto"] < 25 or any("troppo grande" in x or "server" in x and v["utile"] < 40 for x in v.get("perche", [])):
        return "D"
    if v["voto"] >= 65 and any("browser" in x or "telefono" in x for x in v.get("perche", [])):
        return "A"
    if v["voto"] >= 45:
        return "B"
    return "C"


def scheda_tecnica(v):
    """Una riga di scheda: cosa è, licenza, dove gira, quanto è fresco. Pensata per decidere senza aprire il repo."""
    t = (v.get("nome", "") + " " + v.get("descr", "")).lower()
    dove = "nel browser del telefono" if any("gira nel browser" in x for x in v.get("perche", [])) else "serve un computer o un server" if any("server" in x or "computer" in x for x in v.get("perche", [])) else "da verificare"
    return {"licenza": v.get("licenza", "?"), "dove": dove, "agg": v.get("agg", ""), "peso": "modello grande" if "troppo grande" in " ".join(v.get("perche", [])) else "leggero" if any(k in t for k in ("tiny", "small", "mini", "lite", "q4")) else "",
            "cosa_si_prende": {"A": "integrarlo (prova isolata prima)", "B": "adattare l'idea al nostro codice", "C": "studiarlo, forse più avanti", "D": "scartarlo"}[v["classe"]]}


def aggiornamenti_usati(token):
    """Per i componenti già dentro l'app: ultima versione pubblicata, così il Radar propone l'aggiornamento (mai automatico)."""
    out = []
    for nome in sorted(USATI):
        try:
            j = _get(f"https://api.github.com/repos/{nome}/releases/latest", None, {"Authorization": "Bearer " + token} if token else None)
            if j and j.get("tag_name"):
                out.append({"nome": nome, "versione": j["tag_name"], "data": str(j.get("published_at", ""))[:10], "url": j.get("html_url", "")})
        except Exception as e:
            if "404" in str(e):  # normale: molti progetti non pubblicano «release» (le versioni npm le guarda audit_librerie.py)
                print(f"  {nome}: nessuna versione pubblicata su GitHub")
            else:
                print(f"⚠️ release {nome}: {e}", file=sys.stderr)
        time.sleep(0.5)
    return out


def main():
    token = os.environ.get("GITHUB_TOKEN", "")
    vecchio = {}
    if FILE.exists():
        try:
            vecchio = json.loads(FILE.read_text(encoding="utf-8"))
        except Exception:
            vecchio = {}
    visti = set(vecchio.get("visti", []))
    # v428: il giro è giornaliero, quindi «nuovo» = visto per la prima volta negli ultimi 7 giorni (non solo dall'ultimo giro)
    oggi = datetime.now(timezone.utc).date()
    prima = dict(vecchio.get("prima", {}))
    trovati, errori, spenti = {}, 0, set()
    for area, qs in AREE.items():
        for q in qs:
            for fonte, fn in FORNITORI.items():
                if fonte in spenti or (fonte in SOLO_AREE and area not in SOLO_AREE[fonte]):
                    continue
                try:
                    for it in fn(q, token):
                        nome = it["nome"]
                        chiave = (fonte + ":" + nome) if fonte != "GitHub" else nome
                        if not nome or nome.lower() in USATI or it["licenza"] == "?":
                            continue  # senza licenza non si può usare (spesso sono pagine civetta)
                        x = trovati.setdefault(chiave, dict(it, libera=it["licenza"] in LIBERE, aree=[], nuovo=False))
                        if area not in x["aree"]:
                            x["aree"].append(area)
                except Exception as e:  # una ricerca o una piattaforma che sbaglia non ferma il giro
                    errori += 1
                    print(f"⚠️ {fonte} {q}: {e}", file=sys.stderr)
                    if "429" in str(e) and fonte != "GitHub":
                        spenti.add(fonte)  # la piattaforma ci chiede di rallentare: per questo giro la lascio stare (mai aggirare i blocchi)
                time.sleep(2.5 if fonte == "GitHub" else 1)  # limite della ricerca GitHub: 30 al minuto
    if not trovati:
        print("Radar: GitHub non ha risposto, tengo i dati di prima")
        return 0
    for v in trovati.values():
        v["salute"] = salute(v)
        v["utile"], v["perche"] = utilita(v)
        v["voto"] = round(0.65 * v["utile"] + 0.35 * v["salute"])  # conta di più l'utilità per l'app che la popolarità
        v["classe"] = classe(v)
        v["tec"] = scheda_tecnica(v)
    for chiave_, x in trovati.items():
        if chiave_ not in visti and visti:
            prima.setdefault(chiave_, oggi.isoformat())
        try:
            x["nuovo"] = (oggi - datetime.fromisoformat(prima[chiave_]).date()).days <= 7 if chiave_ in prima else False
        except Exception:
            x["nuovo"] = False
    prima = {k: d for k, d in prima.items() if k in trovati}
    voci = sorted(trovati.values(), key=lambda x: (-(x["voto"] + (5 if x["nuovo"] else 0)), -x["stelle"]))
    out = {"aggiornato": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "errori": errori, "voci": voci, "consigliati": [v["nome"] for v in voci if v["voto"] >= 60 and v["libera"]][:8], "usati": aggiornamenti_usati(token),
           "visti": sorted(visti | set(trovati))[-3000:], "prima": prima}
    FILE.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"Radar: {len(voci)} repo, {sum(1 for v in voci if v['nuovo'])} nuovi, {errori} ricerche fallite")
    return 0


if __name__ == "__main__":
    sys.exit(main())
