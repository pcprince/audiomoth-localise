/****************************************************************************
 * index.js
 * openacousticdevices.info
 * June 2021
 *****************************************************************************/

/* global bootstrap */
/* global DATE_REGEX, TIMESTAMP_REGEX, SECONDS_IN_DAY, MIN_SAMPLE_RATE */
/* global STATIC_COLOUR_MIN, STATIC_COLOUR_MAX */
/* global Y_LABEL_COUNTS */

/* global calculateSpectrogramFrames, drawSpectrogram, readWav, checkHeader, readGuano */
/* global showSliceLoadingUI, hideSliceLoadingUI, loadPreview, drawPreviewWaveform, updateSelectionSpan, drawSliceSelection, showSliceModal, hideSliceModal, setSliceSelectButtonEventHandler, setSliceCancelButtonListener, saveCurrentSlicePosition, usePreviewSelection, moveSliceSelectionLeft, moveSliceSelectionRight */
/* global applyLowPassFilter, applyHighPassFilter, applyBandPassFilter, FILTER_NONE, FILTER_LOW, FILTER_BAND, FILTER_HIGH */
/* global playAudio, stopAudio, getTimestamp, createAudioContext */
/* global formatAxisUnits, getIncrementAndPrecision, formatTimeLabel */

/* global addSVGText, addSVGLine, clearSVG, addSVGRect, checkSVGLabelCutOff */

/* global prepareUI */
/* global getPassFiltersObserved, getCentreObserved */
/* global getFilterRadioValue, updateFilterLabel */
/* global updateFilterUI */
/* global lowPassFilterSlider, highPassFilterSlider, bandPassFilterSlider */
/* global getFilterSliderStep, setBandPass, setLowPassSliderValue, setHighPassSliderValue, roundToSliderStep */
/* global disableFilterUI, enableFilterUI */
/* global sampleRateChange */

/* global addRecordingRow, enableRecordingRowElements, disableRecordingRowElements, enableSampleRateUI, disableSampleRateUI */

/* global downsample, resampleOutputLength */

// Use these values to fill in the axis labels before samples have been loaded

const FILLER_SAMPLE_RATE = 384000;
const FILLER_SAMPLE_COUNT = FILLER_SAMPLE_RATE * 60;

// Error display elements

const errorSpan = document.getElementById('error-span');
const fileSelectionTitleSpan = document.getElementById('file-selection-title-span');
const browserErrorSpan = document.getElementById('browser-error-span');
const browserErrorSpanApp = document.getElementById('browser-error-span-app');
const ERROR_DISPLAY_TIME = 3000;

// File selection elements

const fileSelectionTitleDiv = document.getElementById('file-selection-title-div');
const fileButton = document.getElementById('file-button');
const disabledFileButton = document.getElementById('disabled-file-button');
const fileSpan = document.getElementById('file-span');
const fileInformationLink = document.getElementById('file-information-link');
const resampledSpan = document.getElementById('resampled-span');
const loadingSpan = document.getElementById('loading-span');

// File information modal
const informationModalDialog = document.getElementById('information-modal-dialog');
const artistSpan = document.getElementById('artist-span');
const commentSpan = document.getElementById('comment-span');
const guanoHolder = document.getElementById('guano-holder');
const informationDownloadButton = document.getElementById('information-download-button');
const informationClipboardButton = document.getElementById('information-clipboard-button');

const DEFAULT_INFORMATION_MODAL_WIDTH = 400;
const INFORMATION_MODAL_PADDING = 40;

// Recording slice UI
const sliceLoadingBorderSVG = document.getElementById('slice-loading-border-svg');
const sliceBorderSVG = document.getElementById('slice-border-svg');
const sliceReselectSpan = document.getElementById('slice-reselect-span');
const sliceReselectLink = document.getElementById('slice-reselect-link');
let showReselectLink = false;
let sliceSelectionCallback;

// Settings UI

const settingsModalButton = document.getElementById('settings-modal-button');
const settingsApplyButton = document.getElementById('settings-apply-button');
const settingsModal = new bootstrap.Modal(document.getElementById('settings-modal'));
const settingsFileTimeCheckbox = document.getElementById('settings-file-time-checkbox');
const settingsFileTimeLabel = document.getElementById('settings-file-time-label');
const settingsDynamicColoursCheckbox = document.getElementById('settings-dynamic-colours-checkbox');
const settingsMonochromeSelect = document.getElementById('settings-monochrome-select');

// Plot navigation buttons

const homeButton = document.getElementById('home-button');

const zoomInButton = document.getElementById('zoom-in-button');
const zoomOutButton = document.getElementById('zoom-out-button');

const panLeftButton = document.getElementById('pan-left-button');
const panRightButton = document.getElementById('pan-right-button');
const panLeftIcon = document.getElementById('pan-left-icon');
const panRightIcon = document.getElementById('pan-right-icon');
const panDoubleLeftIcon = document.getElementById('pan-double-left-icon');
const panDoubleRightIcon = document.getElementById('pan-double-right-icon');

// Time constant

const SECONDS_IN_A_MINUTE = 60;

// Minimum amount of time which can be viewed on the plot

const MIN_TIME_VIEW = 0.01;

// Minimum amount of time which can be viewed, in samples using the current sample rate

let minDisplayLength = FILLER_SAMPLE_COUNT;

// Multiplier for zooming in and out. Zoom out = current number of displayed samples * ZOOM_MULTIPLIER

const ZOOM_MULTIPLIER = 2;

// Current number of samples displayed on screen

let displayLength = FILLER_SAMPLE_COUNT;

// Offset within the sample set for displayed samples

let offset = 0;

// Zoom drag variables

let isDragging = false;
let dragStartX = 0;

// Is UI disabled?

let uiDisabled = false;

// Canvases

const spectrogramPlaybackCanvas = document.getElementById('spectrogram-playback-canvas'); // Canvas layer where playback progress
const spectrogramDragCanvas = document.getElementById('spectrogram-drag-canvas'); // Canvas layer where zoom overlay is drawn
const spectrogramThresholdCanvas = document.getElementById('spectrogram-threshold-canvas'); // Canvas layer where amplitude thresholded periods are drawn
const spectrogramCanvas = document.getElementById('spectrogram-canvas'); // Canvas layer where spectrogram is drawn
const spectrogramLoadingSVG = document.getElementById('spectrogram-loading-svg');
const spectrogramBorderSVG = document.getElementById('spectrogram-border-svg');

const timeLabelSVG = document.getElementById('time-axis-label-svg');
const timeAxisHeadingSVG = document.getElementById('time-axis-heading-svg');

// Y axis label canvases

const spectrogramLabelSVG = document.getElementById('spectrogram-label-svg');

// Heading used on the X axis ("Time (x)")

let xAxisHeading = 'Time (S)';

// Whether or not to dynamically generate a colour scheme for spectrograms

let useDynamicColours = false;

// Whether or not to use a monochrome colour palette

const COLOUR_MAP_DEFAULT = 0;
const COLOUR_MAP_MONOCHROME = 1;
const COLOUR_MAP_INVERSE_MONOCHROME = 2;
let colourMapIndex = COLOUR_MAP_DEFAULT;

// File variables

let fileHandler;
let unfilteredSamples;
let filteredSamples;
let sampleCount = 0;
let trueSampleCount = 0;
let sampleRate, trueSampleRate;
let processedSpectrumFrames;
let spectrumMin = Number.MAX_SAFE_INTEGER;
let spectrumMax = Number.MIN_SAFE_INTEGER;
let firstFile = true;

let artist = '';
let comment = '';
let possibleGuano = false;
let guanoData = [];

let resampledFile = false;

let originalSampleRate = 0;

let downsampledUnfilteredSamples;

// If a slice is selected, the amount all x labels should be offset by

let timeLabelOffset = 0;

// When navigating between slices of a larger file, transformations and downsampled sample rate need to be remembered

let prePanOffset = 0;
let prePanDisplayLength = 0;
let prePanSampleRate = 0;

// If file is sliced, the original size of the file in samples

let overallFileLengthSamples;
let originalFileLength = 0;

// Timestamp when file was recorded

let fileTimestamp = -1;
let fileTimezone = '';
let useFileTime = false;

// Drawing/processing flag

let drawing = false;

// Audio playback controls

const playButton = document.getElementById('play-button');
const playIcon = document.getElementById('play-icon');
const stopIcon = document.getElementById('stop-icon');

const playbackSpeedSelect = document.getElementById('playback-speed-select');

const volumeSelect = document.getElementById('volume-select');

// Whether or not audio is currently playing

let playing = false;

// Whether or not playback was stopped but a button press or the audio finishing

let manuallyStopped = false;

// Time taken for initial render, used to work out if future renders should disable the UI

let initialRenderCompletionTime = 0;

// If task (rendering/playback) is longer than this, disable buttons whilst playing

const DISABLE_BUTTON_BUSY_LENGTH = 0.5;

// Timeout object which controls playback tracker animation frames

let animationTimer;

// When preview UI opens, if it's a new file then the sample rate should change when a slice is selected, otherwise it should stay the same

