/****************************************************************************
 * coordinateInput.js
 * openacousticdevices.info
 * November 2023
 *****************************************************************************/

'use strict';

const DEFAULT_WIDTH = '75px';
const DEFAULT_HEIGHT = '25px';

const inputData = {};

function setCoordinateInputEnabled (div, setting) {

    inputData[div.id].enabled = setting;

    const uiElements = getCoordinateInputAllSpans(div);
    const textInput = getCoordinateInputTextInput(div);

    if (setting) {

        textInput.style.backgroundColor = '';
        textInput.style.border = '';
        textInput.tabIndex = 0;

        for (let i = 0; i < uiElements.length; i++) {

            uiElements[i].classList.remove('grey');
            uiElements[i].style.backgroundColor = '';

        }

        updateCoordinateInputGrey(div);

    } else {

        textInput.style.backgroundColor = 'EBEBE4';
        textInput.style.border = '1px solid #cccccc';

        for (let i = 0; i < uiElements.length; i++) {

            uiElements[i].classList.add('grey');
            uiElements[i].style.backgroundColor = 'EBEBE4';

        }

        textInput.tabIndex = -1;

    }

};

/**
 * @param {Element} div Parent div element
 * @returns [degrees, hundredths, direction]
 */
function getCoordinateInputValue (div) {

    const values = getCoordinateInputInputValues(div);
    return [parseInt(values[0]), parseInt(values[1]), values[2]];

}

function getSelectedCoordinateInputValue (div) {

    const selectedIndex = getSelectedCoordinateInputIndex(div);
    return getCoordinateInputInputValues(div)[selectedIndex];

}

// Data structure setters

function setNextCoordinateInputElements (div, elements) {

    inputData[div.id].nextElements = elements;

}

function setCoordinateInputValue (div, val0, val1, positiveDirection) {

    const isLat = isCoordinateInputLatitude(div);
    const maxVal0 = isLat ? 90 : 180;
    val0 = Math.min(val0, maxVal0);

    val1 = Math.min(val1, 99);

    inputData[div.id].values = [val0, val1, positiveDirection];

    updateCoordinateInputFieldSpan(div, 0);
    updateCoordinateInputFieldSpan(div, 1);
    updateDirectionSpan(div);

    updateCoordinateInputGrey(div);

}

function setSelectedCoordinateInputIndex (div, index) {

    inputData[div.id].selectedIndex = index;

}

function setCoordinateInputEntry (div, entry) {

    inputData[div.id].entry = entry;

}

function resetCoordinateInputEntry (div) {

    inputData[div.id].entry = '';

}

function updateCoordinateInputFieldValue (div, index, value) {

    const inputValues = getCoordinateInputInputValues(div);

    inputValues[index] = value;
    setCoordinateInputValue(div, inputValues[0], inputValues[1], inputValues[2]);

}

function updateDirectionSpan (div) {

    const inputValues = getCoordinateInputInputValues(div);
    const isPositiveDirection = inputValues[2];

    const isLat = isCoordinateInputLatitude(div);
    const positiveLetter = isLat ? 'N' : 'E';
    const negativeLetter = isLat ? 'S' : 'W';

    const directionSpan = getCoordinateInputDirectionSpan(div);
    directionSpan.innerText = isPositiveDirection ? positiveLetter : negativeLetter;

}

// Data structure getters

function getCoordinateInputNextElements (div) {

    return inputData[div.id].nextElements;

}

function isCoordinateInputEnabled (div) {

    return inputData[div.id].enabled;

}

function getSelectedCoordinateInputIndex (div) {

    return inputData[div.id].selectedIndex;

}

function getCoordinateInputEntry (div) {

    return inputData[div.id].entry;

}

function getCoordinateInputFieldCount (div) {

    return inputData[div.id].values.length;

}

function getCoordinateInputInputValues (div) {

    return inputData[div.id].values;

}

function getCoordinateInputFields (div) {

    return inputData[div.id].fields;

}

function isCoordinateInputLatitude (div) {

    return inputData[div.id].isLatitude;

}

function getCoordinateInputWidth (div, index) {

    return inputData[div.id].widths[index];

}

// Get UI elements

function getCoordSpan0 (div) {

    return div.getElementsByClassName('coord-span0')[0];

}

function getCoordSpan1 (div) {

    return div.getElementsByClassName('coord-span1')[0];

}

function getCoordSpan2 (div) {

    return div.getElementsByClassName('coord-span2')[0];

}

function getCoordinateInputDirectionSpan (div) {

    return div.getElementsByClassName('direction-span')[0];

}

