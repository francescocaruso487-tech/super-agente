"""🛰️ Sentinelle: tengono d'occhio le pagine che NON pubblicano notizie (albi pretori, modulistica, bandi, software, regole)
e avvisano quando cambiano (v201, idea da dgtlmoon/changedetection.io, Apache 2.0: qui rifatta in piccolo, gratis su GitHub Actions).

Ogni sentinella ha un tema e le sue pagine. Per ogni pagina:
  - se «segui» è indicato, parte dalla home dell'ente e trova da sola il link giusto (es. «Albo pretorio»), così regge ai cambi di indirizzo;
  - legge il testo e i link (i PDF nuovi sono spesso la novità: un modulo aggiornato, un bando, un'ordinanza);
  - confronta con il giro precedente (impronte delle righe nella cache di GitHub Actions, non nel repository);
  - le righe nuove che passano il filtro del tema diventano «cambiamenti» in docs/data/sentinelle.json e una notifica sul canale 📰 Notizie.
Il primo giro su una pagina fa solo da base (nessun avviso). L'app unisce i cambiamenti alle novità: i tecnici li abbinano alle pratiche.
"""
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

sys.path.insert(0, os.path.dirname(__file__))
try:
    import notifica
except Exception:
    notifica = None

OUT = "docs/data/sentinelle.json"
STATO = os.environ.get("SENTINELLE_STATO", ".sentinelle/stato.json")
UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 14) rassegna-sentinella/1.0", "Accept-Language": "it-IT,it;q=0.9"}
EDILE = r"ediliz|urbanist|permess|demoli|abus|sanator|condono|ordinanz|lavori|appalt|gara|affidament|avviso|bando|contribut|PUC|variant|oneri|espropri|vincol|SUE|SUAP|catast|agibil|sismic|strade|scuol|manutenz|incaric|progett|piano|regolament|delibera|determina|modul|tariff|IMU|TARI|occupazione suolo|dehors|insegn|cantier|rifiuti|amianto|alloggi|ERP|parchegg"
TUTTO = r"."
# albi che la home non collega: indirizzo diretto trovato a mano il 22/12/2026 (si legge al posto del link cercato)
ALBI = {"sanmarcoevangelista": ["https://sanmarcoevangelista.halleyweb.it/c061104/mc/mc_p_ricerca.php"], "sanprisco": ["https://sanprisco.halleyweb.it/mc/mc_p_ricerca.php"]}
# id, nome, icona, pagine: (id, nome, url o home, segui (regex testo link) o None, filtro (regex) )
SENTINELLE = [
    ("comune", "Comune di Caserta", "🏛️", [
        ("ce-home", "Comune di Caserta · novità", "https://www.comune.caserta.it/", None, EDILE),
        ("ce-albo", "Comune di Caserta · albo pretorio", "https://www.comune.caserta.it/", r"albo\s*pretorio|albo on.?line", EDILE),
        ("ce-edilizia", "Comune di Caserta · edilizia e urbanistica", "https://www.comune.caserta.it/", r"edilizia|urbanistica|sportello unico.*edil|\bSUE\b", TUTTO),
        ("ce-bandi", "Comune di Caserta · avvisi", "https://www.comune.caserta.it/pagina133704_avvisi.html", None, TUTTO),
        ("ce-trasp", "Comune di Caserta · amministrazione trasparente", "https://www.comune.caserta.it/", r"amministrazione trasparente", EDILE),
        ("prov-home", "Provincia di Caserta · novità", "https://www.provincia.caserta.it/", None, EDILE),
        ("prov-albo", "Provincia di Caserta · bandi di gara", "https://www.provincia.caserta.it/EG0/EGSCHTST45.HBL?ARG=23", None, TUTTO),
    ]),
    ("comuni", "Comuni della zona", "📍", [
        (f"albo-{c.split('.')[2].replace('-', '')}", f"{n} · albo pretorio", [f"https://{c}/"] + ALBI.get(c.split('.')[2], []), r"albo\s*pretorio|albo on.?line", EDILE)
        for n, c in [("Marcianise", "www.comune.marcianise.ce.it"), ("Maddaloni", "www.comune.maddaloni.ce.it"), ("San Nicola la Strada", "www.comune.sannicolalastrada.ce.it"),
                     ("Santa Maria Capua Vetere", "www.comune.santa-maria-capua-vetere.ce.it"), ("Capua", "www.comune.capua.ce.it"), ("Aversa", "www.comune.aversa.ce.it"),
                     ("Casagiove", "www.comune.casagiove.ce.it"), ("Recale", "www.comune.recale.ce.it"), ("San Marco Evangelista", "www.comune.sanmarcoevangelista.ce.it"),
                     ("Caserta · Castel Morrone", "www.comune.castelmorrone.ce.it"), ("San Prisco", "www.comune.sanprisco.caserta.it"), ("Curti", "www.comune.curti.ce.it")]
    ]),
    ("regione", "Regione Campania e Genio civile", "🏗️", [
        ("burc", "BURC · ultimo bollettino", "https://burc.regione.campania.it/", None, EDILE),
        ("sismica", "Portale sismica · circolari", "https://portalesismica.regione.campania.it/pagecol/circolari", None, TUTTO),
        ("sismica-home", "Portale sismica · novità", "https://portalesismica.regione.campania.it/", None, TUTTO),
        ("reg-territorio", "Regione · governo del territorio", "https://www.regione.campania.it/", r"governo del territorio|urbanistica", TUTTO),
        ("reg-lp", "Regione · lavori pubblici e prezzario", "https://www.regione.campania.it/", r"lavori pubblici|prezzario", TUTTO),
        ("reg-bandi", "Regione · bandi di gara", "https://pgt.regione.campania.it/portalegare/index.php/bandi", None, TUTTO),
        ("adb", "Autorità di bacino · PAI e avvisi", "https://www.distrettoappenninomeridionale.it/", None, TUTTO),
        ("arpac", "ARPA Campania · novità", "https://www.arpacampania.it/", None, TUTTO),
        ("sabap", "Soprintendenza Caserta e Benevento", ["https://sabapce-bn.cultura.gov.it/", "https://cultura.gov.it/ente/soprintendenza-archeologia-belle-arti-e-paesaggio-per-le-province-di-caserta-e-benevento"], None, TUTTO),
        ("acer", "ACER Campania · avvisi", "https://www.acercampania.it/", None, TUTTO),
    ]),
    ("fisco", "Fisco e catasto", "🧾", [
        ("ade-provv", "Agenzia Entrate · provvedimenti", "https://www.agenziaentrate.gov.it/portale/web/guest/normativa-e-prassi/provvedimenti", None, TUTTO),
        ("ade-circ", "Agenzia Entrate · circolari", "https://www.agenziaentrate.gov.it/portale/web/guest/normativa-e-prassi/circolari", None, TUTTO),
        ("ade-risol", "Agenzia Entrate · risoluzioni", "https://www.agenziaentrate.gov.it/portale/web/guest/normativa-e-prassi/risoluzioni", None, TUTTO),
        ("ade-catasto", "Agenzia Entrate · fabbricati e terreni", "https://www.agenziaentrate.gov.it/portale/web/guest/schede/fabbricatiterreni", None, TUTTO),
        ("ade-omi", "Agenzia Entrate · OMI", "https://www.agenziaentrate.gov.it/portale/web/guest/schede/fabbricatiterreni/omi", None, TUTTO),
        ("inps", "INPS · novità", "https://www.inps.it/it/it/inps-comunica.html", None, TUTTO),
    ]),
    ("energia", "Energia e bonus", "⚡", [
        ("enea-detr", "ENEA · detrazioni fiscali", "https://www.efficienzaenergetica.enea.it/detrazioni-fiscali.html", None, TUTTO),
        ("enea-bonus", "ENEA · portale bonus casa", ["https://bonusfiscali.enea.it/", "https://detrazionifiscali.enea.it/"], None, TUTTO),
        ("gse-ct", "GSE · Conto termico", "https://www.gse.it/servizi-per-te/efficienza-energetica/conto-termico", None, TUTTO),
        ("gse-cer", "GSE · autoconsumo e comunità energetiche", "https://www.gse.it/servizi-per-te/autoconsumo", None, TUTTO),
        ("gse-news", "GSE · news", "https://www.gse.it/media/comunicati-stampa", None, TUTTO),
        ("incentivi", "Incentivi.gov · catalogo", "https://www.incentivi.gov.it/it/catalogo", None, TUTTO),
    ]),
    ("sicurezza", "Sicurezza, lavoro e imprese", "🦺", [
        ("inl", "Ispettorato del lavoro · novità", "https://www.ispettorato.gov.it/", None, TUTTO),
        ("inail", "INAIL · avvisi e bandi", "https://www.inail.it/portale/it.html", None, r"bando|ISI|incentiv|avviso|prevenzion|cantier|edil"),
        ("anac", "ANAC · novità", "https://www.anticorruzione.it/", None, TUTTO),
        ("cciaa-ce", "Camera di Commercio Caserta", "https://www.ce.camcom.it/", None, TUTTO),
        ("svil-camp", "Sviluppo Campania · bandi", "https://www.sviluppocampania.it/", None, TUTTO),
        ("invitalia", "Invitalia · incentivi", "https://www.invitalia.it/", None, TUTTO),
    ]),
    ("antincendio", "Antincendio", "🔥", [
        ("vvf-norme", "Vigili del Fuoco · norme di prevenzione incendi", "https://www.vigilfuoco.it/servizi-le-aziende-e-i-professionisti/prevenzione-incendi/norme-di-prevenzione-incendi", None, TUTTO),
        ("vvf-home", "Vigili del Fuoco · novità", "https://www.vigilfuoco.it/", None, r"prevenzione|incendi|norm|decreto|circolare|professionist|RTV|codice"),
    ]),
    ("professione", "Ordini e professione", "📐", [
        ("ing-ce", "Ordine Ingegneri Caserta", "https://caserta.ordingegneri.it/", None, TUTTO),
        ("geom-ce", "Collegio Geometri Caserta", ["https://www.geometrice.it/", "https://www.collegiogeometri.caserta.it/", "https://www.geometricaserta.it/"], None, TUTTO),
        ("arch-ce", "Ordine Architetti Caserta", ["https://www.ordinearchitetticaserta.it/", "https://www.architetticaserta.org/", "https://www.ordinearchitetti.ce.it/"], None, TUTTO),
        ("cni", "Consiglio nazionale ingegneri · circolari", "https://www.cni.it/", None, TUTTO),
        ("cng", "Consiglio nazionale geometri", "https://www.cng.it/", None, TUTTO),
        ("trib-smcv", "Tribunale S. Maria C.V. · avvisi", "https://www.tribunale.santamariacapuavetere.giustizia.it/", None, r"CTU|consulent|perit|ast|avviso|albo|elenc"),
    ]),
    ("portali", "Portali e software", "💻", [
        ("sister", "Sister · avvisi", "https://sister.agenziaentrate.gov.it/", None, TUTTO),
        ("iiug", "Impresa in un giorno (SUAP)", "https://www.impresainungiorno.gov.it/", None, TUTTO),
        ("italiasempl", "Italia Semplice · modulistica", ["https://www.italiasemplice.gov.it/", "https://www.funzionepubblica.gov.it/semplificazione/modulistica"], None, TUTTO),
        ("cslp", "Consiglio superiore lavori pubblici", ["https://cslp.mit.gov.it/", "https://www.mit.gov.it/normativa"], None, TUTTO),
    ]),
]
RUMORE = re.compile(r"cookie|privacy policy|javascript|accedi|login|cerca nel sito|vai al contenuto|copyright|tutti i diritti|seguici|newsletter|^\W*$|visite|aggiornat[oa] (il|alle)|\b\d{1,2}:\d{2}\b|meteo|°C", re.I)