let isNewFile = false;

// Warning modal which displays when window is too narrow

const resizeModal = new bootstrap.Modal(document.getElementById('resize-modal'));
const resizeModalDontTellAgainCheckbox = document.getElementById('resize-modal-dont-tell-again-checkbox');

// Warning modal which displays when the file loaded was recorded on a device without the clock set

const unsetClockModal = new bootstrap.Modal(document.getElementById('unset-clock-modal'));
const unsetClockModalDontTellAgainCheckbox = document.getElementById('unset-clock-modal-dont-tell-again-checkbox');

// Tabs

const recordingsTab = document.getElementById('recordings-tab');
const localiseTab = document.getElementById('localise-tab');

/**
 * @returns Boolean check if currently loaded file is a T.WAV AudioMoth file
 */
function isTWAV () {

    return fileSpan.innerText.includes('T.WAV');

}

/**
 * 0 - Default
 * 1 - Loading
 * 2 - Error
 * 3 - Blank
 * @param {number} index Which span to show
 */
async function displaySpans (index) {

    if (resampledFile) {

        resampledSpan.textContent = 'Resampled from ' + originalSampleRate / 1000 + ' to ' + trueSampleRate / 1000 + ' kHz.';

    } else {

        resampledSpan.textContent = '';

    }

    let recordedRegex0, found0, recordedRegex1, found1;
    let line;
    let canvas, ctx;
    let computedStyle, font, recordingTextWidth;
    let newModalWidth;

    switch (index) {

    case 0:
        fileSpan.style.display = '';
        resampledSpan.style.display = resampledFile ? '' : 'none';
        loadingSpan.style.display = 'none';
        errorSpan.style.display = 'none';
        fileButton.disabled = false;

        // Find the AudioMoth recording line and make sure it fits in the window

        recordedRegex0 = /^Recorded at (\d\d:\d\d:\d\d \d\d\/\d\d\/\d{4}) \(UTC([-|+]\d+)?:?(\d\d)?\) by AudioMoth [A-F0-9]{16}/;
        found0 = comment.match(recordedRegex0);
        recordedRegex1 = /^Recorded at (\d\d:\d\d:\d\d \d\d\/\d\d\/\d{4}) \(UTC([-|+]\d+)?:?(\d\d)?\) during deployment [A-F0-9]{16}/;
        found1 = comment.match(recordedRegex1);

        line = found0 ? found0[0] : '';
        line = found1 ? found1[0] : line;

        // Create an offscreen canvas to measure

        canvas = document.createElement('canvas');
        ctx = canvas.getContext('2d');

        computedStyle = window.getComputedStyle(fileSpan);
        font = `${computedStyle.fontSize} ${computedStyle.fontFamily}`;
        ctx.font = font;

        recordingTextWidth = ctx.measureText(line).width;

        newModalWidth = Math.max(DEFAULT_INFORMATION_MODAL_WIDTH, recordingTextWidth + INFORMATION_MODAL_PADDING);

        // If GUANO data exists, check the widest line fits in the window

        guanoData = [];

        guanoHolder.innerHTML = '';

        if (possibleGuano) {

            const result = await readGuano(fileHandler);

            if (result.success) {

                guanoHolder.innerHTML = '';

                guanoData = result.guano;

                let longestLineWidth = 0;

                const boldFont = 'bold ' + font;

                for (let i = 0; i < guanoData.length; i++) {

                    const titleSpan = document.createElement('span');
                    titleSpan.style = 'font-weight: bold; display: inline;';
                    titleSpan.innerText = guanoData[i][0] + ': ';

                    guanoHolder.appendChild(titleSpan);

                    const valueSpan = document.createElement('span');
                    valueSpan.style = 'display: inline;';

                    if (guanoData[i][0] === 'Loc Position') {

                        const [latitude, longitude] = guanoData[i][1].split(' ');
                        const googleMapsLink = `https://www.google.com/maps?q=${latitude},${longitude}`;
                        valueSpan.innerHTML = `<a href="${googleMapsLink}" target="_blank">${latitude}, ${longitude}</a>`;

                    } else {

                        valueSpan.innerText = guanoData[i][1];

                    }

                    guanoHolder.appendChild(valueSpan);

                    const breakElement = document.createElement('br');

                    guanoHolder.appendChild(breakElement);

                    ctx.font = boldFont;
                    const titleWidth = ctx.measureText(guanoData[i][0] + ': ').width;

                    ctx.font = font;
                    const valueWidth = ctx.measureText(guanoData[i][1]).width;

                    const totalWidth = titleWidth + valueWidth;

                    longestLineWidth = Math.max(longestLineWidth, totalWidth);

                }

                newModalWidth = Math.max(newModalWidth, longestLineWidth + INFORMATION_MODAL_PADDING);

            }

            informationModalDialog.style = `min-width: ${newModalWidth}px !important; max-width: ${newModalWidth}px !important;`;

            guanoHolder.style.display = !guanoData ? 'none' : '';

            artistSpan.innerText = artist;
            commentSpan.innerText = comment;

            fileInformationLink.style.display = artist !== '' || comment !== '' || guanoData.length > 0 ? '' : 'none';

            artistSpan.style.display = (artist === '') ? 'none' : '';
            commentSpan.style.display = (comment === '') ? 'none' : '';

            informationDownloadButton.disabled = artist === '';
            informationClipboardButton.disabled = artist === '';

        }

        sliceReselectSpan.style.display = showReselectLink ? '' : 'none';

        break;

    case 1:
        loadingSpan.style.display = '';
        fileSpan.style.display = 'none';
        fileInformationLink.style.display = 'none';
        resampledSpan.style.display = 'none';
        errorSpan.style.display = 'none';
        sliceReselectSpan.style.display = 'none';
        break;

    case 2:
        errorSpan.style.display = '';
        fileSpan.style.display = 'none';
        fileInformationLink.style.display = 'none';
        loadingSpan.style.display = 'none';
        resampledSpan.style.display = 'none';
        sliceReselectSpan.style.display = 'none';
        fileButton.disabled = false;
        break;

    case 3:
        errorSpan.style.display = 'none';
        loadingSpan.style.display = 'none';
        fileInformationLink.style.display = 'none';
        resampledSpan.style.display = 'none';
        sliceReselectSpan.style.display = 'none';
        fileSpan.innerText = '';
        fileButton.disabled = false;

    }

}

function getInformationString () {

    let str = '';

    str += artist + '\n';
    str += comment + '\n';

    for (let i = 0; i < guanoData.length; i++) {

        str += guanoData[i][0] + ': ' + guanoData[i][1] + '\n';

    }

    return str;

}

informationDownloadButton.addEventListener('click', () => {

    const downloadElement = document.createElement('a');
    downloadElement.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(getInformationString()));

    const infoFileName = fileSpan.innerText.replace(/\.wav|\.WAV/, '.txt');

    downloadElement.setAttribute('download', infoFileName);

    downloadElement.style.display = 'none';
    document.body.appendChild(downloadElement);

    downloadElement.click();

    document.body.removeChild(downloadElement);

});

informationClipboardButton.addEventListener('click', () => {

    navigator.clipboard.writeText(getInformationString());

});

/**
 * Convert a time in seconds to a pixel value on the screen, given the current zoom level
 * @param {number} seconds A length of time in seconds
 * @returns How many horizontal pixels on-screen portray this amount of time
 */
function samplesToPixels (samples) {

    const pixels = samples / displayLength * spectrogramCanvas.width;

    return pixels;

}

/**
 * Gets sample rate, returning a filler value if no samples have been loaded yet
 * @returns Sample rate
 */
function getTrueSampleRate () {

    return (sampleCount !== 0) ? trueSampleRate : FILLER_SAMPLE_RATE;

}

/**
 * Gets sample rate, returning a filler value if no samples have been loaded yet
 * @returns Sample rate
 */
function getSampleRate () {

    return (sampleCount !== 0) ? sampleRate : FILLER_SAMPLE_RATE;

}

/**
 * Add borders to all plots
 */
function drawBorders () {

    const canvases = [spectrogramBorderSVG, sliceLoadingBorderSVG, sliceBorderSVG];

    for (let i = 0; i < canvases.length; i++) {

        const w = canvases[i].width.baseVal.value;
        const h = canvases[i].height.baseVal.value;

        addSVGRect(canvases[i], 0, 0, w, h, 'black', 2, false);

    }

}

/**
 * Fill in the y axis labels for the two plots and their shared x axis labels
 */
