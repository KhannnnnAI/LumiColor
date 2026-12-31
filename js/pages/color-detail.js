(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const PSYCHOLOGY = {
        red:         { moods: 'Energetic, Bold, Passionate, Urgent, Confident',     industries: 'Food, Entertainment, Sports, Fashion, Retail' },
        orange:      { moods: 'Warm, Friendly, Playful, Creative, Inviting',        industries: 'Hospitality, E-commerce, Youth Brands, Food, Fitness' },
        yellow:      { moods: 'Optimistic, Bright, Cheerful, Alert, Energetic',     industries: 'Education, Food, Logistics, Kids, Innovation' },
        yellowgreen: { moods: 'Fresh, Lively, Organic, Innovative, Crisp',          industries: 'Eco Tech, Wellness, Agriculture, Beverages, Startups' },
        green:       { moods: 'Balanced, Natural, Growth, Calm, Trustworthy',       industries: 'Finance, Sustainability, Healthcare, Outdoor, Wellness' },
        teal:        { moods: 'Refreshing, Sophisticated, Clear, Stable, Modern',   industries: 'SaaS, Healthcare, Travel, Architecture, Spa' },
        cyan:        { moods: 'Electric, Clean, Futuristic, Open, Crisp',           industries: 'Technology, Cloud, Biotech, Water, Gaming' },
        sky:         { moods: 'Airy, Peaceful, Reliable, Friendly, Light',          industries: 'Productivity, Aviation, Social, Cloud, Wellness' },
        blue:        { moods: 'Trustworthy, Calm, Professional, Focused, Deep',     industries: 'Enterprise, Fintech, Security, Healthcare, Engineering' },
        purple:      { moods: 'Luxurious, Creative, Wise, Mysterious, Spiritual',   industries: 'Beauty, Luxury, Creative, Education, Spirituality' },
        magenta:     { moods: 'Expressive, Vibrant, Modern, Bold, Imaginative',     industries: 'Design, Music, Cosmetics, Events, Digital Art' },
        pink:        { moods: 'Playful, Warm, Affectionate, Stylish, Soft',         industries: 'Beauty, Fashion, Lifestyle, Bakery, Community' },
        neutral:     { moods: 'Timeless, Minimal, Grounded, Refined, Balanced',     industries: 'Architecture, Luxury, Editorial, Hardware, SaaS' }
    };

    const FAM_EN = {
        red: 'red', orange: 'orange', yellow: 'yellow', yellowgreen: 'yellow-green',
        green: 'green', teal: 'teal', cyan: 'cyan', sky: 'sky blue',
        blue: 'blue', purple: 'purple', magenta: 'magenta', pink: 'pink', neutral: 'neutral'
    };

    const FAM_SHADES_TITLE = {
        red: 'Shades of Red', orange: 'Shades of Orange', yellow: 'Shades of Yellow',
        yellowgreen: 'Shades of Yellow-Green', green: 'Shades of Green', teal: 'Shades of Teal',
        cyan: 'Shades of Cyan', sky: 'Shades of Sky', blue: 'Shades of Blue',
        purple: 'Shades of Purple', magenta: 'Shades of Magenta', pink: 'Shades of Pink',
        neutral: 'Shades of Neutral'
    };

    const ICON_COPY = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const ICON_HEART = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5l-1.4-1.3C5.4 14.5 2 11.4 2 7.6 2 4.5 4.4 2 7.5 2c1.7 0 3.4.8 4.5 2.1C13.1 2.8 14.8 2 16.5 2 19.6 2 22 4.5 22 7.6c0 3.8-3.4 6.9-8.6 11.6L12 20.5z"/></svg>`;
    const ICON_LINK = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
    const ICON_CONTRAST = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="4"/></svg>`;

    function clamp01(v) {
        return Math.min(1, Math.max(0, v));
    }

    function rgbToHex(r, g, b) {
        const to = (x) => Math.min(255, Math.max(0, Math.round(x))).toString(16).padStart(2, '0').toUpperCase();
        return `#${to(r)}${to(g)}${to(b)}`;
    }

    function mixRgb(a, b, t) {
        return {
            r: a.r + (b.r - a.r) * t,
            g: a.g + (b.g - a.g) * t,
            b: a.b + (b.b - a.b) * t
        };
    }

    function simColorBlind(rgb, type) {
        const m = {
            protanopia:    [0.567, 0.433, 0,     0.558, 0.442, 0,     0,     0.242, 0.758],
            deuteranopia:  [0.625, 0.375, 0,     0.700, 0.300, 0,     0,     0.300, 0.700],
            tritanopia:    [0.950, 0.050, 0,     0,     0.433, 0.567, 0,     0.475, 0.525],
            achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114]
        }[type];
        if (!m) return rgb;
        return {
            r: m[0] * rgb.r + m[1] * rgb.g + m[2] * rgb.b,
            g: m[3] * rgb.r + m[4] * rgb.g + m[5] * rgb.b,
            b: m[6] * rgb.r + m[7] * rgb.g + m[8] * rgb.b
        };
    }

    function rgbToHwb(r8, g8, b8) {
        const r = r8 / 255, g = g8 / 255, b = b8 / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const d = max - min;
        let h = 0;
        if (d > 0) {
            if (max === r) h = ((g - b) / d) % 6;
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h = (h * 60 + 360) % 360;
        }
        return { h: Math.round(h), w: Math.round(min * 100), b: Math.round((1 - max) * 100) };
    }

    function describeColor(hsl, famId) {
        const l = hsl.l;
        const s = hsl.s;
        const lightWord = l < 0.22 ? 'very dark' : l < 0.36 ? 'dark' : l < 0.62 ? 'medium' : l < 0.80 ? 'light' : 'very light';
        const satWord = s < 0.14 ? 'muted' : s < 0.38 ? 'soft' : s < 0.68 ? 'moderate' : 'vivid';
        const famWord = FAM_EN[famId] || 'color';
        return `A ${lightWord}, ${satWord} shade of ${famWord}.`;
    }

    function findNearestRal(hex) {
        const items = (App.RalTailwind && App.RalTailwind.RAL_ITEMS) || [];
        const { hexToRgb8, srgbToOklch } = App.ColorMath;
        const target = hexToRgb8(hex);
        if (!target || !items.length) return null;
        const tOk = srgbToOklch(target.r / 255, target.g / 255, target.b / 255);
        const ta = tOk.C * Math.cos((tOk.H * Math.PI) / 180);
        const tb = tOk.C * Math.sin((tOk.H * Math.PI) / 180);
        let best = null, bestD = Infinity;
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            const rgb = hexToRgb8(it.hex);
            if (!rgb) continue;
            const o = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const oa = o.C * Math.cos((o.H * Math.PI) / 180);
            const ob = o.C * Math.sin((o.H * Math.PI) / 180);
            const d = Math.hypot(tOk.L - o.L, ta - oa, tb - ob);
            if (d < bestD) { bestD = d; best = { ...it, dist: d }; }
        }
        return best;
    }

    function findTopPtMatches(r12, g12, b12, count) {
        const { srgbToOklch } = App.ColorMath;
        const tOk = srgbToOklch(r12 / 4095, g12 / 4095, b12 / 4095);
        const ta = tOk.C * Math.cos((tOk.H * Math.PI) / 180);
        const tb = tOk.C * Math.sin((tOk.H * Math.PI) / 180);
        const pools = [
            ...(App.GraphicPalette ? App.GraphicPalette.getFiltered('all').map((it) => ({ it, source: 'graphic' })) : []),
            ...(App.StandardPalette ? App.StandardPalette.getFiltered('all').map((it) => ({ it, source: 'standard' })) : [])
        ];
        const scored = [];
        for (let i = 0; i < pools.length; i++) {
            const { it, source } = pools[i];
            const o = srgbToOklch(it.r12 / 4095, it.g12 / 4095, it.b12 / 4095);
            const oa = o.C * Math.cos((o.H * Math.PI) / 180);
            const ob = o.C * Math.sin((o.H * Math.PI) / 180);
            const d = Math.hypot(tOk.L - o.L, ta - oa, tb - ob);
            const hex = rgbToHex((it.r12 * 255) / 4095, (it.g12 * 255) / 4095, (it.b12 * 255) / 4095);
            const pct = Math.max(40, Math.min(100, Math.round((1 - d / 0.65) * 100)));
            scored.push({ code: it.code, source, toneVi: it.toneVi || '', hex, dist: d, pct });
        }
        scored.sort((a, b) => a.dist - b.dist);
        const seen = new Set();
        const out = [];
        for (const s of scored) {
            if (seen.has(s.code)) continue;
            seen.add(s.code);
            out.push(s);
            if (out.length >= count) break;
        }
        return out;
    }

    function buildTailwindScale(baseHex) {
        const { hexToRgb8, srgbToOklch, oklchToSrgb } = App.ColorMath;
        const rgb = hexToRgb8(baseHex) || { r: 79, g: 70, b: 229 };
        const ok = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const H = Number.isFinite(ok.H) ? ok.H : 0;
        const steps = [
            { k: '50',  L: 0.975, cF: 0.16 },
            { k: '100', L: 0.942, cF: 0.28 },
            { k: '200', L: 0.885, cF: 0.45 },
            { k: '300', L: 0.815, cF: 0.62 },
            { k: '400', L: 0.725, cF: 0.78 },
            { k: '500', L: 0.625, cF: 0.94 },
            { k: '600', L: 0.535, cF: 1.00 },
            { k: '700', L: 0.445, cF: 0.96 },
            { k: '800', L: 0.360, cF: 0.86 },
            { k: '900', L: 0.285, cF: 0.74 },
            { k: '950', L: 0.215, cF: 0.62 }
        ];
        // Pick step closest to base lightness to pin the exact base hex
        let closestIdx = 0, bestDiff = Infinity;
        steps.forEach((st, i) => {
            const diff = Math.abs(st.L - ok.L);
            if (diff < bestDiff) { bestDiff = diff; closestIdx = i; }
        });
        return steps.map((st, idx) => {
            if (idx === closestIdx) return { step: st.k, hex: baseHex.toUpperCase(), isBase: true };
            const s = oklchToSrgb(st.L, Math.min(0.24, ok.C * st.cF), H);
            return {
                step: st.k,
                hex: rgbToHex(clamp01(s.r) * 255, clamp01(s.g) * 255, clamp01(s.b) * 255),
                isBase: false
            };
        });
    }

    function harmonyWheelSvg(baseHue, angles) {
        const markers = angles.map((a) => {
            const rad = ((baseHue + a - 90) * Math.PI) / 180;
            const cx = (24 + Math.cos(rad) * 18).toFixed(2);
            const cy = (24 + Math.sin(rad) * 18).toFixed(2);
            return `<circle cx="${cx}" cy="${cy}" r="3.4" fill="none" stroke="#FFFFFF" stroke-width="1.8"/>`;
        }).join('');
        return `
            <span class="cd-wheel-wrap" aria-hidden="true">
                <span class="cd-wheel-ring"></span>
                <span class="cd-wheel-hole"></span>
                <svg viewBox="0 0 48 48" width="48" height="48" class="cd-wheel-dots">${markers}</svg>
            </span>`;
    }

    function copyWithToast(text, label) {
        const ok = () => App.UI && App.UI.showToast && App.UI.showToast(`Copied ${label}: ${text.length > 48 ? text.slice(0, 48) + '…' : text}`);
        const fail = () => App.UI && App.UI.showToast && App.UI.showToast('Could not copy automatically.', true);
        if (App.Exporter && App.Exporter.copyText) {
            App.Exporter.copyText(text, label, ok, fail);
        } else if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(ok, fail);
        }
    }

    function colorHref(hex, famId, bits) {
        const clean = String(hex || '#2D1539').replace(/^#/, '').toUpperCase();
        const qs = new URLSearchParams({ hex: clean });
        if (famId) qs.set('fam', famId);
        if (bits) qs.set('bits', String(bits));
        return `color.html?${qs.toString()}`;
    }

    function render() {
        const root = document.getElementById('colorDetailRoot');
        if (!root || !App.ColorMath) return;

        const {
            hexToRgb8, hex8ToRgb12, rgb12ToHsl, hslToRgb12,
            srgbToOklch, getRelativeLuminance, calcContrastRatio,
            computeBridgeColor, findClosestFamilyId
        } = App.ColorMath;

        const params = App.Routes ? App.Routes.readQueryParams() : {};
        const activeBits = [6, 8, 10, 12].includes(Number(params.bits))
            ? Number(params.bits)
            : (App.State && App.State.getActiveBits ? App.State.getActiveBits() : 12);

        let r12, g12, b12;
        if (params.r12 !== undefined && params.g12 !== undefined && params.b12 !== undefined) {
            r12 = Math.min(4095, Math.max(0, Number(params.r12) || 0));
            g12 = Math.min(4095, Math.max(0, Number(params.g12) || 0));
            b12 = Math.min(4095, Math.max(0, Number(params.b12) || 0));
        } else {
            const rawHex = params.hex ? (params.hex.startsWith('#') ? params.hex : `#${params.hex}`) : '#2D1539';
            const validHex = hexToRgb8(rawHex) ? rawHex : '#2D1539';
            const conv = hex8ToRgb12(validHex);
            r12 = conv.r12; g12 = conv.g12; b12 = conv.b12;
        }

        const paper = (App.State && App.State.data && App.State.data.paper) || 'U';
        const c = computeBridgeColor(r12, g12, b12, params.name || null, paper, activeBits);
        const hex = c.hex8.toUpperCase();
        const rgb = { r: c.r8, g: c.g8, b: c.b8 };
        const hsl = rgb12ToHsl(c.r12, c.g12, c.b12);
        const oklch = srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const hwb = rgbToHwb(rgb.r, rgb.g, rgb.b);
        const famId = params.fam || findClosestFamilyId(hsl.h, hsl.s) || 'green';
        const famTitle = FAM_SHADES_TITLE[famId] || 'Color directory';
        const displayName = params.name || `${c.bits}B Color`;
        const desc = describeColor(hsl, famId);
        const psych = PSYCHOLOGY[famId] || PSYCHOLOGY.neutral;

        const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const ratioBlack = calcContrastRatio(lum, 0.0);
        const ratioWhite = calcContrastRatio(lum, 1.0);
        const recText = ratioWhite >= ratioBlack ? 'White' : 'Black';
        const recRatio = Math.max(ratioWhite, ratioBlack);
        const recHex = ratioWhite >= ratioBlack ? '#FFFFFF' : '#09090B';
        const heroInk = recHex;

        document.title = `${displayName} (${hex}) — LUMI COLORS`;

        const hexStr = hex;
        const rgbStr = c.bits === 8 ? `rgb(${c.r8}, ${c.g8}, ${c.b8})` : `rgb(${c.r8}, ${c.g8}, ${c.b8})`;
        const rgbBitStr = `${c.bits}-bit: (${c.rB}, ${c.gB}, ${c.bB}) / 0–${c.maxVal}`;
        const hslStr = `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`;
        const oklchStr = `oklch(${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${(Number.isFinite(oklch.H) ? oklch.H : 0).toFixed(1)})`;
        const cmykStr = `cmyk(${c.cPct}%, ${c.mPct}%, ${c.yPct}%, ${c.kPct}%)`;
        const hwbStr = `hwb(${hwb.h} ${hwb.w}% ${hwb.b}%)`;

        // Tints, Shades, Tones (11 steps each)
        const mkSeries = (target) => Array.from({ length: 11 }, (_, i) => {
            const t = i / 10;
            const m = mixRgb(rgb, target, t);
            return rgbToHex(m.r, m.g, m.b);
        });
        const tints = mkSeries({ r: 255, g: 255, b: 255 });
        const shades = mkSeries({ r: 0, g: 0, b: 0 });
        const tones = mkSeries({ r: 128, g: 128, b: 128 });

        // Harmonies
        const harmHex = (degOffset) => {
            const h = ((hsl.h + degOffset) % 360 + 360) % 360;
            const r = hslToRgb12(h, hsl.s, hsl.l);
            return rgbToHex((r.r12 * 255) / 4095, (r.g12 * 255) / 4095, (r.b12 * 255) / 4095);
        };
        const harmonies = [
            { name: 'Complementary',       sub: 'Opposite on the wheel',  angles: [0, 180],           colors: [hex, harmHex(180)] },
            { name: 'Analogous',           sub: 'Adjacent colors',        angles: [-30, 0, 30],       colors: [harmHex(-30), hex, harmHex(30)] },
            { name: 'Triadic',             sub: 'Three evenly spaced',    angles: [0, 120, 240],      colors: [hex, harmHex(120), harmHex(240)] },
            { name: 'Tetradic',            sub: 'Four evenly spaced',     angles: [0, 90, 180, 270],  colors: [hex, harmHex(90), harmHex(180), harmHex(270)] },
            { name: 'Split complementary', sub: 'Adjacent to complement', angles: [0, 150, 210],      colors: [hex, harmHex(150), harmHex(210)] },
            { name: 'Rectangle',           sub: 'Two complementary pairs',angles: [0, 60, 180, 240],  colors: [hex, harmHex(60), harmHex(180), harmHex(240)] }
        ];

        // Nearest PT & RAL
        const ptMatches = findTopPtMatches(c.r12, c.g12, c.b12, 3);
        const ralMatch = findNearestRal(hex);
        const twScale = buildTailwindScale(hex);
        const slugName = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'color';
        const twCssVars = twScale.map((s) => `  --color-${slugName}-${s.step}: ${s.hex};`).join('\n');

        const isPinned = App.State && App.State.isPinned ? App.State.isPinned(c.r12, c.g12, c.b12) : false;
        const trunc = (v) => (Math.floor(v * 100) / 100).toFixed(2);
        const topPt = ptMatches[0];

        const cbItems = [
            { id: 'protanopia',    name: 'Protanopia',    sub: 'Red-blind (no red cones)' },
            { id: 'deuteranopia',  name: 'Deuteranopia',  sub: 'Green-blind (no green cones)' },
            { id: 'tritanopia',    name: 'Tritanopia',    sub: 'Blue-blind (no blue cones)' },
            { id: 'achromatopsia', name: 'Achromatopsia', sub: 'Complete color blindness' }
        ];

        const fmtValRows = [
            { lbl: 'HEX (8-bit)', val: hexStr },
            ...(c.bits !== 8 ? [{ lbl: `HEX (${c.bits}-bit)`, val: c.hexActive }] : []),
            { lbl: 'RGB (sRGB)',  val: rgbStr },
            { lbl: `RGB (${c.bits}-bit)`, val: rgbBitStr },
            { lbl: 'INDEX',       val: `#${c.bitIndex.toLocaleString('vi-VN')} / ${App.ColorMath.getBitProfile(c.bits).totalColors.toLocaleString('vi-VN')}` },
            { lbl: 'HSL',         val: hslStr },
            { lbl: 'OKLCH',       val: oklchStr },
            { lbl: 'CMYK',        val: cmykStr },
            { lbl: 'HWB',         val: hwbStr }
        ];

        const bitProfile = App.ColorMath.getBitProfile(c.bits);
        const maxBitIdx = bitProfile.totalColors - 1n;
        const stepUrl = (delta) => {
            let nextIdx = c.bitIndex + BigInt(delta);
            if (nextIdx < 0n) nextIdx = 0n;
            if (nextIdx > maxBitIdx) nextIdx = maxBitIdx;
            const { rB, gB, bB } = App.ColorMath.bigIntToRgbBit(nextIdx, c.bits);
            const nr12 = Math.round((rB * 4095) / bitProfile.maxVal);
            const ng12 = Math.round((gB * 4095) / bitProfile.maxVal);
            const nb12 = Math.round((bB * 4095) / bitProfile.maxVal);
            const nc = computeBridgeColor(nr12, ng12, nb12, null, paper, c.bits);
            const qs = new URLSearchParams({
                hex: nc.hex8.replace('#', ''),
                name: `${c.bits}B-${(nextIdx % 99999n).toString().padStart(5, '0')} ${paper}`,
                r12: String(nr12),
                g12: String(ng12),
                b12: String(nb12),
                bits: String(c.bits)
            });
            return `color.html?${qs.toString()}`;
        };

        const backHref = `families.html?family=${famId}`;
        const showSteps = false;

        root.innerHTML = `
            <section class="cd-hero" style="background:${hex};color:${heroInk};">
                <div class="cd-wrap cd-hero-inner">
                    <div class="cd-hero-top">
                        <a href="${backHref}" class="cd-back-pill" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.2)'};color:${heroInk};">← ${famTitle}</a>
                        <a href="spectrum.html" class="cd-back-pill" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.2)'};color:${heroInk};">6/8/12-Bit Spectrum</a>
                        <div class="cd-bit-switch" role="group" aria-label="Switch bit depth">
                            ${[6, 8, 10, 12].map((b) => `<button type="button" class="cd-bit-pill ${c.bits === b ? 'is-active' : ''}" data-cd-setbit="${b}" style="${c.bits === b ? `background:${heroInk};color:${hex};` : `color:${heroInk};border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)'};`}">${b}-bit</button>`).join('')}
                        </div>
                        <div class="cd-step-nav">
                            <a href="${stepUrl(-1)}" class="cd-step-btn" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.22)'};color:${heroInk};" title="Previous color in ${c.bits}-bit cube">‹ Prev</a>
                            <a href="${stepUrl(1)}" class="cd-step-btn" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.22)'};color:${heroInk};" title="Next color in ${c.bits}-bit cube">Next ›</a>
                        </div>
                    </div>
                    <div class="cd-hero-name">${displayName}</div>
                    <h1 class="cd-hero-hex">${hexStr}</h1>
                    <p class="cd-hero-desc">${desc}</p>
                    <div class="cd-hero-actions">
                        <div class="cd-copy-combo">
                            <button type="button" id="cdCopyHexBtn" class="cd-btn-primary" style="background:${heroInk};color:${hex};">
                                ${ICON_COPY}
                                <span>Copy HEX</span>
                            </button>
                            <button type="button" id="cdCopyMoreBtn" class="cd-btn-primary-caret" style="background:${heroInk};color:${hex};" aria-label="Copy other format">▾</button>
                            <div id="cdCopyMenu" class="cd-pop-menu hidden">
                                ${fmtValRows.map((row) => `<button type="button" data-cd-copyval="${row.val}" data-cd-copylbl="${row.lbl}"><span>${row.lbl}</span><code>${row.val}</code></button>`).join('')}
                            </div>
                        </div>
                        <button type="button" id="cdSaveBtn" class="cd-btn-outline" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.24)'};color:${heroInk};">
                            ${ICON_HEART}
                            <span id="cdSaveLbl">${isPinned ? 'Saved' : 'Save'}</span>
                        </button>
                        <button type="button" id="cdShareBtn" class="cd-btn-icon" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.24)'};color:${heroInk};" title="Copy share link" aria-label="Copy share link">${ICON_LINK}</button>
                        <a href="tools.html?tool=contrast&fg=${encodeURIComponent(recHex.replace('#', ''))}&bg=${encodeURIComponent(hex.replace('#', ''))}" class="cd-btn-icon" style="border-color:${heroInk === '#FFFFFF' ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.24)'};color:${heroInk};" title="Open in Contrast Checker" aria-label="Open in Contrast Checker">${ICON_CONTRAST}</a>
                    </div>
                </div>
            </section>

            <nav class="cd-subnav" aria-label="Sections">
                <div class="cd-wrap cd-subnav-inner">
                    <div class="cd-subnav-links">
                        <a href="#cdOverview" class="is-active">Overview</a>
                        <a href="#cdHarmonies">Harmonies</a>
                        <a href="#cdAccessibility">Accessibility</a>
                        <a href="#cdMatches">Color matches</a>
                        <a href="#cdTailwind">Tailwind</a>
                        <a href="#cdAbout">About</a>
                    </div>
                    <button type="button" id="cdExportCssBtn" class="cd-export-btn">Export CSS ▾</button>
                </div>
            </nav>

            <div class="cd-wrap cd-body">
                <!-- Overview: Color values + Tints & shades -->
                <section id="cdOverview" class="cd-sec cd-overview-grid">
                    <div>
                        <div class="cd-sec-head">
                            <h2 class="cd-sec-title">Color values</h2>
                            <button type="button" id="cdCopyAllBtn" class="cd-link-btn">${ICON_COPY}<span>Copy all</span></button>
                        </div>
                        <div class="cd-kv-table">
                            ${fmtValRows.map((row) => `
                                <div class="cd-kv-row">
                                    <span class="cd-kv-k">${row.lbl}</span>
                                    <code class="cd-kv-v">${row.val}</code>
                                    <button type="button" class="cd-kv-copy" data-cd-copyval="${row.val}" data-cd-copylbl="${row.lbl}" title="Copy ${row.lbl}" aria-label="Copy ${row.lbl}">${ICON_COPY}</button>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <div>
                        <div class="cd-sec-head">
                            <h2 class="cd-sec-title">Tints &amp; shades</h2>
                            <button type="button" id="cdToggleStepsBtn" class="cd-link-btn"><span>Show steps</span></button>
                        </div>
                        <div id="cdTintsWrap" class="cd-ts-wrap">
                            ${[
                                { label: 'Tints',  arr: tints },
                                { label: 'Shades', arr: shades },
                                { label: 'Tones',  arr: tones }
                            ].map((grp) => `
                                <div class="cd-ts-group">
                                    <div class="cd-ts-label">${grp.label}</div>
                                    <div class="cd-ts-row">
                                        ${grp.arr.map((hx) => `<a href="${colorHref(hx, famId, activeBits)}" class="cd-ts-sw" style="background:${hx};" title="${hx}"><span>${hx}</span></a>`).join('')}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </section>

                <!-- Color harmonies -->
                <section id="cdHarmonies" class="cd-sec">
                    <div class="cd-sec-head">
                        <h2 class="cd-sec-title">Color harmonies</h2>
                        <a href="tools.html?tool=picker&hex=${hex.replace('#', '')}" class="cd-link-btn">Color wheel ↗</a>
                    </div>
                    <div class="cd-harm-grid">
                        ${harmonies.map((hm) => `
                            <div class="cd-harm-row">
                                <div class="cd-harm-meta">
                                    ${harmonyWheelSvg(hsl.h, hm.angles)}
                                    <div>
                                        <strong>${hm.name}</strong>
                                        <span>${hm.sub}</span>
                                    </div>
                                </div>
                                <div class="cd-harm-strip">
                                    ${hm.colors.map((hx) => `<a href="${colorHref(hx, null, activeBits)}" style="background:${hx};" title="${hx}"></a>`).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </section>

                <!-- Accessibility -->
                <section id="cdAccessibility" class="cd-sec">
                    <div class="cd-sec-head">
                        <h2 class="cd-sec-title">Accessibility</h2>
                        <a href="tools.html?tool=contrast&fg=${encodeURIComponent(recHex.replace('#', ''))}&bg=${encodeURIComponent(hex.replace('#', ''))}" class="cd-link-btn">Contrast tester ↗</a>
                    </div>
                    <div class="cd-acc-grid">
                        <div class="cd-acc-card">
                            <div class="cd-acc-swatch" style="background:${hex};color:#09090B;">Aa</div>
                            <div class="cd-acc-info">
                                <small>Black text</small>
                                <strong>${trunc(ratioBlack)}:1</strong>
                                <div class="cd-acc-badges">
                                    <span class="${ratioBlack >= 4.5 ? 'is-pass' : 'is-fail'}">AA ${ratioBlack >= 4.5 ? '✓' : '✕'}</span>
                                    <span class="${ratioBlack >= 7 ? 'is-pass' : 'is-fail'}">AAA ${ratioBlack >= 7 ? '✓' : '✕'}</span>
                                </div>
                            </div>
                        </div>
                        <div class="cd-acc-card">
                            <div class="cd-acc-swatch" style="background:${hex};color:#FFFFFF;">Aa</div>
                            <div class="cd-acc-info">
                                <small>White text</small>
                                <strong>${trunc(ratioWhite)}:1</strong>
                                <div class="cd-acc-badges">
                                    <span class="${ratioWhite >= 4.5 ? 'is-pass' : 'is-fail'}">AA ${ratioWhite >= 4.5 ? '✓' : '✕'}</span>
                                    <span class="${ratioWhite >= 7 ? 'is-pass' : 'is-fail'}">AAA ${ratioWhite >= 7 ? '✓' : '✕'}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <p class="cd-rec-note">Recommended text color <strong>${recText}</strong></p>

                    <h3 class="cd-sub-h3">Color blindness simulation</h3>
                    <div class="cd-cb-grid">
                        ${cbItems.map((cb) => {
                            const sRgb = simColorBlind(rgb, cb.id);
                            const sHex = rgbToHex(sRgb.r, sRgb.g, sRgb.b);
                            return `
                                <div class="cd-cb-card">
                                    <div class="cd-cb-strip">
                                        <span style="background:${hex};" title="Normal: ${hex}"></span>
                                        <span style="background:${sHex};" title="${cb.name}: ${sHex}"></span>
                                    </div>
                                    <strong>${cb.name}</strong>
                                    <small>${cb.sub}</small>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </section>

                <!-- Color matches -->
                <section id="cdMatches" class="cd-sec">
                    <div class="cd-sec-head">
                        <h2 class="cd-sec-title">Color matches</h2>
                        <a href="converter.html?type=hex-to-pantone&hex=${hex.replace('#', '')}" class="cd-link-btn">Print / CMYK check ↗</a>
                    </div>
                    <div class="cd-pt-row">
                        ${ptMatches.map((m) => `
                            <a href="${App.Routes && App.Routes.getUrlForPtColor ? App.Routes.getUrlForPtColor(m.code, m.source) : `pt-colors.html?code=${encodeURIComponent(m.code)}&source=${m.source || 'graphic'}`}" class="cd-pt-item">
                                <span class="cd-pt-sw" style="background:${m.hex};"></span>
                                <div>
                                    <strong>${m.code}</strong>
                                    <small>${m.pct}% match</small>
                                </div>
                            </a>
                        `).join('')}
                    </div>

                    <h3 class="cd-sub-h3">Paint, RAL &amp; conversion guides</h3>
                    <div class="cd-guides-grid">
                        ${ralMatch ? `
                            <a href="${App.Routes && App.Routes.getUrlForRalColor ? App.Routes.getUrlForRalColor(ralMatch.num) : `standards.html?tab=ral&num=${encodeURIComponent(ralMatch.num)}`}" class="cd-guide-link">
                                <span class="cd-guide-sw" style="background:${ralMatch.hex};"></span>
                                <div><small>Closest RAL Classic</small><strong>RAL ${ralMatch.num} ${ralMatch.name || ''}</strong></div>
                                <span class="cd-g-arr">↗</span>
                            </a>
                        ` : ''}
                        <a href="${topPt && App.Routes && App.Routes.getUrlForPtColor ? App.Routes.getUrlForPtColor(topPt.code, topPt.source) : `converter.html?type=hex-to-pantone&hex=${hex.replace('#', '')}`}" class="cd-guide-link">
                            <span class="cd-guide-sw" style="background:${topPt ? topPt.hex : hex};"></span>
                            <div><small>Closest PT / Pantone</small><strong>${topPt ? topPt.code : 'PT Match'}</strong></div>
                            <span class="cd-g-arr">↗</span>
                        </a>
                        <a href="converter.html?type=hex-to-oklch&hex=${hex.replace('#', '')}" class="cd-guide-link">
                            <span class="cd-guide-sw" style="background:${hex};"></span>
                            <div><small>Perceptual space</small><strong>Convert to OKLCH</strong></div>
                            <span class="cd-g-arr">↗</span>
                        </a>
                        <a href="converter.html?type=hex-to-cmyk&hex=${hex.replace('#', '')}" class="cd-guide-link">
                            <span class="cd-guide-sw" style="background:${c.printHex};"></span>
                            <div><small>Print ink simulation</small><strong>Check CMYK (${c.cPct}/${c.mPct}/${c.yPct}/${c.kPct})</strong></div>
                            <span class="cd-g-arr">↗</span>
                        </a>
                    </div>
                </section>

                <!-- Tailwind CSS palette -->
                <section id="cdTailwind" class="cd-sec">
                    <div class="cd-sec-head">
                        <h2 class="cd-sec-title">Tailwind CSS palette</h2>
                        <button type="button" id="cdCopyTwBtn" class="cd-link-btn">${ICON_COPY}<span>Copy CSS</span></button>
                    </div>
                    <div class="cd-tw-grid">
                        ${twScale.map((s) => `
                            <a href="${colorHref(s.hex, famId, activeBits)}" class="cd-tw-item ${s.isBase ? 'is-base' : ''}" title="${s.step}: ${s.hex}">
                                <span class="cd-tw-sw" style="background:${s.hex};"></span>
                                <span class="cd-tw-lbl">${s.step}</span>
                            </a>
                        `).join('')}
                    </div>
                    <a href="standards.html?tab=tailwind" class="cd-tw-more">Customize Tailwind scale ↗</a>
                </section>

                <!-- About & FAQ -->
                <section id="cdAbout" class="cd-sec cd-about-grid">
                    <div>
                        <h2 class="cd-about-title">
                            <span class="cd-about-sw" style="background:${hex};"></span>
                            <span>About ${displayName}</span>
                        </h2>
                        <p class="cd-about-p">${desc} This ${FAM_EN[famId] || 'color'} works cleanly across modern digital interfaces, brand systems, and print-calibrated workflows.</p>
                        <p class="cd-about-p">${hexStr} (${displayName}) equals <code>${rgbStr}</code>, <code>${hslStr}</code>, and <code>${oklchStr}</code>. For accessible contrast, pair it with <strong>${recText.toLowerCase()} text</strong> (${trunc(recRatio)}:1, WCAG ${recRatio >= 7 ? 'AAA' : recRatio >= 4.5 ? 'AA' : 'AA Large'} pass)${topPt ? `, and use <strong>${topPt.code}</strong> (${topPt.pct}% match) as its closest print match` : ''}.</p>

                        <h3 class="cd-psych-title">Color psychology</h3>
                        <div class="cd-psych-block">
                            <strong>Moods &amp; feelings</strong>
                            <p>${psych.moods}</p>
                        </div>
                        <div class="cd-psych-block">
                            <strong>Best for industries</strong>
                            <p>${psych.industries}</p>
                        </div>
                    </div>

                    <div>
                        <h2 class="cd-about-title">Frequently asked questions</h2>
                        <div class="cd-faq-list">
                            ${[
                                {
                                    q: `What color is ${hexStr}?`,
                                    a: `${hexStr} is displayed as ${displayName}. ${desc} At ${activeBits}-bit precision it maps to RGB(${c.rB}, ${c.gB}, ${c.bB}) on a 0–${c.maxVal} channel scale.`
                                },
                                {
                                    q: `What are the RGB, HSL, OKLCH, and CMYK values of ${hexStr}?`,
                                    a: `${hexStr} equals ${rgbStr}, ${hslStr}, ${oklchStr}, ${cmykStr}, and ${hwbStr}.`
                                },
                                {
                                    q: `What is the closest PT / RAL color to ${hexStr}?`,
                                    a: `The closest PT print match is ${topPt ? `${topPt.code} (${topPt.pct}% match)` : 'available in Print check'}${ralMatch ? `, and the closest RAL Classic paint is RAL ${ralMatch.num} ${ralMatch.name || ''}` : ''}.`
                                },
                                {
                                    q: `What text color is WCAG AA accessible on ${hexStr}?`,
                                    a: `${recText} (${recHex}) is the recommended text color on ${hexStr} with a ${trunc(recRatio)}:1 contrast ratio. White text scores ${trunc(ratioWhite)}:1 and black text scores ${trunc(ratioBlack)}:1.`
                                }
                            ].map((fq, idx) => `
                                <details class="cd-faq-item" ${idx >= 0 ? 'open' : ''}>
                                    <summary><span>${fq.q}</span><i aria-hidden="true">+</i></summary>
                                    <p>${fq.a}</p>
                                </details>
                            `).join('')}
                        </div>
                    </div>
                </section>
            </div>
        `;

        // Wire events
        document.getElementById('cdCopyHexBtn').addEventListener('click', () => copyWithToast(hexStr, 'HEX'));
        const copyMoreBtn = document.getElementById('cdCopyMoreBtn');
        const copyMenu = document.getElementById('cdCopyMenu');
        copyMoreBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            copyMenu.classList.toggle('hidden');
        });
        document.addEventListener('click', (e) => {
            if (!copyMenu.contains(e.target) && !copyMoreBtn.contains(e.target)) copyMenu.classList.add('hidden');
        });
        root.querySelectorAll('[data-cd-copyval]').forEach((btn) => {
            btn.addEventListener('click', () => {
                copyWithToast(btn.dataset.cdCopyval, btn.dataset.cdCopylbl || 'Value');
                copyMenu.classList.add('hidden');
            });
        });

        document.getElementById('cdCopyAllBtn').addEventListener('click', () => {
            copyWithToast(fmtValRows.map((r) => `${r.lbl}: ${r.val}`).join('\n'), 'All color values');
        });
        document.getElementById('cdCopyTwBtn').addEventListener('click', () => {
            copyWithToast(`:root {\n${twCssVars}\n}`, 'Tailwind scale CSS');
        });
        document.getElementById('cdExportCssBtn').addEventListener('click', () => {
            copyWithToast(`:root {\n  --color-${slugName}: ${hexStr};\n  --color-${slugName}-oklch: ${oklchStr};\n${twCssVars}\n}`, 'CSS Variables');
        });
        document.getElementById('cdShareBtn').addEventListener('click', () => {
            copyWithToast(global.location.href, 'Share link');
        });

        document.getElementById('cdSaveBtn').addEventListener('click', () => {
            if (!App.State || !App.State.togglePin) return;
            const res = App.State.togglePin(c);
            const isNow = App.State.isPinned(c.r12, c.g12, c.b12);
            document.getElementById('cdSaveLbl').textContent = isNow ? 'Saved' : 'Save';
            if (App.UI && App.UI.renderPinnedTray) App.UI.renderPinnedTray(App.State.data, {});
            if (App.UI && App.UI.showToast) {
                App.UI.showToast(res.action === 'added' ? `Pinned ${hexStr}` : `Unpinned ${hexStr}`);
            }
        });

        const toggleStepsBtn = document.getElementById('cdToggleStepsBtn');
        const tintsWrap = document.getElementById('cdTintsWrap');
        let stepsOn = showSteps;
        toggleStepsBtn.addEventListener('click', () => {
            stepsOn = !stepsOn;
            tintsWrap.classList.toggle('show-steps', stepsOn);
            toggleStepsBtn.querySelector('span').textContent = stepsOn ? 'Hide steps' : 'Show steps';
        });

        root.querySelectorAll('[data-cd-setbit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const nb = Number(btn.dataset.cdSetbit);
                const qs = new URLSearchParams({
                    hex: hex.replace('#', ''),
                    fam: famId,
                    r12: String(c.r12),
                    g12: String(c.g12),
                    b12: String(c.b12),
                    bits: String(nb)
                });
                if (params.name && !/^\d+B-/.test(params.name)) qs.set('name', params.name);
                if (App.State && App.State.data) {
                    App.State.data.bitMode = String(nb);
                    App.State.save();
                }
                global.location.href = `color.html?${qs.toString()}`;
            });
        });

        root.querySelectorAll('.cd-subnav-links a').forEach((a) => {
            a.addEventListener('click', () => {
                root.querySelectorAll('.cd-subnav-links a').forEach((x) => x.classList.remove('is-active'));
                a.classList.add('is-active');
            });
        });

        if (App.Motion) {
            App.Motion.observe(root);
        }
    }

    global.addEventListener('DOMContentLoaded', () => {
        if (document.body && document.body.dataset && document.body.dataset.pageMode === 'color-detail') {
            setTimeout(render, 0);
        }
    });

    App.ColorDetail = { render };
})(window);
