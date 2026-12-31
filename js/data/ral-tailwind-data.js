(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { srgbToLab, srgbToOklch, hexToRgb8, normalizeText } = App.ColorMath;

    function toOklabVec(r8, g8, b8) {
        const o = srgbToOklch(r8 / 255, g8 / 255, b8 / 255);
        const rad = (o.H * Math.PI) / 180;
        return { L: o.L, a: o.C * Math.cos(rad), b: o.C * Math.sin(rad) };
    }

    function oklabDist(v1, v2) {
        return Math.hypot(v1.L - v2.L, v1.a - v2.a, v1.b - v2.b);
    }

    // =========================================================================
    // 1. RAL CLASSIC OFFICIAL CHART (216 MÀU CHUẨN CHÂU ÂU RAL 1000–9023)
    // =========================================================================
    const RAL_GROUPS = [
        { id: 'all', short: 'All', label: 'All', dot: '#FFFFFF' },
        { id: '1', short: 'Yellow', title: 'Yellow & Beige', range: 'RAL 1000–1037', dot: '#EAB308' },
        { id: '2', short: 'Orange', title: 'Orange', range: 'RAL 2000–2017', dot: '#F97316' },
        { id: '3', short: 'Red', title: 'Red', range: 'RAL 3000–3033', dot: '#DC2626' },
        { id: '4', short: 'Violet', title: 'Violet', range: 'RAL 4001–4012', dot: '#9333EA' },
        { id: '5', short: 'Blue', title: 'Blue', range: 'RAL 5000–5026', dot: '#2563EB' },
        { id: '6', short: 'Green', title: 'Green', range: 'RAL 6000–6039', dot: '#16A34A' },
        { id: '7', short: 'Grey', title: 'Grey', range: 'RAL 7000–7048', dot: '#71717A' },
        { id: '8', short: 'Brown', title: 'Brown', range: 'RAL 8000–8029', dot: '#854D0E' },
        { id: '9', short: 'White & black', title: 'White & Black', range: 'RAL 9001–9023', dot: '#A1A1AA' }
    ];

    const RAW_RAL = [
        // 1xxx Yellows
        ['1000','Green beige','#BEBD7F','Grünbeige'],['1001','Beige','#C2B078','Beige'],['1002','Sand yellow','#C6A664','Sandgelb'],
        ['1003','Signal yellow','#E5BE01','Signalgelb'],['1004','Golden yellow','#CDA434','Goldgelb'],['1005','Honey yellow','#A98307','Honiggelb'],
        ['1006','Maize yellow','#E4A010','Maisgelb'],['1007','Daffodil yellow','#DC9D00','Narzissengelb'],['1011','Brown beige','#8A6642','Braunbeige'],
        ['1012','Lemon yellow','#C7B446','Zitronengelb'],['1013','Oyster white','#EAE6CA','Perlweiß'],['1014','Ivory','#DFCEA1','Elfenbein'],
        ['1015','Light ivory','#E6D690','Hellelfenbein'],['1016','Sulfur yellow','#EDFF21','Schwefelgelb'],['1017','Saffron yellow','#F5D033','Safrangelb'],
        ['1018','Zinc yellow','#F8F32B','Zinkgelb'],['1019','Grey beige','#9E9764','Graubeige'],['1020','Olive yellow','#999950','Olivgelb'],
        ['1021','Colza yellow','#F3DA0B','Rapsgelb'],['1023','Traffic yellow','#FAD201','Verkehrsgelb'],['1024','Ochre yellow','#AEA04B','Ockergelb'],
        ['1026','Luminous yellow','#FFFF00','Leuchtgelb'],['1027','Curry','#9D9101','Currygelb'],['1028','Melon yellow','#F4A900','Melonengelb'],
        ['1032','Broom yellow','#D6AE01','Ginstergelb'],['1033','Dahlia yellow','#F3A505','Dahliengelb'],['1034','Pastel yellow','#EFA94A','Pastellgelb'],
        ['1035','Pearl beige','#6A5D4D','Perlbeige'],['1036','Pearl gold','#705335','Perlgold'],['1037','Sun yellow','#F39F18','Sonnengelb'],
        // 2xxx Oranges
        ['2000','Yellow orange','#ED760E','Gelborange'],['2001','Red orange','#C93C20','Rotorange'],['2002','Vermilion','#CB2821','Blutorange'],
        ['2003','Pastel orange','#FF7514','Pastellorange'],['2004','Pure orange','#F44611','Reinorange'],['2005','Luminous orange','#FF2301','Leuchtorange'],
        ['2007','Luminous bright orange','#FFA420','Leuchthellorange'],['2008','Bright red orange','#F75E25','Hellrotorange'],['2009','Traffic orange','#F54021','Verkehrsorange'],
        ['2010','Signal orange','#D84B20','Signalorange'],['2011','Deep orange','#EC7C26','Tieforange'],['2012','Salmon orange','#E55137','Lachsorange'],
        ['2013','Pearl orange','#C35831','Perlorange'],['2017','RAL orange','#FA4402','RAL Orange'],
        // 3xxx Reds
        ['3000','Flame red','#AF2B1E','Feuerrot'],['3001','Signal red','#A52019','Signalrot'],['3002','Carmine red','#A2231D','Karminrot'],
        ['3003','Ruby red','#9B111E','Rubinrot'],['3004','Purple red','#75151E','Purpurrot'],['3005','Wine red','#5E2129','Weinrot'],
        ['3007','Black red','#412227','Schwarzrot'],['3009','Oxide red','#642424','Oxidrot'],['3011','Brown red','#781F19','Braunrot'],
        ['3012','Beige red','#C1876B','Beigerot'],['3013','Tomato red','#A12312','Tomatenrot'],['3014','Antique pink','#D36E70','Altrosa'],
        ['3015','Light pink','#EA899A','Hellrosa'],['3016','Coral red','#B32821','Korallenrot'],['3017','Rose','#E63244','Rosé'],
        ['3018','Strawberry red','#D53032','Erdbeerrot'],['3020','Traffic red','#CC0605','Verkehrsrot'],['3022','Salmon pink','#D95030','Lachsrot'],
        ['3024','Luminous red','#F80000','Leuchtrot'],['3026','Luminous bright red','#FE0000','Leuchthellrot'],['3027','Raspberry red','#C51D34','Himbeerrot'],
        ['3028','Pure red','#CB3234','Reinrot'],['3031','Orient red','#B32428','Orientrot'],['3032','Pearl ruby red','#721422','Perlrubinrot'],
        ['3033','Pearl pink','#B44C43','Perlrosa'],
        // 4xxx Violets
        ['4001','Red lilac','#6D3F5B','Rotlila'],['4002','Red violet','#922B3E','Rotviolett'],['4003','Heather violet','#DE4C8A','Erikaviolett'],
        ['4004','Claret violet','#641C34','Bordeauxviolett'],['4005','Blue lilac','#6C4675','Blaulila'],['4006','Traffic purple','#A03472','Verkehrspurpur'],
        ['4007','Purple violet','#4A192C','Purpurviolett'],['4008','Signal violet','#924E7D','Signalviolett'],['4009','Pastel violet','#A18594','Pastellviolett'],
        ['4010','Telemagenta','#CF3476','Telemagenta'],['4011','Pearl violet','#8673A1','Perlviolett'],['4012','Pearl blackberry','#6C6874','Perlbrombeer'],
        // 5xxx Blues
        ['5000','Violet blue','#354D73','Violettblau'],['5001','Green blue','#1F3438','Grünblau'],['5002','Ultramarine blue','#20214F','Ultramarinblau'],
        ['5003','Sapphire blue','#1D1E33','Saphirblau'],['5004','Black blue','#18171C','Schwarzblau'],['5005','Signal blue','#1E2460','Signalblau'],
        ['5007','Brilliant blue','#3E5F8A','Brillantblau'],['5008','Grey blue','#26252D','Graublau'],['5009','Azure blue','#025669','Azurblau'],
        ['5010','Gentian blue','#0E294B','Enzianblau'],['5011','Steel blue','#231A24','Stahlblau'],['5012','Light blue','#3B83BD','Lichtblau'],
        ['5013','Cobalt blue','#1E213D','Kobaltblau'],['5014','Pigeon blue','#606E8C','Taubenblau'],['5015','Sky blue','#2271B3','Himmelblau'],
        ['5017','Traffic blue','#063971','Verkehrsblau'],['5018','Turquoise blue','#3F888F','Türkisblau'],['5019','Capri blue','#1B5583','Capriblau'],
        ['5020','Ocean blue','#1D334A','Ozeanblau'],['5021','Water blue','#256D7B','Wasserblau'],['5022','Night blue','#252850','Nachtblau'],
        ['5023','Distant blue','#49678D','Fernblau'],['5024','Pastel blue','#5D9B9B','Pastellblau'],['5025','Pearl gentian blue','#2A6478','Perlenzian'],
        ['5026','Pearl night blue','#102C54','Perlnachtblau'],
        // 6xxx Greens
        ['6000','Patina green','#316650','Patinagrün'],['6001','Emerald green','#287233','Smaragdgrün'],['6002','Leaf green','#2D572C','Laubgrün'],
        ['6003','Olive green','#424632','Olivgrün'],['6004','Blue green','#1F3A3D','Blaugrün'],['6005','Moss green','#2F4538','Moosgrün'],
        ['6006','Grey olive','#3E3B32','Grauoliv'],['6007','Bottle green','#343B29','Flaschengrün'],['6008','Brown green','#39352A','Braungrün'],
        ['6009','Fir green','#31372B','Tannengrün'],['6010','Grass green','#35682D','Grasgrün'],['6011','Reseda green','#587246','Resedagrün'],
        ['6012','Black green','#343E40','Schwarzgrün'],['6013','Reed green','#6C7156','Schilfgrün'],['6014','Yellow olive','#47402E','Gelboliv'],
        ['6015','Black olive','#3B3C36','Schwarzoliv'],['6016','Turquoise green','#1E5945','Türkisgrün'],['6017','May green','#4C9141','Maigrün'],
        ['6018','Yellow green','#57A639','Gelbgrün'],['6019','Pastel green','#BDECB6','Weißgrün'],['6020','Chrome green','#2E3A23','Chromoxidgrün'],
        ['6021','Pale green','#89AC76','Blassgrün'],['6022','Olive drab','#25221B','Braunoliv'],['6024','Traffic green','#308446','Verkehrsgrün'],
        ['6025','Fern green','#3D642D','Farngrün'],['6026','Opal green','#015D52','Opalgrün'],['6027','Light green','#84C3BE','Lichtgrün'],
        ['6028','Pine green','#2C5545','Kieferngrün'],['6029','Mint green','#20603D','Minzgrün'],['6032','Signal green','#317F43','Signalgrün'],
        ['6033','Mint turquoise','#497E76','Minttürkis'],['6034','Pastel turquoise','#7FB5B5','Pastelltürkis'],['6035','Pearl green','#1C542D','Perlgrün'],
        ['6036','Pearl opal green','#193737','Perlopalgrün'],['6037','Pure green','#008F39','Reingrün'],['6038','Luminous green','#00BB2D','Leuchtgrün'],
        ['6039','Fibrous green','#84B547','Fasergrün'],
        // 7xxx Greys
        ['7000','Squirrel grey','#78858B','Fehgrau'],['7001','Silver grey','#8A9597','Silbergrau'],['7002','Olive grey','#7E7B52','Olivgrau'],
        ['7003','Moss grey','#6C7059','Moosgrau'],['7004','Signal grey','#969992','Signalgrau'],['7005','Mouse grey','#646B63','Mausgrau'],
        ['7006','Beige grey','#6D6552','Beigegrau'],['7008','Khaki grey','#6A5F31','Khakigrau'],['7009','Green grey','#4D5645','Grüngrau'],
        ['7010','Tarpaulin grey','#4C514A','Zeltgrau'],['7011','Iron grey','#434B4D','Eisengrau'],['7012','Basalt grey','#4E5754','Basaltgrau'],
        ['7013','Brown grey','#464531','Braungrau'],['7015','Slate grey','#434750','Schiefergrau'],['7016','Anthracite grey','#383E42','Anthrazitgrau'],
        ['7021','Black grey','#23282B','Schwarzgrau'],['7022','Umbra grey','#332F2C','Umbragrau'],['7023','Concrete grey','#686C5E','Betongrau'],
        ['7024','Graphite grey','#474A51','Graphitgrau'],['7026','Granite grey','#2F353B','Granitgrau'],['7030','Stone grey','#8B8C7A','Steingrau'],
        ['7031','Blue grey','#474B4E','Blaugrau'],['7032','Pebble grey','#B8B799','Kieselgrau'],['7033','Cement grey','#7D8471','Zementgrau'],
        ['7034','Yellow grey','#8F8B66','Gelbgrau'],['7035','Light grey','#D7D7D7','Lichtgrau'],['7036','Platinum grey','#7F7679','Platingrau'],
        ['7037','Dusty grey','#7D7F7D','Staubgrau'],['7038','Agate grey','#B5B8B1','Achatgrau'],['7039','Quartz grey','#6C6960','Quarzgrau'],
        ['7040','Window grey','#9DA1AA','Fenstergrau'],['7042','Traffic grey A','#8D948D','Verkehrsgrau A'],['7043','Traffic grey B','#4E5452','Verkehrsgrau B'],
        ['7044','Silk grey','#CAC4B0','Seidengrau'],['7045','Telegrey 1','#909090','Telegrau 1'],['7046','Telegrey 2','#82898F','Telegrau 2'],
        ['7047','Telegrey 4','#D0D0D0','Telegrau 4'],['7048','Pearl mouse grey','#898176','Perlmausgrau'],
        // 8xxx Browns
        ['8000','Green brown','#826C34','Grünbraun'],['8001','Ochre brown','#955F20','Ockerbraun'],['8002','Signal brown','#6C3B2A','Signalbraun'],
        ['8003','Clay brown','#734222','Lehmbraun'],['8004','Copper brown','#8E402A','Kupferbraun'],['8007','Fawn brown','#59351F','Rehbraun'],
        ['8008','Olive brown','#6F4F28','Olivbraun'],['8011','Nut brown','#5B3A29','Nussbraun'],['8012','Red brown','#592321','Rotbraun'],
        ['8014','Sepia brown','#382C1E','Sepiabraun'],['8015','Chestnut brown','#633A34','Kastanienbraun'],['8016','Mahogany brown','#4C2F27','Mahagonibraun'],
        ['8017','Chocolate brown','#45322E','Schokoladenbraun'],['8019','Grey brown','#403A3A','Graubraun'],['8022','Black brown','#212121','Schwarzbraun'],
        ['8023','Orange brown','#A65E2E','Orangebraun'],['8024','Beige brown','#79553D','Beigebraun'],['8025','Pale brown','#755C48','Blassbraun'],
        ['8028','Terra brown','#4E3B31','Terrabraun'],['8029','Pearl copper','#763C28','Perlkupfer'],
        // 9xxx Whites & Blacks
        ['9001','Cream','#FDF4E3','Cremeweiß'],['9002','Grey white','#E7EBDA','Grauweiß'],['9003','Signal white','#F4F4F4','Signalweiß'],
        ['9004','Signal black','#282828','Signalschwarz'],['9005','Jet black','#0A0A0A','Tiefschwarz'],['9006','White aluminium','#A5A5A5','Weißaluminium'],
        ['9007','Grey aluminium','#8F8F8F','Graualuminium'],['9010','Pure white','#FFFFFF','Reinweiß'],['9011','Graphite black','#1C1C1C','Graphitschwarz'],
        ['9012','Cleanroom white','#FFFDE6','Reinraumweiß'],['9016','Traffic white','#F6F6F6','Verkehrsweiß'],['9017','Traffic black','#1E1E1E','Verkehrsschwarz'],
        ['9018','Papyrus white','#D7D7D7','Papyrusweiß'],
        ['9022','Pearl light grey','#9C9C9C','Perlhellgrau'],['9023','Pearl dark grey','#828282','Perldunkelgrau']
    ];

    const RAL_ITEMS = RAW_RAL.map(([num, name, hex, de]) => {
        const rgb = hexToRgb8(hex);
        const r12 = Math.round((rgb.r * 4095) / 255);
        const g12 = Math.round((rgb.g * 4095) / 255);
        const b12 = Math.round((rgb.b * 4095) / 255);
        const lab = srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const oklab = toOklabVec(rgb.r, rgb.g, rgb.b);
        return {
            num,
            code: `RAL ${num}`,
            name,
            de: de || name,
            group: num[0],
            hex: hex.toUpperCase(),
            r8: rgb.r, g8: rgb.g, b8: rgb.b,
            r12, g12, b12,
            lab,
            oklab
        };
    });

    function findRalByQuery(q) {
        const norm = normalizeText(q).replace(/^ral\s*/i, '').trim();
        if (!norm) return null;
        return RAL_ITEMS.find((it) => it.num === norm || normalizeText(it.code) === normalizeText(q)) || null;
    }

    function findNearestRal(r8, g8, b8, limit) {
        const targetLab = srgbToLab(r8 / 255, g8 / 255, b8 / 255);
        const targetOk = toOklabVec(r8, g8, b8);
        const scored = RAL_ITEMS.map((item) => {
            const okD = oklabDist(targetOk, item.oklab);
            const dE = Math.sqrt(
                Math.pow(targetLab.L - item.lab.L, 2) +
                Math.pow(targetLab.a - item.lab.a, 2) +
                Math.pow(targetLab.b - item.lab.b, 2)
            );
            return { item, okDist: okD, deltaE: dE };
        });
        scored.sort((a, b) => a.okDist - b.okDist);
        return limit ? scored.slice(0, limit) : scored[0];
    }

    // =========================================================================
    // 2. TAILWIND CSS OFFICIAL COLOR PALETTE (22 NHÓM × 11 SẮC ĐỘ = 242 MÀU)
    // =========================================================================
    const TAILWIND_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
    const RAW_TAILWIND = [
        ['slate',   ['#F8FAFC','#F1F5F9','#E2E8F0','#CBD5E1','#94A3B8','#64748B','#475569','#334155','#1E293B','#0F172A','#020617']],
        ['gray',    ['#F9FAFB','#F3F4F6','#E5E7EB','#D1D5DB','#9CA3AF','#6B7280','#4B5563','#374151','#1F2937','#111827','#030712']],
        ['zinc',    ['#FAFAFA','#F4F4F5','#E4E4E7','#D4D4D8','#A1A1AA','#71717A','#52525B','#3F3F46','#27272A','#18181B','#09090B']],
        ['neutral', ['#FAFAFA','#F5F5F5','#E5E5E5','#D4D4D4','#A3A3A3','#737373','#525252','#404040','#262626','#171717','#0A0A0A']],
        ['stone',   ['#FAFAF9','#F5F5F4','#E7E5E4','#D6D3D1','#A8A29E','#78716C','#57534E','#44403C','#292524','#1C1917','#0C0A09']],
        ['red',     ['#FEF2F2','#FEE2E2','#FECACA','#FCA5A5','#F87171','#EF4444','#DC2626','#B91C1C','#991B1B','#7F1D1D','#450A0A']],
        ['orange',  ['#FFF7ED','#FFEDD5','#FED7AA','#FDBA74','#FB923C','#F97316','#EA580C','#C2410C','#9A3412','#7C2D12','#431407']],
        ['amber',   ['#FFFBEB','#FEF3C7','#FDE68A','#FCD34D','#FBBF24','#F59E0B','#D97706','#B45309','#92400E','#78350F','#451A03']],
        ['yellow',  ['#FEFCE8','#FEF9C3','#FEF08A','#FDE047','#FACC15','#EAB308','#CA8A04','#A16207','#854D0E','#713F12','#422006']],
        ['lime',    ['#F7FEE7','#ECFCCB','#D9F99D','#BEF264','#A3E635','#84CC16','#65A30D','#4D7C0F','#3F6212','#365314','#1A2E05']],
        ['green',   ['#F0FDF4','#DCFCE7','#BBF7D0','#86EFAC','#4ADE80','#22C55E','#16A34A','#15803D','#166534','#14532D','#052E16']],
        ['emerald', ['#ECFDF5','#D1FAE5','#A7F3D0','#6EE7B7','#34D399','#10B981','#059669','#047857','#065F46','#064E3B','#022C22']],
        ['teal',    ['#F0FDFA','#CCFBF1','#99F6E4','#5EEAD4','#2DD4BF','#14B8A6','#0D9488','#0F766E','#115E59','#134E4A','#042F2E']],
        ['cyan',    ['#ECFEFF','#CFFAFE','#A5F3FC','#67E8F9','#22D3EE','#06B6D4','#0891B2','#0E7490','#155E75','#164E63','#083344']],
        ['sky',     ['#F0F9FF','#E0F2FE','#BAE6FD','#7DD3FC','#38BDF8','#0EA5E9','#0284C7','#0369A1','#075985','#0C4A6E','#082F49']],
        ['blue',    ['#EFF6FF','#DBEAFE','#BFDBFE','#93C5FD','#60A5FA','#3B82F6','#2563EB','#1D4ED8','#1E40AF','#1E3A8A','#172554']],
        ['indigo',  ['#EEF2FF','#E0E7FF','#C7D2FE','#A5B4FC','#818CF8','#6366F1','#4F46E5','#4338CA','#3730A3','#312E81','#1E1B4B']],
        ['violet',  ['#F5F3FF','#EDE9FE','#DDD6FE','#C4B5FD','#A78BFA','#8B5CF6','#7C3AED','#6D28D9','#5B21B6','#4C1D95','#2E1065']],
        ['purple',  ['#FAF5FF','#F3E8FF','#E9D5FF','#D8B4FE','#C084FC','#A855F7','#9333EA','#7E22CE','#6B21A8','#581C87','#3B0764']],
        ['fuchsia', ['#FDF4FF','#FAE8FF','#F5D0FE','#F0ABFC','#E879F9','#D946EF','#C026D3','#A21CAF','#86198F','#701A75','#4A044E']],
        ['pink',    ['#FDF2F8','#FCE7F3','#FBCFE8','#F9A8D4','#F472B6','#EC4899','#DB2777','#BE185D','#9D174D','#831843','#500724']],
        ['rose',    ['#FFF1F2','#FFE4E6','#FECDD3','#FDA4AF','#FB7185','#F43F5E','#E11D48','#BE123C','#9F1239','#881337','#4C0519']]
    ];

    const TAILWIND_FAMILIES = RAW_TAILWIND.map(([family, hexes]) => {
        const shades = hexes.map((hex, i) => {
            const shade = TAILWIND_SHADES[i];
            const rgb = hexToRgb8(hex);
            const r12 = Math.round((rgb.r * 4095) / 255);
            const g12 = Math.round((rgb.g * 4095) / 255);
            const b12 = Math.round((rgb.b * 4095) / 255);
            const lab = srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
            const oklab = toOklabVec(rgb.r, rgb.g, rgb.b);
            return {
                family,
                shade,
                token: `${family}-${shade}`,
                hex: hex.toUpperCase(),
                r8: rgb.r, g8: rgb.g, b8: rgb.b,
                r12, g12, b12,
                lab,
                oklab
            };
        });
        return { family, label: family.charAt(0).toUpperCase() + family.slice(1), shades };
    });

    const TAILWIND_FLAT = TAILWIND_FAMILIES.flatMap((f) => f.shades);

    function findTailwindByQuery(q) {
        const norm = normalizeText(q).replace(/^(bg|text|border)-/, '').replace(/\s+/g, '-');
        return TAILWIND_FLAT.find((it) => it.token === norm) || null;
    }

    function findNearestTailwind(r8, g8, b8, limit) {
        const targetLab = srgbToLab(r8 / 255, g8 / 255, b8 / 255);
        const targetOk = toOklabVec(r8, g8, b8);
        const scored = TAILWIND_FLAT.map((item) => {
            const okD = oklabDist(targetOk, item.oklab);
            const dE = Math.sqrt(
                Math.pow(targetLab.L - item.lab.L, 2) +
                Math.pow(targetLab.a - item.lab.a, 2) +
                Math.pow(targetLab.b - item.lab.b, 2)
            );
            return { item, okDist: okD, deltaE: dE };
        });
        scored.sort((a, b) => a.okDist - b.okDist);
        return limit ? scored.slice(0, limit) : scored[0];
    }

    // =========================================================================
    // 3. CURATED PALETTE LIBRARY (THƯ VIỆN BẢNG PHỐI MÀU TUYỂN CHỌN)
    // =========================================================================
    const CURATED_PALETTES = [
        { name: 'Obsidian Neon', tag: 'Dark UI', colors: ['#09090B', '#18181B', '#22C55E', '#06B6D4', '#F8FAFC'] },
        { name: 'Tokyo Midnight', tag: 'Cyber', colors: ['#0B1021', '#1E1B4B', '#6366F1', '#EC4899', '#F43F5E'] },
        { name: 'Nordic Slate', tag: 'Minimal', colors: ['#0F172A', '#334155', '#64748B', '#CBD5E1', '#F8FAFC'] },
        { name: 'Swiss Poster', tag: 'Editorial', colors: ['#111111', '#E63946', '#F4A261', '#F1FAEE', '#1D3557'] },
        { name: 'Emerald Studio', tag: 'Product', colors: ['#022C22', '#065F46', '#10B981', '#6EE7B7', '#ECFDF5'] },
        { name: 'Warm Terracotta', tag: 'Interior', colors: ['#292524', '#7C2D12', '#C2410C', '#FDBA74', '#FFF7ED'] },
        { name: 'Aurora Prism', tag: 'Gradient', colors: ['#3B82F6', '#8B5CF6', '#EC4899', '#F97316', '#FACC15'] },
        { name: 'Matcha Espresso', tag: 'Brand', colors: ['#1C1917', '#44403C', '#65A30D', '#BEF264', '#FAFAF9'] },
        { name: 'Crimson Luxury', tag: 'Fashion', colors: ['#0A0A0A', '#450A0A', '#991B1B', '#E11D48', '#FFE4E6'] },
        { name: 'Oceanic Depth', tag: 'Tech', colors: ['#082F49', '#0369A1', '#0EA5E9', '#38BDF8', '#E0F2FE'] },
        { name: 'Velvet Violet', tag: 'AI / SaaS', colors: ['#09090B', '#2E1065', '#7C3AED', '#C084FC', '#F5F3FF'] },
        { name: 'Solar Amber', tag: 'Energy', colors: ['#18181B', '#78350F', '#D97706', '#FBBF24', '#FEF3C7'] }
    ];

    // =========================================================================
    // 4. 29 COLORS OF THE YEAR (2000–2026, GỒM 2016 & 2021 MỖI NĂM 2 MÀU)
    // =========================================================================
    const PT_COLORS_OF_YEAR = [
        ['2026','Cloud Dancer','11-4201','#F0EEE9'],
        ['2025','Mocha Mousse','17-1230','#A47864'],
        ['2024','Peach Fuzz','13-1023','#FFBE98'],
        ['2023','Viva Magenta','18-1750','#BB2649'],
        ['2022','Very Peri','17-3938','#6667AB'],
        ['2021','Illuminating','13-0647','#F5DF4D'],
        ['2021','Ultimate Gray','17-5104','#939597'],
        ['2020','Classic Blue','19-4052','#0F4C81'],
        ['2019','Living Coral','16-1546','#FF6F61'],
        ['2018','Ultra Violet','18-3838','#5F4B8B'],
        ['2017','Greenery','15-0343','#88B04B'],
        ['2016','Serenity','15-3919','#92A8D1'],
        ['2016','Rose Quartz','13-1520','#F7CAC9'],
        ['2015','Marsala','18-1438','#955251'],
        ['2014','Radiant Orchid','18-3224','#B163A3'],
        ['2013','Emerald','17-5641','#009473'],
        ['2012','Tangerine Tango','17-1463','#DD4124'],
        ['2011','Honeysuckle','18-2120','#D94F70'],
        ['2010','Turquoise','15-5519','#45B5AA'],
        ['2009','Mimosa','14-0848','#F0C05A'],
        ['2008','Blue Iris','18-3943','#5A5B9F'],
        ['2007','Chili Pepper','19-1557','#9B1B30'],
        ['2006','Sand Dollar','13-1106','#DECDBE'],
        ['2005','Blue Turquoise','15-5217','#53B0AE'],
        ['2004','Tigerlily','17-1456','#E2583E'],
        ['2003','Aqua Sky','14-4811','#7BC4C4'],
        ['2002','True Red','19-1664','#BF1932'],
        ['2001','Fuchsia Rose','17-2031','#C74375'],
        ['2000','Cerulean','15-4020','#98B2D1']
    ].map(([year, name, code, hex]) => {
        const rgb = hexToRgb8(hex);
        const r12 = Math.round((rgb.r * 4095) / 255);
        const g12 = Math.round((rgb.g * 4095) / 255);
        const b12 = Math.round((rgb.b * 4095) / 255);
        return { year, name, code: `PT ${code}`, rawCode: code, hex: hex.toUpperCase(), r8: rgb.r, g8: rgb.g, b8: rgb.b, r12, g12, b12, oklab: toOklabVec(rgb.r, rgb.g, rgb.b) };
    });

    App.RalTailwind = {
        RAL_GROUPS,
        RAL_ITEMS,
        findRalByQuery,
        findNearestRal,
        TAILWIND_SHADES,
        TAILWIND_FAMILIES,
        TAILWIND_FLAT,
        findTailwindByQuery,
        findNearestTailwind,
        CURATED_PALETTES,
        PT_COLORS_OF_YEAR
    };
})(window);
