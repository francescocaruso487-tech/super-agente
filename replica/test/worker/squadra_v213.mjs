// v213: idee dai progetti di agenti: 🔁 rifai finché è giusto, 📋 lavagna, 🧱 tappe, 📚 lezioni, 🛡️ guardia.
// uso: node replica/test/worker/squadra_v213.mjs
import W from "../../ponte-cloudflare.js";
const KV = new Map(), ntfy = [], ia = [];
let modo = "bene";
const STR_OK = { da: "A", a: "B", strade: [{ nome: "Veloce", tipo: "veloce", passi: ["x"], norme: ["art. 6 DPR 380/2001"] }, { nome: "Economica", tipo: "economica", passi: ["y"], norme: ["art. 22 DPR 380/2001"] }], consiglio: "La economica", fonti: [] };
const risposta = (sys, msgs) => {
  const u = msgs[msgs.length - 1].content;
  if (modo === "rotto") throw new Error("IA giù");
  if (sys.includes("STRATEGA")) {
    // primo tentativo senza norme; quando il controllo dice cosa manca, la rifà giusta
    if (!/CONTROLLO dello studio/.test(u)) return JSON.stringify({ ...STR_OK, strade: STR_OK.strade.map((s) => ({ ...s, norme: [] })) });
    return JSON.stringify(STR_OK);
  }
  if (sys.includes("FUNZIONARIO")) return JSON.stringify({ ente: "SUE", esito: "bocciata", giudizio: "no", rischi: [{ t: "Manca lo stato legittimo", grav: "alta", norma: "art. 9-bis DPR 380", rimedio: "recuperare i titoli" }, { t: "Distanze", grav: "alta", norma: "DM 1444/68", rimedio: "verificare" }] });
  if (sys.includes("CHECKLIST")) return JSON.stringify([{ t: "a", norma: "DPR 380", art: "art. 6" }, { t: "b", norma: "DPR 380", art: "art. 22" }, { t: "c", norma: "DPR 380", art: "art. 23" }]);
  if (sys.includes("CONTROLLO")) return "ESITO: CONFERMATO";
  return '{"ora":"Proporre il bonus","perche":"risparmio","nulla":false}';
};
const AI = { run: async (m, inp) => { const s = inp.messages[0].content; ia.push({ s, u: inp.messages[inp.messages.length - 1].content, n: inp.messages.length }); return { choices: [{ message: { content: risposta(s, inp.messages) } }] }; } };
const env = { AI, STUDIO: { get: async (k) => KV.get(k) ?? null, put: async (k, v) => { KV.set(k, v); }, delete: async (k) => { KV.delete(k); } } };
globalThis.fetch = async (url, o = {}) => { url = String(url);
  if (url.endsWith("/data/ultime.json")) return Response.json({ notizie: [] });
  if (url.endsWith("/data/norme.json")) return Response.json({ norme: {} });
  if (url.startsWith("https://ntfy.sh")) { ntfy.push(JSON.parse(o.body)); return new Response("{}"); }
  return new Response("{}", { status: 404 }); };
const PW = "e".repeat(48), APP = "https://francescocaruso487-tech.github.io", BASE = "https://ponte.x.workers.dev";
const ctx = () => ({ att: [], waitUntil(p) { this.att.push(p); } });
const chiama = async (path, corpo) => { const c = ctx(); const H = { Origin: APP, "x-studio": PW }; if (corpo) H["Content-Type"] = "application/json";
  const r = await W.fetch(new Request(BASE + path, { method: corpo ? "POST" : "GET", headers: H, body: corpo ? JSON.stringify(corpo) : undefined }), env, c); await Promise.all(c.att); return r.json(); };
