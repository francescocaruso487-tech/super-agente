// v422: il semaforo dell'ufficio non deve tornare rosso se il Cron dell'ora parte ma un passo prima del giro si blocca
// uso: node replica/test/worker/battito_ufficio.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), env = { STUDIO: { get: async (k) => { if (k === "chat") throw new Error("KV guasto"); return KV.get(k) ?? null; }, put: async (k, v) => { KV.set(k, v); } } };
globalThis.fetch = async () => new Response("{}", { status: 404 });
const PW = "a".repeat(48), APP = "https://francescocaruso487-tech.github.io";
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const chiama = async (path, corpo) => { const ctx = { att: [], waitUntil(p) { this.att.push(p); } };
  const r = await W.fetch(new Request("https://ponte.x.workers.dev" + path, { method: corpo ? "POST" : "GET", headers: { Origin: APP, "Content-Type": "application/json", "x-studio": PW } , body: corpo ? JSON.stringify(corpo) : undefined }), env, ctx);
  await Promise.all(ctx.att); return r.json(); };
await chiama("/studio/sync", { pratiche: [], chiavi: {} });
// uno «stato» vecchio di 5 ore (giro pieno fermo) ma il Cron dell'ora è partito adesso
KV.set("stato", JSON.stringify({ ultimo: Date.now() - 5 * 36e5, giri: 3 }));
const ctx = { att: [], waitUntil(p) { this.att.push(p); } };
await W.scheduled({ cron: "0 * * * *" }, env, ctx); await Promise.all(ctx.att.map((p) => Promise.resolve(p).catch(() => {})));
const d = await chiama("/studio/risultati");
ok(d.stato && Date.now() - d.stato.ultimo < 3 * 36e5, "dopo il Cron dell'ora l'ufficio risulta acceso (ultimo = battito)");
ok(Date.now() - JSON.parse(KV.get("battito")) < 60000, "il battito è stato scritto subito, anche con un passo del giro guasto");
console.log(ko ? "FALLITE " + ko : "TUTTO OK"); process.exit(ko ? 1 : 0);