function drawAxisLabels () {

    // Length of lines used to denote each axis division

    const xMarkerLength = 4;
    const yMarkerLength = 4;

    // Draw x axis labels

    clearSVG(timeLabelSVG);

    // If no file has been loaded, use a filler sample count/rate

    const currentSampleRate = getSampleRate();

    let currentSampleCount = (sampleCount !== 0) ? sampleCount : FILLER_SAMPLE_COUNT;
    currentSampleCount = Math.max(currentSampleCount, originalFileLength);

    let label = 0;

    // Get the label increment amount and label decimal precision

    let incrementPrecision;

    const msOffset = fileTimestamp - Math.floor(fileTimestamp);

    // If file time is enabled, you may need to take into account milliseconds when positioning labels
    if (useFileTime && fileTimestamp > 0 && !isTWAV() && msOffset > 0) {

        // The initial label is likely to be pushed off the edge, so set the increment and precision based on the reduced display length
        incrementPrecision = getIncrementAndPrecision(displayLength - msOffset, currentSampleRate);

        label -= msOffset * currentSampleRate;

    } else {

        incrementPrecision = getIncrementAndPrecision(displayLength, currentSampleRate);

    }

    const xLabelIncrementSecs = incrementPrecision.xLabelIncrementSecs;
    const xLabelDecimalPlaces = incrementPrecision.xLabelDecimalPlaces;

    const xLabelIncrementSamples = xLabelIncrementSecs * currentSampleRate;

    // So the centre of the text can be the label location, there's a small amount of padding around the label canvas
    const xLabelPadding = spectrogramLabelSVG.width.baseVal.value;

    let currentDisplayTime = Math.max(displayLength, originalFileLength) / currentSampleRate;
    currentDisplayTime += timeLabelOffset;

    if (useFileTime && fileTimestamp > 0 && !isTWAV()) {

        currentDisplayTime += fileTimestamp;

    }

    currentDisplayTime = (currentDisplayTime + (offset / currentSampleRate)) % SECONDS_IN_DAY;

    let overallLength = overallFileLengthSamples;

    if (originalSampleRate !== sampleRate) {

        overallLength = resampleOutputLength(overallFileLengthSamples, originalSampleRate, sampleRate);

    }

    const overallLengthSeconds = overallLength / currentSampleRate;

    // Work out the true range being displayed

    const startSeconds = (offset / currentSampleRate) + timeLabelOffset;
    const endSeconds = startSeconds + (displayLength / currentSampleRate);

    const startSecondsFormatted = formatTimeLabel(startSeconds, overallLengthSeconds, xLabelDecimalPlaces, useFileTime && fileTimestamp > 0 && !isTWAV());
    const endSecondsFormatted = formatTimeLabel(endSeconds, overallLengthSeconds, xLabelDecimalPlaces, useFileTime && fileTimestamp > 0 && !isTWAV());

    console.log('Displaying:', startSecondsFormatted, '-', endSecondsFormatted);

    while (label <= currentSampleCount) {

        // Convert the time to a pixel value, then take into account the label width and the padding to position correctly

        const x = samplesToPixels(label) - samplesToPixels(offset);

        if (x < 0) {

            label += xLabelIncrementSamples;
            continue;

        }

        if (x > spectrogramCanvas.width) {

            break;

        }

        let labelX = x;
        let tickX = x + xLabelPadding;

        // If the label format includes milliseconds and hours, the offset at the ends must be bigger

        let xLabelEdgeOffset = 2;

        xLabelEdgeOffset = (currentDisplayTime > 3600) ? xLabelEdgeOffset + 3 : xLabelEdgeOffset;
        xLabelEdgeOffset = (xLabelDecimalPlaces >= 2) ? xLabelEdgeOffset + 4 : xLabelEdgeOffset;
        xLabelEdgeOffset = (xLabelDecimalPlaces >= 3) ? xLabelEdgeOffset + 4 : xLabelEdgeOffset;

        labelX = (labelX === 0) ? labelX + xLabelEdgeOffset : labelX;
        labelX = (labelX === spectrogramCanvas.width) ? labelX - xLabelEdgeOffset : labelX;

        labelX += xLabelPadding;

        let labelValue = label / currentSampleRate;
        labelValue += timeLabelOffset;

        if (useFileTime && fileTimestamp > 0 && !isTWAV()) {

            labelValue += fileTimestamp;

        }

        labelValue = labelValue % SECONDS_IN_DAY;

        // If no file has been opened, overallLengthSeconds will be 0, so don't format the label

        const labelText = !overallLengthSeconds ? labelValue : formatTimeLabel(labelValue, overallLengthSeconds, xLabelDecimalPlaces, useFileTime && fileTimestamp > 0 && !isTWAV());

        // Ticks must be offset to 0.5, end tick must align with end of plot

        tickX = (tickX >= spectrogramCanvas.width) ? tickX - 0.5 : tickX;
        tickX = Math.floor(tickX) + 0.5;

        const labelTextElem = addSVGText(timeLabelSVG, labelText, labelX, 12, 'middle', 'middle');
        addSVGLine(timeLabelSVG, tickX, 0, tickX, xMarkerLength);

        checkSVGLabelCutOff(labelTextElem);

        label += xLabelIncrementSamples;

    }

    // Draw y axis labels for spectrogram

    clearSVG(spectrogramLabelSVG);

    const yLabelCount = Y_LABEL_COUNTS[getSampleRate()];

    const ySpecLabelIncrement = getSampleRate() / 2 / yLabelCount;

    const ySpecIncrement = spectrogramLabelSVG.height.baseVal.value / yLabelCount;

    const specLabelX = spectrogramLabelSVG.width.baseVal.value - 7;
    const specMarkerX = spectrogramLabelSVG.width.baseVal.value - yMarkerLength;

    for (let i = 0; i <= yLabelCount; i++) {

        let labelText;

        if (getSampleRate() <= 1000) {

            labelText = (i * ySpecLabelIncrement) + 'Hz';

        } else {

            labelText = (i * ySpecLabelIncrement / 1000) + 'kHz';

        }

        const y = spectrogramLabelSVG.height.baseVal.value - (i * ySpecIncrement);

        if (i === 0) {

            addSVGText(spectrogramLabelSVG, labelText, specLabelX, y, 'end', 'text-bottom');
            const endLabelY = spectrogramLabelSVG.height.baseVal.value - 0.5;
            addSVGLine(spectrogramLabelSVG, specMarkerX, endLabelY, spectrogramLabelSVG.width.baseVal.value, endLabelY);

        } else if (i === yLabelCount) {

            addSVGText(spectrogramLabelSVG, labelText, specLabelX, y, 'end', 'hanging');
            addSVGLine(spectrogramLabelSVG, specMarkerX, 0.5, spectrogramLabelSVG.width.baseVal.value, 0.5);

        } else {

            addSVGText(spectrogramLabelSVG, labelText, specLabelX, y, 'end', 'middle');
            const endLabelY = Math.floor(y) + 0.5;
            addSVGLine(spectrogramLabelSVG, specMarkerX, endLabelY, spectrogramLabelSVG.width.baseVal.value, endLabelY);

        }

    }

}

/**
 * Add axis heading to plots
 */
function drawAxisHeadings () {

    clearSVG(timeAxisHeadingSVG);

    const currentSampleRate = getSampleRate();

    let format;

    const incrementPrecision = getIncrementAndPrecision(displayLength, currentSampleRate);
    const xLabelDecimalPlaces = incrementPrecision.xLabelDecimalPlaces;

    // If the file time is being used, always display as hh:mm:ss, then add relevant milliseconds

    if (useFileTime && fileTimestamp > 0 && !isTWAV()) {

        format = 'hh:mm:ss';

        if (xLabelDecimalPlaces > 0) {

            format += '.';
            format += 's'.repeat(xLabelDecimalPlaces);

        }

        xAxisHeading = 'Time of Day (' + format;
        xAxisHeading += fileTimezone !== '' ? ' ' + fileTimezone : '';
        xAxisHeading += ')';

    } else {

        let currentSampleCount = (sampleCount !== 0) ? sampleCount : FILLER_SAMPLE_COUNT;
        currentSampleCount = Math.max(currentSampleCount, originalFileLength);
        const overallLengthSeconds = currentSampleCount / originalSampleRate;

        format = formatAxisUnits(overallLengthSeconds, xLabelDecimalPlaces);

        xAxisHeading = 'Time (' + format + ')';

    }

    addSVGText(timeAxisHeadingSVG, xAxisHeading, timeAxisHeadingSVG.width.baseVal.value / 2, 10, 'middle', 'middle');

}

/**
 * Clear a canvas of its contents and reset all transformations
 * @param {object} canvas The canvas to be cleared
 */
function resetCanvas (canvas) {

    // Setting the width/height of a canvas in any way wipes it clean and resets the context's transformations
    // eslint-disable-next-line no-self-assign
    canvas.width = canvas.width;

}

/**
 * Update zoom input with current zoom level and enable/disable zoom in/out buttons if appropriate
 */
function updateZoomUI () {

    if (sampleCount === 0) {

        zoomInButton.disabled = true;
        zoomOutButton.disabled = true;
        homeButton.disabled = true;
        return;

    }

    if (displayLength === sampleCount) {

        homeButton.disabled = true;

    } else {

        homeButton.disabled = false;

    }

    if (displayLength >= sampleCount) {

        zoomOutButton.disabled = true;

    } else {

        zoomOutButton.disabled = false;

    }

    if (displayLength <= minDisplayLength) {

        zoomInButton.disabled = true;

    } else {

        zoomInButton.disabled = false;

    }

}

