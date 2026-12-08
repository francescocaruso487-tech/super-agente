// v216: rotta /geo del ponte = solo i portali delle mappe (Regione, ISPRA, INGV, Open-Meteo, Overpass, PVGIS, SITAP), GET o POST piccoli.
// uso: node replica/test/worker/geo_ponte.mjs
import W from "../../ponte-cloudflare.js";
const viste = [];
globalThis.fetch = async (url, o = {}) => { viste.push([String(url), o.method || "GET", o.body || ""]); return new Response('{"ok":1}', { headers: { "content-type": "application/json" } }); };
const APP = "https://francescocaruso487-tech.github.io", B = "https://ponte.x.workers.dev/geo?u=";
const vai = async (u, o = {}) => { const r = await W.fetch(new Request(B + encodeURIComponent(u), { headers: { Origin: o.origin || APP, ...(o.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) }, method: o.body ? "POST" : "GET", body: o.body }), {}, { waitUntil() {} }); return [r.status, r.headers.get("access-control-allow-origin"), await r.text()]; };
let ko = 0; const ok = (c, m) => { console.log((c ? "✔ " : "✘ ") + m); if (!c) ko++; };
let r = await vai("https://geomaps.regione.campania.it/server/rest/services/SIT/x/MapServer/identify?f=json");
ok(r[0] === 200 && r[1] === APP && viste.length === 1, "Regione Campania passa, con CORS per l'app");
r = await vai("https://overpass.private.coffee/api/interpreter", { body: "data=" + "x".repeat(100) });
ok(r[0] === 200 && viste[1][1] === "POST" && viste[1][2].startsWith("data="), "Overpass in POST");
r = await vai("https://evil.example.com/x"); ok(r[0] === 400 && viste.length === 2, "sito non delle mappe rifiutato");
r = await vai("https://geomaps.regione.campania.it.evil.com/x"); ok(r[0] === 400, "nome finto che inizia come la Regione rifiutato");
r = await vai("https://geomaps.regione.campania.it:8443/x"); ok(r[0] === 400, "porte diverse rifiutate");
r = await vai("file:///etc/passwd"); ok(r[0] === 400, "indirizzi non web rifiutati");
r = await vai("https://overpass-api.de/api/interpreter", { body: "data=" + "x".repeat(5000) }); ok(r[0] === 413, "domanda troppo lunga rifiutata");
r = await vai("https://api.open-meteo.com/v1/elevation?latitude=41&longitude=14", { origin: "https://altro.sito" }); ok(r[0] === 403, "altri siti non possono usare il ponte");
console.log(ko ? `${ko} PROVE FALLITE` : "tutte le prove passate"); process.exit(ko ? 1 : 0);
