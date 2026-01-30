const express = require("express");
const router = express.Router();
const { addComment, editComment, deleteComment } = require("../controllers/commentController");
const protect = require("../middleware/authMiddleware");

router.post("/:chirpId", protect, addComment);
// Edit comment
router.put('/:id', protect, editComment);
// Delete comment
router.delete('/:id', protect, deleteComment);

module.exports = router;
