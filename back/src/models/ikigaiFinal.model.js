

import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionId: { type: String, required: true },
  topLove: { type: String, required: true },
  topGoodAt: { type: String, required: true },
  topWorldNeed: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

schema.index({ user: 1, sessionId: 1 }, { unique: true });

export const IkigaiFinal = mongoose.model('IkigaiFinal', schema);
