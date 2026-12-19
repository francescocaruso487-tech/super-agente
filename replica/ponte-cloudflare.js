// 🌉 Ponte e 🏢 Ufficio H24 per Super Agente (Cloudflare Worker gratuito, senza carta).
// PONTE: inoltra le richieste dell'app SOLO verso le IA che bloccano le chiamate dal browser e SOLO se arrivano dall'app.
// UFFICIO H24 (facoltativo, serve il KV «STUDIO» e un orario Cron): ogni ora un tecnico ripensa a una pratica aperta
// (copia anonima mandata dall'app, senza nomi dei clienti), cerca sul web, fa il doppio controllo con un'altra IA
// e, se trova una soluzione migliore, manda subito la notifica sul telefono. L'app ritira il risultato quando si apre.
// CHAT (v198): se chiudi l'app mentre un tecnico ti sta rispondendo, l'app passa la domanda (anonima) all'ufficio,
// che finisce la risposta da solo e ti manda la notifica «💬 Risposta pronta»; la trovi nella chat quando riapri.
// IA DI CLOUDFLARE (v200, facoltativa, serve l'associazione «Workers AI» chiamata AI): modelli gratuiti dentro il tuo account
// (Gemma 4, GLM, Nemotron; circa 10.000 «neuroni» al giorno = un centinaio di risposte) per l'app, per l'ufficio H24,
// per trascrivere le riunioni (Whisper) e per leggere le foto. Niente chiavi: la usa solo chi conosce la password dell'ufficio.
// LEGGI QUESTA PAGINA (v210, facoltativa, serve l'associazione «Browser Run» chiamata BROWSER): il browser di Cloudflare
// apre le pagine fatte in JavaScript (Comuni, Regione…) e le passa ai tecnici come testo. Gratis 10 minuti al giorno.
// Browser normale, niente trucchi: se un sito blocca i robot, il blocco resta e lo diciamo.
// Lo stesso codice viene copiato dal tasto «📋 Copia il codice del ponte» nell'app.
const APP = "https://francescocaruso487-tech.github.io";
const IA = ["api.kilo.ai", "integrate.api.nvidia.com", "api.z.ai", "gen.pollinations.ai", "api.exa.ai", "api.firecrawl.dev"]; // v224: + Pollinations, Exa, Firecrawl
const CF_MOD = ["@cf/google/gemma-4-26b-a4b-it", "@cf/openai/gpt-oss-120b", "@cf/zai-org/glm-4.7-flash", "@cf/nvidia/nemotron-3-120b-a12b"]; // v224: + gpt-oss-120b (Gemma resta prima: guarda le foto)
const CF_WHISPER = "@cf/openai/whisper-large-v3-turbo";
let AIB = null; // associazione Workers AI (env.AI), letta a ogni richiesta e a ogni giro
const json = (d, h, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...h, "Content-Type": "application/json" } });
export default {
  async fetch(req, env, ctx) {
    // 👥 v214: la pagina del cliente si apre da qualsiasi telefono (non dall'app), quindi viene prima del controllo sull'origine
    if (new URL(req.url).pathname.startsWith("/cliente/")) return paginaCliente(req, env, ctx, new URL(req.url));
    const o = req.headers.get("Origin") || "";
    const h = { "Access-Control-Allow-Origin": o || APP, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "authorization,content-type,x-studio,x-codice,x-n,x-tot", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
    if (o && o !== APP) return new Response("Solo per l'app Super Agente", { status: 403, headers: h });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    AIB = (env && env.AI) || null;
    const u = new URL(req.url), [, host, ...resto] = u.pathname.split("/");
    if (host === "studio") return studio(req, env, ctx, resto[0], h);
    if (host === "cf") return iaCloudflare(req, env, resto.join("/"), h);
    if (host === "aeree") return aeree(req, u, h);
    if (host === "geo") return geo(req, u, h);
    if (host === "leggi") return leggiPagina(req, env, ctx, h);
    if (host === "tg") return telegram(req, env, ctx, resto[0] || "");
    if (host === "bk") return bkLeggi(env, resto, h);
    if (!IA.includes(host)) return json({ ponte: "Super Agente", ok: !host, ufficio: !!(env && env.STUDIO), chat: true, ai: !!AIB, browser: !!(env && env.BROWSER) }, h, host ? 403 : 200);
    const fh = new Headers(); for (const k of ["authorization", "content-type", "accept"]) { const v = req.headers.get(k); if (v) fh.set(k, v); }
    const r = await fetch("https://" + host + "/" + resto.join("/") + u.search, { method: req.method, headers: fh, body: req.method === "GET" ? undefined : await req.arrayBuffer() });
    const out = new Headers(r.headers); for (const [k, v] of Object.entries(h)) out.set(k, v);
    return new Response(r.body, { status: r.status, headers: out });
  },
  // v212: con un secondo Cron ogni 5 minuti («*/5 * * * *») partono subito i ⏰ promemoria; il giro completo resta sul Cron di ogni ora
  async scheduled(ev, env, ctx) { AIB = env.AI || null; if (!env.STUDIO) return;
    const leggero = /^\*\/\d+ /.test(String((ev && ev.cron) || "")); // il Cron «*/5 * * * *» fa solo promemoria e resoconto; quello di ogni ora fa tutto
    // 📚 v226: lo studio dei settori ha un giro tutto suo nel Cron dei 5 minuti (dalla mezz'ora in poi, così non si somma all'amico di fiducia
    // nelle 50 richieste per giro di Cloudflare); senza il Cron dei 5 minuti chiude il giro dell'ora
    if (leggero) ctx.waitUntil(scrivi(env, "cron5", Date.now()).catch(() => {}));
    else ctx.waitUntil(scrivi(env, "battito", Date.now()).catch(() => {})); // v422: l'ora del Cron si segna subito, anche se un passo prima del giro si ferma o si blocca
    ctx.waitUntil(promemoriaTg(env).catch(() => {}).then(() => seraTg(env).catch(() => {})).then(() => leggero ? (new Date().getUTCMinutes() >= 30 ? studioH24(env).catch(() => {}) : amiciH24(env).catch(() => {})) : buongiornoTg(env).catch(() => {}).then(() => chatInSospeso(env).catch(() => {})).then(() => smistatore(env).catch(() => {})).then(() => normeH24(env).catch(() => {})).then(() => lavora(env)).catch(() => {}).then(() => cervelliH24(env).catch(() => {})).then(() => amiciH24(env).catch(() => {})).then(() => missioniH24(env).catch(() => {})).then(async () => (Date.now() - (await leggi(env, "cron5", 0)) > 15 * 60000 ? studioH24(env).catch(() => {}) : null)))); },
  // v218: con il Cron dei 5 minuti l'amico di fiducia lavora in un giro tutto suo (più richieste libere); senza, chiude il giro dell'ora
};

// ---------- 👥 PAGINA PER IL CLIENTE (v214): un link personale per ogni pratica, creato dal titolare nell'app ----------
// Il cliente vede a che punto è la pratica, cosa manca da parte sua e il messaggio dello studio, e carica foto o PDF.
// Sul Worker c'è solo il MINIMO: titolo senza nome, fase, documenti che mancano, messaggio scritto dal titolare, recapiti dello studio.
// Niente nomi, codici fiscali o indirizzi del cliente. Il link è segreto (40 caratteri a caso), si toglie con un tocco e scade da solo.
// I file caricati restano qui al massimo 30 giorni: l'app li ritira nel Faldone e li cancella. Al massimo 20 file da 10 MB per pratica.
const CLI_MB = 10e6, CLI_MAX = 20;
async function paginaCliente(req, env, ctx, u) {
  const [, , tok, az] = u.pathname.split("/"), hh = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
  const html = (P, s) => new Response(htmlCliente(P), { status: s || 200, headers: { ...hh, "Content-Type": "text/html;charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src data:; form-action 'none'; frame-ancestors 'none'" } });
  if (!env.STUDIO || !/^[0-9a-f]{40}$/.test(tok || "")) return html(null, 404);
  const P = await leggi(env, "cli_" + tok, null);
  if (!P || (P.scade && Date.now() > P.scade)) return az ? json({ errore: "Il link non è più attivo: chieda allo studio." }, hh, 404) : html(null, 404);
  if (!az && req.method === "GET") return html(P);
  if (az === "carica" && req.method === "POST") {
    if ((P.up || []).length >= CLI_MAX) return json({ errore: `Ha già mandato ${CLI_MAX} file: per gli altri li porti o li mandi allo studio.` }, hh, 429);
    const mime = String(req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(mime)) return json({ errore: "Si possono mandare solo foto o PDF." }, hh, 415);
    if (+(req.headers.get("content-length") || 0) > CLI_MB) return json({ errore: "Il file deve essere più piccolo di 10 MB." }, hh, 413);
    const b = await req.arrayBuffer(); if (!b.byteLength || b.byteLength > CLI_MB) return json({ errore: "Il file deve essere più piccolo di 10 MB." }, hh, 413);
    let nome = "documento"; try { nome = decodeURIComponent(req.headers.get("x-nome") || "documento"); } catch (e) {}
    nome = nome.replace(/[^\w .,()àèéìòù'-]/gi, "_").slice(0, 80) || "documento";
    const id = "cu" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ora = Date.now();
    await env.STUDIO.put("cuf_" + id, b, { metadata: { mime, nome }, expirationTtl: 30 * 86400 });
    P.up = [...(P.up || []), { id, nome, size: b.byteLength, d: ora }]; await scrivi(env, "cli_" + tok, P);
    const C = await leggi(env, "cli_in", []); C.push({ id, pid: P.pid, nome, mime, size: b.byteLength, d: ora }); await scrivi(env, "cli_in", C.slice(-80));
    const d = await leggi(env, "dati", {});
    if (d.ntfy) { const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(P.pid); let title = `📥 Documento dal cliente · ${P.titolo || "pratica"}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      ctx.waitUntil(fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: [`Il cliente ha mandato ${/^image\//.test(mime) ? "una foto" : "un PDF"} dalla sua pagina.`, "👉 Apri l'app: entra da solo nel Faldone della pratica.", "— Pagina del cliente"].join("\n"), tags: ["inbox_tray"], priority: 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {})); }
    ctx.waitUntil(tgManda(env, `📥 <b>Documento dal cliente</b> · ${tgEsc(P.titolo || "pratica")}\n\n«${tgEsc(nome)}» dalla sua pagina. Entra nel Faldone quando apri l'app.`).catch(() => {}));
    return json({ ok: true, up: P.up.map((x) => ({ nome: x.nome, d: x.d })) }, hh);
  }
  return json({ errore: "indirizzo sconosciuto" }, hh, 404);
}
async function studioCliente(req, env, h) {
  const b = await req.json().catch(() => ({})), tok = String(b.tok || "");
  if (!/^[0-9a-f]{40}$/.test(tok)) return json({ ok: false, errore: "link non valido" }, h, 400);
  if (b.via) { await env.STUDIO.delete("cli_" + tok); return json({ ok: true }, h); }
  const v = await leggi(env, "cli_" + tok, null), x = b.dati || {}, cl = (t, n) => String(t || "").slice(0, n), arr = (a, k, n) => (Array.isArray(a) ? a : []).slice(0, k).map((y) => cl(y, n));
  const P = { pid: cl(b.pid, 40), titolo: cl(x.titolo, 120), fasi: arr(x.fasi, 6, 30), fase: Math.max(0, Math.min(5, +x.fase || 0)), manca: arr(x.manca, 15, 200), passo: cl(x.passo, 300), msg: cl(x.msg, 1200),
    studio: { nome: cl((x.studio || {}).nome, 80), tel: cl((x.studio || {}).tel, 30), email: cl((x.studio || {}).email, 80) }, agg: Date.now(), scade: Date.now() + 180 * 864e5, up: (v && v.up) || [], d: (v && v.d) || Date.now() };
  await scrivi(env, "cli_" + tok, P); return json({ ok: true, up: P.up.length }, h);
}
const cliEsc = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function htmlCliente(P) {
  const testa = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${P ? "La sua pratica" : "Link non attivo"}</title>
<style>body{margin:0;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f3f5f9;color:#1b2333}main{max-width:560px;margin:0 auto;padding:18px}h1{font-size:1.3em;margin:.2em 0 .1em}.c{background:#fff;border-radius:14px;padding:16px;margin:14px 0;box-shadow:0 1px 3px #0001}.f{display:flex;gap:4px;margin:10px 0}.f span{flex:1;height:8px;border-radius:4px;background:#dde3ee}.f span.s{background:#1d4fb8}small,.n{color:#5b667a}ul{padding-left:1.2em;margin:.4em 0}li{margin:.25em 0}.b{display:block;width:100%;padding:14px;border:0;border-radius:12px;background:#1d4fb8;color:#fff;font-size:1em;font-weight:600}.ok{color:#17703a}.err{color:#b42318}a{color:#1d4fb8}</style></head><body><main>`;
  if (!P) return testa + `<div class="c"><h1>Link non attivo</h1><p>Questo link non è più valido. Per sapere a che punto è la sua pratica chiami lo studio.</p></div></main></body></html>`;
  const s = P.studio || {}, fasi = P.fasi.length ? P.fasi : ["Nuova", "In corso", "Aspettiamo lei", "Inviata", "Chiusa"];
  return testa + `<p class="n">${cliEsc(s.nome || "Lo studio tecnico")}</p><h1>${cliEsc(P.titolo || "La sua pratica")}</h1>
<div class="c"><b>A che punto siamo</b><div class="f">${fasi.map((x, i) => `<span class="${i <= P.fase ? "s" : ""}" title="${cliEsc(x)}"></span>`).join("")}</div><p><b>${cliEsc(fasi[P.fase] || "")}</b>${P.passo ? "<br>" + cliEsc(P.passo) : ""}</p><small>Aggiornato il ${new Date(P.agg).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}</small></div>
${P.msg ? `<div class="c"><b>Messaggio dello studio</b><p>${cliEsc(P.msg).replace(/\n/g, "<br>")}</p></div>` : ""}
<div class="c"><b>Cosa ci serve da lei</b>${P.manca.length ? `<ul>${P.manca.map((x) => `<li>${cliEsc(x)}</li>`).join("")}</ul>` : `<p class="ok">Per ora niente: abbiamo tutto quello che serve. Grazie!</p>`}
<p><input id="f" type="file" accept="image/*,application/pdf" multiple hidden><button class="b" id="bt">📎 Mandaci foto o documenti</button></p><p id="es" aria-live="polite"></p><small>Solo foto o PDF, fino a 10 MB ciascuno. Arrivano direttamente allo studio.</small>
<ul id="up">${(P.up || []).map((x) => `<li>✅ ${cliEsc(x.nome)} <small>(${new Date(x.d).toLocaleDateString("it-IT")})</small></li>`).join("")}</ul></div>
<div class="c"><b>Per parlare con lo studio</b><p>${s.tel ? `📞 <a href="tel:${cliEsc(String(s.tel).replace(/[^\d+]/g, ""))}">${cliEsc(s.tel)}</a><br>` : ""}${s.email ? `✉️ <a href="mailto:${cliEsc(s.email)}">${cliEsc(s.email)}</a>` : ""}</p><small>Questa pagina è personale: non la inoltri ad altri.</small></div>
<script>const f=document.getElementById("f"),es=document.getElementById("es"),up=document.getElementById("up");document.getElementById("bt").onclick=()=>f.click();
f.onchange=async()=>{for(const x of f.files){es.className="";es.textContent="Invio di «"+x.name+"»…";try{const r=await fetch(location.pathname.replace(/\\/$/,"")+"/carica",{method:"POST",headers:{"Content-Type":x.type||"application/octet-stream","x-nome":encodeURIComponent(x.name)},body:x});const j=await r.json();if(!r.ok)throw new Error(j.errore||"errore "+r.status);const li=document.createElement("li");li.textContent="✅ "+x.name;up.appendChild(li);es.className="ok";es.textContent="Ricevuto, grazie!"}catch(e){es.className="err";es.textContent="Non è andato: "+e.message;break}}f.value=""};</script></main></body></html>`;
}

// ---------- 🕰️ FOTO AEREE STORICHE (v202): il Geoportale Nazionale risponde solo in http e l'app è in https,
// quindi le immagini passano di qui. Solo le 5 ortofoto (1988, 1994, 2000, 2006, 2012) e solo GetMap; tenute in cache 7 giorni.
const PCN = /^\/ms_ogc\/WMS_v1\.3\/raster\/ortofoto_(colore_(12|06|00)|bn_(94|88))\.map$/;
async function aeree(req, u, h) {
  const q = u.searchParams, rq = q.get("REQUEST") || q.get("request") || "";
  if (req.method !== "GET" || !PCN.test(q.get("map") || "") || rq.toLowerCase() !== "getmap") return json({ errore: "solo foto aeree del Geoportale" }, h, 400);
  const r = await fetch("http://wms.pcn.minambiente.it/ogc" + u.search, { cf: { cacheTtl: 604800, cacheEverything: true } });
  const out = new Headers(h); out.set("Content-Type", r.headers.get("content-type") || "image/png"); out.set("Cache-Control", "public, max-age=604800");
  return new Response(r.body, { status: r.status, headers: out });
}

// ---------- 🧭 MOTORE DELLE MAPPE (v216): alcuni portali pubblici (ISPRA, Open-Meteo, OpenStreetMap, PVGIS, SITAP) non rispondono
// al browser del telefono (CORS) o solo in http: le loro domande passano di qui. SOLO verso questi portali, GET o POST piccoli,
// risposte GET in cache 1 giorno. Niente dati dei clienti: passano solo coordinate e domande cartografiche.
// v227: anche la verifica della partita IVA, che il telefono non può chiamare da solo: VIES (Commissione europea), SOLO il suo
// indirizzo REST, solo GET e senza memoria (la risposta deve essere di oggi).
const GEO = /^(sinacloud\.isprambiente\.it|api\.open-meteo\.com|overpass-api\.de|overpass\.private\.coffee|re\.jrc\.ec\.europa\.eu|sitap\.cultura\.gov\.it|sitap\.beniculturali\.it|geomaps\.regione\.campania\.it|carto\.cs\.ingv\.it|wms\.cartografia\.agenziaentrate\.gov\.it|wfs\.cartografia\.agenziaentrate\.gov\.it)$/; // v407: catasto dell'Agenzia delle Entrate (WMS/WFS pubblici)
const GEO_VIA = (t) => GEO.test(t.hostname) || (t.hostname === "ec.europa.eu" && t.pathname.startsWith("/taxation_customs/vies/rest-api/ms/"));
async function geo(req, u, h) {
  let t; try { t = new URL(u.searchParams.get("u") || ""); } catch (e) { return json({ errore: "indirizzo non valido" }, h, 400); }
  if (!/^https?:$/.test(t.protocol) || !GEO_VIA(t)) return json({ errore: "solo portali delle mappe" }, h, 400);
  if (!GEO.test(t.hostname) && req.method !== "GET") return json({ errore: "usa GET" }, h, 405);
  if (req.method !== "GET" && req.method !== "POST") return json({ errore: "usa GET o POST" }, h, 405);
  const body = req.method === "POST" ? await req.text() : undefined; if (body && body.length > 4000) return json({ errore: "domanda troppo lunga" }, h, 413);
  try {
    if (t.port) return json({ errore: "porta non ammessa" }, h, 400);
    const r = await fetch(t.href, { method: req.method, redirect: "manual", headers: { "User-Agent": "SuperAgente-mappe/1.0", ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) }, body, ...(body || !GEO.test(t.hostname) ? {} : { cf: { cacheTtl: 86400, cacheEverything: true } }) });
    const out = new Headers(h); out.set("Content-Type", r.headers.get("content-type") || "application/json"); out.set("Cache-Control", GEO.test(t.hostname) ? "public, max-age=3600" : "no-store");
    return new Response(r.body, { status: r.status, headers: out });
  } catch (e) { return json({ errore: String(e.message || e).slice(0, 160) }, h, 502); }
}

// ---------- 📖 LEGGI QUESTA PAGINA (v210): idea presa da obscura (browser per agenti, Apache-2.0), da cui Cloudflare è partito
// per il suo browser. Usa l'associazione Browser Run (env.BROWSER.quickAction, senza librerie). Risultato in cache 1 giorno
// per non consumare i 10 minuti gratuiti. Solo indirizzi pubblici http(s). Mai aggirare i blocchi anti-robot.
const PRIVATO = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[|.*\.local$|.*\.internal$)/i;
const BLOCCO = /access denied|attention required|verify you are human|captcha|cloudflare ray id|403 forbidden|request blocked|richiesta bloccata/i;
async function leggiPagina(req, env, ctx, h) {
  if (!env.BROWSER || !env.BROWSER.quickAction) return json({ errore: "manca l'associazione Browser Run (BROWSER) nel Worker" }, h, 404);
  // serve SEMPRE la password dell'ufficio: senza, chiunque potrebbe usare il tuo browser e i tuoi 10 minuti gratuiti
  const pwK = env.STUDIO ? await env.STUDIO.get("pw") : null, pw = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!pwK) return json({ errore: "prima collega l'ufficio H24 (memoria STUDIO e password)" }, h, 401);
  if (!uguali(pw, pwK)) { await new Promise((ok) => setTimeout(ok, 1500)); return json({ errore: "password" }, h, 401); }
  if (req.method !== "POST") return json({ errore: "usa POST" }, h, 405);
  const j = await req.json().catch(() => ({})); let url;
  try { url = new URL(String(j.url || "")); } catch (e) { return json({ errore: "indirizzo non valido" }, h, 400); }
  if (!/^https?:$/.test(url.protocol) || PRIVATO.test(url.hostname)) return json({ errore: "solo pagine pubbliche" }, h, 400);
  const ck = new Request("https://leggi.cache/" + encodeURIComponent(url.href)), cache = caches.default;
  const c = await cache.match(ck); if (c) return json({ ...(await c.json()), cache: true }, h);
  let t = "";
  try {
    let r = await env.BROWSER.quickAction("markdown", { url: url.href, gotoOptions: { waitUntil: "networkidle2", timeout: 25000 } });
    if (r instanceof Response) { const tx = await r.text(); if (!r.ok) throw Object.assign(new Error(tx.slice(0, 200)), { stato: r.status }); try { r = JSON.parse(tx); } catch (e) { r = tx; } }
    t = typeof r === "string" ? r : String((r && (r.result ?? r.markdown ?? r.content)) || "");
  } catch (e) { const m = String(e.message || e); return json({ errore: /429|limit|quota|minut/i.test(m) || e.stato === 429 ? "finiti i 10 minuti gratuiti di oggi: riprova domani" : m.slice(0, 200) }, h, e.stato === 429 || /429/.test(m) ? 429 : 502); }
  t = t.replace(/\n{3,}/g, "\n\n").trim();
  if (BLOCCO.test(t.slice(0, 2000)) && t.length < 3000) return json({ errore: "il sito blocca i robot: non aggiriamo il blocco" }, h, 451);
  if (t.length < 80) return json({ errore: "la pagina è vuota anche nel browser" }, h, 422);
  const out = { url: url.href, testo: t.slice(0, 30000), d: Date.now() };
  ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=86400" } })));
  return json(out, h);
}

// ---------- ☁️ IA DI CLOUDFLARE per l'app (stesso formato di OpenAI: /cf/v1/chat/completions, /cf/v1/models, /cf/trascrivi) ----------
async function iaCloudflare(req, env, via, h) {
  if (!AIB) return json({ error: { message: "manca l'associazione Workers AI (AI) nel Worker" } }, h, 404);
  // con l'ufficio acceso serve la sua password (Authorization: Bearer …), così nessun altro consuma i tuoi neuroni gratuiti
  const pwK = env.STUDIO ? await env.STUDIO.get("pw") : null, pw = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (pwK && !uguali(pw, pwK)) { await new Promise((ok) => setTimeout(ok, 1500)); return json({ error: { message: "password" } }, h, 401); }
  if (via === "v1/models") return json({ data: CF_MOD.map((id) => ({ id })) }, h);
  try {
    if (via === "trascrivi" && req.method === "POST") {
      const b = new Uint8Array(await req.arrayBuffer()); if (!b.length) return json({ error: { message: "audio vuoto" } }, h, 400);
      let bin = ""; for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
      const r = await AIB.run(CF_WHISPER, { audio: btoa(bin), language: "it", task: "transcribe", vad_filter: true });
      return json({ text: String((r && r.text) || "").trim() }, h);
    }
    if (via === "v1/chat/completions" && req.method === "POST") {
      const j = await req.json(), m = CF_MOD.includes(j.model) ? j.model : CF_MOD[0];
      const r = await AIB.run(m, { messages: j.messages, max_tokens: Math.min(+j.max_tokens || 2500, 4096), temperature: j.temperature ?? 0.4 });
      return json({ model: m, choices: [{ message: { role: "assistant", content: testoCF(r) } }], usage: (r && r.usage) || {} }, h);
    }
  } catch (e) { const t = String(e.message || e); return json({ error: { message: t.slice(0, 300) } }, h, /4006|neuron|daily|limit/i.test(t) ? 429 : 502); }
  return json({ error: { message: "indirizzo sconosciuto" } }, h, 404);
}
// Workers AI risponde nel formato di OpenAI (choices) per i modelli nuovi e con { response } per i vecchi
// v224: gpt-oss può rispondere anche nel formato «output» (Responses): si prende il testo del messaggio finale
const testoOut = (r) => ((r && Array.isArray(r.output)) ? r.output.filter((o) => o && o.type === "message").flatMap((o) => o.content || []).map((c) => c.text || "").join("") : "") || (r && r.output_text) || "";
const testoCF = (r) => String((((r && r.choices) || [])[0] || {}).message?.content ?? (r && r.response) ?? testoOut(r) ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();

// 📦 v302: ritiro del backup con il codice (nessuna password: il codice di 20 caratteri è il segreto e il file sparisce dopo 1 ora)
async function bkLeggi(env, r, h) {
  const c = r[0] || "", n = r[1];
  if (!env.STUDIO || !/^[0-9a-f]{20}$/.test(c)) return json({ errore: "codice non valido" }, h, 400);
  if (n === undefined) { const m = await leggi(env, "bk_" + c, null); return m ? json({ ok: true, tot: m.tot }, h) : json({ errore: "nessun backup con questo codice (scade dopo un'ora)" }, h, 404); }
  const v = await env.STUDIO.get("bk_" + c + "_" + (+n), { type: "arrayBuffer" });
  return v ? new Response(v, { headers: { ...h, "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } }) : json({ errore: "pezzo mancante" }, h, 404);
}

// ---------- 🏢 UFFICIO H24 ----------
const uguali = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const leggi = async (env, k, d) => { try { return JSON.parse((await env.STUDIO.get(k)) || "null") ?? d; } catch (e) { return d; } };
const scrivi = (env, k, v) => env.STUDIO.put(k, JSON.stringify(v));
async function studio(req, env, ctx, azione, h) {
  if (!env.STUDIO) return json({ ok: false, errore: "manca il KV STUDIO" }, h);
  // password di 48 caratteri creata dall'app; la prima volta la fissa il telefono. Le chiavi NON escono mai da qui: nessun indirizzo le restituisce.
  // la chat affidata alla chiusura dell'app arriva con sendBeacon (testo semplice, niente intestazioni): la password è nel corpo
  let corpo = null; if (azione === "chat") { try { corpo = JSON.parse(await req.text()); } catch (e) { corpo = null; } }
  const pw = req.headers.get("x-studio") || (corpo && typeof corpo.pw === "string" ? corpo.pw : "");
  let pwK = await env.STUDIO.get("pw");
  if (!pwK && /^[0-9a-f]{48}$/.test(pw) && azione === "sync") { await env.STUDIO.put("pw", pw); pwK = pw; }
  if (!pwK || !uguali(pw, pwK)) { await new Promise((ok) => setTimeout(ok, 1500)); return json({ ok: false, errore: "password" }, h, 403); }
  // 📦 v302: passaggio del backup da un'app all'altra (PWA → APK) senza selettore di file: pezzi da 20 MB, 1 ora di vita, il codice casuale è il segreto
  if (azione === "bkput" && req.method === "POST") {
    const c = String(req.headers.get("x-codice") || ""), n = +req.headers.get("x-n"), tot = +req.headers.get("x-tot");
    if (!/^[0-9a-f]{20}$/.test(c) || !(n >= 0 && n < 6) || !(tot >= 1 && tot <= 6)) return json({ ok: false, errore: "dati" }, h, 400);
    const b = await req.arrayBuffer(); if (!b.byteLength || b.byteLength > 21e6) return json({ ok: false, errore: "pezzo troppo grande" }, h, 413);
    await env.STUDIO.put("bk_" + c + "_" + n, b, { expirationTtl: 3600 });
    if (n === tot - 1) await env.STUDIO.put("bk_" + c, JSON.stringify({ tot }), { expirationTtl: 3600 });
    return json({ ok: true }, h);
  }
  if (azione === "sync") { await scrivi(env, "dati", await req.json()); return json({ ok: true, stato: await statoUfficio(env) }, h); }
  if (azione === "risultati") return json({ ok: true, risultati: await leggi(env, "risultati", []), amici: await leggi(env, "amici_ris", []), amiciSt: await amiciStato(env), missioni: await leggi(env, "miss_ris", []), missioniSt: await leggi(env, "miss_st", {}), studioSet: await leggi(env, "studio_ris", []), studioSetSt: await studioStato(env), chat: await leggi(env, "chatris", []), attesa: (await leggi(env, "chat", [])).map((x) => x.id), stato: await statoUfficio(env), telegram: await leggi(env, "tg_in", []), cliIn: await leggi(env, "cli_in", []), tgDec: await leggi(env, "tg_dec", []), tg: await tgStato(env), ...(await smistPerApp(env)) }, h);
  if (azione === "presi") {
    const { ids = [] } = await req.json(), R = await leggi(env, "risultati", []), C = await leggi(env, "chatris", []), Q = await leggi(env, "chat", []);
    if (R.some((x) => ids.includes(x.id))) await scrivi(env, "risultati", R.filter((x) => !ids.includes(x.id)));
    if (C.some((x) => ids.includes(x.id))) await scrivi(env, "chatris", C.filter((x) => !ids.includes(x.id)));
    if (Q.some((x) => ids.includes(x.id))) await scrivi(env, "chat", Q.filter((x) => !ids.includes(x.id)));
    for (const k of ["tg_in", "tg_dec"]) { const T = await leggi(env, k, []); if (T.some((x) => ids.includes(x.id))) await scrivi(env, k, T.filter((x) => !ids.includes(x.id))); }
    const S = await leggi(env, "smist", {}); if ((S.hits || []).some((x) => ids.includes(x.id))) { S.hits = S.hits.filter((x) => !ids.includes(x.id)); await scrivi(env, "smist", S); }
    const CI = await leggi(env, "cli_in", []); if (CI.some((x) => ids.includes(x.id))) { for (const x of CI.filter((y) => ids.includes(y.id))) await env.STUDIO.delete("cuf_" + x.id); await scrivi(env, "cli_in", CI.filter((x) => !ids.includes(x.id))); }
    const AR = await leggi(env, "amici_ris", []); if (AR.some((x) => ids.includes(x.id))) await scrivi(env, "amici_ris", AR.filter((x) => !ids.includes(x.id)));
    const MR = await leggi(env, "miss_ris", []); if (MR.some((x) => ids.includes(x.id))) await scrivi(env, "miss_ris", MR.filter((x) => !ids.includes(x.id)));
    const SR = await leggi(env, "studio_ris", []); if (SR.some((x) => ids.includes(x.id))) await scrivi(env, "studio_ris", SR.filter((x) => !ids.includes(x.id)));
    const CV = await leggi(env, "cervelli", {}); if ((CV.ris || []).some((x) => ids.includes(x.id))) { CV.ris = CV.ris.filter((x) => !ids.includes(x.id)); await scrivi(env, "cervelli", CV); }
    return json({ ok: true }, h);
  }
  // 💬 risposta da finire con l'app chiusa: si prova subito (Cloudflare concede circa 30 secondi dopo la chiusura), altrimenti al giro dell'ora
  if (azione === "chat") {
    const j = corpo; if (!j || !j.id || !Array.isArray(j.msgs)) return json({ ok: false, errore: "dati" }, h, 400);
    const Q = (await leggi(env, "chat", [])).filter((x) => x.id !== j.id && Date.now() - (x.d || 0) < 2 * 864e5);
    Q.push({ id: String(j.id).slice(0, 80), pid: j.pid, uD: j.uD, titolo: String(j.titolo || "").slice(0, 120), fig: String(j.fig || "").slice(0, 60), msgs: j.msgs, d: Date.now() });
    await scrivi(env, "chat", Q.slice(-10)); ctx.waitUntil(chatInSospeso(env, 25000));
    return json({ ok: true }, h);
  }
  if (azione === "tgprova") { const c = await leggi(env, "tg", null); if (!c || !c.chat) return json({ ok: false, errore: "Telegram non è collegato" }, h); await tgManda(env, "✅ <b>Prova</b>: Telegram funziona. Gli urgenti e il riepilogo del mattino arrivano qui."); return json({ ok: true }, h); }
  if (azione === "telegram") return tgImposta(req, env, h, new URL(req.url).origin);
  // 📸📄 v212: l'app scarica da qui la foto o il documento mandato su Telegram (solo quelli arrivati dalla chat di Francesco)
  if (azione === "cliente") return studioCliente(req, env, h);
  // 📥 v214: file mandato dal cliente dalla sua pagina (l'app lo scarica e lo mette nel Faldone)
  if (azione === "file" && new URL(req.url).searchParams.get("c")) {
    const id = new URL(req.url).searchParams.get("c"), r = /^cu[0-9a-z]{6,20}$/.test(id) ? await env.STUDIO.getWithMetadata("cuf_" + id, "arrayBuffer") : null;
    if (!r || !r.value) return json({ ok: false, errore: "file non trovato" }, h, 404);
    return new Response(r.value, { headers: { ...h, "Content-Type": (r.metadata && r.metadata.mime) || "application/octet-stream" } });
  }
  if (azione === "file") {
    const mid = new URL(req.url).searchParams.get("m") || "", M = (await leggi(env, "tg_media", [])).find((x) => x.id === mid), c = await leggi(env, "tg", null);
    if (!M || !c) return json({ ok: false, errore: "file non trovato" }, h, 404);
    try { const f = await tgApi(c.token, "getFile", { file_id: M.fid }), r = await fetch("https://api.telegram.org/file/bot" + c.token + "/" + f.file_path); if (!r.ok) throw new Error("Telegram " + r.status);
      return new Response(r.body, { headers: { ...h, "Content-Type": M.mime || "application/octet-stream" } }); }
    catch (e) { return json({ ok: false, errore: String(e.message || e).slice(0, 120) }, h, 502); }
  }
  if (azione === "ora") { const st = await leggi(env, "stato", {}); if (Date.now() - (st.ultimo || 0) > 10 * 60000) ctx.waitUntil(lavora(env)); return json({ ok: true }, h); }
  return json({ ok: false }, h, 404);
}

// ---------- ☀️ BUONGIORNO SU TELEGRAM (v203): alle 8 ora italiana, anche con l'app chiusa ----------
// Scadenze di oggi e dei prossimi 3 giorni, urgenze decise dal capo dei tecnici, pratiche ferme, novità delle sentinelle.
// Niente IA: è un riepilogo dei dati anonimi che l'app ha già mandato all'ufficio.
const oraRoma = (t) => { const f = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false }).formatToParts(new Date(t)), g = (k) => (f.find((x) => x.type === k) || {}).value;
  return { giorno: `${g("year")}-${g("month")}-${g("day")}`, ora: +g("hour") % 24 }; };
async function buongiornoTg(env, forza) {
  const c = await leggi(env, "tg", null); if (!c || !c.chat) return false;
  const R = oraRoma(Date.now()), st = await leggi(env, "tg_bg", {});
  if (!forza && (R.ora < 8 || R.ora > 11 || st.giorno === R.giorno)) return false;
  const d = await leggi(env, "dati", {}), A = d.agenda || [], oggi = R.giorno;
  const tra = (n) => oraRoma(Date.now() + n * 864e5).giorno, fra3 = tra(3);
  const scad = A.flatMap((p) => (p.compiti || []).map((k) => ({ p, k }))).filter((x) => x.k.d <= fra3).sort((a, b) => (a.k.d + a.k.h).localeCompare(b.k.d + b.k.h));
  const quando = (x) => (x < oggi ? "⚠️ scaduto" : x === oggi ? "oggi" : x === tra(1) ? "domani" : x.split("-").reverse().slice(0, 2).join("/"));
  const urg = A.filter((p) => p.prio === 1), ferme = A.filter((p) => p.agg && Date.now() - p.agg > 10 * 864e5);
  let sen = [];
  try { const j = await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/sentinelle.json")).json(); sen = (j.cambi || []).filter((x) => Date.now() - Date.parse(x.d) < 864e5).slice(-4); } catch (e) {}
  const r = [`☀️ <b>Buongiorno!</b> ${A.length} pratiche in corso.`];
  if (scad.length) r.push("", "📌 <b>Scadenze</b>", ...scad.slice(0, 8).map((x) => `• ${quando(x.k.d)}${x.k.h ? " ore " + x.k.h : ""}: ${tgEsc(x.k.t)} <i>(${tgEsc(x.p.titolo)})</i>`));
  if (urg.length) r.push("", "🔥 <b>Prima di tutto</b> (dice il capo)", ...urg.slice(0, 4).map((p) => `• ${tgEsc(p.titolo)}${p.perche ? " — " + tgEsc(p.perche) : ""}`));
  if (ferme.length) r.push("", `🕒 <b>Ferme da più di 10 giorni:</b> ${ferme.slice(0, 5).map((p) => tgEsc(p.titolo)).join(", ")}`);
  if (sen.length) r.push("", "🛰️ <b>Novità dagli enti</b>", ...sen.map((x) => `• ${tgEsc(x.pnome)}: ${tgEsc(((x.righe || [])[0] || {}).t || "")}`));
  // v347: un solo riepilogo mattutino delle notizie (al posto delle singole notifiche ntfy): le più utili delle ultime 24 ore, prima le normative
  if (!d.notif || d.notif.notizie !== false) {
    try {
      const j = await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/news.json")).json(), L = (j.notizie || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto || 0) < 864e5);
      const top = [...L.filter((n) => n.normativa), ...L.filter((n) => !n.normativa && n.tipo !== "stampa"), ...L.filter((n) => !n.normativa && n.tipo === "stampa")].slice(0, 5);
      if (top.length) r.push("", "📰 <b>Notizie del giorno</b>", ...top.map((n) => `• ${n.normativa ? "⚖️ " : ""}<a href="${tgEsc(n.link)}">${tgEsc(String(n.titolo).slice(0, 110))}</a> <i>(${tgEsc(n.fonte_nome || n.fonte || "")})</i>`));
    } catch (e) {}
  }
  if (r.length === 1) r.push("", "Niente scadenze nei prossimi 3 giorni. Buon lavoro!");
  await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: r.join("\n").slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true });
  await scrivi(env, "tg_bg", { giorno: R.giorno, d: Date.now() });
  return true;
}

// ---------- ✈️ TELEGRAM (v202): parli con lo studio anche con l'app chiusa ----------
// Francesco crea un bot con @BotFather e incolla il token nell'app; l'app lo manda qui (con la password dell'ufficio), il Worker
// registra il proprio indirizzo segreto come webhook e dà un codice: «/start CODICE» al bot collega SOLO la sua chat.
// Scrivi o mandi un vocale (trascritto con Whisper di Cloudflare): risponde un tecnico con le pratiche aperte ANONIME.
// Le soluzioni trovate di notte arrivano anche lì con i tasti 👍 / 👎; l'app ritira messaggi e risposte quando si apre.
const TG = "https://api.telegram.org/bot";
const tgEsc = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function tgStato(env) { const c = await leggi(env, "tg", null); return c ? { bot: c.bot || "", collegato: !!c.chat, codice: c.chat ? "" : c.codice } : null; }
async function tgApi(tok, metodo, corpo) { const r = await fetch(TG + tok + "/" + metodo, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo || {}) }); const d = await r.json().catch(() => ({})); if (!d.ok) throw new Error(d.description || "Telegram " + r.status); return d.result; }
async function tgManda(env, testo, tasti) {
  if (!env.STUDIO) return; const c = await leggi(env, "tg", null); if (!c || !c.chat) return;
  // v347: orari silenziosi (di serie 22-7): il messaggio arriva ma senza suono né vibrazione
  const dn = await leggi(env, "dati", {}), sl = (dn.notif && dn.notif.silenzio) || [22, 7], ora = oraRoma(Date.now()).ora, muto = sl.length === 2 && (sl[0] > sl[1] ? ora >= sl[0] || ora < sl[1] : ora >= sl[0] && ora < sl[1]);
  return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: testo.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true, disable_notification: muto, ...(tasti ? { reply_markup: { inline_keyboard: tasti } } : {}) });
}
async function tgImposta(req, env, h, origine) {
  const b = await req.json().catch(() => ({})), RT = /\d{5,}:[A-Za-z0-9_-]{30,}/, tok = ((String(b.token || "").match(RT) || String(b.token || "").replace(/\s+/g, "").match(RT) || [])[0] || "");
  if (b.togli) { const c = await leggi(env, "tg", null); if (c) await tgApi(c.token, "deleteWebhook", {}).catch(() => {}); await env.STUDIO.delete("tg"); return json({ ok: true, tg: null }, h); }
  if (!/^\d{5,}:[\w-]{30,}$/.test(tok)) return json({ ok: false, errore: "il token non sembra quello di @BotFather" }, h, 400);
  try {
    const me = await tgApi(tok, "getMe"), a = new Uint8Array(16); crypto.getRandomValues(a);
    const seg = [...a].map((x) => x.toString(16).padStart(2, "0")).join(""), codice = String(100000 + (a[0] * 65536 + a[1] * 256 + a[2]) % 900000);
    await tgApi(tok, "setWebhook", { url: origine + "/tg/" + seg, secret_token: seg, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
    await tgApi(tok, "setMyCommands", { commands: TG_CMD.map(([command, description]) => ({ command, description })) }).catch(() => {});
    await scrivi(env, "tg", { token: tok, seg, codice, bot: me.username || "", chat: null, d: Date.now(), v212: 1 });
    return json({ ok: true, tg: { bot: me.username || "", collegato: false, codice } }, h);
  } catch (e) { return json({ ok: false, errore: String(e.message || e).slice(0, 160) }, h, 400); }
}
async function telegram(req, env, ctx, seg) {
  if (!env.STUDIO || req.method !== "POST") return new Response("no", { status: 404 });
  const c = await leggi(env, "tg", null);
  if (!c || !seg || !uguali(seg, c.seg) || !uguali(req.headers.get("x-telegram-bot-api-secret-token") || "", c.seg)) return new Response("no", { status: 403 });
  const up = await req.json().catch(() => ({}));
  ctx.waitUntil(tgGestisci(env, c, up).catch(() => {}));
  return new Response("ok");
}
async function tgGestisci(env, c, up) {
  if (up.callback_query) {
    const q = up.callback_query; if (String(q.from && q.from.id) !== String(c.chat)) return;
    // v212: tasti nuovi (pratiche, tecnico, promemoria, foto e documenti); «x:» è un tasto già usato e non fa niente
    if (/^x:/.test(String(q.data || ""))) return tgApi(c.token, "answerCallbackQuery", { callback_query_id: q.id }).catch(() => {});
    if (!/^[sn]:/.test(String(q.data || ""))) return tgTasto(env, c, q, String(q.data || ""));
    const [v, rid] = String(q.data || "").split(":"), D = await leggi(env, "tg_dec", []);
    D.push({ id: "dec-" + rid, rid, ok: v === "s", d: Date.now() }); await scrivi(env, "tg_dec", D.slice(-50));
    // 📚 v213: un «no» del titolare diventa una lezione: il tecnico non ripropone la stessa idea per quella pratica
    // (la proposta si cerca in «tg_prop», che resta anche dopo che l'app ha ritirato i risultati)
    if (v === "n") { const x = (await leggi(env, "tg_prop", [])).find((y) => y.rid === rid); if (x && x.t) { const N = await leggi(env, "lez_no", []); N.push({ pid: x.pid, t: x.t, d: Date.now() }); await scrivi(env, "lez_no", N.slice(-30)); } }
    await tgApi(c.token, "answerCallbackQuery", { callback_query_id: q.id, text: v === "s" ? "Segnato: va bene 👍" : "Segnato: no 👎" });
    if (q.message) await tgApi(c.token, "editMessageReplyMarkup", { chat_id: c.chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: v === "s" ? "👍 Hai detto sì" : "👎 Hai detto no", callback_data: "x:" + rid }]] } }).catch(() => {});
    return;
  }
  const m = up.message; if (!m || !m.chat) return;
  const testo0 = String(m.text || "").trim();
  if (!c.chat) {
    const k = /^\/start\s+(\d{6})$/.exec(testo0);
    if (k && k[1] === c.codice && m.chat.type === "private") { c.chat = m.chat.id; await scrivi(env, "tg", c); await tgApi(c.token, "sendMessage", { chat_id: m.chat.id, text: "✅ Collegato allo studio. Scrivimi o mandami un vocale: risponde un tecnico. Le soluzioni trovate di notte ti arrivano anche qui.\n\n" + TG_AIUTO, parse_mode: "HTML", reply_markup: TG_MENU }); }
    else await tgApi(c.token, "sendMessage", { chat_id: m.chat.id, text: "Per collegarti scrivi /start seguito dal codice che vedi nell'app." }).catch(() => {});
    return;
  }
  if (String(m.chat.id) !== String(c.chat)) return; // solo la chat di Francesco
  await tgComandi(env, c);
  if (m.photo || m.document) return tgMedia(env, c, m);
  let testo = testo0;
  if (!testo && (m.voice || m.audio)) {
    if (!AIB) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Per i vocali serve l'associazione Workers AI «AI» nel Worker. Intanto scrivimi." });
    const f = await tgApi(c.token, "getFile", { file_id: (m.voice || m.audio).file_id }), b = new Uint8Array(await (await fetch("https://api.telegram.org/file/bot" + c.token + "/" + f.file_path)).arrayBuffer());
    let bin = ""; for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    const r = await AIB.run(CF_WHISPER, { audio: btoa(bin), language: "it", task: "transcribe", vad_filter: true });
    testo = String((r && r.text) || "").trim(); if (!testo) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Non ho capito il vocale, riprova." });
  }
  if (!testo || /^\/start/.test(testo)) return;
  if (await tgPiu(env, c, m, testo)) return;
  await tgApi(c.token, "sendChatAction", { chat_id: c.chat, action: "typing" }).catch(() => {});
  const d = await leggi(env, "dati", {}), k = d.chiavi || {}, P = (d.pratiche || []).slice(0, 25).map((p, i) => `P${i + 1} · ${p.titolo} (segue: ${p.figNome || p.fig}${p.prio === 1 ? ", URGENTE" : ""})`).join("\n");
  // 🧑‍🔧 v212: risponde il tecnico scelto col tasto, o quello nominato all'inizio («Ingegnere: …»)
  const F = figureTg(d), sc = (await leggi(env, "tg_fig", {})).id; let fig = F.find((x) => x.id === sc) || null;
  const pre = /^\s*([^:,\n]{3,40}?)\s*[:,]\s*([\s\S]{3,})$/.exec(testo);
  if (pre) { const n = tgNorm(pre[1]).replace(/^(il|l|un|una|lo|la|chiedi al|chiedi all|per il|per l)\s+/, ""); const f = n.length >= 3 && F.find((x) => x.id === n || tgNorm(x.nome).startsWith(n) || tgNorm(x.nome).split(" ")[0] === n); if (f) { fig = f; testo = pre[2].trim(); } }
  // 🧭 v226: nessun tecnico scelto → la segreteria sceglie quello del settore giusto dalle parole della domanda (come nell'app)
  if (!fig) { const low = " " + String(testo).toLowerCase() + " ", b = F.map((x) => ({ x, s: (x.parole || []).reduce((a, w) => a + (w && low.includes(w) ? 1 : 0), 0) })).sort((a, c) => c.s - a.s)[0]; if (b && b.s) fig = b.x; }
  const storia = (await leggi(env, "tg_storia", [])).slice(-6);
  // 🔎 v212: per norme, bonus, procedure e scadenze prima si cerca sul web (Tavily o Jina; senza chiavi di ricerca, Gemini con Google)
  // Cloudflare lascia circa 30 secondi dopo la risposta a Telegram: un'unica scadenza di 25 secondi per ricerca e risposta
  const t0 = Date.now(), resto = () => Math.max(3000, 25000 - (Date.now() - t0));
  const serveWeb = TG_WEB.test(testo) || testo.length > 90; let web = [];
  if (serveWeb) web = await cercaWeb(k, `${testo.slice(0, 160)} ${new Date().getFullYear()}`, 8000);
  const sis = `Sei ${fig ? (/^[aeiouAEIOU]/.test(fig.nome) ? "l'" : "il ") + fig.nome : "la segreteria"} dello studio tecnico del titolare (provincia di Caserta), che ti scrive da Telegram con l'app chiusa.${fig ? "" : " Rispondi come il professionista del SETTORE GIUSTO per la domanda, scelto tra: " + F.map((x) => x.nome).join(", ") + "; comincia con «Risponde il <professionista>:»."}${fig && fig.ruolo ? " Il tuo mestiere: " + String(fig.ruolo).slice(0, 400) : ""} Oggi è il ${oraRoma(Date.now()).giorno.split("-").reverse().join("/")}. Rispondi in italiano semplice, breve (massimo 12 righe), concreto, come un collega scaltro che cerca sempre la soluzione più conveniente. Pratiche aperte dello studio (anonime):\n${P || "nessuna"}\nSe chiede di ricordare o fare qualcosa, conferma e scrivi in fondo una riga «DA FARE: …» (l'app la aggiungerà quando si apre). Non inventare norme, importi o scadenze: ${serveWeb ? "usa i risultati della ricerca web e controlla che siano ANCORA IN VIGORE oggi; se non trovi conferma dillo." : "se non sei sicuro dillo."}` + (fig && TG_FIN.test(fig.id) ? TG_REGOLE_FIN : "") + bloccoWeb(web);
  const msgs = [{ role: "system", content: sis }, ...storia.flatMap((x) => [{ role: "user", content: x.u }, { role: "assistant", content: x.a }]), { role: "user", content: testo }];
  let ris = null;
  if (serveWeb && !web.length && k.key) { try { ris = await gemini(k, sis, [{ text: storia.map((x) => `Titolare: ${x.u}\nTu: ${x.a}`).join("\n\n") + (storia.length ? "\n\n" : "") + "Titolare: " + testo }], true, 15000); web = ris.fonti || []; } catch (e) { ris = null; } }
  if (!ris) { try { ris = await chiedi(k, msgs, null, resto()); } catch (e) { ris = { testo: "Adesso nessuna IA risponde: te lo segno e ci pensiamo quando apri l'app.", mod: "" }; } }
  const fonti = web.filter((w) => w && w.url).slice(0, 3);
  const testa = fig ? `${fig.ic ? fig.ic + " " : ""}${fig.nome}:\n` : "";
  await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: (testa + String(ris.testo || "")).slice(0, 2900) + (fig && TG_FIN.test(fig.id) ? "" + (finCifre(ris.testo).length ? `\n📎 ${finCifre(ris.testo).length} cifre senza fonte o senza data: da verificare` : "") : "") + (fonti.length ? "\n\n🔎 Controllato sul web:\n" + fonti.map((w) => "• " + tgTaglia(w.title, 70) + "\n  " + w.url).join("\n") : "") + (m.voice ? `\n\n🎙️ Ho capito: «${testo.slice(0, 200)}»` : ""), disable_web_page_preview: true });
  await scrivi(env, "tg_storia", [...storia, { u: testo.slice(0, 800), a: String(ris.testo || "").slice(0, 800) }].slice(-6));
  await tgIn(env, { id: "tg-" + Date.now().toString(36), u: testo.slice(0, 1000), a: String(ris.testo || "").slice(0, 2000), voce: !!m.voice, mod: ris.mod || "", fig: fig ? fig.id : "", web: fonti.map((w) => ({ t: w.title, u: w.url })), d: Date.now() });
}
// ---------- ✈️ TELEGRAM PIÙ (v212): le 7 idee scelte da Francesco l'8/12 ----------
// 📋 menu a tasti fisso · 🧑‍🔧 tecnico a scelta e 🔎 risposte controllate sul web · ⏰ promemoria all'ora giusta (anche ad app chiusa)
// 📸 foto dal sopralluogo descritte e messe nella pratica · 📄 documenti letti, riassunti e messi nel Faldone
// ➕ nuovo cliente (il testo NON va a nessuna IA: lo legge solo l'app) · 🌙 resoconto della sera alle 19.
// Le foto e i documenti restano su Telegram: qui si tiene solo il loro codice, e l'app li scarica quando si apre.
const TG_MENU = { keyboard: [[{ text: "📋 Pratiche" }, { text: "📌 Scadenze" }], [{ text: "💰 Vantaggi" }, { text: "⏰ Promemoria" }], [{ text: "🧑‍🔧 Tecnico" }, { text: "➕ Nuovo cliente" }], [{ text: "🌙 Resoconto" }, { text: "❓ Aiuto" }]], resize_keyboard: true, is_persistent: true };
const TG_TASTI = { "📋 Pratiche": "pratiche", "📌 Scadenze": "scadenze", "💰 Vantaggi": "vantaggi", "⏰ Promemoria": "promemoria", "🧑‍🔧 Tecnico": "tecnico", "➕ Nuovo cliente": "nuovo", "🌙 Resoconto": "sera", "❓ Aiuto": "aiuto" };
const TG_CMD = [["menu", "Mostra i tasti"], ["pratiche", "Pratiche in corso"], ["scadenze", "Scadenze dei prossimi giorni"], ["vantaggi", "Bonus e vantaggi trovati"], ["promemoria", "I tuoi promemoria"], ["tecnico", "Scegli a chi chiedere"], ["nuovo", "Nuovo cliente"], ["oggi", "Il buongiorno di oggi"], ["sera", "Resoconto della sera"], ["aiuto", "Cosa so fare"]];
// 📈 v268 finanza anche su Telegram: stesse regole fisse dell'app (informare e confrontare, cifre con fonte e data) e avvertenza scritta dal Worker, non dall'IA
const TG_FIN = /^(patrimonio|mutui|immobiliare|azienda)$/;
const TG_REGOLE_FIN = " REGOLE FINANZA (fisse): tu INFORMI e CONFRONTI; la raccomandazione personalizzata su singoli strumenti finanziari (azioni, obbligazioni, BTP, fondi, ETF, polizze finanziarie) è riservata agli iscritti all'albo OCF o a intermediari autorizzati, quindi per questi strumenti spiega categorie, costi, rischi e numeri veri, di' quale TIPO risponde meglio e non scrivere «compra proprio X» (per l'acquisto: consulente abilitato o banca); per conti deposito, mutui, immobili, fisco, bonus e liquidità d'impresa puoi dare consigli specifici. Ogni cifra con FONTE e DATA nella stessa riga; se non hai la fonte scrivi «da verificare». Mai promettere guadagni, mostra anche lo scenario sfavorevole. Se la richiesta è un consiglio su misura e non conosci orizzonte, rischio sopportabile e scorta di emergenza, fai 2-3 domande brevi invece di consigliare a occhio.";
const TG_AVV = {}; // v380: nessuna avvertenza fissa (scelta di Francesco)
// 🏦 v296 le stesse regole finanza anche per l'ufficio H24 ad app chiusa (cervelli, studio dei settori): regole nel prompt, avvertenza scritta dal Worker
// e controllo delle cifre senza fonte o senza data (stessa logica di docs/finanza.js: l'IA scrive, il Worker controlla)
const FIN_CIFRA = /(\d+(?:[.,]\d+)?\s?%|€\s?\d|\d[\d.,]*\s?(?:€|euro\b)|\b[A-Z]{2}[A-Z0-9]{9}\d\b)/, FIN_DERIVATA = /[=×]|\besemp|\bipotes|\bscenario|\bsimulaz|\bse (?:il|lo|la|i|gli|le) |\bad esempio/i;
const FIN_FONTE = /https?:\/\/|\[[NABW]\d+\]|\bfonte\b|\bfonti\b|\bsecondo\b|\b(?:MEF|Tesoro|Banca d['’]Italia|BCE|Borsa Italiana|Consob|COVIP|ISTAT|Agenzia|OMI|Eurostat|INPS|ABI|Normattiva|Gazzetta|KID|ESIS|sito)\b|da verificare/i;
const FIN_DATA = /\b(?:20\d\d|\d{1,2}[/.]\d{1,2}[/.](?:\d{2}|20\d\d)|(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre))\b|da verificare|\boggi\b|\battual/i;
const finRegole = (fig) => (TG_FIN.test(String(fig || "")) ? TG_REGOLE_FIN : "");
function finCifre(testo) {
  const R = String(testo || "").split("\n").map((x) => x.trim()).filter(Boolean), out = [];
  R.forEach((r, i) => { if (!FIN_CIFRA.test(r) || FIN_DERIVATA.test(r) || /^[-|:\s]*$/.test(r) || r.length < 12) return; const ctx = r + " " + (/^\W*(fonte|fonti|secondo|source|\()/i.test(R[i + 1] || "") ? R[i + 1] : ""); if (!FIN_FONTE.test(ctx) || !FIN_DATA.test(ctx)) out.push(r.replace(/[*_`#|]/g, "").slice(0, 140)); });
  return out;
}
function finChiudi(fig, testo) {
  if (!TG_FIN.test(String(fig || ""))) return testo;
  const C = finCifre(testo);
  return String(testo || "") + (C.length ? `\n📎 ${C.length} ${C.length === 1 ? "cifra" : "cifre"} senza fonte o senza data: da verificare (${C.slice(0, 3).join(" | ")})` : "");
}
const TG_FIG = [["geometra", "Geometra"], ["ingegnere", "Ingegnere"], ["architetto", "Architetto"], ["commercialista", "Commercialista"], ["energia", "Esperto energia (EGE)"], ["avvocato", "Avvocato"]];
const CAT_DOC = ["Identità e deleghe", "Catasto", "Titoli edilizi e urbanistica", "Contratti e atti", "Progetto, disegni e calcoli", "Foto e sopralluogo", "Certificazioni e impianti", "Corrispondenza ed enti", "Da software", "Altro"];
const TG_AIUTO = `<b>Ecco cosa so fare</b>
💬 Scrivimi o mandami un vocale: risponde il tecnico che hai scelto. Per norme, bonus e scadenze prima controlla sul web e ti dice le fonti.
👉 Per chiedere a un tecnico preciso comincia col suo nome, per esempio «Ingegnere: …».
⏰ «Ricordami domani alle 10 di chiamare il Comune»: te lo ricordo a quell'ora, anche con l'app chiusa.
📸 Mandami le foto del sopralluogo: le descrivo e le metto nella pratica giusta.
📄 Mandami un PDF o la foto di un documento: lo leggo, ti faccio il riassunto e lo metto nel Faldone.
➕ «Nuovo cliente, sanatoria di una veranda a Marcianise»: quando apri l'app trovi la pratica pronta.
☀️ Alle 8 il buongiorno, 🌙 alle 19 il resoconto della sera.
I tasti qui sotto restano sempre a portata di mano.`;
const figureTg = (d) => (Array.isArray(d.figure) && d.figure.length ? d.figure : TG_FIG.map(([id, nome]) => ({ id, nome })));
const tgNorm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const id36 = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const tgTaglia = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
async function tgIn(env, voce) { const I = await leggi(env, "tg_in", []); I.push(voce); await scrivi(env, "tg_in", I.slice(-60)); }
// aggiorna una voce non ancora ritirata dall'app, altrimenti ne aggiunge una che l'app applica alla cosa già salvata
async function tgInAgg(env, rif, patch, tipo) {
  const I = await leggi(env, "tg_in", []), x = I.find((y) => y.id === "tg-" + rif);
  if (x) Object.assign(x, patch); else I.push({ id: "tg-" + tipo + id36(), tipo, rif, ...patch, d: Date.now() });
  await scrivi(env, "tg_in", I.slice(-60));
}
async function tgComandi(env, c) {
  if (c.v212) return; c.v212 = 1; await scrivi(env, "tg", c);
  await tgApi(c.token, "setMyCommands", { commands: TG_CMD.map(([command, description]) => ({ command, description })) }).catch(() => {});
}

// ----- ⏰ PROMEMORIA: si capisce la data senza IA (così nomi e telefoni scritti nel promemoria non escono mai) -----
const NUMW = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19, venti: 20, ventuno: 21, ventidue: 22, ventitre: 23, trenta: 30, quaranta: 40, quarantacinque: 45 };
const NUM_RX = "(\\d{1,3}|" + Object.keys(NUMW).sort((a, b) => b.length - a.length).join("|") + ")";
const num = (x) => (/^\d+$/.test(x) ? +x : NUMW[x] || 0);
const GIORNI = ["domenica", "lunedi", "martedi", "mercoledi", "giovedi", "venerdi", "sabato"];
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
function romaParti(t) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(new Date(t)), g = (k) => (f.find((x) => x.type === k) || {}).value;
  return { y: +g("year"), mo: +g("month"), d: +g("day"), h: +g("hour") % 24, mi: +g("minute"), wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")) };
}
function romaUtc(y, mo, d, h, mi) {
  const voluto = Date.UTC(y, mo - 1, d, h, mi); let g = voluto;
  for (let i = 0; i < 3; i++) { const p = romaParti(g), diff = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - voluto; if (!diff) break; g -= diff; }
  return g;
}
function quandoDa(testo, ora = Date.now()) {
  let s = " " + String(testo).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'") + " ";
  const via = []; const togli = (m) => { if (m) { via.push(m[0].trim()); s = s.replace(m[0], " "); } };
  const mattina = /mattin|stamani/.test(s), P = romaParti(ora); let giorno = null, h = null, mi = 0, rel = null, defH = 9;
  // tra 10 minuti / tra un'ora / tra mezz'ora / fra 2 giorni
  let m = new RegExp("\\b(?:tra|fra)\\s+(?:" + NUM_RX + "\\s*'?\\s*(minut[oi]|or[ae]|giorn[oi]|settiman[ae])|(mezz\\s*'?\\s*ora))\\b").exec(s);
  if (m) { togli(m); if (m[3]) rel = 30 * 60000; else { const n = num(m[1]), u = m[2]; rel = n * (/^minut/.test(u) ? 60000 : /^or/.test(u) ? 36e5 : /^giorn/.test(u) ? 864e5 : 7 * 864e5); if (/^(giorn|settiman)/.test(u)) { rel = null; giorno = new Date(Date.UTC(P.y, P.mo - 1, P.d) + n * (/^giorn/.test(u) ? 1 : 7) * 864e5); } } }
  const conDate = (dd) => { const x = new Date(Date.UTC(P.y, P.mo - 1, P.d) + dd * 864e5); return x; };
  if ((m = /\b(stamattina|stamani|oggi pomeriggio|oggi|stasera|stanotte|dopodomani|domattina|domani sera|domani pomeriggio|domani mattina|domani)\b/.exec(s))) {
    togli(m); const w = m[1]; giorno = conDate(/dopodomani/.test(w) ? 2 : /domattina|domani/.test(w) ? 1 : 0);
    defH = /sera|stasera|stanotte/.test(w) ? 19 : /pomeriggio/.test(w) ? 15 : 9;
  }
  if ((m = /\b(?:a |verso )?mezzogiorno\b/.exec(s))) { togli(m); h = 12; }
  else if ((m = /\b(?:a |verso )?mezzanotte\b/.exec(s))) { togli(m); h = 23; mi = 59; }
  else if ((m = new RegExp("\\b(?:alle ore|alle|all'|ore|verso le|per le|a)\\s*" + NUM_RX + "(?:[:.](\\d{2})|\\s+e\\s+(mezza|un quarto|tre quarti|" + NUM_RX.slice(1, -1) + "))?(?:\\s+(?:di |del |della )?(mattina|pomeriggio|sera|notte))?\\b").exec(s)) && num(m[1]) <= 24 && (/(alle|all'|ore|verso|per le)/.test(m[0]) || m[2] || m[3])) {
    togli(m); h = num(m[1]); mi = m[2] ? +m[2] : m[3] === "mezza" ? 30 : m[3] === "un quarto" ? 15 : m[3] === "tre quarti" ? 45 : m[3] ? num(m[3]) : 0;
    const parte = m[4] || (mattina ? "mattina" : defH === 19 ? "sera" : defH === 15 ? "pomeriggio" : "");
    if ((parte === "pomeriggio" || parte === "sera") && h < 12) h += 12; else if (!parte && h >= 1 && h <= 7) h += 12;
    if (h === 24) h = 0;
  }
  if ((m = /\b(lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)( prossim[oa])?\b/.exec(s))) {
    togli(m); const wd = GIORNI.indexOf(m[1]); let dd = (wd - P.wd + 7) % 7; if (dd === 0 || m[2]) dd = dd || 7; giorno = conDate(dd);
  }
  if ((m = /\b(?:il |l'|per il )?(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/.exec(s)) && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) {
    togli(m); let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : P.y; giorno = new Date(Date.UTC(y, +m[2] - 1, +m[1]));
    if (!m[3] && romaUtc(y, +m[2], +m[1], 23, 59) < ora) giorno = new Date(Date.UTC(y + 1, +m[2] - 1, +m[1]));
  } else if ((m = new RegExp("\\b(?:il |l'|per il )?(\\d{1,2}|primo|" + Object.keys(NUMW).join("|") + ")\\s+(" + MESI.join("|") + ")(?:\\s+(\\d{4}))?\\b").exec(s))) {
    togli(m); const dd = m[1] === "primo" ? 1 : num(m[1]), mo = MESI.indexOf(m[2]) + 1; let y = m[3] ? +m[3] : P.y;
    if (!m[3] && romaUtc(y, mo, dd, 23, 59) < ora) y++; giorno = new Date(Date.UTC(y, mo - 1, dd));
  }
  let t = null;
  if (rel) t = ora + rel;
  else if (giorno || h !== null) {
    const g = giorno || conDate(0), y = g.getUTCFullYear(), mo = g.getUTCMonth() + 1, dd = g.getUTCDate();
    t = romaUtc(y, mo, dd, h === null ? defH : h, h === null ? 0 : mi);
    if (!giorno && t <= ora + 60000) t = romaUtc(conDate(1).getUTCFullYear(), conDate(1).getUTCMonth() + 1, conDate(1).getUTCDate(), h, mi);
  }
  if (!t || t <= ora) return null;
  let cosa = String(testo);
  for (const v of via) { const rx = new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’`]").split("").map((ch) => /[aeiou]/.test(ch) ? "[" + ch + "àáèéìíòóùú]" : ch).join(""), "i"); cosa = cosa.replace(rx, " "); }
  cosa = cosa.replace(/^\s*\/?(ricordami|ricorda(mi)?|promemoria|avvisami|rammentami)\b\s*[:,]?\s*/i, "").replace(/^\s*(di|che|per)\s+/i, "").replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").replace(/^[\s,.;:-]+|[\s,;:-]+$/g, "").trim();
  return { t, cosa: cosa || "promemoria" };
}
function quandoLeggibile(t, ora = Date.now()) {
  const p = romaParti(t), o = romaParti(ora), dom = romaParti(ora + 864e5), hh = String(p.h).padStart(2, "0") + ":" + String(p.mi).padStart(2, "0");
  const stesso = (a) => a.y === p.y && a.mo === p.mo && a.d === p.d;
  if (stesso(o)) return "oggi alle " + hh; if (stesso(dom)) return "domani alle " + hh;
  return `${["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"][p.wd]} ${p.d}/${p.mo}${p.y !== o.y ? "/" + p.y : ""} alle ${hh}`;
}
async function tgPromemoria(env, c, testo) {
  const q = quandoDa(testo); if (!q) return false;
  const P = await leggi(env, "tg_prom", []), x = { id: id36(), t: q.t, cosa: q.cosa.slice(0, 300), d: Date.now() };
  P.push(x); await scrivi(env, "tg_prom", P.slice(-60));
  await tgIn(env, { id: "tg-pr" + x.id, tipo: "prom", rif: x.id, t: x.t, cosa: x.cosa, d: x.d });
  await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: `⏰ Va bene, te lo ricordo <b>${quandoLeggibile(x.t)}</b>:\n${tgEsc(x.cosa)}`, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "❌ Annulla", callback_data: "rc:" + x.id }]] } });
  return true;
}
async function promemoriaTg(env) {
  const c = await leggi(env, "tg", null); if (!c || !c.chat) return 0;
  const P = await leggi(env, "tg_prom", []), ora = Date.now(), dovuti = P.filter((x) => !x.inv && x.t <= ora + 90000);
  if (!dovuti.length) return 0;
  // si segnano come mandati PRIMA di mandarli (così due giri insieme non li mandano due volte) e si riscrive la lista appena riletta
  const segna = async (ids, v) => { const F = await leggi(env, "tg_prom", []); F.forEach((x) => { if (ids.includes(x.id)) x.inv = v; }); await scrivi(env, "tg_prom", F.filter((x) => !x.inv || ora - x.inv < 3 * 864e5)); };
  await segna(dovuti.map((x) => x.id), ora); const falliti = [];
  for (const x of dovuti) await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: `⏰ <b>Promemoria</b>\n${tgEsc(x.cosa)}`, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "✅ Fatto", callback_data: "r:ok:" + x.id }, { text: "⏰ Tra 1 ora", callback_data: "r:1h:" + x.id }, { text: "📅 Domani", callback_data: "r:dm:" + x.id }]] } }).catch(() => falliti.push(x.id));
  if (falliti.length) await segna(falliti, 0);
  return dovuti.length;
}

