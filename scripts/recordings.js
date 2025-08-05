/****************************************************************************
 * recordings.js
 * openacousticdevices.info
 * July 2025
 *****************************************************************************/

/* global bootstrap */
/* global localiseTab */
/* global loadFile, clearPlot, getSampleRate, clearDragBox */
/* global createCoordinateInput, setCoordinateInputValue, getCoordinateInputValue */
/* global addMarker, removeMarker, updateMarker, moveMapViewToMarker */
/* global VALID_AUDIOMOTH_SAMPLE_RATES */

// TODO: Draw heat map
// TODO: Make sure heat map calc works with recordings longer than 60s (window selection will probably break)

const MAX_NAME_LENGTH = 24;

const recordingHandlers = {};
const sampleRatesInRecordings = {};

let shownId;

const sampleRateHolder = document.getElementById('sample-rate-holder');
const disabledSampleRateHolder = document.getElementById('disabled-sample-rate-holder');

const pasteModal = new bootstrap.Modal(document.getElementById('paste-modal'));

function getRecordingCount () {

    return Object.keys(recordingHandlers).length;

}

function checkCurrentSampleRateRadio () {

    const sampleRate = getSampleRate();

    const sampleRateRadios = document.querySelectorAll('input[name="sample-rate-radio"]');

    sampleRateRadios.forEach(radio => {

        radio.checked = VALID_AUDIOMOTH_SAMPLE_RATES[parseInt(radio.value, 10)] === sampleRate;

    });

}

function updateSampleRateUI () {

    const sampleRatePresence = VALID_AUDIOMOTH_SAMPLE_RATES.map(rate =>
        Object.values(sampleRatesInRecordings).includes(rate)
    );

    const sampleRateRadios = document.querySelectorAll('input[name="sample-rate-radio"]');
    const sampleRateLabels = document.querySelectorAll('td[name="sample-rate-label"]');

    for (let i = 0; i < sampleRateRadios.length; i++) {

        const radio = sampleRateRadios[i];
        const label = sampleRateLabels[i];

        if (sampleRatePresence[parseInt(radio.value, 10)]) {

            radio.disabled = false;
            label.style.color = 'black';

        } else {

            radio.disabled = true;
            label.style.color = 'grey';

        }

    }

}

function uncheckRecordingsWithUnselectedSampleRate () {

    const checkedSampleRate = VALID_AUDIOMOTH_SAMPLE_RATES[parseInt(document.querySelector('input[name="sample-rate-radio"]:checked').value, 10)];

    Object.entries(sampleRatesInRecordings).forEach(([uniqueId, sRate]) => {

        const checkbox = document.getElementById(`${uniqueId}-checkbox`);

        if (checkbox) {

            if (sRate !== checkedSampleRate) {

                checkbox.checked = false;
                checkbox.disabled = true;
                checkbox.style.color = 'red';

            } else {

                checkbox.disabled = false;

            }

        }

    });

}

function enableSampleRateUI () {

    sampleRateHolder.style.display = 'block';
    disabledSampleRateHolder.style.display = 'none';

    if (getRecordingCount() === 1) {

        checkCurrentSampleRateRadio();

    }

    uncheckRecordingsWithUnselectedSampleRate();

}

function disableSampleRateUI () {

    sampleRateHolder.style.display = 'none';
    disabledSampleRateHolder.style.display = 'block';

}

function loadRecordingFile (uniqueId) {

    if (shownId === uniqueId) {

        console.warn(`Recording with uniqueId ${uniqueId} is already shown.`);
        return;

    }

    const f = recordingHandlers[uniqueId];

    if (!f) {

        console.error(`No file handler found for uniqueId: ${uniqueId}`);
        return;

    }

    // Reset the style and enable the location button of the previously shown link
    if (shownId) {

        const previousLink = document.getElementById(`${shownId}-link`);

        if (previousLink) {

            previousLink.style.fontWeight = 'normal';

        }

    }

    shownId = uniqueId;

    // Make the current link text italic and disable its open button
    const currentLink = document.getElementById(`${uniqueId}-link`);
    const currentOpenButton = document.getElementById(`${uniqueId}-open-button`);

    if (currentLink) {

        currentLink.style.fontWeight = 'bold';

    }

    if (currentOpenButton) {

        currentOpenButton.disabled = true;

    }

    loadFile(f);

}

function updateMarkerLocationFromInputs (uniqueId, latInput, lonInput) {

    const latLocation = getCoordinateInputValue(latInput);
    const lonLocation = getCoordinateInputValue(lonInput);

    // Convert [degrees, hundredths, direction] to float
    const latFloat = (latLocation[0] + latLocation[1] / 100) * (latLocation[2] ? 1 : -1);
    const lonFloat = (lonLocation[0] + lonLocation[1] / 100) * (lonLocation[2] ? 1 : -1);

    updateMarker(uniqueId, latFloat, lonFloat);

}

