const Notification = require('../models/Notification');

module.exports = async function sendNotification({
  io,
  recipientId,
  senderUser,
  type,
  message,
  postId = null,
  commentId = null,
}) {
  if (!recipientId || !senderUser || !type || !message) return;

  const notificationData = {
    user: recipientId, // recipient
    type,
    fromUser: senderUser._id,
    chirp: postId,
    comment: commentId,
    read: false,
    isRead: false,
    archived: false,
    message: message || `${senderUser.username} ${type === 'like' ? 'liked' : type === 'comment' ? 'commented on' : type === 'follow' ? 'followed' : 'interacted with'} your ${postId ? 'post' : 'profile'}`,
    timestamp: new Date().toISOString(),
  };

  try {
    // Save to DB
    const savedNotification = await Notification.create(notificationData);

    // Format for socket emission
    const socketNotification = {
      _id: savedNotification._id,
      user: {
        _id: senderUser._id,
        username: senderUser.username,
        profileImage: senderUser.profileImage || null,
      },
      type: savedNotification.type,
      message: savedNotification.message,
      timestamp: savedNotification.timestamp || savedNotification.createdAt.toISOString(),
      isRead: false,
      archived: false,
    };

    // Send via socket if user is connected
    // Handle both string and ObjectId formats
    const recipientIdStr = recipientId.toString();
    const recipientSocketId = global.connectedUsers?.[recipientIdStr];
    
    if (io && recipientSocketId) {
      io.to(recipientSocketId).emit("receive-notification", socketNotification);
      console.log(`📤 Notification sent to user ${recipientIdStr} via socket ${recipientSocketId}`);
    } else {
      console.log(`⚠️ User ${recipientIdStr} not connected. Notification saved to DB only.`);
    }
  } catch (error) {
    console.error("Error sending notification:", error.message);
  }
}; 