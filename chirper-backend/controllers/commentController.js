const Comment = require("../models/Comment");
const Chirp = require("../models/Chirp");
const Notification = require("../models/Notification");
const sendNotification = require("../utils/sendNotification");

// @desc    Add comment to chirp
// @route   POST /api/comments/:chirpId
// @access  Private
exports.addComment = async (req, res) => {
  const { text, parentComment } = req.body;
  try {
    const chirp = await Chirp.findById(req.params.chirpId);
    if (!chirp) return res.status(404).json({ message: "Chirp not found" });
    const comment = new Comment({
      chirp: chirp._id,
      user: req.user._id,
      text,
      parentComment: parentComment || null
    });
    await comment.save();
    chirp.comments.push(comment._id);
    await chirp.save();
    
    // Emit real-time event to all connected clients
    const io = req.app.get("io");
    if (io) {
      io.emit('comment-added', {
        postId: chirp._id,
        comments: chirp.comments
      });
    }
    
    // Create notification for post owner (not for own comment)
    if (chirp.user.toString() !== req.user._id.toString()) {
      await sendNotification({
        io: io,
        recipientId: chirp.user,
        senderUser: req.user,
        type: 'comment',
        message: `${req.user.username} commented on your chirp`,
        postId: chirp._id,
        commentId: comment._id
      });
    }
    res.status(201).json(comment);
  } catch (err) {
    console.error("Comment Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Edit comment (only by owner)
exports.editComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const { text } = req.body;
    if (text) comment.text = text;
    await comment.save();
    res.json({ message: "Comment updated", comment });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Delete comment (only by owner)
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    
    const postId = comment.chirp;
    await comment.deleteOne();
    
    // Emit real-time event to all connected clients
    const io = req.app.get("io");
    if (io) {
      io.emit('comment-deleted', {
        commentId: comment._id,
        postId: postId
      });
    }
    
    res.json({ message: "Comment deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc    Get all comments for a chirp
// @route   GET /api/chirps/:chirpId/comments
// @access  Private
exports.getCommentsForChirp = async (req, res) => {
  try {
    const comments = await Comment.find({ chirp: req.params.chirpId })
      .populate("user", "username")
      .sort({ createdAt: 1 });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
