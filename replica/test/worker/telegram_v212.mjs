// v212: bot Telegram potenziato (menu, tecnico a scelta con web, promemoria, foto, documenti, nuovo cliente, resoconto della sera)
// uso: node replica/test/worker/telegram_v212.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), tg = [], chiamateIA = [], cerche = [];
const AI = { run: async (m, inp) => { chiamateIA.push({ m, inp });
    if (/whisper/.test(m)) return { text: AI.voce || "" };
    const c = inp.messages[inp.messages.length - 1].content;
    if (Array.isArray(c)) return { choices: [{ message: { content: '{"tipo":"foto sopralluogo","titolo":"Bagno piano terra","descr":"Si vede una parete del bagno con macchie di umidità in basso.","punti":["Umidità di risalita sulla parete"],"cat":"Foto e sopralluogo","pratica":"P1"}' } }] };
    if (/TESTO DEL DOCUMENTO/.test(c)) return { choices: [{ message: { content: '{"tipo":"visura","titolo":"Visura catastale","descr":"Visura dell\'appartamento.","punti":["Categoria A/2, rendita 500 euro"],"scadenze":[],"cat":"Catasto","pratica":""}' } }] };
    return { choices: [{ message: { content: "Per la CILA serve l'asseverazione del tecnico [W1]." } }] }; },
  toMarkdown: async (f) => [{ name: f[0].name, data: "VISURA CATASTALE Foglio 3 particella 120 sub 4 categoria A/2 rendita 500" }] };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
let msgId = 100;
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.startsWith("https://api.telegram.org/file/")) return new Response(new Uint8Array([255, 216, 255, 1, 2, 3]));
  if (url.startsWith("https://api.telegram.org/bot")) { const met = url.split("/").pop(), b = JSON.parse(o.body || "{}"); tg.push({ met, b });
    if (met === "getMe") return Response.json({ ok: true, result: { username: "StudioFraBot" } });
    if (met === "getFile") return Response.json({ ok: true, result: { file_path: "photos/1.jpg" } });
    return Response.json({ ok: true, result: { message_id: ++msgId } }); }
  if (url.startsWith("https://api.tavily.com")) { cerche.push(JSON.parse(o.body).query); return Response.json({ results: [{ title: "CILA - Portale", url: "https://www.mit.gov.it/cila", content: "La CILA..." }] }); }
  if (url.startsWith("https://ntfy.sh")) return new Response("{}");
  return new Response("{}", { status: 404 }); };
const PW = "d".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, { corpo, studio, hd = {}, origin = APP } = {}) => { const c = ctx(); const H = { ...hd }; if (origin) H.Origin = origin; if (studio) H["x-studio"] = studio; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {} return [r.status, j, r, t]; };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const oggi = new Date().toISOString().slice(0, 10);
await chiama("/studio/sync", { studio: PW, corpo: { chiavi: { tkey: "tv" }, ntfy: "", figure: [{ id: "geometra", nome: "Geometra", ic: "📐", ruolo: "pratiche edilizie" }, { id: "ingegnere", nome: "Ingegnere", ic: "🏗️", ruolo: "strutture" }, { id: "avvocato", nome: "Avvocato", ic: "⚖️", ruolo: "contratti" }],
  pratiche: [{ id: "p1", titolo: "Bagno e caldaia", figNome: "Geometra", prio: 1 }, { id: "p2", titolo: "APE villetta", figNome: "Esperto energia", prio: 2 }],
  agenda: [{ id: "p1", titolo: "Bagno e caldaia", prio: 1, fase: "Progetto", perche: "scade la CILA", agg: Date.now(), compiti: [{ t: "Depositare la CILA", d: oggi, h: "10:00" }] }, { id: "p2", titolo: "APE villetta", prio: 2, agg: Date.now(), compiti: [] }],
  impronte: [{ id: "p1", titolo: "Bagno e caldaia", stato: "aperta", fig: "Geometra", vant: "Bonus ristrutturazioni 50%; Conto Termico 3.0" }] } });
