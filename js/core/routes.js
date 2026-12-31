(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const PAGE_ROUTES = {
        home: 'index.html',
        family: 'families.html',
        graphic: 'pt-colors.html?source=graphic',
        standard: 'pt-colors.html?source=standard',
        linear: 'spectrum.html',
        'color-detail': 'color.html',

        'tool:paint': 'paint.html',
        'tool:flags': 'flags.html',
        'tool:flag-detail': 'flag.html',
        'tool:pt': 'pt-colors.html?source=graphic',
        'tool:pt-detail': 'pt-colors.html',

        'tool:ral': 'standards.html?tab=ral',
        'tool:ral-detail': 'standards.html?tab=ral',
        'tool:tailwind': 'standards.html?tab=tailwind',
        'tool:tailwind-detail': 'standards.html?tab=tailwind',

        'tool:converter': 'converter.html',
        'tool:hex-to-rgb': 'converter.html?type=hex-to-rgb',
        'tool:rgb-to-hex': 'converter.html?type=rgb-to-hex',
        'tool:hex-to-hsl': 'converter.html?type=hex-to-hsl',
        'tool:hsl-to-hex': 'converter.html?type=hsl-to-hex',
        'tool:hex-to-oklch': 'converter.html?type=hex-to-oklch',
        'tool:oklch-to-hex': 'converter.html?type=oklch-to-hex',
        'tool:hex-to-cmyk': 'converter.html?type=hex-to-cmyk',
        'tool:cmyk-to-hex': 'converter.html?type=cmyk-to-hex',
        'tool:hex-to-ral': 'converter.html?type=hex-to-ral',
        'tool:hex-to-pantone': 'converter.html?type=hex-to-pantone',
        'tool:hex-to-pt': 'converter.html?type=hex-to-pantone',
        'tool:hex-to-tailwind': 'converter.html?type=hex-to-tailwind',
        'tool:hex-to-tw': 'converter.html?type=hex-to-tailwind',
        'tool:hex-to-paint': 'converter.html?type=hex-to-paint',
        'tool:paint-match': 'converter.html?type=hex-to-paint',

        'tool:all': 'tools.html?tool=all',
        'tool:palettes': 'tools.html?tool=palettes',
        'tool:picker': 'tools.html?tool=picker',
        'tool:extractor': 'tools.html?tool=extractor',
        'tool:mixer': 'tools.html?tool=mixer',
        'tool:gradient': 'tools.html?tool=gradient',
        'tool:contrast': 'tools.html?tool=contrast',
        'tool:palette-gen': 'tools.html?tool=palette-gen',
        'tool:ui-theme': 'tools.html?tool=ui-theme',
        'tool:color-wheel': 'tools.html?tool=color-wheel',
        'tool:mesh-gradient': 'tools.html?tool=mesh-gradient',
        'tool:hue-test': 'tools.html?tool=hue-test',
        'tool:seasonal-analysis': 'tools.html?tool=seasonal-analysis',
        'tool:chart-scales': 'tools.html?tool=chart-scales',
        'tool:css-filters': 'tools.html?tool=css-filters',
        'tool:color-names': 'tools.html?tool=color-names',
        'tool:palette-checker': 'tools.html?tool=palette-checker',
        'tool:tailwind-scale': 'tools.html?tool=tailwind-scale'
    };

    function getCurrentFile() {
        const path = String(global.location.pathname || '').replace(/\\/g, '/');
        const name = path.split('/').pop();
        return name ? name.toLowerCase() : 'index.html';
    }

    function appendQueryParams(baseUrl, extraParams) {
        const [rawPath, existingQuery] = String(baseUrl || 'index.html').split('?');
        const qs = new URLSearchParams(existingQuery || '');
        if (extraParams && typeof extraParams === 'object') {
            Object.keys(extraParams).forEach((k) => {
                const val = extraParams[k];
                if (val !== undefined && val !== null && val !== '') {
                    qs.set(k, String(val));
                }
            });
        }
        const str = qs.toString();
        return str ? `${rawPath}?${str}` : rawPath;
    }

    function buildQueryString(params) {
        if (!params || typeof params !== 'object') return '';
        const qs = new URLSearchParams();
        Object.keys(params).forEach((k) => {
            const val = params[k];
            if (val !== undefined && val !== null && val !== '') {
                qs.set(k, String(val));
            }
        });
        const str = qs.toString();
        return str ? `?${str}` : '';
    }

    function getUrlForMode(mode, params) {
        const base = PAGE_ROUTES[mode] || PAGE_ROUTES.home;
        return appendQueryParams(base, params);
    }

    function getUrlForTool(toolId, params) {
        if (toolId === 'pt' && params && params.source === 'standard') {
            return appendQueryParams('pt-colors.html?source=standard', params);
        }
        const key = `tool:${toolId || 'all'}`;
        const base = PAGE_ROUTES[key] || PAGE_ROUTES['tool:all'];
        return appendQueryParams(base, params);
    }

    function isSamePage(targetUrl) {
        const [rawTarget, rawQuery] = String(targetUrl || '').split('#')[0].split('?');
        if (rawTarget.toLowerCase() !== getCurrentFile()) return false;
        const cur = readQueryParams();
        const next = {};
        if (rawQuery) {
            new URLSearchParams(rawQuery).forEach((v, k) => { next[k] = v; });
        }
        // Only treat as same page when the primary sub-view key also matches
        for (const key of ['family', 'source', 'tab', 'type', 'tool', 'code', 'num', 'token']) {
            if ((cur[key] || '') !== (next[key] || '')) return false;
        }
        return true;
    }

    function readQueryParams() {
        const out = {};
        try {
            const qs = new URLSearchParams(global.location.search || '');
            qs.forEach((v, k) => {
                out[k] = v;
            });
        } catch (err) {
            /* ignore */
        }
        return out;
    }

    function getUrlForPtColor(code, source) {
        const params = { code: code || '' };
        if (source === 'standard' || source === 'coty' || source === 'graphic') {
            params.source = source;
        }
        return appendQueryParams('pt-colors.html', params);
    }

    function getUrlForRalColor(num) {
        const clean = String(num || '3020').replace(/^ral\s*/i, '').trim();
        return appendQueryParams('standards.html?tab=ral', { num: clean });
    }

    function getUrlForTailwindColor(token) {
        const clean = String(token || 'indigo-500').trim().toLowerCase().replace(/^(bg|text|border)-/, '');
        return appendQueryParams('standards.html?tab=tailwind', { token: clean });
    }

    function getUrlForPaintColor(brandId, paintId, roomId) {
        const params = {};
        if (brandId) params.brand = String(brandId).toLowerCase();
        if (paintId) params.paint = String(paintId);
        if (roomId) params.room = String(roomId);
        return appendQueryParams('paint.html', params);
    }

    function normalizeHex6(raw) {
        const clean = String(raw || '').trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
            return (clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]).toUpperCase();
        }
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
            return clean.toUpperCase();
        }
        return '22C55E';
    }

    function resolvePtSource(code, explicitSource) {
        if (explicitSource === 'standard' || explicitSource === 'coty' || explicitSource === 'graphic') {
            return explicitSource;
        }
        const clean = String(code || '').trim();
        if (/\d{2}\s*[·\-]\s*\d{4}/.test(clean)) return 'standard';
        if (App.StandardPalette && typeof App.StandardPalette.findByCode === 'function' && App.StandardPalette.findByCode(clean)) {
            return 'standard';
        }
        return 'graphic';
    }

    function getUrlForColorDetail(colorOrHex, options) {
        const opts = options && typeof options === 'object' ? options : {};
        const isObj = colorOrHex && typeof colorOrHex === 'object';
        const rawHex = isObj
            ? (opts.hex || colorOrHex.hex8 || colorOrHex.hex || '')
            : (colorOrHex || opts.hex || '');
        let r12 = opts.r12 !== undefined ? opts.r12 : (isObj ? colorOrHex.r12 : undefined);
        let g12 = opts.g12 !== undefined ? opts.g12 : (isObj ? colorOrHex.g12 : undefined);
        let b12 = opts.b12 !== undefined ? opts.b12 : (isObj ? colorOrHex.b12 : undefined);

        const rawName = opts.name !== undefined
            ? opts.name
            : (isObj ? (colorOrHex.name || colorOrHex.codeBase || '') : '');

        if (!opts.forceColorPage) {
            const nameStr = String(rawName || '').trim();
            const isPt = Boolean(opts.ptSource) || /^PT\s+/i.test(nameStr);
            if (isPt && nameStr) {
                const cleanPtCode = nameStr.replace(/\s+(U|C|UP|CP)$/i, '').trim();
                const ptSrc = resolvePtSource(cleanPtCode, opts.ptSource || (isObj ? colorOrHex.ptSource : undefined));
                return getUrlForPtColor(cleanPtCode, ptSrc);
            }
            const ralNumOpt = opts.ralNum || (isObj ? colorOrHex.ralNum : undefined);
            const ralMatch = ralNumOpt
                ? String(ralNumOpt).replace(/^ral\s*/i, '').trim()
                : ((nameStr.match(/^RAL\s*(\d{4})\b/i) || [])[1] || '');
            if (ralMatch) {
                return getUrlForRalColor(ralMatch);
            }
        }

        const hex6 = normalizeHex6(rawHex);
        if ((r12 === undefined || g12 === undefined || b12 === undefined) && App.ColorMath && App.ColorMath.hex8ToRgb12) {
            const conv = App.ColorMath.hex8ToRgb12(`#${hex6}`);
            if (r12 === undefined) r12 = conv.r12;
            if (g12 === undefined) g12 = conv.g12;
            if (b12 === undefined) b12 = conv.b12;
        }

        const qs = new URLSearchParams({ hex: hex6 });
        if (rawName) qs.set('name', String(rawName));

        let fam = opts.fam || (isObj ? colorOrHex.fam : '') || '';
        if (!fam && App.ColorMath && App.ColorMath.rgb12ToHsl && App.ColorMath.findClosestFamilyId) {
            if (typeof r12 === 'number' && typeof g12 === 'number' && typeof b12 === 'number') {
                const { h, s } = App.ColorMath.rgb12ToHsl(r12, g12, b12);
                fam = App.ColorMath.findClosestFamilyId(h, s) || '';
            }
        }
        if (fam) qs.set('fam', String(fam));

        if (typeof r12 === 'number' && typeof g12 === 'number' && typeof b12 === 'number') {
            qs.set('r12', String(Math.min(4095, Math.max(0, Math.round(r12)))));
            qs.set('g12', String(Math.min(4095, Math.max(0, Math.round(g12)))));
            qs.set('b12', String(Math.min(4095, Math.max(0, Math.round(b12)))));
        }

        const fallbackBits = (App.State && App.State.getActiveBits) ? App.State.getActiveBits() : 8;
        const bits = [6, 8, 10, 12].includes(Number(opts.bits))
            ? Number(opts.bits)
            : (isObj && [6, 8, 10, 12].includes(Number(colorOrHex.bits)) ? Number(colorOrHex.bits) : fallbackBits);
        qs.set('bits', String(bits));

        return `color.html?${qs.toString()}`;
    }

    function openColorDetail(colorOrHex, options) {
        navigate(getUrlForColorDetail(colorOrHex, options));
    }

    function navigate(url) {
        if (!url) return;
        global.location.href = url;
    }

    App.Routes = {
        PAGE_ROUTES,
        getCurrentFile,
        buildQueryString,
        getUrlForMode,
        getUrlForTool,
        getUrlForPtColor,
        getUrlForRalColor,
        getUrlForTailwindColor,
        getUrlForPaintColor,
        getUrlForColorDetail,
        openColorDetail,
        isSamePage,
        readQueryParams,
        navigate
    };
})(window);
