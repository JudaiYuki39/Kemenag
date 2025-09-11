const express = require("express");
const router = express.Router();
const controller = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // Make sure this directory exists
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    // Accept only image files
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

// Test route to verify auth is working
router.get("/test-auth", authMiddleware, (req, res) => {
  res.json({
    message: "Authentication working",
    user: req.user,
    userId: req.user?.user_id, // Changed from req.user?.id
  });
});

// Profile routes that your frontend expects
router.get("/profile", authMiddleware, controller.getCurrentUserProfile);
router.put(
  "/profile/update",
  authMiddleware,
  upload.single("foto"),
  controller.updateCurrentUserProfile
);

// User CRUD routes
router.get("/users", controller.getUsers);
router.get("/users/:id", controller.getUserById);
router.put("/users/:id", controller.updateSelf);
router.put("/admin/:id", upload.single("foto"), controller.updateByAdmin);
router.delete("/users/:id", controller.deleteUser);

// Profile CRUD routes
router.get("/profiles", controller.getProfiles);
router.get("/profiles/:id", controller.getProfileById);
router.post("/profiles/:id", controller.updateProfile);
router.delete("/profiles/:id", controller.deleteProfile);

module.exports = router;
