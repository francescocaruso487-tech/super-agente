# v210: prova la guardia dei comandi distruttivi (.claude/hooks/guardia.py). Si lancia senza browser.
import json, pathlib, subprocess, sys
G = pathlib.Path(__file__).resolve().parents[2] / ".claude" / "hooks" / "guardia.py"
KO = []
def prova(tool, inp, bloccato):
    r = subprocess.run([sys.executable, str(G)], input=json.dumps({"tool_name": tool, "tool_input": inp}), capture_output=True, text=True)
    ok = (r.returncode == 2) == bloccato
    print(("  ✓ " if ok else "  ✗ ") + ("blocca " if bloccato else "lascia ") + json.dumps(inp, ensure_ascii=False)[:90])
    if not ok: KO.append(inp)
B = lambda c, x: prova("Bash", {"command": c}, x)
B("git push --force origin HEAD:main", True); B("git -c push.negotiate=true push -f origin main", True)
B("git push origin +HEAD:main", True); B("git push origin :main", True); B("git push origin --delete main", True)
B("cd x && git push --force-with-lease", True); B("rm -rf docs/data", True); B("rm -rf ./docs", True); B("rm -r scripts", True)
B("rm -rf /home/claude/super-agente/", True); B("rm -rf .github", True); B("gh api -X DELETE repos/a/b/git/refs/heads/x", True)
B("git -c push.negotiate=true push origin HEAD:main", False); B("git push -u origin mio-ramo", False); B("rm -rf /tmp/prova", False)
B("rm -f docs/vecchio.js", False); B("git checkout replica/screens", False); B("rm -rf replica/test/e2e/__pycache__", False)
B("gh api repos/a/b/actions/runs?per_page=5", False); B("grep -rf x docs", False)
prova("Write", {"file_path": "/home/claude/super-agente/docs/data/news.json"}, True)
prova("Edit", {"file_path": "/home/claude/super-agente/docs/assistenti.js"}, False)
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
