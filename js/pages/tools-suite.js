(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const {
        hexToRgb8,
        rgb8ToHex,
        hex8ToRgb12,
        rgb12ToHsl,
        hslToRgb12,
        srgbToOklch,
        oklchToSrgb,
        rgb8ToCmyk,
        cmykToRgb8,
        hsvToRgb8,
        rgb8ToHsv,
        getRelativeLuminance,
        calcContrastRatio,
        computeBridgeColor,
        normalizeText
    } = App.ColorMath;

    const BOOKMARK_KEY = 'lumi_converter_bookmarks_v1';
    const PICKER_RECENT_KEY = 'lumi_picker_recent_v1';
    const EXTRACTOR_RECENT_KEY = 'lumi_extractor_recent_v1';
    const PALGEN_RECENT_KEY = 'lumi_palgen_recent_v1';
    const PALGEN_SAVED_KEY = 'lumi_palgen_saved_v1';
    const MIXER_RECENT_KEY = 'lumi_mixer_recent_v1';
    const CONVERTER_RECENT_KEY = 'lumi_converter_recent_v1';
    const GRAD_RECENT_KEY = 'lumi_gradient_recent_v1';
    const THEME_RECENT_KEY = 'lumi_uitheme_recent_v1';
    const CONTRAST_RECENT_KEY = 'lumi_contrast_recent_v1';

    function loadPalList(key, limit) {
        try {
            const raw = global.localStorage.getItem(key);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr
                    .filter((item) => item && Array.isArray(item.colors) && item.colors.length >= 2)
                    .slice(0, limit);
            }
            return [];
        } catch (err) {
            return [];
        }
    }

    function savePalList(key, list, limit) {
        try {
            global.localStorage.setItem(key, JSON.stringify((list || []).slice(0, limit)));
        } catch (err) { /* ignore */ }
    }

    function loadExtractorRecent() {
        try {
            const raw = global.localStorage.getItem(EXTRACTOR_RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr
                    .filter((item) => item && Array.isArray(item.colors) && item.colors.length >= 2)
                    .slice(0, 10);
            }
            return [];
        } catch (err) {
            return [];
        }
    }

    function saveExtractorRecent(list) {
        try {
            global.localStorage.setItem(EXTRACTOR_RECENT_KEY, JSON.stringify((list || []).slice(0, 10)));
        } catch (err) { /* ignore */ }
    }

    function loadPickerRecent() {
        try {
            const raw = global.localStorage.getItem(PICKER_RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr.filter((x) => typeof x === 'string' && /^#[0-9A-Fa-f]{6}$/.test(x)).slice(0, 16);
            }
            return [];
        } catch (err) {
            return [];
        }
    }

    function savePickerRecent(list) {
        try {
            global.localStorage.setItem(PICKER_RECENT_KEY, JSON.stringify(list.slice(0, 16)));
        } catch (err) { /* ignore */ }
    }

    // Trạng thái nội bộ cho từng công cụ (giữ nguyên khi người dùng qua lại)
    const toolState = {
        ralGroup: 'all',
        ralQuery: '',
        ralView: 'grid', // 'grid' | 'list'
        ralMatcherOpen: false,
        ralMatchHex: '#3B82F6',
        ralDetailNum: null,
        ralSceneIdx: 0,      // 0: Courtyard | 1: Interior | 2: Facade
        ralSceneLight: 0,    // -35..+35
        ralCompareOn: false,
        // Trạng thái trang PT Colors (Swiss Print Directory)
        ptSource: 'graphic', // 'graphic' | 'standard' | 'coty'
        ptFilter: 'all',     // 'all' | 'coty' | familyId
        ptQuery: '',
        ptPage: 1,
        ptCompact: false,
        ptMatcherOpen: false,
        ptMatchHex: '#F93822',
        ptDetailCode: null,
        ptSecondInkCode: 'PT Reflex Blue',
        ptPlateOffset: 0,
        ptPlateAngle: 0,
        ptInks: [
            { label: 'Bright Red C', code: 'PT Bright Red', hex: '#F93822' },
            { label: 'Blue 072 C',   code: 'PT Blue 072',   hex: '#10069F' },
            { label: 'Yellow C',     code: 'PT Yellow',     hex: '#FEDD00' }
        ],
        twQuery: '',
        twCopyMode: 'hex', // 'hex' | 'token' | 'class'
        twDetailToken: null,
        twSnippetTab: 'v4', // 'v4' | 'v3' | 'css' | 'classes'
        twPreviewMode: 'dark', // 'dark' | 'light'
        pickerHex: '#2F56F0',
        pickerH: 228,
        pickerS: 0.80,
        pickerV: 0.94,
        pickerRecent: loadPickerRecent(),
        extractorColors: [],
        extractorPreviewUrl: '',
        extractorCount: 5,
        extractorLabel: 'Prism lake',
        extractorSampleId: 'prism-lake',
        extractorPinsVisible: true,
        extractorActiveIdx: 0,
        extractorExpandedIdx: -1,
        extractorRecent: loadExtractorRecent(),
        converterId: 'hex-to-ral',
        converterHex: '#3A8766',
        converterRgb: { r: 58, g: 135, b: 102 },
        converterHsl: { h: 154, s: 40, l: 38 },
        converterOklch: { L: 0.572, C: 0.093, H: 163.2 },
        converterCmyk: { c: 57, m: 0, y: 24, k: 47 },
        converterMode: 'one', // 'one' | 'batch'
        converterBatchText: '#3A8766\n#192BDB\n#FF8522\n#F3409F\n#E5A509',
        converterRecent: loadPalList(CONVERTER_RECENT_KEY, 12),
        converterPanelOpen: false,
        converterView: 'hub', // 'hub' | 'hex-to-rgb' | 'rgb-to-hex' | 'hex-to-hsl' | 'hsl-to-hex' | 'hex-to-oklch' | 'oklch-to-hex' | 'hex-to-cmyk' | 'cmyk-to-hex' | 'hex-to-ral' | 'hex-to-pantone' | 'hex-to-tailwind' | 'hex-to-paint'
        bookmarks: loadBookmarks(),
        gradType: 'linear',
        gradAngle: 120,
        gradBlend: 'oklab', // 'oklab' | 'oklch' | 'srgb' | 'hsl'
        gradCompareSrgb: false,
        gradExportTab: 'css', // 'css' | 'tailwind' | 'svg'
        gradStops: [
            { color: '#09EAEC', pos: 0 },
            { color: '#A855F7', pos: 50 },
            { color: '#FE667B', pos: 100 }
        ],
        gradRecent: loadPalList(GRAD_RECENT_KEY, 12),
        contrastFg: '#FFFFFF',
        contrastBg: '#4F46E5',
        contrastWord: 'Form',
        contrastSample: 'A quick brown fox jumps over the lazy dog.',
        contrastFont: 'Georgia',
        contrastSize: 18,
        contrastWeight: 500,
        contrastBadgeFmt: 'markdown', // 'markdown' | 'html'
        contrastPrev: null,
        contrastRecent: loadPalList(CONTRAST_RECENT_KEY, 12),
        palHarmony: 'editorial',
        palPattern: 'blocks', // 'blocks' | 'ribbons' | 'strips'
        palPatternSeed: 202607,
        palUndoStack: [],
        palRecent: loadPalList(PALGEN_RECENT_KEY, 14),
        palSaved: loadPalList(PALGEN_SAVED_KEY, 40),
        palSlots: [
            { hex: '#14133A', locked: false },
            { hex: '#0A091E', locked: false },
            { hex: '#0F0D2B', locked: false },
            { hex: '#221948', locked: false },
            { hex: '#7C3050', locked: false },
            { hex: '#12688A', locked: false },
            { hex: '#F3409F', locked: false },
            { hex: '#E5A509', locked: false }
        ],
        themePrimary: '#4F46E5',
        themeAccent: '#7C3AED',
        themeMode: 'split', // 'light' | 'split' | 'dark'
        themeDemo: 'workspace', // 'workspace' | 'storefront' | 'inbox' | 'player'
        themeVision: 'normal', // 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'
        themeNeutral: 'tinted', // 'tinted' | 'gray'
        themeRadius: '0.5', // '0' | '0.375' | '0.5' | '0.75' | '1.0'
        themeExportTab: 'shadcn-oklch',
        themeRecent: loadPalList(THEME_RECENT_KEY, 12),
        mixerA: '#192BDB',
        mixerB: '#FF8522',
        mixerRatio: 42, // % of color B (so A = 58%, B = 42%)
        mixerSpace: 'srgb', // 'oklch' | 'srgb' | 'hsl'
        mixerSteps: 7,
        mixerWaveSeed: 1,
        mixerRecent: loadPalList(MIXER_RECENT_KEY, 12)
    };

    function loadBookmarks() {
        try {
            const raw = global.localStorage.getItem(BOOKMARK_KEY);
            return raw ? JSON.parse(raw) : ['hex-to-ral', 'hex-to-oklch'];
        } catch (err) {
            return [];
        }
    }

    function saveBookmarks() {
        try {
            global.localStorage.setItem(BOOKMARK_KEY, JSON.stringify(toolState.bookmarks));
        } catch (err) { /* ignore */ }
    }

    // SVG Icons tinh xảo giống ảnh mẫu (Quạt màu RAL, Thùng sơn Paint/PT, Lăng kính 3D cầu vồng)
    const ICON_FAN = `
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
            <g transform="translate(8,38)">
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#FF3B30" transform="rotate(-12)"/>
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#FF8A00" transform="rotate(6)"/>
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#EC4899" transform="rotate(24)"/>
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#6366F1" transform="rotate(42)"/>
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#06B6D4" transform="rotate(60)"/>
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#22C55E" transform="rotate(76)"/>
                <rect x="-4" y="-31" width="12" height="32" rx="3" fill="#FACC15" transform="rotate(90)"/>
                <circle cx="2" cy="-2" r="2.6" fill="#E4E4E7" stroke="#27272A" stroke-width="1"/>
            </g>
        </svg>`;

    const ICON_PAINT = `
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
            <defs>
                <linearGradient id="canMetal" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#52525B"/>
                    <stop offset="35%" stop-color="#E4E4E7"/>
                    <stop offset="65%" stop-color="#71717A"/>
                    <stop offset="100%" stop-color="#3F3F46"/>
                </linearGradient>
                <linearGradient id="paintTop" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#818CF8"/>
                    <stop offset="100%" stop-color="#4F46E5"/>
                </linearGradient>
            </defs>
            <path d="M11 16v21c0 3.2 5.8 5.5 13 5.5s13-2.3 13-5.5V16H11z" fill="url(#canMetal)"/>
            <ellipse cx="24" cy="16" rx="13" ry="5" fill="#D4D4D8" stroke="#52525B" stroke-width="1"/>
            <ellipse cx="24" cy="16" rx="10.2" ry="3.5" fill="url(#paintTop)"/>
            <path d="M10 17c-2.5 5 1 12 14 12s16.5-7 14-12" fill="none" stroke="#A1A1AA" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M27 19c1.2 1.8 1.4 5.2 0.3 6.2-1 0.9-2.2-0.4-2.1-2.5 0.1-1.6-0.4-2.7-1.2-3.4z" fill="#6366F1"/>
        </svg>`;

    const ICON_PRISM = `
        <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
            <defs>
                <linearGradient id="prismGlass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.92"/>
                    <stop offset="45%" stop-color="#A1A1AA" stop-opacity="0.35"/>
                    <stop offset="100%" stop-color="#18181B" stop-opacity="0.85"/>
                </linearGradient>
                <linearGradient id="prismSpec" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#EF4444"/>
                    <stop offset="22%" stop-color="#F59E0B"/>
                    <stop offset="45%" stop-color="#22C55E"/>
                    <stop offset="70%" stop-color="#06B6D4"/>
                    <stop offset="100%" stop-color="#8B5CF6"/>
                </linearGradient>
            </defs>
            <polygon points="24,6 6,38 42,38" fill="url(#prismGlass)" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/>
            <polygon points="24,11 12,35 36,35" fill="url(#prismSpec)" opacity="0.72"/>
            <polygon points="24,6 24,38 42,38" fill="rgba(255,255,255,0.12)"/>
            <line x1="24" y1="6" x2="17" y2="38" stroke="rgba(255,255,255,0.5)" stroke-width="1"/>
            <polygon points="24,18 16,33 32,33" fill="rgba(255,255,255,0.22)"/>
        </svg>`;

    const ICON_BOOKMARK = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>
        </svg>`;

    const CONVERTER_DEFS = [
        { id: 'hex-to-ral',   title: 'HEX to RAL',   desc: 'Match any HEX code to the closest European RAL Classic paint standard.', icon: ICON_FAN },
        { id: 'hex-to-paint', title: 'HEX to Paint / PT', desc: 'Find the nearest PT Graphics, PT Interiors, RAL & Tailwind codes from HEX.', icon: ICON_PAINT },
        { id: 'hex-to-rgb',   title: 'HEX to RGB',   desc: 'Convert 6-digit or 3-digit HEX codes into 3 RGB color channels.', icon: ICON_PRISM },
        { id: 'rgb-to-hex',   title: 'RGB to HEX',   desc: 'Convert Red (R), Green (G), and Blue (B) values into a CSS HEX code.', icon: ICON_PRISM },
        { id: 'hex-to-hsl',   title: 'HEX to HSL',   desc: 'Convert HEX into Hue, Saturation, and Lightness coordinates.', icon: ICON_PRISM },
        { id: 'hsl-to-hex',   title: 'HSL to HEX',   desc: 'Convert HSL coordinates back into an exact HEX color instantly.', icon: ICON_PRISM },
        { id: 'hex-to-oklch', title: 'HEX to OKLCH', desc: 'Convert sRGB HEX into the modern perceptual CSS OKLCH color space.', icon: ICON_PRISM },
        { id: 'oklch-to-hex', title: 'OKLCH to HEX', desc: 'Convert OKLCH Lightness (L), Chroma (C), and Hue (H) back to HEX.', icon: ICON_PRISM },
        { id: 'hex-to-cmyk',  title: 'HEX to CMYK',  desc: 'Estimate 4-color CMYK ink percentages and simulate print output from HEX.', icon: ICON_PRISM },
        { id: 'cmyk-to-hex',  title: 'CMYK to HEX',  desc: 'Preview the equivalent sRGB HEX color from CMYK ink percentages.', icon: ICON_PRISM }
    ];

    const TOOL_META = {
        ral:          { title: 'RAL Classic Chart', sub: '216 European industrial & architectural paint codes (RAL 1000 – 9023)' },
        tailwind:     { title: 'Tailwind CSS Colors', sub: '22 color families × 11 shades (50 – 950) — click any swatch to copy' },
        flags:        { title: 'Flag Atlas', sub: 'All 195 sovereign national flags on an interactive 3D dotted globe' },
        palettes:     { title: 'Palette Library', sub: 'Curated color palettes for UI, branding, fashion & print' },
        picker:       { title: 'Color Picker Studio', sub: 'Visual 2D picker with live HEX / RGB / HSL / OKLCH / CMYK and closest matches' },
        extractor:    { title: 'Image Color Extractor', sub: 'Upload, drag & drop, or paste an image (Ctrl+V) to extract dominant colors with K-Means' },
        converter:    { title: 'Color Converter', sub: 'Multi-standard converter: RAL, PT/Paint, RGB, HSL, OKLCH & CMYK' },
        'hex-to-rgb': { title: 'HEX to RGB Converter', sub: 'Two-way HEX ↔ RGB conversion with additive RGB Venn diagram' },
        'rgb-to-hex': { title: 'RGB to HEX Converter', sub: 'Two-way RGB ↔ HEX conversion with additive RGB Venn diagram' },
        'hex-to-hsl': { title: 'HEX to HSL Converter', sub: 'Two-way HEX ↔ HSL conversion with interactive Hue wheel' },
        'hsl-to-hex': { title: 'HSL to HEX Converter', sub: 'Two-way HSL ↔ HEX conversion with interactive Hue wheel' },
        'hex-to-oklch': { title: 'HEX to OKLCH Converter', sub: 'Two-way HEX ↔ OKLCH conversion with 39-bar perceptual spectrum' },
        'oklch-to-hex': { title: 'OKLCH to HEX Converter', sub: 'Two-way OKLCH ↔ HEX conversion with 39-bar perceptual spectrum' },
        'hex-to-cmyk':  { title: 'HEX to CMYK Converter', sub: 'Convert HEX to 4-color CMYK ink percentages with halftone preview' },
        'cmyk-to-hex':  { title: 'CMYK to HEX Converter', sub: 'Convert 4-color CMYK ink percentages back to HEX with halftone preview' },
        'hex-to-ral':     { title: 'HEX to RAL Classic Match', sub: 'Find the top 5 closest European RAL Classic paint codes' },
        'hex-to-pantone': { title: 'HEX to Pantone Match', sub: 'Find the top 6 closest Pantone Solid Coated & Color of the Year codes via OKLab' },
        'hex-to-tailwind': { title: 'HEX to Tailwind Match', sub: 'Find the top 6 closest Tailwind CSS color tokens via OKLab ΔE' },
        'hex-to-paint': { title: 'HEX to Paint Match', sub: 'Find the top 6 closest paint colors across 5,888 Dulux, KOVA, MyKolor, JYMEC, Nippon & Expo swatches' },
        mixer:        { title: 'Color Mixer', sub: 'Blend two colors across OKLCH, sRGB & HSL with live gradient ramp' },
        gradient:     { title: 'Gradient Generator', sub: 'Create multi-stop CSS Linear, Radial & Conic gradients with one-click copy' },
        contrast:     { title: 'Contrast Checker', sub: 'Test text & background readability under WCAG 2.1 AA / AAA' },
        'palette-gen':{ title: 'Palette Generator', sub: 'Generate harmonious 5-color palettes — lock swatches & press Space to shuffle' },
        'ui-theme':   { title: 'UI Theme Generator', sub: 'Generate Dark / Light design tokens with live dashboard previews' },
        all:          { title: 'All Tools — LUMI COLORS', sub: 'Complete directory of standard color charts and creative studio tools' }
    };

    const QUICK_TABS = [
        { id: 'ral', label: 'RAL Chart' },
        { id: 'tailwind', label: 'Tailwind' },
        { id: 'picker', label: 'Color Picker' },
        { id: 'extractor', label: 'Image Extractor' },
        { id: 'converter', label: 'Converter' },
        { id: 'mixer', label: 'Color Mixer' },
        { id: 'gradient', label: 'Gradient' },
        { id: 'contrast', label: 'Contrast' },
        { id: 'palette-gen', label: 'Palette Gen' },
        { id: 'ui-theme', label: 'UI Theme' }
    ];

    function makeBridgeFromHex(hex, codeBase, state, toneVi) {
        const rgb12 = hex8ToRgb12(hex);
        const c = computeBridgeColor(rgb12.r12, rgb12.g12, rgb12.b12, codeBase || null, state.paper, App.State.getActiveBits());
        if (toneVi) c.toneVi = toneVi;
        if (codeBase) c.isStandardRef = true;
        return c;
    }

    function getTextColorOnHex(hex) {
        const rgb = hexToRgb8(hex);
        if (!rgb) return '#FFFFFF';
        const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        return lum > 0.34 ? '#09090B' : '#FFFFFF';
    }

    function syncConverterFromHex(hex) {
        const rgb = hexToRgb8(hex);
        if (!rgb) return false;
        const cleanHex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
        toolState.converterHex = cleanHex;
        toolState.converterRgb = { r: rgb.r, g: rgb.g, b: rgb.b };
        const rgb12 = hex8ToRgb12(cleanHex);
        const hsl = rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
        toolState.converterHsl = { h: Math.round(hsl.h), s: Math.round(hsl.s * 100), l: Math.round(hsl.l * 100) };
        const oklch = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        toolState.converterOklch = {
            L: Number(oklch.L.toFixed(3)),
            C: Number(oklch.C.toFixed(3)),
            H: Number(oklch.H.toFixed(1))
        };
        const cmykStd = rgb8ToCmyk(rgb.r, rgb.g, rgb.b);
        toolState.converterCmyk = { c: cmykStd.c, m: cmykStd.m, y: cmykStd.y, k: cmykStd.k };
        return true;
    }

    // =========================================================================
    // ĐIỂM RENDER CHÍNH CHO WORKSPACE CÔNG CỤ
    // =========================================================================
    function render(state, handlers) {
        const host = document.getElementById('toolsWorkspaceContent');
        if (!host) return;
        renderToolHost(host, state, handlers);
        if (App.Motion) {
            App.Motion.observe(host);
        }
    }

    function renderToolHost(host, state, handlers) {
        const activeTool = state.activeTool || 'converter';
        const meta = TOOL_META[activeTool] || TOOL_META.all;

        // Trang RAL Classic & PT Colors sử dụng Hero Banner toàn trang theo thiết kế mẫu
        if (activeTool === 'ral') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount ral-page-shell"></div>`;
            renderRalChart(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'pt') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount pt-page-shell"></div>`;
            renderPtColorsPage(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'picker') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount pk-page-shell"></div>`;
            renderColorPicker(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'extractor') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount ex-page-shell"></div>`;
            renderImageExtractor(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'palette-gen') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount pg-page-shell"></div>`;
            renderPaletteGenerator(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'mixer') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount mx-page-shell"></div>`;
            renderColorMixer(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'gradient') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount gr-page-shell"></div>`;
            renderGradientGenerator(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'ui-theme') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount ut-page-shell"></div>`;
            renderUiThemeGenerator(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'contrast') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cc-page-shell"></div>`;
            renderContrastChecker(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'tailwind') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount tw-page-shell"></div>`;
            renderTailwindChart(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'converter') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderColorConverter(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-rgb') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToRgbStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'rgb-to-hex') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderRgbToHexStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-hsl') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToHslStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hsl-to-hex') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHslToHexStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-oklch') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToOklchStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'oklch-to-hex') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderOklchToHexStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-cmyk') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToCmykStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'cmyk-to-hex') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderCmykToHexStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-ral') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToRalStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-pantone' || activeTool === 'hex-to-pt') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToPantoneStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-tailwind' || activeTool === 'hex-to-tw') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToTailwindStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }
        if (activeTool === 'hex-to-paint' || activeTool === 'paint-match') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount cv-page-shell"></div>`;
            renderHexToPaintStudio(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }

        if (activeTool === 'palettes') {
            host.innerHTML = `<div id="toolBodyMount" class="tool-body-mount palx-page-shell"></div>`;
            renderPaletteLibrary(document.getElementById('toolBodyMount'), state, handlers);
            return;
        }

        const tabsHtml = QUICK_TABS.map((t) =>
            `<button type="button" class="tool-tab-pill ${t.id === activeTool ? 'active' : ''}" data-open-tool="${t.id}">${t.label}</button>`
        ).join('');

        host.innerHTML = `
            <div class="tool-header-bar">
                <div>
                    <h2 class="tool-main-title">${meta.title}</h2>
                    <p class="tool-main-sub">${meta.sub}</p>
                </div>
                <div class="tool-tabs-row">${tabsHtml}</div>
            </div>
            <div id="toolBodyMount" class="tool-body-mount"></div>
        `;

        host.querySelectorAll('[data-open-tool]').forEach((btn) => {
            btn.addEventListener('click', () => handlers.onOpenTool(btn.dataset.openTool));
        });

        const mount = document.getElementById('toolBodyMount');
        switch (activeTool) {
            case 'ral':          renderRalChart(mount, state, handlers); break;
            case 'tailwind':     renderTailwindChart(mount, state, handlers); break;
            case 'palettes':     renderPaletteLibrary(mount, state, handlers); break;
            case 'picker':       renderColorPicker(mount, state, handlers); break;
            case 'extractor':    renderImageExtractor(mount, state, handlers); break;
            case 'converter':    renderColorConverter(mount, state, handlers); break;
            case 'mixer':        renderColorMixer(mount, state, handlers); break;
            case 'gradient':     renderGradientGenerator(mount, state, handlers); break;
            case 'contrast':     renderContrastChecker(mount, state, handlers); break;
            case 'palette-gen':  renderPaletteGenerator(mount, state, handlers); break;
            case 'ui-theme':     renderUiThemeGenerator(mount, state, handlers); break;
            default:             renderAllToolsHub(mount, state, handlers); break;
        }
    }

    // =========================================================================
    // 1. RAL CLASSIC CHART (QUẠT MÀU VÒNG 24 LÁ ĐỒNG BỘ 100% TỪ RAL_ITEMS)
    // =========================================================================
    const RAL_FAN_SPEC = [
        { num: '7016', angle: -71 },
        { num: '7035', angle: -64.55 },
        { num: '6019', angle: -58.1 },
        { num: '6039', angle: -51.65 },
        { num: '6018', angle: -45.2 },
        { num: '6037', angle: -38.75 },
        { num: '6024', angle: -32.3 },
        { num: '6026', angle: -25.85 },
        { num: '6027', angle: -19.4 },
        { num: '5018', angle: -12.95 },
        { num: '5012', angle: -6.5 },
        { num: '5017', angle: -0.05 },
        { num: '5005', angle: 6.4 },
        { num: '4005', angle: 12.85 },
        { num: '4003', angle: 19.3 },
        { num: '3015', angle: 25.75 },
        { num: '3017', angle: 32.2 },
        { num: '3003', angle: 38.65 },
        { num: '3020', angle: 45.1 },
        { num: '2004', angle: 51.55 },
        { num: '2003', angle: 58 },
        { num: '1028', angle: 64.45 },
        { num: '1023', angle: 70.9 },
        { num: '1018', angle: 77.35, isTop: true }
    ];

    function buildRalHeroFanHtml() {
        const items = App.RalTailwind.RAL_ITEMS;
        const leavesHtml = RAL_FAN_SPEC.map((spec, idx) => {
            const it = items.find((x) => x.num === spec.num) || items[0];
            const printInk = getTextColorOnHex(it.hex);
            return `
            <button
                type="button"
                class="rc-leaf ${spec.isTop ? 'rc-leaf-top' : ''}"
                data-fan-ral="${it.num}"
                data-leaf-idx="${idx}"
                data-legend="${it.code} · ${it.name}"
                aria-label="${it.code} ${it.name}"
                style="--leaf-i: ${idx}; --angle: ${spec.angle}deg; --paint: ${it.hex}; --print: ${printInk}; --tilt: 0deg;"
            >
                ${spec.isTop ? `<span class="rc-cover-plate"><span class="rc-cover-brand"><strong>RAL</strong> Classic</span></span>` : ''}
                <span class="rc-leaf-num">${it.num}</span>
            </button>`;
        }).join('');

        return `
            <div class="rc-fan-stage">
                <div id="rcFanDeck" class="rc-fan" role="group" aria-label="RAL Classic 24-card fan deck">
                    ${leavesHtml}
                    <span class="rc-rivet" aria-hidden="true"></span>
                </div>
                <div id="rcFanLegend" class="rc-fan-legend" aria-live="polite"></div>
            </div>
        `;
    }

    function renderRalChart(mount, state, handlers) {
        const { RAL_GROUPS, RAL_ITEMS, findNearestRal } = App.RalTailwind;

        const getGroupShort = (g) => g.short;
        const getGroupTitle = (g) => g.title;

        const COPY_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

        const getRalUrl = (num) => {
            const clean = String(num || '3020').replace(/^ral\s*/i, '').trim();
            if (App.Routes && App.Routes.getUrlForRalColor) {
                return App.Routes.getUrlForRalColor(clean);
            }
            return `standards.html?tab=ral&num=${encodeURIComponent(clean)}`;
        };

        const goToRalPage = (num) => {
            const targetUrl = getRalUrl(num);
            if (App.Routes && App.Routes.navigate) App.Routes.navigate(targetUrl);
            else global.location.href = targetUrl;
        };

        const isStandaloneRalDetail = Boolean(document.body && document.body.dataset && document.body.dataset.pageRalDetail === '1');

        const showRalDetail = (num) => {
            const cleanNum = String(num || '3020').replace(/^ral\s*/i, '').trim();
            toolState.ralDetailNum = cleanNum;
            toolState.ralSceneLight = 0;
            toolState.ralCompareOn = false;
            renderRalDetailPage(mount, cleanNum, state, handlers, {
                getGroupShort,
                COPY_SVG,
                onBackToChart: (groupId) => {
                    const qs = groupId && groupId !== 'all' ? `?group=${encodeURIComponent(groupId)}` : '';
                    global.location.href = `standards.html?tab=ral${qs ? "&" + qs.slice(1) : ""}`;
                },
                onNavigateRal: (nextNum) => {
                    goToRalPage(nextNum);
                }
            });
            global.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const openDetailByNum = (num) => {
            if (!isStandaloneRalDetail) {
                goToRalPage(num);
                return;
            }
            showRalDetail(num);
        };

        // Nếu đang xem trang chi tiết của 1 mã RAL cụ thể
        if (toolState.ralDetailNum) {
            showRalDetail(toolState.ralDetailNum);
            return;
        }

        const renderFullPage = () => {
            mount.innerHTML = `
                <!-- Hero Banner RAL Classic kèm Quạt màu 3D -->
                <div class="ral-hero-banner">
                    <div class="ral-hero-left">
                        <div class="ral-hero-eyebrow">
                            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                                <rect x="3" y="3" width="6" height="14" rx="1.2"/>
                                <path d="M9 5l5.5 1.5-2.8 10.5L9 16"/>
                                <path d="M13 10l4 2.8-3.8 4.2"/>
                            </svg>
                            <span>PAINT &amp; COATINGS</span>
                        </div>
                        <h1 class="ral-hero-title">RAL Classic</h1>
                        <p class="ral-hero-sub">${RAL_ITEMS.length} colors across 9 families</p>
                        <div class="ral-hero-actions">
                            <button id="ralMatchColorBtn" type="button" class="ral-btn-white">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 22l5-1 12-12a2.8 2.8 0 0 0-4-4L3 17l-1 5z"/>
                                    <path d="M13 7l4 4"/>
                                </svg>
                                <span>Match a color</span>
                            </button>
                            <button id="ralRandomBtn" type="button" class="ral-btn-ghost">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>
                                </svg>
                                <span>Random</span>
                            </button>
                        </div>
                    </div>
                    <div class="ral-hero-fan-wrap">
                        ${buildRalHeroFanHtml()}
                    </div>
                </div>

                <!-- Khay Match a color mở nhanh khi bấm nút trên Hero -->
                <div id="ralMatcherDrawer" class="ral-matcher-drawer ${toolState.ralMatcherOpen ? '' : 'hidden'}"></div>

                <!-- Thanh tìm kiếm + lọc 9 nhóm màu chấm tròn + nút Grid/List -->
                <div class="ral-filter-bar">
                    <div class="ral-search-box">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/>
                        </svg>
                        <input id="ralFilterInput" type="text" class="ral-search-input" placeholder="Code, name or HEX" value="${toolState.ralQuery}" autocomplete="off">
                    </div>

                    <div id="ralGroupStrip" class="ral-group-strip" role="tablist"></div>

                    <div class="ral-view-toggle" role="group" aria-label="Grid or list view mode">
                        <button id="ralViewGridBtn" type="button" class="ral-view-btn ${toolState.ralView === 'grid' ? 'active' : ''}" title="6-column grid view" aria-label="Grid view">
                            <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6">
                                <rect x="2" y="2" width="5.5" height="5.5" rx="1.2"/>
                                <rect x="10.5" y="2" width="5.5" height="5.5" rx="1.2"/>
                                <rect x="2" y="10.5" width="5.5" height="5.5" rx="1.2"/>
                                <rect x="10.5" y="10.5" width="5.5" height="5.5" rx="1.2"/>
                            </svg>
                        </button>
                        <button id="ralViewListBtn" type="button" class="ral-view-btn ${toolState.ralView === 'list' ? 'active' : ''}" title="List view" aria-label="List view">
                            <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
                                <path d="M3 5.5h12M3 9h12M3 12.5h12"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <!-- Các nhóm màu RAL Classic (Yellow & Beige, Orange, Red...) -->
                <div id="ralSectionsMount" class="ral-sections-mount"></div>
            `;

            // Hiệu ứng quạt xòe mượt (--tilt) & bấm trực tiếp lên lá quạt Hero để mở chi tiết màu
            const fanDeck = document.getElementById('rcFanDeck');
            const fanLegend = document.getElementById('rcFanLegend');
            const fanLeaves = fanDeck ? Array.from(fanDeck.querySelectorAll('.rc-leaf')) : [];

            const applyFanTilt = (hoverIdx) => {
                fanLeaves.forEach((leaf, idx) => {
                    if (hoverIdx < 0) {
                        leaf.style.setProperty('--tilt', '0deg');
                        leaf.classList.remove('is-hovered');
                        return;
                    }
                    const diff = idx - hoverIdx;
                    if (diff === 0) {
                        leaf.style.setProperty('--tilt', '0deg');
                        leaf.classList.add('is-hovered');
                    } else {
                        leaf.classList.remove('is-hovered');
                        const sign = diff < 0 ? -1 : 1;
                        const spread = Math.max(0, 4.5 - Math.abs(diff) * 0.55);
                        leaf.style.setProperty('--tilt', `${(sign * spread).toFixed(2)}deg`);
                    }
                });
            };

            fanLeaves.forEach((leaf, idx) => {
                leaf.addEventListener('mouseenter', () => {
                    applyFanTilt(idx);
                    if (fanLegend) fanLegend.textContent = leaf.dataset.legend || '';
                });
                leaf.addEventListener('click', () => {
                    const num = leaf.dataset.fanRal;
                    if (RAL_ITEMS.some((x) => x.num === num)) openDetailByNum(num);
                });
            });

            if (fanDeck) {
                fanDeck.addEventListener('mouseleave', () => {
                    applyFanTilt(-1);
                    if (fanLegend) fanLegend.textContent = '';
                });
            }

            // Nút Match a color
            document.getElementById('ralMatchColorBtn').addEventListener('click', () => {
                toolState.ralMatcherOpen = !toolState.ralMatcherOpen;
                renderMatcherDrawer();
            });

            // Nút Random -> mở trang chi tiết ngẫu nhiên của 1 màu RAL
            document.getElementById('ralRandomBtn').addEventListener('click', () => {
                const randItem = RAL_ITEMS[Math.floor(Math.random() * RAL_ITEMS.length)];
                openDetailByNum(randItem.num);
            });

            // Grid / List toggle
            document.getElementById('ralViewGridBtn').addEventListener('click', () => {
                toolState.ralView = 'grid';
                document.getElementById('ralViewGridBtn').classList.add('active');
                document.getElementById('ralViewListBtn').classList.remove('active');
                renderSections();
            });
            document.getElementById('ralViewListBtn').addEventListener('click', () => {
                toolState.ralView = 'list';
                document.getElementById('ralViewListBtn').classList.add('active');
                document.getElementById('ralViewGridBtn').classList.remove('active');
                renderSections();
            });

            // Lọc theo input
            document.getElementById('ralFilterInput').addEventListener('input', (e) => {
                toolState.ralQuery = e.target.value;
                renderSections();
            });

            renderMatcherDrawer();
            renderGroupStrip();
            renderSections();
        };

        const renderMatcherDrawer = () => {
            const drawer = document.getElementById('ralMatcherDrawer');
            if (!drawer) return;
            drawer.classList.toggle('hidden', !toolState.ralMatcherOpen);
            if (!toolState.ralMatcherOpen) return;

            const rgb = hexToRgb8(toolState.ralMatchHex) || { r: 59, g: 130, b: 246 };
            const top4 = findNearestRal(rgb.r, rgb.g, rgb.b, 4);

            drawer.innerHTML = `
                <div class="ral-matcher-head">
                    <div class="conv-input-row">
                        <label class="picker-trigger conv-picker">
                            <span class="picker-swatch" style="background:${toolState.ralMatchHex};"></span>
                            <span class="picker-label"><strong>Pick any color</strong><small>${toolState.ralMatchHex}</small></span>
                            <input id="ralDrawerColorInput" type="color" value="${toolState.ralMatchHex}">
                        </label>
                        <input id="ralDrawerHexInput" type="text" class="input-ui mono-inline conv-hex-input" value="${toolState.ralMatchHex}" maxlength="7" placeholder="#HEX">
                        <span class="helper-note">4 closest RAL Classic codes (CIELAB ΔE):</span>
                    </div>
                    <button id="ralCloseMatcherBtn" type="button" class="btn btn-sm">Close ✕</button>
                </div>
                <div class="ral-matcher-grid">
                    ${top4.map((m) => `
                        <div class="ral-matcher-card" data-open-ral="${m.item.num}">
                            <div class="ral-matcher-chip" style="background:${m.item.hex};color:${getTextColorOnHex(m.item.hex)};">
                                <span>${m.item.code}</span>
                                <small>ΔE ${m.deltaE.toFixed(1)}</small>
                            </div>
                            <div class="ral-matcher-meta">
                                <strong>${m.item.name}</strong>
                                <span>${m.item.hex}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;

            document.getElementById('ralDrawerColorInput').addEventListener('input', (e) => {
                toolState.ralMatchHex = e.target.value.toUpperCase();
                renderMatcherDrawer();
            });
            document.getElementById('ralDrawerHexInput').addEventListener('change', (e) => {
                const r = hexToRgb8(e.target.value);
                if (r) { toolState.ralMatchHex = rgb8ToHex(r.r, r.g, r.b); renderMatcherDrawer(); }
            });
            document.getElementById('ralCloseMatcherBtn').addEventListener('click', () => {
                toolState.ralMatcherOpen = false;
                renderMatcherDrawer();
            });
            drawer.querySelectorAll('[data-open-ral]').forEach((card) => {
                card.addEventListener('click', () => {
                    openDetailByNum(card.dataset.openRal);
                });
            });
        };

        const renderGroupStrip = () => {
            const strip = document.getElementById('ralGroupStrip');
            if (!strip) return;
            strip.innerHTML = '';
            RAL_GROUPS.forEach((g) => {
                const isAll = g.id === 'all';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `ral-fam-btn ${isAll ? 'is-all' : ''} ${toolState.ralGroup === g.id ? 'active' : ''}`;
                btn.innerHTML = isAll
                    ? `<span>${getGroupShort(g)}</span>`
                    : `<span class="ral-fam-dot" style="background:${g.dot};"></span><span>${getGroupShort(g)}</span>`;
                btn.addEventListener('click', () => {
                    toolState.ralGroup = g.id;
                    renderGroupStrip();
                    renderSections();
                });
                strip.appendChild(btn);
            });
        };

        const createSwatchCard = (it, deltaE) => {
            const c = makeBridgeFromHex(it.hex, it.code, state, it.name);
            const pinned = App.State.isPinned(c.r12, c.g12, c.b12);
            const ink = getTextColorOnHex(it.hex);

            if (toolState.ralView === 'list') {
                const row = document.createElement('div');
                row.className = 'ral-list-row';
                row.innerHTML = `
                    <div class="ral-list-bar" style="background:${it.hex};color:${ink};">
                        <span>${it.code}</span>
                    </div>
                    <div class="ral-list-name">
                        <strong>${it.name}</strong>
                        ${typeof deltaE === 'number' ? `<span class="extracted-pct">ΔE ${deltaE.toFixed(1)}</span>` : ''}
                    </div>
                    <div class="ral-list-code">${it.hex}</div>
                    <div class="ral-list-rgb">RGB ${it.r8}, ${it.g8}, ${it.b8}</div>
                    <div class="ral-list-actions">
                        <button type="button" class="copy-chip ral-copy-btn">Copy</button>
                        <button type="button" class="btn btn-sm ral-pin-btn">${pinned ? '✓ Pinned' : '+ Pin'}</button>
                    </div>
                `;
                row.addEventListener('click', () => openDetailByNum(it.num));
                row.querySelector('.ral-copy-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(it.hex, `${it.code} HEX`);
                });
                row.querySelector('.ral-pin-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onTogglePin(c);
                    renderSections();
                });
                return row;
            }

            const card = document.createElement('article');
            card.className = `ral-swatch-card ${pinned ? 'is-pinned' : ''}`;
            card.setAttribute('tabindex', '0');
            card.innerHTML = `
                <div class="ral-swatch-tile" style="background:${it.hex};color:${ink};">
                    <span class="ral-tile-code">${it.code}</span>
                    <button type="button" class="ral-tile-plus ${pinned ? 'is-pinned' : ''}" title="${pinned ? 'Remove from collection' : 'Pin to collection'}" aria-label="Pin ${it.code}">${pinned ? '✓' : '+'}</button>
                    ${typeof deltaE === 'number' ? `<span class="ral-tile-de">ΔE ${deltaE.toFixed(1)}</span>` : ''}
                </div>
                <div class="ral-card-info">
                    <div class="ral-card-name">${it.name}</div>
                    <button type="button" class="ral-card-hex-btn" title="Click to copy ${it.hex}">
                        <span>${it.hex}</span>
                        ${COPY_SVG}
                    </button>
                </div>
            `;

            card.addEventListener('click', () => openDetailByNum(it.num));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDetailByNum(it.num);
                }
            });
            card.querySelector('.ral-tile-plus').addEventListener('click', (e) => {
                e.stopPropagation();
                handlers.onTogglePin(c);
                renderSections();
            });
            card.querySelector('.ral-card-hex-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                handlers.onCopy(it.hex, `${it.code} HEX`);
            });
            return card;
        };

        const renderSections = () => {
            const wrap = document.getElementById('ralSectionsMount');
            if (!wrap) return;
            wrap.innerHTML = '';

            const rawQ = String(toolState.ralQuery || '').trim();
            const parsedHex = /^#?[0-9a-fA-F]{6}$/.test(rawQ) ? hexToRgb8(rawQ) : null;

            // Nếu người dùng gõ mã #HEX vào ô tìm kiếm -> xếp 12 màu RAL gần nhất theo ΔE!
            if (parsedHex) {
                const closest = findNearestRal(parsedHex.r, parsedHex.g, parsedHex.b, 12);
                const sec = document.createElement('section');
                sec.className = 'ral-family-section';
                sec.innerHTML = `
                    <div class="ral-section-head">
                        <div class="ral-section-title-wrap">
                            <h2 class="ral-section-title">Closest to ${rgb8ToHex(parsedHex.r, parsedHex.g, parsedHex.b)}</h2>
                            <span class="ral-section-count">12</span>
                        </div>
                        <span class="ral-section-range">CIELAB ΔE MATCH</span>
                    </div>
                    <div class="${toolState.ralView === 'list' ? 'ral-list-wrap' : 'ral-grid-6'}"></div>
                `;
                const grid = sec.lastElementChild;
                closest.forEach((m) => grid.appendChild(createSwatchCard(m.item, m.deltaE)));
                wrap.appendChild(sec);
                return;
            }

            const q = normalizeText(rawQ);
            const activeGroups = RAL_GROUPS.filter((g) => g.id !== 'all' && (toolState.ralGroup === 'all' || g.id === toolState.ralGroup));
            let totalShown = 0;

            activeGroups.forEach((g) => {
                const items = RAL_ITEMS.filter((it) => {
                    if (it.group !== g.id) return false;
                    if (!q) return true;
                    return it.num.includes(q) || normalizeText(it.code).includes(q) || normalizeText(it.name).includes(q) || it.hex.toLowerCase().includes(q);
                });
                if (items.length === 0) return;
                totalShown += items.length;

                const sec = document.createElement('section');
                sec.className = 'ral-family-section';
                sec.innerHTML = `
                    <div class="ral-section-head">
                        <div class="ral-section-title-wrap">
                            <h2 class="ral-section-title">${getGroupTitle(g)}</h2>
                            <span class="ral-section-count">${items.length}</span>
                        </div>
                        <span class="ral-section-range">${g.range}</span>
                    </div>
                    <div class="${toolState.ralView === 'list' ? 'ral-list-wrap' : 'ral-grid-6'}"></div>
                `;
                const container = sec.lastElementChild;
                const frag = document.createDocumentFragment();
                items.forEach((it) => frag.appendChild(createSwatchCard(it)));
                container.appendChild(frag);
                wrap.appendChild(sec);
            });

            if (totalShown === 0) {
                wrap.innerHTML = `<div class="surface-card"><p class="helper-note">No RAL colors found matching "<strong>${rawQ}</strong>". Try a 4-digit code (e.g. 1018, 3020, 7016) or a #HEX value.</p></div>`;
                return;
            }
            if (App.Motion) {
                App.Motion.triggerWave(wrap, toolState.ralView === 'list' ? '.ral-list-row' : '.ral-swatch-card', 24);
            }
        };

        renderFullPage();
    }

    // =========================================================================
    // 1B. TRANG CHI TIẾT TỪNG MÀU RAL (GIỐNG ẢNH MẪU RAL 1000)
    // =========================================================================
    const RAL_SCENES = ['Courtyard', 'Interior', 'Facade'];
    let plasterPatternCanvas = null;

    function getPlasterNoiseCanvas() {
        if (plasterPatternCanvas) return plasterPatternCanvas;
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(128, 128);
        let seed = 4219;
        for (let i = 0; i < img.data.length; i += 4) {
            seed = (seed * 16807) % 2147483647;
            const v = (seed & 255);
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 22;
        }
        ctx.putImageData(img, 0, 0);
        plasterPatternCanvas = c;
        return c;
    }

    function shadeRgb(rgb, factor, lift) {
        const cl = (v) => Math.min(255, Math.max(0, Math.round(v)));
        const f = Math.max(0.08, factor);
        const l = lift || 0;
        return `rgb(${cl(rgb.r * f + l)}, ${cl(rgb.g * f + l)}, ${cl(rgb.b * f + l)})`;
    }

    function drawSingleArchScene(ctx, w, h, rgb, sceneIdx, lightBoost) {
        const lb = 1 + lightBoost / 100;
        const warmLift = Math.max(0, lightBoost * 0.85);

        if (sceneIdx === 0) {
            // SCENE 0: COURTYARD (Vòm tròn kiến trúc + cầu thang nắng + bóng chéo)
            // 1. Nền tường chính hứng nắng bên trái
            const wallGrad = ctx.createLinearGradient(0, 0, w, h);
            wallGrad.addColorStop(0, shadeRgb(rgb, 1.18 * lb, 18 + warmLift));
            wallGrad.addColorStop(0.55, shadeRgb(rgb, 0.96 * lb, warmLift * 0.4));
            wallGrad.addColorStop(1, shadeRgb(rgb, 0.72 * lb, 0));
            ctx.fillStyle = wallGrad;
            ctx.fillRect(0, 0, w, h);

            // 2. Bóng đổ kiến trúc chéo đậm ở giữa-trái
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(w * 0.40, 0);
            ctx.lineTo(w, 0);
            ctx.lineTo(w, h);
            ctx.lineTo(w * 0.04, h);
            ctx.closePath();
            const shadowGrad = ctx.createLinearGradient(w * 0.1, 0, w * 0.9, h);
            shadowGrad.addColorStop(0, shadeRgb(rgb, 0.56 * lb, 0));
            shadowGrad.addColorStop(0.45, shadeRgb(rgb, 0.78 * lb, 4));
            shadowGrad.addColorStop(1, shadeRgb(rgb, 0.62 * lb, 0));
            ctx.fillStyle = shadowGrad;
            ctx.fill();
            ctx.restore();

            // 3. Mảng tường phải có vòm tròn lớn (Architectural Oculus)
            const wallX = w * 0.43;
            const rightWallGrad = ctx.createLinearGradient(wallX, 0, w, h);
            rightWallGrad.addColorStop(0, shadeRgb(rgb, 0.68 * lb, 0));
            rightWallGrad.addColorStop(0.55, shadeRgb(rgb, 0.92 * lb, 10 + warmLift * 0.6));
            rightWallGrad.addColorStop(1, shadeRgb(rgb, 0.74 * lb, 0));
            ctx.fillStyle = rightWallGrad;
            ctx.fillRect(wallX, 0, w - wallX, h);

            // Viền góc tường đứng rõ nét
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(wallX - 2, 0, 3, h);

            // Lỗ vòm tròn khoét sâu
            const cx = w * 0.75;
            const cy = h * 0.44;
            const rx = w * 0.235;
            const ry = h * 0.345;

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.clip();

            // Bức tường sâu bên trong vòm tròn (hứng nắng chéo)
            ctx.fillStyle = shadeRgb(rgb, 0.42 * lb, 0);
            ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

            // Vệt nắng sáng rực lọt qua vòm
            ctx.beginPath();
            ctx.moveTo(cx + rx * 0.85, cy - ry * 0.5);
            ctx.lineTo(cx + rx * 1.1, cy + ry * 1.1);
            ctx.lineTo(cx - rx * 0.35, cy + ry * 1.1);
            ctx.closePath();
            const innerSun = ctx.createLinearGradient(cx - rx * 0.2, cy, cx + rx, cy + ry);
            innerSun.addColorStop(0, shadeRgb(rgb, 1.24 * lb, 26 + warmLift));
            innerSun.addColorStop(1, shadeRgb(rgb, 0.98 * lb, 12 + warmLift * 0.5));
            ctx.fillStyle = innerSun;
            ctx.fill();

            // Thành vòm cong tạo chiều dày 3D (inner bevel rim)
            ctx.beginPath();
            ctx.ellipse(cx + rx * 0.22, cy - ry * 0.03, rx * 0.92, ry * 0.95, 0, 0, Math.PI * 2);
            ctx.lineWidth = w * 0.06;
            const rimGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
            rimGrad.addColorStop(0, shadeRgb(rgb, 0.32 * lb, 0));
            rimGrad.addColorStop(0.55, shadeRgb(rgb, 0.52 * lb, 0));
            rimGrad.addColorStop(1, shadeRgb(rgb, 1.12 * lb, 18 + warmLift));
            ctx.strokeStyle = rimGrad;
            ctx.stroke();

            // Khối bậc nhỏ đáy vòm
            ctx.fillStyle = shadeRgb(rgb, 0.48 * lb, 0);
            ctx.fillRect(cx - rx * 0.2, cy + ry * 0.58, rx * 1.3, ry * 0.5);
            ctx.restore();

            // 4. Bậc cầu thang nắng góc dưới trái (giống ảnh Courtyard)
            const stepCount = 9;
            for (let i = 0; i < stepCount; i++) {
                const t = i / stepCount;
                const sy = h * (0.72 + t * 0.28);
                const sh = h * 0.034;
                const sx = 0;
                const sw = w * (0.14 + t * 0.42);
                // Mặt bậc trên sáng nắng
                ctx.fillStyle = shadeRgb(rgb, (1.28 - t * 0.14) * lb, 38 + warmLift);
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sw, sy + h * 0.035);
                ctx.lineTo(sw - w * 0.02, sy + h * 0.055);
                ctx.lineTo(sx, sy + sh * 0.55);
                ctx.closePath();
                ctx.fill();
                // Mặt đứng bậc thang đổ bóng nhẹ
                ctx.fillStyle = shadeRgb(rgb, (0.82 - t * 0.1) * lb, 6);
                ctx.fillRect(sx, sy + sh * 0.55, sw - w * 0.015, sh * 0.65);
            }
        } else if (sceneIdx === 1) {
            // SCENE 1: INTERIOR WALL (Phòng trưng bày tối giản + khung tường + vệt nắng cửa sổ)
            const bg = ctx.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, shadeRgb(rgb, 1.06 * lb, 10 + warmLift));
            bg.addColorStop(0.74, shadeRgb(rgb, 0.88 * lb, 0));
            bg.addColorStop(0.75, shadeRgb(rgb, 0.54 * lb, 0));
            bg.addColorStop(1, shadeRgb(rgb, 0.42 * lb, 0));
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            // Phào chỉ trang trí nổi
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.lineWidth = 2;
            ctx.strokeRect(w * 0.09, h * 0.12, w * 0.36, h * 0.52);
            ctx.strokeRect(w * 0.53, h * 0.12, w * 0.38, h * 0.52);
            ctx.strokeStyle = 'rgba(0,0,0,0.22)';
            ctx.strokeRect(w * 0.09 + 2, h * 0.12 + 2, w * 0.36, h * 0.52);
            ctx.strokeRect(w * 0.53 + 2, h * 0.12 + 2, w * 0.38, h * 0.52);

            // Vệt nắng cửa sổ chéo mềm
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const sun = ctx.createLinearGradient(w * 0.15, 0, w * 0.78, h * 0.82);
            sun.addColorStop(0, 'rgba(255,250,235,0.26)');
            sun.addColorStop(1, 'rgba(255,250,235,0)');
            ctx.fillStyle = sun;
            ctx.beginPath();
            ctx.moveTo(w * 0.18, 0);
            ctx.lineTo(w * 0.58, 0);
            ctx.lineTo(w * 0.86, h * 0.84);
            ctx.lineTo(w * 0.38, h * 0.84);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            // Chân tường (baseboard)
            ctx.fillStyle = shadeRgb(rgb, 0.96 * lb, 16);
            ctx.fillRect(0, h * 0.71, w, h * 0.045);
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(0, h * 0.755, w, 3);
        } else {
            // SCENE 2: METAL FACADE (Tấm nhôm sơn tĩnh điện RAL gợn sóng kiến trúc)
            const ribs = 14;
            const ribW = w / ribs;
            for (let i = 0; i < ribs; i++) {
                const x = i * ribW;
                const g = ctx.createLinearGradient(x, 0, x + ribW, 0);
                g.addColorStop(0, shadeRgb(rgb, 0.56 * lb, 0));
                g.addColorStop(0.28, shadeRgb(rgb, 1.16 * lb, 22 + warmLift));
                g.addColorStop(0.62, shadeRgb(rgb, 0.94 * lb, 4));
                g.addColorStop(0.86, shadeRgb(rgb, 0.66 * lb, 0));
                g.addColorStop(1, shadeRgb(rgb, 0.52 * lb, 0));
                ctx.fillStyle = g;
                ctx.fillRect(x, 0, ribW + 1, h);
            }
            // Ánh sáng ngang lướt qua bề mặt kim loại
            const sheen = ctx.createLinearGradient(0, 0, w, h);
            sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
            sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
            sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
            ctx.fillStyle = sheen;
            ctx.fillRect(0, 0, w, h);
        }

        // Phủ kết cấu hạt sơn / vữa kiến trúc siêu mịn
        const pat = ctx.createPattern(getPlasterNoiseCanvas(), 'repeat');
        if (pat) {
            ctx.save();
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
        }
    }

    function drawRalArchitecturalScene(canvas, hex, sceneIdx, lightBoost, compareOn) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const rgb = hexToRgb8(hex) || { r: 190, g: 189, b: 127 };

        ctx.clearRect(0, 0, w, h);
        drawSingleArchScene(ctx, w, h, rgb, sceneIdx, lightBoost);

        if (compareOn) {
            // Chế độ Compare: nửa phải so với tường trung tính trắng xám (#D4D4D8)
            ctx.save();
            ctx.beginPath();
            ctx.rect(w / 2, 0, w / 2, h);
            ctx.clip();
            drawSingleArchScene(ctx, w, h, { r: 214, g: 214, b: 210 }, sceneIdx, lightBoost);
            ctx.restore();

            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.fillRect(w / 2 - 1, 0, 2, h);
        }
    }

    function renderRalDetailPage(mount, num, state, handlers, nav) {
        const { RAL_GROUPS, RAL_ITEMS, findNearestRal, findNearestTailwind } = App.RalTailwind;
        const cleanTargetNum = String(num || '').replace(/^ral\s*/i, '').trim();
        const itemIdx = RAL_ITEMS.findIndex((x) => x.num === cleanTargetNum);
        const item = itemIdx >= 0 ? RAL_ITEMS[itemIdx] : RAL_ITEMS[0];
        document.title = `${item.code} ${item.name} (${item.hex}) — RAL Classic — LUMI COLORS`;
        const total = RAL_ITEMS.length;
        const prevItem = RAL_ITEMS[(itemIdx - 1 + total) % total];
        const nextItem = RAL_ITEMS[(itemIdx + 1) % total];
        const groupObj = RAL_GROUPS.find((g) => g.id === item.group) || RAL_GROUPS[1];

        const bridge = makeBridgeFromHex(item.hex, item.code, state, item.name);
        const hsl = rgb12ToHsl(item.r12, item.g12, item.b12);
        const oklch = srgbToOklch(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const cmykStd = rgb8ToCmyk(item.r8, item.g8, item.b8);
        const heroInk = getTextColorOnHex(item.hex);
        const isDarkHero = heroInk === '#FFFFFF';

        const rgbStr = `rgb(${item.r8}, ${item.g8}, ${item.b8})`;
        const hslStr = `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`;
        const oklchStr = `oklch(${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)})`;
        const cmykStr = `${cmykStd.c}%, ${cmykStd.m}%, ${cmykStd.y}%, ${cmykStd.k}%`;

        // Closest PT Graphic & Tailwind CSS matches
        const ptMatch = App.GraphicPalette ? App.GraphicPalette.findNearest(item.r12, item.g12, item.b12) : null;
        const twMatch = findNearestTailwind(item.r8, item.g8, item.b8);

        // WCAG Text contrast (làm tròn xuống 2 chữ số theo chuẩn WCAG 2.1)
        const lum = getRelativeLuminance(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const whiteRatio = calcContrastRatio(lum, 1.0);
        const blackRatio = calcContrastRatio(lum, 0.0);
        const fmtWcagRatio = (r) => (Math.floor(r * 100) / 100).toFixed(2);
        const fmtGrade = (r) => (r >= 7 ? 'AAA' : (r >= 4.5 ? 'AA' : (r >= 3 ? 'AA Large' : 'Fail')));

        // 6 màu RAL tương đồng gần nhất (bỏ chính nó)
        const similarRals = findNearestRal(item.r8, item.g8, item.b8, 7).filter((m) => m.item.num !== item.num).slice(0, 6);

        const valueRows = [
            { label: 'RAL Classic', val: `${item.code} (${item.name})`, copy: `${item.code} ${item.name}` },
            { label: 'German name', val: `${item.code} ${item.de}`, copy: `${item.code} ${item.de}` },
            { label: 'HEX', val: item.hex, copy: item.hex },
            { label: 'RGB', val: rgbStr, copy: rgbStr },
            { label: 'HSL', val: hslStr, copy: hslStr },
            { label: 'OKLCH', val: oklchStr, copy: oklchStr },
            { label: 'CMYK', val: cmykStr, copy: `cmyk(${cmykStr})` }
        ];

        const copyBtnSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

        mount.innerHTML = `
            <!-- 1. Thanh Breadcrumb + Bộ chuyển trang 1 / 214 -->
            <div class="ral-detail-topbar">
                <nav class="ral-breadcrumb" aria-label="RAL color breadcrumb">
                    <button id="ralBcRoot" type="button" class="ral-bc-link">RAL Classic</button>
                    <span class="ral-bc-sep">›</span>
                    <button id="ralBcFamily" type="button" class="ral-bc-link">${nav.getGroupShort(groupObj)}</button>
                    <span class="ral-bc-sep">›</span>
                    <span class="ral-bc-current">${item.num}</span>
                </nav>

                <div class="ral-detail-nav-right">
                    <span class="ral-detail-counter">${itemIdx + 1} / ${total}</span>
                    <div class="ral-detail-arrows">
                        <button id="ralDetailCopyLinkBtn" type="button" class="ral-circle-arrow" title="Copy direct link to ${item.code}" aria-label="Copy RAL color link">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                        </button>
                        <button id="ralPrevBtn" type="button" class="ral-circle-arrow" title="Previous: ${prevItem.code}" aria-label="Previous RAL color">‹</button>
                        <button id="ralNextBtn" type="button" class="ral-circle-arrow" title="Next: ${nextItem.code}" aria-label="Next RAL color">›</button>
                    </div>
                </div>
            </div>

            <!-- 2. Hero Chia Đôi: Trái Màu Sơn RAL Thuần | Phải Khung Cảnh Kiến Trúc Thực Tế -->
            <div class="ral-detail-hero">
                <div class="ral-detail-hero-left ${isDarkHero ? 'is-dark-bg' : 'is-light-bg'}" style="background:${item.hex};color:${heroInk};">
                    <div>
                        <h1 class="ral-detail-code">${item.code}</h1>
                        <div class="ral-detail-name">${item.name}</div>
                        <div class="ral-detail-de">${item.de}</div>
                    </div>

                    <div class="ral-detail-hero-btns">
                        <button id="ralDetailCopyBtn" type="button" class="ral-detail-copy-pill">
                            ${copyBtnSvg}
                            <span>Copy ${item.hex}</span>
                        </button>
                        <button id="ralDetailExploreBtn" type="button" class="ral-detail-explore-pill">
                            <span>Explore color →</span>
                        </button>
                    </div>
                </div>

                <div class="ral-detail-hero-right">
                    <canvas id="ralSceneCanvas" width="720" height="480" class="ral-scene-canvas"></canvas>

                    <!-- Nút Compare góc trên trái -->
                    <button id="ralSceneCompareBtn" type="button" class="ral-scene-pill ral-scene-compare ${toolState.ralCompareOn ? 'is-active' : ''}" title="Compare paint color with neutral wall">
                        <span class="ral-compare-icon" aria-hidden="true">◐</span>
                        <span>Compare</span>
                    </button>

                    <!-- Thanh điều chỉnh ánh sáng góc trên phải -->
                    <div class="ral-scene-pill ral-scene-light-bar" title="Adjust ambient lighting">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
                        </svg>
                        <input id="ralSceneLightSlider" type="range" min="-35" max="35" step="1" value="${toolState.ralSceneLight}" class="ral-light-range" aria-label="Adjust scene lighting">
                        <button id="ralSceneLightReset" type="button" class="ral-scene-mini-btn" title="Reset default lighting">↻</button>
                    </div>

                    <!-- Nhãn Illustration góc dưới trái -->
                    <span class="ral-scene-watermark">Illustration</span>

                    <!-- Bộ chuyển cảnh kiến trúc góc dưới giữa -->
                    <div class="ral-scene-pill ral-scene-switcher">
                        <button id="ralScenePrevBtn" type="button" class="ral-scene-mini-btn" aria-label="Previous scene">‹</button>
                        <span id="ralSceneLabel">${RAL_SCENES[toolState.ralSceneIdx]}</span>
                        <button id="ralSceneNextBtn" type="button" class="ral-scene-mini-btn" aria-label="Next scene">›</button>
                    </div>
                </div>
            </div>

            <!-- 3. Khối Chi Tiết 2 Cột: Color values & Closest matches + Text contrast -->
            <div class="ral-detail-body-grid">
                <!-- CỘT TRÁI: COLOR VALUES + 4 MỰC CMYK -->
                <div class="ral-detail-col">
                    <h2 class="ral-detail-sec-title">Color values</h2>
                    <p class="ral-detail-sec-sub">Digital approximations of the physical paint.</p>

                    <div class="ral-values-table">
                        ${valueRows.map((r) => `
                            <div class="ral-val-row">
                                <span class="ral-val-key">${r.label}</span>
                                <span class="ral-val-text">${r.val}</span>
                                <button type="button" class="ral-val-copy" data-copy-val="${r.copy}" data-copy-lbl="${r.label}" title="Copy ${r.label}" aria-label="Copy ${r.label}">
                                    ${copyBtnSvg}
                                </button>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Khối 4 kênh mực CMYK -->
                    <div class="ral-cmyk-card">
                        <div class="ral-cmyk-cell">
                            <span class="ral-cmyk-label"><i style="background:#06B6D4;"></i>Cyan</span>
                            <strong>${cmykStd.c}%</strong>
                        </div>
                        <div class="ral-cmyk-cell">
                            <span class="ral-cmyk-label"><i style="background:#EC4899;"></i>Magenta</span>
                            <strong>${cmykStd.m}%</strong>
                        </div>
                        <div class="ral-cmyk-cell">
                            <span class="ral-cmyk-label"><i style="background:#FACC15;"></i>Yellow</span>
                            <strong>${cmykStd.y}%</strong>
                        </div>
                        <div class="ral-cmyk-cell">
                            <span class="ral-cmyk-label"><i style="background:#71717A;"></i>Black</span>
                            <strong>${cmykStd.k}%</strong>
                        </div>
                    </div>
                </div>

                <!-- CỘT PHẢI: CLOSEST MATCHES + TEXT CONTRAST + LINKS -->
                <div class="ral-detail-col">
                    <h2 class="ral-detail-sec-title">Closest matches</h2>
                    <p class="ral-detail-sec-sub">Approximate matches in PT Colors and Tailwind CSS.</p>

                    <div class="ral-matches-list">
                        ${ptMatch ? `
                            <div id="ralMatchPtRow" class="ral-match-row" role="button" tabindex="0">
                                <div class="ral-split-swatch">
                                    <span style="background:${item.hex};"></span>
                                    <span style="background:${ptMatch.item.hex};"></span>
                                </div>
                                <div class="ral-match-info">
                                    <span class="ral-match-brand">PT Colors (Graphics)</span>
                                    <strong>${ptMatch.item.code}</strong>
                                </div>
                                <div class="ral-match-hex">${ptMatch.item.hex} <span>→</span></div>
                            </div>
                        ` : ''}

                        <div id="ralMatchTwRow" class="ral-match-row" role="button" tabindex="0">
                            <div class="ral-split-swatch">
                                <span style="background:${item.hex};"></span>
                                <span style="background:${twMatch.item.hex};"></span>
                            </div>
                            <div class="ral-match-info">
                                <span class="ral-match-brand">Tailwind CSS</span>
                                <strong>${twMatch.item.token}</strong>
                            </div>
                            <div class="ral-match-hex">${twMatch.item.hex} <span>→</span></div>
                        </div>
                    </div>

                    <!-- Text contrast -->
                    <div class="ral-contrast-head">
                        <h3 class="ral-contrast-title">Text contrast</h3>
                        <button id="ralOpenContrastBtn" type="button" class="ral-inline-link">Check contrast →</button>
                    </div>

                    <div class="ral-contrast-pair">
                        <div class="ral-contrast-item">
                            <span class="ral-aa-box" style="background:${item.hex};color:#FFFFFF;">Aa</span>
                            <div>
                                <div class="ral-aa-label">White text</div>
                                <div class="ral-aa-score">${fmtWcagRatio(whiteRatio)}:1 · ${fmtGrade(whiteRatio)}</div>
                            </div>
                        </div>

                        <div class="ral-contrast-item">
                            <span class="ral-aa-box" style="background:${item.hex};color:#09090B;">Aa</span>
                            <div>
                                <div class="ral-aa-label">Black text</div>
                                <div class="ral-aa-score">${fmtWcagRatio(blackRatio)}:1 · ${fmtGrade(blackRatio)}</div>
                            </div>
                        </div>
                    </div>

                    <!-- Liên kết công cụ nhanh -->
                    <div class="ral-bottom-links">
                        <button id="ralLinkHexToRal" type="button" class="ral-inline-link">HEX to RAL →</button>
                        <button id="ralLinkHarmonies" type="button" class="ral-inline-link">Color harmonies →</button>
                    </div>
                </div>
            </div>

            <!-- 4. Hàng 6 màu RAL tương đồng để chuyển tiếp khám phá -->
            <div class="ral-similar-section">
                <div class="ral-section-head">
                    <h3 class="ral-similar-title">Similar RAL Classic colors</h3>
                    <span class="ral-section-range">CIELAB ΔE</span>
                </div>
                <div class="ral-grid-6">
                    ${similarRals.map((m) => `
                        <article class="ral-swatch-card" data-sim-ral="${m.item.num}" tabindex="0">
                            <div class="ral-swatch-tile" style="background:${m.item.hex};color:${getTextColorOnHex(m.item.hex)};height:106px;">
                                <span class="ral-tile-code">${m.item.code}</span>
                                <span class="ral-tile-de">ΔE ${m.deltaE.toFixed(1)}</span>
                            </div>
                            <div class="ral-card-info">
                                <div class="ral-card-name">${m.item.name}</div>
                                <span class="ral-card-hex-btn">${m.item.hex}</span>
                            </div>
                        </article>
                    `).join('')}
                </div>
            </div>
        `;

        // Vẽ khung cảnh kiến trúc lên Canvas
        const sceneCanvas = document.getElementById('ralSceneCanvas');
        const redrawScene = () => {
            drawRalArchitecturalScene(sceneCanvas, item.hex, toolState.ralSceneIdx, toolState.ralSceneLight, toolState.ralCompareOn);
            const lbl = document.getElementById('ralSceneLabel');
            if (lbl) lbl.textContent = RAL_SCENES[toolState.ralSceneIdx];
            const cmpBtn = document.getElementById('ralSceneCompareBtn');
            if (cmpBtn) cmpBtn.classList.toggle('is-active', toolState.ralCompareOn);
        };
        redrawScene();

        // Sự kiện điều hướng Breadcrumb & Prev/Next
        document.getElementById('ralBcRoot').addEventListener('click', () => nav.onBackToChart('all'));
        document.getElementById('ralBcFamily').addEventListener('click', () => nav.onBackToChart(item.group));
        const ralCopyLinkBtn = document.getElementById('ralDetailCopyLinkBtn');
        if (ralCopyLinkBtn) {
            ralCopyLinkBtn.addEventListener('click', () => {
                const shareUrl = App.Routes && App.Routes.getUrlForRalColor
                    ? new URL(App.Routes.getUrlForRalColor(item.num), global.location.href).href
                    : global.location.href;
                handlers.onCopy(shareUrl, `Link ${item.code}`);
            });
        }
        document.getElementById('ralPrevBtn').addEventListener('click', () => nav.onNavigateRal(prevItem.num));
        document.getElementById('ralNextBtn').addEventListener('click', () => nav.onNavigateRal(nextItem.num));

        // Sự kiện Hero Left
        document.getElementById('ralDetailCopyBtn').addEventListener('click', () => handlers.onCopy(item.hex, `${item.code} HEX`));
        document.getElementById('ralDetailExploreBtn').addEventListener('click', () => {
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(bridge, { forceColorPage: true });
                return;
            }
            handlers.onOpenInspector(bridge);
        });

        // Sự kiện Hero Right (Compare / Light / Scene switcher)
        const triggerSceneAnim = () => {
            if (!App.Motion || !sceneCanvas) return;
            sceneCanvas.classList.remove('is-switching');
            void sceneCanvas.offsetWidth;
            sceneCanvas.classList.add('is-switching');
        };
        document.getElementById('ralSceneCompareBtn').addEventListener('click', () => {
            toolState.ralCompareOn = !toolState.ralCompareOn;
            redrawScene();
            triggerSceneAnim();
        });
        document.getElementById('ralSceneLightSlider').addEventListener('input', (e) => {
            toolState.ralSceneLight = parseInt(e.target.value, 10) || 0;
            redrawScene();
        });
        document.getElementById('ralSceneLightReset').addEventListener('click', (e) => {
            toolState.ralSceneLight = 0;
            document.getElementById('ralSceneLightSlider').value = '0';
            if (App.Motion) App.Motion.spinOnce(e.currentTarget);
            redrawScene();
            triggerSceneAnim();
        });
        document.getElementById('ralScenePrevBtn').addEventListener('click', () => {
            toolState.ralSceneIdx = (toolState.ralSceneIdx - 1 + RAL_SCENES.length) % RAL_SCENES.length;
            redrawScene();
            triggerSceneAnim();
        });
        document.getElementById('ralSceneNextBtn').addEventListener('click', () => {
            toolState.ralSceneIdx = (toolState.ralSceneIdx + 1) % RAL_SCENES.length;
            redrawScene();
            triggerSceneAnim();
        });

        // Copy các hàng Color values
        mount.querySelectorAll('[data-copy-val]').forEach((btn) => {
            btn.addEventListener('click', () => handlers.onCopy(btn.dataset.copyVal, btn.dataset.copyLbl));
        });

        // Closest matches & quick tool links
        const ptRow = document.getElementById('ralMatchPtRow');
        if (ptRow && ptMatch) {
            ptRow.addEventListener('click', () => {
                const ptUrl = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(ptMatch.item.code, 'graphic')
                    : `pt-colors.html?code=${encodeURIComponent(ptMatch.item.code)}&source=graphic`;
                global.location.href = ptUrl;
            });
        }
        const ralTwRow = document.getElementById('ralMatchTwRow');
        if (ralTwRow) {
            ralTwRow.addEventListener('click', () => {
                const twUrl = App.Routes && App.Routes.getUrlForTailwindColor
                    ? App.Routes.getUrlForTailwindColor(twMatch.item.token)
                    : `standards.html?tab=tailwind&token=${encodeURIComponent(twMatch.item.token)}`;
                if (App.Routes && App.Routes.navigate) App.Routes.navigate(twUrl);
                else global.location.href = twUrl;
            });
        }
        document.getElementById('ralOpenContrastBtn').addEventListener('click', () => {
            const fg = blackRatio >= whiteRatio ? '#09090B' : '#FFFFFF';
            toolState.contrastBg = item.hex;
            toolState.contrastFg = fg;
            handlers.onOpenTool('contrast', { fg, bg: item.hex });
        });
        document.getElementById('ralLinkHexToRal').addEventListener('click', () => {
            syncConverterFromHex(item.hex);
            handlers.onOpenTool('converter', { mode: 'hex-to-ral', hex: item.hex });
        });
        document.getElementById('ralLinkHarmonies').addEventListener('click', () => {
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(bridge, { forceColorPage: true });
                return;
            }
            handlers.onOpenInspector(bridge);
        });

        // Similar RAL cards
        mount.querySelectorAll('[data-sim-ral]').forEach((card) => {
            card.addEventListener('click', () => nav.onNavigateRal(card.dataset.simRal));
        });
    }

    // =========================================================================
    // 1C. TRANG PT COLORS (SWISS PRINT DIRECTORY + RISOGRAPH HERO + LƯỚI 7 CỘT)
    // =========================================================================
    function buildPtHeroArtSvg(inks) {
        const [ink1, ink2, ink3] = inks;
        // Đúng 48 vòng xoắn lệch tâm bước 7.5deg (0 -> 352.5deg) tạo khối torus 3D chuẩn mẫu
        const uses = [];
        for (let i = 0; i < 48; i++) {
            const deg = i * 7.5;
            uses.push(`<use href="#pp-loop" transform="rotate(${deg})"></use>`);
        }

        return `
            <svg xmlns="http://www.w3.org/2000/svg" class="pp-plate" viewBox="0 0 700 490" aria-hidden="true">
                <defs>
                    <path id="pp-loop" d="M-15 0a138 215 0 1 0 276 0a138 215 0 1 0-276 0" transform="rotate(0 125 0)"></path>
                    <pattern id="pp-screen" width="6.5" height="6.5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                        <circle cx="3.25" cy="3.25" r="1.75" fill="#18181B"></circle>
                    </pattern>
                </defs>
                <g class="pp-stock" fill="${ink3.hex}" transform="translate(40,310) rotate(-29)">
                    <rect width="590" height="180"></rect>
                </g>
                <g class="pp-first" fill="${ink1.hex}">
                    <circle cx="220" cy="198" r="174"></circle>
                </g>
                <g style="mix-blend-mode:multiply" class="pp-dotwork">
                    <circle cx="228" cy="398" r="114" fill="url(#pp-screen)"></circle>
                </g>
                <g class="pp-second" style="mix-blend-mode:multiply" stroke="${ink2.hex}" fill="none" stroke-width="3.7">
                    <g transform="translate(488 281)">
                        ${uses.join('')}
                    </g>
                </g>
            </svg>
        `;
    }

    function shufflePtInks() {
        const gfx = App.GraphicPalette ? App.GraphicPalette.getFiltered('all') : [];
        if (gfx.length < 30) return;
        const vivid = gfx.filter((it) => {
            const hsl = rgb12ToHsl(it.r12, it.g12, it.b12);
            return hsl.s > 0.55 && hsl.l > 0.25 && hsl.l < 0.72;
        });
        const pool = vivid.length >= 10 ? vivid : gfx;
        const picks = [];
        const usedHues = [];
        let guard = 0;
        while (picks.length < 3 && guard < 120) {
            guard++;
            const cand = pool[Math.floor(Math.random() * pool.length)];
            const h = rgb12ToHsl(cand.r12, cand.g12, cand.b12).h;
            if (usedHues.every((uh) => Math.min(Math.abs(h - uh), 360 - Math.abs(h - uh)) > 55)) {
                usedHues.push(h);
                picks.push({ label: `${cand.suffix} C`, code: cand.code, hex: cand.hex, item: cand });
            }
        }
        if (picks.length === 3) {
            toolState.ptInks = picks;
        }
    }

    function renderPtColorsPage(mount, state, handlers) {
        const { COLOR_FAMILIES } = App.Constants;
        const { PT_COLORS_OF_YEAR } = App.RalTailwind;
        const gfxPalette = App.GraphicPalette;
        const stdPalette = App.StandardPalette;
        const COPY_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        let ptVisibleItems = [];
        let ptSearchTimer = null;
        let ptFilterMenuOpen = false;

        const closePtFilterMenu = (returnFocus = false) => {
            ptFilterMenuOpen = false;
            const dd = document.getElementById('ptFilterDropdown');
            if (!dd) return;
            dd.classList.remove('is-open');
            const trigger = document.getElementById('ptFilterTrigger');
            if (trigger) {
                trigger.setAttribute('aria-expanded', 'false');
                if (returnFocus) trigger.focus();
            }
            const menu = document.getElementById('ptFilterMenu');
            if (menu) menu.setAttribute('aria-hidden', 'true');
        };

        if (!global.__lumiPtFilterGlobalBound) {
            global.__lumiPtFilterGlobalBound = true;
            document.addEventListener('click', (e) => {
                const dd = document.getElementById('ptFilterDropdown');
                if (dd && dd.classList.contains('is-open') && !dd.contains(e.target)) {
                    closePtFilterMenu(false);
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const dd = document.getElementById('ptFilterDropdown');
                    if (dd && dd.classList.contains('is-open')) {
                        e.preventDefault();
                        closePtFilterMenu(true);
                    }
                }
            });
        }

        const getSourceItems = () => {
            if (toolState.ptSource === 'coty' || toolState.ptFilter === 'coty') {
                return PT_COLORS_OF_YEAR.map((y) => ({
                    displayCode: `${y.year} · ${y.name}`,
                    subCode: y.code,
                    hex: y.hex,
                    r8: y.r8, g8: y.g8, b8: y.b8,
                    r12: y.r12, g12: y.g12, b12: y.b12,
                    toneVi: `${y.year} Color of the Year (${y.rawCode})`,
                    code: y.code,
                    searchBlob: normalizeText(`${y.year} ${y.name} ${y.code} ${y.hex}`)
                }));
            }
            const src = toolState.ptSource === 'standard' ? stdPalette : gfxPalette;
            let list = src ? src.getFiltered(toolState.ptFilter === 'all' || toolState.ptFilter === 'base' ? 'all' : toolState.ptFilter) : [];
            if (toolState.ptFilter === 'base' && toolState.ptSource !== 'standard') {
                list = list.filter((it) => !/^\d+$/.test(it.suffix));
            }
            const paperSuffix = state.paper === 'U' ? 'U' : 'C';
            return list.map((it) => ({
                displayCode: toolState.ptSource === 'standard' ? it.code : `${it.suffix} ${paperSuffix}`,
                subCode: it.code,
                hex: it.hex,
                r8: it.r8, g8: it.g8, b8: it.b8,
                r12: it.r12, g12: it.g12, b12: it.b12,
                toneVi: it.toneVi,
                code: it.code,
                searchBlob: normalizeText(`${it.suffix || ''} ${it.code} ${it.toneVi || ''} ${it.hex}`)
            }));
        };

        const getPtUrl = (code, sourceOverride) => {
            const src = sourceOverride || toolState.ptSource || 'graphic';
            if (App.Routes && App.Routes.getUrlForPtColor) {
                return App.Routes.getUrlForPtColor(code, src);
            }
            return `pt-colors.html?code=${encodeURIComponent(code)}&source=${encodeURIComponent(src)}`;
        };

        const goToPtPage = (code, sourceOverride) => {
            const targetUrl = getPtUrl(code, sourceOverride);
            if (App.Routes && App.Routes.navigate) App.Routes.navigate(targetUrl);
            else global.location.href = targetUrl;
        };

        const getPtListUrl = (sourceOverride) => {
            const src = sourceOverride || toolState.ptSource || 'graphic';
            return src === 'standard' ? 'pt-colors.html?source=standard' : 'pt-colors.html?source=graphic';
        };

        const isStandalonePtDetail = Boolean(document.body && document.body.dataset && document.body.dataset.pagePtDetail === '1');

        const renderFullPt = () => {
            if (toolState.ptDetailCode) {
                renderPtDetailPage(mount, toolState.ptDetailCode, state, handlers, {
                    COPY_SVG,
                    onBackToList: () => {
                        if (isStandalonePtDetail) {
                            global.location.href = getPtListUrl();
                            return;
                        }
                        toolState.ptDetailCode = null;
                        if (global.history && global.history.replaceState) {
                            global.history.replaceState(null, '', getPtListUrl());
                        }
                        renderFullPt();
                        global.scrollTo({ top: 0, behavior: 'smooth' });
                    },
                    onNavigatePt: (nextCode, nextSource) => {
                        goToPtPage(nextCode, nextSource);
                    }
                });
                return;
            }

            const isStd = toolState.ptSource === 'standard';
            const isCoty = toolState.ptSource === 'coty' || toolState.ptFilter === 'coty';
            const totalBase = isStd ? (stdPalette ? stdPalette.totalCount : 2314) : (gfxPalette ? gfxPalette.totalCount : 1762);
            const gfxTotalCount = gfxPalette ? gfxPalette.totalCount : 1762;
            const stdTotalCount = stdPalette ? stdPalette.totalCount : 2314;
            const baseInkCount = gfxPalette ? gfxPalette.getFiltered('all').filter((it) => !/^\d+$/.test(it.suffix)).length : 51;
            const cotyTotalCount = PT_COLORS_OF_YEAR.length;
            const famSourcePalette = isStd ? stdPalette : gfxPalette;
            const famSourceLabel = isStd ? 'Fashion & Interior' : 'Solid Coated';
            const activeFamilyObj = (!isCoty && toolState.ptFilter !== 'all' && toolState.ptFilter !== 'base')
                ? COLOR_FAMILIES.find((f) => f.id === toolState.ptFilter)
                : null;
            const activeFilterKey = isCoty
                ? 'src:coty'
                : (activeFamilyObj
                    ? `fam:${activeFamilyObj.id}`
                    : (isStd ? 'src:standard' : (toolState.ptFilter === 'base' ? 'src:base' : 'src:graphic')));

            const FILTER_ICONS = {
                all: `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="5.5" height="5.5" rx="1.2"/><rect x="10.5" y="2" width="5.5" height="5.5" rx="1.2"/><rect x="2" y="10.5" width="5.5" height="5.5" rx="1.2"/><rect x="10.5" y="10.5" width="5.5" height="5.5" rx="1.2"/></svg>`,
                base: `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2.2C6.4 5.5 4.2 8.2 4.2 10.9a4.8 4.8 0 0 0 9.6 0c0-2.7-2.2-5.4-4.8-8.7z"/></svg>`,
                coty: `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2l1.85 4.15L15 7l-3.2 2.95L12.7 14 9 11.75 5.3 14l.9-4.05L3 7l4.15-.85L9 2z"/></svg>`,
                standard: `<svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="5.5" height="13" rx="1.5"/><path d="M8 6.5l4.2-1.8 3 9.4-4.2 1.4"/></svg>`,
                check: `<svg class="pt-dd-check" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.8"/></svg>`
            };

            const activeTriggerLead = activeFamilyObj
                ? `<span class="pt-dd-dot" style="background:${activeFamilyObj.dot};"></span>`
                : `<span class="pt-dd-lead-icon ${activeFilterKey === 'src:coty' ? 'is-coty' : ''}">${activeFilterKey === 'src:coty' ? FILTER_ICONS.coty : (activeFilterKey === 'src:base' ? FILTER_ICONS.base : (activeFilterKey === 'src:standard' ? FILTER_ICONS.standard : FILTER_ICONS.all))}</span>`;
            const activeTriggerLabel = activeFamilyObj
                ? activeFamilyObj.name
                : (isCoty
                    ? 'Colors of the Year'
                    : (isStd
                        ? 'Fashion & Interior'
                        : (toolState.ptFilter === 'base' ? 'Base & Gray Inks' : 'All colors')));

            const collectionOptions = [
                { value: 'src:graphic', label: 'All colors', sub: 'Solid Coated', count: gfxTotalCount.toLocaleString('en-US'), icon: FILTER_ICONS.all, iconClass: '' },
                { value: 'src:base', label: 'Base & Gray Inks', sub: 'Spot mixing inks', count: baseInkCount.toLocaleString('en-US'), icon: FILTER_ICONS.base, iconClass: '' },
                { value: 'src:coty', label: 'Colors of the Year', sub: '2000–2026', count: String(cotyTotalCount), icon: FILTER_ICONS.coty, iconClass: 'is-coty' },
                { value: 'src:standard', label: 'Fashion & Interior', sub: 'TCX / TPG archive', count: stdTotalCount.toLocaleString('en-US'), icon: FILTER_ICONS.standard, iconClass: '' }
            ];

            const familyOptionsHtml = COLOR_FAMILIES.map((f, idx) => {
                const fCount = famSourcePalette ? famSourcePalette.getFiltered(f.id).length : 0;
                const isSelected = activeFilterKey === `fam:${f.id}`;
                const isSpanFull = idx === COLOR_FAMILIES.length - 1 && COLOR_FAMILIES.length % 2 === 1;
                return `
                    <button type="button" role="option" aria-selected="${isSelected ? 'true' : 'false'}" class="pt-dd-fam-item ${isSelected ? 'is-active' : ''} ${isSpanFull ? 'is-span-full' : ''}" data-filter-val="fam:${f.id}">
                        <span class="pt-dd-dot" style="background:${f.dot};"></span>
                        <span class="pt-dd-fam-name">${f.name}</span>
                        <span class="pt-dd-fam-count">${fCount}</span>
                        ${isSelected ? FILTER_ICONS.check : ''}
                    </button>
                `;
            }).join('');

            const subtitle = isStd
                ? `${totalBase.toLocaleString('en-US')} Fashion & Interior inks & ${cotyTotalCount} Colors of the Year`
                : `${totalBase.toLocaleString('en-US')} Solid Coated inks & ${cotyTotalCount} Colors of the Year`;

            mount.innerHTML = `
                <!-- 1. Full-Bleed Warm Paper Swiss Print Hero Banner -->
                <div class="pt-hero-fullbleed">
                    <div class="pt-hero-inner">
                        <div class="pt-hero-left">
                            <div class="pt-hero-eyebrow">
                                <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                                    <circle cx="10" cy="10" r="5"/>
                                    <path d="M10 1.5v17M1.5 10h17"/>
                                </svg>
                                <span>COLOR DIRECTORY</span>
                            </div>
                            <h1 class="pt-hero-title">PT Colors<sup>®</sup></h1>
                            <p class="pt-hero-sub">${subtitle}</p>
                            <div class="pt-hero-actions">
                                <button id="ptMatchColorBtn" type="button" class="pt-btn-black">
                                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M2 22l5-1 12-12a2.8 2.8 0 0 0-4-4L3 17l-1 5z"/>
                                        <path d="M13 7l4 4"/>
                                    </svg>
                                    <span>Match a color</span>
                                </button>
                                <button id="ptCotyToggleBtn" type="button" class="pt-btn-outline ${isCoty ? 'is-active' : ''}">
                                    <span>2000–2026</span>
                                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M4 6l4 4 4-4"/>
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div class="pt-hero-right">
                            <div id="ptHeroArtMount">${buildPtHeroArtSvg(toolState.ptInks)}</div>
                            <div class="pt-ink-bar">
                                <div class="pt-ink-chips" id="ptInkChipsMount"></div>
                                <span class="pt-ink-sep" aria-hidden="true"></span>
                                <button id="ptShuffleInksBtn" type="button" class="pt-shuffle-btn">
                                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>
                                    </svg>
                                    <span>Shuffle inks</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Khay Match a color mở nhanh -->
                <div class="pt-body-container">
                    <div id="ptMatcherDrawer" class="ral-matcher-drawer ${toolState.ptMatcherOpen ? '' : 'hidden'}"></div>

                    <!-- 2. Thanh tìm kiếm gạch chân + Dropdown lọc + Số lượng + Nút Grid -->
                    <div class="pt-toolbar">
                        <div class="pt-search-underline">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/>
                            </svg>
                            <input id="ptSearchInput" type="text" class="pt-search-input" placeholder="Search code, color, year or HEX" value="${toolState.ptQuery}" autocomplete="off">
                        </div>

                        <div class="pt-toolbar-right">
                            <div id="ptFilterDropdown" class="pt-filter-dd">
                                <button id="ptFilterTrigger" type="button" class="pt-filter-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="ptFilterMenu" aria-label="Filter PT Colors catalog">
                                    <span class="pt-filter-trigger-left">
                                        ${activeTriggerLead}
                                        <span class="pt-filter-trigger-label">${activeTriggerLabel}</span>
                                    </span>
                                    <svg class="pt-filter-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M4 6l4 4 4-4"/>
                                    </svg>
                                </button>
                                <div id="ptFilterMenu" class="pt-filter-menu" role="listbox" aria-label="PT color filters" aria-hidden="true">
                                    <div class="pt-dd-section">
                                        <div class="pt-dd-heading">
                                            <span>Collections</span>
                                        </div>
                                        <div class="pt-dd-list">
                                            ${collectionOptions.map((opt) => {
                                                const isSelected = activeFilterKey === opt.value;
                                                return `
                                                    <button type="button" role="option" aria-selected="${isSelected ? 'true' : 'false'}" class="pt-dd-item ${isSelected ? 'is-active' : ''}" data-filter-val="${opt.value}">
                                                        <span class="pt-dd-icon ${opt.iconClass}">${opt.icon}</span>
                                                        <span class="pt-dd-text">
                                                            <strong>${opt.label}</strong>
                                                            <small>${opt.sub}</small>
                                                        </span>
                                                        <span class="pt-dd-count">${opt.count}</span>
                                                        ${isSelected ? FILTER_ICONS.check : ''}
                                                    </button>
                                                `;
                                            }).join('')}
                                        </div>
                                    </div>
                                    <div class="pt-dd-divider" aria-hidden="true"></div>
                                    <div class="pt-dd-section">
                                        <div class="pt-dd-heading">
                                            <span>Color families</span>
                                            <span class="pt-dd-heading-meta">${famSourceLabel}</span>
                                        </div>
                                        <div class="pt-dd-fam-grid">
                                            ${familyOptionsHtml}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <span id="ptCountLabel" class="pt-count-label"></span>

                            <button id="ptGridDensityBtn" type="button" class="pt-grid-toggle-btn ${toolState.ptCompact ? 'active' : ''}" title="Toggle view: 7-column standard / 12-column compact" aria-label="Toggle grid density">
                                <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65">
                                    <rect x="2" y="2" width="5.5" height="5.5" rx="1"/>
                                    <rect x="10.5" y="2" width="5.5" height="5.5" rx="1"/>
                                    <rect x="2" y="10.5" width="5.5" height="5.5" rx="1"/>
                                    <rect x="10.5" y="10.5" width="5.5" height="5.5" rx="1"/>
                                </svg>
                            </button>
                        </div>
                    </div>

                    <!-- 3. Lưới 7 cột (hoặc 12 cột Compact) hiển thị TOÀN BỘ màu trên 1 trang duy nhất -->
                    <div id="ptSwatchesGrid" class="${toolState.ptCompact ? 'pt-grid-12' : 'pt-grid-7'}"></div>
                </div>
            `;

            // Render 3 nút mực trên thẻ trắng Hero
            const renderInkBar = () => {
                const wrap = document.getElementById('ptInkChipsMount');
                if (!wrap) return;
                wrap.innerHTML = toolState.ptInks.map((ink, idx) => `
                    <button type="button" class="pt-ink-chip" data-ink-idx="${idx}" title="Inspect ${ink.label} (${ink.hex})">
                        <span class="pt-ink-sq" style="background:${ink.hex};"></span>
                        <span>${ink.label}</span>
                    </button>
                `).join('');
                wrap.querySelectorAll('[data-ink-idx]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const ink = toolState.ptInks[Number(btn.dataset.inkIdx)];
                        goToPtPage(ink.code, 'graphic');
                    });
                });
            };
            renderInkBar();

            document.getElementById('ptShuffleInksBtn').addEventListener('click', (e) => {
                shufflePtInks();
                const artMount = document.getElementById('ptHeroArtMount');
                artMount.innerHTML = buildPtHeroArtSvg(toolState.ptInks);
                if (App.Motion) {
                    const icon = e.currentTarget.querySelector('svg');
                    if (icon) App.Motion.spinOnce(icon);
                    artMount.classList.remove('is-shuffling');
                    void artMount.offsetWidth;
                    artMount.classList.add('is-shuffling');
                }
                renderInkBar();
                if (App.Motion) {
                    App.Motion.triggerWave(document.getElementById('ptInkChipsMount'), '.pt-ink-chip', 3, 'lm-pop');
                }
            });

            document.getElementById('ptMatchColorBtn').addEventListener('click', () => {
                toolState.ptMatcherOpen = !toolState.ptMatcherOpen;
                renderPtMatcher();
            });

            document.getElementById('ptCotyToggleBtn').addEventListener('click', () => {
                if (toolState.ptSource === 'coty' || toolState.ptFilter === 'coty') {
                    toolState.ptSource = 'graphic';
                    toolState.ptFilter = 'all';
                } else {
                    toolState.ptSource = 'coty';
                    toolState.ptFilter = 'coty';
                }
                toolState.ptPage = 1;
                renderFullPt();
            });

            const ptFilterDd = document.getElementById('ptFilterDropdown');
            const ptFilterTrigger = document.getElementById('ptFilterTrigger');
            const ptFilterMenu = document.getElementById('ptFilterMenu');
            ptFilterMenuOpen = false;

            const applyPtFilterValue = (v) => {
                if (v === 'src:graphic') { toolState.ptSource = 'graphic'; toolState.ptFilter = 'all'; }
                else if (v === 'src:base') { toolState.ptSource = 'graphic'; toolState.ptFilter = 'base'; }
                else if (v === 'src:standard') { toolState.ptSource = 'standard'; toolState.ptFilter = 'all'; }
                else if (v === 'src:coty') { toolState.ptSource = 'coty'; toolState.ptFilter = 'coty'; }
                else if (v.startsWith('fam:')) {
                    if (toolState.ptSource === 'coty') toolState.ptSource = 'graphic';
                    toolState.ptFilter = v.slice(4);
                }
                toolState.ptPage = 1;
                closePtFilterMenu(false);
                renderFullPt();
            };

            const togglePtFilterMenu = (forceOpen) => {
                const next = typeof forceOpen === 'boolean' ? forceOpen : !ptFilterMenuOpen;
                ptFilterMenuOpen = next;
                ptFilterDd.classList.toggle('is-open', next);
                ptFilterTrigger.setAttribute('aria-expanded', next ? 'true' : 'false');
                ptFilterMenu.setAttribute('aria-hidden', next ? 'false' : 'true');
            };

            ptFilterTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                togglePtFilterMenu();
            });

            ptFilterTrigger.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    togglePtFilterMenu(true);
                    const opts = Array.from(ptFilterMenu.querySelectorAll('[data-filter-val]'));
                    const target = ptFilterMenu.querySelector('[data-filter-val].is-active') || opts[0];
                    if (target) target.focus();
                }
            });

            ptFilterMenu.addEventListener('click', (e) => {
                const opt = e.target.closest('[data-filter-val]');
                if (!opt) return;
                applyPtFilterValue(opt.dataset.filterVal);
            });

            ptFilterMenu.addEventListener('keydown', (e) => {
                const opts = Array.from(ptFilterMenu.querySelectorAll('[data-filter-val]'));
                const idx = opts.indexOf(document.activeElement);
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const next = opts[(idx + 1) % opts.length];
                    if (next) next.focus();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    const prev = opts[(idx - 1 + opts.length) % opts.length];
                    if (prev) prev.focus();
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    if (opts[0]) opts[0].focus();
                } else if (e.key === 'End') {
                    e.preventDefault();
                    if (opts[opts.length - 1]) opts[opts.length - 1].focus();
                }
            });

            document.getElementById('ptGridDensityBtn').addEventListener('click', () => {
                toolState.ptCompact = !toolState.ptCompact;
                document.getElementById('ptGridDensityBtn').classList.toggle('active', toolState.ptCompact);
                const g = document.getElementById('ptSwatchesGrid');
                g.className = toolState.ptCompact ? 'pt-grid-12' : 'pt-grid-7';
                if (App.Motion) App.Motion.triggerWave(g, '.pt-swatch-cell', 24);
            });

            document.getElementById('ptSearchInput').addEventListener('input', (e) => {
                toolState.ptQuery = e.target.value;
                clearTimeout(ptSearchTimer);
                ptSearchTimer = setTimeout(renderPtGrid, 75);
            });

            // Ủy quyền sự kiện (Event Delegation) trên toàn lưới để render 2.300+ ô siêu mượt
            const ptGridEl = document.getElementById('ptSwatchesGrid');
            ptGridEl.addEventListener('click', (e) => {
                const cell = e.target.closest('.pt-swatch-cell');
                if (!cell) return;
                const it = ptVisibleItems[Number(cell.dataset.ptIdx)];
                if (!it) return;

                if (e.target.closest('.pt-swatch-hex-btn')) {
                    handlers.onCopy(it.hex, `${it.displayCode} HEX`);
                    return;
                }
                const c = makeBridgeFromHex(it.hex, it.code, state, it.toneVi);
                if (e.target.closest('.pt-pin-corner')) {
                    handlers.onTogglePin(c);
                    const btn = cell.querySelector('.pt-pin-corner');
                    const nowPinned = App.State.isPinned(c.r12, c.g12, c.b12);
                    btn.classList.toggle('is-pinned', nowPinned);
                    btn.textContent = nowPinned ? '✓' : '+';
                    return;
                }
                goToPtPage(it.code, toolState.ptSource);
            });

            renderPtMatcher();
            renderPtGrid();
        };

        const renderPtMatcher = () => {
            const drawer = document.getElementById('ptMatcherDrawer');
            if (!drawer) return;
            drawer.classList.toggle('hidden', !toolState.ptMatcherOpen);
            if (!toolState.ptMatcherOpen) return;

            const rgb = hexToRgb8(toolState.ptMatchHex) || { r: 249, g: 56, b: 34 };
            const tOk = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const ta = tOk.C * Math.cos((tOk.H * Math.PI) / 180);
            const tb = tOk.C * Math.sin((tOk.H * Math.PI) / 180);
            const pool = (toolState.ptSource === 'standard' ? stdPalette : gfxPalette).getFiltered('all');
            const top4 = pool.map((it) => {
                const o = srgbToOklch(it.r8 / 255, it.g8 / 255, it.b8 / 255);
                const d = Math.hypot(tOk.L - o.L, ta - o.C * Math.cos((o.H * Math.PI) / 180), tb - o.C * Math.sin((o.H * Math.PI) / 180));
                return { item: it, dist: d };
            }).sort((a, b) => a.dist - b.dist).slice(0, 4);

            drawer.innerHTML = `
                <div class="ral-matcher-head">
                    <div class="conv-input-row">
                        <label class="picker-trigger conv-picker">
                            <span class="picker-swatch" style="background:${toolState.ptMatchHex};"></span>
                            <span class="picker-label"><strong>Pick any color</strong><small>${toolState.ptMatchHex}</small></span>
                            <input id="ptDrawerColorInput" type="color" value="${toolState.ptMatchHex}">
                        </label>
                        <input id="ptDrawerHexInput" type="text" class="input-ui mono-inline conv-hex-input" value="${toolState.ptMatchHex}" maxlength="7" placeholder="#HEX">
                        <span class="helper-note">4 closest PT codes (OKLab):</span>
                    </div>
                    <button id="ptCloseMatcherBtn" type="button" class="btn btn-sm">Close ✕</button>
                </div>
                <div class="ral-matcher-grid">
                    ${top4.map((m, idx) => `
                        <div class="ral-matcher-card" data-pt-match="${idx}">
                            <div class="ral-matcher-chip" style="background:${m.item.hex};color:${getTextColorOnHex(m.item.hex)};">
                                <span>${m.item.code}</span>
                                <small>${m.item.hex}</small>
                            </div>
                            <div class="ral-matcher-meta">
                                <strong>${m.item.toneVi || m.item.code}</strong>
                                <span>OKLab ${(m.dist * 100).toFixed(1)}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
            document.getElementById('ptDrawerColorInput').addEventListener('input', (e) => {
                toolState.ptMatchHex = e.target.value.toUpperCase();
                renderPtMatcher();
            });
            document.getElementById('ptDrawerHexInput').addEventListener('change', (e) => {
                const r = hexToRgb8(e.target.value);
                if (r) { toolState.ptMatchHex = rgb8ToHex(r.r, r.g, r.b); renderPtMatcher(); }
            });
            document.getElementById('ptCloseMatcherBtn').addEventListener('click', () => {
                toolState.ptMatcherOpen = false;
                renderPtMatcher();
            });
            drawer.querySelectorAll('[data-pt-match]').forEach((card) => {
                card.addEventListener('click', () => {
                    const it = top4[Number(card.dataset.ptMatch)].item;
                    const matchSrc = toolState.ptSource === 'standard' ? 'standard' : 'graphic';
                    goToPtPage(it.code, matchSrc);
                });
            });
        };

        const renderPtGrid = () => {
            const rawQ = String(toolState.ptQuery || '').trim();
            const parsedHex = /^#?[0-9a-fA-F]{6}$/.test(rawQ) ? hexToRgb8(rawQ) : null;
            let items = getSourceItems();

            if (parsedHex) {
                const tOk = srgbToOklch(parsedHex.r / 255, parsedHex.g / 255, parsedHex.b / 255);
                const ta = tOk.C * Math.cos((tOk.H * Math.PI) / 180);
                const tb = tOk.C * Math.sin((tOk.H * Math.PI) / 180);
                items = items.map((it) => {
                    const o = srgbToOklch(it.r8 / 255, it.g8 / 255, it.b8 / 255);
                    const d = Math.hypot(tOk.L - o.L, ta - o.C * Math.cos((o.H * Math.PI) / 180), tb - o.C * Math.sin((o.H * Math.PI) / 180));
                    return { ...it, okDist: d };
                }).sort((a, b) => a.okDist - b.okDist).slice(0, 28);
            } else if (rawQ) {
                const q = normalizeText(rawQ);
                items = items.filter((it) => it.searchBlob.includes(q));
            }

            ptVisibleItems = items;
            const totalItems = items.length;
            document.getElementById('ptCountLabel').textContent = `${totalItems.toLocaleString('en-US')} swatches`;

            const grid = document.getElementById('ptSwatchesGrid');
            if (totalItems === 0) {
                grid.innerHTML = `<div class="surface-card" style="grid-column:1/-1;"><p class="helper-note">No PT codes found matching "<strong>${rawQ}</strong>".</p></div>`;
                return;
            }

            const htmlParts = new Array(totalItems);
            for (let i = 0; i < totalItems; i++) {
                const it = items[i];
                const pinned = App.State.isPinned(it.r12, it.g12, it.b12);
                const ink = getTextColorOnHex(it.hex);
                htmlParts[i] =
                    `<article class="pt-swatch-cell" data-pt-idx="${i}" tabindex="0">` +
                        `<div class="pt-swatch-block" style="background:${it.hex};color:${ink};">` +
                            `<button type="button" class="pt-pin-corner ${pinned ? 'is-pinned' : ''}" title="${pinned ? 'Remove from collection' : 'Pin this color'}">${pinned ? '✓' : '+'}</button>` +
                        `</div>` +
                        `<div class="pt-swatch-meta">` +
                            `<div class="pt-swatch-code">${it.displayCode}</div>` +
                            `<button type="button" class="pt-swatch-hex-btn" title="Copy ${it.hex}">` +
                                `<span>${it.hex}</span>${COPY_SVG}` +
                            `</button>` +
                        `</div>` +
                    `</article>`;
            }
            grid.innerHTML = htmlParts.join('');
            if (App.Motion) {
                App.Motion.triggerWave(grid, '.pt-swatch-cell', 28);
            }
        };

        renderFullPt();
    }

    // =========================================================================
    // 1D. TRANG CHI TIẾT TỪNG MÀU PT (100 C — OVERPRINT PLATE + CMYK + RAL + NEARBY)
    // =========================================================================
    const PT_SECOND_INK_DEFAULTS = [
        'PT Reflex Blue', 'PT Blue 072', 'PT Black', 'PT Bright Red', 'PT Process Cyan',
        'PT Rubine Red', 'PT Violet', 'PT Green', 'PT Orange 021', 'PT Dark Blue',
        'PT Magenta', 'PT Warm Red', 'PT Purple', 'PT Yellow', 'PT Red 032'
    ];

    function computeMultiplyHex(hex1, hex2) {
        const a = hexToRgb8(hex1) || { r: 246, g: 235, b: 97 };
        const b = hexToRgb8(hex2) || { r: 0, g: 20, b: 137 };
        return rgb8ToHex(
            Math.round((a.r * b.r) / 255),
            Math.round((a.g * b.g) / 255),
            Math.round((a.b * b.b) / 255)
        );
    }

    function buildPtDetailPlateSvg(secondHex, plateOffset, plateAngle) {
        const spokes = [];
        const loopCount = 48;
        for (let i = 0; i < loopCount; i++) {
            const deg = (i * 360) / loopCount;
            spokes.push(`<use href="#ptd-spoke" transform="rotate(${deg.toFixed(2)})"></use>`);
        }

        const ox = 398 + plateOffset * 1.4;
        const oy = 212 + plateOffset * 0.45;
        return `
            <svg xmlns="http://www.w3.org/2000/svg" class="ptd-plate-svg" viewBox="0 0 640 420" aria-hidden="true">
                <defs>
                    <path id="ptd-spoke" d="M-24 0a168 38 0 1 0 336 0a168 38 0 1 0-336 0" transform="rotate(0 144 0)"></path>
                    <pattern id="ptd-dots" width="6.2" height="6.2" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                        <circle cx="3.1" cy="3.1" r="1.55" fill="#18181B"></circle>
                    </pattern>
                </defs>
                <!-- Dải giấy khoét trắng kiểu risograph -->
                <g transform="translate(86, 250) rotate(-32)" fill="#F5F3EC" opacity="0.92">
                    <rect width="410" height="128" rx="1"></rect>
                </g>
                <!-- Vòng tròn mảnh đồng điệu -->
                <circle cx="242" cy="176" r="134" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="1.2"></circle>
                <!-- Mảng chấm Halftone -->
                <g style="mix-blend-mode:multiply">
                    <circle cx="244" cy="306" r="88" fill="url(#ptd-dots)" opacity="0.82"></circle>
                </g>
                <!-- Bản in mực thứ 2 (dịch chuyển trực tiếp theo thanh Plate offset) -->
                <g style="mix-blend-mode:multiply" stroke="${secondHex}" fill="none" stroke-width="2.1">
                    <g transform="translate(${ox.toFixed(1)}, ${oy.toFixed(1)}) rotate(${plateAngle})">
                        ${spokes.join('')}
                        <circle cx="0" cy="0" r="172" stroke-width="2.2"></circle>
                    </g>
                </g>
            </svg>
        `;
    }

    function downloadPtPosterPng(primaryItem, displayCode, secondInk, plateOffset, plateAngle) {
        const cvs = document.createElement('canvas');
        cvs.width = 1600;
        cvs.height = 900;
        const ctx = cvs.getContext('2d');
        const ink = getTextColorOnHex(primaryItem.hex);

        ctx.fillStyle = primaryItem.hex;
        ctx.fillRect(0, 0, 1600, 900);

        ctx.save();
        ctx.translate(780, 560);
        ctx.rotate((-32 * Math.PI) / 180);
        ctx.fillStyle = 'rgba(245, 243, 236, 0.92)';
        ctx.fillRect(0, 0, 620, 195);
        ctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.translate(1190 + plateOffset * 2.2, 450 + plateOffset * 0.7);
        ctx.rotate((plateAngle * Math.PI) / 180);
        ctx.strokeStyle = secondInk.hex;
        ctx.lineWidth = 3.2;
        for (let i = 0; i < 48; i++) {
            ctx.save();
            ctx.rotate((i * Math.PI * 2) / 48);
            ctx.beginPath();
            ctx.ellipse(150, 0, 175, 42, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 290, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = ink;
        ctx.font = '600 22px Inter, Arial, sans-serif';
        ctx.fillText('LUMI COLORS · SOLID COATED', 110, 270);
        ctx.font = '700 48px Inter, Arial, sans-serif';
        ctx.fillText('PT Colors®', 110, 355);
        ctx.font = '800 176px Inter, Arial, sans-serif';
        ctx.fillText(displayCode, 102, 535);
        ctx.font = '600 28px monospace';
        ctx.fillText(`${primaryItem.hex}  ×  ${secondInk.display} (${secondInk.hex})`, 110, 625);

        const a = document.createElement('a');
        a.download = `lumi_pt_${displayCode.replace(/\s+/g, '_').toLowerCase()}.png`;
        a.href = cvs.toDataURL('image/png');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    function renderPtDetailPage(mount, codeStr, state, handlers, nav) {
        const gfxPalette = App.GraphicPalette;
        const stdPalette = App.StandardPalette;
        const { PT_COLORS_OF_YEAR, RAL_GROUPS, findNearestRal } = App.RalTailwind;
        const paperSuffix = state.paper === 'U' ? 'U' : 'C';

        const buildPool = () => {
            if (toolState.ptSource === 'coty') {
                return PT_COLORS_OF_YEAR.map((y) => ({
                    code: y.code,
                    displayCode: `${y.year} · ${y.name}`,
                    seriesLabel: 'Colors of the Year',
                    hex: y.hex, r8: y.r8, g8: y.g8, b8: y.b8, r12: y.r12, g12: y.g12, b12: y.b12,
                    toneVi: `${y.year} Color of the Year (${y.rawCode})`
                }));
            }
            if (toolState.ptSource === 'standard' && stdPalette) {
                return stdPalette.getFiltered('all').map((it) => ({
                    code: it.code,
                    displayCode: it.code,
                    seriesLabel: 'Fashion & Interior',
                    hex: it.hex, r8: it.r8, g8: it.g8, b8: it.b8, r12: it.r12, g12: it.g12, b12: it.b12,
                    toneVi: it.toneVi
                }));
            }
            return (gfxPalette ? gfxPalette.getFiltered('all') : []).map((it) => ({
                code: it.code,
                displayCode: `${it.suffix} ${paperSuffix}`,
                seriesLabel: paperSuffix === 'U' ? 'Solid Uncoated' : 'Solid Coated',
                hex: it.hex, r8: it.r8, g8: it.g8, b8: it.b8, r12: it.r12, g12: it.g12, b12: it.b12,
                toneVi: it.toneVi
            }));
        };

        const pool = buildPool();
        let idx = pool.findIndex((x) => x.code === codeStr);
        if (idx < 0 && codeStr) {
            // Tự động chuẩn hóa mã viết gọn (vd: "101", "101 U", "19-4052", "PT 17-1230")
            const normTarget = String(codeStr).trim().replace(/\s+(U|C|UP|CP)$/i, '');
            const bySuffix = pool.findIndex((x) => x.code.toLowerCase() === normTarget.toLowerCase() || x.displayCode.toLowerCase() === String(codeStr).trim().toLowerCase());
            if (bySuffix >= 0) {
                idx = bySuffix;
            } else if (gfxPalette && gfxPalette.findByCode && gfxPalette.findByCode(normTarget)) {
                const foundGfx = gfxPalette.findByCode(normTarget);
                toolState.ptSource = 'graphic';
                return renderPtDetailPage(mount, foundGfx.code, state, handlers, nav);
            } else if (stdPalette && stdPalette.findByCode && stdPalette.findByCode(normTarget)) {
                const foundStd = stdPalette.findByCode(normTarget);
                toolState.ptSource = 'standard';
                return renderPtDetailPage(mount, foundStd.code, state, handlers, nav);
            } else {
                const foundCoty = PT_COLORS_OF_YEAR.find((y) =>
                    y.code.toLowerCase() === normTarget.toLowerCase() ||
                    y.rawCode.toLowerCase() === normTarget.toLowerCase() ||
                    y.rawCode.replace(/-/g, '·') === normTarget.replace(/-/g, '·')
                );
                if (foundCoty) {
                    toolState.ptSource = 'coty';
                    return renderPtDetailPage(mount, foundCoty.code, state, handlers, nav);
                }
                idx = 0;
            }
        }
        if (idx < 0) idx = 0;
        const item = pool[idx];
        document.title = `${item.displayCode} (${item.hex}) — PT Colors — LUMI COLORS`;
        const total = pool.length;
        const prevItem = pool[(idx - 1 + total) % total];
        const nextItem = pool[(idx + 1) % total];

        const gfxAll = gfxPalette ? gfxPalette.getFiltered('all') : [];
        const secondOptions = [];
        PT_SECOND_INK_DEFAULTS.forEach((cName) => {
            const found = gfxAll.find((x) => x.code === cName);
            if (found) secondOptions.push({ code: found.code, display: `${found.suffix} C`, hex: found.hex });
        });
        let activeSecond = secondOptions.find((x) => x.code === toolState.ptSecondInkCode);
        if (!activeSecond) {
            const customFound = gfxAll.find((x) => x.code === toolState.ptSecondInkCode);
            if (customFound) {
                activeSecond = { code: customFound.code, display: `${customFound.suffix} C`, hex: customFound.hex };
                secondOptions.unshift(activeSecond);
            } else {
                activeSecond = secondOptions[0] || { code: 'PT Reflex Blue', display: 'Reflex Blue C', hex: '#001489' };
                toolState.ptSecondInkCode = activeSecond.code;
            }
        }

        const bridge = makeBridgeFromHex(item.hex, item.code, state, item.toneVi);
        const hsl = rgb12ToHsl(item.r12, item.g12, item.b12);
        const oklch = srgbToOklch(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const cmykStd = rgb8ToCmyk(item.r8, item.g8, item.b8);
        const totalInk = cmykStd.c + cmykStd.m + cmykStd.y + cmykStd.k;
        const shiftRisk = bridge.deltaE < 4.5 ? 'low' : (bridge.deltaE < 11 ? 'moderate' : 'high');

        const heroInk = getTextColorOnHex(item.hex);
        const isDarkHero = heroInk === '#FFFFFF';

        const rgbStr = `rgb(${item.r8}, ${item.g8}, ${item.b8})`;
        const hslStr = `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`;
        const oklchStr = `oklch(${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)})`;
        const cmykStr = `${cmykStd.c}%, ${cmykStd.m}%, ${cmykStd.y}%, ${cmykStd.k}%`;

        // Closest RAL Classic (ưu tiên CIELAB ΔE nhỏ nhất khớp đúng nhãn CIELAB ΔE)
        const targetLabPt = App.ColorMath.srgbToLab(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const ralMatch = App.RalTailwind.RAL_ITEMS.map((rIt) => ({
            item: rIt,
            deltaE: Math.hypot(targetLabPt.L - rIt.lab.L, targetLabPt.a - rIt.lab.a, targetLabPt.b - rIt.lab.b)
        })).sort((a, b) => a.deltaE - b.deltaE)[0];
        const ralGroup = RAL_GROUPS.find((g) => g.id === ralMatch.item.group) || RAL_GROUPS[1];

        const lum = getRelativeLuminance(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const whiteRatio = calcContrastRatio(lum, 1.0);
        const blackRatio = calcContrastRatio(lum, 0.0);
        const fmtWcag = (r) => (Math.floor(r * 100) / 100).toFixed(2);
        const fmtGrade = (r) => (r >= 7 ? 'AAA' : (r >= 4.5 ? 'AA' : (r >= 3 ? 'AA Large' : 'Fail')));
        const recText = blackRatio >= whiteRatio ? 'Black (#000000)' : 'White (#FFFFFF)';

        const tOk = srgbToOklch(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const ta = tOk.C * Math.cos((tOk.H * Math.PI) / 180);
        const tb = tOk.C * Math.sin((tOk.H * Math.PI) / 180);
        const nearby = pool
            .filter((x) => x.code !== item.code)
            .map((x) => {
                const o = srgbToOklch(x.r8 / 255, x.g8 / 255, x.b8 / 255);
                const d = Math.hypot(tOk.L - o.L, ta - o.C * Math.cos((o.H * Math.PI) / 180), tb - o.C * Math.sin((o.H * Math.PI) / 180));
                const pct = Math.max(50, Math.min(99, Math.round((1 - d * 1.45) * 100)));
                return { item: x, dist: d, pct };
            })
            .sort((a, b) => a.dist - b.dist)
            .slice(0, 6);

        const copyBtnSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        const overprintHex = computeMultiplyHex(item.hex, activeSecond.hex);

        const valRows = [
            { key: 'PT Colors', val: item.displayCode, copy: item.displayCode },
            { key: 'HEX', val: item.hex, copy: item.hex },
            { key: 'RGB', val: rgbStr, copy: rgbStr },
            { key: 'HSL', val: hslStr, copy: hslStr },
            { key: 'OKLCH', val: oklchStr, copy: oklchStr },
            { key: 'CMYK (approx.)', val: cmykStr, copy: `cmyk(${cmykStr})` }
        ];

        mount.innerHTML = `
            <div class="ptd-topbar">
                <nav class="ral-breadcrumb" aria-label="PT color breadcrumb">
                    <button id="ptdBcRoot" type="button" class="ral-bc-link">PT Colors</button>
                    <span class="ral-bc-sep">›</span>
                    <button id="ptdBcSeries" type="button" class="ral-bc-link">${item.seriesLabel}</button>
                </nav>
                <div class="ptd-top-arrows">
                    <button id="ptdCopyLinkBtn" type="button" class="ptd-sq-arrow" title="Copy direct link to ${item.displayCode}" aria-label="Copy color page link">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                    </button>
                    <button id="ptdPrevBtn" type="button" class="ptd-sq-arrow" title="Previous: ${prevItem.displayCode}" aria-label="Previous PT color">‹</button>
                    <button id="ptdNextBtn" type="button" class="ptd-sq-arrow" title="Next: ${nextItem.displayCode}" aria-label="Next PT color">›</button>
                </div>
            </div>

            <div class="ptd-hero-fullbleed ${isDarkHero ? 'is-dark-bg' : 'is-light-bg'}" style="background-color:${item.hex};color:${heroInk};">
                <div class="ptd-hero-inner">
                    <div class="ptd-hero-left">
                        <div class="ptd-hero-eyebrow">
                            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                                <circle cx="10" cy="10" r="5"/><path d="M10 1.5v17M1.5 10h17"/>
                            </svg>
                            <span>${item.seriesLabel.toUpperCase()}</span>
                        </div>
                        <div class="ptd-hero-brand">PT Colors<sup>®</sup></div>
                        <h1 class="ptd-hero-code">${item.displayCode}</h1>
                        <div class="ptd-hero-btns">
                            <button id="ptdCopyHexBtn" type="button" class="ptd-btn-solid">
                                ${copyBtnSvg}
                                <span>Copy ${item.hex}</span>
                            </button>
                            <button id="ptdExploreBtn" type="button" class="ptd-btn-outline">
                                <span>Explore color →</span>
                            </button>
                        </div>
                    </div>

                    <div id="ptdPlateMount" class="ptd-hero-right">
                        ${buildPtDetailPlateSvg(activeSecond.hex, toolState.ptPlateOffset, toolState.ptPlateAngle)}
                    </div>
                </div>
            </div>

            <div class="ptd-body-wrap">
                <div class="ptd-overprint-controls">
                    <div class="ptd-second-ink-wrap">
                        <span class="ptd-ctrl-label">Second ink</span>
                        <div class="ptd-ink-select-wrap">
                            <span id="ptdSecondDot" class="ptd-ink-dot" style="background:${activeSecond.hex};"></span>
                            <select id="ptdSecondInkSelect" class="ptd-ink-select" aria-label="Select second printing ink">
                                ${secondOptions.map((o) => `<option value="${o.code}" ${o.code === activeSecond.code ? 'selected' : ''}>${o.display}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    <div class="ptd-plate-right-ctrls">
                        <label class="ptd-offset-wrap">
                            <span class="ptd-ctrl-label">Plate offset</span>
                            <input id="ptdOffsetSlider" type="range" min="-45" max="45" step="1" value="${toolState.ptPlateOffset}" class="ptd-offset-range">
                        </label>
                        <button id="ptdRemixBtn" type="button" class="ptd-remix-btn">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>
                            </svg>
                            <span>Remix</span>
                        </button>
                        <button id="ptdSavePosterBtn" type="button" class="ptd-save-poster-btn">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                            </svg>
                            <span>Save poster</span>
                        </button>
                    </div>
                </div>

                <div class="ptd-overprint-bar">
                    <button type="button" class="ptd-op-seg" id="ptdOpLeft" style="background:${item.hex};color:${heroInk};">${item.displayCode}</button>
                    <button type="button" class="ptd-op-seg" id="ptdOpCenter" style="background:${overprintHex};color:${getTextColorOnHex(overprintHex)};" title="Click to copy overprint color ${overprintHex}">${overprintHex}</button>
                    <button type="button" class="ptd-op-seg" id="ptdOpRight" style="background:${activeSecond.hex};color:${getTextColorOnHex(activeSecond.hex)};" title="Open color page for ${activeSecond.display}">${activeSecond.display} →</button>
                </div>
                <p class="ptd-op-caption">The center shows a simulated overprint. Ink colors are screen approximations.</p>

                <div class="ptd-grid-2">
                    <section class="ptd-section">
                        <h2 class="ptd-sec-heading">Color values</h2>
                        <div class="ptd-values-list">
                            ${valRows.map((r) => `
                                <div class="ptd-val-row">
                                    <span class="ptd-val-key">${r.key}</span>
                                    <div class="ptd-val-right">
                                        <span class="ptd-val-mono">${r.val}</span>
                                        <button type="button" class="ral-val-copy" data-copy-val="${r.copy}" data-copy-lbl="${r.key}" title="Copy ${r.key}">${copyBtnSvg}</button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </section>

                    <section class="ptd-section">
                        <h2 class="ptd-sec-heading">CMYK approximation</h2>
                        <div class="ptd-cmyk-bars">
                            <div class="ptd-ink-col">
                                <div class="ptd-ink-well"><div class="ptd-ink-fill" style="height:${cmykStd.c}%;background:#06B6D4;"></div></div>
                                <strong>${cmykStd.c}%</strong>
                                <span>Cyan</span>
                            </div>
                            <div class="ptd-ink-col">
                                <div class="ptd-ink-well"><div class="ptd-ink-fill" style="height:${cmykStd.m}%;background:#EC4899;"></div></div>
                                <strong>${cmykStd.m}%</strong>
                                <span>Magenta</span>
                            </div>
                            <div class="ptd-ink-col">
                                <div class="ptd-ink-well"><div class="ptd-ink-fill" style="height:${cmykStd.y}%;background:#FACC15;"></div></div>
                                <strong>${cmykStd.y}%</strong>
                                <span>Yellow</span>
                            </div>
                            <div class="ptd-ink-col">
                                <div class="ptd-ink-well"><div class="ptd-ink-fill" style="height:${cmykStd.k}%;background:#71717A;"></div></div>
                                <strong>${cmykStd.k}%</strong>
                                <span>Black</span>
                            </div>
                        </div>

                        <div class="ptd-ink-notes">
                            <div>Total ink coverage <strong>${totalInk}%</strong></div>
                            <div>Screen-to-print shift risk <strong>${shiftRisk}</strong></div>
                        </div>
                        <button id="ptdCheckCmykBtn" type="button" class="ral-inline-link ptd-link-mt">Check CMYK printability →</button>
                    </section>
                </div>

                <div class="ptd-grid-2">
                    <section class="ptd-section">
                        <h2 class="ptd-sec-heading">Closest RAL Classic</h2>
                        <div id="ptdClosestRalCard" class="ptd-ral-card" role="button" tabindex="0">
                            <div class="ptd-ral-sq" style="background:${ralMatch.item.hex};"></div>
                            <div class="ptd-ral-meta">
                                <span class="ptd-ral-sub">CIELAB ΔE ${ralMatch.deltaE.toFixed(1)} · ${ralGroup.short} series</span>
                                <strong class="ptd-ral-name">${ralMatch.item.code} ${ralMatch.item.name}</strong>
                                <span class="ptd-ral-de">${ralMatch.item.de} · ${ralMatch.item.hex}</span>
                            </div>
                            <span class="ptd-ral-arrow">→</span>
                        </div>
                    </section>

                    <section class="ptd-section">
                        <h2 class="ptd-sec-heading">WCAG contrast</h2>
                        <div class="ptd-wcag-list">
                            <div class="ptd-wcag-row">
                                <span class="ptd-aa-sq" style="background:${item.hex};color:#FFFFFF;">Aa</span>
                                <span class="ptd-wcag-label">White text</span>
                                <span class="ptd-wcag-score">${fmtWcag(whiteRatio)}:1 <small>${fmtGrade(whiteRatio)}</small></span>
                            </div>
                            <div class="ptd-wcag-row">
                                <span class="ptd-aa-sq" style="background:${item.hex};color:#09090B;">Aa</span>
                                <span class="ptd-wcag-label">Black text</span>
                                <span class="ptd-wcag-score">${fmtWcag(blackRatio)}:1 <small>${fmtGrade(blackRatio)}</small></span>
                            </div>
                        </div>
                        <div class="ptd-rec-note">Recommended text color <strong>${recText}</strong></div>
                    </section>
                </div>

                <section class="ptd-section ptd-nearby-sec">
                    <h2 class="ptd-sec-heading">Nearby PT matches</h2>
                    <div class="ptd-nearby-grid">
                        ${nearby.map((n) => `
                            <article class="ptd-nearby-card" data-nearby-code="${n.item.code}" tabindex="0">
                                <div class="ptd-nearby-tile" style="background:${n.item.hex};color:${getTextColorOnHex(n.item.hex)};">
                                    <span class="ptd-match-pct">${n.pct}% match</span>
                                </div>
                                <div class="pt-swatch-meta">
                                    <div class="pt-swatch-code" style="font-size:14px;">${n.item.displayCode}</div>
                                    <span class="pt-swatch-hex-btn">${n.item.hex}</span>
                                </div>
                            </article>
                        `).join('')}
                    </div>
                </section>
            </div>
        `;

        const updateOverprintUi = () => {
            const opHex = computeMultiplyHex(item.hex, activeSecond.hex);
            document.getElementById('ptdPlateMount').innerHTML = buildPtDetailPlateSvg(activeSecond.hex, toolState.ptPlateOffset, toolState.ptPlateAngle);
            document.getElementById('ptdSecondDot').style.background = activeSecond.hex;
            const opCenter = document.getElementById('ptdOpCenter');
            opCenter.style.background = opHex;
            opCenter.style.color = getTextColorOnHex(opHex);
            opCenter.textContent = opHex;
            const opRight = document.getElementById('ptdOpRight');
            opRight.style.background = activeSecond.hex;
            opRight.style.color = getTextColorOnHex(activeSecond.hex);
            opRight.textContent = `${activeSecond.display} →`;
        };

        document.getElementById('ptdBcRoot').addEventListener('click', nav.onBackToList);
        document.getElementById('ptdBcSeries').addEventListener('click', nav.onBackToList);
        const copyLinkBtn = document.getElementById('ptdCopyLinkBtn');
        if (copyLinkBtn) {
            copyLinkBtn.addEventListener('click', () => {
                const shareUrl = App.Routes && App.Routes.getUrlForPtColor
                    ? new URL(App.Routes.getUrlForPtColor(item.code, toolState.ptSource), global.location.href).href
                    : global.location.href;
                handlers.onCopy(shareUrl, `Link ${item.displayCode}`);
            });
        }
        document.getElementById('ptdPrevBtn').addEventListener('click', () => nav.onNavigatePt(prevItem.code));
        document.getElementById('ptdNextBtn').addEventListener('click', () => nav.onNavigatePt(nextItem.code));

        document.getElementById('ptdCopyHexBtn').addEventListener('click', () => handlers.onCopy(item.hex, `${item.displayCode} HEX`));
        document.getElementById('ptdExploreBtn').addEventListener('click', () => {
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(bridge, { forceColorPage: true });
                return;
            }
            handlers.onOpenInspector(bridge);
        });

        document.getElementById('ptdSecondInkSelect').addEventListener('change', (e) => {
            const chosen = secondOptions.find((o) => o.code === e.target.value);
            if (chosen) {
                activeSecond = chosen;
                toolState.ptSecondInkCode = chosen.code;
                updateOverprintUi();
            }
        });
        document.getElementById('ptdOffsetSlider').addEventListener('input', (e) => {
            toolState.ptPlateOffset = parseInt(e.target.value, 10) || 0;
            updateOverprintUi();
        });
        document.getElementById('ptdRemixBtn').addEventListener('click', (e) => {
            const nextOpt = secondOptions[Math.floor(Math.random() * secondOptions.length)];
            if (nextOpt) {
                activeSecond = nextOpt;
                toolState.ptSecondInkCode = nextOpt.code;
                document.getElementById('ptdSecondInkSelect').value = nextOpt.code;
            }
            toolState.ptPlateOffset = Math.floor(Math.random() * 50) - 25;
            toolState.ptPlateAngle = Math.floor(Math.random() * 360);
            document.getElementById('ptdOffsetSlider').value = String(toolState.ptPlateOffset);
            updateOverprintUi();
            if (App.Motion) {
                const icon = e.currentTarget.querySelector('svg');
                if (icon) App.Motion.spinOnce(icon);
                const plateMount = document.getElementById('ptdPlateMount');
                plateMount.classList.remove('is-remixing');
                void plateMount.offsetWidth;
                plateMount.classList.add('is-remixing');
            }
        });
        document.getElementById('ptdSavePosterBtn').addEventListener('click', () => {
            downloadPtPosterPng(item, item.displayCode, activeSecond, toolState.ptPlateOffset, toolState.ptPlateAngle);
            if (App.UI && App.UI.showToast) App.UI.showToast(`Downloaded poster PNG for ${item.displayCode}`);
        });

        document.getElementById('ptdOpLeft').addEventListener('click', () => handlers.onCopy(item.hex, item.displayCode));
        document.getElementById('ptdOpCenter').addEventListener('click', () => {
            const opHex = computeMultiplyHex(item.hex, activeSecond.hex);
            handlers.onCopy(opHex, 'Overprint HEX');
        });
        document.getElementById('ptdOpRight').addEventListener('click', () => {
            nav.onNavigatePt(activeSecond.code, 'graphic');
        });

        mount.querySelectorAll('[data-copy-val]').forEach((btn) => {
            btn.addEventListener('click', () => handlers.onCopy(btn.dataset.copyVal, btn.dataset.copyLbl));
        });

        document.getElementById('ptdCheckCmykBtn').addEventListener('click', () => {
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(bridge, { forceColorPage: true });
                return;
            }
            handlers.onOpenInspector(bridge);
        });

        document.getElementById('ptdClosestRalCard').addEventListener('click', () => {
            const ralUrl = App.Routes && App.Routes.getUrlForRalColor
                ? App.Routes.getUrlForRalColor(ralMatch.item.num)
                : `standards.html?tab=ral&num=${encodeURIComponent(ralMatch.item.num)}`;
            global.location.href = ralUrl;
        });

        mount.querySelectorAll('[data-nearby-code]').forEach((card) => {
            card.addEventListener('click', () => nav.onNavigatePt(card.dataset.nearbyCode));
        });
    }

    // =========================================================================
    // 2. TAILWIND CSS COLORS STUDIO (22 FAMILIES × 11 SHADES = 242 COLORS)
    // =========================================================================
    function twBuildWaveSvg() {
        // Exact 110-thread Bézier ribbon matching colors.to Tailwind hero geometry (viewBox 0 0 860 400)
        // Geometry is defined once inside <defs> and reused by GPU-composited rainbow/mono layers for 60/120fps hover transitions
        const lerp = (a, b, t) => a + (b - a) * t;
        const lines = [];
        const N = 110;
        for (let i = 0; i < N; i++) {
            const t = i / (N - 1);
            const y0 = Math.round(lerp(285, 384, t));
            const c1y = Math.round(lerp(541, -4, t));
            const c2y = Math.round(lerp(-460, 640, t));
            const ym = Math.round(lerp(211, 128, t));
            const sy = Math.round(lerp(553, -63, t));
            const ey = Math.round(lerp(-164, 387, t));
            const sw = (i % 6 === 0) ? '2.4' : '1.15';
            const op = (0.68 + 0.30 * Math.sin(t * Math.PI)).toFixed(4);
            lines.push(`<path stroke-width="${sw}" opacity="${op}" d="M-25 ${y0} C142 ${c1y}, 246 ${c2y}, 436 ${ym} S693 ${sy}, 889 ${ey}"/>`);
        }
        return `
            <div class="tws-ribbons" aria-hidden="true">
                <svg viewBox="0 0 860 400" preserveAspectRatio="none" fill="none">
                    <defs>
                        <linearGradient id="twThreadGrad" x1="0" y1="0" x2="860" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#EA580C"/>
                            <stop offset="12%" stop-color="#F59E0B"/>
                            <stop offset="28%" stop-color="#A3E635"/>
                            <stop offset="40%" stop-color="#10B981"/>
                            <stop offset="49%" stop-color="#22D3EE"/>
                            <stop offset="58%" stop-color="#0EA5E9"/>
                            <stop offset="68%" stop-color="#6366F1"/>
                            <stop offset="79%" stop-color="#A855F7"/>
                            <stop offset="88%" stop-color="#E879F9"/>
                            <stop offset="93%" stop-color="#F472B6"/>
                            <stop offset="100%" stop-color="#F43F5E"/>
                        </linearGradient>
                        <linearGradient id="twMonoGrad" x1="0" y1="0" x2="860" y2="0" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stop-color="#0EA5E9"/>
                            <stop offset="25%" stop-color="#0284C7"/>
                            <stop offset="50%" stop-color="#38BDF8"/>
                            <stop offset="75%" stop-color="#0EA5E9"/>
                            <stop offset="100%" stop-color="#38BDF8"/>
                        </linearGradient>
                        <g id="twThreadsDef">${lines.join('')}</g>
                    </defs>
                    <g class="tws-threads-layer tws-layer-rainbow" stroke="url(#twThreadGrad)"><use href="#twThreadsDef"/></g>
                    <g class="tws-threads-layer tws-layer-mono" stroke="url(#twMonoGrad)"><use href="#twThreadsDef"/></g>
                </svg>
            </div>`;
    }

    function twFmtOklch(hex) {
        const rgb = hexToRgb8(hex) || { r: 0, g: 0, b: 0 };
        const o = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        return `oklch(${o.L.toFixed(3)} ${o.C.toFixed(3)} ${(Number.isFinite(o.H) ? o.H : 0).toFixed(1)})`;
    }

    function twCopyValue(sh, mode) {
        if (mode === 'oklch') return twFmtOklch(sh.hex);
        if (mode === 'bg') return `bg-${sh.token}`;
        if (mode === 'text') return `text-${sh.token}`;
        if (mode === 'border') return `border-${sh.token}`;
        return sh.hex;
    }

    function renderTailwindChart(mount, state, handlers) {
        const { TAILWIND_FAMILIES, TAILWIND_SHADES, TAILWIND_FLAT, findNearestTailwind } = App.RalTailwind;
        const getTwUrl = (tok) => {
            const clean = String(tok || 'indigo-500').trim().toLowerCase().replace(/^(bg|text|border)-/, '');
            if (App.Routes && App.Routes.getUrlForTailwindColor) {
                return App.Routes.getUrlForTailwindColor(clean);
            }
            return `standards.html?tab=tailwind&token=${encodeURIComponent(clean)}`;
        };
        const goToTwPage = (tok) => {
            const targetUrl = getTwUrl(tok);
            if (App.Routes && App.Routes.navigate) App.Routes.navigate(targetUrl);
            else global.location.href = targetUrl;
        };
        const isStandaloneTwDetail = Boolean(document.body && document.body.dataset && document.body.dataset.pageTwDetail === '1');

        if (toolState.twDetailToken) {
            renderTailwindDetailPage(mount, toolState.twDetailToken, state, handlers, {
                onBackToList: (familySlug) => {
                    if (isStandaloneTwDetail) {
                        const hash = familySlug ? `#tw-fam-${encodeURIComponent(familySlug)}` : '';
                        global.location.href = `standards.html?tab=tailwind${hash}`;
                    } else {
                        toolState.twDetailToken = null;
                        renderTailwindChart(mount, state, handlers);
                    }
                },
                onNavigateTw: (nextToken) => goToTwPage(nextToken)
            });
            return;
        }

        const TW_ORDER = [
            'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal',
            'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose',
            'slate', 'gray', 'zinc', 'neutral', 'stone'
        ];
        const orderedFamilies = [...TAILWIND_FAMILIES].sort((a, b) => {
            const ia = TW_ORDER.indexOf(a.family);
            const ib = TW_ORDER.indexOf(b.family);
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        });
        if (!['hex', 'oklch', 'bg', 'text', 'border'].includes(toolState.twCopyMode)) {
            toolState.twCopyMode = 'hex';
        }
        let activePanel = null; // null | 'match' | 'scale'
        let matchHex = '#4F46E5';
        let scaleHex = '#0EA5E9';
        let scaleName = 'brand';

        const copyIconSvg = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

        mount.innerHTML = `
            <div class="tws-shell">
                <!-- Hero Banner (wave + Jump to a family strip docked together) -->
                <div class="tws-hero-dock">
                    <header class="tws-hero tws-dark">
                        ${twBuildWaveSvg()}
                        <div class="tws-hero-content">
                            <h1 class="tws-title">Tailwind colors</h1>
                            <p class="tws-subtitle">22 families · 242 shades · HEX &amp; OKLCH</p>
                            <div class="tws-hero-btns">
                                <button type="button" id="twMatchToggleBtn" class="tws-btn-white">
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>
                                    <span>Match a color</span>
                                </button>
                                <button type="button" id="twScaleToggleBtn" class="tws-btn-dark">
                                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/><circle cx="9" cy="8" r="2" fill="#0B0B0F"/><circle cx="15" cy="16" r="2" fill="#0B0B0F"/></svg>
                                    <span>Create a scale</span>
                                </button>
                            </div>
                        </div>
                        <div class="tws-jump-meta">
                            <span id="twJumpLabel">Jump to a family</span>
                            <span>50–950</span>
                        </div>
                    </header>
                    <div id="twJumpStrip" class="tws-jump-strip" role="navigation" aria-label="Jump to Tailwind color family">
                        ${orderedFamilies.map((f) => {
                            const mid = f.shades[5] || f.shades[0];
                            return `<button type="button" class="tws-jump-sq" data-tw-jump="${f.family}" style="--sq-c:${mid.hex};" aria-label="Jump to ${f.label} (${mid.hex})"></button>`;
                        }).join('')}
                    </div>
                </div>

                <!-- Search & Copy as -->
                <div class="tws-toolbar">
                    <div class="tws-search-wrap">
                        <svg class="tws-search-ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                        <input id="twFilterInput" type="search" class="tws-search-inp" placeholder="Family, token or HEX" value="${toolState.twQuery || ''}" aria-label="Search Tailwind colors">
                    </div>

                    <div class="tws-copy-wrap">
                        <label for="twCopySelect" class="tws-copy-lbl">Copy as</label>
                        <div class="tws-select-wrap">
                            <select id="twCopySelect" class="tws-copy-select" aria-label="Copy format">
                                <option value="hex">HEX</option>
                                <option value="oklch">OKLCH</option>
                                <option value="bg">bg-...</option>
                                <option value="text">text-...</option>
                                <option value="border">border-...</option>
                            </select>
                            <svg class="tws-select-caret" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
                        </div>
                    </div>
                </div>

                <!-- Inline Drawer for Match a Color / Create a Scale -->
                <div id="twInlineDrawer" class="tws-drawer hidden"></div>

                <!-- 22 Families List -->
                <div id="twFamiliesMount" class="tws-families-list"></div>

                <!-- Bottom 3-col Guide -->
                <footer class="tws-guide-grid">
                    <div>
                        <h3>Tailwind v3 HEX &amp; v4 OKLCH</h3>
                        <p>These are Tailwind’s v3 HEX colors. Open a family for their OKLCH equivalents and a v4 <code class="tws-code">@theme</code> snippet. The native v4 palette can differ.</p>
                    </div>
                    <div>
                        <h3>Match any brand HEX</h3>
                        <p>Already have a brand hex code from Figma or CSS? Use our perceptual OKLab matcher to find the closest built-in Tailwind utility class.</p>
                        <button type="button" id="twGuideMatchBtn" class="tws-guide-link">Open HEX to Tailwind converter</button>
                    </div>
                    <div>
                        <h3>Need a custom scale?</h3>
                        <p>When built-in shades don’t match your brand, generate a custom 50–950 OKLCH scale and export Tailwind v4 <code class="tws-code">@theme</code> CSS variables in one click.</p>
                        <button type="button" id="twGuideScaleBtn" class="tws-guide-link">Open Tailwind v4 generator</button>
                    </div>
                </footer>
            </div>

            <!-- Family @theme Modal -->
            <div id="twFamilyModal" class="tws-modal hidden" role="dialog" aria-modal="true" aria-labelledby="twFamModalTitle">
                <div class="tws-modal-box">
                    <div class="tws-modal-head">
                        <h3 id="twFamModalTitle">Family</h3>
                        <button type="button" id="twFamModalClose" class="tws-modal-close" aria-label="Close">×</button>
                    </div>
                    <pre id="twFamModalCode" class="tws-modal-code"></pre>
                    <div class="tws-modal-foot">
                        <button type="button" id="twFamModalCopy" class="tws-btn-white">Copy @theme CSS</button>
                    </div>
                </div>
            </div>
        `;

        const drawerEl = document.getElementById('twInlineDrawer');
        const familiesEl = document.getElementById('twFamiliesMount');
        const copySel = document.getElementById('twCopySelect');
        const filterInp = document.getElementById('twFilterInput');
        const famModal = document.getElementById('twFamilyModal');
        const famModalTitle = document.getElementById('twFamModalTitle');
        const famModalCode = document.getElementById('twFamModalCode');

        copySel.value = toolState.twCopyMode;

        const renderDrawer = () => {
            if (!activePanel) {
                drawerEl.classList.add('hidden');
                drawerEl.innerHTML = '';
                return;
            }
            drawerEl.classList.remove('hidden');

            if (activePanel === 'match') {
                const rgb = hexToRgb8(matchHex) || { r: 79, g: 70, b: 229 };
                const matches = findNearestTailwind(rgb.r, rgb.g, rgb.b, 5);
                drawerEl.innerHTML = `
                    <div class="tws-drawer-head">
                        <div>
                            <h3>Match a brand HEX to Tailwind</h3>
                            <p>Perceptual OKLab closest match across all 242 built-in Tailwind shades.</p>
                        </div>
                        <button type="button" id="twDrawerClose" class="tws-modal-close" aria-label="Close">×</button>
                    </div>
                    <div class="tws-match-bar">
                        <button type="button" id="twMatchPickBtn" class="tws-pill-sw" style="background:${matchHex};" aria-label="Pick color"></button>
                        <input id="twMatchHexInp" type="text" maxlength="7" value="${matchHex}" class="tws-drawer-inp" spellcheck="false">
                    </div>
                    <div class="tws-match-grid">
                        ${matches.map((m) => {
                            const it = m.item || m;
                            return `
                            <button type="button" class="tws-match-card" data-tw-open-tok="${it.token}">
                                <span class="tws-match-split">
                                    <i style="background:${matchHex};"></i>
                                    <i style="background:${it.hex};"></i>
                                </span>
                                <strong>${it.token}</strong>
                                <code>${it.hex} · ΔE ${(m.deltaE || 0).toFixed(1)}</code>
                            </button>
                            `;
                        }).join('')}
                    </div>
                `;
                document.getElementById('twDrawerClose').addEventListener('click', () => { activePanel = null; renderDrawer(); });
                document.getElementById('twMatchPickBtn').addEventListener('click', (e) => {
                    openStudioColorPopover(e.currentTarget, matchHex, (hx) => { matchHex = hx.toUpperCase(); renderDrawer(); });
                });
                const inp = document.getElementById('twMatchHexInp');
                inp.addEventListener('change', () => {
                    const r = hexToRgb8(inp.value.trim());
                    if (r) { matchHex = rgb8ToHex(r.r, r.g, r.b); renderDrawer(); }
                });
                drawerEl.querySelectorAll('[data-tw-open-tok]').forEach((b) => {
                    b.addEventListener('click', () => goToTwPage(b.dataset.twOpenTok));
                });
            } else {
                const rgb = hexToRgb8(scaleHex) || { r: 14, g: 165, b: 233 };
                const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
                const H = Number.isFinite(ok.H) ? ok.H : 0;
                const specs = [
                    ['50', 0.975, 0.16], ['100', 0.942, 0.28], ['200', 0.885, 0.45], ['300', 0.815, 0.62],
                    ['400', 0.725, 0.78], ['500', 0.625, 0.94], ['600', 0.535, 1.00], ['700', 0.445, 0.96],
                    ['800', 0.360, 0.86], ['900', 0.285, 0.74], ['950', 0.215, 0.62]
                ];
                const scale = specs.map(([k, L, cF]) => {
                    const s = oklchToSrgb(L, Math.min(0.24, ok.C * cF), H);
                    const hx = rgb8ToHex(Math.round(Math.min(1, Math.max(0, s.r)) * 255), Math.round(Math.min(1, Math.max(0, s.g)) * 255), Math.round(Math.min(1, Math.max(0, s.b)) * 255));
                    return { k, hx, okStr: twFmtOklch(hx) };
                });
                const cleanName = (scaleName || 'brand').toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'brand';
                const themeCss = `@theme {\n${scale.map((s) => `  --color-${cleanName}-${s.k}: ${s.okStr};`).join('\n')}\n}`;
                drawerEl.innerHTML = `
                    <div class="tws-drawer-head">
                        <div>
                            <h3>Custom Tailwind v4 scale generator</h3>
                            <p>Generate a perceptually balanced 50–950 OKLCH scale from any seed color.</p>
                        </div>
                        <button type="button" id="twDrawerClose" class="tws-modal-close" aria-label="Close">×</button>
                    </div>
                    <div class="tws-match-bar">
                        <button type="button" id="twScalePickBtn" class="tws-pill-sw" style="background:${scaleHex};" aria-label="Pick seed color"></button>
                        <input id="twScaleHexInp" type="text" maxlength="7" value="${scaleHex}" class="tws-drawer-inp" spellcheck="false">
                        <input id="twScaleNameInp" type="text" value="${cleanName}" class="tws-drawer-inp" placeholder="Token name">
                        <button type="button" id="twScaleCopyBtn" class="tws-btn-white">Copy @theme CSS</button>
                    </div>
                    <div class="tws-row-grid" style="margin-top:16px;">
                        ${scale.map((s) => `
                            <button type="button" class="tws-tile" data-tw-copy-raw="${s.hx}">
                                <span class="tws-tile-box" style="background:${s.hx};color:${getTextColorOnHex(s.hx)};"><b>${s.k}</b></span>
                                <span class="tws-tile-meta"><code>${s.hx}</code>${copyIconSvg}</span>
                            </button>
                        `).join('')}
                    </div>
                `;
                document.getElementById('twDrawerClose').addEventListener('click', () => { activePanel = null; renderDrawer(); });
                document.getElementById('twScalePickBtn').addEventListener('click', (e) => {
                    openStudioColorPopover(e.currentTarget, scaleHex, (hx) => { scaleHex = hx.toUpperCase(); renderDrawer(); });
                });
                document.getElementById('twScaleHexInp').addEventListener('change', (e) => {
                    const r = hexToRgb8(e.target.value.trim());
                    if (r) { scaleHex = rgb8ToHex(r.r, r.g, r.b); renderDrawer(); }
                });
                document.getElementById('twScaleNameInp').addEventListener('change', (e) => {
                    scaleName = e.target.value.trim() || 'brand';
                    renderDrawer();
                });
                document.getElementById('twScaleCopyBtn').addEventListener('click', () => handlers.onCopy(themeCss, `Tailwind v4 @theme (${cleanName})`));
                drawerEl.querySelectorAll('[data-tw-copy-raw]').forEach((b) => {
                    b.addEventListener('click', () => handlers.onCopy(b.dataset.twCopyRaw, 'HEX'));
                });
            }
        };

        const renderFamilies = () => {
            const q = normalizeText(toolState.twQuery || '');
            const mode = toolState.twCopyMode;
            familiesEl.innerHTML = '';

            orderedFamilies.forEach((fam) => {
                if (q && !fam.family.includes(q) && !fam.shades.some((s) => s.hex.toLowerCase().includes(q) || s.token.includes(q))) {
                    return;
                }
                const sec = document.createElement('section');
                sec.className = 'tws-fam-sec';
                sec.id = `tw-fam-${fam.family}`;
                sec.innerHTML = `
                    <button type="button" class="tws-fam-head" data-tw-openfam="${fam.family}">
                        <span>${fam.label}</span>
                        <span class="tws-fam-chev" aria-hidden="true">›</span>
                    </button>
                    <div class="tws-row-grid">
                        ${fam.shades.map((sh) => {
                            const val = twCopyValue(sh, mode);
                            const disp = mode === 'oklch' ? val.replace(/^oklch\(|\)$/g, '').split(' ').slice(0, 2).join(' ') : val;
                            return `
                                <button type="button" class="tws-tile" data-tw-tok="${sh.token}" title="${sh.token} · ${sh.hex} · ${twFmtOklch(sh.hex)}">
                                    <span class="tws-tile-box" style="background:${sh.hex};color:${getTextColorOnHex(sh.hex)};"><b>${sh.shade}</b></span>
                                    <span class="tws-tile-meta"><code>${disp}</code>${copyIconSvg}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                `;
                sec.querySelector('[data-tw-openfam]').addEventListener('click', () => {
                    famModalTitle.textContent = `${fam.label} — Tailwind v4 @theme`;
                    const lines = fam.shades.map((s) => `  --color-${s.token}: ${twFmtOklch(s.hex)}; /* ${s.hex} */`).join('\n');
                    famModalCode.textContent = `@theme {\n${lines}\n}`;
                    famModal.classList.remove('hidden');
                });
                sec.querySelectorAll('.tws-tile').forEach((btn, idx) => {
                    btn.addEventListener('click', (e) => {
                        const sh = fam.shades[idx];
                        if (e.target.closest('.tws-tile-meta')) {
                            const val = twCopyValue(sh, toolState.twCopyMode);
                            handlers.onCopy(val, sh.token);
                            return;
                        }
                        goToTwPage(sh.token);
                    });
                });
                familiesEl.appendChild(sec);
            });
        };

        // Wire static controls + GPU-composited ribbon hover preview
        const jumpStripEl = document.getElementById('twJumpStrip');
        const jumpLabelEl = document.getElementById('twJumpLabel');
        const heroEl = mount.querySelector('.tws-hero');
        const monoStops = Array.from(mount.querySelectorAll('#twMonoGrad stop'));
        const famById = Object.fromEntries(orderedFamilies.map((f) => [f.family, f]));
        let activeHoverId = null;

        const applyRibbonFamily = (fam) => {
            const nextId = fam ? fam.family : null;
            if (nextId === activeHoverId) return;
            activeHoverId = nextId;

            if (!fam) {
                jumpLabelEl.textContent = 'Jump to a family';
                heroEl.classList.remove('tws-is-mono');
                heroEl.style.removeProperty('--tw-hover-tint');
                return;
            }
            const sh = fam.shades;
            const pick = (idx) => (sh[Math.max(0, Math.min(sh.length - 1, idx))] || sh[0]).hex;
            const mid = pick(5); // 500
            jumpLabelEl.textContent = `${fam.label} · ${mid}`;
            heroEl.style.setProperty('--tw-hover-tint', mid);
            const ramp = [pick(8), pick(6), pick(4), pick(5), pick(4)];
            monoStops.forEach((s, i) => s.setAttribute('stop-color', ramp[i] || mid));
            heroEl.classList.add('tws-is-mono');
        };

        mount.querySelectorAll('[data-tw-jump]').forEach((btn) => {
            const fam = famById[btn.dataset.twJump];
            btn.addEventListener('mouseenter', () => applyRibbonFamily(fam));
            btn.addEventListener('focus', () => applyRibbonFamily(fam));
            btn.addEventListener('click', () => {
                const target = document.getElementById(`tw-fam-${btn.dataset.twJump}`);
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });

        if (jumpStripEl) {
            jumpStripEl.addEventListener('mouseleave', () => applyRibbonFamily(null));
            jumpStripEl.addEventListener('focusout', (e) => {
                if (!jumpStripEl.contains(e.relatedTarget)) applyRibbonFamily(null);
            });
        }

        copySel.addEventListener('change', () => {
            toolState.twCopyMode = copySel.value;
            renderFamilies();
            if (activePanel === 'match') renderDrawer();
        });
        filterInp.addEventListener('input', () => {
            toolState.twQuery = filterInp.value;
            renderFamilies();
        });

        const openDrawerMode = (mode) => {
            activePanel = activePanel === mode ? null : mode;
            renderDrawer();
            if (activePanel) drawerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
        document.getElementById('twMatchToggleBtn').addEventListener('click', () => openDrawerMode('match'));
        document.getElementById('twScaleToggleBtn').addEventListener('click', () => openDrawerMode('scale'));
        document.getElementById('twGuideMatchBtn').addEventListener('click', () => { activePanel = 'match'; renderDrawer(); drawerEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
        document.getElementById('twGuideScaleBtn').addEventListener('click', () => { activePanel = 'scale'; renderDrawer(); drawerEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); });

        document.getElementById('twFamModalClose').addEventListener('click', () => famModal.classList.add('hidden'));
        famModal.addEventListener('click', (e) => { if (e.target === famModal) famModal.classList.add('hidden'); });
        document.getElementById('twFamModalCopy').addEventListener('click', () => handlers.onCopy(famModalCode.textContent, 'Tailwind v4 @theme'));

        renderFamilies();
    }

    // =========================================================================
    // 2B. TRANG CHI TIẾT TỪNG MÃ MÀU TAILWIND CSS (standards.html?tab=tailwind)
    // =========================================================================
    function renderTailwindDetailPage(mount, rawToken, state, handlers, nav) {
        const { TAILWIND_FAMILIES, TAILWIND_FLAT, findNearestRal, findNearestTailwind } = App.RalTailwind;
        const cleanTok = String(rawToken || 'indigo-500').trim().toLowerCase().replace(/^(bg|text|border)-/, '');
        let itemIdx = TAILWIND_FLAT.findIndex((it) => it.token === cleanTok);
        if (itemIdx < 0) itemIdx = TAILWIND_FLAT.findIndex((it) => it.token === 'indigo-500');
        if (itemIdx < 0) itemIdx = 0;

        const item = TAILWIND_FLAT[itemIdx];
        const total = TAILWIND_FLAT.length;
        const prevItem = TAILWIND_FLAT[(itemIdx - 1 + total) % total];
        const nextItem = TAILWIND_FLAT[(itemIdx + 1) % total];
        const famObj = TAILWIND_FAMILIES.find((f) => f.family === item.family) || TAILWIND_FAMILIES[0];
        const shadeByNum = {};
        famObj.shades.forEach((s) => { shadeByNum[String(s.shade)] = s; });

        const displayName = `${famObj.label} ${item.shade}`;
        document.title = `${item.token} (${item.hex}) — Tailwind Colors · LUMI COLORS`;

        const heroInk = getTextColorOnHex(item.hex);
        const isDarkHero = heroInk === '#FFFFFF';
        const lum = getRelativeLuminance(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const hsl = rgb12ToHsl(item.r12, item.g12, item.b12);
        const oklch = srgbToOklch(item.r8 / 255, item.g8 / 255, item.b8 / 255);
        const oklchStr = `oklch(${oklch.L.toFixed(3)} ${oklch.C.toFixed(3)} ${(Number.isFinite(oklch.H) ? oklch.H : 0).toFixed(1)})`;
        const cmyk = rgb8ToCmyk(item.r8, item.g8, item.b8);
        const rgbStr = `rgb(${item.r8}, ${item.g8}, ${item.b8})`;
        const hslStr = `hsl(${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%)`;
        const cmykStr = `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;

        const bridge = makeBridgeFromHex(item.hex, `TW ${item.token}`, state, `Tailwind ${displayName}`);
        const isPinned = App.State.isPinned(bridge.r12, bridge.g12, bridge.b12);

        const ralMatch = findNearestRal(item.r8, item.g8, item.b8);
        const ptGfxMatch = App.GraphicPalette ? App.GraphicPalette.findNearest(item.r12, item.g12, item.b12) : null;
        const ptStdMatch = App.StandardPalette ? App.StandardPalette.findNearest(item.r12, item.g12, item.b12) : null;
        const similarTw = findNearestTailwind(item.r8, item.g8, item.b8, 28)
            .filter((m) => m.item.family !== item.family)
            .slice(0, 6);

        const s50 = shadeByNum['50'] || famObj.shades[0];
        const s100 = shadeByNum['100'] || s50;
        const s200 = shadeByNum['200'] || s100;
        const s500 = shadeByNum['500'] || item;
        const s600 = shadeByNum['600'] || item;
        const s700 = shadeByNum['700'] || item;
        const s900 = shadeByNum['900'] || famObj.shades[famObj.shades.length - 1];
        const s950 = shadeByNum['950'] || s900;

        const contrastTargets = [
            { label: 'Pure White', sub: '#FFFFFF', hex: '#FFFFFF', lum: 1.0 },
            { label: 'Pure Black', sub: '#09090B', hex: '#09090B', lum: getRelativeLuminance(9 / 255, 9 / 255, 11 / 255) },
            { label: `${famObj.label} 50`, sub: s50.hex, hex: s50.hex, lum: getRelativeLuminance(s50.r8 / 255, s50.g8 / 255, s50.b8 / 255) },
            { label: `${famObj.label} 950`, sub: s950.hex, hex: s950.hex, lum: getRelativeLuminance(s950.r8 / 255, s950.g8 / 255, s950.b8 / 255) }
        ].map((t) => {
            const ratio = calcContrastRatio(lum, t.lum);
            const badge = ratio >= 7 ? 'AAA' : (ratio >= 4.5 ? 'AA' : (ratio >= 3 ? 'AA Large' : 'Fail'));
            const badgeCls = ratio >= 7 ? 'is-aaa' : (ratio >= 4.5 ? 'is-aa' : (ratio >= 3 ? 'is-large' : 'is-fail'));
            return { ...t, ratio, badge, badgeCls };
        });

        const copyBtnSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        const valRows = [
            { key: 'HEX', val: item.hex, copy: item.hex },
            { key: 'OKLCH', val: oklchStr, copy: oklchStr },
            { key: 'RGB', val: rgbStr, copy: rgbStr },
            { key: 'HSL', val: hslStr, copy: hslStr },
            { key: 'CMYK', val: cmykStr, copy: cmykStr },
            { key: 'Background', val: `bg-${item.token}`, copy: `bg-${item.token}` },
            { key: 'Text', val: `text-${item.token}`, copy: `text-${item.token}` },
            { key: 'Border', val: `border-${item.token}`, copy: `border-${item.token}` },
            { key: 'CSS Variable', val: `var(--color-${item.token})`, copy: `var(--color-${item.token})` }
        ];

        const snippets = {
            v4: `@theme {\n  --color-${item.token}: ${oklchStr}; /* ${item.hex} */\n\n  /* Full ${famObj.label} scale */\n${famObj.shades.map((s) => `  --color-${s.token}: ${twFmtOklch(s.hex)};`).join('\n')}\n}`,
            v3: `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        ${item.family}: {\n${famObj.shades.map((s) => `          ${s.shade}: '${s.hex}',`).join('\n')}\n        }\n      }\n    }\n  }\n};`,
            css: `:root {\n  --color-${item.token}: ${item.hex};\n  --color-${item.token}-oklch: ${oklchStr};\n}\n\n.btn-${item.family} {\n  background-color: var(--color-${item.token});\n  color: ${heroInk};\n}`,
            classes: `<!-- Background -->\n<div class="bg-${item.token} text-${isDarkHero ? 'white' : 'zinc-950'}">...</div>\n\n<!-- Text & Border -->\n<p class="text-${item.token}">Accent copy</p>\n<div class="border border-${item.token} ring-2 ring-${item.token}/30">...</div>\n\n<!-- Interactive Button -->\n<button class="bg-${s600.token} hover:bg-${s700.token} text-${getTextColorOnHex(s600.hex) === '#FFFFFF' ? 'white' : 'zinc-950'}">Action</button>`
        };

        const activeTab = snippets[toolState.twSnippetTab] ? toolState.twSnippetTab : 'v4';
        const previewLight = toolState.twPreviewMode === 'light';

        mount.innerHTML = `
            <div class="twd-shell">
                <!-- 1. Top Breadcrumb & Prev/Next -->
                <div class="twd-topbar">
                    <nav class="ral-breadcrumb" aria-label="Tailwind color breadcrumb">
                        <button id="twdBcRoot" type="button" class="ral-bc-link">Tailwind colors</button>
                        <span class="ral-bc-sep">›</span>
                        <button id="twdBcFamily" type="button" class="ral-bc-link">${famObj.label}</button>
                        <span class="ral-bc-sep">›</span>
                        <span class="ral-bc-current">${item.shade}</span>
                    </nav>

                    <div class="ral-detail-nav-right">
                        <span class="ral-detail-counter">${itemIdx + 1} / ${total}</span>
                        <div class="ral-detail-arrows">
                            <button id="twdCopyLinkBtn" type="button" class="ral-circle-arrow" title="Copy direct link to ${item.token}" aria-label="Copy Tailwind color link">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                            </button>
                            <button id="twdPrevBtn" type="button" class="ral-circle-arrow" title="Previous: ${prevItem.token}" aria-label="Previous Tailwind color">‹</button>
                            <button id="twdNextBtn" type="button" class="ral-circle-arrow" title="Next: ${nextItem.token}" aria-label="Next Tailwind color">›</button>
                        </div>
                    </div>
                </div>

                <!-- 2. Split Hero: Left Swatch | Right Live UI Preview -->
                <div class="twd-hero">
                    <div class="twd-hero-swatch ${isDarkHero ? 'is-dark-bg' : 'is-light-bg'}" style="background:${item.hex};color:${heroInk};">
                        <div class="twd-hero-head">
                            <span class="twd-hero-eyebrow">TAILWIND CSS · ${famObj.label.toUpperCase()}</span>
                            <h1 class="twd-hero-token">${item.token}</h1>
                            <div class="twd-hero-meta">${displayName} · <span>${item.hex}</span></div>
                            <div class="twd-hero-oklch">${oklchStr}</div>
                        </div>

                        <div class="twd-hero-actions">
                            <button id="twdCopyHexBtn" type="button" class="twd-pill-primary">${copyBtnSvg}<span>Copy ${item.hex}</span></button>
                            <button id="twdInspectorBtn" type="button" class="twd-pill-ghost">Open Inspector</button>
                            <button id="twdPinBtn" type="button" class="twd-pill-ghost ${isPinned ? 'is-pinned' : ''}">${isPinned ? '✓ Pinned' : '+ Pin'}</button>
                        </div>
                    </div>

                    <div id="twdPreviewStage" class="twd-preview-stage ${previewLight ? 'is-light' : 'is-dark'}" style="--twd-c:${item.hex};--twd-ink:${heroInk};--twd-50:${s50.hex};--twd-100:${s100.hex};--twd-200:${s200.hex};--twd-500:${s500.hex};--twd-600:${s600.hex};--twd-700:${s700.hex};--twd-900:${s900.hex};--twd-950:${s950.hex};">
                        <div class="twd-preview-top">
                            <span class="twd-preview-lbl">UI component preview</span>
                            <div class="twd-preview-switch" role="group" aria-label="UI preview mode">
                                <button type="button" class="twd-prev-mode ${!previewLight ? 'active' : ''}" data-twd-pmode="dark">Dark</button>
                                <button type="button" class="twd-prev-mode ${previewLight ? 'active' : ''}" data-twd-pmode="light">Light</button>
                            </div>
                        </div>

                        <div class="twd-mock-card">
                            <div class="twd-mock-head">
                                <span class="twd-mock-badge"><i class="twd-mock-dot"></i>${item.token}</span>
                                <span class="twd-mock-pill">Active</span>
                            </div>
                            <h3>Design system token</h3>
                            <p>Preview how <code>${item.token}</code> looks on buttons, focus rings, badges and progress indicators.</p>
                            <div class="twd-mock-progress"><span style="width:72%;"></span></div>
                            <div class="twd-mock-actions">
                                <button type="button" class="twd-mock-btn-primary">Primary button</button>
                                <button type="button" class="twd-mock-btn-outline">Outline</button>
                            </div>
                            <div class="twd-mock-input-row">
                                <span class="twd-mock-input">Focus ring preview</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 3. Full Family Shade Scale (50–950) -->
                <section class="twd-section">
                    <div class="twd-sec-head">
                        <div>
                            <h2 class="twd-sec-title">${famObj.label} scale (50–950)</h2>
                            <p class="twd-sec-sub">Click any step to open its dedicated detail page.</p>
                        </div>
                        <button id="twdCopyScaleBtn" type="button" class="twd-text-link">${copyBtnSvg}<span>Copy @theme scale</span></button>
                    </div>
                    <div class="twd-scale-strip">
                        ${famObj.shades.map((sh) => {
                            const active = sh.token === item.token;
                            return `
                                <button type="button" class="twd-scale-step ${active ? 'is-active' : ''}" data-twd-jump="${sh.token}" title="${sh.token} · ${sh.hex}">
                                    <span class="twd-scale-box" style="background:${sh.hex};color:${getTextColorOnHex(sh.hex)};">
                                        <b>${sh.shade}</b>
                                        ${active ? '<i class="twd-scale-dot" aria-hidden="true"></i>' : ''}
                                    </span>
                                    <span class="twd-scale-hex">${sh.hex}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </section>

                <!-- 4. Color Values & Utility Snippets -->
                <div class="twd-grid-2">
                    <section class="twd-card">
                        <h2 class="twd-card-title">Color values</h2>
                        <p class="twd-card-sub">Standard digital formats and Tailwind utility tokens.</p>
                        <div class="twd-values-list">
                            ${valRows.map((r) => `
                                <div class="twd-val-row">
                                    <span class="twd-val-key">${r.key}</span>
                                    <div class="twd-val-right">
                                        <code class="twd-val-mono">${r.val}</code>
                                        <button type="button" class="ral-val-copy" data-twd-copy="${r.copy}" data-twd-copy-lbl="${r.key}" title="Copy ${r.key}">${copyBtnSvg}</button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </section>

                    <section class="twd-card twd-snippet-card">
                        <div class="twd-snippet-head">
                            <div>
                                <h2 class="twd-card-title">Code snippets</h2>
                                <p class="twd-card-sub">Ready to paste into your project.</p>
                            </div>
                            <button id="twdCopySnippetBtn" type="button" class="twd-copy-chip">${copyBtnSvg}<span>Copy</span></button>
                        </div>

                        <div class="twd-tabs" role="tablist" aria-label="Tailwind code format">
                            <button type="button" class="twd-tab ${activeTab === 'v4' ? 'active' : ''}" data-twd-tab="v4">v4 @theme</button>
                            <button type="button" class="twd-tab ${activeTab === 'v3' ? 'active' : ''}" data-twd-tab="v3">v3 Config</button>
                            <button type="button" class="twd-tab ${activeTab === 'css' ? 'active' : ''}" data-twd-tab="css">CSS</button>
                            <button type="button" class="twd-tab ${activeTab === 'classes' ? 'active' : ''}" data-twd-tab="classes">Classes</button>
                        </div>
                        <pre id="twdSnippetCode" class="twd-code-block"></pre>
                    </section>
                </div>

                <!-- 5. WCAG Contrast & Cross-System Matches -->
                <div class="twd-grid-2">
                    <section class="twd-card">
                        <h2 class="twd-card-title">WCAG contrast</h2>
                        <p class="twd-card-sub">Contrast ratio of <code>${item.token}</code> against common surfaces.</p>
                        <div class="twd-contrast-list">
                            ${contrastTargets.map((ct) => `
                                <div class="twd-contrast-row">
                                    <span class="twd-contrast-chip" style="background:${ct.hex};color:${item.hex};">Aa</span>
                                    <div class="twd-contrast-meta">
                                        <strong>${ct.label}</strong>
                                        <span>${ct.sub}</span>
                                    </div>
                                    <span class="twd-contrast-ratio">${ct.ratio.toFixed(2)}:1</span>
                                    <span class="twd-wcag-pill ${ct.badgeCls}">${ct.badge}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="twd-inline-links">
                            <button id="twdOpenContrastBtn" type="button" class="ral-inline-link">Open Contrast Checker →</button>
                        </div>
                    </section>

                    <section class="twd-card">
                        <h2 class="twd-card-title">Closest matches</h2>
                        <p class="twd-card-sub">Perceptual matches across paint and print standards.</p>
                        <div class="twd-matches-list">
                            ${ralMatch ? `
                                <button id="twdMatchRalBtn" type="button" class="twd-match-row">
                                    <span class="twd-match-split"><i style="background:${item.hex};"></i><i style="background:${ralMatch.item.hex};"></i></span>
                                    <span class="twd-match-info">
                                        <small>RAL Classic · ΔE ${ralMatch.deltaE.toFixed(1)}</small>
                                        <strong>${ralMatch.item.code} ${ralMatch.item.name}</strong>
                                    </span>
                                    <span class="twd-match-hex">${ralMatch.item.hex} →</span>
                                </button>
                            ` : ''}
                            ${ptGfxMatch ? `
                                <button id="twdMatchPtGfxBtn" type="button" class="twd-match-row">
                                    <span class="twd-match-split"><i style="background:${item.hex};"></i><i style="background:${ptGfxMatch.item.hex};"></i></span>
                                    <span class="twd-match-info">
                                        <small>PT Graphic · Solid Coated</small>
                                        <strong>${ptGfxMatch.item.code}</strong>
                                    </span>
                                    <span class="twd-match-hex">${ptGfxMatch.item.hex} →</span>
                                </button>
                            ` : ''}
                            ${ptStdMatch ? `
                                <button id="twdMatchPtStdBtn" type="button" class="twd-match-row">
                                    <span class="twd-match-split"><i style="background:${item.hex};"></i><i style="background:${ptStdMatch.item.hex};"></i></span>
                                    <span class="twd-match-info">
                                        <small>PT Interior · Fashion &amp; Home</small>
                                        <strong>${ptStdMatch.item.code}</strong>
                                    </span>
                                    <span class="twd-match-hex">${ptStdMatch.item.hex} →</span>
                                </button>
                            ` : ''}
                        </div>
                        <div class="twd-inline-links">
                            <button id="twdCheckCmykBtn" type="button" class="ral-inline-link">Check CMYK printability →</button>
                            <button id="twdCreateGradBtn" type="button" class="ral-inline-link">Create gradient →</button>
                        </div>
                    </section>
                </div>

                <!-- 6. Similar Tailwind Shades from Other Families -->
                <section class="twd-section">
                    <div class="twd-sec-head">
                        <div>
                            <h2 class="twd-sec-title">Similar Tailwind shades</h2>
                            <p class="twd-sec-sub">Closest shades from other Tailwind families (OKLab perceptual distance).</p>
                        </div>
                    </div>
                    <div class="twd-similar-grid">
                        ${similarTw.map((m) => `
                            <button type="button" class="twd-sim-card" data-twd-jump="${m.item.token}">
                                <span class="twd-sim-box" style="background:${m.item.hex};color:${getTextColorOnHex(m.item.hex)};">
                                    <strong>${m.item.shade}</strong>
                                    <small>ΔE ${(m.deltaE || 0).toFixed(1)}</small>
                                </span>
                                <span class="twd-sim-meta">
                                    <b>${m.item.token}</b>
                                    <code>${m.item.hex}</code>
                                </span>
                            </button>
                        `).join('')}
                    </div>
                </section>
            </div>
        `;

        const codeEl = document.getElementById('twdSnippetCode');
        codeEl.textContent = snippets[activeTab];

        document.getElementById('twdBcRoot').addEventListener('click', () => nav.onBackToList(''));
        document.getElementById('twdBcFamily').addEventListener('click', () => nav.onBackToList(item.family));
        document.getElementById('twdPrevBtn').addEventListener('click', () => nav.onNavigateTw(prevItem.token));
        document.getElementById('twdNextBtn').addEventListener('click', () => nav.onNavigateTw(nextItem.token));
        document.getElementById('twdCopyLinkBtn').addEventListener('click', () => {
            const shareUrl = (App.Routes && App.Routes.getUrlForTailwindColor)
                ? `${global.location.origin}/${App.Routes.getUrlForTailwindColor(item.token)}`
                : global.location.href;
            handlers.onCopy(shareUrl, `Link ${item.token}`);
        });

        document.getElementById('twdCopyHexBtn').addEventListener('click', () => handlers.onCopy(item.hex, `${item.token} HEX`));
        document.getElementById('twdInspectorBtn').addEventListener('click', () => handlers.onOpenInspector(bridge));
        const pinBtn = document.getElementById('twdPinBtn');
        pinBtn.addEventListener('click', () => {
            handlers.onTogglePin(bridge);
            const nowPinned = App.State.isPinned(bridge.r12, bridge.g12, bridge.b12);
            pinBtn.classList.toggle('is-pinned', nowPinned);
            pinBtn.textContent = nowPinned ? '✓ Pinned' : '+ Pin';
        });

        const previewStage = document.getElementById('twdPreviewStage');
        mount.querySelectorAll('[data-twd-pmode]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.twPreviewMode = b.dataset.twdPmode;
                const isL = toolState.twPreviewMode === 'light';
                previewStage.classList.toggle('is-light', isL);
                previewStage.classList.toggle('is-dark', !isL);
                mount.querySelectorAll('[data-twd-pmode]').forEach((x) => x.classList.toggle('active', x === b));
            });
        });

        mount.querySelectorAll('[data-twd-jump]').forEach((b) => {
            b.addEventListener('click', () => nav.onNavigateTw(b.dataset.twdJump));
        });
        document.getElementById('twdCopyScaleBtn').addEventListener('click', () => handlers.onCopy(snippets.v4, `${famObj.label} @theme`));

        mount.querySelectorAll('[data-twd-copy]').forEach((b) => {
            b.addEventListener('click', () => handlers.onCopy(b.dataset.twdCopy, `${item.token} ${b.dataset.twdCopyLbl}`));
        });
        mount.querySelectorAll('[data-twd-tab]').forEach((t) => {
            t.addEventListener('click', () => {
                toolState.twSnippetTab = t.dataset.twdTab;
                codeEl.textContent = snippets[toolState.twSnippetTab];
                mount.querySelectorAll('[data-twd-tab]').forEach((x) => x.classList.toggle('active', x === t));
            });
        });
        document.getElementById('twdCopySnippetBtn').addEventListener('click', () => {
            handlers.onCopy(codeEl.textContent, `${item.token} ${toolState.twSnippetTab.toUpperCase()}`);
        });

        document.getElementById('twdOpenContrastBtn').addEventListener('click', () => {
            const bestBg = contrastTargets[0].ratio >= contrastTargets[1].ratio ? '#FFFFFF' : '#09090B';
            global.location.href = `tools.html?tool=contrast&fg=${encodeURIComponent(item.hex)}&bg=${encodeURIComponent(bestBg)}`;
        });
        const matchRalBtn = document.getElementById('twdMatchRalBtn');
        if (matchRalBtn && ralMatch) {
            matchRalBtn.addEventListener('click', () => {
                const url = App.Routes && App.Routes.getUrlForRalColor
                    ? App.Routes.getUrlForRalColor(ralMatch.item.num)
                    : `standards.html?tab=ral&num=${encodeURIComponent(ralMatch.item.num)}`;
                global.location.href = url;
            });
        }
        const matchPtGfxBtn = document.getElementById('twdMatchPtGfxBtn');
        if (matchPtGfxBtn && ptGfxMatch) {
            matchPtGfxBtn.addEventListener('click', () => {
                const url = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(ptGfxMatch.item.code, 'graphic')
                    : `pt-colors.html?code=${encodeURIComponent(ptGfxMatch.item.code)}&source=graphic`;
                global.location.href = url;
            });
        }
        const matchPtStdBtn = document.getElementById('twdMatchPtStdBtn');
        if (matchPtStdBtn && ptStdMatch) {
            matchPtStdBtn.addEventListener('click', () => {
                const url = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(ptStdMatch.item.code, 'standard')
                    : `pt-colors.html?code=${encodeURIComponent(ptStdMatch.item.code)}&source=standard`;
                global.location.href = url;
            });
        }
        document.getElementById('twdCheckCmykBtn').addEventListener('click', () => {
            global.location.href = `converter.html?type=hex-to-cmyk&hex=${encodeURIComponent(item.hex)}`;
        });
        document.getElementById('twdCreateGradBtn').addEventListener('click', () => {
            const partner = s700.token === item.token ? s400Fallback() : s700;
            function s400Fallback() { return shadeByNum['400'] || s500; }
            global.location.href = `tools.html?tool=gradient&c1=${encodeURIComponent(item.hex)}&c2=${encodeURIComponent(partner.hex)}`;
        });
    }

    // =========================================================================
    // 3. PALETTE LIBRARY
    // =========================================================================
    function renderPaletteLibrary(mount, state, handlers) {
        const data = App.PalettesData;
        if (!data || !Array.isArray(data.categories)) {
            const { CURATED_PALETTES } = App.RalTailwind;
            mount.innerHTML = `<div id="palLibGrid" class="pal-lib-grid"></div>`;
            const grid = document.getElementById('palLibGrid');
            CURATED_PALETTES.forEach((pal) => {
                const card = document.createElement('div');
                card.className = 'pal-lib-card';
                card.innerHTML = `<div class="pal-lib-swatches">${pal.colors.map((h) => `<button type="button" class="pal-lib-stripe" style="background:${h};color:${getTextColorOnHex(h)};" data-hex="${h}"><span>${h}</span></button>`).join('')}</div><div class="pal-lib-footer"><div><strong>${pal.name}</strong><span class="pal-lib-tag">${pal.tag}</span></div></div>`;
                card.querySelectorAll('.pal-lib-stripe').forEach((st) => st.addEventListener('click', () => {
                    if (App.Routes && App.Routes.openColorDetail) {
                        App.Routes.openColorDetail(st.dataset.hex, { bits: 8 });
                        return;
                    }
                    global.location.href = `color.html?hex=${encodeURIComponent(String(st.dataset.hex || '').replace(/^#/, '').toUpperCase())}&bits=8`;
                }));
                grid.appendChild(card);
            });
            return;
        }

        const { categories, collections, editorial } = data;
        const featuredCats = categories.filter((c) => c.featured);
        const totalExplore = categories.reduce((sum, c) => sum + c.palettes.length, 0);
        const totalThematic = collections.reduce((sum, c) => sum + c.palettes.length, 0);

        const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        const urlParams = new URLSearchParams(global.location.search || '');
        const initialView = (() => {
            if (urlParams.get('collection')) return { type: 'collection', id: urlParams.get('collection') };
            if (urlParams.get('system')) return { type: 'editorial', id: urlParams.get('system') };
            if (urlParams.get('cat')) return { type: 'explore', cat: urlParams.get('cat') };
            if (urlParams.get('view') === 'explore') return { type: 'explore', cat: 'all' };
            return { type: 'overview' };
        })();

        let currentView = initialView;
        let exploreQuery = '';

        const setUrlState = (view) => {
            try {
                const url = new URL(global.location.href);
                url.searchParams.delete('view');
                url.searchParams.delete('cat');
                url.searchParams.delete('collection');
                url.searchParams.delete('system');
                if (view.type === 'collection') url.searchParams.set('collection', view.id);
                else if (view.type === 'editorial') url.searchParams.set('system', view.id);
                else if (view.type === 'explore') {
                    url.searchParams.set('view', 'explore');
                    if (view.cat && view.cat !== 'all') url.searchParams.set('cat', view.cat);
                }
                global.history.replaceState(null, '', url.toString());
            } catch (_) {}
        };

        const openInGenerator = (colors) => {
            const hexList = colors.slice(0, 5).map((h) => h.replace(/^#/, '')).join('-');
            handlers.onOpenTool('palette-gen', { colors: hexList });
        };

        const pinPalette = (name, colors) => {
            let added = 0;
            colors.forEach((hex, idx) => {
                const c = makeBridgeFromHex(hex, `${name.slice(0, 8).toUpperCase()}-${idx + 1}`, state);
                if (!App.State.isPinned(c.r12, c.g12, c.b12)) {
                    handlers.onTogglePin(c);
                    added += 1;
                }
            });
            if (added === 0 && handlers.onToast) handlers.onToast(`Palette ${name} is already pinned`);
        };

        const buildSwatchBar = (colors, cls = 'palx-card-strip') =>
            `<div class="${cls}" aria-hidden="true">${colors.map((hx) => `<span style="background:${hx};"></span>`).join('')}</div>`;

        const colorDetailHref = (hx) => `color.html?hex=${encodeURIComponent(String(hx || '').replace(/^#/, '').toUpperCase())}`;

        const buildInteractivePaletteCard = (pal, metaBadge) => {
            const stripes = pal.colors.map((hx) => `
                <a class="palx-detail-stripe" style="background:${hx};color:${getTextColorOnHex(hx)};" href="${colorDetailHref(hx)}" title="Inspect ${hx}">
                    <span>${hx}</span>
                </a>
            `).join('');
            return `
                <article class="palx-detail-card">
                    <div class="palx-detail-stripes">${stripes}</div>
                    <div class="palx-detail-body">
                        <div class="palx-detail-head">
                            <strong class="palx-detail-name">${esc(pal.name)}</strong>
                            ${metaBadge ? `<span class="palx-detail-badge">${esc(metaBadge)}</span>` : ''}
                        </div>
                        ${pal.desc ? `<p class="palx-detail-desc">${esc(pal.desc)}</p>` : ''}
                        <div class="palx-detail-actions">
                            <button type="button" class="palx-action-btn" data-act-css="${esc(pal.name)}" data-act-colors="${pal.colors.join(',')}">CSS</button>
                            <button type="button" class="palx-action-btn" data-act-gen="${pal.colors.join(',')}">Generator →</button>
                            <button type="button" class="palx-action-btn is-primary" data-act-pin="${esc(pal.name)}" data-act-colors="${pal.colors.join(',')}">+ Pin palette</button>
                        </div>
                    </div>
                </article>
            `;
        };

        const bindDetailActions = (root) => {
            root.querySelectorAll('[data-copy-hex]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const hx = btn.dataset.copyHex;
                    handlers.onCopy(hx, 'HEX');
                    const span = btn.querySelector('span');
                    if (span) {
                        const prev = span.textContent;
                        span.textContent = 'Copied!';
                        clearTimeout(btn._t);
                        btn._t = setTimeout(() => { span.textContent = prev; }, 900);
                    }
                });
            });
            root.querySelectorAll('[data-act-css]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const name = btn.dataset.actCss;
                    const cols = btn.dataset.actColors.split(',');
                    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'color';
                    const css = `:root {\n${cols.map((h, i) => `  --${slug}-${i + 1}: ${h};`).join('\n')}\n}`;
                    handlers.onCopy(css, `CSS ${name}`);
                });
            });
            root.querySelectorAll('[data-act-pin]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    pinPalette(btn.dataset.actPin, btn.dataset.actColors.split(','));
                });
            });
            root.querySelectorAll('[data-act-gen]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    openInGenerator(btn.dataset.actGen.split(','));
                });
            });
        };

        const navigate = (view, scrollTop = true) => {
            currentView = view;
            setUrlState(view);
            render();
            if (scrollTop) global.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const renderOverview = () => {
            mount.innerHTML = `
                <div class="palx-wrap">
                    <nav class="palx-crumb" aria-label="Breadcrumb">
                        <a href="index.html">Home</a>
                        <span aria-hidden="true">/</span>
                        <span>Palettes</span>
                    </nav>

                    <header class="palx-hero">
                        <h1 class="palx-title">Color palettes organized for real work</h1>
                        <p class="palx-subtitle">Browse finite, curated collections by visual character, then open an editorial palette or customize the colors in the generator.</p>
                        <div class="palx-hero-pills">
                            <button type="button" class="palx-pill" data-go-explore="all">Explore palettes (${totalExplore})</button>
                            <button type="button" class="palx-pill" data-go-gen="1">Palette generator</button>
                            <a href="color.html?hex=BAD999" class="palx-pill palx-pill-hex">
                                <span class="palx-pill-dot" style="background:#BAD999;"></span>
                                <span>#BAD999</span>
                            </a>
                        </div>
                    </header>

                    <!-- 7 Category Cards (matches colors.to/palettes) -->
                    <section class="palx-section" aria-label="Palette categories">
                        <div class="palx-grid">
                            ${featuredCats.map((cat) => `
                                <button type="button" class="palx-card" data-open-cat="${esc(cat.id)}">
                                    ${buildSwatchBar(cat.palettes[0].colors)}
                                    <div class="palx-card-body">
                                        <div class="palx-card-head">
                                            <strong class="palx-card-title">${esc(cat.name)}</strong>
                                            <span class="palx-card-count">${cat.palettes.length}</span>
                                        </div>
                                        <p class="palx-card-desc">${esc(cat.desc)}</p>
                                    </div>
                                </button>
                            `).join('')}
                        </div>
                    </section>

                    <!-- Seasonal & Thematic Palettes (23 collections, 104 palettes) -->
                    <section class="palx-section" aria-labelledby="palxThematicHeading">
                        <div class="palx-sec-head">
                            <div>
                                <h2 id="palxThematicHeading" class="palx-sec-title">Seasonal &amp; Thematic Palettes</h2>
                                <p class="palx-sec-sub">Ready-to-use holiday, seasonal, and aesthetic color combinations with copyable HEX codes and CSS variables.</p>
                            </div>
                            <span class="palx-sec-meta">${collections.length} themed collections · ${totalThematic} sets</span>
                        </div>
                        <div class="palx-grid">
                            ${collections.map((col) => {
                                const first = col.palettes[0];
                                const stripColors = first ? first.colors.slice(0, 5) : [];
                                const desc = first ? first.desc : col.desc;
                                return `
                                    <button type="button" class="palx-card" data-open-col="${esc(col.id)}">
                                        ${buildSwatchBar(stripColors)}
                                        <div class="palx-card-body">
                                            <div class="palx-card-head">
                                                <strong class="palx-card-title">${esc(col.title)}</strong>
                                                <span class="palx-card-count">${col.palettes.length} sets</span>
                                            </div>
                                            <p class="palx-card-desc is-clamp">${esc(col.desc || desc)}</p>
                                        </div>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </section>

                    <!-- Editorial Palette Systems (12 systems with UI roles & WCAG) -->
                    <section class="palx-section" aria-labelledby="palxEditorialHeading">
                        <div class="palx-sec-head">
                            <div>
                                <h2 id="palxEditorialHeading" class="palx-sec-title">Editorial palette systems</h2>
                                <p class="palx-sec-sub">Palettes with explicit color roles, usage guidance, and export paths.</p>
                            </div>
                            <button type="button" class="palx-sec-link" data-go-gen="1">Open generator →</button>
                        </div>
                        <div class="palx-grid">
                            ${editorial.map((ed) => `
                                <button type="button" class="palx-card" data-open-ed="${esc(ed.id)}">
                                    ${buildSwatchBar(ed.colors)}
                                    <div class="palx-card-body">
                                        <div class="palx-card-head">
                                            <strong class="palx-card-title">${esc(ed.name)}</strong>
                                            <span class="palx-card-tag">${esc(ed.categoryLabel)}</span>
                                        </div>
                                        <p class="palx-card-desc">${esc(ed.desc)}</p>
                                    </div>
                                </button>
                            `).join('')}
                        </div>
                    </section>
                </div>
            `;

            mount.querySelectorAll('[data-open-cat]').forEach((b) => {
                b.addEventListener('click', () => navigate({ type: 'explore', cat: b.dataset.openCat }));
            });
            mount.querySelectorAll('[data-go-explore]').forEach((b) => {
                b.addEventListener('click', () => navigate({ type: 'explore', cat: b.dataset.goExplore }));
            });
            mount.querySelectorAll('[data-open-col]').forEach((b) => {
                b.addEventListener('click', () => navigate({ type: 'collection', id: b.dataset.openCol }));
            });
            mount.querySelectorAll('[data-open-ed]').forEach((b) => {
                b.addEventListener('click', () => navigate({ type: 'editorial', id: b.dataset.openEd }));
            });
            mount.querySelectorAll('[data-go-gen]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenTool('palette-gen'));
            });
        };

        const renderExplore = (activeCat) => {
            const catObj = categories.find((c) => c.id === activeCat);
            const allEntries = categories.flatMap((c) =>
                c.palettes.map((p) => ({ ...p, catId: c.id, catLabel: c.label }))
            );
            const q = exploreQuery.trim().toLowerCase();
            const filtered = allEntries.filter((p) => {
                if (activeCat !== 'all' && p.catId !== activeCat) return false;
                if (!q) return true;
                return p.name.toLowerCase().includes(q)
                    || p.catLabel.toLowerCase().includes(q)
                    || p.colors.some((hx) => hx.toLowerCase().includes(q));
            });

            mount.innerHTML = `
                <div class="palx-wrap">
                    <nav class="palx-crumb" aria-label="Breadcrumb">
                        <a href="index.html">Home</a>
                        <span aria-hidden="true">/</span>
                        <button type="button" class="palx-crumb-btn" data-go-overview="1">Palettes</button>
                        <span aria-hidden="true">/</span>
                        <span>${catObj ? esc(catObj.label) : 'Explore'}</span>
                    </nav>

                    <div class="palx-sub-head">
                        <div>
                            <button type="button" class="palx-back-btn" data-go-overview="1">← Back to Palettes</button>
                            <h1 class="palx-title">${catObj ? esc(catObj.name) : 'Explore palettes'}</h1>
                            <p class="palx-subtitle">${catObj ? esc(catObj.desc) : `All ${totalExplore} curated palettes from colors.to/explore across ${categories.length} visual categories.`}</p>
                        </div>
                        <input id="palxExploreSearch" type="search" class="palx-search" placeholder="Search name or #HEX..." value="${esc(exploreQuery)}" aria-label="Search palettes">
                    </div>

                    <div class="palx-filter-row" role="tablist" aria-label="Filter by category">
                        <button type="button" class="palx-filter-pill ${activeCat === 'all' ? 'is-active' : ''}" data-filter-cat="all">All (${totalExplore})</button>
                        ${categories.map((c) => `
                            <button type="button" class="palx-filter-pill ${activeCat === c.id ? 'is-active' : ''}" data-filter-cat="${esc(c.id)}">${esc(c.label)} (${c.palettes.length})</button>
                        `).join('')}
                    </div>

                    <div id="palxExploreGrid" class="palx-detail-grid">
                        ${filtered.length
                            ? filtered.map((p) => buildInteractivePaletteCard(p, p.editorial ? `${p.catLabel} · ★ System` : p.catLabel)).join('')
                            : `<div class="palx-empty">No matching palettes found.</div>`}
                    </div>
                </div>
            `;

            mount.querySelectorAll('[data-go-overview]').forEach((b) => b.addEventListener('click', () => navigate({ type: 'overview' })));
            mount.querySelectorAll('[data-filter-cat]').forEach((b) => {
                b.addEventListener('click', () => navigate({ type: 'explore', cat: b.dataset.filterCat }, false));
            });
            const sInp = document.getElementById('palxExploreSearch');
            if (sInp) {
                sInp.addEventListener('input', () => {
                    exploreQuery = sInp.value;
                    renderExplore(activeCat);
                    const next = document.getElementById('palxExploreSearch');
                    if (next) {
                        next.focus();
                        next.setSelectionRange(exploreQuery.length, exploreQuery.length);
                    }
                });
            }
            bindDetailActions(mount);
        };

        const renderCollection = (colId) => {
            const col = collections.find((c) => c.id === colId) || collections[0];
            if (!col) return navigate({ type: 'overview' });

            mount.innerHTML = `
                <div class="palx-wrap">
                    <nav class="palx-crumb" aria-label="Breadcrumb">
                        <a href="index.html">Home</a>
                        <span aria-hidden="true">/</span>
                        <button type="button" class="palx-crumb-btn" data-go-overview="1">Palettes</button>
                        <span aria-hidden="true">/</span>
                        <span>${esc(col.title)}</span>
                    </nav>

                    <div class="palx-sub-head">
                        <div>
                            <button type="button" class="palx-back-btn" data-go-overview="1">← Back to Palettes</button>
                            <h1 class="palx-title">${esc(col.title)}</h1>
                            <p class="palx-subtitle">${esc(col.titleVi)} · ${esc(col.desc)} (${col.palettes.length} curated sets)</p>
                        </div>
                    </div>

                    <div class="palx-detail-grid is-cols-2">
                        ${col.palettes.map((p) => buildInteractivePaletteCard(p, p.code)).join('')}
                    </div>
                </div>
            `;

            mount.querySelectorAll('[data-go-overview]').forEach((b) => b.addEventListener('click', () => navigate({ type: 'overview' })));
            bindDetailActions(mount);
        };

        const renderEditorial = (edId) => {
            const ed = editorial.find((e) => e.id === edId) || editorial[0];
            if (!ed) return navigate({ type: 'overview' });
            const r = ed.roles || {};
            const roleItems = [
                { key: 'primary', label: 'Primary', hex: r.primary || ed.colors[0] },
                { key: 'accent',  label: 'Accent',  hex: r.accent  || ed.colors[1] },
                { key: 'surface', label: 'Surface', hex: r.surface || ed.colors[2] },
                { key: 'text',    label: 'Text',    hex: r.text    || ed.colors[3] }
            ];
            const cssVars = `:root {\n  --color-primary: ${roleItems[0].hex};\n  --color-accent: ${roleItems[1].hex};\n  --color-surface: ${roleItems[2].hex};\n  --color-text: ${roleItems[3].hex};\n}`;

            mount.innerHTML = `
                <div class="palx-wrap">
                    <nav class="palx-crumb" aria-label="Breadcrumb">
                        <a href="index.html">Home</a>
                        <span aria-hidden="true">/</span>
                        <button type="button" class="palx-crumb-btn" data-go-overview="1">Palettes</button>
                        <span aria-hidden="true">/</span>
                        <span>${esc(ed.name)}</span>
                    </nav>

                    <div class="palx-sub-head">
                        <div>
                            <button type="button" class="palx-back-btn" data-go-overview="1">← Back to Palettes</button>
                            <div class="palx-ed-kicker">
                                <span class="palx-card-tag">${esc(ed.categoryLabel)}</span>
                                <span class="palx-wcag-badge">Text / Surface ${esc(ed.contrast)} · ${esc(ed.grade)}</span>
                            </div>
                            <h1 class="palx-title">${esc(ed.name)}</h1>
                            <p class="palx-subtitle">${esc(ed.desc)}</p>
                        </div>
                        <div class="palx-ed-top-actions">
                            <button type="button" class="palx-action-btn" id="palxEdCopyCss">Copy CSS vars</button>
                            <button type="button" class="palx-action-btn" id="palxEdGen">Open generator →</button>
                            <button type="button" class="palx-action-btn is-primary" id="palxEdPin">+ Pin theme</button>
                        </div>
                    </div>

                    <div class="palx-ed-layout">
                        <div class="palx-ed-left">
                            <h2 class="palx-mini-title">Tonal palette strip</h2>
                            <div class="palx-detail-stripes is-tall">
                                ${ed.colors.map((hx) => `
                                    <a class="palx-detail-stripe" style="background:${hx};color:${getTextColorOnHex(hx)};" href="${colorDetailHref(hx)}" title="Inspect ${hx}">
                                        <span>${hx}</span>
                                    </a>
                                `).join('')}
                            </div>

                            <h2 class="palx-mini-title" style="margin-top:26px;">Semantic UI roles</h2>
                            <div class="palx-roles-grid">
                                ${roleItems.map((it) => `
                                    <a class="palx-role-card" href="${colorDetailHref(it.hex)}" title="Inspect ${it.hex}">
                                        <span class="palx-role-swatch" style="background:${it.hex};"></span>
                                        <span class="palx-role-meta">
                                            <strong>${it.label}</strong>
                                            <span>${it.hex}</span>
                                        </span>
                                    </a>
                                `).join('')}
                            </div>
                        </div>

                        <div class="palx-ed-preview" style="background:${roleItems[2].hex};color:${roleItems[3].hex};border-color:${roleItems[0].hex}33;">
                            <span class="palx-prev-badge" style="background:${roleItems[1].hex};color:${getTextColorOnHex(roleItems[1].hex)};">${esc(ed.categoryLabel)} SYSTEM</span>
                            <h3 class="palx-prev-title" style="color:${roleItems[3].hex};">${esc(ed.name)}</h3>
                            <p class="palx-prev-desc" style="color:${roleItems[3].hex};opacity:0.8;">${esc(ed.desc)}</p>
                            <div class="palx-prev-btns">
                                <span class="palx-prev-btn" style="background:${roleItems[0].hex};color:${getTextColorOnHex(roleItems[0].hex)};">Primary action</span>
                                <span class="palx-prev-btn is-outline" style="border-color:${roleItems[3].hex}55;color:${roleItems[3].hex};">Secondary</span>
                            </div>
                        </div>
                    </div>

                    <pre class="palx-css-pre"><code>${esc(cssVars)}</code></pre>
                </div>
            `;

            mount.querySelectorAll('[data-go-overview]').forEach((b) => b.addEventListener('click', () => navigate({ type: 'overview' })));
            document.getElementById('palxEdCopyCss').addEventListener('click', () => handlers.onCopy(cssVars, `CSS ${ed.name}`));
            document.getElementById('palxEdGen').addEventListener('click', () => openInGenerator(ed.colors));
            document.getElementById('palxEdPin').addEventListener('click', () => pinPalette(ed.name, roleItems.map((i) => i.hex)));
            bindDetailActions(mount);
        };

        const render = () => {
            if (currentView.type === 'explore') renderExplore(currentView.cat || 'all');
            else if (currentView.type === 'collection') renderCollection(currentView.id);
            else if (currentView.type === 'editorial') renderEditorial(currentView.id);
            else renderOverview();
        };

        render();
    }

    // =========================================================================
    // 4. INTERACTIVE 2D COLOR PICKER STUDIO (COLORS.TO FAITHFUL DESIGN)
    // =========================================================================
    const PK_ICON_COPY = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="11" height="11" rx="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>`;

    const PK_ICON_CHECK = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12"/>
        </svg>`;

    const PK_ICON_PIN = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>
        </svg>`;

    const PK_ICON_RECENT = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M12 7v5l3 2"/>
        </svg>`;

    const PK_ICON_EYEDROPPER = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m2 22 1-1h3l9-9"/>
            <path d="M3 21v-3l9-9"/>
            <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>
        </svg>`;

    const PK_ICON_SHUFFLE = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M16 3h5v5"/>
            <path d="M4 20 21 3"/>
            <path d="M21 16v5h-5"/>
            <path d="M15 15 21 21"/>
            <path d="M4 4l5 5"/>
        </svg>`;

    function parseAnyCssColorToRgb8(raw) {
        const str = String(raw || '').trim();
        if (!str) return null;

        const directHex = hexToRgb8(str);
        if (directHex) return directHex;

        // cmyk(c% m% y% k%) hoặc cmyk(c%, m%, y%, k%)
        const cmykMatch = str.match(/^cmyk\s*\(\s*([\d.]+)%?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?\s*\)$/i);
        if (cmykMatch) {
            return cmykToRgb8(
                parseFloat(cmykMatch[1]),
                parseFloat(cmykMatch[2]),
                parseFloat(cmykMatch[3]),
                parseFloat(cmykMatch[4])
            );
        }

        // oklch(L% C H) hoặc oklch(L C H)
        const oklchMatch = str.match(/^oklch\s*\(\s*([\d.]+)(%)?[\s,]+([\d.]+)[\s,]+([\d.]+)(?:deg)?\s*\)$/i);
        if (oklchMatch) {
            let L = parseFloat(oklchMatch[1]);
            if (oklchMatch[2] === '%' || L > 1) L /= 100;
            const C = parseFloat(oklchMatch[3]);
            const H = parseFloat(oklchMatch[4]);
            const srgb = oklchToSrgb(Math.min(1, Math.max(0, L)), Math.max(0, C), H);
            return {
                r: Math.round(srgb.r * 255),
                g: Math.round(srgb.g * 255),
                b: Math.round(srgb.b * 255)
            };
        }

        // hwb(H W% B%)
        const hwbMatch = str.match(/^hwb\s*\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/i);
        if (hwbMatch) {
            const h = parseFloat(hwbMatch[1]);
            const w = Math.min(1, Math.max(0, parseFloat(hwbMatch[2]) / 100));
            const b = Math.min(1, Math.max(0, parseFloat(hwbMatch[3]) / 100));
            if (w + b >= 1) {
                const g = Math.round((w / (w + b)) * 255);
                return { r: g, g, b: g };
            }
            const pure = hsvToRgb8(h, 1, 1);
            const factor = 1 - w - b;
            return {
                r: Math.round(((pure.r / 255) * factor + w) * 255),
                g: Math.round(((pure.g / 255) * factor + w) * 255),
                b: Math.round(((pure.b / 255) * factor + w) * 255)
            };
        }

        // Mọi chuỗi màu CSS hợp lệ (rgb, hsl, tên màu chuẩn CSS...)
        if (global.CSS && global.CSS.supports && global.CSS.supports('color', str)) {
            const cvs = document.createElement('canvas');
            cvs.width = 1;
            cvs.height = 1;
            const cctx = cvs.getContext('2d', { willReadFrequently: true });
            cctx.fillStyle = str;
            cctx.fillRect(0, 0, 1, 1);
            const d = cctx.getImageData(0, 0, 1, 1).data;
            return { r: d[0], g: d[1], b: d[2] };
        }

        return null;
    }

    function rgb8ToHwb(r, g, b, fallbackHue) {
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const d = max - min;
        let h = fallbackHue || 0;
        if (d !== 0) {
            if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            else if (max === gn) h = ((bn - rn) / d + 2) * 60;
            else h = ((rn - gn) / d + 4) * 60;
        }
        return {
            h: Math.round(((h % 360) + 360) % 360),
            w: Math.round(min * 100),
            b: Math.round((1 - max) * 100)
        };
    }

    function renderColorPicker(mount, state, handlers) {
        const initRgb = hexToRgb8(toolState.pickerHex) || { r: 47, g: 86, b: 240 };
        const initHsv = rgb8ToHsv(initRgb.r, initRgb.g, initRgb.b);
        toolState.pickerH = initHsv.h;
        toolState.pickerS = initHsv.s;
        toolState.pickerV = initHsv.v;
        toolState.pickerHex = rgb8ToHex(initRgb.r, initRgb.g, initRgb.b);

        if (!Array.isArray(toolState.pickerRecent) || toolState.pickerRecent.length === 0) {
            toolState.pickerRecent = [toolState.pickerHex];
            savePickerRecent(toolState.pickerRecent);
        }

        const FORMAT_DEFS = [
            { id: 'hex',   label: 'HEX' },
            { id: 'rgb',   label: 'RGB' },
            { id: 'hsl',   label: 'HSL' },
            { id: 'oklch', label: 'OKLCH' },
            { id: 'hwb',   label: 'HWB' },
            { id: 'cmyk',  label: 'CMYK' }
        ];

        mount.innerHTML = `
            <div class="pk-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="pkBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">Color picker</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="pkPinTopBtn" type="button" class="pk-top-btn" title="Pin selected color">
                        ${PK_ICON_PIN}
                        <span id="pkPinTopLabel">Pin</span>
                    </button>

                    <div class="pk-recent-menu-wrap">
                        <button id="pkRecentMenuBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="pkRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent picks</span>
                                <button id="pkClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="pkRecentPopList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="pk-studio-grid">
                <!-- Cột trái: 2D Color Field + 3 Sliders + Recent picks -->
                <div class="pk-left-col">
                    <div id="pkSvStage" class="pk-sv-stage" tabindex="0" role="slider" aria-label="2D Saturation and Brightness picker">
                        <canvas id="pickerSvCanvas" width="856" height="500"></canvas>
                        <div id="pkCrossH" class="pk-cross-h" aria-hidden="true"></div>
                        <div id="pkCrossV" class="pk-cross-v" aria-hidden="true"></div>
                        <div id="pickerSvCursor" class="pk-sv-cursor" aria-hidden="true"></div>
                    </div>

                    <div class="pk-sliders-box">
                        <label class="pk-slider-row" for="pickerHueRange">
                            <span class="pk-slider-label">Hue</span>
                            <input id="pickerHueRange" type="range" min="0" max="360" step="1" value="${Math.round(toolState.pickerH)}" class="pk-range pk-range-hue" aria-label="Hue">
                            <span id="pkHueVal" class="pk-slider-val">${Math.round(toolState.pickerH)}°</span>
                        </label>

                        <label class="pk-slider-row" for="pickerSatRange">
                            <span class="pk-slider-label">Saturation</span>
                            <input id="pickerSatRange" type="range" min="0" max="100" step="1" value="${Math.round(toolState.pickerS * 100)}" class="pk-range pk-range-sat" aria-label="Saturation">
                            <span id="pkSatVal" class="pk-slider-val">${Math.round(toolState.pickerS * 100)}%</span>
                        </label>

                        <label class="pk-slider-row" for="pickerValRange">
                            <span class="pk-slider-label">Brightness</span>
                            <input id="pickerValRange" type="range" min="0" max="100" step="1" value="${Math.round(toolState.pickerV * 100)}" class="pk-range pk-range-val" aria-label="Brightness">
                            <span id="pkValVal" class="pk-slider-val">${Math.round(toolState.pickerV * 100)}%</span>
                        </label>
                    </div>

                    <div class="pk-recent-section">
                        <div class="pk-recent-head">
                            <span class="pk-recent-title">Recent picks</span>
                            <span class="pk-recent-sub">On this device</span>
                        </div>
                        <div id="pkRecentStrip" class="pk-recent-strip" role="list" aria-label="Recent picked colors"></div>
                    </div>
                </div>

                <!-- Cột phải: Hero Swatch + Input/EyeDropper/Random + 6 Formats + Action Pills -->
                <div class="pk-right-col">
                    <div id="pkHeroCard" class="pk-hero-card">
                        <div class="pk-hero-top">
                            <span class="pk-hero-label">Selected color</span>
                            <button id="pkHeroCopyBtn" type="button" class="pk-hero-copy" title="Copy HEX" aria-label="Copy HEX">
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                        <button id="pkHeroHex" type="button" class="pk-hero-hex" title="Click to copy HEX">${toolState.pickerHex}</button>
                        <div class="pk-hero-contrast">
                            <span class="pk-contrast-item">
                                <span class="pk-dot pk-dot-white" aria-hidden="true"></span>
                                <span id="pkContrastWhite">White 5.66:1</span>
                            </span>
                            <span class="pk-contrast-item">
                                <span class="pk-dot pk-dot-black" aria-hidden="true"></span>
                                <span id="pkContrastBlack">Black 3.71:1</span>
                            </span>
                        </div>
                    </div>

                    <div class="pk-controls-row">
                        <div class="pk-input-pill">
                            <span id="pkInputDot" class="pk-input-dot" title="Pick system color"></span>
                            <input id="pkNativeColorFallback" type="color" class="pk-native-hidden" value="${toolState.pickerHex}" aria-hidden="true" tabindex="-1">
                            <input id="pickerHexInput" type="text" class="pk-css-input" value="${toolState.pickerHex}" spellcheck="false" autocomplete="off" aria-label="Type any CSS color">
                        </div>
                        <button id="pkEyeDropperBtn" type="button" class="pk-pill-btn" title="Sample a color from your screen">
                            ${PK_ICON_EYEDROPPER}
                            <span>EyeDropper</span>
                        </button>
                        <button id="pkRandomBtn" type="button" class="pk-icon-pill-btn" title="Random color" aria-label="Random color">
                            ${PK_ICON_SHUFFLE}
                        </button>
                    </div>

                    <div id="pickerFormatsList" class="pk-format-list">
                        ${FORMAT_DEFS.map((f) => `
                            <div class="pk-format-row" data-fmt-row="${f.id}">
                                <span class="pk-fmt-label">${f.label}</span>
                                <span id="pkFmtVal_${f.id}" class="pk-fmt-val" title="Click to copy"></span>
                                <button type="button" class="pk-fmt-copy" data-copy-fmt="${f.id}" data-copy-label="${f.label}" title="Copy ${f.label}" aria-label="Copy ${f.label}">
                                    ${PK_ICON_COPY}
                                </button>
                            </div>
                        `).join('')}
                    </div>

                    <div class="pk-action-pills">
                        <button id="pkExploreBtn" type="button" class="pk-btn-primary">
                            <span>Explore color</span>
                            <span aria-hidden="true">→</span>
                        </button>
                        <button id="pkContrastBtn" type="button" class="pk-btn-ghost">Contrast</button>
                        <button id="pkWheelBtn" type="button" class="pk-btn-ghost">Wheel</button>
                        <button id="pkTailwindBtn" type="button" class="pk-btn-ghost">Tailwind</button>
                    </div>
                </div>
            </div>

            <div class="pk-footer-note">
                Drag across the 2D color field, slide through the hue spectrum, type any CSS color, or sample your screen with the built-in EyeDropper.
            </div>
        `;

        const svStage = document.getElementById('pkSvStage');
        const canvas = document.getElementById('pickerSvCanvas');
        const ctx = canvas.getContext('2d');
        const cursor = document.getElementById('pickerSvCursor');
        const crossH = document.getElementById('pkCrossH');
        const crossV = document.getElementById('pkCrossV');

        const hueInput = document.getElementById('pickerHueRange');
        const satInput = document.getElementById('pickerSatRange');
        const valInput = document.getElementById('pickerValRange');
        const hueValEl = document.getElementById('pkHueVal');
        const satValEl = document.getElementById('pkSatVal');
        const valValEl = document.getElementById('pkValVal');

        const heroCard = document.getElementById('pkHeroCard');
        const heroHexBtn = document.getElementById('pkHeroHex');
        const heroCopyBtn = document.getElementById('pkHeroCopyBtn');
        const contrastWhiteEl = document.getElementById('pkContrastWhite');
        const contrastBlackEl = document.getElementById('pkContrastBlack');

        const inputDot = document.getElementById('pkInputDot');
        const nativeFallback = document.getElementById('pkNativeColorFallback');
        const hexInput = document.getElementById('pickerHexInput');
        const pinTopBtn = document.getElementById('pkPinTopBtn');
        const pinTopLabel = document.getElementById('pkPinTopLabel');
        const recentStrip = document.getElementById('pkRecentStrip');
        const recentMenuBtn = document.getElementById('pkRecentMenuBtn');
        const recentPopover = document.getElementById('pkRecentPopover');
        const recentPopList = document.getElementById('pkRecentPopList');

        const fmtValNodes = {
            hex:   document.getElementById('pkFmtVal_hex'),
            rgb:   document.getElementById('pkFmtVal_rgb'),
            hsl:   document.getElementById('pkFmtVal_hsl'),
            oklch: document.getElementById('pkFmtVal_oklch'),
            hwb:   document.getElementById('pkFmtVal_hwb'),
            cmyk:  document.getElementById('pkFmtVal_cmyk')
        };
        const fmtCurrentValues = {};

        const flashCopiedBtn = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.innerHTML = PK_ICON_CHECK;
            btn.classList.add('is-copied');
            clearTimeout(btn._copyTimer);
            btn._copyTimer = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const syncPinBtnState = (hex) => {
            const rgb12 = hex8ToRgb12(hex);
            const pinned = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', pinned);
            pinTopLabel.textContent = pinned ? 'Pinned' : 'Pin';
        };

        const renderRecentUI = () => {
            const list = toolState.pickerRecent || [];
            // 8 ô dưới trường màu (giống hệt ảnh mẫu colors.to, ô trống có gạch chéo)
            recentStrip.innerHTML = '';
            for (let i = 0; i < 8; i++) {
                const hex = list[i];
                if (hex) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `pk-recent-slot is-filled${hex === toolState.pickerHex ? ' is-current' : ''}`;
                    btn.style.background = hex;
                    btn.title = hex;
                    btn.setAttribute('aria-label', `Select recent color ${hex}`);
                    btn.addEventListener('click', () => applyHexColor(hex, false));
                    recentStrip.appendChild(btn);
                } else {
                    const empty = document.createElement('div');
                    empty.className = 'pk-recent-slot is-empty';
                    empty.setAttribute('aria-hidden', 'true');
                    recentStrip.appendChild(empty);
                }
            }

            // Danh sách trong popover Recent ▾ ở góc phải trên
            recentPopList.innerHTML = '';
            if (list.length === 0) {
                recentPopList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.slice(0, 12).forEach((hex) => {
                const item = document.createElement('button');
                item.type = 'button';
                item.className = `pk-pop-item${hex === toolState.pickerHex ? ' is-current' : ''}`;
                item.innerHTML = `
                    <span class="pk-pop-swatch" style="background:${hex};"></span>
                    <span class="pk-pop-hex">${hex}</span>
                `;
                item.addEventListener('click', () => {
                    applyHexColor(hex, false);
                    recentPopover.classList.add('hidden');
                    recentMenuBtn.setAttribute('aria-expanded', 'false');
                });
                recentPopList.appendChild(item);
            });
        };

        const recordRecentPick = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.pickerRecent || []).filter((x) => x.toUpperCase() !== clean);
            filtered.unshift(clean);
            toolState.pickerRecent = filtered.slice(0, 16);
            savePickerRecent(toolState.pickerRecent);
            renderRecentUI();
        };

        const drawSvCanvas = () => {
            const w = canvas.width;
            const h = canvas.height;
            const pure = hsvToRgb8(toolState.pickerH, 1, 1);
            ctx.fillStyle = rgb8ToHex(pure.r, pure.g, pure.b);
            ctx.fillRect(0, 0, w, h);

            const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
            whiteGrad.addColorStop(0, '#FFFFFF');
            whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = whiteGrad;
            ctx.fillRect(0, 0, w, h);

            const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
            blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
            blackGrad.addColorStop(1, '#000000');
            ctx.fillStyle = blackGrad;
            ctx.fillRect(0, 0, w, h);

            const leftPct = `${(toolState.pickerS * 100).toFixed(2)}%`;
            const topPct = `${((1 - toolState.pickerV) * 100).toFixed(2)}%`;
            cursor.style.left = leftPct;
            cursor.style.top = topPct;
            crossV.style.left = leftPct;
            crossH.style.top = topPct;

            // Khi chọn gần góc trắng sáng, chuyển nét crosshair sang tối dịu để luôn dễ nhìn
            const isLightRegion = toolState.pickerV > 0.84 && toolState.pickerS < 0.28;
            svStage.classList.toggle('is-light-cursor', isLightRegion);
        };

        const updateReadouts = (skipInputSync) => {
            const rgb = hsvToRgb8(toolState.pickerH, toolState.pickerS, toolState.pickerV);
            const hex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            toolState.pickerHex = hex;

            // Cập nhật 3 thanh trượt + màu nền gradient động giống colors.to
            const hDeg = Math.round(((toolState.pickerH % 360) + 360) % 360);
            const sPct = Math.round(toolState.pickerS * 100);
            const vPct = Math.round(toolState.pickerV * 100);

            hueInput.value = String(hDeg);
            satInput.value = String(sPct);
            valInput.value = String(vPct);
            hueValEl.textContent = `${hDeg}°`;
            satValEl.textContent = `${sPct}%`;
            valValEl.textContent = `${vPct}%`;

            const satStart = hsvToRgb8(toolState.pickerH, 0, toolState.pickerV);
            const satEnd = hsvToRgb8(toolState.pickerH, 1, toolState.pickerV);
            satInput.style.background = `linear-gradient(to right, ${rgb8ToHex(satStart.r, satStart.g, satStart.b)}, ${rgb8ToHex(satEnd.r, satEnd.g, satEnd.b)})`;

            const valEnd = hsvToRgb8(toolState.pickerH, toolState.pickerS, 1);
            valInput.style.background = `linear-gradient(to right, #000000, ${rgb8ToHex(valEnd.r, valEnd.g, valEnd.b)})`;

            // Cập nhật Hero Swatch Card + WCAG Contrast White / Black
            const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const ratioWhite = calcContrastRatio(1.0, lum);
            const ratioBlack = calcContrastRatio(lum, 0.0);
            const inkOnHero = ratioWhite >= ratioBlack ? '#FFFFFF' : '#09090B';

            heroCard.style.background = hex;
            heroCard.style.color = inkOnHero;
            heroCard.classList.toggle('is-light-hero', inkOnHero !== '#FFFFFF');
            heroHexBtn.textContent = hex;
            contrastWhiteEl.textContent = `White ${ratioWhite.toFixed(2)}:1`;
            contrastBlackEl.textContent = `Black ${ratioBlack.toFixed(2)}:1`;

            // Cập nhật input & dot
            inputDot.style.background = hex;
            nativeFallback.value = hex;
            if (!skipInputSync && document.activeElement !== hexInput) {
                hexInput.value = hex;
            }

            // Tính 6 định dạng chuẩn: HEX, RGB, HSL, OKLCH, HWB, CMYK
            const rgb12 = hex8ToRgb12(hex);
            const hsl = rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
            const oklch = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const hwb = rgb8ToHwb(rgb.r, rgb.g, rgb.b, hDeg);
            const cmyk = rgb8ToCmyk(rgb.r, rgb.g, rgb.b);

            const hslH = Math.round(hsl.s < 0.001 ? hDeg : hsl.h);
            fmtCurrentValues.hex = hex;
            fmtCurrentValues.rgb = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
            fmtCurrentValues.hsl = `hsl(${hslH}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`;
            fmtCurrentValues.oklch = `oklch(${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)})`;
            fmtCurrentValues.hwb = `hwb(${hwb.h} ${hwb.w}% ${hwb.b}%)`;
            fmtCurrentValues.cmyk = `cmyk(${cmyk.c}% ${cmyk.m}% ${cmyk.y}% ${cmyk.k}%)`;

            FORMAT_DEFS.forEach((f) => {
                fmtValNodes[f.id].textContent = fmtCurrentValues[f.id];
            });

            syncPinBtnState(hex);

            // Đánh dấu ô hiện tại trong recent strip nếu trùng khớp
            recentStrip.querySelectorAll('.pk-recent-slot.is-filled').forEach((slot) => {
                slot.classList.toggle('is-current', slot.title === hex);
            });
        };

        const applyRgbColor = (rgb, shouldRecord) => {
            if (!rgb) return;
            const nhsv = rgb8ToHsv(rgb.r, rgb.g, rgb.b);
            if (nhsv.s > 0.001 && nhsv.v > 0.001) {
                toolState.pickerH = nhsv.h;
            }
            toolState.pickerS = nhsv.s;
            toolState.pickerV = nhsv.v;
            drawSvCanvas();
            updateReadouts(false);
            if (shouldRecord) recordRecentPick(toolState.pickerHex);
        };

        const applyHexColor = (hex, shouldRecord) => {
            const rgb = hexToRgb8(hex);
            if (rgb) applyRgbColor(rgb, shouldRecord);
        };

        // Tương tác 2D SV Canvas
        const pickFromPointer = (ev) => {
            const rect = canvas.getBoundingClientRect();
            const x = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
            const y = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height));
            toolState.pickerS = x;
            toolState.pickerV = 1 - y;
            drawSvCanvas();
            updateReadouts(false);
        };

        let dragging = false;
        svStage.addEventListener('pointerdown', (e) => {
            dragging = true;
            svStage.focus();
            if (svStage.setPointerCapture) {
                try { svStage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            }
            pickFromPointer(e);
        });
        svStage.addEventListener('pointermove', (e) => {
            if (dragging) pickFromPointer(e);
        });
        const finishDrag = () => {
            if (!dragging) return;
            dragging = false;
            recordRecentPick(toolState.pickerHex);
        };
        svStage.addEventListener('pointerup', finishDrag);
        svStage.addEventListener('pointercancel', finishDrag);

        // Điều khiển tinh chỉnh bằng phím mũi tên trên 2D field
        svStage.addEventListener('keydown', (e) => {
            const step = e.shiftKey ? 0.05 : 0.01;
            let moved = true;
            if (e.key === 'ArrowRight') toolState.pickerS = Math.min(1, toolState.pickerS + step);
            else if (e.key === 'ArrowLeft') toolState.pickerS = Math.max(0, toolState.pickerS - step);
            else if (e.key === 'ArrowUp') toolState.pickerV = Math.min(1, toolState.pickerV + step);
            else if (e.key === 'ArrowDown') toolState.pickerV = Math.max(0, toolState.pickerV - step);
            else moved = false;

            if (moved) {
                e.preventDefault();
                drawSvCanvas();
                updateReadouts(false);
            }
        });

        // 3 Sliders: Hue, Saturation, Brightness
        hueInput.addEventListener('input', (e) => {
            toolState.pickerH = parseFloat(e.target.value);
            drawSvCanvas();
            updateReadouts(false);
        });
        hueInput.addEventListener('change', () => recordRecentPick(toolState.pickerHex));

        satInput.addEventListener('input', (e) => {
            toolState.pickerS = parseFloat(e.target.value) / 100;
            drawSvCanvas();
            updateReadouts(false);
        });
        satInput.addEventListener('change', () => recordRecentPick(toolState.pickerHex));

        valInput.addEventListener('input', (e) => {
            toolState.pickerV = parseFloat(e.target.value) / 100;
            drawSvCanvas();
            updateReadouts(false);
        });
        valInput.addEventListener('change', () => recordRecentPick(toolState.pickerHex));

        // Nhập bất kỳ chuỗi màu CSS nào (HEX, RGB, HSL, OKLCH, HWB, CMYK, tên màu CSS)
        const commitCssInput = (shouldRecord) => {
            const rgb = parseAnyCssColorToRgb8(hexInput.value);
            if (!rgb) return false;
            applyRgbColor(rgb, shouldRecord);
            return true;
        };
        hexInput.addEventListener('input', () => {
            const rgb = parseAnyCssColorToRgb8(hexInput.value);
            if (rgb) {
                const nhsv = rgb8ToHsv(rgb.r, rgb.g, rgb.b);
                if (nhsv.s > 0.001 && nhsv.v > 0.001) toolState.pickerH = nhsv.h;
                toolState.pickerS = nhsv.s;
                toolState.pickerV = nhsv.v;
                drawSvCanvas();
                updateReadouts(true);
            }
        });
        hexInput.addEventListener('change', () => {
            if (!commitCssInput(true)) {
                hexInput.value = toolState.pickerHex;
            }
        });
        hexInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (!commitCssInput(true)) hexInput.value = toolState.pickerHex;
                hexInput.blur();
            }
        });

        // Chấm tròn nhỏ mở color picker hệ thống nếu cần
        inputDot.addEventListener('click', () => nativeFallback.click());
        nativeFallback.addEventListener('input', (e) => applyHexColor(e.target.value, false));
        nativeFallback.addEventListener('change', (e) => applyHexColor(e.target.value, true));

        // EyeDropper API (hút màu màn hình chuẩn trình duyệt Chromium/Edge, fallback sang native color picker)
        document.getElementById('pkEyeDropperBtn').addEventListener('click', async () => {
            if (typeof global.EyeDropper === 'function') {
                try {
                    const dropper = new global.EyeDropper();
                    const result = await dropper.open();
                    if (result && result.sRGBHex) {
                        applyHexColor(result.sRGBHex, true);
                    }
                } catch (err) {
                    // Người dùng nhấn ESC hủy EyeDropper
                }
            } else {
                nativeFallback.click();
            }
        });

        // Shuffle / Random color
        document.getElementById('pkRandomBtn').addEventListener('click', () => {
            toolState.pickerH = Math.floor(Math.random() * 360);
            toolState.pickerS = 0.48 + Math.random() * 0.48;
            toolState.pickerV = 0.55 + Math.random() * 0.42;
            drawSvCanvas();
            updateReadouts(false);
            recordRecentPick(toolState.pickerHex);
        });

        // Copy từ Hero Swatch Card
        const copyHeroHex = () => {
            handlers.onCopy(toolState.pickerHex, 'HEX');
            flashCopiedBtn(heroCopyBtn);
        };
        heroCopyBtn.addEventListener('click', copyHeroHex);
        heroHexBtn.addEventListener('click', copyHeroHex);

        // Copy từ từng dòng định dạng (cả bấm nút icon lẫn bấm thẳng vào giá trị)
        mount.querySelectorAll('[data-copy-fmt]').forEach((btn) => {
            const fmtId = btn.dataset.copyFmt;
            const fmtLabel = btn.dataset.copyLabel;
            const doCopy = () => {
                const val = fmtCurrentValues[fmtId];
                if (!val) return;
                handlers.onCopy(val, fmtLabel);
                flashCopiedBtn(btn);
            };
            btn.addEventListener('click', doCopy);
            fmtValNodes[fmtId].addEventListener('click', doCopy);
        });

        // Nút Topbar: All tools, Pin, Recent dropdown
        document.getElementById('pkBackAllTools').addEventListener('click', () => {
            handlers.onOpenTool('all');
        });

        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.pickerHex, null, state));
            syncPinBtnState(toolState.pickerHex);
        });

        recentMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = recentPopover.classList.contains('hidden');
            recentPopover.classList.toggle('hidden', !isHidden);
            recentMenuBtn.setAttribute('aria-expanded', String(isHidden));
        });

        document.getElementById('pkClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.pickerRecent = [toolState.pickerHex];
            savePickerRecent(toolState.pickerRecent);
            renderRecentUI();
        });

        if (global._pkOutsideClickHandler) {
            document.removeEventListener('click', global._pkOutsideClickHandler);
        }
        global._pkOutsideClickHandler = (ev) => {
            const pop = document.getElementById('pkRecentPopover');
            const btn = document.getElementById('pkRecentMenuBtn');
            if (!pop || pop.classList.contains('hidden')) return;
            if (!pop.contains(ev.target) && (!btn || !btn.contains(ev.target))) {
                pop.classList.add('hidden');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            }
        };
        document.addEventListener('click', global._pkOutsideClickHandler);

        // 4 nút điều hướng đáy cột phải: Explore color -> | Contrast | Wheel | Tailwind
        document.getElementById('pkExploreBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(toolState.pickerHex, null, state));
        });

        document.getElementById('pkContrastBtn').addEventListener('click', () => {
            const fg = getTextColorOnHex(toolState.pickerHex);
            toolState.contrastBg = toolState.pickerHex;
            toolState.contrastFg = fg;
            handlers.onOpenTool('contrast', { fg, bg: toolState.pickerHex });
        });

        document.getElementById('pkWheelBtn').addEventListener('click', () => {
            const baseH = Math.round(toolState.pickerH);
            const h2 = (baseH + 30) % 360;
            const h3 = (baseH + 180) % 360;
            const h4 = (baseH + 210) % 360;
            const h5 = (baseH + 330) % 360;
            const mk = (hh, ss, vv) => {
                const rr = hsvToRgb8(hh, ss, vv);
                return rgb8ToHex(rr.r, rr.g, rr.b);
            };
            toolState.palSlots = [
                { hex: toolState.pickerHex, locked: true },
                { hex: mk(h2, Math.min(1, toolState.pickerS * 0.9), Math.min(1, toolState.pickerV * 0.96)), locked: false },
                { hex: mk(h3, Math.max(0.35, toolState.pickerS * 0.85), Math.max(0.45, toolState.pickerV * 0.92)), locked: false },
                { hex: mk(h4, Math.max(0.3, toolState.pickerS * 0.7), Math.min(1, toolState.pickerV * 0.85)), locked: false },
                { hex: mk(h5, Math.max(0.25, toolState.pickerS * 0.65), Math.min(1, toolState.pickerV * 0.95)), locked: false }
            ];
            handlers.onOpenTool('palette-gen', { seed: toolState.pickerHex.replace(/^#/, '') });
        });

        document.getElementById('pkTailwindBtn').addEventListener('click', () => {
            const rgb = hexToRgb8(toolState.pickerHex);
            let q = '';
            if (rgb && App.RalTailwind) {
                const nearest = App.RalTailwind.findNearestTailwind(rgb.r, rgb.g, rgb.b);
                if (nearest && nearest.item && nearest.item.family) {
                    toolState.twQuery = nearest.item.family;
                    q = nearest.item.family;
                }
            }
            handlers.onOpenTool('tailwind', q ? { q } : undefined);
        });

        renderRecentUI();
        drawSvCanvas();
        updateReadouts(false);
    }

    // =========================================================================
    // 5. IMAGE PALETTE EXTRACTOR STUDIO (COLORS.TO INSPIRED, 100% OFFLINE)
    // =========================================================================
    const EX_ICON_UPLOAD = `
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <path d="M21 15l-4.5-4.5L7 20"/>
        </svg>`;

    const EX_ICON_RESET = `
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
            <path d="M3 3v5h5"/>
        </svg>`;

    const EX_ICON_TARGET = `
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="7"/>
            <line x1="12" y1="2" x2="12" y2="5"/>
            <line x1="12" y1="19" x2="12" y2="22"/>
            <line x1="2" y1="12" x2="5" y2="12"/>
            <line x1="19" y1="12" x2="22" y2="12"/>
        </svg>`;

    const EX_ICON_CHEVRON = `
        <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 6l4 4 4-4"/>
        </svg>`;

    const EX_ICON_ARROW_UR = `
        <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 11L11 5M6 5h5v5"/>
        </svg>`;

    const EX_ICON_ARROW_R = `
        <svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3.5 8h9M9 4.5L12.5 8 9 11.5"/>
        </svg>`;

    const EXTRACTOR_SAMPLES = [
        { id: 'prism-lake',     label: 'Prism lake',     src: 'assets/images/gallery/1.jpg' },
        { id: 'rosy-valley',    label: 'Rosy valley',    src: 'assets/images/gallery/2.jpg' },
        { id: 'glacier-peaks',  label: 'Glacier peaks',  src: 'assets/images/gallery/3.jpg' },
        { id: 'ocean-crest',    label: 'Ocean crest',    src: 'assets/images/gallery/4.jpg' },
        { id: 'pastel-planet',  label: 'Pastel planet',  src: 'assets/images/gallery/5.jpg' },
        { id: 'alpine-bloom',   label: 'Alpine bloom',   src: 'assets/images/gallery/6.jpg' },
        { id: 'amber-dam',      label: 'Amber dam',      src: 'assets/images/gallery/7.jpg' },
        { id: 'navagio-bay',    label: 'Navagio bay',    src: 'assets/images/gallery/8.jpg' }
    ];

    function colorDistWeighted(a, b) {
        const dr = a[0] - b[0];
        const dg = a[1] - b[1];
        const db = a[2] - b[2];
        const rMean = (a[0] + b[0]) * 0.5;
        return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
    }

    function extractDominantColorsWithPins(img, k) {
        const cvs = document.createElement('canvas');
        const maxDim = 128;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const sw = Math.max(16, Math.round((img.width || 128) * scale));
        const sh = Math.max(16, Math.round((img.height || 128) * scale));
        cvs.width = sw;
        cvs.height = sh;
        const ctx = cvs.getContext('2d');
        ctx.drawImage(img, 0, 0, sw, sh);
        let data; try { data = ctx.getImageData(0, 0, sw, sh).data; } catch (err) { return []; }

        const pixels = [];
        for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
                const i = (y * sw + x) * 4;
                if (data[i + 3] < 128) continue;
                pixels.push([
                    data[i],
                    data[i + 1],
                    data[i + 2],
                    (x + 0.5) / sw,
                    (y + 0.5) / sh
                ]);
            }
        }
        if (!pixels.length) return [];

        const targetK = Math.max(2, Math.min(10, k || 5));

        // Deterministic farthest-point initialization with mild saturation bias
        const centroids = [];
        let firstIdx = Math.floor(pixels.length * 0.25);
        let bestSeedScore = -1;
        for (let i = 0; i < pixels.length; i += Math.max(1, Math.floor(pixels.length / 220))) {
            const p = pixels[i];
            const mx = Math.max(p[0], p[1], p[2]);
            const mn = Math.min(p[0], p[1], p[2]);
            const sat = mx === 0 ? 0 : (mx - mn) / mx;
            const lum = (p[0] * 0.299 + p[1] * 0.587 + p[2] * 0.114) / 255;
            const score = sat * 0.65 + (1 - Math.abs(lum - 0.55)) * 0.35;
            if (score > bestSeedScore) {
                bestSeedScore = score;
                firstIdx = i;
            }
        }
        centroids.push([pixels[firstIdx][0], pixels[firstIdx][1], pixels[firstIdx][2]]);

        const stride = Math.max(1, Math.floor(pixels.length / 320));
        while (centroids.length < targetK) {
            let bestP = pixels[0];
            let bestScore = -1;
            for (let i = 0; i < pixels.length; i += stride) {
                const p = pixels[i];
                let minD = Infinity;
                for (let cIdx = 0; cIdx < centroids.length; cIdx++) {
                    const d = colorDistWeighted(p, centroids[cIdx]);
                    if (d < minD) minD = d;
                }
                if (minD > bestScore) {
                    bestScore = minD;
                    bestP = p;
                }
            }
            centroids.push([bestP[0], bestP[1], bestP[2]]);
        }

        // Lặp K-means 12 vòng
        const counts = new Array(targetK).fill(0);
        const assignments = new Int16Array(pixels.length);
        for (let iter = 0; iter < 12; iter++) {
            const sums = Array.from({ length: targetK }, () => [0, 0, 0]);
            counts.fill(0);
            for (let pIdx = 0; pIdx < pixels.length; pIdx++) {
                const p = pixels[pIdx];
                let best = 0;
                let bestD = Infinity;
                for (let cIdx = 0; cIdx < targetK; cIdx++) {
                    const d = colorDistWeighted(p, centroids[cIdx]);
                    if (d < bestD) { bestD = d; best = cIdx; }
                }
                assignments[pIdx] = best;
                sums[best][0] += p[0];
                sums[best][1] += p[1];
                sums[best][2] += p[2];
                counts[best]++;
            }
            for (let cIdx = 0; cIdx < targetK; cIdx++) {
                if (counts[cIdx] > 0) {
                    centroids[cIdx] = [
                        Math.round(sums[cIdx][0] / counts[cIdx]),
                        Math.round(sums[cIdx][1] / counts[cIdx]),
                        Math.round(sums[cIdx][2] / counts[cIdx])
                    ];
                }
            }
        }

        // Order clusters by prominence
        const total = pixels.length;
        const order = centroids
            .map((c, idx) => ({ idx, centroid: c, count: counts[idx] }))
            .sort((a, b) => b.count - a.count);

        // Pick a real pixel coordinate inside each cluster, keeping pins nicely spaced
        const placed = [];
        const results = [];
        order.forEach(({ idx, centroid, count }) => {
            if (count <= 0) return;
            let bestPixel = null;
            let bestErr = Infinity;
            let fallbackPixel = null;
            let fallbackErr = Infinity;

            for (let pIdx = 0; pIdx < pixels.length; pIdx++) {
                if (assignments[pIdx] !== idx) continue;
                const p = pixels[pIdx];
                // Keep pins slightly inside the image borders
                if (p[3] < 0.06 || p[3] > 0.94 || p[4] < 0.06 || p[4] > 0.94) continue;
                const err = colorDistWeighted(p, centroid);
                if (err < fallbackErr) {
                    fallbackErr = err;
                    fallbackPixel = p;
                }
                const tooClose = placed.some((pp) => Math.hypot(pp.x - p[3], pp.y - p[4]) < 0.13);
                if (!tooClose && err < bestErr) {
                    bestErr = err;
                    bestPixel = p;
                }
            }

            const chosen = bestPixel || fallbackPixel;
            if (!chosen) return;
            placed.push({ x: chosen[3], y: chosen[4] });
            results.push({
                r: chosen[0],
                g: chosen[1],
                b: chosen[2],
                hex: rgb8ToHex(chosen[0], chosen[1], chosen[2]),
                pct: (count / total) * 100,
                x: chosen[3],
                y: chosen[4]
            });
        });

        return results;
    }

    function formatExValues(r, g, b) {
        const hex = rgb8ToHex(r, g, b);
        const rgb12 = hex8ToRgb12(hex);
        const hsl = rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
        const oklch = srgbToOklch(r / 255, g / 255, b / 255);
        return {
            hex,
            rgb: `rgb(${r}, ${g}, ${b})`,
            hsl: `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`,
            oklch: `oklch(${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)})`
        };
    }

    function getPantoneMatch(r, g, b) {
        if (!App.GraphicPalette || typeof App.GraphicPalette.findNearest !== 'function') return null;
        const r12 = Math.round((r * 4095) / 255);
        const g12 = Math.round((g * 4095) / 255);
        const b12 = Math.round((b * 4095) / 255);
        const m = App.GraphicPalette.findNearest(r12, g12, b12);
        if (!m || !m.item) return null;
        const suffix = m.item.suffix || m.item.code.replace(/^PT\s*/i, '');
        return {
            label: `${suffix} C`,
            code: m.item.code,
            hex: m.item.hex
        };
    }

    function getExtractorInk(hex) {
        const rgb = hexToRgb8(hex);
        if (!rgb) return '#FFFFFF';
        const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        return lum > 0.28 ? '#111113' : '#FFFFFF';
    }

    let exPasteListenerBound = false;
    let exActivePasteCallback = null;

    function renderImageExtractor(mount, state, handlers) {
        mount.innerHTML = `
            <div class="pk-topbar ex-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="exBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">Image extractor</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="exPinTopBtn" type="button" class="pk-top-btn" title="Pin all extracted colors">
                        ${PK_ICON_PIN}
                        <span id="exPinTopLabel">Pin</span>
                    </button>

                    <div class="pk-recent-menu-wrap">
                        <button id="exRecentMenuBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="exRecentPopover" class="pk-recent-popover ex-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent palettes</span>
                                <button id="exClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="exRecentPopList" class="ex-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="ex-hero-row">
                <div class="ex-hero-text">
                    <h1 class="ex-title">Image palette</h1>
                    <p class="ex-subtitle">Drop or paste an image. Your files stay on this device.</p>
                </div>
                <div class="ex-hero-actions">
                    <input id="exFileInput" type="file" accept="image/*" class="hidden">
                    <button id="exUploadBtn" type="button" class="ex-upload-btn">
                        ${EX_ICON_UPLOAD}
                        <span>Upload image</span>
                    </button>
                    <button id="exResetBtn" type="button" class="ex-icon-round-btn" title="Reset pins to auto-extracted positions" aria-label="Reset pins">
                        ${EX_ICON_RESET}
                    </button>
                </div>
            </div>

            <div class="ex-studio-grid">
                <div id="exStage" class="ex-stage ex-area-stage" aria-label="Image color extraction canvas">
                    <div class="ex-canvas-frame">
                        <canvas id="exCanvas" class="ex-canvas"></canvas>
                        <div id="exPinsLayer" class="ex-pins-layer ${toolState.extractorPinsVisible ? '' : 'is-hidden'}"></div>
                    </div>
                    <div id="exDropOverlay" class="ex-drop-overlay" aria-hidden="true">
                        <div class="ex-drop-overlay-inner">
                            ${EX_ICON_UPLOAD}
                            <span>Drop image to extract palette</span>
                        </div>
                    </div>
                </div>

                <div id="exPaletteStack" class="ex-palette-stack ex-area-stack" role="list" aria-label="Extracted palette"></div>

                <div class="ex-meta-row ex-area-meta">
                    <div class="ex-meta-label">
                        <strong id="exSourceLabel">${toolState.extractorLabel}</strong>
                        <span class="ex-meta-dot" aria-hidden="true">·</span>
                        <span>Pick any pixel</span>
                    </div>
                    <button id="exTogglePinsBtn" type="button" class="ex-toggle-pins-btn">
                        ${EX_ICON_TARGET}
                        <span id="exTogglePinsLabel">${toolState.extractorPinsVisible ? 'Hide pins' : 'Show pins'}</span>
                    </button>
                </div>

                <div class="ex-slider-row ex-area-slider">
                    <label for="exCountRange" class="ex-slider-label">Colors</label>
                    <input id="exCountRange" type="range" min="2" max="10" step="1" value="${toolState.extractorCount}" class="ex-range" aria-label="Number of colors">
                    <span id="exCountVal" class="ex-slider-val">${toolState.extractorCount}</span>
                </div>

                <div id="exSamplesRow" class="ex-samples-row ex-area-samples" role="list" aria-label="Sample images"></div>

                <div class="ex-actions-row ex-area-actions">
                    <button id="exCopyHexListBtn" type="button" class="ex-btn-ghost">
                        ${PK_ICON_COPY}
                        <span>Copy HEX list</span>
                    </button>
                    <button id="exOpenPaletteBtn" type="button" class="ex-btn-primary">
                        <span>Open palette</span>
                        <span aria-hidden="true">→</span>
                    </button>
                </div>
            </div>

            <section class="ex-details-section" aria-labelledby="exDetailsHeading">
                <h2 id="exDetailsHeading" class="ex-details-heading">Color values &amp; closest matches</h2>
                <div id="exDetailsList" class="ex-details-list"></div>
            </section>
        `;

        const stage = document.getElementById('exStage');
        const canvas = document.getElementById('exCanvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const pinsLayer = document.getElementById('exPinsLayer');
        const paletteStack = document.getElementById('exPaletteStack');
        const detailsList = document.getElementById('exDetailsList');
        const samplesRow = document.getElementById('exSamplesRow');
        const sourceLabelEl = document.getElementById('exSourceLabel');
        const countRange = document.getElementById('exCountRange');
        const countValEl = document.getElementById('exCountVal');
        const togglePinsBtn = document.getElementById('exTogglePinsBtn');
        const togglePinsLabel = document.getElementById('exTogglePinsLabel');
        const pinTopBtn = document.getElementById('exPinTopBtn');
        const pinTopLabel = document.getElementById('exPinTopLabel');
        const recentMenuBtn = document.getElementById('exRecentMenuBtn');
        const recentPopover = document.getElementById('exRecentPopover');
        const recentPopList = document.getElementById('exRecentPopList');
        const fileInput = document.getElementById('exFileInput');

        let currentImg = null;

        const flashCopiedBtn = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.innerHTML = PK_ICON_CHECK;
            btn.classList.add('is-copied');
            clearTimeout(btn._exTimer);
            btn._exTimer = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const syncTopPinState = () => {
            if (!toolState.extractorColors.length) {
                pinTopBtn.classList.remove('is-active');
                pinTopLabel.textContent = 'Pin';
                return;
            }
            const allPinned = toolState.extractorColors.every((x) => {
                const rgb12 = hex8ToRgb12(x.hex);
                return App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            });
            pinTopBtn.classList.toggle('is-active', allPinned);
            pinTopLabel.textContent = allPinned ? 'Pinned' : 'Pin';
        };

        const renderRecentPopover = () => {
            const list = toolState.extractorRecent || [];
            recentPopList.innerHTML = '';
            if (!list.length) {
                recentPopList.innerHTML = `<div class="pk-pop-empty">No saved palettes yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ex-recent-item';
                const dots = entry.colors
                    .slice(0, 8)
                    .map((hx) => `<span class="ex-recent-dot" style="background:${hx};"></span>`)
                    .join('');
                btn.innerHTML = `
                    <span class="ex-recent-name">${entry.label || 'Extracted palette'}</span>
                    <span class="ex-recent-dots">${dots}</span>
                `;
                btn.addEventListener('click', () => {
                    toolState.extractorColors = entry.colors.map((hx, idx) => {
                        const rgb = hexToRgb8(hx) || { r: 128, g: 128, b: 128 };
                        return {
                            r: rgb.r, g: rgb.g, b: rgb.b,
                            hex: hx.toUpperCase(),
                            pct: 100 / entry.colors.length,
                            x: Math.min(0.88, 0.14 + idx * 0.14),
                            y: 0.28 + (idx % 2) * 0.34
                        };
                    });
                    toolState.extractorCount = toolState.extractorColors.length;
                    countRange.value = String(toolState.extractorCount);
                    countValEl.textContent = String(toolState.extractorCount);
                    updateRangeFill();
                    toolState.extractorLabel = entry.label || 'Saved palette';
                    sourceLabelEl.textContent = toolState.extractorLabel;
                    toolState.extractorActiveIdx = 0;
                    toolState.extractorExpandedIdx = -1;
                    renderAllPanels();
                    recentPopover.classList.add('hidden');
                    recentMenuBtn.setAttribute('aria-expanded', 'false');
                });
                recentPopList.appendChild(btn);
            });
        };

        const recordRecentPalette = () => {
            if (!toolState.extractorColors.length) return;
            const hexes = toolState.extractorColors.map((c) => c.hex);
            const sig = hexes.join(',');
            const filtered = (toolState.extractorRecent || []).filter((e) => e.colors.join(',') !== sig);
            filtered.unshift({
                label: toolState.extractorLabel || 'Custom image',
                colors: hexes,
                ts: Date.now()
            });
            toolState.extractorRecent = filtered.slice(0, 10);
            saveExtractorRecent(toolState.extractorRecent);
            renderRecentPopover();
        };

        const updateRangeFill = () => {
            const min = Number(countRange.min) || 2;
            const max = Number(countRange.max) || 10;
            const val = Number(countRange.value) || 5;
            const pct = ((val - min) / (max - min)) * 100;
            countRange.style.background = `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${pct}%, #36363B ${pct}%, #36363B 100%)`;
        };

        const sampleAtNormalized = (nx, ny) => {
            if (!canvas.width || !canvas.height) return null;
            const px = Math.min(canvas.width - 1, Math.max(0, Math.round(nx * (canvas.width - 1))));
            const py = Math.min(canvas.height - 1, Math.max(0, Math.round(ny * (canvas.height - 1))));
            let d; try { d = ctx.getImageData(px, py, 1, 1).data; } catch (err) { return null; }
            return { r: d[0], g: d[1], b: d[2], hex: rgb8ToHex(d[0], d[1], d[2]) };
        };

        const renderSamplesStrip = () => {
            samplesRow.innerHTML = '';
            EXTRACTOR_SAMPLES.forEach((sample) => {
                const url = sample.src;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `ex-sample-thumb${toolState.extractorSampleId === sample.id ? ' is-active' : ''}`;
                btn.title = sample.label;
                btn.setAttribute('aria-label', `Load sample ${sample.label}`);
                btn.innerHTML = `<img src="${url}" alt="${sample.label}" loading="lazy">`;
                btn.addEventListener('click', () => {
                    toolState.extractorSampleId = sample.id;
                    toolState.extractorLabel = sample.label;
                    sourceLabelEl.textContent = sample.label;
                    loadImageUrl(url, sample.label, true);
                });
                samplesRow.appendChild(btn);
            });
        };

        const setActiveIndex = (idx) => {
            toolState.extractorActiveIdx = idx;
            pinsLayer.querySelectorAll('.ex-pin').forEach((el) => {
                el.classList.toggle('is-active', Number(el.dataset.idx) === idx);
            });
            paletteStack.querySelectorAll('.ex-swatch-item').forEach((el) => {
                el.classList.toggle('is-active', Number(el.dataset.idx) === idx);
            });
        };

        const renderPins = () => {
            pinsLayer.innerHTML = '';
            toolState.extractorColors.forEach((col, idx) => {
                const pin = document.createElement('button');
                pin.type = 'button';
                pin.className = `ex-pin${idx === toolState.extractorActiveIdx ? ' is-active' : ''}`;
                pin.dataset.idx = String(idx);
                pin.style.left = `${(col.x * 100).toFixed(2)}%`;
                pin.style.top = `${(col.y * 100).toFixed(2)}%`;
                pin.setAttribute('aria-label', `Color pin ${idx + 1}: ${col.hex}`);
                pin.innerHTML = `<span class="ex-pin-dot" style="background:${col.hex};"></span>`;

                pin.addEventListener('pointerdown', (e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                    pin.classList.add('is-dragging');
                    if (pin.setPointerCapture) {
                        try { pin.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
                    }

                    const onMove = (mv) => {
                        const rect = canvas.getBoundingClientRect();
                        if (!rect.width || !rect.height) return;
                        const nx = Math.min(0.99, Math.max(0.01, (mv.clientX - rect.left) / rect.width));
                        const ny = Math.min(0.99, Math.max(0.01, (mv.clientY - rect.top) / rect.height));
                        const sampled = sampleAtNormalized(nx, ny);
                        if (!sampled) return;
                        col.x = nx;
                        col.y = ny;
                        col.r = sampled.r;
                        col.g = sampled.g;
                        col.b = sampled.b;
                        col.hex = sampled.hex;
                        pin.style.left = `${(nx * 100).toFixed(2)}%`;
                        pin.style.top = `${(ny * 100).toFixed(2)}%`;
                        pin.querySelector('.ex-pin-dot').style.background = sampled.hex;
                        updateSwatchAndDetailsSingle(idx);
                    };

                    const onUp = () => {
                        pin.classList.remove('is-dragging');
                        pin.removeEventListener('pointermove', onMove);
                        pin.removeEventListener('pointerup', onUp);
                        pin.removeEventListener('pointercancel', onUp);
                        syncTopPinState();
                        recordRecentPalette();
                    };

                    pin.addEventListener('pointermove', onMove);
                    pin.addEventListener('pointerup', onUp);
                    pin.addEventListener('pointercancel', onUp);
                });

                pinsLayer.appendChild(pin);
            });
        };

        const renderPaletteStack = () => {
            paletteStack.innerHTML = '';
            toolState.extractorColors.forEach((col, idx) => {
                const ink = getExtractorInk(col.hex);
                const isExpanded = toolState.extractorExpandedIdx === idx;
                const vals = formatExValues(col.r, col.g, col.b);
                const tw = App.RalTailwind.findNearestTailwind(col.r, col.g, col.b);
                const pt = getPantoneMatch(col.r, col.g, col.b);

                const item = document.createElement('div');
                item.className = `ex-swatch-item${idx === toolState.extractorActiveIdx ? ' is-active' : ''}${isExpanded ? ' is-expanded' : ''}`;
                item.dataset.idx = String(idx);
                item.style.background = col.hex;
                item.style.color = ink;
                item.setAttribute('role', 'listitem');

                item.innerHTML = `
                    <div class="ex-swatch-main">
                        <button type="button" class="ex-swatch-hex-btn" data-sw-copy="${idx}" title="Click to copy ${col.hex}">
                            ${col.hex}
                        </button>
                        <div class="ex-swatch-btns">
                            <button type="button" class="ex-swatch-icon-btn" data-sw-copy-icon="${idx}" title="Copy HEX" aria-label="Copy ${col.hex}">
                                ${PK_ICON_COPY}
                            </button>
                            <button type="button" class="ex-swatch-icon-btn ex-swatch-chev" data-sw-expand="${idx}" title="More color info" aria-expanded="${isExpanded}" aria-label="Toggle details for ${col.hex}">
                                ${EX_ICON_CHEVRON}
                            </button>
                        </div>
                    </div>
                    <div class="ex-swatch-drawer">
                        <div class="ex-drawer-grid">
                            <span><strong>RGB</strong> ${vals.rgb}</span>
                            <span><strong>HSL</strong> ${vals.hsl}</span>
                            <span><strong>OKLCH</strong> ${vals.oklch}</span>
                            ${tw ? `<span><strong>Tailwind</strong> ${tw.item.token}</span>` : ''}
                            ${pt ? `<span><strong>Pantone</strong> ${pt.label}</span>` : ''}
                        </div>
                        <div class="ex-drawer-actions">
                            <button type="button" class="ex-drawer-chip" data-sw-inspect="${idx}">Inspect CMYK</button>
                            <button type="button" class="ex-drawer-chip" data-sw-picker="${idx}">Color picker</button>
                            <button type="button" class="ex-drawer-chip" data-sw-pin="${idx}">Pin</button>
                        </div>
                    </div>
                `;

                item.addEventListener('pointerenter', () => setActiveIndex(idx));
                item.addEventListener('click', (e) => {
                    if (e.target.closest('button')) return;
                    handlers.onOpenInspector(makeBridgeFromHex(col.hex, null, state));
                });
                item.querySelector('[data-sw-copy]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                    handlers.onCopy(col.hex, 'HEX');
                });
                const copyIconBtn = item.querySelector('[data-sw-copy-icon]');
                copyIconBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(col.hex, 'HEX');
                    flashCopiedBtn(copyIconBtn);
                });
                item.querySelector('[data-sw-expand]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    toolState.extractorExpandedIdx = isExpanded ? -1 : idx;
                    setActiveIndex(idx);
                    renderPaletteStack();
                });
                item.querySelector('[data-sw-inspect]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onOpenInspector(makeBridgeFromHex(col.hex, null, state));
                });
                item.querySelector('[data-sw-picker]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onOpenTool('picker', { hex: col.hex });
                });
                item.querySelector('[data-sw-pin]').addEventListener('click', (e) => {
                    e.stopPropagation();
                    const cData = makeBridgeFromHex(col.hex, null, state);
                    handlers.onTogglePin(cData);
                    syncTopPinState();
                });

                paletteStack.appendChild(item);
            });
        };

        const renderDetailsSection = () => {
            detailsList.innerHTML = '';
            toolState.extractorColors.forEach((col, idx) => {
                const ink = getExtractorInk(col.hex);
                const vals = formatExValues(col.r, col.g, col.b);
                const tw = App.RalTailwind.findNearestTailwind(col.r, col.g, col.b);
                const pt = getPantoneMatch(col.r, col.g, col.b);

                const row = document.createElement('div');
                row.className = 'ex-match-row';
                row.dataset.idx = String(idx);
                row.innerHTML = `
                    <button type="button" class="ex-match-swatch" style="background:${col.hex};color:${ink};" title="Inspect ${col.hex} details &amp; CMYK">
                        <span class="ex-match-hex">${col.hex}</span>
                        <span class="ex-match-arrow">${EX_ICON_ARROW_UR}</span>
                    </button>

                    <div class="ex-match-values">
                        <div class="ex-kv-row">
                            <span class="ex-kv-label">RGB</span>
                            <span class="ex-kv-val">${vals.rgb}</span>
                            <button type="button" class="ex-mini-copy" data-val="${vals.rgb}" data-lbl="RGB" title="Copy RGB" aria-label="Copy ${vals.rgb}">
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                        <div class="ex-kv-row">
                            <span class="ex-kv-label">HSL</span>
                            <span class="ex-kv-val">${vals.hsl}</span>
                            <button type="button" class="ex-mini-copy" data-val="${vals.hsl}" data-lbl="HSL" title="Copy HSL" aria-label="Copy ${vals.hsl}">
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                        <div class="ex-kv-row">
                            <span class="ex-kv-label">OKLCH</span>
                            <span class="ex-kv-val">${vals.oklch}</span>
                            <button type="button" class="ex-mini-copy" data-val="${vals.oklch}" data-lbl="OKLCH" title="Copy OKLCH" aria-label="Copy ${vals.oklch}">
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                    </div>

                    <div class="ex-match-refs">
                        ${tw ? `
                        <div class="ex-ref-row">
                            <span class="ex-ref-dot" style="background:${tw.item.hex};"></span>
                            <span class="ex-ref-system">Tailwind</span>
                            <span class="ex-ref-name">${tw.item.token}</span>
                            <button type="button" class="ex-mini-copy" data-val="${tw.item.token}" data-lbl="Tailwind" title="Copy Tailwind token" aria-label="Copy ${tw.item.token}">
                                ${PK_ICON_COPY}
                            </button>
                            <button type="button" class="ex-mini-link" data-go-tw="${tw.item.token}" title="Open Tailwind colors" aria-label="View ${tw.item.token} in Tailwind">
                                ${EX_ICON_ARROW_R}
                            </button>
                        </div>` : ''}
                        ${pt ? `
                        <div class="ex-ref-row">
                            <span class="ex-ref-dot" style="background:${pt.hex};"></span>
                            <span class="ex-ref-system">Pantone</span>
                            <span class="ex-ref-name">${pt.label}</span>
                            <button type="button" class="ex-mini-link" data-go-pt="${pt.code}" title="Open in PT Colors" aria-label="View ${pt.label} in PT Colors">
                                ${EX_ICON_ARROW_R}
                            </button>
                        </div>` : ''}
                    </div>
                `;

                row.querySelector('.ex-match-swatch').addEventListener('click', () => {
                    handlers.onOpenInspector(makeBridgeFromHex(col.hex, null, state));
                });
                row.querySelectorAll('.ex-mini-copy').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        handlers.onCopy(btn.dataset.val, btn.dataset.lbl);
                        flashCopiedBtn(btn);
                    });
                });
                const twLink = row.querySelector('[data-go-tw]');
                if (twLink) {
                    twLink.addEventListener('click', () => {
                        handlers.onOpenTool('tailwind', { q: twLink.dataset.goTw });
                    });
                }
                const ptLink = row.querySelector('[data-go-pt]');
                if (ptLink) {
                    ptLink.addEventListener('click', () => {
                        handlers.onOpenTool('pt', { source: 'graphic', code: ptLink.dataset.goPt });
                    });
                }

                detailsList.appendChild(row);
            });
        };

        // Fast live update when dragging a pin without tearing down the pin element itself
        const updateSwatchAndDetailsSingle = (idx) => {
            const col = toolState.extractorColors[idx];
            if (!col) return;
            const ink = getExtractorInk(col.hex);
            const vals = formatExValues(col.r, col.g, col.b);
            const tw = App.RalTailwind.findNearestTailwind(col.r, col.g, col.b);
            const pt = getPantoneMatch(col.r, col.g, col.b);

            const sw = paletteStack.querySelector(`.ex-swatch-item[data-idx="${idx}"]`);
            if (sw) {
                sw.style.background = col.hex;
                sw.style.color = ink;
                const hb = sw.querySelector('.ex-swatch-hex-btn');
                if (hb) {
                    hb.textContent = col.hex;
                    hb.title = `Click to copy ${col.hex}`;
                }
                const dg = sw.querySelector('.ex-drawer-grid');
                if (dg) {
                    dg.innerHTML = `
                        <span><strong>RGB</strong> ${vals.rgb}</span>
                        <span><strong>HSL</strong> ${vals.hsl}</span>
                        <span><strong>OKLCH</strong> ${vals.oklch}</span>
                        ${tw ? `<span><strong>Tailwind</strong> ${tw.item.token}</span>` : ''}
                        ${pt ? `<span><strong>Pantone</strong> ${pt.label}</span>` : ''}
                    `;
                }
            }

            const dr = detailsList.querySelector(`.ex-match-row[data-idx="${idx}"]`);
            if (dr) {
                const ms = dr.querySelector('.ex-match-swatch');
                if (ms) {
                    ms.style.background = col.hex;
                    ms.style.color = ink;
                    const mh = ms.querySelector('.ex-match-hex');
                    if (mh) mh.textContent = col.hex;
                }
                const kvs = dr.querySelectorAll('.ex-kv-row');
                const keys = [
                    { v: vals.rgb, l: 'RGB' },
                    { v: vals.hsl, l: 'HSL' },
                    { v: vals.oklch, l: 'OKLCH' }
                ];
                kvs.forEach((kv, i) => {
                    const ve = kv.querySelector('.ex-kv-val');
                    const ce = kv.querySelector('.ex-mini-copy');
                    if (ve) ve.textContent = keys[i].v;
                    if (ce) ce.dataset.val = keys[i].v;
                });
                const refs = dr.querySelector('.ex-match-refs');
                if (refs) {
                    refs.innerHTML = `
                        ${tw ? `
                        <div class="ex-ref-row">
                            <span class="ex-ref-dot" style="background:${tw.item.hex};"></span>
                            <span class="ex-ref-system">Tailwind</span>
                            <span class="ex-ref-name">${tw.item.token}</span>
                            <button type="button" class="ex-mini-copy" data-val="${tw.item.token}" data-lbl="Tailwind" title="Copy Tailwind token" aria-label="Copy ${tw.item.token}">
                                ${PK_ICON_COPY}
                            </button>
                            <button type="button" class="ex-mini-link" data-go-tw="${tw.item.token}" title="Open Tailwind colors" aria-label="View ${tw.item.token} in Tailwind">
                                ${EX_ICON_ARROW_R}
                            </button>
                        </div>` : ''}
                        ${pt ? `
                        <div class="ex-ref-row">
                            <span class="ex-ref-dot" style="background:${pt.hex};"></span>
                            <span class="ex-ref-system">Pantone</span>
                            <span class="ex-ref-name">${pt.label}</span>
                            <button type="button" class="ex-mini-link" data-go-pt="${pt.code}" title="Open in PT Colors" aria-label="View ${pt.label} in PT Colors">
                                ${EX_ICON_ARROW_R}
                            </button>
                        </div>` : ''}
                    `;
                    refs.querySelectorAll('.ex-mini-copy').forEach((btn) => {
                        btn.addEventListener('click', () => {
                            handlers.onCopy(btn.dataset.val, btn.dataset.lbl);
                            flashCopiedBtn(btn);
                        });
                    });
                    const twL = refs.querySelector('[data-go-tw]');
                    if (twL) twL.addEventListener('click', () => handlers.onOpenTool('tailwind', { q: twL.dataset.goTw }));
                    const ptL = refs.querySelector('[data-go-pt]');
                    if (ptL) ptL.addEventListener('click', () => handlers.onOpenTool('pt', { source: 'graphic', code: ptL.dataset.goPt }));
                }
            }
        };

        const renderAllPanels = () => {
            renderPins();
            renderPaletteStack();
            renderDetailsSection();
            renderSamplesStrip();
            syncTopPinState();
        };

        const drawImageToCanvas = (img) => {
            const maxW = 960;
            const natW = img.naturalWidth || img.width || 960;
            const natH = img.naturalHeight || img.height || 640;
            const scale = Math.min(1, maxW / natW);
            canvas.width = Math.max(16, Math.round(natW * scale));
            canvas.height = Math.max(16, Math.round(natH * scale));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const isTall = natH > natW * 0.95;
            const frame = canvas.parentElement;
            if (frame) frame.classList.toggle('is-portrait', isTall);
        };

        const loadImageUrl = (url, label, forceReextract) => {
            const img = new Image();
            img.onload = () => {
                currentImg = img;
                toolState.extractorPreviewUrl = url;
                if (label) {
                    toolState.extractorLabel = label;
                    sourceLabelEl.textContent = label;
                }
                drawImageToCanvas(img);
                if (forceReextract || !toolState.extractorColors.length) {
                    toolState.extractorColors = extractDominantColorsWithPins(img, toolState.extractorCount);
                    toolState.extractorActiveIdx = 0;
                    toolState.extractorExpandedIdx = -1;
                    recordRecentPalette();
                }
                renderAllPanels();
            };
            img.src = url;
        };

        const handleFile = (file) => {
            if (!file || !file.type || !file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                toolState.extractorSampleId = '';
                const cleanName = (file.name || 'Pasted image').replace(/\.[^.]+$/, '');
                loadImageUrl(ev.target.result, cleanName, true);
            };
            reader.readAsDataURL(file);
        };

        // Clicking anywhere on the canvas moves the active pin & picks that exact pixel
        canvas.addEventListener('click', (e) => {
            if (!toolState.extractorColors.length) return;
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = Math.min(0.99, Math.max(0.01, (e.clientX - rect.left) / rect.width));
            const ny = Math.min(0.99, Math.max(0.01, (e.clientY - rect.top) / rect.height));
            const sampled = sampleAtNormalized(nx, ny);
            if (!sampled) return;
            const idx = Math.min(toolState.extractorColors.length - 1, Math.max(0, toolState.extractorActiveIdx));
            const col = toolState.extractorColors[idx];
            col.x = nx;
            col.y = ny;
            col.r = sampled.r;
            col.g = sampled.g;
            col.b = sampled.b;
            col.hex = sampled.hex;
            const pin = pinsLayer.querySelector(`.ex-pin[data-idx="${idx}"]`);
            if (pin) {
                pin.style.left = `${(nx * 100).toFixed(2)}%`;
                pin.style.top = `${(ny * 100).toFixed(2)}%`;
                pin.querySelector('.ex-pin-dot').style.background = sampled.hex;
            }
            updateSwatchAndDetailsSingle(idx);
            syncTopPinState();
            recordRecentPalette();
        });

        // Navigation / topbar actions
        document.getElementById('exBackAllTools').addEventListener('click', () => {
            handlers.onOpenTool('all');
        });

        pinTopBtn.addEventListener('click', () => {
            if (!toolState.extractorColors.length) return;
            const allPinned = toolState.extractorColors.every((x) => {
                const rgb12 = hex8ToRgb12(x.hex);
                return App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            });
            toolState.extractorColors.forEach((x) => {
                const cData = makeBridgeFromHex(x.hex, null, state);
                const isP = App.State.isPinned(cData.r12, cData.g12, cData.b12);
                if (allPinned && isP) handlers.onTogglePin(cData);
                else if (!allPinned && !isP) handlers.onTogglePin(cData);
            });
            syncTopPinState();
        });

        recentMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = !recentPopover.classList.contains('hidden');
            recentPopover.classList.toggle('hidden', isOpen);
            recentMenuBtn.setAttribute('aria-expanded', String(!isOpen));
        });
        document.getElementById('exClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.extractorRecent = [];
            saveExtractorRecent([]);
            renderRecentPopover();
        });
        document.addEventListener('click', (e) => {
            if (!recentPopover.isConnected) return;
            if (!recentPopover.contains(e.target) && !recentMenuBtn.contains(e.target)) {
                recentPopover.classList.add('hidden');
                recentMenuBtn.setAttribute('aria-expanded', 'false');
            }
        });

        // Upload & Reset
        document.getElementById('exUploadBtn').addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
            e.target.value = '';
        });

        document.getElementById('exResetBtn').addEventListener('click', () => {
            if (!currentImg) return;
            toolState.extractorColors = extractDominantColorsWithPins(currentImg, toolState.extractorCount);
            toolState.extractorActiveIdx = 0;
            toolState.extractorExpandedIdx = -1;
            renderAllPanels();
            recordRecentPalette();
        });

        // Hide / Show pins
        togglePinsBtn.addEventListener('click', () => {
            toolState.extractorPinsVisible = !toolState.extractorPinsVisible;
            pinsLayer.classList.toggle('is-hidden', !toolState.extractorPinsVisible);
            togglePinsLabel.textContent = toolState.extractorPinsVisible ? 'Hide pins' : 'Show pins';
        });

        // Slider count (2..10)
        updateRangeFill();
        countRange.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10) || 5;
            toolState.extractorCount = val;
            countValEl.textContent = String(val);
            updateRangeFill();
            if (currentImg) {
                toolState.extractorColors = extractDominantColorsWithPins(currentImg, val);
                toolState.extractorActiveIdx = 0;
                toolState.extractorExpandedIdx = -1;
                renderAllPanels();
            }
        });
        countRange.addEventListener('change', () => {
            recordRecentPalette();
        });

        // Copy HEX list & Open palette
        const copyHexListBtn = document.getElementById('exCopyHexListBtn');
        copyHexListBtn.addEventListener('click', () => {
            if (!toolState.extractorColors.length) return;
            const list = toolState.extractorColors.map((x) => x.hex).join('\n');
            handlers.onCopy(list, 'HEX list');
        });

        document.getElementById('exOpenPaletteBtn').addEventListener('click', () => {
            if (!toolState.extractorColors.length) return;
            const cols = toolState.extractorColors.map((x) => x.hex.replace(/^#/, '')).join(',');
            handlers.onOpenTool('palette-gen', { colors: cols });
        });

        // Drag & drop directly onto stage
        stage.addEventListener('dragover', (e) => {
            e.preventDefault();
            stage.classList.add('is-dragover');
        });
        stage.addEventListener('dragleave', (e) => {
            if (!stage.contains(e.relatedTarget)) {
                stage.classList.remove('is-dragover');
            }
        });
        stage.addEventListener('drop', (e) => {
            e.preventDefault();
            stage.classList.remove('is-dragover');
            const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (f) handleFile(f);
        });

        // Global Ctrl+V / Cmd+V paste support (single clean listener)
        exActivePasteCallback = (e) => {
            if (!stage.isConnected) return;
            const items = (e.clipboardData && e.clipboardData.items) || [];
            for (let i = 0; i < items.length; i++) {
                if (items[i].type && items[i].type.startsWith('image/')) {
                    const f = items[i].getAsFile();
                    if (f) {
                        e.preventDefault();
                        handleFile(f);
                        return;
                    }
                }
            }
        };
        if (!exPasteListenerBound) {
            document.addEventListener('paste', (e) => {
                if (typeof exActivePasteCallback === 'function') exActivePasteCallback(e);
            });
            exPasteListenerBound = true;
        }

        // Initial load
        renderRecentPopover();
        if (!toolState.extractorPreviewUrl) {
            const first = EXTRACTOR_SAMPLES[0];
            toolState.extractorSampleId = first.id;
            loadImageUrl(first.src, first.label, true);
        } else {
            loadImageUrl(toolState.extractorPreviewUrl, toolState.extractorLabel, !toolState.extractorColors.length);
        }
    }

    // =========================================================================
    // 6. COLOR CONVERTER HUB (LƯỚI 3 CỘT GIỐNG ẢNH MẪU 2 + BÀN CHUYỂN ĐỔI LIVE)
    // =========================================================================
    function parseAnyCssColorToRgb8(raw) {
        const s = String(raw || '').trim();
        if (!s) return null;
        const hx = hexToRgb8(s);
        if (hx) return hx;

        const cmykM = s.match(/^cmyk\s*\(\s*([\d.]+)%?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?[\s,/]+([\d.]+)%?\s*\)$/i);
        if (cmykM) {
            return cmykToRgb8(Number(cmykM[1]), Number(cmykM[2]), Number(cmykM[3]), Number(cmykM[4]));
        }

        try {
            const cvs = document.createElement('canvas');
            cvs.width = 1;
            cvs.height = 1;
            const c = cvs.getContext('2d', { willReadFrequently: true });
            c.fillStyle = '#010203';
            const sentinel = c.fillStyle;
            c.fillStyle = s;
            if (c.fillStyle === sentinel && s.toLowerCase() !== '#010203' && s.toLowerCase() !== 'rgb(1, 2, 3)') {
                c.fillStyle = '#040506';
                const s2 = c.fillStyle;
                c.fillStyle = s;
                if (c.fillStyle === s2) return null;
            }
            c.fillRect(0, 0, 1, 1);
            const d = c.getImageData(0, 0, 1, 1).data;
            return { r: d[0], g: d[1], b: d[2] };
        } catch (err) {
            return null;
        }
    }

    function buildReceiptBarcodeSvg(hex) {
        const seedStr = String(hex || '#3A8766').replace(/^#/, '');
        let seed = parseInt(seedStr, 16) || 3835750;
        let x = 0;
        let bars = '';
        for (let i = 0; i < 36; i++) {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            const w = ((seed >>> 28) % 3) + 1;
            const draw = ((seed >>> 24) % 2) === 0 || i === 0 || i === 35 || i === 18;
            if (draw) {
                bars += `<rect x="${x}" y="0" width="${w}" height="28" fill="#18181B"/>`;
            }
            x += w + (((seed >>> 20) % 2) + 1);
            if (x > 122) break;
        }
        return `<svg viewBox="0 0 ${Math.max(100, x)} 28" height="28" aria-hidden="true">${bars}</svg>`;
    }

    const CV_CHIPS = [
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    const H2R_PRESETS = ['#2563EB', '#EF4444', '#22C55E', '#F59E0B', '#A855F7', '#EC4899', '#0F172A', '#FFFFFF'];

    const H2R_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    const H2R_TITLE_ARROW = `<span class="h2r-title-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h18m-7 7 7-7-7-7"></path></svg></span>`;

    const H2R_ICON_SHUFFLE = `
        <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 4l3 3-3 3"/>
            <path d="M18 14l3 3-3 3"/>
            <path d="M3 7h3c2.5 0 4.5 2 6 5s3.5 5 6 5h3"/>
            <path d="M3 17h3c1.8 0 3.2-1 4.4-2.5"/>
            <path d="M13.6 9.5C14.8 8 16.2 7 18 7h3"/>
        </svg>`;

    const R2H_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    function renderHexToRgbStudio(mount, state, handlers) {
        renderRgbHexStudio(mount, state, handlers, 'hex-to-rgb');
    }

    function renderRgbToHexStudio(mount, state, handlers) {
        renderRgbHexStudio(mount, state, handlers, 'rgb-to-hex');
    }

    function renderRgbHexStudio(mount, state, handlers, mode) {
        const isRgbToHex = mode === 'rgb-to-hex';
        const chips = isRgbToHex ? R2H_CHIPS : H2R_CHIPS;
        const crumbLabel = isRgbToHex ? 'RGB to HEX' : 'HEX to RGB';
        const titleLeft = isRgbToHex ? 'RGB' : 'HEX';
        const titleRight = isRgbToHex ? 'HEX' : 'RGB';

        const hexFieldHtml = `
            <div class="h2r-field-group">
                <label for="h2rHexInput" class="h2r-field-label">HEX Color</label>
                <div class="h2r-field-box">
                    <button id="h2rSwatchBtn" type="button" class="h2r-swatch-trigger" title="Pick color" aria-label="Open color picker"></button>
                    <input id="h2rHexInput" type="text" class="h2r-text-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="HEX Color">
                    <button id="h2rCopyHexBtn" type="button" class="h2r-inline-copy">
                        <span>${isRgbToHex ? 'Copy result' : 'Copy input'}</span>
                        ${PK_ICON_COPY}
                    </button>
                </div>
            </div>`;

        const rgbFieldHtml = `
            <div class="h2r-field-group">
                <label for="h2rRgbInput" class="h2r-field-label">RGB Color</label>
                <div class="h2r-field-box">
                    <input id="h2rRgbInput" type="text" class="h2r-text-input" spellcheck="false" autocomplete="off" aria-label="RGB Color">
                    <button id="h2rCopyRgbBtn" type="button" class="h2r-inline-copy">
                        <span>${isRgbToHex ? 'Copy input' : 'Copy result'}</span>
                        ${PK_ICON_COPY}
                    </button>
                </div>
            </div>`;

        const outputCardsHtml = isRgbToHex
            ? `
                <button id="h2rOutClassic" type="button" class="h2r-out-card" title="Copy HEX (#RRGGBB)">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">HEX (#RRGGBB)</span>
                        <strong id="h2rOutClassicVal" class="h2r-out-val">#FF4821</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2rOutModern" type="button" class="h2r-out-card" title="Copy Raw Hex">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Raw Hex</span>
                        <strong id="h2rOutModernVal" class="h2r-out-val">FF4821</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2rOutValues" type="button" class="h2r-out-card" title="Copy Lowercase HEX">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Lowercase</span>
                        <strong id="h2rOutValuesVal" class="h2r-out-val">#ff4821</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`
            : `
                <button id="h2rOutClassic" type="button" class="h2r-out-card" title="Copy CSS rgb()">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">CSS rgb()</span>
                        <strong id="h2rOutClassicVal" class="h2r-out-val">rgb(58, 135, 102)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2rOutModern" type="button" class="h2r-out-card" title="Copy Modern CSS">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Modern CSS</span>
                        <strong id="h2rOutModernVal" class="h2r-out-val">rgb(58 135 102)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2rOutValues" type="button" class="h2r-out-card" title="Copy RGB values only">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Values only</span>
                        <strong id="h2rOutValuesVal" class="h2r-out-val">58, 135, 102</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`;

        const guideHtml = isRgbToHex
            ? `
                <h2 id="h2rGuideHeading" class="h2r-guide-title">RGB to HEX Color Converter</h2>
                <p class="h2r-guide-sub">Turn any red, green, and blue (0–255) color value into a clean 6-digit hexadecimal code. Supports <code class="h2r-code-pill">rgb()</code> syntax and raw numbers.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How RGB to HEX conversion works</h3>
                    <p class="h2r-formula-desc">Divide each 0–255 channel integer by 16. The quotient gives the first hex digit and the remainder gives the second hex digit (where 10–15 map to A–F):</p>
                    <pre id="h2rFormulaBox" class="h2r-formula-pre"></pre>
                </div>`
            : `
                <h2 id="h2rGuideHeading" class="h2r-guide-title">HEX to RGB Color Converter</h2>
                <p class="h2r-guide-sub">Convert any hexadecimal color code into exact red, green, and blue (0–255) channel values. Edit either field for instant bidirectional conversion.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How HEX to RGB conversion works</h3>
                    <p class="h2r-formula-desc">A hexadecimal color <code class="h2r-code-pill">#RRGGBB</code> encodes three 8-bit sRGB channels in base-16 (0–9 and A–F). To convert each 2-digit pair <code class="h2r-code-pill">XY</code> into decimal:</p>
                    <pre id="h2rFormulaBox" class="h2r-formula-pre"></pre>
                </div>`;

        const recordH2rRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2rBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">${crumbLabel}</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2rPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2rPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2rRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2rRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2rClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2rRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Main 2-column Studio Grid -->
            <div class="h2r-studio-grid">
                <!-- Left Column: Title + Bidirectional Inputs + Presets + Quick Links -->
                <div class="h2r-left-col">
                    <div class="h2r-title-row">
                        <h1 class="h2r-title">${titleLeft} ${H2R_TITLE_ARROW} ${titleRight}</h1>
                        <button id="h2rRandomBtn" type="button" class="h2r-round-btn" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>
                    <p class="h2r-subtitle">Edit either value or adjust the RGB channels.</p>

                    ${isRgbToHex ? rgbFieldHtml + hexFieldHtml : hexFieldHtml + rgbFieldHtml}

                    <div class="h2r-presets-row" role="list" aria-label="Quick color presets">
                        ${H2R_PRESETS.map((hx) => `
                            <button type="button" class="h2r-preset-dot" style="background:${hx};" data-h2r-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2r-quick-links">
                        <button id="h2rInspectBtn" type="button" class="h2r-quick-link">
                            <span id="h2rInspectLabel">Inspect ${toolState.converterHex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                        <button id="h2rTailwindBtn" type="button" class="h2r-quick-link">
                            <span>Tailwind match</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>

                <!-- Right Column: Single Unified Desk Card (Additive RGB Venn + Faders) -->
                <div class="h2r-desk">
                    <div class="h2r-signal" aria-hidden="true">
                        <div class="h2r-venn-stage">
                            <i id="h2rOrbR" class="h2r-orb h2r-orb-r"></i>
                            <i id="h2rOrbG" class="h2r-orb h2r-orb-g"></i>
                            <i id="h2rOrbB" class="h2r-orb h2r-orb-b"></i>
                        </div>
                        <b class="h2r-venn-tag">RGB</b>
                    </div>

                    <div class="h2r-faders">
                        <label class="h2r-slider-row" for="h2rRangeR">
                            <span class="h2r-sl-name">Red</span>
                            <input id="h2rRangeR" type="range" min="0" max="255" step="1" class="h2r-range h2r-range-r" aria-label="Red">
                            <output id="h2rValR" class="h2r-sl-val">58</output>
                        </label>
                        <label class="h2r-slider-row" for="h2rRangeG">
                            <span class="h2r-sl-name">Green</span>
                            <input id="h2rRangeG" type="range" min="0" max="255" step="1" class="h2r-range h2r-range-g" aria-label="Green">
                            <output id="h2rValG" class="h2r-sl-val">135</output>
                        </label>
                        <label class="h2r-slider-row" for="h2rRangeB">
                            <span class="h2r-sl-name">Blue</span>
                            <input id="h2rRangeB" type="range" min="0" max="255" step="1" class="h2r-range h2r-range-b" aria-label="Blue">
                            <output id="h2rValB" class="h2r-sl-val">102</output>
                        </label>
                    </div>
                </div>
            </div>

            <!-- Stats Strip -->
            <div class="h2r-stats-row">
                <span id="h2rStatsSwatch" class="h2r-stats-swatch" aria-hidden="true"></span>
                <span id="h2rStatL" class="h2r-stat-item">Lightness 57%</span>
                <span id="h2rStatC" class="h2r-stat-item">Chroma 0.093</span>
                <span id="h2rStatH" class="h2r-stat-item">Hue 162.8°</span>
                <span id="h2rStatInk" class="h2r-stat-item">Ink estimate 128%</span>
            </div>

            <!-- 3 Output Copy Cards -->
            <div class="h2r-outputs-grid">
                ${outputCardsHtml}
            </div>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2rMoreHeading">
                <h2 id="h2rMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2rMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2rMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${chips.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2r-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- How conversion works -->
            <section class="h2r-guide-section" aria-labelledby="h2rGuideHeading">
                ${guideHtml}
            </section>
        `;

        const swatchBtn = document.getElementById('h2rSwatchBtn');
        const hexInput = document.getElementById('h2rHexInput');
        const rgbInput = document.getElementById('h2rRgbInput');
        const rangeR = document.getElementById('h2rRangeR');
        const rangeG = document.getElementById('h2rRangeG');
        const rangeB = document.getElementById('h2rRangeB');
        const valR = document.getElementById('h2rValR');
        const valG = document.getElementById('h2rValG');
        const valB = document.getElementById('h2rValB');
        const orbR = document.getElementById('h2rOrbR');
        const orbG = document.getElementById('h2rOrbG');
        const orbB = document.getElementById('h2rOrbB');
        const statsSwatch = document.getElementById('h2rStatsSwatch');
        const statL = document.getElementById('h2rStatL');
        const statC = document.getElementById('h2rStatC');
        const statH = document.getElementById('h2rStatH');
        const statInk = document.getElementById('h2rStatInk');
        const outClassicVal = document.getElementById('h2rOutClassicVal');
        const outModernVal = document.getElementById('h2rOutModernVal');
        const outValuesVal = document.getElementById('h2rOutValuesVal');
        const inspectLabel = document.getElementById('h2rInspectLabel');
        const moreDot = document.getElementById('h2rMoreDot');
        const moreHex = document.getElementById('h2rMoreHex');
        const formulaBox = document.getElementById('h2rFormulaBox');
        const pinTopBtn = document.getElementById('h2rPinTopBtn');
        const pinTopLabel = document.getElementById('h2rPinTopLabel');
        const recentBtn = document.getElementById('h2rRecentBtn');
        const recentPop = document.getElementById('h2rRecentPopover');
        const recentList = document.getElementById('h2rRecentList');

        let rafId = 0;

        const flashEl = (el) => {
            if (!el) return;
            const orig = el.innerHTML;
            el.innerHTML = PK_ICON_CHECK;
            el.classList.add('is-copied');
            clearTimeout(el._t);
            el._t = setTimeout(() => { el.innerHTML = orig; el.classList.remove('is-copied'); }, 900);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    updateUI(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const parseRgbText = (raw) => {
            const m = String(raw || '').trim().match(/^(?:rgb\s*\(\s*)?(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/i);
            if (!m) return null;
            const cl = (v) => Math.min(255, Math.max(0, Number(v)));
            return { r: cl(m[1]), g: cl(m[2]), b: cl(m[3]) };
        };

        const updateUI = (skipTarget) => {
            const hex = toolState.converterHex.toUpperCase();
            const rgb = toolState.converterRgb;
            const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const cmyk = rgb8ToCmyk(rgb.r, rgb.g, rgb.b);
            const inkTotal = cmyk.c + cmyk.m + cmyk.y + cmyk.k;

            const classicStr = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
            const modernStr = `rgb(${rgb.r} ${rgb.g} ${rgb.b})`;
            const valuesStr = `${rgb.r}, ${rgb.g}, ${rgb.b}`;
            const rawHex = hex.replace(/^#/, '');
            const lowerHex = hex.toLowerCase();

            swatchBtn.style.background = hex;
            if (skipTarget !== 'hex' && document.activeElement !== hexInput) hexInput.value = hex;
            if (skipTarget !== 'rgb' && document.activeElement !== rgbInput) rgbInput.value = classicStr;

            rangeR.value = String(rgb.r);
            rangeG.value = String(rgb.g);
            rangeB.value = String(rgb.b);
            valR.textContent = String(rgb.r);
            valG.textContent = String(rgb.g);
            valB.textContent = String(rgb.b);

            // True additive RGB light orbs: pure rgb(R,0,0), rgb(0,G,0), rgb(0,0,B) with screen blend
            orbR.style.background = `rgb(${rgb.r}, 0, 0)`;
            orbG.style.background = `rgb(0, ${rgb.g}, 0)`;
            orbB.style.background = `rgb(0, 0, ${rgb.b})`;

            statsSwatch.style.background = hex;
            statL.textContent = `Lightness ${Math.round(ok.L * 100)}%`;
            statC.textContent = `Chroma ${ok.C.toFixed(3)}`;
            statH.textContent = `Hue ${ok.H.toFixed(1)}°`;
            statInk.textContent = `Ink estimate ${inkTotal}%`;

            if (isRgbToHex) {
                outClassicVal.textContent = hex;
                outModernVal.textContent = rawHex;
                outValuesVal.textContent = lowerHex;
            } else {
                outClassicVal.textContent = classicStr;
                outModernVal.textContent = modernStr;
                outValuesVal.textContent = valuesStr;
            }
            inspectLabel.textContent = `Inspect ${hex}`;
            moreDot.style.background = hex;
            moreHex.textContent = hex;

            mount.querySelectorAll('[data-h2r-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2rPreset.toUpperCase() === hex);
            });

            // Live conversion formula
            const clean = rawHex;
            if (isRgbToHex) {
                const pair = (v) => `${v} = ${Math.floor(v / 16)}×16+${v % 16} (${v.toString(16).toUpperCase().padStart(2, '0')})`;
                formulaBox.textContent = [
                    "hex(channel) = channel.toString(16).padStart(2, '0')",
                    "HEX = '#' + hex(R) + hex(G) + hex(B)",
                    `Example: ${classicStr} → ${pair(rgb.r)}, ${pair(rgb.g)}, ${pair(rgb.b)} → ${hex}`
                ].join('\n');
            } else {
                const d = clean.split('').map((ch) => parseInt(ch, 16));
                formulaBox.textContent = [
                    'R = (digit₁ × 16) + digit₂',
                    'G = (digit₃ × 16) + digit₄',
                    'B = (digit₅ × 16) + digit₆',
                    `Example: ${hex} → R = ${d[0]}×16 + ${d[1]} = ${rgb.r}, G = ${d[2]}×16 + ${d[3]} = ${rgb.g}, B = ${d[4]}×16 + ${d[5]} = ${rgb.b} → ${classicStr}`
                ].join('\n');
            }

            syncPinBtn();
        };

        const scheduleUpdate = (skipTarget) => {
            if (rafId) return;
            rafId = global.requestAnimationFrame(() => {
                rafId = 0;
                updateUI(skipTarget);
            });
        };

        // Bindings
        document.getElementById('h2rBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2rClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2rRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.45 + Math.random() * 0.48, 0.46 + Math.random() * 0.48);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            recordH2rRecent(hx);
            renderRecentList();
            updateUI(null);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    scheduleUpdate(null);
                },
                (hx) => {
                    recordH2rRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                updateUI('hex');
            }
        });
        hexInput.addEventListener('change', () => {
            recordH2rRecent(toolState.converterHex);
            renderRecentList();
        });

        rgbInput.addEventListener('input', () => {
            const rgb = parseRgbText(rgbInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                updateUI('rgb');
            }
        });
        rgbInput.addEventListener('change', () => {
            recordH2rRecent(toolState.converterHex);
            renderRecentList();
        });

        const onSliderInput = () => {
            const hx = rgb8ToHex(Number(rangeR.value), Number(rangeG.value), Number(rangeB.value));
            syncConverterFromHex(hx);
            scheduleUpdate(null);
        };
        [rangeR, rangeG, rangeB].forEach((sl) => {
            sl.addEventListener('input', onSliderInput);
            sl.addEventListener('change', () => {
                recordH2rRecent(toolState.converterHex);
                renderRecentList();
            });
        });

        mount.querySelectorAll('[data-h2r-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2rPreset;
                syncConverterFromHex(hx);
                recordH2rRecent(hx);
                renderRecentList();
                updateUI(null);
            });
        });

        document.getElementById('h2rCopyHexBtn').addEventListener('click', () => handlers.onCopy(toolState.converterHex, 'HEX'));
        document.getElementById('h2rCopyRgbBtn').addEventListener('click', () => handlers.onCopy(`rgb(${toolState.converterRgb.r}, ${toolState.converterRgb.g}, ${toolState.converterRgb.b})`, 'RGB'));

        document.getElementById('h2rInspectBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(toolState.converterHex, null, state));
        });
        document.getElementById('h2rTailwindBtn').addEventListener('click', () => {
            const tw = App.RalTailwind.findNearestTailwind(toolState.converterRgb.r, toolState.converterRgb.g, toolState.converterRgb.b);
            handlers.onOpenTool('tailwind', tw && tw.item ? { q: tw.item.token } : undefined);
        });

        const outC = document.getElementById('h2rOutClassic');
        const outM = document.getElementById('h2rOutModern');
        const outV = document.getElementById('h2rOutValues');
        outC.addEventListener('click', () => {
            handlers.onCopy(outClassicVal.textContent, isRgbToHex ? 'HEX' : 'CSS rgb()');
            flashEl(outC.querySelector('.h2r-out-copy'));
        });
        outM.addEventListener('click', () => {
            handlers.onCopy(outModernVal.textContent, isRgbToHex ? 'Raw Hex' : 'Modern CSS');
            flashEl(outM.querySelector('.h2r-out-copy'));
        });
        outV.addEventListener('click', () => {
            handlers.onCopy(outValuesVal.textContent, isRgbToHex ? 'Lowercase HEX' : 'RGB values');
            flashEl(outV.querySelector('.h2r-out-copy'));
        });

        mount.querySelectorAll('[data-h2r-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2rChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-pt') {
                    handlers.onOpenTool('hex-to-pantone', { hex: cleanHex });
                } else if (cid === 'hex-to-tw' || cid === 'hex-to-tailwind') {
                    handlers.onOpenTool('hex-to-tailwind', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(null);
    }

    const H2H_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    const HSL2H_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    function renderHexToHslStudio(mount, state, handlers) {
        renderHslHexStudio(mount, state, handlers, 'hex-to-hsl');
    }

    function renderHslToHexStudio(mount, state, handlers) {
        renderHslHexStudio(mount, state, handlers, 'hsl-to-hex');
    }

    function renderHslHexStudio(mount, state, handlers, mode) {
        const isHslToHex = mode === 'hsl-to-hex';
        const chips = isHslToHex ? HSL2H_CHIPS : H2H_CHIPS;
        const crumbLabel = isHslToHex ? 'HSL to HEX' : 'HEX to HSL';
        const titleLeft = isHslToHex ? 'HSL' : 'HEX';
        const titleRight = isHslToHex ? 'HEX' : 'HSL';

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const hslToRgb8 = (h, sPct, lPct) => {
            const rgb12 = hslToRgb12(h, sPct / 100, lPct / 100);
            return {
                r: Math.min(255, Math.max(0, Math.round((rgb12.r12 / 4095) * 255))),
                g: Math.min(255, Math.max(0, Math.round((rgb12.g12 / 4095) * 255))),
                b: Math.min(255, Math.max(0, Math.round((rgb12.b12 / 4095) * 255)))
            };
        };

        const parseHslText = (raw) => {
            const m = String(raw || '').trim().match(/^(?:hsl\s*\(\s*)?(\d{1,3}(?:\.\d+)?)\s*(?:deg)?[\s,]+(\d{1,3}(?:\.\d+)?)\s*%?[\s,]+(\d{1,3}(?:\.\d+)?)\s*%?\s*\)?$/i);
            if (!m) return null;
            const h = ((Math.round(Number(m[1])) % 360) + 360) % 360;
            const s = Math.min(100, Math.max(0, Math.round(Number(m[2]))));
            const l = Math.min(100, Math.max(0, Math.round(Number(m[3]))));
            return { h, s, l };
        };

        const hexFieldHtml = `
            <div class="h2r-field-group">
                <label for="h2hHexInput" class="h2r-field-label">HEX Color</label>
                <div class="h2r-field-box">
                    <button id="h2hSwatchBtn" type="button" class="h2r-swatch-trigger" title="Pick color" aria-label="Open color picker"></button>
                    <input id="h2hHexInput" type="text" class="h2r-text-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="HEX Color">
                    <button id="h2hCopyHexBtn" type="button" class="h2r-inline-copy">
                        <span>${isHslToHex ? 'Copy result' : 'Copy input'}</span>
                        ${PK_ICON_COPY}
                    </button>
                </div>
            </div>`;

        const hslFieldHtml = `
            <div class="h2r-field-group">
                <label for="h2hHslInput" class="h2r-field-label">HSL Color</label>
                <div class="h2r-field-box">
                    <input id="h2hHslInput" type="text" class="h2r-text-input" spellcheck="false" autocomplete="off" aria-label="HSL Color">
                    <button id="h2hCopyHslBtn" type="button" class="h2r-inline-copy">
                        <span>${isHslToHex ? 'Copy input' : 'Copy result'}</span>
                        ${PK_ICON_COPY}
                    </button>
                </div>
            </div>`;

        const outputCardsHtml = isHslToHex
            ? `
                <button id="h2hOutClassic" type="button" class="h2r-out-card" title="Copy HEX (#RRGGBB)">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">HEX (#RRGGBB)</span>
                        <strong id="h2hOutClassicVal" class="h2r-out-val">#8B5CF6</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2hOutModern" type="button" class="h2r-out-card" title="Copy Raw Hex">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Raw Hex</span>
                        <strong id="h2hOutModernVal" class="h2r-out-val">8B5CF6</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2hOutValues" type="button" class="h2r-out-card" title="Copy Lowercase HEX">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Lowercase</span>
                        <strong id="h2hOutValuesVal" class="h2r-out-val">#8b5cf6</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`
            : `
                <button id="h2hOutClassic" type="button" class="h2r-out-card" title="Copy CSS hsl()">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">CSS hsl()</span>
                        <strong id="h2hOutClassicVal" class="h2r-out-val">hsl(240, 15%, 43%)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2hOutModern" type="button" class="h2r-out-card" title="Copy Modern CSS">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Modern CSS</span>
                        <strong id="h2hOutModernVal" class="h2r-out-val">hsl(240 15% 43%)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2hOutValues" type="button" class="h2r-out-card" title="Copy HSL values only">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Values only</span>
                        <strong id="h2hOutValuesVal" class="h2r-out-val">240, 15%, 43%</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`;

        const guideHtml = isHslToHex
            ? `
                <h2 id="h2hGuideHeading" class="h2r-guide-title">HSL to HEX Color Converter</h2>
                <p class="h2r-guide-sub">Convert Hue (0–360°), Saturation (0–100%), and Lightness (0–100%) values directly into exact 6-digit hexadecimal sRGB codes for CSS and design systems.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How HSL to HEX conversion works</h3>
                    <p class="h2r-formula-desc">Normalize saturation and lightness to <code class="h2r-code-pill">[0, 1]</code> (<code class="h2r-code-pill">s = S/100</code>, <code class="h2r-code-pill">l = L/100</code>), compute chroma <code class="h2r-code-pill">C = (1 - |2l - 1|) × s</code>, intermediate <code class="h2r-code-pill">X = C × (1 - |(H/60) mod 2 - 1|)</code>, and offset <code class="h2r-code-pill">m = l - C/2</code>:</p>
                    <pre class="h2r-formula-pre">Select (r', g', b') by 60° hue sector (e.g. [0°,60°) → (C, X, 0), [240°,300°) → (X, 0, C))
R, G, B = round((r' + m) × 255), round((g' + m) × 255), round((b' + m) × 255)
HEX     = "#" + pad2(R.toString(16)) + pad2(G.toString(16)) + pad2(B.toString(16))</pre>
                </div>`
            : `
                <h2 id="h2hGuideHeading" class="h2r-guide-title">HEX to HSL Color Converter</h2>
                <p class="h2r-guide-sub">Convert any hexadecimal color into intuitive Hue (0–360°), Saturation (0–100%), and Lightness (0–100%) values for CSS theming.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How HEX to HSL conversion works</h3>
                    <p class="h2r-formula-desc">First normalize the RGB channels from HEX into the <code class="h2r-code-pill">[0, 1]</code> range ( <code class="h2r-code-pill">r' = R/255</code> , <code class="h2r-code-pill">g' = G/255</code> , <code class="h2r-code-pill">b' = B/255</code> ), let <code class="h2r-code-pill">Cmax = max(r', g', b')</code> , <code class="h2r-code-pill">Cmin = min(r', g', b')</code> , and <code class="h2r-code-pill">Δ = Cmax - Cmin</code> :</p>
                    <pre class="h2r-formula-pre">L = (Cmax + Cmin) / 2
S = Δ === 0 ? 0 : Δ / (1 - |2L - 1|)
H = 60° × ((g' - b') / Δ mod 6) when Cmax = r' (rotated by +120° for g', +240° for b')</pre>
                </div>`;

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2hBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">${crumbLabel}</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2hPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2hPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2hRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2hRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2hClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2hRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="h2r-studio-grid">
                <!-- Left Column -->
                <div class="h2r-left-col">
                    <div class="h2r-title-row">
                        <h1 class="h2r-title">${titleLeft} ${H2R_TITLE_ARROW} ${titleRight}</h1>
                        <button id="h2hRandomBtn" type="button" class="h2r-round-btn" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>
                    <p class="h2r-subtitle">Edit either value or adjust the HSL channels.</p>

                    ${isHslToHex ? hslFieldHtml + hexFieldHtml : hexFieldHtml + hslFieldHtml}

                    <div class="h2r-presets-row" role="list" aria-label="Quick color presets">
                        ${H2R_PRESETS.map((hx) => `
                            <button type="button" class="h2r-preset-dot" style="background:${hx};" data-h2h-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2r-quick-links">
                        <button id="h2hInspectBtn" type="button" class="h2r-quick-link">
                            <span id="h2hInspectLabel">Inspect ${toolState.converterHex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                        <button id="h2hTailwindBtn" type="button" class="h2r-quick-link">
                            <span>Tailwind match</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>

                <!-- Right Column: Unified Desk Card (HSL Hue Wheel + Sliders) -->
                <div class="h2r-desk">
                    <div class="h2r-signal hsl-signal">
                        <div id="h2hWheel" class="hsl-wheel-stage" role="slider" aria-label="Hue wheel" aria-valuemin="0" aria-valuemax="360">
                            <div class="hsl-wheel-ring"></div>
                            <div id="h2hWheelCenter" class="hsl-wheel-center"></div>
                            <i id="h2hWheelDot" class="hsl-wheel-dot"></i>
                        </div>
                        <b class="h2r-venn-tag hsl-tag">HSL</b>
                    </div>

                    <div class="h2r-faders">
                        <label class="h2r-slider-row hsl-slider-row" for="h2hRangeH">
                            <span class="h2r-sl-name">Hue</span>
                            <input id="h2hRangeH" type="range" min="0" max="360" step="1" class="h2r-range hsl-range-h" aria-label="Hue">
                            <output id="h2hValH" class="h2r-sl-val">240°</output>
                        </label>
                        <label class="h2r-slider-row hsl-slider-row" for="h2hRangeS">
                            <span class="h2r-sl-name">Saturation</span>
                            <input id="h2hRangeS" type="range" min="0" max="100" step="1" class="h2r-range hsl-range-s" aria-label="Saturation">
                            <output id="h2hValS" class="h2r-sl-val">15%</output>
                        </label>
                        <label class="h2r-slider-row hsl-slider-row" for="h2hRangeL">
                            <span class="h2r-sl-name">Lightness</span>
                            <input id="h2hRangeL" type="range" min="0" max="100" step="1" class="h2r-range hsl-range-l" aria-label="Lightness">
                            <output id="h2hValL" class="h2r-sl-val">43%</output>
                        </label>
                    </div>
                </div>
            </div>

            <!-- Stats Strip -->
            <div class="h2r-stats-row">
                <span id="h2hStatsSwatch" class="h2r-stats-swatch" aria-hidden="true"></span>
                <span id="h2hStatL" class="h2r-stat-item">Lightness 49%</span>
                <span id="h2hStatC" class="h2r-stat-item">Chroma 0.053</span>
                <span id="h2hStatH" class="h2r-stat-item">Hue 284.3°</span>
                <span id="h2hStatInk" class="h2r-stat-item">Ink estimate 103%</span>
            </div>

            <!-- 3 Output Copy Cards -->
            <div class="h2r-outputs-grid">
                ${outputCardsHtml}
            </div>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2hMoreHeading">
                <h2 id="h2hMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2hMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2hMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${chips.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2h-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- Guide & Formula Card -->
            <section class="h2r-guide-section" aria-labelledby="h2hGuideHeading">
                ${guideHtml}
            </section>
        `;

        const swatchBtn = document.getElementById('h2hSwatchBtn');
        const hexInput = document.getElementById('h2hHexInput');
        const hslInput = document.getElementById('h2hHslInput');
        const rangeH = document.getElementById('h2hRangeH');
        const rangeS = document.getElementById('h2hRangeS');
        const rangeL = document.getElementById('h2hRangeL');
        const valH = document.getElementById('h2hValH');
        const valS = document.getElementById('h2hValS');
        const valL = document.getElementById('h2hValL');
        const wheel = document.getElementById('h2hWheel');
        const wheelCenter = document.getElementById('h2hWheelCenter');
        const wheelDot = document.getElementById('h2hWheelDot');
        const statsSwatch = document.getElementById('h2hStatsSwatch');
        const statL = document.getElementById('h2hStatL');
        const statC = document.getElementById('h2hStatC');
        const statH = document.getElementById('h2hStatH');
        const statInk = document.getElementById('h2hStatInk');
        const outClassicVal = document.getElementById('h2hOutClassicVal');
        const outModernVal = document.getElementById('h2hOutModernVal');
        const outValuesVal = document.getElementById('h2hOutValuesVal');
        const inspectLabel = document.getElementById('h2hInspectLabel');
        const moreDot = document.getElementById('h2hMoreDot');
        const moreHex = document.getElementById('h2hMoreHex');
        const pinTopBtn = document.getElementById('h2hPinTopBtn');
        const pinTopLabel = document.getElementById('h2hPinTopLabel');
        const recentBtn = document.getElementById('h2hRecentBtn');
        const recentPop = document.getElementById('h2hRecentPopover');
        const recentList = document.getElementById('h2hRecentList');

        let rafId = 0;

        const flashEl = (el) => {
            if (!el) return;
            const orig = el.innerHTML;
            el.innerHTML = PK_ICON_CHECK;
            el.classList.add('is-copied');
            clearTimeout(el._t);
            el._t = setTimeout(() => { el.innerHTML = orig; el.classList.remove('is-copied'); }, 900);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    updateUI(null);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const updateUI = (skipTarget) => {
            const hex = toolState.converterHex.toUpperCase();
            const rgb = toolState.converterRgb;
            const hsl = toolState.converterHsl;
            const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const cmyk = rgb8ToCmyk(rgb.r, rgb.g, rgb.b);
            const inkTotal = cmyk.c + cmyk.m + cmyk.y + cmyk.k;

            const classicStr = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
            const modernStr = `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`;
            const valuesStr = `${hsl.h}, ${hsl.s}%, ${hsl.l}%`;

            swatchBtn.style.background = hex;
            if (skipTarget !== 'hex' && document.activeElement !== hexInput) hexInput.value = hex;
            if (skipTarget !== 'hsl' && document.activeElement !== hslInput) hslInput.value = classicStr;

            rangeH.value = String(hsl.h);
            rangeS.value = String(hsl.s);
            rangeL.value = String(hsl.l);
            valH.textContent = `${hsl.h}°`;
            valS.textContent = `${hsl.s}%`;
            valL.textContent = `${hsl.l}%`;

            rangeS.style.background = `linear-gradient(to right, hsl(${hsl.h}, 0%, ${hsl.l}%), hsl(${hsl.h}, 100%, ${hsl.l}%))`;
            rangeL.style.background = `linear-gradient(to right, #000000, hsl(${hsl.h}, ${hsl.s}%, 50%), #ffffff)`;

            // Hue wheel dot: 240° at 12 o'clock, rotating clockwise
            const rad = ((hsl.h - 240 - 90) * Math.PI) / 180;
            wheelDot.style.left = `${(172 + 153 * Math.cos(rad)).toFixed(2)}px`;
            wheelDot.style.top = `${(172 + 153 * Math.sin(rad)).toFixed(2)}px`;
            wheelCenter.style.background = hex;
            wheel.setAttribute('aria-valuenow', String(hsl.h));

            statsSwatch.style.background = hex;
            statL.textContent = `Lightness ${Math.round(ok.L * 100)}%`;
            statC.textContent = `Chroma ${ok.C.toFixed(3)}`;
            statH.textContent = `Hue ${ok.H.toFixed(1)}°`;
            statInk.textContent = `Ink estimate ${inkTotal}%`;

            outClassicVal.textContent = isHslToHex ? hex : classicStr;
            outModernVal.textContent = isHslToHex ? hex.slice(1) : modernStr;
            outValuesVal.textContent = isHslToHex ? hex.toLowerCase() : valuesStr;
            inspectLabel.textContent = `Inspect ${hex}`;
            moreDot.style.background = hex;
            moreHex.textContent = hex;

            mount.querySelectorAll('[data-h2h-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2hPreset.toUpperCase() === hex);
            });

            syncPinBtn();
        };

        const applyHsl = (h, s, l, skipTarget) => {
            const hue = ((Math.round(h) % 360) + 360) % 360;
            const sat = Math.min(100, Math.max(0, Math.round(s)));
            const lig = Math.min(100, Math.max(0, Math.round(l)));
            const rgb = hslToRgb8(hue, sat, lig);
            const hex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hex);
            // Preserve user's exact H/S/L so dragging S→0 or L→0/100 keeps hue intact
            toolState.converterHsl = { h: hue, s: sat, l: lig };
            if (skipTarget === 'hsl') {
                updateUI('hsl');
            } else {
                scheduleUpdate(skipTarget);
            }
        };

        const scheduleUpdate = (skipTarget) => {
            if (rafId) return;
            rafId = global.requestAnimationFrame(() => {
                rafId = 0;
                updateUI(skipTarget);
            });
        };

        // Interactive hue wheel pointer drag
        let wheelDragging = false;
        const setHueFromPointer = (ev) => {
            const rect = wheel.getBoundingClientRect();
            const dx = ev.clientX - (rect.left + rect.width / 2);
            const dy = ev.clientY - (rect.top + rect.height / 2);
            const clockDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
            const hue = ((Math.round(clockDeg) + 240) % 360 + 360) % 360;
            applyHsl(hue, toolState.converterHsl.s, toolState.converterHsl.l, null);
        };
        wheel.addEventListener('pointerdown', (e) => {
            wheelDragging = true;
            wheel.setPointerCapture(e.pointerId);
            setHueFromPointer(e);
        });
        wheel.addEventListener('pointermove', (e) => {
            if (!wheelDragging) return;
            setHueFromPointer(e);
        });
        const stopWheelDrag = () => {
            if (!wheelDragging) return;
            wheelDragging = false;
            recordRecent(toolState.converterHex);
            renderRecentList();
        };
        wheel.addEventListener('pointerup', stopWheelDrag);
        wheel.addEventListener('pointercancel', stopWheelDrag);

        // Bindings
        document.getElementById('h2hBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2hClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2hRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const s = 35 + Math.floor(Math.random() * 58);
            const l = 34 + Math.floor(Math.random() * 38);
            const rgb = hslToRgb8(h, s, l);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            toolState.converterHsl = { h, s, l };
            recordRecent(hx);
            renderRecentList();
            updateUI(null);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    scheduleUpdate(null);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                updateUI('hex');
            }
        });
        hexInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        hslInput.addEventListener('input', () => {
            const parsed = parseHslText(hslInput.value);
            if (parsed) {
                applyHsl(parsed.h, parsed.s, parsed.l, 'hsl');
            }
        });
        hslInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        const onSliderInput = () => {
            applyHsl(Number(rangeH.value), Number(rangeS.value), Number(rangeL.value), null);
        };
        [rangeH, rangeS, rangeL].forEach((sl) => {
            sl.addEventListener('input', onSliderInput);
            sl.addEventListener('change', () => {
                recordRecent(toolState.converterHex);
                renderRecentList();
            });
        });

        mount.querySelectorAll('[data-h2h-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2hPreset;
                syncConverterFromHex(hx);
                recordRecent(hx);
                renderRecentList();
                updateUI(null);
            });
        });

        document.getElementById('h2hCopyHexBtn').addEventListener('click', () => handlers.onCopy(toolState.converterHex.toUpperCase(), 'HEX'));
        document.getElementById('h2hCopyHslBtn').addEventListener('click', () => handlers.onCopy(`hsl(${toolState.converterHsl.h}, ${toolState.converterHsl.s}%, ${toolState.converterHsl.l}%)`, 'HSL'));

        document.getElementById('h2hInspectBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(toolState.converterHex, null, state));
        });
        document.getElementById('h2hTailwindBtn').addEventListener('click', () => {
            const tw = App.RalTailwind.findNearestTailwind(toolState.converterRgb.r, toolState.converterRgb.g, toolState.converterRgb.b);
            handlers.onOpenTool('tailwind', tw && tw.item ? { q: tw.item.token } : undefined);
        });

        const outC = document.getElementById('h2hOutClassic');
        const outM = document.getElementById('h2hOutModern');
        const outV = document.getElementById('h2hOutValues');
        outC.addEventListener('click', () => { handlers.onCopy(outClassicVal.textContent, isHslToHex ? 'HEX' : 'CSS hsl()'); flashEl(outC.querySelector('.h2r-out-copy')); });
        outM.addEventListener('click', () => { handlers.onCopy(outModernVal.textContent, isHslToHex ? 'Raw Hex' : 'Modern CSS'); flashEl(outM.querySelector('.h2r-out-copy')); });
        outV.addEventListener('click', () => { handlers.onCopy(outValuesVal.textContent, isHslToHex ? 'Lowercase HEX' : 'HSL values'); flashEl(outV.querySelector('.h2r-out-copy')); });

        mount.querySelectorAll('[data-h2h-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2hChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-pt') {
                    handlers.onOpenTool('hex-to-pantone', { hex: cleanHex });
                } else if (cid === 'hex-to-tw' || cid === 'hex-to-tailwind') {
                    handlers.onOpenTool('hex-to-tailwind', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(null);
    }

    const H2O_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    const O2H_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    function renderHexToOklchStudio(mount, state, handlers) {
        renderOklchHexStudio(mount, state, handlers, 'hex-to-oklch');
    }

    function renderOklchToHexStudio(mount, state, handlers) {
        renderOklchHexStudio(mount, state, handlers, 'oklch-to-hex');
    }

    function renderOklchHexStudio(mount, state, handlers, mode) {
        const isOklchToHex = mode === 'oklch-to-hex';
        const chips = isOklchToHex ? O2H_CHIPS : H2O_CHIPS;
        const crumbLabel = isOklchToHex ? 'OKLCH to HEX' : 'HEX to OKLCH';
        const titleLeft = isOklchToHex ? 'OKLCH' : 'HEX';
        const titleRight = isOklchToHex ? 'HEX' : 'OKLCH';
        const BAR_COUNT = 39;
        const CENTER_IDX = Math.floor(BAR_COUNT / 2);
        const HUE_SPAN = 90; // ±90° around active hue

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const oklchToRgb8 = (L, C, H) => {
            const rgb = oklchToSrgb(L, C, H);
            return {
                r: Math.min(255, Math.max(0, Math.round(rgb.r * 255))),
                g: Math.min(255, Math.max(0, Math.round(rgb.g * 255))),
                b: Math.min(255, Math.max(0, Math.round(rgb.b * 255)))
            };
        };

        const parseOklchText = (raw) => {
            const m = String(raw || '').trim().match(/^(?:oklch\s*\(\s*)?(\d+(?:\.\d+)?)\s*(%)?[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*(?:deg)?\s*\)?$/i);
            if (!m) return null;
            let L = Number(m[1]);
            if (m[2] === '%' || L > 1) L = L / 100;
            L = Math.min(1, Math.max(0, Number(L.toFixed(3))));
            const C = Math.min(0.4, Math.max(0, Number(Number(m[3]).toFixed(3))));
            const H = Number((((Number(m[4]) % 360) + 360) % 360).toFixed(1));
            return { L, C, H };
        };

        const barsHtml = Array.from({ length: BAR_COUNT }, (_, i) => {
            const t = Math.abs(i - CENTER_IDX) / CENTER_IDX;
            const hPx = Math.round(130 + 220 * (0.5 + 0.5 * Math.cos(Math.PI * t)));
            const cls = i === CENTER_IDX ? 'oklch-bar is-center' : 'oklch-bar';
            return `<i class="${cls}" data-ok-bar="${i}" style="height:${hPx}px;"></i>`;
        }).join('');

        const hexFieldHtml = `
                    <div class="h2r-field-group">
                        <label for="h2oHexInput" class="h2r-field-label">HEX Color</label>
                        <div class="h2r-field-box">
                            <button id="h2oSwatchBtn" type="button" class="h2r-swatch-trigger" title="Pick color" aria-label="Open color picker"></button>
                            <input id="h2oHexInput" type="text" class="h2r-text-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="HEX Color">
                            <button id="h2oCopyHexBtn" type="button" class="h2r-inline-copy">
                                <span>${isOklchToHex ? 'Copy result' : 'Copy input'}</span>
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                    </div>`;

        const oklchFieldHtml = `
                    <div class="h2r-field-group">
                        <label for="h2oOklchInput" class="h2r-field-label">OKLCH Color</label>
                        <div class="h2r-field-box">
                            <input id="h2oOklchInput" type="text" class="h2r-text-input" spellcheck="false" autocomplete="off" aria-label="OKLCH Color">
                            <button id="h2oCopyOklchBtn" type="button" class="h2r-inline-copy">
                                <span>${isOklchToHex ? 'Copy input' : 'Copy result'}</span>
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                    </div>`;

        const outputCardsHtml = isOklchToHex
            ? `
                <button id="h2oOutPct" type="button" class="h2r-out-card" title="Copy HEX (#RRGGBB)">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">HEX (#RRGGBB)</span>
                        <strong id="h2oOutPctVal" class="h2r-out-val">#EC4899</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2oOutUnit" type="button" class="h2r-out-card" title="Copy Raw Hex">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Raw Hex</span>
                        <strong id="h2oOutUnitVal" class="h2r-out-val">EC4899</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2oOutValues" type="button" class="h2r-out-card" title="Copy Lowercase HEX">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Lowercase</span>
                        <strong id="h2oOutValuesVal" class="h2r-out-val">#ec4899</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`
            : `
                <button id="h2oOutPct" type="button" class="h2r-out-card" title="Copy CSS oklch() (%)">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">CSS oklch() (%)</span>
                        <strong id="h2oOutPctVal" class="h2r-out-val">oklch(69.6% 0.149 162.5)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2oOutUnit" type="button" class="h2r-out-card" title="Copy CSS oklch() (0–1)">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">CSS oklch() (0–1)</span>
                        <strong id="h2oOutUnitVal" class="h2r-out-val">oklch(0.696 0.149 162.5)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2oOutValues" type="button" class="h2r-out-card" title="Copy OKLCH values only">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Values only</span>
                        <strong id="h2oOutValuesVal" class="h2r-out-val">69.6%, 0.149, 162.5</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`;

        const guideHtml = isOklchToHex
            ? `
                <h2 id="h2oGuideHeading" class="h2r-guide-title">OKLCH to HEX Color Converter</h2>
                <p class="h2r-guide-sub">Convert perceptually uniform CSS <code class="h2r-code-pill">oklch()</code> coordinates back into exact 6-digit hexadecimal sRGB codes with automatic gamut clamping.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How OKLCH to HEX conversion works</h3>
                    <p class="h2r-formula-desc">Converting OKLCH to HEX reverses the four stages of Björn Ottosson's OKLab pipeline:</p>
                    <pre class="h2r-formula-pre">1. Convert polar (C, H) to Cartesian OKLab: a = C × cos(H), b = C × sin(H).
2. Transform (L, a, b) to non-linear (l', m', s'), then cube each value to get LMS.
3. Multiply LMS by the inverse matrix to obtain linear RGB, then apply sRGB gamma transfer.
4. Clamp channels to [0, 1], scale to 0–255 integers, and encode as #RRGGBB.</pre>
                </div>`
            : `
                <h2 id="h2oGuideHeading" class="h2r-guide-title">HEX to OKLCH Color Converter</h2>
                <p class="h2r-guide-sub">Convert any sRGB HEX code into perceptually uniform CSS <code class="h2r-code-pill">oklch()</code> coordinates for Tailwind CSS v4 and modern design tokens.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How HEX to OKLCH conversion works</h3>
                    <p class="h2r-formula-desc">Converting HEX to OKLCH goes through four exact stages defined by Björn Ottosson's OKLab specification:</p>
                    <pre class="h2r-formula-pre">1. Decode HEX → sRGB [0, 1], then remove sRGB gamma transfer to get linear RGB.
2. Multiply linear RGB by the LMS cone matrix, then take cube roots (l', m', s').
3. Transform (l', m', s') into Cartesian OKLab coordinates (L, a, b).
4. Convert (a, b) to polar coordinates: C = √(a² + b²), H = atan2(b, a) × 180 / π.</pre>
                </div>`;

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2oBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">${crumbLabel}</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2oPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2oPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2oRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2oRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2oClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2oRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="h2r-studio-grid">
                <!-- Left Column -->
                <div class="h2r-left-col">
                    <div class="h2r-title-row">
                        <h1 class="h2r-title">${titleLeft} ${H2R_TITLE_ARROW} ${titleRight}</h1>
                        <button id="h2oRandomBtn" type="button" class="h2r-round-btn" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>
                    <p class="h2r-subtitle">Edit either value or adjust the OKLCH channels.</p>

                    ${isOklchToHex ? oklchFieldHtml + hexFieldHtml : hexFieldHtml + oklchFieldHtml}

                    <div class="h2r-presets-row" role="list" aria-label="Quick color presets">
                        ${H2R_PRESETS.map((hx) => `
                            <button type="button" class="h2r-preset-dot" style="background:${hx};" data-h2o-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2r-quick-links">
                        <button id="h2oInspectBtn" type="button" class="h2r-quick-link">
                            <span id="h2oInspectLabel">Inspect ${toolState.converterHex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                        <button id="h2oTailwindBtn" type="button" class="h2r-quick-link">
                            <span>Tailwind match</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>

                <!-- Right Column: Unified Desk Card (OKLCH 39-bar Wave Spectrum + Sliders) -->
                <div class="h2r-desk">
                    <div class="h2r-signal oklch-signal">
                        <div id="h2oSpectrum" class="oklch-spectrum" role="slider" aria-label="OKLCH hue spectrum" aria-valuemin="0" aria-valuemax="360">
                            ${barsHtml}
                        </div>
                        <b class="h2r-venn-tag oklch-tag">OKLCH</b>
                    </div>

                    <div class="h2r-faders">
                        <label class="h2r-slider-row oklch-slider-row" for="h2oRangeL">
                            <span class="h2r-sl-name">Lightness</span>
                            <input id="h2oRangeL" type="range" min="0" max="100" step="0.1" class="h2r-range" aria-label="Lightness">
                            <output id="h2oValL" class="h2r-sl-val">69.6%</output>
                        </label>
                        <label class="h2r-slider-row oklch-slider-row" for="h2oRangeC">
                            <span class="h2r-sl-name">Chroma</span>
                            <input id="h2oRangeC" type="range" min="0" max="0.4" step="0.001" class="h2r-range" aria-label="Chroma">
                            <output id="h2oValC" class="h2r-sl-val">0.149</output>
                        </label>
                        <label class="h2r-slider-row oklch-slider-row" for="h2oRangeH">
                            <span class="h2r-sl-name">Hue</span>
                            <input id="h2oRangeH" type="range" min="0" max="360" step="0.1" class="h2r-range hsl-range-h" aria-label="Hue">
                            <output id="h2oValH" class="h2r-sl-val">162.5°</output>
                        </label>
                    </div>
                </div>
            </div>

            <!-- Stats Strip -->
            <div class="h2r-stats-row">
                <span id="h2oStatsSwatch" class="h2r-stats-swatch" aria-hidden="true"></span>
                <span id="h2oStatL" class="h2r-stat-item">Lightness 70%</span>
                <span id="h2oStatC" class="h2r-stat-item">Chroma 0.149</span>
                <span id="h2oStatH" class="h2r-stat-item">Hue 162.5°</span>
                <span id="h2oStatInk" class="h2r-stat-item">Ink estimate 148%</span>
            </div>

            <!-- 3 Output Copy Cards -->
            <div class="h2r-outputs-grid">
                ${outputCardsHtml}
            </div>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2oMoreHeading">
                <h2 id="h2oMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2oMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2oMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${chips.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2o-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- How conversion works -->
            <section class="h2r-guide-section" aria-labelledby="h2oGuideHeading">
                ${guideHtml}
            </section>
        `;

        const swatchBtn = document.getElementById('h2oSwatchBtn');
        const hexInput = document.getElementById('h2oHexInput');
        const oklchInput = document.getElementById('h2oOklchInput');
        const rangeL = document.getElementById('h2oRangeL');
        const rangeC = document.getElementById('h2oRangeC');
        const rangeH = document.getElementById('h2oRangeH');
        const valL = document.getElementById('h2oValL');
        const valC = document.getElementById('h2oValC');
        const valH = document.getElementById('h2oValH');
        const spectrum = document.getElementById('h2oSpectrum');
        const bars = Array.from(spectrum.querySelectorAll('[data-ok-bar]'));
        const statsSwatch = document.getElementById('h2oStatsSwatch');
        const statL = document.getElementById('h2oStatL');
        const statC = document.getElementById('h2oStatC');
        const statH = document.getElementById('h2oStatH');
        const statInk = document.getElementById('h2oStatInk');
        const outPctVal = document.getElementById('h2oOutPctVal');
        const outUnitVal = document.getElementById('h2oOutUnitVal');
        const outValuesVal = document.getElementById('h2oOutValuesVal');
        const inspectLabel = document.getElementById('h2oInspectLabel');
        const moreDot = document.getElementById('h2oMoreDot');
        const moreHex = document.getElementById('h2oMoreHex');
        const pinTopBtn = document.getElementById('h2oPinTopBtn');
        const pinTopLabel = document.getElementById('h2oPinTopLabel');
        const recentBtn = document.getElementById('h2oRecentBtn');
        const recentPop = document.getElementById('h2oRecentPopover');
        const recentList = document.getElementById('h2oRecentList');

        let rafId = 0;

        const flashEl = (el) => {
            if (!el) return;
            const orig = el.innerHTML;
            el.innerHTML = PK_ICON_CHECK;
            el.classList.add('is-copied');
            clearTimeout(el._t);
            el._t = setTimeout(() => { el.innerHTML = orig; el.classList.remove('is-copied'); }, 900);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    updateUI(null);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const updateUI = (skipTarget) => {
            const hex = toolState.converterHex.toUpperCase();
            const rgb = toolState.converterRgb;
            const ok = toolState.converterOklch;
            const cmyk = rgb8ToCmyk(rgb.r, rgb.g, rgb.b);
            const inkTotal = cmyk.c + cmyk.m + cmyk.y + cmyk.k;

            const lPct = (ok.L * 100).toFixed(1);
            const lUnit = ok.L.toFixed(3);
            const cStr = ok.C.toFixed(3);
            const hStr = ok.H.toFixed(1);

            const pctStr = `oklch(${lPct}% ${cStr} ${hStr})`;
            const unitStr = `oklch(${lUnit} ${cStr} ${hStr})`;
            const valStr = `${lPct}%, ${cStr}, ${hStr}`;

            swatchBtn.style.background = hex;
            if (skipTarget !== 'hex' && document.activeElement !== hexInput) hexInput.value = hex;
            if (skipTarget !== 'oklch' && document.activeElement !== oklchInput) oklchInput.value = pctStr;

            rangeL.value = lPct;
            rangeC.value = cStr;
            rangeH.value = hStr;
            valL.textContent = `${lPct}%`;
            valC.textContent = cStr;
            valH.textContent = `${hStr}°`;

            rangeL.style.background = hex;
            rangeC.style.background = hex;

            // Update 39-bar OKLCH wave spectrum centered at current Hue (±90°)
            bars.forEach((bar, i) => {
                if (i === CENTER_IDX) {
                    bar.style.backgroundColor = hex;
                } else {
                    const offset = ((i - CENTER_IDX) / CENTER_IDX) * HUE_SPAN;
                    const hBar = (ok.H + offset + 360) % 360;
                    const rgbBar = oklchToRgb8(ok.L, ok.C, hBar);
                    bar.style.backgroundColor = `rgb(${rgbBar.r}, ${rgbBar.g}, ${rgbBar.b})`;
                }
            });
            spectrum.setAttribute('aria-valuenow', hStr);

            statsSwatch.style.background = hex;
            statL.textContent = `Lightness ${Math.round(ok.L * 100)}%`;
            statC.textContent = `Chroma ${cStr}`;
            statH.textContent = `Hue ${hStr}°`;
            statInk.textContent = `Ink estimate ${inkTotal}%`;

            if (isOklchToHex) {
                outPctVal.textContent = hex;
                outUnitVal.textContent = hex.replace(/^#/, '');
                outValuesVal.textContent = hex.toLowerCase();
            } else {
                outPctVal.textContent = pctStr;
                outUnitVal.textContent = unitStr;
                outValuesVal.textContent = valStr;
            }
            inspectLabel.textContent = `Inspect ${hex}`;
            moreDot.style.background = hex;
            moreHex.textContent = hex;

            mount.querySelectorAll('[data-h2o-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2oPreset.toUpperCase() === hex);
            });

            syncPinBtn();
        };

        const applyOklch = (L, C, H, skipTarget) => {
            const safeL = Math.min(1, Math.max(0, Number(Number(L).toFixed(3))));
            const safeC = Math.min(0.4, Math.max(0, Number(Number(C).toFixed(3))));
            const safeH = Number((((Number(H) % 360) + 360) % 360).toFixed(1));
            const rgb = oklchToRgb8(safeL, safeC, safeH);
            const hex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hex);
            // Preserve user's exact OKLCH channels (keeps Hue when C→0 or L→0/1)
            toolState.converterOklch = { L: safeL, C: safeC, H: safeH };
            if (skipTarget === 'oklch') {
                updateUI('oklch');
            } else {
                scheduleUpdate(skipTarget);
            }
        };

        const scheduleUpdate = (skipTarget) => {
            if (rafId) return;
            rafId = global.requestAnimationFrame(() => {
                rafId = 0;
                updateUI(skipTarget);
            });
        };

        // Drag or click along the 39-bar spectrum to shift Hue smoothly
        let specDragging = false;
        let dragStartHue = 0;
        let dragStartX = 0;
        const handleSpecMove = (ev) => {
            const rect = spectrum.getBoundingClientRect();
            const frac = (ev.clientX - dragStartX) / Math.max(1, rect.width);
            const nextH = dragStartHue + frac * (HUE_SPAN * 2);
            applyOklch(toolState.converterOklch.L, toolState.converterOklch.C, nextH, null);
        };
        spectrum.addEventListener('pointerdown', (e) => {
            const rect = spectrum.getBoundingClientRect();
            const rel = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const clickedH = toolState.converterOklch.H + (rel * 2 - 1) * HUE_SPAN;
            dragStartHue = ((clickedH % 360) + 360) % 360;
            dragStartX = e.clientX;
            specDragging = true;
            spectrum.setPointerCapture(e.pointerId);
            applyOklch(toolState.converterOklch.L, toolState.converterOklch.C, dragStartHue, null);
        });
        spectrum.addEventListener('pointermove', (e) => {
            if (!specDragging) return;
            handleSpecMove(e);
        });
        const stopSpecDrag = () => {
            if (!specDragging) return;
            specDragging = false;
            recordRecent(toolState.converterHex);
            renderRecentList();
        };
        spectrum.addEventListener('pointerup', stopSpecDrag);
        spectrum.addEventListener('pointercancel', stopSpecDrag);

        // Bindings
        document.getElementById('h2oBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2oClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2oRandomBtn').addEventListener('click', () => {
            const L = 0.52 + Math.random() * 0.28;
            const C = 0.08 + Math.random() * 0.14;
            const H = Math.random() * 360;
            const rgb = oklchToRgb8(L, C, H);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            recordRecent(hx);
            renderRecentList();
            updateUI(null);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    scheduleUpdate(null);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                updateUI('hex');
            }
        });
        hexInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        oklchInput.addEventListener('input', () => {
            const parsed = parseOklchText(oklchInput.value);
            if (parsed) {
                applyOklch(parsed.L, parsed.C, parsed.H, 'oklch');
            }
        });
        oklchInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        const onSliderInput = () => {
            applyOklch(Number(rangeL.value) / 100, Number(rangeC.value), Number(rangeH.value), null);
        };
        [rangeL, rangeC, rangeH].forEach((sl) => {
            sl.addEventListener('input', onSliderInput);
            sl.addEventListener('change', () => {
                recordRecent(toolState.converterHex);
                renderRecentList();
            });
        });

        mount.querySelectorAll('[data-h2o-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2oPreset;
                syncConverterFromHex(hx);
                recordRecent(hx);
                renderRecentList();
                updateUI(null);
            });
        });

        document.getElementById('h2oCopyHexBtn').addEventListener('click', () => handlers.onCopy(toolState.converterHex, 'HEX'));
        document.getElementById('h2oCopyOklchBtn').addEventListener('click', () => {
            const ok = toolState.converterOklch;
            handlers.onCopy(`oklch(${(ok.L * 100).toFixed(1)}% ${ok.C.toFixed(3)} ${ok.H.toFixed(1)})`, 'OKLCH');
        });

        document.getElementById('h2oInspectBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(toolState.converterHex, null, state));
        });
        document.getElementById('h2oTailwindBtn').addEventListener('click', () => {
            const tw = App.RalTailwind.findNearestTailwind(toolState.converterRgb.r, toolState.converterRgb.g, toolState.converterRgb.b);
            handlers.onOpenTool('tailwind', tw && tw.item ? { q: tw.item.token } : undefined);
        });

        const outP = document.getElementById('h2oOutPct');
        const outU = document.getElementById('h2oOutUnit');
        const outV = document.getElementById('h2oOutValues');
        outP.addEventListener('click', () => { handlers.onCopy(outPctVal.textContent, isOklchToHex ? 'HEX' : 'CSS oklch() (%)'); flashEl(outP.querySelector('.h2r-out-copy')); });
        outU.addEventListener('click', () => { handlers.onCopy(outUnitVal.textContent, isOklchToHex ? 'Raw Hex' : 'CSS oklch() (0–1)'); flashEl(outU.querySelector('.h2r-out-copy')); });
        outV.addEventListener('click', () => { handlers.onCopy(outValuesVal.textContent, isOklchToHex ? 'Lowercase HEX' : 'OKLCH values'); flashEl(outV.querySelector('.h2r-out-copy')); });

        mount.querySelectorAll('[data-h2o-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2oChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-pt') {
                    handlers.onOpenTool('hex-to-pantone', { hex: cleanHex });
                } else if (cid === 'hex-to-tw' || cid === 'hex-to-tailwind') {
                    handlers.onOpenTool('hex-to-tailwind', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(null);
    }

    const H2C_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    const C2H_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    function renderHexToCmykStudio(mount, state, handlers) {
        renderCmykHexStudio(mount, state, handlers, 'hex-to-cmyk');
    }

    function renderCmykToHexStudio(mount, state, handlers) {
        renderCmykHexStudio(mount, state, handlers, 'cmyk-to-hex');
    }

    function renderCmykHexStudio(mount, state, handlers, mode) {
        const isCmykToHex = mode === 'cmyk-to-hex';
        const chips = isCmykToHex ? C2H_CHIPS : H2C_CHIPS;
        const crumbLabel = isCmykToHex ? 'CMYK to HEX' : 'HEX to CMYK';
        const titleLeft = isCmykToHex ? 'CMYK' : 'HEX';
        const titleRight = isCmykToHex ? 'HEX' : 'CMYK';

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const parseCmykText = (raw) => {
            const m = String(raw || '').trim().match(/^(?:cmyk\s*\(\s*)?(\d{1,3})\s*%?[\s,]+(\d{1,3})\s*%?[\s,]+(\d{1,3})\s*%?[\s,]+(\d{1,3})\s*%?\s*\)?$/i);
            if (!m) return null;
            const cl = (v) => Math.min(100, Math.max(0, Math.round(Number(v))));
            return { c: cl(m[1]), m: cl(m[2]), y: cl(m[3]), k: cl(m[4]) };
        };

        const hexFieldHtml = `
                    <div class="h2r-field-group">
                        <label for="h2cHexInput" class="h2r-field-label">${isCmykToHex ? 'HEX Result' : 'HEX Color'}</label>
                        <div class="h2r-field-box">
                            <button id="h2cSwatchBtn" type="button" class="h2r-swatch-trigger" title="Pick color" aria-label="Open color picker"></button>
                            <input id="h2cHexInput" type="text" class="h2r-text-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${isCmykToHex ? 'HEX Result' : 'HEX Color'}">
                            <button id="h2cCopyHexBtn" type="button" class="h2r-inline-copy">
                                <span>${isCmykToHex ? 'Copy result' : 'Copy input'}</span>
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                    </div>`;

        const cmykFieldHtml = `
                    <div class="h2r-field-group">
                        <label for="h2cCmykInput" class="h2r-field-label">${isCmykToHex ? 'CMYK Color' : 'CMYK Approximation'}</label>
                        <div class="h2r-field-box">
                            <input id="h2cCmykInput" type="text" class="h2r-text-input" spellcheck="false" autocomplete="off" aria-label="${isCmykToHex ? 'CMYK Color' : 'CMYK Approximation'}">
                            <button id="h2cCopyCmykBtn" type="button" class="h2r-inline-copy">
                                <span>${isCmykToHex ? 'Copy input' : 'Copy result'}</span>
                                ${PK_ICON_COPY}
                            </button>
                        </div>
                    </div>`;

        const outputCardsHtml = isCmykToHex
            ? `
                <button id="h2cOutCss" type="button" class="h2r-out-card" title="Copy HEX (#RRGGBB)">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">HEX (#RRGGBB)</span>
                        <strong id="h2cOutCssVal" class="h2r-out-val">#06B6D4</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2cOutComma" type="button" class="h2r-out-card" title="Copy Raw Hex">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Raw Hex</span>
                        <strong id="h2cOutCommaVal" class="h2r-out-val">06B6D4</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2cOutNums" type="button" class="h2r-out-card" title="Copy Lowercase HEX">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Lowercase</span>
                        <strong id="h2cOutNumsVal" class="h2r-out-val">#06b6d4</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`
            : `
                <button id="h2cOutCss" type="button" class="h2r-out-card" title="Copy CSS cmyk()">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">CSS cmyk()</span>
                        <strong id="h2cOutCssVal" class="h2r-out-val">cmyk(0% 0% 0% 100%)</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2cOutComma" type="button" class="h2r-out-card" title="Copy Comma values">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Comma values</span>
                        <strong id="h2cOutCommaVal" class="h2r-out-val">0%, 0%, 0%, 100%</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>
                <button id="h2cOutNums" type="button" class="h2r-out-card" title="Copy Numbers only">
                    <div class="h2r-out-text">
                        <span class="h2r-out-label">Numbers only</span>
                        <strong id="h2cOutNumsVal" class="h2r-out-val">0, 0, 0, 100</strong>
                    </div>
                    <span class="h2r-out-copy">${PK_ICON_COPY}</span>
                </button>`;

        const guideHtml = isCmykToHex
            ? `
                <h2 id="h2cGuideHeading" class="h2r-guide-title">CMYK to HEX Color Converter</h2>
                <p class="h2r-guide-sub">Convert Cyan, Magenta, Yellow, and Black (Key) print ink percentages into exact 6-digit hexadecimal sRGB color codes for screen preview and web CSS.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How CMYK to HEX conversion works</h3>
                    <p class="h2r-formula-desc">Normalize each ink percentage to [0, 1] ( <code class="h2r-code-pill">c = C/100</code> , <code class="h2r-code-pill">m = M/100</code> , <code class="h2r-code-pill">y = Y/100</code> , <code class="h2r-code-pill">k = K/100</code> ), then compute the 8-bit sRGB channels and encode them as <code class="h2r-code-pill">#RRGGBB</code>:</p>
                    <pre id="h2cFormulaBox" class="h2r-formula-pre"></pre>
                    <p class="cmyk-formula-note">Need the reverse conversion or spot-color matching? Try our <a href="converter.html?type=hex-to-cmyk">HEX to CMYK converter</a>, <a href="converter.html?type=hex-to-pantone">HEX to Pantone converter</a> or <a href="pt-colors.html?source=graphic">Printability Checker</a>.</p>
                </div>`
            : `
                <h2 id="h2cGuideHeading" class="h2r-guide-title">HEX to CMYK Color Converter</h2>
                <p class="h2r-guide-sub">Convert any digital HEX color code into Cyan, Magenta, Yellow, and Black (Key) print ink percentages as a starting point for print preparation.</p>

                <div class="h2r-formula-card">
                    <h3 class="h2r-formula-title">How HEX to CMYK conversion works</h3>
                    <p class="h2r-formula-desc">Convert HEX to normalized RGB ( <code class="h2r-code-pill">r' = R/255</code> , <code class="h2r-code-pill">g' = G/255</code> , <code class="h2r-code-pill">b' = B/255</code> ), then compute Key (black) and the three subtractive channels:</p>
                    <pre class="h2r-formula-pre">K = 1 - max(r', g', b')
C = (1 - r' - K) / (1 - K)
M = (1 - g' - K) / (1 - K)
Y = (1 - b' - K) / (1 - K)

When K = 1 (pure black #000000), C = M = Y = 0 and K = 100%.</pre>
                    <p class="cmyk-formula-note">Need Pantone spot-color matching or total ink risk checks? Try our <a href="converter.html?type=hex-to-pantone">HEX to Pantone converter</a> or <a href="pt-colors.html?source=graphic">Printability Checker</a>.</p>
                </div>`;

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2cBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">${crumbLabel}</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2cPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2cPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2cRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2cRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2cClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2cRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="h2r-studio-grid">
                <!-- Left Column -->
                <div class="h2r-left-col">
                    <div class="h2r-title-row">
                        <h1 class="h2r-title">${titleLeft} ${H2R_TITLE_ARROW} ${titleRight}</h1>
                        <button id="h2cRandomBtn" type="button" class="h2r-round-btn" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>
                    <p class="h2r-subtitle">Edit either value or adjust the CMYK channels.</p>

                    ${isCmykToHex ? cmykFieldHtml + hexFieldHtml : hexFieldHtml + cmykFieldHtml}

                    <div class="h2r-presets-row" role="list" aria-label="Quick color presets">
                        ${H2R_PRESETS.map((hx) => `
                            <button type="button" class="h2r-preset-dot" style="background:${hx};" data-h2c-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2r-quick-links">
                        <button id="h2cInspectBtn" type="button" class="h2r-quick-link">
                            <span id="h2cInspectLabel">Inspect ${toolState.converterHex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                        <button id="h2cTailwindBtn" type="button" class="h2r-quick-link">
                            <span>Tailwind match</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>

                <!-- Right Column: Unified Desk Card (CMYK Halftone Rosette + 4 Faders) -->
                <div class="h2r-desk">
                    <div class="h2r-signal cmyk-signal" aria-hidden="true">
                        <canvas id="h2cCanvas" class="cmyk-canvas"></canvas>
                        <b class="h2r-venn-tag cmyk-tag">CMYK</b>
                    </div>

                    <div class="h2r-faders cmyk-faders">
                        <label class="h2r-slider-row cmyk-slider-row" for="h2cRangeC">
                            <span class="h2r-sl-name">Cyan</span>
                            <input id="h2cRangeC" type="range" min="0" max="100" step="1" class="h2r-range cmyk-range-c" aria-label="Cyan">
                            <output id="h2cValC" class="h2r-sl-val">0%</output>
                        </label>
                        <label class="h2r-slider-row cmyk-slider-row" for="h2cRangeM">
                            <span class="h2r-sl-name">Magenta</span>
                            <input id="h2cRangeM" type="range" min="0" max="100" step="1" class="h2r-range cmyk-range-m" aria-label="Magenta">
                            <output id="h2cValM" class="h2r-sl-val">0%</output>
                        </label>
                        <label class="h2r-slider-row cmyk-slider-row" for="h2cRangeY">
                            <span class="h2r-sl-name">Yellow</span>
                            <input id="h2cRangeY" type="range" min="0" max="100" step="1" class="h2r-range cmyk-range-y" aria-label="Yellow">
                            <output id="h2cValY" class="h2r-sl-val">0%</output>
                        </label>
                        <label class="h2r-slider-row cmyk-slider-row" for="h2cRangeK">
                            <span class="h2r-sl-name">Black</span>
                            <input id="h2cRangeK" type="range" min="0" max="100" step="1" class="h2r-range cmyk-range-k" aria-label="Black">
                            <output id="h2cValK" class="h2r-sl-val">100%</output>
                        </label>
                    </div>
                </div>
            </div>

            <!-- Stats Strip -->
            <div class="h2r-stats-row">
                <span id="h2cStatsSwatch" class="h2r-stats-swatch" aria-hidden="true"></span>
                <span id="h2cStatL" class="h2r-stat-item">Lightness 0%</span>
                <span id="h2cStatC" class="h2r-stat-item">Chroma 0.000</span>
                <span id="h2cStatH" class="h2r-stat-item">Hue 0.0°</span>
                <span id="h2cStatInk" class="h2r-stat-item">Ink estimate 100%</span>
            </div>

            <!-- 3 Output Copy Cards -->
            <div class="h2r-outputs-grid">
                ${outputCardsHtml}
            </div>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2cMoreHeading">
                <h2 id="h2cMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2cMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2cMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${chips.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2c-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- Conversion Guide -->
            <section class="h2r-guide-section" aria-labelledby="h2cGuideHeading">
                ${guideHtml}
            </section>
        `;

        const swatchBtn = document.getElementById('h2cSwatchBtn');
        const hexInput = document.getElementById('h2cHexInput');
        const cmykInput = document.getElementById('h2cCmykInput');
        const rangeC = document.getElementById('h2cRangeC');
        const rangeM = document.getElementById('h2cRangeM');
        const rangeY = document.getElementById('h2cRangeY');
        const rangeK = document.getElementById('h2cRangeK');
        const valC = document.getElementById('h2cValC');
        const valM = document.getElementById('h2cValM');
        const valY = document.getElementById('h2cValY');
        const valK = document.getElementById('h2cValK');
        const canvas = document.getElementById('h2cCanvas');
        const statsSwatch = document.getElementById('h2cStatsSwatch');
        const statL = document.getElementById('h2cStatL');
        const statC = document.getElementById('h2cStatC');
        const statH = document.getElementById('h2cStatH');
        const statInk = document.getElementById('h2cStatInk');
        const outCssVal = document.getElementById('h2cOutCssVal');
        const outCommaVal = document.getElementById('h2cOutCommaVal');
        const outNumsVal = document.getElementById('h2cOutNumsVal');
        const formulaBox = document.getElementById('h2cFormulaBox');
        const inspectLabel = document.getElementById('h2cInspectLabel');
        const moreDot = document.getElementById('h2cMoreDot');
        const moreHex = document.getElementById('h2cMoreHex');
        const pinTopBtn = document.getElementById('h2cPinTopBtn');
        const pinTopLabel = document.getElementById('h2cPinTopLabel');
        const recentBtn = document.getElementById('h2cRecentBtn');
        const recentPop = document.getElementById('h2cRecentPopover');
        const recentList = document.getElementById('h2cRecentList');

        let rafId = 0;

        // Crisp 4-plate offset halftone rosette renderer using Canvas multiply blending
        const drawHalftone = (cPct, mPct, yPct, kPct) => {
            const rect = canvas.getBoundingClientRect();
            const w = Math.max(300, Math.round(rect.width || 630));
            const h = Math.max(200, Math.round(rect.height || 368));
            const dpr = Math.min(2, global.devicePixelRatio || 1);
            if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
                canvas.width = w * dpr;
                canvas.height = h * dpr;
            }
            const ctx = canvas.getContext('2d');
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#F6F4E8';
            ctx.fillRect(0, 0, w, h);

            const cx = w / 2;
            const cy = h / 2;
            const scale = h / 368;
            const R = 132 * scale;
            const pitch = 8.4 * scale;

            const drawPlate = (px, py, radius, color, angleDeg, pct, keepGhost) => {
                const norm = Math.min(1, Math.max(0, pct / 100));
                if (!keepGhost && norm <= 0.001) return;
                const alpha = keepGhost ? (0.34 + 0.64 * norm) : (0.14 + 0.84 * norm);
                const dotR = pitch * (keepGhost ? (0.28 + 0.16 * norm) : (0.20 + 0.23 * norm));

                ctx.save();
                ctx.beginPath();
                ctx.arc(px, py, radius, 0, Math.PI * 2);
                ctx.clip();
                ctx.translate(px, py);
                ctx.rotate((angleDeg * Math.PI) / 180);
                ctx.globalCompositeOperation = 'multiply';
                ctx.globalAlpha = alpha;
                ctx.fillStyle = color;

                const bound = radius + pitch * 2;
                ctx.beginPath();
                for (let gy = -bound; gy <= bound; gy += pitch) {
                    for (let gx = -bound; gx <= bound; gx += pitch) {
                        ctx.moveTo(gx + dotR, gy);
                        ctx.arc(gx, gy, dotR, 0, Math.PI * 2);
                    }
                }
                ctx.fill();
                ctx.restore();
            };

            drawPlate(cx - 86 * scale, cy - 26 * scale, R, '#00AEEF', 15, cPct, true);
            drawPlate(cx + 86 * scale, cy - 26 * scale, R, '#EC008C', 75, mPct, true);
            drawPlate(cx, cy + 32 * scale, R, '#F8D600', 0, yPct, true);
            drawPlate(cx, cy + 0 * scale, R * 0.96, '#111111', 45, kPct, false);
        };

        const flashEl = (el) => {
            if (!el) return;
            const orig = el.innerHTML;
            el.innerHTML = PK_ICON_CHECK;
            el.classList.add('is-copied');
            clearTimeout(el._t);
            el._t = setTimeout(() => { el.innerHTML = orig; el.classList.remove('is-copied'); }, 900);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    updateUI(null);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const updateUI = (skipTarget) => {
            const hex = toolState.converterHex.toUpperCase();
            const rgb = toolState.converterRgb;
            const cmyk = toolState.converterCmyk;
            const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const inkTotal = cmyk.c + cmyk.m + cmyk.y + cmyk.k;

            const cssStr = `cmyk(${cmyk.c}% ${cmyk.m}% ${cmyk.y}% ${cmyk.k}%)`;
            const commaStr = `${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%`;
            const numsStr = `${cmyk.c}, ${cmyk.m}, ${cmyk.y}, ${cmyk.k}`;

            swatchBtn.style.background = hex;
            if (skipTarget !== 'hex' && document.activeElement !== hexInput) hexInput.value = hex;
            if (skipTarget !== 'cmyk' && document.activeElement !== cmykInput) cmykInput.value = cssStr;

            rangeC.value = String(cmyk.c);
            rangeM.value = String(cmyk.m);
            rangeY.value = String(cmyk.y);
            rangeK.value = String(cmyk.k);
            valC.textContent = `${cmyk.c}%`;
            valM.textContent = `${cmyk.m}%`;
            valY.textContent = `${cmyk.y}%`;
            valK.textContent = `${cmyk.k}%`;

            drawHalftone(cmyk.c, cmyk.m, cmyk.y, cmyk.k);

            statsSwatch.style.background = hex;
            statL.textContent = `Lightness ${Math.round(ok.L * 100)}%`;
            statC.textContent = `Chroma ${ok.C.toFixed(3)}`;
            statH.textContent = `Hue ${ok.H.toFixed(1)}°`;
            statInk.textContent = `Ink estimate ${inkTotal}%`;

            if (isCmykToHex) {
                outCssVal.textContent = hex;
                outCommaVal.textContent = hex.slice(1);
                outNumsVal.textContent = hex.toLowerCase();
                if (formulaBox) {
                    const cn = cmyk.c / 100;
                    const mn = cmyk.m / 100;
                    const yn = cmyk.y / 100;
                    const kn = cmyk.k / 100;
                    const rHex = hex.slice(1, 3);
                    const gHex = hex.slice(3, 5);
                    const bHex = hex.slice(5, 7);
                    formulaBox.textContent =
                        `R = round(255 × (1 - ${cn.toFixed(2)}) × (1 - ${kn.toFixed(2)})) = ${String(rgb.r).padStart(3, ' ')}  (${rHex})\n` +
                        `G = round(255 × (1 - ${mn.toFixed(2)}) × (1 - ${kn.toFixed(2)})) = ${String(rgb.g).padStart(3, ' ')}  (${gHex})\n` +
                        `B = round(255 × (1 - ${yn.toFixed(2)}) × (1 - ${kn.toFixed(2)})) = ${String(rgb.b).padStart(3, ' ')}  (${bHex})\n\n` +
                        `HEX = ${hex}`;
                }
            } else {
                outCssVal.textContent = cssStr;
                outCommaVal.textContent = commaStr;
                outNumsVal.textContent = numsStr;
            }
            inspectLabel.textContent = `Inspect ${hex}`;
            moreDot.style.background = hex;
            moreHex.textContent = hex;

            mount.querySelectorAll('[data-h2c-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2cPreset.toUpperCase() === hex);
            });

            syncPinBtn();
        };

        const applyCmyk = (c, m, y, k, skipTarget) => {
            const safe = {
                c: Math.min(100, Math.max(0, Math.round(c))),
                m: Math.min(100, Math.max(0, Math.round(m))),
                y: Math.min(100, Math.max(0, Math.round(y))),
                k: Math.min(100, Math.max(0, Math.round(k)))
            };
            const rgb = cmykToRgb8(safe.c, safe.m, safe.y, safe.k);
            syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
            toolState.converterCmyk = safe;
            if (skipTarget === 'cmyk') {
                updateUI('cmyk');
            } else {
                scheduleUpdate(skipTarget);
            }
        };

        const scheduleUpdate = (skipTarget) => {
            if (rafId) return;
            rafId = global.requestAnimationFrame(() => {
                rafId = 0;
                updateUI(skipTarget);
            });
        };

        // Bindings
        document.getElementById('h2cBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2cClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2cRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.45 + Math.random() * 0.48, 0.46 + Math.random() * 0.48);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            recordRecent(hx);
            renderRecentList();
            updateUI(null);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    scheduleUpdate(null);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                updateUI('hex');
            }
        });
        hexInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        cmykInput.addEventListener('input', () => {
            const parsed = parseCmykText(cmykInput.value);
            if (parsed) {
                applyCmyk(parsed.c, parsed.m, parsed.y, parsed.k, 'cmyk');
            }
        });
        cmykInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        const onSliderInput = () => {
            applyCmyk(Number(rangeC.value), Number(rangeM.value), Number(rangeY.value), Number(rangeK.value), null);
        };
        [rangeC, rangeM, rangeY, rangeK].forEach((sl) => {
            sl.addEventListener('input', onSliderInput);
            sl.addEventListener('change', () => {
                recordRecent(toolState.converterHex);
                renderRecentList();
            });
        });

        mount.querySelectorAll('[data-h2c-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2cPreset;
                syncConverterFromHex(hx);
                recordRecent(hx);
                renderRecentList();
                updateUI(null);
            });
        });

        document.getElementById('h2cCopyHexBtn').addEventListener('click', () => handlers.onCopy(toolState.converterHex, 'HEX'));
        document.getElementById('h2cCopyCmykBtn').addEventListener('click', () => {
            const cmyk = toolState.converterCmyk;
            handlers.onCopy(`cmyk(${cmyk.c}% ${cmyk.m}% ${cmyk.y}% ${cmyk.k}%)`, 'CMYK');
        });

        document.getElementById('h2cInspectBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(toolState.converterHex, null, state));
        });
        document.getElementById('h2cTailwindBtn').addEventListener('click', () => {
            const tw = App.RalTailwind.findNearestTailwind(toolState.converterRgb.r, toolState.converterRgb.g, toolState.converterRgb.b);
            handlers.onOpenTool('tailwind', tw && tw.item ? { q: tw.item.token } : undefined);
        });

        const outC = document.getElementById('h2cOutCss');
        const outCm = document.getElementById('h2cOutComma');
        const outN = document.getElementById('h2cOutNums');
        outC.addEventListener('click', () => { handlers.onCopy(outCssVal.textContent, isCmykToHex ? 'HEX' : 'CSS cmyk()'); flashEl(outC.querySelector('.h2r-out-copy')); });
        outCm.addEventListener('click', () => { handlers.onCopy(outCommaVal.textContent, isCmykToHex ? 'Raw Hex' : 'Comma values'); flashEl(outCm.querySelector('.h2r-out-copy')); });
        outN.addEventListener('click', () => { handlers.onCopy(outNumsVal.textContent, isCmykToHex ? 'Lowercase HEX' : 'Numbers only'); flashEl(outN.querySelector('.h2r-out-copy')); });

        mount.querySelectorAll('[data-h2c-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2cChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-pt') {
                    handlers.onOpenTool('hex-to-pantone', { hex: cleanHex });
                } else if (cid === 'hex-to-tw' || cid === 'hex-to-tailwind') {
                    handlers.onOpenTool('hex-to-tailwind', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(null);
    }

    const H2RAL_PRESETS = ['#4B5563', '#0D0D0F', '#FFFFFF', '#CC0000', '#1B365D', '#2D4739', '#F5DC00', '#F94E18'];

    const H2RAL_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    function renderHexToRalStudio(mount, state, handlers) {
        const { RAL_ITEMS, RAL_GROUPS } = App.RalTailwind;
        const { srgbToLab } = App.ColorMath;

        const groupById = {};
        RAL_GROUPS.forEach((g) => { groupById[g.id] = g; });

        const groupCounts = { all: RAL_ITEMS.length };
        RAL_ITEMS.forEach((it) => {
            groupCounts[it.group] = (groupCounts[it.group] || 0) + 1;
        });

        let selectedSeries = 'all';
        let activeRalNum = null;
        let splitPct = 50;

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const computeMatches = (hex, seriesId, limit) => {
            const rgb = hexToRgb8(hex) || { r: 48, g: 172, b: 98 };
            const targetLab = srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const pool = seriesId === 'all' ? RAL_ITEMS : RAL_ITEMS.filter((it) => it.group === seriesId);
            const scored = pool.map((item) => {
                const dE = Math.hypot(
                    targetLab.L - item.lab.L,
                    targetLab.a - item.lab.a,
                    targetLab.b - item.lab.b
                );
                const matchPct = Math.max(0, Math.min(100, 100 - dE));
                const cmyk = rgb8ToCmyk(item.r8, item.g8, item.b8);
                return { item, deltaE: dE, matchPct, cmyk, ink: cmyk.c + cmyk.m + cmyk.y + cmyk.k };
            });
            scored.sort((a, b) => a.deltaE - b.deltaE);
            return scored.slice(0, limit || 5);
        };

        const seriesOptionsHtml = [
            `<option value="all">All series (${groupCounts.all})</option>`,
            ...RAL_GROUPS.filter((g) => g.id !== 'all').map((g) =>
                `<option value="${g.id}">${g.short} (${groupCounts[g.id] || 0})</option>`
            )
        ].join('');

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2ralBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">HEX to RAL</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2ralPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2ralPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2ralRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2ralRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2ralClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2ralRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Hero 2-Column Split-Compare -->
            <div class="h2ral-hero-grid">
                <div class="h2ral-left-col">
                    <h1 class="h2ral-title">RAL Classic<br>match</h1>

                    <div class="h2ral-input-bar">
                        <button id="h2ralSwatchBtn" type="button" class="h2ral-swatch-btn" title="Pick color" aria-label="Open color picker"></button>
                        <input id="h2ralHexInput" type="text" class="h2ral-hex-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="HEX Color">
                        <button id="h2ralRandomBtn" type="button" class="h2ral-shuffle-inline" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>

                    <div class="h2ral-presets" role="list" aria-label="Quick color presets">
                        ${H2RAL_PRESETS.map((hx) => `
                            <button type="button" class="h2ral-preset-dot" style="background:${hx};" data-h2ral-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2ral-series-wrap">
                        <select id="h2ralSeriesSelect" class="h2ral-series-select" aria-label="Filter RAL series">
                            ${seriesOptionsHtml}
                        </select>
                        <svg class="h2ral-series-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 6l4 4 4-4"/>
                        </svg>
                    </div>

                    <div id="h2ralBestBox" class="h2ral-best-box"></div>
                </div>

                <div class="h2ral-compare-col">
                    <div id="h2ralSplitStage" class="h2ral-split-stage" role="slider" aria-label="Drag to compare input HEX and RAL Classic color" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
                        <div id="h2ralSplitLeft" class="h2ral-split-left"></div>
                        <div id="h2ralSplitRight" class="h2ral-split-right"></div>
                        <div id="h2ralSplitLine" class="h2ral-split-line">
                            <span class="h2ral-split-handle" aria-hidden="true">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M9 18l-6-6 6-6"/>
                                    <path d="M15 6l6 6-6 6"/>
                                </svg>
                            </span>
                        </div>
                    </div>

                    <div class="h2ral-split-footer">
                        <div class="h2ral-foot-chip">
                            <span id="h2ralFootLeftDot" class="h2ral-foot-dot"></span>
                            <span id="h2ralFootLeftHex">${toolState.converterHex}</span>
                        </div>
                        <button id="h2ralPreviewBtn" type="button" class="h2ral-preview-btn">Preview</button>
                        <div class="h2ral-foot-chip is-right">
                            <span id="h2ralFootRightDot" class="h2ral-foot-dot"></span>
                            <span id="h2ralFootRightHex">#008F39</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Closest 5 Samples -->
            <section class="h2ral-samples-section" aria-labelledby="h2ralSamplesHeading">
                <div class="h2ral-samples-head">
                    <h2 id="h2ralSamplesHeading" class="h2ral-samples-title">Closest samples</h2>
                    <button id="h2ralExploreBtn" type="button" class="h2ral-explore-link">
                        <span>Explore RAL Classic</span>
                        <span aria-hidden="true">→</span>
                    </button>
                </div>
                <div id="h2ralSamplesGrid" class="h2ral-samples-grid"></div>
                <p class="h2ral-disclaimer">Screen and CMYK matches are approximations. Confirm with a physical sample before production.</p>
            </section>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2ralMoreHeading">
                <h2 id="h2ralMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2ralMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2ralMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${H2RAL_CHIPS.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2ral-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- Guide Section -->
            <section class="h2r-guide-section" aria-labelledby="h2ralGuideHeading">
                <h2 id="h2ralGuideHeading" class="h2r-guide-title">HEX to RAL Converter</h2>
                <p class="h2r-guide-sub">Enter or pick any HEX, RGB, or HSL color to find the top 5 closest matches across all ${RAL_ITEMS.length} official RAL Classic paint &amp; powder-coating codes ranked by CIELAB ΔE distance.</p>
            </section>
        `;

        const swatchBtn = document.getElementById('h2ralSwatchBtn');
        const hexInput = document.getElementById('h2ralHexInput');
        const seriesSelect = document.getElementById('h2ralSeriesSelect');
        const bestBox = document.getElementById('h2ralBestBox');
        const splitStage = document.getElementById('h2ralSplitStage');
        const splitLeft = document.getElementById('h2ralSplitLeft');
        const splitRight = document.getElementById('h2ralSplitRight');
        const splitLine = document.getElementById('h2ralSplitLine');
        const footLeftDot = document.getElementById('h2ralFootLeftDot');
        const footLeftHex = document.getElementById('h2ralFootLeftHex');
        const footRightDot = document.getElementById('h2ralFootRightDot');
        const footRightHex = document.getElementById('h2ralFootRightHex');
        const samplesGrid = document.getElementById('h2ralSamplesGrid');
        const moreDot = document.getElementById('h2ralMoreDot');
        const moreHex = document.getElementById('h2ralMoreHex');
        const pinTopBtn = document.getElementById('h2ralPinTopBtn');
        const pinTopLabel = document.getElementById('h2ralPinTopLabel');
        const recentBtn = document.getElementById('h2ralRecentBtn');
        const recentPop = document.getElementById('h2ralRecentPopover');
        const recentList = document.getElementById('h2ralRecentList');

        let currentMatches = [];
        let activeMatch = null;

        const flashPill = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.classList.add('is-copied');
            const svg = btn.querySelector('svg');
            if (svg) svg.outerHTML = PK_ICON_CHECK;
            clearTimeout(btn._t);
            btn._t = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const syncSplitPosition = () => {
            splitStage.style.setProperty('--cut', `${splitPct}%`);
            splitRight.style.clipPath = `inset(0 0 0 ${splitPct}%)`;
            splitLine.style.left = `${splitPct}%`;
            if (rangeOverlay) rangeOverlay.value = String(Math.round(splitPct));
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    activeRalNum = null;
                    updateUI(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const bindCopyPills = (root) => {
            root.querySelectorAll('[data-ral-copy]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(btn.dataset.ralCopy, btn.dataset.ralLabel || 'RAL');
                    flashPill(btn);
                });
            });
        };

        const renderMatchViews = () => {
            const hex = toolState.converterHex.toUpperCase();
            currentMatches = computeMatches(hex, selectedSeries, 5);
            activeMatch = currentMatches.find((m) => m.item.num === activeRalNum) || currentMatches[0];
            if (!activeMatch) return;
            activeRalNum = activeMatch.item.num;

            const best = activeMatch;
            const gInfo = groupById[best.item.group] || { short: 'Classic' };
            const bestCmykStr = `${best.cmyk.c}%, ${best.cmyk.m}%, ${best.cmyk.y}%, ${best.cmyk.k}%`;

            // Left best-match summary
            bestBox.innerHTML = `
                <span class="h2ral-best-meta">${best === currentMatches[0] ? 'Closest match' : 'Selected sample'} · ${best.matchPct.toFixed(1)}% match · ΔE ${best.deltaE.toFixed(2)}</span>
                <button type="button" class="h2ral-best-title" data-ral-open="${best.item.num}">
                    <span>${best.item.code} ${best.item.name}</span>
                    <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                </button>
                <span class="h2ral-best-series">${gInfo.short} series</span>
                <div class="h2ral-pills-row">
                    <button type="button" class="h2ral-pill-btn" data-ral-copy="${best.item.code}" data-ral-label="RAL code"><span>${best.item.code}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-ral-copy="${best.item.name}" data-ral-label="RAL name"><span>Name</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-ral-copy="${best.item.hex}" data-ral-label="HEX"><span>${best.item.hex}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-ral-copy="cmyk(${best.cmyk.c}% ${best.cmyk.m}% ${best.cmyk.y}% ${best.cmyk.k}%)" data-ral-label="CMYK ${bestCmykStr}"><span>CMYK</span>${PK_ICON_COPY}</button>
                </div>
            `;
            bindCopyPills(bestBox);
            bestBox.querySelectorAll('[data-ral-open]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenTool('ral', { q: b.dataset.ralOpen }));
            });

            // Right split-compare stage
            splitLeft.style.background = hex;
            splitRight.style.background = best.item.hex;
            footLeftDot.style.background = hex;
            footLeftHex.textContent = hex;
            footRightDot.style.background = best.item.hex;
            footRightHex.textContent = best.item.hex;
            syncSplitPosition();

            // Closest 5 sample cards
            samplesGrid.innerHTML = currentMatches.map((m) => {
                const isViewing = m.item.num === activeMatch.item.num;
                const grp = groupById[m.item.group] || { short: 'Classic' };
                const cmykText = `${m.cmyk.c} / ${m.cmyk.m} / ${m.cmyk.y} / ${m.cmyk.k}`;
                const cmykCss = `cmyk(${m.cmyk.c}% ${m.cmyk.m}% ${m.cmyk.y}% ${m.cmyk.k}%)`;
                return `
                    <article class="h2ral-sample-card ${isViewing ? 'is-viewing' : ''}" data-ral-card="${m.item.num}">
                        <div class="h2ral-sample-swatch-wrap" data-ral-compare="${m.item.num}" title="Compare ${m.item.code}">
                            <div class="h2ral-sample-swatch">
                                <span style="background:${hex};"></span>
                                <span style="background:${m.item.hex};"></span>
                            </div>
                        </div>
                        <div class="h2ral-sample-meta-row">
                            <span>${m.matchPct.toFixed(1)}% match</span>
                            <button type="button" class="h2ral-compare-btn" data-ral-compare="${m.item.num}">
                                <span>${isViewing ? 'Viewing' : 'Compare'}</span>
                                <span aria-hidden="true">⇄</span>
                            </button>
                        </div>
                        <button type="button" class="h2ral-sample-name" data-ral-open="${m.item.num}">
                            <span>${m.item.code} ${m.item.name}</span>
                            <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                        </button>
                        <div class="h2ral-sample-sub">
                            ${grp.short} · ΔE ${m.deltaE.toFixed(2)}<br>
                            CMYK ≈ ${cmykText} · ${m.ink}% ink
                        </div>
                        <div class="h2ral-pills-row">
                            <button type="button" class="h2ral-pill-btn" data-ral-copy="${m.item.code}" data-ral-label="RAL code"><span>${m.item.code}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-ral-copy="${m.item.name}" data-ral-label="RAL name"><span>Name</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-ral-copy="${m.item.hex}" data-ral-label="HEX"><span>${m.item.hex}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-ral-copy="${cmykCss}" data-ral-label="CMYK"><span>CMYK</span>${PK_ICON_COPY}</button>
                        </div>
                        <button type="button" class="h2ral-inspect-link" data-ral-inspect="${m.item.hex}" data-ral-code="${m.item.code}">
                            <span>Inspect ${m.item.hex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </article>
                `;
            }).join('');

            bindCopyPills(samplesGrid);
            samplesGrid.querySelectorAll('[data-ral-compare]').forEach((el) => {
                el.addEventListener('click', () => {
                    activeRalNum = el.dataset.ralCompare;
                    renderMatchViews();
                });
            });
            samplesGrid.querySelectorAll('[data-ral-open]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenTool('ral', { q: b.dataset.ralOpen }));
            });
            samplesGrid.querySelectorAll('[data-ral-inspect]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenInspector(makeBridgeFromHex(b.dataset.ralInspect, b.dataset.ralCode, state)));
            });
        };

        const updateUI = (skipInput) => {
            const hex = toolState.converterHex.toUpperCase();
            swatchBtn.style.background = hex;
            if (!skipInput && document.activeElement !== hexInput) hexInput.value = hex;
            moreDot.style.background = hex;
            moreHex.textContent = hex;
            mount.querySelectorAll('[data-h2ral-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2ralPreset.toUpperCase() === hex);
            });
            renderMatchViews();
            syncPinBtn();
        };

        // Interactive split drag handle
        let splitDragging = false;
        const setSplitFromEvent = (ev) => {
            const rect = splitStage.getBoundingClientRect();
            const pct = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
            splitPct = Math.min(96, Math.max(4, pct));
            syncSplitPosition();
        };
        splitStage.addEventListener('pointerdown', (e) => {
            splitDragging = true;
            splitStage.setPointerCapture(e.pointerId);
            setSplitFromEvent(e);
        });
        splitStage.addEventListener('pointermove', (e) => {
            if (!splitDragging) return;
            setSplitFromEvent(e);
        });
        const stopSplitDrag = () => { splitDragging = false; };
        splitStage.addEventListener('pointerup', stopSplitDrag);
        splitStage.addEventListener('pointercancel', stopSplitDrag);

        // Bindings
        document.getElementById('h2ralBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        document.getElementById('h2ralExploreBtn').addEventListener('click', () => handlers.onOpenTool('ral'));
        document.getElementById('h2ralPreviewBtn').addEventListener('click', () => {
            if (activeMatch) handlers.onOpenInspector(makeBridgeFromHex(activeMatch.item.hex, activeMatch.item.code, state));
        });

        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2ralClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2ralRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.45 + Math.random() * 0.48, 0.46 + Math.random() * 0.48);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            activeRalNum = null;
            recordRecent(hx);
            renderRecentList();
            updateUI(false);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    activeRalNum = null;
                    updateUI(false);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                activeRalNum = null;
                updateUI(true);
            }
        });
        hexInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        seriesSelect.addEventListener('change', () => {
            selectedSeries = seriesSelect.value || 'all';
            activeRalNum = null;
            renderMatchViews();
        });

        mount.querySelectorAll('[data-h2ral-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2ralPreset;
                syncConverterFromHex(hx);
                activeRalNum = null;
                recordRecent(hx);
                renderRecentList();
                updateUI(false);
            });
        });

        mount.querySelectorAll('[data-h2ral-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2ralChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-pt') {
                    handlers.onOpenTool('hex-to-pantone', { hex: cleanHex });
                } else if (cid === 'hex-to-tw' || cid === 'hex-to-tailwind') {
                    handlers.onOpenTool('hex-to-tailwind', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(false);
    }

    const H2PT_PRESETS = ['#E4002B', '#003DA5', '#009A6E', '#FF6F61', '#F0BA95', '#A47864', '#0F4C81', '#F5DF4D'];

    const H2PT_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-paint', label: 'HEX to Paint' },
        { id: 'hex-to-tw',    label: 'HEX to Tailwind' }
    ];

    function renderHexToPantoneStudio(mount, state, handlers) {
        const gfxItems = (App.GraphicPalette && App.GraphicPalette.items) || [];
        const cotyItems = (App.RalTailwind && App.RalTailwind.PT_COLORS_OF_YEAR) || [];

        const toOkVec = (r8, g8, b8) => {
            const ok = srgbToOklch(r8 / 255, g8 / 255, b8 / 255);
            const rad = (ok.H * Math.PI) / 180;
            return { L: ok.L, a: ok.C * Math.cos(rad), b: ok.C * Math.sin(rad) };
        };

        const ALL_PT = [
            ...gfxItems.map((it) => ({
                key: `g:${it.suffix}`,
                shortCode: `${it.suffix} C`,
                displayName: `Pantone ${it.suffix} C`,
                query: it.suffix,
                hex: it.hex.toUpperCase(),
                r8: it.r8,
                g8: it.g8,
                b8: it.b8,
                collection: 'coated',
                oklab: toOkVec(it.r8, it.g8, it.b8)
            })),
            ...cotyItems.map((y) => ({
                key: `y:${y.year}:${y.rawCode}`,
                shortCode: `${y.rawCode} TCX`,
                displayName: `Pantone ${y.name} (${y.year})`,
                query: y.rawCode,
                hex: y.hex.toUpperCase(),
                r8: y.r8,
                g8: y.g8,
                b8: y.b8,
                collection: 'coty',
                oklab: y.oklab || toOkVec(y.r8, y.g8, y.b8)
            }))
        ];

        const coatedCount = gfxItems.length;
        const cotyCount = cotyItems.length;
        const totalCount = ALL_PT.length;

        let selectedCol = 'all';
        let activeKey = null;
        let splitPct = 50;
        let previewMode = 'card'; // 'card' | 'flat'

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const computeMatches = (hex, colId, limit) => {
            const rgb = hexToRgb8(hex) || { r: 48, g: 172, b: 98 };
            const tOk = toOkVec(rgb.r, rgb.g, rgb.b);
            const pool = colId === 'all' ? ALL_PT : ALL_PT.filter((it) => it.collection === colId);
            const scored = pool.map((item) => {
                const okD = Math.hypot(tOk.L - item.oklab.L, tOk.a - item.oklab.a, tOk.b - item.oklab.b);
                const matchPct = Math.max(0, Math.min(100, 100 - okD * 200));
                const cmyk = rgb8ToCmyk(item.r8, item.g8, item.b8);
                return { item, okDist: okD, matchPct, cmyk, ink: cmyk.c + cmyk.m + cmyk.y + cmyk.k };
            });
            scored.sort((a, b) => a.okDist - b.okDist);
            return scored.slice(0, limit || 6);
        };

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2ptBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">HEX to Pantone</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2ptPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2ptPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2ptRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2ptRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2ptClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2ptRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Hero 2-Column Tilted Swatch Card Split-Compare -->
            <div class="h2ral-hero-grid">
                <div class="h2ral-left-col">
                    <h1 class="h2ral-title">Pantone match</h1>

                    <div class="h2ral-input-bar">
                        <button id="h2ptSwatchBtn" type="button" class="h2ral-swatch-btn" title="Pick color" aria-label="Open color picker"></button>
                        <input id="h2ptHexInput" type="text" class="h2ral-hex-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="HEX Color">
                        <button id="h2ptRandomBtn" type="button" class="h2ral-shuffle-inline" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>

                    <div class="h2ral-presets" role="list" aria-label="Quick color presets">
                        ${H2PT_PRESETS.map((hx) => `
                            <button type="button" class="h2ral-preset-dot" style="background:${hx};" data-h2pt-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2ral-series-wrap">
                        <select id="h2ptColSelect" class="h2ral-series-select" aria-label="Filter Pantone collection">
                            <option value="all">All colors (${totalCount})</option>
                            <option value="coated">Solid Coated (${coatedCount})</option>
                            <option value="coty">Color of the Year (${cotyCount})</option>
                        </select>
                        <svg class="h2ral-series-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 6l4 4 4-4"/>
                        </svg>
                    </div>

                    <div id="h2ptBestBox" class="h2ral-best-box"></div>
                </div>

                <div class="h2ral-compare-col">
                    <div id="h2ptSplitStage" class="h2ral-split-stage h2pt-split-stage" style="--cut:50%;">
                        <div id="h2ptSplitLeft" class="h2ral-split-left h2pt-side">
                            <div class="h2pt-card h2pt-card-left">
                                <div id="h2ptCardLeftColor" class="h2pt-card-color"></div>
                                <div class="h2pt-card-foot">
                                    <span class="h2pt-card-brand">SCREEN</span>
                                    <span id="h2ptCardLeftCode" class="h2pt-card-code">#30AC62</span>
                                </div>
                            </div>
                        </div>
                        <div id="h2ptSplitRight" class="h2ral-split-right h2pt-side">
                            <div class="h2pt-card h2pt-card-right">
                                <div id="h2ptCardRightColor" class="h2pt-card-color"></div>
                                <div class="h2pt-card-foot">
                                    <span class="h2pt-card-brand">PANTONE</span>
                                    <span id="h2ptCardRightCode" class="h2pt-card-code">2247 C</span>
                                </div>
                            </div>
                        </div>
                        <div id="h2ptSplitLine" class="h2ral-split-line">
                            <span class="h2ral-split-handle" aria-hidden="true">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M9 18l-6-6 6-6"/>
                                    <path d="M15 6l6 6-6 6"/>
                                </svg>
                            </span>
                        </div>
                        <input id="h2ptRangeOverlay" type="range" min="0" max="100" value="50" class="h2pt-range-overlay" aria-label="Reveal source versus match">
                    </div>

                    <div class="h2ral-split-footer">
                        <div class="h2ral-foot-chip">
                            <span id="h2ptFootLeftDot" class="h2ral-foot-dot"></span>
                            <span id="h2ptFootLeftHex">${toolState.converterHex}</span>
                        </div>
                        <button id="h2ptModeToggle" type="button" class="h2ral-preview-btn">Flat</button>
                        <div class="h2ral-foot-chip is-right">
                            <span id="h2ptFootRightDot" class="h2ral-foot-dot"></span>
                            <span id="h2ptFootRightHex">#45B25E</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Closest 6 Samples -->
            <section class="h2ral-samples-section" aria-labelledby="h2ptSamplesHeading">
                <div class="h2ral-samples-head">
                    <h2 id="h2ptSamplesHeading" class="h2ral-samples-title">Closest samples</h2>
                    <button id="h2ptExploreBtn" type="button" class="h2ral-explore-link">
                        <span>Explore Pantone</span>
                        <span aria-hidden="true">→</span>
                    </button>
                </div>
                <div id="h2ptSamplesGrid" class="h2ral-samples-grid"></div>
                <p class="h2ral-disclaimer">Screen and CMYK matches are approximations. Confirm with a physical sample before production.</p>
                <button id="h2ptPrintBtn" type="button" class="h2pt-print-link">
                    <span>Check printability</span>
                    <span aria-hidden="true">→</span>
                </button>
            </section>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2ptMoreHeading">
                <h2 id="h2ptMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2ptMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2ptMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${H2PT_CHIPS.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2pt-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- Guide Section -->
            <section class="h2r-guide-section" aria-labelledby="h2ptGuideHeading">
                <h2 id="h2ptGuideHeading" class="h2r-guide-title">Find the closest Pantone PMS color</h2>
                <p class="h2r-guide-sub">Paste any HEX, RGB, or HSL value to find the closest Pantone Solid Coated and Color of the Year references across ${totalCount.toLocaleString('en-US')} entries using perceptual OKLab matching.</p>
            </section>
        `;

        const swatchBtn = document.getElementById('h2ptSwatchBtn');
        const hexInput = document.getElementById('h2ptHexInput');
        const colSelect = document.getElementById('h2ptColSelect');
        const bestBox = document.getElementById('h2ptBestBox');
        const splitStage = document.getElementById('h2ptSplitStage');
        const splitLeft = document.getElementById('h2ptSplitLeft');
        const splitRight = document.getElementById('h2ptSplitRight');
        const splitLine = document.getElementById('h2ptSplitLine');
        const rangeOverlay = document.getElementById('h2ptRangeOverlay');
        const cardLeftColor = document.getElementById('h2ptCardLeftColor');
        const cardLeftCode = document.getElementById('h2ptCardLeftCode');
        const cardRightColor = document.getElementById('h2ptCardRightColor');
        const cardRightCode = document.getElementById('h2ptCardRightCode');
        const footLeftDot = document.getElementById('h2ptFootLeftDot');
        const footLeftHex = document.getElementById('h2ptFootLeftHex');
        const footRightDot = document.getElementById('h2ptFootRightDot');
        const footRightHex = document.getElementById('h2ptFootRightHex');
        const modeToggle = document.getElementById('h2ptModeToggle');
        const samplesGrid = document.getElementById('h2ptSamplesGrid');
        const moreDot = document.getElementById('h2ptMoreDot');
        const moreHex = document.getElementById('h2ptMoreHex');
        const pinTopBtn = document.getElementById('h2ptPinTopBtn');
        const pinTopLabel = document.getElementById('h2ptPinTopLabel');
        const recentBtn = document.getElementById('h2ptRecentBtn');
        const recentPop = document.getElementById('h2ptRecentPopover');
        const recentList = document.getElementById('h2ptRecentList');

        let currentMatches = [];
        let activeMatch = null;

        const flashPill = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.classList.add('is-copied');
            const svg = btn.querySelector('svg');
            if (svg) svg.outerHTML = PK_ICON_CHECK;
            clearTimeout(btn._t);
            btn._t = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const syncSplitPosition = () => {
            splitStage.style.setProperty('--cut', `${splitPct}%`);
            splitRight.style.clipPath = `inset(0 0 0 ${splitPct}%)`;
            splitLine.style.left = `${splitPct}%`;
            if (rangeOverlay) rangeOverlay.value = String(Math.round(splitPct));
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    activeKey = null;
                    updateUI(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const bindCopyPills = (root) => {
            root.querySelectorAll('[data-pt-copy]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(btn.dataset.ptCopy, btn.dataset.ptLabel || 'Pantone');
                    flashPill(btn);
                });
            });
        };

        const renderMatchViews = () => {
            const hex = toolState.converterHex.toUpperCase();
            currentMatches = computeMatches(hex, selectedCol, 6);
            activeMatch = currentMatches.find((m) => m.item.key === activeKey) || currentMatches[0];
            if (!activeMatch) return;
            activeKey = activeMatch.item.key;

            const best = activeMatch;
            const cmykCss = `cmyk(${best.cmyk.c}% ${best.cmyk.m}% ${best.cmyk.y}% ${best.cmyk.k}%)`;

            bestBox.innerHTML = `
                <span class="h2ral-best-meta">${best === currentMatches[0] ? 'Closest match' : 'Selected sample'} · ${best.matchPct.toFixed(1)}% match · OKLab ΔE ${best.okDist.toFixed(4)}</span>
                <button type="button" class="h2ral-best-title" data-pt-open="${best.item.query}">
                    <span>${best.item.displayName}</span>
                    <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                </button>
                <div class="h2ral-pills-row">
                    <button type="button" class="h2ral-pill-btn" data-pt-copy="${best.item.shortCode}" data-pt-label="Pantone code"><span>${best.item.shortCode}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-pt-copy="${best.item.hex}" data-pt-label="HEX"><span>${best.item.hex}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-pt-copy="${cmykCss}" data-pt-label="CMYK"><span>CMYK</span>${PK_ICON_COPY}</button>
                </div>
            `;
            bindCopyPills(bestBox);
            bestBox.querySelectorAll('[data-pt-open]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenTool('pt', { q: b.dataset.ptOpen }));
            });

            // Right tilted cards + flat fallback colors
            splitLeft.style.setProperty('--flat-color', hex);
            splitRight.style.setProperty('--flat-color', best.item.hex);
            cardLeftColor.style.background = hex;
            cardLeftCode.textContent = hex;
            cardRightColor.style.background = best.item.hex;
            cardRightCode.textContent = best.item.shortCode;
            footLeftDot.style.background = hex;
            footLeftHex.textContent = hex;
            footRightDot.style.background = best.item.hex;
            footRightHex.textContent = best.item.hex;
            syncSplitPosition();

            // Top 6 Closest Samples grid
            samplesGrid.innerHTML = currentMatches.map((m) => {
                const isViewing = m.item.key === activeMatch.item.key;
                const cmykText = `${m.cmyk.c} / ${m.cmyk.m} / ${m.cmyk.y} / ${m.cmyk.k}`;
                const mCss = `cmyk(${m.cmyk.c}% ${m.cmyk.m}% ${m.cmyk.y}% ${m.cmyk.k}%)`;
                return `
                    <article class="h2ral-sample-card ${isViewing ? 'is-viewing' : ''}" data-pt-card="${m.item.key}">
                        <div class="h2ral-sample-swatch-wrap" data-pt-compare="${m.item.key}" title="Compare ${m.item.displayName}">
                            <div class="h2ral-sample-swatch">
                                <span style="background:${hex};"></span>
                                <span style="background:${m.item.hex};"></span>
                            </div>
                        </div>
                        <div class="h2ral-sample-meta-row">
                            <span>${m.matchPct.toFixed(1)}% match</span>
                            <button type="button" class="h2ral-compare-btn" data-pt-compare="${m.item.key}">
                                <span>${isViewing ? 'Viewing' : 'Compare'}</span>
                                <span aria-hidden="true">⇄</span>
                            </button>
                        </div>
                        <button type="button" class="h2ral-sample-name" data-pt-open="${m.item.query}">
                            <span>${m.item.displayName}</span>
                            <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                        </button>
                        <div class="h2ral-sample-sub">
                            OKLab ΔE ${m.okDist.toFixed(4)}<br>
                            CMYK ≈ ${cmykText} · ${m.ink}% ink
                        </div>
                        <div class="h2ral-pills-row">
                            <button type="button" class="h2ral-pill-btn" data-pt-copy="${m.item.shortCode}" data-pt-label="Pantone code"><span>${m.item.shortCode}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-pt-copy="${m.item.hex}" data-pt-label="HEX"><span>${m.item.hex}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-pt-copy="${mCss}" data-pt-label="CMYK"><span>CMYK</span>${PK_ICON_COPY}</button>
                        </div>
                        <button type="button" class="h2ral-inspect-link" data-pt-inspect="${m.item.hex}" data-pt-code="${m.item.shortCode}">
                            <span>Inspect ${m.item.hex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </article>
                `;
            }).join('');

            bindCopyPills(samplesGrid);
            samplesGrid.querySelectorAll('[data-pt-compare]').forEach((el) => {
                el.addEventListener('click', () => {
                    activeKey = el.dataset.ptCompare;
                    renderMatchViews();
                });
            });
            samplesGrid.querySelectorAll('[data-pt-open]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenTool('pt', { q: b.dataset.ptOpen }));
            });
            samplesGrid.querySelectorAll('[data-pt-inspect]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenInspector(makeBridgeFromHex(b.dataset.ptInspect, `PT ${b.dataset.ptCode}`, state)));
            });
        };

        const updateUI = (skipInput) => {
            const hex = toolState.converterHex.toUpperCase();
            swatchBtn.style.background = hex;
            if (!skipInput && document.activeElement !== hexInput) hexInput.value = hex;
            moreDot.style.background = hex;
            moreHex.textContent = hex;
            mount.querySelectorAll('[data-h2pt-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2ptPreset.toUpperCase() === hex);
            });
            renderMatchViews();
            syncPinBtn();
        };

        // Native accessible range slider (supports drag, click, touch & keyboard arrows)
        if (rangeOverlay) {
            rangeOverlay.addEventListener('input', () => {
                splitPct = Math.min(100, Math.max(0, Number(rangeOverlay.value)));
                syncSplitPosition();
            });
        }

        modeToggle.addEventListener('click', () => {
            previewMode = previewMode === 'card' ? 'flat' : 'card';
            splitStage.classList.toggle('is-flat', previewMode === 'flat');
            modeToggle.textContent = previewMode === 'card' ? 'Flat' : 'Cards';
        });

        // Bindings
        document.getElementById('h2ptBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        document.getElementById('h2ptExploreBtn').addEventListener('click', () => handlers.onOpenTool('pt'));
        document.getElementById('h2ptPrintBtn').addEventListener('click', () => {
            if (activeMatch) {
                handlers.onOpenInspector(makeBridgeFromHex(activeMatch.item.hex, `PT ${activeMatch.item.shortCode}`, state));
            }
        });

        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2ptClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2ptRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.45 + Math.random() * 0.48, 0.46 + Math.random() * 0.48);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            activeKey = null;
            recordRecent(hx);
            renderRecentList();
            updateUI(false);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    activeKey = null;
                    updateUI(false);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                activeKey = null;
                updateUI(true);
            }
        });
        hexInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        colSelect.addEventListener('change', () => {
            selectedCol = colSelect.value || 'all';
            activeKey = null;
            renderMatchViews();
        });

        mount.querySelectorAll('[data-h2pt-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2ptPreset;
                syncConverterFromHex(hx);
                activeKey = null;
                recordRecent(hx);
                renderRecentList();
                updateUI(false);
            });
        });

        mount.querySelectorAll('[data-h2pt-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2ptChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-tw' || cid === 'hex-to-tailwind') {
                    handlers.onOpenTool('hex-to-tailwind', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(false);
    }

    const H2TW_PRESETS = ['#3B82F6', '#10B981', '#EC4899', '#EF4444', '#F59E0B', '#111827', '#F87171', '#0EA5E9'];

    const H2TW_CHIPS = [
        { id: 'hub',          label: 'Color converter' },
        { id: 'hex-to-rgb',   label: 'HEX to RGB' },
        { id: 'rgb-to-hex',   label: 'RGB to HEX' },
        { id: 'hex-to-hsl',   label: 'HEX to HSL' },
        { id: 'hsl-to-hex',   label: 'HSL to HEX' },
        { id: 'hex-to-oklch', label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex', label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',  label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',  label: 'CMYK to HEX' },
        { id: 'hex-to-ral',   label: 'HEX to RAL' },
        { id: 'hex-to-pt',    label: 'HEX to Pantone' },
        { id: 'hex-to-paint', label: 'HEX to Paint' }
    ];

    function renderHexToTailwindStudio(mount, state, handlers) {
        const { findNearestTailwind, TAILWIND_FLAT } = App.RalTailwind;

        let activeToken = null;
        let splitPct = 50;

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const computeMatches = (hex, limit) => {
            const rgb = hexToRgb8(hex) || { r: 255, g: 72, b: 33 };
            return findNearestTailwind(rgb.r, rgb.g, rgb.b, limit || 6).map((m) => {
                const ok = srgbToOklch(m.item.r8 / 255, m.item.g8 / 255, m.item.b8 / 255);
                const oklchStr = `oklch(${(ok.L * 100).toFixed(1)}% ${ok.C.toFixed(3)} ${ok.H.toFixed(1)})`;
                const matchPct = Math.max(0, Math.min(100, 100 - m.okDist * 200));
                return { item: m.item, okDist: m.okDist, deltaE: m.deltaE, matchPct, oklchStr };
            });
        };

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2twBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">HEX to Tailwind</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2twPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2twPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2twRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2twRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2twClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2twRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Hero 2-Column Split-Compare -->
            <div class="h2ral-hero-grid">
                <div class="h2ral-left-col h2tw-left-col">
                    <h1 class="h2ral-title h2tw-title">Tailwind match</h1>

                    <div class="h2ral-input-bar">
                        <button id="h2twSwatchBtn" type="button" class="h2ral-swatch-btn" title="Pick color" aria-label="Open color picker"></button>
                        <input id="h2twHexInput" type="text" class="h2ral-hex-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="HEX Color">
                        <button id="h2twRandomBtn" type="button" class="h2ral-shuffle-inline" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>

                    <div class="h2ral-presets" role="list" aria-label="Quick color presets">
                        ${H2TW_PRESETS.map((hx) => `
                            <button type="button" class="h2ral-preset-dot" style="background:${hx};" data-h2tw-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div id="h2twBestBox" class="h2ral-best-box h2tw-best-box"></div>
                </div>

                <div class="h2ral-compare-col">
                    <div id="h2twSplitStage" class="h2ral-split-stage h2tw-split-stage" role="slider" tabindex="0" aria-label="Drag to compare input HEX and Tailwind CSS color" aria-valuemin="4" aria-valuemax="96" aria-valuenow="50">
                        <div id="h2twSplitLeft" class="h2ral-split-left"></div>
                        <div id="h2twSplitRight" class="h2ral-split-right"></div>
                        <div id="h2twSplitLine" class="h2ral-split-line">
                            <span class="h2ral-split-handle" aria-hidden="true">
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M9 18l-6-6 6-6"/>
                                    <path d="M15 6l6 6-6 6"/>
                                </svg>
                            </span>
                        </div>
                    </div>

                    <div class="h2ral-split-footer">
                        <div class="h2ral-foot-chip">
                            <span id="h2twFootLeftDot" class="h2ral-foot-dot"></span>
                            <span id="h2twFootLeftHex">${toolState.converterHex}</span>
                        </div>
                        <button id="h2twPreviewBtn" type="button" class="h2ral-preview-btn">Preview</button>
                        <div class="h2ral-foot-chip is-right">
                            <span id="h2twFootRightDot" class="h2ral-foot-dot"></span>
                            <span id="h2twFootRightHex">#EF4444</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Closest 6 Samples -->
            <section class="h2ral-samples-section" aria-labelledby="h2twSamplesHeading">
                <div class="h2ral-samples-head">
                    <h2 id="h2twSamplesHeading" class="h2ral-samples-title">Closest samples</h2>
                    <button id="h2twExploreBtn" type="button" class="h2ral-explore-link">
                        <span>Explore Tailwind</span>
                        <span aria-hidden="true">→</span>
                    </button>
                </div>
                <div id="h2twSamplesGrid" class="h2ral-samples-grid"></div>
                <p class="h2ral-disclaimer">Classes are matched by OKLab distance.</p>
            </section>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2twMoreHeading">
                <h2 id="h2twMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2twMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2twMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${H2TW_CHIPS.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2tw-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- Guide Section -->
            <section class="h2r-guide-section" aria-labelledby="h2twGuideHeading">
                <h2 id="h2twGuideHeading" class="h2r-guide-title">Find the closest Tailwind CSS color class</h2>
                <p class="h2r-guide-sub">Paste or pick any HEX color code to match the top 6 closest utility classes across all ${TAILWIND_FLAT.length} official Tailwind CSS colors (22 families × 11 shades from 50 to 950), ranked by perceptual OKLab distance.</p>
            </section>
        `;

        const swatchBtn = document.getElementById('h2twSwatchBtn');
        const hexInput = document.getElementById('h2twHexInput');
        const bestBox = document.getElementById('h2twBestBox');
        const splitStage = document.getElementById('h2twSplitStage');
        const splitLeft = document.getElementById('h2twSplitLeft');
        const splitRight = document.getElementById('h2twSplitRight');
        const splitLine = document.getElementById('h2twSplitLine');
        const footLeftDot = document.getElementById('h2twFootLeftDot');
        const footLeftHex = document.getElementById('h2twFootLeftHex');
        const footRightDot = document.getElementById('h2twFootRightDot');
        const footRightHex = document.getElementById('h2twFootRightHex');
        const samplesGrid = document.getElementById('h2twSamplesGrid');
        const moreDot = document.getElementById('h2twMoreDot');
        const moreHex = document.getElementById('h2twMoreHex');
        const pinTopBtn = document.getElementById('h2twPinTopBtn');
        const pinTopLabel = document.getElementById('h2twPinTopLabel');
        const recentBtn = document.getElementById('h2twRecentBtn');
        const recentPop = document.getElementById('h2twRecentPopover');
        const recentList = document.getElementById('h2twRecentList');

        let currentMatches = [];
        let activeMatch = null;

        const flashPill = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.classList.add('is-copied');
            const svg = btn.querySelector('svg');
            if (svg) svg.outerHTML = PK_ICON_CHECK;
            clearTimeout(btn._t);
            btn._t = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const syncSplitPosition = () => {
            splitStage.style.setProperty('--cut', `${splitPct}%`);
            splitRight.style.clipPath = `inset(0 0 0 ${splitPct}%)`;
            splitLine.style.left = `${splitPct}%`;
            splitStage.setAttribute('aria-valuenow', String(Math.round(splitPct)));
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    activeToken = null;
                    updateUI(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const bindCopyPills = (root) => {
            root.querySelectorAll('[data-tw-copy]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(btn.dataset.twCopy, btn.dataset.twLabel || 'Tailwind');
                    flashPill(btn);
                });
            });
        };

        const openTwDetail = (token) => {
            const url = (App.Routes && App.Routes.getUrlForTailwindColor)
                ? App.Routes.getUrlForTailwindColor(token)
                : `standards.html?tab=tailwind&token=${encodeURIComponent(token)}`;
            global.location.href = url;
        };

        const buildCopyPills = (m) => `
            <div class="h2ral-pills-row">
                <button type="button" class="h2ral-pill-btn" data-tw-copy="bg-${m.item.token}" data-tw-label="Background class"><span>bg-${m.item.token}</span>${PK_ICON_COPY}</button>
                <button type="button" class="h2ral-pill-btn" data-tw-copy="text-${m.item.token}" data-tw-label="Text class"><span>text-${m.item.token}</span>${PK_ICON_COPY}</button>
                <button type="button" class="h2ral-pill-btn" data-tw-copy="border-${m.item.token}" data-tw-label="Border class"><span>border-${m.item.token}</span>${PK_ICON_COPY}</button>
                <button type="button" class="h2ral-pill-btn" data-tw-copy="${m.item.hex}" data-tw-label="HEX"><span>${m.item.hex}</span>${PK_ICON_COPY}</button>
                <button type="button" class="h2ral-pill-btn" data-tw-copy="${m.oklchStr}" data-tw-label="OKLCH"><span>OKLCH</span>${PK_ICON_COPY}</button>
            </div>
        `;

        const renderMatchViews = () => {
            const hex = toolState.converterHex.toUpperCase();
            currentMatches = computeMatches(hex, 6);
            activeMatch = currentMatches.find((m) => m.item.token === activeToken) || currentMatches[0];
            if (!activeMatch) return;
            activeToken = activeMatch.item.token;

            const best = activeMatch;

            // Left best-match summary
            bestBox.innerHTML = `
                <span class="h2ral-best-meta">${best === currentMatches[0] ? 'Closest match' : 'Selected sample'} · ${best.matchPct.toFixed(1)}% match · OKLab ΔE ${best.okDist.toFixed(4)}</span>
                <button type="button" class="h2ral-best-title" data-tw-open="${best.item.token}">
                    <span>${best.item.token}</span>
                    <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                </button>
                ${buildCopyPills(best)}
            `;
            bindCopyPills(bestBox);
            bestBox.querySelectorAll('[data-tw-open]').forEach((b) => {
                b.addEventListener('click', () => openTwDetail(b.dataset.twOpen));
            });

            // Right split-compare stage
            splitLeft.style.background = hex;
            splitRight.style.background = best.item.hex;
            footLeftDot.style.background = hex;
            footLeftHex.textContent = hex;
            footRightDot.style.background = best.item.hex;
            footRightHex.textContent = best.item.hex;
            syncSplitPosition();

            // Closest 6 sample cards
            samplesGrid.innerHTML = currentMatches.map((m) => {
                const isViewing = m.item.token === activeMatch.item.token;
                return `
                    <article class="h2ral-sample-card h2tw-sample-card ${isViewing ? 'is-viewing' : ''}" data-tw-card="${m.item.token}">
                        <div class="h2ral-sample-swatch-wrap" data-tw-compare="${m.item.token}" title="Compare ${m.item.token}">
                            <div class="h2ral-sample-swatch">
                                <span style="background:${hex};"></span>
                                <span style="background:${m.item.hex};"></span>
                            </div>
                        </div>
                        <div class="h2ral-sample-meta-row">
                            <span>${m.matchPct.toFixed(1)}% match</span>
                            <button type="button" class="h2ral-compare-btn" data-tw-compare="${m.item.token}">
                                <span>${isViewing ? 'Viewing' : 'Compare'}</span>
                                <span aria-hidden="true">⇄</span>
                            </button>
                        </div>
                        <button type="button" class="h2ral-sample-name" data-tw-open="${m.item.token}">
                            <span>${m.item.token}</span>
                            <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                        </button>
                        <div class="h2ral-sample-sub h2tw-sample-sub">
                            <span>OKLab ΔE ${m.okDist.toFixed(4)}</span>
                            <span class="h2tw-oklch-line">${m.oklchStr}</span>
                        </div>
                        ${buildCopyPills(m)}
                        <button type="button" class="h2ral-inspect-link" data-tw-inspect="${m.item.hex}" data-tw-token="${m.item.token}">
                            <span>Inspect ${m.item.hex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </article>
                `;
            }).join('');

            bindCopyPills(samplesGrid);
            samplesGrid.querySelectorAll('[data-tw-compare]').forEach((el) => {
                el.addEventListener('click', () => {
                    activeToken = el.dataset.twCompare;
                    renderMatchViews();
                });
            });
            samplesGrid.querySelectorAll('[data-tw-open]').forEach((b) => {
                b.addEventListener('click', () => openTwDetail(b.dataset.twOpen));
            });
            samplesGrid.querySelectorAll('[data-tw-inspect]').forEach((b) => {
                b.addEventListener('click', () => handlers.onOpenInspector(makeBridgeFromHex(b.dataset.twInspect, b.dataset.twToken, state)));
            });
        };

        const updateUI = (skipInput) => {
            const hex = toolState.converterHex.toUpperCase();
            swatchBtn.style.background = hex;
            if (!skipInput && document.activeElement !== hexInput) hexInput.value = hex;
            moreDot.style.background = hex;
            moreHex.textContent = hex;
            mount.querySelectorAll('[data-h2tw-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2twPreset.toUpperCase() === hex);
            });
            renderMatchViews();
            syncPinBtn();
        };

        // Interactive split drag handle + keyboard control
        let splitDragging = false;
        const setSplitFromEvent = (ev) => {
            const rect = splitStage.getBoundingClientRect();
            const pct = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
            splitPct = Math.min(96, Math.max(4, pct));
            syncSplitPosition();
        };
        splitStage.addEventListener('pointerdown', (e) => {
            splitDragging = true;
            splitStage.setPointerCapture(e.pointerId);
            setSplitFromEvent(e);
        });
        splitStage.addEventListener('pointermove', (e) => {
            if (!splitDragging) return;
            setSplitFromEvent(e);
        });
        const stopSplitDrag = () => { splitDragging = false; };
        splitStage.addEventListener('pointerup', stopSplitDrag);
        splitStage.addEventListener('pointercancel', stopSplitDrag);
        splitStage.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                splitPct = Math.max(4, splitPct - 4);
                syncSplitPosition();
            } else if (e.key === 'ArrowRight') {
                splitPct = Math.min(96, splitPct + 4);
                syncSplitPosition();
            }
        });

        // Bindings
        document.getElementById('h2twBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        document.getElementById('h2twExploreBtn').addEventListener('click', () => handlers.onOpenTool('tailwind'));
        document.getElementById('h2twPreviewBtn').addEventListener('click', () => {
            if (activeMatch) handlers.onOpenInspector(makeBridgeFromHex(activeMatch.item.hex, activeMatch.item.token, state));
        });

        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2twClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2twRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.45 + Math.random() * 0.48, 0.46 + Math.random() * 0.48);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            activeToken = null;
            recordRecent(hx);
            renderRecentList();
            updateUI(false);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    activeToken = null;
                    updateUI(false);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(hexInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                activeToken = null;
                updateUI(true);
            }
        });
        hexInput.addEventListener('change', () => {
            recordRecent(toolState.converterHex);
            renderRecentList();
        });

        mount.querySelectorAll('[data-h2tw-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const hx = b.dataset.h2twPreset;
                syncConverterFromHex(hx);
                activeToken = null;
                recordRecent(hx);
                renderRecentList();
                updateUI(false);
            });
        });

        mount.querySelectorAll('[data-h2tw-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2twChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else if (cid === 'hex-to-pt') {
                    handlers.onOpenTool('hex-to-pantone', { hex: cleanHex });
                } else if (cid === 'hex-to-rgb' || cid === 'rgb-to-hex' || cid === 'hex-to-hsl' || cid === 'hsl-to-hex' || cid === 'hex-to-oklch' || cid === 'oklch-to-hex' || cid === 'hex-to-cmyk' || cid === 'cmyk-to-hex' || cid === 'hex-to-ral' || cid === 'hex-to-paint') {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                } else {
                    toolState.converterView = 'hub';
                    toolState.converterId = cid;
                    toolState.converterPanelOpen = true;
                    handlers.onOpenTool('converter', { mode: cid, hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(false);
    }

    const H2PAINT_PRESETS = ['#F2F0E6', '#D8D3C8', '#9CA091', '#D6DAD2', '#48515D', '#474744', '#E8CBB8', '#3B525A'];

    const H2PAINT_CHIPS = [
        { id: 'hub',             label: 'Color converter' },
        { id: 'hex-to-rgb',      label: 'HEX to RGB' },
        { id: 'rgb-to-hex',      label: 'RGB to HEX' },
        { id: 'hex-to-hsl',      label: 'HEX to HSL' },
        { id: 'hsl-to-hex',      label: 'HSL to HEX' },
        { id: 'hex-to-oklch',    label: 'HEX to OKLCH' },
        { id: 'oklch-to-hex',    label: 'OKLCH to HEX' },
        { id: 'hex-to-cmyk',     label: 'HEX to CMYK' },
        { id: 'cmyk-to-hex',     label: 'CMYK to HEX' },
        { id: 'hex-to-ral',      label: 'HEX to RAL' },
        { id: 'hex-to-pantone',  label: 'HEX to Pantone' },
        { id: 'hex-to-tailwind', label: 'HEX to Tailwind' }
    ];

    function buildUnifiedPaintPool() {
        const { srgbToLab } = App.ColorMath;
        const specs = [
            { brandId: 'dulux',   brand: 'Dulux',        rows: App.DuluxData && App.DuluxData.DULUX_PAINTS },
            { brandId: 'kova',    brand: 'KOVA',         rows: App.KovaData && App.KovaData.KOVA_PAINTS },
            { brandId: 'mykolor', brand: 'MyKolor',      rows: App.MyKolorData && App.MyKolorData.MYKOLOR_PAINTS },
            { brandId: 'jymec',   brand: 'JYMEC',        rows: App.JymecData && App.JymecData.JYMEC_PAINTS },
            { brandId: 'nippon',  brand: 'Nippon Paint', rows: App.NipponData && App.NipponData.NIPPON_PAINTS },
            { brandId: 'expo',    brand: 'Expo',         rows: App.ExpoData && App.ExpoData.EXPO_PAINTS }
        ];
        const brands = [];
        const items = [];
        specs.forEach((spec) => {
            if (!Array.isArray(spec.rows) || !spec.rows.length) return;
            brands.push({ id: spec.brandId, name: spec.brand, count: spec.rows.length });
            spec.rows.forEach((p) => {
                const rgb = (p.r8 !== undefined && p.g8 !== undefined && p.b8 !== undefined)
                    ? { r: p.r8, g: p.g8, b: p.b8 }
                    : hexToRgb8(p.hex);
                if (!rgb) return;
                const lab = p.lab || srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
                const lrvVal = (p.lrv !== undefined && p.lrv !== null && p.lrv !== '')
                    ? Math.round(Number(p.lrv))
                    : Math.round(100 * (0.2126 * Math.pow(rgb.r / 255, 2.2) + 0.7152 * Math.pow(rgb.g / 255, 2.2) + 0.0722 * Math.pow(rgb.b / 255, 2.2)));
                const cleanHex = String(p.hex || rgb8ToHex(rgb.r, rgb.g, rgb.b)).toUpperCase();
                const descParts = [];
                if (p.tone) descParts.push(p.tone);
                if (p.familyVi) descParts.push(p.familyVi);
                else if (p.familyEn) descParts.push(p.familyEn);
                items.push({
                    key: `${spec.brandId}:${p.id || p.code || p.name}`,
                    id: p.id || '',
                    brandId: spec.brandId,
                    brand: p.brand || spec.brand,
                    name: p.name || p.code || cleanHex,
                    code: p.code || p.ccc || p.id || '',
                    hex: cleanHex,
                    r8: rgb.r,
                    g8: rgb.g,
                    b8: rgb.b,
                    lrv: Number.isFinite(lrvVal) ? lrvVal : 0,
                    lab,
                    desc: descParts.join(' · ') || spec.brand
                });
            });
        });
        return { brands, items };
    }

    function renderHexToPaintStudio(mount, state, handlers) {
        const { srgbToLab } = App.ColorMath;
        const { brands, items: ALL_PAINTS } = buildUnifiedPaintPool();
        const totalCount = ALL_PAINTS.length;
        const totalFmt = totalCount.toLocaleString('en-US');

        const initQs = App.Routes && App.Routes.readQueryParams ? App.Routes.readQueryParams() : {};
        const reqBrand = String(initQs.brand || '').toLowerCase();
        let selectedBrand = brands.some((b) => b.brandId === reqBrand) ? reqBrand : 'all';
        let activeKey = null;
        let splitPct = 50;
        const FINISH_MODES = [
            { id: 'flat',  label: 'Flat' },
            { id: 'satin', label: 'Satin' },
            { id: 'gloss', label: 'Gloss' },
            { id: 'solid', label: 'Solid' }
        ];
        let finishIdx = 0;

        const recordRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        const parseAnyColorToHex = (raw) => {
            const s = String(raw || '').trim();
            if (!s) return null;
            const hx = hexToRgb8(s);
            if (hx) return rgb8ToHex(hx.r, hx.g, hx.b).toUpperCase();
            const rgbM = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i)
                || s.match(/^([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)$/);
            if (rgbM) {
                const cl = (v) => Math.max(0, Math.min(255, Math.round(Number(v))));
                return rgb8ToHex(cl(rgbM[1]), cl(rgbM[2]), cl(rgbM[3])).toUpperCase();
            }
            const hslM = s.match(/^hsla?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?/i);
            if (hslM) {
                const h = ((Number(hslM[1]) % 360) + 360) % 360;
                const sat = Math.max(0, Math.min(100, Number(hslM[2]))) / 100;
                const lig = Math.max(0, Math.min(100, Number(hslM[3]))) / 100;
                const c = (1 - Math.abs(2 * lig - 1)) * sat;
                const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
                const m = lig - c / 2;
                let r = 0, g = 0, b = 0;
                if (h < 60) { r = c; g = x; }
                else if (h < 120) { r = x; g = c; }
                else if (h < 180) { g = c; b = x; }
                else if (h < 240) { g = x; b = c; }
                else if (h < 300) { r = x; b = c; }
                else { r = c; b = x; }
                return rgb8ToHex(Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)).toUpperCase();
            }
            return null;
        };

        const computeMatches = (hex, brandId, limit) => {
            const rgb = hexToRgb8(hex) || { r: 255, g: 72, b: 33 };
            const targetLab = srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const pool = brandId === 'all' ? ALL_PAINTS : ALL_PAINTS.filter((it) => it.brandId === brandId);
            const scored = pool.map((item) => {
                const dE = Math.hypot(
                    targetLab.L - item.lab.L,
                    targetLab.a - item.lab.a,
                    targetLab.b - item.lab.b
                );
                const matchPct = Math.max(0, Math.min(100, 100 - dE));
                const cmyk = rgb8ToCmyk(item.r8, item.g8, item.b8);
                return { item, deltaE: dE, matchPct, cmyk, ink: cmyk.c + cmyk.m + cmyk.y + cmyk.k };
            });
            scored.sort((a, b) => a.deltaE - b.deltaE);
            return scored.slice(0, limit || 6);
        };

        const escHtml = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

        const brandOptionsHtml = [
            `<option value="all">All brands (${totalFmt})</option>`,
            ...brands.map((b) => `<option value="${b.id}">${escHtml(b.name)} (${b.count.toLocaleString('en-US')})</option>`)
        ].join('');

        mount.innerHTML = `
            <div class="pk-topbar h2r-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="h2paintBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">HEX to Paint</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="h2paintPinTopBtn" type="button" class="pk-top-btn" title="Pin color">
                        ${PK_ICON_PIN}
                        <span id="h2paintPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="h2paintRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="h2paintRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="h2paintClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="h2paintRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Hero 2-Column: Square Paint Swatch Compare (LEFT) + Match Controls (RIGHT) -->
            <div class="h2paint-hero-grid">
                <div class="h2paint-visual-col">
                    <div class="h2paint-stage-shell">
                        <div id="h2paintStage" class="h2paint-square-stage is-finish-flat" style="--cut:50%;">
                            <div id="h2paintLayerLeft" class="h2paint-square-layer h2paint-layer-left">
                                <div id="h2paintSwatchLeft" class="h2paint-swatch-wrap" aria-hidden="true">
                                    <div class="h2paint-stroke h2paint-stroke-top"></div>
                                    <div class="h2paint-stroke h2paint-stroke-bot"></div>
                                </div>
                            </div>
                            <div id="h2paintLayerRight" class="h2paint-square-layer h2paint-layer-right">
                                <div id="h2paintSwatchRight" class="h2paint-swatch-wrap" aria-hidden="true">
                                    <div class="h2paint-stroke h2paint-stroke-top"></div>
                                    <div class="h2paint-stroke h2paint-stroke-bot"></div>
                                </div>
                            </div>

                            <div class="h2paint-corner-badges" aria-hidden="true">
                                <span id="h2paintBadgeLeft" class="h2paint-corner-badge is-left">
                                    <span id="h2paintBadgeLeftDot" class="h2paint-badge-dot"></span>
                                    <span>Input</span>
                                </span>
                                <span id="h2paintBadgeRight" class="h2paint-corner-badge is-right">
                                    <span id="h2paintBadgeRightText">Match</span>
                                    <span id="h2paintBadgeRightDot" class="h2paint-badge-dot"></span>
                                </span>
                            </div>

                            <div id="h2paintSplitLine" class="h2paint-split-line" aria-hidden="true">
                                <span class="h2paint-split-handle">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M9 17l-5-5 5-5"/>
                                        <path d="M15 7l5 5-5 5"/>
                                    </svg>
                                </span>
                            </div>
                            <input id="h2paintRange" type="range" min="2" max="98" value="50" class="h2paint-range-overlay" aria-label="Drag to compare input HEX and matched paint color">
                        </div>

                        <div class="h2paint-stage-dock">
                            <div class="h2paint-dock-compare">
                                <button id="h2paintFootLeftBtn" type="button" class="h2paint-hex-chip" title="Copy input HEX">
                                    <span id="h2paintFootLeftDot" class="h2paint-chip-swatch"></span>
                                    <span class="h2paint-chip-meta">
                                        <span class="h2paint-chip-label">Input</span>
                                        <span id="h2paintFootLeftHex" class="h2paint-chip-hex">${toolState.converterHex}</span>
                                    </span>
                                </button>

                                <span id="h2paintDockDelta" class="h2paint-dock-delta" title="Color difference (CIE Lab ΔE)">ΔE —</span>

                                <button id="h2paintFootRightBtn" type="button" class="h2paint-hex-chip is-right" title="Copy matched paint HEX">
                                    <span class="h2paint-chip-meta">
                                        <span id="h2paintFootRightLabel" class="h2paint-chip-label">Match</span>
                                        <span id="h2paintFootRightHex" class="h2paint-chip-hex">#CC554A</span>
                                    </span>
                                    <span id="h2paintFootRightDot" class="h2paint-chip-swatch"></span>
                                </button>
                            </div>

                            <div id="h2paintFinishSeg" class="h2paint-finish-seg" role="group" aria-label="Paint sheen preview">
                                ${FINISH_MODES.map((m, idx) => `
                                    <button type="button" class="h2paint-seg-btn ${idx === 0 ? 'is-active' : ''}" data-h2paint-finish="${m.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${m.label}</button>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>

                <div class="h2paint-info-col">
                    <h1 class="h2paint-title">Paint <em>match</em></h1>

                    <div class="h2ral-input-bar h2paint-input-bar">
                        <button id="h2paintSwatchBtn" type="button" class="h2ral-swatch-btn" title="Pick color" aria-label="Open color picker"></button>
                        <input id="h2paintHexInput" type="text" class="h2ral-hex-input" spellcheck="false" autocomplete="off" placeholder="#FF4821, rgb() or hsl()" aria-label="HEX, RGB or HSL color">
                        <button id="h2paintRandomBtn" type="button" class="h2ral-shuffle-inline" title="Random color" aria-label="Random color">
                            ${H2R_ICON_SHUFFLE}
                        </button>
                    </div>

                    <div class="h2ral-presets h2paint-presets" role="list" aria-label="Quick architectural paint presets">
                        ${H2PAINT_PRESETS.map((hx) => `
                            <button type="button" class="h2ral-preset-dot" style="background:${hx};" data-h2paint-preset="${hx}" title="${hx}" aria-label="Select ${hx}"></button>
                        `).join('')}
                    </div>

                    <div class="h2ral-series-wrap h2paint-brand-wrap">
                        <select id="h2paintBrandSelect" class="h2ral-series-select" aria-label="Filter paint brand">
                            ${brandOptionsHtml}
                        </select>
                        <svg class="h2ral-series-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 6l4 4 4-4"/>
                        </svg>
                    </div>

                    <div id="h2paintBestBox" class="h2ral-best-box h2paint-best-box"></div>
                </div>
            </div>

            <!-- Closest 6 Samples -->
            <section class="h2ral-samples-section h2paint-samples-section" aria-labelledby="h2paintSamplesHeading">
                <div class="h2ral-samples-head">
                    <h2 id="h2paintSamplesHeading" class="h2ral-samples-title">Closest samples</h2>
                    <a href="paint.html" class="h2ral-explore-link">
                        <span>Explore Paint</span>
                        <span aria-hidden="true">→</span>
                    </a>
                </div>
                <div id="h2paintSamplesGrid" class="h2ral-samples-grid h2paint-samples-grid"></div>
                <p class="h2ral-disclaimer h2paint-disclaimer">Digital references are approximate. Monitor calibration, lighting and sheen affect paint appearance. Check a physical paint chip before ordering.</p>
            </section>

            <!-- More Ways to Use -->
            <section class="cv-more-section h2r-more-section" aria-labelledby="h2paintMoreHeading">
                <h2 id="h2paintMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="h2paintMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="h2paintMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${H2PAINT_CHIPS.map((c) => `
                        <button type="button" class="cv-chip-btn" data-h2paint-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- Guide & Physical Paint Card -->
            <section class="h2r-guide-section h2paint-guide-section" aria-labelledby="h2paintGuideHeading">
                <h2 id="h2paintGuideHeading" class="h2r-guide-title">HEX to Paint Color Matcher</h2>
                <p class="h2r-guide-sub">Paste any HEX, RGB, or HSL color — or pick a shade visually — to find the top 6 closest matches across ${totalFmt} Dulux, KOVA, MyKolor, JYMEC, Nippon Paint, and Expo colors with LRV ratings and undertones.</p>

                <div class="h2paint-info-card">
                    <h3 class="h2paint-info-card-title">Digital sRGB screens vs. physical wall paint</h3>
                    <p class="h2paint-info-card-desc">Digital HEX codes represent emitted sRGB light, whereas architectural paints reflect ambient daylight and indoor bulbs across matte, eggshell, satin, or semi-gloss finishes. Treat digital HEX-to-paint matches as unofficial starting points to shortlist physical paint chips, and always inspect physical samples on multiple walls at different times of day.</p>
                    <div class="h2paint-info-actions">
                        <a href="paint.html" class="h2paint-info-pill">Browse all ${totalFmt} paint colors →</a>
                        <a href="converter.html?type=hex-to-ral" class="h2paint-info-pill" id="h2paintLinkRal">HEX to RAL converter</a>
                        <a href="converter.html?type=hex-to-pantone" class="h2paint-info-pill" id="h2paintLinkPt">HEX to Pantone converter</a>
                    </div>
                </div>
            </section>
        `;

        const stage = document.getElementById('h2paintStage');
        const layerLeft = document.getElementById('h2paintLayerLeft');
        const layerRight = document.getElementById('h2paintLayerRight');
        const swatchLeft = document.getElementById('h2paintSwatchLeft');
        const swatchRight = document.getElementById('h2paintSwatchRight');
        const badgeLeft = document.getElementById('h2paintBadgeLeft');
        const badgeLeftDot = document.getElementById('h2paintBadgeLeftDot');
        const badgeRight = document.getElementById('h2paintBadgeRight');
        const badgeRightText = document.getElementById('h2paintBadgeRightText');
        const badgeRightDot = document.getElementById('h2paintBadgeRightDot');
        const splitLine = document.getElementById('h2paintSplitLine');
        const rangeOverlay = document.getElementById('h2paintRange');
        const footLeftBtn = document.getElementById('h2paintFootLeftBtn');
        const footLeftDot = document.getElementById('h2paintFootLeftDot');
        const footLeftHex = document.getElementById('h2paintFootLeftHex');
        const footRightBtn = document.getElementById('h2paintFootRightBtn');
        const footRightDot = document.getElementById('h2paintFootRightDot');
        const footRightLabel = document.getElementById('h2paintFootRightLabel');
        const footRightHex = document.getElementById('h2paintFootRightHex');
        const dockDelta = document.getElementById('h2paintDockDelta');
        const finishSeg = document.getElementById('h2paintFinishSeg');
        const swatchBtn = document.getElementById('h2paintSwatchBtn');
        const hexInput = document.getElementById('h2paintHexInput');
        const brandSelect = document.getElementById('h2paintBrandSelect');
        if (brandSelect && selectedBrand !== 'all') {
            brandSelect.value = selectedBrand;
        }
        const bestBox = document.getElementById('h2paintBestBox');
        const samplesGrid = document.getElementById('h2paintSamplesGrid');
        const moreDot = document.getElementById('h2paintMoreDot');
        const moreHex = document.getElementById('h2paintMoreHex');
        const pinTopBtn = document.getElementById('h2paintPinTopBtn');
        const pinTopLabel = document.getElementById('h2paintPinTopLabel');
        const recentBtn = document.getElementById('h2paintRecentBtn');
        const recentPop = document.getElementById('h2paintRecentPopover');
        const recentList = document.getElementById('h2paintRecentList');
        const linkRal = document.getElementById('h2paintLinkRal');
        const linkPt = document.getElementById('h2paintLinkPt');

        let currentMatches = [];
        let activeMatch = null;

        const flashPill = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.classList.add('is-copied');
            const svg = btn.querySelector('svg');
            if (svg) svg.outerHTML = PK_ICON_CHECK;
            clearTimeout(btn._t);
            btn._t = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const isLightHex = (hx) => {
            const rgb = hexToRgb8(hx);
            if (!rgb) return false;
            return (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255 > 0.84;
        };

        const syncSplit = () => {
            stage.style.setProperty('--cut', `${splitPct}%`);
            layerRight.style.clipPath = `inset(0 0 0 ${splitPct}%)`;
            splitLine.style.left = `${splitPct}%`;
            if (rangeOverlay) rangeOverlay.value = String(Math.round(splitPct));
            if (badgeLeft) badgeLeft.classList.toggle('is-faded', splitPct < 24);
            if (badgeRight) badgeRight.classList.toggle('is-faded', splitPct > 76);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    activeKey = null;
                    updateUI(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const paintHref = (item) => `paint.html?brand=${encodeURIComponent(item.brandId)}&paint=${encodeURIComponent(item.id)}`;

        const bindCopyPills = (root) => {
            root.querySelectorAll('[data-paint-copy]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(btn.dataset.paintCopy, btn.dataset.paintLabel || 'Paint');
                    flashPill(btn);
                });
            });
        };

        const renderMatchViews = () => {
            const hex = toolState.converterHex.toUpperCase();
            currentMatches = computeMatches(hex, selectedBrand, 6);
            if (!currentMatches.length) {
                bestBox.innerHTML = `<span class="h2ral-best-meta">No paint datasets loaded.</span>`;
                samplesGrid.innerHTML = '';
                return;
            }
            activeMatch = currentMatches.find((m) => m.item.key === activeKey) || currentMatches[0];
            activeKey = activeMatch.item.key;

            const best = activeMatch;
            const cmykCss = `cmyk(${best.cmyk.c}% ${best.cmyk.m}% ${best.cmyk.y}% ${best.cmyk.k}%)`;
            const isClosest = best === currentMatches[0];

            bestBox.innerHTML = `
                <span class="h2ral-best-meta">${isClosest ? 'Closest match' : 'Selected sample'} · ${best.matchPct.toFixed(1)}% match · ΔE ${best.deltaE.toFixed(2)}</span>
                <a class="h2ral-best-title h2paint-best-link" href="${paintHref(best.item)}">
                    <span>${escHtml(best.item.name)}</span>
                    <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                </a>
                <div class="h2paint-best-sub">${escHtml(best.item.brand)} · ${escHtml(best.item.desc)}</div>
                <div class="h2ral-pills-row h2paint-pills-row">
                    <button type="button" class="h2ral-pill-btn" data-paint-copy="${escHtml(best.item.code)}" data-paint-label="Paint code"><span>${escHtml(best.item.code)}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-paint-copy="LRV ${best.item.lrv}" data-paint-label="LRV"><span>LRV ${best.item.lrv}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-paint-copy="${best.item.hex}" data-paint-label="HEX"><span>${best.item.hex}</span>${PK_ICON_COPY}</button>
                    <button type="button" class="h2ral-pill-btn" data-paint-copy="${cmykCss}" data-paint-label="CMYK"><span>CMYK</span>${PK_ICON_COPY}</button>
                </div>
            `;
            bindCopyPills(bestBox);

            // Update square paint swatch split colors
            stage.style.setProperty('--left-color', hex);
            stage.style.setProperty('--right-color', best.item.hex);
            swatchLeft.style.setProperty('--dab-color', hex);
            swatchRight.style.setProperty('--dab-color', best.item.hex);
            layerLeft.classList.toggle('is-light-swatch', isLightHex(hex));
            layerRight.classList.toggle('is-light-swatch', isLightHex(best.item.hex));
            footLeftDot.style.background = hex;
            footLeftHex.textContent = hex;
            footRightDot.style.background = best.item.hex;
            footRightHex.textContent = best.item.hex;
            if (footRightLabel) footRightLabel.textContent = best.item.brand || 'Match';
            if (badgeLeftDot) badgeLeftDot.style.background = hex;
            if (badgeRightDot) badgeRightDot.style.background = best.item.hex;
            if (badgeRightText) badgeRightText.textContent = best.item.brand || 'Match';
            if (dockDelta) dockDelta.textContent = `ΔE ${best.deltaE.toFixed(2)}`;
            syncSplit();

            // Top 6 Closest Samples cards
            samplesGrid.innerHTML = currentMatches.map((m) => {
                const isViewing = m.item.key === activeMatch.item.key;
                const cmykText = `${m.cmyk.c} / ${m.cmyk.m} / ${m.cmyk.y} / ${m.cmyk.k}`;
                const mCss = `cmyk(${m.cmyk.c}% ${m.cmyk.m}% ${m.cmyk.y}% ${m.cmyk.k}%)`;
                return `
                    <article class="h2ral-sample-card h2paint-sample-card ${isViewing ? 'is-viewing' : ''}" data-paint-card="${escHtml(m.item.key)}">
                        <div class="h2ral-sample-swatch-wrap" data-paint-compare="${escHtml(m.item.key)}" title="Compare ${escHtml(m.item.name)}">
                            <div class="h2ral-sample-swatch">
                                <span style="background:${hex};"></span>
                                <span style="background:${m.item.hex};"></span>
                            </div>
                        </div>
                        <div class="h2ral-sample-meta-row">
                            <span>${m.matchPct.toFixed(1)}% match</span>
                            <button type="button" class="h2ral-compare-btn" data-paint-compare="${escHtml(m.item.key)}">
                                <span>${isViewing ? 'Viewing' : 'Compare'}</span>
                                <span aria-hidden="true">⇄</span>
                            </button>
                        </div>
                        <a class="h2ral-sample-name h2paint-sample-link" href="${paintHref(m.item)}">
                            <span>${escHtml(m.item.name)}</span>
                            <span class="h2ral-ext-arrow" aria-hidden="true">↗</span>
                        </a>
                        <div class="h2ral-sample-sub">
                            ${escHtml(m.item.brand)} · ${escHtml(m.item.desc)} · ΔE ${m.deltaE.toFixed(2)}<br>
                            CMYK ≈ ${cmykText} · ${m.ink}% ink
                        </div>
                        <div class="h2ral-pills-row h2paint-pills-row">
                            <button type="button" class="h2ral-pill-btn" data-paint-copy="${escHtml(m.item.code)}" data-paint-label="Paint code"><span>${escHtml(m.item.code)}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-paint-copy="LRV ${m.item.lrv}" data-paint-label="LRV"><span>LRV ${m.item.lrv}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-paint-copy="${m.item.hex}" data-paint-label="HEX"><span>${m.item.hex}</span>${PK_ICON_COPY}</button>
                            <button type="button" class="h2ral-pill-btn" data-paint-copy="${mCss}" data-paint-label="CMYK"><span>CMYK</span>${PK_ICON_COPY}</button>
                        </div>
                        <button type="button" class="h2ral-inspect-link" data-paint-inspect="${m.item.hex}" data-paint-code="${escHtml(m.item.brand + ' ' + m.item.code)}">
                            <span>Inspect ${m.item.hex}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </article>
                `;
            }).join('');

            bindCopyPills(samplesGrid);
            samplesGrid.querySelectorAll('[data-paint-compare]').forEach((el) => {
                el.addEventListener('click', () => {
                    activeKey = el.dataset.paintCompare;
                    renderMatchViews();
                });
            });
            samplesGrid.querySelectorAll('[data-paint-inspect]').forEach((b) => {
                b.addEventListener('click', () => {
                    handlers.onOpenInspector(makeBridgeFromHex(b.dataset.paintInspect, b.dataset.paintCode, state));
                });
            });
        };

        const updateUI = (skipInput) => {
            const hex = toolState.converterHex.toUpperCase();
            swatchBtn.style.background = hex;
            if (!skipInput && document.activeElement !== hexInput) hexInput.value = hex;
            moreDot.style.background = hex;
            moreHex.textContent = hex;
            const bare = hex.replace(/^#/, '');
            if (linkRal) linkRal.href = `converter.html?type=hex-to-ral&hex=${bare}`;
            if (linkPt) linkPt.href = `converter.html?type=hex-to-pantone&hex=${bare}`;
            mount.querySelectorAll('[data-h2paint-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.h2paintPreset.toUpperCase() === hex);
            });
            renderMatchViews();
            syncPinBtn();
        };

        if (rangeOverlay) {
            rangeOverlay.addEventListener('input', () => {
                splitPct = Math.min(98, Math.max(2, Number(rangeOverlay.value)));
                syncSplit();
            });
            rangeOverlay.addEventListener('pointerdown', () => stage.classList.add('is-dragging'));
            const stopDrag = () => stage.classList.remove('is-dragging');
            rangeOverlay.addEventListener('pointerup', stopDrag);
            rangeOverlay.addEventListener('pointercancel', stopDrag);
            rangeOverlay.addEventListener('lostpointercapture', stopDrag);
            rangeOverlay.addEventListener('blur', stopDrag);
        }

        if (footLeftBtn) {
            footLeftBtn.addEventListener('click', () => {
                const val = footLeftHex.textContent.trim();
                handlers.onCopy(val, 'Input HEX');
                footLeftBtn.classList.add('is-copied');
                clearTimeout(footLeftBtn._t);
                footLeftBtn._t = setTimeout(() => footLeftBtn.classList.remove('is-copied'), 900);
            });
        }
        if (footRightBtn) {
            footRightBtn.addEventListener('click', () => {
                const val = footRightHex.textContent.trim();
                handlers.onCopy(val, 'Matched paint HEX');
                footRightBtn.classList.add('is-copied');
                clearTimeout(footRightBtn._t);
                footRightBtn._t = setTimeout(() => footRightBtn.classList.remove('is-copied'), 900);
            });
        }

        if (finishSeg) {
            finishSeg.querySelectorAll('[data-h2paint-finish]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const nextId = btn.dataset.h2paintFinish;
                    const idx = FINISH_MODES.findIndex((m) => m.id === nextId);
                    if (idx < 0) return;
                    finishIdx = idx;
                    stage.classList.remove('is-finish-flat', 'is-finish-satin', 'is-finish-gloss', 'is-finish-solid');
                    stage.classList.add(`is-finish-${nextId}`);
                    finishSeg.querySelectorAll('[data-h2paint-finish]').forEach((b) => {
                        const active = b === btn;
                        b.classList.toggle('is-active', active);
                        b.setAttribute('aria-pressed', String(active));
                    });
                });
            });
        }

        document.getElementById('h2paintBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));

        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('h2paintClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('h2paintRandomBtn').addEventListener('click', () => {
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.25 + Math.random() * 0.65, 0.38 + Math.random() * 0.56);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b).toUpperCase();
            syncConverterFromHex(hx);
            activeKey = null;
            recordRecent(hx);
            renderRecentList();
            updateUI(false);
        });

        swatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                swatchBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    activeKey = null;
                    updateUI(false);
                },
                (hx) => {
                    recordRecent(hx);
                    renderRecentList();
                }
            );
        });

        hexInput.addEventListener('input', () => {
            const parsed = parseAnyColorToHex(hexInput.value);
            if (!parsed) return;
            syncConverterFromHex(parsed);
            activeKey = null;
            updateUI(true);
        });
        hexInput.addEventListener('blur', () => {
            const parsed = parseAnyColorToHex(hexInput.value);
            if (parsed) {
                syncConverterFromHex(parsed);
                recordRecent(parsed);
                renderRecentList();
            }
            hexInput.value = toolState.converterHex.toUpperCase();
            updateUI(true);
        });
        hexInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const parsed = parseAnyColorToHex(hexInput.value);
                if (parsed) {
                    syncConverterFromHex(parsed);
                    activeKey = null;
                    recordRecent(parsed);
                    renderRecentList();
                    updateUI(false);
                }
                hexInput.blur();
            }
        });

        brandSelect.addEventListener('change', () => {
            selectedBrand = brandSelect.value;
            activeKey = null;
            renderMatchViews();
        });

        mount.querySelectorAll('[data-h2paint-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const hx = btn.dataset.h2paintPreset.toUpperCase();
                syncConverterFromHex(hx);
                activeKey = null;
                recordRecent(hx);
                renderRecentList();
                updateUI(false);
            });
        });

        mount.querySelectorAll('[data-h2paint-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.h2paintChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                if (cid === 'hub') {
                    toolState.converterView = 'hub';
                    toolState.converterPanelOpen = false;
                    handlers.onOpenTool('converter', { hex: cleanHex });
                } else {
                    handlers.onOpenTool(cid, { hex: cleanHex });
                }
            });
        });

        renderRecentList();
        updateUI(false);
    }
    function renderColorConverter(mount, state, handlers) {
        if (!hexToRgb8(toolState.converterHex)) toolState.converterHex = '#3A8766';
        syncConverterFromHex(toolState.converterHex);

        const computeReceiptRows = (hex) => {
            const rgb = hexToRgb8(hex) || { r: 58, g: 135, b: 102 };
            const rgb12 = hex8ToRgb12(rgb8ToHex(rgb.r, rgb.g, rgb.b));
            const hsl = rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
            const hwb = rgb8ToHwb(rgb.r, rgb.g, rgb.b, Math.round(hsl.h));
            const cmyk = rgb8ToCmyk(rgb.r, rgb.g, rgb.b);
            const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const rad = (ok.H * Math.PI) / 180;
            const okA = ok.C * Math.cos(rad);
            const okB = ok.C * Math.sin(rad);
            return [
                { key: 'HEX',   val: rgb8ToHex(rgb.r, rgb.g, rgb.b) },
                { key: 'RGB',   val: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
                { key: 'HSL',   val: `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)` },
                { key: 'HWB',   val: `hwb(${hwb.h} ${hwb.w}% ${hwb.b}%)` },
                { key: 'CMYK',  val: `cmyk(${cmyk.c}% ${cmyk.m}% ${cmyk.y}% ${cmyk.k}%)` },
                { key: 'OKLAB', val: `oklab(${(ok.L * 100).toFixed(1)}% ${okA.toFixed(3)} ${okB.toFixed(3)})` },
                { key: 'OKLCH', val: `oklch(${(ok.L * 100).toFixed(1)}% ${ok.C.toFixed(3)} ${ok.H.toFixed(1)})` }
            ];
        };

        const recordCvRecent = (hex) => {
            const clean = String(hex || '').toUpperCase();
            if (!/^#[0-9A-F]{6}$/.test(clean)) return;
            const filtered = (toolState.converterRecent || []).filter((e) => e.hex !== clean);
            filtered.unshift({ hex: clean, colors: [clean] });
            toolState.converterRecent = filtered.slice(0, 12);
            savePalList(CONVERTER_RECENT_KEY, toolState.converterRecent, 12);
        };

        mount.innerHTML = `
            <div class="pk-topbar cv-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="cvBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">Color converter</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="cvPinTopBtn" type="button" class="pk-top-btn" title="Pin converted color">
                        ${PK_ICON_PIN}
                        <span id="cvPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="cvRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="cvRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent colors</span>
                                <button id="cvClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="cvRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Monumental Hero Card with Tilted Zigzag Receipt -->
            <div id="cvHeroCard" class="cv-hero-card">
                <div class="cv-hero-left">
                    <h1 class="cv-title">Color<br>converter</h1>

                    <div class="cv-mode-toggle" role="tablist" aria-label="Conversion mode">
                        <button id="cvModeOne" type="button" class="cv-mode-btn ${toolState.converterMode === 'one' ? 'active' : ''}" role="tab">One color</button>
                        <button id="cvModeBatch" type="button" class="cv-mode-btn ${toolState.converterMode === 'batch' ? 'active' : ''}" role="tab">Batch</button>
                    </div>

                    <div id="cvOnePanel" class="cv-one-panel ${toolState.converterMode === 'one' ? '' : 'hidden'}">
                        <label for="cvColorInput" class="cv-input-label">HEX, RGB, HSL, OKLCH or color name</label>
                        <div class="cv-input-pill">
                            <button id="cvPickSwatchBtn" type="button" class="cv-input-swatch" title="Open color picker" aria-label="Open color picker"></button>
                            <input id="cvColorInput" type="text" class="cv-text-input" value="${toolState.converterHex}" spellcheck="false" autocomplete="off" placeholder="#3A8766, coral, oklch(...)">
                            <button id="cvRandomBtn" type="button" class="cv-rand-btn" title="Random color" aria-label="Random color">
                                ${PK_ICON_SHUFFLE}
                            </button>
                        </div>
                        <button id="cvStudyBtn" type="button" class="cv-study-link">
                            <span>Full color study</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>

                    <div id="cvBatchPanel" class="cv-batch-panel ${toolState.converterMode === 'batch' ? '' : 'hidden'}">
                        <label for="cvBatchArea" class="cv-input-label">One color per line (HEX, RGB, HSL, OKLCH or name)</label>
                        <textarea id="cvBatchArea" class="cv-batch-area" rows="5" spellcheck="false">${toolState.converterBatchText || ''}</textarea>
                        <div class="cv-batch-btns">
                            <button id="cvBatchCopyCss" type="button" class="cv-batch-pill">Copy CSS</button>
                            <button id="cvBatchCopyCsv" type="button" class="cv-batch-pill">Copy CSV</button>
                        </div>
                    </div>
                </div>

                <div class="cv-hero-right">
                    <div id="cvReceiptWrap" class="cv-receipt-wrap">
                        <div class="cv-receipt-zig cv-zig-top" aria-hidden="true"></div>
                        <div class="cv-receipt-body">
                            <div class="cv-receipt-head">
                                <div class="cv-receipt-brand-wrap">
                                    <img src="assets/brand/lumi-logo-mark.svg?v=2" alt="" class="cv-receipt-logo" width="26" height="26">
                                    <strong class="cv-receipt-brand">LUMI COLORS</strong>
                                </div>
                                <span id="cvReceiptHex" class="cv-receipt-code">${toolState.converterHex}</span>
                            </div>
                            <div class="cv-receipt-dash"></div>

                            <div id="cvReceiptRows" class="cv-receipt-rows"></div>
                            <div id="cvBatchRows" class="cv-batch-rows hidden"></div>

                            <div class="cv-receipt-dash"></div>
                            <div class="cv-receipt-foot">
                                <div id="cvBarcode" class="cv-barcode"></div>
                                <button id="cvCopyAllBtn" type="button" class="cv-copy-all-btn">
                                    <span>Copy all</span>
                                    ${PK_ICON_COPY}
                                </button>
                            </div>
                        </div>
                        <div class="cv-receipt-zig cv-zig-bot" aria-hidden="true"></div>
                    </div>
                </div>
            </div>

            <!-- Sub-links Row -->
            <div class="cv-sub-bar">
                <div class="cv-sub-links">
                    <button id="cvLinkContrast" type="button" class="cv-sub-link">Check contrast</button>
                    <button id="cvLinkScale" type="button" class="cv-sub-link">Generate a scale</button>
                    <button id="cvLinkPrint" type="button" class="cv-sub-link">Check printability</button>
                    <button id="cvLinkModels" type="button" class="cv-sub-link">Color models <span aria-hidden="true">→</span></button>
                </div>
                <p class="cv-note">CMYK is approximate. Values refer to the opaque color.</p>
            </div>

            <!-- More Ways to Use Section -->
            <section id="cvMoreSection" class="cv-more-section" aria-labelledby="cvMoreHeading">
                <h2 id="cvMoreHeading" class="cv-more-heading">
                    <span>More ways to use</span>
                    <span id="cvMoreDot" class="cv-more-dot" aria-hidden="true"></span>
                    <span id="cvMoreHex">${toolState.converterHex}</span>
                </h2>
                <div class="cv-chips-row">
                    ${CV_CHIPS.map((c) => `
                        <button type="button" class="cv-chip-btn ${toolState.converterId === c.id && toolState.converterPanelOpen ? 'active' : ''}" data-cv-chip="${c.id}">
                            <span>${c.label}</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    `).join('')}
                </div>

                <div id="cvDetailPanel" class="cv-detail-panel ${toolState.converterPanelOpen ? '' : 'hidden'}"></div>
            </section>
        `;

        const heroCard = document.getElementById('cvHeroCard');
        const pickBtn = document.getElementById('cvPickSwatchBtn');
        const colorInput = document.getElementById('cvColorInput');
        const receiptHex = document.getElementById('cvReceiptHex');
        const receiptRowsEl = document.getElementById('cvReceiptRows');
        const batchRowsEl = document.getElementById('cvBatchRows');
        const barcodeEl = document.getElementById('cvBarcode');
        const moreDot = document.getElementById('cvMoreDot');
        const moreHex = document.getElementById('cvMoreHex');
        const pinTopBtn = document.getElementById('cvPinTopBtn');
        const pinTopLabel = document.getElementById('cvPinTopLabel');
        const recentBtn = document.getElementById('cvRecentBtn');
        const recentPop = document.getElementById('cvRecentPopover');
        const recentList = document.getElementById('cvRecentList');
        const detailPanel = document.getElementById('cvDetailPanel');
        const onePanel = document.getElementById('cvOnePanel');
        const batchPanel = document.getElementById('cvBatchPanel');
        const batchArea = document.getElementById('cvBatchArea');

        const flashIcon = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.innerHTML = PK_ICON_CHECK;
            btn.classList.add('is-copied');
            clearTimeout(btn._cvT);
            btn._cvT = setTimeout(() => { btn.innerHTML = orig; btn.classList.remove('is-copied'); }, 900);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.converterHex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.converterRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent colors yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pk-pop-item';
                b.innerHTML = `<span class="pk-pop-swatch" style="background:${entry.hex};"></span><span class="pk-pop-hex">${entry.hex}</span>`;
                b.addEventListener('click', () => {
                    syncConverterFromHex(entry.hex);
                    updateAll(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(b);
            });
        };

        const renderDetailPanel = () => {
            if (!toolState.converterPanelOpen) {
                detailPanel.classList.add('hidden');
                return;
            }
            detailPanel.classList.remove('hidden');
            const id = toolState.converterId || 'hex-to-ral';
            const hex = toolState.converterHex;
            const rgb = toolState.converterRgb;
            const hsl = toolState.converterHsl;
            const oklch = toolState.converterOklch;
            const cmyk = toolState.converterCmyk;

            let title = 'Conversion & closest matches';
            let bodyHtml = '';

            if (id === 'rgb-to-hex') {
                title = 'RGB to HEX sliders';
                bodyHtml = `
                    <div class="conv-sliders-row">
                        <label class="conv-ch-box"><span class="ch-r">R (${rgb.r})</span><input id="cvSlR" type="range" min="0" max="255" value="${rgb.r}" class="rgb-slider slider-r"></label>
                        <label class="conv-ch-box"><span class="ch-g">G (${rgb.g})</span><input id="cvSlG" type="range" min="0" max="255" value="${rgb.g}" class="rgb-slider slider-g"></label>
                        <label class="conv-ch-box"><span class="ch-b">B (${rgb.b})</span><input id="cvSlB" type="range" min="0" max="255" value="${rgb.b}" class="rgb-slider slider-b"></label>
                    </div>
                `;
            } else if (id === 'hsl-to-hex') {
                title = 'HSL to HEX sliders';
                bodyHtml = `
                    <div class="conv-sliders-row">
                        <label class="conv-ch-box"><span>Hue (${hsl.h}°)</span><input id="cvSlH" type="range" min="0" max="360" value="${hsl.h}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>Saturation (${hsl.s}%)</span><input id="cvSlS" type="range" min="0" max="100" value="${hsl.s}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>Lightness (${hsl.l}%)</span><input id="cvSlL" type="range" min="0" max="100" value="${hsl.l}" class="rgb-slider"></label>
                    </div>
                `;
            } else if (id === 'oklch-to-hex') {
                title = 'OKLCH to HEX sliders';
                bodyHtml = `
                    <div class="conv-sliders-row">
                        <label class="conv-ch-box"><span>L (${oklch.L.toFixed(3)})</span><input id="cvSlOkL" type="range" min="0" max="1" step="0.005" value="${oklch.L}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>C (${oklch.C.toFixed(3)})</span><input id="cvSlOkC" type="range" min="0" max="0.37" step="0.002" value="${oklch.C}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>H (${oklch.H.toFixed(1)}°)</span><input id="cvSlOkH" type="range" min="0" max="360" step="0.5" value="${oklch.H}" class="rgb-slider"></label>
                    </div>
                `;
            } else if (id === 'cmyk-to-hex') {
                title = 'CMYK to HEX sliders';
                bodyHtml = `
                    <div class="conv-sliders-row conv-sliders-4">
                        <label class="conv-ch-box"><span>C (${cmyk.c}%)</span><input id="cvSlC" type="range" min="0" max="100" value="${cmyk.c}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>M (${cmyk.m}%)</span><input id="cvSlM" type="range" min="0" max="100" value="${cmyk.m}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>Y (${cmyk.y}%)</span><input id="cvSlY" type="range" min="0" max="100" value="${cmyk.y}" class="rgb-slider"></label>
                        <label class="conv-ch-box"><span>K (${cmyk.k}%)</span><input id="cvSlK" type="range" min="0" max="100" value="${cmyk.k}" class="rgb-slider"></label>
                    </div>
                `;
            } else if (id === 'hex-to-ral') {
                title = `Closest RAL Classic matches to ${hex}`;
                const topRal = App.RalTailwind.findNearestRal(rgb.r, rgb.g, rgb.b, 6);
                bodyHtml = `<div class="conv-match-grid">${topRal.map((m) => `
                    <div class="conv-match-card">
                        <span class="conv-match-dot" style="background:${m.item.hex};"></span>
                        <div class="conv-match-meta">
                            <strong>${m.item.code} · ${m.item.name || m.item.nameEn || ''}</strong>
                            <small>${m.item.hex} · ΔE ${m.deltaE.toFixed(2)}</small>
                        </div>
                        <button type="button" class="copy-chip" data-cv-copy="${m.item.code}">Copy</button>
                    </div>
                `).join('')}</div>`;
            } else if (id === 'hex-to-tw') {
                title = `Closest Tailwind CSS matches to ${hex}`;
                const topTw = App.RalTailwind.findNearestTailwind(rgb.r, rgb.g, rgb.b, 6);
                bodyHtml = `<div class="conv-match-grid">${topTw.map((m) => `
                    <div class="conv-match-card">
                        <span class="conv-match-dot" style="background:${m.item.hex};"></span>
                        <div class="conv-match-meta">
                            <strong>${m.item.token}</strong>
                            <small>${m.item.hex} · ΔE ${m.deltaE.toFixed(2)}</small>
                        </div>
                        <button type="button" class="copy-chip" data-cv-copy="${m.item.token}">Copy</button>
                    </div>
                `).join('')}</div>`;
            } else {
                title = `Closest Paint / Pantone / RAL / Tailwind matches to ${hex}`;
                const c = makeBridgeFromHex(hex, null, state);
                const ral = App.RalTailwind.findNearestRal(rgb.r, rgb.g, rgb.b);
                const tw = App.RalTailwind.findNearestTailwind(rgb.r, rgb.g, rgb.b);
                const cards = [
                    { label: 'RAL Classic', code: ral.item.code, hex: ral.item.hex, de: ral.deltaE.toFixed(2) },
                    { label: 'Tailwind CSS', code: tw.item.token, hex: tw.item.hex, de: tw.deltaE.toFixed(2) }
                ];
                if (App.GraphicPalette) {
                    const gm = App.GraphicPalette.findNearest(c.r12, c.g12, c.b12);
                    cards.push({ label: 'Pantone / PT Graphic', code: gm.item.code, hex: gm.item.hex, de: gm.deltaE.toFixed(2) });
                }
                if (App.StandardPalette) {
                    const sm = App.StandardPalette.findNearest(c.r12, c.g12, c.b12);
                    cards.push({ label: 'PT Interior', code: sm.item.code, hex: sm.item.hex, de: sm.deltaE.toFixed(2) });
                }
                bodyHtml = `<div class="conv-match-grid">${cards.map((m) => `
                    <div class="conv-match-card">
                        <span class="conv-match-dot" style="background:${m.hex};"></span>
                        <div class="conv-match-meta">
                            <strong>${m.code}</strong>
                            <small>${m.label} · ${m.hex} · ΔE ${m.de}</small>
                        </div>
                        <button type="button" class="copy-chip" data-cv-copy="${m.code}">Copy</button>
                    </div>
                `).join('')}</div>`;
            }

            detailPanel.innerHTML = `
                <div class="cv-detail-head">
                    <h3>${title}</h3>
                    <button id="cvCloseDetail" type="button" class="cv-detail-close" aria-label="Close panel">✕</button>
                </div>
                ${bodyHtml}
            `;

            detailPanel.querySelector('#cvCloseDetail').addEventListener('click', () => {
                toolState.converterPanelOpen = false;
                mount.querySelectorAll('[data-cv-chip]').forEach((b) => b.classList.remove('active'));
                renderDetailPanel();
            });
            detailPanel.querySelectorAll('[data-cv-copy]').forEach((b) => {
                b.addEventListener('click', () => handlers.onCopy(b.dataset.cvCopy, 'Code'));
            });

            if (id === 'rgb-to-hex') {
                const sync = () => {
                    const r = Number(document.getElementById('cvSlR').value);
                    const g = Number(document.getElementById('cvSlG').value);
                    const b = Number(document.getElementById('cvSlB').value);
                    syncConverterFromHex(rgb8ToHex(r, g, b));
                    updateAll(false);
                };
                ['cvSlR', 'cvSlG', 'cvSlB'].forEach((k) => document.getElementById(k).addEventListener('input', sync));
            } else if (id === 'hsl-to-hex') {
                const sync = () => {
                    const h = Number(document.getElementById('cvSlH').value);
                    const s = Number(document.getElementById('cvSlS').value) / 100;
                    const l = Number(document.getElementById('cvSlL').value) / 100;
                    const r12 = hslToRgb12(h, s, l);
                    syncConverterFromHex(rgb8ToHex((r12.r12 * 255) / 4095, (r12.g12 * 255) / 4095, (r12.b12 * 255) / 4095));
                    updateAll(false);
                };
                ['cvSlH', 'cvSlS', 'cvSlL'].forEach((k) => document.getElementById(k).addEventListener('input', sync));
            } else if (id === 'oklch-to-hex') {
                const sync = () => {
                    const L = Number(document.getElementById('cvSlOkL').value);
                    const C = Number(document.getElementById('cvSlOkC').value);
                    const H = Number(document.getElementById('cvSlOkH').value);
                    const rgbOut = oklchToSrgb(L, C, H);
                    syncConverterFromHex(rgb8ToHex(rgbOut.r * 255, rgbOut.g * 255, rgbOut.b * 255));
                    updateAll(false);
                };
                ['cvSlOkL', 'cvSlOkC', 'cvSlOkH'].forEach((k) => document.getElementById(k).addEventListener('input', sync));
            } else if (id === 'cmyk-to-hex') {
                const sync = () => {
                    const c = Number(document.getElementById('cvSlC').value);
                    const m = Number(document.getElementById('cvSlM').value);
                    const y = Number(document.getElementById('cvSlY').value);
                    const k = Number(document.getElementById('cvSlK').value);
                    const out = cmykToRgb8(c, m, y, k);
                    syncConverterFromHex(rgb8ToHex(out.r, out.g, out.b));
                    updateAll(false);
                };
                ['cvSlC', 'cvSlM', 'cvSlY', 'cvSlK'].forEach((k) => document.getElementById(k).addEventListener('input', sync));
            }
        };

        const parseBatchColors = () => {
            const lines = String(toolState.converterBatchText || '')
                .split(/[\n,;]+/)
                .map((x) => x.trim())
                .filter(Boolean);
            const out = [];
            lines.slice(0, 12).forEach((raw) => {
                const rgb = parseAnyCssColorToRgb8(raw);
                if (rgb) out.push(rgb8ToHex(rgb.r, rgb.g, rgb.b));
            });
            return out;
        };

        const updateAll = (skipInput) => {
            const hex = toolState.converterHex.toUpperCase();
            const ink = pgGetInk(hex);
            heroCard.style.background = hex;
            heroCard.style.color = ink;
            heroCard.classList.toggle('is-light-bg', ink !== '#FFFFFF');

            pickBtn.style.background = hex;
            if (!skipInput && document.activeElement !== colorInput) {
                colorInput.value = hex;
            }
            receiptHex.textContent = hex;
            moreDot.style.background = hex;
            moreHex.textContent = hex;

            const isBatch = toolState.converterMode === 'batch';
            document.getElementById('cvModeOne').classList.toggle('active', !isBatch);
            document.getElementById('cvModeBatch').classList.toggle('active', isBatch);
            onePanel.classList.toggle('hidden', isBatch);
            batchPanel.classList.toggle('hidden', !isBatch);
            receiptRowsEl.classList.toggle('hidden', isBatch);
            batchRowsEl.classList.toggle('hidden', !isBatch);

            if (!isBatch) {
                const rows = computeReceiptRows(hex);
                receiptRowsEl.innerHTML = rows.map((r) => `
                    <button type="button" class="cv-rc-row" data-rc-copy="${r.val}" data-rc-lbl="${r.key}" title="Copy ${r.key}">
                        <span class="cv-rc-key">${r.key}</span>
                        <span class="cv-rc-val">${r.val}</span>
                        <span class="cv-rc-copy">${PK_ICON_COPY}</span>
                    </button>
                `).join('');
                receiptRowsEl.querySelectorAll('[data-rc-copy]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        handlers.onCopy(btn.dataset.rcCopy, btn.dataset.rcLbl);
                        flashIcon(btn.querySelector('.cv-rc-copy'));
                    });
                });
            } else {
                const list = parseBatchColors();
                receiptHex.textContent = `${list.length} colors`;
                if (!list.length) {
                    batchRowsEl.innerHTML = `<div class="cv-batch-empty">Enter one valid color per line.</div>`;
                } else {
                    batchRowsEl.innerHTML = list.map((hx) => {
                        const rows = computeReceiptRows(hx);
                        return `
                            <button type="button" class="cv-batch-row" data-bc-copy="${hx}" title="Copy ${hx}">
                                <span class="cv-batch-swatch" style="background:${hx};"></span>
                                <span class="cv-batch-hex">${hx}</span>
                                <span class="cv-batch-meta">${rows[1].val}</span>
                            </button>
                        `;
                    }).join('');
                    batchRowsEl.querySelectorAll('[data-bc-copy]').forEach((btn) => {
                        btn.addEventListener('click', () => handlers.onCopy(btn.dataset.bcCopy, 'HEX'));
                    });
                }
            }

            barcodeEl.innerHTML = buildReceiptBarcodeSvg(hex);
            syncPinBtn();
            renderDetailPanel();
        };

        document.getElementById('cvBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.converterHex, null, state));
            syncPinBtn();
        });

        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('cvClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.converterRecent = [];
            savePalList(CONVERTER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        document.getElementById('cvModeOne').addEventListener('click', () => {
            toolState.converterMode = 'one';
            updateAll(false);
        });
        document.getElementById('cvModeBatch').addEventListener('click', () => {
            toolState.converterMode = 'batch';
            updateAll(false);
        });

        pickBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                pickBtn,
                toolState.converterHex,
                (hx) => {
                    syncConverterFromHex(hx);
                    updateAll(false);
                },
                (hx) => {
                    recordCvRecent(hx);
                    renderRecentList();
                }
            );
        });

        colorInput.addEventListener('input', () => {
            const rgb = parseAnyCssColorToRgb8(colorInput.value);
            if (rgb) {
                syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                updateAll(true);
            }
        });
        colorInput.addEventListener('change', () => {
            recordCvRecent(toolState.converterHex);
            renderRecentList();
        });

        document.getElementById('cvRandomBtn').addEventListener('click', (e) => {
            if (App.Motion) App.Motion.spinOnce(e.currentTarget.querySelector('svg') || e.currentTarget);
            const h = Math.floor(Math.random() * 360);
            const rgb = hsvToRgb8(h, 0.42 + Math.random() * 0.48, 0.46 + Math.random() * 0.46);
            const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            syncConverterFromHex(hx);
            recordCvRecent(hx);
            renderRecentList();
            updateAll(false);
        });

        document.getElementById('cvStudyBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(toolState.converterHex, null, state));
        });

        batchArea.addEventListener('input', () => {
            toolState.converterBatchText = batchArea.value;
            updateAll(true);
        });
        document.getElementById('cvBatchCopyCss').addEventListener('click', () => {
            const list = parseBatchColors();
            if (!list.length) return;
            handlers.onCopy(`:root {\n${list.map((h, i) => `  --color-${i + 1}: ${h};`).join('\n')}\n}`, 'CSS Batch');
        });
        document.getElementById('cvBatchCopyCsv').addEventListener('click', () => {
            const list = parseBatchColors();
            if (!list.length) return;
            const csv = ['HEX,RGB,HSL,CMYK,OKLCH'].concat(
                list.map((hx) => computeReceiptRows(hx).filter((r) => ['HEX', 'RGB', 'HSL', 'CMYK', 'OKLCH'].includes(r.key)).map((r) => `"${r.val}"`).join(','))
            ).join('\n');
            handlers.onCopy(csv, 'CSV Batch');
        });

        mount.querySelectorAll('[data-cv-chip]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cid = btn.dataset.cvChip;
                const cleanHex = toolState.converterHex.replace(/^#/, '');
                const dedicatedTools = {
                    'hex-to-rgb': 'hex-to-rgb',
                    'rgb-to-hex': 'rgb-to-hex',
                    'hex-to-hsl': 'hex-to-hsl',
                    'hsl-to-hex': 'hsl-to-hex',
                    'hex-to-oklch': 'hex-to-oklch',
                    'oklch-to-hex': 'oklch-to-hex',
                    'hex-to-cmyk': 'hex-to-cmyk',
                    'cmyk-to-hex': 'cmyk-to-hex',
                    'hex-to-ral': 'hex-to-ral',
                    'hex-to-pt': 'hex-to-pantone',
                    'hex-to-tw': 'hex-to-tailwind',
                    'hex-to-tailwind': 'hex-to-tailwind',
                    'hex-to-paint': 'hex-to-paint',
                    'paint-match': 'hex-to-paint'
                };
                if (dedicatedTools[cid]) {
                    handlers.onOpenTool(dedicatedTools[cid], { hex: cleanHex });
                    return;
                }
                const wasOpenSame = toolState.converterPanelOpen && toolState.converterId === cid;
                toolState.converterId = cid;
                toolState.converterPanelOpen = !wasOpenSame;
                mount.querySelectorAll('[data-cv-chip]').forEach((b) => {
                    b.classList.toggle('active', toolState.converterPanelOpen && b.dataset.cvChip === cid);
                });
                renderDetailPanel();
                if (toolState.converterPanelOpen && detailPanel) {
                    detailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        });

        renderRecentList();
        syncPinBtn();
        updateAll(true);
    }

    // =========================================================================
    // 7. GRADIENT STUDIO (OKLAB / OKLCH / sRGB / HSL + DIAL + COMPARE + EXPORT)
    // =========================================================================
    const GR_ICON_FULLSCREEN = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`;
    const GR_ICON_EXIT_FS = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>`;

    const GR_PRESETS = [
        { name: 'Aurora Prism',   type: 'linear', angle: 120, blend: 'oklab', stops: [{ color: '#09EAEC', pos: 0 }, { color: '#A855F7', pos: 50 }, { color: '#FE667B', pos: 100 }] },
        { name: 'Sunset Ember',   type: 'linear', angle: 135, blend: 'oklch', stops: [{ color: '#FF512F', pos: 0 }, { color: '#F09819', pos: 55 }, { color: '#FFE675', pos: 100 }] },
        { name: 'Oceanic Depth',  type: 'linear', angle: 160, blend: 'oklab', stops: [{ color: '#0EA5E9', pos: 0 }, { color: '#2563EB', pos: 50 }, { color: '#1E1B4B', pos: 100 }] },
        { name: 'Emerald Mint',   type: 'linear', angle: 135, blend: 'oklch', stops: [{ color: '#34D399', pos: 0 }, { color: '#059669', pos: 52 }, { color: '#022C22', pos: 100 }] },
        { name: 'Velvet Violet',  type: 'linear', angle: 125, blend: 'oklab', stops: [{ color: '#C084FC', pos: 0 }, { color: '#7C3AED', pos: 48 }, { color: '#2E1065', pos: 100 }] },
        { name: 'Neon Berry',     type: 'linear', angle: 90,  blend: 'oklch', stops: [{ color: '#F43F5E', pos: 0 }, { color: '#EC4899', pos: 50 }, { color: '#8B5CF6', pos: 100 }] },
        { name: 'Nordic Fog',     type: 'linear', angle: 180, blend: 'oklab', stops: [{ color: '#F8FAFC', pos: 0 }, { color: '#94A3B8', pos: 55 }, { color: '#0F172A', pos: 100 }] },
        { name: 'Solar Spotlight',type: 'radial', angle: 0,   blend: 'oklab', stops: [{ color: '#FDE047', pos: 0 }, { color: '#F97316', pos: 48 }, { color: '#450A0A', pos: 100 }] }
    ];

    function renderGradientGenerator(mount, state, handlers) {
        if (!Array.isArray(toolState.gradStops) || toolState.gradStops.length < 2) {
            toolState.gradStops = [
                { color: '#09EAEC', pos: 0 },
                { color: '#A855F7', pos: 50 },
                { color: '#FE667B', pos: 100 }
            ];
        }
        if (!['linear', 'radial'].includes(toolState.gradType)) toolState.gradType = 'linear';
        if (!['oklab', 'oklch', 'srgb', 'hsl'].includes(toolState.gradBlend)) toolState.gradBlend = 'oklab';
        if (!['css', 'tailwind', 'svg'].includes(toolState.gradExportTab)) toolState.gradExportTab = 'css';
        if (typeof toolState.gradAngle !== 'number' || Number.isNaN(toolState.gradAngle)) toolState.gradAngle = 120;

        const dirButtons = [0, 45, 90, 135, 180, 225, 270, 315];
        const dirArrowSvg = (deg) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${deg}deg);" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`;

        const getSortedStops = () => toolState.gradStops.slice().sort((a, b) => a.pos - b.pos);

        const buildSingleCss = (useSpace) => {
            const type = toolState.gradType || 'linear';
            const ang = ((Math.round(toolState.gradAngle) % 360) + 360) % 360;
            const space = toolState.gradBlend || 'oklab';
            const stopsStr = getSortedStops().map((s) => `${s.color.toUpperCase()} ${Math.round(s.pos)}%`).join(', ');
            if (type === 'radial') {
                return useSpace && space !== 'srgb'
                    ? `radial-gradient(circle in ${space}, ${stopsStr})`
                    : `radial-gradient(circle, ${stopsStr})`;
            }
            return useSpace && space !== 'srgb'
                ? `linear-gradient(${ang}deg in ${space}, ${stopsStr})`
                : `linear-gradient(${ang}deg, ${stopsStr})`;
        };

        const buildExportCode = () => {
            const tab = toolState.gradExportTab || 'css';
            const activeCss = buildSingleCss(true);
            const fallbackCss = buildSingleCss(false);
            const stops = getSortedStops();
            if (tab === 'tailwind') {
                const arb = activeCss.replace(/\s+/g, '_');
                return `<!-- Tailwind CSS -->\n<div class="bg-[${arb}]"></div>\n\n/* Or add to your stylesheet */\n.bg-custom-gradient {\n  background: ${fallbackCss};\n  background: ${activeCss};\n}`;
            }
            if (tab === 'svg') {
                const type = toolState.gradType || 'linear';
                const ang = ((Math.round(toolState.gradAngle) % 360) + 360) % 360;
                const rad = ((ang - 90) * Math.PI) / 180;
                const x1 = (50 - Math.cos(rad) * 50).toFixed(1);
                const y1 = (50 - Math.sin(rad) * 50).toFixed(1);
                const x2 = (50 + Math.cos(rad) * 50).toFixed(1);
                const y2 = (50 + Math.sin(rad) * 50).toFixed(1);
                const stopTags = stops.map((s) => `      <stop offset="${Math.round(s.pos)}%" stop-color="${s.color.toUpperCase()}"/>`).join('\n');
                const gradDef = type === 'radial'
                    ? `    <radialGradient id="g" cx="50%" cy="50%" r="50%">\n${stopTags}\n    </radialGradient>`
                    : `    <linearGradient id="g" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">\n${stopTags}\n    </linearGradient>`;
                return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400">\n  <defs>\n${gradDef}\n  </defs>\n  <rect width="800" height="400" fill="url(#g)"/>\n</svg>`;
            }
            return toolState.gradBlend && toolState.gradBlend !== 'srgb'
                ? `background: ${fallbackCss};\nbackground: ${activeCss};`
                : `background: ${fallbackCss};`;
        };

        const getCopyLabel = () => {
            if (toolState.gradExportTab === 'tailwind') return 'Copy Tailwind';
            if (toolState.gradExportTab === 'svg') return 'Copy SVG';
            return 'Copy CSS';
        };

        const setSliderTrack = (el, val, min, max) => {
            if (!el) return;
            const pct = ((Number(val) - min) / Math.max(1, max - min)) * 100;
            el.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`);
        };

        const isPresetActive = (p) => {
            if (!p || p.type !== toolState.gradType || p.stops.length !== toolState.gradStops.length) return false;
            return p.stops.every((ps, i) => {
                const cs = toolState.gradStops[i];
                return cs && cs.color.toUpperCase() === ps.color.toUpperCase() && Math.round(cs.pos) === Math.round(ps.pos);
            });
        };

        const recordRecent = () => {
            const stops = toolState.gradStops.map((s) => ({ color: s.color.toUpperCase(), pos: Math.round(s.pos) }));
            const key = `${toolState.gradType}:${toolState.gradAngle}:${toolState.gradBlend}:${stops.map((s) => `${s.color}@${s.pos}`).join(',')}`;
            const cur = (toolState.gradRecent || []).filter((e) => e && e.key !== key);
            cur.unshift({
                key,
                type: toolState.gradType,
                angle: Math.round(toolState.gradAngle),
                blend: toolState.gradBlend,
                stops,
                colors: stops.map((s) => s.color)
            });
            toolState.gradRecent = cur.slice(0, 12);
            savePalList(GRAD_RECENT_KEY, toolState.gradRecent, 12);
        };

        mount.innerHTML = `
            <div class="pk-topbar gr-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="grBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">Gradient generator</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="grPinTopBtn" type="button" class="pk-top-btn" title="Pin first gradient color">
                        ${PK_ICON_PIN}
                        <span id="grPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="grRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="grRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent gradients</span>
                                <button id="grClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="grRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="gr-hero-grid">
                <div id="grPreviewCard" class="gr-preview-card">
                    <div id="grLayerMain" class="gr-layer-main"></div>
                    <div id="grLayerCompare" class="gr-layer-compare hidden"></div>
                    <div id="grCmpDivider" class="gr-cmp-divider hidden"></div>
                    <span id="grCmpLeftLabel" class="gr-cmp-badge gr-cmp-left hidden">OKLAB</span>
                    <span id="grCmpRightLabel" class="gr-cmp-badge gr-cmp-right hidden">sRGB</span>

                    <div id="grDialWrap" class="gr-dial-wrap" role="slider" tabindex="0" aria-label="Gradient angle dial" aria-valuemin="0" aria-valuemax="360" aria-valuenow="${Math.round(toolState.gradAngle)}">
                        <svg class="gr-dial-svg" viewBox="0 0 280 280" aria-hidden="true">
                            <circle cx="140" cy="140" r="112" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="1.6"/>
                            <line id="grDialRay" x1="140" y1="252" x2="140" y2="28" stroke="rgba(255,255,255,0.72)" stroke-width="2" stroke-linecap="round"/>
                            <circle id="grDialTail" cx="140" cy="252" r="5" fill="rgba(255,255,255,0.65)"/>
                            <circle id="grDialKnob" cx="140" cy="28" r="10" fill="#FFFFFF" stroke="rgba(9,9,11,0.35)" stroke-width="2"/>
                        </svg>
                        <span id="grDialReadout" class="gr-dial-readout">${Math.round(toolState.gradAngle)}°</span>
                    </div>

                    <button id="grRandomBtn" type="button" class="gr-float-random" title="Randomize gradient">
                        <span class="gr-rand-ico">
                            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>
                        </span>
                        <span>Randomize</span>
                    </button>
                    <button id="grFullscreenBtn" type="button" class="gr-float-fs" title="Fullscreen preview" aria-label="Fullscreen preview">
                        ${GR_ICON_FULLSCREEN}
                    </button>
                </div>

                <div class="gr-controls-col">
                    <div class="gr-type-seg" role="tablist" aria-label="Gradient type">
                        <button type="button" class="gr-type-btn" data-gr-type="linear">Linear</button>
                        <button type="button" class="gr-type-btn" data-gr-type="radial">Radial</button>
                    </div>

                    <div class="gr-blend-row">
                        <div class="gr-blend-left">
                            <label for="grBlendSelect" class="gr-field-label">Interpolation</label>
                            <div class="gr-select-wrap">
                                <select id="grBlendSelect" class="gr-blend-select" aria-label="Color interpolation space">
                                    <option value="oklab">OKLAB</option>
                                    <option value="oklch">OKLCH</option>
                                    <option value="srgb">sRGB</option>
                                    <option value="hsl">HSL</option>
                                </select>
                                <svg class="gr-select-caret" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
                            </div>
                        </div>
                        <label class="gr-compare-toggle">
                            <input id="grCompareCheck" type="checkbox" class="gr-compare-check">
                            <span>Compare sRGB</span>
                        </label>
                    </div>

                    <div id="grAngleBlock" class="gr-angle-block">
                        <div class="gr-angle-row">
                            <span class="gr-field-label">Angle</span>
                            <span id="grAngleVal" class="gr-angle-val">${Math.round(toolState.gradAngle)}°</span>
                        </div>
                        <input id="grAngleSlider" type="range" min="0" max="360" step="1" value="${Math.round(toolState.gradAngle)}" class="gr-range" aria-label="Gradient angle">
                        <div class="gr-dir-grid">
                            ${dirButtons.map((d) => `<button type="button" class="gr-dir-btn" data-gr-deg="${d}" title="${d}°" aria-label="${d} degrees">${dirArrowSvg(d)}</button>`).join('')}
                        </div>
                    </div>

                    <div class="gr-stops-section">
                        <div class="gr-stops-head">
                            <h2 class="gr-stops-title">Color stops</h2>
                            <div class="gr-stops-actions">
                                <button id="grReverseBtn" type="button" class="gr-link-action">
                                    <span class="gr-rev-ico">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16V4M3 8l4-4 4 4M17 8v12m4-4l-4 4-4-4"/></svg>
                                    </span>
                                    <span>Reverse</span>
                                </button>
                                <button id="grAddStopBtn" type="button" class="gr-add-btn">+ Add stop</button>
                            </div>
                        </div>
                        <div id="grStopsList" class="gr-stops-list"></div>
                    </div>
                </div>
            </div>

            <section class="gr-export-section">
                <div class="gr-export-bar">
                    <div class="gr-export-tabs" role="tablist" aria-label="Export format">
                        <button type="button" class="gr-exp-tab" data-gr-exp="css">CSS</button>
                        <button type="button" class="gr-exp-tab" data-gr-exp="tailwind">Tailwind v4</button>
                        <button type="button" class="gr-exp-tab" data-gr-exp="svg">SVG</button>
                    </div>
                    <div class="gr-export-right">
                        <button id="grOpenPaletteBtn" type="button" class="gr-open-pal-link">Open as palette →</button>
                        <button id="grCopyBtn" type="button" class="gr-copy-pill">
                            <span id="grCopyIcon">${PK_ICON_COPY}</span>
                            <span id="grCopyLabel">Copy CSS</span>
                        </button>
                    </div>
                </div>
                <pre id="grCodeOut" class="gr-code-block"></pre>
            </section>

            <section class="gr-presets-section">
                <h2 class="gr-section-title">Presets</h2>
                <div class="gr-presets-grid">
                    ${GR_PRESETS.map((p, i) => {
                        const stopsCss = p.stops.map((s) => `${s.color} ${s.pos}%`).join(', ');
                        const bg = p.type === 'radial'
                            ? `radial-gradient(circle, ${stopsCss})`
                            : `linear-gradient(${p.angle}deg, ${stopsCss})`;
                        return `
                            <button type="button" class="gr-preset-card" data-gr-preset="${i}">
                                <span class="gr-preset-swatch" style="background:${bg};"></span>
                                <span class="gr-preset-name">${p.name}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
            </section>
        `;

        const previewCard = document.getElementById('grPreviewCard');
        const layerMain = document.getElementById('grLayerMain');
        const layerCompare = document.getElementById('grLayerCompare');
        const cmpDivider = document.getElementById('grCmpDivider');
        const cmpLeftLabel = document.getElementById('grCmpLeftLabel');
        const cmpRightLabel = document.getElementById('grCmpRightLabel');
        const dialWrap = document.getElementById('grDialWrap');
        const dialRay = document.getElementById('grDialRay');
        const dialTail = document.getElementById('grDialTail');
        const dialKnob = document.getElementById('grDialKnob');
        const dialReadout = document.getElementById('grDialReadout');
        const blendSelect = document.getElementById('grBlendSelect');
        const compareCheck = document.getElementById('grCompareCheck');
        const angleBlock = document.getElementById('grAngleBlock');
        const angleSlider = document.getElementById('grAngleSlider');
        const angleVal = document.getElementById('grAngleVal');
        const addStopBtn = document.getElementById('grAddStopBtn');
        const stopsListEl = document.getElementById('grStopsList');

        const reverseBtn = document.getElementById('grReverseBtn');
        const codeOut = document.getElementById('grCodeOut');
        const copyBtn = document.getElementById('grCopyBtn');
        const copyIcon = document.getElementById('grCopyIcon');
        const copyLabel = document.getElementById('grCopyLabel');
        const pinTopBtn = document.getElementById('grPinTopBtn');
        const pinTopLabel = document.getElementById('grPinTopLabel');
        const recentBtn = document.getElementById('grRecentBtn');
        const recentPopover = document.getElementById('grRecentPopover');
        const recentList = document.getElementById('grRecentList');
        const fullscreenBtn = document.getElementById('grFullscreenBtn');

        const syncPinBtn = () => {
            const first = toolState.gradStops[0];
            if (!first) return;
            const rgb12 = hex8ToRgb12(first.color);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecent = () => {
            const list = toolState.gradRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent gradients yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ex-recent-item';
                const label = `${(entry.type || 'linear').toUpperCase()} ${entry.angle || 0}° · ${(entry.blend || 'oklab').toUpperCase()}`;
                btn.innerHTML = `
                    <span class="ex-recent-name">${label}</span>
                    <span class="ex-recent-dots">${(entry.colors || []).slice(0, 5).map((hx) => `<span class="ex-recent-dot" style="background:${hx};"></span>`).join('')}</span>
                `;
                btn.addEventListener('click', () => {
                    toolState.gradType = entry.type || 'linear';
                    toolState.gradAngle = typeof entry.angle === 'number' ? entry.angle : 162;
                    toolState.gradBlend = entry.blend || 'oklab';
                    if (Array.isArray(entry.stops) && entry.stops.length >= 2) {
                        toolState.gradStops = entry.stops.slice(0, 5).map((s) => ({ color: s.color.toUpperCase(), pos: Math.round(s.pos) }));
                    }
                    syncAll(true);
                    recentPopover.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(btn);
            });
        };

        const updateVisuals = () => {
            const type = toolState.gradType || 'linear';
            const ang = ((Math.round(toolState.gradAngle) % 360) + 360) % 360;
            const space = toolState.gradBlend || 'oklab';
            const showCmp = Boolean(toolState.gradCompareSrgb) && space !== 'srgb';

            const fallbackCss = buildSingleCss(false);
            const activeCss = buildSingleCss(true);

            layerMain.style.background = fallbackCss;
            if (space !== 'srgb') {
                layerMain.style.background = activeCss;
            }

            layerCompare.classList.toggle('hidden', !showCmp);
            cmpLeftLabel.classList.toggle('hidden', !showCmp);
            cmpRightLabel.classList.toggle('hidden', !showCmp);
            cmpDivider.classList.toggle('hidden', !showCmp);
            if (showCmp) {
                layerCompare.style.background = fallbackCss;
                cmpLeftLabel.textContent = space.toUpperCase();
            }

            // Dial positioning (CSS 0° = top / -90deg SVG polar angle)
            const rad = ((ang - 90) * Math.PI) / 180;
            const oppRad = rad + Math.PI;
            const r = 112;
            const kx = 140 + Math.cos(rad) * r;
            const ky = 140 + Math.sin(rad) * r;
            const tx = 140 + Math.cos(oppRad) * r;
            const ty = 140 + Math.sin(oppRad) * r;
            dialRay.setAttribute('x1', tx.toFixed(2));
            dialRay.setAttribute('y1', ty.toFixed(2));
            dialRay.setAttribute('x2', kx.toFixed(2));
            dialRay.setAttribute('y2', ky.toFixed(2));
            dialTail.setAttribute('cx', tx.toFixed(2));
            dialTail.setAttribute('cy', ty.toFixed(2));
            dialKnob.setAttribute('cx', kx.toFixed(2));
            dialKnob.setAttribute('cy', ky.toFixed(2));
            dialReadout.textContent = `${ang}°`;
            dialWrap.setAttribute('aria-valuenow', String(ang));
            dialWrap.classList.toggle('hidden', type === 'radial');

            angleBlock.classList.toggle('is-disabled', type === 'radial');
            angleSlider.disabled = type === 'radial';
            angleSlider.value = String(ang);
            angleVal.textContent = `${ang}°`;
            setSliderTrack(angleSlider, ang, 0, 360);

            mount.querySelectorAll('[data-gr-deg]').forEach((b) => {
                b.classList.toggle('is-active', type !== 'radial' && Number(b.dataset.grDeg) === ang);
                b.disabled = type === 'radial';
            });

            codeOut.textContent = buildExportCode();
            copyLabel.textContent = getCopyLabel();
            syncPinBtn();

            mount.querySelectorAll('[data-gr-preset]').forEach((btn) => {
                const p = GR_PRESETS[Number(btn.dataset.grPreset)];
                btn.classList.toggle('is-active', isPresetActive(p));
            });
        };

        const renderStopsRows = () => {
            const len = toolState.gradStops.length;
            stopsListEl.innerHTML = toolState.gradStops.map((s, i) => `
                <div class="gr-stop-row" data-stop-idx="${i}">
                    <div class="gr-stop-pill">
                        <button type="button" class="gr-stop-dot-btn" data-stop-pick="${i}" aria-label="Pick stop ${i + 1} color">
                            <span class="gr-stop-dot" data-stop-dot="${i}" style="background:${s.color.toUpperCase()};"></span>
                        </button>
                        <input type="text" maxlength="7" value="${s.color.toUpperCase()}" data-stop-hex="${i}" class="gr-stop-hex" spellcheck="false" autocomplete="off" aria-label="Stop ${i + 1} HEX color">
                    </div>
                    <input type="range" min="0" max="100" step="1" value="${Math.round(s.pos)}" data-stop-pos="${i}" class="gr-range gr-stop-range" aria-label="Stop ${i + 1} position">
                    <span class="gr-stop-pct" data-stop-pct="${i}">${Math.round(s.pos)}%</span>
                    <div class="gr-stop-ops">
                        <button type="button" class="gr-op-btn" data-stop-up="${i}" title="Move stop up" aria-label="Move stop up" ${i === 0 ? 'disabled' : ''}>↑</button>
                        <button type="button" class="gr-op-btn" data-stop-down="${i}" title="Move stop down" aria-label="Move stop down" ${i === len - 1 ? 'disabled' : ''}>↓</button>
                        <button type="button" class="gr-op-btn gr-op-del" data-stop-del="${i}" title="Remove stop" aria-label="Remove stop" ${len <= 2 ? 'disabled' : ''}>×</button>
                    </div>
                </div>
            `).join('');

            stopsListEl.querySelectorAll('[data-stop-pos]').forEach((el) => {
                setSliderTrack(el, el.value, 0, 100);
                el.addEventListener('input', (e) => {
                    const idx = Number(el.dataset.stopPos);
                    const val = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                    toolState.gradStops[idx].pos = val;
                    const pctEl = stopsListEl.querySelector(`[data-stop-pct="${idx}"]`);
                    if (pctEl) pctEl.textContent = `${val}%`;
                    setSliderTrack(el, val, 0, 100);
                    updateVisuals();
                });
                el.addEventListener('change', () => {
                    recordRecent();
                    renderRecent();
                });
            });

            stopsListEl.querySelectorAll('[data-stop-hex]').forEach((el) => {
                el.addEventListener('input', () => {
                    const idx = Number(el.dataset.stopHex);
                    const rgb = hexToRgb8(el.value);
                    if (!rgb) return;
                    const clean = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                    toolState.gradStops[idx].color = clean;
                    const dot = stopsListEl.querySelector(`[data-stop-dot="${idx}"]`);
                    if (dot) dot.style.background = clean;
                    updateVisuals();
                });
                el.addEventListener('change', () => {
                    const idx = Number(el.dataset.stopHex);
                    const rgb = hexToRgb8(el.value);
                    if (rgb) {
                        const clean = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                        toolState.gradStops[idx].color = clean;
                        el.value = clean;
                        const dot = stopsListEl.querySelector(`[data-stop-dot="${idx}"]`);
                        if (dot) dot.style.background = clean;
                        updateVisuals();
                        recordRecent();
                        renderRecent();
                    } else {
                        el.value = toolState.gradStops[idx].color.toUpperCase();
                    }
                });
            });

            stopsListEl.querySelectorAll('[data-stop-pick]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.dataset.stopPick);
                    const dot = stopsListEl.querySelector(`[data-stop-dot="${idx}"]`);
                    const hexInp = stopsListEl.querySelector(`[data-stop-hex="${idx}"]`);
                    openStudioColorPopover(
                        btn,
                        toolState.gradStops[idx].color,
                        (newHex) => {
                            const clean = String(newHex || '').toUpperCase();
                            if (!hexToRgb8(clean)) return;
                            toolState.gradStops[idx].color = clean;
                            if (dot) dot.style.background = clean;
                            if (hexInp) hexInp.value = clean;
                            updateVisuals();
                        },
                        () => {
                            recordRecent();
                            renderRecent();
                        }
                    );
                });
            });

            stopsListEl.querySelectorAll('[data-stop-up]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.dataset.stopUp);
                    if (idx <= 0) return;
                    const tmp = toolState.gradStops[idx - 1];
                    toolState.gradStops[idx - 1] = toolState.gradStops[idx];
                    toolState.gradStops[idx] = tmp;
                    syncAll(true);
                    recordRecent();
                    renderRecent();
                });
            });

            stopsListEl.querySelectorAll('[data-stop-down]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.dataset.stopDown);
                    if (idx >= toolState.gradStops.length - 1) return;
                    const tmp = toolState.gradStops[idx + 1];
                    toolState.gradStops[idx + 1] = toolState.gradStops[idx];
                    toolState.gradStops[idx] = tmp;
                    syncAll(true);
                    recordRecent();
                    renderRecent();
                });
            });

            stopsListEl.querySelectorAll('[data-stop-del]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (toolState.gradStops.length <= 2) return;
                    const idx = Number(btn.dataset.stopDel);
                    toolState.gradStops.splice(idx, 1);
                    syncAll(true);
                    recordRecent();
                    renderRecent();
                });
            });

            addStopBtn.disabled = len >= 5;
        };

        const syncAll = (rebuildStops) => {
            mount.querySelectorAll('[data-gr-type]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.grType === (toolState.gradType || 'linear'));
            });
            blendSelect.value = toolState.gradBlend || 'oklab';
            compareCheck.checked = Boolean(toolState.gradCompareSrgb);
            mount.querySelectorAll('[data-gr-exp]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.grExp === (toolState.gradExportTab || 'css'));
            });
            if (rebuildStops) renderStopsRows();
            updateVisuals();
        };

        // Topbar events
        document.getElementById('grBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));

        pinTopBtn.addEventListener('click', () => {
            const first = toolState.gradStops[0];
            if (!first) return;
            handlers.onTogglePin(makeBridgeFromHex(first.color, null, state));
            syncPinBtn();
        });

        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPopover.classList.toggle('hidden') === false;
            recentBtn.setAttribute('aria-expanded', String(open));
            if (open) renderRecent();
        });

        document.getElementById('grClearRecentBtn').addEventListener('click', () => {
            toolState.gradRecent = [];
            savePalList(GRAD_RECENT_KEY, [], 12);
            renderRecent();
        });

        const onOutsideClick = (e) => {
            if (!recentPopover.isConnected) {
                document.removeEventListener('click', onOutsideClick);
                return;
            }
            if (!recentPopover.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPopover.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        };
        document.addEventListener('click', onOutsideClick);

        // Dial pointer drag
        let dialDragging = false;
        const setAngleFromPointer = (clientX, clientY) => {
            const rect = dialWrap.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const deg = ((Math.round((Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90) % 360) + 360) % 360;
            toolState.gradAngle = deg;
            updateVisuals();
        };
        dialWrap.addEventListener('pointerdown', (e) => {
            if (toolState.gradType === 'radial') return;
            dialDragging = true;
            dialWrap.classList.add('is-dragging');
            dialWrap.setPointerCapture(e.pointerId);
            setAngleFromPointer(e.clientX, e.clientY);
        });
        dialWrap.addEventListener('pointermove', (e) => {
            if (!dialDragging) return;
            setAngleFromPointer(e.clientX, e.clientY);
        });
        const endDialDrag = () => {
            if (!dialDragging) return;
            dialDragging = false;
            dialWrap.classList.remove('is-dragging');
            recordRecent();
            renderRecent();
        };
        dialWrap.addEventListener('pointerup', endDialDrag);
        dialWrap.addEventListener('pointercancel', endDialDrag);
        dialWrap.addEventListener('keydown', (e) => {
            if (toolState.gradType === 'radial') return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                toolState.gradAngle = (toolState.gradAngle + (e.shiftKey ? 15 : 1)) % 360;
                updateVisuals();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                toolState.gradAngle = (toolState.gradAngle - (e.shiftKey ? 15 : 1) + 360) % 360;
                updateVisuals();
            }
        });

        // Randomize
        document.getElementById('grRandomBtn').addEventListener('click', () => {
            const baseHue = Math.floor(Math.random() * 360);
            const count = Math.random() < 0.45 ? 3 : 4;
            const stops = [];
            for (let i = 0; i < count; i++) {
                const h = (baseHue + i * (55 + Math.floor(Math.random() * 48))) % 360;
                const s = 0.72 + Math.random() * 0.24;
                const l = i === count - 1 ? 0.16 + Math.random() * 0.22 : (i === 1 ? 0.62 + Math.random() * 0.2 : 0.44 + Math.random() * 0.2);
                const c = hslToRgb12(h, s, l);
                stops.push({
                    color: rgb8ToHex((c.r12 * 255) / 4095, (c.g12 * 255) / 4095, (c.b12 * 255) / 4095),
                    pos: Math.round((i / (count - 1)) * 100)
                });
            }
            toolState.gradAngle = Math.floor(Math.random() * 360);
            toolState.gradStops = stops;
            syncAll(true);
            recordRecent();
            renderRecent();
        });

        // Fullscreen toggle
        const syncFsIcon = () => {
            const isFs = document.fullscreenElement === previewCard || previewCard.classList.contains('is-expanded');
            fullscreenBtn.innerHTML = isFs ? GR_ICON_EXIT_FS : GR_ICON_FULLSCREEN;
        };
        fullscreenBtn.addEventListener('click', () => {
            if (document.fullscreenElement === previewCard) {
                document.exitFullscreen().catch(() => {});
            } else if (previewCard.classList.contains('is-expanded')) {
                previewCard.classList.remove('is-expanded');
                syncFsIcon();
            } else if (previewCard.requestFullscreen) {
                previewCard.requestFullscreen().catch(() => {
                    previewCard.classList.toggle('is-expanded');
                    syncFsIcon();
                });
            } else {
                previewCard.classList.toggle('is-expanded');
                syncFsIcon();
            }
        });
        document.addEventListener('fullscreenchange', () => {
            if (!previewCard.isConnected) return;
            syncFsIcon();
        });

        // Type tabs
        mount.querySelectorAll('[data-gr-type]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.gradType = b.dataset.grType;
                syncAll(false);
                recordRecent();
                renderRecent();
            });
        });

        // Blend select & Compare checkbox
        blendSelect.addEventListener('change', () => {
            toolState.gradBlend = blendSelect.value;
            updateVisuals();
            recordRecent();
            renderRecent();
        });
        compareCheck.addEventListener('change', () => {
            toolState.gradCompareSrgb = compareCheck.checked;
            updateVisuals();
        });

        // Angle slider & direction buttons
        angleSlider.addEventListener('input', (e) => {
            toolState.gradAngle = parseInt(e.target.value, 10) || 0;
            updateVisuals();
        });
        angleSlider.addEventListener('change', () => {
            recordRecent();
            renderRecent();
        });
        mount.querySelectorAll('[data-gr-deg]').forEach((btn) => {
            btn.addEventListener('click', () => {
                toolState.gradAngle = Number(btn.dataset.grDeg);
                updateVisuals();
                recordRecent();
                renderRecent();
            });
        });

        // Reverse & Add stop
        reverseBtn.addEventListener('click', () => {
            const colors = toolState.gradStops.map((s) => s.color).reverse();
            toolState.gradStops = toolState.gradStops.map((s, i) => ({ color: colors[i], pos: s.pos }));
            syncAll(true);
            recordRecent();
            renderRecent();
        });
        addStopBtn.addEventListener('click', () => {
            if (toolState.gradStops.length >= 5) return;
            const sorted = getSortedStops();
            let bestGap = -1;
            let insertPos = 50;
            let midHex = '#FFFFFF';
            for (let i = 0; i < sorted.length - 1; i++) {
                const gap = sorted[i + 1].pos - sorted[i].pos;
                if (gap > bestGap) {
                    bestGap = gap;
                    insertPos = Math.round((sorted[i].pos + sorted[i + 1].pos) / 2);
                    midHex = mixTwoColors(sorted[i].color, sorted[i + 1].color, 0.5, toolState.gradBlend === 'hsl' ? 'hsl' : (toolState.gradBlend === 'srgb' ? 'srgb' : 'oklch')).hex;
                }
            }
            toolState.gradStops.push({ color: midHex, pos: insertPos });
            toolState.gradStops.sort((a, b) => a.pos - b.pos);
            syncAll(true);
            recordRecent();
            renderRecent();
        });

        // Export tabs, Open palette, Copy
        mount.querySelectorAll('[data-gr-exp]').forEach((btn) => {
            btn.addEventListener('click', () => {
                toolState.gradExportTab = btn.dataset.grExp;
                syncAll(false);
            });
        });
        document.getElementById('grOpenPaletteBtn').addEventListener('click', () => {
            const cols = getSortedStops().map((s) => s.color.replace(/^#/, '')).join(',');
            handlers.onOpenTool('palette-gen', { colors: cols });
        });
        copyBtn.addEventListener('click', () => {
            const label = toolState.gradExportTab === 'tailwind' ? 'Tailwind v4 Gradient' : (toolState.gradExportTab === 'svg' ? 'SVG Gradient' : 'CSS Gradient');
            handlers.onCopy(buildExportCode(), label);
            copyIcon.innerHTML = PK_ICON_CHECK;
            copyLabel.textContent = 'Copied!';
            setTimeout(() => {
                if (!copyIcon.isConnected) return;
                copyIcon.innerHTML = PK_ICON_COPY;
                copyLabel.textContent = getCopyLabel();
            }, 1400);
        });

        // Presets
        mount.querySelectorAll('[data-gr-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const p = GR_PRESETS[Number(btn.dataset.grPreset)];
                if (!p) return;
                toolState.gradType = p.type;
                toolState.gradAngle = p.angle;
                toolState.gradBlend = p.blend;
                toolState.gradStops = p.stops.map((s) => ({ color: s.color, pos: s.pos }));
                syncAll(true);
                recordRecent();
                renderRecent();
            });
        });

        syncAll(true);
        renderRecent();
    }

    // =========================================================================
    // 8. CONTRAST CHECKER STUDIO (WCAG 2.2 + APCA-W3 + OKLCH AUTO-FIX + BADGE)
    // =========================================================================
    const CC_FONTS = [
        { id: 'Georgia',      label: 'Georgia',      css: 'Georgia, "Times New Roman", serif' },
        { id: 'Sans',         label: 'System Sans',  css: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
        { id: 'Serif',        label: 'Classic Serif',css: '"Times New Roman", Georgia, serif' },
        { id: 'Mono',         label: 'Monospace',    css: '"JetBrains Mono", "Cascadia Mono", Consolas, monospace' },
        { id: 'Palatino',     label: 'Palatino',     css: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
        { id: 'Trebuchet',    label: 'Trebuchet MS', css: '"Trebuchet MS", "Segoe UI", sans-serif' }
    ];

    const CC_PRESETS = [
        { fg: '#FFFFFF', bg: '#0A0A0D', label: 'White on Ink' },
        { fg: '#111113', bg: '#FFFFFF', label: 'Ink on White' },
        { fg: '#FFFFFF', bg: '#4F46E5', label: 'White on Indigo' },
        { fg: '#94A3B8', bg: '#0F172A', label: 'Slate on Navy' },
        { fg: '#FFFFFF', bg: '#F97316', label: 'White on Orange' },
        { fg: '#57534E', bg: '#F5F5F4', label: 'Stone on Paper' }
    ];

    const CC_ICON_STAR = `
        <svg class="cc-star-svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
            ${Array.from({ length: 14 }, (_, i) => {
                const ang = (i * 360) / 14;
                return `<rect x="54.5" y="4" width="11" height="46" rx="2" fill="currentColor" transform="rotate(${ang.toFixed(2)} 60 60)"/>`;
            }).join('')}
        </svg>`;

    const CC_ICON_CHECK = `<span class="cc-dot-ok" aria-hidden="true"><svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8.5 6.5 12 13 4.5"/></svg></span>`;
    const CC_ICON_FAIL = `<span class="cc-dot-fail" aria-hidden="true"><svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg></span>`;

    function ccCalcApca(fgRgb, bgRgb) {
        const mainTRC = 2.4;
        const sRco = 0.2126729, sGco = 0.7151522, sBco = 0.0721750;
        const blkThrs = 0.022, blkClmp = 1.414;
        const normBG = 0.56, normTXT = 0.57, revTXT = 0.62, revBG = 0.65;
        const scaleBoW = 1.14, scaleWoB = 1.14;
        const loBoWoffset = 0.027, loWoBoffset = 0.027, loClip = 0.1, deltaYmin = 0.0005;

        const toY = (c) => sRco * Math.pow(c.r / 255, mainTRC) + sGco * Math.pow(c.g / 255, mainTRC) + sBco * Math.pow(c.b / 255, mainTRC);
        let txtY = toY(fgRgb);
        let bgY = toY(bgRgb);
        txtY = txtY > blkThrs ? txtY : txtY + Math.pow(blkThrs - txtY, blkClmp);
        bgY = bgY > blkThrs ? bgY : bgY + Math.pow(blkThrs - bgY, blkClmp);
        if (Math.abs(bgY - txtY) < deltaYmin) return 0;

        let out = 0;
        if (bgY > txtY) {
            const sapc = (Math.pow(bgY, normBG) - Math.pow(txtY, normTXT)) * scaleBoW;
            out = (sapc < loClip) ? 0 : sapc - loBoWoffset;
        } else {
            const sapc = (Math.pow(bgY, revBG) - Math.pow(txtY, revTXT)) * scaleWoB;
            out = (sapc > -loClip) ? 0 : sapc + loWoBoffset;
        }
        return out * 100;
    }

    function ccFindOklchFix(fgHex, bgHex, targetRatio) {
        const bgRgb = hexToRgb8(bgHex) || { r: 0, g: 0, b: 0 };
        const fgRgb = hexToRgb8(fgHex) || { r: 255, g: 255, b: 255 };
        const bgLum = getRelativeLuminance(bgRgb.r / 255, bgRgb.g / 255, bgRgb.b / 255);
        const curRatio = calcContrastRatio(getRelativeLuminance(fgRgb.r / 255, fgRgb.g / 255, fgRgb.b / 255), bgLum);
        if (curRatio >= targetRatio) return null;

        const ok = srgbToOklch(fgRgb.r / 255, fgRgb.g / 255, fgRgb.b / 255);
        const H = Number.isFinite(ok.H) ? ok.H : 0;

        const tryDir = (dir) => {
            for (let step = 1; step <= 100; step++) {
                const L = Math.min(1, Math.max(0, ok.L + dir * (step * 0.01)));
                const C = step > 80 ? ok.C * (1 - (step - 80) / 25) : ok.C;
                const candHex = utOklchToHex(L, Math.max(0, C), H);
                const cRgb = hexToRgb8(candHex);
                const cLum = getRelativeLuminance(cRgb.r / 255, cRgb.g / 255, cRgb.b / 255);
                if (calcContrastRatio(cLum, bgLum) >= targetRatio) {
                    return { hex: candHex, dist: Math.abs(L - ok.L) };
                }
            }
            return null;
        };

        const up = tryDir(1);
        const down = tryDir(-1);
        if (up && down) return up.dist <= down.dist ? up.hex : down.hex;
        return (up && up.hex) || (down && down.hex) || null;
    }

    function ccEscapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderContrastChecker(mount, state, handlers) {
        if (!hexToRgb8(toolState.contrastFg)) toolState.contrastFg = '#FFFFFF';
        if (!hexToRgb8(toolState.contrastBg)) toolState.contrastBg = '#4F46E5';
        if (!toolState.contrastWord) toolState.contrastWord = 'Form';
        if (!toolState.contrastSample) toolState.contrastSample = 'A quick brown fox jumps over the lazy dog.';
        if (!CC_FONTS.some((f) => f.id === toolState.contrastFont)) toolState.contrastFont = 'Georgia';
        if (!toolState.contrastSize) toolState.contrastSize = 18;
        if (!toolState.contrastWeight) toolState.contrastWeight = 500;
        if (!['markdown', 'html'].includes(toolState.contrastBadgeFmt)) toolState.contrastBadgeFmt = 'markdown';

        const recordRecent = () => {
            const fg = toolState.contrastFg.toUpperCase();
            const bg = toolState.contrastBg.toUpperCase();
            const entry = { fg, bg, colors: [fg, bg] };
            const list = (toolState.contrastRecent || []).filter((it) => !(it.fg === fg && it.bg === bg));
            list.unshift(entry);
            toolState.contrastRecent = list.slice(0, 12);
            savePalList(CONTRAST_RECENT_KEY, toolState.contrastRecent, 12);
        };

        const setSliderTrack = (el, val, min, max) => {
            if (!el) return;
            const pct = ((Number(val) - min) / (max - min)) * 100;
            el.style.background = `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${pct}%, #36363D ${pct}%, #36363D 100%)`;
        };

        mount.innerHTML = `
            <div class="pk-topbar cc-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="ccBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">Contrast checker</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="ccPinTopBtn" type="button" class="pk-top-btn" title="Pin foreground color">
                        ${PK_ICON_PIN}
                        <span id="ccPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="ccRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="ccRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent pairs</span>
                                <button id="ccClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="ccRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Hero Grid -->
            <div class="cc-hero-grid">
                <div class="cc-left-col">
                    <div id="ccSpecimen" class="cc-specimen-card">
                        <div class="cc-spec-meta">
                            <span>TYPE SPECIMEN</span>
                            <span id="ccSpecFontLbl">GEORGIA</span>
                        </div>
                        <div class="cc-spec-center">
                            <span id="ccSpecWord" class="cc-spec-word">Form</span>
                            ${CC_ICON_STAR}
                        </div>
                        <p id="ccSpecSample" class="cc-spec-sample">A quick brown fox jumps over the lazy dog.</p>
                    </div>

                    <div class="cc-typo-bar">
                        <input id="ccWordInput" type="text" maxlength="14" value="${ccEscapeHtml(toolState.contrastWord)}" class="cc-input-box cc-word-inp" placeholder="Display word" aria-label="Display word">
                        <div class="cc-select-wrap">
                            <select id="ccFontSelect" class="cc-font-select" aria-label="Font family">
                                ${CC_FONTS.map((f) => `<option value="${f.id}">${f.label}</option>`).join('')}
                            </select>
                            <svg class="cc-select-caret" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </div>
                        <label class="cc-slider-group">
                            <span id="ccSizeVal" class="cc-slider-lbl">${toolState.contrastSize}px</span>
                            <input id="ccSizeRange" type="range" min="12" max="32" step="1" value="${toolState.contrastSize}" class="cc-range" aria-label="Sample font size">
                        </label>
                        <label class="cc-slider-group">
                            <span id="ccWeightVal" class="cc-slider-lbl">${toolState.contrastWeight}</span>
                            <input id="ccWeightRange" type="range" min="300" max="900" step="100" value="${toolState.contrastWeight}" class="cc-range" aria-label="Font weight">
                        </label>
                    </div>

                    <input id="ccSampleInput" type="text" maxlength="120" value="${ccEscapeHtml(toolState.contrastSample)}" class="cc-input-box cc-sample-inp" placeholder="Enter sample sentence..." aria-label="Sample sentence">
                </div>

                <aside class="cc-right-col">
                    <div class="cc-pair-row">
                        <div class="cc-color-col">
                            <span class="cc-field-lbl">Foreground</span>
                            <div class="cc-hex-pill">
                                <button id="ccFgPickBtn" type="button" class="cc-sw-btn" aria-label="Pick foreground color">
                                    <span id="ccFgDot" class="cc-sw-dot"></span>
                                </button>
                                <input id="ccFgHex" type="text" maxlength="7" class="cc-hex-inp" spellcheck="false" autocomplete="off" aria-label="Foreground HEX">
                            </div>
                        </div>

                        <button id="ccSwapBtn" type="button" class="cc-swap-btn" title="Swap foreground and background" aria-label="Swap colors">
                            <span class="cc-swap-ico">${H2R_ICON_SHUFFLE}</span>
                        </button>

                        <div class="cc-color-col">
                            <span class="cc-field-lbl">Background</span>
                            <div class="cc-hex-pill">
                                <button id="ccBgPickBtn" type="button" class="cc-sw-btn" aria-label="Pick background color">
                                    <span id="ccBgDot" class="cc-sw-dot"></span>
                                </button>
                                <input id="ccBgHex" type="text" maxlength="7" class="cc-hex-inp" spellcheck="false" autocomplete="off" aria-label="Background HEX">
                            </div>
                        </div>
                    </div>

                    <div class="cc-score-head">
                        <span class="cc-score-kicker">WCAG 2.2</span>
                        <span id="ccWcagPill" class="cc-status-pill">AA Pass</span>
                    </div>

                    <div id="ccRatioBig" class="cc-big-score">6.28:1</div>

                    <div class="cc-checks-grid">
                        <div class="cc-check-item" id="ccChkAaN">${CC_ICON_CHECK}<div><strong>AA Normal</strong><span>4.5:1</span></div></div>
                        <div class="cc-check-item" id="ccChkAaL">${CC_ICON_CHECK}<div><strong>AA Large</strong><span>3:1</span></div></div>
                        <div class="cc-check-item" id="ccChkAaaN">${CC_ICON_FAIL}<div><strong>AAA Normal</strong><span>7:1</span></div></div>
                        <div class="cc-check-item" id="ccChkAaaL">${CC_ICON_CHECK}<div><strong>AAA Large</strong><span>4.5:1</span></div></div>
                    </div>

                    <div class="cc-fix-row">
                        <button id="ccFixAaBtn" type="button" class="cc-fix-btn" disabled>Passes AA</button>
                        <button id="ccFixAaaBtn" type="button" class="cc-fix-btn" disabled>AAA unavailable</button>
                        <button id="ccResetBtn" type="button" class="cc-reset-btn" title="Reset / Undo" aria-label="Reset pair">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
                                <path d="M3 3v5h5"/>
                            </svg>
                        </button>
                    </div>

                    <div class="cc-presets-row">
                        ${CC_PRESETS.map((pr, idx) => `
                            <button type="button" class="cc-preset-aa" data-cc-preset="${idx}" style="background:${pr.bg};color:${pr.fg};" title="${pr.label} (${pr.fg} / ${pr.bg})">Aa</button>
                        `).join('')}
                    </div>

                    <div class="cc-copy-row">
                        <button id="ccCopyCssBtn" type="button" class="cc-copy-primary">
                            <span id="ccCopyCssIco">${PK_ICON_COPY}</span>
                            <span>Copy CSS</span>
                        </button>
                        <button id="ccCopyReportBtn" type="button" class="cc-copy-ghost">Copy report</button>
                    </div>
                </aside>
            </div>

            <!-- APCA-W3 + Readability at scale -->
            <section class="cc-lower-grid" aria-label="APCA and Readability">
                <div class="cc-apca-col">
                    <div class="cc-score-head">
                        <span class="cc-score-kicker">APCA-W3</span>
                        <span id="ccApcaPolPill" class="cc-status-pill">Light on Dark</span>
                    </div>

                    <div id="ccApcaBig" class="cc-big-score">Lc -85.7</div>

                    <div class="cc-checks-grid">
                        <div class="cc-check-item" id="ccApca90">${CC_ICON_FAIL}<div><strong>Fluent Body</strong><span>|Lc| 90</span></div></div>
                        <div class="cc-check-item" id="ccApca75">${CC_ICON_CHECK}<div><strong>Body 16px</strong><span>|Lc| 75</span></div></div>
                        <div class="cc-check-item" id="ccApca60">${CC_ICON_CHECK}<div><strong>Large / UI</strong><span>|Lc| 60</span></div></div>
                        <div class="cc-check-item" id="ccApca45">${CC_ICON_CHECK}<div><strong>Spot / Non-text</strong><span>|Lc| 45</span></div></div>
                    </div>

                    <p id="ccApcaVerdict" class="cc-apca-verdict">Body Text Ready · Readable for 16px normal weight body copy</p>

                    <button id="ccReverseBtn" type="button" class="cc-outline-pill">
                        <span>Compare reverse polarity</span>
                        <span aria-hidden="true">→</span>
                    </button>
                </div>

                <div class="cc-scale-col">
                    <h2 class="cc-scale-title">Readability at scale</h2>
                    <div id="ccScaleCard" class="cc-scale-card">
                        <div class="cc-scale-line" style="font-size:28px;font-weight:700;">28px · <span data-cc-scale-txt></span></div>
                        <div class="cc-scale-line" style="font-size:18px;font-weight:700;">18px · <span data-cc-scale-txt></span></div>
                        <div class="cc-scale-line" style="font-size:16px;font-weight:500;">16px · <span data-cc-scale-txt></span></div>
                        <div class="cc-scale-line" style="font-size:14px;font-weight:500;">14px · <span data-cc-scale-txt></span></div>
                        <div class="cc-scale-line" style="font-size:12px;font-weight:400;">12px · <span data-cc-scale-txt></span></div>
                        <div class="cc-scale-ui-wrap">
                            <span id="ccScaleUiBtn" class="cc-scale-ui-btn">✓ UI control</span>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Embeddable contrast badge -->
            <section class="cc-badge-section" aria-label="Embeddable contrast badge">
                <div class="cc-badge-head">
                    <div>
                        <h2 class="cc-badge-title">Embeddable contrast badge</h2>
                        <p class="cc-badge-sub">Drop a live SVG accessibility badge into GitHub READMEs, Storybook or design docs.</p>
                    </div>
                    <div class="cc-fmt-toggle" role="tablist">
                        <button type="button" class="cc-fmt-btn" data-cc-bfmt="markdown">Markdown</button>
                        <button type="button" class="cc-fmt-btn" data-cc-bfmt="html">HTML</button>
                    </div>
                </div>

                <div class="cc-badge-preview-row">
                    <div id="ccBadgePreview" class="cc-badge-preview"></div>
                    <button id="ccCopyBadgeBtn" type="button" class="cc-outline-pill">Copy MARKDOWN</button>
                </div>

                <pre class="cc-code-box"><code id="ccBadgeCode"></code></pre>
            </section>

            <footer class="cc-footer-note">
                <p>Measure both WCAG 2.2 contrast ratios and APCA-W3 perceptual Lc scores side-by-side. Fix failing colors in 1 click using OKLCH lightness nudging and generate embeddable SVG badges.</p>
            </footer>
        `;

        const specimenEl = document.getElementById('ccSpecimen');
        const specFontLbl = document.getElementById('ccSpecFontLbl');
        const specWordEl = document.getElementById('ccSpecWord');
        const specSampleEl = document.getElementById('ccSpecSample');
        const wordInput = document.getElementById('ccWordInput');
        const fontSelect = document.getElementById('ccFontSelect');
        const sizeRange = document.getElementById('ccSizeRange');
        const sizeVal = document.getElementById('ccSizeVal');
        const weightRange = document.getElementById('ccWeightRange');
        const weightVal = document.getElementById('ccWeightVal');
        const sampleInput = document.getElementById('ccSampleInput');
        const fgDot = document.getElementById('ccFgDot');
        const fgHexInp = document.getElementById('ccFgHex');
        const bgDot = document.getElementById('ccBgDot');
        const bgHexInp = document.getElementById('ccBgHex');
        const wcagPill = document.getElementById('ccWcagPill');
        const ratioBig = document.getElementById('ccRatioBig');
        const fixAaBtn = document.getElementById('ccFixAaBtn');
        const fixAaaBtn = document.getElementById('ccFixAaaBtn');
        const apcaPolPill = document.getElementById('ccApcaPolPill');
        const apcaBig = document.getElementById('ccApcaBig');
        const apcaVerdict = document.getElementById('ccApcaVerdict');
        const scaleCard = document.getElementById('ccScaleCard');
        const scaleUiBtn = document.getElementById('ccScaleUiBtn');
        const badgePreview = document.getElementById('ccBadgePreview');
        const badgeCode = document.getElementById('ccBadgeCode');
        const copyBadgeBtn = document.getElementById('ccCopyBadgeBtn');
        const pinTopBtn = document.getElementById('ccPinTopBtn');
        const pinTopLabel = document.getElementById('ccPinTopLabel');
        const recentBtn = document.getElementById('ccRecentBtn');
        const recentPopover = document.getElementById('ccRecentPopover');
        const recentList = document.getElementById('ccRecentList');

        let curRatio = 1;
        let curLc = 0;
        let aaFixHex = null;
        let aaaFixHex = null;

        const setCheck = (id, ok, title, sub) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.innerHTML = `${ok ? CC_ICON_CHECK : CC_ICON_FAIL}<div><strong>${title}</strong><span>${sub}</span></div>`;
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(toolState.contrastFg);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.contrastRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent pairs yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ex-recent-item';
                btn.innerHTML = `
                    <span class="ex-recent-name">${entry.fg} / ${entry.bg}</span>
                    <span class="ex-recent-dots">
                        <span class="ex-recent-dot" style="background:${entry.fg};"></span>
                        <span class="ex-recent-dot" style="background:${entry.bg};"></span>
                    </span>
                `;
                btn.addEventListener('click', () => {
                    toolState.contrastFg = entry.fg;
                    toolState.contrastBg = entry.bg;
                    updateAll(false);
                    recentPopover.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(btn);
            });
        };

        const getBadgeSnippet = (fg, bg, ratioStr, grade, lcAbs) => {
            const fClean = fg.replace('#', '');
            const bClean = bg.replace('#', '');
            const svgUrl = `https://lumi-colors.local/api/badge/contrast/${fClean}/${bClean}.svg`;
            const pageUrl = `https://lumi-colors.local/tools.html?tool=contrast&fg=${fClean}&bg=${bClean}`;
            if (toolState.contrastBadgeFmt === 'html') {
                return `<a href="${pageUrl}"><img src="${svgUrl}" alt="Contrast ${ratioStr}:1 (${grade} · Lc ${lcAbs})" /></a>`;
            }
            return `[![Contrast ${ratioStr}:1](${svgUrl})](${pageUrl})`;
        };

        const updateAll = (skipInputs) => {
            const fg = toolState.contrastFg.toUpperCase();
            const bg = toolState.contrastBg.toUpperCase();
            const fgRgb = hexToRgb8(fg) || { r: 255, g: 255, b: 255 };
            const bgRgb = hexToRgb8(bg) || { r: 79, g: 70, b: 229 };

            const l1 = getRelativeLuminance(fgRgb.r / 255, fgRgb.g / 255, fgRgb.b / 255);
            const l2 = getRelativeLuminance(bgRgb.r / 255, bgRgb.g / 255, bgRgb.b / 255);
            curRatio = calcContrastRatio(l1, l2);
            const ratioStr = (Math.floor(curRatio * 100) / 100).toFixed(2);
            curLc = ccCalcApca(fgRgb, bgRgb);
            const absLc = Math.abs(curLc);
            const lcRound = Math.round(absLc);

            const fontMeta = CC_FONTS.find((f) => f.id === toolState.contrastFont) || CC_FONTS[0];
            specimenEl.style.background = bg;
            specimenEl.style.color = fg;
            specFontLbl.textContent = fontMeta.label.toUpperCase();
            specWordEl.textContent = toolState.contrastWord || 'Form';
            specWordEl.style.fontFamily = fontMeta.css;
            specWordEl.style.fontWeight = String(toolState.contrastWeight);
            specSampleEl.textContent = toolState.contrastSample || 'A quick brown fox jumps over the lazy dog.';
            specSampleEl.style.fontFamily = fontMeta.css;
            specSampleEl.style.fontSize = `${toolState.contrastSize}px`;
            specSampleEl.style.fontWeight = String(toolState.contrastWeight);

            fontSelect.value = fontMeta.id;
            sizeRange.value = String(toolState.contrastSize);
            sizeVal.textContent = `${toolState.contrastSize}px`;
            setSliderTrack(sizeRange, toolState.contrastSize, 12, 32);
            weightRange.value = String(toolState.contrastWeight);
            weightVal.textContent = String(toolState.contrastWeight);
            setSliderTrack(weightRange, toolState.contrastWeight, 300, 900);

            fgDot.style.background = fg;
            bgDot.style.background = bg;
            if (!skipInputs) {
                fgHexInp.value = fg;
                bgHexInp.value = bg;
            }

            // WCAG 2.2
            const aaN = curRatio >= 4.5;
            const aaL = curRatio >= 3.0;
            const aaaN = curRatio >= 7.0;
            const aaaL = curRatio >= 4.5;
            const grade = aaaN ? 'AAA' : (aaN ? 'AA' : (aaL ? 'AA Large' : 'Fail'));
            wcagPill.textContent = aaaN ? 'AAA Pass' : (aaN ? 'AA Pass' : (aaL ? 'AA Large' : 'Fail'));
            wcagPill.className = `cc-status-pill ${aaN ? 'is-pass' : (aaL ? 'is-warn' : 'is-fail')}`;
            ratioBig.textContent = `${ratioStr}:1`;
            setCheck('ccChkAaN', aaN, 'AA Normal', '4.5:1');
            setCheck('ccChkAaL', aaL, 'AA Large', '3:1');
            setCheck('ccChkAaaN', aaaN, 'AAA Normal', '7:1');
            setCheck('ccChkAaaL', aaaL, 'AAA Large', '4.5:1');

            // Auto-fix OKLCH
            aaFixHex = aaN ? null : ccFindOklchFix(fg, bg, 4.5);
            aaaFixHex = aaaN ? null : ccFindOklchFix(fg, bg, 7.0);
            if (aaN) {
                fixAaBtn.textContent = 'Passes AA';
                fixAaBtn.disabled = true;
            } else if (aaFixHex) {
                fixAaBtn.textContent = `Fix AA → ${aaFixHex}`;
                fixAaBtn.disabled = false;
            } else {
                fixAaBtn.textContent = 'AA unavailable';
                fixAaBtn.disabled = true;
            }
            if (aaaN) {
                fixAaaBtn.textContent = 'Passes AAA';
                fixAaaBtn.disabled = true;
            } else if (aaaFixHex) {
                fixAaaBtn.textContent = `Fix AAA → ${aaaFixHex}`;
                fixAaaBtn.disabled = false;
            } else {
                fixAaaBtn.textContent = 'AAA unavailable';
                fixAaaBtn.disabled = true;
            }

            // APCA-W3
            const isLightOnDark = curLc < 0;
            apcaPolPill.textContent = isLightOnDark ? 'Light on Dark' : 'Dark on Light';
            apcaPolPill.className = `cc-status-pill ${absLc >= 60 ? 'is-pass' : (absLc >= 45 ? 'is-warn' : 'is-fail')}`;
            apcaBig.textContent = `Lc ${curLc.toFixed(1)}`;
            setCheck('ccApca90', absLc >= 90, 'Fluent Body', '|Lc| 90');
            setCheck('ccApca75', absLc >= 75, 'Body 16px', '|Lc| 75');
            setCheck('ccApca60', absLc >= 60, 'Large / UI', '|Lc| 60');
            setCheck('ccApca45', absLc >= 45, 'Spot / Non-text', '|Lc| 45');
            apcaVerdict.textContent = absLc >= 90
                ? 'Fluent Reading · Excellent for long-form small body copy'
                : absLc >= 75
                    ? 'Body Text Ready · Readable for 16px normal weight body copy'
                    : absLc >= 60
                        ? 'Content & Large UI · Good for 18px+ bold or UI labels'
                        : absLc >= 45
                            ? 'Headlines & Spot · Reserve for 24px+ display or non-text'
                            : 'Insufficient Contrast · Too low for readable interface text';

            // Readability at scale
            scaleCard.style.background = bg;
            scaleCard.style.color = fg;
            scaleUiBtn.style.borderColor = fg;
            scaleUiBtn.style.color = fg;
            scaleCard.querySelectorAll('[data-cc-scale-txt]').forEach((el) => {
                el.textContent = toolState.contrastSample || 'A quick brown fox jumps over the lazy dog.';
            });

            // Presets highlight
            mount.querySelectorAll('[data-cc-preset]').forEach((btn) => {
                const p = CC_PRESETS[Number(btn.dataset.ccPreset)];
                btn.classList.toggle('is-active', p.fg === fg && p.bg === bg);
            });

            // Embeddable badge preview
            const rightLabel = `WCAG ${grade} ${ratioStr}:1 · Lc ${lcRound}`;
            const badgeColor = aaN ? bg : (aaL ? '#D97706' : '#DC2626');
            const badgeInk = utBestInk(badgeColor, '#FFFFFF', '#090A10');
            badgePreview.innerHTML = `
                <span class="cc-bprev-left">
                    <span class="cc-bprev-dots"><i style="background:${fg};"></i><i style="background:${bg};"></i></span>
                    <span>contrast</span>
                </span>
                <span class="cc-bprev-right" style="background:${badgeColor};color:${badgeInk};">${rightLabel}</span>
            `;

            mount.querySelectorAll('[data-cc-bfmt]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.ccBfmt === toolState.contrastBadgeFmt);
            });
            badgeCode.textContent = getBadgeSnippet(fg, bg, ratioStr, grade, lcRound);
            copyBadgeBtn.textContent = `Copy ${toolState.contrastBadgeFmt.toUpperCase()}`;
            syncPinBtn();
        };

        // Wire events
        document.getElementById('ccBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(toolState.contrastFg, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPopover.classList.toggle('hidden') === false;
            recentBtn.setAttribute('aria-expanded', String(open));
            if (open) renderRecentList();
        });
        document.getElementById('ccClearRecentBtn').addEventListener('click', () => {
            toolState.contrastRecent = [];
            savePalList(CONTRAST_RECENT_KEY, [], 12);
            renderRecentList();
        });
        const onOutsideCc = (e) => {
            if (!recentPopover.isConnected) {
                document.removeEventListener('click', onOutsideCc);
                return;
            }
            if (!recentPopover.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPopover.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        };
        document.addEventListener('click', onOutsideCc);

        wordInput.addEventListener('input', () => { toolState.contrastWord = wordInput.value; updateAll(true); });
        sampleInput.addEventListener('input', () => { toolState.contrastSample = sampleInput.value; updateAll(true); });
        fontSelect.addEventListener('change', () => { toolState.contrastFont = fontSelect.value; updateAll(true); });
        sizeRange.addEventListener('input', () => { toolState.contrastSize = parseInt(sizeRange.value, 10) || 18; updateAll(true); });
        weightRange.addEventListener('input', () => { toolState.contrastWeight = parseInt(weightRange.value, 10) || 500; updateAll(true); });

        document.getElementById('ccFgPickBtn').addEventListener('click', (e) => {
            openStudioColorPopover(
                e.currentTarget,
                toolState.contrastFg,
                (hx) => { toolState.contrastFg = hx.toUpperCase(); updateAll(false); },
                () => { recordRecent(); renderRecentList(); }
            );
        });
        document.getElementById('ccBgPickBtn').addEventListener('click', (e) => {
            openStudioColorPopover(
                e.currentTarget,
                toolState.contrastBg,
                (hx) => { toolState.contrastBg = hx.toUpperCase(); updateAll(false); },
                () => { recordRecent(); renderRecentList(); }
            );
        });

        const wireHexInput = (inp, key) => {
            inp.addEventListener('input', () => {
                const raw = inp.value.trim();
                if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
                    const rgb = hexToRgb8(raw);
                    if (rgb) {
                        toolState[key] = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                        updateAll(true);
                    }
                }
            });
            inp.addEventListener('change', () => {
                const rgb = hexToRgb8(inp.value.trim());
                if (rgb) {
                    toolState[key] = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                    updateAll(false);
                    recordRecent();
                    renderRecentList();
                } else {
                    inp.value = toolState[key].toUpperCase();
                }
            });
        };
        wireHexInput(fgHexInp, 'contrastFg');
        wireHexInput(bgHexInp, 'contrastBg');

        const swapPair = () => {
            toolState.contrastPrev = { fg: toolState.contrastFg, bg: toolState.contrastBg };
            const tmp = toolState.contrastFg;
            toolState.contrastFg = toolState.contrastBg;
            toolState.contrastBg = tmp;
            updateAll(false);
            recordRecent();
            renderRecentList();
        };
        document.getElementById('ccSwapBtn').addEventListener('click', swapPair);
        document.getElementById('ccReverseBtn').addEventListener('click', swapPair);

        fixAaBtn.addEventListener('click', () => {
            if (!aaFixHex) return;
            toolState.contrastPrev = { fg: toolState.contrastFg, bg: toolState.contrastBg };
            toolState.contrastFg = aaFixHex;
            updateAll(false);
            recordRecent();
            renderRecentList();
        });
        fixAaaBtn.addEventListener('click', () => {
            if (!aaaFixHex) return;
            toolState.contrastPrev = { fg: toolState.contrastFg, bg: toolState.contrastBg };
            toolState.contrastFg = aaaFixHex;
            updateAll(false);
            recordRecent();
            renderRecentList();
        });
        document.getElementById('ccResetBtn').addEventListener('click', () => {
            if (toolState.contrastPrev) {
                toolState.contrastFg = toolState.contrastPrev.fg;
                toolState.contrastBg = toolState.contrastPrev.bg;
                toolState.contrastPrev = null;
            } else {
                toolState.contrastFg = '#FFFFFF';
                toolState.contrastBg = '#4F46E5';
            }
            updateAll(false);
        });

        mount.querySelectorAll('[data-cc-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const p = CC_PRESETS[Number(btn.dataset.ccPreset)];
                if (!p) return;
                toolState.contrastPrev = { fg: toolState.contrastFg, bg: toolState.contrastBg };
                toolState.contrastFg = p.fg;
                toolState.contrastBg = p.bg;
                updateAll(false);
                recordRecent();
                renderRecentList();
            });
        });

        document.getElementById('ccCopyCssBtn').addEventListener('click', () => {
            const css = `color: ${toolState.contrastFg};\nbackground-color: ${toolState.contrastBg};`;
            handlers.onCopy(css, 'CSS colors');
        });
        document.getElementById('ccCopyReportBtn').addEventListener('click', () => {
            const rep = `LUMI COLORS Contrast Report\nForeground: ${toolState.contrastFg}\nBackground: ${toolState.contrastBg}\nWCAG 2.2: ${curRatio.toFixed(2)}:1 (${curRatio >= 7 ? 'AAA' : curRatio >= 4.5 ? 'AA' : curRatio >= 3 ? 'AA Large' : 'Fail'})\nAPCA-W3: Lc ${curLc.toFixed(1)}`;
            handlers.onCopy(rep, 'Contrast report');
        });

        mount.querySelectorAll('[data-cc-bfmt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                toolState.contrastBadgeFmt = btn.dataset.ccBfmt;
                updateAll(false);
            });
        });
        copyBadgeBtn.addEventListener('click', () => {
            handlers.onCopy(badgeCode.textContent, `Badge ${toolState.contrastBadgeFmt.toUpperCase()}`);
        });

        updateAll(false);
        renderRecentList();
    }

    // =========================================================================
    // 9. PALETTE GENERATOR STUDIO (BAUHAUS BLOCKS / RIBBONS / STRIPS + SPACE)
    // =========================================================================
    const PG_ICON_LOCK_OPEN = `
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2"/>
            <path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>
        </svg>`;

    const PG_ICON_LOCK_CLOSED = `
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" fill="currentColor" fill-opacity="0.22"/>
            <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
        </svg>`;

    const PG_ICON_PENCIL = `
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20h9"/>
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>
        </svg>`;

    const PG_ICON_CLOSE = `
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8"/>
        </svg>`;

    const PG_ICON_HEART = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20.5l-1.4-1.3C5.4 14.5 2 11.4 2 7.6 2 4.5 4.4 2 7.5 2c1.7 0 3.4.8 4.5 2.1C13.1 2.8 14.8 2 16.5 2 19.6 2 22 4.5 22 7.6c0 3.8-3.4 6.9-8.6 11.6L12 20.5z"/>
        </svg>`;

    const PG_ICON_DOWNLOAD = `
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12"/>
            <path d="M7 10l5 5 5-5"/>
            <path d="M4 20h16"/>
        </svg>`;

    const PG_ICON_UNDO = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
            <path d="M3 3v5h5"/>
        </svg>`;

    function pgMulberry32(seed) {
        let t = seed >>> 0;
        return function () {
            t += 0x6D2B79F5;
            let r = Math.imul(t ^ (t >>> 15), 1 | t);
            r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
            return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
        };
    }

    function pgGetInk(hex) {
        const rgb = hexToRgb8(hex);
        if (!rgb) return '#FFFFFF';
        const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        return lum > 0.32 ? '#111113' : '#FFFFFF';
    }

    function buildPaletteArtworkSvg(hexList, pattern, seed, opts) {
        const colors = hexList.length ? hexList : ['#14133A', '#F3409F', '#E5A509'];
        const n = colors.length;
        const rows = 4;
        const cell = 120;
        const W = Math.max(8, n) * cell;
        const H = rows * cell;
        const rand = pgMulberry32(seed || 1);
        const includeSwatches = Boolean(opts && opts.includeSwatches);
        let viewH = H;
        let totalH = includeSwatches ? viewH + 110 : viewH;

        const pickOther = (notIdx) => {
            if (n <= 1) return colors[0];
            let idx = Math.floor(rand() * n);
            if (idx === notIdx) idx = (idx + 1 + Math.floor(rand() * (n - 1))) % n;
            return colors[idx];
        };

        let body = '';

        if (pattern === 'strips') {
            const sw = W / n;
            for (let i = 0; i < n; i++) {
                body += `<rect x="${(i * sw).toFixed(2)}" y="0" width="${(sw + 0.6).toFixed(2)}" height="${H}" fill="${colors[i]}"/>`;
            }
        } else if (pattern === 'ribbons') {
            // Iconic Bauhaus interlocking quarter-circle ribbon waves (∩ ∪ ∩ ∪)
            const cols = Math.max(6, Math.min(8, n + 2));
            const S = W / cols;
            const Rin = S * 0.48;
            const rInnerDiff = S - Rin;
            const offsetY = S * 0.56;
            const gridRows = 4;
            const colorShift = Math.floor(rand() * n);
            viewH = S * 2.88;
            totalH = includeSwatches ? viewH + 110 : viewH;

            const pickDistinct = (excludeA, excludeB) => {
                const pool = [];
                for (let k = 0; k < n; k++) {
                    if (k !== excludeA && k !== excludeB) pool.push(k);
                }
                if (!pool.length) {
                    for (let k = 0; k < n; k++) {
                        if (k !== excludeA) pool.push(k);
                    }
                }
                if (!pool.length) return 0;
                return pool[Math.floor(rand() * pool.length)];
            };

            body += `<g transform="translate(0, ${(-offsetY).toFixed(2)})">`;
            for (let r = 0; r < gridRows; r++) {
                const isEvenRow = r % 2 === 0;
                for (let c = 0; c < cols; c++) {
                    const x = c * S;
                    const y = r * S;
                    const isEvenCol = c % 2 === 0;

                    // Corner orientation guarantees seamless vertical & horizontal S-wave continuity
                    let corner;
                    if (isEvenRow) corner = isEvenCol ? 'BR' : 'BL';
                    else           corner = isEvenCol ? 'TR' : 'TL';

                    const bandIdx = (c + r + colorShift + Math.floor(rand() * n)) % n;
                    const bgIdx = pickDistinct(bandIdx, -1);
                    const innerIdx = pickDistinct(bandIdx, bgIdx);

                    const bg = colors[bgIdx];
                    const band = colors[bandIdx];
                    const inner = colors[innerIdx];

                    let bandPath;
                    let innerPath;
                    if (corner === 'BR') {
                        bandPath = `M0,${S} A${S},${S} 0 0 1 ${S},0 L${S},${rInnerDiff} A${Rin},${Rin} 0 0 0 ${rInnerDiff},${S} Z`;
                        innerPath = `M${rInnerDiff},${S} A${Rin},${Rin} 0 0 1 ${S},${rInnerDiff} L${S},${S} Z`;
                    } else if (corner === 'BL') {
                        bandPath = `M0,0 A${S},${S} 0 0 1 ${S},${S} L${Rin},${S} A${Rin},${Rin} 0 0 0 0,${rInnerDiff} Z`;
                        innerPath = `M0,${rInnerDiff} A${Rin},${Rin} 0 0 1 ${Rin},${S} L0,${S} Z`;
                    } else if (corner === 'TR') {
                        bandPath = `M0,0 A${S},${S} 0 0 0 ${S},${S} L${S},${Rin} A${Rin},${Rin} 0 0 1 ${rInnerDiff},0 Z`;
                        innerPath = `M${rInnerDiff},0 A${Rin},${Rin} 0 0 0 ${S},${Rin} L${S},0 Z`;
                    } else {
                        bandPath = `M0,${S} A${S},${S} 0 0 0 ${S},0 L${Rin},0 A${Rin},${Rin} 0 0 1 0,${Rin} Z`;
                        innerPath = `M0,${Rin} A${Rin},${Rin} 0 0 0 ${Rin},0 L0,0 Z`;
                    }

                    body += `<g transform="translate(${x.toFixed(2)},${y.toFixed(2)})">`;
                    body += `<rect width="${(S + 0.6).toFixed(2)}" height="${(S + 0.6).toFixed(2)}" fill="${bg}"/>`;
                    body += `<path d="${bandPath}" fill="${band}"/>`;
                    body += `<path d="${innerPath}" fill="${inner}"/>`;
                    body += `</g>`;
                }
            }
            body += `</g>`;
        } else {
            // Bauhaus / Swiss geometric 'blocks' poster
            const cols = Math.max(8, n);
            const cw = W / cols;
            const ch = H / rows;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const x = c * cw;
                    const y = r * ch;
                    const bgIdx = (c + r * 2 + Math.floor(rand() * 2)) % n;
                    const bg = colors[bgIdx];
                    const fg = pickOther(bgIdx);
                    const fg2 = pickOther((bgIdx + 1) % n);
                    const s = Math.min(cw, ch);
                    const shape = Math.floor(rand() * 10);

                    body += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">`;
                    body += `<rect width="${(cw + 0.5).toFixed(1)}" height="${(ch + 0.5).toFixed(1)}" fill="${bg}"/>`;

                    if (shape === 0) {
                        // Quarter circle
                        const corner = Math.floor(rand() * 4);
                        const paths = [
                            `M0,0 L${cw},0 A${cw},${ch} 0 0 1 0,${ch} Z`,
                            `M${cw},0 L${cw},${ch} A${cw},${ch} 0 0 1 0,0 Z`,
                            `M${cw},${ch} L0,${ch} A${cw},${ch} 0 0 1 ${cw},0 Z`,
                            `M0,${ch} L0,0 A${cw},${ch} 0 0 1 ${cw},${ch} Z`
                        ];
                        body += `<path d="${paths[corner]}" fill="${fg}"/>`;
                    } else if (shape === 1) {
                        // Full circle centered
                        const rad = s * (0.34 + rand() * 0.14);
                        body += `<circle cx="${cw / 2}" cy="${ch / 2}" r="${rad.toFixed(1)}" fill="${fg}"/>`;
                    } else if (shape === 2) {
                        // Semicircle / arch
                        const dir = Math.floor(rand() * 4);
                        if (dir === 0) body += `<path d="M0,${ch} A${cw / 2},${ch * 0.85} 0 0 1 ${cw},${ch} Z" fill="${fg}"/>`;
                        else if (dir === 1) body += `<path d="M0,0 A${cw / 2},${ch * 0.85} 0 0 0 ${cw},0 Z" fill="${fg}"/>`;
                        else if (dir === 2) body += `<path d="M0,0 A${cw * 0.85},${ch / 2} 0 0 1 0,${ch} Z" fill="${fg}"/>`;
                        else body += `<path d="M${cw},0 A${cw * 0.85},${ch / 2} 0 0 0 ${cw},${ch} Z" fill="${fg}"/>`;
                    } else if (shape === 3) {
                        // Diagonal triangle split
                        const flip = rand() > 0.5;
                        body += flip
                            ? `<polygon points="0,0 ${cw},0 0,${ch}" fill="${fg}"/>`
                            : `<polygon points="${cw},0 ${cw},${ch} 0,${ch}" fill="${fg}"/>`;
                    } else if (shape === 4) {
                        // 2×2 checkerboard
                        body += `<rect width="${cw / 2}" height="${ch / 2}" fill="${fg}"/>`;
                        body += `<rect x="${cw / 2}" y="${ch / 2}" width="${cw / 2}" height="${ch / 2}" fill="${fg}"/>`;
                        if (rand() > 0.45) {
                            body += `<rect x="${cw / 2}" y="0" width="${cw / 2}" height="${ch / 2}" fill="${fg2}"/>`;
                        }
                    } else if (shape === 5) {
                        // Leaf / petal (lens curve)
                        const flip = rand() > 0.5;
                        body += flip
                            ? `<path d="M0,0 Q${cw},0 ${cw},${ch} Q0,${ch} 0,0 Z" fill="${fg}"/>`
                            : `<path d="M${cw},0 Q${cw},${ch} 0,${ch} Q0,0 ${cw},0 Z" fill="${fg}"/>`;
                    } else if (shape === 6) {
                        // Thick quarter arc ring
                        const rot = Math.floor(rand() * 4) * 90;
                        const t = s * 0.34;
                        body += `<g transform="translate(${cw / 2},${ch / 2}) rotate(${rot}) translate(${-cw / 2},${-ch / 2})">`;
                        body += `<path d="M0,${ch} A${cw},${ch} 0 0 1 ${cw},0 L${cw},${t} A${cw - t},${ch - t} 0 0 0 ${t},${ch} Z" fill="${fg}"/>`;
                        body += `</g>`;
                    } else if (shape === 7) {
                        // Double semicircles
                        if (rand() > 0.5) {
                            body += `<path d="M0,0 A${cw / 2},${ch / 2} 0 0 1 0,${ch} Z" fill="${fg}"/>`;
                            body += `<path d="M${cw / 2},0 A${cw / 2},${ch / 2} 0 0 1 ${cw / 2},${ch} Z" fill="${fg2}"/>`;
                        } else {
                            body += `<path d="M0,${ch / 2} A${cw / 2},${ch / 2} 0 0 1 ${cw},${ch / 2} Z" fill="${fg}"/>`;
                            body += `<path d="M0,${ch} A${cw / 2},${ch / 2} 0 0 1 ${cw},${ch} Z" fill="${fg2}"/>`;
                        }
                    } else if (shape === 8) {
                        // Half rect + accent dot or circle
                        if (rand() > 0.5) {
                            body += `<rect width="${cw / 2}" height="${ch}" fill="${fg}"/>`;
                            body += `<circle cx="${cw * 0.75}" cy="${ch * 0.75}" r="${(s * 0.17).toFixed(1)}" fill="${fg2}"/>`;
                        } else {
                            body += `<rect y="${ch / 2}" width="${cw}" height="${ch / 2}" fill="${fg}"/>`;
                            body += `<circle cx="${cw * 0.28}" cy="${ch * 0.28}" r="${(s * 0.16).toFixed(1)}" fill="${fg2}"/>`;
                        }
                    } else {
                        // Inset circle inside half-square
                        body += `<path d="M0,0 L${cw},0 L${cw},${ch / 2} L0,${ch / 2} Z" fill="${fg}"/>`;
                        body += `<path d="M0,${ch} A${cw / 2},${ch / 2} 0 0 1 ${cw},${ch} Z" fill="${fg2}"/>`;
                    }

                    body += `</g>`;
                }
            }
        }

        if (includeSwatches) {
            const sw = W / n;
            colors.forEach((hx, i) => {
                const ink = pgGetInk(hx);
                body += `<rect x="${(i * sw).toFixed(2)}" y="${viewH.toFixed(2)}" width="${(sw + 0.6).toFixed(2)}" height="110" fill="${hx}"/>`;
                body += `<text x="${(i * sw + sw / 2).toFixed(2)}" y="${(viewH + 63).toFixed(2)}" fill="${ink}" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="600" text-anchor="middle">${hx}</text>`;
            });
        }

        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${totalH.toFixed(2)}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
    }

    function pushPalUndo() {
        const snapshot = toolState.palSlots.map((s) => ({ hex: s.hex, locked: s.locked }));
        toolState.palUndoStack.push(snapshot);
        if (toolState.palUndoStack.length > 25) toolState.palUndoStack.shift();
    }

    function recordPalRecent() {
        const colors = toolState.palSlots.map((s) => s.hex.toUpperCase());
        if (colors.length < 2) return;
        const sig = colors.join(',');
        const filtered = (toolState.palRecent || []).filter((e) => e.colors.join(',') !== sig);
        filtered.unshift({ colors, ts: Date.now() });
        toolState.palRecent = filtered.slice(0, 14);
        savePalList(PALGEN_RECENT_KEY, toolState.palRecent, 14);
    }

    function generateEditorialColors(count) {
        // Pick a rich moody/editorial harmony rhythm with strong light-to-dark structure
        const styleRoll = Math.random();
        const baseH = Math.floor(Math.random() * 360);
        const mkHex = (h, s, v) => {
            const rgb = hsvToRgb8((h + 360) % 360, Math.min(1, Math.max(0.05, s)), Math.min(0.98, Math.max(0.07, v)));
            return rgb8ToHex(rgb.r, rgb.g, rgb.b);
        };

        const out = [];
        if (styleRoll < 0.38) {
            // Deep anchor tones + vivid mid + glowing pop accent (like colors.to Bauhaus poster!)
            const deepCount = Math.max(1, Math.floor(count * 0.42));
            const accentH1 = (baseH + 135 + Math.floor(Math.random() * 55)) % 360;
            const accentH2 = (accentH1 + 45 + Math.floor(Math.random() * 75)) % 360;
            const accentH3 = (baseH + 285 + Math.floor(Math.random() * 40)) % 360;
            for (let i = 0; i < count; i++) {
                if (i < deepCount) {
                    const t = deepCount === 1 ? 0.5 : i / (deepCount - 1);
                    out.push(mkHex(baseH + (i % 2) * 14, 0.52 + t * 0.2, 0.12 + t * 0.18));
                } else if (i === count - 1) {
                    out.push(mkHex(accentH2, 0.88 + Math.random() * 0.1, 0.86 + Math.random() * 0.1));
                } else if (i === count - 2) {
                    out.push(mkHex(accentH1, 0.72 + Math.random() * 0.18, 0.78 + Math.random() * 0.16));
                } else {
                    const step = (i - deepCount) / Math.max(1, count - deepCount - 2);
                    out.push(mkHex(accentH3 + step * 52, 0.58 + step * 0.22, 0.44 + step * 0.22));
                }
            }
        } else if (styleRoll < 0.65) {
            // Analogous editorial spectrum with sweeping value curve
            const spread = 16 + Math.random() * 24;
            for (let i = 0; i < count; i++) {
                const t = count === 1 ? 0.5 : i / (count - 1);
                out.push(mkHex(baseH + t * spread * Math.min(count, 6), 0.38 + Math.sin(t * Math.PI) * 0.48, 0.16 + t * 0.78));
            }
        } else if (styleRoll < 0.85) {
            // Split-complementary Swiss poster
            const anchors = [baseH, (baseH + 150) % 360, (baseH + 210) % 360, (baseH + 35) % 360];
            for (let i = 0; i < count; i++) {
                const t = count === 1 ? 0.5 : i / (count - 1);
                const hue = anchors[i % anchors.length] + (Math.random() * 14 - 7);
                const sat = i % 3 === 0 ? 0.42 + Math.random() * 0.28 : 0.7 + Math.random() * 0.24;
                const val = 0.18 + Math.pow(t, 0.9) * 0.76;
                out.push(mkHex(hue, sat, val));
            }
        } else {
            // Soft pastel & warm earth minimal
            for (let i = 0; i < count; i++) {
                const t = count === 1 ? 0.5 : i / (count - 1);
                const hue = baseH + i * (180 / Math.max(2, count));
                out.push(mkHex(hue, 0.22 + (i % 2) * 0.24, 0.2 + t * 0.74));
            }
        }
        return out;
    }

    function generateNewPalette(skipUndo) {
        if (!skipUndo) pushPalUndo();
        const count = Math.max(2, Math.min(10, toolState.palSlots.length || 8));
        const fresh = generateEditorialColors(count);
        toolState.palSlots = toolState.palSlots.map((slot, i) => {
            if (slot.locked) return slot;
            return { hex: fresh[i], locked: false };
        });
        toolState.palPatternSeed = Math.floor(Math.random() * 999999999);
        recordPalRecent();
    }

    function downloadTextFile(filename, content, mime) {
        const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function renderPaletteGenerator(mount, state, handlers) {
        const isCurrentSaved = () => {
            const sig = toolState.palSlots.map((s) => s.hex.toUpperCase()).join(',');
            return (toolState.palSaved || []).some((e) => e.colors.join(',') === sig);
        };

        const downloadSvgFile = () => {
            const hexes = toolState.palSlots.map((s) => s.hex.toUpperCase());
            const svg = buildPaletteArtworkSvg(hexes, toolState.palPattern, toolState.palPatternSeed, { includeSwatches: true });
            downloadTextFile('lumi-palette.svg', svg, 'image/svg+xml;charset=utf-8');
            if (handlers.onCopy) handlers.onCopy(hexes.join('\n'), 'SVG downloaded & HEX copied');
        };

        const downloadPngFile = () => {
            const hexes = toolState.palSlots.map((s) => s.hex.toUpperCase());
            const svg = buildPaletteArtworkSvg(hexes, toolState.palPattern, toolState.palPatternSeed, { includeSwatches: true });
            const svgW = Math.max(8, hexes.length) * 180;
            const svgH = 720;
            const svgSized = svg.replace('width="100%" height="100%"', `width="${svgW}" height="${svgH}"`);
            const blob = new Blob([svgSized], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
                const c = document.createElement('canvas');
                c.width = svgW;
                c.height = svgH;
                const cctx = c.getContext('2d');
                cctx.drawImage(img, 0, 0, svgW, svgH);
                URL.revokeObjectURL(url);
                c.toBlob((pngBlob) => {
                    if (!pngBlob) return;
                    const pUrl = URL.createObjectURL(pngBlob);
                    const a = document.createElement('a');
                    a.href = pUrl;
                    a.download = 'lumi-palette.png';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(pUrl), 1000);
                }, 'image/png');
            };
            img.src = url;
        };

        const redraw = () => {
            const slots = toolState.palSlots;
            const hexes = slots.map((s) => s.hex.toUpperCase());
            const savedNow = isCurrentSaved();
            const allPinned = slots.every((s) => {
                const rgb12 = hex8ToRgb12(s.hex);
                return App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            });
            const artSvg = buildPaletteArtworkSvg(hexes, toolState.palPattern, toolState.palPatternSeed, { includeSwatches: false });

            mount.innerHTML = `
                <div class="pk-topbar pg-topbar">
                    <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                        <button id="pgBackAllTools" type="button" class="pk-crumb-link">
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M10 3.5L5.5 8 10 12.5"/>
                            </svg>
                            <span>All tools</span>
                        </button>
                        <span class="pk-crumb-sep" aria-hidden="true">/</span>
                        <span class="pk-crumb-current">Palette generator</span>
                    </nav>

                    <div class="pk-top-actions">
                        <button id="pgPinTopBtn" type="button" class="pk-top-btn ${allPinned ? 'is-active' : ''}" title="Pin all palette colors">
                            ${PK_ICON_PIN}
                            <span>${allPinned ? 'Pinned' : 'Pin'}</span>
                        </button>
                        <div class="pk-recent-menu-wrap">
                            <button id="pgRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                                ${PK_ICON_RECENT}
                                <span>Recent</span>
                                <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M4 6l4 4 4-4"/>
                                </svg>
                            </button>
                            <div id="pgRecentPopover" class="pk-recent-popover ex-recent-popover hidden" role="menu">
                                <div class="pk-recent-pop-head">
                                    <span>Recent palettes</span>
                                    <button id="pgClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                                </div>
                                <div id="pgRecentList" class="ex-recent-pop-list"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Action Toolbar -->
                <div class="pg-toolbar">
                    <div class="pg-toolbar-left">
                        <button id="pgGenerateBtn" type="button" class="pg-gen-btn" title="Generate new palette (Space)">
                            ${PK_ICON_SHUFFLE}
                            <span>Generate</span>
                            <kbd class="pg-kbd">Space</kbd>
                        </button>

                        <div class="pg-stepper" role="group" aria-label="Palette color count">
                            <button id="pgCountMinus" type="button" class="pg-step-btn" title="Remove color" ${slots.length <= 2 ? 'disabled' : ''}>−</button>
                            <span class="pg-step-val">${slots.length}</span>
                            <button id="pgCountPlus" type="button" class="pg-step-btn" title="Add color" ${slots.length >= 10 ? 'disabled' : ''}>+</button>
                        </div>

                        <button id="pgUndoBtn" type="button" class="pg-round-btn" title="Undo last change" aria-label="Undo" ${toolState.palUndoStack.length ? '' : 'disabled'}>
                            ${PG_ICON_UNDO}
                        </button>
                    </div>

                    <div class="pg-toolbar-right">
                        <button id="pgPreviewUiBtn" type="button" class="pg-pill-btn">Preview UI</button>
                        <button id="pgSaveBtn" type="button" class="pg-pill-btn ${savedNow ? 'is-saved' : ''}">
                            ${PG_ICON_HEART}
                            <span>${savedNow ? 'Saved' : 'Save'}</span>
                        </button>

                        <div class="pg-export-wrap">
                            <button id="pgExportBtn" type="button" class="pg-export-btn" aria-expanded="false" aria-haspopup="true">
                                ${PK_ICON_COPY}
                                <span>Export</span>
                                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M4 6l4 4 4-4"/>
                                </svg>
                            </button>
                            <div id="pgExportMenu" class="pg-export-menu hidden" role="menu">
                                <button type="button" class="pg-menu-item" data-exp="css">Copy CSS variables</button>
                                <button type="button" class="pg-menu-item" data-exp="tw">Copy Tailwind config</button>
                                <button type="button" class="pg-menu-item" data-exp="hex">Copy HEX list</button>
                                <button type="button" class="pg-menu-item" data-exp="json">Copy JSON</button>
                                <div class="pg-menu-sep"></div>
                                <button type="button" class="pg-menu-item" data-exp="svg">Download SVG</button>
                                <button type="button" class="pg-menu-item" data-exp="png">Download PNG</button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Monumental Hero Card (Artwork + Flush Swatch Bar) -->
                <div class="pg-hero-card">
                    <div class="pg-art-stage">
                        <div class="pg-art-svg">${artSvg}</div>
                        <button id="pgDownloadSvgFloat" type="button" class="pg-svg-float-btn" title="Download artwork as SVG">
                            ${PG_ICON_DOWNLOAD}
                            <span>SVG</span>
                        </button>
                    </div>

                    <div class="pg-swatches-bar" style="grid-template-columns: repeat(${slots.length}, minmax(0, 1fr));">
                        ${slots.map((slot, idx) => {
                            const ink = pgGetInk(slot.hex);
                            return `
                                <div class="pg-swatch-col ${slot.locked ? 'is-locked' : ''}" style="background:${slot.hex};color:${ink};">
                                    <div class="pg-col-top">
                                        <button type="button" class="pg-col-icon-btn ${slot.locked ? 'is-on' : ''}" data-pg-lock="${idx}" title="${slot.locked ? 'Unlock color' : 'Lock color'}" aria-label="${slot.locked ? 'Unlock' : 'Lock'} ${slot.hex}">
                                            ${slot.locked ? PG_ICON_LOCK_CLOSED : PG_ICON_LOCK_OPEN}
                                        </button>
                                        <button type="button" class="pg-col-icon-btn pg-col-edit" data-pg-edit="${idx}" title="Edit ${slot.hex}" aria-label="Edit color ${idx + 1}">
                                            ${PG_ICON_PENCIL}
                                        </button>
                                    </div>

                                    <button type="button" class="pg-col-hex" data-pg-copy="${idx}" title="Click to copy ${slot.hex}">
                                        ${slot.hex.toUpperCase()}
                                    </button>

                                    <div class="pg-col-bottom">
                                        <button type="button" class="pg-col-icon-btn" data-pg-inspect="${idx}" title="Inspect ${slot.hex} &amp; CMYK" aria-label="Inspect ${slot.hex}">
                                            ${EX_ICON_ARROW_R}
                                        </button>
                                        <button type="button" class="pg-col-icon-btn" data-pg-remove="${idx}" title="Remove color" aria-label="Remove ${slot.hex}" ${slots.length <= 2 ? 'disabled' : ''}>
                                            ${PG_ICON_CLOSE}
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- Footer Controls: Pattern Switcher + Shuffle Seed + Saved Palettes -->
                <div class="pg-footer-row">
                    <div class="pg-footer-left">
                        <div class="pg-pattern-seg" role="group" aria-label="Artwork style">
                            <button type="button" class="pg-pat-btn ${toolState.palPattern === 'blocks' ? 'active' : ''}" data-pg-pat="blocks">Blocks</button>
                            <button type="button" class="pg-pat-btn ${toolState.palPattern === 'ribbons' ? 'active' : ''}" data-pg-pat="ribbons">Ribbons</button>
                            <button type="button" class="pg-pat-btn ${toolState.palPattern === 'strips' ? 'active' : ''}" data-pg-pat="strips">Strips</button>
                        </div>

                        <button id="pgShuffleArtBtn" type="button" class="pg-round-btn" title="Shuffle artwork composition" aria-label="Shuffle artwork composition">
                            ${PK_ICON_SHUFFLE}
                        </button>
                    </div>

                    <button id="pgSavedLinkBtn" type="button" class="pg-saved-link">
                        <span>Saved palettes</span>
                        ${EX_ICON_ARROW_R}
                    </button>
                </div>

                <!-- Recent versions strip -->
                ${(toolState.palRecent && toolState.palRecent.length) ? `
                <div class="pg-recent-versions" aria-label="Recent versions">
                    <span class="pg-rv-label">Recent versions</span>
                    <div class="pg-rv-strip">
                        ${toolState.palRecent.slice(0, 10).map((entry, rIdx) => {
                            const isCur = entry.colors.join(',') === hexes.join(',');
                            return `
                                <button type="button" class="pg-rv-chip ${isCur ? 'is-current' : ''}" data-pg-rv="${rIdx}" title="Restore palette (${entry.colors.join(', ')})" aria-label="Restore recent palette ${rIdx + 1}">
                                    ${entry.colors.map((hx) => `<span style="background:${hx};"></span>`).join('')}
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>` : ''}

                <!-- Preview UI Modal -->
                <div id="pgPreviewModal" class="pg-modal hidden" role="dialog" aria-modal="true" aria-label="UI Preview">
                    <div class="pg-modal-card">
                        <div class="pg-modal-head">
                            <h3>UI Preview</h3>
                            <button type="button" class="pg-modal-close" data-pg-close-modal="pgPreviewModal">✕</button>
                        </div>
                        <div id="pgPreviewBody" class="pg-preview-body"></div>
                    </div>
                </div>

                <!-- Saved Palettes Modal -->
                <div id="pgSavedModal" class="pg-modal hidden" role="dialog" aria-modal="true" aria-label="Saved palettes">
                    <div class="pg-modal-card">
                        <div class="pg-modal-head">
                            <h3>Saved palettes (${(toolState.palSaved || []).length})</h3>
                            <button type="button" class="pg-modal-close" data-pg-close-modal="pgSavedModal">✕</button>
                        </div>
                        <div id="pgSavedBody" class="pg-saved-body"></div>
                    </div>
                </div>
            `;

            // Populate Recent popover
            const recentList = document.getElementById('pgRecentList');
            const recents = toolState.palRecent || [];
            if (!recents.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent palettes yet.</div>`;
            } else {
                recents.forEach((entry) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'ex-recent-item';
                    btn.innerHTML = `<span class="ex-recent-dots">${entry.colors.map((hx) => `<span class="ex-recent-dot" style="background:${hx};"></span>`).join('')}</span>`;
                    btn.addEventListener('click', () => {
                        pushPalUndo();
                        toolState.palSlots = entry.colors.map((hx) => ({ hex: hx, locked: false }));
                        redraw();
                    });
                    recentList.appendChild(btn);
                });
            }

            // Events: Topbar
            document.getElementById('pgBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
            document.getElementById('pgPinTopBtn').addEventListener('click', () => {
                slots.forEach((s) => {
                    const cData = makeBridgeFromHex(s.hex, null, state);
                    const isP = App.State.isPinned(cData.r12, cData.g12, cData.b12);
                    if (allPinned && isP) handlers.onTogglePin(cData);
                    else if (!allPinned && !isP) handlers.onTogglePin(cData);
                });
                redraw();
            });

            const recentBtn = document.getElementById('pgRecentBtn');
            const recentPop = document.getElementById('pgRecentPopover');
            recentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const open = recentPop.classList.contains('hidden');
                recentPop.classList.toggle('hidden', !open);
                recentBtn.setAttribute('aria-expanded', String(open));
                document.getElementById('pgExportMenu').classList.add('hidden');
            });
            document.getElementById('pgClearRecentBtn').addEventListener('click', (e) => {
                e.stopPropagation();
                toolState.palRecent = [];
                savePalList(PALGEN_RECENT_KEY, [], 14);
                redraw();
            });

            // Events: Toolbar
            document.getElementById('pgGenerateBtn').addEventListener('click', () => {
                generateNewPalette(false);
                redraw();
            });
            document.getElementById('pgCountMinus').addEventListener('click', () => {
                if (toolState.palSlots.length <= 2) return;
                pushPalUndo();
                toolState.palSlots = toolState.palSlots.slice(0, -1);
                redraw();
            });
            document.getElementById('pgCountPlus').addEventListener('click', () => {
                if (toolState.palSlots.length >= 10) return;
                pushPalUndo();
                const last = toolState.palSlots[toolState.palSlots.length - 1];
                const rgb = hexToRgb8(last.hex) || { r: 229, g: 165, b: 9 };
                const hsv = rgb8ToHsv(rgb.r, rgb.g, rgb.b);
                const nextRgb = hsvToRgb8((hsv.h + 36) % 360, Math.min(0.92, Math.max(0.35, hsv.s)), Math.min(0.92, Math.max(0.28, hsv.v)));
                toolState.palSlots.push({ hex: rgb8ToHex(nextRgb.r, nextRgb.g, nextRgb.b), locked: false });
                redraw();
            });
            document.getElementById('pgUndoBtn').addEventListener('click', () => {
                if (!toolState.palUndoStack.length) return;
                toolState.palSlots = toolState.palUndoStack.pop();
                redraw();
            });

            document.getElementById('pgSaveBtn').addEventListener('click', () => {
                const sig = hexes.join(',');
                const existingIdx = (toolState.palSaved || []).findIndex((e) => e.colors.join(',') === sig);
                if (existingIdx >= 0) {
                    toolState.palSaved.splice(existingIdx, 1);
                } else {
                    toolState.palSaved.unshift({ colors: hexes.slice(), ts: Date.now() });
                }
                savePalList(PALGEN_SAVED_KEY, toolState.palSaved, 40);
                redraw();
            });

            const exportBtn = document.getElementById('pgExportBtn');
            const exportMenu = document.getElementById('pgExportMenu');
            exportBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const open = exportMenu.classList.contains('hidden');
                exportMenu.classList.toggle('hidden', !open);
                exportBtn.setAttribute('aria-expanded', String(open));
                recentPop.classList.add('hidden');
            });
            exportMenu.querySelectorAll('[data-exp]').forEach((item) => {
                item.addEventListener('click', () => {
                    const type = item.dataset.exp;
                    if (type === 'css') {
                        const css = `:root {\n${hexes.map((h, i) => `  --palette-${i + 1}: ${h};`).join('\n')}\n}`;
                        handlers.onCopy(css, 'CSS variables');
                    } else if (type === 'tw') {
                        const tw = `colors: {\n  palette: {\n${hexes.map((h, i) => `    ${i + 1}: '${h}',`).join('\n')}\n  }\n}`;
                        handlers.onCopy(tw, 'Tailwind config');
                    } else if (type === 'hex') {
                        handlers.onCopy(hexes.join('\n'), 'HEX list');
                    } else if (type === 'json') {
                        handlers.onCopy(JSON.stringify(hexes, null, 2), 'JSON palette');
                    } else if (type === 'svg') {
                        downloadSvgFile();
                    } else if (type === 'png') {
                        downloadPngFile();
                    }
                    exportMenu.classList.add('hidden');
                    exportBtn.setAttribute('aria-expanded', 'false');
                });
            });

            document.getElementById('pgDownloadSvgFloat').addEventListener('click', downloadSvgFile);

            // Close popovers on outside click
            mount.addEventListener('click', (e) => {
                if (!exportMenu.contains(e.target) && !exportBtn.contains(e.target)) {
                    exportMenu.classList.add('hidden');
                    exportBtn.setAttribute('aria-expanded', 'false');
                }
                if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                }
            });

            // Events: Swatch columns
            mount.querySelectorAll('[data-pg-lock]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.dataset.pgLock);
                    toolState.palSlots[idx].locked = !toolState.palSlots[idx].locked;
                    redraw();
                });
            });
            mount.querySelectorAll('[data-pg-edit]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const idx = Number(btn.dataset.pgEdit);
                    openStudioColorPopover(
                        btn,
                        toolState.palSlots[idx].hex,
                        (val) => {
                            toolState.palSlots[idx].hex = val;
                            const colEl = btn.closest('.pg-swatch-col');
                            if (colEl) {
                                colEl.style.background = val;
                                colEl.style.color = pgGetInk(val);
                                const hBtn = colEl.querySelector('.pg-col-hex');
                                if (hBtn) hBtn.textContent = val;
                            }
                            const artHost = mount.querySelector('.pg-art-svg');
                            if (artHost) {
                                artHost.innerHTML = buildPaletteArtworkSvg(
                                    toolState.palSlots.map((s) => s.hex.toUpperCase()),
                                    toolState.palPattern,
                                    toolState.palPatternSeed,
                                    { includeSwatches: false }
                                );
                            }
                        },
                        () => recordPalRecent()
                    );
                });
            });
            mount.querySelectorAll('[data-pg-copy]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const hx = toolState.palSlots[Number(btn.dataset.pgCopy)].hex.toUpperCase();
                    handlers.onCopy(hx, 'HEX');
                });
            });
            mount.querySelectorAll('[data-pg-inspect]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const hx = toolState.palSlots[Number(btn.dataset.pgInspect)].hex;
                    handlers.onOpenInspector(makeBridgeFromHex(hx, null, state));
                });
            });
            mount.querySelectorAll('[data-pg-remove]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (toolState.palSlots.length <= 2) return;
                    pushPalUndo();
                    toolState.palSlots.splice(Number(btn.dataset.pgRemove), 1);
                    redraw();
                });
            });

            // Events: Footer
            mount.querySelectorAll('[data-pg-pat]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    toolState.palPattern = btn.dataset.pgPat;
                    redraw();
                });
            });
            mount.querySelectorAll('[data-pg-rv]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const entry = toolState.palRecent[Number(btn.dataset.pgRv)];
                    if (!entry) return;
                    pushPalUndo();
                    toolState.palSlots = entry.colors.map((hx) => ({ hex: hx, locked: false }));
                    redraw();
                });
            });
            document.getElementById('pgShuffleArtBtn').addEventListener('click', () => {
                toolState.palPatternSeed = Math.floor(Math.random() * 999999999);
                redraw();
            });

            // Preview UI modal
            document.getElementById('pgPreviewUiBtn').addEventListener('click', () => {
                const modal = document.getElementById('pgPreviewModal');
                const body = document.getElementById('pgPreviewBody');
                const bg = hexes[0] || '#14133A';
                const surface = hexes[1] || bg;
                const border = hexes[3] || hexes[2] || '#3F3F46';
                const accent = hexes[Math.min(hexes.length - 1, hexes.length - 2)] || '#F3409F';
                const accent2 = hexes[hexes.length - 1] || '#E5A509';
                const bgInk = pgGetInk(bg);
                const accInk = pgGetInk(accent);
                const acc2Ink = pgGetInk(accent2);
                const bars = hexes.slice(0, 8).map((hx, i) => {
                    const h = 34 + ((i * 23 + 17) % 62);
                    return `<div class="pg-prev-bar" style="height:${h}%;background:${hx};" title="${hx}"></div>`;
                }).join('');
                body.innerHTML = `
                    <div class="pg-prev-mock" style="background:${bg};color:${bgInk};border-color:${border};">
                        <div class="pg-prev-nav" style="border-bottom-color:${border};">
                            <div class="pg-prev-brand">
                                <span class="pg-prev-logo" style="background:${accent};"></span>
                                <strong>Lumi Studio</strong>
                            </div>
                            <div class="pg-prev-links">
                                <span>Overview</span><span>Analytics</span><span>Tokens</span>
                            </div>
                            <span class="pg-prev-cta" style="background:${accent};color:${accInk};">Get started</span>
                        </div>
                        <div class="pg-prev-grid">
                            <div class="pg-prev-card" style="background:${surface};border-color:${border};">
                                <span class="pg-prev-badge" style="background:${accent2};color:${acc2Ink};">Live Palette</span>
                                <h4>Design tokens in real context</h4>
                                <p style="opacity:0.78;">Testing typography contrast, card surfaces, and accent highlights across your ${hexes.length} generated swatches.</p>
                                <div class="pg-prev-btns">
                                    <span class="pg-prev-btn-solid" style="background:${accent};color:${accInk};">Primary action</span>
                                    <span class="pg-prev-btn-out" style="border-color:${border};color:${bgInk};">Secondary</span>
                                </div>
                            </div>
                            <div class="pg-prev-card" style="background:${surface};border-color:${border};">
                                <div class="pg-prev-chart-head"><strong>Color Distribution</strong><span style="opacity:0.7;">${hexes.length} swatches</span></div>
                                <div class="pg-prev-bars">${bars}</div>
                            </div>
                        </div>
                    </div>
                `;
                modal.classList.remove('hidden');
            });

            // Saved palettes modal
            document.getElementById('pgSavedLinkBtn').addEventListener('click', () => {
                const modal = document.getElementById('pgSavedModal');
                const body = document.getElementById('pgSavedBody');
                const list = toolState.palSaved || [];
                if (!list.length) {
                    body.innerHTML = `<p class="pg-saved-empty">No saved palettes yet. Click <strong>Save</strong> in the toolbar to keep your favorites.</p>`;
                } else {
                    body.innerHTML = list.map((entry, idx) => `
                        <div class="pg-saved-row">
                            <div class="pg-saved-strip">
                                ${entry.colors.map((hx) => `<span style="background:${hx};" title="${hx}"></span>`).join('')}
                            </div>
                            <div class="pg-saved-actions">
                                <button type="button" class="pg-saved-act" data-load-saved="${idx}">Load</button>
                                <button type="button" class="pg-saved-act" data-copy-saved="${idx}">Copy</button>
                                <button type="button" class="pg-saved-act is-del" data-del-saved="${idx}">Delete</button>
                            </div>
                        </div>
                    `).join('');
                    body.querySelectorAll('[data-load-saved]').forEach((b) => {
                        b.addEventListener('click', () => {
                            const entry = toolState.palSaved[Number(b.dataset.loadSaved)];
                            if (!entry) return;
                            pushPalUndo();
                            toolState.palSlots = entry.colors.map((hx) => ({ hex: hx, locked: false }));
                            modal.classList.add('hidden');
                            redraw();
                        });
                    });
                    body.querySelectorAll('[data-copy-saved]').forEach((b) => {
                        b.addEventListener('click', () => {
                            const entry = toolState.palSaved[Number(b.dataset.copySaved)];
                            if (entry) handlers.onCopy(entry.colors.join('\n'), 'HEX list');
                        });
                    });
                    body.querySelectorAll('[data-del-saved]').forEach((b) => {
                        b.addEventListener('click', () => {
                            toolState.palSaved.splice(Number(b.dataset.delSaved), 1);
                            savePalList(PALGEN_SAVED_KEY, toolState.palSaved, 40);
                            document.getElementById('pgSavedLinkBtn').click();
                            redraw();
                        });
                    });
                }
                modal.classList.remove('hidden');
            });

            mount.querySelectorAll('[data-pg-close-modal]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    document.getElementById(btn.dataset.pgCloseModal).classList.add('hidden');
                });
            });
            mount.querySelectorAll('.pg-modal').forEach((m) => {
                m.addEventListener('click', (e) => {
                    if (e.target === m) m.classList.add('hidden');
                });
            });
        };

        redraw();
    }

    // =========================================================================
    // REUSABLE DARK-STUDIO COLOR PICKER POPOVER (GPU-SMOOTH, NO NATIVE POPUP)
    // =========================================================================
    const SCP_QUICK_SWATCHES = ['#FF5A5F', '#FF8522', '#FACC15', '#10B981', '#06B6D4', '#192BDB', '#8B5CF6', '#F43F5E'];
    let activeScpEl = null;
    let activeScpCleanup = null;

    function closeStudioColorPopover() {
        if (typeof activeScpCleanup === 'function') {
            activeScpCleanup();
            activeScpCleanup = null;
        }
        if (activeScpEl) {
            activeScpEl.remove();
            activeScpEl = null;
        }
    }

    function openStudioColorPopover(anchorEl, initialHex, onChange, onCommit) {
        if (activeScpEl && activeScpEl._anchor === anchorEl) {
            closeStudioColorPopover();
            return;
        }
        closeStudioColorPopover();

        const startRgb = hexToRgb8(initialHex) || { r: 255, g: 133, b: 34 };
        let hsv = rgb8ToHsv(startRgb.r, startRgb.g, startRgb.b);
        let fmt = 'rgb'; // 'hex' | 'rgb' | 'hsl'
        let curHex = rgb8ToHex(startRgb.r, startRgb.g, startRgb.b);

        const pop = document.createElement('div');
        pop.className = 'scp-popover';
        pop._anchor = anchorEl;
        const SCP_SWATCHES = ['#2563EB', '#EF4444', '#22C55E', '#F59E0B', '#A855F7', '#EC4899', '#14B8A6', '#FFFFFF'];

        pop.innerHTML = `
            <div class="scp-head">
                <span class="scp-title">Pick color</span>
                <span class="scp-hex-badge" data-scp-badge>${curHex}</span>
                <button type="button" class="scp-close" data-scp-close aria-label="Close">×</button>
            </div>
            <div class="scp-sv" data-scp-sv>
                <i class="scp-sv-thumb" data-scp-thumb></i>
            </div>
            <div class="scp-hue-row">
                <span class="scp-preview-dot" data-scp-dot></span>
                <input type="range" min="0" max="360" step="1" class="scp-hue-range" data-scp-hue aria-label="Hue">
                <button type="button" class="scp-icon-btn" data-scp-rand title="Random color" aria-label="Random color">${PK_ICON_SHUFFLE}</button>
            </div>
            <div class="scp-fmt-row">
                <div class="scp-fmt-tabs" role="tablist">
                    <button type="button" class="scp-fmt-tab" data-scp-fmt="hex">HEX</button>
                    <button type="button" class="scp-fmt-tab active" data-scp-fmt="rgb">RGB</button>
                    <button type="button" class="scp-fmt-tab" data-scp-fmt="hsl">HSL</button>
                </div>
            </div>
            <div class="scp-inputs" data-scp-inputs></div>
            <div class="scp-swatches">
                ${SCP_SWATCHES.map((hx) => `<button type="button" class="scp-swatch-dot" style="background:${hx};" data-scp-sw="${hx}" title="${hx}" aria-label="${hx}"></button>`).join('')}
            </div>
        `;
        document.body.appendChild(pop);
        activeScpEl = pop;

        // Position near anchorEl clamped inside viewport
        const rect = anchorEl.getBoundingClientRect();
        const popW = 280;
        const popH = 360;
        let left = rect.left;
        let top = rect.bottom + 8;
        if (left + popW > global.innerWidth - 12) left = Math.max(12, global.innerWidth - popW - 12);
        if (top + popH > global.innerHeight - 12) top = Math.max(12, rect.top - popH - 8);
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;

        const svEl = pop.querySelector('[data-scp-sv]');
        const thumbEl = pop.querySelector('[data-scp-thumb]');
        const hueEl = pop.querySelector('[data-scp-hue]');
        const dotEl = pop.querySelector('[data-scp-dot]');
        const badgeEl = pop.querySelector('[data-scp-badge]');
        const inputsEl = pop.querySelector('[data-scp-inputs]');

        const syncPopUI = (emitChange, skipInputs) => {
            const rgb = hsvToRgb8(hsv.h, hsv.s, hsv.v);
            curHex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            svEl.style.background = `linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #FFF, hsl(${hsv.h}, 100%, 50%))`;
            thumbEl.style.left = `${(hsv.s * 100).toFixed(1)}%`;
            thumbEl.style.top = `${((1 - hsv.v) * 100).toFixed(1)}%`;
            hueEl.value = String(Math.round(hsv.h));
            dotEl.style.background = curHex;
            badgeEl.textContent = curHex;
            if (!skipInputs) renderFmtInputs();
            if (emitChange && typeof onChange === 'function') onChange(curHex);
        };

        const renderFmtInputs = () => {
            const rgb = hsvToRgb8(hsv.h, hsv.s, hsv.v);
            const r12 = hex8ToRgb12(curHex);
            const hsl = rgb12ToHsl(r12.r12, r12.g12, r12.b12);
            if (fmt === 'hex') {
                inputsEl.className = 'scp-inputs is-single';
                inputsEl.innerHTML = `<label class="scp-field"><input type="text" maxlength="7" value="${curHex}" data-scp-hex><span>HEX</span></label>`;
                const hxIn = inputsEl.querySelector('[data-scp-hex]');
                hxIn.addEventListener('input', () => {
                    const p = hexToRgb8(hxIn.value);
                    if (p) {
                        hsv = rgb8ToHsv(p.r, p.g, p.b);
                        syncPopUI(true, true);
                    }
                });
                hxIn.addEventListener('change', () => { if (typeof onCommit === 'function') onCommit(curHex); });
            } else if (fmt === 'rgb') {
                inputsEl.className = 'scp-inputs is-triple';
                inputsEl.innerHTML = `
                    <label class="scp-field"><input type="number" min="0" max="255" value="${rgb.r}" data-scp-r><span>R</span></label>
                    <label class="scp-field"><input type="number" min="0" max="255" value="${rgb.g}" data-scp-g><span>G</span></label>
                    <label class="scp-field"><input type="number" min="0" max="255" value="${rgb.b}" data-scp-b><span>B</span></label>
                `;
                const rIn = inputsEl.querySelector('[data-scp-r]');
                const gIn = inputsEl.querySelector('[data-scp-g]');
                const bIn = inputsEl.querySelector('[data-scp-b]');
                const upd = () => {
                    const cl = (n) => Math.min(255, Math.max(0, Number(n) || 0));
                    hsv = rgb8ToHsv(cl(rIn.value), cl(gIn.value), cl(bIn.value));
                    syncPopUI(true, true);
                };
                [rIn, gIn, bIn].forEach((el) => {
                    el.addEventListener('input', upd);
                    el.addEventListener('change', () => { if (typeof onCommit === 'function') onCommit(curHex); });
                });
            } else {
                inputsEl.className = 'scp-inputs is-triple';
                inputsEl.innerHTML = `
                    <label class="scp-field"><input type="number" min="0" max="360" value="${Math.round(hsl.h)}" data-scp-hh><span>H</span></label>
                    <label class="scp-field"><input type="number" min="0" max="100" value="${Math.round(hsl.s * 100)}" data-scp-hs><span>S%</span></label>
                    <label class="scp-field"><input type="number" min="0" max="100" value="${Math.round(hsl.l * 100)}" data-scp-hl><span>L%</span></label>
                `;
                const hIn = inputsEl.querySelector('[data-scp-hh]');
                const sIn = inputsEl.querySelector('[data-scp-hs]');
                const lIn = inputsEl.querySelector('[data-scp-hl]');
                const upd = () => {
                    const c12 = hslToRgb12(Number(hIn.value) || 0, (Number(sIn.value) || 0) / 100, (Number(lIn.value) || 0) / 100);
                    hsv = rgb8ToHsv(Math.round((c12.r12 / 4095) * 255), Math.round((c12.g12 / 4095) * 255), Math.round((c12.b12 / 4095) * 255));
                    syncPopUI(true, true);
                };
                [hIn, sIn, lIn].forEach((el) => {
                    el.addEventListener('input', upd);
                    el.addEventListener('change', () => { if (typeof onCommit === 'function') onCommit(curHex); });
                });
            }
        };

        let svDrag = false;
        const setSv = (ev) => {
            const sr = svEl.getBoundingClientRect();
            hsv.s = Math.min(1, Math.max(0, (ev.clientX - sr.left) / Math.max(1, sr.width)));
            hsv.v = 1 - Math.min(1, Math.max(0, (ev.clientY - sr.top) / Math.max(1, sr.height)));
            syncPopUI(true, false);
        };
        svEl.addEventListener('pointerdown', (e) => { svDrag = true; svEl.setPointerCapture(e.pointerId); setSv(e); });
        svEl.addEventListener('pointermove', (e) => { if (svDrag) setSv(e); });
        const stopSv = () => {
            if (!svDrag) return;
            svDrag = false;
            if (typeof onCommit === 'function') onCommit(curHex);
        };
        svEl.addEventListener('pointerup', stopSv);
        svEl.addEventListener('pointercancel', stopSv);

        hueEl.addEventListener('input', () => { hsv.h = Number(hueEl.value); syncPopUI(true, false); });
        hueEl.addEventListener('change', () => { if (typeof onCommit === 'function') onCommit(curHex); });

        pop.querySelector('[data-scp-rand]').addEventListener('click', () => {
            hsv = { h: Math.floor(Math.random() * 360), s: 0.45 + Math.random() * 0.5, v: 0.5 + Math.random() * 0.45 };
            syncPopUI(true, false);
            if (typeof onCommit === 'function') onCommit(curHex);
        });
        pop.querySelectorAll('[data-scp-fmt]').forEach((b) => {
            b.addEventListener('click', () => {
                fmt = b.dataset.scpFmt;
                pop.querySelectorAll('[data-scp-fmt]').forEach((t) => t.classList.toggle('active', t === b));
                renderFmtInputs();
            });
        });
        pop.querySelectorAll('[data-scp-sw]').forEach((b) => {
            b.addEventListener('click', () => {
                const p = hexToRgb8(b.dataset.scpSw);
                if (!p) return;
                hsv = rgb8ToHsv(p.r, p.g, p.b);
                syncPopUI(true, false);
                if (typeof onCommit === 'function') onCommit(curHex);
            });
        });
        pop.querySelector('[data-scp-close]').addEventListener('click', closeStudioColorPopover);

        const onOutside = (e) => {
            if (!pop.contains(e.target) && !anchorEl.contains(e.target)) closeStudioColorPopover();
        };
        const onKey = (e) => {
            if (e.key === 'Escape') closeStudioColorPopover();
        };
        setTimeout(() => {
            document.addEventListener('pointerdown', onOutside);
            document.addEventListener('keydown', onKey);
        }, 0);
        activeScpCleanup = () => {
            document.removeEventListener('pointerdown', onOutside);
            document.removeEventListener('keydown', onKey);
        };

        syncPopUI(false, false);
    }

    // =========================================================================
    // 9. COLOR MIXER (OKLCH / sRGB / HSL + FLUID WAVE + BLEND RAMP)
    // =========================================================================
    const MX_SPACE_META = {
        oklch: { label: 'OKLCH', desc: 'Perceptually uniform blending that keeps vibrancy balanced across hues.' },
        srgb:  { label: 'sRGB',  desc: 'Linear channel interpolation matching standard CSS color mixing.' },
        hsl:   { label: 'HSL',   desc: 'Rotates hue smoothly between both endpoints around the color wheel.' }
    };

    const MX_PRESETS = [
        { a: '#192BDB', b: '#FF8522' },
        { a: '#EC4899', b: '#6366F1' },
        { a: '#10B981', b: '#0EA5E9' },
        { a: '#F59E0B', b: '#EF4444' },
        { a: '#8B5CF6', b: '#06B6D4' },
        { a: '#111827', b: '#F59E0B' }
    ];

    function mixTwoColors(hexA, hexB, t, space) {
        const a = hexToRgb8(hexA) || { r: 25, g: 43, b: 219 };
        const b = hexToRgb8(hexB) || { r: 255, g: 133, b: 34 };
        const k = Math.min(1, Math.max(0, Number(t) || 0));
        let r = a.r, g = a.g, bl = a.b;

        if (space === 'oklch') {
            const oa = srgbToOklch(a.r / 255, a.g / 255, a.b / 255);
            const ob = srgbToOklch(b.r / 255, b.g / 255, b.b / 255);
            const ra = (oa.H * Math.PI) / 180;
            const rb = (ob.H * Math.PI) / 180;
            const L = oa.L + (ob.L - oa.L) * k;
            const aC = oa.C * Math.cos(ra) + (ob.C * Math.cos(rb) - oa.C * Math.cos(ra)) * k;
            const bC = oa.C * Math.sin(ra) + (ob.C * Math.sin(rb) - oa.C * Math.sin(ra)) * k;
            const C = Math.hypot(aC, bC);
            let H = (Math.atan2(bC, aC) * 180) / Math.PI;
            if (H < 0) H += 360;
            const out = oklchToSrgb(L, C, H);
            r = Math.min(255, Math.max(0, Math.round(out.r * 255)));
            g = Math.min(255, Math.max(0, Math.round(out.g * 255)));
            bl = Math.min(255, Math.max(0, Math.round(out.b * 255)));
        } else if (space === 'hsl') {
            const a12 = hex8ToRgb12(rgb8ToHex(a.r, a.g, a.b));
            const b12 = hex8ToRgb12(rgb8ToHex(b.r, b.g, b.b));
            const ha = rgb12ToHsl(a12.r12, a12.g12, a12.b12);
            const hb = rgb12ToHsl(b12.r12, b12.g12, b12.b12);
            let dh = hb.h - ha.h;
            if (dh > 180) dh -= 360;
            if (dh < -180) dh += 360;
            const c12 = hslToRgb12(ha.h + dh * k, ha.s + (hb.s - ha.s) * k, ha.l + (hb.l - ha.l) * k);
            r = Math.round((c12.r12 / 4095) * 255);
            g = Math.round((c12.g12 / 4095) * 255);
            bl = Math.round((c12.b12 / 4095) * 255);
        } else {
            r = Math.round(a.r + (b.r - a.r) * k);
            g = Math.round(a.g + (b.g - a.g) * k);
            bl = Math.round(a.b + (b.b - a.b) * k);
        }
        return { r, g, b: bl, hex: rgb8ToHex(r, g, bl) };
    }

    function buildMixerFluidSvg(hexA, hexB, mixHex, space, seed) {
        const layers = 9;
        const defs = [`
            <linearGradient id="mxBaseGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" data-mx-bs="0" stop-color="${mixTwoColors(hexA, mixHex, 0.45, space).hex}"/>
                <stop offset="35%" data-mx-bs="1" stop-color="${mixHex}"/>
                <stop offset="65%" data-mx-bs="2" stop-color="${mixHex}"/>
                <stop offset="100%" data-mx-bs="3" stop-color="${mixTwoColors(mixHex, hexB, 0.55, space).hex}"/>
            </linearGradient>`];
        const paths = [];
        for (let i = 0; i < layers; i++) {
            const frac = (i + 1) / layers;
            const phase = (seed || 1) * 0.7 + i * 0.85;
            const xBase = 58 + i * 44;
            const lc1 = mixTwoColors(mixHex, hexA, Math.min(1, frac * 0.92), space).hex;
            const lc2 = mixTwoColors(mixHex, hexA, Math.min(1, Math.max(0.08, frac * 1.15 - (i % 2) * 0.24)), space).hex;
            const rc1 = mixTwoColors(mixHex, hexB, Math.min(1, frac * 0.92), space).hex;
            const rc2 = mixTwoColors(mixHex, hexB, Math.min(1, Math.max(0.08, frac * 1.15 - (i % 2) * 0.26)), space).hex;
            defs.push(`<linearGradient id="mxLG${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" data-mx-ls="${i}-0" stop-color="${lc1}"/><stop offset="50%" data-mx-ls="${i}-1" stop-color="${lc2}"/><stop offset="100%" data-mx-ls="${i}-2" stop-color="${lc1}"/></linearGradient>`);
            defs.push(`<linearGradient id="mxRG${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" data-mx-rs="${i}-0" stop-color="${rc1}"/><stop offset="50%" data-mx-rs="${i}-1" stop-color="${rc2}"/><stop offset="100%" data-mx-rs="${i}-2" stop-color="${rc1}"/></linearGradient>`);
            const c1 = Math.round(Math.sin(phase) * 58);
            const c2 = Math.round(Math.cos(phase + 0.6) * 54);
            paths.push(`<path d="M0 0 H${xBase} C${xBase + c1} 120, ${xBase - c2} 260, ${xBase + Math.round(c1 * 0.5)} 400 H0 Z" fill="url(#mxLG${i})" opacity="${(0.28 + frac * 0.5).toFixed(2)}"/>`);
            const rx = 1200 - xBase;
            paths.push(`<path d="M1200 0 H${rx} C${rx - c2} 130, ${rx + c1} 260, ${rx - Math.round(c2 * 0.5)} 400 H1200 Z" fill="url(#mxRG${i})" opacity="${(0.28 + frac * 0.5).toFixed(2)}"/>`);
        }
        return `<svg viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true"><defs>${defs.join('')}</defs><rect width="1200" height="400" fill="url(#mxBaseGrad)"/>${paths.join('')}</svg>`;
    }

    function renderColorMixer(mount, state, handlers) {
        const recordRecent = () => {
            const mixHex = mixTwoColors(toolState.mixerA, toolState.mixerB, toolState.mixerRatio / 100, toolState.mixerSpace).hex;
            const entry = {
                a: toolState.mixerA.toUpperCase(),
                b: toolState.mixerB.toUpperCase(),
                ratio: toolState.mixerRatio,
                space: toolState.mixerSpace,
                colors: [toolState.mixerA.toUpperCase(), mixHex, toolState.mixerB.toUpperCase()]
            };
            const list = (toolState.mixerRecent || []).filter((e) => !(e.a === entry.a && e.b === entry.b && e.space === entry.space));
            list.unshift(entry);
            toolState.mixerRecent = list.slice(0, 12);
            savePalList(MIXER_RECENT_KEY, toolState.mixerRecent, 12);
        };

        const renderShell = () => {
            mount.innerHTML = `
                <div class="pk-topbar mx-topbar">
                    <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                        <button id="mxBackAllTools" type="button" class="pk-crumb-link">
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M10 3.5L5.5 8 10 12.5"/>
                            </svg>
                            <span>All tools</span>
                        </button>
                        <span class="pk-crumb-sep" aria-hidden="true">/</span>
                        <span class="pk-crumb-current">Color mixer</span>
                    </nav>

                    <div class="pk-top-actions">
                        <button id="mxPinTopBtn" type="button" class="pk-top-btn" title="Pin mixed color">
                            ${PK_ICON_PIN}
                            <span id="mxPinTopLabel">Pin</span>
                        </button>
                        <div class="pk-recent-menu-wrap">
                            <button id="mxRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                                ${PK_ICON_RECENT}
                                <span>Recent</span>
                                <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M4 6l4 4 4-4"/>
                                </svg>
                            </button>
                            <div id="mxRecentPopover" class="pk-recent-popover hidden" role="menu">
                                <div class="pk-recent-pop-head">
                                    <span>Recent mixes</span>
                                    <button id="mxClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                                </div>
                                <div id="mxRecentList" class="pk-recent-pop-list"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Hero Fluid Wave Banner -->
                <div class="mx-hero-banner">
                    <div id="mxWaveLayer" class="mx-wave-layer"></div>
                    <div id="mxHeroContent" class="mx-hero-content">
                        <span id="mxSpaceBadge" class="mx-space-label">sRGB</span>
                        <strong id="mxHeroHex" class="mx-hero-hex">#7A518D</strong>
                        <button id="mxCopyHeroBtn" type="button" class="mx-hero-copy-btn">
                            ${PK_ICON_COPY}
                            <span>Copy HEX</span>
                        </button>
                    </div>
                </div>

                <!-- Ratio Slider Bar -->
                <div class="mx-slider-bar">
                    <div class="mx-color-pill">
                        <button id="mxPickA" type="button" class="mx-pill-swatch-wrap" aria-label="Pick color A">
                            <span id="mxDotA" class="mx-pill-dot"></span>
                        </button>
                        <input id="mxInputA" type="text" maxlength="7" class="mx-pill-hex-input" spellcheck="false" autocomplete="off" aria-label="Color A HEX">
                    </div>

                    <span id="mxPctA" class="mx-pct">58%</span>

                    <div class="mx-range-wrap">
                        <input id="mxRatioRange" type="range" min="0" max="100" step="1" value="${toolState.mixerRatio}" class="mx-range" aria-label="Mix ratio">
                    </div>

                    <span id="mxPctB" class="mx-pct">42%</span>

                    <div class="mx-color-pill">
                        <button id="mxPickB" type="button" class="mx-pill-swatch-wrap" aria-label="Pick color B">
                            <span id="mxDotB" class="mx-pill-dot"></span>
                        </button>
                        <input id="mxInputB" type="text" maxlength="7" class="mx-pill-hex-input" spellcheck="false" autocomplete="off" aria-label="Color B HEX">
                    </div>
                </div>

                <!-- Mid Controls & Values Grid -->
                <div class="mx-mid-grid">
                    <div class="mx-controls-col">
                        <div class="mx-mode-row">
                            <div class="mx-space-seg" role="tablist" aria-label="Blend color space">
                                <button type="button" class="mx-seg-btn" data-mx-space="oklch">OKLCH</button>
                                <button type="button" class="mx-seg-btn" data-mx-space="srgb">sRGB</button>
                                <button type="button" class="mx-seg-btn" data-mx-space="hsl">HSL</button>
                            </div>
                            <button id="mxSwapBtn" type="button" class="mx-round-btn" title="Swap colors" aria-label="Swap colors">⇄</button>
                            <button id="mxRandomBtn" type="button" class="mx-round-btn" title="Random mix" aria-label="Random mix">${PK_ICON_SHUFFLE}</button>
                        </div>

                        <p id="mxSpaceDesc" class="mx-space-desc"></p>

                        <div class="mx-presets-grid">
                            ${MX_PRESETS.map((p, idx) => `
                                <button type="button" class="mx-preset-btn" data-mx-preset="${idx}" title="${p.a} → ${p.b}">
                                    <span class="mx-preset-dot" style="background:linear-gradient(135deg, ${p.a} 50%, ${p.b} 50%);"></span>
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <div class="mx-values-col">
                        <div class="mx-kv-list">
                            <div class="mx-kv-row">
                                <span class="mx-kv-label">RGB</span>
                                <span id="mxValRgb" class="mx-kv-val"></span>
                                <button id="mxCopyRgb" type="button" class="mx-round-btn" title="Copy RGB" aria-label="Copy RGB">${PK_ICON_COPY}</button>
                            </div>
                            <div class="mx-kv-row">
                                <span class="mx-kv-label">HSL</span>
                                <span id="mxValHsl" class="mx-kv-val"></span>
                                <button id="mxCopyHsl" type="button" class="mx-round-btn" title="Copy HSL" aria-label="Copy HSL">${PK_ICON_COPY}</button>
                            </div>
                            <div class="mx-kv-row">
                                <span class="mx-kv-label">OKLCH</span>
                                <span id="mxValOklch" class="mx-kv-val"></span>
                                <button id="mxCopyOklch" type="button" class="mx-round-btn" title="Copy OKLCH" aria-label="Copy OKLCH">${PK_ICON_COPY}</button>
                            </div>
                        </div>

                        <button id="mxExploreBtn" type="button" class="mx-explore-link">
                            <span id="mxExploreLabel">Explore #7A518D</span>
                            ${EX_ICON_ARROW_R}
                        </button>
                    </div>
                </div>

                <!-- Blend Ramp Section -->
                <section class="mx-ramp-section" aria-labelledby="mxRampTitle">
                    <div class="mx-ramp-head">
                        <h2 id="mxRampTitle" class="mx-ramp-title">Blend ramp</h2>
                        <div class="mx-steps-control">
                            <span id="mxStepsLabel" class="mx-steps-label">${toolState.mixerSteps} steps</span>
                            <input id="mxStepsRange" type="range" min="3" max="12" step="1" value="${toolState.mixerSteps}" class="ex-range mx-steps-range" aria-label="Ramp steps">
                        </div>
                    </div>

                    <div id="mxRampBar" class="mx-ramp-bar"></div>

                    <div class="mx-ramp-actions">
                        <button id="mxCopyCssVarsBtn" type="button" class="ex-btn-primary mx-btn-solid">
                            ${PK_ICON_COPY}
                            <span>Copy CSS variables</span>
                        </button>
                        <button id="mxCopyHexListBtn" type="button" class="ex-btn-ghost">
                            <span>Copy HEX list</span>
                        </button>
                        <button id="mxOpenPaletteBtn" type="button" class="ex-btn-ghost">
                            <span>Open palette</span>
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </section>
            `;
        };

        renderShell();

        const waveLayer = document.getElementById('mxWaveLayer');
        const heroContent = document.getElementById('mxHeroContent');
        const spaceBadge = document.getElementById('mxSpaceBadge');
        const heroHexEl = document.getElementById('mxHeroHex');
        const copyHeroBtn = document.getElementById('mxCopyHeroBtn');
        const dotA = document.getElementById('mxDotA');
        const dotB = document.getElementById('mxDotB');
        const pickA = document.getElementById('mxPickA');
        const pickB = document.getElementById('mxPickB');
        const inputA = document.getElementById('mxInputA');
        const inputB = document.getElementById('mxInputB');
        const pctA = document.getElementById('mxPctA');
        const pctB = document.getElementById('mxPctB');
        const ratioRange = document.getElementById('mxRatioRange');
        const spaceDesc = document.getElementById('mxSpaceDesc');
        const valRgb = document.getElementById('mxValRgb');
        const valHsl = document.getElementById('mxValHsl');
        const valOklch = document.getElementById('mxValOklch');
        const exploreLabel = document.getElementById('mxExploreLabel');
        const stepsLabel = document.getElementById('mxStepsLabel');
        const stepsRange = document.getElementById('mxStepsRange');
        const rampBar = document.getElementById('mxRampBar');
        const pinTopBtn = document.getElementById('mxPinTopBtn');
        const pinTopLabel = document.getElementById('mxPinTopLabel');
        const recentBtn = document.getElementById('mxRecentBtn');
        const recentPop = document.getElementById('mxRecentPopover');
        const recentList = document.getElementById('mxRecentList');

        let currentMix = { r: 122, g: 81, b: 141, hex: '#7A518D' };
        let currentRamp = [];
        let currentVals = { rgb: '', hsl: '', oklch: '' };

        const flashCopied = (btn) => {
            if (!btn) return;
            const orig = btn.innerHTML;
            btn.innerHTML = PK_ICON_CHECK;
            btn.classList.add('is-copied');
            clearTimeout(btn._mxTimer);
            btn._mxTimer = setTimeout(() => {
                btn.innerHTML = orig;
                btn.classList.remove('is-copied');
            }, 900);
        };

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(currentMix.hex);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.mixerRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent mixes yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ex-recent-item';
                btn.innerHTML = `
                    <span class="ex-recent-name">${entry.a} → ${entry.b} (${(entry.space || 'srgb').toUpperCase()})</span>
                    <span class="ex-recent-dots">${entry.colors.map((hx) => `<span class="ex-recent-dot" style="background:${hx};"></span>`).join('')}</span>
                `;
                btn.addEventListener('click', () => {
                    toolState.mixerA = entry.a;
                    toolState.mixerB = entry.b;
                    toolState.mixerRatio = typeof entry.ratio === 'number' ? entry.ratio : 50;
                    toolState.mixerSpace = entry.space || 'srgb';
                    ratioRange.value = String(toolState.mixerRatio);
                    updateMix(false);
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(btn);
            });
        };

        const updateStepsTrack = () => {
            const min = Number(stepsRange.min) || 3;
            const max = Number(stepsRange.max) || 12;
            const val = Number(stepsRange.value) || 7;
            const pct = ((val - min) / (max - min)) * 100;
            stepsRange.style.background = `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${pct}%, #36363B ${pct}%, #36363B 100%)`;
        };

        let cachedWaveSeed = null;
        let cachedWaveStops = null;
        let lastRampSig = '';
        let dragRafId = 0;

        const ensureWaveDom = (hexA, hexB, mixHex, space, seed) => {
            if (cachedWaveSeed === seed && cachedWaveStops) return;
            cachedWaveSeed = seed;
            waveLayer.innerHTML = buildMixerFluidSvg(hexA, hexB, mixHex, space, seed);
            const base = [0, 1, 2, 3].map((k) => waveLayer.querySelector(`[data-mx-bs="${k}"]`));
            const left = [];
            const right = [];
            for (let i = 0; i < 9; i++) {
                left.push([0, 1, 2].map((k) => waveLayer.querySelector(`[data-mx-ls="${i}-${k}"]`)));
                right.push([0, 1, 2].map((k) => waveLayer.querySelector(`[data-mx-rs="${i}-${k}"]`)));
            }
            cachedWaveStops = { base, left, right };
        };

        const updateWaveStopColors = (hexA, hexB, mixHex, space) => {
            if (!cachedWaveStops) return;
            const { base, left, right } = cachedWaveStops;
            const b0 = mixTwoColors(hexA, mixHex, 0.45, space).hex;
            const b3 = mixTwoColors(mixHex, hexB, 0.55, space).hex;
            if (base[0]) base[0].setAttribute('stop-color', b0);
            if (base[1]) base[1].setAttribute('stop-color', mixHex);
            if (base[2]) base[2].setAttribute('stop-color', mixHex);
            if (base[3]) base[3].setAttribute('stop-color', b3);

            const layers = 9;
            for (let i = 0; i < layers; i++) {
                const frac = (i + 1) / layers;
                const lc1 = mixTwoColors(mixHex, hexA, Math.min(1, frac * 0.92), space).hex;
                const lc2 = mixTwoColors(mixHex, hexA, Math.min(1, Math.max(0.08, frac * 1.15 - (i % 2) * 0.24)), space).hex;
                if (left[i][0]) left[i][0].setAttribute('stop-color', lc1);
                if (left[i][1]) left[i][1].setAttribute('stop-color', lc2);
                if (left[i][2]) left[i][2].setAttribute('stop-color', lc1);

                const rc1 = mixTwoColors(mixHex, hexB, Math.min(1, frac * 0.92), space).hex;
                const rc2 = mixTwoColors(mixHex, hexB, Math.min(1, Math.max(0.08, frac * 1.15 - (i % 2) * 0.26)), space).hex;
                if (right[i][0]) right[i][0].setAttribute('stop-color', rc1);
                if (right[i][1]) right[i][1].setAttribute('stop-color', rc2);
                if (right[i][2]) right[i][2].setAttribute('stop-color', rc1);
            }
        };

        const updateMix = (skipInputs) => {
            const hexA = toolState.mixerA.toUpperCase();
            const hexB = toolState.mixerB.toUpperCase();
            const ratio = Math.min(100, Math.max(0, Number(toolState.mixerRatio) || 0));
            const t = ratio / 100;
            const space = toolState.mixerSpace || 'srgb';
            const steps = Math.max(3, Math.min(12, Number(toolState.mixerSteps) || 7));

            currentMix = mixTwoColors(hexA, hexB, t, space);
            const ink = pgGetInk(currentMix.hex);
            const meta = MX_SPACE_META[space] || MX_SPACE_META.srgb;

            // Ultra-fast SVG stop-color update (no innerHTML tear-down, no blur filters!)
            ensureWaveDom(hexA, hexB, currentMix.hex, space, toolState.mixerWaveSeed);
            updateWaveStopColors(hexA, hexB, currentMix.hex, space);

            heroContent.style.color = ink;
            heroContent.classList.toggle('is-dark-ink', ink !== '#FFFFFF');
            spaceBadge.textContent = meta.label;
            heroHexEl.textContent = currentMix.hex;

            // Slider bar & thumbs
            dotA.style.background = hexA;
            dotB.style.background = hexB;
            if (!skipInputs && document.activeElement !== inputA) inputA.value = hexA;
            if (!skipInputs && document.activeElement !== inputB) inputB.value = hexB;
            pctA.textContent = `${100 - ratio}%`;
            pctB.textContent = `${ratio}%`;
            ratioRange.style.background = `linear-gradient(to right, ${hexA} 0%, ${currentMix.hex} ${ratio}%, ${hexB} 100%)`;
            ratioRange.style.setProperty('--mx-thumb-color', currentMix.hex);
            ratioRange.style.setProperty('--mx-thumb-ring', ink === '#FFFFFF' ? '#FFFFFF' : '#111113');

            // Space buttons & description
            mount.querySelectorAll('[data-mx-space]').forEach((b) => {
                b.classList.toggle('active', b.dataset.mxSpace === space);
            });
            spaceDesc.textContent = meta.desc;

            // Readouts
            const vals = formatExValues(currentMix.r, currentMix.g, currentMix.b);
            currentVals = vals;
            valRgb.textContent = vals.rgb;
            valHsl.textContent = vals.hsl;
            valOklch.textContent = vals.oklch;
            exploreLabel.textContent = `Explore ${currentMix.hex}`;

            // Rebuild Blend ramp ONLY when endpoints, space, or step count actually change!
            const rampSig = `${hexA}|${hexB}|${space}|${steps}`;
            if (rampSig !== lastRampSig) {
                lastRampSig = rampSig;
                stepsLabel.textContent = `${steps} steps`;
                updateStepsTrack();
                currentRamp = [];
                for (let i = 0; i < steps; i++) {
                    const st = steps === 1 ? 0 : i / (steps - 1);
                    currentRamp.push(mixTwoColors(hexA, hexB, st, space).hex);
                }
                rampBar.style.gridTemplateColumns = `repeat(${steps}, minmax(0, 1fr))`;
                rampBar.innerHTML = currentRamp.map((hx) => {
                    const rInk = pgGetInk(hx);
                    return `
                        <button type="button" class="mx-ramp-step" style="background:${hx};color:${rInk};" data-mx-copy-step="${hx}" title="Click to copy ${hx}">
                            <span class="mx-ramp-hex">${hx}</span>
                        </button>
                    `;
                }).join('');
                rampBar.querySelectorAll('[data-mx-copy-step]').forEach((btn) => {
                    btn.addEventListener('click', () => handlers.onCopy(btn.dataset.mxCopyStep, 'HEX'));
                });
            }

            syncPinBtn();
        };

        const scheduleUpdateMix = (skipInputs) => {
            if (dragRafId) return;
            dragRafId = global.requestAnimationFrame(() => {
                dragRafId = 0;
                updateMix(skipInputs);
            });
        };

        // Bindings
        document.getElementById('mxBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(currentMix.hex, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPop.classList.contains('hidden');
            recentPop.classList.toggle('hidden', !open);
            recentBtn.setAttribute('aria-expanded', String(open));
        });
        document.getElementById('mxClearRecentBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toolState.mixerRecent = [];
            savePalList(MIXER_RECENT_KEY, [], 12);
            renderRecentList();
        });
        mount.addEventListener('click', (e) => {
            if (!recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPop.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        });

        copyHeroBtn.addEventListener('click', () => {
            handlers.onCopy(currentMix.hex, 'HEX');
            const orig = copyHeroBtn.innerHTML;
            copyHeroBtn.innerHTML = `${PK_ICON_CHECK}<span>Copied!</span>`;
            clearTimeout(copyHeroBtn._mxT);
            copyHeroBtn._mxT = setTimeout(() => { copyHeroBtn.innerHTML = orig; }, 950);
        });

        pickA.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                pickA,
                toolState.mixerA,
                (hex) => {
                    toolState.mixerA = hex.toUpperCase();
                    scheduleUpdateMix(false);
                },
                () => { recordRecent(); renderRecentList(); }
            );
        });
        pickB.addEventListener('click', (e) => {
            e.stopPropagation();
            openStudioColorPopover(
                pickB,
                toolState.mixerB,
                (hex) => {
                    toolState.mixerB = hex.toUpperCase();
                    scheduleUpdateMix(false);
                },
                () => { recordRecent(); renderRecentList(); }
            );
        });

        inputA.addEventListener('input', () => {
            const rgb = hexToRgb8(inputA.value);
            if (rgb) {
                toolState.mixerA = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                scheduleUpdateMix(true);
            }
        });
        inputB.addEventListener('input', () => {
            const rgb = hexToRgb8(inputB.value);
            if (rgb) {
                toolState.mixerB = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                scheduleUpdateMix(true);
            }
        });

        ratioRange.addEventListener('input', () => {
            toolState.mixerRatio = Number(ratioRange.value);
            scheduleUpdateMix(false);
        });
        ratioRange.addEventListener('change', () => { recordRecent(); renderRecentList(); });

        mount.querySelectorAll('[data-mx-space]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.mixerSpace = b.dataset.mxSpace;
                updateMix(false);
                recordRecent();
                renderRecentList();
            });
        });

        document.getElementById('mxSwapBtn').addEventListener('click', () => {
            const tmp = toolState.mixerA;
            toolState.mixerA = toolState.mixerB;
            toolState.mixerB = tmp;
            toolState.mixerRatio = 100 - toolState.mixerRatio;
            ratioRange.value = String(toolState.mixerRatio);
            toolState.mixerWaveSeed = Math.floor(Math.random() * 100) + 1;
            updateMix(false);
            recordRecent();
            renderRecentList();
        });

        document.getElementById('mxRandomBtn').addEventListener('click', () => {
            const h1 = Math.floor(Math.random() * 360);
            const h2 = (h1 + 95 + Math.floor(Math.random() * 150)) % 360;
            const c1 = hsvToRgb8(h1, 0.72 + Math.random() * 0.24, 0.78 + Math.random() * 0.2);
            const c2 = hsvToRgb8(h2, 0.72 + Math.random() * 0.24, 0.8 + Math.random() * 0.18);
            toolState.mixerA = rgb8ToHex(c1.r, c1.g, c1.b);
            toolState.mixerB = rgb8ToHex(c2.r, c2.g, c2.b);
            toolState.mixerWaveSeed = Math.floor(Math.random() * 200) + 1;
            updateMix(false);
            recordRecent();
            renderRecentList();
        });

        mount.querySelectorAll('[data-mx-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const p = MX_PRESETS[Number(btn.dataset.mxPreset)];
                if (!p) return;
                toolState.mixerA = p.a.toUpperCase();
                toolState.mixerB = p.b.toUpperCase();
                toolState.mixerWaveSeed = Number(btn.dataset.mxPreset) + 2;
                updateMix(false);
                recordRecent();
                renderRecentList();
            });
        });

        const copyRgbBtn = document.getElementById('mxCopyRgb');
        const copyHslBtn = document.getElementById('mxCopyHsl');
        const copyOklchBtn = document.getElementById('mxCopyOklch');
        copyRgbBtn.addEventListener('click', () => { handlers.onCopy(currentVals.rgb, 'RGB'); flashCopied(copyRgbBtn); });
        copyHslBtn.addEventListener('click', () => { handlers.onCopy(currentVals.hsl, 'HSL'); flashCopied(copyHslBtn); });
        copyOklchBtn.addEventListener('click', () => { handlers.onCopy(currentVals.oklch, 'OKLCH'); flashCopied(copyOklchBtn); });

        document.getElementById('mxExploreBtn').addEventListener('click', () => {
            handlers.onOpenInspector(makeBridgeFromHex(currentMix.hex, null, state));
        });

        stepsRange.addEventListener('input', () => {
            toolState.mixerSteps = Number(stepsRange.value) || 7;
            updateMix(false);
        });

        document.getElementById('mxCopyCssVarsBtn').addEventListener('click', () => {
            const css = `:root {\n${currentRamp.map((hx, i) => `  --mix-${i + 1}: ${hx};`).join('\n')}\n}`;
            handlers.onCopy(css, 'CSS variables');
        });
        document.getElementById('mxCopyHexListBtn').addEventListener('click', () => {
            handlers.onCopy(currentRamp.join('\n'), 'HEX list');
        });
        document.getElementById('mxOpenPaletteBtn').addEventListener('click', () => {
            handlers.onOpenTool('palette-gen', { colors: currentRamp.map((hx) => hx.replace(/^#/, '')).join(',') });
        });

        renderRecentList();
        updateMix(false);
    }

    // =========================================================================
    // 10. UI THEME STUDIO (4 FRESH INTERACTIVE DEMOS + WCAG + 10 EXPORTS)
    // =========================================================================
    const UT_BRAND_PRESETS = [
        '#4F46E5', '#059669', '#E11D48', '#D97706',
        '#0284C7', '#7C3AED', '#0D9488', '#475569'
    ];

    const UT_DEMOS = [
        { id: 'workspace',  label: 'Workspace' },
        { id: 'storefront', label: 'Storefront' },
        { id: 'inbox',      label: 'Inbox Chat' },
        { id: 'player',     label: 'Audio Player' }
    ];

    const UT_VISIONS = [
        { id: 'normal',        label: 'Normal' },
        { id: 'protanopia',    label: 'Protanopia' },
        { id: 'deuteranopia',  label: 'Deuteranopia' },
        { id: 'tritanopia',    label: 'Tritanopia' },
        { id: 'achromatopsia', label: 'Achromatopsia' }
    ];

    const UT_RADII = ['0', '0.375', '0.5', '0.75', '1.0'];

    const UT_EXPORTS = [
        { id: 'shadcn-oklch', label: 'shadcn/ui (OKLCH)',      file: 'theme-shadcn-oklch.css', mime: 'text/css' },
        { id: 'shadcn-hsl',   label: 'shadcn/ui (HSL)',        file: 'theme-shadcn-hsl.css',   mime: 'text/css' },
        { id: 'tw4',          label: 'Tailwind v4 (@theme)',   file: 'theme-tailwind-v4.css',  mime: 'text/css' },
        { id: 'tw3',          label: 'Tailwind v3 (config.js)',file: 'tailwind.config.js',     mime: 'text/javascript' },
        { id: 'daisyui',      label: 'DaisyUI (@plugin)',      file: 'daisyui-theme.css',      mime: 'text/css' },
        { id: 'mui',          label: 'MUI (createTheme)',      file: 'mui-theme.ts',           mime: 'text/plain' },
        { id: 'dtcg',         label: 'W3C DTCG / Figma JSON',  file: 'tokens.dtcg.json',       mime: 'application/json' },
        { id: 'vscode',       label: 'VS Code (.json)',        file: 'lumi-vscode-theme.json', mime: 'application/json' },
        { id: 'terminals',    label: 'Terminals',              file: 'lumi-terminals.conf',    mime: 'text/plain' },
        { id: 'neovim',       label: 'Neovim (Lua)',           file: 'lumi-theme.lua',         mime: 'text/plain' }
    ];

    function utOklchToHex(L, C, H) {
        const rgb = oklchToSrgb(Math.min(1, Math.max(0, L)), Math.max(0, C), ((H % 360) + 360) % 360);
        const r = Math.round(Math.min(1, Math.max(0, rgb.r)) * 255);
        const g = Math.round(Math.min(1, Math.max(0, rgb.g)) * 255);
        const b = Math.round(Math.min(1, Math.max(0, rgb.b)) * 255);
        return rgb8ToHex(r, g, b);
    }

    function utFmtOklch(hex) {
        const rgb = hexToRgb8(hex) || { r: 79, g: 70, b: 229 };
        const o = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const l = Number(o.L.toFixed(3));
        const c = Number(o.C.toFixed(3));
        const h = Number((Number.isFinite(o.H) ? o.H : 0).toFixed(1));
        return `oklch(${l} ${c} ${h})`;
    }

    function utFmtHslRaw(hex) {
        const r12 = hex8ToRgb12(hex);
        const h = rgb12ToHsl(r12.r12, r12.g12, r12.b12);
        return `${Math.round(h.h)} ${(h.s * 100).toFixed(1)}% ${(h.l * 100).toFixed(1)}%`;
    }

    function utRatio(fg, bg) {
        const rf = hexToRgb8(fg) || { r: 255, g: 255, b: 255 };
        const rb = hexToRgb8(bg) || { r: 0, g: 0, b: 0 };
        const l1 = getRelativeLuminance(rf.r / 255, rf.g / 255, rf.b / 255);
        const l2 = getRelativeLuminance(rb.r / 255, rb.g / 255, rb.b / 255);
        return calcContrastRatio(l1, l2);
    }

    function utBestInk(bg, lightOpt, darkOpt) {
        return utRatio(lightOpt, bg) >= utRatio(darkOpt, bg) ? lightOpt : darkOpt;
    }

    function utGenerateTokens(brandHex, neutralMode) {
        const cleanBrand = (() => {
            const rgb = hexToRgb8(brandHex);
            return rgb ? rgb8ToHex(rgb.r, rgb.g, rgb.b) : '#4F46E5';
        })();
        const rgb = hexToRgb8(cleanBrand);
        const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const H = Number.isFinite(ok.H) ? ok.H : 270;
        const tinted = neutralMode !== 'gray';
        const tint = (c) => (tinted ? c : 0);

        const light = {
            bg:            utOklchToHex(0.991, tint(0.004), H),
            surface:       utOklchToHex(0.972, tint(0.011), H),
            fg:            utOklchToHex(0.156, tint(0.018), H),
            primary:       cleanBrand,
            primaryFg:     utBestInk(cleanBrand, '#F8FAFF', '#090A10'),
            secondary:     utOklchToHex(0.934, tint(0.029), H),
            secondaryFg:   utOklchToHex(0.221, tint(0.060), H),
            muted:         utOklchToHex(0.941, tint(0.014), H),
            mutedFg:       utOklchToHex(0.459, tint(0.018), H),
            accent:        utOklchToHex(0.908, tint(0.044), H),
            accentFg:      utOklchToHex(0.230, tint(0.091), H),
            border:        utOklchToHex(0.874, tint(0.014), H),
            destructive:   '#DC2626',
            destructiveFg: '#FFFFFF',
            success:       '#047857',
            successFg:     '#FFFFFF',
            warning:       '#B45309',
            warningFg:     '#FFFFFF'
        };

        const darkPrimaryL = Math.max(0.64, Math.min(0.76, ok.L + 0.145));
        const darkPrimaryC = Math.min(0.21, Math.max(0.06, ok.C * 0.90));
        const darkPrimary = utOklchToHex(darkPrimaryL, darkPrimaryC, H);
        const dark = {
            bg:            utOklchToHex(0.135, tint(0.014), H),
            surface:       utOklchToHex(0.185, tint(0.019), H),
            fg:            utOklchToHex(0.962, tint(0.008), H),
            primary:       darkPrimary,
            primaryFg:     utBestInk(darkPrimary, '#F8FAFF', '#090A10'),
            secondary:     utOklchToHex(0.256, tint(0.029), H),
            secondaryFg:   utOklchToHex(0.948, tint(0.010), H),
            muted:         utOklchToHex(0.242, tint(0.018), H),
            mutedFg:       utOklchToHex(0.715, tint(0.014), H),
            accent:        utOklchToHex(0.285, tint(0.044), H),
            accentFg:      utOklchToHex(0.948, tint(0.014), H),
            border:        utOklchToHex(0.312, tint(0.016), H),
            destructive:   '#F87171',
            destructiveFg: '#090A10',
            success:       '#34D399',
            successFg:     '#090A10',
            warning:       '#FBBF24',
            warningFg:     '#090A10'
        };

        return { brand: cleanBrand, hue: H, light, dark };
    }

    function utBuildExport(fmtId, tokens, radiusRem) {
        const { brand, light: L, dark: D } = tokens;
        const r = `${radiusRem}rem`;
        switch (fmtId) {
            case 'shadcn-hsl':
                return `/* Generated by LUMI COLORS Theme Studio (${brand}) */\n:root {\n  --radius: ${r};\n  --background: ${utFmtHslRaw(L.bg)};\n  --card: ${utFmtHslRaw(L.surface)};\n  --foreground: ${utFmtHslRaw(L.fg)};\n  --muted: ${utFmtHslRaw(L.muted)};\n  --muted-foreground: ${utFmtHslRaw(L.mutedFg)};\n  --primary: ${utFmtHslRaw(L.primary)};\n  --primary-foreground: ${utFmtHslRaw(L.primaryFg)};\n  --secondary: ${utFmtHslRaw(L.secondary)};\n  --secondary-foreground: ${utFmtHslRaw(L.secondaryFg)};\n  --accent: ${utFmtHslRaw(L.accent)};\n  --accent-foreground: ${utFmtHslRaw(L.accentFg)};\n  --border: ${utFmtHslRaw(L.border)};\n  --destructive: ${utFmtHslRaw(L.destructive)};\n  --destructive-foreground: ${utFmtHslRaw(L.destructiveFg)};\n}\n\n.dark {\n  --background: ${utFmtHslRaw(D.bg)};\n  --card: ${utFmtHslRaw(D.surface)};\n  --foreground: ${utFmtHslRaw(D.fg)};\n  --muted: ${utFmtHslRaw(D.muted)};\n  --muted-foreground: ${utFmtHslRaw(D.mutedFg)};\n  --primary: ${utFmtHslRaw(D.primary)};\n  --primary-foreground: ${utFmtHslRaw(D.primaryFg)};\n  --secondary: ${utFmtHslRaw(D.secondary)};\n  --secondary-foreground: ${utFmtHslRaw(D.secondaryFg)};\n  --accent: ${utFmtHslRaw(D.accent)};\n  --accent-foreground: ${utFmtHslRaw(D.accentFg)};\n  --border: ${utFmtHslRaw(D.border)};\n  --destructive: ${utFmtHslRaw(D.destructive)};\n  --destructive-foreground: ${utFmtHslRaw(D.destructiveFg)};\n}`;
            case 'tw4':
                return `/* Tailwind CSS v4 @theme (${brand}) */\n@import "tailwindcss";\n\n@theme {\n  --radius-base: ${r};\n  --color-background: ${utFmtOklch(L.bg)};\n  --color-surface: ${utFmtOklch(L.surface)};\n  --color-foreground: ${utFmtOklch(L.fg)};\n  --color-primary: ${utFmtOklch(L.primary)};\n  --color-primary-fg: ${utFmtOklch(L.primaryFg)};\n  --color-secondary: ${utFmtOklch(L.secondary)};\n  --color-muted: ${utFmtOklch(L.muted)};\n  --color-muted-fg: ${utFmtOklch(L.mutedFg)};\n  --color-accent: ${utFmtOklch(L.accent)};\n  --color-border: ${utFmtOklch(L.border)};\n  --color-destructive: ${utFmtOklch(L.destructive)};\n  --color-success: ${utFmtOklch(L.success)};\n  --color-warning: ${utFmtOklch(L.warning)};\n}\n\n.dark {\n  --color-background: ${utFmtOklch(D.bg)};\n  --color-surface: ${utFmtOklch(D.surface)};\n  --color-foreground: ${utFmtOklch(D.fg)};\n  --color-primary: ${utFmtOklch(D.primary)};\n  --color-primary-fg: ${utFmtOklch(D.primaryFg)};\n  --color-accent: ${utFmtOklch(D.accent)};\n  --color-border: ${utFmtOklch(D.border)};\n}`;
            case 'tw3':
                return `// tailwind.config.js (${brand})\nmodule.exports = {\n  darkMode: 'class',\n  theme: {\n    extend: {\n      borderRadius: { DEFAULT: '${r}' },\n      colors: {\n        background: '${L.bg}',\n        surface: '${L.surface}',\n        foreground: '${L.fg}',\n        primary: { DEFAULT: '${L.primary}', foreground: '${L.primaryFg}', dark: '${D.primary}' },\n        secondary: { DEFAULT: '${L.secondary}', foreground: '${L.secondaryFg}', dark: '${D.secondary}' },\n        muted: { DEFAULT: '${L.muted}', foreground: '${L.mutedFg}', dark: '${D.muted}' },\n        accent: { DEFAULT: '${L.accent}', foreground: '${L.accentFg}', dark: '${D.accent}' },\n        border: { DEFAULT: '${L.border}', dark: '${D.border}' },\n        destructive: '${L.destructive}',\n        success: '${L.success}',\n        warning: '${L.warning}'\n      }\n    }\n  }\n};`;
            case 'daisyui':
                return `/* DaisyUI v5 Theme Plugin (${brand}) */\n@plugin "daisyui/theme" {\n  name: "lumi-light";\n  default: true;\n  color-scheme: light;\n  --color-base-100: ${utFmtOklch(L.bg)};\n  --color-base-200: ${utFmtOklch(L.surface)};\n  --color-base-300: ${utFmtOklch(L.border)};\n  --color-base-content: ${utFmtOklch(L.fg)};\n  --color-primary: ${utFmtOklch(L.primary)};\n  --color-primary-content: ${utFmtOklch(L.primaryFg)};\n  --color-secondary: ${utFmtOklch(L.secondary)};\n  --color-accent: ${utFmtOklch(L.accent)};\n  --color-success: ${utFmtOklch(L.success)};\n  --color-warning: ${utFmtOklch(L.warning)};\n  --color-error: ${utFmtOklch(L.destructive)};\n  --radius-box: ${r};\n}\n\n@plugin "daisyui/theme" {\n  name: "lumi-dark";\n  color-scheme: dark;\n  --color-base-100: ${utFmtOklch(D.bg)};\n  --color-base-200: ${utFmtOklch(D.surface)};\n  --color-base-300: ${utFmtOklch(D.border)};\n  --color-base-content: ${utFmtOklch(D.fg)};\n  --color-primary: ${utFmtOklch(D.primary)};\n  --color-primary-content: ${utFmtOklch(D.primaryFg)};\n}`;
            case 'mui':
                return `// MUI createTheme (${brand})\nimport { createTheme } from '@mui/material/styles';\n\nexport const lumiLightTheme = createTheme({\n  shape: { borderRadius: ${Math.round(Number(radiusRem) * 16)} },\n  palette: {\n    mode: 'light',\n    background: { default: '${L.bg}', paper: '${L.surface}' },\n    text: { primary: '${L.fg}', secondary: '${L.mutedFg}' },\n    primary: { main: '${L.primary}', contrastText: '${L.primaryFg}' },\n    secondary: { main: '${L.secondary}', contrastText: '${L.secondaryFg}' },\n    error: { main: '${L.destructive}' },\n    success: { main: '${L.success}' },\n    warning: { main: '${L.warning}' },\n    divider: '${L.border}'\n  }\n});\n\nexport const lumiDarkTheme = createTheme({\n  shape: { borderRadius: ${Math.round(Number(radiusRem) * 16)} },\n  palette: {\n    mode: 'dark',\n    background: { default: '${D.bg}', paper: '${D.surface}' },\n    text: { primary: '${D.fg}', secondary: '${D.mutedFg}' },\n    primary: { main: '${D.primary}', contrastText: '${D.primaryFg}' },\n    error: { main: '${D.destructive}' },\n    divider: '${D.border}'\n  }\n});`;
            case 'dtcg':
                return JSON.stringify({
                    $description: `LUMI COLORS Design Tokens (${brand})`,
                    radius: { base: { $value: r, $type: 'dimension' } },
                    light: {
                        background:  { $value: L.bg, $type: 'color' },
                        surface:     { $value: L.surface, $type: 'color' },
                        foreground:  { $value: L.fg, $type: 'color' },
                        primary:     { $value: L.primary, $type: 'color' },
                        primaryFg:   { $value: L.primaryFg, $type: 'color' },
                        secondary:   { $value: L.secondary, $type: 'color' },
                        muted:       { $value: L.muted, $type: 'color' },
                        mutedFg:     { $value: L.mutedFg, $type: 'color' },
                        accent:      { $value: L.accent, $type: 'color' },
                        border:      { $value: L.border, $type: 'color' },
                        destructive: { $value: L.destructive, $type: 'color' },
                        success:     { $value: L.success, $type: 'color' },
                        warning:     { $value: L.warning, $type: 'color' }
                    },
                    dark: {
                        background:  { $value: D.bg, $type: 'color' },
                        surface:     { $value: D.surface, $type: 'color' },
                        foreground:  { $value: D.fg, $type: 'color' },
                        primary:     { $value: D.primary, $type: 'color' },
                        primaryFg:   { $value: D.primaryFg, $type: 'color' },
                        accent:      { $value: D.accent, $type: 'color' },
                        border:      { $value: D.border, $type: 'color' },
                        destructive: { $value: D.destructive, $type: 'color' },
                        success:     { $value: D.success, $type: 'color' },
                        warning:     { $value: D.warning, $type: 'color' }
                    }
                }, null, 2);
            case 'vscode':
                return JSON.stringify({
                    name: `LUMI Theme (${brand})`,
                    type: 'dark',
                    colors: {
                        'editor.background': D.bg,
                        'editor.foreground': D.fg,
                        'sideBar.background': D.surface,
                        'sideBar.border': D.border,
                        'activityBar.background': D.bg,
                        'activityBar.foreground': D.primary,
                        'button.background': D.primary,
                        'button.foreground': D.primaryFg,
                        'panel.border': D.border,
                        'statusBar.background': D.surface,
                        'statusBar.foreground': D.mutedFg,
                        'editorError.foreground': D.destructive
                    }
                }, null, 2);
            case 'terminals':
                return `# Ghostty / Alacritty / Kitty / Warp (${brand})\nbackground = ${D.bg}\nforeground = ${D.fg}\ncursor-color = ${D.primary}\nselection-background = ${D.accent}\nselection-foreground = ${D.fg}\n\npalette = 0=${D.surface}\npalette = 1=${D.destructive}\npalette = 2=${D.success}\npalette = 3=${D.warning}\npalette = 4=${D.primary}\npalette = 5=${L.primary}\npalette = 6=${D.mutedFg}\npalette = 7=${D.fg}`;
            case 'neovim':
                return `-- Neovim colorscheme (${brand})\nlocal p = {\n  bg      = "${D.bg}",\n  surface = "${D.surface}",\n  fg      = "${D.fg}",\n  muted   = "${D.mutedFg}",\n  border  = "${D.border}",\n  primary = "${D.primary}",\n  accent  = "${D.accent}",\n  error   = "${D.destructive}",\n  ok      = "${D.success}",\n  warn    = "${D.warning}",\n}\n\nvim.api.nvim_set_hl(0, "Normal", { fg = p.fg, bg = p.bg })\nvim.api.nvim_set_hl(0, "NormalFloat", { fg = p.fg, bg = p.surface })\nvim.api.nvim_set_hl(0, "Comment", { fg = p.muted, italic = true })\nvim.api.nvim_set_hl(0, "Keyword", { fg = p.primary, bold = true })\nvim.api.nvim_set_hl(0, "DiagnosticError", { fg = p.error })\nvim.api.nvim_set_hl(0, "DiagnosticOk", { fg = p.ok })\nvim.api.nvim_set_hl(0, "DiagnosticWarn", { fg = p.warn })`;
            default:
                return `/* Generated by LUMI COLORS Theme Studio (${brand}) */\n:root {\n  --radius: ${r};\n  --background: ${utFmtOklch(L.bg)};\n  --card: ${utFmtOklch(L.surface)};\n  --foreground: ${utFmtOklch(L.fg)};\n  --muted: ${utFmtOklch(L.muted)};\n  --muted-foreground: ${utFmtOklch(L.mutedFg)};\n  --primary: ${utFmtOklch(L.primary)};\n  --primary-foreground: ${utFmtOklch(L.primaryFg)};\n  --secondary: ${utFmtOklch(L.secondary)};\n  --secondary-foreground: ${utFmtOklch(L.secondaryFg)};\n  --accent: ${utFmtOklch(L.accent)};\n  --accent-foreground: ${utFmtOklch(L.accentFg)};\n  --border: ${utFmtOklch(L.border)};\n  --ring: ${utFmtOklch(L.primary)};\n  --destructive: ${utFmtOklch(L.destructive)};\n  --destructive-foreground: ${utFmtOklch(L.destructiveFg)};\n  --success: ${utFmtOklch(L.success)};\n  --warning: ${utFmtOklch(L.warning)};\n}\n\n.dark {\n  --background: ${utFmtOklch(D.bg)};\n  --card: ${utFmtOklch(D.surface)};\n  --foreground: ${utFmtOklch(D.fg)};\n  --muted: ${utFmtOklch(D.muted)};\n  --muted-foreground: ${utFmtOklch(D.mutedFg)};\n  --primary: ${utFmtOklch(D.primary)};\n  --primary-foreground: ${utFmtOklch(D.primaryFg)};\n  --secondary: ${utFmtOklch(D.secondary)};\n  --secondary-foreground: ${utFmtOklch(D.secondaryFg)};\n  --accent: ${utFmtOklch(D.accent)};\n  --accent-foreground: ${utFmtOklch(D.accentFg)};\n  --border: ${utFmtOklch(D.border)};\n  --ring: ${utFmtOklch(D.primary)};\n  --destructive: ${utFmtOklch(D.destructive)};\n  --destructive-foreground: ${utFmtOklch(D.destructiveFg)};\n  --success: ${utFmtOklch(D.success)};\n  --warning: ${utFmtOklch(D.warning)};\n}`;
        }
    }

    function buildUtDemoCardHtml(modeKey, demoId, t, radiusRem, demoState) {
        const isDark = modeKey === 'dark';
        const rPx = Math.round(Number(radiusRem) * 16);
        const rSm = Math.max(4, Math.round(rPx * 0.72));
        const modeIcon = isDark
            ? `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
            : `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`;
        const badgeLabel = demoId === 'workspace' ? 'Board' : (demoId === 'storefront' ? 'Shop' : (demoId === 'inbox' ? 'Support' : 'Player'));

        let inner = '';
        if (demoId === 'workspace') {
            const tasks = demoState.tasks;
            const filtered = tasks.filter((tk) => demoState.taskFilter === 'all' ? true : (demoState.taskFilter === 'done' ? tk.done : !tk.done));
            const doneCount = tasks.filter((tk) => tk.done).length;
            const pct = Math.round((doneCount / tasks.length) * 100);
            inner = `
                <div class="ut-dm-top">
                    <div>
                        <div class="ut-dm-kicker" style="color:${t.mutedFg};">Q1 Sprint</div>
                        <div class="ut-dm-h4">Design Refresh</div>
                    </div>
                    <span class="ut-dm-chip" style="background:${t.accent};color:${t.accentFg};border-radius:${rSm}px;">${pct}% done</span>
                </div>
                <div class="ut-dm-tabs" style="background:${t.surface};border-color:${t.border};border-radius:${rSm}px;">
                    ${['all', 'active', 'done'].map((f) => `<button type="button" class="ut-dm-tab" data-ut-tfilter="${f}" style="${demoState.taskFilter === f ? `background:${t.primary};color:${t.primaryFg};border-radius:${Math.max(2, rSm - 2)}px;` : `color:${t.mutedFg};`}">${f === 'all' ? 'All' : (f === 'active' ? 'Active' : 'Done')}</button>`).join('')}
                </div>
                <div class="ut-dm-tasks">
                    ${filtered.length ? filtered.map((tk) => `
                        <button type="button" class="ut-dm-task" data-ut-toggle-task="${tk.id}" style="background:${t.surface};border-color:${t.border};color:${t.fg};border-radius:${rSm}px;">
                            <span class="ut-dm-chk" style="${tk.done ? `background:${t.primary};border-color:${t.primary};color:${t.primaryFg};` : `border-color:${t.border};`}border-radius:${Math.max(2, Math.round(rSm * 0.55))}px;">${tk.done ? '✓' : ''}</span>
                            <span class="ut-dm-tlabel" style="${tk.done ? `text-decoration:line-through;color:${t.mutedFg};` : ''}">${tk.title}</span>
                            <span class="ut-dm-tdue" style="color:${tk.urgent ? t.destructive : t.mutedFg};">${tk.due}</span>
                        </button>
                    `).join('') : `<div class="ut-dm-empty" style="color:${t.mutedFg};">No tasks in this view</div>`}
                </div>
                <div class="ut-dm-prog" style="background:${t.muted};border-radius:99px;">
                    <div style="width:${pct}%;background:${t.primary};height:100%;border-radius:99px;transition:width 0.2s ease;"></div>
                </div>
                <div class="ut-dm-btn-row">
                    <button type="button" class="ut-dm-btn-p" data-ut-add-task style="background:${t.primary};color:${t.primaryFg};border-radius:${rSm}px;">+ New task</button>
                    <span class="ut-dm-btn-s" style="background:${t.secondary};color:${t.secondaryFg};border-radius:${rSm}px;">Share</span>
                </div>
            `;
        } else if (demoId === 'storefront') {
            const variants = [
                { name: 'Brand', color: t.primary },
                { name: 'Slate', color: t.fg },
                { name: 'Sage',  color: t.success }
            ];
            const v = variants[demoState.variantIdx] || variants[0];
            const unitPrice = 149;
            const total = unitPrice * demoState.qty;
            inner = `
                <div class="ut-dm-product-hero" style="background:linear-gradient(135deg, ${v.color} 0%, ${t.accent} 100%);border-radius:${rSm}px;">
                    <span class="ut-dm-rating" style="background:${t.bg};color:${t.fg};border-radius:99px;">★ 4.9</span>
                    <button type="button" class="ut-dm-wish" data-ut-wish style="background:${t.bg};color:${demoState.wished ? t.destructive : t.mutedFg};border-radius:99px;" aria-label="Toggle wishlist">${demoState.wished ? '♥' : '♡'}</button>
                    <svg viewBox="0 0 120 96" width="108" height="86" aria-hidden="true">
                        <ellipse cx="60" cy="84" rx="22" ry="4.5" fill="rgba(255,255,255,0.28)"/>
                        <rect x="44" y="79" width="32" height="5" rx="2.5" fill="rgba(255,255,255,0.92)"/>
                        <path d="M60 79 L60 44 L42 26" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M36 32 L66 16 L76 34 C64 42 46 44 36 32 Z" fill="rgba(255,255,255,0.96)"/>
                        <ellipse cx="58" cy="48" rx="18" ry="11" fill="rgba(255,255,255,0.22)"/>
                    </svg>
                </div>
                <div class="ut-dm-prod-meta">
                    <div>
                        <div class="ut-dm-h4">Lumi Desk Lamp</div>
                        <div class="ut-dm-kicker" style="color:${t.mutedFg};">Anodized aluminum · 2700K–6500K</div>
                    </div>
                    <div class="ut-dm-price-col">
                        <strong style="color:${t.fg};font-size:17px;">$${total}</strong>
                        <span style="color:${t.mutedFg};font-size:10px;text-decoration:line-through;">$${189 * demoState.qty}</span>
                    </div>
                </div>
                <div class="ut-dm-opts-row" style="border-color:${t.border};">
                    <div class="ut-dm-vars">
                        <span style="color:${t.mutedFg};font-size:11px;">Finish</span>
                        ${variants.map((vr, i) => `<button type="button" class="ut-dm-vdot" data-ut-var="${i}" style="background:${vr.color};box-shadow:${demoState.variantIdx === i ? `0 0 0 2px ${t.bg}, 0 0 0 3.5px ${t.fg}` : 'none'};" aria-label="${vr.name}"></button>`).join('')}
                    </div>
                    <div class="ut-dm-qty" style="background:${t.surface};border-color:${t.border};border-radius:${rSm}px;">
                        <button type="button" data-ut-qty="-1" style="color:${t.fg};">−</button>
                        <span style="color:${t.fg};">${demoState.qty}</span>
                        <button type="button" data-ut-qty="1" style="color:${t.fg};">+</button>
                    </div>
                </div>
                <div class="ut-dm-btn-row">
                    <span class="ut-dm-btn-p" style="background:${t.primary};color:${t.primaryFg};border-radius:${rSm}px;">Add to bag</span>
                    <span class="ut-dm-btn-s" style="background:${t.secondary};color:${t.secondaryFg};border-radius:${rSm}px;">Specs</span>
                </div>
            `;
        } else if (demoId === 'inbox') {
            inner = `
                <div class="ut-dm-chat-head" style="background:${t.surface};border-color:${t.border};border-radius:${rSm}px;">
                    <span class="ut-dm-avatar" style="background:${t.primary};color:${t.primaryFg};">LS</span>
                    <div style="flex:1;min-width:0;">
                        <div style="font-size:12px;font-weight:700;color:${t.fg};">Lumi Support</div>
                        <div style="font-size:10px;color:${t.success};">● Online · replies in 2m</div>
                    </div>
                    <span class="ut-dm-chip" style="background:${t.accent};color:${t.accentFg};border-radius:99px;">Live</span>
                </div>
                <div class="ut-dm-chat-body">
                    ${demoState.messages.map((m) => m.me ? `
                        <div class="ut-dm-msg-row is-me">
                            <span class="ut-dm-bubble" style="background:${t.primary};color:${t.primaryFg};border-radius:${rSm}px;">${m.text}</span>
                        </div>
                    ` : `
                        <div class="ut-dm-msg-row">
                            <span class="ut-dm-bubble" style="background:${t.surface};border:1px solid ${t.border};color:${t.fg};border-radius:${rSm}px;">${m.text}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="ut-dm-note" style="background:${t.muted};color:${t.mutedFg};border-radius:${rSm}px;">
                    <span style="color:${t.success};font-weight:700;">✓</span> All contrast tokens verified for AA+
                </div>
                <form class="ut-dm-composer" data-ut-chat-form>
                    <input type="text" data-ut-chat-input placeholder="Write a reply..." style="background:${t.surface};border-color:${t.border};color:${t.fg};border-radius:${rSm}px;">
                    <button type="submit" style="background:${t.primary};color:${t.primaryFg};border-radius:${rSm}px;">Send</button>
                </form>
            `;
        } else {
            const tracks = [
                { title: 'Midnight Horizon', artist: 'Lumi Studio', dur: '3:28' },
                { title: 'Glass Meridian',   artist: 'Synth Lab',   dur: '2:54' },
                { title: 'Warm Amber',       artist: 'Color Tape',  dur: '4:06' }
            ];
            const active = tracks[demoState.trackIdx] || tracks[0];
            const bars = [24, 42, 68, 54, 86, 62, 48, 92, 74, 58, 84, 44, 66, 90, 52, 38, 72, 48, 34, 56];
            inner = `
                <div class="ut-dm-track-row">
                    <div class="ut-dm-cover" style="background:linear-gradient(135deg, ${t.primary} 0%, ${t.accent} 100%);border-radius:${rSm}px;">
                        <span style="color:${t.primaryFg};font-size:18px;">♪</span>
                    </div>
                    <div style="flex:1;min-width:0;">
                        <div class="ut-dm-h4" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${active.title}</div>
                        <div class="ut-dm-kicker" style="color:${t.mutedFg};">${active.artist} · Lossless</div>
                    </div>
                    <button type="button" class="ut-dm-play-btn" data-ut-play style="background:${t.primary};color:${t.primaryFg};border-radius:99px;" aria-label="Toggle playback">${demoState.playing ? '❚❚' : '▶'}</button>
                </div>
                <div class="ut-dm-wave" style="background:${t.surface};border-color:${t.border};border-radius:${rSm}px;">
                    ${bars.map((h, i) => `<span style="height:${h}%;background:${i < (demoState.playing ? 12 : 8) ? t.primary : t.border};border-radius:99px;"></span>`).join('')}
                </div>
                <div class="ut-dm-time-row" style="color:${t.mutedFg};">
                    <span>${demoState.playing ? '1:54' : '1:12'}</span>
                    <span>${active.dur}</span>
                </div>
                <div class="ut-dm-queue">
                    ${tracks.map((tr, i) => `
                        <button type="button" class="ut-dm-qitem" data-ut-track="${i}" style="${i === demoState.trackIdx ? `background:${t.accent};color:${t.accentFg};` : `color:${t.fg};`}border-radius:${rSm}px;">
                            <span style="font-weight:${i === demoState.trackIdx ? '700' : '500'};">${tr.title}</span>
                            <span style="color:${i === demoState.trackIdx ? t.accentFg : t.mutedFg};font-size:10.5px;">${tr.dur}</span>
                        </button>
                    `).join('')}
                </div>
            `;
        }

        return `
            <div class="ut-demo-card" style="background:${t.bg};color:${t.fg};border-color:${t.border};border-radius:${rPx}px;">
                <div class="ut-demo-head">
                    <span class="ut-demo-mode-lbl">${modeIcon} ${isDark ? 'Dark Mode' : 'Light Mode'}</span>
                    <span class="ut-demo-role" style="background:${t.secondary};color:${t.secondaryFg};border-radius:${Math.max(4, Math.round(rSm * 0.85))}px;">${badgeLabel}</span>
                </div>
                <div class="ut-demo-body">${inner}</div>
            </div>
        `;
    }

    function renderUiThemeGenerator(mount, state, handlers) {
        if (!toolState.themePrimary || !hexToRgb8(toolState.themePrimary)) toolState.themePrimary = '#4F46E5';
        if (!['light', 'split', 'dark'].includes(toolState.themeMode)) toolState.themeMode = 'split';
        if (!['workspace', 'storefront', 'inbox', 'player'].includes(toolState.themeDemo)) toolState.themeDemo = 'workspace';
        if (!['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'].includes(toolState.themeVision)) toolState.themeVision = 'normal';
        if (!['tinted', 'gray'].includes(toolState.themeNeutral)) toolState.themeNeutral = 'tinted';
        if (!UT_RADII.includes(String(toolState.themeRadius))) toolState.themeRadius = '0.5';
        if (!UT_EXPORTS.some((e) => e.id === toolState.themeExportTab)) toolState.themeExportTab = 'shadcn-oklch';

        const demoState = {
            taskFilter: 'all',
            tasks: [
                { id: 1, title: 'Audit token contrast', due: 'Today', done: true, urgent: false },
                { id: 2, title: 'Ship dark card polish', due: '2h left', done: false, urgent: true },
                { id: 3, title: 'Export Figma JSON', due: 'Fri', done: false, urgent: false }
            ],
            variantIdx: 0,
            qty: 1,
            wished: false,
            messages: [
                { me: false, text: 'Hey! Does this indigo theme pass WCAG AA on dark cards?' },
                { me: true,  text: 'Yes — lifted primary keeps 5.78:1 contrast automatically.' }
            ],
            playing: true,
            trackIdx: 0
        };

        const recordRecent = (tokens) => {
            const entry = {
                brand: tokens.brand,
                neutral: toolState.themeNeutral,
                radius: String(toolState.themeRadius),
                colors: [tokens.light.primary, tokens.dark.primary, tokens.light.accent, tokens.dark.surface, tokens.dark.bg]
            };
            const list = (toolState.themeRecent || []).filter((it) => !(it.brand === entry.brand && it.neutral === entry.neutral));
            list.unshift(entry);
            toolState.themeRecent = list.slice(0, 12);
            savePalList(THEME_RECENT_KEY, toolState.themeRecent, 12);
        };

        mount.innerHTML = `
            <!-- Hidden SVG color-blindness filter matrices -->
            <svg width="0" height="0" style="position:absolute;pointer-events:none;" aria-hidden="true">
                <defs>
                    <filter id="ut-f-protanopia"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter>
                    <filter id="ut-f-deuteranopia"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.700 0.300 0 0 0  0 0.300 0.700 0 0  0 0 0 1 0"/></filter>
                    <filter id="ut-f-tritanopia"><feColorMatrix type="matrix" values="0.950 0.050 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter>
                    <filter id="ut-f-achromatopsia"><feColorMatrix type="matrix" values="0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0"/></filter>
                </defs>
            </svg>

            <div class="pk-topbar ut-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button id="utBackAllTools" type="button" class="pk-crumb-link">
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">UI theme</span>
                </nav>

                <div class="pk-top-actions">
                    <button id="utPinTopBtn" type="button" class="pk-top-btn" title="Pin brand color">
                        ${PK_ICON_PIN}
                        <span id="utPinTopLabel">Pin</span>
                    </button>
                    <div class="pk-recent-menu-wrap">
                        <button id="utRecentBtn" type="button" class="pk-top-btn" aria-expanded="false" aria-haspopup="true">
                            ${PK_ICON_RECENT}
                            <span>Recent</span>
                            <svg class="pk-top-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 6l4 4 4-4"/>
                            </svg>
                        </button>
                        <div id="utRecentPopover" class="pk-recent-popover hidden" role="menu">
                            <div class="pk-recent-pop-head">
                                <span>Recent themes</span>
                                <button id="utClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                            </div>
                            <div id="utRecentList" class="pk-recent-pop-list"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Hero Grid -->
            <div class="ut-hero-grid">
                <div id="utShowcase" class="ut-showcase">
                    <div class="ut-showcase-waves" aria-hidden="true"></div>
                    <div class="ut-showcase-top">
                        <div class="ut-demo-tabs" role="tablist" aria-label="Interface demo">
                            ${UT_DEMOS.map((d) => `<button type="button" class="ut-demo-tab" data-ut-demo="${d.id}">${d.label}</button>`).join('')}
                        </div>
                        <div class="ut-mode-tabs" role="tablist" aria-label="Preview mode">
                            <button type="button" class="ut-mode-btn" data-ut-mode="light">light</button>
                            <button type="button" class="ut-mode-btn" data-ut-mode="split">split</button>
                            <button type="button" class="ut-mode-btn" data-ut-mode="dark">dark</button>
                        </div>
                    </div>

                    <div class="ut-vision-bar">
                        <span class="ut-vision-lbl">Vision filter:</span>
                        <div class="ut-vision-pills">
                            ${UT_VISIONS.map((v) => `<button type="button" class="ut-vision-btn" data-ut-vision="${v.id}">${v.label}</button>`).join('')}
                        </div>
                    </div>

                    <div id="utDemoStage" class="ut-demo-stage"></div>
                </div>

                <aside class="ut-controls-col">
                    <h1 class="ut-studio-title">Theme<br>studio</h1>
                    <p class="ut-studio-sub">Generate WCAG-verified light, dark, editor &amp; terminal themes from one brand color.</p>

                    <div class="ut-brand-pill">
                        <button id="utBrandPickBtn" type="button" class="ut-brand-dot-btn" aria-label="Pick brand color">
                            <span id="utBrandDot" class="ut-brand-dot"></span>
                        </button>
                        <input id="utBrandHexInput" type="text" maxlength="7" class="ut-brand-hex" spellcheck="false" autocomplete="off" aria-label="Brand HEX color">
                    </div>

                    <div class="ut-preset-row">
                        ${UT_BRAND_PRESETS.map((hx) => `<button type="button" class="ut-preset-dot" data-ut-preset="${hx}" style="background:${hx};" title="${hx}" aria-label="${hx}"></button>`).join('')}
                    </div>

                    <div class="ut-ctrl-group">
                        <span class="ut-ctrl-label">Neutrals</span>
                        <div class="ut-seg-2" role="tablist" aria-label="Neutral saturation">
                            <button type="button" class="ut-seg-btn" data-ut-neutral="tinted">Tinted</button>
                            <button type="button" class="ut-seg-btn" data-ut-neutral="gray">Pure gray</button>
                        </div>
                    </div>

                    <div class="ut-ctrl-group">
                        <span class="ut-ctrl-label">Corner radius (rem)</span>
                        <div class="ut-seg-5" role="tablist" aria-label="Corner radius">
                            ${UT_RADII.map((rv) => `<button type="button" class="ut-seg-btn" data-ut-radius="${rv}">${rv}</button>`).join('')}
                        </div>
                    </div>

                    <button id="utJumpExportBtn" type="button" class="ut-export-cta">
                        <span>Export 10 formats</span>
                        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 6l4 4 4-4"/>
                        </svg>
                    </button>
                </aside>
            </div>

            <!-- WCAG Contrast Section -->
            <section class="ut-wcag-section" aria-label="WCAG contrast verification">
                <h2 class="ut-section-title">WCAG contrast</h2>
                <div class="ut-wcag-grid">
                    <div class="ut-wcag-col">
                        <h3 class="ut-wcag-sub">Light mode</h3>
                        <div id="utWcagLight" class="ut-wcag-list"></div>
                    </div>
                    <div class="ut-wcag-col">
                        <h3 class="ut-wcag-sub">Dark mode</h3>
                        <div id="utWcagDark" class="ut-wcag-list"></div>
                    </div>
                </div>
            </section>

            <!-- Light and Dark Tokens Card -->
            <section class="ut-tokens-card" aria-label="Light and dark tokens">
                <h2 class="ut-section-title">Light and dark tokens</h2>
                <div id="utTokensGrid" class="ut-tokens-grid"></div>
            </section>

            <!-- Export 10 Developer Ecosystems -->
            <section id="utExportSection" class="ut-export-card" aria-label="Export to 10 Developer Ecosystems">
                <div class="ut-export-head">
                    <div>
                        <h2 class="ut-export-title">Export to 10 Developer Ecosystems</h2>
                        <p class="ut-export-sub">Copy or download production-ready theme configs for web frameworks, Figma, VS Code, terminals, and Neovim.</p>
                    </div>
                    <div class="ut-export-actions">
                        <button id="utCopyCodeBtn" type="button" class="ut-copy-white-btn">Copy code</button>
                        <button id="utDownloadBtn" type="button" class="ut-dl-btn">Download file</button>
                    </div>
                </div>

                <div class="ut-export-tabs">
                    ${UT_EXPORTS.map((ex) => `<button type="button" class="ut-exp-pill" data-ut-exp="${ex.id}">${ex.label}</button>`).join('')}
                </div>

                <pre class="ut-code-box"><code id="utCodeOut"></code></pre>

                <div class="ut-readme-bar">
                    <div class="ut-readme-left">
                        <div class="ut-readme-top">
                            <strong>README Palette Strip</strong>
                            <span id="utReadmeDots" class="ut-readme-dots"></span>
                        </div>
                        <code id="utReadmeCode" class="ut-readme-code"></code>
                    </div>
                    <button id="utCopyReadmeBtn" type="button" class="ut-dl-btn">Copy README Palette Strip</button>
                </div>
            </section>

            <footer class="ut-footer-note">
                <p>Turn any brand HEX into a WCAG-verified Light &amp; Dark mode token system in OKLCH. Preview interactive Workspace, Storefront, Inbox Chat, and Audio Player interfaces with live color-blindness filters and export to shadcn/ui, Tailwind CSS v4 &amp; v3, DaisyUI, MUI, W3C DTCG JSON, VS Code, Ghostty, Alacritty, Kitty, Warp, and Neovim.</p>
            </footer>
        `;

        const showcaseEl = document.getElementById('utShowcase');
        const demoStageEl = document.getElementById('utDemoStage');
        const brandDotEl = document.getElementById('utBrandDot');
        const brandInputEl = document.getElementById('utBrandHexInput');
        const wcagLightEl = document.getElementById('utWcagLight');
        const wcagDarkEl = document.getElementById('utWcagDark');
        const tokensGridEl = document.getElementById('utTokensGrid');
        const codeOutEl = document.getElementById('utCodeOut');
        const readmeDotsEl = document.getElementById('utReadmeDots');
        const readmeCodeEl = document.getElementById('utReadmeCode');
        const pinTopBtn = document.getElementById('utPinTopBtn');
        const pinTopLabel = document.getElementById('utPinTopLabel');
        const recentBtn = document.getElementById('utRecentBtn');
        const recentPopover = document.getElementById('utRecentPopover');
        const recentList = document.getElementById('utRecentList');

        let currentTokens = utGenerateTokens(toolState.themePrimary, toolState.themeNeutral);

        const syncPinBtn = () => {
            const rgb12 = hex8ToRgb12(currentTokens.brand);
            const isP = App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            pinTopBtn.classList.toggle('is-active', isP);
            pinTopLabel.textContent = isP ? 'Pinned' : 'Pin';
        };

        const renderRecentList = () => {
            const list = toolState.themeRecent || [];
            recentList.innerHTML = '';
            if (!list.length) {
                recentList.innerHTML = `<div class="pk-pop-empty">No recent themes yet.</div>`;
                return;
            }
            list.forEach((entry) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ex-recent-item';
                btn.innerHTML = `
                    <span class="ex-recent-name">${entry.brand} · ${entry.neutral === 'gray' ? 'Gray' : 'Tinted'}</span>
                    <span class="ex-recent-dots">${(entry.colors || []).slice(0, 5).map((hx) => `<span class="ex-recent-dot" style="background:${hx};"></span>`).join('')}</span>
                `;
                btn.addEventListener('click', () => {
                    toolState.themePrimary = entry.brand;
                    toolState.themeNeutral = entry.neutral || 'tinted';
                    toolState.themeRadius = entry.radius || '0.5';
                    updateAll(false);
                    recentPopover.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                });
                recentList.appendChild(btn);
            });
        };

        const buildWcagRows = (t) => {
            const pairs = [
                { name: 'Body Text',   fg: t.fg,            bg: t.bg },
                { name: 'Muted Text',  fg: t.mutedFg,       bg: t.bg },
                { name: 'Primary CTA', fg: t.primaryFg,     bg: t.primary },
                { name: 'Secondary',   fg: t.secondaryFg,   bg: t.secondary },
                { name: 'Accent',      fg: t.accentFg,      bg: t.accent },
                { name: 'Destructive', fg: t.destructiveFg, bg: t.destructive }
            ];
            return pairs.map((p) => {
                const r = utRatio(p.fg, p.bg);
                const grade = r >= 7 ? 'AAA' : (r >= 4.5 ? 'AA' : (r >= 3 ? 'AA+' : 'FAIL'));
                const cls = r >= 4.5 ? 'is-pass' : (r >= 3 ? 'is-warn' : 'is-fail');
                return `
                    <button type="button" class="ut-wcag-row" data-ut-contrast="${p.fg.replace('#', '')},${p.bg.replace('#', '')}" title="Open in Contrast Checker">
                        <span class="ut-wcag-aa" style="background:${p.bg};color:${p.fg};border-color:${t.border};">Aa</span>
                        <span class="ut-wcag-name">${p.name}</span>
                        <span class="ut-wcag-ratio">${r.toFixed(2)}:1</span>
                        <span class="ut-wcag-grade ${cls}">${grade}</span>
                        <span class="ut-wcag-arrow" aria-hidden="true">↗</span>
                    </button>
                `;
            }).join('');
        };

        const bindDemoInteractions = () => {
            demoStageEl.querySelectorAll('[data-ut-tfilter]').forEach((b) => {
                b.addEventListener('click', () => {
                    demoState.taskFilter = b.dataset.utTfilter;
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-toggle-task]').forEach((b) => {
                b.addEventListener('click', () => {
                    const id = Number(b.dataset.utToggleTask);
                    const tk = demoState.tasks.find((x) => x.id === id);
                    if (tk) { tk.done = !tk.done; renderDemoStage(); }
                });
            });
            demoStageEl.querySelectorAll('[data-ut-add-task]').forEach((b) => {
                b.addEventListener('click', () => {
                    const nextId = demoState.tasks.length + 1;
                    demoState.tasks.push({ id: nextId, title: `Verify pair #${nextId}`, due: 'Next', done: false, urgent: false });
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-var]').forEach((b) => {
                b.addEventListener('click', () => {
                    demoState.variantIdx = Number(b.dataset.utVar);
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-qty]').forEach((b) => {
                b.addEventListener('click', () => {
                    demoState.qty = Math.max(1, Math.min(9, demoState.qty + Number(b.dataset.utQty)));
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-wish]').forEach((b) => {
                b.addEventListener('click', () => {
                    demoState.wished = !demoState.wished;
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-play]').forEach((b) => {
                b.addEventListener('click', () => {
                    demoState.playing = !demoState.playing;
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-track]').forEach((b) => {
                b.addEventListener('click', () => {
                    demoState.trackIdx = Number(b.dataset.utTrack);
                    demoState.playing = true;
                    renderDemoStage();
                });
            });
            demoStageEl.querySelectorAll('[data-ut-chat-form]').forEach((form) => {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const inp = form.querySelector('[data-ut-chat-input]');
                    const txt = (inp && inp.value.trim()) || '';
                    if (!txt) return;
                    demoState.messages.push({ me: true, text: txt });
                    if (demoState.messages.length > 4) demoState.messages.shift();
                    renderDemoStage();
                });
            });
        };

        const renderDemoStage = () => {
            const mode = toolState.themeMode;
            demoStageEl.className = `ut-demo-stage is-${mode}`;
            const filterCss = toolState.themeVision === 'normal' ? 'none' : `url(#ut-f-${toolState.themeVision})`;
            demoStageEl.style.filter = filterCss;

            if (mode === 'light') {
                demoStageEl.innerHTML = buildUtDemoCardHtml('light', toolState.themeDemo, currentTokens.light, toolState.themeRadius, demoState);
            } else if (mode === 'dark') {
                demoStageEl.innerHTML = buildUtDemoCardHtml('dark', toolState.themeDemo, currentTokens.dark, toolState.themeRadius, demoState);
            } else {
                demoStageEl.innerHTML =
                    buildUtDemoCardHtml('light', toolState.themeDemo, currentTokens.light, toolState.themeRadius, demoState) +
                    buildUtDemoCardHtml('dark', toolState.themeDemo, currentTokens.dark, toolState.themeRadius, demoState);
            }
            bindDemoInteractions();
        };

        const updateAll = (skipInput) => {
            currentTokens = utGenerateTokens(toolState.themePrimary, toolState.themeNeutral);
            const { brand, light: L, dark: D } = currentTokens;

            // Showcase dynamic backdrop gradient matching brand color
            const backdropStart = utOklchToHex(0.46, 0.16, currentTokens.hue);
            const backdropEnd = utOklchToHex(0.68, 0.13, currentTokens.hue + 14);
            showcaseEl.style.background = `linear-gradient(135deg, ${backdropStart} 0%, ${brand} 52%, ${backdropEnd} 100%)`;

            brandDotEl.style.background = brand;
            if (!skipInput) brandInputEl.value = brand;

            mount.querySelectorAll('[data-ut-preset]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utPreset.toUpperCase() === brand.toUpperCase());
            });
            mount.querySelectorAll('[data-ut-demo]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utDemo === toolState.themeDemo);
            });
            mount.querySelectorAll('[data-ut-mode]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utMode === toolState.themeMode);
            });
            mount.querySelectorAll('[data-ut-vision]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utVision === toolState.themeVision);
            });
            mount.querySelectorAll('[data-ut-neutral]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utNeutral === toolState.themeNeutral);
            });
            mount.querySelectorAll('[data-ut-radius]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utRadius === String(toolState.themeRadius));
            });
            mount.querySelectorAll('[data-ut-exp]').forEach((b) => {
                b.classList.toggle('is-active', b.dataset.utExp === toolState.themeExportTab);
            });

            renderDemoStage();

            // WCAG Contrast
            wcagLightEl.innerHTML = buildWcagRows(L);
            wcagDarkEl.innerHTML = buildWcagRows(D);
            mount.querySelectorAll('[data-ut-contrast]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const [fg, bg] = btn.dataset.utContrast.split(',');
                    handlers.onOpenTool('contrast', { fg, bg });
                });
            });

            // 13 Token pairs
            const tokenList = [
                { label: 'Background',  l: L.bg,          d: D.bg },
                { label: 'Surface',     l: L.surface,     d: D.surface },
                { label: 'Foreground',  l: L.fg,          d: D.fg },
                { label: 'Primary',     l: L.primary,     d: D.primary },
                { label: 'Primary FG',  l: L.primaryFg,   d: D.primaryFg },
                { label: 'Secondary',   l: L.secondary,   d: D.secondary },
                { label: 'Muted',       l: L.muted,       d: D.muted },
                { label: 'Muted FG',    l: L.mutedFg,     d: D.mutedFg },
                { label: 'Accent',      l: L.accent,      d: D.accent },
                { label: 'Border',      l: L.border,      d: D.border },
                { label: 'Destructive', l: L.destructive, d: D.destructive },
                { label: 'Success',     l: L.success,     d: D.success },
                { label: 'Warning',     l: L.warning,     d: D.warning }
            ];
            tokensGridEl.innerHTML = tokenList.map((tk) => `
                <div class="ut-tok-card">
                    <div class="ut-tok-name">${tk.label}</div>
                    <div class="ut-tok-pair">
                        <button type="button" class="ut-tok-sw" data-ut-copyhex="${tk.l}" title="Copy Light ${tk.label} (${tk.l})">
                            <span class="ut-tok-box" style="background:${tk.l};"></span>
                            <span class="ut-tok-hex">${tk.l}</span>
                        </button>
                        <button type="button" class="ut-tok-sw" data-ut-copyhex="${tk.d}" title="Copy Dark ${tk.label} (${tk.d})">
                            <span class="ut-tok-box" style="background:${tk.d};"></span>
                            <span class="ut-tok-hex">${tk.d}</span>
                        </button>
                    </div>
                </div>
            `).join('');
            tokensGridEl.querySelectorAll('[data-ut-copyhex]').forEach((btn) => {
                btn.addEventListener('click', () => handlers.onCopy(btn.dataset.utCopyhex, 'HEX'));
            });

            // Export code + README strip
            codeOutEl.textContent = utBuildExport(toolState.themeExportTab, currentTokens, toolState.themeRadius);
            const stripHex = [L.primary, D.primary, L.accent, D.surface, D.bg];
            readmeDotsEl.innerHTML = stripHex.map((hx) => `<span style="background:${hx};"></span>`).join('');
            const slug = stripHex.map((hx) => hx.replace('#', '').toLowerCase()).join('-');
            readmeCodeEl.textContent = `[![Theme Palette](https://lumi-colors.local/badge/${slug}.svg?label=Lumi%20Theme)](https://lumi-colors.local/tools.html?tool=ui-theme&hex=${brand.replace('#', '')})`;
            syncPinBtn();
        };

        // Wire static controls
        document.getElementById('utBackAllTools').addEventListener('click', () => handlers.onOpenTool('all'));
        pinTopBtn.addEventListener('click', () => {
            handlers.onTogglePin(makeBridgeFromHex(currentTokens.brand, null, state));
            syncPinBtn();
        });
        recentBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = recentPopover.classList.toggle('hidden') === false;
            recentBtn.setAttribute('aria-expanded', String(open));
            if (open) renderRecentList();
        });
        document.getElementById('utClearRecentBtn').addEventListener('click', () => {
            toolState.themeRecent = [];
            savePalList(THEME_RECENT_KEY, [], 12);
            renderRecentList();
        });
        const onOutsideUt = (e) => {
            if (!recentPopover.isConnected) {
                document.removeEventListener('click', onOutsideUt);
                return;
            }
            if (!recentPopover.contains(e.target) && !recentBtn.contains(e.target)) {
                recentPopover.classList.add('hidden');
                recentBtn.setAttribute('aria-expanded', 'false');
            }
        };
        document.addEventListener('click', onOutsideUt);

        document.getElementById('utBrandPickBtn').addEventListener('click', (e) => {
            openStudioColorPopover(
                e.currentTarget,
                currentTokens.brand,
                (newHex) => {
                    toolState.themePrimary = newHex.toUpperCase();
                    updateAll(false);
                },
                () => {
                    recordRecent(currentTokens);
                    renderRecentList();
                }
            );
        });
        brandInputEl.addEventListener('input', () => {
            const raw = brandInputEl.value.trim();
            if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
                const rgb = hexToRgb8(raw);
                if (rgb) {
                    toolState.themePrimary = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                    updateAll(true);
                }
            }
        });
        brandInputEl.addEventListener('change', () => {
            const rgb = hexToRgb8(brandInputEl.value.trim());
            if (rgb) {
                toolState.themePrimary = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                updateAll(false);
                recordRecent(currentTokens);
                renderRecentList();
            } else {
                brandInputEl.value = currentTokens.brand;
            }
        });

        mount.querySelectorAll('[data-ut-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themePrimary = b.dataset.utPreset.toUpperCase();
                updateAll(false);
                recordRecent(currentTokens);
                renderRecentList();
            });
        });
        mount.querySelectorAll('[data-ut-demo]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themeDemo = b.dataset.utDemo;
                updateAll(false);
            });
        });
        mount.querySelectorAll('[data-ut-mode]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themeMode = b.dataset.utMode;
                updateAll(false);
            });
        });
        mount.querySelectorAll('[data-ut-vision]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themeVision = b.dataset.utVision;
                updateAll(false);
            });
        });
        mount.querySelectorAll('[data-ut-neutral]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themeNeutral = b.dataset.utNeutral;
                updateAll(false);
                recordRecent(currentTokens);
                renderRecentList();
            });
        });
        mount.querySelectorAll('[data-ut-radius]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themeRadius = b.dataset.utRadius;
                updateAll(false);
            });
        });
        document.getElementById('utJumpExportBtn').addEventListener('click', () => {
            document.getElementById('utExportSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        mount.querySelectorAll('[data-ut-exp]').forEach((b) => {
            b.addEventListener('click', () => {
                toolState.themeExportTab = b.dataset.utExp;
                updateAll(false);
            });
        });
        document.getElementById('utCopyCodeBtn').addEventListener('click', () => {
            const meta = UT_EXPORTS.find((x) => x.id === toolState.themeExportTab) || UT_EXPORTS[0];
            handlers.onCopy(codeOutEl.textContent, meta.label);
        });
        document.getElementById('utDownloadBtn').addEventListener('click', () => {
            const meta = UT_EXPORTS.find((x) => x.id === toolState.themeExportTab) || UT_EXPORTS[0];
            const blob = new Blob([codeOutEl.textContent], { type: meta.mime });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = meta.file;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        });
        document.getElementById('utCopyReadmeBtn').addEventListener('click', () => {
            handlers.onCopy(readmeCodeEl.textContent, 'README Palette Strip');
        });

        updateAll(false);
        renderRecentList();
    }

    // =========================================================================
    // 11. ALL TOOLS HUB
    // =========================================================================
    function renderAllToolsHub(mount, state, handlers) {
        const items = [
            { id: 'ral', cat: 'Browse', icon: ICON_FAN, title: 'RAL Chart', desc: `Browse all ${App.RalTailwind.RAL_ITEMS.length} official European RAL Classic color codes.` },
            { id: 'pt-graphic', cat: 'Browse', icon: ICON_PAINT, title: 'PT Colors', desc: 'PT Graphics (1,762 codes) & PT Fashion & Interiors (2,314 codes).' },
            { id: 'tailwind', cat: 'Browse', icon: ICON_PRISM, title: 'Tailwind Colors', desc: 'All 22 color families × 11 shades (50–950) from Tailwind CSS.' },
            { id: 'flags', cat: 'Browse', icon: ICON_FAN, title: 'Flag Atlas', desc: 'Explore all 195 sovereign national flags on an interactive 3D globe with HEX, RGB, CMYK & live waving mode.' },
            { id: 'palettes', cat: 'Browse', icon: ICON_FAN, title: 'Palette Library', desc: 'Curated palettes for UI, Branding & Editorial design.' },
            { id: 'picker', cat: 'Create', icon: ICON_PRISM, title: 'Color Picker', desc: 'Visual 2D picker with live HEX/RGB/HSL/OKLCH/CMYK conversions & nearest matches.' },
            { id: 'extractor', cat: 'Create', icon: ICON_PAINT, title: 'Image Extractor', desc: 'Extract dominant color palettes directly from any image using Canvas.' },
            { id: 'converter', cat: 'Create', icon: ICON_PRISM, title: 'Color Converter', desc: '10 conversion tools: HEX↔RAL, Paint/PT, RGB, HSL, OKLCH, CMYK.' },
            { id: 'mixer', cat: 'Create', icon: ICON_PAINT, title: 'Color Mixer', desc: 'Mix two colors in OKLCH, sRGB & HSL with live blend ramps.' },
            { id: 'gradient', cat: 'Create', icon: ICON_PRISM, title: 'Gradient Generator', desc: 'Build multi-stop CSS Linear, Radial & Conic gradients.' },
            { id: 'contrast', cat: 'Create', icon: ICON_PRISM, title: 'Contrast Checker', desc: 'Measure text & background contrast under WCAG 2.1 AA/AAA.' },
            { id: 'palette-gen', cat: 'Create', icon: ICON_FAN, title: 'Palette Generator', desc: 'Generate harmonious 5-color palettes with swatch locking & Spacebar shuffle.' },
            { id: 'ui-theme', cat: 'Create', icon: ICON_PAINT, title: 'UI Theme Generator', desc: 'Create Dark/Light UI token themes with live dashboard previews.' }
        ];

        mount.innerHTML = `<div class="converter-cards-grid" id="allToolsHubGrid"></div>`;
        const grid = document.getElementById('allToolsHubGrid');
        items.forEach((it) => {
            const card = document.createElement('div');
            card.className = 'conv-card';
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.innerHTML = `
                <div class="conv-card-icon">${it.icon}</div>
                <div class="conv-card-body">
                    <div class="nearest-ref-cat">${it.cat}</div>
                    <div class="conv-card-title">${it.title}</div>
                    <div class="conv-card-desc">${it.desc}</div>
                </div>
            `;
            card.addEventListener('click', () => {
                if (it.id === 'pt-graphic') handlers.onSwitchCatalogMode('graphic');
                else handlers.onOpenTool(it.id);
            });
            grid.appendChild(card);
        });
    }

    function openConverterMode(convId) {
        toolState.converterId = convId;
    }

    function openRalDetail(num) {
        toolState.ralDetailNum = num || null;
        toolState.ralSceneLight = 0;
        toolState.ralCompareOn = false;
    }

    function openPtSource(src, detailCode) {
        toolState.ptSource = src === 'standard' ? 'standard' : (src === 'coty' ? 'coty' : 'graphic');
        toolState.ptFilter = src === 'coty' ? 'coty' : 'all';
        toolState.ptDetailCode = detailCode || null;
        toolState.ptPage = 1;
    }

    function openPtDetail(codeStr) {
        toolState.ptDetailCode = codeStr || null;
    }

    function openTailwindDetail(token) {
        toolState.twDetailToken = token ? String(token).trim().toLowerCase().replace(/^(bg|text|border)-/, '') : null;
    }

    function getPtSource() {
        return toolState.ptSource;
    }

    function setGradientPreset(colors, angle, blend, type) {
        if (Array.isArray(colors) && colors.length >= 2) {
            const limited = colors.slice(0, 5);
            const denom = Math.max(1, limited.length - 1);
            toolState.gradType = type || 'linear';
            toolState.gradStops = limited.map((c, idx) => ({
                color: String(c).toUpperCase(),
                pos: Math.round((idx / denom) * 100)
            }));
        }
        if (typeof angle === 'number' && Number.isFinite(angle)) {
            toolState.gradAngle = ((Math.round(angle) % 360) + 360) % 360;
        }
        if (blend === 'oklab' || blend === 'oklch' || blend === 'srgb' || blend === 'hsl') {
            toolState.gradBlend = blend;
        }
    }

    function handleArrowShortcut(dir, state, handlers) {
        if (state.mode === 'tool' && state.activeTool === 'ral' && toolState.ralDetailNum) {
            const items = App.RalTailwind.RAL_ITEMS;
            const idx = items.findIndex((x) => x.num === toolState.ralDetailNum);
            if (idx >= 0) {
                const next = items[(idx + dir + items.length) % items.length];
                const nextUrl = App.Routes && App.Routes.getUrlForRalColor
                    ? App.Routes.getUrlForRalColor(next.num)
                    : `standards.html?tab=ral&num=${encodeURIComponent(next.num)}`;
                if (App.Routes && App.Routes.navigate) App.Routes.navigate(nextUrl);
                else global.location.href = nextUrl;
                return true;
            }
        }
        if (state.mode === 'tool' && state.activeTool === 'pt' && toolState.ptDetailCode) {
            const list = toolState.ptSource === 'coty'
                ? App.RalTailwind.PT_COLORS_OF_YEAR
                : (toolState.ptSource === 'standard' ? App.StandardPalette.getFiltered('all') : App.GraphicPalette.getFiltered('all'));
            const idx = list.findIndex((x) => x.code === toolState.ptDetailCode);
            if (idx >= 0) {
                const next = list[(idx + dir + list.length) % list.length];
                const nextUrl = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(next.code, toolState.ptSource)
                    : `pt-colors.html?code=${encodeURIComponent(next.code)}&source=${encodeURIComponent(toolState.ptSource)}`;
                if (App.Routes && App.Routes.navigate) App.Routes.navigate(nextUrl);
                else global.location.href = nextUrl;
                return true;
            }
        }
        if (state.mode === 'tool' && state.activeTool === 'tailwind' && toolState.twDetailToken) {
            const list = App.RalTailwind.TAILWIND_FLAT;
            const idx = list.findIndex((x) => x.token === toolState.twDetailToken);
            if (idx >= 0) {
                const next = list[(idx + dir + list.length) % list.length];
                const nextUrl = App.Routes && App.Routes.getUrlForTailwindColor
                    ? App.Routes.getUrlForTailwindColor(next.token)
                    : `standards.html?tab=tailwind&token=${encodeURIComponent(next.token)}`;
                if (App.Routes && App.Routes.navigate) App.Routes.navigate(nextUrl);
                else global.location.href = nextUrl;
                return true;
            }
        }
        return false;
    }

    function handleSpaceShortcut(state, handlers) {
        if (state.mode === 'tool' && state.activeTool === 'palette-gen') {
            generateNewPalette();
            render(state, handlers);
            return true;
        }
        return false;
    }

    function applyQueryParams(activeTool, params) {
        if (!params || typeof params !== 'object') return;

        if (activeTool === 'ral') {
            if (params.num) openRalDetail(params.num);
            if (params.group) toolState.ralGroup = params.group;
        }
        if (activeTool === 'pt') {
            if (params.source === 'standard' || params.source === 'coty' || params.source === 'graphic') {
                openPtSource(params.source, params.code || null);
            } else if (params.code) {
                toolState.ptDetailCode = params.code;
            }
        }
        if (activeTool === 'tailwind') {
            if (typeof params.q === 'string') toolState.twQuery = params.q;
            if (params.token || params.color) openTailwindDetail(params.token || params.color);
        }
        if (activeTool === 'converter') {
            if (params.mode) {
                toolState.converterId = params.mode;
                toolState.converterPanelOpen = true;
            }
            if (params.hex) syncConverterFromHex(params.hex);
        }
        if (activeTool === 'hex-to-rgb' || activeTool === 'rgb-to-hex') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else if (params.rgb) {
                const m = String(params.rgb).match(/(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/);
                if (m) {
                    const cl = (v) => Math.min(255, Math.max(0, Number(v)));
                    syncConverterFromHex(rgb8ToHex(cl(m[1]), cl(m[2]), cl(m[3])));
                }
            } else if (activeTool === 'rgb-to-hex') {
                syncConverterFromHex('#FF4821');
            }
        }
        if (activeTool === 'hex-to-hsl' || activeTool === 'hsl-to-hex') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else if (params.hsl) {
                const m = String(params.hsl).match(/(\d{1,3}(?:\.\d+)?)[\s,]+(\d{1,3}(?:\.\d+)?)%?[\s,]+(\d{1,3}(?:\.\d+)?)%?/);
                if (m) {
                    const h = ((Math.round(Number(m[1])) % 360) + 360) % 360;
                    const s = Math.min(100, Math.max(0, Math.round(Number(m[2]))));
                    const l = Math.min(100, Math.max(0, Math.round(Number(m[3]))));
                    const rgb12 = hslToRgb12(h, s / 100, l / 100);
                    syncConverterFromHex(rgb8ToHex(Math.round((rgb12.r12 / 4095) * 255), Math.round((rgb12.g12 / 4095) * 255), Math.round((rgb12.b12 / 4095) * 255)));
                    toolState.converterHsl = { h, s, l };
                }
            } else {
                syncConverterFromHex(activeTool === 'hsl-to-hex' ? '#8B5CF6' : '#5D5D7E');
            }
        }
        if (activeTool === 'hex-to-oklch' || activeTool === 'oklch-to-hex') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else if (params.oklch) {
                const m = String(params.oklch).match(/(\d+(?:\.\d+)?)\s*(%)?[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/);
                if (m) {
                    let L = Number(m[1]);
                    if (m[2] === '%' || L > 1) L = L / 100;
                    L = Math.min(1, Math.max(0, Number(L.toFixed(3))));
                    const C = Math.min(0.4, Math.max(0, Number(Number(m[3]).toFixed(3))));
                    const H = Number((((Number(m[4]) % 360) + 360) % 360).toFixed(1));
                    const rgb = oklchToSrgb(L, C, H);
                    syncConverterFromHex(rgb8ToHex(Math.min(255, Math.max(0, Math.round(rgb.r * 255))), Math.min(255, Math.max(0, Math.round(rgb.g * 255))), Math.min(255, Math.max(0, Math.round(rgb.b * 255)))));
                    toolState.converterOklch = { L, C, H };
                }
            } else {
                syncConverterFromHex(activeTool === 'oklch-to-hex' ? '#EC4899' : '#10B981');
            }
        }
        if (activeTool === 'hex-to-cmyk' || activeTool === 'cmyk-to-hex') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else if (params.cmyk) {
                const m = String(params.cmyk).match(/(\d{1,3})\s*%?[\s,]+(\d{1,3})\s*%?[\s,]+(\d{1,3})\s*%?[\s,]+(\d{1,3})\s*%?/);
                if (m) {
                    const cl = (v) => Math.min(100, Math.max(0, Math.round(Number(v))));
                    const c = cl(m[1]), mm = cl(m[2]), y = cl(m[3]), k = cl(m[4]);
                    const rgb = cmykToRgb8(c, mm, y, k);
                    syncConverterFromHex(rgb8ToHex(rgb.r, rgb.g, rgb.b));
                    toolState.converterCmyk = { c, m: mm, y, k };
                }
            } else {
                syncConverterFromHex(activeTool === 'cmyk-to-hex' ? '#06B6D4' : '#000000');
            }
        }
        if (activeTool === 'hex-to-ral') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else {
                syncConverterFromHex('#30AC62');
            }
        }
        if (activeTool === 'hex-to-pantone' || activeTool === 'hex-to-pt') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else {
                syncConverterFromHex('#30AC62');
            }
        }
        if (activeTool === 'hex-to-tailwind' || activeTool === 'hex-to-tw') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else {
                syncConverterFromHex('#FF4821');
            }
        }
        if (activeTool === 'hex-to-paint' || activeTool === 'paint-match') {
            if (params.hex) {
                syncConverterFromHex(params.hex);
            } else {
                syncConverterFromHex('#FF4821');
            }
        }
        if (activeTool === 'picker' && params.hex) {
            const rgb = hexToRgb8(params.hex);
            if (rgb) {
                toolState.pickerHex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            }
        }
        if (activeTool === 'gradient') {
            if (params.stops) {
                const cols = params.stops
                    .split(',')
                    .map((s) => (s.startsWith('#') ? s : `#${s}`))
                    .filter((s) => Boolean(hexToRgb8(s)));
                if (cols.length >= 2) {
                    setGradientPreset(cols, params.angle ? Number(params.angle) : undefined);
                }
            } else if (params.angle) {
                setGradientPreset(null, Number(params.angle));
            }
        }
        if (activeTool === 'contrast') {
            if (params.fg && hexToRgb8(params.fg)) {
                const rgb = hexToRgb8(params.fg);
                toolState.contrastFg = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            }
            if (params.bg && hexToRgb8(params.bg)) {
                const rgb = hexToRgb8(params.bg);
                toolState.contrastBg = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            }
        }
        if (activeTool === 'ui-theme' && params.hex) {
            const rgb = hexToRgb8(params.hex);
            if (rgb) {
                toolState.themePrimary = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            }
        }
        if (activeTool === 'mixer') {
            if (params.a && hexToRgb8(params.a)) {
                const ra = hexToRgb8(params.a);
                toolState.mixerA = rgb8ToHex(ra.r, ra.g, ra.b);
            }
            if (params.b && hexToRgb8(params.b)) {
                const rb = hexToRgb8(params.b);
                toolState.mixerB = rgb8ToHex(rb.r, rb.g, rb.b);
            }
            if (params.ratio !== undefined) {
                const n = Number(params.ratio);
                if (!Number.isNaN(n)) toolState.mixerRatio = Math.min(100, Math.max(0, Math.round(n)));
            }
            if (params.space === 'oklch' || params.space === 'srgb' || params.space === 'hsl') {
                toolState.mixerSpace = params.space;
            }
        }
        if (activeTool === 'palette-gen' && params.colors) {
            const parsed = String(params.colors)
                .split(',')
                .map((s) => (s.trim().startsWith('#') ? s.trim() : `#${s.trim()}`))
                .map((s) => {
                    const rgb = hexToRgb8(s);
                    return rgb ? rgb8ToHex(rgb.r, rgb.g, rgb.b) : null;
                })
                .filter(Boolean);
            if (parsed.length >= 2) {
                toolState.palSlots = parsed.slice(0, 10).map((hx) => ({ hex: hx, locked: false }));
            }
        } else if (activeTool === 'palette-gen' && params.seed) {
            const rgb = hexToRgb8(params.seed);
            if (rgb) {
                const seedHex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                const hsv = rgb8ToHsv(rgb.r, rgb.g, rgb.b);
                const mk = (hh, ss, vv) => {
                    const rr = hsvToRgb8(hh, ss, vv);
                    return rgb8ToHex(rr.r, rr.g, rr.b);
                };
                const h = Math.round(hsv.h);
                toolState.palSlots = [
                    { hex: seedHex, locked: true },
                    { hex: mk((h + 30) % 360, Math.min(1, hsv.s * 0.9), Math.min(1, hsv.v * 0.96)), locked: false },
                    { hex: mk((h + 180) % 360, Math.max(0.35, hsv.s * 0.85), Math.max(0.45, hsv.v * 0.92)), locked: false },
                    { hex: mk((h + 210) % 360, Math.max(0.3, hsv.s * 0.7), Math.min(1, hsv.v * 0.85)), locked: false },
                    { hex: mk((h + 330) % 360, Math.max(0.25, hsv.s * 0.65), Math.min(1, hsv.v * 0.95)), locked: false }
                ];
            }
        }
    }

    App.ToolsSuite = {
        render,
        openConverterMode,
        openRalDetail,
        openPtSource,
        openPtDetail,
        openTailwindDetail,
        getPtSource,
        setGradientPreset,
        applyQueryParams,
        handleArrowShortcut,
        handleSpaceShortcut,
        openColorPopover: openStudioColorPopover,
        closeColorPopover: closeStudioColorPopover
    };
})(window);
