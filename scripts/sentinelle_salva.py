"""v210 — Salvataggio sicuro del giro delle sentinelle (lavoro «salva», senza il browser scaricato da fuori).

Il giro gira in un lavoro SENZA permesso di scrivere nel repo. Qui si controlla quello che ha prodotto prima di pubblicarlo:
- sentinelle.json deve essere JSON valido con la forma giusta; le «foto» devono puntare a data/foto-sentinelle/<nome>.jpg;
- nella cartella delle foto entrano solo file .jpg che sono davvero JPEG, al massimo 40, ciascuno sotto 400 KB.
Uso: python scripts/sentinelle_salva.py /tmp/giro
"""
import json
import os
import re
import shutil
import sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/giro"
DST = "docs/data"
FOTO = re.compile(r"^data/foto-sentinelle/[a-z0-9-]{1,80}\.jpg$")
NOME = re.compile(r"^[a-z0-9-]{1,80}\.jpg$")


def trova(nome):
    for radice, _, files in os.walk(SRC):
        if nome in files:
            return os.path.join(radice, nome)
    return None


def main():
    js = trova("sentinelle.json")
    if not js:
        sys.exit("manca sentinelle.json")
    d = json.load(open(js, encoding="utf-8"))
    assert isinstance(d, dict) and isinstance(d.get("cambi"), list) and isinstance(d.get("pagine"), dict), "forma sbagliata"
    fdir = os.path.join(os.path.dirname(js), "foto-sentinelle")
    buone = set()
    if os.path.isdir(fdir):
        for f in sorted(os.listdir(fdir))[-40:]:
            p = os.path.join(fdir, f)
            if NOME.match(f) and os.path.isfile(p) and not os.path.islink(p) and os.path.getsize(p) < 400_000:
                with open(p, "rb") as fh:
                    if fh.read(3) == b"\xff\xd8\xff":
                        buone.add(f)
    for c in d["cambi"]:
        if c.get("foto") and not (FOTO.match(str(c["foto"])) and c["foto"].split("/")[-1] in buone):
            c.pop("foto", None)
    out = os.path.join(DST, "foto-sentinelle")
    if os.path.isdir(out):
        shutil.rmtree(out)
    if buone:
        os.makedirs(out)
        for f in buone:
            shutil.copyfile(os.path.join(fdir, f), os.path.join(out, f))
    with open(os.path.join(DST, "sentinelle.json"), "w", encoding="utf-8") as fh:
        json.dump(d, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"ok: {len(d['cambi'])} cambi, {len(buone)} foto")


if __name__ == "__main__":
    main()
