const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // recipient
  type: { type: String, enum: ['like', 'comment', 'follow', 'post', 'mention', 'follower'], required: true },
  fromUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  chirp: { type: mongoose.Schema.Types.ObjectId, ref: "Chirp" },
  comment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment" },
  read: { type: Boolean, default: false },
  isRead: { type: Boolean, default: false }, // Alias for read
  archived: { type: Boolean, default: false },
  message: { type: String },
  timestamp: { type: String }
}, { timestamps: true });

// Virtual to sync read and isRead
notificationSchema.pre('save', function(next) {
  if (this.isModified('read')) {
    this.isRead = this.read;
  } else if (this.isModified('isRead')) {
    this.read = this.isRead;
  }
  next();
});

module.exports = mongoose.model("Notification", notificationSchema); 