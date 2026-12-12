/* 🌡️ Umore delle notizie (v268, idea 6 scelta da Francesco dal repo FinGPT: «sentiment» delle notizie): per ogni settore, quanto sono positive o negative
   le notizie degli ultimi 7 giorni rispetto ai 7 prima. SENZA IA e senza richieste: conta parole nei titoli già scaricati dal bot (data/news.json).
   È un'indicazione grezza, non una previsione e non un consiglio: lo dice anche a schermo e nel testo che arriva ai tecnici. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const GRUPPI = [
    ["🏠", "Immobili e casa", ["immobiliare", "casa_fisco", "edilizia", "catasto", "casa_smart"]],
    ["💶", "Economia, tasse e lavoro", ["economia_pol", "imprese_fisco", "professione_fisco", "pensioni", "isee", "lavoro", "imprese"]],
    ["⚡", "Energia e bonus", ["energia", "bonus", "elettriche"]],
    ["🏗️", "Cantieri e appalti", ["cantiere", "appalti", "strutture", "norme"]],
    ["🧑‍⚖️", "Leggi e fisco", ["legale", "giustizia", "normativa_auto"]],
  ];
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  // parole dei titoli (senza accenti). L'ordine conta: prima le espressioni a due parole, che cambiano il senso («calo dei tassi» è buono per un mutuo).
  const POS = /\b(calo dei tassi|taglio dei tassi|tassi in calo|ribasso dei tassi|scende l'inflazione|inflazione in calo|crescita|cresce|crescono|ripresa|record di|rialzo dei prezzi degli immobili|boom|incentiv\w*|bonus|proroga\w*|agevolazion\w*|sconto|sconti|risparmi\w*|via libera|sblocc\w*|semplificazion\w*|contribut\w*|finanziament\w*|opportunita|stanziat\w*|nuovi fondi|ok al|approvat[oai])\b/g;
  const NEG = /\b(crollo|crolla|crisi|frenata|stangata|rincar\w*|rialzo dei tassi|tassi in aumento|sale l'inflazione|inflazione in aumento|aumento (?:dei|delle|di|degli) (?:prezzi|costi|tasse|bollette|tassi)|fallimenti|insolven\w*|truffa\w*|sanzion\w*|multa|multe|stretta|stop|bloccat\w*|revoca\w*|taglio (?:ai|dei|degli|alle|delle) (?:fondi|incentivi|bonus|detrazioni)|perdit\w*|ritard\w*|recession\w*|sfratt\w*|pignorament\w*|calo (?:delle|dei|di|degli) (?:vendite|compravendite|prezzi|investimenti)|scade|scadenza|rischi\w*)\b/g;
  const punti = (t) => { const x = norm(t); return [(x.match(POS) || []).length, (x.match(NEG) || []).length]; };
  const MEM = { n: null, t: 0, p: null };
  const carica = () => {
    if (MEM.n && Date.now() - MEM.t < 6 * 36e5) return Promise.resolve(MEM.n);
    if (MEM.p) return MEM.p;
    MEM.p = fetch("data/news.json").then((r) => r.json()).then((j) => { MEM.n = j.notizie || []; MEM.t = Date.now(); MEM.p = null; return MEM.n; }).catch(() => { MEM.p = null; return MEM.n || []; });
    return MEM.p;
  };
  // numeri per un gruppo di aree: ultimi 7 giorni e 7 giorni prima
  function misura(N, aree) {
    const ora = Date.now(), A = new Set(aree), R = { ora: { n: 0, p: 0, g: 0 }, prima: { n: 0, p: 0, g: 0 }, es: [] };
    for (const x of N) {
      if (!(x.aree || []).some((a) => A.has(a))) continue;
      const d = Date.parse(x.pubblicata || x.visto || ""); if (!isFinite(d)) continue;
      const et = ora - d; if (et < 0 || et > 14 * 864e5) continue;
      const [p, g] = punti(x.titolo), B = et <= 7 * 864e5 ? R.ora : R.prima;
      B.n++; B.p += p > g ? 1 : 0; B.g += g > p ? 1 : 0;
      if (et <= 7 * 864e5 && p !== g) R.es.push({ t: x.titolo, f: x.fonte_nome || "", v: p > g ? 1 : -1, d });
    }
    return R;
  }
  // da -1 (tutte negative) a +1 (tutte positive); null se i titoli con un segno chiaro sono meno di 4
  const indice = (B) => (B.p + B.g) >= 4 ? (B.p - B.g) / (B.p + B.g) : null;
  const parola = (i) => i == null ? "pochi titoli con un segno chiaro" : i > 0.25 ? "più notizie positive" : i < -0.25 ? "più notizie negative" : "equilibrio";
  const freccia = (a, b) => a == null || b == null ? "" : a - b > 0.2 ? ", meglio della settimana prima" : a - b < -0.2 ? ", peggio della settimana prima" : ", come la settimana prima";
  function tutti(N) { return GRUPPI.map(([ic, nome, aree]) => { const R = misura(N, aree), i0 = indice(R.ora), i1 = indice(R.prima); return { ic, nome, aree, R, i0, i1 }; }); }
  // testo per i tecnici: solo i gruppi che toccano le aree richieste (sincrono: usa quello già scaricato)
  function testo(aree) {
    if (!MEM.n) { carica(); return ""; }
    const W = new Set(aree || []), G = tutti(MEM.n).filter((g) => g.aree.some((a) => W.has(a)) && g.R.ora.n >= 3);
    if (!G.length) return "";
    return "=== CLIMA DELLE NOTIZIE (indicazione GREZZA contando parole nei titoli degli ultimi 7 giorni; NON è una previsione né un consiglio: usalo solo come contesto e non basarci cifre) ===\n" +
      G.map((g) => `- ${g.nome}: ${g.R.ora.n} titoli, ${parola(g.i0)}${freccia(g.i0, g.i1)}`).join("\n");
  }
  const barra = (B) => { const t = Math.max(1, B.p + B.g); return `<span class="um-bar" aria-hidden="true"><i class="um-p" style="width:${Math.round((B.p / t) * 100)}%"></i><i class="um-n" style="width:${Math.round((B.g / t) * 100)}%"></i></span>`; };
  async function render() {
    const o = $("#um-ov"); if (!o) return;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🌡️ Umore delle notizie</b><button class="mini" data-um-x aria-label="Chiudi">✕</button></div><p class="ass-nota">Carico le notizie…</p></div>`;
    const N = await carica(), G = tutti(N);
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🌡️ Umore delle notizie</b><button class="mini" data-um-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Quanto sono positive o negative le notizie dei titoli di questa settimana, settore per settore. Si conta solo il segno delle parole nei titoli (senza IA e senza richieste): è un'indicazione grezza, <b>non una previsione e non un consiglio</b>.</p>
      ${G.map((g) => `<div class="bib-r"><b>${g.ic} ${esc(g.nome)}</b> <small class="ass-nota">${g.R.ora.n} titoli in 7 giorni · ${esc(parola(g.i0))}${esc(freccia(g.i0, g.i1))}</small>${barra(g.R.ora)}
        ${g.R.es.sort((a, b) => b.d - a.d).slice(0, 3).map((x) => `<small class="um-tit">${x.v > 0 ? "🟢" : "🔴"} ${esc(x.t)}${x.f ? " <i>(" + esc(x.f) + ")</i>" : ""}</small>`).join("")}</div>`).join("")}
      <small class="ass-nota">Aggiornato con le notizie scaricate dal bot (${N.length} titoli).</small></div>`;
  }
  function apri() { let o = $("#um-ov"); if (!o) { o = document.createElement("div"); o.id = "um-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Umore delle notizie"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; render(); }
  function chiudi() { const o = $("#um-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-umore]")) { apri(); return; }
    if (b("[data-um-x]")) chiudi();
  });
  setTimeout(() => { carica(); }, 4000); // pronto prima della prima domanda ai tecnici
  window.Umore = { apri, chiudi, testo, carica, _punti: punti, _misura: misura, _tutti: tutti };
})();
