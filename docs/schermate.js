/* 🧩 Le mie schermate (v351). Costruisci schermate tue (come layout della Home) con SOLO componenti veri dell'app:
   riquadri della Home, contatori, qualunque funzione di Altro, scorciatoie alle schede, titoli e note.
   • A mano: scegli i componenti, li ordini, li togli, vedi subito l'anteprima sulla Home (pannello in basso, Salva / Annulla).
   • Con l'IA: descrivi la schermata («una schermata da cantiere con scadenze, mappa e calcoli») e l'IA sceglie tra i componenti esistenti;
     quello che inventa e non esiste viene scartato. Senza IA funziona lo stesso, con le parole chiave.
   • Salvataggio nel telefono (`sch_mie`), una attiva alla volta (`sch_att`), duplica, elimina, esporta/importa come testo «SSC1:…».
   Mai codice generato: solo elenchi di componenti già presenti, quindi nulla può rompere l'app. «Standard» riporta la Home di sempre. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* pieno */ } };
  const unici = (bl) => { const v = new Set(); return (Array.isArray(bl) ? bl : []).filter((b) => { const i = b && b.t !== "titolo" && b.t !== "testo" ? idDi(b) : ""; if (!i) return true; if (v.has(i)) return false; v.add(i); return true; }); };
  const lista = () => J("sch_mie", []).map((x) => (x && x.blocchi ? { ...x, blocchi: unici(x.blocchi) } : x)), salvaLista = (L) => W("sch_mie", L.slice(0, 12));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const KPI = { scadute: "Scadenze passate", settimana: "Scadenze della settimana", aperte: "Pratiche aperte", appr: "Da approvare", nuove: "Notizie nuove", regole: "Regole attive" };
  const TAB = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  let bozza = null, nuovoMsg = "", edit = false;

  // ---- catalogo dei componenti reali ----
  function righeAltro() {
    return Array.from(document.querySelectorAll("#tab-altro .ui-riga")).map((r) => {
      const at = Array.from(r.attributes).find((a) => /^data-/.test(a.name)); if (!at) return null;
      const nome = ((r.querySelector("b") || {}).textContent || "").trim(); if (!nome) return null;
      return { sel: `#tab-altro .ui-riga[${at.name}${at.value ? `="${at.value}"` : ""}]`, nome, ic: (r.querySelector(".ui-ic") || {}).innerHTML || "" };
    }).filter(Boolean);
  }
  function catalogo() {
    const C = [], N = (window.HOME && window.HOME.NOMI) || {};
    Object.keys(N).filter((k) => k !== "comando").forEach((k) => C.push({ id: "riq:" + k, t: "riq", k, nome: String(N[k]).replace(/^[^\wÀ-ÿ]+/u, "").trim(), gruppo: "Riquadri della Home" }));
    C.push({ id: "riq:comando", t: "riq", k: "comando", nome: "Centro di comando", gruppo: "Riquadri della Home" });
    Object.entries(KPI).forEach(([k, n]) => C.push({ id: "kpi:" + k, t: "kpi", k, nome: n, gruppo: "Contatori" }));
    Object.entries(TAB).forEach(([k, n]) => C.push({ id: "tab:" + k, t: "tab", k, nome: "Vai a " + n, gruppo: "Schede" }));
    righeAltro().forEach((r) => C.push({ id: "az:" + r.sel, t: "az", sel: r.sel, nome: r.nome, ic: r.ic, gruppo: "Funzioni" }));
    return C;
  }
  const poi = (id) => catalogo().find((c) => c.id === id);
  const blocco = (c) => c.t === "riq" ? { t: "riq", k: c.k } : c.t === "kpi" ? { t: "kpi", k: c.k } : c.t === "tab" ? { t: "tab", k: c.k } : { t: "az", sel: c.sel, nome: c.nome };
  const idDi = (b) => b.t === "riq" ? "riq:" + b.k : b.t === "kpi" ? "kpi:" + b.k : b.t === "tab" ? "tab:" + b.k : b.t === "az" ? "az:" + b.sel : "";
  // pulisce un elenco di blocchi (da IA, importazione o parole): tiene solo ciò che esiste davvero
  function valida(bl) {
    const cat = catalogo(), ids = new Set(cat.map((c) => c.id)), out = [];
    (Array.isArray(bl) ? bl : []).slice(0, 30).forEach((b) => {
      if (!b || typeof b !== "object") return;
      if (b.t === "testo" || b.t === "titolo") { const tx = String(b.txt || "").slice(0, b.t === "testo" ? 400 : 60).trim(); if (tx) out.push({ t: b.t, txt: tx }); return; }
      const id = b.id || idDi(b); if (ids.has(id) && !out.some((o) => idDi(o) === id)) { const c = cat.find((x) => x.id === id); out.push(blocco(c)); }
    });
    return out;
  }
  // ---- attiva e disegno ----
  const attivaId = () => localStorage.getItem("sch_att") || "";
  function attiva() { if (bozza) return bozza; const id = attivaId(); return id ? lista().find((s) => s.id === id) || null : null; }
  function kpiValore(k, S) {
    if (k === "scadute") return S ? S.scadute.length : 0; if (k === "settimana") return S ? S.settimana.length : 0; if (k === "aperte") return S ? S.aperte : 0;
    if (k === "appr") return window.Approvazioni ? window.Approvazioni.conta() : 0;
    if (k === "regole") return (J("ass_regole", []) || []).filter((r) => r.attiva).length;
    if (k === "nuove") { try { return window.Gesti ? window.Gesti.conta().archivio : 0; } catch (e) { return 0; } }
    return 0;
  }
  function htmlBlocco(b, S, i) {
    const dati = `data-sm-b="${i}"`;
    if (b.t === "riq") return window.HOME && HOME.riquadro ? HOME.riquadro(b.k, S) : "";
    if (b.t === "kpi") { const n = kpiValore(b.k, S); return `<button class="cmd-k sm-kpi ${n && b.k === "scadute" ? "rosso" : ""}" ${dati} data-hm-tab="${b.k === "nuove" ? "archivio" : b.k === "appr" ? "altro" : "studio"}"><b>${n}</b><span>${esc(KPI[b.k] || b.k)}</span></button>`; }
    if (b.t === "tab") return `<button class="hm-sc sm-az" ${dati} data-sm-tab="${esc(b.k)}"><span>➜</span>${esc(TAB[b.k] || b.k)}</button>`;
    if (b.t === "az") { const c = poi("az:" + b.sel); return `<button class="hm-sc sm-az" ${dati} data-sm-az="${esc(b.sel)}"><span class="sm-ic">${(c && c.ic) || "➜"}</span>${esc(b.nome || (c && c.nome) || "Funzione")}</button>`; }
    if (b.t === "titolo") return `<h3 class="sm-t" ${dati}>${esc(b.txt)}</h3>`;
    if (b.t === "testo") return `<section class="hm-w sm-nota" ${dati}><div class="hm-c"><p>${esc(b.txt).replace(/\n/g, "<br>")}</p></div></section>`;
    return "";
  }
  function html(sm, S) {
    const bl = sm.blocchi || [], out = []; let griglia = [];
    const chiudiG = () => { if (griglia.length) { out.push(`<div class="hm-griglia sm-griglia">${griglia.join("")}</div>`); griglia = []; } };
    bl.forEach((b, i) => { const h = htmlBlocco(b, S, i); if (b.t === "az" || b.t === "tab" || b.t === "kpi") griglia.push(h); else { chiudiG(); out.push(h); } });
    chiudiG();
    return `<h2 class="sm-nome">${esc(sm.nome || "La mia schermata")}</h2>${out.join("") || `<p class="ass-nota">Schermata vuota: aggiungi componenti.</p>`}<p class="hm-piede"><button class="mini" data-sm-mod>Modifica questa schermata</button> <button class="mini" data-sm-std>Torna alla Home standard</button></p>`;
  }
  const ridisegna = () => { if (window.aggiornaHome) window.aggiornaHome(); };
  // ---- parole chiave (senza IA) ----
  function daParole(txt) {
    const t = norm(txt), cat = catalogo(), trov = [];
    cat.forEach((c) => {
      const toks = norm(c.nome).split(" ").filter((w) => w.length > 3 && !["della", "delle", "dello", "vai", "tuo", "tuoi", "nella", "sulla"].includes(w));
      const pos = toks.map((w) => t.indexOf(w.slice(0, Math.max(4, w.length - 2)))).filter((p) => p >= 0);
      if (pos.length) trov.push({ c, p: Math.min(...pos), n: pos.length });
    });
    trov.sort((a, b) => a.p - b.p); const u = []; trov.forEach((x) => { if (!u.includes(x.c)) u.push(x.c); });
    return u.slice(0, 10).map(blocco);
  }
  const SIS = () => "Sei un assistente che compone schermate. Scegli SOLO tra i componenti elencati (usa l'id esatto). Rispondi SOLO con JSON: {\"nome\":\"...\",\"blocchi\":[{\"id\":\"riq:scadenze\"},{\"t\":\"titolo\",\"txt\":\"...\"},{\"t\":\"testo\",\"txt\":\"...\"}]}. Massimo 12 blocchi, ordine di importanza. Niente nomi di persone. Componenti disponibili:\n" + catalogo().map((c) => c.id + " = " + c.nome).join("\n");
  async function daIA(desc) {
    let nome = "", bl = [], via = "parole";
    if (window.DossierApi && DossierApi.haIA() && !DossierApi.riservato()) {
      try { const r = await DossierApi.rispondi("Schermata richiesta: " + String(desc).slice(0, 300), { senzaStoria: true, sistema: SIS(), web: false }); const m = String(r.testo || "").match(/\{[\s\S]*\}/); if (m) { const o = JSON.parse(m[0]); bl = valida(o.blocchi); nome = String(o.nome || "").slice(0, 30); via = "IA"; } } catch (e) { bl = []; }
    }
    if (!bl.length) { bl = daParole(desc); via = "parole"; }
    return { nome: nome || String(desc).slice(0, 24).trim() || "Nuova schermata", blocchi: bl, via };
  }
  // ---- pannello (in basso: la Home resta visibile sopra come anteprima) ----
  const nuovoId = () => "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function apri(sm) {
    edit = true; bozza = sm ? JSON.parse(JSON.stringify(sm)) : { id: nuovoId(), nome: "La mia schermata", blocchi: [] };
    let o = $("#sm-ov"); if (!o) { o = document.createElement("div"); o.id = "sm-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Le mie schermate"); document.body.appendChild(o); }
    document.body.classList.add("sm-on"); if (window.vaiTab) window.vaiTab("home"); ridisegna(); render();
  }
  function chiudi(salvando) {
    const o = $("#sm-ov"); if (o) o.remove(); document.body.classList.remove("sm-on");
    if (salvando && bozza) { const L = lista(), i = L.findIndex((s) => s.id === bozza.id); if (i >= 0) L[i] = bozza; else L.push(bozza); salvaLista(L); localStorage.setItem("sch_att", bozza.id); }
    bozza = null; edit = false; nuovoMsg = ""; ridisegna();
  }
  function render() {
    const o = $("#sm-ov"); if (!o || !bozza) return; const L = lista(), gia = new Set(bozza.blocchi.map(idDi)), cat = catalogo().filter((c) => !gia.has(c.id)); // già aggiunti: spariscono dalle scelte (tornano se li togli)
    const gruppi = [...new Set(cat.map((c) => c.gruppo))];
    o.innerHTML = `<div class="sm-testa"><b>Schermata mia</b><small>Sopra vedi l'anteprima dal vivo</small></div>
      <div class="sm-riga"><input id="sm-nome" value="${esc(bozza.nome)}" maxlength="30" placeholder="Nome della schermata"></div>
      <div class="sm-riga"><input id="sm-desc" placeholder="Descrivi la schermata: «cantiere con scadenze, mappa e calcoli»" maxlength="200"><button class="lp-c" data-sm-ia>Crea con l'IA</button></div>${nuovoMsg ? `<small class="lp-n">${esc(nuovoMsg)}</small>` : ""}
      <div class="sm-bl">${bozza.blocchi.map((b, i) => `<div class="sm-b"><span>${esc(b.t === "titolo" || b.t === "testo" ? (b.t === "titolo" ? "Titolo: " : "Nota: ") + b.txt.slice(0, 30) : b.nome || (poi(idDi(b)) || {}).nome || b.k || "")}</span><button class="lp-c" data-sm-su="${i}" aria-label="Su">↑</button><button class="lp-c" data-sm-giu="${i}" aria-label="Giù">↓</button><button class="lp-c" data-sm-del="${i}" aria-label="Togli">✕</button></div>`).join("") || `<small class="lp-n">Nessun componente: aggiungine o descrivi la schermata.</small>`}</div>
      <details><summary>Aggiungi un componente</summary>${gruppi.map((g) => `<small class="lp-n">${esc(g)}</small><div class="sm-agg">${cat.filter((c) => c.gruppo === g).map((c) => `<button class="lp-c" data-sm-add="${esc(c.id)}">${esc(c.nome)}</button>`).join("")}</div>`).join("")}
        <small class="lp-n">Testo</small><div class="sm-riga"><input id="sm-tx" placeholder="Un titolo o una nota" maxlength="200"><button class="lp-c" data-sm-addt="titolo">Titolo</button><button class="lp-c" data-sm-addt="testo">Nota</button></div></details>
      <details><summary>Le mie schermate (${L.length}) · importa / esporta</summary>${L.map((s) => `<div class="sm-b"><span>${esc(s.nome)}${attivaId() === s.id ? " ●" : ""}</span><button class="lp-c" data-sm-usa="${s.id}">Usa</button><button class="lp-c" data-sm-ed="${s.id}">Modifica</button><button class="lp-c" data-sm-dup="${s.id}">Duplica</button><button class="lp-c" data-sm-exp="${s.id}">Esporta</button><button class="lp-c" data-sm-canc="${s.id}">Elimina</button></div>`).join("")}
        <div class="sm-riga"><input id="sm-imp" placeholder="Incolla qui un codice SSC1:…"><button class="lp-c" data-sm-imp>Importa</button></div></details>
      <div class="qui-az"><button class="lp-c" data-sm-ann>Annulla</button><button class="lp-c on" data-sm-ok>Salva e usa</button></div>`;
  }
  const leggiNome = () => { const n = $("#sm-nome"); if (n && bozza) bozza.nome = n.value.trim().slice(0, 30) || bozza.nome; };
  const esporta = (s) => "SSC1:" + btoa(unescape(encodeURIComponent(JSON.stringify({ nome: s.nome, blocchi: s.blocchi }))));
  function importa(txt) {
    const m = String(txt || "").trim().match(/^SSC1:([A-Za-z0-9+/=]+)$/); if (!m) throw new Error("non è un codice di schermata");
    const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); const bl = valida(o.blocchi); if (!bl.length) throw new Error("nessun componente riconosciuto");
    return { id: nuovoId(), nome: String(o.nome || "Importata").slice(0, 30), blocchi: bl };
  }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    // fuori dal pannello: uso della schermata
    if (b("[data-sm-az]")) { const t = document.querySelector(b("[data-sm-az]").dataset.smAz); if (t) t.click(); return; }
    if (b("[data-sm-tab]")) { if (window.vaiTab) window.vaiTab(b("[data-sm-tab]").dataset.smTab); return; }
    if (b("[data-sm-std]")) { localStorage.removeItem("sch_att"); ridisegna(); return; }
    if (b("[data-sm-mod]")) { const s = attiva(); if (s) apri(s); return; }
    if (b("[data-sm-usa]") && !b("#sm-ov")) { localStorage.setItem("sch_att", b("[data-sm-usa]").dataset.smUsa); ridisegna(); return; }
    if (b("[data-sm-apri]")) { apri(null); return; }
    if (!b("#sm-ov")) return;
    leggiNome(); const d = (s) => (b(s) || {}).dataset;
    if (b("[data-sm-ok]")) { chiudi(true); return; }
    if (b("[data-sm-ann]")) { chiudi(false); return; }
    if (b("[data-sm-su]")) { const i = +d("[data-sm-su]").smSu; if (i > 0) [bozza.blocchi[i - 1], bozza.blocchi[i]] = [bozza.blocchi[i], bozza.blocchi[i - 1]]; }
    else if (b("[data-sm-giu]")) { const i = +d("[data-sm-giu]").smGiu; if (i < bozza.blocchi.length - 1) [bozza.blocchi[i + 1], bozza.blocchi[i]] = [bozza.blocchi[i], bozza.blocchi[i + 1]]; }
    else if (b("[data-sm-del]")) bozza.blocchi.splice(+d("[data-sm-del]").smDel, 1);
    else if (b("[data-sm-add]")) { const c = poi(d("[data-sm-add]").smAdd); if (c && bozza.blocchi.length < 30 && !bozza.blocchi.some((x) => idDi(x) === c.id)) bozza.blocchi.push(blocco(c)); }
    else if (b("[data-sm-addt]")) { const v = ($("#sm-tx") || {}).value || ""; if (v.trim()) bozza.blocchi.push({ t: d("[data-sm-addt]").smAddt, txt: v.trim().slice(0, 400) }); }
    else if (b("[data-sm-ia]")) { const v = ($("#sm-desc") || {}).value || ""; if (!v.trim()) return; nuovoMsg = "Preparo la schermata…"; render(); const r = await daIA(v); if (r.blocchi.length) { bozza.blocchi = r.blocchi; if (!bozza.nome || bozza.nome === "La mia schermata") bozza.nome = r.nome; nuovoMsg = `Fatto (${r.via === "IA" ? "con l'IA" : "dalle parole"}): guarda l'anteprima, poi cambia o salva.`; } else nuovoMsg = "Non ho trovato componenti: prova con parole come «scadenze», «mappa», «calcoli», «notizie»."; }
    else if (b("[data-sm-usa]")) { localStorage.setItem("sch_att", d("[data-sm-usa]").smUsa); chiudi(false); return; }
    else if (b("[data-sm-ed]")) { const s = lista().find((x) => x.id === d("[data-sm-ed]").smEd); if (s) bozza = JSON.parse(JSON.stringify(s)); }
    else if (b("[data-sm-dup]")) { const L = lista(), s = L.find((x) => x.id === d("[data-sm-dup]").smDup); if (s) { L.push(Object.assign(JSON.parse(JSON.stringify(s)), { id: nuovoId(), nome: (s.nome + " bis").slice(0, 30) })); salvaLista(L); } }
    else if (b("[data-sm-exp]")) { const s = lista().find((x) => x.id === d("[data-sm-exp]").smExp); if (s) { const t = esporta(s); try { await navigator.clipboard.writeText(t); nuovoMsg = "Codice copiato: incollalo dove vuoi."; } catch (x) { nuovoMsg = t; } } }
    else if (b("[data-sm-canc]")) { const id = d("[data-sm-canc]").smCanc; if (window.Popup && !window._smOk) { const nm = (lista().find((x) => x.id === id) || {}).nome || "questa schermata"; window.Popup.conferma({ pericolo: true, titolo: "Eliminare la schermata?", testo: "«" + nm + "» va in «Tolti»: si può rimettere.", ok: "Elimina" }).then((ok) => { if (ok) { window._smOk = true; const bt = document.querySelector("[data-sm-canc=\"" + id + "\"]"); bt && bt.click(); window._smOk = false; } }); return; } const gone = lista().find((x) => x.id === id); if (gone) W("sch_cestino", [gone, ...J("sch_cestino", []).filter((x) => x.id !== id)].slice(0, 12)); salvaLista(lista().filter((x) => x.id !== id)); if (attivaId() === id) localStorage.removeItem("sch_att"); }
    else if (b("[data-sm-imp]")) { try { const s = importa(($("#sm-imp") || {}).value); const L = lista(); L.push(s); salvaLista(L); nuovoMsg = "Importata: «" + s.nome + "»."; } catch (x) { nuovoMsg = "Importazione non riuscita: " + x.message; } }
    else return;
    ridisegna(); render();
  });
  document.addEventListener("input", (e) => { if (e.target.id === "sm-nome" && bozza) { bozza.nome = e.target.value.slice(0, 30); ridisegna(); } });
  window.Schermate = { cestino: () => J("sch_cestino", []), rimetti: (id) => { const c = J("sch_cestino", []), x = c.find((y) => y.id === id); if (!x) return; W("sch_cestino", c.filter((y) => y.id !== id)); const L = lista(); if (!L.some((y) => y.id === x.id)) L.push(x); salvaLista(L); ridisegna(); }, attiva, html, apri, chiudi, catalogo, valida, daParole, daIA, importa, esporta, lista, usa: (id) => { if (id) localStorage.setItem("sch_att", id); else localStorage.removeItem("sch_att"); ridisegna(); } };
})();
