/* v273 — «Altro» diventa un indice per aree: ricerca, usati di recente, 8 aree a riquadri.
   Le righe e i loro tasti restano gli stessi (si spostano soltanto): nessuna funzione cambia o sparisce. */
(() => {
  const tab = document.getElementById("tab-altro");
  if (!tab) return;
  const P = (d) => `<svg class="ic" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  // Aree: nome, tinta (0-360), icona, e le righe per attributo (come sono scritte in index.html)
  const AREE = [
    { id: "pratiche", nome: "Pratiche e clienti", h: 215, ic: P("M3.5 7.5A1.5 1.5 0 015 6h4l2 2.2h8A1.5 1.5 0 0120.5 9.7V18A1.5 1.5 0 0119 19.5H5A1.5 1.5 0 013.5 18z"),
      r: ["data-schede", "data-fatti", "data-dossier", "data-sopralluogo", "data-ricette", "data-pnote", "data-appv", "data-pronto", "data-approvazioni", "data-cestino"] },
    { id: "documenti", nome: "Documenti e Biblioteca", h: 265, ic: P("M5 4.5h4v15H5zM10.5 4.5h4v15h-4zM16 6l3.7-.9 3 13.4L19 19.4z"),
      r: ["data-biblioteca", "data-contratti", "data-wiki", "data-norme", "data-scanner", "data-tabelle", "data-confronto", "data-misura"] },
    { id: "cantiere", nome: "Cantiere e lavori", h: 28, ic: P("M3 19.5h18M5 19.5V11l7-5.5 7 5.5v8.5M9.5 19.5v-5h5v5"),
      r: ["data-cantiere", "data-registri", "data-pianifica", "data-bim-file"] },
    { id: "mappa", nome: "Mappa e territorio", h: 160, ic: P("M12 21s6.5-5.6 6.5-11A6.5 6.5 0 005.5 10C5.5 15.4 12 21 12 21zM12 12.2a2.2 2.2 0 100-4.4 2.2 2.2 0 000 4.4z"),
      r: ["data-rapporto", "data-mappe-off", "data-rete", "data-verifiche", "data-sentinelle"] },
    { id: "finanza", nome: "Finanza e calcoli", h: 140, ic: P("M5 4.5h14v15H5zM8 8h8M8.5 12h1M12 12h1M15.5 12h.5M8.5 15.5h1M12 15.5h1M15.5 15.5h.5"),
      r: ["data-ui=calcoli", "data-famiglia", "data-finprof", "data-ui=gare"] },
    { id: "automazioni", nome: "Automazioni", h: 330, ic: P("M13 3L5 13.5h6L10 21l8-10.5h-6z"),
      r: ["data-regole", "data-missioni", "data-incarichi", "data-registro"] },
    { id: "ia", nome: "Strumenti IA", h: 190, ic: P("M12 4l1.8 4.7L18.5 10.5l-4.7 1.8L12 17l-1.8-4.7L5.5 10.5l4.7-1.8zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"),
      r: ["data-gestoreia", "data-notifiche", "data-monitor", "data-diagnosi", "data-catalogo", "data-radar", "data-guarda"] },
    { id: "notizie", nome: "Notizie e fonti", h: 45, ic: P("M4 5.5h13v13H6.5A2.5 2.5 0 014 16zM17 8.5h3v8a2 2 0 01-2 2M7.5 9h6M7.5 12.5h6"),
      r: ["data-goto=link", "data-goto=fonti", "data-umore", "data-ui=oggi"] },
    { id: "impostazioni", nome: "Impostazioni e sicurezza", h: 235, ic: P("M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM19 12a7 7 0 00-.1-1.2l1.9-1.5-1.8-3.1-2.3.8a7 7 0 00-2-1.2L14.3 3h-3.6l-.4 2.8a7 7 0 00-2 1.2l-2.3-.8-1.8 3.1 1.9 1.5A7 7 0 005 12c0 .4 0 .8.1 1.2l-1.9 1.5 1.8 3.1 2.3-.8c.6.5 1.3.9 2 1.2l.4 2.8h3.6l.4-2.8c.7-.3 1.4-.7 2-1.2l2.3.8 1.8-3.1-1.9-1.5c.1-.4.1-.8.1-1.2z"),
      r: ["data-ui=tema", "data-aspetto", "#vibra", "#gare-home", "data-ui=backup", "data-backup", "data-cassaforte"] },
  ];

  const trova = (sel) => {
    const m = sel.match(/^(data-[a-z-]+)=(.+)$/);
    if (m) return tab.querySelector(`[${m[1]}="${m[2]}"]`);
    if (sel[0] === "#") { const e = tab.querySelector(sel); return e ? e.closest(".ui-riga") : null; }
    return tab.querySelector(`[${sel}]`);
  };

  // Magazzino: tutte le righe originali, in ordine, fuori dalla vista
  const righe = [...tab.querySelectorAll(".ui-riga")];
  const stash = document.createElement("div"); stash.id = "altro-stash"; stash.hidden = true;
  const ver = tab.querySelector(".ui-ver");
  const assegnate = new Set();
  const perArea = {};
  AREE.forEach((a) => { perArea[a.id] = a.r.map(trova).filter(Boolean); perArea[a.id].forEach((r) => assegnate.add(r)); });
  const orfane = righe.filter((r) => !assegnate.has(r)); // se un giorno si aggiunge una riga e si dimentica l'area
  if (orfane.length) perArea.impostazioni.push(...orfane);
  righe.forEach((r) => stash.appendChild(r));
  tab.querySelectorAll(".ui-gruppo").forEach((g) => g.remove());

  const hub = document.createElement("div"); hub.id = "altro-hub";
  const vista = document.createElement("div"); vista.id = "altro-area"; vista.hidden = true;
  tab.insertBefore(hub, ver); tab.insertBefore(vista, ver); tab.appendChild(stash);

  const titolo = (r) => (r.querySelector("b") || {}).textContent || "";
  const sotto = (r) => (r.querySelector("small") || {}).textContent || "";
  const chiave = (r) => r.getAttribute("data-ui") ? "ui=" + r.dataset.ui : r.getAttribute("data-goto") ? "goto=" + r.dataset.goto : (r.getAttributeNames().find((n) => n.startsWith("data-")) || (r.querySelector("input") || {}).id || titolo(r));
  const recenti = () => { try { return JSON.parse(localStorage.getItem("altro_rec") || "[]"); } catch { return []; } };
  const tutte = righe;
  const perChiave = (k) => tutte.find((r) => chiave(r) === k);
  // v338: ordine e visibilità scelti in Aspetto → «Personalizza tutto» (le aree nascoste restano raggiungibili con la ricerca)
  const aree = () => { let o = { ord: [], off: [] }; try { if (window.Aspetto && window.Aspetto.altro) o = window.Aspetto.altro(); } catch (e) { /* ordine predefinito */ } return AREE.filter((x) => !o.off.includes(x.id)).sort((x, y) => { const i = o.ord.indexOf(x.id), j = o.ord.indexOf(y.id); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }); };
  const areaDi = (r) => AREE.find((a) => perArea[a.id].includes(r));
  const tinta = (a) => `style="--h:${a.h}"`;

  function disegnaHub() {
    const rec = recenti().map(perChiave).filter((r) => r && !r.querySelector("input")).slice(0, 4);
    hub.innerHTML = `
      <label class="al-cerca"><svg class="ic" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg><input id="altro-q" type="search" placeholder="Cerca uno strumento…" autocomplete="off"></label>
      <div id="altro-ris"></div>
      <div id="altro-corpo">
        ${rec.length ? `<h3 class="al-tit">Usati di recente</h3><div class="al-rec">${rec.map((r) => { const a = areaDi(r) || AREE[0]; return `<button class="al-chip" ${tinta(a)} data-k="${chiave(r)}"><span class="al-ico">${r.querySelector(".ui-ic").innerHTML}</span><span>${titolo(r)}</span></button>`; }).join("")}</div>` : ""}
        <h3 class="al-tit">Aree</h3>
        <div class="al-griglia">${aree().map((a, i) => `<button class="al-tile" ${tinta(a)} data-area="${a.id}" style="--h:${a.h};--i:${i}"><span class="al-ico">${a.ic}</span><b>${a.nome}</b><small>${perArea[a.id].length} ${perArea[a.id].length === 1 ? "voce" : "voci"}</small></button>`).join("")}</div>
      </div>`;
  }

  function mostraHub() { vista.hidden = true; vista.innerHTML = ""; hub.hidden = false; stashTutto(); disegnaHub(); window.scrollTo(0, 0); }
  function stashTutto() { righe.forEach((r) => stash.appendChild(r)); }
  function apriArea(id) {
    const a = AREE.find((x) => x.id === id); if (!a) return;
    stashTutto(); hub.hidden = true; vista.hidden = false;
    vista.innerHTML = `<button class="al-indietro" data-hub><svg class="ic" viewBox="0 0 24 24"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg> Altro</button><div class="al-testa" ${tinta(a)}><span class="al-ico">${a.ic}</span><h2>${a.nome}</h2></div><div class="ui-gruppo" id="altro-g" ${tinta(a)}></div>`;
    const g = vista.querySelector("#altro-g"); perArea[id].forEach((r) => g.appendChild(r));
    vista.dataset.aid = id; window.scrollTo(0, 0);
  }

  function cerca(q) {
    const ris = document.getElementById("altro-ris"), corpo = document.getElementById("altro-corpo");
    q = q.trim().toLowerCase();
    if (!q) { ris.innerHTML = ""; corpo.hidden = false; stashTutto(); return; }
    corpo.hidden = true; stashTutto();
    const t = tutte.filter((r) => (titolo(r) + " " + sotto(r)).toLowerCase().includes(q));
    ris.innerHTML = t.length ? `<div class="ui-gruppo" id="altro-r"></div>` : `<p class="al-vuoto">Nessuno strumento con «${q.replace(/</g, "&lt;")}». Prova una parola più corta.</p>`;
    const g = document.getElementById("altro-r"); if (g) t.forEach((r) => g.appendChild(r));
  }

  tab.addEventListener("input", (e) => { if (e.target.id === "altro-q") cerca(e.target.value); });
  tab.addEventListener("click", (e) => {
    const t = e.target.closest("[data-area]"); if (t) { apriArea(t.dataset.area); return; }
    if (e.target.closest("[data-hub]")) { mostraHub(); return; }
    const c = e.target.closest(".al-chip"); if (c) { const r = perChiave(c.dataset.k); if (r) r.click(); return; }
    const r = e.target.closest(".ui-riga");
    if (r && !r.querySelector("input")) { const k = chiave(r); localStorage.setItem("altro_rec", JSON.stringify([k, ...recenti().filter((x) => x !== k)].slice(0, 8))); }
  }, true);
  // Toccare «Altro» mentre ci sei già riporta all'indice
  document.querySelector('.bottom [data-tab="altro"]')?.addEventListener("click", () => mostraHub());

  window.AltroIdx = { righe: () => righe, areaDi: (r) => { const x = areaDi(r); return x ? { id: x.id, nome: x.nome, h: x.h } : null; }, chiave, titolo, sotto, recenti, perChiave };
  window.Altro = { mostraHub, apriArea, inArea: () => !vista.hidden, aree: AREE.map((a) => ({ id: a.id, nome: a.nome, n: perArea[a.id].length })) };
  disegnaHub();
})();
