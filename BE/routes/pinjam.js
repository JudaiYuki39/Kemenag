const express = require("express");
const router = express.Router();
const peminjamanController = require("../controllers/pinjamController");
const authMiddleware = require("../middleware/authMiddleware"); // ✅

router.post("/", authMiddleware, peminjamanController.ajukanPinjaman);
router.get("/", authMiddleware, peminjamanController.getAllPengajuan);
router.get("/my", authMiddleware, peminjamanController.getPengajuanByUser);
router.get("/:id", authMiddleware, peminjamanController.getPengajuanById);
router.put("/:id", authMiddleware, peminjamanController.updatePengajuan);
router.delete("/:id", authMiddleware, peminjamanController.deletePengajuan);

module.exports = router;
