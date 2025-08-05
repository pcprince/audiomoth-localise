/****************************************************************************
 * filtering.js
 * openacousticdevices.info
 * November 2019
 *****************************************************************************/

/* global Slider */

/* global enableSlider, disableSlider, getSampleRate */

const filterHolder = document.getElementById('filter-holder');

const filterTypeLabel = document.getElementById('filter-type-label');
const filterTypeTable = document.getElementById('filter-type-table');

const FILTER_SLIDER_STEPS = {
    250: 25,
    500: 50,
    1000: 100,
    2000: 100,
    4000: 100,
    8000: 100,
    16000: 100,
    32000: 100,
    48000: 100,
    96000: 200,
    192000: 500,
    250000: 500,
    384000: 1000
};

const filterRadioLabels = document.getElementsByName('filter-radio-label');
const filterRadioButtons = document.getElementsByName('filter-radio');

const disabledRow = document.getElementById('disabled-row');
const highPassRow = document.getElementById('high-pass-row');
const lowPassRow = document.getElementById('low-pass-row');
const bandPassRow = document.getElementById('band-pass-row');

const disabledMaxLabel = document.getElementById('disabled-filter-max-label');
const disabledMinLabel = document.getElementById('disabled-filter-min-label');
const bandPassMaxLabel = document.getElementById('band-pass-filter-max-label');
const bandPassMinLabel = document.getElementById('band-pass-filter-min-label');
const lowPassMaxLabel = document.getElementById('low-pass-filter-max-label');
const lowPassMinLabel = document.getElementById('low-pass-filter-min-label');
const highPassMaxLabel = document.getElementById('high-pass-filter-max-label');
const highPassMinLabel = document.getElementById('high-pass-min-label');

const disabledFilterSliderHolder = document.getElementById('disabled-filter-slider-holder');
const disabledFilterSlider = new Slider('#disabled-filter-slider', {});

const highPassFilterSlider = new Slider('#high-pass-filter-slider', {});
const highPassFilterSliderHolder = document.getElementById('high-pass-filter-slider-holder');
const lowPassFilterSlider = new Slider('#low-pass-filter-slider', {});
const lowPassFilterSliderHolder = document.getElementById('low-pass-filter-slider-holder');
const bandPassFilterSlider = new Slider('#band-pass-filter-slider', {});
const bandPassFilterSliderHolder = document.getElementById('band-pass-filter-slider-holder');

const filterLabel = document.getElementById('filter-label');

/* Only scale frequency sliders if they have been changed this session */
let passFiltersObserved = false;
let centreObserved = false;

const FILTER_NONE = 3;
const FILTER_LOW = 0;
const FILTER_BAND = 1;
const FILTER_HIGH = 2;

let previousSelectionType = 1;

/* Add last() to Array */

if (!Array.prototype.last) {

    Array.prototype.last = () => {

        return this[this.length - 1];

    };

};

/**
 * Retrieve the radio button selected from a group of named buttons
 * @param {string} radioName Name assigned to target radio buttons
 * @returns Index of radio button in the list of all radio buttons with that name
 */
function getSelectedRadioValue (radioName) {

    return parseInt(document.querySelector('input[name="' + radioName + '"]:checked').value, 10);

}

/**
 * Get the step of the slider for each possible sample rate
 * @param {number} sampleRate Sample rate of file
 * @returns The step value assigned to the slider
 */
function getFilterSliderStep (sampleRate) {

    return FILTER_SLIDER_STEPS[sampleRate];

}

/**
 * Get the filter type index
 * @returns The index of the filter type radio (FILTER_LOW, FILTER_HIGH, FILTER_BAND, FILTER_NONE)
 */
function getFilterRadioValue () {

    return getSelectedRadioValue('filter-radio');

}

/**
 * If any of the frequency filter sliders have been observed
 */
function getPassFiltersObserved () {

    return passFiltersObserved;

}

function getCentreObserved () {

    return centreObserved;

}

/**
 * Update the filter sliders based on the current filter type and the previous selection
 */