function getCoordinateInputTextInput (div) {

    return div.getElementsByClassName('text-input')[0];

}

function getCoordinateInputAllSpans (div) {

    const holder = div.getElementsByClassName('holder')[0];
    return holder.children;

}

// Navigate between fields

function nextCoordinateInputSelection (div) {

    const currentSelectedIndex = getSelectedCoordinateInputIndex(div);

    const fieldCount = getCoordinateInputFieldCount(div);

    const newSelectedIndex = (currentSelectedIndex + 1 >= fieldCount) ? fieldCount - 1 : currentSelectedIndex + 1;

    setSelectedCoordinateInputIndex(div, newSelectedIndex);
    highlightCoordinateInput(div);
    resetCoordinateInputEntry(div);

}

function previousCoordinateInputSelection (div) {

    const currentSelectedIndex = getSelectedCoordinateInputIndex(div);

    const newSelectedIndex = (currentSelectedIndex - 1 < 0) ? 0 : currentSelectedIndex - 1;

    setSelectedCoordinateInputIndex(div, newSelectedIndex);
    highlightCoordinateInput(div);
    resetCoordinateInputEntry(div);

}

// Update values

function getMaxCoordinateInputValue (div) {

    let maxValue = 0;

    const selectedIndex = getSelectedCoordinateInputIndex(div);

    const inputValues = getCoordinateInputInputValues(div);

    const isLat = isCoordinateInputLatitude(div);

    const degreeMax = isLat ? 90 : 180;

    if (selectedIndex === 0) {

        maxValue = degreeMax;

        if (inputValues[1] > 0) {

            maxValue = degreeMax - 1;

        }

    } else if (selectedIndex === 1) {

        maxValue = 99;

        if (inputValues[0] === degreeMax) {

            maxValue = 0;

        }

    }

    return maxValue;

}

function updateCoordinateInputFieldSpan (div, index) {

    const inputValues = getCoordinateInputInputValues(div);
    const value = inputValues[index];

    const fields = getCoordinateInputFields(div);

    const isLat = isCoordinateInputLatitude(div);

    // The first field for longitude fields is split into 2 subfields

    if (index === 0) {

        const fieldNames = fields[0];
        const field0 = div.getElementsByClassName(fieldNames[0])[0];
        const field1 = div.getElementsByClassName(fieldNames[1])[0];

        if (isLat) {

            field0.innerText = ' ';
            field1.innerText = value < 10 ? '0' + value.toString() : value.toString();

        } else {

            const stringValue = value.toString().padStart(3, '0');

            field0.innerText = isLat ? ' ' : stringValue.slice(0, 1);
            field1.innerText = isLat ? stringValue : stringValue.slice(1);

        }

    } else if (index === 1) {

        const fieldName = fields[index];
        const field = div.getElementsByClassName(fieldName)[0];

        field.innerText = value < 10 ? '0' + value.toString() : value.toString();

    }

}

function toggleCoordinateInputDirection (div) {

    const inputValues = getCoordinateInputInputValues(div);
    const isPositiveDirection = inputValues[2];

    updateCoordinateInputFieldValue(div, 2, !isPositiveDirection);
    updateDirectionSpan(div);

}

// Keypress event handler

