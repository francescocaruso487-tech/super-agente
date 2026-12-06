// v198: prova del Worker (ponte + ufficio) in node, con KV e fetch finti: chat affidata alla chiusura dell'app
// uso: node replica/test/worker/chat_ufficio.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), env = { STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); } } };
const inviati = []; let lentoGroq = false;
globalThis.fetch = async (url, o = {}) => {
  url = String(url); inviati.push(url);
  if (url.startsWith("https://ntfy.sh")) { inviati.push("NTFY " + o.body); return new Response("{}"); }
  if (url.includes("api.groq.com") && url.endsWith("/models")) return new Response(JSON.stringify({ data: [{ id: "openai/gpt-oss-120b" }] }));
  if (url.includes("api.groq.com")) { if (lentoGroq) throw Object.assign(new Error("timeout"), { name: "TimeoutError" }); return new Response(JSON.stringify({ choices: [{ message: { content: "Per la veranda serve l'accertamento di conformità.\nFATTO: veranda da sanare" } }] })); }
  if (url.includes("openrouter.ai")) return new Response("{}", { status: 429 });
  return new Response("{}", { status: 404 });
};
const PW = "a".repeat(48), APP = "https://francescocaruso487-tech.github.io";
const chiama = async (path, corpo, testo) => { const ctx = { att: [], waitUntil(p) { this.att.push(p); } };
  const r = await W.fetch(new Request("https://ponte.x.workers.dev" + path, { method: corpo || testo ? "POST" : "GET", headers: testo ? { Origin: APP, "Content-Type": "text/plain" } : { Origin: APP, "x-studio": PW, "Content-Type": "application/json" }, body: testo ? testo : corpo ? JSON.stringify(corpo) : undefined }), env, ctx);
  await Promise.all(ctx.att); return [r.status, await r.json().catch(() => ({}))]; };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
let [st, d] = await chiama("/"); ok(d.chat === true, "il ponte dice che sa finire le chat");
await chiama("/studio/sync", { pratiche: [], chiavi: { gkey: "gsk_x", okey: "sk-or" }, ntfy: "topic-prova", app: APP + "/super-agente/" });
// beacon: testo semplice, password nel corpo
const job = { pw: PW, id: "p1:123", pid: "p1", uD: 123, titolo: "Sanatoria veranda – Caserta", fig: "Geometra", msgs: [{ role: "system", content: "Sei il geometra" }, { role: "user", content: "{{CLIENTE.NOME}} chiede: come sano la veranda?" }] };
[st, d] = await chiama("/studio/chat", null, JSON.stringify({ ...job, pw: "b".repeat(48) })); ok(st === 403, "password sbagliata rifiutata");
[st, d] = await chiama("/studio/chat", null, JSON.stringify(job)); ok(st === 200 && d.ok, "domanda affidata accettata");
[st, d] = await chiama("/studio/risultati");
ok((d.chat || []).length === 1 && d.chat[0].uD === 123 && /accertamento/.test(d.chat[0].testo), "risposta pronta per l'app: " + JSON.stringify((d.chat || [])[0] || {}).slice(0, 90));
ok(inviati.some((x) => x.startsWith("NTFY") && x.includes("Risposta pronta") && x.includes("vai=pratica:p1") && !x.includes("FATTO")), "notifica «💬 Risposta pronta» che apre la pratica");
ok((d.attesa || []).length === 0, "niente più in attesa");
await chiama("/studio/presi", { ids: ["p1:123"] }); [st, d] = await chiama("/studio/risultati"); ok((d.chat || []).length === 0, "presa dall'app: cancellata");
// IA lente alla chiusura: resta in attesa e la finisce il giro dell'ora
lentoGroq = true; await chiama("/studio/chat", null, JSON.stringify({ ...job, id: "p1:456", uD: 456 }));
[st, d] = await chiama("/studio/risultati"); ok((d.attesa || []).includes("p1:456") && !(d.chat || []).length, "IA lente: la domanda resta in attesa");
lentoGroq = false; { const ctx = { att: [], waitUntil(p) { this.att.push(p); } }; await W.scheduled({}, env, ctx); await Promise.all(ctx.att); }
[st, d] = await chiama("/studio/risultati"); ok((d.chat || []).some((x) => x.uD === 456) && !(d.attesa || []).length, "il giro dell'ora la finisce");
console.log(ko ? `FALLITI ${ko}` : "TUTTO OK"); process.exit(ko ? 1 : 0);
