const validOptionTypes = Object.freeze({
    TEXTAREA: 'textarea',
    RANGE: 'range', 
    TEXT: 'text', 
    DROPDOWN: 'dropdown'
});
const HOLOPEEK_NAVBAR_MOBILE_STYLE_MODULE =
    `${MODULES_FOLDER}custom_css_injection/holoPeek-navbar-mobile-css.js`;
let $holoPeekBubble;
let $holoPeekButton;
let $holoPeekImage;
let holoPeekMountHelpers = null;
let isHoloPeekNavbarMount = false;
let holoPeekItems = [];
const holoPeekGroups = {};
const holoPeekResetHandlers = [];
const $holoPeekItemsContainer = $('<div>').attr('id', 'holoPeekItemsContainer');
let holoPeekSizePx = 60;
let holoPeekImgUrl = 'https://mikobotecdn.win/emotes/baepeek.png';

function setupOnClickForHoloPeek($holoPeekButton, $holoPeekBubble) {
    $holoPeekButton.on('click.holoPeek', (event) => {
        if ($(event.target).is($holoPeekButton)) {
            event.preventDefault();
            $holoPeekButton.toggleClass('holoAnim');
            $holoPeekBubble.toggle();
            $(document).off('click.holoPeekRemove');
        } 

        event.stopPropagation();

        $(document).one('click.holoPeekRemove', (event) => {
            if (!$holoPeekButton[0].contains(event.target)) {
                $holoPeekBubble.hide();
            }
        })
    });
}

function loadStoredValueForHolopeek(holoPeekItem) {
    let localStorageValue = localStorage.getItem(holoPeekItem.id);
    if (localStorageValue !== null) {
        if (holoPeekItem.inputElement) {
            holoPeekItem.value = localStorageValue;
            holoPeekItem.inputElement.val(holoPeekItem.value);
        }

        if (holoPeekItem.alwaysEnabled) {
            holoPeekItem.checkbox.prop('checked', true);
            if (holoPeekItem.optionFunc) {
                holoPeekItem.optionFunc(holoPeekItem);
            }
            return;
        }

        holoPeekItem.checkbox.prop('checked', true);
        holoPeekItem.checkbox.triggerHandler('click');
        return;
    }

    if (holoPeekItem.alwaysEnabled) {
        holoPeekItem.checkbox.prop('checked', true);
        if (holoPeekItem.inputElement && holoPeekItem.value != null) {
            holoPeekItem.inputElement.val(holoPeekItem.value);
        }
        if (holoPeekItem.optionFunc) {
            holoPeekItem.optionFunc(holoPeekItem);
        }
    }
}

//Candidate for util.js
export function setupAnimationForHoloPeekImg($holoPeekImage, imageUrl) {
    const imgObj = new Image();
    imgObj.src = imageUrl;
    imgObj.decode().then(() => {
        let scaledHeight = scaledHeightForImageConstraint(holoPeekSizePx, imgObj.width, imgObj.height);
        //Jquery 1.14 doesn't have support for -- variables
        $holoPeekImage[0].style.setProperty('--holoPeek-img-y-offset', `${scaledHeight}px`);
    });  
}


function scaledHeightForImageConstraint(constraintSquareSize, imageWidth, imageHeight) {
    let imageRatio = imageWidth/imageHeight;
    let newHeight = constraintSquareSize/imageRatio;
    return newHeight;
}

function getHoloPeekNavbarList({
    HOLOPEEK_NAVBAR_LIST_SELECTOR,
    shouldMountHoloPeekInNavbar
} = {}) {
    const canUseNavbarMount =
        typeof shouldMountHoloPeekInNavbar === 'function' &&
        shouldMountHoloPeekInNavbar(window.CLIENT_ENVIRONMENT_UTILS);

    return canUseNavbarMount
        ? $(HOLOPEEK_NAVBAR_LIST_SELECTOR)
        : $();
}

