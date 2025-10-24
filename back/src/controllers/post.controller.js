import { Post } from "../models/post.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

import { Comment } from "../models/comment.model.js";


export const createPost = asyncHandler(async (req, res) => {
  const { content, tags = [] } = req.body;
  if (!content) throw new ApiError(400, "Post content is required");

  const user = req.user._id;
  let mediaUrls = [];

  if (req.files?.length > 0) {
    const uploadPromises = req.files.map((file) =>
      uploadOnCloudinary(file.path)
    );
    const uploadResults = await Promise.all(uploadPromises);

    mediaUrls = uploadResults
      .map((result) => result?.secure_url)
      .filter(Boolean);
  }

  const newPost = await Post.create({ user, content, media: mediaUrls, tags });


  await User.findByIdAndUpdate(req.user._id, {
    $push: { posts: newPost._id },
  });

  res
    .status(201)
    .json(new ApiResponse(201, newPost, "Post created successfully"));
});


export const getAllPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find()

    .populate("user", "username fullName avatar email")
    .populate({
      path: "comments",
      populate: {
        path: "user",
        select: "username fullName avatar",
      },
    })
    .sort({ createdAt: -1 });

  res
    .status(200)
    .json(new ApiResponse(200, posts, "Posts fetched successfully"));
});

export const getPostById = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const post = await Post.findById(postId)
    .populate("user", "username fullName avatar email")
    .populate({
      path: "comments",
      populate: { path: "user", select: "username fullName avatar" },
    });

  if (!post) throw new ApiError(404, "Post not found");

  res.status(200).json(new ApiResponse(200, post, "Post fetched successfully"));
});


export const deletePost = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const post = await Post.findById(postId);

  if (!post) throw new ApiError(404, "Post not found");
  if (post.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this post");
  }

  await post.deleteOne();

  res.status(200).json(new ApiResponse(200, {}, "Post deleted successfully"));
});


export const searchPosts = asyncHandler(async (req, res) => {
  const { query } = req.query;
  if (!query) throw new ApiError(400, "Query string is required");

  const posts = await Post.find({
    $or: [
      { content: { $regex: query, $options: "i" } },
      { tags: { $regex: query, $options: "i" } },
    ],
  }).populate("user", "username fullName");

  res
    .status(200)
    .json(new ApiResponse(200, posts, "Posts fetched successfully"));
});

export const getPostsByUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const posts = await Post.find({ user: userId })
    .populate("user", "username fullName avatar")
    .sort({ createdAt: -1 });

  res
    .status(200)
    .json(new ApiResponse(200, posts, "Posts fetched successfully"));
});



import { User } from "../models/user.model.js"; 

export const getFollowingFeed = asyncHandler(async (req, res) => {
  const me = await User.findById(req.user._id).select("following");
  const followingIds = me.following;

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const posts = await Post.find({ user: { $in: followingIds } })
    .populate("user", "username fullName avatar")
    .populate({
      path: "comments",
      populate: { path: "user", select: "username fullName avatar" },
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Post.countDocuments({ user: { $in: followingIds } });

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { posts, page, limit, total },
        "Following feed fetched"
      )
    );
});









