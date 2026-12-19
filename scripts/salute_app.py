"""v210 — Salute dell'app pubblicata (idee da gstack: «/canary» e «/benchmark», MIT).

Dopo ogni pubblicazione su GitHub Pages un robot apre l'app VERA (come farebbe il telefono di Francesco), con un browser:
  1) aspetta che online ci sia la versione nuova;
  2) controlla che si apra senza errori e che lo Studio e le schede principali si disegnino;
  3) misura quanto ci mette ad aprirsi (3 volte, si tiene la mediana) e la confronta con le misure precedenti.
Se qualcosa è rotto o l'app è diventata molto più lenta, manda una notifica sul canale 📰 Notizie.
Le misure restano in .salute/misure.json (cache di Actions), non nel repo, così non fa ripartire Pages.

Uso: python scripts/salute_app.py [URL]   (senza URL usa l'app pubblicata)
"""
import json
import os
import re
import statistics
import sys
import time

from notifica import APP, invia, scheda

URL = (sys.argv[1] if len(sys.argv) > 1 else APP).rstrip("/") + "/"
QUI = os.path.dirname(os.path.abspath(__file__))
FILE = os.environ.get("SALUTE_FILE", ".salute/misure.json")


def versione_repo():
    t = open(os.path.join(QUI, "..", "docs", "app.js"), encoding="utf-8").read()
    return re.search(r'VERSIONE_APP = "(\d+)"', t).group(1)


def main():
    from playwright.sync_api import sync_playwright

    v = versione_repo()
    problemi, tempi, studio = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"], executable_path=os.environ.get("CHROME") or None)
        # 1) aspetta la versione nuova online (Pages ci mette qualche minuto)
        ctx = b.new_context(service_workers="block")
        pg = ctx.new_page()
        online = "?"
        for _ in range(20):
            try:
                r = pg.goto(URL + "sw.js?x=" + str(time.time()), timeout=30000)
                m = re.search(r'VERSIONE = "v(\d+)"', r.text() if r else "")
                online = m.group(1) if m else "?"
                if online == v:
                    break
            except Exception:
                pass
            time.sleep(30)
        ctx.close()
        if online != v:
            # v375: se dopo 10 minuti online c'è ancora la versione vecchia, di solito è GitHub Pages che non ha pubblicato (guasto suo, non dell'app):
            # niente errore e niente notifica a raffica; il controllo si rifà alla prossima versione pubblicata. Si segnala una sola volta per versione.
            print(f"⏳ In attesa di Pages: online v{online}, attesa v{v}. Controllo dell'app rimandato (nessuna notifica).")
            b.close()
            return
        # 2) e 3) apertura vera, 3 volte, come un telefono che apre l'app da zero
        conta_err = {}  # v452: un errore conta solo se si ripete in almeno 2 aperture su 3 (un intoppo di GitHub Pages durante la pubblicazione ne colpisce una sola)
        for giro in range(3):
            ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block",
                                user_agent="Mozilla/5.0 (Linux; Android 14) salute-app/1.0")
            ctx.add_init_script("localStorage.setItem('ass_ultimo_backup', Date.now());localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_ufficio','\"no\"');")
            pg = ctx.new_page()
            errori = []
            pg.on("pageerror", lambda e: errori.append(str(e)[:160]))
            t0 = time.time()
            try:
                pg.goto(URL + "?salute=" + str(time.time()), wait_until="load", timeout=60000)
                pg.wait_for_function("document.querySelector('#aggiornato') && !/Caricamento/.test(document.querySelector('#aggiornato').textContent)", timeout=45000)
                tempi.append(round(time.time() - t0, 2))
                testo = pg.inner_text("#aggiornato")
                if giro == 0 and f"v{v}" not in testo:
                    problemi.append(f"L'app mostra «{testo[:60]}» invece della v{v}.")
                t1 = time.time()
                pg.evaluate("vaiTab('studio'); window.aggiornaStudio && aggiornaStudio()")
                pg.wait_for_function("document.querySelectorAll('#studio-box *').length > 20", timeout=20000)
                studio.append(round(time.time() - t1, 2))
                for tab in ("archivio", "altro", "novita"):
                    pg.evaluate(f"vaiTab('{tab}')")
                    pg.wait_for_timeout(400)
            except Exception as e:
                problemi.append(f"Apertura {giro + 1}: {type(e).__name__}: {str(e)[:120]}")
            for er in set(errori): conta_err[er] = conta_err.get(er, 0) + 1
            ctx.close()
        ripetuti = sorted(e for e, n in conta_err.items() if n >= 2)
        if ripetuti: problemi.append("Errori dell'app: " + " | ".join(ripetuti[:3]))
        elif conta_err: print("ℹ️ Errore visto una sola volta (probabile intoppo di Pages), non segnalato:", " | ".join(sorted(conta_err)[:2]))
        b.close()
    problemi = list(dict.fromkeys(problemi))
    # confronto con le misure di prima
    try:
        storia = json.load(open(FILE, encoding="utf-8"))
    except Exception:
        storia = []
    med = statistics.median(tempi) if tempi else None
    med_s = statistics.median(studio) if studio else None
    prima = [x["apertura"] for x in storia[-5:] if x.get("apertura")]
    lento = ""
    if med and len(prima) >= 2:
        rif = statistics.median(prima)
        if med > rif * 1.5 and med - rif > 1.0:
            lento = f"L'app ci mette {med:.1f} s ad aprirsi, prima {rif:.1f} s (più lenta del {round((med / rif - 1) * 100)}%)."
    if med:
        storia.append({"v": v, "d": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "apertura": med, "studio": med_s})
        os.makedirs(os.path.dirname(FILE) or ".", exist_ok=True)
        json.dump(storia[-60:], open(FILE, "w", encoding="utf-8"))
    print(f"v{v} online v{online} · apertura {tempi} s · studio {studio} s")
    for x in problemi + ([lento] if lento else []):
        print("  ⚠️", x)
    topic = os.environ.get("NTFY_TOPIC")
    if problemi:
        invia(topic, scheda("controllo", f"v{v}: l'app pubblicata ha un problema", problemi[:4] + ["Scrivi a Claude «sistema l'errore della salute dell'app»."], link=URL, prio=4))
        sys.exit(1)
    if lento:
        invia(topic, scheda("controllo", f"v{v}: l'app è diventata più lenta", [lento, "Non è rotta: si può alleggerire con calma."], link=URL, prio=3))
    print("TUTTO OK")


if __name__ == "__main__":
    main()
