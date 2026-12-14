/* 🔀 Motore IA a tre modalità (v371, scelta di Francesco 13/12): 🌐 Internet (chiavi API e IA gratuite con verifica web) · 📱 Locale (modelli scaricati nel telefono)
   · 🔓 Senza restrizioni (modelli senza filtri nel telefono). Un tasto in alto sceglie la modalità PER AREA (chat, Notizie, Cerca, Home, Studio, Altro), ricordata.
   Dentro ogni modalità l'app usa TUTTI i modelli attivi scegliendo per compito (regole in «IA sul telefono»). Se la modalità non è disponibile il ripiego è dichiarato.
   I lavori automatici (studio, riunioni, avvisi) restano sempre Internet con verifica sul web: questa scelta vale per ciò che chiedi tu. Modalità riservata = sempre Locale. */
(function () {
  "use strict";
  const J = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* pieno */ } };
  const MODI = [["internet", "🌐", "Internet", "chiavi API e IA gratuite, con ricerca sul web"], ["locale", "📱", "Locale", "i modelli scaricati nel telefono: niente esce, niente rete"], ["libero", "🔓", "Senza restrizioni", "modelli senza filtri nel telefono (bozze da ricontrollare)"]];
  const AREE = { home: "Home", novita: "Notizie", archivio: "Cerca", studio: "Studio e chat", altro: "Altro", chat: "Chat coi tecnici" };
  const areaCorrente = () => { const t = (document.body.dataset.tab || "home"); return t === "link" || t === "fonti" ? "altro" : t; };
  const cfg = () => J("mot_modo", { def: "internet" });
  // UNICA fonte di verità (v384): la scelta della schermata vale per quella schermata, altrimenti vale la generale; la 🔒 Modalità riservata del Studio forza «Locale» (mai Internet)
  const riservato = () => J("ass_riservato", false) === true;
  const scelta = (area) => { const c = cfg(), a = area || areaCorrente(); const m = c[a] || c.def || "internet"; return MODI.some((x) => x[0] === m) ? m : "internet"; };
  function modo(area) { const m = scelta(area); return riservato() && m === "internet" ? "locale" : m; }
  const cambiata = () => { try { document.dispatchEvent(new CustomEvent("ia-cambiata")); } catch (e) { /* ok */ } };
  function imposta(area, m) { const c = cfg(); if (area === "def") { c.def = m; Object.keys(AREE).forEach((a) => delete c[a]); } else if (m == null) delete c[area]; else c[area] = m; W("mot_modo", c); disegnaBottone(); cambiata(); }
  // per una richiesta: solo ciò che chiede lui (chat, tasti toccati); i lavori automatici restano Internet
  function perChiamata(opz) { if (!opz || (!opz.chatD && !opz.perTe && !opz.area)) return "internet"; return modo(opz.area || (opz.chatD ? (cfg().chat ? "chat" : "studio") : areaCorrente())); }
  const info = (m) => MODI.find((x) => x[0] === m) || MODI[0];
  function disegnaBottone() {
    const b = document.getElementById("btn-motore"); if (!b) return; const m = modo(), x = info(m);
    b.textContent = riservato() && m === "locale" ? "🔒" : x[1]; b.dataset.modo = m; b.dataset.ris = riservato() ? "1" : ""; b.setAttribute("aria-label", "Motore IA: " + x[2] + " (tocca per cambiare)"); b.title = "Motore IA: " + x[2];
  }
  function monta() {
    const az = document.querySelector(".top-az"); if (!az || document.getElementById("btn-motore")) { disegnaBottone(); return; }
    const b = document.createElement("button"); b.id = "btn-motore"; b.className = "icon-btn"; b.setAttribute("data-icona-fissa", "1"); az.insertBefore(b, az.firstChild); disegnaBottone();
  }
  async function apriScelta() {
    if (!window.Popup) return; const a = areaCorrente(), att = modo(a), nomeA = AREE[a] || a, c = cfg();
    const voci = MODI.map(([id, ic, nome, nota]) => ({ id, nome: ic + " " + nome, nota, attivo: att === id }))
      .concat([{ id: "_tutta", nome: "Usa questa scelta per tutta l'app", nota: "azzera le scelte per singola area" }, { id: "_regole", nome: "Regole e modelli…", nota: "(vale la scelta della schermata, altrimenti quella generale; 🔒 Riservato forza Locale) modelli attivi, criteri di scelta, chiavi" }]);
    const s = await window.Popup.scelta({ titolo: "Motore IA · " + nomeA, voci }); if (!s) return;
    if (s === "_regole") { if (window.GestoreIA) window.GestoreIA.apri(); return; }
    if (s === "_tutta") { imposta("def", att); if (window.Popup.toast) window.Popup.toast("Tutta l'app userà: " + info(att)[2]); return; }
    imposta(a, s); if (window.Popup.toast) window.Popup.toast(nomeA + ": " + info(s)[2]);
  }
  // modelli locali pronti per la modalità (per le impostazioni e per le prove)
  async function pronti(m) { try { return window.Locale ? await window.Locale.candidati(m) : []; } catch (e) { return []; } }
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#btn-motore")) { e.preventDefault(); e.stopPropagation(); apriScelta(); } }, true);
  const rid = () => disegnaBottone();
  document.addEventListener("ia-cambiata", rid);
  new MutationObserver(() => { if (!document.getElementById("btn-motore")) monta(); }).observe(document.body, { childList: true, subtree: false });
  document.addEventListener("DOMContentLoaded", monta); setTimeout(monta, 300);
  ["pointerup", "click"].forEach((t) => document.addEventListener(t, () => setTimeout(rid, 60), true));
  window.Motore = { riservato, scelta, cambiata, aggiorna: disegnaBottone, MODI, AREE, modo, imposta, perChiamata, info, areaCorrente, pronti, apriScelta, cfg };
})();
