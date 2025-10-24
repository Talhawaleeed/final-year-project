import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ['user', 'bot'],
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  intentName: String,
  category: {
    type: String,
    enum: ['love', 'goodAt', 'worldNeeds', 'other'],
  },
  keywords: [String],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const ikigaiSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  sessionId:  { type: String, required: true, index: true },

  messages:   [messageSchema], // ⬅️ Nested messages array to hold conversation

  loves:      [String],
  goodAts:    [String],
  worldNeeds: [String],

  rawPayload: { type: mongoose.Schema.Types.Mixed },

  createdAt:  { type: Date, default: Date.now },
});

ikigaiSchema.index({ user: 1, sessionId: 1 });

export const Ikigai = mongoose.model('Ikigai', ikigaiSchema);



