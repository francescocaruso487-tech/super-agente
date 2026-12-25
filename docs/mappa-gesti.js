/* 👆 Gesti della mappa (v414): regole chiare per ogni tocco, tocco lungo a scelta, scheda a tre altezze, giorno/notte, vibrazione, guida «Come si usa».
   Regole (scelte di Francesco 18/12): un gesto = un significato; ciò che si accende si spegne davvero; niente transition su colori. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const api = () => window.MappaStrati || null;
  const vibra = (ms = 8) => { if (J("mappa_vibra", true) && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* niente */ } } };
  const LUNGO = [["menu", "Mi chiede cosa fare", "Si apre un elenco: scheda, misura, Google Maps, coordinate"], ["scheda", "Apre la scheda", "Come un tocco normale, ma senza sbagliare"], ["misura", "Parte la misura da qui", "Il primo punto è dove tieni premuto"], ["google", "Apre Google Maps", "Punto e indicazioni nell'app delle mappe"], ["copia", "Copia le coordinate", "Decimali, pronte da incollare"], ["portami", "Portami qui", "Navigazione in auto o a piedi"], ["luogo", "Salva come mio luogo", "Nome, cartella e colore"]];

  // ---------- tocco lungo sulla mappa (600 ms, fermo) ----------
  let tm = 0, p0 = null, partito = false, tLungo = 0;
  const mappaEl = () => $("#mp-map");
  document.addEventListener("pointerdown", (e) => {
    const m = mappaEl(); if (!m || !m.contains(e.target) || e.target.closest("button,input,.ol-control,.mp-info")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    partito = false; p0 = [e.clientX, e.clientY]; clearTimeout(tm);
    tm = setTimeout(() => { partito = true; tLungo = Date.now(); lungo(p0); }, 600);
  }, true);
  document.addEventListener("pointermove", (e) => { if (p0 && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 9) { clearTimeout(tm); p0 = null; } }, true);
  ["pointerup", "pointercancel"].forEach((ev) => document.addEventListener(ev, () => { clearTimeout(tm); p0 = null; }, true));
  // se il tocco lungo è partito, il «click» che segue non deve aprire la scheda
  document.addEventListener("click", (e) => { if (partito && mappaEl() && mappaEl().contains(e.target)) { partito = false; e.stopPropagation(); e.preventDefault(); } }, true);

  function puntoDa(xy) {
    const a = api(), m = a && a.map && a.map(); if (!m || !window.ol) return null;
    const r = m.getViewport().getBoundingClientRect(), c = m.getCoordinateFromPixel([xy[0] - r.left, xy[1] - r.top]); if (!c) return null;
    const [lo, la] = ol.proj.toLonLat(c); return [la, lo];
  }
  async function lungo(xy) {
    const pt = puntoDa(xy); if (!pt) return; vibra(14);
    const modo = J("mappa_lungo", "menu"); if (modo !== "menu") return esegui(modo, pt);
    if (!window.Popup) return esegui("scheda", pt);
    const sc = await window.Popup.scelta({ titolo: `Qui · ${pt[0].toFixed(5)}, ${pt[1].toFixed(5)}`, voci: [{ id: "scheda", nome: "Scheda della particella", nota: "vincoli, confinanti, capacità" }, { id: "misura", nome: "Misura da qui", nota: "il primo punto è questo" }, { id: "google", nome: "Apri in Google Maps", nota: "punto e indicazioni" }, { id: "portami", nome: "Portami qui", nota: "navigazione Google Maps o Waze" }, { id: "copia", nome: "Copia le coordinate", nota: "decimali" }, { id: "luogo", nome: "Salva come mio luogo", nota: "con nome e cartella" }, { id: "profilo", nome: "Profilo di mappa: " + (window.MappaMia && window.MappaMia.nomeAttivo() || "nessuno"), nota: "cambia profilo o torna a com'era prima" }] });
    if (sc) esegui(sc, pt);
  }
  function esegui(k, pt) {
    const a = api(); if (!a) return;
    if (k === "scheda") a.tocco(pt[0], pt[1]);
    if (k === "misura") { if (!a.misuraAttiva()) { const c = $('#mappa-sheet [data-mp="misura"]'); if (c) c.click(); } a.puntoMisura(pt[0], pt[1]); }
    if (k === "google") window.open(`https://www.google.com/maps?q=${pt[0]},${pt[1]}`, "_blank", "noopener");
    if (k === "portami" && window.MappaCatasto) window.MappaCatasto.portami(pt[0], pt[1]);
    if (k === "profilo" && window.MappaMia) window.MappaMia.profili();
    if (k === "luogo" && window.MappaMia) window.MappaMia.salvaLuogo(pt[0], pt[1]);
    if (k === "copia") { try { navigator.clipboard.writeText(`${pt[0].toFixed(6)}, ${pt[1].toFixed(6)}`); if (window.Popup) window.Popup.toast("Coordinate copiate"); } catch (e) { /* senza appunti */ } }
  }

  // ---------- scheda a tre altezze: trascina la barra su/giù ----------
  let y0 = null;
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest(".mp-info-bar"); if (b && !e.target.closest("button")) y0 = e.clientY; }, true);
  document.addEventListener("pointerup", (e) => {
    if (y0 == null) return; const d = e.clientY - y0; y0 = null; if (Math.abs(d) < 34) return;
    const el = $("#mp-info"); if (!el) return; const rid = el.classList.contains("ridotto"), alto = el.classList.contains("alto");
    if (d < 0) { if (rid) el.classList.remove("ridotto"); else el.classList.add("alto"); } else { if (alto) el.classList.remove("alto"); else el.classList.add("ridotto"); }
    vibra(6);
  }, true);

  // ---------- giorno / notte ----------
  function giorno() { const t = J("mappa_tema", "auto"); if (t === "giorno") return true; if (t === "notte") return false; const h = new Date().getHours(); return h >= 7 && h < 19; }
  function tema() { const m = $("#mappa-sheet"); if (m) m.classList.toggle("mu-giorno", giorno()); document.documentElement.classList.toggle("mu-giorno-ov", giorno() && !!m); }

  // ---------- schede: gesti e guida ----------
  let ch = null;
  function carta(titolo, html) {
    chiudi(); const o = document.createElement("div"); o.id = "mg-ov"; o.className = "mu-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", titolo);
    o.innerHTML = `<div class="mu-box"><div class="mu-top"><b>${esc(titolo)}</b><button class="mini" data-mg-x aria-label="Chiudi">✕</button></div>${html}</div>`; document.body.appendChild(o); return o;
  }
  function chiudi() { const o = $("#mg-ov"); if (!o) return false; o.remove(); return true; }
  function gesti() {
    const lg = J("mappa_lungo", "menu"), t = J("mappa_tema", "auto");
    const o = carta("Gesti e aspetto", `<div class="mu-g"><b>Tocco lungo sulla mappa</b><div class="mg-lista" role="radiogroup" aria-label="Cosa fa il tocco lungo">${LUNGO.map(([k, n, d]) => `<button class="mu-t${lg === k ? " on" : ""}" role="radio" aria-checked="${lg === k}" data-mg-l="${k}"><b>${esc(n)}</b><small>${esc(d)}</small></button>`).join("")}</div></div>
      <div class="mu-g"><b>Giorno e notte</b><div class="ass-fr-l" role="group" aria-label="Tema della mappa">${[["auto", "Automatico"], ["notte", "Notte"], ["giorno", "Giorno"]].map(([k, n]) => `<button class="chip${t === k ? " on" : ""}" data-mg-t="${k}">${n}</button>`).join("")}</div><p class="ass-nota">Automatico: chiaro dalle 7 alle 19, scuro il resto del giorno.</p></div>
      <div class="mu-g"><div class="mu-r"><span>Vibrazione leggera quando tocchi</span><button class="mu-sw${J("mappa_vibra", true) ? " on" : ""}" role="switch" aria-checked="${!!J("mappa_vibra", true)}" aria-label="Vibrazione" data-mg-v></button></div></div>
      <div class="ass-vbtn"><button class="mini" data-mg-guida>Come si usa la mappa</button> <button class="mini" data-mg-reset>Ripristina il predefinito</button></div>`);
    o.addEventListener("click", (e) => {
      const l = e.target.closest("[data-mg-l]"), t2 = e.target.closest("[data-mg-t]");
      if (l) { W("mappa_lungo", l.dataset.mgL); gesti(); } else if (t2) { W("mappa_tema", t2.dataset.mgT); tema(); gesti(); }
      else if (e.target.closest("[data-mg-v]")) { W("mappa_vibra", !J("mappa_vibra", true)); vibra(12); gesti(); }
      else if (e.target.closest("[data-mg-guida]")) guida();
      else if (e.target.closest("[data-mg-reset]")) { W("mappa_lungo", "menu"); W("mappa_tema", "auto"); W("mappa_vibra", true); tema(); gesti(); }
    });
  }
  const GUIDA = [
    ["Tocco su un tasto o un interruttore", "Accende o spegne. Spento, sparisce davvero (anche gli strumenti che aveva aperto)."],
    ["Tocco lungo su un'icona rapida", "Apre le impostazioni di quello strato (trasparenza, stella) senza accenderlo."],
    ["Tocco sulla mappa", "Scheda della particella: vincoli, confinanti, capacità del lotto."],
    ["Tocco lungo sulla mappa", "Fa quello che hai scelto in «Gesti e aspetto» (di base ti chiede cosa fare: scheda, misura, strada, coordinate, luogo e profilo di mappa)."],
    ["Due dita", "Ingrandisci e ruota la mappa. Doppio tocco: ti avvicini."],
    ["Trascina la barra della scheda", "Su: più alta. Giù: più bassa, poi ridotta."],
    ["Misura", "Tocchi i punti uno dopo l'altro; da tre punti in su hai anche area e perimetro. «Condividi la misura» la manda per messaggio."],
    ["Bussola", "Ruota la mappa nella direzione in cui guardi; «Nord in alto» la raddrizza."],
    ["Unità di misura", "Converte m², are, ettari, acri; l'unità locale la scrivi tu (tomolo)."],
    ["Coordinate", "Scrivi un punto (decimali o gradi) nella ricerca o nel foglio Coordinate."],
    ["Raggio da un punto", "Scegli 5, 10, 50 m… e si disegna il cerchio attorno al centro; «Togli il cerchio» lo cancella."],
    ["Distanza e direzione", "Dopo una misura con due o più punti, ti dà metri e gradi tra un punto e l'altro."],
    ["Percorso del sole", "Alba, tramonto, altezza e direzione del sole per ora, oggi e ai solstizi."],
    ["Nota vocale", "Detti la nota: resta legata al punto e la ritrovi tra «I miei luoghi»."],
    ["Disegna", "Scegli area, linea, rettangolo, cerchio, a mano o punto; «Modifica» sposta i vertici (si agganciano). Misura in diretta; «Manda» esporta in GeoJSON."],
    ["Particelle dell'area", "Avvicinati finché vedi le particelle, poi scarica quelle sullo schermo in GeoJSON, KML o CSV."],
    ["Coordinate da geometra", "Gauss-Boaga, UTM ETRF89/ED50 e MGRS del centro; oppure scrivi Est e Nord e vai al punto."],
    ["Dividi la particella", "Tocca una particella e premi «Dividi la particella»: due tocchi mettono la linea, oppure scrivi quanti m² staccare. Le superfici si leggono subito; lo schema va nel Faldone o si manda."],
    ["Catasto senza internet", "Salva la «Zona senza internet»: oltre al satellite restano sul telefono i confini delle particelle. Senza segnale si vedono e si toccano (non i fabbricati)."],
    ["Portami lì", "Apre Google Maps o Waze con la strada fino al centro della mappa (o al punto del tocco lungo)."],
    ["Traccia GPS", "Inizia a registrare, cammina, ferma: la traccia si salva e si manda in GPX."],
  ];
  function guida() { carta("Come si usa la mappa", `<div class="mg-gd">${GUIDA.map(([a, b]) => `<div class="mu-g"><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join("")}</div>`); }
  document.addEventListener("click", (e) => { if (e.target.closest && (e.target.closest("[data-mg-x]") || e.target.id === "mg-ov")) chiudi(); }, true);
  window.MappaGesti = { bloccato: () => Date.now() - tLungo < 1500 && tLungo > 0, gesti, guida, chiudi, tema, vibra, giorno, GUIDA, LUNGO, ATTREZZI: [["gesti", "Gesti e aspetto", "tocco lungo, giorno e notte, vibrazione"], ["guida", "Come si usa", "cosa fa ogni tocco e ogni strumento"]] };
  setTimeout(tema, 0);
})();
