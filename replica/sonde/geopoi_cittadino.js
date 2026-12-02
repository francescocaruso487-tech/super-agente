var puntoDiInteresse = 0;
var posizioneAC = "";
var layerPrezzi;
var layerPrezziPorzione;
var layerZonaOMI;
var codnazIndirizzo = '0000';
var puntatori = new Array();
var creaGeometria;
var positionEvent;
var G_omiData = [];
var globalEvt = null;
var maxZoom = 20;
var minZoom = 1;
var poligono = null;
var poligoniEvidenziati = [];
var semestreIniziale = '20161';

//SGIRONI ::: GLOBALE PER GESTIONE SEM STORICO
var vectorLayer = null;
var vectorActive = false;
var vectorActiveFirst = 0;

var global_provincia = 'RM';
var global_codcom = 'H501';
var global_SemestreModif = false;

//RFATONE ::: GLOBALI PER GESTIONE ZONE E FASCE ACCESE/SPENTE
var zoneIsChecked = 1;

var chkComuneSoloFromPanel = 0;

//RFATONE ::: VAR GLOBALI GESTIONE ZOOM
//var GLOBALE ZOOM


//rfatone ::: GLOBALE CODCOME PANEL PER GESTIONE ERRORE CHIAMATA PANEL SOLO COMUNE
var codcomPanel = 0;

var omiStileInterna = {
	fillColor: '#3e3',
	strokeColor: '#0a0',
	strokeWidth: 2,
	fillOpacity: 0.2,
	strokeOpacity: 0.8
};
var omiStileEsterna = {
	fillColor: '#777',
	strokeColor: '#999',
	strokeWidth: 2,
	fillOpacity: 0.2,
	strokeOpacity: 0.8
};
 
