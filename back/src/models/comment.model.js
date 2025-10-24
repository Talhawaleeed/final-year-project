
import mongoose, { Schema } from "mongoose";

const commentSchema = new Schema(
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
    content: {
      type: String, 
      required: function() { return this.commentType === 'text'; }, 
      trim: true 
    },
    voiceNoteUrl: {
      type: String, 
      required: function() { return this.commentType === 'voice'; }
    },
    commentType: {
      type: String,
      enum: ['text', 'voice'],
      default: 'text' 
    },
    createdAt: {
      type: Date, 
      default: Date.now
    },
    updatedAt: {
      type: Date, 
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

export const Comment = mongoose.model('Comment', commentSchema);