def err_it(e):
    """Messaggio d'errore sempre in italiano (le librerie scrivono in inglese)."""
    t = str(e)
    for rx, it in (
        (r"timed? ?out|Read timed out|ConnectTimeout", "il sito non risponde in tempo"),
        (r"Max retries exceeded|NameResolution|Name or service not known|getaddrinfo|Failed to establish|Connection refused|ConnectionError|HTTPSConnectionPool|HTTPConnectionPool", "il sito non è raggiungibile"),
        (r"certificate|SSL|CERTIFICATE_VERIFY", "certificato del sito non valido"),
        (r"\b403\b|Forbidden", "il sito blocca la lettura automatica (403)"),
        (r"\b428\b", "il sito blocca i robot (pagina di verifica): non aggiriamo il blocco"),
        (r"\b404\b|Not Found", "pagina non trovata (404)"),
        (r"\b429\b|Too Many", "troppe richieste, il sito rallenta (429)"),
        (r"\b5\d\d\b|Server Error|Bad Gateway|Unavailable", "il sito ha un guasto (errore del server)"),
        (r"Redirect|redirect", "troppi reindirizzamenti"),
    ):
        if re.search(rx, t, re.I):
            return it
    return t[:140] if not re.search(r"\b(the|and|for|with|error|failed|invalid|not|from|object|has no)\b", t, re.I) else "errore di lettura della pagina"

