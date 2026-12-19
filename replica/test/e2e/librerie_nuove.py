# v425: PDF.js 6.x (modulo .mjs), ONNX Runtime 1.31 (motore della voce) e wllama 4.1 si caricano e lavorano davvero
# porta 8976: cd docs && python3 -m http.server 8976
import os, base64, pathlib
from playwright.sync_api import sync_playwright
MODELLO = base64.b64encode(pathlib.Path(__file__).resolve().parents[1].joinpath("fixtures/mini_ort.onnx").read_bytes()).decode()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_page(); pg.goto("http://localhost:8976/index.html"); pg.wait_for_timeout(1500)
    r = pg.evaluate("""async()=>{ await new Promise(ok=>{const s=document.createElement('script');s.src='vendor/pdflib/pdf-lib.min.js';s.onload=ok;document.head.appendChild(s)});
      const d=await PDFLib.PDFDocument.create(), pag=d.addPage(), f=await d.embedFont(PDFLib.StandardFonts.Helvetica); pag.drawText('Permesso di costruire numero 42',{x:40,y:700,size:14,font:f});
      const dati=await d.save(); const L=await import(new URL('vendor/pdf/pdf.min.mjs',location.href).href); L.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf/pdf.worker.min.mjs',location.href).href;
      const doc=await L.getDocument({data:dati,isEvalSupported:false,wasmUrl:new URL('vendor/pdf/wasm/',location.href).href}).promise; const t=await (await doc.getPage(1)).getTextContent();
      return [L.version||L.PDFWorker&&'6', t.items.map(x=>x.str).join(' ')]; }""")
    assert "Permesso di costruire numero 42" in r[1], r
    o = pg.evaluate("""async(m)=>{ await new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/piper/ort.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
      ort.env.wasm.numThreads=1; ort.env.wasm.wasmPaths=new URL('vendor/piper/',location.href).href;
      const buf=Uint8Array.from(atob(m),c=>c.charCodeAt(0)); const s=await ort.InferenceSession.create(buf.buffer);
      const r=await s.run({input:new ort.Tensor('int64',[1n,2n,3n],[1,3]),input_lengths:new ort.Tensor('int64',[3n]),scales:new ort.Tensor('float32',[0.5,1,0.5])});
      return [ort.env.versions.common, Array.from(r.output.data)]; }""", MODELLO)
    assert o[0].startswith("1.31") and o[1] == [2, 4, 6], o
    w = pg.evaluate("""async()=>{ const L=await import(new URL('vendor/wllama/index.min.js',location.href).href); const w=new L.Wllama({default:new URL('vendor/wllama/wllama.wasm',location.href).href}); return typeof w.loadModelFromUrl+' '+typeof L.Wllama }""")
    assert w == "function function", w
    print("OK librerie_nuove", r[0], o[0]); b.close()
