# v426: nessuna schermata esce dallo schermo o ha riquadri spezzati su un telefono da 412 px (Samsung S25 Ultra):
# 5 schermate principali × 7 layout, tutte le voci di Altro e una pratica con dati. Server: cd docs && python3 -m http.server 8977
import json, os, time
from playwright.sync_api import sync_playwright
JS_CHECK = r"""(root)=>{
 const W=document.documentElement.clientWidth, out=[]; const sel=(e)=>{let s=e.tagName.toLowerCase(); if(e.id) s+='#'+e.id; else if(e.className&&typeof e.className==='string') s+='.'+e.className.trim().split(/\s+/).slice(0,2).join('.'); return s};
 const scrollAnc=(e)=>{for(let p=e.parentElement;p&&p!==root.parentElement;p=p.parentElement){const o=getComputedStyle(p); if(/(auto|scroll)/.test(o.overflowX)&&p.scrollWidth>p.clientWidth) return true} return false};
 if(root.scrollWidth>root.clientWidth+1) out.push(['foglio-largo',sel(root),root.scrollWidth+'>'+root.clientWidth]);
 for(const e of root.querySelectorAll('*')){
  const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') continue; const r=e.getBoundingClientRect(); if(!r.width&&!r.height) continue;
  if(['SCRIPT','STYLE','path','svg','circle','rect','line','polyline','g'].includes(e.tagName)||e.closest('svg')) continue;
  if(!scrollAnc(e)&&(r.right>W+2||r.left<-2)&&cs.position!=='fixed') out.push(['fuori-schermo',sel(e),Math.round(r.left)+'..'+Math.round(r.right),(e.textContent||'').trim().slice(0,40)]);
  if(cs.display==='inline'&&e.getClientRects().length>1){const b=parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderTopWidth)+parseFloat(cs.paddingTop)+parseFloat(cs.paddingLeft); const bg=cs.backgroundColor!=='rgba(0, 0, 0, 0)'; if(b>0||bg) out.push(['inline-spezzato',sel(e),(e.textContent||'').trim().slice(0,40)])}
  if(/(hidden|clip)/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+2&&cs.textOverflow!=='ellipsis'&&e.clientWidth>0&&e.children.length===0&&(e.textContent||'').trim()) out.push(['testo-tagliato',sel(e),e.scrollWidth+'>'+e.clientWidth,(e.textContent||'').trim().slice(0,40)]);
 }
 return out}"""
now = int(time.time() * 1000)
PR = [{"id": "p1", "titolo": "Rossi – Sanatoria veranda e cambio destinazione d'uso capannone via Roma Caserta", "fig": "geometra", "stato": "aperta", "agg": now, "n": 4, "creata": 1, "cliente": "c1", "prio": 1}]
LONG = "Per la sanatoria serve verificare la conformità; riferimento https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:2001-06-06;380\n\n- punto uno molto lungo che continua a capo\n\n**Conclusione** ok."
MSG = [{"r": "u", "t": "Ciao", "d": 1}, {"r": "a", "t": LONG, "d": 2, "f": "geometra"}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;const s=(k,v)=>localStorage.setItem(k,JSON.stringify(v));s('ass_ingresso','chiedi');s('ass_avvisi','no');s('ass_pratiche',%s);s('ass_clienti',[{id:'c1',nome:'Mario Rossi',tipo:'privato'}]);s('ass_p_p1',%s);s('ass_ultimo_backup',Date.now());}" % (json.dumps(PR), json.dumps(MSG))
trovati = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("PW_CHROMIUM") or None, args=["--no-sandbox"])
    c = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); c.add_init_script(INIT); p = c.new_page(); p.on("pageerror", lambda e: None)
    p.goto("http://localhost:8977/"); p.wait_for_timeout(1800)
    chk = lambda n: (lambda r: trovati.__setitem__(n, r[:3]) if r else None)(p.evaluate("()=>(" + JS_CHECK + ")(document.body)"))
    for tab in ["home", "novita", "archivio", "studio", "altro"]:
        for modo in ["", "griglia", "lista", "grandi", "compatto", "magazine", "colonne"]:
            p.evaluate("([t,m])=>{window.vaiTab(t); const c=JSON.parse(localStorage.getItem('lay_cfg')||'{}'); c[t]=m; localStorage.setItem('lay_cfg',JSON.stringify(c)); document.body.dataset.lay=m}", [tab, modo]); p.wait_for_timeout(350)
            chk(tab + "/" + (modo or "std"))
        p.evaluate("(t)=>{const c=JSON.parse(localStorage.getItem('lay_cfg')||'{}'); delete c[t]; localStorage.setItem('lay_cfg',JSON.stringify(c)); document.body.dataset.lay=''}", tab)
    p.evaluate("window.vaiTab('studio')"); p.wait_for_timeout(500)
    p.evaluate("()=>{const e=document.querySelector('[data-ass-vaip]'); e&&e.click()}"); p.wait_for_timeout(800); chk("pratica")
    n = p.evaluate("document.querySelectorAll('.ass-ptabs button').length")
    for i in range(n):
        p.evaluate("(i)=>{const e=document.querySelectorAll('.ass-ptabs button')[i]; e&&e.click()}", i); p.wait_for_timeout(400); chk("pratica-tab%d" % i)
    righe = p.evaluate("()=>{window.vaiTab('altro');return [...document.querySelectorAll('#tab-altro .ui-riga')].length}")
    for i in range(righe):
        p.evaluate("(i)=>{window.vaiTab('altro'); window.Altro&&window.Altro.mostraHub&&window.Altro.mostraHub(); const e=[...document.querySelectorAll('#tab-altro .ui-riga')][i]; e&&e.click()}", i); p.wait_for_timeout(600)
        chk("altro-riga%d" % i)
        for _ in range(3): p.evaluate("window.indietroApp&&window.indietroApp()"); p.wait_for_timeout(80)
        p.evaluate("document.querySelectorAll('[id$=\"-ov\"].sk-ov').forEach(e=>e.remove())")
    b.close()
assert not trovati, "layout rotti su 412 px: " + json.dumps(trovati, ensure_ascii=False)[:1500]
print("OK layout_s25", righe, "voci di Altro")
