// 🌉 Ponte e 🏢 Ufficio H24 per Super Agente (Cloudflare Worker gratuito, senza carta).
// PONTE: inoltra le richieste dell'app SOLO verso le IA che bloccano le chiamate dal browser e SOLO se arrivano dall'app.
// UFFICIO H24 (facoltativo, serve il KV «STUDIO» e un orario Cron): ogni ora un tecnico ripensa a una pratica aperta
// (copia anonima mandata dall'app, senza nomi dei clienti), cerca sul web, fa il doppio controllo con un'altra IA
// e, se trova una soluzione migliore, manda subito la notifica sul telefono. L'app ritira il risultato quando si apre.
// CHAT (v198): se chiudi l'app mentre un tecnico ti sta rispondendo, l'app passa la domanda (anonima) all'ufficio,
// che finisce la risposta da solo e ti manda la notifica «💬 Risposta pronta»; la trovi nella chat quando riapri.
// IA DI CLOUDFLARE (v200, facoltativa, serve l'associazione «Workers AI» chiamata AI): modelli gratuiti dentro il tuo account
// (Gemma 4, GLM, Nemotron; circa 10.000 «neuroni» al giorno = un centinaio di risposte) per l'app, per l'ufficio H24,
// per trascrivere le riunioni (Whisper) e per leggere le foto. Niente chiavi: la usa solo chi conosce la password dell'ufficio.
// Lo stesso codice viene copiato dal tasto «📋 Copia il codice del ponte» nell'app.
const APP = "https://francescocaruso487-tech.github.io";
const IA = ["api.kilo.ai", "integrate.api.nvidia.com", "api.z.ai"];
const CF_MOD = ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash", "@cf/nvidia/nemotron-3-120b-a12b"];
const CF_WHISPER = "@cf/openai/whisper-large-v3-turbo";
let AIB = null; // associazione Workers AI (env.AI), letta a ogni richiesta e a ogni giro
const json = (d, h, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...h, "Content-Type": "application/json" } });
export default {
  async fetch(req, env, ctx) {
    const o = req.headers.get("Origin") || "";
    const h = { "Access-Control-Allow-Origin": o || APP, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "authorization,content-type,x-studio", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
    if (o && o !== APP) return new Response("Solo per l'app Super Agente", { status: 403, headers: h });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    AIB = (env && env.AI) || null;
    const u = new URL(req.url), [, host, ...resto] = u.pathname.split("/");
    if (host === "studio") return studio(req, env, ctx, resto[0], h);
    if (host === "cf") return iaCloudflare(req, env, resto.join("/"), h);
    if (host === "aeree") return aeree(req, u, h);
    if (host === "tg") return telegram(req, env, ctx, resto[0] || "");
    if (!IA.includes(host)) return json({ ponte: "Super Agente", ok: !host, ufficio: !!(env && env.STUDIO), chat: true, ai: !!AIB }, h, host ? 403 : 200);
    const fh = new Headers(); for (const k of ["authorization", "content-type", "accept"]) { const v = req.headers.get(k); if (v) fh.set(k, v); }
    const r = await fetch("https://" + host + "/" + resto.join("/") + u.search, { method: req.method, headers: fh, body: req.method === "GET" ? undefined : await req.arrayBuffer() });
    const out = new Headers(r.headers); for (const [k, v] of Object.entries(h)) out.set(k, v);
    return new Response(r.body, { status: r.status, headers: out });
  },
  async scheduled(ev, env, ctx) { AIB = env.AI || null; if (env.STUDIO) ctx.waitUntil(buongiornoTg(env).catch(() => {}).then(() => chatInSospeso(env)).then(() => lavora(env))); },
};

// ---------- 🕰️ FOTO AEREE STORICHE (v202): il Geoportale Nazionale risponde solo in http e l'app è in https,
// quindi le immagini passano di qui. Solo le 5 ortofoto (1988, 1994, 2000, 2006, 2012) e solo GetMap; tenute in cache 7 giorni.
const PCN = /^\/ms_ogc\/WMS_v1\.3\/raster\/ortofoto_(colore_(12|06|00)|bn_(94|88))\.map$/;
async function aeree(req, u, h) {
  const q = u.searchParams, rq = q.get("REQUEST") || q.get("request") || "";
  if (req.method !== "GET" || !PCN.test(q.get("map") || "") || rq.toLowerCase() !== "getmap") return json({ errore: "solo foto aeree del Geoportale" }, h, 400);
  const r = await fetch("http://wms.pcn.minambiente.it/ogc" + u.search, { cf: { cacheTtl: 604800, cacheEverything: true } });
  const out = new Headers(h); out.set("Content-Type", r.headers.get("content-type") || "image/png"); out.set("Cache-Control", "public, max-age=604800");
  return new Response(r.body, { status: r.status, headers: out });
}

// ---------- ☁️ IA DI CLOUDFLARE per l'app (stesso formato di OpenAI: /cf/v1/chat/completions, /cf/v1/models, /cf/trascrivi) ----------
async function iaCloudflare(req, env, via, h) {
  if (!AIB) return json({ error: { message: "manca l'associazione Workers AI (AI) nel Worker" } }, h, 404);
  // con l'ufficio acceso serve la sua password (Authorization: Bearer …), così nessun altro consuma i tuoi neuroni gratuiti
  const pwK = env.STUDIO ? await env.STUDIO.get("pw") : null, pw = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (pwK && !uguali(pw, pwK)) { await new Promise((ok) => setTimeout(ok, 1500)); return json({ error: { message: "password" } }, h, 401); }
  if (via === "v1/models") return json({ data: CF_MOD.map((id) => ({ id })) }, h);
  try {
    if (via === "trascrivi" && req.method === "POST") {
      const b = new Uint8Array(await req.arrayBuffer()); if (!b.length) return json({ error: { message: "audio vuoto" } }, h, 400);
      let bin = ""; for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
      const r = await AIB.run(CF_WHISPER, { audio: btoa(bin), language: "it", task: "transcribe", vad_filter: true });
      return json({ text: String((r && r.text) || "").trim() }, h);
    }
    if (via === "v1/chat/completions" && req.method === "POST") {
      const j = await req.json(), m = CF_MOD.includes(j.model) ? j.model : CF_MOD[0];
      const r = await AIB.run(m, { messages: j.messages, max_tokens: Math.min(+j.max_tokens || 2500, 4096), temperature: j.temperature ?? 0.4 });
      return json({ model: m, choices: [{ message: { role: "assistant", content: testoCF(r) } }], usage: (r && r.usage) || {} }, h);
    }
  } catch (e) { const t = String(e.message || e); return json({ error: { message: t.slice(0, 300) } }, h, /4006|neuron|daily|limit/i.test(t) ? 429 : 502); }
  return json({ error: { message: "indirizzo sconosciuto" } }, h, 404);
}
// Workers AI risponde nel formato di OpenAI (choices) per i modelli nuovi e con { response } per i vecchi
const testoCF = (r) => String((((r && r.choices) || [])[0] || {}).message?.content ?? (r && r.response) ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();

// ---------- 🏢 UFFICIO H24 ----------
const uguali = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const leggi = async (env, k, d) => { try { return JSON.parse((await env.STUDIO.get(k)) || "null") ?? d; } catch (e) { return d; } };
const scrivi = (env, k, v) => env.STUDIO.put(k, JSON.stringify(v));
async function studio(req, env, ctx, azione, h) {
  if (!env.STUDIO) return json({ ok: false, errore: "manca il KV STUDIO" }, h);
  // password di 48 caratteri creata dall'app; la prima volta la fissa il telefono. Le chiavi NON escono mai da qui: nessun indirizzo le restituisce.
  // la chat affidata alla chiusura dell'app arriva con sendBeacon (testo semplice, niente intestazioni): la password è nel corpo
  let corpo = null; if (azione === "chat") { try { corpo = JSON.parse(await req.text()); } catch (e) { corpo = null; } }
  const pw = req.headers.get("x-studio") || (corpo && typeof corpo.pw === "string" ? corpo.pw : "");
  let pwK = await env.STUDIO.get("pw");
  if (!pwK && /^[0-9a-f]{48}$/.test(pw) && azione === "sync") { await env.STUDIO.put("pw", pw); pwK = pw; }
  if (!pwK || !uguali(pw, pwK)) { await new Promise((ok) => setTimeout(ok, 1500)); return json({ ok: false, errore: "password" }, h, 403); }
  if (azione === "sync") { await scrivi(env, "dati", await req.json()); return json({ ok: true, stato: await leggi(env, "stato", {}) }, h); }
  if (azione === "risultati") return json({ ok: true, risultati: await leggi(env, "risultati", []), chat: await leggi(env, "chatris", []), attesa: (await leggi(env, "chat", [])).map((x) => x.id), stato: await leggi(env, "stato", {}), telegram: await leggi(env, "tg_in", []), tgDec: await leggi(env, "tg_dec", []), tg: await tgStato(env) }, h);
  if (azione === "presi") {
    const { ids = [] } = await req.json(), R = await leggi(env, "risultati", []), C = await leggi(env, "chatris", []), Q = await leggi(env, "chat", []);
    if (R.some((x) => ids.includes(x.id))) await scrivi(env, "risultati", R.filter((x) => !ids.includes(x.id)));
    if (C.some((x) => ids.includes(x.id))) await scrivi(env, "chatris", C.filter((x) => !ids.includes(x.id)));
    if (Q.some((x) => ids.includes(x.id))) await scrivi(env, "chat", Q.filter((x) => !ids.includes(x.id)));
    for (const k of ["tg_in", "tg_dec"]) { const T = await leggi(env, k, []); if (T.some((x) => ids.includes(x.id))) await scrivi(env, k, T.filter((x) => !ids.includes(x.id))); }
    return json({ ok: true }, h);
  }
  // 💬 risposta da finire con l'app chiusa: si prova subito (Cloudflare concede circa 30 secondi dopo la chiusura), altrimenti al giro dell'ora
  if (azione === "chat") {
    const j = corpo; if (!j || !j.id || !Array.isArray(j.msgs)) return json({ ok: false, errore: "dati" }, h, 400);
    const Q = (await leggi(env, "chat", [])).filter((x) => x.id !== j.id && Date.now() - (x.d || 0) < 2 * 864e5);
    Q.push({ id: String(j.id).slice(0, 80), pid: j.pid, uD: j.uD, titolo: String(j.titolo || "").slice(0, 120), fig: String(j.fig || "").slice(0, 60), msgs: j.msgs, d: Date.now() });
    await scrivi(env, "chat", Q.slice(-10)); ctx.waitUntil(chatInSospeso(env, 25000));
    return json({ ok: true }, h);
  }
  if (azione === "telegram") return tgImposta(req, env, h, new URL(req.url).origin);
  if (azione === "ora") { const st = await leggi(env, "stato", {}); if (Date.now() - (st.ultimo || 0) > 10 * 60000) ctx.waitUntil(lavora(env)); return json({ ok: true }, h); }
  return json({ ok: false }, h, 404);
}

// ---------- ☀️ BUONGIORNO SU TELEGRAM (v203): alle 8 ora italiana, anche con l'app chiusa ----------
// Scadenze di oggi e dei prossimi 3 giorni, urgenze decise dal capo dei tecnici, pratiche ferme, novità delle sentinelle.
// Niente IA: è un riepilogo dei dati anonimi che l'app ha già mandato all'ufficio.
const oraRoma = (t) => { const f = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false }).formatToParts(new Date(t)), g = (k) => (f.find((x) => x.type === k) || {}).value;
  return { giorno: `${g("year")}-${g("month")}-${g("day")}`, ora: +g("hour") % 24 }; };
