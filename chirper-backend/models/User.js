const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: { 
    type: String, 
    required: true, 
    unique: true 
},
  email: { 
    type: String, 
    required: true, 
    unique: true 
},
  password: { 
    type: String, 
    default: null 
},
  googleId: {
    type: String,
    default: null
  },
  githubId: {
    type: String,
    default: null
  },
  authProvider: {
    type: String,
    enum: ['local', 'google', 'github'],
    default: 'local'
  },
  followers: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User" 
}],
  following: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User" 
  }],
  profileImage: { type: String, default: '' },
  bio: { type: String, default: '' },
  location: { type: String, default: '' },
  website: { type: String, default: '' },
}, 
{ timestamps: true });

module.exports = mongoose.model("User", userSchema);