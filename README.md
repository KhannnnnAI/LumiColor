<div align="center">
  <a href="index.html">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/lumi-logo-horizontal.svg">
      <source media="(prefers-color-scheme: light)" srcset="assets/lumi-logo-horizontal-dark.svg">
      <img alt="LUMI COLORS" src="assets/lumi-logo-horizontal.svg" width="420">
    </picture>
  </a>

  <p><strong>Illuminate your palette.</strong></p>
  <p>
    Studio màu sắc đa trang dành cho <b>Đồ họa</b>, <b>UI/UX</b> &amp; <b>Nội thất</b> — tra cứu PT, RAL Classic, Tailwind CSS,<br>
    <b>5.888 mã màu sơn</b> từ 6 hãng phổ biến tại Việt Nam, cùng bộ công cụ chuyển đổi &amp; mô phỏng RGB vs CMYK chạy hoàn toàn trên trình duyệt.
  </p>

  <p>
    <img alt="HTML5" src="https://img.shields.io/badge/HTML5-47_pages-E34F26?style=flat-square&logo=html5&logoColor=white">
    <img alt="CSS3" src="https://img.shields.io/badge/CSS3-8_modules-1572B6?style=flat-square&logo=css3&logoColor=white">
    <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-Vanilla_24_modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black">
    <img alt="Zero Build" src="https://img.shields.io/badge/Build-Zero_Dependency-2ea44f?style=flat-square">
    <img alt="Paint Colors" src="https://img.shields.io/badge/M%C3%A3_m%C3%A0u_s%C6%A1n-5.888-6B28F0?style=flat-square">
    <img alt="GitHub Pages Ready" src="https://img.shields.io/badge/Deploy-GitHub_Pages-222222?style=flat-square&logo=github">
  </p>

  <p>
    <a href="#-tính-năng-nổi-bật">Tính năng</a> ·
    <a href="#-dữ-liệu-màu-sắc">Dữ liệu màu</a> ·
    <a href="#-bộ-công-cụ--trang-chuyên-biệt">Công cụ</a> ·
    <a href="#-kiến-trúc-dự-án">Kiến trúc</a> ·
    <a href="#-chạy-local">Chạy local</a> ·
    <a href="#-triển-khai-github-pages">Triển khai</a>
  </p>
</div>

---

## ✨ Tính năng nổi bật

- **Thuần HTML / CSS / Vanilla JS:** Không cần Node.js, bundler hay framework. Mở trực tiếp bằng trình duyệt hoặc deploy thẳng lên GitHub Pages.
- **Không gian màu đa độ sâu (`6 / 8 / 10 / 12-bit`):** Hỗ trợ BigInt cho dải màu 12-bit (`4096³ = 68.719.476.736` sắc độ), chuyển đổi chính xác giữa `HEX`, `RGB`, `HSL`, `HSV`, `OKLCH`, `Lab` và `CMYK`.
- **So sánh màn hình RGB vs bản in CMYK:** Tính toán trạng thái gamut in và cảnh báo lệch màu ngay trong trình duyệt (`js/color-math.js`).
- **Tìm màu gần nhất theo cảm nhận thị giác:** Đối chiếu mã màu theo khoảng cách màu `OKLab` / `CIE Lab` sang hệ **RAL Classic**, **Tailwind CSS**, **PT** và **6 hãng sơn**.
- **Xem trước phòng sơn trực quan:** Tách lớp ánh sáng/nắng (`paint-hero`, `paint-living`, `paint-bedroom`) để thử màu tường theo ngữ cảnh thực tế, kèm link tải tài liệu `.docx` của từng hãng.
- **Ghim màu & Xuất Swatch đa định dạng:** Ghim tối đa **12 màu** vào khay dùng chung (lưu qua `localStorage`), hỗ trợ **sáng/tối (Light/Dark theme)** và xuất file **`.json`**, **`.csv`**, **`.css`**, **`.ase`** (Adobe Swatch Exchange).
- **Tìm kiếm & lọc tiếng Việt:** Hỗ trợ chuẩn hóa không dấu, tra cứu theo mã màu, tên màu hoặc từ khóa họ màu tiếng Việt.