(function() {

	$(function() {
		init();
	});

	function init(){	 
		//$( document ).ready(function() {

		var map_1Options = {
			zoomControl: true,
			zoom : 6,
			pitchEnabled: false,
			rotateEnabled: false,
			center:  new geopoi.maps.Gcoord(12.51,41.83,geopoi.maps.sref.WGS84)
			};

		map_1 = new geopoi.maps.Map("map_1",map_1Options);
		G_mappa = map_1;

		G_mappa.disableRotation();
		aggiornaComuneProvincia(map_1.getCenter());
		
		//LISTENER EVENTO ZOOM SU MAPPA
		map_1.addListener('zoomChange', function (evt){ zoomDetected(evt); }); //EVENTO ZOOM CHANGE
		//map_1.addListener('contextmenu', positionEvent); //EVENTO CLICK DESTRO

		// Listener per il movimento della mappa (pan)
		//map_1.addListener('move', function () {
		//	let center = map_1.getCenter();
		//	aggiornaComuneProvincia(center);
		//});

 		map_1.addListener('click', function (evt) {
			globalEvt = evt;
			evt.preventDefault();
			evt.stopPropagation();
		
			var coords = geopoi.utils.getGCoord(evt); // Ottiene le coordinate
			console.log("Click destro sulla mappa: ", coords);
		
			// Centrare la mappa sul punto cliccato
			//map_1.setCenter(coords);
			if (!vectorActive){
				evidenziaZonaOMI(coords);
			}
			// Chiamata alla funzione che evidenzia la zona
		});
		


		//GESTIONE CAMPO INPUT RICERCA
		var newAC = new geopoi.utils.SimpleGeocoderAC({
			idInput: $('#autocompleteInput'),  
			map: map_1
		});

		newAC.addListener('addressSelected', function(evt) {
	
			posizioneAC = {
				address: evt.target.address,
				location: evt.target.geometry.location,
				zoom_level: evt.target.geometry.zoom_level,
				formattedAddress: evt.target.formattedAddress
			};
	
			//crea il pin verde di default
			point = new geopoi.geoms.Point({ //il POI viene creato a priori
					position: posizioneAC.location,
					label: posizioneAC.formattedAddress
			});
		});


		// Inizializza la barra allo zoom attuale della mappa
		G_zoom = map_1.getZoom();
		aggiornaZoomBarra(G_zoom);

		// Bottone +
		$("#plusButtonZoomCtr").click(function () {
			if (G_zoom < maxZoom) {
				G_zoom++;
				G_mappa.setZoom(G_zoom);
				aggiornaZoomBarra(G_zoom);
			}
		});

		// Bottone -
		$("#minusButtonZoomCtr").click(function () {
			if (G_zoom > minZoom) {
				G_zoom--;
				G_mappa.setZoom(G_zoom);
				aggiornaZoomBarra(G_zoom);
			}
		});


		$(document).ready(function () {
			$("#btnDownloadComunali").click(function () {
				ottieniParametriMappa(function(prov, codcom, semestre, comune) {
					mostraPannelloDownload("Download Perimetri Comunali", prov, codcom, semestre, comune);
				});
			});
			
			$("#btnDownloadProvinciali").click(function () {
				ottieniParametriMappa(function(prov, codcom, semestre, comune) {
					mostraPannelloDownload("Download Perimetri Provinciali", prov, '', semestre, comune);
				});
			});
			
		});
		
		$("#link-offcanvas").on("click", function(){
			aggiornaComuneProvincia(map_1.getCenter());
		});

		// Gestione Opacità da 0 a 1 con step 0.1
		$("#plusButtonOpac").click(function () {
			modificaOpacitaOMILayer(+0.1);
		});

		$("#minusButtonOpac").click(function () {
			modificaOpacitaOMILayer(-0.1);
		});


		//gestione button fasce & zone
		$("#zone_btn").click(function() {
			attivaLayer("Z");
		});
		$("#fasce_btn").click(function() {
			attivaLayer("F");
		});

		//}); //FINE EX DOC READY

		// Gestione switch Zone OMI
		$("#switch-zoneOMI").change(function () {
			if ($(this).is(":checked")) { 
				$("#switch-fasceOMI").prop("checked", false); // disattiva l'altro
				attivaLayer("Z");

				//RFATONE ::: SET ZOOM SOLO QUANDO CLICCO SWITCH ZONE OMI SOLO SE CHECKED
				map_1.setZoom(13);

				//RFATONE :::: STACCARE TENDINA SEM STORICI
				$("#sem_storico_id").prop("selectedIndex", 1);
				if(vectorActive){
					vectorLayer.removeAllGeoms();
					vectorActive = false;
				}
			} else {
				map_1.userServerData.removeAllSelected();
			}

			aggiornaStatoCampoOpacita();
		});

		// Gestione switch Fasce OMI
		$("#switch-fasceOMI").change(function () {
			if ($(this).is(":checked")) {
				$("#switch-zoneOMI").prop("checked", false); // disattiva l'altro
				attivaLayer("F");

				//RFATONE :::: STACCARE TENDINA SEM STORICI
				$("#sem_storico_id").prop("selectedIndex", 1);
				if(vectorActive){
					vectorLayer.removeAllGeoms();
					vectorActive = false;
				}
			} else {
				map_1.userServerData.removeAllSelected();
			}

			aggiornaStatoCampoOpacita();

		});



		// ✅ FORZA ATTIVAZIONE ZONE OMI ALL'AVVIO
		if (typeof zoneIsChecked !== 'undefined' && zoneIsChecked === 1) {
		// Spunta il checkbox
		$("#switch-zoneOMI").prop("checked", true);

		// Se lo zoom attuale è inferiore a 12, portalo a 12
		/*
		if (map_1.getZoom() < 12) {
			map_1.setZoom(12);
			G_zoom = 12; 
			aggiornaZoomBarra(G_zoom);
		}*/

		// Attiva layer Zone OMI
		attivaLayer("Z");

		// Aggiungi selezione OMI (se necessario)
		if (map_1.userServerData) {
			map_1.userServerData.addSelectedById(['omiz']);
		}

		console.log("✅ Zone OMI attive di default all'avvio");
		}

	}

	function caricaPath(geom){
		var semestreLabel = geom.geometry.getAttribute('label').substr(-1);
		var LabelFinale = geom.geometry.getAttribute('label').substr(0, geom.geometry.getAttribute('label').length-1);
		geom.geometry.setAttribute('label', LabelFinale+'/'+semestreLabel);
	}

	function aggiornaComuneProvincia(center) {
		geopoi.services.geocoder.geocode(center, function(data) {
			if (data && data.length > 0) {
				let provincia = data[0].address.admin_level_2 || '---';
				let comune = data[0].address.city || '---';
				let localita = data[0].address.locality || '---';
				let cod_cat = data[0].address.cod_cat || '---';
				let semestre = $("#sem_storico_id").val() || '0'; // Valore predefinito se non trovato
				if(semestre == '0'){
					semestre = semestreIniziale;
				}
				global_codcom = cod_cat;
				global_provincia = provincia;
				$("#location-info").text(`${localita} - Provincia: ${provincia}, Comune: ${comune} (${cod_cat}), Semestre: ${semestre.substr(0, 4) + '/' + semestre.substr(4)}`);
			} else {
				$("#location-info").text("Comune: ---, Provincia: ---");
			}
		});
	}
	
	
	// Funzione per mostrare un pannellino centrale con titolo e contenuto personalizzati
	function mostraPannelloCentrale(titolo, contenuto) {
		let panel = document.getElementById('omi-info-panel');
		let title = panel.querySelector('h5');
		let content = document.getElementById('omi-info-content');

		// Imposta il titolo e il contenuto
		title.innerText = titolo;
		content.innerHTML = contenuto;

		// Mostra il pannello
		panel.style.display = 'block';
	}


	function aggiornaStatoCampoOpacita() {
		let zoneChecked = $("#switch-zoneOMI").is(":checked");
		let fasceChecked = $("#switch-fasceOMI").is(":checked");
		let livelloZoomUtente = G_zoom + 1;
	
		let isEnabled = (zoneChecked || fasceChecked) && (livelloZoomUtente >= 12);
		let fasceIsEnabled = (fasceChecked) && (livelloZoomUtente >= 12)

		//RFATONE ::: CONTROLLO ATTIVAZIONE ZONE SEMPRE ON
		let zoneIsEnabled = (zoneChecked || fasceChecked) && (livelloZoomUtente >= 12);
		if(zoneIsEnabled){
			if(zoneChecked && $("#sem_storico_id").prop("selectedIndex") == 0){
				map_1.userServerData.removeAllSelected();
				attivaLayer('Z');
				map_1.getServerLayer('OMI').setOpacity(0.7);
			}
			if(fasceChecked){
				map_1.userServerData.removeAllSelected();
				attivaLayer('F');
				map_1.getServerLayer('OMI').setOpacity(0.7);
			}
			zoneIsChecked = 1;
		}
	
		// Abilita/disabilita il campo opacità
		$("#fieldOpacity").prop("disabled", !isEnabled);
	
		// Abilita/disabilita i pulsanti + e -
		$("#plusButtonOpac").prop("disabled", !isEnabled);
		$("#minusButtonOpac").prop("disabled", !isEnabled);
	}
	
	
	
	function aggiornaZoomBarra(zoomAttuale) {
		// Rimappiamo il valore tecnico in livello utente da 1 a 20
		let livelloZoomUtente = zoomAttuale + 1;
	
		let percentuale = Math.ceil((livelloZoomUtente - 1) / 19 * 100);
		percentuale = Math.min(100, percentuale);
	
		$("#progress_zoomBar")
			.attr("aria-valuenow", percentuale)
			.css("width", percentuale + "%");
	
		$("#zoom-label").text(`Zoom (${livelloZoomUtente}/20)`);
	
		// Abilita/disabilita i due switch in base allo zoom
		//if (livelloZoomUtente >= 12) {
			//$("#switch-zoneOMI").prop("disabled", false);
		//	$("#switch-fasceOMI").prop("disabled", false);
		//} else {
			//$("#switch-zoneOMI").prop("disabled", true).prop("checked", false);
		//	$("#switch-fasceOMI").prop("disabled", true).prop("checked", false);
		//}

		// Abilita/disabilita i due switch in base allo zoom
		if (livelloZoomUtente >= 9) {
			$("#sem_storico_id").prop("disabled", false);
		} else {
			$("#sem_storico_id").prop("disabled", true).prop("selectedIndex", 0);
		}		

		// Aggiorna anche lo stato dei pulsanti opacità
		aggiornaStatoCampoOpacita();
	
		console.log("aggiornaZoomBarra: zoomAttuale =", zoomAttuale, "→ livello utente =", livelloZoomUtente);
	}
	
	
	
	
	
	

	function resetApp(){
		// Variabili globali
		puntoDiInteresse = 0;
		posizioneAC = "";
		codnazIndirizzo = '0000';
		// layer di visualizzazione
		layerPrezzi.removeAllGeoms();
		layerPrezziPorzione.removeAllGeoms();
		layerZonaOMI.removeAllGeoms();
		layerZonaOMI2.removeAllGeoms();

		// Campi di ricerca
		$("#indirizzo").val('');
		$("#indirizzo2").val('');
		$("#input-prov").val(0);
		$('#input-com').empty();
		$('#input-ZOMI').empty();
		$("#prezzoMin").val('');
		$("#prezzoMax").val('');
		$("#prezzoMin-nonacc").val('');
		$("#prezzoMax-nonacc").val('');
		// Messaggistica
		$("#messaggio-risultati").html('Non sono presenti dati per la ricerca impostata.');
		$("#messaggio-risultati2").html('Non sono presenti dati per la ricerca impostata.');
		$("#messaggio-ricerca").html("<p class=\"alert alert-info\" role=\"alert\" width=\"100%\"> Inserisci un indirizzo o seleziona provincia/comune/zona OMI per poter avviare la ricerca. </p>");
		$("#messaggio-ricerca-nonacc").html("<p class=\"alert alert-info\" role=\"alert\" width=\"100%\"> Inserisci un indirizzo o il nome di un comune per spostarti sulla mappa. </p>");
		$("#contenitore-schede").html("");
		$("#contenitore-schede2").html("");
		$("#cerchio").prop("checked",false);
		$("#linea").prop("checked",false);
		$("#disCerchio").animate({"height": "hide"}, { duration: 1000 });
		$("#collapse-ris2").animate({"height": "hide"}, { duration: 1000 });
		$("#collapse-ris").animate({"height": "hide"}, { duration: 1000 });
		$("#collapse-3").animate({"height": "show"}, { duration: 1000 });
		$(":checkbox").each(function(){
			this.checked = false;
		});
		//$("#collapse-nonacc").animate({"height": "show"}, { duration: 1000 });
	}

	function posiziona(data) {
		if(data.length == 0) console.log('Zona non trovata');
		else{
			var posizione = new geopoi.maps.Gcoord(data[0].location.E, data[0].location.N); 
			puntoDiInteresse = posizione;
			map_1.setCenter(posizione, 4); 
		}
	}

	//funzione di callback di esempio
	function geocoderCallback(data) {
		if (data.length > 0) {
		puntoDiInteresse = data[0].geometry.location;
		map_1.setCenter(data[0].geometry.location, data[0].geometry.zoom_level);
		}
	}

	function memorizzaCoord(event){
		puntoDiInteresse = event.coords;
	}


	function numeralsOnly (evt) {
		evt = (evt) ? evt : event;
		var charCode = (evt.charCode) ? evt.charCode : ((evt.keyCode) ? evt.keyCode : 
			((evt.which) ? evt.which : 0));
			if (charCode > 31 && (charCode < 48 || charCode > 57) && charCode != 46) {
				return false;
			}
			return true;
	}



	// Funzione per aggiornare la classe e il valore
	function updateProgressBarOpacity(increment) {
		// Aggiorna il valore
		currentValueO += increment;
	
		// Limita il valore tra 0 e 100
		currentValueO = Math.max(0, Math.min(100, currentValueO)); 
	
		// Costruisci la nuova classe
		var newClass = 'progress-bar progress-bar-striped progress-bar-animated bg-primary value-' + currentValueO;
	
		// Seleziona l'elemento con ID "progress_opac" e aggiorna la classe
		$("#progress_opac").prop("class", newClass);

		G_opacity = currentValueO;
		G_mappa._layers[7].setOpacity(G_opacity/100);
	}
	
	//rfatone ::: nuova func con scala 1-20
	// Funzione per aggiornare la classe e il valore
	function updateProgressBarZoom(increment, incrMappa) {
		// Aggiorna il valore
		currentValueZ += increment;
	
		// Limita il valore tra 0 e 100
		currentValueZ = Math.max(0, Math.min(100, currentValueZ));
	
		// Costruisci la nuova classe
		var newClass = 'progress-bar progress-bar-striped progress-bar-animated bg-primary value-' + currentValueZ;
	
		// Seleziona l'elemento con ID "progress_opac" e aggiorna la classe 
		$("#progress_zoom").prop("class", newClass);

		G_zoom = G_zoom + incrMappa;
		G_mappa.setZoom(G_zoom);

		//se zoom <= 9 attivo button fasce & zone
		if(G_zoom <= 9){
			$("#zone_btn").prop("disabled", false);
			$("#fasce_btn").prop("disabled", false);
			$("#fieldOpacity").prop("disabled", false);
		}else{
			$("#zone_btn").prop("disabled", true);
			$("#fasce_btn").prop("disabled", true);
			$("#fieldOpacity").prop("disabled", true);
		}
	}

	function modificaOpacitaOMILayer(delta) {
		if (!G_mappa || !G_mappa.getServerLayer) return;
	
		const layerOMI = G_mappa.getServerLayer('OMI');
		if (!layerOMI) return;
	
		let currentOpacity = layerOMI.getOpacity();
		let newOpacity = Math.max(0, Math.min(1, currentOpacity + delta));
	
		layerOMI.setOpacity(newOpacity);
	
		// Aggiorna progress bar in %
		const percentage = Math.round(newOpacity * 100);
		$("#progress_opac")
			.attr("aria-valuenow", percentage)
			.css("width", percentage + "%")
			.text(percentage + "%"); // testo visivo
	
		console.log(`Opacità aggiornata a: ${newOpacity}`);
		layerOMI.refresh();
	}
	

	// gestione layer zone e fasce OMI
	function attivaLayer(type) {

		if(document.getElementById('omi-info-panel').style.display == 'block'){
			document.getElementById('omi-info-panel').style.display = 'none';
		}

		if(document.getElementById('download-panel').style.display == 'block'){
			document.getElementById('download-panel').style.display = 'none';
		}

		if(poligono != null){
			poligono = null;
		}

		if(poligoniEvidenziati.length > 0){
			for (var pol = 0; pol < poligoniEvidenziati.length; pol++) {
				vectorLayer.removeGeom(vectorLayer.getGeom(poligoniEvidenziati[pol]));
			}
		}
		poligoniEvidenziati = [];

		if(type == "Z"){
			map_1.userServerData.removeAllSelected();
			map_1.userServerData.addSelectedById(['omiz']);
			zoneIsChecked = 1;
		} else{
			map_1.userServerData.addSelectedById(['omif']);
			zoneIsChecked = 1;
		}

		$("#sem_storico_id").prop("selectedIndex", 1);

		if(!global_SemestreModif){
			map_1.getServerLayer('OMI').addListener('userServerDataLoaded',function(evt){
								var geomOMI = map_1.getServerLayer('OMI').getGeoms();
								var numGeoms = geomOMI.length;
								if ( numGeoms > 0){
									for (var a = 0; a < numGeoms; a++){
										geomOMI[a].getReadyPromise().then(caricaPath);
									}
								}
			});
			global_SemestreModif = true;
		}

		map_1.getServerLayer('OMI').setOpacity(0.7);
		//RFATONE ::: SPOSTO IN CLICK TOGGLE ZONE map_1.setZoom(13);
	} 

	// Funzione per disattivare i layer OMI (zone e fasce)
	function disattivaLayerOMI() {
		console.log("Disattivazione dei layer OMI (zone e fasce)");
		if(vectorActive == true && G_zoom < 9){
			vectorLayer.removeAllGeoms();
			$("#sem_storico_id").prop("selectedIndex", 0);
			vectorActive = false;
		}
		map_1.userServerData.removeAllSelected();
		zoneIsChecked = 0;
	}


 
	function zoomDetected(event) {
		// Ottieni il livello di zoom corrente dalla mappa
		G_zoom = G_mappa.getZoom();
	
		// Se lo zoom è inferiore a 12, disattiva i layer OMI
		if (G_zoom < 12) {
			if(poligoniEvidenziati.length > 0){
				for (var pol = 0; pol < poligoniEvidenziati.length; pol++) {
					vectorLayer.removeGeom(vectorLayer.getGeom(poligoniEvidenziati[pol]));
				}
			}
			disattivaLayerOMI();
			poligoniEvidenziati = [];
			$("#sem_storico_id").prop("selectedIndex", 1);
			if(vectorLayer){
				vectorLayer.removeAllGeoms();
				vectorActive = false;
			}
		}else{
			if(!vectorActive){
				//if(zoneIsChecked == 0){
					if($("#switch-zoneOMI").is(":checked")){
						attivaLayer('Z');			
					}else if($("#switch-fasceOMI").is(":checked")){
						attivaLayer('F');
					}else{
						attivaLayer('Z');
						$("#switch-zoneOMI").prop("checked", true);	
					}
					map_1.getServerLayer('OMI').setOpacity(0.7);
				//	zoneIsChecked = 1;
				//}
			}
		}
	
		// Aggiorna la barra e i pulsanti di opacità
		aggiornaZoomBarra(G_zoom);
	
		console.log("zoomDetected: G_zoom =", G_zoom);
	}
	
	
	
	

	function vaiIndirizzo(indirizzo) {
		$('#inputCerca').val(indirizzo.formattedAddress);
		mappa.setCenter(indirizzo);
		positionEvent(indirizzo);
		chiudiModal(true);
	}

	function addressSelected(evt) {
		vaiIndirizzo(evt.target);
	}

	positionEvent = function positionEvent(evt){
		if(evt.preventDefault){
			evt.preventDefault();
			evt.stopPropagation();
		}
		//deactivateZoneOmi();
		/*
		if(typeof androidApp !== "undefined"){
			deactivatePOI();
			androidApp.deactivateAllButtons();
		}
		*/
		//evento globale per creazione popup
		globalEvt =  evt;
		
		//G_mappa.closePopUp();
		var coords = geopoi.utils.getGCoord(evt);
		var reverseGeocoderDeferred = $.Deferred();
		//se da geocoder
		if (evt.formattedAddress) {
			reverseGeocoderDeferred.resolve([evt]);
		}
		//da evento contextmenu
		else {
			geopoi.services.geocoder.geocode(coords, function(data) {
				reverseGeocoderDeferred.resolve(data);
			});
		}
		var omiDeferred = $.Deferred();
		geopoi.services.OMI.searchZoneByGCoord(coords, function(data) {
			omiDeferred.resolve(data);
		}, 50);
		$.when(reverseGeocoderDeferred, omiDeferred, coords).then(positionCallback); 
	} 
})(); //FINE FUNCTION

