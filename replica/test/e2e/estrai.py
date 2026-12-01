from playwright.sync_api import sync_playwright
T=["Nuovo cliente Mario Rossi nato a Caserta il 12 marzo 1970 codice fiscale RSS MRA 70C12 B963 X telefono 333 123 4567, casa in via Roma 15 a Marcianise foglio 12 particella 345 sub 6 categoria A 2. Deve fare un nuovo cortile e l'immissione in fognatura",
   "Il cliente è Anna De Luca, nata il 3/7/1985, email anna.deluca chiocciola gmail punto com, terreno in località Ponteselice comune di Caserta foglio 7 particella 88",
   "Devo fare una successione per la casa in vico San Nicola 3"]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(); pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    for t in T: print(pg.evaluate("t=>JSON.stringify(window.estraiDatiCliente(t))",t))
    b.close()
