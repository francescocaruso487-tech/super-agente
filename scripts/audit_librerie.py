#!/usr/bin/env python3
"""v419 Audit delle librerie: per ogni libreria copiata in docs/vendor confronta la versione usata con l'ultima su npm
e chiede al registro npm se per quella versione ci sono vulnerabilità note (API pubblica «advisories/bulk», gratis, senza chiave).
Non installa e non cambia nulla: scrive solo docs/data/audit-librerie.json (o il percorso dato come primo argomento)."""
import json, re, sys, urllib.request, datetime, os, glob

RADICE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
V = os.path.join(RADICE, "docs", "vendor")

def leggi(percorso, rx):
    try:
        t = open(os.path.join(V, percorso), "r", encoding="utf-8", errors="ignore").read()
    except OSError:
        return None
    m = re.search(rx, t)
    return m.group(1) if m else None

# (nome da mostrare, pacchetto npm, versione letta dal file o scritta nei LEGGIMI/NOTICE del vendor)
LIBRERIE = [
    ("PDF.js (lettura PDF)", "pdfjs-dist", lambda: leggi("pdf/pdf.min.mjs", r"pdfjsVersion = (\d+\.\d+\.\d+)")),
    ("pdf-lib (PDF)", "pdf-lib", lambda: "1.17.1"),
    ("PDFKit (PDF impaginati)", "pdfkit", lambda: "0.21.0"),
    ("OpenLayers (mappa)", "ol", lambda: leggi("ol/ol.js", r'"(10\.\d+\.\d+)"')),
    ("proj4 (coordinate)", "proj4", lambda: leggi("proj4/proj4.js", r'"(2\.\d+\.\d+)"')),
    ("SheetJS (Excel)", "xlsx", lambda: "0.18.5"),
    ("ONNX Runtime (voce Piper)", "onnxruntime-web", lambda: leggi("piper/ort.min.js", r"ONNX Runtime Web v(\d+\.\d+\.\d+)")),
    ("transformers.js (IA sul telefono)", "@huggingface/transformers", lambda: leggi("transformers/NOTICE.txt", r"transformers\.js (\d+\.\d+\.\d+)")),
    ("web-llm (IA sul telefono)", "@mlc-ai/web-llm", lambda: leggi("webllm/NOTICE.txt", r"web-llm (\d+\.\d+\.\d+)")),
    ("wllama (IA sul telefono)", "@wllama/wllama", lambda: leggi("wllama/LEGGIMI.txt", r"wllama (\d+\.\d+\.\d+)")),
    ("Tesseract (lettura scansioni)", "tesseract.js", lambda: None),
    ("web-ifc (modelli BIM)", "web-ifc", lambda: "0.0.81" if os.path.isdir(os.path.join(V, "bim-0.0.81")) else None),
]

def aperture_pdf_senza_difesa():
    """PDF.js 3.x ha una falla (esecuzione di codice da un PDF costruito ad arte) che si chiude con isEvalSupported:false: ogni getDocument deve averlo."""
    brutte = []
    for f in sorted(glob.glob(os.path.join(RADICE, "docs", "*.js"))):
        t = open(f, encoding="utf-8", errors="ignore").read()
        for m in re.finditer(r"getDocument\(\{[^}]*\}", t):
            if "isEvalSupported:false" not in m.group(0).replace(" ", ""):
                brutte.append(os.path.basename(f))
    return brutte

NOTE = {
    "pdfjs-dist": "Dalla v425 PDF.js è alla 6.x (la falla della 3.x non c'è più); isEvalSupported:false resta in ogni punto dove l'app apre un PDF, per prudenza.",
    "xlsx": "Le correzioni (0.19.3 e successive) esistono solo sul sito di SheetJS, non su npm. Rischio solo con un file Excel costruito ad arte: i file si leggono sul telefono e non vanno online.",
}

def http(url, dati=None):
    r = urllib.request.Request(url, data=json.dumps(dati).encode() if dati else None, headers={"Content-Type": "application/json", "User-Agent": "rassegna-audit"})
    with urllib.request.urlopen(r, timeout=25) as f:
        return json.loads(f.read().decode())

def cmp(v):
    return tuple(int(x) for x in re.findall(r"\d+", v or "0")[:3])

def main(uscita):
    righe, richiesta = [], {}
    for nome, npm, leggi_v in LIBRERIE:
        try:
            v = leggi_v()
        except Exception:
            v = None
        try:
            ultima = http("https://registry.npmjs.org/" + npm.replace("/", "%2F") + "/latest").get("version")
        except Exception:
            ultima = None
        righe.append({"nota": NOTE.get(npm, ""), "nome": nome, "npm": npm, "versione": v, "ultima": ultima, "vulnerabilita": [], "indietro": bool(v and ultima and cmp(v) < cmp(ultima))})
        if v:
            richiesta[npm] = [v]
    errore = ""
    try:
        adv = http("https://registry.npmjs.org/-/npm/v1/security/advisories/bulk", richiesta) if richiesta else {}
        for r in righe:
            for a in adv.get(r["npm"], []):
                r["vulnerabilita"].append({"titolo": a.get("title", ""), "gravita": a.get("severity", ""), "versioni": a.get("vulnerable_versions", ""), "link": a.get("url", "")})
    except Exception as e:
        errore = "Non sono riuscito a interrogare il registro delle vulnerabilità: %s" % e
    out = {"data": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "errore": errore, "pdf_senza_difesa": aperture_pdf_senza_difesa(), "librerie": righe}
    os.makedirs(os.path.dirname(os.path.abspath(uscita)), exist_ok=True)
    with open(uscita, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    gravi = sum(len(r["vulnerabilita"]) for r in righe)
    print("Librerie: %d · vulnerabilità note: %d · indietro: %d" % (len(righe), gravi, sum(1 for r in righe if r["indietro"])))

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(RADICE, "docs", "data", "audit-librerie.json"))
