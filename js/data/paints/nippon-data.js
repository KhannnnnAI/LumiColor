(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { hexToRgb8, srgbToLab, normalizeText } = App.ColorMath;

    // Dữ liệu 308 màu chính thức trích xuất từ Tong_Hop_Bang_Mau_Nippon.docx (205 Premium + 95 Off-White + 8 Màu ngói)
    const NIPPON_FAMILIES = [
    {
        "id": "all",
        "label": "Tất cả họ màu",
        "en": "All families"
    },
    {
        "id": "premium",
        "label": "Premium",
        "en": "Premium Named"
    },
    {
        "id": "gr",
        "label": "Dải GR",
        "en": "Nippon GR"
    },
    {
        "id": "cv",
        "label": "Dải CV",
        "en": "Nippon CV"
    },
    {
        "id": "offwhite",
        "label": "Off-White",
        "en": "Off-White"
    },
    {
        "id": "roof",
        "label": "Màu ngói",
        "en": "Roof Colors"
    }
];

    const NIPPON_TONES = [
    {
        "id": "all",
        "label": "Tất cả sắc độ"
    },
    {
        "id": "white",
        "label": "Trắng & siêu nhạt"
    },
    {
        "id": "pastel",
        "label": "Tông phấn & dịu nhẹ"
    },
    {
        "id": "clear-bright",
        "label": "Tươi sáng & nổi bật"
    },
    {
        "id": "neutral",
        "label": "Trung tính & hài hòa"
    },
    {
        "id": "deep",
        "label": "Tông đậm & nổi bật"
    }
];

    const NIPPON_COLLECTIONS = [
    {
        "year": "205",
        "tag": "Bộ sưu tập",
        "title": "Premium Collection",
        "subtitle": "GR-01→60 · CV-01→30 · Chữ-số",
        "desc": "205 sắc màu cao cấp trích xuất vector chuẩn từ trang 3–6 catalogue Nippon Paint Việt Nam.",
        "url": "https://www.nipponpaint.com.vn/vi/mau-sac",
        "accent": "#C0CCCF"
    },
    {
        "year": "95",
        "tag": "Bộ sưu tập",
        "title": "Màu Off-White",
        "subtitle": "OW001 → OW095",
        "desc": "95 sắc trắng pha dịu mắt, lý tưởng cho phòng khách, phòng ngủ và không gian tối giản.",
        "url": "https://www.nipponpaint.com.vn/vi/mau-sac",
        "accent": "#EDE8E6"
    },
    {
        "year": "08",
        "tag": "Chuyên dụng",
        "title": "Màu dành cho ngói",
        "subtitle": "11R-1R → 18R-8R",
        "desc": "8 sắc màu sơn ngói chuyên dụng bền thời tiết theo catalogue Nippon Paint Việt Nam.",
        "url": "https://www.nipponpaint.com.vn/vi/mau-sac",
        "accent": "#B07058"
    },
    {
        "year": "08",
        "tag": "Dòng sản phẩm",
        "title": "8 dòng sơn cao cấp",
        "subtitle": "Odour-less · WeatherGard · SuperGard",
        "desc": "Mùi rất nhẹ, VOC thấp, không chứa APEO, kim loại nặng hay Phooc-môn.",
        "url": "https://www.nipponpaint.com.vn/vi/san-pham",
        "accent": "#6D6D62"
    }
];

    // [id, name, code, hex, family, familyVi, familyEn, toneKey, tone, colGroup, lrv, pageLbl]
    const RAW_NIPPON_ROWS = [
        ["nippon-nippon-gr-10","Nippon GR-10","Nippon GR-10","#E4E1DB","gr","Dải GR","Nippon GR","pastel","Tông phấn & dịu nhẹ","premium",75,"Trang 3"],
        ["nippon-nippon-gr-01","Nippon GR-01","Nippon GR-01","#E5E7E4","gr","Dải GR","Nippon GR","white","Trắng & siêu nhạt","premium",79,"Trang 3"],
        ["nippon-nippon-cv-04","Nippon CV-04","Nippon CV-04","#F0EADE","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",83,"Trang 3"],
        ["nippon-nippon-cv-05","Nippon CV-05","Nippon CV-05","#F6E9D8","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",83,"Trang 3"],
        ["nippon-nippon-gr-04","Nippon GR-04","Nippon GR-04","#DEDBD5","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",71,"Trang 3"],
        ["nippon-13a-2p","Ermine White","13A-2P","#E7E3D7","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",77,"Trang 3"],
        ["nippon-48a-2p","Cleo","48A-2P","#EEE4D0","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",78,"Trang 3"],
        ["nippon-nippon-cv-02","Nippon CV-02","Nippon CV-02","#F0ECD9","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",84,"Trang 3"],
        ["nippon-26a-3p","Your Shadow","26A-3P","#D1C6BF","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",58,"Trang 3"],
        ["nippon-39a-2p","Winter Sky","39A-2P","#F5EACC","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",83,"Trang 3"],
        ["nippon-nippon-cv-08","Nippon CV-08","Nippon CV-08","#F4E6D2","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",80,"Trang 3"],
        ["nippon-nippon-cv-06","Nippon CV-06","Nippon CV-06","#F7EACF","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",83,"Trang 3"],
        ["nippon-nippon-gr-11","Nippon GR-11","Nippon GR-11","#DCDACE","gr","Dải GR","Nippon GR","pastel","Tông phấn & dịu nhẹ","premium",70,"Trang 3"],
        ["nippon-nippon-cv-01","Nippon CV-01","Nippon CV-01","#EAEAE0","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",82,"Trang 3"],
        ["nippon-nippon-cv-09","Nippon CV-09","Nippon CV-09","#EEE0C9","cv","Dải CV","Nippon CV","clear-bright","Tươi sáng & nổi bật","premium",76,"Trang 3"],
        ["nippon-30a-3p","Bianca","30A-3P","#F7E6B8","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",80,"Trang 3"],
        ["nippon-13a-3p","Alabaster","13A-3P","#D4D1C9","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",64,"Trang 3"],
        ["nippon-77a-2p","Contralto","77A-2P","#E0E1DC","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",75,"Trang 3"],
        ["nippon-29a-2p","Amber White","29A-2P","#F5EACC","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",83,"Trang 3"],
        ["nippon-33a-3p","Yellow Quartz","33A-3P","#F1E1BC","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",76,"Trang 3"],
        ["nippon-nippon-gr-16","Nippon GR-16","Nippon GR-16","#D1CFCA","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",62,"Trang 3"],
        ["nippon-49a-2p","Worn White","49A-2P","#ECE3D1","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",77,"Trang 3"],
        ["nippon-37a-3p","Provincial Tan","37A-3P","#F2DCBC","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",74,"Trang 3"],
        ["nippon-27a-3p","Golden Blond","27A-3P","#FBD9AA","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",73,"Trang 3"],
        ["nippon-nippon-gr-02","Nippon GR-02","Nippon GR-02","#D0CBC3","gr","Dải GR","Nippon GR","pastel","Tông phấn & dịu nhẹ","premium",60,"Trang 3"],
        ["nippon-38a-3p","Bone","38A-3P","#E5D8C4","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",70,"Trang 3"],
        ["nippon-37c-1p","Old Parchment","37C-1P","#EBD4AD","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",68,"Trang 3"],
        ["nippon-28b-1p","Gladsome","28B-1P","#FDDCA4","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",75,"Trang 3"],
        ["nippon-nippon-gr-06","Nippon GR-06","Nippon GR-06","#CDCAC1","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",59,"Trang 3"],
        ["nippon-39a-3p","Igloo","39A-3P","#D8D1C6","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",64,"Trang 3"],
        ["nippon-48b-2t","Japan Tan","48B-2T","#D6BE97","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",53,"Trang 3"],
        ["nippon-27b-1p","Yellow Buff","27B-1P","#FFD196","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",69,"Trang 3"],
        ["nippon-nippon-gr-05","Nippon GR-05","Nippon GR-05","#CEC7B9","gr","Dải GR","Nippon GR","pastel","Tông phấn & dịu nhẹ","premium",57,"Trang 3"],
        ["nippon-39b-1p","Sand Drift","39B-1P","#D6CFBE","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",63,"Trang 3"],
        ["nippon-39b-2t","Glacier Gray","39B-2T","#BEB4A0","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",46,"Trang 3"],
        ["nippon-29c-3t","Yellow Begonia","29C-3T","#FECA6D","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",64,"Trang 3"],
        ["nippon-13b-1p","Mortar Gray","13B-1P","#C9C5BF","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",56,"Trang 3"],
        ["nippon-39c-2t","Worn Path","39C-2T","#AFA99D","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",40,"Trang 3"],
        ["nippon-47c-2t","Riviera Sand","47C-2T","#C6B296","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",46,"Trang 3"],
        ["nippon-27c-1t","Abigail","27C-1T","#F9C48A","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",61,"Trang 3"],
        ["nippon-35a-3p","Bleached Sand","35A-3P","#EAD7C3","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",70,"Trang 4"],
        ["nippon-34a-2p","Dutch Cream","34A-2P","#EADCCB","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",73,"Trang 4"],
        ["nippon-24a-2p","Belleek","24A-2P","#EFDECC","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",75,"Trang 4"],
        ["nippon-nippon-cv-07","Nippon CV-07","Nippon CV-07","#ECE6DF","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",80,"Trang 4"],
        ["nippon-71a-2p","Lilac Swish","71A-2P","#DEDFDE","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",74,"Trang 4"],
        ["nippon-nippon-cv-17","Nippon CV-17","Nippon CV-17","#DFE1E3","cv","Dải CV","Nippon CV","neutral","Trung tính & hài hòa","premium",75,"Trang 4"],
        ["nippon-24a-3p","Flax","24A-3P","#E5CEB9","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",64,"Trang 4"],
        ["nippon-19a-2p","Orange Scent","19A-2P","#F3E2CB","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",78,"Trang 4"],
        ["nippon-12a-2p","Smoke Stain Rose","12A-2P","#E8D9CD","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",71,"Trang 4"],
        ["nippon-nippon-cv-10","Nippon CV-10","Nippon CV-10","#EDE3DF","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",78,"Trang 4"],
        ["nippon-nippon-cv-13","Nippon CV-13","Nippon CV-13","#E6E6E7","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",79,"Trang 4"],
        ["nippon-nippon-cv-16","Nippon CV-16","Nippon CV-16","#DDE1E3","cv","Dải CV","Nippon CV","neutral","Trung tính & hài hòa","premium",75,"Trang 4"],
        ["nippon-25a-3p","Antique Ivory","25A-3P","#E2D2C1","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",66,"Trang 4"],
        ["nippon-18a-3p","Abbeystone","18A-3P","#F6D5B8","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",71,"Trang 4"],
        ["nippon-25a-2p","Divinity","25A-2P","#EDE0D2","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",76,"Trang 4"],
        ["nippon-nippon-cv-11","Nippon CV-11","Nippon CV-11","#F1E4DE","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",79,"Trang 4"],
        ["nippon-72a-2p","Bouquet Orchid","72A-2P","#E2DEDD","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",74,"Trang 4"],
        ["nippon-nippon-gr-58","Nippon GR-58","Nippon GR-58","#D6DBDC","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",70,"Trang 4"],
        ["nippon-34a-3p","Manhatten Beige","34A-3P","#DDCCB8","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",62,"Trang 4"],
        ["nippon-19b-1p","Candleglow","19B-1P","#F8CDA4","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",66,"Trang 4"],
        ["nippon-23a-2p","Apricot Fluff","23A-2P","#F1DFCD","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",76,"Trang 4"],
        ["nippon-15a-2p","Peach Frosting","15A-2P","#F3E0D7","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",77,"Trang 4"],
        ["nippon-26a-2p","White Shadow","26A-2P","#E5DBD2","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",72,"Trang 4"],
        ["nippon-nippon-gr-52","Nippon GR-52","Nippon GR-52","#DAD9DA","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",70,"Trang 4"],
        ["nippon-25c-1p","Cocoa Parfait","25C-1P","#D9CABB","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",61,"Trang 4"],
        ["nippon-20a-3p","Powder Puff","20A-3P","#EACAB5","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",63,"Trang 4"],
        ["nippon-23a-3p","Toasted Macaroon","23A-3P","#F0D1BA","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",68,"Trang 4"],
        ["nippon-16a-2p","Ivanhoe Ivory","16A-2P","#F2DBCD","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",74,"Trang 4"],
        ["nippon-nippon-cv-14","Nippon CV-14","Nippon CV-14","#E0DEE3","cv","Dải CV","Nippon CV","neutral","Trung tính & hài hòa","premium",74,"Trang 4"],
        ["nippon-nippon-gr-54","Nippon GR-54","Nippon GR-54","#CACDD4","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",61,"Trang 4"],
        ["nippon-12c-1p","Mineral Mauve","12C-1P","#CCB7AC","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",50,"Trang 4"],
        ["nippon-17b-1p","Sweet Jewel","17B-1P","#F7C6B0","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",63,"Trang 4"],
        ["nippon-11a-3p","Bitsey Beige","11A-3P","#E4C5B9","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",60,"Trang 4"],
        ["nippon-nippon-cv-12","Nippon CV-12","Nippon CV-12","#F4DED4","cv","Dải CV","Nippon CV","clear-bright","Tươi sáng & nổi bật","premium",76,"Trang 4"],
        ["nippon-nippon-cv-15","Nippon CV-15","Nippon CV-15","#D7D5E1","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",67,"Trang 4"],
        ["nippon-nippon-gr-56","Nippon GR-56","Nippon GR-56","#C7CCD2","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",60,"Trang 4"],
        ["nippon-34c-1p","Tea N Cream","34C-1P","#D3BCA7","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",53,"Trang 4"],
        ["nippon-17c-1p","Angel Peach","17C-1P","#F7C7AD","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",64,"Trang 4"],
        ["nippon-22c-1p","Petal Peach","22C-1P","#EBBAA2","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",55,"Trang 4"],
        ["nippon-7a-2p","Pink Frost","7A-2P","#F0D5CF","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",71,"Trang 4"],
        ["nippon-72a-3p","Winsome Lilac","72A-3P","#D1CDDB","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",62,"Trang 4"],
        ["nippon-77b-1p","Snow Violets","77B-1P","#BAC5D5","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",55,"Trang 4"],
        ["nippon-36c-1t","Carlsbad Canyon","36C-1T","#D9B795","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",51,"Trang 4"],
        ["nippon-17c-2t","Tangy Glo","17C-2T","#F1AD8E","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",51,"Trang 4"],
        ["nippon-11b-1p","Country Way","11B-1P","#D3A799","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",44,"Trang 4"],
        ["nippon-2a-3p","Parasol Pink","2A-3P","#E7CFD5","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",66,"Trang 4"],
        ["nippon-77a-3p","Lavender and Lace","77A-3P","#CCCCD2","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",61,"Trang 4"],
        ["nippon-75b-1p","Blue Harmony","75B-1P","#B1CAD6","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",56,"Trang 4"],
        ["nippon-37c-2t","Kitty Hawk","37C-2T","#DFBE8F","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",54,"Trang 4"],
        ["nippon-20c-1p","Vicuna","20C-1P","#E0B89E","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",53,"Trang 4"],
        ["nippon-8c-1p","Coral Tan","8C-1P","#D0B3AE","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",49,"Trang 4"],
        ["nippon-6a-3p","Demure Pink","6A-3P","#F2C8C9","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",64,"Trang 4"],
        ["nippon-1a-3p","Lilac Mauve","1A-3P","#DFC9D0","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",62,"Trang 4"],
        ["nippon-68b-1p","Norwegian Blue","68B-1P","#A6C9DC","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",55,"Trang 4"],
        ["nippon-36c-3d","Cassel Brown","36C-3D","#B98B63","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",30,"Trang 4"],
        ["nippon-25c-3d","Tarragon","25C-3D","#AF9180","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",31,"Trang 4"],
        ["nippon-9c-2t","Cornico Beige","9C-2T","#BA968F","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",34,"Trang 4"],
        ["nippon-7a-3p","Peach Bloom","7A-3P","#EDBFBD","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",59,"Trang 4"],
        ["nippon-3a-3p","Pink Tiara","3A-3P","#EECED6","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",67,"Trang 4"],
        ["nippon-76c-2t","French Blue","76C-2T","#9BB0C5","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",42,"Trang 4"],
        ["nippon-68a-2p","Chimes","68A-2P","#D3DEDD","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",71,"Trang 5"],
        ["nippon-nippon-gr-59","Nippon GR-59","Nippon GR-59","#D2D9D9","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",68,"Trang 5"],
        ["nippon-nippon-cv-22","Nippon CV-22","Nippon CV-22","#E0E5E1","cv","Dải CV","Nippon CV","neutral","Trung tính & hài hòa","premium",77,"Trang 5"],
        ["nippon-nippon-cv-25","Nippon CV-25","Nippon CV-25","#E3E8E2","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",80,"Trang 5"],
        ["nippon-nippon-gr-07","Nippon GR-07","Nippon GR-07","#E4E4DE","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",77,"Trang 5"],
        ["nippon-nippon-cv-03","Nippon CV-03","Nippon CV-03","#E6E4D5","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",77,"Trang 5"],
        ["nippon-nippon-cv-18","Nippon CV-18","Nippon CV-18","#D0DCDD","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",70,"Trang 5"],
        ["nippon-nippon-gr-43","Nippon GR-43","Nippon GR-43","#D1D6D1","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",66,"Trang 5"],
        ["nippon-nippon-gr-40","Nippon GR-40","Nippon GR-40","#D8DCD9","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",71,"Trang 5"],
        ["nippon-nippon-cv-23","Nippon CV-23","Nippon CV-23","#DDE8DB","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",78,"Trang 5"],
        ["nippon-50a-2p","Eva","50A-2P","#EDE9D7","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",81,"Trang 5"],
        ["nippon-nippon-cv-28","Nippon CV-28","Nippon CV-28","#E4EBDF","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",81,"Trang 5"],
        ["nippon-nippon-cv-19","Nippon CV-19","Nippon CV-19","#D5DFE0","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",72,"Trang 5"],
        ["nippon-69a-2p","Air Blue","69A-2P","#D4DEDD","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",71,"Trang 5"],
        ["nippon-67a-2p","Airy","67A-2P","#DBE7E3","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",78,"Trang 5"],
        ["nippon-56a-2p","Sea Sprite","56A-2P","#DEECDF","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",81,"Trang 5"],
        ["nippon-43a-2p","Green Hint","43A-2P","#E7E9D2","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",80,"Trang 5"],
        ["nippon-58a-2p","Icy Haze","58A-2P","#D2E3DB","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",74,"Trang 5"],
        ["nippon-nippon-cv-20","Nippon CV-20","Nippon CV-20","#CADEE0","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",70,"Trang 5"],
        ["nippon-73a-3p","Blue Glow","73A-3P","#C0CCCF","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",59,"Trang 5"],
        ["nippon-73a-2p","Smoke Ring","73A-2P","#DBE2DC","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",75,"Trang 5"],
        ["nippon-nippon-cv-27","Nippon CV-27","Nippon CV-27","#D9EAD6","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",78,"Trang 5"],
        ["nippon-nippon-cv-26","Nippon CV-26","Nippon CV-26","#E2E8D3","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",79,"Trang 5"],
        ["nippon-63a-2p","Streamline","63A-2P","#D2E1DA","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",73,"Trang 5"],
        ["nippon-67a-3p","Blue Chiffon","67A-3P","#B4D8E2","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",64,"Trang 5"],
        ["nippon-74a-3p","Echo","74A-3P","#C0D4D8","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",63,"Trang 5"],
        ["nippon-75a-2p","Nordic Ice","75A-2P","#D8E0DC","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",73,"Trang 5"],
        ["nippon-nippon-cv-29","Nippon CV-29","Nippon CV-29","#D6E4D4","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",75,"Trang 5"],
        ["nippon-42a-3p","Touch-0-Lime","42A-3P","#DFE2C6","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",74,"Trang 5"],
        ["nippon-nippon-cv-21","Nippon CV-21","Nippon CV-21","#D9E8E0","cv","Dải CV","Nippon CV","white","Trắng & siêu nhạt","premium",78,"Trang 5"],
        ["nippon-66a-3p","Bunting Blue","66A-3P","#B5D5D9","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",62,"Trang 5"],
        ["nippon-73b-1p","Prelude","73B-1P","#AFC5CB","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",53,"Trang 5"],
        ["nippon-61a-2p","Winter Whisper","61A-2P","#E0E4D9","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",76,"Trang 5"],
        ["nippon-54a-2p","Jamacian Mist","54A-2P","#D7E7D7","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",77,"Trang 5"],
        ["nippon-44a-3p","Almost Aqua","44A-3P","#D8E3C7","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",74,"Trang 5"],
        ["nippon-55a-2p","Foam Frost","55A-2P","#D8EBDB","premium","Premium","Premium Named","white","Trắng & siêu nhạt","premium",79,"Trang 5"],
        ["nippon-66c-1p","Polar Morn","66C-1P","#A4CAD4","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",55,"Trang 5"],
        ["nippon-nippon-gr-41","Nippon GR-41","Nippon GR-41","#C0CDC9","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",59,"Trang 5"],
        ["nippon-65a-2p","Far Horizon","65A-2P","#DBDED3","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",72,"Trang 5"],
        ["nippon-nippon-cv-24","Nippon CV-24","Nippon CV-24","#D1E0CC","cv","Dải CV","Nippon CV","pastel","Tông phấn & dịu nhẹ","premium",71,"Trang 5"],
        ["nippon-41b-1t","Spring Burst","41B-1T","#E2E19E","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",72,"Trang 5"],
        ["nippon-51a-3p","Aspenwood","51A-3P","#D6DCC3","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",69,"Trang 5"],
        ["nippon-63b-1p","Tyrol Blue","63B-1P","#A3C8CB","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",53,"Trang 5"],
        ["nippon-65b-1p","Dixieland","65B-1P","#B5BCBB","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",49,"Trang 5"],
        ["nippon-52a-3p","Cloudy Day","52A-3P","#D1D6CB","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",66,"Trang 5"],
        ["nippon-nippon-cv-30","Nippon CV-30","Nippon CV-30","#C2E1C2","cv","Dải CV","Nippon CV","clear-bright","Tươi sáng & nổi bật","premium",69,"Trang 5"],
        ["nippon-41c-2t","Lime Tart","41C-2T","#C7D385","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",60,"Trang 5"],
        ["nippon-51b-1p","Honeydew","51B-1P","#D1D5B1","premium","Premium","Premium Named","pastel","Tông phấn & dịu nhẹ","premium",64,"Trang 5"],
        ["nippon-67b-1p","Lovebird Blue","67B-1P","#9CCDDE","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",56,"Trang 5"],
        ["nippon-nippon-gr-57","Nippon GR-57","Nippon GR-57","#889BA4","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",31,"Trang 5"],
        ["nippon-65a-3p","Mirage Lake","65A-3P","#C5CCCA","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",59,"Trang 5"],
        ["nippon-58b-1p","Tame Blue","58B-1P","#A0D8D4","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",61,"Trang 5"],
        ["nippon-60b-2t","Green Pearl","60B-2T","#A8BFAB","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",49,"Trang 5"],
        ["nippon-49c-2t","Khaki","49C-2T","#BDAE92","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",43,"Trang 5"],
        ["nippon-67c-2t","Mainline Blue","67C-2T","#72B0C9","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",39,"Trang 5"],
        ["nippon-nippon-gr-60","Nippon GR-60","Nippon GR-60","#61838D","gr","Dải GR","Nippon GR","deep","Tông đậm & nổi bật","premium",21,"Trang 5"],
        ["nippon-60b-3d","Green Drift","60B-3D","#8DA58C","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",34,"Trang 5"],
        ["nippon-54c-1p","Misty Jade","54C-1P","#A9D7C2","premium","Premium","Premium Named","clear-bright","Tươi sáng & nổi bật","premium",61,"Trang 5"],
        ["nippon-51c-3d","Lunar Green","51C-3D","#9FAB83","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",38,"Trang 5"],
        ["nippon-48c-3d","Pepper Tree","48C-3D","#B69E74","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",36,"Trang 5"],
        ["nippon-nippon-gr-49","Nippon GR-49","Nippon GR-49","#D9DDDE","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",72,"Trang 6"],
        ["nippon-nippon-gr-13","Nippon GR-13","Nippon GR-13","#D7D7D5","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",68,"Trang 6"],
        ["nippon-nippon-gr-22","Nippon GR-22","Nippon GR-22","#DADAD7","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",70,"Trang 6"],
        ["nippon-nippon-gr-55","Nippon GR-55","Nippon GR-55","#DAD9D3","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",69,"Trang 6"],
        ["nippon-nippon-gr-34","Nippon GR-34","Nippon GR-34","#CACCCA","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",60,"Trang 6"],
        ["nippon-nippon-gr-19","Nippon GR-19","Nippon GR-19","#CFCDCC","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",61,"Trang 6"],
        ["nippon-nippon-gr-37","Nippon GR-37","Nippon GR-37","#CFD3D3","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",65,"Trang 6"],
        ["nippon-nippon-gr-31","Nippon GR-31","Nippon GR-31","#CBCCCB","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",60,"Trang 6"],
        ["nippon-nippon-gr-29","Nippon GR-29","Nippon GR-29","#BFBCB5","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",50,"Trang 6"],
        ["nippon-nippon-gr-08","Nippon GR-08","Nippon GR-08","#C7C5BD","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",56,"Trang 6"],
        ["nippon-nippon-gr-32","Nippon GR-32","Nippon GR-32","#BBBDBB","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",51,"Trang 6"],
        ["nippon-nippon-gr-26","Nippon GR-26","Nippon GR-26","#BCBFC0","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",52,"Trang 6"],
        ["nippon-nippon-gr-50","Nippon GR-50","Nippon GR-50","#CBCFCF","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",62,"Trang 6"],
        ["nippon-nippon-gr-25","Nippon GR-25","Nippon GR-25","#CBCCCA","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",60,"Trang 6"],
        ["nippon-nippon-gr-09","Nippon GR-09","Nippon GR-09","#B3B0AA","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",44,"Trang 6"],
        ["nippon-nippon-gr-28","Nippon GR-28","Nippon GR-28","#C2C3BE","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",54,"Trang 6"],
        ["nippon-13c-2t","Pewter Cup","13C-2T","#A8A9A7","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",39,"Trang 6"],
        ["nippon-nippon-gr-17","Nippon GR-17","Nippon GR-17","#BABAB9","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",49,"Trang 6"],
        ["nippon-nippon-gr-46","Nippon GR-46","Nippon GR-46","#C7CFCF","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",61,"Trang 6"],
        ["nippon-nippon-gr-53","Nippon GR-53","Nippon GR-53","#C8CBC9","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",59,"Trang 6"],
        ["nippon-nippon-gr-03","Nippon GR-03","Nippon GR-03","#ACABA7","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",41,"Trang 6"],
        ["nippon-nippon-gr-33","Nippon GR-33","Nippon GR-33","#A8A9A5","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",39,"Trang 6"],
        ["nippon-nippon-gr-36","Nippon GR-36","Nippon GR-36","#ADB3B2","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",44,"Trang 6"],
        ["nippon-nippon-gr-27","Nippon GR-27","Nippon GR-27","#AEB2B5","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",44,"Trang 6"],
        ["nippon-13c-1p","Gray Button","13C-1P","#C4C3BF","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",55,"Trang 6"],
        ["nippon-nippon-gr-39","Nippon GR-39","Nippon GR-39","#C3C4C2","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",55,"Trang 6"],
        ["nippon-nippon-gr-18","Nippon GR-18","Nippon GR-18","#A0A1A1","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",36,"Trang 6"],
        ["nippon-nippon-gr-24","Nippon GR-24","Nippon GR-24","#929699","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",30,"Trang 6"],
        ["nippon-nippon-gr-48","Nippon GR-48","Nippon GR-48","#929496","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",29,"Trang 6"],
        ["nippon-nippon-gr-38","Nippon GR-38","Nippon GR-38","#C1C4C1","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",55,"Trang 6"],
        ["nippon-nippon-gr-23","Nippon GR-23","Nippon GR-23","#A2A6A5","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",38,"Trang 6"],
        ["nippon-nippon-gr-20","Nippon GR-20","Nippon GR-20","#BFBCBB","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",51,"Trang 6"],
        ["nippon-nippon-gr-21","Nippon GR-21","Nippon GR-21","#B4B0AF","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",44,"Trang 6"],
        ["nippon-nippon-gr-35","Nippon GR-35","Nippon GR-35","#C0C2BF","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",54,"Trang 6"],
        ["nippon-nippon-gr-47","Nippon GR-47","Nippon GR-47","#ADB2B4","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",44,"Trang 6"],
        ["nippon-nippon-gr-14","Nippon GR-14","Nippon GR-14","#B4B3B0","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",45,"Trang 6"],
        ["nippon-nippon-gr-15","Nippon GR-15","Nippon GR-15","#A7A5A4","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",38,"Trang 6"],
        ["nippon-nippon-gr-44","Nippon GR-44","Nippon GR-44","#B1B9B7","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",47,"Trang 6"],
        ["nippon-nippon-gr-51","Nippon GR-51","Nippon GR-51","#A4AEB2","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",41,"Trang 6"],
        ["nippon-nippon-gr-30","Nippon GR-30","Nippon GR-30","#96938D","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",29,"Trang 6"],
        ["nippon-nippon-gr-12","Nippon GR-12","Nippon GR-12","#929393","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",29,"Trang 6"],
        ["nippon-nippon-gr-45","Nippon GR-45","Nippon GR-45","#979F9D","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",34,"Trang 6"],
        ["nippon-65b-2t","Penguin","65B-2T","#95A0A1","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",34,"Trang 6"],
        ["nippon-nippon-gr-42","Nippon GR-42","Nippon GR-42","#A2A89D","gr","Dải GR","Nippon GR","neutral","Trung tính & hài hòa","premium",38,"Trang 6"],
        ["nippon-78c-2t","Silver Spur","78C-2T","#95A0A7","premium","Premium","Premium Named","neutral","Trung tính & hài hòa","premium",34,"Trang 6"],
        ["nippon-ow001","Breeze Mist","OW001","#E6E4E4","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 7"],
        ["nippon-ow005","Sonnie Glow","OW005","#EDE8E6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 7"],
        ["nippon-ow008","Lovey Jade","OW008","#F1E5E0","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow002","Smoke Purple","OW002","#E5E3E6","offwhite","Off-White","Off-White","neutral","Trung tính & hài hòa","offwhite",77,"Trang 7"],
        ["nippon-ow009","Rainy Cheer","OW009","#EDE6E5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow011","Whitney White","OW011","#EFE5DE","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow003","Wisp Chrysan","OW003","#ECE5E5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow006","Spring Wholesome","OW006","#EEE5E1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow074","Elegant Sunlight","OW074","#EDE8E1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 7"],
        ["nippon-ow004","Heartening","OW004","#EAE2E3","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",77,"Trang 7"],
        ["nippon-ow010","Pink Aloft","OW010","#EDE5E1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",79,"Trang 7"],
        ["nippon-ow075","Simple Silence","OW075","#EEEAE7","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 7"],
        ["nippon-ow073","Shy Violet","OW073","#E4DBDA","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",72,"Trang 7"],
        ["nippon-ow007","Misty Breeze","OW007","#F1E7E2","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 7"],
        ["nippon-ow012","Light Approach","OW012","#F3EBE3","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",84,"Trang 7"],
        ["nippon-ow076","Soft Pink","OW076","#EEE0D4","offwhite","Off-White","Off-White","clear-bright","Tươi sáng & nổi bật","offwhite",76,"Trang 7"],
        ["nippon-ow077","Elegant Pink","OW077","#E9E0D8","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",76,"Trang 7"],
        ["nippon-ow080","Ivory White","OW080","#F4E9DC","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 7"],
        ["nippon-ow084","Vitality","OW084","#EBE4D6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 7"],
        ["nippon-ow017","Clear Sky","OW017","#F3EFE7","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",87,"Trang 7"],
        ["nippon-ow034","Sky Shell","OW034","#EDE7DD","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow015","Crysta Delight","OW015","#F4E8DE","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 7"],
        ["nippon-ow022","Dreamy","OW022","#F4ECE5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 7"],
        ["nippon-ow081","Delicate Fragrance","OW081","#F0E7D9","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 7"],
        ["nippon-ow019","Moon White","OW019","#F0E7D9","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 7"],
        ["nippon-ow031","Melodious","OW031","#F1EDE4","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 7"],
        ["nippon-ow023","Sparyel","OW023","#F2ECE0","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",84,"Trang 7"],
        ["nippon-ow014","Bright Spot","OW014","#EFE5DD","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow021","Pearl Shell","OW021","#F2ECE5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 7"],
        ["nippon-ow018","Dew Pearl","OW018","#EFE6DA","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow085","Original Flavor Yogurt","OW085","#F3E9D7","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 7"],
        ["nippon-ow025","Lilac White","OW025","#F1EEE6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",86,"Trang 7"],
        ["nippon-ow027","Silver Cross","OW027","#EFEDE5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 7"],
        ["nippon-ow016","Bright Spark","OW016","#F0E6DB","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow078","Soft Pearl Luster","OW078","#F0E6DB","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow082","Walking In The Air","OW082","#ECE6DC","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 7"],
        ["nippon-ow020","Yellow Glint","OW020","#ECE1D2","offwhite","Off-White","Off-White","clear-bright","Tươi sáng & nổi bật","offwhite",76,"Trang 7"],
        ["nippon-ow033","Pearl White","OW033","#F0EEE5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 7"],
        ["nippon-ow030","Gleam","OW030","#F2F0E6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",87,"Trang 7"],
        ["nippon-ow013","Cherie","OW013","#F0E9E0","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 7"],
        ["nippon-ow079","Smooth Floating Plume","OW079","#F3EBE1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",84,"Trang 7"],
        ["nippon-ow083","Pigeon","OW083","#EBE4DA","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 7"],
        ["nippon-ow064","Veronica","OW064","#E7DCCB","offwhite","Off-White","Off-White","clear-bright","Tươi sáng & nổi bật","offwhite",72,"Trang 7"],
        ["nippon-ow086","Blizzard","OW086","#EFEBE1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 7"],
        ["nippon-ow029","White Knight","OW029","#F0EDE2","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 7"],
        ["nippon-ow087","Malt Yellow","OW087","#F4EADB","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 8"],
        ["nippon-ow032","Chromatic","OW032","#EFE8D4","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 8"],
        ["nippon-ow038","Tusky White","OW038","#F0EFE5","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",86,"Trang 8"],
        ["nippon-ow071","Light Yellow Green","OW071","#E8E6D8","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",79,"Trang 8"],
        ["nippon-ow052","Cane Embrace","OW052","#E5EBE2","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 8"],
        ["nippon-ow044","Jadite Charm","OW044","#EFF0E9","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",87,"Trang 8"],
        ["nippon-ow024","Christie Yellow","OW024","#F4EAD8","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 8"],
        ["nippon-ow028","Lime Carnation","OW028","#F0EADA","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 8"],
        ["nippon-ow037","Flawless Swan","OW037","#EFEFE4","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",86,"Trang 8"],
        ["nippon-ow089","Moon Joins Water","OW089","#EDEDDF","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",84,"Trang 8"],
        ["nippon-ow090","Snow Elves","OW090","#EAEDE1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 8"],
        ["nippon-ow041","Frost White","OW041","#EFF0EA","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",87,"Trang 8"],
        ["nippon-ow088","Purely Crystal","OW088","#F0EEE1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 8"],
        ["nippon-ow070","Tenderness","OW070","#EDE8D9","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",81,"Trang 8"],
        ["nippon-ow036","Diamond","OW036","#EDECE2","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 8"],
        ["nippon-ow047","Verdure","OW047","#EBEEE1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",84,"Trang 8"],
        ["nippon-ow048","Summer Green","OW048","#ECEFE6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 8"],
        ["nippon-ow043","Applish","OW043","#EFF0E9","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",87,"Trang 8"],
        ["nippon-ow026","Moonlit","OW026","#F1EEE2","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",85,"Trang 8"],
        ["nippon-ow035","Jasmine","OW035","#EBE7DA","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 8"],
        ["nippon-ow065","Mazie White","OW065","#E9E8DF","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 8"],
        ["nippon-ow046","Splashing","OW046","#EDF0E6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",86,"Trang 8"],
        ["nippon-ow091","Wakeup In Spring","OW091","#EAEDE1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",83,"Trang 8"],
        ["nippon-ow050","Silkie Green","OW050","#E3E8E2","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 8"],
        ["nippon-ow039","Sugar White","OW039","#F2F0E4","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",87,"Trang 8"],
        ["nippon-ow040","Sunbleached","OW040","#F1EFDE","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",86,"Trang 8"],
        ["nippon-ow072","Empress","OW072","#E7E3D5","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",77,"Trang 8"],
        ["nippon-ow042","Aquapeak","OW042","#EFF0E8","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",86,"Trang 8"],
        ["nippon-ow092","Mint Seeds","OW092","#E2E7DF","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",79,"Trang 8"],
        ["nippon-ow051","Snowbank","OW051","#E5E8E1","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 8"],
        ["nippon-ow053","Icy Blue","OW053","#E6EBE7","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 8"],
        ["nippon-ow049","Sparkling Dew","OW049","#E3E7E6","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",79,"Trang 8"],
        ["nippon-ow093","Embellished Jade","OW093","#E9EAE3","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",82,"Trang 8"],
        ["nippon-ow061","Ming Grey","OW061","#E8E4DF","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 8"],
        ["nippon-ow055","Inspiring Green","OW055","#E0E4DF","offwhite","Off-White","Off-White","neutral","Trung tính & hài hòa","offwhite",77,"Trang 8"],
        ["nippon-ow054","Spring Shoot","OW054","#E2E6E3","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 8"],
        ["nippon-ow094","Sweet Bean Milk","OW094","#E7E5DB","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 8"],
        ["nippon-ow069","Leafie White","OW069","#E9E7E0","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 8"],
        ["nippon-ow058","Shell Field","OW058","#DFE9E8","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",80,"Trang 8"],
        ["nippon-ow045","Snowscape","OW045","#EBEDE9","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",84,"Trang 8"],
        ["nippon-ow066","Sea Foam","OW066","#E7E5DC","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 8"],
        ["nippon-ow062","Beanie Sand","OW062","#E6DFD6","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",74,"Trang 8"],
        ["nippon-ow057","Summer Blue","OW057","#DFE7E8","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",79,"Trang 8"],
        ["nippon-ow056","Purist Grey","OW056","#E3E4E2","offwhite","Off-White","Off-White","neutral","Trung tính & hài hòa","offwhite",77,"Trang 8"],
        ["nippon-ow067","Pharma Grey","OW067","#E6E0D3","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",75,"Trang 8"],
        ["nippon-ow095","Silver Birch","OW095","#E1DCD6","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",72,"Trang 8"],
        ["nippon-ow060","Blue Snow","OW060","#D2D9DC","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",68,"Trang 8"],
        ["nippon-ow059","Gray Prince","OW059","#E5E5E4","offwhite","Off-White","Off-White","white","Trắng & siêu nhạt","offwhite",78,"Trang 8"],
        ["nippon-ow068","Athen White","OW068","#E0DBCF","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",71,"Trang 8"],
        ["nippon-ow063","Sahara Mist","OW063","#E4DFD8","offwhite","Off-White","Off-White","pastel","Tông phấn & dịu nhẹ","offwhite",74,"Trang 8"],
        ["nippon-11r-1r","Sea Alga","11R-1R","#6D6D62","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",15,"Trang 9"],
        ["nippon-12r-2r","Orange Berry","12R-2R","#B07058","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",22,"Trang 9"],
        ["nippon-13r-3r","Red Highland","13R-3R","#904D45","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",12,"Trang 9"],
        ["nippon-15r-5r","Moss Rock","15R-5R","#3E5151","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",8,"Trang 9"],
        ["nippon-16r-6r","Retro Stave","16R-6R","#665E5C","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",12,"Trang 9"],
        ["nippon-18r-8r","Rustic Brown","18R-8R","#675151","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",9,"Trang 9"],
        ["nippon-14r-4r","Night Sea","14R-4R","#495663","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",9,"Trang 9"],
        ["nippon-17r-7r","Ancient Violet","17R-7R","#5C565C","roof","Màu ngói","Roof Colors","deep","Tông đậm & nổi bật","roof",10,"Trang 9"],
    ];

    function toOklabVec(r8, g8, b8) {
        if (App.ColorMath && App.ColorMath.srgbToOklch) {
            const ok = App.ColorMath.srgbToOklch(r8 / 255, g8 / 255, b8 / 255);
            const rad = (ok.H * Math.PI) / 180;
            return { L: ok.L, a: ok.C * Math.cos(rad), b: ok.C * Math.sin(rad) };
        }
        return { L: 0, a: 0, b: 0 };
    }

    const NIPPON_PAINTS = RAW_NIPPON_ROWS.map((r) => {
        const [id, name, code, hex, family, familyVi, familyEn, toneKey, tone, colGroup, lrv, pageLbl] = r;
        const rgb = hexToRgb8(hex) || { r: 128, g: 128, b: 128 };
        const lab = srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const oklab = toOklabVec(rgb.r, rgb.g, rgb.b);
        const searchKey = normalizeText(`${name} ${code} ${hex} ${familyVi} ${familyEn} ${tone} ${colGroup} ${pageLbl} nippon`);
        return {
            id,
            name,
            code,
            hex,
            brand: 'Nippon',
            family,
            familyVi,
            familyEn,
            toneKey,
            tone,
            colGroup,
            lrv,
            pageLbl,
            ccc: '',
            url: 'https://www.nipponpaint.com.vn/vi/mau-sac',
            r8: rgb.r,
            g8: rgb.g,
            b8: rgb.b,
            lab,
            oklab,
            searchKey
        };
    });

    function findNearestNippon(r8, g8, b8, limit) {
        const targetOk = toOklabVec(r8, g8, b8);
        const targetLab = srgbToLab(r8 / 255, g8 / 255, b8 / 255);
        const scored = NIPPON_PAINTS.map((item) => {
            const okDist = Math.hypot(
                targetOk.L - item.oklab.L,
                targetOk.a - item.oklab.a,
                targetOk.b - item.oklab.b
            );
            const deltaE = Math.hypot(
                targetLab.L - item.lab.L,
                targetLab.a - item.lab.a,
                targetLab.b - item.lab.b
            );
            const matchPct = Math.max(0, Math.min(100, 100 - okDist * 200));
            return { item, okDist, deltaE, matchPct };
        });
        scored.sort((a, b) => a.okDist - b.okDist);
        return limit ? scored.slice(0, limit) : scored[0];
    }

    function findNipponById(id) {
        return NIPPON_PAINTS.find((p) => p.id === id) || null;
    }

    App.NipponData = {
        NIPPON_FAMILIES,
        NIPPON_TONES,
        NIPPON_COLLECTIONS,
        NIPPON_PAINTS,
        findNearestNippon,
        findNipponById
    };
})(window);
