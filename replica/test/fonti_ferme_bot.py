# v460: Camera in manutenzione, governo dalla pagina ufficiale, albi nelle tabelle e ripiego sulla home (tutto con pagine finte, senza rete)
import json, os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
import politica as P, sentinelle as S
ko = 0
def ok(c, m):
    global ko
    print(("✓ " if c else "✗ ") + m); ko += not c
AVV = "dati.camera.it - Endpoint SPARQL sospeso per manutenzione.\nIl servizio sara' riaperto entro il 25 gennaio 2027.\n"
class R:
    def __init__(s, t, c=200): s.text, s.status_code = t, c
    def raise_for_status(s):
        if s.status_code >= 400: raise P.requests.HTTPError(str(s.status_code))
    def json(s): return json.loads(s.text)
n = [0]
def get(*a, **k): n[0] += 1; return R(AVV, 503)
P.requests.get, P.time.sleep = get, lambda s: None
ok("25 gennaio 2027" in P.manutenzione(AVV) and P.manutenzione("errore qualsiasi") is None, "riconosce l'avviso di manutenzione con la data")
for f in (P.leggi_votazioni, P.leggi_proposte, P.leggi_capigruppo):
    try: f(); ok(False, f.__name__)
    except P.Manutenzione: ok(True, f"{f.__name__}: in pausa, non errore")
ok(n[0] == 1, "la Camera si interroga una volta sola, non decine")
box = lambda nome, ruolo: f'<div><h3 class="title"><a href="https://www.governo.it/it/governo/meloni/x/y ">{nome}</a></h3><p>{ruolo}</p></div>'
H = "<main>" + '<div><h4>Presidente del Consiglio dei Ministri</h4> <h3 class="title"> <a href="https://www.governo.it/it/governo/meloni/presidente-del-consiglio/x ">Anna Rossi</a> </h3></div>' + box("Luca Bianchi", "Vice Presidente") + "<h1>Sottosegretari alla Presidenza del Consiglio dei Ministri</h1>" + box("Ugo Verdi", "Sottosegretario di Stato") + "".join(f"<h3>Ministero della Prova {i}</h3>" + box(f"Nome{chr(65+i)} Cognome{chr(65+i)}", " Ministro ") + box("Vice Tale", "Vice Ministro") for i in range(20)) + "</main>"
P.scarica = lambda u: H
g = P.leggi_governo(); q = {x["nome"]: x["ruolo"] for x in g["persone"]}
ok(g["persone"][0]["nome"] == "Anna Rossi" and q["Luca Bianchi"].startswith("Vicepresidente") and q["NomeA CognomeA"] == "Ministro della Prova 0", "governo letto dalla pagina ufficiale")
ok("Ugo Verdi" not in q and "Vice Tale" not in q, "sottosegretari e viceministri esclusi")
P.scarica = lambda u: "<main>altro</main>"
try: P.leggi_governo(); ok(False, "pagina cambiata")
except ValueError: ok(True, "pagina cambiata: errore, i dati buoni restano")
# sentinelle
T = "<form><table>" + "".join(f"<tr><td>{i}/2026</td><td>Permesso di costruire in sanatoria numero {i}</td></tr>" for i in range(8)) + "</table></form>"
HOME = "<body>" + "".join(f'<a href="/n{i}">Avviso pubblico del Comune numero {i}</a>' for i in range(8)) + '<a href="https://albo.test/">Albo pretorio</a></body>'
ok(len(S.righe("https://a.test/", T)) < 5 <= len(S.righe("https://a.test/", T, moduli=True)), "albo dentro un modulo: letto riga per riga")
ok(S.righe("https://b.test/", '<a href="x/Burc_2026.pdf;jsessionid=AB.c"><img></a>', moduli=True)[0] == {"t": "Documento Burc_2026.pdf", "u": "https://b.test/x/Burc_2026.pdf"}, "bollettino dietro un'immagine: nome del file, senza codice di sessione")
d = tempfile.mkdtemp(); S.OUT, S.STATO, S.OBSCURA, S.notifica = d + "/o.json", d + "/s.json", None, None; S.time.sleep = lambda s: None; S.pulisci_foto = lambda c: None
S.SENTINELLE = [("comuni", "Comuni", "📍", [("albo-x", "X · albo", ["https://x.test/"], r"albo", S.TUTTO)])]
blocco = [True]; extra = [""]
def scarica(u, s):
    if "albo.test" in u:
        if blocco[0]: raise ValueError("403 Forbidden")
        return u, T
    return u, HOME + extra[0]
S.scarica = scarica
def giro(): S.main(); return json.load(open(S.OUT))
o = giro(); pg = o["pagine"]["albo-x"]
ok(pg["ok"] and "403" in pg["nota"] and "home" in pg["nota"], "albo bloccato: segue la home e lo dice")
extra[0] = '<a href="/n99">Avviso nuovo sul piano urbanistico</a>'
o = giro(); ok(len(o["cambi"]) == 1 and "piano urbanistico" in o["cambi"][0]["righe"][0]["t"], "novità della home segnalata una volta") if "dalla home" in o["cambi"][0]["pnome"] else ok(False, "manca «dalla home»")
blocco[0] = False
o = giro(); ok(len(o["cambi"]) == 1 and "nota" not in o["pagine"]["albo-x"], "l'albo torna leggibile: nuova base, nessun avviso finto")
blocco[0] = True; giro(); blocco[0] = False
T = T.replace("<table>", "<table><tr><td>99/2026</td><td>Ordinanza nuova uscita durante il guasto</td></tr>")
o = giro(); ok(len(o["cambi"]) == 2 and "Ordinanza nuova" in o["cambi"][1]["righe"][0]["t"], "albo fermo un giro: l'atto uscito nel frattempo viene segnalato")
sys.exit(ko)
