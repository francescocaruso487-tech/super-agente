/* 🏠 Persona e famiglia (v284): la «segreteria di casa». Tutto sul telefono (`ass_famiglia`), nessuna IA, niente online.
   – Scadenze e documenti (carta d'identità, patente, passaporto, bollo, assicurazione, revisione, ISEE, 730…) per persona, con preavviso;
   – Spese di casa (utenze, condominio, tasse, assicurazioni) con totale all'anno e per categoria;
   – Manutenzioni (caldaia, auto, impianti) con la prossima data e ogni quanti mesi;
   – Viaggi: avvisa se un documento di una persona scade prima del rientro o a meno di 6 mesi dopo (utile per il passaporto).
   Quando una scadenza è vicina l'app lo scrive sulla bacheca degli eventi (una volta al giorno per voce). Non dà consulenza: è un promemoria. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const nid = () => "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const n = (v) => { const x = parseFloat(String(v ?? "").replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  const eu = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const oggi = () => new Date().toISOString().slice(0, 10), dIt = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString("it-IT") : "";
  const gg = (iso, ora = Date.now()) => iso ? Math.ceil((new Date(iso + "T12:00").getTime() - ora) / 864e5) : null;
  const TIPI = ["Carta d'identità", "Patente", "Passaporto", "Tessera sanitaria", "Bollo auto", "Assicurazione", "Revisione auto", "ISEE", "Dichiarazione dei redditi", "Contratto (luce, gas, internet)", "Altro"];
  const CAT = ["Utenze", "Condominio e affitto", "Tasse e tributi", "Assicurazioni", "Casa e riparazioni", "Altro"];
  const PERIODO = { m: ["Ogni mese", 12], b: ["Ogni 2 mesi", 6], t: ["Ogni 3 mesi", 4], a: ["Una volta all'anno", 1] };
  const S = { tab: "scad", msg: "", conferma: "" };
  const D = () => { const d = J("ass_famiglia", null) || {}; return { persone: d.persone || [{ id: "io", nome: "Io" }], scad: d.scad || [], spese: d.spese || [], man: d.man || [], viaggi: d.viaggi || [] }; };
  const sv = (d) => W("ass_famiglia", d);
  const mod = (fn) => { const d = D(); fn(d); sv(d); };
  // ---------- calcoli puri (provati dal test) ----------
  const stato = (v, ora = Date.now()) => { const g = gg(v.scad, ora); if (g == null) return { g: null, k: "senza", t: "senza scadenza" }; const pre = n(v.pre) || 30; return g < 0 ? { g, k: "scaduta", t: `scaduta da ${-g} ${-g === 1 ? "giorno" : "giorni"}` } : g <= pre ? { g, k: "vicina", t: g === 0 ? "scade oggi" : `scade tra ${g} ${g === 1 ? "giorno" : "giorni"}` } : { g, k: "ok", t: `scade il ${dIt(v.scad)}` }; };
  const costoAnno = (s) => Math.round(n(s.imp) * ((PERIODO[s.per] || PERIODO.a)[1]) * 100) / 100;
  const totaleSpese = (L) => { const per = {}; let tot = 0; (L || []).forEach((s) => { const c = costoAnno(s); per[s.cat] = Math.round(((per[s.cat] || 0) + c) * 100) / 100; tot += c; }); return { tot: Math.round(tot * 100) / 100, per, mese: Math.round(tot / 12 * 100) / 100 }; };
  const prossimaMan = (m) => { if (!m.ultima || !n(m.ogni)) return m.prossima || ""; const d = new Date(m.ultima + "T12:00"); d.setMonth(d.getMonth() + Math.round(n(m.ogni))); return d.toISOString().slice(0, 10); };
  // un documento d'identità/viaggio della persona deve valere fino al rientro e (passaporto) per altri 6 mesi
  function controlloViaggio(v, scad) {
    const out = []; if (!v.al) return out;
    (v.persone || []).forEach((pid) => (scad || []).filter((s) => s.pid === pid && /passaporto|carta d'identità/i.test(s.tipo) && s.scad).forEach((s) => {
      const lim = new Date(v.al + "T12:00"); if (/passaporto/i.test(s.tipo)) lim.setMonth(lim.getMonth() + 6);
      if (new Date(s.scad + "T12:00") < lim) out.push({ pid, tipo: s.tipo, scad: s.scad, perche: /passaporto/i.test(s.tipo) ? "il passaporto deve valere ancora 6 mesi dopo il rientro (molti Paesi lo chiedono)" : "scade prima del rientro" });
    }));
    return out;
  }
  const vicine = (d, ora = Date.now()) => d.scad.filter((v) => { const s = stato(v, ora); return s.k === "scaduta" || s.k === "vicina"; }).sort((a, b) => a.scad.localeCompare(b.scad));
  // ---------- interfaccia ----------
  const nomeP = (d, id) => (d.persone.find((p) => p.id === id) || {}).nome || "";
  const inp = (k, ph, v = "") => `<input class="ass-in" data-fm-f="${k}" placeholder="${ph}" value="${esc(v)}" autocomplete="off">`;
  const F = (k) => ($(`#fm-ov [data-fm-f="${k}"]`) || {}).value || "";
  function render() {
    const o = $("#fm-ov"); if (!o) return; const d = D(), tab = (k, et) => `<button class="chip${S.tab === k ? " on" : ""}" data-fm-t="${k}">${et}</button>`, vc = vicine(d);
    let corpo = `<div class="ass-fig">${d.persone.map((p) => `<span class="chip">${esc(p.nome)}${p.id !== "io" ? ` <button class="mini" data-fm-via="persone:${esc(p.id)}" aria-label="Togli ${esc(p.nome)}">✕</button>` : ""}</span>`).join("")}</div>
      <div class="bib-ed">${inp("pn", "Aggiungi una persona (es. Marta)")}<button class="mini" data-fm-pers>Aggiungi</button></div>
      <div class="hm-es">${tab("scad", "Scadenze" + (vc.length ? " (" + vc.length + ")" : ""))}${tab("spese", "Spese di casa")}${tab("man", "Manutenzioni")}${tab("viag", "Viaggi")}</div>`;
    if (S.tab === "scad") corpo += `${vc.length ? `<p class="ass-nota" data-fm-avv>In scadenza o scadute: ${vc.slice(0, 5).map((v) => esc(v.tipo + (nomeP(d, v.pid) ? " di " + nomeP(d, v.pid) : ""))).join(", ")}</p>` : ""}
      ${d.scad.slice().sort((a, b) => (a.scad || "9").localeCompare(b.scad || "9")).map((v) => { const s = stato(v); return `<div class="ass-comp"><span><b>${esc(v.tipo)}${v.nome ? " · " + esc(v.nome) : ""}</b><small class="fm-${s.k}">${esc(nomeP(d, v.pid))} · ${s.k === "scaduta" ? "⚠️ " : ""}${esc(s.t)}</small></span><span class="ass-locb"><button class="mini" data-fm-via="scad:${esc(v.id)}">${S.conferma === "scad:" + v.id ? "Sicuro?" : "🗑️"}</button></span></div>`; }).join("") || `<p class="ass-nota">Nessuna scadenza. Aggiungi la prima: carta d'identità, patente, bollo, assicurazione…</p>`}
      <div class="bib-ed"><select class="ass-in" data-fm-f="st">${TIPI.map((x) => `<option>${esc(x)}</option>`).join("")}</select><select class="ass-in" data-fm-f="sp">${d.persone.map((p) => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join("")}</select>${inp("sn", "Dettaglio (es. targa, numero)")}<input class="ass-in" type="date" data-fm-f="sd" aria-label="Scadenza">${inp("spre", "Avviso quanti giorni prima (30)")}<button class="mini on" data-fm-addscad>Aggiungi scadenza</button></div>`;
    if (S.tab === "spese") { const T = totaleSpese(d.spese); corpo += `<div class="bib-r" data-fm-tot><b>${eu(T.tot)} all'anno</b> · circa ${eu(T.mese)} al mese${Object.keys(T.per).length ? `<br><small>${Object.entries(T.per).map(([k, v]) => esc(k) + " " + eu(v)).join(" · ")}</small>` : ""}</div>
      ${d.spese.map((s) => `<div class="ass-comp"><span><b>${esc(s.voce)}</b><small>${esc(s.cat)} · ${esc((PERIODO[s.per] || PERIODO.a)[0])} · ${eu(n(s.imp))}</small></span><span class="ass-locb"><b>${eu(costoAnno(s))}/anno</b><button class="mini" data-fm-via="spese:${esc(s.id)}">${S.conferma === "spese:" + s.id ? "Sicuro?" : "🗑️"}</button></span></div>`).join("")}
      <div class="bib-ed">${inp("vv", "Spesa (es. Bolletta luce)")}${inp("vi", "Importo €")}<select class="ass-in" data-fm-f="vc">${CAT.map((x) => `<option>${esc(x)}</option>`).join("")}</select><select class="ass-in" data-fm-f="vp">${Object.entries(PERIODO).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join("")}</select><button class="mini on" data-fm-addspesa>Aggiungi spesa</button></div>`; }
    if (S.tab === "man") corpo += `${d.man.map((m) => { const p = prossimaMan(m), s = stato({ scad: p, pre: 30 }); return `<div class="ass-comp"><span><b>${esc(m.bene)} · ${esc(m.cosa)}</b><small class="fm-${s.k}">${p ? "prossima " + dIt(p) + " · " + esc(s.t) : "senza data"}${n(m.ogni) ? " · ogni " + n(m.ogni) + " mesi" : ""}</small></span><span class="ass-locb"><button class="mini" data-fm-fatta="${esc(m.id)}">Fatta oggi</button><button class="mini" data-fm-via="man:${esc(m.id)}">${S.conferma === "man:" + m.id ? "Sicuro?" : "🗑️"}</button></span></div>`; }).join("") || `<p class="ass-nota">Es. caldaia (controllo ogni 12 mesi), auto (tagliando), estintore.</p>`}
      <div class="bib-ed">${inp("mb", "Cosa (es. Caldaia)")}${inp("mc", "Intervento (es. controllo fumi)")}${inp("mo", "Ogni quanti mesi (12)")}<input class="ass-in" type="date" data-fm-f="mu" aria-label="Ultima volta">${inp("mp", "oppure prossima data: lascia vuoto")}<button class="mini on" data-fm-addman>Aggiungi</button></div>`;
    if (S.tab === "viag") corpo += `${d.viaggi.map((v) => { const C = controlloViaggio(v, d.scad); return `<div class="bib-r"><b>${esc(v.dove)}</b> <small>${dIt(v.dal)} – ${dIt(v.al)} · ${esc((v.persone || []).map((p) => nomeP(d, p)).join(", "))}</small>${C.map((c) => `<br><small class="fm-scaduta">⚠️ ${esc(nomeP(d, c.pid))}: ${esc(c.tipo)} scade il ${dIt(c.scad)}: ${esc(c.perche)}</small>`).join("")}<div class="ass-az"><button class="mini" data-fm-via="viaggi:${esc(v.id)}">${S.conferma === "viaggi:" + v.id ? "Sicuro?" : "🗑️"}</button></div></div>`; }).join("") || `<p class="ass-nota">Aggiungi un viaggio e ti dico se i documenti bastano.</p>`}
      <div class="bib-ed">${inp("gd", "Destinazione")}Dal <input class="ass-in" type="date" data-fm-f="gdal"> al <input class="ass-in" type="date" data-fm-f="gal"><div class="ass-fig">${d.persone.map((p) => `<label class="chip"><input type="checkbox" data-fm-gp="${esc(p.id)}" checked> ${esc(p.nome)}</label>`).join("")}</div><button class="mini on" data-fm-addviag>Aggiungi viaggio</button></div>`;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Persona e famiglia</b><button class="mini" data-fm-x aria-label="Chiudi">✕</button></div><p class="ass-nota">Promemoria di casa: resta sul telefono, niente IA, niente online.</p>${corpo}${S.msg ? `<p class="ass-nota" data-fm-msg>${esc(S.msg)}</p>` : ""}</div>`;
  }
  function avvisi() { const k = J("fam_av", {}), g = oggi(); let c = false; vicine(D()).forEach((v) => { if (k[v.id] === g) return; k[v.id] = g; c = true; if (window.Eventi) window.Eventi.emit("famiglia.scadenza", { testo: `${v.tipo}${v.nome ? " " + v.nome : ""}: ${stato(v).t}` }); }); if (c) W("fam_av", k); }
  function apri() { let o = $("#fm-ov"); if (!o) { o = document.createElement("div"); o.id = "fm-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Persona e famiglia"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); avvisi(); }
  function chiudi() { const o = $("#fm-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const prova = (fn) => { try { const r = fn(); S.msg = typeof r === "string" ? r : ""; } catch (e) { S.msg = "⚠️ " + (e && e.message ? e.message : e); } render(); };
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-famiglia]")) { apri(); return; }
    if (!b("#fm-ov")) return;
    if (b("[data-fm-x]")) { chiudi(); return; }
    if ((t = b("[data-fm-t]"))) { S.tab = t.dataset.fmT; S.msg = ""; render(); return; }
    if (b("[data-fm-pers]")) { prova(() => { const nm = F("pn").trim(); if (!nm) throw new Error("scrivi il nome"); mod((d) => d.persone.push({ id: nid(), nome: nm.slice(0, 30) })); return ""; }); return; }
    if (b("[data-fm-addscad]")) { prova(() => { const sd = F("sd"); if (!sd) throw new Error("scegli la data di scadenza"); mod((d) => d.scad.push({ id: nid(), tipo: F("st"), pid: F("sp") || "io", nome: F("sn").slice(0, 40), scad: sd, pre: n(F("spre")) || 30 })); avvisi(); return ""; }); return; }
    if (b("[data-fm-addspesa]")) { prova(() => { const v = F("vv").trim(), i = n(F("vi")); if (!v || i <= 0) throw new Error("scrivi la spesa e l'importo"); mod((d) => d.spese.push({ id: nid(), voce: v.slice(0, 50), imp: i, cat: F("vc"), per: F("vp") || "a" })); return ""; }); return; }
    if (b("[data-fm-addman]")) { prova(() => { const bn = F("mb").trim(); if (!bn) throw new Error("scrivi cosa"); const ogni = n(F("mo")), ult = F("mu"), pr = F("mp"); if (!ult && !/^\d{4}-\d{2}-\d{2}$/.test(pr) && !ogni) throw new Error("scrivi ogni quanti mesi, oppure la data"); mod((d) => d.man.push({ id: nid(), bene: bn.slice(0, 40), cosa: F("mc").slice(0, 60) || "controllo", ogni, ultima: ult || (ogni ? oggi() : ""), prossima: /^\d{4}-\d{2}-\d{2}$/.test(pr) ? pr : "" })); return ""; }); return; }
    if ((t = b("[data-fm-fatta]"))) { mod((d) => { const m = d.man.find((x) => x.id === t.dataset.fmFatta); if (m) { m.ultima = oggi(); } }); render(); return; }
    if (b("[data-fm-addviag]")) { prova(() => { const dv = F("gd").trim(), a = F("gdal"), r = F("gal"); if (!dv || !a || !r || r < a) throw new Error("scrivi destinazione e date (il rientro dopo la partenza)"); const P = [...document.querySelectorAll("#fm-ov [data-fm-gp]:checked")].map((x) => x.dataset.fmGp); mod((d) => d.viaggi.push({ id: nid(), dove: dv.slice(0, 50), dal: a, al: r, persone: P })); return ""; }); return; }
    if ((t = b("[data-fm-via]"))) { const k = t.dataset.fmVia; if (S.conferma !== k) { S.conferma = k; render(); return; } S.conferma = ""; const [lista, id] = k.split(":"); mod((d) => { d[lista] = d[lista].filter((x) => x.id !== id); }); render(); }
  });
  window.Famiglia = { apri, chiudi, calc: { stato, costoAnno, totaleSpese, prossimaMan, controlloViaggio, vicine }, dati: D };
})();
