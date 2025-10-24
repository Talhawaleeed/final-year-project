import mongoose, { Schema } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    username: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    fullName: {
      type: String,
      trim: true,
      index: true,
    },
    dateOfBirth: {
      type: Date,
    },
    avatar: {
      type: String,
      default: "",
    },
    coverImage: {
      type: String,
      default: "",
    },
 ikigaiStatement: {
  type: String,
  default: "",
},

    website: {
      type: String,
      default: "",
    },
    followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
    posts: [{ type: Schema.Types.ObjectId, ref: "Post" }],
    likedPosts: [{ type: Schema.Types.ObjectId, ref: "Post" }],
    refreshToken: {
      type: String,
      default: "",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// 🔥 Password hashing
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// 🔥 Methods to generate Tokens
userSchema.methods = {
  generateAccessToken() {
    return jwt.sign(
      { _id: this._id, email: this.email },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "1h" }
    );
  },

  generateRefreshToken() {
    return jwt.sign(
      { _id: this._id },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "10d" }
    );
  },

  async isPasswordCorrect(password) {
    return await bcrypt.compare(password, this.password);
  },
};

export const User = mongoose.model("User", userSchema);