def leggi(p, d):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return d


# 🌐 v210 (idea da obscura, Apache-2.0): le pagine fatte in JavaScript che RISPONDONO (non bloccano) si aprono con obscura,
# un browser senza testa, nella versione NORMALE: mai la versione «stealth», che serve ad aggirare i blocchi anti-robot.
# Le pagine che bloccano i robot (403/428) restano bloccate: lì obscura non si usa mai.
OBSCURA = os.environ.get("OBSCURA") or shutil.which("obscura")
# il browser non vede i segreti del lavoro (niente NTFY_TOPIC né token): solo PATH e HOME
ENV_OB = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": os.environ.get("HOME", "/tmp"), "LANG": "C.UTF-8"}
# tetto di tempo per il browser in un giro, così il lavoro non scade e il salvataggio avviene sempre
BUDGET_OB = [12 * 60]
SFIDA = re.compile(r"just a moment|checking your browser|attention required|verify you are human|cf-browser-verification|captcha|challenge-platform|access denied", re.I)


def ob_run(args, timeout):
    if BUDGET_OB[0] <= 0:
        raise ValueError("tempo del browser finito per questo giro")
    t0 = time.time()
    try:
        return subprocess.run([OBSCURA] + args, capture_output=True, text=True, timeout=min(timeout, BUDGET_OB[0]), env=ENV_OB)
    finally:
        BUDGET_OB[0] -= time.time() - t0