function handleCoordinateInputKeyDown (e) {

    const div = e.target.parentNode;

    let selectedIndex = getSelectedCoordinateInputIndex(div);

    if (e.key === 'Tab') {

        if (e.shiftKey) {

            setSelectedCoordinateInputIndex(div, selectedIndex - 1);
            selectedIndex = getSelectedCoordinateInputIndex(div);

            if (selectedIndex > -1) {

                e.preventDefault();

            } else {

                setSelectedCoordinateInputIndex(div, -1);

            }

        } else {

            setSelectedCoordinateInputIndex(div, selectedIndex + 1);
            selectedIndex = getSelectedCoordinateInputIndex(div);

            const fieldCount = getCoordinateInputFieldCount(div);

            if (selectedIndex < fieldCount) {

                e.preventDefault();

            } else {

                setSelectedCoordinateInputIndex(div, -1);

            }

        }

        highlightCoordinateInput(div);

        resetCoordinateInputEntry(div);

        updateCoordinateInputGrey(div);

        return;

    }

    e.preventDefault();

    if (e.key === 'ArrowRight') {

        nextCoordinateInputSelection(div);
        updateCoordinateInputGrey(div);
        return;

    }

    if (e.key === 'ArrowLeft') {

        previousCoordinateInputSelection(div);
        updateCoordinateInputGrey(div);
        return;

    }

    if (e.key === 'ArrowUp') {

        selectedIndex = getSelectedCoordinateInputIndex(div);

        if (selectedIndex === 0 || selectedIndex === 1) {

            resetCoordinateInputEntry(div);

            const currentValue = getSelectedCoordinateInputValue(div);
            const maxValue = getMaxCoordinateInputValue(div);

            const newValue = currentValue + 1 > maxValue ? 0 : currentValue + 1;

            updateCoordinateInputFieldValue(div, selectedIndex, newValue);
            updateCoordinateInputFieldSpan(div, selectedIndex);

            updateCoordinateInputGrey(div);

        } else if (selectedIndex === 2) {

            toggleCoordinateInputDirection(div);

        }

        return;

    }

    if (e.key === 'ArrowDown') {

        if (selectedIndex === 0 || selectedIndex === 1) {

            resetCoordinateInputEntry(div);

            const currentValue = getSelectedCoordinateInputValue(div);
            const maxValue = getMaxCoordinateInputValue(div);

            const newValue = currentValue - 1 < 0 ? maxValue : currentValue - 1;

            updateCoordinateInputFieldValue(div, selectedIndex, newValue);
            updateCoordinateInputFieldSpan(div, selectedIndex);

            updateCoordinateInputGrey(div);

        } else if (selectedIndex === 2) {

            toggleCoordinateInputDirection(div);

        }

        return;

    }

    if (e.key === 'Backspace' || e.key === 'Delete') {

        selectedIndex = getSelectedCoordinateInputIndex(div);

        if (selectedIndex === 0 || selectedIndex === 1) {

            resetCoordinateInputEntry(div);
            updateCoordinateInputFieldValue(div, selectedIndex, 0);
            updateCoordinateInputFieldSpan(div, selectedIndex);

            updateCoordinateInputGrey(div);

        }

        return;

    }

    const isLat = isCoordinateInputLatitude(div);
    const positiveLetter = isLat ? 'n' : 'e';
    const negativeLetter = isLat ? 's' : 'w';

    if (e.key === '+' || e.key === positiveLetter || e.key === positiveLetter.toUpperCase()) {

        updateCoordinateInputFieldValue(div, 2, true);
        updateDirectionSpan(div);

    }

    if (e.key === '-' || e.key === negativeLetter || e.key === negativeLetter.toUpperCase()) {

        updateCoordinateInputFieldValue(div, 2, false);
        updateDirectionSpan(div);

    }

    const patt = /^[0-9]$/;

    if (patt.test(e.key) && selectedIndex !== 2) {

        const digit = parseInt(e.key);

        let entry = getCoordinateInputEntry(div);

        setCoordinateInputEntry(div, entry + digit);
        entry = getCoordinateInputEntry(div);

        const maxValue = getMaxCoordinateInputValue(div);
        const value = Math.min(maxValue, parseInt(entry));

        updateCoordinateInputFieldValue(div, selectedIndex, value);
        updateCoordinateInputFieldSpan(div, selectedIndex);

        const width = getCoordinateInputWidth(div, selectedIndex);

        if (10 * value > maxValue || (maxValue === 0 && digit > 0) || entry.length === width) {

            nextCoordinateInputSelection(div);

        }

    }

}

function updateCoordinateInputGrey (div) {

    if (!isCoordinateInputEnabled(div)) {

        return;

    }

    // Update grey

    const coordSpan0Node = getCoordSpan0(div);
    const coordSpan1Node = getCoordSpan1(div);

    const inputValues = getCoordinateInputInputValues(div);
    const coordValue = parseInt(inputValues[0]);

    if (coordValue < 10) {

        coordSpan0Node.classList.add('allGrey');
        coordSpan1Node.classList.add('greyStart');

    } else if (coordValue < 100) {

        coordSpan0Node.classList.add('allGrey');
        coordSpan1Node.classList.remove('greyStart');

    } else {

        coordSpan0Node.classList.remove('allGrey');
        coordSpan1Node.classList.remove('greyStart');

    }

    const selectedIndex = getSelectedCoordinateInputIndex(div);

    if (selectedIndex === 0) {

        coordSpan0Node.classList.remove('allGrey');
        coordSpan1Node.classList.remove('greyStart');

    }

}

/**
 * Highlight the span at index selectedIndex
 * @param {Element} div Time input div element
 */
