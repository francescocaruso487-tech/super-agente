/* 🛰️ Radar dei repo (v230): i progetti open source attivi trovati ogni lunedì dal bot scripts/radar.py (docs/data/radar.json).
   v427: funziona come uno store (Da scoprire · In valutazione · Inseriti · Scartati, registro in docs/registro-repo.json).
   Francesco li sfoglia per area; quelli che gli piacciono li manda a Claude da valutare («Copia per Claude»). Niente si installa da solo. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { dati: null, reg: null, audit: null, area: "", fonte: "", nuovi: false, libere: false, cons: false, classe: "", msg: "", sez: "scoprire", scartando: "" };
  const stelle = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",") + " mila" : String(n);
  const MAX_TUTTE = 40;
  const GG = 86400000, GIORNI_VALUTAZIONE = 30, GIORNI_RIMANDATO = 90;
  const MOTIVI = ["Non serve", "Serve un server o un computer", "Licenza non adatta", "C'è già nell'app", "Rimandato"];
  // v427 «Radar come uno store»: ogni repo ha UNA chiave e UNO stato alla volta
  const chiave = (v) => ((v.fonte && v.fonte !== "GitHub") ? String(v.fonte).toLowerCase() + ":" : "") + String(v.nome || "").toLowerCase();
  const leggi = () => { try { return JSON.parse(localStorage.getItem("radar_stati") || "{}") || {}; } catch (e) { return {}; } };
  const scrivi = (o) => { try { localStorage.setItem("radar_stati", JSON.stringify(o)); } catch (e) { /* spazio finito */ } };
  const data = (t) => new Date(t).toLocaleDateString("it-IT");
  function inseritaDa(v) { const k = String(v.nome || "").toLowerCase(); return ((S.reg && S.reg.voci) || []).find((e) => String(e.repo || "").toLowerCase() === k); }
  // un repo torna tra «Da scoprire» solo se: in valutazione da troppo, rimandato da 90 giorni, o scartato per licenza ma ora libera
  function ritorna(v, st) {
    if (!st) return "";
    const età = Date.now() - (st.d || 0);
    if (st.s === "val" && età > GIORNI_VALUTAZIONE * GG) return "Era in valutazione da più di " + GIORNI_VALUTAZIONE + " giorni senza una risposta.";
    if (st.s === "scarto" && st.m === "Rimandato" && età > GIORNI_RIMANDATO * GG) return "Lo avevi rimandato più di " + GIORNI_RIMANDATO + " giorni fa.";
    if (st.s === "scarto" && st.m === "Licenza non adatta" && v.libera && st.lic && st.lic !== v.licenza) return "Ora ha una licenza libera (" + v.licenza + ").";
    return "";
  }
  function classifica() {
    const D = S.dati, V = (D && D.voci) || [], st = leggi(), r = { scoprire: [], valutazione: [], scartati: [], note: {} };
    V.forEach((v) => {
      if (inseritaDa(v)) return;
      const k = chiave(v), x = st[k], nota = ritorna(v, x);
      if (!x || nota) { r.scoprire.push(v); if (nota) r.note[k] = nota; }
      else if (x.s === "val") r.valutazione.push(v);
      else if (x.s === "scarto") r.scartati.push(v);
    });
    // scartati o in valutazione che il bot non rivede più: restano visibili dalla memoria locale
    Object.keys(st).forEach((k) => { if (!V.some((v) => chiave(v) === k) && st[k].n) { const f = { nome: st[k].n, url: st[k].u || "", stelle: 0, licenza: st[k].lic || "?", agg: "", fonte: st[k].f || "GitHub", _solomemoria: true }; if (st[k].s === "scarto") r.scartati.push(f); else if (st[k].s === "val") r.valutazione.push(f); } });
    return r;
  }
  function filtra(L) {
    const D = S.dati;
    return L.filter((v) => (!S.area || (v.aree || []).includes(S.area)) && (!S.fonte || (v.fonte || "GitHub") === S.fonte) && (!S.nuovi || v.nuovo) && (!S.libere || v.libera) && (!S.cons || (D.consigliati || []).includes(v.nome)) && (!S.classe || v.classe === S.classe));
  }
  // v426: le repo che si vedono con i filtri scelti (stessa lista della pagina)
  function listaCorrente() { return S.dati ? filtra(classifica().scoprire) : []; }
  function testoTutte() {
    const L = listaCorrente().slice(0, MAX_TUTTE);
    return `Valuta questi ${L.length} repo per Super Agente (skill nuova-idea-app). Per ognuno dimmi cosa porta all'app, se c'è già, cosa conviene prendere e i rischi (licenza, dati dei clienti, solo cose gratuite); poi una rosa breve con la tua raccomandazione.\n\n` +
      L.map((v, i) => `${i + 1}. ${v.nome} — ${v.url} (${v.libera ? v.licenza : "licenza " + v.licenza + " da controllare"}${v.classe ? ", classe " + v.classe : ""}${v.voto != null ? ", utile per te " + v.voto + "/100" : ""})`).join("\n");
  }
  // aggiornamenti: registro (campo npm) + audit settimanale delle librerie; niente si aggiorna da solo
  function aggiornamenti() {
    const lib = (S.audit && S.audit.librerie) || [], usati = (S.dati && S.dati.usati) || [];
    return ((S.reg && S.reg.voci) || []).map((e) => {
      const l = e.npm ? lib.find((x) => x.npm === e.npm) : null;
      if (l) { const vuln = (l.vulnerabilita || []).length; const nuova = !!l.ultima && !!l.versione && l.ultima !== l.versione; return { e, da: l.versione, a: l.ultima, sicurezza: vuln > 0, salto: nuova && String(l.versione).split(".")[0] !== String(l.ultima).split(".")[0], agg: nuova || vuln > 0 || !!l.indietro }; }
      const u = usati.find((x) => String(x.nome).toLowerCase() === String(e.repo || "").toLowerCase());
      return { e, da: "", a: u ? u.versione : "", sicurezza: false, salto: false, agg: false, uscita: u };
    });
  }
  const daAggiornare = () => aggiornamenti().filter((x) => x.agg);
  function testoAggiornamenti() {
    const L = daAggiornare();
    return `Controlla e, se conviene, aggiorna questi ${L.length} componenti già nell'app Super Agente (prima una prova isolata, poi le prove automatiche; niente si perde, tutto in italiano):\n\n` + L.map((x, i) => `${i + 1}. ${x.e.nome} (${x.e.repo}): ${x.da || "versione in uso"} → ${x.a}${x.sicurezza ? " — ATTENZIONE: ha falle di sicurezza note" : ""}${x.salto ? " — salto di versione grande, da provare sul telefono" : ""}`).join("\n");
  }
  function schedaVoce(v, sez, nota) {
    const k = chiave(v), st = leggi()[k] || {};
    const azioni = sez === "scoprire"
      ? `<button class="mini" data-radar-copia="${esc(v.url)}" data-radar-k="${esc(k)}">📋 Copia per Claude</button> <button class="mini" data-radar-scarta="${esc(k)}">🗑️ Scarta</button>`
      : sez === "valutazione"
        ? `<button class="mini" data-radar-copia="${esc(v.url)}" data-radar-k="${esc(k)}">📋 Copia di nuovo</button> <button class="mini" data-radar-scarta="${esc(k)}">🗑️ Scarta</button> <button class="mini" data-radar-rimetti="${esc(k)}">↩️ Rimetti tra da scoprire</button>`
        : `<button class="mini" data-radar-rimetti="${esc(k)}">↩️ Rimetti tra da scoprire</button>`;
    const motivi = S.scartando === k ? `<p class="ass-nota">Perché lo scarti?</p><div class="ass-vbtn">${MOTIVI.map((m, i) => `<button class="chip" data-radar-motivo="${i}" data-radar-k="${esc(k)}">${esc(m)}</button>`).join("")}<button class="chip" data-radar-motivo="-1">Annulla</button></div>` : "";
    return `<div class="bib-r"><b>${v.nuovo ? "🆕 " : ""}${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.nome)}</a>` : esc(v.nome)}</b>${v.stelle ? " · ⭐ " + stelle(v.stelle) : ""}${v.fonte && v.fonte !== "GitHub" ? ` · <span class="chip">${esc(v.fonte)}</span>` : ""}${v.voto != null ? ` · <b>utile per te ${v.voto}/100</b>` : ""}${v.salute != null ? ` · salute ${v.salute}/100` : ""} · ${v.libera ? esc(v.licenza) : `⚠️ licenza ${esc(v.licenza)} da controllare`}${v.lingua ? " · " + esc(v.lingua) : ""}
        ${nota ? `<p class="ass-nota">🔔 ${esc(nota)}</p>` : ""}${sez === "scartati" ? `<p class="ass-nota">Scartato${st.m ? ": " + esc(st.m) : ""}${st.d ? " il " + data(st.d) : ""}</p>` : ""}${sez === "valutazione" && st.d ? `<p class="ass-nota">Mandato a Claude il ${data(st.d)}: aspetta la sua valutazione.</p>` : ""}
        ${v.classe ? `<p class="ass-nota"><b>Classe ${esc(v.classe)}</b>${v.tec ? ` · ${esc(v.tec.dove)}${v.tec.peso ? " · " + esc(v.tec.peso) : ""} → ${esc(v.tec.cosa_si_prende)}` : ""}</p>` : ""}${v.descr ? `<p>${esc(v.descr)}</p>` : ""}${(v.perche || []).length ? `<p class="ass-nota">Perché: ${esc(v.perche.join("; "))}.</p>` : ""}${v.agg ? `<small class="ass-nota">${esc((v.aree || []).join(", "))} · aggiornato il ${esc(String(v.agg).split("-").reverse().join("/"))}</small> ` : ""}${azioni}${motivi}</div>`;
  }
  const TIPO = { codice: "💻 codice nell'app", idea: "💡 solo l'idea", dati: "🗂️ dati" };
  function schedaInserita(x) {
    const e = x.e;
    const badge = x.sicurezza ? `<p class="ass-nota">⚠️ <b>Aggiornamento di sicurezza</b>: ${esc(x.da)} → ${esc(x.a)}</p>` : x.agg ? `<p class="ass-nota">🔄 <b>Aggiornamento disponibile</b>: ${esc(x.da)} → ${esc(x.a)}${x.salto ? " (salto di versione grande: lo provo con cura)" : ""}</p>` : x.da ? `<p class="ass-nota">✅ Aggiornato: versione ${esc(x.da)}</p>` : x.uscita ? `<p class="ass-nota">Ultima uscita: ${esc(x.uscita.versione)} del ${esc(String(x.uscita.data).split("-").reverse().join("/"))} (non so quale versione usiamo: te lo dico io quando la controllo)</p>` : "";
    return `<div class="bib-r"><b><a href="https://github.com/${esc(e.repo)}" target="_blank" rel="noopener">${esc(e.nome)}</a></b> · ${esc(TIPO[e.tipo] || e.tipo)} · ${esc(e.licenza || "")}<p>${esc(e.uso || "")}</p><small class="ass-nota">Inserito il ${esc(String(e.da || "").split("-").reverse().join("/"))}${x.da ? " · versione in uso " + esc(x.da) : ""}</small>${badge}</div>`;
  }
  function render() {
    const o = $("#radar-ov"); if (!o) return;
    const D = S.dati, V = (D && D.voci) || [], aree = [...new Set(V.flatMap((v) => v.aree || []))];
    const fonti = [...new Set(V.map((v) => v.fonte || "GitHub"))];
    const C = D ? classifica() : { scoprire: [], valutazione: [], scartati: [], note: {} };
    const L = D ? filtra(C.scoprire) : [], AGG = daAggiornare(), INS = (S.reg && S.reg.voci) || [];
    const tab = (id, nome, n) => `<button class="chip${S.sez === id ? " on" : ""}" data-radar-sez="${id}">${nome} <small>${n}</small></button>`;
    let corpo = "";
    if (D) {
      if (S.sez === "scoprire") {
        corpo = `<div class="ass-vbtn"><button class="chip${!S.area ? " on" : ""}" data-radar-a="">Tutte <small>${C.scoprire.length}</small></button>${aree.map((a) => `<button class="chip${S.area === a ? " on" : ""}" data-radar-a="${esc(a)}">${esc(a)}</button>`).join("")}</div>
      ${fonti.length > 1 ? `<div class="ass-vbtn"><button class="chip${!S.fonte ? " on" : ""}" data-radar-f="">Ovunque</button>${fonti.map((f) => `<button class="chip${S.fonte === f ? " on" : ""}" data-radar-f="${esc(f)}">${esc(f)}</button>`).join("")}</div>` : ""}
      ${V.some((v) => v.classe) ? `<div class="ass-vbtn"><button class="chip${!S.classe ? " on" : ""}" data-radar-cl="">Tutte le classi</button>${[["A", "A integrare"], ["B", "B adattare"], ["C", "C studiare"], ["D", "D scartare"]].map(([k, n]) => `<button class="chip${S.classe === k ? " on" : ""}" data-radar-cl="${k}">${n} <small>${C.scoprire.filter((v) => v.classe === k).length}</small></button>`).join("")}</div>` : ""}
      ${(D.consigliati || []).length ? `<label class="ass-chk"><input type="checkbox" data-radar-cons${S.cons ? " checked" : ""}> ⭐ Solo i consigliati per l'app (${D.consigliati.length}): gratis, nel browser e utili al tuo lavoro</label>` : ""}
      <label class="ass-chk"><input type="checkbox" data-radar-nuovi${S.nuovi ? " checked" : ""}> Solo i nuovi di questa settimana (${C.scoprire.filter((v) => v.nuovo).length})</label>
      <label class="ass-chk"><input type="checkbox" data-radar-libere${S.libere ? " checked" : ""}> Solo licenza libera (MIT, Apache, BSD…)</label>
      ${L.slice(0, 80).map((v) => schedaVoce(v, "scoprire", C.note[chiave(v)])).join("") || `<p class="ass-nota">Niente di nuovo da scoprire con questi filtri: quello che hai già visto, scartato o inserito non torna.</p>`}${L.length ? `<div class="ass-vbtn"><button class="mini ass-si" data-radar-tutte>📋 Copia tutte le repo per Claude (${Math.min(L.length, MAX_TUTTE)})</button></div><p class="ass-nota">Mette in un solo testo tutte le repo che vedi qui sotto i filtri scelti (al massimo ${MAX_TUTTE}) e le sposta in «In valutazione»: le incolli una volta sola nella chat con Claude.</p>` : ""}`;
      } else if (S.sez === "valutazione") {
        corpo = `<p class="ass-nota">Le repo che hai mandato a Claude e che aspettano una risposta. Se dopo ${GIORNI_VALUTAZIONE} giorni non sono state decise tornano tra quelle da scoprire.</p>${C.valutazione.map((v) => schedaVoce(v, "valutazione")).join("") || `<p class="ass-nota">Nessuna repo in valutazione.</p>`}`;
      } else if (S.sez === "inseriti") {
        corpo = `${AGG.length ? `<p class="ass-nota">🔄 <b>${AGG.length} ${AGG.length === 1 ? "aggiornamento disponibile" : "aggiornamenti disponibili"}</b>. Niente si aggiorna da solo: me lo dici tu e lo provo prima in isolamento.</p><div class="ass-vbtn"><button class="mini ass-si" data-radar-agg>📋 Copia aggiornamenti per Claude (${AGG.length})</button></div>` : `<p class="ass-nota">✅ Tutti i componenti con una versione controllata sono aggiornati${S.audit && S.audit.data ? " (controllo del " + data(S.audit.data) + ")" : ""}.</p>`}${aggiornamenti().map(schedaInserita).join("") || `<p class="ass-nota">Ancora nessuna repo inserita.</p>`}<p class="ass-nota">Questo elenco lo tengo io: quando integro una repo la scrivo qui, con data e versione.</p>`;
      } else {
        corpo = `<p class="ass-nota">Le repo che hai scartato non compaiono più tra quelle da scoprire. Tornano solo se «Rimandate» da più di ${GIORNI_RIMANDATO} giorni, o scartate per la licenza che nel frattempo è diventata libera. Si rimettono anche da «＋ Aggiungi → Tolti».</p>${C.scartati.map((v) => schedaVoce(v, "scartati")).join("") || `<p class="ass-nota">Nessuna repo scartata.</p>`}`;
      }
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🛰️ Radar dei repo</b><button class="mini" data-radar-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Funziona come un negozio di app: ogni lunedì il bot cerca su GitHub, GitLab, Codeberg e Hugging Face i progetti gratuiti attivi nell'ultimo mese. Ogni repo ha un solo stato (da scoprire, in valutazione, inserita o scartata) e non compare mai in due posti. Niente si installa da solo.${D && D.aggiornato ? ` Ultimo giro: ${data(D.aggiornato)}.` : ""}</p>
      ${!D ? `<p class="ass-nota">${S.msg || "Carico…"}</p>` : `${AGG.length && S.sez !== "inseriti" ? `<p class="ass-nota">🔄 ${AGG.length} ${AGG.length === 1 ? "componente ha" : "componenti hanno"} un aggiornamento: guarda «Inseriti».</p>` : ""}<div class="ass-vbtn">${tab("scoprire", "Da scoprire", C.scoprire.length)}${tab("valutazione", "In valutazione", C.valutazione.length)}${tab("inseriti", "Inseriti", INS.length)}${tab("scartati", "Scartati", C.scartati.length)}</div>${corpo}
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}`}</div>`;
  }
  async function carica(url) { try { const r = await fetch(url, { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { return null; } }
  async function apri() {
    let o = $("#radar-ov"); if (!o) { o = document.createElement("div"); o.id = "radar-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Radar dei repo"); document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; render();
    if (!S.dati) {
      const [d, r, au] = await Promise.all([carica("data/radar.json"), carica("registro-repo.json"), carica("data/audit-librerie.json")]);
      S.dati = d; S.reg = r; S.audit = au;
      if (!d) S.msg = "Il radar non ha ancora fatto il primo giro (lunedì mattina).";
      render();
    }
  }
  function chiudi() { const o = $("#radar-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  // cambia lo stato di una repo (una sola alla volta); sta nel telefono, mai online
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
    if (!b("#radar-ov")) return;
    if (b("[data-radar-x]")) { chiudi(); return; }
    const sz = b("[data-radar-sez]"); if (sz) { S.sez = sz.dataset.radarSez; S.msg = ""; S.scartando = ""; render(); return; }
    const a = b("[data-radar-a]"); if (a) { S.area = a.dataset.radarA; render(); return; }
    const f = b("[data-radar-f]"); if (f) { S.fonte = f.dataset.radarF; render(); return; }
    const cl = b("[data-radar-cl]"); if (cl) { S.classe = cl.dataset.radarCl; render(); return; }
    if (b("[data-radar-tutte]")) {
      const L = listaCorrente().slice(0, MAX_TUTTE), t = testoTutte();
      if (await copia(t, "Copiate " + L.length + " repo: incollale nella chat con Claude. Ora le trovi in «In valutazione».")) L.forEach((v) => imposta(chiave(v), { s: "val" }));
      render(); return;
    }
    if (b("[data-radar-agg]")) { await copia(testoAggiornamenti(), "Copiati gli aggiornamenti: incollali nella chat con Claude."); render(); return; }
    const c = b("[data-radar-copia]");
    if (c) { const t = `Valuta questo repo per Super Agente (skill nuova-idea-app): ${c.dataset.radarCopia}`; if (await copia(t, "Copiato: incollalo nella chat con Claude. Ora è in «In valutazione».") && c.dataset.radarK) imposta(c.dataset.radarK, { s: "val" }); render(); return; }
    const sc = b("[data-radar-scarta]"); if (sc) { S.scartando = sc.dataset.radarScarta; render(); return; }
    const mo = b("[data-radar-motivo]");
    if (mo) { const i = +mo.dataset.radarMotivo; if (i >= 0 && mo.dataset.radarK) { imposta(mo.dataset.radarK, { s: "scarto", m: MOTIVI[i] }); S.msg = "Scartata (" + MOTIVI[i] + "). La ritrovi in «Scartati» e in «＋ Aggiungi → Tolti»."; } S.scartando = ""; render(); return; }
    const ri = b("[data-radar-rimetti]"); if (ri) { imposta(ri.dataset.radarRimetti, null); S.msg = "Rimessa tra quelle da scoprire."; render(); return; }
  });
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
