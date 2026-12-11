# v231: il bot del territorio legge i CSV del MIMIT (riga «Estrazione», separatore | o ;), tiene solo la Campania,
# solo prezzi degli ultimi 10 giorni, self e servito separati, medie per provincia. python3 replica/test/territorio_bot.py
import os, sys
from datetime import datetime, timezone
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
import territorio as T
ko = []
def ok(c, m):
    print(("OK  " if c else "NO  ") + m); c or ko.append(m)
A = "idImpianto|Gestore|Bandiera|Tipo Impianto|Nome Impianto|Indirizzo|Comune|Provincia|Latitudine|Longitudine\n1|ROSSI SRL|Q8|Stradale|Q8 Caserta|VIA ROMA 1|CASERTA|CE|41.0731|14.3322\n2|X|Eni|Stradale|Eni Roma|VIA X|ROMA|RM|41.9|12.5\n3|Y|IP|Stradale|IP Napoli|VIA Y|NAPOLI|NA|40.85|14.26\n4|Z|Tamoil|Stradale|Errore|VIA Z|AVERSA|CE|0|0"
P = "Estrazione del 2026-12-11\nidImpianto|descCarburante|prezzo|isSelf|dtComu\n1|Benzina|1.789|1|11/12/2026 07:30:00\n1|Benzina|1.899|0|11/12/2026 07:30:00\n1|Gasolio|1.689|1|11/12/2026 07:30:00\n1|GPL|0.699|0|01/10/2026 07:30:00\n2|Benzina|1.7|1|11/12/2026 07:30:00\n3|Gasolio|1.659|1|10/12/2026 07:30:00\n4|Benzina|1.5|1|11/12/2026 07:30:00"
c = T.carburanti(A, P, datetime(2026, 12, 11, 8, tzinfo=timezone.utc)); I = {x["id"]: x for x in c["impianti"]}
ok(set(I) == {"1", "3"}, "solo Campania e coordinate valide")
ok(I["1"]["pr"]["B"] == [1.789, 1.899], "benzina: self e servito")
ok("L" not in I["1"]["pr"], "prezzo vecchio di oltre 10 giorni scartato")
ok(c["medie_self"]["CE"]["B"] == 1.789, "media per provincia")
c2 = T.carburanti(A.replace("|", ";"), P.replace("|", ";"), datetime(2026, 12, 11, 8, tzinfo=timezone.utc))
ok(len(c2["impianti"]) == 2, "anche col vecchio separatore «;»")
A3 = A.replace("Q8 Caserta", '"BAR DA MARIO')
ok(len(T.carburanti(A3, P, datetime(2026, 12, 11, 8, tzinfo=timezone.utc))["impianti"]) == 2, "una virgoletta non chiusa non si mangia le righe dopo")
ok(len(T.carburanti("\ufeffEstrazione del x\n" + A.replace("|", ";"), P, datetime(2026, 12, 11, 8, tzinfo=timezone.utc))["impianti"]) == 2, "file con BOM e riga «Estrazione»")
ok(T.tipo_carb("GNL") == "" and T.tipo_carb("Metano") == "M", "il GNL dei camion non si mescola al metano")
an = [[14.0, 41.0], [14.00001, 41.00001], [14.1, 41.0], [14.1, 41.1], [14.0, 41.0]]
ok(len(T.semplifica(an)) == 4, "i confini si semplificano senza perdere la forma")
print("TUTTO OK" if not ko else f"KO: {ko}"); sys.exit(1 if ko else 0)
