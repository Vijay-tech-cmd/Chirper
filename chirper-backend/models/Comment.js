const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
  chirp: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Chirp", 
    required: true 
},
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true },
  text: { 
    type: String, 
    required: true 
  },
  parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null }
}, { timestamps: true });

module.exports = mongoose.model("Comment", commentSchema);
