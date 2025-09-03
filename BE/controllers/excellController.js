// controllers/excelController.js
const xlsx = require("xlsx");
const path = require("path");
const fs = require("fs");
const db = require("../db");

// Lokasi file sumber & sinkron
const SOURCE_FILE = path.join(__dirname, "..", "excell", "Data Excell.xlsx");
const TARGET_FILE = path.join(__dirname, "..", "excell", "data_excel_database.xlsx");

// controllers/excelController.js
exports.importFromExcel = async (req, res) => {
  try {
    if (!fs.existsSync(SOURCE_FILE)) {
      return res.status(404).json({ error: "File data_excell.xlsx tidak ditemukan" });
    }

    // baca file Excel
    const workbook = xlsx.readFile(SOURCE_FILE);

    // ambil sheet Barang
    const sheet = workbook.Sheets["Barang"];
    if (!sheet) {
      return res.status(400).json({ error: "Sheet 'Barang' tidak ditemukan di data_excell.xlsx" });
    }

    const barangData = xlsx.utils.sheet_to_json(sheet);

    // insert/update ke DB
    for (const item of barangData) {
      await db.query(
        `INSERT INTO tb_barang (nama_barang, category_id, quantity) 
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE 
           nama_barang = VALUES(nama_barang),
           category_id = VALUES(category_id),
           quantity = VALUES(quantity)`,
        [item.nama_barang, item.category_id, item.quantity]
      );
    }

    // setelah import, update laporan Excel utama
    await generateExcel();

    res.json({ message: "✅ Data Barang berhasil diimport dari Excel ke database" });
  } catch (err) {
    console.error("❌ Gagal import Excel:", err);
    res.status(500).json({ error: "Gagal import Excel" });
  }
};

// Buat file awal dari DB atau dari source Excel
async function initExcelDatabase() {
  if (!fs.existsSync(TARGET_FILE)) {
    console.log("⚙️ Membuat data_excel_database.xlsx dari database...");

    // ambil data dari DB
    const [barang] = await db.query("SELECT * FROM tb_barang");
    const [pinjam] = await db.query("SELECT * FROM tb_pinjam");

    // bikin worksheet
    const wsBarang = xlsx.utils.json_to_sheet(barang);
    const wsPinjam = xlsx.utils.json_to_sheet(pinjam);

    // bikin workbook
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, wsBarang, "Barang");
    xlsx.utils.book_append_sheet(wb, wsPinjam, "Pinjam");

    // tulis ke file
    xlsx.writeFile(wb, TARGET_FILE);
    console.log("✅ data_excel_database.xlsx berhasil dibuat");
  } else {
    console.log("📂 data_excel_database.xlsx sudah ada, skip init.");
  }
}

// Generate ulang isi Excel dari DB
async function generateExcel() {
  const [barang] = await db.query("SELECT * FROM tb_barang");
  const [pinjam] = await db.query("SELECT * FROM tb_pinjam");

  const wsBarang = xlsx.utils.json_to_sheet(barang);
  const wsPinjam = xlsx.utils.json_to_sheet(pinjam);

  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, wsBarang, "Barang");
  xlsx.utils.book_append_sheet(wb, wsPinjam, "Pinjam");

  xlsx.writeFile(wb, TARGET_FILE);
}

exports.updateExcelAfterCrud = async () => {
  try {
    await generateExcel();
    console.log("🔄 Excel sinkron dengan database");
  } catch (err) {
    console.error("❌ Gagal update Excel:", err);
  }
};

exports.exportExcel = async (req, res) => {
  try {
    await generateExcel();
    res.download(TARGET_FILE);
  } catch (err) {
    res.status(500).json({ error: "Gagal export Excel" });
  }
};

// dipanggil di app.js waktu server start
exports.initExcelDatabase = initExcelDatabase;
