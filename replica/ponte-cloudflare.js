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
// LEGGI QUESTA PAGINA (v210, facoltativa, serve l'associazione «Browser Run» chiamata BROWSER): il browser di Cloudflare
// apre le pagine fatte in JavaScript (Comuni, Regione…) e le passa ai tecnici come testo. Gratis 10 minuti al giorno.
// Browser normale, niente trucchi: se un sito blocca i robot, il blocco resta e lo diciamo.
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
    if (host === "leggi") return leggiPagina(req, env, ctx, h);
    if (host === "tg") return telegram(req, env, ctx, resto[0] || "");
    if (!IA.includes(host)) return json({ ponte: "Super Agente", ok: !host, ufficio: !!(env && env.STUDIO), chat: true, ai: !!AIB, browser: !!(env && env.BROWSER) }, h, host ? 403 : 200);
    const fh = new Headers(); for (const k of ["authorization", "content-type", "accept"]) { const v = req.headers.get(k); if (v) fh.set(k, v); }
    const r = await fetch("https://" + host + "/" + resto.join("/") + u.search, { method: req.method, headers: fh, body: req.method === "GET" ? undefined : await req.arrayBuffer() });
    const out = new Headers(r.headers); for (const [k, v] of Object.entries(h)) out.set(k, v);
    return new Response(r.body, { status: r.status, headers: out });
  },
  async scheduled(ev, env, ctx) { AIB = env.AI || null; if (env.STUDIO) ctx.waitUntil(buongiornoTg(env).catch(() => {}).then(() => chatInSospeso(env)).then(() => smistatore(env).catch(() => {})).then(() => normeH24(env).catch(() => {})).then(() => lavora(env)).then(() => cervelliH24(env).catch(() => {}))); },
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

