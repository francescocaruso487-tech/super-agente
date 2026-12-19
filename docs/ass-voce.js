/* Lettore a voce e voce dell'Assistente (lettura ad alta voce, Piper, voce del telefono)
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssVoce = (ctx) => {
  const { FIGURE, get, put, A, salvaLista, msgsDi, pratica, compila, aggiorna, eDoc, VI, GVOCI, pulisciVoce, voceIt, audioGemini, nomeFig } = ctx;
  // ---------- LETTORE: una frase alla volta, con segno, pausa/riprendi, si ferma se esci dalla chat ----------
  // L = lettura in corso: { x:{testo,id,fig}, pid, mi, u:[{t,riga}], k, modo:"tel"|"gem", stato:"play"|"pausa"|"prep", tok, fine(), gem:{buf,pos,t0,src,dur,cum} }
  let L = null;
  const normT = (s) => String(s || "").toLowerCase().replace(/\{\{[^}]+\}\}/g, " ").replace(/[*_#>`\[\]()|]+/g, " ").replace(/^\s*(?:[-•]|\d+[.)])\s+/, "").replace(/[^a-zà-ÿ0-9]+/g, " ").trim();
  function unita(testo) {
    const out = [];
    String(testo || "").split(/\n+/).forEach((riga) => { const r = riga.trim(); if (!r) return;
      const fr = (r.match(/[^.!?;]+(?:[.!?;]+|$)\s*/g) || [r]).reduce((a, x) => { const l = a[a.length - 1]; if (l !== undefined && (l + x).length < 180) a[a.length - 1] = l + x; else a.push(x); return a; }, []);
      fr.forEach((f) => { const v = pulisciVoce(f); if (v.replace(/[^\wà-ÿ]/g, "").length > 1) out.push({ t: v, riga: r }); }); });
    return out;
  }
  // il blocco (paragrafo, punto dell'elenco) del messaggio che si sta leggendo
  function bloccoDi(u) {
    if (!L || L.mi == null || A.aperta !== L.pid || document.body.dataset.tab !== "studio") return null;
    const bub = document.querySelector(`#studio-box .ass-a[data-mi="${L.mi}"]`); if (!bub) return null;
    const n = normT(u.riga), keys = [n.slice(0, 26), n.slice(-26)].filter((k) => k.length > 6);
    const els = [...bub.querySelectorAll("p,li,h1,h2,h3,h4,h5,td,blockquote")].filter((e) => !e.querySelector("p,li"));
    return els.find((e) => { const z = normT(e.textContent); return keys.some((k) => z.includes(k)); }) || null;
  }
  function segna(scorri = true) {
    document.querySelectorAll("#studio-box .ass-leggo").forEach((e) => e.classList.remove("ass-leggo"));
    if (!L || !L.u.length) return; const u = L.u[Math.min(L.k, L.u.length - 1)], el = bloccoDi(u);
    const bar = $("#ass-lbar"); if (bar) { const t = bar.querySelector(".ass-lbar-t"), pr = bar.querySelector(".ass-lbar-p i"), pl = bar.querySelector("[data-ass-lplay]"); if (t) t.textContent = L.stato === "pausa" ? "⏸ In pausa" : L.stato === "prep" ? "⏳ Preparo la voce" : "🔊 Leggo"; if (pr) pr.style.width = Math.round((L.k / Math.max(1, L.u.length)) * 100) + "%"; if (pl) { pl.textContent = L.stato === "pausa" ? "▶️" : "⏸"; pl.setAttribute("aria-label", L.stato === "pausa" ? "Riprendi" : "Pausa"); } }
    { const vn = document.querySelector(`#studio-box .ass-a[data-mi="${L.mi}"] .ass-vn`); if (vn) { const ii = vn.querySelector("i"), bb = vn.querySelector(".ass-vn-b"); vn.classList.add("qui"); if (ii) ii.style.width = Math.round((L.k / Math.max(1, L.u.length)) * 100) + "%"; if (bb) bb.textContent = L.stato === "pausa" ? "▶" : "⏸"; } }
    if (!el) return; el.classList.add("ass-leggo");
    if (scorri && L.stato === "play" && Date.now() - ctx.V.mano > 6000) { const r = el.getBoundingClientRect(), basso = window.innerHeight - 190; if (r.top < altoLettore() || r.bottom > basso) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  // ---------- IL LETTORE IN ALTO (come gli audio di WhatsApp): chi parla, chi l'ha chiamato, chi aspetta ----------
  // sta fuori dalla scheda (che ha un'animazione) così resta davvero fermo in alto mentre scorri
  function lettoreInAlto() { let d = document.getElementById("ass-lettore"); if (!d) { d = document.createElement("div"); d.id = "ass-lettore"; document.body.appendChild(d); } const c = d.firstElementChild; d.innerHTML = barraLettura(); if (c && d.firstElementChild) d.firstElementChild.style.animation = "none"; } // l'entrata animata solo la prima volta
  function barraLettura() {
    // v206 REGOLA 3: niente riquadro grande. Solo mentre un audio suona (o è in pausa) c'è una striscia sottile: chi parla, ⏸/▶, ✕
    const pid = A.aperta; if (!pid || !L || L.pid !== pid) return "";
    const M = msgsDi(pid), m = L.mi != null ? M[L.mi] || {} : {}, f = FIGURE.find((x) => x.id === (L.x.fig || m.fig)) || { ic: "🤖", nome: "Assistente" };
    const chi = m.sintesi ? (m.verbale ? "📝 Verbale" : m.riu ? "🤝 Sintesi della riunione" : "🧭 Quadro finale") : esc(f.nome);
    return `<div class="ass-lbar ass-lbar-mini" id="ass-lbar"><div class="ass-lbar-p"><i style="width:${Math.round((L.k / Math.max(1, L.u.length)) * 100)}%"></i></div><div class="ass-lbar-h"><button class="mini ass-lplay" data-ass-lplay aria-label="${L.stato === "pausa" ? "Riprendi" : "Pausa"}">${L.stato === "pausa" ? "▶️" : "⏸"}</button><span class="ass-lbar-n" data-ass-lvai><b>${f.ic} ${chi}</b><small class="ass-lbar-t">${L.stato === "pausa" ? "⏸ In pausa" : L.stato === "prep" ? "⏳ Preparo la voce" : "🔊 Leggo"}</small></span><button class="mini" data-ass-lstop aria-label="Ferma l'audio">✕</button></div></div>`;
  }
  // voce del telefono: una frase alla volta (così si può mettere in pausa e riprendere dal punto giusto)
  function parlaDa() {
    if (!L || L.stato !== "play" || L.modo !== "tel") return; const tok = ++L.tok;
    if (L.k >= L.u.length) { finisci(); return; }
    if (!("speechSynthesis" in window)) { finisci(); return; }
    const u = new SpeechSynthesisUtterance(L.u[L.k].t), v = voceIt(), vel = VI().vel; u.lang = "it-IT"; if (v) u.voice = v; u.rate = vel;
    let fatto = false; const dopo = () => { if (fatto || !L || tok !== L.tok) return; fatto = true; L.k++; segna(); parlaDa(); };
    u.onend = dopo; u.onerror = (e) => { if (e && (e.error === "interrupted" || e.error === "canceled")) return; dopo(); };
    setTimeout(dopo, (L.u[L.k].t.length * 80) / vel + 3500); // alcuni telefoni non avvisano la fine
    segna(); speechSynthesis.speak(u);
  }
  // voce Gemini: un unico audio, il segno avanza con il tempo
  function gemPlay() {
    const g = L.gem; try { ctx.V.ctx = ctx.V.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.V.ctx.state === "suspended") ctx.V.ctx.resume(); } catch (e) { L.modo = "tel"; parlaDa(); return; }
    const src = ctx.V.ctx.createBufferSource(), rate = Math.min(1.25, Math.max(0.85, VI().vel)); src.buffer = g.buf; src.playbackRate.value = rate;
    const gn = ctx.V.ctx.createGain(); src.connect(gn); gn.connect(uscitaAudio()); src.gain = gn; avviaMedia();
    const tok = ++L.tok; src.onended = () => { if (L && tok === L.tok && L.stato === "play") finisci(); };
    g.src = src; g.t0 = ctx.V.ctx.currentTime; g.rate = rate; ctx.V.src = src; src.start(0, Math.min(g.pos, g.dur - 0.05));
  }
  // l'audio passa da un elemento <audio> vero: così a schermo bloccato il telefono lo lascia andare (come una musica)
  function uscitaAudio() {
    try {
      if (!ctx.V.dest && ctx.V.ctx.createMediaStreamDestination) { ctx.V.dest = ctx.V.ctx.createMediaStreamDestination(); ctx.V.el = new Audio(); ctx.V.el.srcObject = ctx.V.dest.stream; ctx.V.el.setAttribute("playsinline", ""); }
      if (ctx.V.dest) return ctx.V.dest;
    } catch (e) { ctx.V.dest = null; }
    return ctx.V.ctx.destination;
  }
  function avviaMedia() {
    try {
      if (ctx.V.el) ctx.V.el.play().catch(() => {});
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: "Studio: lettura", artist: "Super Agente" });
        navigator.mediaSession.setActionHandler("pause", () => pausaLettura());
        navigator.mediaSession.setActionHandler("play", () => riprendiLettura());
        navigator.mediaSession.setActionHandler("stop", () => zitto());
      }
    } catch (e) {}
  }
  function gemPos() { const g = L && L.gem; if (!g) return 0; return L.stato === "play" && g.src ? g.pos + (ctx.V.ctx.currentTime - g.t0) * g.rate : g.pos; }
  function gemFerma() { const g = L && L.gem; if (!g || !g.src) return; g.pos = gemPos(); L.tok++; stopMorbido(g.src); g.src = null; ctx.V.src = null; }
  function stopMorbido(src) { try { const t = ctx.V.ctx.currentTime; if (src.gain) { src.gain.gain.setValueAtTime(src.gain.gain.value, t); src.gain.gain.linearRampToValueAtTime(0, t + 0.04); } src.stop(t + 0.05); } catch (e) { try { src.stop(); } catch (e2) {} } }
  const kDaPos = (pos) => { const g = L.gem, f = pos / g.dur * g.cum[g.cum.length - 1]; let k = g.cum.findIndex((c) => c > f); return k < 0 ? L.u.length - 1 : k; };
  const posDaK = (k) => { const g = L.gem, tot = g.cum[g.cum.length - 1]; return k <= 0 ? 0 : (g.cum[k - 1] / tot) * g.dur; };
  setInterval(() => { if (L && L.modo === "gem" && L.stato === "play") { const k = kDaPos(gemPos()); if (k !== L.k) { L.k = k; segna(); } } }, 250);
  function finisci() { if (!L) return; const f = L.fine; L = null; segna(false); if (f) f(); if (!ctx.V.coda.length && !ctx.V.fronte[A.aperta]) { const b = $("#ass-lbar"); if (b) b.remove(); } }
  function riproduci(x, gen) {
    return new Promise(async (ok) => {
      const m = /^(.+):(\d+)$/.exec(x.id || "");
      L = { x, pid: m ? m[1] : A.aperta, mi: m ? +m[2] : null, u: unita(x.testo), k: 0, modo: "tel", stato: ctx.V.rec || x.pausa ? "pausa" : "prep", tok: 0, fine: ok };
      if (!L.u.length) { finisci(); return; }
      if (A.aperta === L.pid) { aggiorna(); if (L.mi != null) portaInVista(L.mi); }
      const a = await audioGemini(x.testo, x.fig);
      if (gen !== ctx.V.gen || !L || L.x !== x) return ok();
      if (a) { const buf = (() => { try { ctx.V.ctx = ctx.V.ctx || new (window.AudioContext || window.webkitAudioContext)(); const b = ctx.V.ctx.createBuffer(1, a.f32.length, a.rate); b.getChannelData(0).set(a.f32); return b; } catch (e) { return null; } })();
        if (buf) { let s = 0; L.modo = "gem"; L.gem = { buf, pos: 0, dur: buf.duration, cum: L.u.map((u) => (s += u.t.length + 2)) }; } }
      if (L.stato === "prep") L.stato = "play";
      segna(); if (L.stato === "play") L.modo === "gem" ? gemPlay() : parlaDa();
    });
  }
  async function scorriCoda() {
    if (ctx.V.occupato) return; ctx.V.occupato = true; const gen = ctx.V.gen;
    while (ctx.V.coda.length && gen === ctx.V.gen) { const x = ctx.V.coda.shift(); ctx.V.parla = x.id; svela(x.id); segnaSentito(x.id); await riproduci(x, gen); if (gen === ctx.V.gen && x.catena && !ctx.V.coda.length) catenaDopo(x.id); }
    if (gen === ctx.V.gen) { ctx.V.occupato = false; ctx.V.parla = null; svelaTutto(); aggiorna(); }
  }
  function leggi(testo, id, fig, opz = {}) { if (!testo) return; ctx.V.coda.push({ testo, id, fig, pausa: !!opz.pausa, catena: !!opz.catena }); ctx.V.parla = id; scorriCoda(); }
  // ---------- VOCALI A TOCCO (come WhatsApp): ▶️ su un messaggio, poi continua da solo coi colleghi dopo non ancora ascoltati ----------
  const parlaVoce = (m) => m && m.r === "a" && !m.req && !eDoc(m) && String(m.t || "").trim().length > 0;
  function segnaSentito(id) { const m = /^(.+):(\d+)$/.exec(id || ""); if (!m) return; const M = msgsDi(m[1]), x = M[+m[2]]; if (x && x.r === "a" && !x.sentito) { x.sentito = Date.now(); put("ass_p_" + m[1], M); } }
  function testoVoce(m, pid) { return compila(m.t, pid, m.mid); }
  function ascoltaDa(pid, i) {
    const M = msgsDi(pid), m = M[i]; if (!parlaVoce(m)) return;
    if (inCoda(pid, i)) { if (i + 1 >= M.length) delete ctx.V.fronte[pid]; else ctx.V.fronte[pid] = i + 1; }
    zitto(true); leggi(testoVoce(m, pid), pid + ":" + i, m.fig || (pratica(pid) || {}).fig, { catena: true });
  }
  function catenaDopo(id) {
    const r = /^(.+):(\d+)$/.exec(id || ""); if (!r) return; const pid = r[1], i = +r[2]; if (A.aperta !== pid) return; const M = msgsDi(pid);
    for (let k = i + 1; k < M.length; k++) {
      const m = M[k]; if (m.r === "u") return; // ti fermi dove hai scritto tu
      if (!parlaVoce(m) || m.sentito) continue;
      if (inCoda(pid, k) || ctx.V.recenti.has(pid + ":" + k)) { if (inCoda(pid, k)) { if (k + 1 >= M.length) delete ctx.V.fronte[pid]; else ctx.V.fronte[pid] = k + 1; } ctx.V.coda.push({ testo: testoVoce(m, pid), id: pid + ":" + k, fig: m.fig, catena: true }); }
      return;
    }
  }
  const durata = (t) => { const s = Math.max(3, Math.round(String(t || "").split(/\s+/).length / 2.6)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function notaVocale(m, i, pid) {
    if (!ctx.V.on || !parlaVoce(m)) return "";
    const qui = L && L.pid === pid && L.mi === i, suona = qui && L.stato !== "pausa", pc = qui ? Math.round((L.k / Math.max(1, L.u.length)) * 100) : m.sentito ? 100 : 0;
    return `<div class="ass-vn${m.sentito ? " vn-sentito" : " vn-nuovo"}${qui ? " qui" : ""}"><button class="ass-vn-b" data-ass-voce="${i}" aria-label="${suona ? "Metti in pausa" : "Ascolta"} il messaggio di ${esc(nomeFig(m.fig))}">${suona ? "⏸" : "▶"}</button><span class="ass-vn-t" aria-hidden="true"><i style="width:${pc}%"></i></span><small class="ass-vn-d">${durata(m.t)}${m.sentito ? " · ✓ ascoltato" : ` · <b aria-hidden="true">●</b> nuovo`}</small></div>`;
  }
  // ---------- UN MESSAGGIO ALLA VOLTA: chi arriva mentre un collega sta ancora parlando aspetta il suo turno ----------
  // V.fronte[pid] = primo messaggio ancora in coda (non mostrato); V.noti[pid] = quanti messaggi avevo già visto
  const idxDi = (id, pid) => { const m = /^(.+):(\d+)$/.exec(id || ""); return m && m[1] === pid ? +m[2] : null; };
  const inCoda = (pid, i) => ctx.V.fronte[pid] != null && i >= ctx.V.fronte[pid];
  // la voce parte da sola solo se l'hai scelto (o in conversazione continua); altrimenti come i vocali di WhatsApp: tocchi ▶️
  function vocAuto() { return ctx.V.on && (get("ass_vauto", false) || ctx.V.libere); }
  function deveAspettare(pid, i, M) {
    if (vocAuto()) {
      if (L && L.pid === pid && L.mi != null && L.mi < i) return true;
      return ctx.V.coda.some((x) => { const k = idxDi(x.id, pid); return k != null && k < i; });
    }
    // senza voce: dopo la prima risposta, i colleghi aspettano che tocchi «Avanti»
    if (M[i].req && M[i].req.tipo === "doc") return false;
    for (let k = i - 1; k >= 0; k--) { const m = M[k]; if (m.r === "u") return false; if (m.r === "a" && !m.req && !inCoda(pid, k)) return ctx.V.recenti.has(pid + ":" + k); } // solo se l'hai appena visto arrivare
    return false;
  }
  function sorveglia(pid) {
    if (!pid) return; const M = msgsDi(pid), n = M.length, prima = ctx.V.noti[pid]; ctx.V.noti[pid] = n;
    if (ctx.V.fronte[pid] != null && ctx.V.fronte[pid] >= n) delete ctx.V.fronte[pid];
    if (prima == null || n <= prima) return;
    for (let i = prima; i < n; i++) {
      const m = M[i]; if (!m) continue;
      if (m.r === "u") { delete ctx.V.fronte[pid]; continue; } // hai scritto tu: si vede tutto
      if (ctx.V.fronte[pid] != null || m.r !== "a") continue;
      ctx.V.recenti.add(pid + ":" + i); // v206: ogni messaggio si vede subito (niente più «N messaggi in attesa · Avanti»)
    }
  }
  function svela(id) {
    const m = /^(.+):(\d+)$/.exec(id || ""); if (!m) return; const pid = m[1], i = +m[2];
    if (ctx.V.fronte[pid] == null || i < ctx.V.fronte[pid]) return;
    if (i + 1 >= msgsDi(pid).length) delete ctx.V.fronte[pid]; else ctx.V.fronte[pid] = i + 1;
  }
  function svelaTutto() { const pid = A.aperta; if (pid && ctx.V.fronte[pid] != null) { const i = ctx.V.fronte[pid]; delete ctx.V.fronte[pid]; if (document.body.dataset.tab === "studio") { aggiorna(); portaInVista(i); } } ctx.V.fronte = {}; }
  // senza voce (o con la lettura ferma): «Avanti» mostra il prossimo che aspetta
  function mostraProssimo() {
    const pid = A.aperta; if (!pid || ctx.V.fronte[pid] == null) return; const M = msgsDi(pid), da = ctx.V.fronte[pid];
    let k = da; while (k < M.length && !(M[k].r === "a" && !M[k].req)) k++; // mostra fino al prossimo che parla, compreso
    if (k + 1 >= M.length) delete ctx.V.fronte[pid]; else ctx.V.fronte[pid] = k + 1;
    ctx.V.recenti.add(pid + ":" + k);
    aggiorna(); portaInVista(da);
  }
  function avanti() {
    if (L) { L.tok++; if (L.modo === "gem" && L.gem && L.gem.src) { try { L.gem.src.stop(); } catch (e) {} L.gem.src = null; ctx.V.src = null; } else if ("speechSynthesis" in window) speechSynthesis.cancel(); finisci(); return; }
    mostraProssimo();
  }
  // porta l'inizio del messaggio sotto il lettore, senza strattoni se lo stai già guardando
  function portaInVista(i) {
    setTimeout(() => { if (Date.now() - ctx.V.mano < 6000) return; const el = document.querySelector(`#studio-box [data-mi="${i}"]`); if (!el) return; const r = el.getBoundingClientRect(), alto = altoLettore(); if (r.top < alto || r.top > window.innerHeight * 0.55) el.scrollIntoView({ block: "start", behavior: "smooth" }); }, 60);
  }
  const altoLettore = () => { const b = $("#ass-lbar"); return b ? b.getBoundingClientRect().bottom + 8 : 130; };
  ["touchmove", "wheel"].forEach((ev) => window.addEventListener(ev, () => { ctx.V.mano = Date.now(); }, { passive: true }));
  // il lettore è "occupato": niente salti in fondo alla chat
  const lettoreAttivo = () => !!A.aperta && ((L && L.pid === A.aperta) || ctx.V.fronte[A.aperta] != null);
  function pausaLettura() {
    if (!L || L.stato === "pausa") return; const era = L.stato; L.stato = "pausa";
    if (L.modo === "gem" && era === "play") gemFerma(); else { L.tok++; if ("speechSynthesis" in window) speechSynthesis.cancel(); }
    segna(false);
  }
  function riprendiLettura() {
    if (!L || L.stato !== "pausa") return; L.stato = "play";
    if (L.modo === "gem" && L.gem) gemPlay(); else if (L.modo === "gem") L.stato = "prep"; else parlaDa();
    segna();
  }
  function saltaFrase(d) {
    if (!L) return; const k = Math.max(0, Math.min(L.u.length - 1, L.k + d)), suona = L.stato === "play";
    if (L.modo === "gem" && L.gem) { if (suona) gemFerma(); L.gem.pos = posDaK(k); L.k = k; if (suona) gemPlay(); }
    else { L.tok++; if ("speechSynthesis" in window) speechSynthesis.cancel(); L.k = k; if (suona) parlaDa(); }
    segna();
  }
  function zitto(tieni) {
    ctx.V.gen++; ctx.V.coda = []; ctx.V.occupato = false; ctx.V.parla = null;
    if (L) { const f = L.fine; L.tok++; if (L.gem && L.gem.src) { try { L.gem.src.stop(); } catch (e) {} } L = null; if (f) f(); }
    if (ctx.V.src) { try { ctx.V.src.stop(); } catch (e) {} ctx.V.src = null; } if ("speechSynthesis" in window) speechSynthesis.cancel();
    document.querySelectorAll("#studio-box .ass-leggo").forEach((e) => e.classList.remove("ass-leggo"));
    if (!tieni) svelaTutto();
  }
  const parlando = () => ctx.V.occupato || ("speechSynthesis" in window && speechSynthesis.speaking);
  // se esci dalla chat (altra pratica, altra sezione, app in secondo piano) la lettura va in pausa: la riprendi quando torni
  function controllaUscita() { if (L && L.stato !== "pausa" && (A.aperta !== L.pid || document.body.dataset.tab !== "studio" || (document.hidden && !(L.modo === "gem" && ctx.V.dest)))) { if (L.mi == null) zitto(); else pausaLettura(); } }
  document.addEventListener("visibilitychange", controllaUscita);
  window.pausaVoceStudio = controllaUscita;
  // tasto Indietro dentro lo Studio: un livello alla volta, fino a «Tutte»
  window.indietroStudio = () => {
    if (ctx.V.rec) { try { ctx.V.rec.stop(); } catch (e) {} return true; }
    if (A.nuovaRiu) { A.nuovaRiu = false; aggiorna(); return true; }
    if (A.nuova) { A.nuova = false; aggiorna(); return true; }
    if (!A.aperta && A.cerca) { A.cerca = ""; A.cercaTutti = null; aggiorna(); return true; }
    if (A.aperta && (A.frasi || A.orariP)) { A.frasi = false; A.orariP = false; aggiorna(); return true; }
    if (A.aperta && A.pdfMix) { A.pdfMix = false; aggiorna(); return true; }
    if (A.aperta && A.gate) { A.gate = null; aggiorna(); return true; }
    if (A.aperta && A.stileEd) { A.stileEd = false; A.stileTmp = null; aggiorna(); return true; }
    if (A.aperta && A.vediDoc != null) { A.vediDoc = null; A.modDoc = false; aggiorna(); return true; }
    if (A.nuovoCorso) { A.nuovoCorso = false; aggiorna(); return true; }
    if (A.impost) { A.impost = false; aggiorna(); return true; }
    if (A.aperta) {
      if (A.modulo) { salvaLista(); A.modulo = null; A.errore = ""; aggiorna(); window.scrollTo(0, 0); return true; }
      if (A.ptab && A.ptab !== "chat") { A.ptab = "chat"; A.dati = false; aggiorna(); return true; }
      if (A.homeFig) A.fig = A.homeFig; A.aperta = null; A.modulo = null; A.errore = ""; A.dati = false; aggiorna(); window.scrollTo(0, 0); return true;
    }
    if (A.rubrica && A.cliEdit) { A.cliEdit = null; aggiorna(); return true; }
    if (A.acc || A.imparare || A.rubrica || A.calcoli || A.incassi || A.agenda || !A.tutte) {
      A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; A.cliEdit = null; A.tutte = true; put("ass_tutte", true); A.errore = ""; aggiorna(); window.scrollTo(0, 0); return true;
    }
    return false;
  };
  if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
  // il telefono permette l'audio solo dopo un tocco: sblocca al primo tocco
  document.addEventListener("click", () => { try { ctx.V.ctx = ctx.V.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.V.ctx.state === "suspended") ctx.V.ctx.resume(); } catch (e) {} }, { capture: true });
  function pannelloVoce() {
    const imp = VI(), tv = "speechSynthesis" in window ? speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang)) : [], skip = get("ass_tts_skip", 0) > Date.now();
    return `<details class="ass-vimp"><summary>⚙️ Voce: ${imp.motore === "auto" ? (skip ? "telefono (quota Gemini finita per oggi)" : "Gemini naturale, poi telefono") : "solo telefono"}</summary>
      <label class="ass-campo"><small>Motore</small><select data-vimp="motore"><option value="auto"${imp.motore === "auto" ? " selected" : ""}>Voce Gemini naturale finché c'è quota, poi voce del telefono</option><option value="tel"${imp.motore === "tel" ? " selected" : ""}>Solo voce del telefono (illimitata)</option></select></label>
      <label class="ass-check"><label><input type="checkbox" data-vimp="diverse"${imp.diverse ? " checked" : ""}> Una voce diversa per ogni professionista</label></label>
      <label class="ass-campo"><small>Voce Gemini (se non diverse per professionista)</small><select data-vimp="gvoce">${GVOCI.map(([k, l]) => `<option value="${k}"${k === imp.gvoce ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="ass-campo"><small>Voce del telefono</small><select data-vimp="tvoce"><option value="">Automatica (la migliore installata)</option>${tv.map((v) => `<option${v.name === imp.tvoce ? " selected" : ""}>${esc(v.name)}</option>`).join("")}</select></label>
      <label class="ass-campo"><small>Velocità: ${imp.vel.toFixed(2).replace(".", ",")}×</small><input type="range" min="0.8" max="1.3" step="0.05" value="${imp.vel}" data-vimp="vel"></label>
      <button class="mini" data-ass-provavoce>▶️ Prova la voce</button>
      <small class="ass-nota">Gemini legge in modo molto naturale ma il piano gratuito ne concede poche al giorno (circa 15): finita la quota l'app passa da sola alla voce del telefono fino al giorno dopo. Per migliorare la voce del telefono: Impostazioni → Gestione generale → Sintesi vocale → motore Google, voce italiana scaricata.</small></details>`;
  }
  return { L, segna, lettoreInAlto, leggi, parlaVoce, ascoltaDa, notaVocale, inCoda, vocAuto, sorveglia, svelaTutto, avanti, lettoreAttivo, pausaLettura, riprendiLettura, saltaFrase, zitto, parlando, controllaUscita, pannelloVoce };
};