def scarica_js(url):
    if not OBSCURA:
        raise ValueError("pagina fatta in JavaScript: il bot non la legge")
    try:
        r = ob_run(["fetch", url, "--dump", "html", "--wait-until", "load", "--timeout", "30", "--wait", "4"], 75)
    except subprocess.TimeoutExpired:
        raise ValueError("pagina fatta in JavaScript: il browser non ha finito in tempo")
    if r.returncode or len(r.stdout) < 200:
        raise ValueError("pagina fatta in JavaScript: anche il browser la vede vuota")
    return url, r.stdout


# 📸 v210 (idea da obscura): quando una sentinella vede un cambiamento, una FOTO della pagina in quel momento,
# con l'impronta SHA-256 del testo letto: è la prova di cosa c'era scritto e quando (utile se poi la pagina cambia o sparisce).
# Foto piccole (480 px, JPEG) e solo le ultime 40 nel repo, per non appesantirlo.
FOTO_DIR = "docs/data/foto-sentinelle"
FOTO_MAX = 40


def foto_pagina(url, nome):
    if not OBSCURA:
        return None
    os.makedirs(FOTO_DIR, exist_ok=True)
    png = os.path.join(FOTO_DIR, nome + ".png")
    try:
        r = ob_run(["fetch", url, "--wait-until", "load", "--timeout", "30", "--wait", "3", "--screenshot", png], 75)
        if r.returncode or not os.path.exists(png):
            return None
        from PIL import Image
        im = Image.open(png).convert("RGB")
        im = im.crop((0, 0, im.width, min(im.height, int(im.width * 1.6))))
        im.thumbnail((480, 2000))
        jpg = os.path.join(FOTO_DIR, nome + ".jpg")
        im.save(jpg, "JPEG", quality=55, optimize=True)
        return jpg[len("docs/"):]
    except Exception as e:  # noqa: BLE001
        print("foto:", type(e).__name__, str(e)[:80])
        return None
    finally:
        if os.path.exists(png):
            os.remove(png)