function sanitizeText(str) {
	return String(str).replace(/[&<>"']/g, s => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;"
	}[s]));
}

// RFATNE ::: QUESTA SECONDO ME NON SERVE
function zone_per_comune(sw_comune, codcom) {
	if(sw_comune==0){
		map_1.userServerData.addFilters("Comune", codcom);
			document.getElementById("selezione").value = 1;
	}else{
				document.getElementById("selezione").value = 0;
				map_1.userServerData.removeFilters();
	}

	return true;
}



async function evidenziaZonaOMI(coords) {
    // Effettua la ricerca della zona OMI
    let omiData = await new Promise((resolve, reject) => {
        geopoi.services.OMI.searchZoneByGCoord(coords, function(data) {
            if (data.length > 0) {
                resolve(data);
            } else {
                reject("Nessuna zona OMI trovata.");
            }
        }, 50);
    }).catch(error => {
        console.error(error);
        return [];
    });

    // Se non ci sono dati, non procediamo oltre
    if (omiData.length === 0) {
        console.warn("Nessuna zona OMI trovata per queste coordinate.");
        return;
    } else if (omiData.length === 1) {
		// Assegna i dati a G_omiData
		G_omiData = omiData;
	} else {
		// Assegna i dati della prima collezione nel caso che omiData contenga una sovrapposizione di zone
		G_omiData[0] = omiData[0];
	}

    // Se il layer non esiste, crealo
    if (!layerZonaOMI) {
        layerZonaOMI = new geopoi.layers.Vector("omiLayer");
        layerZonaOMI.addToMap(map_1);
    } else {
        layerZonaOMI.removeAllGeoms(); // Pulisci le geometrie precedenti
    }

    // Disegnare la zona OMI sulla mappa
    var zonaOmi;
    var bounds = new geopoi.maps.Bounds();
    var len = G_omiData.length;

    while (len--) {
        zonaOmi = $.extend({}, G_omiData[len]);
        bounds.extend(zonaOmi.bounds);
        layerZonaOMI.addGeom(new geopoi.geoms.Admin($.extend({
            code: zonaOmi.cod_city + '-' + zonaOmi.code,
            type: 'OMI',
            label: zonaOmi.city + ' zona OMI ' + zonaOmi.code + ' semestre ' + getSemestreStringa(zonaOmi.semester),
            data: zonaOmi,
			opacity: 0.8,
            whenReady: whenLayerReady
        }, (+zonaOmi.dist === 0 ? omiStileInterna : omiStileEsterna))));
    } 

    // Centrare la mappa sulla zona evidenziata
   // map_1.fitBounds(bounds);

    // Aprire il pannello informativo
    let panel = document.getElementById('omi-info-panel');
    panel.style.display = 'block';
    document.getElementById('omi-info-content').innerHTML = "<p>Caricamento dati zona OMI...</p>"; 
}

