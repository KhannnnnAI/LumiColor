(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { STORAGE_KEY, MAX_PINS, COLOR_FAMILIES } = App.Constants;

    const state = {
        mode: (document.body && document.body.dataset && document.body.dataset.pageMode) || 'home',
        activeTool: (document.body && document.body.dataset && document.body.dataset.pageTool) || 'converter',
        lang: 'en',              // Active UI language code ('en')
        paper: 'U',              // 'U' (Uncoated paper) | 'C' (Coated paper)
        backdrop: 'dark',        // 'dark' (default dark mode) | 'light' (Light Mode)
        density: 'simple',       // 'simple' (Compact) | 'pro' (Pro view)
        bitMode: 'auto',         // 'auto' | '6' | '8' | '10' | '12'
        detectedDisplay: {
            bits: 8,
            screenColorDepth: 24,
            gamut: 'sRGB',
            isHdr: false,
            summary: 'Current display: 8-bit/channel (24-bit · sRGB)'
        },

        // Popular color families mode
        familyId: 'green',
        familyPage: 140,
        familySat: 72,
        familyOffset: 0,

        // Section 1: PT Graphics & Print (1,762 PT colors)
        gfxFamilyId: 'all',
        gfxPage: 1,

        // Section 2: PT Fashion & Interiors (2,314 PT colors)
        stdFamilyId: 'all',
        stdPage: 1,

        // Free 12-bit spectrum mode (68.7B colors)
        linStep: 16n,
        linPage: 1n,
        linOffset: 0n,
        linR: 1024,
        linG: 2560,
        linB: 1536,

        // Active color in Color Picker
        pickedHex: '#22C55E',

        // Modal & pinned collection
        activeModalColor: null,
        pinnedColors: [],
        trayCollapsed: false
    };

    function load() {
        try {
            const raw = global.localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);

            if (parsed.lang === 'en') state.lang = parsed.lang;
            if (parsed.paper === 'U' || parsed.paper === 'C') state.paper = parsed.paper;
            if (['dark', 'light'].includes(parsed.backdrop)) state.backdrop = parsed.backdrop;
            else state.backdrop = 'dark';
            if (['simple', 'pro'].includes(parsed.density)) state.density = parsed.density;
            if (['auto', '6', '8', '10', '12'].includes(String(parsed.bitMode))) state.bitMode = String(parsed.bitMode);
            if (COLOR_FAMILIES.some((f) => f.id === parsed.familyId)) state.familyId = parsed.familyId;
            if (typeof parsed.familyPage === 'number' && parsed.familyPage >= 1) state.familyPage = Math.floor(parsed.familyPage);
            if (typeof parsed.familySat === 'number' && parsed.familySat >= 25 && parsed.familySat <= 100) state.familySat = parsed.familySat;
            if (parsed.gfxFamilyId === 'all' || COLOR_FAMILIES.some((f) => f.id === parsed.gfxFamilyId)) state.gfxFamilyId = parsed.gfxFamilyId;
            if (typeof parsed.gfxPage === 'number' && parsed.gfxPage >= 1) state.gfxPage = Math.floor(parsed.gfxPage);
            if (parsed.stdFamilyId === 'all' || COLOR_FAMILIES.some((f) => f.id === parsed.stdFamilyId)) state.stdFamilyId = parsed.stdFamilyId;
            if (typeof parsed.stdPage === 'number' && parsed.stdPage >= 1) state.stdPage = Math.floor(parsed.stdPage);
            if (typeof parsed.trayCollapsed === 'boolean') state.trayCollapsed = parsed.trayCollapsed;

            if (Array.isArray(parsed.pinnedColors)) {
                state.pinnedColors = parsed.pinnedColors
                    .filter((p) => typeof p.r12 === 'number' && typeof p.g12 === 'number' && typeof p.b12 === 'number')
                    .slice(0, MAX_PINS)
                    .map((p) => ({
                        r12: Math.min(4095, Math.max(0, Math.round(p.r12))),
                        g12: Math.min(4095, Math.max(0, Math.round(p.g12))),
                        b12: Math.min(4095, Math.max(0, Math.round(p.b12))),
                        codeBase: String(p.codeBase || '12B-0000')
                    }));
            }
        } catch (err) {
            // Ignore if localStorage is blocked
        }
    }

    function save() {
        try {
            const payload = {
                lang: state.lang,
                paper: state.paper,
                backdrop: state.backdrop,
                density: state.density,
                bitMode: state.bitMode,
                familyId: state.familyId,
                familyPage: state.familyPage,
                familySat: state.familySat,
                gfxFamilyId: state.gfxFamilyId,
                gfxPage: state.gfxPage,
                stdFamilyId: state.stdFamilyId,
                stdPage: state.stdPage,
                trayCollapsed: state.trayCollapsed,
                pinnedColors: state.pinnedColors
            };
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch (err) {
            // Ignore if localStorage cannot be written
        }
    }

    function isPinned(r12, g12, b12) {
        return state.pinnedColors.some((p) => p.r12 === r12 && p.g12 === g12 && p.b12 === b12);
    }

    function togglePin(cData) {
        const idx = state.pinnedColors.findIndex(
            (p) => p.r12 === cData.r12 && p.g12 === cData.g12 && p.b12 === cData.b12
        );
        if (idx >= 0) {
            state.pinnedColors.splice(idx, 1);
            save();
            return { action: 'removed', codeBase: cData.codeBase };
        }
        if (state.pinnedColors.length >= MAX_PINS) {
            return { action: 'full', max: MAX_PINS };
        }
        state.pinnedColors.push({
            r12: cData.r12,
            g12: cData.g12,
            b12: cData.b12,
            codeBase: cData.codeBase
        });
        save();
        return { action: 'added', codeBase: cData.codeBase };
    }

    function getActiveBits() {
        if (state.bitMode === 'auto') {
            return state.detectedDisplay ? state.detectedDisplay.bits : 8;
        }
        return parseInt(state.bitMode, 10) || 8;
    }

    function clearPins() {
        state.pinnedColors = [];
        save();
    }

    App.State = {
        data: state,
        load,
        save,
        getActiveBits,
        isPinned,
        togglePin,
        clearPins
    };
})(window);
