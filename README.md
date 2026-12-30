# LUMI COLORS

Studio màu sắc web tĩnh dành cho Đồ họa & Nội thất — không cần build step, mở trực tiếp bằng trình duyệt hoặc máy chủ tĩnh (Live Server, GitHub Pages).

## Tính năng chính

- **Bảng màu & tra cứu:**
  - Màu Đồ họa PT (`do-hoa-pt.html`), Màu Nội thất PT (`noi-that-pt.html`), chi tiết mã màu (`pt-color.html`, `color.html`)
  - RAL Classic (`ral.html`, `ral-color.html`) và Tailwind CSS (`tailwind.html`, `tailwind-color.html`)
  - Tra cứu & xem trước bảng màu sơn (`paint.html`): Dulux, KOVA, MyKolor, JYMEC, Nippon, Expo (kèm liên kết tải tài liệu tổng hợp `.docx`)
  - Bộ sưu tập bảng màu (`palettes.html`) và các trang nhóm màu (`nhom-mau.html`, `shades-of-*.html`)
- **Công cụ màu sắc (`all-tools.html`):**
  - Color Picker (`color-picker.html`), trích xuất màu từ ảnh (`extractor.html`), pha màu (`pha-mau.html`, `color-mixer.html`)
  - Gradient Studio (`gradient.html`), kiểm tra độ tương phản (`contrast.html`), tạo bảng màu (`palette-gen.html`), UI Theme (`ui-theme.html`)
  - Bộ chuyển đổi hệ màu (`converter.html`, `hex-to-rgb.html`, `rgb-to-hex.html`, `hex-to-hsl.html`, `hsl-to-hex.html`, `hex-to-oklch.html`, `oklch-to-hex.html`, `hex-to-cmyk.html`, `cmyk-to-hex.html`, `hex-to-ral.html`, `hex-to-pantone.html`, `hex-to-tailwind.html`, `hex-to-paint.html`)

## Cấu trúc thư mục

```text
LumiColor/
├── index.html          # Trang chủ LUMI COLORS Studio
├── *.html              # Các trang công cụ, bảng màu và chi tiết màu
├── css/                # Tokens, layout, components, modals, tools, paint, motion
├── js/                 # Logic chuyển đổi màu, dữ liệu bảng màu, routing & UI
└── assets/             # Logo SVG, ảnh minh họa, ảnh phòng sơn & catalog .docx
```

## Chạy local

- Mở trực tiếp `index.html` trên trình duyệt, hoặc dùng extension **Live Server** trong VS Code.
- Hoặc chạy server tĩnh bằng Python:

```powershell
python -m http.server 5500
```

Sau đó truy cập `http://localhost:5500`.

## Triển khai GitHub Pages

Vào **Settings → Pages** của repository, chọn **Deploy from a branch** → nhánh `main`, thư mục `/ (root)` và lưu lại.