function updateFilterSliders () {

    const newSelectionType = getFilterRadioValue();

    if (previousSelectionType === FILTER_LOW) {

        if (newSelectionType === FILTER_BAND) {

            bandPassFilterSlider.setValue([0, lowPassFilterSlider.getValue()]);

        } else if (newSelectionType === FILTER_HIGH) {

            highPassFilterSlider.setValue(lowPassFilterSlider.getValue());

        }

    } else if (previousSelectionType === FILTER_HIGH) {

        if (newSelectionType === FILTER_BAND) {

            bandPassFilterSlider.setValue([highPassFilterSlider.getValue(), bandPassFilterSlider.getAttribute('max')]);

        } else if (newSelectionType === FILTER_LOW) {

            lowPassFilterSlider.setValue(highPassFilterSlider.getValue());

        }

    } else if (previousSelectionType === FILTER_BAND) {

        if (newSelectionType === FILTER_LOW) {

            lowPassFilterSlider.setValue(Math.max(...bandPassFilterSlider.getValue()));

        } else if (newSelectionType === FILTER_HIGH) {

            highPassFilterSlider.setValue(Math.min(...bandPassFilterSlider.getValue()));

        }

    }

    if (newSelectionType !== FILTER_NONE) {

        previousSelectionType = newSelectionType;

    }

}

/**
 * Update the text on the label which describes the range of frequencies covered by the filter
 */
function updateFilterLabel () {

    const filterIndex = getFilterRadioValue();

    const sampleRate = getSampleRate();

    const unit = sampleRate <= 1000 ? 'Hz' : 'kHz';
    const fixedDp = sampleRate <= 1000 ? 0 : 1;

    let currentBandPassLower, currentBandPassHigher, currentHighPass, currentLowPass;

    switch (filterIndex) {

    case FILTER_NONE:
        return;
    case FILTER_HIGH:
        currentHighPass = highPassFilterSlider.getValue();
        currentHighPass = sampleRate > 1000 ? currentHighPass / 1000 : currentHighPass;
        filterLabel.textContent = 'Recordings will be filtered to frequencies above ' + currentHighPass.toFixed(fixedDp) + ' ' + unit + '.';
        break;
    case FILTER_LOW:
        currentLowPass = lowPassFilterSlider.getValue();
        currentLowPass = sampleRate > 1000 ? currentLowPass / 1000 : currentLowPass;
        filterLabel.textContent = 'Recordings will be filtered to frequencies below ' + currentLowPass.toFixed(fixedDp) + ' ' + unit + '.';
        break;
    case FILTER_BAND:
        currentBandPassLower = Math.min(...bandPassFilterSlider.getValue());
        currentBandPassHigher = Math.max(...bandPassFilterSlider.getValue());
        currentBandPassLower = sampleRate > 1000 ? currentBandPassLower / 1000 : currentBandPassLower;
        currentBandPassHigher = sampleRate > 1000 ? currentBandPassHigher / 1000 : currentBandPassHigher;
        filterLabel.textContent = 'Recordings will be filtered to frequencies between ' + currentBandPassLower.toFixed(fixedDp) + ' and ' + currentBandPassHigher.toFixed(fixedDp) + ' ' + unit + '.';
        break;

    }

}

/**
 * Set the high-pass filter values to given value
 * @param {number} value New value
 */
function setHighPassSliderValue (value) {

    highPassFilterSlider.setValue(value);

}

/**
 * Set the low-pass filter values to given value
 * @param {number} value New value
 */
function setLowPassSliderValue (value) {

    lowPassFilterSlider.setValue(value);

}

/**
 * Set the band-pass filter values to 2 given values
 * @param {number} lowerSliderValue New lower value
 * @param {number} higherSliderValue New higher value
 */
function setBandPass (lowerSliderValue, higherSliderValue) {

    lowerSliderValue = (lowerSliderValue === -1) ? 0 : lowerSliderValue;
    higherSliderValue = (higherSliderValue === -1) ? bandPassFilterSlider.getAttribute('max') : higherSliderValue;

    bandPassFilterSlider.setValue([lowerSliderValue, higherSliderValue]);

}