const giro = async () => { const c = ctx(); await W.scheduled({}, env, c); await Promise.all(c.att); };
const kv = (k) => JSON.parse(KV.get(k) || "null"), kvSet = (k, v) => KV.set(k, JSON.stringify(v));
const avanti = () => { const C = kv("cervelli") || {}; C.ultimo = 0; kvSet("cervelli", C); };
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const imp = { id: "p1", titolo: "CILA bagno", stato: "aperta", fig: "Geometra", t: "CILA", comune: "", ctx: "CILA per il bagno", prio: 2, creata: 0, norme: [], serveCkn: false, stratD: Date.now(), serveFunz: false, fzDom: "PRATICA: CILA bagno" };
await chiama("/studio/sync", { pratiche: [], impronte: [imp], comuni: [], sisSmist: "Sei la segreteria", sisStrat: "Sei lo STRATEGA", sisComuni: "Sei il cervello dei COMUNI", sisCkn: "Sei il cervello delle CHECKLIST", sisFunz: "Sei il FUNZIONARIO", sisCtrl: "Sei il CONTROLLO", chiavi: {}, ntfy: "studio-x", app: APP + "/", lezioni: ["Prima di tutto controlla lo stato legittimo"] });
// 📋 lavagna: una notizia ha passato la pratica allo stratega (anche se la strategia è recente)
kvSet("lavagna", [{ id: "lv1", d: Date.now(), da: "smistatore", per: "strat", pid: "p1", titolo: "CILA bagno", t: "Notizia nuova: cambia la CILA" }]);
await giro();
let R = await chiama("/studio/risultati");
const st = R.cervelli.find((x) => x.tipo === "strat");
ok(st && st.pid === "p1", "📋 la lavagna passa davanti: lo stratega lavora sulla pratica toccata dalla notizia");
ok(ia.some((x) => x.s.includes("STRATEGA") && x.u.includes("PERCHÉ TI È ARRIVATA ADESSO")), "📋 lo stratega sa perché gli è arrivato il lavoro");
ok(ia.some((x) => x.s.includes("STRATEGA") && x.s.includes("LEZIONI DELLO STUDIO") && x.s.includes("stato legittimo")), "📚 le lezioni dello studio entrano nelle istruzioni del cervello");
// 🔁 rifai finché è giusto
const tentS = ia.filter((x) => x.s.includes("STRATEGA"));
ok(tentS.length === 2 && /non cita la norma/.test(tentS[1].u), "🔁 il controllo trova le norme mancanti e lo stratega rifà il lavoro sapendo cosa correggere");
ok(st && st.tent === 2 && st.j.strade[0].norme.length && !(st.ctrl && st.ctrl.esito === "dubbio"), "🔁 il risultato finale è quello corretto, con i tentativi segnati");
ok((R.cervelliSt.log || []).some((x) => /dopo 2 tentativi/.test(x.t) && /lavagna/.test(x.t)), "il diario dice tentativi e lavagna");
ok((R.cervelliSt.lez.strat || []).some((x) => /norma/.test(x)), "📚 l'errore trovato diventa una lezione del cervello");
ok((R.cervelliSt.lavagna || []).some((x) => x.id === "lv1" && x.esito === "fatto"), "📋 la voce della lavagna risulta fatta");
// lo stratega passa la strada nuova al funzionario
ok((R.cervelliSt.lavagna || []).some((x) => x.per === "funz" && x.pid === "p1" && x.da === "stratega"), "📋 lo stratega passa la strada nuova al funzionario");
// le lezioni la volta dopo entrano nelle istruzioni del cervello
avanti(); const n1 = ia.length; await giro(); R = await chiama("/studio/risultati");
ok(R.cervelli.some((x) => x.tipo === "funz" && x.pid === "p1"), "📋 il funzionario prende il lavoro dalla lavagna");
ok((R.cervelliSt.lavagna || []).every((x) => !(x.per === "strat" && x.da === "funzionario")), "🛡️ niente ping-pong: il funzionario non rimanda subito allo stratega la stessa pratica");
// 🛡️ stesso risultato = niente di nuovo
await chiama("/studio/presi", { ids: R.cervelli.map((x) => x.id) });
const C0 = kv("cervelli"); C0.fatteP = {}; C0.ultimo = 0; kvSet("cervelli", C0);
kvSet("lavagna", [{ id: "lv9", d: Date.now(), da: "titolare", per: "strat", pid: "p1", titolo: "CILA bagno", t: "ripensaci" }]);
const nn = ntfy.length; await giro(); R = await chiama("/studio/risultati");
ok(!R.cervelli.some((x) => x.tipo === "strat") && ntfy.length === nn && (R.cervelliSt.log || [])[0].t.includes("niente di nuovo"), "🛡️ stessa strategia di prima: niente risultato doppio e niente notifica");
// 🧱 tappe: un lavoro rimasto a metà riparte dal controllo, senza rifare ricerca e risposta
const C1 = kv("cervelli"); C1.ultimo = 0; kvSet("cervelli", C1); kvSet("cervelli_tappa", { lavoro: "ckn", pid: "p1", passo: "ctrl", tent: 1, d: Date.now() - 36e5, web: [], j: [{ t: "x", norma: "DPR 380", art: "art. 6" }, { t: "y", norma: "DPR 380", art: "art. 7" }, { t: "z", norma: "DPR 380", art: "art. 8" }], probl: [], visti: [], mod: "finto" });
const n2 = ia.length; await giro(); R = await chiama("/studio/risultati");
ok(R.cervelli.some((x) => x.tipo === "ckn" && x.j[0].t === "x") && !ia.slice(n2).some((x) => x.s.includes("CHECKLIST")), "🧱 il lavoro a metà riparte dalla tappa salvata, senza richieste in più");
ok(!kv("cervelli_tappa") && (R.cervelliSt.log || []).some((x) => /Riprendo/.test(x.t)), "🧱 il diario lo dice e la tappa si chiude");
// 🛡️ 3 errori di fila = pausa
modo = "rotto";
for (let i = 0; i < 3; i++) { const C = kv("cervelli"); C.ultimo = 0; C.fatteP = {}; kvSet("cervelli", C); kvSet("lavagna", [{ id: "e" + i, d: Date.now(), da: "t", per: "strat", pid: "p1", t: "x" }]); await giro(); }
R = await chiama("/studio/risultati");
ok(R.cervelliSt.pausa && R.cervelliSt.pausa.strat > Date.now(), "🛡️ dopo 3 errori di fila il cervello si ferma 12 ore");
ok((kv("lavagna") || []).some((x) => x.id === "e2" && !x.fatto && x.prove === 1), "📋 un lavoro della lavagna non riuscito torna in attesa (una volta)");
const C2 = kv("cervelli"); C2.ultimo = 0; C2.fatteP = {}; kvSet("cervelli", C2); kvSet("lavagna", [{ id: "e9", d: Date.now(), da: "t", per: "strat", pid: "p1", t: "x" }]);
const n3 = ia.length; await giro();
ok(!ia.slice(n3).some((x) => x.s.includes("STRATEGA")), "🛡️ in pausa non consuma richieste");
modo = "bene";
// 📚 «no» del titolare: il tecnico non ripropone
kvSet("lez_no", [{ pid: "p1", t: "Proporre il conto termico", d: Date.now() }]);
await chiama("/studio/sync", { pratiche: [{ id: "p1", titolo: "CILA bagno", figNome: "Geometra", prio: 2, sistema: "Rispondi in JSON", domanda: "ci ripensi?", queryWeb: "", seraD: 0 }], impronte: [imp], comuni: [], sisStrat: "Sei lo STRATEGA", chiavi: {}, ntfy: "studio-x", app: APP + "/" });
const n4 = ia.length; const st0 = kv("stato") || {}; st0.fatte = {}; kvSet("stato", st0); await giro();
ok(ia.slice(n4).some((x) => x.u.includes("HA GIÀ DETTO NO") && x.u.includes("conto termico")), "📚 il tecnico notturno sa cosa il titolare ha già rifiutato");
// 👎 su Telegram DOPO che l'app ha ritirato i risultati: la lezione si salva lo stesso
const tgP = kv("tg_prop") || []; ok(tgP.length && tgP[tgP.length - 1].pid === "p1", "la proposta mandata su Telegram si ricorda a parte");
kvSet("risultati", []); kvSet("tg", { token: "1:x", seg: "s".repeat(32), chat: 42 });
globalThis.fetch = ((f) => async (url, o) => (String(url).startsWith("https://api.telegram.org") ? Response.json({ ok: true, result: {} }) : f(url, o)))(globalThis.fetch);
{ const c = ctx(); await W.fetch(new Request(BASE + "/tg/" + "s".repeat(32), { method: "POST", headers: { "x-telegram-bot-api-secret-token": "s".repeat(32), "Content-Type": "application/json" }, body: JSON.stringify({ callback_query: { id: "q", from: { id: 42 }, data: "n:" + tgP[tgP.length - 1].rid } }) }), env, c); await Promise.all(c.att); }
ok((kv("lez_no") || []).some((x) => x.t === "Proporre il bonus"), "📚 il «no» su Telegram diventa lezione anche dopo il ritiro dei risultati");
const nt = ntfy.length; const st1 = kv("stato"); st1.fatte = {}; kvSet("stato", st1); await giro();
ok(ntfy.length === nt, "🛡️ stessa proposta notturna di prima: niente seconda notifica");
console.log(ko ? `\n${ko} controlli falliti` : "\nTUTTO OK");
process.exit(ko ? 1 : 0);