async function evidenziaZonaOMIStorica(coords) {
    // Effettua la ricerca della zona OMI
    let omiData = await new Promise((resolve, reject) => {
        geopoi.services.OMI.searchZoneByGCoord(coords, function(data) {
            if (data.length > 0) {
                resolve(data);
            } else {
                reject("Nessuna zona OMI trovata.");
            }
        }, 50);
    }).catch(error => {
        console.error(error);
        return [];
    });

    // Se non ci sono dati, non procediamo oltre
    if (omiData.length === 0) {
        console.warn("Nessuna zona OMI trovata per queste coordinate.");
        return;
    }

    // Assegna i dati a G_omiData
    G_omiData = omiData;


    // Centrare la mappa sulla zona evidenziata
   // map_1.fitBounds(bounds);

    // Aprire il pannello informativo
    let panel = document.getElementById('omi-info-panel');
    panel.style.display = 'block';
    document.getElementById('omi-info-content').innerHTML = "<p>Caricamento dati zona OMI...</p>"; 
}


function getSemestreStringa(semestre) {
	return semestre.substr(0, 4) + '/' + semestre.substr(4);
}

function whenLayerReady(e) {
	var geom = e.target.geometry;
	var paths = geom.getPath();

	for (var i = 0; i < paths.length; i++) {
	  var path = paths[i];

	  var poligono = new geopoi.geoms.Polyline({
		path: path,
		strokeWeight: 4,
		strokeColor: 'white',
		strokeDash: "100 100"
	  });

	  layerZonaOMI.addGeom(poligono);
	}

	var item = G_omiData.find(function (item){
		var code = item.cod_city + '-' + item.code;
		return code == geom.code;
	});
	
	item.geometry = geom;
	var iLen = G_omiData.length; 
	var i;
	var bFinishLoad = false;
	//controllo che tutte gli elementi di G_omiData abbiano caricato la geometria
	for (i=0; i<iLen; ++i){
		
		if(!G_omiData[i].hasOwnProperty('geometry')){
			bFinishLoad = false;
			break;
		}
		
		bFinishLoad = true;
	}
	if(bFinishLoad){
		layerClick(globalEvt);
	}
	//console.log(geom);
	//geopoi.services.geocoder.getAdminAdj(geom, getAdminAdjCallback);
}

//RFATONE ::: KML PER PERIMETRI IDENTIFICAR FUNC PER KML SEM STORICI
function mostraPannelloDownload(titolo, prov, codcom, semestre, nomeComune = '---') {
    let panel = document.getElementById('download-panel');
    let title = panel.querySelector('h5');

	let semParametro = semestre;
	if(semestre == '0'){
		semParametro = semestreIniziale;
	}

	let infoDowload = nomeComune + ' (' + prov + ') - ' + semParametro.substr(0, 4) + '/' + semParametro.substr(4);
    let content = document.getElementById('download-content');
	let dizProv = $("#prov_omi option[value='"+prov+"']").text();

	if(titolo.indexOf("Provinciali") > 0) infoDowload = 'Provincia di ' + dizProv + ' - ' + semParametro.substr(0, 4) + '/' + semParametro.substr(4);
	else  infoDowload = 'Comune di ' + infoDowload;

    let linkKML = generaLinkPerimetri(prov, codcom, semParametro, "kml");
    let linkGML = generaLinkPerimetri(prov, codcom, semParametro, "gml");

    let html = `
        <h6>${infoDowload}</h6>
        <p><a href="${linkKML}" target="_blank">Scarica in formato KML</a></p>
        <p><a href="${linkGML}" target="_blank">Scarica in formato GML</a></p>
        <div class="form-check mt-3">
            
        </div>
    `;

    title.innerText = 'Download perimetri';
    content.innerHTML = html;
    panel.style.display = 'block';

    // 🔁 Aggiunge subito il listener dopo che l'elemento è stato inserito nel DOM
    //aggiungiListenerComuneSolo(codcom);
} 





function chiudiDownloadPanel() {
    // Chiudi il pannello
    document.getElementById('download-panel').style.display = 'none';

    // Rimuovi eventuali filtri
    map_1.userServerData.removeFilters();

    // Resetta anche lo stato della checkbox, se necessario
    document.getElementById("selezione").value = 0;
}
 


function ottieniParametriMappa(callback) {
    let center = G_mappa.getCenter();

    geopoi.services.geocoder.geocode(center, function(data) {
        if (data && data.length > 0) {
            let provincia = data[0].address.admin_level_2 || '---';
            let codcom = data[0].address.cod_cat || '---';
            let semestre = data[0].address.semestre || '20171';
            let nomeComune = data[0].address.city || '---';

            // Aggiorna il campo nascosto #comune per zone_per_comune
            document.getElementById("comune").value = nomeComune;

            // Richiama il callback con i dati
            callback(provincia, codcom, semestre, nomeComune);
        } else {
            console.error("Impossibile ottenere i parametri geografici dalla mappa.");

            // fallback
            document.getElementById("comune").value = 'Roma';
            callback('RM', 'H501', semestreIniziale, 'Roma');
        }
    });
}


 
// Funzione per generare il link di download dei perimetri
function generaLinkPerimetri(prov, codcom, semestre, formato) {
    const baseUrl = "perimetri.php";
    return `${baseUrl}?id=1&prov=${prov}&codcom=${codcom}&semestre=${semestre}&formato=${formato}`;
}




// Funzione per ottenere i parametri geografici dalla posizione centrale della mappa
function ottieniParametriMappa(callback) {
    let center = G_mappa.getCenter();

    // Esegui il reverse geocoding per ottenere provincia, codice comune e semestre
    geopoi.services.geocoder.geocode(center, function(data) {
        if (data && data.length > 0) {
            let provincia = data[0].address.admin_level_2 || '---';
            let codcom = data[0].address.cod_cat || '---';
            let semestre = $("#sem_storico_id").val() || '0'; // Valore predefinito se non trovato
			let nomeComune = data[0].address.city || '---';
			global_provincia = provincia;
			global_codcom = codcom;
			if(semestre == '0'){
				semestre = semestreIniziale;
			}

			// Callback con i parametri
            callback(provincia, codcom, semestre, nomeComune);
        } else {
            console.error("Impossibile ottenere i parametri geografici dalla mappa.");
        }
    });
}
 
 


