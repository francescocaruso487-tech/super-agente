#!/usr/bin/env bash
# Sonda 5: Normattiva (pagina URN, export Akoma Ntoso, eventi di modifica) e anteprime con trafilatura.
set -u
O=replica/sonde; R=$O/normattiva.txt; : > $R
log(){ echo "$@" >> $R; }
U='https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2008-04-09;81'
curl -s -L -m 60 -c /tmp/ck -b /tmp/ck -A "Mozilla/5.0" "$U" -o $O/nm_81.html
log "### pagina URN bytes $(wc -c < $O/nm_81.html)"
grep -oE "caricaAKN[^\"' ]*|dataGU=[0-9]+|codiceRedaz=[0-9A-Z]+|Aggiornamenti all'atto|aggiornamenti[^<]{0,80}|/do/atto/[a-zA-Z]+[^\"' ]{0,120}" $O/nm_81.html | sort | uniq -c | head -40 >> $R
GU=$(grep -oE "dataGU=[0-9]+" $O/nm_81.html | head -1 | cut -d= -f2); CR=$(grep -oE "codiceRedaz=[0-9A-Z]+" $O/nm_81.html | head -1 | cut -d= -f2)
log "GU=$GU CR=$CR"
curl -s -L -m 90 -c /tmp/ck -b /tmp/ck -A "Mozilla/5.0" "https://www.normattiva.it/do/atto/caricaAKN?dataGU=$GU&codiceRedaz=$CR&dataVigenza=$(date +%Y%m%d)" -o $O/nm_81.xml
log "### AKN bytes $(wc -c < $O/nm_81.xml)"; head -c 400 $O/nm_81.xml >> $R; log ""
grep -oE "<akn:eventRef[^>]*>|<eventRef[^>]*>" $O/nm_81.xml | tail -12 >> $R
grep -oE "<(akn:)?passiveModifications|<(akn:)?textualMod[^>]*>" $O/nm_81.xml | head -5 >> $R
grep -oE "<(akn:)?FRBRdate[^>]*>" $O/nm_81.xml | head -5 >> $R
curl -s -m 60 "https://dati.normattiva.it/" -o $O/dn_home.html; log "### dati.normattiva home $(wc -c < $O/dn_home.html)"; grep -oE "https?://[a-z.]*normattiva[^\"' <]*api[^\"' <]*|/api/[^\"' <]+" $O/dn_home.html | sort -u | head -20 >> $R
pip install -q trafilatura >/dev/null 2>&1 && python3 - >> $R <<'P'
import trafilatura
for u in ["https://www.ingenio-web.it/","https://www.edilportale.com/news"]:
    d=trafilatura.fetch_url(u); t=trafilatura.extract(d) if d else None
    print("### trafilatura", u, len(t or ""), (t or "")[:200].replace("\n"," "))
P
log "fine $(date -u)"
