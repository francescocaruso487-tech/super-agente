# v440: dettatura nativa dell'APK: con il pezzo nativo presente nasce un SpeechRecognition che lo usa. Server: cd docs && python3 -m http.server 8884
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = """(()=>{try{delete window.webkitSpeechRecognition;delete window.SpeechRecognition}catch(e){}const L={};const SR={checkPermissions:async()=>({speechRecognition:'granted'}),requestPermissions:async()=>({speechRecognition:'granted'}),
 addListener:async(n,f)=>{L[n]=f;return{remove:async()=>{delete L[n]}}},
 start:async(o)=>{window.__opz=o;L.partialResults&&L.partialResults({matches:['salve']});return{matches:['salve ingegnere']}},stop:async()=>{},forceStop:async()=>{}};
 window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:n=>n==='SpeechRecognition',registerPlugin:n=>n==='SpeechRecognition'?SR:{}};})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8884/"); pg.wait_for_timeout(1500)
    ok(pg.evaluate("!!window.NativoApk && NativoApk.dettaturaNativa===true && typeof window.webkitSpeechRecognition==='function'"), "nasce il riconoscimento vocale nativo")
    r = pg.evaluate("""()=>new Promise(res=>{const r=new webkitSpeechRecognition();r.lang='it-IT';const t=[];let fin='',end=false;
      r.onresult=e=>{const x=e.results[e.resultIndex];t.push([x[0].transcript,x.isFinal])};r.onend=()=>res({t,opz:window.__opz});r.start()})""")
    ok(r["t"] == [["salve", False], ["salve ingegnere", True]], f"risultati parziale e finale: {r['t']}")
    ok(r["opz"]["language"] == "it-IT" and r["opz"]["partialResults"], "chiede l'italiano con i risultati parziali")
    ok(not errs, f"nessun errore: {errs[:2]}")
    b.close()
print("KO:", KO); sys.exit(1 if KO else 0)