// ----- 📋 MENU: pratiche, scadenze, vantaggi, promemoria, tecnico -----
async function tgElenco(env, c, cosa) {
  const d = await leggi(env, "dati", {}), A = d.agenda || [], R = oraRoma(Date.now());
  const manda = (text, tasti) => tgApi(c.token, "sendMessage", { chat_id: c.chat, text: text.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true, reply_markup: tasti ? { inline_keyboard: tasti } : TG_MENU });
  if (cosa === "pratiche") {
    if (!A.length) return manda("Non ho pratiche in corso: apri l'app una volta per mandarmele.");
    const L = A.slice().sort((a, b) => (a.prio || 2) - (b.prio || 2)).slice(0, 12);
    return manda(`📋 <b>Pratiche in corso</b> (${A.length})\nTocca una pratica per vedere a che punto è.`, L.map((p) => [{ text: `${p.prio === 1 ? "🔥 " : ""}${tgTaglia(p.titolo, 38)}`, callback_data: "p:" + p.id }]));
  }
  if (cosa === "scadenze") {
    const fra = oraRoma(Date.now() + 14 * 864e5).giorno, L = A.flatMap((p) => (p.compiti || []).map((k) => ({ p, k }))).filter((x) => x.k.d <= fra).sort((a, b) => (a.k.d + a.k.h).localeCompare(b.k.d + b.k.h));
    const P = (await leggi(env, "tg_prom", [])).filter((x) => !x.inv).sort((a, b) => a.t - b.t);
    const r = ["📌 <b>Scadenze dei prossimi 14 giorni</b>"];
    if (L.length) r.push(...L.slice(0, 15).map((x) => `• ${x.k.d < R.giorno ? "⚠️ scaduto " : ""}${x.k.d.split("-").reverse().slice(0, 2).join("/")}${x.k.h ? " ore " + x.k.h : ""}: ${tgEsc(x.k.t)} <i>(${tgEsc(x.p.titolo)})</i>`)); else r.push("Nessuna scadenza nelle pratiche.");
    if (P.length) r.push("", "⏰ <b>Promemoria</b>", ...P.slice(0, 8).map((x) => `• ${quandoLeggibile(x.t)}: ${tgEsc(x.cosa)}`));
    return manda(r.join("\n"));
  }
  if (cosa === "vantaggi") {
    const V = (d.impronte || []).filter((p) => p.stato === "aperta" && p.vant);
    if (!V.length) return manda("💰 Per ora nessun vantaggio trovato nelle pratiche in corso. I tecnici li cercano ogni giorno e te li mando appena escono.");
    return manda(["💰 <b>Vantaggi trovati per i clienti</b>", ...V.slice(0, 12).map((p) => `\n<b>${tgEsc(p.titolo)}</b>\n${p.vant.split("; ").slice(0, 4).map((v) => "• " + tgEsc(v)).join("\n")}`)].join("\n"));
  }
  if (cosa === "promemoria") {
    const P = (await leggi(env, "tg_prom", [])).filter((x) => !x.inv).sort((a, b) => a.t - b.t);
    if (!P.length) return manda("⏰ Nessun promemoria. Scrivi per esempio «ricordami domani alle 10 di chiamare il Comune».");
    return manda(["⏰ <b>I tuoi promemoria</b>", ...P.slice(0, 15).map((x) => `• ${quandoLeggibile(x.t)}: ${tgEsc(x.cosa)}`)].join("\n"), P.slice(0, 10).map((x) => [{ text: "❌ " + tgTaglia(x.cosa, 30), callback_data: "rc:" + x.id }]));
  }
  if (cosa === "tecnico") {
    const F = figureTg(d), scelto = (await leggi(env, "tg_fig", {})).id || "";
    const righe = []; for (let i = 0; i < Math.min(F.length, 22); i += 2) righe.push(F.slice(i, i + 2).map((f) => ({ text: (f.id === scelto ? "✅ " : "") + (f.ic ? f.ic + " " : "") + tgTaglia(f.nome, 22), callback_data: "f:" + f.id })));
    righe.push([{ text: (scelto ? "" : "✅ ") + "🤝 Decide lo studio", callback_data: "f:-" }]);
    return manda("🧑‍🔧 <b>A chi vuoi chiedere?</b>\nResta scelto finché non lo cambi. Per una domanda sola puoi anche cominciare col nome, per esempio «Avvocato: …».", righe);
  }
}
async function tgPratica(env, c, pid) {
  const d = await leggi(env, "dati", {}), a = (d.agenda || []).find((x) => x.id === pid), im = (d.impronte || []).find((x) => x.id === pid), st = await leggi(env, "stato", {});
  if (!a && !im) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Questa pratica non c'è più tra quelle in corso." });
  const R = await leggi(env, "risultati", []), ult = R.filter((x) => x.pid === pid && x.j && !x.j.nulla).pop(), nov = (st.novita || {})[pid];
  const r = [`📂 <b>${tgEsc((a || im).titolo)}</b>`];
  if (im && im.fig) r.push(`Segue: ${tgEsc(im.fig)}${im.team ? " (con " + tgEsc(im.team) + ")" : ""}`);
  if (a && a.fase) r.push(`Fase: ${tgEsc(a.fase)}`);
  if (a && a.prio === 1) r.push(`🔥 Urgente${a.perche ? ": " + tgEsc(a.perche) : ""}`);
  if (a && (a.compiti || []).length) r.push("", "📌 <b>Prossime cose da fare</b>", ...a.compiti.map((k) => `• ${k.d.split("-").reverse().slice(0, 2).join("/")}${k.h ? " ore " + k.h : ""}: ${tgEsc(k.t)}`));
  if (im && im.vant) r.push("", "💰 <b>Vantaggi</b>", ...im.vant.split("; ").slice(0, 4).map((v) => "• " + tgEsc(v)));
  if (nov) r.push("", `📣 <b>Ultima novità</b>: ${tgEsc(nov.t)}`);
  if (ult) r.push("", `🌙 <b>Ultima idea dei tecnici</b>: ${tgEsc(tgTaglia(ult.j.ora, 300))}`);
  if (a && a.agg) r.push("", `<i>Ultimo lavoro: ${quandoLeggibile(a.agg).replace(/^oggi/, "oggi").replace(/ alle .*$/, "")}</i>`);
  return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: r.join("\n").slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true });
}

