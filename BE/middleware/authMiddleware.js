const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  // 1. Cek dari header Authorization
  const authHeader = req.headers["authorization"];
  const tokenFromHeader = authHeader && authHeader.split(" ")[1];

  // 2. Cek dari cookie
  const tokenFromCookie = req.cookies?.token;

  // 3. Ambil token prioritas: header > cookie
  const token = tokenFromHeader || tokenFromCookie;

  console.log("Token found:", !!token); // Debug log
  console.log("Token from header:", !!tokenFromHeader); // Debug log
  console.log("Token from cookie:", !!tokenFromCookie); // Debug log

  if (!token) {
    return res.status(401).json({ error: "Access denied, token missing!" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Decoded token:", decoded); // Debug log
    
    req.user = decoded; // { id, level, iat, exp }
    next();
  } catch (err) {
    console.error("Token verification error:", err); // Debug log
    return res.status(403).json({ error: "Invalid or expired token!" });
  }
};

module.exports = authMiddleware;