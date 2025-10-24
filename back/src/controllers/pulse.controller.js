import { Pulse } from "../models/likePulse.model.js";
import { Post } from "../models/post.model.js";           
import { Notification } from "../models/notification.model.js";


import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";


export const createPulse = asyncHandler(async (req, res) => {
  const { postId } = req.body;
  if (!postId) throw new ApiError(400, "Post ID is required");

  const existing = await Pulse.findOne({ user: req.user._id, post: postId });
  if (existing) throw new ApiError(400, "Already liked this post");

  const pulse = await Pulse.create({ user: req.user._id, post: postId });




const postDoc = await Post.findById(postId);
if (postDoc.user.toString() !== req.user._id.toString()) {
  await Notification.create({
    recipient: postDoc.user,  
    actor: req.user._id,  
    type: "pulse",  
    post: postDoc._id,  
  });
}



 
  await Post.findByIdAndUpdate(postId, {
    $inc: { pulseCount: 1 }
  });

  res.status(201).json(new ApiResponse(201, pulse, "Post liked successfully"));
});


export const getPulseCount = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const count = await Pulse.countDocuments({ post: postId });
  res.status(200).json(new ApiResponse(200, count, "Pulse count fetched successfully"));
});

export const hasUserLiked = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const pulse = await Pulse.findOne({ user: req.user._id, post: postId });
  res.status(200).json(new ApiResponse(200, { liked: !!pulse }, "User pulse status fetched"));
});


export const deletePulse = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const pulse = await Pulse.findOne({ user: req.user._id, post: postId });
  if (!pulse) throw new ApiError(404, "Like not found");

  await pulse.remove();


  await Post.findByIdAndUpdate(postId, {
    $inc: { pulseCount: -1 }
  });

  res.status(200).json(new ApiResponse(200, null, "Post unliked successfully"));
});
