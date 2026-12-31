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
        6:  { bits: 6,  levels: 64,   maxVal: 63,   totalColors: 262144n,      shortTotal: '262K colors (64³)' },
        8:  { bits: 8,  levels: 256,  maxVal: 255,  totalColors: 16777216n,    shortTotal: '16.7M colors (256³)' },
        10: { bits: 10, levels: 1024, maxVal: 1023, totalColors: 1073741824n,  shortTotal: '1.07B colors (1024³)' },
        12: { bits: 12, levels: 4096, maxVal: 4095, totalColors: 68719476736n, shortTotal: '68.7B colors (4096³)' }
    };

    const COLOR_FAMILIES = [
        {
            id: 'red',
            name: 'Red',
            aliases: ['red', 'crimson', 'scarlet', 'ruby', 'vermilion'],
            hStart: 350,
            hSpan: 22,
            dot: '#E11D48',
            defaultPage: 10
        },
        {
            id: 'orange',
            name: 'Orange',
            aliases: ['orange', 'amber', 'tangerine', 'terracotta', 'peach'],
            hStart: 14,
            hSpan: 26,
            dot: '#F97316',
            defaultPage: 38
        },
        {
            id: 'yellow',
            name: 'Yellow',
            aliases: ['yellow', 'gold', 'lemon', 'saffron', 'mustard'],
            hStart: 42,
            hSpan: 24,
            dot: '#EAB308',
            defaultPage: 68
        },
        {
            id: 'yellowgreen',
            name: 'Yellow-Green',
            aliases: ['yellow green', 'yellowgreen', 'lime', 'chartreuse', 'olive'],
            hStart: 68,
            hSpan: 34,
            dot: '#84CC16',
            defaultPage: 104
        },
        {
            id: 'green',
            name: 'Green',
            aliases: ['green', 'emerald', 'forest', 'jade', 'sage'],
            hStart: 106,
            hSpan: 44,
            dot: '#22C55E',
            defaultPage: 140
        },
        {
            id: 'teal',
            name: 'Teal',
            aliases: ['teal', 'mint', 'jade green', 'seafoam', 'lagoon'],
            hStart: 152,
            hSpan: 26,
            dot: '#14B8A6',
            defaultPage: 176
        },
        {
            id: 'cyan',
            name: 'Cyan',
            aliases: ['cyan', 'aqua', 'turquoise', 'cerulean'],
            hStart: 180,
            hSpan: 24,
            dot: '#06B6D4',
            defaultPage: 208
        },
        {
            id: 'sky',
            name: 'Sky',
            aliases: ['sky', 'sky blue', 'azure', 'light blue', 'cerulean'],
            hStart: 205,
            hSpan: 24,
            dot: '#0EA5E9',
            defaultPage: 240
        },
        {
            id: 'blue',
            name: 'Blue',
            aliases: ['blue', 'cobalt', 'royal', 'sapphire', 'navy'],
            hStart: 230,
            hSpan: 28,
            dot: '#2563EB',
            defaultPage: 272
        },
        {
            id: 'purple',
            name: 'Purple',
            aliases: ['purple', 'violet', 'indigo', 'lavender', 'amethyst'],
            hStart: 260,
            hSpan: 32,
            dot: '#7C3AED',
            defaultPage: 308
        },
        {
            id: 'magenta',
            name: 'Magenta',
            aliases: ['magenta', 'fuchsia', 'orchid', 'berry'],
            hStart: 294,
            hSpan: 26,
            dot: '#D946EF',
            defaultPage: 344
        },
        {
            id: 'pink',
            name: 'Pink',
            aliases: ['pink', 'rose', 'blush', 'pastel pink', 'salmon'],
            hStart: 322,
            hSpan: 26,
            dot: '#EC4899',
            defaultPage: 380
        },
        {
            id: 'neutral',
            name: 'Neutral',
            aliases: ['neutral', 'gray', 'grey', 'slate', 'ash', 'silver', 'charcoal'],
            hStart: 0,
            hSpan: 360,
            dot: '#737373',
            defaultPage: 416,
            isNeutral: true
        }
    ];

    // Common English color keywords -> direct HEX reference swatches
    const NAMED_COLORS = [
        { keywords: ['pastel pink', 'pastel'], hex: '#F9A8D4', label: 'Pastel Pink' },
        { keywords: ['mint', 'mint green'], hex: '#6EE7B7', label: 'Mint Green' },
        { keywords: ['olive', 'moss', 'olive green'], hex: '#556B2F', label: 'Olive Green' },
        { keywords: ['navy', 'navy blue'], hex: '#1E3A8A', label: 'Navy Blue' },
        { keywords: ['beige', 'cream', 'ivory'], hex: '#E7D8C9', label: 'Beige / Cream' },
        { keywords: ['brown', 'coffee', 'chocolate', 'espresso'], hex: '#78350F', label: 'Coffee Brown' },
        { keywords: ['coral', 'coral red'], hex: '#FB7185', label: 'Coral Red' },
        { keywords: ['lavender', 'lilac'], hex: '#A78BFA', label: 'Lavender' },
        { keywords: ['bronze', 'copper', 'amber bronze'], hex: '#B45309', label: 'Bronze' },
        { keywords: ['white', 'pure white'], hex: '#FFFFFF', label: 'Pure White' },
        { keywords: ['black', 'charcoal black'], hex: '#111827', label: 'Charcoal Black' }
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
