(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const t = (key, params, fallback) => (App.I18n ? App.I18n.t(key, params, fallback) : (fallback || key));

    function buildHeaderHtml() {
        return `
    <header class="top-bar">
        <div class="top-bar-inner">
            <!-- LUMI COLORS Brand -->
            <a id="btnBrandHome" href="index.html" class="brand" aria-label="${t('nav.brandAria')}">
                <img src="assets/brand/lumi-logo-horizontal.svg?v=5" alt="LUMI COLORS" class="brand-lockup logo-for-dark" height="36">
                <img src="assets/brand/lumi-logo-horizontal-dark.svg?v=1" alt="LUMI COLORS" class="brand-lockup logo-for-light" height="36">
            </a>

            <!-- Center Navigation -->
            <nav class="main-nav" role="tablist" aria-label="${t('nav.mainAria')}">
                <button id="btnModeFamily" type="button" class="nav-link" role="tab" aria-selected="false" data-mode="family">
                    ${t('nav.families')}
                </button>
                <button id="btnModeGraphic" type="button" class="nav-link" role="tab" aria-selected="false" data-mode="graphic">
                    ${t('nav.graphics')}
                </button>
                <button id="btnModePaint" type="button" class="nav-link" role="tab" aria-selected="false" data-tool-target="paint">
                    ${t('nav.paint')}
                </button>
                <button id="btnModeLinear" type="button" class="nav-link" role="tab" aria-selected="false" data-mode="linear">
                    ${t('nav.spectrum')}
                </button>

                <!-- 2-column Browse / Create Tools mega-menu -->
                <div id="toolsDropdownWrap" class="tools-dropdown-wrap">
                    <button id="btnToolsMenu" type="button" class="nav-link nav-tools-trigger" aria-expanded="false" aria-haspopup="true" aria-controls="toolsDropdownPanel">
                        <span>${t('nav.tools')}</span>
                        <svg class="nav-chevron" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 6l4 4 4-4"/>
                        </svg>
                    </button>

                    <div id="toolsDropdownPanel" class="tools-mega-menu hidden" role="region" aria-label="${t('nav.toolsRegionAria')}">
                        <div class="tools-sheet-head">
                            <span class="tools-sheet-handle" aria-hidden="true"></span>
                            <div class="tools-sheet-head-row">
                                <span class="tools-sheet-title">${t('nav.tools')}</span>
                                <button id="btnCloseToolsSheet" type="button" class="tools-sheet-close" aria-label="${t('common.close')}">
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M18 6L6 18M6 6l12 12"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div class="tools-mega-cols">
                            <div class="tools-mega-col">
                                <div class="tools-col-heading">${t('nav.browseHeading')}</div>
                                <button type="button" class="mega-item" data-nav-mode="home">${t('nav.homeStudio')}</button>
                                <button type="button" class="mega-item" data-nav-mode="family">${t('nav.colorDirectory')}</button>
                                <button type="button" class="mega-item" data-tool-target="ral">${t('nav.ralChart')}</button>
                                <button type="button" class="mega-item" data-nav-mode="graphic">${t('nav.ptColors')}</button>
                                <button type="button" class="mega-item" data-nav-mode="standard">${t('nav.ptInteriorColors')}</button>
                                <button type="button" class="mega-item" data-tool-target="tailwind">${t('nav.tailwindColors')}</button>
                                <button type="button" class="mega-item" data-tool-target="paint">${t('nav.paint')}</button>
                                <button type="button" class="mega-item" data-tool-target="flags">${t('nav.flagAtlas')}</button>
                                <button type="button" class="mega-item" data-tool-target="palettes">${t('nav.paletteLibrary')}</button>
                                <button id="btnOpenGuide" type="button" class="mega-item">${t('nav.guides')}</button>
                            </div>

                            <div class="tools-mega-col">
                                <div class="tools-col-heading">${t('nav.createHeading')}</div>
                                <button type="button" class="mega-item" data-tool-target="picker">${t('nav.colorPicker')}</button>
                                <button type="button" class="mega-item" data-tool-target="extractor">${t('nav.imageExtractor')}</button>
                                <button type="button" class="mega-item" data-tool-target="converter">${t('nav.colorConverter')}</button>
                                <button type="button" class="mega-item" data-tool-target="mixer">${t('nav.colorMixer')}</button>
                                <button type="button" class="mega-item" data-tool-target="gradient">${t('nav.gradientGenerator')}</button>
                                <button type="button" class="mega-item" data-tool-target="contrast">${t('nav.contrastChecker')}</button>
                                <button type="button" class="mega-item" data-tool-target="palette-gen">${t('nav.paletteGenerator')}</button>
                                <button type="button" class="mega-item" data-tool-target="ui-theme">${t('nav.uiThemeGenerator')}</button>
                                <button type="button" class="mega-item" data-tool-target="all">${t('nav.allTools')}</button>
                            </div>
                        </div>

                        <div class="tools-mega-settings">
                            <div id="bitSelectorWrap" class="mega-setting-chip" title="${t('nav.bitDepthTitle')}">
                                <span class="bit-dot" aria-hidden="true"></span>
                                <select id="bitDepthSelect" class="select-ui mega-select" aria-label="${t('nav.bitDepthAria')}">
                                    <option id="optBitAuto" value="auto">${t('nav.bitOptionAuto', { bits: 8 })}</option>
                                    <option value="6">${t('nav.bitOption6')}</option>
                                    <option value="8">${t('nav.bitOption8')}</option>
                                    <option value="10">${t('nav.bitOption10')}</option>
                                    <option value="12">${t('nav.bitOption12')}</option>
                                </select>
                            </div>

                            <div class="segmented mega-seg" role="group" aria-label="${t('nav.paperGroupAria')}">
                                <button id="btnPaperU" type="button" class="seg-btn active" data-paper="U">${t('common.uncoated')}</button>
                                <button id="btnPaperC" type="button" class="seg-btn" data-paper="C">${t('common.coated')}</button>
                            </div>

                            <div class="segmented mega-seg" role="group" aria-label="${t('nav.densityGroupAria')}">
                                <button id="btnDensitySimple" type="button" class="seg-btn active" data-density="simple">${t('common.compact')}</button>
                                <button id="btnDensityPro" type="button" class="seg-btn" data-density="pro">${t('common.pro')}</button>
                            </div>
                            <span id="brandSubText" class="hidden"></span>
                            <input id="quickColorPicker" type="color" value="#22C55E" class="hidden" aria-hidden="true">
                            <span id="quickPickerSwatch" class="hidden"></span>
                            <small id="quickPickerHex" class="hidden">#22C55E</small>
                            <button id="btnInspectPicked" type="button" class="hidden"></button>
                            <button id="btnBgDark" type="button" class="hidden"></button>
                            <button id="btnBgLight" type="button" class="hidden"></button>
                        </div>

                        <div class="tools-mega-footer">
                            <button id="btnRandomColor" type="button" class="mega-foot-btn">
                                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>
                                </svg>
                                <span>${t('common.randomColor')}</span>
                            </button>

                            <button type="button" class="mega-foot-btn" data-tool-target="converter" data-conv-id="hex-to-ral">
                                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M12 2L2 19h20L12 2z"/>
                                </svg>
                                <span>${t('nav.hexToRal')}</span>
                            </button>

                            <button type="button" class="mega-foot-btn" data-tool-target="converter" data-conv-id="hex-to-oklch">
                                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="9"/>
                                    <circle cx="12" cy="12" r="3"/>
                                </svg>
                                <span>${t('nav.hexToOklch')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <!-- Right Controls: Search + Favorites + Dark/Light Mode -->
            <div class="header-right">
                <form id="quickSearchForm" class="header-search-form" role="search">
                    <div class="header-search-pill">
                        <svg class="header-search-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="7.5"/>
                            <path d="M20 20l-3.8-3.8"/>
                        </svg>
                        <input
                            id="quickSearchInput"
                            type="text"
                            class="header-search-input"
                            placeholder="${t('nav.searchPlaceholder')}"
                            autocomplete="off"
                            aria-label="${t('nav.searchAria')}"
                        >
                        <span class="header-kbd" title="${t('nav.searchShortcutTitle')}">⌘K</span>
                    </div>
                </form>

                <button id="btnHeaderSearchMobile" type="button" class="header-icon-btn header-search-mobile-btn" title="${t('nav.searchAria')}" aria-label="${t('nav.searchAria')}">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="11" cy="11" r="7.5"/>
                        <path d="M20 20l-3.8-3.8"/>
                    </svg>
                </button>

                <button id="btnHeaderFavorites" type="button" class="header-icon-btn" title="${t('nav.favoritesTitle')}" aria-label="${t('nav.favoritesAria')}">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 20.4l-1.35-1.23C5.4 14.42 2 11.34 2 7.5 2 4.42 4.42 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.58 2 22 4.42 22 7.5c0 3.84-3.4 6.92-8.65 11.68L12 20.4z"/>
                    </svg>
                    <span id="headerFavBadge" class="header-fav-badge hidden">0</span>
                </button>

                <button id="btnHeaderBackdrop" type="button" class="header-icon-btn" title="${t('nav.switchToLight')}" aria-label="${t('nav.switchToLight')}">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="4"/>
                        <path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
                    </svg>
                </button>
            </div>
        </div>
    </header>`;
    }

    function buildChromeHtml() {
        return `
    <!-- Color Detail Modal (Inspector) -->
    <div id="inspectorModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modalTitleText">
        <div class="modal-card modal-inspector">
            <div class="modal-split-preview">
                <button id="btnCloseInspector" type="button" class="modal-close-btn" aria-label="${t('inspector.closeAria')}">✕</button>
                <div id="modalSolidHalf" class="split-half">
                    <span class="split-tag">${t('inspector.screenTag')}</span>
                    <div class="split-bottom-meta">
                        <span id="modalTitleText" class="split-tag mono-tag">12B-7730 U</span>
                        <span id="modalSolidHexTag" class="split-tag mono-tag">#22C55E</span>
                        <span id="modalSolidRgbTag" class="split-tag mono-tag">RGB 34, 197, 94</span>
                    </div>
                </div>
                <div id="modalCmykHalf" class="split-half">
                    <span class="split-tag">${t('inspector.printTag')}</span>
                    <div class="split-bottom-meta">
                        <span id="modalCmykCode" class="split-tag mono-tag">12B-7730 UP</span>
                        <span id="modalCmykHexTag" class="split-tag mono-tag">C65 M0 Y70 K0</span>
                    </div>
                </div>
            </div>

            <div class="modal-body">
                <div class="delta-banner">
                    <div>
                        <div class="delta-title">
                            <strong>${t('inspector.printAccuracyLabel')}</strong>
                            <span id="modalPrintHint" class="delta-desc">${t('inspector.defaultPrintHint')}</span>
                        </div>
                        <div class="delta-sub">${t('inspector.deltaELabel')} <strong id="modalDeltaE" class="mono-inline">0.00</strong></div>
                    </div>
                    <div id="modalGamutBadge" class="gamut-badge gamut-ok">${t('inspector.gamutOk')}</div>
                </div>

                <div id="modalNearestRef" class="nearest-ref-grid"></div>

                <div class="modal-section">
                    <h2 class="modal-section-title">${t('inspector.contrastTitle')}</h2>
                    <div id="modalContrastGrid" class="contrast-grid"></div>
                </div>

                <div class="modal-section">
                    <div class="modal-section-head">
                        <h2 class="modal-section-title">${t('inspector.harmonyTitle')}</h2>
                        <span class="helper-note">${t('inspector.harmonyHint')}</span>
                    </div>
                    <div id="modalHarmonyGrid" class="harmony-grid"></div>
                </div>

                <div class="modal-section">
                    <h2 class="modal-section-title">${t('inspector.commonSpecsTitle')}</h2>
                    <div id="modalSpecCommon" class="spec-grid"></div>
                </div>

                <details class="pro-specs-details">
                    <summary id="inspectorProSummary" class="pro-specs-summary">${t('inspector.proSpecsSummary')}</summary>
                    <div id="modalSpecPro" class="spec-grid pro-specs-grid"></div>
                </details>

                <div class="modal-footer-actions">
                    <button id="modalPinBtn" type="button" class="btn btn-primary">${t('inspector.pinToCollection')}</button>
                    <button id="btnCloseInspectorBottom" type="button" class="btn">${t('common.close')}</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Full-screen Side-by-Side Comparison Modal -->
    <div id="compareModal" class="compare-fullscreen" role="dialog" aria-modal="true" aria-label="${t('compare.aria')}">
        <div class="compare-topbar">
            <div>
                <strong class="compare-title">${t('compare.title')}</strong>
                <p class="compare-subtitle">${t('compare.subtitle')}</p>
            </div>
            <button id="btnCloseCompare" type="button" class="btn btn-primary">${t('compare.closeBtn')}</button>
        </div>
        <div id="compareBars" class="compare-bars"></div>
    </div>

    <!-- Quick Guide Modal -->
    <div id="guideModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="guideModalTitle">
        <div class="modal-card modal-guide">
            <div class="guide-header">
                <div>
                    <h2 id="guideModalTitle" class="guide-title">${t('guide.title')}</h2>
                    <p class="guide-sub">${t('guide.subtitle')}</p>
                </div>
                <button id="btnCloseGuide" type="button" class="modal-close-btn guide-close" aria-label="${t('guide.closeAria')}">✕</button>
            </div>

            <div class="modal-body">
                <div class="guide-steps">
                    <div class="guide-step">
                        <span class="guide-num">1</span>
                        <div>
                            <h3>${t('guide.step1Title')}</h3>
                            <p>${t('guide.step1Body')}</p>
                        </div>
                    </div>
                    <div class="guide-step">
                        <span class="guide-num">2</span>
                        <div>
                            <h3>${t('guide.step2Title')}</h3>
                            <p>${t('guide.step2Body')}</p>
                        </div>
                    </div>
                    <div class="guide-step">
                        <span class="guide-num">3</span>
                        <div>
                            <h3>${t('guide.step3Title')}</h3>
                            <p>${t('guide.step3Body')}</p>
                        </div>
                    </div>
                </div>

                <div class="guide-shortcuts">
                    <strong>${t('guide.shortcutsLabel')}</strong>
                    <span><kbd>←</kbd> <kbd>→</kbd> ${t('guide.shortcutPages')}</span>
                    <span><kbd>Ctrl+K</kbd> / <kbd>/</kbd> ${t('guide.shortcutSearch')}</span>
                    <span><kbd>ESC</kbd> ${t('guide.shortcutClose')}</span>
                </div>

                <div class="modal-footer-actions">
                    <button id="btnCloseGuideBottom" type="button" class="btn btn-primary">${t('guide.doneBtn')}</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Bottom Pinned Collection Tray -->
    <footer id="pinnedTray" class="pinned-tray" aria-label="${t('tray.aria')}">
        <div class="container pinned-tray-inner">
            <div class="pinned-tray-head">
                <button id="btnToggleTray" type="button" class="tray-toggle-btn" aria-expanded="true" title="${t('tray.toggleTitle')}">
                    <span class="tray-title">${t('tray.title')} (<span id="pinCount">0</span>/12)</span>
                    <span id="trayChevron" class="tray-chevron" aria-hidden="true">▾</span>
                </button>
            </div>

            <div id="pinnedList" class="pinned-list"></div>

            <div class="pinned-actions">
                <button id="btnOpenCompare" type="button" class="btn btn-primary">${t('tray.compareBtn')}</button>
                <div class="export-group" role="group" aria-label="${t('tray.exportAria')}">
                    <button type="button" class="btn btn-export" data-format="ase" title="${t('tray.exportAseTitle')}">.ASE</button>
                    <button type="button" class="btn btn-export" data-format="css" title="${t('tray.exportCssTitle')}">.CSS</button>
                    <button type="button" class="btn btn-export" data-format="json" title="${t('tray.exportJsonTitle')}">.JSON</button>
                    <button type="button" class="btn btn-export" data-format="csv" title="${t('tray.exportCsvTitle')}">.CSV</button>
                </div>
                <button id="btnClearPins" type="button" class="btn btn-danger hidden">${t('common.clearAll')}</button>
            </div>
        </div>
    </footer>

    <!-- Find a color Modal -->
    <div id="findColorModal" class="modal-overlay find-color-overlay" role="dialog" aria-modal="true" aria-labelledby="findColorTitle" aria-hidden="true">
        <div class="modal-card find-color-card">
            <div class="find-color-header">
                <h2 id="findColorTitle" class="find-color-title">${t('search.title')}</h2>
                <button id="btnCloseFindColor" type="button" class="find-color-close" aria-label="${t('search.closeAria')}">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                </button>
            </div>

            <div class="find-color-input-wrap">
                <svg class="find-color-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7.5"/>
                    <path d="M20 20l-3.8-3.8"/>
                </svg>
                <input
                    id="findColorInput"
                    type="text"
                    class="find-color-input"
                    placeholder="${t('search.placeholder')}"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    aria-label="${t('search.aria')}"
                    aria-controls="findColorResults"
                    aria-autocomplete="list"
                >
                <span id="findColorPreview" class="find-color-preview" title="${t('search.previewTitle')}" style="background:#FFE675;"></span>
            </div>

            <p class="find-color-hint">${t('search.hint')}</p>

            <div id="findColorResults" class="find-color-results" role="listbox" aria-label="${t('search.resultsAria')}"></div>

            <div class="find-color-footer" aria-hidden="true">
                <div class="find-color-footer-keys">
                    <span><kbd>↑</kbd><kbd>↓</kbd> ${t('search.keySelect')}</span>
                    <span><kbd>↵</kbd> ${t('search.keyOpen')}</span>
                    <span><kbd>ESC</kbd> ${t('search.keyClose')}</span>
                </div>
                <span id="findColorCount"></span>
            </div>
        </div>
    </div>

    <!-- Toast Container -->
    <div id="toastWrap" class="toast-wrap" aria-live="polite" aria-atomic="true"></div>`;
    }

    // =========================================================================
    // COLOR SEARCH MODULE (FIND A COLOR — NAME, HEX, RGB, PT, RAL, TAILWIND)
    // =========================================================================
    const EDITION_COLORS = [
        { name: 'Custard', hex: '#FFE675', subtitle: 'Edition', aliases: ['custard', 'butter yellow', 'yellow', 'cream yellow'] },
        { name: 'Lagoon',  hex: '#08BFA9', subtitle: 'Edition', aliases: ['lagoon', 'teal', 'aqua', 'turquoise'] },
        { name: 'Beacon',  hex: '#DC2328', subtitle: 'Edition', aliases: ['beacon', 'red', 'crimson', 'scarlet'] },
        { name: 'Ember',   hex: '#FF4821', subtitle: 'Edition', aliases: ['ember', 'orange red', 'vermilion', 'flame'] },
        { name: 'Plum',    hex: '#FB88EB', subtitle: 'Edition', aliases: ['plum', 'pink', 'orchid', 'magenta pink'] }
    ];

    const POPULAR_NAMED_COLORS = [
        ['Crimson', '#DC143C', ['crimson', 'deep red']],
        ['Scarlet', '#FF2400', ['scarlet', 'bright red']],
        ['Coral', '#FF7F50', ['coral', 'salmon coral']],
        ['Salmon', '#FA8072', ['salmon']],
        ['Tomato', '#FF6347', ['tomato']],
        ['Vermilion', '#E34234', ['vermilion']],
        ['Terracotta', '#E2725B', ['terracotta', 'clay']],
        ['Amber', '#FFBF00', ['amber']],
        ['Gold', '#FFD700', ['gold', 'golden']],
        ['Saffron', '#F4C430', ['saffron']],
        ['Honey', '#EB9605', ['honey']],
        ['Lemon', '#FFF44F', ['lemon', 'lemon yellow']],
        ['Butter', '#FDE68A', ['butter', 'soft yellow']],
        ['Champagne', '#F7E7CE', ['champagne']],
        ['Cream', '#FFFDD0', ['cream']],
        ['Ivory', '#FFFFF0', ['ivory']],
        ['Beige', '#F5F5DC', ['beige']],
        ['Sand', '#C2B280', ['sand']],
        ['Chartreuse', '#7FFF00', ['chartreuse']],
        ['Lime', '#84CC16', ['lime', 'lime green']],
        ['Matcha', '#86A75F', ['matcha', 'green tea']],
        ['Sage', '#9CAF88', ['sage', 'sage green']],
        ['Olive', '#808000', ['olive', 'olive green']],
        ['Moss', '#607C3C', ['moss', 'moss green']],
        ['Emerald', '#50C878', ['emerald', 'emerald green']],
        ['Mint', '#98FF98', ['mint', 'mint green']],
        ['Jade', '#00A86B', ['jade', 'jade green']],
        ['Forest', '#228B22', ['forest', 'forest green']],
        ['Pine', '#01796F', ['pine', 'pine green']],
        ['Teal', '#008080', ['teal']],
        ['Turquoise', '#40E0D0', ['turquoise']],
        ['Cyan', '#00FFFF', ['cyan']],
        ['Aqua', '#00E5FF', ['aqua']],
        ['Cerulean', '#007BA7', ['cerulean']],
        ['Sky', '#87CEEB', ['sky', 'sky blue']],
        ['Azure', '#007FFF', ['azure']],
        ['Cobalt', '#0047AB', ['cobalt']],
        ['Sapphire', '#0F52BA', ['sapphire']],
        ['Royal Blue', '#4169E1', ['royal blue']],
        ['Navy', '#000080', ['navy', 'navy blue']],
        ['Midnight', '#191970', ['midnight', 'midnight blue']],
        ['Indigo', '#4B0082', ['indigo']],
        ['Periwinkle', '#CCCCFF', ['periwinkle']],
        ['Lavender', '#E6E6FA', ['lavender']],
        ['Lilac', '#C8A2C8', ['lilac']],
        ['Amethyst', '#9966CC', ['amethyst']],
        ['Violet', '#8F00FF', ['violet']],
        ['Purple', '#800080', ['purple']],
        ['Orchid', '#DA70D6', ['orchid']],
        ['Magenta', '#FF00FF', ['magenta']],
        ['Fuchsia', '#FF00AA', ['fuchsia']],
        ['Blush', '#DE5D83', ['blush']],
        ['Rose', '#FF007F', ['rose']],
        ['Pink', '#FFC0CB', ['pink']],
        ['Peach', '#FFCBA4', ['peach']],
        ['Apricot', '#FBCEB1', ['apricot']],
        ['Maroon', '#800000', ['maroon']],
        ['Burgundy', '#800020', ['burgundy', 'wine']],
        ['Coffee', '#6F4E37', ['coffee', 'brown']],
        ['Chocolate', '#7B3F00', ['chocolate']],
        ['Walnut', '#5C4033', ['walnut']],
        ['Caramel', '#C68642', ['caramel']],
        ['Bronze', '#CD7F32', ['bronze']],
        ['Copper', '#B87333', ['copper']],
        ['Rust', '#B7410E', ['rust']],
        ['Slate', '#708090', ['slate']],
        ['Silver', '#C0C0C0', ['silver']],
        ['Pewter', '#96A8A1', ['pewter']],
        ['Ash', '#B2BEB5', ['ash', 'ash gray']],
        ['Graphite', '#383838', ['graphite']],
        ['Charcoal', '#36454F', ['charcoal']],
        ['Obsidian', '#0B0B0F', ['obsidian']],
        ['White', '#FFFFFF', ['white']],
        ['Black', '#000000', ['black']]
    ];

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeSearch(str) {
        if (App.ColorMath && App.ColorMath.normalizeText) {
            return App.ColorMath.normalizeText(str);
        }
        return String(str || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/\s+/g, ' ');
    }

    function hexToRgbQuick(hex) {
        if (App.ColorMath && App.ColorMath.hexToRgb8) {
            return App.ColorMath.hexToRgb8(hex);
        }
        const clean = String(hex || '').trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
            const r = parseInt(clean[0] + clean[0], 16);
            const g = parseInt(clean[1] + clean[1], 16);
            const b = parseInt(clean[2] + clean[2], 16);
            return { r, g, b };
        }
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
            return {
                r: parseInt(clean.slice(0, 2), 16),
                g: parseInt(clean.slice(2, 4), 16),
                b: parseInt(clean.slice(4, 6), 16)
            };
        }
        return null;
    }

    function rgbToHexQuick(r, g, b) {
        const cl = (v) => Math.min(255, Math.max(0, Math.round(v)));
        return '#' +
            cl(r).toString(16).padStart(2, '0').toUpperCase() +
            cl(g).toString(16).padStart(2, '0').toUpperCase() +
            cl(b).toString(16).padStart(2, '0').toUpperCase();
    }

    function parseDirectColorQuery(raw) {
        const trimmed = String(raw || '').trim();
        if (!trimmed) return null;

        // #RGB or #RRGGBB or bare 6-char hex
        const hexMatch = trimmed.match(/^#?([0-9a-fA-F]{6})$/) || trimmed.match(/^#([0-9a-fA-F]{3})$/);
        if (hexMatch) {
            const rgb = hexToRgbQuick(hexMatch[1]);
            if (rgb) {
                return { hex: rgbToHexQuick(rgb.r, rgb.g, rgb.b), rgb, label: 'HEX' };
            }
        }
        // Bare 3-char hex without '#' only when it contains hex letters (a-f) so PT codes like "186" stay code searches
        if (/^[0-9a-fA-F]{3}$/.test(trimmed) && /[a-fA-F]/.test(trimmed) && /\d/.test(trimmed)) {
            const rgb = hexToRgbQuick(trimmed);
            if (rgb) {
                return { hex: rgbToHexQuick(rgb.r, rgb.g, rgb.b), rgb, label: 'HEX' };
            }
        }

        // rgb(r, g, b) or "r, g, b"
        const rgbMatch = trimmed.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i)
            || trimmed.match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);
        if (rgbMatch) {
            const r = Math.min(255, parseInt(rgbMatch[1], 10));
            const g = Math.min(255, parseInt(rgbMatch[2], 10));
            const b = Math.min(255, parseInt(rgbMatch[3], 10));
            return { hex: rgbToHexQuick(r, g, b), rgb: { r, g, b }, label: `RGB ${r}, ${g}, ${b}` };
        }
        return null;
    }

    function toOklabQuick(rgb) {
        if (!rgb || !App.ColorMath || !App.ColorMath.srgbToOklch) return null;
        const ok = App.ColorMath.srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const rad = (ok.H * Math.PI) / 180;
        return { L: ok.L, a: ok.C * Math.cos(rad), b: ok.C * Math.sin(rad) };
    }

    function getFamilyFromRgb(rgb) {
        if (!rgb || !App.ColorMath || !App.ColorMath.rgb12ToHsl || !App.ColorMath.findClosestFamilyId) {
            return '';
        }
        const r12 = Math.round((rgb.r * 4095) / 255);
        const g12 = Math.round((rgb.g * 4095) / 255);
        const b12 = Math.round((rgb.b * 4095) / 255);
        const { h, s } = App.ColorMath.rgb12ToHsl(r12, g12, b12);
        return App.ColorMath.findClosestFamilyId(h, s) || '';
    }

    function buildColorPageUrl(hex, name, famId, extra) {
        const cleanHex = String(hex || '#FFE675').replace(/^#/, '').toUpperCase();
        const qs = new URLSearchParams({ hex: cleanHex });
        if (name) qs.set('name', name);
        if (famId) qs.set('fam', famId);
        if (extra && extra.r12 !== undefined && extra.g12 !== undefined && extra.b12 !== undefined) {
            qs.set('r12', String(extra.r12));
            qs.set('g12', String(extra.g12));
            qs.set('b12', String(extra.b12));
        }
        qs.set('bits', String((extra && extra.bits) ? extra.bits : 8));
        return `color.html?${qs.toString()}`;
    }

    /**
     * Parse LUMI COLORS bit-depth catalog codes:
     * Examples: "12B-29057 U", "12B-29057", "8B-01234 C", "6B-4520", "10B-17190357152 UP"
     */
    function parseBitCatalogCode(raw) {
        const trimmed = String(raw || '').trim();
        if (!trimmed) return null;
        const m = trimmed.match(/^(6|8|10|12)\s*B[\s\-_]*(\d{1,12})(?:\s*(UP|CP|U|C))?$/i);
        if (!m) return null;
        const bits = parseInt(m[1], 10);
        const numStr = m[2];
        const suffixRaw = (m[3] || '').toUpperCase();
        const paper = suffixRaw.startsWith('C') ? 'C' : (suffixRaw.startsWith('U') ? 'U' : null);
        return { bits, numStr, numBig: BigInt(numStr), numInt: Number(numStr), paper, suffixRaw };
    }

    function resolveBitCatalogResults(parsed) {
        if (!parsed || !App.ColorMath) return [];
        const {
            getBitProfile,
            quantizeChannel12,
            rgbBitToBigInt,
            bigIntToRgbBit,
            computeBridgeColor,
            formatBigInt
        } = App.ColorMath;

        const bits = parsed.bits;
        const profile = getBitProfile(bits);
        const maxIdx = profile.totalColors - 1n;
        const defaultPaper = (App.State && App.State.data && App.State.data.paper) || 'U';
        const paper = parsed.paper || defaultPaper;
        const stateData = (App.State && App.State.data) || {};
        const out = [];
        const seen = new Set();

        const pushBitMatch = (r12, g12, b12, codeBase, subtitle, bitIdx) => {
            const c = computeBridgeColor(r12, g12, b12, codeBase, paper, bits);
            const displayName = `${codeBase} ${paper}`;
            const key = `${displayName}|${c.hex8}`;
            if (seen.has(key)) return;
            seen.add(key);
            const famId = getFamilyFromRgb({ r: c.r8, g: c.g8, b: c.b8 });
            out.push({
                name: displayName,
                subtitle,
                hex: c.hex8,
                href: buildColorPageUrl(c.hex8, displayName, famId, {
                    r12: c.r12,
                    g12: c.g12,
                    b12: c.b12,
                    bits
                }),
                bitIndex: bitIdx
            });
        };

        // 1. Prioritize exact pinned matches from the user's collection
        const targetCodePlain = `${bits}B-${parsed.numStr}`;
        const targetCodePad5 = `${bits}B-${parsed.numStr.padStart(5, '0')}`;
        if (Array.isArray(stateData.pinnedColors)) {
            stateData.pinnedColors.forEach((p) => {
                if (!p || !p.codeBase) return;
                const cb = String(p.codeBase).toUpperCase();
                if (cb === targetCodePlain || cb === targetCodePad5) {
                    pushBitMatch(p.r12, p.g12, p.b12, p.codeBase, t('search.pinnedLabel', { bits }));
                }
            });
        }

        // 2. Direct raw bitIndex lookup (when >= 99999)
        if (parsed.numBig >= 99999n && parsed.numBig <= maxIdx) {
            const { rB, gB, bB } = bigIntToRgbBit(parsed.numBig, bits);
            const r12 = Math.round((rB * 4095) / profile.maxVal);
            const g12 = Math.round((gB * 4095) / profile.maxVal);
            const b12 = Math.round((bB * 4095) / profile.maxVal);
            const shortCode = `${bits}B-${(parsed.numBig % 99999n).toString().padStart(5, '0')}`;
            pushBitMatch(
                r12, g12, b12, shortCode,
                `${bits}-bit Index #${formatBigInt(parsed.numBig)}`,
                parsed.numBig
            );
            return out;
        }

        const buildLinearMatch = () => {
            const MOD = 99999n;
            const linR = typeof stateData.linR === 'number' ? stateData.linR : 1024;
            const linG = typeof stateData.linG === 'number' ? stateData.linG : 2560;
            const linB = typeof stateData.linB === 'number' ? stateData.linB : 1536;
            const qR = quantizeChannel12(linR, bits);
            const qG = quantizeChannel12(linG, bits);
            const qB = quantizeChannel12(linB, bits);
            const anchorIdx = rgbBitToBigInt(qR.valB, qG.valB, qB.valB, bits);
            const targetMod = parsed.numBig % MOD;
            const anchorMod = anchorIdx % MOD;
            let delta = targetMod - anchorMod;
            if (delta > MOD / 2n) delta -= MOD;
            if (delta < -(MOD / 2n)) delta += MOD;
            let candidate = anchorIdx + delta;
            if (candidate < 0n) candidate += MOD;
            if (candidate > maxIdx) candidate -= MOD;

            const { rB, gB, bB } = bigIntToRgbBit(candidate, bits);
            const r12 = Math.round((rB * 4095) / profile.maxVal);
            const g12 = Math.round((gB * 4095) / profile.maxVal);
            const b12 = Math.round((bB * 4095) / profile.maxVal);
            const codeBase = `${bits}B-${targetMod.toString().padStart(5, '0')}`;
            pushBitMatch(
                r12, g12, b12, codeBase,
                `${bits}-bit Catalog · #${formatBigInt(candidate)}`,
                candidate
            );
        };

        const buildFamilyMatches = () => {
            if (!App.Constants || !Array.isArray(App.Constants.COLOR_FAMILIES) || !App.ColorMath.hslToRgb12) return;
            if (parsed.numInt < 1000 || parsed.numInt > 9505) return;
            const famSat = typeof stateData.familySat === 'number' ? stateData.familySat : 72;
            const famOff = typeof stateData.familyOffset === 'number' ? stateData.familyOffset : 0;
            const lightnessSteps = [0.78, 0.67, 0.56, 0.46, 0.37, 0.29, 0.22];
            const ROWS = (App.Constants && App.Constants.ROWS_PER_STRIP) || 7;

            // Check active family first, then scan default pages of remaining families
            const families = App.Constants.COLOR_FAMILIES.slice();
            if (stateData.familyId) {
                families.sort((a, b) => (a.id === stateData.familyId ? -1 : (b.id === stateData.familyId ? 1 : 0)));
            }

            for (let fIdx = 0; fIdx < families.length && out.length < 8; fIdx++) {
                const fam = families[fIdx];
                const startP = fam.id === stateData.familyId && stateData.familyPage ? stateData.familyPage : fam.defaultPage;
                for (let pOff = 0; pOff < 16 && out.length < 8; pOff++) {
                    const pageNum = startP + pOff;
                    const baseNum = 1000 + ((pageNum * 47) % 8500);
                    const rowIdx = parsed.numInt - baseNum;
                    if (rowIdx >= 0 && rowIdx < ROWS) {
                        const relPage = pageNum - fam.defaultPage;
                        let hue, sat;
                        if (fam.isNeutral) {
                            hue = (((pageNum * 27) % 360) + 360) % 360;
                            sat = Math.min(0.18, Math.max(0, (pageNum % 6) * 0.03 * (famSat / 72)));
                        } else {
                            const hueProgress = (((relPage * 0.18) % 1) + 1) % 1;
                            hue = (fam.hStart + hueProgress * fam.hSpan + famOff * 0.6) % 360;
                            const satWave = [0.92, 1.0, 0.84, 0.68][((pageNum % 4) + 4) % 4];
                            sat = Math.min(0.98, Math.max(0.12, (famSat / 100) * satWave));
                        }
                        const lShift = ((pageNum % 4) + 4) % 4 === 3 ? 0.07 : 0;
                        const l = Math.min(0.93, Math.max(0.12, lightnessSteps[rowIdx] + lShift));
                        const { r12, g12, b12 } = App.ColorMath.hslToRgb12(hue, sat, l);
                        pushBitMatch(
                            r12, g12, b12,
                            `${bits}B-${parsed.numInt}`,
                            `${bits}-bit · ${fam.name} (${t('search.pageLabel', { paper, page: pageNum })})`
                        );
                    }
                }
            }
        };

        // 5-digit codes (e.g., 12B-29057 U) are always Linear; 4-digit codes without leading zero can match Family or Linear
        if (parsed.numStr.length === 5 || parsed.numStr.startsWith('0')) {
            buildLinearMatch();
        } else {
            buildFamilyMatches();
            buildLinearMatch();
        }

        return out;
    }

    const ColorSearch = (() => {
        let indexCache = null;
        let currentResults = [];
        let activeIdx = 0;
        let lastFocusedEl = null;
        let eventsBound = false;

        function buildIndex() {
            if (indexCache) return indexCache;
            const list = [];

            const pushEntry = (entry) => {
                const rgb = entry.rgb || hexToRgbQuick(entry.hex);
                if (!rgb) return;
                const hex = rgbToHexQuick(rgb.r, rgb.g, rgb.b);
                const hexBare = hex.slice(1).toLowerCase();
                const nameNorm = normalizeSearch(entry.name);
                const subNorm = normalizeSearch(entry.subtitle);
                const codeNorm = normalizeSearch(entry.code || '');
                const codeCompact = codeNorm.replace(/[\s\-\.·_]/g, '');
                const aliasNorms = (entry.aliases || []).map(normalizeSearch).filter(Boolean);
                const words = (nameNorm + ' ' + subNorm + ' ' + codeNorm + ' ' + aliasNorms.join(' '))
                    .split(/[\s\-\.·_\/]+/)
                    .filter(Boolean);
                list.push({
                    name: entry.name,
                    subtitle: entry.subtitle,
                    hex,
                    hexBare,
                    href: entry.href,
                    code: entry.code || '',
                    codeCompact,
                    nameNorm,
                    subNorm,
                    codeNorm,
                    aliasNorms,
                    words,
                    priority: entry.priority || 0,
                    isFeatured: Boolean(entry.isFeatured),
                    isCodeSystem: Boolean(entry.isCodeSystem),
                    oklab: toOklabQuick(rgb)
                });
            };

            // 1. Featured Edition colors (shown by default)
            EDITION_COLORS.forEach((c) => {
                const rgb = hexToRgbQuick(c.hex);
                const famId = getFamilyFromRgb(rgb);
                pushEntry({
                    name: c.name,
                    subtitle: c.subtitle,
                    hex: c.hex,
                    rgb,
                    aliases: c.aliases,
                    href: buildColorPageUrl(c.hex, c.name, famId),
                    priority: 45,
                    isFeatured: true
                });
            });

            // 2. Color of the Year (2000–2026)
            if (App.RalTailwind && Array.isArray(App.RalTailwind.PT_COLORS_OF_YEAR)) {
                App.RalTailwind.PT_COLORS_OF_YEAR.forEach((y) => {
                    const rgb = { r: y.r8, g: y.g8, b: y.b8 };
                    const famId = getFamilyFromRgb(rgb);
                    pushEntry({
                        name: y.name,
                        subtitle: `Color of the Year ${y.year} · ${y.code}`,
                        hex: y.hex,
                        rgb,
                        code: y.rawCode || y.code,
                        aliases: ['coty', 'pantone', 'color of the year', y.year, y.code, y.rawCode],
                        href: buildColorPageUrl(y.hex, y.name, famId),
                        priority: 34
                    });
                });
            }

            // 3. Popular Named Colors (English + Vietnamese)
            POPULAR_NAMED_COLORS.forEach(([name, hex, aliases]) => {
                const rgb = hexToRgbQuick(hex);
                const famId = getFamilyFromRgb(rgb);
                pushEntry({
                    name,
                    subtitle: 'Named color',
                    hex,
                    rgb,
                    aliases,
                    href: buildColorPageUrl(hex, name, famId),
                    priority: 26
                });
            });

            // 4. Vietnamese presets from Constants.NAMED_COLORS
            if (App.Constants && Array.isArray(App.Constants.NAMED_COLORS)) {
                App.Constants.NAMED_COLORS.forEach((p) => {
                    const rgb = hexToRgbQuick(p.hex);
                    const famId = getFamilyFromRgb(rgb);
                    pushEntry({
                        name: p.label,
                        subtitle: 'Color preset',
                        hex: p.hex,
                        rgb,
                        aliases: p.keywords || [],
                        href: buildColorPageUrl(p.hex, p.label, famId),
                        priority: 24
                    });
                });
            }

            // 5. Tailwind CSS (242 colors)
            if (App.RalTailwind && Array.isArray(App.RalTailwind.TAILWIND_FLAT)) {
                App.RalTailwind.TAILWIND_FLAT.forEach((tw) => {
                    const label = `${tw.family.charAt(0).toUpperCase() + tw.family.slice(1)} ${tw.shade}`;
                    const rgb = { r: tw.r8, g: tw.g8, b: tw.b8 };
                    const famId = getFamilyFromRgb(rgb);
                    pushEntry({
                        name: label,
                        subtitle: `Tailwind · ${tw.token}`,
                        hex: tw.hex,
                        rgb,
                        code: tw.token,
                        aliases: ['tailwind', 'tw', tw.token, tw.family],
                        href: App.Routes && App.Routes.getUrlForTailwindColor
                            ? App.Routes.getUrlForTailwindColor(tw.token)
                            : `standards.html?tab=tailwind&token=${encodeURIComponent(tw.token)}`,
                        priority: 18
                    });
                });
            }

            // 6. RAL Classic (216 colors)
            if (App.RalTailwind && Array.isArray(App.RalTailwind.RAL_ITEMS)) {
                App.RalTailwind.RAL_ITEMS.forEach((r) => {
                    pushEntry({
                        name: r.name,
                        subtitle: r.code,
                        hex: r.hex,
                        rgb: { r: r.r8, g: r.g8, b: r.b8 },
                        code: r.code,
                        aliases: ['ral', r.num, r.de || ''],
                        href: `standards.html?tab=ral&num=${encodeURIComponent(r.num)}`,
                        priority: 20,
                        isCodeSystem: true
                    });
                });
            }

            // 7. PT Graphic (1,762 colors)
            if (App.GraphicPalette && Array.isArray(App.GraphicPalette.items)) {
                App.GraphicPalette.items.forEach((g) => {
                    pushEntry({
                        name: g.code,
                        subtitle: `PT Graphic${g.toneEn ? ` · ${g.toneEn}` : ''}`,
                        hex: g.hex,
                        rgb: { r: g.r8, g: g.g8, b: g.b8 },
                        code: g.suffix,
                        aliases: ['pt', 'graphic', g.toneEn || ''],
                        href: `pt-colors.html?code=${encodeURIComponent(g.code)}&source=graphic`,
                        priority: 8,
                        isCodeSystem: true
                    });
                });
            }

            // 8. PT Interior (2,314 colors)
            if (App.StandardPalette && Array.isArray(App.StandardPalette.items)) {
                App.StandardPalette.items.forEach((st) => {
                    const numDot = st.numDot || st.suffix || '';
                    pushEntry({
                        name: st.code,
                        subtitle: `PT Interior${st.toneEn ? ` · ${st.toneEn}` : ''}`,
                        hex: st.hex,
                        rgb: { r: st.r8, g: st.g8, b: st.b8 },
                        code: numDot,
                        aliases: ['pt', 'interior', numDot.replace(/·/g, '-'), st.digits || '', st.toneEn || ''],
                        href: `pt-colors.html?code=${encodeURIComponent(st.code)}&source=standard`,
                        priority: 6,
                        isCodeSystem: true
                    });
                });
            }

            indexCache = list;
            return list;
        }

        function search(rawQuery) {
            const index = buildIndex();
            const raw = String(rawQuery || '').trim();
            if (!raw) {
                return index.filter((item) => item.isFeatured);
            }

            // 0. Lookup LUMI COLORS bit-depth codes (12B-29057 U, 8B-01234 C, 6B-4520...)
            const bitParsed = parseBitCatalogCode(raw);
            if (bitParsed) {
                const bitResults = resolveBitCatalogResults(bitParsed);
                if (bitResults.length > 0) {
                    const out = bitResults.slice();
                    const firstRgb = hexToRgbQuick(out[0].hex);
                    const targetOk = toOklabQuick(firstRgb);
                    if (targetOk) {
                        const nearest = [];
                        for (let i = 0; i < index.length; i++) {
                            const it = index[i];
                            if (!it.oklab) continue;
                            const d = Math.hypot(
                                targetOk.L - it.oklab.L,
                                targetOk.a - it.oklab.a,
                                targetOk.b - it.oklab.b
                            );
                            nearest.push({ item: it, d });
                        }
                        nearest.sort((a, b) => {
                            const da = a.d - b.d;
                            if (Math.abs(da) > 0.008) return da;
                            return b.item.priority - a.item.priority;
                        });
                        for (let i = 0; i < nearest.length && out.length < 12; i++) {
                            out.push(nearest[i].item);
                        }
                    }
                    return out;
                }
            }

            const direct = parseDirectColorQuery(raw);
            if (direct) {
                const targetHex = direct.hex;
                const targetOk = toOklabQuick(direct.rgb);
                const exactMatches = index.filter((item) => item.hex === targetHex);
                const out = [];

                if (exactMatches.length > 0) {
                    exactMatches.slice(0, 6).forEach((m) => out.push(m));
                } else {
                    const famId = getFamilyFromRgb(direct.rgb);
                    out.push({
                        name: targetHex,
                        subtitle: direct.label === 'HEX' ? 'Exact HEX · Open color page' : direct.label,
                        hex: targetHex,
                        href: buildColorPageUrl(targetHex, '', famId),
                        isCustom: true
                    });
                }

                if (targetOk) {
                    const exactSet = new Set(exactMatches.map((m) => m.name + '|' + m.subtitle));
                    const nearest = [];
                    for (let i = 0; i < index.length; i++) {
                        const it = index[i];
                        if (!it.oklab) continue;
                        if (exactSet.has(it.name + '|' + it.subtitle)) continue;
                        const d = Math.hypot(
                            targetOk.L - it.oklab.L,
                            targetOk.a - it.oklab.a,
                            targetOk.b - it.oklab.b
                        );
                        nearest.push({ item: it, d });
                    }
                    nearest.sort((a, b) => {
                        const da = a.d - b.d;
                        if (Math.abs(da) > 0.008) return da;
                        return b.item.priority - a.item.priority;
                    });
                    for (let i = 0; i < nearest.length && out.length < 18; i++) {
                        out.push(nearest[i].item);
                    }
                }
                return out;
            }

            const qNorm = normalizeSearch(raw);
            const qCompact = qNorm.replace(/^#/, '').replace(/[\s\-\.·_]/g, '');
            const qHexClean = raw.trim().replace(/^#/, '').toLowerCase();
            const isHexPrefix = /^[0-9a-f]{2,6}$/.test(qHexClean) && (raw.trim().startsWith('#') || /\d/.test(qHexClean));
            const hasDigit = /\d/.test(qNorm);

            const scored = [];
            for (let i = 0; i < index.length; i++) {
                const it = index[i];
                let score = 0;

                if (it.nameNorm === qNorm) {
                    score = 1000;
                } else if (it.codeCompact && qCompact && it.codeCompact === qCompact) {
                    score = 980;
                } else if (it.aliasNorms.some((a) => a === qNorm)) {
                    score = 940;
                } else if (isHexPrefix && it.hexBare.startsWith(qHexClean)) {
                    score = 880 - (it.hexBare.length - qHexClean.length);
                } else if (it.nameNorm.startsWith(qNorm)) {
                    score = 840;
                } else if (it.codeCompact && qCompact && it.codeCompact.startsWith(qCompact)) {
                    score = 810;
                } else if (it.words.some((w) => w.startsWith(qNorm))) {
                    score = 640;
                } else if (it.nameNorm.includes(qNorm)) {
                    score = 500;
                } else if (it.subNorm.includes(qNorm)) {
                    score = 420;
                } else if (qCompact && it.codeCompact.includes(qCompact)) {
                    score = 390;
                } else if (it.aliasNorms.some((a) => a.includes(qNorm))) {
                    score = 360;
                }

                if (score > 0) {
                    score += it.priority;
                    if (hasDigit && it.isCodeSystem) score += 28;
                    scored.push({ item: it, score });
                }
            }

            // 0b. Support typing a 5-digit suffix directly (e.g. "29057" -> "12B-29057 U")
            if (/^\d{5}$/.test(raw)) {
                const curBits = (App.State && App.State.getActiveBits) ? App.State.getActiveBits() : 12;
                const bitFallback = resolveBitCatalogResults({
                    bits: curBits,
                    numStr: raw,
                    numBig: BigInt(raw),
                    numInt: Number(raw),
                    paper: null,
                    suffixRaw: ''
                });
                bitFallback.forEach((bItem) => {
                    scored.push({ item: bItem, score: 1100 });
                });
                if (curBits !== 12) {
                    const bit12Fallback = resolveBitCatalogResults({
                        bits: 12,
                        numStr: raw,
                        numBig: BigInt(raw),
                        numInt: Number(raw),
                        paper: null,
                        suffixRaw: ''
                    });
                    bit12Fallback.forEach((bItem) => {
                        scored.push({ item: bItem, score: 1090 });
                    });
                }
            }

            scored.sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                return a.item.name.length - b.item.name.length;
            });

            return scored.slice(0, 24).map((s) => s.item);
        }

        function updatePreviewSwatch(hex) {
            const preview = document.getElementById('findColorPreview');
            if (preview && hex) {
                preview.style.backgroundColor = hex;
                preview.title = hex;
            }
        }

        function setActiveIndex(nextIdx, shouldScroll) {
            const listEl = document.getElementById('findColorResults');
            if (!listEl || !currentResults.length) return;
            const total = currentResults.length;
            activeIdx = ((nextIdx % total) + total) % total;

            const rows = listEl.querySelectorAll('.find-color-item');
            rows.forEach((row, idx) => {
                const isAct = idx === activeIdx;
                row.classList.toggle('is-active', isAct);
                row.setAttribute('aria-selected', isAct ? 'true' : 'false');
                if (isAct && shouldScroll && row.scrollIntoView) {
                    row.scrollIntoView({ block: 'nearest' });
                }
            });

            const activeItem = currentResults[activeIdx];
            if (activeItem) updatePreviewSwatch(activeItem.hex);
        }

        function renderResults(rawQuery) {
            const listEl = document.getElementById('findColorResults');
            const countEl = document.getElementById('findColorCount');
            if (!listEl) return;

            const trimmed = String(rawQuery || '').trim();
            const direct = parseDirectColorQuery(trimmed);
            currentResults = search(trimmed);
            activeIdx = 0;

            if (countEl) {
                if (!trimmed) countEl.textContent = 'Featured';
                else countEl.textContent = currentResults.length === 1
                    ? t('search.resultCountOne')
                    : t('search.resultCountMany', { count: currentResults.length });
            }

            if (!currentResults.length) {
                listEl.innerHTML = `<div class="find-color-empty">No colors found for <strong>"${escapeHtml(trimmed)}"</strong>.<br>Try a name like <strong>Custard</strong>, a HEX like <strong>#FFE675</strong>, or a code like <strong>PT 186</strong> / <strong>RAL 3020</strong>.</div>`;
                if (direct) updatePreviewSwatch(direct.hex);
                return;
            }

            listEl.innerHTML = currentResults.map((item, idx) => `
                <a
                    href="${escapeHtml(item.href)}"
                    class="find-color-item${idx === 0 ? ' is-active' : ''}"
                    role="option"
                    aria-selected="${idx === 0 ? 'true' : 'false'}"
                    data-fc-idx="${idx}"
                >
                    <span class="find-color-swatch" style="background:${escapeHtml(item.hex)};"></span>
                    <span class="find-color-meta">
                        <span class="find-color-name">${escapeHtml(item.name)}</span>
                        <span class="find-color-sub">${escapeHtml(item.subtitle)}</span>
                    </span>
                    <span class="find-color-hex">${escapeHtml(item.hex)}</span>
                </a>
            `).join('');

            updatePreviewSwatch(direct ? direct.hex : currentResults[0].hex);

            listEl.querySelectorAll('.find-color-item').forEach((row) => {
                row.addEventListener('mouseenter', () => {
                    const idx = Number(row.dataset.fcIdx);
                    if (Number.isFinite(idx)) setActiveIndex(idx, false);
                });
                row.addEventListener('click', () => {
                    close();
                });
            });
        }

        function navigateToActive() {
            if (!currentResults.length) return;
            const item = currentResults[activeIdx] || currentResults[0];
            if (!item || !item.href) return;
            close();
            if (App.Routes && App.Routes.navigate) {
                App.Routes.navigate(item.href);
            } else {
                global.location.href = item.href;
            }
        }

        function open(initialQuery) {
            const modal = document.getElementById('findColorModal');
            const input = document.getElementById('findColorInput');
            if (!modal || !input) return;

            if (!modal.classList.contains('open')) {
                lastFocusedEl = document.activeElement;
            }

            modal.classList.add('open');
            modal.setAttribute('aria-hidden', 'false');

            if (typeof initialQuery === 'string') {
                input.value = initialQuery;
            }
            renderResults(input.value);

            requestAnimationFrame(() => {
                input.focus();
                if (typeof initialQuery === 'string' && initialQuery.length > 0) {
                    input.setSelectionRange(initialQuery.length, initialQuery.length);
                } else {
                    input.select();
                }
            });
        }

        function close() {
            const modal = document.getElementById('findColorModal');
            if (!modal || !modal.classList.contains('open')) return;
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');

            const headerInput = document.getElementById('quickSearchInput');
            if (lastFocusedEl && lastFocusedEl !== headerInput && typeof lastFocusedEl.focus === 'function') {
                try { lastFocusedEl.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
            }
            lastFocusedEl = null;
        }

        function isOpen() {
            const modal = document.getElementById('findColorModal');
            return Boolean(modal && modal.classList.contains('open'));
        }

        function bindEvents() {
            if (eventsBound) return;
            eventsBound = true;

            const modal = document.getElementById('findColorModal');
            const input = document.getElementById('findColorInput');
            const closeBtn = document.getElementById('btnCloseFindColor');
            const headerInput = document.getElementById('quickSearchInput');
            const headerForm = document.getElementById('quickSearchForm');

            if (!modal || !input) return;

            if (closeBtn) closeBtn.addEventListener('click', close);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) close();
            });

            input.addEventListener('input', () => {
                renderResults(input.value);
            });

            input.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex(activeIdx + 1, true);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex(activeIdx - 1, true);
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    navigateToActive();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    close();
                }
            });

            if (headerInput) {
                headerInput.setAttribute('readonly', 'readonly');
                headerInput.addEventListener('click', (e) => {
                    e.preventDefault();
                    open('');
                });
                headerInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        open('');
                    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                        e.preventDefault();
                        open(e.key);
                    }
                });
            }

            if (headerForm) {
                const pill = headerForm.querySelector('.header-search-pill');
                if (pill) {
                    pill.addEventListener('click', (e) => {
                        if (e.target === headerInput) return;
                        e.preventDefault();
                        open('');
                    });
                }
                headerForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    open(headerInput ? headerInput.value : '');
                });
            }
        }

        return {
            open,
            close,
            isOpen,
            search,
            bindEvents
        };
    })();

    function buildSiteFooterHtml() {
        return `
    <footer id="lumiSiteFooter" class="lumi-footer" aria-label="${t('footer.aria')}">
        <div class="lumi-footer-spectrum" aria-hidden="true"></div>
        <div class="lumi-footer-inner">
            <div class="lumi-footer-grid">
                <!-- Column 1: Brand, description, quick search & interactive swatch bar -->
                <div class="lumi-footer-brand">
                    <a href="index.html" class="lumi-footer-logo" aria-label="${t('nav.brandAria')}">
                        <img src="assets/brand/lumi-logo-horizontal.svg?v=5" alt="LUMI COLORS" class="logo-for-dark" height="32" loading="lazy" decoding="async">
                        <img src="assets/brand/lumi-logo-horizontal-dark.svg?v=1" alt="LUMI COLORS" class="logo-for-light" height="32" loading="lazy" decoding="async">
                    </a>
                    <p class="lumi-footer-tagline">${t('common.tagline')}</p>
                    <p class="lumi-footer-desc">${t('footer.desc')}</p>

                    <div class="lumi-footer-actions">
                        <button id="lumiFootSearchBtn" type="button" class="lumi-foot-search-btn">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/>
                            </svg>
                            <span>${t('footer.findColor')}</span>
                            <kbd>⌘K</kbd>
                        </button>
                        <button id="lumiFootRandomBtn" type="button" class="lumi-foot-rand-btn" title="${t('footer.randomTitle')}">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>
                            </svg>
                            <span>${t('common.random')}</span>
                        </button>
                    </div>

                    <div class="lumi-foot-swatches" aria-label="${t('footer.featuredAria')}">
                        <a href="color.html?hex=FFE675&name=Custard&fam=yellow&bits=8" class="lumi-foot-sw" style="--sw:#FFE675;" data-label="Custard · #FFE675" aria-label="Custard #FFE675"></a>
                        <a href="color.html?hex=FF4821&name=Ember&fam=orange&bits=8" class="lumi-foot-sw" style="--sw:#FF4821;" data-label="Ember · #FF4821" aria-label="Ember #FF4821"></a>
                        <a href="color.html?hex=DC2328&name=Beacon&fam=red&bits=8" class="lumi-foot-sw" style="--sw:#DC2328;" data-label="Beacon · #DC2328" aria-label="Beacon #DC2328"></a>
                        <a href="color.html?hex=FB88EB&name=Plum&fam=pink&bits=8" class="lumi-foot-sw" style="--sw:#FB88EB;" data-label="Plum · #FB88EB" aria-label="Plum #FB88EB"></a>
                        <a href="color.html?hex=8B5CF6&name=Violet+500&fam=purple&bits=8" class="lumi-foot-sw" style="--sw:#8B5CF6;" data-label="Violet 500 · #8B5CF6" aria-label="Violet 500 #8B5CF6"></a>
                        <a href="color.html?hex=0F4C81&name=Classic+Blue&fam=sky&bits=8" class="lumi-foot-sw" style="--sw:#0F4C81;" data-label="Classic Blue · #0F4C81" aria-label="Classic Blue #0F4C81"></a>
                        <a href="color.html?hex=08BFA9&name=Lagoon&fam=teal&bits=8" class="lumi-foot-sw" style="--sw:#08BFA9;" data-label="Lagoon · #08BFA9" aria-label="Lagoon #08BFA9"></a>
                        <a href="color.html?hex=10B981&name=Emerald+500&fam=green&bits=8" class="lumi-foot-sw" style="--sw:#10B981;" data-label="Emerald 500 · #10B981" aria-label="Emerald 500 #10B981"></a>
                    </div>
                </div>

                <!-- Column 2: Catalogs -->
                <nav class="lumi-footer-col" aria-label="${t('footer.colCatalogsAria')}">
                    <h3 class="lumi-foot-heading">${t('footer.colCatalogs')}</h3>
                    <ul class="lumi-foot-list">
                        <li><a href="index.html">${t('footer.homeStudio')}</a></li>
                        <li><a href="families.html">${t('footer.families12')} <span class="lumi-foot-count">13</span></a></li>
                        <li><a href="pt-colors.html?source=graphic">${t('footer.ptGraphics')} <span class="lumi-foot-count">1,762</span></a></li>
                        <li><a href="pt-colors.html?source=standard">${t('footer.ptInteriors')} <span class="lumi-foot-count">2,314</span></a></li>
                        <li><a href="standards.html?tab=ral">${t('footer.ralClassic')} <span class="lumi-foot-count">216</span></a></li>
                        <li><a href="standards.html?tab=tailwind">${t('footer.tailwindCss')} <span class="lumi-foot-count">242</span></a></li>
                        <li><a href="paint.html">${t('footer.paint')} <span class="lumi-foot-count">5,888</span></a></li>
                        <li><a href="flags.html">${t('footer.flagAtlas')} <span class="lumi-foot-count">195</span></a></li>
                        <li><a href="spectrum.html">${t('footer.spectrum12')} <span class="lumi-foot-count">68.7B</span></a></li>
                    </ul>
                </nav>

                <!-- Column 3: Create -->
                <nav class="lumi-footer-col" aria-label="${t('footer.colCreateAria')}">
                    <h3 class="lumi-foot-heading">${t('footer.colCreate')}</h3>
                    <ul class="lumi-foot-list">
                        <li><a href="tools.html?tool=picker">${t('footer.colorPicker')}</a></li>
                        <li><a href="tools.html?tool=extractor">${t('footer.imageExtractor')}</a></li>
                        <li><a href="tools.html?tool=gradient">${t('footer.gradientStudio')}</a></li>
                        <li><a href="tools.html?tool=mixer">${t('footer.colorMixer')}</a></li>
                        <li><a href="tools.html?tool=palette-gen">${t('footer.paletteGenerator')}</a></li>
                        <li><a href="tools.html?tool=ui-theme">${t('footer.uiThemeStudio')}</a></li>
                        <li><a href="tools.html?tool=palettes">${t('footer.paletteLibrary')}</a></li>
                    </ul>
                </nav>

                <!-- Column 4: Convert & Check -->
                <nav class="lumi-footer-col" aria-label="${t('footer.colConvertAria')}">
                    <h3 class="lumi-foot-heading">${t('footer.colConvert')}</h3>
                    <ul class="lumi-foot-list">
                        <li><a href="tools.html?tool=contrast">${t('footer.contrastChecker')}</a></li>
                        <li><a href="converter.html">${t('footer.colorConverter')}</a></li>
                        <li><a href="converter.html?type=hex-to-rgb">HEX to RGB</a></li>
                        <li><a href="converter.html?type=hex-to-hsl">HEX to HSL</a></li>
                        <li><a href="converter.html?type=hex-to-oklch">HEX to OKLCH</a></li>
                        <li><a href="converter.html?type=hex-to-cmyk">HEX to CMYK</a></li>
                        <li><a href="converter.html?type=hex-to-ral">HEX to RAL</a></li>
                        <li><a href="converter.html?type=hex-to-pantone">HEX to PT</a></li>
                        <li><a href="converter.html?type=hex-to-paint">HEX to Paint</a></li>
                    </ul>
                </nav>
            </div>

            <!-- Copyright & Utilities Bar -->
            <div class="lumi-footer-bottom">
                <div class="lumi-foot-copy">
                    © 2026 <strong>LUMI COLORS</strong>
                    <span class="lumi-foot-dot">·</span>
                    <span>${t('footer.craftLine')}</span>
                </div>

                <div class="lumi-foot-utils">
                    <button id="lumiFootBgBtn" type="button" class="lumi-foot-util-btn" title="${t('nav.switchToLight')}">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
                        </svg>
                        <span>${t('common.light')}</span>
                    </button>
                    <button id="lumiFootTopBtn" type="button" class="lumi-foot-util-btn" title="${t('footer.backToTopTitle')}" aria-label="${t('footer.backToTopAria')}">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M12 19V5M5 12l7-7 7 7"/>
                        </svg>
                        <span>${t('common.top')}</span>
                    </button>
                </div>
            </div>
        </div>
    </footer>`;
    }

    function bindSiteFooter() {
        const searchBtn = document.getElementById('lumiFootSearchBtn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => ColorSearch.open(''));
        }
        const randBtn = document.getElementById('lumiFootRandomBtn');
        if (randBtn) {
            randBtn.addEventListener('click', () => {
                const headerRand = document.getElementById('btnRandomColor');
                if (headerRand) headerRand.click();
                else global.location.href = 'families.html?random=1';
            });
        }
        const bgBtn = document.getElementById('lumiFootBgBtn');
        if (bgBtn) {
            bgBtn.addEventListener('click', () => {
                const headerBg = document.getElementById('btnHeaderBackdrop');
                if (headerBg) {
                    global.__lumiThemeOriginEl = bgBtn;
                    headerBg.click();
                }
            });
        }
        const topBtn = document.getElementById('lumiFootTopBtn');
        if (topBtn) {
            topBtn.addEventListener('click', () => {
                global.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
    }

    function syncShellMetrics() {
        const root = document.documentElement;
        if (!root) return;
        const header = document.querySelector('header.top-bar');
        if (header) {
            const hh = Math.ceil(header.getBoundingClientRect().height);
            if (hh > 0) root.style.setProperty('--header-h', `${hh}px`);
        }
        const tray = document.getElementById('pinnedTray');
        if (tray) {
            const th = Math.ceil(tray.getBoundingClientRect().height);
            if (th >= 0) root.style.setProperty('--tray-h', `${th}px`);
        }
    }

    function bindResponsiveShell() {
        const mobileSearchBtn = document.getElementById('btnHeaderSearchMobile');
        if (mobileSearchBtn && !mobileSearchBtn._bound) {
            mobileSearchBtn._bound = true;
            mobileSearchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                ColorSearch.open('');
            });
        }

        syncShellMetrics();
        if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(() => syncShellMetrics());
            const header = document.querySelector('header.top-bar');
            const tray = document.getElementById('pinnedTray');
            if (header) ro.observe(header);
            if (tray) ro.observe(tray);
        }
        global.addEventListener('resize', syncShellMetrics, { passive: true });
        global.addEventListener('orientationchange', () => {
            setTimeout(syncShellMetrics, 120);
        }, { passive: true });
    }

    function mount() {
        const body = document.body;
        if (!body) return;

        if (!document.querySelector('header.top-bar')) {
            body.insertAdjacentHTML('afterbegin', buildHeaderHtml());
        }
        if (!document.getElementById('toolsSheetBackdrop')) {
            const header = document.querySelector('header.top-bar');
            if (header) {
                header.insertAdjacentHTML('afterend', '<div id="toolsSheetBackdrop" class="tools-sheet-backdrop" aria-hidden="true"></div>');
            }
        }
        if (!document.getElementById('lumiSiteFooter')) {
            body.insertAdjacentHTML('beforeend', buildSiteFooterHtml());
        }
        if (!document.getElementById('inspectorModal')) {
            body.insertAdjacentHTML('beforeend', buildChromeHtml());
        }
        if (App.I18n && App.I18n.applyDom) {
            App.I18n.applyDom(document);
        }
        ColorSearch.bindEvents();
        bindSiteFooter();
        bindResponsiveShell();
    }

    App.ColorSearch = ColorSearch;
    App.PageShell = {
        mount,
        syncShellMetrics
    };
})(window);
