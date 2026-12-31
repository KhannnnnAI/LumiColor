(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const PINS_STORAGE_KEY = 'lumi_alltools_pins_v2';
    const RECENT_STORAGE_KEY = 'lumi_alltools_recent_v1';
    const START_COLOR_KEY = 'lumi_alltools_start_color_v1';
    const MAX_QUICK_PINS = 6;

    const DEFAULT_PINS = [
        'picker',
        'color-wheel',
        'extractor',
        'palette-gen',
        'mesh-gradient',
        'contrast'
    ];

    // Inline 3D-style SVG fallbacks for the 2 tools whose WebP images will be added later
    const SVG_MIXER_FALLBACK = `
        <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="xmTube" x1="18" y1="14" x2="62" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#D4D4DC"/>
                    <stop offset="35%" stop-color="#9CA3AF"/>
                    <stop offset="70%" stop-color="#52525B"/>
                    <stop offset="100%" stop-color="#27272A"/>
                </linearGradient>
                <linearGradient id="xmLabel" x1="28" y1="22" x2="54" y2="48" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#6EE7B7"/>
                    <stop offset="100%" stop-color="#10B981"/>
                </linearGradient>
                <linearGradient id="xmBlob" x1="12" y1="54" x2="40" y2="72" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#C084FC"/>
                    <stop offset="55%" stop-color="#6366F1"/>
                    <stop offset="100%" stop-color="#22D3EE"/>
                </linearGradient>
            </defs>
            <path d="M13 61c3-6 11-9 18-5 4 2 7 7 3 11-5 5-17 4-21-1-2-2-1-4 0-5z" fill="url(#xmBlob)"/>
            <g transform="rotate(-42 44 36)">
                <rect x="26" y="14" width="36" height="44" rx="7" fill="url(#xmTube)"/>
                <rect x="30" y="21" width="28" height="26" rx="4" fill="url(#xmLabel)"/>
                <rect x="23" y="8" width="42" height="8" rx="2.5" fill="#E4E4E7"/>
                <path d="M36 58h16l-3 10H39l-3-10z" fill="#A1A1AA"/>
            </g>
        </svg>`;

    const SVG_UITHEME_FALLBACK = `
        <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="xuWin" x1="10" y1="14" x2="70" y2="66" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#F5F3FF"/>
                    <stop offset="50%" stop-color="#DDD6FE"/>
                    <stop offset="100%" stop-color="#C4B5FD"/>
                </linearGradient>
                <linearGradient id="xuBar" x1="10" y1="14" x2="70" y2="28" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#EDE9FE"/>
                    <stop offset="100%" stop-color="#C4B5FD"/>
                </linearGradient>
            </defs>
            <rect x="10" y="16" width="60" height="48" rx="12" fill="url(#xuWin)" stroke="#A78BFA" stroke-width="1.5"/>
            <path d="M10 28a12 12 0 0 1 12-12h36a12 12 0 0 1 12 12v2H10v-2z" fill="url(#xuBar)"/>
            <circle cx="20" cy="23" r="2.6" fill="#F472B6"/>
            <circle cx="28" cy="23" r="2.6" fill="#FBBF24"/>
            <circle cx="36" cy="23" r="2.6" fill="#34D399"/>
            <rect x="18" y="36" width="22" height="20" rx="5" fill="#FFFFFF" fill-opacity="0.72"/>
            <rect x="44" y="36" width="18" height="5.5" rx="2.75" fill="#34D399"/>
            <rect x="44" y="44" width="18" height="5.5" rx="2.75" fill="#38BDF8"/>
            <rect x="44" y="52" width="18" height="5.5" rx="2.75" fill="#A855F7"/>
        </svg>`;

    const BOOKMARK_SVG = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>
        </svg>`;

    const SEARCH_SVG = `
        <svg class="at-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7.5"/>
            <path d="M20 20l-3.8-3.8"/>
        </svg>`;

    const CHEVRON_SVG = `
        <svg class="at-start-chevron" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 6l4 4 4-4"/>
        </svg>`;

    // All 29 tools (exact screenshot order, excluding UI visualizer, Vision simulator, APCA contrast, Color vision test, Print check)
    // Note: For 'mixer' and 'ui-theme', set img to 'assets/tools/<your-file>.webp' once you add those 2 images.
    const ALL_TOOLS = [
        {
            id: 'picker',
            title: 'Color picker',
            desc: 'Interactive 2D saturation/brightness picker with EyeDropper and live conversions.',
            cats: ['pick'],
            img: 'assets/tools/picker.DlJ8rfOe.webp',
            colorParam: 'hex'
        },
        {
            id: 'color-wheel',
            title: 'Color wheel',
            desc: 'Interactive HSL color wheel for complementary, analogous, triadic, and tetradic harmonies.',
            cats: ['pick', 'create'],
            img: 'assets/tools/wheel.BJG1eDnz.webp',
            colorParam: 'hex'
        },
        {
            id: 'mixer',
            title: 'Color mixer',
            desc: 'Blend two colors in OKLCH, sRGB, or HSL with adjustable mix ratio and step ramps.',
            cats: ['create'],
            img: 'assets/tools/mixer.C0w8zhWw.webp',
            colorParam: 'a'
        },
        {
            id: 'extractor',
            title: 'Image extractor',
            desc: 'Sample exact pixels with a live loupe or extract dominant palettes with closest Tailwind & Pantone matches.',
            cats: ['pick'],
            img: 'assets/tools/extract.BpPwg0L3.webp',
            colorParam: null
        },
        {
            id: 'hue-test',
            title: 'Hue test',
            desc: 'Farnsworth-Munsell style color arrangement challenge to test your color vision and get a Color IQ score.',
            cats: ['play'],
            img: 'assets/tools/hue-test.1j6PDZhs.webp',
            colorParam: null
        },
        {
            id: 'seasonal-analysis',
            title: 'Seasonal analysis',
            desc: 'Discover your 12-season color palette (Soft Autumn, Deep Winter, Light Spring, and more).',
            cats: ['play', 'match'],
            img: 'assets/tools/color-analysis.Di5aWKJL.webp',
            colorParam: null
        },
        {
            id: 'palette-gen',
            title: 'Palette generator',
            desc: 'Generate, lock, reorder, share, and export harmonious multi-color palettes.',
            cats: ['create'],
            img: 'assets/tools/palette.B73wU8Dt.webp',
            colorParam: 'seed'
        },
        {
            id: 'contrast',
            title: 'Contrast checker',
            desc: 'Test foreground/background pairs with WCAG AA/AAA, APCA Lc, 1-click OKLCH Auto-Fix, and embeddable badges.',
            cats: ['check'],
            img: 'assets/tools/contrast.xiiPhNOz.webp',
            colorParam: 'bg'
        },
        {
            id: 'ui-theme',
            title: 'UI theme',
            desc: 'Generate WCAG-verified light & dark themes for shadcn/ui (OKLCH/HSL), Tailwind v4, and W3C Design Tokens.',
            cats: ['design', 'create'],
            img: 'assets/tools/theme-generator.BAaXfuJy.webp',
            colorParam: 'hex'
        },
        {
            id: 'chart-scales',
            title: 'Chart scales',
            desc: 'Build colorblind-safe sequential, diverging, and categorical OKLCH chart scales with live CVD audits.',
            cats: ['design', 'create'],
            img: 'assets/tools/scale-generator.DtQ-EjO5.webp',
            colorParam: 'hex'
        },
        {
            id: 'css-filters',
            title: 'CSS filters',
            desc: 'Convert any HEX color into a CSS filter chain to recolor black SVG icons and monochrome PNGs.',
            cats: ['design', 'convert'],
            img: 'assets/tools/css-filter-generator.BEGtCcrn.webp',
            colorParam: 'hex'
        },
        {
            id: 'color-names',
            title: 'Color names',
            desc: 'Find the closest name for any HEX across CSS, Real-World, Tailwind, Pantone, RAL, and Crayola registries.',
            cats: ['match', 'pick'],
            img: 'assets/tools/name-that-color.m__9bJEm.webp',
            colorParam: 'hex'
        },
        {
            id: 'palette-checker',
            title: 'Palette checker',
            desc: 'Audit every foreground and background pair in a full palette with auto-fix suggestions.',
            cats: ['check'],
            img: 'assets/tools/palette-checker.CbZ6ABfv.webp',
            colorParam: 'hex'
        },
        {
            id: 'tailwind-scale',
            title: 'Tailwind scale',
            desc: 'Generate perceptually ordered OKLCH 50–950 scales and Tailwind v4 @theme variables.',
            cats: ['design', 'create'],
            img: 'assets/tools/tailwind.056KGlCv.webp',
            colorParam: 'hex'
        },
        {
            id: 'gradient',
            title: 'Gradient',
            desc: 'Build linear, radial, and conic gradients with live preview and copy-ready CSS.',
            cats: ['create', 'design'],
            img: 'assets/tools/gradient.B5BrG1af.webp',
            colorParam: 'stops'
        },
        {
            id: 'mesh-gradient',
            title: 'Mesh gradient',
            desc: 'Compose layered, organic multi-point gradients for expressive backgrounds.',
            cats: ['create', 'design'],
            img: 'assets/tools/mesh.BkknxJ6G.webp',
            colorParam: 'hex'
        },
        {
            id: 'converter',
            title: 'Color converter',
            desc: 'Convert any color simultaneously into HEX, RGB, HSL, HWB, CMYK, OKLab, and OKLCH.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-tailwind',
            title: 'HEX to Tailwind',
            desc: 'Find the closest official Tailwind CSS class via OKLab.',
            cats: ['match', 'convert'],
            img: 'assets/tools/tailwind.056KGlCv.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-pantone',
            title: 'HEX to Pantone',
            desc: 'Match any hex code to the closest PMS Solid Coated code.',
            cats: ['match', 'convert'],
            img: 'assets/tools/hex-to-pantone.D022M99x.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-ral',
            title: 'HEX to RAL',
            desc: 'Match any hex code to the closest European RAL Classic paint code.',
            cats: ['match', 'convert'],
            img: 'assets/tools/palette.B73wU8Dt.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-paint',
            title: 'HEX to Paint',
            desc: 'Match any HEX to Dulux, KOVA, MyKolor, JYMEC, Nippon & Expo paint swatches.',
            cats: ['match', 'convert'],
            img: 'assets/tools/hex-to-paint.DkaKllj1.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-rgb',
            title: 'HEX to RGB',
            desc: 'Convert 6-digit or 3-digit hex to RGB channels.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'rgb-to-hex',
            title: 'RGB to HEX',
            desc: 'Convert RGB red, green, blue values to CSS HEX.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-hsl',
            title: 'HEX to HSL',
            desc: 'Convert HEX into hue, saturation, and lightness.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'hsl-to-hex',
            title: 'HSL to HEX',
            desc: 'Convert HSL coordinates back to exact HEX.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-oklch',
            title: 'HEX to OKLCH',
            desc: 'Convert sRGB HEX to modern perceptual CSS OKLCH.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'oklch-to-hex',
            title: 'OKLCH to HEX',
            desc: 'Convert OKLCH lightness, chroma, and hue to HEX.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'hex-to-cmyk',
            title: 'HEX to CMYK',
            desc: 'Estimate CMYK ink mixes from screen HEX values.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        },
        {
            id: 'cmyk-to-hex',
            title: 'CMYK to HEX',
            desc: 'Preview approximate sRGB HEX from CMYK percentages.',
            cats: ['convert'],
            img: 'assets/tools/convert.BqMpz3pw.webp',
            colorParam: 'hex'
        }
    ];

    const FILTER_TABS = [
        { id: 'all', label: 'All tools' },
        { id: 'create', label: 'Create' },
        { id: 'pick', label: 'Pick' },
        { id: 'design', label: 'Design' },
        { id: 'check', label: 'Check' },
        { id: 'play', label: 'Play' },
        { id: 'convert', label: 'Convert' },
        { id: 'match', label: 'Match' },
        { id: 'recent', label: 'Recent' }
    ];

    const START_COLOR_PRESETS = [
        '#FF3B30', '#FF6B2B', '#FFCC00', '#34C759',
        '#00C7BE', '#3B82F6', '#6366F1', '#A855F7',
        '#EC4899', '#F43F5E', '#10B981', '#0EA5E9',
        '#F59E0B', '#84CC16', '#18181B', '#F4F4F5'
    ];

    const validIds = new Set(ALL_TOOLS.map((t) => t.id));

    const hubState = {
        category: 'all',
        query: '',
        pins: loadPins(),
        recent: loadRecent(),
        startColor: loadStartColor()
    };

    function loadPins() {
        try {
            const raw = global.localStorage.getItem(PINS_STORAGE_KEY);
            if (!raw) return DEFAULT_PINS.slice();
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                return parsed.filter((id) => validIds.has(id)).slice(0, MAX_QUICK_PINS);
            }
        } catch (err) { /* ignore */ }
        return DEFAULT_PINS.slice();
    }

    function savePins() {
        try {
            global.localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(hubState.pins));
        } catch (err) { /* ignore */ }
    }

    function loadRecent() {
        try {
            const raw = global.localStorage.getItem(RECENT_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) {
                return parsed.filter((id) => validIds.has(id)).slice(0, 12);
            }
        } catch (err) { /* ignore */ }
        return [];
    }

    function recordRecentTool(toolId) {
        if (!validIds.has(toolId)) return;
        hubState.recent = [toolId].concat(hubState.recent.filter((id) => id !== toolId)).slice(0, 12);
        try {
            global.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(hubState.recent));
        } catch (err) { /* ignore */ }
    }

    function loadStartColor() {
        try {
            const raw = global.localStorage.getItem(START_COLOR_KEY);
            if (raw && /^#[0-9A-Fa-f]{6}$/.test(raw)) return raw.toUpperCase();
        } catch (err) { /* ignore */ }
        return '';
    }

    function saveStartColor(hex) {
        hubState.startColor = hex ? hex.toUpperCase() : '';
        try {
            if (hubState.startColor) global.localStorage.setItem(START_COLOR_KEY, hubState.startColor);
            else global.localStorage.removeItem(START_COLOR_KEY);
        } catch (err) { /* ignore */ }
    }

    function renderIconMarkup(tool, sizePx) {
        if (tool.img) {
            return `<img src="${tool.img}" alt="${tool.title}" width="${sizePx}" height="${sizePx}" loading="lazy" decoding="async">`;
        }
        return tool.svgFallback || '';
    }

    function normalizeHex(raw) {
        const clean = String(raw || '').trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
            return '#' + (clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]).toUpperCase();
        }
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
            return '#' + clean.toUpperCase();
        }
        return null;
    }

    function launchTool(tool, handlers) {
        recordRecentTool(tool.id);
        let params = null;
        if (hubState.startColor && tool.colorParam) {
            const bare = hubState.startColor.replace(/^#/, '');
            if (tool.colorParam === 'stops') {
                // Build a 3-stop harmonious gradient seeded with the starting color
                params = { stops: `${bare},7C3AED,F43F5E` };
            } else {
                params = { [tool.colorParam]: bare };
            }
        }
        handlers.onOpenTool(tool.id, params);
    }

    function renderAllToolsHub(mount, state, handlers) {
        mount.innerHTML = `
            <div class="at-hero-head">
                <h1 class="at-hero-title">Color tools</h1>
                <div class="at-start-color-wrap">
                    <button id="atStartColorBtn" type="button" class="at-start-color-btn ${hubState.startColor ? 'has-color' : ''}" aria-expanded="false" aria-haspopup="true">
                        <span id="atStartDot" class="at-wheel-dot ${hubState.startColor ? 'is-solid' : ''}" ${hubState.startColor ? `style="background:${hubState.startColor};"` : ''} aria-hidden="true"></span>
                        <span id="atStartLabel">${hubState.startColor ? `Start: ${hubState.startColor}` : 'Start with a color'}</span>
                        ${CHEVRON_SVG}
                    </button>

                    <div id="atColorPopover" class="at-color-popover hidden" role="dialog" aria-label="Start with a color">
                        <div class="at-pop-head">
                            <span class="at-pop-title">Start with a color</span>
                            <button id="atClearStartBtn" type="button" class="at-pop-clear">Clear</button>
                        </div>
                        <p class="at-pop-desc">Pick a color to pre-fill any compatible tool when you open it.</p>
                        <div class="at-pop-input-row">
                            <button type="button" class="at-pop-swatch-wrap" id="atPopSwatchWrap" style="background:${hubState.startColor || '#3B82F6'};" aria-label="Pick starting color" title="Pick starting color"></button>
                            <input id="atPopHexInput" type="text" class="at-pop-hex" value="${hubState.startColor || '#3B82F6'}" placeholder="#3B82F6" spellcheck="false" autocomplete="off">
                            <button id="atPopApplyBtn" type="button" class="at-pop-apply">Use</button>
                        </div>
                        <div class="at-pop-presets">
                            ${START_COLOR_PRESETS.map((hx) => `<button type="button" class="at-pop-preset" data-preset-hex="${hx}" style="background:${hx};" title="${hx}" aria-label="Select ${hx}"></button>`).join('')}
                        </div>
                    </div>
                </div>
            </div>

            <div id="atQuickShelf" class="at-quick-shelf" aria-label="Quick access pinned tools"></div>

            <div class="at-filter-bar">
                <div id="atCatPills" class="at-cat-pills" role="tablist" aria-label="Filter tools by category">
                    ${FILTER_TABS.map((tab) => `
                        <button type="button" class="at-cat-pill ${hubState.category === tab.id ? 'active' : ''}" role="tab" aria-selected="${hubState.category === tab.id}" data-cat="${tab.id}">
                            ${tab.label}
                        </button>
                    `).join('')}
                </div>

                <div class="at-search-box">
                    ${SEARCH_SVG}
                    <input id="atSearchInput" type="text" class="at-search-input" value="${hubState.query}" placeholder="Search ${ALL_TOOLS.length} tools" autocomplete="off" aria-label="Search ${ALL_TOOLS.length} tools">
                    <button id="atSearchClear" type="button" class="at-search-clear ${hubState.query ? '' : 'hidden'}" aria-label="Clear search">✕</button>
                </div>
            </div>

            <p class="at-pin-note">Pin a tool to keep it in quick access.</p>

            <div id="atToolsGrid" class="at-tools-grid" aria-label="Color tools directory"></div>
        `;

        const quickShelf = document.getElementById('atQuickShelf');
        const toolsGrid = document.getElementById('atToolsGrid');
        const searchInput = document.getElementById('atSearchInput');
        const searchClear = document.getElementById('atSearchClear');
        const startBtn = document.getElementById('atStartColorBtn');
        const startDot = document.getElementById('atStartDot');
        const startLabel = document.getElementById('atStartLabel');
        const colorPop = document.getElementById('atColorPopover');
        const popSwatchWrap = document.getElementById('atPopSwatchWrap');
        const popHex = document.getElementById('atPopHexInput');

        const syncStartColorUi = () => {
            if (hubState.startColor) {
                startBtn.classList.add('has-color');
                startDot.classList.add('is-solid');
                startDot.style.background = hubState.startColor;
                startLabel.textContent = `Start: ${hubState.startColor}`;
                popSwatchWrap.style.background = hubState.startColor;
                popHex.value = hubState.startColor;
            } else {
                startBtn.classList.remove('has-color');
                startDot.classList.remove('is-solid');
                startDot.style.background = '';
                startLabel.textContent = 'Start with a color';
            }
        };

        const renderQuickShelf = () => {
            quickShelf.innerHTML = '';
            const pinnedTools = hubState.pins
                .map((id) => ALL_TOOLS.find((t) => t.id === id))
                .filter(Boolean);

            if (!pinnedTools.length) {
                quickShelf.innerHTML = `<div class="at-quick-empty">No tools pinned yet. Click the bookmark icon on any tool below to pin it to quick access.</div>`;
                return;
            }

            pinnedTools.forEach((tool) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'at-quick-item';
                btn.innerHTML = `
                    <span class="at-quick-icon-wrap">${renderIconMarkup(tool, 240)}</span>
                    <span class="at-quick-label">${tool.title}</span>
                `;
                btn.addEventListener('click', () => launchTool(tool, handlers));
                quickShelf.appendChild(btn);
            });
        };

        const renderToolsGrid = () => {
            const q = String(hubState.query || '').trim().toLowerCase();
            let list = ALL_TOOLS.slice();

            if (hubState.category === 'recent') {
                list = hubState.recent
                    .map((id) => ALL_TOOLS.find((t) => t.id === id))
                    .filter(Boolean);
            } else if (hubState.category !== 'all') {
                list = list.filter((t) => t.cats.includes(hubState.category));
            }

            if (q) {
                list = list.filter((t) =>
                    t.title.toLowerCase().includes(q) ||
                    t.desc.toLowerCase().includes(q) ||
                    t.cats.some((c) => c.includes(q))
                );
            }

            toolsGrid.innerHTML = '';

            if (!list.length) {
                const isRecentEmpty = hubState.category === 'recent' && !q;
                toolsGrid.innerHTML = `
                    <div class="at-empty-state">
                        <div>${isRecentEmpty ? 'No tools opened yet. Open any tool and it will appear here.' : `No tools match "${hubState.query}".`}</div>
                        <button id="atResetFiltersBtn" type="button">Show all ${ALL_TOOLS.length} tools</button>
                    </div>
                `;
                const resetBtn = document.getElementById('atResetFiltersBtn');
                if (resetBtn) {
                    resetBtn.addEventListener('click', () => {
                        hubState.category = 'all';
                        hubState.query = '';
                        searchInput.value = '';
                        searchClear.classList.add('hidden');
                        syncCatTabs();
                        renderToolsGrid();
                    });
                }
                return;
            }

            list.forEach((tool) => {
                const isPinned = hubState.pins.includes(tool.id);
                const card = document.createElement('div');
                card.className = 'at-tool-card';
                card.setAttribute('role', 'button');
                card.setAttribute('tabindex', '0');
                card.innerHTML = `
                    <div class="at-tool-icon">${renderIconMarkup(tool, 108)}</div>
                    <div class="at-tool-body">
                        <div class="at-tool-title">${tool.title}</div>
                        <div class="at-tool-desc">${tool.desc}</div>
                    </div>
                    <button type="button" class="at-pin-btn ${isPinned ? 'is-pinned' : ''}" title="${isPinned ? 'Unpin from quick access' : 'Pin to quick access'}" aria-label="${isPinned ? `Unpin ${tool.title}` : `Pin ${tool.title}`}" aria-pressed="${isPinned}">
                        ${BOOKMARK_SVG}
                    </button>
                `;

                const pinBtn = card.querySelector('.at-pin-btn');
                pinBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const idx = hubState.pins.indexOf(tool.id);
                    if (idx >= 0) {
                        hubState.pins.splice(idx, 1);
                        savePins();
                        if (App.UI && App.UI.showToast) App.UI.showToast(`Unpinned ${tool.title}`);
                    } else {
                        if (hubState.pins.length >= MAX_QUICK_PINS) {
                            hubState.pins.shift();
                        }
                        hubState.pins.push(tool.id);
                        savePins();
                        if (App.UI && App.UI.showToast) App.UI.showToast(`Pinned ${tool.title} to quick access`);
                    }
                    renderQuickShelf();
                    renderToolsGrid();
                });

                card.addEventListener('click', () => launchTool(tool, handlers));
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        launchTool(tool, handlers);
                    }
                });

                toolsGrid.appendChild(card);
            });
        };

        const syncCatTabs = () => {
            mount.querySelectorAll('[data-cat]').forEach((btn) => {
                const active = btn.dataset.cat === hubState.category;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-selected', String(active));
            });
        };

        mount.querySelectorAll('[data-cat]').forEach((btn) => {
            btn.addEventListener('click', () => {
                hubState.category = btn.dataset.cat;
                syncCatTabs();
                renderToolsGrid();
            });
        });

        searchInput.addEventListener('input', () => {
            hubState.query = searchInput.value;
            searchClear.classList.toggle('hidden', !hubState.query);
            renderToolsGrid();
        });

        searchClear.addEventListener('click', () => {
            hubState.query = '';
            searchInput.value = '';
            searchClear.classList.add('hidden');
            searchInput.focus();
            renderToolsGrid();
        });

        // Start-with-a-color dropdown
        const closePopover = () => {
            colorPop.classList.add('hidden');
            startBtn.setAttribute('aria-expanded', 'false');
        };

        startBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = !colorPop.classList.contains('hidden');
            if (isOpen) closePopover();
            else {
                colorPop.classList.remove('hidden');
                startBtn.setAttribute('aria-expanded', 'true');
            }
        });

        popSwatchWrap.addEventListener('click', (e) => {
            e.stopPropagation();
            if (App.ToolsSuite && App.ToolsSuite.openColorPopover) {
                App.ToolsSuite.openColorPopover(
                    popSwatchWrap,
                    hubState.startColor || normalizeHex(popHex.value) || '#3B82F6',
                    (hx) => {
                        const up = hx.toUpperCase();
                        popHex.value = up;
                        popSwatchWrap.style.background = up;
                        saveStartColor(up);
                        syncStartColorUi();
                    }
                );
            }
        });

        document.getElementById('atPopApplyBtn').addEventListener('click', () => {
            const norm = normalizeHex(popHex.value);
            if (norm) {
                saveStartColor(norm);
                syncStartColorUi();
                closePopover();
                if (App.UI && App.UI.showToast) App.UI.showToast(`Starting color set to ${norm}`);
            } else if (App.UI && App.UI.showToast) {
                App.UI.showToast('Please enter a valid HEX code (e.g. #3B82F6)', true);
            }
        });

        popHex.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('atPopApplyBtn').click();
            }
        });

        document.getElementById('atClearStartBtn').addEventListener('click', () => {
            saveStartColor('');
            syncStartColorUi();
            closePopover();
        });

        mount.querySelectorAll('[data-preset-hex]').forEach((btn) => {
            btn.addEventListener('click', () => {
                saveStartColor(btn.dataset.presetHex);
                syncStartColorUi();
                closePopover();
            });
        });

        document.addEventListener('click', (e) => {
            if (e.target && e.target.closest && e.target.closest('.scp-popover')) return;
            if (!colorPop.classList.contains('hidden') && !colorPop.contains(e.target) && !startBtn.contains(e.target)) {
                closePopover();
            }
        });

        renderQuickShelf();
        renderToolsGrid();
    }

    App.ToolsHub = {
        ALL_TOOLS,
        recordRecentTool,
        renderAllToolsHub
    };
})(window);
