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
        'tool:ui-theme': 'tools.html?tool=ui-theme'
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
        isSamePage,
        readQueryParams,
        navigate
    };
})(window);
