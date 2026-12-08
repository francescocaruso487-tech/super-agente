/* 💶 Prezzario ufficiale della Regione Campania (v214, scelto da Francesco l'8/12): i computi e le voci proposte dall'IA usano
   i CODICI e i PREZZI veri del prezzario in vigore, non prezzi inventati.
   Il file si scarica dal portale della Regione (prezzario.regione.campania.it, formati XLS, CSV o XML) e si carica qui dal telefono:
   lo legge SheetJS (Apache-2.0, scaricato solo la prima volta) e resta sul telefono. Quando la Regione cambia la pagina del prezzario
   la sentinella «Regione · lavori pubblici e prezzario» se ne accorge e qui compare l'avviso di ricaricarlo.
   Ricerca SENZA IA: parole della descrizione contro le voci del prezzario. */
(() => {
  const XLSX_URL = "vendor/xlsx-0.18.5/xlsx.full.min.js", CACHE = "prezzario-dati", CHIAVE = "./prezzario-dati.json";
  let P = null; // { anno, nome, d, voci: [[cod, descr, um, prezzo]] }
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ");
  const VUOTE = new Set("della delle dello degli del dei con per una uno nel nella nelle sul sulla sui come compreso compresa compresi ogni tipo opere opera fornitura posa esecuzione mediante eseguito eseguita realizzazione misurato misurata altezza spessore anche".split(" "));
  const parole = (t) => [...new Set(norm(t).split(/\s+/).filter((w) => w.length >= 4 && !VUOTE.has(w)).map((w) => w.slice(0, 7)))];
  const numero = (x) => { if (typeof x === "number") return x; const s = String(x || "").replace(/[€\s]/g, ""); if (!s) return NaN; return +(/,\d{1,4}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "")); };
  async function leggi() {
    if (P) return P;
    try { const c = await caches.open(CACHE), r = await c.match(CHIAVE); P = r ? await r.json() : null; } catch (e) { P = null; }
    if (P) P.idx = P.voci.map((v) => parole(v[1] + " " + v[0]).join(" "));
    else if (localStorage.getItem("ass_prezzario")) { localStorage.removeItem("ass_prezzario"); localStorage.setItem("ass_prezzario_perso", "1"); }
    if (window.aggiornaStudio) try { window.aggiornaStudio(); } catch (e) { /* lo Studio non è aperto */ }
    return P;
  }
  async function salva(nuovo) {
    const c = await caches.open(CACHE); await c.put(CHIAVE, new Response(JSON.stringify(nuovo), { headers: { "content-type": "application/json" } }));
    P = nuovo; P.idx = P.voci.map((v) => parole(v[1] + " " + v[0]).join(" "));
    localStorage.setItem("ass_prezzario", JSON.stringify({ anno: P.anno, n: P.voci.length, d: P.d, nome: P.nome })); localStorage.removeItem("ass_prezzario_perso");
  }
  function caricaXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((ok, no) => { const s = document.createElement("script"); s.src = XLSX_URL; s.onload = () => ok(window.XLSX); s.onerror = () => no(new Error("non riesco a scaricare il lettore dei fogli di calcolo")); document.head.appendChild(s); });
  }
  // dalle righe di un foglio: trova le colonne (codice, descrizione, unità di misura, prezzo) dall'intestazione o, se manca, dai valori
  const RE_COD = /^[A-Z]{1,4}[.\-]?\d{1,3}([.\-]\d{1,4}){1,4}([.\-]?[a-z]{1,2})?$/i;
  function righeAVoci(R) {
    const out = [];
    let h = -1, col = null;
    for (let i = 0; i < Math.min(R.length, 40) && h < 0; i++) {
      const r = (R[i] || []).map((x) => norm(x));
      const c = r.findIndex((x) => /^(codice|cod|articolo|tariffa|voce|codice voce|n tariffa)$/.test(x.trim())), d = r.findIndex((x) => /descrizion|declaratori/.test(x)), u = r.findIndex((x) => /^(u ?m|unita|unita di misura|um)$/.test(x.trim()) || /unita di misura/.test(x)), p = r.findIndex((x) => /prezzo|euro|importo/.test(x) && !/manodopera|incidenza|sicurezza/.test(x));
      if (c >= 0 && d >= 0 && p >= 0) { h = i; col = { c, d, u, p }; }
    }
    if (!col) {
      // senza intestazione: la colonna con i codici tipo «E.01.010.010.a», la descrizione più lunga, l'ultimo numero come prezzo
      const camp = R.filter((r) => r && r.some((x) => RE_COD.test(String(x || "").trim()))).slice(0, 50); if (!camp.length) return out;
      const nc = Math.max(...camp.map((r) => r.length)), conta = (f) => [...Array(nc).keys()].map((j) => camp.filter((r) => f(r[j])).length);
      const cc = conta((x) => RE_COD.test(String(x || "").trim())), lunghe = [...Array(nc).keys()].map((j) => camp.reduce((s, r) => s + String(r[j] || "").length, 0)), num = conta((x) => numero(x) > 0);
      const c = cc.indexOf(Math.max(...cc)), d = lunghe.indexOf(Math.max(...lunghe)), p = num.lastIndexOf(Math.max(...num.filter((_, j) => j !== c)));
      const u = [...Array(nc).keys()].find((j) => j !== c && j !== d && camp.filter((r) => /^(m|m2|m²|mq|m3|m³|mc|kg|t|cad|ora|ore|h|l|a corpo|cadauno|ml|q)$/i.test(String(r[j] || "").trim())).length > camp.length / 3);
      col = { c, d, u: u ?? -1, p };
    }
    for (let i = h + 1; i < R.length; i++) {
      const r = R[i] || [], cod = String(r[col.c] ?? "").trim(), de = String(r[col.d] ?? "").replace(/\s+/g, " ").trim(), pr = numero(r[col.p]);
      if (!cod || !de || !(pr > 0) || cod.length > 40) continue;
      out.push([cod, de.slice(0, 600), col.u >= 0 ? String(r[col.u] ?? "").trim().slice(0, 12) : "", Math.round(pr * 100) / 100]);
    }
    return out;
  }
  function xmlAVoci(testo) {
    const doc = new DOMParser().parseFromString(testo, "application/xml"), out = [];
    if (doc.querySelector("parsererror")) throw new Error("il file XML non si legge");
    const figlio = (el, re) => { for (const c of el.children) if (re.test(c.localName)) return c.textContent.trim(); for (const a of el.attributes || []) if (re.test(a.name)) return a.value.trim(); return ""; };
    for (const el of doc.getElementsByTagName("*")) {
      if (!el.children.length && !(el.attributes || []).length) continue;
      const cod = figlio(el, /^(codice|cod|code|articolo|tariffa)$/i), de = figlio(el, /^(descrizione|desc|declaratoria|descrizioneEstesa|descrizioneBreve|testo)$/i), pr = numero(figlio(el, /^(prezzo|prezzoUnitario|importo|valore|euro)$/i));
      if (cod && de && pr > 0) out.push([cod.slice(0, 40), de.replace(/\s+/g, " ").slice(0, 600), figlio(el, /^(um|unitaMisura|unita|unitaDiMisura|misura)$/i).slice(0, 12), Math.round(pr * 100) / 100]);
    }
    return out;
  }
  async function carica(file) {
    const nome = file.name || "prezzario"; let voci = [];
    if (/\.xml$/i.test(nome) || /xml/.test(file.type || "")) voci = xmlAVoci(await file.text());
    else {
      const X = await caricaXlsx(), buf = new Uint8Array(await file.arrayBuffer());
      // CSV: lo decodifico io (UTF-8, altrimenti Windows-1252) perché SheetJS senza BOM sbaglia le lettere accentate e «m²»
      let wb;
      if (/\.(csv|txt)$/i.test(nome) || /csv|text\/plain/.test(file.type || "")) {
        let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder("windows-1252").decode(buf); }
        wb = X.read(t.replace(/^\uFEFF/, ""), { type: "string", dense: true, raw: true });
      } else wb = X.read(buf, { type: "array", dense: true, raw: true });
      for (const n of wb.SheetNames) voci.push(...righeAVoci(X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: "" })));
    }
    const viste = new Set(); voci = voci.filter((v) => !viste.has(v[0]) && viste.add(v[0]));
    if (voci.length < 20) throw new Error(`nel file ho trovato solo ${voci.length} voci con codice, descrizione e prezzo: è l'elenco prezzi della Regione?`);
    const anno = +((nome.match(/20\d\d/) || [])[0] || new Date().getFullYear());
    await salva({ anno, nome, d: Date.now(), voci });
    return { anno, n: voci.length };
  }
  // ricerca: voci che condividono più parole con il testo (le parole rare contano di più)
  function cerca(testo, n = 5) {
    if (!P || !P.voci.length) return [];
    const W = parole(testo); if (!W.length) return [];
    const df = {}; W.forEach((w) => { let k = 0; for (const s of P.idx) if (s.includes(w)) k++; df[w] = k; });
    const pesi = W.filter((w) => df[w] > 0).map((w) => [w, Math.log(1 + P.voci.length / df[w])]);
    if (!pesi.length) return [];
    const ris = [];
    P.idx.forEach((s, i) => { let pt = 0; for (const [w, p] of pesi) if (s.includes(w)) pt += p; if (pt > 0) ris.push([pt, i]); });
    return ris.sort((a, b) => b[0] - a[0]).slice(0, n).map(([pt, i]) => { const v = P.voci[i]; return { cod: v[0], descr: v[1], um: v[2], prezzo: v[3], pt }; });
  }
  // voce esatta per codice (per i codici proposti dall'IA: se non è nel prezzario non si usa)
  function voce(cod) {
    if (!P || !cod) return null; const k = String(cod).trim().toLowerCase();
    const v = P.voci.find((x) => String(x[0]).toLowerCase() === k); return v ? { cod: v[0], descr: v[1], um: v[2], prezzo: v[3] } : null;
  }
  // cambi della sentinella sul prezzario dopo il caricamento → avviso di ricaricarlo
  async function avviso() {
    const s = JSON.parse(localStorage.getItem("ass_prezzario") || "null");
    try { const j = await (await fetch("data/sentinelle.json?t=" + Date.now())).json(); const c = (j.cambi || []).filter((x) => /prezzari/i.test(JSON.stringify(x)) && Date.parse(x.d) > ((s && s.d) || 0)); return c.length ? c[c.length - 1] : null; } catch (e) { return null; }
  }
  window.PREZZARIO = { carica, cerca, voce, leggi, avviso, stato: () => (P ? JSON.parse(localStorage.getItem("ass_prezzario") || "null") : null), _righeAVoci: righeAVoci, _xmlAVoci: xmlAVoci };
  leggi();
})();
