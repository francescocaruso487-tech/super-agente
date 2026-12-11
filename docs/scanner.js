/* 📷 Scanner dei documenti (v230, idea 4 delle proposte ChatGPT scelta da Francesco l'11/12).
   Foto di un foglio → l'app trova da sola i 4 angoli (si possono spostare col dito) → raddrizza la prospettiva →
   Originale / Grigio / Bianco e nero → più pagine → un PDF (pdf-lib) nel Faldone della pratica o scaricato.
   Tutto sul telefono, niente rete, niente IA: la foto non esce mai. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { fase: "foto", img: null, quad: null, filtro: localStorage.getItem("scan_filtro") || "grigio", pagine: [], pid: null, msg: "", busy: false, uscita: null };

  // ---------- angoli automatici: il foglio è la zona chiara più grande ----------
  function trovaAngoli(img) {
    const k = Math.min(1, 400 / Math.max(img.width, img.height)), w = Math.max(8, Math.round(img.width * k)), h = Math.max(8, Math.round(img.height * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), hist = new Array(256).fill(0);
    for (let i = 0; i < w * h; i++) { const v = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0; g[i] = v; hist[v]++; }
    // soglia di Otsu
    let tot = w * h, sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, soglia = 128; for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; soglia = t; } }
    // zona chiara collegata più grande
    const lab = new Int32Array(w * h), st = new Int32Array(w * h); let mig = -1, migN = 0, id = 0;
    for (let i = 0; i < w * h; i++) {
      if (g[i] <= soglia || lab[i]) continue; id++; let n = 0, sp = 0; st[sp++] = i; lab[i] = id;
      while (sp) { const p = st[--sp]; n++; const px = p % w, py = (p / w) | 0; const vic = [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1]; for (const q of vic) if (q >= 0 && !lab[q] && g[q] > soglia) { lab[q] = id; st[sp++] = q; } }
      if (n > migN) { migN = n; mig = id; }
    }
    const def = [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]].map(([a, b]) => [a * img.width, b * img.height]);
    if (mig < 0 || migN < w * h * 0.12 || migN > w * h * 0.97) return def; // niente foglio chiaro riconoscibile: angoli di partenza
    let tl = [0, 0, Infinity], tr = [0, 0, -Infinity], br = [0, 0, -Infinity], bl = [0, 0, Infinity];
    for (let i = 0; i < w * h; i++) { if (lab[i] !== mig) continue; const px = i % w, py = (i / w) | 0, s = px + py, df = px - py;
      if (s < tl[2]) tl = [px, py, s]; if (s > br[2]) br = [px, py, s]; if (df > tr[2]) tr = [px, py, df]; if (df < bl[2]) bl = [px, py, df]; }
    return [tl, tr, br, bl].map(([a, b]) => [a / k, b / k]);
  }

  // ---------- prospettiva: omografia dal foglio dritto (rettangolo) alla foto (4 angoli) ----------
  function omografia(dst, src) { // trova H tale che src = H·dst
    const A = [], B = [];
    for (let i = 0; i < 4; i++) { const [x, y] = dst[i], [u, v] = src[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v); }
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      for (let r = 0; r < 8; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; } }
    return [...B.map((b, i) => b / A[i][i]), 1];
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function raddrizza(img, q) {
    const larg = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, alt = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
    const W = 1240, H = Math.round(W * Math.min(2.2, Math.max(0.45, alt / (larg || 1))));
    const sc = document.createElement("canvas"); sc.width = img.width; sc.height = img.height; const sx = sc.getContext("2d", { willReadFrequently: true }); sx.drawImage(img, 0, 0);
    const sd = sx.getImageData(0, 0, img.width, img.height).data, sw = img.width, sh = img.height;
    const out = document.createElement("canvas"); out.width = W; out.height = H; const ox = out.getContext("2d"), od = ox.createImageData(W, H), o = od.data;
    const M = omografia([[0, 0], [W, 0], [W, H], [0, H]], q);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const z = M[6] * x + M[7] * y + 1, u = (M[0] * x + M[1] * y + M[2]) / z, v = (M[3] * x + M[4] * y + M[5]) / z, j = (y * W + x) * 4;
      if (u < 0 || v < 0 || u >= sw - 1 || v >= sh - 1) { o[j] = o[j + 1] = o[j + 2] = 255; o[j + 3] = 255; continue; }
      const u0 = u | 0, v0 = v | 0, fu = u - u0, fv = v - v0, i00 = (v0 * sw + u0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
      for (let c = 0; c < 3; c++) o[j + c] = sd[i00 + c] * (1 - fu) * (1 - fv) + sd[i10 + c] * fu * (1 - fv) + sd[i01 + c] * (1 - fu) * fv + sd[i11 + c] * fu * fv;
      o[j + 3] = 255;
    }
    ox.putImageData(od, 0, 0); sc.width = sc.height = 0; return out;
  }
  // ---------- filtri ----------
  function filtra(base, f) {
    const c = document.createElement("canvas"); c.width = base.width; c.height = base.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(base, 0, 0);
    if (f === "orig") return c;
    const W = c.width, H = c.height, im = x.getImageData(0, 0, W, H), d = im.data, g = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    if (f === "grigio") { let lo = 255, hi = 0; const s = [...g.filter((_, i) => i % 97 === 0)].sort((a, b) => a - b); lo = s[Math.floor(s.length * 0.02)] || 0; hi = s[Math.floor(s.length * 0.98)] || 255; const k = 255 / Math.max(20, hi - lo);
      for (let i = 0; i < W * H; i++) { const v = Math.max(0, Math.min(255, (g[i] - lo) * k)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; } }
    else { // bianco e nero: soglia locale (media su 31 px con l'immagine integrale), regge ombre e luce storta
      const I = new Float64Array((W + 1) * (H + 1)), r = 15;
      for (let y = 0; y < H; y++) { let rs = 0; for (let xx = 0; xx < W; xx++) { rs += g[y * W + xx]; I[(y + 1) * (W + 1) + xx + 1] = I[y * (W + 1) + xx + 1] + rs; } }
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const x0 = Math.max(0, xx - r), x1 = Math.min(W, xx + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
        const m = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)), v = g[y * W + xx] < m * 0.88 ? 0 : 255, j = (y * W + xx) * 4; d[j] = d[j + 1] = d[j + 2] = v; } }
    x.putImageData(im, 0, 0); return c;
  }

  // ---------- pannello ----------
  let base = null; // foglio raddrizzato (senza filtro)
  function disegnaAngoli() {
    const cv = $("#scan-cv"); if (!cv || !S.img) return; const x = cv.getContext("2d"), k = cv.width / S.img.width;
    x.drawImage(S.img, 0, 0, cv.width, cv.height); x.lineWidth = 3; x.strokeStyle = "#2f80ed"; x.fillStyle = "rgba(47,128,237,.15)"; x.beginPath();
    S.quad.forEach(([a, b], i) => (i ? x.lineTo(a * k, b * k) : x.moveTo(a * k, b * k))); x.closePath(); x.fill(); x.stroke();
    S.quad.forEach(([a, b]) => { x.beginPath(); x.arc(a * k, b * k, 14, 0, 7); x.fillStyle = "#fff"; x.fill(); x.stroke(); });
  }
  function render() {
    const o = $("#scan-ov"); if (!o) return;
    const n = S.pagine.length, aperte = window.praticheAperte ? window.praticheAperte() : [];
    let h = `<div class="sk-box"><div class="sk-top"><b>📷 Scanner${n ? ` · ${n} pagin${n === 1 ? "a" : "e"}` : ""}</b><button class="mini" data-scan-x aria-label="Chiudi">✕</button></div>`;
    if (S.fase === "foto") h += `<p class="ass-nota">Appoggia il foglio su un piano scuro, con buona luce. L'app trova gli angoli, raddrizza e pulisce. La foto non esce dal telefono.</p>
      <div class="hm-es"><label class="pop-btn">📷 Fotografa<input type="file" accept="image/*" capture="environment" id="scan-cam" hidden></label><label class="mini">🖼️ Dalla galleria<input type="file" accept="image/*" id="scan-gal" hidden></label></div>`;
    if (S.fase === "angoli") h += `<p class="ass-nota">Sposta i cerchi sugli angoli del foglio, poi tocca Raddrizza.</p><canvas id="scan-cv" class="scan-cv"></canvas>
      <div class="hm-es"><button class="pop-btn" data-scan-ok>Raddrizza</button><button class="mini" data-scan-tutto>Foto intera</button><button class="mini" data-scan-rifai>Rifai la foto</button></div>`;
    if (S.fase === "pagina") h += `<div class="hm-es">${[["orig", "Originale"], ["grigio", "Grigio"], ["bn", "Bianco e nero"]].map(([k, t]) => `<button class="chip${S.filtro === k ? " on" : ""}" data-scan-f="${k}">${t}</button>`).join("")}</div>
      <img id="scan-ris" class="scan-ris" alt="Pagina raddrizzata"><div class="hm-es"><button class="pop-btn" data-scan-tieni>✓ Tieni questa pagina</button><button class="mini" data-scan-angoli>Correggi gli angoli</button></div>`;
    if (S.fase === "foto" && n) h += `<div class="scan-mini">${S.pagine.map((p, i) => `<span><img src="${p.url}" alt="Pagina ${i + 1}"><button class="mini" data-scan-via="${i}" aria-label="Togli la pagina ${i + 1}">✕</button></span>`).join("")}</div>
      <p class="ass-nota">Finito? Salva il PDF${S.pid ? " nel Faldone della pratica" : ""}.</p>
      ${S.pid ? "" : `<select id="scan-pid" class="ass-fsel" aria-label="Pratica"><option value="">Solo da scaricare</option>${aperte.map((p) => `<option value="${esc(p.id)}">${esc(String(p.titolo).slice(0, 60))}</option>`).join("")}</select>`}
      <div class="hm-es"><button class="pop-btn" data-scan-pdf${S.busy ? " disabled" : ""}>📄 Salva il PDF (${n} pagin${n === 1 ? "a" : "e"})</button></div>`;
    if (S.msg) h += `<p class="ass-nota">${S.msg}</p>`;
    o.innerHTML = h + "</div>";
    if (S.fase === "angoli") { const cv = $("#scan-cv"), W = Math.min(o.clientWidth - 32, 560); cv.width = W; cv.height = Math.round(W * S.img.height / S.img.width); disegnaAngoli(); }
    if (S.fase === "pagina" && base) $("#scan-ris").src = filtra(base, S.filtro).toDataURL("image/jpeg", 0.85);
  }
  function apri(opz = {}) {
    let o = $("#scan-ov"); if (!o) { o = document.createElement("div"); o.id = "scan-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Scanner dei documenti"); document.body.appendChild(o); }
    Object.assign(S, { fase: "foto", img: null, quad: null, pagine: [], pid: opz.pid || null, msg: "", busy: false, conferma: false }); base = null;
    document.body.style.overflow = "hidden"; render();
  }
  // indietro: una fase alla volta; con pagine non salvate chiede conferma (non si buttano via con un gesto)
  function chiudi(forza) {
    const o = $("#scan-ov"); if (!o) return false;
    if (!forza) {
      if (S.fase === "pagina") { S.fase = "angoli"; render(); return true; }
      if (S.fase === "angoli") { S.fase = "foto"; render(); return true; }
      if (S.pagine.length && !S.conferma) { S.conferma = true; S.msg = `⚠️ Hai ${S.pagine.length} pagin${S.pagine.length === 1 ? "a" : "e"} non salvat${S.pagine.length === 1 ? "a" : "e"}: salva il PDF, oppure premi di nuovo Indietro (o ✕) per buttarle.`; render(); return true; }
    }
    o.remove(); document.body.style.overflow = ""; S.pagine = []; S.conferma = false; base = null; return true;
  }
  async function caricaFoto(file) {
    // foto grandi (50 MP del S25): si decodifica già rimpicciolita a max 2400 px (basta per A4 a 150 dpi), mai 200 MB in memoria
    let bm = await createImageBitmap(file); const k = Math.min(1, 2400 / Math.max(bm.width, bm.height));
    if (k < 1) { const w = Math.round(bm.width * k), h = Math.round(bm.height * k); bm.close(); bm = await createImageBitmap(file, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }); }
    const c = document.createElement("canvas"); c.width = bm.width; c.height = bm.height; c.getContext("2d").drawImage(bm, 0, 0); bm.close();
    S.img = c; S.quad = trovaAngoli(c); S.fase = "angoli"; S.msg = ""; render();
  }
  async function salvaPDF() {
    const L = window.PDFLib || await new Promise((ok, ko) => { const s = document.createElement("script"); s.src = new URL("vendor/pdflib/pdf-lib.min.js", location.href).href; s.onload = () => ok(window.PDFLib); s.onerror = () => ko(new Error("pdf-lib non caricata")); document.head.appendChild(s); });
    const pdf = await L.PDFDocument.create();
    for (const p of S.pagine) { const jpg = await pdf.embedJpg(await (await fetch(p.url)).arrayBuffer()), w = 595.28, h = w * jpg.height / jpg.width; pdf.addPage([w, h]).drawImage(jpg, { x: 0, y: 0, width: w, height: h }); }
    const blob = new Blob([await pdf.save()], { type: "application/pdf" }), ora = new Date(), nome = `Scansione ${ora.toLocaleDateString("it-IT").replace(/\//g, "-")} ${String(ora.getHours()).padStart(2, "0")}.${String(ora.getMinutes()).padStart(2, "0")}.pdf`;
    const pid = S.pid || (($("#scan-pid") || {}).value || "");
    if (pid && window.salvaNelFaldone) { await window.salvaNelFaldone(pid, blob, nome); S.uscita = { pid, nome, size: blob.size }; return `✅ «${esc(nome)}» è nel Faldone della pratica.`; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    S.uscita = { nome, size: blob.size }; return `✅ «${esc(nome)}» scaricato.`;
  }

  let presa = -1;
  const punto = (e) => { const cv = $("#scan-cv"), r = cv.getBoundingClientRect(), k = S.img.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k, k]; };
  document.addEventListener("pointerdown", (e) => { if (!e.target || e.target.id !== "scan-cv") return; const [x, y, k] = punto(e); let m = 1e9; S.quad.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; presa = i; } }); if (m > 60 * k) presa = -1; else { e.preventDefault(); e.target.setPointerCapture(e.pointerId); } });
  document.addEventListener("pointermove", (e) => { if (presa < 0 || !e.target || e.target.id !== "scan-cv") return; const [x, y] = punto(e); S.quad[presa] = [Math.max(0, Math.min(S.img.width, x)), Math.max(0, Math.min(S.img.height, y))]; disegnaAngoli(); });
  document.addEventListener("pointerup", () => { presa = -1; });
  document.addEventListener("change", (e) => { if (e.target && (e.target.id === "scan-cam" || e.target.id === "scan-gal") && e.target.files[0]) caricaFoto(e.target.files[0]).catch((x) => { S.msg = "⚠️ Non riesco ad aprire la foto: " + esc(x.message || x); render(); }); });
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    const ap = b("[data-scanner]"); if (ap) { apri({ pid: ap.dataset.scanner || null }); return; }
    if (!b("#scan-ov")) return;
    if (b("[data-scan-x]")) { if (S.pagine.length && !S.conferma) { S.fase = "foto"; chiudi(); } else chiudi(true); return; }
    if (b("[data-scan-rifai]")) { S.fase = "foto"; render(); return; }
    if (b("[data-scan-tutto]")) { S.quad = [[0, 0], [S.img.width, 0], [S.img.width, S.img.height], [0, S.img.height]]; disegnaAngoli(); return; }
    if (b("[data-scan-ok]")) { S.msg = "Raddrizzo…"; render(); await new Promise((r) => setTimeout(r, 30)); try { base = raddrizza(S.img, S.quad); S.fase = "pagina"; S.msg = ""; } catch (x) { S.msg = "⚠️ Non riesco a raddrizzare: " + esc(x.message || x) + ". Prova «Foto intera»."; } render(); return; }
    if (b("[data-scan-angoli]")) { S.fase = "angoli"; render(); return; }
    const f = b("[data-scan-f]"); if (f) { S.filtro = f.dataset.scanF; localStorage.setItem("scan_filtro", S.filtro); render(); return; }
    if (b("[data-scan-tieni]")) { S.conferma = false; S.pagine.push({ url: filtra(base, S.filtro).toDataURL("image/jpeg", S.filtro === "bn" ? 0.7 : 0.82) }); base = null; S.img = null; S.fase = "foto"; S.msg = ""; render(); return; }
    const v = b("[data-scan-via]"); if (v) { S.pagine.splice(+v.dataset.scanVia, 1); render(); return; }
    if (b("[data-scan-pdf]") && S.pagine.length && !S.busy) { S.busy = true; S.msg = "Preparo il PDF…"; render(); try { S.msg = await salvaPDF(); S.pagine = []; } catch (x) { S.msg = "⚠️ PDF non creato: " + esc(x.message || x); } S.busy = false; render(); return; }
  });
  window.Scanner = { apri, chiudi, _trovaAngoli: trovaAngoli, _raddrizza: raddrizza, _omografia: omografia, _S: S };
})();
