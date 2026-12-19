// v223 Visore a tutto schermo per foto e PDF: zoom con due dita (come la mappa), doppio tocco, trascinamento.
// Si apre da 👁 nel Faldone e toccando le foto dell'app. Nel resto dell'app il pizzico resta bloccato (v222).
(function () {
  "use strict";
  let V = null;
  const MAXS = 8, PAG_MAX = 200;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const PDF_DIR = () => new URL("vendor/pdf/", location.href).href;
  function caricaPdfjs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    // v425: PDF.js 6.x è un modulo (.mjs): si carica con import(); versione «legacy» per i telefoni meno recenti
    return (window.__pdfjsP = window.__pdfjsP || import(PDF_DIR() + "pdf.min.mjs").then((L) => { L.GlobalWorkerOptions.workerSrc = PDF_DIR() + "pdf.worker.min.mjs"; window.pdfjsLib = L; return L; }).catch(() => { window.__pdfjsP = null; throw new Error("rete"); }));
  }
  function stile() {
    if (document.getElementById("vis-css")) return;
    const s = document.createElement("style"); s.id = "vis-css";
    s.textContent = `.vis-o{position:fixed;inset:0;z-index:9998;background:#16181d;display:flex;flex-direction:column;color:#fff}
.vis-top{display:flex;gap:6px;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 8px 8px;background:#0b0c0f}
.vis-top b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:calc(15px*var(--ts,1));padding-left:4px}
.vis-top button{border:0;background:#ffffff1f;color:#fff;border-radius:999px;min-width:44px;height:44px;padding:0 12px;font:inherit;font-size:calc(17px*var(--ts,1));display:inline-flex;align-items:center;justify-content:center;gap:4px}
.vis-c{flex:1;position:relative;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
.vis-in{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.vis-in img{display:block;width:100%;height:auto;margin:0 0 8px;background:#fff;-webkit-user-drag:none;pointer-events:none}
.vis-in img:last-child{margin-bottom:0}
.vis-msg{position:absolute;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));text-align:center;font-size:calc(13px*var(--ts,1));color:#fffc;pointer-events:none}
.vis-msg:empty{display:none}.vis-msg span{background:#000a;border-radius:999px;padding:6px 12px;display:inline-block}`;
    document.head.appendChild(s);
  }

  // —— posizione e zoom ——
  function misura() { const r = V.c.getBoundingClientRect(); V.W = r.width; V.H = r.height; V.in.style.width = V.W + "px"; V.h = V.in.offsetHeight; }
  function limita() {
    V.s = Math.min(MAXS, Math.max(1, V.s));
    const w = V.W * V.s, h = V.h * V.s;
    V.tx = w <= V.W ? (V.W - w) / 2 : Math.min(0, Math.max(V.W - w, V.tx));
    V.ty = h <= V.H ? (V.H - h) / 2 : Math.min(0, Math.max(V.H - h, V.ty));
  }
  function disegna() { limita(); V.in.style.transform = `translate(${V.tx}px,${V.ty}px) scale(${V.s})`; }
  function zoomA(s, x, y) { const px = (x - V.tx) / V.s, py = (y - V.ty) / V.s; V.s = Math.min(MAXS, Math.max(1, s)); V.tx = x - px * V.s; V.ty = y - py * V.s; disegna(); nitido(); }

  function gesti() {
    const P = new Map(), vel = { t: 0, x: 0, y: 0 }; let base = null, tocco = null, ultimoTap = 0, raf = 0;
    const lancia = () => { // scorrimento che continua dopo aver staccato il dito, come una pagina normale
      let vx = vel.x, vy = vel.y, t0 = performance.now(); if (Math.hypot(vx, vy) < 0.3 || performance.now() - vel.t > 80) return;
      const passo = (t) => { if (!V || P.size) return; const dt = t - t0; t0 = t; V.tx += vx * dt; V.ty += vy * dt; disegna(); vx *= Math.pow(0.995, dt); vy *= Math.pow(0.995, dt); if (Math.hypot(vx, vy) > 0.02) raf = requestAnimationFrame(passo); };
      raf = requestAnimationFrame(passo); };
    const pos = (e) => { const r = V.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const inizia = () => {
      const L = [...P.values()];
      if (L.length >= 2) { const [a, b] = L; base = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s: V.s, tx: V.tx, ty: V.ty }; }
      else if (L.length === 1) base = { x: L[0].x, y: L[0].y, tx: V.tx, ty: V.ty };
      else base = null;
    };
    V.c.addEventListener("pointerdown", (e) => { cancelAnimationFrame(raf); vel.t = 0; try { V.c.setPointerCapture(e.pointerId); } catch (er) {} const p = pos(e); P.set(e.pointerId, p); if (P.size === 1) tocco = { x: p.x, y: p.y, t: Date.now(), mosso: false }; else tocco = null; inizia(); });
    V.c.addEventListener("pointermove", (e) => {
      if (!P.has(e.pointerId) || !base) return; const p = pos(e); P.set(e.pointerId, p);
      if (tocco && Math.hypot(p.x - tocco.x, p.y - tocco.y) > 10) tocco.mosso = true;
      const L = [...P.values()];
      if (L.length >= 2 && base.d) { const [a, b] = L, d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, s = Math.min(MAXS, Math.max(1, base.s * d / base.d));
        const px = (base.mx - base.tx) / base.s, py = (base.my - base.ty) / base.s; V.s = s; V.tx = mx - px * s; V.ty = my - py * s; disegna(); }
      else if (L.length === 1 && base.x != null) { const t = performance.now(); if (vel.t) { const dt = Math.max(1, t - vel.t); vel.x = (p.x - vel.px) / dt; vel.y = (p.y - vel.py) / dt; } Object.assign(vel, { t, px: p.x, py: p.y });
        V.tx = base.tx + (p.x - base.x); V.ty = base.ty + (p.y - base.y); disegna(); }
    });
    const fine = (e) => {
      if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId); P.delete(e.pointerId); inizia();
      if (P.size === 0) {
        if (!tocco || tocco.mosso) lancia(); nitido();
        if (tocco && !tocco.mosso && Date.now() - tocco.t < 350) { // doppio tocco: ingrandisce lì, o torna intero
          const ora = Date.now(); if (ora - ultimoTap < 400) { ultimoTap = 0; zoomA(V.s > 1.2 ? 1 : 2.5, p.x, p.y); } else ultimoTap = ora; }
        tocco = null;
      }
    };
    V.c.addEventListener("pointerup", fine); V.c.addEventListener("pointercancel", fine);
    V.c.addEventListener("wheel", (e) => { e.preventDefault(); const p = pos(e); zoomA(V.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), p.x, p.y); }, { passive: false });
  }

  // —— PDF: pagine come immagini; quando ingrandisci, la pagina che guardi viene ridisegnata più nitida ——
  async function pagina(n, larg) {
    const pg = await V.pdf.getPage(n), v1 = pg.getViewport({ scale: 1 }), k = Math.min(larg / v1.width, 4096 / Math.max(v1.width, v1.height) * 1, 6);
    const vp = pg.getViewport({ scale: k }), c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise;
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.88)); c.width = c.height = 0;
    return { url: URL.createObjectURL(blob), w: Math.round(vp.width) };
  }
  // le pagine si preparano solo quando sono vicine allo schermo (poca memoria anche con PDF lunghi), una alla volta
  let tNitido = null;
  function coda(f) { const io = V; V.coda = V.coda.then(() => (V === io ? f() : null)).catch(() => {}); return V.coda; }
  function prepara(im, larg, forza) {
    return coda(async () => {
      if (!forza && (+im.dataset.w || 0) >= larg * 0.9 && im._u) return;
      const io = V, p = await pagina(+im.dataset.n, larg); if (V !== io) { URL.revokeObjectURL(p.url); return; }
      const vecchio = im._u; im._u = p.url; im.dataset.w = p.w; im.src = p.url; if (vecchio) URL.revokeObjectURL(vecchio);
    });
  }
  function libera(im) { if (im._u) { URL.revokeObjectURL(im._u); im._u = null; } im.removeAttribute("src"); im.dataset.w = 0; }
  const visibili = () => { const rc = V.c.getBoundingClientRect(); return [...V.in.querySelectorAll("img")].filter((im) => { const r = im.getBoundingClientRect(); return r.bottom >= rc.top && r.top <= rc.bottom; }); };
  function nitido() {
    clearTimeout(tNitido);
    if (!V || !V.pdf || V.s < 1.6) return;
    tNitido = setTimeout(() => {
      if (!V || !V.pdf) return; const serve = Math.min(4096, Math.round(V.W * V.s * Math.min(2, window.devicePixelRatio || 1)));
      visibili().forEach((im) => { if ((+im.dataset.w || 0) < serve * 0.9) { V.hi = V.hi.filter((x) => x !== im); V.hi.push(im); prepara(im, serve); } });
      while (V.hi.length > 3) { const v = V.hi.shift(); if (v._u) prepara(v, V.larg, true); }
    }, 280);
  }

  function msg(t) { if (V) V.o.querySelector(".vis-msg").innerHTML = t ? `<span>${esc(t)}</span>` : ""; }
  function scarica() {
    if (!V) return; const a = document.createElement("a"); a.href = V.src; a.download = V.nome || "documento"; a.rel = "noopener";
    if (!V.blob) a.target = "_blank"; document.body.appendChild(a); a.click(); a.remove();
  }

  // apri(blob | url, nome): foto (jpg, png, webp…) o PDF
  async function apri(sorg, nome) {
    chiudi(); stile();
    const blob = sorg instanceof Blob ? sorg : null, src = blob ? URL.createObjectURL(blob) : String(sorg || "");
    if (!src) return;
    const o = document.createElement("div"); o.className = "vis-o"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Visore");
    o.innerHTML = `<div class="vis-top"><b>${esc(nome || "Documento")}</b><button data-vis="meno" aria-label="Rimpicciolisci">−</button><button data-vis="piu" aria-label="Ingrandisci">＋</button><button data-vis="giu" aria-label="Scarica">⬇️</button><button data-vis="x" aria-label="Chiudi">✕</button></div><div class="vis-c"><div class="vis-in"></div><div class="vis-msg"></div></div>`;
    const ov = document.body.style.overflow; document.body.appendChild(o); document.body.style.overflow = "hidden";
    V = { o, c: o.querySelector(".vis-c"), in: o.querySelector(".vis-in"), s: 1, tx: 0, ty: 0, src, blob, nome, url: blob ? [src] : [], hi: [], pdf: null, ov };
    window.Visore.aperto = true;
    o.addEventListener("click", (e) => { const b = e.target.closest("[data-vis]"); if (!b) return; const k = b.dataset.vis;
      if (k === "x") chiudi(); else if (k === "giu") scarica(); else zoomA(V.s * (k === "piu" ? 1.6 : 1 / 1.6), V.W / 2, V.H / 2); });
    misura(); gesti();
    V.ro = new ResizeObserver(() => { if (V) { misura(); disegna(); } }); V.ro.observe(V.c);
    const io = V, tipo = (blob && blob.type) || "", pdf = /pdf/i.test(tipo) || /\.pdf($|\?)/i.test(nome || "") || (!blob && /\.pdf($|\?)/i.test(src));
    if (!pdf) {
      const im = new Image(); im.alt = nome || ""; im.referrerPolicy = "no-referrer"; im.onload = () => { if (V === io) { misura(); disegna(); } };
      im.onerror = () => { if (V === io) msg("Non riesco a mostrare questo file: usa ⬇️ per aprirlo con un'altra app."); };
      im.src = src; V.in.appendChild(im); disegna(); return;
    }
    msg("Apro il PDF…");
    try {
      const L = await caricaPdfjs(), data = new Uint8Array(await (blob || await (await fetch(src)).blob()).arrayBuffer());
      const doc = await L.getDocument({ data, wasmUrl: PDF_DIR() + "wasm/", isEvalSupported: false }).promise; if (V !== io) return;
      V.pdf = doc; V.coda = Promise.resolve(); const N = Math.min(doc.numPages, PAG_MAX);
      V.larg = Math.min(2000, Math.round(V.W * Math.min(2, window.devicePixelRatio || 1) * 1.5));
      for (let n = 1; n <= N; n++) { // riquadri della misura giusta, ancora vuoti
        const v1 = (await doc.getPage(n)).getViewport({ scale: 1 }); if (V !== io) return;
        const im = new Image(); im.alt = `Pagina ${n}`; im.dataset.n = n; im.dataset.w = 0; im.style.aspectRatio = `${v1.width} / ${v1.height}`; V.in.appendChild(im);
      }
      misura(); disegna();
      V.io = new IntersectionObserver((E) => E.forEach((e) => { if (!V) return; if (e.isIntersecting) prepara(e.target, V.larg); else if (V.hi.indexOf(e.target) < 0) libera(e.target); }), { root: V.c, rootMargin: "150% 0px" });
      V.in.querySelectorAll("img").forEach((im) => V.io.observe(im));
      await V.coda; if (V !== io) return;
      msg(doc.numPages > N ? `Mostro le prime ${N} pagine di ${doc.numPages}: per le altre usa ⬇️.` : "");
    } catch (e) { if (V === io) msg("Non riesco ad aprire questo PDF: usa ⬇️ per aprirlo con un'altra app."); }
  }
  function chiudi() {
    if (!V) return false; const v = V; V = null; window.Visore.aperto = false; clearTimeout(tNitido);
    try { v.ro && v.ro.disconnect(); } catch (e) {}
    try { v.pdf && v.pdf.destroy(); } catch (e) {}
    try { v.io && v.io.disconnect(); } catch (e) {}
    v.in.querySelectorAll("img").forEach((im) => { if (im._u) URL.revokeObjectURL(im._u); });
    v.url.forEach((u) => URL.revokeObjectURL(u));
    v.o.remove(); document.body.style.overflow = v.ov || ""; return true;
  }

  // 👁 nel Faldone (documenti salvati) e tocco sulle foto dell'app
  document.addEventListener("click", (e) => {
    const d = e.target.closest("[data-vis-doc]");
    if (d) { e.preventDefault(); const no = () => alert("Questo file non è disponibile su questo telefono: prova con ⬇️.");
      if (window.SA_DOC) window.SA_DOC(d.dataset.visDoc).then((x) => (x && x.blob ? apri(x.blob, x.nome) : no())).catch(no); return; }
    const im = e.target.closest("img[data-zoom], .ass-foto img, .pop-fig img, .sen-foto img, img.mp-foto");
    if (im && !e.target.closest(".vis-o")) { e.preventDefault(); e.stopPropagation(); apri(im.currentSrc || im.src, im.alt || "Foto"); }
  }, true);
  window.Visore = { apri, chiudi, aperto: false, stato: () => V && { s: V.s, pagine: V.in.querySelectorAll("img").length, pdf: !!V.pdf } };
})();
