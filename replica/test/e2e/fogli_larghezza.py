# porta 8970: i fogli (.sk-ov) non devono mai allargarsi oltre lo schermo (v422)
# server: cd docs && python3 -m http.server 8970
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 390, "height": 800})
    pg.goto("http://localhost:8970/index.html"); pg.wait_for_timeout(1500)
    r = pg.evaluate("""()=>{const o=document.createElement('div');o.className='sk-ov';
    const row=`<div class="bib-r"><b><a href="#">sakutto/capacitor-document-scanner-molto-lungo</a></b> · ⭐ 341 · <b>utile per te 72/100</b> · salute 90/100 · MIT · TypeScript<div class="ass-nota"><span>Classe A · nel browser del telefono → integrarlo (prova isolata prima) e altre parole molto lunghe</span></div></div>`;
    const gis=`<div class="bib-r"><b>https://wms.cartografia.agenziaentrate.gov.it/inspire</b> · WMS <button class="mini">Togli</button><div>${['Province - Uffici','Mappe','Acque','Strade'].map(n=>`<label class="ass-nota" style="display:block"><input type="checkbox"> ${n}</label>`).join('')}</div></div>`;
    o.innerHTML='<div class="sk-box"><div class="sk-top"><b>Radar dei repo</b><button class="mini">✕</button></div>'+row.repeat(3)+gis+'</div>';
    document.body.appendChild(o);
    return [o.scrollWidth, [...o.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>392).length]}""")
    assert r[0] <= 390 and r[1] == 0, f"foglio più largo dello schermo: {r}"
    print("OK fogli_larghezza", r); b.close()