await chiama("/studio/telegram", { corpo: { token: "123456:" + "A".repeat(35) }, studio: PW });
const cfg = JSON.parse(KV.get("tg"));
ok(tg.some((x) => x.met === "setMyCommands" && x.b.commands.some((c) => c.command === "pratiche")), "📋 comandi del bot registrati");
const manda = async (message) => { const n = tg.length; await chiama("/tg/" + cfg.seg, { corpo: { message: { chat: { id: 7, type: "private" }, message_id: ++msgId, ...message } }, hd: { "X-Telegram-Bot-Api-Secret-Token": cfg.seg }, origin: "" }); return tg.slice(n); };
const tasto = async (data) => { const n = tg.length; await chiama("/tg/" + cfg.seg, { corpo: { callback_query: { id: "q" + Math.random(), from: { id: 7 }, data, message: { message_id: 5 } } }, hd: { "X-Telegram-Bot-Api-Secret-Token": cfg.seg }, origin: "" }); return tg.slice(n); };
const testi = (L) => L.filter((x) => x.met === "sendMessage").map((x) => x.b.text).join("\n---\n");
let L = await manda({ text: "/start " + cfg.codice });
ok(L.some((x) => x.met === "sendMessage" && x.b.reply_markup && x.b.reply_markup.keyboard && /Ecco cosa so fare/.test(x.b.text)), "5) al collegamento arrivano l'aiuto e il menu a tasti");
// 5) menu
L = await manda({ text: "📋 Pratiche" }); let s = L.find((x) => x.met === "sendMessage");
ok(s && /Pratiche in corso/.test(s.b.text) && s.b.reply_markup.inline_keyboard[0][0].callback_data === "p:p1", "5) Pratiche: elenco con un tasto per pratica (prima l'urgente)");
L = await tasto("p:p1"); ok(/Bagno e caldaia[\s\S]*Fase: Progetto[\s\S]*Depositare la CILA[\s\S]*Bonus ristrutturazioni/.test(testi(L)), "5) tocco una pratica: fase, cose da fare e vantaggi");
L = await manda({ text: "📌 Scadenze" }); ok(/Depositare la CILA/.test(testi(L)), "5) Scadenze");
L = await manda({ text: "💰 Vantaggi" }); ok(/Conto Termico 3.0/.test(testi(L)), "5) Vantaggi");
// 4) tecnico a scelta + web
L = await manda({ text: "Ingegnere: per spostare un tramezzo serve la CILA?" });
let r = testi(L), sis = chiamateIA[chiamateIA.length - 1].inp.messages[0].content;
ok(/^🏗️ Ingegnere:/.test(r) && /Sei il Ingegnere|Sei l'Ingegnere|Sei il Ingegnere/.test(sis.replace("Sei il Ingegnere", "Sei il Ingegnere")), "4) «Ingegnere: …» risponde l'ingegnere");
ok(cerche.length === 1 && /RICERCA WEB/.test(sis) && /Controllato sul web[\s\S]*mit\.gov\.it/.test(r), "4) prima cerca sul web e mostra le fonti");
L = await tasto("f:avvocato"); ok(JSON.parse(KV.get("tg_fig")).id === "avvocato" && L.some((x) => x.met === "answerCallbackQuery" && /Avvocato/.test(x.b.text)), "4) tasto Tecnico: scelto l'avvocato");
const nC = cerche.length; L = await manda({ text: "grazie" }); ok(/^⚖️ Avvocato:/.test(testi(L)) && cerche.length === nC, "4) per un «grazie» niente ricerca, risponde chi ho scelto");
// 3) promemoria
L = await manda({ text: "Ricordami tra 2 ore di chiamare il Comune" });
let P = JSON.parse(KV.get("tg_prom") || "[]");
ok(P.length === 1 && Math.abs(P[0].t - Date.now() - 2 * 36e5) < 60000 && P[0].cosa === "chiamare il Comune" && /te lo ricordo/.test(testi(L)), "3) «ricordami tra 2 ore…» capito: " + (P[0] || {}).cosa);
L = await manda({ text: "ricordami domani alle 10 di mandare la PEC al Genio Civile" }); P = JSON.parse(KV.get("tg_prom"));
const p2 = P[1], hh = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", day: "2-digit" }).format(new Date(p2.t));
ok(p2 && /10:00/.test(hh) && /domani alle 10:00/.test(testi(L)) && p2.cosa === "mandare la PEC al Genio Civile", "3) «domani alle 10» = ore 10 italiane: " + hh + " · " + p2.cosa);
L = await manda({ text: "Ricordami venerdì alle 3 e mezza la riunione col geometra" }); P = JSON.parse(KV.get("tg_prom"));
ok(P[2] && /15:30/.test(new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" }).format(new Date(P[2].t))) && /venerd|oggi|domani/.test(testi(L)), "3) «venerdì alle 3 e mezza» = 15:30 · " + P[2].cosa);
L = await manda({ text: "Ricordami di comprare la carta per la stampante" }); ok(JSON.parse(KV.get("tg_prom")).length === 3 && /DA FARE|CILA/.test(testi(L)) === true, "3) senza orario resta un «DA FARE» per l'app, come prima");
// arriva l'ora: Cron ogni 5 minuti
{ const P2 = JSON.parse(KV.get("tg_prom")); P2[0].t = Date.now() - 1000; KV.set("tg_prom", JSON.stringify(P2)); }
const nIA = chiamateIA.length, n0 = tg.length; { const c = ctx(); await W.scheduled({ cron: "*/5 * * * *", scheduledTime: Date.parse(oggi + "T10:20:00Z") }, env, c); await Promise.all(c.att); }
L = tg.slice(n0); s = L.find((x) => x.met === "sendMessage" && /Promemoria/.test(x.b.text));
ok(s && /chiamare il Comune/.test(s.b.text) && s.b.reply_markup.inline_keyboard[0].length === 3, "3) all'ora giusta arriva il promemoria con ✅ / ⏰ / 📅");
ok(chiamateIA.length === nIA, "3) il giro dei 5 minuti non fa lavorare le IA (il giro completo resta ogni ora)");
const rid = s.b.reply_markup.inline_keyboard[0][1].callback_data; await tasto(rid); P = JSON.parse(KV.get("tg_prom"));
ok(P[0].inv === 0 && P[0].t > Date.now() + 59 * 60000, "3) «Tra 1 ora» lo rimanda");
await tasto("r:ok:" + P[0].id); ok(JSON.parse(KV.get("tg_prom")).length === 2, "3) «Fatto» lo toglie");
L = await manda({ text: "⏰ Promemoria" }); ok(/PEC al Genio Civile/.test(testi(L)), "5) tasto Promemoria: elenco");
// 1) foto
L = await manda({ photo: [{ file_id: "pic-small", file_size: 1000 }, { file_id: "pic-big", file_size: 90000 }], caption: "sopralluogo bagno" });
s = L.find((x) => x.met === "sendMessage"); let M = JSON.parse(KV.get("tg_media"))[0];
ok(s && /Foto ricevuta/.test(s.b.text) && /Bagno e caldaia/.test(s.b.text) && /umidità/.test(s.b.text) && M.fid === "pic-big" && M.pid === "p1" && M.cat === "Foto e sopralluogo", "1) foto descritta e collegata alla pratica giusta");
const visto = chiamateIA.find((x) => Array.isArray(x.inp.messages[0].content)); ok(visto && /^data:image\/jpeg;base64,/.test(visto.inp.messages[0].content[1].image_url.url), "1) la foto va all'IA di Cloudflare che vede le immagini");
L = await manda({ text: "c'è anche una crepa sopra la finestra", reply_to_message: { message_id: M.bm, text: s.b.text } });
ok(/Nota aggiunta alla foto/.test(testi(L)), "1) nota aggiunta rispondendo al messaggio della foto");
// 2) documento PDF
L = await manda({ document: { file_id: "doc1", file_name: "visura.pdf", mime_type: "application/pdf", file_size: 50000 } });
s = L.find((x) => x.met === "sendMessage"); M = JSON.parse(KV.get("tg_media"))[1];
ok(s && /Documento ricevuto/.test(s.b.text) && /rendita 500/.test(s.b.text) && M.cat === "Catasto" && !M.pid && s.b.reply_markup.inline_keyboard.length === 3, "2) PDF letto, riassunto, e scelta della pratica coi tasti");
await tasto(s.b.reply_markup.inline_keyboard[1][0].callback_data); ok(JSON.parse(KV.get("tg_media"))[1].pid === "p2", "2) tocco la pratica: il documento va lì");
// 6) nuovo cliente: il testo non va a nessuna IA
const nIA2 = chiamateIA.length; L = await manda({ text: "Nuovo cliente, Mario Rossi, sanatoria di una veranda a Marcianise" });
ok(/Nuova pratica pronta/.test(testi(L)) && chiamateIA.length === nIA2, "6) nuovo cliente: pratica pronta e il nome non va all'IA");
s = L.find((x) => x.met === "sendMessage"); await tasto(s.b.reply_markup.inline_keyboard[0][1].callback_data);
L = await manda({ text: "➕ Nuovo cliente" }); ok(L.some((x) => x.b.reply_markup && x.b.reply_markup.force_reply), "6) tasto Nuovo cliente: chiede cosa serve");
L = await manda({ text: "frazionamento in due unità ad Aversa", reply_to_message: { message_id: 1, text: L.find((x) => x.met === "sendMessage").b.text } }); ok(/Nuova pratica pronta/.test(testi(L)), "6) la risposta diventa la pratica nuova");
// l'app ritira tutto e scarica la foto
let [, R] = await chiama("/studio/risultati", { studio: PW }); const T = R.telegram;
const nuova = T.find((x) => x.tipo === "nuova" && /Rossi/.test(x.testo));
ok(nuova && nuova.fig === "ingegnere" && T.some((x) => x.tipo === "media" && x.foto && x.pid === "p1" && /crepa/.test(x.nota)) && T.some((x) => x.tipo === "media" && x.pid === "p2") && T.some((x) => x.tipo === "prom"), "app: ritira nuove pratiche (col tecnico scelto), foto con nota, documento spostato, promemoria");
const fm = T.find((x) => x.tipo === "media" && x.foto); let [sf, , , tf] = await chiama("/studio/file?m=" + fm.rif, { studio: PW });
ok(sf === 200 && tf.length > 0, "app: scarica la foto dal ponte");
[sf] = await chiama("/studio/file?m=" + fm.rif, { studio: "e".repeat(48) }); ok(sf === 403, "senza password niente foto");
// 7) resoconto della sera
{ KV.set("risultati", JSON.stringify([{ id: "r1", pid: "p1", j: { ora: "Usare il Conto Termico invece del bonus 50%", nulla: false }, d: Date.now() }])); }
L = await manda({ text: "🌙 Resoconto" }); r = testi(L);
ok(/Resoconto della sera[\s\S]*Conto Termico[\s\S]*Stanotte ci ripensano/.test(r), "7) resoconto: idee di oggi, domani, stanotte");
KV.delete("tg_sera"); const n7 = tg.length; { const c = ctx(); await W.scheduled({ cron: "*/5 * * * *", scheduledTime: Date.now() }, env, c); await Promise.all(c.att); }
const ora = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", hourCycle: "h23" }).format(new Date());
ok((ora >= 19 && ora <= 22) === tg.slice(n7).some((x) => /Resoconto della sera/.test(x.b.text || "")), "7) col Cron parte da solo solo tra le 19 e le 22 (ora: " + ora + ")");
console.log(ko ? `FALLITI ${ko}` : "TUTTO OK"); process.exit(ko ? 1 : 0);
