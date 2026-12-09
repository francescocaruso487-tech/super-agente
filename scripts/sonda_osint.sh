#!/bin/bash
# Sonda una tantum (v227), terzo giro: forma delle risposte di pubblicità legale ANAC (richieste normali, nome dell'app)
p() { echo; echo "=== $1"; curl -s -m 60 -D /tmp/h -H "Accept: application/json" -A "SuperAgente-sonda/1.0" "$1" | head -c ${2:-1500}; echo; echo "--- status:"; grep -iE "^HTTP|content-type" /tmp/h; }
p "https://pubblicitalegale.anticorruzione.it/api/v0/avvisi?dataPubblicazioneStart=2026-12-01&dataPubblicazioneEnd=2026-12-08&page=0&size=1" 6000
p "https://pubblicitalegale.anticorruzione.it/v3/api-docs" 9000
