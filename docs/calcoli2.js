/* Altri calcolatori (v241, dalla «quarta lista» di ChatGPT: simulatori fiscali, flussi di cassa, computi). Si aggiungono a quelli di calcoli.js (stesso formato).
   Ogni risultato mostra la FORMULA usata e l'avvertenza «simulazione»: sono stime per ragionare, non consulenza né calcolo ufficiale. Tutto sul telefono, senza IA. */
(() => {
  if (!window.CALCOLI || !window.CALCOLI.CALC) return;
  const n = (v) => { const x = parseFloat(String(v ?? "").replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  const eu = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const pc = (x, d = 2) => (x || 0).toLocaleString("it-IT", { maximumFractionDigits: d }) + "%";
  const riga = (l, v, b) => `<div><span>${l}</span>${b ? `<b>${v}</b>` : `<span>${v}</span>`}</div>`;
  const tot = (l, v) => `<div class="ass-totale"><span>${l}</span><b>${v}</b></div>`;
  const nota = (formula) => `<small class="ass-nota">Formula: ${formula}<br>Simulazione per ragionare: non è consulenza né un calcolo ufficiale, controlla i valori con un professionista.</small>`;
  const err = (t) => `<p class="ass-err">${t}</p>`;
  const FIN = ["commercialista", "caf", "patrimonio", "mutui", "azienda", "immobiliare"];

  // rata di un mutuo a rate costanti (francese): R = C·i / (1 − (1+i)^−N), i = tasso mensile
  const rata = (C, tassoAnno, anni) => { const N = Math.round(anni * 12), i = tassoAnno / 100 / 12; if (N <= 0) return 0; return i === 0 ? C / N : (C * i) / (1 - Math.pow(1 + i, -N)); };
  const NUOVI = [
    { id: "ivaliq", ic: "🧮", nome: "Liquidazione IVA del periodo", per: ["commercialista", "caf", "azienda", ...["geometra", "ingegnere", "architetto", "perito"]],
      campi: [["deb", "IVA sulle vendite e fatture emesse (€)", "5000"], ["cred", "IVA sugli acquisti detraibile (€)", "3200"], ["prec", "Credito riportato dal periodo prima (€)", "0"], ["per", "Periodicità", "Mensile", ["Mensile", "Trimestrale"]]],
      calc: (v) => {
        const d = n(v.deb), c = n(v.cred), p = n(v.prec); let sal = d - c - p; const trim = v.per === "Trimestrale";
        if (d < 0 || c < 0 || p < 0) return err("Scrivi importi positivi.");
        if (sal <= 0) return riga("IVA a debito", eu(d)) + riga("IVA a credito", eu(c + p)) + tot("Credito da riportare", eu(-sal)) + nota("credito = IVA acquisti + credito precedente − IVA vendite") ;
        const magg = trim ? sal * 0.01 : 0, da = sal + magg;
        if (da < 25.82) return riga("IVA da versare", eu(sal)) + tot("Sotto 25,82 €", "non si versa, si porta al periodo dopo") + nota("se il saldo è sotto 25,82 € non si versa e si somma al periodo successivo");
        return riga("IVA a debito", eu(d)) + riga("IVA a credito", eu(c)) + (p ? riga("Credito precedente", eu(p)) : "") + (trim ? riga("Interessi trimestrali 1%", eu(magg)) : "") + tot("IVA da versare", eu(da)) + nota("vendite − acquisti − credito precedente" + (trim ? ", +1% di interessi per la liquidazione trimestrale" : "") + "; si versa con F24 entro il 16 del mese dopo (mensili) o entro il 16 del secondo mese dopo il trimestre");
      } },
    { id: "mutuo", ic: "🏦", nome: "Rata e costo di un mutuo", per: FIN,
      campi: [["cap", "Importo del mutuo (€)", "150000"], ["tasso", "Tasso annuo (%)", "3,2"], ["anni", "Durata (anni)", "25"], ["red", "Reddito netto mensile della famiglia (€, facoltativo)", ""], ["spese", "Spese di istruttoria, perizia, imposta (€)", "2500"]],
      calc: (v) => {
        const C = n(v.cap), t = n(v.tasso), a = n(v.anni), red = n(v.red), sp = n(v.spese);
        if (C <= 0 || a <= 0 || a > 40 || t < 0) return err("Scrivi importo e durata (da 1 a 40 anni) e un tasso positivo.");
        const R = rata(C, t, a), N = Math.round(a * 12), totale = R * N, interessi = totale - C, i1 = (C * t) / 100 / 12;
        return riga("Rata mensile", eu(R), 1) + riga("Quota interessi della 1ª rata", eu(i1)) + riga("Quota capitale della 1ª rata", eu(R - i1)) + riga("Interessi in tutto", eu(interessi)) + riga("Spese iniziali", eu(sp)) + riga("Paghi in tutto", eu(totale + sp)) +
          (red > 0 ? tot("Rata sul reddito", `${pc((R / red) * 100, 1)} ${R / red > 0.35 ? "(alta: le banche guardano di solito il 30-35%)" : "(nella norma)"}`) : "") +
          riga("Se il tasso salisse di 1 punto: rata", eu(rata(C, t + 1, a))) + nota("rata = capitale × i / (1 − (1+i)^−N) con i = tasso annuo / 12 e N = anni × 12 (ammortamento alla francese). Tasso fisso: il costo vero si legge nel TAEG dell'offerta");
      } },
    // v268 (idea 3 scelta da Francesco): confronto tra due mutui con il TAEG stimato, e scenari di un investimento (male, medio, bene) al netto di costi e tasse
    { id: "mutuo2", ic: "⚖️", nome: "Confronta due mutui (con TAEG)", per: FIN,
      campi: [["cap", "Importo del mutuo (€)", "150000"], ["anni", "Durata (anni)", "25"], ["tA", "Offerta A: tasso annuo (%)", "3,1"], ["spA", "Offerta A: spese iniziali (€)", "3000"], ["tB", "Offerta B: tasso annuo (%)", "2,9"], ["spB", "Offerta B: spese iniziali (€)", "5500"]],
      calc: (v) => {
        const C = n(v.cap), a = n(v.anni), tA = n(v.tA), sA = n(v.spA), tB = n(v.tB), sB = n(v.spB), N = Math.round(a * 12);
        if (C <= 0 || a <= 0 || a > 40 || tA < 0 || tB < 0 || sA < 0 || sB < 0 || sA >= C || sB >= C) return err("Scrivi importo, durata (da 1 a 40 anni), tassi e spese positivi (le spese devono essere molto meno del mutuo).");
        // TAEG: il tasso mensile r per cui il valore delle rate è uguale a quanto arriva in mano (importo − spese iniziali); si cerca a bisezione
        const taeg = (R, sp) => { const net = C - sp, f = (r) => (r === 0 ? R * N : (R * (1 - Math.pow(1 + r, -N))) / r); if (f(0) < net) return NaN; let lo = 0, hi = 0.05; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) > net) lo = m; else hi = m; } return (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100; };
        const RA = rata(C, tA, a), RB = rata(C, tB, a), totA = RA * N + sA, totB = RB * N + sB, gA = taeg(RA, sA), gB = taeg(RB, sB);
        const migl = Math.abs(totA - totB) < 1 ? "Le due offerte costano uguale" : totA < totB ? `Conviene la A: spendi ${eu(totB - totA)} in meno in tutto` : `Conviene la B: spendi ${eu(totA - totB)} in meno in tutto`;
        return `<b>Offerta A</b>` + riga("Rata mensile", eu(RA), 1) + riga("Interessi + spese in tutto", eu(totA - C)) + riga("TAEG stimato", isFinite(gA) ? pc(gA) : "—") +
          `<b>Offerta B</b>` + riga("Rata mensile", eu(RB), 1) + riga("Interessi + spese in tutto", eu(totB - C)) + riga("TAEG stimato", isFinite(gB) ? pc(gB) : "—") +
          tot(migl, Math.abs(RA - RB) < 0.5 ? "rata quasi uguale" : `rata ${RA < RB ? "A" : "B"} più bassa di ${eu(Math.abs(RA - RB))} al mese`) +
          nota("rata = capitale × i / (1 − (1+i)^−N); TAEG = tasso annuo equivalente che rende uguali il netto ricevuto (importo − spese iniziali) e il valore delle rate. Il TAEG vero della banca include anche assicurazioni obbligatorie e costi di gestione: guarda il documento ESIS di ogni offerta");
      } },
    { id: "scenari", ic: "📊", nome: "Scenari di un investimento (male, medio, bene)", per: ["patrimonio", "commercialista", "azienda", "immobiliare"],
      campi: [["imp", "Somma investita (€)", "10000"], ["anni", "Per quanti anni (da 1 a 50)", "5"], ["male", "Scenario male: rendimento lordo annuo (%)", "-2"], ["medio", "Scenario medio (%)", "3"], ["bene", "Scenario bene (%)", "6"], ["costi", "Costi annui: commissioni e gestione (%)", "0,3"], ["tassa", "Tassa sui guadagni (%)", "26", ["26", "12,5", "20"]], ["bollo", "Imposta di bollo 0,2% l'anno (conto titoli)", "Sì", ["Sì", "No"]], ["infl", "Inflazione annua stimata (%)", "2"]],
      calc: (v) => {
        const I = n(v.imp), a = Math.round(n(v.anni)), c = n(v.costi), tx = n(v.tassa), bo = v.bollo === "No" ? 0 : 0.2, infl = n(v.infl);
        if (I <= 0 || a < 1 || a > 50 || c < 0 || tx < 0 || tx > 60) return err("Scrivi la somma, gli anni (da 1 a 50), costi e tassa positivi.");
        const sc = [["Male", n(v.male)], ["Medio", n(v.medio)], ["Bene", n(v.bene)]];
        if (sc.some(([, g]) => g < -50 || g > 50)) return err("I rendimenti devono stare tra -50% e +50% l'anno.");
        const righe = sc.map(([nome, g]) => {
          const f = 1 + (g - c - bo) / 100, Vn = f > 0 ? I * Math.pow(f, a) : 0, guad = Vn - I, tasse = guad > 0 ? (guad * tx) / 100 : 0, netto = Vn - tasse, reale = netto / Math.pow(1 + infl / 100, a), ann = netto > 0 ? (Math.pow(netto / I, 1 / a) - 1) * 100 : -100;
          return `<b>${nome} (${pc(g, 1)} lordo l'anno)</b>` + riga("Valore alla fine, dopo costi e tasse", eu(netto), 1) + riga("Guadagno o perdita", eu(netto - I)) + riga("Rendimento netto annuo", pc(ann)) + riga(`Potere d'acquisto di oggi (inflazione ${pc(infl, 1)})`, eu(reale));
        });
        return righe.join("") + tot("Il peggio che hai ipotizzato", `${eu(I * Math.pow(Math.max(0, 1 + (sc[0][1] - c - bo) / 100), a))} lordi di tasse dopo ${a} ${a === 1 ? "anno" : "anni"}`) +
          nota("valore finale = somma × (1 + rendimento − costi − bollo)^anni; tassa = aliquota × guadagno (solo se positivo); potere d'acquisto = netto / (1 + inflazione)^anni. I tre rendimenti li scegli tu: sono ipotesi, non previsioni. Per titoli di Stato la tassa è il 12,5%, per il resto di solito il 26%");
      } },
    { id: "affitto", ic: "🏘️", nome: "Quanto rende un immobile in affitto", per: ["patrimonio", "immobiliare", "commercialista", "valutatore", "mutui"],
      campi: [["prezzo", "Prezzo di acquisto (€)", "120000"], ["spacq", "Spese di acquisto: imposte, notaio, agenzia (€)", "10000"], ["canone", "Canone mensile (€)", "600"], ["sfitto", "Mesi senza affitto in un anno", "1"], ["spese", "Spese annue: IMU, condominio, manutenzione (€)", "1500"], ["tassa", "Imposta sul canone (%)", "21", ["21", "10", "23", "33"]]],
      calc: (v) => {
        const P = n(v.prezzo), S = n(v.spacq), K = n(v.canone), sf = n(v.sfitto), sp = n(v.spese), tx = n(v.tassa);
        if (P <= 0 || K <= 0 || sf < 0 || sf > 12) return err("Scrivi prezzo e canone e i mesi senza affitto (da 0 a 12).");
        const inv = P + S, inc = K * (12 - sf), tasse = (inc * tx) / 100, netto = inc - sp - tasse;
        return riga("Incasso in un anno", eu(inc)) + riga("Spese annue", eu(sp)) + riga("Imposta sul canone", eu(tasse)) + riga("Resta in tasca", eu(netto), 1) + riga("Rendimento lordo", pc((K * 12 / P) * 100)) + tot("Rendimento netto", pc((netto / inv) * 100)) + (netto > 0 ? riga("Anni per rientrare della spesa", (inv / netto).toLocaleString("it-IT", { maximumFractionDigits: 1 })) : "") +
          nota("netto = canone × (12 − mesi vuoti) − spese − imposta; rendimento netto = netto / (prezzo + spese di acquisto). L'imposta è una stima (cedolare 21% o 10% a canone concordato; con IRPEF usa l'aliquota più alta)");
      } },
    { id: "cassa", ic: "💧", nome: "Flusso di cassa e autonomia", per: ["commercialista", "azienda", "patrimonio", "geometra", "ingegnere", "architetto"],
      campi: [["saldo", "Soldi disponibili oggi (€)", "8000"], ["ent", "Entrate medie al mese (€)", "4500"], ["usc", "Uscite medie al mese (€)", "5200"], ["cred", "Fatture ancora da incassare (€)", "6000"], ["gg", "Giorni di ritardo medi nei pagamenti", "60"]],
      calc: (v) => {
        const s = n(v.saldo), e = n(v.ent), u = n(v.usc), c = n(v.cred), g = n(v.gg), m = e - u;
        const pr = (k) => s + m * k;
        let h = riga("Entrate meno uscite al mese", eu(m), 1) + riga("Tra 3 mesi", eu(pr(3))) + riga("Tra 6 mesi", eu(pr(6))) + riga("Tra 12 mesi", eu(pr(12)));
        if (m < 0) { const mesi = s / -m; h += tot("I soldi bastano per", mesi.toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " mesi" + (c > 0 ? ` (con le fatture incassate: ${((s + c) / -m).toLocaleString("it-IT", { maximumFractionDigits: 1 })})` : "")); }
        else h += tot("Ogni mese avanzi", eu(m));
        if (c > 0 && g > 0 && u > 0) h += riga(`Le fatture ferme per ${g} giorni coprono`, `${((c / u)).toLocaleString("it-IT", { maximumFractionDigits: 1 })} mesi di uscite`);
        return h + nota("saldo tra k mesi = soldi oggi + k × (entrate − uscite); mesi di autonomia = soldi / (uscite − entrate)");
      } },
    { id: "computo", ic: "📐", nome: "Computo metrico semplice", per: ["geometra", "ingegnere", "architetto", "perito", "energia", "condominio"],
      campi: [["d1", "Lavorazione 1", "Demolizione e rimozione"], ["q1", "Quantità 1", "25"], ["p1", "Prezzo unitario 1 (€)", "28"], ["d2", "Lavorazione 2", "Massetto e sottofondo"], ["q2", "Quantità 2", "25"], ["p2", "Prezzo unitario 2 (€)", "32"], ["d3", "Lavorazione 3", "Posa pavimento"], ["q3", "Quantità 3", "25"], ["p3", "Prezzo unitario 3 (€)", "45"],
        ["inc", "I prezzi comprendono già spese generali e utile?", "Sì", ["Sì", "No"]], ["rib", "Ribasso (%)", "0"], ["iva", "IVA (%)", "10", ["4", "10", "22"]]],
      calc: (v) => {
        const R = [1, 2, 3].map((k) => ({ d: v["d" + k] || "Voce " + k, q: n(v["q" + k]), p: n(v["p" + k]) })).filter((x) => x.q > 0 && x.p > 0);
        if (!R.length) return err("Scrivi almeno una voce con quantità e prezzo.");
        const base = R.reduce((a, x) => a + x.q * x.p, 0), sg = v.inc === "No" ? base * 0.15 : 0, ut = v.inc === "No" ? (base + sg) * 0.10 : 0, lav = base + sg + ut, rib = (lav * n(v.rib)) / 100, imp = lav - rib, iva = (imp * n(v.iva)) / 100;
        return R.map((x) => riga(`${x.d} (${x.q.toLocaleString("it-IT")} × ${eu(x.p)})`, eu(x.q * x.p))).join("") + riga("Totale voci", eu(base), 1) + (v.inc === "No" ? riga("Spese generali 15%", eu(sg)) + riga("Utile d'impresa 10%", eu(ut)) : "") + (rib ? riga("Ribasso", "−" + eu(rib)) : "") + riga("Importo dei lavori", eu(imp), 1) + riga(`IVA ${n(v.iva)}%`, eu(iva)) + tot("Totale con IVA", eu(imp + iva)) +
          nota("totale voci = Σ quantità × prezzo; se i prezzi sono «nudi»: + 15% spese generali, + 10% utile sul totale; poi ribasso e IVA. Per un computo vero servono il prezzario regionale in vigore e le misure del progetto");
      } },
    { id: "autocosto", ic: "🚗", nome: "Costo vero di un'auto", per: ["patrimonio", "azienda", "commercialista", "caf"],
      campi: [["prezzo", "Prezzo di acquisto (€)", "24000"], ["riv", "Valore di rivendita dopo gli anni di uso (€)", "11000"], ["anni", "Anni di uso", "6"], ["km", "Km all'anno", "12000"], ["cons", "Consumo (litri o kWh ogni 100 km)", "6,5"], ["carb", "Prezzo di litro o kWh (€)", "1,85"], ["ass", "Assicurazione all'anno (€)", "650"], ["bollo", "Bollo all'anno (€)", "180"], ["man", "Tagliandi, gomme, riparazioni all'anno (€)", "500"]],
      calc: (v) => {
        const P = n(v.prezzo), R = n(v.riv), a = n(v.anni), km = n(v.km);
        if (P <= 0 || a <= 0 || km <= 0 || R > P) return err("Scrivi prezzo, anni e km; la rivendita non può superare il prezzo.");
        const sval = (P - R) / a, carb = (km / 100) * n(v.cons) * n(v.carb), fissi = n(v.ass) + n(v.bollo) + n(v.man), anno = sval + carb + fissi;
        return riga("Perdi di valore ogni anno", eu(sval)) + riga("Carburante o ricarica all'anno", eu(carb)) + riga("Assicurazione, bollo, manutenzione", eu(fissi)) + riga("Costo all'anno", eu(anno), 1) + riga("Costo al mese", eu(anno / 12)) + tot("Costo al chilometro", eu(anno / km)) + riga(`Spesa in ${a} anni`, eu(anno * a)) +
          nota("costo all'anno = (prezzo − rivendita) / anni + km/100 × consumo × prezzo energia + assicurazione + bollo + manutenzione. Non include interessi di un finanziamento: aggiungili a parte");
      } },
  ];
  NUOVI.forEach((c) => { if (!window.CALCOLI.CALC.some((x) => x.id === c.id)) window.CALCOLI.CALC.push(c); });
  window.CALCOLI.rataMutuo = rata;
})();
