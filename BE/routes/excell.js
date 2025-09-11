// routes/excelRoutes.js
const express = require("express");
const router = express.Router();
const excelController = require("../controllers/excellController");

// Import data dari file excel → database
router.post("/import-excel", excelController.importFromExcel);

// Export data dari database → file excel (laporan)
router.get("/export-excel", excelController.exportExcel);

module.exports = router;
