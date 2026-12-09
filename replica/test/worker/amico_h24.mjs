// v218: 🤝 amico di fiducia nell'ufficio H24 (anche ad app chiusa): un cliente all'ora, max 3 al giorno, ricerca web sempre,
// doppio controllo, notifica senza nomi, risultati ritirati dall'app e cancellati dopo «presi».
// uso: node replica/test/worker/amico_h24.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), ntfy = [], ia = [], tav = [];
const AI = { run: async (m, inp) => { const s = inp.messages[0].content, u = inp.messages[inp.messages.length - 1].content; ia.push({ s, u });
  if (s.includes("CONTROLLORE")) return { choices: [{ message: { content: "ESITO: CONFERMATO" } }] };
  if (s.includes("AMICO DI FIDUCIA")) return { choices: [{ message: { content: "**Come sta [cliente]** Bene.\n\n**Cosa gli conviene adesso**\n- **Conto Termico** — fino al 65%\n- **Polizza casa** — risparmio\n\n**Da tenere d'occhio**\n- Caldaia\n\n**Come ci ho ragionato**\n- perché sì\n---MESSAGGIO---\nCiao [cliente]!" } }] };
  return { choices: [{ message: { content: '{"nulla":true}' } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.startsWith("https://ntfy.sh")) { ntfy.push(JSON.parse(o.body)); return new Response("{}"); }
  if (url.startsWith("https://api.tavily.com")) { tav.push(JSON.parse(o.body).query); return new Response(JSON.stringify({ results: [{ title: "GSE Conto Termico", url: "https://www.gse.it/ct", content: "Conto Termico 3.0 in vigore" }] })); }
  if (url.startsWith("https://api.groq.com") && url.endsWith("/chat/completions")) { const b = JSON.parse(o.body); ia.push({ s: b.messages[0].content, u: "", groq: true }); return new Response(JSON.stringify(await AI.run("groq", { messages: b.messages }))); } // v224: nei giri automatici Groq viene prima di Cloudflare
  return new Response("{}", { status: 404 }); };
const PW = "a".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, corpo) => { const c = ctx(); const H = { Origin: APP, "x-studio": PW }; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); return r.json(); };
const giro = async () => { const c = ctx(); await W.scheduled({ cron: "0 * * * *" }, env, c); await Promise.all(c.att); };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const am = (id, attivo, d) => ({ id, rif: "ingegnere", figNome: "Ingegnere", ic: "🏗️", attivo, d, domanda: "IL TUO AMICO E CLIENTE: [cliente]. " + id, sistema: "Sei 🏗️ Ingegnere ... AMICO DI FIDUCIA", queryWeb: "bonus caldaia Caserta" });
const amici = [am("c1", false, Date.now() - 3 * 864e5), am("c2", true, 0), am("c3", false, 0), am("c4", false, 0), am("c5", false, 0)];
await chiama("/studio/sync", { pratiche: [], impronte: [], comuni: [], amici, sisCtrl: "Sei il CONTROLLORE QUALITÀ", chiavi: { tkey: "t", gkey: "g" }, ntfy: "topic-x", app: APP + "/super-agente/" });
await giro();
let R = await chiama("/studio/risultati");
ok(R.amici.length === 1 && R.amici[0].cid === "c2", "primo giro: prima il cliente con pratiche in corso (c2)");
ok(tav.includes("bonus caldaia Caserta") && ia.some((x) => x.s.includes("AMICO DI FIDUCIA") && x.s.includes("RICERCA WEB")), "ricerca web fatta e passata all'IA");
ok(R.amici[0].ctrl && R.amici[0].ctrl.esito === "ok" && ia.some((x) => x.groq && x.s.includes("AMICO DI FIDUCIA")) && ia.some((x) => !x.groq && x.s.includes("CONTROLLORE")), "doppio controllo con un'altra IA (scrive Groq, controlla Cloudflare)");
const n = ntfy.find((x) => /Amico di fiducia/.test(x.title));
ok(n && /2 consigli/.test(n.message) && n.click.includes("?vai=cliente:c2") && n.tags[0] === "handshake" && !/\[cliente\]/.test(JSON.stringify(n)), "notifica senza nomi che apre la scheda del cliente");
await giro(); R = await chiama("/studio/risultati");
ok(R.amici.length === 1, "non più di uno all'ora");
const avanti = () => { const S = JSON.parse(KV.get("amici_st")); S.ultimo = 0; KV.set("amici_st", JSON.stringify(S)); };
avanti(); await giro(); avanti(); await giro(); avanti(); await giro(); R = await chiama("/studio/risultati");
ok(R.amici.length === 3 && !R.amici.some((x) => x.cid === "c1"), "massimo 3 al giorno; c1 (studiato 3 giorni fa) aspetta");
ok(R.amiciSt && R.amiciSt.n === 3 && R.amiciSt.ok === 3, "stato per l'app: 3 fatti oggi");
await chiama("/studio/presi", { ids: R.amici.map((x) => x.id) }); R = await chiama("/studio/risultati");
ok(R.amici.length === 0, "dopo il ritiro dell'app i risultati si cancellano");
// senza chiavi di ricerca e senza Gemini: non lavora senza verifica sul web
KV.delete("amici_st"); ia.length = 0;
await chiama("/studio/sync", { pratiche: [], impronte: [], comuni: [], amici: [am("c9", true, 0)], sisCtrl: "x", chiavi: {}, ntfy: "topic-x" });
await giro(); R = await chiama("/studio/risultati");
ok(R.amici.length === 0 && /ricerca web/.test(R.amiciSt.errore) && !ia.some((x) => x.s.includes("AMICO DI FIDUCIA")), "senza ricerca web non studia: lo dice e riprova domani");
console.log(ko ? `${ko} controlli falliti` : "TUTTO OK"); process.exit(ko ? 1 : 0);
