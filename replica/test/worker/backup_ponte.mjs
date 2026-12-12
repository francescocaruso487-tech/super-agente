// v302: passaggio del backup PWA → APK dal ponte: pezzi, codice segreto, password per mandare, nessuna per ritirare
// uso: node replica/test/worker/backup_ponte.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(); KV.set("pw", "a".repeat(48));
const env = { STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
const APP = "https://francescocaruso487-tech.github.io", BASE = "https://p.x.workers.dev", C = "0123456789abcdef0123", PW = "a".repeat(48);
const ctx = { waitUntil() {} };
const put = (n, tot, pw, corpo) => W.fetch(new Request(BASE + "/studio/bkput", { method: "POST", headers: { Origin: APP, "x-studio": pw, "x-codice": C, "x-n": String(n), "x-tot": String(tot) }, body: corpo }), env, ctx);
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
ok((await put(0, 2, "sbagliata", new Uint8Array([1]))).status === 403, "senza la password dell'ufficio non si può mandare");
ok((await W.fetch(new Request(BASE + "/bk/" + C, { headers: { Origin: APP } }), env, ctx)).status === 404, "prima dell'invio il codice non esiste");
ok((await put(0, 2, PW, new Uint8Array([1, 2, 3]))).status === 200, "primo pezzo accettato");
ok((await W.fetch(new Request(BASE + "/bk/" + C, { headers: { Origin: APP } }), env, ctx)).status === 404, "finché manca l'ultimo pezzo non è ritirabile");
ok((await put(1, 2, PW, new Uint8Array([4, 5]))).status === 200, "ultimo pezzo accettato");
const m = await (await W.fetch(new Request(BASE + "/bk/" + C, { headers: { Origin: APP } }), env, ctx)).json();
ok(m.ok && m.tot === 2, "il ritiro vede 2 pezzi, senza password");
const p1 = new Uint8Array(await (await W.fetch(new Request(BASE + "/bk/" + C + "/1", { headers: { Origin: APP } }), env, ctx)).arrayBuffer());
ok(p1.length === 2 && p1[0] === 4, "il pezzo 2 torna uguale");
ok((await W.fetch(new Request(BASE + "/bk/zzz", { headers: { Origin: APP } }), env, ctx)).status === 400, "un codice sbagliato è rifiutato");
ok((await put(7, 2, PW, new Uint8Array([1]))).status === 400, "numero di pezzo fuori limite rifiutato");
const pf = await W.fetch(new Request(BASE + "/studio/bkput", { method: "OPTIONS", headers: { Origin: APP, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "x-studio,x-codice,x-n,x-tot" } }), env, ctx);
const perm = (pf.headers.get("Access-Control-Allow-Headers") || "").split(",");
ok(["x-studio", "x-codice", "x-n", "x-tot"].every((x) => perm.includes(x)), "il controllo preventivo del browser (CORS) ammette le intestazioni del backup");
process.exit(ko ? 1 : 0);
