const express = require("express");
const router = express.Router();
const { createChirp, getUserFeed, getPublicFeed } = require("../controllers/chirpController");
const { getCommentsForChirp } = require("../controllers/commentController");
const protect = require("../middleware/authMiddleware");

const { toggleLike } = require("../controllers/chirpController");
const { getTrending } = require("../controllers/chirpController");
const { getExploreFeed } = require('../controllers/chirpController');
const multer = require('multer');
const path = require('path');
const { editChirp, deleteChirp, rechirp } = require('../controllers/chirpController');
// Set up multer for chirp media uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

router.get("/trending", getTrending);

router.put("/:id/like", protect, toggleLike);

router.get("/feed", protect, getUserFeed);

router.post("/", protect, upload.array('media'), createChirp);
// Edit chirp
router.put('/:id', protect, editChirp);
// Delete chirp
router.delete('/:id', protect, deleteChirp);
// Rechirp
router.post('/:id/rechirp', protect, rechirp);

router.get("/public", getPublicFeed);

router.get('/explore', getExploreFeed);

router.get("/:chirpId/comments", protect, getCommentsForChirp);

module.exports = router;
