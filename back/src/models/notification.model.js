import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",  
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",  
      required: true,
    },
    type: {
      type: String,
      enum: ["follow", "comment", "pulse"],  
      required: true,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",  
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",  
    },
    isRead: {
      type: Boolean,
      default: false, 
    },
  },
  { timestamps: true }
);

export const Notification = mongoose.model("Notification", notificationSchema);
