// v200: prova dell'IA di Cloudflare nel Worker (associazione AI finta): chat per l'app, trascrizione, password, ufficio H24
// uso: node replica/test/worker/ia_cloudflare.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), chiamate = [];
const AI = { run: async (m, inp) => { chiamate.push(m); if (AI.finiti) throw new Error("4006: you have used up your daily free allocation of 10,000 neurons");
  if (/whisper/.test(m)) return { text: " Nuovo cliente, Rossi, via Roma 12. " };
  return { choices: [{ message: { content: "<think>ragiono</think>Serve la CILA." + (inp.messages[0].content.includes("JSON") ? ' {"ora":"Proporre la CILA","perche":"lavori interni","nulla":false}' : "") } }], usage: { total_tokens: 10 } }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); } } };
globalThis.fetch = async (url, o = {}) => { url = String(url); if (url.startsWith("https://ntfy.sh")) return new Response("{}"); if (url.includes("openrouter.ai")) return new Response("{}", { status: 429 }); return new Response("{}", { status: 404 }); };
const PW = "c".repeat(48), APP = "https://francescocaruso487-tech.github.io";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, { corpo, auth, studio, raw, e = env } = {}) => { const c = ctx();
  const hd = { Origin: APP }; if (auth) hd.Authorization = "Bearer " + auth; if (studio) hd["x-studio"] = studio; if (corpo) hd["Content-Type"] = "application/json";
  const r = await W.fetch(new Request("https://ponte.x.workers.dev" + path, { method: corpo || raw ? "POST" : "GET", headers: hd, body: raw || (corpo ? JSON.stringify(corpo) : undefined) }), e, c);
  await Promise.all(c.att); return [r.status, await r.json().catch(() => ({}))]; };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
let [st, d] = await chiama("/"); ok(d.ai === true, "il ponte dice che ha l'IA di Cloudflare");
[st, d] = await chiama("/", { e: { STUDIO: env.STUDIO } }); ok(d.ai === false, "senza associazione AI: ai=false");
[st, d] = await chiama("/cf/v1/chat/completions", { corpo: { model: "x", messages: [{ role: "user", content: "ciao" }] }, e: { STUDIO: env.STUDIO } }); ok(st === 404, "senza associazione AI: 404 chiaro");
[st, d] = await chiama("/cf/v1/models"); ok(st === 200 && d.data.length === 4 && d.data.some((m) => m.id === "@cf/openai/gpt-oss-120b"), "elenco modelli con gpt-oss-120b (ufficio senza password ancora)");
await chiama("/studio/sync", { corpo: { pratiche: [{ id: "p1", titolo: "Bagno", sistema: "Rispondi in JSON", domanda: "ci ripensi?", queryWeb: "" }], chiavi: {}, ntfy: "" }, studio: PW });
[st, d] = await chiama("/cf/v1/chat/completions", { corpo: { model: "@cf/zai-org/glm-4.7-flash", messages: [{ role: "user", content: "ciao" }] } }); ok(st === 401, "con l'ufficio acceso serve la password");
[st, d] = await chiama("/cf/v1/chat/completions", { corpo: { model: "@cf/zai-org/glm-4.7-flash", messages: [{ role: "user", content: "ciao" }] }, auth: PW });
ok(st === 200 && d.choices[0].message.content === "Serve la CILA." && d.model === "@cf/zai-org/glm-4.7-flash", "risposta in formato OpenAI, senza <think>");
[st, d] = await chiama("/cf/trascrivi", { raw: new Uint8Array([1, 2, 3, 4]), auth: PW }); ok(st === 200 && d.text === "Nuovo cliente, Rossi, via Roma 12.", "trascrizione con Whisper");
// ufficio H24: senza nessuna chiave lavora con l'IA di Cloudflare
{ const c = ctx(); await W.scheduled({}, env, c); await Promise.all(c.att); }
const R = JSON.parse(KV.get("risultati") || "[]"); ok(R.length === 1 && /cloudflare/.test(R[0].mod), "l'ufficio H24 lavora con l'IA di Cloudflare anche senza chiavi: " + (R[0] || {}).mod);
AI.finiti = true; [st, d] = await chiama("/cf/v1/chat/completions", { corpo: { messages: [{ role: "user", content: "ciao" }] }, auth: PW }); ok(st === 429, "neuroni del giorno finiti → 429 (l'app la salta fino a domani)");
console.log(ko ? `FALLITI ${ko}` : "TUTTO OK"); process.exit(ko ? 1 : 0);