// ---------- 📖 LEGGI QUESTA PAGINA (v210): idea presa da obscura (browser per agenti, Apache-2.0), da cui Cloudflare è partito
// per il suo browser. Usa l'associazione Browser Run (env.BROWSER.quickAction, senza librerie). Risultato in cache 1 giorno
// per non consumare i 10 minuti gratuiti. Solo indirizzi pubblici http(s). Mai aggirare i blocchi anti-robot.
const PRIVATO = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[|.*\.local$|.*\.internal$)/i;
const BLOCCO = /access denied|attention required|verify you are human|captcha|cloudflare ray id|403 forbidden|request blocked|richiesta bloccata/i;
async function leggiPagina(req, env, ctx, h) {
  if (!env.BROWSER || !env.BROWSER.quickAction) return json({ errore: "manca l'associazione Browser Run (BROWSER) nel Worker" }, h, 404);
  // serve SEMPRE la password dell'ufficio: senza, chiunque potrebbe usare il tuo browser e i tuoi 10 minuti gratuiti
  const pwK = env.STUDIO ? await env.STUDIO.get("pw") : null, pw = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!pwK) return json({ errore: "prima collega l'ufficio H24 (memoria STUDIO e password)" }, h, 401);
  if (!uguali(pw, pwK)) { await new Promise((ok) => setTimeout(ok, 1500)); return json({ errore: "password" }, h, 401); }
  if (req.method !== "POST") return json({ errore: "usa POST" }, h, 405);
  const j = await req.json().catch(() => ({})); let url;
  try { url = new URL(String(j.url || "")); } catch (e) { return json({ errore: "indirizzo non valido" }, h, 400); }
  if (!/^https?:$/.test(url.protocol) || PRIVATO.test(url.hostname)) return json({ errore: "solo pagine pubbliche" }, h, 400);
  const ck = new Request("https://leggi.cache/" + encodeURIComponent(url.href)), cache = caches.default;
  const c = await cache.match(ck); if (c) return json({ ...(await c.json()), cache: true }, h);
  let t = "";
  try {
    let r = await env.BROWSER.quickAction("markdown", { url: url.href, gotoOptions: { waitUntil: "networkidle2", timeout: 25000 } });
    if (r instanceof Response) { const tx = await r.text(); if (!r.ok) throw Object.assign(new Error(tx.slice(0, 200)), { stato: r.status }); try { r = JSON.parse(tx); } catch (e) { r = tx; } }
    t = typeof r === "string" ? r : String((r && (r.result ?? r.markdown ?? r.content)) || "");
  } catch (e) { const m = String(e.message || e); return json({ errore: /429|limit|quota|minut/i.test(m) || e.stato === 429 ? "finiti i 10 minuti gratuiti di oggi: riprova domani" : m.slice(0, 200) }, h, e.stato === 429 || /429/.test(m) ? 429 : 502); }
  t = t.replace(/\n{3,}/g, "\n\n").trim();
  if (BLOCCO.test(t.slice(0, 2000)) && t.length < 3000) return json({ errore: "il sito blocca i robot: non aggiriamo il blocco" }, h, 451);
  if (t.length < 80) return json({ errore: "la pagina è vuota anche nel browser" }, h, 422);
  const out = { url: url.href, testo: t.slice(0, 30000), d: Date.now() };
  ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=86400" } })));
  return json(out, h);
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
  if (azione === "risultati") return json({ ok: true, risultati: await leggi(env, "risultati", []), chat: await leggi(env, "chatris", []), attesa: (await leggi(env, "chat", [])).map((x) => x.id), stato: await leggi(env, "stato", {}), telegram: await leggi(env, "tg_in", []), tgDec: await leggi(env, "tg_dec", []), tg: await tgStato(env), ...(await smistPerApp(env)) }, h);
  if (azione === "presi") {
    const { ids = [] } = await req.json(), R = await leggi(env, "risultati", []), C = await leggi(env, "chatris", []), Q = await leggi(env, "chat", []);
    if (R.some((x) => ids.includes(x.id))) await scrivi(env, "risultati", R.filter((x) => !ids.includes(x.id)));
    if (C.some((x) => ids.includes(x.id))) await scrivi(env, "chatris", C.filter((x) => !ids.includes(x.id)));
    if (Q.some((x) => ids.includes(x.id))) await scrivi(env, "chat", Q.filter((x) => !ids.includes(x.id)));
    for (const k of ["tg_in", "tg_dec"]) { const T = await leggi(env, k, []); if (T.some((x) => ids.includes(x.id))) await scrivi(env, k, T.filter((x) => !ids.includes(x.id))); }
    const S = await leggi(env, "smist", {}); if ((S.hits || []).some((x) => ids.includes(x.id))) { S.hits = S.hits.filter((x) => !ids.includes(x.id)); await scrivi(env, "smist", S); }
    const CV = await leggi(env, "cervelli", {}); if ((CV.ris || []).some((x) => ids.includes(x.id))) { CV.ris = CV.ris.filter((x) => !ids.includes(x.id)); await scrivi(env, "cervelli", CV); }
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
        const testo = pul(r.testo.replace(/^\s*(FATTO|COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|CERVELLO|NUOVA COMPETENZA|OBIETTIVO)[^\n]*$/gim, "")).slice(0, 260);
        await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: [testo + (r.testo.length > 260 ? "…" : ""), "👉 Apri la pratica per leggerla tutta.", `— ${job.fig || "Il tecnico"}`].join("\n"), tags: ["speech_balloon"], priority: 4, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      }
    } catch (e) { if (presto) break; }
  }
  if (fatti.length) await scrivi(env, "chat", (await leggi(env, "chat", [])).filter((x) => !fatti.includes(x.id)));
}
// ---------- 📬 SMISTATORE (v207): appena il bot pubblica nuove notizie, ogni ora e anche con l'app chiusa ----------
// Legge data/ultime.json (file leggero scritto dal bot, già passato dal cervello ANTI-BUFALA: le dubbie si scartano),
// chiede a un'IA quali notizie toccano davvero quali pratiche (impronte ANONIME mandate dall'app, stesse istruzioni della
// segreteria dell'app) e per ogni collegamento: notifica sul canale Studio, Telegram, e la pratica passa davanti nel giro dei tecnici.
async function smistPerApp(env) { const S = await leggi(env, "smist", {}), C = await leggi(env, "cervelli", {}); return { smist: S.hits || [], smistSt: { ultimo: S.ultimo || 0, giri: S.giri || 0, collegate: S.collegate || 0, dubbie: S.dubbie || 0, errore: S.errore || "", mod: S.mod || "" }, cervelli: C.ris || [], cervelliSt: { ultimo: C.ultimo || 0, log: (C.log || []).slice(0, 10), giorno: C.giorno || "", fatti: C.fatti || {} } }; }
async function smistatore(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.impronte) || !d.impronte.length || !d.sisSmist) return;
  const S = await leggi(env, "smist", {}), lette = new Set(S.lette || []), ora = Date.now();
  if (ora - (S.ultimo || 0) < 50 * 60000) return; // al massimo un giro all'ora
  let U = [];
  try { U = ((await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/ultime.json", { cf: { cacheTtl: 300 } })).json()).notizie) || []; } catch (e) { return; }
  const N = U.filter((n) => !lette.has(n.id) && !n.dub).sort((a, b) => (b.uff ? 1 : 0) - (a.uff ? 1 : 0) || String(b.d).localeCompare(String(a.d))).slice(0, 30);
  S.ultimo = ora; S.dubbie = U.filter((n) => n.dub).length;
  if (!N.length) { S.giri = (S.giri || 0) + 1; return scrivi(env, "smist", S); }
  const P = d.impronte.slice(0, 25);
  const domanda = `PRATICHE DELLO STUDIO:\n${P.map((p, i) => `P${i + 1} [${p.stato === "aperta" ? "in corso" : "archiviata"}] ${p.fig}: ${p.t}${p.comune ? " · Comune: " + p.comune : ""}`).join("\n")}\n\nNOVITÀ APPENA USCITE:\n${N.map((n, i) => `N${i + 1} ${n.t}${n.s ? " – " + n.s : ""} (${n.f}, ${n.d})`).join("\n")}`;
  let r; try { r = await chiedi(d.chiavi || {}, [{ role: "system", content: d.sisSmist }, { role: "user", content: domanda }]); } catch (e) { S.errore = String(e.message || e).slice(0, 160); return scrivi(env, "smist", S); }
  const hit = [];
  String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*P(\d+)\s*\|\s*N(\d+)\s*\|\s*(?:\**(urgente|attenzione|info\w*)\**\s*\|\s*)?(.+)$/i.exec(riga); if (!m) return; const p = P[+m[1] - 1], n = N[+m[2] - 1]; if (p && n && hit.filter((h) => h.pid === p.id).length < 2 && hit.length < 8) hit.push({ id: "sm-" + ora.toString(36) + hit.length, pid: p.id, titolo: p.titolo, nid: n.id, nt: n.t, u: n.u, f: n.f, data: n.d, liv: /urg/i.test(m[3] || "") ? "urgente" : /info/i.test(m[3] || "") ? "info" : "attenzione", perche: m[4].replace(/\*\*/g, "").slice(0, 300), d: ora }); });
  N.forEach((n) => lette.add(n.id)); S.lette = [...lette].slice(-600); S.hits = [...(S.hits || []), ...hit].slice(-40); S.giri = (S.giri || 0) + 1; S.collegate = (S.collegate || 0) + hit.length; S.errore = ""; S.mod = r.mod;
  await scrivi(env, "smist", S);
  if (!hit.length) return;
  const st = await leggi(env, "stato", {}); st.novita = st.novita || {};
  for (const h of hit) if (h.liv !== "info" && !st.novita[h.pid]) st.novita[h.pid] = { t: h.nt, u: h.u, f: h.f, data: h.data, perche: h.perche, d: ora };
  await scrivi(env, "stato", st);
  const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  for (const h of hit.filter((x) => x.liv !== "info")) {
    const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(h.pid);
    let title = `📣 Novità per una pratica · ${pul(h.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
    if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: [pul(h.perche), "📰 " + pul(h.nt), "👉 Il tecnico la studia adesso e ne parla nella chat della pratica.", "— Smistatore · " + pul(h.f)].join("\n").slice(0, 3000), tags: ["loudspeaker"], priority: h.liv === "urgente" ? 5 : 3, click: app, actions: [...(h.u ? [{ action: "view", label: "🔗 Leggi la fonte", url: h.u, clear: true }] : []), { action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
    await tgManda(env, `📣 <b>Novità per una pratica</b> · ${tgEsc(pul(h.titolo))}\n\n${tgEsc(pul(h.perche))}\n\n📰 ${tgEsc(pul(h.nt))}${h.u ? "\n" + tgEsc(h.u) : ""}`).catch(() => {});
  }
}
// ---------- ⚖️ NORME CON LA DATA (v207), anche con l'app chiusa: il bot aggiorna data/norme.json da Normattiva ogni giorno;
// se una norma citata in una pratica aperta cambia DOPO l'apertura, avviso subito (canale Studio + Telegram). Niente IA.
async function normeH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.impronte)) return;
  const C = await leggi(env, "cervelli", {}); if (Date.now() - (C.normeD || 0) < 6 * 36e5) return;
  let RG = null; try { RG = await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/norme.json", { cf: { cacheTtl: 3600 } })).json(); } catch (e) { return; }
  C.normeD = Date.now(); const visti = new Set(C.normeViste || []), nuovi = [];
  for (const p of d.impronte.filter((x) => x.stato === "aperta" && (x.norme || []).length)) for (const k of p.norme) {
    const R = (RG.norme || {})[k]; if (!R) continue;
    for (const e of (R.eventi || []).filter((e) => Date.parse(e.d) > (p.creata || 0))) { const id = p.id + "|" + k + "@" + e.d; if (visti.has(id)) continue; visti.add(id); nuovi.push({ p, R, e, id }); }
  }
  C.normeViste = [...visti].slice(-800);
  for (const x of nuovi) cervLog(C, "norme", `${x.R.breve || x.R.k} cambiata il ${x.e.d} (pratica ${x.p.titolo})`);
  C.ris = [...(C.ris || []), ...nuovi.map((x) => ({ id: "nr-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tipo: "norma", pid: x.p.id, k: x.R.k, breve: x.R.breve || x.R.k, nome: x.R.nome || "", dal: x.e.d, atto: x.e.atto, art: x.e.art || [], d: Date.now() }))].slice(-60);
  await scrivi(env, "cervelli", C);
  const pul = (t) => String(t || "").replace(/\s+/g, " ").trim();
  // solo i cambi recenti fanno suonare il telefono (i vecchi, trovati al primo giro, entrano in silenzio nei fatti della pratica)
  for (const x of nuovi.filter((y) => Date.now() - Date.parse(y.e.d) < 20 * 864e5).slice(0, 3)) {
    const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(x.p.id), righe = [`${x.R.breve}${x.R.nome ? " (" + x.R.nome + ")" : ""} è cambiato il ${x.e.d.split("-").reverse().join("/")} con ${x.e.atto}${(x.e.art || []).length ? " (" + x.e.art.slice(0, 4).join(", ") + ")" : ""}.`, "👉 Il tecnico controlla quale versione vale per la pratica.", "— Cervello delle norme · Normattiva"];
    let title = `⚖️ Norma cambiata · ${pul(x.p.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
    if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n"), tags: ["scales"], priority: 4, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
    await tgManda(env, `⚖️ <b>Norma cambiata</b> · ${tgEsc(pul(x.p.titolo))}\n\n${tgEsc(righe[0])}`).catch(() => {});
  }
}
function cervLog(C, chi, t, err) { C.log = [{ d: Date.now(), chi, t: String(t).slice(0, 200), err: !!err }, ...(C.log || [])].slice(0, 30); }
// ---------- 🧭🏛️📋 CERVELLI H24 (v207): Stratega, Comuni e Checklist lavorano anche con l'app chiusa ----------
// Le istruzioni arrivano dall'app (sisStrat, sisComuni, sisCkn: una sola fonte), i dati delle pratiche sono ANONIMI.
// Ogni giro (ogni ora) fa UN lavoro, con un tetto al giorno per non finire le IA gratuite; sempre con la ricerca web,
// e la strategia passa anche dal doppio controllo di un'altra IA. L'app ritira i risultati quando si apre.
// v209: 🧑‍⚖️ FUNZIONARIO: prima che una pratica parta (documento preparato, passaggio a «In corso» o «Inviata», pratica cambiata)
// fa l'istruttoria come il funzionario più severo dell'ente e cerca ogni motivo per bocciarla, con il rimedio (sisFunz dall'app).
const TETTO = { strat: 6, comuni: 2, ckn: 3, funz: 4 };
async function cervelliH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.impronte) || !d.sisStrat) return;
  const C = await leggi(env, "cervelli", {}), ora = Date.now(), giorno = oraRoma(ora).giorno;
  if (C.giorno !== giorno) { C.giorno = giorno; C.fatti = {}; }
  if (ora - (C.ultimo || 0) < 50 * 60000) return; C.fatti = C.fatti || {};
  const fatto = (k) => (C.fatti[k] || 0) < TETTO[k], fatteC = C.fatteC || {}, fatteP = C.fatteP || {};
  const aperte = d.impronte.filter((p) => p.stato === "aperta" && p.ctx).sort((a, b) => (a.prio || 2) - (b.prio || 2));
  // il capo sceglie: prima i comuni senza scheda, poi le checklist che mancano o sono da rifare, poi le strategie più vecchie
  const com = fatto("comuni") && (d.comuni || []).find((c) => !c.d && !fatteC[c.k] || (c.d && ora - c.d > 30 * 864e5 && ora - (fatteC[c.k] || 0) > 30 * 864e5));
  const puoF = (p) => d.sisFunz && p.serveFunz && p.fzDom && ora - (fatteP["fz" + p.id] || 0) > (p.funzPresto ? 36e5 : 864e5);
  // il funzionario passa davanti quando una pratica sta per partire (documento pronto, passaggio di fase)
  let fz = !com && fatto("funz") && aperte.find((p) => p.funzPresto && puoF(p));
  const ckn = !com && !fz && fatto("ckn") && aperte.find((p) => p.serveCkn && ora - (fatteP["ckn" + p.id] || 0) > 3 * 864e5);
  if (!com && !fz && !ckn && fatto("funz")) fz = aperte.find(puoF);
  const str = !com && !ckn && !fz && fatto("strat") && aperte.filter((p) => ora - Math.max(p.stratD || 0, fatteP["str" + p.id] || 0) > (p.prio === 1 ? 2 : 4) * 864e5)[0];
  const lavoro = com ? "comuni" : fz ? "funz" : ckn ? "ckn" : str ? "strat" : ""; if (!lavoro) return;
  C.ultimo = ora; C.fatti[lavoro] = (C.fatti[lavoro] || 0) + 1;
  if (com) fatteC[com.k] = ora; if (ckn) fatteP["ckn" + ckn.id] = ora; if (fz) fatteP["fz" + fz.id] = ora; if (str) fatteP["str" + str.id] = ora;
  C.fatteC = fatteC; C.fatteP = Object.fromEntries(Object.entries(fatteP).filter(([, t]) => ora - t < 40 * 864e5));
  await scrivi(env, "cervelli", C);
  const k = d.chiavi || {}, oggiIt = new Date(ora).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" });
  try {
    let q, sis, dom;
    if (com) { q = `Comune di ${com.nome} regolamento edilizio comunale vigente PUC sportello unico edilizia oneri urbanizzazione`; sis = d.sisComuni; dom = `Comune: ${com.nome} (Campania). Oggi è il ${oggiIt}.`; }
    else if (fz) { q = `${fz.titolo} istruttoria documenti richiesti integrazioni ${fz.comune || "Campania"}`; sis = d.sisFunz; dom = fz.fzDom; }
    else if (ckn) { q = `${ckn.titolo} requisiti norme DPR 380/2001 ${ckn.comune || "Campania"}`; sis = d.sisCkn; dom = `PRATICA: ${ckn.ctx}${ckn.comune ? "\nComune: " + ckn.comune + " (Campania)" : ""}${ckn.categoria ? "\nCategoria catastale: " + ckn.categoria : ""}\nOggi è il ${oggiIt}.`; }
    else { q = `${str.titolo} bonus agevolazioni procedura più veloce ${new Date(ora).getFullYear()} ${str.comune || "Campania"}`; sis = d.sisStrat; dom = `PRATICA (segue: ${str.fig}${str.team ? ", squadra: " + str.team : ""}): ${str.ctx}${str.comune ? "\nComune: " + str.comune + " (Campania)" : ""}${str.categoria ? "\nCategoria catastale: " + str.categoria : ""}${str.vant ? "\nVantaggi già trovati per questo cliente: " + str.vant : ""}\nOggi è il ${oggiIt}.`; }
    const web = await cercaWeb(k, q);
    const r = await chiedi(k, [{ role: "system", content: sis + bloccoWeb(web) }, { role: "user", content: dom }]);
    const t = String(r.testo || "").replace(/```(?:json)?/gi, ""), arr = lavoro === "ckn";
    let j = null; try { j = JSON.parse(arr ? t.slice(t.indexOf("["), t.lastIndexOf("]") + 1) : t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { j = arr ? null : jsonDa(t); }
    if (!j) throw new Error("risposta in formato sbagliato (" + r.mod + ")");
    let ctrl = null;
    if (str && d.sisCtrl && (j.strade || []).length) {
      try {
        const testo = `Strategia per una pratica. Consiglio: ${j.consiglio}\n${(j.strade || []).map((x, i) => `S${i + 1} ${x.nome}: ${(x.passi || []).join("; ")} — norme: ${(x.norme || []).join(", ")} — bonus: ${(x.bonus || []).join(", ")}`).join("\n")}`;
        const w2 = await cercaWeb(k, String(j.consiglio || "").slice(0, 150));
        const c = await chiedi(k, [{ role: "system", content: d.sisCtrl + bloccoWeb(w2) }, { role: "user", content: "TESTO DA CONTROLLARE:\n" + testo.slice(0, 6000) }], r.forn);
        const tt = c.testo, dubbio = /ESITO:\W*DA VERIFICARE/i.test(tt), okk = /ESITO:\W*CONFERMATO/i.test(tt);
        const punti = tt.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, 4);
        ctrl = { esito: dubbio || (!okk && punti.length) ? "dubbio" : okk ? "ok" : "?", punti, mod: c.mod, web: w2.length > 0, d: Date.now() };
      } catch (e) { ctrl = null; }
    }
    const C2 = await leggi(env, "cervelli", {}), id = lavoro + "-" + ora.toString(36);
    C2.ris = [...(C2.ris || []), { id, tipo: lavoro, pid: (ckn || str || fz || {}).id, k: com ? com.k : undefined, nome: com ? com.nome : undefined, j, ctrl, web: web.map((w) => ({ title: w.title, uri: w.url })), mod: r.mod, d: ora }].slice(-60);
    cervLog(C2, lavoro, com ? `Scheda del Comune di ${com.nome} preparata` : ckn ? `Checklist con le norme pronta (${ckn.titolo})` : fz ? `Prova del funzionario fatta (${fz.titolo}): ${j.esito === "passa" ? "passa" : j.esito === "bocciata" ? "la boccerebbe" : "chiederebbe integrazioni"}` : `Strategia con ${(j.strade || []).length} strade pronta (${str.titolo})${ctrl && ctrl.esito === "dubbio" ? ": il doppio controllo ha dei dubbi" : ""}`);
    await scrivi(env, "cervelli", C2);
    const alti = fz ? (Array.isArray(j.rischi) ? j.rischi : []).filter((x) => x && x.t && x.grav === "alta") : [];
    if (fz && alti.length) {
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(fz.id);
      let title = `🧑‍⚖️ Prova del funzionario · ${pul(fz.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      const righe = [j.giudizio ? pul(j.giudizio) : "", ...alti.slice(0, 3).map((x) => "• " + pul(x.t)), "👉 Apri la pratica: per ogni rischio c'è il rimedio.", "— Il funzionario dello studio" + (j.ente ? " (" + pul(j.ente) + ")" : "")].filter(Boolean);
      if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n").slice(0, 3000), tags: ["judge"], priority: fz.prio === 1 || j.esito === "bocciata" ? 5 : 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      await tgManda(env, `🧑‍⚖️ <b>Prova del funzionario</b> · ${tgEsc(pul(fz.titolo))}\n\n${tgEsc(righe.slice(0, 4).join("\n"))}`).catch(() => {});
    }
    if (str && (j.strade || []).length && !(ctrl && ctrl.esito === "dubbio")) {
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(str.id);
      let title = `🧭 Strategia pronta · ${pul(str.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      const righe = [`${(j.strade || []).length} strade confrontate.`, j.consiglio ? "💡 " + pul(j.consiglio) : "", "👉 Apri la pratica per vederle tutte.", "— Lo stratega dello studio"].filter(Boolean);
      if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n").slice(0, 3000), tags: ["compass"], priority: 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      await tgManda(env, `🧭 <b>Strategia pronta</b> · ${tgEsc(pul(str.titolo))}\n\n${tgEsc(righe.slice(0, 2).join("\n"))}`).catch(() => {});
    }
  } catch (e) { const C3 = await leggi(env, "cervelli", {}); cervLog(C3, lavoro, "Non riuscito: " + String(e.message || e).slice(0, 120), true); if (com) delete (C3.fatteC || {})[com.k]; await scrivi(env, "cervelli", C3); }
}
async function lavora(env) {
  const d = await leggi(env, "dati", null), st = await leggi(env, "stato", {}), ora = Date.now();
  st.fatte = st.fatte || {}; st.ultimo = ora; st.giri = (st.giri || 0) + 1;
  if (!d || !Array.isArray(d.pratiche)) { st.errore = "nessuna pratica ricevuta dall'app"; return scrivi(env, "stato", st); }
  const quando = (p) => Math.max(st.fatte[p.id] || 0, p.seraD || 0);
  // v201: il capo dei tecnici dà le precedenze (1 urgente, 2 normale, 3 può aspettare); a pari precedenza la più vecchia
  // v207: se lo smistatore ha appena collegato una notizia a una pratica, quella pratica passa davanti a tutte
  const nov = st.novita || {}, conNov = d.pratiche.find((x) => nov[x.id] && !nov[x.id].fatto);
  const p = conNov || d.pratiche.filter((x) => quando(x) < ora - (x.prio === 1 ? 10 : 20) * 36e5).sort((a, b) => (a.prio || 2) - (b.prio || 2) || quando(a) - quando(b))[0];
  st.inStudio = d.pratiche.length;
  if (!p) { st.errore = ""; return scrivi(env, "stato", st); }
  const nv = conNov === p ? nov[p.id] : null; if (nv) { nv.fatto = ora; st.novita = Object.fromEntries(Object.entries(nov).filter(([, x]) => ora - (x.d || 0) < 7 * 864e5)); }
  st.fatte[p.id] = ora; await scrivi(env, "stato", st);
  try {
    const web = await cercaWeb(d.chiavi || {}, nv ? String(nv.t).slice(0, 150) : p.queryWeb);
    const domanda = nv ? p.domanda + `\n\nNOVITÀ APPENA USCITA (${nv.data}, ${nv.f}): «${nv.t}» ${nv.u}\nLo smistatore dello studio l'ha collegata a questa pratica perché: ${nv.perche}\nStudia PRIMA questa novità: verifica il testo ufficiale e di' se cambia qualcosa per questa pratica e cosa conviene fare adesso.` : p.domanda;
    const r = await chiedi(d.chiavi || {}, [{ role: "system", content: p.sistema + bloccoWeb(web) }, { role: "user", content: domanda }]);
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
