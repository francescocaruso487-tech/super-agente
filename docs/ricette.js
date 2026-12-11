/* 📒 Ricette (v237, specifica ChatGPT «ricette operative» scelta da Francesco): quando una pratica è andata bene si salva la procedura che ha funzionato
   (problema, condizioni, passaggi, verifiche, errori incontrati, limiti, versione). Le ricette compaiono tra i modelli di una NUOVA pratica
   (stessa strada dei modelli già presenti: `MODELLI_PRATICA`), e nella nota della pratica restano le condizioni da controllare prima di
   riusarla e gli errori già incontrati. Niente nomi dei clienti: il nome della pratica non viene copiato e le parole del suo titolo sono tolte dai passaggi. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const K = "ass_ricette";
  const leggi = () => { try { const v = JSON.parse(localStorage.getItem(K) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const scrivi = (L) => { try { localStorage.setItem(K, JSON.stringify(L.slice(0, 200))); } catch (e) { /* memoria piena */ } sincronizza(); };
  const S = { scelta: "", q: "", msg: "", form: null };

  // le ricette entrano tra i modelli di pratica: stessa lista, stesso tasto «Parti da un modello»
  function sincronizza() {
    const M = window.MODELLI_PRATICA; if (!Array.isArray(M)) return;
    for (let i = M.length - 1; i >= 0; i--) if (String(M[i].id).startsWith("ric:")) M.splice(i, 1);
    leggi().forEach((r) => {
      const doc = [];
      if (r.condizioni) doc.push("PRIMA DI USARE QUESTA RICETTA controlla che: " + r.condizioni);
      (r.doc || []).forEach((d) => doc.push(d));
      if (r.verifiche) doc.push("Verifiche da fare: " + r.verifiche);
      if (r.errori) doc.push("Errori già incontrati: " + r.errori);
      if (r.limiti) doc.push("Limiti: " + r.limiti);
      M.push({ id: "ric:" + r.id, ic: "📒", nome: `${r.nome} (ricetta v${r.v})`, team: r.team || [], passi: r.passi, doc, ob: r.problema || r.nome });
    });
  }
  // toglie dai testi le parole del titolo della pratica (di solito il cognome del cliente) e gli indirizzi più evidenti
  function anonimo(t, titolo) {
    let x = String(t || "");
    String(titolo || "").split(/[^A-Za-zÀ-ÿ0-9]+/).filter((w) => w.length > 3).forEach((w) => { x = x.replace(new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi"), "[cliente]"); });
    return x.replace(/\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi, "[codice fiscale]").replace(/\b(via|viale|piazza|corso|vico)\s+[A-ZÀ-Ý][\wÀ-ÿ' ]{2,30}\s*,?\s*\d{0,4}/gi, "[indirizzo]");
  }
  function salva(p, campi) {
    const L = leggi(), nome = String(campi.nome || "").trim().slice(0, 70) || "Ricetta senza nome", prec = L.find((r) => r.nome.toLowerCase() === nome.toLowerCase());
    const r = {
      id: prec ? prec.id : "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nome, fig: p.fig, team: p.team || [], v: prec ? prec.v + 1 : 1, d: Date.now(),
      problema: anonimo(campi.problema || p.obiettivo || "", p.titolo).slice(0, 300), condizioni: anonimo(campi.condizioni, p.titolo).slice(0, 300), verifiche: anonimo(campi.verifiche, p.titolo).slice(0, 300),
      errori: anonimo(campi.errori, p.titolo).slice(0, 400), limiti: anonimo(campi.limiti, p.titolo).slice(0, 300), doc: [],
      passi: p.compiti.map((c) => anonimo(c.t, p.titolo).slice(0, 200)).filter(Boolean),
    };
    if (!r.passi.length) throw new Error("la pratica non ha ancora passaggi (compiti) da salvare");
    scrivi([r, ...L.filter((x) => x !== prec)]);
    if (window.Registro) window.Registro.annota("ricetta", `Ricetta «${nome}» salvata (v${r.v})`);
    return r;
  }

  function render() {
    const o = $("#ric-ov"); if (!o) return;
    const L = leggi(), q = S.q.trim().toLowerCase(), F = q ? L.filter((r) => (r.nome + " " + r.problema + " " + r.passi.join(" ")).toLowerCase().includes(q)) : L;
    const P = window.praticheTutte ? window.praticheTutte() : [], f = S.form;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📒 Ricette</b><button class="mini" data-ric-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Quando una pratica è andata bene, salva la procedura che ha funzionato. Quando ne apri una simile, la scegli tra i modelli («Parti da un modello»): ritrovi i passaggi, le cose da controllare prima e gli errori già incontrati. I nomi dei clienti non vengono copiati.</p>
      ${f ? `<div class="bib-r"><b>Nuova ricetta da «${esc(f.titolo)}»</b>
        <input class="ass-in" data-ric-c="nome" placeholder="Nome della ricetta (es. CILA bagno)" value="${esc(f.nome)}"><input class="ass-in" data-ric-c="problema" placeholder="Problema di partenza" value="${esc(f.problema)}">
        <input class="ass-in" data-ric-c="condizioni" placeholder="Quando vale (es. edificio non vincolato, no parti strutturali)" value="${esc(f.condizioni)}"><input class="ass-in" data-ric-c="verifiche" placeholder="Verifiche da fare" value="${esc(f.verifiche)}">
        <input class="ass-in" data-ric-c="errori" placeholder="Errori incontrati" value="${esc(f.errori)}"><input class="ass-in" data-ric-c="limiti" placeholder="Limiti" value="${esc(f.limiti)}">
        <p class="ass-nota">Passaggi: i ${f.n} compiti della pratica, scritti senza il nome del cliente.</p><button class="mini ass-si" data-ric-ok>Salva la ricetta</button> <button class="mini" data-ric-no>Annulla</button></div>`
      : `<label class="ass-nota">Salva una pratica come ricetta:</label><select class="ass-in" data-ric-sel><option value="">— scegli una pratica —</option>${P.map((p) => `<option value="${esc(p.id)}">${esc(p.titolo)}${p.stato !== "aperta" ? " (chiusa)" : ""}</option>`).join("")}</select>`}
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      <input class="ass-in" type="search" data-ric-q placeholder="Cerca nelle ricette" value="${esc(S.q)}">
      ${F.map((r) => `<div class="bib-r"><b>📒 ${esc(r.nome)}</b> · v${r.v} · ${new Date(r.d).toLocaleDateString("it-IT")}<p>${esc(r.problema)}</p><small class="ass-nota">${r.passi.length} passaggi${r.condizioni ? " · vale se: " + esc(r.condizioni) : ""}${r.errori ? " · errori: " + esc(r.errori) : ""}</small>
        <p><button class="mini" data-ric-via="${esc(r.id)}">${S.scelta === r.id ? "Sicuro? Tocca ancora" : "🗑️"}</button></p></div>`).join("") || `<p class="ass-nota">${L.length ? "Nessuna ricetta trovata." : "Ancora nessuna ricetta."}</p>`}
      <p class="ass-nota">Per usarne una: Studio → nuova pratica → «Parti da un modello» (le ricette hanno l'icona 📒).</p></div>`;
  }
  function apri() { let o = $("#ric-ov"); if (!o) { o = document.createElement("div"); o.id = "ric-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Ricette"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; S.form = null; render(); }
  function chiudi() { const o = $("#ric-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-ricette]")) { apri(); return; }
    if (!b("#ric-ov")) return;
    if (b("[data-ric-x]")) { chiudi(); return; }
    if (b("[data-ric-no]")) { S.form = null; render(); return; }
    if (b("[data-ric-ok]")) {
      const p = (window.praticheTutte ? window.praticheTutte() : []).find((x) => x.id === S.form.pid);
      try { const r = salva(p, S.form); S.msg = `Ricetta «${r.nome}» salvata (versione ${r.v}).`; S.form = null; } catch (x) { S.msg = x.message || String(x); }
      render(); return;
    }
    const v = b("[data-ric-via]"); if (v) { if (S.scelta !== v.dataset.ricVia) { S.scelta = v.dataset.ricVia; render(); return; } scrivi(leggi().filter((r) => r.id !== S.scelta)); S.scelta = ""; render(); }
  });
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest("#ric-ov")) return;
    if (e.target.matches("[data-ric-sel]") && e.target.value) {
      const p = (window.praticheTutte ? window.praticheTutte() : []).find((x) => x.id === e.target.value); if (!p) return;
      S.form = { pid: p.id, titolo: p.titolo, n: (p.compiti || []).length, nome: "", problema: p.obiettivo || "", condizioni: "", verifiche: "", errori: "", limiti: "" }; render();
    }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.closest || !e.target.closest("#ric-ov")) return;
    if (e.target.matches("[data-ric-c]") && S.form) S.form[e.target.dataset.ricC] = e.target.value;
    if (e.target.matches("[data-ric-q]")) { S.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $("[data-ric-q]"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { /* campo senza selezione */ } } }
  });
  sincronizza();
  window.Ricette = { apri, chiudi, salva, leggi, sincronizza, _anonimo: anonimo };
})();
