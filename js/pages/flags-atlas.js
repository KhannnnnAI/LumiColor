(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const COLOR_FILTERS = [
        { id: 'red', label: 'Red', hex: '#E11D48' },
        { id: 'orange', label: 'Orange', hex: '#F97316' },
        { id: 'yellow', label: 'Yellow', hex: '#FACC15' },
        { id: 'green', label: 'Green', hex: '#16A34A' },
        { id: 'blue', label: 'Blue', hex: '#2563EB' },
        { id: 'black', label: 'Black', hex: '#111827' },
        { id: 'white', label: 'White', hex: '#F8FAFC' }
    ];

    const REGION_ORDER = [
        'Africa',
        'Asia',
        'Europe',
        'North America',
        'South America',
        'Oceania'
    ];

    const ICON_GLOBE = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18"/></svg>`;
    const ICON_CHEVRON = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;
    const ICON_SHUFFLE = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>`;
    const ICON_WIND = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>`;
    const ICON_ARROW = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>`;
    const ICON_UP = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
    const ICON_PALETTE = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>`;
    const ICON_SEARCH = `<svg class="flags-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/></svg>`;
    const ICON_LEFT = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>`;
    const ICON_RIGHT = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>`;

    const DEG = Math.PI / 180;

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function norm(s) {
        if (App.ColorMath && App.ColorMath.normalizeText) return App.ColorMath.normalizeText(s);
        return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
    }

    function hexToRgb(hex) {
        if (App.ColorMath && App.ColorMath.hexToRgb8) return App.ColorMath.hexToRgb8(hex);
        const c = String(hex || '').replace(/^#/, '');
        if (!/^[0-9a-fA-F]{6}$/.test(c)) return { r: 128, g: 128, b: 128 };
        return {
            r: parseInt(c.slice(0, 2), 16),
            g: parseInt(c.slice(2, 4), 16),
            b: parseInt(c.slice(4, 6), 16)
        };
    }

    function getLuminance(hex) {
        const { r, g, b } = hexToRgb(hex);
        if (App.ColorMath && App.ColorMath.getRelativeLuminance) {
            return App.ColorMath.getRelativeLuminance(r / 255, g / 255, b / 255);
        }
        const f = (v) => {
            const x = v / 255;
            return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }

    function inkOnHex(hex) {
        return getLuminance(hex) > 0.36 ? '#0B1220' : '#FFFFFF';
    }

    function contrastRatio(hexA, hexB) {
        const la = getLuminance(hexA);
        const lb = getLuminance(hexB);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    function colorSpecs(hex) {
        const { r, g, b } = hexToRgb(hex);
        let cmyk = { c: 0, m: 0, y: 0, k: 100 };
        if (App.ColorMath && App.ColorMath.rgb8ToCmyk) {
            cmyk = App.ColorMath.rgb8ToCmyk(r, g, b);
        } else {
            const rn = r / 255, gn = g / 255, bn = b / 255;
            const k = 1 - Math.max(rn, gn, bn);
            if (k < 1) {
                cmyk = {
                    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
                    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
                    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
                    k: Math.round(k * 100)
                };
            }
        }
        let oklchStr = '—';
        if (App.ColorMath && App.ColorMath.srgbToOklch) {
            const ok = App.ColorMath.srgbToOklch(r / 255, g / 255, b / 255);
            oklchStr = `${ok.L.toFixed(2)} ${ok.C.toFixed(3)} ${Math.round(ok.H)}°`;
        }
        return {
            hex: hex.toUpperCase(),
            rgb: `${r}, ${g}, ${b}`,
            cmyk: `${cmyk.c}, ${cmyk.m}, ${cmyk.y}, ${cmyk.k}`,
            oklch: oklchStr,
            vsWhite: contrastRatio(hex, '#FFFFFF').toFixed(1),
            vsBlack: contrastRatio(hex, '#000000').toFixed(1)
        };
    }

    function findNearestRal(hex) {
        if (!App.RalTailwind || !Array.isArray(App.RalTailwind.RAL_ITEMS) || !App.ColorMath) return null;
        const rgb = hexToRgb(hex);
        const ok = App.ColorMath.srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const rad = ok.H * DEG;
        const L1 = ok.L, a1 = ok.C * Math.cos(rad), b1 = ok.C * Math.sin(rad);
        let best = null, bestD = Infinity;
        for (const item of App.RalTailwind.RAL_ITEMS) {
            const r2 = hexToRgb(item.hex);
            const ok2 = App.ColorMath.srgbToOklch(r2.r / 255, r2.g / 255, r2.b / 255);
            const rd2 = ok2.H * DEG;
            const d = Math.hypot(L1 - ok2.L, a1 - ok2.C * Math.cos(rd2), b1 - ok2.C * Math.sin(rd2));
            if (d < bestD) { bestD = d; best = item; }
        }
        return best;
    }

    // Curated editorial descriptions & traditional vexillological color names
    const FLAG_META_INFO = {
        ar: { desc: 'Sky blue and white bands with the golden Sun of May centered in the white stripe.', names: ['Celeste (Sky Blue)', 'White', 'Sun of May Gold'] },
        au: { desc: 'Deep blue ensign featuring the Union Jack, Commonwealth Star, and Southern Cross.', names: ['Royal Blue', 'Red', 'White'] },
        br: { desc: 'Green field with a golden diamond framing a starry deep-blue celestial globe and white banner.', names: ['National Green', 'Golden Yellow', 'Celestial Blue', 'White'] },
        ca: { desc: 'Vertical red-white-red Canadian pale displaying a bold eleven-pointed red maple leaf.', names: ['Flag Red', 'White'] },
        cn: { desc: 'Crimson field bearing a large golden star and four smaller stars curving in the upper hoist.', names: ['Flag Red', 'Imperial Yellow'] },
        co: { desc: 'Horizontal tricolor with a double-height yellow stripe above blue and red bands.', names: ['Golden Yellow', 'Pacific Blue', 'Crimson Red'] },
        eg: { desc: 'Red, white, and black horizontal tricolor centered with the golden Eagle of Saladin.', names: ['Liberation Red', 'White', 'Black', 'Saladin Gold'] },
        fr: { desc: 'Vertical tricolor of deep blue, white, and red — one of the most influential flags in history.', names: ['Liberty Blue', 'White', 'Fraternity Red'] },
        de: { desc: 'Balanced horizontal tricolor representing unity, justice, and democratic heritage.', names: ['Black', 'Flag Red', 'Gold'] },
        gr: { desc: 'Nine alternating blue and white stripes paired with a white cross on a blue canton.', names: ['Aegean Blue', 'White'] },
        in: { desc: 'Saffron, white, and green horizontal bands with the 24-spoke navy Ashoka Chakra at center.', names: ['India Saffron', 'White', 'India Green', 'Ashoka Navy'] },
        ie: { desc: 'Vertical tricolor uniting green, white for peace, and warm orange.', names: ['Emerald Green', 'White', 'Irish Orange'] },
        it: { desc: 'Classic vertical green, white, and red tricolor inspired by Italian republican heritage.', names: ['Fern Green', 'Bright White', 'Flame Scarlet'] },
        jp: { desc: 'Crisp white field centered with a vivid crimson sun disc (Nisshōki / Hinomaru).', names: ['Sunburst Crimson', 'White'] },
        mx: { desc: 'Vertical green, white, and red tricolor bearing Mexico’s national coat of arms at center.', names: ['Forest Green', 'White', 'Flag Red'] },
        nl: { desc: 'Horizontal tricolor of bright red, white, and cobalt blue — the oldest surviving tricolor.', names: ['Bright Vermilion', 'White', 'Cobalt Blue'] },
        nz: { desc: 'Dark blue ensign with the Union Jack and four red-and-white Southern Cross stars.', names: ['Pantone Blue', 'Red', 'White'] },
        ng: { desc: 'Bold vertical triband of lush green flanking a pure white central panel for peace.', names: ['Nigerian Green', 'White'] },
        no: { desc: 'Deep crimson field overlaid with a white-bordered dark blue Nordic cross.', names: ['Nordic Crimson', 'White', 'Fjord Blue'] },
        pl: { desc: 'Simple horizontal bicolor of crisp white over vibrant crimson.', names: ['White', 'Polish Crimson'] },
        pt: { desc: 'Unequal vertical green and red field bearing the golden armillary sphere and royal shield.', names: ['Emerald Green', 'Crimson Red', 'Armillary Gold'] },
        ru: { desc: 'Horizontal tricolor of white, vivid blue, and bright red representing nobility and courage.', names: ['White', 'Azure Blue', 'Scarlet Red'] },
        sa: { desc: 'Deep green banner inscribed with the white Shahada above a horizontal sword.', names: ['Banner Green', 'White'] },
        za: { desc: 'Vibrant six-color design centered on a sweeping green Y-shape symbolizing national unity.', names: ['Chilli Red', 'National Blue', 'Green', 'Gold', 'Black', 'White'] },
        kr: { desc: 'Pure white field centered on the red-and-blue Taegeuk with four black trigrams.', names: ['White', 'Taegeuk Red', 'Taegeuk Blue', 'Black'] },
        es: { desc: 'Two horizontal red bands framing a double-height golden stripe with the royal coat of arms.', names: ['Flag Red', 'Gualda Gold'] },
        se: { desc: 'Bright sky-blue field traversed by an off-center golden yellow Nordic cross.', names: ['Swedish Blue', 'Nordic Gold'] },
        ch: { desc: 'Iconic square red flag bearing a bold, balanced white Greek cross.', names: ['Swiss Red', 'White'] },
        tr: { desc: 'Vibrant red field emblazoned with a white crescent moon and five-pointed star.', names: ['Turkish Red', 'White'] },
        ua: { desc: 'Horizontal bicolor evoking clear blue skies stretching over golden wheat fields.', names: ['Strong Azure', 'Wheat Gold'] },
        gb: { desc: 'Historic Union Jack uniting the crosses of Saint George, Saint Andrew, and Saint Patrick.', names: ['Royal Blue', 'Union Red', 'White'] },
        us: { desc: 'Thirteen alternating red and white stripes paired with fifty white stars on a navy canton.', names: ['Old Glory Red', 'White', 'Old Glory Blue'] },
        vn: { desc: 'Bright red field centered with a bold golden five-pointed star symbolizing unity.', names: ['Flag Red', 'Golden Star Yellow'] }
    };

    function getColorDisplayName(hex, code, idx) {
        const info = FLAG_META_INFO[code];
        if (info && info.names && info.names[idx]) return info.names[idx];
        const { r, g, b } = hexToRgb(hex);
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const mx = Math.max(rn, gn, bn), mn = Math.min(rn, gn, bn);
        const l = (mx + mn) / 2;
        const d = mx - mn;
        const s = d === 0 ? 0 : d / (l > 0.5 ? 2 - mx - mn : mx + mn);
        if (l >= 0.90 && s < 0.2) return 'White';
        if (l <= 0.08 || (l <= 0.14 && s < 0.35)) return 'Black';
        if (s < 0.12) return l > 0.6 ? 'Light Gray' : 'Charcoal';
        let h = 0;
        if (d > 0) {
            if (mx === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            else if (mx === gn) h = ((bn - rn) / d + 2) * 60;
            else h = ((rn - gn) / d + 4) * 60;
        }
        if (h < 15 || h >= 340) return l < 0.35 ? 'Deep Crimson' : (l > 0.62 ? 'Coral Red' : 'Flag Red');
        if (h < 38) return l < 0.38 ? 'Bronze Brown' : 'Orange';
        if (h < 62) return s > 0.7 && l < 0.58 ? 'Golden Yellow' : 'Yellow';
        if (h < 85) return 'Chartreuse Green';
        if (h < 165) return l < 0.28 ? 'Forest Green' : (l > 0.45 ? 'Emerald Green' : 'Green');
        if (h < 195) return 'Teal';
        if (h < 220) return l > 0.56 ? 'Sky Blue' : 'Cerulean Blue';
        if (h < 255) return l < 0.28 ? 'Navy Blue' : (l > 0.55 ? 'Azure Blue' : 'Royal Blue');
        if (h < 290) return 'Violet';
        return 'Magenta Red';
    }

    function getFlagDescription(c) {
        const info = FLAG_META_INFO[c.code];
        if (info && info.desc) return info.desc;
        const colorNames = c.colors.map((hx, i) => getColorDisplayName(hx, c.code, i).toLowerCase());
        const list = colorNames.length > 1
            ? `${colorNames.slice(0, -1).join(', ')} and ${colorNames[colorNames.length - 1]}`
            : colorNames[0];
        return `National flag of ${c.name} (${c.displayRegion}) in a ${c.ratio} ratio featuring ${list} tones.`;
    }

    function flagSrc(code) {
        return `assets/flags/${code}.svg`;
    }

    function copyVal(text, label) {
        if (App.Exporter && App.Exporter.copyText) {
            App.Exporter.copyText(
                text,
                label || 'HEX',
                (lbl, val) => App.UI && App.UI.showToast(`Copied ${lbl}: ${val}`),
                () => App.UI && App.UI.showToast('Copy failed', true)
            );
            return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                if (App.UI) App.UI.showToast(`Copied ${label || 'HEX'}: ${text}`);
            });
        }
    }

    function pinColor(hex, label) {
        if (!App.State || !App.ColorMath) return;
        const rgb12 = App.ColorMath.hex8ToRgb12(hex);
        const bits = App.State.getActiveBits ? App.State.getActiveBits() : 8;
        const paper = (App.State.data && App.State.data.paper) || 'U';
        const c = App.ColorMath.computeBridgeColor(rgb12.r12, rgb12.g12, rgb12.b12, label, paper, bits);
        c.isStandardRef = true;
        const res = App.State.togglePin(c);
        if (App.UI) {
            if (res.action === 'added') App.UI.showToast(`Pinned ${res.codeBase}`);
            else if (res.action === 'removed') App.UI.showToast(`Unpinned ${res.codeBase}`);
            else if (res.action === 'full') App.UI.showToast(`Collection full (${res.max} colors max)`, true);
            App.UI.renderPinnedTray(App.State.data, {
                onCopy: copyVal,
                onTogglePin: (cd) => {
                    App.State.togglePin(cd);
                    App.UI.renderPinnedTray(App.State.data, {});
                }
            });
        }
    }

    function isLightTheme() {
        return document.documentElement.classList.contains('theme-light') ||
            document.body.classList.contains('backdrop-light');
    }

    // =========================================================================
    // MAIN MODULE STATE
    // =========================================================================
    const data = App.FlagsData || { total: 0, counts: {}, countries: [] };
    const COUNTRIES = data.countries || [];
    const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

    const fs = {
        selectedCode: BY_CODE.has('vn') ? 'vn' : (COUNTRIES[0] ? COUNTRIES[0].code : 'cn'),
        query: '',
        region: 'all',
        colorBucket: '',
        expandedCode: null,
        countOpen: false,
        pickerOpen: false,
        pickerSearch: '',
        hoveredPinCode: null,
        // Globe rotation (radians)
        yaw: 0,
        pitch: 0.32,
        targetYaw: null,
        targetPitch: null,
        velYaw: 0,
        velPitch: 0,
        dragging: false,
        dragMoved: false,
        lastX: 0,
        lastY: 0,
        autoRotate: true,
        lastInteractAt: 0,
        // Hero stage view: 'globe' | 'flag'
        heroView: 'globe',
        heroWaveRaf: null,
        heroWavePhase: 0,
        heroWind: 55,
        // Wave modal
        flyCode: null,
        flyWind: 60,
        flyBg: 'sky',
        flyPaused: false,
        flyRaf: null,
        flyPhase: 0
    };

    const flagImgCache = new Map();
    let globeDotsUnit = []; // precomputed 3D unit vectors from WorldDotsData
    let graticuleLines = []; // precomputed latitude/longitude curves
    let outerTicks = []; // precomputed 72 tick cos/sin pairs
    let filteredCacheKey = '';
    let filteredCacheList = [];
    let filteredCacheSet = new Set();
    let heroInView = true;
    let revealObserver = null;
    let searchRaf = null;
    let pinHitboxes = []; // [{code, x, y, w, h}]
    let globeRaf = null;
    let globeCanvas = null;
    let globeCtx = null;

    function loadFlagImg(code, onLoad) {
        if (flagImgCache.has(code)) {
            const entry = flagImgCache.get(code);
            if (entry.ready) return entry.img;
            return null;
        }
        const img = new Image();
        const entry = { img, ready: false };
        flagImgCache.set(code, entry);
        img.onload = () => {
            entry.ready = true;
            if (onLoad) onLoad(img);
        };
        img.src = flagSrc(code);
        return null;
    }

    function latLngToUnit(latDeg, lngDeg) {
        const lat = latDeg * DEG;
        const lng = lngDeg * DEG;
        const cl = Math.cos(lat);
        return {
            x: cl * Math.sin(lng),
            y: Math.sin(lat),
            z: cl * Math.cos(lng)
        };
    }

    function initWorldDots() {
        const raw = App.WorldDotsData || [];
        const out = new Array(Math.floor(raw.length / 2));
        for (let i = 0, j = 0; i + 1 < raw.length; i += 2, j++) {
            out[j] = latLngToUnit(raw[i] / 10, raw[i + 1] / 10);
        }
        globeDotsUnit = out;

        // Precompute country unit vectors once (zero trig inside 60fps loop!)
        for (let i = 0; i < COUNTRIES.length; i++) {
            COUNTRIES[i]._unit = latLngToUnit(COUNTRIES[i].lat, COUNTRIES[i].lng);
        }

        // Precompute graticule curves once
        graticuleLines = [];
        for (let lat = -60; lat <= 60; lat += 30) {
            const line = [];
            for (let lng = -180; lng <= 180; lng += 6) line.push(latLngToUnit(lat, lng));
            graticuleLines.push(line);
        }
        for (let lng = -180; lng < 180; lng += 30) {
            const line = [];
            for (let lat = -84; lat <= 84; lat += 6) line.push(latLngToUnit(lat, lng));
            graticuleLines.push(line);
        }

        // Precompute 72 outer astrolabe tick trig values
        outerTicks = [];
        for (let i = 0; i < 72; i++) {
            const ang = (i * 5) * DEG;
            outerTicks.push({ c: Math.cos(ang), s: Math.sin(ang), major: i % 9 === 0 });
        }
    }

    function ensureGlobeRunning() {
        if (!globeCanvas || fs.heroView !== 'globe' || !heroInView || document.hidden) return;
        if (!globeRaf) globeRaf = global.requestAnimationFrame(drawGlobeFrame);
    }

    function stopGlobe() {
        if (globeRaf) {
            global.cancelAnimationFrame(globeRaf);
            globeRaf = null;
        }
    }

    function ensureHeroWaveRunning() {
        if (fs.heroView !== 'flag' || !heroInView || document.hidden) return;
        if (!fs.heroWaveRaf) fs.heroWaveRaf = global.requestAnimationFrame(drawHeroWaveFrame);
    }

    function stopHeroWave() {
        if (fs.heroWaveRaf) {
            global.cancelAnimationFrame(fs.heroWaveRaf);
            fs.heroWaveRaf = null;
        }
    }

    function setupScrollReveal(scope) {
        if (!scope || !('IntersectionObserver' in global)) return;
        const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!revealObserver) {
            revealObserver = new IntersectionObserver((entries) => {
                let batchIdx = 0;
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    const el = entry.target;
                    el.style.setProperty('--fa-i', String(Math.min(batchIdx++, 9)));
                    el.classList.add('is-in');
                    revealObserver.unobserve(el);
                }
            }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
        }
        const targets = scope.querySelectorAll('.flags-row-wrap, .flags-guides-group, .flags-guides-section .flags-guides-title, .flags-guides-section .flags-guides-sub');
        targets.forEach((el) => {
            if (reduced) {
                el.classList.add('is-in');
                return;
            }
            if (el.dataset.faObserved === '1') return;
            el.dataset.faObserved = '1';
            el.classList.add('fa-reveal');
            revealObserver.observe(el);
        });
    }

    function focusGlobeOn(country, instant) {
        if (!country) return;
        const tYaw = -country.lng * DEG;
        const tPitch = Math.max(-1.15, Math.min(1.15, country.lat * DEG * 0.85));
        if (instant) {
            fs.yaw = tYaw;
            fs.pitch = tPitch;
            fs.targetYaw = null;
            fs.targetPitch = null;
        } else {
            // Shortest angular delta for yaw
            let dy = (tYaw - fs.yaw) % (Math.PI * 2);
            if (dy > Math.PI) dy -= Math.PI * 2;
            if (dy < -Math.PI) dy += Math.PI * 2;
            fs.targetYaw = fs.yaw + dy;
            fs.targetPitch = tPitch;
            fs.velYaw = 0;
            fs.velPitch = 0;
            fs.lastInteractAt = performance.now();
        }
    }

    function getFilteredCountries() {
        const key = `${fs.region}|${fs.colorBucket}|${fs.query}`;
        if (key === filteredCacheKey) return filteredCacheList;
        const q = norm(fs.query);
        const qHex = q.replace(/^#/, '');
        const list = COUNTRIES.filter((c) => {
            if (fs.region !== 'all') {
                if (fs.region === 'Americas') {
                    if (c.region !== 'North America' && c.region !== 'South America') return false;
                } else {
                    const matchPrimary = c.region === fs.region;
                    const matchTrans = Array.isArray(c.regions) && c.regions.includes(fs.region);
                    if (!matchPrimary && !matchTrans) return false;
                }
            }
            if (fs.colorBucket && (!c.buckets || !c.buckets.includes(fs.colorBucket))) {
                return false;
            }
            if (q) {
                const hay = norm(`${c.name} ${c.code} ${c.capital} ${c.displayRegion}`);
                const matchText = hay.includes(q);
                const matchHex = qHex.length >= 2 && c.colors.some((hx) => hx.slice(1).toLowerCase().includes(qHex));
                if (!matchText && !matchHex) return false;
            }
            return true;
        });
        filteredCacheKey = key;
        filteredCacheList = list;
        filteredCacheSet = new Set(list.map((c) => c.code));
        return list;
    }

    // =========================================================================
    // 3D DOTTED GLOBE RENDERER
    // =========================================================================
    function rotatePoint(p, yaw, pitch) {
        // Rotate around Y by yaw
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const x1 = p.x * cy + p.z * sy;
        const z1 = -p.x * sy + p.z * cy;
        // Rotate around X by pitch
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const y2 = p.y * cp - z1 * sp;
        const z2 = p.y * sp + z1 * cp;
        return { x: x1, y: y2, z: z2 };
    }

    function drawGlobeFrame(now) {
        if (!globeCanvas || !globeCtx || fs.heroView !== 'globe' || !heroInView || document.hidden) {
            globeRaf = null;
            return;
        }

        // Smooth camera slerp to target
        if (fs.targetYaw !== null && fs.targetPitch !== null && !fs.dragging) {
            const dy = fs.targetYaw - fs.yaw;
            const dp = fs.targetPitch - fs.pitch;
            fs.yaw += dy * 0.10;
            fs.pitch += dp * 0.10;
            if (Math.abs(dy) < 0.002 && Math.abs(dp) < 0.002) {
                fs.yaw = fs.targetYaw;
                fs.pitch = fs.targetPitch;
                fs.targetYaw = null;
                fs.targetPitch = null;
            }
        } else if (!fs.dragging) {
            // Apply inertia
            if (Math.abs(fs.velYaw) > 0.0001 || Math.abs(fs.velPitch) > 0.0001) {
                fs.yaw += fs.velYaw;
                fs.pitch = Math.max(-1.25, Math.min(1.25, fs.pitch + fs.velPitch));
                fs.velYaw *= 0.92;
                fs.velPitch *= 0.92;
            } else if (fs.autoRotate && now - fs.lastInteractAt > 4800) {
                fs.yaw += 0.0014;
            }
        }

        const rect = globeCanvas.getBoundingClientRect();
        const size = Math.max(200, Math.min(rect.width, rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (globeCanvas.width !== Math.round(size * dpr) || globeCanvas.height !== Math.round(size * dpr)) {
            globeCanvas.width = Math.round(size * dpr);
            globeCanvas.height = Math.round(size * dpr);
        }

        const ctx = globeCtx;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);

        const cx = size / 2;
        const cy = size / 2;
        const R = size * 0.365;
        const light = isLightTheme();

        // Outer ambient halo glow
        const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.42);
        if (light) {
            halo.addColorStop(0, 'rgba(37, 99, 235, 0.16)');
            halo.addColorStop(0.55, 'rgba(59, 130, 246, 0.07)');
            halo.addColorStop(1, 'rgba(59, 130, 246, 0)');
        } else {
            halo.addColorStop(0, 'rgba(56, 130, 255, 0.28)');
            halo.addColorStop(0.45, 'rgba(37, 99, 235, 0.10)');
            halo.addColorStop(1, 'rgba(29, 78, 216, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 1.42, 0, Math.PI * 2);
        ctx.fill();

        // Outer astrolabe calibration ring + ticks
        const ringR = R * 1.185;
        ctx.save();
        ctx.strokeStyle = light ? 'rgba(30, 64, 175, 0.18)' : 'rgba(148, 197, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = light ? 'rgba(30, 64, 175, 0.10)' : 'rgba(148, 197, 255, 0.11)';
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, R * 1.27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < outerTicks.length; i++) {
            const tk = outerTicks[i];
            const inner = ringR - (tk.major ? 6 : 3);
            const outer = ringR + (tk.major ? 4 : 2);
            ctx.strokeStyle = light
                ? (tk.major ? 'rgba(30, 64, 175, 0.34)' : 'rgba(30, 64, 175, 0.14)')
                : (tk.major ? 'rgba(191, 219, 254, 0.44)' : 'rgba(148, 197, 255, 0.18)');
            ctx.beginPath();
            ctx.moveTo(cx + tk.c * inner, cy + tk.s * inner);
            ctx.lineTo(cx + tk.c * outer, cy + tk.s * outer);
            ctx.stroke();
        }
        ctx.restore();

        // Ocean Sphere body
        const sphereGrad = ctx.createRadialGradient(
            cx - R * 0.32, cy - R * 0.30, R * 0.08,
            cx, cy, R * 1.05
        );
        if (light) {
            sphereGrad.addColorStop(0, '#4F8BFF');
            sphereGrad.addColorStop(0.55, '#1E56D8');
            sphereGrad.addColorStop(1, '#12338C');
        } else {
            sphereGrad.addColorStop(0, '#2F7BFF');
            sphereGrad.addColorStop(0.48, '#1752DC');
            sphereGrad.addColorStop(0.84, '#0C3199');
            sphereGrad.addColorStop(1, '#081D66');
        }
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();

        // Clip inside sphere for graticule + land dots
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
        ctx.clip();

        // Subtle precomputed graticule lines
        ctx.strokeStyle = 'rgba(191, 219, 254, 0.14)';
        ctx.lineWidth = 0.75;
        for (let g = 0; g < graticuleLines.length; g++) {
            const line = graticuleLines[g];
            ctx.beginPath();
            let started = false;
            for (let k = 0; k < line.length; k++) {
                const rp = rotatePoint(line[k], fs.yaw, fs.pitch);
                if (rp.z > 0) {
                    const sx = cx + rp.x * R;
                    const sy = cy - rp.y * R;
                    if (!started) { ctx.moveTo(sx, sy); started = true; }
                    else ctx.lineTo(sx, sy);
                } else {
                    started = false;
                }
            }
            ctx.stroke();
        }

        // Land dots from Natural Earth 110m
        const yaw = fs.yaw, pitch = fs.pitch;
        const cyw = Math.cos(yaw), syw = Math.sin(yaw);
        const cpp = Math.cos(pitch), spp = Math.sin(pitch);

        for (let i = 0; i < globeDotsUnit.length; i++) {
            const p = globeDotsUnit[i];
            const x1 = p.x * cyw + p.z * syw;
            const z1 = -p.x * syw + p.z * cyw;
            const y2 = p.y * cpp - z1 * spp;
            const z2 = p.y * spp + z1 * cpp;
            if (z2 <= 0) continue;
            const sx = cx + x1 * R;
            const sy = cy - y2 * R;
            const dotR = 0.85 + z2 * 1.15;
            const alpha = 0.30 + z2 * 0.68;
            ctx.fillStyle = `rgba(226, 239, 255, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
            ctx.fill();
        }

        // Subtle rim highlight inside sphere
        const rimGrad = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
        rimGrad.addColorStop(0, 'rgba(255,255,255,0)');
        rimGrad.addColorStop(1, 'rgba(147, 197, 253, 0.24)');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp outer sphere border
        ctx.strokeStyle = 'rgba(191, 219, 254, 0.35)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();

        // Compute projected country positions using cached filter set & unit vectors
        getFilteredCountries();
        const filteredSet = filteredCacheSet;
        const hasActiveFilter = fs.region !== 'all' || Boolean(fs.colorBucket) || Boolean(fs.query.trim());

        const projected = [];
        for (let i = 0; i < COUNTRIES.length; i++) {
            const c = COUNTRIES[i];
            const rp = rotatePoint(c._unit || latLngToUnit(c.lat, c.lng), yaw, pitch);
            if (rp.z <= 0.04) continue;
            const sx = cx + rp.x * R;
            const sy = cy - rp.y * R;
            projected.push({ c, x: sx, y: sy, z: rp.z, isMatch: filteredSet.has(c.code) });
        }

        // Subtle micro-dots for all visible countries (matching countries glow brighter)
        for (const item of projected) {
            if (!item.isMatch && hasActiveFilter) continue;
            ctx.fillStyle = item.isMatch && hasActiveFilter
                ? 'rgba(253, 224, 71, 0.85)'
                : 'rgba(191, 219, 254, 0.45)';
            ctx.beginPath();
            ctx.arc(item.x, item.y, item.isMatch && hasActiveFilter ? 2.5 : 1.35, 0, Math.PI * 2);
            ctx.fill();
        }

        // Prioritize flag pins so they stay crisp & non-overlapping
        const pinCandidates = projected.filter((it) => {
            if (it.c.code === fs.selectedCode || it.c.code === fs.hoveredPinCode) return true;
            if (hasActiveFilter) return it.isMatch;
            return it.c.featured;
        });

        pinCandidates.sort((a, b) => {
            if (a.c.code === fs.selectedCode) return -1;
            if (b.c.code === fs.selectedCode) return 1;
            if (a.c.code === fs.hoveredPinCode) return -1;
            if (b.c.code === fs.hoveredPinCode) return 1;
            return b.z - a.z;
        });

        const placed = [];
        const minDist = hasActiveFilter ? 36 : 44;
        const maxPins = hasActiveFilter ? 18 : 14;

        for (const item of pinCandidates) {
            const isSel = item.c.code === fs.selectedCode;
            const isHov = item.c.code === fs.hoveredPinCode;
            if (!isSel && !isHov) {
                if (placed.length >= maxPins) continue;
                const collides = placed.some((p) => Math.hypot(p.x - item.x, p.y - item.y) < minDist);
                if (collides) continue;
            }
            placed.push(item);
        }

        // Draw non-selected pins first, then hovered, then selected on top
        placed.sort((a, b) => {
            const score = (it) => (it.c.code === fs.selectedCode ? 3 : (it.c.code === fs.hoveredPinCode ? 2 : 1));
            return score(a) - score(b);
        });

        pinHitboxes = [];
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.0045);

        for (const item of placed) {
            const isSel = item.c.code === fs.selectedCode;
            const isHov = item.c.code === fs.hoveredPinCode;
            const pw = isSel ? 34 : (isHov ? 30 : 24);
            const ph = Math.round(pw * 0.68);
            const px = Math.round(item.x - pw / 2);
            const py = Math.round(item.y - ph / 2);

            if (isSel) {
                // Pulsing halo ring
                ctx.save();
                ctx.strokeStyle = `rgba(255, 255, 255, ${(0.35 + pulse * 0.45).toFixed(2)})`;
                ctx.lineWidth = 1.8;
                const pad = 4 + pulse * 5;
                ctx.beginPath();
                ctx.roundRect(px - pad, py - pad, pw + pad * 2, ph + pad * 2, 7);
                ctx.stroke();
                ctx.restore();
            }

            // Shadow + crisp frame
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = isSel ? 14 : 7;
            ctx.shadowOffsetY = 2;
            ctx.fillStyle = isSel ? '#FFFFFF' : 'rgba(255,255,255,0.92)';
            ctx.beginPath();
            ctx.roundRect(px - 2, py - 2, pw + 4, ph + 4, 4);
            ctx.fill();
            ctx.restore();

            // Draw flag image clipped inside rounded rect
            const img = loadFlagImg(item.c.code);
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(px, py, pw, ph, 2.5);
            ctx.clip();
            if (img) {
                ctx.drawImage(img, px, py, pw, ph);
            } else {
                ctx.fillStyle = item.c.colors[0] || '#3B82F6';
                ctx.fillRect(px, py, pw, ph);
            }
            ctx.restore();

            pinHitboxes.push({
                code: item.c.code,
                x: px - 4,
                y: py - 4,
                w: pw + 8,
                h: ph + 8,
                cx: item.x,
                cy: py
            });
        }

        globeRaf = global.requestAnimationFrame(drawGlobeFrame);
    }

    function bindGlobeEvents() {
        const wrap = document.getElementById('flagsGlobeWrap');
        const tooltip = document.getElementById('flagsGlobeTooltip');
        globeCanvas = document.getElementById('flagsGlobeCanvas');
        if (!wrap || !globeCanvas) return;
        globeCtx = globeCanvas.getContext('2d');

        function hitTest(clientX, clientY) {
            const rect = globeCanvas.getBoundingClientRect();
            const mx = clientX - rect.left;
            const my = clientY - rect.top;
            for (let i = pinHitboxes.length - 1; i >= 0; i--) {
                const hb = pinHitboxes[i];
                if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
                    return hb;
                }
            }
            return null;
        }

        wrap.addEventListener('pointerdown', (e) => {
            fs.dragging = true;
            fs.dragMoved = false;
            fs.targetYaw = null;
            fs.targetPitch = null;
            fs.velYaw = 0;
            fs.velPitch = 0;
            fs.lastX = e.clientX;
            fs.lastY = e.clientY;
            fs.lastInteractAt = performance.now();
            wrap.classList.add('is-dragging');
            wrap.setPointerCapture(e.pointerId);
        });

        wrap.addEventListener('pointermove', (e) => {
            if (fs.dragging) {
                const dx = e.clientX - fs.lastX;
                const dy = e.clientY - fs.lastY;
                if (Math.hypot(dx, dy) > 2) fs.dragMoved = true;
                fs.lastX = e.clientX;
                fs.lastY = e.clientY;
                const sens = 0.0068;
                fs.yaw += dx * sens;
                fs.pitch = Math.max(-1.25, Math.min(1.25, fs.pitch + dy * sens));
                fs.velYaw = dx * sens * 0.55;
                fs.velPitch = dy * sens * 0.55;
                fs.lastInteractAt = performance.now();
                if (tooltip) tooltip.classList.add('hidden');
                return;
            }
            const hit = hitTest(e.clientX, e.clientY);
            if (hit) {
                fs.hoveredPinCode = hit.code;
                wrap.style.cursor = 'pointer';
                const c = BY_CODE.get(hit.code);
                if (tooltip && c) {
                    tooltip.innerHTML = `<img src="${flagSrc(c.code)}" alt=""><span>${esc(c.name)}</span>`;
                    tooltip.style.left = `${hit.cx}px`;
                    tooltip.style.top = `${hit.cy}px`;
                    tooltip.classList.remove('hidden');
                }
            } else {
                fs.hoveredPinCode = null;
                wrap.style.cursor = 'grab';
                if (tooltip) tooltip.classList.add('hidden');
            }
        });

        wrap.addEventListener('pointerup', (e) => {
            if (!fs.dragging) return;
            fs.dragging = false;
            wrap.classList.remove('is-dragging');
            fs.lastInteractAt = performance.now();
            if (!fs.dragMoved) {
                const hit = hitTest(e.clientX, e.clientY);
                if (hit) {
                    selectCountry(hit.code, true);
                }
            }
        });

        wrap.addEventListener('pointerleave', () => {
            fs.hoveredPinCode = null;
            if (tooltip) tooltip.classList.add('hidden');
        });

        if (globeRaf) global.cancelAnimationFrame(globeRaf);
        globeRaf = global.requestAnimationFrame(drawGlobeFrame);
    }

    // =========================================================================
    // RENDER HERO, LIST, GUIDES
    // =========================================================================
    function buildSkeletonHtml() {
        const counts = data.counts || {};
        return `
        <section class="flags-hero">
            <div class="flags-hero-inner">
                <div class="flags-hero-left">
                    <div class="flags-count-wrap" id="flagsCountWrap">
                        <button type="button" class="flags-count-btn" id="flagsCountBtn" aria-expanded="false">
                            ${ICON_GLOBE}
                            <span>${data.total} NATIONAL FLAGS</span>
                            ${ICON_CHEVRON}
                        </button>
                        <div class="flags-count-popover hidden" id="flagsCountPopover"></div>
                    </div>

                    <h1 class="flags-hero-title">Flag atlas</h1>

                    <div class="flags-hero-picker-row">
                        <div class="flags-country-picker-wrap" id="flagsCountryPickerWrap">
                            <button type="button" class="flags-country-trigger" id="flagsCountryTrigger" aria-expanded="false"></button>
                            <div class="flags-country-dropdown hidden" id="flagsCountryDropdown">
                                <input type="text" class="flags-dd-search" id="flagsDdSearch" placeholder="Search 195 countries..." autocomplete="off">
                                <div class="flags-dd-list" id="flagsDdList"></div>
                            </div>
                        </div>
                        <button type="button" class="flags-shuffle-btn" id="flagsShuffleBtn" title="Random country" aria-label="Random country">
                            ${ICON_SHUFFLE}
                        </button>
                    </div>

                    <div class="flags-hero-swatches" id="flagsHeroSwatches"></div>
                    <div class="flags-hero-meta" id="flagsHeroMeta"></div>

                    <div class="flags-hero-actions">
                        <button type="button" class="flags-fly-btn" id="flagsFlyBtn" aria-pressed="false">
                            ${ICON_WIND}
                            <span>Fly flag</span>
                        </button>
                        <button type="button" class="flags-guide-link" id="flagsGuideBtn">
                            <span>Color guide</span>
                            ${ICON_ARROW}
                        </button>
                    </div>
                </div>

                <div class="flags-globe-stage">
                    <div class="flags-hero-stage-stack" id="flagsHeroStageStack">
                        <div class="flags-globe-canvas-wrap" id="flagsGlobeWrap">
                            <canvas id="flagsGlobeCanvas" aria-label="Interactive 3D dotted world globe with national flag pins"></canvas>
                            <div id="flagsGlobeTooltip" class="flags-globe-tooltip hidden"></div>
                        </div>
                        <div class="flags-hero-flag-wrap" id="flagsHeroFlagWrap">
                            <canvas id="flagsHeroWaveCanvas" aria-label="Animated waving national flag"></canvas>
                        </div>
                    </div>
                    <div class="flags-globe-controls">
                        <button type="button" class="flags-globe-nav-btn" id="flagsPrevBtn" aria-label="Previous country" title="Previous country">${ICON_LEFT}</button>
                        <span class="flags-globe-hint" id="flagsStageHint">Drag to rotate</span>
                        <span class="flags-hero-wind-inline hidden" id="flagsHeroWindWrap">
                            <span class="flags-globe-hint" style="padding:0;">Wind</span>
                            <input id="flagsHeroWindSlider" type="range" min="15" max="115" value="55" aria-label="Wind strength">
                        </span>
                        <button type="button" class="flags-globe-nav-btn" id="flagsNextBtn" aria-label="Next country" title="Next country">${ICON_RIGHT}</button>
                    </div>
                </div>
            </div>
        </section>

        <div class="flags-container">
            <div class="flags-toolbar">
                <div class="flags-search-box">
                    ${ICON_SEARCH}
                    <input type="text" id="flagsSearchInput" class="flags-search-input" placeholder="Search flag, capital, code, or HEX" autocomplete="off">
                </div>

                <select id="flagsRegionSelect" class="flags-region-select" aria-label="Filter by region">
                    <option value="all">All regions (${counts.all || 195})</option>
                    <option value="Africa">Africa (${counts.Africa || 54})</option>
                    <option value="Asia">Asia (${counts.Asia || 48})</option>
                    <option value="Europe">Europe (${counts.Europe || 44})</option>
                    <option value="Americas">Americas (${counts.Americas || 35})</option>
                    <option value="North America">North America (${counts['North America'] || 23})</option>
                    <option value="South America">South America (${counts['South America'] || 12})</option>
                    <option value="Oceania">Oceania (${counts.Oceania || 14})</option>
                </select>

                <div class="flags-color-filters" id="flagsColorFilters" role="group" aria-label="Filter by flag color">
                    ${COLOR_FILTERS.map((cf) => `
                        <button type="button" class="flags-color-dot-btn" data-color="${cf.id}" style="background:${cf.hex};" title="Filter ${cf.label}" aria-label="Filter ${cf.label}"></button>
                    `).join('')}
                </div>

                <div class="flags-toolbar-right">
                    <button type="button" id="flagsClearBtn" class="flags-clear-btn hidden">Clear filters</button>
                    <span id="flagsTotalLabel" class="flags-total-label">${data.total} FLAGS</span>
                </div>
            </div>

            <div class="flags-region-pills" id="flagsRegionPills"></div>

            <div class="flags-list" id="flagsList" role="list"></div>

            <section class="flags-guides-section" id="flagsGuidesSection">
                <h2 class="flags-guides-title">Flag color guides</h2>
                <p class="flags-guides-sub">
                    Explore the colors of all ${data.total} sovereign national flags. Copy HEX codes directly or open any country guide for RGB, CMYK, OKLCH, contrast, and nearest RAL matches.
                </p>
                <div id="flagsGuidesMount"></div>
            </section>
        </div>

        <!-- Fly Flag Waving Modal -->
        <div id="flagsFlyModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="flagsFlyModalTitle">
            <div class="modal-card flags-fly-modal-card">
                <div class="flags-fly-header">
                    <div class="flags-fly-title-wrap">
                        <img id="flagsFlyHeadImg" src="" alt="">
                        <div>
                            <h2 id="flagsFlyModalTitle" class="flags-fly-title">Fly flag</h2>
                            <div id="flagsFlyHeadSub" class="flags-fly-sub"></div>
                        </div>
                    </div>
                    <button type="button" id="btnCloseFlyModal" class="modal-close-btn" aria-label="Close">✕</button>
                </div>
                <div class="flags-fly-stage">
                    <canvas id="flagsWaveCanvas"></canvas>
                </div>
                <div class="flags-fly-controls">
                    <div class="flags-fly-ctrl-group">
                        <label for="flagsWindSlider">Wind</label>
                        <input id="flagsWindSlider" type="range" min="15" max="120" value="60">
                        <span id="flagsWindVal">60%</span>
                    </div>
                    <div class="flags-fly-ctrl-group">
                        <button type="button" class="btn btn-sm" data-fly-bg="sky">Sky</button>
                        <button type="button" class="btn btn-sm" data-fly-bg="night">Night</button>
                        <button type="button" class="btn btn-sm" data-fly-bg="dark">Studio</button>
                        <button type="button" class="btn btn-sm" data-fly-bg="light">Light</button>
                    </div>
                    <div class="flags-fly-ctrl-group">
                        <button type="button" id="flagsFlyPauseBtn" class="btn btn-sm">Pause</button>
                        <button type="button" id="flagsFlySnapBtn" class="btn btn-sm btn-primary">Save PNG</button>
                    </div>
                </div>
                <div id="flagsFlyPalette" class="flags-fly-palette"></div>
            </div>
        </div>

        <!-- Full Country Color Guide Modal -->
        <div id="flagsGuideModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="flagsGuideModalTitle">
            <div class="modal-card flags-guide-modal-card">
                <div class="flags-fly-header">
                    <div class="flags-fly-title-wrap">
                        <img id="flagsGuideHeadImg" src="" alt="">
                        <div>
                            <h2 id="flagsGuideModalTitle" class="flags-fly-title">Color guide</h2>
                            <div id="flagsGuideHeadSub" class="flags-fly-sub"></div>
                        </div>
                    </div>
                    <button type="button" id="btnCloseFlagsGuideModal" class="modal-close-btn" aria-label="Close">✕</button>
                </div>
                <div id="flagsGuideModalBody" class="flags-guide-modal-body"></div>
            </div>
        </div>`;
    }

    function renderHero() {
        const c = BY_CODE.get(fs.selectedCode) || COUNTRIES[0];
        if (!c) return;

        const trigger = document.getElementById('flagsCountryTrigger');
        if (trigger) {
            trigger.innerHTML = `
                <img class="flags-hero-flag-img" src="${flagSrc(c.code)}" alt="${esc(c.name)} flag" draggable="false" fetchpriority="high" decoding="async">
                <span>${esc(c.name)}</span>
                ${ICON_CHEVRON}
            `;
        }

        const sw = document.getElementById('flagsHeroSwatches');
        if (sw) {
            sw.innerHTML = c.colors.map((hx, idx) => {
                const cname = getColorDisplayName(hx, c.code, idx);
                return `
                <button type="button" class="flags-hero-swatch-chip" data-detail-hex="${hx}" data-detail-name="${esc(cname)}" title="View color details for ${esc(cname)} (${hx})">
                    <span class="flags-swatch-dot" style="background:${hx};"></span>
                    <span>${hx}</span>
                </button>`;
            }).join('');
            sw.querySelectorAll('[data-detail-hex]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (App.Routes && App.Routes.openColorDetail) {
                        App.Routes.openColorDetail(btn.dataset.detailHex, { name: btn.dataset.detailName, bits: 8 });
                        return;
                    }
                    global.location.href = `color.html?hex=${btn.dataset.detailHex.slice(1)}&name=${encodeURIComponent(btn.dataset.detailName)}&bits=8`;
                });
            });
        }

        const meta = document.getElementById('flagsHeroMeta');
        if (meta) {
            meta.textContent = `${c.displayRegion} · Capital: ${c.capital} · Ratio ${c.ratio} · ISO ${c.code.toUpperCase()}`;
        }
    }

    function renderCountPopover() {
        const pop = document.getElementById('flagsCountPopover');
        if (!pop) return;
        const counts = data.counts || {};
        const rows = [
            { id: 'all', label: 'All sovereign nations', count: counts.all || 195 },
            { id: 'Africa', label: 'Africa', count: counts.Africa || 54 },
            { id: 'Asia', label: 'Asia', count: counts.Asia || 48 },
            { id: 'Europe', label: 'Europe', count: counts.Europe || 44 },
            { id: 'Americas', label: 'Americas', count: counts.Americas || 35 },
            { id: 'North America', label: '  ↳ North America', count: counts['North America'] || 23 },
            { id: 'South America', label: '  ↳ South America', count: counts['South America'] || 12 },
            { id: 'Oceania', label: 'Oceania', count: counts.Oceania || 14 }
        ];
        pop.innerHTML = `
            <div class="flags-pop-title">Distribution · 195 UN States</div>
            ${rows.map((r) => `
                <button type="button" class="flags-pop-row ${fs.region === r.id ? 'is-active' : ''}" data-pop-region="${r.id}">
                    <span>${esc(r.label)}</span>
                    <span class="flags-pop-count">${r.count}</span>
                </button>
            `).join('')}
            <div class="flags-pop-note">
                193 UN member states + 2 UN observer states (Palestine, Vatican City). Transcontinental flags (e.g. Turkey, Russia) match both regions when filtering.
            </div>
        `;
        pop.querySelectorAll('[data-pop-region]').forEach((btn) => {
            btn.addEventListener('click', () => {
                setRegion(btn.dataset.popRegion);
                toggleCountPopover(false);
            });
        });
    }

    function renderCountryDropdown() {
        const list = document.getElementById('flagsDdList');
        if (!list) return;
        const q = norm(fs.pickerSearch);
        const matches = COUNTRIES.filter((c) => !q || norm(`${c.name} ${c.code} ${c.capital}`).includes(q));
        list.innerHTML = matches.map((c) => `
            <button type="button" class="flags-dd-item ${c.code === fs.selectedCode ? 'is-active' : ''}" data-dd-code="${c.code}">
                <img src="${flagSrc(c.code)}" alt="" loading="lazy" decoding="async" draggable="false">
                <span class="flags-dd-item-name">${esc(c.name)}</span>
                <span class="flags-dd-item-region">${esc(c.code.toUpperCase())}</span>
            </button>
        `).join('') || `<div style="padding:14px;text-align:center;color:#94A3B8;font-size:12px;">No matches</div>`;
        list.querySelectorAll('[data-dd-code]').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectCountry(btn.dataset.ddCode, true);
                toggleCountryDropdown(false);
            });
        });
    }

    function renderRegionPills() {
        const wrap = document.getElementById('flagsRegionPills');
        if (!wrap) return;
        const counts = data.counts || {};
        const tabs = [
            { id: 'all', label: 'All', count: counts.all || 195 },
            { id: 'Africa', label: 'Africa', count: counts.Africa || 54 },
            { id: 'Asia', label: 'Asia', count: counts.Asia || 48 },
            { id: 'Europe', label: 'Europe', count: counts.Europe || 44 },
            { id: 'Americas', label: 'Americas', count: counts.Americas || 35 },
            { id: 'North America', label: 'North America', count: counts['North America'] || 23 },
            { id: 'South America', label: 'South America', count: counts['South America'] || 12 },
            { id: 'Oceania', label: 'Oceania', count: counts.Oceania || 14 }
        ];
        wrap.innerHTML = tabs.map((t) => `
            <button type="button" class="flags-reg-pill ${fs.region === t.id ? 'is-active' : ''}" data-pill-region="${t.id}">
                <span>${esc(t.label)}</span>
                <span class="flags-reg-pill-count">${t.count}</span>
            </button>
        `).join('');
        wrap.querySelectorAll('[data-pill-region]').forEach((btn) => {
            btn.addEventListener('click', () => setRegion(btn.dataset.pillRegion));
        });
    }

    function buildColorCardsHtml(c) {
        return c.colors.map((hx, idx) => {
            const sp = colorSpecs(hx);
            const ink = inkOnHex(hx);
            const ral = findNearestRal(hx);
            const detailUrl = `color.html?hex=${hx.slice(1)}&name=${encodeURIComponent(`${c.name} ${idx + 1}`)}&bits=8`;
            return `
            <div class="flags-dcolor-card">
                <div class="flags-dcolor-swatch" style="background:${hx};color:${ink};">
                    <span>${sp.hex}</span>
                    <span style="opacity:0.75;font-size:10px;">#${idx + 1}</span>
                </div>
                <div class="flags-dcolor-body">
                    <div class="flags-dcolor-spec"><strong>RGB</strong><code data-copy-val="rgb(${sp.rgb})" data-copy-lbl="RGB">${sp.rgb}</code></div>
                    <div class="flags-dcolor-spec"><strong>CMYK</strong><code data-copy-val="cmyk(${sp.cmyk})" data-copy-lbl="CMYK">${sp.cmyk}</code></div>
                    <div class="flags-dcolor-spec"><strong>OKLCH</strong><code data-copy-val="oklch(${sp.oklch})" data-copy-lbl="OKLCH">${sp.oklch}</code></div>
                    <div class="flags-dcolor-spec"><strong>Contrast</strong><span>W ${sp.vsWhite}:1 · B ${sp.vsBlack}:1</span></div>
                    ${ral ? `<div class="flags-dcolor-spec"><strong>Near RAL</strong><a href="standards.html?tab=ral&num=${encodeURIComponent(ral.num)}" style="color:inherit;text-decoration:none;border-bottom:1px dotted currentColor;">RAL ${esc(ral.num)}</a></div>` : ''}
                    <div class="flags-dcolor-actions">
                        <button type="button" class="flags-mini-btn" data-copy-val="${sp.hex}" data-copy-lbl="HEX">Copy</button>
                        <button type="button" class="flags-mini-btn" data-pin-hex="${sp.hex}" data-pin-lbl="${esc(c.code.toUpperCase() + '-' + (idx + 1))}">Pin</button>
                        <a class="flags-mini-btn" href="${detailUrl}">Inspect</a>
                    </div>
                </div>
            </div>`;
        }).join('');
    }

    function bindCardActions(scope) {
        scope.querySelectorAll('[data-copy-val]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                copyVal(el.dataset.copyVal, el.dataset.copyLbl || 'Value');
            });
        });
        scope.querySelectorAll('[data-pin-hex]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                pinColor(el.dataset.pinHex, el.dataset.pinLbl);
            });
        });
    }

    function buildExpandedDetailHtml(c) {
        const paletteUrl = `tools.html?tool=palette-gen&colors=${c.colors.map((h) => h.slice(1)).join(',')}`;
        const expColorsHtml = c.colors.map((hx, idx) => {
            const cname = getColorDisplayName(hx, c.code, idx);
            const detailUrl = `color.html?hex=${hx.slice(1)}&name=${encodeURIComponent(cname)}&bits=8`;
            return `
                <a class="flags-exp-color-row" href="${detailUrl}">
                    <span class="flags-exp-color-dot" style="background:${hx};"></span>
                    <span class="flags-exp-color-name">${esc(cname)}</span>
                    <span class="flags-exp-color-arrow">${ICON_ARROW}</span>
                </a>
            `;
        }).join('');

        return `
            <div class="flags-row-detail">
                <div class="flags-exp-left">
                    <h3 class="flags-exp-title">${esc(c.name)} Flag</h3>
                    <p class="flags-exp-desc">${esc(getFlagDescription(c))}</p>
                    <div class="flags-exp-actions">
                        <button type="button" class="flags-exp-primary" data-row-guide="${c.code}">
                            <span>Color guide</span>
                            ${ICON_ARROW}
                        </button>
                        <button type="button" class="flags-exp-link" data-row-fly="${c.code}">
                            <span>Fly flag</span>
                            ${ICON_UP}
                        </button>
                        <a class="flags-exp-link" href="${paletteUrl}">
                            <span>Open palette</span>
                            ${ICON_PALETTE}
                        </a>
                    </div>
                </div>
                <div class="flags-exp-colors">${expColorsHtml}</div>
            </div>
        `;
    }

    function bindExpandedActions(scope) {
        scope.querySelectorAll('[data-row-fly]').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectCountry(btn.dataset.rowFly, true);
                setHeroView('flag');
                global.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
        scope.querySelectorAll('[data-row-guide]').forEach((btn) => {
            btn.addEventListener('click', () => {
                global.location.href = `flag.html?code=${encodeURIComponent(btn.dataset.rowGuide)}`;
            });
        });
    }

    function toggleRowExpand(code) {
        const listEl = document.getElementById('flagsList');
        if (!listEl) return;

        const prevCode = fs.expandedCode;
        const nextCode = prevCode === code ? null : code;
        fs.expandedCode = nextCode;

        // Smoothly collapse previously open row without touching any other rows
        if (prevCode) {
            const prevWrap = listEl.querySelector(`.flags-row-wrap[data-row-code="${prevCode}"]`);
            if (prevWrap) {
                prevWrap.classList.remove('is-expanded');
                const prevBtn = prevWrap.querySelector('[data-toggle-code]');
                if (prevBtn) prevBtn.setAttribute('aria-expanded', 'false');
            }
        }

        // Smoothly drop down the newly opened row in place
        if (nextCode) {
            const wrap = listEl.querySelector(`.flags-row-wrap[data-row-code="${nextCode}"]`);
            const c = BY_CODE.get(nextCode);
            if (wrap && c) {
                const inner = wrap.querySelector('.flags-row-collapse-inner');
                if (inner && !inner.firstElementChild) {
                    inner.innerHTML = buildExpandedDetailHtml(c);
                    bindExpandedActions(inner);
                }
                // Force layout so grid-template-rows transitions cleanly from 0fr -> 1fr
                void wrap.offsetHeight;
                wrap.classList.add('is-expanded');
                const btn = wrap.querySelector('[data-toggle-code]');
                if (btn) btn.setAttribute('aria-expanded', 'true');
            }
        }
    }

    function renderList() {
        const listEl = document.getElementById('flagsList');
        const totalEl = document.getElementById('flagsTotalLabel');
        const clearBtn = document.getElementById('flagsClearBtn');
        if (!listEl) return;

        const filtered = getFilteredCountries();
        const isFiltered = fs.region !== 'all' || Boolean(fs.colorBucket) || Boolean(fs.query.trim());
        if (totalEl) totalEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'FLAG' : 'FLAGS'}`;
        if (clearBtn) clearBtn.classList.toggle('hidden', !isFiltered);

        if (!filtered.length) {
            listEl.innerHTML = `<div class="flags-empty">No flags match your current search or filter.</div>`;
            return;
        }

        listEl.innerHTML = filtered.map((c) => {
            const expanded = fs.expandedCode === c.code;
            const segs = c.colors.map((hx, idx) => {
                const cname = getColorDisplayName(hx, c.code, idx);
                return `
                <button type="button" class="flags-strip-seg" data-detail-hex="${hx}" data-detail-name="${esc(cname)}" style="background:${hx};color:${inkOnHex(hx)};" title="View color details for ${esc(cname)} (${hx})">
                    <span>${hx}</span>
                </button>`;
            }).join('');

            return `
            <div class="flags-row-wrap ${expanded ? 'is-expanded' : ''}" data-row-code="${c.code}" role="listitem">
                <div class="flags-row">
                    <button type="button" class="flags-row-id" data-focus-code="${c.code}" title="Focus ${esc(c.name)} on globe">
                        <img class="flags-row-thumb" src="${flagSrc(c.code)}" alt="${esc(c.name)} flag" loading="lazy" decoding="async" draggable="false">
                        <div class="flags-row-text">
                            <div class="flags-row-name">${esc(c.name)}</div>
                            <div class="flags-row-region">${esc(c.displayRegion)}</div>
                        </div>
                    </button>
                    <div class="flags-strip">${segs}</div>
                    <button type="button" class="flags-expand-btn" data-toggle-code="${c.code}" aria-expanded="${expanded}" aria-label="Toggle ${esc(c.name)} color guide">
                        ${ICON_CHEVRON}
                    </button>
                </div>
                <div class="flags-row-collapse">
                    <div class="flags-row-collapse-inner">${expanded ? buildExpandedDetailHtml(c) : ''}</div>
                </div>
            </div>`;
        }).join('');

        listEl.querySelectorAll('[data-detail-hex]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(btn.dataset.detailHex, { name: btn.dataset.detailName, bits: 8 });
                    return;
                }
                global.location.href = `color.html?hex=${btn.dataset.detailHex.slice(1)}&name=${encodeURIComponent(btn.dataset.detailName)}&bits=8`;
            });
        });

        listEl.querySelectorAll('[data-focus-code]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const code = btn.dataset.focusCode;
                selectCountry(code, true);
                global.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });

        listEl.querySelectorAll('[data-toggle-code]').forEach((btn) => {
            btn.addEventListener('click', () => {
                toggleRowExpand(btn.dataset.toggleCode);
            });
        });

        bindExpandedActions(listEl);

        listEl.querySelectorAll('[data-copy-css]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const cols = btn.dataset.copyCss.split(',').map((s) => s.trim());
                const slug = btn.dataset.cssName || 'flag';
                const css = `:root {\n${cols.map((hx, i) => `  --flag-${slug}-${i + 1}: ${hx};`).join('\n')}\n}`;
                copyVal(css, 'CSS variables');
            });
        });

        bindCardActions(listEl);
        setupScrollReveal(listEl);
    }

    function renderGuidesGrid() {
        const mount = document.getElementById('flagsGuidesMount');
        if (!mount) return;
        const filtered = getFilteredCountries();
        const groups = REGION_ORDER.map((reg) => ({
            reg,
            items: filtered.filter((c) => c.region === reg)
        })).filter((g) => g.items.length > 0);

        mount.innerHTML = groups.map((g) => `
            <div class="flags-guides-group">
                <div class="flags-guides-group-head">
                    <span>${esc(g.reg)}</span>
                    <span style="opacity:0.6;">(${g.items.length})</span>
                </div>
                <div class="flags-guides-grid">
                    ${g.items.map((c) => `
                        <button type="button" class="flags-guide-pill" data-guide-code="${c.code}">
                            <img src="${flagSrc(c.code)}" alt="" loading="lazy" decoding="async" draggable="false">
                            <span>${esc(c.name)}</span>
                        </button>
                    `).join('')}
                </div>
            </div>
        `).join('');

        mount.querySelectorAll('[data-guide-code]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const code = btn.dataset.guideCode;
                global.location.href = `flag.html?code=${encodeURIComponent(code)}`;
            });
        });
        setupScrollReveal(document.getElementById('flagsGuidesSection'));
    }

    // =========================================================================
    // ACTIONS
    // =========================================================================
    function selectCountry(code, rotateGlobe) {
        const c = BY_CODE.get(code);
        if (!c) return;
        fs.selectedCode = code;
        loadFlagImg(code);
        renderHero();
        if (rotateGlobe) focusGlobeOn(c, false);
        try {
            const url = new URL(global.location.href);
            url.searchParams.set('country', code);
            global.history.replaceState({}, '', url.toString());
        } catch (err) { /* ignore */ }
    }

    function setRegion(region) {
        fs.region = region || 'all';
        const sel = document.getElementById('flagsRegionSelect');
        if (sel) sel.value = fs.region;
        renderRegionPills();
        renderCountPopover();
        renderList();
        renderGuidesGrid();
        // Focus first matching country if current isn't in filtered list
        const filtered = getFilteredCountries();
        if (filtered.length && !filtered.some((c) => c.code === fs.selectedCode)) {
            selectCountry(filtered[0].code, true);
        }
    }

    function toggleCountPopover(force) {
        fs.countOpen = typeof force === 'boolean' ? force : !fs.countOpen;
        const pop = document.getElementById('flagsCountPopover');
        const btn = document.getElementById('flagsCountBtn');
        if (pop) pop.classList.toggle('hidden', !fs.countOpen);
        if (btn) btn.setAttribute('aria-expanded', String(fs.countOpen));
        if (fs.countOpen) renderCountPopover();
    }

    function toggleCountryDropdown(force) {
        fs.pickerOpen = typeof force === 'boolean' ? force : !fs.pickerOpen;
        const dd = document.getElementById('flagsCountryDropdown');
        const btn = document.getElementById('flagsCountryTrigger');
        if (dd) dd.classList.toggle('hidden', !fs.pickerOpen);
        if (btn) btn.setAttribute('aria-expanded', String(fs.pickerOpen));
        if (fs.pickerOpen) {
            fs.pickerSearch = '';
            const inp = document.getElementById('flagsDdSearch');
            if (inp) {
                inp.value = '';
                setTimeout(() => inp.focus(), 20);
            }
            renderCountryDropdown();
        }
    }

    function cycleCountry(dir) {
        const list = getFilteredCountries();
        const pool = list.length ? list : COUNTRIES;
        if (!pool.length) return;
        const idx = pool.findIndex((c) => c.code === fs.selectedCode);
        const nextIdx = (idx + dir + pool.length) % pool.length;
        selectCountry(pool[nextIdx].code, true);
    }

    // =========================================================================
    // FULL COLOR GUIDE MODAL
    // =========================================================================
    function openGuideModal(code) {
        const c = BY_CODE.get(code || fs.selectedCode);
        const modal = document.getElementById('flagsGuideModal');
        if (!c || !modal) return;

        document.getElementById('flagsGuideHeadImg').src = flagSrc(c.code);
        document.getElementById('flagsGuideModalTitle').textContent = `${c.name} — Flag Color Guide`;
        document.getElementById('flagsGuideHeadSub').textContent = `${c.displayRegion} · ${c.colors.length} official tones`;

        const body = document.getElementById('flagsGuideModalBody');
        const cssVars = `:root {\n${c.colors.map((hx, i) => `  --flag-${c.code}-${i + 1}: ${hx};`).join('\n')}\n}`;
        body.innerHTML = `
            <div class="flags-guide-hero-preview">
                <img src="${flagSrc(c.code)}" alt="${esc(c.name)} flag" draggable="false">
                <div class="flags-guide-kv" style="flex:1;">
                    <div>Country: <strong>${esc(c.name)}</strong></div>
                    <div>ISO Code: <strong>${esc(c.code.toUpperCase())}</strong></div>
                    <div>Capital: <strong>${esc(c.capital)}</strong></div>
                    <div>Region: <strong>${esc(c.displayRegion)}</strong></div>
                    <div>Aspect Ratio: <strong>${esc(c.ratio)}</strong></div>
                    <div>Coordinates: <strong>${c.lat.toFixed(2)}°, ${c.lng.toFixed(2)}°</strong></div>
                </div>
            </div>

            <div class="flags-strip" style="height:48px;">
                ${c.colors.map((hx) => `<button type="button" class="flags-strip-seg" data-copy-val="${hx}" data-copy-lbl="HEX" style="background:${hx};color:${inkOnHex(hx)};"><span>${hx}</span></button>`).join('')}
            </div>

            <div class="flags-detail-colors">${buildColorCardsHtml(c)}</div>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
                <button type="button" class="btn btn-sm" id="flagsGuideFlyTrigger">${ICON_WIND}<span>Fly this flag</span></button>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" data-copy-val="${esc(c.colors.join(', '))}" data-copy-lbl="HEX list">Copy HEX list</button>
                    <button type="button" class="btn btn-sm btn-primary" data-copy-val="${esc(cssVars)}" data-copy-lbl="CSS variables">Copy CSS</button>
                </div>
            </div>
        `;
        bindCardActions(body);
        const flyBtn = document.getElementById('flagsGuideFlyTrigger');
        if (flyBtn) {
            flyBtn.addEventListener('click', () => {
                closeGuideModal();
                selectCountry(c.code, true);
                setHeroView('flag');
                global.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
        modal.classList.add('open');
    }

    function closeGuideModal() {
        const modal = document.getElementById('flagsGuideModal');
        if (modal) modal.classList.remove('open');
    }

    // =========================================================================
    // IN-PLACE HERO WAVING FLAG ("FLY FLAG" <-> "SHOW GLOBE")
    // =========================================================================
    const flagBitmapCache = new Map();

    function getFlagBitmap(code) {
        if (flagBitmapCache.has(code)) return flagBitmapCache.get(code);
        const img = loadFlagImg(code);
        if (!img || !img.naturalWidth || !img.naturalHeight) return null;
        const aspect = img.naturalWidth / img.naturalHeight;
        const bw = 1024;
        const bh = Math.max(128, Math.round(bw / aspect));
        const off = document.createElement('canvas');
        off.width = bw;
        off.height = bh;
        const octx = off.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(img, 0, 0, bw, bh);
        flagBitmapCache.set(code, off);
        return off;
    }

    function computeWaveProfile(u, phase, amp) {
        const env = Math.pow(u, 0.85);
        const yOff = (
            Math.sin(u * Math.PI * 2.1 - phase) * amp +
            Math.sin(u * Math.PI * 4.2 - phase * 1.35 + 0.65) * (amp * 0.14)
        ) * env;
        const slope = (
            Math.cos(u * Math.PI * 2.1 - phase) * 2.1 +
            Math.cos(u * Math.PI * 4.2 - phase * 1.35 + 0.65) * 0.59
        ) * env;
        return { yOff, slope };
    }

    function renderWavingFlagToCanvas(canvas, code, phase, windPct, withPole) {
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(260, rect.width);
        const h = Math.max(180, rect.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
        }
        const ctx = canvas.getContext('2d');
        // Work directly in exact device pixels to eliminate subpixel strip seams!
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (!withPole) ctx.clearRect(0, 0, pw, ph);

        const c = BY_CODE.get(code);
        const bmp = c ? getFlagBitmap(c.code) : null;
        if (!bmp) return;

        const aspect = bmp.width / bmp.height;
        const padX = (withPole ? 80 : Math.max(14, w * 0.045)) * dpr;
        const padY = (withPole ? 110 : Math.max(28, h * 0.14)) * dpr;
        const poleAnchorX = Math.max(76, w * 0.22) * dpr;
        const maxW = pw - (withPole ? (poleAnchorX + padX) : padX * 2);
        const maxH = ph - padY * 2;
        let fw = Math.min(maxW, (withPole ? 430 : 520) * dpr);
        let fh = fw / aspect;
        if (fh > maxH) {
            fh = maxH;
            fw = fh * aspect;
        }
        const amp = (withPole ? (7 + windPct * 0.13) : (8 + windPct * 0.15)) * dpr;

        // Build exact cumulative arc-length table for smooth 3D foreshortening
        const samples = 256;
        const uToX = new Float32Array(samples);
        let accumX = 0;
        for (let i = 0; i < samples; i++) {
            const u = i / (samples - 1);
            const { slope } = computeWaveProfile(u, phase, amp);
            const compress = 1 - Math.min(0.13, (slope * slope) * 0.011);
            uToX[i] = accumX;
            accumX += compress;
        }
        const stepX = fw / (samples - 1);
        const totalDrawW = accumX * stepX;
        const startX = Math.round(withPole ? (poleAnchorX + 5 * dpr) : (pw - totalDrawW) / 2);
        const startY = withPole ? (62 * dpr) : (ph - fh) / 2;
        const destW = Math.max(1, Math.round(totalDrawW));

        // Invert u(x) for every single integer device pixel column (ZERO overlap, ZERO gaps!)
        const uArr = new Float32Array(destW);
        const yArr = new Float32Array(destW);
        const sArr = new Float32Array(destW);
        let sIdx = 0;
        for (let px = 0; px < destW; px++) {
            const target = px / stepX;
            while (sIdx < samples - 2 && uToX[sIdx + 1] < target) sIdx++;
            const a = uToX[sIdx];
            const b = uToX[sIdx + 1];
            const t = b > a ? (target - a) / (b - a) : 0;
            const u = (sIdx + t) / (samples - 1);
            const wv = computeWaveProfile(u, phase, amp);
            uArr[px] = u;
            yArr[px] = startY + wv.yOff;
            sArr[px] = wv.slope;
        }

        // Smooth flag layer on dedicated scratch canvas (so source-atop shading never touches background/pole)
        if (!renderWavingFlagToCanvas._layer) {
            renderWavingFlagToCanvas._layer = document.createElement('canvas');
        }
        const layer = renderWavingFlagToCanvas._layer;
        if (layer.width !== pw || layer.height !== ph) {
            layer.width = pw;
            layer.height = ph;
        }
        const lctx = layer.getContext('2d');
        lctx.setTransform(1, 0, 0, 1, 0, 0);
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, pw, ph);
        lctx.imageSmoothingEnabled = true;
        lctx.imageSmoothingQuality = 'high';

        // Clip to exact silky-smooth top & bottom wave silhouette curves
        lctx.save();
        lctx.beginPath();
        lctx.moveTo(startX, yArr[0]);
        for (let px = 2; px < destW; px += 2) {
            lctx.lineTo(startX + px, yArr[px]);
        }
        lctx.lineTo(startX + destW, yArr[destW - 1]);
        lctx.lineTo(startX + destW, yArr[destW - 1] + fh);
        for (let px = destW - 2; px >= 0; px -= 2) {
            lctx.lineTo(startX + px, yArr[px] + fh);
        }
        lctx.closePath();
        lctx.clip();

        // Draw exact 1-physical-pixel columns from cached raster bitmap (ZERO seams, ZERO per-slice alpha!)
        for (let px = 0; px < destW; px++) {
            const u = uArr[px];
            const uNext = px + 1 < destW ? uArr[px + 1] : 1;
            const sx = u * bmp.width;
            const sw = Math.max(0.75, (uNext - u) * bmp.width);
            lctx.drawImage(bmp, sx, 0, sw, bmp.height, startX + px, yArr[px] - 0.5, 1.05, fh + 1.0);
        }
        lctx.restore();

        // ONE continuous hardware-interpolated lighting gradient across the entire flag (ZERO vertical banding!)
        lctx.save();
        lctx.globalCompositeOperation = 'source-atop';

        const shadeGrad = lctx.createLinearGradient(startX, 0, startX + destW, 0);
        const stops = 40;
        for (let k = 0; k <= stops; k++) {
            const frac = k / stops;
            const px = Math.min(destW - 1, Math.round(frac * (destW - 1)));
            const normSlope = Math.max(-1, Math.min(1, sArr[px] * 0.46));
            if (normSlope >= 0) {
                shadeGrad.addColorStop(frac, `rgba(255,255,255,${(normSlope * 0.19).toFixed(3)})`);
            } else {
                shadeGrad.addColorStop(frac, `rgba(5,12,28,${(-normSlope * 0.28).toFixed(3)})`);
            }
        }
        lctx.fillStyle = shadeGrad;
        lctx.fillRect(startX - 1, 0, destW + 2, ph);

        // Smooth continuous left sewn hoist hem gradient
        const hemW = Math.max(5 * dpr, destW * 0.026);
        const hemGrad = lctx.createLinearGradient(startX, 0, startX + hemW, 0);
        hemGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
        hemGrad.addColorStop(0.55, 'rgba(255,255,255,0.10)');
        hemGrad.addColorStop(0.78, 'rgba(0,0,0,0.20)');
        hemGrad.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = hemGrad;
        lctx.fillRect(startX, 0, hemW + 1, ph);

        // Subtle vertical silk sheen across the entire surface
        const sheen = lctx.createLinearGradient(0, startY - amp, 0, startY + fh + amp);
        sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
        sheen.addColorStop(0.48, 'rgba(255,255,255,0)');
        sheen.addColorStop(1, 'rgba(0,0,0,0.11)');
        lctx.fillStyle = sheen;
        lctx.fillRect(startX - 1, 0, destW + 2, ph);
        lctx.restore();

        // Composite finished silky-smooth flag onto main canvas
        ctx.drawImage(layer, 0, 0);
    }

    function drawHeroWaveFrame() {
        if (fs.heroView !== 'flag' || !heroInView || document.hidden) {
            fs.heroWaveRaf = null;
            return;
        }
        const canvas = document.getElementById('flagsHeroWaveCanvas');
        if (!canvas) return;
        fs.heroWavePhase += 0.042 * (fs.heroWind / 55);
        renderWavingFlagToCanvas(canvas, fs.selectedCode, fs.heroWavePhase, fs.heroWind, false);
        fs.heroWaveRaf = global.requestAnimationFrame(drawHeroWaveFrame);
    }

    function setHeroView(view) {
        const next = view === 'flag' ? 'flag' : 'globe';
        fs.heroView = next;
        const stack = document.getElementById('flagsHeroStageStack');
        const flyBtn = document.getElementById('flagsFlyBtn');
        const hint = document.getElementById('flagsStageHint');
        const windWrap = document.getElementById('flagsHeroWindWrap');
        if (stack) stack.classList.toggle('is-flying', next === 'flag');
        if (hint) hint.classList.toggle('hidden', next === 'flag');
        if (windWrap) windWrap.classList.toggle('hidden', next !== 'flag');
        if (flyBtn) {
            flyBtn.setAttribute('aria-pressed', String(next === 'flag'));
            flyBtn.innerHTML = next === 'flag'
                ? `${ICON_GLOBE}<span>Show globe</span>`
                : `${ICON_WIND}<span>Fly flag</span>`;
        }
        if (next === 'flag') {
            stopGlobe();
            loadFlagImg(fs.selectedCode);
            ensureHeroWaveRunning();
        } else {
            stopHeroWave();
            ensureGlobeRunning();
        }
    }

    // =========================================================================
    // INTERACTIVE WAVING CLOTH FLAG MODAL ("FLY FLAG")
    // =========================================================================
    function openFlyModal(code) {
        const c = BY_CODE.get(code || fs.selectedCode);
        const modal = document.getElementById('flagsFlyModal');
        if (!c || !modal) return;
        fs.flyCode = c.code;
        fs.flyPaused = false;
        document.getElementById('flagsFlyPauseBtn').textContent = 'Pause';
        document.getElementById('flagsFlyHeadImg').src = flagSrc(c.code);
        document.getElementById('flagsFlyModalTitle').textContent = `${c.name}`;
        document.getElementById('flagsFlyHeadSub').textContent = `${c.displayRegion} · Ratio ${c.ratio} · ${c.colors.join(' · ')}`;

        const pal = document.getElementById('flagsFlyPalette');
        pal.innerHTML = c.colors.map((hx, idx) => {
            const cname = getColorDisplayName(hx, c.code, idx);
            return `<button type="button" style="background:${hx};color:${inkOnHex(hx)};" data-fly-detail-hex="${hx}" data-fly-detail-name="${esc(cname)}" title="View color details for ${esc(cname)} (${hx})">${hx}</button>`;
        }).join('');
        pal.querySelectorAll('[data-fly-detail-hex]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(btn.dataset.flyDetailHex, { name: btn.dataset.flyDetailName, bits: 8 });
                    return;
                }
                global.location.href = `color.html?hex=${btn.dataset.flyDetailHex.slice(1)}&name=${encodeURIComponent(btn.dataset.flyDetailName)}&bits=8`;
            });
        });

        modal.classList.add('open');
        loadFlagImg(c.code);
        if (fs.flyRaf) global.cancelAnimationFrame(fs.flyRaf);
        fs.flyRaf = global.requestAnimationFrame(drawWaveFrame);
    }

    function closeFlyModal() {
        const modal = document.getElementById('flagsFlyModal');
        if (modal) modal.classList.remove('open');
        if (fs.flyRaf) {
            global.cancelAnimationFrame(fs.flyRaf);
            fs.flyRaf = null;
        }
    }

    function drawWaveFrame() {
        const modal = document.getElementById('flagsFlyModal');
        const canvas = document.getElementById('flagsWaveCanvas');
        if (!modal || !modal.classList.contains('open') || !canvas) return;

        const rect = canvas.getBoundingClientRect();
        const w = Math.max(300, rect.width);
        const h = Math.max(220, rect.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        if (fs.flyBg === 'sky') {
            bgGrad.addColorStop(0, '#1D4ED8');
            bgGrad.addColorStop(0.55, '#60A5FA');
            bgGrad.addColorStop(1, '#DBEAFE');
        } else if (fs.flyBg === 'night') {
            bgGrad.addColorStop(0, '#020617');
            bgGrad.addColorStop(0.65, '#0F172A');
            bgGrad.addColorStop(1, '#1E293B');
        } else if (fs.flyBg === 'light') {
            bgGrad.addColorStop(0, '#F1F5F9');
            bgGrad.addColorStop(1, '#CBD5E1');
        } else {
            bgGrad.addColorStop(0, '#071430');
            bgGrad.addColorStop(1, '#0F2557');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        const c = BY_CODE.get(fs.flyCode);
        const img = c ? loadFlagImg(c.code) : null;
        const speed = fs.flyWind / 60;
        if (!fs.flyPaused) fs.flyPhase += 0.055 * speed;

        // Pole geometry
        const poleX = Math.max(76, w * 0.22);
        const poleTop = 44;
        const poleGrad = ctx.createLinearGradient(poleX - 6, 0, poleX + 6, 0);
        poleGrad.addColorStop(0, '#64748B');
        poleGrad.addColorStop(0.4, '#F1F5F9');
        poleGrad.addColorStop(0.8, '#475569');
        poleGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = poleGrad;
        ctx.fillRect(poleX - 5, poleTop, 10, h - poleTop + 10);

        // Golden finial ball
        const finGrad = ctx.createRadialGradient(poleX - 3, poleTop - 7, 2, poleX, poleTop - 4, 11);
        finGrad.addColorStop(0, '#FEF08A');
        finGrad.addColorStop(0.5, '#EAB308');
        finGrad.addColorStop(1, '#854D0E');
        ctx.fillStyle = finGrad;
        ctx.beginPath();
        ctx.arc(poleX, poleTop - 5, 10, 0, Math.PI * 2);
        ctx.fill();

        // Draw seamless waving flag using the exact same anti-banding renderer
        renderWavingFlagToCanvas(canvas, fs.flyCode, fs.flyPhase, fs.flyWind, true);

        fs.flyRaf = global.requestAnimationFrame(drawWaveFrame);
    }

    // =========================================================================
    // BOOTSTRAP
    // =========================================================================
    function bindEvents() {
        document.getElementById('flagsCountBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleCountryDropdown(false);
            toggleCountPopover();
        });

        document.getElementById('flagsCountryTrigger').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleCountPopover(false);
            toggleCountryDropdown();
        });

        document.getElementById('flagsDdSearch').addEventListener('input', (e) => {
            fs.pickerSearch = e.target.value;
            renderCountryDropdown();
        });

        document.getElementById('flagsShuffleBtn').addEventListener('click', () => {
            const list = getFilteredCountries();
            const pool = list.length > 1 ? list.filter((c) => c.code !== fs.selectedCode) : COUNTRIES;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            if (pick) selectCountry(pick.code, true);
        });

        document.getElementById('flagsFlyBtn').addEventListener('click', () => {
            setHeroView(fs.heroView === 'flag' ? 'globe' : 'flag');
        });
        document.getElementById('flagsHeroWindSlider').addEventListener('input', (e) => {
            fs.heroWind = Number(e.target.value);
        });
        document.getElementById('flagsGuideBtn').addEventListener('click', () => {
            global.location.href = `flag.html?code=${encodeURIComponent(fs.selectedCode)}`;
        });
        document.getElementById('flagsPrevBtn').addEventListener('click', () => cycleCountry(-1));
        document.getElementById('flagsNextBtn').addEventListener('click', () => cycleCountry(1));

        document.getElementById('flagsSearchInput').addEventListener('input', (e) => {
            fs.query = e.target.value;
            if (searchRaf) global.cancelAnimationFrame(searchRaf);
            searchRaf = global.requestAnimationFrame(() => {
                searchRaf = null;
                renderList();
                renderGuidesGrid();
            });
        });

        document.getElementById('flagsRegionSelect').addEventListener('change', (e) => setRegion(e.target.value));

        document.querySelectorAll('#flagsColorFilters .flags-color-dot-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const col = btn.dataset.color;
                fs.colorBucket = fs.colorBucket === col ? '' : col;
                document.querySelectorAll('#flagsColorFilters .flags-color-dot-btn').forEach((b) => {
                    b.classList.toggle('is-active', b.dataset.color === fs.colorBucket);
                });
                renderList();
                renderGuidesGrid();
            });
        });

        document.getElementById('flagsClearBtn').addEventListener('click', () => {
            fs.query = '';
            fs.region = 'all';
            fs.colorBucket = '';
            document.getElementById('flagsSearchInput').value = '';
            document.getElementById('flagsRegionSelect').value = 'all';
            document.querySelectorAll('#flagsColorFilters .flags-color-dot-btn').forEach((b) => b.classList.remove('is-active'));
            renderRegionPills();
            renderList();
            renderGuidesGrid();
        });

        // Fly modal controls
        document.getElementById('btnCloseFlyModal').addEventListener('click', closeFlyModal);
        document.getElementById('flagsFlyModal').addEventListener('click', (e) => {
            if (e.target.id === 'flagsFlyModal') closeFlyModal();
        });
        document.getElementById('flagsWindSlider').addEventListener('input', (e) => {
            fs.flyWind = Number(e.target.value);
            document.getElementById('flagsWindVal').textContent = `${fs.flyWind}%`;
        });
        document.querySelectorAll('[data-fly-bg]').forEach((btn) => {
            btn.addEventListener('click', () => { fs.flyBg = btn.dataset.flyBg; });
        });
        document.getElementById('flagsFlyPauseBtn').addEventListener('click', (e) => {
            fs.flyPaused = !fs.flyPaused;
            e.target.textContent = fs.flyPaused ? 'Resume' : 'Pause';
        });
        document.getElementById('flagsFlySnapBtn').addEventListener('click', () => {
            const canvas = document.getElementById('flagsWaveCanvas');
            if (!canvas) return;
            try {
                const a = document.createElement('a');
                a.download = `flag-${fs.flyCode || 'atlas'}.png`;
                a.href = canvas.toDataURL('image/png');
                a.click();
            } catch (err) {
                if (App.UI) App.UI.showToast('Unable to export PNG in this context', true);
            }
        });

        // Guide modal controls
        document.getElementById('btnCloseFlagsGuideModal').addEventListener('click', closeGuideModal);
        document.getElementById('flagsGuideModal').addEventListener('click', (e) => {
            if (e.target.id === 'flagsGuideModal') closeGuideModal();
        });

        // Dismiss popovers & modals
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#flagsCountWrap')) toggleCountPopover(false);
            if (!e.target.closest('#flagsCountryPickerWrap')) toggleCountryDropdown(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                toggleCountPopover(false);
                toggleCountryDropdown(false);
                closeFlyModal();
                closeGuideModal();
            }
        });
    }

    function init() {
        const main = document.getElementById('flagsPageMain');
        if (!main || !COUNTRIES.length) return;

        let initialView = 'globe';
        // Read optional query params (?country=jp&region=Asia&view=flag)
        try {
            const qs = new URLSearchParams(global.location.search || '');
            const qc = (qs.get('country') || '').toLowerCase();
            if (qc && BY_CODE.has(qc)) fs.selectedCode = qc;
            const qr = qs.get('region');
            if (qr && ['Africa', 'Asia', 'Europe', 'Americas', 'North America', 'South America', 'Oceania'].includes(qr)) {
                fs.region = qr;
            }
            if (qs.get('view') === 'flag') initialView = 'flag';
        } catch (err) { /* ignore */ }

        initWorldDots();
        main.innerHTML = buildSkeletonHtml();
        const regSel = document.getElementById('flagsRegionSelect');
        if (regSel) regSel.value = fs.region;

        focusGlobeOn(BY_CODE.get(fs.selectedCode), true);
        renderHero();
        renderRegionPills();
        renderList();
        renderGuidesGrid();
        bindEvents();
        bindGlobeEvents();
        if (initialView === 'flag') setHeroView('flag');

        // Pause canvas loops automatically when Hero scrolls offscreen or tab is hidden
        const heroEl = document.querySelector('.flags-hero');
        if (heroEl && 'IntersectionObserver' in global) {
            const heroIO = new IntersectionObserver((entries) => {
                heroInView = entries[0].isIntersecting;
                if (heroInView) {
                    if (fs.heroView === 'flag') ensureHeroWaveRunning();
                    else ensureGlobeRunning();
                } else {
                    stopGlobe();
                    stopHeroWave();
                }
            }, { threshold: 0.02 });
            heroIO.observe(heroEl);
        }
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopGlobe();
                stopHeroWave();
            } else if (heroInView) {
                if (fs.heroView === 'flag') ensureHeroWaveRunning();
                else ensureGlobeRunning();
            }
        });
    }

    App.FlagsAtlas = { init, selectCountry, setHeroView, openFlyModal, openGuideModal };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})(window);