def pulisci_foto(cambi):
    if not os.path.isdir(FOTO_DIR):
        return
    recenti = [c["foto"].split("/")[-1] for c in sorted(cambi, key=lambda c: c.get("d", "")) if c.get("foto")]
    tenere = set(recenti[-FOTO_MAX:])  # le 40 più RECENTI (per data del cambiamento)
    for f in os.listdir(FOTO_DIR):
        if f not in tenere:
            os.remove(os.path.join(FOTO_DIR, f))
    for c in cambi:
        if c.get("foto") and c["foto"].split("/")[-1] not in tenere:
            c.pop("foto", None)


def scarica(url, s):
    r = s.get(url, timeout=35, allow_redirects=True)
    r.raise_for_status()
    if "html" not in r.headers.get("content-type", "html"):
        raise ValueError("non è una pagina")
    r.encoding = r.apparent_encoding if not r.encoding or r.encoding.lower() == "iso-8859-1" else r.encoding
    return r.url, r.text


def righe(url, html, moduli=False):
    """Testo visibile a righe + link (testo — indirizzo), senza menu, piè di pagina e rumore.
    Con «moduli» legge anche dentro i moduli e le righe delle tabelle: molti albi pretori mettono l'elenco degli atti lì (v460)."""
    so = BeautifulSoup(html, "lxml")
    for t in so(["script", "style", "noscript", "svg", "iframe"] + ([] if moduli else ["form"])):
        t.decompose()
    for t in so.select("nav, footer, header, [role=navigation], .cookie, #cookie, .menu, .breadcrumb"):
        t.decompose()
    out, visti = [], set()
    if moduli:
        for t in so(["select", "option", "button", "label"]):
            t.decompose()
        for tr in so.find_all("tr"):
            if tr.find("table"):
                continue
            tx = " ".join(tr.get_text(" ", strip=True).split())
            if tr.find("td") and 25 <= len(tx) <= 900 and not re.search(r"cookie|privacy policy|accedi|login", tx, re.I) and ("R", tx) not in visti:
                visti.add(("R", tx))
                out.append({"t": tx[:300]})
    for a in so.find_all("a", href=True):
        tx = " ".join(a.get_text(" ", strip=True).split())
        h = re.sub(r";jsessionid=[^?#]*", "", urljoin(url, a["href"]))
        if len(tx) < 12 and re.search(r"\.pdf$", urlparse(h).path, re.I):  # il BURC mette i bollettini dietro un'immagine: si usa il nome del file
            tx = "Documento " + urlparse(h).path.rsplit("/", 1)[-1]
        if len(tx) < 12 or h.startswith(("javascript:", "mailto:", "tel:")) or RUMORE.search(tx):
            continue
        k = ("L", tx[:200], h)
        if k not in visti:
            visti.add(k)
            out.append({"t": tx[:300], "u": h})
    testi_link = {x["t"] for x in out}
    for l in so.get_text("\n").split("\n"):
        l = " ".join(l.split())
        if 25 <= len(l) <= 400 and not RUMORE.search(l) and ("T", l) not in visti and l[:300] not in testi_link:
            visti.add(("T", l))
            out.append({"t": l})
    return out


