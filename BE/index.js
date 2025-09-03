const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const barangRoutes = require("./routes/barang");
const peminjamanRoutes = require("./routes/pinjam");
const userRoutes = require("./routes/user");
const excelRoutes = require("./routes/excel");


const app = express();

app.use(cors());
app.use(express.json());
app.use("/excel", excelRoutes);

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});

// ✅ Static folder untuk akses foto
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Routes utama
app.use("/api/auth", authRoutes);
app.use("/api/barang", barangRoutes);
app.use("/api/peminjaman", peminjamanRoutes);
app.use("/api/user", userRoutes);


// ✅ 404 handler
app.use((req, res, next) => {
  res.status(404).json({ message: "Route tidak ditemukan" });
});

// ✅ Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Terjadi kesalahan server" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
