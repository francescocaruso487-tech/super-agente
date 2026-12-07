#!/bin/bash
# Sonda una tantum: quali foto aeree storiche si possono mostrare nell'app (serve HTTPS, l'app è su https)
out=replica/sonde/aeree.txt; : > $out
B="wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster"
for m in ortofoto_colore_12 ortofoto_colore_06 ortofoto_colore_00 ortofoto_bn_94 ortofoto_bn_88 ortofoto_colore_2012 IGM_25000; do
  for pr in https http; do
    u="$pr://$B/$m.map&service=WMS&request=GetCapabilities&version=1.3.0"
    c=$(curl -s -m 25 -o /tmp/cap.xml -w "%{http_code}" "$u")
    echo "== $pr $m -> $c $(wc -c </tmp/cap.xml) byte" >> $out
    grep -o "<Name>[^<]*</Name>" /tmp/cap.xml | head -8 >> $out
    grep -o 'EPSG:[0-9]*' /tmp/cap.xml | sort -u | head -8 | tr '\n' ' ' >> $out; echo >> $out
  done
done
# prova di un'immagine su Caserta con ogni strato trovato (https)
for m in ortofoto_colore_12 ortofoto_colore_06 ortofoto_colore_00 ortofoto_bn_94 ortofoto_bn_88; do
  L=$(curl -s -m 25 "https://$B/$m.map&service=WMS&request=GetCapabilities&version=1.3.0" | grep -o "<Name>[^<]*</Name>" | sed -n 2p | sed 's/<[^>]*>//g')
  [ -z "$L" ] && continue
  u="https://$B/$m.map&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=$L&STYLES=&CRS=EPSG:4326&BBOX=41.07,14.32,41.08,14.34&WIDTH=256&HEIGHT=256&FORMAT=image/png"
  c=$(curl -s -m 40 -o /tmp/i.png -w "%{http_code} %{content_type}" "$u"); echo "GETMAP $m $L -> $c $(wc -c </tmp/i.png) byte" >> $out
done
# Esri Wayback: elenco delle date disponibili
c=$(curl -s -m 25 -o /tmp/wb.json -w "%{http_code}" "https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json"); echo "WAYBACK config -> $c $(wc -c </tmp/wb.json) byte" >> $out
python3 -c "import json;d=json.load(open('/tmp/wb.json'));k=sorted(d,key=int);print(len(k),'versioni; prima',d[k[0]]['itemTitle'],'ultima',d[k[-1]]['itemTitle'],d[k[-1]]['itemURL'])" >> $out 2>&1
cat $out