---

## 🎨 Dữ liệu màu sắc

### Hệ màu chuẩn & bộ sưu tập

| Hệ màu / Dữ liệu | Quy mô | Trang truy cập | Nguồn dữ liệu |
| --- | --- | --- | --- |
| **Đồ họa PT** | Catalog in ấn / đồ họa | `do-hoa-pt.html`, `pt-color.html` | `js/graphic-palette.js` |
| **Nội thất PT** | Catalog nội thất / kiến trúc | `noi-that-pt.html`, `pt-color.html` | `js/standard-palette.js` |
| **RAL Classic** | **216** mã màu chuẩn | `ral.html`, `ral-color.html` | `js/ral-tailwind-data.js` |
| **Tailwind CSS** | **22** họ × **11** sắc độ (`50`–`950` = **242** màu) | `tailwind.html`, `tailwind-color.html` | `js/ral-tailwind-data.js` |
| **Bộ sưu tập phối màu** | **8** danh mục, **23** bộ sưu tập, **12** editorial (**200** mảng màu) | `palettes.html` | `js/palettes-data.js` |
| **13 nhóm họ màu** | Blue, Cyan, Green, Magenta, Neutral, Orange, Pink, Purple, Red, Sky, Teal, Yellow, Yellowgreen | `nhom-mau.html`, `shades-of-*.html` | `js/constants.js`, `js/catalog-engine.js` |

### Bảng màu sơn (5.888 mã màu)

| Hãng sơn | Số mã màu | Phân nhóm chính | Dữ liệu JS | Tài liệu tải về |
| --- | ---: | --- | --- | --- |
| **KOVA** | `2.416` | 10 tông màu, 9 bộ sưu tập, 4 nền sơn `S/T/D/A` | `js/kova-data.js` | `assets/paint/Dulux/Tong_Hop_Bang_Mau_KOVA.docx` |
| **MyKolor** | `1.379` | 1.090 cổ điển + 289 UV Protect | `js/mykolor-data.js` | `assets/paint/Dulux/Tong_Hop_Bang_Mau_MyKolor.docx` |
| **JYMEC** | `1.232` | 11 nhóm quạt màu | `js/jymec-data.js` | `assets/paint/Dulux/Tong_Hop_Bang_Mau_JYMEC.docx` |
| **Dulux** | `384` | 8 họ màu × 48 sắc màu | `js/dulux-data.js` | `assets/paint/Dulux/Tong_hop_bang_mau_Dulux_Viet_Nam.docx` |
| **Nippon** | `308` | 205 Premium + 95 Off-White + 8 Màu ngói | `js/nippon-data.js` | `assets/paint/Dulux/Tong_Hop_Bang_Mau_Nippon.docx` |
| **Expo** | `169` | 11 bảng màu (mã màu duy nhất) | `js/expo-data.js` | `assets/paint/Dulux/Tong_Hop_Bang_Mau_Expo.docx` |

---

## 🛠 Bộ công cụ & trang chuyên biệt

