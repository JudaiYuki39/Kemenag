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

module.exports = router;
