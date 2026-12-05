# v172: il fruscio / «trtrt» che la voce di Google aggiunge in fondo viene tagliato; la voce no.
from playwright.sync_api import sync_playwright
JS="""(()=>{const R=24000;
const parla=(sec,f0)=>{const n=Math.round(R*sec),a=new Float32Array(n);let ph=0;for(let k=0;k<n;k++){const t=k/R,f=f0*(1+0.15*Math.sin(2*Math.PI*1.3*t));ph+=2*Math.PI*f/R;const env=0.35+0.3*Math.sin(2*Math.PI*4*t)**2;let v=0;for(let h=1;h<8;h++)v+=Math.sin(h*ph)/h;a[k]=0.25*env*v;}
  for(let k=Math.round(n*0.4);k<Math.round(n*0.45);k++)a[k]=(Math.random()*2-1)*0.15; return a;};
const unisci=(...p)=>{const n=p.reduce((s,x)=>s+x.length,0),o=new Float32Array(n);let i=0;for(const x of p){o.set(x,i);i+=x.length}return o};
const fruscio=(sec,amp)=>{const a=new Float32Array(Math.round(R*sec));for(let k=0;k<a.length;k++)a[k]=(Math.random()*2-1)*amp;return a};
const trtrt=(sec)=>{const a=new Float32Array(Math.round(R*sec));for(let k=0;k<a.length;k++){a[k]=(k%700<60?(Math.random()*2-1)*0.8:(Math.random()*2-1)*0.05)}return a};
const sil=(sec)=>new Float32Array(Math.round(R*sec));
const casi={solo_voce:unisci(parla(2.0,140),sil(0.3)), voce_fruscio:unisci(parla(2.0,140),fruscio(0.8,0.4)), voce_trtrt:unisci(parla(2.0,110),sil(0.1),trtrt(1.0)), voce_bassa_fine:unisci(parla(1.5,200),parla(0.5,90).map(x=>x*0.3)), tutto_fruscio:fruscio(1.5,0.3)};
const out={};for(const [k,v] of Object.entries(casi)){const t0=performance.now();const p=window._pulisciAudio(v,R);out[k]=[+(v.length/R).toFixed(2),+(p.length/R).toFixed(2),Math.round(performance.now()-t0)+'ms']}return out})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    for k,v in pg.evaluate(JS).items(): print(k, "durata prima/dopo (s):", v)
    print("errori:",errs); b.close()
