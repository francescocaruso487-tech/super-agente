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

  // tecnici: materiali (λ W/mK indicativi UNI 10351), limiti U DM 26/06/2015 App. B (dal 2021)
  const MATS = ["— nessuno —", "Intonaco calce-cemento (0,90)", "Intonaco di gesso (0,35)", "Mattone pieno (0,72)", "Blocco in laterizio forato (0,25)", "Blocco alleggerito porizzato (0,18)", "Tufo (0,63)", "Pietra calcarea (1,70)", "Calcestruzzo armato (2,30)", "Calcestruzzo alleggerito (0,40)", "Massetto in sabbia-cemento (1,40)", "Cartongesso (0,21)", "Legno di abete (0,13)", "EPS (0,035)", "EPS grafitato (0,031)", "XPS (0,034)", "Lana di roccia (0,036)", "Lana di vetro (0,035)", "Fibra di legno (0,040)", "Sughero (0,040)", "Poliuretano PIR (0,024)"];
  const lam = (m) => { const x = /\(([\d,]+)\)/.exec(m || ""); return x ? n(x[1]) : 0; };
  const f2 = (x, d) => (x || 0).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d });
  const RSUP = { "Parete verso esterno": [0.13, 0.04, "pareti"], "Copertura (flusso verso l'alto)": [0.10, 0.04, "coperture"], "Pavimento verso esterno (flusso verso il basso)": [0.17, 0.04, "pavimenti"], "Pavimento su vano non riscaldato": [0.17, 0.17, "pavimenti"] };
  const LIMU = { pareti: { A: 0.40, B: 0.40, C: 0.36, D: 0.32, E: 0.28, F: 0.26 }, coperture: { A: 0.32, B: 0.32, C: 0.32, D: 0.26, E: 0.24, F: 0.22 }, pavimenti: { A: 0.42, B: 0.42, C: 0.38, D: 0.32, E: 0.29, F: 0.28 }, finestre: { A: 3.0, B: 3.0, C: 2.0, D: 1.8, E: 1.4, F: 1.0 } };
  const CATQ = { "A – residenziale": [2.0, 0.7, 0.5, 0.3], "A – scale e balconi": [4.0, 0.7, 0.5, 0.3], "B1 – uffici non aperti al pubblico": [2.0, 0.7, 0.5, 0.3], "B2 – uffici aperti al pubblico": [3.0, 0.7, 0.5, 0.3], "C1 – scuole, ristoranti": [3.0, 0.7, 0.7, 0.6], "C2 – cinema, chiese, tribune": [4.0, 0.7, 0.7, 0.6], "C3 – musei, palestre, ambienti senza ostacoli": [5.0, 0.7, 0.7, 0.6], "D1 – negozi": [4.0, 0.7, 0.7, 0.6], "E1 – magazzini, archivi": [6.0, 1.0, 0.9, 0.8], "F – rimesse (veicoli ≤ 30 kN)": [2.5, 0.7, 0.7, 0.6], "H – coperture accessibili per sola manutenzione": [0.5, 0, 0, 0] };
  const IPE = { "IPE 100": [34.2, 171], "IPE 120": [53.0, 318], "IPE 140": [77.3, 541], "IPE 160": [109, 869], "IPE 180": [146, 1317], "IPE 200": [194, 1943], "IPE 220": [252, 2772], "IPE 240": [324, 3892], "IPE 270": [429, 5790], "IPE 300": [557, 8356] };
  const PORTATA = { "1,5 mm²": 17.5, "2,5 mm²": 24, "4 mm²": 32, "6 mm²": 41, "10 mm²": 57, "16 mm²": 76, "25 mm²": 101, "35 mm²": 125 };

  const CALC = [
    { id: "fattura", ic: "🧾", nome: "Fattura del professionista", per: ["commercialista", "caf", "geometra", "ingegnere", "architetto", "perito", "avvocato", "lavoro", "sicurezza", "notaio"],
      campi: [["compenso", "Compenso (€)", "1000"], ["regime", "Regime", "Ordinario", ["Ordinario", "Forfettario"]], ["cassa", "Contributo integrativo", "Cassa professionale 4%", ["Cassa professionale 4%", "Cassa professionale 5%", "Cassa professionale 2%", "Rivalsa INPS 4% (gestione separata)", "Nessuno"]], ["rit", "Cliente sostituto d'imposta (ritenuta 20%)", "Sì", ["Sì", "No"]]],
      calc: (v) => {
        const c = n(v.compenso), forf = v.regime === "Forfettario", inps = /INPS/.test(v.cassa), cp = /5%/.test(v.cassa) ? 5 : /2%/.test(v.cassa) ? 2 : /Nessuno/.test(v.cassa) ? 0 : 4;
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
    { id: "ravvedimento", ic: "⏰", nome: "Ravvedimento operoso", per: ["commercialista", "caf", "geometra"],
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
      campi: [["rendita", "Rendita catastale (€)", "800"], ["cat", "Categoria", "A (abitazioni, esclusa A/10)", Object.keys(COEFF_IMU)], ["aliq", "Aliquota del Comune (‰)", "10,6"], ["poss", "Quota di possesso %", "100"], ["mesi", "Mesi di possesso", "12"], ["princ", "Abitazione principale (non di lusso: esente)", "No", ["No", "Sì"]], ["rid", "Riduzione", "Nessuna", ["Nessuna", "Comodato a figli o genitori (base −50%)", "Inagibile o inabitabile (base −50%)", "Immobile storico vincolato (base −50%)", "Affitto a canone concordato (imposta −25%)"]]],
      calc: (v) => { if (v.princ === "Sì" && /^A \(/.test(v.cat)) return `<p class="ass-nota">Abitazione principale non di lusso (A/2–A/7): IMU non dovuta. Per A/1, A/8, A/9 è dovuta con aliquota agevolata e detrazione di 200 €.</p>`;
        const r50 = /base −50%/.test(v.rid || ""), r25 = /−25%/.test(v.rid || ""), base = n(v.rendita) * 1.05 * COEFF_IMU[v.cat] * (r50 ? 0.5 : 1), imu = (base * n(v.aliq)) / 1000 * (n(v.poss) / 100) * (n(v.mesi) / 12) * (r25 ? 0.75 : 1);
        return riga("Rendita rivalutata 5%", eu(n(v.rendita) * 1.05)) + riga(`Base imponibile (× ${COEFF_IMU[v.cat]}${r50 ? ", ridotta del 50%" : ""})`, eu(base)) + (r25 ? riga("Riduzione canone concordato", "−25%") : "") + riga("IMU annua", eu(imu), 1) + riga("Acconto (16 giugno)", eu(imu / 2)) + tot("Saldo (16 dicembre)", eu(imu / 2)) + `<small class="ass-nota">Controlla l'aliquota deliberata dal Comune sul sito del MEF (prospetto aliquote). Dal saldo di dicembre 2027 il calcolo arriverà precompilato sulla piattaforma IMU del MEF (con F24 o PagoPA e avviso su app IO): usa questo calcolo per verificarlo. Le riduzioni hanno condizioni precise (comodato registrato, inagibilità accertata, ecc.).</small>`; } },
    { id: "imurend", ic: "🔍", nome: "IMU precompilata: quanto costa una rendita sbagliata", per: ["geometra", "caf", "commercialista", "notaio", "perito"],
      campi: [["att", "Rendita oggi in catasto (€)", "980"], ["giusta", "Rendita corretta dopo verifica o DOCFA (€)", "820"], ["cat", "Categoria", "A (abitazioni, esclusa A/10)", Object.keys(COEFF_IMU)], ["aliq", "Aliquota del Comune (‰)", "10,6"], ["poss", "Quota di possesso %", "100"], ["anni", "Anni da considerare", "5"]],
      calc: (v) => { const k = COEFF_IMU[v.cat], f = (r) => n(r) * 1.05 * k * n(v.aliq) / 1000 * n(v.poss) / 100, a = f(v.att), g = f(v.giusta), d = a - g, A = n(v.anni) || 1;
        return riga("IMU annua con la rendita in catasto", eu(a)) + riga("IMU annua con la rendita corretta", eu(g)) + riga(d >= 0 ? "Paghi in più ogni anno" : "Paghi in meno ogni anno", eu(Math.abs(d)), 1) + tot(`Su ${f2(A, 0)} anni`, eu(Math.abs(d) * A))
          + `<small class="ass-nota">${d > 0 ? "La rendita in catasto è più alta del dovuto: con la precompilata il conto partirà da lì. Valuta DOCFA di variazione (stato dei luoghi diverso) o istanza di correzione in autotutela all'Agenzia delle Entrate-Territorio, poi controlla che la piattaforma recepisca il nuovo dato." : d < 0 ? "La rendita in catasto è più bassa di quella corretta: se l'immobile è cambiato (ampliamenti, frazionamenti, cambi d'uso) l'aggiornamento catastale è obbligatorio e il Comune può accertare la differenza con sanzioni: meglio regolarizzare prima." : "Nessuna differenza."} Calcolo: rendita × 1,05 × ${k} × aliquota × quota. La precompilata debutta con il saldo di dicembre 2027: fino ad allora si calcola e si paga come sempre.</small>`; } },
    { id: "affbrevi", ic: "🧳", nome: "Affitti brevi: regime, tasse e sicurezza", per: ["commercialista", "caf", "geometra", "notaio", "condominio", "valutatore"],
      campi: [["unita", "Unità in affitto breve nello stesso anno", "2", ["1", "2", "3 o più"]], ["inc1", "Incassi lordi dell'unità 1 nell'anno (€)", "12000"], ["inc2", "Incassi lordi dell'unità 2 (€, 0 se non c'è)", "8000"], ["port", "Quota incassata tramite portali o intermediari %", "100"], ["mq", "Superficie dell'unità più grande (mq)", "90"], ["piani", "Piani dell'unità", "1"], ["gas", "Impianti a gas", "Sì", ["Sì", "No"]]],
      calc: (v) => { const i1 = n(v.inc1), i2 = /^1$/.test(v.unita) ? 0 : n(v.inc2), est = Math.max(Math.ceil((n(v.mq) || 1) / 200), Math.max(1, Math.round(n(v.piani) || 1)));
        const sic = riga("Estintori portatili (1 ogni 200 mq o frazione, min. 1 per piano)", f2(est, 0)) + riga("Rilevatori gas e monossido di carbonio", v.gas === "Sì" ? "obbligatori" : "non servono (nessun impianto a gas)");
        const adem = `<small class="ass-nota">Sempre: CIN dalla BDSR del Ministero del Turismo, esposto fuori dall'edificio e in ogni annuncio (senza CIN 800–8.000 €; non esposto 500–5.000 €) · Alloggiati Web in Questura · imposta di soggiorno · dati ISTAT.</small>`;
        if (/3/.test(v.unita)) return `<p class="ass-nota"><b>Attività d'impresa</b> per legge dal terzo appartamento nello stesso anno (L. 178/2020 art. 1 c. 595, mod. L. 199/2025): servono partita IVA e SCIA al SUAP (se manca 2.000–10.000 €); niente cedolare secca, si va con regime forfettario o ordinario. Non si usa il modulo nazionale per i non imprenditori.</p>` + sic + adem;
        const alto = Math.max(i1, i2), basso = Math.min(i1, i2), c21 = alto * 0.21, c26 = basso * 0.26, tt = c21 + c26, rit = (i1 + i2) * (n(v.port) / 100) * 0.21;
        return riga("Cedolare 21% sull'unità che incassa di più", eu(c21)) + (basso ? riga("Cedolare 26% sull'altra unità", eu(c26)) : "") + riga("Cedolare secca totale", eu(tt), 1) + riga("Ritenuta 21% già trattenuta da portali e intermediari", "− " + eu(rit)) + tot(tt - rit >= 0 ? "Da versare in dichiarazione" : "A credito in dichiarazione", eu(Math.abs(tt - rit))) + sic
          + `<p class="ass-nota">Fino a due unità resti <b>privato</b>: comunicazione di inizio attività al Comune o al SUAP con il nuovo modulo nazionale (Accordo Conferenza Unificata 122/CU, GU 26/11/2026). La cedolare si calcola sui canoni lordi, senza dedurre commissioni e spese; il 21% va scelto per una sola unità: conviene metterlo su quella che incassa di più. Confronta con l'IRPEF nello strumento «Cedolare secca o IRPEF?».</p>` + adem; } },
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
    { id: "trasmittanza", ic: "🧱", nome: "Trasmittanza U e verifica (stratigrafia)", per: ["ingegnere", "architetto", "geometra", "perito"],
      campi: [["tipo", "Struttura", "Parete verso esterno", Object.keys(RSUP)], ["zona", "Zona climatica", "C", ["A", "B", "C", "D", "E", "F"]],
        ["m1", "Strato 1 (interno)", "Intonaco calce-cemento (0,90)", MATS], ["s1", "Spessore 1 (cm)", "1,5"],
        ["m2", "Strato 2", "Blocco in laterizio forato (0,25)", MATS], ["s2", "Spessore 2 (cm)", "30"],
        ["m3", "Strato 3", "EPS (0,035)", MATS], ["s3", "Spessore 3 (cm)", "8"],
        ["m4", "Strato 4", "Intonaco calce-cemento (0,90)", MATS], ["s4", "Spessore 4 (cm)", "1,5"],
        ["m5", "Strato 5 (esterno)", "— nessuno —", MATS], ["s5", "Spessore 5 (cm)", "0"]],
      calc: (v) => {
        const [rsi, rse, kl] = RSUP[v.tipo] || RSUP["Parete verso esterno"]; let R = rsi + rse, righe = "";
        for (let i = 1; i <= 5; i++) { const l = lam(v["m" + i]), s = n(v["s" + i]) / 100; if (!l || !s) continue; const r = s / l; R += r; righe += riga(`${String(v["m" + i]).replace(/ \(.*/, "")} · ${n(v["s" + i]).toLocaleString("it-IT")} cm`, "R " + f2(r, 3)); }
        const U = 1 / R, lim = (LIMU[kl] || LIMU.pareti)[v.zona], ok = U <= lim, manca = ok ? 0 : (1 / lim - R) * 0.035 * 100;
        return riga("Resistenze superficiali Rsi + Rse", f2(rsi + rse, 2)) + righe + riga("Resistenza totale R (m²K/W)", f2(R, 3)) + tot("Trasmittanza U (W/m²K)", f2(U, 3)) +
          riga(`Limite riqualificazione zona ${v.zona} (dal 2021)`, f2(lim, 2)) + riga("Esito", ok ? "✅ verificata" : "❌ non verificata", 1) +
          (ok ? "" : riga("Isolante EPS da aggiungere (circa)", Math.ceil(manca) + " cm")) +
          `<small class="ass-nota">Calcolo UNI EN ISO 6946 senza ponti termici né intercapedini d'aria; λ indicativi (UNI 10351): usa quelli dichiarati dal produttore. Limiti DM 26/06/2015, Appendice B (interventi su edifici esistenti); per bonus e nuove costruzioni valgono limiti diversi.</small>`;
      } },
    { id: "finestra", ic: "🪟", nome: "Trasmittanza serramento Uw", per: ["ingegnere", "architetto", "geometra", "perito"],
      campi: [["L", "Larghezza (m)", "1,20"], ["H", "Altezza (m)", "1,40"], ["t", "Larghezza vista telaio (cm)", "11"], ["ug", "Ug vetro (W/m²K)", "1,1"], ["uf", "Uf telaio (W/m²K)", "1,3"], ["psi", "ψg distanziatore (W/mK)", "0,06"], ["zona", "Zona climatica", "C", ["A", "B", "C", "D", "E", "F"]]],
      calc: (v) => { const L = n(v.L), H = n(v.H), t = n(v.t) / 100, Aw = L * H, Lg = Math.max(0, L - 2 * t), Hg = Math.max(0, H - 2 * t), Ag = Lg * Hg, Af = Aw - Ag, lg = 2 * (Lg + Hg), Uw = Aw ? (Ag * n(v.ug) + Af * n(v.uf) + lg * n(v.psi)) / Aw : 0, lim = LIMU.finestre[v.zona];
        return riga("Area vetro / telaio (m²)", f2(Ag, 2) + " / " + f2(Af, 2)) + riga("Perimetro vetro (m)", f2(lg, 2)) + tot("Uw (W/m²K)", f2(Uw, 2)) + riga(`Limite riqualificazione zona ${v.zona}`, f2(lim, 2)) + riga("Esito", Uw <= lim ? "✅ verificata" : "❌ non verificata", 1) + `<small class="ass-nota">UNI EN ISO 10077-1, serramento a un'anta. Per gli incentivi i limiti di Uw sono più severi.</small>`; } },
    { id: "zonacl", ic: "🌡️", nome: "Zona climatica e accensione impianti", per: ["ingegnere", "architetto", "geometra", "perito"],
      campi: [["gg", "Gradi giorno del Comune (DPR 412/93)", "1306"]],
      calc: (v) => { const g = n(v.gg), z = g <= 600 ? "A" : g <= 900 ? "B" : g <= 1400 ? "C" : g <= 2100 ? "D" : g <= 3000 ? "E" : "F", acc = { A: "1 dic – 15 mar · 6 ore/giorno", B: "1 dic – 31 mar · 8 ore", C: "15 nov – 31 mar · 10 ore", D: "1 nov – 15 apr · 12 ore", E: "15 ott – 15 apr · 14 ore", F: "nessuna limitazione" };
        return tot("Zona climatica", z) + riga("Periodo e ore di accensione", acc[z]) + riga("Limite U pareti (riqualificazione)", f2(LIMU.pareti[z], 2)) + riga("Limite U coperture", f2(LIMU.coperture[z], 2)) + riga("Limite Uw finestre", f2(LIMU.finestre[z], 2)) + `<small class="ass-nota">Periodi DPR 74/2013 (i Comuni possono modificarli con ordinanza). I gradi giorno sono nell'allegato A del DPR 412/93.</small>`; } },
    { id: "dispersioni", ic: "🔥", nome: "Potenza termica del locale", per: ["ingegnere", "perito", "architetto", "geometra"],
      campi: [["ti", "Temperatura interna (°C)", "20"], ["te", "Temperatura esterna di progetto (°C)", "2"], ["ap", "Pareti verso esterno (m²)", "30"], ["up", "U pareti", "0,8"], ["af", "Finestre (m²)", "4"], ["uf", "Uw finestre", "2,8"], ["ac", "Solaio/copertura disperdente (m²)", "0"], ["uc", "U solaio", "0,8"], ["vol", "Volume del locale (m³)", "60"], ["ric", "Ricambi d'aria (vol/h)", "0,5"]],
      calc: (v) => { const dT = n(v.ti) - n(v.te), qp = n(v.ap) * n(v.up) * dT, qf = n(v.af) * n(v.uf) * dT, qc = n(v.ac) * n(v.uc) * dT, qv = 0.34 * n(v.ric) * n(v.vol) * dT, Q = (qp + qf + qc) * 1.1 + qv;
        return riga("ΔT di progetto", dT + " °C") + riga("Pareti", Math.round(qp) + " W") + riga("Finestre", Math.round(qf) + " W") + (qc ? riga("Solaio/copertura", Math.round(qc) + " W") : "") + riga("+10% ponti termici", Math.round((qp + qf + qc) * 0.1) + " W") + riga("Ventilazione (0,34·n·V·ΔT)", Math.round(qv) + " W") + tot("Potenza da installare", Math.round(Q) + " W") + riga("Radiatore in alluminio (~120 W a elemento)", Math.ceil(Q / 120) + " elementi") + `<small class="ass-nota">Metodo semplificato tipo UNI EN 12831 per dimensionare corpi scaldanti. Temperatura esterna di progetto dalla UNI 10349 per il tuo Comune.</small>`; } },
    { id: "neve", ic: "❄️", nome: "Carico neve in copertura (NTC 2018)", per: ["ingegnere", "architetto", "geometra"],
      campi: [["zona", "Zona neve", "III", ["I-Alpina", "I-Mediterranea", "II", "III"]], ["as", "Quota del sito s.l.m. (m)", "100"], ["alfa", "Inclinazione falda (°)", "20"], ["ce", "Esposizione CE", "1,0 normale", ["0,9 battuta dai venti", "1,0 normale", "1,1 riparata"]]],
      calc: (v) => { const a = n(v.as), Z = { "I-Alpina": [1.5, 1.39, 728], "I-Mediterranea": [1.5, 1.35, 602], "II": [1.0, 0.85, 481], "III": [0.6, 0.51, 481] }[v.zona] || [0.6, 0.51, 481], qsk = a <= 200 ? Z[0] : Z[1] * (1 + (a / Z[2]) ** 2), al = n(v.alfa), mu = al <= 30 ? 0.8 : al < 60 ? 0.8 * (60 - al) / 30 : 0, CE = n(String(v.ce).split(" ")[0]), qs = mu * qsk * CE;
        return riga("Carico di riferimento qsk", f2(qsk, 2) + " kN/m²") + riga("Coefficiente di forma μ1", f2(mu, 2)) + riga("CE · Ct", f2(CE, 2) + " · 1,00") + tot("Carico neve qs (su proiezione orizzontale)", f2(qs, 2) + " kN/m²") + `<small class="ass-nota">NTC 2018 §3.4 e Circolare 2019, falda singola senza accumuli. Verifica la zona del tuo Comune nella tabella delle province (§3.4.2).</small>`; } },
    { id: "combinazioni", ic: "⚖️", nome: "Combinazioni di carico SLU / SLE", per: ["ingegnere", "architetto", "geometra"],
      campi: [["g1", "G1 permanenti strutturali (kN/m²)", "3,2"], ["g2", "G2 permanenti non strutturali (kN/m²)", "2,0"], ["cat", "Categoria d'uso", Object.keys(CATQ)[0], Object.keys(CATQ)], ["neve", "Neve qs (kN/m², 0 se solaio interno)", "0"], ["inf", "Interasse o larghezza di influenza (m)", "1"]],
      calc: (v) => { const [qk, p0, p1, p2] = CATQ[v.cat], g1 = n(v.g1), g2 = n(v.g2), ns = n(v.neve), i = n(v.inf) || 1,
          slu = Math.max(1.3 * g1 + 1.5 * g2 + 1.5 * qk + 1.5 * 0.5 * ns, 1.3 * g1 + 1.5 * g2 + 1.5 * ns + 1.5 * p0 * qk), rara = g1 + g2 + qk + 0.5 * ns, freq = g1 + g2 + p1 * qk, qp = g1 + g2 + p2 * qk;
        return riga("Sovraccarico variabile qk", f2(qk, 2) + " kN/m²") + tot("SLU (γG1 1,3 · γG2 1,5 · γQ 1,5)", f2(slu, 2) + " kN/m² → " + f2(slu * i, 2) + " kN/m") + riga("SLE rara", f2(rara, 2) + " kN/m² → " + f2(rara * i, 2) + " kN/m") + riga("SLE frequente", f2(freq, 2) + " kN/m²") + riga("SLE quasi permanente", f2(qp, 2) + " kN/m²") + `<small class="ass-nota">NTC 2018 §2.5.3 e tab. 3.1.II / 2.5.I (ψ0 neve 0,5 sotto 1000 m). Usa i valori in kN/m come carico della trave.</small>`; } },
    { id: "trave", ic: "📏", nome: "Verifica trave appoggiata", per: ["ingegnere", "architetto", "geometra"],
      campi: [["mat", "Materiale", "Legno C24", ["Legno C24", "Lamellare GL24h", "Acciaio S275 (IPE)"]], ["L", "Luce (m)", "4,5"], ["qu", "Carico SLU (kN/m)", "9"], ["qe", "Carico SLE rara (kN/m)", "6,5"], ["b", "Base sezione legno (cm)", "16"], ["h", "Altezza sezione legno (cm)", "28"], ["ipe", "Profilo IPE (se acciaio)", "IPE 200", Object.keys(IPE)]],
      calc: (v) => { const L = n(v.L), qu = n(v.qu), qe = n(v.qe), M = qu * L * L / 8, V = qu * L / 2, acc = /Acciaio/.test(v.mat); let s = "", ok = true, I, E;
        if (acc) { const [W, Ix] = IPE[v.ipe]; I = Ix * 1e4; E = 210000; const sig = M * 1e6 / (W * 1e3), fyd = 275 / 1.05; ok = sig <= fyd; s = riga("Tensione σ = M/W", f2(sig, 1) + " MPa") + riga("Resistenza fyd = 275/1,05", f2(fyd, 1) + " MPa"); }
        else { const lam = /GL/.test(v.mat), b = n(v.b) * 10, h = n(v.h) * 10, W = b * h * h / 6; I = b * h ** 3 / 12; E = lam ? 11500 : 11000; const fm = 0.8 * 24 / (lam ? 1.45 : 1.5), fv = 0.8 * (lam ? 3.5 : 4.0) / (lam ? 1.45 : 1.5), sig = M * 1e6 / W, tau = 1.5 * V * 1e3 / (0.67 * b * h); ok = sig <= fm && tau <= fv;
          s = riga("Flessione σ / fm,d", f2(sig, 1) + " / " + f2(fm, 1) + " MPa") + riga("Taglio τ / fv,d (kcr 0,67)", f2(tau, 2) + " / " + f2(fv, 2) + " MPa"); }
        const fr = I ? 5 * qe * (L * 1000) ** 4 / (384 * E * I) : 0, flim = L * 1000 / 250, okf = fr <= flim;
        return riga("Momento max qL²/8", f2(M, 2) + " kNm") + riga("Taglio max qL/2", f2(V, 2) + " kN") + s + riga("Freccia / limite L/250", f2(fr, 1) + " / " + f2(flim, 1) + " mm") + tot("Esito", ok && okf ? "✅ verificata" : "❌ non verificata") + `<small class="ass-nota">Predimensionamento NTC 2018: legno kmod 0,8 (media durata, classe di servizio 1-2), freccia istantanea senza viscosità; acciaio in campo elastico senza instabilità flesso-torsionale. Non sostituisce la relazione di calcolo.</small>`; } },
    { id: "cavo", ic: "🔌", nome: "Caduta di tensione e sezione cavo", per: ["perito", "ingegnere"],
      campi: [["sist", "Sistema", "Monofase 230 V", ["Monofase 230 V", "Trifase 400 V"]], ["P", "Potenza (kW)", "3"], ["cos", "cos φ", "0,9"], ["L", "Lunghezza linea (m)", "25"], ["S", "Sezione rame", "2,5 mm²", Object.keys(PORTATA)]],
      calc: (v) => { const tri = /Tri/.test(v.sist), V = tri ? 400 : 230, P = n(v.P) * 1000, cs = n(v.cos) || 1, I = P / ((tri ? Math.sqrt(3) : 1) * V * cs), S = n(v.S), dv = (tri ? Math.sqrt(3) : 2) * n(v.L) * I * 0.0225 * cs / S, pct = dv / V * 100, Iz = PORTATA[v.S];
        let cons = Object.keys(PORTATA).find((k) => { const s = n(k); return PORTATA[k] >= I && (tri ? Math.sqrt(3) : 2) * n(v.L) * I * 0.0225 * cs / s / V * 100 <= 4; });
        return riga("Corrente di impiego Ib", f2(I, 1) + " A") + riga("Portata indicativa Iz", Iz + " A " + (I <= Iz ? "✅" : "❌")) + tot("Caduta di tensione", f2(dv, 1) + " V · " + f2(pct, 2) + "%") + riga("Limite consigliato CEI 64-8", "4% " + (pct <= 4 ? "✅" : "❌"), 1) + riga("Sezione minima che verifica entrambe", cons || "oltre 35 mm²") + `<small class="ass-nota">Formula resistiva (ρ rame 0,0225 Ω·mm²/m a regime). Portate per cavi PVC in tubo, 2-3 conduttori carichi a 30 °C: correggi per posa, temperatura e raggruppamento (CEI-UNEL 35024).</small>`; } },
    { id: "agriind", ic: "🌾", nome: "Zona agricola: quanto si può costruire", per: ["agronomo", "geometra", "architetto"],
      campi: [["sup", "Superficie dei terreni usati per il calcolo (m²)", "30000"], ["ir", "Indice per la residenza (m³/m²)", "0,03"], ["ia", "Indice per annessi agricoli (m³/m² o m²/m²)", "0,10"], ["tipoa", "L'indice annessi è in", "m³/m²", ["m³/m²", "m²/m²"]], ["esr", "Residenza già esistente (m³)", "0"], ["esa", "Annessi già esistenti (m³ o m²)", "0"], ["h", "Altezza media degli annessi (m)", "4"]],
      calc: (v) => { const S = n(v.sup), vr = S * n(v.ir), va = S * n(v.ia), mq = v.tipoa === "m²/m²", resr = Math.max(vr - n(v.esr), 0), resa = Math.max(va - n(v.esa), 0), hh = n(v.h) || 3;
        return riga("Superficie del fondo", f2(S / 10000, 2) + " ha") + riga("Residenza possibile", f2(vr, 0) + " m³") + riga("Residenza ancora disponibile", f2(resr, 0) + ` m³ (circa ${f2(resr / 3, 0)} m² con altezza 3 m)`, 1)
          + riga("Annessi possibili", f2(va, 0) + (mq ? " m²" : " m³")) + tot("Annessi ancora disponibili", mq ? f2(resa, 0) + " m²" : `${f2(resa, 0)} m³ (circa ${f2(resa / hh, 0)} m² con altezza ${f2(hh, 1)} m)`)
          + `<small class="ass-nota">Indici, lotto minimo e chi può costruire li decide il PUC/PRG del Comune con le norme regionali: verifica le norme tecniche. I terreni usati per il calcolo di solito restano asserviti.</small>`; } },
    { id: "fvcer", ic: "⚡", nome: "Fotovoltaico e CER: produzione e incentivo", per: ["energia", "ingegnere", "commercialista"],
      campi: [["kwp", "Potenza dell'impianto (kWp)", "6"], ["prod", "Produzione per kWp all'anno (kWh, Campania circa 1300-1450)", "1350"], ["auto", "Autoconsumo fisico (%)", "35"], ["cond", "Quota condivisa nella CER del restante (%)", "50"], ["tip", "Tariffa premio CER (€/MWh, dal simulatore GSE)", "110"], ["prezzo", "Prezzo dell'energia in bolletta (€/kWh)", "0,25"], ["rid", "Prezzo di ritiro dell'energia immessa (€/kWh)", "0,10"], ["costo", "Costo dell'impianto (€/kWp)", "1500"]],
      calc: (v) => { const P = n(v.kwp), E = P * n(v.prod), au = E * n(v.auto) / 100, imm = E - au, cd = imm * n(v.cond) / 100;
        const risp = au * n(v.prezzo), vend = imm * n(v.rid), inc = cd / 1000 * n(v.tip), tot1 = risp + vend + inc, inv = P * n(v.costo);
        return riga("Produzione annua", f2(E, 0) + " kWh", 1) + riga("Autoconsumo fisico", f2(au, 0) + " kWh · risparmio " + eu(risp)) + riga("Energia immessa in rete", f2(imm, 0) + " kWh · ritiro " + eu(vend)) + riga("Energia condivisa nella CER", f2(cd, 0) + " kWh · incentivo " + eu(inc))
          + riga("Beneficio totale annuo", eu(tot1)) + riga("Costo dell'impianto", eu(inv)) + tot("Rientro dell'investimento", tot1 ? f2(inv / tot1, 1) + " anni" : "—")
          + `<small class="ass-nota">Stima semplice senza manutenzione, calo di rendimento e tasse. La tariffa premio dipende da potenza, zona e prezzo dell'energia: prendila dal simulatore del GSE. L'incentivo CER vale per impianti nuovi secondo le regole del GSE.</small>`; } },
    { id: "quorum", ic: "🏢", nome: "Assemblea di condominio: quorum e maggioranze", per: ["condominio", "avvocato", "geometra"],
      campi: [["tot", "Condomini in tutto (teste)", "20"], ["pres", "Condomini presenti o delegati", "12"], ["mpres", "Millesimi presenti", "640"], ["conv", "Convocazione", "Seconda", ["Prima", "Seconda"]], ["tipo", "Cosa si vota", "Manutenzione straordinaria di notevole entità", ["Ordinaria amministrazione", "Manutenzione straordinaria di notevole entità", "Nomina o revoca dell'amministratore", "Innovazioni (art. 1120 c.1)", "Risparmio energetico, barriere architettoniche (art. 1120 c.2)", "Superbonus e lavori art. 119 DL 34/2020"]], ["fav", "Favorevoli (teste)", "8"], ["mfav", "Millesimi favorevoli", "520"]],
      calc: (v) => { const T = n(v.tot), P = n(v.pres), MP = n(v.mpres), F = n(v.fav), MF = n(v.mfav), prima = v.conv === "Prima";
        const cost = prima ? P > T / 2 && MP >= 2000 / 3 : P >= T / 3 && MP >= 1000 / 3;
        const req = { "Ordinaria amministrazione": [prima ? 500 : 1000 / 3, "intervenuti"], "Manutenzione straordinaria di notevole entità": [500, "intervenuti"], "Nomina o revoca dell'amministratore": [500, "intervenuti"], "Innovazioni (art. 1120 c.1)": [2000 / 3, "intervenuti"], "Risparmio energetico, barriere architettoniche (art. 1120 c.2)": [500, "intervenuti"], "Superbonus e lavori art. 119 DL 34/2020": [1000 / 3, "intervenuti"] }[v.tipo] || [500, "intervenuti"];
        const okTeste = F > P / 2, okMill = MF >= req[0] - 1e-9, ok = cost && okTeste && okMill;
        return riga("Assemblea validamente costituita", cost ? "✅ sì" : `❌ no: in ${prima ? "prima convocazione servono più della metà dei condomini e 2/3 dei millesimi (667)" : "seconda convocazione servono 1/3 dei condomini e 1/3 dei millesimi (334)"}`, 1)
          + riga("Maggioranza richiesta", `maggioranza degli intervenuti (${Math.floor(P / 2) + 1} su ${P}) e almeno ${f2(Math.ceil(req[0]), 0)} millesimi`) + riga("Voti favorevoli", `${F} teste, ${f2(MF, 0)} millesimi`)
          + tot("Delibera", ok ? "✅ approvata" : "❌ non approvata") + `<small class="ass-nota">Art. 1136 c.c. (e art. 119 c. 9-bis DL 34/2020 per il superbonus). Alcune decisioni hanno regole speciali (es. unanimità per modificare le tabelle in certi casi): verifica con l'avvocato. Il verbale va inviato agli assenti, che hanno 30 giorni per impugnare.</small>`; } },
    { id: "rumore", ic: "🔊", nome: "Rumore: somma, distanza e limiti", per: ["acustica", "ambiente", "sicurezza", "ingegnere"],
      campi: [["liv", "Livelli delle sorgenti (dB), separati da ;", "72; 75; 68"], ["r1", "Distanza a cui sono misurati (m)", "1"], ["r2", "Distanza del recettore (m)", "20"], ["classe", "Classe acustica del recettore", "III", ["I", "II", "III", "IV", "V", "VI"]], ["res", "Rumore residuo al recettore (dB(A))", "48"]],
      calc: (v) => { const L = String(v.liv || "").split(/[;\n]+/).map((x) => n(x)).filter((x) => x > 0); if (!L.length) return `<p class="ass-nota">Scrivi i livelli, es. «72; 75; 68».</p>`;
        const tot1 = 10 * Math.log10(L.reduce((s, x) => s + Math.pow(10, x / 10), 0)), att = n(v.r1) && n(v.r2) > n(v.r1) ? 20 * Math.log10(n(v.r2) / n(v.r1)) : 0, alR = tot1 - att;
        const amb = n(v.res) ? 10 * Math.log10(Math.pow(10, alR / 10) + Math.pow(10, n(v.res) / 10)) : alR, lim = { I: [50, 40], II: [55, 45], III: [60, 50], IV: [65, 55], V: [70, 60], VI: [70, 70] }[v.classe], diff = n(v.res) ? amb - n(v.res) : 0;
        return riga("Somma delle sorgenti", f2(tot1, 1) + " dB") + riga("Attenuazione per la distanza", "− " + f2(att, 1) + " dB") + riga("Livello della sorgente al recettore", f2(alR, 1) + " dB(A)") + riga("Rumore ambientale (sorgente + residuo)", f2(amb, 1) + " dB(A)", 1)
          + riga(`Limiti di immissione classe ${v.classe}`, `${lim[0]} dB(A) giorno · ${lim[1]} dB(A) notte`) + tot("Verifica", amb <= lim[1] ? "✅ entro i limiti di giorno e di notte" : amb <= lim[0] ? "⚠️ entro il limite di giorno, oltre quello di notte" : "❌ oltre i limiti")
          + (n(v.res) ? riga("Differenziale", `${f2(diff, 1)} dB (limite 5 di giorno, 3 di notte, dentro le abitazioni dove si applica)`) : "")
          + `<small class="ass-nota">Somma energetica dei livelli; attenuazione da sorgente puntiforme in campo libero (20·log r2/r1), senza ostacoli, terreno e aria. Limiti assoluti di immissione DPCM 14/11/1997 tab. C. Stima di prima approssimazione: la valutazione la firma il tecnico competente in acustica.</small>`; } },
    { id: "rischioarch", ic: "🏺", nome: "Rischio archeologico per un'opera", per: ["archeologo", "architetto", "ingegnere", "geometra"],
      campi: [["pot", "Potenziale archeologico dell'area", "Medio", ["Nullo", "Basso", "Medio", "Alto"]], ["prof", "Profondità degli scavi (m)", "2,5"], ["quota", "Profondità a cui si trovano i livelli antichi noti (m, se si sa)", "1,5"], ["rim", "Terreno già rimaneggiato in profondità?", "No", ["No", "In parte", "Sì, completamente"]], ["vinc", "Area vincolata o di interesse archeologico", "No", ["No", "Sì"]]],
      calc: (v) => { const P = { Nullo: 0, Basso: 1, Medio: 2, Alto: 3 }[v.pot], pr = n(v.prof), q = n(v.quota), inter = q ? (pr >= q ? 1 : pr >= q * 0.7 ? 0.5 : 0) : pr > 1 ? 1 : 0.5, rim = { No: 1, "In parte": 0.6, "Sì, completamente": 0.2 }[v.rim];
        let r = P * inter * rim + (v.vinc === "Sì" ? 1 : 0); const liv = r >= 2.2 ? "🔴 alto" : r >= 1.2 ? "🟠 medio" : r > 0.3 ? "🟡 basso" : "🟢 nullo o molto basso";
        const az = r >= 2.2 ? "saggi preventivi o scavi stratigrafici prima dei lavori, poi sorveglianza" : r >= 1.2 ? "sorveglianza archeologica continua durante gli scavi, eventuali saggi" : r > 0.3 ? "sorveglianza nelle fasi di scavo più profonde" : "nessuna misura particolare, salvo prescrizioni della Soprintendenza";
        return riga("Interferenza scavi / livelli antichi", inter === 1 ? "piena" : inter ? "possibile" : "improbabile") + tot("Rischio per l'opera", liv) + riga("Misure da proporre", az)
          + `<small class="ass-nota">Indicazione orientativa per impostare la verifica preventiva: il rischio lo motiva l'archeologo abilitato e lo valuta la Soprintendenza. Se trovi reperti: denuncia entro 24 ore (art. 90 D.Lgs. 42/2004).</small>`; } },
    { id: "caricoinc", ic: "🔥", nome: "Carico di incendio specifico (Codice prevenzione incendi)", per: ["antincendio", "ingegnere", "sicurezza"],
      campi: [["mat", "Materiali: kg e potere calorifico MJ/kg, uno per riga o separati da ;", "legno 4000 17,5; carta 1500 16,7; plastica 800 40"], ["area", "Superficie lorda del compartimento (m²)", "400"], ["m", "Fattore di partecipazione m (0,8 per i solidi)", "0,8"], ["dq2", "Rischio di attività (δq2)", "II (1,00)", ["I (0,80)", "II (1,00)", "III (1,20)"]], ["dn", "Misure di protezione δn (prodotto dei fattori)", "1"]],
      calc: (v) => { const R = String(v.mat || "").split(/[;\n]+/).map((r) => { const z = r.trim().replace(/,/g, ".").match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/); return z ? [Number(z[1]), Number(z[2])] : null; }).filter(Boolean);
        const A = n(v.area); if (!R.length || !A) return `<p class="ass-nota">Scrivi i materiali come «legno 4000 17,5» (kg e MJ/kg) e la superficie.</p>`;
        const Q = R.reduce((s, [kg, H]) => s + kg * H * n(v.m), 0), qf = Q / A, dq1 = A < 500 ? 1 : A < 1000 ? 1.2 : A < 2500 ? 1.4 : A < 5000 ? 1.6 : A < 10000 ? 1.8 : 2, dq2 = Number((/\(([\d,]+)\)/.exec(v.dq2) || [0, "1"])[1].replace(",", ".")), qfd = qf * dq1 * dq2 * (n(v.dn) || 1);
        const cl = qfd <= 200 ? "nessun requisito" : qfd <= 300 ? "15" : qfd <= 450 ? "30" : qfd <= 600 ? "45" : qfd <= 900 ? "60" : qfd <= 1200 ? "90" : qfd <= 1800 ? "120" : qfd <= 2400 ? "180" : "240";
        return riga("Carico di incendio totale", f2(Q, 0) + " MJ") + riga("Carico specifico qf", f2(qf, 1) + " MJ/m²") + riga("δq1 (superficie)", f2(dq1, 2)) + riga("δq2 · δn", `${f2(dq2, 2)} · ${f2(n(v.dn) || 1, 2)}`) + riga("Carico specifico di progetto qf,d", f2(qfd, 1) + " MJ/m²", 1)
          + tot("Classe minima di resistenza al fuoco (livello III)", cl === "nessun requisito" ? cl : cl + " minuti")
          + `<small class="ass-nota">DM 3/8/2015, capitolo S.2: qf = Σ(gi·Hi·mi·ψi)/A con ψ = 1; qf,d = δq1·δq2·δn·qf; tabella S.2-3 per il livello di prestazione III. Valori indicativi: verifica i poteri calorifici dei materiali reali e il livello di prestazione richiesto.</small>`; } },
    { id: "scaddig", ic: "💻", nome: "Scadenze digitali: firma, PEC, CNS", per: ["digitale", "commercialista", "privacy"],
      campi: [["firma", "Scadenza firma digitale (gg/mm/aaaa)", "15/03/2027"], ["pec", "Scadenza PEC (gg/mm/aaaa)", "30/06/2027"], ["cns", "Scadenza CNS o certificato di autenticazione (gg/mm/aaaa)", ""], ["dom", "Dominio del sito o dell'email (gg/mm/aaaa)", ""]],
      calc: (v) => { const oggi = new Date(), d = (s) => { const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(String(s || "").trim()); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
        const L = [["Firma digitale", v.firma], ["PEC", v.pec], ["CNS / autenticazione", v.cns], ["Dominio", v.dom]].map(([k, s]) => [k, d(s)]).filter((x) => x[1]);
        if (!L.length) return `<p class="ass-nota">Inserisci almeno una data.</p>`;
        return L.map(([k, dt]) => { const g = Math.ceil((dt - oggi) / 864e5); return riga(k, `${dt.toLocaleDateString("it-IT")} · ${g < 0 ? "⚠️ scaduta" : g <= 60 ? `🟠 tra ${g} giorni: rinnova ora` : `🟢 tra ${g} giorni`}`); }).join("")
          + `<small class="ass-nota">Rinnova la firma digitale prima della scadenza: dopo, i documenti firmati non sono validi e serve un nuovo dispositivo. Aggiungi le date al calendario dai Compiti della pratica.</small>`; } },
    { id: "stimamca", ic: "🏠", nome: "Stima per confronto e per reddito", per: ["valutatore", "perito", "geometra", "notaio"],
      campi: [["sup", "Superficie commerciale dell'immobile (m²)", "95"], ["comp", "Comparabili: prezzo e m², uno per riga o separati da ;", "120000 80; 165000 110; 140000 92"], ["agg", "Correzione per differenze (stato, piano, posizione) in %", "-5"], ["canone", "Canone annuo netto ottenibile (€, facoltativo)", "6600"], ["saggio", "Saggio di capitalizzazione (%)", "4,5"]],
      calc: (v) => { const C = String(v.comp || "").split(/[;\n]+/).map((r) => r.trim().replace(/\./g, "").replace(",", ".").split(/\s+/).map(Number)).filter((x) => x.length >= 2 && x[0] > 0 && x[1] > 0);
        const S = n(v.sup); let h = "";
        if (C.length) { const u = C.map(([p, m]) => p / m), med = u.reduce((s, x) => s + x, 0) / u.length, corr = med * (1 + n(v.agg) / 100), val = corr * S;
          h += riga("Prezzi unitari dei comparabili", u.map((x) => f2(x, 0)).join(" · ") + " €/m²") + riga("Media", eu(med) + "/m²") + riga("Corretto per le differenze", eu(corr) + "/m²") + riga("Valore per confronto", eu(Math.round(val / 1000) * 1000), 1); }
        if (n(v.canone) && n(v.saggio)) h += riga("Valore per capitalizzazione", eu(Math.round(n(v.canone) / (n(v.saggio) / 100) / 1000) * 1000));
        return (h || `<p class="ass-nota">Inserisci almeno un comparabile «prezzo m²» o canone e saggio.</p>`) + `<small class="ass-nota">Media semplificata: nel metodo MCA completo si fanno aggiustamenti per ogni caratteristica (superficie, piano, stato, servizi) con prezzi marginali. Usa compravendite reali recenti della stessa zona, non annunci.</small>`; } },
    { id: "vseq", ic: "🪨", nome: "Vs,eq e categoria di sottosuolo (NTC 2018)", per: ["geologo", "ingegnere"],
      campi: [["strati", "Strati dall'alto: spessore (m) e Vs (m/s), uno per riga o separati da ;", "2 160; 8 280; 15 450; 10 900"], ["top", "Categoria topografica", "T1", ["T1", "T2", "T3", "T4"]], ["ag", "ag/g del sito (facoltativo)", "0,18"], ["f0", "F0 (facoltativo)", "2,4"], ["tc", "Tc* in secondi (facoltativo)", "0,35"]],
      calc: (v) => {
        const S = String(v.strati || "").split(/[;\n]+/).map((r) => r.trim().replace(",", ".").split(/[\s,/]+/).map(Number)).filter((x) => x.length >= 2 && x[0] > 0 && x[1] > 0);
        if (!S.length) return `<p class="ass-nota">Scrivi gli strati come «spessore Vs», es. «3 180; 12 320; 20 800».</p>`;
        let z = 0, H = 0, somma = 0, sub = null;
        for (const [h, vs] of S) { if (vs >= 800) { sub = z; break; } const dh = Math.min(h, 30 - z); if (dh > 0) { somma += dh / vs; H += dh; } z += h; if (z >= 30) break; }
        const vseq = Math.round((sub === 0 ? S[0][1] : H ? H / somma : 0) * 10) / 10, cop = sub != null ? sub : null;
        let cat = sub === 0 ? "A" : vseq >= 800 ? "A" : sub != null && sub <= 30 && vseq < 800 && vseq >= 100 ? (vseq < 360 ? "E" : "B") : vseq >= 360 ? "B" : vseq >= 180 ? "C" : vseq >= 100 ? "D" : "—";
        const ag = n(v.ag), F0 = n(v.f0), tc = n(v.tc), x = F0 * ag, St = { T1: 1, T2: 1.2, T3: 1.2, T4: 1.4 }[v.top] || 1;
        const lim = (a, b, c) => Math.min(Math.max(a, b), c);
        const SsCc = { A: [1, 1], B: [lim(1.4 - 0.4 * x, 1, 1.2), 1.1 * Math.pow(tc, -0.2)], C: [lim(1.7 - 0.6 * x, 1, 1.5), 1.05 * Math.pow(tc, -0.33)], D: [lim(2.4 - 1.5 * x, 0.9, 1.8), 1.25 * Math.pow(tc, -0.5)], E: [lim(2 - 1.1 * x, 1, 1.6), 1.15 * Math.pow(tc, -0.4)] }[cat];
        let h = riga("Vs,eq", vseq ? f2(vseq, 0) + " m/s" : "—", 1) + riga("Profondità usata (H)", cop === 0 ? "roccia affiorante" : cop != null && cop <= 30 ? `${f2(cop, 1)} m (substrato con Vs ≥ 800 m/s)` : "30 m") + tot("Categoria di sottosuolo", cat);
        if (ag && F0 && tc && SsCc) h += riga("Ss (stratigrafica)", f2(SsCc[0], 3)) + riga("Cc", f2(SsCc[1], 3)) + riga("St (topografica " + v.top + ")", f2(St, 2)) + riga("S = Ss × St", f2(SsCc[0] * St, 3)) + riga("Accelerazione massima attesa", f2(SsCc[0] * St * ag, 3) + " g");
        return h + `<small class="ass-nota">NTC 2018 par. 3.2.2 (Tab. 3.2.II, 3.2.IV, 3.2.V). Vs,eq = H / Σ(hi/Vs,i) fino al substrato (Vs ≥ 800 m/s) o fino a 30 m. Categoria E: valori come C o D ma substrato entro 30 m. ag, F0 e Tc* vengono dal reticolo di pericolosità per lo stato limite scelto. Se i terreni non rientrano nelle categorie (es. liquefacibili, argille molto soffici) serve l'analisi di risposta sismica locale.</small>`;
      } },
    { id: "cattop", ic: "⛰️", nome: "Pendenza e categoria topografica", per: ["geologo", "ingegnere", "geometra"],
      campi: [["dz", "Dislivello (m)", "12"], ["dx", "Distanza in orizzontale (m)", "40"], ["pos", "Dove sorge l'opera", "Su un pendio", ["Su un pendio", "In cresta o sulla sommità di un rilievo"]], ["hr", "Altezza del rilievo (m)", "40"]],
      calc: (v) => { const dz = n(v.dz), dx = n(v.dx), i = dx ? Math.atan(dz / dx) * 180 / Math.PI : 90, cresta = /cresta/.test(v.pos), hr = n(v.hr);
        const cat = i <= 15 ? "T1" : cresta ? (i <= 30 ? "T3" : "T4") : "T2", st = { T1: 1, T2: 1.2, T3: 1.2, T4: 1.4 }[cat];
        return riga("Inclinazione", f2(i, 1) + "° · " + f2(dx ? dz / dx * 100 : 0, 1) + "%") + tot("Categoria topografica", cat) + riga("Coefficiente St (in sommità)", f2(st, 1)) + (hr && hr < 30 && cat !== "T1" ? riga("Nota", "rilievi sotto 30 m di altezza: le NTC consentono di considerare T1") : "")
          + `<small class="ass-nota">NTC 2018 Tab. 3.2.III e 3.2.V: T1 superficie pianeggiante o pendii fino a 15°; T2 pendii oltre 15°; T3 rilievi con cresta stretta e pendenza 15–30°; T4 rilievi con cresta stretta e pendenza oltre 30°. St varia linearmente da 1 alla base al valore massimo in sommità.</small>`; } },
    { id: "ritlav", ic: "⏱️", nome: "Lavori pubblici in ritardo? Tempo, avanzamento e penali", per: ["geometra", "ingegnere", "architetto", "costruttore", "avvocato", "privacy"],
      campi: [["inizio", "Data di consegna/inizio lavori (gg/mm/aaaa)", "01/03/2026"], ["fine", "Fine lavori da contratto (gg/mm/aaaa)", "31/12/2026"], ["sal", "Lavori eseguiti (% dall'ultimo SAL o dalla piattaforma)", "40"], ["importo", "Importo netto contrattuale (€)", "500000"], ["pen", "Penale giornaliera da contratto (‰, tra 0,5 e 1,5)", "1"], ["al", "Data di riferimento (vuoto = oggi)", ""]],
      calc: (v) => { const D = (t) => { const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(String(t || "").trim()); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
        const ini = D(v.inizio), fin = D(v.fine), oggi = D(v.al) || new Date(); oggi.setHours(0, 0, 0, 0);
        if (!ini || !fin || fin <= ini) return `<p class="ass-nota">Scrivi inizio e fine lavori nel formato gg/mm/aaaa (la fine dopo l'inizio).</p>`;
        const g = (a, b) => Math.round((b - a) / 864e5), durata = g(ini, fin), pass = Math.max(0, g(ini, oggi)), sal = Math.min(100, Math.max(0, n(v.sal))), pt = Math.min(100, pass / durata * 100);
        const stima = sal > 0 ? new Date(ini.getTime() + (pass / (sal / 100)) * 864e5) : null, rit = stima ? g(fin, stima) : null;
        const imp = n(v.importo), pm = n(v.pen) || 1, giorniRit = Math.max(0, g(fin, oggi)), maxPen = imp * 0.1, penOggi = Math.min(maxPen, imp * pm / 1000 * giorniRit), giorniTetto = Math.ceil(100 / pm);
        const stato = sal >= 100 ? "✅ lavori finiti" : sal >= pt - 5 ? "🟢 in linea con i tempi" : sal >= pt - 20 ? "🟠 in ritardo moderato" : "🔴 in forte ritardo";
        return riga("Tempo contrattuale trascorso", pc(pt, 0)) + riga("Lavori eseguiti", pc(sal, 0)) + riga("Andamento", stato, 1)
          + (stima && sal < 100 ? riga("Fine stimata a questo ritmo", stima.toLocaleDateString("it-IT") + (rit > 0 ? ` (+${rit} giorni)` : "")) : "")
          + (giorniRit && sal < 100 ? riga("Giorni oltre la fine contrattuale", giorniRit) + riga(`Penali maturate (${f2(pm, 1)}‰ al giorno)`, eu(penOggi), 1) : "")
          + riga("Tetto penali (10% dell'importo netto)", eu(maxPen)) + tot("Tetto raggiunto dopo", `${giorniTetto} giorni di ritardo`)
          + `<small class="ass-nota">Penali per il ritardo: tra 0,5‰ e 1,5‰ al giorno dell'importo netto, al massimo il 10% (art. 126 D.Lgs. 36/2023 come modificato dal D.Lgs. 209/2024); oltre il 10% il ritardo è grave inadempimento e la stazione appaltante può risolvere il contratto. Le proroghe e le sospensioni legittime spostano la fine lavori: controlla i verbali. Stima lineare, orientativa: confrontala con il cronoprogramma.</small>`; } },
    { id: "scuolaed", ic: "🏫", nome: "Edificio scolastico: cosa controllare e quando devono risponderti", per: ["privacy", "ingegnere", "architetto", "geometra", "sicurezza", "avvocato"],
      campi: [["anno", "Anno di costruzione (circa)", "1975"], ["zona", "Zona sismica del Comune", "2", ["1", "2", "3", "4"]], ["agib", "Agibilità", "Non so", ["Sì", "No", "Non so"]], ["cpi", "Antincendio (CPI o SCIA)", "Non so", ["Sì", "No", "Non so"]], ["sism", "Verifica di vulnerabilità sismica", "Non so", ["Sì", "No", "Non so"]], ["lav", "Lavori sulla piattaforma «Edilizia in un clic»", "In corso", ["Nessuno", "Non avviati", "In corso", "Conclusi"]], ["ritardo", "Fine lavori prevista già passata?", "No", ["No", "Sì"]], ["inviata", "Data di invio della richiesta (gg/mm/aaaa)", ""]],
      calc: (v) => { const anno = n(v.anno), z = +v.zona, chiedi = [], punti = [];
        if (v.agib !== "Sì") { chiedi.push("certificato di agibilità"); punti.push(2); }
        if (v.cpi !== "Sì") { chiedi.push("certificato o SCIA antincendio"); punti.push(2); }
        if (v.sism !== "Sì" && z <= 2) { chiedi.push("verifica di vulnerabilità sismica"); punti.push(anno && anno < 1984 ? 3 : 2); } else if (v.sism !== "Sì") { chiedi.push("verifica di vulnerabilità sismica"); punti.push(1); }
        if (/corso|Non avviati/.test(v.lav)) chiedi.push("cronoprogramma e stato di avanzamento");
        if (v.ritardo === "Sì") { chiedi.push("motivi del ritardo e nuova data di fine lavori"); punti.push(1); }
        if (v.lav === "Conclusi") chiedi.push("collaudo e certificato di regolare esecuzione");
        const pt = punti.reduce((s, x) => s + x, 0), liv = pt >= 6 ? "🔴 alta: chiedi subito i documenti" : pt >= 3 ? "🟠 media: verifica entro il prossimo trimestre" : "🟢 bassa: tieni d'occhio la piattaforma";
        const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(String(v.inviata || "").trim()); let sc = "";
        if (m) { const d = new Date(+m[3], +m[2] - 1, +m[1] + 30), oggi = new Date(); sc = riga("Risposta dovuta entro", d.toLocaleDateString("it-IT") + (d < oggi ? " ⚠️ scaduto: chiedi il riesame al RPCT" : "")); }
        return riga("Priorità", liv, 1) + riga("Edificio", (anno ? (anno < 1984 ? "costruito prima delle norme sismiche moderne" : "costruito dopo il 1984") : "anno non indicato") + ` · zona sismica ${z}`) + chiedi.map((x, i) => riga(i ? "" : "Cosa chiedere", x)).join("") + sc
          + tot("Prossimo passo", "modello «Richiesta di accesso civico sull'edificio scolastico»")
          + `<small class="ass-nota">Indicazione orientativa, non è una valutazione di sicurezza: quella spetta all'ente proprietario e ai suoi tecnici. Accesso civico: risposta entro 30 giorni (D.Lgs. 33/2013, art. 5). Se un dato manca sulla piattaforma non significa che il documento non esista.</small>`; } },
    { id: "recupero", ic: "🏚️", nome: "Recuperare o costruire? Costo per alloggio accessibile", per: ["geometra", "ingegnere", "architetto", "valutatore", "costruttore", "finanza"],
      campi: [["sup", "Superficie lorda dell'immobile da recuperare (mq)", "1200"], ["mqa", "Superficie media per alloggio (mq)", "75"], ["crec", "Costo di recupero (€/mq)", "1100"], ["cnew", "Costo di nuova costruzione (€/mq)", "1800"], ["area", "Costo dell'area per costruire nuovo (€)", "300000"], ["canone", "Canone accessibile (€/mq al mese)", "6"], ["gest", "Spese di gestione, manutenzione e sfitto (% del canone)", "25"]],
      calc: (v) => { const S = n(v.sup), A = Math.max(1, Math.floor(S / (n(v.mqa) || 1))), rec = S * n(v.crec), nuo = S * n(v.cnew) + n(v.area), can = S * n(v.canone) * 12, net = can * (1 - n(v.gest) / 100);
        const anni = (c) => net > 0 ? f2(c / net, 1) + " anni" : "—";
        return riga("Alloggi ricavabili", f2(A, 0)) + riga("Costo del recupero", eu(rec)) + riga("…per alloggio", eu(rec / A), 1) + riga("Costo del nuovo (con l'area)", eu(nuo)) + riga("…per alloggio", eu(nuo / A), 1)
          + riga("Canoni accessibili all'anno", eu(can)) + riga("Netto dopo gestione e sfitto", eu(net)) + riga("Rendimento netto del recupero", pc(net / rec * 100, 2)) + riga("Rientro del recupero", anni(rec)) + riga("Rientro del nuovo", anni(nuo))
          + tot(rec <= nuo ? "Conviene recuperare: risparmi" : "Costa meno costruire: differenza", eu(Math.abs(nuo - rec)))
          + `<small class="ass-nota">Stima di fattibilità. Il Piano europeo per gli alloggi a prezzi accessibili punta anche su riconversione e ristrutturazione del patrimonio esistente (in UE circa il 20% delle case è inutilizzato); la piattaforma paneuropea con la BEI raccoglie le opportunità di finanziamento. Usa costi del prezzario regionale e canoni compatibili con i redditi della zona (strumento «Alloggi accessibili: conti del progetto»).</small>`; } },
    { id: "housing", ic: "🏘️", nome: "Alloggi accessibili: conti del progetto", per: ["ingegnere", "architetto", "finanza", "costruttore", "geometra", "commercialista"],
      campi: [["n", "Numero di alloggi", "40"], ["mq", "Superficie media per alloggio (m²)", "65"], ["cmq", "Costo dell'intervento (€/m², tutto compreso)", "2200"], ["contr", "Contributi a fondo perduto (€)", "0"], ["canone", "Canone previsto (€/m² al mese)", "7"], ["merc", "Canone di mercato (€/m² al mese)", "10"], ["sfitto", "Sfitto e morosità (%)", "5"], ["gest", "Costi di gestione e manutenzione (% dei canoni)", "25"], ["debito", "Quota finanziata con prestito (%)", "70"], ["tasso", "Tasso del prestito (%)", "3,5"], ["anni", "Durata del prestito (anni)", "30"], ["reddito", "Reddito netto mensile della famiglia tipo (€)", "2000"]],
      calc: (v) => { const N = n(v.n), mq = n(v.mq), inv = N * mq * n(v.cmq), netto = Math.max(inv - n(v.contr), 0), ric = N * mq * n(v.canone) * 12 * (1 - n(v.sfitto) / 100), noi = ric * (1 - n(v.gest) / 100), deb = netto * n(v.debito) / 100, i = n(v.tasso) / 100, A = n(v.anni) || 1;
        const rata = deb ? (i ? deb * i / (1 - Math.pow(1 + i, -A)) : deb / A) : 0, dscr = rata ? noi / rata : 0, propri = netto - deb, cash = noi - rata, affitto = mq * n(v.canone), inc = n(v.reddito) ? affitto / n(v.reddito) * 100 : 0, sconto = n(v.merc) ? (1 - n(v.canone) / n(v.merc)) * 100 : 0;
        return riga("Investimento totale", eu(inv), 1) + riga("Da finanziare (tolti i contributi)", eu(netto)) + riga("Affitto mensile per alloggio", eu(affitto) + ` · ${f2(sconto, 0)}% sotto il mercato`) + riga("Incidenza sul reddito della famiglia", f2(inc, 1) + "% " + (inc <= 30 ? "✅ accessibile" : "⚠️ oltre il 30%"))
          + riga("Canoni incassati all'anno", eu(ric)) + riga("Margine operativo annuo", eu(noi)) + riga("Rata annua del prestito", eu(rata)) + riga("Copertura del debito (DSCR)", rata ? f2(dscr, 2) + (dscr >= 1.2 ? " ✅ bancabile" : dscr >= 1 ? " ⚠️ al limite" : " ❌ non ripaga il debito") : "nessun prestito")
          + riga("Rendimento sui fondi propri", propri > 0 ? f2(cash / propri * 100, 1) + "% l'anno" : "—") + tot("In sintesi", dscr >= 1.2 || !rata ? "i conti reggono: prepara la scheda progetto" : "servono più contributi, un canone più alto o costi più bassi")
          + `<small class="ass-nota">Stima semplificata: niente IVA, imposte, inflazione e tempi di costruzione. Le banche pubbliche chiedono di solito una copertura del debito (DSCR) di almeno 1,2. Canone accessibile: non oltre il 30% del reddito.</small>`; } },
    { id: "segnaamb", ic: "🏞️", nome: "Inquinamento: a chi segnalarlo e quanto è urgente", per: ["ambiente", "avvocato", "geologo", "ingegnere", "geometra"],
      campi: [["cosa", "Cosa vedi", "Scarico o tubo che sversa", ["Acqua di colore anomalo o schiuma", "Scarico o tubo che sversa", "Pesci o animali morti", "Rifiuti abbandonati sulle sponde", "Chiazze oleose", "Odore forte senza causa visibile", "Incendio di rifiuti"]], ["dove", "Dove", "Fiume o canale", ["Fiume o canale", "Tombino o rete fognaria", "Terreno o campagna", "Strada o area pubblica"]], ["ora", "Sta succedendo adesso?", "Sì, in corso", ["Sì, in corso", "No, l'ho visto prima", "Si ripete spesso"]], ["pers", "Persone, case o colture esposte?", "No", ["No", "Sì"]]],
      calc: (v) => { const grave = /Incendio|Pesci/.test(v.cosa) || v.pers === "Sì" || (/sversa|oleose/.test(v.cosa) && /in corso/.test(v.ora)), dest = ["Comune / Polizia municipale", "ARPAC (dipartimento provinciale)"];
        if (/sversa|oleose|Pesci|Incendio/.test(v.cosa)) dest.push("Carabinieri: NOE o forestali (1515)"); if (/fognaria/.test(v.dove)) dest.push("Gestore della fognatura (nel bacino del Sarno di solito GORI)"); if (/Rifiuti|Incendio/.test(v.cosa)) dest.push("Ufficio ambiente del Comune per la rimozione"); if (/Si ripete/.test(v.ora) || /sversa/.test(v.cosa)) dest.push("Procura della Repubblica (esposto, se ci sono indizi di reato)");
        return riga("Urgenza", grave ? "🔴 ALTA: chiama subito il 112" : /in corso/.test(v.ora) ? "🟠 media: segnala oggi stesso" : "🟡 programmata: segnala con calma, ma documenta", 1) + dest.map((d, i) => riga(i ? "" : "A chi scrivere", d)).join("")
          + riga("Cosa allegare", "foto e video originali, coordinate GPS, data e ora, descrizione oggettiva") + tot("Prossimo passo", "modello «Segnalazione di inquinamento» per il testo pronto")
          + `<small class="ass-nota">Fotografa da lontano e in sicurezza, senza toccare acqua o rifiuti e senza entrare in proprietà private. Le app civiche (es. Occhi sul Sarno) aiutano a documentare, ma i controlli partono dalla segnalazione agli enti.</small>`; } },
    { id: "tolleranze", ic: "📐", nome: "Tolleranze costruttive (Salva Casa)", per: ["geometra", "architetto", "ingegnere", "notaio"],
      campi: [["quando", "Intervento realizzato", "entro il 24 maggio 2024", ["entro il 24 maggio 2024", "dopo il 24 maggio 2024"]], ["su", "Superficie utile dell'unità da titolo (m²)", "85"], ["par", "Parametro da verificare", "Superficie utile (m²)", ["Superficie utile (m²)", "Altezza (m)", "Distacchi (m)", "Cubatura (m³)", "Superficie coperta (m²)", "Altro parametro"]], ["prog", "Misura nel titolo abilitativo", "85"], ["ril", "Misura rilevata", "88,5"]],
      calc: (v) => { const su = n(v.su), dopo = /dopo/.test(v.quando), pct = dopo ? 2 : su > 500 ? 2 : su > 300 ? 3 : su > 100 ? 4 : su >= 60 ? 5 : 6, pr = n(v.prog), ri = n(v.ril), sc = pr ? Math.abs(ri - pr) / pr * 100 : 0, lim = pr * pct / 100, ok = sc <= pct + 1e-9;
        return riga("Tolleranza ammessa", pct + "%" + (dopo ? " (regime ordinario)" : ` (unità di ${f2(su, 0)} m²)`), 1) + riga("Scostamento massimo ammesso", "± " + f2(lim, 2) + " " + (v.par.match(/\((.+)\)/) || ["", ""])[1]) + riga("Differenza rilevata", f2(ri - pr, 2) + " · " + f2(sc, 2) + "%") + tot("Esito", ok ? "✅ entro la tolleranza: non è abuso" : "❌ oltre la tolleranza: serve sanatoria o ripristino")
          + `<small class="ass-nota">Art. 34-bis DPR 380/2001, commi 1 e 1-bis (L. 105/2024): fino al 24/5/2024 il 2% oltre 500 m², 3% da 300 a 500, 4% da 100 a 300, 5% da 60 a 100, 6% sotto 60 m² di superficie utile; dopo vale il 2%. La superficie è quella assentita dal titolo. Le tolleranze le dichiara il tecnico nella modulistica o nell'attestazione dello stato legittimo; restano fermi i vincoli e la sicurezza strutturale.</small>`; } },
    { id: "iva", ic: "➗", nome: "Scorporo e aggiunta IVA", per: ["commercialista", "caf", "geometra", "ingegnere", "architetto", "perito", "avvocato", "lavoro", "sicurezza", "notaio"],
      campi: [["imp", "Importo (€)", "1220"], ["aliq", "Aliquota IVA", "22", ["22", "10", "5", "4"]], ["modo", "L'importo è", "IVA inclusa", ["IVA inclusa", "IVA esclusa"]]],
      calc: (v) => { const x = n(v.imp), a = n(v.aliq); const imp = v.modo === "IVA inclusa" ? x / (1 + a / 100) : x; return riga("Imponibile", eu(imp)) + riga(`IVA ${a}%`, eu((imp * a) / 100)) + tot("Totale", eu(imp * (1 + a / 100))); } },
    { id: "scadenze", ic: "📅", nome: "Scadenzario fiscale", per: ["commercialista", "caf", "lavoro"],
      campi: [["giorni", "Mostra le scadenze dei prossimi giorni", "60", ["30", "60", "120", "365"]]],
      calc: (v) => { const L = scadenze(n(v.giorni)); return L.length ? L.map((s) => `<div><span>${s.d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" })}</span><span style="text-align:right">${esc(s.t)}</span></div>`).join("") + `<small class="ass-nota">Scadenze ordinarie, spostate al primo giorno lavorativo se cadono di sabato o festivo. Verifica sempre eventuali proroghe nel calendario dell'Agenzia delle Entrate.</small>` : `<p class="ass-nota">Nessuna scadenza nel periodo.</p>`; } },
    { id: "igiene", ic: "🚿", nome: "Requisiti igienici dell'alloggio (D.M. 5/7/1975)", per: ["geometra", "ingegnere", "architetto", "perito", "valutatore", "sicurezza"],
      campi: [["ab", "Abitanti previsti", "2"], ["vani", "Vani: nome, m² e finestra apribile m², separati da /", "Soggiorno 18 2,5 / Letto matrimoniale 14 1,8 / Letto 9,5 1,2 / Cucina 8 1,1 / Bagno 5 0,6", "testo"],
        ["h", "Altezza dei vani abitabili (m)", "2,70"], ["hs", "Altezza di bagni, corridoi e ripostigli (m)", "2,40"], ["tipo", "Caso", "Nuova costruzione o ristrutturazione", ["Nuova costruzione o ristrutturazione", "Edificio esistente: deroghe Salva Casa (art. 24 c. 5-bis D.P.R. 380)"]]],
      calc: (v) => {
        const sc = /Salva/.test(v.tipo || ""), ab = Math.max(1, Math.round(n(v.ab))), SERV = /bagn|wc|servizi|corrido|disimp|ripost|lavander|antibagn|cabina|scala/i;
        const V = String(v.vani || "").split("/").map((x) => x.trim()).filter(Boolean).map((x) => { const num = (x.match(/\d+(?:[.,]\d+)?/g) || []).map(n); return { nome: x.replace(/\d+(?:[.,]\d+)?/g, "").trim() || "Vano", sup: num[0] || 0, fin: num[1] || 0 }; });
        if (!V.length) return `<p class="ass-nota">Scrivi i vani, es. «Soggiorno 18 2,5 / Letto 14 1,8 / Bagno 5 0,6».</p>`;
        const abit = V.filter((x) => !SERV.test(x.nome)), supAb = abit.reduce((s, x) => s + x.sup, 0), req = 14 * Math.min(ab, 4) + 10 * Math.max(ab - 4, 0);
        const ko = [], ok = (b) => (b ? "✅" : "❌");
        let h = "";
        if (abit.length === 1) { const min = sc ? (ab >= 2 ? 28 : 20) : (ab >= 2 ? 38 : 28), tot = V.reduce((s, x) => s + x.sup, 0); h += riga(`Alloggio monostanza per ${ab >= 2 ? "2 persone" : "1 persona"} (servizi compresi)`, `${ok(tot >= min)} ${f2(tot, 1)} m² (minimo ${min})`, 1); if (tot < min) ko.push("monostanza sotto il minimo"); }
        else { h += riga(`Superficie abitabile per ${ab} abitant${ab === 1 ? "e" : "i"}`, `${ok(supAb >= req)} ${f2(supAb, 1)} m² (minimo ${req})`, 1); if (supAb < req) ko.push("superficie abitabile insufficiente per gli abitanti"); }
        V.forEach((x) => {
          const serv = SERV.test(x.nome), letto = /lett|camer/i.test(x.nome), dop = /matrimon|doppi|due|2 post/i.test(x.nome), sogg = /soggiorn|salon|living/i.test(x.nome);
          const min = letto ? (dop ? 14 : 9) : sogg ? 14 : 0, rai = serv ? 0 : x.sup / 8, note = [];
          if (min && x.sup < min) { note.push(`sotto ${min} m²`); ko.push(`${x.nome}: superficie`); }
          if (!serv && x.fin && x.fin < rai) { note.push(`finestra sotto 1/8 (serve ${f2(rai, 2)} m²)`); ko.push(`${x.nome}: aerazione e luce`); }
          if (!serv && !x.fin) note.push("finestra non indicata");
          h += riga(esc(x.nome), `${f2(x.sup, 1)} m²${x.fin ? ` · finestra ${f2(x.fin, 2)} m² (${f2(x.sup ? (x.fin / x.sup) * 100 : 0, 1)}%)` : ""}${note.length ? " · ⚠️ " + note.join(", ") : serv ? "" : " · ✅"}`);
        });
        const hmin = sc ? 2.4 : 2.7, hh = n(v.h), hs = n(v.hs);
        h += riga("Altezza vani abitabili", `${ok(hh >= hmin - 1e-9)} ${f2(hh, 2)} m (minimo ${f2(hmin, 2)})`); if (hh < hmin - 1e-9) ko.push("altezza dei vani abitabili");
        h += riga("Altezza servizi e corridoi", `${ok(hs >= 2.4 - 1e-9)} ${f2(hs, 2)} m (minimo 2,40)`); if (hs < 2.4 - 1e-9) ko.push("altezza di servizi e corridoi");
        return h + tot("Esito", ko.length ? `❌ da sistemare: ${ko.slice(0, 6).join("; ")}` : "✅ requisiti minimi rispettati")
          + `<small class="ass-nota">D.M. 5 luglio 1975: 14 m² per ciascuno dei primi 4 abitanti e 10 m² per ognuno dei successivi; camera da letto 9 m² (1 persona) o 14 m² (2 persone); soggiorno 14 m²; monostanza 28 m² (1 persona) o 38 m² (2 persone); altezza 2,70 m (2,40 m per bagni, corridoi, ripostigli; 2,55 m nei Comuni montani sopra i 1000 m); finestre apribili almeno 1/8 del pavimento. ${sc ? "Con le deroghe del Salva Casa (D.L. 69/2024) per gli edifici esistenti: altezza fino a 2,40 m e monostanza 20 m² (1 persona) o 28 m² (2 persone), solo alle condizioni dell'art. 24 c. 5-bis (es. progetto di ristrutturazione con soluzioni migliorative asseverate). " : ""}Prevalgono il regolamento edilizio comunale e le norme regionali, se più restrittivi. I bagni senza finestra richiedono l'aerazione meccanica.</small>`;
      } },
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
      if (y === 2027) add(12, 16, "IMU saldo: debutto dell'IMU precompilata del MEF, verifica immobili, riduzioni ed esenzioni dei clienti");
      if (y === 2027) add(2, 28, "Scadono le vecchie deleghe ai servizi online dell'Agenzia delle Entrate: passa alla delega unica");
      for (let m = 1; m <= 12; m++) add(m, new Date(y, m, 0).getDate(), "UniEmens (flusso contributivo del mese precedente)");
      add(2, 16, "Autoliquidazione INAIL"); add(3, 16, "Consegna CU ai dipendenti");
    }
    return out.sort((a, b) => a.d - b.d);
  }
  const salvati = () => { try { return JSON.parse(localStorage.getItem("calc_val") || "{}"); } catch { return {}; } };
  function render(fig) {
    const S = salvati(), lista = CALC.filter((c) => !fig || c.per.includes(fig)), aperto = window._calcAperto || (lista[0] || {}).id;
    return `<div class="ass-st-top"><b>🧮 Calcolatori</b></div><div class="ass-fig">${lista.map((c) => `<button class="chip${c.id === aperto ? " on" : ""}" data-calc-ap="${c.id}">${c.ic} ${esc(c.nome)}</button>`).join("")}</div>` +
      lista.filter((c) => c.id === aperto).map((c) => { const v = Object.assign(Object.fromEntries(c.campi.map((f) => [f[0], f[2]])), S[c.id] || {}); return `<div class="ass-nuova" data-calcbox="${c.id}"><div class="ass-griglia">${c.campi.map(([k, l, def, opz]) => `<label class="ass-campo"><small>${esc(l)}</small>${Array.isArray(opz) ? `<select data-cf="${k}">${opz.map((o) => `<option${o === v[k] ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>` : `<input data-cf="${k}" ${opz === "date" ? 'type="date"' : opz === "testo" ? 'inputmode="text"' : 'inputmode="decimal"'} value="${esc(v[k] || "")}">`}</label>`).join("")}</div></div><div class="ass-scheda ass-tot" data-calc-out="${c.id}">${c.calc(v)}</div>`; }).join("") +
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
  // calcolatori già esistenti usati anche dalle figure assunte dopo
  const EXTRA = { trasmittanza: ["energia"], finestra: ["energia"], zonacl: ["energia"], dispersioni: ["energia"], imu: ["valutatore"], imurend: ["valutatore"], compravendita: ["valutatore"], usufrutto: ["valutatore"], plusvalenza: ["valutatore"], tolleranze: ["valutatore"], interessi: ["condominio"],
    fattura: ["geologo", "agronomo", "energia", "acustica", "archeologo", "antincendio", "valutatore", "condominio", "digitale"], iva: ["geologo", "agronomo", "energia", "acustica", "archeologo", "antincendio", "valutatore", "condominio", "digitale"], cavo: ["antincendio", "energia"] };
  CALC.forEach((c) => { if (EXTRA[c.id]) c.per = [...new Set([...c.per, ...EXTRA[c.id]])]; });
  window.CALCOLI = { render, CALC, scadenze };
})();
