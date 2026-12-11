// v260: 🎯 missioni nell'ufficio H24 (anche ad app chiusa): una all'ora, max 3 al giorno, ricerca web sempre,
// «importante sì» solo con fonte, notifica senza testo della missione, risultati ritirati dall'app e cancellati dopo «presi».
// uso: node replica/test/worker/missioni_h24.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), ntfy = [], ia = [], tav = [];
let RISP = "IMPORTANTE: SI\nSINTESI: Nuovo bando da 5 milioni.\nFONTI:\nhttps://regione.campania.it/bando";
const AI = { run: async (m, inp) => { ia.push({ s: inp.messages[0].content, u: inp.messages[inp.messages.length - 1].content }); return { choices: [{ message: { content: RISP } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.startsWith("https://ntfy.sh")) { ntfy.push(JSON.parse(o.body)); return new Response("{}"); }
  if (url.startsWith("https://api.tavily.com")) { tav.push(JSON.parse(o.body).query); return new Response(JSON.stringify({ results: [{ title: "Bando", url: "https://regione.campania.it/bando", content: "Bando efficientamento" }] })); }
  if (url.startsWith("https://api.groq.com") && url.endsWith("/chat/completions")) { const b = JSON.parse(o.body); ia.push({ s: b.messages[0].content, u: b.messages[b.messages.length - 1].content, groq: true }); return new Response(JSON.stringify({ choices: [{ message: { content: RISP } }] })); }
  return new Response("{}", { status: 404 }); };
const PW = "a".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, corpo) => { const c = ctx(); const H = { Origin: APP, "x-studio": PW }; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); return r.json(); };
const giro = async () => { const c = ctx(); await W.scheduled({ cron: "0 * * * *" }, env, c); await Promise.all(c.att); };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const SIS = "Sei un tecnico che sorveglia... IMPORTANTE: SI oppure NO";
const mi = (id, f, ult = 0, attiva = true) => ({ id, t: "bandi efficientamento energetico Campania " + id, f, attiva, ult });
const sync = (missioni, chiavi = { tkey: "t", gkey: "g" }) => chiama("/studio/sync", { pratiche: [], impronte: [], comuni: [], amici: [], missioni, sisMiss: SIS, chiavi, ntfy: "topic-x", app: APP + "/super-agente/" });
await sync([mi("m1", "g1"), mi("m2", "g1", Date.now() - 3600e3), mi("m3", "g1", 0, false)]);
await giro();
let R = await chiama("/studio/risultati");
ok(R.missioni.length === 1 && R.missioni[0].mid === "m1", "primo giro: una sola missione (m1); m2 fatta un'ora fa e m3 in pausa non partono");
ok(tav.length === 1 && ia.some((x) => x.s.includes("RICERCA WEB") && x.u.includes("ARGOMENTO DA CONTROLLARE")), "ricerca web fatta e passata all'IA");
ok(R.missioni[0].esito === "importante" && R.missioni[0].links.includes("https://regione.campania.it/bando"), "«sì» con fonte = importante");
const n = ntfy.find((x) => /Missione/.test(x.title));
ok(n && !/bandi efficientamento/.test(JSON.stringify(n)) && n.tags[0] === "dart", "notifica senza il testo della missione");
await giro(); R = await chiama("/studio/risultati"); ok(R.missioni.length === 1, "non più di una all'ora");
// «sì» senza fonti nel testo e senza ricerca: da verificare
await chiama("/studio/presi", { ids: R.missioni.map((x) => x.id) }); ok((await chiama("/studio/risultati")).missioni.length === 0, "dopo il ritiro dell'app il risultato si cancella");
RISP = "IMPORTANTE: NO\nSINTESI: Niente di nuovo.\nFONTI:";
await sync([mi("n1", "g1"), mi("n2", "g1"), mi("n3", "g1"), mi("n4", "g1")]); KV.delete("miss_st");
await giro(); const S0 = JSON.parse(KV.get("miss_st")); S0.ultimo = 0; KV.set("miss_st", JSON.stringify(S0));
await giro(); const S1 = JSON.parse(KV.get("miss_st")); S1.ultimo = 0; KV.set("miss_st", JSON.stringify(S1));
await giro(); const S2 = JSON.parse(KV.get("miss_st")); S2.ultimo = 0; KV.set("miss_st", JSON.stringify(S2));
await giro(); R = await chiama("/studio/risultati");
ok(R.missioni.length === 3 && R.missioniSt.n === 3 && R.missioni.every((x) => x.esito === "niente"), "massimo 3 al giorno: la quarta aspetta domani");
// settimanale: oggi non è il giorno scelto → non parte
const oggi = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", weekday: "short" }).format(new Date());
const idx = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[oggi];
KV.delete("miss_st"); await chiama("/studio/presi", { ids: R.missioni.map((x) => x.id) });
await sync([mi("w1", idx === 1 ? "s3" : "s1")]); await giro(); R = await chiama("/studio/risultati");
ok(R.missioni.length === 0, "una missione settimanale non parte nel giorno sbagliato");
// senza chiavi di ricerca e senza Gemini: non lavora senza verifica sul web
KV.delete("miss_st"); ia.length = 0; await sync([mi("z1", "g1")], {}); await giro(); R = await chiama("/studio/risultati");
ok(R.missioni.length === 0 && /ricerca web/.test(R.missioniSt.errore) && !ia.some((x) => x.s.includes("IMPORTANTE")), "senza ricerca web non lavora: lo dice");
console.log(ko ? `${ko} controlli falliti` : "TUTTO OK"); process.exit(ko ? 1 : 0);
