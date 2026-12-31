(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const ICON_COPY = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    const ICON_CHECK = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`;
    const ICON_SEARCH = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/></svg>`;
    const ICON_CHEVRON = `<svg class="paint-dd-chev" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;
    const ICON_BRUSH = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/><path d="M14.5 17.5 4.5 15"/></svg>`;
    const ICON_EYE = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const ICON_DOWNLOAD = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;

    const DOCX_FILES = [
        {
            brandId: 'dulux',
            name: 'Dulux',
            file: 'Tong_hop_bang_mau_Dulux_Viet_Nam.docx',
            url: 'assets/downloads/paint-charts/Tong_hop_bang_mau_Dulux_Viet_Nam.docx',
            size: '3.0 MB'
        },
        {
            brandId: 'kova',
            name: 'KOVA',
            file: 'Tong_Hop_Bang_Mau_KOVA.docx',
            url: 'assets/downloads/paint-charts/Tong_Hop_Bang_Mau_KOVA.docx',
            size: '262 KB'
        },
        {
            brandId: 'mykolor',
            name: 'MyKolor',
            file: 'Tong_Hop_Bang_Mau_MyKolor.docx',
            url: 'assets/downloads/paint-charts/Tong_Hop_Bang_Mau_MyKolor.docx',
            size: '161 KB'
        },
        {
            brandId: 'jymec',
            name: 'JYMEC',
            file: 'Tong_Hop_Bang_Mau_JYMEC.docx',
            url: 'assets/downloads/paint-charts/Tong_Hop_Bang_Mau_JYMEC.docx',
            size: '150 KB'
        },
        {
            brandId: 'nippon',
            name: 'Nippon Paint',
            file: 'Tong_Hop_Bang_Mau_Nippon.docx',
            url: 'assets/downloads/paint-charts/Tong_Hop_Bang_Mau_Nippon.docx',
            size: '92 KB'
        },
        {
            brandId: 'expo',
            name: 'Expo',
            file: 'Tong_Hop_Bang_Mau_Expo.docx',
            url: 'assets/downloads/paint-charts/Tong_Hop_Bang_Mau_Expo.docx',
            size: '585 KB'
        }
    ];

    const FAMILY_SWATCH = {
        white: '#F4F3EF',
        grey: '#9CA3AF',
        brown: '#A68362',
        red: '#C16D7E',
        pink: '#E6A9B3',
        orange: '#DD883A',
        yellow: '#F8AF1C',
        lime: '#A4A93A',
        green: '#527143',
        teal: '#0098A4',
        blue: '#25485C',
        violet: '#546894',
        uv: '#3B7EA1',
        // JYMEC families
        offwhite: '#F1EAD8',
        coral: '#D47B5E',
        beige: '#B8A084',
        taupe: '#9C8A88',
        mauve: '#9F6D72',
        // Nippon families
        premium: '#C0CCCF',
        gr: '#8E9396',
        cv: '#B8C4BA',
        roof: '#B07058'
    };

    const TONE_SWATCH = {
        all: 'linear-gradient(135deg, #F5F5F4 0%, #A8A29E 50%, #292524 100%)',
        // Dulux tones
        deep: 'linear-gradient(135deg, #853643, #25485C)',
        pastel: 'linear-gradient(135deg, #F6C6B8, #B8E1DC)',
        white: 'linear-gradient(135deg, #FFFFFF, #EAE8E1)',
        'neutral-light': 'linear-gradient(135deg, #D9D5CE, #B4AFA6)',
        'neutral-dark': 'linear-gradient(135deg, #6B6660, #343333)',
        // KOVA tones
        'very-white': 'linear-gradient(135deg, #FFFFFF, #EFEFED)',
        'off-white': 'linear-gradient(135deg, #F5EFE4, #E3D9C7)',
        neutral: 'linear-gradient(135deg, #C7B9A5, #8E7F6B)',
        'clear-bright': 'linear-gradient(135deg, #F4A259, #2A9D8F)',
        'soft-muted': 'linear-gradient(135deg, #A9B0A6, #8A817C)',
        accent: 'linear-gradient(135deg, #8F3E3A, #25485C)'
    };

    const ROOM_SCENES = [
        {
            id: 'dining',
            label: 'Dining Room',
            desc: 'Dining table · Red pendant',
            alt: 'Minimalist dining room preview illustrating paint color',
            img: 'assets/images/rooms/paint-hero.jpg',
            light: 'assets/images/rooms/paint-hero-wall-light.png?v=17',
            sun: 'assets/images/rooms/paint-hero-wall-sun.png?v=17',
            fg: 'assets/images/rooms/paint-hero-fg.png?v=1',
            chromaWall: false
        },
        {
            id: 'living',
            label: 'Living Room',
            desc: 'Sofa · Brass lamp',
            alt: 'Minimalist living room preview illustrating paint color',
            img: 'assets/images/rooms/paint-living.jpg',
            light: 'assets/images/rooms/paint-living-wall-light.png?v=3',
            sun: 'assets/images/rooms/paint-living-wall-sun.png?v=3',
            fg: 'assets/images/rooms/paint-living-fg.png?v=1',
            chromaWall: true
        },
        {
            id: 'bedroom',
            label: 'Bedroom',
            desc: 'Wood bed · Bedside lamp',
            alt: 'Minimalist bedroom preview illustrating paint color',
            img: 'assets/images/rooms/paint-bedroom.jpg',
            light: 'assets/images/rooms/paint-bedroom-wall-light.png?v=3',
            sun: 'assets/images/rooms/paint-bedroom-wall-sun.png?v=3',
            fg: 'assets/images/rooms/paint-bedroom-fg.png?v=1',
            chromaWall: true
        }
    ];

    const PAGE_SIZE_THRESHOLD = 400;
    const PAGE_SIZE_STEP = 120;

    function buildBrands() {
        const list = [];
        if (App.DuluxData) {
            list.push({
                id: 'dulux',
                name: 'Dulux',
                dropdownSub: 'Dulux Vietnam Color Chart',
                heroSub: `${App.DuluxData.DULUX_PAINTS.length.toLocaleString('en-US')} colors from Dulux Vietnam`,
                sectionSub: 'Official Dulux Vietnam interior & exterior paint chart — 8 standard color families × 48 shades each (extracted from the Dulux Vietnam catalog).',
                searchPlaceholder: 'Find paint (name, Dulux code, HEX, CCC...)',
                matchLabel: 'Match HEX to Dulux',
                matchSub: 'Enter or pick any color to find the 6 closest Dulux paint matches using perceptual OKLab ΔE.',
                collectionsTitle: 'Dulux Color Collections',
                collectionsSub: '4 featured ColourFutures™ trend collections accompanying the Dulux Vietnam Color Chart.',
                collectionsLinkText: 'Explore on dulux.vn ↗',
                webLabel: 'View on dulux.vn ↗',
                defaultWebUrl: 'https://www.dulux.vn/vi/mau-sac-bang-mau',
                codeLabel: 'Dulux Code',
                extraSpecLabel: 'CCC Code',
                getExtraSpecValue: (p) => p.ccc || '—',
                relatedTitle: 'Closest Dulux Colors',
                emptyHint: 'Try clearing filters or searching by English name, Dulux code (e.g. 80RR), HEX, or CCC code.',
                disclaimerHtml: `<strong>Color disclaimer:</strong> All ${App.DuluxData.DULUX_PAINTS.length.toLocaleString('en-US')} Dulux colors (code <code>XXYY LL/CCC</code>, HEX, RGB, LRV, tone group &amp; CCC code) are extracted from the <em>Dulux Vietnam Color Chart</em> (source: <a href="https://www.dulux.vn/vi/mau-sac-bang-mau" target="_blank" rel="noopener noreferrer">dulux.vn</a>). Because screen rendering and lighting vary, always verify with a physical ColourBook or paint sample before application.`,
                heroFeatureIds: [
                    'dulux-3000985',
                    'dulux-3000844',
                    'dulux-3000888',
                    'dulux-3000961',
                    'dulux-3001081',
                    'dulux-3000937',
                    'dulux-3000995'
                ],
                defaultPaintId: 'dulux-3000937',
                paints: App.DuluxData.DULUX_PAINTS,
                families: App.DuluxData.DULUX_FAMILIES,
                tones: App.DuluxData.DULUX_TONES,
                collections: App.DuluxData.DULUX_COLLECTIONS,
                findNearest: App.DuluxData.findNearestDulux,
                quickChips: [
                    { id: 'bright', label: 'White & Ultra-Light (LRV ≥ 83)', test: (p) => p.lrv >= 83 }
                ]
            });
        }
        if (App.KovaData) {
            list.push({
                id: 'kova',
                name: 'KOVA',
                dropdownSub: 'KOVA Vietnam Color Chart',
                heroSub: `${App.KovaData.KOVA_PAINTS.length.toLocaleString('en-US')} colors from KOVA Vietnam`,
                sectionSub: 'Official KOVA Vietnam decorative paint chart — 10 standard tone groups, 4 paint bases (S/T/D/A), 50 Best Sellers & 115 Modern Colors.',
                searchPlaceholder: 'Find paint (name, KOVA code, HEX, base S/T/D/A...)',
                matchLabel: 'Match HEX to KOVA',
                matchSub: 'Enter or pick any color to find the 6 closest KOVA paint matches using perceptual OKLab ΔE.',
                collectionsTitle: 'KOVA Color Collections',
                collectionsSub: '4 curated collections from the KOVA Paint Color Chart catalog.',
                collectionsLinkText: 'Explore on kovapaint.com ↗',
                webLabel: 'View on kovapaint.com ↗',
                defaultWebUrl: 'https://kovapaint.com/tim-kiem-bang-mau',
                codeLabel: 'KOVA Code',
                extraSpecLabel: 'Paint Base',
                getExtraSpecValue: (p) => (p.base ? `Base ${p.base}` : '—'),
                relatedTitle: 'Closest KOVA Colors',
                emptyHint: 'Try clearing filters or searching by English name, KOVA code (e.g. 86-0011, G043GY), HEX, or base (S/T/D/A).',
                disclaimerHtml: `<strong>Color disclaimer:</strong> All ${App.KovaData.KOVA_PAINTS.length.toLocaleString('en-US')} KOVA colors (NCS &amp; internal codes, name, HEX, RGB, paint base S/T/D/A &amp; collections) are extracted from the <em>KOVA Paint Color Chart</em> (source: <a href="https://kovapaint.com/tim-kiem-bang-mau" target="_blank" rel="noopener noreferrer">kovapaint.com</a>). Always verify with a physical KOVA fan deck or test patch before application.`,
                heroFeatureIds: [
                    'kova-42-2567', // Foggy Night
                    'kova-06-3447', // Ebony Blue
                    'kova-55-0732', // Tan Hedgehog
                    'kova-18-3104', // Burnt Pumpkin
                    'kova-07-3423', // Antique Oak
                    'kova-86-0011', // Quiet Yoga (default white)
                    'kova-33-2165'  // Golden Sage
                ],
                defaultPaintId: 'kova-86-0011',
                paints: App.KovaData.KOVA_PAINTS,
                families: App.KovaData.KOVA_FAMILIES,
                tones: App.KovaData.KOVA_TONES,
                collections: App.KovaData.KOVA_COLLECTIONS,
                findNearest: App.KovaData.findNearestKova,
                quickChips: [
                    { id: 'best', label: '50 Best Sellers ★', test: (p) => p.tags && p.tags.includes('best') },
                    { id: 'modern', label: '115 Modern Colors ◆', test: (p) => p.tags && p.tags.includes('modern') },
                    { id: 'bright', label: 'Ultra-Light (LRV ≥ 83)', test: (p) => p.lrv >= 83 }
                ]
            });
        }
        if (App.MyKolorData) {
            list.push({
                id: 'mykolor',
                name: 'MyKolor',
                dropdownSub: 'MyKolor Vietnam Color Chart',
                heroSub: `${App.MyKolorData.MYKOLOR_PAINTS.length.toLocaleString('en-US')} colors from MyKolor Vietnam`,
                sectionSub: 'Official MyKolor decorative paint chart — 7 classic tone families (1,090 colors) & Mykolor Touch UV Protect collection (289 colors).',
                searchPlaceholder: 'Find paint (name, T90xxx/T95xxx, HEX, UV...)',
                matchLabel: 'Match HEX to MyKolor',
                matchSub: 'Enter or pick any color to find the 6 closest MyKolor paint matches using perceptual OKLab ΔE.',
                collectionsTitle: 'MyKolor Color Collections',
                collectionsSub: '4 featured groups & collections from the MyKolor Paint Color Chart catalog.',
                collectionsLinkText: 'Explore on mykolortphcm.com ↗',
                webLabel: 'View on mykolortphcm.com ↗',
                defaultWebUrl: 'https://mykolortphcm.com/bang-mau',
                codeLabel: 'MyKolor Code',
                extraSpecLabel: 'Paint Line',
                getExtraSpecValue: (p) => (p.series === 'uv' ? 'Touch UV Protect' : 'Classic Palette'),
                relatedTitle: 'Closest MyKolor Colors',
                emptyHint: 'Try clearing filters or searching by English name, MyKolor code (e.g. T90001, T95031), HEX, or UV Protect.',
                disclaimerHtml: `<strong>Color disclaimer:</strong> All ${App.MyKolorData.MYKOLOR_PAINTS.length.toLocaleString('en-US')} MyKolor colors (1,090 classic + 289 Mykolor Touch UV Protect) are extracted from the <em>MyKolor Paint Color Chart</em> (source: <a href="https://mykolortphcm.com/bang-mau" target="_blank" rel="noopener noreferrer">mykolortphcm.com</a>). Always verify with an official MyKolor fan deck before application.`,
                heroFeatureIds: [
                    'mykolor-t90693', // Calm Sea
                    'mykolor-t91077', // Fast Life
                    'mykolor-t95031', // Fair Glow (UV)
                    'mykolor-t90452', // Orange Utan
                    'mykolor-t90218', // Cinnamon Powder
                    'mykolor-t90001', // Purity (default white)
                    'mykolor-t90932'  // Backyard
                ],
                defaultPaintId: 'mykolor-t90001',
                paints: App.MyKolorData.MYKOLOR_PAINTS,
                families: App.MyKolorData.MYKOLOR_FAMILIES,
                tones: App.MyKolorData.MYKOLOR_TONES,
                collections: App.MyKolorData.MYKOLOR_COLLECTIONS,
                findNearest: App.MyKolorData.findNearestMyKolor,
                quickChips: [
                    { id: 'uv', label: 'UV Protect', test: (p) => p.series === 'uv' },
                    { id: 'classic', label: 'Classic', test: (p) => p.series === 'classic' },
                    { id: 'bright', label: 'Ultra-Light (LRV ≥ 83)', test: (p) => p.lrv >= 83 }
                ]
            });
        }
        if (App.JymecData) {
            list.push({
                id: 'jymec',
                name: 'JYMEC',
                dropdownSub: 'JYMEC Vietnam Color Chart',
                heroSub: `${App.JymecData.JYMEC_PAINTS.length.toLocaleString('en-US')} colors from JYMEC Vietnam`,
                sectionSub: 'JYMEC decorative paint chart — 11 standard fan deck groups (10 groups × 120 shades plus 32 Off-White shades).',
                searchPlaceholder: 'Find paint (name, JM 101-1 / OW-1-1, HEX...)',
                matchLabel: 'Match HEX to JYMEC',
                matchSub: 'Enter or pick any color to find the 6 closest JYMEC paint matches using perceptual OKLab ΔE.',
                collectionsTitle: 'JYMEC Color Collections',
                collectionsSub: '4 featured fan deck groups from the JYMEC Paint Color Chart.',
                collectionsLinkText: 'Explore on sonjymec.com ↗',
                webLabel: 'View on sonjymec.com ↗',
                defaultWebUrl: 'https://sonjymec.com/bang-mau-son/',
                codeLabel: 'JYMEC Code',
                extraSpecLabel: 'Shade Step',
                getExtraSpecValue: (p) => (p.step ? `Step -${p.step}${p.isExtra ? ' (extra)' : ''}` : '—'),
                relatedTitle: 'Closest JYMEC Colors',
                emptyHint: 'Try clearing filters or searching by English name, JYMEC code (e.g. JM 101-1, OW-1-1), or HEX.',
                disclaimerHtml: `<strong>Color disclaimer:</strong> All ${App.JymecData.JYMEC_PAINTS.length.toLocaleString('en-US')} JYMEC colors (1,225 catalog swatches + 7 supplemental coordination shades) are extracted from the <em>JYMEC Paint Color Chart</em> (source: <a href="https://sonjymec.com/bang-mau-son/" target="_blank" rel="noopener noreferrer">sonjymec.com</a>). Always verify with a physical JYMEC fan deck before application.`,
                heroFeatureIds: [
                    'jymec-jm-145-3', // Cool And Collected
                    'jymec-jm-033-6', // Deep Lake
                    'jymec-jm-180-3', // Deborahs Delight
                    'jymec-jm-106-6', // Copper Penny
                    'jymec-jm-189-6', // Royal Masterpiece
                    'jymec-jm-158-1', // Jamila (default white)
                    'jymec-jm-081-5'  // Bay Laurel
                ],
                defaultPaintId: 'jymec-jm-158-1',
                paints: App.JymecData.JYMEC_PAINTS,
                families: App.JymecData.JYMEC_FAMILIES,
                tones: App.JymecData.JYMEC_TONES,
                collections: App.JymecData.JYMEC_COLLECTIONS,
                findNearest: App.JymecData.findNearestJymec,
                quickChips: [
                    { id: 'offwhite', label: 'Off-White', test: (p) => p.family === 'offwhite' },
                    { id: 'step1', label: 'Lightest (-1)', test: (p) => p.step === 1 },
                    { id: 'step6', label: 'Deepest (-6)', test: (p) => p.step === 6 }
                ]
            });
        }
        if (App.NipponData) {
            list.push({
                id: 'nippon',
                name: 'Nippon Paint',
                dropdownSub: 'Nippon Paint Vietnam Color Chart',
                heroSub: `${App.NipponData.NIPPON_PAINTS.length.toLocaleString('en-US')} colors from Nippon Paint Vietnam`,
                sectionSub: 'Nippon Paint Vietnam premium catalog — Premium Collection (205), Off-White (95) & Roof Tile Colors (8).',
                searchPlaceholder: 'Find paint (name, GR/CV/OW/11R-1R, HEX...)',
                matchLabel: 'Match HEX to Nippon',
                matchSub: 'Enter or pick any color to find the 6 closest Nippon Paint matches using perceptual OKLab ΔE.',
                collectionsTitle: 'Nippon Paint Color Collections',
                collectionsSub: '3 primary collections extracted from the Nippon Paint Vietnam catalog (10/2021 edition).',
                collectionsLinkText: 'Explore on nipponpaint.com.vn ↗',
                webLabel: 'View on nipponpaint.com.vn ↗',
                defaultWebUrl: 'https://www.nipponpaint.com.vn/vi/mau-sac',
                codeLabel: 'Nippon Code',
                extraSpecLabel: 'Collection',
                getExtraSpecValue: (p) => {
                    const col = p.colGroup === 'offwhite' ? 'Off-White' : (p.colGroup === 'roof' ? 'Roof Tile' : 'Premium Collection');
                    return p.pageLbl ? `${col} (${p.pageLbl})` : col;
                },
                relatedTitle: 'Closest Nippon Colors',
                emptyHint: 'Try clearing filters or searching by English name, Nippon code (e.g. GR-51, CV-25, OW005, 12R-2R), or HEX.',
                disclaimerHtml: `<strong>Color disclaimer:</strong> All ${App.NipponData.NIPPON_PAINTS.length.toLocaleString('en-US')} Nippon Paint colors are extracted directly from RGB vector data in the <em>Nippon Paint Vietnam Premium Catalog</em> (source: <a href="https://www.nipponpaint.com.vn/vi/mau-sac" target="_blank" rel="noopener noreferrer">nipponpaint.com.vn</a>). Actual finish colors vary by lighting and surface; verify with a physical swatch card before application.`,
                heroFeatureIds: [
                    'nippon-nippon-gr-51', // Nippon GR-51
                    'nippon-15r-5r',       // Moss Rock
                    'nippon-20a-3p',       // Powder Puff
                    'nippon-12r-2r',       // Orange Berry
                    'nippon-18r-8r',       // Rustic Brown
                    'nippon-ow005',        // Sonnie Glow (default white)
                    'nippon-11r-1r'        // Sea Alga
                ],
                defaultPaintId: 'nippon-ow005',
                paints: App.NipponData.NIPPON_PAINTS,
                families: App.NipponData.NIPPON_FAMILIES,
                tones: App.NipponData.NIPPON_TONES,
                collections: App.NipponData.NIPPON_COLLECTIONS,
                findNearest: App.NipponData.findNearestNippon,
                quickChips: [
                    { id: 'premium', label: 'Premium Collection', test: (p) => p.colGroup === 'premium' },
                    { id: 'offwhite', label: 'Off-White', test: (p) => p.colGroup === 'offwhite' },
                    { id: 'roof', label: 'Roof Tile', test: (p) => p.colGroup === 'roof' }
                ]
            });
        }
        if (App.ExpoData) {
            list.push({
                id: 'expo',
                name: 'Expo',
                dropdownSub: 'Expo Vietnam Color Chart',
                heroSub: `${App.ExpoData.EXPO_PAINTS.length.toLocaleString('en-US')} unique colors from Expo Paint`,
                sectionSub: 'Expo Paint color chart — 169 unique codes across 11 charts (Interior, Exterior, Poly Alkyd Enamel & Metal 2in1 / 2K).',
                searchPlaceholder: 'Find paint (name, 307/M385/F910, HEX, line...)',
                matchLabel: 'Match HEX to Expo',
                matchSub: 'Enter or pick any color to find the 6 closest Expo paint matches using perceptual OKLab ΔE.',
                collectionsTitle: 'Expo Paint Lines',
                collectionsSub: '4 primary product lines extracted from the Expo Paint Color Chart (11 charts).',
                collectionsLinkText: 'Explore on sieuthison.vn ↗',
                webLabel: 'View on sieuthison.vn ↗',
                defaultWebUrl: 'https://sieuthison.vn/bang-mau-son-expo/',
                codeLabel: 'Expo Code',
                extraSpecLabel: 'Applicable Lines',
                getExtraSpecValue: (p) => (p.lineNames && p.lineNames.length ? `${p.lineNames.length} lines` : '—'),
                relatedTitle: 'Closest Expo Colors',
                emptyHint: 'Try clearing filters or searching by English name, Expo code (e.g. 307, M385, F910), HEX, or product line.',
                disclaimerHtml: `<strong>Color disclaimer:</strong> All ${App.ExpoData.EXPO_PAINTS.length.toLocaleString('en-US')} unique Expo colors (deduplicated from 404 entries across 11 charts, including matte <code>F</code> variants) are extracted from the <em>Expo Paint Color Chart</em> (source: <a href="https://sieuthison.vn/bang-mau-son-expo/" target="_blank" rel="noopener noreferrer">sieuthison.vn</a>). Always verify with an official Expo fan deck before application.`,
                heroFeatureIds: [
                    'expo-910',  // Light Gray
                    'expo-574',  // Green Wave
                    'expo-4062', // Brush Mark
                    'expo-225',  // Burnt Brown
                    'expo-154a', // Bordeau Brown
                    'expo-804',  // Bridard (default white)
                    'expo-5023'  // Harvest Flame
                ],
                defaultPaintId: 'expo-804',
                paints: App.ExpoData.EXPO_PAINTS,
                families: App.ExpoData.EXPO_FAMILIES,
                tones: App.ExpoData.EXPO_TONES,
                collections: App.ExpoData.EXPO_COLLECTIONS,
                findNearest: App.ExpoData.findNearestExpo,
                quickChips: [
                    { id: 'interior', label: 'Interior', test: (p) => p.groups && p.groups.includes('interior') },
                    { id: 'exterior', label: 'Exterior', test: (p) => p.groups && p.groups.includes('exterior') },
                    { id: 'oil', label: 'Enamel / Oil', test: (p) => p.groups && p.groups.includes('oil') },
                    { id: 'metal', label: 'Metal', test: (p) => p.groups && p.groups.includes('metal') }
                ]
            });
        }
        return list;
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getContrastInk(hex) {
        const rgb = App.ColorMath.hexToRgb8(hex) || { r: 255, g: 255, b: 255 };
        const lum = App.ColorMath.getRelativeLuminance(rgb.r, rgb.g, rgb.b);
        return lum > 0.38 ? '#141416' : '#FFFFFF';
    }

    function copyWithToast(text, label, btnEl) {
        App.Exporter.copyText(
            text,
            label,
            (lbl, val) => App.UI && App.UI.showToast(`Copied ${lbl}: ${val}`),
            () => App.UI && App.UI.showToast('Could not copy automatically.', true)
        );
        if (btnEl) {
            const orig = btnEl.innerHTML;
            btnEl.classList.add('is-copied');
            const svg = btnEl.querySelector('svg');
            if (svg) svg.outerHTML = ICON_CHECK;
            clearTimeout(btnEl._copyTimer);
            btnEl._copyTimer = setTimeout(() => {
                btnEl.innerHTML = orig;
                btnEl.classList.remove('is-copied');
            }, 900);
        }
    }

    function makeBridgeItem(paint) {
        const rgb12 = App.ColorMath.hex8ToRgb12(paint.hex);
        const paper = (App.State && App.State.data && App.State.data.paper) || 'U';
        const bits = (App.State && App.State.getActiveBits && App.State.getActiveBits()) || 8;
        return App.ColorMath.computeBridgeColor(
            rgb12.r12,
            rgb12.g12,
            rgb12.b12,
            `${paint.brand} ${paint.code}`,
            paper,
            bits
        );
    }

    function initPaintPage() {
        const mount = document.getElementById('paintPageMain');
        const BRANDS = buildBrands();
        if (!mount || !BRANDS.length) return;

        const { normalizeText, hexToRgb8, rgb8ToHex, rgb8ToCmyk, srgbToOklch } = App.ColorMath;
        const params = App.Routes ? App.Routes.readQueryParams() : {};

        const getBrandById = (id) => BRANDS.find((b) => b.id === id) || BRANDS[0];

        // Auto-detect brand from ?brand= or ?paint= prefix
        let initialBrandId = (params.brand || '').toLowerCase();
        if (!initialBrandId && params.paint) {
            if (params.paint.startsWith('kova-')) initialBrandId = 'kova';
            else if (params.paint.startsWith('mykolor-')) initialBrandId = 'mykolor';
            else if (params.paint.startsWith('jymec-')) initialBrandId = 'jymec';
            else if (params.paint.startsWith('nippon-')) initialBrandId = 'nippon';
            else if (params.paint.startsWith('expo-')) initialBrandId = 'expo';
            else if (params.paint.startsWith('dulux-')) initialBrandId = 'dulux';
        }
        let activeBrand = getBrandById(initialBrandId);

        function computeCounts(brand) {
            const familyCounts = { all: brand.paints.length };
            const toneCounts = { all: brand.paints.length };
            brand.paints.forEach((p) => {
                familyCounts[p.family] = (familyCounts[p.family] || 0) + 1;
                toneCounts[p.toneKey] = (toneCounts[p.toneKey] || 0) + 1;
            });
            const chipCounts = {};
            brand.quickChips.forEach((ch) => {
                chipCounts[ch.id] = brand.paints.filter(ch.test).length;
            });
            return { familyCounts, toneCounts, chipCounts };
        }

        const filterState = {
            query: params.q || '',
            family: activeBrand.families.some((f) => f.id === params.family) ? params.family : 'all',
            tone: activeBrand.tones.some((t) => t.id === params.tone) ? params.tone : 'all',
            activeChip: params.lrv === '83' ? 'bright' : (params.tag || '')
        };
        let visibleLimit = PAGE_SIZE_STEP;

        function getHeroPaints(brand) {
            const list = brand.heroFeatureIds
                .map((id) => brand.paints.find((p) => p.id === id))
                .filter(Boolean);
            return list.length ? list : brand.paints.slice(0, 7);
        }

        function findPaintInBrand(brand, id) {
            return brand.paints.find((p) => p.id === id || (p.ccc && p.ccc === id)) || null;
        }

        let activeRoom = ROOM_SCENES.find((r) => r.id === params.room) || ROOM_SCENES[0];
        let heroPaints = getHeroPaints(activeBrand);
        const urlPaint = params.paint ? findPaintInBrand(activeBrand, params.paint) : null;
        let activeHeroPaint = urlPaint || heroPaints.find((p) => p.id === activeBrand.defaultPaintId) || heroPaints[0];
        let hasCustomWall = activeRoom.chromaWall || Boolean(urlPaint && urlPaint.id !== activeBrand.defaultPaintId);
        let lastWallHex = activeHeroPaint.hex;
        let peelAnim = null;
        let counts = computeCounts(activeBrand);

        mount.innerHTML = `
            <!-- Hero -->
            <div class="paint-hero-wrap">
                <section id="paintHeroSection" class="paint-hero" aria-label="Paint color collection">
                    <div class="paint-hero-frame">
                        <img id="paintHeroImg" src="${activeRoom.img}" alt="${escapeHtml(activeRoom.alt)}" class="paint-hero-bg" fetchpriority="high" decoding="async">
                        <div id="paintHeroWallLayer" class="paint-hero-wall-layer paint-hero-wall-current" aria-hidden="true"></div>
                        <div id="paintHeroWallPeel" class="paint-hero-wall-layer paint-hero-wall-peel" aria-hidden="true" hidden></div>
                        <img id="paintHeroFgImg" src="${activeRoom.fg || 'assets/images/rooms/paint-hero-fg.png?v=1'}" alt="" class="paint-hero-fg ${activeRoom.fg ? '' : 'hidden'}" aria-hidden="true" decoding="async">
                    </div>
                    <div class="paint-hero-scrim" aria-hidden="true"></div>

                    <div class="paint-hero-content">
                        <h1 class="paint-hero-title">Paint</h1>
                        <p id="paintHeroSub" class="paint-hero-sub">${escapeHtml(activeBrand.heroSub)}</p>

                        <div id="paintHeroDots" class="paint-hero-dots" role="group" aria-label="Featured paint colors"></div>

                        <button id="paintHeroActiveBtn" type="button" class="paint-hero-active-link">
                            <span id="paintHeroActiveName">${escapeHtml(activeHeroPaint.name)}</span>
                            <span aria-hidden="true">↗</span>
                        </button>
                    </div>

                    <div class="paint-hero-controls">
                        <div id="paintRoomPicker" class="paint-room-picker">
                            <button id="paintRoomBtn" type="button" class="paint-room-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="paintRoomMenu">
                                <span id="paintRoomBtnLabel">${escapeHtml(activeRoom.label)}</span>
                                <svg class="paint-room-chev" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M4 10l4-4 4 4"/>
                                </svg>
                            </button>
                            <div id="paintRoomMenu" class="paint-room-menu hidden" role="listbox" aria-label="Select room preview">
                                ${ROOM_SCENES.map((r) => `
                                    <button type="button" class="paint-room-option ${r.id === activeRoom.id ? 'is-active' : ''}" role="option" aria-selected="${r.id === activeRoom.id}" data-room-opt="${r.id}">
                                        <img src="${r.img}" alt="" class="paint-room-thumb" aria-hidden="true" loading="lazy" decoding="async">
                                        <span class="paint-room-meta">
                                            <strong>${escapeHtml(r.label)}</strong>
                                            <small>${escapeHtml(r.desc)}</small>
                                        </span>
                                        <span class="paint-room-check" aria-hidden="true">${ICON_CHECK}</span>
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <!-- Sticky Filter Toolbar -->
            <div class="paint-toolbar-wrap">
                <div class="paint-toolbar">
                    <div class="paint-search-box">
                        ${ICON_SEARCH}
                        <input id="paintSearchInput" type="text" class="paint-search-input" placeholder="${escapeHtml(activeBrand.searchPlaceholder)}" autocomplete="off" spellcheck="false" value="${escapeHtml(filterState.query)}" aria-label="Search paint colors">
                        <button id="paintSearchClear" type="button" class="paint-search-clear hidden" aria-label="Clear search query">✕</button>
                    </div>

                    <div class="paint-filter-actions">
                        <!-- Custom Brand Dropdown -->
                        <div id="paintBrandDd" class="paint-dd" data-paint-dd>
                            <button id="paintBrandBtn" type="button" class="paint-dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="paintBrandMenu">
                                <span id="paintBrandBtnLabel">${escapeHtml(activeBrand.name)}</span>
                                ${ICON_CHEVRON}
                            </button>
                            <div id="paintBrandMenu" class="paint-dd-menu hidden" role="listbox" aria-label="Paint brands">
                                ${BRANDS.map((b) => `
                                    <button type="button" class="paint-dd-opt ${b.id === activeBrand.id ? 'is-active' : ''}" role="option" aria-selected="${b.id === activeBrand.id}" data-brand-opt="${b.id}">
                                        <span class="paint-dd-opt-meta">
                                            <span>${escapeHtml(b.name)}</span>
                                            <small>${escapeHtml(b.dropdownSub)}</small>
                                        </span>
                                        <span class="paint-dd-check" aria-hidden="true">${ICON_CHECK}</span>
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Custom Family Dropdown -->
                        <div id="paintFamilyDd" class="paint-dd" data-paint-dd>
                            <button id="paintFamilyBtn" type="button" class="paint-dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="paintFamilyMenu">
                                <span id="paintFamilyBtnDot" class="paint-dd-dot is-rainbow" aria-hidden="true"></span>
                                <span id="paintFamilyBtnLabel">All families</span>
                                ${ICON_CHEVRON}
                            </button>
                            <div id="paintFamilyMenu" class="paint-dd-menu hidden" role="listbox" aria-label="Filter by color family"></div>
                        </div>

                        <!-- Custom Tone Dropdown -->
                        <div id="paintToneDd" class="paint-dd" data-paint-dd>
                            <button id="paintToneBtn" type="button" class="paint-dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="paintToneMenu">
                                <span id="paintToneBtnDot" class="paint-dd-dot" style="background:${TONE_SWATCH.all};" aria-hidden="true"></span>
                                <span id="paintToneBtnLabel">All shades</span>
                                ${ICON_CHEVRON}
                            </button>
                            <div id="paintToneMenu" class="paint-dd-menu hidden" role="listbox" aria-label="Filter by shade"></div>
                        </div>

                        <button id="paintOpenMatchBtn" type="button" class="paint-match-btn">
                            ${ICON_BRUSH}
                            <span>Match a color</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Main Content -->
            <div class="paint-container">
                <div class="paint-meta-row">
                    <div class="paint-meta-left">
                        <span id="paintCountLabel">${activeBrand.paints.length} matching paints</span>
                        <div id="paintQuickChips" class="paint-meta-left"></div>
                    </div>
                    <button id="paintClearFiltersBtn" type="button" class="paint-clear-btn hidden">Clear filters ✕</button>
                </div>

                <!-- Brand Section -->
                <section class="paint-brand-section" aria-labelledby="paintBrandHeading">
                    <div class="paint-brand-head">
                        <div>
                            <div class="paint-brand-title-row">
                                <h2 id="paintBrandHeading" class="paint-brand-title">${escapeHtml(activeBrand.name)}</h2>
                            </div>
                            <p id="paintBrandSub" class="paint-brand-sub">${escapeHtml(activeBrand.sectionSub)}</p>
                        </div>

                        <div class="paint-brand-head-actions">
                            <div id="paintDownloadDd" class="paint-dd" data-paint-dd>
                                <button id="paintDownloadBtn" type="button" class="paint-dd-trigger paint-dl-trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="paintDownloadMenu">
                                    <img src="assets/brand/word-logo.svg" alt="" class="paint-word-logo-sm" aria-hidden="true">
                                    <span>Download Word (.docx)</span>
                                    ${ICON_CHEVRON}
                                </button>
                                <div id="paintDownloadMenu" class="paint-dd-menu paint-dd-menu-right hidden" role="menu" aria-label="Download color chart Word files">
                                    ${DOCX_FILES.map((d) => `
                                        <a href="${d.url}" download="${d.file}" class="paint-dd-opt paint-dl-item ${d.brandId === activeBrand.id ? 'is-active' : ''}" role="menuitem" data-dl-brand="${d.brandId}">
                                            <span class="paint-dl-icon is-word-logo" aria-hidden="true">
                                                <img src="assets/brand/word-logo.svg" alt="" class="paint-word-logo">
                                            </span>
                                            <span class="paint-dd-opt-meta">
                                                <span>${escapeHtml(d.name)}</span>
                                                <small>${escapeHtml(d.file)}</small>
                                            </span>
                                            <span class="paint-dl-size">${escapeHtml(d.size)}</span>
                                        </a>
                                    `).join('')}
                                    <div class="paint-dl-sep" role="separator"></div>
                                    <button id="paintDownloadAllBtn" type="button" class="paint-dd-opt paint-dl-all-btn" role="menuitem">
                                        <span class="paint-dl-icon" aria-hidden="true">${ICON_DOWNLOAD}</span>
                                        <span class="paint-dd-opt-meta">
                                            <span>Download all ${DOCX_FILES.length} Word files</span>
                                            <small>Dulux, KOVA, MyKolor, JYMEC, Nippon &amp; Expo</small>
                                        </span>
                                    </button>
                                </div>
                            </div>

                            <button id="paintMatchHeaderLink" type="button" class="paint-brand-match-link">
                                <span id="paintMatchHeaderLabel">${escapeHtml(activeBrand.matchLabel)}</span>
                                <span aria-hidden="true">→</span>
                            </button>
                        </div>
                    </div>

                    <!-- Family Pills Strip -->
                    <div id="paintFamilyStrip" class="paint-family-strip" role="tablist" aria-label="Quick color family filter"></div>

                    <!-- Swatch Grid -->
                    <div id="paintGrid" class="paint-grid" aria-live="polite"></div>

                    <!-- Load More (for large catalogs like KOVA 2,416) -->
                    <div id="paintLoadMoreWrap" class="paint-load-more-wrap hidden"></div>
                </section>

                <!-- 4 Featured Collections -->
                <section class="paint-collections-section" aria-labelledby="paintColHeading">
                    <h2 id="paintColHeading" class="paint-section-heading">${escapeHtml(activeBrand.collectionsTitle)}</h2>
                    <p id="paintColSub" class="paint-section-sub">${escapeHtml(activeBrand.collectionsSub)}</p>
                    <div id="paintCollectionsGrid" class="paint-collections-grid"></div>
                </section>

                <!-- Disclaimer -->
                <div id="paintDisclaimerBox" class="paint-disclaimer-box">${activeBrand.disclaimerHtml}</div>
            </div>

            <!-- Paint Detail Modal -->
            <div id="paintDetailModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="paintModalTitle" aria-hidden="true">
                <div class="modal-card paint-modal-card">
                    <div id="paintModalSwatchHead" class="paint-modal-head-swatch" style="cursor:pointer;" title="Open full color detail page">
                        <button id="paintModalClose" type="button" class="paint-modal-close" aria-label="Close color details">✕</button>
                        <span id="paintModalBrand" class="paint-modal-brand-badge">${escapeHtml(activeBrand.name)}</span>
                        <div class="paint-modal-title-block">
                            <h2 id="paintModalTitle"></h2>
                            <p id="paintModalSubtitle"></p>
                        </div>
                    </div>
                    <div class="paint-modal-body">
                        <div id="paintModalSpecs" class="paint-spec-grid"></div>
                        <div class="paint-modal-actions">
                            <button id="paintModalPinBtn" type="button" class="paint-btn-primary">+ Pin to collection</button>
                            <button id="paintModalTryBtn" type="button" class="paint-btn-outline">${ICON_EYE}<span>Try in room</span></button>
                            <button id="paintModalInspectorBtn" type="button" class="paint-btn-outline">Full color details →</button>
                            <a id="paintModalWebLink" href="#" target="_blank" rel="noopener noreferrer" class="paint-btn-outline">${escapeHtml(activeBrand.webLabel)}</a>
                        </div>
                        <div>
                            <div id="paintModalRelatedTitle" class="paint-related-head">${escapeHtml(activeBrand.relatedTitle)}</div>
                            <div id="paintModalRelated" class="paint-related-grid"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Match HEX Modal -->
            <div id="paintMatchModal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="paintMatchTitle" aria-hidden="true">
                <div class="modal-card paint-modal-card paint-match-modal-card">
                    <div class="paint-match-head">
                        <button id="paintMatchClose" type="button" class="paint-modal-close" aria-label="Close color matcher">✕</button>
                        <h2 id="paintMatchTitle">${escapeHtml(activeBrand.matchLabel)}</h2>
                        <p id="paintMatchSub">${escapeHtml(activeBrand.matchSub)}</p>
                    </div>
                    <div class="paint-modal-body">
                        <div class="paint-match-input-row">
                            <input id="paintMatchPicker" type="color" value="#C16D7E" class="paint-match-color-picker" aria-label="Choose color to match">
                            <input id="paintMatchHexInput" type="text" value="#C16D7E" maxlength="7" class="paint-match-hex-inp" spellcheck="false" autocomplete="off" aria-label="HEX code to match">
                            <button id="paintMatchRandBtn" type="button" class="paint-btn-outline">Random color</button>
                        </div>
                        <div id="paintMatchResults" class="paint-match-results"></div>
                    </div>
                </div>
            </div>

            <!-- Hero Lightbox Modal -->
            <div id="paintHeroLightbox" class="modal-overlay paint-hero-lightbox" role="dialog" aria-modal="true" aria-label="Room paint preview image" aria-hidden="true">
                <img src="assets/images/rooms/paint-hero.jpg" alt="Minimalist dining room preview illustrating paint color" loading="lazy" decoding="async">
            </div>
        `;

        // Element refs
        const heroSection = document.getElementById('paintHeroSection');
        const heroImg = document.getElementById('paintHeroImg');
        const heroSub = document.getElementById('paintHeroSub');
        const heroDots = document.getElementById('paintHeroDots');
        const heroWallLayer = document.getElementById('paintHeroWallLayer');
        const heroWallPeel = document.getElementById('paintHeroWallPeel');
        const heroFgImg = document.getElementById('paintHeroFgImg');
        const roomPicker = document.getElementById('paintRoomPicker');
        const roomBtn = document.getElementById('paintRoomBtn');
        const roomBtnLabel = document.getElementById('paintRoomBtnLabel');
        const roomMenu = document.getElementById('paintRoomMenu');
        const heroActiveName = document.getElementById('paintHeroActiveName');
        const searchInput = document.getElementById('paintSearchInput');
        const searchClear = document.getElementById('paintSearchClear');
        const brandBtnLabel = document.getElementById('paintBrandBtnLabel');
        const familyBtnDot = document.getElementById('paintFamilyBtnDot');
        const familyBtnLabel = document.getElementById('paintFamilyBtnLabel');
        const familyMenu = document.getElementById('paintFamilyMenu');
        const toneBtnDot = document.getElementById('paintToneBtnDot');
        const toneBtnLabel = document.getElementById('paintToneBtnLabel');
        const toneMenu = document.getElementById('paintToneMenu');
        const quickChipsEl = document.getElementById('paintQuickChips');
        const clearFiltersBtn = document.getElementById('paintClearFiltersBtn');
        const countLabel = document.getElementById('paintCountLabel');
        const brandHeading = document.getElementById('paintBrandHeading');
        const brandSub = document.getElementById('paintBrandSub');
        const matchHeaderLabel = document.getElementById('paintMatchHeaderLabel');
        const familyStrip = document.getElementById('paintFamilyStrip');
        const gridEl = document.getElementById('paintGrid');
        const loadMoreWrap = document.getElementById('paintLoadMoreWrap');
        const colHeading = document.getElementById('paintColHeading');
        const colSub = document.getElementById('paintColSub');
        const colGrid = document.getElementById('paintCollectionsGrid');
        const disclaimerBox = document.getElementById('paintDisclaimerBox');
        const detailModal = document.getElementById('paintDetailModal');
        const matchModal = document.getElementById('paintMatchModal');
        const lightboxModal = document.getElementById('paintHeroLightbox');

        let currentDetailPaint = null;

        heroImg.addEventListener('error', () => {
            if (!heroImg.dataset.fallback) {
                heroImg.dataset.fallback = '1';
                heroImg.src = 'assets/images/gallery/7.jpg';
            }
        });

        function syncPaintUrl(paint) {
            if (!global.history || !global.history.replaceState) return;
            try {
                const nextUrl = new URL(global.location.href);
                nextUrl.searchParams.set('brand', activeBrand.id);
                nextUrl.searchParams.set('room', activeRoom.id);
                if (paint && paint.id !== activeBrand.defaultPaintId) {
                    nextUrl.searchParams.set('paint', paint.id);
                } else {
                    nextUrl.searchParams.delete('paint');
                }
                global.history.replaceState(global.history.state, '', nextUrl);
            } catch (err) {
                /* ignore file:// URL errors */
            }
        }

        function renderHeroDots() {
            heroPaints = getHeroPaints(activeBrand);
            heroDots.innerHTML = heroPaints.map((p) => `
                <button type="button"
                    class="paint-hero-dot ${activeHeroPaint && p.id === activeHeroPaint.id ? 'is-active' : ''}"
                    style="background:${p.hex};"
                    data-hero-paint="${p.id}"
                    title="${escapeHtml(p.name)} (${escapeHtml(p.code)})"
                    aria-label="${escapeHtml(p.name)}"></button>
            `).join('');
            heroDots.querySelectorAll('[data-hero-paint]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const p = findPaintInBrand(activeBrand, btn.dataset.heroPaint);
                    if (p) applyHeroDot(p, { forceCustom: p.id !== activeBrand.defaultPaintId });
                });
            });
        }

        function renderBrandChrome() {
            counts = computeCounts(activeBrand);
            heroSub.textContent = activeBrand.heroSub;
            searchInput.placeholder = activeBrand.searchPlaceholder;
            brandBtnLabel.textContent = activeBrand.name;
            brandHeading.textContent = activeBrand.name;
            brandSub.textContent = activeBrand.sectionSub;
            matchHeaderLabel.textContent = activeBrand.matchLabel;
            colHeading.textContent = activeBrand.collectionsTitle;
            colSub.textContent = activeBrand.collectionsSub;
            disclaimerBox.innerHTML = activeBrand.disclaimerHtml;
            document.getElementById('paintMatchTitle').textContent = activeBrand.matchLabel;
            document.getElementById('paintMatchSub').textContent = activeBrand.matchSub;

            mount.querySelectorAll('[data-brand-opt]').forEach((opt) => {
                const isAct = opt.dataset.brandOpt === activeBrand.id;
                opt.classList.toggle('is-active', isAct);
                opt.setAttribute('aria-selected', String(isAct));
            });

            mount.querySelectorAll('[data-dl-brand]').forEach((item) => {
                item.classList.toggle('is-active', item.dataset.dlBrand === activeBrand.id);
            });

            // Family dropdown menu
            familyMenu.innerHTML = activeBrand.families.map((f) => `
                <button type="button" class="paint-dd-opt ${filterState.family === f.id ? 'is-active' : ''}" role="option" aria-selected="${filterState.family === f.id}" data-family-opt="${f.id}">
                    <span class="paint-dd-dot ${f.id === 'all' ? 'is-rainbow' : ''}" ${f.id !== 'all' ? `style="background:${FAMILY_SWATCH[f.id] || '#999'};"` : ''} aria-hidden="true"></span>
                    <span class="paint-dd-opt-label">${escapeHtml(f.en || f.label)}</span>
                    <span class="paint-dd-count">${counts.familyCounts[f.id] || 0}</span>
                    <span class="paint-dd-check" aria-hidden="true">${ICON_CHECK}</span>
                </button>
            `).join('');
            familyMenu.querySelectorAll('[data-family-opt]').forEach((opt) => {
                opt.addEventListener('click', () => {
                    filterState.family = opt.dataset.familyOpt || 'all';
                    visibleLimit = PAGE_SIZE_STEP;
                    closeAllFilterDropdowns();
                    renderGrid();
                });
            });

            // Tone dropdown menu
            toneMenu.innerHTML = activeBrand.tones.map((t) => `
                <button type="button" class="paint-dd-opt ${filterState.tone === t.id ? 'is-active' : ''}" role="option" aria-selected="${filterState.tone === t.id}" data-tone-opt="${t.id}">
                    <span class="paint-dd-dot" style="background:${TONE_SWATCH[t.id] || TONE_SWATCH.all};" aria-hidden="true"></span>
                    <span class="paint-dd-opt-label">${escapeHtml(App.I18n ? App.I18n.translateTone(t.label) : t.label)}</span>
                    <span class="paint-dd-count">${counts.toneCounts[t.id] || 0}</span>
                    <span class="paint-dd-check" aria-hidden="true">${ICON_CHECK}</span>
                </button>
            `).join('');
            toneMenu.querySelectorAll('[data-tone-opt]').forEach((opt) => {
                opt.addEventListener('click', () => {
                    filterState.tone = opt.dataset.toneOpt || 'all';
                    visibleLimit = PAGE_SIZE_STEP;
                    closeAllFilterDropdowns();
                    renderGrid();
                });
            });

            // Quick chips
            quickChipsEl.innerHTML = activeBrand.quickChips.map((ch) => `
                <button type="button" class="paint-quick-chip ${filterState.activeChip === ch.id ? 'is-active' : ''}" data-quick-chip="${ch.id}">
                    <span>${escapeHtml(ch.label)} · ${counts.chipCounts[ch.id] || 0}</span>
                </button>
            `).join('');
            quickChipsEl.querySelectorAll('[data-quick-chip]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    filterState.activeChip = filterState.activeChip === btn.dataset.quickChip ? '' : btn.dataset.quickChip;
                    visibleLimit = PAGE_SIZE_STEP;
                    renderGrid();
                });
            });

            // Family pills strip
            familyStrip.innerHTML = activeBrand.families.map((f) => `
                <button type="button"
                    class="paint-fam-pill ${filterState.family === f.id ? 'is-active' : ''}"
                    data-fam-pill="${f.id}"
                    role="tab"
                    aria-selected="${filterState.family === f.id}">
                    ${f.id !== 'all' ? `<span class="paint-fam-dot" style="background:${FAMILY_SWATCH[f.id] || '#999'};"></span>` : ''}
                    <span>${escapeHtml(f.en || f.label)}</span>
                    <span class="paint-fam-num">${counts.familyCounts[f.id] || 0}</span>
                </button>
            `).join('');
            familyStrip.querySelectorAll('[data-fam-pill]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    filterState.family = btn.dataset.famPill;
                    visibleLimit = PAGE_SIZE_STEP;
                    renderGrid();
                });
            });

            // Collections
            colGrid.innerHTML = activeBrand.collections.map((c) => `
                <a href="${c.url}" target="_blank" rel="noopener noreferrer" class="paint-col-card">
                    <div class="paint-col-swatch" style="background:${c.accent};">
                        <span class="paint-col-tag">${escapeHtml(c.tag)}</span>
                        <span class="paint-col-year">${escapeHtml(c.year)}</span>
                    </div>
                    <div class="paint-col-body">
                        <h3 class="paint-col-title">${escapeHtml(c.title)}</h3>
                        <p class="paint-col-desc">${escapeHtml(c.desc)}</p>
                        <span class="paint-col-link">${escapeHtml(activeBrand.collectionsLinkText)}</span>
                    </div>
                </a>
            `).join('');

            renderHeroDots();
        }

        function switchBrand(brandId) {
            const nextBrand = getBrandById(brandId);
            if (!nextBrand || nextBrand.id === activeBrand.id) return;
            activeBrand = nextBrand;
            filterState.query = '';
            filterState.family = 'all';
            filterState.tone = 'all';
            filterState.activeChip = '';
            visibleLimit = PAGE_SIZE_STEP;
            searchInput.value = '';

            heroPaints = getHeroPaints(activeBrand);
            const defaultPaint = findPaintInBrand(activeBrand, activeBrand.defaultPaintId) || heroPaints[0];
            renderBrandChrome();
            applyHeroDot(defaultPaint, {
                forceCustom: activeRoom.chromaWall,
                animate: false,
                updateUrl: true
            });
            renderGrid();
        }

        function applyRoomScene(room) {
            activeRoom = room;
            heroImg.src = room.img;
            heroImg.alt = room.alt;
            heroSection.classList.toggle('is-room-dining', room.id === 'dining');
            heroSection.classList.toggle('is-room-living', room.id === 'living');
            heroSection.classList.toggle('is-room-bedroom', room.id === 'bedroom');
            if (room.fg) {
                heroFgImg.src = room.fg;
                heroFgImg.classList.remove('hidden');
            } else {
                heroFgImg.classList.add('hidden');
            }
            if (roomBtnLabel) roomBtnLabel.textContent = room.label;
            mount.querySelectorAll('[data-room-opt]').forEach((opt) => {
                const isAct = opt.dataset.roomOpt === room.id;
                opt.classList.toggle('is-active', isAct);
                opt.setAttribute('aria-selected', String(isAct));
            });
            applyHeroDot(activeHeroPaint, {
                forceCustom: room.chromaWall || activeHeroPaint.id !== activeBrand.defaultPaintId,
                animate: false,
                updateUrl: true
            });
        }

        function applyHeroDot(paint, options) {
            const opts = options || {};
            const isDefaultOriginal = !activeRoom.chromaWall && paint.id === activeBrand.defaultPaintId && !opts.forceCustom;
            const prevWasCustom = hasCustomWall;
            const prevHex = lastWallHex;
            const changed = opts.animate !== false && (paint.hex !== prevHex || isDefaultOriginal === prevWasCustom);

            if (peelAnim) {
                peelAnim.cancel();
                peelAnim = null;
            }
            heroWallPeel.hidden = true;

            const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (changed && !reducedMotion && heroWallPeel.animate) {
                if (prevWasCustom) {
                    heroWallPeel.style.setProperty('--wall-hex', prevHex);
                    heroWallPeel.style.opacity = '1';
                    heroWallPeel.hidden = false;
                    peelAnim = heroWallPeel.animate(
                        [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }],
                        { duration: 540, easing: 'cubic-bezier(.37, 0, .12, 1)' }
                    );
                    peelAnim.onfinish = () => {
                        heroWallPeel.hidden = true;
                        peelAnim = null;
                    };
                }
            }

            activeHeroPaint = paint;
            hasCustomWall = !isDefaultOriginal;
            lastWallHex = paint.hex;

            const isDark = !isDefaultOriginal && Number(paint.lrv) < 39;

            heroWallLayer.style.setProperty('--wall-hex', paint.hex);
            heroSection.classList.toggle('has-custom-wall', hasCustomWall);
            heroSection.classList.toggle('is-dark-wall', isDark);

            heroActiveName.textContent = isDefaultOriginal
                ? paint.name
                : `${paint.name} · ${paint.code}`;

            heroDots.querySelectorAll('[data-hero-paint]').forEach((btn) => {
                btn.classList.toggle('is-active', btn.dataset.heroPaint === paint.id);
            });
            gridEl.querySelectorAll('.paint-card').forEach((card) => {
                const inRoom = card.dataset.paintId === paint.id && hasCustomWall;
                card.classList.toggle('is-in-room', inRoom);
                const tryBtn = card.querySelector('.paint-try-btn');
                if (tryBtn) {
                    tryBtn.innerHTML = inRoom ? `${ICON_CHECK}<span>In room</span>` : `${ICON_EYE}<span>Try in room</span>`;
                }
            });

            if (opts.updateUrl !== false) syncPaintUrl(isDefaultOriginal ? null : paint);
            if (opts.scroll) {
                heroSection.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' });
            }
            if (opts.toast && App.UI && App.UI.showToast) {
                App.UI.showToast(`Previewing: ${paint.name} (${paint.code})`);
            }
        }

        function getFilteredPaints() {
            const q = normalizeText(filterState.query);
            const qCompact = q.replace(/[\s\-\/]/g, '');
            const activeChipObj = activeBrand.quickChips.find((c) => c.id === filterState.activeChip) || null;
            return activeBrand.paints.filter((p) => {
                if (filterState.family !== 'all' && p.family !== filterState.family) return false;
                if (filterState.tone !== 'all' && p.toneKey !== filterState.tone) return false;
                if (activeChipObj && !activeChipObj.test(p)) return false;
                if (q) {
                    const keyCompact = p.searchKey.replace(/[\s\-\/]/g, '');
                    return p.searchKey.includes(q) || keyCompact.includes(qCompact);
                }
                return true;
            });
        }

        function syncFilterControls() {
            const famObj = activeBrand.families.find((f) => f.id === filterState.family) || activeBrand.families[0];
            familyBtnLabel.textContent = `${famObj.en || famObj.label} (${counts.familyCounts[famObj.id] || 0})`;
            if (famObj.id === 'all') {
                familyBtnDot.classList.add('is-rainbow');
                familyBtnDot.style.background = '';
            } else {
                familyBtnDot.classList.remove('is-rainbow');
                familyBtnDot.style.background = FAMILY_SWATCH[famObj.id] || '';
            }
            familyMenu.querySelectorAll('[data-family-opt]').forEach((opt) => {
                const act = opt.dataset.familyOpt === filterState.family;
                opt.classList.toggle('is-active', act);
                opt.setAttribute('aria-selected', String(act));
            });

            const toneObj = activeBrand.tones.find((t) => t.id === filterState.tone) || activeBrand.tones[0];
            toneBtnLabel.textContent = App.I18n ? App.I18n.translateTone(toneObj.label) : toneObj.label;
            toneBtnDot.style.background = TONE_SWATCH[toneObj.id] || TONE_SWATCH.all;
            toneMenu.querySelectorAll('[data-tone-opt]').forEach((opt) => {
                const act = opt.dataset.toneOpt === filterState.tone;
                opt.classList.toggle('is-active', act);
                opt.setAttribute('aria-selected', String(act));
            });

            quickChipsEl.querySelectorAll('[data-quick-chip]').forEach((btn) => {
                btn.classList.toggle('is-active', btn.dataset.quickChip === filterState.activeChip);
            });
            searchClear.classList.toggle('hidden', !filterState.query);
            familyStrip.querySelectorAll('[data-fam-pill]').forEach((btn) => {
                const active = btn.dataset.famPill === filterState.family;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-selected', String(active));
            });
            const hasFilter = Boolean(
                filterState.query.trim() ||
                filterState.family !== 'all' ||
                filterState.tone !== 'all' ||
                filterState.activeChip
            );
            clearFiltersBtn.classList.toggle('hidden', !hasFilter);
        }

        function formatCardMeta(p) {
            if (activeBrand.id === 'kova') {
                const basePart = p.base ? `Base ${p.base}` : `LRV ${p.lrv}`;
                const badge = p.tags && p.tags.includes('best') ? ' ★' : (p.tags && p.tags.includes('modern') ? ' ◆' : '');
                return `${escapeHtml(p.code)} · ${basePart}${badge}`;
            }
            if (activeBrand.id === 'mykolor') {
                const tag = p.series === 'uv' ? 'UV Protect' : `LRV ${p.lrv}`;
                return `${escapeHtml(p.code)} · ${tag}`;
            }
            if (activeBrand.id === 'jymec') {
                const extra = p.isExtra ? ' *' : '';
                return `${escapeHtml(p.code)}${extra} · LRV ${p.lrv}`;
            }
            if (activeBrand.id === 'nippon') {
                return p.name === p.code
                    ? `LRV ${p.lrv}${p.pageLbl ? ` · ${escapeHtml(p.pageLbl)}` : ''}`
                    : `${escapeHtml(p.code)} · LRV ${p.lrv}`;
            }
            if (activeBrand.id === 'expo') {
                const grpLabel = { interior: 'Interior', exterior: 'Exterior', oil: 'Enamel / Oil', metal: 'Metal' };
                const firstGrp = p.groups && p.groups.length ? grpLabel[p.groups[0]] : '';
                const extra = p.groups && p.groups.length > 1 ? ` +${p.groups.length - 1}` : '';
                return `${escapeHtml(p.code)}${firstGrp ? ` · ${firstGrp}${extra}` : ` · LRV ${p.lrv}`}`;
            }
            return `${escapeHtml(p.code)} · LRV ${p.lrv}`;
        }

        function bindGridCardEvents() {
            gridEl.querySelectorAll('[data-try-room]').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const item = findPaintInBrand(activeBrand, btn.dataset.tryRoom);
                    if (item) applyHeroDot(item, { forceCustom: true, scroll: true, toast: true });
                });
            });

            gridEl.querySelectorAll('.paint-hex-btn').forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyWithToast(btn.dataset.copyHex, btn.dataset.copyName || 'HEX', btn);
                });
            });

            gridEl.querySelectorAll('.paint-card').forEach((card) => {
                const open = () => {
                    const item = findPaintInBrand(activeBrand, card.dataset.paintId);
                    if (item) openDetailModal(item);
                };
                card.addEventListener('click', open);
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        open();
                    }
                });
            });
        }

        function renderGrid() {
            syncFilterControls();
            const list = getFilteredPaints();
            countLabel.textContent = `${list.length.toLocaleString('en-US')} matching paints`;

            if (!list.length) {
                gridEl.innerHTML = `
                    <div class="paint-empty-state">
                        <strong>No matching ${escapeHtml(activeBrand.name)} paints found</strong>
                        <span>${escapeHtml(activeBrand.emptyHint)}</span>
                    </div>`;
                loadMoreWrap.classList.add('hidden');
                loadMoreWrap.innerHTML = '';
                return;
            }

            const shouldPaginate = list.length > PAGE_SIZE_THRESHOLD;
            const displayed = shouldPaginate ? list.slice(0, visibleLimit) : list;
            const remaining = list.length - displayed.length;

            const DAB_POS = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
            gridEl.innerHTML = displayed.map((p, idx) => {
                const pos = DAB_POS[idx % 4];
                const fx = Math.floor(idx / 4) % 2 === 1 ? -1 : 1;
                const isInRoom = activeHeroPaint && p.id === activeHeroPaint.id && heroSection.classList.contains('has-custom-wall');
                return `
                <article class="paint-card ${isInRoom ? 'is-in-room' : ''}" data-paint-id="${p.id}" tabindex="0" role="button" aria-label="${escapeHtml(p.name)} — ${escapeHtml(activeBrand.name)} ${escapeHtml(p.code)} ${p.hex}">
                    <div class="paint-card-swatch-wrap">
                        <i class="paint-dab" style="--sample:${p.hex}; --pos:${pos}; --fx:${fx};" aria-hidden="true"></i>
                        <button type="button" class="paint-try-btn" data-try-room="${p.id}" aria-label="Preview ${escapeHtml(p.name)} on room wall">
                            ${isInRoom ? `${ICON_CHECK}<span>In room</span>` : `${ICON_EYE}<span>Try in room</span>`}
                        </button>
                    </div>
                    <strong class="paint-card-name">${escapeHtml(p.name)}</strong>
                    <span class="paint-card-code">${formatCardMeta(p)}</span>
                    <span class="paint-card-tone">${escapeHtml(App.I18n ? App.I18n.translateTone(p.tone) : p.tone)} · ${escapeHtml(p.familyEn || p.familyVi)}</span>
                    <button type="button" class="paint-hex-btn" data-copy-hex="${p.hex}" data-copy-name="${escapeHtml(p.name)}" title="Copy ${p.hex}">
                        ${ICON_COPY}
                        <span>${p.hex}</span>
                    </button>
                </article>`;
            }).join('');

            bindGridCardEvents();

            if (remaining > 0) {
                const nextBatch = Math.min(PAGE_SIZE_STEP, remaining);
                loadMoreWrap.classList.remove('hidden');
                loadMoreWrap.innerHTML = `
                    <button id="paintLoadMoreBtn" type="button" class="paint-load-more-btn">
                        Show ${nextBatch} more (${remaining.toLocaleString('en-US')} left)
                    </button>
                    <button id="paintShowAllBtn" type="button" class="paint-load-more-all">
                        Show all (${list.length.toLocaleString('en-US')})
                    </button>
                `;
                document.getElementById('paintLoadMoreBtn').addEventListener('click', () => {
                    visibleLimit += PAGE_SIZE_STEP;
                    renderGrid();
                });
                document.getElementById('paintShowAllBtn').addEventListener('click', () => {
                    visibleLimit = list.length;
                    renderGrid();
                });
            } else {
                loadMoreWrap.classList.add('hidden');
                loadMoreWrap.innerHTML = '';
            }
        }

        function updateModalPinBtn(paint) {
            const btn = document.getElementById('paintModalPinBtn');
            const rgb12 = App.ColorMath.hex8ToRgb12(paint.hex);
            const isPinned = App.State && App.State.isPinned(rgb12.r12, rgb12.g12, rgb12.b12);
            btn.textContent = isPinned ? '✓ Pinned in collection' : '+ Pin to collection';
        }

        function openDetailModal(paint) {
            currentDetailPaint = paint;
            const brand = activeBrand;
            const ink = getContrastInk(paint.hex);
            const head = document.getElementById('paintModalSwatchHead');
            head.style.background = paint.hex;
            head.style.color = ink;

            document.getElementById('paintModalBrand').textContent = paint.brand || brand.name;
            document.getElementById('paintModalTitle').textContent = paint.name;
            const extraText = brand.id === 'kova' && paint.base
                ? `Base ${paint.base}`
                : (brand.id === 'mykolor' && paint.series === 'uv'
                    ? 'Touch UV Protect'
                    : (brand.id === 'expo' && paint.lineNames && paint.lineNames.length
                        ? paint.lineNames.slice(0, 2).join(', ') + (paint.lineNames.length > 2 ? ` (+${paint.lineNames.length - 2})` : '')
                        : `LRV ${paint.lrv}`));
            document.getElementById('paintModalSubtitle').textContent = `${brand.name} ${paint.code} · ${extraText} · ${paint.familyEn || paint.familyVi} family`;
            const webLink = document.getElementById('paintModalWebLink');
            webLink.href = paint.url || brand.defaultWebUrl;
            webLink.textContent = brand.webLabel;
            document.getElementById('paintModalRelatedTitle').textContent = brand.relatedTitle;

            const cmyk = rgb8ToCmyk(paint.r8, paint.g8, paint.b8);
            const ok = srgbToOklch(paint.r8 / 255, paint.g8 / 255, paint.b8 / 255);
            const specs = [
                { label: 'HEX', value: paint.hex },
                { label: brand.codeLabel, value: paint.code },
                { label: brand.extraSpecLabel, value: brand.getExtraSpecValue(paint) },
                { label: 'RGB', value: `${paint.r8}, ${paint.g8}, ${paint.b8}` },
                { label: 'CMYK (estimated)', value: `${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%` },
                { label: 'OKLCH', value: `oklch(${(ok.L * 100).toFixed(1)}% ${ok.C.toFixed(3)} ${ok.H.toFixed(1)})` }
            ];
            const specsEl = document.getElementById('paintModalSpecs');
            specsEl.innerHTML = specs.map((s) => `
                <button type="button" class="paint-spec-cell" data-spec-copy="${escapeHtml(s.value)}" data-spec-label="${escapeHtml(s.label)}">
                    <span>${escapeHtml(s.label)}</span>
                    <strong>${escapeHtml(s.value)}</strong>
                </button>
            `).join('');
            specsEl.querySelectorAll('.paint-spec-cell').forEach((cell) => {
                cell.addEventListener('click', () => copyWithToast(cell.dataset.specCopy, cell.dataset.specLabel));
            });

            updateModalPinBtn(paint);

            const nearest = brand.findNearest(paint.r8, paint.g8, paint.b8, 6)
                .filter((m) => m.item.id !== paint.id)
                .slice(0, 4);
            const relEl = document.getElementById('paintModalRelated');
            relEl.innerHTML = nearest.map((m) => `
                <button type="button" class="paint-related-item" data-rel-id="${m.item.id}">
                    <span class="paint-related-dot" style="background:${m.item.hex};"></span>
                    <strong>${escapeHtml(m.item.name)}</strong>
                    <small>${escapeHtml(m.item.code)} · ${m.matchPct.toFixed(0)}%</small>
                </button>
            `).join('');
            relEl.querySelectorAll('[data-rel-id]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const next = findPaintInBrand(brand, btn.dataset.relId);
                    if (next) openDetailModal(next);
                });
            });

            detailModal.classList.add('open');
            detailModal.setAttribute('aria-hidden', 'false');
        }

        function closeDetailModal() {
            detailModal.classList.remove('open');
            detailModal.setAttribute('aria-hidden', 'true');
        }

        function renderMatchResults(hex) {
            const rgb = hexToRgb8(hex) || { r: 193, g: 109, b: 126 };
            const cleanHex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            const matches = activeBrand.findNearest(rgb.r, rgb.g, rgb.b, 6);
            const resEl = document.getElementById('paintMatchResults');
            resEl.innerHTML = matches.map((m) => `
                <article class="paint-match-item" data-match-id="${m.item.id}">
                    <div class="paint-match-split">
                        <span style="background:${cleanHex};"></span>
                        <span style="background:${m.item.hex};"></span>
                    </div>
                    <div class="paint-match-info">
                        <strong>${escapeHtml(m.item.name)}</strong>
                        <small>${escapeHtml(m.item.code)} · ${m.item.hex}</small>
                        <small>${m.matchPct.toFixed(1)}% match · ΔE ${m.okDist.toFixed(4)}</small>
                    </div>
                </article>
            `).join('');
            resEl.querySelectorAll('[data-match-id]').forEach((el) => {
                el.addEventListener('click', () => {
                    const item = findPaintInBrand(activeBrand, el.dataset.matchId);
                    if (item) {
                        closeMatchModal();
                        openDetailModal(item);
                    }
                });
            });
        }

        function openMatchModal(initialHex) {
            const rgb = hexToRgb8(initialHex || activeHeroPaint.hex) || { r: 193, g: 109, b: 126 };
            const cleanHex = rgb8ToHex(rgb.r, rgb.g, rgb.b);
            document.getElementById('paintMatchPicker').value = cleanHex;
            document.getElementById('paintMatchHexInput').value = cleanHex;
            renderMatchResults(cleanHex);
            matchModal.classList.add('open');
            matchModal.setAttribute('aria-hidden', 'false');
        }

        function closeMatchModal() {
            matchModal.classList.remove('open');
            matchModal.setAttribute('aria-hidden', 'true');
        }

        // Bind Hero controls
        document.getElementById('paintHeroActiveBtn').addEventListener('click', () => {
            if (activeHeroPaint) openDetailModal(activeHeroPaint);
        });
        function setRoomMenuOpen(open) {
            roomPicker.classList.toggle('is-open', open);
            roomMenu.classList.toggle('hidden', !open);
            roomBtn.setAttribute('aria-expanded', String(open));
        }

        roomBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setRoomMenuOpen(roomMenu.classList.contains('hidden'));
        });
        mount.querySelectorAll('[data-room-opt]').forEach((opt) => {
            opt.addEventListener('click', () => {
                const nextRoom = ROOM_SCENES.find((r) => r.id === opt.dataset.roomOpt);
                setRoomMenuOpen(false);
                if (nextRoom && nextRoom.id !== activeRoom.id) applyRoomScene(nextRoom);
            });
        });
        document.addEventListener('click', (e) => {
            if (!roomPicker.contains(e.target)) setRoomMenuOpen(false);
        });
        lightboxModal.addEventListener('click', () => {
            lightboxModal.classList.remove('open');
            lightboxModal.setAttribute('aria-hidden', 'true');
        });

        // Bind Filter Toolbar
        searchInput.addEventListener('input', () => {
            filterState.query = searchInput.value;
            visibleLimit = PAGE_SIZE_STEP;
            renderGrid();
        });
        searchClear.addEventListener('click', () => {
            filterState.query = '';
            searchInput.value = '';
            visibleLimit = PAGE_SIZE_STEP;
            renderGrid();
            searchInput.focus();
        });

        const closeAllFilterDropdowns = () => {
            mount.querySelectorAll('[data-paint-dd]').forEach((dd) => {
                dd.classList.remove('is-open');
                const menu = dd.querySelector('.paint-dd-menu');
                const trig = dd.querySelector('.paint-dd-trigger');
                if (menu) menu.classList.add('hidden');
                if (trig) trig.setAttribute('aria-expanded', 'false');
            });
        };

        mount.querySelectorAll('[data-paint-dd]').forEach((dd) => {
            const trig = dd.querySelector('.paint-dd-trigger');
            const menu = dd.querySelector('.paint-dd-menu');
            trig.addEventListener('click', (e) => {
                e.stopPropagation();
                const willOpen = menu.classList.contains('hidden');
                closeAllFilterDropdowns();
                setRoomMenuOpen(false);
                if (willOpen) {
                    dd.classList.add('is-open');
                    menu.classList.remove('hidden');
                    trig.setAttribute('aria-expanded', 'true');
                }
            });
        });

        mount.querySelectorAll('[data-brand-opt]').forEach((opt) => {
            opt.addEventListener('click', () => {
                const nextId = opt.dataset.brandOpt;
                closeAllFilterDropdowns();
                switchBrand(nextId);
            });
        });

        mount.querySelectorAll('[data-dl-brand]').forEach((link) => {
            link.addEventListener('click', () => {
                const doc = DOCX_FILES.find((d) => d.brandId === link.dataset.dlBrand);
                closeAllFilterDropdowns();
                if (doc && App.UI && App.UI.showToast) {
                    App.UI.showToast(`Downloading ${doc.name} (${doc.size})`);
                }
            });
        });

        const downloadAllBtn = document.getElementById('paintDownloadAllBtn');
        if (downloadAllBtn) {
            downloadAllBtn.addEventListener('click', () => {
                closeAllFilterDropdowns();
                DOCX_FILES.forEach((doc, idx) => {
                    setTimeout(() => {
                        const a = document.createElement('a');
                        a.href = doc.url;
                        a.download = doc.file;
                        a.rel = 'noopener';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                    }, idx * 280);
                });
                if (App.UI && App.UI.showToast) {
                    App.UI.showToast(`Downloading ${DOCX_FILES.length} Word color chart files...`);
                }
            });
        }

        document.addEventListener('click', (e) => {
            if (!e.target.closest('[data-paint-dd]')) closeAllFilterDropdowns();
        });

        clearFiltersBtn.addEventListener('click', () => {
            filterState.query = '';
            filterState.family = 'all';
            filterState.tone = 'all';
            filterState.activeChip = '';
            visibleLimit = PAGE_SIZE_STEP;
            searchInput.value = '';
            renderGrid();
        });

        // Bind Detail Modal
        document.getElementById('paintModalClose').addEventListener('click', closeDetailModal);
        detailModal.addEventListener('click', (e) => {
            if (e.target === detailModal) closeDetailModal();
        });
        document.getElementById('paintModalPinBtn').addEventListener('click', () => {
            if (!currentDetailPaint || !App.State) return;
            const cData = makeBridgeItem(currentDetailPaint);
            const res = App.State.togglePin(cData);
            if (App.UI) {
                if (res.action === 'added') App.UI.showToast(`Pinned ${currentDetailPaint.name} (${currentDetailPaint.code})`);
                else if (res.action === 'removed') App.UI.showToast(`Unpinned ${currentDetailPaint.name}`);
                else if (res.action === 'full') App.UI.showToast(`Collection limit reached (${res.max} colors max).`, true);
                App.UI.renderPinnedTray(App.State.data, {
                    onOpenInspector: (c) => {
                        if (App.Routes && App.Routes.openColorDetail) App.Routes.openColorDetail(c);
                        else App.UI.renderInspectorModal(c, App.State.data, {});
                    },
                    onCopy: (t, l) => copyWithToast(t, l),
                    onTogglePin: () => {}
                });
            }
            updateModalPinBtn(currentDetailPaint);
        });
        document.getElementById('paintModalTryBtn').addEventListener('click', () => {
            if (!currentDetailPaint) return;
            closeDetailModal();
            applyHeroDot(currentDetailPaint, { forceCustom: true, scroll: true, toast: true });
        });
        const openCurrentPaintColorDetail = () => {
            if (!currentDetailPaint) return;
            const cData = makeBridgeItem(currentDetailPaint);
            const displayName = `${currentDetailPaint.name} (${currentDetailPaint.code})`;
            if (App.Routes && App.Routes.openColorDetail) {
                App.Routes.openColorDetail(cData, { name: displayName });
                return;
            }
            if (!App.UI) return;
            closeDetailModal();
            App.UI.renderInspectorModal(cData, App.State.data, {
                onCopy: (t, l) => copyWithToast(t, l),
                onTogglePin: (c) => {
                    App.State.togglePin(c);
                    App.UI.renderPinnedTray(App.State.data, {});
                },
                onOpenInspector: (c) => App.UI.renderInspectorModal(c, App.State.data, {})
            });
        };
        document.getElementById('paintModalSwatchHead').addEventListener('click', (e) => {
            if (e.target.closest('#paintModalClose')) return;
            openCurrentPaintColorDetail();
        });
        document.getElementById('paintModalInspectorBtn').addEventListener('click', openCurrentPaintColorDetail);

        // Bind Match Modal
        const openMatch = () => openMatchModal(activeHeroPaint && activeHeroPaint.hex);
        document.getElementById('paintOpenMatchBtn').addEventListener('click', openMatch);
        document.getElementById('paintMatchHeaderLink').addEventListener('click', openMatch);
        document.getElementById('paintMatchClose').addEventListener('click', closeMatchModal);
        matchModal.addEventListener('click', (e) => {
            if (e.target === matchModal) closeMatchModal();
        });
        const matchPicker = document.getElementById('paintMatchPicker');
        const matchHexInput = document.getElementById('paintMatchHexInput');
        matchPicker.addEventListener('input', () => {
            matchHexInput.value = matchPicker.value.toUpperCase();
            renderMatchResults(matchPicker.value);
        });
        matchHexInput.addEventListener('input', () => {
            const rgb = hexToRgb8(matchHexInput.value);
            if (rgb) {
                const hx = rgb8ToHex(rgb.r, rgb.g, rgb.b);
                matchPicker.value = hx;
                renderMatchResults(hx);
            }
        });
        document.getElementById('paintMatchRandBtn').addEventListener('click', () => {
            const pool = activeBrand.paints;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            matchPicker.value = pick.hex;
            matchHexInput.value = pick.hex;
            renderMatchResults(pick.hex);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                setRoomMenuOpen(false);
                closeAllFilterDropdowns();
                closeDetailModal();
                closeMatchModal();
                lightboxModal.classList.remove('open');
                lightboxModal.setAttribute('aria-hidden', 'true');
            }
        });

        // Initial render
        renderBrandChrome();
        heroSection.classList.toggle('is-room-dining', activeRoom.id === 'dining');
        heroSection.classList.toggle('is-room-living', activeRoom.id === 'living');
        heroSection.classList.toggle('is-room-bedroom', activeRoom.id === 'bedroom');
        applyHeroDot(activeHeroPaint, { forceCustom: hasCustomWall, animate: false, updateUrl: false });
        renderGrid();
        if (params.match || params.hex) {
            openMatchModal(params.match || params.hex);
        }
    }

    global.addEventListener('DOMContentLoaded', () => {
        if (document.getElementById('paintPageMain')) {
            initPaintPage();
        }
    });
})(window);
