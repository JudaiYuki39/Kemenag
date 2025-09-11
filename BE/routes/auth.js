const express = require("express");
const router = express.Router();
const multer = require("multer");
const { register, login } = require("../controllers/authController");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // pastikan folder ini ada
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });
router.post("/register", upload.single("foto"), register);
router.post("/login", login);
router.post('/logout', (req, res) => {
  // Clear server-side session if using sessions
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Could not log out' });
      }
    });
  }

  // Clear cookies
  res.clearCookie('token'); // Replace 'token' with your actual cookie name
  res.clearCookie('connect.sid'); // Default session cookie name
  
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
