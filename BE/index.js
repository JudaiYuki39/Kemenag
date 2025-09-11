const express = require("express");
const cors = require("cors");
const path = require("path");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const barangRoutes = require("./routes/barang");
const peminjamanRoutes = require("./routes/pinjam");
const userRoutes = require("./routes/user");
const excelRoutes = require("./routes/excel");
const excellRoutes = require("./routes/excell");

const app = express();

// ✅ Middleware global
app.use(
  cors({
    origin: [
      "http://127.0.0.1:5500", 
      "http://localhost:5500", 
      "http://127.0.0.1:5501",
      "http://localhost:5501"
    ],
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// ✅ Static folder untuk akses foto
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Debug middleware to log all requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// ✅ Routes utama
app.use("/excel", excelRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/barang", barangRoutes);
app.use("/api/peminjaman", peminjamanRoutes);
app.use("/api/user", userRoutes);
app.use("/api/excell", excellRoutes);

// ✅ Test route to verify server is working
app.get("/test", (req, res) => {
  res.json({ message: "Server is working!" });
});

// ✅ 404 handler
app.use((req, res, next) => {
  console.log(`404 - Route not found: ${req.method} ${req.path}`);
  res.status(404).json({ message: "Route tidak ditemukan" });
});

// ✅ Global error handler
app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(500).json({ error: "Terjadi kesalahan server" });
});

// ✅ Jalankan server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log("Available routes:");
  console.log("- GET /test");
  console.log("- GET /api/user/test-auth");
  console.log("- GET /api/user/profile");
  console.log("- PUT /api/user/profile/update");
});

module.exports = app;