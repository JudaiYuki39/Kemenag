const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.register = async (req, res) => {
  const { username, NIP, password } = req.body;
  // kalau req.file undefined → pakai "default.png"
  const foto = req.file?.filename || "default.png";

  if (!username || !NIP || !password) {
    return res.status(400).json({ error: "Data tidak lengkap" });
  }

  db.query("SELECT * FROM users WHERE NIP = ?", [NIP], async (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    if (results.length > 0) {
      return res.status(400).json({ error: "NIP sudah terdaftar" });
    }

    try {
      const hashedPassword = await bcrypt.hash(password, 10);

      // 1. Insert ke users tanpa foto_id dulu
      db.query(
        "INSERT INTO users (username, NIP, password) VALUES (?, ?, ?)",
        [username, NIP, hashedPassword],
        function (err, userResult) {
          if (err) return res.status(500).json({ error: err.message });

          const userId = userResult.insertId;

          // 2. Insert ke profile (simpan foto / default.png)
          db.query("INSERT INTO profile (foto) VALUES (?)", [foto], function (err, profileResult) {
            if (err) {
              return res.status(500).json({ error: "Gagal simpan foto: " + err.message });
            }

            const fotoId = profileResult.insertId;

            // 3. Update users.foto_id dengan id_profile
            db.query(
              "UPDATE users SET foto_id = ? WHERE user_id = ?",
              [fotoId, userId],
              function (err) {
                if (err) {
                  return res
                    .status(500)
                    .json({ error: "Gagal menghubungkan foto ke user: " + err.message });
                }

                res.json({
                  message: "Register berhasil!",
                  user_id: userId,
                  foto_id: fotoId,
                  foto: foto,
                });
              }
            );
          });
        }
      );
    } catch (hashErr) {
      return res.status(500).json({ error: "Gagal hash password" });
    }
  });
};


exports.login = (req, res) => {
  const { NIP, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE NIP = ?",
    [NIP],
    async (err, results) => {
      if (err) return res.status(500).json({ error: err.message });

      if (results.length === 0) {
        return res.status(404).json({ error: "User tidak ditemukan" });
      }

      const user = results[0];

      try {
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
          return res.status(401).json({ error: "Password salah" });
        }

        const token = jwt.sign({ id: user.user_id }, process.env.JWT_SECRET, {
          expiresIn: "1d",
        });

        res.json({
          message: "Login berhasil",
          token,
          user: {
            id: user.user_id,
            username: user.username,
            NIP: user.NIP,
            level: user.level,
          },
        });
      } catch (e) {
        return res.status(500).json({ error: "Login gagal" });
      }
    }
  );
};
