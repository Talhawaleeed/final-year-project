// models/sessionProgress.model.js
import mongoose from "mongoose";

const SessionProgressSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  
  currentCategory: {
    type: String,
    enum: ["love", "goodAt", "worldNeeds", "other"],
    default: "love"
  },


  answeredQuestions: {
    type: [String],
    default: []
  },

  lastUpdated: { type: Date, default: Date.now }
});

export const SessionProgress = mongoose.model("SessionProgress", SessionProgressSchema);
