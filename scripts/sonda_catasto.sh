#!/usr/bin/env bash
# Sonda 6: Normattiva, pagina "aggiornamenti all'atto" (elenco atti modificativi) via sessione.
set -u
O=replica/sonde; R=$O/normattiva2.txt; : > $R
log(){ echo "$@" >> $R; }
A="Mozilla/5.0"; rm -f /tmp/ck
for urn in "decreto.legislativo:2008-04-09;81" "decreto.del.presidente.della.repubblica:2001-06-06;380"; do
  U="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:$urn"
  curl -s -L -m 60 -c /tmp/ck -b /tmp/ck -A "$A" "$U" -o /tmp/p.html
  GU=$(grep -oE "dataGU=[0-9]+" /tmp/p.html | head -1 | cut -d= -f2); CR=$(grep -oE "codiceRedaz=[0-9A-Z]+" /tmp/p.html | head -1 | cut -d= -f2)
  G2="${GU:0:4}-${GU:4:2}-${GU:6:2}"
  log "### $urn GU=$GU CR=$CR titolo: $(grep -oE '<title>[^<]*' /tmp/p.html | head -1)"
  curl -s -L -m 60 -c /tmp/ck -b /tmp/ck -A "$A" -e "$U" "https://www.normattiva.it/do/atto/vediAggiornamentiAllAtto?atto.dataPubblicazioneGazzetta=$G2&atto.codiceRedazionale=$CR" -o $O/nm_agg_$CR.html
  log "agg bytes $(wc -c < $O/nm_agg_$CR.html)"
  sed -e 's/<[^>]*>/ /g' $O/nm_agg_$CR.html | tr -s ' \t' ' ' | grep -v '^ *$' | grep -iE "[0-9]{4}|modific|legge|decreto" | head -40 >> $R
done
log "fine $(date -u)"
