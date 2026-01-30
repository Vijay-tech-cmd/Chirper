const User = require("../models/User");
const Notification = require("../models/Notification");
const sendNotification = require("../utils/sendNotification");
const Chirp = require("../models/Chirp");

// Follow/Unfollow
exports.toggleFollow = async (req, res) => {
  const currentUserId = req.user._id.toString();
  const targetUserId = req.params.id;

  if (currentUserId === targetUserId) {
    return res.status(400).json({ message: "You can't follow yourself" });
  }

  try {
    const currentUser = await User.findById(currentUserId);
    const targetUser = await User.findById(targetUserId);
    
    if (!currentUser) return res.status(404).json({ message: "Current user not found" });
    if (!targetUser) return res.status(404).json({ message: "User not found" });

    const targetUserIdStr = targetUserId.toString();
    const currentUserIdStr = currentUserId.toString();
    
    // Check if already following using strict string comparison
    const isFollowing = currentUser.following.some(id => id.toString() === targetUserIdStr);

    if (isFollowing) {
      // Use atomic operation to prevent duplicates
      await User.findByIdAndUpdate(
        currentUserId,
        { $pull: { following: targetUserIdStr } },
        { new: false }
      );
      await User.findByIdAndUpdate(
        targetUserIdStr,
        { $pull: { followers: currentUserIdStr } },
        { new: false }
      );
    } else {
      // Use atomic operation to add only once
      await User.findByIdAndUpdate(
        currentUserId,
        { $addToSet: { following: targetUserIdStr } },
        { new: false }
      );
      await User.findByIdAndUpdate(
        targetUserIdStr,
        { $addToSet: { followers: currentUserIdStr } },
        { new: false }
      );

      // Refetch current user for notification
      const updatedCurrentUser = await User.findById(currentUserId);
      await sendNotification({
        io: req.app.get("io"),
        recipientId: targetUserIdStr,
        senderUser: updatedCurrentUser,
        type: 'follow',
        message: `${updatedCurrentUser.username} started following you`,
      });
    }

    // Emit real-time socket event to update profile for all connected users
    const io = req.app.get("io");
    const updatedTargetUser = await User.findById(targetUserIdStr);
    
    // Send update to target user's profile
    if (io) {
      io.emit('profile-updated', {
        userId: targetUserIdStr,
        followers: updatedTargetUser.followers,
        following: updatedTargetUser.following
      });
      
      // Send update to current user's profile
      const updatedCurrentUserData = await User.findById(currentUserIdStr);
      io.emit('profile-updated', {
        userId: currentUserIdStr,
        followers: updatedCurrentUserData.followers,
        following: updatedCurrentUserData.following
      });
    }

    res.json({ 
      message: isFollowing ? "Unfollowed user successfully" : "Followed user successfully",
      isFollowing: !isFollowing
    });

  } catch (err) {
    console.error("Follow Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Get Followers & Following
exports.getConnections = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate("followers", "username")
      .populate("following", "username");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ followers: user.followers, following: user.following });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Explore: Unfollowed Users
exports.getUnfollowedUsers = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    if (!currentUser) return res.status(404).json({ message: "User not found" });

    const excludedIds = [...currentUser.following, req.user._id];
    const users = await User.find({ _id: { $nin: excludedIds } }).select("username profileImage bio");

    res.json(Array.isArray(users) ? users : []); // Always return an array
  } catch (err) {
    console.error("Unfollowed Users Error:", err.message);
    res.status(200).json([]); // Return empty array on error
  }
};

// Search (users or tweets)
exports.searchHandler = async (req, res) => {
  const { q = "", type = "users" } = req.query;
  const regex = new RegExp(q, "i");

  try {
    if (type === "tweets") {
      const tweets = await Chirp.find({ text: regex }).populate("user", "username profileImage").limit(20);
      return res.json(tweets);
    } else {
      const users = await User.find({
        $or: [{ username: regex }, { bio: regex }]
      }).select("username profileImage bio");
      return res.json(users);
    }
  } catch (err) {
    res.status(500).json({ message: "Search failed" });
  }
};

// Simpler search
exports.searchUsers = async (req, res) => {
  try {
    const q = req.query.q || "";
    const users = await User.find({ username: { $regex: q, $options: "i" } })
      .select("username profileImage bio");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Search error" });
  }
};

// Update bio/location/website
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { bio, location, website } = req.body;
    if (bio !== undefined) user.bio = bio;
    if (location !== undefined) user.location = location;
    if (website !== undefined) user.website = website;

    await user.save();
    res.json({ message: "Profile updated", user });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Upload profile image
exports.uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.profileImage = `/uploads/${req.file.filename}`;
    await user.save();

    res.json({ message: "Profile image updated", profileImage: user.profileImage });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Get profile by ID
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("username profileImage bio location website _id followers following");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
