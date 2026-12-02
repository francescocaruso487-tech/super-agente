#!/usr/bin/env bash
# Sonda 4: pagina dei valori OMI completa, elenco comuni di una provincia.
set -u
O=replica/sonde; R=$O/catasto4.txt; : > $R
G="https://www1.agenziaentrate.gov.it/servizi/geopoi_omi"
curl -s -m 60 -H "Referer: $G/index.htm" "$G/stampaomi.php?E932/CE00003549/20251/R/B2/14.296/41.032" -o $O/stampaomi_R.html
curl -s -m 60 -H "Referer: $G/index.htm" "$G/stampaomi.php?E932/CE00003549/20251/C/B2/14.296/41.032" -o $O/stampaomi_C.html
curl -s -m 60 -H "Referer: $G/index.htm" "$G/zoneomi.php?richiesta=2&prov=CE" -o $O/omi_r2_CE.json
head -c 600 $O/omi_r2_CE.json >> $R
curl -s -m 60 -H "Referer: $G/index.htm" "$G/zoneomi.php?richiesta=6&codcom=E932&semestre=20261" | head -c 300 >> $R