/**
 * Enable/disable pan buttons when appropriate
 */
function updatePanUI () {

    if (sampleCount === 0) {

        panRightButton.disabled = true;
        panLeftButton.disabled = true;
        return;

    }

    let darkenPanLeft = false;
    let darkenPanRight = false;

    let overallLength = overallFileLengthSamples;

    if (resampledFile || sampleRate !== trueSampleRate) {

        overallLength = resampleOutputLength(overallFileLengthSamples, originalSampleRate, sampleRate);

    }

    // If it's a sliced longer file, work out which panning buttons are appropriate differently

    if (overallLength === sampleCount) {

        if (offset <= 0) {

            panLeftButton.disabled = true;

        } else {

            panLeftButton.disabled = false;

        }

        const sampleEnd = Math.floor(offset + displayLength);

        // Gap at the end of the plot in samples
        const gapLength = sampleEnd - sampleCount;

        if (gapLength >= 0) {

            panRightButton.disabled = true;

        } else {

            panRightButton.disabled = false;

        }

    } else {

        const timeLabelOffsetSamples = timeLabelOffset * sampleRate;

        if (offset + timeLabelOffsetSamples <= 0) {

            panLeftButton.disabled = true;

        } else {

            panLeftButton.disabled = false;

            // If the next pan click would move to the next chunk, darken the button slightly

            darkenPanLeft = offset === 0 && timeLabelOffsetSamples > 0;

        }

        const sampleEnd = Math.floor(offset + displayLength + timeLabelOffsetSamples);

        // Gap at the end of the file in samples
        const gapLength = sampleEnd - overallLength;

        if (gapLength >= 0) {

            panRightButton.disabled = true;

        } else {

            panRightButton.disabled = false;

            // If the next pan click would move to the next chunk, darken the button slightly

            darkenPanRight = offset + displayLength === sampleCount;

        }

    }

    if (darkenPanLeft) {

        panLeftButton.classList.remove('button-secondary');
        panLeftButton.classList.add('button-secondary-dark');

        panLeftIcon.style.display = 'none';
        panDoubleLeftIcon.style.display = '';

    } else {

        panLeftButton.classList.remove('button-secondary-dark');
        panLeftButton.classList.add('button-secondary');

        panLeftIcon.style.display = '';
        panDoubleLeftIcon.style.display = 'none';

    }

    if (darkenPanRight) {

        panRightButton.classList.remove('button-secondary');
        panRightButton.classList.add('button-secondary-dark');

        panRightIcon.style.display = 'none';
        panDoubleRightIcon.style.display = '';

    } else {

        panRightButton.classList.remove('button-secondary-dark');
        panRightButton.classList.add('button-secondary');

        panRightIcon.style.display = '';
        panDoubleRightIcon.style.display = 'none';

    }

}

/**
 * Update zoom and pan UI elements, disabling x axis home button if needed
 */
function updateNavigationUI () {

    updateZoomUI();
    updatePanUI();

}

/**
 * Re-enable UI at the end of the drawing process
 */
function reenableUI () {

    console.log('Re-enabling UI');

    uiDisabled = false;

    fileButton.disabled = false;

    updateNavigationUI();

    updateFilterUI();

    playButton.disabled = false;
    playbackSpeedSelect.disabled = false;
    volumeSelect.disabled = false;

    sliceReselectLink.disabled = false;

    settingsModalButton.disabled = false;

    recordingsTab.disabled = false;
    localiseTab.disabled = false;

    recordingsTab.classList.remove('disabled');
    localiseTab.classList.remove('disabled');

    enableRecordingRowElements();

    enableFilterUI();

    enableSampleRateUI();

    if (errorSpan.style.display === 'none') {

        displaySpans(0);

    }

    hideSliceModal();

}

/**
 * Estimate time taken to render with the new display length
 * @returns Approximate render time
 */
function estimateRenderTime () {

    if (sampleCount === 0) {

        return 0;

    }

    const displayRatio = displayLength / sampleCount;

    return displayRatio * initialRenderCompletionTime / getSampleRate();

}

/**
 * Draw spectrogram plot
 */
function drawPlot (isInitialRender) {

    drawSpectrogram(processedSpectrumFrames, useDynamicColours ? spectrumMin : STATIC_COLOUR_MIN, useDynamicColours ? spectrumMax : STATIC_COLOUR_MAX, colourMapIndex, async (completionTime) => {

        resetCanvas(spectrogramThresholdCanvas);
        spectrogramLoadingSVG.style.display = 'none';

        if (isInitialRender) {

            initialRenderCompletionTime = completionTime;
            console.log('Initial rendering took', initialRenderCompletionTime, 'ms');

        }

        drawAxisLabels();
        drawAxisHeadings();

        drawing = false;

        fileButton.disabled = false;

        reenableUI();

    });

}

function clearPlot () {

    console.log('Clearing plot');

    resetXTransformations();
    updateNavigationUI();

    resetCanvas(spectrogramCanvas);

    displaySpans(3);

}

/**
 * Turn off all UI elements so settings can't be changed during processing
 */
function disableUI (startUp) {

    if (!startUp) {

        fileButton.disabled = true;

    }

    uiDisabled = true;

    zoomInButton.disabled = true;
    zoomOutButton.disabled = true;
    panLeftButton.disabled = true;
    panRightButton.disabled = true;
    homeButton.disabled = true;

    playButton.disabled = true;
    playbackSpeedSelect.disabled = true;
    volumeSelect.disabled = true;

    sliceReselectLink.disabled = true;

    recordingsTab.disabled = true;
    localiseTab.disabled = true;

    recordingsTab.classList.add('disabled');
    localiseTab.classList.add('disabled');

    disableRecordingRowElements();

    disableFilterUI();

    disableSampleRateUI();

    settingsModalButton.disabled = true;

}

/**
 * Temporarily disable UI then calculate spectrogram frames
 * @param {number[]} samples Samples to be processed
 * @param {boolean} isInitialRender Is this the first time the file has been rendered
 */
function processContents (samples, isInitialRender, renderPlots) {

    drawing = true;

    // Wait short period to make sure UI is completely disabled before processing actually begins

    setTimeout(() => {

        // console.log('Calculating spectrogram frames');

        // If the resulting frames aren't for rendering or the colour map hasn't been calculated yet, use all the samples

        let useAllSamples = !renderPlots || (spectrumMin === 0.0 && spectrumMax === 0.0);

        // If you're loading an offset part of a file, there's no need to process all samples

        useAllSamples &= offset === 0;

        const result = calculateSpectrogramFrames(samples, sampleCount, useAllSamples ? 0 : offset, useAllSamples ? sampleCount : displayLength);

        processedSpectrumFrames = result.frames;

        if ((spectrumMin === 0.0 && spectrumMax === 0.0) || useDynamicColours) {

            spectrumMin = result.min;
            spectrumMax = result.max;

            console.log('Calculated colour map. Min: ' + spectrumMin.toFixed(2) + ' Max: ' + spectrumMax.toFixed(2));

        }

        if (renderPlots) {

            drawPlot(isInitialRender);

        } else {

            drawing = false;

        }

    }, 0);

}

/**
 * Reset x axis zoom/pan settings
 */
function resetXTransformations () {

    const currentSampleCount = (sampleCount !== 0) ? sampleCount : FILLER_SAMPLE_COUNT;
    displayLength = currentSampleCount;
    offset = 0;

}

/**
 * Shift plot along if zooming out at current location would create a gap at the end of the plot
 * Also, if a displayed period can't be displayed in a single slice, push it into a valid slice
 * For example, 0:55 - 1:25 won't fit in the slice 0:30 - 1:30 or 1:00 - 2:00. So it has to be nudged back inside a valid slice
 * These periods which can't fit into a single slice will always be longer than 30 seconds as they must cross two 30 second barriers simultaneously
 */
function removeEndGap () {

    const sampleEnd = Math.floor(offset + displayLength);

    const gapLength = sampleEnd - sampleCount;

    if (gapLength > 0 && displayLength < 30 * sampleRate) {

        offset -= gapLength;

    }

}

/**
 * Pan plot to the right
 */
function panRight () {

    if (sampleCount !== 0 && !drawing && !playing) {

        const offsetIncrement = Math.floor(displayLength / 2);

        const newOffset = offset + offsetIncrement;

        if (offset + displayLength < sampleCount) {

            offset = newOffset;

            removeEndGap();

            setTimeout(() => {

                updatePlots(false, true, false);

            }, 0);

            updatePanUI();

        } else {

            // If moving between chunks is likely to cause a bit of lag, disable the UI

            if (sampleRate >= 96000) {

                disableUI();

            }

            // Each slice is 30 seconds, so moving one to the right shifts everything to the right 30 seconds
            // In order to make sure the offset is in the right place, subtract 30 seconds from the newOffset

            prePanOffset = newOffset - (30 * sampleRate);
            prePanDisplayLength = displayLength;

            prePanSampleRate = sampleRate;

            spectrumMin = Number.MAX_SAFE_INTEGER;
            spectrumMax = Number.MIN_SAFE_INTEGER;

            moveSliceSelectionRight();
            usePreviewSelection(true);

        }

    }

}

