/* 🛰️ Radar dei repo — v428: una vetrina come un negozio di app.
   Il bot scripts/radar.py trova ogni giorno i progetti gratuiti attivi (docs/data/radar.json); Francesco li sfoglia come in uno store:
   Da scoprire · In valutazione · Inseriti · Scartati. Gli stati che tocca lui stanno sul telefono (localStorage «radar_stati»);
   quelli decisi insieme a Claude stanno in docs/registro-repo.json (voci, scartate, valutate, in_arrivo), che Claude aggiorna a ogni valutazione.
   Niente si installa da solo. Tutti i testi in italiano. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { dati: null, reg: null, audit: null, area: "", fonte: "", nuovi: false, libere: false, cons: false, classe: "", q: "", filtri: false, sez: "scoprire", msg: "" };
  const stelle = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",") + " mila" : String(n);
  const MAX_TUTTE = 40, GG = 86400000, GIORNI_VALUTAZIONE = 30, GIORNI_RIMANDATO = 90;
  const MOTIVI = ["Non serve", "Serve un server o un computer", "Licenza non adatta", "C'è già nell'app", "Rimandato"];
  const chiave = (v) => ((v.fonte && v.fonte !== "GitHub") ? String(v.fonte).toLowerCase() + ":" : "") + String(v.nome || "").toLowerCase();
  const leggi = () => { try { return JSON.parse(localStorage.getItem("radar_stati") || "{}") || {}; } catch (e) { return {}; } };
  const scrivi = (o) => { try { localStorage.setItem("radar_stati", JSON.stringify(o)); } catch (e) { /* spazio finito */ } };
  const data = (t) => new Date(t).toLocaleDateString("it-IT");
  const dmy = (s) => String(s || "").split("-").reverse().join("/");
  const regVoci = (n) => ((S.reg && S.reg[n]) || []);
  const trova = (n, v) => regVoci(n).find((e) => String(e.repo || "").toLowerCase() === String(v.nome || "").toLowerCase());
  const tinta = (nome) => { let h = 0; for (const c of String(nome)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const sigla = (nome) => String(nome || "?").split("/").pop().replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
  const avatar = (nome, grande) => `<span class="rd-av${grande ? " rd-av-g" : ""}" style="--h:${tinta(nome)}">${esc(sigla(nome))}</span>`;
  function ritorna(v, st) {
    if (!st) return "";
    const età = Date.now() - (st.d || 0);
    if (st.s === "val" && età > GIORNI_VALUTAZIONE * GG) return "Era in valutazione da più di " + GIORNI_VALUTAZIONE + " giorni senza una risposta.";
    if (st.s === "scarto" && st.m === "Rimandato" && età > GIORNI_RIMANDATO * GG) return "Lo avevi rimandato più di " + GIORNI_RIMANDATO + " giorni fa.";
    if (st.s === "scarto" && st.m === "Licenza non adatta" && v.libera && st.lic && st.lic !== v.licenza) return "Ora ha una licenza libera (" + v.licenza + ").";
    return "";
  }
  // tutto in italiano: una descrizione inglese non si mostra tale e quale (resta nel dettaglio, come «originale»)
  const inglese = (v) => !!(v.descr && window.Italiano && window.Italiano.sembraInglese(v.descr));
  const sotto = (v) => inglese(v) ? ((v.perche || []).length ? "Perché: " + v.perche.join("; ") : (v.tec ? v.tec.cosa_si_prende : "Descrizione originale in inglese: aprila per leggerla")) : (v.descr || (v._registro ? "Deciso insieme a Claude" : "Nessuna descrizione"));
  const finta = (e) => ({ nome: e.repo, url: "https://github.com/" + e.repo, stelle: 0, licenza: "?", agg: "", fonte: "GitHub", _registro: true });
  // un repo ha UN solo stato: inserito (registro) > deciso con Claude > scartato/in valutazione dal telefono > da scoprire
  function classifica() {
    const D = S.dati, V = (D && D.voci) || [], st = leggi(), r = { scoprire: [], valutazione: [], scartati: [], note: {}, motivo: {}, scritto: {} };
    const visti = new Set();
    V.forEach((v) => {
      const k = chiave(v); visti.add(k);
      if (trova("voci", v)) return;
      const sc = trova("scartate", v);
      if (sc) { r.scartati.push(v); r.motivo[k] = sc.motivo; r.scritto[k] = sc; return; }
      const va = trova("valutate", v);
      if (va) { r.valutazione.push(v); r.scritto[k] = va; return; }
      const x = st[k], nota = ritorna(v, x);
      if (!x || nota) { r.scoprire.push(v); if (nota) r.note[k] = nota; }
      else if (x.s === "val") r.valutazione.push(v);
      else if (x.s === "scarto") { r.scartati.push(v); r.motivo[k] = x.m; }
    });
    regVoci("scartate").forEach((e) => { const f = finta(e), k = chiave(f); if (!visti.has(k)) { visti.add(k); r.scartati.push(f); r.motivo[k] = e.motivo; r.scritto[k] = e; } });
    regVoci("valutate").forEach((e) => { const f = finta(e), k = chiave(f); if (!visti.has(k)) { visti.add(k); r.valutazione.push(f); r.scritto[k] = e; } });
    Object.keys(st).forEach((k) => { if (!visti.has(k) && st[k].n) { const f = { nome: st[k].n, url: st[k].u || "", stelle: 0, licenza: st[k].lic || "?", agg: "", fonte: st[k].f || "GitHub", _memoria: true }; if (st[k].s === "scarto") { r.scartati.push(f); r.motivo[k] = st[k].m; } else if (st[k].s === "val") r.valutazione.push(f); } });
    return r;
  }
  function filtra(L) {
    const D = S.dati, q = S.q.trim().toLowerCase();
    return L.filter((v) => (!S.area || (v.aree || []).includes(S.area)) && (!S.fonte || (v.fonte || "GitHub") === S.fonte) && (!S.nuovi || v.nuovo) && (!S.libere || v.libera) && (!S.cons || (D.consigliati || []).includes(v.nome)) && (!S.classe || v.classe === S.classe) && (!q || (v.nome + " " + (v.descr || "") + " " + (v.aree || []).join(" ")).toLowerCase().includes(q)));
  }
  function listaCorrente() { return S.dati ? filtra(classifica().scoprire) : []; }
  function testoTutte() {
    const L = listaCorrente().slice(0, MAX_TUTTE);
    return `Valuta questi ${L.length} repo per Super Agente (skill nuova-idea-app). Per ognuno dimmi cosa porta all'app, se c'è già, cosa conviene prendere e i rischi (licenza, dati dei clienti, solo cose gratuite); poi una rosa breve con la tua raccomandazione. Quando hai finito aggiorna docs/registro-repo.json (scartate / valutate / voci) così l'app mostra tutto da sola.\n\n` +
      L.map((v, i) => `${i + 1}. ${v.nome} — ${v.url} (${v.libera ? v.licenza : "licenza " + v.licenza + " da controllare"}${v.classe ? ", classe " + v.classe : ""}${v.voto != null ? ", utile per te " + v.voto + "/100" : ""})`).join("\n");
  }
  function aggiornamenti() {
    const lib = (S.audit && S.audit.librerie) || [], usati = (S.dati && S.dati.usati) || [];
    return regVoci("voci").map((e) => {
      const l = e.npm ? lib.find((x) => x.npm === e.npm) : null;
      if (l) { const vuln = (l.vulnerabilita || []).length, nuova = !!l.ultima && !!l.versione && l.ultima !== l.versione; return { e, da: l.versione, a: l.ultima, sicurezza: vuln > 0, salto: nuova && String(l.versione).split(".")[0] !== String(l.ultima).split(".")[0], agg: nuova || vuln > 0 || !!l.indietro }; }
      const u = usati.find((x) => String(x.nome).toLowerCase() === String(e.repo || "").toLowerCase());
      return { e, da: "", a: u ? u.versione : "", sicurezza: false, salto: false, agg: false, uscita: u };
    });
  }
  const daAggiornare = () => aggiornamenti().filter((x) => x.agg);
  function testoAggiornamenti() {
    const L = daAggiornare();
    return `Controlla e, se conviene, aggiorna questi ${L.length} componenti già nell'app Super Agente (prima una prova isolata, poi le prove automatiche; niente si perde, tutto in italiano):\n\n` + L.map((x, i) => `${i + 1}. ${x.e.nome} (${x.e.repo}): ${x.da || "versione in uso"} → ${x.a}${x.sicurezza ? " — ATTENZIONE: ha falle di sicurezza note" : ""}${x.salto ? " — salto di versione grande, da provare sul telefono" : ""}`).join("\n");
  }
  const anello = (n) => { const c = 2 * Math.PI * 21, d = Math.max(0, Math.min(100, n)) / 100 * c; return `<svg class="rd-anello" viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21" class="rd-an-f"/><circle cx="25" cy="25" r="21" class="rd-an-v" stroke-dasharray="${d.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 25 25)"/></svg><b>${n}</b>`; };
  // ——— righe e schede ———
  function riga(v, etichetta) {
    const k = chiave(v);
    return `<button class="rd-riga" data-radar-det="${esc(k)}">${avatar(v.nome)}<span class="rd-tx"><b>${v.nuovo ? "🆕 " : ""}${esc(v.nome)}</b><small>${esc(sotto(v))}</small><span class="rd-meta">${v.voto != null ? `<i class="rd-pill rd-voto">utile ${v.voto}</i>` : ""}${v.stelle ? `<i class="rd-pill">⭐ ${stelle(v.stelle)}</i>` : ""}${v.licenza && v.licenza !== "?" ? `<i class="rd-pill${v.libera ? " rd-ok" : " rd-att"}">${v.libera ? "" : "⚠️ "}${esc(v.licenza)}</i>` : ""}${etichetta ? `<i class="rd-pill rd-ev">${esc(etichetta)}</i>` : ""}</span></span></button>`;
  }
  function rigaInserita(x) {
    const e = x.e, parz = e.stato === "parziale";
    const badge = x.sicurezza ? `<i class="rd-pill rd-att">⚠️ Aggiornamento di sicurezza</i>` : x.agg ? `<i class="rd-pill rd-ev">🔄 ${esc(x.da)} → ${esc(x.a)}</i>` : x.da ? `<i class="rd-pill rd-ok">✅ ${esc(x.da)}</i>` : "";
    return `<button class="rd-riga" data-radar-ins="${esc(e.id)}">${avatar(e.nome)}<span class="rd-tx"><b>${esc(e.nome)}</b><small>${esc(e.uso || "")}</small><span class="rd-meta"><i class="rd-pill${parz ? "" : " rd-ok"}">${parz ? "Presa solo una parte" : "Inserita"}</i>${badge}<i class="rd-pill">${esc(e.da || "")}</i></span></span></button>`;
  }
  const TIPO = { codice: "Codice dentro l'app", idea: "Presa solo l'idea", dati: "Fonte di dati" };
  // ——— pagina ———
  function corpoLista() {
    const C = classifica();
    if (S.sez === "scoprire") {
      const L = filtra(C.scoprire), libero = !S.q && !S.area && !S.fonte && !S.classe && !S.nuovi && !S.libere && !S.cons;
      const top = libero ? C.scoprire.filter((v) => v.voto != null).sort((a, b) => b.voto - a.voto).slice(0, 6) : [];
      return `${top.length ? `<h4 class="rd-h">Scelti per te</h4><div class="rd-car">${top.map((v) => `<button class="rd-sch" data-radar-det="${esc(chiave(v))}">${avatar(v.nome, true)}<b>${esc(v.nome.split("/").pop())}</b><small>${esc(sotto(v))}</small><span class="rd-meta"><i class="rd-pill rd-voto">utile ${v.voto}</i></span></button>`).join("")}</div>` : ""}
        <h4 class="rd-h">${libero ? "Tutte le novità" : "Risultati"} <small>${L.length}</small></h4>${L.slice(0, 80).map((v) => riga(v, C.note[chiave(v)] ? "Tornata" : "")).join("") || `<p class="ass-nota">Niente di nuovo con questi filtri: quello che hai già visto, scartato o inserito non torna.</p>`}
        ${L.length ? `<div class="ass-vbtn"><button class="mini ass-si" data-radar-tutte>📋 Copia tutte le repo per Claude (${Math.min(L.length, MAX_TUTTE)})</button></div><p class="ass-nota">Le mette in un solo testo (al massimo ${MAX_TUTTE}) e le sposta in «In valutazione».</p>` : ""}`;
    }
    if (S.sez === "valutazione") return `<p class="ass-nota">Le repo mandate a Claude. Quando le ho valutate le trovi qui con il mio giudizio; dopo ${GIORNI_VALUTAZIONE} giorni senza risposta tornano tra quelle da scoprire.</p>${C.valutazione.map((v) => riga(v, C.scritto[chiave(v)] ? "Valutata da Claude" : "In attesa")).join("") || `<p class="ass-nota">Nessuna repo in valutazione.</p>`}`;
    if (S.sez === "inseriti") {
      const AGG = daAggiornare(), arrivo = regVoci("in_arrivo");
      return `${arrivo.length ? `<h4 class="rd-h">In arrivo <small>${arrivo.length}</small></h4>${arrivo.map((a) => `<div class="rd-riga rd-arrivo">${avatar(a.nome)}<span class="rd-tx"><b>${esc(a.nome)}</b><small>${esc(a.uso)}</small><span class="rd-meta"><i class="rd-pill rd-ev">Approvata il ${esc(dmy(a.da))}</i><i class="rd-pill">${esc(a.fonte || "")}</i></span></span></div>`).join("")}` : ""}
        <h4 class="rd-h">Nell'app <small>${regVoci("voci").length}</small></h4>${aggiornamenti().map(rigaInserita).join("") || `<p class="ass-nota">Ancora nessuna repo inserita.</p>`}
        <p class="ass-nota">${AGG.length ? "" : "✅ Tutto aggiornato" + (S.audit && S.audit.data ? " (controllo del " + data(S.audit.data) + "). " : ". ")}Questo elenco lo aggiorno io a ogni integrazione: non devi ricopiare nulla.</p>`;
    }
    return `<p class="ass-nota">Le repo scartate non tornano tra quelle da scoprire. Fanno eccezione «Rimandato» da più di ${GIORNI_RIMANDATO} giorni e la licenza diventata libera. Si rimettono anche da «＋ Aggiungi → Tolti».</p>${C.scartati.map((v) => riga(v, C.motivo[chiave(v)] || "Scartata")).join("") || `<p class="ass-nota">Nessuna repo scartata.</p>`}`;
  }
  function render() {
    const o = $("#radar-ov"); if (!o) return;
    const D = S.dati, V = (D && D.voci) || [], aree = [...new Set(V.flatMap((v) => v.aree || []))], fonti = [...new Set(V.map((v) => v.fonte || "GitHub"))];
    const C = D ? classifica() : { scoprire: [], valutazione: [], scartati: [] }, AGG = daAggiornare(), INS = regVoci("voci").length;
    const tile = (id, ic, n, nome) => `<button class="rd-tile${S.sez === id ? " on" : ""}" data-radar-sez="${id}"><span class="rd-t-ic">${ic}</span><b>${n}</b><small>${nome}</small></button>`;
    o.innerHTML = `<div class="sk-box rd"><div class="sk-top"><b>🛰️ Radar dei repo</b><button class="mini" data-radar-x aria-label="Chiudi">✕</button></div>
      ${!D ? `<p class="ass-nota">${esc(S.msg) || "Carico…"}</p>` : `<div class="rd-tiles">${tile("scoprire", "🛰️", C.scoprire.length, "Da scoprire")}${tile("valutazione", "📋", C.valutazione.length, "In valutazione")}${tile("inseriti", "✅", INS, "Inseriti")}${tile("scartati", "🗑️", C.scartati.length, "Scartati")}</div>
      ${AGG.length ? `<button class="rd-agg" data-radar-sez="inseriti"><span>🔄</span><span><b>${AGG.length} ${AGG.length === 1 ? "aggiornamento disponibile" : "aggiornamenti disponibili"}</b><small>Tocca per vedere e mandarli a Claude</small></span></button>` : ""}
      ${S.sez === "scoprire" ? `<div class="rd-cerca"><input type="search" id="rd-q" placeholder="Cerca tra le novità…" value="${esc(S.q)}" aria-label="Cerca tra le novità" autocomplete="off"><button class="chip${S.filtri ? " on" : ""}" data-radar-filtri>Filtri</button></div>
        ${S.filtri ? `<div class="rd-filtri"><div class="ass-vbtn"><button class="chip${!S.area ? " on" : ""}" data-radar-a="">Tutte le aree</button>${aree.map((a) => `<button class="chip${S.area === a ? " on" : ""}" data-radar-a="${esc(a)}">${esc(a)}</button>`).join("")}</div>
        ${fonti.length > 1 ? `<div class="ass-vbtn"><button class="chip${!S.fonte ? " on" : ""}" data-radar-f="">Ovunque</button>${fonti.map((f) => `<button class="chip${S.fonte === f ? " on" : ""}" data-radar-f="${esc(f)}">${esc(f)}</button>`).join("")}</div>` : ""}
        ${V.some((v) => v.classe) ? `<div class="ass-vbtn"><button class="chip${!S.classe ? " on" : ""}" data-radar-cl="">Tutte le classi</button>${[["A", "A integrare"], ["B", "B adattare"], ["C", "C studiare"], ["D", "D scartare"]].map(([k, n]) => `<button class="chip${S.classe === k ? " on" : ""}" data-radar-cl="${k}">${n}</button>`).join("")}</div>` : ""}
        ${(D.consigliati || []).length ? `<label class="ass-chk"><input type="checkbox" data-radar-cons${S.cons ? " checked" : ""}> ⭐ Solo i consigliati per l'app (${D.consigliati.length})</label>` : ""}
        <label class="ass-chk"><input type="checkbox" data-radar-nuovi${S.nuovi ? " checked" : ""}> Solo i nuovi dell'ultima settimana</label>
        <label class="ass-chk"><input type="checkbox" data-radar-libere${S.libere ? " checked" : ""}> Solo licenza libera (MIT, Apache, BSD…)</label></div>` : ""}` : ""}
      <div id="rd-lista">${corpoLista()}</div>
      <p class="ass-nota">Il bot cerca ogni giorno su GitHub, GitLab, Codeberg e Hugging Face${D && D.aggiornato ? ` (ultimo giro: ${data(D.aggiornato)})` : ""}. Niente si installa da solo.</p>`}</div><div id="rd-avviso" class="rd-avviso" hidden></div>`;
    if (S.msg && D) avviso(S.msg);
  }
  function rinfresca() { const l = $("#rd-lista"); if (l) l.innerHTML = corpoLista(); }
  let tAv = 0;
  function avviso(t) { const a = $("#rd-avviso"); if (!a) return; a.textContent = t; a.hidden = false; S.msg = ""; clearTimeout(tAv); tAv = setTimeout(() => { a.hidden = true; }, 3500); }
  // ——— scheda di dettaglio (finestra al centro) ———
  function trovaPerChiave(k) { const C = classifica(); return [...C.scoprire, ...C.valutazione, ...C.scartati].find((v) => chiave(v) === k); }
  function finestra() { let d = $("#radar-det-ov"); if (!d) { d = document.createElement("div"); d.id = "radar-det-ov"; d.className = "rd-det"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); document.body.appendChild(d); } return d; }
  function dettaglio(k, motivi) {
    const v = trovaPerChiave(k); if (!v) return;
    const C = classifica(), st = leggi()[k] || {}, sc = C.scritto[k], inScoprire = C.scoprire.includes(v), inVal = C.valutazione.includes(v), inScar = C.scartati.includes(v);
    const d = finestra(); d.dataset.k = k;
    const azioni = motivi
      ? `<p class="rd-dom">Perché lo scarti?</p><div class="rd-motivi">${MOTIVI.map((m, i) => `<button class="chip" data-radar-motivo="${i}">${esc(m)}</button>`).join("")}</div><button class="mini" data-radar-det-x>Annulla</button>`
      : `${inScoprire || inVal ? `<button class="mini ass-si" data-radar-copia="${esc(v.url)}">📋 ${inVal ? "Copia di nuovo per Claude" : "Copia per Claude"}</button>` : ""}${inScoprire || inVal ? ` <button class="mini" data-radar-scarta>🗑️ Scarta</button>` : ""}${(inVal || inScar) && !sc && !v._memoria ? ` <button class="mini" data-radar-rimetti>↩️ Rimetti tra da scoprire</button>` : ""}${v._memoria && !sc ? ` <button class="mini" data-radar-rimetti>↩️ Rimetti tra da scoprire</button>` : ""}${v.url ? ` <a class="mini" href="${esc(v.url)}" target="_blank" rel="noopener">Apri la pagina</a>` : ""}`;
    d.innerHTML = `<div class="rd-det-box"><button class="mini rd-det-x" data-radar-det-x aria-label="Chiudi">✕</button>
      <div class="rd-det-testa">${avatar(v.nome, true)}<span><b>${esc(v.nome)}</b><small>${esc((v.aree || []).join(", ") || (v.fonte || "GitHub"))}</small></span>${v.voto != null ? `<span class="rd-voto-g" title="Quanto è utile per te">${anello(v.voto)}</span>` : ""}</div>
      <div class="rd-meta">${v.stelle ? `<i class="rd-pill">⭐ ${stelle(v.stelle)}</i>` : ""}${v.licenza && v.licenza !== "?" ? `<i class="rd-pill${v.libera ? " rd-ok" : " rd-att"}">${v.libera ? "Licenza libera: " : "⚠️ Licenza da controllare: "}${esc(v.licenza)}</i>` : ""}${v.lingua ? `<i class="rd-pill">${esc(v.lingua)}</i>` : ""}${v.salute != null ? `<i class="rd-pill">salute ${v.salute}/100</i>` : ""}${v.classe ? `<i class="rd-pill rd-ev">Classe ${esc(v.classe)}</i>` : ""}</div>
      ${v.descr && !inglese(v) ? `<p>${esc(v.descr)}</p>` : ""}${inglese(v) ? `<details><summary>Descrizione originale (in inglese)</summary><p class="ass-nota">${esc(v.descr)}</p></details>` : ""}
      ${v.tec ? `<p class="ass-nota"><b>Cosa ci faccio:</b> ${esc(v.tec.dove)}${v.tec.peso ? " · " + esc(v.tec.peso) : ""} → ${esc(v.tec.cosa_si_prende)}</p>` : ""}${(v.perche || []).length ? `<p class="ass-nota"><b>Perché:</b> ${esc(v.perche.join("; "))}.</p>` : ""}
      ${C.note[k] ? `<p class="ass-nota">🔔 ${esc(C.note[k])}</p>` : ""}${sc ? `<p class="rd-claude"><b>${inScar ? "Scartata insieme a Claude" : "Il giudizio di Claude"}${sc.motivo ? ": " + esc(sc.motivo) : ""}</b>${sc.nota || sc.giudizio ? "<br>" + esc(sc.nota || sc.giudizio) : ""}${sc.da ? `<br><small>${esc(dmy(sc.da))}</small>` : ""}</p>` : ""}
      ${inScar && !sc ? `<p class="ass-nota">Scartata${C.motivo[k] ? ": " + esc(C.motivo[k]) : ""}${st.d ? " il " + data(st.d) : ""}.</p>` : ""}${inVal && !sc && st.d ? `<p class="ass-nota">Mandata a Claude il ${data(st.d)}: aspetta la sua valutazione.</p>` : ""}
      <div class="rd-az">${azioni}</div></div>`;
  }
  function chiudiDet() { const d = $("#radar-det-ov"); if (!d) return false; d.remove(); return true; }
  function dettaglioInserita(id) {
    const x = aggiornamenti().find((y) => y.e.id === id); if (!x) return; const e = x.e, d = finestra(); d.dataset.k = "";
    d.innerHTML = `<div class="rd-det-box"><button class="mini rd-det-x" data-radar-det-x aria-label="Chiudi">✕</button>
      <div class="rd-det-testa">${avatar(e.nome, true)}<span><b>${esc(e.nome)}</b><small>${esc(TIPO[e.tipo] || e.tipo)}</small></span></div>
      <div class="rd-meta"><i class="rd-pill${e.stato === "parziale" ? "" : " rd-ok"}">${e.stato === "parziale" ? "Presa solo una parte" : "Inserita"}</i><i class="rd-pill">${esc(e.licenza || "")}</i><i class="rd-pill">dal ${esc(e.da || "")}</i></div>
      <p>${esc(e.uso || "")}</p>${e.parte ? `<p class="ass-nota"><b>Cosa è entrato:</b> ${esc(e.parte)}</p>` : ""}
      ${x.sicurezza ? `<p class="rd-claude">⚠️ <b>Aggiornamento di sicurezza</b><br>${esc(x.da)} → ${esc(x.a)}</p>` : x.agg ? `<p class="rd-claude">🔄 <b>Aggiornamento disponibile</b><br>${esc(x.da)} → ${esc(x.a)}${x.salto ? " (salto di versione grande: lo provo con cura)" : ""}</p>` : x.da ? `<p class="ass-nota">✅ Aggiornata: versione ${esc(x.da)}</p>` : x.uscita ? `<p class="ass-nota">Ultima uscita ${esc(x.uscita.versione)} del ${esc(dmy(x.uscita.data))}: non so quale versione usiamo, te lo dico quando la controllo.</p>` : ""}
      <div class="rd-az">${x.agg ? `<button class="mini ass-si" data-radar-agg>📋 Copia aggiornamenti per Claude (${daAggiornare().length})</button>` : ""}<a class="mini" href="https://github.com/${esc(e.repo)}" target="_blank" rel="noopener">Apri la pagina</a></div></div>`;
  }
  // ——— apertura, stati, tocchi ———
  async function carica(url) { try { const r = await fetch(url, { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { return null; } }
  async function apri() {
    let o = $("#radar-ov"); if (!o) { o = document.createElement("div"); o.id = "radar-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Radar dei repo"); document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; render();
    if (!S.dati) {
      const [d, r, au] = await Promise.all([carica("data/radar.json"), carica("registro-repo.json"), carica("data/audit-librerie.json")]);
      S.dati = d; S.reg = r; S.audit = au;
      if (!d) S.msg = "Il radar non ha ancora fatto il primo giro.";
      render();
    }
  }
  function chiudi() { chiudiDet(); const o = $("#radar-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  function imposta(k, stato) {
    const st = leggi();
    if (!stato) delete st[k];
    else { const v = ((S.dati && S.dati.voci) || []).find((x) => chiave(x) === k) || {}; const m = st[k] || {}; st[k] = Object.assign({ n: v.nome || m.n, u: v.url || m.u, lic: v.licenza || m.lic, f: v.fonte || m.f }, stato, { d: Date.now() }); }
    scrivi(st);
  }
  async function copia(t, ok) { try { await navigator.clipboard.writeText(t); S.msg = ok; return true; } catch (x) { S.msg = "Non riesco a copiare da solo: " + t.slice(0, 300) + "…"; return false; } }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-radar]")) { apri(); return; }
    if (b("#radar-det-ov")) {
      const d = $("#radar-det-ov"), k = d.dataset.k;
      if (b("[data-radar-det-x]") || e.target === d) { chiudiDet(); return; }
      if (b("[data-radar-agg]")) { await copia(testoAggiornamenti(), "Copiati gli aggiornamenti: incollali nella chat con Claude."); chiudiDet(); avviso(S.msg); return; }
      const c = b("[data-radar-copia]");
      if (c) { const t = `Valuta questo repo per Super Agente (skill nuova-idea-app): ${c.dataset.radarCopia}. Quando hai finito aggiorna docs/registro-repo.json così l'app mostra l'esito da sola.`; const ok = await copia(t, "Copiato: incollalo nella chat con Claude. Ora è in «In valutazione»."); if (ok && k) imposta(k, { s: "val" }); chiudiDet(); render(); return; }
      if (b("[data-radar-scarta]")) { dettaglio(k, true); return; }
      const mo = b("[data-radar-motivo]"); if (mo) { imposta(k, { s: "scarto", m: MOTIVI[+mo.dataset.radarMotivo] }); chiudiDet(); S.msg = "Scartata (" + MOTIVI[+mo.dataset.radarMotivo] + "). La ritrovi in «Scartati»."; render(); return; }
      if (b("[data-radar-rimetti]")) { imposta(k, null); chiudiDet(); S.msg = "Rimessa tra quelle da scoprire."; render(); return; }
      return;
    }
    if (!b("#radar-ov")) return;
    if (b("[data-radar-x]")) { chiudi(); return; }
    const sz = b("[data-radar-sez]"); if (sz) { S.sez = sz.dataset.radarSez; render(); return; }
    const dt = b("[data-radar-det]"); if (dt) { dettaglio(dt.dataset.radarDet); return; }
    const ins = b("[data-radar-ins]"); if (ins) { dettaglioInserita(ins.dataset.radarIns); return; }
    if (b("[data-radar-filtri]")) { S.filtri = !S.filtri; render(); return; }
    const a = b("[data-radar-a]"); if (a) { S.area = a.dataset.radarA; render(); return; }
    const f = b("[data-radar-f]"); if (f) { S.fonte = f.dataset.radarF; render(); return; }
    const cl = b("[data-radar-cl]"); if (cl) { S.classe = cl.dataset.radarCl; render(); return; }
    if (b("[data-radar-tutte]")) {
      const L = listaCorrente().slice(0, MAX_TUTTE), t = testoTutte();
      if (await copia(t, "Copiate " + L.length + " repo: incollale nella chat con Claude. Ora sono in «In valutazione».")) L.forEach((v) => imposta(chiave(v), { s: "val" }));
      render(); return;
    }
    if (b("[data-radar-agg]")) { await copia(testoAggiornamenti(), "Copiati gli aggiornamenti: incollali nella chat con Claude."); render(); return; }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "rd-q") { S.q = e.target.value; rinfresca(); } });
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest("#radar-ov")) return;
    if (e.target.matches("[data-radar-nuovi]")) { S.nuovi = e.target.checked; render(); }
    if (e.target.matches("[data-radar-cons]")) { S.cons = e.target.checked; render(); }
    if (e.target.matches("[data-radar-libere]")) { S.libere = e.target.checked; render(); }
  });
  // «Tolti»: le repo scartate si rimettono da lì (niente si elimina davvero)
  function tolte() {
    const st = leggi();
    return Object.keys(st).filter((k) => st[k].s === "scarto").map((k) => ({ id: "radar:" + k, gruppo: "Repo scartate del Radar", nome: st[k].n || k, nota: "scartata" + (st[k].m ? ": " + st[k].m : ""), ico: "🛰️", rimetti: () => { imposta(k, null); if ($("#radar-ov")) render(); } }));
  }
  window.Radar = { apri, chiudi };
  window.RadarRepo = { tolte };
})();
