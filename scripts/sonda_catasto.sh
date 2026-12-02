#!/usr/bin/env bash
# Sonda 3: quotazioni OMI (richiesta=8, stampaomi), proprietà delle zone, limiti WFS per riquadro.
set -u
O=replica/sonde; R=$O/catasto3.txt; : > $R
F="https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php"
G="https://www1.agenziaentrate.gov.it/servizi/geopoi_omi"
ORIG="Origin: https://francescocaruso487-tech.github.io"
log(){ echo "$@" >> $R; }
hdr(){ log "### $1"; curl -s -m 90 -D - -o /tmp/body -H "$ORIG" -H "Referer: $G/index.htm" "$2" | grep -iE "^HTTP|access-control|content-type|content-length" >> $R; log "bytes: $(wc -c < /tmp/body)"; head -c ${3:-1500} /tmp/body | tr -d '\000' >> $R; log ""; log ""; }
curl -s -m 60 "$G/zoneomi.php?richiesta=6&codcom=E932&semestre=20251" -o /tmp/z.json
python3 - >> $R <<'P'
import json
d=json.load(open('/tmp/z.json'))['dat']['features']
print('### zone', len(d)); print(json.dumps({k:v for k,v in d[0].items() if k!='geometry'})[:800])
print('vertici', sum(len(f['geometry']['coordinates'][0]) for f in d if f['geometry']['type']=='Polygon'))
P
hdr "OMI r8 B2" "$G/zoneomi.php?richiesta=8&codcom=E932&semestre=20251&zo=B2" 1500
hdr "OMI r7" "$G/zoneomi.php?richiesta=7&codcom=E932&semestre=20251" 800
hdr "OMI r4" "$G/zoneomi.php?richiesta=4&codcom=E932" 800
L=$(curl -s -m 60 "$G/zoneomi.php?richiesta=8&codcom=E932&semestre=20251&zo=B2" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d[0].get('link_zona',d[0].get('LINK_ZONA','')) if d else '')" 2>/dev/null)
log "link_zona=$L"
hdr "stampaomi R" "$G/stampaomi.php?E932/$L/20251/R/B2/14.296/41.032" 6000
hdr "perimetri kml" "$G/perimetri.php?id=1&prov=CE&codcom=E932&semestre=20251&formato=kml" 300
for s in 0.002 0.004 0.006 0.01; do
  B=$(python3 -c "print(f'{41.032:.4f},{14.296:.4f},{41.032+$s:.4f},{14.296+$s:.4f}')")
  S=$(date +%s); curl -s -m 120 -o /tmp/k "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CP:CadastralParcel&COUNT=5000&BBOX=$B,urn:ogc:def:crs:EPSG::4258"
  log "WFS lato $s: sec $(( $(date +%s)-S )) bytes $(wc -c </tmp/k) membri $(grep -c '<wfs:member>' /tmp/k) next=$(grep -c 'next=' /tmp/k)"
done
log "fine $(date -u)"
