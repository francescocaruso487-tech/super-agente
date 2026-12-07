#!/bin/bash
out=replica/sonde/aeree.txt; : > $out
for pr in https http; do
  echo "== $pr redirect:" >> $out
  curl -s -m 25 -I "$pr://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&request=GetCapabilities" | grep -iE "^(HTTP|location|access-control)" >> $out
done
for h in gn.mase.gov.it wms.mase.gov.it geoportale.mase.gov.it; do echo "== $h: $(curl -s -m 20 -o /dev/null -w '%{http_code} %{redirect_url}' "https://$h/")" >> $out; done
for y in 12:colore_12 06:colore_06 00:colore_00 94:bn_94 88:bn_88; do
  a=${y%%:*}; m=${y##*:}; yy=$([ $a -gt 50 ] && echo 19$a || echo 20$a)
  u="http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_$m.map&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.ORTOIMMAGINI.$yy.33&STYLES=&CRS=EPSG:4326&BBOX=41.07,14.32,41.08,14.34&WIDTH=256&HEIGHT=256&FORMAT=image/png"
  echo "GETMAP 4326 $yy -> $(curl -s -m 40 -o /tmp/i -w '%{http_code} %{content_type}' "$u") $(wc -c </tmp/i)" >> $out
  u="http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_$m.map&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.ORTOIMMAGINI.$yy.33&STYLES=&CRS=EPSG:3857&BBOX=1594000,5022000,1596000,5024000&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg"
  echo "GETMAP 3857 $yy -> $(curl -s -m 40 -o /tmp/i -w '%{http_code} %{content_type}' "$u") $(wc -c </tmp/i)" >> $out
done
curl -s -m 25 "http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&request=GetCapabilities&version=1.3.0" | grep -o 'EPSG:[0-9]*' | sort -u | tr '\n' ' ' >> $out; echo >> $out
python3 -c "
import json;d=json.load(open('/dev/stdin'));v=sorted(d.values(),key=lambda x:x['itemTitle']);print(len(v),'wayback',v[0]['itemTitle'],'...',v[-1]['itemTitle'],v[-1]['itemURL'])" < <(curl -s -m 25 https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json) >> $out 2>&1
echo "wayback CORS: $(curl -s -m 20 -I -H 'Origin: https://x.github.io' https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json | grep -i access-control-allow-origin)" >> $out
cat $out