function zonaOmiInfoCallback(data, zonaOmi, coords) {
    let html = "<h6>" + zonaOmi.city + " - Zona OMI " + zonaOmi.code + " - Semestre " + getSemestreStringa(zonaOmi.semester) + "</h6>";
    let numSchede = data.length;
    let panel = document.getElementById('omi-info-panel');
    let content = document.getElementById('omi-info-content');
	

    if (numSchede > 0) {
        html += "<p>Selezionare destinazione d'uso:</p>"; 
        for (let i = 0; i < numSchede; i++) {
            html += '<span class="omiLink">' + getOmiLink(data[i], zonaOmi, coords) + '</span><br>';
        }
    } else {
        html += "<p>Quotazioni non disponibili nella zona selezionata.</p>";
    }

    // Aggiorna il contenuto del pannellino
    //content.innerHTML = html;
    //panel.style.display = 'block';

	if (zoneIsChecked === 1) {
    	codcomPanel = zonaOmi?.cod_city || '';

		html += `
			<input type="hidden" id="codcomCorrente" value="${codcomPanel}">

			<div class="form-check mt-3 text-start">
				<input class="form-check-input" type="checkbox"
					id="chkComuneSoloFromPanel"
					${chkComuneSoloFromPanel === 1 ? 'checked' : ''}
					onchange="
						chkComuneSoloFromPanel = this.checked ? 1 : 0;
						aggiungiListenerComuneSolo(this.checked ? document.getElementById('codcomCorrente').value : null);
					">
				<label class="form-check-label" for="chkComuneSoloFromPanel">
				Mostra solo il comune selezionato
				</label>
			</div>
			`;
	}



    // Mostra il pannellino con il contenuto aggiornato
    content.innerHTML = html;
    panel.style.display = 'block';

	// 🔁 Aggiunge subito il listener dopo che l'elemento è stato inserito nel DOM
    aggiungiListenerComuneSolo(codcomPanel);
}
 

function layerClick(evt) {
	
	//se omi ci creiamo noi il popup
	if (evt.target && evt.target.geometry instanceof geopoi.geoms.Admin) {
		var zonaOmi = evt.target.geometry.getData();
		var localCallback = function(data) {
			zonaOmiInfoCallback(data, zonaOmi, evt);
		};
		//var html = '<h3>' + zonaOmi.city + ' zona OMI ' + zonaOmi.code + ' semestre ' + getSemestreStringa(zonaOmi.semester) + '</h1>';
		//html += '<p>Ricerca informazioni...</p>';
		//mappa.showPopUp(html, evt.coords, {
		//	offset: [0, 0]
		//});
		geopoi.services.OMI.getOMILinksInfo({
			cod_city: zonaOmi.cod_city,
			code: zonaOmi.code,
			semester: zonaOmi.semester
		}, localCallback);
		evt.stopPropagation();
		evt.preventDefault();
		
	} else {
		//globalEvt =  evt;
		//------------------------------------------------------------------------------
		var coords = geopoi.utils.getGCoord(globalEvt);
		
		var objCoord = coords.getCoords();
		
		var pin_geom = {
			"type": "Point",
			"coordinates": [objCoord.E, objCoord.N]
		  };
		
		var omiGeom = G_omiData;
		var geojson = [];
		var iLen = omiGeom.length;
		var i;
		var zonaOmi = null;
		var areaZona = []; //rfatone - array aree zona
		
		if(iLen > 1){
			var current_zona = null;
			for(i=0; i < iLen; ++i){
				geojson.push(geopoi.geoms.geom2geojson(omiGeom[i].geometry));
				geomZonaDel.push(omiGeom[i].geometry);//carico tutte le geometri per cancellare in futuro quelle di troppo
			}
			var j = 0;
			for(i=0; i<iLen; i++){
				current_zona = geojson[i];
				current_zona = $.parseJSON(current_zona);
				areaZona.push(turf.area(current_zona)); //rfatone - carico tutte le aree per capire qual'Ãš la piÃ¹ piccola
				geomZona.push(current_zona.geometry); //rfatone - carico tutte le geometrie
			}
			
			var minArea = Math.min.apply(null, areaZona); //rfatone - definisco l'area minima
			var minIndex = areaZona.indexOf(minArea); //rfatone - indice area minima per puntare la giusta zona
			
			//rfatone - se l'area Ãš la piÃ¹ piccola ed il pin ricade al suo interno la zona Ãš quella giusta
			if(turf.booleanContains(geomZona[minIndex], pin_geom)){
				zonaOmi = omiGeom[minIndex];
				geomZona.splice(minIndex, 1); //rimuovo la geometria valida dall'array per procedere successivamente alla pulizia del layer OMI
				geomZonaDel.splice(minIndex, 1); //rimuovo la geometria valida dall'array per procedere successivamente alla pulizia del layer OMI
			}else{
				zonaOmi = omiGeom[minIndex];
			}
		} else {
			zonaOmi = omiGeom[0];
		}
		
		//rfatone nuova gestionje layer OMI [7]
		//RFATONE ::: COMMENTO TEMPORANEO
		//G_mappa._layers[7].removeAllGeoms();
		//G_mappa._layers[7].setVisible(true);
		//G_mappa._layers[7].addGeom(zonaOmi.geometry);
		
		if(zonaOmi){
			//var html = '<h3>' + zonaOmi.city + ' zona OMI ' + zonaOmi.code + ' semestre ' + getSemestreStringa(zonaOmi.semester) + '</h1>';
			//html += '<p>Ricerca informazioni...</p>';
			/*popup parte 1
			mappa.showPopUp(html, coords, {
				offset: [0, 0]
			});
			*/
			//CHIAMATA WEBKIT VERSO IOS
			//sendPopupInfo(html);
			
			var localCallback = function(data) {
				console.log("inside layerClick - if zonaomi true - zonaOmi.cod_city: " + zonaOmi.cod_city + ", zonaOmi.code: " + zonaOmi.code + ",zonaOmi.semester: " + zonaOmi.semester);
				zonaOmiInfoCallback(data, zonaOmi, globalEvt);
			};
			geopoi.services.OMI.getOMILinksInfo({
				cod_city: zonaOmi.cod_city,
				code: zonaOmi.code,
				semester: zonaOmi.semester
			}, localCallback);
		}
	}

}

function getOmiLink(dati, zonaOmi, mapCenter) {
    var webURI = "stampaomi.php?"; // Ora punta al file nella root del progetto
    var link = webURI + zonaOmi.cod_city + "/" + dati.link_zona + "/" + zonaOmi.semester + "/" + dati.descr_tipologia.substr(0, 1) + "/" 
		+ zonaOmi.code + "/" + mapCenter.coords.E + "/" + mapCenter.coords.N;

    return '<a href="' + link + '" target="_blank" class="omi-link">' + dati.descr_tipologia + '</a>';
}



