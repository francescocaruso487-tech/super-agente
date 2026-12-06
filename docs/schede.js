/* Schede illustrate per i clienti (idea dal progetto open source «anatomy» di wheresryan22, MIT):
   ogni scheda spiega un intervento con un piccolo oggetto isometrico che si muove col dito,
   e ogni numero mostrato viene dallo stesso piccolo modello che muove il disegno. Stime indicative. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const escS = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n0 = (x) => Math.round(x).toLocaleString("it-IT");
  const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString("it-IT");
  const n2 = (x) => (Math.round(x * 100) / 100).toLocaleString("it-IT");
  const eur = (x) => "€ " + n0(x);

  // ---------- geometria isometrica: x verso destra-giù, y verso sinistra-giù, z in alto ----------
  const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
  const P = (x, y, z, o) => [o[0] + (x - y) * C30, o[1] + (x + y) * S30 - z];
  const pts = (L) => L.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const tono = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = (c) => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; };
  // parallelepipedo con tre facce visibili e quattro toni (sopra chiaro, sinistra medio, destra scuro, spigoli)
  function box(o, x, y, z, w, d, h, col, extra = "") {
    const a = P(x, y, z + h, o), b = P(x + w, y, z + h, o), c = P(x + w, y + d, z + h, o), e = P(x, y + d, z + h, o);
    const b0 = P(x + w, y, z, o), c0 = P(x + w, y + d, z, o), e0 = P(x, y + d, z, o);
    return `<g ${extra}><polygon points="${pts([e, c, c0, e0])}" fill="${tono(col, -0.12)}"/><polygon points="${pts([c, b, b0, c0])}" fill="${tono(col, -0.3)}"/><polygon points="${pts([a, b, c, e])}" fill="${tono(col, 0.22)}"/><polyline points="${pts([e, c, b])}" fill="none" stroke="${tono(col, 0.45)}" stroke-width=".8"/><path d="M${pts([c])}L${pts([c0])}" stroke="${tono(col, -0.45)}" stroke-width=".6"/></g>`;
  }
  const freccia = (x1, y1, x2, y2, col, sw) => { const a = Math.atan2(y2 - y1, x2 - x1), L = 5 + sw * 1.6; return `<path d="M${x1},${y1}L${x2},${y2}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/><path d="M${x2},${y2}L${x2 - L * Math.cos(a - 0.5)},${y2 - L * Math.sin(a - 0.5)}L${x2 - L * Math.cos(a + 0.5)},${y2 - L * Math.sin(a + 0.5)}z" fill="${col}"/>`; };

  // ---------- 1. CAPPOTTO TERMICO ----------
  const GG_CASERTA = 1013; // gradi giorno di Caserta (zona climatica C, DPR 412/1993)
  const LIM_PARETE_C = 0.34; // trasmittanza limite delle pareti in zona C (DM 26/6/2015, dal 2021)
  const cappotto = {
    id: "cappotto", tit: "Cappotto termico", sotto: "Quanto calore esce dai muri, prima e dopo",
    stato: { s: 10, m2: 120 },
    controlli: [{ k: "s", tipo: "range", min: 0, max: 16, step: 1, et: (v) => `Spessore dell'isolante: <b>${v} cm</b>` },
      { k: "m2", tipo: "range", min: 40, max: 400, step: 10, et: (v) => `Muri esterni da isolare: <b>${v} m²</b>` }],
    modello(st) {
      const U0 = 1.4, lam = 0.034, U = 1 / (1 / U0 + st.s / 100 / lam);
      const kwh = (u) => u * st.m2 * GG_CASERTA * 24 / 1000, eurKwh = 0.12; // gas metano con caldaia a condensazione, circa 0,12 € per kWh di calore
      return { U0, U, prima: kwh(U0), dopo: kwh(U), risp: (kwh(U0) - kwh(U)) * eurKwh, ok: U <= LIM_PARETE_C };
    },
    disegno(st, m) {
      const o = [250, 128], sp = 4 + st.s * 2.2, col = "#d9cdb8";
      let g = box(o, 0, 0, 0, 26, 120, 120, "#b9886a"); // muratura
      g += box(o, 6, 0, 0, 0.1, 120, 120, "#a77458");
      g += st.s ? box(o, -sp, 0, 0, sp, 120, 120, "#f2f2ee") : ""; // pannello isolante
      g += st.s ? box(o, -sp - 2, 0, 0, 2, 120, 120, col) : box(o, -2, 0, 0, 2, 120, 120, col); // intonaco
      // frecce di calore: quante e quanto spesse dipende dalla trasmittanza U
      const n = Math.max(1, Math.round(m.U * 4)), sw = 1 + m.U * 2.2;
      for (let i = 0; i < n; i++) { const y = 20 + (i + 0.5) * (80 / n), [x1, y1] = P(70, y, 55, o), [x2, y2] = P(-sp - 40, y, 55 + i % 2 * 6, o); g += freccia(x1, y1, x2, y2, "#e0532f", sw); }
      return g + `<text x="300" y="250" class="sk-t">dentro 20 °C</text><text x="30" y="250" class="sk-t">fuori 7 °C</text><text x="30" y="300" class="sk-t">${st.s ? "muro + " + st.s + " cm di isolante" : "muro senza isolante"}</text>`;
    },
    lettura(st, m) {
      return [["Trasmittanza del muro", `${n2(m.U)} W/m²K`, st.s ? `era ${n2(m.U0)}` : "muro senza isolante"],
        ["Calore perso in un inverno", `${n0(m.dopo)} kWh`, st.s ? `prima ${n0(m.prima)} kWh` : ""],
        ["Risparmio stimato", st.s ? `${eur(m.risp)} l'anno` : "—", "riscaldamento a gas"],
        ["Limite di legge in zona C", m.ok ? "✓ rispettato" : "✗ non ancora", `serve U ≤ ${n2(LIM_PARETE_C)}`]];
    },
    spiega: "Il cappotto è uno strato isolante incollato e tassellato all'esterno dei muri e poi intonacato. Ferma il calore che d'inverno esce dalle pareti (le frecce rosse) e d'estate tiene fuori il caldo. Più è spesso, meno frecce passano. Per avere i bonus serve rispettare la trasmittanza limite della zona climatica.",
    fonte: "Calcolo semplificato: muro esistente U = 1,4 W/m²K, isolante λ = 0,034 W/mK, 1013 gradi giorno di Caserta, calore a 0,12 €/kWh. Limiti: DM 26/6/2015, appendice B.",
  };

  // ---------- 2. POMPA DI CALORE ----------
  const pompa = {
    id: "pompa", tit: "Pompa di calore", sotto: "Come fa a dare più calore della corrente che consuma",
    stato: { te: 7, imp: 35 },
    controlli: [{ k: "te", tipo: "range", min: -5, max: 15, step: 1, et: (v) => `Temperatura fuori: <b>${v} °C</b>` },
      { k: "imp", tipo: "seg", val: [[35, "Pavimento radiante (35 °C)"], [50, "Termosifoni (50 °C)"]] }],
    modello(st) {
      const Tc = st.imp + 273.15 + 5, Tf = st.te + 273.15 - 5, cop = Math.max(1.5, Math.min(6, 0.5 * Tc / (Tc - Tf)));
      const kwhCalore = 8000, el = kwhCalore / cop, costoPdc = el * 0.28, costoGas = kwhCalore * 0.12;
      return { cop, aria: cop - 1, el, costoPdc, costoGas };
    },
    disegno(st, m) {
      const o = [170, 70];
      let g = box(o, 0, 40, 0, 70, 46, 90, "#e9ecef"); // unità esterna
      const [cx, cy] = P(35, 86, 45, o), giri = (m.cop * 0.6).toFixed(2); // ventola disegnata sul piano della faccia davanti
      g += `<g transform="matrix(${C30.toFixed(3)},${S30},0,1,${cx.toFixed(1)},${cy.toFixed(1)})"><circle r="27" fill="#5d6570"/><circle r="27" fill="none" stroke="#c4cad1" stroke-width="2"/><g class="sk-giro" style="animation-duration:${(3 / giri).toFixed(2)}s">${[0, 120, 240].map((a) => `<path d="M0,0 C8,-6 14,-20 4,-24 C-2,-14 -4,-6 0,0z" fill="#c4cad1" transform="rotate(${a})"/>`).join("")}</g></g>`;
      g += box(o, 120, -10, 0, 60, 60, 70, "#c9a27e"); // casa
      g += box(o, 120, -10, 70, 60, 60, 4, "#8f5b46");
      // barre di energia: 1 parte di corrente + (COP-1) parti prese dall'aria = COP parti di calore
      const bx = 150, by = 236, k = 22, riga = (y, t, w, col) => `<text x="30" y="${y + 12}" class="sk-t">${t}</text><rect x="${bx}" y="${y}" width="${Math.max(4, w)}" height="14" rx="3" fill="${col}"/>`;
      g += riga(by, "corrente 1", k, "#2f6fd6") + riga(by + 24, `dall'aria ${n1(m.aria)}`, k * m.aria, "#36b37e") + riga(by + 48, `calore in casa ${n1(m.cop)}`, k * m.cop, "#e0532f");
      const [a1, a2] = P(70, 60, 60, o), [h1, h2] = P(120, 20, 40, o);
      return g + freccia(a1 + 6, a2 - 8, h1 - 6, h2 - 4, "#e0532f", 1 + m.cop * 0.6);
    },
    lettura(st, m) {
      return [["Rendimento (COP)", n1(m.cop), "kWh di calore per ogni kWh di corrente"],
        ["Corrente per un inverno", `${n0(m.el)} kWh`, "per 8.000 kWh di calore"],
        ["Costo con la pompa di calore", `${eur(m.costoPdc)} l'anno`, "corrente a 0,28 €/kWh"],
        ["Costo con la caldaia a gas", `${eur(m.costoGas)} l'anno`, m.costoPdc < m.costoGas ? `risparmio ${eur(m.costoGas - m.costoPdc)}` : "qui conviene ancora il gas"]];
    },
    spiega: "La pompa di calore non brucia niente: usa la corrente per «pompare» dentro casa il calore che c'è nell'aria di fuori, anche d'inverno. Per ogni kWh di corrente ne porta in casa 3 o 4 di calore. Rende di più quando fuori non fa troppo freddo e con impianti a bassa temperatura (pavimento radiante). Con il fotovoltaico la corrente costa ancora meno.",
    fonte: "Calcolo semplificato: COP = 50% del rendimento ideale di Carnot, limitato tra 1,5 e 6; fabbisogno di 8.000 kWh l'anno; gas 0,12 € per kWh di calore, corrente 0,28 €/kWh.",
  };

  // ---------- 3. FOTOVOLTAICO CON ACCUMULO ----------
  const fotov = {
    id: "fotovoltaico", tit: "Fotovoltaico con batteria", sotto: "Quanta energia fai, quanta usi, quanta risparmi",
    stato: { kwp: 4, batt: 1 },
    controlli: [{ k: "kwp", tipo: "range", min: 1, max: 10, step: 0.5, et: (v) => `Potenza dell'impianto: <b>${n1(v)} kWp</b>` },
      { k: "batt", tipo: "seg", val: [[0, "Senza batteria"], [1, "Con batteria"]] }],
    modello(st) {
      const cons = 3200, prod = st.kwp * 1400; // Campania: circa 1400 kWh l'anno per kWp ben esposto
      const diretto = Math.min(prod * 0.45, cons * 0.38), capB = st.batt ? Math.min(15, st.kwp * 1.25) : 0;
      const daBatt = st.batt ? Math.min(prod - diretto, cons - diretto, capB * 0.9 * 250) : 0;
      const auto = diretto + daBatt, rete = Math.max(0, prod - auto);
      return { cons, prod, auto, rete, capB, quota: auto / cons, risp: auto * 0.28 + rete * 0.08 };
    },
    disegno(st, m) {
      const o = [150, 112];
      let g = `<circle cx="320" cy="40" r="20" fill="#ffc83d"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return `<path d="M${320 + 26 * Math.cos(r)},${40 + 26 * Math.sin(r)}L${320 + 34 * Math.cos(r)},${40 + 34 * Math.sin(r)}" stroke="#ffc83d" stroke-width="3" stroke-linecap="round"/>`; }).join("");
      g += box(o, 0, 0, 0, 110, 80, 70, "#e3d3bd"); // casa
      g += box(o, -4, -4, 70, 118, 88, 5, "#8f5b46"); // tetto piano
      const n = Math.round(st.kwp * 2.5); // circa 2,5 pannelli da 400 W per kWp
      for (let i = 0; i < n; i++) { const c = i % 5, r = Math.floor(i / 5); g += box(o, 6 + c * 20, 6 + r * 16, 76, 18, 14, 2, "#1f3f7a"); }
      if (st.batt) { g += box(o, 116, 46, 0, 14, 26, 36, "#f4f6f8"); const [bx, by] = P(123, 72, 24, o); g += `<rect x="${bx - 4}" y="${by - 4}" width="8" height="${-8 + 18 * Math.min(1, m.capB / 15) + 8}" fill="#36b37e"/>`; }
      const [h1, h2] = P(110, 40, 30, o);
      g += freccia(h1 + 4, h2, h1 + 70, h2 + 34, "#8a94a6", 1 + (m.rete / 3000));
      return g + `<text x="${h1 + 50}" y="${h2 + 58}" class="sk-t">in rete ${n0(m.rete)} kWh</text>`;
    },
    lettura(st, m) {
      return [["Energia prodotta", `${n0(m.prod)} kWh l'anno`, `consumi di casa ${n0(m.cons)} kWh`],
        ["Usata direttamente in casa", `${n0(m.auto)} kWh`, `copre il ${n0(Math.min(1, m.quota) * 100)}% dei consumi`],
        ["Risparmio stimato", `${eur(m.risp)} l'anno`, "bolletta più energia venduta"],
        ["Batteria", st.batt ? `${n1(m.capB)} kWh` : "nessuna", st.batt ? "accumula di giorno, usa di sera" : "di sera prendi dalla rete"]];
    },
    spiega: "I pannelli sul tetto producono corrente di giorno. Quella che usi subito in casa non la paghi; quella in più va in rete e ti viene pagata poco. Con la batteria la conservi per la sera, così ne usi di più e risparmi di più. Conviene dimensionare l'impianto sui consumi reali della famiglia.",
    fonte: "Calcolo semplificato: 1400 kWh l'anno per kWp in Campania, consumi di 3200 kWh, corrente a 0,28 €/kWh, energia ceduta a 0,08 €/kWh, batteria di circa 1,25 kWh per kWp (massimo 15 kWh).",
  };

  const SCHEDE = [cappotto, pompa, fotov];
  const S = { aperta: null };

  function svgDi(sc) {
    const m = sc.modello(sc.stato);
    return `<svg class="sk-svg" viewBox="0 0 400 320" role="img" aria-label="${escS(sc.tit)}"><style>.sk-t{font:600 12px system-ui,sans-serif;fill:#3a3f47}.sk-giro{transform-box:fill-box;animation:sk-g 1s linear infinite}@keyframes sk-g{to{transform:rotate(360deg)}}</style><rect width="400" height="320" fill="#f7f6f2"/>${sc.disegno(sc.stato, m)}</svg>`;
  }
  function controlliDi(sc) {
    return sc.controlli.map((c) => c.tipo === "range"
      ? `<label class="sk-ctl"><span>${c.et(sc.stato[c.k])}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${sc.stato[c.k]}" data-sk-k="${c.k}"></label>`
      : `<div class="sk-ctl sk-seg">${c.val.map(([v, l]) => `<button class="chip${sc.stato[c.k] === v ? " on" : ""}" data-sk-k="${c.k}" data-sk-v="${v}">${escS(l)}</button>`).join("")}</div>`).join("");
  }
  function letturaDi(sc) { return sc.lettura(sc.stato, sc.modello(sc.stato)).map(([a, b, c]) => `<div class="sk-r"><small>${escS(a)}</small><b>${escS(b)}</b>${c ? `<small>${escS(c)}</small>` : ""}</div>`).join(""); }
  function render() {
    const o = $("#schede-ov"); if (!o) return;
    const sc = SCHEDE.find((x) => x.id === S.aperta);
    if (!sc) {
      o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Schede illustrate per i clienti</b><button class="mini" data-sk-x aria-label="Chiudi">✕</button></div><p class="ass-nota">Mostrale al cliente sul telefono: muovi i cursori e il disegno e i numeri cambiano insieme. Le stime sono indicative, per far capire l'idea.</p>${SCHEDE.map((x) => `<button class="sk-voce" data-sk-apri="${x.id}">${svgDi(x)}<span><b>${escS(x.tit)}</b><small>${escS(x.sotto)}</small></span></button>`).join("")}</div>`;
      return;
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><button class="mini" data-sk-indietro>← Schede</button><b>${escS(sc.tit)}</b><button class="mini" data-sk-x aria-label="Chiudi">✕</button></div>
      <div class="sk-fig" id="sk-fig">${svgDi(sc)}</div><div class="sk-lett" id="sk-lett">${letturaDi(sc)}</div><div id="sk-ctl">${controlliDi(sc)}</div>
      <p class="sk-spiega">${escS(sc.spiega)}</p><p class="ass-nota">${escS(sc.fonte)}</p>
      <div class="ass-vbtn"><button class="pop-btn" data-sk-condividi>Condividi l'immagine</button></div></div>`;
  }
  function aggiornaFig() { const sc = SCHEDE.find((x) => x.id === S.aperta); if (!sc) return; $("#sk-fig").innerHTML = svgDi(sc); $("#sk-lett").innerHTML = letturaDi(sc); }
  function apri(id) {
    let o = $("#schede-ov"); if (!o) { o = document.createElement("div"); o.id = "schede-ov"; o.className = "sk-ov"; document.body.appendChild(o); }
    S.aperta = id || null; document.body.style.overflow = "hidden"; render();
  }
  function chiudi() { const o = $("#schede-ov"); if (o) o.remove(); S.aperta = null; document.body.style.overflow = ""; }
  // immagine da mandare al cliente: disegno + numeri in un PNG
  async function condividi() {
    const sc = SCHEDE.find((x) => x.id === S.aperta); if (!sc) return;
    const W = 800, H = 900, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
    const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgDi(sc).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="640" ')); await im.decode().catch(() => {});
    try { g.drawImage(im, 0, 0, 800, 640); } catch (e) {}
    g.fillStyle = "#1d2330"; g.font = "600 30px system-ui,sans-serif"; g.fillText(sc.tit, 32, 690);
    const L = sc.lettura(sc.stato, sc.modello(sc.stato)); g.font = "400 21px system-ui,sans-serif";
    L.forEach(([a, b, c], i) => { const x = 32 + (i % 2) * 384, y = 735 + Math.floor(i / 2) * 70; g.fillStyle = "#6b7280"; g.fillText(a, x, y); g.fillStyle = "#1d2330"; g.font = "600 24px system-ui,sans-serif"; g.fillText(b, x, y + 30); g.font = "400 21px system-ui,sans-serif"; });
    g.fillStyle = "#9aa1ad"; g.font = "400 15px system-ui,sans-serif"; g.fillText("Stime indicative, da verificare con un sopralluogo.", 32, 885);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/png")), nome = `scheda-${sc.id}.png`, file = new File([blob], nome, { type: "image/png" });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: sc.tit }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  document.addEventListener("click", (e) => {
    const t = e.target, b = (s) => t.closest(s);
    if (b("[data-schede]")) { apri(b("[data-schede]").dataset.schede || null); return; }
    if (!b("#schede-ov")) return;
    if (b("[data-sk-x]")) return chiudi();
    if (b("[data-sk-indietro]")) { S.aperta = null; return render(); }
    const ap = b("[data-sk-apri]"); if (ap) { S.aperta = ap.dataset.skApri; return render(); }
    const sg = b("[data-sk-v]"); if (sg) { const sc = SCHEDE.find((x) => x.id === S.aperta); sc.stato[sg.dataset.skK] = +sg.dataset.skV; $("#sk-ctl").innerHTML = controlliDi(sc); return aggiornaFig(); }
    if (b("[data-sk-condividi]")) condividi();
  });
  document.addEventListener("input", (e) => {
    const r = e.target.closest && e.target.closest("#schede-ov input[type=range]"); if (!r) return;
    const sc = SCHEDE.find((x) => x.id === S.aperta); if (!sc) return;
    sc.stato[r.dataset.skK] = +r.value; const c = sc.controlli.find((x) => x.k === r.dataset.skK); r.previousElementSibling.innerHTML = c.et(+r.value); aggiornaFig();
  });
  window.SCHEDE = { apri, chiudi, elenco: SCHEDE };
})();