def leggi_pagina(cand, s):
    """Prova gli indirizzi alternativi dello stesso ente e tiene il primo che si legge: (righe, errore, indirizzo, html, col browser)."""
    err, vero = "", cand[0]
    for u in cand:
        try:
            vero, html = scarica(u, s)
            R = righe(vero, html)
            if len(R) < 5 and not SFIDA.search(html[:20000]):
                R = righe(vero, html, moduli=True)
            if len(R) >= 5:
                return R, "", vero, html, False
            # la pagina risponde ma il testo lo scrive JavaScript: la apre il browser (solo se NON ci ha bloccato).
            # Una «sfida» anti-robot (Just a moment, captcha…) è un blocco: non la si fa risolvere al browser.
            if SFIDA.search(html[:20000]):
                raise ValueError("il sito blocca i robot (pagina di verifica): non aggiriamo il blocco")
            vero, html = scarica_js(vero)
            R = righe(vero, html)
            if len(R) < 5:
                R = righe(vero, html, moduli=True)
            if len(R) >= 5:
                return R, "", vero, html, True
            err = "pagina fatta in JavaScript: anche col browser non si legge"
        except Exception as e:  # noqa: BLE001
            err, vero = err_it(e), u
    return [], err, vero, "", False


def impronta(x):
    t = re.sub(r"\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}", "#", x["t"].lower())
    return hashlib.sha1((t + "|" + (x.get("u") or "")).encode()).hexdigest()[:10]


def trova_link(url, html, rx):
    so = BeautifulSoup(html, "lxml")
    dom = urlparse(url).netloc.replace("www.", "")
    cand = []
    for a in so.find_all("a", href=True):
        tx = " ".join(a.get_text(" ", strip=True).split()) + " " + (a.get("title") or "")
        h = urljoin(url, a["href"])
        if re.search(rx, tx, re.I) or re.search(rx, a["href"].replace("-", " "), re.I):
            stesso = dom in urlparse(h).netloc
            cand.append((0 if stesso else 1, len(tx), h))
    cand.sort()
    return cand[0][2] if cand else None