| Nhóm | Công cụ | Đường dẫn |
| --- | --- | --- |
| **Studio & Trung tâm** | Trang chủ Studio, Tất cả công cụ, Chi tiết màu | `index.html`, `all-tools.html`, `color.html` |
| **Khám phá & Phối màu** | Color Picker, Trích xuất màu từ ảnh, Pha màu / Bridge 12-bit, Color Mixer, Palette Generator, Gradient Studio | `color-picker.html`, `extractor.html`, `pha-mau.html`, `color-mixer.html`, `palette-gen.html`, `gradient.html` |
| **Kiểm tra & Giao diện** | Contrast Checker (tỷ lệ tương phản WCAG), UI Theme Preview | `contrast.html`, `ui-theme.html` |
| **Chuyển đổi hệ màu** | Hub chuyển đổi & đối chiếu nhanh | `converter.html` |
| ↳ **HEX ↔ không gian màu** | RGB, HSL, OKLCH, CMYK (hai chiều) | `hex-to-rgb.html`, `rgb-to-hex.html`, `hex-to-hsl.html`, `hsl-to-hex.html`, `hex-to-oklch.html`, `oklch-to-hex.html`, `hex-to-cmyk.html`, `cmyk-to-hex.html` |
| ↳ **HEX → hệ màu chuẩn** | Pantone/PT, RAL Classic, Tailwind CSS, Mã màu sơn | `hex-to-pantone.html`, `hex-to-ral.html`, `hex-to-tailwind.html`, `hex-to-paint.html` |

### Định dạng xuất màu (`js/exporter.js`)

| Định dạng | Phần mở rộng | Ứng dụng |
| --- | :---: | --- |
| JSON | `.json` | Lưu trữ, tích hợp API / ứng dụng |
| CSV | `.csv` | Mở bằng Excel, Google Sheets |
| CSS Variables | `.css` | Dùng trực tiếp trong dự án web |
| Adobe Swatch Exchange | `.ase` | Nhập vào Photoshop, Illustrator, InDesign |

---

## 🏗 Kiến trúc dự án

Ứng dụng sử dụng kiến trúc **multi-page tĩnh** với shell dùng chung (`js/page-shell.js` nạp Header, Mega-menu, Modal, khay Ghim màu và Toast đồng nhất trên mọi trang) và chia sẻ namespace toàn cục `window.BridgeApp`.

```mermaid
flowchart LR
    HTML["47 trang HTML tĩnh"] --> Shell["js/page-shell.js + js/routes.js"]
    Shell --> State["js/state.js (localStorage)"]
    Shell --> Math["js/color-math.js + js/constants.js"]
    Shell --> Data["Dữ liệu màu (PT, RAL, Tailwind, 6 hãng sơn, Palettes)"]
    Shell --> Tools["js/tools-suite.js + js/paint-page.js + js/catalog-engine.js"]
    Tools --> Export["js/exporter.js (.json / .csv / .css / .ase)"]
```

### Cấu trúc thư mục

```text
LumiColor/
├── index.html                  # Trang chủ LUMI COLORS Studio
├── *.html                      # 46 trang công cụ, bảng màu, converter & nhóm màu
├── css/                        # 8 stylesheet theo vai trò
│   ├── tokens.css              # Design tokens (Light / Dark mode)
│   ├── components.css          # Nút bấm, badge, thẻ màu, control
│   ├── layout.css              # Bố cục header, mega-menu, lưới responsive
│   ├── modals.css              # Hộp thoại chi tiết, xuất màu, khay ghim
│   ├── home.css                # Giao diện trang chủ studio
│   ├── paint.css               # Xem trước phòng sơn & card bảng màu sơn
│   ├── tools.css               # Giao diện bộ công cụ & converter
│   └── motion.css              # Hiệu ứng chuyển động
├── js/                         # 24 module JavaScript thuần
│   ├── constants.js            # Hằng số 12-bit, 13 họ màu, tên màu tiếng Việt
│   ├── color-math.js           # Chuyển đổi RGB/HSL/HSV/OKLCH/Lab/CMYK & WCAG
│   ├── state.js                # Quản lý trạng thái & lưu localStorage
│   ├── routes.js               # Điều hướng URL & query params giữa các trang
│   ├── page-shell.js           # Header, mega-menu, modal & toast dùng chung
│   ├── catalog-engine.js       # Tìm kiếm, lọc & sắp xếp catalog
│   ├── ui-render.js            # Render swatch, lưới & bảng màu
│   ├── color-detail.js         # Trang chi tiết màu & hòa sắc
│   ├── exporter.js             # Copy clipboard & xuất .json/.csv/.css/.ase
│   ├── tools-suite.js          # Picker, Extractor, Mixer, Gradient, Contrast, Theme
│   ├── paint-page.js           # Giao diện tra cứu & thử màu sơn 6 hãng
│   ├── home-studio.js          # Render trang chủ studio
│   ├── motion.js               # Điều phối animation
│   ├── app.js                  # Khởi tạo & liên kết sự kiện toàn cục
│   ├── graphic-palette.js      # Dữ liệu Đồ họa PT
│   ├── standard-palette.js     # Dữ liệu Nội thất PT
│   ├── ral-tailwind-data.js    # 216 màu RAL Classic & 22 họ Tailwind CSS
│   ├── palettes-data.js        # Bộ sưu tập bảng màu phối sẵn
│   └── *-data.js               # Dulux, KOVA, MyKolor, JYMEC, Nippon, Expo
└── assets/                     # 32 tài nguyên tĩnh
    ├── lumi-logo-*.svg         # Logo ngang (sáng/tối) & logo mark
    ├── word-logo.svg           # Wordmark
    ├── paint-dabs-*.png        # Texture vệt sơn minh họa
    ├── img/                    # Ảnh phòng sơn phân lớp & ảnh mẫu
    └── paint/Dulux/*.docx      # 6 tài liệu tổng hợp bảng màu cho nút tải về
```

