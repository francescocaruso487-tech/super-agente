/* 🎛️ Liste di scelte (v353): una regola sola per tutte le file di chip/pulsanti che prima si scorrevano di lato.
   Poche voci (fino a 4)  → «segmenti»: una riga sola, tutte visibili, larghezza uguale.
   Media quantità (5–14)  → «a capo»: i chip vanno a capo, si vedono tutti, niente scorrimento laterale.
   Tante voci (oltre 14)  → «foglio»: un solo tasto con la scelta attuale; si apre un foglio dal basso con ricerca, recenti in alto e gruppi.
   Le soglie e la modalità si cambiano da Aspetto → Gesti e schede → «Liste di scelte» (con «Ripristina»). I chip originali restano al loro posto (nascosti nel caso «foglio»):
   il tocco sul foglio li preme davvero, quindi ogni schermata continua a funzionare come prima. */
(function () {
  const ROWS = ".al-rec,.chips,.sotto,.profbar,.ass-fig,.ass-ctabs,.hm-es,.mp-anni-l";
  const K = "scelte_cfg", KR = "scelte_rec";
  const DEF = () => ({ modo: "auto", seg: 4, wrap: 14 });
  const cfg = () => { try { return Object.assign(DEF(), JSON.parse(localStorage.getItem(K) || "{}")); } catch (e) { return DEF(); } };
  const salva = (c) => { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { /* pieno */ } };
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rec = () => { try { return JSON.parse(localStorage.getItem(KR) || "{}"); } catch (e) { return {}; } };
  const figli = (r) => Array.from(r.children).filter((c) => c.matches("button,.chip,[role=tab],a.chip") && !c.classList.contains("sc-pick"));
  const attivo = (c) => c.classList.contains("on") || c.classList.contains("active") || c.classList.contains("sel") || c.getAttribute("aria-selected") === "true" || c.getAttribute("aria-pressed") === "true";
  const testo = (c) => (c.textContent || "").replace(/\s+/g, " ").trim();
  const chiaveRiga = (r) => { const p = []; let e = r; for (let i = 0; i < 3 && e && e.nodeType === 1; i++, e = e.parentElement) p.push(e.id ? "#" + e.id : (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : e.tagName.toLowerCase())); return p.join("<"); };
  function modoDi(n) { const c = cfg(); if (c.modo === "scroll") return "scroll"; if (c.modo === "wrap") return n > c.wrap && c.modo !== "wrap" ? "foglio" : "wrap"; return n <= c.seg ? "seg" : n <= c.wrap ? "wrap" : "foglio"; }
  function tratta(r) {
    if (r.closest("#pp-box,.pp-ov,#lp-menu,#gs-ov,#qui-ov,#sm-ov,#nt-ov,#mappa-sheet")) return;
    const F = figli(r), n = F.length; r.classList.remove("sc-seg", "sc-wrap", "sc-scroll", "sc-nasc");
    let pk = r.previousElementSibling; if (pk && !pk.classList.contains("sc-pick")) pk = null;
    if (n < 2) { if (pk) pk.remove(); return; }
    let m = r.classList.contains("al-rec") ? "wrap" : modoDi(n); if (m === "seg" && F.reduce((t, c) => t + testo(c).length, 0) > 26) m = "wrap"; if (m !== "foglio") { if (pk) pk.remove(); r.classList.add("sc-" + m); return; }
    r.classList.add("sc-nasc"); const att = F.find(attivo), et = att ? testo(att) : "Scegli…";
    if (!pk) { pk = document.createElement("button"); pk.type = "button"; pk.className = "sc-pick"; r.parentNode.insertBefore(pk, r); }
    const h = `<span class="sc-v">${esc(et.slice(0, 40))}</span><small>${n} voci</small><i aria-hidden="true">▾</i>`; if (pk.innerHTML !== h) pk.innerHTML = h;
  }
  async function apriFoglio(pk) {
    const r = pk.nextElementSibling; if (!r || !window.Popup) return; const F = figli(r), k = chiaveRiga(r), R = (rec()[k] || []);
    const voci = F.map((c, i) => ({ id: String(i), nome: testo(c).replace(/\s*\d+$/, "") || "(voce)", nota: (testo(c).match(/\d+$/) || [""])[0] ? (testo(c).match(/\d+$/) || [""])[0] + " risultati" : "", attivo: attivo(c), rec: R.includes(testo(c)) }));
    const titolo = ((r.closest("section,.card,.sk-box,[data-pid]") || {}).querySelector && (r.closest("section,.card,.sk-box") || document.body).querySelector("h2,h3,b") ? "" : "") || "Scegli";
    const s = await window.Popup.elenco({ titolo, voci }); if (s == null) return; const c = F[+s]; if (!c) return;
    const all = rec(); all[k] = [testo(c)].concat(R.filter((x) => x !== testo(c))).slice(0, 3); try { localStorage.setItem(KR, JSON.stringify(all)); } catch (e) { /* pieno */ }
    c.click();
  }
  let t = null, dentro = false;
  const tutto = () => { if (dentro) return; dentro = true; try { document.querySelectorAll(ROWS).forEach(tratta); } finally { dentro = false; } };
  const pianifica = () => { tutto(); }; // subito, prima del disegno: niente lampo con i chip «staccati» prima di diventare segmenti
  new MutationObserver((ml) => { if (dentro) return; if (ml.every((m) => m.target.closest && m.target.closest(".sc-pick"))) return; pianifica(); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("click", (e) => { const pk = e.target.closest && e.target.closest(".sc-pick"); if (pk) { e.preventDefault(); apriFoglio(pk); } else if (e.target.closest && e.target.closest(ROWS)) requestAnimationFrame(pianifica); }, true);
  window.addEventListener("load", pianifica); setTimeout(tutto, 600);
  // pannello (dentro «Gesti e schede»)
  const pannello = () => { const c = cfg(); return `<div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Liste di scelte (professioni, filtri, categorie…)</b>
    <small class="ass-nota">Fino a ${c.seg} voci: segmenti. Fino a ${c.wrap}: a capo. Oltre: foglio con ricerca.</small>
    <select data-sc="modo">${[["auto", "Automatico (consigliato)"], ["wrap", "Sempre a capo / foglio se lunghissime"], ["scroll", "Come prima: scorri di lato"]].map(([v, n]) => `<option value="${v}"${c.modo === v ? " selected" : ""}>${n}</option>`).join("")}</select>
    <label class="ass-chk">Segmenti fino a <select data-sc="seg">${[2, 3, 4, 5, 6].map((n) => `<option${c.seg === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="ass-chk">A capo fino a <select data-sc="wrap">${[8, 10, 12, 14, 18, 24].map((n) => `<option${c.wrap === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>
    <button class="mini" data-sc-rip>Ripristina il predefinito</button></div>`; };
  document.addEventListener("change", (e) => { const s = e.target.closest && e.target.closest("[data-sc]"); if (!s) return; const c = cfg(); c[s.dataset.sc] = s.dataset.sc === "modo" ? s.value : +s.value; salva(c); tutto(); const o = document.getElementById("gs-ov"); if (o && window.Gesti) { window.Gesti.apri(); } });
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-sc-rip]")) { localStorage.removeItem(K); localStorage.removeItem(KR); tutto(); if (window.Gesti) window.Gesti.apri(); } });
  window.Scelte = { cfg, salva, modoDi, tratta: tutto, pannello, ripristina: () => { localStorage.removeItem(K); localStorage.removeItem(KR); tutto(); } };
})();