function updateMarkerLocationInputs (uniqueId, lat, lon) {

    const latVal0 = Math.floor(Math.abs(lat));
    const latVal1 = Math.round((Math.abs(lat) - latVal0) * 100);
    const latDir = lat >= 0;

    const lonVal0 = Math.floor(Math.abs(lon));
    const lonVal1 = Math.round((Math.abs(lon) - lonVal0) * 100);
    const lonDir = lon >= 0;

    const latInput = document.getElementById(`${uniqueId}-lat-input-holder`);
    const lonInput = document.getElementById(`${uniqueId}-lon-input-holder`);

    setCoordinateInputValue(latInput, latVal0, latVal1, latDir);
    setCoordinateInputValue(lonInput, lonVal0, lonVal1, lonDir);

}

function addRecordingRow (fileHandler, lat, lon) {

    const fileName = fileHandler.name;

    const fileNameWithoutExtension = fileName.replace(/\.[^/.]+$/, ''); // Remove file extension

    // Check if a row with the same file name already exists
    const existingRows = document.querySelectorAll('.recording-link');

    for (const row of existingRows) {

        if (row.textContent === fileNameWithoutExtension || row.title === fileName) {

            return; // Exit if duplicate file name is found

        }

    }

    const templateRow = document.getElementById('recording-row-template');
    const newRow = templateRow.cloneNode(true);
    newRow.style.display = 'flex';

    const uniqueId = `recording-${getRecordingCount()}`;
    newRow.id = uniqueId;

    const checkbox = newRow.querySelector('.recording-checkbox');
    checkbox.id = `${uniqueId}-checkbox`;

    const link = newRow.querySelector('.recording-link');

    if (fileNameWithoutExtension.length > MAX_NAME_LENGTH) {

        link.innerHTML = `${fileNameWithoutExtension.slice(0, MAX_NAME_LENGTH) + '...'}`;

    } else {

        link.innerHTML = `${fileNameWithoutExtension}`;

    }

    link.title = fileName;

    link.id = `${uniqueId}-link`;

    // Loop through all other links and make them normal
    const allLinks = document.querySelectorAll('.recording-link');

    allLinks.forEach(l => {

        if (l.id !== link.id) {

            l.style.fontWeight = 'normal';

        }

    });

    link.style.fontWeight = 'bold';
    link.addEventListener('click', () => loadRecordingFile(uniqueId));

    const latInputHolder = newRow.querySelector('.coord-lat-input');
    latInputHolder.id = `${uniqueId}-lat-input-holder`;

    const lonInputHolder = newRow.querySelector('.coord-lon-input');
    lonInputHolder.id = `${uniqueId}-lon-input-holder`;

    const locationButton = newRow.querySelector('.recording-location-button');
    locationButton.id = `${uniqueId}-location-button`;
    locationButton.disabled = lat === 0 && lon === 0;
    locationButton.addEventListener('click', () => moveMapViewToMarker(uniqueId));

    const deleteButton = newRow.querySelector('.recording-delete-button');
    deleteButton.id = `${uniqueId}-delete-button`;
    deleteButton.addEventListener('click', () => removeRecordingRow(uniqueId));

    const container = templateRow.parentElement;
    container.appendChild(newRow);

    // Create coordinate inputs

    // If location is invalid, disable the location button
    function updateLocationButtonState () {

        const latLocation = getCoordinateInputValue(latInput);
        const lonLocation = getCoordinateInputValue(lonInput);

        // Convert [degrees, hundredths, direction] to float
        const latFloat = (latLocation[0] + latLocation[1] / 100) * (latLocation[2] ? 1 : -1);
        const lonFloat = (lonLocation[0] + lonLocation[1] / 100) * (lonLocation[2] ? 1 : -1);

        locationButton.disabled = latFloat === 0 && lonFloat === 0;

    }

    const latInput = createCoordinateInput(latInputHolder.id, true, () => {

        updateMarkerLocationFromInputs(uniqueId, latInput, lonInput);

        updateLocationButtonState();

    });

    const latVal0 = Math.floor(Math.abs(lat));
    const latVal1 = Math.round((Math.abs(lat) - latVal0) * 100); // Extract decimal part and round to 2 decimal places
    const latDir = lat >= 0;

    setCoordinateInputValue(latInput, latVal0, latVal1, latDir);

    const lonInput = createCoordinateInput(lonInputHolder.id, false, () => {

        updateMarkerLocationFromInputs(uniqueId, latInput, lonInput);

        updateLocationButtonState();

    });

    const lonVal0 = Math.floor(Math.abs(lon));
    const lonVal1 = Math.round((Math.abs(lon) - lonVal0) * 100);
    const lonDir = lon >= 0;

    setCoordinateInputValue(lonInput, lonVal0, lonVal1, lonDir);

    lonInput.style.marginLeft = '5px';

    recordingHandlers[uniqueId] = fileHandler;
    sampleRatesInRecordings[uniqueId] = getSampleRate();

    shownId = uniqueId;

    addMarker(lat, lon, fileNameWithoutExtension, uniqueId);

    updateSampleRateUI();

}

