


import mongoose from "mongoose";

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  sessionId: { type: String, required: true },
  loves: [String],
  goodAts: [String],
  worldNeeds: [String],
  topLove: String,
  topGoodAt: String,
  topWorldNeed: String,
});

export const IkigaiPriorities = mongoose.model("IkigaiPriorities", schema);