function createHoloPeekButton(isNavbarMount) {
    if (isNavbarMount) {
        $holoPeekImage = null;
        return $('<a>', {
            id: 'holopeek',
            href: 'javascript:void(0)',
            role: 'button',
            title: 'Holopeek',
            'aria-label': 'Holopeek',
            text: 'Holopeek'
        });
    }

    $holoPeekImage = $('<div>', {
        id: 'holopeek_img',
        css: {
            'background-image': `url(${holoPeekImgUrl})`,
        }
    });

    const $button = $('<button>', {
        id: 'holopeek',
        type: 'button',
        title: 'HoloPeek',
        'aria-label': 'HoloPeek',
        css: {
            "width": `${holoPeekSizePx}px`,
            "height": `${holoPeekSizePx}px`
        }
    });

    setupAnimationForHoloPeekImg($holoPeekImage, holoPeekImgUrl);
    $button.append($holoPeekImage);

    return $button;
}

function mountHoloPeekButton($navbarList) {
    if ($navbarList.length) {
        $('<li>', {
            id: 'holopeek-navbar-item',
            class: 'holopeek-navbar-item'
        })
            .append($holoPeekButton)
            .appendTo($navbarList);
        return;
    }

    $("body").append($holoPeekButton);
}

function isElementHidden($element) {
    if (!$element || !$element.length) {
        return false;
    }

    const style = window.getComputedStyle($element[0]);
    return (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
    );
}

function isHoloPeekNavbarHidden() {
    return isElementHidden($('nav.navbar').first());
}

function isHoloPeekNavbarMountHidden() {
    return isHoloPeekNavbarMount && isHoloPeekNavbarHidden();
}

function remountHoloPeekAsDesktopFallback() {
    if (!isHoloPeekNavbarMount || !$holoPeekBubble || !$holoPeekBubble.length) {
        return false;
    }

    const wasOpen = $holoPeekBubble.is(':visible');
    const $oldButton = $holoPeekButton;
    const $oldNavbarItem = $oldButton.closest('#holopeek-navbar-item');
    $holoPeekBubble.detach();
    $oldButton.remove();
    $oldNavbarItem.remove();

    isHoloPeekNavbarMount = false;
    $holoPeekButton = createHoloPeekButton(false);
    $('body').append($holoPeekButton);
    $holoPeekButton.append($holoPeekBubble);
    setupOnClickForHoloPeek($holoPeekButton, $holoPeekBubble);

    if (wasOpen) {
        $holoPeekBubble.show();
    }

    return true;
}

function remountHoloPeekToNavbar($navbarList) {
    if (
        isHoloPeekNavbarMount ||
        !$navbarList ||
        !$navbarList.length ||
        !$holoPeekBubble ||
        !$holoPeekBubble.length
    ) {
        return false;
    }

    const wasOpen = $holoPeekBubble.is(':visible');
    const $oldButton = $holoPeekButton;
    $holoPeekBubble.detach();
    $oldButton.remove();

    isHoloPeekNavbarMount = true;
    $holoPeekButton = createHoloPeekButton(true);
    mountHoloPeekButton($navbarList);
    $holoPeekButton.append($holoPeekBubble);
    setupOnClickForHoloPeek($holoPeekButton, $holoPeekBubble);

    if (wasOpen) {
        $holoPeekBubble.show();
    }

    return true;
}

function ensureHoloPeekReachable() {
    if (isHoloPeekNavbarMountHidden()) {
        remountHoloPeekAsDesktopFallback();
        return;
    }

    if (!isHoloPeekNavbarMount && holoPeekMountHelpers) {
        const $navbarList = getHoloPeekNavbarList(holoPeekMountHelpers);
        if ($navbarList.length && !isHoloPeekNavbarHidden()) {
            remountHoloPeekToNavbar($navbarList);
        }
    }
}

function appendHoloPeekToDOM(mountHelpers) {
    holoPeekMountHelpers = mountHelpers;
    const $navbarList = getHoloPeekNavbarList(mountHelpers);
    const isNavbarMount = Boolean($navbarList.length);
    isHoloPeekNavbarMount = isNavbarMount;
    $holoPeekButton = createHoloPeekButton(isNavbarMount);
    mountHoloPeekButton($navbarList);

    $holoPeekBubble = $('<div>', {
        id: "holoPeekBubble"
    })
    $holoPeekBubble.hide();
    $($holoPeekButton).append($holoPeekBubble);

    setupOnClickForHoloPeek($holoPeekButton, $holoPeekBubble);
}

