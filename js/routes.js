(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const PAGE_ROUTES = {
        home: 'index.html',
        family: 'nhom-mau.html',
        graphic: 'do-hoa-pt.html',
        standard: 'noi-that-pt.html',
        linear: 'pha-mau.html',
        'color-detail': 'color.html',
        'tool:ral': 'ral.html',
        'tool:ral-detail': 'ral-color.html',
        'tool:tailwind': 'tailwind.html',
        'tool:tailwind-detail': 'tailwind-color.html',
        'tool:paint': 'paint.html',
        'tool:palettes': 'palettes.html',
        'tool:picker': 'color-picker.html',
        'tool:extractor': 'extractor.html',
        'tool:converter': 'converter.html',
        'tool:hex-to-rgb': 'hex-to-rgb.html',
        'tool:rgb-to-hex': 'rgb-to-hex.html',
        'tool:hex-to-hsl': 'hex-to-hsl.html',
        'tool:hsl-to-hex': 'hsl-to-hex.html',
        'tool:hex-to-oklch': 'hex-to-oklch.html',
        'tool:oklch-to-hex': 'oklch-to-hex.html',
        'tool:hex-to-cmyk': 'hex-to-cmyk.html',
        'tool:cmyk-to-hex': 'cmyk-to-hex.html',
        'tool:hex-to-ral': 'hex-to-ral.html',
        'tool:hex-to-pantone': 'hex-to-pantone.html',
        'tool:hex-to-pt': 'hex-to-pantone.html',
        'tool:hex-to-tailwind': 'hex-to-tailwind.html',
        'tool:hex-to-tw': 'hex-to-tailwind.html',
        'tool:hex-to-paint': 'hex-to-paint.html',
        'tool:paint-match': 'hex-to-paint.html',
        'tool:mixer': 'color-mixer.html',
        'tool:gradient': 'gradient.html',
        'tool:contrast': 'contrast.html',
        'tool:palette-gen': 'palette-gen.html',
        'tool:ui-theme': 'ui-theme.html',
        'tool:all': 'all-tools.html',
        'tool:pt': 'do-hoa-pt.html',
        'tool:pt-detail': 'pt-color.html'
    };

    function getCurrentFile() {
        const path = String(global.location.pathname || '').replace(/\\/g, '/');
        const name = path.split('/').pop();
        return name ? name.toLowerCase() : 'index.html';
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
        if (mode === 'family' && params && params.family) {
            const famSlug = String(params.family).toLowerCase();
            const rest = Object.assign({}, params);
            delete rest.family;
            return `shades-of-${famSlug}.html` + buildQueryString(rest);
        }
        const file = PAGE_ROUTES[mode] || PAGE_ROUTES.home;
        return file + buildQueryString(params);
    }

    function getUrlForTool(toolId, params) {
        const key = `tool:${toolId || 'all'}`;
        if (toolId === 'pt' && params && params.source === 'standard') {
            const rest = Object.assign({}, params);
            delete rest.source;
            return PAGE_ROUTES.standard + buildQueryString(rest);
        }
        const file = PAGE_ROUTES[key] || PAGE_ROUTES['tool:all'];
        return file + buildQueryString(params);
    }

    function isSamePage(targetUrl) {
        const targetFile = String(targetUrl || '').split('?')[0].split('#')[0].toLowerCase();
        return targetFile === getCurrentFile();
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
        return PAGE_ROUTES['tool:pt-detail'] + buildQueryString(params);
    }

    function getUrlForRalColor(num) {
        const clean = String(num || '3020').replace(/^ral\s*/i, '').trim();
        return PAGE_ROUTES['tool:ral-detail'] + buildQueryString({ num: clean });
    }

    function getUrlForTailwindColor(token) {
        const clean = String(token || 'indigo-500').trim().toLowerCase().replace(/^(bg|text|border)-/, '');
        return PAGE_ROUTES['tool:tailwind-detail'] + buildQueryString({ token: clean });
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