---

## 💻 Chạy local

Không cần cài đặt thư viện hay chạy lệnh build. Chọn một trong các cách sau:

### Cách 1: Python HTTP server (Khuyên dùng)

```powershell
git clone https://github.com/KhannnnnAI/LumiColor.git
cd LumiColor
python -m http.server 5500
```

Mở trình duyệt tại `http://localhost:5500`.

### Cách 2: VS Code Live Server

Mở thư mục `LumiColor` trong VS Code → cài extension **Live Server** → nhấn chuột phải vào `index.html` → **Open with Live Server**.

### Cách 3: Mở trực tiếp

Mở thẳng file `index.html` bằng trình duyệt (một số tính năng đọc pixel ảnh bằng Canvas như trích xuất màu sẽ hoạt động ổn định nhất qua HTTP server local thay vì `file://`).

---

## 🚀 Triển khai GitHub Pages

1. Truy cập **Settings → Pages** trên repository GitHub.
2. Tại mục **Build and deployment**, chọn **Source: Deploy from a branch**.
3. Chọn nhánh **`main`** và thư mục **`/ (root)`**, sau đó nhấn **Save**.
4. Chờ vài phút, trang sẽ hoạt động tại: `https://khannnnnai.github.io/LumiColor/`.

---

## 📌 Lưu ý dữ liệu & bản quyền

- Các mã màu màn hình (`HEX` / `RGB` / `CMYK`) dùng cho mục đích **tham khảo thiết kế**. Màu sơn/in thực tế có thể chênh lệch tùy màn hình, độ bóng sơn, nền vật liệu và điều kiện ánh sáng — nên đối chiếu bảng màu vật lý trước khi thi công hoặc in ấn hàng loạt.
- Tên thương hiệu và bảng màu (Dulux, KOVA, MyKolor, JYMEC, Nippon, Expo, RAL Classic, Tailwind CSS) thuộc quyền sở hữu của các đơn vị tương ứng.
- Repository hiện chưa đính kèm file `LICENSE`. Vui lòng liên hệ tác giả trước khi tái phân phối hoặc sử dụng cho mục đích thương mại.

---

<div align="center">
  <img src="assets/lumi-logo-mark.svg" alt="LUMI COLORS Mark" width="36"><br>
  <sub>Phát triển bởi <a href="https://github.com/KhannnnnAI">KhannnnnAI</a></sub>
</div>