//RFATONE ::: GESTIONE ESCLUSIVA MODALITA DI RICERCA INDIRIZZO E RICERCA PER ZONA CON TENDINE
document.addEventListener("DOMContentLoaded", function () {
  const provOmiSelect = document.getElementById("prov_omi");
  const comOmiSelect = document.getElementById("com_omi");
  const selectOmi = document.getElementById("select_omi");

  console.log("JS ATTIVO — DOMContentLoaded");

  // 🔹 1. Carica province
  fetch(`zoneomi.php?richiesta=1`)
    .then(res => res.json())
    .then(data => {
      console.log("Province:", data);
      provOmiSelect.innerHTML = '<option value="">Seleziona una provincia</option>';
      data.forEach(item => {
        const opt = document.createElement("option");
        opt.value = sanitizeText(item.PROVINCIA);
        opt.textContent = sanitizeText(item.DIZIONE);
        provOmiSelect.appendChild(opt);
      });
    })
    .catch(err => {
      console.error("Errore caricamento province:", err);
    });

  // 🔹 2. Carica comuni al cambio provincia
  provOmiSelect.addEventListener("change", function () {
    const prov = this.value;
    console.log("Provincia selezionata:", prov);

    if (!prov) return;

    fetch(`zoneomi.php?richiesta=2&prov=${prov}`)
      .then(res => res.json())
      .then(data => {
        console.log("Comuni:", data);
        comOmiSelect.innerHTML = '<option value="">Seleziona un comune</option>';
        data.forEach(item => {
          const opt = document.createElement("option");
          opt.value = sanitizeText(item.CODCOM);
          opt.textContent = sanitizeText(`${item.DIZIONE} (${item.CODCOM})`);
          comOmiSelect.appendChild(opt);
        });
      })
      .catch(err => console.error("Errore caricamento comuni:", err));
  });

  // 🔹 3. Carica zone al cambio comune
  comOmiSelect.addEventListener("change", function () {
    const codcom = this.value;
    console.log("Comune selezionato:", codcom);

    if (!codcom) return;

    fetch(`zoneomi.php?richiesta=3&codcom=${codcom}`)
      .then(res => res.json())
      .then(data => {
        console.log("Zone OMI:", data);
        selectOmi.innerHTML = '<option value="">Seleziona una zona</option>';
        data.forEach(item => {
          const opt = document.createElement("option");
          opt.value = sanitizeText(item.ZONA);
          opt.textContent = sanitizeText(`${item.ZONA} (${item.DIZIONE})`);
          selectOmi.appendChild(opt);
        });
      })
      .catch(err => console.error("Errore caricamento zone:", err));
  });

});






