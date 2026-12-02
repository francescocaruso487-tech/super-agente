#!/usr/bin/env bash
# Sonda una tantum: cosa offrono gratis i servizi del catasto (WMS, WFS) e l'OMI, e se un'app web può usarli (CORS).
set -u
O=replica/sonde; mkdir -p $O; R=$O/catasto.txt; : > $R
W="https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php"
F="https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php"
ORIG="Origin: https://francescocaruso487-tech.github.io"
log(){ echo "$@" >> $R; }
hdr(){ log "### $1"; curl -s -m 60 -D - -o /tmp/body -H "$ORIG" "$2" | grep -iE "^HTTP|access-control|content-type|content-length" >> $R; log "bytes: $(wc -c < /tmp/body)"; head -c ${3:-1500} /tmp/body | tr -d '\000' >> $R; log ""; log ""; }
curl -s -m 60 "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities" -o $O/wms_cap.xml
log "### WMS layers"; grep -oE "<Name>[^<]+</Name>|<CRS>[^<]+</CRS>|<Format>[^<]+</Format>" $O/wms_cap.xml | sort | uniq -c | head -80 >> $R
grep -oE "<(Fees|AccessConstraints)>[^<]*" $O/wms_cap.xml >> $R
# Marcianise (CE) ~ lat 41.032 lon 14.296
B="41.031,14.295,41.033,14.297"
hdr "GetMap particelle (EPSG:4258)" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=CP.CadastralParcel,fabbricati,codice_plla&STYLES=&CRS=EPSG:4258&BBOX=$B&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE" 64
hdr "GetMap EPSG:3857" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=CP.CadastralParcel&STYLES=&CRS=EPSG:3857&BBOX=1591340,5015700,1591560,5015920&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=TRUE" 64
hdr "GetFeatureInfo html" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=CP.CadastralParcel&QUERY_LAYERS=CP.CadastralParcel&STYLES=&CRS=EPSG:4258&BBOX=$B&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=text/html" 3000
hdr "GetFeatureInfo xml" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=CP.CadastralParcel&QUERY_LAYERS=CP.CadastralParcel&STYLES=&CRS=EPSG:4258&BBOX=$B&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/vnd.ogc.gml" 3000
hdr "GetFeatureInfo json" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=CP.CadastralParcel&QUERY_LAYERS=CP.CadastralParcel&STYLES=&CRS=EPSG:4258&BBOX=$B&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/json" 1500
hdr "GetFeatureInfo Mappe (foglio)" "$W?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=CP.CadastralZoning&QUERY_LAYERS=CP.CadastralZoning&STYLES=&CRS=EPSG:4258&BBOX=$B&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=text/html" 3000
curl -s -m 60 "$F?SERVICE=WFS&REQUEST=GetCapabilities" -o $O/wfs_cap.xml
log "### WFS"; grep -oE "<(wfs:)?Name>[^<]+|<ows:Operation name=\"[^\"]+\"|<(ows:)?Value>[^<]+|DefaultCRS>[^<]+|OtherCRS>[^<]+|<ows:Constraint name=\"[^\"]+\"" $O/wfs_cap.xml | sort | uniq -c | head -80 >> $R
hdr "WFS GetFeature bbox" "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=CP:CadastralParcel&COUNT=3&BBOX=41.031,14.295,41.033,14.297,urn:ogc:def:crs:EPSG::4258" 4000
hdr "WFS GetFeature bbox (typename)" "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAME=CP.CadastralParcel&COUNT=3&BBOX=41.031,14.295,41.033,14.297,urn:ogc:def:crs:EPSG::4258" 4000
curl -s -m 60 "$F?SERVICE=WFS&VERSION=2.0.0&REQUEST=DescribeFeatureType" -o $O/wfs_dft.xml; log "### DescribeFeatureType"; head -c 3000 $O/wfs_dft.xml >> $R; log ""
# OMI Geopoi
curl -s -m 60 "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/index.htm" -o $O/geopoi.html
log "### Geopoi script/url"; grep -oE "(src|href)=\"[^\"]+\"" $O/geopoi.html | head -40 >> $R
for js in $(grep -oE "src=\"[^\"]+\.js[^\"]*\"" $O/geopoi.html | sed 's/src="//;s/"$//' | grep -v http | head -8); do curl -s -m 60 "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/$js" -o /tmp/g.js; log "-- $js $(wc -c </tmp/g.js)"; grep -oE "https?://[^\"' ]+|[a-zA-Z_/]*\.(php|ashx|aspx|do|kml|json)[^\"' ]*" /tmp/g.js | sort -u | head -40 >> $R; done
hdr "Nominatim" "https://nominatim.openstreetmap.org/search?q=Via+Roma+1+Marcianise&format=json&limit=1" 600
log "fine $(date -u)"
