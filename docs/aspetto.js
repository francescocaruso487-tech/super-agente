/* v315 — «Aspetto»: l'app si adatta a come la vuoi tu (idea da Good Lock di Samsung: Theme Park, Home Up, NavStar).
   Per ogni area (Home, Notizie, Studio, Cerca, Altro): dimensione del testo e densità. In più: angoli più o meno tondi e barra in basso con o senza scritte / più compatta.
   Si vede subito mentre si regola. «Ripristina il predefinito» toglie tutto. Memoria: `aspetto` (nel telefono, non lascia mai il telefono). Nessuna funzione viene tolta. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const AREE = [["home", "Home"], ["archivio", "Notizie"], ["studio", "Studio"], ["cerca", "Cerca"], ["altro", "Altro"]];
  const DENS = [[0.75, "Compatta"], [1, "Normale"], [1.25, "Comoda"]];
  const VUOTO = () => ({ ts: {}, d: {}, col: {}, r: 1, lab: true, bar: "normale", sez: 3, sezt: 1, fnt: "", fw: 0, num: false, cls: false, nat: true, lp: true, lpms: 550, amoled: false, trasp: 1, ico: 1, bord: [], boff: [], alOrd: [], alOff: [], autoSera: false, vel: "", rete: false, barH: null, gesti: false, blk: {}, sp: 0, isola: true, bordi: 0, piano: {}, contr: false, fermo: false, sf: "", mano: false, cols: 0 });
  const SW = [["Blu", 215], ["Viola", 265], ["Rosa", 335], ["Rosso", 5], ["Arancio", 25], ["Verde", 145], ["Acqua", 185], ["Grafite", 220]];
  const FONT = [["", "Normale", ""], ["tech", "Futuristico", "Bahnschrift,\"DIN Alternate\",\"Segoe UI Variable Display\",\"Roboto Condensed\",\"Google Sans\",system-ui,sans-serif"], ["geo", "Geometrico", "Futura,\"Century Gothic\",\"Avenir Next\",\"Trebuchet MS\",\"Google Sans\",system-ui,sans-serif"], ["pulito", "Pulito", "Inter,\"Roboto Flex\",\"SF Pro Text\",\"Segoe UI\",system-ui,sans-serif"], ["tondo", "Tondo", "ui-rounded,\"SF Pro Rounded\",\"Segoe UI\",system-ui,sans-serif"], ["grazie", "Con grazie", "Georgia,\"Times New Roman\",serif"], ["mono", "Tecnico", "ui-monospace,Consolas,monospace"]];
  const PRESET = { lavoro: { n: "Lavoro", a: {} }, cantiere: { n: "Cantiere", a: { ts: { home: 1.25, studio: 1.2, cerca: 1.2 }, d: { home: 1.25, studio: 1.25 }, bar: "compatta", lab: false } }, sera: { n: "Sera", a: { ts: { home: 1.1, archivio: 1.1 }, d: { home: 0.85, archivio: 0.85 }, r: 1.1 } } };
  const leggi = () => { try { const o = Object.assign(VUOTO(), JSON.parse(localStorage.getItem("aspetto") || "{}")); ["bord", "boff", "alOrd", "alOff"].forEach((k) => { if (Array.isArray(o[k])) o[k] = [...new Set(o[k])]; }); return o; } catch (e) { return VUOTO(); } }; // niente doppioni nelle liste salvate
  const salva = (a) => { try { localStorage.setItem("aspetto", JSON.stringify(a)); } catch (e) { /* pieno */ } };
  const S2 = { msg: "" };
  let stile = null, ultimaBase = null, bordiPx = 0;
  // «Indicatore di rete» (idea da QuickStar): tipo di connessione e velocità stimata dal telefono, in un'etichetta piccola in alto
  function rete(on) {
    let b = document.getElementById("asp-rete"); if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "asp-rete"; b.setAttribute("aria-hidden", "true"); b.style.cssText = "position:fixed;top:calc(4px + env(safe-area-inset-top));right:8px;z-index:50;font-size:11px;padding:2px 8px;border-radius:99px;background:var(--card);color:var(--mute);box-shadow:0 1px 4px rgba(0,0,0,.2);pointer-events:none"; document.body.appendChild(b); const c = navigator.connection; const agg = () => { b.textContent = !navigator.onLine ? "senza rete" : c ? `${(c.effectiveType || "rete").toUpperCase()}${c.downlink ? " · " + c.downlink + " Mbps" : ""}` : "in linea"; }; agg(); window.addEventListener("online", agg); window.addEventListener("offline", agg); if (c && c.addEventListener) c.addEventListener("change", agg); }
  }
  // «Maniglie ai bordi» (idea da One Hand Operation+): due piccole maniglie; scorri la sinistra verso destra = Indietro, la destra verso sinistra = Home
  function maniglie(on) {
    document.querySelectorAll(".asp-man").forEach((x) => x.remove()); if (!on) return;
    [["sx", "left", 1], ["dx", "right", -1]].forEach(([k, lato, dir]) => {
      const m = document.createElement("div"); m.className = "asp-man"; m.setAttribute("aria-hidden", "true"); m.style.cssText = `position:fixed;${lato}:0;top:55%;width:14px;height:90px;border-radius:${dir > 0 ? "0 10px 10px 0" : "10px 0 0 10px"};background:var(--accent);opacity:.45;z-index:45;touch-action:none`;
      let x0 = null; m.addEventListener("pointerdown", (e) => { x0 = e.clientX; m.setPointerCapture(e.pointerId); }); m.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = (e.clientX - x0) * dir; x0 = null; if (dx > 50) { if (dir > 0) { const x = document.querySelector("[data-asp-x],.sk-ov [data-bk-x],.sk-ov .mini[aria-label=Chiudi]"); if (x) x.click(); else history.back(); } else if (window.vaiTab) window.vaiTab("home"); } });
      document.body.appendChild(m);
    });
  }
  // «Bordi sicuri» (idea da Edge Touch): i tocchi vicini al bordo dello schermo si ignorano, così non scattano toccando il telefono con il palmo
  ["pointerdown", "click"].forEach((ev) => document.addEventListener(ev, (e) => { if (bordiPx && e.clientX != null && (e.clientX < bordiPx || e.clientX > window.innerWidth - bordiPx) && !(e.target.closest && e.target.closest("#asp-ov"))) { e.stopPropagation(); e.preventDefault(); } }, true));
  const base = () => parseFloat(document.documentElement.style.getPropertyValue("--ts")) || 1; // dimensione scelta nel tema: l'aspetto per area ci si somma
  // v338: «Personalizza tutto» — profilo Sera automatico dopo le 19 (senza salvare niente: si vede e basta), icone, barra in basso, aree di Altro
  const BAR = [["home", "Home"], ["novita", "Notizie"], ["studio", "Studio"], ["archivio", "Cerca"], ["altro", "Altro"]];
  const AL = () => (window.Altro && window.Altro.aree ? window.Altro.aree : []);
  const ordina = (lista, ord) => lista.slice().sort((x, y) => { const i = ord.indexOf(x[0] || x.id), j = ord.indexOf(y[0] || y.id); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
  function effettivo() {
    const a = leggi(), h = new Date().getHours(), slot = h >= 19 || h < 6 ? "s" : h < 13 ? "m" : "p", k = (a.piano || {})[slot] || (slot === "s" && a.autoSera ? "sera" : "");
    if (k && PRESET[k]) { const p = PRESET[k].a; return Object.assign({}, a, p, { ts: Object.assign({}, a.ts, p.ts), d: Object.assign({}, a.d, p.d) }); }
    return a;
  }
  function applica() {
    const a = effettivo();
    if (!stile) { stile = document.createElement("style"); stile.id = "asp-st"; document.head.appendChild(stile); }
    const b = base(), css = []; ultimaBase = b;
    // il tab «cerca» e «archivio» hanno questo nome nell'attributo data-tab del corpo della pagina
    for (const [k] of AREE) {
      const f = +a.ts[k] || 1, d = +a.d[k] || 1; if (f === 1 && d === 1) continue;
      css.push(`body[data-tab="${k}"]{${f !== 1 ? `--ts:${(b * f).toFixed(3)};` : ""}${d !== 1 ? `--d:${d};` : ""}}`);
    }
    let tema = {}; try { tema = JSON.parse(localStorage.getItem("tema") || "{}"); } catch (e) { /* tema di base */ }
    const sat = Math.min(tema.s || 72, 85), n = Math.min(tema.s || 72, 40), H = (h, x, l) => `hsl(${h} ${Math.round(x)}% ${l}%)`;
    for (const [k] of AREE) {
      const h = a.col && a.col[k]; if (h == null) continue;
      css.push(`body[data-tab="${k}"]{--accent:${H(h, sat, 42)};--brand:${H(h, sat, 42)};--ink-accent:${H(h, sat, 38)};--accent-soft:${H(h, n * 0.9, 88)}}`);
      css.push(`html.sc body[data-tab="${k}"]{--accent:${H(h, sat, 74)};--brand:${H(h, sat, 74)};--ink-accent:${H(h, sat, 74)};--accent-soft:${H(h, n * 0.7, 24)};--on-accent:${H(h, 45, 12)}}`);
    }
    if (a.sez && a.sez !== 3) css.push(`.ass-sez{grid-template-columns:repeat(${a.sez},1fr)!important}`);
    if (a.sezt && a.sezt !== 1) css.push(`.ass-sez-b small{font-size:calc(13px*var(--ts,1)*${a.sezt})!important}.ass-sez-b span .ie{width:${Math.round(22 * a.sezt)}px!important;height:${Math.round(22 * a.sezt)}px!important}.ass-sez-b{min-height:${Math.round(64 * a.sezt)}px!important}`);
    if (a.ico && a.ico !== 1) css.push(`.ic.ie{width:${(1.15 * a.ico).toFixed(2)}em!important;height:${(1.15 * a.ico).toFixed(2)}em!important}.bottom button .ic,.bottom button svg{width:${Math.round(24 * a.ico)}px!important;height:${Math.round(24 * a.ico)}px!important}.bottom button span{font-size:${Math.round(22 * a.ico)}px}.al-ico svg{width:${Math.round(26 * a.ico)}px;height:${Math.round(26 * a.ico)}px}`);
    ordina(BAR, a.bord).forEach(([k], i) => { if (a.bord.length) css.push(`.bottom button[data-tab="${k}"]{order:${i}}`); });
    (a.boff || []).filter((k) => k !== "altro").forEach((k) => css.push(`.bottom button[data-tab="${k}"]{display:none!important}`));
    if (a.sp) css.push(`.ic,.ico,.ic.ie{stroke-width:${a.sp}!important}`);
    if (a.isola === false) css.push(`.bottom{left:0!important;right:0!important;bottom:0!important;border-radius:0!important;max-width:none!important;border-top:1px solid var(--line)!important;padding-bottom:calc(6px + env(safe-area-inset-bottom))!important}`);
    if (a.contr) css.push(`:root{--mute:var(--ink)!important;--line:color-mix(in srgb,var(--ink) 45%,transparent)!important}.card,.pcard,.hm-w,.ass-riga{border:1.5px solid var(--ink)!important}`);
    if (a.vel === "v") css.push(`*,*::before,*::after{transition-duration:.12s!important;animation-duration:.15s!important}`);
    if (a.vel === "l") css.push(`*,*::before,*::after{transition-duration:.55s!important;animation-duration:.7s!important}`);
    if (a.barH != null) css.push(`.bottom{background:hsl(${a.barH} 50% 30%)!important}.bottom button,.bottom button.on{color:#fff!important}.bottom button.on{background:hsl(${a.barH} 50% 42%)!important}`);
    if (a.fermo) css.push(`*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}`);
    if (a.mano) css.push(`main{padding-top:32vh!important}`);
    if (a.sf === "grad") css.push(`body{background-image:linear-gradient(165deg,var(--accent-soft),var(--bg) 55%)!important;background-attachment:fixed}`);
    if (a.sf === "foto") { let u = ""; try { u = localStorage.getItem("aspetto_sf") || ""; } catch (e) { u = ""; } if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u)) css.push(`body{background-image:linear-gradient(color-mix(in srgb,var(--bg) 86%,transparent),color-mix(in srgb,var(--bg) 86%,transparent)),url("${u}")!important;background-size:cover!important;background-attachment:fixed!important}`); }
    if (a.cols && a.cols !== 3) css.push(`.hm-griglia{grid-template-columns:repeat(${a.cols},1fr)!important}`);
    bordiPx = a.bordi || 0; rete(a.rete); maniglie(a.gesti);
    if (a.fw) css.push(`h1,h2,h3,h4,.qui-t b,.cmd-k b,.hm-w>h3{font-weight:${a.fw}!important}`); if (a.num) css.push(`body{font-variant-numeric:tabular-nums lining-nums}.cmd-k b,.kpi b,.hm-w b,time,output{font-family:ui-monospace,"SF Mono","Roboto Mono",Consolas,monospace!important;letter-spacing:-.02em}`);
    const fx = FONT.find((f) => f[0] === a.fnt); if (fx && fx[2]) css.push(`body,button,input,textarea,select{font-family:${fx[2]}!important}`);
    if (a.trasp && a.trasp < 1) css.push(`body.asp-tr .card,body.asp-tr .pcard,body.asp-tr .hm-w,body.asp-tr .ass-riga,body.asp-tr .al-tile,body.asp-tr .cmd-hero{background-color:color-mix(in srgb,var(--card) ${Math.round(a.trasp * 100)}%,transparent)!important;backdrop-filter:blur(10px)}`);
    document.body.classList.toggle("asp-tr", !!(a.trasp && a.trasp < 1));
    stile.textContent = css.join("\n");
    const r = document.documentElement.style; if (a.r !== 1) { r.setProperty("--r", Math.round(26 * a.r) + "px"); r.setProperty("--r2", Math.round(20 * a.r) + "px"); } else { r.removeProperty("--r"); r.removeProperty("--r2"); }
    document.body.classList.toggle("asp-classico", !!a.cls); document.body.classList.toggle("nat-on", a.nat !== false); document.body.classList.toggle("asp-amoled", !!a.amoled); document.body.classList.toggle("lp-on", a.lp !== false && a.nat !== false); document.body.classList.toggle("asp-nolab", a.lab === false); document.body.classList.toggle("asp-barc", a.bar === "compatta");
  }
  function importa(txt) { try { const m = String(txt || "").trim().match(/^SAI1:([A-Za-z0-9+/=]+)$/); if (!m) throw new Error("x"); const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); if (!o || typeof o !== "object" || !o.ts) throw new Error("x"); salva(Object.assign(VUOTO(), o)); applica(); S2.msg = "Impostazioni importate."; } catch (e) { S2.msg = "Il testo non è valido: deve iniziare con SAI1:"; } render(); }
  async function foto(file) { const b = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.6); }
  function chiudi() { const o = $("#asp-ov"); if (o) o.remove(); }
  function render() {
    const o = $("#asp-ov"); if (!o) return; const a = leggi();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Personalizza tutto</b><button class="mini" data-asp-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Regola come vuoi vedere l'app. Il cambiamento si vede subito. Nessuna funzione viene tolta.</p>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Profili</b><div class="hm-es">${Object.entries(PRESET).map(([k, v]) => `<button class="chip" data-asp-prof="${k}">${v.n}</button>`).join("")}${localStorage.getItem("aspetto_mio") ? '<button class="chip" data-asp-prof="mio">Il mio</button>' : ""}<button class="chip" data-asp-salvamio>Salva questo come «Il mio»</button></div></div>
      ${AREE.map(([k, n]) => `<div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>${n}</b>
        <label class="ass-nota">Testo <input type="range" min="0.85" max="1.4" step="0.05" value="${+a.ts[k] || 1}" data-asp-ts="${k}" style="width:100%"> <small>${Math.round((+a.ts[k] || 1) * 100)}%</small></label>
        <div class="hm-es" aria-label="Colore">${SW.map(([t, h]) => `<button class="chip${a.col && a.col[k] === h ? " on" : ""}" data-asp-col="${k}" data-h="${h}" style="border-left:6px solid hsl(${h} 70% 45%)">${t}</button>`).join("")}<button class="chip${a.col && a.col[k] != null ? "" : " on"}" data-asp-col="${k}" data-h="">Come il tema</button></div>
        <div class="hm-es">${DENS.map(([v, t]) => `<button class="chip${(+a.d[k] || 1) === v ? " on" : ""}" data-asp-d="${k}" data-v="${v}">${t}</button>`).join("")}</div></div>`).join("")}
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Griglia dei tasti dello Studio</b>
        <div class="hm-es">${[2, 3, 4, 5].map((n) => `<button class="chip${(a.sez || 3) === n ? " on" : ""}" data-asp-sez="${n}">${n} per riga</button>`).join("")}</div>
        <div class="hm-es">${[[0.85, "Piccoli"], [1, "Normali"], [1.2, "Grandi"]].map(([v, t]) => `<button class="chip${(a.sezt || 1) === v ? " on" : ""}" data-asp-sezt="${v}">${t}</button>`).join("")}</div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Carattere</b><div class="hm-es">${FONT.map(([v, t]) => `<button class="chip${(a.fnt || "") === v ? " on" : ""}" data-asp-fnt="${v}">${t}</button>`).join("")}</div>
        <small class="ass-nota">Titoli: <span class="hm-es" style="display:inline-flex">${[[0, "Normali"], [500, "Leggeri"], [600, "Medi"], [700, "Marcati"]].map(([v, t]) => `<button class="chip${(a.fw || 0) === v ? " on" : ""}" data-asp-fw="${v}">${t}</button>`).join("")}</span> · <button class="chip${a.num ? " on" : ""}" data-asp-num>Numeri tecnici</button></small></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Angoli dei riquadri</b>
        <label class="ass-nota"><input type="range" min="0.2" max="1.4" step="0.1" value="${a.r}" data-asp-r style="width:100%"> <small>${a.r < 0.5 ? "quasi dritti" : a.r > 1.1 ? "molto tondi" : "normali"}</small></label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Sposta e ridimensiona i blocchi</b><small class="ass-nota">Scegli una schermata: i blocchi si spostano, si ingrandiscono, si rimpiccioliscono o si nascondono.</small>
        <div class="hm-es"><button class="chip" data-mod-entra="novita">Notizie</button><button class="chip" data-mod-entra="archivio">Cerca</button><button class="chip" data-mod-entra="studio">Studio</button></div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Dimensione delle icone</b>
        <label class="ass-nota"><input type="range" min="0.8" max="1.5" step="0.1" value="${a.ico || 1}" data-asp-ico style="width:100%"> <small>${Math.round((a.ico || 1) * 100)}%</small></label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Barra in basso: ordine e voci</b>
        ${ordina(BAR, a.bord).map(([k, n], i, L) => `<div class="hm-pr"><span>${n}</span><span><button class="mini" data-asp-bar="${k}:-1"${i ? "" : " disabled"}>↑</button><button class="mini" data-asp-bar="${k}:1"${i < L.length - 1 ? "" : " disabled"}>↓</button>${k === "altro" ? "" : `<button class="mini${(a.boff || []).includes(k) ? " on" : ""}" data-asp-barh="${k}">${(a.boff || []).includes(k) ? "Nascosta" : "Visibile"}</button>`}</span></div>`).join("")}
        <small class="ass-nota">«Altro» resta sempre: da lì si arriva a tutto.</small></div>
      ${AL().length ? `<div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Aree di «Altro»: ordine e visibilità</b>
        ${ordina(AL(), a.alOrd).map((x, i, L) => `<div class="hm-pr"><span>${esc(x.nome)}</span><span><button class="mini" data-asp-al="${x.id}:-1"${i ? "" : " disabled"}>↑</button><button class="mini" data-asp-al="${x.id}:1"${i < L.length - 1 ? "" : " disabled"}>↓</button><button class="mini${(a.alOff || []).includes(x.id) ? " on" : ""}" data-asp-alh="${x.id}">${(a.alOff || []).includes(x.id) ? "Nascosta" : "Visibile"}</button></div>`).join("")}
        <small class="ass-nota">Le aree nascoste si trovano comunque con la ricerca di «Altro».</small></div>` : ""}
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Modalità automatiche (come Routines+)</b>
        ${[["m", "Mattina (6-13)"], ["p", "Pomeriggio (13-19)"], ["s", "Sera e notte (19-6)"]].map(([k, n]) => `<label class="ass-nota">${n} <select class="ass-in" data-asp-piano="${k}"><option value="">nessun cambio</option>${Object.entries(PRESET).map(([pk, pv]) => `<option value="${pk}"${((a.piano || {})[k] || (k === "s" && a.autoSera ? "sera" : "")) === pk ? " selected" : ""}>${pv.n}</option>`).join("")}</select></label>`).join("")}</div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Icone: spessore del tratto</b><div class="hm-es">${[[0, "Normale"], [1.2, "Sottile"], [2.4, "Spesso"]].map(([v, t]) => `<button class="chip${(a.sp || 0) === v ? " on" : ""}" data-asp-sp="${v}">${t}</button>`).join("")}</div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Comandi e schermo</b>
        <label class="ass-chk"><input type="checkbox" data-asp-isola${a.isola === false ? "" : " checked"}> Barra in basso staccata dai bordi (isola)</label>
        <label class="ass-chk"><input type="checkbox" data-asp-mano${a.mano ? " checked" : ""}> Modalità una mano: il contenuto parte più in basso</label>
        <label class="ass-chk"><input type="checkbox" data-asp-contr${a.contr ? " checked" : ""}> Contrasto alto</label>
        <label class="ass-chk"><input type="checkbox" data-asp-fermo${a.fermo ? " checked" : ""}> Niente animazioni</label>
        <div class="hm-es"><small class="ass-nota">Bordi sicuri (tocchi ignorati vicino ai lati):</small>${[[0, "No"], [12, "Stretti"], [24, "Larghi"]].map(([v, t]) => `<button class="chip${(a.bordi || 0) === v ? " on" : ""}" data-asp-bordi="${v}">${t}</button>`).join("")}</div>
        <div class="hm-es"><small class="ass-nota">Tasti rapidi della Home per riga:</small>${[[0, "Normale"], [2, "2"], [4, "4"], [5, "5"]].map(([v, t]) => `<button class="chip${(a.cols || 0) === v ? " on" : ""}" data-asp-cols="${v}">${t}</button>`).join("")}</div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Velocità delle animazioni</b><div class="hm-es">${[["v", "Veloci"], ["", "Normali"], ["l", "Lente"]].map(([v, t]) => `<button class="chip${(a.vel || "") === v ? " on" : ""}" data-asp-vel="${v}">${t}</button>`).join("")}</div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Colore della barra in basso</b><div class="hm-es">${SW.map(([t, h]) => `<button class="chip${a.barH === h ? " on" : ""}" data-asp-barh2="${h}" style="border-left:6px solid hsl(${h} 70% 40%)">${t}</button>`).join("")}<button class="chip${a.barH == null ? " on" : ""}" data-asp-barh2="">Come il tema</button></div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Extra</b>
        <label class="ass-chk"><input type="checkbox" data-asp-rete${a.rete ? " checked" : ""}> Indicatore di rete in alto (tipo e velocità)</label>
        <label class="ass-chk"><input type="checkbox" data-asp-amoled${a.amoled ? " checked" : ""}> Nero puro (AMOLED) nel tema scuro: risparmia batteria sullo schermo OLED</label>
        <label class="ass-nota">Trasparenza delle schede: ${Math.round((a.trasp || 1) * 100)}% <input type="range" min="0.5" max="1" step="0.05" value="${a.trasp || 1}" data-asp-trasp style="width:100%"></label>
        <label class="ass-chk"><input type="checkbox" data-asp-drag${localStorage.getItem("trascina_off") === "true" ? "" : " checked"}> Trascinamento: tieni premuto e trascina per spostare riquadri, tessere e icone</label>
        <label class="ass-chk"><input type="checkbox" data-asp-lp${a.lp !== false ? " checked" : ""}> Menu a pressione lunga (tieni premuto su un elemento: azioni e «Personalizza»)</label>
        <label class="ass-nota">Durata della pressione: ${a.lpms || 550} ms <input type="range" min="300" max="1200" step="50" value="${a.lpms || 550}" data-asp-lpms style="width:100%"></label>
        <button class="chip" data-gs-apri>Gesti, effetti e badge…</button> <button class="chip" data-asp-lpreg>Regole per elemento (${Object.keys((window.Pressione && Pressione.reg()) || {}).length})</button>
        <label class="ass-chk"><input type="checkbox" data-asp-gesti${a.gesti ? " checked" : ""}> Maniglie ai bordi: sinistra = Indietro, destra = Home</label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Condividi le tue impostazioni (come le Routines)</b>
        <div class="hm-es"><button class="chip" data-asp-copia>Copia come testo</button><button class="chip" data-asp-incolla>Incolla da testo</button></div>${S2.msg ? `<small class="ass-nota">${esc(S2.msg)}</small>` : ""}</div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Sfondo</b><div class="hm-es">${[["", "Tinta unita"], ["grad", "Sfumatura"], ["foto", "Mia foto"]].map(([v, t]) => `<button class="chip${(a.sf || "") === v ? " on" : ""}" data-asp-sf="${v}">${t}</button>`).join("")}</div>
        <label class="ass-nota">Scegli la foto <input type="file" accept="image/*" data-asp-foto></label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Stile delle schede</b><label class="ass-chk"><input type="checkbox" data-asp-cls${a.cls ? " checked" : ""}> Stile classico (schede come prima)</label><label class="ass-chk"><input type="checkbox" data-asp-nat${a.nat !== false ? " checked" : ""}> Comportamento da app Android: il testo non si seleziona con la pressione lunga (restano selezionabili campi, chat e documenti) e il pizzico ingrandisce solo mappe, 3D e documenti</label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Barra in basso</b>
        <label class="ass-chk"><input type="checkbox" data-asp-lab${a.lab === false ? "" : " checked"}> Mostra le scritte sotto le icone</label>
        <label class="ass-chk"><input type="checkbox" data-asp-barc${a.bar === "compatta" ? " checked" : ""}> Barra più bassa (compatta)</label></div>
      <div class="ass-az"><button class="mini" data-asp-reset>Ripristina il predefinito</button><button class="mini on" data-asp-x>Fatto</button></div></div>`;
  }
  function apri() { let o = $("#asp-ov"); if (!o) { o = document.createElement("div"); o.id = "asp-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); document.body.appendChild(o); } render(); }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-aspetto],#asp-ov [data-asp-x],#asp-ov [data-asp-d],#asp-ov [data-asp-reset],#asp-ov [data-asp-fw],#asp-ov [data-asp-drag],#asp-ov [data-asp-num],#asp-ov [data-asp-col],#asp-ov [data-asp-prof],#asp-ov [data-asp-salvamio],#asp-ov [data-asp-sez],#asp-ov [data-asp-sezt],#asp-ov [data-asp-fnt],#asp-ov [data-asp-vel],#asp-ov [data-asp-barh2],#asp-ov [data-asp-copia],#asp-ov [data-asp-incolla],#asp-ov [data-asp-sp],#asp-ov [data-asp-bordi],#asp-ov [data-asp-cols],#asp-ov [data-asp-sf],#asp-ov [data-asp-bar],#asp-ov [data-asp-barh],#asp-ov [data-asp-al],#asp-ov [data-asp-alh]"); if (!t) return;
    if (t.matches("[data-aspetto]")) { apri(); return; }
    if (t.matches("[data-asp-x]")) { chiudi(); return; }
    const a = leggi();
    if (t.matches("[data-asp-reset]")) { localStorage.removeItem("trascina_off"); localStorage.removeItem("aspetto"); localStorage.removeItem("aspetto_sf"); localStorage.removeItem("home_sz"); localStorage.removeItem("home_sc"); if (window.Pressione) Pressione.ripristinaTutte(); localStorage.removeItem("gesti_cfg"); if (window.Gesti) Gesti.applica(); applica(); render(); if (window.aggiornaHome) window.aggiornaHome(); return; }
    if (t.matches("[data-asp-col]")) { a.col = a.col || {}; if (t.dataset.h === "") delete a.col[t.dataset.aspCol]; else a.col[t.dataset.aspCol] = +t.dataset.h; salva(a); applica(); render(); return; }
    const mv = (arr, tutti, id, dir) => { const L = ordina(tutti.map((x) => (Array.isArray(x) ? x : [x.id])), arr).map((x) => x[0]); const i = L.indexOf(id), j = i + dir; if (i < 0 || j < 0 || j >= L.length) return arr; [L[i], L[j]] = [L[j], L[i]]; return L; };
    if (t.matches("[data-asp-bar]")) { const [k, d] = t.dataset.aspBar.split(":"); a.bord = mv(a.bord, BAR, k, +d); salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-barh]")) { const k = t.dataset.aspBarh; a.boff = (a.boff || []).includes(k) ? a.boff.filter((x) => x !== k) : (a.boff || []).concat(k); salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-al]")) { const [k, d] = t.dataset.aspAl.split(":"); a.alOrd = mv(a.alOrd, AL(), k, +d); salva(a); render(); return; }
    if (t.matches("[data-asp-alh]")) { const k = t.dataset.aspAlh; a.alOff = (a.alOff || []).includes(k) ? a.alOff.filter((x) => x !== k) : (a.alOff || []).concat(k); salva(a); render(); return; }
    if (t.matches("[data-asp-vel]")) { a.vel = t.dataset.aspVel; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-barh2]")) { a.barH = t.dataset.aspBarh2 === "" ? null : +t.dataset.aspBarh2; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-copia]")) { const txt = "SAI1:" + btoa(unescape(encodeURIComponent(JSON.stringify(a)))); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { S2.msg = "Copiato: incollalo dove vuoi (anche su un altro telefono)."; render(); }).catch(() => { S2.msg = "Non riesco a copiare; riprova."; render(); }); return; }
    if (t.matches("[data-asp-incolla]")) { (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then((x) => { importa(x); }).catch(() => { S2.msg = "Il telefono non lascia leggere gli appunti: usa «Incolla» qui sotto."; render(); }); return; }
    if (t.matches("[data-asp-sp]")) { a.sp = +t.dataset.aspSp; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-bordi]")) { a.bordi = +t.dataset.aspBordi; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-cols]")) { a.cols = +t.dataset.aspCols; salva(a); applica(); render(); if (window.aggiornaHome) window.aggiornaHome(); return; }
    if (t.matches("[data-asp-sf]")) { a.sf = t.dataset.aspSf; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-drag]")) { if (t.checked) localStorage.removeItem("trascina_off"); else localStorage.setItem("trascina_off", "true"); return; }
    if (t.matches("[data-asp-fw]")) { a.fw = +t.dataset.aspFw; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-num]")) { a.num = !a.num; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-fnt]")) { a.fnt = t.dataset.aspFnt; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-sez]")) { a.sez = +t.dataset.aspSez; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-sezt]")) { a.sezt = +t.dataset.aspSezt; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-salvamio]")) { localStorage.setItem("aspetto_mio", JSON.stringify(a)); render(); return; }
    if (t.matches("[data-asp-prof]")) { const k = t.dataset.aspProf; let v; try { v = k === "mio" ? JSON.parse(localStorage.getItem("aspetto_mio")) : PRESET[k].a; } catch (x) { v = null; } if (v) { salva(Object.assign(VUOTO(), v)); applica(); render(); } return; }
    if (t.matches("[data-asp-d]")) { a.d[t.dataset.aspD] = +t.dataset.v; salva(a); applica(); render(); }
  });
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#asp-ov")) return; const a = leggi();
    if (t.dataset.aspTs) { a.ts[t.dataset.aspTs] = +t.value; salva(a); applica(); const s = t.parentElement.querySelector("small"); if (s) s.textContent = Math.round(+t.value * 100) + "%"; }
    else if ("aspR" in t.dataset) { a.r = +t.value; salva(a); applica(); }
    else if ("aspIco" in t.dataset) { a.ico = +t.value; salva(a); applica(); }
    else if ("aspLpms" in t.dataset) { a.lpms = +t.value; salva(a); }
    else if ("aspTrasp" in t.dataset) { a.trasp = +t.value; salva(a); applica(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#asp-ov")) return; const a = leggi();
    if ("aspLab" in t.dataset) { a.lab = t.checked; salva(a); applica(); }
    else if ("aspBarc" in t.dataset) { a.bar = t.checked ? "compatta" : "normale"; salva(a); applica(); }
    else if ("aspPiano" in t.dataset) { a.piano = Object.assign({}, a.piano, { [t.dataset.aspPiano]: t.value }); if (t.dataset.aspPiano === "s") a.autoSera = false; salva(a); applica(); }
    else if ("aspRete" in t.dataset) { a.rete = t.checked; salva(a); applica(); }
    else if ("aspGesti" in t.dataset) { a.gesti = t.checked; salva(a); applica(); }
    else if ("aspIsola" in t.dataset) { a.isola = t.checked; salva(a); applica(); }
    else if ("aspMano" in t.dataset) { a.mano = t.checked; salva(a); applica(); }
    else if ("aspContr" in t.dataset) { a.contr = t.checked; salva(a); applica(); }
    else if ("aspFermo" in t.dataset) { a.fermo = t.checked; salva(a); applica(); }
    else if ("aspFoto" in t.dataset && t.files && t.files[0]) { foto(t.files[0]).then((u) => { try { localStorage.setItem("aspetto_sf", u); a.sf = "foto"; salva(a); applica(); render(); } catch (x) { /* memoria piena */ } }).catch(() => {}); }
    else if ("aspIco" in t.dataset || "aspLpms" in t.dataset || "aspTrasp" in t.dataset) render();
    else if ("aspCls" in t.dataset) { a.cls = t.checked; salva(a); applica(); }
    else if ("aspNat" in t.dataset) { a.nat = t.checked; salva(a); applica(); }
    else if ("aspAmoled" in t.dataset) { a.amoled = t.checked; salva(a); applica(); }
    else if ("aspLp" in t.dataset) { a.lp = t.checked; salva(a); applica(); document.body.classList.toggle("lp-on", a.lp !== false && a.nat !== false); }
    else if ("aspR" in t.dataset) render();
  });
  // il tema può cambiare la dimensione base del testo: si riapplica
  try { new MutationObserver(() => { if (base() !== ultimaBase) applica(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] }); } catch (e) { /* senza osservatore si riapplica ai cambi di area */ }
  window.Aspetto = { importa, salva, altro: () => { const a = leggi(); return { ord: a.alOrd || [], off: a.alOff || [] }; }, apri, chiudi, applica, leggi };
  applica();
})();
