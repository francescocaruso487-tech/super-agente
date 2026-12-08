// v209: 🧑‍⚖️ prova del funzionario nell'ufficio H24 (anche ad app chiusa): passa davanti quando una pratica sta per partire,
// usa la domanda anonima preparata dall'app, notifica (canale Studio + Telegram) solo se trova rischi alti.
// uso: node replica/test/worker/funzionario_h24.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), ntfy = [], ia = [];
const risposta = (sys) => {
  if (sys.includes("FUNZIONARIO")) return JSON.stringify({ ente: "SUE di Caserta", esito: "integrazioni", giudizio: "Manca l'asseverazione", rischi: [{ t: "Manca l'asseverazione", grav: "alta", norma: "art. 6-bis DPR 380/2001", rimedio: "Allegarla" }] });
  if (sys.includes("CHECKLIST")) return JSON.stringify([{ t: "Verifica", norma: "D.P.R. 380/2001" }]);
  if (sys.includes("STRATEGA")) return JSON.stringify({ strade: [{ nome: "x", passi: [] }], consiglio: "x" });
  return '{"nulla":true}';
};
const AI = { run: async (m, inp) => { const s = inp.messages[0].content, u = inp.messages[inp.messages.length - 1].content; ia.push({ s: s.slice(0, 80), u }); return { choices: [{ message: { content: risposta(s) } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.startsWith("https://ntfy.sh")) { ntfy.push(JSON.parse(o.body)); return new Response("{}"); }
  return new Response("{}", { status: 404 }); };
const PW = "e".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, corpo) => { const c = ctx(); const H = { Origin: APP, "x-studio": PW }; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); return r.json(); };
const giro = async () => { const c = ctx(); await W.scheduled({}, env, c); await Promise.all(c.att); };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const impronte = [
  { id: "p1", titolo: "CILA bagno", stato: "aperta", fig: "Geometra", t: "CILA bagno", comune: "Caserta", ctx: "CILA per il bagno di {{CLIENTE.NOME}}", prio: 2, creata: 1, norme: [], serveCkn: true, stratD: 0, serveFunz: true, funzPresto: false, fzDom: "PRATICA: CILA bagno p1\nDOCUMENTI:\ncaricati: nessuno" },
  { id: "p2", titolo: "SCIA negozio", stato: "aperta", fig: "Architetto", t: "SCIA negozio", comune: "Caserta", ctx: "SCIA negozio", prio: 2, creata: 1, norme: [], serveCkn: false, stratD: Date.now(), serveFunz: true, funzPresto: true, fzDom: "PRATICA: SCIA negozio p2\nDOCUMENTI:\npreparati dallo studio: Relazione tecnica" }];
await chiama("/studio/sync", { pratiche: [], impronte, comuni: [], sisSmist: "", sisStrat: "Sei lo STRATEGA", sisComuni: "Sei il cervello dei COMUNI", sisCkn: "Sei il cervello delle CHECKLIST", sisFunz: "Sei il FUNZIONARIO ISTRUTTORE", sisCtrl: "Sei il CONTROLLO", chiavi: {}, ntfy: "studio-x", app: APP + "/" });
await giro();
let R = await chiama("/studio/risultati");
const f1 = R.cervelli.find((x) => x.tipo === "funz");
ok(f1 && f1.pid === "p2" && f1.j.esito === "integrazioni", "la pratica che sta per partire (p2) passa davanti a tutto: prima del funzionario non si fa la checklist di p1");
ok(ia.some((x) => x.s.includes("FUNZIONARIO") && x.u.includes("SCIA negozio p2")), "il funzionario usa la domanda anonima preparata dall'app");
ok(ntfy.some((x) => /Prova del funzionario/.test(x.title) && /Manca l'asseverazione/.test(x.message) && x.tags[0] === "judge"), "rischio alto: notifica «Prova del funzionario» sul canale Studio");
const avanti = () => { const C = JSON.parse(KV.get("cervelli")); C.ultimo = 0; KV.set("cervelli", JSON.stringify(C)); };
avanti(); await giro(); R = await chiama("/studio/risultati");
ok(R.cervelli.some((x) => x.tipo === "ckn" && x.pid === "p1"), "poi la checklist che mancava");
avanti(); await giro(); R = await chiama("/studio/risultati");
ok(R.cervelli.filter((x) => x.tipo === "funz").map((x) => x.pid).join() === "p2,p1", "poi il funzionario sulla pratica cambiata (p1)");
avanti(); await giro(); R = await chiama("/studio/risultati");
ok(R.cervelli.filter((x) => x.tipo === "funz").length === 2, "la stessa pratica non si ricontrolla prima di un giorno");
ok((R.cervelliSt.log || []).some((x) => x.chi === "funz" && /chiederebbe integrazioni/.test(x.t)), "nel diario: «Prova del funzionario fatta … chiederebbe integrazioni»");
console.log(ko ? `${ko} controlli falliti` : "TUTTO OK"); process.exit(ko ? 1 : 0);