/**
 * Pan plot to the left
 */
function panLeft () {

    if (sampleCount !== 0 && !drawing && !playing) {

        const offsetIncrement = Math.floor(displayLength / 2);

        const newOffset = offset - offsetIncrement;

        if (newOffset < 0) {

            if (offset > 0 || overallFileLengthSamples === sampleCount) {

                offset = 0;

            } else {

                // If moving between chunks is likely to cause a bit of lag, disable the UI

                if (sampleRate >= 96000) {

                    disableUI();

                }

                // Each slice is 30 seconds, so moving one to the left shifts everything to the left 30 seconds
                // In order to make sure the offset is in the right place, add the (negative) newOffset to 30 seconds

                prePanOffset = newOffset + (30 * sampleRate);
                prePanDisplayLength = displayLength;

                prePanSampleRate = sampleRate;

                moveSliceSelectionLeft();
                usePreviewSelection(true);

                return;

            }

        } else {

            offset = newOffset;

        }

        setTimeout(() => {

            updatePlots(false, true, false);

        }, 0);

        updatePanUI();

    }

}

/**
 * Zoom plot in
 */
function zoomIn () {

    if (sampleCount !== 0 && !drawing && !playing) {

        const oldCentre = offset + Math.floor(displayLength / 2);

        const newDisplayLength = Math.floor(displayLength / ZOOM_MULTIPLIER);

        displayLength = (newDisplayLength >= minDisplayLength) ? newDisplayLength : minDisplayLength;

        const newCentre = offset + Math.floor(displayLength / 2);

        const diffSamples = oldCentre - newCentre;

        offset += diffSamples;

        offset = (offset < 0) ? 0 : offset;

        setTimeout(() => {

            updatePlots(false, true, false);

        }, 10);

        updateNavigationUI();

    }

}

/**
 * Zoom plot out
 */
function zoomOut () {

    if (sampleCount !== 0 && !drawing && !playing) {

        const oldCentre = offset + Math.floor(displayLength / 2);

        const newDisplayLength = displayLength * ZOOM_MULTIPLIER;

        if (newDisplayLength < sampleCount) {

            displayLength = newDisplayLength;

            const newCentre = offset + Math.floor(displayLength / 2);

            const diffSecs = oldCentre - newCentre;

            offset += diffSecs;

            offset = (offset < 0) ? 0 : offset;

            removeEndGap();

            updateNavigationUI();

        } else {

            resetXTransformations();
            updateNavigationUI();

        }

        setTimeout(() => {

            updatePlots(false, true, false);

        }, 10);

    }

}

/**
 * Apply filter if enabled
 * @param {boolean} reapplyFilter Whether or not to reappply a frequency filter
 * @returns Samples to be rendered
 */
function getRenderSamples (reapplyFilter) {

    const filterIndex = getFilterRadioValue();
    const isFiltering = filterIndex !== FILTER_NONE;

    // Apply low/band/high pass filter

    if (reapplyFilter && isFiltering) {

        let lowPassFilterValue;
        let highPassFilterValue;
        let bandPassFilterValue0, bandPassFilterValue1;

        switch (filterIndex) {

        case FILTER_LOW:
            lowPassFilterValue = lowPassFilterSlider.getValue();
            console.log('Applying low-pass filter at', lowPassFilterValue, 'Hz');

            applyLowPassFilter(downsampledUnfilteredSamples, sampleCount, filteredSamples, getSampleRate(), lowPassFilterValue);

            break;
        case FILTER_HIGH:
            highPassFilterValue = highPassFilterSlider.getValue();
            console.log('Applying high-pass filter at', highPassFilterValue, 'Hz');

            applyHighPassFilter(downsampledUnfilteredSamples, sampleCount, filteredSamples, getSampleRate(), highPassFilterValue);

            break;
        case FILTER_BAND:
            bandPassFilterValue0 = Math.min(...bandPassFilterSlider.getValue());
            bandPassFilterValue1 = Math.max(...bandPassFilterSlider.getValue());
            console.log('Applying band-pass filter between', bandPassFilterValue0, 'and', bandPassFilterValue1, 'Hz');

            if (bandPassFilterValue1 < sampleRate / 2) {

                applyBandPassFilter(downsampledUnfilteredSamples, sampleCount, filteredSamples, getSampleRate(), bandPassFilterValue0, bandPassFilterValue1);

            } else {

                console.log('Applying high-pass filter as band-pass top value = Nyquist');

                applyHighPassFilter(downsampledUnfilteredSamples, sampleCount, filteredSamples, getSampleRate(), bandPassFilterValue0);

            }

            break;

        }

    }

    return isFiltering ? filteredSamples : downsampledUnfilteredSamples;

}

/**
 * Apply filter and amplitude threshold if appropriate then redraw plots
 * @param {boolean} resetColourMap Whether or not to reset the stored max and min values used to calculate the colour map
 * @param {boolean} updateSpectrogram Whether or not to recalculate the spectrogram frames. Needs to be done when the contents of the samples or navigation changes
 * @param {boolean} reapplyFilter Whether or not to reapply a frequency filter
 */
async function updatePlots (resetColourMap, updateSpectrogram, reapplyFilter) {

    if (drawing || sampleCount === 0) {

        return;

    }

    const approximateRenderTime = estimateRenderTime();

    if (approximateRenderTime > DISABLE_BUTTON_BUSY_LENGTH) {

        disableUI(false);

    }

    if (resetColourMap) {

        // console.log('Resetting colour map');

        spectrumMin = Number.MAX_SAFE_INTEGER;
        spectrumMax = Number.MIN_SAFE_INTEGER;

    }

    const filterIndex = getFilterRadioValue();

    if (filterIndex === FILTER_NONE) {

        processContents(downsampledUnfilteredSamples, false, true);

        return;

    }

    const renderSamples = getRenderSamples(reapplyFilter);

    if (updateSpectrogram) {

        processContents(renderSamples, false, true);

    } else {

        drawPlot(false);

    }

}

/**
 * Display an error and then fade out after ERROR_DISPLAY_TIME ms
 * @param {string} message Error message
 * @param {string} title Optional title on error display
 */
function showErrorDisplay (message) {

    displaySpans(2);

    errorSpan.innerHTML = message;

    setTimeout(() => {

        errorSpan.animate({opacity: 0}, {
            duration: 1000,
            easing: 'linear',
            iterations: 1,
            fill: 'backwards'
        }).onfinish = () => {

            displaySpans(0);

        };

    }, ERROR_DISPLAY_TIME);

}

/**
 * Process the result of loading a file
 * @param {object} result wavReader.js result object
 * @param {number} updateSampleRate Whether or not to update the sample rate from the result object
 * @param {function} callback Function called after completion
 */
function processReadResult (result, updateSampleRate, callback) {

    if (!result.success) {

        console.error('Failed to read file');

        showErrorDisplay(result.error);

        reenableUI();

        return;

    }

    fileTimestamp = -1;
    fileTimezone = '';

    const loadedFileName = fileHandler ? fileHandler.name : 'Unknown file name';

    /**
     * Check for comment header
     * If it includes a timestamp, use that
     * If it includes a timezone, use that too
     * If there is no header, check the file name for a timestamp
     * Regex must search for the timestamp somewhere in the name to allow for prefixes
     * If the file name is used, don't include the timezone on the labels
     */

    if (result.comment !== '') {

        console.log('Reading comment header for timestamp');

        const dateRegexResult = DATE_REGEX.exec(result.comment);

        if (dateRegexResult) {

            console.log('Found timestamp');

            fileTimestamp = (parseInt(dateRegexResult[1]) * 3600) + (parseInt(dateRegexResult[2]) * 60) + parseInt(dateRegexResult[3]);
            fileTimestamp += dateRegexResult[4] === undefined ? 0 : parseFloat(dateRegexResult[4]);

            fileTimezone = dateRegexResult[8] === undefined ? 'UTC' : 'UTC' + dateRegexResult[8];

        }

    }

    // If no timestamp was found in the header, check the file name

    if (fileTimestamp === -1) {

        // console.log('Checking file name for timestamp');

        const timestampRegexResult = TIMESTAMP_REGEX.exec(loadedFileName);

        if (timestampRegexResult) {

            console.log('Found timestamp');

            fileTimestamp = (parseInt(timestampRegexResult[2]) * 3600) + (parseInt(timestampRegexResult[3]) * 60) + parseInt(timestampRegexResult[4]);
            fileTimestamp += timestampRegexResult[6] === undefined ? 0 : (parseFloat(timestampRegexResult[6]) / 1000);

            fileTimezone = '';

        }

    }

    if (fileTimestamp !== -1) {

        console.log('Loaded file with timestamp:', fileTimestamp, ' ', fileTimezone);

    }

    originalFileLength = overallFileLengthSamples;

    if (updateSampleRate) {

        trueSampleRate = result.sampleRate;
        sampleRate = trueSampleRate;

    }

    trueSampleCount = result.samples.length;
    sampleCount = trueSampleCount;

    const duration = sampleCount / trueSampleRate;

    console.log('------ ' + loadedFileName + ' ------');

    console.log('Loaded ' + sampleCount + ' samples at a sample rate of ' + trueSampleRate + ' Hz (' + duration.toFixed(2) + ' seconds)');

    callback(result);

}