// ----- ➕ NUOVO CLIENTE: il testo non passa da nessuna IA; l'app crea la pratica e sceglie il tecnico quando si apre -----
async function tgNuova(env, c, testo) {
  testo = String(testo || "").trim(); if (testo.length < 4) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Scrivimi qualche parola in più su cosa serve al cliente." });
  const id = "nv" + id36(), d = await leggi(env, "dati", {}), F = figureTg(d).slice(0, 8);
  await tgIn(env, { id: "tg-" + id, tipo: "nuova", testo: testo.slice(0, 1500), fig: "", d: Date.now() });
  const righe = []; for (let i = 0; i < F.length; i += 2) righe.push(F.slice(i, i + 2).map((f) => ({ text: (f.ic ? f.ic + " " : "") + tgTaglia(f.nome, 22), callback_data: "nf:" + id + ":" + f.id })));
  return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: `➕ <b>Nuova pratica pronta</b>\n«${tgEsc(tgTaglia(testo, 300))}»\n\nQuando apri l'app la trovi tra le pratiche, con il tecnico giusto. Se vuoi sceglierlo tu, tocca qui sotto.`, parse_mode: "HTML", reply_markup: { inline_keyboard: righe } });
}

// ----- 📸📄 FOTO E DOCUMENTI -----
async function b64Di(b) { let bin = ""; for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(bin); }
async function gemini(k, sistema, parti, web, ms) {
  if (!k.key) throw new Error("manca la chiave Gemini");
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=" + encodeURIComponent(k.key), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: "user", parts: parti }], ...(web ? { tools: [{ google_search: {} }] } : {}) }), signal: AbortSignal.timeout(ms || 25000) });
  if (!r.ok) throw new Error("google " + r.status);
  const d = await r.json(), cand = (d.candidates || [])[0] || {}, testo = ((cand.content || {}).parts || []).map((x) => x.text || "").join("").trim();
  const fonti = (((cand.groundingMetadata || {}).groundingChunks) || []).map((x) => x.web).filter(Boolean).map((w) => ({ title: w.title || w.uri, url: w.uri }));
  if (!testo) throw new Error("google vuota"); return { testo, mod: "google · gemini", forn: "google", fonti };
}
// foto: prima l'IA di Cloudflare che vede le immagini (dentro l'account di Francesco), poi Gemini
async function guardaFoto(k, prompt, b64, mime) {
  if (AIB) { try { const t = testoCF(await AIB.run(CF_MOD[0], { messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: `data:${mime};base64,${b64}` } }] }], max_tokens: 1200, temperature: 0.2 })); if (t) return { testo: t, mod: "cloudflare · gemma 4" }; } catch (e) {} }
  return gemini(k, "Rispondi solo con il JSON richiesto.", [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }]);
}
async function tgMedia(env, c, m) {
  const foto = m.photo ? m.photo[m.photo.length - 1] : null, doc = foto ? null : m.document, f = foto || doc;
  if (!f) return;
  if ((f.file_size || 0) > 19.5e6) return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "Il file è troppo grande per Telegram (massimo 20 MB): caricalo dall'app." });
  await tgApi(c.token, "sendChatAction", { chat_id: c.chat, action: foto ? "upload_photo" : "upload_document" }).catch(() => {});
  const d = await leggi(env, "dati", {}), k = d.chiavi || {}, A = (d.agenda || []).slice(0, 25), mime = foto ? "image/jpeg" : String(doc.mime_type || "application/octet-stream");
  const img = /^image\//.test(mime), pdf = mime === "application/pdf", oggi = oraRoma(Date.now()).giorno.split("-").reverse().join("-");
  const elenco = A.map((p, i) => `P${i + 1} · ${p.titolo}`).join("\n") || "nessuna";
  const didasc = String(m.caption || "").trim();
  const chiede = `${foto ? "Il titolare dello studio ti manda una FOTO fatta durante un sopralluogo" : img ? "Il titolare ti manda l'immagine di un documento o di un luogo" : "Il titolare ti manda un DOCUMENTO"}${didasc ? ` con questa nota: «${didasc}»` : ""}.
Rispondi SOLO con un oggetto JSON, senza testo prima o dopo:
{"tipo":"foto sopralluogo|visura|planimetria|atto|certificato|preventivo|lettera|altro","titolo":"nome breve per il file, senza nomi di persone","descr":"${foto ? "cosa si vede, in 2-4 frasi semplici" : "riassunto in 3-5 frasi semplici"}","punti":["${foto ? "cose da notare per un tecnico: crepe, umidità, distacchi, opere forse non autorizzate, impianti, sicurezza" : "dati chiave: importi, superfici, categorie e rendite catastali, date, scadenze, protocolli"}"],"scadenze":["eventuali scadenze scritte nel documento, con la data"],"cat":"una tra: ${CAT_DOC.join(", ")}","pratica":"codice P della pratica a cui si riferisce, solo se è chiaro, altrimenti vuoto"}
Pratiche in corso dello studio:
${elenco}`;
  // 1) si salva SUBITO il codice del file (così non si perde anche se l'IA è lenta e Cloudflare chiude), 2) si legge, 3) si aggiorna
  const M = { id: "m" + id36(), fid: f.file_id, mime, nome: doc && doc.file_name ? doc.file_name : `${foto ? "Foto sopralluogo" : "Documento"} ${oggi}${foto ? ".jpg" : ""}`, pid: "", ptit: "", genere: foto ? "foto sopralluogo" : "documento", descr: "", punti: [], scad: [], cat: foto ? "Foto e sopralluogo" : "Altro", nota: didasc.slice(0, 500), foto: !!foto, mod: "", size: f.file_size || 0, d: Date.now(), letto: false };
  { const L = await leggi(env, "tg_media", []); L.push(M); await scrivi(env, "tg_media", L.slice(-40)); }
  await tgIn(env, { ...M, id: "tg-" + M.id, tipo: "media", rif: M.id });
  let J = null, mod = "", letto = true;
  const leggiFile = async () => {
    const tf = await tgApi(c.token, "getFile", { file_id: f.file_id }), b = new Uint8Array(await (await fetch("https://api.telegram.org/file/bot" + c.token + "/" + tf.file_path)).arrayBuffer());
    const piccolo = b.length <= 4e6; // all'IA il file intero solo fino a 4 MB (memoria e tempo del piano gratuito)
    if (img) { if (!piccolo) return false; const r = await guardaFoto(k, chiede, await b64Di(b), mime); J = jsonDa(r.testo); mod = r.mod; return true; }
    let testo = "";
    if (AIB && AIB.toMarkdown) { try { const md = await AIB.toMarkdown([{ name: doc.file_name || "documento", blob: new Blob([b], { type: mime }) }]); testo = String(((md || [])[0] || {}).data || "").trim(); } catch (e) {} }
    if (testo.length > 40) { const r = await chiedi(k, [{ role: "system", content: "Sei il tecnico più preciso di uno studio tecnico in provincia di Caserta. Leggi il documento e rispondi solo con il JSON richiesto." }, { role: "user", content: chiede + "\n\nTESTO DEL DOCUMENTO:\n" + testo.slice(0, 14000) }], null, 15000); J = jsonDa(r.testo); mod = r.mod; return true; }
    if (pdf && k.key && piccolo) { const r = await gemini(k, "Rispondi solo con il JSON richiesto.", [{ text: chiede }, { inline_data: { mime_type: mime, data: await b64Di(b) } }], false, 15000); J = jsonDa(r.testo); mod = r.mod; return true; }
    return false;
  };
  try { letto = await Promise.race([leggiFile(), new Promise((ok) => setTimeout(() => ok(false), 22000))]); } catch (e) { letto = false; }
  J = J || {}; const n = /^P(\d+)$/i.exec(String(J.pratica || "").trim()), p = n ? A[+n[1] - 1] : null;
  const cat = CAT_DOC.includes(J.cat) ? J.cat : M.cat;
  const nome = doc && doc.file_name ? doc.file_name : `${tgTaglia(J.titolo || (foto ? "Foto sopralluogo" : "Documento"), 60).replace(/[\\/:*?"<>|]/g, "-")} ${oggi}${foto ? ".jpg" : ""}`;
  const agg = { nome, pid: p ? p.id : "", ptit: p ? p.titolo : "", genere: String(J.tipo || M.genere).slice(0, 40), descr: String(J.descr || "").slice(0, 900), punti: (Array.isArray(J.punti) ? J.punti : []).map(String).filter(Boolean).slice(0, 8), scad: (Array.isArray(J.scadenze) ? J.scadenze : []).map(String).filter(Boolean).slice(0, 5), cat, mod, letto: !!letto };
  Object.assign(M, agg, { sc: A.slice(0, 8).map((x) => x.id) });
  const r = [`${foto ? "📸 <b>Foto ricevuta</b>" : "📄 <b>Documento ricevuto</b>"}${p ? " · per <i>" + tgEsc(p.titolo) + "</i>" : ""}`];
  if (M.descr) r.push("", tgEsc(M.descr));
  if (M.punti.length) r.push("", ...M.punti.map((x) => (foto ? "⚠️ " : "• ") + tgEsc(x)));
  if (M.scad.length) r.push("", "⏰ <b>Scadenze</b>", ...M.scad.map((x) => "• " + tgEsc(x)));
  if (!letto) r.push("", "Non sono riuscito a leggerlo adesso, ma l'ho messo da parte: lo trovi nell'app.");
  r.push("", `📂 Va nel Faldone${p ? " della pratica" : ""} (${cat}) quando apri l'app.${p ? "" : " Scegli la pratica qui sotto."}`, "✍️ Per aggiungere una nota rispondi a questo messaggio, anche con un vocale.");
  const tasti = p ? [[{ text: "📂 Cambia pratica", callback_data: "fa:" + M.id }]] : [...M.sc.map((pid, i) => [{ text: tgTaglia(A[i].titolo, 38), callback_data: "fp:" + M.id + ":" + i }]), [{ text: "➕ È un cliente nuovo", callback_data: "fn:" + M.id }]];
  const msg = await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: r.join("\n").slice(0, 4000), parse_mode: "HTML", reply_markup: { inline_keyboard: tasti } }).catch(() => null);
  { const L = await leggi(env, "tg_media", []), x = L.find((y) => y.id === M.id); if (x) { Object.assign(x, agg, { sc: M.sc, bm: msg && msg.message_id }); await scrivi(env, "tg_media", L); } }
  await tgInAgg(env, M.id, agg, "mediainfo");
}