function highlightCoordinateInput (div) {

    const index = getSelectedCoordinateInputIndex(div);

    const coordSpan0 = getCoordSpan0(div);
    const coordSpan1 = getCoordSpan1(div);
    const coordSpan2 = getCoordSpan2(div);
    const directionSpan = getCoordinateInputDirectionSpan(div);

    const deselectedColor = getCoordinateInputTextInput(div).style.background;

    if (index === 0) {

        coordSpan0.style.color = '';
        coordSpan1.style.color = '';
        coordSpan2.style.color = '';
        directionSpan.style.color = '';
        coordSpan0.style.backgroundColor = 'Highlight';
        coordSpan0.style.color = 'HighlightText';
        coordSpan1.style.backgroundColor = 'Highlight';
        coordSpan1.style.color = 'HighlightText';
        coordSpan2.style.backgroundColor = deselectedColor;
        coordSpan2.classList.remove('grey');
        directionSpan.style.backgroundColor = deselectedColor;
        directionSpan.classList.remove('grey');

    } else if (index === 1) {

        coordSpan0.style.color = '';
        coordSpan1.style.color = '';
        coordSpan2.style.color = '';
        directionSpan.style.color = '';
        coordSpan0.style.backgroundColor = deselectedColor;
        coordSpan0.classList.remove('grey');
        coordSpan1.style.backgroundColor = deselectedColor;
        coordSpan1.classList.remove('grey');
        coordSpan2.style.backgroundColor = 'Highlight';
        coordSpan2.style.color = 'HighlightText';
        directionSpan.style.backgroundColor = deselectedColor;
        directionSpan.classList.remove('grey');

    } else if (index === 2) {

        coordSpan0.style.color = '';
        coordSpan1.style.color = '';
        coordSpan2.style.color = '';
        directionSpan.style.color = '';
        coordSpan0.style.backgroundColor = deselectedColor;
        coordSpan0.classList.remove('grey');
        coordSpan1.style.backgroundColor = deselectedColor;
        coordSpan1.classList.remove('grey');
        coordSpan2.style.backgroundColor = deselectedColor;
        coordSpan2.classList.remove('grey');
        directionSpan.style.backgroundColor = 'Highlight';
        directionSpan.style.color = 'HighlightText';

    } else {

        coordSpan0.style.color = '';
        coordSpan1.style.color = '';
        coordSpan2.style.color = '';
        directionSpan.style.color = '';
        coordSpan0.style.backgroundColor = deselectedColor;
        coordSpan0.classList.remove('grey');
        coordSpan1.style.backgroundColor = deselectedColor;
        coordSpan1.classList.remove('grey');
        coordSpan2.style.backgroundColor = deselectedColor;
        coordSpan2.classList.remove('grey');
        directionSpan.style.backgroundColor = deselectedColor;
        directionSpan.classList.remove('grey');

    }

    updateCoordinateInputGrey(div);

}

/**
 * Create all the UI elements needed and add a new data structure to the lookup table
 * @param {string} divName Name assigned to custom div
 * @param {boolean} isLat Is the element a latitude or longitude coordinate
 * @param {Function} focusOutFunction Function called when focusing away from input
 * @returns Parent div element
 */
