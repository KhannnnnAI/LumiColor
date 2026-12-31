(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const DEFAULT_LANG = 'en';
    const SUPPORTED_LANGS = ['en'];
    const LANG_EVENT = 'lumi:langchange';

    /**
     * Centralized English translation dictionary.
     * Organized by namespace so additional language packs can be registered
     * via App.I18n.register(langCode, dict) without modifying calling code.
     */
    const dictionaries = {
        en: {
            meta: {
                lang: 'en',
                intlLocale: 'en-US',
                label: 'English'
            },
            common: {
                brand: 'LUMI COLORS',
                tagline: 'Illuminate your palette',
                close: 'Close',
                closeEsc: 'Close (ESC)',
                copy: 'Copy',
                copied: 'Copied',
                pin: 'Pin',
                pinned: 'Pinned',
                unpin: 'Unpin',
                clearAll: 'Clear all',
                random: 'Random',
                randomColor: 'Random color',
                prev: 'Prev',
                next: 'Next',
                go: 'Go',
                jump: 'Jump',
                page: 'Page',
                all: 'All',
                search: 'Search',
                top: 'Top',
                light: 'Light',
                dark: 'Dark',
                lightMode: 'Light Mode',
                darkMode: 'Dark Mode',
                uncoated: 'Uncoated U',
                coated: 'Coated C',
                uncoatedShort: 'U',
                coatedShort: 'C',
                compact: 'Compact',
                pro: 'Pro',
                openDetails: 'Open detail page →',
                moreDetails: 'Details'
            },
            nav: {
                brandAria: 'LUMI COLORS — Home',
                mainAria: 'Color browsing modes',
                families: 'Color Families',
                graphics: 'PT Graphics',
                interiors: 'PT Interiors',
                paint: 'Paint',
                spectrum: 'Spectrum',
                tools: 'Tools',
                toolsRegionAria: 'LUMI COLORS tools menu',
                browseHeading: 'Browse',
                createHeading: 'Create',
                homeStudio: 'Home studio',
                colorDirectory: 'Color directory',
                ralChart: 'RAL chart',
                ptColors: 'PT colors',
                ptInteriorColors: 'PT interior colors',
                tailwindColors: 'Tailwind colors',
                flagAtlas: 'Flag atlas',
                paletteLibrary: 'Palette library',
                guides: 'Guides',
                colorPicker: 'Color picker',
                imageExtractor: 'Image extractor',
                colorConverter: 'Color converter',
                colorMixer: 'Color mixer',
                gradientGenerator: 'Gradient generator',
                contrastChecker: 'Contrast checker',
                paletteGenerator: 'Palette generator',
                uiThemeGenerator: 'UI theme generator',
                allTools: 'All tools',
                bitDepthTitle: 'Display color bit depth',
                bitDepthAria: 'Select display bit depth limit',
                paperGroupAria: 'Print paper stock',
                densityGroupAria: 'Card display density',
                searchPlaceholder: 'Search colors...',
                searchAria: 'Search colors by name, PT code, HEX, or RGB',
                searchShortcutTitle: 'Press Ctrl+K or / for quick search',
                favoritesTitle: 'Pinned color collection',
                favoritesAria: 'Open or collapse pinned color collection',
                switchToLight: 'Switch to Light Mode',
                switchToDark: 'Switch to Dark Mode',
                bitOptionAuto: 'Auto ({bits}-bit)',
                bitOption6: '6-bit (262K)',
                bitOption8: '8-bit (16.7M)',
                bitOption10: '10-bit (1.07B)',
                bitOption12: '12-bit (68.7B)',
                hexToRal: 'HEX to RAL',
                hexToOklch: 'HEX to OKLCH'
            },
            footer: {
                aria: 'LUMI COLORS Footer',
                desc: 'Color studio for Graphics, Print & Interiors — explore 4,500+ PT, RAL Classic, and Tailwind CSS codes with live RGB vs. CMYK print comparison.',
                findColor: 'Find a color…',
                randomTitle: 'Explore a random color',
                featuredAria: 'Featured colors',
                colCatalogs: 'Catalogs',
                colCatalogsAria: 'Color catalogs',
                colCreate: 'Create',
                colCreateAria: 'Creative tools',
                colConvert: 'Convert & Check',
                colConvertAria: 'Conversion and checking tools',
                homeStudio: 'Home Studio',
                families12: '12-Bit Families',
                ptGraphics: 'PT Graphics',
                ptInteriors: 'PT Interiors',
                ralClassic: 'RAL Classic',
                tailwindCss: 'Tailwind CSS',
                paint: 'Paint',
                flagAtlas: 'Flag Atlas',
                spectrum12: '12-Bit Spectrum',
                colorPicker: 'Color Picker Studio',
                imageExtractor: 'Image Extractor',
                gradientStudio: 'Gradient Studio',
                colorMixer: 'Color Mixer',
                paletteGenerator: 'Palette Generator',
                uiThemeStudio: 'UI Theme Studio',
                paletteLibrary: 'Palette Library',
                contrastChecker: 'Contrast Checker',
                colorConverter: 'Color Converter',
                craftLine: 'Crafted for designers & print studios',
                backToTopTitle: 'Back to top',
                backToTopAria: 'Scroll back to top'
            },
            search: {
                title: 'Find a color',
                closeAria: 'Close color search',
                placeholder: 'Name, HEX, or code',
                aria: 'Search colors by name, HEX, PT, RAL, or Tailwind code',
                previewTitle: 'Preview color',
                hint: 'Try a color name, HEX, RGB, 12B code, PT, RAL, or Tailwind.',
                resultsAria: 'Color search results',
                keySelect: 'Select',
                keyOpen: 'Open color page',
                keyClose: 'Close',
                resultCountOne: '1 result',
                resultCountMany: '{count} results',
                noResults: 'No matching colors found.',
                noResultsHint: 'Try a color name, HEX (#22C55E), RGB (34, 197, 94), PT (186 C), RAL (3020), or Tailwind (indigo-500).',
                pageLabel: 'Page {paper} {page}',
                pinnedLabel: 'Pinned · {bits}-bit'
            },
            inspector: {
                closeAria: 'Close color details dialog',
                screenTag: 'Screen Color (RGB)',
                printTag: 'Simulated Print (CMYK)',
                printAccuracyLabel: 'Print accuracy:',
                defaultPrintHint: 'Printed color closely matches the screen',
                deltaELabel: 'Perceptual difference ΔE (CIELAB):',
                gamutOk: 'Accurate print ✓',
                gamutWarn: 'Slight shift',
                gamutOut: 'Out of CMYK gamut',
                contrastTitle: 'Text readability check on this background',
                harmonyTitle: 'Harmonious color suggestions',
                harmonyHint: 'Click a color to inspect · Click + to pin immediately',
                commonSpecsTitle: 'Common color codes (click Copy to copy)',
                proSpecsSummary: 'Advanced technical specs (RGB, CIELAB, Index)',
                pinToCollection: '+ Pin to collection',
                pinnedInCollection: '✓ Pinned in collection'
            },
            compare: {
                aria: 'Full-screen side-by-side color comparison',
                title: 'Side-by-Side Comparison — Screen (Top) & CMYK Print (Bottom)',
                subtitle: 'Quickly assess harmony across colors and how they shift when printed',
                closeBtn: 'Close (ESC)'
            },
            guide: {
                title: 'Quick Start Guide',
                subtitle: '3 simple steps to pick colors that look great on screen and in print',
                closeAria: 'Close quick guide',
                step1Title: 'Search or pick a color you like',
                step1Body: 'Use the visual <strong>Color Picker</strong>, type a color name (such as <em>emerald, coral, gold</em>), or paste a <code>#HEX</code> code into the search bar.',
                step2Title: 'Compare Screen & Print swatches',
                step2Body: 'Each color chip pairs two views side by side: your display color (RGB) and its simulated 4-color CMYK print output on <strong>Uncoated (U)</strong> or <strong>Coated (C)</strong> paper.',
                step3Title: 'Pin, harmonize, and export',
                step3Body: 'Click any swatch to check white/black text readability and explore harmonies. Click <strong>Pin</strong> to save up to 12 colors (saved in your browser) and export as <code>.ASE</code>, <code>.CSS</code>, <code>.JSON</code>, or <code>.CSV</code>.',
                shortcutsLabel: 'Keyboard shortcuts:',
                shortcutPages: 'Flip pages',
                shortcutSearch: 'Quick search',
                shortcutClose: 'Close dialog',
                doneBtn: 'Got it, let’s start'
            },
            tray: {
                aria: 'Pinned color collection',
                toggleTitle: 'Collapse or expand pinned tray',
                title: 'Collection',
                compareBtn: 'Compare side by side',
                exportAria: 'Export palette files',
                exportAseTitle: 'Download swatch file for Adobe Photoshop / Illustrator (.ase)',
                exportCssTitle: 'Download CSS custom properties (.css)',
                exportJsonTitle: 'Download JSON data (.json)',
                exportCsvTitle: 'Download spreadsheet / CSV file (.csv)',
                emptyHint: 'Hover any color swatch and click "+ Pin" to save up to 12 colors here.'
            },
            paint: {
                rooms: {
                    dining: {
                        label: 'Dining Room',
                        desc: 'Dining table · Red pendant',
                        alt: 'Minimalist dining room preview illustrating paint color'
                    },
                    living: {
                        label: 'Living Room',
                        desc: 'Sofa · Brass lamp',
                        alt: 'Minimalist living room preview illustrating paint color'
                    },
                    bedroom: {
                        label: 'Bedroom',
                        desc: 'Wood bed · Bedside lamp',
                        alt: 'Minimalist bedroom preview illustrating paint color'
                    }
                },
                tones: {
                    'Tất cả sắc độ': 'All shades',
                    'Tông đậm & nổi bật': 'Deep & Bold',
                    'Tông phấn & tươi sáng': 'Pastel & Bright',
                    'Tông phấn & dịu nhẹ': 'Pastel & Soft',
                    'Tươi sáng & nổi bật': 'Bright & Vivid',
                    'Trắng & siêu nhạt': 'White & Ultra-Light',
                    'Trung tính sáng–vừa': 'Light–Mid Neutral',
                    'Trung tính trầm–tối': 'Deep–Dark Neutral',
                    'Trung tính & hài hòa': 'Balanced Neutral',
                    'Tông trung & dịu': 'Mid & Soft',
                    'Tông sáng & pastel': 'Light & Pastel',
                    'Trung tính & trắng': 'Neutral & White',
                    'Tông sáng': 'Light tones',
                    'Tông trung': 'Mid tones',
                    'Tông đậm': 'Deep tones',
                    'Tông nhạt': 'Soft tones',
                    'Trắng & kem': 'White & Cream',
                    'Tất cả bộ sưu tập': 'All collections',
                    'Tất cả nền sơn': 'All bases',
                    'Tất cả': 'All'
                }
            },
            toast: {
                copied: 'Copied {label}: {value}',
                copyFailed: 'Could not copy automatically in this browser.',
                pinned: 'Pinned {code} to collection',
                unpinned: 'Unpinned {code}',
                collectionFull: 'Collection limit reached ({max} colors max).',
                paperUncoated: 'Switched to Uncoated paper (U) — softer, natural print look',
                paperCoated: 'Switched to Coated paper (C) — crisp, vibrant print look',
                densityPro: 'Pro mode: showing split RGB / CMYK swatches and technical specs',
                densitySimple: 'Compact mode: showing clean, minimalist color cards',
                bitAuto: 'Auto display mode: {bits}-bit/channel ({total})',
                bitManual: 'Manual display mode: {bits}-bit/channel ({total})',
                displayDetected: 'New display detected: switched to {bits}-bit/channel',
                randomGraphic: 'Fresh pick: PT Graphics — Page {page} / {total}',
                randomStandard: 'Fresh pick: PT Interiors — Page {page} / {total}',
                randomFamily: 'Fresh pick: {family} ({paper} Page {page})',
                randomLinear: 'Jumped to random {bits}-bit color {hex}',
                searchNotFound: 'No matching color found. Try "186", "11-0103", "green", or "#22C55E".',
                switchedFamily: 'Switched to {name} family',
                foundNamed: 'Found {label} ({hex})',
                noFavorites: 'No pinned colors yet — hover any swatch and click "+ Pin".',
                themeLight: 'Switched to Light Mode',
                themeDark: 'Switched to Dark Mode',
                rangeExceeded: 'Value exceeds the {bits}-bit range ({total}).',
                invalidJump: 'Invalid page number or color index.',
                exported: 'Downloaded {count} colors ({filename})',
                clearedPins: 'Cleared all pinned colors'
            }
        }
    };

    let currentLang = DEFAULT_LANG;

    function getByPath(obj, path) {
        if (!obj || !path) return undefined;
        const parts = String(path).split('.');
        let cur = obj;
        for (let i = 0; i < parts.length; i++) {
            if (cur == null || typeof cur !== 'object') return undefined;
            cur = cur[parts[i]];
        }
        return cur;
    }

    function interpolate(template, params) {
        if (!params || typeof template !== 'string') return template;
        return template.replace(/\{(\w+)\}/g, (match, key) => {
            return Object.prototype.hasOwnProperty.call(params, key) && params[key] !== undefined
                ? String(params[key])
                : match;
        });
    }

    function t(key, params, fallback) {
        const activeDict = dictionaries[currentLang] || dictionaries[DEFAULT_LANG];
        let val = getByPath(activeDict, key);
        if (val === undefined && currentLang !== DEFAULT_LANG) {
            val = getByPath(dictionaries[DEFAULT_LANG], key);
        }
        if (val === undefined) {
            val = fallback !== undefined ? fallback : key;
        }
        return typeof val === 'string' ? interpolate(val, params) : val;
    }

    function formatNumber(value, options) {
        const num = Number(value);
        if (!Number.isFinite(num)) return String(value ?? '');
        const locale = t('meta.intlLocale', null, 'en-US');
        try {
            return new Intl.NumberFormat(locale, options).format(num);
        } catch (err) {
            return String(num);
        }
    }

    function translateTone(rawLabel) {
        if (!rawLabel) return '';
        const map = getByPath(dictionaries[currentLang] || dictionaries[DEFAULT_LANG], 'paint.tones');
        if (map && Object.prototype.hasOwnProperty.call(map, rawLabel)) {
            return map[rawLabel];
        }
        return String(rawLabel);
    }

    function applyDom(root) {
        const scope = root || document;
        if (!scope || !scope.querySelectorAll) return;

        scope.querySelectorAll('[data-i18n]').forEach((el) => {
            const key = el.getAttribute('data-i18n');
            if (key) el.textContent = t(key);
        });
        scope.querySelectorAll('[data-i18n-html]').forEach((el) => {
            const key = el.getAttribute('data-i18n-html');
            if (key) el.innerHTML = t(key);
        });
        scope.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (key) el.setAttribute('placeholder', t(key));
        });
        scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
            const key = el.getAttribute('data-i18n-title');
            if (key) el.setAttribute('title', t(key));
        });
        scope.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
            const key = el.getAttribute('data-i18n-aria-label');
            if (key) el.setAttribute('aria-label', t(key));
        });
    }

    function deepMerge(target, source) {
        const out = Object.assign({}, target);
        Object.keys(source || {}).forEach((k) => {
            const sVal = source[k];
            const tVal = out[k];
            if (sVal && typeof sVal === 'object' && !Array.isArray(sVal) &&
                tVal && typeof tVal === 'object' && !Array.isArray(tVal)) {
                out[k] = deepMerge(tVal, sVal);
            } else {
                out[k] = sVal;
            }
        });
        return out;
    }

    function register(langCode, dict) {
        const code = String(langCode || '').trim().toLowerCase();
        if (!code || !dict || typeof dict !== 'object') return;
        if (!dictionaries[code]) {
            dictionaries[code] = {};
        }
        dictionaries[code] = deepMerge(dictionaries[code], dict);
        if (!SUPPORTED_LANGS.includes(code)) {
            SUPPORTED_LANGS.push(code);
        }
    }

    function getLang() {
        return currentLang;
    }

    function getSupportedLangs() {
        return SUPPORTED_LANGS.slice();
    }

    function setLang(langCode, options) {
        const normalized = String(langCode || DEFAULT_LANG).trim().toLowerCase();
        const nextLang = dictionaries[normalized] ? normalized : DEFAULT_LANG;
        const opts = options || {};
        const changed = nextLang !== currentLang;

        currentLang = nextLang;
        if (document.documentElement) {
            document.documentElement.setAttribute('lang', nextLang);
        }

        if (opts.persist !== false && App.State && App.State.data) {
            App.State.data.lang = nextLang;
            if (typeof App.State.save === 'function') {
                App.State.save();
            }
        }

        applyDom(document);

        if ((changed || opts.force) && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
            global.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: { lang: nextLang } }));
        }
        return nextLang;
    }

    // Initialize <html lang="en"> from state/default on load
    if (App.State && App.State.data && App.State.data.lang && dictionaries[App.State.data.lang]) {
        currentLang = App.State.data.lang;
    }
    if (document.documentElement) {
        document.documentElement.setAttribute('lang', currentLang);
    }

    App.I18n = {
        DEFAULT_LANG,
        LANG_EVENT,
        t,
        formatNumber,
        translateTone,
        applyDom,
        register,
        getLang,
        getSupportedLangs,
        setLang
    };
})(window);
