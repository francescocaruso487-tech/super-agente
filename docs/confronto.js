/* ⚖️ Confronto in tabella (v252, idea 21): da 2 a 4 opzioni (offerte, auto, immobili, zone) fianco a fianco. Per ogni voce numerica scegli se è meglio il più basso o il più alto:
   l'app evidenzia il migliore e dice chi è in vantaggio. Tutto sul telefono, senza IA. I valori che scrivi non vengono ridisegnati mentre digiti. Dati in ass_conf. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MOD = {
    offerte: { t: "Offerte dei fornitori", cols: ["Offerta A", "Offerta B"], rows: [["Prezzo totale (€)", "min"], ["Tempi di consegna (giorni)", "min"], ["Garanzia (mesi)", "max"], ["Pagamento", ""]] },
    auto: { t: "Due auto", cols: ["Auto 1", "Auto 2"], rows: [["Prezzo (€)", "min"], ["Chilometri", "min"], ["Consumo (l/100 km)", "min"], ["Bollo e assicurazione l'anno (€)", "min"], ["Anno", "max"]] },
    immobili: { t: "Due immobili", cols: ["Immobile 1", "Immobile 2"], rows: [["Prezzo (€)", "min"], ["Superficie (m²)", "max"], ["Spese condominiali l'anno (€)", "min"], ["Costo ristrutturazione stimato (€)", "min"], ["Classe energetica", ""]] },
    zone: { t: "Due zone", cols: ["Zona 1", "Zona 2"], rows: [["Valore OMI €/m²", "min"], ["Distanza dal cantiere (km)", "min"], ["Vincoli presenti (numero)", "min"], ["Note", ""]] },
  };
  const lg = () => { try { return JSON.parse(localStorage.getItem("ass_conf") || "null"); } catch (e) { return null; } };
  const sv = (c) => { try { localStorage.setItem("ass_conf", JSON.stringify(c)); } catch (e) {} };
  const nuovo = (m) => { const M = MOD[m] || MOD.offerte; return { t: M.t, cols: M.cols.slice(), rows: M.rows.map(([k, d]) => ({ k, dir: d, v: M.cols.map(() => "") })) }; };
  const C = () => lg() || nuovo("offerte");
  const num = (x) => { const n = parseFloat(String(x).replace(/\./g, "").replace(",", ".")); return isNaN(n) ? null : n; };
  // per ogni riga: indici dei migliori (solo se ci sono almeno due numeri diversi)
  function migliori(r) {
    if (!r.dir) return [];
    const N = r.v.map(num), ok = N.filter((x) => x != null); if (ok.length < 2) return [];
    const best = r.dir === "min" ? Math.min(...ok) : Math.max(...ok); if (ok.every((x) => x === best)) return [];
    return N.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
  }
  function riepilogo(c) {
    const P = c.cols.map(() => 0); let tot = 0;
    c.rows.forEach((r) => { const m = migliori(r); if (m.length) { tot++; m.forEach((i) => P[i]++); } });
    if (!tot) return "Inserisci i numeri per vedere chi è in vantaggio.";
    const top = Math.max(...P), chi = c.cols.filter((_, i) => P[i] === top);
    return chi.length > 1 ? `Parità: ${chi.join(" e ")} (${top} voci su ${tot})` : `In vantaggio: ${chi[0]} (${top} voci su ${tot})`;
  }
  const testo = (c) => `CONFRONTO — ${c.t}\n\n${["Voce", ...c.cols].join(" | ")}\n${c.rows.map((r) => [r.k, ...r.v.map((x, i) => (x || "—") + (migliori(r).includes(i) ? " ✓" : ""))].join(" | ")).join("\n")}\n\n${riepilogo(c)}\n(✓ = il valore migliore della voce. Confronto fatto sul telefono: i criteri li hai scelti tu.)\n`;
  function render() {
    const o = $("#conf-ov"); if (!o) return; const c = C(), n = c.cols.length;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>⚖️ Confronto in tabella</b><button class="mini" data-cf-x aria-label="Chiudi">✕</button></div>
      <div class="hm-es">${Object.entries(MOD).map(([k, m]) => `<button class="chip" data-cf-mod="${k}">${esc(m.t)}</button>`).join("")}</div>
      <input class="ass-in" id="cf-t" value="${esc(c.t)}" aria-label="Titolo">
      <div style="overflow-x:auto"><table class="ass-tab"><thead><tr><th>Voce</th><th>Meglio</th>${c.cols.map((x, i) => `<th><input class="ass-in" data-cf-col="${i}" value="${esc(x)}"></th>`).join("")}</tr></thead>
      <tbody>${c.rows.map((r, j) => `<tr><td><input class="ass-in" data-cf-k="${j}" value="${esc(r.k)}"></td><td><select class="ass-in" data-cf-dir="${j}"><option value=""${r.dir ? "" : " selected"}>—</option><option value="min"${r.dir === "min" ? " selected" : ""}>più basso</option><option value="max"${r.dir === "max" ? " selected" : ""}>più alto</option></select></td>${r.v.map((x, i) => `<td data-cf-td="${j}.${i}"><input class="ass-in" data-cf-v="${j}.${i}" value="${esc(x)}"></td>`).join("")}<td><button class="mini" data-cf-delr="${j}" aria-label="Togli voce">✕</button></td></tr>`).join("")}</tbody></table></div>
      <p class="ass-nota"><b id="cf-sum">${esc(riepilogo(c))}</b></p>
      <div class="ass-az"><button class="mini" data-cf-addr>+ Voce</button>${n < 4 ? `<button class="mini" data-cf-addc>+ Opzione</button>` : ""}${n > 2 ? `<button class="mini" data-cf-delc>− Opzione</button>` : ""}<button class="mini" data-cf-scarica>📄 Scarica</button><button class="mini" data-cf-pratica>📎 Metti nella pratica</button></div><small class="ass-nota" id="cf-msg"></small></div>`;
    evidenzia();
  }
  function evidenzia() { const c = C(); c.rows.forEach((r, j) => { const m = migliori(r); r.v.forEach((_, i) => { const td = $(`[data-cf-td="${j}.${i}"]`); if (td) td.style.background = m.includes(i) ? "rgba(46,160,67,.22)" : ""; }); }); const s = $("#cf-sum"); if (s) s.textContent = riepilogo(c); }
  function apri() { let o = $("#conf-ov"); if (!o) { o = document.createElement("div"); o.id = "conf-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Confronto in tabella"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; if (!lg()) sv(nuovo("offerte")); render(); }
  function chiudi() { const o = $("#conf-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const msg = (t) => { const m = $("#cf-msg"); if (m) m.textContent = t; };
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#conf-ov")) return; const c = C();
    if (t.id === "cf-t") c.t = t.value; else if (t.dataset.cfCol != null) c.cols[+t.dataset.cfCol] = t.value; else if (t.dataset.cfK != null) c.rows[+t.dataset.cfK].k = t.value;
    else if (t.dataset.cfV != null) { const [j, i] = t.dataset.cfV.split(".").map(Number); c.rows[j].v[i] = t.value; } else return;
    sv(c); evidenzia();
  });
  document.addEventListener("change", (e) => { const t = e.target; if (t.dataset && t.dataset.cfDir != null && t.closest("#conf-ov")) { const c = C(); c.rows[+t.dataset.cfDir].dir = t.value; sv(c); evidenzia(); } });
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-confronto]")) { apri(); return; }
    if (!b("#conf-ov")) return; const c = C();
    if (b("[data-cf-x]")) { chiudi(); return; }
    if ((t = b("[data-cf-mod]"))) { sv(nuovo(t.dataset.cfMod)); render(); return; }
    if (b("[data-cf-addr]")) { c.rows.push({ k: "Nuova voce", dir: "", v: c.cols.map(() => "") }); sv(c); render(); return; }
    if ((t = b("[data-cf-delr]"))) { c.rows.splice(+t.dataset.cfDelr, 1); sv(c); render(); return; }
    if (b("[data-cf-addc]") && c.cols.length < 4) { c.cols.push("Opzione " + (c.cols.length + 1)); c.rows.forEach((r) => r.v.push("")); sv(c); render(); return; }
    if (b("[data-cf-delc]") && c.cols.length > 2) { c.cols.pop(); c.rows.forEach((r) => r.v.pop()); sv(c); render(); return; }
    if (b("[data-cf-scarica]")) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([testo(c)], { type: "text/plain;charset=utf-8" })); a.download = "confronto-" + new Date().toISOString().slice(0, 10) + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); msg("Scaricato."); return; }
    if (b("[data-cf-pratica]")) { const P = window.praticheTutte ? window.praticheTutte() : []; if (!P.length) { msg("Prima crea una pratica nello Studio."); return; } const ok = window.aggiungiFattoPratica && window.aggiungiFattoPratica(P[0].id, `⚖️ Confronto «${c.t}»: ${riepilogo(c)} (${c.cols.join(" / ")})`); msg(ok ? `Messo tra i fatti della pratica «${String(P[0].titolo).slice(0, 30)}».` : "Non sono riuscito."); return; }
  });
  window.Confronto = { apri, chiudi, migliori, riepilogo, testo, modelli: MOD, _stato: C };
})();
