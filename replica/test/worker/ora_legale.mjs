// v421: i promemoria di Telegram seguono l'ora di Roma anche nei giorni del cambio ora legale (28/3/2027 e 31/10/2027)
import fs from "fs";
const src = fs.readFileSync(new URL("../../ponte-cloudflare.js", import.meta.url), "utf8").split("\n");
const a = src.findIndex((r) => r.startsWith("const NUMW")), b = src.findIndex((r, i) => i > a && r.startsWith("function quandoDa"));
let fine = b; while (!/^}/.test(src[fine])) fine++;
const q = new Function(src.slice(a, fine + 1).join("\n") + "\nreturn quandoDa;")();
let ko = 0; const ok = (c, t) => { console.log((c ? "  ✓ " : "  ✗ ") + t); if (!c) ko++; };
const U = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h, mi);
// sabato 27/3/2027 alle 12:00 (inverno, UTC+1): «domani alle 9» = domenica 28/3 alle 9 ora legale (UTC+2) = 07:00 UTC
let r = q("domani alle 9 chiama il geometra", U(2027, 3, 27, 11, 0)); ok(r && (r.t || r) === U(2027, 3, 28, 7, 0), "28 marzo, alle 9 ora legale = 07:00 UTC: " + JSON.stringify(r).slice(0, 80));
// sabato 30/10/2027 alle 12:00 (estate, UTC+2): «domani alle 9» = domenica 31/10 alle 9 ora solare (UTC+1) = 08:00 UTC
r = q("domani alle 9 chiama il geometra", U(2027, 10, 30, 10, 0)); ok(r && (r.t || r) === U(2027, 10, 31, 8, 0), "31 ottobre, alle 9 ora solare = 08:00 UTC: " + JSON.stringify(r).slice(0, 80));
// un giorno qualunque d'estate e d'inverno
r = q("domani alle 9 test", U(2027, 7, 10, 10, 0)); ok(r && (r.t || r) === U(2027, 7, 11, 7, 0), "luglio: 9:00 = 07:00 UTC");
r = q("domani alle 9 test", U(2027, 1, 10, 10, 0)); ok(r && (r.t || r) === U(2027, 1, 11, 8, 0), "gennaio: 9:00 = 08:00 UTC");
// ore inesistenti (2:30 del 28/3/2027 non esiste): non deve andare indietro né bloccarsi
r = q("domani alle 2:30 prova", U(2027, 3, 27, 11, 0)); ok(r === null || (r.t || r) > U(2027, 3, 27, 11, 0), "ora inesistente: nessun errore");
console.log(ko ? "KO" : "TUTTO OK"); process.exit(ko ? 1 : 0);
