// v214: pagina per il cliente (link segreto, minimo indispensabile, caricamento foto/PDF, ritiro dall'app).
// uso: node replica/test/worker/cliente_v214.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), META = new Map(), ntfy = [];
const env = { STUDIO: { get: async (k) => (KV.has(k) ? (typeof KV.get(k) === "string" ? KV.get(k) : null) : null), put: async (k, v, o) => { KV.set(k, v); if (o && o.metadata) META.set(k, o.metadata); }, delete: async (k) => { KV.delete(k); META.delete(k); },
  getWithMetadata: async (k) => (KV.has(k) ? { value: KV.get(k), metadata: META.get(k) || null } : { value: null, metadata: null }) } };
globalThis.fetch = async (url, o = {}) => { if (String(url).startsWith("https://ntfy.sh")) { ntfy.push(JSON.parse(o.body)); return new Response("{}"); } return new Response("{}", { status: 404 }); };
const PW = "c".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const vai = async (path, o = {}) => { const c = ctx(); const r = await W.fetch(new Request(BASE + path, o), env, c); await Promise.all(c.att); return r; };
const studio = (az, corpo) => vai("/studio/" + az, { method: corpo ? "POST" : "GET", headers: { Origin: APP, "x-studio": PW, ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
await studio("sync", { pratiche: [], impronte: [], ntfy: "studio-x", app: APP + "/" });
const TOK = "a1".repeat(20);
let r = await studio("cliente", { tok: TOK, pid: "p1", dati: { titolo: "CILA bagno", fasi: ["Nuova", "In corso", "Aspettiamo lei", "Presentata", "Conclusa"], fase: 2, manca: ["Visura catastale", "Foto dello stato attuale"], passo: "Aspettiamo da lei i documenti", msg: "Ci mandi le foto, grazie", studio: { nome: "Geom. Francesco Caruso", tel: "333 1112222", email: "studio@x.it" }, cf: "RSSMRA80A01H501U", nomeCliente: "Mario Rossi" } });
ok(r.ok && (await r.json()).ok, "l'app pubblica la pagina con la password dell'ufficio");
const salvato = KV.get("cli_" + TOK);
ok(!/RSSMRA|Mario Rossi/.test(salvato), "sul Worker va solo il minimo: niente codice fiscale né nome anche se arrivassero");
r = await vai("/cliente/" + TOK);
const h = await r.text();
ok(r.status === 200 && /CILA bagno/.test(h) && /Visura catastale/.test(h) && /Ci mandi le foto/.test(h) && /333 1112222/.test(h), "il cliente apre la pagina da qualsiasi telefono (senza l'origine dell'app)");
ok(/noindex/.test(r.headers.get("x-robots-tag") || "") && /default-src 'none'/.test(r.headers.get("content-security-policy") || ""), "pagina non indicizzata e chiusa (niente risorse esterne)");
r = await vai("/cliente/" + "b2".repeat(20)); ok(r.status === 404 && /non attivo/i.test(await r.text()), "link sbagliato: «Link non attivo»");
r = await vai("/cliente/../studio/risultati"); ok(r.status !== 200 || !(await r.text()).includes("risultati"), "dal percorso del cliente non si arriva all'ufficio");
// caricamento
const pdf = new Uint8Array([37, 80, 68, 70, 45, 49]);
r = await vai("/cliente/" + TOK + "/carica", { method: "POST", headers: { "Content-Type": "application/pdf", "x-nome": encodeURIComponent("visura.pdf"), Origin: BASE }, body: pdf });
ok(r.status === 200 && (await r.json()).ok, "il cliente carica un PDF dalla sua pagina");
r = await vai("/cliente/" + TOK + "/carica", { method: "POST", headers: { "Content-Type": "application/x-msdownload", "x-nome": "virus.exe" }, body: pdf });
ok(r.status === 415, "niente file che non siano foto o PDF");
r = await vai("/cliente/" + TOK + "/carica", { method: "POST", headers: { "Content-Type": "image/jpeg", "x-nome": "grande.jpg" }, body: new Uint8Array(10e6 + 10) });
ok(r.status === 413, "niente file oltre 10 MB");
ok(ntfy.some((x) => /Documento dal cliente · CILA bagno/.test(x.title) && x.topic === "studio-x"), "notifica sul canale Studio, senza nome del cliente");
// l'app ritira
let R = await (await studio("risultati")).json();
ok((R.cliIn || []).length === 1 && R.cliIn[0].pid === "p1" && R.cliIn[0].nome === "visura.pdf", "l'app vede il documento del cliente");
r = await studio("file?c=" + R.cliIn[0].id); const b = new Uint8Array(await r.arrayBuffer());
ok(r.status === 200 && b.length === 6 && r.headers.get("content-type") === "application/pdf", "l'app scarica il file con la password");
r = await vai("/studio/file?c=" + R.cliIn[0].id, { headers: { Origin: APP, "x-studio": "x".repeat(48) } }); ok(r.status === 403, "senza password il file non esce");
await studio("presi", { ids: [R.cliIn[0].id] });
R = await (await studio("risultati")).json();
ok(!(R.cliIn || []).length && !KV.has("cuf_" + b.length) && ![...KV.keys()].some((k) => k.startsWith("cuf_")), "dopo il ritiro il file viene cancellato dal Worker");
r = await vai("/cliente/" + TOK); ok(/visura\.pdf/.test(await r.text()), "il cliente vede i file che ha mandato");
// aggiornamento e tetto
await studio("cliente", { tok: TOK, pid: "p1", dati: { titolo: "CILA bagno", fase: 3, manca: [] } });
r = await vai("/cliente/" + TOK); const h2 = await r.text();
ok(/abbiamo tutto/.test(h2) && /visura\.pdf/.test(h2), "aggiornamento: fase nuova, i file mandati restano");
const P = JSON.parse(KV.get("cli_" + TOK)); P.up = Array.from({ length: 20 }, (_, i) => ({ id: "x" + i, nome: "f" + i, d: 1 })); KV.set("cli_" + TOK, JSON.stringify(P));
r = await vai("/cliente/" + TOK + "/carica", { method: "POST", headers: { "Content-Type": "image/png", "x-nome": "a.png" }, body: pdf }); ok(r.status === 429, "al massimo 20 file per pratica");
// togliere il link
await studio("cliente", { tok: TOK, via: true });
r = await vai("/cliente/" + TOK); ok(r.status === 404, "tolto il link, la pagina non si apre più");
console.log(ko ? `\n${ko} controlli falliti` : "\nTUTTO OK");
process.exit(ko ? 1 : 0);