document.addEventListener("DOMContentLoaded", function () {

const slider = document.getElementById("sliderOpac");
const plusBtn = document.getElementById("plusButtonOpac");
const minusBtn = document.getElementById("minusButtonOpac");

if (slider && plusBtn && minusBtn) {
  // Funzione per sincronizzare slider con opacità
  const sincronizzaSlider = (val) => {
    slider.value = val;
    slider.style.background = `linear-gradient(to right, #0d6efd ${val}%, #ccc ${val}%)`;
  };

  // Slider spostato manualmente
  slider.addEventListener("input", function () {
    const val = parseInt(this.value);
    sincronizzaSlider(val);
    const delta = (val / 100) - getCurrentOMIOpacity(); // Differenza
    modificaOpacitaOMILayer(delta);
  });

  // Bottone +
  plusBtn.addEventListener("click", function () {
    let val = parseInt(slider.value);
    if (val < 100) {
      val += 10;
      sincronizzaSlider(val);
      modificaOpacitaOMILayer(+0.1);
    }
  });

  // Bottone -
  minusBtn.addEventListener("click", function () {
    let val = parseInt(slider.value);
    if (val > 0) {
      val -= 10;
      sincronizzaSlider(val);
      modificaOpacitaOMILayer(-0.1);
    }
  });

  // Inizializzazione al 50%
  sincronizzaSlider(50);
  //modificaOpacitaOMILayer(0); // Imposta stato coerente iniziale
}
















  const provOmiSelect = document.getElementById("prov_omi");
  const comOmiSelect = document.getElementById("com_omi");
  const selectOmi = document.getElementById("select_omi");
  const selectSemestri = document.getElementById("sem_storico_id");
  let ultimaZonaOmi = null;

  // Popola la select delle province<?php } ?>
  fetch("zoneomi.php?richiesta=1")
    .then(response => {
      if (!response.ok) throw new Error("Errore nella richiesta");
      return response.json();
    })
    .then(data => {
      provOmiSelect.innerHTML = '<option value="">Seleziona una provincia</option>';
      data.forEach(item => {
        const option = document.createElement("option");
        option.value = sanitizeText(item.PROVINCIA);
        option.textContent = sanitizeText(item.DIZIONE);
        provOmiSelect.appendChild(option);
      });
    })
    .catch(error => {
      console.error("Errore nel caricamento delle province:", error);
      provOmiSelect.innerHTML = '<option value="">Errore nel caricamento</option>';
    });

  // Popola la select dei semestri storici <?php } ?>
  fetch("zoneomi.php?richiesta=5")
    .then(response => {
      if (!response.ok) throw new Error("Errore nella richiesta");
      return response.json();
    })
    .then(data => {
      selectSemestri.innerHTML = '<option value="0">Seleziona un semestre</option>';
	  let i = 0;
      data.forEach(item => {
		if(i==0){
			semestreIniziale = sanitizeText(item.SEMESTRE);
			i = 1;
		}
        const option = document.createElement("option");
		option.value = sanitizeText(item.SEMESTRE);
		option.textContent = sanitizeText(item.SEMESTRE.substr(0, 4) + '/' + item.SEMESTRE.substr(4));
		selectSemestri.appendChild(option);
      });
    })
    .catch(error => {
      console.error("Errore nel caricamento dei semestri storici:", error);
      selectSemestri.innerHTML = '<option value="">Errore nel caricamento</option>';
    });

  // Al cambio della provincia, carica i comuni
  provOmiSelect.addEventListener("change", async function () {
    const selectedProv = provOmiSelect.value;

    comOmiSelect.innerHTML = '';
    selectOmi.innerHTML = '';

    if (!selectedProv) {
      comOmiSelect.innerHTML = '<option value="">Seleziona un comune</option>';
      selectOmi.innerHTML = '<option value="">Seleziona una zona</option>';
      return;
    }

    comOmiSelect.innerHTML = '<option value="">Caricamento comuni...</option>';
    selectOmi.innerHTML = '<option value="">Seleziona una zona</option>';

    try {
      const response = await fetch(`zoneomi.php?richiesta=2&prov=${selectedProv}`);
      if (!response.ok) throw new Error("Errore nella richiesta comuni");
      const data = await response.json();

      comOmiSelect.innerHTML = '<option value="">Seleziona un comune</option>';
      data.forEach(item => {
        const option = document.createElement("option");
        option.value = sanitizeText(item.CODCOM);
        option.textContent = sanitizeText(`${item.DIZIONE} (${item.CODCOM})`);
        comOmiSelect.appendChild(option);
      });
    } catch (error) {
      console.error("Errore nel caricamento dei comuni:", error);
      comOmiSelect.innerHTML = '<option value="">Errore nel caricamento</option>';
    }
  });

  // Al cambio del comune, carica le zone OMI
  comOmiSelect.addEventListener("change", async function () {
    const selectedCodcom = comOmiSelect.value;

    selectOmi.innerHTML = '';

    if (!selectedCodcom) {
      selectOmi.innerHTML = '<option value="">Seleziona una zona</option>';
      return;
    }

    selectOmi.innerHTML = '<option value="">Caricamento zone...</option>';

    try {
      const response = await fetch(`zoneomi.php?richiesta=3&codcom=${selectedCodcom}`);
      if (!response.ok) throw new Error("Errore nella richiesta zone OMI");
      const data = await response.json();

      selectOmi.innerHTML = '<option value="">Seleziona una zona</option>';
      data.forEach(item => {
        const option = document.createElement("option");
        option.value = sanitizeText(item.ZONA);
        option.textContent = sanitizeText(`${item.ZONA} (${item.DIZIONE})`);
        selectOmi.appendChild(option);
      });
    } catch (error) {
      console.error("Errore nel caricamento delle zone OMI:", error);
      selectOmi.innerHTML = '<option value="">Errore nel caricamento</option>';
    }
  });

 


  // Al cambio della zona OMI, carica i dettagli con await
  selectOmi.addEventListener("change", async function () {
    const selectedOption = selectOmi.options[selectOmi.selectedIndex];
    const zonaCode = selectedOption?.value || "";

    if (!zonaCode || !selectedOption.textContent.includes("(")) {
      console.warn("Zona OMI non valida");
      return;
    }

    /*const match = selectedOption.textContent.match(/\((.*?)\)$/);
    if (!match) {
      console.warn("Dizione non trovata nella stringa dell'opzione");
      return;
    }

    const city = match[1];*/

	const comuneOption = comOmiSelect.options[comOmiSelect.selectedIndex];
	const city = comuneOption.value;

    try {
      const data = await geopoi.services.OMI.searchZone({ city: city, code: zonaCode });

        ultimaZonaOmi = data[0];
        const { E, N } = ultimaZonaOmi.location;

        console.log("Coord:", E, N);
        G_mappa.setCenter(new geopoi.maps.Gcoord(E, N, geopoi.maps.sref.WGS84));
		G_mappa.setZoom(14);
      
    } catch (err) {
    	console.error("Errore nella chiamata a searchZone:", err);
    }
  });

	// Al cambio del semestre disegno la geometria.
	selectSemestri.addEventListener("change", async function () {
		//RFATONE ::: APPENA ENTRO PULISCO GEOMETRIE ZONE/FASCE ETC
		var posizioneSemestre;
		map_1.userServerData.removeAllSelected();
		let selectedSem = selectSemestri.value;
		posizioneSemestre = $("#location-info").text().indexOf("Semestre: ") + 10; // 10 sono i caratteri della stringa 'Semestre: ' //
		$("#location-info").text($("#location-info").text().substr(0, posizioneSemestre) + selectedSem );
		
		if(layerZonaOMI && (layerZonaOMI.getGeoms().length > 0)){
			layerZonaOMI.removeAllGeoms();
		}

		if(poligoniEvidenziati.length > 0){
			for (var pol = 0; pol < poligoniEvidenziati.length; pol++) {
				vectorLayer.removeGeom(vectorLayer.getGeom(poligoniEvidenziati[pol]));
			}
		}
		poligoniEvidenziati = [];

		if($("#sem_storico_id").prop("selectedIndex") == 0){
			$("#switch-zoneOMI").prop('checked', false).trigger('change');
			if(vectorLayer){
				vectorLayer.removeAllGeoms();
			}
			return;
		}

		if($("#sem_storico_id").prop("selectedIndex") == 1){
			if(vectorLayer){
				vectorLayer.removeAllGeoms();
			}
			$("#switch-zoneOMI").prop('checked', true).trigger('change');
		}else{
			// Se è attivo il checkbox delle Zone OMI, disattivalo e rimuovi layer
			const chkZone = document.getElementById("switch-zoneOMI");
			const chkFasce = document.getElementById("switch-fasceOMI");
			chkZone.checked = true;

			if ((chkZone && chkZone.checked) || (chkFasce && chkFasce.checked)) {
				console.log("🔄 Disattivo Visualizza Zone OMI perché è stato selezionato un semestre");
				if(poligono != null){
					layerZonaOMI.removeGeom(poligono);
				}

				//chkZone.checked = false;
				chkFasce.checked = false;
				if (typeof map_1 !== "undefined") {
					map_1.userServerData.removeAllSelected();
				}
				
				const slider = document.getElementById("sliderOpac");
				if (slider) {
					slider.disabled = true;
					slider.style.opacity = 0.5;
				}

			}

			try {
				if(G_zoom >= 9){
					$.extend({opacity : 0.65, zIndex : 6}, {map : G_mappa});
					vectorLayer = vectorLayer || new geopoi.layers.Vector('vec_zone',{opacity : 0.65, zIndex : 6});
					vectorLayer.removeAllGeoms();
					map_1.userServerData.removeAllSelected();
					//G_mappa.closePopUp();
					if(document.getElementById('omi-info-panel').style.display == 'block'){
						document.getElementById('omi-info-panel').style.display = 'none';
					}
					if(document.getElementById('download-panel').style.display == 'block'){
						document.getElementById('download-panel').style.display = 'none';
					}

					const response = await fetch(`zoneomi.php?richiesta=6&codcom=${global_codcom}&semestre=${selectedSem}`);
					if (!response.ok) throw new Error("Errore nella richiesta zone OMI");
					const data = await response.json(); // QUI "await" risolve la Promise

					disegnaKml(data);
					if(vectorActiveFirst == 0){
						vectorLayer.addListener('click', clickZoneStoriche.bind(this));
						vectorActiveFirst = 1;
					}
					vectorActive = true;
				}else{
					alert('La visuale è troppo alta');
				}
				
			} catch (error) {
				console.error("Errore nel caricamento delle zone OMI:", error);
				$("#sem_storico_id").prop("selectedIndex", 0);
				vectorActive = false;
				//selectOmi.innerHTML = '<option value="">Errore nel caricamento</option>';
			} 
		}
  });


// ESCLUSIONE RECIPROCA: reset indirizzo <-> tendine OMI
const indirizzoInput = document.getElementById("autocompleteInput");
if (indirizzoInput) {
  // 1. Se scrivo un indirizzo, resetto le tendine zona OMI
  indirizzoInput.addEventListener("input", function () {
    if (this.value.trim() !== "") {
	  poligoniEvidenziati = [];
      provOmiSelect.selectedIndex = 0;
      comOmiSelect.innerHTML = '<option value="">Attendere...</option>';
      selectOmi.innerHTML = '<option value="">Attendere...</option>';
		if(document.getElementById('omi-info-panel').style.display == 'block'){
			document.getElementById('omi-info-panel').style.display = 'none';
		}
		if(document.getElementById('download-panel').style.display == 'block'){
			document.getElementById('download-panel').style.display = 'none';
		}
      // Disattiva filtro comune e checkbox se attivi
      const chk = document.getElementById("chkComuneSoloFromPanel");
      if (chk && chk.checked) {
        chk.checked = false;
        chkComuneSoloFromPanel = 0;
        if (typeof G_mappa !== "undefined") {
          G_mappa.userServerData.removeFilters("Comune");
        }
      }
    }

	// Reset anche della tendina semestri
    const selectSem = document.getElementById("sem_storico_id");
    if (selectSem) {
      selectSem.selectedIndex = 0;
      // Rimuovi anche le geometrie storiche se presenti
      if (typeof vectorLayer !== "undefined" && vectorLayer) {
        vectorLayer.removeAllGeoms();
        vectorActive = false;
      }
    }

  });

  // 2. Se seleziono qualsiasi elemento nelle 3 tendine, svuoto l'indirizzo
  [provOmiSelect, comOmiSelect, selectOmi].forEach(select => {
    select.addEventListener("change", function () {
      if (this.value !== "") {
        indirizzoInput.value = "";
		if(document.getElementById('omi-info-panel').style.display == 'block'){
			document.getElementById('omi-info-panel').style.display = 'none';
		}
		if(document.getElementById('download-panel').style.display == 'block'){
			document.getElementById('download-panel').style.display = 'none';
		}
        // Disattiva filtro comune e checkbox se attivi
        const chk = document.getElementById("chkComuneSoloFromPanel");
        if (chk && chk.checked) {
          chk.checked = false;
          chkComuneSoloFromPanel = 0;
          if (typeof G_mappa !== "undefined") {
            G_mappa.userServerData.removeFilters("Comune");
          }
        }
      }
    });
  });
}


});


