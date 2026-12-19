# Quản Lý & Thêm Sản Phẩm (v1.0.18) — Gói Full Mã Nguồn & CSDL

**Tác giả:** Copyright © Mr. Nghi - Linh Kiện Pin Tháp Mười  
**Website:** https://linhkienpinthapmuoi.io.vn  
**Hotline:** 0937915712 | **Zalo:** https://zalo.me/0332486993  
**Địa chỉ:** Số 1756/Tk Ấp 3, Tân Kiều, Tháp Mười, Đồng Tháp  
**Package ID:** `vn.io.linhkienpinthapmuoi.app`

---

## Cấu trúc gói ZIP

- `index.html` — Toàn bộ ứng dụng hoàn chỉnh v1.0.18 (giao diện Sen Tháp Mười trong suốt, 10 tab sản phẩm, đồng bộ WooCommerce 2 chiều phân trang, 6 nút Liên hệ mở thẳng, bánh răng Cài đặt xoay, Admin PIN `123456`, OTA & CSDL Google Drive).
- `.github/workflows/main.yml` — Quy trình tự động biên dịch APK Release đã ký trên GitHub Actions (Capacitor 6 + Gradle 8.2.1).
- `icons/` — Bộ icon Sen Tháp Mười chuẩn (`ic_launcher_512.png`, `icon-512.png`, `icon-192.png`).
- `manifest.json` & `sw.js` — Cấu hình chạy PWA và lưu cache ngoại tuyến.
- `database/lkptm_database.json` — Tệp CSDL JSON đầy đủ (cấu hình, danh mục chuẩn hóa dấu `&`, sản phẩm mẫu gồm Tấm pin Longi, Pin 18650/21700/33140, Sạc & phụ kiện pin, Vỏ pin & kẽm hàn, Vỏ pin & khung đế, Đèn Solar Kiwi V24). Có thể nạp trực tiếp vào app hoặc đưa lên Google Drive.
- `database/ota_release.json` — Tệp cấu hình phát hành bản cập nhật OTA trên Google Drive.
- `database/LKPTM_SanPham_DB.xlsx` & `database/LKPTM_SanPham_DB.csv` — Bảng tính CSDL 5 sheet (`SanPham`, `DanhMuc`, `CauHinhApp`, `OTA_Releases`, `NhatKyDongBo`) để mở bằng Excel hoặc nhập vào Google Sheets.
- `database/google-apps-script.gs` — Mã Google Apps Script giúp tự động tạo thư mục `LKPTM_Database_Admin`, JSON, OTA và Google Sheet trên Google Drive.
- `database/wpcode-lkptm-woocommerce.php` — Đoạn mã PHP gắn vào plugin WPCode trên WordPress để mở CORS và đẩy ảnh đại diện/album base64.

---

## Hướng dẫn nhanh

1. **Biên dịch APK trên GitHub:** Giải nén và tải toàn bộ thư mục này lên Repository GitHub (đảm bảo đã nạp 4 biến Keystore cố định vào `Settings → Secrets and variables → Actions`). Vào tab **Actions** chờ tick xanh rồi tải APK ở mục **Artifacts**.
2. **Gắn WPCode trên WordPress:** Dán nội dung `database/wpcode-lkptm-woocommerce.php` vào **WPCode → Add Snippet → PHP Snippet → Activate**.
3. **Tạo CSDL & OTA trên Google Drive:** Mở https://script.google.com, dán `database/google-apps-script.gs`, bấm **Deploy → Web app** (*Execute as: Me*, *Who has access: Anyone*), dán link `/exec` vào mục Admin (chạm 7 lần logo, PIN `123456`) rồi bấm **⚡ Tự tạo CSDL trên Drive**.
4. **Nạp CSDL JSON vào app:** Mở chế độ Admin → tab **Cài đặt** → **Sao lưu & Khôi phục JSON cục bộ** → chọn `database/lkptm_database.json`.
