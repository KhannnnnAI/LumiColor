(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { COLOR_FAMILIES, STRIPS_PER_SPREAD } = App.Constants;
    const {
        getBitProfile,
        quantizeChannel12,
        computeBridgeColor,
        applySolidBg,
        formatBigInt,
        getTextContrastInfo,
        generateHarmonies
    } = App.ColorMath;
    const { getCurrentSpreadStrips, getGraphicPageData, getStandardPageData } = App.Catalog;

    function showToast(msg, isError) {
        const wrap = document.getElementById('toastWrap');
        if (!wrap) return;
        const el = document.createElement('div');
        el.className = isError ? 'toast toast-error' : 'toast';
        el.textContent = msg;
        wrap.appendChild(el);
        setTimeout(() => {
            if (App.Motion && !App.Motion.isReduced()) {
                el.classList.add('is-leaving');
                setTimeout(() => el.remove(), 200);
            } else {
                el.style.opacity = '0';
                el.style.transition = 'opacity 0.2s ease';
                setTimeout(() => el.remove(), 220);
            }
        }, 2300);
    }

    /** Đồng bộ trạng thái các nút, class body, thanh trượt & chỉ báo trang */
    function syncControls(state) {
        const activeBits = App.State.getActiveBits();
        const profile = getBitProfile(activeBits);
        const detected = state.detectedDisplay || { bits: 8, gamut: 'sRGB', summary: '' };
        const isAutoBit = state.bitMode === 'auto';

        // Đồng bộ bộ chọn Bit màu & tiêu đề không gian màu
        const byId = (id) => document.getElementById(id);
        const optAuto = byId('optBitAuto');
        if (optAuto) optAuto.textContent = `Auto (${detected.bits}-bit)`;
        const bitSelect = byId('bitDepthSelect');
        if (bitSelect) bitSelect.value = state.bitMode;
        const bitWrap = byId('bitSelectorWrap');
        if (bitWrap) {
            bitWrap.classList.toggle('is-manual', !isAutoBit);
            bitWrap.title = `${detected.summary}. ${isAutoBit ? 'Automatically matched to your display.' : `Manually set to ${activeBits}-bit/channel.`}`;
        }

        const brandSubEl = byId('brandSubText');
        if (brandSubEl) {
            brandSubEl.textContent = isAutoBit
                ? `Auto display ${activeBits}-bit (${detected.gamut}) · ${profile.shortTotal}`
                : `Manual mode ${activeBits}-bit/channel · ${profile.shortTotal}`;
        }

        const btnLinear = byId('btnModeLinear');
        if (btnLinear) {
            btnLinear.textContent = 'Spectrum';
            btnLinear.title = `${activeBits}-bit Spectrum (${profile.shortTotal})`;
        }

        // Chế độ duyệt màu (Trang chủ / Nhóm màu / Đồ họa PT / Nội thất PT / Pha màu / Tools)
        const isHome = state.mode === 'home';
        const isTool = state.mode === 'tool';
        const isPtTool = isTool && state.activeTool === 'pt';
        const ptSrc = App.ToolsSuite ? App.ToolsSuite.getPtSource() : 'graphic';
        const isFamily = state.mode === 'family';
        const isFamilyHub = isFamily && state.familyView !== 'detail';
        const isGraphic = state.mode === 'graphic' || (isPtTool && ptSrc !== 'standard');
        const isStandard = state.mode === 'standard' || (isPtTool && ptSrc === 'standard');
        const isPaint = isTool && state.activeTool === 'paint';
        const isLinear = state.mode === 'linear';

        const toggleNav = (id, active) => {
            const node = byId(id);
            if (!node) return;
            node.classList.toggle('active', active);
            node.setAttribute('aria-selected', String(active));
        };
        toggleNav('btnModeFamily', isFamily);
        toggleNav('btnModeGraphic', isGraphic);
        toggleNav('btnModePaint', isPaint);
        toggleNav('btnModeLinear', isLinear);
        const btnTools = byId('btnToolsMenu');
        if (btnTools) btnTools.classList.toggle('active', isTool && !isPtTool && !isPaint);

        const homePanel = byId('panelHomeStudio');
        if (homePanel) homePanel.classList.toggle('hidden', !isHome);
        const familyHub = document.getElementById('familyHubSection');
        if (familyHub) familyHub.classList.toggle('hidden', !isFamilyHub);
        const familyDetailHero = document.getElementById('familyDetailHero');
        if (familyDetailHero) familyDetailHero.classList.toggle('hidden', !isFamily || isFamilyHub);
        const panelFamily = byId('panelFamily');
        if (panelFamily) panelFamily.classList.toggle('hidden', !isFamily || isFamilyHub);
        const panelGraphic = byId('panelGraphic');
        if (panelGraphic) panelGraphic.classList.toggle('hidden', state.mode !== 'graphic');
        const panelStandard = byId('panelStandard');
        if (panelStandard) panelStandard.classList.toggle('hidden', state.mode !== 'standard');
        const panelLinear = byId('panelLinear');
        if (panelLinear) panelLinear.classList.toggle('hidden', !isLinear);

        const toolsPanel = byId('panelToolsWorkspace');
        const catalogMain = byId('catalogSpreadMain');
        if (toolsPanel) toolsPanel.classList.toggle('hidden', !isTool);
        if (catalogMain) catalogMain.classList.toggle('hidden', isTool || isHome || isFamilyHub);

        // Tô sáng mục đang mở trong mega-menu Tools
        document.querySelectorAll('#toolsDropdownPanel .mega-item').forEach((item) => {
            const matchTool = isTool && item.dataset.toolTarget === state.activeTool;
            const matchMode = item.dataset.navMode === state.mode && (!isTool);
            const matchPtGfx = isPtTool && ptSrc !== 'standard' && item.dataset.navMode === 'graphic';
            const matchPtStd = isPtTool && ptSrc === 'standard' && item.dataset.navMode === 'standard';
            item.classList.toggle('is-active', Boolean(matchTool || matchMode || matchPtGfx || matchPtStd));
        });

        // Chất liệu giấy
        const btnPaperU = byId('btnPaperU');
        const btnPaperC = byId('btnPaperC');
        if (btnPaperU) btnPaperU.classList.toggle('active', state.paper === 'U');
        if (btnPaperC) btnPaperC.classList.toggle('active', state.paper === 'C');
        document.body.classList.toggle('paper-uncoated', state.paper === 'U');
        document.body.classList.toggle('paper-coated', state.paper === 'C');

        // Nền kiểm màu (mặc định Đen thuần)
        const isLight = state.backdrop === 'light';
        document.body.classList.toggle('backdrop-light', isLight);
        document.body.classList.toggle('backdrop-dark', !isLight);
        document.documentElement.classList.toggle('theme-light', isLight);
        document.documentElement.classList.toggle('theme-dark', !isLight);
        document.documentElement.style.backgroundColor = isLight ? '#FFFFFF' : '#000000';
        document.documentElement.style.colorScheme = isLight ? 'light' : 'dark';
        const btnBgLight = byId('btnBgLight');
        const btnBgDark = byId('btnBgDark');
        const btnHeaderBackdrop = byId('btnHeaderBackdrop');
        if (btnBgLight) btnBgLight.classList.toggle('active', isLight);
        if (btnBgDark) btnBgDark.classList.toggle('active', !isLight);
        if (btnHeaderBackdrop) {
            btnHeaderBackdrop.classList.toggle('is-active', isLight);
            btnHeaderBackdrop.title = isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode';
            btnHeaderBackdrop.setAttribute('aria-label', btnHeaderBackdrop.title);
            btnHeaderBackdrop.innerHTML = isLight
                ? `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
                : `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
        }
        const footBgBtn = byId('lumiFootBgBtn');
        if (footBgBtn) {
            footBgBtn.title = isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode';
            footBgBtn.innerHTML = isLight
                ? `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><span>Dark</span>`
                : `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg><span>Light</span>`;
        }

        // Mức hiển thị Gọn gàng / Chuyên sâu
        document.body.classList.toggle('view-simple', state.density === 'simple');
        document.body.classList.toggle('view-pro', state.density === 'pro');
        const btnSimple = byId('btnDensitySimple');
        const btnPro = byId('btnDensityPro');
        if (btnSimple) btnSimple.classList.toggle('active', state.density === 'simple');
        if (btnPro) btnPro.classList.toggle('active', state.density === 'pro');

        // Thanh trượt & input nhóm màu (chỉ chạy khi trang có #panelFamily)
        if (panelFamily && byId('familySatSlider')) {
            byId('familySatSlider').value = state.familySat;
            byId('familySatVal').textContent = `${state.familySat}%`;
            byId('familyOffsetSlider').value = state.familyOffset;
            byId('familyOffsetVal').textContent = String(state.familyOffset);
            byId('familyPageInput').value = state.familyPage;
        }

        // Thanh trượt & input Pha màu tự do (chỉ chạy khi trang có #panelLinear)
        if (panelLinear && byId('linSliderR')) {
            const maxValStr = String(profile.maxVal);
            const rB = quantizeChannel12(state.linR, activeBits).valB;
            const gB = quantizeChannel12(state.linG, activeBits).valB;
            const bB = quantizeChannel12(state.linB, activeBits).valB;

            byId('linearCaptionText').textContent =
                `Adjust the 3 Red – Green – Blue channels (${activeBits}-bit range: 0 to ${formatBigInt(BigInt(profile.maxVal))} per channel):`;
            byId('linearSummaryText').textContent =
                `Total ${activeBits}-bit space: ${formatBigInt(profile.totalColors)} colors`;

            byId('linLabelR').textContent = `Red Channel (R: 0–${profile.maxVal})`;
            byId('linLabelG').textContent = `Green Channel (G: 0–${profile.maxVal})`;
            byId('linLabelB').textContent = `Blue Channel (B: 0–${profile.maxVal})`;

            ['R', 'G', 'B'].forEach((ch, idx) => {
                const val = idx === 0 ? rB : (idx === 1 ? gB : bB);
                const slider = byId(`linSlider${ch}`);
                const input = byId(`linInput${ch}`);
                if (!slider || !input) return;
                slider.max = maxValStr;
                input.max = maxValStr;
                slider.value = String(val);
                input.value = String(val);
            });
            const linPageEl = byId('linPageInput');
            if (linPageEl) linPageEl.value = state.linPage.toString();

            document.querySelectorAll('#linStepBtns .seg-btn').forEach((btn) => {
                btn.classList.toggle('active', BigInt(btn.dataset.step) === state.linStep);
            });

            // Đồng bộ giao diện Full Spectrum Studio (spectrum.html)
            const fsLiveCard = byId('fsLiveCard');
            if (fsLiveCard) {
                const live = computeBridgeColor(state.linR, state.linG, state.linB, null, state.paper, activeBits);
                const { getRelativeLuminance } = App.ColorMath;
                const lumRgb = getRelativeLuminance(live.r8 / 255, live.g8 / 255, live.b8 / 255);
                const rgbInk = lumRgb > 0.34 ? '#09090B' : '#FFFFFF';
                const pRgb = App.ColorMath.hexToRgb8(live.printHex) || { r: 64, g: 160, b: 96 };
                const lumPrint = getRelativeLuminance(pRgb.r / 255, pRgb.g / 255, pRgb.b / 255);
                const printInk = lumPrint > 0.34 ? '#09090B' : '#FFFFFF';

                const fsTitle = byId('fsTitle');
                if (fsTitle) fsTitle.textContent = `Full ${activeBits}-bit Spectrum`;
                const fsGridTitle = byId('fsGridTitle');
                if (fsGridTitle) fsGridTitle.textContent = `${activeBits}-bit Sequential Strip (56 Colors)`;
                const fsLiveRgb = byId('fsLiveRgb');
                if (fsLiveRgb) {
                    fsLiveRgb.style.background = live.hex8;
                    fsLiveRgb.style.color = rgbInk;
                }
                const fsLiveCmyk = byId('fsLiveCmyk');
                if (fsLiveCmyk) {
                    fsLiveCmyk.style.background = live.printHex;
                    fsLiveCmyk.style.color = printInk;
                }
                if (byId('fsLiveBitTag')) byId('fsLiveBitTag').textContent = `${activeBits}-BIT RGB`;
                if (byId('fsLiveDeltaTag')) byId('fsLiveDeltaTag').textContent = `ΔE ${live.deltaE.toFixed(1)}`;
                if (byId('fsLiveHex')) byId('fsLiveHex').textContent = live.hex8;
                const hexActEl = byId('fsLiveHexActive');
                if (hexActEl) {
                    hexActEl.textContent = activeBits === 8 ? `sRGB 256³` : `${activeBits}-bit: ${live.hexActive}`;
                }
                if (byId('fsLiveRgbVals')) {
                    byId('fsLiveRgbVals').textContent = activeBits === 8
                        ? `RGB (${live.r8}, ${live.g8}, ${live.b8})`
                        : `RGB${activeBits} (${live.rB}, ${live.gB}, ${live.bB}) / 0–${profile.maxVal}`;
                }
                if (byId('fsLiveIdx')) {
                    byId('fsLiveIdx').textContent = `#${formatBigInt(live.bitIndex)} / ${formatBigInt(profile.totalColors)}`;
                }
                if (byId('fsLivePaperLbl')) byId('fsLivePaperLbl').textContent = `CMYK (${state.paper})`;
                if (byId('fsLiveCmykVals')) byId('fsLiveCmykVals').textContent = `C${live.cPct} M${live.mPct} Y${live.yPct} K${live.kPct}`;

                const detailLink = byId('fsDetailLink');
                if (detailLink) {
                    const liveName = `${activeBits}B-${(live.bitIndex % 99999n).toString().padStart(5, '0')} ${state.paper}`;
                    if (App.Routes && App.Routes.getUrlForColorDetail) {
                        detailLink.href = App.Routes.getUrlForColorDetail(live, { name: liveName, bits: activeBits });
                    } else {
                        const qs = new URLSearchParams({
                            hex: live.hex8.replace('#', ''),
                            name: liveName,
                            r12: String(live.r12),
                            g12: String(live.g12),
                            b12: String(live.b12),
                            bits: String(activeBits)
                        });
                        detailLink.href = `color.html?${qs.toString()}`;
                    }
                }

                document.querySelectorAll('#fsBitGroup [data-fs-bit]').forEach((b) => {
                    b.classList.toggle('is-active', Number(b.dataset.fsBit) === activeBits);
                });
                document.querySelectorAll('#fsPaperGroup [data-fs-paper]').forEach((b) => {
                    b.classList.toggle('is-active', b.dataset.fsPaper === state.paper);
                });

                const famLinks = byId('fsFamilyLinks');
                if (famLinks && !famLinks.children.length) {
                    famLinks.innerHTML = COLOR_FAMILIES.map((f) => {
                        const fm = FH_META[f.id] || { en: `Shades of ${f.name}` };
                        return `<a href="families.html?family=${f.id}" class="fd-fam-link-chip">${fm.en}</a>`;
                    }).join('');
                }
            }
        }

        // Color picker nhanh
        const qcp = byId('quickColorPicker');
        if (qcp) qcp.value = state.pickedHex;
        const qps = byId('quickPickerSwatch');
        if (qps) qps.style.backgroundColor = state.pickedHex;
        const qph = byId('quickPickerHex');
        if (qph) qph.textContent = state.pickedHex.toUpperCase();

        // Chỉ báo trang đang xem (chỉ cập nhật các phần tử có mặt trên trang hiện tại)
        const fam = COLOR_FAMILIES.find((f) => f.id === state.familyId) || COLOR_FAMILIES[4];
        const gfxSum = byId('graphicSummaryText');
        const stdSum = byId('standardSummaryText');
        const famSum = byId('familySummaryText');
        const botInd = byId('bottomPageIndicator');

        if (gfxSum || botInd) {
            const gfxMeta = getGraphicPageData(state);
            const gfxFam = state.gfxFamilyId === 'all'
                ? 'All'
                : ((COLOR_FAMILIES.find((f) => f.id === state.gfxFamilyId) || {}).name || 'All');
            if (gfxSum) {
                gfxSum.textContent = `${gfxFam} · Page ${gfxMeta.page} / ${gfxMeta.totalPages} (${gfxMeta.totalItems.toLocaleString('en-US')} PT codes)`;
            }
            const gfxInput = byId('graphicPageInput');
            if (gfxInput) {
                gfxInput.max = String(gfxMeta.totalPages);
                gfxInput.value = String(gfxMeta.page);
            }
            if (botInd && isGraphic) {
                botInd.textContent = `PT Graphics · Page ${gfxMeta.page} / ${gfxMeta.totalPages}`;
            }
        }

        if (stdSum || botInd) {
            const stdMeta = getStandardPageData(state);
            const stdFam = state.stdFamilyId === 'all'
                ? 'All'
                : ((COLOR_FAMILIES.find((f) => f.id === state.stdFamilyId) || {}).name || 'All');
            if (stdSum) {
                stdSum.textContent = `${stdFam} · Page ${stdMeta.page} / ${stdMeta.totalPages} (${stdMeta.totalItems.toLocaleString('en-US')} PT codes)`;
            }
            const stdInput = byId('standardPageInput');
            if (stdInput) {
                stdInput.max = String(stdMeta.totalPages);
                stdInput.value = String(stdMeta.page);
            }
            if (botInd && isStandard) {
                botInd.textContent = `PT Interiors · Page ${stdMeta.page} / ${stdMeta.totalPages}`;
            }
        }

        if (famSum) {
            famSum.textContent = `Viewing ${fam.name} · Page ${state.paper} ${state.familyPage} – ${state.paper} ${state.familyPage + STRIPS_PER_SPREAD - 1}`;
        }
        if (botInd && isFamily) {
            botInd.textContent = `Page ${state.paper} ${state.familyPage} – ${state.paper} ${state.familyPage + STRIPS_PER_SPREAD - 1}`;
        } else if (botInd && isLinear) {
            botInd.textContent = `Page ${state.paper} ${formatBigInt(state.linPage)} – ${state.paper} ${formatBigInt(state.linPage + BigInt(STRIPS_PER_SPREAD - 1))}`;
        }

        // Trạng thái thu gọn khay ghim (ẩn trên Trang chủ khi chưa ghim màu để không che footer)
        const tray = byId('pinnedTray');
        if (tray) {
            const hideTrayOnHome = isHome && (!state.pinnedColors || state.pinnedColors.length === 0);
            tray.classList.toggle('hidden', hideTrayOnHome);
            tray.classList.toggle('collapsed', Boolean(state.trayCollapsed));
        }
        const toggleTrayBtn = byId('btnToggleTray');
        if (toggleTrayBtn) toggleTrayBtn.setAttribute('aria-expanded', String(!state.trayCollapsed));
    }

    /** Render 13 nút nhóm màu */
    function renderFamilyPills(state, onSelectFamily) {
        const wrap = document.getElementById('familyPills');
        if (!wrap) return;
        wrap.innerHTML = '';
        COLOR_FAMILIES.forEach((fam) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `pill-btn ${fam.id === state.familyId ? 'active' : ''}`;
            btn.setAttribute('role', 'listitem');
            btn.innerHTML = `<span class="pill-dot" style="background:${fam.dot};"></span><span>${fam.name}</span>`;
            btn.addEventListener('click', () => onSelectFamily(fam.id));
            wrap.appendChild(btn);
        });
    }

    /** Helper render bộ lọc nhóm màu cho 2 hệ mã chuẩn (BG / BR) */
    function renderPaletteFilterPills(containerId, paletteObj, activeFamId, onSelect) {
        const wrap = document.getElementById(containerId);
        if (!wrap || !paletteObj) return;
        wrap.innerHTML = '';

        const allBtn = document.createElement('button');
        allBtn.type = 'button';
        allBtn.className = `pill-btn ${activeFamId === 'all' ? 'active' : ''}`;
        allBtn.setAttribute('role', 'listitem');
        allBtn.innerHTML = `<span>All (${paletteObj.totalCount.toLocaleString('en-US')})</span>`;
        allBtn.addEventListener('click', () => onSelect('all'));
        wrap.appendChild(allBtn);

        COLOR_FAMILIES.forEach((fam) => {
            const count = paletteObj.getFiltered(fam.id).length;
            if (count === 0) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `pill-btn ${fam.id === activeFamId ? 'active' : ''}`;
            btn.setAttribute('role', 'listitem');
            btn.innerHTML = `<span class="pill-dot" style="background:${fam.dot};"></span><span>${fam.name} (${count})</span>`;
            btn.addEventListener('click', () => onSelect(fam.id));
            wrap.appendChild(btn);
        });
    }

    function renderGraphicPills(state, onSelectGfxFamily) {
        renderPaletteFilterPills('graphicPills', App.GraphicPalette, state.gfxFamilyId, onSelectGfxFamily);
    }

    function renderStandardPills(state, onSelectStdFamily) {
        renderPaletteFilterPills('standardPills', App.StandardPalette, state.stdFamilyId, onSelectStdFamily);
    }

    /** Render lưới các thẻ màu gọn kiểu Pantone Chip */
    function renderSpread(state, handlers, options) {
        const grid = document.getElementById('bridgeGrid');
        if (!grid) return;
        grid.innerHTML = '';

        const isU = state.paper === 'U';
        const solidSuffix = isU ? 'U' : 'C';
        const frag = document.createDocumentFragment();

        let chips = [];
        if (state.mode === 'graphic') {
            chips = getGraphicPageData(state).items;
        } else if (state.mode === 'standard') {
            chips = getStandardPageData(state).items;
        } else {
            const strips = getCurrentSpreadStrips(state);
            // Ở chế độ Nhóm màu: xếp mượt từ tông sáng (hàng 0) xuống tông đậm (hàng 6)
            if (state.mode === 'family' && strips.length > 0) {
                const rowCount = strips[0].rows.length;
                for (let r = 0; r < rowCount; r++) {
                    for (let s = 0; s < strips.length; s++) {
                        if (strips[s].rows[r]) chips.push(strips[s].rows[r]);
                    }
                }
            } else {
                strips.forEach((strip) => strip.rows.forEach((c) => chips.push(c)));
            }
        }

        chips.forEach((c) => {
            const pinned = App.State.isPinned(c.r12, c.g12, c.b12);
            const chipEl = document.createElement('article');
            chipEl.className = `color-chip ${pinned ? 'is-pinned' : ''}`;
            chipEl.setAttribute('tabindex', '0');
            chipEl.setAttribute('role', 'button');
            const titleLabel = c.isStandardRef ? c.codeBase : `${c.codeBase} ${solidSuffix}`;
            const rgbDisp = c.bits === 8
                ? `RGB ${c.r8}, ${c.g8}, ${c.b8}`
                : `RGB${c.bits} ${c.rB}, ${c.gB}, ${c.bB}`;
            const srgbProLine = c.bits !== 8
                ? `<div class="chip-pro pro-only">sRGB: ${c.r8}·${c.g8}·${c.b8}</div>`
                : '';

            chipEl.setAttribute('aria-label', `Inspect color ${titleLabel}, ${c.hex8}, ${rgbDisp}`);

            const quickCopyVal = c.isStandardRef
                ? c.codeBase
                : ((state.density === 'pro' && c.bits > 8) ? c.hexActive : c.hex8);
            const quickCopyLabel = c.isStandardRef
                ? 'reference code'
                : ((state.density === 'pro' && c.bits > 8) ? `${c.bits}-bit HEX` : 'HEX code');
            const toneLine = (c.toneEn || c.toneVi) ? `<div class="chip-tone">${c.toneEn || c.toneVi}</div>` : '';

            chipEl.innerHTML = `
                <div class="chip-color-area">
                    <div class="row-hover-actions">
                        <button type="button" class="mini-action-btn btn-quick-copy" title="Copy ${quickCopyVal}">Copy</button>
                        <button type="button" class="mini-action-btn btn-quick-pin ${pinned ? 'pinned' : ''}" title="${pinned ? 'Remove from collection' : 'Pin to collection'}">${pinned ? '✓' : '+ Pin'}</button>
                    </div>
                    <div class="chip-solid"></div>
                    <div class="chip-cmyk" style="background-color:${c.printHex};" title="Simulated CMYK print (${c.cPct}%, ${c.mPct}%, ${c.yPct}%, ${c.kPct}%)">
                        <span class="swatch-gamut-dot pro-only ${c.printStatus.dotClass}" title="${c.printStatus.label} (ΔE ${c.deltaE.toFixed(1)})"></span>
                    </div>
                </div>
                <div class="chip-footer">
                    <div class="chip-title">${titleLabel}</div>
                    ${toneLine}
                    <div class="chip-hex">${c.hex8}</div>
                    <div class="chip-rgb">${rgbDisp}</div>
                    <div class="chip-pro pro-only">CMYK ${c.cPct}·${c.mPct}·${c.yPct}·${c.kPct}</div>
                    ${srgbProLine}
                </div>
            `;

            applySolidBg(chipEl.querySelector('.chip-solid'), c);

            const openChipDetail = () => {
                if (App.Routes && App.Routes.openColorDetail) {
                    const ptSource = state.mode === 'standard'
                        ? 'standard'
                        : (state.mode === 'graphic' ? 'graphic' : undefined);
                    App.Routes.openColorDetail(c, {
                        name: titleLabel,
                        fam: (state.mode === 'family' && state.familyId) ? state.familyId : undefined,
                        bits: c.bits,
                        ptSource
                    });
                    return;
                }
                handlers.onOpenInspector(c);
            };
            chipEl.addEventListener('click', openChipDetail);
            chipEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openChipDetail();
                }
            });

            chipEl.querySelector('.btn-quick-copy').addEventListener('click', (e) => {
                e.stopPropagation();
                handlers.onCopy(quickCopyVal, quickCopyLabel);
            });

            chipEl.querySelector('.btn-quick-pin').addEventListener('click', (e) => {
                e.stopPropagation();
                handlers.onTogglePin(c);
            });

            frag.appendChild(chipEl);
        });

        grid.appendChild(frag);
        if (options && options.wave && App.Motion) {
            App.Motion.triggerWave(grid, '.color-chip', 56, 'lm-chip-wave');
        }
    }

    /** Render khay ghim dưới cùng */
    function renderPinnedTray(state, handlers) {
        const list = document.getElementById('pinnedList');
        const count = state.pinnedColors.length;
        document.getElementById('pinCount').textContent = String(count);
        document.getElementById('btnClearPins').classList.toggle('hidden', count === 0);

        const favBadge = document.getElementById('headerFavBadge');
        if (favBadge) {
            favBadge.textContent = String(count);
            favBadge.classList.toggle('hidden', count === 0);
        }

        if (count === 0) {
            list.innerHTML = '<span class="pinned-empty-hint">No colors pinned yet — click "+ Pin" on any swatch to save and compare.</span>';
            return;
        }

        const activeBits = App.State.getActiveBits();
        list.innerHTML = '';
        state.pinnedColors.forEach((p) => {
            const c = computeBridgeColor(p.r12, p.g12, p.b12, p.codeBase, state.paper, activeBits);
            const chip = document.createElement('div');
            chip.className = 'pin-chip';
            chip.title = `${c.codeBase} (${c.hex8}) — Click to inspect`;
            chip.innerHTML = `
                <span class="pin-chip-dots">
                    <span style="background:${c.hex8};"></span>
                    <span style="background:${c.printHex};"></span>
                </span>
                <span>${c.hex8}</span>
                <button type="button" class="pin-remove" aria-label="Unpin ${c.codeBase}" title="Unpin">✕</button>
            `;
            chip.addEventListener('click', () => {
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(c);
                } else if (handlers && handlers.onOpenInspector) {
                    handlers.onOpenInspector(c);
                }
            });
            chip.querySelector('.pin-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                if (handlers && handlers.onTogglePin) {
                    handlers.onTogglePin(p);
                } else if (App.State && App.State.togglePin) {
                    App.State.togglePin(p);
                    renderPinnedTray(state, handlers);
                }
            });
            list.appendChild(chip);
        });
    }

    /** Render cửa sổ chi tiết màu (So màu, Độ dễ đọc chữ, Phối màu & Thông số) */
    function renderInspectorModal(cData, state, handlers) {
        const activeBits = App.State.getActiveBits();
        const c = computeBridgeColor(cData.r12, cData.g12, cData.b12, cData.codeBase, state.paper, activeBits);
        state.activeModalColor = c;

        const isU = state.paper === 'U';
        applySolidBg(document.getElementById('modalSolidHalf'), c);
        document.getElementById('modalCmykHalf').style.backgroundColor = c.printHex;

        document.getElementById('modalTitleText').textContent = `${c.codeBase} ${isU ? 'U' : 'C'}`;
        document.getElementById('modalSolidHexTag').textContent = c.hex8;
        document.getElementById('modalSolidRgbTag').textContent = c.bits === 8
            ? `RGB ${c.r8}, ${c.g8}, ${c.b8}`
            : `RGB${c.bits} ${c.rB}, ${c.gB}, ${c.bB} (sRGB ${c.r8}, ${c.g8}, ${c.b8})`;
        document.getElementById('modalCmykCode').textContent = `${c.codeBase} ${isU ? 'UP' : 'CP'}`;
        document.getElementById('modalCmykHexTag').textContent = `C${c.cPct} M${c.mPct} Y${c.yPct} K${c.kPct}`;

        // Đánh giá sai lệch in
        document.getElementById('modalDeltaE').textContent = c.deltaE.toFixed(2);
        document.getElementById('modalPrintHint').textContent = c.printStatus.description;
        const badge = document.getElementById('modalGamutBadge');
        badge.className = `gamut-badge ${c.printStatus.badgeClass}`;
        badge.textContent = c.printStatus.label;

        // 0. Hai mã tham chiếu chuẩn gần nhất tách riêng: Hệ Đồ họa (BG) & Hệ Nội thất (BR)
        const nearestEl = document.getElementById('modalNearestRef');
        if (nearestEl) {
            nearestEl.innerHTML = '';
            const sources = [
                { palette: App.GraphicPalette, catLabel: 'Graphics & Print (PT)' },
                { palette: App.StandardPalette, catLabel: 'Fashion & Interiors (PT)' }
            ];

            sources.forEach(({ palette, catLabel }) => {
                if (!palette) return;
                const match = palette.findNearest(c.r12, c.g12, c.b12);
                const it = match.item;
                const isExact = match.deltaE < 0.6;

                const card = document.createElement('div');
                card.className = 'nearest-ref-banner';
                card.innerHTML = `
                    <div class="nearest-ref-left">
                        <span class="nearest-ref-swatch" style="background:${it.hex};"></span>
                        <div style="min-width:0;">
                            <div class="nearest-ref-cat">${catLabel}</div>
                            <div class="nearest-ref-title"><strong>${it.code}</strong> · ${it.toneVi}</div>
                            <div class="nearest-ref-sub">${it.hex} · ${isExact ? 'Exact match ✓' : 'ΔE ' + match.deltaE.toFixed(1)}</div>
                        </div>
                    </div>
                    <div class="nearest-ref-actions">
                        <button type="button" class="copy-chip btn-copy-ref">Copy code</button>
                        ${isExact ? '' : '<button type="button" class="btn btn-view-ref">Xem</button>'}
                    </div>
                `;
                card.querySelector('.btn-copy-ref').addEventListener('click', () => {
                    handlers.onCopy(it.code, `code ${it.code}`);
                });
                const viewBtn = card.querySelector('.btn-view-ref');
                if (viewBtn) {
                    viewBtn.addEventListener('click', () => {
                        const refColor = computeBridgeColor(it.r12, it.g12, it.b12, it.code, state.paper, activeBits);
                        refColor.toneVi = it.toneVi;
                        refColor.isStandardRef = true;
                        handlers.onOpenInspector(refColor);
                    });
                }
                nearestEl.appendChild(card);
            });
        }

        // 1. Kiểm tra độ dễ đọc chữ (WCAG Contrast Checker)
        const contrast = getTextContrastInfo(c.rn, c.gn, c.bn);
        const contrastGrid = document.getElementById('modalContrastGrid');
        contrastGrid.innerHTML = '';

        const contrastCards = [
            { title: 'White text on this color', sub: 'For headings & buttons', textColor: '#FFFFFF', info: contrast.white },
            { title: 'Dark text on this color', sub: 'For body text & labels', textColor: '#0F172A', info: contrast.black }
        ];

        contrastCards.forEach((card) => {
            const el = document.createElement('div');
            el.className = 'contrast-card';
            el.style.backgroundColor = c.hex8;
            el.style.color = card.textColor;
            el.innerHTML = `
                <div>
                    <div class="contrast-sample-title">${card.title}</div>
                    <div class="contrast-sample-sub">${card.sub}</div>
                </div>
                <div class="contrast-score">
                    <span class="contrast-ratio">${card.info.ratio.toFixed(1)}:1</span>
                    <span class="contrast-badge ${card.info.pass ? 'pass' : 'fail'}">${card.info.grade}</span>
                </div>
            `;
            contrastGrid.appendChild(el);
        });

        // 2. Gợi ý phối màu hài hòa
        const harmonies = generateHarmonies(c.r12, c.g12, c.b12, state.paper, activeBits);
        const harmonyGrid = document.getElementById('modalHarmonyGrid');
        harmonyGrid.innerHTML = '';

        harmonies.forEach((group) => {
            const grpEl = document.createElement('div');
            grpEl.className = 'harmony-group';
            grpEl.innerHTML = `
                <div class="harmony-label">${group.title}</div>
                <div class="harmony-swatches"></div>
            `;
            const swWrap = grpEl.querySelector('.harmony-swatches');

            group.colors.forEach((hc) => {
                const btn = document.createElement('div');
                btn.className = 'harmony-swatch-btn';
                btn.setAttribute('role', 'button');
                btn.setAttribute('tabindex', '0');
                btn.title = `Inspect harmonious color ${hc.hex8}`;
                applySolidBg(btn, hc);
                btn.innerHTML = `
                    <span class="harmony-hex-tag">${hc.hex8}</span>
                    <button type="button" class="harmony-pin-mini" title="Pin this harmonious color">+</button>
                `;
                btn.addEventListener('click', () => handlers.onOpenInspector(hc));
                btn.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handlers.onOpenInspector(hc);
                    }
                });
                btn.querySelector('.harmony-pin-mini').addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onTogglePin(hc);
                });
                swWrap.appendChild(btn);
            });

            harmonyGrid.appendChild(grpEl);
        });

        // 3. Thông số phổ thông (đưa lên trên cho người mới)
        const commonSpecs = [
            { label: 'HEX (Web / Figma / CSS)', val: c.hex8 },
            { label: 'RGB (Screen)', val: `rgb(${c.r8}, ${c.g8}, ${c.b8})` },
            { label: 'CMYK Ink Formula', val: `cmyk(${c.cPct}%, ${c.mPct}%, ${c.yPct}%, ${c.kPct}%)` },
            { label: 'Simulated Print HEX', val: c.printHex }
        ];

        document.getElementById('inspectorProSummary').textContent =
            `Advanced ${c.bits}-bit technical specs (${state.bitMode === 'auto' ? 'auto display detection' : 'manual selection'})`;

        const proSpecs = [
            { label: `RGB ${c.bits}-bit (0–${c.maxVal})`, val: `rgb${c.bits}(${c.rB}, ${c.gB}, ${c.bB})` },
            { label: `Color index (${c.bits}-bit)`, val: formatBigInt(c.bitIndex), raw: c.bitIndex.toString() },
            { label: 'CSS color(srgb)', val: c.cssSrgb12 },
            { label: 'CIELAB (D65)', val: `L*${c.labSolid.L.toFixed(1)} a*${c.labSolid.a.toFixed(1)} b*${c.labSolid.b.toFixed(1)}` }
        ];
        if (c.bits > 8) {
            proSpecs.unshift({ label: `HEX ${c.bits}-bit (#RRRGGGBBB)`, val: c.hexActive });
        }

        const renderSpecList = (containerId, specs) => {
            const container = document.getElementById(containerId);
            container.innerHTML = '';
            specs.forEach((s) => {
                const item = document.createElement('div');
                item.className = 'spec-item';
                item.innerHTML = `
                    <div style="min-width:0;">
                        <div class="spec-label">${s.label}</div>
                        <div class="spec-val">${s.val}</div>
                    </div>
                    <button type="button" class="copy-chip">Copy</button>
                `;
                item.querySelector('.copy-chip').addEventListener('click', () => {
                    handlers.onCopy(s.raw || s.val, s.label);
                });
                container.appendChild(item);
            });
        };

        renderSpecList('modalSpecCommon', commonSpecs);
        renderSpecList('modalSpecPro', proSpecs);

        const pinned = App.State.isPinned(c.r12, c.g12, c.b12);
        document.getElementById('modalPinBtn').textContent = pinned
            ? '✓ Pinned in collection (Click to remove)'
            : '+ Pin to collection';

        const modalEl = document.getElementById('inspectorModal');
        if (modalEl) {
            modalEl.classList.remove('is-closing');
            modalEl.classList.add('open');
        }
    }

    function closeInspectorModal() {
        const modal = document.getElementById('inspectorModal');
        if (App.Motion && App.Motion.closeModalAnimated) App.Motion.closeModalAnimated(modal);
        else if (modal) modal.classList.remove('open');
    }

    /** Render cửa sổ So màu sát cạnh toàn màn hình */
    function renderCompareModal(items, state) {
        const bars = document.getElementById('compareBars');
        bars.innerHTML = '';
        const suffix = state.paper;

        items.forEach((c, idx) => {
            const col = document.createElement('div');
            col.className = 'compare-col';
            col.style.setProperty('--i', String(Math.min(idx, 12)));
            col.innerHTML = `
                <div class="compare-half solid-c">
                    <div class="compare-pill">
                        <strong>${c.codeBase} ${suffix}</strong><br>
                        ${c.hex8}<br>
                        ${c.bits === 8 ? `RGB ${c.r8}, ${c.g8}, ${c.b8}` : `RGB${c.bits} ${c.rB}, ${c.gB}, ${c.bB}`}
                    </div>
                </div>
                <div class="compare-half" style="background:${c.printHex};">
                    <div class="compare-pill">
                        <strong>${c.codeBase} ${suffix}P</strong><br>
                        C${c.cPct} M${c.mPct} Y${c.yPct} K${c.kPct}
                    </div>
                </div>
            `;
            applySolidBg(col.querySelector('.solid-c'), c);
            bars.appendChild(col);
        });

        const cmpEl = document.getElementById('compareModal');
        if (cmpEl) {
            cmpEl.classList.remove('is-closing');
            cmpEl.classList.add('open');
        }
    }

    function closeCompareModal() {
        const modal = document.getElementById('compareModal');
        if (App.Motion && App.Motion.closeModalAnimated) App.Motion.closeModalAnimated(modal);
        else if (modal) modal.classList.remove('open');
    }

    function openGuideModal() {
        const modal = document.getElementById('guideModal');
        if (modal) {
            modal.classList.remove('is-closing');
            modal.classList.add('open');
        }
    }

    function closeGuideModal() {
        const modal = document.getElementById('guideModal');
        if (App.Motion && App.Motion.closeModalAnimated) App.Motion.closeModalAnimated(modal);
        else if (modal) modal.classList.remove('open');
    }

    // =========================================================================
    // 12-BIT COLOR FAMILIES HUB (families.html — khớp layout /colors của mẫu)
    // =========================================================================
    const FH_META = {
        red:         { en: 'Shades of Red',          desc: 'Explore vivid reds from coral and tomato to deep crimson and burgundy at 12-bit precision.' },
        orange:      { en: 'Shades of Orange',       desc: 'Warm amber, tangerine, and terracotta tones with smooth transitions across screen and print.' },
        yellow:      { en: 'Shades of Yellow',       desc: 'From soft butter cream and lemon yellow to metallic gold with instant contrast checks.' },
        yellowgreen: { en: 'Shades of Yellow-Green', desc: 'Fresh lime, chartreuse, and olive shades built for modern UI accents and graphics.' },
        green:       { en: 'Shades of Green',        desc: 'Complete emeralds, botanical greens, and deep forest shades at 4,096 levels per channel.' },
        teal:        { en: 'Shades of Teal',         desc: 'Balanced teal, mint, and seafoam shades pairing cool tone clarity with crisp legibility.' },
        cyan:        { en: 'Shades of Cyan',         desc: 'Clear aqua, cyan, and turquoise hues with direct RGB screen vs. CMYK ink comparison.' },
        sky:         { en: 'Shades of Sky',          desc: 'Airy sky blue, azure, and ice tones tailored for dashboards, light UI, and branding.' },
        blue:        { en: 'Shades of Blue',         desc: 'From royal and cobalt to deep navy — preserving 12-bit accuracy across CSS and print exports.' },
        purple:      { en: 'Shades of Purple',       desc: 'Creative lavender, violet, and indigo families for UI design tokens and gradients.' },
        magenta:     { en: 'Shades of Magenta',      desc: 'Bold fuchsia and berry tones clearly highlighting out-of-gamut CMYK print shifts.' },
        pink:        { en: 'Shades of Pink',         desc: 'From soft pastel blush and peach pink to vibrant hot rose for expressive palettes.' },
        neutral:     { en: 'Shades of Neutral',      desc: 'Pure whites, cool grays, slate, and deep charcoal with ultra-fine 12-bit luminance steps.' }
    };

    function fhHueInRange(hue, fam) {
        if (fam.isNeutral) return false;
        const h = ((hue % 360) + 360) % 360;
        const s = ((fam.hStart % 360) + 360) % 360;
        const e = (s + fam.hSpan) % 360;
        return s <= e ? (h >= s && h <= e) : (h >= s || h <= e);
    }

    function fhCountRal(fam) {
        const items = (App.RalTailwind && App.RalTailwind.RAL_ITEMS) || [];
        const { hex8ToRgb12, rgb12ToHsl } = App.ColorMath;
        let cnt = 0;
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            const rgb12 = hex8ToRgb12(it.hex);
            const hsl = rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
            if (fam.isNeutral) {
                if (hsl.s < 0.14 || hsl.l > 0.94 || hsl.l < 0.08) cnt++;
            } else if (hsl.s >= 0.14 && fhHueInRange(hsl.h, fam)) {
                cnt++;
            }
        }
        return cnt;
    }

    function fhBuildStripSwatches(fam, paper, activeBits) {
        const { hslToRgb12 } = App.ColorMath;
        const arr = [];
        if (fam.isNeutral) {
            const ls = [0.97, 0.88, 0.76, 0.62, 0.48, 0.34, 0.21, 0.10];
            for (let i = 0; i < 8; i++) {
                const { r12, g12, b12 } = hslToRgb12(220, 0.04, ls[i]);
                arr.push(computeBridgeColor(r12, g12, b12, null, paper, activeBits));
            }
            return arr;
        }
        const lights = [0.24, 0.34, 0.43, 0.50, 0.57, 0.66, 0.75, 0.84];
        const sats   = [0.84, 0.90, 0.94, 0.96, 0.88, 0.84, 0.82, 0.78];
        for (let i = 0; i < 8; i++) {
            const frac = i / 7;
            const hue = (fam.hStart + frac * fam.hSpan) % 360;
            const { r12, g12, b12 } = hslToRgb12(hue, sats[i], lights[i]);
            arr.push(computeBridgeColor(r12, g12, b12, null, paper, activeBits));
        }
        return arr;
    }

    const FH_POPULAR_SHADES = {
        red: [
            { name: 'Burgundy',       hex: '#800020' },
            { name: 'Scarlet',        hex: '#FF2400' },
            { name: 'Ruby Red',       hex: '#E0115F' },
            { name: 'Cherry Red',     hex: '#D2042D' },
            { name: 'Wine Red',       hex: '#722F37' },
            { name: 'Oxblood',        hex: '#4A0404' },
            { name: 'Carmine',        hex: '#960018' },
            { name: 'Vermilion',      hex: '#E34234' },
            { name: 'Claret',         hex: '#7F1734' },
            { name: 'Brick Red',      hex: '#CB4154' },
            { name: 'Rust Red',       hex: '#8B2500' },
            { name: 'Garnet',         hex: '#733635' },
            { name: 'Sangria',        hex: '#92000A' },
            { name: 'Blood Red',      hex: '#660000' },
            { name: 'Cardinal Red',   hex: '#C41E3A' },
            { name: 'Persimmon Red',  hex: '#D9381E' },
            { name: 'Terracotta Red', hex: '#B84A39' }
        ],
        orange: [
            { name: 'Tangerine',    hex: '#F28500' },
            { name: 'Burnt Orange', hex: '#CC5500' },
            { name: 'Amber',        hex: '#FFBF00' },
            { name: 'Marigold',     hex: '#EAA221' },
            { name: 'Apricot',      hex: '#FBCEB1' },
            { name: 'Peach',        hex: '#FFCBA4' },
            { name: 'Pumpkin',      hex: '#FF7518' },
            { name: 'Rust',         hex: '#B7410E' },
            { name: 'Cinnamon',     hex: '#D2691E' },
            { name: 'Tiger Orange', hex: '#FC6A03' },
            { name: 'Copper',       hex: '#B87333' },
            { name: 'Papaya',       hex: '#FF9E44' },
            { name: 'Ochre',        hex: '#CC7722' },
            { name: 'Saffron',      hex: '#F4C430' }
        ],
        yellow: [
            { name: 'Canary',       hex: '#FFEF00' },
            { name: 'Gold',         hex: '#FFD700' },
            { name: 'Lemon',        hex: '#FFF44F' },
            { name: 'Mustard',      hex: '#FFDB58' },
            { name: 'Honey',        hex: '#EB9605' },
            { name: 'Butter',       hex: '#FCE883' },
            { name: 'Cream',        hex: '#FFFDD0' },
            { name: 'Flax',         hex: '#EEDC82' },
            { name: 'Vanilla',      hex: '#F3E5AB' },
            { name: 'Citrine',      hex: '#E4D00A' },
            { name: 'Sunflower',    hex: '#E4B200' },
            { name: 'Khaki',        hex: '#C3B091' },
            { name: 'Champagne',    hex: '#F7E7CE' },
            { name: 'Dandelion',    hex: '#F0E130' }
        ],
        yellowgreen: [
            { name: 'Lime',         hex: '#84CC16' },
            { name: 'Chartreuse',   hex: '#7FFF00' },
            { name: 'Pear',         hex: '#D1E231' },
            { name: 'Pistachio',    hex: '#93C572' },
            { name: 'Avocado',      hex: '#568203' },
            { name: 'Olive',        hex: '#808000' },
            { name: 'Moss',         hex: '#8A9A5B' },
            { name: 'Apple Green',  hex: '#8DB600' },
            { name: 'Spring Bud',   hex: '#A7FC00' },
            { name: 'Kiwi',         hex: '#8EE53F' },
            { name: 'Peridot',      hex: '#E6E200' },
            { name: 'Acid Green',   hex: '#B0BF1A' }
        ],
        green: [
            { name: 'Emerald',      hex: '#50C878' },
            { name: 'Forest Green', hex: '#228B22' },
            { name: 'Jade',         hex: '#00A86B' },
            { name: 'Sage',         hex: '#9DC183' },
            { name: 'Pine',         hex: '#01796F' },
            { name: 'Basil',        hex: '#32612D' },
            { name: 'Mint Leaf',    hex: '#3EB489' },
            { name: 'Shamrock',     hex: '#009E60' },
            { name: 'Hunter',       hex: '#355E3B' },
            { name: 'Fern',         hex: '#4F7942' },
            { name: 'Juniper',      hex: '#3A5311' },
            { name: 'Malachite',    hex: '#0BDA51' },
            { name: 'Celadon',      hex: '#ACE1AF' },
            { name: 'Viridian',     hex: '#40826D' }
        ],
        teal: [
            { name: 'Teal',         hex: '#008080' },
            { name: 'Seafoam',      hex: '#71EEB8' },
            { name: 'Mint',         hex: '#3EB489' },
            { name: 'Eucalyptus',   hex: '#44D7A8' },
            { name: 'Lagoon',       hex: '#007C7B' },
            { name: 'Verdigris',    hex: '#43B3AE' },
            { name: 'Deep Teal',    hex: '#014D4E' },
            { name: 'Spearmint',    hex: '#45B08C' },
            { name: 'Spruce',       hex: '#0A5F5F' },
            { name: 'Ice Mint',     hex: '#A7F3D0' }
        ],
        cyan: [
            { name: 'Cyan',         hex: '#00FFFF' },
            { name: 'Aqua',         hex: '#00E5FF' },
            { name: 'Turquoise',    hex: '#40E0D0' },
            { name: 'Cerulean',     hex: '#007BA7' },
            { name: 'Tiffany',      hex: '#0ABAB5' },
            { name: 'Electric Cyan',hex: '#00F0FF' },
            { name: 'Peacock',      hex: '#005F69' },
            { name: 'Ice Blue',     hex: '#99FFFF' },
            { name: 'Arctic',       hex: '#57C7D4' },
            { name: 'Caribbean',    hex: '#00CC99' }
        ],
        sky: [
            { name: 'Sky Blue',     hex: '#0EA5E9' },
            { name: 'Azure',        hex: '#007FFF' },
            { name: 'Baby Blue',    hex: '#89CFF0' },
            { name: 'Cornflower',   hex: '#6495ED' },
            { name: 'Glacier',      hex: '#78B7D0' },
            { name: 'Powder Blue',  hex: '#B0E0E6' },
            { name: 'Periwinkle',   hex: '#8EC5FC' },
            { name: 'Steel Sky',    hex: '#4682B4' },
            { name: 'Ice Sky',      hex: '#BAE6FD' },
            { name: 'Pacific',      hex: '#0284C7' }
        ],
        blue: [
            { name: 'Royal Blue',   hex: '#4169E1' },
            { name: 'Cobalt',       hex: '#0047AB' },
            { name: 'Navy',         hex: '#000080' },
            { name: 'Sapphire',     hex: '#0F52BA' },
            { name: 'Ultramarine',  hex: '#192BDB' },
            { name: 'Midnight',     hex: '#191970' },
            { name: 'Denim',        hex: '#1560BD' },
            { name: 'Prussian',     hex: '#003153' },
            { name: 'Electric Blue',hex: '#2563EB' },
            { name: 'Egyptian',     hex: '#1034A6' },
            { name: 'Aegean',       hex: '#1F456E' },
            { name: 'Yale Blue',    hex: '#0E4D92' }
        ],
        purple: [
            { name: 'Amethyst',     hex: '#9966CC' },
            { name: 'Violet',       hex: '#7C3AED' },
            { name: 'Indigo',       hex: '#4F46E5' },
            { name: 'Lavender',     hex: '#B57EDC' },
            { name: 'Plum',         hex: '#673147' },
            { name: 'Grape',        hex: '#6F2DA8' },
            { name: 'Orchid',       hex: '#DA70D6' },
            { name: 'Lilac',        hex: '#C8A2C8' },
            { name: 'Eggplant',     hex: '#311432' },
            { name: 'Iris',         hex: '#5A4FCF' },
            { name: 'Mauve',        hex: '#915F6D' },
            { name: 'Royal Purple', hex: '#7851A9' }
        ],
        magenta: [
            { name: 'Magenta',      hex: '#FF00FF' },
            { name: 'Fuchsia',      hex: '#D946EF' },
            { name: 'Cerise',       hex: '#DE3163' },
            { name: 'Berry',        hex: '#990F4B' },
            { name: 'Mulberry',     hex: '#C54B8C' },
            { name: 'Byzantine',    hex: '#BD33A4' },
            { name: 'Hibiscus',     hex: '#B6316C' },
            { name: 'Jazzberry',    hex: '#A50B5E' },
            { name: 'Neon Violet',  hex: '#E126FF' },
            { name: 'Fandango',     hex: '#B53389' }
        ],
        pink: [
            { name: 'Rose',         hex: '#FF007F' },
            { name: 'Hot Pink',     hex: '#FF69B4' },
            { name: 'Blush',        hex: '#DE5D83' },
            { name: 'Flamingo',     hex: '#FC8EAC' },
            { name: 'Bubblegum',    hex: '#FFC1CC' },
            { name: 'Coral Pink',   hex: '#F88379' },
            { name: 'Salmon Pink',  hex: '#FF91A4' },
            { name: 'Dusty Rose',   hex: '#DCAE96' },
            { name: 'Petal',        hex: '#F9A8D4' },
            { name: 'Watermelon',   hex: '#FC6C85' },
            { name: 'Carnation',    hex: '#FFA6C9' },
            { name: 'Raspberry',    hex: '#E30B5D' }
        ],
        neutral: [
            { name: 'Pure White',   hex: '#FFFFFF' },
            { name: 'Snow',         hex: '#FAFAFA' },
            { name: 'Alabaster',    hex: '#F4F4F5' },
            { name: 'Platinum',     hex: '#E5E4E2' },
            { name: 'Silver',       hex: '#C0C0C0' },
            { name: 'Ash Gray',     hex: '#A1A1AA' },
            { name: 'Pewter',       hex: '#8E8E98' },
            { name: 'Slate',        hex: '#64748B' },
            { name: 'Graphite',     hex: '#4B5563' },
            { name: 'Charcoal',     hex: '#27272A' },
            { name: 'Obsidian',     hex: '#141417' },
            { name: 'Jet Black',    hex: '#09090B' }
        ]
    };

    function fhCollectStandardColors(fam) {
        const out = [];
        const gfx = (App.GraphicPalette && App.GraphicPalette.getFiltered(fam.id)) || [];
        gfx.forEach((it) => {
            const { r12, g12, b12 } = it;
            const hex = App.ColorMath.rgb8ToHex((r12 * 255) / 4095, (g12 * 255) / 4095, (b12 * 255) / 4095);
            out.push({ source: 'pt-gfx', name: it.code, sub: it.toneEn || it.toneVi || 'PT Graphics', hex, r12, g12, b12 });
        });
        const std = (App.StandardPalette && App.StandardPalette.getFiltered(fam.id)) || [];
        std.forEach((it) => {
            const { r12, g12, b12 } = it;
            const hex = App.ColorMath.rgb8ToHex((r12 * 255) / 4095, (g12 * 255) / 4095, (b12 * 255) / 4095);
            out.push({ source: 'pt-std', name: it.code, sub: it.toneEn || it.toneVi || 'PT Interiors', hex, r12, g12, b12 });
        });
        const ralItems = (App.RalTailwind && App.RalTailwind.RAL_ITEMS) || [];
        const { hex8ToRgb12, rgb12ToHsl } = App.ColorMath;
        ralItems.forEach((it) => {
            const rgb12 = hex8ToRgb12(it.hex);
            const hsl = rgb12ToHsl(rgb12.r12, rgb12.g12, rgb12.b12);
            const match = fam.isNeutral
                ? (hsl.s < 0.14 || hsl.l > 0.94 || hsl.l < 0.08)
                : (hsl.s >= 0.14 && fhHueInRange(hsl.h, fam));
            if (match) {
                out.push({ source: 'ral', name: it.name || `RAL ${it.num}`, sub: `ral ${it.num}`, hex: it.hex.toUpperCase(), r12: rgb12.r12, g12: rgb12.g12, b12: rgb12.b12 });
            }
        });
        return out;
    }

    function renderFamilyDetailHero(state, handlers, callbacks) {
        const host = document.getElementById('familyDetailHero');
        if (!host) return;
        const fam = COLOR_FAMILIES.find((f) => f.id === state.familyId) || COLOR_FAMILIES[0];
        const meta = FH_META[fam.id] || { en: `Shades of ${fam.name}`, desc: `Explore the ${fam.name} family at 12-bit precision.` };
        const activeBits = App.State.getActiveBits();
        const { hex8ToRgb12, getRelativeLuminance, calcContrastRatio, hexToRgb8 } = App.ColorMath;

        const popList = (FH_POPULAR_SHADES[fam.id] || []).map((s) => {
            const rgb12 = hex8ToRgb12(s.hex);
            const comp = computeBridgeColor(rgb12.r12, rgb12.g12, rgb12.b12, s.name, state.paper, activeBits);
            return { name: s.name, hex: s.hex.toUpperCase(), comp };
        });

        const allStd = fhCollectStandardColors(fam);
        const stdFilter = state.fhStdFilter || 'all';
        const filteredStd = stdFilter === 'all' ? allStd : allStd.filter((x) => x.source === stdFilter);
        const showAllStd = Boolean(state.fhStdExpanded);
        const visibleStd = showAllStd ? filteredStd.slice(0, 70) : filteredStd.slice(0, 14);

        const inkFor = (hex) => {
            const rgb = hexToRgb8(hex) || { r: 0, g: 0, b: 0 };
            const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            return lum > 0.34 ? '#09090B' : '#FFFFFF';
        };

        // Top 3 reliable text pairings (highest contrast vs white or black)
        const rankedPairs = popList.map((item) => {
            const rgb = hexToRgb8(item.hex) || { r: 0, g: 0, b: 0 };
            const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const rW = calcContrastRatio(lum, 1.0);
            const rB = calcContrastRatio(lum, 0.0);
            const best = rW >= rB ? { on: 'white', fg: '#FFFFFF', ratio: rW } : { on: 'black', fg: '#09090B', ratio: rB };
            return { name: item.name, hex: item.hex, ...best };
        }).sort((a, b) => b.ratio - a.ratio).slice(0, 3);

        const totalNamed = popList.length + allStd.length;

        const enShort = meta.en.replace(/^Shades of\s+/i, '');
        host.innerHTML = `
            <div class="fd-shell">
                <nav class="fh-breadcrumb" aria-label="Breadcrumb">
                    <a href="index.html" class="fh-crumb-link">Home</a>
                    <span class="fh-crumb-sep">/</span>
                    <button type="button" id="fdBackHubLink" class="fd-crumb-btn">Color Families</button>
                    <span class="fh-crumb-sep">/</span>
                    <span class="fh-crumb-current">${meta.en}</span>
                </nav>

                <header class="fd-hero">
                    <h1 class="fd-title">${meta.en}</h1>
                    <p class="fd-subtitle">${meta.desc} Includes <strong>${totalNamed.toLocaleString('en-US')}</strong> shades &amp; standard codes (${popList.length} popular shades + ${allStd.length.toLocaleString('en-US')} PT &amp; RAL codes) plus the <strong>${activeBits}-bit Color Bridge</strong> strip below.</p>
                    <div class="fd-jump-pills">
                        <a href="#fdPopularSec" class="fd-pill-btn">Popular ${enShort} Shades (${popList.length})</a>
                        <a href="#fdStdSec" class="fd-pill-btn">Standard PT &amp; RAL (${allStd.length})</a>
                        <a href="#panelFamily" class="fd-pill-btn fd-pill-accent">${activeBits}-bit Color Bridge ↓</a>
                    </div>
                </header>

                <section id="fdPopularSec" class="fd-sec">
                    <div class="fd-sec-head">
                        <div>
                            <h2 class="fd-sec-title">Popular ${enShort} Shades</h2>
                            <p class="fd-sec-sub">Widely used real-world shades across branding, UI design, interiors, and fashion.</p>
                        </div>
                        <span class="fd-sec-count">${popList.length} curated shades</span>
                    </div>
                    <div class="fd-cards-grid">
                        ${popList.map((it, i) => `
                            <button type="button" class="fd-swatch-card" data-fd-pop="${i}" title="Inspect 12-bit: ${it.name} (${it.hex})">
                                <span class="fd-swatch-top" style="background:${it.hex};color:${inkFor(it.hex)};">
                                    <code>${it.hex}</code>
                                </span>
                                <span class="fd-swatch-bot">
                                    <strong>${it.name}</strong>
                                </span>
                            </button>
                        `).join('')}
                    </div>
                </section>

                <section id="fdStdSec" class="fd-sec">
                    <div class="fd-sec-head">
                        <div>
                            <h2 class="fd-sec-title">Standard PT &amp; RAL ${enShort} Colors</h2>
                            <p class="fd-sec-sub">Official reference codes pulled directly from PT Graphics, PT Interiors &amp; RAL Classic.</p>
                        </div>
                        <span class="fd-sec-count">${filteredStd.length.toLocaleString('en-US')} codes</span>
                    </div>
                    <div class="fd-filter-row">
                        <button type="button" class="fd-chip-btn ${stdFilter === 'all' ? 'is-active' : ''}" data-fd-sfilt="all">All (${allStd.length})</button>
                        <button type="button" class="fd-chip-btn ${stdFilter === 'pt-gfx' ? 'is-active' : ''}" data-fd-sfilt="pt-gfx">PT Graphics (${allStd.filter((x) => x.source === 'pt-gfx').length})</button>
                        <button type="button" class="fd-chip-btn ${stdFilter === 'pt-std' ? 'is-active' : ''}" data-fd-sfilt="pt-std">PT Interiors (${allStd.filter((x) => x.source === 'pt-std').length})</button>
                        <button type="button" class="fd-chip-btn ${stdFilter === 'ral' ? 'is-active' : ''}" data-fd-sfilt="ral">RAL Classic (${allStd.filter((x) => x.source === 'ral').length})</button>
                    </div>
                    <div class="fd-cards-grid">
                        ${visibleStd.map((it, i) => `
                            <button type="button" class="fd-swatch-card" data-fd-std="${i}" title="Inspect 12-bit: ${it.name} (${it.hex})">
                                <span class="fd-swatch-top" style="background:${it.hex};color:${inkFor(it.hex)};">
                                    <code>${it.hex}</code>
                                </span>
                                <span class="fd-swatch-bot">
                                    <strong>${it.name}</strong>
                                    <small>${it.sub}</small>
                                </span>
                            </button>
                        `).join('')}
                    </div>
                    ${filteredStd.length > 14 ? `
                        <div class="fd-more-wrap">
                            <button type="button" id="fdToggleMoreStd" class="fd-pill-btn">
                                ${showAllStd ? 'Show fewer ↑' : `Show ${Math.min(70, filteredStd.length) - visibleStd.length} more codes ↓`}
                            </button>
                        </div>
                    ` : ''}
                </section>

                <section class="fd-sec">
                    <div class="fd-sec-head">
                        <div>
                            <h2 class="fd-sec-title">Reliable text pairings</h2>
                            <p class="fd-sec-sub">Top 3 shades with the highest contrast against white or dark text — click to open Contrast Checker.</p>
                        </div>
                    </div>
                    <div class="fd-pairs-grid">
                        ${rankedPairs.map((pr) => `
                            <button type="button" class="fd-pair-card" data-fd-contrast="${pr.fg.replace('#', '')},${pr.hex.replace('#', '')}" style="background:${pr.hex};color:${pr.fg};">
                                <strong>${pr.name}</strong>
                                <code>${pr.hex}</code>
                                <span>${(Math.floor(pr.ratio * 100) / 100).toFixed(2)}:1 with ${pr.on}</span>
                            </button>
                        `).join('')}
                    </div>
                </section>

                <div class="fd-bridge-divider">
                    <h2 class="fd-sec-title">${activeBits}-bit Color Bridge (${fam.name})</h2>
                    <p class="fd-sec-sub">Explore 56 quantized ${activeBits}-bit/channel swatches comparing RGB screen color against CMYK print output.</p>
                </div>
            </div>
        `;

        const backLink = document.getElementById('fdBackHubLink');
        if (backLink) {
            backLink.addEventListener('click', () => {
                if (document.body && document.body.dataset && document.body.dataset.pageFamily) {
                    if (App.Routes) App.Routes.navigate('families.html');
                    else global.location.href = 'families.html';
                    return;
                }
                state.familyView = 'hub';
                syncControls(state);
                global.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        host.querySelectorAll('[data-fd-pop]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const it = popList[Number(btn.dataset.fdPop)];
                if (!it) return;
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(it.hex, { name: it.name, fam: fam.id, bits: activeBits });
                    return;
                }
                const qs = new URLSearchParams({
                    hex: it.hex.replace('#', ''),
                    name: it.name,
                    fam: fam.id,
                    bits: String(activeBits)
                });
                global.location.href = `color.html?${qs.toString()}`;
            });
        });

        host.querySelectorAll('[data-fd-std]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const it = visibleStd[Number(btn.dataset.fdStd)];
                if (!it) return;
                if ((it.source === 'pt-gfx' || it.source === 'pt-std') && App.Routes && App.Routes.getUrlForPtColor) {
                    const src = it.source === 'pt-std' ? 'standard' : 'graphic';
                    App.Routes.navigate(App.Routes.getUrlForPtColor(it.name, src));
                    return;
                }
                if (it.source === 'ral' && App.Routes && App.Routes.getUrlForRalColor) {
                    const ralNum = String(it.sub || it.name || '').replace(/^ral\s*/i, '').trim();
                    if (/^\d{4}$/.test(ralNum)) {
                        App.Routes.navigate(App.Routes.getUrlForRalColor(ralNum));
                        return;
                    }
                }
                const comp = computeBridgeColor(it.r12, it.g12, it.b12, it.name, state.paper, activeBits);
                comp.toneVi = it.sub;
                comp.isStandardRef = true;
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(comp, { name: it.name, fam: fam.id, bits: activeBits });
                    return;
                }
                if (handlers && handlers.onOpenInspector) handlers.onOpenInspector(comp);
            });
        });

        host.querySelectorAll('[data-fd-sfilt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.fhStdFilter = btn.dataset.fdSfilt;
                state.fhStdExpanded = false;
                renderFamilyDetailHero(state, handlers, callbacks);
            });
        });

        const moreBtn = document.getElementById('fdToggleMoreStd');
        if (moreBtn) {
            moreBtn.addEventListener('click', () => {
                state.fhStdExpanded = !state.fhStdExpanded;
                renderFamilyDetailHero(state, handlers, callbacks);
            });
        }

        host.querySelectorAll('[data-fd-contrast]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const [fg, bg] = btn.dataset.fdContrast.split(',');
                if (handlers && handlers.onOpenTool) handlers.onOpenTool('contrast', { fg, bg });
            });
        });

        // Bottom related color-family links (matches colors.to bottom chips)
        const spreadContainer = document.querySelector('#catalogSpreadMain > .container');
        if (spreadContainer) {
            let navEl = document.getElementById('fdOtherFamiliesNav');
            if (!navEl) {
                navEl = document.createElement('nav');
                navEl.id = 'fdOtherFamiliesNav';
                navEl.className = 'fd-other-families';
                navEl.setAttribute('aria-label', 'Other color families');
                spreadContainer.appendChild(navEl);
            }
            navEl.innerHTML = COLOR_FAMILIES
                .filter((f) => f.id !== fam.id)
                .map((f) => {
                    const fm = FH_META[f.id] || { en: `Shades of ${f.name}` };
                    return `<a href="families.html?family=${f.id}" class="fd-fam-link-chip">${fm.en}</a>`;
                })
                .join('');
        }
    }

    function renderFamilyHub(state, handlers, callbacks) {
        renderFamilyDetailHero(state, handlers, callbacks);
        const host = document.getElementById('familyHubSection');
        if (!host) return;

        const activeBits = App.State.getActiveBits();
        const profile = getBitProfile(activeBits);
        const swatchMode = state.fhSwatchMode === 'cmyk' ? 'cmyk' : 'rgb';
        const query = String(state.fhQuery || '').trim().toLowerCase();

        const gfxTotal = App.GraphicPalette ? App.GraphicPalette.totalCount : 0;
        const stdTotal = App.StandardPalette ? App.StandardPalette.totalCount : 0;
        const ralTotal = (App.RalTailwind && App.RalTailwind.RAL_ITEMS) ? App.RalTailwind.RAL_ITEMS.length : 0;
        const allStdTotal = gfxTotal + stdTotal + ralTotal;

        const hueSpanFmt = (fam) => {
            if (fam.isNeutral) return 'S < 14%';
            const s = Math.round(fam.hStart);
            const e = Math.round((fam.hStart + fam.hSpan) % 360);
            return `H ${s}°–${e}°`;
        };

        const cardsData = COLOR_FAMILIES.map((fam) => {
            const meta = FH_META[fam.id] || { en: `Shades of ${fam.name}`, desc: `Explore the ${fam.name} family at 12-bit precision.` };
            const gfxCnt = App.GraphicPalette ? App.GraphicPalette.getFiltered(fam.id).length : 0;
            const stdCnt = App.StandardPalette ? App.StandardPalette.getFiltered(fam.id).length : 0;
            const ralCnt = fhCountRal(fam);
            const ptCnt = gfxCnt + stdCnt;
            const totalCnt = ptCnt + ralCnt;
            const swatches = fhBuildStripSwatches(fam, state.paper, activeBits);
            return { fam, meta, ptCnt, ralCnt, totalCnt, swatches };
        }).filter((d) => {
            if (!query) return true;
            const hay = `${d.fam.name} ${d.meta.en} ${d.meta.desc} ${d.fam.aliases.join(' ')}`.toLowerCase();
            return hay.includes(query);
        });

        const { hslToRgb12 } = App.ColorMath;
        const rainbowSwatches = [0, 28, 52, 118, 178, 224, 272, 326].map((h) => {
            const { r12, g12, b12 } = hslToRgb12(h, 0.92, 0.56);
            return computeBridgeColor(r12, g12, b12, null, state.paper, activeBits);
        });

        const stepPrecision = activeBits === 12 ? '1/4095 (16× finer than 8-bit)' : (activeBits === 10 ? '1/1023 (4× finer than 8-bit)' : (activeBits === 8 ? '1/255 (standard sRGB)' : '1/63 (compact)'));

        host.innerHTML = `
            <div class="fh-shell">
                <nav class="fh-breadcrumb" aria-label="Breadcrumb">
                    <a href="index.html" class="fh-crumb-link">Home</a>
                    <span class="fh-crumb-sep">/</span>
                    <span class="fh-crumb-current">Color Families</span>
                </nav>

                <header class="fh-hero">
                    <h1 class="fh-title">Color families, shades &amp; ${activeBits}-bit codes<br>by hue</h1>
                    <p class="fh-subtitle">
                        Explore <strong>${COLOR_FAMILIES.length} color families</strong> spanning the full <strong>${profile.shortTotal}</strong> space (R/G/B channels <code>0–${profile.maxVal.toLocaleString('en-US')}</code>), plus <strong>${allStdTotal.toLocaleString('en-US')}</strong> official PT Graphics, PT Interiors &amp; RAL Classic codes with CMYK simulation on <strong>U</strong> / <strong>C</strong> paper.
                    </p>

                    <div class="fh-controls-bar">
                        <div class="fh-bit-group" role="group" aria-label="Select bit depth">
                            ${[6, 8, 10, 12].map((b) => {
                                const bp = getBitProfile(b);
                                const shortLabel = b === 12 ? '68.7B' : (b === 10 ? '1.07B' : (b === 8 ? '16.7M' : '262K'));
                                return `<button type="button" class="fh-bit-btn ${activeBits === b ? 'is-active' : ''}" data-fh-bit="${b}" title="${bp.shortTotal}">${b}-bit <span>${shortLabel}</span></button>`;
                            }).join('')}
                        </div>

                        <div class="fh-mode-group" role="group" aria-label="Swatch preview mode">
                            <button type="button" class="fh-seg-btn ${swatchMode === 'rgb' ? 'is-active' : ''}" data-fh-smode="rgb">RGB Screen</button>
                            <button type="button" class="fh-seg-btn ${swatchMode === 'cmyk' ? 'is-active' : ''}" data-fh-smode="cmyk">CMYK (${state.paper})</button>
                        </div>

                        <div class="fh-paper-group" role="group" aria-label="Paper stock">
                            <button type="button" class="fh-seg-btn ${state.paper === 'U' ? 'is-active' : ''}" data-fh-paper="U">Paper U</button>
                            <button type="button" class="fh-seg-btn ${state.paper === 'C' ? 'is-active' : ''}" data-fh-paper="C">Paper C</button>
                        </div>

                        <input id="fhSearchInput" type="search" value="${(state.fhQuery || '').replace(/"/g, '&quot;')}" class="fh-search-inp" placeholder="Filter families (Red, Blue, Purple...)" aria-label="Filter color families">
                    </div>
                </header>

                <div id="fhGrid" class="fh-grid">
                    ${cardsData.map((d) => {
                        const mid = d.swatches[3] || d.swatches[0];
                        return `
                            <article class="fh-card" data-fh-open="${d.fam.id}" tabindex="0" role="button" aria-label="Open ${d.fam.name} family">
                                <div class="fh-strip" role="group" aria-label="8 ${activeBits}-bit shades of ${d.fam.name}">
                                    ${d.swatches.map((sw, idx) => {
                                        const bgHex = swatchMode === 'cmyk' ? (sw.printHex || sw.hex8) : sw.hex8;
                                        return `<button type="button" class="fh-swatch" data-fh-fam="${d.fam.id}" data-fh-sw="${idx}" style="background:${bgHex};" title="${sw.hex8} · ${activeBits}-bit (${sw.rB},${sw.gB},${sw.bB}) · CMYK ${sw.cPct}/${sw.mPct}/${sw.yPct}/${sw.kPct}" aria-label="Inspect ${sw.hex8}"></button>`;
                                    }).join('')}
                                </div>
                                <div class="fh-card-head">
                                    <h2 class="fh-card-title">${d.meta.en}</h2>
                                    <div class="fh-card-counts">
                                        <strong>${d.totalCnt.toLocaleString('en-US')} codes</strong>
                                        <span>${d.ptCnt} PT · ${d.ralCnt} RAL</span>
                                    </div>
                                </div>
                                <p class="fh-card-desc">${d.meta.desc}</p>
                                <div class="fh-card-foot">
                                    <span class="fh-chip">${hueSpanFmt(d.fam)}</span>
                                    <span class="fh-chip">${activeBits}-bit: 0–${profile.maxVal}</span>
                                    <span class="fh-chip fh-chip-mono">${mid.hex12 || mid.hex8}</span>
                                    <span class="fh-open-lbl">Open ${activeBits}-bit pages →</span>
                                </div>
                            </article>
                        `;
                    }).join('')}

                    ${!query ? `
                        <article class="fh-card fh-card-spectrum" id="fhOpenFreeMix" tabindex="0" role="button" aria-label="Open 12-bit Spectrum">
                            <div class="fh-strip">
                                ${rainbowSwatches.map((sw, idx) => {
                                    const bgHex = swatchMode === 'cmyk' ? (sw.printHex || sw.hex8) : sw.hex8;
                                    return `<button type="button" class="fh-swatch" data-fh-rainbow="${idx}" style="background:${bgHex};" title="${sw.hex8} · ${activeBits}-bit (${sw.rB},${sw.gB},${sw.bB})" aria-label="Inspect ${sw.hex8}"></button>`;
                                }).join('')}
                            </div>
                            <div class="fh-card-head">
                                <h2 class="fh-card-title">Full ${activeBits}-bit Spectrum</h2>
                                <div class="fh-card-counts">
                                    <strong>${formatBigInt(profile.totalColors)} colors</strong>
                                    <span>${profile.levels.toLocaleString('en-US')}³ RGB combinations</span>
                                </div>
                            </div>
                            <p class="fh-card-desc">Explore the entire ${activeBits}-bit color space using 3 R / G / B sliders (0–${profile.maxVal.toLocaleString('en-US')}) with ultra-fine custom stepping.</p>
                            <div class="fh-card-foot">
                                <span class="fh-chip">H 0°–360°</span>
                                <span class="fh-chip">Step: ${stepPrecision}</span>
                                <span class="fh-open-lbl">Open Spectrum →</span>
                            </div>
                        </article>
                    ` : ''}
                </div>

                <section class="fh-specs-card" aria-label="12-bit technical standards">
                    <h2 class="fh-specs-title">${activeBits}-bit Color Depth Specification</h2>
                    <p class="fh-specs-copy">Every swatch across all 13 families is computed through the <strong>${activeBits}-bit/channel</strong> quantizer, supporting live <strong>Screen (RGB)</strong> vs. <strong>Print (CMYK)</strong> simulation on uncoated <code>U</code> / coated <code>C</code> stock.</p>
                    <div class="fh-specs-grid">
                        ${[
                            { b: 6,  title: '6-bit / channel',  val: '262,144',  sub: '64³ · R/G/B 0–63' },
                            { b: 8,  title: '8-bit / channel',  val: '16.7M',    sub: '256³ · R/G/B 0–255 (sRGB)' },
                            { b: 10, title: '10-bit / channel', val: '1.07B',    sub: '1024³ · R/G/B 0–1023 (HDR)' },
                            { b: 12, title: '12-bit / channel', val: '68.7B',    sub: '4096³ · R/G/B 0–4095 (Studio)' }
                        ].map((sp) => `
                            <button type="button" class="fh-spec-tile ${activeBits === sp.b ? 'is-active' : ''}" data-fh-bit="${sp.b}">
                                <span class="fh-spec-lbl">${sp.title}</span>
                                <strong class="fh-spec-val">${sp.val} colors</strong>
                                <span class="fh-spec-sub">${sp.sub}</span>
                            </button>
                        `).join('')}
                    </div>
                </section>
            </div>
        `;

        // Wire interactive events
        host.querySelectorAll('[data-fh-bit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (callbacks && callbacks.onSetBitMode) callbacks.onSetBitMode(btn.dataset.fhBit);
            });
        });
        host.querySelectorAll('[data-fh-smode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.fhSwatchMode = btn.dataset.fhSmode;
                renderFamilyHub(state, handlers, callbacks);
            });
        });
        host.querySelectorAll('[data-fh-paper]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (callbacks && callbacks.onSetPaper) callbacks.onSetPaper(btn.dataset.fhPaper);
            });
        });

        const searchEl = document.getElementById('fhSearchInput');
        if (searchEl) {
            searchEl.addEventListener('input', () => {
                state.fhQuery = searchEl.value;
                const pos = searchEl.selectionStart || searchEl.value.length;
                renderFamilyHub(state, handlers, callbacks);
                const next = document.getElementById('fhSearchInput');
                if (next) {
                    next.focus();
                    next.setSelectionRange(pos, pos);
                }
            });
        }

        host.querySelectorAll('[data-fh-open]').forEach((card) => {
            const open = () => {
                if (callbacks && callbacks.onSelectFamily) callbacks.onSelectFamily(card.dataset.fhOpen);
            };
            card.addEventListener('click', (e) => {
                if (e.target.closest('.fh-swatch')) return;
                open();
            });
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open();
                }
            });
        });

        host.querySelectorAll('[data-fh-sw]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const d = cardsData.find((x) => x.fam.id === btn.dataset.fhFam);
                const sw = d && d.swatches[Number(btn.dataset.fhSw)];
                if (!sw) return;
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(sw, { fam: d.fam.id, bits: activeBits });
                    return;
                }
                const qs = new URLSearchParams({
                    hex: sw.hex8.replace('#', ''),
                    fam: d.fam.id,
                    r12: String(sw.r12),
                    g12: String(sw.g12),
                    b12: String(sw.b12),
                    bits: String(activeBits)
                });
                global.location.href = `color.html?${qs.toString()}`;
            });
        });

        host.querySelectorAll('[data-fh-rainbow]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sw = rainbowSwatches[Number(btn.dataset.fhRainbow)];
                if (!sw) return;
                if (App.Routes && App.Routes.openColorDetail) {
                    App.Routes.openColorDetail(sw, { bits: activeBits });
                    return;
                }
                const qs = new URLSearchParams({
                    hex: sw.hex8.replace('#', ''),
                    r12: String(sw.r12),
                    g12: String(sw.g12),
                    b12: String(sw.b12),
                    bits: String(activeBits)
                });
                global.location.href = `color.html?${qs.toString()}`;
            });
        });

        const freeMixCard = document.getElementById('fhOpenFreeMix');
        if (freeMixCard) {
            const go = () => handlers.onSwitchCatalogMode('linear');
            freeMixCard.addEventListener('click', (e) => {
                if (e.target.closest('.fh-swatch')) return;
                go();
            });
            freeMixCard.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    go();
                }
            });
        }
    }

    App.UI = {
        showToast,
        syncControls,
        renderFamilyHub,
        renderFamilyPills,
        renderGraphicPills,
        renderStandardPills,
        renderSpread,
        renderPinnedTray,
        renderInspectorModal,
        closeInspectorModal,
        renderCompareModal,
        closeCompareModal,
        openGuideModal,
        closeGuideModal
    };
})(window);
