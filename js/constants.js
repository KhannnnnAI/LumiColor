(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});

    const TOTAL_COLORS = 68719476736n; // 4096^3
    const MAX_INDEX = TOTAL_COLORS - 1n;
    const ROWS_PER_STRIP = 7;
    const STRIPS_PER_SPREAD = 8;
    const MAX_PINS = 12;
    const STORAGE_KEY = 'bridge12bit_user_prefs_v2';

    const BIT_DEPTH_PROFILES = {
        6:  { bits: 6,  levels: 64,   maxVal: 63,   totalColors: 262144n,      shortTotal: '262 nghìn màu (64³)' },
        8:  { bits: 8,  levels: 256,  maxVal: 255,  totalColors: 16777216n,    shortTotal: '16,7 triệu màu (256³)' },
        10: { bits: 10, levels: 1024, maxVal: 1023, totalColors: 1073741824n,  shortTotal: '1,07 tỷ màu (1024³)' },
        12: { bits: 12, levels: 4096, maxVal: 4095, totalColors: 68719476736n, shortTotal: '68,7 tỷ màu (4096³)' }
    };

    const COLOR_FAMILIES = [
        {
            id: 'red',
            name: 'Đỏ',
            aliases: ['do', 'red', 'do tuoi', 'do tham', 'crimson', 'scarlet'],
            hStart: 350,
            hSpan: 22,
            dot: '#E11D48',
            defaultPage: 10
        },
        {
            id: 'orange',
            name: 'Cam',
            aliases: ['cam', 'orange', 'cam dat', 'amber', 'cam dao'],
            hStart: 14,
            hSpan: 26,
            dot: '#F97316',
            defaultPage: 38
        },
        {
            id: 'yellow',
            name: 'Vàng',
            aliases: ['vang', 'yellow', 'gold', 'vang chanh', 'vang nghe'],
            hStart: 42,
            hSpan: 24,
            dot: '#EAB308',
            defaultPage: 68
        },
        {
            id: 'yellowgreen',
            name: 'Vàng lục',
            aliases: ['vang luc', 'lime', 'chuoi', 'xanh chuoi', 'chartreuse'],
            hStart: 68,
            hSpan: 34,
            dot: '#84CC16',
            defaultPage: 104
        },
        {
            id: 'green',
            name: 'Xanh lá',
            aliases: ['xanh la', 'green', 'luc', 'xanh cay', 'emerald', 'la cay'],
            hStart: 106,
            hSpan: 44,
            dot: '#22C55E',
            defaultPage: 140
        },
        {
            id: 'teal',
            name: 'Lục ngọc',
            aliases: ['luc ngoc', 'teal', 'ngoc', 'mint', 'xanh ngoc', 'bac ha'],
            hStart: 152,
            hSpan: 26,
            dot: '#14B8A6',
            defaultPage: 176
        },
        {
            id: 'cyan',
            name: 'Cyan',
            aliases: ['cyan', 'xanh lo', 'aqua', 'turquoise'],
            hStart: 180,
            hSpan: 24,
            dot: '#06B6D4',
            defaultPage: 208
        },
        {
            id: 'sky',
            name: 'Xanh trời',
            aliases: ['xanh troi', 'sky', 'xanh da troi', 'azure', 'xanh bien nhat'],
            hStart: 205,
            hSpan: 24,
            dot: '#0EA5E9',
            defaultPage: 240
        },
        {
            id: 'blue',
            name: 'Xanh dương',
            aliases: ['xanh duong', 'blue', 'xanh bien', 'cobalt', 'royal', 'xanh'],
            hStart: 230,
            hSpan: 28,
            dot: '#2563EB',
            defaultPage: 272
        },
        {
            id: 'purple',
            name: 'Tím',
            aliases: ['tim', 'purple', 'violet', 'indigo', 'oai huong', 'lavender'],
            hStart: 260,
            hSpan: 32,
            dot: '#7C3AED',
            defaultPage: 308
        },
        {
            id: 'magenta',
            name: 'Magenta',
            aliases: ['magenta', 'fuchsia', 'tim hong', 'canh sen'],
            hStart: 294,
            hSpan: 26,
            dot: '#D946EF',
            defaultPage: 344
        },
        {
            id: 'pink',
            name: 'Hồng',
            aliases: ['hong', 'pink', 'rose', 'hong phan', 'hong dao'],
            hStart: 322,
            hSpan: 26,
            dot: '#EC4899',
            defaultPage: 380
        },
        {
            id: 'neutral',
            name: 'Trung tính',
            aliases: ['trung tinh', 'neutral', 'xam', 'gray', 'grey', 'ghi', 'tro', 'bac'],
            hStart: 0,
            hSpan: 360,
            dot: '#737373',
            defaultPage: 416,
            isNeutral: true
        }
    ];

    // Các từ khóa màu phổ thông tiếng Việt -> màu HEX tham chiếu trực tiếp
    const NAMED_COLORS = [
        { keywords: ['hong pastel', 'pastel hong', 'pastel'], hex: '#F9A8D4', label: 'Hồng Pastel' },
        { keywords: ['xanh mint', 'mint'], hex: '#6EE7B7', label: 'Xanh Mint' },
        { keywords: ['xanh reu', 'reu', 'olive'], hex: '#556B2F', label: 'Xanh Rêu' },
        { keywords: ['navy', 'xanh navy', 'xanh than'], hex: '#1E3A8A', label: 'Xanh Navy' },
        { keywords: ['be', 'beige', 'kem', 'cream'], hex: '#E7D8C9', label: 'Màu Be / Kem' },
        { keywords: ['nau', 'brown', 'ca phe', 'coffee', 'socola'], hex: '#78350F', label: 'Nâu Cà Phê' },
        { keywords: ['san ho', 'coral'], hex: '#FB7185', label: 'Đỏ San Hô' },
        { keywords: ['oai huong', 'lavender'], hex: '#A78BFA', label: 'Tím Oải Hương' },
        { keywords: ['vang dong', 'dong', 'bronze'], hex: '#B45309', label: 'Vàng Đồng' },
        { keywords: ['trang', 'white'], hex: '#FFFFFF', label: 'Trắng tinh' },
        { keywords: ['den', 'black'], hex: '#111827', label: 'Đen than' }
    ];

    App.Constants = {
        TOTAL_COLORS,
        MAX_INDEX,
        ROWS_PER_STRIP,
        STRIPS_PER_SPREAD,
        MAX_PINS,
        STORAGE_KEY,
        BIT_DEPTH_PROFILES,
        COLOR_FAMILIES,
        NAMED_COLORS
    };
})(window);
