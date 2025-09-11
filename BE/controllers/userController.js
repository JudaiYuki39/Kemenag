const db = require("../db");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");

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
    `SELECT u.user_id, u.username, u.no_telpon, u.NIP, u.level, u.created_at, p.foto 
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
    `SELECT u.user_id, u.username, u.no_telpon, u.NIP, u.level, u.created_at, p.foto 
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
   GET CURRENT USER PROFILE - Fixed version
========================== */
const getCurrentUserProfile = (req, res) => {
  try {
    // Get user ID from the auth middleware
    const userId = req.user?.id || req.user?.user_id;

    console.log("User from middleware:", req.user); // Debug log
    console.log("User ID:", userId); // Debug log

    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const query = `
      SELECT u.user_id, u.username, u.no_telpon, u.NIP, u.level, p.foto 
      FROM users u 
      LEFT JOIN profile p ON u.foto_id = p.id_profile 
      WHERE u.user_id = ?
    `;

    db.query(query, [userId], (err, results) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: "Database error" });
      }

      if (results.length === 0) {
        return res.status(404).json({ error: "User not found" });
      }

      const user = results[0];

      // Return data in the format your frontend expects
      res.json({
        user: {
          user_id: user.user_id,
          username: user.username || "",
          no_telpon: user.no_telpon || "",
          NIP: user.NIP || "",
          level: user.level,
          foto: user.foto || "default.png",
        },
      });
    });
  } catch (error) {
    console.error("Error getting current user profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/* ==========================
   UPDATE CURRENT USER PROFILE - Fixed version
========================== */
const updateCurrentUserProfile = async (req, res) => {
  try {
    const userId = req.user?.user_id; // Your JWT uses 'user_id' field

    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const { username, no_telpon } = req.body;
    const foto = req.file ? req.file.filename : null;

    // Get current user data
    db.query(
      "SELECT * FROM users WHERE user_id = ?",
      [userId],
      (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0)
          return res.status(404).json({ error: "User not found" });

        const oldData = results[0];

        // Prepare update data
        const updates = {};
        if (username && username !== oldData.username)
          updates.username = username;
        if (no_telpon && no_telpon !== oldData.no_telpon)
          updates.no_telpon = no_telpon;

        // Update user data if there are changes
        if (Object.keys(updates).length > 0) {
          const setClause = Object.keys(updates)
            .map((field) => `${field} = ?`)
            .join(", ");
          const values = Object.values(updates);

          db.query(
            `UPDATE users SET ${setClause} WHERE user_id = ?`,
            [...values, userId],
            (err2) => {
              if (err2) return res.status(500).json({ error: err2.message });

              // Update foto if provided
              if (foto) {
                updateProfilePhoto(userId, foto, res);
              } else {
                return res.json({ message: "Profile updated successfully" });
              }
            }
          );
        } else if (foto) {
          // Only update foto
          updateProfilePhoto(userId, foto, res);
        } else {
          return res.status(400).json({ error: "No data to update" });
        }
      }
    );
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Helper function to update profile photo
const updateProfilePhoto = (userId, foto, res) => {
  // First check if user has a profile record
  db.query(
    "SELECT foto_id FROM users WHERE user_id = ?",
    [userId],
    (err, userResults) => {
      if (err) return res.status(500).json({ error: err.message });

      const fotoId = userResults[0].foto_id;

      if (fotoId) {
        // Update existing profile
        db.query(
          "UPDATE profile SET foto = ? WHERE id_profile = ?",
          [foto, fotoId],
          (err3) => {
            if (err3) return res.status(500).json({ error: err3.message });
            return res.json({ message: "Profile photo updated successfully" });
          }
        );
      } else {
        // Create new profile record
        db.query(
          "INSERT INTO profile (foto) VALUES (?)",
          [foto],
          (err4, insertResult) => {
            if (err4) return res.status(500).json({ error: err4.message });

            // Update user's foto_id
            db.query(
              "UPDATE users SET foto_id = ? WHERE user_id = ?",
              [insertResult.insertId, userId],
              (err5) => {
                if (err5) return res.status(500).json({ error: err5.message });
                return res.json({
                  message: "Profile photo updated successfully",
                });
              }
            );
          }
        );
      }
    }
  );
};

/* ==========================
   UPDATE MODE 1: USER UPDATE DIRI SENDIRI (bisa ubah password)
========================== */
exports.updateSelf = async (req, res) => {
  const { id } = req.params;
  const { username, no_telpon, NIP, oldPassword, newPassword, foto } =
    req.body || {};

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
          no_telpon: no_telpon || oldData.no_telpon,
          NIP: NIP || oldData.NIP,
          password: finalPassword,
        };

        // update user
        db.query(
          "UPDATE users SET username = ?, no_telpon = ?, NIP = ?, password = ? WHERE user_id = ?",
          [
            newData.username,
            newData.no_telpon,
            newData.NIP,
            newData.password,
            id,
          ],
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
  const no_telpon = req.body.no_telpon || null;
  const NIP = req.body.NIP || null;
  const level = req.body.level !== undefined ? parseInt(req.body.level) : null;
  const foto = req.file ? req.file.filename : req.body.foto || null;

  console.log("REQ BODY:", req.body); // DEBUG

  // Ambil data lama
  db.query("SELECT * FROM users WHERE user_id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0)
      return res.status(404).json({ error: "User not found" });

    const updates = {};
    if (username) updates.username = username;
    if (no_telpon) updates.no_telpon = no_telpon;
    if (NIP) updates.NIP = NIP;
    if (level !== null) updates.level = level;

    if (Object.keys(updates).length === 0 && !foto) {
      return res.status(400).json({ error: "No fields to update" });
    }

    // query update user
    const setClause = Object.keys(updates)
      .map((f) => `${f} = ?`)
      .join(", ");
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
                  if (err3)
                    return res.status(500).json({ error: err3.message });
                  return res.json({
                    message: "User & foto updated (by admin)",
                  });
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

        if (fotoId) {
          db.query(
            "DELETE FROM profile WHERE id_profile = ?",
            [fotoId],
            (err3) => {
              if (err3) return res.status(500).json({ error: err3.message });
              res.json({ message: "User and Profile deleted" });
            }
          );
        } else {
          res.json({ message: "User deleted" });
        }
      });
    }
  );
};

// Export all functions
module.exports = {
  getProfiles: exports.getProfiles,
  getProfileById: exports.getProfileById,
  updateProfile: exports.updateProfile,
  deleteProfile: exports.deleteProfile,
  getUsers: exports.getUsers,
  getUserById: exports.getUserById,
  updateSelf: exports.updateSelf,
  updateByAdmin: exports.updateByAdmin,
  deleteUser: exports.deleteUser,
  getCurrentUserProfile,
  updateCurrentUserProfile,
};
