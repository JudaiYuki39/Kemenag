const db = require("../db");
const bcrypt = require("bcryptjs");

/* ==========================
   PROFILE CRUD
========================== */

// READ ALL
exports.getProfiles = (req, res) => {
  db.query("SELECT * FROM profile", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

// READ ONE
exports.getProfileById = (req, res) => {
  const { id } = req.params;
  db.query(
    "SELECT * FROM profile WHERE id_profile = ?",
    [id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      if (results.length === 0)
        return res.status(404).json({ error: "Profile not found" });
      res.json(results[0]);
    }
  );
};

// UPDATE (partial)
exports.updateProfile = (req, res) => {
  const { id } = req.params;
  const { foto } = req.body || {};

  db.query(
    "SELECT * FROM profile WHERE id_profile = ?",
    [id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      if (results.length === 0)
        return res.status(404).json({ error: "Profile not found" });

      const oldData = results[0];
      const newData = {
        foto: foto || oldData.foto,
      };

      db.query(
        "UPDATE profile SET foto = ? WHERE id_profile = ?",
        [newData.foto, id],
        (err2) => {
          if (err2) return res.status(500).json({ error: err2.message });
          res.json({ message: "Profile updated (partial)" });
        }
      );
    }
  );
};

// DELETE
exports.deleteProfile = (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM profile WHERE id_profile = ?", [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Profile deleted" });
  });
};

/* ==========================
   USER CRUD
========================== */

// READ ALL
exports.getUsers = (req, res) => {
  db.query(
    `SELECT u.user_id, u.username, u.NIP, u.level, u.created_at, p.foto 
     FROM users u 
     LEFT JOIN profile p ON u.foto_id = p.id_profile`,
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    }
  );
};

// READ ONE
exports.getUserById = (req, res) => {
  const { id } = req.params;
  db.query(
    `SELECT u.user_id, u.username, u.NIP, u.level, u.created_at, p.foto 
     FROM users u 
     LEFT JOIN profile p ON u.foto_id = p.id_profile
     WHERE u.user_id = ?`,
    [id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      if (results.length === 0)
        return res.status(404).json({ error: "User not found" });
      res.json(results[0]);
    }
  );
};

/* ==========================
   UPDATE MODE 1: USER UPDATE DIRI SENDIRI (bisa ubah password)
========================== */
exports.updateSelf = async (req, res) => {
  const { id } = req.params;
  const { username, NIP, oldPassword, newPassword, foto } = req.body || {};

  try {
    db.query(
      "SELECT * FROM users WHERE user_id = ?",
      [id],
      async (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0)
          return res.status(404).json({ error: "User not found" });

        const oldData = results[0];
        let finalPassword = oldData.password; // default password lama

        // kalau user mau update password
        if (oldPassword && newPassword) {
          const isMatch = await bcrypt.compare(oldPassword, oldData.password);
          if (!isMatch) {
            return res.status(400).json({ error: "Password lama salah" });
          }
          finalPassword = await bcrypt.hash(newPassword, 10);
        }

        // data baru
        const newData = {
          username: username || oldData.username,
          NIP: NIP || oldData.NIP,
          password: finalPassword,
        };

        // update user
        db.query(
          "UPDATE users SET username = ?, NIP = ?, password = ? WHERE user_id = ?",
          [newData.username, newData.NIP, newData.password, id],
          (err2) => {
            if (err2) return res.status(500).json({ error: err2.message });

            // update foto kalau ada
            if (foto) {
              db.query(
                "UPDATE profile p JOIN users u ON p.id_profile = u.foto_id SET p.foto = ? WHERE u.user_id = ?",
                [foto, id],
                (err3) => {
                  if (err3)
                    return res.status(500).json({ error: err3.message });
                  return res.json({ message: "User & foto updated (self)" });
                }
              );
            } else {
              return res.json({ message: "User updated (self)" });
            }
          }
        );
      }
    );
  } catch (err) {
    return res.status(500).json({ error: "Update error" });
  }
};

/* ==========================
   UPDATE MODE 2: ADMIN UPDATE USER LAIN (tidak bisa ubah password)
========================== */
exports.updateByAdmin = (req, res) => {
  const { id } = req.params;

  // ambil data dari body (support form-data & JSON)
  const username = req.body.username || null;
  const NIP = req.body.NIP || null;
  const level = req.body.level !== undefined ? parseInt(req.body.level) : null;
  const foto = req.file ? req.file.filename : (req.body.foto || null);

  console.log("REQ BODY:", req.body); // DEBUG

  // Ambil data lama
  db.query("SELECT * FROM users WHERE user_id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: "User not found" });

    const updates = {};
    if (username) updates.username = username;
    if (NIP) updates.NIP = NIP;
    if (level !== null) updates.level = level;

    if (Object.keys(updates).length === 0 && !foto) {
      return res.status(400).json({ error: "No fields to update" });
    }

    // query update user
    const setClause = Object.keys(updates).map(f => `${f} = ?`).join(", ");
    const values = Object.values(updates);

    const updateUser = () => {
      if (setClause) {
        db.query(
          `UPDATE users SET ${setClause} WHERE user_id = ?`,
          [...values, id],
          (err2) => {
            if (err2) return res.status(500).json({ error: err2.message });

            if (foto) {
              db.query(
                "UPDATE profile p JOIN users u ON p.id_profile = u.foto_id SET p.foto = ? WHERE u.user_id = ?",
                [foto, id],
                (err3) => {
                  if (err3) return res.status(500).json({ error: err3.message });
                  return res.json({ message: "User & foto updated (by admin)" });
                }
              );
            } else {
              return res.json({ message: "User updated (by admin)" });
            }
          }
        );
      } else if (foto) {
        db.query(
          "UPDATE profile p JOIN users u ON p.id_profile = u.foto_id SET p.foto = ? WHERE u.user_id = ?",
          [foto, id],
          (err3) => {
            if (err3) return res.status(500).json({ error: err3.message });
            return res.json({ message: "Foto updated (by admin)" });
          }
        );
      }
    };

    updateUser();
  });
};



// DELETE
exports.deleteUser = (req, res) => {
  const { id } = req.params;

  db.query(
    "SELECT foto_id FROM users WHERE user_id = ?",
    [id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      if (results.length === 0)
        return res.status(404).json({ error: "User not found" });

      const fotoId = results[0].foto_id;

      db.query("DELETE FROM users WHERE user_id = ?", [id], (err2) => {
        if (err2) return res.status(500).json({ error: err2.message });

        db.query(
          "DELETE FROM profile WHERE id_profile = ?",
          [fotoId],
          (err3) => {
            if (err3) return res.status(500).json({ error: err3.message });
            res.json({ message: "User and Profile deleted" });
          }
        );
      });
    }
  );
};