function aggiungiListenerComuneSolo(codcom) {
    const chk = document.getElementById("chkComuneSoloFromPanel");

    if (!chk) {
        console.warn("⚠️ Checkbox non trovata nel DOM.");
        return;
    }


        if (chk.checked) {
			chkComuneSoloFromPanel = 1;
            console.log("✔️ Attivo filtro per comune:", codcom);
            if (typeof G_mappa !== "undefined") {
                G_mappa.userServerData.addFilters("Comune", codcom);
            }
            if (typeof zone_per_comune === "function") {
                zone_per_comune(0, codcom);
            }
        } else {
			chkComuneSoloFromPanel = 0;
            console.log("❌ Rimuovo filtro per comune:", codcom);
            if (typeof G_mappa !== "undefined") {
                G_mappa.userServerData.removeFilters("Comune", codcom);
            }
            const sel = document.getElementById("selezione");
            if (sel) sel.value = 0;
        }


	/*
    chk.addEventListener("change", function () {
        if (this.checked) {
            console.log("✔️ Attivo filtro per comune:", codcom);
            if (typeof G_mappa !== "undefined") {
                G_mappa.userServerData.addFilters("Comune", codcom);
            }
            if (typeof zone_per_comune === "function") {
                zone_per_comune(0, codcom);
            }
        } else {
            console.log("❌ Rimuovo filtro per comune:", codcom);
            if (typeof G_mappa !== "undefined") {
                G_mappa.userServerData.removeFilters("Comune", codcom);
            }
            const sel = document.getElementById("selezione");
            if (sel) sel.value = 0;
        }
    });*/
}



function aggiornaOpacitaDaValoreSlider(valorePercentuale) {
  // Imposta colore dinamico sullo slider
  const slider = document.getElementById("sliderOpac");
  slider.style.background = `linear-gradient(to right, #0d6efd ${valorePercentuale}%, #ccc ${valorePercentuale}%)`;

  // Calcola opacità (da 0 a 1) e applicala alla mappa
  const opacita = valorePercentuale / 100;

  // Supponendo che tu abbia un layer con `setOpacity()`
  if (typeof G_mappa !== "undefined" && G_mappa.userServerData) {
    G_mappa.userServerData.setOpacity(opacita);
  }

  // Debug
  console.log("🎯 Opacità aggiornata:", opacita);
}


function getCurrentOMIOpacity() {
  const layerOMI = G_mappa?.getServerLayer('OMI');
  if (!layerOMI) return 0;
  return layerOMI.getOpacity();
}


function disegnaKml (objKml){
        let _this = this;
		let geom = objKml.dat;
		let oGeoJSON = {};
		let oGeometry = {};
		$.each(geom.features, function (i,obj) {
			let sLabel = obj.properties.descZona;

			oGeoJSON.id = obj.id;
			oGeoJSON.type = obj.type;

			let color1 = obj.style.LineStyle.color;
			let color2 = obj.style.PolyStyle.color;

			let c1 = color1.substr(2);
			c1 = c1.substr(4,2) + c1.substr(2,2) + c1.substr(0,2);
			let o1 = parseInt(color1.substr(0,2),16) / 255;
			let c2 = color2.substr(2);
			c2 = c2.substr(4,2) + c2.substr(2,2) + c2.substr(0,2);
			let o2 = parseInt(color2.substr(0,2),16) / 255;


			oGeoJSON.properties = {
				'info' :  obj.properties
				,"attributes": {
					"label": sLabel
					,"strokeWeight" : '0.1%'
					,"strokeOpacity": o1
					,"strokeColor" : '#'+c1
					,"fillColor": '#'+c2
					,"fillOpacity": o2
					,"visible": true
					,"zindex": 3
				}
			};

			oGeoJSON.geometry = obj.geometry;

			let sJson = JSON.stringify(oGeoJSON);

			let bounds = null;
			vectorLayer.addGeoJson(sJson, null);
		});

		/*
		let bounds = vectorLayer.getBounds();
		if(bounds){
			G_mappa.fitBounds(bounds, G_mappa.getZoom());
		}
		*/
		vectorLayer.addToMap(G_mappa);
		//geopoi.sdk.opacity("opacita_2", {map: G_mappa, tooltip: true, vertical: false, slider: true, size: 430});

    };
	
function clickZoneStoriche(e){
	let infoPuntoZonaStorica = e.target.geometry.getData();
	var geomStorica = e.target.geometry;
	let lonlat = e.coords;
	gcoord = new geopoi.maps.Gcoord(lonlat.E, lonlat.N, geopoi.maps.sref.WGS84);
	geopoi.services.OMI.searchZoneByGCoord(gcoord, getInfoPuntoZonaStorica.bind(this, infoPuntoZonaStorica));

	if(poligoniEvidenziati.length > 0){
		for (var pol = 0; pol < poligoniEvidenziati.length; pol++) {
			vectorLayer.removeGeom(vectorLayer.getGeom(poligoniEvidenziati[pol]));
		}
		poligoniEvidenziati = [];
	}
	//evidenziaZonaOMI storica(gcoord);
	var paths = geomStorica.getPath();
	for (var i = 0; i < paths.length; i++) {
	  var path = paths[i];

	  var poligono = new geopoi.geoms.Polyline({
		path: path,
		strokeWeight: 4,
		strokeColor: 'white',
		strokeDash: "100 100"
	  });
	  poligoniEvidenziati[i] = poligono.id;
	  vectorLayer.addGeom(poligono);
	}

};

function getInfoPuntoZonaStorica(infoPuntoZonaStorica, ret){
	let _this = this;

	let infoPuntoZona = null;
	if (ret.length > 0){
		infoPuntoZona = ret[0];
		geopoi.services.OMI.getOMILinksInfo({
			cod_city: infoPuntoZonaStorica.properties.info.codCom,
			code: infoPuntoZonaStorica.properties.info.zona,
			semester: $("#sem_storico_id").val()
		}, mostraPopUpZonaStorica.bind(_this, infoPuntoZonaStorica, infoPuntoZona));
	}
};

function mostraPopUpZonaStorica (infoPuntoZonaStorica, infoPuntoZona, ret){
	let semestre = $("#sem_storico_id").val();
	let html = "<h6>" + infoPuntoZona.city + ' (' + infoPuntoZona.admin_level_2 + ') - Zona OMI ' + infoPuntoZonaStorica.properties.info.zona + ' - Semestre ' + getSemestreStringa(semestre) + '</h6>';
    let panel = document.getElementById('omi-info-panel');
    let content = document.getElementById('omi-info-content');
	let datiZonaStorica = {
		admin_level_2: infoPuntoZona.admin_level_2,
		cod_city: infoPuntoZona.cod_city,
		semester: $("#sem_storico_id").val(),
		code: infoPuntoZonaStorica.properties['info'].zona
	};
 	let centroide = {
	  coords: {
		E: infoPuntoZona.location.E,
		N: infoPuntoZona.location.N
	  }
	};

	$.ajax({
		url: `zoneomi.php?richiesta=8&codcom=${infoPuntoZona.cod_city}&semestre=${semestre}&zo=${infoPuntoZonaStorica.properties['info'].zona}`,
		type: 'GET', // o 'POST', 'PUT', ecc.
		dataType : 'json',
		async: false, // Rende la richiesta sincrona
		success: function(data) {
			var varWebURI;
			var varLink;
			if(data.length > 0){
				html += "<p>Selezionare destinazione d'uso:</p>"; 
				for (let i = 0; i < data.length; i++) {
					varWebURI = "stampaomi.php?"; // Ora punta al file nella root del progetto
					varLink = varWebURI + datiZonaStorica.cod_city + "/" + data[i].LINK_ZONA + "/" + datiZonaStorica.semester + "/" + data[i].DESCR_TIPOLOGIA.substr(0, 1) + "/" 
						+ datiZonaStorica.code + "/" + centroide.coords.E + "/" + centroide.coords.N;
					html += '<span class="omiLink"><a href="' + varLink + '" target="_blank" class="omi-link">' + data[i].DESCR_TIPOLOGIA + '</a></span><br>';
				}
			}else{
				html += "<p>Quotazioni non disponibili nella zona selezionata.</p>";
			}
		},
		error: function(jqXHR, textStatus, errorThrown) {
			html += "<p>Quotazioni non disponibili nella zona selezionata.</p>";
		}
	});

    content.innerHTML = html;
    panel.style.display = 'block';
};

document.addEventListener("DOMContentLoaded", function () {
  const guidaBtn = document.getElementById("guida");

  if (guidaBtn) {
    guidaBtn.addEventListener("click", function () {
      window.open("https://www.agenziaentrate.gov.it/portale/web/guest/schede/fabbricatiterreni/omi/manuali-e-guide", "_blank");
    });
  }
});