/**
 * Exported functions for setting values
 * @param {bool} enabled Whether or not the filter should be on
 * @param {number} lowerSliderValue New lower value
 * @param {number} higherSliderValue New higher value
 * @param {string} filterType Name of filter type ('none', 'low', 'band', 'high')
 */
function setFilters (enabled, lowerSliderValue, higherSliderValue, filterType) {

    passFiltersObserved = enabled;

    let filterTypeIndex = FILTER_NONE;

    setLowPassSliderValue(higherSliderValue);
    setHighPassSliderValue(lowerSliderValue);
    setBandPass(lowerSliderValue, higherSliderValue);

    switch (filterType) {

    case 'low':
        filterTypeIndex = FILTER_LOW;
        break;

    case 'high':
        filterTypeIndex = FILTER_HIGH;
        break;

    case 'band':
        filterTypeIndex = FILTER_BAND;
        break;

    }

    for (let i = 0; i < filterRadioButtons.length; i++) {

        if (parseInt(filterRadioButtons[i].value) === filterTypeIndex) {

            filterRadioButtons[i].checked = true;

        }

    }

    updateFilterLabel();

}

/**
 * If the Goertzel filters have been observed (either directly or previously by whoever created the loaded config), the slider shouldn't be reset when the sample rate changes
 * @param {bool} isObserved Has the centre slider been observed
 */
function setPassFiltersObserved (isObserved) {

    passFiltersObserved = isObserved;

}

/**
 * Change frequency threshold minimum duration
 * @param {number} index Index of radio button which controls the minimum duration of the frequency threshold
 */
function setMinimumFrequencyTriggerDuration (index) {

    goertzelDurationRadioButtons[index].checked = true;
    amplitudeThresholdDurationRadioButtons[index].checked = true;

}

/**
 * Is pre-threshold filtering enabled
 * @returns Boolean reflecting if pre-threshold filtering is enabled
 */
function filteringIsEnabled () {

    const filterIndex = getFilterRadioValue();

    return filterIndex !== FILTER_NONE;

}

/**
 * Get lowest filter value on currently enabled slider
 * @returns If no filter is enabled, return 0. If high-pass enabled, return filter value. If low-pass enabled, return 0. If band-pass enabled, return lower of the two filter values
 */
function getLowerSliderValue () {

    const filterIndex = getFilterRadioValue();

    switch (filterIndex) {

    case FILTER_NONE:
        return 0;
    case FILTER_HIGH:
        return highPassFilterSlider.getValue();
    case FILTER_LOW:
        return 0;
    case FILTER_BAND:
        return Math.min(...bandPassFilterSlider.getValue());

    }

}

/**
 * Get highest filter value on currently enabled slider
 * @returns If no filter is enabled, return 0. If high-pass enabled, return 0. If low-pass enabled, return filter value. If band-pass enabled, return higher of the two filter values
 */
function getHigherSliderValue () {

    const filterIndex = getFilterRadioValue();

    switch (filterIndex) {

    case FILTER_NONE:
        return 0;
    case FILTER_HIGH:
        return 65535;
    case FILTER_LOW:
        return lowPassFilterSlider.getValue();
    case FILTER_BAND:
        return Math.max(...bandPassFilterSlider.getValue());

    }

}

/**
 * Check if the filtering UI should be enabled and update accordingly
 */
