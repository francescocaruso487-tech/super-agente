// 🌉 Ponte per Super Agente (Cloudflare Worker gratuito, senza carta).
// Inoltra le richieste dell'app SOLO verso le IA che bloccano le chiamate dal browser e SOLO se arrivano dall'app.
// Non salva niente: la chiave passa e basta. Lo stesso codice viene copiato dal tasto «📋 Copia il codice del ponte» nell'app.
const APP = "https://francescocaruso487-tech.github.io";
const IA = ["api.kilo.ai", "integrate.api.nvidia.com", "api.sambanova.ai", "api.z.ai"];
export default {
  async fetch(req) {
    const o = req.headers.get("Origin") || "";
    const h = { "Access-Control-Allow-Origin": o || APP, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
    if (o && o !== APP) return new Response("Solo per l'app Super Agente", { status: 403, headers: h });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    const u = new URL(req.url), [, host, ...resto] = u.pathname.split("/");
    if (!IA.includes(host)) return new Response(JSON.stringify({ ponte: "Super Agente", ok: !host }), { status: host ? 403 : 200, headers: { ...h, "Content-Type": "application/json" } });
    const fh = new Headers(); for (const k of ["authorization", "content-type", "accept"]) { const v = req.headers.get(k); if (v) fh.set(k, v); }
    const r = await fetch("https://" + host + "/" + resto.join("/") + u.search, { method: req.method, headers: fh, body: req.method === "GET" ? undefined : await req.arrayBuffer() });
    const out = new Headers(r.headers); for (const [k, v] of Object.entries(h)) out.set(k, v);
    return new Response(r.body, { status: r.status, headers: out });
  },
};