async function buongiornoTg(env, forza) {
  const c = await leggi(env, "tg", null); if (!c || !c.chat) return false;
  const R = oraRoma(Date.now()), st = await leggi(env, "tg_bg", {});
  if (!forza && (R.ora < 8 || R.ora > 11 || st.giorno === R.giorno)) return false;
  const d = await leggi(env, "dati", {}), A = d.agenda || [], oggi = R.giorno;
  const tra = (n) => oraRoma(Date.now() + n * 864e5).giorno, fra3 = tra(3);
  const scad = A.flatMap((p) => (p.compiti || []).map((k) => ({ p, k }))).filter((x) => x.k.d <= fra3).sort((a, b) => (a.k.d + a.k.h).localeCompare(b.k.d + b.k.h));
  const quando = (x) => (x < oggi ? "⚠️ scaduto" : x === oggi ? "oggi" : x === tra(1) ? "domani" : x.split("-").reverse().slice(0, 2).join("/"));
  const urg = A.filter((p) => p.prio === 1), ferme = A.filter((p) => p.agg && Date.now() - p.agg > 10 * 864e5);
  let sen = [];
  try { const j = await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/sentinelle.json")).json(); sen = (j.cambi || []).filter((x) => Date.now() - Date.parse(x.d) < 864e5).slice(-4); } catch (e) {}
  const r = [`☀️ <b>Buongiorno!</b> ${A.length} pratiche in corso.`];
  if (scad.length) r.push("", "📌 <b>Scadenze</b>", ...scad.slice(0, 8).map((x) => `• ${quando(x.k.d)}${x.k.h ? " ore " + x.k.h : ""}: ${tgEsc(x.k.t)} <i>(${tgEsc(x.p.titolo)})</i>`));
  if (urg.length) r.push("", "🔥 <b>Prima di tutto</b> (dice il capo)", ...urg.slice(0, 4).map((p) => `• ${tgEsc(p.titolo)}${p.perche ? " — " + tgEsc(p.perche) : ""}`));
  if (ferme.length) r.push("", `🕒 <b>Ferme da più di 10 giorni:</b> ${ferme.slice(0, 5).map((p) => tgEsc(p.titolo)).join(", ")}`);
  if (sen.length) r.push("", "🛰️ <b>Novità dagli enti</b>", ...sen.map((x) => `• ${tgEsc(x.pnome)}: ${tgEsc(((x.righe || [])[0] || {}).t || "")}`));
  if (r.length === 1) r.push("", "Niente scadenze nei prossimi 3 giorni. Buon lavoro!");
  await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: r.join("\n").slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true });
  await scrivi(env, "tg_bg", { giorno: R.giorno, d: Date.now() });
  return true;
}

