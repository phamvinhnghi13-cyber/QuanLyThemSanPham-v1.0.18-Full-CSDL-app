/**
 * GOOGLE APPS SCRIPT - CSDL & OTA GOOGLE DRIVE CHO ADMIN
 * Ứng dụng: Quản Lý & Thêm Sản Phẩm (v1.0.18)
 * Tác giả: Copyright © Mr. Nghi - Linh Kiện Pin Tháp Mười
 * Website: https://linhkienpinthapmuoi.io.vn
 *
 * HƯỚNG DẪN TRIỂN KHAI:
 * 1. Vào https://script.google.com -> Dự án mới -> Dán toàn bộ mã này.
 * 2. Bấm Triển khai (Deploy) -> Tùy chọn triển khai mới -> Ứng dụng web (Web app).
 * 3. Thực thi dưới dạng: Tôi (Me) | Người có quyền truy cập: Bất kỳ ai (Anyone).
 * 4. Sao chép URL Web App (/exec) và dán vào mục Admin -> CSDL Google Drive trong ứng dụng.
 */

const FOLDER_NAME = "LKPTM_Database_Admin";
const DB_JSON_NAME = "lkptm_database.json";
const OTA_JSON_NAME = "ota_release.json";
const SHEET_NAME = "LKPTM_SanPham_DB";

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateFolder() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function getOrCreateJsonFile(folder, filename, defaultObj) {
  const it = folder.getFilesByName(filename);
  if (it.hasNext()) return it.next();
  return folder.createFile(filename, JSON.stringify(defaultObj, null, 2), MimeType.PLAIN_TEXT);
}

function getOrCreateSheet(folder) {
  const it = folder.getFilesByName(SHEET_NAME);
  let ss;
  if (it.hasNext()) {
    ss = SpreadsheetApp.openById(it.next().getId());
  } else {
    ss = SpreadsheetApp.create(SHEET_NAME);
    const file = DriveApp.getFileById(ss.getId());
    folder.addFile(file);
    try { DriveApp.getRootFolder().removeFile(file); } catch (e) {}
  }
  ensureSheetHeaders(ss);
  return ss;
}

function ensureSheetHeaders(ss) {
  const specs = {
    "SanPham": ["ID", "WC_ID", "Ten_San_Pham", "SKU", "Trang_Thai", "Danh_Muc", "Gia_Thuong", "Gia_KM", "Ton_Kho", "Tinh_Trang_Kho", "Cap_Nhat"],
    "DanhMuc": ["ID", "Ten_Danh_Muc", "Slug", "ID_Cha", "So_SP"],
    "OTA_Releases": ["Version", "Ngay_Phat_Hanh", "Link_APK_Drive", "Ghi_Chu"],
    "NhatKyDongBo": ["Thoi_Gian", "Hanh_Dong", "Trang_Thai", "Chi_Tiet"]
  };
  Object.keys(specs).forEach(function(name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(specs[name]);
      sh.getRange(1, 1, 1, specs[name].length).setFontWeight("bold").setBackground("#125B7A").setFontColor("#FFFFFF");
    }
  });
  const defaultSheet = ss.getSheetByName("Sheet1") || ss.getSheetByName("Trang tính1");
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }
}

