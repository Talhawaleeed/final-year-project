import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import jwt from "jsonwebtoken";

import { Notification } from "../models/notification.model.js";


const generateTokens = async (user) => {
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
};


export const registerUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    throw new ApiError(400, "Email and password are required");

  const existingUser = await User.findOne({ email });
  if (existingUser) throw new ApiError(409, "Email is already in use");

  const user = await User.create({ email, password });
  const { accessToken, refreshToken } = await generateTokens(user);

  res
    .cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 10 * 24 * 60 * 60 * 1000,
    })
    .status(201)
    .json(
      new ApiResponse(201, { accessToken }, "User registered successfully")
    );
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    throw new ApiError(400, "Email and password are required");

  const user = await User.findOne({ email });
  if (!user || !(await user.isPasswordCorrect(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const { accessToken, refreshToken } = await generateTokens(user);

  res
    .cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 10 * 24 * 60 * 60 * 1000,
    })
    .status(200)
    .json(new ApiResponse(200, { accessToken }, "Logged in successfully"));
});


export const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } });

  res
    .clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .status(200)
    .json(new ApiResponse(200, {}, "Logged out successfully"));
});


export const updateProfileDetails = asyncHandler(async (req, res) => {
  const { fullName, username, dateOfBirth, ikigaiStatement } = req.body;
  if (!fullName || !username || !dateOfBirth) {
    throw new ApiError(
      400,
      "Full name, username, and date of birth are required"
    );
  }

  const existingUsername = await User.findOne({
    username: username.toLowerCase(),
    _id: { $ne: req.user._id },
  });
  if (existingUsername) throw new ApiError(409, "Username already taken");

  req.user.fullName = fullName;
  req.user.username = username.toLowerCase();
  req.user.dateOfBirth = new Date(dateOfBirth);

  if (ikigaiStatement !== undefined) {
    req.user.ikigaiStatement = ikigaiStatement.trim();
  }

  await req.user.save();

  res.json(new ApiResponse(200, {}, "Profile updated successfully"));
});




export const updateUserAvatar = asyncHandler(async (req, res) => {
  const avatarLocalPath = req.file?.path;
  if (!avatarLocalPath) throw new ApiError(400, "Avatar file is missing");

  const avatar = await uploadOnCloudinary(avatarLocalPath);
  if (!avatar?.url) throw new ApiError(400, "Error while uploading avatar");

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: avatar.url },
    { new: true }
  ).select("-password");

  res
    .status(200)
    .json(new ApiResponse(200, user, "Avatar updated successfully"));
});

export const updateUserBanner = asyncHandler(async (req, res) => {
  const bannerLocalPath = req.file?.path;
  if (!bannerLocalPath) throw new ApiError(400, "Banner file is missing");

  const banner = await uploadOnCloudinary(bannerLocalPath);
  if (!banner?.url) throw new ApiError(400, "Error while uploading banner");

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { coverImage: banner.url },
    { new: true }
  ).select("-password");

  res
    .status(200)
    .json(new ApiResponse(200, user, "Banner updated successfully"));
});


export const searchUsers = asyncHandler(async (req, res) => {
  const { query } = req.query;
  if (!query) throw new ApiError(400, "Query string is required for searching");

  const users = await User.find({
    $or: [
      { username: { $regex: query, $options: "i" } },
      { fullName: { $regex: query, $options: "i" } },
      { email: { $regex: query, $options: "i" } },
    ],
  }).select("-password -refreshToken");

  res
    .status(200)
    .json(new ApiResponse(200, users, "Users fetched successfully"));
});

export const getUserById = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id)
    .select("-password -refreshToken")
    .lean();

  if (!targetUser) {
    throw new ApiError(404, "User not found");
  }

  // Check if current user follows this user
  const isFollowing = req.user.following.some(
    (id) => id.toString() === targetUser._id.toString()
  );

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: {
          ...targetUser,
          isFollowed: isFollowing,
        },
      },
      "User fetched successfully"
    )
  );
});


export const followUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const me = req.user;

  if (me._id.toString() === targetId) {
    throw new ApiError(400, "You cannot follow yourself");
  }

  const target = await User.findById(targetId);
  if (!target) {
    throw new ApiError(404, "User not found");
  }

  if (!me.following.includes(targetId)) {
    me.following.push(targetId);
    await me.save();
  }

  if (!target.followers.includes(me._id)) {
    target.followers.push(me._id);
    await target.save();
  }

  // Add the notification after the user saves
  await Notification.create({
    recipient: target._id, // User being followed
    actor: me._id, // User following
    type: "follow", // Type of action
  });

  res
    .status(200)
    .json(new ApiResponse(200, {}, `Now following ${target.username}`));
});


export const unfollowUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const me = req.user;

  const target = await User.findById(targetId);
  if (!target) {
    throw new ApiError(404, "User not found");
  }

  me.following = me.following.filter((uid) => uid.toString() !== targetId);
  await me.save();

  target.followers = target.followers.filter(
    (uid) => uid.toString() !== me._id.toString()
  );
  await target.save();

  res
    .status(200)
    .json(new ApiResponse(200, {}, `Unfollowed ${target.username}`));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  // req.user was populated by verifyJWT middleware
  // let's fetch the full document (minus sensitive fields)
  const me = await User.findById(req.user._id).select(
    "-password -refreshToken"
  );
  if (!me) throw new ApiError(404, "User not found");
  res
    .status(200)
    .json(new ApiResponse(200, { user: me }, "Current user fetched"));
});