/**
 * Close preview UI and re-enable everything
 */
function cancelPreview () {

    isNewFile = false;

    // Remove 'Loading...' from file span
    displaySpans(0);

    // Hide modal window
    hideSliceModal();

    reenableUI();

}

/**
 * Read the contents of the file given by the current filehandler
 * @returns Samples read from file
 */
async function readFromFile (callback) {

    timeLabelOffset = 0;
    overallFileLengthSamples = 0;

    // console.log('Reading samples');

    let result;

    if (!fileHandler) {

        console.error('No filehandler!');
        showErrorDisplay('Failed to load file.');
        return;

    }

    const checkResult = await checkHeader(fileHandler);

    if (!checkResult.success) {

        console.error(checkResult.error);
        showErrorDisplay(checkResult.error);
        return;

    }

    const header = checkResult.header;

    overallFileLengthSamples = header.data.size / header.wavFormat.bytesPerCapture;

    if (overallFileLengthSamples > SECONDS_IN_A_MINUTE * header.wavFormat.samplesPerSecond) {

        disableUI(false);

        console.log('File is greater than 60 seconds long. Loading preview.');

        sliceSelectionCallback = callback;

        showSliceLoadingUI();
        showSliceModal();

        loadPreview(fileHandler, header, () => {

            isNewFile = true;

            updateSelectionSpan(0, 60);

            drawPreviewWaveform(() => {

                drawSliceSelection(0);

                hideSliceLoadingUI();

                saveCurrentSlicePosition();

            });

        }, cancelPreview);

    } else {

        isNewFile = true;

        showReselectLink = false;

        result = await readWav(fileHandler);

        processReadResult(result, true, callback);

    }

}

setSliceSelectButtonEventHandler(async (selection, length, setTransformations) => {

    timeLabelOffset = selection;

    let readResult;

    hideSliceModal();

    // If a slice length doesn't equal 60, don't provide a length and slice() will automatically select until the end of the file

    if (length !== 60) {

        readResult = await readWav(fileHandler, selection);

    } else {

        readResult = await readWav(fileHandler, selection, length);

    }

    processReadResult(readResult, isNewFile, (processedResult) => {

        const currentSampleRate = trueSampleRate;
        const currentSampleCount = (sampleCount !== 0) ? sampleCount : FILLER_SAMPLE_COUNT;
        const maxDisplayTime = (Math.max(currentSampleCount, originalFileLength) / currentSampleRate) + timeLabelOffset;

        sliceReselectLink.innerText = formatTimeLabel(selection, maxDisplayTime, 0, false) + ' - ' + formatTimeLabel(selection + length, maxDisplayTime, 0, false);
        showReselectLink = true;

        sliceSelectionCallback(processedResult, setTransformations);

        isNewFile = false;

    });

});

setSliceCancelButtonListener(cancelPreview);

sliceReselectLink.addEventListener('click', () => {

    disableUI(false);

    displaySpans(1);

    showSliceModal();

    saveCurrentSlicePosition();

});

/**
 * Update what the maximum value for the zoom can be, based on the number of samples loaded
 */
function updateMaxZoom () {

    minDisplayLength = MIN_TIME_VIEW * getSampleRate();

}

function checkFileDate () {

    if (unsetClockModalDontTellAgainCheckbox.checked) {

        return;

    }

    const regex = /^Recorded at (\d\d:\d\d:\d\d \d\d\/\d\d\/\d{4}) \(UTC([-|+]\d+)?:?(\d\d)?\)/;
    const match = comment.match(regex);

    if (match) {

        const dateStr = match[1];
        const date = new Date(dateStr);

        if (date.getFullYear() === 1970) {

            unsetClockModal.show();

        }

    }

}

/**
 * Load a file either from a user-selected location
 */
async function loadFile (f) {

    fileHandler = f;

    const fileName = fileHandler.name;

    const prevSampleRate = sampleRate;

    // Display loading text

    if (errorSpan.style.display === 'none') {

        displaySpans(1);

    }

    // Read samples

    await readFromFile(async (result, setTransformations) => {

        const samples = result.samples;

        // If no samples can be read, return

        if (!samples) {

            displaySpans(0);

            return;

        }

        filteredSamples = new Array(sampleCount);

        resampledFile = result.resampled;

        originalSampleRate = result.originalSampleRate;

        // Collect the header information

        artist = result.artist;

        comment = result.comment;

        // Check if file had date set correctly

        checkFileDate();

        // Collect possibility of GUANO data

        possibleGuano = result.possibleGuano;

        // Reset transformations or, if panning to a new slice, set the transformations to precalculated values

        if (setTransformations) {

            offset = prePanOffset;
            displayLength = (offset + displayLength > sampleCount) ? sampleCount - offset : prePanDisplayLength;

            sampleRate = prePanSampleRate;

        } else {

            const downsampledDisplayLength = displayLength;

            console.log('Resetting offset and display length');

            resetXTransformations();

            // If the sample rate was changed in another slice, don't reset the displayLength

            if (sampleRate !== trueSampleRate) {

                displayLength = downsampledDisplayLength;

            }

        }

        updateNavigationUI();

        // Fill sample arrays

        unfilteredSamples = samples;

        downsampledUnfilteredSamples = new Int16Array(sampleCount);

        const downsampleResult = downsample(unfilteredSamples, getTrueSampleRate(), downsampledUnfilteredSamples, getSampleRate());

        if (!downsampleResult.success) {

            console.error(downsampleResult.error);
            showErrorDisplay('Failed to downsample audio.');

            return;

        }

        sampleCount = downsampleResult.length;

        // Update file name display

        fileSpan.innerText = fileName;

        // Work out what the maximum zoom level should be

        updateMaxZoom();

        // Reset values used to calculate colour map

        // console.log('Resetting colour map');

        spectrumMin = Number.MAX_SAFE_INTEGER;
        spectrumMax = Number.MIN_SAFE_INTEGER;

        // Update filter range, resetting values if it's the first file loaded or the sliders have been observed

        sampleRateChangeListener(firstFile || prevSampleRate === undefined);

        if (firstFile) {

            // Handle band/low/high-pass filter sliders

            const maxFreq = getSampleRate() / 2;
            const filterSliderStep = getFilterSliderStep(getSampleRate());

            const currentBandPassLower = Math.min(...bandPassFilterSlider.getValue());
            const currentBandPassHigher = Math.max(...bandPassFilterSlider.getValue());
            const currentLowPassFreq = lowPassFilterSlider.getValue();
            const currentHighPassFreq = highPassFilterSlider.getValue();

            const newBandPassLower = currentBandPassLower > maxFreq ? 0 : currentBandPassLower;
            const newBandPassHigher = currentBandPassHigher > maxFreq ? maxFreq : currentBandPassHigher;
            setBandPass(roundToSliderStep(newBandPassLower, filterSliderStep), roundToSliderStep(newBandPassHigher, filterSliderStep));

            const newLowPassFreq = currentLowPassFreq > maxFreq ? maxFreq : currentLowPassFreq;
            setLowPassSliderValue(roundToSliderStep(newLowPassFreq, filterSliderStep));

            const newHighPassFreq = currentHighPassFreq > maxFreq ? maxFreq : currentHighPassFreq;
            setHighPassSliderValue(roundToSliderStep(newHighPassFreq, filterSliderStep));

            updateFilterUI();

            updateFilterLabel();

        }

        // Enable "Are you sure you wish to navigate away from the page?" alert

        window.onbeforeunload = () => {

            return true;

        };

        // Create audio context to allow for playback

        createAudioContext();

        // Generate spectrogram frames and draw plots

        const filterIndex = getFilterRadioValue();

        // Flag that the first file has now been loaded

        firstFile = false;

        // Retrieve location from GUANO header if available

        let lat = 0.0;
        let lon = 0.0;

        if (possibleGuano) {

            const result = await readGuano(fileHandler);

            if (result.success) {

                guanoData = result.guano;

                for (let i = 0; i < guanoData.length; i++) {

                    if (guanoData[i][0] === 'Loc Position') {

                        [lat, lon] = guanoData[i][1].split(' ');

                        break;

                    }

                }

            }

        }

        // Add row to recordings table

        addRecordingRow(fileHandler, lat, lon, true);

        if (filterIndex === FILTER_NONE) {

            // unfilteredSamples and downsampledUnfilteredSamples only differ if downsampling has occurred, so use downsampledUnfilteredSamples

            processContents(downsampledUnfilteredSamples, true, true);

        } else {

            // Calculate spectrogram frames of unfiltered samples to create initial colour map

            processContents(downsampledUnfilteredSamples, true, false);

            // Get filtered/thresholded samples

            const renderSamples = getRenderSamples(true);

            // Plot samples

            processContents(renderSamples, false, true);

        }

    });

}