function updateFilterUI () {

    const filterIndex = getFilterRadioValue();

    switch (filterIndex) {

    case FILTER_NONE:
        disabledRow.style.display = 'flex';
        lowPassRow.style.display = 'none';
        highPassRow.style.display = 'none';
        bandPassRow.style.display = 'none';
        break;
    case FILTER_LOW:
        disabledRow.style.display = 'none';
        lowPassRow.style.display = 'flex';
        highPassRow.style.display = 'none';
        bandPassRow.style.display = 'none';
        break;
    case FILTER_HIGH:
        disabledRow.style.display = 'none';
        lowPassRow.style.display = 'none';
        highPassRow.style.display = 'flex';
        bandPassRow.style.display = 'none';
        break;
    case FILTER_BAND:
        disabledRow.style.display = 'none';
        lowPassRow.style.display = 'none';
        highPassRow.style.display = 'none';
        bandPassRow.style.display = 'flex';
        break;

    }

    if (filterIndex !== FILTER_NONE) {

        filterLabel.classList.remove('grey');

    } else {

        filterLabel.textContent = 'Recordings will not be filtered.';
        filterLabel.classList.add('grey');

    }

}

/**
 * When sample rate changes, so does the slider step. Update values to match the corresponding step
 * @param {number} value Slider value
 * @param {number} step Slider step
 * @returns Scaled slider value
 */
function roundToSliderStep (value, step) {

    return Math.round(value / step) * step;

}

/**
 * Update UI according to new sample rate selection
 * @param {bool} resetPassSliders Whether or not to set pass sliders back to defaults
 * @param {bool} resetCentreSliders Whether or not to set Goertzel filter centre slider back to default
 * @param {number} sampleRate New sample rate
 */
function sampleRateChange (resetPassSliders, resetCentreSlider, sampleRate) {

    const maxFreq = sampleRate / 2;

    let labelText = sampleRate > 1000 ? maxFreq / 1000 : maxFreq;

    const unit = sampleRate > 1000 ? 'kHz' : 'Hz';

    labelText += unit;

    disabledMaxLabel.textContent = labelText;
    lowPassMaxLabel.textContent = labelText;
    highPassMaxLabel.textContent = labelText;
    bandPassMaxLabel.textContent = labelText;

    disabledMinLabel.textContent = '0' + unit;

    highPassFilterSlider.setAttribute('max', maxFreq);
    lowPassFilterSlider.setAttribute('max', maxFreq);
    bandPassFilterSlider.setAttribute('max', maxFreq);

    const filterSliderStep = FILTER_SLIDER_STEPS[sampleRate];

    highPassFilterSlider.setAttribute('step', filterSliderStep);
    lowPassFilterSlider.setAttribute('step', filterSliderStep);
    bandPassFilterSlider.setAttribute('step', filterSliderStep);

    /* Get current slider values */

    const currentBandPassHigher = Math.max(...bandPassFilterSlider.getValue());
    const currentBandPassLower = Math.min(...bandPassFilterSlider.getValue());
    const currentLowPass = lowPassFilterSlider.getValue();
    const currentHighPass = highPassFilterSlider.getValue();

    /* Reset pass sliders */

    if (resetPassSliders) {

        /* Set high/low-pass sliders to 1/4 and 3/4 of the bar if filtering has not yet been enabled */

        const newLowPassFreq = maxFreq / 4;
        const newHighPassFreq = 3 * maxFreq / 4;

        /* Set band-pass filter values */

        setBandPass(roundToSliderStep(newHighPassFreq, FILTER_SLIDER_STEPS[sampleRate]), roundToSliderStep(newLowPassFreq, FILTER_SLIDER_STEPS[sampleRate]));

        /* Set low-pass filter value */

        setLowPassSliderValue(roundToSliderStep(newHighPassFreq, FILTER_SLIDER_STEPS[sampleRate]));

        /* Set high-pass filter value */

        setHighPassSliderValue(roundToSliderStep(newLowPassFreq, FILTER_SLIDER_STEPS[sampleRate]));

    } else {

        /* Validate current band-pass filter values */

        const newBandPassLower = currentBandPassLower > maxFreq ? 0 : currentBandPassLower;
        const newBandPassHigher = currentBandPassHigher > maxFreq ? maxFreq : currentBandPassHigher;
        setBandPass(roundToSliderStep(Math.max(newBandPassHigher, newBandPassLower), FILTER_SLIDER_STEPS[sampleRate]), roundToSliderStep(Math.min(newBandPassHigher, newBandPassLower), FILTER_SLIDER_STEPS[sampleRate]));

        /* Validate current low-pass filter value */

        const newLowPass = currentLowPass > maxFreq ? maxFreq : currentLowPass;
        setLowPassSliderValue(roundToSliderStep(newLowPass, FILTER_SLIDER_STEPS[sampleRate]));

        /* Validate current high-pass filter value */

        const newHighPass = currentHighPass > maxFreq ? maxFreq : currentHighPass;
        setHighPassSliderValue(roundToSliderStep(newHighPass, FILTER_SLIDER_STEPS[sampleRate]));

    }

    /* Update labels */

    updateFilterLabel();

}

