// Icone a linee al posto delle emoji (v179, riqualificazione grafica).
// Icone: Lucide (ISC). Regole di stile ispirate a «unslop» di Damir Sokolovsky (@heydamir), CC BY 4.0.
// Le emoji restano solo dentro il testo dei messaggi in chat; tasti, titoli, chip ed etichette usano icone sottili tutte uguali.
(function () {
  const I = __I__;
  const E = __E__;
  const D = __D__;
  const STATO = { "circle-check": "ok", "circle-x": "bad", "triangle-alert": "warn" };
  const RE = /\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*|[\u{1F1E6}-\u{1F1FF}]{2}/gu;
  const SALTA = "script,style,textarea,select,option,title,svg,pre,code,[contenteditable],.no-ic,.leaflet-pane";
  // testo dei messaggi in chat: le emoji scritte dall'IA restano
  const CHAT = ".ass-a,.ass-u,.msg,.ass-verb";
  const CHROME = "button,.ass-chi,.ass-a-dest,.chip,summary,.ass-lbar";
  const chiave = (e) => e.replace(/️/g, "");
  const svg = (n, extra) => `<svg class="ic ie${STATO[n] ? " ie-" + STATO[n] : ""}${extra || ""}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  function html(e) {
    const k = chiave(e);
    if (E[k]) return svg(E[k]);
    if (D[k]) return `<i class="ie-dot ie-${D[k]}" aria-hidden="true"></i>`;
    return null;
  }
  // emoji senza icona: se c'è altro testo la tolgo, se è da sola la lascio
  const piccola = (e) => e.codePointAt(0) < 0x1F000;
  function nodo(t) {
    const s = t.nodeValue;
    if (!s || !RE.test(s)) return;
    RE.lastIndex = 0;
    const p = t.parentElement;
    if (!p || p.closest(SALTA)) return;
    if (p.closest(CHAT) && !p.closest(CHROME)) return;
    let out = "", ultimo = 0, cambia = false, m;
    const esc = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const resto = s.replace(RE, "").trim();
    while ((m = RE.exec(s))) {
      const h = html(m[0]);
      out += esc(s.slice(ultimo, m.index));
      if (h) { out += h; cambia = true; }
      else if (piccola(m[0]) || !resto) out += esc(m[0]);
      else { cambia = true; if (s[m.index + m[0].length] === " ") RE.lastIndex++; }
      ultimo = RE.lastIndex;
    }
    RE.lastIndex = 0;
    if (!cambia) return;
    out += esc(s.slice(ultimo));
    const tpl = document.createElement("template");
    tpl.innerHTML = out;
    t.replaceWith(tpl.content);
  }
  function albero(r) {
    if (!r) return;
    if (r.nodeType === 3) return nodo(r);
    if (r.nodeType !== 1 || (r.closest && r.closest(SALTA))) return;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), L = [];
    let n; while ((n = w.nextNode())) if (RE.test(n.nodeValue)) { RE.lastIndex = 0; L.push(n); } else RE.lastIndex = 0;
    L.forEach(nodo);
    r.querySelectorAll && r.querySelectorAll("[placeholder]").forEach((x) => { const v = x.getAttribute("placeholder"); if (RE.test(v)) { RE.lastIndex = 0; x.setAttribute("placeholder", v.replace(RE, "").replace(/^\s+/, "")); } RE.lastIndex = 0; });
    if (r.hasAttribute && r.hasAttribute("placeholder")) { const v = r.getAttribute("placeholder"); if (RE.test(v)) x2(r, v); RE.lastIndex = 0; }
  }
  function x2(r, v) { RE.lastIndex = 0; r.setAttribute("placeholder", v.replace(RE, "").replace(/^\s+/, "")); }
  function avvia() {
    albero(document.body);
    new MutationObserver((ML) => {
      for (const m of ML) {
        if (m.type === "characterData") nodo(m.target);
        else if (m.type === "attributes") { const v = m.target.getAttribute("placeholder"); if (v && RE.test(v)) x2(m.target, v); RE.lastIndex = 0; }
        else m.addedNodes.forEach(albero);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder"] });
  }
  window.ICONE = { I, E, svg, html, albero };
  if (document.body) avvia(); else document.addEventListener("DOMContentLoaded", avvia);
})();
