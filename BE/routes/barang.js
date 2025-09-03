const express = require("express");
const router = express.Router();
const barangController = require("../controllers/barangController");
const multer = require("multer");

// Konfigurasi penyimpanan file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // Pastikan folder uploads/ sudah ada
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// CRUD routes
router.get("/", barangController.getAllBarang);
router.get("/:id", barangController.getBarangById);
router.post("/", barangController.createBarang);
router.put("/:id", barangController.updateBarang);
router.delete("/:id", barangController.deleteBarang);

// Search barang
router.get("/search", barangController.searchBarang);

// Import data barang dari file Excel
router.post("/import", upload.single("file"), barangController.importBarangFromExcel);

module.exports = router;
