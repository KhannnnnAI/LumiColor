(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { COLOR_FAMILIES, ROWS_PER_STRIP, STRIPS_PER_SPREAD } = App.Constants;
    const {
        getBitProfile,
        detectDisplayBitDepth,
        quantizeChannel12,
        rgbBitToBigInt,
        bigIntToRgbBit,
        hex8ToRgb12,
        rgb12ToHsl,
        computeBridgeColor,
        findClosestFamilyId,
        parseColorInput
    } = App.ColorMath;
    const State = App.State;
    const Catalog = App.Catalog;
    const Exporter = App.Exporter;
    const UI = App.UI;

    const state = State.data;

    function getUiHandlers() {
        return {
            onOpenTool: (toolId, convOrParams, ralNum) => openTool(toolId, convOrParams, ralNum),
            onSwitchCatalogMode: (mode, params) => setMode(mode, params),
            onOpenInspector: (cData) => {
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(cData);
                    return;
                }
                UI.renderInspectorModal(cData, state, getUiHandlers());
            },
            onCopy: (text, label) => {
                Exporter.copyText(
                    text,
                    label,
                    (lbl, val) => UI.showToast(App.I18n.t('toast.copied', { label: lbl, value: val })),
                    () => UI.showToast(App.I18n.t('toast.copyFailed'), true)
                );
            },
            onTogglePin: (cData) => {
                const res = State.togglePin(cData);
                if (res.action === 'added') UI.showToast(App.I18n.t('toast.pinned', { code: res.codeBase }));
                else if (res.action === 'removed') UI.showToast(App.I18n.t('toast.unpinned', { code: res.codeBase }));
                else if (res.action === 'full') UI.showToast(App.I18n.t('toast.collectionFull', { max: res.max }), true);

                UI.renderPinnedTray(state, getUiHandlers());
                if (App.Motion) {
                    App.Motion.pulse(document.getElementById('headerFavBadge'));
                    App.Motion.pulse(document.getElementById('pinCount'));
                }
                if (state.mode === 'home') {
                    UI.syncControls(state);
                } else if (state.mode !== 'tool') {
                    UI.renderSpread(state, getUiHandlers());
                }

                if (
                    state.activeModalColor &&
                    document.getElementById('inspectorModal').classList.contains('open')
                ) {
                    UI.renderInspectorModal(state.activeModalColor, state, getUiHandlers());
                }
            }
        };
    }

    function refreshAll() {
        UI.syncControls(state);
        if (state.mode === 'home') {
            if (App.HomeStudio) App.HomeStudio.render(state, getUiHandlers());
        } else if (state.mode === 'color-detail') {
            if (App.ColorDetail) App.ColorDetail.render();
        } else if (state.mode === 'tool') {
            const host = document.getElementById('toolsWorkspaceContent');
            if (state.activeTool !== 'all' && App.ToolsHub && App.ToolsHub.recordRecentTool) {
                App.ToolsHub.recordRecentTool(state.activeTool);
            }
            if (host && state.activeTool === 'all' && App.ToolsHub && App.ToolsHub.renderAllToolsHub) {
                host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount at-page-shell"></div>`;
                App.ToolsHub.renderAllToolsHub(document.getElementById('toolBodyMount'), state, getUiHandlers());
                if (App.Motion) App.Motion.observe(host);
            } else if (host && App.ToolsExtended && App.ToolsExtended.isExtendedTool(state.activeTool)) {
                host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount xt-page-shell"></div>`;
                App.ToolsExtended.renderTool(state.activeTool, document.getElementById('toolBodyMount'), state, getUiHandlers());
                if (App.Motion) App.Motion.observe(host);
            } else if (App.ToolsSuite) {
                App.ToolsSuite.render(state, getUiHandlers());
            }
        } else {
            if (state.mode === 'family' && UI.renderFamilyHub) {
                UI.renderFamilyHub(state, getUiHandlers(), {
                    onSelectFamily: selectFamily,
                    onSetBitMode: setBitMode,
                    onSetPaper: setPaper
                });
            }
            UI.renderFamilyPills(state, selectFamily);
            UI.renderGraphicPills(state, selectGraphicFamily);
            UI.renderStandardPills(state, selectStandardFamily);
            UI.renderSpread(state, getUiHandlers(), { wave: true });
        }
        UI.renderPinnedTray(state, getUiHandlers());
    }

    // =========================================================================
    // NAVIGATION & MODE SWITCHING ACTIONS
    // =========================================================================

    function setMode(mode, params) {
        const targetMode = ['home', 'family', 'graphic', 'standard', 'linear', 'tool', 'color-detail'].includes(mode) ? mode : 'home';

        if (App.Routes) {
            const url = App.Routes.getUrlForMode(targetMode, params);
            if (!App.Routes.isSamePage(url)) {
                App.Routes.navigate(url);
                return;
            }
        }

        if ((targetMode === 'graphic' || targetMode === 'standard') && App.ToolsSuite) {
            App.ToolsSuite.openPtSource(targetMode === 'standard' ? 'standard' : 'graphic');
            state.mode = 'tool';
            state.activeTool = 'pt';
            refreshAll();
            global.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        state.mode = targetMode;
        refreshAll();
        global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openTool(toolId, convOrParams, ralNum) {
        const targetTool = toolId || 'all';
        let params = null;

        // Support legacy openTool('converter', 'hex-to-ral') and new openTool('contrast', { fg, bg })
        if (convOrParams && typeof convOrParams === 'object') {
            params = Object.assign({}, convOrParams);
        } else if (typeof convOrParams === 'string' && convOrParams) {
            params = { mode: convOrParams };
        }
        if (ralNum) {
            params = Object.assign({}, params, { num: ralNum });
        }

        if (App.Routes) {
            const url = App.Routes.getUrlForTool(targetTool, params);
            if (!App.Routes.isSamePage(url)) {
                App.Routes.navigate(url);
                return;
            }
        }

        state.mode = 'tool';
        state.activeTool = targetTool;
        if (params && App.ToolsExtended && App.ToolsExtended.isExtendedTool(targetTool)) {
            App.ToolsExtended.applyQueryParams(targetTool, params);
        } else if (params && App.ToolsSuite && App.ToolsSuite.applyQueryParams) {
            App.ToolsSuite.applyQueryParams(targetTool, params);
        } else if (ralNum && targetTool === 'ral' && App.ToolsSuite) {
            App.ToolsSuite.openRalDetail(ralNum);
        }
        setToolsMenuOpen(false);
        refreshAll();
        global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function selectGraphicFamily(famId) {
        state.mode = 'graphic';
        state.gfxFamilyId = famId || 'all';
        state.gfxPage = 1;
        State.save();
        refreshAll();
    }

    function selectStandardFamily(famId) {
        state.mode = 'standard';
        state.stdFamilyId = famId || 'all';
        state.stdPage = 1;
        State.save();
        refreshAll();
    }

    function setPaper(paper) {
        state.paper = paper === 'C' ? 'C' : 'U';
        State.save();
        refreshAll();
        UI.showToast(
            state.paper === 'U'
                ? App.I18n.t('toast.paperUncoated')
                : App.I18n.t('toast.paperCoated')
        );
    }

    let activeThemeVt = null;
    let themeFadeTimer = null;

    function applyBackdropState(bg) {
        state.backdrop = bg === 'light' ? 'light' : 'dark';
        State.save();
        UI.syncControls(state);
    }

    function setBackdrop(bg, originEvent) {
        const next = bg === 'light' ? 'light' : 'dark';
        const root = document.documentElement;
        const originEl = global.__lumiThemeOriginEl || (originEvent && originEvent.currentTarget) || document.getElementById('btnHeaderBackdrop');
        global.__lumiThemeOriginEl = null;

        const reduceMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const canVt = typeof document.startViewTransition === 'function' && !reduceMotion && state.backdrop !== next;

        if (!canVt) {
            if (reduceMotion) {
                root.classList.add('theme-switching');
                applyBackdropState(next);
                void root.offsetHeight;
                global.requestAnimationFrame(() => root.classList.remove('theme-switching'));
                return;
            }
            if (themeFadeTimer) clearTimeout(themeFadeTimer);
            root.classList.add('theme-fade');
            applyBackdropState(next);
            themeFadeTimer = setTimeout(() => {
                root.classList.remove('theme-fade');
                themeFadeTimer = null;
            }, 300);
            return;
        }

        // Calculate radial reveal origin from the toggled Light/Dark button
        let x = global.innerWidth - 48;
        let y = 32;
        if (originEl && typeof originEl.getBoundingClientRect === 'function') {
            const rect = originEl.getBoundingClientRect();
            x = Math.round(rect.left + rect.width / 2);
            y = Math.round(rect.top + rect.height / 2);
        } else if (originEvent && typeof originEvent.clientX === 'number' && originEvent.clientX > 0) {
            x = originEvent.clientX;
            y = originEvent.clientY;
        }
        const endRadius = Math.hypot(
            Math.max(x, global.innerWidth - x),
            Math.max(y, global.innerHeight - y)
        );

        if (activeThemeVt && typeof activeThemeVt.skipTransition === 'function') {
            try { activeThemeVt.skipTransition(); } catch (e) {}
            activeThemeVt = null;
        }

        root.classList.add('theme-vt', 'theme-switching');
        const vt = document.startViewTransition(() => {
            applyBackdropState(next);
            void root.offsetHeight;
        });
        activeThemeVt = vt;

        vt.ready.then(() => {
            root.animate(
                {
                    clipPath: [
                        `circle(0px at ${x}px ${y}px)`,
                        `circle(${endRadius}px at ${x}px ${y}px)`
                    ]
                },
                {
                    duration: 480,
                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    pseudoElement: '::view-transition-new(root)'
                }
            );
        }).catch(() => {});

        const cleanup = () => {
            if (activeThemeVt === vt) {
                activeThemeVt = null;
                root.classList.remove('theme-vt', 'theme-switching');
            }
        };
        vt.finished.then(cleanup, cleanup);
    }

    function isMobileSheetViewport() {
        return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 639px)').matches;
    }

    function restoreToolsPanelHome() {
        const panel = document.getElementById('toolsDropdownPanel');
        const wrap = document.getElementById('toolsDropdownWrap');
        if (panel && wrap && panel.parentElement !== wrap) {
            wrap.appendChild(panel);
        }
        if (panel) panel.classList.remove('is-mobile-sheet');
        const backdrop = document.getElementById('toolsSheetBackdrop');
        if (backdrop) backdrop.classList.remove('is-open');
        document.body.classList.remove('tools-sheet-open');
    }

    function setToolsMenuOpen(isOpen) {
        const panel = document.getElementById('toolsDropdownPanel');
        const trigger = document.getElementById('btnToolsMenu');
        const backdrop = document.getElementById('toolsSheetBackdrop');
        if (!panel || !trigger) return;

        const useMobileSheet = isMobileSheetViewport();

        if (isOpen) {
            if (panel._closeTimer) {
                clearTimeout(panel._closeTimer);
                panel._closeTimer = null;
            }
            if (useMobileSheet) {
                if (panel.parentElement !== document.body) {
                    document.body.appendChild(panel);
                }
                panel.classList.add('is-mobile-sheet');
                if (backdrop) {
                    backdrop.classList.add('is-open');
                    backdrop.setAttribute('aria-hidden', 'false');
                }
                document.body.classList.add('tools-sheet-open');
            } else {
                restoreToolsPanelHome();
            }
            panel.classList.remove('is-closing', 'hidden');
            trigger.classList.add('is-open');
            trigger.setAttribute('aria-expanded', 'true');
            return;
        }

        trigger.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        if (backdrop) {
            backdrop.classList.remove('is-open');
            backdrop.setAttribute('aria-hidden', 'true');
        }
        document.body.classList.remove('tools-sheet-open');
        if (panel.classList.contains('hidden')) {
            restoreToolsPanelHome();
            return;
        }

        if (App.Motion && !App.Motion.isReduced()) {
            if (panel.classList.contains('is-closing')) return;
            panel.classList.add('is-closing');
            panel._closeTimer = setTimeout(() => {
                panel.classList.add('hidden');
                panel.classList.remove('is-closing');
                panel._closeTimer = null;
                restoreToolsPanelHome();
            }, 160);
        } else {
            panel.classList.add('hidden');
            restoreToolsPanelHome();
        }
    }

    function setDensity(density) {
        state.density = density === 'pro' ? 'pro' : 'simple';
        State.save();
        refreshAll();
        UI.showToast(
            state.density === 'pro'
                ? App.I18n.t('toast.densityPro')
                : App.I18n.t('toast.densitySimple')
        );
    }

    function setBitMode(modeVal) {
        const valid = ['auto', '6', '8', '10', '12'].includes(String(modeVal)) ? String(modeVal) : 'auto';
        state.bitMode = valid;
        if (valid === 'auto') {
            state.detectedDisplay = detectDisplayBitDepth();
        }
        State.save();

        // Recompute linear page matching the new bit depth space
        jumpLinearToRgb12(state.linR, state.linG, state.linB, false);
        refreshAll();

        if (
            state.activeModalColor &&
            document.getElementById('inspectorModal').classList.contains('open')
        ) {
            UI.renderInspectorModal(state.activeModalColor, state, getUiHandlers());
        }

        const activeBits = State.getActiveBits();
        const profile = getBitProfile(activeBits);
        if (valid === 'auto') {
            UI.showToast(App.I18n.t('toast.bitAuto', { bits: activeBits, total: profile.shortTotal }));
        } else {
            UI.showToast(App.I18n.t('toast.bitManual', { bits: activeBits, total: profile.shortTotal }));
        }
    }

    function selectFamily(famId) {
        const fam = COLOR_FAMILIES.find((f) => f.id === famId);
        if (!fam) return;
        state.familyId = fam.id;
        state.familyPage = fam.defaultPage;
        state.familyView = 'detail';
        State.save();
        if (App.Routes) {
            const targetUrl = App.Routes.getUrlForMode('family', { family: fam.id });
            if (!App.Routes.isSamePage(targetUrl)) {
                App.Routes.navigate(targetUrl);
                return;
            }
        }
        state.mode = 'family';
        refreshAll();
        global.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function flipSpread(dir) {
        if (state.mode === 'family') {
            state.familyPage = Math.max(1, state.familyPage + dir * STRIPS_PER_SPREAD);
            State.save();
        } else if (state.mode === 'graphic') {
            const meta = Catalog.getGraphicPageData(state);
            state.gfxPage = Math.min(meta.totalPages, Math.max(1, meta.page + dir));
            State.save();
        } else if (state.mode === 'standard') {
            const meta = Catalog.getStandardPageData(state);
            state.stdPage = Math.min(meta.totalPages, Math.max(1, meta.page + dir));
            State.save();
        } else {
            const totalPages = Catalog.getTotalLinearPages(state.linStep);
            let next = state.linPage + BigInt(dir * STRIPS_PER_SPREAD);
            if (next < 1n) next = 1n;
            if (next > totalPages) next = totalPages;
            state.linPage = next;
        }
        UI.syncControls(state);
        UI.renderSpread(state, getUiHandlers(), { wave: true });
    }

    function jumpLinearToRgb12(r12, g12, b12, shouldRender) {
        const activeBits = State.getActiveBits();
        const qR = quantizeChannel12(r12, activeBits);
        const qG = quantizeChannel12(g12, activeBits);
        const qB = quantizeChannel12(b12, activeBits);

        state.linR = qR.quantized12;
        state.linG = qG.quantized12;
        state.linB = qB.quantized12;

        const idx = rgbBitToBigInt(qR.valB, qG.valB, qB.valB, activeBits);
        state.linOffset = idx % state.linStep;
        const slot = (idx - state.linOffset) / state.linStep;
        state.linPage = slot / BigInt(ROWS_PER_STRIP) + 1n;

        const c = computeBridgeColor(state.linR, state.linG, state.linB, null, state.paper, activeBits);
        state.pickedHex = c.hex8;

        UI.syncControls(state);
        if (shouldRender !== false && state.mode === 'linear') {
            UI.renderSpread(state, getUiHandlers());
        }
        return c;
    }

    function setLinearStep(stepBigInt) {
        state.linStep = stepBigInt;
        jumpLinearToRgb12(state.linR, state.linG, state.linB, true);
    }

    /** Smart Random button supporting all 4 browsing modes */
    function triggerRandomInspiration() {
        if (state.mode === 'graphic') {
            const meta = Catalog.getGraphicPageData(state);
            state.gfxPage = Math.floor(Math.random() * meta.totalPages) + 1;
            State.save();
            refreshAll();
            UI.showToast(App.I18n.t('toast.randomGraphic', { page: state.gfxPage, total: meta.totalPages }));
            return;
        }
        if (state.mode === 'standard') {
            const meta = Catalog.getStandardPageData(state);
            state.stdPage = Math.floor(Math.random() * meta.totalPages) + 1;
            State.save();
            refreshAll();
            UI.showToast(App.I18n.t('toast.randomStandard', { page: state.stdPage, total: meta.totalPages }));
            return;
        }
        if (state.mode === 'family') {
            const randomFam = COLOR_FAMILIES[Math.floor(Math.random() * COLOR_FAMILIES.length)];
            const pageJitter = Math.floor(Math.random() * 12) * STRIPS_PER_SPREAD;
            state.familyId = randomFam.id;
            state.familyPage = Math.max(1, randomFam.defaultPage + pageJitter);
            state.familyView = 'detail';
            State.save();
            refreshAll();
            UI.showToast(App.I18n.t('toast.randomFamily', { family: randomFam.name, paper: state.paper, page: state.familyPage }));
        } else {
            const arr = new Uint32Array(3);
            if (global.crypto && global.crypto.getRandomValues) {
                global.crypto.getRandomValues(arr);
            } else {
                arr[0] = Math.floor(Math.random() * 4096);
                arr[1] = Math.floor(Math.random() * 4096);
                arr[2] = Math.floor(Math.random() * 4096);
            }
            const activeBits = State.getActiveBits();
            const c = jumpLinearToRgb12(arr[0] & 4095, arr[1] & 4095, arr[2] & 4095, true);
            UI.showToast(App.I18n.t('toast.randomLinear', { bits: activeBits, hex: c.hex8 }));
        }
    }

    /** Smart search handler (RAL, Tailwind, PT Graphic/Interior, color names, HEX, RGB) */
    function handleQuickSearch(rawQuery) {
        const activeBits = State.getActiveBits();

        // 0. Lookup RAL code (when containing "ral") -> open dedicated RAL page
        if (App.RalTailwind) {
            if (/^ral\b/i.test(String(rawQuery || '').trim())) {
                const ralItem = App.RalTailwind.findRalByQuery(rawQuery);
                if (ralItem) {
                    const url = App.Routes && App.Routes.getUrlForRalColor
                        ? App.Routes.getUrlForRalColor(ralItem.num)
                        : `standards.html?tab=ral&num=${encodeURIComponent(ralItem.num)}`;
                    global.location.href = url;
                    return;
                }
            }
            const twItem = App.RalTailwind.findTailwindByQuery(rawQuery);
            if (twItem) {
                const url = App.Routes && App.Routes.getUrlForTailwindColor
                    ? App.Routes.getUrlForTailwindColor(twItem.token)
                    : `standards.html?tab=tailwind&token=${encodeURIComponent(twItem.token)}`;
                if (App.Routes && App.Routes.navigate) App.Routes.navigate(url);
                else global.location.href = url;
                return;
            }
        }

        // 1. Lookup PT Graphic code (100, 186, 2190, Bright Red C, Cool Gray 5...) -> open dedicated PT page
        if (App.GraphicPalette) {
            const gfxItem = App.GraphicPalette.findByCode(rawQuery);
            if (gfxItem) {
                const url = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(gfxItem.code, 'graphic')
                    : `pt-colors.html?code=${encodeURIComponent(gfxItem.code)}&source=graphic`;
                global.location.href = url;
                return;
            }
        }

        // 2. Lookup PT Interior code (11-0103, 19-4052...) -> open dedicated PT Interior page
        if (App.StandardPalette) {
            const stdItem = App.StandardPalette.findByCode(rawQuery);
            if (stdItem) {
                const url = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(stdItem.code, 'standard')
                    : `pt-colors.html?code=${encodeURIComponent(stdItem.code)}&source=standard`;
                global.location.href = url;
                return;
            }
        }

        // 2b. Fallback lookup for 4-digit RAL numbers (e.g., 7016, 1000) -> open dedicated RAL page
        if (App.RalTailwind) {
            const ralBare = App.RalTailwind.findRalByQuery(rawQuery);
            if (ralBare) {
                const url = App.Routes && App.Routes.getUrlForRalColor
                    ? App.Routes.getUrlForRalColor(ralBare.num)
                    : `standards.html?tab=ral&num=${encodeURIComponent(ralBare.num)}`;
                global.location.href = url;
                return;
            }
        }

        const result = parseColorInput(rawQuery);
        if (!result) {
            UI.showToast(App.I18n.t('toast.searchNotFound'), true);
            return;
        }

        if (result.type === 'family') {
            selectFamily(result.familyId);
            UI.showToast(App.I18n.t('toast.switchedFamily', { name: result.name }));
            return;
        }

        if (result.type === 'rgb12') {
            const c = jumpLinearToRgb12(result.r12, result.g12, result.b12, false);
            const { h, s } = rgb12ToHsl(c.r12, c.g12, c.b12);
            const closestFamId = findClosestFamilyId(h, s);

            if (state.mode === 'family') {
                state.familyId = closestFamId;
                const fam = COLOR_FAMILIES.find((f) => f.id === closestFamId);
                if (fam) state.familyPage = fam.defaultPage;
                State.save();
                refreshAll();
            } else {
                UI.renderSpread(state, getUiHandlers(), { wave: true });
            }

            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(c, { name: result.label });
            } else {
                UI.renderInspectorModal(c, state, getUiHandlers());
            }
            UI.showToast(App.I18n.t('toast.foundNamed', { label: result.label, hex: c.hex8 }));
        }
    }

    function getActiveCollectionItems() {
        const activeBits = State.getActiveBits();
        if (state.pinnedColors.length > 0) {
            return state.pinnedColors.map((p) =>
                computeBridgeColor(p.r12, p.g12, p.b12, p.codeBase, state.paper, activeBits)
            );
        }
        return Catalog.getFirstStripRows(state);
    }

    // =========================================================================
    // BIND ALL DOM EVENTS
    // =========================================================================

    function bindEvents() {
        const on = (id, ev, fn) => {
            const node = document.getElementById(id);
            if (node) node.addEventListener(ev, fn);
        };

        // Logo -> Home Studio
        const btnBrandHome = document.getElementById('btnBrandHome');
        if (btnBrandHome) {
            btnBrandHome.addEventListener('click', (e) => {
                e.preventDefault();
                setToolsMenuOpen(false);
                setMode('home');
            });
        }

        // Mode switch (navigates to corresponding .html page)
        on('btnModeFamily', 'click', () => { setToolsMenuOpen(false); setMode('family'); });
        on('btnModeGraphic', 'click', () => { setToolsMenuOpen(false); setMode('graphic'); });
        on('btnModePaint', 'click', () => { setToolsMenuOpen(false); openTool('paint'); });
        on('btnModeLinear', 'click', () => { setToolsMenuOpen(false); setMode('linear'); });

        // Tools menu (2-column Browse / Create mega-menu + Mobile Bottom Sheet)
        const btnToolsMenu = document.getElementById('btnToolsMenu');
        const toolsWrap = document.getElementById('toolsDropdownWrap');
        const toolsPanel = document.getElementById('toolsDropdownPanel');
        const toolsSheetBackdrop = document.getElementById('toolsSheetBackdrop');
        const btnCloseToolsSheet = document.getElementById('btnCloseToolsSheet');
        if (btnToolsMenu && toolsWrap) {
            btnToolsMenu.addEventListener('click', (e) => {
                e.stopPropagation();
                const isCurrentlyOpen = btnToolsMenu.classList.contains('is-open');
                setToolsMenuOpen(!isCurrentlyOpen);
            });
            document.addEventListener('click', (e) => {
                const insideWrap = toolsWrap.contains(e.target);
                const insidePanel = toolsPanel && toolsPanel.contains(e.target);
                if (!insideWrap && !insidePanel) {
                    setToolsMenuOpen(false);
                }
            });
            if (toolsSheetBackdrop) {
                toolsSheetBackdrop.addEventListener('click', () => setToolsMenuOpen(false));
            }
            if (btnCloseToolsSheet) {
                btnCloseToolsSheet.addEventListener('click', () => setToolsMenuOpen(false));
            }
            window.addEventListener('resize', () => {
                if (!isMobileSheetViewport() && toolsPanel && toolsPanel.classList.contains('is-mobile-sheet')) {
                    setToolsMenuOpen(false);
                }
            }, { passive: true });

            // Bind Browse / Create / Footer items inside Tools mega-menu
            const menuRoot = toolsPanel || toolsWrap;
            menuRoot.querySelectorAll('[data-tool-target]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    openTool(btn.dataset.toolTarget, btn.dataset.convId || null);
                });
            });
            menuRoot.querySelectorAll('[data-nav-mode]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    setToolsMenuOpen(false);
                    setMode(btn.dataset.navMode);
                });
            });
        }

        // Header Favorites (Heart) button
        const btnHeaderFav = document.getElementById('btnHeaderFavorites');
        if (btnHeaderFav) {
            btnHeaderFav.addEventListener('click', () => {
                setToolsMenuOpen(false);
                if (state.trayCollapsed) {
                    state.trayCollapsed = false;
                    State.save();
                    UI.syncControls(state);
                } else if (state.pinnedColors.length >= 2) {
                    const items = getActiveCollectionItems();
                    UI.renderCompareModal(items, state);
                    return;
                } else {
                    state.trayCollapsed = !state.trayCollapsed;
                    State.save();
                    UI.syncControls(state);
                }
                if (state.pinnedColors.length === 0) {
                    UI.showToast(App.I18n.t('toast.noFavorites'));
                }
            });
        }

        // Quick Dark / Light Mode toggle in header
        const btnHeaderBackdrop = document.getElementById('btnHeaderBackdrop');
        if (btnHeaderBackdrop) {
            btnHeaderBackdrop.addEventListener('click', (e) => {
                setToolsMenuOpen(false);
                const next = state.backdrop === 'light' ? 'dark' : 'light';
                setBackdrop(next, e);
                if (App.Motion && btnHeaderBackdrop.firstElementChild) {
                    App.Motion.spinOnce(btnHeaderBackdrop.firstElementChild);
                }
                UI.showToast(
                    next === 'light'
                        ? App.I18n.t('toast.themeLight')
                        : App.I18n.t('toast.themeDark')
                );
            });
        }

        // Pagination Section 1: PT Graphics
        on('graphicPageForm', 'submit', (e) => {
            e.preventDefault();
            const meta = Catalog.getGraphicPageData(state);
            const val = parseInt(document.getElementById('graphicPageInput').value, 10) || 1;
            state.gfxPage = Math.min(meta.totalPages, Math.max(1, val));
            State.save();
            UI.syncControls(state);
            UI.renderSpread(state, getUiHandlers(), { wave: true });
        });

        // Pagination Section 2: PT Interiors
        on('standardPageForm', 'submit', (e) => {
            e.preventDefault();
            const meta = Catalog.getStandardPageData(state);
            const val = parseInt(document.getElementById('standardPageInput').value, 10) || 1;
            state.stdPage = Math.min(meta.totalPages, Math.max(1, val));
            State.save();
            UI.syncControls(state);
            UI.renderSpread(state, getUiHandlers(), { wave: true });
        });

        // Display bit-depth selector
        on('bitDepthSelect', 'change', (e) => {
            setBitMode(e.target.value);
        });

        // Re-detect automatically if window moves to another monitor
        let resizeTimer = null;
        global.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                const latest = detectDisplayBitDepth();
                const changed =
                    latest.bits !== state.detectedDisplay.bits ||
                    latest.gamut !== state.detectedDisplay.gamut;
                if (changed) {
                    state.detectedDisplay = latest;
                    if (state.bitMode === 'auto') {
                        jumpLinearToRgb12(state.linR, state.linG, state.linB, false);
                        refreshAll();
                        UI.showToast(App.I18n.t('toast.displayDetected', { bits: latest.bits }));
                    } else {
                        UI.syncControls(state);
                    }
                }
            }, 350);
        });

        // Paper stock
        document.getElementById('btnPaperU').addEventListener('click', () => setPaper('U'));
        document.getElementById('btnPaperC').addEventListener('click', () => setPaper('C'));

        // Backdrop theme (Dark / Light)
        const btnBgLight = document.getElementById('btnBgLight');
        const btnBgDark = document.getElementById('btnBgDark');
        if (btnBgLight) btnBgLight.addEventListener('click', () => setBackdrop('light'));
        if (btnBgDark) btnBgDark.addEventListener('click', () => setBackdrop('dark'));

        // Density Compact / Pro
        document.getElementById('btnDensitySimple').addEventListener('click', () => setDensity('simple'));
        document.getElementById('btnDensityPro').addEventListener('click', () => setDensity('pro'));

        // Quick guide button
        document.getElementById('btnOpenGuide').addEventListener('click', () => {
            setToolsMenuOpen(false);
            UI.openGuideModal();
        });
        document.getElementById('btnCloseGuide').addEventListener('click', UI.closeGuideModal);
        document.getElementById('btnCloseGuideBottom').addEventListener('click', UI.closeGuideModal);
        document.getElementById('guideModal').addEventListener('click', (e) => {
            if (e.target.id === 'guideModal') UI.closeGuideModal();
        });

        // Visual Color Picker
        const pickerInput = document.getElementById('quickColorPicker');
        pickerInput.addEventListener('input', (e) => {
            state.pickedHex = e.target.value.toUpperCase();
            document.getElementById('quickPickerSwatch').style.backgroundColor = state.pickedHex;
            document.getElementById('quickPickerHex').textContent = state.pickedHex;
        });

        pickerInput.addEventListener('change', (e) => {
            const hex = e.target.value.toUpperCase();
            state.pickedHex = hex;
            const rgb = hex8ToRgb12(hex);
            const c = jumpLinearToRgb12(rgb.r12, rgb.g12, rgb.b12, true);
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(c);
            } else {
                UI.renderInspectorModal(c, state, getUiHandlers());
            }
        });

        document.getElementById('btnInspectPicked').addEventListener('click', () => {
            setToolsMenuOpen(false);
            const rgb = hex8ToRgb12(state.pickedHex);
            const c = computeBridgeColor(rgb.r12, rgb.g12, rgb.b12, null, state.paper, State.getActiveBits());
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(c);
            } else {
                UI.renderInspectorModal(c, state, getUiHandlers());
            }
        });

        // Smart search (opens Find a color modal)
        document.getElementById('quickSearchForm').addEventListener('submit', (e) => {
            e.preventDefault();
            if (App.ColorSearch) {
                App.ColorSearch.open(document.getElementById('quickSearchInput').value);
                return;
            }
            const q = document.getElementById('quickSearchInput').value;
            handleQuickSearch(q);
        });

        // Random button (jumps to families.html?random=1 when outside catalog pages)
        on('btnRandomColor', 'click', () => {
            setToolsMenuOpen(false);
            if (state.mode === 'tool' || state.mode === 'home') {
                setMode('family', { random: 1 });
                return;
            }
            triggerRandomInspiration();
        });

        // Prev/Next spread pagination buttons (top & bottom)
        document.querySelectorAll('.btn-prev-spread').forEach((btn) => {
            btn.addEventListener('click', () => flipSpread(-1));
        });
        document.querySelectorAll('.btn-next-spread').forEach((btn) => {
            btn.addEventListener('click', () => flipSpread(1));
        });

        // Color family filters
        on('btnBackFamilyHub', 'click', () => {
            if (document.body && document.body.dataset && document.body.dataset.pageFamily) {
                if (App.Routes) App.Routes.navigate('families.html');
                else global.location.href = 'families.html';
                return;
            }
            state.familyView = 'hub';
            refreshAll();
            global.scrollTo({ top: 0, behavior: 'smooth' });
        });
        document.querySelectorAll('#fsBitGroup [data-fs-bit]').forEach((btn) => {
            btn.addEventListener('click', () => setBitMode(btn.dataset.fsBit));
        });
        document.querySelectorAll('#fsPaperGroup [data-fs-paper]').forEach((btn) => {
            btn.addEventListener('click', () => setPaper(btn.dataset.fsPaper));
        });
        on('fsCopyHexBtn', 'click', () => {
            const hexEl = document.getElementById('fsLiveHex');
            if (hexEl) getUiHandlers().onCopy(hexEl.textContent, 'HEX');
        });
        on('fsRandBtn', 'click', () => triggerRandomInspiration());
        on('familySatSlider', 'input', (e) => {
            state.familySat = parseInt(e.target.value, 10);
            document.getElementById('familySatVal').textContent = `${state.familySat}%`;
            UI.renderSpread(state, getUiHandlers());
        });
        on('familySatSlider', 'change', () => State.save());

        on('familyOffsetSlider', 'input', (e) => {
            state.familyOffset = parseInt(e.target.value, 10);
            document.getElementById('familyOffsetVal').textContent = String(state.familyOffset);
            UI.renderSpread(state, getUiHandlers());
        });

        on('familyPageForm', 'submit', (e) => {
            e.preventDefault();
            const val = Math.max(1, parseInt(document.getElementById('familyPageInput').value, 10) || 1);
            state.familyPage = val;
            State.save();
            UI.syncControls(state);
            UI.renderSpread(state, getUiHandlers(), { wave: true });
        });

        // 3 RGB sliders bounded by active bit depth (0..maxVal)
        ['R', 'G', 'B'].forEach((ch) => {
            const slider = document.getElementById(`linSlider${ch}`);
            const input = document.getElementById(`linInput${ch}`);
            if (!slider || !input) return;
            const syncChannel = (rawVal) => {
                const activeBits = State.getActiveBits();
                const profile = getBitProfile(activeBits);
                const vB = Math.min(profile.maxVal, Math.max(0, parseInt(rawVal, 10) || 0));
                const v12 = Math.round((vB * 4095) / profile.maxVal);
                if (ch === 'R') state.linR = v12;
                if (ch === 'G') state.linG = v12;
                if (ch === 'B') state.linB = v12;
                jumpLinearToRgb12(state.linR, state.linG, state.linB, true);
            };
            slider.addEventListener('input', () => syncChannel(slider.value));
            input.addEventListener('change', () => syncChannel(input.value));
        });

        // Step size
        document.querySelectorAll('#linStepBtns .seg-btn').forEach((btn) => {
            btn.addEventListener('click', () => setLinearStep(BigInt(btn.dataset.step)));
        });

        // Jump to page / index within active bit-depth space
        on('linJumpForm', 'submit', (e) => {
            e.preventDefault();
            const raw = document.getElementById('linPageInput').value.replace(/[^\d]/g, '');
            if (!raw) return;
            try {
                const num = BigInt(raw);
                const activeBits = State.getActiveBits();
                const profile = getBitProfile(activeBits);
                const totalPages = Catalog.getTotalLinearPages(state.linStep, activeBits);
                const maxIdx = profile.totalColors - 1n;
                if (num >= 1n && num <= totalPages) {
                    state.linPage = num;
                    UI.syncControls(state);
                    UI.renderSpread(state, getUiHandlers(), { wave: true });
                } else if (num <= maxIdx) {
                    const rgbB = bigIntToRgbBit(num, activeBits);
                    const r12 = Math.round((rgbB.rB * 4095) / profile.maxVal);
                    const g12 = Math.round((rgbB.gB * 4095) / profile.maxVal);
                    const b12 = Math.round((rgbB.bB * 4095) / profile.maxVal);
                    jumpLinearToRgb12(r12, g12, b12, true);
                } else {
                    UI.showToast(App.I18n.t('toast.rangeExceeded', { bits: activeBits, total: profile.shortTotal }), true);
                }
            } catch (err) {
                UI.showToast(App.I18n.t('toast.invalidJump'), true);
            }
        });

        // Inspector modal
        document.getElementById('btnCloseInspector').addEventListener('click', UI.closeInspectorModal);
        document.getElementById('btnCloseInspectorBottom').addEventListener('click', UI.closeInspectorModal);
        document.getElementById('inspectorModal').addEventListener('click', (e) => {
            if (e.target.id === 'inspectorModal') UI.closeInspectorModal();
        });
        document.getElementById('modalPinBtn').addEventListener('click', () => {
            if (!state.activeModalColor) return;
            getUiHandlers().onTogglePin(state.activeModalColor);
        });

        // Side-by-side compare modal & pinned tray
        document.getElementById('btnOpenCompare').addEventListener('click', () => {
            const items = getActiveCollectionItems();
            UI.renderCompareModal(items, state);
        });
        document.getElementById('btnCloseCompare').addEventListener('click', UI.closeCompareModal);

        document.querySelectorAll('.btn-export').forEach((btn) => {
            btn.addEventListener('click', () => {
                const fmt = btn.dataset.format;
                const items = getActiveCollectionItems();
                const res = Exporter.exportSwatches(fmt, items, state.paper, State.getActiveBits());
                UI.showToast(App.I18n.t('toast.exported', { count: res.count, filename: res.filename }));
            });
        });

        document.getElementById('btnClearPins').addEventListener('click', () => {
            State.clearPins();
            refreshAll();
            UI.showToast(App.I18n.t('toast.clearedPins'));
        });

        document.getElementById('btnToggleTray').addEventListener('click', () => {
            state.trayCollapsed = !state.trayCollapsed;
            State.save();
            UI.syncControls(state);
        });

        // Global keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                setToolsMenuOpen(false);
                if (App.ColorSearch) App.ColorSearch.close();
                UI.closeInspectorModal();
                UI.closeCompareModal();
                UI.closeGuideModal();
                return;
            }

            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setToolsMenuOpen(false);
                if (App.ColorSearch) {
                    App.ColorSearch.open();
                    return;
                }
                const searchEl = document.getElementById('quickSearchInput');
                searchEl.focus();
                searchEl.select();
                return;
            }

            const tag = document.activeElement ? document.activeElement.tagName : '';
            const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

            if (e.key === '/' && !isTyping) {
                e.preventDefault();
                setToolsMenuOpen(false);
                if (App.ColorSearch) {
                    App.ColorSearch.open();
                    return;
                }
                const searchEl = document.getElementById('quickSearchInput');
                searchEl.focus();
                searchEl.select();
                return;
            }

            if (!isTyping) {
                const anyModalOpen =
                    (App.ColorSearch && App.ColorSearch.isOpen()) ||
                    document.getElementById('inspectorModal').classList.contains('open') ||
                    document.getElementById('compareModal').classList.contains('open') ||
                    document.getElementById('guideModal').classList.contains('open');
                if (!anyModalOpen) {
                    if (e.code === 'Space' && state.mode === 'tool' && App.ToolsSuite) {
                        if (App.ToolsSuite.handleSpaceShortcut(state, getUiHandlers())) {
                            e.preventDefault();
                            return;
                        }
                    }
                    if (state.mode === 'tool' && App.ToolsSuite) {
                        if (e.key === 'ArrowLeft' && App.ToolsSuite.handleArrowShortcut(-1, state, getUiHandlers())) return;
                        if (e.key === 'ArrowRight' && App.ToolsSuite.handleArrowShortcut(1, state, getUiHandlers())) return;
                    }
                    if (state.mode !== 'tool' && state.mode !== 'home') {
                        if (e.key === 'ArrowLeft') flipSpread(-1);
                        if (e.key === 'ArrowRight') flipSpread(1);
                    }
                }
            }
        });
    }

    // =========================================================================
    // BOOTSTRAP APPLICATION (MULTI-PAGE SHELL + QUERY PARAM HYDRATION)
    // =========================================================================
    global.addEventListener('DOMContentLoaded', () => {
        if (App.PageShell && App.PageShell.mount) {
            App.PageShell.mount();
        }

        State.load();
        if (document.body && document.body.dataset) {
            if (document.body.dataset.pageMode) state.mode = document.body.dataset.pageMode;
            if (document.body.dataset.pageTool) state.activeTool = document.body.dataset.pageTool;
        }

        const params = App.Routes ? App.Routes.readQueryParams() : {};
        const currentFile = App.Routes ? App.Routes.getCurrentFile() : '';

        // Consolidated feature-page hydration
        if (currentFile === 'pt-colors.html' && App.ToolsSuite) {
            state.mode = 'tool';
            state.activeTool = 'pt';
            const ptSrc = params.source || 'graphic';
            App.ToolsSuite.openPtSource(ptSrc, params.code || null);
        } else if (currentFile === 'standards.html' && App.ToolsSuite) {
            state.mode = 'tool';
            if (params.num) {
                state.activeTool = 'ral';
                App.ToolsSuite.openRalDetail(params.num);
            } else if (params.token || params.color) {
                state.activeTool = 'tailwind';
                App.ToolsSuite.openTailwindDetail(params.token || params.color);
            } else if (params.tab === 'tailwind') {
                state.activeTool = 'tailwind';
            } else {
                state.activeTool = 'ral';
            }
        } else if (currentFile === 'converter.html') {
            state.mode = 'tool';
            const allowedConvs = new Set([
                'converter', 'hex-to-rgb', 'rgb-to-hex', 'hex-to-hsl', 'hsl-to-hex',
                'hex-to-oklch', 'oklch-to-hex', 'hex-to-cmyk', 'cmyk-to-hex',
                'hex-to-ral', 'hex-to-pantone', 'hex-to-pt', 'hex-to-tailwind',
                'hex-to-tw', 'hex-to-paint', 'paint-match'
            ]);
            const rawType = params.type || params.tool || '';
            const mappedType = rawType === 'hex-to-pt' ? 'hex-to-pantone'
                : (rawType === 'hex-to-tw' ? 'hex-to-tailwind'
                    : (rawType === 'paint-match' ? 'hex-to-paint' : rawType));
            state.activeTool = allowedConvs.has(mappedType) ? mappedType : 'converter';
        } else if (currentFile === 'tools.html') {
            state.mode = 'tool';
            const allowedTools = new Set([
                'all', 'palettes', 'picker', 'extractor', 'mixer',
                'gradient', 'contrast', 'palette-gen', 'ui-theme',
                'color-wheel', 'mesh-gradient', 'hue-test', 'seasonal-analysis',
                'chart-scales', 'css-filters', 'color-names', 'palette-checker',
                'tailwind-scale'
            ]);
            state.activeTool = allowedTools.has(params.tool) ? params.tool : 'all';
        }

        if (document.body && document.body.dataset && document.body.dataset.pagePtSource && currentFile !== 'pt-colors.html' && App.ToolsSuite) {
            const ptSrc = params.source || document.body.dataset.pagePtSource;
            const isPtDetailPage = document.body.dataset.pagePtDetail === '1';
            const ptCode = params.code || (isPtDetailPage ? (ptSrc === 'standard' ? 'PT 11·0103' : 'PT 101') : null);
            App.ToolsSuite.openPtSource(ptSrc, ptCode);
        }
        if (document.body && document.body.dataset && document.body.dataset.pageRalDetail === '1' && App.ToolsSuite) {
            const ralNum = params.num || '3020';
            App.ToolsSuite.openRalDetail(ralNum);
        }
        if (document.body && document.body.dataset && document.body.dataset.pageTwDetail === '1' && App.ToolsSuite) {
            const twTok = params.token || params.color || 'indigo-500';
            App.ToolsSuite.openTailwindDetail(twTok);
        }
        if (state.mode === 'tool') {
            if (App.ToolsExtended && App.ToolsExtended.isExtendedTool(state.activeTool)) {
                App.ToolsExtended.applyQueryParams(state.activeTool, params);
            } else if (App.ToolsSuite && App.ToolsSuite.applyQueryParams) {
                App.ToolsSuite.applyQueryParams(state.activeTool, params);
            }
        }
        if (state.mode === 'family') {
            const pageFam = document.body && document.body.dataset ? document.body.dataset.pageFamily : '';
            const targetFamId = params.family || pageFam;
            if (targetFamId) {
                const fam = COLOR_FAMILIES.find((f) => f.id === targetFamId);
                if (fam) {
                    state.familyId = fam.id;
                    state.familyPage = fam.defaultPage;
                    state.familyView = 'detail';
                } else {
                    state.familyView = 'hub';
                }
            } else if (params.random === '1') {
                state.familyView = 'detail';
            } else {
                state.familyView = 'hub';
            }
        }

        state.detectedDisplay = detectDisplayBitDepth();
        jumpLinearToRgb12(state.linR, state.linG, state.linB, false);
        bindEvents();
        refreshAll();

        if (state.mode === 'family' && params.random === '1') {
            triggerRandomInspiration();
        }
    });
})(window);
