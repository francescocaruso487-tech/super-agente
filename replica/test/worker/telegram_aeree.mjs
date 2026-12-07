// v202: Telegram nel Worker (collegamento col codice, solo la chat di Francesco, vocali con Whisper, 👍/👎, ritiro dall'app)
// e foto aeree storiche (solo GetMap del Geoportale). uso: node replica/test/worker/telegram_aeree.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), tg = [], pcn = [];
const AI = { run: async (m, inp) => { if (/whisper/.test(m)) return { text: " Ricordami di chiamare il Comune per la CILA. " };
  return { choices: [{ message: { content: inp.messages[0].content.includes("JSON") ? '{"ora":"Proporre il bonus","perche":"risparmio","nulla":false}' : "Va bene, lo segno.\nDA FARE: chiamare il Comune per la CILA" } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.startsWith("https://api.telegram.org/file/")) return new Response(new Uint8Array([1, 2, 3]));
  if (url.startsWith("https://api.telegram.org/bot")) { const met = url.split("/").pop(), b = JSON.parse(o.body || "{}"); tg.push({ met, b });
    if (met === "getMe") return Response.json({ ok: true, result: { username: "StudioFraBot" } });
    if (met === "getFile") return Response.json({ ok: true, result: { file_path: "voice/1.oga" } });
    return Response.json({ ok: true, result: {} }); }
  if (url.startsWith("http://wms.pcn.minambiente.it/")) { pcn.push(url); return new Response(new Uint8Array([137, 80]), { headers: { "content-type": "image/jpeg" } }); }
  if (url.startsWith("https://ntfy.sh")) return new Response("{}");
  return new Response("{}", { status: 404 }); };
const PW = "d".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, { corpo, studio, hd = {}, origin = APP } = {}) => { const c = ctx(); const H = { ...hd }; if (origin) H.Origin = origin; if (studio) H["x-studio"] = studio; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {} return [r.status, j, r]; };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
await chiama("/studio/sync", { corpo: { pratiche: [{ id: "p1", titolo: "Bagno", figNome: "Geometra", prio: 1, sistema: "Rispondi in JSON", domanda: "ci ripensi?", queryWeb: "" }], chiavi: {}, ntfy: "" }, studio: PW });
let [st, d] = await chiama("/studio/telegram", { corpo: { token: "123456:" + "A".repeat(35) }, studio: "e".repeat(48) }); ok(st === 403, "senza la password dell'ufficio non si collega Telegram");
[st, d] = await chiama("/studio/telegram", { corpo: { token: "sbagliato" }, studio: PW }); ok(st === 400, "token sbagliato rifiutato");
[st, d] = await chiama("/studio/telegram", { corpo: { token: "123456:" + "A".repeat(35) }, studio: PW });
const cfg = JSON.parse(KV.get("tg")), wh = tg.find((x) => x.met === "setWebhook");
ok(st === 200 && d.tg.bot === "StudioFraBot" && /^\d{6}$/.test(d.tg.codice) && !d.tg.collegato, "collegato il bot, codice di 6 cifre");
ok(wh && wh.b.url === BASE + "/tg/" + cfg.seg && wh.b.secret_token === cfg.seg, "webhook con indirizzo e segreto");
const manda = (up, seg = cfg.seg, tok = cfg.seg) => chiama("/tg/" + seg, { corpo: up, hd: { "X-Telegram-Bot-Api-Secret-Token": tok }, origin: "" });
[st] = await manda({ message: { chat: { id: 9, type: "private" }, text: "/start " + cfg.codice } }, cfg.seg, "falso"); ok(st === 403, "webhook senza il segreto giusto rifiutato");
await manda({ message: { chat: { id: 7, type: "private" }, text: "/start 000000" } }); ok(!JSON.parse(KV.get("tg")).chat, "codice sbagliato: non collega");
await manda({ message: { chat: { id: 7, type: "private" }, text: "/start " + cfg.codice } }); ok(JSON.parse(KV.get("tg")).chat === 7, "/start CODICE collega la chat");
let n = tg.length; await manda({ message: { chat: { id: 99, type: "private" }, text: "ciao" } }); ok(!tg.slice(n).some((x) => x.met === "sendMessage" && x.b.chat_id === 99), "un estraneo non riceve risposte");
n = tg.length; await manda({ message: { chat: { id: 7, type: "private" }, voice: { file_id: "v1" } } });
const risp = tg.slice(n).find((x) => x.met === "sendMessage"); ok(risp && /lo segno/.test(risp.b.text) && /Ricordami di chiamare/.test(risp.b.text), "vocale trascritto e risposta del tecnico");
let [, R] = await chiama("/studio/risultati", { studio: PW }); ok(R.telegram.length === 1 && R.telegram[0].voce && /DA FARE/.test(R.telegram[0].a) && R.tg.collegato, "l'app ritira i messaggi di Telegram");
// soluzione di notte → anche su Telegram con 👍/👎
n = tg.length; { const c = ctx(); await W.scheduled({}, env, c); await Promise.all(c.att); }
const not = tg.slice(n).find((x) => x.met === "sendMessage" && x.b.reply_markup); ok(not && /Soluzione migliore/.test(not.b.text) && not.b.reply_markup.inline_keyboard[0].length === 2, "soluzione notturna su Telegram con i tasti");
const rid = not.b.reply_markup.inline_keyboard[0][0].callback_data.slice(2);
await manda({ callback_query: { id: "q1", from: { id: 7 }, data: "s:" + rid, message: { message_id: 5 } } });
[, R] = await chiama("/studio/risultati", { studio: PW }); ok(R.tgDec.length === 1 && R.tgDec[0].ok === true && R.tgDec[0].rid === rid, "👍 registrato per l'app");
await chiama("/studio/presi", { corpo: { ids: [R.telegram[0].id, R.tgDec[0].id] }, studio: PW });
[, R] = await chiama("/studio/risultati", { studio: PW }); ok(!R.telegram.length && !R.tgDec.length, "dopo il ritiro la coda è vuota");
// ☀️ Buongiorno (comando /oggi, alle 8 parte da solo col Cron)
{ const D = JSON.parse(KV.get("dati")); const oggi = new Date().toISOString().slice(0, 10); D.agenda = [{ id: "p1", titolo: "CILA bagno", prio: 1, perche: "scade la CILA", agg: Date.now(), compiti: [{ t: "Depositare la CILA", d: oggi, h: "10:00" }] }, { id: "p2", titolo: "APE villetta", prio: 2, agg: Date.now() - 20 * 864e5, compiti: [] }]; KV.set("dati", JSON.stringify(D)); }
n = tg.length; await manda({ message: { chat: { id: 7, type: "private" }, text: "/oggi" } });
const bg = tg.slice(n).find((x) => x.met === "sendMessage"); ok(bg && /Buongiorno/.test(bg.b.text) && /oggi ore 10:00: Depositare la CILA/.test(bg.b.text) && /Prima di tutto/.test(bg.b.text) && /Ferme da più di 10 giorni:<\/b> APE villetta/.test(bg.b.text), "Buongiorno con scadenze, urgenze e pratiche ferme");
// foto aeree
let [s1, , r1] = await chiama("/aeree?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&SERVICE=WMS&REQUEST=GetMap&LAYERS=OI.ORTOIMMAGINI.1994.33&BBOX=41,14,41.1,14.1", { origin: "" });
ok(s1 === 200 && pcn.length === 1 && pcn[0].startsWith("http://wms.pcn.minambiente.it/ogc?map=") && r1.headers.get("access-control-allow-origin"), "foto aerea 1994 passa dal ponte");
[s1] = await chiama("/aeree?map=/etc/passwd&REQUEST=GetMap", { origin: "" }); ok(s1 === 400 && pcn.length === 1, "solo le mappe del Geoportale");
[s1] = await chiama("/aeree?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&REQUEST=GetCapabilities", { origin: "" }); ok(s1 === 400, "solo GetMap");
console.log(ko ? `FALLITI ${ko}` : "TUTTO OK"); process.exit(ko ? 1 : 0);
