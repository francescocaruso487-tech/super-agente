// v226: 📚 studio dei settori nell'ufficio H24: ogni ora 2 tecnici studiano tutte le novità del loro settore sui loro portali,
// ricerca web obbligatoria (senza fonti non si salva niente), risultati ritirati dall'app e cancellati con «presi».
// In più Telegram senza tecnico scelto: risponde quello del settore giusto (parole della domanda).
// uso: node replica/test/worker/studio_h24.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), ia = [], tav = []; let tavVuoto = false;
const AI = { run: async (m, inp) => { const s = inp.messages[0].content; ia.push(s);
  if (s.includes("ora di STUDIO")) return { choices: [{ message: { content: "SAPERE | Nuova asta BTP Valore a dicembre 2026 con premio fedeltà 0,8% | W1\nSTRUMENTO | Simulatore COVIP | confronta i costi dei fondi pensione | W1" } }] };
  return { choices: [{ message: { content: "Risponde il Consulente finanziario: ok" } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
const tg = [];
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.startsWith("https://api.tavily.com")) { tav.push(JSON.parse(o.body).query); return new Response(JSON.stringify({ results: tavVuoto ? [] : [{ title: "MEF Tesoro", url: "https://www.dt.mef.gov.it/x" + tav.length, content: "BTP Valore dicembre 2026" }] })); }
  if (url.startsWith("https://api.groq.com") && url.endsWith("/chat/completions")) { const b = JSON.parse(o.body); return new Response(JSON.stringify(await AI.run("groq", { messages: b.messages }))); }
  if (url.startsWith("https://api.telegram.org")) { tg.push({ url, b: o.body ? JSON.parse(o.body) : {} }); return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } })); }
  if (url.startsWith("https://ntfy.sh")) return new Response("{}");
  return new Response("{}", { status: 404 }); };
const PW = "a".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, corpo) => { const c = ctx(); const H = { Origin: APP, "x-studio": PW }; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); return r.json(); };
const giro = async () => { const c = ctx(); await W.scheduled({ cron: "0 * * * *" }, env, c); await Promise.all(c.att); };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const fig = (id, nome, parole) => ({ id, nome, ic: "x", ruolo: nome, parole, studio: { sistema: `Sei ${nome}. È la tua ora di STUDIO quotidiano`, domanda: "Studia adesso", q: [`novità ${nome} dicembre 2026`, `${nome} novità MEF Consob`] } });
const figure = [fig("patrimonio", "Consulente finanziario", ["btp", "da investire"]), fig("ingegnere", "Ingegnere", ["solaio", "sismic"]), fig("geometra", "Geometra", ["cila"])];
await chiama("/studio/sync", { pratiche: [], impronte: [], comuni: [], amici: [], figure, chiavi: { tkey: "t", gkey: "g" }, app: APP + "/super-agente/" });
await giro();
let R = await chiama("/studio/risultati");
ok(R.studioSet.length === 2, "primo giro: studiano 2 tecnici (" + R.studioSet.map((x) => x.fig).join(", ") + ")");
ok(tav.includes("novità Consulente finanziario dicembre 2026") && tav.includes("Consulente finanziario novità MEF Consob"), "due ricerche web sulle sue fonti");
ok(R.studioSet[0].web.length === 2 && /SAPERE \|/.test(R.studioSet[0].testo) && ia.some((s) => s.includes("RICERCA WEB")), "risultati web passati all'IA e salvati con le fonti");
// v296: regole finanza anche ad app chiusa
{ const fin = R.studioSet.find((x) => x.fig === "patrimonio"), altro = R.studioSet.find((x) => x.fig !== "patrimonio");
  ok(fin && !/Informazione generale, non consulenza personalizzata/.test(fin.testo), "finanza: nessuna avvertenza fissa (scelta di Francesco, v380)");
  ok(altro && !/consulenza personalizzata/.test(altro.testo), "altri tecnici: nessuna avvertenza finanziaria");
  ok(ia.some((s) => /Consulente finanziario/.test(s) && /REGOLE FINANZA/.test(s)) && !ia.some((s) => /Sei Ingegnere/.test(s) && /REGOLE FINANZA/.test(s)), "regole fisse nel prompt solo dei tecnici di finanza"); }
await giro(); R = await chiama("/studio/risultati");
ok(R.studioSet.length === 2, "un giro all'ora: subito dopo non ristudia");
await chiama("/studio/presi", { ids: R.studioSet.map((x) => x.id) }); R = await chiama("/studio/risultati");
ok(R.studioSet.length === 0 && Object.keys(R.studioSetSt.fatte).length === 2, "«presi» cancella i risultati, lo stato resta");
const st = JSON.parse(KV.get("studio_st")); st.ultimo = 0; KV.set("studio_st", JSON.stringify(st)); tavVuoto = true;
await giro(); R = await chiama("/studio/risultati");
ok(R.studioSet.length === 0 && /fonte web|chiave/.test(R.studioSetSt.errore), "senza fonti web non si salva niente (" + R.studioSetSt.errore + ")");
// con il Cron dei 5 minuti lo studio ha un giro suo (dalla mezz'ora) e il giro dell'ora non lo rifà
{ const st2 = JSON.parse(KV.get("studio_st")); st2.ultimo = 0; st2.fatte = {}; KV.set("studio_st", JSON.stringify(st2)); tavVuoto = false;
  const RealDate = Date; const fisso = new RealDate(); fisso.setUTCMinutes(40);
  const vecchioMin = Date.prototype.getUTCMinutes; Date.prototype.getUTCMinutes = function () { return 40; };
  const c = ctx(); await W.scheduled({ cron: "*/5 * * * *" }, env, c); await Promise.all(c.att); Date.prototype.getUTCMinutes = vecchioMin;
  R = await chiama("/studio/risultati"); ok(R.studioSet.length === 2, "Cron dei 5 minuti (minuto 40): studiano 2 tecnici nel giro loro");
  const st3 = JSON.parse(KV.get("studio_st")); st3.ultimo = 0; KV.set("studio_st", JSON.stringify(st3)); await giro(); R = await chiama("/studio/risultati");
  ok(R.studioSet.length === 2, "con il Cron dei 5 minuti acceso il giro dell'ora non fa lo studio"); }
// Telegram senza tecnico scelto
KV.set("tg", JSON.stringify({ token: "T", chat: 5, seg: "s".repeat(32), bot: "b" })); tavVuoto = false;
const n0 = ia.length;
{ const c = ctx(); await W.fetch(new Request(BASE + "/tg/" + "s".repeat(32), { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": "s".repeat(32) }, body: JSON.stringify({ update_id: 1, message: { message_id: 1, chat: { id: 5, type: "private" }, from: { id: 5 }, text: "Ho 10.000 euro da investire, meglio i btp?" } }) }), env, c); await Promise.all(c.att); }
const sTg = ia.slice(n0).find((s) => /Telegram/.test(s)) || "";
ok(/Sei il Consulente finanziario/.test(sTg), "Telegram: risponde il Consulente finanziario anche senza sceglierlo (" + sTg.slice(0, 50) + ")");
console.log(ko ? `\n${ko} PROBLEMI` : "\nTUTTO OK"); process.exit(ko ? 1 : 0);
