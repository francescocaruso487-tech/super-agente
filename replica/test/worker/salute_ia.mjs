// v401: memoria dei guasti nel Worker: una IA che risponde 429 riposa 3 minuti, le altre rispondono subito.
// uso: node replica/test/worker/salute_ia.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), env = { STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); } } };
let groq = 0, cohere = 0;
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.startsWith("https://ntfy.sh")) return new Response("{}");
  if (url.includes("api.groq.com") && url.endsWith("/models")) return new Response(JSON.stringify({ data: [{ id: "openai/gpt-oss-120b" }] }));
  if (url.includes("api.groq.com")) { groq++; return new Response("{}", { status: 429 }); }
  if (url.includes("api.cohere.ai")) { cohere++; return new Response(JSON.stringify({ choices: [{ message: { content: "Risposta di Cohere sul solaio." } }] })); }
  return new Response("{}", { status: 404 });
};
const PW = "a".repeat(48), APP = "https://francescocaruso487-tech.github.io";
const chiama = async (path, corpo, testo) => { const ctx = { att: [], waitUntil(p) { this.att.push(p); } };
  const r = await W.fetch(new Request("https://ponte.x.workers.dev" + path, { method: corpo || testo ? "POST" : "GET", headers: testo ? { Origin: APP, "Content-Type": "text/plain" } : { Origin: APP, "x-studio": PW, "Content-Type": "application/json" }, body: testo || (corpo ? JSON.stringify(corpo) : undefined) }), env, ctx);
  await Promise.all(ctx.att); return [r.status, await r.json().catch(() => ({}))]; };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
await chiama("/studio/sync", { pratiche: [], chiavi: { gkey: "gsk_x", ckey: "co_x" }, ntfy: "topic-prova", app: APP + "/super-agente/" });
const job = (n) => ({ pw: PW, id: "p1:" + n, pid: "p1", uD: n, titolo: "Solaio", fig: "Ingegnere", msgs: [{ role: "system", content: "Sei l'ingegnere" }, { role: "user", content: "Il solaio regge?" }] });
await chiama("/studio/chat", null, JSON.stringify(job(1)));
const g1 = groq;
await chiama("/studio/chat", null, JSON.stringify(job(2)));
const [, d] = await chiama("/studio/risultati");
ok(g1 >= 1, "la prima volta Groq viene provata (" + g1 + ")");
ok(groq === g1, "la seconda volta Groq riposa e non viene richiamata (" + groq + ")");
ok((d.chat || []).length === 2 && /Cohere/.test(d.chat[1].testo), "le risposte arrivano comunque da un'altra IA");
process.exit(ko ? 1 : 0);
