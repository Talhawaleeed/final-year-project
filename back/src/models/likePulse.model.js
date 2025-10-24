import mongoose, { Schema } from "mongoose";

const pulseSchema = new Schema(
  {
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    post: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Post', 
      required: true 
    },
    createdAt: {
      type: Date, 
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

export const Pulse = mongoose.model('Pulse', pulseSchema);
