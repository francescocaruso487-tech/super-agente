#!/bin/bash
# Sonda una tantum (v227): formati e CORS delle fonti pubbliche per verifiche, appalti, finanziamenti e foto satellitari
O="Origin: https://francescocaruso487-tech.github.io"
p() { echo; echo "=== $1"; curl -s -m 40 -D /tmp/h -H "$O" -H "Accept: application/json" -A "SuperAgente-sonda/1.0" "$1" | head -c ${2:-1500}; echo; echo "--- status/cors:"; grep -iE "^HTTP|access-control-allow-origin|content-type" /tmp/h; }
p "https://ec.europa.eu/taxation_customs/vies/rest-api/ms/IT/vat/00488410010"
p "https://api.gleif.org/api/v1/lei-records?filter%5Bentity.registeredAs%5D=00488410010&page%5Bsize%5D=1" 2500
p "https://api.gleif.org/api/v1/lei-records?filter%5Bfulltext%5D=ENEL%20SPA&filter%5Bentity.legalAddress.country%5D=IT&page%5Bsize%5D=2" 800
p "https://opencoesione.gov.it/it/api/" 800
p "https://opencoesione.gov.it/it/api/territori/?format=json&search=caserta" 2500
p "https://opencoesione.gov.it/it/api/progetti/?format=json&page_size=1" 3500
p "https://opencoesione.gov.it/it/api/progetti/?format=json&territorio=caserta-comune&page_size=2" 2500
p "https://www.opencup.gov.it/portale/web/opencup/home" 300
p "https://dati.anticorruzione.it/opendata/api/3/action/package_list" 2500
p "https://dati.anticorruzione.it/opendata/api/3/action/package_show?id=cig-2026" 3000
p "https://pubblicitalegale.anticorruzione.it/api/v0/avvisi?page=0&size=1" 3000
p "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tilemap/64776/17/48510/70749" 400
p "https://metadata.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Metadata_2023_r08/MapServer/6/query?f=json&where=1%3D1&outFields=SRC_DATE2,NICE_DESC,SRC_DESC,SAMP_RES&geometry=%7B%22x%22%3A14.327%2C%22y%22%3A41.0733%2C%22spatialReference%22%3A%7B%22wkid%22%3A4326%7D%7D&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects&returnGeometry=false" 800
