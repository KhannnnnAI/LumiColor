(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const {
        ROWS_PER_STRIP,
        STRIPS_PER_SPREAD,
        COLOR_FAMILIES
    } = App.Constants;
    const {
        getBitProfile,
        hslToRgb12,
        bigIntToRgbBit,
        formatBigInt,
        computeBridgeColor
    } = App.ColorMath;

    function getTotalLinearPages(stepBigInt, activeBits) {
        const profile = getBitProfile(activeBits || App.State.getActiveBits());
        const span = BigInt(ROWS_PER_STRIP) * stepBigInt;
        return (profile.totalColors + span - 1n) / span;
    }

    /** Tạo 1 lá gồm 7 hàng màu theo chế độ Nhóm màu phổ biến (lượng tử hóa theo số bit đang dùng) */
    function generateFamilyStrip(pageNum, state) {
        const fam = COLOR_FAMILIES.find((f) => f.id === state.familyId) || COLOR_FAMILIES[4];
        const activeBits = App.State.getActiveBits();
        const relPage = pageNum - fam.defaultPage;
        const rows = [];
        const lightnessSteps = [0.78, 0.67, 0.56, 0.46, 0.37, 0.29, 0.22];

        let hue;
        let sat;
        if (fam.isNeutral) {
            hue = (((pageNum * 27) % 360) + 360) % 360;
            sat = Math.min(0.18, Math.max(0, (pageNum % 6) * 0.03 * (state.familySat / 72)));
        } else {
            const hueProgress = (((relPage * 0.18) % 1) + 1) % 1;
            hue = (fam.hStart + hueProgress * fam.hSpan + state.familyOffset * 0.6) % 360;
            const satWave = [0.92, 1.0, 0.84, 0.68][((pageNum % 4) + 4) % 4];
            sat = Math.min(0.98, Math.max(0.12, (state.familySat / 100) * satWave));
        }

        const baseNum = 1000 + ((pageNum * 47) % 8500);

        for (let i = 0; i < ROWS_PER_STRIP; i++) {
            const lShift = ((pageNum % 4) + 4) % 4 === 3 ? 0.07 : 0;
            const l = Math.min(0.93, Math.max(0.12, lightnessSteps[i] + lShift));
            const { r12, g12, b12 } = hslToRgb12(hue, sat, l);
            const codeBase = `${activeBits}B-${baseNum + i}`;
            rows.push(computeBridgeColor(r12, g12, b12, codeBase, state.paper, activeBits));
        }

        return {
            pageLabel: `${state.paper} ${pageNum}`,
            rows
        };
    }

    /** Tạo 1 lá gồm 7 hàng màu theo chế độ Pha màu tự do (giới hạn đúng theo số bit đang dùng) */
    function generateLinearStrip(pageBigInt, state) {
        const activeBits = App.State.getActiveBits();
        const profile = getBitProfile(activeBits);
        const maxIndex = profile.totalColors - 1n;
        const rows = [];
        const startSlot = (pageBigInt - 1n) * BigInt(ROWS_PER_STRIP);

        for (let i = 0n; i < BigInt(ROWS_PER_STRIP); i++) {
            const idx = state.linOffset + (startSlot + i) * state.linStep;
            const clamped = idx > maxIndex ? maxIndex : idx;
            const { rB, gB, bB } = bigIntToRgbBit(clamped, activeBits);
            const r12 = Math.round((rB * 4095) / profile.maxVal);
            const g12 = Math.round((gB * 4095) / profile.maxVal);
            const b12 = Math.round((bB * 4095) / profile.maxVal);
            const shortCode = `${activeBits}B-${(clamped % 99999n).toString().padStart(5, '0')}`;
            rows.push(computeBridgeColor(r12, g12, b12, shortCode, state.paper, activeBits));
        }

        return {
            pageLabel: `${state.paper} ${formatBigInt(pageBigInt)}`,
            rows
        };
    }

    function getCurrentSpreadStrips(state) {
        const strips = [];
        for (let s = 0; s < STRIPS_PER_SPREAD; s++) {
            strips.push(
                state.mode === 'family'
                    ? generateFamilyStrip(state.familyPage + s, state)
                    : generateLinearStrip(state.linPage + BigInt(s), state)
            );
        }
        return strips;
    }

    const STANDARD_PAGE_SIZE = ROWS_PER_STRIP * STRIPS_PER_SPREAD; // 56 màu vừa khít 1 trang

    function paginatePalette(paletteObj, familyId, pageNum, state) {
        const list = paletteObj ? paletteObj.getFiltered(familyId) : [];
        const totalItems = list.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / STANDARD_PAGE_SIZE));
        const safePage = Math.min(totalPages, Math.max(1, pageNum || 1));
        const start = (safePage - 1) * STANDARD_PAGE_SIZE;
        const slice = list.slice(start, start + STANDARD_PAGE_SIZE);
        const activeBits = App.State.getActiveBits();

        const items = slice.map((it) => {
            const computed = computeBridgeColor(it.r12, it.g12, it.b12, it.code, state.paper, activeBits);
            computed.toneVi = it.toneVi;
            computed.isStandardRef = true;
            return computed;
        });

        return { items, page: safePage, totalPages, totalItems };
    }

    function getGraphicPageData(state) {
        return paginatePalette(App.GraphicPalette, state.gfxFamilyId, state.gfxPage, state);
    }

    function getStandardPageData(state) {
        return paginatePalette(App.StandardPalette, state.stdFamilyId, state.stdPage, state);
    }

    function getFirstStripRows(state) {
        if (state.mode === 'graphic') {
            return getGraphicPageData(state).items.slice(0, 12);
        }
        if (state.mode === 'standard') {
            return getStandardPageData(state).items.slice(0, 12);
        }
        return state.mode === 'family'
            ? generateFamilyStrip(state.familyPage, state).rows
            : generateLinearStrip(state.linPage, state).rows;
    }

    App.Catalog = {
        STANDARD_PAGE_SIZE,
        getTotalLinearPages,
        generateFamilyStrip,
        generateLinearStrip,
        getCurrentSpreadStrips,
        getGraphicPageData,
        getStandardPageData,
        getFirstStripRows
    };
})(window);
