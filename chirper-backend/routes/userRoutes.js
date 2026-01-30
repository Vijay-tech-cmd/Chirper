const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const multer = require('multer');
const path = require('path');
const userController = require('../controllers/userController');
const { getUserTimeline } = require('../controllers/chirpController');
router.get("/unfollowed", protect, userController.getUnfollowedUsers);


// Setup multer for profile image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// User profile
router.get("/:id", userController.getUserProfile);
router.get("/:id/chirps", getUserTimeline);
router.put("/profile", protect, userController.updateProfile);
router.post("/profile-image", protect, upload.single("image"), userController.uploadProfileImage);

// Follow/Unfollow & Connections
router.put("/:id/follow", protect, userController.toggleFollow);
router.get("/:id/connections", userController.getConnections);

// Explore
router.get("/unfollowed", protect, userController.getUnfollowedUsers);
router.get("/search", protect, userController.searchHandler);

module.exports = router;
