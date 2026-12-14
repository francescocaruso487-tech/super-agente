/* ⏱️ Prestazioni (v377): registro dei blocchi dell'app + «Modalità leggera» per diagnosi.
   - Registro: tiene gli ultimi blocchi lunghi (oltre 100 ms) con la schermata e, dove il telefono lo permette, il file e la funzione che li ha causati. Serve a trovare le cause vere, resta sul telefono.
   - Modalità leggera: SOSPENDE solo i lavori automatici in background (studio, letture, abbinamenti, controlli). Nessuna funzione viene tolta: si usa solo per capire se il rallentamento viene da lì. Spenta, tutto riparte. */
(function () {
  const KL = "perf_log", KM = "leggera";
  const leggi = () => { try { return JSON.parse(localStorage.getItem(KL) || "[]"); } catch (e) { return []; } };
  let buf = null, t = null;
  const salva = () => { t = null; try { localStorage.setItem(KL, JSON.stringify((buf || []).slice(-60))); } catch (e) { /* spazio pieno: si perde il registro, non l'app */ } };
  function nota(ms, da, extra, dett) {
    if (ms < 100) return; buf = buf || leggi();
    buf.push({ t: Date.now(), ms: Math.round(ms), da, tab: (document.body && document.body.dataset.tab) || "", chi: extra || "", v: (typeof VERSIONE_APP !== "undefined" ? VERSIONE_APP : ""), d: dett || "" });
    if (buf.length > 60) buf.shift(); if (!t) t = setTimeout(salva, 5000);
  }
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => {
    let chi = ""; try { const s = (e.scripts || []).sort((a, b) => b.duration - a.duration)[0]; if (s) chi = ((s.sourceURL || "").split("/").pop().split("?")[0] || "") + (s.sourceFunctionName ? ":" + s.sourceFunctionName : "") + (s.invoker ? " ← " + String(s.invoker).slice(0, 40) : ""); } catch (x) { /* ok */ }
    let dett = ""; try { const sc = (e.scripts || []).reduce((a, x) => a + x.duration, 0), lay = e.styleAndLayoutStart ? Math.max(0, e.startTime + e.duration - e.styleAndLayoutStart) : 0; dett = "script " + Math.round(sc) + " · stile/layout " + Math.round(lay); } catch (x) { /* ok */ } nota(e.duration, "frame", chi, dett);
  })).observe({ type: "long-animation-frame", buffered: true }); } catch (e) {
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => nota(e.duration, "task", ""))).observe({ entryTypes: ["longtask"] }); } catch (x) { /* senza registro */ }
  }
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function html() {
    const L = leggi().slice().reverse(), tot = L.reduce((s, x) => s + x.ms, 0), per = {}; L.forEach((x) => { const k = x.chi || "(non indicato)"; per[k] = per[k] || { n: 0, ms: 0 }; per[k].n++; per[k].ms += x.ms; });
    const top = Object.entries(per).sort((a, b) => b[1].ms - a[1].ms).slice(0, 5);
    return `<h3 class="bib-h">Blocchi dell'app</h3>
      <label class="ass-chk"><input type="checkbox" data-perf-leggera${window.Leggera() ? " checked" : ""}> Modalità leggera: sospende i lavori automatici in background (studio, letture, abbinamenti). Non toglie nessuna funzione: serve per capire se il rallentamento viene da lì. Spenta, tutto riparte. (Di partenza è accesa, finché non la spegni tu.)</label>
      ${L.length ? `<p class="ass-nota">${L.length} blocchi lunghi registrati (${(tot / 1000).toLocaleString("it-IT", { maximumFractionDigits: 1 })} s in tutto). Più pesanti:</p>${top.map(([k, v]) => `<div class="bib-r"><b>${esc(k)}</b> <small class="ass-nota">${v.n} volte · ${v.ms} ms</small></div>`).join("")}
        <div class="ass-az"><button class="mini" data-perf-copia>📋 Copia il registro</button><button class="mini" data-perf-azzera>Azzera</button></div>` : `<p class="ass-nota">Nessun blocco lungo registrato. Se l'app si blocca, riapri qui: troverai cosa l'ha causato.</p>`}`;
  }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); if (!b("#mon-ov")) return;
    if (b("[data-perf-leggera]")) { const on = b("[data-perf-leggera]").checked; localStorage.setItem(KM, on ? "1" : "0"); if (window.Popup && Popup.toast) Popup.toast(on ? "Modalità leggera accesa: i lavori automatici sono in pausa." : "Modalità leggera spenta: tutto riparte."); }
    else if (b("[data-perf-copia]")) { const t = leggi().map((x) => new Date(x.t).toLocaleTimeString("it-IT") + " " + x.ms + "ms v" + (x.v || "?") + " " + x.tab + " " + x.chi + (x.d ? " [" + x.d + "]" : "")).join("\n"); try { navigator.clipboard.writeText(t); if (window.Popup && Popup.toast) Popup.toast("Registro copiato."); } catch (x) { /* ok */ } }
    else if (b("[data-perf-azzera]")) { buf = []; localStorage.removeItem(KL); if (window.Monitor && Monitor.apri) Monitor.apri(); }
  });
  // v379 per sicurezza di partenza la modalità leggera è ACCESA finché Francesco non la spegne di proposito (valore «0»)
  window.Leggera = () => localStorage.getItem(KM) !== "0";
  window.PerfLog = { html, leggi, nota };
})();