function buildHoloPeekFrame() {
    const optionsLegendParagraph = $('<p>').html('Options').css('text-align', 'center');
    $holoPeekBubble.append(optionsLegendParagraph);

    $holoPeekBubble.append($holoPeekItemsContainer);

    const localStorageButtonsDiv = $('<div>', {
        id: 'localStorageButtonsDiv'
    }).appendTo($holoPeekBubble);

    $('<button>', {
        id: 'saveButton',
        html: 'Save<img width="24" height="24" alt="save" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAQAAABKfvVzAAAAbUlEQVQ4y2NgGLTAk+Exw38csB6bhkc4lePQAhLGDsIZfmPTAtGAaTZOLfg0gLRguAC/BgaqacANqKuBjaGd4RkQtgNZRGnogPuggzgNT+EantJIA8lOItnTRAUr/uQNgo+Iz0Ag+JjBY9BmfgAjpbf/V5agRgAAAABJRU5ErkJggg==">',
        click: () => {
            holoPeekItems.forEach(holoPeekItem => {
                const optionName = holoPeekItem.id;
                if (holoPeekItem.checkbox.prop('checked')) {
                    let value = 1;
                    if (holoPeekItem.value != null) {
                        value = holoPeekItem.value
                    }
                    localStorage.setItem(optionName, value)
                } else {
                    localStorage.removeItem(optionName)
                }
            });
        }
    }).appendTo(localStorageButtonsDiv);

    $('<button>', {
        id: 'resetButton',
        html: 'Reset<img width="24" height="24" alt="save" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAQAAABKfvVzAAAAPElEQVQ4y2NgGAJAgeE+w38ovA/k4QH/8UDqaCADkGw+WRqIERvVMNQ1PMKaMB7h1uDB8BhD+WOg6OAGADZZd6fzGEl6AAAAAElFTkSuQmCC">',
        click: () => {
            if (confirm("Are you sure you want to reset all the options to their defaults? THIS WILL RELOAD THE PAGE")) {
                for (const resetHandler of holoPeekResetHandlers) {
                    try {
                        resetHandler();
                    } catch (error) {
                        console.error("[HoloPeek] Reset handler failed:", error);
                    }
                }

                holoPeekItems.forEach(holoPeekItem => {
                    const optionName = holoPeekItem.id;
                    localStorage.removeItem(optionName)
                });
                location.reload();
            }
        }
    }).appendTo(localStorageButtonsDiv);

}

export function registerHoloPeekResetHandler(handler) {
    if (typeof handler !== 'function') {
        return false;
    }

    holoPeekResetHandlers.push(handler);
    return true;
}

export function createHoloPeekItem({optionName,
                            optionDescription,
                            optionFunc = null,
                            type = null,
                            defaultValue = null,
                            options = null,
                            placeholder = null,
                            alwaysEnabled = false,
                            hideCheckbox = false,
                            cleanupFunc = null,
                            group = null}) {
    let holoPeekItem = {}
    holoPeekItem.id             = optionName;
    holoPeekItem.description    = optionDescription;
    holoPeekItem.optionFunc     = optionFunc;
    holoPeekItem.cleanupFunc    = cleanupFunc
    holoPeekItem.group          = group;
    holoPeekItem.options        = options;
    holoPeekItem.alwaysEnabled  = alwaysEnabled;
    holoPeekItem.hideCheckbox   = hideCheckbox || alwaysEnabled;
    holoPeekItem.checkbox       = createCheckboxForItem(holoPeekItem);
    holoPeekItem.label          = createLabelForItem(holoPeekItem);
    holoPeekItem.cssData        = null;
    holoPeekItem.value          = defaultValue;

    let $holoPeekInputElement;
    switch (type) {
        case validOptionTypes.TEXTAREA: {
            $holoPeekInputElement = createTextAreaElement(holoPeekItem);
            break;
        } 
        case validOptionTypes.RANGE: {
            $holoPeekInputElement = createRangeElement(holoPeekItem);
            break;
        }
        case validOptionTypes.TEXT: {
            $holoPeekInputElement = createShortTextElement(holoPeekItem);
            break;
        }
        case validOptionTypes.DROPDOWN: {
            $holoPeekInputElement = createDropdownElement(holoPeekItem);
            break;
        }
    }

    holoPeekItem.inputElement   = $holoPeekInputElement;
    if ($holoPeekInputElement) {
        if (placeholder != null) {
            $holoPeekInputElement.attr('placeholder', placeholder);
        }
        if (holoPeekItem.hideCheckbox) {
            holoPeekItem.label.attr('for', $holoPeekInputElement.attr('id'));
        }
    }

    return holoPeekItem;
}