function syncDataToSheet(ss, payload) {
  ensureSheetHeaders(ss);
  const products = Array.isArray(payload.products) ? payload.products : [];
  const categories = Array.isArray(payload.categories) ? payload.categories : [];

  const shP = ss.getSheetByName("SanPham");
  if (shP.getLastRow() > 1) shP.getRange(2, 1, shP.getLastRow() - 1, 11).clearContent();
  if (products.length) {
    const rows = products.map(function(p) {
      return [
        p.id || "", p.wcId || "", p.name || "", p.sku || "", p.status || "publish",
        Array.isArray(p.category_names) ? p.category_names.join(" | ") : "",
        p.regular_price || "", p.sale_price || "",
        p.stock_quantity != null ? p.stock_quantity : "", p.stock_status || "instock",
        p.updatedAt || new Date().toISOString()
      ];
    });
    shP.getRange(2, 1, rows.length, 11).setValues(rows);
  }

  const shC = ss.getSheetByName("DanhMuc");
  if (shC.getLastRow() > 1) shC.getRange(2, 1, shC.getLastRow() - 1, 5).clearContent();
  if (categories.length) {
    const crows = categories.map(function(c) {
      return [c.id || "", c.name || "", c.slug || "", c.parent || 0, c.count || 0];
    });
    shC.getRange(2, 1, crows.length, 5).setValues(crows);
  }

  const shL = ss.getSheetByName("NhatKyDongBo");
  shL.appendRow([new Date().toISOString(), "BACKUP_FROM_APP", "OK", "Đã đồng bộ " + products.length + " sản phẩm, " + categories.length + " danh mục"]);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : "check_ota";
    const folder = getOrCreateFolder();

    if (action === "check_ota") {
      const f = getOrCreateJsonFile(folder, OTA_JSON_NAME, {
        version: "1.0.18",
        releaseDate: Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd"),
        apkDriveUrl: "",
        notes: "Phiên bản hiện hành 1.0.18 - Linh Kiện Pin Tháp Mười."
      });
      const data = JSON.parse(f.getBlob().getDataAsString("UTF-8") || "{}");
      return jsonOut({ ok: true, ota: data });
    }

    if (action === "restore_db") {
      const f = getOrCreateJsonFile(folder, DB_JSON_NAME, { products: [], categories: [], config: {} });
      const data = JSON.parse(f.getBlob().getDataAsString("UTF-8") || "{}");
      return jsonOut({ ok: true, data: data });
    }

    if (action === "init_db") {
      const dbFile = getOrCreateJsonFile(folder, DB_JSON_NAME, { schemaVersion: "1.0.18", products: [], categories: [], config: {} });
      const otaFile = getOrCreateJsonFile(folder, OTA_JSON_NAME, { version: "1.0.18", releaseDate: Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd"), apkDriveUrl: "", notes: "Khởi tạo kênh OTA." });
      const ss = getOrCreateSheet(folder);
      return jsonOut({
        ok: true,
        message: "Đã khởi tạo xong CSDL trên Google Drive!",
        folderUrl: folder.getUrl(),
        sheetUrl: ss.getUrl(),
        dbFileId: dbFile.getId(),
        otaFileId: otaFile.getId()
      });
    }

    return jsonOut({ ok: false, error: "Action không hợp lệ: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : "{}");
    const action = body.action || "";
    const folder = getOrCreateFolder();

    if (action === "init_db") {
      const dbFile = getOrCreateJsonFile(folder, DB_JSON_NAME, body.data || { schemaVersion: "1.0.18", products: [], categories: [] });
      const otaFile = getOrCreateJsonFile(folder, OTA_JSON_NAME, {
        version: body.version || "1.0.18",
        releaseDate: Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd"),
        apkDriveUrl: "",
        notes: "Khởi tạo CSDL & OTA tự động từ Admin."
      });
      const ss = getOrCreateSheet(folder);
      if (body.data) syncDataToSheet(ss, body.data);
      return jsonOut({
        ok: true,
        message: "Đã tự tạo thư mục, JSON, OTA & Google Sheet thành công!",
        folderUrl: folder.getUrl(),
        sheetUrl: ss.getUrl(),
        dbFileId: dbFile.getId(),
        otaFileId: otaFile.getId()
      });
    }

    if (action === "backup_db") {
      const payload = body.data || {};
      payload.syncedAt = new Date().toISOString();
      const dbFile = getOrCreateJsonFile(folder, DB_JSON_NAME, payload);
      dbFile.setContent(JSON.stringify(payload, null, 2));
      const ss = getOrCreateSheet(folder);
      syncDataToSheet(ss, payload);
      return jsonOut({
        ok: true,
        message: "Đã sao lưu CSDL lên Drive & Google Sheet!",
        sheetUrl: ss.getUrl(),
        updatedAt: payload.syncedAt
      });
    }

    if (action === "publish_ota") {
      const ota = {
        version: String(body.version || "1.0.18").trim(),
        releaseDate: Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd"),
        apkDriveUrl: String(body.apkDriveUrl || "").trim(),
        notes: String(body.notes || "").trim(),
        author: "Mr. Nghi - Linh Kiện Pin Tháp Mười"
      };
      const otaFile = getOrCreateJsonFile(folder, OTA_JSON_NAME, ota);
      otaFile.setContent(JSON.stringify(ota, null, 2));
      const ss = getOrCreateSheet(folder);
      ss.getSheetByName("OTA_Releases").appendRow([ota.version, ota.releaseDate, ota.apkDriveUrl, ota.notes]);
      return jsonOut({ ok: true, message: "Đã xuất bản OTA v" + ota.version + " lên Google Drive!", ota: ota });
    }

    return jsonOut({ ok: false, error: "Action POST không hợp lệ: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