/**
 * Get value of current threshold type (THRESHOLD_TYPE_NONE, THRESHOLD_TYPE_AMPLITUDE, THRESHOLD_TYPE_GOERTZEL)
 */
function getThresholdTypeIndex () {

    return getSelectedRadioValue('threshold-type-radio');

}

/**
 * Add listeners to all radio buttons which update the filter sliders
 * @param {function} filterValueChangeFunction Function called when values associated with the filter (sample rate, slider value, filter type) change
 */
function addFilterRadioButtonListeners (filterValueChangeFunction) {

    for (let i = 0; i < filterRadioButtons.length; i++) {

        filterRadioButtons[i].addEventListener('change', function () {

            updateFilterUI();
            updateFilterSliders();
            updateFilterLabel();

            if (filterRadioButtons[i].value !== FILTER_NONE) {

                passFiltersObserved = true;

            }

            // If a Goertzel value has been changed, don't rescale the values to defaults as sample rate changes
            filterValueChangeFunction(!passFiltersObserved, !centreObserved);

        });

    }

}

/**
 * Disable UI elements
 */
function disableFilterUI () {

    filterTypeLabel.classList.add('grey');
    filterTypeTable.classList.add('grey');

    for (let i = 0; i < filterRadioButtons.length; i++) {

        filterRadioButtons[i].disabled = true;

    }

    lowPassRow.classList.add('grey');
    highPassRow.classList.add('grey');
    bandPassRow.classList.add('grey');

    disableSlider(lowPassFilterSlider, lowPassFilterSliderHolder);
    disableSlider(highPassFilterSlider, highPassFilterSliderHolder);
    disableSlider(bandPassFilterSlider, bandPassFilterSliderHolder);

    filterLabel.classList.add('grey');

}

/**
 * Enable UI elements
 */
function enableFilterUI () {

    filterTypeLabel.classList.remove('grey');
    filterTypeTable.classList.remove('grey');

    for (let i = 0; i < filterRadioButtons.length; i++) {

        filterRadioButtons[i].disabled = false;

    }

    lowPassRow.classList.remove('grey');
    highPassRow.classList.remove('grey');
    bandPassRow.classList.remove('grey');

    enableSlider(lowPassFilterSlider, lowPassFilterSliderHolder);
    enableSlider(highPassFilterSlider, highPassFilterSliderHolder);
    enableSlider(bandPassFilterSlider, bandPassFilterSliderHolder);

    updateFilterUI();
}

/**
 * Reset the values of all elements to defaults
 */
function resetElements () {

    filterRadioButtons[0].checked = true;

    previousSelectionType = 1;

}

/**
 * Prepare UI
 * @param {function} filterValueChangeFunction Function called when values associated with the filter (sample rate, slider value, filter type) change
 */
function prepareUI (filterValueChangeFunction) {

    addFilterRadioButtonListeners(filterValueChangeFunction);

    // Disable interactions with disabled slider

    disabledFilterSlider.disable();

    const children = disabledFilterSliderHolder.getElementsByTagName('*');

    for (let i = 0; i < children.length; i++) {

        if (children[i].style) {

            children[i].style.cursor = 'not-allowed';

        }

    }

    // Add slider listeners

    bandPassFilterSlider.on('change', updateFilterLabel);
    lowPassFilterSlider.on('change', updateFilterLabel);
    highPassFilterSlider.on('change', updateFilterLabel);

    updateFilterUI();

}
