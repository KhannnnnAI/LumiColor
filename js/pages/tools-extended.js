(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const CM = App.ColorMath;

    const extState = {
        wheelHex: '#3B82F6',
        wheelRule: 'complementary', // complementary | analogous | triadic | split | tetradic | square | monochromatic
        meshBase: '#FF98B7',
        meshSpread: 58,
        meshAspect: 'desktop', // desktop | phone | square
        meshShowPoints: true,
        meshDriftPlaying: false,
        meshActivePreset: 'sun-shower',
        meshPoints: [
            { x: 27, y: 28, color: '#FFF87C' },
            { x: 84, y: 35, color: '#4800FF' },
            { x: 66, y: 81, color: '#FF1687' },
            { x: 13, y: 79, color: '#FF5D05' }
        ],
        meshHistory: [],
        meshRecent: loadMeshRecent(),
        hueDiff: 8, // 6 | 8 | 10 tiles per row (including 2 anchors)
        hueRows: null,
        hueSelected: null,
        hueScored: false,
        saUndertone: 'warm', // warm | neutral | cool
        saValue: 'medium',   // light | medium | deep
        saChroma: 'soft',    // soft | clear | vivid
        saSelectedSeason: 'soft-autumn',
        csType: 'sequential', // sequential | diverging | categorical
        csSteps: 7,
        csStart: '#1E1B4B',
        csMid: '#F8FAFC',
        csEnd: '#10B981',
        csExportTab: 'css',
        cfHex: '#C5FF48',
        cfIcon: 'burst',
        cfBg: 'dark', // dark | light | grid
        cfSplit: 50,
        cfStepIdx: 5, // 0..5 cumulative pipeline step
        cfCustomUrl: '',
        cfRecent: loadCfRecent(),
        cnHex: '#E63946',
        cnSearch: '',
        pcColors: ['#1F1745', '#644AF3', '#F6CADF', '#FA6233', '#FEE54C'],
        pcText: '#1F1745, #644AF3, #F6CADF, #FA6233, #FEE54C',
        pcLevel: 'aa', // aa (4.5) | aaa (7.0) | large (3.0)
        pcPassesOnly: false,
        pcSelFg: 0,
        pcSelBg: 2,
        pcRecent: loadPcRecent(),
        tsHex: '#FF5517',
        tsName: 'brand',
        tsPreviewDark: false,
        tsChecklist: [true, true, false],
        tsRecent: loadTsRecent(),
        tsChroma: 100,
        tsHueShift: 0,
        tsExportTab: 'tw4-oklch'
    };

    const PC_RECENT_KEY = 'lumi_palchecker_recent_v1';
    function loadPcRecent() {
        try {
            const raw = global.localStorage.getItem(PC_RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr.filter((x) => Array.isArray(x) && x.length >= 2).slice(0, 10);
            }
        } catch (err) { /* ignore */ }
        return [];
    }
    function savePcRecent(cols) {
        if (!Array.isArray(cols) || cols.length < 2) return;
        const clean = cols.slice(0, 12).map((c) => normalizeHex(c));
        const sig = clean.join(',');
        extState.pcRecent = [clean].concat((extState.pcRecent || []).filter((r) => r.join(',') !== sig)).slice(0, 10);
        try {
            global.localStorage.setItem(PC_RECENT_KEY, JSON.stringify(extState.pcRecent));
        } catch (err) { /* ignore */ }
    }

    const CF_RECENT_KEY = 'lumi_cssfilter_recent_v1';
    function loadCfRecent() {
        try {
            const raw = global.localStorage.getItem(CF_RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr.filter((x) => typeof x === 'string' && /^#[0-9A-Fa-f]{6}$/.test(x)).slice(0, 12);
            }
        } catch (err) { /* ignore */ }
        return ['#C5FF48'];
    }
    function saveCfRecent(hex) {
        const clean = normalizeHex(hex);
        extState.cfRecent = [clean].concat((extState.cfRecent || []).filter((x) => x !== clean)).slice(0, 12);
        try {
            global.localStorage.setItem(CF_RECENT_KEY, JSON.stringify(extState.cfRecent));
        } catch (err) { /* ignore */ }
    }

    const MG_RECENT_KEY = 'lumi_mesh_recent_v1';
    function loadMeshRecent() {
        try {
            const raw = global.localStorage.getItem(MG_RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr.filter((x) => x && x.base && Array.isArray(x.pts) && x.pts.length === 4).slice(0, 10);
            }
        } catch (err) { /* ignore */ }
        return [];
    }
    function saveMeshRecent(base, pts, spread) {
        const entry = {
            base: normalizeHex(base),
            spread: clamp(Math.round(spread), 20, 95),
            pts: pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), color: normalizeHex(p.color) }))
        };
        const sig = entry.base + '|' + entry.pts.map((p) => p.color).join(',');
        extState.meshRecent = [entry].concat((extState.meshRecent || []).filter((r) => (r.base + '|' + r.pts.map((p) => p.color).join(',')) !== sig)).slice(0, 10);
        try {
            global.localStorage.setItem(MG_RECENT_KEY, JSON.stringify(extState.meshRecent));
        } catch (err) { /* ignore */ }
    }

    const TS_RECENT_KEY = 'lumi_twscale_recent_v1';
    function loadTsRecent() {
        try {
            const raw = global.localStorage.getItem(TS_RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            if (Array.isArray(arr)) {
                return arr.filter((x) => typeof x === 'string' && /^#[0-9A-Fa-f]{6}$/.test(x)).slice(0, 12);
            }
        } catch (err) { /* ignore */ }
        return ['#FF5517'];
    }
    function saveTsRecent(hex) {
        const clean = normalizeHex(hex);
        extState.tsRecent = [clean].concat((extState.tsRecent || []).filter((x) => x !== clean)).slice(0, 12);
        try {
            global.localStorage.setItem(TS_RECENT_KEY, JSON.stringify(extState.tsRecent));
        } catch (err) { /* ignore */ }
    }

    // =========================================================================
    // SHARED HELPERS
    // =========================================================================
    function clamp(v, min, max) {
        return Math.min(max, Math.max(min, v));
    }

    function normalizeHex(raw, fallback) {
        const clean = String(raw || '').trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
            return '#' + (clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]).toUpperCase();
        }
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
            return '#' + clean.toUpperCase();
        }
        return fallback || '#3B82F6';
    }

    function hexToHsl(hex) {
        const rgb12 = CM.hex8ToRgb12(normalizeHex(hex));
        const { h, s, l } = CM.rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
        return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function hslToHex(h, s, l) {
        const rgb12 = CM.hslToRgb12(((h % 360) + 360) % 360, clamp(s, 0, 100) / 100, clamp(l, 0, 100) / 100);
        return CM.rgb8ToHex(Math.round((rgb12.r12 * 255) / 4095), Math.round((rgb12.g12 * 255) / 4095), Math.round((rgb12.b12 * 255) / 4095));
    }

    function oklchToHex(L, C, H) {
        const srgb = CM.oklchToSrgb(clamp(L, 0, 1), clamp(C, 0, 0.4), ((H % 360) + 360) % 360);
        return CM.rgb8ToHex(Math.round(srgb.r * 255), Math.round(srgb.g * 255), Math.round(srgb.b * 255));
    }

    function hexToOklch(hex) {
        const rgb = CM.hexToRgb8(normalizeHex(hex));
        return CM.srgbToOklch(rgb.r / 255, rgb.g / 255, rgb.b / 255);
    }

    function hexToOklab(hex) {
        const ok = hexToOklch(hex);
        const rad = (ok.H * Math.PI) / 180;
        return { L: ok.L, a: ok.C * Math.cos(rad), b: ok.C * Math.sin(rad) };
    }

    function oklabDist(hexA, hexB) {
        const a = hexToOklab(hexA);
        const b = hexToOklab(hexB);
        return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b) * 100;
    }

    function getInk(hex) {
        const rgb = CM.hexToRgb8(normalizeHex(hex));
        const lum = CM.getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        return lum > 0.34 ? '#09090B' : '#FFFFFF';
    }

    function contrastBetween(hexA, hexB) {
        const a = CM.hexToRgb8(normalizeHex(hexA));
        const b = CM.hexToRgb8(normalizeHex(hexB));
        return CM.calcContrastRatio(
            CM.getRelativeLuminance(a.r / 255, a.g / 255, a.b / 255),
            CM.getRelativeLuminance(b.r / 255, b.g / 255, b.b / 255)
        );
    }

    function makeBridge(hex, state) {
        const rgb12 = CM.hex8ToRgb12(normalizeHex(hex));
        return CM.computeBridgeColor(rgb12.r12, rgb12.g12, rgb12.b12, null, state.paper, App.State.getActiveBits());
    }

    function topbarHtml(currentTitle, rightHtml) {
        return `
            <div class="pk-topbar">
                <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                    <button type="button" class="pk-crumb-link" data-xt-back>
                        <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 3.5L5.5 8 10 12.5"/>
                        </svg>
                        <span>All tools</span>
                    </button>
                    <span class="pk-crumb-sep" aria-hidden="true">/</span>
                    <span class="pk-crumb-current">${currentTitle}</span>
                </nav>
                <div class="pk-top-actions">${rightHtml || ''}</div>
            </div>
        `;
    }

    function bindBack(mount, handlers) {
        const btn = mount.querySelector('[data-xt-back]');
        if (btn) btn.addEventListener('click', () => handlers.onOpenTool('all'));
    }

    function openCustomPicker(anchorEl, hex, onChange, onCommit) {
        if (App.ToolsSuite && typeof App.ToolsSuite.openColorPopover === 'function') {
            App.ToolsSuite.openColorPopover(anchorEl, normalizeHex(hex, '#3B82F6'), onChange, onCommit);
        }
    }

    // =========================================================================
    // 1. COLOR WHEEL STUDIO
    // =========================================================================
    const WHEEL_RULES = [
        { id: 'complementary', label: 'Complementary', offsets: [0, 180] },
        { id: 'analogous', label: 'Analogous', offsets: [-30, 0, 30] },
        { id: 'triadic', label: 'Triadic', offsets: [0, 120, 240] },
        { id: 'split', label: 'Split Comp', offsets: [0, 150, 210] },
        { id: 'tetradic', label: 'Tetradic', offsets: [0, 60, 180, 240] },
        { id: 'square', label: 'Square', offsets: [0, 90, 180, 270] },
        { id: 'monochromatic', label: 'Monochromatic', offsets: [0] }
    ];

    function renderColorWheel(mount, state, handlers) {
        let hsl = hexToHsl(extState.wheelHex);

        const computeHarmony = () => {
            const rule = WHEEL_RULES.find((r) => r.id === extState.wheelRule) || WHEEL_RULES[0];
            if (rule.id === 'monochromatic') {
                const steps = [
                    clamp(hsl.l + 28, 12, 92),
                    clamp(hsl.l + 14, 12, 92),
                    hsl.l,
                    clamp(hsl.l - 14, 10, 88),
                    clamp(hsl.l - 28, 8, 84)
                ];
                return steps.map((lv, idx) => ({
                    role: idx === 2 ? 'Base' : `Tint/Shade ${idx + 1}`,
                    h: hsl.h,
                    s: hsl.s,
                    l: lv,
                    hex: hslToHex(hsl.h, hsl.s, lv)
                }));
            }
            return rule.offsets.map((off, idx) => {
                const nh = ((hsl.h + off) % 360 + 360) % 360;
                return {
                    role: off === 0 ? 'Base' : `Harmony ${idx + 1} (${off > 0 ? '+' : ''}${off}°)`,
                    h: nh,
                    s: hsl.s,
                    l: hsl.l,
                    hex: hslToHex(nh, hsl.s, hsl.l)
                };
            });
        };

        mount.innerHTML = `
            ${topbarHtml('Color wheel', `
                <button id="cwRandomBtn" type="button" class="xt-btn">Random</button>
                <button id="cwCopyCssBtn" type="button" class="xt-btn">Copy CSS</button>
                <button id="cwOpenPalBtn" type="button" class="xt-btn xt-btn-primary">Open in Palette Gen →</button>
            `)}

            <div class="xt-hero-row">
                <div>
                    <h1 class="xt-title">Color wheel</h1>
                    <p class="xt-sub">Drag directly on the interactive HSL wheel to explore complementary, analogous, triadic, split-complementary, and tetradic harmonies.</p>
                </div>
                <div class="xt-color-input-pill">
                    <button type="button" class="xt-color-swatch-btn" id="cwSwatchWrap" style="background:${extState.wheelHex};" aria-label="Pick base color" title="Pick base color"></button>
                    <input id="cwHexInput" type="text" class="xt-hex-field" value="${extState.wheelHex}" spellcheck="false">
                </div>
            </div>

            <div class="xt-pill-group" role="tablist" aria-label="Color harmony rule">
                ${WHEEL_RULES.map((r) => `
                    <button type="button" class="xt-pill ${extState.wheelRule === r.id ? 'active' : ''}" data-cw-rule="${r.id}">${r.label}</button>
                `).join('')}
            </div>

            <div class="xt-grid-2">
                <div class="xt-card cw-stage-card">
                    <div id="cwWheelWrap" class="cw-wheel-wrap">
                        <canvas id="cwWheelCanvas" class="cw-wheel-canvas" width="440" height="440"></canvas>
                        <svg id="cwOverlaySvg" class="cw-overlay-svg" viewBox="0 0 440 440" aria-hidden="true"></svg>
                    </div>
                    <div style="width:100%; display:flex; flex-direction:column; gap:10px;">
                        <label class="xt-slider-row">
                            <span>Hue</span>
                            <input id="cwHueSl" type="range" min="0" max="360" value="${hsl.h}">
                            <span id="cwHueVal" class="xt-slider-val">${hsl.h}°</span>
                        </label>
                        <label class="xt-slider-row">
                            <span>Saturation</span>
                            <input id="cwSatSl" type="range" min="0" max="100" value="${hsl.s}">
                            <span id="cwSatVal" class="xt-slider-val">${hsl.s}%</span>
                        </label>
                        <label class="xt-slider-row">
                            <span>Lightness</span>
                            <input id="cwLigSl" type="range" min="8" max="92" value="${hsl.l}">
                            <span id="cwLigVal" class="xt-slider-val">${hsl.l}%</span>
                        </label>
                    </div>
                </div>

                <div style="display:flex; flex-direction:column; gap:16px;">
                    <div class="xt-card">
                        <div class="xt-card-title">
                            <span>Harmony palette</span>
                            <span id="cwRuleLabel" style="font-weight:500;color:#8E8E98;"></span>
                        </div>
                        <div id="cwSwatches" class="cw-swatches-grid"></div>
                    </div>

                    <div class="xt-card">
                        <div class="xt-card-title"><span>CSS Custom Properties</span></div>
                        <pre id="cwCssCode" class="xt-code-box"></pre>
                    </div>
                </div>
            </div>
        `;

        bindBack(mount, handlers);

        const canvas = document.getElementById('cwWheelCanvas');
        const ctx = canvas.getContext('2d');
        const overlaySvg = document.getElementById('cwOverlaySvg');
        const wheelWrap = document.getElementById('cwWheelWrap');
        const hueSl = document.getElementById('cwHueSl');
        const satSl = document.getElementById('cwSatSl');
        const ligSl = document.getElementById('cwLigSl');
        const hexInput = document.getElementById('cwHexInput');
        const swatchWrap = document.getElementById('cwSwatchWrap');

        const drawWheelBg = () => {
            const size = canvas.width;
            const cx = size / 2;
            const cy = size / 2;
            const r = size / 2 - 4;
            const img = ctx.createImageData(size, size);
            const data = img.data;

            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const dx = x - cx;
                    const dy = y - cy;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const idx = (y * size + x) * 4;
                    if (dist > r) {
                        data[idx + 3] = 0;
                        continue;
                    }
                    let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
                    if (angle < 0) angle += 360;
                    const sat = clamp(dist / r, 0, 1);
                    const rgb12 = CM.hslToRgb12(angle, sat, hsl.l / 100);
                    data[idx] = Math.round((rgb12.r12 * 255) / 4095);
                    data[idx + 1] = Math.round((rgb12.g12 * 255) / 4095);
                    data[idx + 2] = Math.round((rgb12.b12 * 255) / 4095);
                    data[idx + 3] = dist > r - 1.5 ? Math.round(clamp((r - dist) / 1.5, 0, 1) * 255) : 255;
                }
            }
            ctx.putImageData(img, 0, 0);
        };

        let lastLightnessDrawn = -1;

        const update = (skipHexInput) => {
            extState.wheelHex = hslToHex(hsl.h, hsl.s, hsl.l);
            if (lastLightnessDrawn !== hsl.l) {
                drawWheelBg();
                lastLightnessDrawn = hsl.l;
            }

            hueSl.value = hsl.h;
            satSl.value = hsl.s;
            ligSl.value = hsl.l;
            document.getElementById('cwHueVal').textContent = `${hsl.h}°`;
            document.getElementById('cwSatVal').textContent = `${hsl.s}%`;
            document.getElementById('cwLigVal').textContent = `${hsl.l}%`;
            swatchWrap.style.background = extState.wheelHex;
            if (!skipHexInput && document.activeElement !== hexInput) {
                hexInput.value = extState.wheelHex;
            }

            const harmony = computeHarmony();
            const ruleObj = WHEEL_RULES.find((r) => r.id === extState.wheelRule);
            document.getElementById('cwRuleLabel').textContent = ruleObj ? ruleObj.label : '';

            // Render SVG spokes & handles
            const cx = 220;
            const cy = 220;
            const maxR = 212;
            const pts = harmony.map((c, idx) => {
                const rad = ((c.h - 90) * Math.PI) / 180;
                const rr = (c.s / 100) * maxR;
                return { x: cx + Math.cos(rad) * rr, y: cy + Math.sin(rad) * rr, hex: c.hex, isBase: c.role === 'Base' || idx === 0 };
            });

            const linesHtml = pts.map((p) => `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="rgba(255,255,255,0.65)" stroke-width="1.8" stroke-dasharray="4 3"/>`).join('');
            const polyHtml = pts.length >= 3
                ? `<polygon points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.75)" stroke-width="1.6"/>`
                : '';
            const dotsHtml = pts.map((p) => `
                <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.isBase ? 13 : 10}" fill="${p.hex}" stroke="#FFFFFF" stroke-width="${p.isBase ? 3.5 : 2.5}"/>
            `).join('');

            overlaySvg.innerHTML = `${polyHtml}${linesHtml}<circle cx="${cx}" cy="${cy}" r="4" fill="#FFFFFF"/>${dotsHtml}`;

            // Render swatches
            const swatchesHost = document.getElementById('cwSwatches');
            swatchesHost.innerHTML = harmony.map((c) => {
                const ok = hexToOklch(c.hex);
                const ink = getInk(c.hex);
                return `
                    <div class="cw-swatch-card">
                        <div class="cw-swatch-fill" style="background:${c.hex};color:${ink};" data-cw-copy="${c.hex}" title="Click to copy ${c.hex}">
                            <span>${c.hex}</span>
                        </div>
                        <div class="cw-swatch-meta">
                            <strong>${c.role}</strong>
                            <span>hsl(${c.h} ${c.s}% ${c.l}%)</span>
                            <span>oklch(${(ok.L * 100).toFixed(0)}% ${ok.C.toFixed(3)} ${ok.H.toFixed(0)})</span>
                            <div class="cw-swatch-actions">
                                <button type="button" class="cw-mini-btn" data-cw-copy="${c.hex}">Copy</button>
                                <button type="button" class="cw-mini-btn" data-cw-pin="${c.hex}">Pin</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            swatchesHost.querySelectorAll('[data-cw-copy]').forEach((el) => {
                el.addEventListener('click', () => handlers.onCopy(el.dataset.cwCopy, 'HEX'));
            });
            swatchesHost.querySelectorAll('[data-cw-pin]').forEach((el) => {
                el.addEventListener('click', () => handlers.onTogglePin(makeBridge(el.dataset.cwPin, state)));
            });

            const cssLines = harmony.map((c, i) => `  --harmony-${i + 1}: ${c.hex};`).join('\n');
            document.getElementById('cwCssCode').textContent = `:root {\n${cssLines}\n}`;
        };

        const pickFromPointer = (clientX, clientY) => {
            const rect = wheelWrap.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dx = clientX - cx;
            const dy = clientY - cy;
            const maxR = rect.width / 2;
            let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
            if (angle < 0) angle += 360;
            const sat = clamp(Math.hypot(dx, dy) / maxR, 0, 1) * 100;
            hsl.h = Math.round(angle) % 360;
            hsl.s = Math.round(sat);
            update(false);
        };

        let dragging = false;
        wheelWrap.addEventListener('pointerdown', (e) => {
            dragging = true;
            wheelWrap.setPointerCapture(e.pointerId);
            pickFromPointer(e.clientX, e.clientY);
        });
        wheelWrap.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            pickFromPointer(e.clientX, e.clientY);
        });
        wheelWrap.addEventListener('pointerup', () => { dragging = false; });

        hueSl.addEventListener('input', () => { hsl.h = Number(hueSl.value); update(false); });
        satSl.addEventListener('input', () => { hsl.s = Number(satSl.value); update(false); });
        ligSl.addEventListener('input', () => { hsl.l = Number(ligSl.value); update(false); });

        swatchWrap.addEventListener('click', (e) => {
            e.stopPropagation();
            openCustomPicker(swatchWrap, extState.wheelHex, (hx) => {
                hsl = hexToHsl(hx);
                update(false);
            });
        });
        hexInput.addEventListener('input', () => {
            const rgb = CM.hexToRgb8(hexInput.value);
            if (rgb) {
                hsl = hexToHsl(CM.rgb8ToHex(rgb.r, rgb.g, rgb.b));
                update(true);
            }
        });

        mount.querySelectorAll('[data-cw-rule]').forEach((btn) => {
            btn.addEventListener('click', () => {
                extState.wheelRule = btn.dataset.cwRule;
                mount.querySelectorAll('[data-cw-rule]').forEach((b) => b.classList.toggle('active', b === btn));
                update(false);
            });
        });

        document.getElementById('cwRandomBtn').addEventListener('click', () => {
            hsl = { h: Math.floor(Math.random() * 360), s: 55 + Math.floor(Math.random() * 40), l: 42 + Math.floor(Math.random() * 24) };
            update(false);
        });

        document.getElementById('cwCopyCssBtn').addEventListener('click', () => {
            handlers.onCopy(document.getElementById('cwCssCode').textContent, 'CSS Harmony');
        });

        document.getElementById('cwOpenPalBtn').addEventListener('click', () => {
            const cols = computeHarmony().map((c) => c.hex.replace(/^#/, '')).join(',');
            handlers.onOpenTool('palette-gen', { colors: cols });
        });

        update(false);
    }

    // =========================================================================
    // 2. MESH GRADIENT WALLPAPER STUDIO
    // =========================================================================
    const MG_ASPECTS = {
        desktop: { id: 'desktop', label: 'Desktop', w: 2560, h: 1600, ratio: '16 / 10' },
        phone:   { id: 'phone',   label: 'Phone',   w: 1440, h: 2560, ratio: '9 / 16' },
        square:  { id: 'square',  label: 'Square',  w: 2160, h: 2160, ratio: '1 / 1' }
    };

    const MG_PRESETS = [
        {
            id: 'sun-shower', name: 'Sun shower', base: '#FF98B7', spread: 58,
            pts: [
                { x: 27, y: 28, color: '#FFF87C' },
                { x: 84, y: 35, color: '#4800FF' },
                { x: 66, y: 81, color: '#FF1687' },
                { x: 13, y: 79, color: '#FF5D05' }
            ]
        },
        {
            id: 'lagoon', name: 'Lagoon', base: '#125478', spread: 60,
            pts: [
                { x: 22, y: 24, color: '#E4F7FA' },
                { x: 84, y: 28, color: '#14E6BA' },
                { x: 64, y: 82, color: '#0047FF' },
                { x: 14, y: 76, color: '#0A5E82' }
            ]
        },
        {
            id: 'velvet', name: 'Velvet', base: '#2B1F3A', spread: 58,
            pts: [
                { x: 26, y: 26, color: '#F0CFCA' },
                { x: 84, y: 34, color: '#E6003A' },
                { x: 68, y: 82, color: '#0E0B38' },
                { x: 18, y: 72, color: '#8C4BA6' }
            ]
        },
        {
            id: 'desert', name: 'Desert', base: '#C89E75', spread: 60,
            pts: [
                { x: 24, y: 24, color: '#FFF5BE' },
                { x: 82, y: 30, color: '#8F4222' },
                { x: 66, y: 82, color: '#E85346' },
                { x: 16, y: 76, color: '#E5B24C' }
            ]
        },
        {
            id: 'mint', name: 'Mint', base: '#9AE6CA', spread: 60,
            pts: [
                { x: 26, y: 24, color: '#F4FFFB' },
                { x: 84, y: 28, color: '#C9D8FF' },
                { x: 66, y: 82, color: '#45E0B5' },
                { x: 16, y: 76, color: '#78CCA8' }
            ]
        },
        {
            id: 'carbon', name: 'Carbon', base: '#262629', spread: 58,
            pts: [
                { x: 26, y: 26, color: '#5A5A60' },
                { x: 86, y: 30, color: '#FFFFFF' },
                { x: 66, y: 82, color: '#8E8E96' },
                { x: 18, y: 78, color: '#0D0D10' }
            ]
        }
    ];

    const MG_ICON_UNDO = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`;
    const MG_ICON_SHUFFLE = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>`;
    const MG_ICON_PLAY = `<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M4 2.8v10.4L13 8 4 2.8z"/></svg>`;
    const MG_ICON_PAUSE = `<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="0.8"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="0.8"/></svg>`;
    const MG_ICON_EYE = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const MG_ICON_EYE_OFF = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/></svg>`;
    const MG_ICON_DOWNLOAD = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16"/></svg>`;
    const MG_ICON_COPY = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const MG_ICON_PIN = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`;
    const MG_ICON_RECENT = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    const MG_ICON_CHEV_D = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;

    let activeMeshDriftRaf = null;
    function stopMeshDrift() {
        if (activeMeshDriftRaf) {
            cancelAnimationFrame(activeMeshDriftRaf);
            activeMeshDriftRaf = null;
        }
    }

    function buildMeshCssString(base, pts, spread) {
        const layers = pts.map((p) => `  radial-gradient(at ${Math.round(p.x)}% ${Math.round(p.y)}%, ${p.color} 0px, transparent ${clamp(Math.round(spread), 20, 95)}%)`);
        return `background-color: ${base};\nbackground-image:\n${layers.join(',\n')};`;
    }

    function buildMeshBgInline(base, pts, spread) {
        const rad = clamp(Math.round(spread), 20, 95);
        const layers = pts.map((p) => `radial-gradient(at ${p.x.toFixed(1)}% ${p.y.toFixed(1)}%, ${p.color} 0px, transparent ${rad}%)`);
        return `background-color:${base};background-image:${layers.join(',')};`;
    }

    function renderMeshGradient(mount, state, handlers) {
        stopMeshDrift();
        let recentOpen = false;
        let driftBasePts = null;
        let driftStartTs = 0;

        const snapshotState = () => ({
            base: extState.meshBase,
            spread: extState.meshSpread,
            pts: extState.meshPoints.map((p) => ({ x: p.x, y: p.y, color: p.color }))
        });

        const pushHistory = () => {
            extState.meshHistory = (extState.meshHistory || []).slice(-19);
            extState.meshHistory.push(snapshotState());
        };

        const renderMeshExportCanvas = (w, h) => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            ctx.fillStyle = extState.meshBase;
            ctx.fillRect(0, 0, w, h);

            const scaleRef = Math.max(w, h);
            const rPx = scaleRef * (extState.meshSpread / 100);
            extState.meshPoints.forEach((p) => {
                const cx = (p.x / 100) * w;
                const cy = (p.y / 100) * h;
                const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(10, rPx));
                const rgb = CM.hexToRgb8(p.color) || { r: 255, g: 152, b: 183 };
                g.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},1)`);
                g.addColorStop(0.5, `rgba(${rgb.r},${rgb.g},${rgb.b},0.48)`);
                g.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
            });
            return c;
        };

        const renderFull = () => {
            stopMeshDrift();
            const aspect = MG_ASPECTS[extState.meshAspect] || MG_ASPECTS.desktop;
            const cssCode = buildMeshCssString(extState.meshBase, extState.meshPoints, extState.meshSpread);
            const rgb12 = CM.hex8ToRgb12(normalizeHex(extState.meshBase));
            const isPinned = App.State && App.State.isPinned && App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);

            mount.innerHTML = `
                <div class="pk-topbar">
                    <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                        <button type="button" class="pk-crumb-link" data-xt-back>
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M10 3.5L5.5 8 10 12.5"/>
                            </svg>
                            <span>All tools</span>
                        </button>
                        <span class="pk-crumb-sep" aria-hidden="true">/</span>
                        <span class="pk-crumb-current">Mesh gradient</span>
                    </nav>

                    <div class="pk-top-actions">
                        <button id="mgPinTopBtn" type="button" class="pk-top-btn ${isPinned ? 'is-active' : ''}" title="Pin base color">
                            ${MG_ICON_PIN}
                            <span>${isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>

                        <div class="pk-recent-menu-wrap">
                            <button id="mgRecentBtn" type="button" class="pk-top-btn" aria-expanded="${recentOpen}" aria-haspopup="true">
                                ${MG_ICON_RECENT}
                                <span>Recent</span>
                                ${MG_ICON_CHEV_D}
                            </button>
                            <div id="mgRecentPop" class="pk-recent-popover ${recentOpen ? '' : 'hidden'}" role="menu">
                                <div class="pk-recent-pop-head">
                                    <span>Recent wallpapers</span>
                                    <button id="mgClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                                </div>
                                <div class="pk-recent-pop-list">
                                    ${(extState.meshRecent && extState.meshRecent.length)
                                        ? extState.meshRecent.map((item, idx) => `
                                            <button type="button" class="pk-pop-item" data-mg-recent="${idx}">
                                                <span class="pk-pop-swatch" style="${buildMeshBgInline(item.base, item.pts, item.spread)}"></span>
                                                <span class="pk-pop-hex">${item.base}</span>
                                            </button>
                                        `).join('')
                                        : `<div class="pk-pop-empty">No recent wallpapers yet.</div>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Main 2-Column Wallpaper Studio -->
                <div class="mg2-studio">
                    <div class="mg2-stage-col">
                        <div class="mg2-stage-frame">
                            <div id="mg2CanvasBox" class="mg2-canvas-box is-${aspect.id}" style="aspect-ratio:${aspect.ratio};${buildMeshBgInline(extState.meshBase, extState.meshPoints, extState.meshSpread)}">
                                <div id="mg2NodesLayer" class="mg2-nodes-layer ${extState.meshShowPoints ? '' : 'is-hidden'}"></div>
                            </div>
                        </div>

                        <div class="mg2-stage-bar">
                            <button id="mg2DriftBtn" type="button" class="mg2-stage-link ${extState.meshDriftPlaying ? 'is-playing' : ''}">
                                ${extState.meshDriftPlaying ? MG_ICON_PAUSE : MG_ICON_PLAY}
                                <span>${extState.meshDriftPlaying ? 'Freeze drift' : 'Play drift'}</span>
                            </button>
                            <button id="mg2TogglePtsBtn" type="button" class="mg2-stage-link">
                                ${extState.meshShowPoints ? MG_ICON_EYE : MG_ICON_EYE_OFF}
                                <span>${extState.meshShowPoints ? 'Hide points' : 'Show points'}</span>
                            </button>
                        </div>
                    </div>

                    <aside class="mg2-controls">
                        <div class="mg2-head-row">
                            <h1 class="mg2-title">Wallpaper</h1>
                            <div class="mg2-head-btns">
                                <button id="mg2UndoBtn" type="button" class="mg2-circle-btn" title="Undo" aria-label="Undo" ${!(extState.meshHistory && extState.meshHistory.length) ? 'disabled' : ''}>
                                    ${MG_ICON_UNDO}
                                </button>
                                <button id="mg2ShuffleBtn" type="button" class="mg2-circle-btn" title="Randomize wallpaper" aria-label="Randomize wallpaper">
                                    ${MG_ICON_SHUFFLE}
                                </button>
                            </div>
                        </div>
                        <p class="mg2-sub">Drag the points or freeze a frame in motion.</p>

                        <div class="mg2-aspect-tabs" role="tablist" aria-label="Wallpaper aspect ratio">
                            ${Object.values(MG_ASPECTS).map((a) => `
                                <button type="button" class="mg2-aspect-btn ${aspect.id === a.id ? 'active' : ''}" role="tab" aria-selected="${aspect.id === a.id}" data-mg2-aspect="${a.id}">${a.label}</button>
                            `).join('')}
                        </div>

                        <div class="mg2-points-grid">
                            ${extState.meshPoints.map((p, idx) => `
                                <div class="mg2-color-row">
                                    <span class="mg2-row-idx">${idx + 1}</span>
                                    <div class="mg2-color-pill">
                                        <button type="button" class="mg2-swatch-btn" data-mg2-pick="${idx}" style="background:${p.color};" aria-label="Pick point ${idx + 1} color" title="Pick color"></button>
                                        <input type="text" class="mg2-hex-input" value="${p.color}" data-mg2-hex="${idx}" spellcheck="false" autocomplete="off" aria-label="Point ${idx + 1} HEX">
                                    </div>
                                </div>
                            `).join('')}
                        </div>

                        <div class="mg2-base-row">
                            <span class="mg2-base-label">Base</span>
                            <div class="mg2-color-pill mg2-base-pill">
                                <button type="button" id="mg2BasePick" class="mg2-swatch-btn" style="background:${extState.meshBase};" aria-label="Pick base color" title="Pick base color"></button>
                                <input id="mg2BaseHex" type="text" class="mg2-hex-input" value="${extState.meshBase}" spellcheck="false" autocomplete="off" aria-label="Base color HEX">
                            </div>
                        </div>

                        <label class="mg2-spread-row" for="mg2SpreadSl">
                            <span class="mg2-spread-label">Spread</span>
                            <input id="mg2SpreadSl" type="range" min="25" max="90" value="${extState.meshSpread}" class="mg2-slider">
                            <span id="mg2SpreadVal" class="mg2-spread-val">${extState.meshSpread}%</span>
                        </label>

                        <div class="mg2-cta-row">
                            <button id="mg2SavePngBtn" type="button" class="mg2-btn-white">
                                ${MG_ICON_DOWNLOAD}
                                <span>Save PNG</span>
                            </button>
                            <button id="mg2CopyCssBtn" type="button" class="mg2-btn-ghost">
                                ${MG_ICON_COPY}
                                <span>Copy CSS</span>
                            </button>
                        </div>

                        <div class="mg2-res-note">${aspect.w} × ${aspect.h} px</div>
                    </aside>
                </div>

                <!-- 6 Visual Preset Thumbnails -->
                <div class="mg2-presets-grid" aria-label="Wallpaper presets">
                    ${MG_PRESETS.map((p) => `
                        <button type="button" class="mg2-preset-card ${extState.meshActivePreset === p.id ? 'is-active' : ''}" data-mg2-preset="${p.id}">
                            <span class="mg2-preset-thumb" style="${buildMeshBgInline(p.base, p.pts, p.spread)}"></span>
                            <span class="mg2-preset-name">${p.name}</span>
                        </button>
                    `).join('')}
                </div>

                <!-- Expandable CSS Background Accordion -->
                <details class="mg2-css-accordion">
                    <summary class="mg2-css-summary">
                        <span>CSS background</span>
                        ${MG_ICON_CHEV_D}
                    </summary>
                    <div class="mg2-css-body">
                        <pre id="mg2CssCode" class="mg2-css-pre">${cssCode}</pre>
                        <button id="mg2CopyAccBtn" type="button" class="mg2-btn-ghost mg2-acc-copy">
                            ${MG_ICON_COPY}
                            <span>Copy CSS</span>
                        </button>
                    </div>
                </details>
            `;

            bindBack(mount, handlers);

            const canvasBox = document.getElementById('mg2CanvasBox');
            const nodesLayer = document.getElementById('mg2NodesLayer');
            const cssCodeEl = document.getElementById('mg2CssCode');

            const syncBgAndCss = () => {
                const rad = clamp(Math.round(extState.meshSpread), 20, 95);
                const layers = extState.meshPoints.map((p) => `radial-gradient(at ${p.x.toFixed(1)}% ${p.y.toFixed(1)}%, ${p.color} 0px, transparent ${rad}%)`);
                canvasBox.style.backgroundColor = extState.meshBase;
                canvasBox.style.backgroundImage = layers.join(',');
                if (cssCodeEl) cssCodeEl.textContent = buildMeshCssString(extState.meshBase, extState.meshPoints, extState.meshSpread);
            };

            const syncNodePositions = () => {
                Array.from(nodesLayer.children).forEach((node, idx) => {
                    const p = extState.meshPoints[idx];
                    if (!p) return;
                    node.style.left = `${p.x}%`;
                    node.style.top = `${p.y}%`;
                    node.style.background = p.color;
                    node.style.color = getInk(p.color);
                });
            };

            // Mount draggable numbered handles 1..4
            extState.meshPoints.forEach((p, idx) => {
                const node = document.createElement('button');
                node.type = 'button';
                node.className = 'mg2-handle';
                node.textContent = String(idx + 1);
                node.style.left = `${p.x}%`;
                node.style.top = `${p.y}%`;
                node.style.background = p.color;
                node.style.color = getInk(p.color);
                node.title = `Point ${idx + 1} (${p.color}) — drag to move`;

                node.addEventListener('pointerdown', (e) => {
                    e.stopPropagation();
                    if (extState.meshDriftPlaying) {
                        extState.meshDriftPlaying = false;
                        stopMeshDrift();
                        const dBtn = document.getElementById('mg2DriftBtn');
                        if (dBtn) {
                            dBtn.classList.remove('is-playing');
                            dBtn.innerHTML = `${MG_ICON_PLAY}<span>Play drift</span>`;
                        }
                    }
                    pushHistory();
                    node.classList.add('is-dragging');
                    node.setPointerCapture(e.pointerId);

                    const onMove = (ev) => {
                        const rect = canvasBox.getBoundingClientRect();
                        p.x = clamp(((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100, 2, 98);
                        p.y = clamp(((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100, 2, 98);
                        node.style.left = `${p.x}%`;
                        node.style.top = `${p.y}%`;
                        syncBgAndCss();
                    };
                    const onUp = () => {
                        node.classList.remove('is-dragging');
                        node.removeEventListener('pointermove', onMove);
                        node.removeEventListener('pointerup', onUp);
                        const undoBtn = document.getElementById('mg2UndoBtn');
                        if (undoBtn) undoBtn.disabled = false;
                    };
                    node.addEventListener('pointermove', onMove);
                    node.addEventListener('pointerup', onUp);
                });
                nodesLayer.appendChild(node);
            });

            // Smooth sinusoidal drift loop
            const startDriftLoop = () => {
                stopMeshDrift();
                driftBasePts = extState.meshPoints.map((p) => ({ x: p.x, y: p.y }));
                driftStartTs = performance.now();
                const tick = (now) => {
                    if (!extState.meshDriftPlaying || !canvasBox.isConnected) {
                        stopMeshDrift();
                        return;
                    }
                    const t = (now - driftStartTs) * 0.00075;
                    extState.meshPoints.forEach((p, i) => {
                        const o = driftBasePts[i];
                        const phase = i * 1.57;
                        p.x = clamp(o.x + Math.sin(t * (1 + i * 0.14) + phase) * 14, 5, 95);
                        p.y = clamp(o.y + Math.cos(t * (0.9 + i * 0.18) + phase * 1.3) * 13, 5, 95);
                    });
                    syncNodePositions();
                    syncBgAndCss();
                    activeMeshDriftRaf = requestAnimationFrame(tick);
                };
                activeMeshDriftRaf = requestAnimationFrame(tick);
            };
            if (extState.meshDriftPlaying) startDriftLoop();

            // Topbar Pin & Recent
            document.getElementById('mgPinTopBtn').addEventListener('click', () => {
                handlers.onTogglePin(makeBridge(extState.meshBase, state));
                renderFull();
            });
            const recentBtn = document.getElementById('mgRecentBtn');
            const recentPop = document.getElementById('mgRecentPop');
            recentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                recentOpen = !recentOpen;
                recentPop.classList.toggle('hidden', !recentOpen);
                recentBtn.setAttribute('aria-expanded', String(recentOpen));
            });
            const clearRecBtn = document.getElementById('mgClearRecentBtn');
            if (clearRecBtn) {
                clearRecBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    extState.meshRecent = [];
                    try { global.localStorage.removeItem(MG_RECENT_KEY); } catch (err) {}
                    renderFull();
                });
            }
            mount.querySelectorAll('[data-mg-recent]').forEach((b) => {
                b.addEventListener('click', () => {
                    const item = extState.meshRecent[Number(b.dataset.mgRecent)];
                    if (!item) return;
                    pushHistory();
                    extState.meshBase = item.base;
                    extState.meshSpread = item.spread || 58;
                    extState.meshPoints = item.pts.map((pt) => ({ x: pt.x, y: pt.y, color: pt.color }));
                    extState.meshActivePreset = '';
                    recentOpen = false;
                    renderFull();
                });
            });
            mount.addEventListener('click', (e) => {
                if (recentOpen && !recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                    recentOpen = false;
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                }
            });

            // Stage controls
            document.getElementById('mg2DriftBtn').addEventListener('click', () => {
                extState.meshDriftPlaying = !extState.meshDriftPlaying;
                const dBtn = document.getElementById('mg2DriftBtn');
                dBtn.classList.toggle('is-playing', extState.meshDriftPlaying);
                dBtn.innerHTML = extState.meshDriftPlaying
                    ? `${MG_ICON_PAUSE}<span>Freeze drift</span>`
                    : `${MG_ICON_PLAY}<span>Play drift</span>`;
                if (extState.meshDriftPlaying) startDriftLoop();
                else stopMeshDrift();
            });

            document.getElementById('mg2TogglePtsBtn').addEventListener('click', () => {
                extState.meshShowPoints = !extState.meshShowPoints;
                nodesLayer.classList.toggle('is-hidden', !extState.meshShowPoints);
                const tBtn = document.getElementById('mg2TogglePtsBtn');
                tBtn.innerHTML = extState.meshShowPoints
                    ? `${MG_ICON_EYE}<span>Hide points</span>`
                    : `${MG_ICON_EYE_OFF}<span>Show points</span>`;
            });

            // Aspect ratio tabs
            mount.querySelectorAll('[data-mg2-aspect]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.meshAspect = b.dataset.mg2Aspect;
                    renderFull();
                });
            });

            // Undo & Shuffle
            document.getElementById('mg2UndoBtn').addEventListener('click', () => {
                if (!extState.meshHistory || !extState.meshHistory.length) return;
                const prev = extState.meshHistory.pop();
                extState.meshBase = prev.base;
                extState.meshSpread = prev.spread;
                extState.meshPoints = prev.pts.map((p) => ({ x: p.x, y: p.y, color: p.color }));
                extState.meshActivePreset = '';
                renderFull();
            });

            document.getElementById('mg2ShuffleBtn').addEventListener('click', () => {
                pushHistory();
                const baseH = Math.floor(Math.random() * 360);
                extState.meshBase = hslToHex(baseH, 68 + Math.floor(Math.random() * 24), 56 + Math.floor(Math.random() * 20));
                extState.meshPoints = [
                    { x: 18 + Math.random() * 22, y: 18 + Math.random() * 22, color: hslToHex((baseH + 35) % 360, 88, 68) },
                    { x: 64 + Math.random() * 24, y: 18 + Math.random() * 24, color: hslToHex((baseH + 135) % 360, 86, 52) },
                    { x: 56 + Math.random() * 26, y: 62 + Math.random() * 24, color: hslToHex((baseH + 225) % 360, 88, 56) },
                    { x: 12 + Math.random() * 22, y: 62 + Math.random() * 24, color: hslToHex((baseH + 310) % 360, 86, 54) }
                ];
                extState.meshActivePreset = '';
                saveMeshRecent(extState.meshBase, extState.meshPoints, extState.meshSpread);
                renderFull();
            });

            // Custom Color Popover pickers for Points 1..4 and Base
            mount.querySelectorAll('[data-mg2-pick]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const idx = Number(btn.dataset.mg2Pick);
                    pushHistory();
                    openCustomPicker(
                        btn,
                        extState.meshPoints[idx].color,
                        (hx) => {
                            const up = hx.toUpperCase();
                            extState.meshPoints[idx].color = up;
                            extState.meshActivePreset = '';
                            btn.style.background = up;
                            const hexIn = mount.querySelector(`[data-mg2-hex="${idx}"]`);
                            if (hexIn) hexIn.value = up;
                            syncNodePositions();
                            syncBgAndCss();
                        },
                        () => saveMeshRecent(extState.meshBase, extState.meshPoints, extState.meshSpread)
                    );
                });
            });

            mount.querySelectorAll('[data-mg2-hex]').forEach((inp) => {
                inp.addEventListener('input', () => {
                    const rgb = CM.hexToRgb8(inp.value);
                    if (!rgb) return;
                    const idx = Number(inp.dataset.mg2Hex);
                    const up = CM.rgb8ToHex(rgb.r, rgb.g, rgb.b);
                    extState.meshPoints[idx].color = up;
                    extState.meshActivePreset = '';
                    const sw = mount.querySelector(`[data-mg2-pick="${idx}"]`);
                    if (sw) sw.style.background = up;
                    syncNodePositions();
                    syncBgAndCss();
                });
            });

            const basePickBtn = document.getElementById('mg2BasePick');
            basePickBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                pushHistory();
                openCustomPicker(
                    basePickBtn,
                    extState.meshBase,
                    (hx) => {
                        const up = hx.toUpperCase();
                        extState.meshBase = up;
                        extState.meshActivePreset = '';
                        basePickBtn.style.background = up;
                        const bHex = document.getElementById('mg2BaseHex');
                        if (bHex) bHex.value = up;
                        syncBgAndCss();
                    },
                    () => saveMeshRecent(extState.meshBase, extState.meshPoints, extState.meshSpread)
                );
            });

            document.getElementById('mg2BaseHex').addEventListener('input', (e) => {
                const rgb = CM.hexToRgb8(e.target.value);
                if (!rgb) return;
                extState.meshBase = CM.rgb8ToHex(rgb.r, rgb.g, rgb.b);
                extState.meshActivePreset = '';
                basePickBtn.style.background = extState.meshBase;
                syncBgAndCss();
            });

            // Spread slider
            document.getElementById('mg2SpreadSl').addEventListener('input', (e) => {
                extState.meshSpread = Number(e.target.value);
                document.getElementById('mg2SpreadVal').textContent = `${extState.meshSpread}%`;
                syncBgAndCss();
            });

            // Presets
            mount.querySelectorAll('[data-mg2-preset]').forEach((card) => {
                card.addEventListener('click', () => {
                    const p = MG_PRESETS.find((x) => x.id === card.dataset.mg2Preset);
                    if (!p) return;
                    pushHistory();
                    extState.meshBase = p.base;
                    extState.meshSpread = p.spread;
                    extState.meshPoints = p.pts.map((pt) => ({ x: pt.x, y: pt.y, color: pt.color }));
                    extState.meshActivePreset = p.id;
                    saveMeshRecent(extState.meshBase, extState.meshPoints, extState.meshSpread);
                    renderFull();
                });
            });

            // Export PNG (exact full resolution) & Copy CSS
            document.getElementById('mg2SavePngBtn').addEventListener('click', () => {
                const out = renderMeshExportCanvas(aspect.w, aspect.h);
                const a = document.createElement('a');
                a.download = `lumi-wallpaper-${aspect.id}-${aspect.w}x${aspect.h}.png`;
                a.href = out.toDataURL('image/png');
                a.click();
                saveMeshRecent(extState.meshBase, extState.meshPoints, extState.meshSpread);
                if (App.UI && App.UI.showToast) App.UI.showToast(`Saved ${aspect.w}×${aspect.h} PNG`);
            });

            const copyCssHandler = () => {
                handlers.onCopy(buildMeshCssString(extState.meshBase, extState.meshPoints, extState.meshSpread), 'CSS Mesh');
            };
            document.getElementById('mg2CopyCssBtn').addEventListener('click', copyCssHandler);
            document.getElementById('mg2CopyAccBtn').addEventListener('click', copyCssHandler);
        };

        renderFull();
    }

    // =========================================================================
    // 3. HUE TEST (FARNSWORTH-MUNSELL ARRANGEMENT CHALLENGE)
    // =========================================================================
    const HUE_ROW_SPECS = [
        { name: 'Row 1 · Red → Amber', start: '#D64550', end: '#D4A83A' },
        { name: 'Row 2 · Olive → Emerald', start: '#B5B83B', end: '#2E9D7A' },
        { name: 'Row 3 · Teal → Cobalt', start: '#2A959E', end: '#5A67C8' },
        { name: 'Row 4 · Indigo → Rose', start: '#6D58B8', end: '#CC4B76' }
    ];

    function buildHueTestRows(count) {
        return HUE_ROW_SPECS.map((spec) => {
            const a = hexToOklab(spec.start);
            const b = hexToOklab(spec.end);
            const ordered = [];
            for (let i = 0; i < count; i++) {
                const t = i / (count - 1);
                const L = a.L + (b.L - a.L) * t;
                const oa = a.a + (b.a - a.a) * t;
                const ob = a.b + (b.b - a.b) * t;
                const C = Math.hypot(oa, ob);
                let H = Math.atan2(ob, oa) * (180 / Math.PI);
                if (H < 0) H += 360;
                ordered.push({ correctIdx: i, hex: oklchToHex(L, C, H) });
            }
            const middle = ordered.slice(1, -1);
            for (let i = middle.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = middle[i];
                middle[i] = middle[j];
                middle[j] = tmp;
            }
            return {
                name: spec.name,
                tiles: [ordered[0], ...middle, ordered[ordered.length - 1]]
            };
        });
    }

    function renderHueTest(mount, state, handlers) {
        if (!extState.hueRows) {
            extState.hueRows = buildHueTestRows(extState.hueDiff);
            extState.hueScored = false;
            extState.hueSelected = null;
        }

        const scoreData = () => {
            let totalDisplacement = 0;
            let maxPossible = 0;
            const rowStats = extState.hueRows.map((row) => {
                let rowErr = 0;
                const n = row.tiles.length;
                for (let i = 1; i < n - 1; i++) {
                    rowErr += Math.abs(row.tiles[i].correctIdx - i);
                }
                const mid = n - 2;
                const rowMax = Math.floor((mid * mid) / 2);
                totalDisplacement += rowErr;
                maxPossible += rowMax;
                return { err: rowErr, perfect: rowErr === 0 };
            });
            const iq = Math.max(0, Math.round(100 - (totalDisplacement / Math.max(1, maxPossible)) * 100));
            return { iq, totalDisplacement, rowStats };
        };

        const renderBody = () => {
            const res = extState.hueScored ? scoreData() : null;
            const grade = res
                ? (res.iq === 100 ? 'Perfect Color Vision' : res.iq >= 90 ? 'Superior Hue Discrimination' : res.iq >= 75 ? 'Strong Color Accuracy' : 'Good Effort — Try Again!')
                : '';

            mount.innerHTML = `
                ${topbarHtml('Hue test', `
                    <button id="htResetBtn" type="button" class="xt-btn">New shuffle</button>
                    <button id="htScoreBtn" type="button" class="xt-btn xt-btn-primary">${extState.hueScored ? 'Play again' : 'Score test'}</button>
                `)}

                <div class="xt-hero-row">
                    <div>
                        <h1 class="xt-title">Hue test</h1>
                        <p class="xt-sub">Arrange the tiles in each row to create a smooth gradient between the two locked anchor tiles. Drag & drop or click two tiles to swap them.</p>
                    </div>
                    <div class="xt-pill-group">
                        ${[6, 8, 10].map((n) => `
                            <button type="button" class="xt-pill ${extState.hueDiff === n ? 'active' : ''}" data-ht-diff="${n}">
                                ${n === 6 ? 'Easy (6)' : n === 8 ? 'Standard (8)' : 'Pro (10)'}
                            </button>
                        `).join('')}
                    </div>
                </div>

                ${res ? `
                    <div class="ht-score-banner">
                        <div>
                            <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#8E8E98;">Color IQ Score</div>
                            <div class="ht-score-num">${res.iq} <span style="font-size:18px;font-weight:600;color:#8E8E98;">/ 100</span></div>
                            <div style="margin-top:6px;font-size:14px;color:#D4D4D8;">${grade} · Total displacement error: <strong>${res.totalDisplacement}</strong></div>
                        </div>
                        <button id="htShowSolutionBtn" type="button" class="xt-btn">Auto-sort optimal order</button>
                    </div>
                ` : ''}

                <div class="ht-rows">
                    ${extState.hueRows.map((row, rIdx) => `
                        <div class="ht-row-wrap">
                            <div class="ht-row-meta">
                                <span>${row.name}</span>
                                <span>${res ? (res.rowStats[rIdx].perfect ? '✓ Perfect order' : `Error score: ${res.rowStats[rIdx].err}`) : 'Endpoints locked'}</span>
                            </div>
                            <div class="ht-strip" style="grid-template-columns: repeat(${row.tiles.length}, minmax(0, 1fr));">
                                ${row.tiles.map((tile, tIdx) => {
                                    const isAnchor = tIdx === 0 || tIdx === row.tiles.length - 1;
                                    const isSel = extState.hueSelected && extState.hueSelected.r === rIdx && extState.hueSelected.t === tIdx;
                                    const errDelta = Math.abs(tile.correctIdx - tIdx);
                                    return `
                                        <div
                                            class="ht-tile ${isAnchor ? 'is-anchor' : ''} ${isSel ? 'is-selected' : ''}"
                                            style="background:${tile.hex};"
                                            draggable="${!isAnchor && !extState.hueScored}"
                                            data-ht-r="${rIdx}"
                                            data-ht-t="${tIdx}"
                                            title="${isAnchor ? 'Locked anchor tile' : 'Drag or click to swap'}"
                                        >
                                            ${isAnchor ? '<span class="ht-anchor-dot"></span>' : ''}
                                            ${extState.hueScored && !isAnchor ? `<span class="ht-tile-err">${errDelta === 0 ? '✓' : (tile.correctIdx > tIdx ? `+${errDelta}` : `-${errDelta}`)}</span>` : ''}
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;

            bindBack(mount, handlers);

            mount.querySelectorAll('[data-ht-diff]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    extState.hueDiff = Number(btn.dataset.htDiff);
                    extState.hueRows = buildHueTestRows(extState.hueDiff);
                    extState.hueScored = false;
                    extState.hueSelected = null;
                    renderBody();
                });
            });

            document.getElementById('htResetBtn').addEventListener('click', () => {
                extState.hueRows = buildHueTestRows(extState.hueDiff);
                extState.hueScored = false;
                extState.hueSelected = null;
                renderBody();
            });

            document.getElementById('htScoreBtn').addEventListener('click', () => {
                if (extState.hueScored) {
                    extState.hueRows = buildHueTestRows(extState.hueDiff);
                    extState.hueScored = false;
                    extState.hueSelected = null;
                } else {
                    extState.hueScored = true;
                    extState.hueSelected = null;
                }
                renderBody();
            });

            const solBtn = document.getElementById('htShowSolutionBtn');
            if (solBtn) {
                solBtn.addEventListener('click', () => {
                    extState.hueRows.forEach((row) => row.tiles.sort((a, b) => a.correctIdx - b.correctIdx));
                    renderBody();
                });
            }

            if (!extState.hueScored) {
                let dragSrc = null;
                mount.querySelectorAll('.ht-tile:not(.is-anchor)').forEach((el) => {
                    const r = Number(el.dataset.htR);
                    const t = Number(el.dataset.htT);

                    el.addEventListener('click', () => {
                        if (!extState.hueSelected) {
                            extState.hueSelected = { r, t };
                            renderBody();
                            return;
                        }
                        if (extState.hueSelected.r === r && extState.hueSelected.t !== t) {
                            const arr = extState.hueRows[r].tiles;
                            const tmp = arr[t];
                            arr[t] = arr[extState.hueSelected.t];
                            arr[extState.hueSelected.t] = tmp;
                            extState.hueSelected = null;
                            renderBody();
                        } else if (extState.hueSelected.r === r && extState.hueSelected.t === t) {
                            extState.hueSelected = null;
                            renderBody();
                        } else {
                            extState.hueSelected = { r, t };
                            renderBody();
                        }
                    });

                    el.addEventListener('dragstart', () => { dragSrc = { r, t }; });
                    el.addEventListener('dragover', (e) => {
                        if (dragSrc && dragSrc.r === r) {
                            e.preventDefault();
                            el.classList.add('is-drag-over');
                        }
                    });
                    el.addEventListener('dragleave', () => el.classList.remove('is-drag-over'));
                    el.addEventListener('drop', (e) => {
                        e.preventDefault();
                        el.classList.remove('is-drag-over');
                        if (dragSrc && dragSrc.r === r && dragSrc.t !== t) {
                            const arr = extState.hueRows[r].tiles;
                            const tmp = arr[t];
                            arr[t] = arr[dragSrc.t];
                            arr[dragSrc.t] = tmp;
                            extState.hueSelected = null;
                            renderBody();
                        }
                    });
                });
            }
        };

        renderBody();
    }

    // =========================================================================
    // 4. SEASONAL COLOR ANALYSIS (12 SEASONS)
    // =========================================================================
    const SEASONS_12 = [
        {
            id: 'light-spring', name: 'Light Spring', traits: 'Warm · Light · Delicate', metals: 'Light Gold, Champagne, Rose Gold',
            avoid: 'Heavy jet black, harsh burgundy, icy charcoal',
            desc: 'Fresh, airy, sunlit hues with warm undertones and gentle brightness.',
            swatches: [['Buttercream', '#FFF3B0'], ['Peach Fizz', '#FFB5A7'], ['Coral Dew', '#FF8C73'], ['Apricot', '#F9A66C'], ['Mint Leaf', '#8CE99A'], ['Aqua Sky', '#72EFDD'], ['Periwinkle', '#8FA8FF'], ['Warm Camel', '#D4A373'], ['Ivory Silk', '#FAF3E0'], ['Pistachio', '#B5E48C'], ['Flamingo', '#FF758F'], ['Soft Gold', '#E9C46A']]
        },
        {
            id: 'warm-spring', name: 'Warm Spring', traits: 'Warm · Medium · Golden', metals: 'Yellow Gold, Warm Brass, Copper',
            avoid: 'Icy pastels, cool magenta, stark black & white',
            desc: 'Rich golden warmth bursting with sunlit oranges, warm greens, and vibrant turquoise.',
            swatches: [['Marigold', '#F4A261'], ['Tangerine', '#F77F00'], ['Tomato Red', '#E63946'], ['Goldenrod', '#E9C46A'], ['Apple Green', '#70E000'], ['Turquoise', '#00B4D8'], ['Warm Ivory', '#F8EDEB'], ['Caramel', '#C68642'], ['Honey', '#DDA15E'], ['Moss Bright', '#52B788'], ['Coral Reef', '#FF6B6B'], ['Warm Navy', '#264653']]
        },
        {
            id: 'bright-spring', name: 'Bright Spring', traits: 'Warm-Neutral · Clear · High Chroma', metals: 'Polished Gold, Bright Silver',
            avoid: 'Dusty muted tones, muddy olive, washed-out beige',
            desc: 'Crisp, high-energy colors with jewel-like clarity and a warm undertone.',
            swatches: [['Electric Coral', '#FF4D6D'], ['Sunburst', '#FFD166'], ['Emerald Pop', '#06D6A0'], ['Cobalt Bright', '#118AB2'], ['Hot Orchid', '#E040FB'], ['Tangerine', '#FF7A00'], ['Crisp Ivory', '#FFFDF7'], ['Jet Accent', '#141418'], ['Cyan Spark', '#00E5FF'], ['Lime Zest', '#80ED99'], ['Ruby Red', '#EF233C'], ['Royal Iris', '#5E60CE']]
        },
        {
            id: 'light-summer', name: 'Light Summer', traits: 'Cool · Light · Soft', metals: 'Brushed Silver, White Gold, Platinum',
            avoid: 'Warm mustard, burnt orange, stark black',
            desc: 'Cool, watery pastels and soft misty blues reminiscent of coastal summer mornings.',
            swatches: [['Powder Blue', '#A2D2FF'], ['Rosewater', '#FFAFCC'], ['Lavender Mist', '#CDB4DB'], ['Seafoam', '#95D5B2'], ['Soft Periwinkle', '#8E9AAF'], ['Dove Gray', '#CBD5E1'], ['Cool Sand', '#E2DDD5'], ['Raspberry Sorbet', '#D85A7F'], ['Ice Lemon', '#FBF8CC'], ['Dusty Sky', '#7EA8BE'], ['Petal Pink', '#F4ACB7'], ['Slate Blue', '#6B8CAE']]
        },
        {
            id: 'cool-summer', name: 'Cool Summer', traits: 'Cool · Medium · Muted', metals: 'Sterling Silver, Pewter, White Gold',
            avoid: 'Golden yellow, rust orange, warm bronze',
            desc: 'Refined cool tones anchored by berry reds, denim blues, and rose-tinted neutrals.',
            swatches: [['Denim Blue', '#4A6FA5'], ['Berry Wine', '#8F2D56'], ['Dusty Rose', '#C06C84'], ['Cool Teal', '#2A7F8E'], ['Plum Haze', '#6D597A'], ['Silver Sage', '#84A59D'], ['Soft Navy', '#2B3A67'], ['Cool Taupe', '#9A8C98'], ['Orchid', '#B565A7'], ['Glacier', '#B8D8E8'], ['Charcoal Soft', '#495057'], ['Cranberry', '#A4133C']]
        },
        {
            id: 'soft-summer', name: 'Soft Summer', traits: 'Cool-Neutral · Medium · Dusty', metals: 'Matte Silver, Brushed Pewter, Rose Gold',
            avoid: 'Neon brights, pure black, fiery orange',
            desc: 'Gentle, blended, low-contrast hues softened by a subtle whisper of gray.',
            swatches: [['Sage Mist', '#8DA399'], ['Mauve Dust', '#B5838D'], ['Storm Blue', '#6C809A'], ['Heather', '#9B89B3'], ['Eucalyptus', '#6B9080'], ['Greige', '#B7B7A4'], ['Soft Cocoa', '#6D5D5A'], ['Blush Stone', '#D4A5A5'], ['Muted Teal', '#4E7988'], ['Slate', '#5C677D'], ['Oatmeal', '#DDD5C7'], ['Mulberry', '#7A4960']]
        },
        {
            id: 'soft-autumn', name: 'Soft Autumn', traits: 'Warm-Neutral · Medium · Earthy Soft', metals: 'Antique Gold, Soft Bronze, Matte Brass',
            avoid: 'Electric neons, icy blue, stark jet black',
            desc: 'Velvety, sun-faded autumn tones with warm earthy softness and effortless harmony.',
            swatches: [['Terracotta', '#C97B63'], ['Warm Sage', '#8FA07A'], ['Ochre Soft', '#D4A359'], ['Moss', '#6B7D57'], ['Muted Teal', '#4E7A7B'], ['Camel', '#C29B6C'], ['Warm Taupe', '#8F7E73'], ['Dusty Salmon', '#D9917E'], ['Olive Gray', '#747861'], ['Espresso Soft', '#5A463C'], ['Cream Linen', '#EFE6D5'], ['Cinnamon', '#A6634B']]
        },
        {
            id: 'warm-autumn', name: 'Warm Autumn', traits: 'Warm · Medium-Deep · Rich Golden', metals: 'Rich Gold, Copper, Aged Bronze',
            avoid: 'Icy pink, cool fuchsia, stark blue-white',
            desc: 'Lush harvest tones steeped in golden warmth: pumpkin, olive, rust, and deep teal.',
            swatches: [['Burnt Sienna', '#BC4749'], ['Pumpkin Spice', '#D96B27'], ['Mustard Gold', '#CA8A04'], ['Forest Moss', '#386641'], ['Peacock Teal', '#0F766E'], ['Cognac', '#9A4E24'], ['Chocolate', '#4E2A1E'], ['Warm Cream', '#F5E9D3'], ['Olive Oil', '#606C38'], ['Copper Red', '#B5482B'], ['Amber Glow', '#E09F3E'], ['Deep Khaki', '#7F6A4A']]
        },
        {
            id: 'deep-autumn', name: 'Deep Autumn', traits: 'Warm-Neutral · Deep · Rich', metals: 'Burnished Gold, Bronze, Pewter',
            avoid: 'Pale icy pastels, chalky lilac, neon pink',
            desc: 'Dramatic, grounding warmth combining dark espresso, forest pine, and spiced crimson.',
            swatches: [['Mahogany', '#6B1D1D'], ['Deep Pine', '#1B4332'], ['Spiced Rust', '#9E2A2B'], ['Dark Teal', '#0D4F5C'], ['Aubergine', '#4A1942'], ['Burnished Gold', '#B8860B'], ['Espresso', '#2E1F1B'], ['Warm Ivory', '#EAE0CC'], ['Olive Dark', '#3D4D28'], ['Crimson Earth', '#8B1E3F'], ['Amber Deep', '#C87D23'], ['Charcoal Brown', '#3B3430']]
        },
        {
            id: 'deep-winter', name: 'Deep Winter', traits: 'Cool-Neutral · Deep · High Contrast', metals: 'Polished Silver, Platinum, White Gold',
            avoid: 'Warm camel, dusty peach, muted beige',
            desc: 'Bold, dramatic elegance anchored in jet black, midnight navy, emerald, and ruby.',
            swatches: [['Ruby Velvet', '#9B111E'], ['Midnight Navy', '#111D4A'], ['Deep Emerald', '#065F46'], ['Royal Plum', '#4C1D95'], ['Magenta Deep', '#9D174D'], ['Icy Silver', '#E2E8F0'], ['Pure Black', '#09090B'], ['Crisp White', '#FFFFFF'], ['Sapphire', '#1D4ED8'], ['Pine Frost', '#0F5132'], ['Burgundy', '#6D071A'], ['Slate Dark', '#334155']]
        },
        {
            id: 'cool-winter', name: 'Cool Winter', traits: 'Cool · Medium-Deep · Crisp', metals: 'Sterling Silver, Platinum, Chrome',
            avoid: 'Orange, warm gold, earthy olive brown',
            desc: 'Unmistakably cool jewel tones and crisp icy accents with razor-sharp contrast.',
            swatches: [['Cobalt Blue', '#1E40AF'], ['Fuchsia', '#C026D3'], ['Crimson Cool', '#BE123C'], ['Ice Blue', '#BAE6FD'], ['Emerald Cool', '#047857'], ['Amethyst', '#7E22CE'], ['True White', '#FFFFFF'], ['Graphite', '#1F2937'], ['Icy Pink', '#FBCFE8'], ['Cyan Frost', '#0891B2'], ['Berry', '#881337'], ['Silver Frost', '#94A3B8']]
        },
        {
            id: 'bright-winter', name: 'Bright Winter', traits: 'Cool-Neutral · Clear · Ultra-Vivid', metals: 'High-Shine Silver, Platinum, White Gold',
            avoid: 'Earthy browns, dusty taupe, muted sage',
            desc: 'Electric, high-contrast vibrancy pairing pure black and white with neon-clear jewels.',
            swatches: [['Electric Blue', '#2563EB'], ['Hot Magenta', '#EC4899'], ['Laser Cyan', '#06B6D4'], ['Acid Lemon', '#FACC15'], ['Scarlet', '#EF4444'], ['Violet Spark', '#8B5CF6'], ['Pure White', '#FFFFFF'], ['Pitch Black', '#09090B'], ['Emerald Vivid', '#10B981'], ['Ice Mint', '#A7F3D0'], ['Royal Fuchsia', '#D946EF'], ['Cobalt Pop', '#3B82F6']]
        }
    ];

    function mapQuizToSeason(undertone, value, chroma) {
        if (undertone === 'warm') {
            if (value === 'light') return 'light-spring';
            if (value === 'deep') return 'deep-autumn';
            if (chroma === 'vivid') return 'bright-spring';
            if (chroma === 'soft') return 'soft-autumn';
            return 'warm-spring';
        }
        if (undertone === 'cool') {
            if (value === 'light') return 'light-summer';
            if (value === 'deep') return 'deep-winter';
            if (chroma === 'vivid') return 'bright-winter';
            if (chroma === 'soft') return 'soft-summer';
            return 'cool-summer';
        }
        // neutral
        if (value === 'light') return chroma === 'soft' ? 'light-summer' : 'light-spring';
        if (value === 'deep') return chroma === 'vivid' ? 'deep-winter' : 'deep-autumn';
        if (chroma === 'vivid') return 'bright-winter';
        if (chroma === 'soft') return 'soft-autumn';
        return 'cool-winter';
    }

    function renderSeasonalAnalysis(mount, state, handlers) {
        const renderView = () => {
            const season = SEASONS_12.find((s) => s.id === extState.saSelectedSeason) || SEASONS_12[6];
            mount.innerHTML = `
                ${topbarHtml('Seasonal analysis', `
                    <button id="saOpenPalBtn" type="button" class="xt-btn xt-btn-primary">Open palette in Palette Gen →</button>
                `)}

                <div class="xt-hero-row">
                    <div>
                        <h1 class="xt-title">Seasonal analysis</h1>
                        <p class="xt-sub">Take the quick 3-axis personal color check or explore all 12 seasonal color palettes directly.</p>
                    </div>
                </div>

                <div class="sa-quiz-grid">
                    <div class="sa-quiz-card">
                        <span class="sa-quiz-label">1. Skin Undertone</span>
                        <div class="sa-opt-row">
                            ${['warm', 'neutral', 'cool'].map((v) => `<button type="button" class="sa-opt-btn ${extState.saUndertone === v ? 'active' : ''}" data-sa-q="undertone" data-sa-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
                        </div>
                    </div>
                    <div class="sa-quiz-card">
                        <span class="sa-quiz-label">2. Hair &amp; Eye Depth</span>
                        <div class="sa-opt-row">
                            ${['light', 'medium', 'deep'].map((v) => `<button type="button" class="sa-opt-btn ${extState.saValue === v ? 'active' : ''}" data-sa-q="value" data-sa-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
                        </div>
                    </div>
                    <div class="sa-quiz-card">
                        <span class="sa-quiz-label">3. Contrast &amp; Chroma</span>
                        <div class="sa-opt-row">
                            ${['soft', 'clear', 'vivid'].map((v) => `<button type="button" class="sa-opt-btn ${extState.saChroma === v ? 'active' : ''}" data-sa-q="chroma" data-sa-v="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
                        </div>
                    </div>
                </div>

                <div class="xt-card" style="display:flex;flex-direction:column;gap:18px;">
                    <div class="xt-hero-row">
                        <div>
                            <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#8E8E98;">${season.traits}</div>
                            <h2 style="font-size:28px;font-weight:800;letter-spacing:-0.03em;margin-top:4px;">${season.name}</h2>
                            <p style="margin-top:6px;color:#A1A1AA;font-size:14px;">${season.desc}</p>
                        </div>
                        <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:#A1A1AA;max-width:340px;">
                            <div><strong style="color:#FFFFFF;">Best metals:</strong> ${season.metals}</div>
                            <div><strong style="color:#FFFFFF;">Best to avoid:</strong> ${season.avoid}</div>
                        </div>
                    </div>

                    <div class="sa-palette-grid">
                        ${season.swatches.map(([name, hex]) => `
                            <div class="sa-swatch" data-sa-copy="${hex}" title="Click to copy ${hex}">
                                <div class="sa-swatch-top" style="background:${hex};"></div>
                                <div class="sa-swatch-foot">
                                    <strong>${name}</strong>
                                    <span>${hex}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div>
                    <div class="xt-card-title"><span>Explore all 12 seasons</span></div>
                    <div class="sa-seasons-strip">
                        ${SEASONS_12.map((s) => `
                            <button type="button" class="sa-season-btn ${s.id === season.id ? 'active' : ''}" data-sa-pick="${s.id}">
                                <span class="sa-season-name">${s.name}</span>
                                <div class="sa-mini-dots">
                                    ${s.swatches.slice(0, 6).map(([, hx]) => `<span style="background:${hx};"></span>`).join('')}
                                </div>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;

            bindBack(mount, handlers);

            mount.querySelectorAll('[data-sa-q]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const q = btn.dataset.saQ;
                    if (q === 'undertone') extState.saUndertone = btn.dataset.saV;
                    if (q === 'value') extState.saValue = btn.dataset.saV;
                    if (q === 'chroma') extState.saChroma = btn.dataset.saV;
                    extState.saSelectedSeason = mapQuizToSeason(extState.saUndertone, extState.saValue, extState.saChroma);
                    renderView();
                });
            });

            mount.querySelectorAll('[data-sa-pick]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    extState.saSelectedSeason = btn.dataset.saPick;
                    renderView();
                });
            });

            mount.querySelectorAll('[data-sa-copy]').forEach((el) => {
                el.addEventListener('click', () => handlers.onCopy(el.dataset.saCopy, 'HEX'));
            });

            document.getElementById('saOpenPalBtn').addEventListener('click', () => {
                const cols = season.swatches.slice(0, 8).map(([, hx]) => hx.replace(/^#/, '')).join(',');
                handlers.onOpenTool('palette-gen', { colors: cols });
            });
        };

        renderView();
    }

    // =========================================================================
    // 5. CHART SCALES STUDIO (OKLCH + LIVE CVD AUDIT)
    // =========================================================================
    function simulateCvdHex(hex, type) {
        const rgb = CM.hexToRgb8(normalizeHex(hex));
        const r = rgb.r / 255;
        const g = rgb.g / 255;
        const b = rgb.b / 255;
        const matrices = {
            protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
            deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
            tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525]
        };
        const m = matrices[type];
        if (!m) return hex;
        return CM.rgb8ToHex(
            clamp(Math.round((m[0] * r + m[1] * g + m[2] * b) * 255), 0, 255),
            clamp(Math.round((m[3] * r + m[4] * g + m[5] * b) * 255), 0, 255),
            clamp(Math.round((m[6] * r + m[7] * g + m[8] * b) * 255), 0, 255)
        );
    }

    function generateChartScale() {
        const n = clamp(extState.csSteps, 3, 11);
        const out = [];

        if (extState.csType === 'categorical') {
            const baseOk = hexToOklch(extState.csEnd);
            const goldenAngle = 137.508;
            for (let i = 0; i < n; i++) {
                const H = (baseOk.H + i * goldenAngle) % 360;
                const L = 0.58 + (i % 3 === 0 ? 0.08 : i % 3 === 1 ? -0.06 : 0.02);
                const C = 0.145 + (i % 2 === 0 ? 0.02 : -0.015);
                out.push(oklchToHex(L, C, H));
            }
            return out;
        }

        const interpOklab = (hexA, hexB, t) => {
            const a = hexToOklab(hexA);
            const b = hexToOklab(hexB);
            const L = a.L + (b.L - a.L) * t;
            const oa = a.a + (b.a - a.a) * t;
            const ob = a.b + (b.b - a.b) * t;
            const C = Math.hypot(oa, ob);
            let H = Math.atan2(ob, oa) * (180 / Math.PI);
            if (H < 0) H += 360;
            return oklchToHex(L, C, H);
        };

        if (extState.csType === 'diverging') {
            for (let i = 0; i < n; i++) {
                const t = i / (n - 1);
                out.push(t <= 0.5 ? interpOklab(extState.csStart, extState.csMid, t * 2) : interpOklab(extState.csMid, extState.csEnd, (t - 0.5) * 2));
            }
            return out;
        }

        // sequential
        for (let i = 0; i < n; i++) {
            out.push(interpOklab(extState.csStart, extState.csEnd, i / (n - 1)));
        }
        return out;
    }

    function minPairwiseDelta(list) {
        let minD = 999;
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                const d = oklabDist(list[i], list[j]);
                if (d < minD) minD = d;
            }
        }
        return minD === 999 ? 0 : minD;
    }

    function renderChartScales(mount, state, handlers) {
        const PRESETS = [
            { label: 'Ocean Viridis', type: 'sequential', start: '#1E1B4B', mid: '#F8FAFC', end: '#10B981' },
            { label: 'Sunset Heat', type: 'sequential', start: '#2E1065', mid: '#F8FAFC', end: '#F59E0B' },
            { label: 'Teal ↔ Coral', type: 'diverging', start: '#0D9488', mid: '#F8FAFC', end: '#E11D48' },
            { label: 'Blue ↔ Amber', type: 'diverging', start: '#1D4ED8', mid: '#F8FAFC', end: '#D97706' },
            { label: 'Safe Categorical', type: 'categorical', start: '#1E1B4B', mid: '#F8FAFC', end: '#2563EB' }
        ];

        const renderAll = () => {
            const colors = generateChartScale();
            const bars = [42, 68, 54, 88, 76, 95, 62, 81, 48, 72, 90].slice(0, colors.length);
            const cvdViews = [
                { id: 'normal', label: 'Normal vision', list: colors },
                { id: 'protanopia', label: 'Protanopia (Red-blind)', list: colors.map((c) => simulateCvdHex(c, 'protanopia')) },
                { id: 'deuteranopia', label: 'Deuteranopia (Green-blind)', list: colors.map((c) => simulateCvdHex(c, 'deuteranopia')) },
                { id: 'tritanopia', label: 'Tritanopia (Blue-blind)', list: colors.map((c) => simulateCvdHex(c, 'tritanopia')) }
            ];

            const exportStr = extState.csExportTab === 'js'
                ? `export const chartScale = [\n${colors.map((c) => `  '${c}'`).join(',\n')}\n];`
                : extState.csExportTab === 'json'
                    ? JSON.stringify({ type: extState.csType, colors }, null, 2)
                    : `:root {\n${colors.map((c, i) => `  --chart-${i + 1}: ${c};`).join('\n')}\n}`;

            mount.innerHTML = `
                ${topbarHtml('Chart scales', `
                    <button id="csCopyExport" type="button" class="xt-btn xt-btn-primary">Copy ${extState.csExportTab.toUpperCase()}</button>
                `)}

                <div class="xt-hero-row">
                    <div>
                        <h1 class="xt-title">Chart scales</h1>
                        <p class="xt-sub">Build perceptually ordered OKLCH sequential, diverging, and categorical data visualization palettes with live CVD audits.</p>
                    </div>
                    <div class="xt-pill-group">
                        ${['sequential', 'diverging', 'categorical'].map((tp) => `
                            <button type="button" class="xt-pill ${extState.csType === tp ? 'active' : ''}" data-cs-type="${tp}">${tp[0].toUpperCase() + tp.slice(1)}</button>
                        `).join('')}
                    </div>
                </div>

                <div class="mg-presets">
                    ${PRESETS.map((p, i) => `<button type="button" class="mg-preset-chip" data-cs-preset="${i}">${p.label}</button>`).join('')}
                </div>

                <div class="xt-card" style="display:flex;flex-direction:column;gap:16px;">
                    <div class="xt-toolbar" style="justify-content:space-between;">
                        <div class="xt-toolbar">
                            ${extState.csType !== 'categorical' ? `
                                <div class="xt-color-input-pill" style="height:36px;">
                                    <button type="button" id="csStartPick" class="xt-color-swatch-btn" style="width:24px;height:24px;background:${extState.csStart};" aria-label="Pick start color" title="Pick start color"></button>
                                    <span style="font-size:12px;color:#A1A1AA;">Start</span>
                                </div>
                            ` : ''}
                            ${extState.csType === 'diverging' ? `
                                <div class="xt-color-input-pill" style="height:36px;">
                                    <button type="button" id="csMidPick" class="xt-color-swatch-btn" style="width:24px;height:24px;background:${extState.csMid};" aria-label="Pick midpoint color" title="Pick midpoint color"></button>
                                    <span style="font-size:12px;color:#A1A1AA;">Midpoint</span>
                                </div>
                            ` : ''}
                            <div class="xt-color-input-pill" style="height:36px;">
                                <button type="button" id="csEndPick" class="xt-color-swatch-btn" style="width:24px;height:24px;background:${extState.csEnd};" aria-label="Pick end color" title="Pick end color"></button>
                                <span style="font-size:12px;color:#A1A1AA;">${extState.csType === 'categorical' ? 'Seed hue' : 'End'}</span>
                            </div>
                        </div>

                        <label class="xt-slider-row" style="width:240px;">
                            <span>Steps</span>
                            <input id="csStepsSl" type="range" min="3" max="11" value="${extState.csSteps}">
                            <span class="xt-slider-val">${extState.csSteps}</span>
                        </label>
                    </div>

                    <div class="cs-strip-row" style="grid-template-columns:repeat(${colors.length}, minmax(0, 1fr));">
                        ${colors.map((hx, idx) => `
                            <div class="cs-step-tile" style="background:${hx};color:${getInk(hx)};" data-cs-copy="${hx}" title="Click to copy ${hx}">
                                <span style="opacity:0.7;font-size:10px;">#${idx + 1}</span>
                                <span>${hx}</span>
                            </div>
                        `).join('')}
                    </div>

                    <div class="cs-chart-preview" aria-label="Live bar chart preview">
                        ${colors.map((hx, idx) => `<div class="cs-bar" style="height:${bars[idx]}%;background:${hx};" title="Series ${idx + 1}: ${hx}"></div>`).join('')}
                    </div>
                </div>

                <div class="xt-grid-2">
                    <div class="xt-card">
                        <div class="xt-card-title"><span>Live CVD distinction audit</span></div>
                        <div class="cs-cvd-grid">
                            ${cvdViews.map((v) => {
                                const minD = minPairwiseDelta(v.list);
                                const ok = minD >= 6;
                                return `
                                    <div class="cs-cvd-box">
                                        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;">
                                            <strong>${v.label}</strong>
                                            <span style="font-family:var(--font-mono);font-size:11px;color:${ok ? '#34D399' : '#FBBF24'};">min Δ ${minD.toFixed(1)} ${ok ? '✓' : '⚠'}</span>
                                        </div>
                                        <div class="cs-cvd-bars">
                                            ${v.list.map((hx) => `<span style="background:${hx};"></span>`).join('')}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div class="xt-card" style="display:flex;flex-direction:column;gap:12px;">
                        <div class="xt-card-title">
                            <span>Export scale</span>
                            <div class="xt-pill-group">
                                ${['css', 'js', 'json'].map((t) => `<button type="button" class="xt-pill ${extState.csExportTab === t ? 'active' : ''}" data-cs-tab="${t}">${t.toUpperCase()}</button>`).join('')}
                            </div>
                        </div>
                        <pre class="xt-code-box">${exportStr}</pre>
                    </div>
                </div>
            `;

            bindBack(mount, handlers);

            mount.querySelectorAll('[data-cs-type]').forEach((b) => {
                b.addEventListener('click', () => { extState.csType = b.dataset.csType; renderAll(); });
            });
            mount.querySelectorAll('[data-cs-preset]').forEach((b) => {
                b.addEventListener('click', () => {
                    const p = PRESETS[Number(b.dataset.csPreset)];
                    extState.csType = p.type;
                    extState.csStart = p.start;
                    extState.csMid = p.mid;
                    extState.csEnd = p.end;
                    renderAll();
                });
            });
            const sPick = document.getElementById('csStartPick');
            if (sPick) sPick.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(sPick, extState.csStart, (hx) => { extState.csStart = hx.toUpperCase(); renderAll(); });
            });
            const mPick = document.getElementById('csMidPick');
            if (mPick) mPick.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(mPick, extState.csMid, (hx) => { extState.csMid = hx.toUpperCase(); renderAll(); });
            });
            const ePick = document.getElementById('csEndPick');
            ePick.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(ePick, extState.csEnd, (hx) => { extState.csEnd = hx.toUpperCase(); renderAll(); });
            });
            document.getElementById('csStepsSl').addEventListener('input', (e) => { extState.csSteps = Number(e.target.value); renderAll(); });
            mount.querySelectorAll('[data-cs-copy]').forEach((el) => {
                el.addEventListener('click', () => handlers.onCopy(el.dataset.csCopy, 'HEX'));
            });
            mount.querySelectorAll('[data-cs-tab]').forEach((b) => {
                b.addEventListener('click', () => { extState.csExportTab = b.dataset.csTab; renderAll(); });
            });
            document.getElementById('csCopyExport').addEventListener('click', () => handlers.onCopy(exportStr, extState.csExportTab.toUpperCase()));
        };

        renderAll();
    }

    // =========================================================================
    // 6. CSS FILTERS SOLVER (SPSA OPTIMIZATION FROM BLACK #000000 TO TARGET HEX)
    // =========================================================================
    class FilterColor {
        constructor(r, g, b) { this.set(r, g, b); }
        set(r, g, b) { this.r = this.clamp(r); this.g = this.clamp(g); this.b = this.clamp(b); }
        clamp(v) { return v > 255 ? 255 : v < 0 ? 0 : v; }
        multiply(m) {
            const nr = this.clamp(this.r * m[0] + this.g * m[1] + this.b * m[2]);
            const ng = this.clamp(this.r * m[3] + this.g * m[4] + this.b * m[5]);
            const nb = this.clamp(this.r * m[6] + this.g * m[7] + this.b * m[8]);
            this.r = nr; this.g = ng; this.b = nb;
        }
        hueRotate(angle) {
            const rad = (angle / 180) * Math.PI;
            const sin = Math.sin(rad);
            const cos = Math.cos(rad);
            this.multiply([
                0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
                0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.140, 0.072 - cos * 0.072 - sin * 0.283,
                0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072
            ]);
        }
        sepia(v) {
            this.multiply([
                0.393 + 0.607 * (1 - v), 0.769 - 0.769 * (1 - v), 0.189 - 0.189 * (1 - v),
                0.349 - 0.349 * (1 - v), 0.686 + 0.314 * (1 - v), 0.168 - 0.168 * (1 - v),
                0.272 - 0.272 * (1 - v), 0.534 - 0.534 * (1 - v), 0.131 + 0.869 * (1 - v)
            ]);
        }
        saturate(v) {
            this.multiply([
                0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v,
                0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v,
                0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v
            ]);
        }
        linear(slope, intercept) {
            this.r = this.clamp(this.r * slope + intercept * 255);
            this.g = this.clamp(this.g * slope + intercept * 255);
            this.b = this.clamp(this.b * slope + intercept * 255);
        }
        brightness(v) { this.linear(v, 0); }
        contrast(v) { this.linear(v, -(0.5 * v) + 0.5); }
        invert(v) {
            this.r = this.clamp((v + (this.r / 255) * (1 - 2 * v)) * 255);
            this.g = this.clamp((v + (this.g / 255) * (1 - 2 * v)) * 255);
            this.b = this.clamp((v + (this.b / 255) * (1 - 2 * v)) * 255);
        }
        hsl() {
            const r = this.r / 255, g = this.g / 255, b = this.b / 255;
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            let h = 0, s = 0, l = (max + min) / 2;
            if (max !== min) {
                const d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
                else if (max === g) h = (b - r) / d + 2;
                else h = (r - g) / d + 4;
                h /= 6;
            }
            return { h: h * 100, s: s * 100, l: l * 100 };
        }
    }

    function solveCssFilterForHex(hex) {
        const rgb = CM.hexToRgb8(normalizeHex(hex));
        const target = new FilterColor(rgb.r, rgb.g, rgb.b);
        const targetHsl = target.hsl();
        const reused = new FilterColor(0, 0, 0);

        const loss = (filters) => {
            reused.set(0, 0, 0);
            reused.invert(filters[0] / 100);
            reused.sepia(filters[1] / 100);
            reused.saturate(filters[2] / 100);
            reused.hueRotate(filters[3] * 3.6);
            reused.brightness(filters[4] / 100);
            reused.contrast(filters[5] / 100);
            const h = reused.hsl();
            return (
                Math.abs(reused.r - target.r) +
                Math.abs(reused.g - target.g) +
                Math.abs(reused.b - target.b) +
                Math.abs(h.h - targetHsl.h) +
                Math.abs(h.s - targetHsl.s) +
                Math.abs(h.l - targetHsl.l)
            );
        };

        const fix = (val, idx) => {
            let max = 100;
            if (idx === 2) max = 7500;
            else if (idx === 4 || idx === 5) max = 200;
            if (idx === 3) {
                if (val > max) val %= max;
                else if (val < 0) val = max + (val % max);
            } else {
                if (val < 0) val = 0;
                else if (val > max) val = max;
            }
            return val;
        };

        const spsa = (A, a, c, values, iters) => {
            const alpha = 1, gamma = 1 / 6;
            let best = values.slice();
            let bestLoss = Infinity;
            const deltas = new Array(6), high = new Array(6), low = new Array(6);
            for (let k = 0; k < iters; k++) {
                const ck = c / Math.pow(k + 1, gamma);
                for (let i = 0; i < 6; i++) {
                    deltas[i] = Math.random() > 0.5 ? 1 : -1;
                    high[i] = values[i] + ck * deltas[i];
                    low[i] = values[i] - ck * deltas[i];
                }
                const lossDiff = loss(high) - loss(low);
                for (let i = 0; i < 6; i++) {
                    const g = (lossDiff / (2 * ck)) * deltas[i];
                    const ak = a[i] / Math.pow(A + k + 1, alpha);
                    values[i] = fix(values[i] - ak * g, i);
                }
                const curLoss = loss(values);
                if (curLoss < bestLoss) {
                    best = values.slice();
                    bestLoss = curLoss;
                }
            }
            return { values: best, loss: bestLoss };
        };

        let best = { values: [50, 20, 3750, 50, 100, 100], loss: Infinity };
        const wideStarts = [
            [50, 20, 3750, 50, 100, 100],
            [100, 40, 4500, 10, 115, 100],
            [90, 90, 2500, 60, 100, 100]
        ];
        for (let attempt = 0; attempt < 24 && best.loss > 0.5; attempt++) {
            const initWide = wideStarts[attempt % wideStarts.length].slice();
            let wide = { values: initWide, loss: Infinity };
            for (let w = 0; w < 3 && wide.loss > 15; w++) {
                wide = spsa(5, [60, 180, 18000, 600, 1.2, 1.2], 15, initWide.slice(), 500);
            }
            const m = wide.loss;
            const aNarrow = [0.25 * (m + 1), 0.25 * (m + 1), 0.25 * (m + 1), 0.25 * (m + 1), 0.25 * (m + 1), 0.25 * (m + 1)];
            const narrow = spsa(Math.max(1, m), aNarrow, 2, wide.values.slice(), 500);
            if (narrow.loss < best.loss) best = narrow;
        }
        // Final polish pass starting from the winning vector
        if (best.loss > 0.15) {
            const pA = Math.max(0.5, best.loss);
            const pScale = 0.25 * (best.loss + 1);
            const polished = spsa(pA, [pScale, pScale, pScale * 10, pScale, pScale * 0.5, pScale * 0.5], 1.2, best.values.slice(), 500);
            if (polished.loss < best.loss) best = polished;
        }

        const v = best.values;
        const rInv = Math.round(v[0]);
        const rSep = Math.round(v[1]);
        const rSat = Math.round(v[2]);
        const rHue = Math.round(v[3] * 3.6);
        const rBri = Math.round(v[4]);
        const rCon = Math.round(v[5]);

        // Re-evaluate exact rounded filter values to compute true resulting HEX
        const check = new FilterColor(0, 0, 0);
        check.invert(rInv / 100);
        check.sepia(rSep / 100);
        check.saturate(rSat / 100);
        check.hueRotate(rHue);
        check.brightness(rBri / 100);
        check.contrast(rCon / 100);
        const approxHex = CM.rgb8ToHex(Math.round(check.r), Math.round(check.g), Math.round(check.b));

        const basePrefix = 'brightness(0) saturate(100%)';
        const c1 = `${basePrefix} invert(${rInv}%)`;
        const c2 = `${c1} sepia(${rSep}%)`;
        const c3 = `${c2} saturate(${rSat}%)`;
        const c4 = `${c3} hue-rotate(${rHue}deg)`;
        const c5 = `${c4} brightness(${rBri}%)`;
        const c6 = `${c5} contrast(${rCon}%)`;

        const steps = [
            { name: 'invert',     val: `${rInv}%`,   cumFilter: c1 },
            { name: 'sepia',      val: `${rSep}%`,   cumFilter: c2 },
            { name: 'saturate',   val: `${rSat}%`,   cumFilter: c3 },
            { name: 'hue-rotate', val: `${rHue}deg`, cumFilter: c4 },
            { name: 'brightness', val: `${rBri}%`,   cumFilter: c5 },
            { name: 'contrast',   val: `${rCon}%`,   cumFilter: c6 }
        ];

        return { filter: c6, steps, approxHex, loss: best.loss };
    }

    // Exact 18-petal curved sunburst using rotated ellipses (viewBox 0 0 200 200)
    const CF_BURST_ELLIPSES = Array.from({ length: 18 }, (_, i) =>
        `<ellipse cx="94" cy="41" rx="10" ry="39" transform="rotate(${i * 20} 100 100) rotate(18 94 41)"></ellipse>`
    ).join('');

    const CF_ICONS = {
        burst: {
            label: 'Burst',
            fullSvg: `<svg viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">${CF_BURST_ELLIPSES}</svg>`
        },
        star: {
            label: 'Star',
            fullSvg: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`
        },
        heart: {
            label: 'Heart',
            fullSvg: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
        },
        check: {
            label: 'Check',
            fullSvg: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-1.2 14.3L6.6 12.1l1.4-1.4 2.8 2.8 5.6-5.6 1.4 1.4z"/></svg>`
        },
        cube: {
            label: 'Cube',
            fullSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5L20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5z"/><path d="M3.5 7.2L12 12l8.5-4.8M12 12v9.5"/></svg>`
        }
    };

    const CF_PRESETS = [
        '#4F46E5', '#F87171', '#10B981', '#F59E0B', '#0EA5E9',
        '#EF4444', '#A855F7', '#64748B', '#FFFFFF', '#09090B'
    ];

    const CF_ICON_COPY = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const CF_ICON_PIN = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`;
    const CF_ICON_RECENT = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    const CF_ICON_CHEV_D = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;

    function renderCssFilters(mount, state, handlers) {
        let recentOpen = false;
        let cachedHex = '';
        let cachedSolved = null;

        const getSolved = (hx, force) => {
            if (force || cachedHex !== hx || !cachedSolved) {
                cachedHex = hx;
                cachedSolved = solveCssFilterForHex(hx);
            }
            return cachedSolved;
        };

        const renderGraphicMarkup = (mode, targetHex, filterCss, sizePx) => {
            if (extState.cfIcon === 'custom' && extState.cfCustomUrl) {
                if (mode === 'target') {
                    return `<div class="cf2-custom-mask" style="width:${sizePx}px;height:${sizePx}px;background:${targetHex};-webkit-mask-image:url('${extState.cfCustomUrl}');mask-image:url('${extState.cfCustomUrl}');"></div>`;
                }
                return `<img src="${extState.cfCustomUrl}" alt="Uploaded icon preview" style="width:${sizePx}px;height:${sizePx}px;object-fit:contain;filter:${filterCss};">`;
            }
            const def = CF_ICONS[extState.cfIcon] || CF_ICONS.burst;
            const col = mode === 'target' ? targetHex : '#000000';
            const fil = mode === 'target' ? 'none' : filterCss;
            return `<div class="cf2-svg-box" style="width:${sizePx}px;height:${sizePx}px;color:${col};filter:${fil};">${def.fullSvg}</div>`;
        };

        const renderAll = (forceSolve) => {
            const cleanHex = normalizeHex(extState.cfHex, '#C5FF48');
            extState.cfHex = cleanHex;
            const solved = getSolved(cleanHex, Boolean(forceSolve));
            const activeStep = solved.steps[extState.cfStepIdx] || solved.steps[5];
            const quality = solved.loss < 1 ? 'Exact match' : solved.loss < 5 ? 'Close match' : 'Approximate match';
            const classSnippet = `.icon-colored {\n  filter: ${solved.filter};\n}`;
            const ruleCopy = `filter: ${solved.filter};`;

            const rgb12 = CM.hex8ToRgb12(cleanHex);
            const isPinned = App.State && App.State.isPinned && App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);

            mount.innerHTML = `
                <div class="pk-topbar">
                    <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                        <button type="button" class="pk-crumb-link" data-xt-back>
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M10 3.5L5.5 8 10 12.5"/>
                            </svg>
                            <span>All tools</span>
                        </button>
                        <span class="pk-crumb-sep" aria-hidden="true">/</span>
                        <span class="pk-crumb-current">CSS filters</span>
                    </nav>

                    <div class="pk-top-actions">
                        <button id="cfPinTopBtn" type="button" class="pk-top-btn ${isPinned ? 'is-active' : ''}" title="Pin target color">
                            ${CF_ICON_PIN}
                            <span>${isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>

                        <div class="pk-recent-menu-wrap">
                            <button id="cfRecentBtn" type="button" class="pk-top-btn" aria-expanded="${recentOpen}" aria-haspopup="true">
                                ${CF_ICON_RECENT}
                                <span>Recent</span>
                                ${CF_ICON_CHEV_D}
                            </button>
                            <div id="cfRecentPop" class="pk-recent-popover ${recentOpen ? '' : 'hidden'}" role="menu">
                                <div class="pk-recent-pop-head">
                                    <span>Recent colors</span>
                                    <button id="cfClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                                </div>
                                <div class="pk-recent-pop-list">
                                    ${(extState.cfRecent && extState.cfRecent.length)
                                        ? extState.cfRecent.map((hx) => `
                                            <button type="button" class="pk-pop-item" data-cf-recent="${hx}">
                                                <span class="pk-pop-swatch" style="background:${hx};"></span>
                                                <span class="pk-pop-hex">${hx}</span>
                                            </button>
                                        `).join('')
                                        : `<div class="pk-pop-empty">No recent colors yet.</div>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Main 2-Column Split Studio -->
                <section class="cf2-hero">
                    <div class="cf2-left-col">
                        <div id="cf2Stage" class="cf2-stage is-bg-${extState.cfBg}">
                            <div class="cf2-stage-top">
                                <span class="cf2-corner-label">01 / TARGET</span>
                                <div class="cf2-bg-tabs" role="tablist" aria-label="Preview backdrop">
                                    ${['dark', 'light', 'grid'].map((bg) => `
                                        <button type="button" class="cf2-bg-tab ${extState.cfBg === bg ? 'active' : ''}" data-cf-bg="${bg}">${bg[0].toUpperCase() + bg.slice(1)}</button>
                                    `).join('')}
                                </div>
                                <span class="cf2-corner-label">02 / FILTER</span>
                            </div>

                            <!-- Split Comparison Layer -->
                            <div class="cf2-layer cf2-layer-target">
                                ${renderGraphicMarkup('target', cleanHex, 'none', 340)}
                            </div>
                            <div id="cf2FilterLayer" class="cf2-layer cf2-layer-filter" style="clip-path:inset(0 0 0 ${extState.cfSplit}%);">
                                ${renderGraphicMarkup('filter', cleanHex, activeStep.cumFilter, 340)}
                            </div>

                            <!-- Vertical Divider & Handle -->
                            <div id="cf2Divider" class="cf2-divider" style="left:${extState.cfSplit}%;">
                                <span class="cf2-div-line"></span>
                                <button type="button" class="cf2-div-handle" aria-label="Drag divider to compare target vs filter">
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M9 8l-4 4 4 4"/>
                                        <path d="M15 8l4 4-4 4"/>
                                    </svg>
                                </button>
                            </div>

                            <div class="cf2-stage-bot">
                                <span class="cf2-hex-badge">${cleanHex}</span>
                                <span class="cf2-hex-badge">≈ ${solved.approxHex}</span>
                            </div>
                        </div>

                        <div class="cf2-icons-bar">
                            <div class="cf2-icons-group" role="tablist" aria-label="Preview icon shape">
                                ${Object.keys(CF_ICONS).map((key) => `
                                    <button type="button" class="cf2-icon-btn ${extState.cfIcon === key ? 'active' : ''}" data-cf-icon="${key}" title="${CF_ICONS[key].label}" aria-label="${CF_ICONS[key].label}">
                                        ${CF_ICONS[key].fullSvg}
                                    </button>
                                `).join('')}
                            </div>

                            <button id="cf2UploadBtn" type="button" class="cf2-upload-btn">Try an icon</button>
                            <input id="cf2FileInput" type="file" accept=".svg,.png,image/svg+xml,image/png" class="hidden">
                        </div>
                    </div>

                    <div class="cf2-right-col">
                        <h1 class="cf2-title">CSS filter</h1>
                        <p class="cf2-sub">Recolor a black SVG or transparent icon. Drag the divider to check the match.</p>

                        <div class="cf2-input-pill">
                            <button type="button" id="cfNativePick" class="cf2-swatch-btn" style="background:${cleanHex};" aria-label="Pick target color" title="Pick target color"></button>
                            <input id="cfHexInput" type="text" class="cf2-hex-input" value="${cleanHex}" spellcheck="false" autocomplete="off">
                        </div>

                        <div class="cf2-presets-row">
                            ${CF_PRESETS.map((hx) => `
                                <button type="button" class="cf2-preset-dot ${hx === cleanHex ? 'is-active' : ''}" data-cf-preset="${hx}" style="background:${hx};" title="${hx}" aria-label="Use ${hx}"></button>
                            `).join('')}
                        </div>

                        <div class="cf2-filter-card">
                            <div class="cf2-filter-head">
                                <span class="cf2-filter-lbl">filter</span>
                                <button id="cfCopyRuleBtn" type="button" class="cf2-small-btn">Copy CSS rule</button>
                            </div>
                            <pre id="cfRuleCode" class="cf2-rule-code">${ruleCopy}</pre>
                        </div>

                        <div class="cf2-status-row">
                            <span class="cf2-loss-text">Loss ${solved.loss.toFixed(2)} · ${quality}</span>
                            <button id="cfRerunBtn" type="button" class="cf2-small-btn">Recalculate</button>
                        </div>
                    </div>
                </section>

                <!-- 6-Step Filter Pipeline -->
                <section class="cf2-pipeline-section">
                    <h2 class="cf2-sec-title">Filter pipeline</h2>
                    <p class="cf2-sec-sub">Select any step to preview the effect so far. The last step shows the complete filter.</p>

                    <div class="cf2-pipeline-grid">
                        ${solved.steps.map((st, idx) => `
                            <button type="button" class="cf2-step-card ${extState.cfStepIdx === idx ? 'is-active' : ''}" data-cf-step="${idx}">
                                <span class="cf2-step-preview">
                                    ${renderGraphicMarkup('filter', cleanHex, st.cumFilter, 114)}
                                </span>
                                <span class="cf2-step-name">${st.name}</span>
                                <span class="cf2-step-val">${st.val}</span>
                            </button>
                        `).join('')}
                    </div>
                </section>

                <!-- Class Snippet -->
                <section class="cf2-snippet-section">
                    <div class="cf2-snippet-head">
                        <h2 class="cf2-sec-title">Class snippet</h2>
                        <button id="cfCopyClassBtn" type="button" class="cf2-small-btn cf2-copy-class-btn">Copy class</button>
                    </div>
                    <pre class="cf2-class-code">${classSnippet}</pre>
                </section>

                <p class="cf2-footer-note">
                    Recolor black SVGs, <code>&lt;img&gt;</code> icons, and monochrome PNGs to any target HEX code using pure CSS filters — solved instantaneously in your browser with multi-start SPSA optimization.
                </p>
            `;

            bindBack(mount, handlers);

            // Topbar Pin & Recent
            document.getElementById('cfPinTopBtn').addEventListener('click', () => {
                handlers.onTogglePin(makeBridge(cleanHex, state));
                renderAll(false);
            });
            const recentBtn = document.getElementById('cfRecentBtn');
            const recentPop = document.getElementById('cfRecentPop');
            recentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                recentOpen = !recentOpen;
                recentPop.classList.toggle('hidden', !recentOpen);
                recentBtn.setAttribute('aria-expanded', String(recentOpen));
            });
            const clearRecBtn = document.getElementById('cfClearRecentBtn');
            if (clearRecBtn) {
                clearRecBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    extState.cfRecent = [];
                    try { global.localStorage.removeItem(CF_RECENT_KEY); } catch (err) {}
                    renderAll(false);
                });
            }
            mount.querySelectorAll('[data-cf-recent]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.cfHex = b.dataset.cfRecent;
                    extState.cfStepIdx = 5;
                    recentOpen = false;
                    renderAll(true);
                });
            });
            mount.addEventListener('click', (e) => {
                if (recentOpen && !recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                    recentOpen = false;
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                }
            });

            // Split Divider Drag
            const stageEl = document.getElementById('cf2Stage');
            const filterLayer = document.getElementById('cf2FilterLayer');
            const dividerEl = document.getElementById('cf2Divider');
            const setSplit = (clientX) => {
                const rect = stageEl.getBoundingClientRect();
                extState.cfSplit = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 6, 94);
                dividerEl.style.left = `${extState.cfSplit}%`;
                filterLayer.style.clipPath = `inset(0 0 0 ${extState.cfSplit}%)`;
            };
            let dragging = false;
            dividerEl.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
                dragging = true;
                dividerEl.setPointerCapture(e.pointerId);
                setSplit(e.clientX);
            });
            dividerEl.addEventListener('pointermove', (e) => { if (dragging) setSplit(e.clientX); });
            dividerEl.addEventListener('pointerup', () => { dragging = false; });

            // Backdrop tabs
            mount.querySelectorAll('[data-cf-bg]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.cfBg = b.dataset.cfBg;
                    renderAll(false);
                });
            });

            // Icon tabs & custom file upload
            mount.querySelectorAll('[data-cf-icon]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.cfIcon = b.dataset.cfIcon;
                    renderAll(false);
                });
            });
            const fileInput = document.getElementById('cf2FileInput');
            document.getElementById('cf2UploadBtn').addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    extState.cfCustomUrl = String(reader.result || '');
                    extState.cfIcon = 'custom';
                    renderAll(false);
                };
                reader.readAsDataURL(file);
            });

            // Custom Color Popover picker (NO native <input type="color">)
            const cfPickBtn = document.getElementById('cfNativePick');
            cfPickBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(
                    cfPickBtn,
                    cleanHex,
                    (hx) => {
                        const up = hx.toUpperCase();
                        extState.cfHex = up;
                        cfPickBtn.style.background = up;
                        const hxIn = document.getElementById('cfHexInput');
                        if (hxIn) hxIn.value = up;
                    },
                    (hx) => {
                        extState.cfHex = hx.toUpperCase();
                        extState.cfStepIdx = 5;
                        saveCfRecent(extState.cfHex);
                        renderAll(true);
                    }
                );
            });

            document.getElementById('cfHexInput').addEventListener('change', (e) => {
                const next = normalizeHex(e.target.value, extState.cfHex);
                extState.cfHex = next;
                extState.cfStepIdx = 5;
                saveCfRecent(next);
                renderAll(true);
            });

            mount.querySelectorAll('[data-cf-preset]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.cfHex = b.dataset.cfPreset;
                    extState.cfStepIdx = 5;
                    saveCfRecent(extState.cfHex);
                    renderAll(true);
                });
            });

            document.getElementById('cfRerunBtn').addEventListener('click', () => renderAll(true));
            document.getElementById('cfCopyRuleBtn').addEventListener('click', () => handlers.onCopy(ruleCopy, 'CSS Filter'));
            document.getElementById('cfCopyClassBtn').addEventListener('click', () => handlers.onCopy(classSnippet, 'CSS Class'));

            // Pipeline step selector
            mount.querySelectorAll('[data-cf-step]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.cfStepIdx = Number(b.dataset.cfStep);
                    renderAll(false);
                });
            });
        };

        renderAll(true);
    }

    // =========================================================================
    // 7. COLOR NAMES STUDIO (6 REGISTRIES)
    // =========================================================================
    const CSS_NAMED_148 = [
        ['AliceBlue', '#F0F8FF'], ['AntiqueWhite', '#FAEBD7'], ['Aqua', '#00FFFF'], ['Aquamarine', '#7FFFD4'],
        ['Azure', '#F0FFFF'], ['Beige', '#F5F5DC'], ['Bisque', '#FFE4C4'], ['Black', '#000000'],
        ['BlanchedAlmond', '#FFEBCD'], ['Blue', '#0000FF'], ['BlueViolet', '#8A2BE2'], ['Brown', '#A52A2A'],
        ['BurlyWood', '#DEB887'], ['CadetBlue', '#5F9EA0'], ['Chartreuse', '#7FFF00'], ['Chocolate', '#D2691E'],
        ['Coral', '#FF7F50'], ['CornflowerBlue', '#6495ED'], ['Cornsilk', '#FFF8DC'], ['Crimson', '#DC143C'],
        ['Cyan', '#00FFFF'], ['DarkBlue', '#00008B'], ['DarkCyan', '#008B8B'], ['DarkGoldenRod', '#B8860B'],
        ['DarkGray', '#A9A9A9'], ['DarkGreen', '#006400'], ['DarkKhaki', '#BDB76B'], ['DarkMagenta', '#8B008B'],
        ['DarkOliveGreen', '#556B2F'], ['DarkOrange', '#FF8C00'], ['DarkOrchid', '#9932CC'], ['DarkRed', '#8B0000'],
        ['DarkSalmon', '#E9967A'], ['DarkSeaGreen', '#8FBC8F'], ['DarkSlateBlue', '#483D8B'], ['DarkSlateGray', '#2F4F4F'],
        ['DarkTurquoise', '#00CED1'], ['DarkViolet', '#9400D3'], ['DeepPink', '#FF1493'], ['DeepSkyBlue', '#00BFFF'],
        ['DimGray', '#696969'], ['DodgerBlue', '#1E90FF'], ['FireBrick', '#B22222'], ['FloralWhite', '#FFFAF0'],
        ['ForestGreen', '#228B22'], ['Fuchsia', '#FF00FF'], ['Gainsboro', '#DCDCDC'], ['GhostWhite', '#F8F8FF'],
        ['Gold', '#FFD700'], ['GoldenRod', '#DAA520'], ['Gray', '#808080'], ['Green', '#008000'],
        ['GreenYellow', '#ADFF2F'], ['HoneyDew', '#F0FFF0'], ['HotPink', '#FF69B4'], ['IndianRed', '#CD5C5C'],
        ['Indigo', '#4B0082'], ['Ivory', '#FFFFF0'], ['Khaki', '#F0E68C'], ['Lavender', '#E6E6FA'],
        ['LavenderBlush', '#FFF0F5'], ['LawnGreen', '#7CFC00'], ['LemonChiffon', '#FFFACD'], ['LightBlue', '#ADD8E6'],
        ['LightCoral', '#F08080'], ['LightCyan', '#E0FFFF'], ['LightGoldenRodYellow', '#FAFAD2'], ['LightGray', '#D3D3D3'],
        ['LightGreen', '#90EE90'], ['LightPink', '#FFB6C1'], ['LightSalmon', '#FFA07A'], ['LightSeaGreen', '#20B2AA'],
        ['LightSkyBlue', '#87CEFA'], ['LightSlateGray', '#778899'], ['LightSteelBlue', '#B0C4DE'], ['LightYellow', '#FFFFE0'],
        ['Lime', '#00FF00'], ['LimeGreen', '#32CD32'], ['Linen', '#FAF0E6'], ['Magenta', '#FF00FF'],
        ['Maroon', '#800000'], ['MediumAquaMarine', '#66CDAA'], ['MediumBlue', '#0000CD'], ['MediumOrchid', '#BA55D3'],
        ['MediumPurple', '#9370DB'], ['MediumSeaGreen', '#3CB371'], ['MediumSlateBlue', '#7B68EE'], ['MediumSpringGreen', '#00FA9A'],
        ['MediumTurquoise', '#48D1CC'], ['MediumVioletRed', '#C71585'], ['MidnightBlue', '#191970'], ['MintCream', '#F5FFFA'],
        ['MistyRose', '#FFE4E1'], ['Moccasin', '#FFE4B5'], ['NavajoWhite', '#FFDEAD'], ['Navy', '#000080'],
        ['OldLace', '#FDF5E6'], ['Olive', '#808000'], ['OliveDrab', '#6B8E23'], ['Orange', '#FFA500'],
        ['OrangeRed', '#FF4500'], ['Orchid', '#DA70D6'], ['PaleGoldenRod', '#EEE8AA'], ['PaleGreen', '#98FB98'],
        ['PaleTurquoise', '#AFEEEE'], ['PaleVioletRed', '#DB7093'], ['PapayaWhip', '#FFEFD5'], ['PeachPuff', '#FFDAB9'],
        ['Peru', '#CD853F'], ['Pink', '#FFC0CB'], ['Plum', '#DDA0DD'], ['PowderBlue', '#B0E0E6'],
        ['Purple', '#800080'], ['RebeccaPurple', '#663399'], ['Red', '#FF0000'], ['RosyBrown', '#BC8F8F'],
        ['RoyalBlue', '#4169E1'], ['SaddleBrown', '#8B4513'], ['Salmon', '#FA8072'], ['SandyBrown', '#F4A460'],
        ['SeaGreen', '#2E8B57'], ['SeaShell', '#FFF5EE'], ['Sienna', '#A0522D'], ['Silver', '#C0C0C0'],
        ['SkyBlue', '#87CEEB'], ['SlateBlue', '#6A5ACD'], ['SlateGray', '#708090'], ['Snow', '#FFFAFA'],
        ['SpringGreen', '#00FF7F'], ['SteelBlue', '#4682B4'], ['Tan', '#D2B48C'], ['Teal', '#008080'],
        ['Thistle', '#D8BFD8'], ['Tomato', '#FF6347'], ['Turquoise', '#40E0D0'], ['Violet', '#EE82EE'],
        ['Wheat', '#F5DEB3'], ['White', '#FFFFFF'], ['WhiteSmoke', '#F5F5F5'], ['Yellow', '#FFFF00'],
        ['YellowGreen', '#9ACD32']
    ];

    const REAL_WORLD_NAMES = [
        ['Vermilion', '#E34234'], ['Terracotta', '#E2725B'], ['Cerulean', '#007BA7'], ['Celadon', '#ACE1AF'],
        ['Ochre', '#CC7722'], ['Saffron', '#F4C430'], ['Burgundy', '#800020'], ['Obsidian', '#0B0B0F'],
        ['Matcha', '#86A75F'], ['Cobalt', '#0047AB'], ['Ultramarine', '#3F00FF'], ['Viridian', '#40826D'],
        ['Alabaster', '#EDEAE0'], ['Champagne', '#F7E7CE'], ['Mahogany', '#C04000'], ['Amethyst', '#9966CC'],
        ['Malachite', '#0BDA51'], ['Cinnabar', '#E34234'], ['Periwinkle', '#CCCCFF'], ['Apricot', '#FBCEB1'],
        ['Amber', '#FFBF00'], ['Aubergine', '#614051'], ['Bordeaux', '#5C0120'], ['Caramel', '#C68642'],
        ['Charcoal', '#36454F'], ['Copper', '#B87333'], ['Emerald', '#50C878'], ['Flamingo', '#FC8EAC'],
        ['Graphite', '#383838'], ['Jade', '#00A86B'], ['Lilac', '#C8A2C8'], ['Marigold', '#EAA221'],
        ['Mauve', '#E0B0FF'], ['Mint', '#98FF98'], ['Mustard', '#FFDB58'], ['Onyx', '#353839'],
        ['Opal', '#A8C3BC'], ['Peacock', '#005F69'], ['Pistachio', '#93C572'], ['Rosewood', '#65000B'],
        ['Ruby', '#E0115F'], ['Rust', '#B7410E'], ['Sage', '#9CAF88'], ['Sapphire', '#0F52BA'],
        ['Scarlet', '#FF2400'], ['Sepia', '#704214'], ['Slate', '#708090'], ['Tangerine', '#F28500'],
        ['Topaz', '#FFC87C'], ['Umber', '#635147'], ['Walnut', '#5C4033'], ['Wine', '#722F37']
    ];

    const CRAYOLA_NAMES = [
        ['Almond', '#EFDECD'], ['Apricot', '#FDD9B5'], ['Aquamarine', '#78DBE2'], ['Bittersweet', '#FD7C6E'],
        ['Blue Bell', '#A2A2D0'], ['Blue Green', '#0D98BA'], ['Bluetiful', '#3C69E7'], ['Brick Red', '#CB4154'],
        ['Burnt Orange', '#FF7F49'], ['Burnt Sienna', '#EA7E5D'], ['Cadet Blue', '#B0B7C6'], ['Canary', '#FFFF99'],
        ['Caribbean Green', '#1CD3A2'], ['Carnation Pink', '#FFAACC'], ['Cerise', '#DD4492'], ['Cerulean', '#1DACD6'],
        ['Chestnut', '#BC5D58'], ['Copper', '#DD9475'], ['Cornflower', '#9ACEEB'], ['Cotton Candy', '#FFBCD9'],
        ['Dandelion', '#FDDB6D'], ['Denim', '#2B6CC4'], ['Desert Sand', '#EFCDB8'], ['Eggplant', '#6E5160'],
        ['Electric Lime', '#CEFF1D'], ['Fern', '#71BC78'], ['Forest Green', '#6DAE81'], ['Fuchsia', '#C364C5'],
        ['Gold', '#E7C697'], ['Goldenrod', '#FCD975'], ['Granny Smith Apple', '#A8E4A0'], ['Indigo', '#5D76CB'],
        ['Jazzberry Jam', '#CA3767'], ['Jungle Green', '#3BB08F'], ['Laser Lemon', '#FEFE22'], ['Lavender', '#FCB4D5'],
        ['Macaroni and Cheese', '#FFBD88'], ['Mahogany', '#CD4A4C'], ['Mango Tango', '#FF8243'], ['Maroon', '#C8385A'],
        ['Mauvelous', '#EF98AA'], ['Melon', '#FDBCB4'], ['Midnight Blue', '#1A4876'], ['Mountain Meadow', '#30BA8F'],
        ['Navy Blue', '#1974D2'], ['Neon Carrot', '#FFA343'], ['Olive Green', '#BAB86C'], ['Orange', '#FF7538'],
        ['Orchid', '#E6A8D7'], ['Pacific Blue', '#1CA9C9'], ['Peach', '#FFCFAB'], ['Periwinkle', '#C5D0E6'],
        ['Pine Green', '#158078'], ['Plum', '#8E4585'], ['Purple Heart', '#7442C8'], ['Radical Red', '#FF496C'],
        ['Razzmatazz', '#E3256B'], ['Red', '#EE204D'], ['Robin\'s Egg Blue', '#1FCECB'], ['Royal Purple', '#7851A9'],
        ['Salmon', '#FF9BAA'], ['Scarlet', '#FC2847'], ['Screamin\' Green', '#76FF7A'], ['Sea Green', '#9FE2BF'],
        ['Shadow', '#8A795D'], ['Shamrock', '#45CEA2'], ['Shocking Pink', '#FB7EFD'], ['Silver', '#CDC5C2'],
        ['Sky Blue', '#80DAEB'], ['Spring Green', '#ECEABE'], ['Sunglow', '#FFCF48'], ['Sunset Orange', '#FD5E53'],
        ['Tan', '#FAA76C'], ['Tickle Me Pink', '#FC89AC'], ['Timberwolf', '#DBD7D2'], ['Tropical Rain Forest', '#17806D'],
        ['Turquoise Blue', '#77DDE7'], ['Vivid Tangerine', '#FFA089'], ['Wild Strawberry', '#FF43A4'], ['Wisteria', '#CDA4DE']
    ];

    function findTopInList(hex, pairs, count) {
        return pairs
            .map(([name, hx]) => ({ name, hex: hx.toUpperCase(), dist: oklabDist(hex, hx) }))
            .sort((a, b) => a.dist - b.dist)
            .slice(0, count);
    }

    function renderColorNames(mount, state, handlers) {
        const renderAll = () => {
            const hx = normalizeHex(extState.cnHex);
            const rgb = CM.hexToRgb8(hx);
            const rgb12 = CM.hex8ToRgb12(hx);

            const cssMatches = findTopInList(hx, CSS_NAMED_148, 3);
            const realMatches = findTopInList(hx, REAL_WORLD_NAMES, 3);
            const crayolaMatches = findTopInList(hx, CRAYOLA_NAMES, 3);

            const twMatches = App.RalTailwind
                ? App.RalTailwind.findNearestTailwind(rgb.r, rgb.g, rgb.b, 3).map((m) => ({ name: m.item.token, hex: m.item.hex.toUpperCase(), dist: oklabDist(hx, m.item.hex) }))
                : [];
            const ralMatches = App.RalTailwind
                ? App.RalTailwind.findNearestRal(rgb.r, rgb.g, rgb.b, 3).map((m) => ({ name: `${m.item.code} · ${m.item.name}`, hex: m.item.hex.toUpperCase(), dist: oklabDist(hx, m.item.hex) }))
                : [];
            const ptMatches = [];
            if (App.GraphicPalette && App.GraphicPalette.findNearest) {
                const gm = App.GraphicPalette.findNearest(rgb12.r12, rgb12.g12, rgb12.b12);
                if (gm && gm.item) ptMatches.push({ name: gm.item.code, hex: gm.item.hex.toUpperCase(), dist: oklabDist(hx, gm.item.hex) });
            }
            if (App.StandardPalette && App.StandardPalette.findNearest) {
                const sm = App.StandardPalette.findNearest(rgb12.r12, rgb12.g12, rgb12.b12);
                if (sm && sm.item) ptMatches.push({ name: `${sm.item.code} · ${sm.item.name || ''}`.trim(), hex: sm.item.hex.toUpperCase(), dist: oklabDist(hx, sm.item.hex) });
            }

            const primaryName = realMatches[0].dist <= cssMatches[0].dist ? realMatches[0].name : cssMatches[0].name;
            const registries = [
                { title: 'CSS Named (W3C)', items: cssMatches },
                { title: 'Real-World & Editorial', items: realMatches },
                { title: 'Tailwind CSS', items: twMatches },
                { title: 'Pantone / PT', items: ptMatches },
                { title: 'RAL Classic', items: ralMatches },
                { title: 'Crayola', items: crayolaMatches }
            ];

            mount.innerHTML = `
                ${topbarHtml('Color names', `
                    <button id="cnRandBtn" type="button" class="xt-btn">Random color</button>
                    <button id="cnPinBtn" type="button" class="xt-btn xt-btn-primary">Pin color</button>
                `)}

                <div class="xt-hero-row">
                    <div>
                        <h1 class="xt-title">Color names</h1>
                        <p class="xt-sub">Identify the closest name for any HEX color across CSS, Real-World, Tailwind, Pantone/PT, RAL Classic, and Crayola registries.</p>
                    </div>
                    <div class="xt-color-input-pill">
                        <button type="button" id="cnNativePick" class="xt-color-swatch-btn" style="background:${hx};" aria-label="Pick color" title="Pick color"></button>
                        <input id="cnHexInput" type="text" class="xt-hex-field" value="${hx}" spellcheck="false">
                    </div>
                </div>

                <div class="cn-hero-swatch" style="background:${hx};color:${getInk(hx)};">
                    <div>
                        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;">Closest name</div>
                        <div class="cn-hero-name">${primaryName}</div>
                    </div>
                    <button id="cnHeroCopy" type="button" class="xt-btn" style="background:rgba(0,0,0,0.22);border-color:rgba(255,255,255,0.25);color:${getInk(hx)};">${hx}</button>
                </div>

                <div class="cn-registries-grid">
                    ${registries.map((reg) => `
                        <div class="cn-reg-card">
                            <div class="cn-reg-head"><span>${reg.title}</span><span>${reg.items.length} matches</span></div>
                            ${reg.items.map((it) => `
                                <div class="cn-match-row" data-cn-use="${it.hex}" title="Click to inspect ${it.hex} or copy name">
                                    <span class="cn-match-dot" style="background:${it.hex};"></span>
                                    <div class="cn-match-info">
                                        <strong>${it.name}</strong>
                                        <small>${it.hex} · Δ ${it.dist.toFixed(1)}</small>
                                    </div>
                                    <button type="button" class="cw-mini-btn" style="flex:0 0 auto;padding:0 9px;" data-cn-copy-name="${it.name}">Copy</button>
                                </div>
                            `).join('')}
                        </div>
                    `).join('')}
                </div>
            `;

            bindBack(mount, handlers);

            const cnPickBtn = document.getElementById('cnNativePick');
            cnPickBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(cnPickBtn, hx, (nextHex) => {
                    extState.cnHex = nextHex.toUpperCase();
                    renderAll();
                });
            });
            document.getElementById('cnHexInput').addEventListener('change', (e) => { extState.cnHex = normalizeHex(e.target.value, extState.cnHex); renderAll(); });
            document.getElementById('cnRandBtn').addEventListener('click', () => {
                extState.cnHex = hslToHex(Math.floor(Math.random() * 360), 40 + Math.floor(Math.random() * 55), 32 + Math.floor(Math.random() * 44));
                renderAll();
            });
            document.getElementById('cnPinBtn').addEventListener('click', () => handlers.onTogglePin(makeBridge(hx, state)));
            document.getElementById('cnHeroCopy').addEventListener('click', () => handlers.onCopy(hx, 'HEX'));

            mount.querySelectorAll('[data-cn-copy-name]').forEach((b) => {
                b.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(b.dataset.cnCopyName, 'Color Name');
                });
            });
            mount.querySelectorAll('[data-cn-use]').forEach((row) => {
                row.addEventListener('click', () => {
                    extState.cnHex = row.dataset.cnUse;
                    renderAll();
                });
            });
        };

        renderAll();
    }

    // =========================================================================
    // 8. PALETTE CHECKER STUDIO (CONTRAST MATRIX + STRONGEST + ADJUSTMENTS)
    // =========================================================================
    const PC_LEVELS = {
        aa:    { id: 'aa',    label: 'AA · 4.5:1',       short: 'AA',       ratio: 4.5 },
        aaa:   { id: 'aaa',   label: 'AAA · 7:1',        short: 'AAA',      ratio: 7.0 },
        large: { id: 'large', label: 'Large AA · 3:1',   short: 'Large AA', ratio: 3.0 }
    };

    const PC_EXAMPLES = [
        ['#1F1745', '#644AF3', '#F6CADF', '#FA6233', '#FEE54C'],
        ['#063B3A', '#157F56', '#59A875', '#B6D39D', '#EFE9D1'],
        ['#0F1B2B', '#34495E', '#5C728A', '#B7C2CC', '#F25C54']
    ];

    const PC_ICON_COPY = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const PC_ICON_PIN = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`;
    const PC_ICON_RECENT = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    const PC_ICON_CHEV_D = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;

    function parseHexList(raw) {
        const matches = String(raw || '').match(/#?[0-9a-fA-F]{6}\b|#?[0-9a-fA-F]{3}\b/g) || [];
        const out = [];
        const seen = new Set();
        for (const m of matches) {
            const norm = normalizeHex(m, null);
            if (!norm) continue;
            if (seen.has(norm)) continue;
            seen.add(norm);
            out.push(norm);
            if (out.length >= 12) break;
        }
        return out;
    }

    function autoFixForegroundOklch(fgHex, bgHex, targetRatio) {
        const fgOk = hexToOklch(fgHex);
        let bestHex = null;
        let bestRatio = 0;
        let bestDeltaL = 999;

        for (let step = 0; step <= 200; step++) {
            const L = step / 200;
            const cand = oklchToHex(L, fgOk.C, fgOk.H);
            const r = contrastBetween(cand, bgHex);
            if (r >= targetRatio) {
                const dL = Math.abs(L - fgOk.L);
                if (dL < bestDeltaL) {
                    bestDeltaL = dL;
                    bestHex = cand;
                    bestRatio = r;
                }
            }
        }
        if (!bestHex) {
            const wR = contrastBetween('#FFFFFF', bgHex);
            const bR = contrastBetween('#09090B', bgHex);
            bestHex = wR >= bR ? '#FFFFFF' : '#09090B';
            bestRatio = Math.max(wR, bR);
        }
        return { hex: bestHex, ratio: bestRatio };
    }

    function renderPaletteChecker(mount, state, handlers) {
        let recentOpen = false;

        const renderAll = () => {
            const cols = extState.pcColors.length >= 2 ? extState.pcColors : ['#1F1745', '#F6CADF'];
            extState.pcColors = cols;
            if (extState.pcSelFg >= cols.length) extState.pcSelFg = 0;
            if (extState.pcSelBg >= cols.length) extState.pcSelBg = Math.min(1, cols.length - 1);
            if (extState.pcSelFg === extState.pcSelBg) extState.pcSelBg = (extState.pcSelFg + 1) % cols.length;

            const lvl = PC_LEVELS[extState.pcLevel] || PC_LEVELS.aa;
            const pairs = [];
            let passCount = 0;

            for (let i = 0; i < cols.length; i++) {
                for (let j = 0; j < cols.length; j++) {
                    if (i === j) continue;
                    const ratio = contrastBetween(cols[i], cols[j]);
                    const pass = ratio >= lvl.ratio;
                    if (pass) passCount++;
                    pairs.push({ fgIdx: i, bgIdx: j, fg: cols[i], bg: cols[j], ratio, pass });
                }
            }

            const totalPairs = pairs.length;
            const selFg = cols[extState.pcSelFg];
            const selBg = cols[extState.pcSelBg];
            const selRatio = contrastBetween(selFg, selBg);
            const selPass = selRatio >= lvl.ratio;

            const strongest = pairs.slice().sort((a, b) => b.ratio - a.ratio).slice(0, 6);
            const failing = pairs.filter((p) => !p.pass).slice(0, 6).map((p) => {
                const fix = autoFixForegroundOklch(p.fg, p.bg, lvl.ratio + 0.01);
                return Object.assign({}, p, { fixHex: fix.hex, fixRatio: fix.ratio });
            });

            const rgb12 = CM.hex8ToRgb12(selFg);
            const isPinned = App.State && App.State.isPinned && App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);

            const jsonReport = () => JSON.stringify({
                level: lvl.short,
                threshold: lvl.ratio,
                palette: cols,
                summary: { passed: passCount, total: totalPairs },
                pairs: pairs.map((p) => ({
                    text: p.fg,
                    background: p.bg,
                    ratio: Number(p.ratio.toFixed(2)),
                    pass: p.pass
                }))
            }, null, 2);

            mount.innerHTML = `
                <div class="pk-topbar">
                    <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                        <button type="button" class="pk-crumb-link" data-xt-back>
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M10 3.5L5.5 8 10 12.5"/>
                            </svg>
                            <span>All tools</span>
                        </button>
                        <span class="pk-crumb-sep" aria-hidden="true">/</span>
                        <span class="pk-crumb-current">Palette checker</span>
                    </nav>

                    <div class="pk-top-actions">
                        <button id="pcPinTopBtn" type="button" class="pk-top-btn ${isPinned ? 'is-active' : ''}" title="Pin selected foreground color">
                            ${PC_ICON_PIN}
                            <span>${isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>

                        <div class="pk-recent-menu-wrap">
                            <button id="pcRecentBtn" type="button" class="pk-top-btn" aria-expanded="${recentOpen}" aria-haspopup="true">
                                ${PC_ICON_RECENT}
                                <span>Recent</span>
                                ${PC_ICON_CHEV_D}
                            </button>
                            <div id="pcRecentPop" class="pk-recent-popover ${recentOpen ? '' : 'hidden'}" role="menu">
                                <div class="pk-recent-pop-head">
                                    <span>Recent palettes</span>
                                    <button id="pcClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                                </div>
                                <div class="pk-recent-pop-list">
                                    ${(extState.pcRecent && extState.pcRecent.length)
                                        ? extState.pcRecent.map((pal, idx) => `
                                            <button type="button" class="pk-pop-item" data-pc-recent="${idx}">
                                                <span class="pc2-pop-strip">${pal.slice(0, 5).map((h) => `<i style="background:${h};"></i>`).join('')}</span>
                                                <span class="pk-pop-hex">${pal.length} colors</span>
                                            </button>
                                        `).join('')
                                        : `<div class="pk-pop-empty">No recent palettes yet.</div>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Header Row -->
                <header class="pc2-head-row">
                    <h1 class="pc2-title">Contrast matrix</h1>
                    <div class="pc2-level-tabs" role="tablist" aria-label="WCAG contrast threshold">
                        ${Object.values(PC_LEVELS).map((lv) => `
                            <button type="button" class="pc2-level-btn ${lvl.id === lv.id ? 'active' : ''}" role="tab" aria-selected="${lvl.id === lv.id}" data-pc2-lvl="${lv.id}">${lv.label}</button>
                        `).join('')}
                    </div>
                </header>

                <!-- Main 2-Column Split Workspace -->
                <section class="pc2-workspace">
                    <aside class="pc2-left">
                        <div class="pc2-label-row">
                            <label for="pc2Textarea" class="pc2-label">Paste HEX colors</label>
                            <span class="pc2-count">${cols.length} / 12</span>
                        </div>

                        <textarea id="pc2Textarea" class="pc2-textarea" rows="3" spellcheck="false" placeholder="#1F1745, #644AF3, #F6CADF, ...">${extState.pcText}</textarea>

                        <div class="pc2-examples-row">
                            <span class="pc2-ex-label">Examples</span>
                            <div class="pc2-ex-strips">
                                ${PC_EXAMPLES.map((pal, idx) => `
                                    <button type="button" class="pc2-ex-strip" data-pc2-ex="${idx}" title="Load example palette ${idx + 1}" aria-label="Load example palette ${idx + 1}">
                                        ${pal.map((hx) => `<span style="background:${hx};"></span>`).join('')}
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <div class="pc2-stat-row">
                            <div class="pc2-stat-text">
                                <strong class="pc2-stat-big">${passCount}</strong>
                                <span>/ ${totalPairs} ${lvl.short} pairs</span>
                            </div>
                            <button id="pc2PassOnlyBtn" type="button" class="pc2-pill-toggle ${extState.pcPassesOnly ? 'is-active' : ''}">Passes only</button>
                        </div>

                        <div class="pc2-selected-head">
                            <span class="pc2-sel-label">Selected pair</span>
                            <span class="pc2-sel-ratio">${selRatio.toFixed(2)}:1 · ${selPass ? 'Pass' : 'Fail'}</span>
                        </div>

                        <div class="pc2-preview-card" style="background:${selBg};color:${selFg};">
                            <div class="pc2-preview-word">Studio</div>
                            <div class="pc2-preview-sub">Read the fine print.</div>
                        </div>

                        <div class="pc2-sel-meta">
                            <button type="button" id="pc2SelFgBtn" class="pc2-sel-chip" title="Edit text color">
                                <span class="pc2-sel-dot" style="background:${selFg};"></span>
                                <span>${selFg}</span>
                            </button>
                            <button type="button" id="pc2SelBgBtn" class="pc2-sel-chip" title="Edit background color">
                                <span class="pc2-sel-dot" style="background:${selBg};"></span>
                                <span>${selBg}</span>
                            </button>
                            <button id="pc2InspectBtn" type="button" class="pc2-outline-pill pc2-inspect-btn">Inspect →</button>
                        </div>

                        <div class="pc2-cta-row">
                            <button id="pc2CopyJsonBtn" type="button" class="pc2-solid-btn">
                                ${PC_ICON_COPY}
                                <span>Copy JSON report</span>
                            </button>
                            <button id="pc2OpenPalBtn" type="button" class="pc2-outline-pill pc2-sim-btn">Open palette →</button>
                        </div>
                    </aside>

                    <div class="pc2-right">
                        <div class="pc2-matrix-meta">
                            <span>Text ↓ &nbsp; Background →</span>
                            <span>Choose a pair to inspect</span>
                        </div>

                        <div class="pc2-matrix-scroll">
                            <table class="pc2-matrix" aria-label="Foreground vs Background contrast matrix">
                                <thead>
                                    <tr>
                                        <th class="pc2-corner"></th>
                                        ${cols.map((bg) => `
                                            <th class="pc2-col-head">
                                                <span class="pc2-head-bar" style="background:${bg};"></span>
                                                <span class="pc2-head-hex">${bg.slice(1)}</span>
                                            </th>
                                        `).join('')}
                                    </tr>
                                </thead>
                                <tbody>
                                    ${cols.map((fg, rIdx) => `
                                        <tr>
                                            <th class="pc2-row-head">
                                                <span class="pc2-head-hex">${fg.slice(1)}</span>
                                                <span class="pc2-head-bar" style="background:${fg};"></span>
                                            </th>
                                            ${cols.map((bg, cIdx) => {
                                                if (rIdx === cIdx) {
                                                    return `<td class="pc2-td"><div class="pc2-cell-diag" aria-hidden="true"></div></td>`;
                                                }
                                                const ratio = contrastBetween(fg, bg);
                                                const pass = ratio >= lvl.ratio;
                                                const isSel = rIdx === extState.pcSelFg && cIdx === extState.pcSelBg;
                                                const dimmed = extState.pcPassesOnly && !pass;
                                                return `
                                                    <td class="pc2-td">
                                                        <button
                                                            type="button"
                                                            class="pc2-cell ${isSel ? 'is-selected' : ''} ${dimmed ? 'is-dimmed' : ''}"
                                                            data-pc2-cell="${rIdx}:${cIdx}"
                                                            aria-label="${fg} on ${bg}, contrast ${ratio.toFixed(2)}:1, ${pass ? 'Pass' : 'Fail'}"
                                                        >
                                                            <span class="pc2-cell-top" style="background:${bg};color:${fg};">Aa</span>
                                                            <span class="pc2-cell-foot">
                                                                <span aria-hidden="true">${pass ? '✓' : '×'}</span>
                                                                <span>${ratio.toFixed(2)}</span>
                                                            </span>
                                                        </button>
                                                    </td>
                                                `;
                                            }).join('')}
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                <!-- Strongest pairs -->
                <section class="pc2-section">
                    <h2 class="pc2-sec-title">Strongest pairs</h2>
                    <div class="pc2-strong-grid">
                        ${strongest.map((p) => `
                            <button type="button" class="pc2-strong-card" data-pc2-pick-pair="${p.fgIdx}:${p.bgIdx}">
                                <span class="pc2-strong-swatch" style="background:${p.bg};color:${p.fg};">The quick brown fox</span>
                                <span class="pc2-strong-meta">${p.fg} on ${p.bg} · ${p.ratio.toFixed(2)}:1</span>
                            </button>
                        `).join('')}
                    </div>
                </section>

                <!-- Suggested adjustments -->
                <section class="pc2-section">
                    <h2 class="pc2-sec-title">Suggested adjustments</h2>
                    <p class="pc2-sec-sub">Change one text color across your palette. Every pair updates with it.</p>

                    ${failing.length ? `
                        <div class="pc2-adj-grid">
                            ${failing.map((p) => `
                                <div class="pc2-adj-item">
                                    <span class="pc2-adj-label">${p.fg} on ${p.bg}</span>
                                    <button type="button" class="pc2-adj-btn" data-pc2-apply-fix="${p.fgIdx}:${p.fixHex}" title="Replace ${p.fg} with ${p.fixHex} across palette">
                                        <span class="pc2-adj-dot" style="background:${p.fixHex};"></span>
                                        <span>Use ${p.fixHex} · ${p.fixRatio.toFixed(2)}:1</span>
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="pc2-all-pass">All ${totalPairs} pairs pass ${lvl.label} contrast!</div>
                    `}
                </section>
            `;

            bindBack(mount, handlers);

            // Topbar Pin & Recent
            document.getElementById('pcPinTopBtn').addEventListener('click', () => {
                handlers.onTogglePin(makeBridge(selFg, state));
                renderAll();
            });
            const recentBtn = document.getElementById('pcRecentBtn');
            const recentPop = document.getElementById('pcRecentPop');
            recentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                recentOpen = !recentOpen;
                recentPop.classList.toggle('hidden', !recentOpen);
                recentBtn.setAttribute('aria-expanded', String(recentOpen));
            });
            const clearRecBtn = document.getElementById('pcClearRecentBtn');
            if (clearRecBtn) {
                clearRecBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    extState.pcRecent = [];
                    try { global.localStorage.removeItem(PC_RECENT_KEY); } catch (err) {}
                    renderAll();
                });
            }
            mount.querySelectorAll('[data-pc-recent]').forEach((b) => {
                b.addEventListener('click', () => {
                    const pal = extState.pcRecent[Number(b.dataset.pcRecent)];
                    if (!pal) return;
                    extState.pcColors = pal.slice();
                    extState.pcText = pal.join(', ');
                    extState.pcSelFg = 0;
                    extState.pcSelBg = Math.min(1, pal.length - 1);
                    recentOpen = false;
                    renderAll();
                });
            });
            mount.addEventListener('click', (e) => {
                if (recentOpen && !recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                    recentOpen = false;
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                }
            });

            // Level tabs
            mount.querySelectorAll('[data-pc2-lvl]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.pcLevel = b.dataset.pc2Lvl;
                    renderAll();
                });
            });

            // Textarea live parse
            const textarea = document.getElementById('pc2Textarea');
            textarea.addEventListener('change', () => {
                extState.pcText = textarea.value;
                const parsed = parseHexList(textarea.value);
                if (parsed.length >= 2) {
                    extState.pcColors = parsed;
                    extState.pcText = parsed.join(', ');
                    extState.pcSelFg = 0;
                    extState.pcSelBg = Math.min(2, parsed.length - 1);
                    savePcRecent(parsed);
                    renderAll();
                } else if (App.UI && App.UI.showToast) {
                    App.UI.showToast('Please enter at least 2 valid HEX colors', true);
                }
            });

            // Examples
            mount.querySelectorAll('[data-pc2-ex]').forEach((b) => {
                b.addEventListener('click', () => {
                    const pal = PC_EXAMPLES[Number(b.dataset.pc2Ex)];
                    if (!pal) return;
                    extState.pcColors = pal.slice();
                    extState.pcText = pal.join(', ');
                    extState.pcSelFg = 0;
                    extState.pcSelBg = 2;
                    savePcRecent(extState.pcColors);
                    renderAll();
                });
            });

            // Passes only toggle
            document.getElementById('pc2PassOnlyBtn').addEventListener('click', () => {
                extState.pcPassesOnly = !extState.pcPassesOnly;
                renderAll();
            });

            // Select cells & strongest pairs
            const selectPair = (str) => {
                const [fi, bi] = String(str).split(':').map(Number);
                if (!Number.isNaN(fi) && !Number.isNaN(bi) && fi !== bi) {
                    extState.pcSelFg = fi;
                    extState.pcSelBg = bi;
                    renderAll();
                }
            };
            mount.querySelectorAll('[data-pc2-cell]').forEach((b) => {
                b.addEventListener('click', () => selectPair(b.dataset.pc2Cell));
            });
            mount.querySelectorAll('[data-pc2-pick-pair]').forEach((b) => {
                b.addEventListener('click', () => {
                    selectPair(b.dataset.pc2PickPair);
                    mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            });

            // Edit selected fg / bg using custom openColorPopover
            const fgBtn = document.getElementById('pc2SelFgBtn');
            fgBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(fgBtn, selFg, (hx) => {
                    const up = hx.toUpperCase();
                    extState.pcColors[extState.pcSelFg] = up;
                    extState.pcText = extState.pcColors.join(', ');
                    const dot = fgBtn.querySelector('.pc2-sel-dot');
                    if (dot) dot.style.background = up;
                    renderAll();
                }, () => savePcRecent(extState.pcColors));
            });

            const bgBtn = document.getElementById('pc2SelBgBtn');
            bgBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(bgBtn, selBg, (hx) => {
                    const up = hx.toUpperCase();
                    extState.pcColors[extState.pcSelBg] = up;
                    extState.pcText = extState.pcColors.join(', ');
                    const dot = bgBtn.querySelector('.pc2-sel-dot');
                    if (dot) dot.style.background = up;
                    renderAll();
                }, () => savePcRecent(extState.pcColors));
            });

            // Suggested OKLCH adjustment buttons
            mount.querySelectorAll('[data-pc2-apply-fix]').forEach((b) => {
                b.addEventListener('click', () => {
                    const [idxStr, newHex] = String(b.dataset.pc2ApplyFix).split(':');
                    const idx = Number(idxStr);
                    if (!Number.isNaN(idx) && newHex) {
                        extState.pcColors[idx] = newHex.toUpperCase();
                        extState.pcText = extState.pcColors.join(', ');
                        savePcRecent(extState.pcColors);
                        if (App.UI && App.UI.showToast) App.UI.showToast(`Updated text color to ${newHex.toUpperCase()}`);
                        renderAll();
                    }
                });
            });

            // Inspect, Copy JSON report & Open palette
            document.getElementById('pc2InspectBtn').addEventListener('click', () => {
                handlers.onOpenTool('contrast', { fg: selFg.slice(1), bg: selBg.slice(1) });
            });
            document.getElementById('pc2CopyJsonBtn').addEventListener('click', () => {
                handlers.onCopy(jsonReport(), 'Contrast JSON');
            });
            document.getElementById('pc2OpenPalBtn').addEventListener('click', () => {
                handlers.onOpenTool('palette-gen', { colors: cols.map((c) => c.slice(1)).join(',') });
            });
        };

        renderAll();
    }

    // =========================================================================
    // 9. TAILWIND SCALE STUDIO (OKLCH 50-950 + LIVE UI PREVIEW + ROLES)
    // =========================================================================
    const TW_STOPS = [
        { step: 50,  L: 0.97, cScale: 0.32 },
        { step: 100, L: 0.93, cScale: 0.50 },
        { step: 200, L: 0.86, cScale: 1.00 },
        { step: 300, L: 0.77, cScale: 1.00 },
        { step: 400, L: 0.68, cScale: 1.00 },
        { step: 500, L: 0.64, cScale: 1.00 },
        { step: 600, L: 0.52, cScale: 1.00 },
        { step: 700, L: 0.43, cScale: 1.00 },
        { step: 800, L: 0.34, cScale: 1.00 },
        { step: 900, L: 0.27, cScale: 1.00 },
        { step: 950, L: 0.19, cScale: 0.55 }
    ];

    const TS_PRESETS = ['#2F6BFF', '#7C3AED', '#E12A7B', '#FF5517', '#00B57A'];

    const TS_ROLES = [
        { label: 'Subtle surface', step: 50 },
        { label: 'Border',         step: 200 },
        { label: 'Primary action', step: 600 },
        { label: 'Hover',          step: 700 },
        { label: 'Strong text',    step: 900 }
    ];

    const TS_CHECKLIST_LABELS = [
        'Design the color scale',
        'Test the interface',
        'Export the theme'
    ];

    const TS_ICON_COPY = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const TS_ICON_CHECK = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`;
    const TS_ICON_PIN = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`;
    const TS_ICON_RECENT = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
    const TS_ICON_SHUFFLE = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>`;
    const TS_ICON_MOON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>`;
    const TS_ICON_SUN = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
    const TS_ICON_CHEV_R = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>`;
    const TS_ICON_CHEV_D = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;

    function buildTailwindRibbonSvg() {
        const lines = [];
        for (let i = 0; i < 24; i++) {
            const t = i / 23;
            const y0 = -40 + t * 520;
            const cy1 = 420 - t * 380;
            const cx1 = 120 + t * 240;
            const cx2 = 420 - t * 140;
            const cy2 = -60 + t * 440;
            const xEnd = 740;
            const yEnd = 200 + t * 360 - 160;
            const op = (0.18 + Math.sin(t * Math.PI) * 0.34).toFixed(2);
            lines.push(`<path d="M -80 ${y0.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${xEnd} ${yEnd.toFixed(1)}" stroke="rgba(255,255,255,${op})" stroke-width="1.15" fill="none"/>`);
        }
        for (let j = 0; j < 18; j++) {
            const t = j / 17;
            const x0 = 60 + t * 360;
            const cx1 = 520 - t * 220;
            const cy1 = -40 + t * 240;
            const cx2 = 340 + t * 280;
            const cy2 = 460 - t * 180;
            const xEnd = 760;
            const yEnd = -40 + t * 480;
            const op = (0.14 + Math.sin(t * Math.PI) * 0.28).toFixed(2);
            lines.push(`<path d="M ${x0.toFixed(1)} -60 C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${xEnd} ${yEnd.toFixed(1)}" stroke="rgba(255,255,255,${op})" stroke-width="1.05" fill="none"/>`);
        }
        return `<svg class="ts-ribbon-svg" viewBox="0 0 680 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${lines.join('')}</svg>`;
    }

    const TS_RIBBON_SVG = buildTailwindRibbonSvg();

    function buildTailwindScale(baseHex) {
        const clean = normalizeHex(baseHex, '#FF5517');
        const ok = hexToOklch(clean);
        const baseC = clamp(ok.C, 0.008, 0.32);
        const H = Number(ok.H.toFixed(1));
        return TW_STOPS.map((s) => {
            const C = Number(clamp(baseC * s.cScale, 0, 0.32).toFixed(3));
            const hex = oklchToHex(s.L, C, H);
            return {
                step: s.step,
                hex,
                L: s.L,
                C,
                H,
                oklchCss: `oklch(${(s.L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`
            };
        });
    }

    function renderTailwindScale(mount, state, handlers) {
        let recentOpen = false;

        const renderAll = () => {
            const cleanHex = normalizeHex(extState.tsHex, '#FF5517');
            extState.tsHex = cleanHex;
            const tokenName = (extState.tsName || 'brand').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'brand';
            const stops = buildTailwindScale(cleanHex);
            const byStep = Object.fromEntries(stops.map((s) => [s.step, s]));

            const cssThemeCode = `@theme {\n${stops.map((s) => `  --color-${tokenName}-${s.step}: ${s.oklchCss};`).join('\n')}\n}`;
            const checkedCount = extState.tsChecklist.filter(Boolean).length;
            const progressPct = Math.round((checkedCount / 3) * 100);

            const rgb12 = CM.hex8ToRgb12(cleanHex);
            const isPinned = App.State && App.State.isPinned && App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);

            const cardBg = extState.tsPreviewDark ? '#141417' : '#FFFFFF';
            const cardInk = extState.tsPreviewDark ? '#FAFAFA' : '#09090B';
            const cardMuted = extState.tsPreviewDark ? '#A1A1AA' : '#52525B';
            const cardBorder = extState.tsPreviewDark ? 'rgba(255,255,255,0.12)' : 'rgba(9,9,11,0.08)';
            const pillBg = extState.tsPreviewDark ? byStep[900].hex : byStep[100].hex;
            const pillInk = extState.tsPreviewDark ? byStep[200].hex : byStep[700].hex;
            const trackBg = extState.tsPreviewDark ? 'rgba(255,255,255,0.12)' : byStep[100].hex;
            const barFill = extState.tsPreviewDark ? byStep[500].hex : byStep[600].hex;
            const chkActive = extState.tsPreviewDark ? byStep[500].hex : byStep[600].hex;
            const chkIdleBorder = extState.tsPreviewDark ? byStep[700].hex : byStep[200].hex;

            mount.innerHTML = `
                <div class="pk-topbar">
                    <nav class="pk-breadcrumb" aria-label="Breadcrumb">
                        <button type="button" class="pk-crumb-link" data-xt-back>
                            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M10 3.5L5.5 8 10 12.5"/>
                            </svg>
                            <span>All tools</span>
                        </button>
                        <span class="pk-crumb-sep" aria-hidden="true">/</span>
                        <span class="pk-crumb-current">Tailwind scale</span>
                    </nav>

                    <div class="pk-top-actions">
                        <button id="tsPinTopBtn" type="button" class="pk-top-btn ${isPinned ? 'is-active' : ''}" title="Pin base color">
                            ${TS_ICON_PIN}
                            <span>${isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>

                        <div class="pk-recent-menu-wrap">
                            <button id="tsRecentBtn" type="button" class="pk-top-btn" aria-expanded="${recentOpen}" aria-haspopup="true">
                                ${TS_ICON_RECENT}
                                <span>Recent</span>
                                ${TS_ICON_CHEV_D}
                            </button>
                            <div id="tsRecentPop" class="pk-recent-popover ${recentOpen ? '' : 'hidden'}" role="menu">
                                <div class="pk-recent-pop-head">
                                    <span>Recent base colors</span>
                                    <button id="tsClearRecentBtn" type="button" class="pk-pop-clear">Clear</button>
                                </div>
                                <div class="pk-recent-pop-list">
                                    ${(extState.tsRecent && extState.tsRecent.length)
                                        ? extState.tsRecent.map((hx) => `
                                            <button type="button" class="pk-pop-item" data-ts-recent="${hx}">
                                                <span class="pk-pop-swatch" style="background:${hx};"></span>
                                                <span class="pk-pop-hex">${hx}</span>
                                            </button>
                                        `).join('')
                                        : `<div class="pk-pop-empty">No recent colors yet.</div>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Hero Split Section -->
                <section class="ts2-hero">
                    <div class="ts2-hero-left">
                        <h1 class="ts2-title">Tailwind studio</h1>
                        <p class="ts2-sub">Generate a custom v4 scale in OKLCH.</p>

                        <div class="ts2-fields-row">
                            <div class="ts2-field">
                                <label for="tsHexInput" class="ts2-field-label">Base color</label>
                                <div class="ts2-input-pill">
                                    <button type="button" id="tsNativePick" class="ts2-swatch-pick" style="background:${cleanHex};" title="Pick base color" aria-label="Pick base color"></button>
                                    <input id="tsHexInput" type="text" class="ts2-text-input ts2-mono" value="${cleanHex}" spellcheck="false" autocomplete="off">
                                </div>
                            </div>

                            <div class="ts2-field">
                                <label for="tsNameInput" class="ts2-field-label">Token name</label>
                                <div class="ts2-input-pill">
                                    <input id="tsNameInput" type="text" class="ts2-text-input" value="${tokenName}" spellcheck="false" autocomplete="off" placeholder="brand">
                                </div>
                            </div>
                        </div>

                        <div class="ts2-presets-row">
                            ${TS_PRESETS.map((hx) => `
                                <button
                                    type="button"
                                    class="ts2-preset-dot ${hx === cleanHex ? 'is-active' : ''}"
                                    data-ts-preset="${hx}"
                                    style="background:${hx};"
                                    title="${hx}"
                                    aria-label="Use ${hx}"
                                ></button>
                            `).join('')}
                            <button id="tsRandBtn" type="button" class="ts2-shuffle-btn" title="Random color" aria-label="Random color">
                                ${TS_ICON_SHUFFLE}
                            </button>
                        </div>

                        <div class="ts2-cta-row">
                            <button id="tsCopyHeroBtn" type="button" class="ts2-btn-white">
                                ${TS_ICON_COPY}
                                <span>Copy CSS</span>
                            </button>
                            <button id="tsAllFamiliesBtn" type="button" class="ts2-btn-ghost">
                                <span>All families</span>
                                ${TS_ICON_CHEV_R}
                            </button>
                        </div>
                    </div>

                    <div class="ts2-hero-right" style="background:linear-gradient(135deg, ${byStep[500].hex} 0%, ${byStep[600].hex} 46%, ${byStep[800].hex} 100%);">
                        ${TS_RIBBON_SVG}
                        <div class="ts2-preview-card" style="background:${cardBg};color:${cardInk};border-color:${cardBorder};">
                            <div class="ts2-prev-head">
                                <span class="ts2-prev-badge" style="background:${pillBg};color:${pillInk};">UI preview</span>
                                <button id="tsPrevThemeBtn" type="button" class="ts2-prev-theme-btn" style="background:${extState.tsPreviewDark ? 'rgba(255,255,255,0.08)' : byStep[50].hex};color:${cardMuted};" title="Toggle preview theme" aria-label="Toggle UI preview theme">
                                    ${extState.tsPreviewDark ? TS_ICON_SUN : TS_ICON_MOON}
                                </button>
                            </div>
                            <div class="ts2-prev-title">Release checklist</div>
                            <div class="ts2-prev-progress">
                                <div class="ts2-prev-track" style="background:${trackBg};">
                                    <div class="ts2-prev-bar" style="width:${progressPct}%;background:${barFill};"></div>
                                </div>
                                <span class="ts2-prev-count" style="color:${cardMuted};">${checkedCount}/3</span>
                            </div>
                            <div class="ts2-prev-list">
                                ${TS_CHECKLIST_LABELS.map((lbl, idx) => {
                                    const on = Boolean(extState.tsChecklist[idx]);
                                    return `
                                        <button type="button" class="ts2-check-item" data-ts-chk="${idx}">
                                            <span class="ts2-checkbox ${on ? 'is-on' : ''}" style="${on ? `background:${chkActive};border-color:${chkActive};color:#FFFFFF;` : `background:transparent;border-color:${chkIdleBorder};`}">
                                                ${on ? TS_ICON_CHECK : ''}
                                            </span>
                                            <span class="ts2-check-label" style="color:${cardInk};">${lbl}</span>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 11-Stop Scale Strip -->
                <section class="ts2-scale-section">
                    <div class="ts2-scale-head">
                        <h2 class="ts2-scale-name">${tokenName}</h2>
                        <span class="ts2-scale-hint">Click to copy OKLCH</span>
                    </div>
                    <div class="ts2-scale-row">
                        ${stops.map((s) => `
                            <div class="ts2-stop-item">
                                <button
                                    type="button"
                                    class="ts2-stop-swatch"
                                    style="background:${s.hex};color:${getInk(s.hex)};"
                                    data-ts-copy-oklch="${s.oklchCss}"
                                    data-ts-step="${s.step}"
                                    title="Copy ${s.oklchCss}"
                                >
                                    <span class="ts2-stop-num">${s.step}</span>
                                </button>
                                <button type="button" class="ts2-stop-hex" data-ts-copy-hex="${s.hex}" title="Copy ${s.hex}">${s.hex}</button>
                            </div>
                        `).join('')}
                    </div>
                </section>

                <!-- Bottom 2-Column Theme Vars + Semantic Roles -->
                <section class="ts2-bottom-grid">
                    <div class="ts2-bottom-col">
                        <div class="ts2-bottom-head">
                            <h2 class="ts2-bottom-title">Tailwind v4 theme variables</h2>
                            <button id="tsCopyCodeBtn" type="button" class="ts2-btn-white ts2-btn-sm">
                                ${TS_ICON_COPY}
                                <span>Copy CSS</span>
                            </button>
                        </div>
                        <pre class="ts2-code-card">${cssThemeCode}</pre>
                    </div>

                    <div class="ts2-bottom-col">
                        <div class="ts2-bottom-head">
                            <h2 class="ts2-bottom-title">Suggested semantic roles</h2>
                        </div>
                        <div class="ts2-roles-list">
                            ${TS_ROLES.map((role) => {
                                const st = byStep[role.step];
                                const tok = `${tokenName}-${role.step}`;
                                const cssVar = `var(--color-${tok})`;
                                return `
                                    <div class="ts2-role-row">
                                        <span class="ts2-role-label">${role.label}</span>
                                        <button
                                            type="button"
                                            class="ts2-role-pill"
                                            style="background:${st.hex};color:${getInk(st.hex)};"
                                            data-ts-copy-var="${cssVar}"
                                            title="Copy ${cssVar}"
                                        >${tok}</button>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </section>
            `;

            bindBack(mount, handlers);

            document.getElementById('tsPinTopBtn').addEventListener('click', () => {
                handlers.onTogglePin(makeBridge(cleanHex, state));
                renderAll();
            });

            const recentBtn = document.getElementById('tsRecentBtn');
            const recentPop = document.getElementById('tsRecentPop');
            recentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                recentOpen = !recentOpen;
                recentPop.classList.toggle('hidden', !recentOpen);
                recentBtn.setAttribute('aria-expanded', String(recentOpen));
            });
            const clearRecBtn = document.getElementById('tsClearRecentBtn');
            if (clearRecBtn) {
                clearRecBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    extState.tsRecent = [];
                    try { global.localStorage.removeItem(TS_RECENT_KEY); } catch (err) {}
                    renderAll();
                });
            }
            mount.querySelectorAll('[data-ts-recent]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.tsHex = b.dataset.tsRecent;
                    recentOpen = false;
                    renderAll();
                });
            });

            mount.addEventListener('click', (e) => {
                if (recentOpen && !recentPop.contains(e.target) && !recentBtn.contains(e.target)) {
                    recentOpen = false;
                    recentPop.classList.add('hidden');
                    recentBtn.setAttribute('aria-expanded', 'false');
                }
            });

            const tsPickBtn = document.getElementById('tsNativePick');
            tsPickBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openCustomPicker(
                    tsPickBtn,
                    cleanHex,
                    (nextHex) => {
                        extState.tsHex = nextHex.toUpperCase();
                        renderAll();
                    },
                    (nextHex) => {
                        saveTsRecent(nextHex);
                    }
                );
            });
            document.getElementById('tsHexInput').addEventListener('change', (e) => {
                const next = normalizeHex(e.target.value, extState.tsHex);
                extState.tsHex = next;
                saveTsRecent(next);
                renderAll();
            });
            document.getElementById('tsNameInput').addEventListener('input', (e) => {
                extState.tsName = e.target.value;
                const cleanName = (extState.tsName || 'brand').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'brand';
                const nameEl = mount.querySelector('.ts2-scale-name');
                if (nameEl) nameEl.textContent = cleanName;
                const codeEl = mount.querySelector('.ts2-code-card');
                if (codeEl) codeEl.textContent = `@theme {\n${stops.map((s) => `  --color-${cleanName}-${s.step}: ${s.oklchCss};`).join('\n')}\n}`;
                mount.querySelectorAll('.ts2-role-pill').forEach((pill, i) => {
                    const step = TS_ROLES[i].step;
                    pill.textContent = `${cleanName}-${step}`;
                    pill.dataset.tsCopyVar = `var(--color-${cleanName}-${step})`;
                });
            });

            mount.querySelectorAll('[data-ts-preset]').forEach((b) => {
                b.addEventListener('click', () => {
                    extState.tsHex = b.dataset.tsPreset;
                    saveTsRecent(extState.tsHex);
                    renderAll();
                });
            });

            document.getElementById('tsRandBtn').addEventListener('click', () => {
                extState.tsHex = hslToHex(Math.floor(Math.random() * 360), 74 + Math.floor(Math.random() * 22), 48 + Math.floor(Math.random() * 14));
                saveTsRecent(extState.tsHex);
                renderAll();
            });

            document.getElementById('tsCopyHeroBtn').addEventListener('click', () => handlers.onCopy(cssThemeCode, 'Tailwind v4 CSS'));
            document.getElementById('tsCopyCodeBtn').addEventListener('click', () => handlers.onCopy(cssThemeCode, 'Tailwind v4 CSS'));
            document.getElementById('tsAllFamiliesBtn').addEventListener('click', () => {
                if (App.Routes && App.Routes.navigate) App.Routes.navigate('standards.html?tab=tailwind');
                else global.location.href = 'standards.html?tab=tailwind';
            });

            document.getElementById('tsPrevThemeBtn').addEventListener('click', () => {
                extState.tsPreviewDark = !extState.tsPreviewDark;
                renderAll();
            });

            mount.querySelectorAll('[data-ts-chk]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idx = Number(btn.dataset.tsChk);
                    extState.tsChecklist[idx] = !extState.tsChecklist[idx];
                    renderAll();
                });
            });

            mount.querySelectorAll('[data-ts-copy-oklch]').forEach((el) => {
                el.addEventListener('click', () => handlers.onCopy(el.dataset.tsCopyOklch, `${tokenName}-${el.dataset.tsStep} OKLCH`));
            });
            mount.querySelectorAll('[data-ts-copy-hex]').forEach((el) => {
                el.addEventListener('click', () => handlers.onCopy(el.dataset.tsCopyHex, 'HEX'));
            });
            mount.querySelectorAll('[data-ts-copy-var]').forEach((el) => {
                el.addEventListener('click', () => handlers.onCopy(el.dataset.tsCopyVar, 'CSS Var'));
            });
        };

        renderAll();
    }

    // =========================================================================
    // ROUTER / DISPATCHER FOR THE 9 NEW EXTENDED TOOLS
    // =========================================================================
    const EXTENDED_RENDERERS = {
        'color-wheel': renderColorWheel,
        'mesh-gradient': renderMeshGradient,
        'hue-test': renderHueTest,
        'chart-scales': renderChartScales,
        'css-filters': renderCssFilters,
        'color-names': renderColorNames,
        'palette-checker': renderPaletteChecker,
        'tailwind-scale': renderTailwindScale
    };

    function isExtendedTool(toolId) {
        return Boolean(EXTENDED_RENDERERS[toolId]);
    }

    function renderTool(toolId, mount, state, handlers) {
        const fn = EXTENDED_RENDERERS[toolId];
        if (!fn) return false;
        if (App.ToolsHub && App.ToolsHub.recordRecentTool) {
            App.ToolsHub.recordRecentTool(toolId);
        }
        fn(mount, state, handlers);
        return true;
    }

    function applyQueryParams(toolId, params) {
        if (!params || typeof params !== 'object') return;
        const hx = params.hex ? normalizeHex(params.hex, null) : null;
        if (!hx) return;
        if (toolId === 'color-wheel') extState.wheelHex = hx;
        if (toolId === 'mesh-gradient') extState.meshPoints[0].color = hx;
        if (toolId === 'chart-scales') extState.csEnd = hx;
        if (toolId === 'css-filters') extState.cfHex = hx;
        if (toolId === 'color-names') extState.cnHex = hx;
        if (toolId === 'palette-checker') {
            extState.pcColors[Math.min(2, Math.max(0, extState.pcColors.length - 1))] = hx;
            extState.pcText = extState.pcColors.join(', ');
        }
        if (toolId === 'tailwind-scale') extState.tsHex = hx;
    }

    App.ToolsExtended = {
        isExtendedTool,
        renderTool,
        applyQueryParams
    };
})(window);