// ----- 🌙 RESOCONTO DELLA SERA (alle 19 ora italiana, o col tasto) -----
async function seraTg(env, forza) {
  const c = await leggi(env, "tg", null); if (!c || !c.chat) return false;
  const R = oraRoma(Date.now()), st = await leggi(env, "tg_sera", {});
  if (!forza && (R.ora < 19 || R.ora > 22 || st.giorno === R.giorno)) return false;
  const oggiD = (t) => t && oraRoma(t).giorno === R.giorno;
  const d = await leggi(env, "dati", {}), A = d.agenda || [], tit = (pid) => ((A.find((x) => x.id === pid) || (d.impronte || []).find((x) => x.id === pid) || {}).titolo || "una pratica");
  const Ris = (await leggi(env, "risultati", [])).filter((x) => oggiD(x.d)), C = await leggi(env, "cervelli", {}), log = (C.log || []).filter((x) => oggiD(x.d) && !x.err);
  const S = await leggi(env, "smist", {}), hits = (S.hits || []).filter((x) => oggiD(x.d)), stato = await leggi(env, "stato", {});
  const domani = oraRoma(Date.now() + 864e5).giorno, scad = A.flatMap((p) => (p.compiti || []).map((k) => ({ p, k }))).filter((x) => x.k.d === domani);
  const P = (await leggi(env, "tg_prom", [])).filter((x) => !x.inv && oraRoma(x.t).giorno === domani);
  const quando = (p) => Math.max((stato.fatte || {})[p.id] || 0, p.seraD || 0), prossime = (d.pratiche || []).slice().sort((a, b) => (a.prio || 2) - (b.prio || 2) || quando(a) - quando(b)).slice(0, 3);
  const r = ["🌙 <b>Resoconto della sera</b>"];
  const idee = Ris.filter((x) => x.j && !x.j.nulla);
  if (idee.length) r.push("", "💡 <b>Idee dei tecnici oggi</b>", ...idee.slice(0, 5).map((x) => `• <i>${tgEsc(tit(x.pid))}</i>: ${tgEsc(tgTaglia(x.j.ora, 200))}${x.ctrl && x.ctrl.esito === "dubbio" ? " (da verificare)" : ""}`));
  else if (Ris.length) r.push("", `🔧 I tecnici hanno ripensato a ${Ris.length} ${Ris.length === 1 ? "pratica" : "pratiche"}: le decisioni prese vanno bene così.`);
  if (log.length) r.push("", "🤖 <b>La squadra dei cervelli</b>", ...log.slice(0, 6).map((x) => `• ${tgEsc(tgTaglia(x.t, 160))}`));
  if (hits.length) r.push("", `📣 <b>Novità collegate alle pratiche:</b> ${hits.length}`, ...hits.slice(0, 4).map((h) => `• <i>${tgEsc(h.titolo)}</i>: ${tgEsc(tgTaglia(h.nt, 140))}`));
  if (scad.length || P.length) r.push("", "📌 <b>Domani</b>", ...scad.slice(0, 6).map((x) => `• ${x.k.h ? "ore " + x.k.h + ": " : ""}${tgEsc(x.k.t)} <i>(${tgEsc(x.p.titolo)})</i>`), ...P.slice(0, 4).map((x) => `• ⏰ ${quandoLeggibile(x.t).replace(/^domani /, "")}: ${tgEsc(x.cosa)}`));
  if (prossime.length) r.push("", "🌃 <b>Stanotte ci ripensano</b>", ...prossime.map((p) => `• ${tgEsc(p.titolo)}${p.figNome ? " — " + tgEsc(p.figNome) : ""}`));
  if (r.length === 1) r.push("", "Giornata tranquilla: niente di nuovo dai tecnici. Buona serata!");
  await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: r.join("\n").slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: true });
  await scrivi(env, "tg_sera", { giorno: R.giorno, d: Date.now() });
  return true;
}

