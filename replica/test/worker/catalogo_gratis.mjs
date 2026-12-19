// v433: catalogo gratuito — il Worker usa su Requesty solo modelli a prezzo zero dall'elenco ufficiale.
// uso: node replica/test/worker/catalogo_gratis.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), env = { STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); } } };
const usati = [];
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.startsWith("https://ntfy.sh")) return new Response("{}");
  if (url.includes("router.requesty.ai") && url.endsWith("/models")) return new Response(JSON.stringify({ data: [{ id: "caro/modello-pro", input_price: 3, output_price: 15 }, { id: "libero/gratis-70b", input_price: 0, output_price: 0 }, { id: "senza/prezzo" }, { id: "altro/x:free" }] }));
  if (url.includes("router.requesty.ai")) { usati.push(JSON.parse(o.body).model); return new Response(JSON.stringify({ choices: [{ message: { content: "Risposta gratuita sul solaio." } }] })); }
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
await chiama("/studio/sync", { pratiche: [], chiavi: { rkey: "rk_x" }, ntfy: "topic-prova", app: APP + "/super-agente/" });
await chiama("/studio/chat", null, JSON.stringify(job(1)));
await chiama("/studio/risultati");
ok(usati.length >= 1, "Requesty viene provata (" + usati.join(",") + ")");
ok(usati.every((m) => m === "libero/gratis-70b" || m === "altro/x:free"), "solo modelli a prezzo zero: " + usati.join(","));
ok(!usati.includes("caro/modello-pro") && !usati.includes("senza/prezzo"), "il modello a pagamento e quello senza prezzo non vengono usati");
process.exit(ko ? 1 : 0);
