#!/usr/bin/env python3
# v391 numero sull'icona e schermo acceso mentre si registra. Server: cd docs && python3 -m http.server 8985
import sys
from playwright.sync_api import sync_playwright
bad = []
def ok(c, m):
    print(("  ✓ " if c else "  ✗ ") + m)
    if not c: bad.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_context(viewport={"width": 412, "height": 900}).new_page()
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("""
      window.__b=[]; window.__wl=[];
      navigator.setAppBadge=(n)=>{window.__b.push(n);return Promise.resolve()}; navigator.clearAppBadge=()=>{window.__b.push(0);return Promise.resolve()};
      Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{const o={released:false,release(){o.released=true;(o.l||[]).forEach(f=>f())},addEventListener(e,f){(o.l=o.l||[]).push(f)}};window.__wl.push(o);return o}},configurable:true});
      navigator.mediaDevices.getUserMedia=async()=>{const t={readyState:'live',l:[],addEventListener(e,f){this.l.push(f)},stop(){this.readyState='ended';this.l.forEach(f=>f())}};window.__t=t;return {getTracks:()=>[t]}};
    """)
    pg.goto("http://localhost:8985/"); pg.wait_for_timeout(2500)
    ok(pg.evaluate("!!window.Piattaforma"), "modulo caricato")
    pg.evaluate("window.homeStudio=()=>({scadute:[{d:'2000-01-01'},{d:'2000-01-02'}],settimana:[{d:new Date().toISOString().slice(0,10)},{d:'2999-01-01'}]})")
    pg.evaluate("window.Piattaforma.badge()")
    ok(pg.evaluate("window.__b[window.__b.length-1]") in (3, 2), f"badge = scadute + oggi ({pg.evaluate('window.__b')})")
    pg.evaluate("window.homeStudio=()=>({scadute:[],settimana:[]})"); pg.evaluate("window.Piattaforma.badge()")
    ok(pg.evaluate("window.__b[window.__b.length-1]") == 0, "senza scadenze il badge si toglie")
    pg.evaluate("navigator.mediaDevices.getUserMedia({audio:true})"); pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__wl.length") == 1 and not pg.evaluate("window.__wl[0].released"), "con il microfono aperto lo schermo resta acceso")
    pg.evaluate("window.__t.stop()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("window.__wl[0].released"), "chiuso il microfono lo schermo torna normale")
    ok(not errs, f"nessun errore {errs}")
    b.close()
sys.exit(1 if bad else 0)