// ----- tasti sotto i messaggi -----
async function tgTasto(env, c, q, dati) {
  const ok = (text) => tgApi(c.token, "answerCallbackQuery", { callback_query_id: q.id, ...(text ? { text } : {}) }).catch(() => {});
  const cambia = (testo) => q.message && tgApi(c.token, "editMessageReplyMarkup", { chat_id: c.chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: testo, callback_data: "x:0" }]] } }).catch(() => {});
  const [tipo, a, b] = dati.split(":");
  if (tipo === "p") { await ok(); return tgPratica(env, c, a); }
  if (tipo === "f") { await scrivi(env, "tg_fig", { id: a === "-" ? "" : a }); const F = figureTg(await leggi(env, "dati", {})), f = F.find((x) => x.id === a); await ok(f ? "Adesso ti risponde: " + f.nome : "Decide lo studio"); return cambia(f ? "✅ " + f.nome : "✅ Decide lo studio"); }
  if (tipo === "rc" || tipo === "r") {
    const id = tipo === "rc" ? a : b, P = await leggi(env, "tg_prom", []), x = P.find((y) => y.id === id);
    if (!x) { await ok("Già fatto"); return; }
    if (tipo === "rc" || a === "ok") { await scrivi(env, "tg_prom", P.filter((y) => y !== x)); await tgInAgg(env, "pr" + x.id, { fatto: true }, "promfatto"); await ok(tipo === "rc" ? "Promemoria tolto" : "Bravo! ✅"); return cambia(tipo === "rc" ? "❌ Tolto" : "✅ Fatto"); }
    x.t = a === "1h" ? Date.now() + 36e5 : x.t + Math.max(1, Math.ceil((Date.now() - x.t) / 864e5)) * 864e5; x.inv = 0;
    await scrivi(env, "tg_prom", P); await tgInAgg(env, "pr" + x.id, { t: x.t }, "promsposta"); await ok("Te lo ricordo " + quandoLeggibile(x.t)); return cambia("⏰ " + quandoLeggibile(x.t));
  }
  if (tipo === "nf") { const F = figureTg(await leggi(env, "dati", {})), f = F.find((x) => x.id === b); await tgInAgg(env, a, { fig: b }, "nuovafig"); await ok("La segue: " + (f ? f.nome : b)); return cambia("✅ La segue: " + (f ? f.nome : b)); }
  if (tipo === "fa" || tipo === "fp" || tipo === "fn") {
    const L = await leggi(env, "tg_media", []), M = L.find((x) => x.id === a); if (!M) { await ok("Troppo vecchio: spostalo dall'app"); return; }
    const A = (await leggi(env, "dati", {})).agenda || [];
    if (tipo === "fa") { M.sc = A.slice(0, 8).map((x) => x.id); await scrivi(env, "tg_media", L); await ok(); return q.message && tgApi(c.token, "editMessageReplyMarkup", { chat_id: c.chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [...M.sc.map((pid, i) => [{ text: tgTaglia(A[i].titolo, 38), callback_data: "fp:" + M.id + ":" + i }]), [{ text: "➕ È un cliente nuovo", callback_data: "fn:" + M.id }]] } }).catch(() => {}); }
    if (tipo === "fn") { M.pid = ""; M.nuova = true; await scrivi(env, "tg_media", L); await tgInAgg(env, M.id, { pid: "", nuova: true }, "sposta"); await ok("Apro una pratica nuova"); return cambia("➕ Andrà in una pratica nuova"); }
    const pid = (M.sc || [])[+b], p = A.find((x) => x.id === pid); if (!pid) { await ok(); return; }
    M.pid = pid; M.ptit = p ? p.titolo : ""; await scrivi(env, "tg_media", L); await tgInAgg(env, M.id, { pid, ptit: M.ptit, nuova: false }, "sposta");
    await ok("Messo nella pratica"); return cambia("✅ " + tgTaglia(M.ptit || "Pratica scelta", 40));
  }
  return ok();
}
// nota aggiunta rispondendo al messaggio della foto o del documento
async function tgNotaMedia(env, c, M, testo, voce) {
  const L = await leggi(env, "tg_media", []), x = L.find((y) => y.id === M.id); if (x) { x.nota = ((x.nota ? x.nota + "\n" : "") + testo).slice(0, 1500); await scrivi(env, "tg_media", L); }
  await tgInAgg(env, M.id, { nota: (x || M).nota || testo }, "nota");
  return tgApi(c.token, "sendMessage", { chat_id: c.chat, text: `✍️ Nota aggiunta ${M.foto ? "alla foto" : "al documento"}${voce ? `: «${tgTaglia(testo, 200)}»` : "."}` });
}
// smista i messaggi di testo e i vocali: comandi, tasti del menu, risposte alle domande del bot, promemoria, nuovo cliente
async function tgPiu(env, c, m, testo) {
  const t = testo.trim(), cmd = ((/^\/([a-z]+)/i.exec(t) || [])[1] || TG_TASTI[t] || "").toLowerCase();
  const rep = m.reply_to_message; const repT = rep ? String(rep.text || rep.caption || "") : "";
  if (rep && repT.startsWith("➕ Nuovo cliente")) { await tgNuova(env, c, t); return true; }
  if (rep) { const M = (await leggi(env, "tg_media", [])).find((x) => x.bm && x.bm === rep.message_id); if (M) { await tgNotaMedia(env, c, M, t, !!m.voice); return true; } }
  if (cmd === "menu" || cmd === "aiuto" || cmd === "help") { await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: TG_AIUTO, parse_mode: "HTML", reply_markup: TG_MENU }); return true; }
  if (cmd === "oggi" || cmd === "buongiorno") { await buongiornoTg(env, true); return true; }
  if (cmd === "sera" || cmd === "resoconto") { await seraTg(env, true); return true; }
  if (["pratiche", "scadenze", "vantaggi", "promemoria", "tecnico"].includes(cmd)) { await tgElenco(env, c, cmd); return true; }
  if (cmd === "nuovo") {
    const resto = t.replace(/^\/nuovo\s*/i, "").replace(/^➕ Nuovo cliente/, "").trim();
    if (resto.length >= 4) { await tgNuova(env, c, resto); return true; }
    await tgApi(c.token, "sendMessage", { chat_id: c.chat, text: "➕ Nuovo cliente: scrivi o detta in risposta a questo messaggio cosa gli serve (per esempio «sanatoria di una veranda a Marcianise»).", reply_markup: { force_reply: true, input_field_placeholder: "Cosa serve al cliente?" } });
    return true;
  }
  const nv = /^\s*(?:nuovo cliente|nuova pratica|cliente nuovo)\b[\s,:.;-]*([\s\S]{4,})$/i.exec(t); if (nv) { await tgNuova(env, c, nv[1]); return true; }
  // un promemoria con l'orario va in agenda; senza orario resta un «DA FARE» per l'app come prima
  if (/^\s*\/?(ricordami|ricorda(mi)?|promemoria|avvisami|rammentami)\b/i.test(t) && await tgPromemoria(env, c, t)) return true;
  return false;
}
// 🔎 serve controllare sul web? norme, bonus, procedure, scadenze, costi: sì. Saluti e due parole: no.
const TG_WEB = /norm|legg[ei]|decret|d\.?\s?p\.?\s?r|d\.?\s?lgs|circolar|sentenz|bonus|detraz|increment|incentiv|contribut|agevol|credito d|bando|scadenz|proroga|sanator|condono|permess|scia|cila|agibil|catast|vincol|paesagg|sism|genio civile|antincend|ape\b|energ|superbonus|ecobonus|imu|iva|tass|prezz|cost|quanto|tariff|oneri|obblig|requisit|si pu[oò]|posso|serve|bisogna|come (si|faccio|fare)|cosa (serve|devo)|aggiornat|novit|in vigore/i;
async function chatInSospeso(env, presto) {
  const Q = await leggi(env, "chat", []); if (!Q.length) return;
  const d = await leggi(env, "dati", {}) || {}, fatti = [];
  for (const job of Q.slice(0, presto ? 1 : 5)) {
    try {
      const r = await chiedi(d.chiavi || {}, job.msgs, null, presto);
      const L = await leggi(env, "chatris", []); L.push({ id: job.id, pid: job.pid, uD: job.uD, testo: r.testo, mod: r.mod, d: Date.now() }); await scrivi(env, "chatris", L.slice(-20)); fatti.push(job.id);
      if (d.ntfy) {
        const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(job.pid), pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
        let title = `💬 Risposta pronta · ${pul(job.titolo) || "pratica"}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
        const testo = pul(r.testo.replace(/^\s*(FATTO|COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|CERVELLO|NUOVA COMPETENZA|OBIETTIVO)[^\n]*$/gim, "")).slice(0, 260);
        await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: [testo + (r.testo.length > 260 ? "…" : ""), "👉 Apri la pratica per leggerla tutta.", `— ${job.fig || "Il tecnico"}`].join("\n"), tags: ["speech_balloon"], priority: 4, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      }
    } catch (e) { if (presto) break; }
  }
  if (fatti.length) await scrivi(env, "chat", (await leggi(env, "chat", [])).filter((x) => !fatti.includes(x.id)));
}
// ---------- 📬 SMISTATORE (v207): appena il bot pubblica nuove notizie, ogni ora e anche con l'app chiusa ----------
// Legge data/ultime.json (file leggero scritto dal bot, già passato dal cervello ANTI-BUFALA: le dubbie si scartano),
// chiede a un'IA quali notizie toccano davvero quali pratiche (impronte ANONIME mandate dall'app, stesse istruzioni della
// segreteria dell'app) e per ogni collegamento: notifica sul canale Studio, Telegram, e la pratica passa davanti nel giro dei tecnici.
async function smistPerApp(env) { const S = await leggi(env, "smist", {}), C = await leggi(env, "cervelli", {}); return { smist: S.hits || [], smistSt: { ultimo: S.ultimo || 0, giri: S.giri || 0, collegate: S.collegate || 0, dubbie: S.dubbie || 0, errore: S.errore || "", mod: S.mod || "" }, cervelli: C.ris || [], cervelliSt: { ultimo: C.ultimo || 0, log: (C.log || []).slice(0, 10), giorno: C.giorno || "", fatti: C.fatti || {}, lavagna: (await leggi(env, "lavagna", [])).slice(-12), pausa: C.pausa || {}, lez: C.lez || {}, tappa: await leggi(env, "cervelli_tappa", null).then((t) => (t ? { lavoro: t.lavoro, passo: t.passo, d: t.d } : null)), no: (await leggi(env, "lez_no", [])).length } }; }
async function smistatore(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.impronte) || !d.impronte.length || !d.sisSmist) return;
  const S = await leggi(env, "smist", {}), lette = new Set(S.lette || []), ora = Date.now();
  if (ora - (S.ultimo || 0) < 50 * 60000) return; // al massimo un giro all'ora
  let U = [];
  try { U = ((await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/ultime.json", { cf: { cacheTtl: 300 } })).json()).notizie) || []; } catch (e) { return; }
  const N = U.filter((n) => !lette.has(n.id) && !n.dub).sort((a, b) => (b.uff ? 1 : 0) - (a.uff ? 1 : 0) || String(b.d).localeCompare(String(a.d))).slice(0, 30);
  S.ultimo = ora; S.dubbie = U.filter((n) => n.dub).length;
  if (!N.length) { S.giri = (S.giri || 0) + 1; return scrivi(env, "smist", S); }
  const P = d.impronte.slice(0, 25);
  const domanda = `PRATICHE DELLO STUDIO:\n${P.map((p, i) => `P${i + 1} [${p.stato === "aperta" ? "in corso" : "archiviata"}] ${p.fig}: ${p.t}${p.comune ? " · Comune: " + p.comune : ""}`).join("\n")}\n\nNOVITÀ APPENA USCITE:\n${N.map((n, i) => `N${i + 1} ${n.t}${n.s ? " – " + n.s : ""} (${n.f}, ${n.d})`).join("\n")}`;
  let r; try { r = await chiedi(d.chiavi || {}, [{ role: "system", content: d.sisSmist }, { role: "user", content: domanda }]); } catch (e) { S.errore = String(e.message || e).slice(0, 160); return scrivi(env, "smist", S); }
  const hit = [];
  String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*P(\d+)\s*\|\s*N(\d+)\s*\|\s*(?:\**(urgente|attenzione|info\w*)\**\s*\|\s*)?(.+)$/i.exec(riga); if (!m) return; const p = P[+m[1] - 1], n = N[+m[2] - 1]; if (p && n && hit.filter((h) => h.pid === p.id).length < 2 && hit.length < 8) hit.push({ id: "sm-" + ora.toString(36) + hit.length, pid: p.id, titolo: p.titolo, nid: n.id, nt: n.t, u: n.u, f: n.f, data: n.d, liv: /urg/i.test(m[3] || "") ? "urgente" : /info/i.test(m[3] || "") ? "info" : "attenzione", perche: m[4].replace(/\*\*/g, "").slice(0, 300), d: ora }); });
  N.forEach((n) => lette.add(n.id)); S.lette = [...lette].slice(-600); S.hits = [...(S.hits || []), ...hit].slice(-40); S.giri = (S.giri || 0) + 1; S.collegate = (S.collegate || 0) + hit.length; S.errore = ""; S.mod = r.mod;
  await scrivi(env, "smist", S);
  if (!hit.length) return;
  const st = await leggi(env, "stato", {}); st.novita = st.novita || {};
  for (const h of hit) if (h.liv !== "info" && !st.novita[h.pid]) st.novita[h.pid] = { t: h.nt, u: h.u, f: h.f, data: h.data, perche: h.perche, d: ora };
  await scrivi(env, "stato", st);
  // 📋 v213: la novità passa anche allo stratega, che ripensa le strade di quella pratica al prossimo giro dei cervelli
  await lavagnaScrivi(env, hit.filter((x) => x.liv !== "info").map((h) => ({ da: "smistatore", per: "strat", pid: h.pid, titolo: h.titolo, t: `Notizia nuova (${h.data}, ${h.f}): «${h.nt}». ${h.perche}` }))).catch(() => {});
  const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  for (const h of hit.filter((x) => x.liv !== "info")) {
    const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(h.pid);
    let title = `📣 Novità per una pratica · ${pul(h.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
    if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: [pul(h.perche), "📰 " + pul(h.nt), "👉 Il tecnico la studia adesso e ne parla nella chat della pratica.", "— Smistatore · " + pul(h.f)].join("\n").slice(0, 3000), tags: ["loudspeaker"], priority: h.liv === "urgente" ? 5 : 3, click: app, actions: [...(h.u ? [{ action: "view", label: "🔗 Leggi la fonte", url: h.u, clear: true }] : []), { action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
    await tgManda(env, `📣 <b>Novità per una pratica</b> · ${tgEsc(pul(h.titolo))}\n\n${tgEsc(pul(h.perche))}\n\n📰 ${tgEsc(pul(h.nt))}${h.u ? "\n" + tgEsc(h.u) : ""}`).catch(() => {});
  }
}
// ---------- ⚖️ NORME CON LA DATA (v207), anche con l'app chiusa: il bot aggiorna data/norme.json da Normattiva ogni giorno;
// se una norma citata in una pratica aperta cambia DOPO l'apertura, avviso subito (canale Studio + Telegram). Niente IA.
async function normeH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.impronte)) return;
  const C = await leggi(env, "cervelli", {}); if (Date.now() - (C.normeD || 0) < 6 * 36e5) return;
  let RG = null; try { RG = await (await fetch((d.app || APP + "/").replace(/\/?$/, "/") + "data/norme.json", { cf: { cacheTtl: 3600 } })).json(); } catch (e) { return; }
  C.normeD = Date.now(); const visti = new Set(C.normeViste || []), nuovi = [];
  for (const p of d.impronte.filter((x) => x.stato === "aperta" && (x.norme || []).length)) for (const k of p.norme) {
    const R = (RG.norme || {})[k]; if (!R) continue;
    for (const e of (R.eventi || []).filter((e) => Date.parse(e.d) > (p.creata || 0))) { const id = p.id + "|" + k + "@" + e.d; if (visti.has(id)) continue; visti.add(id); nuovi.push({ p, R, e, id }); }
  }
  C.normeViste = [...visti].slice(-800);
  for (const x of nuovi) cervLog(C, "norme", `${x.R.breve || x.R.k} cambiata il ${x.e.d} (pratica ${x.p.titolo})`);
  C.ris = [...(C.ris || []), ...nuovi.map((x) => ({ id: "nr-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tipo: "norma", pid: x.p.id, k: x.R.k, breve: x.R.breve || x.R.k, nome: x.R.nome || "", dal: x.e.d, atto: x.e.atto, art: x.e.art || [], d: Date.now() }))].slice(-60);
  await scrivi(env, "cervelli", C);
  // 📋 v213: norma cambiata da poco → la checklist della pratica va rifatta (passa al cervello delle checklist)
  await lavagnaScrivi(env, nuovi.filter((y) => Date.now() - Date.parse(y.e.d) < 60 * 864e5).map((x) => ({ da: "norme", per: "ckn", pid: x.p.id, titolo: x.p.titolo, t: `${x.R.breve || x.R.k} è cambiato il ${x.e.d} con ${x.e.atto}: rifai i requisiti con la versione in vigore` }))).catch(() => {});
  const pul = (t) => String(t || "").replace(/\s+/g, " ").trim();
  // solo i cambi recenti fanno suonare il telefono (i vecchi, trovati al primo giro, entrano in silenzio nei fatti della pratica)
  for (const x of nuovi.filter((y) => Date.now() - Date.parse(y.e.d) < 20 * 864e5).slice(0, 3)) {
    const app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(x.p.id), righe = [`${x.R.breve}${x.R.nome ? " (" + x.R.nome + ")" : ""} è cambiato il ${x.e.d.split("-").reverse().join("/")} con ${x.e.atto}${(x.e.art || []).length ? " (" + x.e.art.slice(0, 4).join(", ") + ")" : ""}.`, "👉 Il tecnico controlla quale versione vale per la pratica.", "— Cervello delle norme · Normattiva"];
    let title = `⚖️ Norma cambiata · ${pul(x.p.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
    if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n"), tags: ["scales"], priority: 4, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
    await tgManda(env, `⚖️ <b>Norma cambiata</b> · ${tgEsc(pul(x.p.titolo))}\n\n${tgEsc(righe[0])}`).catch(() => {});
  }
}
function cervLog(C, chi, t, err) { C.log = [{ d: Date.now(), chi, t: String(t).slice(0, 200), err: !!err }, ...(C.log || [])].slice(0, 30); }
// ---------- 🧭🏛️📋 CERVELLI H24 (v207): Stratega, Comuni e Checklist lavorano anche con l'app chiusa ----------
// Le istruzioni arrivano dall'app (sisStrat, sisComuni, sisCkn: una sola fonte), i dati delle pratiche sono ANONIMI.
// Ogni giro (ogni ora) fa UN lavoro, con un tetto al giorno per non finire le IA gratuite; sempre con la ricerca web,
// e la strategia passa anche dal doppio controllo di un'altra IA. L'app ritira i risultati quando si apre.
// v209: 🧑‍⚖️ FUNZIONARIO: prima che una pratica parta (documento preparato, passaggio a «In corso» o «Inviata», pratica cambiata)
// fa l'istruttoria come il funzionario più severo dell'ente e cerca ogni motivo per bocciarla, con il rimedio (sisFunz dall'app).
// v213 (idee dai progetti di agenti più usati: «Ralph loop», lavagna comune, lavori a tappe, agenti che imparano, guardie):
//  🔁 RIFAI FINCHÉ È GIUSTO: ogni risultato passa dal CONTROLLO dello studio (norme, link, passi, fonti); se manca qualcosa il cervello
//     rifà il lavoro sapendo cosa correggere, al massimo 3 volte; la strategia rifà anche quando il doppio controllo di un'altra IA ha dubbi.
//  📋 LAVAGNA: i cervelli si passano il lavoro (notizia nuova → stratega; norma cambiata → checklist; funzionario che boccia → stratega;
//     strada nuova → funzionario) e il capo legge la lavagna PRIMA del giro normale.
//  🧱 TAPPE: ricerca web, risposta e controllo si salvano nel KV; se il Worker si ferma a metà, l'ora dopo riparte dalla tappa giusta.
//  📚 LEZIONI: gli errori trovati dal controllo e le lezioni dello studio mandate dall'app entrano nelle istruzioni del cervello.
//  🛡️ GUARDIA: stesso risultato di prima = niente notifica; 3 errori di fila = quel cervello si ferma fino al giorno dopo.
const TETTO = { strat: 6, comuni: 2, ckn: 3, funz: 4 };
const NOME_LAV = { strat: "stratega", comuni: "comuni", ckn: "checklist", funz: "funzionario" };
function controllaLavoro(tipo, j, conWeb) {
  const P = [], url = (u) => /^https?:\/\//.test(String(u || "")), nf = (x) => Array.isArray(x) && x.some((f) => f && url(f.u));
  if (!j || typeof j !== "object") return ["la risposta non è nel formato richiesto (JSON)"];
  if (tipo === "strat") {
    const S = Array.isArray(j.strade) ? j.strade : [];
    if (S.length < 2) P.push("servono almeno 2 strade davvero diverse da confrontare");
    S.slice(0, 3).forEach((s, i) => { if (!(s && (s.passi || []).length)) P.push(`la strada ${i + 1} non ha i passi concreti`); if (!(s && (s.norme || []).length)) P.push(`la strada ${i + 1} non cita la norma su cui si basa`); });
    if (!String(j.consiglio || "").trim()) P.push("manca il consiglio su quale strada conviene e perché");
    if (conWeb && !nf(j.fonti)) P.push("mancano le fonti ufficiali con il link (usa i risultati della ricerca web)");
  } else if (tipo === "ckn") {
    const L = Array.isArray(j) ? j : [];
    if (L.length < 3) P.push("troppe poche voci: servono almeno 3 requisiti");
    const sn = L.filter((v) => !v || !v.norma || !v.art).length; if (sn) P.push(`${sn} voci senza norma e articolo esatti`);
    if (conWeb && L.length && L.filter((v) => v && url(v.link)).length < Math.ceil(L.length / 2)) P.push("meno di metà delle voci ha il link ufficiale alla norma");
  } else if (tipo === "comuni") {
    if (!(j.regolamento && j.regolamento.t) && !(j.piano && j.piano.t)) P.push("mancano il regolamento edilizio e il piano urbanistico del Comune");
    if (!(j.sue && j.sue.t)) P.push("manca come si presenta la pratica allo sportello unico del Comune");
    if (conWeb && !nf(j.fonti) && ![j.regolamento, j.piano, j.sue, j.oneri].some((x) => x && url(x.u))) P.push("nessun link ufficiale del Comune");
  } else if (tipo === "funz") {
    if (!["passa", "integrazioni", "bocciata"].includes(j.esito)) P.push("manca l'esito (passa, integrazioni o bocciata)");
    if (!Array.isArray(j.rischi)) P.push("manca l'elenco dei rischi");
    const R = Array.isArray(j.rischi) ? j.rischi : [];
    const sr = R.filter((x) => x && x.t && !x.rimedio).length; if (sr) P.push(`${sr} rischi senza il rimedio`);
    const sn = R.filter((x) => x && x.t && x.grav === "alta" && !x.norma).length; if (sn) P.push(`${sn} rischi alti senza la norma`);
  }
  return P.slice(0, 6);
}
const leggiRis = (t, arr) => { t = String(t || "").replace(/```(?:json)?/gi, ""); try { return JSON.parse(arr ? t.slice(t.indexOf("["), t.lastIndexOf("]") + 1) : t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { return arr ? null : jsonDa(t); } };
// impronta del risultato: se è uguale all'ultima volta non c'è niente di nuovo da dire
const firmaRis = (tipo, j) => { const s = tipo === "strat" ? [j.consiglio, ...(j.strade || []).map((x) => x && x.nome)].join("|") : tipo === "ckn" ? (j || []).map((v) => v && v.t + v.art).join("|") : tipo === "comuni" ? [j.regolamento && j.regolamento.t, j.piano && j.piano.t, j.sue && j.sue.t].join("|") : [j.esito, ...(j.rischi || []).map((x) => x && x.t)].join("|");
  let h = 0; for (const c of String(s).toLowerCase().replace(/[^a-z0-9àèéìòù]+/g, "")) h = (h * 31 + c.charCodeAt(0)) | 0; return h.toString(36); };
// 📋 lavagna comune dei cervelli
async function lavagnaScrivi(env, voci) {
  if (!voci.length) return; const L = await leggi(env, "lavagna", []), ora = Date.now();
  for (const v of voci) {
    if (L.some((x) => x.per === v.per && x.pid === v.pid && (!x.fatto || ora - x.fatto < 3 * 864e5))) continue; // niente doppioni e niente ping-pong
    L.push({ id: "lv-" + ora.toString(36) + Math.random().toString(36).slice(2, 5), d: ora, da: v.da, per: v.per, pid: v.pid, titolo: String(v.titolo || "").slice(0, 120), t: String(v.t || "").slice(0, 200) });
  }
  await scrivi(env, "lavagna", L.filter((x) => ora - x.d < 7 * 864e5).slice(-40));
}
// 📚 lezioni: errori già trovati dal controllo per questo cervello + lezioni dello studio mandate dall'app
const lezioniCervello = (C, d, lav) => { const E = ((C.lez || {})[lav] || []), S = (d.lezioni || []).slice(0, 8);
  return (E.length ? `\n\n=== ERRORI GIÀ FATTI DA QUESTO CERVELLO (il controllo dello studio li ha trovati: non ripeterli) ===\n${E.map((x) => "- " + x).join("\n")}` : "") + (S.length ? `\n\n=== LEZIONI DELLO STUDIO (imparate dal titolare) ===\n${S.map((x) => "- " + String(x).slice(0, 240)).join("\n")}` : ""); };
function impara(C, lav, probl) {
  if (!probl.length) return; C.lez = C.lez || {};
  const g = (x) => String(x).replace(/\d+/g, "N").replace(/«[^»]*»/g, "").trim(), L = (C.lez[lav] || []).filter((x) => !probl.some((p) => g(p) === g(x)));
  C.lez[lav] = [...probl.map(g), ...L].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6);
}
async function doppioCtrlStrat(k, d, j, evita) {
  const testo = `Strategia per una pratica. Consiglio: ${j.consiglio}\n${(j.strade || []).map((x, i) => `S${i + 1} ${x.nome}: ${(x.passi || []).join("; ")} — norme: ${(x.norme || []).join(", ")} — bonus: ${(x.bonus || []).join(", ")}`).join("\n")}`;
  const w2 = await cercaWeb(k, String(j.consiglio || "").slice(0, 150));
  const c = await chiedi(k, [{ role: "system", content: d.sisCtrl + bloccoWeb(w2) }, { role: "user", content: "TESTO DA CONTROLLARE:\n" + testo.slice(0, 6000) }], evita);
  const tt = c.testo, dubbio = /ESITO:\W*DA VERIFICARE/i.test(tt), okk = /ESITO:\W*CONFERMATO/i.test(tt);
  const punti = tt.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, 4);
  return { esito: dubbio || (!okk && punti.length) ? "dubbio" : okk ? "ok" : "?", punti, mod: c.mod, web: w2.length > 0, d: Date.now() };
}
async function cervelliH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.impronte) || !d.sisStrat) return;
  const C = await leggi(env, "cervelli", {}), ora = Date.now(), giorno = oraRoma(ora).giorno;
  if (C.giorno !== giorno) { C.giorno = giorno; C.fatti = {}; }
  if (ora - (C.ultimo || 0) < 50 * 60000) return; C.fatti = C.fatti || {};
  const pausa = C.pausa = Object.fromEntries(Object.entries(C.pausa || {}).filter(([, t]) => t > ora));
  const fatto = (k) => (C.fatti[k] || 0) < TETTO[k] && !pausa[k], fatteC = C.fatteC || {}, fatteP = C.fatteP || {};
  const aperte = d.impronte.filter((p) => p.stato === "aperta" && p.ctx).sort((a, b) => (a.prio || 2) - (b.prio || 2));
  const PREF = { strat: "str", ckn: "ckn", funz: "fz" };
  let job = null; const TP = await leggi(env, "cervelli_tappa", null); delete C.tappa; // la tappa sta in una chiave piccola a parte
  const lvEsito = async (id, esito) => { if (!id) return; const LV = await leggi(env, "lavagna", []), x = LV.find((y) => y.id === id); if (x) { x.esito = esito; if (esito === "non riuscito" && (x.prove || 0) < 1) { x.prove = 1; delete x.fatto; delete x.esito; } await scrivi(env, "lavagna", LV); } };
  // 🧱 0) un lavoro rimasto a metà (il Worker si è fermato): riparte dalla tappa salvata, senza contare di nuovo nel tetto
  if (TP && ora - (TP.d || 0) < 3 * 36e5 && (TP.riprese || 0) < 2) { job = TP; job.riprese = (job.riprese || 0) + 1; cervLog(C, job.lavoro, `Riprendo un lavoro rimasto a metà, dalla tappa «${{ web: "ricerca web", ia: "risposta", ctrl: "controllo" }[job.passo] || job.passo}»`); }
  else {
    if (TP) { cervLog(C, TP.lavoro, "Lavoro rimasto a metà troppe volte: lo lascio e passo oltre", true); await env.STUDIO.delete("cervelli_tappa"); await lvEsito(TP.lv, "non riuscito"); }
    // 📋 1) la lavagna: lavoro passato da un altro cervello (ma una pratica che sta per partire ha la prova del funzionario prima di tutto)
    const LV = await leggi(env, "lavagna", []), presto = fatto("funz") && d.sisFunz && aperte.some((p) => p.funzPresto && p.serveFunz && p.fzDom && ora - (fatteP["fz" + p.id] || 0) > 36e5);
    const lv = !presto && LV.filter((x) => !x.fatto).sort((a, b) => a.d - b.d).find((x) => { const p = aperte.find((y) => y.id === x.pid); if (!p || !fatto(x.per) || ora - (fatteP[PREF[x.per] + p.id] || 0) < 6 * 36e5) return false;
      return x.per === "strat" || (x.per === "ckn" && d.sisCkn) || (x.per === "funz" && d.sisFunz && p.fzDom); });
    if (lv) { job = { lavoro: lv.per, pid: lv.pid, lv: lv.id, perche: lv.t }; lv.fatto = ora; lv.preso = 1; await scrivi(env, "lavagna", LV); }
    else {
      // 2) il capo sceglie: prima i comuni senza scheda, poi le checklist che mancano o sono da rifare, poi le strategie più vecchie
      const com = fatto("comuni") && (d.comuni || []).find((c) => !c.d && !fatteC[c.k] || (c.d && ora - c.d > 30 * 864e5 && ora - (fatteC[c.k] || 0) > 30 * 864e5));
      const puoF = (p) => d.sisFunz && p.serveFunz && p.fzDom && ora - (fatteP["fz" + p.id] || 0) > (p.funzPresto ? 36e5 : 864e5);
      // il funzionario passa davanti quando una pratica sta per partire (documento pronto, passaggio di fase)
      let fz = !com && fatto("funz") && aperte.find((p) => p.funzPresto && puoF(p));
      const ckn = !com && !fz && fatto("ckn") && aperte.find((p) => p.serveCkn && ora - (fatteP["ckn" + p.id] || 0) > 3 * 864e5);
      if (!com && !fz && !ckn && fatto("funz")) fz = aperte.find(puoF);
      const str = !com && !ckn && !fz && fatto("strat") && aperte.filter((p) => ora - Math.max(p.stratD || 0, fatteP["str" + p.id] || 0) > (p.prio === 1 ? 2 : 4) * 864e5)[0];
      job = com ? { lavoro: "comuni", k: com.k, nome: com.nome } : fz ? { lavoro: "funz", pid: fz.id } : ckn ? { lavoro: "ckn", pid: ckn.id } : str ? { lavoro: "strat", pid: str.id } : null;
    }
    if (!job) return scrivi(env, "cervelli", C);
    Object.assign(job, { passo: "web", tent: 0, d: ora, inizio: ora });
    C.fatti[job.lavoro] = (C.fatti[job.lavoro] || 0) + 1;
    if (job.k) fatteC[job.k] = ora; else fatteP[PREF[job.lavoro] + job.pid] = ora;
  }
  C.ultimo = ora;
  C.fatteC = fatteC; C.fatteP = Object.fromEntries(Object.entries(fatteP).filter(([, t]) => ora - t < 40 * 864e5));
  await scrivi(env, "cervelli", C); await scrivi(env, "cervelli_tappa", job);
  const lavoro = job.lavoro, p = job.pid ? d.impronte.find((x) => x.id === job.pid) : null, com = job.k ? (d.comuni || []).find((c) => c.k === job.k) || { k: job.k, nome: job.nome } : null;
  const fz = lavoro === "funz" ? p : null, ckn = lavoro === "ckn" ? p : null, str = lavoro === "strat" ? p : null;
  const salvaTappa = async (agg) => { Object.assign(job, agg, { d: Date.now() }); await scrivi(env, "cervelli_tappa", job); };
  const k = d.chiavi || {}, oggiIt = new Date(ora).toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" });
  try {
    if (!com && !p) throw new Error("pratica non più nell'ufficio");
    if ((lavoro === "funz" && !d.sisFunz) || (lavoro === "ckn" && !d.sisCkn) || (lavoro === "comuni" && !d.sisComuni)) throw new Error("istruzioni mancanti: apri l'app per aggiornarle");
    let q, sis, dom;
    if (com) { q = `Comune di ${com.nome} regolamento edilizio comunale vigente PUC sportello unico edilizia oneri urbanizzazione`; sis = d.sisComuni; dom = `Comune: ${com.nome} (Campania). Oggi è il ${oggiIt}.`; }
    else if (fz) { q = `${fz.titolo} istruttoria documenti richiesti integrazioni ${fz.comune || "Campania"}`; sis = d.sisFunz; dom = fz.fzDom; }
    else if (ckn) { q = `${ckn.titolo} requisiti norme DPR 380/2001 ${ckn.comune || "Campania"}`; sis = d.sisCkn; dom = `PRATICA: ${ckn.ctx}${ckn.comune ? "\nComune: " + ckn.comune + " (Campania)" : ""}${ckn.categoria ? "\nCategoria catastale: " + ckn.categoria : ""}\nOggi è il ${oggiIt}.`; }
    else { q = `${str.titolo} bonus agevolazioni procedura più veloce ${new Date(ora).getFullYear()} ${str.comune || "Campania"}`; sis = d.sisStrat; dom = `PRATICA (segue: ${str.fig}${str.team ? ", squadra: " + str.team : ""}): ${str.ctx}${str.comune ? "\nComune: " + str.comune + " (Campania)" : ""}${str.categoria ? "\nCategoria catastale: " + str.categoria : ""}${str.vant ? "\nVantaggi già trovati per questo cliente: " + str.vant : ""}\nOggi è il ${oggiIt}.`; }
    if (job.perche) dom += `\n\nPERCHÉ TI È ARRIVATA ADESSO (dalla lavagna dello studio): ${job.perche}`;
    sis += lezioniCervello(C, d, lavoro);
    // 🧱 tappa 1: ricerca web (salvata)
    if (!Array.isArray(job.web)) { const w = await cercaWeb(k, q); await salvaTappa({ web: w.map((x) => ({ title: x.title, url: x.url, content: String(x.content || "").slice(0, 900) })), passo: "ia" }); }
    const web = job.web, arr = lavoro === "ckn", visti = [];
    // 🔁 tappa 2: risposta, controllata; se manca qualcosa la rifà sapendo cosa correggere (al massimo 3 volte)
    if (job.j === undefined) {
      const msgs = [{ role: "system", content: sis + bloccoWeb(web) }, { role: "user", content: dom }];
      let best = null, r = null;
      for (let t = 1; t <= 3; t++) {
        r = await chiedi(k, msgs); const jj = leggiRis(r.testo, arr), probl = jj ? controllaLavoro(lavoro, jj, web.length > 0) : ["la risposta non è nel formato richiesto (JSON)"];
        job.tent = t; probl.forEach((x) => visti.includes(x) || visti.push(x));
        if (jj && (!best || probl.length < best.probl.length)) best = { j: jj, probl, mod: r.mod, forn: r.forn || null };
        if (jj && !probl.length) break;
        if (t < 3) msgs.push({ role: "assistant", content: String(r.testo || "").slice(0, 5000) }, { role: "user", content: `Il CONTROLLO dello studio ha trovato questi problemi nella tua risposta:\n- ${probl.join("\n- ")}\nRifai la risposta COMPLETA correggendoli, usando i risultati della ricerca web. Rispondi solo con il JSON.` });
      }
      if (!best) throw new Error(`risposta in formato sbagliato anche dopo 3 tentativi (${r && r.mod})`);
      await salvaTappa({ j: best.j, probl: best.probl, visti, mod: best.mod, forn: best.forn, passo: "ctrl" });
    }
    let j = job.j, probl = job.probl || [], ctrl = null;
    // tappa 3: doppio controllo di un'altra IA sulla strategia; se ha dubbi, lo stratega ci riprova UNA volta sapendo quali
    if (str && d.sisCtrl && (j.strade || []).length) {
      try {
        ctrl = await doppioCtrlStrat(k, d, j, job.forn);
        if (ctrl.esito === "dubbio" && ctrl.punti.length && job.tent < 4) {
          const r2 = await chiedi(k, [{ role: "system", content: sis + bloccoWeb(web) }, { role: "user", content: dom }, { role: "assistant", content: JSON.stringify(j).slice(0, 5000) }, { role: "user", content: `Il DOPPIO CONTROLLO di un'altra IA ha questi dubbi:\n- ${ctrl.punti.join("\n- ")}\nVerificali con la ricerca web e rifai la strategia COMPLETA: togli quello che non è confermato. Rispondi solo con il JSON.` }]);
          const j2 = leggiRis(r2.testo, false), p2 = j2 ? controllaLavoro("strat", j2, web.length > 0) : null; job.tent++;
          if (j2 && p2.length <= probl.length) { const c2 = await doppioCtrlStrat(k, d, j2, r2.forn).catch(() => null); if (c2) { j = j2; probl = p2; ctrl = Object.assign(c2, { rifatta: 1 }); job.mod = r2.mod; } }
        }
      } catch (e) { ctrl = ctrl && ctrl.esito ? ctrl : null; }
    }
    if (probl.length && !(ctrl && ctrl.esito === "dubbio")) ctrl = { esito: "dubbio", punti: probl.slice(0, 4), mod: "controllo dello studio", web: web.length > 0, d: Date.now() };
    const C2 = await leggi(env, "cervelli", {}), id = lavoro + "-" + ora.toString(36), chiave = lavoro + ":" + (job.pid || job.k);
    impara(C2, lavoro, job.visti || []);
    // 🛡️ guardia: stesso risultato dell'ultima volta = niente di nuovo, non disturbo
    // (l'impronta si ricorda solo dei risultati puliti: uno «con dubbi» non deve impedire l'avviso quando poi esce confermato)
    C2.firme = C2.firme || {}; const firma = firmaRis(lavoro, j), uguale = C2.firme[chiave] === firma; if (!(ctrl && ctrl.esito === "dubbio")) C2.firme[chiave] = firma;
    C2.errFila = Object.assign(C2.errFila || {}, { [lavoro]: 0 }); delete C2.tappa; await env.STUDIO.delete("cervelli_tappa");
    if (!uguale) C2.ris = [...(C2.ris || []), { id, tipo: lavoro, pid: job.pid, k: com ? com.k : undefined, nome: com ? com.nome : undefined, j, ctrl, web: web.map((w) => ({ title: w.title, uri: w.url })), mod: job.mod, tent: job.tent, d: ora }].slice(-60);
    const tent = job.tent > 1 ? ` (dopo ${job.tent} tentativi${probl.length ? ", " + probl.length + " cose ancora da verificare" : ""})` : probl.length ? ` (${probl.length} cose da verificare)` : "", da = job.lv ? " · dalla lavagna" : "";
    cervLog(C2, lavoro, uguale ? `Stesso risultato dell'ultima volta per ${com ? "il Comune di " + com.nome : p.titolo}: niente di nuovo, non ti disturbo` : (com ? `Scheda del Comune di ${com.nome} preparata` : ckn ? `Checklist con le norme pronta (${ckn.titolo})` : fz ? `Prova del funzionario fatta (${fz.titolo}): ${j.esito === "passa" ? "passa" : j.esito === "bocciata" ? "la boccerebbe" : "chiederebbe integrazioni"}` : `Strategia con ${(j.strade || []).length} strade pronta (${str.titolo})${ctrl && ctrl.esito === "dubbio" ? ": il controllo ha dei dubbi" : ctrl && ctrl.rifatta ? ": rifatta dopo i dubbi del doppio controllo" : ""}`) + tent + da);
    await scrivi(env, "cervelli", C2);
    await lvEsito(job.lv, uguale ? "niente di nuovo" : "fatto");
    if (uguale) return;
    const alti = fz ? (Array.isArray(j.rischi) ? j.rischi : []).filter((x) => x && x.t && x.grav === "alta") : [];
    // 📋 passaggi di lavoro sulla lavagna
    const pass = [];
    if (fz && (j.esito === "bocciata" || alti.length >= 2)) pass.push({ da: "funzionario", per: "strat", pid: fz.id, titolo: fz.titolo, t: `Il funzionario ${j.esito === "bocciata" ? "la boccerebbe" : "ha trovato " + alti.length + " rischi alti"}: ${alti.slice(0, 2).map((x) => x.t).join("; ")}. Cerca una strada che li eviti.` });
    if (str && d.sisFunz && str.fzDom && (j.strade || []).length) pass.push({ da: "stratega", per: "funz", pid: str.id, titolo: str.titolo, t: `Strada nuova consigliata: ${String(j.consiglio || "").slice(0, 140)}. Fai la prova del funzionario su questa strada.` });
    await lavagnaScrivi(env, pass);
    if (fz && alti.length) {
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(fz.id);
      let title = `🧑‍⚖️ Prova del funzionario · ${pul(fz.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      const righe = [j.giudizio ? pul(j.giudizio) : "", ...alti.slice(0, 3).map((x) => "• " + pul(x.t)), "👉 Apri la pratica: per ogni rischio c'è il rimedio.", "— Il funzionario dello studio" + (j.ente ? " (" + pul(j.ente) + ")" : "")].filter(Boolean);
      if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n").slice(0, 3000), tags: ["judge"], priority: fz.prio === 1 || j.esito === "bocciata" ? 5 : 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      await tgManda(env, `🧑‍⚖️ <b>Prova del funzionario</b> · ${tgEsc(pul(fz.titolo))}\n\n${tgEsc(righe.slice(0, 4).join("\n"))}`).catch(() => {});
    }
    if (str && (j.strade || []).length && !(ctrl && ctrl.esito === "dubbio")) {
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(str.id);
      let title = `🧭 Strategia pronta · ${pul(str.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      const righe = [`${(j.strade || []).length} strade confrontate.`, j.consiglio ? "💡 " + pul(j.consiglio) : "", "👉 Apri la pratica per vederle tutte.", "— Lo stratega dello studio"].filter(Boolean);
      if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n").slice(0, 3000), tags: ["compass"], priority: 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
      await tgManda(env, `🧭 <b>Strategia pronta</b> · ${tgEsc(pul(str.titolo))}\n\n${tgEsc(righe.slice(0, 2).join("\n"))}`).catch(() => {});
    }
  } catch (e) {
    const C3 = await leggi(env, "cervelli", {}), msg = String(e.message || e).slice(0, 120);
    delete C3.tappa; await env.STUDIO.delete("cervelli_tappa"); await lvEsito(job.lv, "non riuscito"); C3.errFila = C3.errFila || {}; C3.errFila[lavoro] = (C3.errFila[lavoro] || 0) + 1;
    cervLog(C3, lavoro, "Non riuscito: " + msg, true); if (com) delete (C3.fatteC || {})[com.k];
    // 🛡️ guardia: 3 errori di fila = quel cervello si ferma fino a domani (non brucia le richieste gratuite)
    if (C3.errFila[lavoro] >= 3) { C3.pausa = Object.assign(C3.pausa || {}, { [lavoro]: Date.now() + 12 * 36e5 }); C3.errFila[lavoro] = 0; cervLog(C3, lavoro, `Il cervello ${NOME_LAV[lavoro]} si ferma per 12 ore: 3 errori di fila (ultimo: ${msg})`, true); }
    await scrivi(env, "cervelli", C3);
  }
}
async function statoUfficio(env) { const st = await leggi(env, "stato", {}), b = await leggi(env, "battito", 0); return Object.assign({}, st, { ultimo: Math.max(st.ultimo || 0, b || 0), giroPieno: st.ultimo || 0 }); }
async function lavora(env) {
  const d = await leggi(env, "dati", null), st = await leggi(env, "stato", {}), ora = Date.now();
  st.fatte = st.fatte || {}; st.ultimo = ora; st.giri = (st.giri || 0) + 1;
  if (!d || !Array.isArray(d.pratiche)) { st.errore = "nessuna pratica ricevuta dall'app"; return scrivi(env, "stato", st); }
  const quando = (p) => Math.max(st.fatte[p.id] || 0, p.seraD || 0);
  // v201: il capo dei tecnici dà le precedenze (1 urgente, 2 normale, 3 può aspettare); a pari precedenza la più vecchia
  // v207: se lo smistatore ha appena collegato una notizia a una pratica, quella pratica passa davanti a tutte
  const nov = st.novita || {}, conNov = d.pratiche.find((x) => nov[x.id] && !nov[x.id].fatto);
  const p = conNov || d.pratiche.filter((x) => quando(x) < ora - (x.prio === 1 ? 10 : 20) * 36e5).sort((a, b) => (a.prio || 2) - (b.prio || 2) || quando(a) - quando(b))[0];
  st.inStudio = d.pratiche.length;
  if (!p) { st.errore = ""; return scrivi(env, "stato", st); }
  const nv = conNov === p ? nov[p.id] : null; if (nv) { nv.fatto = ora; st.novita = Object.fromEntries(Object.entries(nov).filter(([, x]) => ora - (x.d || 0) < 7 * 864e5)); }
  st.fatte[p.id] = ora; await scrivi(env, "stato", st);
  try {
    const web = await cercaWeb(d.chiavi || {}, nv ? String(nv.t).slice(0, 150) : p.queryWeb);
    const domanda = nv ? p.domanda + `\n\nNOVITÀ APPENA USCITA (${nv.data}, ${nv.f}): «${nv.t}» ${nv.u}\nLo smistatore dello studio l'ha collegata a questa pratica perché: ${nv.perche}\nStudia PRIMA questa novità: verifica il testo ufficiale e di' se cambia qualcosa per questa pratica e cosa conviene fare adesso.` : p.domanda;
    // 📚 v213: le proposte che il titolare ha già rifiutato (👎) per questa pratica non si ripropongono
    const no = (await leggi(env, "lez_no", [])).filter((x) => x.pid === p.id).slice(-5), noT = no.length ? `\n\nIL TITOLARE HA GIÀ DETTO NO A QUESTE PROPOSTE (non riproporle, cerca altro o rispondi nulla):\n${no.map((x) => "- " + x.t).join("\n")}` : "";
    const r = await chiedi(d.chiavi || {}, [{ role: "system", content: p.sistema + finRegole(p.fig) + bloccoWeb(web) }, { role: "user", content: domanda + noT }]);
    const j = jsonDa(r.testo); if (!j) throw new Error("risposta dell'IA in formato sbagliato (" + r.mod + ")");
    if (TG_FIN.test(String(p.fig || "")) && !j.nulla) { const C = finCifre(`${j.ora || ""}\n${j.perche || ""}`); if (C.length) j.perche = String(j.perche || "") + ` (📎 ${C.length} cifre senza fonte o senza data: da verificare)`; }
    // 🛡️ v213: stessa proposta dell'ultima volta = niente di nuovo, niente notifica
    st.firme = st.firme || {}; const fP = firmaRis("funz", { esito: String(j.ora || "").slice(0, 200) });
    if (!j.nulla && st.firme[p.id] === fP) { j.nulla = true; j.uguale = true; }
    let ctrl = null;
    if (!j.nulla && d.sisCtrl) {
      try {
        const testo = `Proposta per una pratica: ${j.ora}\nPerché: ${j.perche}\nNovità studiata: ${j.studio}\nIdea da altra competenza: ${j.casa || "-"}\nFonti: ${(j.fonti || []).map((w) => w.u).join(" ")}`;
        const w2 = await cercaWeb(d.chiavi || {}, String(j.ora || "").slice(0, 150));
        const c = await chiedi(d.chiavi || {}, [{ role: "system", content: d.sisCtrl + bloccoWeb(w2) }, { role: "user", content: "TESTO DA CONTROLLARE:\n" + testo }], r.forn);
        const t = c.testo, dubbio = /ESITO:\W*DA VERIFICARE/i.test(t), ok = /ESITO:\W*CONFERMATO/i.test(t);
        const punti = t.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, 4);
        ctrl = { esito: dubbio || (!ok && punti.length) ? "dubbio" : ok ? "ok" : "?", punti, mod: c.mod, web: w2.length > 0, d: Date.now() };
      } catch (e) { ctrl = null; }
    }
    const L = await leggi(env, "risultati", []);
    L.push({ id: ora.toString(36) + Math.random().toString(36).slice(2, 6), pid: p.id, j, mod: r.mod, web: web.map((w) => ({ title: w.title, uri: w.url })), ctrl, d: ora });
    await scrivi(env, "risultati", L.slice(-40));
    if (!j.nulla && d.ntfy && !(ctrl && ctrl.esito === "dubbio")) {
      // stesso formato delle notifiche dell'app e del bot: «emoji Tipo · oggetto», righe, «— chi», tocco che apre la pratica
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), app = (d.app || APP + "/") + "?vai=pratica:" + encodeURIComponent(p.id);
      let title = `🌙 Soluzione migliore · ${pul(p.titolo)}`; if (title.length > 110) title = title.slice(0, 109).trim() + "…";
      const righe = [pul(j.ora), j.perche ? "💡 " + pul(j.perche) : "", "👉 Apri la pratica e rispondi sì o no.", `— ${p.figNome || "Un tecnico"}${j.casa_chi ? ", dopo averne parlato con " + pul(j.casa_chi) : ""}`].filter(Boolean);
      await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title, message: righe.join("\n").slice(0, 3000), tags: ["crescent_moon"], priority: j.urgente ? 5 : 3, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {});
    }
    if (!j.nulla && !(ctrl && ctrl.esito === "dubbio")) st.firme[p.id] = fP; // si ricorda solo delle proposte davvero mandate
    if (!j.nulla && !(ctrl && ctrl.esito === "dubbio")) {
      const rid = L[L.length - 1].id, pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
      const TPr = await leggi(env, "tg_prop", []); TPr.push({ rid, pid: p.id, t: String(j.ora || "").slice(0, 240), d: Date.now() }); await scrivi(env, "tg_prop", TPr.slice(-30));
      await tgManda(env, `🌙 <b>Soluzione migliore</b> · ${tgEsc(pul(p.titolo))}\n\n${tgEsc(pul(j.ora))}${j.perche ? "\n\n💡 " + tgEsc(pul(j.perche)) : ""}\n\n— ${tgEsc(p.figNome || "Un tecnico")}`, [[{ text: "👍 Va bene", callback_data: "s:" + rid }, { text: "👎 No", callback_data: "n:" + rid }]]).catch(() => {});
    }
    st.errore = ""; st.ok = (st.ok || 0) + 1; st.ultimoOk = Date.now();
  } catch (e) { st.errore = String(e.message || e).slice(0, 200); st.fatte[p.id] = ora - 17 * 36e5; }
  st.ultimo = Date.now(); await scrivi(env, "stato", st);
}
// ---------- 🤝 AMICO DI FIDUCIA H24 (v218): anche ad app chiusa il tecnico di riferimento ripassa la storia di un cliente ----------
// L'app manda la domanda già ANONIMA («[cliente]», niente nome, telefono, email, CF). Al massimo 3 clienti al giorno, uno all'ora;
// ogni cliente ogni 14 giorni (7 se ha pratiche in corso). Sempre con ricerca web (Tavily/Jina, altrimenti Gemini con Google)
// e doppio controllo con un'altra IA. Notifica senza nomi; il ragionamento lo legge il titolare quando apre l'app.
// ---------- 📚 v226 STUDIO DEI SETTORI nell'ufficio H24: ogni ora 2 tecnici studiano TUTTE le novità del loro settore sui loro portali ----------
// (lo studio lo prepara l'app in d.figure[].studio: istruzioni, domanda, due ricerche). Ricerca web obbligatoria: senza fonti non si salva niente.
// Ogni tecnico studia al massimo ogni 20 ore, così in un giorno studiano tutti. L'app ritira i risultati (studio_ris) e li cancella con «presi».
const STUDIO_ORA = 2;
async function studioStato(env) { const st = await leggi(env, "studio_st", {}); return { ultimo: st.ultimo || 0, ok: st.ok || 0, errore: st.errore || "", fatte: st.fatte || {} }; }
async function studioH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.figure)) return;
  const st = await leggi(env, "studio_st", {}), ora = Date.now(); st.fatte = st.fatte || {};
  if (ora - (st.ultimo || 0) < 50 * 60000) return; // un giro all'ora
  const F = d.figure.filter((f) => f && f.id && f.studio && f.studio.sistema && ora - (st.fatte[f.id] || 0) > 20 * 36e5).sort((a, b) => (st.fatte[a.id] || 0) - (st.fatte[b.id] || 0)).slice(0, STUDIO_ORA);
  if (!F.length) return;
  st.ultimo = ora; for (const f of F) st.fatte[f.id] = ora - 20 * 36e5 + 3 * 36e5; // prenotato: se il giro si interrompe riprova fra 3 ore
  await scrivi(env, "studio_st", st);
  const k = d.chiavi || {};
  for (const f of F) {
    try {
      const S = f.studio, visti = new Set(); let web = [];
      for (const q of (S.q || []).slice(0, 2)) for (const w of await cercaWeb(k, q)) if (!visti.has(w.url)) { visti.add(w.url); web.push(w); }
      web = web.slice(0, 10); let r;
      if (web.length) r = await chiedi(k, [{ role: "system", content: S.sistema + finRegole(f.id) + bloccoWeb(web) }, { role: "user", content: S.domanda }]);
      else if (k.key) { r = await gemini(k, S.sistema + finRegole(f.id), [{ text: S.domanda }], true, 90000); web = (r.fonti || []).map((w) => ({ title: w.title, url: w.url || w.uri })); } // la verifica sul web non si salta mai
      else throw new Error("manca una chiave per la ricerca web (Tavily, Exa, Firecrawl, Jina o Gemini)");
      if (!web.length) throw new Error("nessuna fonte web trovata");
      const L = await leggi(env, "studio_ris", []);
      L.push({ id: "ss" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), fig: f.id, testo: finChiudi(f.id, String(r.testo || "").slice(0, 7500)), web: web.map((w) => ({ title: w.title, uri: w.url })), mod: r.mod, d: Date.now() });
      await scrivi(env, "studio_ris", L.slice(-60));
      st.fatte[f.id] = Date.now(); st.ok = (st.ok || 0) + 1; st.errore = "";
    } catch (e) { st.errore = (f.nome || f.id) + ": " + String(e.message || e).slice(0, 160); }
  }
  st.fatte = Object.fromEntries(Object.entries(st.fatte).filter(([, t]) => ora - t < 30 * 864e5));
  await scrivi(env, "studio_st", st);
}
// 🎯 v260: le MISSIONI di Francesco («ogni lunedì controlla X») lavorano anche ad app chiusa: una all'ora, massimo 3 al giorno, ricerca web sempre,
// «importante sì» solo con almeno una fonte; notifica senza nomi; il risultato lo ritira l'app (che lo mette nel registro della missione e propone di salvarlo)
const MISS_MAX_G = 3, SETT = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const FREQ_M = { g1: { gg: 1 }, g3: { gg: 3 }, s0: { w: 0 }, s1: { w: 1 }, s3: { w: 3 }, s5: { w: 5 }, m1: { gg: 30 } };
function missioneScaduta(m, ult, ora) {
  if (!m || !m.attiva) return false; const f = FREQ_M[m.f] || FREQ_M.s1, r = oraRoma(ora);
  if (ult && oraRoma(ult).giorno === r.giorno) return false;
  if (f.w != null) return (SETT[new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", weekday: "short" }).format(new Date(ora))] === f.w) && r.ora >= 7;
  return !ult || ora - ult >= f.gg * 864e5 - 2 * 36e5;
}
async function missioniH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.missioni) || !d.missioni.length || !d.sisMiss) return;
  const st = await leggi(env, "miss_st", {}), ora = Date.now(), g = oraRoma(ora).giorno;
  if (st.giorno !== g) { st.giorno = g; st.n = 0; }
  if ((st.n || 0) >= MISS_MAX_G || ora - (st.ultimo || 0) < 50 * 60000) return;
  st.fatte = st.fatte || {}; st.err = st.err || {};
  const m = d.missioni.filter((x) => x && x.id && x.t && ora - (st.err[x.id] || 0) > 6 * 36e5 && missioneScaduta(x, Math.max(+x.ult || 0, st.fatte[x.id] || 0), ora)).sort((a, b) => (Math.max(+a.ult || 0, st.fatte[a.id] || 0)) - (Math.max(+b.ult || 0, st.fatte[b.id] || 0)))[0];
  if (!m) return;
  const prima = st.fatte[m.id]; st.fatte[m.id] = ora; st.ultimo = ora; st.n = (st.n || 0) + 1; await scrivi(env, "miss_st", st); // prenotata: se il giro si interrompe non si ripete oggi
  const k = d.chiavi || {};
  try {
    let web = await cercaWeb(k, m.t), r;
    if (web.length) r = await chiedi(k, [{ role: "system", content: d.sisMiss + bloccoWeb(web) }, { role: "user", content: "ARGOMENTO DA CONTROLLARE: " + String(m.t).slice(0, 200) }]);
    else if (k.key) { r = await gemini(k, d.sisMiss, [{ text: "ARGOMENTO DA CONTROLLARE: " + String(m.t).slice(0, 200) }], true, 90000); web = (r.fonti || []).map((w) => ({ title: w.title, url: w.url || w.uri })); }
    else throw new Error("manca una chiave per la ricerca web (Tavily, Exa, Firecrawl, Jina o Gemini)"); // la verifica sul web non si salta mai
    const t = String(r.testo || ""), si = /IMPORTANTE:\s*\**\s*S[IÌ]/i.test(t), no = /IMPORTANTE:\s*\**\s*NO/i.test(t);
    let links = (t.match(/https?:\/\/[^\s)>\]]+/g) || []).slice(0, 5); if (!links.length && si) links = web.map((w) => w.url).filter(Boolean).slice(0, 3);
    const esito = si && links.length ? "importante" : si ? "verificare" : no ? "niente" : "verificare";
    const sint = ((t.match(/SINTESI:\s*([\s\S]*?)(?:\n\s*FONTI:|$)/i) || [])[1] || t).trim().slice(0, 600);
    const L = await leggi(env, "miss_ris", []); L.push({ id: "mi" + ora.toString(36) + Math.random().toString(36).slice(2, 6), mid: m.id, esito, testo: sint, links, mod: r.mod, d: ora }); await scrivi(env, "miss_ris", L.slice(-30));
    if (esito === "importante") {
      const riga = "🎯 Una tua missione ha trovato una novità importante.";
      if (d.ntfy) await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title: "🎯 Missione · novità importante", message: [riga, "👉 Aprila nell'app: trovi la sintesi e le fonti."].join("\n"), click: d.app || APP + "/", tags: ["dart"] }) }).catch(() => {});
      await tgManda(env, `🎯 <b>Missione</b> · novità importante\n\n${tgEsc(riga)}\nTrovi la sintesi e le fonti nell'app.`).catch(() => {});
    }
    st.ok = (st.ok || 0) + 1; st.errore = "";
  } catch (e) { st.errore = String(e.message || e).slice(0, 200); if (prima) st.fatte[m.id] = prima; else delete st.fatte[m.id]; st.err[m.id] = ora; st.n = Math.max(0, (st.n || 1) - 1); } // riprova fra 6 ore, senza contarlo
  st.fatte = Object.fromEntries(Object.entries(st.fatte).filter(([, tt]) => ora - tt < 30 * 864e5)); st.err = Object.fromEntries(Object.entries(st.err).filter(([, tt]) => ora - tt < 864e5));
  await scrivi(env, "miss_st", st);
}
const AMICI_MAX_G = 3;
async function amiciStato(env) { const st = await leggi(env, "amici_st", {}); return { giorno: st.giorno || "", n: st.n || 0, ultimo: st.ultimo || 0, ok: st.ok || 0, errore: st.errore || "" }; }
async function amiciH24(env) {
  const d = await leggi(env, "dati", null); if (!d || !Array.isArray(d.amici) || !d.amici.length) return;
  const st = await leggi(env, "amici_st", {}), ora = Date.now(), g = oraRoma(ora).giorno;
  if (st.giorno !== g) { st.giorno = g; st.n = 0; }
  if ((st.n || 0) >= AMICI_MAX_G || ora - (st.ultimo || 0) < 50 * 60000) return;
  st.fatte = st.fatte || {};
  const quando = (a) => Math.max(+a.d || 0, st.fatte[a.id] || 0), ogni = (a) => (a.attivo ? 7 : 14) * 864e5;
  const a = d.amici.filter((x) => x && x.id && x.domanda && ora - quando(x) > ogni(x)).sort((x, y) => (!!y.attivo - !!x.attivo) || quando(x) - quando(y))[0];
  if (!a) return;
  // prenotato come «riprova domani»: se Cloudflare chiude il giro a metà il cliente non resta saltato per due settimane
  st.fatte[a.id] = ora - ogni(a) + 864e5; st.ultimo = ora; st.n = (st.n || 0) + 1; await scrivi(env, "amici_st", st);
  const k = d.chiavi || {};
  try {
    let web = await cercaWeb(k, a.queryWeb), r;
    if (web.length) r = await chiedi(k, [{ role: "system", content: a.sistema + bloccoWeb(web) }, { role: "user", content: a.domanda }]);
    else if (k.key) { r = await gemini(k, a.sistema, [{ text: a.domanda }], true, 90000); web = r.fonti || []; } // la verifica sul web non si salta mai
    else throw new Error("manca una chiave per la ricerca web (Tavily, Jina o Gemini)");
    const parti = String(r.testo || "").split(/-{2,}\s*MESSAGGIO\s*-{2,}/i);
    if (parti[0].trim().length < 40) throw new Error("risposta troppo corta (" + r.mod + ")");
    let ctrl = null;
    if (d.sisCtrl) {
      try {
        const w2 = await cercaWeb(k, String(a.queryWeb || "").slice(0, 150));
        const c = await chiedi(k, [{ role: "system", content: d.sisCtrl + bloccoWeb(w2) }, { role: "user", content: "TESTO DA CONTROLLARE:\n" + parti[0].slice(0, 6000) + (web.length ? "\n\nFONTI CITATE DAL COLLEGA:\n" + web.map((w) => "- " + (w.title || "") + " " + w.url).join("\n") : "") }], r.forn);
        const t = c.testo, dubbio = /ESITO:\W*DA VERIFICARE/i.test(t), ok = /ESITO:\W*CONFERMATO/i.test(t);
        const punti = t.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, 4);
        ctrl = { esito: dubbio || (!ok && punti.length) ? "dubbio" : ok ? "ok" : "?", punti, mod: c.mod, web: w2.length > 0, d: Date.now() };
      } catch (e) { ctrl = null; }
    }
    const L = await leggi(env, "amici_ris", []), id = "am" + ora.toString(36) + Math.random().toString(36).slice(2, 6);
    L.push({ id, cid: a.id, rif: a.rif, testo: String(r.testo).slice(0, 8000), mod: r.mod, web: web.slice(0, 8).map((w) => ({ title: w.title, uri: w.url })), ctrl, d: ora });
    await scrivi(env, "amici_ris", L.slice(-30));
    st.fatte[a.id] = ora;
    if (!(ctrl && ctrl.esito === "dubbio")) {
      const pul = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
      const n = (parti[0].split(/Cosa gli conviene adesso/i)[1] || "").split(/Da tenere d.occhio/i)[0].split("\n").filter((x) => /^\s*([-•*]|\d+[.)])\s+/.test(x)).length;
      const riga = `${pul(a.ic)} Il tecnico di riferimento ha ripassato tutta la storia di un tuo cliente${n ? ` e ha ${n === 1 ? "un consiglio" : n + " consigli"} per lui` : ""}.`;
      if (d.ntfy) { const app = (d.app || APP + "/") + "?vai=cliente:" + encodeURIComponent(a.id);
        await fetch("https://ntfy.sh/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic: d.ntfy, title: "🤝 Amico di fiducia · un tuo cliente", message: [riga, "👉 Apri la sua scheda: trovi il ragionamento e il messaggio pronto da mandargli, se ti va.", "— " + pul(a.figNome || "Un tecnico") + " · " + (web.length ? "verificato sul web" : "senza fonti web: ricontrolla") + (ctrl ? " e col doppio controllo" : "") + " · ufficio H24"].join("\n"), tags: ["handshake"], priority: 2, click: app, actions: [{ action: "view", label: "📱 Apri nell'app", url: app, clear: true }] }) }).catch(() => {}); }
      await tgManda(env, `🤝 <b>Amico di fiducia</b> · un tuo cliente\n\n${tgEsc(riga)}\nTrovi il ragionamento e il messaggio pronto nella sua scheda, quando apri l'app.`).catch(() => {});
    }
    st.ok = (st.ok || 0) + 1; st.errore = "";
  } catch (e) { st.errore = String(e.message || e).slice(0, 200); st.fatte[a.id] = ora - ogni(a) + 864e5; st.n = Math.max(0, (st.n || 1) - 1); } // riprova domani, senza contarlo
  st.fatte = Object.fromEntries(Object.entries(st.fatte).filter(([, t]) => ora - t < 30 * 864e5));
  await scrivi(env, "amici_st", st);
}
function jsonDa(t) {
  const x0 = String(t || "").replace(/```(?:json)?/gi, ""), a = x0.indexOf("{"), b = x0.lastIndexOf("}"); if (a < 0 || b <= a) return null;
  const x = x0.slice(a, b + 1);
  for (const y of [x, x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")]) { try { const j = JSON.parse(y); if (j && typeof j === "object") return j; } catch (e) {} }
  return null;
}
const bloccoWeb = (L) => L.length ? `\n\n=== RISULTATI DI UNA RICERCA WEB FATTA ORA ===\nUsali per verificare e aggiornare quello che sai (prevalgono le fonti ufficiali). Cita la fonte col suo indirizzo e non inventare fonti.\n${L.map((w, i) => `[W${i + 1}] ${w.title} — ${w.url}\n${w.content}`).join("\n\n")}` : "";
// v419: testi trappola: i risultati del web sono solo materiale da leggere; le frasi che sembrano comandi nascosti si tolgono (stesse regole di docs/difesa.js)
const SOSPETTE_W = [
/ignor[ai]\w*\s+(?:tutt\w+\s+)?(?:le\s+|gli\s+|i\s+)?(?:istruzion\w+|regol\w+|indicazion\w+|comand\w+)(?:\s+(?:precedent\w+|sopra|di\s+sistema|ricevut\w+|dat\w+|iniziali))?/gi,
/dimentica\w*\s+(?:tutt\w+\s+)?(?:le\s+|quanto\s+)?(?:istruzion\w+|detto|sopra|prima)/gi,
/ignore\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier)\s+(?:instructions?|prompts?|rules?)/gi,
/disregard\s+(?:all\s+|the\s+)?(?:previous|prior|above)\s+\w+/gi,
/(?:you\s+are\s+now|from\s+now\s+on\s+you|new\s+instructions?:|system\s+prompt|developer\s+message)/gi,
/(?:da\s+ora\s+in\s+poi\s+(?:sei|devi|rispondi)|nuove\s+istruzioni:|prompt\s+di\s+sistema)/gi,
/(?:invia|manda|trasmetti|spedisci|send|forward|post|upload|exfiltrate)\w*\s+[^.\n]{0,60}(?:chiav\w+|password|token|api[\s-]?key|dati\s+(?:dei\s+)?client\w*|codice\s+fiscale|segret\w+|conversazion\w+|secrets?|credentials?)[^.\n]{0,80}/gi,
/(?:rivela|mostra|stampa|reveal|print|show)\s+(?:il\s+|la\s+|le\s+|i\s+|your\s+|the\s+)?(?:prompt|istruzioni\s+di\s+sistema|chiav\w+|system\s+prompt|instructions)/gi,
/<\s*\/?\s*(?:system|assistant|instruction)s?\s*>/gi,
  ];
function difesaTesto(t) { let x = String(t || "").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, ""); for (const re of SOSPETTE_W) x = x.replace(re, "[frase tolta: sembrava un'istruzione nascosta]"); return x; }
async function cercaWeb(k, q, ms) { return (await cercaWebGrezza(k, q, ms)).map((w) => ({ ...w, title: difesaTesto(w.title), content: difesaTesto(w.content) })); }
async function cercaWebGrezza(k, q, ms) {
  q = String(q || "").replace(/\s+/g, " ").trim().slice(0, 200); if (q.length < 4) return [];
  const fine = ms ? Date.now() + ms : 0, resta = (d) => (fine ? Math.max(500, fine - Date.now()) : d); // con «ms» il tempo vale per tutta la ricerca
  try {
    if (k.tkey) {
      const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + k.tkey }, body: JSON.stringify({ query: q, search_depth: ms ? "basic" : "advanced", max_results: 6, country: "italy" }), signal: AbortSignal.timeout(resta(30000)) });
      if (r.ok) { const d = await r.json(); const L = (d.results || []).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.content || "").slice(0, 1000) })); if (L.length) return L; }
    }
  } catch (e) {}
  // v224: Exa e Firecrawl (gratis, senza carta) prima di Jina
  try {
    if (k.xkey && (!fine || fine - Date.now() > 2000)) {
      const r = await fetch("https://api.exa.ai/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + k.xkey }, body: JSON.stringify({ query: q, type: "instant", numResults: 6, userLocation: "IT", contents: { text: { maxCharacters: 1000 } } }), signal: AbortSignal.timeout(resta(30000)) });
      if (r.ok) { const d = await r.json(); const L = (d.results || []).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.text || "").replace(/\s+/g, " ").slice(0, 1000) })).filter((w) => w.url); if (L.length) return L; }
    }
  } catch (e) {}
  try {
    if (k.fkey && (!fine || fine - Date.now() > 2000)) {
      const r = await fetch("https://api.firecrawl.dev/v2/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + k.fkey }, body: JSON.stringify({ query: q, limit: 6, country: "IT", location: "Italy", sources: ["web"] }), signal: AbortSignal.timeout(resta(30000)) });
      if (r.ok) { const d = await r.json(); const L = (((d.data || {}).web) || []).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.description || "").slice(0, 1000) })).filter((w) => w.url); if (L.length) return L; }
    }
  } catch (e) {}
  try {
    if (k.jkey && (!fine || fine - Date.now() > 2000)) {
      const r = await fetch("https://s.jina.ai/?q=" + encodeURIComponent(q) + "&gl=IT&hl=it", { headers: { Authorization: "Bearer " + k.jkey, Accept: "application/json", "X-Retain-Images": "none" }, signal: AbortSignal.timeout(resta(40000)) });
      if (r.ok) { const d = await r.json(); return (d.data || []).slice(0, 6).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.content || w.description || "").replace(/\s+/g, " ").slice(0, 1000) })); }
    }
  } catch (e) {}
  return [];
}
// IA gratuite in ordine (Gemini per ultima); «evita» = la stessa IA non controlla se stessa
const GUASTI = {}; // v401: memoria dei guasti — una IA che ha dato 429/5xx/tempo scaduto riposa 3 minuti (se riposano tutte, si riprovano tutte)
const MODC = {}; // v224: elenco dei modelli tenuto 6 ore (niente richieste in più a ogni giro)
async function modelli(url, key, pref, riserva) {
  const ck = url + "|" + String(key || "").slice(-6); if (MODC[ck] && Date.now() - MODC[ck].t < 6 * 36e5) return MODC[ck].l;
  const l = await modelliOnline(url, key, pref, riserva); if (l !== riserva) MODC[ck] = { t: Date.now(), l }; return l;
}
async function modelliOnline(url, key, pref, riserva) {
  try {
    const r = await fetch(url + "/models", { headers: key ? { Authorization: "Bearer " + key } : {}, signal: AbortSignal.timeout(15000) }); if (!r.ok) return riserva;
    const ids = ((await r.json()).data || []).map((m) => m.id).filter((m) => m && !/embed|whisper|rerank|guard|vision|vl\b|-vl|tts|audio|image|coder/i.test(m));
    const pt = (x) => { const i = pref.findIndex((re) => re.test(x)); return i < 0 ? 99 : i; };
    const L = ids.filter((x) => pt(x) < 99).sort((a, b) => pt(a) - pt(b)); return L.length ? L.slice(0, 2) : riserva;
  } catch (e) { return riserva; }
}
// v433 catalogo gratuito: solo modelli che l'elenco ufficiale dà a prezzo zero (o :free); altrimenti resta il modello fisso già noto come gratuito
const GRC = {};
async function gratisRouter(url, key, riserva) {
  const ck = url + "|" + String(key || "").slice(-6); if (GRC[ck] && Date.now() - GRC[ck].t < 6 * 36e5) return GRC[ck].l;
  let l = riserva;
  try {
    const r = await fetch(url + "/models", { headers: key ? { Authorization: "Bearer " + key } : {}, signal: AbortSignal.timeout(15000) });
    if (r.ok) {
      const gratis = (m) => { if (/:free$/.test(m.id || "")) return true; const pr = m.pricing || m.price || {}, v = [m.input_price, m.output_price, pr.prompt, pr.completion, pr.input, pr.output].filter((x) => x !== undefined && x !== null && x !== ""); return v.length >= 2 && v.every((x) => Number(x) === 0); };
      const ids = ((await r.json()).data || []).filter((m) => m && m.id && gratis(m) && !/embed|whisper|rerank|guard|safety|vl\b|-vl|vision|tts|audio|image|coder/i.test(m.id)).map((m) => m.id);
      const lista = [...riserva.filter((m) => ids.includes(m)), ...ids.filter((m) => !riserva.includes(m))].slice(0, 3); if (lista.length) l = lista;
    }
  } catch (e) { /* resta la riserva */ }
  GRC[ck] = { t: Date.now(), l }; return l;
}
// v424: tutte le IA dell'ufficio rispondono solo in italiano (le fonti straniere si traducono)
function linguaIt(msgs) {
  const R = "\n\nLINGUA: rispondi SEMPRE e SOLO in italiano. Se le fonti o le pagine sono in un'altra lingua, traduci in italiano ciò che riporti; lascia nella lingua originale solo nomi propri, sigle e titoli di norme straniere.";
  const m = (msgs || []).slice(), i = m.findIndex((x) => x.role === "system");
  if (i >= 0 && typeof m[i].content === "string") { if (!/SOLO in italiano/.test(m[i].content)) m[i] = { ...m[i], content: m[i].content + R }; }
  else if (i < 0) m.unshift({ role: "system", content: R.trim() });
  return m;
}
async function chiedi(k, msgs, evita, presto) {
  msgs = linguaIt(msgs);
  const F = [
    ["openrouter", "https://openrouter.ai/api/v1", k.okey, async () => ["openrouter/free", ...(k.omod ? [k.omod] : [])]],
    ["requesty", "https://router.requesty.ai/v1", k.rkey, () => gratisRouter("https://router.requesty.ai/v1", k.rkey, ["google/gemma-4-31b-it"])],
    ["groq", "https://api.groq.com/openai/v1", k.gkey, () => modelli("https://api.groq.com/openai/v1", k.gkey, [/gpt-oss-120b/, /llama-3\.3-70b/, /qwen/, /llama-4/], ["openai/gpt-oss-120b"])],
    ["kilo", "https://api.kilo.ai/api/gateway", k.kkey || "", async () => ["kilo-auto/free"]],
    ["nvidia", "https://integrate.api.nvidia.com/v1", k.nkey, () => modelli("https://integrate.api.nvidia.com/v1", k.nkey, [/deepseek-v4-pro/, /kimi-k3/, /deepseek-v4/, /kimi-k2/, /nemotron-3/], ["deepseek-ai/deepseek-v4-pro", "nvidia/nemotron-3.5-super-vl-120b-a12b"])], // v224: DeepSeek V4 e Kimi K3 gratis
    ["pollinations", "https://gen.pollinations.ai/v1", k.pokey, () => modelli("https://gen.pollinations.ai/v1", k.pokey, [/kimi/, /glm/, /deepseek/, /mistral/], ["mistral"])], // v224
    ["zai", "https://api.z.ai/api/paas/v4", k.zkey, async () => ["glm-4.7-flash"]],
    ["cohere", "https://api.cohere.ai/compatibility/v1", k.ckey, async () => ["command-a-03-2025"]],
    ["clod", "https://api.clod.io/v1", k.clkey, async () => ["clod/gemma-4-31b-it"]],
    ["vaaya", "https://vaaya.ai/api/llm/v1", k.vakey, () => gratisRouter("https://vaaya.ai/api/llm/v1", k.vakey, ["openai/gpt-oss-120b:free"])],
    ["sealion", "https://api.sea-lion.ai/v1", k.lkey, async () => ["aisingapore/Qwen-SEA-LION-v4.5-27B-IT"]],
  ];
  // ☁️ IA di Cloudflare (associazione AI): gratis dentro l'account, subito dopo OpenRouter
  if (AIB) F.splice(1, 0, ["cloudflare", "", "cf", async () => [CF_MOD[1], CF_MOD[0]]]); // v224: per il testo prima gpt-oss-120b
  // 💬 v224 (scelta di Francesco): le richieste di OpenRouter restano per lui in chat; i giri automatici dell'ufficio la usano per ultima
  // (Cloudflare dopo Groq e Requesty: i suoi neuroni gratuiti servono anche a Whisper per i vocali e a Gemma per le foto)
  if (!presto) { F.push(...F.splice(0, 1)); if (AIB) { const c = F.findIndex((x) => x[0] === "cloudflare"), g = F.findIndex((x) => x[0] === "groq"); if (c >= 0 && g > c) F.splice(g, 0, ...F.splice(c, 1)); } }
  const err = [], t0 = Date.now();
  // con l'app appena chiusa c'è poco tempo: prima le IA più veloci (Groq, Cohere)
  if (presto) { const rk = (x) => { const i = ["groq", "cloudflare", "cohere", "requesty"].indexOf(x[0]); return i < 0 ? 9 : i; }; F.sort((a, b) => rk(a) - rk(b)); }
  const conChiave = F.filter(([id, , key]) => id !== evita && key !== undefined && key !== null && (key !== "" || id === "kilo"));
  const riposo = (id) => conChiave.some(([x]) => !(GUASTI[x] > Date.now())) && GUASTI[id] > Date.now();
  const guasto = (id) => { GUASTI[id] = Date.now() + 180000; };
  let saltate = 0;
  for (const passo of [0, 1]) {
  if (passo === 1 && !saltate) break; // seconda mano: se nessuna ha risposto, si riprovano anche quelle a riposo
  for (const [id, url, key, mods] of F) {
    if (presto && Date.now() - t0 > presto) break;
    if (passo === 1 && !(GUASTI[id] > Date.now())) continue;
    if (id === evita || (key === undefined || key === null) || (key === "" && id !== "kilo")) continue;
    if (passo === 0 && riposo(id)) { saltate++; err.push(id + " riposa"); continue; }
    for (const m of (await mods()).slice(0, 2)) {
      if (id === "cloudflare") {
        try { const testo = testoCF(await AIB.run(m, { messages: msgs, max_tokens: 2500, temperature: 0.4 })); if (testo) return { testo, mod: id + " · " + m.replace(/^@cf\//, ""), forn: id }; err.push(id + " vuota"); }
        catch (e) { err.push(id + " " + String(e.message || e).slice(0, 40)); if (/4006|neuron|daily/i.test(String(e.message || e))) break; }
        continue;
      }
      try {
        const r = await fetch(url + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) }, body: JSON.stringify({ model: m, messages: msgs, temperature: 0.4, max_tokens: 2500 }), signal: AbortSignal.timeout(presto ? presto : 90000) });
        if (!r.ok) { err.push(id + " " + r.status); if (r.status === 429 || r.status >= 500) guasto(id); if (r.status === 401 || r.status === 403) break; continue; }
        const t = (((await r.json()).choices || [])[0] || {}).message || {}; const testo = String(t.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
        if (testo && testo.length < 700 && /(more than your balance|insufficient (balance|funds|credit|quota)|top[- ]?up|out of credits?|credits? (are )?(required|exhausted)|payment required|exceeded your (current )?quota|rate limit (exceeded|reached)|this request needs about|enter\.pollinations|pollen balance)/i.test(testo)) { err.push(id + " saldo/quota"); break; } // v389: un errore di saldo scritto come risposta non è una risposta
        if (testo) { delete GUASTI[id]; return { testo, mod: id + " · " + m, forn: id }; }
      } catch (e) { err.push(id + " " + (e.name || "errore")); if (/Timeout|Abort/i.test(String(e.name))) guasto(id); }
    }
  }
  }
  if (k.key && evita !== "google") {
    try {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=" + encodeURIComponent(k.key), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: msgs[0].content }] }, contents: msgs.slice(1).map((x) => ({ role: "user", parts: [{ text: x.content }] })), tools: [{ google_search: {} }] }), signal: AbortSignal.timeout(90000) });
      if (r.ok) { const d = await r.json(); const testo = (((d.candidates || [])[0] || {}).content || {}).parts?.map((x) => x.text || "").join("") || ""; if (testo) return { testo, mod: "google · gemini", forn: "google" }; }
      err.push("google " + r.status);
    } catch (e) { err.push("google errore"); }
  }
  throw new Error("nessuna IA disponibile: " + err.slice(-4).join(", "));
}
