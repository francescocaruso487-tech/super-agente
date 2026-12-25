/* ✂️ Dividi la particella (v461, scelto da Francesco 25/12; idea da Viglino/ol-ext «Split», riscritta da zero perché quello taglia solo le linee).
   Tocchi una particella → «Dividi la particella»: una linea la taglia in due e le superfici si leggono subito. La linea si mette con due tocchi, si sposta, si gira,
   oppure si chiede di staccare un numero preciso di m². Con la superficie in visura le misure si rapportano a quella. Tutto sul telefono; indicativo, non è un frazionamento. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const it = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString("it-IT", { maximumFractionDigits: d }) : "–");
  const COL = { A: "#0ea5e9", B: "#f59e0b" };
  let S = null, H = null; // S = divisione in corso, H = ganci dati da mappa.js (G, pannello, schema, faldone, msg)

  // ---------- geometria in metri (stesse costanti delle altre misure della mappa) ----------
  const area = (R) => { let a = 0; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
  const quota = (p) => p[0] * S.n[0] + p[1] * S.n[1]; // distanza con segno dalla linea passante per l'origine
  function taglia(R, off, sotto) { // tiene la parte da un lato della linea; con le particelle rientranti il bordo ripassa sulla linea e l'area resta esatta
    const s = sotto ? 1 : -1, out = [];
    for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], dp = (off - quota(p)) * s, dq = (off - quota(q)) * s;
      if (dp >= 0) out.push(p); if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    return out.length > 2 ? out : null;
  }
  const areaA = (off) => S.R.reduce((a, r) => { const t = taglia(r, off, true); return a + (t ? area(t) : 0); }, 0);
  const estremi = () => { const q = S.R.flat().map(quota); return [Math.min(...q), Math.max(...q)]; };
  function offPerArea(m2) { let [a, b] = estremi(); for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (areaA(m) < m2) a = m; else b = m; } return (a + b) / 2; }
  function tratti() { // pezzi della linea dentro la particella: da qui la lunghezza della nuova dividente
    const u = [S.n[1], -S.n[0]], T = [];
    S.R.forEach((R) => { const X = []; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], dp = quota(p) - S.off, dq = quota(q) - S.off; if ((dp >= 0) === (dq >= 0)) continue; const t = dp / (dp - dq); X.push((p[0] + (q[0] - p[0]) * t) * u[0] + (p[1] + (q[1] - p[1]) * t) * u[1]); }
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) if (X[i + 1] - X[i] > 0.01) T.push([X[i], X[i + 1]]); });
    return { u, T };
  }
  const aM = ([la, lo]) => [(lo - S.o[1]) * S.kx, (la - S.o[0]) * S.ky], daM = ([x, y]) => [S.o[0] + y / S.ky, S.o[1] + x / S.kx];
  function direzione(dx, dy) { const l = Math.hypot(dx, dy); S.n = [-dy / l, dx / l]; }
  function latoLungo() { let b = null, m = 0; S.R.forEach((R) => R.forEach((p, i) => { const q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > m) { m = l; b = [q[0] - p[0], q[1] - p[1]]; } })); return b; }

  // ---------- avvio e disegno ----------
  function avvia(info, ganci) {
    if (!info || !info.P || !info.P.length) return false;
    const pts = info.P.flatMap((p) => p.pts), la = pts.reduce((a, p) => a + p[0], 0) / pts.length, lo = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    H = ganci; S = { info, o: [la, lo], kx: 111320 * Math.cos((la * Math.PI) / 180), ky: 110540, visura: 0, p1: null };
    S.R = info.P.map((p) => { const R = p.pts.map(aM), a = R[0], z = R[R.length - 1]; if (R.length > 3 && Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.001) R.pop(); return R; });
    S.tot = S.R.reduce((a, r) => a + area(r), 0); const l = latoLungo(); if (!(S.tot > 0.5) || !l) { S = null; return false; }
    direzione(-l[1], l[0]); S.off = offPerArea(S.tot / 2); mostra(); disegna(); return true;
  }
  const k = () => (S.visura > 0 ? S.visura / S.tot : 1);
  function parti() { const a = areaA(S.off); return { A: a * k(), B: (S.tot - a) * k() }; }
  function disegna() {
    const G = H.G; G.pulisci("div"); const src = G.strato("div", 32).getSource(), P = parti();
    ["A", "B"].forEach((n) => { let grande = null; S.R.forEach((r) => { const t = taglia(r, S.off, n === "A"); if (!t) return; const f = new ol.Feature(G.poligono(t.map(daM))); f.setStyle(G.stile(COL[n], 2, COL[n] + "55")); src.addFeature(f); if (!grande || area(t) > area(grande)) grande = t; });
      if (grande) { const g = G.poligono(grande.map(daM)), e = new ol.Feature(g.getInteriorPoint()); e.setStyle(G.stile(COL[n], 0, null, null, `${n} · ${it(P[n])} m²`)); src.addFeature(e); } });
    const { u, T } = tratti(); T.forEach(([a, b]) => { const pt = (t) => { const [la, lo] = daM([u[0] * t + S.n[0] * S.off, u[1] * t + S.n[1] * S.off]); return G.da(la, lo); }, f = new ol.Feature(new ol.geom.LineString([pt(a), pt(b)])); f.setStyle(G.stile("#dc2626", 4)); src.addFeature(f); });
    if (S.p1) { const [la, lo] = daM(S.p1), f = new ol.Feature(new ol.geom.Point(G.da(la, lo))); f.setStyle(new ol.style.Style({ image: new ol.style.Circle({ radius: 7, fill: new ol.style.Fill({ color: "#fff" }), stroke: new ol.style.Stroke({ color: "#dc2626", width: 3 }) }) })); src.addFeature(f); }
    const m = $("#md-ris"); if (!m) return; const L = T.reduce((a, t) => a + t[1] - t[0], 0), tot = P.A + P.B;
    m.innerHTML = `<b style="color:${COL.A}">A ${it(P.A)} m²</b> (${it(P.A / tot * 100, 1)}%) · <b style="color:${COL.B}">B ${it(P.B)} m²</b> (${it(P.B / tot * 100, 1)}%)<br>Nuovo confine lungo circa ${it(L, 1)} m${T.length > 1 ? `. La linea entra ed esce ${T.length} volte: i pezzi possono essere più di due` : ""}`;
    const d = $("#md-diff"), sc = S.visura > 0 ? (S.visura / S.tot - 1) * 100 : 0;
    d.textContent = S.visura > 0 ? `Superfici rapportate ai ${it(S.visura)} m² della visura (sulla mappa la particella misura ${it(S.tot)} m²${Math.abs(sc) > 10 ? `: ${it(Math.abs(sc))}% di differenza, controlla il dato` : ""}).` : "";
  }
  function mostra() {
    const I = S.info;
    H.pannello(`<b>📐 Dividi la particella ${esc(I.part)}</b><small>Foglio ${esc(I.foglio)}${I.comune ? " · " + esc(I.comune) : ""}. Tocca due punti sulla mappa per mettere la linea (si aggancia agli spigoli), poi sistemala qui.</small>
      <small id="md-ris" aria-live="polite"></small>
      <div class="mdv-r"><input class="ass-in" inputmode="decimal" data-mdv-m2 placeholder="m² da staccare" aria-label="Metri quadri da staccare nella parte A"><button class="mini ass-si" data-mdv="stacca">Stacca in A</button></div>
      <div class="mdv-r">${[["meno", "− 1 m", "Sposta la linea di un metro indietro"], ["piu", "+ 1 m", "Sposta la linea di un metro avanti"], ["sx", "− 1°", "Gira la linea di un grado"], ["dx", "+ 1°", "Gira la linea di un grado nell'altro verso"]].map(([a, t, l]) => `<button class="mini" data-mdv="${a}" aria-label="${l}">${t}</button>`).join("")}</div>
      <div class="mdv-r"><button class="mini" data-mdv="metà">Metà e metà</button><button class="mini" data-mdv="gira">Gira di 90°</button><button class="mini" data-mdv="scambia">Scambia A e B</button></div>
      <div class="mdv-r"><input class="ass-in" inputmode="decimal" data-mdv-vis placeholder="Superficie in visura, se la sai (m²)" aria-label="Superficie in visura in metri quadri"></div><small id="md-diff"></small>
      ${H.dentro && H.dentro.length ? `<small class="mp-nota">Attenzione: dentro questa particella ce ne ${H.dentro.length > 1 ? "sono altre" : "è un'altra"} (${esc(H.dentro.slice(0, 4).join(", "))}${H.dentro.length > 4 ? "…" : ""}) e la loro superficie è compresa nel conto: scrivi quella in visura e controlla a mano.</small>` : ""}
      <small class="mp-nota">Misure indicative dalla mappa catastale: per dividere davvero serve il rilievo e il tipo di frazionamento. Controlla anche il lotto minimo del piano.</small>
      <div class="mp-az">${H.faldone ? `<button class="pop-btn" data-mdv="faldone">📎 Schema nel Faldone</button>` : ""}<button class="pop-btn sec" data-mdv="manda">Manda lo schema</button><button class="pop-btn sec" data-mdv="disegni">Salva nei disegni</button><button class="pop-btn sec" data-mdv="fine">Fine</button></div>`);
  }
  function punto(la, lo) {
    let p = aM([la, lo]); const res = H.G.S.div ? H.risoluzione() : 0; let m = res * 16, v = null; // aggancio allo spigolo più vicino (circa un polpastrello)
    S.R.forEach((R) => R.forEach((q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; v = q; } })); if (v) p = v;
    if (!S.p1) { S.p1 = p; disegna(); H.msg("Tocca il secondo punto della linea."); return; }
    const dx = p[0] - S.p1[0], dy = p[1] - S.p1[1]; if (Math.hypot(dx, dy) < 0.3) return;
    const n0 = S.n, o0 = S.off; direzione(dx, dy); S.off = quota(p); const [a, b] = estremi();
    if (S.off <= a || S.off >= b) { S.n = n0; S.off = o0; S.p1 = null; disegna(); H.msg("Quella linea non attraversa la particella: riprova con altri due punti."); return; }
    S.p1 = null; H.msg(""); disegna();
  }
  function gira(gradi) { // attorno al centro del tratto di confine
    const { u, T } = tratti(), c = T.length ? (T[0][0] + T[T.length - 1][1]) / 2 : 0, p = [u[0] * c + S.n[0] * S.off, u[1] * c + S.n[1] * S.off], r = (gradi * Math.PI) / 180, [x, y] = S.n;
    S.n = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; S.off = quota(p); limita();
  }
  function limita() { const [a, b] = estremi(), m = Math.min(0.05, (b - a) / 100); S.off = Math.max(a + m, Math.min(b - m, S.off)); }
  const num = (v) => { const t = String(v || "").trim().replace(/\s/g, ""), n = parseFloat(/,/.test(t) ? t.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t); return Number.isFinite(n) ? n : NaN; };
  function perSchema() { const P = parti(); return { testo: `Ipotesi di divisione: A ${it(P.A)} m² · B ${it(P.B)} m²${S.visura > 0 ? " (rapportate alla visura)" : " (misure dalla mappa)"}`, parti: ["A", "B"].flatMap((n) => S.R.map((r) => taglia(r, S.off, n === "A")).filter(Boolean).map((t, i, L) => ({ nome: n, col: COL[n], pts: t.map(daM), scritta: area(t) === Math.max(...L.map(area)) ? `${n} ${it(P[n])} m²` : "", c: daM(centro(t)) }))) }; }
  function centro(t) { const g = H.G.poligono(t.map(daM)).getInteriorPoint().getCoordinates(); return aM(H.G.a([g[0], g[1]])); }
  function chiudi() { if (!S) return false; if (H && H.G) H.G.pulisci("div"); S = null; return true; }

  async function clic(e) {
    const b = e.target.closest && e.target.closest("#mp-info [data-mdv]"); if (!b || !S) return; const az = b.dataset.mdv, I = S.info;
    if (az === "stacca") { const v = num($("[data-mdv-m2]").value), t = S.tot * k(); if (!(v > 0 && v < t)) return H.msg(`Scrivi un numero di m² tra 1 e ${it(t - 1)}.`); H.msg(""); S.p1 = null; S.off = offPerArea(v / k()); return disegna(); }
    if (az === "meno" || az === "piu") { S.off += az === "piu" ? 1 : -1; limita(); return disegna(); }
    if (az === "sx" || az === "dx") { gira(az === "dx" ? -1 : 1); return disegna(); }
    if (az === "gira") { gira(90); return disegna(); }
    if (az === "metà") { S.off = offPerArea(S.tot / 2); return disegna(); }
    if (az === "scambia") { S.n = [-S.n[0], -S.n[1]]; S.off = -S.off; return disegna(); }
    if (az === "fine") { chiudi(); H.torna(I); return; }
    if (az === "disegni") { const P = parti(); perSchema().parti.forEach((x) => window.MappaCatasto.aggiungi(x.pts, { nome: `Parte ${x.nome} della particella ${I.part}`, m2: Math.round(P[x.nome]) })); b.textContent = "Salvata nei disegni ✓"; return; }
    if (az === "faldone" || az === "manda") {
      const prima = b.textContent; b.disabled = true; b.textContent = "⏳…"; const nome = `Ipotesi di divisione - ${I.comune || ""} Fg ${I.foglio} Part ${I.part}.png`;
      try {
        const pn = await H.schema(I, perSchema()); if (!pn) throw new Error("schema");
        if (az === "faldone") { await H.faldone(pn, nome); b.textContent = "Nel Faldone ✓"; }
        else { const f = new File([pn.blob], nome, { type: "image/png" }); b.textContent = prima;
          if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "Ipotesi di divisione" }); } catch (er) { /* annullato */ } }
          else { const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } }
      } catch (er) { b.textContent = "Non riuscito: riprova"; }
      b.disabled = false;
    }
  }
  document.addEventListener("click", clic);
  document.addEventListener("input", (e) => { if (!S || !e.target.matches || !e.target.matches("#mp-info [data-mdv-vis]")) return; const v = num(e.target.value); S.visura = v > 0 ? v : 0; disegna(); });
  // dall'elenco Attrezzi: usa la particella già toccata, altrimenti spiega cosa fare
  const dividi = () => { if (window.Mappa && !window.Mappa.dividi()) window.Mappa.avviso("Tocca prima la particella da dividere, poi «Dividi la particella»."); };
  window.MappaDividi = { avvia, punto, chiudi, dividi, attivo: () => !!S, _stato: () => (S ? Object.assign({ tot: S.tot, tratti: tratti().T.length }, parti()) : null), ATTREZZI: [["dividi", "Dividi la particella", "una linea, due superfici: anche «stacca 500 m²»"]] };
})();
