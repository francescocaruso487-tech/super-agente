/* 🧭 Rapporto di zona (v246, idea n. 26 di ChatGPT): per una pratica mette in un solo rapporto la scheda del luogo (vincoli, rischi, fasce, sismica, clima),
   i piani del Comune nella Biblioteca, le novità e le norme della zona, le sentenze del TAR e gli appalti del Comune, gli appunti e i fatti della pratica,
   e in fondo dice con chiarezza COSA NON SI È POTUTO VERIFICARE. Tutto sul telefono, nessuna IA, nessun dato mandato fuori.
   Si copia come testo o si scarica come pagina da stampare/salvare in PDF. I dati sono indicativi: fanno fede atti, certificati e il CDU del Comune. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nc = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const DAY = 864e5, dIt = (t) => new Date(t).toLocaleDateString("it-IT");
  const GR = [["vincoli", "Vincoli"], ["rischi", "Rischi"], ["fasce", "Fasce di rispetto"], ["urbanistica", "Urbanistica"], ["sismica", "Sismica"], ["energia", "Energia e clima"], ["catasto", "Catasto"], ["valori", "Valori"], ["territorio", "Territorio"]];
  const ESI = { si: "PRESENTE", no: "assente", verifica: "DA VERIFICARE", errore: "NON VERIFICATO", info: "info" };
  async function json(url) { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error("risposta " + r.status); return r.json(); }
  const S = { pid: "", R: null, msg: "", attesa: false };

  // costruisce il rapporto; `dati` serve ai test per non andare in rete (opz.news/sentenze/appalti/piani)
  async function costruisci(pid, opz = {}) {
    const Z = opz.zona || (window.praticaZona ? window.praticaZona(pid) : null); if (!Z) throw new Error("scegli una pratica");
    const luogo = Z.luogo, comune = (Z.imm.comune || (luogo && luogo.punto && luogo.punto.comune) || "").trim(), nonVer = [], sez = [], ora = opz.ora || Date.now();
    const legge = async (nome, f) => { if (opz[nome]) return opz[nome]; try { return await f(); } catch (e) { nonVer.push(`${nome === "news" ? "Notizie" : nome === "sentenze" ? "Sentenze" : "Appalti"} non lette (${e.message})`); return null; } };
    // 1. il luogo
    if (luogo && luogo.righe && luogo.righe.length) {
      GR.forEach(([g, t]) => { const L = luogo.righe.filter((r) => r.g === g); if (L.length) sez.push({ t, righe: L.map((r) => ({ k: r.k, v: r.v, esito: r.esito, fonte: r.fonte || "", link: r.link || "" })) }); });
      luogo.righe.filter((r) => r.esito === "errore" || r.esito === "verifica").forEach((r) => nonVer.push(`${r.k}: ${r.esito === "errore" ? "il servizio non ha risposto" : "da verificare"}${r.fonte ? " (" + r.fonte + ")" : ""}`));
      if (Z.vecchia) nonVer.push("La scheda del luogo è di un punto diverso da quello attuale della pratica: aggiornala");
    } else nonVer.push(Z.ePunto ? "Scheda del luogo non ancora raccolta: premi «Raccogli i dati del luogo»" : "La pratica non ha un punto sulla mappa (serve foglio e particella o un punto scelto): vincoli e rischi non verificati");
    // 2. piani del Comune nella Biblioteca
    let piani = opz.piani; if (!piani && comune && window.BIBLIO) { try { piani = (await window.BIBLIO.perComune(comune)).map((d) => ({ nome: d.nome || d.titolo || "documento", piano: d.piano || "", d: d.d })); } catch (e) { piani = []; } }
    if (comune) { if (piani && piani.length) sez.push({ t: `Piani e documenti di ${comune} nella Biblioteca`, righe: piani.map((x) => ({ k: x.nome, v: x.piano ? "tipo: " + x.piano : "", esito: "info", fonte: "Biblioteca" })) }); else nonVer.push(`Nessun piano urbanistico di ${comune} nella Biblioteca: la zona del PRG/PUC non è verificata (serve il CDU del Comune)`); } else nonVer.push("Comune non indicato nella pratica");
    const cn = nc(comune);
    // 3. novità della zona e norme edilizie recenti
    const N = await legge("news", async () => (await json("data/news.json")).notizie || []);
    if (N) { const loc = cn ? N.filter((x) => nc(x.luogo) === cn).slice(0, 5) : [], rx = /edili|urbanist|sismic|vincol|paesagg|\bscia\b|\bcila\b|permesso di costruire|superbonus|condono|tolleranz/i, nor = N.filter((x) => x.normativa && rx.test(x.titolo || "") && ora - Date.parse(x.visto || x.pubblicata || 0) < 45 * DAY).slice(0, 5);
      if (loc.length) sez.push({ t: `Novità su ${comune}`, righe: loc.map((x) => ({ k: x.titolo, v: x.fonte_nome || x.fonte || "", esito: "info", fonte: "Rassegna", link: x.link })) });
      if (nor.length) sez.push({ t: "Norme e novità di edilizia degli ultimi 45 giorni", righe: nor.map((x) => ({ k: x.titolo, v: x.fonte_nome || "", esito: "info", fonte: "Rassegna", link: x.link })) }); }
    // 4. sentenze del TAR che nominano il Comune
    const T = await legge("sentenze", async () => (await json("data/sentenze.json")).sentenze || []);
    if (T && cn) { const L = T.filter((x) => nc(`${x.oggetto} ${x.estratto}`).includes(cn)).slice(0, 5); if (L.length) sez.push({ t: `Sentenze del TAR e del Consiglio di Stato che nominano ${comune}`, righe: L.map((x) => ({ k: `${x.sede} n. ${x.num} del ${x.data}`, v: `${x.tipo || ""}${x.esito ? " · " + x.esito : ""} · ${x.oggetto || ""}`, esito: "info", fonte: "OpenGA", link: x.link })) }); }
    // 5. appalti
    const A = await legge("appalti", async () => (await json("data/appalti.json")).avvisi || []);
    if (A && cn) { const L = A.filter((x) => nc(x.luogo) === cn).slice(0, 5); if (L.length) sez.push({ t: `Appalti in corso o recenti a ${comune}`, righe: L.map((x) => ({ k: x.desc, v: `${x.sa || ""} · ${x.d}${x.val ? " · " + Math.round(+x.val).toLocaleString("it-IT") + " €" : ""}`, esito: "info", fonte: "ANAC (non verificato)", link: x.link })) }); }
    // 6. appunti e fatti della pratica
    const F = window.Fatti ? window.Fatti.di(pid).filter((f) => f.s !== "superato") : [], ap = (Z.appunti || []).slice(-8);
    if (F.length) sez.push({ t: "Fatti della pratica", righe: F.map((f) => ({ k: f.k, v: f.v, esito: f.s === "da verificare" ? "verifica" : "info", fonte: f.f || "" })) });
    if (ap.length) sez.push({ t: "Appunti presi sul posto", righe: ap.map((a) => ({ k: a.t || "", v: a.d ? dIt(a.d) : "", esito: "info", fonte: "tuo appunto" })) });
    nonVer.push("Vincoli paesaggistici e beni culturali (SITAP/Vincoli in rete): il servizio del Ministero non si interroga in automatico, da controllare a mano");
    return { pid, titolo: Z.titolo, comune, d: ora, sez, nonVer: [...new Set(nonVer)] };
  }
  function testo(R) {
    const L = [`RAPPORTO DI ZONA — ${R.titolo}${R.comune ? " · " + R.comune : ""}`, `Preparato il ${dIt(R.d)} dall'app. Dati indicativi: fanno fede atti, certificati e il CDU del Comune.`, ""];
    R.sez.forEach((s) => { L.push(s.t.toUpperCase()); s.righe.forEach((r) => L.push(`- ${r.k}${r.v ? ": " + r.v : ""}${r.esito && ESI[r.esito] && !["info", "no"].includes(r.esito) ? " [" + ESI[r.esito] + "]" : ""}${r.fonte ? " (fonte: " + r.fonte + ")" : ""}`)); L.push(""); });
    L.push("COSA NON SI È POTUTO VERIFICARE"); R.nonVer.forEach((x) => L.push("- " + x)); return L.join("\n");
  }
  function pagina(R) {
    const riga = (r) => `<li><b>${esc(r.k)}</b>${r.v ? ": " + esc(r.v) : ""}${r.esito && !["info", "no"].includes(r.esito) ? ` <em>[${esc(ESI[r.esito])}]</em>` : ""}${r.fonte ? ` <small>(${r.link ? `<a href="${esc(r.link)}">${esc(r.fonte)}</a>` : esc(r.fonte)})</small>` : ""}</li>`;
    return `<!doctype html><html lang="it"><meta charset="utf-8"><title>Rapporto di zona</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:20px auto;padding:0 14px}h1{font-size:22px}h2{font-size:17px;margin:22px 0 6px;border-bottom:1px solid #ccc}li{margin:4px 0}small{color:#555}.nv{background:#fff6e0;padding:8px 14px;border-radius:8px}</style><h1>Rapporto di zona</h1><p><b>${esc(R.titolo)}</b>${R.comune ? " · " + esc(R.comune) : ""}<br><small>Preparato il ${dIt(R.d)}. Dati indicativi raccolti da fonti pubbliche: fanno fede atti, certificati e il CDU del Comune.</small></p>${R.sez.map((s) => `<h2>${esc(s.t)}</h2><ul>${s.righe.map(riga).join("")}</ul>`).join("")}<h2>Cosa non si è potuto verificare</h2><div class="nv"><ul>${R.nonVer.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></html>`;
  }
  // v323: «Stampa o salva PDF» senza passare dal file: pagina in un riquadro nascosto e finestra di stampa del telefono
  function stampa(R) { const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; f.srcdoc = pagina(R); f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* stampa non disponibile */ } setTimeout(() => f.remove(), 60000); }; document.body.appendChild(f); }
  function scarica(R) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([pagina(R)], { type: "text/html;charset=utf-8" })); a.download = `rapporto-zona-${nc(R.titolo).replace(/ /g, "-").slice(0, 40) || "pratica"}.html`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

  function render() {
    const o = $("#rz-ov"); if (!o) return;
    const P = window.praticheTutte ? window.praticheTutte().filter((p) => p.fase !== "chiusa") : [], R = S.R;
    const sezioni = R ? R.sez.map((s) => `<h3 class="bib-h">${esc(s.t)}</h3>${s.righe.map((r) => `<div class="bib-r ${r.esito === "si" ? "es-si" : ""}"><b>${esc(r.k)}</b>${r.v ? `<br><span>${esc(r.v)}</span>` : ""}${r.esito && !["info", "no"].includes(r.esito) ? `<br><small class="ass-nota">${esc(ESI[r.esito])}</small>` : ""}${r.fonte ? `<br><small class="ass-nota">${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.fonte)}</a>` : esc(r.fonte)}</small>` : ""}</div>`).join("")}`).join("") : "";
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧭 Rapporto di zona</b><button class="mini" data-rz-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Per una pratica: luogo e vincoli, piani del Comune, novità e norme, sentenze e appalti, appunti, e in fondo cosa non è stato possibile verificare. Nessuna IA, niente esce dal telefono.</p>
      <select class="ass-in" data-rz-sel><option value="">— scegli una pratica —</option>${P.map((p) => `<option value="${esc(p.id)}"${S.pid === p.id ? " selected" : ""}>${esc(p.titolo)}</option>`).join("")}</select>
      ${S.pid ? `<button class="mini" data-rz-luogo>🛰️ Raccogli i dati del luogo</button> <button class="mini ass-si" data-rz-fai>Prepara il rapporto</button>` : ""}${S.attesa ? `<p class="ass-nota">⏳ Un attimo…</p>` : ""}${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${R ? `<button class="mini" data-rz-copia>Copia come testo</button> <button class="mini" data-rz-stampa>🖨️ Stampa o salva PDF</button> <button class="mini" data-rz-scarica>⬇️ Scarica la pagina (da stampare o salvare in PDF)</button>${sezioni}<h3 class="bib-h">Cosa non si è potuto verificare</h3>${R.nonVer.map((x) => `<div class="bib-r">❔ ${esc(x)}</div>`).join("")}` : ""}</div>`;
  }
  function apri(pid) { let o = $("#rz-ov"); if (!o) { o = document.createElement("div"); o.id = "rz-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Rapporto di zona"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; if (pid) S.pid = pid; S.msg = ""; render(); }
  function chiudi() { const o = $("#rz-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-rapporto]")) { apri(); return; }
    if (!b("#rz-ov")) return;
    if (b("[data-rz-x]")) { chiudi(); return; }
    if (b("[data-rz-luogo]")) { S.attesa = true; S.msg = ""; render(); try { const r = await window.aggiornaLuogoPratica(S.pid); S.msg = r ? "Dati del luogo raccolti." : "Non ho trovato un punto per questa pratica."; } catch (x) { S.msg = "Raccolta non riuscita: " + (x.message || x); } S.attesa = false; render(); return; }
    if (b("[data-rz-fai]")) { S.attesa = true; S.msg = ""; render(); try { S.R = await costruisci(S.pid); } catch (x) { S.msg = x.message || String(x); } S.attesa = false; if (S.R && window.Registro) window.Registro.annota("rapporto", "Rapporto di zona preparato"); render(); return; }
    if (b("[data-rz-copia]") && S.R) { try { await navigator.clipboard.writeText(testo(S.R)); S.msg = "Copiato."; } catch (x) { S.msg = "Copia non permessa dal telefono: usa «Scarica»."; } render(); return; }
    if (b("[data-rz-stampa]") && S.R) { stampa(S.R); return; }
    if (b("[data-rz-scarica]") && S.R) scarica(S.R);
  });
  document.addEventListener("change", (e) => { if (e.target.closest && e.target.closest("#rz-ov") && e.target.matches("[data-rz-sel]")) { S.pid = e.target.value; S.R = null; S.msg = ""; render(); } });
  window.Rapporto = { apri, chiudi, costruisci, testo, pagina };
})();
