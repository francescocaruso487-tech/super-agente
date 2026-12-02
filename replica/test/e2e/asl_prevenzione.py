# 🏥 ASL e prevenzione: modelli, guide, calcolatore requisiti igienici, aree notizie
import json, re
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    K=["notifica250","art67","art65","igienico","notsanitaria","mca","radon","legionella"]
    print("modelli:", ev(f"{json.dumps(K)}.map(k=>!!(window.MODELLI[k]&&window.GUIDE[k]))"))
    print("per sicurezza:", ev("Object.entries(MODELLI).filter(([k,m])=>(m.per||[]).includes('sicurezza')).length"))
    c="CALCOLI.CALC.find(c=>c.id==='igiene')"
    def calc(v): return re.sub(r'<[^>]+>',' | ',ev(f"(()=>{{const c={c};const v=Object.fromEntries(c.campi.map(f=>[f[0],f[2]]));Object.assign(v,{json.dumps(v)});return c.calc(v)}})()"))
    t=calc({}); print("esempio:", re.sub(r'(\s*\|\s*)+',' | ',t)[:420])
    t=calc({"ab":"5","vani":"Soggiorno 13 1,5 / Letto matrimoniale 14 1,8 / Letto 8 0,8 / Bagno 4 0","h":"2,60"}); print("errori trovati:", re.sub(r'(\s*\|\s*)+',' | ',t).split('Esito')[1][:220])
    t=calc({"ab":"1","vani":"Monolocale 22 3 / Bagno 4 0","h":"2,45","tipo":"Edificio esistente: deroghe Salva Casa (art. 24 c. 5-bis D.P.R. 380)"}); print("Salva Casa:", "✅ requisiti minimi" in t, "20" in t)
    R=__import__("pathlib").Path(__file__).resolve().parents[3]; a=json.load(open(R/"aree.json"))["aree"]; s=json.load(open(R/"sources.json"))["fonti"]
    print("aree:", a["sicurezza"]["nicchia"], a["prevenzione"]["nome"], a["sicurezza_tech"]["nicchia"], "| fonti ASL:", [f["id"] for f in s if "prevenzione" in (f.get("aree") or [])])
    print("errori:", errs); b.close()