/**
 * Handle a new file being selected
 */
fileButton.addEventListener('click', async () => {

    if (!drawing && !playing) {

        const opts = {
            types: [
                {
                    description: 'WAV files',
                    accept: {
                        'audio/wav': ['.wav']
                    }
                }
            ],
            excludeAcceptAllOption: true,
            multiple: false
        };

        // Display file picker

        try {

            fileHandler = await window.showOpenFilePicker(opts);

        } catch (error) {

            console.error('Request was aborted.');
            console.error(error);
            showErrorDisplay('File could not be opened.');
            return;

        }

        // If no file was selected, return

        if (!fileHandler) {

            fileSpan.innerText = 'No WAV files selected.';
            artistSpan.innerText = 'AudioMoth';
            commentSpan.innerText = '-';
            return;

        }

        const validFileNameRegex = /^\d{8}_\d{6}\.WAV$/i;
        if (!validFileNameRegex.test(fileHandler[0].name)) {

            showErrorDisplay('Selected file doesn\'t match format: YYYYMMDD_HHMMSS.WAV');

            return;

        }

        loadFile(fileHandler[0]);

    }

});

/**
 * Handle start of a zoom drag event
 * @param {event} e Drag event
 */
function handleMouseDown (e) {

    // If it's not a left click or if the UI is disabled, ignore it

    if (e.button !== 0 || uiDisabled) {

        return;

    }

    // If samples have been loaded and drawing a plot isn't currently underway

    if (sampleCount !== 0 && !drawing && !playing) {

        const canvas = e.target;
        const rect = canvas.getBoundingClientRect();

        // Update drag start location

        dragStartX = e.clientX - rect.left;

        isDragging = true;

    }

}

// Assign listeners to spectrogram overlay canvas to allow a zoom drag to start on either

spectrogramDragCanvas.addEventListener('mousedown', handleMouseDown);

/**
 * Draw the alpha-ed overlay rectangle to the given canvas
 * @param {object} canvas Canvas being drawn to
 * @param {number} dragCurrentX The end of the drag area
 */
function drawZoomOverlay (canvas, dragCurrentX) {

    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Lock drag area to plot

    let dragBoxEnd = Math.min(dragCurrentX, canvas.width);
    dragBoxEnd = Math.max(dragBoxEnd, 0);

    // Draw a light grey box with a black outline

    ctx.fillStyle = 'lightgrey';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(dragStartX, 0, dragBoxEnd - dragStartX, canvas.height);

    ctx.fillStyle = 'black';
    ctx.strokeRect(dragStartX, 0, dragBoxEnd - dragStartX, canvas.height);

}

/**
 * If drag is in process, update drag UI
 * @param {number} dragCurrentX Current mouse location
 */
function handleMouseMove (dragCurrentX) {

    // If dragging has started, samples are available and a plot is not currently being drawn

    if (isDragging && sampleCount !== 0 && !drawing && !playing) {

        // Draw zoom areas on each canvas

        drawZoomOverlay(spectrogramDragCanvas, dragCurrentX);

    }

}

/**
 * End dragging action
 * @param {number} dragEndX Location where mouse was lifted
 */
function dragZoom (dragEndX) {

    // If dragging has started, samples are available and a plot is not currently being drawn

    if (isDragging && sampleCount !== 0 && !drawing && !playing) {

        isDragging = false;

        // Clear zoom overlay canvases

        const specCtx = spectrogramDragCanvas.getContext('2d');
        specCtx.clearRect(0, 0, spectrogramDragCanvas.width, spectrogramDragCanvas.height);

        if (dragEndX === dragStartX) {

            return;

        }

        // Calculate new zoom value

        let newDisplayLength = Math.floor(displayLength * (Math.abs(dragStartX - dragEndX) / spectrogramDragCanvas.width));

        const dragLeft = Math.min(dragStartX, dragEndX);
        const dragRight = Math.max(dragStartX, dragEndX);

        let newOffset;

        if (newDisplayLength >= minDisplayLength) {

            console.log('Zooming to display selected area');

            // Calculate new offset value

            newOffset = offset + Math.round(displayLength * dragLeft / spectrogramDragCanvas.width);

        } else {

            console.log('Zoomed max amount, moving offset to centre of dragged area');

            // Zoom to max zoom level and centre plot on selected centre

            newDisplayLength = minDisplayLength;

            const dragDiff = dragRight - dragLeft;
            const dragCentre = dragLeft + (dragDiff / 2);
            const dragCentreSamples = Math.round(displayLength * dragCentre / spectrogramDragCanvas.width);

            newOffset = offset + dragCentreSamples - (newDisplayLength / 2);

        }

        // If drag selection is imperceptively close to an edge, just round it to the edge

        const DRAG_ZOOM_BUFFER = 10;

        newOffset = (newOffset < DRAG_ZOOM_BUFFER) ? 0 : newOffset;

        if (sampleCount - (newOffset + newDisplayLength) < DRAG_ZOOM_BUFFER) {

            newOffset = sampleCount - newDisplayLength;

        }

        // Set new zoom/offset values

        displayLength = newDisplayLength;

        offset = newOffset;

        removeEndGap();

        // Redraw plots

        setTimeout(() => {

            updatePlots(false, true, false);

        }, 10);

        updateNavigationUI();

    }

}

// Handle mouse events anywhere on the page

document.addEventListener('mouseup', (e) => {

    // If it's not a left click, ignore it

    if (e.button !== 0) {

        return;

    }

    if (isDragging) {

        const w = spectrogramDragCanvas.width;

        // Get end of zoom drag

        const rect = spectrogramDragCanvas.getBoundingClientRect();

        let dragEndX = e.clientX - rect.left;
        dragEndX = Math.min(w, Math.max(0, dragEndX));

        dragZoom(dragEndX);

    }

});

document.addEventListener('mousemove', (e) => {

    if (!isDragging) {

        return;

    }

    const rect = spectrogramDragCanvas.getBoundingClientRect();
    const dragCurrentX = e.clientX - rect.left;

    handleMouseMove(dragCurrentX);

});

/**
 * Handle canvas being double clicked on by zooming in, centred on the click location
 * @param {event} e Double click event
 */
function handleDoubleClick (e) {

    // If it's not a left click or if the UI is disabled, ignore it

    if (e.button !== 0 || uiDisabled) {

        return;

    }

    // Clear zoom overlay canvases

    const specCtx = spectrogramDragCanvas.getContext('2d');
    specCtx.clearRect(0, 0, spectrogramDragCanvas.width, spectrogramDragCanvas.height);

    // If samples have been loaded and drawing a plot isn't currently underway

    if (sampleCount !== 0 && !drawing && !playing) {

        const canvas = e.target;
        const rect = canvas.getBoundingClientRect();

        const clickX = e.clientX - rect.left;

        const clickCentreSamples = Math.round(displayLength * clickX / spectrogramDragCanvas.width);

        const newDisplayLength = Math.floor(displayLength / ZOOM_MULTIPLIER);

        // If zoom is at max, just move offset to clicked location

        if (newDisplayLength >= minDisplayLength) {

            displayLength = newDisplayLength;

        } else {

            displayLength = minDisplayLength;

        }

        let newOffset = offset + clickCentreSamples;

        newOffset -= Math.round(displayLength / 2);

        newOffset = (newOffset < 0) ? 0 : newOffset;

        offset = newOffset;

        removeEndGap();

        // Redraw plots

        setTimeout(() => {

            updatePlots(false, true, false);

        }, 10);

        updateNavigationUI();

    }

}

spectrogramDragCanvas.addEventListener('dblclick', handleDoubleClick);

function sampleRateChangeListener (resetSliders) {

    const oldSampleRate = sampleRate;

    const passFiltersObserved = getPassFiltersObserved();
    const centreObserved = getCentreObserved();
    sampleRateChange(resetSliders || !passFiltersObserved, resetSliders || !centreObserved, getSampleRate());

    const downsampleResult = downsample(unfilteredSamples, trueSampleRate, downsampledUnfilteredSamples, sampleRate);

    if (!downsampleResult.success) {

        console.error(downsampleResult.error);
        showErrorDisplay('Failed to downsample audio.');

        // Reset sample rate selection

        return;

    }

    sampleCount = downsampleResult.length;

    // Scale the offset and display length to take into account the new downsampled sample rate

    const downsampleMultiplier = sampleRate / oldSampleRate;
    offset = Math.floor(offset * downsampleMultiplier);
    displayLength = Math.floor(displayLength * downsampleMultiplier);

    // Reset colour map here, rather than as part of updatePlots() so the max and min don't use the possibly filtered values

    // console.log('Resetting colour map');

    spectrumMin = Number.MAX_SAFE_INTEGER;
    spectrumMax = Number.MIN_SAFE_INTEGER;

    processContents(downsampledUnfilteredSamples, false, false);

    drawing = false;

    updateFilterUI();

    updatePlots(false, true, true);

}