def main():
    s = requests.Session()
    s.headers.update(UA)
    stato = leggi(STATO, {"pagine": {}})
    vecchio = leggi(OUT, {"cambi": [], "pagine": {}})
    ora = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    cambi = vecchio.get("cambi", [])
    pagine = {}
    nuovi_tot = []
    for sid, snome, sic, L in SENTINELLE:
        for pid, pnome, url, segui, filtro in L:
            st = stato["pagine"].get(pid, {})
            info = {"sent": sid, "nome": pnome, "url": url[0] if isinstance(url, list) else url, "ok": False, "err": "", "ultimo_cambio": (vecchio.get("pagine", {}).get(pid) or {}).get("ultimo_cambio", "")}
            try:
                dove = st.get("dove") if segui and st.get("dove") and st.get("dove_d", 0) > time.time() - 7 * 86400 else None
                if segui and not dove:
                    if isinstance(url, list) and len(url) > 1:  # indirizzo diretto già noto
                        dove = url[1]
                    else:
                        base_url, h0 = scarica(url[0] if isinstance(url, list) else url, s)
                        dove = trova_link(base_url, h0, segui)
                    if dove:
                        st["dove"], st["dove_d"] = dove, time.time()
                cand = [dove] if dove else (url if isinstance(url, list) else [url])
                if st.get("buono") in cand:
                    cand = [st["buono"]] + [c for c in cand if c != st["buono"]]
                if segui and not dove:
                    R, err, vero, html, js = [], "link non trovato nella home", cand[0], "", False
                else:
                    R, err, vero, html, js = leggi_pagina(cand, s)
                # v460: se l'albo di un Comune della zona blocca i robot, non risponde o non si trova, si tengono d'occhio le novità
                # della home dello stesso Comune: il blocco non si aggira, si legge un'altra pagina pubblica e lo si dice.
                # Solo per loro: Caserta e la Provincia hanno già la propria home tra le pagine controllate (sarebbero avvisi doppi).
                ripiego = ""
                if len(R) < 5 and pid.startswith("albo-"):
                    R2, _, vero2, html2, js2 = leggi_pagina(url[:1] if isinstance(url, list) else [url], s)
                    if len(R2) >= 5:
                        ripiego, (R, vero, html, js) = err or "pagina vuota", (R2, vero2, html2, js2)
                if js:
                    info["js"] = True
                if len(R) < 5:
                    raise ValueError(err or "pagina vuota")
                if not dove:
                    st["buono"] = vero
                info["url"] = vero
                imp = {impronta(x): x for x in R}
                # due basi separate: se l'albo salta un giro, al ritorno si confronta con l'ultima lettura dell'albo e non si perde nessun atto
                base = "imp_home" if ripiego else "imp"
                prima = set(st.get(base, []))
                if ripiego:
                    info["nota"] = f"{ripiego}: intanto seguo le novità della home"
                if prima:
                    nuove = [x for k, x in imp.items() if k not in prima and re.search(filtro, x["t"], re.I)]
                    if nuove and len(nuove) <= 60:
                        c = {"id": pid + "-" + ora[:13], "sent": sid, "sic": sic, "snome": snome, "pag": pid, "pnome": pnome + (" (dalla home)" if ripiego else ""), "url": vero, "d": ora,
                             "righe": [{"t": x["t"], **({"u": x["u"]} if x.get("u") else {})} for x in sorted(nuove, key=lambda y: (0 if y.get("u") else 1))[:12]], "n": len(nuove)}
                        c["sha"] = hashlib.sha256(html.encode("utf-8", "ignore")).hexdigest()
                        # niente foto degli albi pretori: contengono nomi di privati e il repo è pubblico (resta l'impronta SHA-256)
                        if len(nuovi_tot) < 10 and "albo" not in pid:
                            f = foto_pagina(vero, re.sub(r"[^a-z0-9-]", "", c["id"].lower().replace(":", "-")))
                            if f:
                                c["foto"] = f
                        cambi.append(c)
                        nuovi_tot.append(c)
                        info["ultimo_cambio"] = ora
                    elif len(nuove) > 60:
                        info["nota"] = "pagina rifatta: nuova base"
                st[base] = list(imp.keys())[:1500]
                info["ok"] = True
                info["righe"] = len(R)
            except Exception as e:
                info["err"] = err_it(e)
                st.pop("dove", None) if "non trovato" in info["err"] else None
            stato["pagine"][pid] = st
            pagine[pid] = info
            time.sleep(0.8)
    lim = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=60)).strftime("%Y-%m-%dT%H:%M:%SZ")
    cambi = [c for c in cambi if c["d"] >= lim][-400:]
    pulisci_foto(cambi)
    S = [{"id": sid, "nome": snome, "ic": sic, "pagine": [p[0] for p in L]} for sid, snome, sic, L in SENTINELLE]
    os.makedirs(os.path.dirname(STATO), exist_ok=True)
    with open(STATO, "w", encoding="utf-8") as f:
        json.dump(stato, f)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"aggiornato": ora, "sentinelle": S, "pagine": pagine, "cambi": cambi}, f, ensure_ascii=False, separators=(",", ":"))
    ok = sum(1 for p in pagine.values() if p["ok"])
    print(f"Pagine controllate: {ok}/{len(pagine)} · cambiamenti nuovi: {len(nuovi_tot)}")
    for k, p in pagine.items():
        if not p["ok"]:
            print("  ✗", k, p["err"])
    # notifiche: al massimo 6 a giro, sul canale 📰 Notizie
    if notifica and os.environ.get("NTFY_TOPIC"):
        for c in nuovi_tot[:6]:
            try:
                r0 = c["righe"][0]
                notifica.invia(os.environ["NTFY_TOPIC"], notifica.scheda("sentinella", c["pnome"], [r0["t"][:200]] + [f"• {x['t'][:120]}" for x in c["righe"][1:3]] + ([f"…e altre {c['n'] - 3}"] if c["n"] > 3 else []) + ["👉 Apri l'app: i tecnici controllano se tocca una tua pratica."], link=r0.get("u") or c["url"], fonte=f"Sentinella {c['sic']} {c['snome']}"))
            except Exception as e:
                print("notifica non inviata:", e)


if __name__ == "__main__":
    main()
