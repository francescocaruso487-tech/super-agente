# v230: il bot delle vicende unisce la stessa notizia di più testate e lo stesso provvedimento, NON unisce provvedimenti diversi
# né sezioni diverse, niente catene giganti. python3 replica/test/vicende_bot.py
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
import vicende
def n(i, t, s="", nic="edilizia", d="2026-12-01"):
    return {"id": i, "titolo": t, "sintesi": s, "nicchia": nic, "pubblicata": d + "T10:00:00Z"}
riempi = [n(f"z{k}", f"Notizia di riempimento numero {k} su argomento {k} diverso parola{k} tema{k}") for k in range(400)]
N = riempi + [
    n("a1", "Salva casa, il decreto cambia le tolleranze costruttive per le verande", "Il D.L. 69/2024 tolleranze verande"),
    n("a2", "Salva casa: tolleranze costruttive e verande, cosa cambia col decreto", "Il D.L. 69/2024 e le verande", d="2026-12-03"),
    n("a3", "Conversione del decreto 69/2024: le tolleranze costruttive", "legge di conversione del D.L. 69/2024", d="2026-12-20"),
    n("b1", "Decreto 105/2024 sulle tolleranze costruttive delle verande", "D.L. 105/2024 tolleranze verande"),
    n("c1", "Salva casa, il decreto cambia le tolleranze costruttive per le verande", "tolleranze verande", nic="politica"),
]
G = vicende.raggruppa(N)
gr = {i: tuple(g) for g in G for i in g}
ko = []
def ok(c, m):
    print(("OK  " if c else "NO  ") + m); c or ko.append(m)
ok(gr.get("a1") and "a2" in gr["a1"], "stessa notizia da due testate = una vicenda")
ok(gr.get("a1") and "a3" in gr["a1"], "lo stesso decreto che va avanti nei giorni resta nella vicenda")
ok("b1" not in gr.get("a1", ()), "un decreto diverso è una vicenda diversa")
ok("c1" not in gr.get("a1", ()), "sezioni diverse non si uniscono")
ok(max(len(g) for g in G) <= vicende.MAX, "nessuna vicenda gigante")
print("TUTTO OK" if not ko else f"KO: {ko}"); sys.exit(1 if ko else 0)
