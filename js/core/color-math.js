(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { MAX_INDEX, BIT_DEPTH_PROFILES, COLOR_FAMILIES, NAMED_COLORS } = App.Constants;

    /** Get bit-depth profile (6, 8, 10, or 12 bits per channel) */
    function getBitProfile(bits) {
        return BIT_DEPTH_PROFILES[bits] || BIT_DEPTH_PROFILES[8];
    }

    /**
     * Automatically detect supported bits per channel (bpc) on the current display
     * combining CSS Media Queries (min-color) + screen.colorDepth + color-gamut + HDR
     */
    function detectDisplayBitDepth() {
        const mm = (q) => {
            try {
                return Boolean(global.matchMedia && global.matchMedia(q).matches);
            } catch (err) {
                return false;
            }
        };

        const rawColorDepth =
            global.screen && typeof global.screen.colorDepth === 'number'
                ? global.screen.colorDepth
                : 24;

        let bits = 8;
        if (mm('(min-color: 12)') || rawColorDepth >= 36) {
            bits = 12;
        } else if (mm('(min-color: 10)') || rawColorDepth >= 30) {
            bits = 10;
        } else if (mm('(min-color: 8)') || rawColorDepth >= 24) {
            bits = 8;
        } else {
            bits = 6;
        }

        let gamut = 'sRGB';
        if (mm('(color-gamut: rec2020)')) gamut = 'Rec.2020';
        else if (mm('(color-gamut: p3)')) gamut = 'Display P3';

        const isHdr = mm('(dynamic-range: high)');
        const totalBitLabel = bits * 3;
        const summary = `Current display: ${bits}-bit/channel (${totalBitLabel}-bit · ${gamut}${isHdr ? ' · HDR' : ''})`;

        return { bits, screenColorDepth: rawColorDepth, gamut, isHdr, summary };
    }

    /** Quantize a 12-bit channel (0..4095) to the target bit depth */
    function quantizeChannel12(val12, bits) {
        const { maxVal } = getBitProfile(bits);
        const clamped12 = Math.min(4095, Math.max(0, Math.round(val12)));
        const valB = Math.round((clamped12 * maxVal) / 4095);
        const quantized12 = Math.round((valB * 4095) / maxVal);
        return { valB, quantized12, maxVal };
    }

    function rgbBitToBigInt(rB, gB, bB, bits) {
        const shift = BigInt(getBitProfile(bits).bits);
        return (BigInt(rB) << (shift * 2n)) | (BigInt(gB) << shift) | BigInt(bB);
    }

    function bigIntToRgbBit(idx, bits) {
        const profile = getBitProfile(bits);
        const shift = BigInt(profile.bits);
        const mask = BigInt(profile.maxVal);
        const maxIdx = profile.totalColors - 1n;
        const clamped = idx < 0n ? 0n : (idx > maxIdx ? maxIdx : idx);
        return {
            rB: Number((clamped >> (shift * 2n)) & mask),
            gB: Number((clamped >> shift) & mask),
            bB: Number(clamped & mask)
        };
    }

    /** Strip diacritics and lowercase text for forgiving search matching */
    function normalizeText(str) {
        return String(str || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/\s+/g, ' ');
    }

    function rgb12ToBigInt(r12, g12, b12) {
        return (BigInt(r12) << 24n) | (BigInt(g12) << 12n) | BigInt(b12);
    }

    function bigIntToRgb12(idx) {
        const clamped = idx < 0n ? 0n : (idx > MAX_INDEX ? MAX_INDEX : idx);
        return {
            r12: Number((clamped >> 24n) & 4095n),
            g12: Number((clamped >> 12n) & 4095n),
            b12: Number(clamped & 4095n)
        };
    }

    function formatBigInt(n) {
        return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function hex8ToRgb12(hexStr) {
        const clean = hexStr.replace(/^#/, '');
        const r8 = parseInt(clean.slice(0, 2), 16);
        const g8 = parseInt(clean.slice(2, 4), 16);
        const b8 = parseInt(clean.slice(4, 6), 16);
        return {
            r12: Math.round((r8 * 4095) / 255),
            g12: Math.round((g8 * 4095) / 255),
            b12: Math.round((b8 * 4095) / 255)
        };
    }

    /** Convert HSL (0..360, 0..1, 0..1) -> 12-bit RGB (0..4095) */
    function hslToRgb12(h, s, l) {
        const hue = ((h % 360) + 360) % 360;
        const sat = Math.min(1, Math.max(0, s));
        const lig = Math.min(1, Math.max(0, l));
        const c = (1 - Math.abs(2 * lig - 1)) * sat;
        const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
        const m = lig - c / 2;

        let r = 0, g = 0, b = 0;
        if (hue < 60)       { r = c; g = x; b = 0; }
        else if (hue < 120) { r = x; g = c; b = 0; }
        else if (hue < 180) { r = 0; g = c; b = x; }
        else if (hue < 240) { r = 0; g = x; b = c; }
        else if (hue < 300) { r = x; g = 0; b = c; }
        else                { r = c; g = 0; b = x; }

        return {
            r12: Math.min(4095, Math.max(0, Math.round((r + m) * 4095))),
            g12: Math.min(4095, Math.max(0, Math.round((g + m) * 4095))),
            b12: Math.min(4095, Math.max(0, Math.round((b + m) * 4095)))
        };
    }

    /** Convert 12-bit RGB -> HSL (h: 0..360, s: 0..1, l: 0..1) */
    function rgb12ToHsl(r12, g12, b12) {
        const r = r12 / 4095;
        const g = g12 / 4095;
        const b = b12 / 4095;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const d = max - min;
        const l = (max + min) / 2;

        let h = 0;
        let s = 0;
        if (d !== 0) {
            s = d / (1 - Math.abs(2 * l - 1));
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) * 60; break;
                case g: h = ((b - r) / d + 2) * 60; break;
                case b: h = ((r - g) / d + 4) * 60; break;
            }
        }
        return { h, s, l };
    }

    /** sRGB (0..1) -> Linear RGB */
    function srgbToLinear(v) {
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }

    /** sRGB (0..1) -> CIELAB (D65) */
    function srgbToLab(r, g, b) {
        const rl = srgbToLinear(r);
        const gl = srgbToLinear(g);
        const bl = srgbToLinear(b);

        const X = 0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl;
        const Y = 0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl;
        const Z = 0.0193339 * rl + 0.1191920 * gl + 0.9503041 * bl;

        const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
        const fx = f(X / 0.95047);
        const fy = f(Y / 1.00000);
        const fz = f(Z / 1.08883);

        return {
            L: 116 * fy - 16,
            a: 500 * (fx - fy),
            b: 200 * (fy - fz)
        };
    }

    /** Rate print gamut shift using plain, designer-friendly labels */
    function getPrintStatus(deltaE) {
        if (deltaE < 4.5) {
            return {
                level: 'ok',
                badgeClass: 'gamut-ok',
                dotClass: 'dot-ok',
                label: 'Accurate print ✓',
                description: 'Printed color closely matches what you see on screen.'
            };
        }
        if (deltaE < 11) {
            return {
                level: 'warn',
                badgeClass: 'gamut-warn',
                dotClass: 'dot-warn',
                label: 'Slight print shift',
                description: 'Hue shifts slightly due to 4-color CMYK ink mixing.'
            };
        }
        return {
            level: 'out',
            badgeClass: 'gamut-out',
            dotClass: 'dot-out',
            label: 'Softer in print',
            description: 'Screen color is very vivid (outside CMYK gamut); print will appear softer.'
        };
    }

    /**
     * Compute full color metrics, simulated CMYK Process output & ΔE shift
     * Automatically quantized to the active bit depth (6 / 8 / 10 / 12-bit)
     */
    function computeBridgeColor(r12, g12, b12, codeBase, paper, activeBits) {
        const activePaper = paper || 'U';
        const profile = getBitProfile(activeBits || 12);
        const bits = profile.bits;

        const qR = quantizeChannel12(r12, bits);
        const qG = quantizeChannel12(g12, bits);
        const qB = quantizeChannel12(b12, bits);

        const qr12 = qR.quantized12;
        const qg12 = qG.quantized12;
        const qb12 = qB.quantized12;

        const rn = qR.valB / profile.maxVal;
        const gn = qG.valB / profile.maxVal;
        const bn = qB.valB / profile.maxVal;

        const r8 = Math.round(rn * 255);
        const g8 = Math.round(gn * 255);
        const b8 = Math.round(bn * 255);

        const hex12 = '#' +
            qr12.toString(16).padStart(3, '0').toUpperCase() +
            qg12.toString(16).padStart(3, '0').toUpperCase() +
            qb12.toString(16).padStart(3, '0').toUpperCase();

        const hex8 = '#' +
            r8.toString(16).padStart(2, '0').toUpperCase() +
            g8.toString(16).padStart(2, '0').toUpperCase() +
            b8.toString(16).padStart(2, '0').toUpperCase();

        const hexActive = bits <= 8
            ? hex8
            : ('#' +
                qR.valB.toString(16).padStart(3, '0').toUpperCase() +
                qG.valB.toString(16).padStart(3, '0').toUpperCase() +
                qB.valB.toString(16).padStart(3, '0').toUpperCase());

        const cssSrgb12 = `color(srgb ${rn.toFixed(4)} ${gn.toFixed(4)} ${bn.toFixed(4)})`;

        // 1. Convert to CMYK (with GCR balancing for Uncoated paper)
        const maxC = Math.max(rn, gn, bn);
        const kRaw = 1 - maxC;
        let cRaw = 0, mRaw = 0, yRaw = 0;
        if (kRaw < 0.999) {
            cRaw = (1 - rn - kRaw) / (1 - kRaw);
            mRaw = (1 - gn - kRaw) / (1 - kRaw);
            yRaw = (1 - bn - kRaw) / (1 - kRaw);
        }

        const isUncoated = activePaper === 'U';
        const cPct = Math.round(Math.min(100, Math.max(0, cRaw * 100)));
        const mPct = Math.round(Math.min(100, Math.max(0, mRaw * 100)));
        const yPct = Math.round(Math.min(100, Math.max(0, yRaw * 100)));
        const kPct = Math.round(Math.min(100, Math.max(0, (isUncoated ? kRaw * 0.96 : kRaw) * 100)));

        // 2. Simulate physical CMYK ink output on paper (ink impurities + dot-gain + paper white)
        const c = cPct / 100;
        const m = mPct / 100;
        const y = yPct / 100;
        const k = kPct / 100;

        const dotGain = isUncoated ? 0.14 : 0.06;
        const dg = (v) => Math.min(1, v + dotGain * v * (1 - v));
        const cd = dg(c), md = dg(m), yd = dg(y), kd = dg(k);

        let pr = (1 - cd * 0.92) * (1 - md * 0.10) * (1 - yd * 0.04) * (1 - kd * (isUncoated ? 0.84 : 0.94));
        let pg = (1 - cd * 0.24) * (1 - md * 0.86) * (1 - yd * 0.08) * (1 - kd * (isUncoated ? 0.84 : 0.94));
        let pb = (1 - cd * 0.10) * (1 - md * 0.36) * (1 - yd * 0.88) * (1 - kd * (isUncoated ? 0.85 : 0.94));

        if (isUncoated) {
            const blackLift = 0.085;
            pr = blackLift + pr * (0.975 - blackLift);
            pg = blackLift + pg * (0.968 - blackLift);
            pb = (blackLift * 0.92) + pb * (0.945 - blackLift * 0.92);
        } else {
            const blackLift = 0.025;
            pr = blackLift + pr * (0.995 - blackLift);
            pg = blackLift + pg * (0.995 - blackLift);
            pb = blackLift + pb * (0.990 - blackLift);
        }

        pr = Math.min(1, Math.max(0, pr));
        pg = Math.min(1, Math.max(0, pg));
        pb = Math.min(1, Math.max(0, pb));

        const pr8 = Math.round(pr * 255);
        const pg8 = Math.round(pg * 255);
        const pb8 = Math.round(pb * 255);
        const printHex = '#' +
            pr8.toString(16).padStart(2, '0').toUpperCase() +
            pg8.toString(16).padStart(2, '0').toUpperCase() +
            pb8.toString(16).padStart(2, '0').toUpperCase();

        // 3. Perceptual difference ΔE (CIELAB)
        const labSolid = srgbToLab(rn, gn, bn);
        const labPrint = srgbToLab(pr, pg, pb);
        const deltaE = Math.sqrt(
            Math.pow(labSolid.L - labPrint.L, 2) +
            Math.pow(labSolid.a - labPrint.a, 2) +
            Math.pow(labSolid.b - labPrint.b, 2)
        );

        const bigIntIndex = rgb12ToBigInt(qr12, qg12, qb12);
        const bitIndex = rgbBitToBigInt(qR.valB, qG.valB, qB.valB, bits);
        const printStatus = getPrintStatus(deltaE);

        return {
            bits,
            maxVal: profile.maxVal,
            rB: qR.valB,
            gB: qG.valB,
            bB: qB.valB,
            r12: qr12,
            g12: qg12,
            b12: qb12,
            r8, g8, b8,
            rn, gn, bn,
            hex12,
            hex8,
            hexActive,
            cssSrgb12,
            printHex,
            cPct, mPct, yPct, kPct,
            labSolid,
            deltaE,
            printStatus,
            bigIntIndex,
            bitIndex,
            codeBase: codeBase || `12B-${Number(bitIndex % 9000n) + 1000}`
        };
    }

    /** Calculate WCAG 2.1 contrast ratio against white and dark text */
    function getRelativeLuminance(r, g, b) {
        return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
    }

    function calcContrastRatio(lum1, lum2) {
        const lighter = Math.max(lum1, lum2);
        const darker = Math.min(lum1, lum2);
        return (lighter + 0.05) / (darker + 0.05);
    }

    function evaluateContrast(ratio) {
        if (ratio >= 7) return { ratio, grade: 'Excellent (AAA)', pass: true };
        if (ratio >= 4.5) return { ratio, grade: 'Readable (AA)', pass: true };
        if (ratio >= 3) return { ratio, grade: 'Large text only', pass: false };
        return { ratio, grade: 'Low contrast', pass: false };
    }

    function getTextContrastInfo(rn, gn, bn) {
        const bgLum = getRelativeLuminance(rn, gn, bn);
        const whiteRatio = calcContrastRatio(bgLum, 1.0);
        const blackRatio = calcContrastRatio(bgLum, 0.008); // Soft dark slate #0F172A
        return {
            white: evaluateContrast(whiteRatio),
            black: evaluateContrast(blackRatio)
        };
    }

    /** Generate 4 color harmony suggestions from any base color */
    function generateHarmonies(r12, g12, b12, paper, activeBits) {
        const { h, s, l } = rgb12ToHsl(r12, g12, b12);
        const safeSat = Math.max(0.18, s);

        const makeColor = (nh, ns, nl) => {
            const rgb = hslToRgb12(nh, ns, nl);
            return computeBridgeColor(rgb.r12, rgb.g12, rgb.b12, null, paper, activeBits);
        };

        return [
            {
                title: 'Complementary',
                colors: [
                    makeColor(h + 180, safeSat, l),
                    makeColor(h + 180, Math.max(0.15, safeSat * 0.65), Math.min(0.86, l + 0.16))
                ]
            },
            {
                title: 'Analogous',
                colors: [
                    makeColor(h - 28, safeSat, l),
                    makeColor(h + 28, safeSat, l)
                ]
            },
            {
                title: 'Triadic',
                colors: [
                    makeColor(h + 120, safeSat, l),
                    makeColor(h + 240, safeSat, l)
                ]
            },
            {
                title: 'Monochromatic',
                colors: [
                    makeColor(h, Math.max(0.1, s * 0.85), Math.min(0.92, l + 0.22)),
                    makeColor(h, Math.min(1, s * 1.05), Math.max(0.14, l - 0.22))
                ]
            }
        ];
    }

    /** Find the closest color family for an HSL value */
    function findClosestFamilyId(h, s) {
        if (s < 0.12) return 'neutral';
        const hue = ((h % 360) + 360) % 360;
        let bestId = 'green';
        let bestDist = 360;

        COLOR_FAMILIES.forEach((fam) => {
            if (fam.isNeutral) return;
            const center = (fam.hStart + fam.hSpan / 2) % 360;
            const diff = Math.abs(hue - center);
            const dist = Math.min(diff, 360 - diff);
            if (dist < bestDist) {
                bestDist = dist;
                bestId = fam.id;
            }
        });

        return bestId;
    }

    /**
     * Parse user-friendly search queries:
     * Supports English color names, 3/6/9-char #HEX, rgb(r,g,b), rgb12(r,g,b)
     */
    function parseColorInput(rawText) {
        const trimmed = String(rawText || '').trim();
        if (!trimmed) return null;

        // 1. 9-character HEX (#RRRGGGBBB)
        const hex9 = trimmed.replace(/^#/, '');
        if (/^[0-9a-fA-F]{9}$/.test(hex9)) {
            return {
                type: 'rgb12',
                r12: parseInt(hex9.slice(0, 3), 16),
                g12: parseInt(hex9.slice(3, 6), 16),
                b12: parseInt(hex9.slice(6, 9), 16),
                label: `#${hex9.toUpperCase()}`
            };
        }

        // 2. 6-character HEX (#RRGGBB)
        if (/^[0-9a-fA-F]{6}$/.test(hex9)) {
            const rgb = hex8ToRgb12(hex9);
            return { type: 'rgb12', ...rgb, label: `#${hex9.toUpperCase()}` };
        }

        // 3. 3-character HEX (#RGB)
        if (/^[0-9a-fA-F]{3}$/.test(hex9)) {
            const full = hex9.split('').map((ch) => ch + ch).join('');
            const rgb = hex8ToRgb12(full);
            return { type: 'rgb12', ...rgb, label: `#${full.toUpperCase()}` };
        }

        // 4. rgb12(r, g, b)
        const rgb12Match = trimmed.match(/^rgb12\s*\(\s*(\d{1,4})\s*[,\s]\s*(\d{1,4})\s*[,\s]\s*(\d{1,4})\s*\)$/i);
        if (rgb12Match) {
            return {
                type: 'rgb12',
                r12: Math.min(4095, parseInt(rgb12Match[1], 10)),
                g12: Math.min(4095, parseInt(rgb12Match[2], 10)),
                b12: Math.min(4095, parseInt(rgb12Match[3], 10)),
                label: `RGB12(${rgb12Match[1]}, ${rgb12Match[2]}, ${rgb12Match[3]})`
            };
        }

        // 5. rgb(r, g, b) or r, g, b (0..255)
        const rgb8Match = trimmed.match(/^(?:rgb\s*\()?\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)?$/i);
        if (rgb8Match) {
            const r8 = Math.min(255, parseInt(rgb8Match[1], 10));
            const g8 = Math.min(255, parseInt(rgb8Match[2], 10));
            const b8 = Math.min(255, parseInt(rgb8Match[3], 10));
            return {
                type: 'rgb12',
                r12: Math.round((r8 * 4095) / 255),
                g12: Math.round((g8 * 4095) / 255),
                b12: Math.round((b8 * 4095) / 255),
                label: `rgb(${r8}, ${g8}, ${b8})`
            };
        }

        const norm = normalizeText(trimmed);

        // 6. Common named color keywords (pastel pink, mint, olive, beige, etc.)
        for (const preset of NAMED_COLORS) {
            if (preset.keywords.some((kw) => norm === kw || norm.includes(kw))) {
                const rgb = hex8ToRgb12(preset.hex);
                return { type: 'rgb12', ...rgb, label: preset.label };
            }
        }

        // 7. 13 main color family names (exact match first, then partial)
        for (const fam of COLOR_FAMILIES) {
            const famNameNorm = normalizeText(fam.name);
            if (norm === famNameNorm || fam.aliases.includes(norm)) {
                return { type: 'family', familyId: fam.id, name: fam.name };
            }
        }
        for (const fam of COLOR_FAMILIES) {
            const famNameNorm = normalizeText(fam.name);
            if (
                famNameNorm.includes(norm) ||
                norm.includes(famNameNorm) ||
                fam.aliases.some((alias) => norm.includes(alias) || alias.includes(norm))
            ) {
                return { type: 'family', familyId: fam.id, name: fam.name };
            }
        }

        return null;
    }

    /** Linear RGB (0..1) -> sRGB (0..1) */
    function linearToSrgb(v) {
        const c = Math.min(1, Math.max(0, v));
        return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    }

    /** sRGB (0..1) -> OKLCH (L: 0..1, C: 0..0.4, H: 0..360) */
    function srgbToOklch(r, g, b) {
        const rl = srgbToLinear(r);
        const gl = srgbToLinear(g);
        const bl = srgbToLinear(b);

        const l = 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl;
        const m = 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl;
        const s = 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl;

        const l_ = Math.cbrt(Math.max(0, l));
        const m_ = Math.cbrt(Math.max(0, m));
        const s_ = Math.cbrt(Math.max(0, s));

        const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
        const a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
        const bVal = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

        const C = Math.sqrt(a * a + bVal * bVal);
        let H = Math.atan2(bVal, a) * (180 / Math.PI);
        if (H < 0) H += 360;
        if (C < 0.0001) H = 0;

        return { L, C, H };
    }

    /** OKLCH -> sRGB (0..1, clamped to sRGB gamut) */
    function oklchToSrgb(L, C, H) {
        const rad = (H * Math.PI) / 180;
        const a = C * Math.cos(rad);
        const b = C * Math.sin(rad);

        const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
        const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
        const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

        const l = l_ * l_ * l_;
        const m = m_ * m_ * m_;
        const s = s_ * s_ * s_;

        const rl = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
        const gl = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
        const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

        const outOfGamut = rl < -0.001 || rl > 1.001 || gl < -0.001 || gl > 1.001 || bl < -0.001 || bl > 1.001;
        return {
            r: linearToSrgb(rl),
            g: linearToSrgb(gl),
            b: linearToSrgb(bl),
            outOfGamut
        };
    }

    function hexToRgb8(hexStr) {
        let clean = String(hexStr || '').trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
            clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
        }
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16)
        };
    }

    function rgb8ToHex(r, g, b) {
        const cl = (v) => Math.min(255, Math.max(0, Math.round(v)));
        return '#' +
            cl(r).toString(16).padStart(2, '0').toUpperCase() +
            cl(g).toString(16).padStart(2, '0').toUpperCase() +
            cl(b).toString(16).padStart(2, '0').toUpperCase();
    }

    /** Convert 8-bit RGB (0..255) to standard digital CMYK (0..100%) */
    function rgb8ToCmyk(r8, g8, b8) {
        const r = Math.min(255, Math.max(0, r8)) / 255;
        const g = Math.min(255, Math.max(0, g8)) / 255;
        const b = Math.min(255, Math.max(0, b8)) / 255;
        const k = 1 - Math.max(r, g, b);
        if (k >= 0.9999) return { c: 0, m: 0, y: 0, k: 100 };
        const c = (1 - r - k) / (1 - k);
        const m = (1 - g - k) / (1 - k);
        const y = (1 - b - k) / (1 - k);
        return {
            c: Math.round(c * 100),
            m: Math.round(m * 100),
            y: Math.round(y * 100),
            k: Math.round(k * 100)
        };
    }

    function cmykToRgb8(cPct, mPct, yPct, kPct) {
        const c = Math.min(100, Math.max(0, cPct)) / 100;
        const m = Math.min(100, Math.max(0, mPct)) / 100;
        const y = Math.min(100, Math.max(0, yPct)) / 100;
        const k = Math.min(100, Math.max(0, kPct)) / 100;
        return {
            r: Math.round(255 * (1 - c) * (1 - k)),
            g: Math.round(255 * (1 - m) * (1 - k)),
            b: Math.round(255 * (1 - y) * (1 - k))
        };
    }

    function hsvToRgb8(h, s, v) {
        const hue = ((h % 360) + 360) % 360;
        const sat = Math.min(1, Math.max(0, s));
        const val = Math.min(1, Math.max(0, v));
        const c = val * sat;
        const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
        const m = val - c;
        let r = 0, g = 0, b = 0;
        if (hue < 60) { r = c; g = x; }
        else if (hue < 120) { r = x; g = c; }
        else if (hue < 180) { g = c; b = x; }
        else if (hue < 240) { g = x; b = c; }
        else if (hue < 300) { r = x; b = c; }
        else { r = c; b = x; }
        return {
            r: Math.round((r + m) * 255),
            g: Math.round((g + m) * 255),
            b: Math.round((b + m) * 255)
        };
    }

    function rgb8ToHsv(r, g, b) {
        const rn = r / 255, gn = g / 255, bn = b / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const d = max - min;
        let h = 0;
        if (d !== 0) {
            if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
            else if (max === gn) h = ((bn - rn) / d + 2) * 60;
            else h = ((rn - gn) / d + 4) * 60;
        }
        const s = max === 0 ? 0 : d / max;
        return { h, s, v: max };
    }

    function applySolidBg(el, cData) {
        el.style.backgroundColor = cData.hex8;
        if (global.CSS && global.CSS.supports('color', 'color(srgb 0.5 0.5 0.5)')) {
            el.style.backgroundColor = cData.cssSrgb12;
        }
    }

    App.ColorMath = {
        getBitProfile,
        detectDisplayBitDepth,
        quantizeChannel12,
        rgbBitToBigInt,
        bigIntToRgbBit,
        normalizeText,
        rgb12ToBigInt,
        bigIntToRgb12,
        formatBigInt,
        hex8ToRgb12,
        hslToRgb12,
        rgb12ToHsl,
        srgbToLab,
        linearToSrgb,
        srgbToOklch,
        oklchToSrgb,
        hexToRgb8,
        rgb8ToHex,
        rgb8ToCmyk,
        cmykToRgb8,
        hsvToRgb8,
        rgb8ToHsv,
        getRelativeLuminance,
        calcContrastRatio,
        evaluateContrast,
        getPrintStatus,
        computeBridgeColor,
        getTextContrastInfo,
        generateHarmonies,
        findClosestFamilyId,
        parseColorInput,
        applySolidBg
    };
})(window);
