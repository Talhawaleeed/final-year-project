import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionId: { type: String, required: true },
  statement: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export const IkigaiStatement = mongoose.model('IkigaiStatement', schema);
