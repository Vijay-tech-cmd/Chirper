const Notification = require('../models/Notification');

// Get all notifications for the logged-in user
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .populate('fromUser', 'username profileImage')
      .populate('chirp', 'text')
      .populate('comment', 'text')
      .sort({ createdAt: -1 });
    
    // Format notifications for frontend
    const formatted = notifications.map(notif => ({
      ...notif.toObject(),
      isRead: notif.read || notif.isRead || false,
      timestamp: notif.timestamp || notif.createdAt.toISOString(),
      user: notif.fromUser ? {
        username: notif.fromUser.username,
        profileImage: notif.fromUser.profileImage
      } : null
    }));
    
    res.json(formatted);
  } catch (err) {
    console.error('Get Notifications Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Mark a notification as read
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    notification.read = true;
    notification.isRead = true;
    await notification.save();
    res.json({ message: 'Notification marked as read', notification });
  } catch (err) {
    console.error('Mark as Read Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await notification.deleteOne();
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    console.error('Delete Notification Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Archive a notification
exports.archiveNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    notification.archived = true;
    await notification.save();
    res.json({ message: 'Notification archived', notification });
  } catch (err) {
    console.error('Archive Notification Error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
}; 