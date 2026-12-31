(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const { hexToRgb8, srgbToLab, normalizeText } = App.ColorMath;

    // Dữ liệu 169 mã màu Expo duy nhất trích xuất từ Tong_Hop_Bang_Mau_Expo.docx (11 bảng màu, 404 lượt màu)
    const EXPO_FAMILIES = [
    {
        "id": "all",
        "label": "Tất cả họ màu",
        "en": "All families"
    },
    {
        "id": "white",
        "label": "Trắng & Kem",
        "en": "White & Cream"
    },
    {
        "id": "grey",
        "label": "Xám & Đen",
        "en": "Grey & Black"
    },
    {
        "id": "brown",
        "label": "Nâu & Be",
        "en": "Brown & Beige"
    },
    {
        "id": "yellow",
        "label": "Vàng",
        "en": "Yellow"
    },
    {
        "id": "orange",
        "label": "Cam & Đào",
        "en": "Orange & Peach"
    },
    {
        "id": "red",
        "label": "Đỏ & Hồng",
        "en": "Red & Pink"
    },
    {
        "id": "green",
        "label": "Xanh lá",
        "en": "Green"
    },
    {
        "id": "blue",
        "label": "Xanh dương",
        "en": "Blue"
    },
    {
        "id": "violet",
        "label": "Tím",
        "en": "Violet"
    }
];

    const EXPO_TONES = [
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

    const EXPO_COLLECTIONS = [
    {
        "year": "05",
        "tag": "Nội thất",
        "title": "Sơn nước nội thất",
        "subtitle": "Easy · Interior · Poly · Softy · Satin 6+1",
        "desc": "5 bảng màu sơn nước nội thất Expo với sắc thái dịu mắt, dễ phối cho phòng khách và phòng ngủ.",
        "url": "https://sieuthison.vn/bang-mau-son-expo/",
        "accent": "#C8E5F3"
    },
    {
        "year": "03",
        "tag": "Ngoại thất",
        "title": "Sơn nước ngoại thất",
        "subtitle": "Easy · Rainkote · Satin 6+1",
        "desc": "3 dòng sơn ngoại thất Expo chống thấm, bền màu trước thời tiết nhiệt đới.",
        "url": "https://sieuthison.vn/bang-mau-son-expo/",
        "accent": "#6186BA"
    },
    {
        "year": "44",
        "tag": "Sơn dầu",
        "title": "Expo Poly (Alkyd)",
        "subtitle": "Gỗ & Kim loại",
        "desc": "44 sắc màu sơn dầu bóng Alkyd chuyên dụng bảo vệ và trang trí bề mặt gỗ, sắt thép.",
        "url": "https://sieuthison.vn/bang-mau-son-expo/",
        "accent": "#AF4D30"
    },
    {
        "year": "02",
        "tag": "Sơn kẽm",
        "title": "Sơn kẽm 2in1 & 2TP",
        "subtitle": "Gồm bản mờ ký hiệu F",
        "desc": "2 dòng sơn kẽm bám dính cao (Expo 2in1 & Siêu Cứng 2 thành phần), gồm cả hệ mờ ký hiệu F.",
        "url": "https://sieuthison.vn/bang-mau-son-expo/",
        "accent": "#587998"
    }
];

    // [id, name, code, hex, family, familyVi, familyEn, toneKey, tone, groups, lineNames, lrv]
    const RAW_EXPO_ROWS = [
        ["expo-000","Silver","000","#DBDAE6","blue","Xanh dương","Blue","pastel","Tông phấn & dịu nhẹ",["metal"],["Sơn kẽm 2 thành phần"],71],
        ["expo-31a","Emerald Garden","31A","#039177","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],22],
        ["expo-104","Honey Cream","104","#FFF2C8","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],89],
        ["expo-106","Lemon Ice","106","#FAF9DD","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],93],
        ["expo-108","Cream","108","#FCECB9","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],84],
        ["expo-111","Trắng (White)","111","#FFFFFF","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["metal"],["Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],100],
        ["expo-130","Winter Whute","130","#FBF6D9","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],91],
        ["expo-131a","Glouchester Brown","131A","#534441","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],6],
        ["expo-132","Pimpom","132","#FEF7E5","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Softy"],93],
        ["expo-154a","Bordeau Brown","154A","#533340","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],5],
        ["expo-201","Dawn","201","#FFFAE7","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],95],
        ["expo-203","Orose","203","#FFECCB","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],86],
        ["expo-204","Jumping Bean","204","#FEE4BF","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],80],
        ["expo-210","Mandarin Red","210","#C30E17","red","Đỏ & Hồng","Red & Pink","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],12],
        ["expo-212","Petite Peach","212","#FFEEE4","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],88],
        ["expo-216","Milky Tea","216","#FEFAEE","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],96],
        ["expo-220","Signal Red","220","#911924","red","Đỏ & Hồng","Red & Pink","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],7],
        ["expo-221","Cinquasia","221","#42181A","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm 2 thành phần"],2],
        ["expo-224","Pumpkin","224","#A57352","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm Expo 2in1"],21],
        ["expo-225","Burnt Brown","225","#9E4B2D","red","Đỏ & Hồng","Red & Pink","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],12],
        ["expo-227","Yellow Earth","227","#89441A","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],10],
        ["expo-233","Orangena","233","#F52F14","red","Đỏ & Hồng","Red & Pink","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],21],
        ["expo-235","Ruby Pink","235","#F8E9E2","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Interior"],84],
        ["expo-236","Pastel Pink","236","#EFD9CC","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],72],
        ["expo-240","Kapi","240","#AA7065","red","Đỏ & Hồng","Red & Pink","deep","Tông đậm & nổi bật",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],21],
        ["expo-246m","Lion's Den","246M","#F6DA6D","yellow","Vàng","Yellow","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Easy"],71],
        ["expo-282","Peach","282","#FEDBBF","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],75],
        ["expo-290","Lyon","290","#EE8D62","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],38],
        ["expo-300","White Ice","300","#D8FAEC","green","Xanh lá","Green","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy","Nội thất Expo Poly","Nội thất Expo Softy"],89],
        ["expo-303","Flesh","303","#C8CABD","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["metal"],["Sơn kẽm Expo 2in1"],58],
        ["expo-304","Cold Cream","304","#A39089","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["metal"],["Sơn kẽm 2 thành phần"],30],
        ["expo-305","Water Lily","305","#E5F2E0","green","Xanh lá","Green","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],86],
        ["expo-307","White Swan","307","#F3DDB6","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior","oil"],["Sơn dầu Expo Poly","Ngoại thất Expo Easy","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],74],
        ["expo-308","Juree","308","#E2F6F7","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Satin 6+1","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],89],
        ["expo-312","Jintana","312","#B4F3E8","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],80],
        ["expo-315","Sunrise","315","#E4D4A1","yellow","Vàng","Yellow","clear-bright","Tươi sáng & nổi bật",["oil"],["Sơn dầu Expo Poly"],66],
        ["expo-322","Jin Jin","322","#A4D3B3","green","Xanh lá","Green","pastel","Tông phấn & dịu nhẹ",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Nội thất Expo Interior"],58],
        ["expo-330","Jurai","330","#A2B8AB","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["exterior","interior"],["Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],45],
        ["expo-333","Ivory","333","#DBC69B","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["oil"],["Sơn dầu Expo Poly"],58],
        ["expo-343","Crazy Horse","343","#20969A","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote"],24],
        ["expo-352","Sheep Skin","352","#D6A374","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["oil"],["Sơn dầu Expo Poly"],42],
        ["expo-355","Coffee Crunch","355","#AD8B68","brown","Nâu & Be","Brown & Beige","neutral","Trung tính & hài hòa",["oil"],["Sơn dầu Expo Poly"],28],
        ["expo-380","Butter Scotch","380","#794D32","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],10],
        ["expo-392","Sponge Green","392","#1A1818","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],1],
        ["expo-402","Porrin","402","#EDFDFD","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],95],
        ["expo-403","Ski Blue","403","#DEF7FB","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],89],
        ["expo-410","Chuchat","410","#F4FCFF","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["exterior","interior","metal"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1","Sơn kẽm 2 thành phần"],96],
        ["expo-412","Pacific Blue","412","#D8DFF2","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],74],
        ["expo-420","Bkue Horizon","420","#7184BC","blue","Xanh dương","Blue","neutral","Trung tính & hài hòa",["exterior"],["Ngoại thất Expo Easy"],24],
        ["expo-444","Reddish Yellow","444","#FED604","yellow","Vàng","Yellow","clear-bright","Tươi sáng & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],69],
        ["expo-458","Duangta","458","#90A1D5","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],36],
        ["expo-464","Vasin","464","#6091D4","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],27],
        ["expo-515","Jaran","515","#756C41","yellow","Vàng","Yellow","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],15],
        ["expo-522","Jenny","522","#9ACEAA","green","Xanh lá","Green","neutral","Trung tính & hài hòa",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],54],
        ["expo-528","Bahamas Green","528","#39492E","green","Xanh lá","Green","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],6],
        ["expo-529","Jarut","529","#697D4A","green","Xanh lá","Green","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],18],
        ["expo-535","Green Leaves","535","#1C4B42","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],6],
        ["expo-539","Jira","539","#605C43","yellow","Vàng","Yellow","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],11],
        ["expo-555","Lawn Green","555","#0C3D2A","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm 2 thành phần"],4],
        ["expo-573","Green Door","573","#5C4728","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],7],
        ["expo-574","Green Wave","574","#035B5F","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],8],
        ["expo-575","Dark Fern","575","#1E3030","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],3],
        ["expo-580","Miami","580","#48AFB4","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],35],
        ["expo-583","Jade","583","#29C0AF","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],41],
        ["expo-601","Sugar Cane","601","#E5D4C0","orange","Cam & Đào","Orange & Peach","pastel","Tông phấn & dịu nhẹ",["exterior"],["Ngoại thất Expo Rainkote"],68],
        ["expo-606","Morning Egg","606","#FDF8E2","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],94],
        ["expo-609","Sheraton","609","#FCE9BF","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],83],
        ["expo-610","Vapour Blue","610","#9FAEA9","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],41],
        ["expo-612","Sweet Corn","612","#F8DD96","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],74],
        ["expo-616","Cuba Sugar","616","#ECD1A6","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],66],
        ["expo-630","Sky Blue","630","#3A6889","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],13],
        ["expo-635","Africa Mango","635","#FEBB75","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],58],
        ["expo-640","My Blue","640","#258DD6","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],24],
        ["expo-650","Fine Blue","650","#14659C","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],12],
        ["expo-652m","Pewter Light","652M","#E8EBF2","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["exterior"],["Ngoại thất Expo Easy"],83],
        ["expo-660","Marine Blue","660","#033568","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],4],
        ["expo-666","Metalic Gold","666","#AE753E","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],22],
        ["expo-678","Blue","678","#0A0917","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],0],
        ["expo-680","River Blue","680","#0C3088","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],4],
        ["expo-681","American Blue","681","#090A28","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],0],
        ["expo-687","Dynasty","687","#14162D","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],1],
        ["expo-702","Rose Shadow","702","#FEF1E9","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],90],
        ["expo-703","Blossom","703","#FFEDE1","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Rainkote","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],87],
        ["expo-710","Pacific Blue","710","#C2E1D1","green","Xanh lá","Green","pastel","Tông phấn & dịu nhẹ",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],70],
        ["expo-735","Thanee","735","#F5D2BE","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Poly","Nội thất Expo Satin 6+1"],69],
        ["expo-740","Periwinkle","740","#5576B9","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],18],
        ["expo-742","Asoke","742","#EDC8B8","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],63],
        ["expo-766","Somsri","766","#7E74BD","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],21],
        ["expo-777","Brown Sugar","777","#BA6C46","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],22],
        ["expo-804","Bridard","804","#F7F9F6","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["exterior"],["Ngoại thất Expo Satin 6+1"],94],
        ["expo-831","Lake in House","831","#EFFDE4","green","Xanh lá","Green","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy"],94],
        ["expo-832","Cleopatrata","832","#F1F8F1","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior"],92],
        ["expo-833","Lilac Songs","833","#FDF9F8","red","Đỏ & Hồng","Red & Pink","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy"],95],
        ["expo-835","Grape Cake","835","#FEFEF6","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],99],
        ["expo-836","Uniform","836","#EDEBEC","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],83],
        ["expo-837","Seal Greys","837","#FFFDEE","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Interior"],98],
        ["expo-838","Linens","838","#F3F4F8","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Interior","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],91],
        ["expo-840","Brodard","840","#FDFDFB","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Interior","Nội thất Expo Satin 6+1"],98],
        ["expo-841","Polo Shirt","841","#E5F3F4","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],87],
        ["expo-910","Light Gray","910","#9EA5AF","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],37],
        ["expo-915","Tata","915","#F3ECF4","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],86],
        ["expo-925","Apasra","925","#DCD7F5","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Satin 6+1","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],70],
        ["expo-930","Pornthip","930","#E5E8F9","blue","Xanh dương","Blue","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy"],81],
        ["expo-934","Light Grey","934","#DEE2E5","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],76],
        ["expo-935","Ashy","935","#A9B0BA","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["exterior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote"],43],
        ["expo-940","Banff Blue","940","#6F6F7B","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],16],
        ["expo-964","Helen","964","#D9D5F0","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],69],
        ["expo-999","Đen (Black)","999","#141414","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm Expo 2in1","Sơn kẽm 2 thành phần"],1],
        ["expo-1101","Jasmine Scent","1101","#DCF6DD","green","Xanh lá","Green","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Satin 6+1","Nội thất Expo Interior","Nội thất Expo Satin 6+1"],86],
        ["expo-1141","Spring Splash","1141","#69D0CD","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior"],53],
        ["expo-1181","Blue Puff","1181","#B2DCEC","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],67],
        ["expo-1191","Winsome Blue","1191","#BCE0F6","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Interior"],71],
        ["expo-1538","Green Papaya","1538","#9DAE8A","green","Xanh lá","Green","neutral","Trung tính & hài hòa",["exterior"],["Ngoại thất Expo Rainkote"],39],
        ["expo-1546","Swinging Palms","1546","#D0D9BA","green","Xanh lá","Green","pastel","Tông phấn & dịu nhẹ",["exterior"],["Ngoại thất Expo Rainkote"],67],
        ["expo-1758","Tinkerbell","1758","#55ADD5","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],37],
        ["expo-1842","Blue Cottage","1842","#D5DEE3","blue","Xanh dương","Blue","pastel","Tông phấn & dịu nhẹ",["exterior"],["Ngoại thất Expo Rainkote"],72],
        ["expo-1859","Regal Regatta","1859","#6186BA","blue","Xanh dương","Blue","deep","Tông đậm & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],23],
        ["expo-2033","Little Angle","2033","#FAF5D7","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Interior"],91],
        ["expo-2072","Transition Green","2072","#E4EDCE","green","Xanh lá","Green","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy"],82],
        ["expo-2203","Heaven's Gate","2203","#C8E5F3","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],75],
        ["expo-2242","Miner Gray","2242","#919AAB","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["oil"],["Sơn dầu Expo Poly"],32],
        ["expo-2243","Stone Fence","2243","#606579","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],13],
        ["expo-3032","Bleached Wool","3032","#B7B15D","yellow","Vàng","Yellow","neutral","Trung tính & hài hòa",["interior"],["Nội thất Expo Poly"],42],
        ["expo-3033","Golden Sage","3033","#B9B47C","yellow","Vàng","Yellow","neutral","Trung tính & hài hòa",["exterior"],["Ngoại thất Expo Easy"],44],
        ["expo-3052","Dried Palm","3052","#D3DD98","yellow","Vàng","Yellow","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy"],68],
        ["expo-3071","Clover Tip","3071","#C9E6A3","green","Xanh lá","Green","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy"],72],
        ["expo-3072","Grazing Field","3072","#CAD99E","green","Xanh lá","Green","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy"],65],
        ["expo-3094","Lily Stem","3094","#82D386","green","Xanh lá","Green","clear-bright","Tươi sáng & nổi bật",["oil"],["Sơn dầu Expo Poly"],53],
        ["expo-3102","Single Blade","3102","#3D9079","green","Xanh lá","Green","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm Expo 2in1"],22],
        ["expo-3112","Turf","3112","#6DB698","green","Xanh lá","Green","neutral","Trung tính & hài hòa",["oil"],["Sơn dầu Expo Poly"],39],
        ["expo-3113","Savin Hill","3113","#317659","green","Xanh lá","Green","deep","Tông đậm & nổi bật",["oil"],["Sơn dầu Expo Poly"],14],
        ["expo-3114","Cave Creek","3114","#A9CBB3","green","Xanh lá","Green","pastel","Tông phấn & dịu nhẹ",["exterior"],["Ngoại thất Expo Rainkote"],54],
        ["expo-3121","Pine Bud","3121","#DAEFE8","green","Xanh lá","Green","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],82],
        ["expo-3133","Trimmountain Green","3133","#6F9D92","green","Xanh lá","Green","neutral","Trung tính & hài hòa",["exterior"],["Ngoại thất Expo Rainkote"],30],
        ["expo-3135","Maine Gray","3135","#B1D1CC","blue","Xanh dương","Blue","pastel","Tông phấn & dịu nhẹ",["interior"],["Nội thất Expo Poly"],59],
        ["expo-4062","Brush Mark","4062","#E3C3AA","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],58],
        ["expo-4202","Braintree Road","4202","#827A85","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],20],
        ["expo-4241","Stiletto Gray","4241","#CACACC","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],59],
        ["expo-5023","Harvest Flame","5023","#B99E5B","brown","Nâu & Be","Brown & Beige","neutral","Trung tính & hài hòa",["oil"],["Sơn dầu Expo Poly"],36],
        ["expo-5034","Coachlight","5034","#E7C271","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["oil"],["Sơn dầu Expo Poly"],57],
        ["expo-6112","Pink Camellias","6112","#FBE1E2","red","Đỏ & Hồng","Red & Pink","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly"],80],
        ["expo-6152","Privacy Pink","6152","#FEDEE9","violet","Tím","Violet","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy","Nội thất Expo Satin 6+1"],79],
        ["expo-6181","Demure","6181","#E3E1F6","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy"],77],
        ["expo-6203","Blue Phlox","6203","#BFD9F0","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["metal","oil"],["Sơn dầu Expo Poly","Sơn kẽm Expo 2in1"],67],
        ["expo-7151","Pink Bells","7151","#E9C2D7","violet","Tím","Violet","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Rainkote"],61],
        ["expo-7194","Lady Di","7194","#A0ABD9","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["oil"],["Sơn dầu Expo Poly"],42],
        ["expo-7205","Cool Lilac","7205","#D1DCF0","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],71],
        ["expo-7225","Blue Aura","7225","#9EC8F8","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Easy","Nội thất Expo Interior","Nội thất Expo Poly","Nội thất Expo Softy"],55],
        ["expo-7235","Blue Lullaby","7235","#B5D6E9","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["interior"],["Nội thất Expo Poly","Nội thất Expo Softy"],64],
        ["expo-7245","Bluet","7245","#C9EAFD","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Rainkote","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],78],
        ["expo-9142","Evening Breeze","9142","#EBF5ED","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Softy"],89],
        ["expo-9191","Peaceful White","9191","#C3CED0","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["metal"],["Sơn kẽm Expo 2in1"],60],
        ["expo-f111","Trắng Mờ (Matte White)","F111","#F5F5F2","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["metal"],["Sơn kẽm Expo 2in1"],91],
        ["expo-f910","LIGHT GREY (Mờ)","F910","#8099B5","blue","Xanh dương","Blue","neutral","Trung tính & hài hòa",["metal"],["Sơn kẽm Expo 2in1"],31],
        ["expo-f999","Đen Mờ (Matte Black)","F999","#262626","grey","Xám & Đen","Grey & Black","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm Expo 2in1"],2],
        ["expo-f9191","PEACEFUL WHITE (Mờ)","F9191","#B2C4D2","blue","Xanh dương","Blue","pastel","Tông phấn & dịu nhẹ",["metal"],["Sơn kẽm Expo 2in1"],54],
        ["expo-m081","Happy Face","M081","#FCB94E","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],56],
        ["expo-m347","Confetti","M347","#FDBFCC","red","Đỏ & Hồng","Red & Pink","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Easy"],63],
        ["expo-m385","Starcrossed","M385","#E2D4F5","violet","Tím","Violet","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Easy"],70],
        ["expo-m408","Blue Opal","M408","#8AC0EE","blue","Xanh dương","Blue","clear-bright","Tươi sáng & nổi bật",["exterior"],["Ngoại thất Expo Easy"],49],
        ["expo-m516","Honey Joy","M516","#DFCA91","orange","Cam & Đào","Orange & Peach","clear-bright","Tươi sáng & nổi bật",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],60],
        ["expo-m576","Dreamy Mood","M576","#E8EBDA","white","Trắng & Kem","White & Cream","white","Trắng & siêu nhạt",["exterior","interior"],["Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],82],
        ["expo-m625","Rocky Walk","M625","#BAC1C9","grey","Xám & Đen","Grey & Black","neutral","Trung tính & hài hòa",["exterior","interior"],["Ngoại thất Expo Easy","Ngoại thất Expo Satin 6+1","Nội thất Expo Satin 6+1"],53],
        ["expo-s444","Shimmer Gold","S444","#A47946","brown","Nâu & Be","Brown & Beige","deep","Tông đậm & nổi bật",["metal"],["Sơn kẽm 2 thành phần"],22],
        ["expo-w12p","Cottonfield","W12P","#FBF4E2","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Softy"],91],
        ["expo-w22p","Little Maid","W22P","#FDF8E2","yellow","Vàng","Yellow","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Interior"],94],
        ["expo-w81p","Clover Petal","W81P","#E5F9D4","green","Xanh lá","Green","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Poly","Nội thất Expo Softy"],89],
        ["expo-w331","Bare Blush","W331","#FEF5E4","orange","Cam & Đào","Orange & Peach","white","Trắng & siêu nhạt",["interior"],["Nội thất Expo Poly"],92],
        ["expo-w422","Shy Sky","W422","#DEE7EE","blue","Xanh dương","Blue","pastel","Tông phấn & dịu nhẹ",["interior"],["Nội thất Expo Poly"],79],
    ];

    function toOklabVec(r8, g8, b8) {
        if (App.ColorMath && App.ColorMath.srgbToOklch) {
            const ok = App.ColorMath.srgbToOklch(r8 / 255, g8 / 255, b8 / 255);
            const rad = (ok.H * Math.PI) / 180;
            return { L: ok.L, a: ok.C * Math.cos(rad), b: ok.C * Math.sin(rad) };
        }
        return { L: 0, a: 0, b: 0 };
    }

    const EXPO_PAINTS = RAW_EXPO_ROWS.map((r) => {
        const [id, name, code, hex, family, familyVi, familyEn, toneKey, tone, groups, lineNames, lrv] = r;
        const rgb = hexToRgb8(hex) || { r: 128, g: 128, b: 128 };
        const lab = srgbToLab(rgb.r / 255, rgb.g / 255, rgb.b / 255);
        const oklab = toOklabVec(rgb.r, rgb.g, rgb.b);
        const grpTxt = groups.join(' ') + ' ' + lineNames.join(' ');
        const searchKey = normalizeText(`${name} ${code} ${hex} ${familyVi} ${familyEn} ${tone} ${grpTxt} expo`);
        return {
            id,
            name,
            code,
            hex,
            brand: 'Expo',
            family,
            familyVi,
            familyEn,
            toneKey,
            tone,
            groups,
            lineNames,
            lrv,
            ccc: '',
            url: 'https://sieuthison.vn/bang-mau-son-expo/',
            r8: rgb.r,
            g8: rgb.g,
            b8: rgb.b,
            lab,
            oklab,
            searchKey
        };
    });

    function findNearestExpo(r8, g8, b8, limit) {
        const targetOk = toOklabVec(r8, g8, b8);
        const targetLab = srgbToLab(r8 / 255, g8 / 255, b8 / 255);
        const scored = EXPO_PAINTS.map((item) => {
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

    function findExpoById(id) {
        return EXPO_PAINTS.find((p) => p.id === id) || null;
    }

    App.ExpoData = {
        EXPO_FAMILIES,
        EXPO_TONES,
        EXPO_COLLECTIONS,
        EXPO_PAINTS,
        findNearestExpo,
        findExpoById
    };
})(window);
