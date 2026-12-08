# v215 — prova di scripts/pubblica_ponte.py con un Cloudflare finto (nessuna rete): tiene i collegamenti, manda il codice giusto,
# salta senza segreti, si ferma se Cloudflare rifiuta o se dopo il ponte perde la memoria.
# Si lancia: python3 replica/test/pubblica_ponte_prova.py
import json, os, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, HTTPServer

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ok = True
def check(c, m):
    global ok; print(("OK  " if c else "ERR ") + m); ok = ok and c

ST = {"put": None, "rifiuta": False, "perde": False, "caricato": False}
class Finto(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def manda(self, j, s=200):
        b = json.dumps(j).encode(); self.send_response(s); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path == "/ponte/": return self.manda({"ponte": "Super Agente", "ok": True, "ufficio": not (ST["perde"] and ST["caricato"]), "ai": True, "browser": True})
        if self.headers.get("Authorization") != "Bearer tok123": return self.manda({"success": False, "errors": [{"message": "Authentication error"}]}, 403)
        if self.path == "/client/v4/accounts/acc1/workers/scripts/ponte/settings":
            return self.manda({"success": True, "result": {"compatibility_date": "2026-03-24", "compatibility_flags": ["nodejs_compat"], "usage_model": "standard", "logpush": False,
                "bindings": [{"type": "kv_namespace", "name": "STUDIO", "namespace_id": "x"}, {"type": "ai", "name": "AI"}, {"type": "browser", "name": "BROWSER"}, {"type": "secret_text", "name": "TG"}]}})
        if self.path == "/client/v4/accounts?per_page=50": return self.manda({"success": True, "result": [{"id": "acc1", "name": "Francesco"}]})
        if self.path == "/client/v4/accounts/acc1/workers/subdomain": return self.manda({"success": True, "result": {"subdomain": "francesco"}})
        self.manda({"success": False, "errors": [{"message": "not found"}]}, 404)
    def do_PUT(self):
        n = int(self.headers.get("Content-Length") or 0); ST["put"] = (self.path, self.headers.get("Content-Type"), self.rfile.read(n))
        if ST["rifiuta"]: return self.manda({"success": False, "errors": [{"code": 10021, "message": "Uncaught SyntaxError"}]}, 400)
        ST["caricato"] = True; self.manda({"success": True, "result": {"id": "ponte"}})

srv = HTTPServer(("127.0.0.1", 0), Finto); threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_port}"
def lancia(**env):
    e = {k: v for k, v in os.environ.items() if not k.startswith("CF_")}; e.update(CF_API=base + "/client/v4", CF_URL_PROVA=base + "/ponte/", **env)
    p = subprocess.run([sys.executable, os.path.join(R, "scripts", "pubblica_ponte.py")], env=e, capture_output=True, text=True, timeout=60)
    return p.returncode, p.stdout + p.stderr

c, out = lancia()
check(c == 0 and "non ancora acceso" in out and ST["put"] is None, "senza segreti salta senza errori (il workflow resta verde)")
c, out = lancia(CF_API_TOKEN="tok123", CF_ACCOUNT_ID="acc1")
check(c == 0 and ST["put"] is not None, "con i segreti pubblica il codice (%s)" % out.strip().splitlines()[:1])
path, tipo, corpo = ST["put"]
check(path == "/client/v4/accounts/acc1/workers/scripts/ponte" and tipo.startswith("multipart/form-data; boundary="), "invio al Worker «ponte» in un pacchetto multipart")
b = tipo.split("boundary=")[1].encode()
parti = [x for x in corpo.split(b"--" + b) if x.strip(b"-\r\n")]
meta = json.loads(parti[0].split(b"\r\n\r\n", 1)[1].rsplit(b"\r\n", 1)[0])
check(meta["main_module"] == "ponte.js" and meta["keep_bindings"] == ["ai", "browser", "kv_namespace", "secret_text"], "tiene memoria KV, IA, Browser e segreti (%s)" % meta.get("keep_bindings"))
check(meta.get("compatibility_date") == "2026-03-24" and meta.get("compatibility_flags") == ["nodejs_compat"], "tiene data di compatibilità e impostazioni (%s)" % {k: meta.get(k) for k in ("compatibility_date", "compatibility_flags")})
codice = parti[1].split(b"\r\n\r\n", 1)[1].rsplit(b"\r\n", 1)[0]
check(codice == open(os.path.join(R, "replica", "ponte-cloudflare.js"), "rb").read() and b"application/javascript+module" in parti[1].split(b"\r\n\r\n", 1)[0], "il codice inviato è identico a replica/ponte-cloudflare.js")
ST["put"] = None; c, out = lancia(CF_API_TOKEN="tok123")
check(c == 0 and "trovato da solo" in out and ST["put"] and ST["put"][0].endswith("/accounts/acc1/workers/scripts/ponte"), "senza l'Account ID lo trova da solo")
c, out = lancia(CF_API_TOKEN="sbagliato", CF_ACCOUNT_ID="acc1")
check(c == 1 and "Authentication error" in out, "permesso sbagliato = errore chiaro (il workflow avvisa Francesco)")
ST["rifiuta"] = True; c, out = lancia(CF_API_TOKEN="tok123", CF_ACCOUNT_ID="acc1")
check(c == 1 and "non ha accettato" in out and "SyntaxError" in out, "codice rifiutato da Cloudflare = errore con il motivo")
ST["rifiuta"] = False; ST["perde"] = True; ST["caricato"] = False; c, out = lancia(CF_API_TOKEN="tok123", CF_ACCOUNT_ID="acc1")
check(c == 1 and "perso «ufficio»" in out, "se dopo l'aggiornamento il ponte perde la memoria dell'ufficio, se ne accorge")
srv.shutdown()
print("TUTTO OK" if ok else "CI SONO ERRORI"); sys.exit(0 if ok else 1)
