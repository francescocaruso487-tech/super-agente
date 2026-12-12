# v299: voce migliore (Piper) per la lettura. Il download delle voci da Hugging Face non si può provare dal container: qui si prova il motore locale
# (fonetica italiana e wasm di onnxruntime), la lettura con voce finta e il ripiego sul telefono. Server: cd docs && python3 -m http.server 8921
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
TXT = "/tmp/vp_doc.txt"
open(TXT, "w").write("Articolo uno. Le distanze tra fabbricati non possono essere inferiori a dieci metri. " * 5)
FINTA = """(()=>{ window.__parlato=[]; window.__voci=[{lang:'it-IT',name:'Italiano locale',localService:true}];
 window.SpeechSynthesisUtterance=function(t){this.text=t};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>window.__voci,cancel(){},addEventListener(){},speak(u){window.__parlato.push(u.text);setTimeout(()=>{u.onend&&u.onend()},300)}}}); })();"""
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT); ctx.add_init_script("localStorage.setItem('bib_auto','0')"); ctx.add_init_script(FINTA)
    hf = []; ctx.route("**/huggingface.co/**", lambda r: (hf.append(r.request.url), r.abort()))
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8921/"); pg.wait_for_timeout(1500)
    ok(not hf, "all'apertura non si scarica niente")
    # 1) fonetica italiana locale (espeak dentro piper_phonemize)
    ph = pg.evaluate("""(async()=>{ const m = await import('/vendor/piper/piper-DeOu3H9E.js'); let out=null;
      const inst = await m.createPiperPhonemize({ print:(l)=>{out=JSON.parse(l)}, printErr:()=>{}, locateFile:(l)=>l.endsWith('.wasm')?'/vendor/piper/piper_phonemize.wasm':l.endsWith('.data')?'/vendor/piper/piper_phonemize.data':l });
      await inst.callMain(['-l','it','--input',JSON.stringify([{text:'Le distanze tra fabbricati.'}]),'--espeak_data','/espeak-ng-data']); return out && out.phoneme_ids ? out.phoneme_ids.length : 0; })()""")
    ok(ph > 10, f"la fonetica italiana gira sul telefono, senza rete ({ph} suoni)")
    # 2) onnxruntime: il wasm parte (con un file non valido deve dare errore di modello, non di caricamento)
    r = pg.evaluate("""(async()=>{ await VocePiper._carica(); const o=globalThis.ort; o.env.wasm.numThreads=1; o.env.wasm.wasmPaths='/vendor/piper/'; try{ await o.InferenceSession.create(new Uint8Array([1,2,3,4])); return 'ok?'; }catch(e){ return String(e.message||e).slice(0,100); } })()""")
    ok("wasm" not in r.lower() or "model" in r.lower() or "protobuf" in r.lower() or "parse" in r.lower(), f"il motore onnxruntime si avvia dai file locali (errore atteso sul file finto: {r})")
    ok(not [u for u in hf], "nessuna chiamata a Hugging Face finora")
    # 3) lettura con voce migliore finta
    pg.evaluate("document.querySelector('[data-biblioteca]').click()"); pg.wait_for_timeout(500)
    pg.set_input_files("#bib-file", [TXT]); pg.wait_for_function("document.querySelectorAll('#bib-ov .bib-doc').length===1", timeout=60000)
    idd = pg.evaluate("document.querySelector('#bib-ov [data-bib-voce]').dataset.bibVoce")
    pg.evaluate(f"Lettura.avvia('{idd}', 'Doc', false)"); pg.wait_for_timeout(600)
    t = pg.inner_text("#lt-bar"); ok("Scarica la voce migliore" in t, "senza voce scaricata il lettore la propone")
    pg.evaluate("Lettura.ferma()")
    WAV = "(()=>{const n=2400,b=new ArrayBuffer(44+n*2),v=new DataView(b);const w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);return new Blob([b],{type:'audio/wav'});})()"
    pg.evaluate("localStorage.setItem('voce_piper_id','it_IT-paola-medium'); window.__sint=[]; VocePiper.sintetizza=async(t)=>{window.__sint.push(t); return " + WAV + ";}")
    pg.evaluate("window.__parlato=[]"); pg.evaluate(f"Lettura.avvia('{idd}', 'Doc', false)"); pg.wait_for_timeout(2500)
    n = pg.evaluate("window.__sint.length"); ok(n >= 2 and pg.evaluate("window.__sint.some(x=>x&&x.includes('distanze'))"), f"con la voce migliore legge a frasi ({n} sintetizzate) e prepara la successiva")
    ok(len(pg.evaluate("window.__parlato")) == 0, "con la voce migliore la voce del telefono non parla")
    ok("Voce: migliore" in pg.inner_text("#lt-bar"), "il tasto dice quale voce è in uso")
    # 4) ripiego: se la voce migliore va in errore, parla il telefono
    pg.evaluate("Lettura.ferma()"); pg.evaluate("void (VocePiper.sintetizza=async()=>{throw new Error('rotta')}); window.__parlato=[]")
    pg.evaluate(f"Lettura.avvia('{idd}', 'Doc', false)"); pg.wait_for_timeout(1500)
    ok(len(pg.evaluate("window.__parlato")) >= 1 and "voce del telefono" in pg.inner_text("#lt-bar"), "se la voce migliore non parte, ripiega sul telefono e lo dice")
    ok(not errs, "nessun errore JS: " + str(errs[:2]))
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