function removeRecordingRow (rowId) {

    const row = document.getElementById(rowId);

    if (row) {

        // Check if the row being removed is currently shown
        if (shownId === rowId) {

            const allRows = Array.from(document.querySelectorAll('.recording-row-template:not(#recording-row-template)'));
            const currentIndex = allRows.findIndex(r => r.id === rowId);

            // Find the next row to show
            const nextRow = allRows[currentIndex + 1] || allRows[currentIndex - 1];

            if (nextRow) {

                const nextUniqueId = nextRow.id;
                loadRecordingFile(nextUniqueId);

            } else {

                clearPlot();

                shownId = null;

                disableSampleRateUI();

            }

        }

        row.parentElement.removeChild(row);

        delete recordingHandlers[rowId];
        delete sampleRatesInRecordings[rowId];

        removeMarker(rowId);

        updateSampleRateUI();

        uncheckRecordingsWithUnselectedSampleRate();

        if (getRecordingCount() === 0) {

            clearDragBox();

            localiseTab.disabled = true;
            localiseTab.classList.add('disabled');

        }

    }

    if (getRecordingCount() === 1) {

        checkCurrentSampleRateRadio();

        uncheckRecordingsWithUnselectedSampleRate();

    }

}

function setRecordingElementsEnabled (enabled) {

    const buttons = document.querySelectorAll('.recording-show-button, .recording-delete-button');

    buttons.forEach(button => {

        button.disabled = !enabled;

    });

}

function enableRecordingRowElements () {

    setRecordingElementsEnabled(true);

}

function disableRecordingRowElements () {

    setRecordingElementsEnabled(false);

}

document.querySelectorAll('input[name="sample-rate-radio"]').forEach(radio => {

    radio.addEventListener('change', uncheckRecordingsWithUnselectedSampleRate);

});

document.addEventListener('paste', (event) => {

    const clipboardData = event.clipboardData || window.clipboardData;
    const pastedText = clipboardData.getData('text');

    const rows = pastedText.split('\n').map(row => row.split(',').map(cell => cell.trim()));

    event.preventDefault();

    if (rows.length > 0 && rows[0].length === 3) {

        rows.forEach(([fileName, lat, lon]) => {

            const recordingRow = Array.from(document.querySelectorAll('.recording-link')).find(link => link.textContent === fileName || link.title === fileName);

            if (recordingRow) {

                const uniqueId = recordingRow.id.replace('-link', '');

                const latInput = document.getElementById(`${uniqueId}-lat-input-holder`);
                const lonInput = document.getElementById(`${uniqueId}-lon-input-holder`);

                // Parse latitude and longitude
                let latFloat = parseFloat(lat);
                let lonFloat = parseFloat(lon);

                if (/[NS]$/i.test(lat)) {

                    latFloat *= lat.toUpperCase().endsWith('S') ? -1 : 1;

                }

                if (/[EW]$/i.test(lon)) {

                    lonFloat *= lon.toUpperCase().endsWith('W') ? -1 : 1;

                }

                if (!isNaN(latFloat) && !isNaN(lonFloat)) {

                    const latVal0 = Math.floor(Math.abs(latFloat));
                    const latVal1 = Math.round((Math.abs(latFloat) - latVal0) * 100);
                    const latDir = latFloat >= 0;

                    const lonVal0 = Math.floor(Math.abs(lonFloat));
                    const lonVal1 = Math.round((Math.abs(lonFloat) - lonVal0) * 100);
                    const lonDir = lonFloat >= 0;

                    setCoordinateInputValue(latInput, latVal0, latVal1, latDir);
                    setCoordinateInputValue(lonInput, lonVal0, lonVal1, lonDir);

                    updateMarker(uniqueId, latFloat, lonFloat);

                    const locationButton = document.getElementById(`${uniqueId}-location-button`);
                    locationButton.disabled = latFloat === 0 && lonFloat === 0;

                }

            }

        });

    } else {

        // Warn user that pasted text is in the wrong format
        pasteModal.show();

    }

});