// ---------- ✈️ TELEGRAM (v202): parli con lo studio anche con l'app chiusa ----------
// Francesco crea un bot con @BotFather e incolla il token nell'app; l'app lo manda qui (con la password dell'ufficio), il Worker
// registra il proprio indirizzo segreto come webhook e dà un codice: «/start CODICE» al bot collega SOLO la sua chat.
// Scrivi o mandi un vocale (trascritto con Whisper di Cloudflare): risponde un tecnico con le pratiche aperte ANONIME.
// Le soluzioni trovate di notte arrivano anche lì con i tasti 👍 / 👎; l'app ritira messaggi e risposte quando si apre.
const TG = "https://api.telegram.org/bot";
const tgEsc = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function tgStato(env) { const c = await leggi(env, "tg", null); return c ? { bot: c.bot || "", collegato: !!c.chat, codice: c.chat ? "" : c.codice } : null; }
async function tgApi(tok, metodo, corpo) { const r = await fetch(TG + tok + "/" + metodo, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo || {}) }); const d = await r.json().catch(() => ({})); if (!d.ok) throw new Error(d.description || "Telegram " + r.status); return d.result; }
async function tgManda(env, testo, tasti) {
  if (!env.STUDIO) return; const c = await leggi(env, "tg", null); if (!c || !c.chat) return;
  return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: testo.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true, ...(tasti ? { reply_markup: { inline_keyboard: tasti } } : {}) });
}
async function tgImposta(req, env, h, origine) {
  const b = await req.json().catch(() => ({})), RT = /\d{5,}:[A-Za-z0-9_-]{30,}/, tok = ((String(b.token || "").match(RT) || String(b.token || "").replace(/\s+/g, "").match(RT) || [])[0] || "");
  if (b.togli) { const c = await leggi(env, "tg", null); if (c) await tgApi(c.token, "deleteWebhook", {}).catch(() => {}); await env.STUDIO.delete("tg"); return json({ ok: true, tg: null }, h); }
  if (!/^\d{5,}:[\w-]{30,}$/.test(tok)) return json({ ok: false, errore: "il token non sembra quello di @BotFather" }, h, 400);
  try {
    const me = await tgApi(tok, "getMe"), a = new Uint8Array(16); crypto.getRandomValues(a);
    const seg = [...a].map((x) => x.toString(16).padStart(2, "0")).join(""), codice = String(100000 + (a[0] * 65536 + a[1] * 256 + a[2]) % 900000);
    await tgApi(tok, "setWebhook", { url: origine + "/tg/" + seg, secret_token: seg, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
    await scrivi(env, "tg", { token: tok, seg, codice, bot: me.username || "", chat: null, d: Date.now() });
    return json({ ok: true, tg: { bot: me.username || "", collegato: false, codice } }, h);
  } catch (e) { return json({ ok: false, errore: String(e.message || e).slice(0, 160) }, h, 400); }
}
async function telegram(req, env, ctx, seg) {
  if (!env.STUDIO || req.method !== "POST") return new Response("no", { status: 404 });
  const c = await leggi(env, "tg", null);
  if (!c || !seg || !uguali(seg, c.seg) || !uguali(req.headers.get("x-telegram-bot-api-secret-token") || "", c.seg)) return new Response("no", { status: 403 });
  const up = await req.json().catch(() => ({}));
  ctx.waitUntil(tgGestisci(env, c, up).catch(() => {}));
  return new Response("ok");
}
async function tgGestisci(env, c, up) {
  if (up.callback_query) {
    const q = up.callback_query; if (String(q.from && q.from.id) !== String(c.chat)) return;
    const [v, rid] = String(q.data || "").split(":"), D = await leggi(env, "tg_dec", []);
    D.push({ id: "dec-" + rid, rid, ok: v === "s", d: Date.now() }); await scrivi(env, "tg_dec", D.slice(-50));
    await tgApi(c.token, "answerCallbackQuery", { callback_query_id: q.id, text: v === "s" ? "Segnato: va bene 👍" : "Segnato: no 👎" });
    if (q.message) await tgApi(c.token, "editMessageReplyMarkup", { chat_id: c.chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: v === "s" ? "👍 Hai detto sì" : "👎 Hai detto no", callback_data: "x:" + rid }]] } }).catch(() => {});
    return;
  }
  const m = up.message; if (!m || !m.chat) return;
  const testo0 = String(m.text || "").trim();
  if (!c.chat) {
    const k = /^\/start\s+(\d{6})$/.exec(testo0);
    if (k && k[1] === c.codice && m.chat.type === "private") { c.chat = m.chat.id; await scrivi(env, "tg", c); await tgApi(c.token, "sendMessage", { chat_id: m.chat.id, text: "✅ Collegato allo studio. Scrivimi o mandami un vocale: risponde un tecnico. Le soluzioni trovate di notte ti arrivano anche qui." }); }
    else await tgApi(c.token, "sendMessage", { chat_id: m.chat.id, text: "Per collegarti scrivi /start seguito dal codice che vedi nell'app." }).catch(() => {});
    return;
  }
  if (String(m.chat.id) !== String(c.chat)) return; // solo la chat di Francesco
  let testo = testo0;
  if (!testo && (m.voice || m.audio)) {
    if (!AIB) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Per i vocali serve l'associazione Workers AI «AI» nel Worker. Intanto scrivimi." });
    const f = await tgApi(c.token, "getFile", { file_id: (m.voice || m.audio).file_id }), b = new Uint8Array(await (await fetch("https://api.telegram.org/file/bot" + c.token + "/" + f.file_path)).arrayBuffer());
    let bin = ""; for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    const r = await AIB.run(CF_WHISPER, { audio: btoa(bin), language: "it", task: "transcribe", vad_filter: true });
    testo = String((r && r.text) || "").trim(); if (!testo) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Non ho capito il vocale, riprova." });
  }
  if (!testo || /^\/start/.test(testo)) return;
  if (/^\/(oggi|buongiorno)\b/i.test(testo)) { await buongiornoTg(env, true); return; }
  await tgApi(c.token, "sendChatAction", { chat_id: c.chat, action: "typing" }).catch(() => {});
  const d = await leggi(env, "dati", {}), P = (d.pratiche || []).slice(0, 25).map((p, i) => `P${i + 1} · ${p.titolo} (segue: ${p.figNome || p.fig}${p.prio === 1 ? ", URGENTE" : ""})`).join("\n");
  const storia = (await leggi(env, "tg_storia", [])).slice(-6);
  const sis = `Sei un tecnico dello studio tecnico del titolare, che ti scrive da Telegram con l'app chiusa. Rispondi in italiano semplice, breve (massimo 12 righe), concreto, come un collega. Pratiche aperte dello studio (anonime):\n${P || "nessuna"}\nSe chiede di ricordare o fare qualcosa, conferma e scrivi in fondo una riga «DA FARE: …» (l'app la aggiungerà quando si apre). Non inventare norme: se non sei sicuro dillo.`;
  let ris;
  try { ris = await chiedi(d.chiavi || {}, [{ role: "system", content: sis }, ...storia.flatMap((x) => [{ role: "user", content: x.u }, { role: "assistant", content: x.a }]), { role: "user", content: testo }], null, 25000); }
  catch (e) { ris = { testo: "Adesso nessuna IA risponde: te lo segno e ci pensiamo quando apri l'app.", mod: "" }; }
  await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: String(ris.testo || "").slice(0, 4000) + (m.voice ? `\n\n🎙️ Ho capito: «${testo.slice(0, 200)}»` : "") });
  await scrivi(env, "tg_storia", [...storia, { u: testo.slice(0, 800), a: String(ris.testo || "").slice(0, 800) }].slice(-6));
  const I = await leggi(env, "tg_in", []); I.push({ id: "tg-" + Date.now().toString(36), u: testo.slice(0, 1000), a: String(ris.testo || "").slice(0, 2000), voce: !!m.voice, mod: ris.mod || "", d: Date.now() }); await scrivi(env, "tg_in", I.slice(-40));
}
async function chatInSospeso(env, presto) {
  const Q = await leggi(env, "chat", []); if (!Q.length) return;
  const d = await leggi(env, "dati", {}) || {}, fatti = [];
  for (const job of Q.slice(0, presto ? 1 : 5)) {
    try {
      const r = await chiedi(d.chiavi || {}, job.msgs, null, presto);
      const L = await leggi(env, "chatris", []); L.push({ id: job.id, pid: job.pid, uD: job.uD, testo: r.testo, mod: r.mod, d: Date.now() }); await scrivi(env, "chatris", L.slice(-20)); fatti.push(job.id);
      if (d.ntfy) {
        const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(job.pid), pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
        let title = `💬 Risposta pronta · ${pul(job.titolo) || "pratica"}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
        const testo = pul(r.testo.replace(/^\s*(FATTO|COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|CERVELLO|NUOVA COMPETENZA)[^\n]*$/gim, "")).slice(0, 260);
        await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: [testo + (r.testo.length > 260 ? "…" : ""), "👉 Apri la pratica per leggerla tutta.", `— ${job.fig || "Il tecnico"}`].join("\n"), tags: ["speech_balloon"], priority: 4, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      }
    } catch (e) { if (presto) break; }
  }
  if (fatti.length) await scrivi(env, "chat", (await leggi(env, "chat", [])).filter((x) => !fatti.includes(x.id)));
}
async function lavora(env) {
  const d = await leggi(env, "dati", null), st = await leggi(env, "stato", {}), ora = Date.now();
  st.fatte = st.fatte || {}; st.ultimo = ora; st.giri = (st.giri || 0) + 1;
  if (!d || !Array.isArray(d.pratiche)) { st.errore = "nessuna pratica ricevuta dall'app"; return scrivi(env, "stato", st); }
  const quando = (p) => Math.max(st.fatte[p.id] || 0, p.seraD || 0);
  // v201: il capo dei tecnici dà le precedenze (1 urgente, 2 normale, 3 può aspettare); a pari precedenza la più vecchia
  const p = d.pratiche.filter((x) => quando(x) < ora - (x.prio === 1 ? 10 : 20) * 36e5).sort((a, b) => (a.prio || 2) - (b.prio || 2) || quando(a) - quando(b))[0];
  st.inStudio = d.pratiche.length;
  if (!p) { st.errore = ""; return scrivi(env, "stato", st); }
  st.fatte[p.id] = ora; await scrivi(env, "stato", st);
  try {
    const web = await cercaWeb(d.chiavi || {}, p.queryWeb);
    const r = await chiedi(d.chiavi || {}, [{ role: "system", content: p.sistema + bloccoWeb(web) }, { role: "user", content: p.domanda }]);
    const j = jsonDa(r.testo); if (!j) throw new Error("risposta dell'IA in formato sbagliato (" + r.mod + ")");
    let ctrl = null;
    if (!j.nulla && d.sisCtrl) {
      try {
        const testo = `Proposta per una pratica: ${j.ora}\nPerché: ${j.perche}\nNovità studiata: ${j.studio}\nIdea da altra competenza: ${j.casa || "-"}\nFonti: ${(j.fonti || []).map((w) => w.u).join(" ")}`;
        const w2 = await cercaWeb(d.chiavi || {}, String(j.ora || "").slice(0, 150));
        const c = await chiedi(d.chiavi || {}, [{ role: "system", content: d.sisCtrl + bloccoWeb(w2) }, { role: "user", content: "TESTO DA CONTROLLARE:\n" + testo }], r.forn);
        const t = c.testo, dubbio = /ESITO:\W*DA VERIFICARE/i.test(t), ok = /ESITO:\W*CONFERMATO/i.test(t);
        const punti = t.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, 4);
        ctrl = { esito: dubbio || (!ok && punti.length) ? "dubbio" : ok ? "ok" : "?", punti, mod: c.mod, web: w2.length > 0, d: Date.now() };
      } catch (e) { ctrl = null; }
    }
    const L = await leggi(env, "risultati", []);
    L.push({ id: ora.toString(36) + Math.random().toString(36).slice(2, 6), pid: p.id, j, mod: r.mod, web: web.map((w) => ({ title: w.title, uri: w.url })), ctrl, d: ora });
    await scrivi(env, "risultati", L.slice(-40));
    if (!j.nulla && d.ntfy && !(ctrl && ctrl.esito === "dubbio")) {
      // stesso formato delle notifiche dell'app e del bot: «emoji Tipo · oggetto», righe, «— chi», tocco che apre la pratica
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(p.id);
      let title = `🌙 Soluzione migliore · ${pul(p.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      const righe = [pul(j.ora), j.perche ? "💡 " + pul(j.perche) : "", "👉 Apri la pratica e rispondi sì o no.", `— ${p.figNome || "Un tecnico"}${j.casa_chi ? ", dopo averne parlato con " + pul(j.casa_chi) : ""}`].filter(Boolean);
      await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n").slice(0, 3000), tags: ["crescent_moon"], priority: j.urgente ? 5 : 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
    }
    if (!j.nulla && !(ctrl && ctrl.esito === "dubbio")) {
      const rid = L[L.length - 1].id, pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
      await tgManda(env, `🌙 <b>Soluzione migliore</b> · ${tgEsc(pul(p.titolo))}\n\n${tgEsc(pul(j.ora))}${j.perche ? "\n\n💡 " + tgEsc(pul(j.perche)) : ""}\n\n— ${tgEsc(p.figNome || "Un tecnico")}`, [[{ text: "👍 Va bene", callback_data: "s:" + rid }, { text: "👎 No", callback_data: "n:" + rid }]]).catch(() => {});
    }
    st.errore = ""; st.ok = (st.ok || 0) + 1; st.ultimoOk = Date.now();
  } catch (e) { st.errore = String(e.message || e).slice(0, 200); st.fatte[p.id] = ora - 17 * 36e5; }
  st.ultimo = Date.now(); await scrivi(env, "stato", st);
}
function jsonDa(t) {
  const x0 = String(t || "").replace(/```(?:json)?/gi, ""), a = x0.indexOf("{"), b = x0.lastIndexOf("}"); if (a < 0 || b <= a) return null;
  const x = x0.slice(a, b + 1);
  for (const y of [x, x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")]) { try { const j = JSON.parse(y); if (j && typeof j === "object") return j; } catch (e) {} }
  return null;
}
const bloccoWeb = (L) => L.length ? `\n\n=== RISULTATI DI UNA RICERCA WEB FATTA ORA ===\nUsali per verificare e aggiornare quello che sai (prevalgono le fonti ufficiali). Cita la fonte col suo indirizzo e non inventare fonti.\n${L.map((w, i) => `[W${i + 1}] ${w.title} — ${w.url}\n${w.content}`).join("\n\n")}` : "";
async function cercaWeb(k, q) {
  q = String(q || "").replace(/\s+/g, " ").trim().slice(0, 200); if (q.length < 4) return [];
  try {
    if (k.tkey) {
      const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + k.tkey }, body: JSON.stringify({ query: q, search_depth: "advanced", max_results: 6, country: "italy" }), signal: AbortSignal.timeout(30000) });
      if (r.ok) { const d = await r.json(); const L = (d.results || []).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.content || "").slice(0, 1000) })); if (L.length) return L; }
    }
  } catch (e) {}
  try {
    if (k.jkey) {
      const r = await fetch("https://s.jina.ai/?q=" + encodeURIComponent(q) + "&gl=IT&hl=it", { headers: { Authorization: "Bearer " + k.jkey, Accept: "application/json", "X-Retain-Images": "none" }, signal: AbortSignal.timeout(40000) });
      if (r.ok) { const d = await r.json(); return (d.data || []).slice(0, 6).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.content || w.description || "").replace(/\s+/g, " ").slice(0, 1000) })); }
    }
  } catch (e) {}
  return [];
}
// IA gratuite in ordine (Gemini per ultima); «evita» = la stessa IA non controlla se stessa
async function modelli(url, key, pref, riserva) {
  try {
    const r = await fetch(url + "/models", { headers: key ? { Authorization: "Bearer " + key } : {}, signal: AbortSignal.timeout(15000) }); if (!r.ok) return riserva;
    const ids = ((await r.json()).data || []).map((m) => m.id).filter((m) => m && !/embed|whisper|rerank|guard|vision|vl\b|-vl|tts|audio|image|coder/i.test(m));
    const pt = (x) => { const i = pref.findIndex((re) => re.test(x)); return i < 0 ? 99 : i; };
    const L = ids.filter((x) => pt(x) < 99).sort((a, b) => pt(a) - pt(b)); return L.length ? L.slice(0, 2) : riserva;
  } catch (e) { return riserva; }
}
async function chiedi(k, msgs, evita, presto) {
  const F = [
    ["openrouter", "https://openrouter.ai/api/v1", k.okey, async () => ["openrouter/free", ...(k.omod ? [k.omod] : [])]],
    ["requesty", "https://router.requesty.ai/v1", k.rkey, async () => ["google/gemma-4-31b-it"]],
    ["groq", "https://api.groq.com/openai/v1", k.gkey, () => modelli("https://api.groq.com/openai/v1", k.gkey, [/gpt-oss-120b/, /llama-3\.3-70b/, /qwen/, /llama-4/], ["openai/gpt-oss-120b"])],
    ["kilo", "https://api.kilo.ai/api/gateway", k.kkey || "", async () => ["kilo-auto/free"]],
    ["nvidia", "https://integrate.api.nvidia.com/v1", k.nkey, async () => ["nvidia/nemotron-3.5-super-vl-120b-a12b"]],
    ["zai", "https://api.z.ai/api/paas/v4", k.zkey, async () => ["glm-4.7-flash"]],
    ["cohere", "https://api.cohere.ai/compatibility/v1", k.ckey, async () => ["command-a-03-2025"]],
    ["sealion", "https://api.sea-lion.ai/v1", k.lkey, async () => ["aisingapore/Qwen-SEA-LION-v4.5-27B-IT"]],
  ];
  // ☁️ IA di Cloudflare (associazione AI): gratis dentro l'account, subito dopo OpenRouter
  if (AIB) F.splice(1, 0, ["cloudflare", "", "cf", async () => CF_MOD.slice(0, 2)]);
  const err = [], t0 = Date.now();
  // con l'app appena chiusa c'è poco tempo: prima le IA più veloci (Groq, Cohere)
  if (presto) { const rk = (x) => { const i = ["groq", "cloudflare", "cohere", "requesty"].indexOf(x[0]); return i < 0 ? 9 : i; }; F.sort((a, b) => rk(a) - rk(b)); }
  for (const [id, url, key, mods] of F) {
    if (presto && Date.now() - t0 > presto) break;
    if (id === evita || (key === undefined || key === null) || (key === "" && id !== "kilo")) continue;
    for (const m of (await mods()).slice(0, 2)) {
      if (id === "cloudflare") {
        try { const testo = testoCF(await AIB.run(m, { messages: msgs, max_tokens: 2500, temperature: 0.4 })); if (testo) return { testo, mod: id + " · " + m.replace(/^@cf\//, ""), forn: id }; err.push(id + " vuota"); }
        catch (e) { err.push(id + " " + String(e.message || e).slice(0, 40)); if (/4006|neuron|daily/i.test(String(e.message || e))) break; }
        continue;
      }
      try {
        const r = await fetch(url + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) }, body: JSON.stringify({ model: m, messages: msgs, temperature: 0.4, max_tokens: 2500 }), signal: AbortSignal.timeout(presto ? presto : 90000) });
        if (!r.ok) { err.push(id + " " + r.status); if (r.status === 401 || r.status === 403) break; continue; }
        const t = (((await r.json()).choices || [])[0] || {}).message || {}; const testo = String(t.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
        if (testo) return { testo, mod: id + " · " + m, forn: id };
      } catch (e) { err.push(id + " " + (e.name || "errore")); }
    }
  }
  if (k.key && evita !== "google") {
    try {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=" + encodeURIComponent(k.key), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: msgs[0].content }] }, contents: msgs.slice(1).map((x) => ({ role: "user", parts: [{ text: x.content }] })), tools: [{ google_search: {} }] }), signal: AbortSignal.timeout(90000) });
      if (r.ok) { const d = await r.json(); const testo = (((d.candidates || [])[0] || {}).content || {}).parts?.map((x) => x.text || "").join("") || ""; if (testo) return { testo, mod: "google · gemini", forn: "google" }; }
      err.push("google " + r.status);
    } catch (e) { err.push("google errore"); }
  }
  throw new Error("nessuna IA disponibile: " + err.slice(-4).join(", "));
}