function createStyleForItem(holoPeekItem) {
    return $('<style>', {
        id: `${holoPeekItem.id}_style`,
        text: holoPeekItem.cssData
    })
}

function createCheckboxForItem(holoPeekItem) {
    return $('<input>', {
        id: holoPeekItem.id,
        type: 'checkbox',
        checked: Boolean(holoPeekItem.alwaysEnabled),
        click: (() => holoPeekCheckboxTrigger(holoPeekItem))
    })
}

//Uncle Bob would be proud. I'm unsure if that's a good thing.
function removeDuplicateStyles(holoPeekItem) {
    if (holoPeekItem.style) {
        holoPeekItem.style.remove();
    }
}

function holoPeekCheckboxTrigger(holoPeekItem) {
    if (holoPeekItem.checkbox.prop('checked')) {
        if (holoPeekItem.optionFunc) {
            holoPeekItem.optionFunc(holoPeekItem);
        }
        if (holoPeekItem.cssData) {
            removeDuplicateStyles(holoPeekItem);
            holoPeekItem.style = createStyleForItem(holoPeekItem)
            holoPeekItem.style.appendTo('head');
        }
        ensureHoloPeekReachable();
    } else {
        if (holoPeekItem.cleanupFunc) {
            holoPeekItem.cleanupFunc(holoPeekItem)
        }
        holoPeekItem.cssData = null;
        removeDuplicateStyles(holoPeekItem);
        ensureHoloPeekReachable();
    }
}

function createLabelForItem(holoPeekItem) {
    return $('<label>', {
            id: `${holoPeekItem.id}_label`,
            text: holoPeekItem.description,
            title: holoPeekItem.id,
            //what the helly is this
            for: holoPeekItem.id
        })
}

function createShortTextElement(holoPeekItem) {
    return $('<input>', {
        id: `${holoPeekItem.id}_text`,
        type: 'text',
        val: holoPeekItem.value,
        on: {
            input: (event) => {
                holoPeekItem.checkbox.prop('checked', false);
                holoPeekItem.checkbox.triggerHandler('click');
                holoPeekItem.value = event.target.value;
            }
        }
    })
}

function createDropdownElement(holoPeekItem) {
    const $selectElement = $('<select>', {
        id: `${holoPeekItem.id}_dropdown`,
        on: {
            change: (event) => {
                holoPeekItem.value = event.target.value;
                localStorage.setItem(holoPeekItem.id, holoPeekItem.value);
                if (holoPeekItem.alwaysEnabled) {
                    if (holoPeekItem.optionFunc) {
                        holoPeekItem.optionFunc(holoPeekItem);
                    }
                    return;
                }

                holoPeekItem.checkbox.prop('checked', false);
                holoPeekItem.checkbox.triggerHandler('click');
            }
        }
    });

    (holoPeekItem.options || []).forEach((optionConfig) => {
        $('<option>', {
            value: optionConfig.value,
            text: optionConfig.label
        }).appendTo($selectElement);
    });

    if (holoPeekItem.value != null) {
        $selectElement.val(holoPeekItem.value);
    }

    return $selectElement;
}

