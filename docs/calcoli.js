/* Calcolatori professionali (gratis, calcolati sul telefono). Valori normativi 2026 con fonte indicata. */
(() => {
  const n = (v) => { const x = parseFloat(String(v ?? "").replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  const eu = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const pc = (x, d = 2) => (x || 0).toLocaleString("it-IT", { maximumFractionDigits: d }) + "%";
  const esc = window.esc || ((s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])));
  const riga = (l, v, b) => `<div><span>${l}</span>${b ? `<b>${v}</b>` : `<span>${v}</span>`}</div>`;
  const tot = (l, v) => `<div class="ass-totale"><span>${l}</span><b>${v}</b></div>`;
  // IRPEF 2026: 23% fino a 28.000, 33% fino a 50.000, 43% oltre (L. 199/2025)
  const irpef = (r) => { r = Math.max(0, r); return Math.min(r, 28000) * 0.23 + Math.max(0, Math.min(r, 50000) - 28000) * 0.33 + Math.max(0, r - 50000) * 0.43; };
  const marginale = (r) => (r > 50000 ? 43 : r > 28000 ? 33 : 23);
  // tasso di interesse legale per anno (D.M. MEF; 2026 = 1,6%)
  const LEGALE = { 2019: 0.8, 2020: 0.05, 2021: 0.01, 2022: 1.25, 2023: 5, 2024: 2.5, 2025: 2, 2026: 1.6 };
  function interessiLegali(cap, da, a) {
    let t = 0, g = 0; const d1 = new Date(da), d2 = new Date(a);
    if (!(d2 > d1)) return { t: 0, g: 0 };
    for (let d = new Date(d1); d < d2; d.setDate(d.getDate() + 1)) { const y = d.getFullYear(); const tasso = LEGALE[y] ?? LEGALE[2026]; const anno = (y % 4 === 0 && y % 100) || y % 400 === 0 ? 366 : 365; t += (cap * tasso) / 100 / anno; g++; }
    return { t, g };
  }
  const oggi = () => new Date().toISOString().slice(0, 10);
  const COEFF_IMU = { "A (abitazioni, esclusa A/10)": 160, "A/10 uffici": 80, "B": 140, "C/1 negozi": 55, "C/2 C/6 C/7 (cantine, box, tettoie)": 160, "C/3 C/4 C/5": 140, "D (escluso D/5)": 65, "D/5 banche": 80 };
  const COEFF_FORF = { "Professioni (ingegneri, geometri, avvocati…) 78%": 78, "Costruzioni e attività immobiliari 86%": 86, "Commercio e ristorazione 40%": 40, "Intermediari del commercio 62%": 62, "Altre attività 67%": 67 };

  const CALC = [
    { id: "fattura", ic: "🧾", nome: "Fattura del professionista", per: ["commercialista", "caf", "geometra", "ingegnere", "architetto", "perito", "avvocato", "lavoro", "sicurezza", "notaio"],
      campi: [["compenso", "Compenso (€)", "1000"], ["regime", "Regime", "Ordinario", ["Ordinario", "Forfettario"]], ["cassa", "Contributo integrativo", "Cassa professionale 4%", ["Cassa professionale 4%", "Cassa professionale 5%", "Rivalsa INPS 4% (gestione separata)", "Nessuno"]], ["rit", "Cliente sostituto d'imposta (ritenuta 20%)", "Sì", ["Sì", "No"]]],
      calc: (v) => {
        const c = n(v.compenso), forf = v.regime === "Forfettario", inps = /INPS/.test(v.cassa), cp = /5%/.test(v.cassa) ? 5 : /Nessuno/.test(v.cassa) ? 0 : 4;
        const contr = (c * cp) / 100, imp = c + contr, iva = forf ? 0 : imp * 0.22, rit = !forf && v.rit === "Sì" ? (c + (inps ? contr : 0)) * 0.2 : 0, bollo = forf && imp > 77.47 ? 2 : 0;
        return riga("Compenso", eu(c)) + riga(inps ? "Rivalsa INPS 4%" : `Contributo integrativo ${cp}%`, eu(contr)) + riga("Imponibile", eu(imp), 1) + riga(forf ? "IVA (non dovuta, regime forfettario)" : "IVA 22%", eu(iva)) + (bollo ? riga("Marca da bollo", eu(bollo)) : "") + riga("Totale fattura", eu(imp + iva + bollo), 1) + (rit ? riga("Ritenuta d'acconto 20%", "- " + eu(rit)) : "") + tot("Netto da incassare", eu(imp + iva + bollo - rit)) + `<small class="ass-nota">${forf ? "Forfettario: niente IVA e ritenuta; indica in fattura la dicitura del regime (art. 1 c. 54-89 L. 190/2014)." : "Ritenuta calcolata sul compenso" + (inps ? " più la rivalsa INPS" : "; il contributo integrativo di cassa non è soggetto a ritenuta") + "."}</small>`;
      } },
    { id: "forfettario", ic: "⚖️", nome: "Forfettario o ordinario?", per: ["commercialista", "caf"],
      campi: [["ricavi", "Ricavi / compensi annui (€)", "40000"], ["costi", "Costi reali annui (€)", "6000"], ["coeff", "Attività", "Professioni (ingegneri, geometri, avvocati…) 78%", Object.keys(COEFF_FORF)], ["contr", "Contributi previdenziali % (gestione separata 2026: 26,07%)", "26,07"], ["start", "Attività nuova (aliquota 5% per 5 anni)", "No", ["No", "Sì"]], ["add", "Addizionali regionale + comunale % (ordinario)", "2,5"]],
      calc: (v) => {
        const R = n(v.ricavi), C = n(v.costi), cf = COEFF_FORF[v.coeff] || 78, cp = n(v.contr), add = n(v.add);
        if (R > 85000) return `<p class="ass-err">Con ricavi oltre 85.000 € il forfettario non è applicabile (oltre 100.000 € si esce in corso d'anno).</p>`;
        const lordoF = (R * cf) / 100, contrF = (lordoF * cp) / 100, impF = Math.max(0, lordoF - contrF), taxF = impF * (v.start === "Sì" ? 0.05 : 0.15), nettoF = R - contrF - taxF;
        const lordoO = R - C, contrO = (Math.max(0, lordoO) * cp) / 100, impO = Math.max(0, lordoO - contrO), taxO = irpef(impO) + (impO * add) / 100, nettoO = R - C - contrO - taxO;
        const meglio = nettoF + C > nettoO + C ? "Forfettario" : "Ordinario";
        return `<b>Forfettario</b>` + riga(`Reddito (${cf}% dei ricavi)`, eu(lordoF)) + riga("Contributi", eu(contrF)) + riga(`Imposta sostitutiva ${v.start === "Sì" ? "5" : "15"}%`, eu(taxF)) + riga("Netto (prima dei costi reali)", eu(nettoF), 1) +
          `<hr><b>Ordinario</b>` + riga("Reddito (ricavi − costi)", eu(lordoO)) + riga("Contributi", eu(contrO)) + riga("IRPEF 2026 + addizionali", eu(taxO)) + riga("Netto (prima dei costi reali)", eu(nettoO + C), 1) +
          tot("Conviene", `${meglio} (+${eu(Math.abs(nettoF - nettoO - C))}/anno)`) + `<small class="ass-nota">IRPEF 2026: 23% fino a 28.000 €, 33% fino a 50.000 €, 43% oltre. Calcolo semplificato: non considera detrazioni, IVA (che nel forfettario non si applica) né minimali di artigiani e commercianti.</small>`;
      } },
    { id: "irpef", ic: "📊", nome: "IRPEF 2026", per: ["commercialista", "caf", "lavoro"],
      campi: [["imp", "Reddito imponibile (€)", "35000"], ["reg", "Addizionale regionale %", "1,73"], ["com", "Addizionale comunale %", "0,8"]],
      calc: (v) => { const r = n(v.imp), l = irpef(r), ar = (r * n(v.reg)) / 100, ac = (r * n(v.com)) / 100;
        return riga("23% fino a 28.000 €", eu(Math.min(r, 28000) * 0.23)) + riga("33% da 28.000 a 50.000 €", eu(Math.max(0, Math.min(r, 50000) - 28000) * 0.33)) + riga("43% oltre 50.000 €", eu(Math.max(0, r - 50000) * 0.43)) + riga("Imposta lorda", eu(l), 1) + riga("Addizionali", eu(ar + ac)) + tot("Totale prima delle detrazioni", eu(l + ar + ac)) + `<small class="ass-nota">Aliquota media ${pc(r ? ((l + ar + ac) / r) * 100 : 0)} · marginale ${marginale(r)}%. Le detrazioni (lavoro, familiari, spese) riducono l'imposta: usa l'assistente CAF per il calcolo completo.</small>`; } },
    { id: "ravvedimento", ic: "⏰", nome: "Ravvedimento operoso", per: ["commercialista", "caf"],
      campi: [["imp", "Imposta non versata (€)", "1000"], ["scad", "Scadenza originaria", "", "date"], ["pag", "Data in cui paghi", oggi(), "date"], ["fascia", "Se oltre 90 giorni: entro quale termine paghi?", "Entro la dichiarazione dell'anno della violazione", ["Entro la dichiarazione dell'anno della violazione", "Entro la dichiarazione dell'anno successivo", "Oltre"]]],
      calc: (v) => {
        if (!v.scad) return `<p class="ass-nota">Inserisci la scadenza originaria.</p>`;
        const imp = n(v.imp), g = Math.round((new Date(v.pag) - new Date(v.scad)) / 864e5);
        if (g <= 0) return `<p class="ass-nota">Pagamento nei termini: nessuna sanzione.</p>`;
        if (new Date(v.scad) < new Date("2024-09-01")) return `<p class="ass-err">Violazione prima del 1/9/2024: si applicano le vecchie sanzioni (base 30%). Questo calcolatore usa le regole nuove.</p>`;
        let s, et;
        if (g <= 14) { s = (12.5 / 15) * g / 10; et = `entro 14 giorni (${g} gg × 0,0833%)`; }
        else if (g <= 30) { s = 1.25; et = "dal 15° al 30° giorno"; }
        else if (g <= 90) { s = 12.5 / 9; et = "dal 31° al 90° giorno"; }
        else if (/anno della violazione/.test(v.fascia)) { s = 25 / 8; et = "oltre 90 giorni, entro la dichiarazione dell'anno"; }
        else if (/successivo/.test(v.fascia)) { s = 25 / 7; et = "entro la dichiarazione dell'anno successivo"; }
        else { s = 25 / 6; et = "oltre la dichiarazione dell'anno successivo"; }
        const san = (imp * s) / 100, it = interessiLegali(imp, v.scad, v.pag);
        return riga("Giorni di ritardo", g) + riga("Fascia", et) + riga(`Sanzione ridotta ${pc(s, 3)}`, eu(san)) + riga(`Interessi legali (${it.g} gg)`, eu(it.t)) + riga("Imposta", eu(imp)) + tot("Totale da versare (F24)", eu(imp + san + it.t)) + `<small class="ass-nota">Regole per violazioni dal 1/9/2024 (D.Lgs. 87/2024): sanzione base 25%, 12,5% entro 90 giorni. Interesse legale 2026: 1,6%. Sanzione e interessi vanno con i loro codici tributo.</small>`;
      } },
    { id: "interessi", ic: "📈", nome: "Interessi legali e moratori", per: ["avvocato", "commercialista", "caf", "notaio", "geometra", "ingegnere", "architetto"],
      campi: [["cap", "Capitale (€)", "5000"], ["da", "Dal", "", "date"], ["a", "Al", oggi(), "date"], ["tipo", "Tipo", "Legali", ["Legali", "Moratori transazioni commerciali (tasso BCE + 8 punti)"]], ["bce", "Tasso moratorio annuo % (se moratori)", "10,15"]],
      calc: (v) => { if (!v.da) return `<p class="ass-nota">Inserisci la data di inizio.</p>`;
        const c = n(v.cap), g = Math.max(0, Math.round((new Date(v.a) - new Date(v.da)) / 864e5));
        const i = /Legali/.test(v.tipo) ? interessiLegali(c, v.da, v.a).t : (c * n(v.bce) * g) / 36500;
        return riga("Giorni", g) + riga("Interessi", eu(i), 1) + tot("Capitale + interessi", eu(c + i)) + `<small class="ass-nota">${/Legali/.test(v.tipo) ? "Tassi legali annui applicati anno per anno (2024: 2,5% · 2025: 2% · 2026: 1,6%)." : "Interessi moratori D.Lgs. 231/2002: verifica il tasso del semestre pubblicato dal MEF."}</small>`; } },
    { id: "imu", ic: "🏠", nome: "IMU", per: ["commercialista", "caf", "geometra", "notaio"],
      campi: [["rendita", "Rendita catastale (€)", "800"], ["cat", "Categoria", "A (abitazioni, esclusa A/10)", Object.keys(COEFF_IMU)], ["aliq", "Aliquota del Comune (‰)", "10,6"], ["poss", "Quota di possesso %", "100"], ["mesi", "Mesi di possesso", "12"], ["princ", "Abitazione principale (non di lusso: esente)", "No", ["No", "Sì"]]],
      calc: (v) => { if (v.princ === "Sì" && /^A \(/.test(v.cat)) return `<p class="ass-nota">Abitazione principale non di lusso (A/2–A/7): IMU non dovuta. Per A/1, A/8, A/9 è dovuta con aliquota agevolata e detrazione di 200 €.</p>`;
        const base = n(v.rendita) * 1.05 * COEFF_IMU[v.cat], imu = (base * n(v.aliq)) / 1000 * (n(v.poss) / 100) * (n(v.mesi) / 12);
        return riga("Rendita rivalutata 5%", eu(n(v.rendita) * 1.05)) + riga(`Base imponibile (× ${COEFF_IMU[v.cat]})`, eu(base)) + riga("IMU annua", eu(imu), 1) + riga("Acconto (16 giugno)", eu(imu / 2)) + tot("Saldo (16 dicembre)", eu(imu / 2)) + `<small class="ass-nota">Controlla l'aliquota deliberata dal Comune sul sito del MEF (prospetto aliquote).</small>`; } },
    { id: "cedolare", ic: "🔑", nome: "Cedolare secca o IRPEF?", per: ["commercialista", "caf", "notaio"],
      campi: [["canone", "Canone annuo (€)", "7200"], ["altri", "Altri redditi imponibili del proprietario (€)", "30000"], ["tipo", "Contratto", "Libero (cedolare 21%)", ["Libero (cedolare 21%)", "Concordato (cedolare 10%)"]], ["add", "Addizionali % (IRPEF)", "2,5"]],
      calc: (v) => { const c = n(v.canone), conc = /Concordato/.test(v.tipo), altri = n(v.altri);
        const ced = c * (conc ? 0.1 : 0.21);
        const base = c * 0.95 * (conc ? 0.7 : 1), irp = irpef(altri + base) - irpef(altri) + (base * n(v.add)) / 100, reg = Math.max(67, c * (conc ? 0.7 : 1) * 0.02) / 2;
        return riga(`Cedolare secca ${conc ? "10" : "21"}%`, eu(ced)) + riga("IRPEF + addizionali sul canone", eu(irp)) + riga("Imposta di registro 2% (metà a carico del locatore, solo IRPEF)", eu(reg)) + tot("Conviene", ced < irp + reg ? `Cedolare (risparmi ${eu(irp + reg - ced)}/anno)` : `IRPEF (risparmi ${eu(ced - irp - reg)}/anno)`) + `<small class="ass-nota">Con la cedolare non si paga registro né bollo e il canone non si può aggiornare ISTAT. IRPEF calcolata sul 95% del canone${conc ? " ridotto del 30% (canone concordato)" : ""}.</small>`; } },
    { id: "cu", ic: "🏛️", nome: "Contributo unificato", per: ["avvocato"],
      campi: [["val", "Valore della causa (€)", "10000"], ["ind", "Valore", "Determinato", ["Determinato", "Indeterminabile", "Non dichiarato"]], ["grado", "Grado", "Primo grado", ["Primo grado", "Appello (+50%)", "Cassazione (doppio)"]], ["rid", "Procedimento", "Ordinario", ["Ordinario", "Speciale libro IV c.p.c. (es. decreto ingiuntivo): metà", "Esecuzione / lavoro: verifica le regole speciali"]]],
      calc: (v) => {
        const SC = [[1100, 43], [5200, 98], [26000, 237], [52000, 518], [260000, 759], [520000, 1214], [Infinity, 1686]];
        let base = v.ind === "Indeterminabile" ? 518 : v.ind === "Non dichiarato" ? 1686 : SC.find(([m]) => n(v.val) <= m)[1];
        const k = /Appello/.test(v.grado) ? 1.5 : /Cassazione/.test(v.grado) ? 2 : 1, r = /metà/.test(v.rid) ? 0.5 : 1;
        const cu = base * k * r;
        return riga("Scaglione (primo grado)", eu(base)) + (k !== 1 ? riga("Grado", "× " + String(k).replace(".", ",")) : "") + (r !== 1 ? riga("Riduzione", "metà") : "") + riga("Contributo unificato", eu(cu), 1) + riga("Anticipazione forfettaria (marca)", eu(27)) + tot("Totale all'iscrizione a ruolo", eu(cu + 27)) + `<small class="ass-nota">Scaglioni art. 13 D.P.R. 115/2002 (fino a 1.100 € 43 € · 5.200 € 98 € · 26.000 € 237 € · 52.000 € 518 € · 260.000 € 759 € · 520.000 € 1.214 € · oltre 1.686 €). Regole proprie per lavoro, famiglia, amministrativo e tributario.</small>`;
      } },
    { id: "termini", ic: "⏳", nome: "Termini processuali", per: ["avvocato", "perito"],
      campi: [["da", "Data di partenza (notifica, deposito, udienza)", oggi(), "date"], ["qta", "Durata", "30"], ["unita", "Unità", "giorni", ["giorni", "mesi", "anni"]], ["verso", "Direzione", "In avanti (es. termine per impugnare)", ["In avanti (es. termine per impugnare)", "A ritroso (es. giorni prima dell'udienza)"]], ["fer", "Sospensione feriale 1–31 agosto", "Sì", ["Sì", "No (es. lavoro, cautelari, urgenti)"]]],
      calc: (v) => {
        const avanti = /avanti/.test(v.verso), q = Math.round(n(v.qta)); let d = new Date(v.da + "T12:00:00"); if (isNaN(d)) return "";
        const inAgosto = (x) => x.getMonth() === 7;
        const FEST = (x) => { const F = ["01-01", "01-06", "04-25", "05-01", "06-02", "08-15", "11-01", "12-08", "12-25", "12-26"]; const y = x.getFullYear(), a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mese = Math.floor((h + l - 7 * m + 114) / 31), gio = ((h + l - 7 * m + 114) % 31) + 1; const pasquetta = new Date(y, mese - 1, gio + 1); return F.includes(x.toISOString().slice(5, 10)) || (x.getMonth() === pasquetta.getMonth() && x.getDate() === pasquetta.getDate()); };
        const fer = v.fer === "Sì";
        if (v.unita === "giorni") {
          let c = 0; while (c < q) { d.setDate(d.getDate() + (avanti ? 1 : -1)); if (fer && inAgosto(d)) continue; c++; }
        } else { const m = v.unita === "mesi" ? q : q * 12; d.setMonth(d.getMonth() + (avanti ? m : -m)); if (fer) { const da = new Date(v.da + "T12:00:00"); let ag = 0; for (let x = new Date(da); avanti ? x < d : x > d; x.setDate(x.getDate() + (avanti ? 1 : -1))) if (inAgosto(x)) ag++; d.setDate(d.getDate() + (avanti ? ag : -ag)); } }
        const orig = new Date(d); let spost = "";
        const nonLav = (x) => x.getDay() === 0 || x.getDay() === 6 || FEST(x);
        while (nonLav(d)) d.setDate(d.getDate() + (avanti ? 1 : -1));
        if (d.getTime() !== orig.getTime()) spost = `${orig.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })} è sabato o festivo: ${avanti ? "prorogato al primo giorno lavorativo successivo (art. 155 c.p.c.)" : "anticipato al giorno lavorativo precedente"}.`;
        return riga("Partenza", new Date(v.da + "T12:00:00").toLocaleDateString("it-IT")) + riga("Durata", `${q} ${v.unita}${fer ? " + sospensione feriale" : ""}`) + tot(avanti ? "Scadenza" : "Ultimo giorno utile", d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + (spost ? `<small class="ass-nota">${spost}</small>` : "") + `<small class="ass-nota">Il giorno di partenza non si conta. Verifica sempre il termine nel caso concreto (riti speciali, termini non sospesi).</small>`;
      } },
    { id: "compravendita", ic: "🏡", nome: "Imposte compravendita casa", per: ["notaio", "commercialista", "caf", "geometra"],
      campi: [["vend", "Venditore", "Privato", ["Privato", "Impresa con vendita esente IVA", "Impresa con IVA (costruttrice entro 5 anni o opzione)"]], ["prezzo", "Prezzo dichiarato (€)", "180000"], ["rendita", "Rendita catastale abitazione + pertinenze (€)", "650"], ["cat", "Categoria", "A/2 – A/7 (non di lusso)", ["A/2 – A/7 (non di lusso)", "A/1, A/8, A/9 (lusso)"]], ["prima", "Agevolazione prima casa", "Sì", ["Sì", "No"]], ["pv", "Acquirente persona fisica che usa il prezzo-valore", "Sì", ["Sì", "No"]]],
      calc: (v) => {
        const prezzo = n(v.prezzo), lusso = /^A\/1/.test(v.cat), prima = v.prima === "Sì" && !lusso, iva = /IVA \(/.test(v.vend);
        const valCat = n(v.rendita) * 1.05 * (prima ? 110 : 120);
        if (iva) { const a = prima ? 4 : lusso ? 22 : 10; return riga(`IVA ${a}%`, eu(prezzo * a / 100)) + riga("Registro", eu(200)) + riga("Ipotecaria", eu(200)) + riga("Catastale", eu(200)) + tot("Totale imposte", eu(prezzo * a / 100 + 600)) + `<small class="ass-nota">Con IVA il prezzo-valore non si applica: le imposte si calcolano sul prezzo.</small>`; }
        const base = v.pv === "Sì" && !lusso ? Math.max(valCat, 0) : prezzo, aliq = prima ? 2 : 9, reg = Math.max(1000, base * aliq / 100);
        return riga(v.pv === "Sì" && !lusso ? `Base imponibile: valore catastale (rendita × 1,05 × ${prima ? 110 : 120})` : "Base imponibile: prezzo", eu(base)) + riga(`Registro ${aliq}% (minimo 1.000 €)`, eu(reg)) + riga("Ipotecaria", eu(50)) + riga("Catastale", eu(50)) + tot("Totale imposte", eu(reg + 100)) + `<small class="ass-nota">Prezzo-valore (L. 266/2005): solo per abitazioni e pertinenze, acquirente persona fisica che non agisce nell'attività d'impresa, su richiesta in atto. ${prima ? "Prima casa: verifica i requisiti (residenza entro 18 mesi, nessun'altra casa nel Comune, nessuna agevolata in Italia salvo vendita entro 2 anni)." : ""} Esclusi onorario e spese del notaio.</small>`;
      } },
    { id: "successione", ic: "🕊️", nome: "Imposta di successione / donazione", per: ["notaio", "caf", "commercialista"],
      campi: [["tipo", "Atto", "Successione", ["Successione", "Donazione"]], ["quota", "Valore ricevuto da questo beneficiario (€)", "400000"], ["par", "Parentela con il defunto / donante", "Coniuge, figli, genitori (linea retta)", ["Coniuge, figli, genitori (linea retta)", "Fratelli e sorelle", "Altri parenti fino al 4° grado, affini", "Altri soggetti"]], ["dis", "Beneficiario con disabilità grave (L. 104/1992)", "No", ["No", "Sì"]], ["imm", "Di cui immobili: valore catastale (€)", "150000"], ["pc", "Agevolazione prima casa sugli immobili", "No", ["No", "Sì"]]],
      calc: (v) => {
        const T = { "Coniuge, figli, genitori (linea retta)": [4, 1e6], "Fratelli e sorelle": [6, 1e5], "Altri parenti fino al 4° grado, affini": [6, 0], "Altri soggetti": [8, 0] }[v.par];
        const fr = v.dis === "Sì" ? 1.5e6 : T[1], imp = Math.max(0, n(v.quota) - fr) * T[0] / 100, im = n(v.imm), pc = v.pc === "Sì";
        const ipo = im ? (pc ? 200 : im * 0.02) : 0, cat = im ? (pc ? 200 : im * 0.01) : 0;
        return riga(`Franchigia`, eu(fr)) + riga(`Imposta di ${v.tipo.toLowerCase()} ${T[0]}% sull'eccedenza`, eu(imp)) + (im ? riga(`Ipotecaria ${pc ? "(fissa)" : "2%"}`, eu(ipo)) + riga(`Catastale ${pc ? "(fissa)" : "1%"}`, eu(cat)) : "") + tot("Totale imposte", eu(imp + ipo + cat)) + `<small class="ass-nota">Aliquote e franchigie art. 7 D.Lgs. 346/1990 (4% oltre 1 milione per coniuge e linea retta, 6% oltre 100.000 € per fratelli, 6% e 8% senza franchigia). Dal 2026 le franchigie di donazioni e successioni si calcolano separatamente. In successione la dichiarazione va presentata entro 12 mesi; sono dovuti anche bollo e tributi speciali.</small>`;
      } },
    { id: "usufrutto", ic: "👴", nome: "Usufrutto e nuda proprietà", per: ["notaio", "caf", "commercialista", "geometra"],
      campi: [["val", "Valore della piena proprietà (€)", "200000"], ["eta", "Età dell'usufruttuario (anni compiuti)", "70"]],
      calc: (v) => {
        const e = n(v.eta), F = [[20, 95], [30, 90], [40, 85], [45, 80], [50, 75], [53, 70], [56, 65], [60, 60], [63, 55], [66, 50], [69, 45], [72, 40], [75, 35], [78, 30], [82, 25], [86, 20], [92, 15], [99, 10]];
        const p = (F.find(([m]) => e <= m) || [0, 10])[1], val = n(v.val);
        return riga("Percentuale usufrutto", p + "%") + riga("Valore usufrutto", eu(val * p / 100), 1) + tot("Valore nuda proprietà", eu(val * (100 - p) / 100)) + `<small class="ass-nota">Coefficienti 2026 (D.Lgs. 139/2024, confermati dal D.M. 24/12/2025, tasso di riferimento 2,5%). Per usufrutto a tempo determinato il calcolo è diverso.</small>`;
      } },
    { id: "plusvalenza", ic: "📈", nome: "Plusvalenza vendita immobile", per: ["notaio", "commercialista", "caf"],
      campi: [["vend", "Prezzo di vendita (€)", "220000"], ["acq", "Prezzo di acquisto o valore dichiarato in successione/donazione (€)", "180000"], ["spese", "Spese incrementative documentate e oneri di acquisto (€)", "10000"], ["anni", "Anni di possesso", "3"], ["princ", "Abitazione principale per la maggior parte del periodo", "No", ["No", "Sì"]], ["orig", "Provenienza", "Acquisto", ["Acquisto", "Successione", "Donazione (conta il possesso del donante)"]]],
      calc: (v) => {
        const pl = n(v.vend) - n(v.acq) - n(v.spese);
        if (/Successione/.test(v.orig)) return `<p class="ass-nota">Immobile ricevuto in successione: la plusvalenza non è tassata.</p>`;
        if (n(v.anni) > 5 || v.princ === "Sì") return riga("Plusvalenza", eu(Math.max(0, pl))) + tot("Imposta", "Non dovuta") + `<small class="ass-nota">Vendita dopo 5 anni dall'acquisto o casa adibita ad abitazione principale per la maggior parte del periodo: plusvalenza non tassata (art. 67 TUIR). Attenzione: regole diverse per immobili con interventi Superbonus.</small>`;
        if (pl <= 0) return tot("Plusvalenza", "Nessuna");
        return riga("Plusvalenza", eu(pl), 1) + tot("Imposta sostitutiva 26% (opzione in atto)", eu(pl * 0.26)) + `<small class="ass-nota">In alternativa tassazione IRPEF separata in dichiarazione. L'imposta sostitutiva si chiede al notaio, che la versa.</small>`;
      } },
    { id: "netto", ic: "💶", nome: "Da lordo a netto (dipendente)", per: ["lavoro", "commercialista", "caf"],
      campi: [["lordo", "Retribuzione lorda annua (€)", "30000"], ["mens", "Mensilità", "13", ["12", "13", "14"]], ["inps", "Contributi INPS a carico del lavoratore %", "9,19"], ["add", "Addizionali regionale + comunale %", "2,5"], ["fam", "Detrazioni per familiari a carico (€/anno, se note)", "0"]],
      calc: (v) => {
        const L = n(v.lordo), inps = L * n(v.inps) / 100, R = L - inps;
        let det = R <= 15000 ? 1955 : R <= 28000 ? 1910 + 1190 * (28000 - R) / 13000 : R <= 50000 ? 1910 * (50000 - R) / 22000 : 0;
        if (R > 25000 && R <= 35000) det += 65;
        let somma = 0, detCuneo = 0;
        if (R <= 8500) somma = L * 0.071; else if (R <= 15000) somma = L * 0.053; else if (R <= 20000) somma = L * 0.048; else if (R <= 32000) detCuneo = 1000; else if (R <= 40000) detCuneo = 1000 * (40000 - R) / 8000;
        const lorda = irpef(R), netta = Math.max(0, lorda - det - detCuneo - n(v.fam)), add = R * n(v.add) / 100, net = L - inps - netta - add + somma;
        return riga("Contributi INPS lavoratore", "- " + eu(inps)) + riga("Imponibile IRPEF", eu(R)) + riga("IRPEF lorda 2026", eu(lorda)) + riga("Detrazione lavoro dipendente", "- " + eu(det)) + (detCuneo ? riga("Ulteriore detrazione (taglio cuneo)", "- " + eu(detCuneo)) : "") + (n(v.fam) ? riga("Detrazioni familiari", "- " + eu(n(v.fam))) : "") + riga("IRPEF netta", "- " + eu(netta)) + riga("Addizionali", "- " + eu(add)) + (somma ? riga("Somma esente taglio cuneo", "+ " + eu(somma)) : "") + riga("Netto annuo", eu(net), 1) + tot(`Netto mensile (${v.mens} mensilità)`, eu(net / n(v.mens))) + `<small class="ass-nota">Stima: IRPEF 2026, detrazioni art. 13 TUIR e taglio del cuneo fiscale (L. 207/2024). Non considera trattamento integrativo, bonus, conguagli, ritenute addizionali in acconto e l'1% INPS oltre la prima fascia pensionabile.</small>`;
      } },
    { id: "costoaz", ic: "🏢", nome: "Costo aziendale del dipendente", per: ["lavoro", "commercialista"],
      campi: [["lordo", "Retribuzione lorda annua (€)", "30000"], ["inps", "Contributi INPS a carico azienda %", "30"], ["inail", "Tasso INAIL ‰ (edilizia spesso 60-130‰)", "60"], ["ce", "Cassa Edile / enti bilaterali % (0 se non edilizia)", "0"], ["ore", "Ore lavorabili annue", "1700"]],
      calc: (v) => { const L = n(v.lordo), inps = L * n(v.inps) / 100, inail = L * n(v.inail) / 1000, ce = L * n(v.ce) / 100, tfr = L / 13.5, tot2 = L + inps + inail + ce + tfr;
        return riga("Retribuzione lorda", eu(L)) + riga("Contributi INPS azienda", eu(inps)) + riga("Premio INAIL", eu(inail)) + (ce ? riga("Cassa Edile / bilaterali", eu(ce)) : "") + riga("Accantonamento TFR (lordo ÷ 13,5)", eu(tfr)) + riga("Costo annuo", eu(tot2), 1) + riga("Costo mensile (su 12)", eu(tot2 / 12)) + tot("Costo orario", eu(tot2 / (n(v.ore) || 1))) + `<small class="ass-nota">Percentuali indicative: dipendono da CCNL, settore, dimensione e agevolazioni (es. decontribuzioni). Il TFR è una quota accantonata, pagata alla cessazione.</small>`; } },
    { id: "tfr", ic: "🏦", nome: "TFR maturato", per: ["lavoro", "commercialista", "caf"],
      campi: [["ral", "Retribuzione annua utile (€)", "28000"], ["anni", "Anni di servizio", "8"], ["infl", "Inflazione media annua % (per la rivalutazione)", "2"]],
      calc: (v) => { const quota = n(v.ral) / 13.5, anni = Math.round(n(v.anni)), r = (1.5 + 0.75 * n(v.infl)) / 100; let f = 0; for (let i = 0; i < anni; i++) f = f * (1 + r) + quota - quota * 0.005;
        return riga("Quota annua (÷ 13,5)", eu(quota)) + riga(`Rivalutazione annua (1,5% + 75% inflazione)`, (r * 100).toLocaleString("it-IT", { maximumFractionDigits: 2 }) + "%") + tot(`TFR lordo dopo ${anni} anni`, eu(f)) + `<small class="ass-nota">Stima a retribuzione costante, al netto dello 0,50% (contributo FPLD). Il TFR è soggetto a tassazione separata e all'imposta sostitutiva del 17% sulla rivalutazione.</small>`; } },
    { id: "ferie", ic: "🏖️", nome: "Ferie e permessi maturati", per: ["lavoro"],
      campi: [["ferie", "Ferie annue (ore o giorni da CCNL)", "160"], ["perm", "Permessi / ROL annui (stessa unità)", "88"], ["mesi", "Mesi lavorati nell'anno", "11"], ["godf", "Ferie già godute", "40"], ["godp", "Permessi già goduti", "16"]],
      calc: (v) => { const m = Math.min(12, n(v.mesi)) / 12, mf = n(v.ferie) * m, mp = n(v.perm) * m, f2 = (x) => x.toLocaleString("it-IT", { maximumFractionDigits: 1 });
        return riga("Ferie maturate", f2(mf)) + riga("Ferie residue", f2(mf - n(v.godf)), 1) + riga("Permessi maturati", f2(mp)) + tot("Permessi residui", f2(mp - n(v.godp))) + `<small class="ass-nota">Maturazione in dodicesimi. Le ferie (minimo 4 settimane) vanno godute almeno 2 settimane nell'anno e il resto entro 18 mesi; non sono monetizzabili salvo cessazione.</small>`; } },
    { id: "iva", ic: "➗", nome: "Scorporo e aggiunta IVA", per: ["commercialista", "caf", "geometra", "ingegnere", "architetto", "perito", "avvocato", "lavoro", "sicurezza", "notaio"],
      campi: [["imp", "Importo (€)", "1220"], ["aliq", "Aliquota IVA", "22", ["22", "10", "5", "4"]], ["modo", "L'importo è", "IVA inclusa", ["IVA inclusa", "IVA esclusa"]]],
      calc: (v) => { const x = n(v.imp), a = n(v.aliq); const imp = v.modo === "IVA inclusa" ? x / (1 + a / 100) : x; return riga("Imponibile", eu(imp)) + riga(`IVA ${a}%`, eu((imp * a) / 100)) + tot("Totale", eu(imp * (1 + a / 100))); } },
    { id: "scadenze", ic: "📅", nome: "Scadenzario fiscale", per: ["commercialista", "caf", "lavoro"],
      campi: [["giorni", "Mostra le scadenze dei prossimi giorni", "60", ["30", "60", "120", "365"]]],
      calc: (v) => { const L = scadenze(n(v.giorni)); return L.length ? L.map((s) => `<div><span>${s.d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" })}</span><span style="text-align:right">${esc(s.t)}</span></div>`).join("") + `<small class="ass-nota">Scadenze ordinarie, spostate al primo giorno lavorativo se cadono di sabato o festivo. Verifica sempre eventuali proroghe nel calendario dell'Agenzia delle Entrate.</small>` : `<p class="ass-nota">Nessuna scadenza nel periodo.</p>`; } },
  ];
  // scadenze ordinarie ricorrenti
  function lavorativo(d) { const F = ["01-01", "01-06", "04-25", "05-01", "06-02", "08-15", "11-01", "12-08", "12-25", "12-26"]; while (d.getDay() === 0 || d.getDay() === 6 || F.includes(d.toISOString().slice(5, 10))) d.setDate(d.getDate() + 1); return d; }
  function scadenze(gg) {
    const out = [], ora = new Date(); ora.setHours(0, 0, 0, 0); const fine = new Date(ora.getTime() + gg * 864e5);
    for (let y = ora.getFullYear(); y <= fine.getFullYear(); y++) {
      const add = (m, d, t) => { const x = lavorativo(new Date(Date.UTC(y, m - 1, d, 12))); if (x >= ora && x <= fine) out.push({ d: x, t }); };
      for (let m = 1; m <= 12; m++) add(m, 16, "F24: ritenute dipendenti e autonomi, IVA mensile, contributi INPS");
      add(3, 16, "Saldo IVA anno precedente · invio CU"); add(4, 30, "Dichiarazione IVA annuale");
      add(5, 16, "IVA 1° trimestre (trimestrali)"); add(8, 20, "IVA 2° trimestre (trimestrali)"); add(11, 16, "IVA 3° trimestre (trimestrali)");
      add(5, 31, "LIPE 1° trimestre"); add(9, 30, "LIPE 2° trimestre · invio 730"); add(11, 30, "LIPE 3° trimestre · 2° acconto imposte sui redditi e INPS");
      add(6, 16, "IMU acconto"); add(12, 16, "IMU saldo"); add(6, 30, "Saldo e 1° acconto imposte sui redditi (Redditi PF)"); add(7, 31, "Saldo e 1° acconto con maggiorazione 0,4%");
      add(10, 31, "Invio Redditi PF/SC e IRAP · invio 770"); add(12, 27, "Acconto IVA");
      for (let m = 1; m <= 12; m++) add(m, new Date(y, m, 0).getDate(), "UniEmens (flusso contributivo del mese precedente)");
      add(2, 16, "Autoliquidazione INAIL"); add(3, 16, "Consegna CU ai dipendenti");
    }
    return out.sort((a, b) => a.d - b.d);
  }
  const salvati = () => { try { return JSON.parse(localStorage.getItem("calc_val") || "{}"); } catch { return {}; } };
  function render(fig) {
    const S = salvati(), lista = CALC.filter((c) => !fig || c.per.includes(fig)), aperto = window._calcAperto || (lista[0] || {}).id;
    return `<div class="ass-st-top"><b>🧮 Calcolatori</b></div><div class="ass-fig">${lista.map((c) => `<button class="chip${c.id === aperto ? " on" : ""}" data-calc-ap="${c.id}">${c.ic} ${esc(c.nome)}</button>`).join("")}</div>` +
      lista.filter((c) => c.id === aperto).map((c) => { const v = Object.assign(Object.fromEntries(c.campi.map((f) => [f[0], f[2]])), S[c.id] || {}); return `<div class="ass-nuova" data-calcbox="${c.id}"><div class="ass-griglia">${c.campi.map(([k, l, def, opz]) => `<label class="ass-campo"><small>${esc(l)}</small>${Array.isArray(opz) ? `<select data-cf="${k}">${opz.map((o) => `<option${o === v[k] ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>` : `<input data-cf="${k}" ${opz === "date" ? 'type="date"' : 'inputmode="decimal"'} value="${esc(v[k] || "")}">`}</label>`).join("")}</div></div><div class="ass-scheda ass-tot" data-calc-out="${c.id}">${c.calc(v)}</div>`; }).join("") +
      `<p class="ass-nota">Calcoli fatti sul telefono, senza IA e senza costi. Sono strumenti di stima: per gli adempimenti verifica sempre i valori ufficiali.</p>`;
  }
  function ricalcola(box) {
    const c = CALC.find((x) => x.id === box.dataset.calcbox); if (!c) return;
    const v = {}; box.querySelectorAll("[data-cf]").forEach((i) => (v[i.dataset.cf] = i.value));
    const S = salvati(); S[c.id] = v; try { localStorage.setItem("calc_val", JSON.stringify(S)); } catch {}
    const out = document.querySelector(`[data-calc-out="${c.id}"]`); if (out) out.innerHTML = c.calc(v);
  }
  document.addEventListener("input", (e) => { const b = e.target.closest && e.target.closest("[data-calcbox]"); if (b) ricalcola(b); });
  document.addEventListener("change", (e) => { const b = e.target.closest && e.target.closest("[data-calcbox]"); if (b) ricalcola(b); });
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-calc-ap]"); if (a) { window._calcAperto = a.dataset.calcAp; if (window.aggiornaStudio) window.aggiornaStudio(); } });
  window.CALCOLI = { render, CALC, scadenze };
})();
