# Enable Current Official Logo for iOS Home Screen & PWA Icon System

Kế hoạch tối ưu và đồng bộ logo chính thức hiện tại của TutorFlow (`public/icon.svg`), khắc phục triệt để lỗi iOS Safari chỉ hiển thị chữ "T" mặc định trên màn hình chính iPhone bằng cách tạo bộ tệp PNG chuẩn nhị phân (180x180 cho Apple Touch Icon, 192x192, 512x512 cho PWA) mà không thay đổi bất kỳ chi tiết nhận diện thương hiệu nào.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Yêu cầu đã điều chỉnh theo phản hồi của bạn:**
> - **Giữ nguyên 100% Logo hiện tại**: Sử dụng chính xác mẫu thiết kế logo chính thức hiện thời (`public/icon.svg` với biểu tượng TutorFlow trên nền gradient xanh chàm đa tầng đặc trưng).
> - **Khắc phục triệt để lỗi hiển thị trên iOS**: Chuyển đổi vector gốc của logo hiện tại thành tệp ảnh PNG nhị phân thực tế chuẩn `180x180 px` dành riêng cho iOS (`apple-touch-icon.png`), loại bỏ hoàn toàn lỗi mã hóa nhị phân UTF-8 vốn là nguyên nhân khiến iOS Safari không đọc được và giáng cấp về chữ cái "T".
> - **Đồng bộ cả ứng dụng Giáo viên và Cổng Học Viên**: Áp dụng đồng bộ cho cả ứng dụng chính và Cổng Học Viên khi ghim ra màn hình chính.

- **Quyết định 1**: Giữ nguyên vẹn thiết kế logo gốc `public/icon.svg`.
- **Quyết định 2**: Dùng công cụ `sharp` để biên dịch trực tiếp từ `public/icon.svg` sang các tệp ảnh PNG đạt chuẩn byte nhị phân `\x89PNG`:
  - `public/apple-touch-icon.png` (180x180 px - chuẩn tuyệt đối cho iOS Retina / Super Retina trên mọi dòng iPhone).
  - `public/icon-192.png` (192x192 px - chuẩn Android / PWA).
  - `public/icon-512.png` (512x512 px - chuẩn màn hình độ phân giải cao).
  - `public/icon-maskable.png` (512x512 px - chuẩn thích ứng hình dạng Android).
  - `public/favicon-32x32.png` & `public/favicon.png` (32x32 px - tab trình duyệt).
- **Quyết định 3**: Cập nhật lại các thẻ `<link rel="apple-touch-icon">` trong `index.html` và dynamic manifest trong `src/main.tsx` để iOS nạp ngay icon mới.

---

## 1. Overview & Core Concept

- **Mục tiêu**: Người dùng khi nhấn "Thêm vào Màn hình chính" trên Safari iOS sẽ thấy ngay logo chính thức hiện tại của TutorFlow hiển thị sắc nét, chuyên nghiệp, không còn bị biến thành chữ "T".
- **Nguyên nhân kỹ thuật đã xác định**: iOS Safari không hỗ trợ định dạng `.svg` cho icon màn hình chính mà bắt buộc phải có tệp `.png` thông qua thẻ `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`. Tệp PNG trước đây bị lỗi mã hóa UTF-8 dẫn đến hỏng header PNG, khiến iOS không đọc được và tự động hiển thị chữ cái đầu "T".
- **Giải pháp**: Tạo lại file PNG nhị phân hợp lệ từ chính `public/icon.svg` hiện thời.

---

## 2. User Experience & Visual Design

- **Giao diện Icon trên iPhone**:
  - Logo TutorFlow hiện tại (sóng Flow màu xanh Cyan/Sky phát quang kết hợp điểm nhấn vàng gold trên nền chàm hoàng gia `#0f172a` -> `#1e1b4b` -> `#0284c7`).
  - Khi ghim ra màn hình chính iOS, hệ thống sẽ tự động áp dụng hiệu ứng bo góc squircle chuẩn mực của iOS, tạo cảm giác hoàn thiện như ứng dụng tải từ App Store.
- **Tính đồng nhất**:
  - Cả ứng dụng Giáo viên (TutorFlow) và Cổng thông tin Học viên (Cổng Học Viên) đều dùng cùng một chuẩn icon chính thức này.

---

## 3. Key Product Decisions & Trade-Offs

- **Giữ nguyên Logo gốc hiện tại**: Không làm thay đổi thói quen thị giác và nhận diện thương hiệu của giáo viên và học viên.
- **Tạo tệp PNG nhị phân thực qua thư viện `sharp`**: Đảm bảo tệp PNG có header nhị phân chuẩn `0x89 0x50 0x4E 0x47`, kiểm tra tính toàn vẹn trước khi đóng gói.
- **Không can thiệp vào logic nghiệp vụ**: Chỉ xử lý tầng tài nguyên asset biểu tượng tĩnh và thẻ meta khai báo, hoàn toàn an toàn và không ảnh hưởng đến dữ liệu hay hiệu năng web app.

---

## 4. Technical Architecture & Data Strategy

### Sơ đồ quy trình tạo và nạp Icon

```
┌────────────────────────────────────────────────────────┐
│             LOGO HIỆN TẠI (public/icon.svg)            │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼ (Biên dịch qua sharp)
         ┌──────────────────┴──────────────────┐
         ▼                                     ▼
┌─────────────────────────────┐       ┌─────────────────────────────┐
│  apple-touch-icon.png       │       │  PWA & Favicon PNGs         │
│  (180x180 binary PNG)       │       │  192x192, 512x512, 32x32    │
└──────────────┬──────────────┘       └──────────────┬──────────────┘
               │                                     │
               ▼                                     ▼
┌───────────────────────────────────────────────────────────────────┐
│  index.html & Web App Manifest & Cổng Học Viên Dynamic Manifest   │
│  - <link rel="apple-touch-icon" href="/apple-touch-icon.png">     │
│  - manifest.json: icons [192x192, 512x512]                        │
│  - src/main.tsx: portalManifest.icons                             │
└───────────────────────────────────────────────────────────────────┘
```

### Các bước thực hiện:
1. **Dùng `sharp` đọc trực tiếp `public/icon.svg` hiện tại**:
   - Xuất ra tệp `public/apple-touch-icon.png` với kích thước 180x180 px chuẩn iOS.
   - Xuất ra các tệp `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable.png`, `public/favicon-32x32.png`.
2. **Kiểm tra tính hợp lệ của byte nhị phân**:
   - Chạy script kiểm tra magic bytes của các tệp PNG để đảm bảo không bị lỗi mã hóa UTF-8.
3. **Kiểm tra và hoàn thiện các liên kết trong `index.html` và `src/main.tsx`**:
   - Đảm bảo thẻ `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">` và `<link rel="apple-touch-icon" href="/apple-touch-icon.png">` sẵn sàng.
4. **Kiểm tra đóng gói & biên dịch (`compile_applet`)**:
   - Đảm bảo ứng dụng build thành công 100%.
