/****************************************************************************
 * settings.js
 * openacousticdevices.info
 * July 2025
 *****************************************************************************/

/* global Slider */
/* global samplesToPixels, getSampleRate */
/* global getRecordingCount */

const DEFAULT_HUMIDITY = 50;
const DEFAULT_TEMPERATURE = 20;
const DEFAULT_WINDOW_SIZE = 1;

const windowSizeSpan = document.getElementById('window-size-span');
const windowSizeSlider = new Slider('#window-size-slider', {
    value: DEFAULT_WINDOW_SIZE
});

let windowSize = DEFAULT_WINDOW_SIZE;

const temperatureInput = document.getElementById('temperature-input');
const speedOfSoundSpan = document.getElementById('speed-of-sound-span');

const humiditySlider = new Slider('#humidity-slider', {
    min: 0,
    max: 100,
    value: DEFAULT_HUMIDITY,
    step: 1
});
const humiditySpan = document.getElementById('humidity-span');

let speedOfSound = 0;

const dragCanvas = document.getElementById('spectrogram-drag-canvas');
const dragBoxColour = 'rgba(255, 255, 255, 0.3)';

const localiseWindowCanvas = document.getElementById('spectrogram-localise-window-canvas');

let isRightClickDragging = false;
let windowX = -1;

function updateWindowSizeSpan (newValue) {

    windowSizeSpan.textContent = newValue;
    windowSizeSpan.textContent += ' second' + (newValue !== 1 ? 's' : '');

}

windowSizeSlider.on('change', event => {

    windowSize = event.newValue;
    updateWindowSizeSpan(windowSize);

    if (windowX >= 0) {

        drawDragBox();

    }

});

function calculateSpeedOfSound () {

    const temperature = parseFloat(temperatureInput.value);
    const humidity = parseFloat(humiditySlider.getValue());

    speedOfSound = Math.round((331.3 * Math.sqrt(1 + temperature / 273.15) + 0.0124 * humidity) * 100) / 100;
    speedOfSoundSpan.textContent = speedOfSound.toFixed(2);

}

temperatureInput.addEventListener('blur', () => {

    const temperature = parseFloat(temperatureInput.value);

    if (isNaN(temperature)) {

        temperatureInput.value = DEFAULT_TEMPERATURE;

    } else if (temperature < -30) {

        temperatureInput.value = -30;

    } else if (temperature > 50) {

        temperatureInput.value = 50;

    }

    calculateSpeedOfSound();

});

humiditySlider.on('change', () => {

    humiditySpan.textContent = humiditySlider.getValue();

    calculateSpeedOfSound();

});

dragCanvas.addEventListener('contextmenu', (e) => {

    e.preventDefault();

});

function drawDragBox () {

    const ctx = localiseWindowCanvas.getContext('2d');
    ctx.clearRect(0, 0, localiseWindowCanvas.width, localiseWindowCanvas.height);

    const sampleRate = getSampleRate();
    const boxWidth = samplesToPixels(windowSize * sampleRate, sampleRate, localiseWindowCanvas.width);

    ctx.fillStyle = dragBoxColour;
    ctx.fillRect(windowX, 0, boxWidth, localiseWindowCanvas.height);

}

function clearDragBox () {

    const ctx = localiseWindowCanvas.getContext('2d');
    ctx.clearRect(0, 0, localiseWindowCanvas.width, localiseWindowCanvas.height);
    windowX = -1;

}

dragCanvas.addEventListener('mousedown', (e) => {

    if (getRecordingCount() === 0) {

        return;

    }

    // Right mouse button
    if (e.button === 2) {

        e.preventDefault();
        isRightClickDragging = true;

        windowX = e.offsetX;
        drawDragBox();

    }

});

dragCanvas.addEventListener('mousemove', (e) => {

    if (isRightClickDragging) {

        windowX = e.offsetX;
        drawDragBox();

    }

});

dragCanvas.addEventListener('mouseup', (e) => {

    if (e.button === 2) {

        isRightClickDragging = false;

    }

});

temperatureInput.value = DEFAULT_TEMPERATURE;
calculateSpeedOfSound();

updateWindowSizeSpan(windowSize);
