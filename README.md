# TripFun 🧭

Ứng dụng quản lý chuyến du lịch cá nhân – từ lúc chuẩn bị đến khi kết thúc.
Giao diện mobile-first (tối ưu cho app), tự mở rộng thành bố cục sidebar trên desktop.

## Tính năng

| Module | Nội dung |
|---|---|
| **Trip Dashboard** | Tên chuyến, điểm đến, ngày đi – về, đếm ngược số ngày, tổng ngân sách dự kiến, tổng chi phí thực tế, số địa điểm đã lên kế hoạch, thanh tiến trình chuẩn bị hành lý (%), thời tiết, lịch hôm nay |
| **Itinerary** | Lịch trình theo ngày + khung giờ; mỗi địa điểm có tên, loại (ăn uống / vui chơi / lưu trú), giờ đến, giờ rời đi, địa chỉ, link Google Maps, giờ hoạt động, chi phí dự kiến (theo người / cả nhóm), ghi chú, trạng thái (Chưa đi / Đã đi / Bỏ qua). **Cảnh báo** trùng giờ, giờ rời trước giờ đến, không đủ thời gian di chuyển giữa 2 điểm, đến lúc địa điểm đóng cửa. Danh sách “Đã lưu” cho địa điểm chưa xếp lịch |
| **Google Maps** | Tìm địa điểm (Places API New – Text Search), lấy địa chỉ, toạ độ, giờ mở cửa (`regularOpeningHours`, `currentOpeningHours`, `openNow`, `weekdayDescriptions`), đánh giá & số review, nút **Đồng bộ** (Place Details), chỉ đường, bản đồ tất cả địa điểm (tô màu theo ngày), tính khoảng cách & thời gian (Routes API) |
| **Packing Checklist** | 7 nhóm: Quần áo, Giày dép, Đồ vệ sinh cá nhân, Thiết bị điện tử, Giấy tờ, Thuốc & vật dụng cá nhân, Đồ dùng đặc biệt. Có checklist mẫu, đồng bộ quần áo từ Outfit |
| **Outfit Planner** | Tủ đồ mang theo (upload ảnh), chọn outfit từng ngày theo hoạt động, gợi ý theo thời tiết (Open-Meteo), đánh dấu đã chuẩn bị, cảnh báo đồ trùng công năng / không dùng tới |
| **Expense Tracker** | Ngân sách dự kiến & chi phí thực tế theo 6 nhóm (Di chuyển, Lưu trú, Ăn uống, Vui chơi, Mua sắm, Phát sinh), ước tính từ lịch trình, **chia tiền nhóm** với số chuyển khoản tối thiểu |
| **Trải nghiệm** | Mỗi địa điểm có chấm sao, ghi chú cảm nhận và ảnh kỷ niệm |

## Chạy thử

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # bản web tĩnh trong dist/
npm run build:single  # 1 file HTML duy nhất trong dist-single/ (demo nhanh)
```

Lần đầu mở app sẽ có sẵn chuyến **Đà Lạt mùa sương** làm dữ liệu mẫu.

## Kết nối Google Maps

1. Vào Google Cloud Console → bật **Places API (New)**, **Routes API**, **Maps JavaScript API**.
2. Tạo API key, **giới hạn theo HTTP referrer** (domain deploy của bạn).
3. Dán key vào **Cài đặt** trong app, hoặc tạo file `.env.local`:
   ```
   VITE_GOOGLE_MAPS_API_KEY=AIza...
   ```

Chưa có key thì app vẫn chạy: tìm kiếm qua OpenStreetMap (Nominatim), bản đồ Leaflet, thời gian di chuyển được ước tính theo khoảng cách.

## Kiến trúc

```
src/
  types.ts            # domain model (Trip, Place, Expense, PackingItem, ClothingItem…)
  store.tsx           # state + lưu IndexedDB (idb-keyval)
  lib/
    utils.ts          # ngày giờ, kiểm tra lịch trình, chia tiền, nén ảnh
    google.ts         # Places API (New), Routes API, Maps JS loader + fallback OSM
    weather.ts        # Open-Meteo (dự báo 16 ngày / cùng kỳ năm ngoái)
    constants.ts      # nhãn, nhóm, màu
    seed.ts           # chuyến đi mẫu, checklist mẫu
  components/         # Layout (sidebar + bottom nav), PlaceSheet, MapView, ui
  pages/              # Home, Dashboard, Itinerary, MapPage, Packing, Outfits, Expenses, Settings
```

- **React 19 + Vite + TypeScript**, không dùng UI framework – design token trong `styles.css` (tông xanh sage, font Lora + Be Vietnam Pro).
- **HashRouter** + `base: './'` → deploy được lên GitHub Pages, hosting tĩnh hoặc WebView.
- Dữ liệu lưu cục bộ trên thiết bị (IndexedDB), có sao lưu / khôi phục JSON trong Cài đặt.

## App Android (APK)

Dự án đã gắn **Capacitor 8** (`android/`, appId `com.raineagle.tripfun`).

- **Tải APK:** mỗi lần push lên `main`, GitHub Actions (`.github/workflows/android.yml`) tự build và đăng lên Release **latest** → tải `TripFun.apk`, cài trên Android (bật *Cho phép cài từ nguồn không xác định*).
- **Build trên máy:** cần JDK 21 + Android SDK → `npm run android:apk` → `android/app/build/outputs/apk/debug/app-debug.apk`. Hoặc `npx cap open android` để mở bằng Android Studio.
- Icon & splash sinh từ `assets/` bằng `npx @capacitor/assets generate --android`.
- Bản hiện tại là APK *debug* (đủ để cài dùng). Muốn đưa lên Google Play cần tạo keystore và build `bundleRelease`.

## Lộ trình phát triển thành app

- Thêm iOS: `npx cap add ios` (cần macOS + Xcode).
- Thêm backend (Supabase / Firebase) để đồng bộ nhiều thiết bị và chia sẻ chuyến đi cho cả nhóm.
- Chuyển gọi Google API qua server (proxy) để giấu API key.
- Thông báo nhắc lịch, chế độ offline (service worker).
