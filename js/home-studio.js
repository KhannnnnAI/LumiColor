(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const {
        hexToRgb8,
        rgb8ToHex,
        hex8ToRgb12,
        computeBridgeColor,
        getRelativeLuminance,
        calcContrastRatio
    } = App.ColorMath;

    function getTextColorOnHex(hex) {
        const rgb = hexToRgb8(hex) || { r: 128, g: 128, b: 128 };
        const lum = getRelativeLuminance(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        return lum > 0.36 ? '#0B0B0F' : '#FFFFFF';
    }

    const SAVED_PALETTES_KEY = 'lumi_home_saved_palettes_v1';

    const HOME_PALETTES = [
        { id: 'hs-1',  name: 'Cyber Prism',      cat: 'Neon / Tech', colors: ['#09EAEC', '#2563EB', '#A855F7', '#0F172A'] },
        { id: 'hs-2',  name: 'Poster Pop',       cat: 'Đồ họa PT',   colors: ['#FF5E7E', '#FFD166', '#1CC792', '#1F2937'] },
        { id: 'hs-3',  name: 'Gỗ Óc Chó & Kem',  cat: 'Nội thất PT', colors: ['#EFEAE2', '#CBB092', '#7C5A43', '#2E2520'] },
        { id: 'hs-4',  name: 'Aurora Glow',      cat: 'Neon / Tech', colors: ['#00F5D4', '#6366F1', '#EC4899', '#F59E0B'] },
        { id: 'hs-5',  name: 'Sage Minimal',     cat: 'Nội thất PT', colors: ['#F2F5F2', '#C7D3C9', '#75917A', '#2B3A2E'] },
        { id: 'hs-6',  name: 'Editorial Soft',   cat: 'Pastel',      colors: ['#FDE2E4', '#E2ECE9', '#CDDAFD', '#6D6875'] },
        { id: 'hs-7',  name: 'Sunset Brand',     cat: 'Đồ họa PT',   colors: ['#F43F5E', '#FB923C', '#FACC15', '#1E1B4B'] },
        { id: 'hs-8',  name: 'Beton & Đồng',     cat: 'Nội thất PT', colors: ['#E5E7EB', '#9CA3AF', '#B45309', '#1F2937'] },
        { id: 'hs-9',  name: 'Dreamy Lilac',     cat: 'Pastel',      colors: ['#F3E8FF', '#DDD6FE', '#A5F3FC', '#4C1D95'] },
        { id: 'hs-10', name: 'Swiss Poster',     cat: 'Đồ họa PT',   colors: ['#111111', '#E63946', '#F4A261', '#F1FAEE', '#1D3557'] },
        { id: 'hs-11', name: 'Tokyo Midnight',   cat: 'Neon / Tech', colors: ['#0B1021', '#1E1B4B', '#6366F1', '#EC4899', '#F43F5E'] },
        { id: 'hs-12', name: 'Warm Terracotta',  cat: 'Nội thất PT', colors: ['#292524', '#7C2D12', '#C2410C', '#FDBA74', '#FFF7ED'] },
        { id: 'hs-13', name: 'Obsidian Neon',    cat: 'Neon / Tech', colors: ['#09090B', '#18181B', '#22C55E', '#06B6D4', '#F8FAFC'] },
        { id: 'hs-14', name: 'Crimson Luxury',   cat: 'Đồ họa PT',   colors: ['#0A0A0A', '#450A0A', '#991B1B', '#E11D48', '#FFE4E6'] },
        { id: 'hs-15', name: 'Oceanic Pastel',   cat: 'Pastel',      colors: ['#E0F2FE', '#BAE6FD', '#7DD3FC', '#38BDF8', '#0C4A6E'] }
    ];

    const GRAD_PRESETS = [
        { colors: ['#09EAEC', '#A855F7', '#FE667B'], angle: 120 },
        { colors: ['#09EAEC', '#3B82F6', '#A855F7'], angle: 120 },
        { colors: ['#EC4899', '#F97316', '#FACC15'], angle: 45 },
        { colors: ['#10B981', '#06B6D4', '#6366F1'], angle: 135 },
        { colors: ['#F43F5E', '#C084FC', '#38BDF8'], angle: 90 }
    ];

    const FAN_CARDS = [
        { hex: '#09EAEC', name: 'Lumi Cyan',    grad: 'linear-gradient(175deg, #09EAEC, #2563EB)' },
        { hex: '#A855F7', name: 'Neon Violet',  grad: 'linear-gradient(175deg, #A855F7, #EC4899)' },
        { hex: '#FE667B', name: 'Sunset Coral', grad: 'linear-gradient(175deg, #FE667B, #F59E0B)' },
        { hex: '#10B981', name: 'Studio Mint',  grad: 'linear-gradient(175deg, #34D399, #059669)' }
    ];

    const STUDIO_TOOLS = [
        { id: 'picker',      type: 'tool', title: 'Color Picker',       sub: 'Hút & lấy mẫu màu chính xác',          accent: '#06B6D4' },
        { id: 'extractor',   type: 'tool', title: 'Image Extractor',    sub: 'Tách bảng màu nổi bật từ ảnh',          accent: '#F97316' },
        { id: 'gradient',    type: 'tool', title: 'Gradient Studio',    sub: 'Tạo CSS linear/OKLAB mượt không xỉn',   accent: '#A855F7' },
        { id: 'contrast',    type: 'tool', title: 'Contrast Checker',   sub: 'WCAG 2.2 & APCA-W3 + Auto-fix',         accent: '#22C55E' },
        { id: 'ui-theme',    type: 'tool', title: 'UI Theme Studio',    sub: 'Live preview 4 demo + export 10 hệ',    accent: '#6366F1' },
        { id: 'tailwind',    type: 'tool', title: 'Tailwind Colors',    sub: '22 nhóm · 242 màu HEX & OKLCH',         accent: '#38BDF8' },
        { id: 'palette-gen', type: 'tool', title: 'Palette Generator',  sub: 'Sinh bảng phối 5 màu hài hòa',          accent: '#EC4899' },
        { id: 'converter',   type: 'tool', title: 'Color Converter',    sub: 'HEX, RGB, HSL, OKLCH, CMYK, PT, RAL',   accent: '#EAB308' },
        { id: 'mixer',       type: 'tool', title: 'Color Mixer',        sub: 'Trộn màu tuyến tính & OKLab',           accent: '#F43F5E' },
        { id: 'linear',      type: 'mode', title: 'Full 12-bit Spectrum', sub: 'Khám phá & pha tự do 68,7 tỷ màu',    accent: '#14B8A6' }
    ];

    const homeState = {
        activeCat: 'Tất cả',
        activeLabTab: 'gradient', // 'gradient' | 'mixer'
        savedIds: loadSavedIds(),
        g1: '#09EAEC',
        g2: '#A855F7',
        g3: '#FE667B',
        gAngle: 120,
        gpIdx: 0,
        mixA: '#09EAEC',
        mixB: '#A855F7',
        mixRatio: 50
    };

    function loadSavedIds() {
        try {
            const raw = global.localStorage.getItem(SAVED_PALETTES_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(arr) ? arr : []);
        } catch (err) {
            return new Set();
        }
    }

    function persistSavedIds() {
        try {
            global.localStorage.setItem(SAVED_PALETTES_KEY, JSON.stringify(Array.from(homeState.savedIds)));
        } catch (err) { /* ignore */ }
    }

    function makeBridge(hex, codeBase, state) {
        const rgb12 = hex8ToRgb12(hex);
        const c = computeBridgeColor(rgb12.r12, rgb12.g12, rgb12.b12, codeBase || null, state.paper, App.State.getActiveBits());
        if (codeBase) c.isStandardRef = true;
        return c;
    }

    function shiftHex(hex, amount) {
        const rgb = hexToRgb8(hex) || { r: 99, g: 102, b: 241 };
        const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
        if (amount >= 0) {
            return rgb8ToHex(
                clamp(rgb.r + (255 - rgb.r) * amount),
                clamp(rgb.g + (255 - rgb.g) * amount),
                clamp(rgb.b + (255 - rgb.b) * amount)
            );
        }
        const f = 1 + amount;
        return rgb8ToHex(clamp(rgb.r * f), clamp(rgb.g * f), clamp(rgb.b * f));
    }

    function render(state, handlers) {
        const mount = document.getElementById('homeStudioContent');
        if (!mount) return;

        const families = (App.Constants && App.Constants.COLOR_FAMILIES) ? App.Constants.COLOR_FAMILIES : [];
        const gfxCount = App.GraphicPalette ? App.GraphicPalette.totalCount.toLocaleString('vi-VN') : '1.762';
        const stdCount = App.StandardPalette ? App.StandardPalette.totalCount.toLocaleString('vi-VN') : '2.314';
        const ralCount = App.RalTailwind && App.RalTailwind.RAL_ITEMS ? App.RalTailwind.RAL_ITEMS.length.toLocaleString('vi-VN') : '216';
        const twCount = App.RalTailwind && App.RalTailwind.TAILWIND_FLAT ? App.RalTailwind.TAILWIND_FLAT.length.toLocaleString('vi-VN') : '242';
        const cotyList = (App.RalTailwind && App.RalTailwind.PT_COLORS_OF_YEAR) ? App.RalTailwind.PT_COLORS_OF_YEAR : [];

        mount.innerHTML = `
            <div class="hs2-shell">
                <!-- 1. HERO DOCK: Tối giản sang trọng + Quạt màu Studio 3D + dải 13 nhóm màu -->
                <div class="hs2-hero-dock">
                    <header class="hs2-hero">
                        <div class="hs2-hero-glow" aria-hidden="true"></div>
                        <div class="hs2-hero-main">
                            <div class="hs2-hero-content">
                                <h1 class="hs2-title">Illuminate your palette</h1>
                                <p class="hs2-subtitle">
                                    Tra cứu mã màu chuẩn PT / RAL / Tailwind, so sánh màn hình RGB vs mực in CMYK, kiểm tra tương phản WCAG 2.2 &amp; APCA-W3, tạo dải gradient OKLAB và khám phá không gian 12-bit trong một giao diện.
                                </p>
                                <div class="hs2-hero-btns">
                                    <button type="button" class="hs2-btn-white" id="hsCtaExplore">
                                        <span>Khám phá bảng màu</span>
                                    </button>
                                    <button type="button" class="hs2-btn-dark" id="hsCtaPicker">
                                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>
                                        <span>Mở Color Picker</span>
                                    </button>
                                    <button type="button" class="hs2-text-link" id="hsCtaLinear">Pha màu 12-bit →</button>
                                </div>
                                <div class="hs2-stats-bar">
                                    <span><strong>${gfxCount}</strong> PT Đồ họa</span>
                                    <span><strong>${stdCount}</strong> PT Nội thất</span>
                                    <span><strong>${ralCount}</strong> RAL</span>
                                    <span><strong>${twCount}</strong> Tailwind</span>
                                    <span><strong>68,7B</strong> 12-bit</span>
                                    <span><strong id="hsHeroSavedCount">${homeState.savedIds.size}</strong> Đã lưu</span>
                                </div>
                            </div>

                            <!-- Quạt màu Studio 3D (không nền rối phía sau) -->
                            <div class="hs2-hero-deck-wrap">
                                <div class="hs2-deck-stage" id="hsHeroDeck">
                                    ${FAN_CARDS.map((card, i) => `
                                        <button type="button" class="hs2-deck-card" data-i="${i}" data-hex="${card.hex}" data-name="${card.name}" style="background:${card.grad};" aria-label="Mở trang màu ${card.name} ${card.hex}">
                                            <span class="hs2-chip-hex" title="Bấm để sao chép ${card.hex}">${card.hex}</span>
                                            <span class="hs2-chip-name">${card.name}</span>
                                        </button>
                                    `).join('')}
                                    <div class="hs2-deck-rivet" aria-hidden="true"></div>
                                </div>
                                <div class="hs2-deck-caption">
                                    <span>Rê chuột để xòe quạt · Bấm thẻ để mở trang màu</span>
                                </div>
                            </div>
                        </div>
                    </header>
                </div>

                <!-- 2. BỐN KHO MÃ MÀU CHỦ LỰC -->
                <section class="hs2-section" aria-label="Kho mã màu chủ lực">
                    <div class="hs2-catalog-grid">
                        <button type="button" class="hs2-cat-card" data-hs-mode="family">
                            <span class="hs2-cat-bar" style="background:linear-gradient(90deg,#EF4444,#F59E0B,#22C55E,#0EA5E9,#A855F7)"></span>
                            <div class="hs2-cat-top">
                                <h3>Nhóm màu</h3>
                                <span class="hs2-cat-arrow">›</span>
                            </div>
                            <p>13 nhóm sắc độ đầy đủ chuẩn 6 / 8 / 10 / 12-bit RGB ↔ CMYK.</p>
                            <code class="hs2-cat-meta">13 families · 68,7 tỷ màu</code>
                        </button>

                        <button type="button" class="hs2-cat-card" data-hs-mode="graphic">
                            <span class="hs2-cat-bar" style="background:linear-gradient(90deg,#6366F1,#EC4899)"></span>
                            <div class="hs2-cat-top">
                                <h3>Đồ họa PT</h3>
                                <span class="hs2-cat-arrow">›</span>
                            </div>
                            <p>Thư viện mã Solid, Neon &amp; Pastel cho thiết kế thương hiệu và in ấn.</p>
                            <code class="hs2-cat-meta">${gfxCount} mã chuẩn</code>
                        </button>

                        <button type="button" class="hs2-cat-card" data-hs-mode="standard">
                            <span class="hs2-cat-bar" style="background:linear-gradient(90deg,#D97706,#FB7185)"></span>
                            <div class="hs2-cat-top">
                                <h3>Nội thất PT</h3>
                                <span class="hs2-cat-arrow">›</span>
                            </div>
                            <p>Sắc màu vải, sơn tường, gỗ &amp; vật liệu kiến trúc đối chiếu U / C.</p>
                            <code class="hs2-cat-meta">${stdCount} mã chuẩn</code>
                        </button>

                        <div class="hs2-cat-card hs2-cat-dual">
                            <span class="hs2-cat-bar" style="background:linear-gradient(90deg,#10B981,#06B6D4,#38BDF8)"></span>
                            <div class="hs2-dual-head">
                                <h3>Hệ màu chuẩn hóa</h3>
                                <code class="hs2-cat-meta">${ralCount} RAL · ${twCount} TW</code>
                            </div>
                            <p>Truy cập nhanh bảng sơn châu Âu RAL Classic &amp; thang Tailwind v3/v4.</p>
                            <div class="hs2-dual-actions">
                                <button type="button" class="hs2-chip-btn" data-hs-tool="ral">RAL Classic →</button>
                                <button type="button" class="hs2-chip-btn" data-hs-tool="tailwind">Tailwind CSS →</button>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 3. STUDIO BENTO: GRADIENT CSS & PHA MÀU / WCAG SONG SONG -->
                <section class="hs2-section" id="hsStudioSection">
                    <div class="hs2-sec-head">
                        <div>
                            <h2>Studio tương tác nhanh</h2>
                            <p>Tạo gradient CSS mượt hoặc trộn 2 màu kiểm tra tương phản WCAG 2.2 song song ngay tại trang chủ.</p>
                        </div>
                    </div>

                    <div class="hs2-bento">
                        <!-- Trái: Gradient CSS -->
                        <div class="hs2-card hs2-span-6 hs2-lab-panel">
                            <div class="hs2-card-head-row">
                                <div>
                                    <h3>Gradient CSS Studio</h3>
                                    <p>Bấm vào khung màu để sao chép CSS gradient ngay lập tức.</p>
                                </div>
                                <button type="button" class="hs2-chip-btn" id="hsOpenFullGradBtn">Mở full studio →</button>
                            </div>

                            <div class="hs2-grad-preview" id="hsGradPreview" role="button" tabindex="0" title="Bấm để sao chép CSS gradient">
                                <span class="hs2-code-badge" id="hsGradCodeTag"></span>
                                <span class="hs2-copy-hint">Bấm để copy CSS</span>
                            </div>
                            <div class="hs2-lab-controls">
                                <div class="hs2-wells">
                                    <button type="button" class="hs2-well" id="hsG1" data-hs-hex="${homeState.g1}" style="background:${homeState.g1};" aria-label="Màu đầu (${homeState.g1})" title="Chọn màu đầu"></button>
                                    <button type="button" class="hs2-well" id="hsG2" data-hs-hex="${homeState.g2}" style="background:${homeState.g2};" aria-label="Màu giữa (${homeState.g2})" title="Chọn màu giữa"></button>
                                    <button type="button" class="hs2-well" id="hsG3" data-hs-hex="${homeState.g3}" style="background:${homeState.g3};" aria-label="Màu cuối (${homeState.g3})" title="Chọn màu cuối"></button>
                                </div>
                                <div class="hs2-slider-wrap">
                                    <span class="hs2-ctrl-lbl">Góc <strong id="hsGAngleVal">${homeState.gAngle}°</strong></span>
                                    <input type="range" class="hs2-range" id="hsGAngle" min="0" max="360" value="${homeState.gAngle}">
                                </div>
                                <button type="button" class="hs2-btn-dark hs2-btn-sm" id="hsRandGradBtn">Đổi preset</button>
                            </div>
                        </div>

                        <!-- Phải: Pha màu & WCAG + 60-30-10 -->
                        <div class="hs2-card hs2-span-6 hs2-lab-panel">
                            <div class="hs2-card-head-row">
                                <div>
                                    <h3>Pha màu &amp; kiểm tra WCAG</h3>
                                    <p>Trộn 2 sắc độ và xem ngay màu chữ tối ưu theo chuẩn WCAG 2.2.</p>
                                </div>
                                <button type="button" class="hs2-chip-btn" id="hsOpenFullContrastBtn">Mở Contrast →</button>
                            </div>

                            <div class="hs2-mixer-preview" id="hsMixerResult" role="button" tabindex="0" title="Bấm để sao chép mã HEX đã trộn">
                                <span class="hs2-mixer-hex" id="hsMixHex">#59A0F2</span>
                                <span class="hs2-contrast-chip" id="hsContrastBadge"></span>
                            </div>
                            <div class="hs2-lab-controls">
                                <div class="hs2-wells">
                                    <label class="hs2-well-lbl"><button type="button" class="hs2-well" id="hsMixA" data-hs-hex="${homeState.mixA}" style="background:${homeState.mixA};" aria-label="Màu A (${homeState.mixA})" title="Chọn màu A"></button> A</label>
                                    <label class="hs2-well-lbl"><button type="button" class="hs2-well" id="hsMixB" data-hs-hex="${homeState.mixB}" style="background:${homeState.mixB};" aria-label="Màu B (${homeState.mixB})" title="Chọn màu B"></button> B</label>
                                </div>
                                <div class="hs2-slider-wrap">
                                    <span class="hs2-ctrl-lbl">Tỉ lệ <strong id="hsMixRatioVal">${homeState.mixRatio}%</strong></span>
                                    <input type="range" class="hs2-range" id="hsMixRatio" min="0" max="100" value="${homeState.mixRatio}">
                                </div>
                                <button type="button" class="hs2-btn-white hs2-btn-sm" id="hsCopyMixBtn">Copy HEX</button>
                                <button type="button" class="hs2-btn-dark hs2-btn-sm" id="hsInspectMixBtn">So CMYK</button>
                            </div>
                            <div class="hs2-rule-bar" aria-label="Quy tắc phối màu 60-30-10">
                                <div style="flex:6;background:#1A1A20;color:#E4E4E7;">60% Nền</div>
                                <div style="flex:3;background:#3F3F46;color:#FFFFFF;">30% Phụ</div>
                                <div id="hsRuleAccent" style="flex:1;background:${homeState.mixA};color:#09090B;">10%</div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 4. HỆ SINH THÁI CÔNG CỤ -->
                <section class="hs2-section" aria-label="Tất cả công cụ">
                    <div class="hs2-sec-head">
                        <div>
                            <h2>Hệ sinh thái công cụ LUMI</h2>
                            <p>Đầy đủ 10 công cụ thiết kế &amp; chuyển đổi hoạt động tức thì trên trình duyệt.</p>
                        </div>
                        <button type="button" class="hs2-chip-btn" data-hs-tool="all">Xem tất cả →</button>
                    </div>
                    <div class="hs2-tools-grid">
                        ${STUDIO_TOOLS.map((t) => `
                            <button type="button" class="hs2-tool-tile" ${t.type === 'mode' ? `data-hs-mode="${t.id}"` : `data-hs-tool="${t.id}"`}>
                                <span class="hs2-tool-dot" style="background:${t.accent};"></span>
                                <strong>${t.title}</strong>
                                <span>${t.sub}</span>
                            </button>
                        `).join('')}
                    </div>
                </section>

                <!-- 5. COLOR OF THE YEAR (PT 2000–2026) -->
                ${cotyList.length ? `
                <section class="hs2-section" id="hsCotySection">
                    <div class="hs2-sec-head">
                        <div>
                            <h2>Color of the Year (2000 – 2026)</h2>
                            <p>${cotyList.length} sắc màu biểu tượng — bấm thẻ để mở trang chi tiết của màu đó.</p>
                        </div>
                        <div class="hs2-coty-nav">
                            <button type="button" class="hs2-icon-btn" id="hsCotyPrev" aria-label="Cuộn trái">‹</button>
                            <button type="button" class="hs2-icon-btn" id="hsCotyNext" aria-label="Cuộn phải">›</button>
                            <button type="button" class="hs2-chip-btn" id="hsOpenAllCotyBtn">Xem tất cả →</button>
                        </div>
                    </div>
                    <div class="hs2-coty-strip" id="hsCotyStrip" role="list">
                        ${cotyList.map((item) => `
                            <button type="button" class="hs2-coty-card" data-coty-hex="${item.hex}" data-coty-code="${item.code}" role="listitem">
                                <div class="hs2-coty-swatch" style="background:${item.hex};color:${getTextColorOnHex(item.hex)};">
                                    <span class="hs2-coty-year">${item.year}</span>
                                </div>
                                <div class="hs2-coty-meta">
                                    <div class="hs2-coty-name">${item.name}</div>
                                    <code class="hs2-coty-code">${item.code}</code>
                                </div>
                            </button>
                        `).join('')}
                    </div>
                </section>
                ` : ''}

                <!-- 6. BỘ PHỐI MÀU THỊNH HÀNH -->
                <section class="hs2-section" id="hsPalettesSection">
                    <div class="hs2-sec-head">
                        <div>
                            <h2>Bộ phối màu thịnh hành</h2>
                            <p>Rê chuột để mở rộng ô màu &amp; hiện HEX, bấm vào màu để mở trang chi tiết của màu đó.</p>
                        </div>
                        <div class="hs2-filter-row" id="hsFilterRow">
                            ${['Tất cả', 'Đồ họa PT', 'Nội thất PT', 'Neon / Tech', 'Pastel', 'Đã lưu'].map((cat) => `
                                <button type="button" class="hs2-filter-pill ${homeState.activeCat === cat ? 'active' : ''}" data-hs-cat="${cat}">${cat}</button>
                            `).join('')}
                        </div>
                    </div>
                    <div class="hs2-pal-grid" id="hsPalGrid"></div>
                </section>

                <!-- 7. GUIDE 3 CỘT (đồng bộ Tailwind / Gradient / Contrast) -->
                <section class="hs2-guide-grid" aria-label="Hướng dẫn nhanh">
                    <div>
                        <h3>Chuẩn độ sâu màu 12-bit</h3>
                        <p>Chuyển đổi tức thì giữa <code class="hs2-code">6-bit</code> (262K), <code class="hs2-code">8-bit</code> (16,7M), <code class="hs2-code">10-bit</code> (1,07B) và <code class="hs2-code">12-bit</code> (68,7B) trên toàn bộ nhóm màu và công cụ pha màu.</p>
                        <button type="button" class="hs2-guide-link" data-hs-mode="family">Mở 13 nhóm màu chuẩn</button>
                    </div>
                    <div>
                        <h3>So sánh RGB vs CMYK (U/C)</h3>
                        <p>Mọi màu PT, RAL và bảng phối đều hỗ trợ kiểm tra độ lệch màn hình sRGB so với bản in CMYK trên giấy nhám Uncoated (U) và giấy bóng Coated (C).</p>
                        <button type="button" class="hs2-guide-link" data-hs-mode="graphic">Mở thư viện Đồ họa PT</button>
                    </div>
                    <div>
                        <h3>Sẵn sàng cho dự án mới?</h3>
                        <p>Lấy mẫu màu trực tiếp bằng Color Picker Studio, sinh thang Tailwind v4 <code class="hs2-code">@theme</code> hoặc xem trước giao diện thực tế trong UI Theme Studio.</p>
                        <button type="button" class="hs2-guide-link" data-hs-tool="picker">Mở Color Picker Studio</button>
                    </div>
                </section>
            </div>
        `;

        // --- Bind điều hướng chung ---
        mount.querySelectorAll('[data-hs-mode]').forEach((btn) => {
            btn.addEventListener('click', () => handlers.onSwitchCatalogMode(btn.dataset.hsMode));
        });
        mount.querySelectorAll('[data-hs-tool]').forEach((btn) => {
            btn.addEventListener('click', () => handlers.onOpenTool(btn.dataset.hsTool));
        });

        document.getElementById('hsCtaExplore').addEventListener('click', () => {
            const sec = document.getElementById('hsPalettesSection');
            if (sec) sec.scrollIntoView({ behavior: 'smooth' });
        });
        document.getElementById('hsCtaPicker').addEventListener('click', () => handlers.onOpenTool('picker'));
        document.getElementById('hsCtaLinear').addEventListener('click', () => handlers.onSwitchCatalogMode('linear'));

        const btnAllCoty = document.getElementById('hsOpenAllCotyBtn');
        if (btnAllCoty) {
            btnAllCoty.addEventListener('click', () => handlers.onOpenTool('pt', { source: 'coty' }));
        }

        // --- Subtle ambient glow preview cho quạt 3D ---
        const heroEl = mount.querySelector('.hs2-hero');
        const setHeroTint = (hex) => {
            if (!heroEl) return;
            if (!hex) {
                heroEl.classList.remove('hs2-has-tint');
                heroEl.style.removeProperty('--hs-hover-tint');
                return;
            }
            heroEl.style.setProperty('--hs-hover-tint', hex);
            heroEl.classList.add('hs2-has-tint');
        };

        // --- Quạt màu 3D (bấm thẻ mở trang màu riêng, bấm badge HEX để copy) ---
        const deckEl = document.getElementById('hsHeroDeck');
        mount.querySelectorAll('#hsHeroDeck .hs2-deck-card').forEach((card) => {
            card.addEventListener('mouseenter', () => setHeroTint(card.dataset.hex));
            card.addEventListener('focus', () => setHeroTint(card.dataset.hex));
            const hexBadge = card.querySelector('.hs2-chip-hex');
            if (hexBadge) {
                hexBadge.addEventListener('click', (e) => {
                    e.stopPropagation();
                    handlers.onCopy(card.dataset.hex, 'HEX');
                });
            }
            card.addEventListener('click', () => {
                const rawHex = String(card.dataset.hex || '').replace(/^#/, '').toUpperCase();
                const name = card.dataset.name || '';
                const rgb = hexToRgb8(card.dataset.hex);
                let famId = '';
                if (rgb && App.ColorMath && App.ColorMath.rgb12ToHsl && App.ColorMath.findClosestFamilyId) {
                    const r12 = Math.round((rgb.r * 4095) / 255);
                    const g12 = Math.round((rgb.g * 4095) / 255);
                    const b12 = Math.round((rgb.b * 4095) / 255);
                    const { h, s } = App.ColorMath.rgb12ToHsl(r12, g12, b12);
                    famId = App.ColorMath.findClosestFamilyId(h, s) || '';
                }
                const qs = new URLSearchParams({ hex: rawHex });
                if (name) qs.set('name', name);
                if (famId) qs.set('fam', famId);
                qs.set('bits', '8');
                global.location.href = `color.html?${qs.toString()}`;
            });
        });
        if (deckEl) {
            deckEl.addEventListener('mouseleave', () => setHeroTint(null));
        }

        // --- COTY scroll arrows + PT Inspector modal ---
        const cotyStrip = document.getElementById('hsCotyStrip');
        const cotyPrev = document.getElementById('hsCotyPrev');
        const cotyNext = document.getElementById('hsCotyNext');
        if (cotyStrip && cotyPrev && cotyNext) {
            cotyPrev.addEventListener('click', () => cotyStrip.scrollBy({ left: -460, behavior: 'smooth' }));
            cotyNext.addEventListener('click', () => cotyStrip.scrollBy({ left: 460, behavior: 'smooth' }));
        }
        mount.querySelectorAll('[data-coty-code]').forEach((card) => {
            card.addEventListener('click', () => {
                const code = card.dataset.cotyCode;
                const url = App.Routes && App.Routes.getUrlForPtColor
                    ? App.Routes.getUrlForPtColor(code, 'coty')
                    : `pt-color.html?code=${encodeURIComponent(code)}&source=coty`;
                global.location.href = url;
            });
        });

        // --- Direct studio buttons ---
        document.getElementById('hsOpenFullGradBtn').addEventListener('click', () => {
            const stops = [homeState.g1, homeState.g2, homeState.g3].map((c) => c.replace(/^#/, '')).join(',');
            handlers.onOpenTool('gradient', { stops, angle: homeState.gAngle });
        });
        document.getElementById('hsOpenFullContrastBtn').addEventListener('click', () => {
            handlers.onOpenTool('contrast');
        });

        // Helper dùng bảng chọn màu tùy chỉnh của LumiColor (không dùng popup gốc hệ điều hành)
        const setWellColor = (btn, hex) => {
            const clean = String(hex || '#09EAEC').toUpperCase();
            btn.dataset.hsHex = clean;
            btn.style.background = clean;
        };
        const bindWellPopover = (btn, onPick) => {
            btn.addEventListener('click', () => {
                const current = btn.dataset.hsHex || '#09EAEC';
                if (App.ToolsSuite && App.ToolsSuite.openColorPopover) {
                    App.ToolsSuite.openColorPopover(btn, current, (newHex) => {
                        setWellColor(btn, newHex);
                        onPick(String(newHex).toUpperCase());
                    });
                }
            });
        };

        // --- Gradient Lab ---
        const g1 = document.getElementById('hsG1');
        const g2 = document.getElementById('hsG2');
        const g3 = document.getElementById('hsG3');
        const gAngle = document.getElementById('hsGAngle');
        const gAngleVal = document.getElementById('hsGAngleVal');
        const gradPreview = document.getElementById('hsGradPreview');
        const gradCodeTag = document.getElementById('hsGradCodeTag');

        const updateGrad = () => {
            homeState.g1 = (g1.dataset.hsHex || homeState.g1).toUpperCase();
            homeState.g2 = (g2.dataset.hsHex || homeState.g2).toUpperCase();
            homeState.g3 = (g3.dataset.hsHex || homeState.g3).toUpperCase();
            homeState.gAngle = parseInt(gAngle.value, 10) || 0;
            const css = `linear-gradient(${homeState.gAngle}deg, ${homeState.g1}, ${homeState.g2}, ${homeState.g3})`;
            gradPreview.style.background = css;
            gradCodeTag.textContent = css;
            gAngleVal.textContent = `${homeState.gAngle}°`;
        };
        [g1, g2, g3].forEach((btn) => bindWellPopover(btn, updateGrad));
        gAngle.addEventListener('input', updateGrad);
        const copyGrad = () => handlers.onCopy(`background: ${gradCodeTag.textContent};`, 'CSS Gradient');
        gradPreview.addEventListener('click', copyGrad);
        gradPreview.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copyGrad(); }
        });
        document.getElementById('hsRandGradBtn').addEventListener('click', (e) => {
            homeState.gpIdx = (homeState.gpIdx + 1) % GRAD_PRESETS.length;
            const p = GRAD_PRESETS[homeState.gpIdx];
            setWellColor(g1, p.colors[0]);
            setWellColor(g2, p.colors[1]);
            setWellColor(g3, p.colors[2]);
            gAngle.value = String(p.angle);
            updateGrad();
            if (App.Motion) {
                App.Motion.pulse(gradPreview);
                App.Motion.pulse(e.currentTarget);
            }
        });
        updateGrad();

        // --- Mixer + WCAG Lab ---
        const mixA = document.getElementById('hsMixA');
        const mixB = document.getElementById('hsMixB');
        const mixRatio = document.getElementById('hsMixRatio');
        const mixRatioVal = document.getElementById('hsMixRatioVal');
        const mixResult = document.getElementById('hsMixerResult');
        const mixHex = document.getElementById('hsMixHex');
        const contrastBadge = document.getElementById('hsContrastBadge');
        const ruleAccent = document.getElementById('hsRuleAccent');
        let currentMixedHex = '#59A0F2';

        const updateMix = () => {
            homeState.mixA = (mixA.dataset.hsHex || homeState.mixA).toUpperCase();
            homeState.mixB = (mixB.dataset.hsHex || homeState.mixB).toUpperCase();
            homeState.mixRatio = parseInt(mixRatio.value, 10) || 0;
            const a = hexToRgb8(homeState.mixA) || { r: 9, g: 234, b: 236 };
            const b = hexToRgb8(homeState.mixB) || { r: 168, g: 85, b: 247 };
            const t = homeState.mixRatio / 100;
            const r = Math.round(a.r * (1 - t) + b.r * t);
            const g = Math.round(a.g * (1 - t) + b.g * t);
            const bl = Math.round(a.b * (1 - t) + b.b * t);
            currentMixedHex = rgb8ToHex(r, g, bl);

            const lum = getRelativeLuminance(r / 255, g / 255, bl / 255);
            const cWhite = calcContrastRatio(1.0, lum);
            const cDark = calcContrastRatio(lum, 0.0);
            const useDark = cDark > cWhite;
            const best = (Math.floor(Math.max(cWhite, cDark) * 100) / 100).toFixed(2);
            const grade = Number(best) >= 7 ? 'AAA' : (Number(best) >= 4.5 ? 'AA' : 'Chữ lớn');

            mixResult.style.background = currentMixedHex;
            mixResult.style.color = useDark ? '#0B0B0F' : '#FFFFFF';
            mixHex.textContent = currentMixedHex;
            contrastBadge.textContent = `Chữ ${useDark ? 'tối' : 'trắng'} · WCAG ${best}:1 (${grade})`;
            mixRatioVal.textContent = `${homeState.mixRatio}%`;

            if (ruleAccent) {
                ruleAccent.style.background = currentMixedHex;
                ruleAccent.style.color = useDark ? '#0B0B0F' : '#FFFFFF';
            }
        };
        [mixA, mixB].forEach((btn) => bindWellPopover(btn, updateMix));
        mixRatio.addEventListener('input', updateMix);
        const copyMix = () => handlers.onCopy(currentMixedHex, 'HEX');
        mixResult.addEventListener('click', copyMix);
        mixResult.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copyMix(); }
        });
        document.getElementById('hsCopyMixBtn').addEventListener('click', copyMix);
        document.getElementById('hsInspectMixBtn').addEventListener('click', () => {
            const cleanHex = String(currentMixedHex || '#59A0F2').replace(/^#/, '').toUpperCase();
            handlers.onOpenTool('hex-to-cmyk', { hex: cleanHex });
        });
        updateMix();

        // --- Bộ phối màu thịnh hành ---
        const palGrid = document.getElementById('hsPalGrid');
        const heroSavedEl = document.getElementById('hsHeroSavedCount');

        const renderPalGrid = (shouldWave) => {
            const list = HOME_PALETTES.filter((p) => {
                if (homeState.activeCat === 'Đã lưu') return homeState.savedIds.has(p.id);
                if (homeState.activeCat === 'Tất cả') return true;
                return p.cat === homeState.activeCat;
            });

            if (list.length === 0) {
                palGrid.innerHTML = `<div class="hs2-empty-box">Chưa có bảng màu nào trong mục <strong>${homeState.activeCat}</strong>. Hãy bấm "♡ Lưu" trên các bộ màu bạn thích nhé!</div>`;
                return;
            }

            palGrid.innerHTML = list.map((p) => {
                const isFav = homeState.savedIds.has(p.id);
                const swatches = p.colors.map((c) => {
                    const fg = getTextColorOnHex(c);
                    return `<button type="button" style="background:${c};--sw-fg:${fg};" data-hs-hex="${c}" aria-label="Xem chi tiết màu ${c}" title="Mở trang chi tiết ${c}">${c}</button>`;
                }).join('');
                return `
                    <article class="hs2-pal-card">
                        <div class="hs2-pal-colors">${swatches}</div>
                        <div class="hs2-pal-info">
                            <div>
                                <div class="hs2-pal-name">${p.name}</div>
                                <div class="hs2-pal-cat">${p.cat}</div>
                            </div>
                            <div class="hs2-pal-btns">
                                <button type="button" class="hs2-fav-btn ${isFav ? 'saved' : ''}" data-hs-fav="${p.id}">${isFav ? '♥ Đã lưu' : '♡ Lưu'}</button>
                            </div>
                        </div>
                    </article>
                `;
            }).join('');

            palGrid.querySelectorAll('[data-hs-hex]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const hex = btn.dataset.hsHex;
                    const cleanHex = String(hex || '').replace(/^#/, '').toUpperCase();
                    const rgb = hexToRgb8(hex);
                    let famId = '';
                    if (rgb && App.ColorMath && App.ColorMath.rgb12ToHsl && App.ColorMath.findClosestFamilyId) {
                        const r12 = Math.round((rgb.r * 4095) / 255);
                        const g12 = Math.round((rgb.g * 4095) / 255);
                        const b12 = Math.round((rgb.b * 4095) / 255);
                        const { h, s } = App.ColorMath.rgb12ToHsl(r12, g12, b12);
                        famId = App.ColorMath.findClosestFamilyId(h, s) || '';
                    }
                    const qs = new URLSearchParams({ hex: cleanHex });
                    if (famId) qs.set('fam', famId);
                    qs.set('bits', '8');
                    global.location.href = `color.html?${qs.toString()}`;
                });
            });
            palGrid.querySelectorAll('[data-hs-fav]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const id = btn.dataset.hsFav;
                    if (homeState.savedIds.has(id)) homeState.savedIds.delete(id);
                    else homeState.savedIds.add(id);
                    persistSavedIds();
                    if (heroSavedEl) {
                        heroSavedEl.textContent = String(homeState.savedIds.size);
                        if (App.Motion) App.Motion.pulse(heroSavedEl);
                    }
                    renderPalGrid(false);
                });
            });

            if (shouldWave && App.Motion) {
                App.Motion.triggerWave(palGrid, '.hs2-pal-card', 15, 'lm-enter-up');
            }
        };

        mount.querySelectorAll('#hsFilterRow [data-hs-cat]').forEach((pill) => {
            pill.addEventListener('click', () => {
                homeState.activeCat = pill.dataset.hsCat;
                mount.querySelectorAll('#hsFilterRow [data-hs-cat]').forEach((el) => {
                    el.classList.toggle('active', el === pill);
                });
                renderPalGrid(true);
            });
        });
        renderPalGrid(false);

        if (App.Motion) {
            App.Motion.observe(mount);
            App.Motion.runHeroCounters(mount);
        }
    }

    App.HomeStudio = { render };
})(window);
