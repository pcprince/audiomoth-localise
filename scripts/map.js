/****************************************************************************
 * map.js
 * openacousticdevices.info
 * July 2025
 *****************************************************************************/

/* global L */
/* global updateMarkerLocationInputs */

// TODO: Show/hide markers

let map;

const markers = [];

function addMarker (lat, lon, fileName, uniqueId) {

    const currentZoom = markers.length === 0 ? 13 : map.getZoom();

    const marker = new L.marker([lat, lon], {draggable: true});

    marker.on('dragend', (event) => {

        const newLatLng = event.target.getLatLng();
        console.log(`Marker ${uniqueId} dragged to: ${newLatLng.lat}, ${newLatLng.lng}`);

        updateMarkerLocationInputs(uniqueId, newLatLng.lat, newLatLng.lng);

        updateMarkerLabel(uniqueId, fileName, newLatLng.lat, newLatLng.lng);

    });

    const formattedLabel = `
        <div>
            <strong>${fileName}</strong><br>
            Lat: ${lat}, Lon: ${lon}
        </div>
    `;

    marker.bindPopup(formattedLabel);
    marker.uniqueId = uniqueId;
    markers.push(marker);

    if (!(lat === 0 && lon === 0)) {

        marker.addTo(map);

        map.setView([lat, lon], currentZoom);

    }

}

function removeMarker (uniqueId) {

    const markerIndex = markers.findIndex(marker => marker.uniqueId === uniqueId);

    if (markerIndex !== -1) {

        const marker = markers[markerIndex];
        map.removeLayer(marker);
        markers.splice(markerIndex, 1);

    }

}

function updateMarkerLabel (uniqueId, fileName, lat, lon) {

    const marker = markers.find(marker => marker.uniqueId === uniqueId);

    if (marker) {

        const updatedLabel = `
            <div>
                <strong>${fileName}</strong><br>
                Lat: ${lat.toFixed(6)}, Lon: ${lon.toFixed(6)}
            </div>
        `;
        marker._popup.setContent(updatedLabel);

    }

}

function updateMarker (uniqueId, newLat, newLon) {

    const marker = markers.find(marker => marker.uniqueId === uniqueId);

    if (marker) {

        const oldLatLng = marker.getLatLng();

        marker.setLatLng([newLat, newLon]);

        // Add the marker to the map if it was originally at (0, 0) and is now at a different location
        if (oldLatLng.lat === 0 && oldLatLng.lng === 0 && !(newLat === 0 && newLon === 0)) {

            marker.addTo(map);

        }

        const fileName = marker.getPopup().getContent().split('<br>')[0].replace('<strong>', '').replace('</strong>', '');

        updateMarkerLabel(uniqueId, fileName, newLat, newLon);

    }

}

function moveMapViewToMarker (uniqueId) {

    const marker = markers.find(marker => marker.uniqueId === uniqueId);

    if (marker) {

        const latLng = marker.getLatLng();
        map.setView(latLng, map.getZoom());

    }

}

function setUpMap () {

    try {

        map = new L.Map('map-div', {
            center: [0, 0],
            zoom: 2
        });

    } catch (e) {

        console.log(e);

    }

    const attributionElement = document.getElementsByClassName('leaflet-control-attribution')[0];
    attributionElement.innerHTML = '<span>Open Street Map</span>';

    const osm = new L.TileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        minZoom: 1,
        maxZoom: 17,
        attribution: ''
    });

    map.addLayer(osm);

    // const myRenderer = L.canvas({ padding: 0.5 });

    // // Define coordinates for the polyline (London to Bristol)
    // const coordinates = [
    //     [51.5074, -0.1278], // London
    //     [51.4545, -2.5879]  // Bristol
    // ];

    // const line = L.polyline(coordinates, {renderer: myRenderer});
    // line.addTo(map);

}

setUpMap();
