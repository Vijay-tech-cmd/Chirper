const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const { 
  getNotifications, 
  markAsRead, 
  deleteNotification, 
  archiveNotification 
} = require('../controllers/notificationController');

// Get all notifications for the logged-in user
router.get('/', protect, getNotifications);
// Mark a notification as read
router.put('/:id/read', protect, markAsRead);
// Delete a notification
router.delete('/:id', protect, deleteNotification);
// Archive a notification
router.put('/:id/archive', protect, archiveNotification);

module.exports = router; 