/**
 * Run updatePlots function without refreshing the colour map, recalculating the spectrogram frames
 */
function handleFilterChange () {

    updatePlots(false, true, true);

}

bandPassFilterSlider.on('slideStop', handleFilterChange);
lowPassFilterSlider.on('slideStop', handleFilterChange);
highPassFilterSlider.on('slideStop', handleFilterChange);

// Add filter slider listeners which update the information label

bandPassFilterSlider.on('change', updateFilterLabel);
lowPassFilterSlider.on('change', updateFilterLabel);
highPassFilterSlider.on('change', updateFilterLabel);

/**
 * Add home, zoom and pan control to buttons
 */
function resetNavigation () {

    resetXTransformations();
    updateNavigationUI();
    updatePlots(false, true, false);

}

homeButton.addEventListener('click', () => {

    if (sampleCount !== 0 && !drawing && !playing) {

        resetNavigation();

    }

});

zoomInButton.addEventListener('click', zoomIn);
zoomOutButton.addEventListener('click', zoomOut);

panLeftButton.addEventListener('click', panLeft);
panRightButton.addEventListener('click', panRight);

/**
 * Get playback rate value from slider
 * @returns Rate to play audio at
 */
function getPlaybackRate () {

    return parseFloat(playbackSpeedSelect.value);

}

/**
 * Get playback/export volume
 * @returns Volume to play and export audio in video and audio output
 */
function getVolume () {

    return parseFloat(volumeSelect.value);

}

/**
 * Draw a line which shows how far through a recording the playback is
 */
function playAnimation () {

    const spectrogramCtx = spectrogramPlaybackCanvas.getContext('2d');
    const spectrogramH = spectrogramPlaybackCanvas.height;
    const spectrogramW = spectrogramPlaybackCanvas.width;

    // Get current playback information

    const playbackRate = getPlaybackRate();

    const displayedTime = displayLength / getSampleRate();
    const progress = getTimestamp() / displayedTime * playbackRate;

    // Calculate x co-ordinate of playback marker

    const x = progress * spectrogramW;

    // Draw on spectrogram canvas

    resetCanvas(spectrogramPlaybackCanvas);

    spectrogramCtx.strokeStyle = 'red';
    spectrogramCtx.lineWidth = 1;

    spectrogramCtx.moveTo(x, 0);
    spectrogramCtx.lineTo(x, spectrogramH);
    spectrogramCtx.stroke();

    // Set timer for next update

    animationTimer = setTimeout(playAnimation, 1);

}

/**
 * Event called when playback is either manually stopped or finishes
 */
function stopEvent () {

    // Update playing status

    playing = false;

    // Reenable UI

    reenableUI();

    // Switch from stop icon to play icon

    playIcon.style.display = '';
    stopIcon.style.display = 'none';

    // Switch colour of button

    playButton.classList.remove('btn-danger');
    playButton.classList.add('btn-success');

    // Stop animation loop

    clearTimeout(animationTimer);

    // Get final position of playback line

    const spectrogramCtx = spectrogramPlaybackCanvas.getContext('2d');
    const spectrogramW = spectrogramPlaybackCanvas.width;
    const spectrogramH = spectrogramPlaybackCanvas.height;

    const x = spectrogramW;

    resetCanvas(spectrogramPlaybackCanvas);

    if (!manuallyStopped) {

        // Draw line briefly on spectrogram canvas

        spectrogramCtx.strokeStyle = 'red';
        spectrogramCtx.lineWidth = 1;

        spectrogramCtx.moveTo(x, 0);
        spectrogramCtx.lineTo(x, spectrogramH);
        spectrogramCtx.stroke();

        setTimeout(() => {

            resetCanvas(spectrogramPlaybackCanvas);

        }, 100);

    }

    manuallyStopped = false;

}

/**
 * Play audio button
 */
playButton.addEventListener('click', () => {

    if (sampleCount === 0 || drawing) {

        return;

    }

    if (playing) {

        manuallyStopped = true;

        // If already playing, stop

        stopAudio();

        reenableUI();

    } else {

        // Update playing status

        playing = true;

        const playbackRate = getPlaybackRate();

        // If the recording will be playing for more than DISABLE_BUTTON_BUSY_LENGTH, disable the buttons so it's clear they don't work

        if (displayLength / getSampleRate() / playbackRate > DISABLE_BUTTON_BUSY_LENGTH) {

            fileButton.disabled = true;

            homeButton.disabled = true;
            zoomInButton.disabled = true;
            zoomOutButton.disabled = true;
            panLeftButton.disabled = true;
            panRightButton.disabled = true;

            playbackSpeedSelect.disabled = true;
            volumeSelect.disabled = true;

            settingsModalButton.disabled = true;

        }

        // Otherwise, disable UI then play

        disableUI(false);
        playButton.disabled = false;

        // Switch from play icon to stop icon

        playIcon.style.display = 'none';
        stopIcon.style.display = '';

        // Switch play button colour

        playButton.classList.remove('btn-success');
        playButton.classList.add('btn-danger');

        // Get currently displayed samples to play

        const filterIndex = getFilterRadioValue();

        const samples = filterIndex !== FILTER_NONE ? filteredSamples : downsampledUnfilteredSamples;

        // Play the samples

        if (displayLength > 0) {

            // If sample rate is below minimum, rescale values to match altered sample rate

            const lowSampleRateMultiplier = getSampleRate() < MIN_SAMPLE_RATE ? MIN_SAMPLE_RATE / getSampleRate() : 1;

            const playOffset = offset * lowSampleRateMultiplier;
            const playDisplayLength = displayLength * lowSampleRateMultiplier;

            const playSampleRate = Math.max(MIN_SAMPLE_RATE, getSampleRate());

            const playPlaybackBufferLength = displayLength * lowSampleRateMultiplier;

            playAudio(samples, samples, playOffset, playDisplayLength, playSampleRate, playbackRate, playPlaybackBufferLength, getVolume(), stopEvent);

            // Start animation loop

            playAnimation();

        } else {

            stopEvent();

        }

    }

});

// Settings events

settingsModalButton.addEventListener('click', () => {

    settingsFileTimeCheckbox.checked = useFileTime;
    settingsDynamicColoursCheckbox.checked = useDynamicColours;

    // Warn user that setting will do nothing to current file

    settingsFileTimeLabel.innerText = 'Display real time on x axis';

    if (fileTimestamp <= 0 || isTWAV()) {

        settingsFileTimeLabel.innerText += ' (timestamp not available for current file)';

    }

    settingsModal.show();

});

settingsApplyButton.addEventListener('click', () => {

    const changedUseFileTime = useFileTime !== settingsFileTimeCheckbox.checked;
    const changedUseDynamicColours = useDynamicColours !== settingsDynamicColoursCheckbox.checked;
    const changedColourMap = colourMapIndex !== parseInt(settingsMonochromeSelect.value);

    useFileTime = settingsFileTimeCheckbox.checked;
    useDynamicColours = settingsDynamicColoursCheckbox.checked;
    colourMapIndex = parseInt(settingsMonochromeSelect.value);

    // If setting has been changed, update the relevant UI

    if (changedUseFileTime) {

        drawAxisLabels();
        drawAxisHeadings();

    }

    if (changedUseDynamicColours || changedColourMap) {

        setTimeout(() => {

            updatePlots(false, true, false);

        }, 0);

    }

    settingsModal.hide();

});

function loadPage () {

    // Start zoom and offset level on default values

    resetXTransformations();
    updateNavigationUI();

    // Add filler axis labels

    drawAxisLabels();
    drawAxisHeadings();
    drawBorders();

    // Prepare filter UI

    prepareUI(() => {

        handleFilterChange();

    });

    updateFilterUI();
    updateFilterLabel();

    // Disable controls until file is loaded

    disableUI(true);

    displaySpans(0);

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);

    const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);

    disabledFileButton.style.display = isChrome ? 'none' : '';
    fileButton.style.display = isChrome ? '' : 'none';

    if (!isChrome) {

        fileSelectionTitleDiv.classList.add('grey');
        fileSelectionTitleSpan.style.display = 'none';

        if (urlParams.get('app')) {

            browserErrorSpanApp.style.display = '';

        } else {

            browserErrorSpan.style.display = '';

        }

    }

}

/* Check column tops match up and warn users to resize if needed */

document.addEventListener('DOMContentLoaded', checkColumnLayout);
window.addEventListener('resize', debounce(checkColumnLayout, 200));

function checkColumnLayout () {

    if (/Mobi|Android/i.test(navigator.userAgent) || resizeModalDontTellAgainCheckbox.checked) {

        return;

    }

    const column0 = document.getElementById('main-column0');
    const column1 = document.getElementById('main-column1');

    if (column0 && column1) {

        const column0Rect = column0.getBoundingClientRect();
        const column1Rect = column1.getBoundingClientRect();

        if (column0Rect.top !== column1Rect.top) {

            resizeModal.show();

        }

    }

}

function debounce (func, wait) {

    let timeout;

    return (...args) => {

        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);

    };

}

loadPage();
