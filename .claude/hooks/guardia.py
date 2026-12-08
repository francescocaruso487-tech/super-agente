#!/usr/bin/env python3
# v210 — Guardia contro i comandi distruttivi (idea da gstack «/careful», MIT). Scelta da Francesco l'8/12.
# Claude Code la chiama prima di ogni comando Bash e di ogni modifica ai file (vedi .claude/settings.json).
# Blocca (uscita 2) solo le cose che possono cancellare il lavoro di Francesco o di un'altra chat, che non si possono disfare:
#  - push forzati o cancellazione di main (sovrascrivono le versioni pubblicate da altre chat);
#  - rm -r su cartelle intere dell'app (docs, docs/data, scripts, replica, .github, .claude) o sulla radice del repo;
#  - cancellazioni via API di GitHub (rami, rilasci, file);
#  - modifiche a mano di docs/data/*.json (li scrivono solo i bot).
import json, re, sys
try:
    d = json.load(sys.stdin)
except Exception:
    sys.exit(0)
ti = d.get("tool_input") or {}
def blocca(perche):
    print(f"🛑 Guardia del repo: {perche} Se serve davvero, chiedilo a Francesco e fallo fare a lui.", file=sys.stderr)
    sys.exit(2)
if d.get("tool_name") in ("Edit", "Write", "MultiEdit", "NotebookEdit"):
    f = str(ti.get("file_path") or ti.get("notebook_path") or "")
    if re.search(r"(^|/)docs/data/[^/]+\.json$", f):
        blocca("i file in docs/data li scrivono solo i bot: correggi lo script in scripts/, non il dato.")
    sys.exit(0)
cmd = " " + re.sub(r"\s+", " ", str(ti.get("command") or "")) + " "
for parte in re.split(r"&&|\|\||;|\|", cmd):
    p = " " + parte.strip() + " "
    if re.search(r" git( -\S+(?: \S+)?)* push ", p):
        if re.search(r" (--force|-f|--force-with-lease\S*|--mirror|--delete|-d) ", p) or re.search(r" \+\S+", p):
            blocca("push forzato o cancellazione di un ramo: sovrascriverebbe le versioni pubblicate da altre chat. Fai rebase su origin/main e un push normale.")
        if re.search(r" :(refs/heads/)?main ", p):
            blocca("questo comando cancellerebbe il ramo main.")
    if re.search(r" (sudo )?rm ", p) and re.search(r" -\w*[rR]", p):
        bersagli = [t.strip("'\"") for t in p.split()[1:] if not t.startswith("-")]
        for b in bersagli:
            n = re.sub(r"^(\./|/home/claude/super-agente/?)", "", b).rstrip("/")
            if n in ("", ".", "*", "~", "/", "docs", "docs/data", "docs/*", "scripts", "replica", ".github", ".claude", ".git") or n.startswith("docs/data"):
                blocca(f"«rm -r {b}» cancellerebbe una parte intera dell'app.")
    if re.search(r" gh api ", p) and re.search(r" (-X|--method) ?DELETE ", p, re.I):
        blocca("cancellazione tramite l'API di GitHub.")
    if re.search(r" git branch ", p) and re.search(r" -D ", p) and re.search(r" main ", p):
        blocca("questo comando cancellerebbe il ramo main.")
sys.exit(0)
