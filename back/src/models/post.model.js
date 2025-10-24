import mongoose, { Schema } from "mongoose";

const postSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      trim: true,
    },
    media: [
      {
        type: String,
      },
    ],
    thumbnailUrl: {
      type: String,
    },
    tags: [
      {
        type: String,
      },
    ],
    tagged: [ // 👈 New field for tagged users
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    pulseCount: {
      type: Number,
      default: 0,
    },
    comments: [
      {
        type: Schema.Types.ObjectId,
        ref: "Comment",
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const Post = mongoose.model("Post", postSchema);
