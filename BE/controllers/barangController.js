const db = require("../db");

exports.getAllBarang = (req, res) => {
  db.query("SELECT * FROM tb_barang", (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(result);
  });
};

exports.getBarangById = (req, res) => {
  const id = req.params.id;
  db.query("SELECT * FROM tb_barang WHERE brg_id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.length === 0)
      return res.status(404).json({ error: "Barang tidak ditemukan" });
    res.json(result[0]);
  });
};

exports.createBarang = (req, res) => {
  const { nama_barang, category_id, quantity } = req.body;
  db.query(
    "INSERT INTO tb_barang (nama_barang, category_id, quantity) VALUES (?, ?, ?)",
    [nama_barang, category_id, quantity],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Barang berhasil ditambahkan", id: result.insertId });
    }
  );
};

exports.updateBarang = (req, res) => {
  const id = req.params.id;
  const { nama_barang, category_id, quantity } = req.body;
  db.query(
    "UPDATE tb_barang SET nama_barang = ?, category_id = ?, quantity = ? WHERE brg_id = ?",
    [nama_barang, category_id, quantity, id],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Barang berhasil diupdate" });
    }
  );
};

exports.deleteBarang = (req, res) => {
  const id = req.params.id;
  db.query("DELETE FROM tb_barang WHERE brg_id = ?", [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Barang berhasil dihapus" });
  });
};

exports.searchBarang = (req, res) => {
  const q = req.query.q;

  if (!q) {
    // Jika tidak ada query, kembalikan semua data
    db.query("SELECT * FROM tb_barang", (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(result);
    });
  } else {
    // Pencarian berdasarkan nama_barang (LIKE, case-insensitive)
    const keyword = `%${q}%`;
    db.query(
      "SELECT * FROM tb_barang WHERE nama_barang LIKE ?",
      [keyword],
      (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(result);
      }
    );
  }
};
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

// Import dari file Excel
exports.importBarangFromExcel = (req, res) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({ message: 'File Excel tidak ditemukan' });
  }

  const filePath = path.join(__dirname, '..', file.path);

  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const data = xlsx.utils.sheet_to_json(sheet);

  // data harus dalam format: nama_barang, category_id, quantity
  const values = data.map(item => [item.nama_barang, item.category_id, item.quantity]);

  const sql = "INSERT INTO tb_barang (nama_barang, category_id, quantity) VALUES ?";

  db.query(sql, [values], (err, result) => {
    fs.unlinkSync(filePath); // hapus file setelah diproses
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: `Berhasil mengimpor ${result.affectedRows} barang.` });
  });
};

