const express = require("express");
const router = express.Router();
const controller = require("../controllers/userController");

// User CRUD

router.get("/users", controller.getUsers);
router.get("/users/:id", controller.getUserById);
router.put("/users/:id", controller.updateSelf);
router.put("/admin/:id", controller.updateByAdmin);
router.delete("/users/:id", controller.deleteUser);

// Profile CRUD

router.get("/profiles", controller.getProfiles);
router.get("/profiles/:id", controller.getProfileById);
router.post("/profiles/:id", controller.updateProfile);
router.delete("/profiles/:id", controller.deleteProfile);

module.exports = router
