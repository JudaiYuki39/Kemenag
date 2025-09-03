const xlsx = require("xlsx");
const db = require("../db");

exports.uploadExcel = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const workbook = xlsx.readFile(req.file.path);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(sheet);

  // Asumsikan nama tabel di MySQL: `tb_barang` dengan kolom:
  // nama_barang, category_id, quantity

  const values = data.map((item) => [
    item.nama_barang,
    item.category_id,
    item.quantity,
  ]);

  const sql =
    "INSERT INTO tb_barang (nama_barang, category_id, quantity) VALUES ?";
  db.query(sql, [values], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({
      message: "Data berhasil dimasukkan",
      inserted: result.affectedRows,
    });
  });
};
