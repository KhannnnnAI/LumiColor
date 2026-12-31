(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const DEG = Math.PI / 180;

    const ICON_BACK = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>`;
    const ICON_NEXT = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>`;
    const ICON_DOWN = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;
    const ICON_ARROW = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>`;
    const ICON_PALETTE = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>`;
    const ICON_PAUSE = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
    const ICON_PLAY = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8V4z"/></svg>`;

    const FLAG_GUIDES = {
        ar: {
            desc: 'Sky blue and white bands with the golden Sun of May centered in the white stripe.',
            colors: [
                { name: 'Celeste (Sky Blue)', meaning: 'Clear Argentine skies' },
                { name: 'White', meaning: 'Clouds & silver (Río de la Plata)' },
                { name: 'Sun of May Gold', meaning: 'May Revolution & independence' }
            ]
        },
        au: {
            desc: 'Deep blue ensign featuring the Union Jack, seven-pointed Commonwealth Star, and Southern Cross.',
            colors: [
                { name: 'Royal Blue', meaning: 'Surrounding Pacific & Indian Oceans' },
                { name: 'Union Red', meaning: 'Historical heritage & federation' },
                { name: 'White', meaning: 'Southern Cross & Commonwealth Star' }
            ]
        },
        br: {
            desc: 'Green field with a golden diamond framing a starry deep-blue celestial globe and white banner.',
            colors: [
                { name: 'National Green', meaning: 'Lush forests & natural abundance' },
                { name: 'Golden Yellow', meaning: 'Mineral wealth & sunlight' },
                { name: 'Celestial Blue', meaning: 'Night sky over Rio de Janeiro' },
                { name: 'White', meaning: 'Order, peace & stars' }
            ]
        },
        ca: {
            desc: 'Vertical red-white-red Canadian pale displaying a bold eleven-pointed red maple leaf.',
            colors: [
                { name: 'Flag Red', meaning: 'Atlantic & Pacific coasts; courage' },
                { name: 'White', meaning: 'Peace, snow & vast northern land' }
            ]
        },
        cn: {
            desc: 'Crimson field bearing a large golden star and four smaller stars curving in the upper hoist.',
            colors: [
                { name: 'Flag Red', meaning: 'Revolution & national vitality' },
                { name: 'Imperial Yellow', meaning: 'Light, unity & five stars' }
            ]
        },
        co: {
            desc: 'Horizontal tricolor with a double-height yellow stripe above blue and red bands.',
            colors: [
                { name: 'Golden Yellow', meaning: 'Sovereignty & abundant gold' },
                { name: 'Pacific Blue', meaning: 'Two oceans & rivers of Colombia' },
                { name: 'Crimson Red', meaning: 'Sacrifice for independence' }
            ]
        },
        eg: {
            desc: 'Red, white, and black horizontal tricolor centered with the golden Eagle of Saladin.',
            colors: [
                { name: 'Liberation Red', meaning: 'Courage & historical struggle' },
                { name: 'White', meaning: 'Peace & bright future' },
                { name: 'Black', meaning: 'End of oppression' },
                { name: 'Saladin Gold', meaning: 'Eagle emblem & strength' }
            ]
        },
        fr: {
            desc: 'Vertical tricolor of deep blue, white, and red — one of the most influential flags in history.',
            colors: [
                { name: 'Liberty Blue', meaning: 'Historic banner of Paris & liberty' },
                { name: 'White', meaning: 'Equality & national harmony' },
                { name: 'Fraternity Red', meaning: 'Fraternity & resolve' }
            ]
        },
        de: {
            desc: 'Balanced horizontal tricolor representing unity, justice, and democratic heritage.',
            colors: [
                { name: 'Black', meaning: 'Determination & historic unity' },
                { name: 'Flag Red', meaning: 'Bravery & vitality' },
                { name: 'Gold', meaning: 'Generosity & freedom' }
            ]
        },
        gr: {
            desc: 'Nine alternating blue and white stripes paired with a white cross on a blue canton.',
            colors: [
                { name: 'Aegean Blue', meaning: 'Mediterranean sea & Greek sky' },
                { name: 'White', meaning: 'Purity of freedom & cresting waves' }
            ]
        },
        in: {
            desc: 'Saffron, white, and green horizontal bands with the 24-spoke navy Ashoka Chakra at center.',
            colors: [
                { name: 'India Saffron', meaning: 'Courage & sacrifice' },
                { name: 'White', meaning: 'Truth, peace & dharma' },
                { name: 'India Green', meaning: 'Growth, faith & fertile land' },
                { name: 'Ashoka Navy', meaning: 'Eternal wheel of law' }
            ]
        },
        ie: {
            desc: 'Vertical tricolor uniting green, white for peace, and warm orange.',
            colors: [
                { name: 'Emerald Green', meaning: 'Gaelic tradition of Ireland' },
                { name: 'White', meaning: 'Lasting truce & unity' },
                { name: 'Irish Orange', meaning: 'Historic heritage & harmony' }
            ]
        },
        it: {
            desc: 'Classic vertical green, white, and red tricolor inspired by Italian republican heritage.',
            colors: [
                { name: 'Fern Green', meaning: 'Plains, hills & hope' },
                { name: 'Bright White', meaning: 'Snow-capped Alps & faith' },
                { name: 'Flame Scarlet', meaning: 'Valor & unity' }
            ]
        },
        jp: {
            desc: 'Crisp white field centered with a vivid crimson sun disc (Nisshōki / Hinomaru).',
            colors: [
                { name: 'Sunburst Crimson', meaning: 'Rising sun, sincerity & warmth' },
                { name: 'White', meaning: 'Honesty, purity & integrity' }
            ]
        },
        mx: {
            desc: 'Vertical green, white, and red tricolor bearing Mexico’s national coat of arms at center.',
            colors: [
                { name: 'Forest Green', meaning: 'Hope & natural richness' },
                { name: 'White', meaning: 'Unity & purity' },
                { name: 'Flag Red', meaning: 'Courage of national heroes' }
            ]
        },
        nl: {
            desc: 'Horizontal tricolor of bright red, white, and cobalt blue — the oldest surviving tricolor.',
            colors: [
                { name: 'Bright Vermilion', meaning: 'People & national bravery' },
                { name: 'White', meaning: 'Peace & honesty' },
                { name: 'Cobalt Blue', meaning: 'Justice & vigilance' }
            ]
        },
        nz: {
            desc: 'Dark blue ensign with the Union Jack and four red-and-white Southern Cross stars.',
            colors: [
                { name: 'Royal Blue', meaning: 'Clear sky & South Pacific' },
                { name: 'Crimson Red', meaning: 'Southern Cross stars & heritage' },
                { name: 'White', meaning: 'Bordered stars & harmony' }
            ]
        },
        ng: {
            desc: 'Bold vertical triband of lush green flanking a pure white central panel for peace.',
            colors: [
                { name: 'Nigerian Green', meaning: 'Agriculture & lush forests' },
                { name: 'White', meaning: 'Peace & unity' }
            ]
        },
        no: {
            desc: 'Deep crimson field overlaid with a white-bordered dark blue Nordic cross.',
            colors: [
                { name: 'Nordic Crimson', meaning: 'Courage & historic heritage' },
                { name: 'White', meaning: 'Peace & winter snow' },
                { name: 'Fjord Blue', meaning: 'Deep coastal waters & liberty' }
            ]
        },
        pl: {
            desc: 'Simple horizontal bicolor of crisp white over vibrant crimson.',
            colors: [
                { name: 'White', meaning: 'White eagle & purity' },
                { name: 'Polish Crimson', meaning: 'Resilience & courage' }
            ]
        },
        pt: {
            desc: 'Unequal vertical green and red field bearing the golden armillary sphere and royal shield.',
            colors: [
                { name: 'Emerald Green', meaning: 'Hope for the nation’s future' },
                { name: 'Crimson Red', meaning: 'Valor of past generations' },
                { name: 'Armillary Gold', meaning: 'Age of maritime exploration' }
            ]
        },
        ru: {
            desc: 'Horizontal tricolor of white, vivid blue, and bright red representing nobility and courage.',
            colors: [
                { name: 'White', meaning: 'Peace & openness' },
                { name: 'Azure Blue', meaning: 'Faith & constancy' },
                { name: 'Scarlet Red', meaning: 'Energy & courage' }
            ]
        },
        sa: {
            desc: 'Deep green banner inscribed with the white Shahada above a horizontal sword.',
            colors: [
                { name: 'Banner Green', meaning: 'Heritage, peace & prosperity' },
                { name: 'White', meaning: 'Calligraphy & justice' }
            ]
        },
        za: {
            desc: 'Vibrant six-color design centered on a sweeping green Y-shape symbolizing national unity.',
            colors: [
                { name: 'Chilli Red', meaning: 'Historic heritage' },
                { name: 'National Blue', meaning: 'Sky & surrounding oceans' },
                { name: 'Green', meaning: 'Convergence & land' },
                { name: 'Gold', meaning: 'Natural resources' },
                { name: 'Black', meaning: 'Strength & diversity' },
                { name: 'White', meaning: 'Peace & shared future' }
            ]
        },
        kr: {
            desc: 'Pure white field centered on the red-and-blue Taegeuk with four black trigrams.',
            colors: [
                { name: 'White', meaning: 'Peace, purity & brightness' },
                { name: 'Taegeuk Red', meaning: 'Positive cosmic energy' },
                { name: 'Taegeuk Blue', meaning: 'Calm, negative cosmic energy' },
                { name: 'Black', meaning: 'Four classical trigrams' }
            ]
        },
        es: {
            desc: 'Two horizontal red bands framing a double-height golden stripe with the royal coat of arms.',
            colors: [
                { name: 'Flag Red', meaning: 'Strength & valor' },
                { name: 'Gualda Gold', meaning: 'Generosity & warm sun' }
            ]
        },
        se: {
            desc: 'Bright sky-blue field traversed by an off-center golden yellow Nordic cross.',
            colors: [
                { name: 'Swedish Blue', meaning: 'Clear sky, lakes & loyalty' },
                { name: 'Nordic Gold', meaning: 'Generosity & sunlight' }
            ]
        },
        ch: {
            desc: 'Iconic square red flag bearing a bold, balanced white Greek cross.',
            colors: [
                { name: 'Swiss Red', meaning: 'Canton heritage & courage' },
                { name: 'White', meaning: 'Peace & neutrality' }
            ]
        },
        tr: {
            desc: 'Vibrant red field emblazoned with a white crescent moon and five-pointed star.',
            colors: [
                { name: 'Turkish Red', meaning: 'Courage & historical legacy' },
                { name: 'White', meaning: 'Crescent & star emblem' }
            ]
        },
        ua: {
            desc: 'Horizontal bicolor evoking clear blue skies stretching over golden wheat fields.',
            colors: [
                { name: 'Strong Azure', meaning: 'Wide Ukrainian sky' },
                { name: 'Wheat Gold', meaning: 'Golden grain harvests' }
            ]
        },
        gb: {
            desc: 'Historic Union Jack uniting the crosses of Saint George, Saint Andrew, and Saint Patrick.',
            colors: [
                { name: 'Royal Blue', meaning: 'Saltire field of Saint Andrew' },
                { name: 'Union Red', meaning: 'Crosses of St. George & St. Patrick' },
                { name: 'White', meaning: 'Fimbriation & clarity' }
            ]
        },
        us: {
            desc: 'Thirteen alternating red and white stripes paired with fifty white stars on a navy canton.',
            colors: [
                { name: 'Old Glory Red', meaning: 'Hardiness & valor' },
                { name: 'White', meaning: 'Purity & innocence' },
                { name: 'Old Glory Blue', meaning: 'Vigilance, perseverance & justice' }
            ]
        },
        vn: {
            desc: 'Bright red field centered with a bold golden five-pointed star symbolizing unity.',
            colors: [
                { name: 'Flag Red', meaning: 'Revolutionary spirit & vitality' },
                { name: 'Golden Star Yellow', meaning: 'Unity across five pillars of society' }
            ]
        }
    };

    const MORE_GLOBAL_CODES = ['us', 'gb', 'ca', 'mx', 'fr', 'de', 'jp', 'vn', 'br', 'au'];

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function hexToRgb(hex) {
        if (App.ColorMath && App.ColorMath.hexToRgb8) return App.ColorMath.hexToRgb8(hex);
        const c = String(hex || '').replace(/^#/, '');
        return {
            r: parseInt(c.slice(0, 2), 16) || 0,
            g: parseInt(c.slice(2, 4), 16) || 0,
            b: parseInt(c.slice(4, 6), 16) || 0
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

    function rgbToHsl(r, g, b) {
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const mx = Math.max(rn, gn, bn), mn = Math.min(rn, gn, bn);
        const l = (mx + mn) / 2;
        const d = mx - mn;
        const s = d === 0 ? 0 : d / (l > 0.5 ? 2 - mx - mn : mx + mn);
        let h = 0;
        if (d > 0) {
            if (mx === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            else if (mx === gn) h = ((bn - rn) / d + 2) * 60;
            else h = ((rn - gn) / d + 4) * 60;
        }
        return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function getColorInfo(hex, code, idx) {
        const g = FLAG_GUIDES[code];
        if (g && g.colors && g.colors[idx]) return g.colors[idx];

        const { r, g: gg, b } = hexToRgb(hex);
        const hsl = rgbToHsl(r, gg, b);
        const h = hsl.h, s = hsl.s / 100, l = hsl.l / 100;
        if (l >= 0.90 && s < 0.2) return { name: 'White', meaning: 'Peace, clarity & national harmony' };
        if (l <= 0.08 || (l <= 0.14 && s < 0.35)) return { name: 'Black', meaning: 'Strength, resilience & heritage' };
        if (s < 0.12) return { name: l > 0.6 ? 'Light Gray' : 'Charcoal', meaning: 'Balanced neutral accent tone' };
        if (h < 15 || h >= 340) return { name: l < 0.35 ? 'Deep Crimson' : 'Flag Red', meaning: 'Courage, vitality & heritage' };
        if (h < 38) return { name: l < 0.38 ? 'Bronze Brown' : 'Warm Orange', meaning: 'Warmth, energy & sunrise' };
        if (h < 62) return { name: s > 0.7 && l < 0.58 ? 'Golden Yellow' : 'Sun Yellow', meaning: 'Prosperity, sunlight & optimism' };
        if (h < 85) return { name: 'Chartreuse Green', meaning: 'Growth & natural landscape' };
        if (h < 165) return { name: l < 0.28 ? 'Forest Green' : (l > 0.45 ? 'Emerald Green' : 'National Green'), meaning: 'Fertile land, nature & hope' };
        if (h < 195) return { name: 'Teal Blue', meaning: 'Coastal waters & clear skies' };
        if (h < 220) return { name: l > 0.56 ? 'Sky Blue' : 'Cerulean Blue', meaning: 'Open sky & maritime horizons' };
        if (h < 255) return { name: l < 0.28 ? 'Navy Blue' : 'Royal Blue', meaning: 'Loyalty, justice & deep seas' };
        if (h < 290) return { name: 'Violet', meaning: 'Distinctive ceremonial accent' };
        return { name: 'Magenta Red', meaning: 'Bold emblem & cultural tone' };
    }

    function getDescription(c) {
        const g = FLAG_GUIDES[c.code];
        if (g && g.desc) return g.desc;
        const names = c.colors.map((hx, i) => getColorInfo(hx, c.code, i).name.toLowerCase());
        const list = names.length > 1
            ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
            : names[0];
        return `Official national flag of ${c.name} (${c.displayRegion}) in a ${c.ratio} proportion combining ${list}.`;
    }

    function formatSpecs(hex) {
        const { r, g, b } = hexToRgb(hex);
        const hsl = rgbToHsl(r, g, b);
        let oklch = '—';
        if (App.ColorMath && App.ColorMath.srgbToOklch) {
            const ok = App.ColorMath.srgbToOklch(r / 255, g / 255, b / 255);
            oklch = `oklch(${(ok.L * 100).toFixed(1)}% ${ok.C.toFixed(3)} ${ok.H.toFixed(1)})`;
        }
        let cmyk = '0%, 0%, 0%, 100%';
        if (App.ColorMath && App.ColorMath.rgb8ToCmyk) {
            const cm = App.ColorMath.rgb8ToCmyk(r, g, b);
            cmyk = `${cm.c}%, ${cm.m}%, ${cm.y}%, ${cm.k}%`;
        } else {
            const rn = r / 255, gn = g / 255, bn = b / 255;
            const k = 1 - Math.max(rn, gn, bn);
            if (k < 1) {
                const c = Math.round(((1 - rn - k) / (1 - k)) * 100);
                const m = Math.round(((1 - gn - k) / (1 - k)) * 100);
                const y = Math.round(((1 - bn - k) / (1 - k)) * 100);
                cmyk = `${c}%, ${m}%, ${y}%, ${Math.round(k * 100)}%`;
            }
        }
        return [
            { label: 'HEX', value: hex.toUpperCase() },
            { label: 'RGB', value: `rgb(${r}, ${g}, ${b})` },
            { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
            { label: 'OKLCH', value: oklch },
            { label: 'CMYK ≈', value: cmyk }
        ];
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

    function copyText(value, label, btnEl) {
        const done = () => {
            if (App.UI) App.UI.showToast(`Copied ${label}: ${value}`);
            if (btnEl) {
                const orig = btnEl.textContent;
                btnEl.textContent = 'Copied';
                setTimeout(() => { btnEl.textContent = orig; }, 1100);
            }
        };
        if (App.Exporter && App.Exporter.copyText) {
            App.Exporter.copyText(value, label, done, () => App.UI && App.UI.showToast('Copy failed', true));
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(value).then(done);
        }
    }

    function pinAllColors(c) {
        if (!App.State || !App.ColorMath) return;
        const bits = App.State.getActiveBits ? App.State.getActiveBits() : 8;
        const paper = (App.State.data && App.State.data.paper) || 'U';
        let added = 0;
        c.colors.forEach((hx, i) => {
            const rgb12 = App.ColorMath.hex8ToRgb12(hx);
            const item = App.ColorMath.computeBridgeColor(rgb12.r12, rgb12.g12, rgb12.b12, `${c.code.toUpperCase()}-${i + 1}`, paper, bits);
            item.isStandardRef = true;
            const res = App.State.togglePin(item);
            if (res && res.action === 'added') added++;
        });
        if (App.UI) {
            App.UI.showToast(added > 0 ? `Pinned ${added} colors from ${c.name}` : `Updated ${c.name} pins`);
            App.UI.renderPinnedTray(App.State.data, { onCopy: copyText });
        }
    }

    // =========================================================================
    // SEAMLESS SILK WAVING FLAG RENDERER (ZERO BANDING)
    // =========================================================================
    const waveState = {
        code: 'ar',
        paused: false,
        flat: false,
        inView: true,
        wind: 55,
        phase: 0,
        raf: null,
        bmp: null,
        layer: null
    };

    function scheduleWaveLoop() {
        if (waveState.flat || waveState.paused || !waveState.inView || document.hidden) {
            if (waveState.raf) {
                global.cancelAnimationFrame(waveState.raf);
                waveState.raf = null;
            }
            return;
        }
        if (!waveState.raf) waveState.raf = global.requestAnimationFrame(drawStage);
    }

    function setupReveal() {
        const els = document.querySelectorAll('#flagDetailMain .fd-code-item, #flagDetailMain .fd-notes-section, #flagDetailMain .fd-more-section');
        const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced || !('IntersectionObserver' in global)) {
            els.forEach((el) => el.classList.add('is-in'));
            return;
        }
        const io = new IntersectionObserver((entries) => {
            let idx = 0;
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const el = entry.target;
                el.style.setProperty('--fd-i', String(Math.min(idx++, 8)));
                el.classList.add('is-in');
                io.unobserve(el);
            }
        }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
        els.forEach((el) => {
            el.classList.add('fd-reveal');
            io.observe(el);
        });
    }

    function loadBitmap(code, cb) {
        const img = new Image();
        img.onload = () => {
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
            waveState.bmp = off;
            if (cb) cb();
        };
        img.src = `assets/flags/${code}.svg`;
    }

    function waveAt(u, phase, amp) {
        if (waveState.flat || amp <= 0.01) return { yOff: 0, slope: 0 };
        const env = Math.pow(u, 0.85);
        return {
            yOff: (
                Math.sin(u * Math.PI * 2.1 - phase) * amp +
                Math.sin(u * Math.PI * 4.2 - phase * 1.35 + 0.65) * (amp * 0.14)
            ) * env,
            slope: (
                Math.cos(u * Math.PI * 2.1 - phase) * 2.1 +
                Math.cos(u * Math.PI * 4.2 - phase * 1.35 + 0.65) * 0.59
            ) * env
        };
    }

    function drawStage() {
        const canvas = document.getElementById('fdWaveCanvas');
        if (!canvas) return;
        const bmp = waveState.bmp;

        if (!waveState.paused && !waveState.flat) {
            waveState.phase += 0.042 * (waveState.wind / 55);
        }

        if (bmp) {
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
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, pw, ph);

            const aspect = bmp.width / bmp.height;
            const padX = Math.max(14, w * 0.04) * dpr;
            const padY = Math.max(24, h * 0.13) * dpr;
            let fw = Math.min(pw - padX * 2, 500 * dpr);
            let fh = fw / aspect;
            if (fh > ph - padY * 2) {
                fh = ph - padY * 2;
                fw = fh * aspect;
            }
            const amp = waveState.flat ? 0 : (7.5 + waveState.wind * 0.15) * dpr;

            const samples = 256;
            const uToX = new Float32Array(samples);
            let accum = 0;
            for (let i = 0; i < samples; i++) {
                const u = i / (samples - 1);
                const { slope } = waveAt(u, waveState.phase, amp);
                uToX[i] = accum;
                accum += 1 - Math.min(0.13, slope * slope * 0.011);
            }
            const stepX = fw / (samples - 1);
            const totalW = accum * stepX;
            const startX = Math.round((pw - totalW) / 2);
            const startY = (ph - fh) / 2;
            const destW = Math.max(1, Math.round(totalW));

            const uArr = new Float32Array(destW);
            const yArr = new Float32Array(destW);
            const sArr = new Float32Array(destW);
            let sIdx = 0;
            for (let px = 0; px < destW; px++) {
                const target = px / stepX;
                while (sIdx < samples - 2 && uToX[sIdx + 1] < target) sIdx++;
                const a = uToX[sIdx], b = uToX[sIdx + 1];
                const t = b > a ? (target - a) / (b - a) : 0;
                const u = (sIdx + t) / (samples - 1);
                const wv = waveAt(u, waveState.phase, amp);
                uArr[px] = u;
                yArr[px] = startY + wv.yOff;
                sArr[px] = wv.slope;
            }

            if (!waveState.layer) waveState.layer = document.createElement('canvas');
            const layer = waveState.layer;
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

            lctx.save();
            lctx.beginPath();
            lctx.moveTo(startX, yArr[0]);
            for (let px = 2; px < destW; px += 2) lctx.lineTo(startX + px, yArr[px]);
            lctx.lineTo(startX + destW, yArr[destW - 1]);
            lctx.lineTo(startX + destW, yArr[destW - 1] + fh);
            for (let px = destW - 2; px >= 0; px -= 2) lctx.lineTo(startX + px, yArr[px] + fh);
            lctx.closePath();
            lctx.clip();

            for (let px = 0; px < destW; px++) {
                const u = uArr[px];
                const uNext = px + 1 < destW ? uArr[px + 1] : 1;
                const sx = u * bmp.width;
                const sw = Math.max(0.75, (uNext - u) * bmp.width);
                lctx.drawImage(bmp, sx, 0, sw, bmp.height, startX + px, yArr[px] - 0.5, 1.05, fh + 1.0);
            }
            lctx.restore();

            if (!waveState.flat) {
                lctx.save();
                lctx.globalCompositeOperation = 'source-atop';
                const shade = lctx.createLinearGradient(startX, 0, startX + destW, 0);
                for (let k = 0; k <= 40; k++) {
                    const f = k / 40;
                    const px = Math.min(destW - 1, Math.round(f * (destW - 1)));
                    const ns = Math.max(-1, Math.min(1, sArr[px] * 0.46));
                    shade.addColorStop(
                        f,
                        ns >= 0
                            ? `rgba(255,255,255,${(ns * 0.19).toFixed(3)})`
                            : `rgba(5,12,28,${(-ns * 0.28).toFixed(3)})`
                    );
                }
                lctx.fillStyle = shade;
                lctx.fillRect(startX - 1, 0, destW + 2, ph);

                const hemW = Math.max(5 * dpr, destW * 0.025);
                const hem = lctx.createLinearGradient(startX, 0, startX + hemW, 0);
                hem.addColorStop(0, 'rgba(255,255,255,0.28)');
                hem.addColorStop(0.55, 'rgba(255,255,255,0.10)');
                hem.addColorStop(0.78, 'rgba(0,0,0,0.20)');
                hem.addColorStop(1, 'rgba(0,0,0,0)');
                lctx.fillStyle = hem;
                lctx.fillRect(startX, 0, hemW + 1, ph);

                const sheen = lctx.createLinearGradient(0, startY - amp, 0, startY + fh + amp);
                sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
                sheen.addColorStop(0.48, 'rgba(255,255,255,0)');
                sheen.addColorStop(1, 'rgba(0,0,0,0.11)');
                lctx.fillStyle = sheen;
                lctx.fillRect(startX - 1, 0, destW + 2, ph);
                lctx.restore();
            }

            ctx.drawImage(layer, 0, 0);
            if (!canvas.classList.contains('is-ready')) canvas.classList.add('is-ready');
        }

        if (!waveState.flat && !waveState.paused && waveState.inView && !document.hidden) {
            waveState.raf = global.requestAnimationFrame(drawStage);
        } else {
            waveState.raf = null;
        }
    }

    // =========================================================================
    // INIT PAGE
    // =========================================================================
    function init() {
        const main = document.getElementById('flagDetailMain');
        const data = App.FlagsData;
        if (!main || !data || !Array.isArray(data.countries) || !data.countries.length) return;

        const qs = new URLSearchParams(global.location.search || '');
        const reqCode = String(qs.get('code') || 'ar').toLowerCase();
        const countries = data.countries;
        const idx = Math.max(0, countries.findIndex((x) => x.code === reqCode));
        const c = countries[idx];
        const prevC = countries[(idx - 1 + countries.length) % countries.length];
        const nextC = countries[(idx + 1) % countries.length];

        document.title = `${c.name} Flag Colors — HEX, RGB, HSL, OKLCH, CMYK — LUMI COLORS`;
        waveState.code = c.code;

        const paletteUrl = `tools.html?tool=palette-gen&colors=${c.colors.map((h) => h.slice(1)).join(',')}`;
        const desc = getDescription(c);
        const cssVars = `:root {\n${c.colors.map((hx, i) => `  --flag-${c.code}-${i + 1}: ${hx};`).join('\n')}\n}`;

        // Nearest RAL matches
        const ralMatches = c.colors.map((hx, i) => {
            const ral = findNearestRal(hx);
            return ral ? { hex: hx, name: getColorInfo(hx, c.code, i).name, ral } : null;
        }).filter(Boolean);

        // Build "More flags" pills (6 curated + same region)
        const moreList = [];
        for (const mc of MORE_GLOBAL_CODES) {
            if (mc === c.code) continue;
            const found = countries.find((x) => x.code === mc);
            if (found) moreList.push(found);
            if (moreList.length >= 6) break;
        }

        main.innerHTML = `
        <section class="fd-hero">
            <div class="fd-hero-inner">
                <div class="fd-hero-left">
                    <nav class="fd-breadcrumb" aria-label="Breadcrumb">
                        <a href="flags.html">${ICON_BACK}<span>Flag Atlas</span></a>
                        <span style="opacity:0.45;">/</span>
                        <a href="flags.html?region=${encodeURIComponent(c.region)}">${esc(c.displayRegion)}</a>
                    </nav>

                    <h1 class="fd-title">${esc(c.name)}</h1>

                    <div class="fd-swatches">
                        ${c.colors.map((hx, i) => {
                            const info = getColorInfo(hx, c.code, i);
                            const detailUrl = App.Routes && App.Routes.getUrlForColorDetail
                                ? App.Routes.getUrlForColorDetail(hx, { name: info.name, bits: 8 })
                                : `color.html?hex=${hx.slice(1)}&name=${encodeURIComponent(info.name)}&bits=8`;
                            return `
                            <a class="fd-swatch-dot-btn" href="${detailUrl}" title="View details for ${esc(info.name)} (${hx})">
                                <span class="fd-swatch-dot" style="background:${hx};"></span>
                                <span>${hx}</span>
                            </a>`;
                        }).join('')}
                    </div>

                    <div class="fd-hero-actions">
                        <a class="fd-primary-btn" href="${paletteUrl}">
                            <span>Open palette</span>
                            ${ICON_PALETTE}
                        </a>
                        <button type="button" class="fd-ghost-link" id="fdScrollCodesBtn">
                            <span>Color codes</span>
                            ${ICON_DOWN}
                        </button>
                    </div>
                </div>

                <div class="fd-hero-right">
                    <div class="fd-stage-wrap">
                        <canvas id="fdWaveCanvas" class="fd-flag-canvas" aria-label="${esc(c.name)} waving national flag"></canvas>
                    </div>
                    <div class="fd-wind-pill">
                        <button type="button" id="fdPlayPauseBtn" class="fd-play-btn" aria-label="Pause animation" title="Pause">${ICON_PAUSE}</button>
                        <span class="fd-wind-label">Wind</span>
                        <input type="range" id="fdWindSlider" class="fd-wind-slider" min="15" max="115" value="55" aria-label="Wind strength">
                        <button type="button" id="fdFlatToggleBtn" class="fd-flat-btn">Flat</button>
                    </div>
                </div>
            </div>
        </section>

        <div class="fd-container">
            <section id="fdCodesSection">
                <div class="fd-section-head">
                    <div>
                        <h2 class="fd-section-title">Color codes</h2>
                        <p class="fd-section-sub">${esc(desc)}</p>
                    </div>
                    <div class="fd-nav-arrows">
                        <a class="fd-circle-btn" href="flag.html?code=${prevC.code}" title="Previous: ${esc(prevC.name)}" aria-label="Previous country: ${esc(prevC.name)}">${ICON_BACK}</a>
                        <a class="fd-circle-btn" href="flag.html?code=${nextC.code}" title="Next: ${esc(nextC.name)}" aria-label="Next country: ${esc(nextC.name)}">${ICON_NEXT}</a>
                    </div>
                </div>

                <div class="fd-codes-list">
                    ${c.colors.map((hx, i) => {
                        const info = getColorInfo(hx, c.code, i);
                        const ink = inkOnHex(hx);
                        const specs = formatSpecs(hx);
                        const detailUrl = `color.html?hex=${hx.slice(1)}&name=${encodeURIComponent(info.name)}&bits=8`;
                        return `
                        <div class="fd-code-item">
                            <a class="fd-color-card" href="${detailUrl}" style="background:${hx};color:${ink};">
                                <div class="fd-color-card-top">
                                    <span class="fd-color-card-name">${esc(info.name)}</span>
                                    <span class="fd-color-card-arrow">${ICON_ARROW}</span>
                                </div>
                                <span class="fd-color-card-meaning">${esc(info.meaning)}</span>
                            </a>
                            <div class="fd-spec-table">
                                ${specs.map((sp) => `
                                    <div class="fd-spec-row">
                                        <span class="fd-spec-key">${esc(sp.label)}</span>
                                        <span class="fd-spec-val">${esc(sp.value)}</span>
                                        <button type="button" class="fd-copy-btn" data-copy-val="${esc(sp.value)}" data-copy-lbl="${esc(sp.label)}">Copy</button>
                                    </div>
                                `).join('')}
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            </section>

            <section class="fd-notes-section">
                <h2 class="fd-section-title">Flag notes</h2>
                <p class="fd-section-sub">${esc(c.name)}’s flag uses ${c.colors.length} primary ${c.colors.length === 1 ? 'color' : 'colors'} in an official ${esc(c.ratio)} aspect ratio. CMYK percentages are screen-to-print approximations; verify against a physical swatch book before offset printing.</p>

                <div class="fd-notes-grid">
                    <div class="fd-note-box">
                        <div class="fd-note-label">Capital</div>
                        <div class="fd-note-val">${esc(c.capital)}</div>
                    </div>
                    <div class="fd-note-box">
                        <div class="fd-note-label">Region</div>
                        <div class="fd-note-val">${esc(c.displayRegion)}</div>
                    </div>
                    <div class="fd-note-box">
                        <div class="fd-note-label">ISO Alpha-2</div>
                        <div class="fd-note-val">${esc(c.code.toUpperCase())}</div>
                    </div>
                    <div class="fd-note-box">
                        <div class="fd-note-label">Aspect Ratio</div>
                        <div class="fd-note-val">${esc(c.ratio)}</div>
                    </div>
                    <div class="fd-note-box">
                        <div class="fd-note-label">Coordinates</div>
                        <div class="fd-note-val">${c.lat.toFixed(1)}°, ${c.lng.toFixed(1)}°</div>
                    </div>
                </div>

                ${ralMatches.length ? `
                <div class="fd-ral-row">
                    ${ralMatches.map((m) => `
                        <a class="fd-ral-chip" href="standards.html?tab=ral&num=${encodeURIComponent(m.ral.num)}">
                            <span class="fd-swatch-dot" style="background:${m.ral.hex};"></span>
                            <span>${esc(m.name)} ≈ RAL ${esc(m.ral.num)}</span>
                        </a>
                    `).join('')}
                </div>` : ''}

                <div class="fd-export-bar">
                    <button type="button" class="btn btn-sm btn-primary" id="fdPinAllBtn">Pin all colors</button>
                    <button type="button" class="btn btn-sm" data-copy-val="${esc(cssVars)}" data-copy-lbl="CSS variables">Copy CSS variables</button>
                    <button type="button" class="btn btn-sm" data-copy-val="${esc(JSON.stringify({ country: c.name, code: c.code, ratio: c.ratio, colors: c.colors }, null, 2))}" data-copy-lbl="JSON">Copy JSON</button>
                    <a class="btn btn-sm" href="flags.html?country=${c.code}">View on 3D globe</a>
                </div>
            </section>

            <section class="fd-more-section">
                <div class="fd-more-head">
                    <h2 class="fd-section-title">More flags</h2>
                    <a class="fd-more-all" href="flags.html"><span>All flags</span>${ICON_ARROW}</a>
                </div>
                <div class="fd-more-row">
                    ${moreList.map((mc) => `
                        <a class="fd-more-pill" href="flag.html?code=${mc.code}">
                            <img src="assets/flags/${mc.code}.svg" alt="${esc(mc.name)} flag" loading="lazy" decoding="async" draggable="false">
                            <span>${esc(mc.name)}</span>
                        </a>
                    `).join('')}
                </div>
            </section>
        </div>`;

        // Bind copy buttons
        main.querySelectorAll('[data-copy-val]').forEach((btn) => {
            btn.addEventListener('click', () => {
                copyText(btn.dataset.copyVal, btn.dataset.copyLbl || 'Value', btn.classList.contains('fd-copy-btn') ? btn : null);
            });
        });

        document.getElementById('fdScrollCodesBtn').addEventListener('click', () => {
            const el = document.getElementById('fdCodesSection');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        document.getElementById('fdPinAllBtn').addEventListener('click', () => pinAllColors(c));

        // Wind / Play-Pause / Flat controls
        const playBtn = document.getElementById('fdPlayPauseBtn');
        const windSlider = document.getElementById('fdWindSlider');
        const flatBtn = document.getElementById('fdFlatToggleBtn');

        playBtn.addEventListener('click', () => {
            if (waveState.flat) {
                waveState.flat = false;
                waveState.paused = false;
                flatBtn.classList.remove('is-active');
                flatBtn.textContent = 'Flat';
            } else {
                waveState.paused = !waveState.paused;
            }
            playBtn.innerHTML = waveState.paused ? ICON_PLAY : ICON_PAUSE;
            playBtn.setAttribute('aria-label', waveState.paused ? 'Play animation' : 'Pause animation');
            if (!waveState.paused && !waveState.flat) scheduleWaveLoop();
            else if (waveState.raf) { global.cancelAnimationFrame(waveState.raf); waveState.raf = null; }
        });

        windSlider.addEventListener('input', (e) => {
            waveState.wind = Number(e.target.value);
            if (waveState.flat) {
                waveState.flat = false;
                flatBtn.classList.remove('is-active');
                flatBtn.textContent = 'Flat';
                waveState.paused = false;
                playBtn.innerHTML = ICON_PAUSE;
                scheduleWaveLoop();
            }
        });

        flatBtn.addEventListener('click', () => {
            waveState.flat = !waveState.flat;
            flatBtn.classList.toggle('is-active', waveState.flat);
            flatBtn.textContent = waveState.flat ? 'Wave' : 'Flat';
            if (waveState.flat) {
                playBtn.innerHTML = ICON_PLAY;
                if (waveState.raf) { global.cancelAnimationFrame(waveState.raf); waveState.raf = null; }
                drawStage();
            } else {
                waveState.paused = false;
                playBtn.innerHTML = ICON_PAUSE;
                scheduleWaveLoop();
            }
        });

        // Start smooth waving canvas + pause when off-screen or tab hidden
        setupReveal();
        loadBitmap(c.code, () => {
            drawStage();
            scheduleWaveLoop();
        });
        const heroEl = document.querySelector('.fd-hero');
        if (heroEl && 'IntersectionObserver' in global) {
            const heroIO = new IntersectionObserver((entries) => {
                waveState.inView = entries[0].isIntersecting;
                scheduleWaveLoop();
            }, { threshold: 0.02 });
            heroIO.observe(heroEl);
        }
        document.addEventListener('visibilitychange', scheduleWaveLoop);
        global.addEventListener('resize', () => {
            if (waveState.flat || waveState.paused) drawStage();
        }, { passive: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})(window);
