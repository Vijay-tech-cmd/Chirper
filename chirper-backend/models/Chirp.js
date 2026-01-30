const mongoose = require("mongoose");

const chirpSchema = new mongoose.Schema({
  user: {
     type: mongoose.Schema.Types.ObjectId,
      ref: "User", required: true 
    },
  text: {
    type: String,
    required: true,
    maxlength: 280 
    },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  hashtags: [String],
  comments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Comment" }],
  media: [{ type: String }],
  rechirpedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Chirp", default: null },
}, { timestamps: true });

module.exports = mongoose.model("Chirp", chirpSchema);
