#!/bin/bash
# Sonda una tantum (v227), secondo giro: richieste normali con il nome dell'app, nessun travestimento
p() { echo; echo "=== $1"; curl -s -m 40 -D /tmp/h -H "Accept: application/json" -A "SuperAgente-sonda/1.0" "$1" | head -c ${2:-1500}; echo; echo "--- status/cors:"; grep -iE "^HTTP|access-control-allow-origin|content-type" /tmp/h; }
p "https://pubblicitalegale.anticorruzione.it/api/v0/avvisi?page=0&size=1" 4000
p "https://metadata.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Metadata_2023_r08/MapServer/6/query?f=json&where=1%3D1&outFields=SRC_DATE2,NICE_DESC,SRC_DESC,SAMP_RES&geometry=%7B%22x%22%3A14.327%2C%22y%22%3A41.0733%2C%22spatialReference%22%3A%7B%22wkid%22%3A4326%7D%7D&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects&returnGeometry=false" 3000
p "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tilemap/64776/17/49106/70752" 400
