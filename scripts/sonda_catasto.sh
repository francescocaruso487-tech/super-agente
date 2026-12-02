#!/usr/bin/env bash
# Sonda 2: WFS per comune (filtri, conteggi), OMI Geopoi (endpoint, CORS), vestizioni.
set -u
O=replica/sonde; mkdir -p $O; R=$O/catasto2.txt; : > $R
W="https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php"
F="https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php"
G="https://www1.agenziaentrate.gov.it/servizi/geopoi_omi"
ORIG="Origin: https://francescocaruso487-tech.github.io"
log(){ echo "$@" >> $R; }
hdr(){ log "### $1"; curl -s -m 90 -D - -o /tmp/body -H "$ORIG" -H "Referer: $G/index.htm" "$2" | grep -iE "^HTTP|access-control|content-type|content-length" >> $R; log "bytes: $(wc -c < /tmp/body)"; head -c ${3:-1500} /tmp/body | tr -d '\000' >> $R; log ""; log ""; }
curl -s -m 60 "$G/js/cittadino.js" -o $O/geopoi_cittadino.js
log "### cittadino.js richieste"; grep -oE ".{120}(zoneomi|perimetri|stampaomi)\.php.{160}" $O/geopoi_cittadino.js | head -30 >> $R
hdr "OMI r1" "$G/zoneomi.php?richiesta=1" 600
hdr "OMI r3 Marcianise" "$G/zoneomi.php?richiesta=3&codcom=E932" 800
hdr "OMI r5 semestri" "$G/zoneomi.php?richiesta=5" 800
hdr "OMI r6 E932" "$G/zoneomi.php?richiesta=6&codcom=E932&semestre=20251" 3000
hdr "OMI r6 E932 b" "$G/zoneomi.php?richiesta=6&codcom=E932&semestre=20242" 1500
hdr "OMI perimetri" "$G/perimetri.php?codcom=E932" 1500
# WFS: filtro per comune e conteggi
FX='<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0"><fes:PropertyIsEqualTo><fes:ValueReference>NATIONALCADASTRALREFERENCE</fes:ValueReference><fes:Literal>E932_0005Z0.1009</fes:Literal></fes:PropertyIsEqualTo></fes:Filter>'
hdr "WFS filtro particella" "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CP:CadastralParcel&COUNT=2&FILTER=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$FX")" 2500
hdr "WFS stored queries" "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=ListStoredQueries" 1500
hdr "WFS hits bbox comune" "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CP:CadastralParcel&RESULTTYPE=hits&BBOX=41.00,14.26,41.06,14.34,urn:ogc:def:crs:EPSG::4258" 800
hdr "WFS fogli bbox" "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CP:CadastralZoning&COUNT=2&BBOX=41.02,14.28,41.04,14.31,urn:ogc:def:crs:EPSG::4258" 2500
log "### tempo 1000 particelle"; S=$(date +%s); curl -s -m 180 -o /tmp/k "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CP:CadastralParcel&COUNT=1000&BBOX=41.02,14.28,41.04,14.31,urn:ogc:def:crs:EPSG::4258"; log "sec $(( $(date +%s)-S )) bytes $(wc -c </tmp/k) membri $(grep -c '<wfs:member>' /tmp/k)"
hdr "WMS GetFeatureInfo particella su fabbricato" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=CP.CadastralParcel&QUERY_LAYERS=CP.CadastralParcel&STYLES=&CRS=EPSG:4258&BBOX=41.0327,14.2953,41.0330,14.2957&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=text/html" 400
hdr "WMS vestizioni" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=vestizioni&STYLES=&CRS=EPSG:4258&BBOX=41.031,14.295,41.033,14.297&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=TRUE" 40
log "fine $(date -u)"
