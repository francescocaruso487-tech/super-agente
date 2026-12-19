/* 🎛️ La mia mappa (v415, idee approvate da Francesco 18/12): barre a modo mio, riquadri dati, profili di mappa, aspetto (colore, tasti grandi) e luoghi preferiti.
   Tutto dal vivo con Applica / Annulla / Ripristina. Ciò che si toglie resta in «Tolti» (nascosti.js → MappaMia.tolte). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const api = () => window.MappaStrati || null;
  const ID = () => Math.random().toString(36).slice(2, 9);
  const VOCI = { strati: "Strati", attrezzi: "Attrezzi", qui: "Dove sono", misura: "Misura", gesti: "Gesti", guida: "Guida", bussola: "Bussola", unita: "Unità", coordinate: "Coordinate", condividi: "Condividi", luoghi: "Luoghi", profili: "Profili", personalizza: "Mia mappa", raggio: "Raggio", direzione: "Direzione", sole: "Sole", notaVoce: "Nota vocale", traccia: "Traccia", scarica: "Particelle", riferimento: "Rif. catastale", coordGeometra: "Geometra", disegna: "Disegna", portami: "Portami lì" };
  const BARRA0 = ["strati", "attrezzi", "qui", "misura"], HUD0 = { coord: true, utm: true, scala: false, dir: false, misura: false };
  const CHIAVI = ["mappa_barra", "mappa_striscia_pos", "mappa_hud", "mappa_acc", "mappa_grandi", "mappa_tema", "mappa_lungo", "mappa_vibra", "mappa_profilo"];
  const COLORI = [["#a3e635", "Verde acido"], ["#22d3ee", "Azzurro"], ["#fb923c", "Arancio"], ["#f472b6", "Rosa"], ["#facc15", "Giallo"]];
  const barra = () => { const b = J("mappa_barra", BARRA0); return Array.isArray(b) && b.length ? b.filter((k) => VOCI[k]).slice(0, 5) : BARRA0; };

  function stile() {
    const r = document.documentElement; r.style.setProperty("--mu-acc", J("mappa_acc", "#a3e635")); r.classList.toggle("mu-grandi", !!J("mappa_grandi", false));
    if (window.MappaGesti) window.MappaGesti.tema();
  }
  function rifai() { stile(); if (window.MappaUI) window.MappaUI.ricostruisci(); }

  // ---------- foglio «La mia mappa» ----------
  let snap = null;
  function chiudi() { const o = $("#mm-ov"); if (!o) return false; o.remove(); return true; }
  function foglio() {
    if (!snap) { snap = {}; CHIAVI.forEach((k) => { snap[k] = localStorage.getItem(k); }); }
    const bar = barra(), hud = Object.assign({}, HUD0, J("mappa_hud", {})), pos = J("mappa_striscia_pos", "alto"), acc = J("mappa_acc", "#a3e635");
    chiudi(); const o = document.createElement("div"); o.id = "mm-ov"; o.className = "mu-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "La mia mappa");
    o.innerHTML = `<div class="mu-box"><div class="mu-top"><b>La mia mappa</b></div>
      <div class="mu-g"><b>Profilo di mappa</b><div class="mu-r"><span>Attivo: <b>${esc(nomeAttivo() || "nessuno")}</b></span><button class="mini" data-mm-prof>Cambia</button>${nomeAttivo() ? '<button class="mini" data-mm-prima>Torna a prima</button>' : ""}</div><small class="ass-nota">Un profilo cambia insieme strati, barra dei comandi, riquadri in alto e tipo di mappa (giorno/notte).</small></div>
      <div class="mu-g"><b>Barra in basso (fino a 5)</b>${bar.map((k, i) => `<div class="mu-r"><span>${esc(VOCI[k])}</span><button class="mini" data-mm-su="${i}" aria-label="Sposta ${esc(VOCI[k])} prima"${i ? "" : " disabled"}>↑</button><button class="mini" data-mm-giu="${i}" aria-label="Sposta ${esc(VOCI[k])} dopo"${i < bar.length - 1 ? "" : " disabled"}>↓</button><button class="mini" data-mm-lev="${i}" aria-label="Togli ${esc(VOCI[k])} dalla barra"${bar.length > 2 ? "" : " disabled"}>Togli</button></div>`).join("")}
        ${bar.length < 5 ? `<div class="ass-fr-l" role="group" aria-label="Aggiungi alla barra">${Object.keys(VOCI).filter((k) => !bar.includes(k)).map((k) => `<button class="chip" data-mm-add="${k}">＋ ${esc(VOCI[k])}</button>`).join("")}</div>` : `<small class="ass-nota">La barra è piena: togli una voce per aggiungerne un'altra.</small>`}</div>
      <div class="mu-g"><b>Icone rapide</b><div class="ass-fr-l" role="group" aria-label="Posizione delle icone rapide">${[["alto", "In alto"], ["destra", "A destra"], ["sinistra", "A sinistra"]].map(([k, n]) => `<button class="chip${pos === k ? " on" : ""}" data-mm-pos="${k}">${n}</button>`).join("")}</div></div>
      <div class="mu-g"><b>Riquadri in alto</b>${[["coord", "Coordinate del centro"], ["utm", "UTM"], ["scala", "Scala"], ["dir", "Direzione della mappa"], ["misura", "Misura in corso"]].map(([k, n]) => `<div class="mu-r"><span>${n}</span><button class="mu-sw${hud[k] ? " on" : ""}" role="switch" aria-checked="${!!hud[k]}" aria-label="${n}" data-mm-hud="${k}"></button></div>`).join("")}</div>
      <div class="mu-g"><b>Aspetto</b><div class="ass-fr-l" role="group" aria-label="Colore">${COLORI.map(([c, n]) => `<button class="chip${acc === c ? " on" : ""}" data-mm-col="${c}"><i class="mm-p" style="background:${c}"></i>${n}</button>`).join("")}</div>
        <div class="mu-r"><span>Tasti grandi (più comodi con i guanti)</span><button class="mu-sw${J("mappa_grandi", false) ? " on" : ""}" role="switch" aria-checked="${!!J("mappa_grandi", false)}" aria-label="Tasti grandi" data-mm-grandi></button></div></div>
      <div class="ass-vbtn"><button class="mini ass-si" data-mm-ok>Applica</button> <button class="mini" data-mm-no>Annulla</button> <button class="mini" data-mm-rip>Ripristina il predefinito</button></div></div>`;
    document.body.appendChild(o);
  }
  function chiudiFoglio(applica) {
    if (!applica && snap) { CHIAVI.forEach((k) => { if (snap[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]); }); rifai(); }
    snap = null; chiudi();
  }
  document.addEventListener("click", (e) => {
    if (!$("#mm-ov") || !e.target.closest("#mm-ov")) return;
    const b = (s) => e.target.closest(s), bar = barra().slice();
    let fatto = true;
    if (b("[data-mm-ok]")) return chiudiFoglio(true);
    if (b("[data-mm-no]")) return chiudiFoglio(false);
    if (b("[data-mm-prof]")) { profili().then(() => { if ($("#mm-ov")) { const keep = snap; foglio(); snap = keep; } }); return; }
    if (b("[data-mm-su]")) { const i = +b("[data-mm-su]").dataset.mmSu; [bar[i - 1], bar[i]] = [bar[i], bar[i - 1]]; W("mappa_barra", bar); }
    else if (b("[data-mm-giu]")) { const i = +b("[data-mm-giu]").dataset.mmGiu; [bar[i + 1], bar[i]] = [bar[i], bar[i + 1]]; W("mappa_barra", bar); }
    else if (b("[data-mm-lev]")) { bar.splice(+b("[data-mm-lev]").dataset.mmLev, 1); W("mappa_barra", bar); }
    else if (b("[data-mm-add]")) { bar.push(b("[data-mm-add]").dataset.mmAdd); W("mappa_barra", bar.slice(0, 5)); }
    else if (b("[data-mm-pos]")) W("mappa_striscia_pos", b("[data-mm-pos]").dataset.mmPos);
    else if (b("[data-mm-hud]")) { const h = Object.assign({}, HUD0, J("mappa_hud", {})), k = b("[data-mm-hud]").dataset.mmHud; h[k] = !h[k]; W("mappa_hud", h); }
    else if (b("[data-mm-col]")) W("mappa_acc", b("[data-mm-col]").dataset.mmCol);
    else if (b("[data-mm-grandi]")) W("mappa_grandi", !J("mappa_grandi", false));
    else if (b("[data-mm-prima]")) tornaPrima();
    else if (b("[data-mm-rip]")) { ["mappa_barra", "mappa_striscia_pos", "mappa_hud", "mappa_acc", "mappa_grandi", "mappa_tema", "mappa_profilo", "mappa_prima_profilo"].forEach((k) => localStorage.removeItem(k)); }
    else fatto = false;
    if (fatto) { rifai(); const keep = snap; foglio(); snap = keep; }
  }, true);

  // ---------- profili ----------
  const BASE_PROFILI = [
    { id: "p_sopr", nome: "Sopralluogo", base: true, strati: ["part", "fabb", "sat"], hud: { coord: true, utm: false, scala: true, dir: true, misura: true }, barra: ["strati", "qui", "misura", "luoghi"], tema: "auto" },
    { id: "p_per", nome: "Perizia", base: true, strati: ["part", "fabb", "fogli", "anni"], hud: { coord: true, utm: true, scala: true, dir: false, misura: true }, barra: ["strati", "attrezzi", "misura", "condividi"], tema: "giorno" },
    { id: "p_cat", nome: "Catasto", base: true, strati: ["part", "fabb", "fogli", "acque", "strade"], hud: { coord: true, utm: true, scala: false, dir: false, misura: false }, barra: ["strati", "attrezzi", "coordinate", "misura"], tema: "auto" },
    { id: "p_ris", nome: "Rischi", base: true, strati: ["part", "rischio", "confini"], hud: { coord: true, utm: false, scala: true, dir: false, misura: false }, barra: ["strati", "attrezzi", "qui", "gesti"], tema: "auto" },
  ];
  const miei = () => J("mappa_profili", []), tolti = () => J("mappa_profili_tolti", []), luoghiTolti = () => J("mappa_luoghi_tolti", []);
  const tutti = () => [...BASE_PROFILI, ...miei()];
  const stratiOn = () => [...document.querySelectorAll("#mappa-sheet [data-mp-strato].on")].map((c) => c.dataset.mpStrato);
  function impostaStrati(lista) { document.querySelectorAll("#mappa-sheet [data-mp-strato]").forEach((c) => { const vuole = lista.includes(c.dataset.mpStrato); if (c.classList.contains("on") !== vuole) c.click(); }); }
  const nomeAttivo = () => { const id = J("mappa_profilo", ""); const p = id && tutti().find((x) => x.id === id); return p ? p.nome : ""; };
  const PROF_CHIAVI = ["mappa_hud", "mappa_barra", "mappa_tema", "mappa_profilo"];
  function applicaProfilo(p) {
    const a = api(); if (!a) return;
    // v453: si ricorda com'era la mappa PRIMA del primo profilo, per poter tornare indietro con un tocco
    if (!J("mappa_prima_profilo", null)) { const f = {}; PROF_CHIAVI.forEach((k) => { f[k] = localStorage.getItem(k); }); W("mappa_prima_profilo", { chiavi: f, strati: stratiOn() }); }
    impostaStrati(p.strati || []);
    W("mappa_hud", p.hud); W("mappa_barra", p.barra); if (p.tema) W("mappa_tema", p.tema); W("mappa_profilo", p.id);
    setTimeout(() => { rifai(); if (window.MappaUI && window.MappaUI.aggiorna) window.MappaUI.aggiorna(); if (window.MappaGesti) window.MappaGesti.tema(); }, 120);
  }
  // torna a com'era la mappa prima dei profili (se non c'è memoria: impostazioni di fabbrica, strati di base)
  function tornaPrima() {
    const m = J("mappa_prima_profilo", null);
    if (m) { PROF_CHIAVI.forEach((k) => { if (m.chiavi[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, m.chiavi[k]); }); impostaStrati(m.strati || []); }
    else { PROF_CHIAVI.forEach((k) => localStorage.removeItem(k)); }
    localStorage.removeItem("mappa_prima_profilo");
    setTimeout(() => { rifai(); if (window.MappaUI && window.MappaUI.aggiorna) window.MappaUI.aggiorna(); if (window.MappaGesti) window.MappaGesti.tema(); }, 120);
  }
  function predefinito() { PROF_CHIAVI.forEach((k) => localStorage.removeItem(k)); localStorage.removeItem("mappa_prima_profilo"); impostaStrati(["part", "fabb", "omi", "prat", "foto"]); setTimeout(() => { rifai(); if (window.MappaUI && window.MappaUI.aggiorna) window.MappaUI.aggiorna(); if (window.MappaGesti) window.MappaGesti.tema(); }, 120); }
  function salvaProfilo(nome) {
    const strati = [...document.querySelectorAll("#mappa-sheet [data-mp-strato].on")].map((c) => c.dataset.mpStrato);
    const p = { id: "u_" + ID(), nome: String(nome).slice(0, 30), strati, hud: Object.assign({}, HUD0, J("mappa_hud", {})), barra: barra(), tema: J("mappa_tema", "auto") };
    const L = miei(); L.push(p); W("mappa_profili", L); W("mappa_profilo", p.id); return p;
  }
  async function profili() {
    const P = window.Popup; if (!P) return;
    const att = J("mappa_profilo", ""), nom = nomeAttivo();
    const voci = [...tutti().map((p) => ({ id: p.id, nome: p.nome + (att === p.id ? " ✓ (attivo)" : ""), nota: `${(p.strati || []).length} strati · barra: ${(p.barra || []).map((k) => VOCI[k] || k).join(", ")}` })),
      ...(att ? [{ id: "prima", nome: "↩️ Torna a com'era prima", nota: "ripristina strati, barra, riquadri e tipo di mappa di prima del profilo" }] : []),
      { id: "predef", nome: "🏠 Mappa predefinita", nota: "nessun profilo: barra, riquadri e tipo di mappa di fabbrica" },
      { id: "nuovo", nome: "Salva come nuovo profilo", nota: "ricorda strati, riquadri e barra di adesso" }, ...(miei().length ? [{ id: "togli", nome: "Togli un mio profilo", nota: "resta in «Tolti»" }] : [])];
    const s = await P.scelta({ titolo: nom ? "Profili di mappa · attivo: " + nom : "Profili di mappa · nessuno attivo", voci }); if (!s) return;
    if (s === "prima") { tornaPrima(); P.toast("Mappa come prima"); return; }
    if (s === "predef") { predefinito(); P.toast("Mappa predefinita"); return; }
    if (s === "nuovo") { const n = await P.testo({ titolo: "Nome del profilo", segnaposto: "es. Cantiere Marcianise", max: 30 }); if (n) { salvaProfilo(n); P.toast("Profilo salvato"); } return; }
    if (s === "togli") { const v = await P.scelta({ titolo: "Quale profilo togli?", voci: miei().map((p) => ({ id: p.id, nome: p.nome })) }); if (v) { const L = miei(), x = L.find((p) => p.id === v); if (x && await P.conferma({ titolo: "Togliere il profilo?", testo: x.nome + " finisce in «Tolti»: lo rimetti quando vuoi.", ok: "Sì, toglilo" })) { W("mappa_profili", L.filter((p) => p.id !== v)); const T = tolti(); T.push(x); W("mappa_profili_tolti", T); } } return; }
    const p = tutti().find((x) => x.id === s); if (p) {
      applicaProfilo(p);
      // v453: un profilo cambia strati, barra dei comandi, riquadri e tipo di mappa (giorno/notte): si chiede se tenerlo, con ritorno immediato
      const tieni = await P.conferma({ titolo: "Profilo «" + p.nome + "» attivo", testo: "Ha cambiato gli strati, la barra dei comandi, i riquadri in alto e il tipo di mappa (giorno/notte). Lo tieni?", ok: "Sì, tienilo", annulla: "No, torna a prima" });
      if (!tieni) { tornaPrima(); P.toast("Mappa come prima"); } else P.toast("Profilo «" + p.nome + "» attivo. Per cambiarlo: La mia mappa → Profilo");
    }
  }

  // ---------- luoghi preferiti ----------
  const luoghi = () => J("mappa_luoghi", []);
  let lay = null;
  function disegnaLuoghi() {
    const a = api(), m = a && a.map && a.map(); if (!m || !window.ol) return;
    if (!lay || !m.getLayers().getArray().includes(lay)) { lay = new ol.layer.Vector({ zIndex: 9, source: new ol.source.Vector() }); m.addLayer(lay); }
    const src = lay.getSource(); src.clear();
    luoghi().forEach((l) => { const f = new ol.Feature(new ol.geom.Point(a.G.da(l.la, l.lo))); f.setStyle(new ol.style.Style({ image: new ol.style.Circle({ radius: 9, fill: new ol.style.Fill({ color: l.colore || "#a3e635" }), stroke: new ol.style.Stroke({ color: "#0b1220", width: 3 }) }), text: new ol.style.Text({ text: l.nome, offsetY: -19, font: "13px sans-serif", fill: new ol.style.Fill({ color: "#fff" }), stroke: new ol.style.Stroke({ color: "#0b1220", width: 3 }) }) })); src.addFeature(f); });
  }
  async function salvaLuogo(la, lo) {
    const P = window.Popup, a = api(); if (!P || !a) return;
    if (la == null) { const c = a.G.centro(); la = c[0]; lo = c[1]; }
    const n = await P.testo({ titolo: "Nome del luogo", segnaposto: "es. Cantiere via Roma", max: 40 }); if (!n) return;
    const cart = (await P.testo({ titolo: "In quale cartella?", testo: "Per esempio «Cantieri» o «Da visitare». Puoi lasciarla vuota.", segnaposto: "Cartella", max: 30 })) || "";
    const L = luoghi(); L.push({ id: ID(), nome: n, cartella: cart, colore: J("mappa_acc", "#a3e635"), la: +la.toFixed(6), lo: +lo.toFixed(6) }); W("mappa_luoghi", L); disegnaLuoghi(); P.toast("Luogo salvato");
  }
  async function luoghiFoglio() {
    const P = window.Popup; if (!P) return; const L = luoghi();
    const voci = [{ id: "nuovo", nome: "Salva il centro della mappa", nota: "come nuovo luogo" }, ...L.map((l) => ({ id: l.id, nome: l.nome, nota: l.cartella || "senza cartella", gruppo: l.cartella || "" }))];
    const s = await P.scelta({ titolo: "I miei luoghi", voci }); if (!s) return;
    if (s === "nuovo") return salvaLuogo();
    const l = L.find((x) => x.id === s); if (!l) return;
    const az = await P.scelta({ titolo: l.nome, voci: [{ id: "vai", nome: "Vai qui" }, { id: "toglie", nome: "Togli dai luoghi", nota: "resta in «Tolti»" }] });
    if (az === "vai") { const a = api(); if (a && a.vola) a.vola(l.la, l.lo, 18); }
    if (az === "toglie" && await P.conferma({ titolo: "Togliere il luogo?", testo: l.nome + " finisce in «Tolti»: lo rimetti quando vuoi.", ok: "Sì, toglilo" })) { W("mappa_luoghi", L.filter((x) => x.id !== s)); const T = luoghiTolti(); T.push(l); W("mappa_luoghi_tolti", T); disegnaLuoghi(); }
  }
  // «Tolti»: profili e luoghi tolti si rimettono con un tocco
  function tolte() {
    return [...tolti().map((p) => ({ id: "mp:" + p.id, gruppo: "Profili di mappa tolti", nome: p.nome, nota: "profilo di mappa", ico: "🗺️", rimetti: () => { W("mappa_profili_tolti", tolti().filter((x) => x.id !== p.id)); const L = miei(); L.push(p); W("mappa_profili", L); } })),
      ...luoghiTolti().map((l) => ({ id: "ml:" + l.id, gruppo: "Luoghi della mappa tolti", nome: l.nome, nota: l.cartella || "luogo", ico: "📍", rimetti: () => { W("mappa_luoghi_tolti", luoghiTolti().filter((x) => x.id !== l.id)); const L = luoghi(); L.push(l); W("mappa_luoghi", L); disegnaLuoghi(); } }))];
  }
  window.MappaMia = { nomeAttivo, tornaPrima, personalizza: foglio, profili, luoghi: luoghiFoglio, salvaLuogo, disegnaLuoghi, tolte, stile, barra, VOCI, HUD0, BARRA0, applicaProfilo, tutti, ATTREZZI: [["personalizza", "La mia mappa", "barra, riquadri, colori, tasti grandi"], ["profili", "Profili di mappa", "Sopralluogo, Perizia, Catasto, Rischi e i tuoi"], ["luoghi", "I miei luoghi", "segnaposto con nome, cartella e colore"]] };
  setTimeout(() => { stile(); disegnaLuoghi(); }, 0);
})();
