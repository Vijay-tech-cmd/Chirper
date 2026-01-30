const Chirp = require("../models/Chirp");
const Notification = require("../models/Notification");
const sendNotification = require("../utils/sendNotification");

exports.createChirp = async (req, res) => {
  const { text } = req.body;
  if (!text || text.length > 280) {
    return res.status(400).json({ message: "Text is required and must be <= 280 chars" });
  }
  try {
    const hashtags = text.match(/#\w+/g) || [];
    let media = [];
    if (req.files && req.files.length > 0) {
      media = req.files.map(f => `/uploads/${f.filename}`);
    }
    const newChirp = new Chirp({
      user: req.user._id,
      text,
      hashtags,
      media
    });
    await newChirp.save();
    
    // Populate user info for socket emit
    await newChirp.populate('user', 'username profileImage bio');
    
    // Emit real-time event to all connected clients
    const io = req.app.get("io");
    if (io) {
      console.log("📡 Broadcasting post-created event:", newChirp._id);
      io.emit('post-created', newChirp);
    } else {
      console.warn("⚠️ Socket.io instance not found");
    }
    
    res.status(201).json(newChirp);
  } catch (err) {
    console.error("Create Chirp Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

exports.editChirp = async (req, res) => {
  try {
    const chirp = await Chirp.findById(req.params.id);
    if (!chirp) return res.status(404).json({ message: "Chirp not found" });
    if (chirp.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const { text } = req.body;
    if (text) {
      chirp.text = text;
      chirp.hashtags = text.match(/#\w+/g) || [];
    }
    await chirp.save();
    res.json({ message: "Chirp updated", chirp });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteChirp = async (req, res) => {
  try {
    const chirp = await Chirp.findById(req.params.id);
    if (!chirp) return res.status(404).json({ message: "Chirp not found" });
    if (chirp.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const chirpId = chirp._id;
    await chirp.deleteOne();
    
    // Emit real-time event to all connected clients
    const io = req.app.get("io");
    if (io) {
      io.emit('post-deleted', { postId: chirpId });
    }
    
    res.json({ message: "Chirp deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.rechirp = async (req, res) => {
  try {
    const original = await Chirp.findById(req.params.id);
    if (!original) return res.status(404).json({ message: "Original chirp not found" });
    const newChirp = new Chirp({
      user: req.user._id,
      text: original.text,
      hashtags: original.hashtags,
      media: original.media,
      rechirpedFrom: original._id
    });
    await newChirp.save();
    res.status(201).json(newChirp);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getUserFeed = async (req, res) => {
  try {
    const user = req.user;
    const chirps = await Chirp.find({
      user: { $in: [...user.following, user._id] }
    })
      .populate("user", "username")
      .sort({ createdAt: -1 });
    res.json(chirps);
  } catch (err) {
    console.error("Feed Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const chirp = await Chirp.findById(req.params.id);
    if (!chirp) return res.status(404).json({ message: "Chirp not found" });
    const userId = req.user._id;
    const index = chirp.likes.indexOf(userId);
    let liked = false;
    if (index === -1) {
      chirp.likes.push(userId);
      liked = true;
    } else {
      chirp.likes.splice(index, 1);
    }
    await chirp.save();
    
    // Emit real-time event to all connected clients
    const io = req.app.get("io");
    if (io) {
      io.emit('post-liked', { 
        postId: chirp._id, 
        likes: chirp.likes 
      });
    }
    
    if (liked && chirp.user.toString() !== userId.toString()) {
      await sendNotification({
        io: io,
        recipientId: chirp.user,
        senderUser: req.user,
        type: 'like',
        message: `${req.user.username} liked your chirp`,
        postId: chirp._id
      });
    }
    res.json({ message: "Like status updated", likes: chirp.likes.length });
  } catch (err) {
    console.error("Like Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getTrending = async (req, res) => {
  try {
    const chirps = await Chirp.find().sort({ createdAt: -1 }).limit(100);
    const hashtagCount = {};
    chirps.forEach(chirp => {
      chirp.hashtags.forEach(tag => {
        hashtagCount[tag] = (hashtagCount[tag] || 0) + 1;
      });
    });
    const trending = Object.entries(hashtagCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }));
    res.json(trending);
  } catch (err) {
    console.error("Trending Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getPublicFeed = async (req, res) => {
  try {
    const chirps = await Chirp.find()
      .populate("user", "username")
      .sort({ createdAt: -1 });
    res.json(chirps);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getExploreFeed = async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let chirps = await Chirp.find({ createdAt: { $gte: since } })
      .populate("user", "username")
      .sort({ likes: -1, createdAt: -1 })
      .limit(50);
    if (chirps.length < 10) {
      chirps = await Chirp.find()
        .populate("user", "username")
        .sort({ likes: -1, createdAt: -1 })
        .limit(50);
    }
    res.json(chirps);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getUserTimeline = async (req, res) => {
  try {
    const chirps = await Chirp.find({ user: req.params.id })
      .populate("user", "username")
      .sort({ createdAt: -1 });
    res.json(chirps);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