function createTextAreaElement(holoPeekItem) {
    return $('<textarea>', {
        id: `${holoPeekItem.id}_textarea`,
        val: holoPeekItem.value,
        on: {
            keydown: (event) => {
                if (holoPeekItem.alwaysEnabled) event.stopPropagation();
            },
            input: (event) => {
                if (holoPeekItem.alwaysEnabled) {
                    holoPeekItem.value = event.target.value;
                    localStorage.setItem(holoPeekItem.id, holoPeekItem.value);
                    if (holoPeekItem.optionFunc) holoPeekItem.optionFunc(holoPeekItem);
                    return;
                }
                holoPeekItem.checkbox.prop('checked', false);
                holoPeekItem.checkbox.triggerHandler('click');
                holoPeekItem.value = event.target.value;
            }
        }
    })
}

function createRangeElement(holoPeekItem) {
    return $('<input>', 
    {
        id: `${holoPeekItem.id}_range`,
        type: 'range',
        css: { display: 'inline-block' },
        on: {
            input: function(event) {
                holoPeekItem.value = event.currentTarget.value;
                holoPeekCheckboxTrigger(holoPeekItem);
                ensureHoloPeekReachable();
                }
            }
    })
}

export function fetchHoloPeekGroupContainer(groupName, prepend = false) {
    if (!groupName) {
        return $holoPeekItemsContainer;
    }

    if (!holoPeekGroups[groupName]) {
        const $groupItemsContainer = $('<div>', {
            class: 'holoPeekGroupItems'
        }).hide();

        const $groupToggle = $('<button>', {
            class: 'holoPeekGroupToggle',
            type: 'button',
            text: groupName,
            click: () => $groupItemsContainer.toggle()
        });

        const $groupContainer = $('<div>', {
            class: 'holoPeekGroup'
        });

        $groupToggle.appendTo($groupContainer);
        $groupItemsContainer.appendTo($groupContainer);

        if (prepend) {
            $groupContainer.prependTo($holoPeekItemsContainer);
        } else {
            $groupContainer.appendTo($holoPeekItemsContainer);
        }

        holoPeekGroups[groupName] = $groupItemsContainer;
    }

    return holoPeekGroups[groupName];
}

export function appendToHoloPeekGroup(groupName, content, prepend = false) {
    const $targetContainer = fetchHoloPeekGroupContainer(groupName, prepend);
    const $content = $(content);

    if (prepend) {
        $content.prependTo($targetContainer);
    } else {
        $content.appendTo($targetContainer);
    }

    return $content;
}

export function addToHoloPeekContainer(holoPeekItem, prepend = false) {

    if (holoPeekItems.includes(holoPeekItem)) {
        return;
    }

    holoPeekItems.push(holoPeekItem);

    const $div = $('<div>')
    const $targetContainer = fetchHoloPeekGroupContainer(holoPeekItem.group, prepend);
    if (prepend) {
        $div.prependTo($targetContainer);
    } else {
        $div.appendTo($targetContainer);
    }

    if (!holoPeekItem.hideCheckbox) {
        holoPeekItem.checkbox.appendTo($div);
    }

    holoPeekItem.label.appendTo($div);

    loadStoredValueForHolopeek(holoPeekItem);

    if (holoPeekItem.inputElement) {
        $div.after(holoPeekItem.inputElement)
    }
}

(async () => {
    const mountHelpers = await import(makeLiveCDNLink(`${MODULES_FOLDER}holopeek/holoPeekMount.js`));
    await import(makeLiveCDNLink(HOLOPEEK_NAVBAR_MOBILE_STYLE_MODULE));
    appendHoloPeekToDOM(mountHelpers);
    buildHoloPeekFrame();
    ensureHoloPeekReachable();
    let defaultItemsURL = `${MODULES_FOLDER}holopeek/holoPeekItems.js`
    import(makeLiveCDNLink(defaultItemsURL)).then((data) => {
        for (const item of data.holoPeekObjects) {
            let newItem = createHoloPeekItem(item)
            addToHoloPeekContainer(newItem);
        }
    })
})();