function createCoordinateInput (divName, isLat, focusOutFunction) {

    const customDiv = document.getElementById(divName);

    let width, height;

    const attributes = customDiv.attributes;

    width = customDiv.style.width;
    width = (width === '') ? DEFAULT_WIDTH : width;
    height = customDiv.style.height;
    height = (height === '') ? DEFAULT_HEIGHT : height;

    const parent = customDiv.parentNode;

    const id = customDiv.id;

    parent.removeChild(customDiv);

    const div = document.createElement('div');
    div.style.position = 'relative';
    div.id = id;

    for (let i = 0; i < attributes.length; i++) {

        if (attributes[i].name !== 'style') {

            div.setAttribute(attributes[i].name, attributes[i].value);

        }

    }

    const numSpanStyle1 = 'display: inline-block; text-align: center; width: 7px;';
    const numSpanStyle2 = 'display: inline-block; text-align: center; width: 15px;';
    const dotSpanStyle = 'display: inline-block; text-align: center; width: 4px;';
    const degreeSpanStyle = 'display: inline-block; text-align: center; width: 8px;';
    const directionSpanStyle = 'display: inline-block; text-align: left; width: 12px;';

    const inputNode = document.createElement('input');
    inputNode.className = 'text-input';
    inputNode.type = 'text';
    inputNode.style = 'width: ' + width + '; height: ' + height + '; color: white; caret-color: transparent;';

    div.appendChild(inputNode);

    const blockerNode = document.createElement('div');
    blockerNode.style = 'position: absolute; top: 0px; margin-left: 0px; margin-top: 0px; width: 100%; height: 100%;';

    const holderNode = document.createElement('div');
    holderNode.className = 'holder';
    const holderMarginLeft = isLat ? 9 : 7;
    holderNode.style = 'position: absolute; top: 0px; margin-left: ' + holderMarginLeft + 'px; margin-top: 3px;';

    const coordSpanNode0 = document.createElement('span');
    coordSpanNode0.className = 'coord-span0';
    coordSpanNode0.innerText = isLat ? ' ' : '0';
    coordSpanNode0.style = numSpanStyle1;

    const coordSpanNode1 = document.createElement('span');
    coordSpanNode1.className = 'coord-span1';
    coordSpanNode1.innerText = '00';
    coordSpanNode1.style = numSpanStyle2;

    const dotSpanNode = document.createElement('span');
    dotSpanNode.className = 'dot-span';
    dotSpanNode.innerText = '.';
    dotSpanNode.style = dotSpanStyle;

    const coordSpanNode2 = document.createElement('span');
    coordSpanNode2.className = 'coord-span2';
    coordSpanNode2.innerText = '00';
    coordSpanNode2.style = numSpanStyle2;

    const degreeSpanNode = document.createElement('span');
    degreeSpanNode.className = 'degree-span';
    degreeSpanNode.innerText = '°';
    degreeSpanNode.style = degreeSpanStyle;

    const directionSpanNode = document.createElement('span');
    directionSpanNode.className = 'direction-span';
    directionSpanNode.innerText = isLat ? 'N' : 'E';
    directionSpanNode.style = directionSpanStyle;

    holderNode.appendChild(coordSpanNode0);
    holderNode.appendChild(coordSpanNode1);
    holderNode.appendChild(dotSpanNode);
    holderNode.appendChild(coordSpanNode2);
    holderNode.appendChild(degreeSpanNode);
    holderNode.appendChild(directionSpanNode);

    blockerNode.appendChild(holderNode);
    div.appendChild(blockerNode);

    parent.appendChild(div);

    const data = {};

    data.values = [0, 0, true];
    data.widths = [isLat ? 2 : 3, 2, 1];
    data.isLatitude = isLat;
    data.selectedIndex = -1;
    data.entry = '0';
    data.enabled = true;
    data.fields = [[coordSpanNode0.className, coordSpanNode1.className], coordSpanNode2.className, directionSpanNode.className];
    data.nextElements = [];

    inputData[div.id] = data;

    inputNode.addEventListener('keydown', handleCoordinateInputKeyDown);

    function handleSpanClick (index) {

        if (!isCoordinateInputEnabled(div)) {

            return;

        }

        setSelectedCoordinateInputIndex(div, index);
        highlightCoordinateInput(div);
        inputNode.focus();

        updateCoordinateInputGrey(div);

    }

    coordSpanNode0.addEventListener('click', () => {

        handleSpanClick(0);

    });

    coordSpanNode1.addEventListener('click', () => {

        handleSpanClick(0);

    });

    coordSpanNode2.addEventListener('click', () => {

        handleSpanClick(1);

    });

    directionSpanNode.addEventListener('click', () => {

        handleSpanClick(2);

    });

    inputNode.addEventListener('focusin', (e) => {

        if (!isCoordinateInputEnabled(div)) {

            inputNode.blur();
            return;

        }

        resetCoordinateInputEntry(div);

        const nextElements = getCoordinateInputNextElements(div);

        for (let i = 0; i < nextElements.length; i++) {

            if (e.relatedTarget === nextElements[i]) {

                setSelectedCoordinateInputIndex(div, 2);
                highlightCoordinateInput(div);
                break;

            }

        }

        if (getSelectedCoordinateInputIndex(div) === -1) {

            setSelectedCoordinateInputIndex(div, 0);
            highlightCoordinateInput(div);

        }

        updateCoordinateInputGrey(div);

    });

    inputNode.addEventListener('focusout', () => {

        if (!isCoordinateInputEnabled(div)) {

            return;

        }

        setSelectedCoordinateInputIndex(div, -1);
        highlightCoordinateInput(div);

        updateCoordinateInputGrey(div);

        const inputValues = getCoordinateInputInputValues(div);

        if (inputValues[0] === 0 && inputValues[1] === 0 && inputValues[2] === false) {

            setCoordinateInputValue(div, 0, 0, true);

        }

        if (focusOutFunction) {

            focusOutFunction();

        }

    });

    inputNode.addEventListener('click', () => {

        if (!isCoordinateInputEnabled(div)) {

            return;

        }

        setSelectedCoordinateInputIndex(div, 0);
        highlightCoordinateInput(div);
        inputNode.focus();

    });

    return div;

}
