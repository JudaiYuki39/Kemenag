const express = require("express");
const router = express.Router();
const peminjamanController = require("../controllers/pinjamController");

// endpoint: POST /api/peminjaman
router.post("/", peminjamanController.ajukanPinjaman);

// endpoint lainnya
router.get("/", peminjamanController.getAllPengajuan);
router.get("/:id", peminjamanController.getPengajuanById);
router.put("/:id", peminjamanController.updatePengajuan);
router.delete("/:id", peminjamanController.deletePengajuan);

module.exports = router;
