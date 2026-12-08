// v207: cervelli H24 nel Worker: smistatore (notizie nuove → pratiche), norme con la data, stratega, comuni, checklist.
// uso: node replica/test/worker/cervelli_h24.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), ntfy = [], ia = [];
const risposta = (sys, user) => {
  if (sys.includes("segreteria")) return "P1 | N1 | urgente | cambia il modulo della CILA\nP1 | N2 | info | niente";
  if (sys.includes("STRATEGA")) return JSON.stringify({ da: "A", a: "B", strade: [{ nome: "Veloce", tipo: "veloce", passi: ["x"], norme: ["art. 6 DPR 380/2001"] }, { nome: "Economica", tipo: "economica", passi: ["y"], norme: ["art. 6-bis DPR 380/2001"] }], consiglio: "La economica", fonti: [] });
  if (sys.includes("COMUNI")) return JSON.stringify({ regolamento: { t: "RUEC", u: "https://c.it" } });
  if (sys.includes("CHECKLIST")) return JSON.stringify([{ t: "Verifica", norma: "D.P.R. 380/2001", art: "art. 6" }]);
  if (sys.includes("CONTROLLO")) return "ESITO: CONFERMATO";
  return '{"ora":"Proporre il bonus","perche":"risparmio","nulla":false}';
};
const AI = { run: async (m, inp) => { const s = inp.messages[0].content, u = inp.messages[inp.messages.length - 1].content; ia.push({ s: s.slice(0, 60), u }); return { choices: [{ message: { content: risposta(s, u) } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
const oggi = new Date().toISOString().slice(0, 10), ieri = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const ULTIME = { notizie: [{ id: "n1", t: "Nuovo modulo CILA in Campania", s: "", u: "https://regione.campania.it/n1", f: "Regione Campania", d: oggi, uff: true, dub: "" }, { id: "n2", t: "Altro", u: "https://x.it", f: "X", d: oggi }, { id: "n3", t: "Permessi in 180 secondi", u: "https://y.it", f: "Y", d: oggi, dub: "uscita il 1° aprile" }] };
const NORME = { norme: { "dpr380/2001": { k: "dpr380/2001", breve: "D.P.R. 380/2001", nome: "Testo unico edilizia", eventi: [{ d: ieri, atto: "LEGGE nuova", art: ["art. 6"] }, { d: "2019-01-01", atto: "vecchia", art: [] }] } } };
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.endsWith("/data/ultime.json")) return Response.json(ULTIME);
  if (url.endsWith("/data/norme.json")) return Response.json(NORME);
  if (url.startsWith("https://ntfy.sh")) { ntfy.push(JSON.parse(o.body)); return new Response("{}"); }
  return new Response("{}", { status: 404 }); };
const PW = "d".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, corpo) => { const c = ctx(); const H = { Origin: APP, "x-studio": PW }; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c);
  await Promise.all(c.att); return r.json(); };
const giro = async () => { const c = ctx(); await W.scheduled({}, env, c); await Promise.all(c.att); };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const impronte = [{ id: "p1", titolo: "CILA bagno", stato: "aperta", fig: "Geometra", t: "CILA bagno {{CLIENTE.NOME}}", comune: "Caserta", ctx: "CILA per il bagno di {{CLIENTE.NOME}}", prio: 1, creata: Date.parse("2025-06-01"), norme: ["dpr380/2001"], serveCkn: true, stratD: 0 }];
await chiama("/studio/sync", { pratiche: [{ id: "p1", titolo: "CILA bagno", figNome: "Geometra", prio: 2, sistema: "Rispondi in JSON", domanda: "ci ripensi?", queryWeb: "", seraD: Date.now() }], impronte, comuni: [{ k: "caserta", nome: "Caserta", d: 0 }],
  sisSmist: "Sei la segreteria tecnica", sisStrat: "Sei lo STRATEGA", sisComuni: "Sei il cervello dei COMUNI", sisCkn: "Sei il cervello delle CHECKLIST", sisCtrl: "Sei il CONTROLLO", chiavi: {}, ntfy: "studio-x", app: APP + "/" });
await giro();
// 📬 smistatore
let R = await chiama("/studio/risultati");
ok(R.smist.length === 2 && R.smist[0].pid === "p1" && R.smist[0].nid === "n1" && R.smist[0].liv === "urgente" && R.smist[1].liv === "info", "smistatore: notizie collegate alla pratica, con il livello");
const domSm = ia.find((x) => x.s.includes("segreteria"));
ok(domSm && !domSm.u.includes("180 secondi"), "le notizie dubbie non arrivano allo smistatore");
ok(ntfy.some((x) => /Novità per una pratica/.test(x.title)), "notifica «Novità per una pratica» sul canale Studio");
const lav = ia.find((x) => x.u.includes("NOVITÀ APPENA USCITA"));
ok(lav && lav.u.includes("Nuovo modulo CILA"), "nello stesso giro il tecnico studia subito la pratica toccata dalla notizia");
// ⚖️ norme con la data
const nr = R.cervelli.filter((x) => x.tipo === "norma");
ok(nr.length === 1 && nr[0].dal === ieri && nr[0].k === "dpr380/2001", "norme H24: solo il cambio dopo l'apertura della pratica");
ok(ntfy.some((x) => /Norma cambiata/.test(x.title)), "notifica «Norma cambiata»");
// v213: la lavagna passa davanti (notizia → stratega, norma cambiata → checklist), poi il comune senza scheda; un lavoro all'ora
const avanti = () => { const C = JSON.parse(KV.get("cervelli")); C.ultimo = 0; KV.set("cervelli", JSON.stringify(C)); const S = JSON.parse(KV.get("smist")); S.ultimo = Date.now(); KV.set("smist", JSON.stringify(S)); };
avanti(); await giro(); avanti(); await giro(); R = await chiama("/studio/risultati");
const cm = R.cervelli.filter((x) => x.tipo === "comuni");
ok(cm.length === 1 && cm[0].nome === "Caserta" && cm[0].j.regolamento.t === "RUEC", "cervelli H24: anche la scheda del Comune che manca");
ok(R.cervelli.some((x) => x.tipo === "ckn" && x.pid === "p1" && x.j[0].norma === "D.P.R. 380/2001"), "poi la checklist con le norme");
R = await chiama("/studio/risultati");
const sg = R.cervelli.find((x) => x.tipo === "strat");
ok(sg && sg.j.strade.length === 2, "poi la strategia (il doppio controllo serve una seconda IA: qui ce n'è una sola)");
ok(ntfy.some((x) => /Strategia pronta/.test(x.title) && !/Rossi/.test(x.message)), "notifica «Strategia pronta»");
ok((R.cervelliSt.log || []).length >= 3, "diario dei cervelli H24 per l'app");
// ritiro
await chiama("/studio/presi", { ids: [...R.cervelli.map((x) => x.id), ...R.smist.map((x) => x.id)] });
R = await chiama("/studio/risultati"); ok(!R.cervelli.length && !R.smist.length, "dopo il ritiro le code sono vuote");
// tetto giornaliero e niente doppioni
avanti(); const n0 = ia.length; await giro(); R = await chiama("/studio/risultati");
ok(!R.cervelli.some((x) => x.tipo === "strat" || x.tipo === "ckn"), "la stessa pratica non viene ristudiata subito");
console.log(ko ? `\n${ko} controlli falliti` : "\nTUTTO OK");
process.exit(ko ? 1 : 0);
