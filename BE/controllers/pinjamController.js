const db = require("../db");

// Ambil semua pengajuan
exports.getAllPengajuan = (req, res) => {
  db.query("SELECT * FROM tb_pinjam", (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(result);
  });
};

// Ambil pengajuan berdasarkan ID
exports.getPengajuanById = (req, res) => {
  const id = req.params.id;
  db.query(
    "SELECT * FROM tb_pinjam WHERE pinjam_id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      if (result.length === 0)
        return res.status(404).json({ message: "Data tidak ditemukan" });
      res.json(result[0]);
    }
  );
};

// Tambah pengajuan
exports.ajukanPinjaman = (req, res) => {
  const user_id = req.user.user_id;
  const { barang_id, jumlah, keperluan } = req.body;

  if (!barang_id || !jumlah) {
    return res.status(400).json({ message: "Barang dan jumlah wajib diisi" });
  }

  // Cek stok barang
  db.query(
    "SELECT * FROM tb_barang WHERE brg_id = ?",
    [barang_id],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      if (result.length === 0)
        return res.status(404).json({ message: "Barang tidak ditemukan" });

      const stok = result[0].quantity;
      if (jumlah > stok) {
        return res.status(400).json({ message: "Stok barang tidak cukup" });
      }

      // Simpan pengajuan ke tb_pinjam (created_at will be set automatically)
      db.query(
        "INSERT INTO tb_pinjam (user_id, barang_id, jumlah, keperluan, status) VALUES (?, ?, ?, ?, 'Pending')",
        [user_id, barang_id, jumlah, keperluan || null],
        (err2, result2) => {
          if (err2) return res.status(500).json({ error: err2.message });

          res.status(201).json({
            message: "Pengajuan berhasil dibuat",
            id: result2.insertId,
          });
        }
      );
    }
  );
};

// Update status pengajuan
exports.updatePengajuan = (req, res) => {
  const id = req.params.id;
  const { status } = req.body;

  if (!["Pending", "Done"].includes(status)) {
    return res.status(400).json({ message: "Status tidak valid" });
  }

  // Cek status sebelumnya
  db.query(
    "SELECT * FROM tb_pinjam WHERE pinjam_id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      if (result.length === 0)
        return res.status(404).json({ message: "Pengajuan tidak ditemukan" });

      const pengajuan = result[0];

      // Kalau status sekarang sudah Done, tolak update ulang
      if (pengajuan.status === "Done") {
        return res.status(400).json({
          message: "Pengajuan sudah selesai (Done), tidak bisa diubah lagi",
        });
      }

      // Kalau status berubah jadi Done, kurangi stok barang
      if (status === "Done") {
        const barang_id = pengajuan.barang_id;
        const jumlah = pengajuan.jumlah;

        db.query(
          "UPDATE tb_barang SET quantity = quantity - ? WHERE brg_id = ?",
          [jumlah, barang_id],
          (err3) => {
            if (err3) {
              console.log("Gagal update stok:", err3);
              return res.status(500).json({ error: err3.message });
            }

            console.log("Stok berhasil dikurangi. Jumlah:", jumlah);

            // Update status setelah stok dikurangi
            db.query(
              "UPDATE tb_pinjam SET status = ? WHERE pinjam_id = ?",
              [status, id],
              (err4) => {
                if (err4) return res.status(500).json({ error: err4.message });
                res.json({
                  message:
                    "Status diperbarui ke Done dan stok barang dikurangi",
                });
              }
            );
          }
        );
      } else {
        // Kalau status bukan "Done", langsung update aja
        db.query(
          "UPDATE tb_pinjam SET status = ? WHERE pinjam_id = ?",
          [status, id],
          (err4) => {
            if (err4) return res.status(500).json({ error: err4.message });
            res.json({ message: "Status pengajuan diperbarui" });
          }
        );
      }
    }
  );
};

// Hapus pengajuan
exports.deletePengajuan = (req, res) => {
  const id = req.params.id;
  db.query("DELETE FROM tb_pinjam WHERE pinjam_id = ?", [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Pengajuan berhasil dihapus" });
  });
};

// Get pengajuan by user with user info
exports.getPengajuanByUser = (req, res) => {
  const user_id = req.user.user_id;
  
  console.log('Getting peminjaman for user_id:', user_id);
  
  db.query(
    `SELECT p.*, b.nama_barang, u.username
     FROM tb_pinjam p 
     JOIN tb_barang b ON p.barang_id = b.brg_id 
     LEFT JOIN users u ON p.user_id = u.user_id
     WHERE p.user_id = ?
     ORDER BY p.created_at DESC`,
    [user_id],
    (err, result) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: err.message });
      }
      
      console.log('Query result:', result);
      res.json(result);
    }
  );
};