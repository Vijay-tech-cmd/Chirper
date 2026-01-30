const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Chirp = require('../models/Chirp');

// GET /api/search?type=users|tweets&q=searchTerm
router.get('/', async (req, res) => {
  const { type, q } = req.query;

  if (!q || !type) {
    return res.status(400).json({ message: 'Missing search term or type' });
  }

  try {
    if (type === 'users') {
      const users = await User.find({
        $or: [
          { username: { $regex: q, $options: 'i' } },
          { bio: { $regex: q, $options: 'i' } }
        ]
      }).select('_id username bio profileImage');
      return res.json(users);
    }

    if (type === 'tweets') {
      const tweets = await Chirp.find({
        content: { $regex: q, $options: 'i' }
      }).populate('user', 'username').select('_id content user');
      return res.json(tweets);
    }

    res.status(400).json({ message: 'Invalid type' });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
