const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ================= REGISTER =================
exports.register = async (req, res) => {
  const { username, NIP, password } = req.body;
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

      db.query(
        "INSERT INTO users (username, NIP, password) VALUES (?, ?, ?)",
        [username, NIP, hashedPassword],
        function (err, userResult) {
          if (err) return res.status(500).json({ error: err.message });

          const userId = userResult.insertId;

          db.query("INSERT INTO profile (foto) VALUES (?)", [foto], function (err, profileResult) {
            if (err) {
              return res.status(500).json({ error: "Gagal simpan foto: " + err.message });
            }

            const fotoId = profileResult.insertId;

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

// ================= LOGIN =================
// ================= LOGIN =================
exports.login = (req, res) => {
  const { NIP, username, password } = req.body;

  if ((!NIP && !username) || !password) {
    return res.status(400).json({ error: "Harap isi NIP/Username dan Password" });
  }

  const query = NIP
    ? "SELECT * FROM users WHERE NIP = ?"
    : "SELECT * FROM users WHERE username = ?";
  const value = NIP ? NIP : username;

  db.query(query, [value], async (err, results) => {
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

      // 🔑 Buat token JWT
      const token = jwt.sign(
        { user_id: user.user_id, level: user.level },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      // ✅ Set cookie (HttpOnly supaya tidak bisa diakses dari JS)
      res.cookie("token", token, {
        httpOnly: true,
        secure: false,       // pakai true hanya kalau sudah https
        sameSite: "Lax",     // dev mode (http://localhost / 127.0.0.1)
        maxAge: 24 * 60 * 60 * 1000, // 1 hari
      });

      // ✅ FIXED: Return token in response body so frontend can store it
      return res.json({
        message: "Login berhasil",
        token: token,  // 🔥 ADD THIS LINE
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
  });
};

// ================= LOGOUT =================
exports.logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  });
  res.json({ message: "Logout berhasil" });
};
