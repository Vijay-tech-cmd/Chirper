// utils/sendNotification.js

const Notification = require('../models/Notification');

module.exports = async function sendNotification({
  io,
  recipientId,
  senderUser,
  type,
  message,
  postId = null,
}) {
  if (!recipientId || !senderUser || !type || !message) return;

  const notificationData = {
    user: senderUser._id,
    recipient: recipientId,
    type,
    message,
    post: postId,
    isRead: false,
    timestamp: new Date().toISOString(),
  };

  // Save to DB
  const savedNotification = await Notification.create(notificationData);

  // Send via socket if user is connected
  const recipientSocketId = global.connectedUsers?.[recipientId];
  if (recipientSocketId) {
    io.to(recipientSocketId).emit("receive-notification", {
      ...notificationData,
      _id: savedNotification._id,
      user: {
        _id: senderUser._id,
        username: senderUser.username,
        avatar: senderUser.profileImage || null,
      },
    });
  }
};
